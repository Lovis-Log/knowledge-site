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
  NEWTON_PRESETS,
  NEWTON_PRESET_IDS,
  ZERO_DERIVATIVE,
  formatNewtonNumber,
  newtonDefaultState,
  newtonPresetLabel,
  traceNewton,
  type NewtonPresetId,
} from "./newton-steps-model";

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

const SUBSCRIPTS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉", "₁₀", "₁₁", "₁₂"];
const subOf = (k: number) => SUBSCRIPTS[k] ?? `(${k})`;

const TICKS: Record<NewtonPresetId, { x: number[]; y: number[] }> = {
  sqrt7: { x: [0, 1, 2, 3, 4, 5], y: [-5, 0, 5, 10, 15] },
  lnsin: { x: [0, 1, 2, 3, 4], y: [-1, 0, 1, 2] },
  cycle: { x: [-2, -1, 0, 1, 2], y: [-8, -4, 0, 4, 8] },
  arctan: { x: [-10, -5, 0, 5], y: [-1, 0, 1] },
};

export function NewtonStepsScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const initial = newtonDefaultState("sqrt7");
  const [presetId, setPresetId] = useState<NewtonPresetId>(initial.presetId);
  const [x0, setX0] = useState(initial.x0);
  const [k, setK] = useState(0);
  const [wrapRef, width] = useStageWidth();
  const clipId = "ns-clip-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const preset = NEWTON_PRESETS[presetId];
  const trace = useMemo(() => traceNewton(presetId, x0), [presetId, x0]);
  const lastIndex = trace.steps.length - 1;
  const index = Math.max(0, Math.min(lastIndex, k));
  const step = trace.steps[index];

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const switchPreset = (id: NewtonPresetId) => {
    const fresh = newtonDefaultState(id);
    setPresetId(fresh.presetId);
    setX0(fresh.x0);
    setK(0);
  };
  const changeX0 = (value: number) => {
    setX0(value);
    setK(0);
  };
  const reset = () => {
    const fresh = newtonDefaultState(presetId);
    setX0(fresh.x0);
    setK(0);
  };
  const next = () => setK((value) => Math.min(lastIndex, Math.max(0, Math.min(lastIndex, value)) + 1));
  const back = () => setK((value) => Math.max(0, Math.min(lastIndex, value) - 1));
  const toEnd = () => setK(lastIndex);

  const n = (value: number | null | undefined, digits = 6) => formatNewtonNumber(value, digits);
  const kStr = subOf(index);
  const kN = subOf(index + 1);

  // Visible history up to the current step.
  const historyValues: number[] = [trace.x0];
  for (let i = 0; i <= index; i++) {
    const item = trace.steps[i];
    if (item.next !== null && Number.isFinite(item.next)) historyValues.push(item.next);
  }
  const historyText = historyValues.map((value, i) => `x${subOf(i)} = ${n(value, 5)}`).join(" → ");

  let statusText = "";
  if (step.status === "ok") {
    statusText = en
      ? `Step ${index}: the tangent at (x${kStr}, f(x${kStr})) = (${n(step.x)}, ${n(step.fx)}) meets the x-axis at x${kN} = ${n(step.next)}.`
      : `第 ${index} 步：过 (x${kStr}, f(x${kStr})) = (${n(step.x)}, ${n(step.fx)}) 作切线，与 x 轴交于 x${kN} = ${n(step.next)}。`;
  } else if (step.status === "converged") {
    const convergedX = trace.convergedX ?? step.x;
    const convergedF = Math.abs(preset.f(convergedX));
    const convergedSame = Math.abs(convergedX - step.x) < 1e-15;
    const targetName = convergedSame ? `x${kStr}` : `x${kN}`;
    statusText = en
      ? `Converged at step ${index}: ${targetName} = ${n(convergedX)} with |f(${targetName})| = ${n(convergedF)}, below the 1e−13 tolerance.`
      : `第 ${index} 步收敛：${targetName} = ${n(convergedX)}，|f(${targetName})| = ${n(convergedF)}，小于 1e−13 容差。`;
  } else if (step.status === "flat") {
    statusText = en
      ? `Stopped at step ${index}: f′(x${kStr}) = 0, so the tangent y = ${n(step.fx)} is horizontal and never meets the x-axis.`
      : `第 ${index} 步停止：f′(x${kStr}) = 0，切线 y = ${n(step.fx)} 水平，与 x 轴不相交，没有下一个迭代点。`;
  } else if (step.status === "cycle") {
    statusText = en
      ? `Cycle detected at step ${index}: x${kN} = ${n(step.next)} is the earlier iterate x${subOf(step.repeatOf ?? 0)} again.`
      : `第 ${index} 步检测到循环：x${kN} = ${n(step.next)} 又回到之前的迭代点 x${subOf(step.repeatOf ?? 0)}。`;
  } else if (step.status === "diverged") {
    statusText = en
      ? `Diverging at step ${index}: x${kN} = ${n(step.next)} leaves the safe range (|x| > 1e6), so iteration stops.`
      : `第 ${index} 步发散：x${kN} = ${n(step.next)} 超出范围（|x| > 1e6），停止迭代。`;
  } else {
    statusText = en
      ? `Stopped at step ${index}: the next iterate falls outside the domain of f.`
      : `第 ${index} 步停止：下一迭代点超出函数定义域。`;
  }
  const x0Text =
    presetId === "lnsin" && Math.abs(x0 - Math.E) < 1e-9 ? (en ? "e ≈ 2.718" : "e ≈ 2.718") : n(x0, 4);
  const probeText = `${statusText} ${historyText}`;
  const readoutText = en
    ? `k = ${index} · x${kStr} = ${n(step.x)} · f = ${n(step.fx)} · f′ = ${n(step.dfx)}${step.next !== null ? ` · x${kN} = ${n(step.next)}` : ""}`
    : `k = ${index} · x${kStr} = ${n(step.x)} · f = ${n(step.fx)} · f′ = ${n(step.dfx)}${step.next !== null ? ` · x${kN} = ${n(step.next)}` : ""}`;

  // ---------- layout ----------
  const compact = width < 440;
  const padL = compact ? 40 : 48;
  const padR = compact ? 12 : 16;
  const top = compact ? 26 : 28;
  const bottom = 30;
  const height = compact ? 286 : 304;
  const plotW = Math.max(140, width - padL - padR);
  const plotH = height - top - bottom;
  const v = preset.view;
  const X = (x: number) => padL + ((x - v.xMin) / (v.xMax - v.xMin)) * plotW;
  const Y = (y: number) => top + ((v.yMax - y) / (v.yMax - v.yMin)) * plotH;
  const inX = (x: number) => x >= v.xMin && x <= v.xMax;
  const inY = (y: number) => y >= v.yMin && y <= v.yMax;
  const ticks = TICKS[presetId];

  const sampleStart = presetId === "lnsin" ? 0.021 : v.xMin;
  const curvePath = Array.from({ length: 201 }, (_, idx) => {
    const x = sampleStart + ((v.xMax - sampleStart) * idx) / 200;
    const y = preset.f(x);
    const cy = Math.max(v.yMin - 2, Math.min(v.yMax + 2, y));
    return `${idx === 0 ? "M" : "L"}${X(x).toFixed(1)} ${Y(cy).toFixed(1)}`;
  }).join(" ");

  const nextValue = step.next;
  const hasFiniteNext = nextValue !== null && Number.isFinite(nextValue);
  const nextInX = hasFiniteNext && inX(nextValue);
  const nextY = hasFiniteNext ? (Number.isFinite(preset.f(nextValue)) ? preset.f(nextValue) : null) : null;
  const flat = Math.abs(step.dfx) < ZERO_DERIVATIVE || step.status === "flat";
  const tangent = { mx: X(step.x), my: Y(step.fx), slope: step.dfx };
  const tyL = step.fx + step.dfx * (v.xMin - step.x);
  const tyR = step.fx + step.dfx * (v.xMax - step.x);

  const xTicks = ticks.x.filter((value) => {
    if (!nextInX) return true;
    return Math.abs(X(value) - X(nextValue)) > 24;
  });
  const tickText = (value: number) => String(value).replace("-", "−");

  const halo = {
    stroke: "var(--page-sheet)",
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
  };

  const terminalLabel =
    step.status === "converged"
      ? en
        ? `converged: x* ≈ ${n(trace.convergedX ?? step.x, 7)}`
        : `收敛：x* ≈ ${n(trace.convergedX ?? step.x, 7)}`
      : step.status === "flat"
        ? en
          ? `f′(x${kStr}) = 0 · stop`
          : `f′(x${kStr}) = 0 · 停止`
        : step.status === "cycle"
          ? en
            ? `cycle: back to x${subOf(step.repeatOf ?? 0)}`
            : `循环：回到 x${subOf(step.repeatOf ?? 0)}`
          : step.status === "diverged"
            ? en
              ? "diverging"
              : "发散"
            : step.status === "domain"
              ? en
                ? "outside domain"
                : "超出定义域"
              : "";

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      reset();
      return;
    }
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      back();
    }
  };

  return (
    <div onKeyDown={handleKeyDown}>
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "改变初值，逐步看切线截距", en: "Change x₀ and follow each tangent's x-intercept" }}
      inline
      stageHeight="auto"
      headerControls={
        <>
          <label className={frameStyles.sliderLabel}>
            <span>
              <UiText zh="初值 x₀" en="Initial x₀" />
            </span>
            <input
              type="range"
              className={frameStyles.slider}
              style={{ "--pct": `${((x0 - preset.x0Min) / (preset.x0Max - preset.x0Min)) * 100}%` } as CSSProperties}
              min={preset.x0Min}
              max={preset.x0Max}
              step={preset.x0Step}
              value={x0}
              onChange={(event) => changeX0(Number(event.target.value))}
              {...uiLabel("调节初值 x₀", "Adjust initial value x₀")}
            />
            <span className={styles.sliderValue}>{x0Text}</span>
          </label>
          <button type="button" className={frameStyles.btn} onClick={reset}>
            <UiText zh="重置" en="Reset" />
          </button>
        </>
      }
      toolbar={
        <>
          <div className={frameStyles.btnGroup} role="group" {...uiLabel("选择函数", "Choose function")}>
            {NEWTON_PRESET_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={frameStyles.btn}
                aria-pressed={presetId === id}
                onClick={() => switchPreset(id)}
              >
                {newtonPresetLabel(id)}
              </button>
            ))}
          </div>
          <div className={frameStyles.btnGroup} role="group" {...uiLabel("控制迭代步", "Control iteration steps")}>
            <button type="button" className={frameStyles.btn} disabled={index <= 0} onClick={back}>
              <UiText zh="上一步" en="Previous" />
            </button>
            <button type="button" className={frameStyles.btn} disabled={index >= lastIndex} onClick={next}>
              <UiText zh="下一步" en="Next step" />
            </button>
            <button type="button" className={frameStyles.btn} disabled={index >= lastIndex} onClick={toEnd}>
              <UiText zh="迭代到底" en="Run to end" />
            </button>
          </div>
        </>
      }
      probe={<span className={styles.note}>{probeText}</span>}
      readout={<span className={styles.readoutText}>{readoutText}</span>}
      announcement={statusText}
    >
      <div className={styles.stageInner}>
        <div className={styles.legend} aria-hidden="true">
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatch} />
            {en ? "curve y = f(x)" : "曲线 y = f(x)"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--accent-ink)" }}>
            <span className={styles.swatch} />
            {en ? "tangent at xₖ" : "xₖ 处切线"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-jade-ink)" }}>
            <span className={styles.swatchDot} />
            {en ? "tangent intercept xₖ₊₁" : "切线截距 xₖ₊₁"}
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
                <rect x={padL} y={top} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* grid */}
            <g stroke="var(--rule)" strokeWidth={1}>
              {ticks.y.map((value) => (
                <line key={`yg-${value}`} x1={padL} y1={Y(value)} x2={padL + plotW} y2={Y(value)} />
              ))}
              {ticks.x.filter((value) => value !== 0).map((value) => (
                <line key={`xg-${value}`} x1={X(value)} y1={top} x2={X(value)} y2={top + plotH} />
              ))}
            </g>

            {/* axes */}
            <line x1={padL} y1={Y(0)} x2={padL + plotW} y2={Y(0)} stroke="var(--muted)" strokeWidth={1.3} />
            <line x1={X(0)} y1={top} x2={X(0)} y2={top + plotH} stroke="var(--muted)" strokeWidth={1.1} opacity={X(0) > padL + 4 && X(0) < padL + plotW - 4 ? 1 : 0} />

            {/* curve */}
            <g clipPath={`url(#${clipId})`}>
              <path d={curvePath} fill="none" stroke="var(--ink)" strokeWidth={2.4} strokeLinecap="round" />
              {flat ? (
                <line x1={padL} y1={Y(step.fx)} x2={padL + plotW} y2={Y(step.fx)} stroke="var(--study-brick-ink)" strokeWidth={2.4} />
              ) : Math.abs(step.dfx) > 1e-9 ? (
                <line x1={X(v.xMin)} y1={Y(tyL)} x2={X(v.xMax)} y2={Y(tyR)} stroke="var(--accent-ink)" strokeWidth={2.1} />
              ) : null}
              {hasFiniteNext && nextInX && nextY !== null ? (
                <line
                  x1={X(nextValue)}
                  y1={Y(0)}
                  x2={X(nextValue)}
                  y2={Y(Math.max(v.yMin - 1, Math.min(v.yMax + 1, nextY)))}
                  stroke="var(--study-jade-ink)"
                  strokeWidth={1.4}
                  strokeDasharray="3 3"
                />
              ) : null}
            </g>

            {/* current point */}
            <circle cx={tangent.mx} cy={tangent.my} r={5.6} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={2} />
            <text
              x={tangent.mx + (tangent.mx > padL + plotW - 34 ? -9 : 9)}
              y={Math.max(top + 14, tangent.my - 9)}
              fontSize={14}
              fontWeight={600}
              fill="var(--ink)"
              textAnchor={tangent.mx > padL + plotW - 34 ? "end" : "start"}
              {...halo}
            >
              x{subOf(index)}
            </text>

            {/* intercept x_{k+1} */}
            {hasFiniteNext && nextInX ? (
              <g>
                <circle
                  cx={X(nextValue)}
                  cy={Y(0)}
                  r={4.8}
                  fill={step.status === "cycle" ? "var(--study-brick-ink)" : "var(--study-jade-ink)"}
                  stroke="var(--page-sheet)"
                  strokeWidth={1.8}
                />
                <text
                  x={X(nextValue)}
                  y={Y(0) + 17}
                  fontSize={14}
                  fontWeight={600}
                  fill={step.status === "cycle" ? "var(--study-brick-ink)" : "var(--study-jade-ink)"}
                  textAnchor={X(nextValue) < padL + 30 ? "start" : X(nextValue) > padL + plotW - 30 ? "end" : "middle"}
                  {...halo}
                >
                  {`x${kN} = ${n(nextValue, 3)}`}
                </text>
              </g>
            ) : null}

            {/* callout for terminal states */}
            {terminalLabel ? (
              <text
                x={padL + 8}
                y={top + 17}
                fontSize={14}
                fontWeight={600}
                fill={step.status === "converged" ? "var(--study-jade-ink)" : "var(--study-brick-ink)"}
                {...halo}
              >
                {terminalLabel}
              </text>
            ) : null}

            {/* off-view intercept note */}
            {hasFiniteNext && !nextInX ? (
              <text
                x={padL + plotW - 4}
                y={top + 17}
                fontSize={14}
                fontWeight={600}
                fill="var(--study-brick-ink)"
                textAnchor="end"
                {...halo}
              >
                {en ? `x${kN} = ${n(nextValue, 3)} is outside the view` : `x${kN} = ${n(nextValue, 3)} 超出视窗`}
              </text>
            ) : null}

            {/* tick labels */}
            <g fontSize={14} fill="var(--muted)">
              {ticks.y.map((value) => (
                <text key={`yt-${value}`} x={padL - 6} y={Y(value) + 5} textAnchor="end">
                  {tickText(value)}
                </text>
              ))}
              {xTicks.map((value) => (
                <text key={`xt-${value}`} x={X(value)} y={Y(0) + 17} textAnchor="middle">
                  {tickText(value)}
                </text>
              ))}
            </g>
          </svg>
        </div>
      </div>
    </InteractiveFrame>
    </div>
  );
}
