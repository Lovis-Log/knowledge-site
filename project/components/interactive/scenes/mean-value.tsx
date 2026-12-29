"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import frameStyles from "../interactive.module.css";
import styles from "./visual-analysis.module.css";
import {
  DEFAULT_MEAN_STATES,
  MEAN_RANGES,
  analyzeMean,
  curveForState,
  formatMeanNumber,
  intervalBounds,
  meanPresetFor,
  realModeLabel,
  type MeanPresetId,
  type MeanState,
  type RealMode,
} from "./mean-value-model";

function useStageWidth(fallback = 620) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const SUBSCRIPTS = ["₁", "₂", "₃", "₄", "₅"];
const REAL_MODES: readonly RealMode[] = ["ok", "fail", "still"];

function pct(value: number, min: number, max: number) {
  return `${Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))}%`;
}

function defaultStateFor(preset: MeanPresetId): MeanState {
  const base = DEFAULT_MEAN_STATES[preset];
  return { ...base } as MeanState;
}

function sampleCurvePoints(curve: ReturnType<typeof curveForState>) {
  const { sampleMin, sampleMax } = curve.view;
  const points: number[] = [];
  const N = 120;
  for (let i = 0; i <= N; i++) points.push(sampleMin + ((sampleMax - sampleMin) * i) / N);
  const corner = curve.corner;
  if (corner !== null && corner > sampleMin && corner < sampleMax) {
    points.push(corner);
    points.sort((p, q) => p - q);
  }
  return points;
}

export function MeanValueScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const preset = meanPresetFor(sceneContext);
  const [state, setState] = useState<MeanState>(() => defaultStateFor(preset));
  const [wrapRef, width] = useStageWidth();
  const clipId = "mv-clip-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const analysis = useMemo(() => analyzeMean(state), [state]);
  const curve = curveForState(state);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const reset = () => setState(defaultStateFor(preset));

  const setA = (value: number) => {
    setState((prev) => {
      if (prev.preset === "campus") {
        const next = Math.min(value, prev.b - MEAN_RANGES.campus.minGap);
        return { ...prev, a: Math.round(next * 100) / 100 };
      }
      if (prev.preset === "average-slope") {
        const gap = MEAN_RANGES.averageSlope.step;
        return { ...prev, a: Math.min(value, prev.b - gap) };
      }
      return prev;
    });
  };
  const setB = (value: number) => {
    setState((prev) => {
      if (prev.preset === "campus") {
        const next = Math.max(value, prev.a + MEAN_RANGES.campus.minGap);
        return { ...prev, b: Math.round(next * 100) / 100 };
      }
      if (prev.preset === "average-slope") {
        const gap = MEAN_RANGES.averageSlope.step;
        return { ...prev, b: Math.max(value, prev.a + gap) };
      }
      const range = MEAN_RANGES.realB[prev.mode];
      return { ...prev, b: Math.max(range.min, Math.min(range.max, value)) };
    });
  };
  const setMode = (mode: RealMode) => {
    setState({ preset: "real-analysis", mode, b: fullModeDefaultB(mode) });
  };
  const setCampusPair = (a: number, b: number) => setState({ preset: "campus", a, b });

  const n = (value: number, digits = 4) => formatMeanNumber(value, digits);
  const two = (value: number) => formatMeanNumber(value, 2);
  const pointName = state.preset === "average-slope" ? "c" : "ξ";
  const pointLabel = (index: number) =>
    `${pointName}${analysis.points.length > 1 ? (SUBSCRIPTS[index] ?? String(index + 1)) : ""}`;
  const pointsText = analysis.points.length === 0
    ? en ? "none" : "无"
    : analysis.points
        .map((point, index) => `${pointLabel(index)} = ${n(point)}`)
        .join(en ? "; " : "；");

  const conditionsOk = analysis.continuous && analysis.differentiable;
  const conditionText = en
    ? [
        `Continuous on [${two(analysis.a)}, ${two(analysis.b)}] ${analysis.continuous ? "✓" : "✗"}`,
        analysis.differentiable
          ? `differentiable on (${two(analysis.a)}, ${two(analysis.b)}) ✓`
          : `not differentiable at x = ${n(analysis.corner ?? 0, 0)} inside (${two(analysis.a)}, ${two(analysis.b)}) ✗`,
      ].join(" · ")
    : [
        `闭区间 [${two(analysis.a)}, ${two(analysis.b)}] 连续 ${analysis.continuous ? "✓" : "✗"}`,
        analysis.differentiable
          ? `开区间 (${two(analysis.a)}, ${two(analysis.b)}) 可导 ✓`
          : `开区间内 x = ${n(analysis.corner ?? 0, 0)} 处不可导 ✗`,
      ].join(" · ");

  let detailText = "";
  if (state.preset === "average-slope") {
    detailText = en
      ? `. Average height of sin x = ${n(analysis.average ?? analysis.slope)} equals the chord slope of F(x) = −cos x. Parallel tangents at ${pointsText}.`
      : `。sin x 的平均值（面积除以宽度）= ${n(analysis.average ?? analysis.slope)}，等于原函数 F(x) = −cos x 的割线斜率。平行切点：${pointsText}。`;
  } else if (state.preset === "campus") {
    detailText = en
      ? `. ${analysis.points.length === 0 ? "No tangent in the open interval (a, b) is parallel to the chord." : `${analysis.points.length} tangent${analysis.points.length === 1 ? "" : "s"} in the open interval (a, b) parallel the chord.`}`
      : `。${analysis.points.length === 0 ? "开区间 (a, b) 内没有与弦平行的切线。" : `开区间 (a, b) 内有 ${analysis.points.length} 条与弦平行的切线。`}`;
  } else if (state.preset === "real-analysis") {
    const mode = state.mode;
    if (mode === "ok") {
      detailText = en
        ? `. The theorem guarantees a parallel tangent: ${pointsText}.`
        : `。定理保证存在平行切线：${pointsText}。`;
    } else if (analysis.points.length === 0) {
      detailText = en
        ? ". The guarantee fails and this example indeed has no parallel tangent."
        : "。定理不保证，本例确实没有平行切线。";
    } else {
      detailText = en
        ? `. The guarantee fails, yet this example still has a parallel tangent at ${pointsText}: missing hypotheses do not imply that no parallel tangent exists.`
        : `。定理不保证，但本例仍有平行切线 ${pointsText}：条件缺失不等于一定没有平行切线。`;
    }
  }
  const probeText = `${conditionText}${detailText}`;
  const readoutText = en
    ? `${state.preset === "average-slope" ? "average = " : ""}s = ${n(analysis.slope)} · ${state.preset === "average-slope" ? "parallel tangents at " : "parallel tangents: "}${pointsText}`
    : `${state.preset === "average-slope" ? "平均值 = " : ""}弦斜率 s = ${n(analysis.slope)} · 平行切点：${pointsText}`;

  // ---------- layout ----------
  const compact = width < 440;
  const padL = compact ? 36 : 44;
  const padR = compact ? 12 : 16;
  const twoPanels = state.preset === "average-slope";
  const top = compact ? 26 : 28;
  const bottom = 30;
  const panelH = compact ? 124 : 134;
  const gap = 38;
  const height = twoPanels ? top + panelH * 2 + gap + bottom : compact ? 280 : 300;
  const plotW = Math.max(140, width - padL - padR);
  const v = curve.view;
  const X = (x: number) => padL + ((x - v.xMin) / (v.xMax - v.xMin)) * plotW;
  const yRange = v.yMax - v.yMin;
  const YTop = (y: number) => top + ((panelH - (y - v.yMin) / yRange * panelH));
  const YBottom = (y: number) => top + panelH + gap + ((panelH - (y - v.yMin) / yRange * panelH));
  const Y = (y: number) => (twoPanels ? YBottom(y) : top + ((v.yMax - y) / yRange) * (height - top - bottom));
  const plotH = twoPanels ? panelH : height - top - bottom;

  const halo = {
    stroke: "var(--page-sheet)",
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
  };

  // curve path
  const curvePoints = sampleCurvePoints(curve);
  const curvePathTop = curvePoints
    .map((x, index) => `${index === 0 ? "M" : "L"}${X(x).toFixed(1)} ${YTop(curve.g(x)).toFixed(1)}`)
    .join(" ");
  const curvePathSingle = curvePoints
    .map((x, index) => `${index === 0 ? "M" : "L"}${X(x).toFixed(1)} ${Y(curve.g(x)).toFixed(1)}`)
    .join(" ");

  const ticksFor = () => {
    if (state.preset === "campus") return { x: [-2, -1, 0, 1, 2], y: [-4, 0, 4] };
    if (state.preset === "average-slope") return { x: [0, Math.PI / 2, Math.PI], y: [-1, 0, 1] };
    if (state.preset === "real-analysis") {
      if (state.mode === "ok") return { x: [0, 1, 2], y: [0, 2, 4, 6] };
      if (state.mode === "fail") return { x: [-1, 0, 1, 2], y: [0, 1, 2] };
      return { x: [-2, -1, 0, 1, 2], y: [0, 2, 4, 6] };
    }
    return { x: [0], y: [0] };
  };
  const ticks = ticksFor();
  const tickText = (value: number) => {
    if (Math.abs(value) < 1e-9) return "0";
    if (state.preset === "average-slope" && Math.abs(value - Math.PI / 2) < 1e-9) return "1.57";
    if (Math.abs(value - Math.PI) < 1e-9) return "3.14";
    return Number.isInteger(value) ? String(value) : value.toFixed(1).replace("-", "−");
  };

  const chordLine = (mapY: (y: number) => number) => (
    <line
      x1={X(analysis.a)}
      y1={mapY(analysis.ga)}
      x2={X(analysis.b)}
      y2={mapY(analysis.gb)}
      stroke="var(--accent-ink)"
      strokeWidth={2.2}
    />
  );
  const tangentLine = (point: number) => {
    const gp = curve.g(point);
    const yL = gp + analysis.slope * (v.xMin - point);
    const yR = gp + analysis.slope * (v.xMax - point);
    return { x1: X(v.xMin), x2: X(v.xMax), yL, yR };
  };

  const renderPanel = (
    mapY: (y: number) => number,
    panelTop: number,
    panelHeight: number,
    kind: "curve" | "derivative",
  ) => {
    const axisY = mapY(0);
    return (
      <g key={kind}>
        {/* grid */}
        <g stroke="var(--rule)" strokeWidth={1}>
          {ticks.y.map((value) => (
            <line key={`yg-${value}`} x1={padL} y1={mapY(value)} x2={padL + plotW} y2={mapY(value)} />
          ))}
          {ticks.x.filter((value) => value !== 0).map((value) => (
            <line key={`xg-${value}`} x1={X(value)} y1={panelTop} x2={X(value)} y2={panelTop + panelHeight} />
          ))}
        </g>
        {/* open interval tint */}
        <rect
          x={X(analysis.a)}
          y={panelTop}
          width={Math.max(1, X(analysis.b) - X(analysis.a))}
          height={panelHeight}
          fill="color-mix(in srgb, var(--accent-ink) 7%, transparent)"
        />
        <g stroke="var(--accent-ink)" strokeWidth={1.4} strokeDasharray="5 4">
          <line x1={X(analysis.a)} y1={panelTop} x2={X(analysis.a)} y2={panelTop + panelHeight} />
          <line x1={X(analysis.b)} y1={panelTop} x2={X(analysis.b)} y2={panelTop + panelHeight} />
        </g>
        {/* axes */}
        <line x1={padL} y1={axisY} x2={padL + plotW} y2={axisY} stroke="var(--muted)" strokeWidth={1.3} />
        <line x1={padL} y1={panelTop} x2={padL} y2={axisY} stroke="var(--muted)" strokeWidth={1.3} />
        {/* ticks */}
        <g fontSize={14} fill="var(--muted)">
          {ticks.y.map((value) => (
            <text key={`yt-${value}`} x={padL - 6} y={mapY(value) + 5} textAnchor="end">
              {String(value).replace("-", "−")}
            </text>
          ))}
          {kind === "derivative" || !twoPanels
            ? ticks.x.map((value) => (
                <text key={`xt-${value}`} x={X(value)} y={axisY + 16} textAnchor="middle">
                  {tickText(value)}
                </text>
              ))
            : null}
        </g>
      </g>
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      reset();
    }
  };

  return (
    <div onKeyDown={handleKeyDown}>
    <InteractiveFrame
      sceneId={sceneId}
      title={
        preset === "average-slope"
          ? { zh: "平均高度与原函数割线斜率", en: "Average height and the antiderivative's chord slope" }
          : preset === "real-analysis"
            ? { zh: "中值定理的条件与反例", en: "Mean value theorem: hypotheses and counterexamples" }
            : { zh: "两端定下弦，平行切线在哪？", en: "Fix the chords, then find every parallel tangent" }
      }
      inline
      stageHeight="auto"
      headerControls={
        <>
          {state.preset === "campus" ? (
            <>
              <label className={frameStyles.sliderLabel}>
                <span>
                  <UiText zh="左端 a" en="Left end a" />
                </span>
                <input
                  type="range"
                  className={frameStyles.slider}
                  style={{ "--pct": pct(state.a, MEAN_RANGES.campus.min, MEAN_RANGES.campus.max) } as CSSProperties}
                  min={MEAN_RANGES.campus.min}
                  max={MEAN_RANGES.campus.max}
                  step={MEAN_RANGES.campus.step}
                  value={state.a}
                  onChange={(event) => setA(Number(event.target.value))}
                  {...uiLabel("调节左端点 a", "Adjust left endpoint a")}
                />
                <span className={styles.sliderValue}>{two(state.a)}</span>
              </label>
              <label className={frameStyles.sliderLabel}>
                <span>
                  <UiText zh="右端 b" en="Right end b" />
                </span>
                <input
                  type="range"
                  className={frameStyles.slider}
                  style={{ "--pct": pct(state.b, MEAN_RANGES.campus.min, MEAN_RANGES.campus.max) } as CSSProperties}
                  min={MEAN_RANGES.campus.min}
                  max={MEAN_RANGES.campus.max}
                  step={MEAN_RANGES.campus.step}
                  value={state.b}
                  onChange={(event) => setB(Number(event.target.value))}
                  {...uiLabel("调节右端点 b", "Adjust right endpoint b")}
                />
                <span className={styles.sliderValue}>{two(state.b)}</span>
              </label>
            </>
          ) : null}
          {state.preset === "average-slope" ? (
            <>
              <label className={frameStyles.sliderLabel}>
                <span>
                  <UiText zh="左端 a" en="Left end a" />
                </span>
                <input
                  type="range"
                  className={frameStyles.slider}
                  style={{
                    "--pct": pct(state.a, MEAN_RANGES.averageSlope.aMin, MEAN_RANGES.averageSlope.aMax),
                  } as CSSProperties}
                  min={MEAN_RANGES.averageSlope.aMin}
                  max={MEAN_RANGES.averageSlope.aMax}
                  step={MEAN_RANGES.averageSlope.step}
                  value={state.a}
                  onChange={(event) => setA(Number(event.target.value))}
                  {...uiLabel("调节左端点 a", "Adjust left endpoint a")}
                />
                <span className={styles.sliderValue}>{two(state.a)}</span>
              </label>
              <label className={frameStyles.sliderLabel}>
                <span>
                  <UiText zh="右端 b" en="Right end b" />
                </span>
                <input
                  type="range"
                  className={frameStyles.slider}
                  style={{
                    "--pct": pct(state.b, MEAN_RANGES.averageSlope.bMin, MEAN_RANGES.averageSlope.bMax),
                  } as CSSProperties}
                  min={MEAN_RANGES.averageSlope.bMin}
                  max={MEAN_RANGES.averageSlope.bMax}
                  step={MEAN_RANGES.averageSlope.step}
                  value={state.b}
                  onChange={(event) => setB(Number(event.target.value))}
                  {...uiLabel("调节右端点 b", "Adjust right endpoint b")}
                />
                <span className={styles.sliderValue}>{two(state.b)}</span>
              </label>
            </>
          ) : null}
          {state.preset === "real-analysis" ? (() => {
            const range = MEAN_RANGES.realB[state.mode];
            return (
              <label className={frameStyles.sliderLabel}>
                <span>
                  <UiText zh="右端 b" en="Right end b" />
                </span>
                <input
                  type="range"
                  className={frameStyles.slider}
                  style={{ "--pct": pct(state.b, range.min, range.max) } as CSSProperties}
                  min={range.min}
                  max={range.max}
                  step={range.step}
                  value={state.b}
                  onChange={(event) => setB(Number(event.target.value))}
                  {...uiLabel("调节右端点 b", "Adjust right endpoint b")}
                />
                <span className={styles.sliderValue}>{two(state.b)}</span>
              </label>
            );
          })() : null}
          <button type="button" className={frameStyles.btn} onClick={reset}>
            <UiText zh="重置" en="Reset" />
          </button>
        </>
      }
      toolbar={
        state.preset === "campus" ? (
          <div className={frameStyles.btnGroup} role="group" {...uiLabel("选择端点组合", "Choose endpoints")}>
            <button
              type="button"
              className={frameStyles.btn}
              aria-pressed={state.a === -2 && state.b === 2}
              onClick={() => setCampusPair(-2, 2)}
            >
              <UiText zh="[−2, 2] 双解" en="[−2, 2] two roots" />
            </button>
            <button
              type="button"
              className={frameStyles.btn}
              aria-pressed={state.a === 0 && state.b === 2}
              onClick={() => setCampusPair(0, 2)}
            >
              <UiText zh="[0, 2] 单解" en="[0, 2] one root" />
            </button>
          </div>
        ) : state.preset === "real-analysis" ? (
          <div className={frameStyles.btnGroup} role="group" {...uiLabel("选择对照情形", "Choose comparison case")}>
            {REAL_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={frameStyles.btn}
                aria-pressed={state.mode === mode}
                onClick={() => setMode(mode)}
              >
                {en
                  ? mode === "ok"
                    ? "Conditions hold: x²"
                    : mode === "fail"
                      ? "Corner, guarantee fails: |x|"
                      : "Corner, tangent exists: −x, x²"
                  : realModeLabel(mode, "zh")}
              </button>
            ))}
          </div>
        ) : undefined
      }
      probe={
        <span className={styles.note}>
          <span className={conditionsOk ? styles.statusOk : styles.statusBad}>{conditionText}</span>
          {detailText}
        </span>
      }
      readout={<span className={styles.readoutText}>{readoutText}</span>}
      announcement={probeText}
    >
      <div className={styles.stageInner}>
        <div className={styles.legend} aria-hidden="true">
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatch} />
            {state.preset === "average-slope"
              ? en
                ? "F(x) = −cos x (top) · F′(x) = sin x (bottom)"
                : "原函数 F(x) = −cos x（上）· 导数 sin x（下）"
              : en
                ? state.preset === "real-analysis"
                  ? state.mode === "ok"
                    ? "g(x) = x²"
                    : state.mode === "fail"
                      ? "g(x) = |x|"
                      : "g(x) = −x (x ≤ 0), x² (x > 0)"
                  : "g(x) = x³ − 3x"
                : state.preset === "real-analysis"
                  ? state.mode === "ok"
                    ? "g(x) = x²"
                    : state.mode === "fail"
                      ? "g(x) = |x|"
                      : "g(x) = −x (x ≤ 0)，x² (x > 0)"
                  : "g(x) = x³ − 3x"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--accent-ink)" }}>
            <span className={styles.swatch} />
            {en ? "chord / average line" : "两端连线 / 平均值线"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-jade-ink)" }}>
            <span className={styles.swatch} />
            {en ? "parallel tangent(s)" : "平行切线"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-brick-ink)" }}>
            <span className={styles.swatchDot} />
            {en ? "interior point not differentiable" : "内点不可导"}
          </span>
        </div>
        <div className={styles.svgWrap} ref={wrapRef}>
          <svg
            className={styles.svg}
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            role="img"
            aria-label={`${probeText} ${readoutText}`}
          >
            <defs>
              <clipPath id={clipId}>
                {twoPanels ? (
                  <>
                    <rect x={padL} y={top} width={plotW} height={panelH} />
                    <rect x={padL} y={top + panelH + gap} width={plotW} height={panelH} />
                  </>
                ) : (
                  <rect x={padL} y={top} width={plotW} height={plotH} />
                )}
              </clipPath>
            </defs>

            {twoPanels ? (
              <>
                {renderPanel(YTop, top, panelH, "curve")}
                {renderPanel(YBottom, top + panelH + gap, panelH, "derivative")}
                <g clipPath={`url(#${clipId})`}>
                  <path d={curvePathTop} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinecap="round" />
                  <path
                    d={curvePoints
                      .map((x, index) => `${index === 0 ? "M" : "L"}${X(x).toFixed(1)} ${YBottom(Math.sin(x)).toFixed(1)}`)
                      .join(" ")}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  {chordLine(YTop)}
                  <line
                    x1={padL}
                    y1={YBottom(analysis.slope)}
                    x2={padL + plotW}
                    y2={YBottom(analysis.slope)}
                    stroke="var(--accent-ink)"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                  {analysis.points.map((point, index) => {
                    const line = tangentLine(point);
                    return (
                      <line
                        key={`tan-${index}`}
                        x1={line.x1}
                        y1={YTop(line.yL)}
                        x2={line.x2}
                        y2={YTop(line.yR)}
                        stroke="var(--study-jade-ink)"
                        strokeWidth={2}
                      />
                    );
                  })}
                </g>
                <g fontSize={14} fontWeight={600} fill="var(--muted)" {...halo}>
                  <text x={padL + 4} y={top + 15}>
                    {en ? "F(x) = −cos x" : "原函数 F(x) = −cos x"}
                  </text>
                  <text x={padL + 4} y={top + panelH + gap + 15}>
                    {en ? "F′(x) = sin x" : "导数 F′(x) = sin x"}
                  </text>
                </g>
                <text
                  x={padL + plotW - 4}
                  y={YBottom(analysis.slope) - 6}
                  fontSize={14}
                  fontWeight={600}
                  fill="var(--accent-ink)"
                  textAnchor="end"
                  {...halo}
                >
                  {`${en ? "average" : "平均值"} = ${n(analysis.average ?? analysis.slope)}`}
                </text>
                {/* chord slope label */}
                <text
                  x={X(analysis.a + 0.28 * (analysis.b - analysis.a))}
                  y={Math.max(top + 16, YTop(analysis.ga + 0.28 * (analysis.gb - analysis.ga)) - 9)}
                  fontSize={14}
                  fontWeight={600}
                  fill="var(--accent-ink)"
                  textAnchor="middle"
                  {...halo}
                >
                  {`s = ${n(analysis.slope)}`}
                </text>
                {analysis.points.map((point, index) => (
                  <g key={`pt-${index}`}>
                    <line
                      x1={X(point)}
                      y1={YBottom(Math.sin(point))}
                      x2={X(point)}
                      y2={YTop(curve.g(point))}
                      stroke="var(--study-jade-ink)"
                      strokeWidth={1.3}
                      strokeDasharray="3 3"
                    />
                    <circle cx={X(point)} cy={YTop(curve.g(point))} r={5} fill="var(--study-jade-ink)" stroke="var(--page-sheet)" strokeWidth={2} />
                    <circle cx={X(point)} cy={YBottom(Math.sin(point))} r={4.5} fill="var(--study-jade-ink)" stroke="var(--page-sheet)" strokeWidth={1.6} />
                    <text
                      x={X(point)}
                      y={YBottom(Math.sin(point)) + (YBottom(Math.sin(point)) > YTop(curve.g(point)) + 40 ? 18 : -10)}
                      fontSize={14}
                      fontWeight={600}
                      fill="var(--study-jade-ink)"
                      textAnchor="middle"
                      {...halo}
                    >
                      {pointLabel(index)}
                    </text>
                  </g>
                ))}
                <circle cx={X(analysis.a)} cy={YTop(analysis.ga)} r={4.8} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={2} />
                <circle cx={X(analysis.b)} cy={YTop(analysis.gb)} r={4.8} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={2} />
              </>
            ) : (
              <>
                {renderPanel(Y, top, plotH, "curve")}
                <g clipPath={`url(#${clipId})`}>
                  <path d={curvePathSingle} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinecap="round" />
                  {chordLine(Y)}
                  {analysis.points.map((point, index) => {
                    const line = tangentLine(point);
                    return (
                      <line
                        key={`tan-${index}`}
                        x1={line.x1}
                        y1={Y(line.yL)}
                        x2={line.x2}
                        y2={Y(line.yR)}
                        stroke="var(--study-jade-ink)"
                        strokeWidth={2}
                      />
                    );
                  })}
                </g>
                {/* chord label */}
                <text
                  x={X(analysis.a + 0.35 * (analysis.b - analysis.a))}
                  y={Math.max(top + 16, Math.min(top + plotH - 6, Y(analysis.ga + 0.35 * (analysis.gb - analysis.ga)) - 26))}
                  fontSize={14}
                  fontWeight={600}
                  fill="var(--accent-ink)"
                  textAnchor="middle"
                  {...halo}
                >
                  {`s = ${n(analysis.slope)}`}
                </text>
                {analysis.points.map((point, index) => (
                  <g key={`pt-${index}`}>
                    <circle cx={X(point)} cy={Y(curve.g(point))} r={5} fill="var(--study-jade-ink)" stroke="var(--page-sheet)" strokeWidth={2} />
                    <text
                      x={X(point)}
                      y={Math.max(top + 16, Y(curve.g(point)) - 10)}
                      fontSize={14}
                      fontWeight={600}
                      fill="var(--study-jade-ink)"
                      textAnchor="middle"
                      {...halo}
                    >
                      {pointLabel(index)}
                    </text>
                  </g>
                ))}
                {analysis.corner !== null ? (
                  <g>
                    <line x1={X(analysis.corner)} y1={top} x2={X(analysis.corner)} y2={top + plotH} stroke="var(--study-brick-ink)" strokeWidth={1.2} strokeDasharray="3 3" />
                    <rect
                      x={X(analysis.corner) - 4.5}
                      y={Y(curve.g(analysis.corner)) - 4.5}
                      width={9}
                      height={9}
                      transform={`rotate(45 ${X(analysis.corner)} ${Y(curve.g(analysis.corner))})`}
                      fill="var(--study-brick-ink)"
                      stroke="var(--page-sheet)"
                      strokeWidth={1.6}
                    />
                    <text x={X(analysis.corner)} y={top + 15} fontSize={14} fontWeight={600} fill="var(--study-brick-ink)" textAnchor="middle" {...halo}>
                      {en ? "not differentiable: x = 0" : "x = 0 不可导"}
                    </text>
                  </g>
                ) : null}
                <circle cx={X(analysis.a)} cy={Y(analysis.ga)} r={4.8} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={2} />
                <circle cx={X(analysis.b)} cy={Y(analysis.gb)} r={4.8} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={2} />
                <g fontSize={14} fontWeight={600} fill="var(--muted)" {...halo}>
                  <text
                    x={X(analysis.a) + (X(analysis.a) > padL + plotW - 30 ? -8 : 8)}
                    y={Math.max(top + 16, Y(analysis.ga) - 10)}
                    textAnchor={X(analysis.a) > padL + plotW - 30 ? "end" : "start"}
                  >
                    a
                  </text>
                  <text x={X(analysis.b) - 8} y={Math.max(top + 16, Y(analysis.gb) - 10)} textAnchor="end">
                    b
                  </text>
                </g>
              </>
            )}
          </svg>
        </div>
      </div>
    </InteractiveFrame>
    </div>
  );
}

function fullModeDefaultB(mode: RealMode): number {
  if (mode === "ok") return 2;
  if (mode === "fail") return 1;
  return 2;
}
