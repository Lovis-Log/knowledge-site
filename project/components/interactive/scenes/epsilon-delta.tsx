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
  CENTER_MODES,
  DEFAULT_EPSILON_DELTA_STATE,
  DELTA_MAX,
  DELTA_MIN,
  DELTA_STEP,
  EPSILON_MAX,
  EPSILON_MIN,
  EPSILON_STEP,
  SHIFTED_CENTER,
  analyzeEpsilonDelta,
  formatNumber,
  type CenterMode,
} from "./epsilon-delta-model";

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

function pct(value: number, min: number, max: number) {
  return `${Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))}%`;
}

const centerLabel: Record<CenterMode, { zh: string; en: string }> = {
  one: { zh: "f(0) = 1", en: "f(0) = 1" },
  shifted: { zh: `f(0) = ${SHIFTED_CENTER}`, en: `f(0) = ${SHIFTED_CENTER}` },
  undefined: { zh: "f(0) 无定义", en: "f(0) undefined" },
};

export function EpsilonDeltaScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const [eps, setEps] = useState(DEFAULT_EPSILON_DELTA_STATE.eps);
  const [delta, setDelta] = useState(DEFAULT_EPSILON_DELTA_STATE.delta);
  const [center, setCenter] = useState<CenterMode>(DEFAULT_EPSILON_DELTA_STATE.center);
  const [wrapRef, width] = useStageWidth();
  const clipId = "ed-clip-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const analysis = useMemo(() => analyzeEpsilonDelta(eps, delta, center), [eps, delta, center]);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const reset = () => {
    setEps(DEFAULT_EPSILON_DELTA_STATE.eps);
    setDelta(DEFAULT_EPSILON_DELTA_STATE.delta);
    setCenter(DEFAULT_EPSILON_DELTA_STATE.center);
  };

  const compact = width < 440;
  const padL = compact ? 38 : 46;
  const padR = compact ? 12 : 18;
  const top = compact ? 26 : 28;
  const bottom = 30;
  const height = compact ? 286 : 302;
  const plotW = Math.max(140, width - padL - padR);
  const plotH = height - top - bottom;
  const xMin = -0.65;
  const xMax = 0.65;
  const yMin = 0;
  const yMax = 2.1;
  const X = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const Y = (y: number) => top + ((yMax - y) / (yMax - yMin)) * plotH;

  const two = (value: number) => value.toFixed(2);
  const four = (value: number) => formatNumber(value, 4);
  const counter = analysis.counterexample;
  const band = analysis.band;
  const dStar = analysis.analyticDelta;
  const bandPx = Math.abs(Y(band.low) - Y(band.high));
  const curvePath = Array.from({ length: 161 }, (_, index) => {
    const x = xMin + ((xMax - xMin) * index) / 160;
    const y = Math.exp(x);
    return `${index === 0 ? "M" : "L"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`;
  }).join(" ");

  const yTicks = [0, 0.5, 1, 1.5, 2];
  const xTicks = [-0.6, -0.3, 0, 0.3, 0.6];
  const tick = (value: number) => (value === 0 ? "0" : value.toFixed(1).replace("-", "−"));

  const sampleDots = Array.from({ length: 15 }, (_, index) => {
    const x = (delta * (index + 1)) / 16;
    return [-x, x].map((sx) => {
      const y = Math.exp(sx);
      return { x: sx, y, inBand: Math.abs(Math.expm1(sx)) < eps };
    });
  }).flat();

  const centerValue = analysis.center.value;
  const centerTextZh = centerValue === undefined ? "f(0) 无定义（排除）" : `f(0) = ${four(centerValue)}（排除）`;
  const centerTextEn = centerValue === undefined ? "f(0) undefined (excluded)" : `f(0) = ${four(centerValue)} (excluded)`;
  const centerText = en ? centerTextEn : centerTextZh;
  const centerLabelY = (centerValue === undefined ? Y(1) : Y(centerValue)) - 10;

  const verdict = en
    ? analysis.admissible
      ? `δ = ${two(delta)} is valid: every x with 0 < |x| < ${two(delta)} satisfies |eˣ − 1| < ε = ${two(eps)}.`
      : `δ = ${two(delta)} is too large: x = ${four(counter!.x)} inside the punctured neighborhood has error ${four(counter!.error)} ≥ ε = ${two(eps)}.`
    : analysis.admissible
      ? `δ = ${two(delta)} 合格：0 < |x| < ${two(delta)} 内所有点都满足 |eˣ − 1| < ε = ${two(eps)}。`
      : `δ = ${two(delta)} 太大：去心邻域内有反例点 x = ${four(counter!.x)}，偏差 ${four(counter!.error)} ≥ ε = ${two(eps)}。`;
  const centerNote = en
    ? centerValue === undefined
      ? "Centre x = 0 is undefined and excluded by 0 < |x|."
      : `Centre x = 0 has f(0) = ${four(centerValue)}, ${analysis.center.inBand ? "inside" : "outside"} the band, and is excluded by 0 < |x|.`
    : centerValue === undefined
      ? "中心点 x = 0 无定义，被 0 < |x| 排除。"
      : `中心点 x = 0 取 f(0) = ${four(centerValue)}，${analysis.center.inBand ? "落在带内" : "落在带外"}，被 0 < |x| 排除。`;
  const probeText = `${verdict} ${centerNote}`;
  const readoutText = en
    ? `ε = ${two(eps)} · δ* = ln(1 + ε) = ${four(dStar)} · δ = ${two(delta)} · sample max error ${four(analysis.sample.maxError)}`
    : `ε = ${two(eps)} · δ* = ln(1 + ε) = ${four(dStar)} · δ = ${two(delta)} · 采样最大偏差 ${four(analysis.sample.maxError)}`;
  const aria = `${probeText} ${readoutText}`;

  const halo = {
    stroke: "var(--page-sheet)",
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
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
      title={{ zh: "去心邻域里有没有反例点？", en: "Is there a counterexample in the punctured neighborhood?" }}
      inline
      stageHeight="auto"
      headerControls={
        <>
          <label className={frameStyles.sliderLabel}>
            <span>
              <UiText zh="容差 ε" en="Tolerance ε" />
            </span>
            <input
              type="range"
              className={frameStyles.slider}
              style={{ "--pct": pct(eps, EPSILON_MIN, EPSILON_MAX) } as CSSProperties}
              min={EPSILON_MIN}
              max={EPSILON_MAX}
              step={EPSILON_STEP}
              value={eps}
              onChange={(event) => setEps(Number(event.target.value))}
              {...uiLabel("调节容差 ε", "Adjust tolerance ε")}
            />
            <span className={styles.sliderValue}>{two(eps)}</span>
          </label>
          <label className={frameStyles.sliderLabel}>
            <span>
              <UiText zh="邻域半径 δ" en="Radius δ" />
            </span>
            <input
              type="range"
              className={frameStyles.slider}
              style={{ "--pct": pct(delta, DELTA_MIN, DELTA_MAX) } as CSSProperties}
              min={DELTA_MIN}
              max={DELTA_MAX}
              step={DELTA_STEP}
              value={delta}
              onChange={(event) => setDelta(Number(event.target.value))}
              {...uiLabel("调节邻域半径 δ", "Adjust neighborhood radius δ")}
            />
            <span className={styles.sliderValue}>{two(delta)}</span>
          </label>
          <button type="button" className={frameStyles.btn} onClick={reset}>
            <UiText zh="重置" en="Reset" />
          </button>
        </>
      }
      toolbar={
        <div className={frameStyles.btnGroup} role="group" {...uiLabel("选择中心点 x = 0 的取值", "Choose the value at the centre x = 0")}>
          {CENTER_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              className={frameStyles.btn}
              aria-pressed={center === mode}
              onClick={() => setCenter(mode)}
            >
              {en ? centerLabel[mode].en : centerLabel[mode].zh}
            </button>
          ))}
        </div>
      }
      probe={<span className={styles.note}>{probeText}</span>}
      readout={<span className={styles.readoutText}>{readoutText}</span>}
      announcement={verdict}
    >
      <div className={styles.stageInner}>
        <div className={styles.legend} aria-hidden="true">
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatch} />
            {en ? "y = eˣ (x ≠ 0)" : "y = eˣ（x ≠ 0）"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-jade-ink)" }}>
            <span className={styles.swatchBox} />
            {en ? "band (1 − ε, 1 + ε)" : "值带 (1 − ε, 1 + ε)"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--accent-ink)" }}>
            <span className={styles.swatchDash} />
            {en ? "0 < |x| < δ" : "去心邻域 0 < |x| < δ"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-brick-ink)" }}>
            <span className={styles.swatchDot} />
            {en ? "counterexample" : "反例点"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatchRing} />
            {en ? "centre x = 0 excluded" : "中心点 x = 0（排除）"}
          </span>
        </div>
        <div className={styles.svgWrap} ref={wrapRef}>
          <svg
            className={styles.svg}
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            role="img"
            aria-label={aria}
          >
            <defs>
              <clipPath id={clipId}>
                <rect x={padL} y={top} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* grid */}
            <g stroke="var(--rule)" strokeWidth={1}>
              {yTicks.map((value) => (
                <line key={`yg-${value}`} x1={padL} y1={Y(value)} x2={padL + plotW} y2={Y(value)} />
              ))}
              {xTicks.filter((value) => value !== 0).map((value) => (
                <line key={`xg-${value}`} x1={X(value)} y1={top} x2={X(value)} y2={top + plotH} />
              ))}
            </g>

            {/* value band */}
            <rect
              x={padL}
              y={Y(band.high)}
              width={plotW}
              height={Math.max(1, Y(band.low) - Y(band.high))}
              fill="color-mix(in srgb, var(--study-jade-ink) 14%, transparent)"
            />
            <g stroke="var(--study-jade-ink)" strokeWidth={1.4} strokeDasharray="6 4">
              <line x1={padL} y1={Y(band.high)} x2={padL + plotW} y2={Y(band.high)} />
              <line x1={padL} y1={Y(band.low)} x2={padL + plotW} y2={Y(band.low)} />
            </g>
            {bandPx >= 36 ? (
              <g fontSize={14} fill="var(--study-jade-ink)" textAnchor="end" {...halo}>
                <text x={padL + plotW - 4} y={Y(band.high) + 15}>
                  {`1 + ε = ${two(band.high)}`}
                </text>
                <text x={padL + plotW - 4} y={Y(band.low) - 5}>
                  {`1 − ε = ${two(band.low)}`}
                </text>
              </g>
            ) : null}

            {/* limit line y = 1 */}
            <line
              x1={padL}
              y1={Y(1)}
              x2={padL + plotW}
              y2={Y(1)}
              stroke="var(--muted)"
              strokeWidth={1}
              strokeDasharray="2 4"
            />

            {/* delta neighborhood */}
            <g stroke="var(--accent-ink)" strokeWidth={1.5} strokeDasharray="5 4">
              <line x1={X(-delta)} y1={top} x2={X(-delta)} y2={top + plotH} />
              <line x1={X(delta)} y1={top} x2={X(delta)} y2={top + plotH} />
            </g>
            <text
              x={X(delta) - 4}
              y={top - 8}
              fontSize={14}
              fontWeight={600}
              fill="var(--accent-ink)"
              textAnchor="end"
              {...halo}
            >
              δ = {two(delta)}
            </text>

            {/* sharp bound tick */}
            <g stroke="var(--study-jade-ink)" strokeWidth={1.2} strokeDasharray="2 3">
              <line x1={X(dStar)} y1={Y(1 + eps)} x2={X(dStar)} y2={Y(0)} />
            </g>
            <circle cx={X(dStar)} cy={Y(1 + eps)} r={3} fill="var(--study-jade-ink)" />
            <text
              x={X(dStar) > padL + plotW - 46 ? X(dStar) - 2 : X(dStar)}
              y={Y(0) - 8}
              fontSize={14}
              fontWeight={600}
              fill="var(--study-jade-ink)"
              textAnchor={X(dStar) > padL + plotW - 46 ? "end" : "middle"}
              {...halo}
            >
              δ* = {four(dStar)}
            </text>

            {/* curve */}
            <g clipPath={`url(#${clipId})`}>
              <path d={curvePath} fill="none" stroke="var(--ink)" strokeWidth={2.3} strokeLinecap="round" />
            </g>

            {/* sampled points on the curve */}
            <g clipPath={`url(#${clipId})`}>
              {sampleDots.map((dot, index) => (
                <circle
                  key={index}
                  cx={X(dot.x)}
                  cy={Y(dot.y)}
                  r={2.4}
                  fill={dot.inBand ? "var(--study-jade-ink)" : "var(--study-brick-ink)"}
                />
              ))}
            </g>

            {/* axes */}
            <line x1={padL} y1={Y(0)} x2={padL + plotW} y2={Y(0)} stroke="var(--muted)" strokeWidth={1.3} />
            <line x1={padL} y1={top} x2={padL} y2={Y(0)} stroke="var(--muted)" strokeWidth={1.3} />
            <g fontSize={14} fill="var(--muted)">
              {yTicks.map((value) => (
                <text key={`yt-${value}`} x={padL - 6} y={Y(value) + 5} textAnchor="end">
                  {tick(value)}
                </text>
              ))}
              {xTicks.map((value) => (
                <text key={`xt-${value}`} x={X(value)} y={Y(0) + 16} textAnchor="middle">
                  {tick(value)}
                </text>
              ))}
            </g>

            {/* excluded centre x = 0 */}
            <g>
              <line x1={X(0)} y1={top} x2={X(0)} y2={Y(0)} stroke="var(--muted)" strokeWidth={1} strokeDasharray="2 4" />
              <circle cx={X(0)} cy={Y(1)} r={5.5} fill="var(--page-sheet)" stroke="var(--ink)" strokeWidth={2.2} />
              {centerValue !== undefined ? (
                <circle
                  cx={X(0)}
                  cy={Y(centerValue)}
                  r={4}
                  fill={analysis.center.inBand ? "var(--study-jade-ink)" : "var(--study-brick-ink)"}
                  stroke="var(--page-sheet)"
                  strokeWidth={1.5}
                />
              ) : null}
              <text
                x={X(0)}
                y={centerLabelY}
                fontSize={14}
                fontWeight={600}
                fill={analysis.center.inBand || centerValue === undefined ? "var(--ink)" : "var(--study-brick-ink)"}
                textAnchor="middle"
                {...halo}
              >
                {centerText}
              </text>
            </g>

            {/* counterexample */}
            {counter ? (
              <g>
                <line
                  x1={X(counter.x)}
                  y1={Y(0)}
                  x2={X(counter.x)}
                  y2={Y(Math.exp(counter.x))}
                  stroke="var(--study-brick-ink)"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={X(counter.x)}
                  cy={Y(Math.exp(counter.x))}
                  r={5.5}
                  fill="var(--study-brick-ink)"
                  stroke="var(--page-sheet)"
                  strokeWidth={2}
                />
                <g fontSize={14} fontWeight={600} fill="var(--study-brick-ink)" {...halo}>
                  <text x={padL + 8} y={top + 17}>
                    {en ? `Counterexample x = ${four(counter.x)}` : `反例 x = ${four(counter.x)}`}
                  </text>
                  <text x={padL + 8} y={top + 34}>
                    {en
                      ? `error ${four(counter.error)} ≥ ε = ${two(eps)}`
                      : `偏差 ${four(counter.error)} ≥ ε = ${two(eps)}`}
                  </text>
                </g>
              </g>
            ) : null}
          </svg>
        </div>
      </div>
    </InteractiveFrame>
    </div>
  );
}
