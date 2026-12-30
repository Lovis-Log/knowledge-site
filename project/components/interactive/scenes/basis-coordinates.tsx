"use client";

import { mathReadout } from "../scene-math-text";

import {
  useCallback,
  useEffect,
  useId,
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
  BASIS_SCENE_ID,
  JENNIFER_A,
  JENNIFER_BASIS,
  JENNIFER_INITIAL_DIRECTION,
  JENNIFER_INITIAL_UNITS,
  JENNIFER_PRESETS,
  JENNIFER_RANGE,
  JENNIFER_UNIT_LIMIT,
  SIMILARITY_A,
  SIMILARITY_INITIAL,
  SIMILARITY_PRESETS,
  SIMILARITY_RANGE,
  SIMILARITY_SNAP,
  SIMILARITY_V_LIMIT,
  SIMILARITY_V_STEP,
  TEXTBOOK_B,
  TEXTBOOK_INITIAL,
  TEXTBOOK_PRESETS,
  TEXTBOOK_RANGE,
  TEXTBOOK_SNAP,
  clampJenniferUnits,
  clampSimilarityProbe,
  clampSimilarityVector,
  clampBasisVector,
  fmtMatrix,
  fmtNumber,
  fmtThird,
  fmtThirdVec,
  fmtVec,
  isSimilarityPreset,
  isTextbookPreset,
  jenniferFromPoint,
  jenniferReadout,
  matRows,
  resolveBasisVariant,
  rotateVector,
  similarityReadout,
  textbookReadout,
  vecEq,
  vectorAngleDeg,
  type BasisVariant,
  type JenniferDirection,
  type JenniferUnits,
  type Mat2,
  type SimilarityState,
  type TextbookState,
  type Vec2,
} from "./basis-coordinates-model";

type Notice = { zh: string; en: string };
type DragTone = "ink" | "amber" | "jade" | "brick" | "muted";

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

function toneStroke(tone: DragTone): string {
  return tone === "ink"
    ? styles.vecInk
    : tone === "amber"
      ? styles.vecAmber
      : tone === "jade"
        ? styles.vecJade
        : tone === "brick"
          ? styles.vecBrick
          : styles.vecMuted;
}

function toneFill(tone: DragTone): string {
  return tone === "ink"
    ? styles.arrowFillInk
    : tone === "amber"
      ? styles.arrowFillAmber
      : tone === "jade"
        ? styles.arrowFillJade
        : tone === "brick"
          ? styles.arrowFillBrick
          : styles.arrowFillMuted;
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
  tone: DragTone;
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
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} className={`${styles.vecStroke} ${toneStroke(tone)}`} strokeWidth={width} />
      <polygon
        points={`${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`}
        className={toneFill(tone)}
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
  const oxLabel = clampLabel(xEnd - 8, oy - 7, width, height, 10, 12);
  const oyLabel = clampLabel(ox + 12, yEnd + 4, width, height, 12, 12);
  return (
    <g aria-hidden="true">
      {lines}
      <line x1={ox - span} y1={oy} x2={xEnd} y2={oy} className={styles.axisLine} />
      <polygon points={`${xEnd},${oy} ${xEnd - 7},${oy - 3.5} ${xEnd - 7},${oy + 3.5}`} className={styles.axisArrow} />
      <line x1={ox} y1={oy + span} x2={ox} y2={yEnd} className={styles.axisLine} />
      <polygon points={`${ox},${yEnd} ${ox - 3.5},${yEnd + 7} ${ox + 3.5},${yEnd + 7}`} className={styles.axisArrow} />
      <text x={oxLabel[0]} y={oxLabel[1]} textAnchor="end" className={styles.axisLabel}>x</text>
      <text x={oyLabel[0]} y={oyLabel[1]} className={styles.axisLabel}>y</text>
      <text x={ox - 8} y={oy + 15} textAnchor="end" className={styles.axisLabel}>O</text>
    </g>
  );
}

function Matrix2({ m, label }: { m: Mat2; label: string }) {
  const [r1, r2] = matRows(m);
  return (
    <span className={styles.matrixWrap} role="img" aria-label={label}>
      <span className={styles.matrix} aria-hidden="true">
        <span>{fmtNumber(r1[0])}</span>
        <span>{fmtNumber(r1[1])}</span>
        <span>{fmtNumber(r2[0])}</span>
        <span>{fmtNumber(r2[1])}</span>
      </span>
    </span>
  );
}

function DragHandle({
  x,
  y,
  handle,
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
  handle: string;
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
      data-handle={handle}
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

// ---------- 新17: textbook basis change ----------

function TextbookBasis({ sceneId }: { sceneId: string }) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const [state, setState] = useState<TextbookState>(TEXTBOOK_INITIAL);
  const stateRef = useRef(state);
  const [dragHandle, setDragHandle] = useState<"b1" | "b2" | null>(null);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, width] = useMeasuredWidth(340);
  const gesture = useRef<{
    pointerId: number;
    handle: "b1" | "b2";
    before: TextbookState;
    rect: DOMRect;
    dirty: boolean;
  } | null>(null);

  const height = Math.round(Math.min(Math.max(width * 0.95, 268), 420));
  const R = TEXTBOOK_RANGE;
  const pad = 28;
  const scale = Math.max(1, Math.min(width - pad * 2, height - pad * 2) / (2 * R));
  const ox = width / 2;
  const oy = height / 2;
  const sx = (x: number) => ox + x * scale;
  const sy = (y: number) => oy - y * scale;

  const commit = useCallback((updater: (prev: TextbookState) => TextbookState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  const summarize = useCallback((s: TextbookState): Notice => {
    const out = textbookReadout(s);
    if (out.dependent) {
      return {
        zh: `α₁ = ${fmtVec(s.b1)}，α₂ = ${fmtVec(s.b2)}：det A = 0，两向量共线，不再构成基，b 不能唯一表示。`,
        en: `α₁ = ${fmtVec(s.b1)}, α₂ = ${fmtVec(s.b2)}: det A = 0, the vectors are collinear and no longer form a basis.`,
      };
    }
    return {
      zh: `α₁ = ${fmtVec(s.b1)}，α₂ = ${fmtVec(s.b2)}：det A = ${fmtNumber(out.det)}，b 的坐标 y = ${fmtVec(out.coords!)}。`,
      en: `α₁ = ${fmtVec(s.b1)}, α₂ = ${fmtVec(s.b2)}: det A = ${fmtNumber(out.det)}, b has coordinates y = ${fmtVec(out.coords!)}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => TEXTBOOK_INITIAL);
    const baseNotice = summarize(TEXTBOOK_INITIAL);
    setNotice({ zh: `已重置。${baseNotice.zh}`, en: `Reset. ${baseNotice.en}` });
  }, [commit, summarize]);
  useResetKey(rootRef, resetAll);

  const planeFrom = (rect: DOMRect, clientX: number, clientY: number): Vec2 => {
    const localX = ((clientX - rect.left) / rect.width) * width;
    const localY = ((clientY - rect.top) / rect.height) * height;
    return [(localX - ox) / scale, (oy - localY) / scale];
  };

  const beginDrag = (handle: "b1" | "b2") => (event: ReactPointerEvent<SVGGElement>) => {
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
      handle,
      before: stateRef.current,
      rect: svg.getBoundingClientRect(),
      dirty: false,
    };
    setDragHandle(handle);
  };

  const moveDrag = (handle: "b1" | "b2") => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId || g.handle !== handle) return;
    if (g.dirty) {
      const svg = svgRef.current;
      if (svg) g.rect = svg.getBoundingClientRect();
      g.dirty = false;
    }
    const p = planeFrom(g.rect, event.clientX, event.clientY);
    commit((prev) => {
      const current = prev[handle];
      const next = clampBasisVector(p, current);
      return vecEq(next, current) ? prev : { ...prev, [handle]: next };
    });
  };

  const finishDrag = (handle: "b1" | "b2", cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId || g.handle !== handle) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const p = planeFrom(g.rect, event.clientX, event.clientY);
      commit((prev) => {
        const current = prev[handle];
        const next = clampBasisVector(p, current);
        return vecEq(next, current) ? prev : { ...prev, [handle]: next };
      });
      setNotice(summarize(stateRef.current));
    } else {
      commit(() => g.before);
      setNotice({
        zh: "已取消拖动，向量回到按下前的位置。",
        en: "Drag cancelled; the vectors return to their previous positions.",
      });
    }
    gesture.current = null;
    setDragHandle(null);
    releaseCapture(event.currentTarget, event.pointerId);
  };

  const lostCapture = (handle: "b1" | "b2") => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId || g.handle !== handle) return;
    gesture.current = null;
    setDragHandle(null);
    commit(() => g.before);
    setNotice({
      zh: "拖动中断，向量回到按下前的位置。",
      en: "Drag interrupted; the vectors return to their previous positions.",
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
      setDragHandle(null);
      releaseCapture(svgRef.current?.querySelector<SVGGElement>(`[data-handle="${g.handle}"]`) ?? null, g.pointerId);
      setNotice({
        zh: "已取消拖动，向量回到按下前的位置。",
        en: "Drag cancelled; the vectors return to their previous positions.",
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

  const handleKey = (handle: "b1" | "b2") => (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") {
      event.preventDefault();
      commit((prev) => ({ ...prev, [handle]: TEXTBOOK_INITIAL[handle] }));
      setNotice(summarize(stateRef.current));
      return;
    }
    const step = event.shiftKey ? TEXTBOOK_SNAP * 2 : TEXTBOOK_SNAP;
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
      const current = prev[handle];
      const next = clampBasisVector([current[0] + d[0], current[1] + d[1]], current);
      return vecEq(next, current) ? prev : { ...prev, [handle]: next };
    });
    setNotice(summarize(stateRef.current));
  };

  const applyPreset = (preset: (typeof TEXTBOOK_PRESETS)[number]) => {
    commit(() => preset.state);
    setNotice(summarize(preset.state));
  };

  const rotateHandle = (handle: "b1" | "b2", deg: number) => {
    commit((prev) => {
      const current = prev[handle];
      const delta = deg - vectorAngleDeg(current);
      return { ...prev, [handle]: rotateVector(current, delta) };
    });
  };

  const r = textbookReadout(state);
  const y = r.coords;
  const decomposition =
    !r.dependent && y
      ? {
          p1: [r.b1[0] * y[0], r.b1[1] * y[0]] as Vec2,
          p2: [r.b2[0] * y[1], r.b2[1] * y[1]] as Vec2,
        }
      : null;
  const angle1 = Math.round(vectorAngleDeg(state.b1)) % 360;
  const angle2 = Math.round(vectorAngleDeg(state.b2)) % 360;
  const half = R;

  const handleLabel = (handle: "b1" | "b2") => {
    const name = handle === "b1" ? "α₁" : "α₂";
    const v = state[handle];
    return tr(
      `${name} 手柄，当前 (${fmtNumber(v[0])}, ${fmtNumber(v[1])})。拖动或用方向键移动，Home 回到初始位置。`,
      `${name} handle, currently (${fmtNumber(v[0])}, ${fmtNumber(v[1])}). Drag or use the arrow keys; Home returns it to its starting point.`,
    );
  };

  const labelFor = (tip: Vec2, offset = 16, padX = 26, padY = 16): [number, number] => {
    const len = Math.hypot(tip[0], tip[1]) || 1;
    return clampLabel(sx(tip[0]) + (tip[0] / len) * offset, sy(tip[1]) - (tip[1] / len) * offset, width, height, padX, padY);
  };

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "换基时，b 的坐标怎样跟着变？", en: "How do b's coordinates change with the basis?" }}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={base.btn} onClick={resetAll}>
          <UiText zh="重置" en="Reset" />
        </button>
      }
      toolbar={
        <div className={styles.toolbarWrap}>
          <div className={base.btnGroup} role="group" {...uiLabel("新基预设", "New basis presets")}>
            {TEXTBOOK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={base.btn}
                aria-pressed={isTextbookPreset(state, preset)}
                onClick={() => applyPreset(preset)}
              >
                <UiText zh={preset.zh} en={preset.en} />
              </button>
            ))}
          </div>
          <div className={styles.sliderGroup}>
            <label className={base.sliderLabel}>
              <span><UiText zh="α₁ 方向" en="α₁ angle" /></span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${(angle1 / 359) * 100}%` } as CSSProperties}
                min={0}
                max={359}
                step={1}
                value={angle1}
                aria-valuetext={`${angle1}°`}
                onChange={(event) => rotateHandle("b1", Number(event.target.value))}
                {...uiLabel("旋转 α₁ 的方向", "Rotate α₁")}
              />
              <span className={base.sliderVal}>{angle1}°</span>
            </label>
            <label className={base.sliderLabel}>
              <span><UiText zh="α₂ 方向" en="α₂ angle" /></span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${(angle2 / 359) * 100}%` } as CSSProperties}
                min={0}
                max={359}
                step={1}
                value={angle2}
                aria-valuetext={`${angle2}°`}
                onChange={(event) => rotateHandle("b2", Number(event.target.value))}
                {...uiLabel("旋转 α₂ 的方向", "Rotate α₂")}
              />
              <span className={base.sliderVal}>{angle2}°</span>
            </label>
          </div>
        </div>
      }
      readout={
        r.dependent
          ? `det A = 0 · ${tr("不再构成基", "not a basis")}`
          : `det A = ${fmtNumber(r.det)} · y = A⁻¹b = ${fmtVec(r.coords!)}`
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
                `坐标平面：固定向量 b = ${fmtVec(TEXTBOOK_B)}，新基向量 α₁ = ${fmtVec(state.b1)}、α₂ = ${fmtVec(state.b2)}。拖动端点或用方向键移动。`,
                `Coordinate plane: fixed vector b = ${fmtVec(TEXTBOOK_B)}, new basis vectors α₁ = ${fmtVec(state.b1)}, α₂ = ${fmtVec(state.b2)}. Drag a tip or use the arrow keys.`,
              )}
            >
              <PlaneGrid width={width} height={height} ox={ox} oy={oy} scale={scale} half={half} />
              {decomposition ? (
                <g aria-hidden="true">
                  {(() => {
                    const bx = sx(r.b[0]);
                    const by = sy(r.b[1]);
                    const p1x = sx(decomposition.p1[0]);
                    const p1y = sy(decomposition.p1[1]);
                    const p2x = sx(decomposition.p2[0]);
                    const p2y = sy(decomposition.p2[1]);
                    const len1 = Math.hypot(bx - p1x, by - p1y);
                    const len2 = Math.hypot(bx - p2x, by - p2y);
                    const mid1 = len1 > 22 ? clampLabel((p1x + bx) / 2 - ((by - p1y) / len1) * 11, (p1y + by) / 2 + ((bx - p1x) / len1) * 11, width, height, 30) : null;
                    const mid2 = len2 > 22 ? clampLabel((p2x + bx) / 2 + ((by - p2y) / len2) * 11, (p2y + by) / 2 - ((bx - p2x) / len2) * 11, width, height, 30) : null;
                    return (
                      <>
                        <line x1={p1x} y1={p1y} x2={bx} y2={by} className={`${styles.guideLine} ${styles.guideJade}`} />
                        <line x1={p2x} y1={p2y} x2={bx} y2={by} className={`${styles.guideLine} ${styles.guideMuted}`} />
                        {mid1 ? (
                          <text x={mid1[0]} y={mid1[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelJade}`}>
                            y₁α₁
                          </text>
                        ) : null}
                        {mid2 ? (
                          <text x={mid2[0]} y={mid2[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelMuted}`}>
                            y₂α₂
                          </text>
                        ) : null}
                      </>
                    );
                  })()}
                </g>
              ) : null}
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(state.b1[0])} y2={sy(state.b1[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(state.b2[0])} y2={sy(state.b2[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(r.b[0])} y2={sy(r.b[1])} tone="ink" width={3} />
              <text x={labelFor(state.b1, 17)[0]} y={labelFor(state.b1, 17)[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>α₁</text>
              <text x={labelFor(state.b2, 17)[0]} y={labelFor(state.b2, 17)[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>α₂</text>
              <text x={labelFor(r.b, 18, 34)[0]} y={labelFor(r.b, 18, 34)[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelInk}`}>b = {fmtVec(r.b)}</text>
              {r.dependent ? (
                <text
                  x={clampLabel(width / 2, 18, width, height, 96, 14)[0]}
                  y={clampLabel(width / 2, 18, width, height, 96, 14)[1]}
                  textAnchor="middle"
                  className={`${styles.svgLabel} ${styles.svgLabelBrick}`}
                >
                  {tr("det A = 0 · 不再是基", "det A = 0 · not a basis")}
                </text>
              ) : null}
              <DragHandle
                x={sx(state.b1[0])}
                y={sy(state.b1[1])}
                handle="b1"
                label={handleLabel("b1")}
                dragging={dragHandle === "b1"}
                onPointerDown={beginDrag("b1")}
                onPointerMove={moveDrag("b1")}
                onPointerUp={finishDrag("b1", false)}
                onPointerCancel={finishDrag("b1", true)}
                onLostPointerCapture={lostCapture("b1")}
                onKeyDown={handleKey("b1")}
              />
              <DragHandle
                x={sx(state.b2[0])}
                y={sy(state.b2[1])}
                handle="b2"
                label={handleLabel("b2")}
                dragging={dragHandle === "b2"}
                onPointerDown={beginDrag("b2")}
                onPointerMove={moveDrag("b2")}
                onPointerUp={finishDrag("b2", false)}
                onPointerCancel={finishDrag("b2", true)}
                onLostPointerCapture={lostCapture("b2")}
                onKeyDown={handleKey("b2")}
              />
            </svg>
          </div>
          <div className={styles.panel}>
            <p className={styles.status}>
              {r.dependent ? (
                <span className={styles.warn}>
                  {tr(
                    "det A = 0：α₁ 与 α₂ 共线，不再构成基，b 不能唯一表示。",
                    "det A = 0: α₁ and α₂ are collinear, so they no longer form a basis and b has no unique coordinates.",
                  )}
                </span>
              ) : (
                tr(
                  `b = ${fmtNumber(y![0])}·α₁ + ${fmtNumber(y![1])}·α₂，坐标 y = ${fmtVec(y!)}；换基只改坐标，不改箭头 b。`,
                  `b = ${fmtNumber(y![0])}·α₁ + ${fmtNumber(y![1])}·α₂, so y = ${fmtVec(y!)}; changing basis changes the coordinates, not the arrow b.`,
                )
              )}
            </p>
            <table className={styles.table} aria-label={tr("过渡矩阵与坐标读数", "Transition matrix and coordinate readout")}>
              <tbody>
                <tr>
                  <th scope="row">{tr("过渡矩阵 A", "Transition matrix A")}</th>
                  <td className={styles.value}>
                    <Matrix2
                      m={r.matrix}
                      label={tr(
                        `矩阵 A：第一行 ${fmtNumber(r.matrix.a)}、${fmtNumber(r.matrix.b)}，第二行 ${fmtNumber(r.matrix.c)}、${fmtNumber(r.matrix.d)}`,
                        `Matrix A: row 1 is ${fmtNumber(r.matrix.a)}, ${fmtNumber(r.matrix.b)}; row 2 is ${fmtNumber(r.matrix.c)}, ${fmtNumber(r.matrix.d)}`,
                      )}
                    />
                  </td>
                  <td className={styles.note}>{tr("第 1 列 α₁、第 2 列 α₂：新基在旧基下的坐标", "Column 1 is α₁, column 2 is α₂: the new basis in old coordinates")}</td>
                </tr>
                <tr>
                  <th scope="row">det A</th>
                  <td className={styles.value}>{fmtNumber(r.det)}</td>
                  <td className={styles.note}>
                    {r.dependent
                      ? tr("det A = 0：两向量共线", "det A = 0: the two vectors are collinear")
                      : tr("det A ≠ 0：α₁、α₂ 构成基", "det A ≠ 0: α₁ and α₂ form a basis")}
                  </td>
                </tr>
                <tr>
                  <th scope="row">{tr("固定向量 b", "Fixed vector b")}</th>
                  <td className={styles.value}>{fmtVec(r.b)}</td>
                  <td className={styles.note}>{tr("几何箭头不动", "The geometric arrow stays fixed")}</td>
                </tr>
                <tr data-active={r.dependent ? undefined : "true"}>
                  <th scope="row">{tr("坐标 y = A⁻¹b", "Coordinates y = A⁻¹b")}</th>
                  <td className={styles.value}>{y ? fmtVec(y) : "—"}</td>
                  <td className={styles.note}>
                    {r.dependent
                      ? tr("无唯一坐标", "No unique coordinates")
                      : tr(`b = ${fmtNumber(y![0])}·α₁ + ${fmtNumber(y![1])}·α₂`, `b = ${fmtNumber(y![0])}·α₁ + ${fmtNumber(y![1])}·α₂`)}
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

// ---------- 复29: Jennifer's language ----------

function JenniferBasis({ sceneId }: { sceneId: string }) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const [units, setUnits] = useState<JenniferUnits>(JENNIFER_INITIAL_UNITS);
  const unitsRef = useRef(units);
  const [direction, setDirection] = useState<JenniferDirection>(JENNIFER_INITIAL_DIRECTION);
  const [dragHandle, setDragHandle] = useState<"x" | null>(null);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, width] = useMeasuredWidth(340);
  const gesture = useRef<{
    pointerId: number;
    before: JenniferUnits;
    rect: DOMRect;
    dirty: boolean;
  } | null>(null);

  const height = Math.round(Math.min(Math.max(width * 0.95, 290), 420));
  const R = JENNIFER_RANGE;
  const pad = 28;
  const scale = Math.max(1, Math.min(width - pad * 2, height - pad * 2) / (2 * R));
  const ox = width / 2;
  const oy = height / 2;
  const sx = (x: number) => ox + x * scale;
  const sy = (y: number) => oy - y * scale;

  const commit = useCallback((updater: (prev: JenniferUnits) => JenniferUnits) => {
    const next = clampJenniferUnits(updater(unitsRef.current));
    unitsRef.current = next;
    setUnits(next);
  }, []);

  const summarize = useCallback((u: JenniferUnits): Notice => {
    const out = jenniferReadout(u);
    return {
      zh: `她的坐标 c = ${fmtThirdVec(out.units)}，我们的坐标 x = ${fmtThirdVec(out.xNumerators)}；反向 A⁻¹x 回到 c = ${fmtThirdVec(out.backUnits)}。`,
      en: `Her coordinates c = ${fmtThirdVec(out.units)}, our coordinates x = ${fmtThirdVec(out.xNumerators)}; going back with A⁻¹x returns c = ${fmtThirdVec(out.backUnits)}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => JENNIFER_INITIAL_UNITS);
    setDirection(JENNIFER_INITIAL_DIRECTION);
    const baseNotice = summarize(JENNIFER_INITIAL_UNITS);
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
      before: unitsRef.current,
      rect: svg.getBoundingClientRect(),
      dirty: false,
    };
    setDragHandle("x");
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
    const next = jenniferFromPoint(p);
    if (!vecEq(next, unitsRef.current)) commit(() => next);
  };

  const finishDrag = (cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const next = jenniferFromPoint(planeFrom(g.rect, event.clientX, event.clientY));
      commit(() => next);
      setNotice(summarize(next));
    } else {
      commit(() => g.before);
      setNotice({
        zh: "已取消拖动，箭头回到按下前的位置。",
        en: "Drag cancelled; the arrow returns to its previous position.",
      });
    }
    gesture.current = null;
    setDragHandle(null);
    releaseCapture(event.currentTarget, event.pointerId);
  };

  const lostCapture = (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    gesture.current = null;
    setDragHandle(null);
    commit(() => g.before);
    setNotice({
      zh: "拖动中断，箭头回到按下前的位置。",
      en: "Drag interrupted; the arrow returns to its previous position.",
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
      setDragHandle(null);
      releaseCapture(svgRef.current?.querySelector<SVGGElement>('[data-handle="x"]') ?? null, g.pointerId);
      setNotice({
        zh: "已取消拖动，箭头回到按下前的位置。",
        en: "Drag cancelled; the arrow returns to its previous position.",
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

  const r = jenniferReadout(units);
  const handleKey = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") {
      event.preventDefault();
      commit(() => JENNIFER_INITIAL_UNITS);
      setNotice(summarize(JENNIFER_INITIAL_UNITS));
      return;
    }
    const step = 1;
    const dirs: Record<string, Vec2> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const d = dirs[event.key];
    if (!d) return;
    event.preventDefault();
    const next = jenniferFromPoint([r.x[0] + d[0], r.x[1] + d[1]]);
    commit(() => next);
    setNotice(summarize(next));
  };

  const setSlider = (index: 0 | 1, value: number) => {
    commit((prev) => (index === 0 ? [value, prev[1]] : [prev[0], value]));
  };

  const applyPreset = (preset: (typeof JENNIFER_PRESETS)[number]) => {
    commit(() => preset.units);
    setNotice(summarize(preset.units));
  };

  const pickDirection = (next: JenniferDirection) => {
    setDirection(next);
    if (next === "to-ours") {
      setNotice({
        zh: `正向：A 把她的坐标 c = ${fmtThirdVec(r.units)} 译成我们的 x = ${fmtThirdVec(r.xNumerators)}。`,
        en: `Forward: A translates her coordinates c = ${fmtThirdVec(r.units)} into our x = ${fmtThirdVec(r.xNumerators)}.`,
      });
    } else {
      setNotice({
        zh: `反向：A⁻¹ 把我们的 x = ${fmtThirdVec(r.xNumerators)} 译回她的 c = ${fmtThirdVec(r.backUnits)}，回到出发坐标。`,
        en: `Back: A⁻¹ translates our x = ${fmtThirdVec(r.xNumerators)} back to her c = ${fmtThirdVec(r.backUnits)}, the starting coordinates.`,
      });
    }
  };

  const b1 = JENNIFER_BASIS[0];
  const b2 = JENNIFER_BASIS[1];
  const c1 = r.units[0] / 3;
  const c2 = r.units[1] / 3;
  const p1: Vec2 = [b1[0] * c1, b1[1] * c1];
  const p2: Vec2 = [b2[0] * c2, b2[1] * c2];
  const x = r.x;
  const half = R;
  const xLabelPos = clampLabel(sx(x[0]) + 10, sy(x[1]) - 18, width, height, 52, 16);
  const b1Pos = clampLabel(sx(b1[0]) + 12, sy(b1[1]) + 16, width, height, 24, 16);
  const b2Pos = clampLabel(sx(b2[0]) - 10, sy(b2[1]) - 12, width, height, 24, 16);
  const activeRow = direction === "to-ours" ? "forward" : "back";

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "同一个箭头，两种坐标", en: "Two languages, one arrow" }}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={base.btn} onClick={resetAll}>
          <UiText zh="重置" en="Reset" />
        </button>
      }
      toolbar={
        <div className={styles.toolbarWrap}>
          <div className={base.btnGroup} role="group" {...uiLabel("翻译方向", "Translation direction")}>
            <button type="button" className={base.btn} aria-pressed={direction === "to-ours"} onClick={() => pickDirection("to-ours")}>
              <UiText zh="她的 → 我们的 ×A" en="Hers → ours ×A" />
            </button>
            <button type="button" className={base.btn} aria-pressed={direction === "to-hers"} onClick={() => pickDirection("to-hers")}>
              <UiText zh="我们的 → 她的 ×A⁻¹" en="Ours → hers ×A⁻¹" />
            </button>
          </div>
          <div className={base.btnGroup} role="group" {...uiLabel("她的坐标预设", "Her coordinate presets")}>
            {JENNIFER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={base.btn}
                aria-pressed={vecEq(units, preset.units)}
                onClick={() => applyPreset(preset)}
              >
                <span>{mathReadout(tr(preset.zh, preset.en))}</span>
              </button>
            ))}
          </div>
          <div className={styles.sliderGroup}>
            <label className={base.sliderLabel}>
              <span>c₁</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${((units[0] + JENNIFER_UNIT_LIMIT) / (2 * JENNIFER_UNIT_LIMIT)) * 100}%` } as CSSProperties}
                min={-JENNIFER_UNIT_LIMIT}
                max={JENNIFER_UNIT_LIMIT}
                step={1}
                value={units[0]}
                aria-valuetext={`c₁ = ${fmtThird(units[0])}`}
                onChange={(event) => setSlider(0, Number(event.target.value))}
                {...uiLabel("她的坐标 c₁", "Her coordinate c₁")}
              />
              <span className={base.sliderVal}>{mathReadout(fmtThird(units[0]))}</span>
            </label>
            <label className={base.sliderLabel}>
              <span>c₂</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${((units[1] + JENNIFER_UNIT_LIMIT) / (2 * JENNIFER_UNIT_LIMIT)) * 100}%` } as CSSProperties}
                min={-JENNIFER_UNIT_LIMIT}
                max={JENNIFER_UNIT_LIMIT}
                step={1}
                value={units[1]}
                aria-valuetext={`c₂ = ${fmtThird(units[1])}`}
                onChange={(event) => setSlider(1, Number(event.target.value))}
                {...uiLabel("她的坐标 c₂", "Her coordinate c₂")}
              />
              <span className={base.sliderVal}>{mathReadout(fmtThird(units[1]))}</span>
            </label>
          </div>
        </div>
      }
      readout={mathReadout(
        direction === "to-ours"
          ? `c = ${fmtThirdVec(r.units)} → A → x = ${fmtThirdVec(r.xNumerators)}`
          : `x = ${fmtThirdVec(r.xNumerators)} → A⁻¹ → c = ${fmtThirdVec(r.backUnits)}`
      )}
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
                `平面上的箭头 x = ${fmtThirdVec(r.xNumerators)}，由她的坐标 c = ${fmtThirdVec(r.units)} 沿基向量 b₁ = ${fmtVec(b1)}、b₂ = ${fmtVec(b2)} 重建。拖动端点或用方向键移动。`,
                `Arrow x = ${fmtThirdVec(r.xNumerators)} in the plane, rebuilt from her coordinates c = ${fmtThirdVec(r.units)} along b₁ = ${fmtVec(b1)}, b₂ = ${fmtVec(b2)}. Drag the tip or use the arrow keys.`,
              )}
            >
              <PlaneGrid width={width} height={height} ox={ox} oy={oy} scale={scale} half={half} />
              <g aria-hidden="true">
                {(() => {
                  const xx = sx(x[0]);
                  const xy = sy(x[1]);
                  const p1x = sx(p1[0]);
                  const p1y = sy(p1[1]);
                  const p2x = sx(p2[0]);
                  const p2y = sy(p2[1]);
                  const len1 = Math.hypot(xx - p1x, xy - p1y);
                  const len2 = Math.hypot(xx - p2x, xy - p2y);
                  const l1 = len1 > 22 ? clampLabel((p1x + xx) / 2 - ((xy - p1y) / len1) * 11, (p1y + xy) / 2 + ((xx - p1x) / len1) * 11, width, height, 28) : null;
                  const l2 = len2 > 22 ? clampLabel((p2x + xx) / 2 + ((xy - p2y) / len2) * 11, (p2y + xy) / 2 - ((xx - p2x) / len2) * 11, width, height, 28) : null;
                  return (
                    <>
                      <line x1={p1x} y1={p1y} x2={xx} y2={xy} className={`${styles.guideLine} ${styles.guideJade}`} />
                      <line x1={p2x} y1={p2y} x2={xx} y2={xy} className={`${styles.guideLine} ${styles.guideMuted}`} />
                      {l1 ? (
                        <text x={l1[0]} y={l1[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelJade}`}>
                          c₂b₂
                        </text>
                      ) : null}
                      {l2 ? (
                        <text x={l2[0]} y={l2[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelMuted}`}>
                          c₁b₁
                        </text>
                      ) : null}
                    </>
                  );
                })()}
              </g>
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(b1[0])} y2={sy(b1[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(b2[0])} y2={sy(b2[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(x[0])} y2={sy(x[1])} tone="ink" width={3} />
              <text x={b1Pos[0]} y={b1Pos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>b₁</text>
              <text x={b2Pos[0]} y={b2Pos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>b₂</text>
              <text x={xLabelPos[0]} y={xLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelInk}`}>{r.xNumerators.every(n => n % 3 === 0) ? "x = " + fmtThirdVec(r.xNumerators) : "x"}</text>
              <DragHandle
                x={sx(x[0])}
                y={sy(x[1])}
                handle="x"
                label={tr(
                  `箭头 x 的手柄，当前 x = ${fmtThirdVec(r.xNumerators)}、她的坐标 c = ${fmtThirdVec(r.units)}。拖动或用方向键移动，Home 回到初始位置。`,
                  `Arrow x handle, currently x = ${fmtThirdVec(r.xNumerators)} and her coordinates c = ${fmtThirdVec(r.units)}. Drag or use the arrow keys; Home returns it to its starting point.`,
                )}
                dragging={dragHandle === "x"}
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
              {direction === "to-ours"
                ? mathReadout(tr(
                    `她给出 c = ${fmtThirdVec(r.units)}：按 c₁b₁ + c₂b₂ 重建出同一个箭头 x = ${fmtThirdVec(r.xNumerators)}。`,
                    `She gives c = ${fmtThirdVec(r.units)}: weighting her basis vectors rebuilds the same arrow x = ${fmtThirdVec(r.xNumerators)}.`,
                  ))
                : (
                    <>
                      {mathReadout(tr(
                        `由我们的 x = ${fmtThirdVec(r.xNumerators)} 乘 A⁻¹ 回到她的 c = ${fmtThirdVec(r.backUnits)}：与出发坐标相同。`,
                        `From our x = ${fmtThirdVec(r.xNumerators)}, A⁻¹ returns her c = ${fmtThirdVec(r.backUnits)}: the starting coordinates.`,
                      ))}
                      {r.roundTrip ? <b className={styles.ok}> ✓</b> : null}
                    </>
                  )}
            </p>
            <table className={styles.table} aria-label={tr("两种坐标的翻译读数", "Translation readout between the two coordinate systems")}>
              <tbody>
                <tr>
                  <th scope="row">{tr("基变换矩阵 A", "Change-of-basis matrix A")}</th>
                  <td className={styles.value}>
                    <Matrix2
                      m={JENNIFER_A}
                      label={tr(
                        `矩阵 A：第一行 ${fmtNumber(JENNIFER_A.a)}、${fmtNumber(JENNIFER_A.b)}，第二行 ${fmtNumber(JENNIFER_A.c)}、${fmtNumber(JENNIFER_A.d)}`,
                        `Matrix A: row 1 is ${fmtNumber(JENNIFER_A.a)}, ${fmtNumber(JENNIFER_A.b)}; row 2 is ${fmtNumber(JENNIFER_A.c)}, ${fmtNumber(JENNIFER_A.d)}`,
                      )}
                    />
                  </td>
                  <td className={styles.note}>{tr("列是她的基 b₁ = (2, 1)、b₂ = (−1, 1)", "Columns are her basis b₁ = (2, 1), b₂ = (−1, 1)")}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("她的坐标 c", "Her coordinates c")}</th>
                  <td className={styles.value}>{mathReadout(fmtThirdVec(r.units))}</td>
                  <td className={styles.note}>{mathReadout(`c = ${fmtThird(r.units[0])}·b₁ + ${fmtThird(r.units[1])}·b₂`)}</td>
                </tr>
                <tr data-active={activeRow === "forward" ? "true" : undefined}>
                  <th scope="row">{tr("正向 x = Ac", "Forward x = Ac")}</th>
                  <td className={styles.value}>{mathReadout(fmtThirdVec(r.xNumerators))}</td>
                  <td className={styles.note}>
                    {mathReadout(tr(
                      `2c₁ − c₂ = ${fmtThird(r.xNumerators[0])}，c₁ + c₂ = ${fmtThird(r.xNumerators[1])}`,
                      `2c₁ − c₂ = ${fmtThird(r.xNumerators[0])}, c₁ + c₂ = ${fmtThird(r.xNumerators[1])}`,
                    ))}
                  </td>
                </tr>
                <tr data-active={activeRow === "back" ? "true" : undefined}>
                  <th scope="row">{tr("反向 c = A⁻¹x", "Back c = A⁻¹x")}</th>
                  <td className={styles.value}>{mathReadout(fmtThirdVec(r.backUnits))}</td>
                  <td className={styles.note}>{mathReadout(tr("A⁻¹ = 1/3 · [[1, 1], [−1, 2]]；回到出发坐标", "A⁻¹ = 1/3 · [[1, 1], [−1, 2]]; returns the starting coordinates"))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </InteractiveFrame>
  );
}

// ---------- 复30: MIT 31 similar matrices ----------

function SimilarityBasis({ sceneId }: { sceneId: string }) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `${uid}-sim-clip`;
  const [state, setState] = useState<SimilarityState>(SIMILARITY_INITIAL);
  const stateRef = useRef(state);
  const [dragHandle, setDragHandle] = useState<"w1" | "w2" | null>(null);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, width] = useMeasuredWidth(340);
  const gesture = useRef<{
    pointerId: number;
    handle: "w1" | "w2";
    before: SimilarityState;
    rect: DOMRect;
    dirty: boolean;
  } | null>(null);

  const height = Math.round(Math.min(Math.max(width * 0.95, 280), 420));
  const R = SIMILARITY_RANGE;
  const pad = 28;
  const scale = Math.max(1, Math.min(width - pad * 2, height - pad * 2) / (2 * R));
  const ox = width / 2;
  const oy = height / 2;
  const sx = (x: number) => ox + x * scale;
  const sy = (y: number) => oy - y * scale;

  const commit = useCallback((updater: (prev: SimilarityState) => SimilarityState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  const summarize = useCallback((s: SimilarityState): Notice => {
    const out = similarityReadout(s);
    if (out.dependent) {
      return {
        zh: `det M = 0：w₁ = ${fmtVec(s.w1)}、w₂ = ${fmtVec(s.w2)} 共线，M 不可逆，不再构成基。`,
        en: `det M = 0: w₁ = ${fmtVec(s.w1)} and w₂ = ${fmtVec(s.w2)} are collinear, so M is singular and no longer a basis.`,
      };
    }
    return {
      zh: `w₁ = ${fmtVec(s.w1)}，w₂ = ${fmtVec(s.w2)}：B = M⁻¹AM = ${fmtMatrix(out.B!)}；对 v = ${fmtVec(s.v)}，两路都得到 ${fmtVec(out.route1New!)}。`,
      en: `w₁ = ${fmtVec(s.w1)}, w₂ = ${fmtVec(s.w2)}: B = M⁻¹AM = ${fmtMatrix(out.B!)}; for v = ${fmtVec(s.v)}, both routes give ${fmtVec(out.route1New!)}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => SIMILARITY_INITIAL);
    const baseNotice = summarize(SIMILARITY_INITIAL);
    setNotice({ zh: `已重置。${baseNotice.zh}`, en: `Reset. ${baseNotice.en}` });
  }, [commit, summarize]);
  useResetKey(rootRef, resetAll);

  const planeFrom = (rect: DOMRect, clientX: number, clientY: number): Vec2 => {
    const localX = ((clientX - rect.left) / rect.width) * width;
    const localY = ((clientY - rect.top) / rect.height) * height;
    return [(localX - ox) / scale, (oy - localY) / scale];
  };

  const beginDrag = (handle: "w1" | "w2") => (event: ReactPointerEvent<SVGGElement>) => {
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
      handle,
      before: stateRef.current,
      rect: svg.getBoundingClientRect(),
      dirty: false,
    };
    setDragHandle(handle);
  };

  const moveDrag = (handle: "w1" | "w2") => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId || g.handle !== handle) return;
    if (g.dirty) {
      const svg = svgRef.current;
      if (svg) g.rect = svg.getBoundingClientRect();
      g.dirty = false;
    }
    const p = planeFrom(g.rect, event.clientX, event.clientY);
    commit((prev) => {
      const current = prev[handle];
      const next = clampSimilarityVector(p, current);
      return vecEq(next, current) ? prev : { ...prev, [handle]: next };
    });
  };

  const finishDrag = (handle: "w1" | "w2", cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId || g.handle !== handle) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const p = planeFrom(g.rect, event.clientX, event.clientY);
      commit((prev) => {
        const current = prev[handle];
        const next = clampSimilarityVector(p, current);
        return vecEq(next, current) ? prev : { ...prev, [handle]: next };
      });
      setNotice(summarize(stateRef.current));
    } else {
      commit(() => g.before);
      setNotice({
        zh: "已取消拖动，新基回到按下前的位置。",
        en: "Drag cancelled; the new basis returns to its previous position.",
      });
    }
    gesture.current = null;
    setDragHandle(null);
    releaseCapture(event.currentTarget, event.pointerId);
  };

  const lostCapture = (handle: "w1" | "w2") => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId || g.handle !== handle) return;
    gesture.current = null;
    setDragHandle(null);
    commit(() => g.before);
    setNotice({
      zh: "拖动中断，新基回到按下前的位置。",
      en: "Drag interrupted; the new basis returns to its previous position.",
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
      setDragHandle(null);
      releaseCapture(svgRef.current?.querySelector<SVGGElement>(`[data-handle="${g.handle}"]`) ?? null, g.pointerId);
      setNotice({
        zh: "已取消拖动，新基回到按下前的位置。",
        en: "Drag cancelled; the new basis returns to its previous position.",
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

  const handleKey = (handle: "w1" | "w2") => (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") {
      event.preventDefault();
      commit((prev) => ({ ...prev, [handle]: SIMILARITY_INITIAL[handle] }));
      setNotice(summarize(stateRef.current));
      return;
    }
    const step = event.shiftKey ? SIMILARITY_SNAP * 2 : SIMILARITY_SNAP;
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
      const current = prev[handle];
      const next = clampSimilarityVector([current[0] + d[0], current[1] + d[1]], current);
      return vecEq(next, current) ? prev : { ...prev, [handle]: next };
    });
    setNotice(summarize(stateRef.current));
  };

  const setProbe = (index: 0 | 1, value: number) => {
    commit((prev) => {
      const nextV: Vec2 = index === 0 ? [value, prev.v[1]] : [prev.v[0], value];
      return { ...prev, v: clampSimilarityProbe(nextV) };
    });
  };

  const applyPreset = (preset: (typeof SIMILARITY_PRESETS)[number]) => {
    const next: SimilarityState = { ...stateRef.current, w1: preset.w1, w2: preset.w2 };
    commit(() => next);
    setNotice(summarize(next));
  };

  const r = similarityReadout(state);
  const half = R;
  const span = half * scale;
  const newGrid: ReactNode[] = [];
  if (!r.dependent) {
    const reach = R * 1.6;
    for (const n of [-1, 1]) {
      const base1: Vec2 = [state.w2[0] * n, state.w2[1] * n];
      const d1: Vec2 = state.w1;
      newGrid.push(
        <line
          key={`t${n}`}
          x1={sx(base1[0] - d1[0] * reach)}
          y1={sy(base1[1] - d1[1] * reach)}
          x2={sx(base1[0] + d1[0] * reach)}
          y2={sy(base1[1] + d1[1] * reach)}
          className={styles.newGrid}
        />,
      );
      const base2: Vec2 = [state.w1[0] * n, state.w1[1] * n];
      const d2: Vec2 = state.w2;
      newGrid.push(
        <line
          key={`s${n}`}
          x1={sx(base2[0] - d2[0] * reach)}
          y1={sy(base2[1] - d2[1] * reach)}
          x2={sx(base2[0] + d2[0] * reach)}
          y2={sy(base2[1] + d2[1] * reach)}
          className={styles.newGrid}
        />,
      );
    }
  }

  const labelFor = (tip: Vec2, offset = 16, padX = 26, padY = 16): [number, number] => {
    const len = Math.hypot(tip[0], tip[1]) || 1;
    return clampLabel(sx(tip[0]) + (tip[0] / len) * offset, sy(tip[1]) - (tip[1] / len) * offset, width, height, padX, padY);
  };
  const vLabelPos = clampLabel(sx(state.v[0]) + 4, sy(state.v[1]) + 17, width, height, 18, 16);

  const handleLabel = (handle: "w1" | "w2") => {
    const name = handle === "w1" ? "w₁" : "w₂";
    const v = state[handle];
    return tr(
      `${name} 手柄，当前 (${fmtNumber(v[0])}, ${fmtNumber(v[1])})。拖动或用方向键移动，Home 回到初始位置。`,
      `${name} handle, currently (${fmtNumber(v[0])}, ${fmtNumber(v[1])}). Drag or use the arrow keys; Home returns it to its starting point.`,
    );
  };

  const v1Pct = ((state.v[0] + SIMILARITY_V_LIMIT) / (2 * SIMILARITY_V_LIMIT)) * 100;
  const v2Pct = ((state.v[1] + SIMILARITY_V_LIMIT) / (2 * SIMILARITY_V_LIMIT)) * 100;
  const probeLabel = fmtVec(state.v);

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "换基后，同一个映射长什么样？", en: "What does the same map look like in a new basis?" }}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={base.btn} onClick={resetAll}>
          <UiText zh="重置" en="Reset" />
        </button>
      }
      toolbar={
        <div className={styles.toolbarWrap}>
          <div className={base.btnGroup} role="group" {...uiLabel("新基预设", "New basis presets")}>
            {SIMILARITY_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={base.btn}
                aria-pressed={isSimilarityPreset(state, preset)}
                onClick={() => applyPreset(preset)}
              >
                <UiText zh={preset.zh} en={preset.en} />
              </button>
            ))}
          </div>
          <div className={styles.sliderGroup}>
            <label className={base.sliderLabel}>
              <span>v₁</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${v1Pct}%` } as CSSProperties}
                min={-SIMILARITY_V_LIMIT}
                max={SIMILARITY_V_LIMIT}
                step={SIMILARITY_V_STEP}
                value={state.v[0]}
                aria-valuetext={`v₁ = ${fmtNumber(state.v[0])}`}
                onChange={(event) => setProbe(0, Number(event.target.value))}
                {...uiLabel("探测向量 v 的第一个坐标", "First coordinate of probe vector v")}
              />
              <span className={base.sliderVal}>{fmtNumber(state.v[0])}</span>
            </label>
            <label className={base.sliderLabel}>
              <span>v₂</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${v2Pct}%` } as CSSProperties}
                min={-SIMILARITY_V_LIMIT}
                max={SIMILARITY_V_LIMIT}
                step={SIMILARITY_V_STEP}
                value={state.v[1]}
                aria-valuetext={`v₂ = ${fmtNumber(state.v[1])}`}
                onChange={(event) => setProbe(1, Number(event.target.value))}
                {...uiLabel("探测向量 v 的第二个坐标", "Second coordinate of probe vector v")}
              />
              <span className={base.sliderVal}>{fmtNumber(state.v[1])}</span>
            </label>
          </div>
        </div>
      }
      readout={
        r.dependent
          ? `det M = 0 · ${tr("不再构成基", "not a basis")}`
          : `B = ${fmtMatrix(r.B!)} · ${tr("两路均为", "both routes")} ${fmtVec(r.route1New!)}`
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
                `坐标平面：固定映射 A，探测向量 v = ${fmtVec(state.v)} 与 A v = ${fmtVec(r.Av)}，新基向量 w₁ = ${fmtVec(state.w1)}、w₂ = ${fmtVec(state.w2)}。拖动端点或用方向键移动新基。`,
                `Coordinate plane: fixed map A, probe vector v = ${fmtVec(state.v)} and A v = ${fmtVec(r.Av)}, new basis vectors w₁ = ${fmtVec(state.w1)}, w₂ = ${fmtVec(state.w2)}. Drag a tip or use the arrow keys to move the basis.`,
              )}
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x={ox - span} y={oy - span} width={span * 2} height={span * 2} />
                </clipPath>
              </defs>
              <PlaneGrid width={width} height={height} ox={ox} oy={oy} scale={scale} half={half} />
              {newGrid.length > 0 ? (
                <g clipPath={`url(#${clipId})`} aria-hidden="true">
                  {newGrid}
                </g>
              ) : null}
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(state.w1[0])} y2={sy(state.w1[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(state.w2[0])} y2={sy(state.w2[1])} tone="amber" />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(state.v[0])} y2={sy(state.v[1])} tone="ink" width={2.5} />
              <Arrow x1={sx(0)} y1={sy(0)} x2={sx(r.Av[0])} y2={sy(r.Av[1])} tone="jade" width={2.5} />
              <text x={labelFor(state.w1, 17)[0]} y={labelFor(state.w1, 17)[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>w₁</text>
              <text x={labelFor(state.w2, 17)[0]} y={labelFor(state.w2, 17)[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelAmber}`}>w₂</text>
              <text x={vLabelPos[0]} y={vLabelPos[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelInk}`}>v</text>
              <text x={labelFor(r.Av, 17, 26)[0]} y={labelFor(r.Av, 17, 26)[1]} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelJade}`}>A v</text>
              {r.dependent ? (
                <text
                  x={clampLabel(width / 2, 18, width, height, 96, 14)[0]}
                  y={clampLabel(width / 2, 18, width, height, 96, 14)[1]}
                  textAnchor="middle"
                  className={`${styles.svgLabel} ${styles.svgLabelBrick}`}
                >
                  {tr("det M = 0 · 不再是基", "det M = 0 · not a basis")}
                </text>
              ) : null}
              <DragHandle
                x={sx(state.w1[0])}
                y={sy(state.w1[1])}
                handle="w1"
                label={handleLabel("w1")}
                dragging={dragHandle === "w1"}
                onPointerDown={beginDrag("w1")}
                onPointerMove={moveDrag("w1")}
                onPointerUp={finishDrag("w1", false)}
                onPointerCancel={finishDrag("w1", true)}
                onLostPointerCapture={lostCapture("w1")}
                onKeyDown={handleKey("w1")}
              />
              <DragHandle
                x={sx(state.w2[0])}
                y={sy(state.w2[1])}
                handle="w2"
                label={handleLabel("w2")}
                dragging={dragHandle === "w2"}
                onPointerDown={beginDrag("w2")}
                onPointerMove={moveDrag("w2")}
                onPointerUp={finishDrag("w2", false)}
                onPointerCancel={finishDrag("w2", true)}
                onLostPointerCapture={lostCapture("w2")}
                onKeyDown={handleKey("w2")}
              />
            </svg>
          </div>
          <div className={styles.panel}>
            <p className={styles.status}>
              {r.dependent ? (
                <span className={styles.warn}>
                  {tr(
                    "det M = 0：w₁ 与 w₂ 共线，M 不可逆，不再构成基；B = M⁻¹AM 无定义。",
                    "det M = 0: w₁ and w₂ are collinear, so M is not invertible and B = M⁻¹AM is undefined.",
                  )}
                </span>
              ) : (
                tr(
                  `固定映射 A，换基后 B = M⁻¹AM；对 v = ${probeLabel}，两条路径都得到 [Av]新 = ${fmtVec(r.route1New!)}。`,
                  `Keep the map A fixed; in the new basis B = M⁻¹AM. For v = ${probeLabel}, both routes give [Av]new = ${fmtVec(r.route1New!)}.`,
                )
              )}
            </p>
            <table className={styles.table} aria-label={tr("相似矩阵与两路核对读数", "Similar matrix and two-route check readout")}>
              <tbody>
                <tr>
                  <th scope="row">{tr("固定映射 A", "Fixed map A")}</th>
                  <td className={styles.value}>
                    <Matrix2
                      m={SIMILARITY_A}
                      label={tr(
                        `矩阵 A：第一行 ${fmtNumber(SIMILARITY_A.a)}、${fmtNumber(SIMILARITY_A.b)}，第二行 ${fmtNumber(SIMILARITY_A.c)}、${fmtNumber(SIMILARITY_A.d)}`,
                        `Matrix A: row 1 is ${fmtNumber(SIMILARITY_A.a)}, ${fmtNumber(SIMILARITY_A.b)}; row 2 is ${fmtNumber(SIMILARITY_A.c)}, ${fmtNumber(SIMILARITY_A.d)}`,
                      )}
                    />
                  </td>
                  <td className={styles.note}>{tr("旧基下的矩阵，不随换基改变", "Matrix in the old basis; unchanged by the new basis")}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("换基矩阵 M", "New basis matrix M")}</th>
                  <td className={styles.value}>
                    <Matrix2
                      m={r.M}
                      label={tr(
                        `矩阵 M：第一行 ${fmtNumber(r.M.a)}、${fmtNumber(r.M.b)}，第二行 ${fmtNumber(r.M.c)}、${fmtNumber(r.M.d)}`,
                        `Matrix M: row 1 is ${fmtNumber(r.M.a)}, ${fmtNumber(r.M.b)}; row 2 is ${fmtNumber(r.M.c)}, ${fmtNumber(r.M.d)}`,
                      )}
                    />
                  </td>
                  <td className={styles.note}>
                    {tr(
                      `列是新基 w₁ = ${fmtVec(state.w1)}、w₂ = ${fmtVec(state.w2)}`,
                      `Columns are w₁ = ${fmtVec(state.w1)}, w₂ = ${fmtVec(state.w2)}`,
                    )}
                  </td>
                </tr>
                <tr data-active={r.dependent ? undefined : "true"}>
                  <th scope="row">{tr("新矩阵 B = M⁻¹AM", "New matrix B = M⁻¹AM")}</th>
                  <td className={styles.value}>
                    {r.B ? (
                      <Matrix2
                        m={r.B}
                        label={tr(
                          `矩阵 B：第一行 ${fmtNumber(r.B.a, 3)}、${fmtNumber(r.B.b, 3)}，第二行 ${fmtNumber(r.B.c, 3)}、${fmtNumber(r.B.d, 3)}`,
                          `Matrix B: row 1 is ${fmtNumber(r.B.a, 3)}, ${fmtNumber(r.B.b, 3)}; row 2 is ${fmtNumber(r.B.c, 3)}, ${fmtNumber(r.B.d, 3)}`,
                        )}
                      />
                    ) : "—"}
                  </td>
                  <td className={styles.note}>
                    {r.dependent
                      ? tr("M 不可逆，B 不存在", "M is singular; B does not exist")
                      : tr("与 A 相似：同一映射在新基下的矩阵", "Similar to A: the same map in the new basis")}
                  </td>
                </tr>
                <tr>
                  <th scope="row">{tr("两路核对 v = " + probeLabel, "Two-route check v = " + probeLabel)}</th>
                  <td className={styles.value}>
                    {r.route1New && r.route2New ? (
                      tr(
                        `① B(M⁻¹v) = ${fmtVec(r.route1New, 3)}；② M⁻¹(Av) = ${fmtVec(r.route2New, 3)}`,
                        `① B(M⁻¹v) = ${fmtVec(r.route1New, 3)}; ② M⁻¹(Av) = ${fmtVec(r.route2New, 3)}`,
                      )
                    ) : "—"}
                  </td>
                  <td className={styles.note}>
                    {r.dependent
                      ? tr("M 不可逆，坐标变换不成立", "M is singular; the coordinate change fails")
                      : r.match
                        ? (
                            <>
                              {tr(
                                `M⁻¹v = ${fmtVec(r.vNew!)}, Av = ${fmtVec(r.Av)}；两路一致`,
                                `M⁻¹v = ${fmtVec(r.vNew!)}, Av = ${fmtVec(r.Av)}; both routes agree`,
                              )}
                              <b className={styles.ok}> ✓</b>
                            </>
                          )
                        : tr("两路结果不一致", "The routes disagree")}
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

export function BasisCoordinatesScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);
  const variant: BasisVariant = resolveBasisVariant(sceneContext) ?? "textbook";
  if (variant === "jennifer") return <JenniferBasis key={variant} sceneId={sceneId} />;
  if (variant === "similarity") return <SimilarityBasis key={variant} sceneId={sceneId} />;
  return <TextbookBasis key={variant} sceneId={sceneId} />;
}

export { BASIS_SCENE_ID };
