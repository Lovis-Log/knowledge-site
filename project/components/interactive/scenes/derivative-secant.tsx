"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecayArray,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  DERIVATIVE_MAX_ABS_H,
  DERIVATIVE_MIN_ABS_H,
  DERIVATIVE_PRESETS,
  DERIVATIVE_ZOOM_LEVELS,
  derivativeZoomView,
  evalDerivativeExact,
  evalDerivativeFn,
  getDerivativeFnPreset,
  normalizeSecantParams,
  secantError,
  secantSlope,
  type DerivativeFnId,
  type DerivativeView,
} from "./pro-math-models";
import styles from "../interactive.module.css";

const HIT_RADIUS_PX = 24;
const TOP_PAD = 34;
const BOTTOM_PAD = 24;
const SNAP_DRAG = 0.01;
const SNAP_KEY = 0.05;

interface DerLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

function computePlot(w: number, h: number): DerLayout {
  const left = w < 420 ? 34 : 44;
  const right = 14;
  return {
    x: left,
    y: TOP_PAD,
    w: Math.max(60, w - left - right),
    h: Math.max(60, h - TOP_PAD - BOTTOM_PAD),
  };
}

function niceStep(span: number, target = 7): number {
  const raw = span / target;
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, raw))));
  const norm = raw / mag;
  const mult = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return mult * mag;
}

function formatTick(value: number, step: number): string {
  const decimals = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
  const abs = Math.abs(value) < 0.5 * Math.pow(10, -decimals) ? 0 : value;
  const text = abs.toFixed(decimals);
  return text.replace("-", "−");
}

function formatSigned(value: number, digits = 3): string {
  if (Math.abs(value) < 0.5 * Math.pow(10, -digits)) return (0).toFixed(digits);
  return value.toFixed(digits);
}

function snap(v: number): number {
  return Math.round(v * 100) / 100;
}

function oneDecimal(v: number): string {
  return v.toFixed(1);
}

interface DerivState {
  fnId: DerivativeFnId;
  x0: number;
  h: number;
  zoom: number;
  view: number[]; // [xMin, xMax, yMin, yMax] displayed (decays toward target)
  viewReady: boolean;
  drag: null | "p0" | "p1";
  dragOffset: number;
  selected: "p0" | "p1";
}

export function DerivativeSecantScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const initial = getDerivativeFnPreset("x2");
  const [fnId, setFnId] = useState<DerivativeFnId>(initial.id);
  const [x0, setX0] = useState(initial.defaultX0);
  const [h, setH] = useState(initial.defaultH);
  const [zoom, setZoom] = useState<number>(1);
  const [dragHandle, setDragHandle] = useState<null | "p0" | "p1">(null);

  const stateRef = useRef<DerivState>({
    fnId: initial.id,
    x0: initial.defaultX0,
    h: initial.defaultH,
    zoom: 1,
    view: [initial.xMin, initial.xMax, initial.yMin, initial.yMax],
    viewReady: true,
    drag: null,
    dragOffset: 0,
    selected: "p0",
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawArrow = (
      ctx: CanvasRenderingContext2D,
      x0px: number,
      y0px: number,
      x1px: number,
      y1px: number,
      color: string,
      width: number,
      head = 9,
    ) => {
      const dx = x1px - x0px;
      const dy = y1px - y0px;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;
      const ux = dx / len;
      const uy = dy / len;
      const hd = Math.min(head, len * 0.6);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0px, y0px);
      ctx.lineTo(x1px - ux * hd * 0.7, y1px - uy * hd * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1px, y1px);
      ctx.lineTo(x1px - ux * hd - uy * hd * 0.46, y1px - uy * hd + ux * hd * 0.46);
      ctx.lineTo(x1px - ux * hd + uy * hd * 0.46, y1px - uy * hd - ux * hd * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const draw = ({
      ctx,
      width: w,
      height: hPx,
      rawDt,
      palette: P,
      lang: curLang,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const meta = getDerivativeFnPreset(st.fnId);
      let moving = false;

      // Smoothly converge the view window toward the exact zoom target.
      const targetView = derivativeZoomView(st.fnId, st.x0, st.zoom);
      const targetArr = [targetView.xMin, targetView.xMax, targetView.yMin, targetView.yMax];
      if (!st.viewReady) {
        st.view = [...targetArr];
        st.viewReady = true;
      } else if (expDecayArray(st.view, targetArr, rawDt, 13, 2e-4)) {
        moving = true;
      }
      const view: DerivativeView = {
        xMin: st.view[0],
        xMax: st.view[1],
        yMin: st.view[2],
        yMax: st.view[3],
      };

      const plot = computePlot(w, hPx);
      const toPx = (wx: number, wy: number): [number, number] => [
        plot.x + ((wx - view.xMin) / (view.xMax - view.xMin)) * plot.w,
        plot.y + ((view.yMax - wy) / (view.yMax - view.yMin)) * plot.h,
      ];
      const fromPx = (px: number, py: number): [number, number] => [
        view.xMin + ((px - plot.x) / plot.w) * (view.xMax - view.xMin),
        view.yMax - ((py - plot.y) / plot.h) * (view.yMax - view.yMin),
      ];

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, hPx);

      // Clip region for the plot body
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.x, plot.y, plot.w, plot.h);
      ctx.clip();

      // Plot backing
      ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.02)" : "rgba(20,34,56,0.018)";
      ctx.fillRect(plot.x, plot.y, plot.w, plot.h);

      // Grid
      const xStep = niceStep(view.xMax - view.xMin, w < 460 ? 5 : 7);
      const yStep = niceStep(view.yMax - view.yMin, 6);
      const gxStart = Math.ceil(view.xMin / xStep) * xStep;
      const gyStart = Math.ceil(view.yMin / yStep) * yStep;
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = gxStart; gx <= view.xMax + 1e-9; gx += xStep) {
        const [px] = toPx(gx, 0);
        ctx.moveTo(px, plot.y);
        ctx.lineTo(px, plot.y + plot.h);
      }
      for (let gy = gyStart; gy <= view.yMax + 1e-9; gy += yStep) {
        const [, py] = toPx(0, gy);
        ctx.moveTo(plot.x, py);
        ctx.lineTo(plot.x + plot.w, py);
      }
      ctx.stroke();

      // Axes
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      if (view.yMin < 0 && view.yMax > 0) {
        const [, zeroY] = toPx(0, 0);
        ctx.moveTo(plot.x, zeroY);
        ctx.lineTo(plot.x + plot.w, zeroY);
      }
      if (view.xMin < 0 && view.xMax > 0) {
        const [zeroX] = toPx(0, 0);
        ctx.moveTo(zeroX, plot.y);
        ctx.lineTo(zeroX, plot.y + plot.h);
      }
      ctx.stroke();
      ctx.restore();

      // Curve f(x)
      ctx.save();
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      const curveSamples = Math.max(120, Math.ceil(plot.w / 1.5));
      for (let i = 0; i <= curveSamples; i++) {
        const u = i / curveSamples;
        const wx = view.xMin + u * (view.xMax - view.xMin);
        const wy = evalDerivativeFn(st.fnId, wx);
        if (!Number.isFinite(wy)) continue;
        const [px, py] = toPx(wx, wy);
        const clampedY = clamp(py, plot.y - plot.h * 3, plot.y + plot.h * 4);
        if (i === 0) ctx.moveTo(px, clampedY);
        else ctx.lineTo(px, clampedY);
      }
      ctx.stroke();
      ctx.restore();

      // Points
      const y0 = evalDerivativeFn(st.fnId, st.x0);
      const x1 = st.x0 + st.h;
      const y1 = evalDerivativeFn(st.fnId, x1);
      const slopeSecant = secantSlope(st.fnId, st.x0, st.h);
      const slopeExact = evalDerivativeExact(st.fnId, st.x0);
      const [p0x, p0y] = toPx(st.x0, y0);
      const [p1x, p1y] = toPx(x1, y1);
      const [runX, runY] = toPx(x1, y0);

      // Rise / run triangle shading
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(runX, runY);
      ctx.lineTo(p1x, p1y);
      ctx.closePath();
      ctx.fillStyle = P.green;
      ctx.globalAlpha = P.isDark ? 0.16 : 0.12;
      ctx.fill();
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = P.green;
      ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(runX, runY);
      ctx.lineTo(p1x, p1y);
      ctx.stroke();
      ctx.restore();

      // Show original unit axes when zoomed in (dashed faint) so the zoom is legible
      if (st.zoom > 1.01) {
        ctx.save();
        ctx.strokeStyle = P.faint;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(plot.x, plot.y);
        ctx.lineTo(plot.x + plot.w, plot.y);
        ctx.stroke();
        ctx.restore();
      }

      // Tangent line at x₀ (dashed accent)
      ctx.save();
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2.1;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      {
        const tA = view.xMin;
        const tB = view.xMax;
        const [ax, ay] = toPx(tA, y0 + slopeExact * (tA - st.x0));
        const [bx, by] = toPx(tB, y0 + slopeExact * (tB - st.x0));
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();

      // Secant line through P₀ and P₁ (solid green)
      ctx.save();
      ctx.strokeStyle = P.green;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      {
        const tA = view.xMin;
        const tB = view.xMax;
        const [ax, ay] = toPx(tA, y0 + slopeSecant * (tA - st.x0));
        const [bx, by] = toPx(tB, y0 + slopeSecant * (tB - st.x0));
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();

      // Triangle edge labels (h and Δy) when there is enough room
      ctx.save();
      ctx.font = "700 11.5px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const runLen = Math.abs(runX - p0x);
      const riseLen = Math.abs(p1y - runY);
      const inPlot = (px: number, py: number) =>
        px > plot.x + 12 && px < plot.x + plot.w - 12 && py > plot.y + 10 && py < plot.y + plot.h - 10;
      if (runLen >= 34) {
        const lx = (p0x + runX) / 2;
        const ly = (p0y + runY) / 2 + (runY >= p0y ? 13 : -13);
        if (inPlot(lx, ly)) {
          ctx.fillStyle = P.green;
          ctx.fillText(`h = ${st.h >= 0 ? "+" : "−"}${Math.abs(st.h).toFixed(2)}`, lx, ly);
        }
      }
      if (riseLen >= 34) {
        const lx = (runX + p1x) / 2 + (p1x >= runX ? 30 : -30);
        const ly = (runY + p1y) / 2;
        if (inPlot(lx, ly)) {
          ctx.fillStyle = P.green;
          ctx.fillText(`Δy = ${y1 - y0 >= 0 ? "+" : "−"}${Math.abs(y1 - y0).toFixed(2)}`, lx, ly);
        }
      }
      ctx.restore();

      ctx.restore(); // end plot clip

      // Plot frame
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(plot.x + 0.5, plot.y + 0.5, plot.w - 1, plot.h - 1);
      ctx.restore();

      // Axis tick labels
      ctx.save();
      ctx.font = "10px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.faint;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let gx = gxStart; gx <= view.xMax + 1e-9; gx += xStep) {
        const [px] = toPx(gx, 0);
        if (px < plot.x + 12 || px > plot.x + plot.w - 12) continue;
        ctx.fillText(formatTick(gx, xStep), px, plot.y + plot.h + 5);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let gy = gyStart; gy <= view.yMax + 1e-9; gy += yStep) {
        const [, py] = toPx(0, gy);
        if (py < plot.y + 8 || py > plot.y + plot.h - 8) continue;
        ctx.fillText(formatTick(gy, yStep), plot.x - 6, py);
      }
      ctx.restore();

      // Legend row (top-left)
      ctx.save();
      ctx.font = "600 10.5px system-ui, -apple-system, sans-serif";
      ctx.textBaseline = "middle";
      const legendY = 15;
      let lx = 12;
      const items: Array<{ color: string; label: string; dashed: boolean }> = [
        { color: P.blue, label: "f(x)", dashed: false },
        {
          color: P.green,
          label: curLang === "en" ? "secant" : "割线",
          dashed: false,
        },
        {
          color: P.accent,
          label: curLang === "en" ? "tangent f′(x₀)" : "切线 f′(x₀)",
          dashed: true,
        },
      ];
      for (const item of items) {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2.1;
        ctx.setLineDash(item.dashed ? [5, 4] : []);
        ctx.beginPath();
        ctx.moveTo(lx, legendY);
        ctx.lineTo(lx + 17, legendY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = item.color;
        ctx.fillText(item.label, lx + 22, legendY + 0.5);
        lx += 22 + ctx.measureText(item.label).width + 13;
      }
      ctx.restore();

      // Zoom badge (top-right)
      if (st.zoom > 1.01) {
        const badgeText = curLang === "en" ? `Local zoom ×${st.zoom}` : `局部放大 ×${st.zoom}`;
        ctx.save();
        ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
        const tw = ctx.measureText(badgeText).width;
        const bw = tw + 16;
        const bh = 20;
        const bx = w - bw - 10;
        const by = 5;
        ctx.fillStyle = P.accentSoft;
        ctx.beginPath();
        ctx.moveTo(bx + 10, by);
        ctx.lineTo(bx + bw - 10, by);
        ctx.arcTo(bx + bw, by, bx + bw, by + 10, 10);
        ctx.lineTo(bx + bw, by + bh - 10);
        ctx.arcTo(bx + bw, by + bh, bx + bw - 10, by + bh, 10);
        ctx.lineTo(bx + 10, by + bh);
        ctx.arcTo(bx, by + bh, bx, by + bh - 10, 10);
        ctx.lineTo(bx, by + 10);
        ctx.arcTo(bx, by, bx + 10, by, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = P.accentInk;
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, bx + 8, by + bh / 2 + 0.5);
        ctx.restore();
      }

      // Draggable handles P₀ (accent) and P₁ (green)
      const drawHandle = (
        px: number,
        py: number,
        color: string,
        label: string,
        active: boolean,
        labelAbove: boolean,
      ) => {
        const visible =
          px >= plot.x - 6 && px <= plot.x + plot.w + 6 && py >= plot.y - 6 && py <= plot.y + plot.h + 6;
        if (!visible) return;
        ctx.save();
        if (active) {
          ctx.beginPath();
          ctx.arc(px, py, 16, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.16;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(px, py, active ? 7.6 : 6.4, 0, Math.PI * 2);
        ctx.fillStyle = P.pageSheet;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 2.8 : 2.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        ctx.font = "700 11px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = labelAbove ? "bottom" : "top";
        const ly = clamp(py + (labelAbove ? -10 : 10), plot.y + 12, plot.y + plot.h - 12);
        const lx2 = clamp(px, plot.x + 26, plot.x + plot.w - 26);
        ctx.lineWidth = 3;
        ctx.strokeStyle = P.pageSheet;
        ctx.strokeText(label, lx2, ly);
        ctx.fillStyle = color;
        ctx.fillText(label, lx2, ly);
        ctx.restore();
      };

      // Off-view indicator for P₁ when zoomed deeply and the neighbor leaves the frame
      const p1Visible =
        p1x >= plot.x - 6 && p1x <= plot.x + plot.w + 6 && p1y >= plot.y - 6 && p1y <= plot.y + plot.h + 6;
      if (!p1Visible) {
        const edgeX = clamp(p1x, plot.x + 14, plot.x + plot.w - 14);
        const edgeY = clamp(p1y, plot.y + 16, plot.y + plot.h - 16);
        const dirX = p1x - edgeX;
        const dirY = p1y - edgeY;
        const dLen = Math.hypot(dirX, dirY) || 1;
        drawArrow(
          ctx,
          edgeX - (dirX / dLen) * 10,
          edgeY - (dirY / dLen) * 10,
          edgeX,
          edgeY,
          P.green,
          2.2,
          8,
        );
        ctx.save();
        ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.green;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const outText = curLang === "en" ? "P₁ outside view" : "P₁ 在视野外";
        const ox = clamp(edgeX, plot.x + 52, plot.x + plot.w - 52);
        const oy = clamp(edgeY + (p1y > edgeY ? 16 : -16), plot.y + 12, plot.y + plot.h - 12);
        ctx.fillText(outText, ox, oy);
        ctx.restore();
      }

      drawHandle(p0x, p0y, P.accent, "P₀", st.drag === "p0" || st.selected === "p0", y0 >= 0 || p0y > plot.y + 60);
      if (p1Visible) {
        drawHandle(
          p1x,
          p1y,
          P.green,
          "P₁",
          st.drag === "p1" || st.selected === "p1",
          y1 >= y0 || p1y > plot.y + 60,
        );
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

  const commitParams = (nextX0: number, nextH: number) => {
    const st = stateRef.current;
    const res = normalizeSecantParams(st.fnId, nextX0, nextH);
    st.x0 = res.x0;
    st.h = res.h;
    setX0(res.x0);
    setH(res.h);
    loopRef.current?.kick();
  };

  const applyFunction = (id: DerivativeFnId) => {
    const meta = getDerivativeFnPreset(id);
    const st = stateRef.current;
    st.fnId = id;
    st.x0 = meta.defaultX0;
    st.h = meta.defaultH;
    st.zoom = 1;
    st.drag = null;
    setFnId(id);
    setX0(meta.defaultX0);
    setH(meta.defaultH);
    setZoom(1);
    setDragHandle(null);
    loopRef.current?.kick();
  };

  const applyZoom = (z: number) => {
    stateRef.current.zoom = z;
    setZoom(z);
    loopRef.current?.kick();
  };

  const resetAll = () => {
    const meta = getDerivativeFnPreset(stateRef.current.fnId);
    const st = stateRef.current;
    st.x0 = meta.defaultX0;
    st.h = meta.defaultH;
    st.zoom = 1;
    setX0(meta.defaultX0);
    setH(meta.defaultH);
    setZoom(1);
    loopRef.current?.kick();
  };

  const handleX0Slider = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    commitParams(raw, stateRef.current.h);
  };

  const handleHSlider = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    const nextH = raw;
    if (Math.abs(nextH) < DERIVATIVE_MIN_ABS_H) {
      commitParams(
        stateRef.current.x0,
        stateRef.current.h < 0 ? -DERIVATIVE_MIN_ABS_H : DERIVATIVE_MIN_ABS_H,
      );
      return;
    }
    commitParams(stateRef.current.x0, nextH);
  };

  const clientToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const st = stateRef.current;
    const plot = computePlot(rect.width, rect.height);
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const view = st.view;
    const wx = view[0] + ((px - plot.x) / plot.w) * (view[1] - view[0]);
    const wy = view[3] - ((py - plot.y) / plot.h) * (view[3] - view[2]);
    const toPx = (x: number, y: number): [number, number] => [
      plot.x + ((x - view[0]) / (view[1] - view[0])) * plot.w,
      plot.y + ((view[3] - y) / (view[3] - view[2])) * plot.h,
    ];
    const p0 = toPx(st.x0, evalDerivativeFn(st.fnId, st.x0));
    const p1 = toPx(st.x0 + st.h, evalDerivativeFn(st.fnId, st.x0 + st.h));
    return {
      px,
      py,
      wx,
      wy,
      plot,
      p0,
      p1,
      distP0: Math.hypot(px - p0[0], py - p0[1]),
      distP1: Math.hypot(px - p1[0], py - p1[1]),
      insidePlot: px >= plot.x && px <= plot.x + plot.w && py >= plot.y && py <= plot.y + plot.h,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = clientToWorld(e.clientX, e.clientY);
    if (!hit) return;
    const st = stateRef.current;
    let picked: null | "p0" | "p1" = null;
    let offset = 0;
    if (hit.distP0 <= HIT_RADIUS_PX || hit.distP1 <= HIT_RADIUS_PX) {
      if (hit.distP0 <= hit.distP1 && hit.distP0 <= HIT_RADIUS_PX) {
        picked = "p0";
        offset = hit.wx - st.x0;
      } else if (hit.distP1 <= HIT_RADIUS_PX) {
        picked = "p1";
        offset = hit.wx - (st.x0 + st.h);
      }
    } else if (hit.insidePlot) {
      const rawX = snap(hit.wx);
      if (Math.abs(rawX - st.x0) <= Math.abs(rawX - (st.x0 + st.h))) {
        picked = "p0";
        offset = 0;
      } else {
        picked = "p1";
        offset = 0;
      }
    }
    if (!picked) return;
    st.drag = picked;
    st.dragOffset = offset;
    st.selected = picked;
    setDragHandle(picked);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (hit.insidePlot && hit.distP0 > HIT_RADIUS_PX && hit.distP1 > HIT_RADIUS_PX) {
      applyDragAt(hit.wx);
    } else {
      loopRef.current?.kick();
    }
  };

  const applyDragAt = (rawWx: number) => {
    const st = stateRef.current;
    const meta = getDerivativeFnPreset(st.fnId);
    const pad = 0.06;
    const lo = meta.xMin + pad;
    const hi = meta.xMax - pad;
    if (st.drag === "p0") {
      let nx0 = clamp(rawWx - st.dragOffset, lo, hi);
      if (st.h > 0) nx0 = clamp(nx0, lo, hi - st.h);
      else nx0 = clamp(nx0, lo - st.h, hi);
      commitParams(snap(nx0), st.h);
    } else if (st.drag === "p1") {
      const nx1 = clamp(rawWx - st.dragOffset, lo, hi);
      let nh = snap(nx1 - st.x0);
      if (Math.abs(nh) < DERIVATIVE_MIN_ABS_H) {
        nh = nh < 0 ? -DERIVATIVE_MIN_ABS_H : DERIVATIVE_MIN_ABS_H;
      }
      commitParams(st.x0, nh);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.drag) return;
    const hit = clientToWorld(e.clientX, e.clientY);
    if (!hit) return;
    applyDragAt(hit.wx);
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.drag) return;
    st.drag = null;
    setDragHandle(null);
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
      return;
    }
    if (e.key === "z" || e.key === "Z") {
      e.preventDefault();
      const idx = DERIVATIVE_ZOOM_LEVELS.indexOf(st.zoom as (typeof DERIVATIVE_ZOOM_LEVELS)[number]);
      const next = DERIVATIVE_ZOOM_LEVELS[(idx + 1) % DERIVATIVE_ZOOM_LEVELS.length];
      applyZoom(next);
      return;
    }
    const step = e.shiftKey ? SNAP_KEY * 4 : SNAP_KEY;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const dir = e.key === "ArrowLeft" ? -1 : 1;
      commitParams(snap(st.x0 + dir * step), st.h);
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const dir = e.key === "ArrowUp" ? 1 : -1;
      let nh = snap(st.h + dir * step);
      if (Math.abs(nh) < DERIVATIVE_MIN_ABS_H) {
        nh = nh < 0 ? -DERIVATIVE_MIN_ABS_H : DERIVATIVE_MIN_ABS_H;
      }
      nh = clamp(nh, -DERIVATIVE_MAX_ABS_H, DERIVATIVE_MAX_ABS_H);
      commitParams(st.x0, nh);
    }
  };

  const meta = getDerivativeFnPreset(fnId);
  const slope = secantSlope(fnId, x0, h);
  const exact = evalDerivativeExact(fnId, x0);
  const err = secantError(fnId, x0, h);

  const x0SliderMin = meta.xMin + 0.06;
  const x0SliderMax = meta.xMax - 0.06;
  const x0Pct = ((x0 - x0SliderMin) / (x0SliderMax - x0SliderMin)) * 100;
  const hPct = ((h + DERIVATIVE_MAX_ABS_H) / (DERIVATIVE_MAX_ABS_H * 2)) * 100;

  const probeText =
    dragHandle === "p0"
      ? lang === "en"
        ? `Dragging P₀: x₀ = ${x0.toFixed(2)}, h = ${h.toFixed(2)}`
        : `正在拖动 P₀：x₀ = ${x0.toFixed(2)}，h = ${h.toFixed(2)}`
      : dragHandle === "p1"
        ? lang === "en"
          ? `Dragging P₁: x₀ + h = ${(x0 + h).toFixed(2)}, h = ${h.toFixed(2)}`
          : `正在拖动 P₁：x₀ + h = ${(x0 + h).toFixed(2)}，h = ${h.toFixed(2)}`
        : lang === "en"
          ? `${meta.formula}, ${meta.derivativeFormula}. Drag P₀ (x₀) or P₁ (x₀ + h); shrink |h| or turn on local zoom to watch the secant merge into the tangent.`
          : `${meta.formula}，${meta.derivativeFormula}。拖动 P₀（x₀）或 P₁（x₀+h）；缩小 |h| 或开启局部放大，看割线逐步贴合切线。`;

  const readoutText = `x₀ = ${x0.toFixed(2)} · h = ${formatSigned(h, 2)} · Δy/h = ${formatSigned(slope)} · f′(x₀) = ${formatSigned(exact)} · |${lang === "en" ? "err" : "误差"}| = ${formatSigned(err)}`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "导数与割线：局部线性化、差商与切线",
        en: "Derivative & Secant: Local Linearity, Difference Quotient and Tangent",
      }}
      stageHeight={350}
      mobileStageHeight={310}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="基点 x₀" en="Base x₀" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${x0Pct}%` } as CSSProperties}
              min={x0SliderMin}
              max={x0SliderMax}
              step={0.05}
              value={x0}
              onChange={(e) => handleX0Slider(Number(e.target.value))}
              {...uiLabel("调节基点 x₀", "Adjust base point x₀")}
            />
            <span className={styles.sliderVal}>{x0.toFixed(2)}</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="增量 h" en="Step h" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${clamp(hPct, 0, 100)}%` } as CSSProperties}
              min={-DERIVATIVE_MAX_ABS_H}
              max={DERIVATIVE_MAX_ABS_H}
              step={0.01}
              value={h}
              onChange={(e) => handleHSlider(Number(e.target.value))}
              {...uiLabel("调节增量 h（h 不为 0）", "Adjust step h (h is never zero)")}
            />
            <span className={styles.sliderVal}>{formatSigned(h, 2)}</span>
          </label>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("函数预设", "Function presets")}>
            {DERIVATIVE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.btn}
                aria-pressed={fnId === p.id}
                onClick={() => applyFunction(p.id)}
              >
                <UiText zh={p.zh} en={p.en} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup} role="group" {...uiLabel("局部放大倍率", "Local zoom level")}>
            {DERIVATIVE_ZOOM_LEVELS.map((z) => (
              <button
                key={z}
                type="button"
                className={styles.btn}
                aria-pressed={zoom === z}
                onClick={() => applyZoom(z)}
                {...uiLabel(
                  z === 1 ? "原始视野 1 倍" : `局部放大 ${z} 倍`,
                  z === 1 ? "Original view, 1×" : `Local zoom ${z}×`,
                )}
              >
                {z === 1 ? <UiText zh="1×" en="1×" /> : <UiText zh={`局部放大 ${z}×`} en={`Zoom ${z}×`} />}
              </button>
            ))}
          </div>
          <button type="button" className={styles.btn} onClick={resetAll}>
            <UiText zh="重置" en="Reset" />
          </button>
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
          "导数与割线交互画布。拖动 P₀ 或 P₁ 圆点改变基点和增量，方向键左右移动 x₀，上下调节 h，Z 键切换局部放大，R 键重置",
          "Derivative and secant canvas. Drag P₀ or P₁ to change the base point and step; Left/Right move x₀, Up/Down adjust h, Z cycles local zoom, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
