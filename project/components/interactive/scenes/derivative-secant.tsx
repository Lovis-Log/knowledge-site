"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecayArray,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
  type CanvasLoopOptions,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  SECANT_COINCIDENT_EPS,
  SECANT_PRESETS,
  SECANT_STEP_H,
  SECANT_STEP_X0,
  SECANT_ZOOM_LEVELS,
  beginSecantDrag,
  consumeSecantDragMove,
  evalSecantFn,
  evaluateSecantState,
  finishSecantDrag,
  getSecantPreset,
  isSecantPointInDomain,
  moveInteractiveSecantBase,
  normalizeInteractiveSecantParams,
  recordSecantDragMove,
  resolveDerivativeSecantConfig,
  secantBaseX0Bounds,
  secantX0Bounds,
  secantZoomView,
  stepSecantH,
  type NormalizeSecantOptions,
  type SecantDragHandle,
  type SecantDragSession,
  type SecantFnId,
  type SecantSceneContext,
} from "./derivative-secant-model";
import type { DerivativeView } from "./pro-math-models";
import styles from "../interactive.module.css";
import localStyles from "./derivative-secant.module.css";

type DerivativeSecantSceneProps = SceneComponentProps & {
  sceneContext?: SecantSceneContext;
  onFirstFrame?: () => void;
  onError?: (error: unknown) => void;
};

const TOP_PAD = 34;
const BOTTOM_PAD = 24;

interface DerLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CachedCanvasGeometry {
  left: number;
  width: number;
  height: number;
  plot: DerLayout;
}

function computePlot(w: number, h: number): DerLayout {
  const left = w < 420 ? 36 : 44;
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
  return abs.toFixed(decimals).replace("-", "−");
}

function formatSigned(value: number, digits = 3): string {
  const clean = Math.abs(value) < 0.5 * Math.pow(10, -digits) ? 0 : value;
  return clean.toFixed(digits).replace("-", "−");
}

function formatSignedPlus(value: number, digits = 2): string {
  const clean = Math.abs(value) < 0.5 * Math.pow(10, -digits) ? 0 : value;
  const absStr = Math.abs(clean).toFixed(digits);
  if (clean > 0) return `+${absStr}`;
  if (clean < 0) return `−${absStr}`;
  return absStr;
}

interface DerivState {
  fnId: SecantFnId;
  x0: number;
  h: number;
  zoom: number;
  hMin: number;
  hMax: number;
  view: number[]; // [xMin, xMax, yMin, yMax]
  viewReady: boolean;
  hoveredHandle: SecantDragHandle | null;
}

export function DerivativeSecantScene(props: DerivativeSecantSceneProps) {
  const { sceneId, sceneContext, onFirstFrame, onError } = props;
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const p0GripRef = useRef<HTMLDivElement>(null);
  const p1GripRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);
  const dragRef = useRef<SecantDragSession | null>(null);
  const rectCacheRef = useRef<CachedCanvasGeometry | null>(null);

  // Leaf DOM refs updated directly in draw() so drag frames stay same-frame synced
  // without React re-renders inside pointermove.
  const leafX0Ref = useRef<HTMLSpanElement>(null);
  const leafHRef = useRef<HTMLSpanElement>(null);
  const leafSlopeRef = useRef<HTMLSpanElement>(null);
  const leafTangentRef = useRef<HTMLSpanElement>(null);
  const leafErrRef = useRef<HTMLSpanElement>(null);

  const onFirstFrameRef = useRef(onFirstFrame);
  const onErrorRef = useRef(onError);
  onFirstFrameRef.current = onFirstFrame;
  onErrorRef.current = onError;

  const config = resolveDerivativeSecantConfig(sceneContext);
  const initialMeta = getSecantPreset(config.initialFnId);

  const [fnId, setFnId] = useState<SecantFnId>(config.initialFnId);
  const [x0, setX0] = useState<number>(config.initialX0);
  const [h, setH] = useState<number>(config.initialH);
  const [zoom, setZoom] = useState<number>(1);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const stateRef = useRef<DerivState>({
    fnId: config.initialFnId,
    x0: config.initialX0,
    h: config.initialH,
    zoom: 1,
    hMin: config.hMin,
    hMax: config.hMax,
    view: [initialMeta.xMin, initialMeta.xMax, initialMeta.yMin, initialMeta.yMax],
    viewReady: true,
    hoveredHandle: null,
  });

  const getNormalizeOptions = (): NormalizeSecantOptions => ({
    hMin: stateRef.current.hMin,
    hMax: stateRef.current.hMax,
    decimals: 2,
  });

  const getCanvasGeometry = (): CachedCanvasGeometry | null => {
    if (rectCacheRef.current) return rectCacheRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const geom: CachedCanvasGeometry = {
      left: rect.left,
      width: rect.width,
      height: rect.height,
      plot: computePlot(rect.width, rect.height),
    };
    rectCacheRef.current = geom;
    return geom;
  };

  const clientXToWorldX = (clientX: number): number | null => {
    const geom = getCanvasGeometry();
    if (!geom) return null;
    const view = stateRef.current.view;
    const px = clientX - geom.left;
    return view[0] + ((px - geom.plot.x) / geom.plot.w) * (view[1] - view[0]);
  };

  const setGripDraggingAttr = (handle: SecantDragHandle | null) => {
    if (p0GripRef.current) {
      if (handle === "p0") p0GripRef.current.setAttribute("data-dragging", "true");
      else p0GripRef.current.removeAttribute("data-dragging");
    }
    if (p1GripRef.current) {
      if (handle === "p1") p1GripRef.current.setAttribute("data-dragging", "true");
      else p1GripRef.current.removeAttribute("data-dragging");
    }
  };

  const syncLeafReadout = (
    curFnId: SecantFnId,
    curX0: number,
    curH: number,
    curLang: "zh" | "en",
  ) => {
    const ev = evaluateSecantState(curFnId, curX0, curH);
    if (leafX0Ref.current) leafX0Ref.current.textContent = formatSigned(ev.x0, 2);
    if (leafHRef.current) leafHRef.current.textContent = formatSignedPlus(ev.h, 2);
    if (leafSlopeRef.current) {
      if (ev.secantStatus === "defined" && ev.secantSlope !== null) {
        leafSlopeRef.current.textContent = formatSigned(ev.secantSlope, 3);
        leafSlopeRef.current.classList.remove(localStyles.readoutUndefined);
      } else {
        leafSlopeRef.current.textContent =
          curLang === "en" ? "Undefined" : "未定义";
        leafSlopeRef.current.classList.add(localStyles.readoutUndefined);
      }
    }
    if (leafTangentRef.current) {
      if (ev.tangent.status === "differentiable" && ev.tangent.exactDerivative !== null) {
        leafTangentRef.current.textContent = formatSigned(ev.tangent.exactDerivative, 3);
      } else if (ev.tangent.status === "corner") {
        leafTangentRef.current.textContent =
          curLang === "en" ? "None (−1 ≠ +1)" : "不存在（−1 ≠ +1）";
      } else {
        leafTangentRef.current.textContent =
          curLang === "en" ? "None (+∞)" : "不存在（+∞）";
      }
    }
    if (leafErrRef.current) {
      if (ev.secantError !== null) {
        leafErrRef.current.textContent = formatSigned(ev.secantError, 3);
      } else {
        leafErrRef.current.textContent = "—";
      }
    }
  };

  const cancelActiveDrag = (pointerId?: number) => {
    const active = dragRef.current;
    if (!active) return;
    const pid = pointerId ?? active.pointerId;
    const res = finishSecantDrag(
      active,
      pid,
      false,
      stateRef.current.fnId,
      stateRef.current.x0,
      stateRef.current.h,
      undefined,
      getNormalizeOptions(),
    );
    if (!res.handled) return;

    dragRef.current = null;
    setGripDraggingAttr(null);
    if (stateRef.current.hoveredHandle === active.handle) stateRef.current.hoveredHandle = null;
    const gripEl = active.handle === "p0" ? p0GripRef.current : p1GripRef.current;
    if (gripEl && gripEl.hasPointerCapture(pid)) {
      gripEl.releasePointerCapture(pid);
    }

    stateRef.current.x0 = res.x0;
    stateRef.current.h = res.h;
    setX0(res.x0);
    setH(res.h);
    setAnnouncement(
      lang === "en"
        ? `Drag canceled; restored x₀ = ${formatSigned(res.x0, 2)}, h = ${formatSignedPlus(res.h, 2)}.`
        : `已取消拖动，恢复为 x₀ = ${formatSigned(res.x0, 2)}，h = ${formatSignedPlus(res.h, 2)}。`,
    );
    loopRef.current?.kick();
  };

  const abortActiveDrag = () => {
    const active = dragRef.current;
    if (!active) return;
    dragRef.current = null;
    setGripDraggingAttr(null);
    if (stateRef.current.hoveredHandle === active.handle) stateRef.current.hoveredHandle = null;
    const gripEl = active.handle === "p0" ? p0GripRef.current : p1GripRef.current;
    if (gripEl && gripEl.hasPointerCapture(active.pointerId)) {
      gripEl.releasePointerCapture(active.pointerId);
    }
  };

  useEffect(() => {
    const nextConfig = resolveDerivativeSecantConfig(sceneContext);
    const meta = getSecantPreset(nextConfig.initialFnId);
    const st = stateRef.current;
    abortActiveDrag();
    st.fnId = nextConfig.initialFnId;
    st.x0 = nextConfig.initialX0;
    st.h = nextConfig.initialH;
    st.zoom = 1;
    st.hMin = nextConfig.hMin;
    st.hMax = nextConfig.hMax;
    st.view = [meta.xMin, meta.xMax, meta.yMin, meta.yMax];
    st.viewReady = true;
    setFnId(nextConfig.initialFnId);
    setX0(nextConfig.initialX0);
    setH(nextConfig.initialH);
    setZoom(1);
    setAnnouncement(null);
    loopRef.current?.kick();
  }, [sceneContext?.book, sceneContext?.chapter]);

  useEffect(() => {
    const onGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && dragRef.current) {
        e.preventDefault();
        cancelActiveDrag();
      }
    };
    const onWindowBlur = () => {
      if (dragRef.current) cancelActiveDrag();
    };
    const invalidateRect = () => {
      rectCacheRef.current = null;
    };
    document.addEventListener("keydown", onGlobalKeyDown);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("scroll", invalidateRect, { passive: true, capture: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    return () => {
      document.removeEventListener("keydown", onGlobalKeyDown);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("scroll", invalidateRect, true);
      window.removeEventListener("resize", invalidateRect);
    };
  }, [lang]);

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
      dt,
      palette: P,
      lang: curLang,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      rectCacheRef.current = null;

      // Consume latest queued drag move once per animation frame (no solving in pointermove).
      if (dragRef.current?.dirty) {
        const applied = consumeSecantDragMove(
          dragRef.current,
          st.fnId,
          st.x0,
          st.h,
          { hMin: st.hMin, hMax: st.hMax, decimals: 2 },
        );
        if (applied) {
          st.x0 = applied.x0;
          st.h = applied.h;
        }
      }

      let moving = false;
      const targetView = secantZoomView(st.fnId, st.x0, st.zoom);
      const targetArr = [targetView.xMin, targetView.xMax, targetView.yMin, targetView.yMax];
      if (!st.viewReady) {
        st.view = [...targetArr];
        st.viewReady = true;
      } else if (expDecayArray(st.view, targetArr, dt, 13, 2e-4)) {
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

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, hPx);

      // Single evaluation for this frame so geometry and readouts always match.
      const ev = evaluateSecantState(st.fnId, st.x0, st.h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.x, plot.y, plot.w, plot.h);
      ctx.clip();

      ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.02)" : "rgba(20,34,56,0.018)";
      ctx.fillRect(plot.x, plot.y, plot.w, plot.h);

      // Domain shading for functions with restricted domain (e.g. √x on x < 0)
      const meta = getSecantPreset(st.fnId);
      if (meta.domainMin !== null && view.xMin < meta.domainMin) {
        const [domX] = toPx(meta.domainMin, 0);
        ctx.fillStyle = P.isDark ? "rgba(229,125,110,0.08)" : "rgba(184,68,52,0.06)";
        ctx.fillRect(plot.x, plot.y, Math.max(0, domX - plot.x), plot.h);
      }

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

      // Curve f(x) (domain-aware polyline)
      ctx.save();
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      const curveSamples = Math.max(140, Math.ceil(plot.w / 1.5));
      let penDown = false;
      for (let i = 0; i <= curveSamples; i++) {
        const u = i / curveSamples;
        const wx = view.xMin + u * (view.xMax - view.xMin);
        if (!isSecantPointInDomain(st.fnId, wx)) {
          penDown = false;
          continue;
        }
        const wy = evalSecantFn(st.fnId, wx);
        if (!Number.isFinite(wy)) {
          penDown = false;
          continue;
        }
        const [px, py] = toPx(wx, wy);
        const clampedY = clamp(py, plot.y - plot.h * 3, plot.y + plot.h * 4);
        if (!penDown) {
          ctx.moveTo(px, clampedY);
          penDown = true;
        } else {
          ctx.lineTo(px, clampedY);
        }
      }
      ctx.stroke();
      ctx.restore();

      const y0 = ev.y0 ?? 0;
      const [p0x, p0y] = toPx(ev.x0, y0);
      const y1 = ev.y1 ?? y0;
      const [p1x, p1y] = toPx(ev.x1, y1);
      const [runX, runY] = toPx(ev.x1, y0);

      // Rise / run triangle & secant line ONLY when h ≠ 0 and in domain
      if (ev.secantStatus === "defined" && ev.secantSlope !== null && ev.deltaY !== null) {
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

        // Secant line
        ctx.save();
        ctx.strokeStyle = P.green;
        ctx.lineWidth = 2.35;
        ctx.beginPath();
        const [ax, ay] = toPx(view.xMin, y0 + ev.secantSlope * (view.xMin - ev.x0));
        const [bx, by] = toPx(view.xMax, y0 + ev.secantSlope * (view.xMax - ev.x0));
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();

        // Triangle edge labels (h and Δy)
        ctx.save();
        ctx.font = "700 11.5px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const runLen = Math.abs(runX - p0x);
        const riseLen = Math.abs(p1y - runY);
        const inPlot = (px: number, py: number) =>
          px > plot.x + 12 &&
          px < plot.x + plot.w - 12 &&
          py > plot.y + 10 &&
          py < plot.y + plot.h - 10;
        if (runLen >= 38) {
          const lx = (p0x + runX) / 2;
          const ly = (p0y + runY) / 2 + (runY >= p0y ? 14 : -14);
          if (inPlot(lx, ly)) {
            ctx.fillStyle = P.green;
            ctx.fillText(`h = ${formatSignedPlus(ev.h, 2)}`, lx, ly);
          }
        }
        if (riseLen >= 34) {
          const lx = (runX + p1x) / 2 + (p1x >= runX ? 34 : -34);
          const ly = (runY + p1y) / 2;
          if (inPlot(lx, ly)) {
            ctx.fillStyle = P.green;
            ctx.fillText(`Δy = ${formatSignedPlus(ev.deltaY, 2)}`, lx, ly);
          }
        }
        ctx.restore();
      }

      // Tangent line ONLY when differentiable at x₀
      if (ev.tangent.status === "differentiable" && ev.tangent.exactDerivative !== null) {
        const slopeExact = ev.tangent.exactDerivative;
        ctx.save();
        ctx.strokeStyle = P.accent;
        ctx.lineWidth = 2.1;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        const [ax, ay] = toPx(view.xMin, y0 + slopeExact * (view.xMin - ev.x0));
        const [bx, by] = toPx(view.xMax, y0 + slopeExact * (view.xMax - ev.x0));
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // end plot clip

      // Plot frame
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(plot.x + 0.5, plot.y + 0.5, plot.w - 1, plot.h - 1);
      ctx.restore();

      // Axis ticks
      ctx.save();
      ctx.font = "10.5px system-ui, -apple-system, sans-serif";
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

      // Top-left legend
      ctx.save();
      ctx.font = "600 10.5px system-ui, -apple-system, sans-serif";
      ctx.textBaseline = "middle";
      const legendY = 15;
      let lx = 12;
      const items: Array<{ color: string; label: string; dashed: boolean }> = [
        { color: P.blue, label: "f(x)", dashed: false },
        {
          color: ev.secantStatus === "coincident" ? P.danger : P.green,
          label:
            ev.secantStatus === "coincident"
              ? curLang === "en"
                ? "secant (undefined)"
                : "割线（重合未定义）"
              : curLang === "en"
                ? "secant PQ"
                : "割线 PQ",
          dashed: false,
        },
        {
          color: P.accent,
          label:
            ev.tangent.status === "differentiable"
              ? curLang === "en"
                ? "tangent f′(x₀)"
                : "切线 f′(x₀)"
              : curLang === "en"
                ? "non-differentiable"
                : "此处不可导",
          dashed: true,
        },
      ];
      for (const item of items) {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2.1;
        ctx.setLineDash(item.dashed ? [5, 4] : []);
        ctx.beginPath();
        ctx.moveTo(lx, legendY);
        ctx.lineTo(lx + 16, legendY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = item.color;
        ctx.fillText(item.label, lx + 21, legendY + 0.5);
        lx += 21 + ctx.measureText(item.label).width + 12;
      }
      ctx.restore();

      // Zoom badge (top-right)
      if (st.zoom > 1.01) {
        const badgeText = curLang === "en" ? `Zoom ×${st.zoom}` : `局部放大 ×${st.zoom}`;
        ctx.save();
        ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
        const tw = ctx.measureText(badgeText).width;
        const bw = tw + 16;
        const bh = 20;
        const bx = w - bw - 10;
        const by = 5;
        ctx.fillStyle = P.accentSoft;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 10);
        ctx.fill();
        ctx.fillStyle = P.accentInk;
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, bx + 8, by + bh / 2 + 0.5);
        ctx.restore();
      }

      // Draw handles
      const drawHandle = (
        px: number,
        py: number,
        color: string,
        label: string,
        active: boolean,
        labelAbove: boolean,
      ) => {
        const visible =
          px >= plot.x - 6 &&
          px <= plot.x + plot.w + 6 &&
          py >= plot.y - 6 &&
          py <= plot.y + plot.h + 6;
        if (!visible) return false;
        ctx.save();
        if (active) {
          ctx.beginPath();
          ctx.arc(px, py, 16, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.18;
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
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        ctx.font = "700 11.5px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = labelAbove ? "bottom" : "top";
        const ly = clamp(py + (labelAbove ? -11 : 11), plot.y + 13, plot.y + plot.h - 13);
        const lx2 = clamp(px, plot.x + 28, plot.x + plot.w - 28);
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = P.pageSheet;
        ctx.strokeText(label, lx2, ly);
        ctx.fillStyle = color;
        ctx.fillText(label, lx2, ly);
        ctx.restore();
        return true;
      };

      const p0Visible =
        p0x >= plot.x - 6 &&
        p0x <= plot.x + plot.w + 6 &&
        p0y >= plot.y - 6 &&
        p0y <= plot.y + plot.h + 6;
      const p1Visible =
        p1x >= plot.x - 6 &&
        p1x <= plot.x + plot.w + 6 &&
        p1y >= plot.y - 6 &&
        p1y <= plot.y + plot.h + 6;

      if (!p1Visible && ev.secantStatus === "defined") {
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
        const outText = curLang === "en" ? "Q outside view" : "Q 在视野外";
        const ox = clamp(edgeX, plot.x + 48, plot.x + plot.w - 48);
        const oy = clamp(edgeY + (p1y > edgeY ? 16 : -16), plot.y + 12, plot.y + plot.h - 12);
        ctx.fillText(outText, ox, oy);
        ctx.restore();
      }

      // Halo only while dragging or while a fine pointer is over the handle.
      const activeHandle = dragRef.current?.handle ?? st.hoveredHandle;
      if (ev.secantStatus === "coincident") {
        drawHandle(
          p0x,
          p0y,
          P.danger,
          "P = Q",
          activeHandle !== null,
          y0 >= 0 || p0y > plot.y + 60,
        );
      } else {
        drawHandle(
          p0x,
          p0y,
          P.accent,
          "P",
          activeHandle === "p0",
          y0 >= 0 || p0y > plot.y + 60,
        );
        if (p1Visible) {
          drawHandle(
            p1x,
            p1y,
            P.green,
            "Q",
            activeHandle === "p1",
            y1 >= y0 || p1y > plot.y + 60,
          );
        }
      }

      // Sync local DOM grips directly to drawn pixel coordinates (no React re-render per frame).
      if (p0GripRef.current) {
        if (p0Visible) {
          p0GripRef.current.style.visibility = "visible";
          p0GripRef.current.style.transform = `translate(${p0x.toFixed(1)}px, ${p0y.toFixed(1)}px)`;
        } else {
          p0GripRef.current.style.visibility = "hidden";
        }
      }
      if (p1GripRef.current) {
        if (p1Visible) {
          p1GripRef.current.style.visibility = "visible";
          p1GripRef.current.style.transform = `translate(${p1x.toFixed(1)}px, ${p1y.toFixed(1)}px)`;
        } else {
          p1GripRef.current.style.visibility = "hidden";
        }
      }

      syncLeafReadout(st.fnId, st.x0, st.h, curLang);
      return moving;
    };

    const loopOptions: CanvasLoopOptions = {
      onFirstFrame: () => onFirstFrameRef.current?.(),
    };
    // Legacy mounts have no error handler: keep createCanvasLoop's visible error path.
    if (onErrorRef.current) {
      loopOptions.onError = (err: unknown) => onErrorRef.current?.(err);
    }
    const loop = createCanvasLoop(canvas, draw, loopOptions);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const commitParams = (nextX0: number, nextH: number, note?: string) => {
    const st = stateRef.current;
    const res = normalizeInteractiveSecantParams(
      st.fnId,
      nextX0,
      nextH,
      getNormalizeOptions(),
    );
    st.x0 = res.x0;
    st.h = res.h;
    setX0(res.x0);
    setH(res.h);
    if (note !== undefined) setAnnouncement(note || null);
    else setAnnouncement(null);
    loopRef.current?.kick();
  };

  const commitBaseX0 = (rawX0: number) => {
    const st = stateRef.current;
    const res = moveInteractiveSecantBase(st.fnId, rawX0, st.h, getNormalizeOptions());
    st.x0 = res.x0;
    st.h = res.h;
    setX0(res.x0);
    setH(res.h);
    setAnnouncement(null);
    loopRef.current?.kick();
  };

  const applyFunction = (id: SecantFnId) => {
    const meta = getSecantPreset(id);
    const st = stateRef.current;
    abortActiveDrag();
    st.fnId = id;
    if (id === "x2" && config.isCampusLecture11) {
      st.x0 = config.initialX0;
      st.h = config.initialH;
      st.hMin = config.hMin;
      st.hMax = config.hMax;
    } else {
      st.x0 = meta.defaultX0;
      st.h = meta.defaultH;
      st.hMin = meta.hMin;
      st.hMax = meta.hMax;
    }
    st.zoom = 1;
    setFnId(id);
    setX0(st.x0);
    setH(st.h);
    setZoom(1);
    // Show the new preset's formula and domain/differentiability note right away.
    setAnnouncement(null);
    loopRef.current?.kick();
  };

  const applyZoom = (z: number) => {
    abortActiveDrag();
    stateRef.current.zoom = z;
    setZoom(z);
    setAnnouncement(lang === "en" ? `Zoom set to ${z}×.` : `局部放大已切换为 ${z}×。`);
    loopRef.current?.kick();
  };

  const resetAll = () => {
    const st = stateRef.current;
    abortActiveDrag();
    const meta = getSecantPreset(st.fnId);
    if (st.fnId === "x2" && config.isCampusLecture11) {
      st.x0 = config.initialX0;
      st.h = config.initialH;
      st.hMin = config.hMin;
      st.hMax = config.hMax;
    } else {
      st.x0 = meta.defaultX0;
      st.h = meta.defaultH;
      st.hMin = meta.hMin;
      st.hMax = meta.hMax;
    }
    st.zoom = 1;
    setX0(st.x0);
    setH(st.h);
    setZoom(1);
    setAnnouncement(lang === "en" ? "Reset to default parameters." : "已重置为默认参数。");
    loopRef.current?.kick();
  };

  const setQuickH = (targetH: number) => {
    const st = stateRef.current;
    const res = normalizeInteractiveSecantParams(st.fnId, st.x0, targetH, getNormalizeOptions());
    // Let the shared probe describe side, coincidence, and corner/boundary cases for the new h.
    commitParams(res.x0, res.h, "");
  };

  // ---- Local DOM grip pointer handlers (strict pointer-capture & cancel contract) ----
  const handleGripPointerDown = (
    handle: SecantDragHandle,
    e: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (dragRef.current !== null) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    rectCacheRef.current = null;
    const worldX = clientXToWorldX(e.clientX);
    if (worldX === null) return;

    const st = stateRef.current;
    dragRef.current = beginSecantDrag(e.pointerId, handle, st.x0, st.h, worldX);
    setGripDraggingAttr(handle);
    e.currentTarget.setPointerCapture(e.pointerId);
    loopRef.current?.kick();
  };

  const handleGripPointerMove = (
    handle: SecantDragHandle,
    e: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== e.pointerId) {
      // Restore the fine-pointer hover halo once the drag has ended.
      if (!active && e.pointerType === "mouse" && stateRef.current.hoveredHandle !== handle) {
        stateRef.current.hoveredHandle = handle;
        loopRef.current?.kick();
      }
      return;
    }
    const worldX = clientXToWorldX(e.clientX);
    if (worldX === null) return;
    // Queue latest input only; draw() consumes once per frame (no setState here).
    if (recordSecantDragMove(active, e.pointerId, worldX)) {
      loopRef.current?.kick();
    }
  };

  const handleGripPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    const finalWorldX = clientXToWorldX(e.clientX) ?? undefined;
    const res = finishSecantDrag(
      active,
      e.pointerId,
      true,
      stateRef.current.fnId,
      stateRef.current.x0,
      stateRef.current.h,
      finalWorldX,
      getNormalizeOptions(),
    );
    if (!res.handled) return;

    // Clear active session BEFORE releasing capture so lostpointercapture never double-fires.
    dragRef.current = null;
    setGripDraggingAttr(null);
    if (stateRef.current.hoveredHandle === active.handle) stateRef.current.hoveredHandle = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    stateRef.current.x0 = res.x0;
    stateRef.current.h = res.h;
    setX0(res.x0);
    setH(res.h);
    const ev = evaluateSecantState(stateRef.current.fnId, res.x0, res.h);
    setAnnouncement(
      ev.secantStatus === "coincident"
        ? lang === "en"
          ? `Committed at h = 0: P = Q, secant undefined.`
          : `已停在 h = 0：P 与 Q 重合，割线未定义。`
        : lang === "en"
          ? `Committed x₀ = ${formatSigned(res.x0, 2)}, h = ${formatSignedPlus(res.h, 2)}, secant slope = ${ev.secantSlope !== null ? formatSigned(ev.secantSlope, 3) : "Undefined"}.`
          : `已更新 x₀ = ${formatSigned(res.x0, 2)}，h = ${formatSignedPlus(res.h, 2)}，割线斜率 ${ev.secantSlope !== null ? formatSigned(ev.secantSlope, 3) : "未定义"}。`,
    );
    loopRef.current?.kick();
  };

  const handleGripPointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    cancelActiveDrag(e.pointerId);
  };

  const handleGripLostCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      cancelActiveDrag(e.pointerId);
    }
  };

  const handleGripKeyDown = (
    handle: SecantDragHandle,
    e: KeyboardEvent<HTMLDivElement>,
  ) => {
    const st = stateRef.current;
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
      return;
    }
    if (handle === "p1") {
      if (e.key === "0") {
        e.preventDefault();
        setQuickH(0);
        return;
      }
      if (e.key === "Home") {
        e.preventDefault();
        commitParams(st.x0, st.hMin);
        return;
      }
      if (e.key === "End") {
        e.preventDefault();
        commitParams(st.x0, st.hMax);
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1;
        const delta = (e.shiftKey ? SECANT_STEP_H * 10 : SECANT_STEP_H) * dir;
        const next = stepSecantH(st.fnId, st.x0, st.h, delta, getNormalizeOptions());
        commitParams(next.x0, next.h);
      }
      return;
    }
    // handle === "p0": move P while keeping the step h fixed.
    const bounds = secantBaseX0Bounds(st.fnId, st.h, getNormalizeOptions());
    if (e.key === "Home") {
      e.preventDefault();
      commitBaseX0(bounds.min);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      commitBaseX0(bounds.max);
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const step = (e.shiftKey ? SECANT_STEP_X0 * 4 : SECANT_STEP_X0) * dir;
      commitBaseX0(st.x0 + step);
    }
  };

  const handleCanvasKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
      return;
    }
    if (e.key === "z" || e.key === "Z") {
      e.preventDefault();
      const idx = SECANT_ZOOM_LEVELS.indexOf(st.zoom as (typeof SECANT_ZOOM_LEVELS)[number]);
      applyZoom(SECANT_ZOOM_LEVELS[(idx + 1) % SECANT_ZOOM_LEVELS.length]);
      return;
    }
    if (e.key === "0") {
      e.preventDefault();
      setQuickH(0);
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      commitParams(st.x0, st.hMin);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      commitParams(st.x0, st.hMax);
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const step = (e.shiftKey ? SECANT_STEP_X0 * 4 : SECANT_STEP_X0) * dir;
      commitParams(st.x0 + step, st.h);
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const dir = e.key === "ArrowUp" ? 1 : -1;
      const delta = (e.shiftKey ? SECANT_STEP_H * 10 : SECANT_STEP_H) * dir;
      const next = stepSecantH(st.fnId, st.x0, st.h, delta, getNormalizeOptions());
      commitParams(next.x0, next.h);
    }
  };

  const meta = getSecantPreset(fnId);
  const ev = evaluateSecantState(fnId, x0, h);
  const x0Bounds = secantX0Bounds(fnId);
  const hMin = stateRef.current.hMin;
  const hMax = stateRef.current.hMax;
  const baseBounds = secantBaseX0Bounds(fnId, h, { hMin, hMax, decimals: 2 });
  const x0Pct = ((x0 - baseBounds.min) / Math.max(1e-6, baseBounds.max - baseBounds.min)) * 100;
  const hPct = ((h - hMin) / Math.max(1e-6, hMax - hMin)) * 100;

  const leftDisabled = !isSecantPointInDomain(fnId, x0 - 0.1) || x0 - 0.1 < x0Bounds.min - 1e-9;
  const rightDisabled = !isSecantPointInDomain(fnId, x0 + 0.1) || x0 + 0.1 > x0Bounds.max + 1e-9;
  const isCoincident = ev.secantStatus === "coincident";

  const defaultProbeText = isCoincident
    ? ev.tangent.status === "differentiable" && ev.tangent.exactDerivative !== null
      ? lang === "en"
        ? `P and Q coincide (h = 0): secant slope is undefined (zero denominator). Tangent slope ${formatSigned(ev.tangent.exactDerivative, 3)} comes from the limit h → 0.`
        : `P 与 Q 重合（h = 0），分母为零无法定义割线；切线斜率 ${formatSigned(ev.tangent.exactDerivative, 3)} 由 h → 0 的极限给出。`
      : ev.tangent.status === "corner"
        ? lang === "en"
          ? `P and Q coincide at the corner x₀ = 0: left derivative −1 ≠ right derivative +1, so f is not differentiable here.`
          : `P 与 Q 重合于尖角 x₀ = 0：左导数 −1 ≠ 右导数 +1，此处不可导。`
        : lang === "en"
          ? `P and Q coincide at boundary x₀ = 0: √x is undefined for x < 0 and its right derivative tends to +∞.`
          : `P 与 Q 重合于边界 x₀ = 0：√x 在左侧无定义且右导数趋于 +∞，此处不可导。`
    : ev.tangent.status === "corner"
      ? lang === "en"
        ? `f(x) = |x| at x₀ = 0: left secants stay −1 and right secants stay +1, so the two-sided limit does not exist.`
        : `f(x) = |x| 在 x₀ = 0 处：左侧割线斜率恒为 −1、右侧恒为 +1，双侧极限不存在。`
      : ev.tangent.status === "boundary-vertical"
        ? lang === "en"
          ? `f(x) = √x on [0, +∞): at x₀ = 0 only right approach (h > 0) is in domain, and slope 1/√h → +∞.`
          : `f(x) = √x 定义域为 [0, +∞)：在 x₀ = 0 仅能从右侧逼近，且割线斜率 1/√h → +∞。`
        : lang === "en"
          ? `${meta.formula}, ${meta.derivativeFormula}. h = ${formatSignedPlus(h, 2)} (${h < 0 ? "approach from the left" : "approach from the right"}): secant slope ${ev.secantSlope !== null ? formatSigned(ev.secantSlope, 3) : "—"}, tangent ${ev.tangent.exactDerivative !== null ? formatSigned(ev.tangent.exactDerivative, 3) : "—"}, difference ${ev.secantError !== null ? formatSigned(ev.secantError, 3) : "—"}. Drag P or Q, use ±0.1 / Coincide, or arrow keys (0 coincides, Z zooms, R resets, Esc cancels a drag).`
          : `${meta.formula}，${meta.derivativeFormula}。h = ${formatSignedPlus(h, 2)}（${h < 0 ? "从左侧逼近" : "从右侧逼近"}）：割线斜率 ${ev.secantSlope !== null ? formatSigned(ev.secantSlope, 3) : "—"}，切线 ${ev.tangent.exactDerivative !== null ? formatSigned(ev.tangent.exactDerivative, 3) : "—"}，相差 ${ev.secantError !== null ? formatSigned(ev.secantError, 3) : "—"}。拖动 P、Q 或点选 ±0.1 / 两点重合，方向键微调（0 重合，Z 放大，R 重置，Esc 取消拖动）。`;

  const probeText = announcement ?? defaultProbeText;

  const hValueText = isCoincident
    ? lang === "en"
      ? "h equals 0.00, points coincide, secant slope undefined"
      : "h 等于 0.00，两点重合，割线斜率未定义"
    : lang === "en"
      ? `h equals ${formatSignedPlus(h, 2)}, secant slope ${ev.secantSlope !== null ? formatSigned(ev.secantSlope, 3) : "undefined"}`
      : `h 等于 ${formatSignedPlus(h, 2)}，割线斜率 ${ev.secantSlope !== null ? formatSigned(ev.secantSlope, 3) : "未定义"}`;

  const x0ValueText =
    lang === "en"
      ? `base point x0 equals ${formatSigned(x0, 2)}`
      : `基点 x₀ 等于 ${formatSigned(x0, 2)}`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "导数与割线：双侧逼近、重合态与切线",
        en: "Derivative & Secant: Two-Sided Approach, Coincidence & Tangent",
      }}
      stageHeight={350}
      mobileStageHeight={300}
      headerControls={
        <div className={localStyles.controlsRow}>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="基点 x₀" en="Base x₀" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${clamp(x0Pct, 0, 100)}%` } as CSSProperties}
              min={baseBounds.min}
              max={baseBounds.max}
              step={0.01}
              value={x0}
              aria-valuetext={x0ValueText}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (Number.isFinite(raw)) commitBaseX0(raw);
              }}
              {...uiLabel("调节基点 x₀", "Adjust base point x₀")}
            />
            <span className={styles.sliderVal} ref={leafX0Ref}>
              {formatSigned(x0, 2)}
            </span>
          </label>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="增量 h" en="Step h" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${clamp(hPct, 0, 100)}%` } as CSSProperties}
              min={hMin}
              max={hMax}
              step={SECANT_STEP_H}
              value={h}
              aria-valuetext={hValueText}
              onChange={(e) => {
                const raw = Number(e.target.value);
                if (Number.isFinite(raw)) commitParams(stateRef.current.x0, raw);
              }}
              {...uiLabel("调节横坐标增量 h（支持 h = 0 重合态）", "Adjust step h (includes h = 0 coincidence)")}
            />
            <span className={styles.sliderVal} ref={leafHRef}>
              {formatSignedPlus(h, 2)}
            </span>
          </label>
        </div>
      }
      toolbar={
        <div className={localStyles.toolbarRow}>
          <div className={styles.btnGroup} role="group" {...uiLabel("快速逼近与重合", "Quick approach & coincidence")}>
            <button
              type="button"
              className={styles.btn}
              disabled={leftDisabled}
              aria-pressed={!isCoincident && Math.abs(h + 0.1) < 1e-6}
              onClick={() => setQuickH(-0.1)}
            >
              <UiText zh="左侧 −0.1" en="Left −0.1" />
            </button>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={isCoincident}
              onClick={() => setQuickH(0)}
            >
              <UiText zh="两点重合" en="Coincide (h=0)" />
            </button>
            <button
              type="button"
              className={styles.btn}
              disabled={rightDisabled}
              aria-pressed={!isCoincident && Math.abs(h - 0.1) < 1e-6}
              onClick={() => setQuickH(0.1)}
            >
              <UiText zh="右侧 +0.1" en="Right +0.1" />
            </button>
          </div>

          <div className={styles.btnGroup} role="group" {...uiLabel("函数预设", "Function presets")}>
            {SECANT_PRESETS.map((p) => (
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
            {SECANT_ZOOM_LEVELS.map((z) => (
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
                {z === 1 ? <UiText zh="1×" en="1×" /> : <UiText zh={`${z}×`} en={`${z}×`} />}
              </button>
            ))}
          </div>

          <button type="button" className={styles.btn} onClick={resetAll}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      probe={probeText}
      readout={
        <span className={localStyles.readoutStrip}>
          <span className={localStyles.readoutItem}>
            {lang === "en" ? "Secant" : "割线斜率"}:{" "}
            <strong
              ref={leafSlopeRef}
              className={isCoincident ? localStyles.readoutUndefined : undefined}
            >
              {ev.secantStatus === "defined" && ev.secantSlope !== null
                ? formatSigned(ev.secantSlope, 3)
                : lang === "en"
                  ? "Undefined"
                  : "未定义"}
            </strong>
          </span>
          <span className={localStyles.readoutItem}>
            {lang === "en" ? "Tangent f′(x₀)" : "切线 f′(x₀)"}:{" "}
            <strong ref={leafTangentRef}>
              {ev.tangent.status === "differentiable" && ev.tangent.exactDerivative !== null
                ? formatSigned(ev.tangent.exactDerivative, 3)
                : ev.tangent.status === "corner"
                  ? lang === "en"
                    ? "None (−1 ≠ +1)"
                    : "不存在（−1 ≠ +1）"
                  : lang === "en"
                    ? "None (+∞)"
                    : "不存在（+∞）"}
            </strong>
          </span>
          <span className={localStyles.readoutItem}>
            |{lang === "en" ? "err" : "误差"}|:{" "}
            <strong ref={leafErrRef}>
              {ev.secantError !== null ? formatSigned(ev.secantError, 3) : "—"}
            </strong>
          </span>
        </span>
      }
    >
      <div className={localStyles.plotWrap}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          className={localStyles.canvas}
          onKeyDown={handleCanvasKeyDown}
          {...uiLabel(
            "导数与割线交互画布。拖动局部手柄 P 或 Q，方向键左右移动 x₀、上下调节 h（步长 0.01），0 键两点重合，Z 键切换放大，R 键重置",
            "Derivative and secant canvas. Drag P or Q handles; Left/Right move x₀, Up/Down step h by 0.01, 0 coincides P and Q, Z cycles zoom, R resets",
          )}
        />
        <div
          ref={p0GripRef}
          role="slider"
          tabIndex={0}
          className={localStyles.grip}
          data-interactive-grip="true"
          aria-valuemin={baseBounds.min}
          aria-valuemax={baseBounds.max}
          aria-valuenow={x0}
          aria-valuetext={x0ValueText}
          onPointerDown={(e) => handleGripPointerDown("p0", e)}
          onPointerMove={(e) => handleGripPointerMove("p0", e)}
          onPointerUp={handleGripPointerUp}
          onPointerCancel={handleGripPointerCancel}
          onLostPointerCapture={handleGripLostCapture}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse" && !dragRef.current) {
              stateRef.current.hoveredHandle = "p0";
              loopRef.current?.kick();
            }
          }}
          onPointerLeave={() => {
            if (!dragRef.current && stateRef.current.hoveredHandle === "p0") {
              stateRef.current.hoveredHandle = null;
              loopRef.current?.kick();
            }
          }}
          onKeyDown={(e) => handleGripKeyDown("p0", e)}
          {...uiLabel("拖动基点 P（左右方向键微调 x₀）", "Drag base point P (Left/Right arrows adjust x₀)")}
        />
        <div
          ref={p1GripRef}
          role="slider"
          tabIndex={0}
          className={`${localStyles.grip} ${localStyles.gripPrimary}`}
          data-interactive-grip="true"
          aria-valuemin={hMin}
          aria-valuemax={hMax}
          aria-valuenow={h}
          aria-valuetext={hValueText}
          onPointerDown={(e) => handleGripPointerDown("p1", e)}
          onPointerMove={(e) => handleGripPointerMove("p1", e)}
          onPointerUp={handleGripPointerUp}
          onPointerCancel={handleGripPointerCancel}
          onLostPointerCapture={handleGripLostCapture}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse" && !dragRef.current) {
              stateRef.current.hoveredHandle = "p1";
              loopRef.current?.kick();
            }
          }}
          onPointerLeave={() => {
            if (!dragRef.current && stateRef.current.hoveredHandle === "p1") {
              stateRef.current.hoveredHandle = null;
              loopRef.current?.kick();
            }
          }}
          onKeyDown={(e) => handleGripKeyDown("p1", e)}
          {...uiLabel("拖动动点 Q（左右方向键以 0.01 调节 h，0 键重合，Esc 取消拖动）", "Drag point Q (Left/Right step h by 0.01, 0 coincides, Esc cancels drag)")}
        />
      </div>
    </InteractiveFrame>
  );
}
