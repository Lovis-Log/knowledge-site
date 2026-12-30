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
  SIMILARITY_A,
  SIMILARITY_INITIAL,
  SIMILARITY_PRESETS,
  SIMILARITY_RANGE,
  SIMILARITY_SNAP,
  SIMILARITY_V_LIMIT,
  TEXTBOOK_B,
  TEXTBOOK_INITIAL,
  TEXTBOOK_PRESETS,
  TEXTBOOK_RANGE,
  TEXTBOOK_SNAP,
  clipLineSegment,
  det2,
  smoothVector,
  TEXTBOOK_HANDLE_LIMIT,
  SIMILARITY_HANDLE_LIMIT,
  fmtMatrix,
  fmtNumber,
  fmtSmartThird,
  fmtVec,
  isSimilarityPreset,
  isTextbookPreset,
  jenniferPointer,
  jenniferContinuousReadout,
  matRows,
  resolveBasisVariant,
  rotateVector,
  similarityReadout,
  textbookReadout,
  vecEq,
  vectorAngleDeg,
  type BasisVariant,
  type JenniferDirection,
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
  handled = false,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tone: DragTone;
  width?: number;
  head?: number;
  handled?: boolean;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1.5) return null;
  const ux = dx / len;
  const uy = dy / len;
  const inset = handled ? 6.4 : 0;
  if (len <= inset) return null;
  const tipX = x2 - ux * inset, tipY = y2 - uy * inset;
  const h = Math.min(head, (len - inset) * 0.45);
  const bx = tipX - ux * h;
  const by = tipY - uy * h;
  const px = -uy * h * 0.5;
  const py = ux * h * 0.5;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} className={`${styles.vecStroke} ${toneStroke(tone)}`} strokeWidth={width} />
      <polygon
        points={`${tipX.toFixed(1)},${tipY.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`}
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
  const oyLabel = clampLabel(ox + 12, yEnd + 14, width, height, 12, 12);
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

function BasisPlot({ id, width, height, scale, half, tips, names, guides, children }: {
  id: string;
  width: number;
  height: number;
  scale: number;
  half: number;
  tips: Vec2[];
  names: string[];
  guides: [Vec2, Vec2, string, string] | null;
  children: ReactNode;
}) {
  const ox = width / 2, oy = height / 2, span = half * scale;
  const left = ox - span, top = oy - span;
  const screen = ([x, y]: Vec2): Vec2 => [ox + scale * x, oy - scale * y];
  const grid: ReactNode[] = [];
  if (Math.abs(det2(tips[0], tips[1])) > 0.08) {
    for (const i of [0, 1]) {
      const [dx, dy] = tips[i], [ax, ay] = tips[1 - i];
      const reach = (2 * half + 6 * Math.hypot(ax, ay)) / Math.hypot(dx, dy);
      for (let k = -6; k <= 6; k++) {
        const [x, y] = screen([k * ax, k * ay]);
        const u = dx * reach * scale, v = dy * reach * scale;
        grid.push(<line key={i + ":" + k} x1={x - u} y1={y + v} x2={x + u} y2={y - v} />);
      }
    }
  }

  // Reserve the axis captions, tips and previously placed labels in screen pixels.
  const occupied = [...tips.map(screen), [ox - 12, oy + 12], [ox + span - 12, oy - 10], [ox + 14, top + 8]]
    .map(([x, y]) => ({ x, y, radius: 10 }));
  const captions: ReactNode[] = [];
  const place = (name: string, tone: string, [x, y]: Vec2, angle: number, radius: number) => {
    for (const distance of [radius + 12, radius + 23, radius + 34]) {
      for (const turn of [0, Math.PI, 0.78, -0.78, 2.36, -2.36, 1.57, -1.57]) {
        const px = x + distance * Math.cos(angle + turn);
        const py = y + distance * Math.sin(angle + turn);
        if (Math.abs(px - ox) > span - radius - 4 || Math.abs(py - oy) > span - 12) continue;
        if (occupied.some(box => Math.abs(box.x - px) < box.radius + radius && Math.abs(box.y - py) < 19)) continue;
        occupied.push({ x: px, y: py, radius });
        captions.push(<text key={name} x={px} y={py + 4} textAnchor="middle" className={styles.svgLabel + " " + tone}>{name}</text>);
        return;
      }
    }
  };
  tips.forEach((tip, i) => place(names[i], i < 2 ? styles.svgLabelAmber : i === 2 ? styles.svgLabelInk : styles.svgLabelJade,
    screen(tip), Math.atan2(-tip[1], tip[0]), 10));

  const lines = guides && ([0, 1] as const).map(i => {
    const segment = clipLineSegment(...screen(guides[i]), ...screen(tips[2]), left, top, ox + span, oy + span);
    if (!segment) return null;
    const [[x1, y1], [x2, y2]] = segment;
    if (Math.hypot(x2 - x1, y2 - y1) > 22) {
      place(guides[i === 0 ? 2 : 3], i ? styles.svgLabelMuted : styles.svgLabelJade,
        [(x1 + x2) / 2, (y1 + y2) / 2], Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, 17);
    }
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
      className={styles.guideLine + " " + (i ? styles.guideMuted : styles.guideJade)} />;
  });
  return (
    <>
      <defs><clipPath id={id}><rect x={left} y={top} width={span * 2} height={span * 2} rx={6} /></clipPath></defs>
      <g clipPath={`url(#${id})`} aria-hidden="true">
        <PlaneGrid width={width} height={height} ox={ox} oy={oy} scale={scale} half={half} />
        <g className={styles.newGrid}>{grid}</g>
        {lines}
        {children}
        {captions}
      </g>
    </>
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
      <circle className={styles.handleHalo} cx={x} cy={y} r={12} />
      <circle className={styles.handleCutout} cx={x} cy={y} r={6.4} />
      <circle className={styles.handleDot} cx={x} cy={y} r={dragging ? 5.1 : 4.4} />
      <circle className={styles.focusRing} cx={x} cy={y} r={10} />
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
  const [atEnd, setAtEnd] = useState({ b1: false, b2: false });
  const clipId = useId();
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
  const pad = 18;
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
    setAtEnd({ b1: false, b2: false });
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
      const next = smoothVector(p, current, TEXTBOOK_HANDLE_LIMIT, prev[handle === "b1" ? "b2" : "b1"]);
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
        const next = smoothVector(p, current, TEXTBOOK_HANDLE_LIMIT, prev[handle === "b1" ? "b2" : "b1"]);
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
      const next = smoothVector([current[0] + d[0], current[1] + d[1]], current, TEXTBOOK_HANDLE_LIMIT);
      return vecEq(next, current) ? prev : { ...prev, [handle]: next };
    });
    setNotice(summarize(stateRef.current));
  };

  const applyPreset = (preset: (typeof TEXTBOOK_PRESETS)[number]) => {
    setAtEnd({ b1: false, b2: false });
    commit(() => preset.state);
    setNotice(summarize(preset.state));
  };

  const rotateHandle = (handle: "b1" | "b2", deg: number) => {
    setAtEnd(prev => ({ ...prev, [handle]: deg === 360 }));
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
  const angle1 = Math.round(vectorAngleDeg(state.b1) * 2) / 2 || (atEnd.b1 ? 360 : 0);
  const angle2 = Math.round(vectorAngleDeg(state.b2) * 2) / 2 || (atEnd.b2 ? 360 : 0);
  const half = R;

  const handleLabel = (handle: "b1" | "b2") => {
    const name = handle === "b1" ? "α₁" : "α₂";
    const v = state[handle];
    return tr(
      `${name} 手柄，当前 (${fmtNumber(v[0])}, ${fmtNumber(v[1])})。拖动或用方向键移动，Home 回到初始位置。`,
      `${name} handle, currently (${fmtNumber(v[0])}, ${fmtNumber(v[1])}). Drag or use the arrow keys; Home returns it to its starting point.`,
    );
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
                style={{ "--pct": `${(angle1 / 360) * 100}%` } as CSSProperties}
                min={0}
                max={360}
                step={0.5}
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
                style={{ "--pct": `${(angle2 / 360) * 100}%` } as CSSProperties}
                min={0}
                max={360}
                step={0.5}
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
              <BasisPlot id={clipId} width={width} height={height} scale={scale} half={half}
                tips={[state.b1, state.b2, r.b]} names={["α₁", "α₂", "b"]}
                guides={decomposition && [decomposition.p1, decomposition.p2, "y₂α₂", "y₁α₁"]}>
                <Arrow handled x1={sx(0)} y1={sy(0)} x2={sx(state.b1[0])} y2={sy(state.b1[1])} tone="amber" />
                <Arrow handled x1={sx(0)} y1={sy(0)} x2={sx(state.b2[0])} y2={sy(state.b2[1])} tone="amber" />
                <Arrow x1={sx(0)} y1={sy(0)} x2={sx(r.b[0])} y2={sy(r.b[1])} tone="ink" width={3} />
              </BasisPlot>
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
          <div className={styles.formulaStrip}>
            <span>A = <Matrix2 m={r.matrix} label={fmtMatrix(r.matrix)} /></span>
            {r.dependent ? (
              <span className={styles.warn}>det A = 0 · {tr("共线，不构成基", "Collinear, no basis")}</span>
            ) : (
              <>
                <span>det A = {Math.abs(r.det) < 0.005 ? r.det.toExponential(2) : fmtNumber(r.det)}</span>
                <span>b = {fmtVec(r.b)}</span>
                <span className={styles.ok}>y = A⁻¹b = {fmtVec(r.coords!)}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </InteractiveFrame>
  );
}

// ---------- 复29: Jennifer's language ----------

const fromUnits = ([a, b]: Vec2): Vec2 => [a / 3, b / 3];
const initialC = fromUnits(JENNIFER_INITIAL_UNITS);
const smartVec = (v: Vec2) => `(${fmtSmartThird(v[0])}, ${fmtSmartThird(v[1])})`;

function JenniferBasis({ sceneId }: { sceneId: string }) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const [c, setC] = useState<Vec2>(initialC);
  const cRef = useRef(c);
  const [direction, setDirection] = useState<JenniferDirection>(JENNIFER_INITIAL_DIRECTION);
  const [dragHandle, setDragHandle] = useState<"x" | null>(null);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const clipId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [wrapRef, width] = useMeasuredWidth(340);
  const gesture = useRef<{
    pointerId: number;
    before: Vec2;
    rect: DOMRect;
    dirty: boolean;
  } | null>(null);

  const height = Math.round(Math.min(Math.max(width * 0.95, 290), 420));
  const R = JENNIFER_RANGE;
  const pad = 18;
  const scale = Math.max(1, Math.min(width - pad * 2, height - pad * 2) / (2 * R));
  const ox = width / 2;
  const oy = height / 2;
  const sx = (x: number) => ox + x * scale;
  const sy = (y: number) => oy - y * scale;

  const commit = useCallback((updater: (prev: Vec2) => Vec2) => {
    const next = updater(cRef.current);
    cRef.current = next;
    setC(next);
  }, []);

  const summarize = useCallback((u: Vec2): Notice => {
    const out = jenniferContinuousReadout(u);
    return {
      zh: `她的坐标 c = ${smartVec(out.c)}，我们的坐标 x = ${smartVec(out.x)}；反向 A⁻¹x 回到 c = ${smartVec(out.back)}。`,
      en: `Her coordinates c = ${smartVec(out.c)}, our coordinates x = ${smartVec(out.x)}; going back with A⁻¹x returns c = ${smartVec(out.back)}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => initialC);
    setDirection(JENNIFER_INITIAL_DIRECTION);
    const baseNotice = summarize(initialC);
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
      before: cRef.current,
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
    const next = jenniferPointer(p, event.shiftKey);
    if (!vecEq(next, cRef.current)) commit(() => next);
  };

  const finishDrag = (cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const next = jenniferPointer(planeFrom(g.rect, event.clientX, event.clientY), event.shiftKey);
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

  const r = jenniferContinuousReadout(c);
  const handleKey = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Home") {
      event.preventDefault();
      commit(() => initialC);
      setNotice(summarize(initialC));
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
    const next = jenniferPointer([r.x[0] + d[0], r.x[1] + d[1]], event.shiftKey);
    commit(() => next);
    setNotice(summarize(next));
  };

  const setSlider = (index: 0 | 1, value: number) => {
    commit((prev) => (index === 0 ? [value, prev[1]] : [prev[0], value]));
  };

  const applyPreset = (preset: (typeof JENNIFER_PRESETS)[number]) => {
    commit(() => fromUnits(preset.units));
    setNotice(summarize(fromUnits(preset.units)));
  };

  const pickDirection = (next: JenniferDirection) => {
    setDirection(next);
    if (next === "to-ours") {
      setNotice({
        zh: `正向：A 把她的坐标 c = ${smartVec(r.c)} 译成我们的 x = ${smartVec(r.x)}。`,
        en: `Forward: A translates her coordinates c = ${smartVec(r.c)} into our x = ${smartVec(r.x)}.`,
      });
    } else {
      setNotice({
        zh: `反向：A⁻¹ 把我们的 x = ${smartVec(r.x)} 译回她的 c = ${smartVec(r.back)}，回到出发坐标。`,
        en: `Back: A⁻¹ translates our x = ${smartVec(r.x)} back to her c = ${smartVec(r.back)}, the starting coordinates.`,
      });
    }
  };

  const b1 = JENNIFER_BASIS[0];
  const b2 = JENNIFER_BASIS[1];
  const [c1, c2] = c;
  const p1: Vec2 = [b1[0] * c1, b1[1] * c1];
  const p2: Vec2 = [b2[0] * c2, b2[1] * c2];
  const x = r.x;
  const half = R;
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
                aria-pressed={vecEq(c, fromUnits(preset.units))}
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
                style={{ "--pct": `${((c[0] + 2) / 4) * 100}%` } as CSSProperties}
                min={-2}
                max={2}
                step={0.02}
                value={c[0]}
                aria-valuetext={`c₁ = ${fmtSmartThird(c[0])}`}
                onChange={(event) => setSlider(0, Number(event.target.value))}
                {...uiLabel("她的坐标 c₁", "Her coordinate c₁")}
              />
              <span className={base.sliderVal}>{mathReadout(fmtSmartThird(c[0]))}</span>
            </label>
            <label className={base.sliderLabel}>
              <span>c₂</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${((c[1] + 2) / 4) * 100}%` } as CSSProperties}
                min={-2}
                max={2}
                step={0.02}
                value={c[1]}
                aria-valuetext={`c₂ = ${fmtSmartThird(c[1])}`}
                onChange={(event) => setSlider(1, Number(event.target.value))}
                {...uiLabel("她的坐标 c₂", "Her coordinate c₂")}
              />
              <span className={base.sliderVal}>{mathReadout(fmtSmartThird(c[1]))}</span>
            </label>
          </div>
        </div>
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
                `平面上的箭头 x = ${smartVec(r.x)}，由她的坐标 c = ${smartVec(r.c)} 沿基向量 b₁ = ${fmtVec(b1)}、b₂ = ${fmtVec(b2)} 重建。拖动端点或用方向键移动。`,
                `Arrow x = ${smartVec(r.x)} in the plane, rebuilt from her coordinates c = ${smartVec(r.c)} along b₁ = ${fmtVec(b1)}, b₂ = ${fmtVec(b2)}. Drag the tip or use the arrow keys.`,
              )}
            >
              <BasisPlot id={clipId} width={width} height={height} scale={scale} half={half}
                tips={[b1, b2, x]} names={["b₁", "b₂", "x"]}
                guides={[p1, p2, "c₂b₂", "c₁b₁"]}>
                <Arrow x1={sx(0)} y1={sy(0)} x2={sx(b1[0])} y2={sy(b1[1])} tone="amber" />
                <Arrow x1={sx(0)} y1={sy(0)} x2={sx(b2[0])} y2={sy(b2[1])} tone="amber" />
                <Arrow handled x1={sx(0)} y1={sy(0)} x2={sx(x[0])} y2={sy(x[1])} tone="ink" width={3} />
              </BasisPlot>
              <DragHandle
                x={sx(x[0])}
                y={sy(x[1])}
                handle="x"
                label={tr(
                  `箭头 x 的手柄，当前 x = ${smartVec(r.x)}、她的坐标 c = ${smartVec(r.c)}。拖动或用方向键移动，Home 回到初始位置。`,
                  `Arrow x handle, currently x = ${smartVec(r.x)} and her coordinates c = ${smartVec(r.c)}. Drag or use the arrow keys; Home returns it to its starting point.`,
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
          <div className={styles.formulaStrip}>
            <span>A = <Matrix2 m={JENNIFER_A} label={fmtMatrix(JENNIFER_A)} /></span>
            <span>{mathReadout("c = " + smartVec(c))}</span>
            <span className={styles.direction}>{direction === "to-ours" ? "×A →" : "← ×A⁻¹"}</span>
            <span>{mathReadout("x = " + smartVec(x))}</span>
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
  const [state, setState] = useState<SimilarityState>(SIMILARITY_INITIAL);
  const stateRef = useRef(state);
  const [dragHandle, setDragHandle] = useState<"w1" | "w2" | null>(null);
  const [notice, setNotice] = useState<Notice>({ zh: "", en: "" });
  const rootRef = useRef<HTMLDivElement>(null);
  const clipId = useId();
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
  const pad = 18;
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
      const next = smoothVector(p, current, SIMILARITY_HANDLE_LIMIT, prev[handle === "w1" ? "w2" : "w1"]);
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
        const next = smoothVector(p, current, SIMILARITY_HANDLE_LIMIT, prev[handle === "w1" ? "w2" : "w1"]);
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
      const next = smoothVector([current[0] + d[0], current[1] + d[1]], current, SIMILARITY_HANDLE_LIMIT);
      return vecEq(next, current) ? prev : { ...prev, [handle]: next };
    });
    setNotice(summarize(stateRef.current));
  };

  const setProbe = (index: 0 | 1, value: number) => {
    commit((prev) => {
      const nextV: Vec2 = index === 0 ? [value, prev.v[1]] : [prev.v[0], value];
      return { ...prev, v: nextV };
    });
  };

  const applyPreset = (preset: (typeof SIMILARITY_PRESETS)[number]) => {
    const next: SimilarityState = { ...stateRef.current, w1: preset.w1, w2: preset.w2 };
    commit(() => next);
    setNotice(summarize(next));
  };

  const r = similarityReadout(state);
  const half = R;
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
                step={0.02}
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
                step={0.02}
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
              <BasisPlot id={clipId} width={width} height={height} scale={scale} half={half}
                tips={[state.w1, state.w2, state.v, r.Av]} names={["w₁", "w₂", "v", "Av"]}
                guides={null}>
                <Arrow handled x1={sx(0)} y1={sy(0)} x2={sx(state.w1[0])} y2={sy(state.w1[1])} tone="amber" />
                <Arrow handled x1={sx(0)} y1={sy(0)} x2={sx(state.w2[0])} y2={sy(state.w2[1])} tone="amber" />
                <Arrow x1={sx(0)} y1={sy(0)} x2={sx(state.v[0])} y2={sy(state.v[1])} tone="ink" width={2.5} />
                <Arrow x1={sx(0)} y1={sy(0)} x2={sx(r.Av[0])} y2={sy(r.Av[1])} tone="jade" width={2.5} />
              </BasisPlot>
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
          <div className={styles.formulaStrip}>
            <span>A = <Matrix2 m={SIMILARITY_A} label={fmtMatrix(SIMILARITY_A)} /></span>
            <span>M = <Matrix2 m={r.M} label={fmtMatrix(r.M)} /></span>
            {r.B && r.route1New ? (
              <>
                <span>B = M⁻¹AM = <Matrix2 m={r.B} label={fmtMatrix(r.B)} /></span>
                <span className={styles.ok}>B(M⁻¹v) = M⁻¹(Av) = {fmtVec(r.route1New)} {r.match && "✓"}</span>
              </>
            ) : (
              <span className={styles.warn}>det M = 0 · {tr("共线，不构成基", "Collinear, no basis")}</span>
            )}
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
