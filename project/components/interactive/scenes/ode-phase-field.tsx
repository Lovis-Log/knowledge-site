"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  ODE_PRESETS,
  analyzeOde,
  getOdePreset,
  odeEnergy,
  odeEquilibria,
  odeField,
  odeNullclines,
  odeTrajectory,
  type OdePresetId,
  type PlaneBounds,
} from "./scene-math";
import styles from "../interactive.module.css";

const HIT_RADIUS_PX = 24;
const TRACE_SECONDS = 1.25;

function odeTopPad(w: number): number {
  return w < 520 ? 46 : 32;
}

function computeOdeLayout(w: number, h: number, bounds: PlaneBounds, topPad: number) {
  const padL = 34;
  const padR = 14;
  const padB = 24;
  const availW = Math.max(60, w - padL - padR);
  const availH = Math.max(60, h - topPad - padB);
  const worldW = bounds.xMax - bounds.xMin;
  const worldH = bounds.yMax - bounds.yMin;
  const scale = Math.min(availW / worldW, availH / worldH);
  const plotW = worldW * scale;
  const plotH = worldH * scale;
  const ox = padL + (availW - plotW) / 2;
  const oy = topPad + (availH - plotH) / 2;
  return {
    ox,
    oy,
    plotW,
    plotH,
    scale,
    toPx: (x: number, y: number): [number, number] => [
      ox + (x - bounds.xMin) * scale,
      oy + (bounds.yMax - y) * scale,
    ],
    fromPx: (px: number, py: number): [number, number] => [
      bounds.xMin + (px - ox) / scale,
      bounds.yMax - (py - oy) / scale,
    ],
  };
}

function formatValue(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (Math.abs(v) >= 1000) return v.toExponential(2);
  return v.toFixed(2);
}

function clampToBounds(x: number, y: number, bounds: PlaneBounds): [number, number] {
  const snap = (v: number) => Math.round(v * 20) / 20;
  return [
    clamp(snap(x), bounds.xMin + 0.05, bounds.xMax - 0.05),
    clamp(snap(y), bounds.yMin + 0.05, bounds.yMax - 0.05),
  ];
}

interface OdeState {
  presetId: OdePresetId;
  param: number;
  x0: number;
  y0: number;
  forward: Array<[number, number]>;
  backward: Array<[number, number]>;
  progress: number;
  playing: boolean;
  dragging: boolean;
}

export function OdePhaseFieldScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const initialPreset = ODE_PRESETS[0];
  const [presetId, setPresetId] = useState<OdePresetId>(initialPreset.id);
  const [param, setParam] = useState(initialPreset.paramDefault);
  const [init, setInit] = useState<[number, number]>([...initialPreset.defaultState]);
  const [playing, setPlaying] = useState(true);

  const stateRef = useRef<OdeState>({
    presetId: initialPreset.id,
    param: initialPreset.paramDefault,
    x0: initialPreset.defaultState[0],
    y0: initialPreset.defaultState[1],
    forward: [],
    backward: [],
    progress: 0,
    playing: true,
    dragging: false,
  });

  const rebuildTrajectories = () => {
    const st = stateRef.current;
    const meta = getOdePreset(st.presetId);
    st.forward = odeTrajectory(
      st.presetId,
      st.param,
      st.x0,
      st.y0,
      meta.dt,
      meta.maxSteps,
      meta.bounds,
    );
    st.backward = odeTrajectory(
      st.presetId,
      st.param,
      st.x0,
      st.y0,
      -meta.dt,
      meta.backSteps,
      meta.bounds,
    );
  };

  const restartTrace = () => {
    const st = stateRef.current;
    if (st.forward.length === 0) rebuildTrajectories();
    st.progress = 0;
    st.playing = true;
    setPlaying(true);
    loopRef.current?.kick();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Prepare the initial trajectory before the loop's first frame.
    const st = stateRef.current;
    st.forward = odeTrajectory(
      st.presetId,
      st.param,
      st.x0,
      st.y0,
      getOdePreset(st.presetId).dt,
      getOdePreset(st.presetId).maxSteps,
      getOdePreset(st.presetId).bounds,
    );
    st.backward = odeTrajectory(
      st.presetId,
      st.param,
      st.x0,
      st.y0,
      -getOdePreset(st.presetId).dt,
      getOdePreset(st.presetId).backSteps,
      getOdePreset(st.presetId).bounds,
    );

    const drawArrow = (
      ctx: CanvasRenderingContext2D,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color: string,
      width: number,
      head: number,
    ) => {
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
    };

    const draw = ({
      ctx,
      width: w,
      height: h,
      rawDt,
      palette: P,
      lang: curLang,
      reducedMotion,
    }: CanvasDrawFrame) => {
      const state = stateRef.current;
      const meta = getOdePreset(state.presetId);
      const bounds = meta.bounds;
      let moving = false;

      if (state.playing && !state.dragging) {
        if (reducedMotion) {
          state.progress = 1;
        } else {
          state.progress = Math.min(1, state.progress + rawDt / TRACE_SECONDS);
        }
        if (state.progress >= 1) {
          state.progress = 1;
          state.playing = false;
          setPlaying(false);
        } else {
          moving = true;
        }
      }

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const topPad = odeTopPad(w);
      const layout = computeOdeLayout(w, h, bounds, topPad);
      const { ox, oy, plotW, plotH, scale, toPx } = layout;
      const worldW = bounds.xMax - bounds.xMin;
      const worldH = bounds.yMax - bounds.yMin;

      // ---- Legend (wraps to two rows on narrow screens) ----
      const legendFont =
        w < 420
          ? "600 10.5px system-ui, -apple-system, sans-serif"
          : "600 11px system-ui, -apple-system, sans-serif";
      const legendItems: Array<{ text: string; color: string }> = [
        {
          text: curLang === "en" ? "— Forward Heun" : "— 正向 Heun",
          color: P.accent,
        },
        {
          text: curLang === "en" ? "— Backward Heun" : "— 反向 Heun",
          color: P.blue,
        },
        {
          text: curLang === "en" ? "○ Center" : "○ 中心",
          color: P.accent,
        },
        {
          text: curLang === "en" ? "● Sink" : "● 汇",
          color: P.green,
        },
        {
          text: curLang === "en" ? "◆ Saddle" : "◆ 鞍点",
          color: P.danger,
        },
      ];
      ctx.save();
      ctx.font = legendFont;
      const legendGap = w < 420 ? 10 : 14;
      const legendLeft = 12;
      const legendMaxX = w - 12;
      const legendRows: Array<Array<{ text: string; color: string; x: number }>> = [[]];
      let cursorX = legendLeft;
      for (const item of legendItems) {
        const itemW = ctx.measureText(item.text).width;
        const row = legendRows[legendRows.length - 1];
        if (row.length > 0 && cursorX + itemW > legendMaxX) {
          legendRows.push([{ text: item.text, color: item.color, x: legendLeft }]);
          cursorX = legendLeft + itemW + legendGap;
        } else {
          row.push({ text: item.text, color: item.color, x: cursorX });
          cursorX += itemW + legendGap;
        }
      }
      legendRows.forEach((row, rIdx) => {
        const ly = 16 + rIdx * 15;
        for (const item of row) {
          ctx.fillStyle = item.color;
          ctx.fillText(item.text, item.x, ly);
        }
      });
      ctx.restore();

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
      ctx.strokeStyle = P.rule;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1;
      for (let gx = xTickStart; gx <= bounds.xMax + 1e-9; gx += gridStep) {
        const [px] = toPx(gx, 0);
        ctx.beginPath();
        ctx.moveTo(px, oy);
        ctx.lineTo(px, oy + plotH);
        ctx.stroke();
      }
      for (let gy = yTickStart; gy <= bounds.yMax + 1e-9; gy += gridStep) {
        const [, py] = toPx(0, gy);
        ctx.beginPath();
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + plotW, py);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Axes at x = 0, y = 0 when in range
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.15;
      if (bounds.xMin <= 0 && bounds.xMax >= 0) {
        const [ax] = toPx(0, 0);
        ctx.beginPath();
        ctx.moveTo(ax, oy);
        ctx.lineTo(ax, oy + plotH);
        ctx.stroke();
      }
      if (bounds.yMin <= 0 && bounds.yMax >= 0) {
        const [, ay] = toPx(0, 0);
        ctx.beginPath();
        ctx.moveTo(ox, ay);
        ctx.lineTo(ox + plotW, ay);
        ctx.stroke();
      }

      // Axis tick labels
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillStyle = P.muted;
      const tickEvery = scale * gridStep < 26 ? 2 : 1;
      let tickIdx = 0;
      ctx.textAlign = "center";
      for (let gx = xTickStart; gx <= bounds.xMax + 1e-9; gx += gridStep) {
        if (tickIdx % tickEvery === 0 && Math.abs(gx) > 1e-9) {
          const [px] = toPx(gx, 0);
          ctx.fillText(String(Math.round(gx * 100) / 100), px, oy + plotH + 15);
        }
        tickIdx++;
      }
      tickIdx = 0;
      ctx.textAlign = "right";
      for (let gy = yTickStart; gy <= bounds.yMax + 1e-9; gy += gridStep) {
        if (tickIdx % tickEvery === 0 && Math.abs(gy) > 1e-9) {
          const [, py] = toPx(0, gy);
          ctx.fillText(String(Math.round(gy * 100) / 100), ox - 6, py + 3.5);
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

      // Nullclines
      const nulls = odeNullclines(state.presetId, state.param, bounds);
      const strokePolyline = (
        pts: Array<[number, number]>,
        color: string,
        width: number,
        dashed: boolean,
        alpha: number,
      ) => {
        if (pts.length < 2) return;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        if (dashed) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        pts.forEach(([x, y], i) => {
          const [px, py] = toPx(x, y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      };
      for (const line of nulls.dxZero) strokePolyline(line, P.blue, 1.1, true, 0.42);
      for (const line of nulls.dyZero) strokePolyline(line, P.purple, 1.1, true, 0.42);

      // Direction field arrows
      const cols = Math.max(7, Math.floor(plotW / 30));
      const rows = Math.max(5, Math.floor(plotH / 28));
      const fieldSamples: Array<{ x: number; y: number; dx: number; dy: number; sp: number }> = [];
      let maxSpeed = 1e-6;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const wx = bounds.xMin + ((i + 0.5) / cols) * worldW;
          const wy = bounds.yMin + ((j + 0.5) / rows) * worldH;
          const [dx, dy] = odeField(state.presetId, wx, wy, state.param);
          const sp = Math.hypot(dx, dy);
          if (Number.isFinite(sp) && sp > maxSpeed) maxSpeed = sp;
          if (Number.isFinite(sp)) fieldSamples.push({ x: wx, y: wy, dx, dy, sp });
        }
      }
      const maxArrowPx = Math.min(plotW / cols, plotH / rows) * 0.68;
      const fieldColor = P.muted;
      ctx.save();
      ctx.globalAlpha = P.isDark ? 0.46 : 0.42;
      for (const s of fieldSamples) {
        if (s.sp < 1e-7) continue;
        const lenPx = Math.min(
          maxArrowPx,
          6 + maxArrowPx * 0.66 * Math.sqrt(s.sp / maxSpeed),
        );
        const ux = s.dx / s.sp;
        const uy = -s.dy / s.sp;
        const [px, py] = toPx(s.x, s.y);
        drawArrow(
          ctx,
          px - (ux * lenPx) / 2,
          py - (uy * lenPx) / 2,
          px + (ux * lenPx) / 2,
          py + (uy * lenPx) / 2,
          fieldColor,
          1.1,
          Math.min(5.2, lenPx * 0.45),
        );
      }
      ctx.restore();

      // Trajectories (Heun forward & backward)
      const reveal = state.dragging ? 1 : clamp(state.progress, 0, 1);
      const drawTrajectory = (
        pts: Array<[number, number]>,
        color: string,
        width: number,
        withArrow: boolean,
      ) => {
        if (pts.length < 2 || reveal <= 0) return 0;
        const total = pts.length - 1;
        const steps = Math.max(1, Math.floor(total * reveal));
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const [px, py] = toPx(pts[i][0], pts[i][1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        if (withArrow && steps >= 6) {
          const midIdx = Math.min(steps - 1, Math.max(1, Math.floor(steps * 0.58)));
          const [ax, ay] = toPx(pts[midIdx][0], pts[midIdx][1]);
          const [bx, by] = toPx(pts[midIdx + 1][0], pts[midIdx + 1][1]);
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
      };

      drawTrajectory(state.backward, P.blue, 1.9, false);
      if (state.backward.length >= 2 && reveal > 0) {
        const bSteps = Math.max(
          1,
          Math.floor((state.backward.length - 1) * reveal),
        );
        const [bx, by] = toPx(state.backward[bSteps][0], state.backward[bSteps][1]);
        ctx.beginPath();
        ctx.arc(bx, by, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = P.pageSheet;
        ctx.fill();
        ctx.strokeStyle = P.blue;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      const fwdSteps = drawTrajectory(state.forward, P.accent, 2.6, true);
      if (state.forward.length >= 2 && reveal > 0) {
        const headIdx = Math.min(
          state.forward.length - 1,
          Math.max(1, fwdSteps),
        );
        const [hx, hy] = toPx(state.forward[headIdx][0], state.forward[headIdx][1]);
        ctx.beginPath();
        ctx.arc(hx, hy, 5, 0, Math.PI * 2);
        ctx.fillStyle = P.accent;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Equilibria markers
      for (const eq of odeEquilibria(state.presetId, state.param)) {
        if (
          eq.x < bounds.xMin - 1e-9 ||
          eq.x > bounds.xMax + 1e-9 ||
          eq.y < bounds.yMin - 1e-9 ||
          eq.y > bounds.yMax + 1e-9
        ) {
          continue;
        }
        const [px, py] = toPx(eq.x, eq.y);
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

      ctx.restore(); // end clip

      // ---- Initial condition handle & local vector arrow ----
      const [ix, iy] = toPx(state.x0, state.y0);
      const [fx, fy] = odeField(state.presetId, state.x0, state.y0, state.param);
      const fSpeed = Math.hypot(fx, fy);
      if (fSpeed > 1e-6) {
        const vecLen = 24 + 18 * Math.min(1, fSpeed / maxSpeed);
        const ux = fx / fSpeed;
        const uy = -fy / fSpeed;
        drawArrow(
          ctx,
          ix,
          iy,
          ix + ux * vecLen,
          iy + uy * vecLen,
          P.green,
          2.2,
          7,
        );
      }

      // Hit halo + handle ring
      ctx.save();
      if (state.dragging) {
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

      // Keep a 24px+ effective grab target visible as a subtle crosshair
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

      // Subtle progress bar while tracing
      if (state.playing && !reducedMotion && state.progress < 1) {
        const barW = 86;
        const barH = 3;
        const bx = w - barW - 14;
        const by = h - 10;
        ctx.save();
        ctx.fillStyle = P.rule;
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = P.accent;
        ctx.fillRect(bx, by, barW * state.progress, barH);
        ctx.restore();
      }

      return moving;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const applyPreset = (id: OdePresetId) => {
    const meta = getOdePreset(id);
    const st = stateRef.current;
    st.presetId = id;
    st.param = meta.paramDefault;
    st.x0 = meta.defaultState[0];
    st.y0 = meta.defaultState[1];
    setPresetId(id);
    setParam(meta.paramDefault);
    setInit([meta.defaultState[0], meta.defaultState[1]]);
    rebuildTrajectories();
    restartTrace();
  };

  const updateParam = (raw: string | number) => {
    const meta = getOdePreset(stateRef.current.presetId);
    const value = clamp(Number(raw), meta.paramMin, meta.paramMax);
    if (!Number.isFinite(value)) return;
    stateRef.current.param = value;
    setParam(value);
    rebuildTrajectories();
    restartTrace();
  };

  const setInitial = (x: number, y: number, restart: boolean) => {
    const st = stateRef.current;
    const bounds = getOdePreset(st.presetId).bounds;
    const [cx, cy] = clampToBounds(x, y, bounds);
    st.x0 = cx;
    st.y0 = cy;
    setInit([cx, cy]);
    rebuildTrajectories();
    if (restart) {
      restartTrace();
    } else {
      st.progress = 1;
      loopRef.current?.kick();
    }
  };

  const togglePlay = () => {
    const st = stateRef.current;
    if (st.playing) {
      st.playing = false;
      setPlaying(false);
    } else {
      if (st.progress >= 1) st.progress = 0;
      st.playing = true;
      setPlaying(true);
    }
    loopRef.current?.kick();
  };

  const canvasPointToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const bounds = getOdePreset(stateRef.current.presetId).bounds;
    const layout = computeOdeLayout(rect.width, rect.height, bounds, odeTopPad(rect.width));
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const handlePx = layout.toPx(stateRef.current.x0, stateRef.current.y0);
    const distToHandle = Math.hypot(px - handlePx[0], py - handlePx[1]);
    const insidePlot =
      px >= layout.ox &&
      px <= layout.ox + layout.plotW &&
      py >= layout.oy &&
      py <= layout.oy + layout.plotH;
    const [wx, wy] = layout.fromPx(px, py);
    return { distToHandle, insidePlot, wx, wy };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = canvasPointToWorld(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.distToHandle <= HIT_RADIUS_PX || hit.insidePlot) {
      const st = stateRef.current;
      st.dragging = true;
      st.playing = false;
      setPlaying(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      if (hit.insidePlot) {
        setInitial(hit.wx, hit.wy, false);
      } else {
        loopRef.current?.kick();
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!stateRef.current.dragging) return;
    const hit = canvasPointToWorld(e.clientX, e.clientY);
    if (!hit) return;
    setInitial(hit.wx, hit.wy, false);
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    restartTrace();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      applyPreset(stateRef.current.presetId);
      return;
    }
    const step = e.shiftKey ? 0.5 : 0.15;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -step;
    else if (e.key === "ArrowRight") dx = step;
    else if (e.key === "ArrowUp") dy = step;
    else if (e.key === "ArrowDown") dy = -step;
    else return;
    e.preventDefault();
    setInitial(stateRef.current.x0 + dx, stateRef.current.y0 + dy, true);
  };

  const meta = getOdePreset(presetId);
  const analysis = analyzeOde(presetId, param);
  const [vx, vy] = odeField(presetId, init[0], init[1], param);
  const energy = odeEnergy(presetId, init[0], init[1], param);
  const energyShort =
    presetId === "lotka-volterra" ? "H" : presetId === "saddle" ? "" : "E";
  const pct = ((param - meta.paramMin) / (meta.paramMax - meta.paramMin)) * 100;

  const probeText =
    lang === "en"
      ? `${analysis.summaryEn}${energy ? ` · ${energy.labelEn} = ${formatValue(energy.value)}` : ""} · drag or tap to set (x₀, y₀)`
      : `${analysis.summaryZh}${energy ? ` · ${energy.labelZh} = ${formatValue(energy.value)}` : ""} · 拖动或点按设置 (x₀, y₀)`;
  const readoutText = `(x₀, y₀) = (${init[0].toFixed(2)}, ${init[1].toFixed(2)}) · (x′, y′) = (${vx.toFixed(2)}, ${vy.toFixed(2)})${
    energy && energyShort ? ` · ${energyShort} = ${formatValue(energy.value)}` : ""
  }`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "二维微分方程相图与 Heun 轨迹流场",
        en: "2D ODE Phase Portrait & Heun Trajectory Field",
      }}
      stageHeight={340}
      mobileStageHeight={310}
      headerControls={
        <label className={styles.sliderLabel}>
          <span>
            <UiText zh={meta.paramZh} en={meta.paramEn} />
          </span>
          <input
            type="range"
            className={styles.slider}
            style={{ "--pct": `${pct}%` } as CSSProperties}
            min={meta.paramMin}
            max={meta.paramMax}
            step={meta.paramStep}
            value={param}
            onChange={(e) => updateParam(e.target.value)}
            {...uiLabel(`调节${meta.paramZh}`, `Adjust ${meta.paramEn}`)}
          />
          <span className={styles.sliderVal}>{param.toFixed(2)}</span>
        </label>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("微分方程预设", "ODE presets")}>
            {ODE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.btn}
                aria-pressed={presetId === p.id}
                onClick={() => applyPreset(p.id)}
              >
                <UiText zh={p.zh} en={p.en} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              aria-pressed={playing}
              onClick={togglePlay}
            >
              {playing ? (
                <UiText zh="暂停" en="Pause" />
              ) : (
                <UiText zh="播放轨迹" en="Play trace" />
              )}
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={() => applyPreset(presetId)}
            >
              <UiText zh="重置" en="Reset" />
            </button>
          </div>
        </div>
      }
      probe={probeText}
      readout={readoutText}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasInteractive}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => endDrag()}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "二维微分方程相图与 Heun 轨迹交互画布，点击或拖动设置初始条件，方向键微调，空格键播放或暂停，R 键重置",
          "Interactive 2D ODE phase portrait and Heun trajectory; click or drag to set the initial condition, arrow keys nudge, Space plays or pauses, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
