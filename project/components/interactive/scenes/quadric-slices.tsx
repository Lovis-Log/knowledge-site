"use client";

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
import { fmtNumber } from "./basis-coordinates-model";
import {
  QUADRIC_INITIAL_Z,
  QUADRIC_PRESETS,
  QUADRIC_SCENE_ID,
  QUADRIC_Z_MAX,
  QUADRIC_Z_MIN,
  QUADRIC_Z_STEP,
  clampQuadricZ,
  quadricCompare,
  quadricHoopRadius,
  quadricSection,
  type QuadricSection,
  type QuadricSurface,
} from "./quadric-slices-model";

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

function releaseCapture(el: Element | null, pointerId: number) {
  if (!el) return;
  try {
    if (el.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId);
  } catch {
    /* pointer capture already lost */
  }
}

function radiusText(section: QuadricSection): string {
  if (section.kind !== "ellipse") return "";
  const r = section.rx;
  const rounded = Math.round(r);
  if (Math.abs(r - rounded) < 1e-9) return `r = ${rounded}`;
  return `r = √${fmtNumber(r * r, 2)} ≈ ${r.toFixed(2)}`;
}

const SURFACE_KINDS: readonly QuadricSurface[] = ["one-sheet", "two-sheet"];

function surfaceTitle(surface: QuadricSurface, lang: "zh" | "en"): string {
  if (lang === "en") {
    return surface === "one-sheet" ? "One sheet: x²+y²−z²=1" : "Two sheets: x²+y²−z²=−1";
  }
  return surface === "one-sheet" ? "单叶：x² + y² − z² = 1" : "双叶：x² + y² − z² = −1";
}

export function QuadricSlicesScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const tr = (zh: string, en: string) => (lang === "en" ? en : zh);
  const [z, setZ] = useState(QUADRIC_INITIAL_Z);
  const zRef = useRef(z);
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

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  // Layout: panels stack on narrow widths and sit side by side when there is room;
  // a slim vertical z₀ track always lives at the right edge of the SVG.
  const TRACK_W = 40;
  const usable = Math.max(160, width - TRACK_W);
  const sideBySide = usable >= 400;
  const panelGap = 10;
  const panelW = sideBySide ? (usable - panelGap) / 2 : usable;
  const panelH = Math.round(Math.min(Math.max(panelW * 1.04, 220), 320));
  const height = sideBySide ? panelH : panelH * 2 + panelGap;
  const trackX = width - 26;
  const trackTop = 30;
  const trackBottom = height - 16;
  const yForZ = (value: number) => trackTop + ((QUADRIC_Z_MAX - value) / (QUADRIC_Z_MAX - QUADRIC_Z_MIN)) * (trackBottom - trackTop);

  const commit = useCallback((updater: (prev: number) => number) => {
    const next = clampQuadricZ(updater(zRef.current));
    zRef.current = next;
    setZ(next);
  }, []);

  const describe = useCallback((value: number): Notice => {
    const row = quadricCompare(value);
    const zText = fmtNumber(row.z, 1);
    const one = row.one.kind === "ellipse" ? radiusText(row.one) : "";
    let twoZh: string;
    let twoEn: string;
    if (row.two.kind === "empty") {
      twoZh = `在 |z₀| < 1 内无实截线，是空截面`;
      twoEn = `no real section for |z₀| < 1; the section is empty`;
    } else if (row.two.kind === "point") {
      twoZh = `只交于一点 (0, 0, ${fmtNumber(row.two.z)})，是退化点`;
      twoEn = `meets the plane only at the degenerate point (0, 0, ${fmtNumber(row.two.z)})`;
    } else {
      twoZh = `截得椭圆（${radiusText(row.two)}）`;
      twoEn = `gives an ellipse (${radiusText(row.two)})`;
    }
    return {
      zh: `z₀ = ${zText}：单叶截得椭圆（${one}）；双叶${twoZh}。`,
      en: `z₀ = ${zText}: the one-sheet surface gives an ellipse (${one}); the two-sheet surface ${twoEn}.`,
    };
  }, []);

  const resetAll = useCallback(() => {
    commit(() => QUADRIC_INITIAL_Z);
    const baseNotice = describe(QUADRIC_INITIAL_Z);
    setNotice({ zh: `已重置。${baseNotice.zh}`, en: `Reset. ${baseNotice.en}` });
  }, [commit, describe]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "r" && event.key !== "R") return;
      const figure = rootRef.current?.closest("figure");
      const active = document.activeElement as HTMLElement | null;
      if (!figure || !active || !figure.contains(active)) return;
      if (active instanceof HTMLInputElement && !["range", "checkbox", "radio", "button"].includes(active.type)) return;
      if (active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement || active.isContentEditable) return;
      event.preventDefault();
      resetAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resetAll]);

  const zFromPointer = (rect: DOMRect, clientY: number): number => {
    const localY = ((clientY - rect.top) / rect.height) * height;
    const ratio = (localY - trackTop) / (trackBottom - trackTop);
    return clampQuadricZ(QUADRIC_Z_MAX - ratio * (QUADRIC_Z_MAX - QUADRIC_Z_MIN));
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
      before: zRef.current,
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
    const next = zFromPointer(g.rect, event.clientY);
    if (next !== zRef.current) commit(() => next);
  };

  const finishDrag = (cancelled: boolean) => (event: ReactPointerEvent<SVGGElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== event.pointerId) return;
    if (!cancelled) {
      if (g.dirty) {
        const svg = svgRef.current;
        if (svg) g.rect = svg.getBoundingClientRect();
      }
      const next = zFromPointer(g.rect, event.clientY);
      commit(() => next);
      setNotice(describe(next));
    } else {
      commit(() => g.before);
      setNotice({
        zh: "已取消拖动，截平面回到按下前的高度。",
        en: "Drag cancelled; the cutting plane returns to its previous height.",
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
      zh: "拖动中断，截平面回到按下前的高度。",
      en: "Drag interrupted; the cutting plane returns to its previous height.",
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
      releaseCapture(svgRef.current?.querySelector<SVGGElement>('[data-handle="z-track"]') ?? null, g.pointerId);
      setNotice({
        zh: "已取消拖动，截平面回到按下前的高度。",
        en: "Drag cancelled; the cutting plane returns to its previous height.",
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
    let next: number | null = null;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") next = clampQuadricZ(zRef.current + QUADRIC_Z_STEP);
    else if (event.key === "ArrowDown" || event.key === "ArrowLeft") next = clampQuadricZ(zRef.current - QUADRIC_Z_STEP);
    else if (event.key === "PageUp") next = clampQuadricZ(zRef.current + 0.5);
    else if (event.key === "PageDown") next = clampQuadricZ(zRef.current - 0.5);
    else if (event.key === "Home") next = QUADRIC_Z_MIN;
    else if (event.key === "End") next = QUADRIC_Z_MAX;
    if (next === null) return;
    event.preventDefault();
    commit(() => next!);
    setNotice(describe(next));
  };

  const applyPreset = (preset: (typeof QUADRIC_PRESETS)[number]) => {
    commit(() => preset.z);
    setNotice(describe(preset.z));
  };

  const setSliderZ = (value: number) => {
    commit(() => value);
  };

  const row = quadricCompare(z);
  const zText = fmtNumber(row.z, 1);
  const absZ = Math.abs(row.z);
  const trackHandleY = yForZ(z);

  // Geometry per panel.
  const panelInfo = SURFACE_KINDS.map((surface, index) => {
    const panelX = sideBySide ? index * (panelW + panelGap) : 0;
    const panelY = sideBySide ? 0 : index * (panelH + panelGap);
    const padTop = 28;
    const padBottom = 8;
    const available = panelH - padTop - padBottom;
    const s = Math.max(6, Math.min((panelW - 8) / 8.2, available / 7.2));
    const cx = panelX + panelW / 2;
    const cy = panelY + padTop + available / 2;
    const project = (x: number, y: number, zz: number): [number, number] => [
      cx + s * 0.88 * (x - y),
      cy - s * zz + s * 0.34 * (x + y),
    ];
    return { surface, panelX, panelY, s, cx, cy, project };
  });

  const ellipsePath = (
    project: (x: number, y: number, zz: number) => [number, number],
    rx: number,
    ry: number,
    zz: number,
  ): string => {
    const points: string[] = [];
    const N = 56;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const [px, py] = project(rx * Math.cos(t), ry * Math.sin(t), zz);
      points.push(`${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return `${points.join(" ")} Z`;
  };

  const hoopLevels = (surface: QuadricSurface): number[] => {
    if (surface === "one-sheet") return [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
    return [1, 1.25, 1.5, 1.75, 2, -1, -1.25, -1.5, -1.75, -2];
  };

  const branches = (surface: QuadricSurface): [number, number][] =>
    surface === "one-sheet"
      ? [[-2, 2]]
      : [
          [1, 2],
          [-2, -1],
        ];

  const renderSurface = (surface: QuadricSurface, project: (x: number, y: number, zz: number) => [number, number]) => {
    const fills: ReactNode[] = [];
    const silhouettes: ReactNode[] = [];
    const hoops: ReactNode[] = [];
    for (const [zStart, zEnd] of branches(surface)) {
      const steps = 36;
      const left: [number, number][] = [];
      const right: [number, number][] = [];
      for (let i = 0; i <= steps; i++) {
        const zz = zStart + ((zEnd - zStart) * i) / steps;
        const r = quadricHoopRadius(surface, Math.abs(zz) < 1e-12 ? 0 : zz) ?? 0;
        left.push(project(-r / Math.SQRT2, r / Math.SQRT2, zz));
        right.push(project(r / Math.SQRT2, -r / Math.SQRT2, zz));
      }
      const pathOf = (pts: [number, number][]) =>
        pts.map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
      silhouettes.push(
        <path key={`silL${zStart}`} d={pathOf(left)} className={styles.surfaceSilhouette} />,
        <path key={`silR${zStart}`} d={pathOf(right)} className={styles.surfaceSilhouette} />,
      );
      // Body outline: left silhouette up, top rim arc, right silhouette down, bottom rim arc.
      const rTop = quadricHoopRadius(surface, zEnd) ?? 0;
      const rBottom = quadricHoopRadius(surface, zStart) ?? 0;
      const arc = (r: number, zz: number, fromDeg: number, toDeg: number, segs = 18): string => {
        const pts: string[] = [];
        for (let i = 0; i <= segs; i++) {
          const t = ((fromDeg + ((toDeg - fromDeg) * i) / segs) * Math.PI) / 180;
          const [px, py] = project(r * Math.cos(t), r * Math.sin(t), zz);
          pts.push(`L${px.toFixed(1)} ${py.toFixed(1)}`);
        }
        return pts.join(" ");
      };
      const topArc = rTop > 1e-9 ? arc(rTop, zEnd, 135, 315) : "";
      const bottomArc = rBottom > 1e-9 ? arc(rBottom, zStart, -45, 135) : "";
      const body = `${pathOf(left)} ${topArc} ${pathOf([...right].reverse())} ${bottomArc} Z`;
      fills.push(<path key={`body${zStart}`} d={body} className={styles.surfaceBody} />);
    }
    for (const zz of hoopLevels(surface)) {
      const r = quadricHoopRadius(surface, zz);
      if (r === null || r < 1e-9) continue;
      hoops.push(<path key={`hoop${zz}`} d={ellipsePath(project, r, r, zz)} className={styles.surfaceHoop} />);
    }
    return (
      <>
        {fills}
        {hoops}
        {silhouettes}
      </>
    );
  };

  const planeCorners = (project: (x: number, y: number, zz: number) => [number, number]) => {
    const L = 2.3;
    return [
      project(-L, -L, z),
      project(L, -L, z),
      project(L, L, z),
      project(-L, L, z),
    ]
      .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
      .join(" ");
  };

  const one = row.one;
  const two = row.two;
  const oneValue = one.kind === "ellipse" ? tr(`椭圆，${radiusText(one)}`, `Ellipse, ${radiusText(one)}`) : "—";
  const twoValue =
    two.kind === "ellipse"
      ? tr(`椭圆，${radiusText(two)}`, `Ellipse, ${radiusText(two)}`)
      : two.kind === "point"
        ? tr(`退化点 (0, 0, ${fmtNumber(two.z)})`, `Degenerate point (0, 0, ${fmtNumber(two.z)})`)
        : tr("空截面", "Empty section");
  const twoNote =
    two.kind === "empty"
      ? tr(`|z₀| = ${fmtNumber(absZ, 1)} < 1：无实截线`, `|z₀| = ${fmtNumber(absZ, 1)} < 1: no real curve`)
      : two.kind === "point"
        ? tr(`|z₀| = 1：截面缩为一点 (0, 0, ${fmtNumber(two.z)})`, `|z₀| = 1: the section collapses to the point (0, 0, ${fmtNumber(two.z)})`)
        : tr(`x² + y² = z₀² − 1 = ${fmtNumber(z * z - 1, 2)}，|z₀| > 1`, `x² + y² = z₀² − 1 = ${fmtNumber(z * z - 1, 2)}, |z₀| > 1`);
  const oneNote = tr(
    `x² + y² = 1 + z₀² = ${fmtNumber(1 + z * z, 2)}；z₀ = 0 时腰最细`,
    `x² + y² = 1 + z₀² = ${fmtNumber(1 + z * z, 2)}; narrowest at z₀ = 0`,
  );
  const status =
    two.kind === "empty"
      ? tr(
          `z₀ = ${zText}：单叶截得椭圆（${radiusText(one)}）；双叶在 |z₀| < 1 内无实截线，是空截面。`,
          `z₀ = ${zText}: the one-sheet surface gives an ellipse (${radiusText(one)}); the two-sheet surface has no real curve for |z₀| < 1 — an empty section.`,
        )
      : two.kind === "point"
        ? tr(
            `z₀ = ${zText}：单叶截得椭圆（${radiusText(one)}）；双叶只交于一点 (0, 0, ${fmtNumber(two.z)})，是退化点。`,
            `z₀ = ${zText}: the one-sheet surface gives an ellipse (${radiusText(one)}); the two-sheet surface meets the plane only at the degenerate point (0, 0, ${fmtNumber(two.z)}).`,
          )
        : tr(
            `z₀ = ${zText}：单叶截得椭圆（${radiusText(one)}）；双叶也截得椭圆（${radiusText(two)}）。`,
            `z₀ = ${zText}: the one-sheet surface gives an ellipse (${radiusText(one)}); the two-sheet surface also gives an ellipse (${radiusText(two)}).`,
          );
  const twoShort =
    two.kind === "empty"
      ? tr("空截面", "empty")
      : two.kind === "point"
        ? tr("退化点", "point")
        : radiusText(two);
  const footerReadout = `z₀ = ${zText} · ${tr("单叶", "one sheet")} ${radiusText(one)} · ${tr("双叶", "two sheets")} ${twoShort}`;
  const sliderPct = ((z - QUADRIC_Z_MIN) / (QUADRIC_Z_MAX - QUADRIC_Z_MIN)) * 100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "截平面上下移动，双曲面的截线怎样变？", en: "How do hyperboloid sections change as the plane moves?" }}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={base.btn} onClick={resetAll}>
          <UiText zh="重置" en="Reset" />
        </button>
      }
      toolbar={
        <div className={styles.toolbarWrap}>
          <div className={base.btnGroup} role="group" {...uiLabel("截平面高度预设", "Cutting-plane height presets")}>
            {QUADRIC_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={base.btn}
                aria-pressed={Math.abs(z - preset.z) < 1e-9}
                onClick={() => applyPreset(preset)}
              >
                <UiText zh={preset.zh} en={preset.en} />
              </button>
            ))}
          </div>
          <div className={styles.sliderGroup}>
            <label className={base.sliderLabel}>
              <span>z₀</span>
              <input
                type="range"
                className={base.slider}
                style={{ "--pct": `${sliderPct}%` } as CSSProperties}
                min={QUADRIC_Z_MIN}
                max={QUADRIC_Z_MAX}
                step={QUADRIC_Z_STEP}
                value={z}
                aria-valuetext={`z₀ = ${zText}`}
                onChange={(event) => setSliderZ(Number(event.target.value))}
                {...uiLabel("移动截平面高度 z₀", "Move the cutting plane height z₀")}
              />
              <span className={base.sliderVal}>{zText}</span>
            </label>
          </div>
        </div>
      }
      readout={footerReadout}
      announcement={lang === "en" ? notice.en : notice.zh}
    >
      <div className={styles.stage} ref={rootRef}>
        <div className={styles.layoutSingle}>
          <div className={styles.plot} ref={wrapRef}>
            <svg
              ref={svgRef}
              className={styles.svg}
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label={tr(
                `两个三维示意面板：平面 z = ${zText} 截单叶双曲面 x² + y² − z² = 1 与双叶双曲面 x² + y² − z² = −1。旁边的竖直轨道可拖动截平面高度。`,
                `Two 3D sketch panels: the plane z = ${zText} cuts the one-sheet hyperboloid x² + y² − z² = 1 and the two-sheet hyperboloid x² + y² − z² = −1. Drag the vertical track beside them to move the plane.`,
              )}
            >
              {panelInfo.map(({ surface, panelX, panelY, s, cx, cy, project }) => {
                const section = quadricSection(surface, z);
                const title = surfaceTitle(surface, lang);
                let sectionNode: ReactNode = null;
                if (section.kind === "ellipse") {
                  sectionNode = (
                    <path
                      d={ellipsePath(project, section.rx, section.ry, z)}
                      className={styles.sectionCurve}
                    />
                  );
                } else if (section.kind === "point") {
                  const [ptX, ptY] = project(0, 0, section.z);
                  const labelX = Math.min(panelX + panelW - 70, Math.max(panelX + 70, cx));
                  const labelY = Math.min(panelY + panelH - 12, Math.max(panelY + 38, ptY - 14));
                  sectionNode = (
                    <>
                      <circle cx={ptX} cy={ptY} r={5.5} className={styles.sectionPoint} />
                      <text x={labelX} y={labelY} textAnchor="middle" className={styles.sectionEmptyLabel}>
                        {tr(`退化点 (0, 0, ${fmtNumber(section.z)})`, `Point (0, 0, ${fmtNumber(section.z)})`)}
                      </text>
                    </>
                  );
                } else {
                  const [midX, midY] = project(0, 0, z);
                  const labelX = Math.min(panelX + panelW - 66, Math.max(panelX + 66, midX));
                  const labelY = Math.min(panelY + panelH - 12, Math.max(panelY + 40, midY));
                  sectionNode = (
                    <text x={labelX} y={labelY} textAnchor="middle" className={styles.sectionEmptyLabel}>
                      {tr("空截面：|z₀| < 1", "Empty: |z₀| < 1")}
                    </text>
                  );
                }
                return (
                  <g key={surface}>
                    <rect x={panelX + 0.5} y={panelY + 0.5} width={panelW - 1} height={panelH - 1} rx={9} className={styles.panelBox} />
                    <text x={cx} y={panelY + 18} textAnchor="middle" className={styles.panelLabel}>
                      {title}
                    </text>
                    <g aria-hidden="true">
                      {renderSurface(surface, project)}
                      <polygon points={planeCorners(project)} className={styles.cutPlane} />
                      <line
                        x1={cx}
                        y1={cy - 2 * s}
                        x2={cx}
                        y2={cy + 2 * s}
                        className={`${styles.guideLine} ${styles.guideMuted}`}
                      />
                      <text x={cx + 8} y={cy - 2 * s - 6} textAnchor="start" className={styles.axisLabel}>
                        z
                      </text>
                    </g>
                    {sectionNode}
                  </g>
                );
              })}

              {/* Shared vertical z₀ track */}
              <g>
                <line x1={trackX} y1={trackTop} x2={trackX} y2={trackBottom} className={styles.axisLine} />
                {[2, 1, 0, -1, -2].map((tick) => {
                  const ty = yForZ(tick);
                  return (
                    <g key={tick} aria-hidden="true">
                      <line x1={trackX - 5} y1={ty} x2={trackX + 5} y2={ty} className={styles.axisLine} />
                      <text x={trackX - 9} y={ty + 4} textAnchor="end" className={styles.axisLabel}>
                        {tick < 0 ? `−${Math.abs(tick)}` : String(tick)}
                      </text>
                    </g>
                  );
                })}
                <text x={trackX} y={16} textAnchor="middle" className={`${styles.svgLabel} ${styles.svgLabelMuted}`}>
                  z₀
                </text>
                <g
                  className={`${styles.dragHandle} ${dragHandle ? styles.dragging : ""}`}
                  data-handle="z-track"
                  tabIndex={0}
                  role="slider"
                  aria-orientation="vertical"
                  aria-valuemin={QUADRIC_Z_MIN}
                  aria-valuemax={QUADRIC_Z_MAX}
                  aria-valuenow={z}
                  aria-valuetext={`z₀ = ${zText}`}
                  aria-label={tr("截平面高度 z₀", "Cutting-plane height z₀")}
                  onPointerDown={beginDrag}
                  onPointerMove={moveDrag}
                  onPointerUp={finishDrag(false)}
                  onPointerCancel={finishDrag(true)}
                  onLostPointerCapture={lostCapture}
                  onKeyDown={handleKey}
                >
                  <circle className={styles.hitCircle} cx={trackX} cy={trackHandleY} r={22} />
                  <circle className={styles.handleHalo} cx={trackX} cy={trackHandleY} r={13} />
                  <circle className={styles.handleDot} cx={trackX} cy={trackHandleY} r={7} />
                  <circle className={styles.focusRing} cx={trackX} cy={trackHandleY} r={11} />
                </g>
              </g>
            </svg>
          </div>
          <div className={styles.panel}>
            <p className={styles.status}>
              {two.kind === "ellipse" ? status : <span className={styles.warn}>{status}</span>}
            </p>
            <table className={styles.table} aria-label={tr("两曲面的截线读数", "Cross-section readout for both surfaces")}>
              <tbody>
                <tr>
                  <th scope="row">{tr("截平面", "Cutting plane")}</th>
                  <td className={styles.value}>z₀ = {zText}</td>
                  <td className={styles.note}>{tr("取 a = b = c = 1，曲面绕 z 轴对称", "with a = b = c = 1; both surfaces are symmetric about the z-axis")}</td>
                </tr>
                <tr>
                  <th scope="row">{tr("单叶 x² + y² − z² = 1", "One sheet x² + y² − z² = 1")}</th>
                  <td className={styles.value}>{oneValue}</td>
                  <td className={styles.note}>{oneNote}</td>
                </tr>
                <tr data-active={two.kind !== "ellipse" ? "true" : undefined}>
                  <th scope="row">{tr("双叶 x² + y² − z² = −1", "Two sheets x² + y² − z² = −1")}</th>
                  <td className={styles.value}>{twoValue}</td>
                  <td className={styles.note}>{twoNote}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </InteractiveFrame>
  );
}

export { QUADRIC_SCENE_ID };
