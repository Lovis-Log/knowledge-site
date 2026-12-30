"use client";

import { mathReadout } from "../scene-math-text";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import base from "../interactive.module.css";
import styles from "./visual-geometry.module.css";
import {
  DOT_B,
  DOT_INITIAL_A,
  DOT_PRESETS,
  DOT_RANGE,
  DOT_SCENE_ID,
  DOT_UNIT,
  DUAL_INITIAL_LENGTH,
  DUAL_LENGTH_MAX,
  DUAL_LENGTH_MIN,
  DUAL_LENGTH_STEP,
  DUAL_U,
  DUAL_U_FRACTION,
  DUAL_W,
  clampDotA,
  clampDualLength,
  dotAngleDeg,
  dualLengthFromPoint,
  dualityReadout,
  fmtDualLength,
  projectOn,
  resolveDotVariant,
  rotateDotATo,
  type DotVariant,
} from "./dot-projection-model";
import { fmtNumber, fmtVec, vecEq, type Vec2 } from "./basis-coordinates-model";

type Notice = { zh: string; en: string };

function useMeasuredWidth(fallback = 340) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth((prev) => (prev === next ? prev : next));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function clampLabel(x: number, y: number, width: number, height: number, padX = 28, padY = 16): [number, number] {
  return [Math.min(width - padX, Math.max(padX, x)), Math.min(height - padY, Math.max(padY, y))];
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
  tone,
  width = 2.5,
  head = 9,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tone: "ink" | "amber" | "jade" | "brick" | "muted";
  width?: number;
  head?: number;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1.5) return null;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.45);
  const bx = x2 - ux * h;
  const by = y2 - uy * h;
  const px = -uy * h * 0.5;
  const py = ux * h * 0.5;
  const stroke =
    tone === "ink"
      ? styles.vecInk
      : tone === "amber"
        ? styles.vecAmber
        : tone === "jade"
          ? styles.vecJade
          : tone === "brick"
            ? styles.vecBrick
            : styles.vecMuted;
  const fill =
    tone === "ink"
      ? styles.arrowFillInk
      : tone === "amber"
        ? styles.arrowFillAmber
        : tone === "jade"
          ? styles.arrowFillJade
          : tone === "brick"
            ? styles.arrowFillBrick
            : styles.arrowFillMuted;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} className={`${styles.vecStroke} ${stroke}`} strokeWidth={width} />
      <polygon
        points={`${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`}
        className={fill}
      />
    </g>
  );
}

function PlaneGrid({
  width,
  height,
  ox,
  oy,
  scale,
  half,
}: {
  width: number;
  height: number;
  ox: number;
  oy: number;
  scale: number;
  half: number;
}) {
  const span = half * scale;
  const maxK = Math.floor(half);
  const lines: ReactNode[] = [];
  for (let k = -maxK; k <= maxK; k++) {
    if (k === 0) continue;
    const x = ox + k * scale;
    const y = oy - k * scale;
    lines.push(<line key={`v${k}`} x1={x} y1={oy - span} x2={x} y2={oy + span} className={styles.gridLine} />);
    lines.push(<line key={`h${k}`} x1={ox - span} y1={y} x2={ox + span} y2={y} className={styles.gridLine} />);
  }
  const xEnd = ox + span;
  const yEnd = oy - span;
  const xLabel = clampLabel(xEnd - 8, oy - 7, width, height, 10, 12);
  const yLabel = clampLabel(ox + 12, yEnd + 4, width, height, 12, 12);
  return (
    <g aria-hidden="true">
      {lines}
      <line x1={ox - span} y1={oy} x2={xEnd} y2={oy} className={styles.axisLine} />
      <polygon points={`${xEnd},${oy} ${xEnd - 7},${oy - 3.5} ${xEnd - 7},${oy + 3.5}`} className={styles.axisArrow} />
      <line x1={ox} y1={oy + span} x2={ox} y2={yEnd} className={styles.axisLine} />
      <polygon points={`${ox},${yEnd} ${ox - 3.5},${yEnd + 7} ${ox + 3.5},${yEnd + 7}`} className={styles.axisArrow} />
      <text x={xLabel[0]} y={xLabel[1]} textAnchor="end" className={styles.axisLabel}>x</text>
      <text x={yLabel[0]} y={yLabel[1]} className={styles.axisLabel}>y</text>
      <text x={ox - 8} y={oy + 15} textAnchor="end" className={styles.axisLabel}>O</text>
    </g>
  );
}

function BoundsGrid({
  width,
  height,
  sx,
  sy,
  ox,
  oy,
  bounds,
}: {
  width: number;
  height: number;
  sx: (x: number) => number;
  sy: (y: number) => number;
  ox: number;
  oy: number;
  bounds: { xmin: number; xmax: number; ymin: number; ymax: number };
}) {
  const lines: ReactNode[] = [];
  for (let x = Math.ceil(bounds.xmin); x <= Math.floor(bounds.xmax); x++) {
    if (x === 0) continue;
    lines.push(
      <line key={`v${x}`} x1={sx(x)} y1={sy(bounds.ymin)} x2={sx(x)} y2={sy(bounds.ymax)} className={styles.gridLine} />,
    );
  }
  for (let y = Math.ceil(bounds.ymin); y <= Math.floor(bounds.ymax); y++) {
    if (y === 0) continue;
    lines.push(
      <line key={`h${y}`} x1={sx(bounds.xmin)} y1={sy(y)} x2={sx(bounds.xmax)} y2={sy(y)} className={styles.gridLine} />,
    );
  }
  const xStart = sx(bounds.xmin);
  const xEnd = sx(bounds.xmax);
  const yStart = sy(bounds.ymin);
  const yEnd = sy(bounds.ymax);
  const xLabel = clampLabel(xEnd - 8, oy + 15, width, height, 10, 10);
  const yLabel = clampLabel(ox + 12, yEnd + 4, width, height, 12, 12);
  return (
    <g aria-hidden="true">
      {lines}
      <line x1={xStart} y1={oy} x2={xEnd} y2={oy} className={styles.axisLine} />
      <polygon points={`${xEnd},${oy} ${xEnd - 7},${oy - 3.5} ${xEnd - 7},${oy + 3.5}`} className={styles.axisArrow} />
      <line x1={ox} y1={yStart} x2={ox} y2={yEnd} className={styles.axisLine} />
      <polygon points={`${ox},${yEnd} ${ox - 3.5},${yEnd + 7} ${ox + 3.5},${yEnd + 7}`} className={styles.axisArrow} />
      <text x={xLabel[0]} y={xLabel[1]} textAnchor="end" className={styles.axisLabel}>x</text>
      <text x={yLabel[0]} y={yLabel[1]} className={styles.axisLabel}>y</text>
      <text x={ox - 8} y={oy + 15} textAnchor="end" className={styles.axisLabel}>O</text>
    </g>
  );
}

function DragHandle({
  x,
  y,
  label,
  dragging,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onKeyDown,
}: {
  x: number;
  y: number;
  label: string;
  dragging: boolean;
  onPointerDown: (event: ReactPointerEvent<SVGGElement>) => void;
  onPointerMove: (event: ReactPointerEvent<SVGGElement>) => void;
  onPointerUp: (event: ReactPointerEvent<SVGGElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<SVGGElement>) => void;
  onLostPointerCapture: (event: ReactPointerEvent<SVGGElement>) => void;
  onKeyDown: (event: ReactKeyboardEvent<SVGGElement>) => void;
}) {
  return (
    <g
      className={`${styles.dragHandle} ${dragging ? styles.dragging : ""}`}
      data-handle="main"
      tabIndex={0}
      role="button"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      onKeyDown={onKeyDown}
    >
      <circle className={styles.hitCircle} cx={x} cy={y} r={24} />
      <circle className={styles.handleHalo} cx={x} cy={y} r={14} />
      <circle className={styles.handleDot} cx={x} cy={y} r={7.5} />
      <circle className={styles.focusRing} cx={x} cy={y} r={12} />
    </g>
  );
}

function releaseCapture(el: Element | null, pointerId: number) {
  if (!el) return;
  try {
    if (el.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId);
  } catch {
    /* pointer capture already lost */
  }
}

function useResetKey(figureHost: RefObject<HTMLDivElement | null>, reset: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "r" && event.key !== "R") return;
      const figure = figureHost.current?.closest("figure");
      const active = document.activeElement as HTMLElement | null;
      if (!figure || !active || !figure.contains(active)) return;
      if (active instanceof HTMLInputElement && !["range", "checkbox", "radio", "button"].includes(active.type)) return;
      if (active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement || active.isContentEditable) return;
      event.preventDefault();
      reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [figureHost, reset]);
}

// ---------- 新18: textbook dot product and directed projection ----------

function DotTextbook({ sceneId }: { sceneId: string }) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const [a, setA] = useState<Vec2>(DOT_INITIAL_A);
  const aRef = useRef(a);
  const [dragHandle, setDragHandle] = useState<boolean>(false);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, width] = useMeasuredWidth(340);
  const gesture = useRef<{
    pointerId: number;
    before: Vec2;
    rect: DOMRect;
    dirty: boolean;
  } | null>(null);

  const height = Math.round(Math.min(Math.max(width * 0.95, 280), 420));
  const R = DOT_RANGE;
  const pad = 28;
  const scale = Math.max(1, Math.min(width - pad * 2, height - pad * 2) / (2 * R));
  const ox = width / 2;
  const oy = height / 2;
  const sx = (x: number) => ox + x * scale;
  const sy = (y: number) => oy - y * scale;

  const commit = useCallback((updater: (prev: Vec2) => Vec2) => {
    const next = updater(aRef.current);
    aRef.current = next;
    setA(next);
  }, []);

  const summarize = useCallback((vec: Vec2): Notice => {
    const out = projectOn(vec, DOT_B);
    if (!out.valid) return { zh: "方向向量 b 不能为零。", en: "Direction vector b cannot be zero." };
    const signPrefix = out.sign === "positive" ? "+" : "";
    const kind =
      out.angleKind === "acute"
        ? { zh: "锐角", en: "acute" }
        : out.angleKind === "right"
          ? { zh: "直角", en: "right angle" }
          : { zh: "钝角", en: "obtuse" };
    return {
      zh: `a = ${fmtVec(vec)}，b = ${fmtVec(DOT_B)}：θ = ${fmtNumber(out.thetaDeg ?? 0, 1)}°（${kind.zh}），有向投影 Π_b a = ${signPrefix}${fmtNumber(out.projection)}，投影长度 ${fmtNumber(out.length)}，a·b = ${fmtNumber(out.dot)}。`,
      en: `a = ${fmtVec(vec)}, b = ${fmtVec(DOT_B)}: θ = ${fmtNumber(out.thetaDeg ?? 0, 1)}° (${kind.en}), directed projection Π_b a = ${signPrefix}${fmtNumber(out.projection)}, length ${fmtNumber(out.length)}, a·b = ${fmtNumber(out.dot)}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => DOT_INITIAL_A);
    const baseNotice = summarize(DOT_INITIAL_A);
    setNotice({ zh: `已重置。${baseNotice.zh}`, en: `Reset. ${baseNotice.en}` });
  }, [commit, summarize]);
  useResetKey(rootRef, resetAll);

  const planeFrom = (rect: DOMRect, clientX: number, clientY: number): Vec2 => {
    const localX = ((clientX - rect.left) / rect.width) * width;
    const localY = ((clientY - rect.top) / rect.height) * height;
    return [(localX - ox) / scale, (oy - localY) / scale];
  };

  const beginDrag = (event: ReactPointerEvent<SVGGElement>) => {
    if (gesture.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const svg = svgRef.current;
    if (!svg) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture unsupported */
    }
    gesture.current = {
      pointerId: event.pointerId,
      before: aRef.current,
      rect: svg.getBoundingClientRect(),
      dirty: false,
    };
    setDragHandle(true);
  };

  const moveDrag = (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (g.dirty) {
      const svg = svgRef.current;
      if (svg) g.rect = svg.getBoundingClientRect();
      g.dirty = false;
    }
    const p = planeFrom(g.rect, event.clientX, event.clientY);
    commit((prev) => {
      const next = clampDotA(p, prev);
      return vecEq(next, prev) ? prev : next;
    });
  };

  const finishDrag = (cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const p = planeFrom(g.rect, event.clientX, event.clientY);
      commit((prev) => {
        const next = clampDotA(p, prev);
        return vecEq(next, prev) ? prev : next;
      });
      setNotice(summarize(aRef.current));
    } else {
      commit(() => g.before);
      setNotice({
        zh: "已取消拖动，向量 a 回到按下前的位置。",
        en: "Drag cancelled; vector a returns to its previous position.",
      });
    }
    gesture.current = null;
    setDragHandle(false);
    releaseCapture(event.currentTarget, event.pointerId);
  };

  const lostCapture = (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    gesture.current = null;
    setDragHandle(false);
    commit(() => g.before);
    setNotice({
      zh: "拖动中断，向量 a 回到按下前的位置。",
      en: "Drag interrupted; vector a returns to its previous position.",
    });
  };

  useEffect(() => {
    if (!dragHandle) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const g = gesture.current;
      if (!g) return;
      event.preventDefault();
      event.stopPropagation();
      commit(() => g.before);
      gesture.current = null;
      setDragHandle(false);
      releaseCapture(svgRef.current?.querySelector<SVGGElement>('[data-handle="main"]') ?? null, g.pointerId);
      setNotice({
        zh: "已取消拖动，向量 a 回到按下前的位置。",
        en: "Drag cancelled; vector a returns to its previous position.",
      });
    };
    const markDirty = () => {
      if (gesture.current) gesture.current.dirty = true;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", markDirty, true);
    window.addEventListener("resize", markDirty);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", markDirty, true);
      window.removeEventListener("resize", markDirty);
    };
  }, [dragHandle, commit]);

  const handleKey = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") {
      event.preventDefault();
      commit(() => DOT_INITIAL_A);
      setNotice(summarize(DOT_INITIAL_A));
      return;
    }
    const step = event.shiftKey ? 0.5 : 0.25;
    const dirs: Record<string, Vec2> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const d = dirs[event.key];
    if (!d) return;
    event.preventDefault();
    commit((prev) => {
      const next = clampDotA([prev[0] + d[0], prev[1] + d[1]], prev);
      return vecEq(next, prev) ? prev : next;
    });
    setNotice(summarize(aRef.current));
  };

  const rotateTo = (deg: number) => {
    commit((prev) => rotateDotATo(prev, deg));
  };

  const applyPreset = (preset: (typeof DOT_PRESETS)[number]) => {
    commit(() => preset.a);
    setNotice(summarize(preset.a));
  };

  const r = projectOn(a, DOT_B);
  const result = r.valid ? r : null;
  const theta = result?.thetaDeg ?? 0;
  const sliderAngle = Math.round(dotAngleDeg(a)) % 360;
  const signedDeg = (Math.atan2(a[1], a[0]) * 180) / Math.PI;
  const padX = 48;
  const padY = 18;
  const labelFor = (tip: Vec2, offset = 18, px = padX): [number, number] => {
    const len = Math.hypot(tip[0], tip[1]) || 1;
    return clampLabel(sx(tip[0]) + (tip[0] / len) * offset, sy(tip[1]) - (tip[1] / len) * offset, width, height, px, padY);
  };
  const aLabel = labelFor(a, 19, 50);
  const bLabel = clampLabel(sx(DOT_B[0]), oy + 18, width, height, 44, 16);

  const angleWord =
    result?.angleKind === "acute"
      ? tr("锐角", "acute")
      : result?.angleKind === "right"
        ? tr("直角", "right angle")
        : tr("钝角", "obtuse");
  const signPrefix = result?.sign === "positive" ? "+" : "";
  const signTone = result?.sign === "negative" ? "brick" : result?.sign === "positive" ? "jade" : "muted";
  const signToneClass =
    signTone === "brick" ? styles.svgLabelBrick : signTone === "jade" ? styles.svgLabelJade : styles.svgLabelMuted;
  const dimY = oy + 34;
  const projX = result ? sx(result.projection) : ox;
  const arcRadius = 30;
  const arcEndX = ox + arcRadius * Math.cos((signedDeg * Math.PI) / 180);
  const arcEndY = oy - arcRadius * Math.sin((signedDeg * Math.PI) / 180);
  const arcSweep = signedDeg >= 0 ? 0 : 1;
  const arcMid = (signedDeg * Math.PI) / 360;
  const arcLabel = clampLabel(
    ox + (arcRadius + 18) * Math.cos(arcMid),
    oy - (arcRadius + 18) * Math.sin(arcMid),
    width,
    height,
    26,
    16,
  );
  const arcPath = `M ${(ox + arcRadius).toFixed(1)} ${oy.toFixed(1)} A ${arcRadius} ${arcRadius} 0 0 ${arcSweep} ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}`;

  const status =
    result?.sign === "positive"
      ? tr(
          `θ = ${fmtNumber(theta, 1)}° 为锐角：有向投影与 b 同向，取正；a·b = ${fmtNumber(result.dot)} > 0。`,
          `θ = ${fmtNumber(theta, 1)}° is acute: the directed projection points along b and is positive; a·b = ${fmtNumber(result.dot)} > 0.`,
        )
      : result?.sign === "negative"
        ? tr(
            `θ = ${fmtNumber(theta, 1)}° 为钝角：有向投影与 b 反向，取负；长度仍是 ${fmtNumber(result.length)}。`,
            `θ = ${fmtNumber(theta, 1)}° is obtuse: the directed projection points opposite b and is negative; its length is still ${fmtNumber(result.length)}.`,
          )
        : tr(
            "θ = 90°：垂足落在原点，有向投影为 0，投影长度也为 0。",
            "θ = 90°: the foot lands on the origin, so the directed projection and its length are both 0.",
          );

  const projNote =
    result?.sign === "positive"
      ? tr("与 b 同向，记正", "Points along b, so positive")
      : result?.sign === "negative"
        ? tr("与 b 反向，记负", "Points opposite to b, so negative")
        : tr("垂足在原点，值为 0", "The foot is at the origin; value 0");

  const projLabelPos = clampLabel((ox + projX) / 2, dimY + 19, width, height, 48, 16);

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "钝角时，投影为什么变成负数？", en: "Why does the projection turn negative at obtuse angles?" }}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={base.btn} onClick={resetAll}>
          <UiText zh="重置" en="Reset" />
        </button>
      }
      toolbar={
        <div className={styles.toolbarWrap}>
          <div className={base.btnGroup} role="group" {...uiLabel("向量 a 的预设", "Vector a presets")}>
            {DOT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={base.btn}
                aria-pressed={vecEq(a, preset.a)}
                onClick={() => applyPreset(preset)}
              >
                <UiText zh={preset.zh} en={preset.en} />
              </button>
            ))}
          </div>
          <div className={styles.sliderGroup}>
            <label className={base.sliderLabel}>
              <span><UiText zh="a 的方向角" en="a direction" /></span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${(sliderAngle / 359) * 100}%` } as CSSProperties}
                min={0}
                max={359}
                step={1}
                value={sliderAngle}
                aria-valuetext={`${sliderAngle}°`}
                onChange={(event) => rotateTo(Number(event.target.value))}
                {...uiLabel("旋转向量 a 的方向", "Rotate the direction of vector a")}
              />
              <span className={base.sliderVal}>{sliderAngle}°</span>
            </label>
          </div>
        </div>
      }
      readout={
        result
          ? `a·b = ${fmtNumber(result.dot)} · Π_b a = ${signPrefix}${fmtNumber(result.projection)} · |Π_b a| = ${fmtNumber(result.length)}`
          : tr("b = 0：投影无定义", "b = 0: projection undefined")
      }
      announcement={lang === "en" ? notice.en : notice.zh}
    >
      <div className={styles.stage} ref={rootRef}>
        <div className={styles.layout}>
          <div className={styles.plot} ref={wrapRef}>
            <svg
              ref={svgRef}
              className={styles.svg}
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label={tr(
                `坐标平面：方向向量 b = ${fmtVec(DOT_B)} 沿 x 轴，向量 a = ${fmtVec(a)}。拖动 a 的端点或用方向键改变方向。`,
                `Coordinate plane: direction vector b = ${fmtVec(DOT_B)} along the x-axis and vector a = ${fmtVec(a)}. Drag the tip of a or use the arrow keys.`,
              )}
            >
              <PlaneGrid width={width} height={height} ox={ox} oy={oy} scale={scale} half={R} />
              {result ? (
                <g aria-hidden="true">
                  {Math.abs(signedDeg) > 1 ? (
                    <>
                      <path d={arcPath} className={styles.angleArc} />
                      <text
                        x={arcLabel[0]}
                        y={arcLabel[1]}
                        textAnchor="middle"
                        className={`${styles.svgLabel} ${styles.svgLabelMuted}`}
                      >
                        {fmtNumber(theta, 1)}°
                      </text>
                    </>
                  ) : null}
                  {Math.abs(a[1]) > 0.04 ? (
                    <>
                      <line
                        x1={sx(a[0])}
                        y1={sy(a[1])}
                        x2={sx(result.foot[0])}
                        y2={sy(result.foot[1])}
                        className={`${styles.guideLine} ${styles.guideMuted}`}
                      />
                      <path
                        d={`M ${(sx(result.foot[0]) + 8).toFixed(1)} ${sy(result.foot[1]).toFixed(1)} L ${(sx(result.foot[0]) + 8).toFixed(1)} ${(sy(result.foot[1]) + (a[1] >= 0 ? -8 : 8)).toFixed(1)} L ${sx(result.foot[0]).toFixed(1)} ${(sy(result.foot[1]) + (a[1] >= 0 ? -8 : 8)).toFixed(1)}`}
                        className={styles.rightAngle}
                      />
                    </>
                  ) : null}
                  <line x1={sx(0)} y1={oy} x2={sx(0)} y2={dimY} className={`${styles.guideLine} ${styles.guideMuted}`} />
                  {Math.abs(result.projection) > 0.02 ? (
                    <line x1={projX} y1={oy} x2={projX} y2={dimY} className={`${styles.guideLine} ${styles.guideMuted}`} />
                  ) : null}
                </g>
              ) : null}
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(DOT_B[0])} y2={sy(DOT_B[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(a[0])} y2={sy(a[1])} tone="ink" width={3} />
              {result ? (
                Math.abs(result.projection) > 0.02 ? (
                  <Arrow x1={ox} y1={dimY} x2={projX} y2={dimY} tone={signTone === "muted" ? "muted" : signTone} width={2.8} head={10} />
                ) : (
                  <circle cx={ox} cy={dimY} r={3.5} fill="var(--muted)" />
                )
              ) : null}
              <text x={bLabel[0]} y={bLabel[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>
                b = {fmtVec(DOT_B)}
              </text>
              <text x={aLabel[0]} y={aLabel[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelInk}`}>
                a = {fmtVec(a)}
              </text>
              {result ? (
                <text
                  x={projLabelPos[0]}
                  y={projLabelPos[1]}
                  textAnchor="middle"
                  className={`${styles.svgLabel} ${signToneClass}`}
                >
                  Π_b a = {signPrefix}{fmtNumber(result.projection)}
                </text>
              ) : null}
              <DragHandle
                x={sx(a[0])}
                y={sy(a[1])}
                label={tr(
                  `向量 a 的手柄，当前 (${fmtNumber(a[0])}, ${fmtNumber(a[1])})。拖动或用方向键移动，Home 回到初始位置。`,
                  `Vector a handle, currently (${fmtNumber(a[0])}, ${fmtNumber(a[1])}). Drag or use the arrow keys; Home returns it to its starting point.`,
                )}
                dragging={dragHandle}
                onPointerDown={beginDrag}
                onPointerMove={moveDrag}
                onPointerUp={finishDrag(false)}
                onPointerCancel={finishDrag(true)}
                onLostPointerCapture={lostCapture}
                onKeyDown={handleKey}
              />
            </svg>
          </div>
          <div className={styles.panel}>
            <p className={styles.status}>
              {result?.sign === "negative" ? (
                <span className={styles.warn}>{status}</span>
              ) : (
                status
              )}
            </p>
            <table className={styles.table} aria-label={tr("数量积与投影读数", "Dot product and projection readout")}>
              <tbody>
                <tr>
                  <th scope="row">{tr("向量 a、b、b⁰", "Vectors a, b, b⁰")}</th>
                  <td className={styles.value}>{tr(`a = ${fmtVec(a)}；b = ${fmtVec(DOT_B)}；b⁰ = ${fmtVec(DOT_UNIT)}`, `a = ${fmtVec(a)}; b = ${fmtVec(DOT_B)}; b⁰ = ${fmtVec(DOT_UNIT)}`)}</td>
                  <td className={styles.note}>{tr("b ≠ 0 才有单位方向 b⁰；取 b 的方向作参照", "b ≠ 0 is required for b⁰; use b's direction as the reference")}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("夹角 θ", "Angle θ")}</th>
                  <td className={styles.value}>{fmtNumber(theta, 1)}°{tr(`（${angleWord}）`, ` (${angleWord})`)}</td>
                  <td className={styles.note}>
                    {result?.sign === "positive"
                      ? "a·b = |a||b|cosθ > 0"
                      : result?.sign === "negative"
                        ? "a·b = |a||b|cosθ < 0"
                        : "cos 90° = 0 ⟹ a·b = 0"}
                  </td>
                </tr>
                <tr data-active={result?.sign === "negative" ? "true" : undefined}>
                  <th scope="row">{tr("有向投影 Π_b a = a·b⁰", "Directed projection Π_b a = a·b⁰")}</th>
                  <td className={styles.value}>{signPrefix}{fmtNumber(result?.projection ?? 0)}</td>
                  <td className={styles.note}>{projNote}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("投影长度 |Π_b a|", "Projection length |Π_b a|")}</th>
                  <td className={styles.value}>{fmtNumber(result?.length ?? 0)}</td>
                  <td className={styles.note}>{tr("长度非负；钝角时与有向投影符号不同", "Lengths are non-negative; at obtuse angles the sign differs from the directed projection")}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("数量积 a·b", "Dot product a·b")}</th>
                  <td className={styles.value}>{fmtNumber(result?.dot ?? 0)}</td>
                  <td className={styles.note}>
                    {tr(
                      `a·b = |b|·Π_b a = ${fmtNumber(result?.bLength ?? 0)} × ${fmtNumber(result?.projection ?? 0)}`,
                      `a·b = |b|·Π_b a = ${fmtNumber(result?.bLength ?? 0)} × ${fmtNumber(result?.projection ?? 0)}`,
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </InteractiveFrame>
  );
}

// ---------- 复31: unit vs non-unit projection direction ----------

const DUAL_BOUNDS = { xmin: -1.2, xmax: 6.2, ymin: -2.2, ymax: 5.0 };
const DUAL_PRESETS = [1, 3, 5] as const;

function DotDuality({ sceneId }: { sceneId: string }) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const [length, setLength] = useState(DUAL_INITIAL_LENGTH);
  const lengthRef = useRef(length);
  const [dragHandle, setDragHandle] = useState<boolean>(false);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, width] = useMeasuredWidth(340);
  const gesture = useRef<{
    pointerId: number;
    before: number;
    rect: DOMRect;
    dirty: boolean;
  } | null>(null);

  const height = Math.round(Math.min(Math.max(width * 0.95, 290), 430));
  const pad = 28;
  const scale = Math.max(
    1,
    Math.min(
      (width - pad * 2) / (DUAL_BOUNDS.xmax - DUAL_BOUNDS.xmin),
      (height - pad * 2) / (DUAL_BOUNDS.ymax - DUAL_BOUNDS.ymin),
    ),
  );
  const contentW = (DUAL_BOUNDS.xmax - DUAL_BOUNDS.xmin) * scale;
  const contentH = (DUAL_BOUNDS.ymax - DUAL_BOUNDS.ymin) * scale;
  const mx = (width - contentW) / 2;
  const my = (height - contentH) / 2;
  const sx = (x: number) => mx + (x - DUAL_BOUNDS.xmin) * scale;
  const sy = (y: number) => my + (DUAL_BOUNDS.ymax - y) * scale;
  const ox = sx(0);
  const oy = sy(0);

  const commit = useCallback((updater: (prev: number) => number) => {
    const next = clampDualLength(updater(lengthRef.current));
    lengthRef.current = next;
    setLength(next);
  }, []);

  const summarize = useCallback((L: number): Notice => {
    const out = dualityReadout(L);
    return {
      zh: `|v| = ${fmtDualLength(out.length)}：有向投影 w·v̂ = ${fmtNumber(out.projection)}，点积 v·w = ${fmtDualLength(out.length)} × ${fmtNumber(out.projection)} = ${fmtNumber(out.dot)}。`,
      en: `|v| = ${fmtDualLength(out.length)}: directed projection w·v̂ = ${fmtNumber(out.projection)}, dot product v·w = ${fmtDualLength(out.length)} × ${fmtNumber(out.projection)} = ${fmtNumber(out.dot)}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => DUAL_INITIAL_LENGTH);
    const baseNotice = summarize(DUAL_INITIAL_LENGTH);
    setNotice({ zh: `已重置。${baseNotice.zh}`, en: `Reset. ${baseNotice.en}` });
  }, [commit, summarize]);
  useResetKey(rootRef, resetAll);

  const planeFrom = (rect: DOMRect, clientX: number, clientY: number): Vec2 => {
    const localX = ((clientX - rect.left) / rect.width) * width;
    const localY = ((clientY - rect.top) / rect.height) * height;
    return [(localX - mx) / scale + DUAL_BOUNDS.xmin, DUAL_BOUNDS.ymax - (localY - my) / scale];
  };

  const beginDrag = (event: ReactPointerEvent<SVGGElement>) => {
    if (gesture.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const svg = svgRef.current;
    if (!svg) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture unsupported */
    }
    gesture.current = {
      pointerId: event.pointerId,
      before: lengthRef.current,
      rect: svg.getBoundingClientRect(),
      dirty: false,
    };
    setDragHandle(true);
  };

  const moveDrag = (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (g.dirty) {
      const svg = svgRef.current;
      if (svg) g.rect = svg.getBoundingClientRect();
      g.dirty = false;
    }
    const p = planeFrom(g.rect, event.clientX, event.clientY);
    const next = dualLengthFromPoint(p);
    if (next !== lengthRef.current) commit(() => next);
  };

  const finishDrag = (cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const next = dualLengthFromPoint(planeFrom(g.rect, event.clientX, event.clientY));
      commit(() => next);
      setNotice(summarize(next));
    } else {
      commit(() => g.before);
      setNotice({
        zh: "已取消拖动，投影方向向量回到按下前的长度。",
        en: "Drag cancelled; the direction vector returns to its previous length.",
      });
    }
    gesture.current = null;
    setDragHandle(false);
    releaseCapture(event.currentTarget, event.pointerId);
  };

  const lostCapture = (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    gesture.current = null;
    setDragHandle(false);
    commit(() => g.before);
    setNotice({
      zh: "拖动中断，投影方向向量回到按下前的长度。",
      en: "Drag interrupted; the direction vector returns to its previous length.",
    });
  };

  useEffect(() => {
    if (!dragHandle) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const g = gesture.current;
      if (!g) return;
      event.preventDefault();
      event.stopPropagation();
      commit(() => g.before);
      gesture.current = null;
      setDragHandle(false);
      releaseCapture(svgRef.current?.querySelector<SVGGElement>('[data-handle="main"]') ?? null, g.pointerId);
      setNotice({
        zh: "已取消拖动，投影方向向量回到按下前的长度。",
        en: "Drag cancelled; the direction vector returns to its previous length.",
      });
    };
    const markDirty = () => {
      if (gesture.current) gesture.current.dirty = true;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", markDirty, true);
    window.addEventListener("resize", markDirty);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", markDirty, true);
      window.removeEventListener("resize", markDirty);
    };
  }, [dragHandle, commit]);

  const handleKey = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") {
      event.preventDefault();
      commit(() => DUAL_INITIAL_LENGTH);
      setNotice(summarize(DUAL_INITIAL_LENGTH));
      return;
    }
    let delta = 0;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") delta = DUAL_LENGTH_STEP;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") delta = -DUAL_LENGTH_STEP;
    else return;
    event.preventDefault();
    const next = clampDualLength(lengthRef.current + delta);
    commit(() => next);
    setNotice(summarize(next));
  };

  const applyPreset = (value: number) => {
    commit(() => value);
    setNotice(summarize(value));
  };

  const r = dualityReadout(length);
  const vTipX = sx(r.v[0]);
  const vTipY = sy(r.v[1]);
  const pX = sx(r.foot[0]);
  const pY = sy(r.foot[1]);
  const wTipX = sx(r.w[0]);
  const wTipY = sy(r.w[1]);
  const unitX = sx(DUAL_U[0]);
  const unitY = sy(DUAL_U[1]);
  // Screen normal on the lower-right side of the ray: (u_y, u_x) rotated for y-down coordinates.
  const nx = DUAL_U[1];
  const ny = DUAL_U[0];
  const dimOff = 16;
  const oD: [number, number] = [ox + nx * dimOff, oy + ny * dimOff];
  const pD: [number, number] = [pX + nx * dimOff, pY + ny * dimOff];
  const vLabelPos = clampLabel(vTipX + nx * 18, vTipY + ny * 18, width, height, 22, 16);
  const unitLabelPos = clampLabel(unitX - nx * 16, unitY - ny * 16, width, height, 22, 16);
  const pLabelPos = clampLabel(pX - nx * 27 - 4, pY - ny * 27 - 2, width, height, 56, 16);
  const wLabelPos = clampLabel(wTipX - 4, wTipY - 14, width, height, 44, 14);
  const arcR = 30;
  const arcDeg = (Math.atan2(DUAL_U[1], DUAL_U[0]) * 180) / Math.PI;
  const arcEndX = ox + arcR * Math.cos((arcDeg * Math.PI) / 180);
  const arcEndY = oy - arcR * Math.sin((arcDeg * Math.PI) / 180);
  const arcLabelPos = clampLabel(
    ox + (arcR + 30) * Math.cos((arcDeg * Math.PI) / 360),
    oy - (arcR + 30) * Math.sin((arcDeg * Math.PI) / 360),
    width,
    height,
    26,
    16,
  );
  // Right-angle mark at the fixed foot P between P→w and P→O.
  const toWLen = Math.hypot(wTipX - pX, wTipY - pY) || 1;
  const toW: [number, number] = [(wTipX - pX) / toWLen, (wTipY - pY) / toWLen];
  const toOLen = Math.hypot(ox - pX, oy - pY) || 1;
  const toO: [number, number] = [(ox - pX) / toOLen, (oy - pY) / toOLen];
  const m = 8;
  const rightAnglePath = `M ${(pX + toW[0] * m).toFixed(1)} ${(pY + toW[1] * m).toFixed(1)} L ${(pX + toW[0] * m + toO[0] * m).toFixed(1)} ${(pY + toW[1] * m + toO[1] * m).toFixed(1)} L ${(pX + toO[0] * m).toFixed(1)} ${(pY + toO[1] * m).toFixed(1)}`;

  const isUnit = Math.abs(length - 1) < 1e-9;
  const status = isUnit
    ? tr(
        "|v| = 1：v 就是单位向量 v̂，点积 v·w = 3 恰好等于 w 在 v̂ 方向上的有向投影。",
        "|v| = 1: v is exactly the unit vector v̂, so the dot product v·w = 3 equals the directed projection of w onto v̂.",
      )
    : tr(
        `|v| = ${fmtDualLength(length)}：有向投影 w·v̂ 仍是 ${fmtNumber(r.projection)}，点积 v·w = ${fmtDualLength(length)} × ${fmtNumber(r.projection)} = ${fmtNumber(r.dot)}；放大方向向量只把点积按 |v| 缩放。`,
        `|v| = ${fmtDualLength(length)}: the directed projection w·v̂ is still ${fmtNumber(r.projection)}, while the dot product is v·w = ${fmtDualLength(length)} × ${fmtNumber(r.projection)} = ${fmtNumber(r.dot)}; scaling the direction vector scales the dot product by |v|.`,
      );

  // Slider value is the length; keep five steps per unit.
  const sliderValue = length;
  const lengthPct = ((length - DUAL_LENGTH_MIN) / (DUAL_LENGTH_MAX - DUAL_LENGTH_MIN)) * 100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "只改变 |v|，点积与投影谁变？", en: "Change only |v|: which one changes?" }}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={base.btn} onClick={resetAll}>
          <UiText zh="重置" en="Reset" />
        </button>
      }
      toolbar={
        <div className={styles.toolbarWrap}>
          <div className={base.btnGroup} role="group" {...uiLabel("投影方向向量长度预设", "Direction-vector length presets")}>
            {DUAL_PRESETS.map((value) => (
              <button
                key={value}
                type="button"
                className={base.btn}
                aria-pressed={Math.abs(length - value) < 1e-9}
                onClick={() => applyPreset(value)}
                {...uiLabel(value === 1 ? "单位向量 |v| = 1" : `|v| = ${value}`, value === 1 ? "Unit vector |v| = 1" : `|v| = ${value}`)}
              >
                {value === 1 ? <UiText zh="|v| = 1（单位）" en="|v| = 1 (unit)" /> : <UiText zh={`|v| = ${value}`} en={`|v| = ${value}`} />}
              </button>
            ))}
          </div>
          <div className={styles.sliderGroup}>
            <label className={base.sliderLabel}>
              <span>|v|</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${lengthPct}%` } as CSSProperties}
                min={DUAL_LENGTH_MIN}
                max={DUAL_LENGTH_MAX}
                step={DUAL_LENGTH_STEP}
                value={sliderValue}
                aria-valuetext={`|v| = ${fmtDualLength(length)}`}
                onChange={(event) => {
                  const next = clampDualLength(Number(event.target.value));
                  commit(() => next);
                }}
                {...uiLabel("只改变投影方向向量的长度 |v|", "Change only the length |v| of the direction vector")}
              />
              <span className={base.sliderVal}>{fmtDualLength(length)}</span>
            </label>
          </div>
        </div>
      }
      readout={`w·v̂ = ${fmtNumber(r.projection)} · v·w = ${fmtNumber(r.dot)} · |v| = ${fmtDualLength(length)}`}
      announcement={lang === "en" ? notice.en : notice.zh}
    >
      <div className={styles.stage} ref={rootRef}>
        <div className={styles.layout}>
          <div className={styles.plot} ref={wrapRef}>
            <svg
              ref={svgRef}
              className={styles.svg}
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label={tr(
                `坐标平面：固定 w = (5, 0)，单位方向 v̂ = (3/5, 4/5)，投影方向向量 v 的长度 |v| = ${fmtDualLength(length)}。拖动端点或用方向键只改变 |v|。`,
                `Coordinate plane: fixed w = (5, 0), unit direction v̂ = (3/5, 4/5), projection direction vector v of length |v| = ${fmtDualLength(length)}. Drag the tip or use the arrow keys to change only |v|.`,
              )}
            >
              <BoundsGrid width={width} height={height} sx={sx} sy={sy} ox={ox} oy={oy} bounds={DUAL_BOUNDS} />
              <g aria-hidden="true">
                <line
                  x1={sx(-1.0 * DUAL_U[0])}
                  y1={sy(-1.0 * DUAL_U[1])}
                  x2={sx(6.0 * DUAL_U[0])}
                  y2={sy(6.0 * DUAL_U[1])}
                  className={`${styles.guideLine} ${styles.guideMuted}`}
                />
                <path
                  d={`M ${(ox + arcR).toFixed(1)} ${oy.toFixed(1)} A ${arcR} ${arcR} 0 0 0 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}`}
                  className={styles.angleArc}
                />
                <text x={arcLabelPos[0]} y={arcLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelMuted}`}>
                  {fmtNumber(r.thetaDeg, 1)}°
                </text>
                <line x1={wTipX} y1={wTipY} x2={pX} y2={pY} className={`${styles.guideLine} ${styles.guideMuted}`} />
                <path d={rightAnglePath} className={styles.rightAngle} />
                <line x1={ox} y1={oy} x2={oD[0]} y2={oD[1]} className={`${styles.guideLine} ${styles.guideMuted}`} />
                <line x1={pX} y1={pY} x2={pD[0]} y2={pD[1]} className={`${styles.guideLine} ${styles.guideMuted}`} />
                <Arrow x1={oD[0]} y1={oD[1]} x2={pD[0]} y2={pD[1]} tone="jade" width={2.8} head={10} />
              </g>
              <Arrow x1={ox} y1={oy} x2={wTipX} y2={wTipY} tone="ink" width={3} />
              <Arrow x1={ox} y1={oy} x2={vTipX} y2={vTipY} tone="amber" width={3} />
              <circle cx={unitX} cy={unitY} r={3.5} fill="var(--study-jade-ink)" />
              <circle cx={pX} cy={pY} r={4} fill="var(--study-jade-ink)" stroke="var(--page-sheet)" strokeWidth={1.5} />
              <text x={wLabelPos[0]} y={wLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelInk}`}>
                w = {fmtVec(DUAL_W)}
              </text>
              <text x={vLabelPos[0]} y={vLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>
                v
              </text>
              <text x={unitLabelPos[0]} y={unitLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelJade}`}>
                v̂
              </text>
              <text x={pLabelPos[0]} y={pLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelJade}`}>
                P：w·v̂ = {fmtNumber(r.projection)}
              </text>
              <DragHandle
                x={vTipX}
                y={vTipY}
                label={tr(
                  `投影方向向量 v 的手柄，当前 |v| = ${fmtDualLength(length)}。只沿射线拖动，或用方向键改变长度，Home 回到 |v| = 3。`,
                  `Projection direction vector v handle, currently |v| = ${fmtDualLength(length)}. Drag along the ray or use the arrow keys to change only the length; Home returns to |v| = 3.`,
                )}
                dragging={dragHandle}
                onPointerDown={beginDrag}
                onPointerMove={moveDrag}
                onPointerUp={finishDrag(false)}
                onPointerCancel={finishDrag(true)}
                onLostPointerCapture={lostCapture}
                onKeyDown={handleKey}
              />
            </svg>
          </div>
          <div className={styles.panel}>
            <p className={styles.status}>{status}</p>
            <table className={styles.table} aria-label={tr("点积与单位方向投影读数", "Dot product and unit-direction projection readout")}>
              <tbody>
                <tr>
                  <th scope="row">{tr("单位方向 v̂", "Unit direction v̂")}</th>
                  <td className={styles.value}>{mathReadout(DUAL_U_FRACTION)}</td>
                  <td className={styles.note}>{tr("方向固定，|v̂| = 1，只改变 |v|", "Direction fixed, |v̂| = 1; only |v| changes")}</td>
                </tr>
                <tr data-active={isUnit ? "true" : undefined}>
                  <th scope="row">{tr("投影方向向量 v", "Projection direction vector v")}</th>
                  <td className={styles.value}>
                    {tr(`v = ${fmtVec(r.v)}，|v| = ${fmtDualLength(length)}`, `v = ${fmtVec(r.v)}, |v| = ${fmtDualLength(length)}`)}
                  </td>
                  <td className={styles.note}>{tr("v = |v|v̂", "v = |v|v̂")}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("单位方向上的有向投影 w·v̂", "Directed projection w·v̂")}</th>
                  <td className={styles.value}>{fmtNumber(r.projection)}</td>
                  <td className={styles.note}>
                    {tr(
                      `w = ${fmtVec(DUAL_W)}，w·v̂ = ${fmtNumber(r.projection)}，不随 |v| 改变`,
                      `w = ${fmtVec(DUAL_W)}; w·v̂ = ${fmtNumber(r.projection)} does not depend on |v|`,
                    )}
                  </td>
                </tr>
                <tr>
                  <th scope="row">{tr("点积 v·w = |v|(w·v̂)", "Dot product v·w = |v|(w·v̂)")}</th>
                  <td className={styles.value}>{fmtNumber(r.dot)}</td>
                  <td className={styles.note}>
                    {tr(
                      `${fmtDualLength(length)} × ${fmtNumber(r.projection)}，随 |v| 等比例变化`,
                      `${fmtDualLength(length)} × ${fmtNumber(r.projection)}; scales in proportion to |v|`,
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </InteractiveFrame>
  );
}

export function DotProjectionScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);
  const variant: DotVariant = resolveDotVariant(sceneContext) ?? "textbook";
  return variant === "duality" ? <DotDuality key={variant} sceneId={sceneId} /> : <DotTextbook key={variant} sceneId={sceneId} />;
}

export { DOT_SCENE_ID };
