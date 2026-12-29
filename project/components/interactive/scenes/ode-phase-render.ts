/**
 * Canvas painting for the phase-portrait scene.
 *
 * The static background layer (page sheet, legend, grid, axes, nullclines,
 * direction field, equilibria) is painted into an offscreen canvas and blitted
 * back, so moving the initial point only redraws trajectories and the handle.
 */

import type { InteractivePalette } from "../../../lib/motion";
import {
  type OdeLayout,
  type OdeLegendItem,
  type OdePoint,
  type OdeSceneCache,
  type OdeTrajectoryPair,
  odeFieldDensity,
  odeLegendItems,
  type OdePresetId,
  type PlaneBounds,
} from "./ode-phase-model";
import { getOdePreset, odeField, type OdeNullclines } from "./scene-math";

export interface OdeBackgroundParams {
  width: number;
  height: number;
  presetId: OdePresetId;
  param: number;
  bounds: PlaneBounds;
  layout: OdeLayout;
  palette: InteractivePalette;
  lang: "zh" | "en";
  cache: OdeSceneCache;
}

export interface OdeForegroundParams {
  width: number;
  height: number;
  layout: OdeLayout;
  bounds: PlaneBounds;
  presetId: OdePresetId;
  param: number;
  x0: number;
  y0: number;
  pair: OdeTrajectoryPair;
  progress: number;
  dragging: boolean;
  hovered: boolean;
  playing: boolean;
  reducedMotion: boolean;
  palette: InteractivePalette;
}

function legendColor(item: OdeLegendItem, P: InteractivePalette): string {
  switch (item.color) {
    case "accent":
      return P.accent;
    case "blue":
      return P.blue;
    case "green":
      return P.green;
    case "danger":
      return P.danger;
    default:
      return P.muted;
  }
}

function drawLegend(
  ctx: CanvasRenderingContext2D,
  w: number,
  P: InteractivePalette,
  lang: "zh" | "en",
): void {
  const items = odeLegendItems(lang);
  const fontSize = w < 420 ? 12 : 12.5;
  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const gap = w < 420 ? 10 : 14;
  const left = 12;
  const maxX = w - 12;
  const rows: Array<Array<{ item: OdeLegendItem; x: number }>> = [[]];
  let cursorX = left;
  for (const item of items) {
    const itemW = ctx.measureText(item.text).width;
    const row = rows[rows.length - 1];
    if (row.length > 0 && cursorX + itemW > maxX) {
      rows.push([{ item, x: left }]);
      cursorX = left + itemW + gap;
    } else {
      row.push({ item, x: cursorX });
      cursorX += itemW + gap;
    }
  }
  rows.forEach((row, rIdx) => {
    const ly = 18 + rIdx * 15;
    for (const entry of row) {
      ctx.fillStyle = legendColor(entry.item, P);
      ctx.fillText(entry.item.text, entry.x, ly);
    }
  });
  ctx.restore();
}

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  pts: OdePoint[],
  layout: OdeLayout,
  color: string,
  width: number,
  dashed: boolean,
  alpha: number,
): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (dashed) ctx.setLineDash([4, 4]);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [px, py] = layout.toPx(pts[i][0], pts[i][1]);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawNullclines(
  ctx: CanvasRenderingContext2D,
  nulls: OdeNullclines,
  layout: OdeLayout,
  P: InteractivePalette,
): void {
  for (const line of nulls.dxZero) drawPolyline(ctx, line, layout, P.blue, 1.1, true, 0.42);
  for (const line of nulls.dyZero) drawPolyline(ctx, line, layout, P.purple, 1.1, true, 0.42);
}

/**
 * Paint direction-field arrows with one batched shaft path and one batched
 * head path per colour/width/alpha layer so overlaps composite uniformly.
 */
function drawDirectionField(
  ctx: CanvasRenderingContext2D,
  p: OdeBackgroundParams,
): { cols: number; rows: number } {
  const { layout, bounds, palette: P, presetId, param, cache } = p;
  const { cols, rows } = odeFieldDensity(layout.plotW, layout.plotH);
  const field = cache.field(presetId, param, bounds, cols, rows);
  const maxArrowPx = Math.min(layout.plotW / cols, layout.plotH / rows) * 0.68;
  const halfHead = 5.2;
  ctx.save();
  ctx.globalAlpha = P.isDark ? 0.5 : 0.46;
  ctx.strokeStyle = P.muted;
  ctx.fillStyle = P.muted;
  ctx.lineWidth = 1.1;
  ctx.lineCap = "round";
  ctx.beginPath();
  // Shafts: one independent subpath per arrow.
  for (const s of field.samples) {
    if (s.sp < 1e-7) continue;
    const lenPx = Math.min(maxArrowPx, 6 + maxArrowPx * 0.66 * Math.sqrt(s.sp / field.maxSpeed));
    const ux = s.dx / s.sp;
    const uy = -s.dy / s.sp;
    const [px, py] = layout.toPx(s.x, s.y);
    const x0 = px - (ux * lenPx) / 2;
    const y0 = py - (uy * lenPx) / 2;
    const x1 = px + (ux * lenPx) / 2;
    const y1 = py + (uy * lenPx) / 2;
    const head = Math.min(halfHead, lenPx * 0.45);
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - ux * head * 0.7, y1 - uy * head * 0.7);
  }
  ctx.stroke();
  // Heads: separate closed triangles, filled as one layer.
  ctx.beginPath();
  for (const s of field.samples) {
    if (s.sp < 1e-7) continue;
    const lenPx = Math.min(maxArrowPx, 6 + maxArrowPx * 0.66 * Math.sqrt(s.sp / field.maxSpeed));
    const ux = s.dx / s.sp;
    const uy = -s.dy / s.sp;
    const [px, py] = layout.toPx(s.x, s.y);
    const x1 = px + (ux * lenPx) / 2;
    const y1 = py + (uy * lenPx) / 2;
    const h = Math.min(halfHead, lenPx * 0.45);
    const bx = x1 - ux * h;
    const by = y1 - uy * h;
    ctx.moveTo(x1, y1);
    ctx.lineTo(bx - uy * h * 0.46, by + ux * h * 0.46);
    ctx.lineTo(bx + uy * h * 0.46, by - ux * h * 0.46);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
  return { cols, rows };
}

function drawEquilibria(
  ctx: CanvasRenderingContext2D,
  p: OdeBackgroundParams,
): void {
  const { layout, bounds, palette: P, presetId, param, cache } = p;
  for (const eq of cache.equilibria(presetId, param)) {
    if (
      eq.x < bounds.xMin - 1e-9 ||
      eq.x > bounds.xMax + 1e-9 ||
      eq.y < bounds.yMin - 1e-9 ||
      eq.y > bounds.yMax + 1e-9
    ) {
      continue;
    }
    const [px, py] = layout.toPx(eq.x, eq.y);
    if (eq.kind === "saddle") {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = P.danger;
      ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
      ctx.strokeStyle = P.pageSheet;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-4.2, -4.2, 8.4, 8.4);
      ctx.restore();
    } else if (eq.kind === "center") {
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = P.pageSheet;
      ctx.fill();
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = P.green;
      ctx.fill();
      ctx.strokeStyle = P.pageSheet;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }
}

export function renderOdeBackground(
  ctx: CanvasRenderingContext2D,
  p: OdeBackgroundParams,
): void {
  const { width: w, height: h, layout, bounds, palette: P, lang, presetId, param, cache } = p;
  const { ox, oy, plotW, plotH, scale, toPx } = layout;

  ctx.fillStyle = P.pageSheet;
  ctx.fillRect(0, 0, w, h);

  // ---- Legend ----
  drawLegend(ctx, w, P, lang);

  // ---- Plot background, grid, ticks, axes ----
  ctx.save();
  ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.018)" : "rgba(20,34,56,0.022)";
  ctx.fillRect(ox, oy, plotW, plotH);
  ctx.strokeStyle = P.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 0.5, oy + 0.5, plotW - 1, plotH - 1);

  const gridStep = scale >= 26 ? 1 : scale >= 13 ? 2 : 5;
  const xTickStart = Math.ceil(bounds.xMin / gridStep) * gridStep;
  const yTickStart = Math.ceil(bounds.yMin / gridStep) * gridStep;

  // Batch grid lines into one path.
  ctx.strokeStyle = P.rule;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = xTickStart; gx <= bounds.xMax + 1e-9; gx += gridStep) {
    const [px] = toPx(gx, 0);
    ctx.moveTo(px, oy);
    ctx.lineTo(px, oy + plotH);
  }
  for (let gy = yTickStart; gy <= bounds.yMax + 1e-9; gy += gridStep) {
    const [, py] = toPx(0, gy);
    ctx.moveTo(ox, py);
    ctx.lineTo(ox + plotW, py);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Axes at x = 0, y = 0 when in range.
  ctx.strokeStyle = P.lineStrong;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  if (bounds.xMin <= 0 && bounds.xMax >= 0) {
    const [ax] = toPx(0, 0);
    ctx.moveTo(ax, oy);
    ctx.lineTo(ax, oy + plotH);
  }
  if (bounds.yMin <= 0 && bounds.yMax >= 0) {
    const [, ay] = toPx(0, 0);
    ctx.moveTo(ox, ay);
    ctx.lineTo(ox + plotW, ay);
  }
  ctx.stroke();

  // Tick labels.
  ctx.font = "11.5px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = P.muted;
  const tickEvery = scale * gridStep < 26 ? 2 : 1;
  let tickIdx = 0;
  ctx.textAlign = "center";
  for (let gx = xTickStart; gx <= bounds.xMax + 1e-9; gx += gridStep) {
    if (tickIdx % tickEvery === 0 && Math.abs(gx) > 1e-9) {
      const [px] = toPx(gx, 0);
      ctx.fillText(String(Math.round(gx * 100) / 100).replace("-", "−"), px, oy + plotH + 14);
    }
    tickIdx++;
  }
  tickIdx = 0;
  ctx.textAlign = "right";
  for (let gy = yTickStart; gy <= bounds.yMax + 1e-9; gy += gridStep) {
    if (tickIdx % tickEvery === 0 && Math.abs(gy) > 1e-9) {
      const [, py] = toPx(0, gy);
      ctx.fillText(String(Math.round(gy * 100) / 100).replace("-", "−"), ox - 6, py + 3.5);
    }
    tickIdx++;
  }
  ctx.textAlign = "left";
  ctx.restore();

  // ---- Clipped plotting area ----
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, plotW, plotH);
  ctx.clip();

  const nulls = cache.nullclines(presetId, param, bounds);
  drawNullclines(ctx, nulls, layout, P);
  drawDirectionField(ctx, p);
  drawEquilibria(ctx, p);

  ctx.restore();

  // Axis variable labels (inside the plot corners, above data).
  ctx.save();
  ctx.font = "italic 600 13px Georgia, 'Times New Roman', serif";
  ctx.textBaseline = "alphabetic";
  const xl = axisLabel(presetId, "x");
  const yl = axisLabel(presetId, "y");
  ctx.textAlign = "right";
  ctx.lineJoin = "round";
  ctx.strokeStyle = P.pageSheet;
  ctx.lineWidth = 3;
  ctx.strokeText(xl, ox + plotW - 8, oy + plotH - 8);
  ctx.fillStyle = P.ink;
  ctx.fillText(xl, ox + plotW - 8, oy + plotH - 8);
  ctx.textAlign = "left";
  ctx.strokeText(yl, ox + 8, oy + 17);
  ctx.fillStyle = P.ink;
  ctx.fillText(yl, ox + 8, oy + 17);
  ctx.restore();
}

function axisLabel(presetId: OdePresetId, axis: "x" | "y"): string {
  const meta = getOdePreset(presetId);
  return axis === "x" ? meta.xLabel : meta.yLabel;
}

/* ===================== Foreground ===================== */

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  width: number,
  head: number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1.2) return;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.6);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * h * 0.7, y1 - uy * h * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * h - uy * h * 0.46, y1 - uy * h + ux * h * 0.46);
  ctx.lineTo(x1 - ux * h + uy * h * 0.46, y1 - uy * h - ux * h * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTrajectory(
  ctx: CanvasRenderingContext2D,
  pts: OdePoint[],
  layout: OdeLayout,
  color: string,
  width: number,
  dashed: boolean,
  withArrow: boolean,
  reveal: number,
): number {
  if (pts.length < 2 || reveal <= 0) return 0;
  const total = pts.length - 1;
  const steps = Math.max(1, Math.floor(total * reveal));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (dashed) ctx.setLineDash([6, 4]);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const [px, py] = layout.toPx(pts[i][0], pts[i][1]);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  if (withArrow && steps >= 6) {
    const midIdx = Math.min(steps - 1, Math.max(1, Math.floor(steps * 0.58)));
    const [ax, ay] = layout.toPx(pts[midIdx][0], pts[midIdx][1]);
    const [bx, by] = layout.toPx(pts[midIdx + 1][0], pts[midIdx + 1][1]);
    const ang = Math.atan2(by - ay, bx - ax);
    const size = 5.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ax + Math.cos(ang) * size, ay + Math.sin(ang) * size);
    ctx.lineTo(
      ax + Math.cos(ang + Math.PI - 0.52) * size,
      ay + Math.sin(ang + Math.PI - 0.52) * size,
    );
    ctx.lineTo(
      ax + Math.cos(ang + Math.PI + 0.52) * size,
      ay + Math.sin(ang + Math.PI + 0.52) * size,
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return steps;
}

export function drawOdeForeground(
  ctx: CanvasRenderingContext2D,
  p: OdeForegroundParams,
): void {
  const { layout, palette: P, pair, progress, dragging, hovered, playing, reducedMotion } = p;
  const { ox, oy, plotW, plotH } = layout;
  const reveal = dragging ? 1 : Math.min(1, Math.max(0, progress));

  // ---- Clipped trajectories ----
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, plotW, plotH);
  ctx.clip();

  // Backward Heun is an approximation of the past: dashed + hollow end marker.
  const bSteps = drawTrajectory(ctx, pair.backward, layout, P.blue, 1.9, true, false, reveal);
  if (pair.backward.length >= 2 && reveal > 0) {
    const idx = Math.min(pair.backward.length - 1, Math.max(1, bSteps));
    const [bx, by] = layout.toPx(pair.backward[idx][0], pair.backward[idx][1]);
    ctx.beginPath();
    ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = P.pageSheet;
    ctx.fill();
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  const fwdSteps = drawTrajectory(ctx, pair.forward, layout, P.accent, 2.6, false, true, reveal);
  if (pair.forward.length >= 2 && reveal > 0) {
    const headIdx = Math.min(pair.forward.length - 1, Math.max(1, fwdSteps));
    const [hx, hy] = layout.toPx(pair.forward[headIdx][0], pair.forward[headIdx][1]);
    ctx.beginPath();
    ctx.arc(hx, hy, 5, 0, Math.PI * 2);
    ctx.fillStyle = P.accent;
    ctx.fill();
    ctx.strokeStyle = P.pageSheet;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Local direction arrow at the initial point (computed from the same state
  // and parameter as the readout and trajectories in this frame).
  const [ix, iy] = layout.toPx(p.x0, p.y0);
  const [fx, fy] = odeField(p.presetId, p.x0, p.y0, p.param);
  const fSpeed = Math.hypot(fx, fy);
  if (fSpeed > 1e-6 && Number.isFinite(fSpeed)) {
    const vecLen = 24 + 18 * Math.min(1, fSpeed / 2.2);
    const ux = fx / fSpeed;
    const uy = -fy / fSpeed;
    drawArrow(ctx, ix, iy, ix + ux * vecLen, iy + uy * vecLen, P.green, 2.2, 7);
  }

  ctx.restore();

  // ---- Handle ring, halo and crosshair (not clipped) ----
  ctx.save();
  if (dragging || hovered) {
    ctx.beginPath();
    ctx.arc(ix, iy, 15, 0, Math.PI * 2);
    ctx.fillStyle = P.accentSoft;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ix, iy, 8, 0, Math.PI * 2);
  ctx.fillStyle = P.pageSheet;
  ctx.fill();
  ctx.strokeStyle = P.accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ix, iy, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = P.accent;
  ctx.fill();

  ctx.strokeStyle = P.accent;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ix - 13, iy);
  ctx.lineTo(ix - 10, iy);
  ctx.moveTo(ix + 10, iy);
  ctx.lineTo(ix + 13, iy);
  ctx.moveTo(ix, iy - 13);
  ctx.lineTo(ix, iy - 10);
  ctx.moveTo(ix, iy + 10);
  ctx.lineTo(ix, iy + 13);
  ctx.stroke();
  ctx.restore();

  // Subtle progress bar while tracing.
  if (playing && !reducedMotion && progress < 1) {
    const barW = 86;
    const barH = 3;
    const bx = p.width - barW - 14;
    const by = p.height - 10;
    ctx.save();
    ctx.fillStyle = P.rule;
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = P.accent;
    ctx.fillRect(bx, by, barW * progress, barH);
    ctx.restore();
  }
}
