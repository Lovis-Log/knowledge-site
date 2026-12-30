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
  AREA_INTEGRANDS,
  CAMPUS_FN_IDS,
  REAL_FN_IDS,
  REFERENCE_START,
  analyzeArea,
  areaModeFor,
  areaPresetLabel,
  formatAreaNumber,
  formatSignedArea,
  type AreaFnId,
  type AreaIntegrand,
  type AreaRegion,
  type CampusFnId,
  type RealFnId,
} from "./area-rate-model";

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

const DEFAULTS = {
  campus: {
    quad: { a: -2, x: 0 },
    sin: { a: 0, x: 4 },
  },
  "real-analysis": {
    t2: { a: -1.5, x: 1 },
    jump: { a: 0, x: 0.5 },
  },
} as const;

const X_TICKS: Record<AreaFnId, Array<{ value: number; label: string }>> = {
  quad: [-2, -1, 0, 1, 2].map((value) => ({ value, label: String(value).replace("-", "−") })),
  sin: [
    { value: 0, label: "0" },
    { value: Math.PI / 2, label: "1.57" },
    { value: Math.PI, label: "3.14" },
    { value: (3 * Math.PI) / 2, label: "4.71" },
    { value: Math.PI * 2, label: "6.28" },
  ],
  t2: [-2, -1, 0, 1, 2].map((value) => ({ value, label: String(value).replace("-", "−") })),
  jump: [0, 0.25, 0.5, 0.75, 1].map((value) => ({ value, label: value === 0 || value === 1 ? String(value) : value.toFixed(2) })),
};

const Y_TICKS_F: Record<AreaFnId, number[]> = {
  quad: [-1, 0, 1, 2, 3],
  sin: [-1, 0, 1],
  t2: [0, 2, 4],
  jump: [0, 1],
};

const Y_TICKS_ACC: Record<AreaFnId, number[]> = {
  quad: [0, 1],
  sin: [0, 1, 2],
  t2: [-4, 0, 4],
  jump: [-0.5, 0, 0.5],
};

function fnTitle(fn: AreaIntegrand, lang: "zh" | "en") {
  if (fn.id === "quad") return "f(t) = t² − 1";
  if (fn.id === "sin") return "f(t) = sin t";
  if (fn.id === "t2") return "f(t) = t²";
  return lang === "en" ? "step: 0 (t < 0.5), 1 (t ≥ 0.5)" : "阶跃：t < 0.5 取 0，t ≥ 0.5 取 1";
}

export function AreaRateScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const mode = areaModeFor(sceneContext);
  const [fnId, setFnId] = useState<AreaFnId>(mode === "real-analysis" ? "t2" : "quad");
  const [a, setA] = useState<number>(mode === "real-analysis" ? DEFAULTS["real-analysis"].t2.a : DEFAULTS.campus.quad.a);
  const [x, setX] = useState<number>(mode === "real-analysis" ? DEFAULTS["real-analysis"].t2.x : DEFAULTS.campus.quad.x);
  const [wrapRef, width] = useStageWidth();
  const clipTopId = "ar-top-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipBotId = "ar-bot-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const fn = AREA_INTEGRANDS[fnId];
  const state = useMemo(
    () =>
      mode === "real-analysis"
        ? ({ mode: "real-analysis", fnId: fnId as RealFnId, a, x } as const)
        : ({ mode: "campus", fnId: fnId as CampusFnId, a, x } as const),
    [mode, fnId, a, x],
  );
  const analysis = useMemo(() => analyzeArea(state), [state]);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const switchFn = (id: AreaFnId) => {
    setFnId(id);
    if (mode === "real-analysis") {
      const d = DEFAULTS["real-analysis"][id as RealFnId];
      setA(d.a);
      setX(d.x);
    } else {
      const d = DEFAULTS.campus[id as CampusFnId];
      setA(d.a);
      setX(d.x);
    }
  };
  const reset = () => {
    if (mode === "real-analysis") {
      const d = DEFAULTS["real-analysis"][fnId as RealFnId];
      setA(d.a);
      setX(d.x);
    } else {
      const d = DEFAULTS.campus[fnId as CampusFnId];
      setA(d.a);
      setX(d.x);
    }
  };

  const d = (value: number, digits = 4) => formatAreaNumber(value, digits);
  const signed = (value: number, digits = 4) => formatSignedArea(value, digits);
  const slope = analysis.derivative.slope;
  const regionsZh = analysis.regions
    .filter((r) => Math.abs(r.value) > 1e-12)
    .map((r) => `[${d(r.from, 2)}, ${d(r.to, 2)}] ${signed(r.value)}`)
    .join("，");
  const regionsEn = analysis.regions
    .filter((r) => Math.abs(r.value) > 1e-12)
    .map((r) => `[${d(r.from, 2)}, ${d(r.to, 2)}] ${signed(r.value)}`)
    .join(", ");

  let probeText = "";
  if (mode === "campus") {
    const slopeWord = slope === null
      ? ""
      : slope < -1e-12
        ? en
          ? `F′(x) = f(x) = ${d(slope)} < 0: the tangent slopes down, so F decreases as x increases.`
          : `F′(x) = f(x) = ${d(slope)} < 0：切线斜率为负，上限增大时 F 下降。`
        : slope > 1e-12
          ? en
            ? `F′(x) = f(x) = ${d(slope)} > 0: the tangent slopes up, so F increases as x increases.`
            : `F′(x) = f(x) = ${d(slope)} > 0：切线斜率为正，上限增大时 F 上升。`
          : en
            ? `F′(x) = f(x) = 0: the tangent is horizontal.`
            : `F′(x) = f(x) = 0：切线水平。`;
    probeText = en
      ? `Signed area from a = ${d(a, 2)} to x = ${d(x, 2)}: ${regionsEn || "empty interval"}, net F(x) = ${d(analysis.value)}. ${slopeWord}`
      : `从 a = ${d(a, 2)} 到 x = ${d(x, 2)} 的带符号面积：${regionsZh || "区间为空"}，合计 F(x) = ${d(analysis.value)}。${slopeWord}`;
  } else if (fn.id === "t2") {
    probeText = en
      ? `F(x) = ∫ₐˣ t² dt differs from F₀(x) = ∫₀ˣ t² dt by the constant ${signed(analysis.reference?.gap ?? 0)}. Both derivatives equal f(x) = x² = ${d(slope ?? 0)} at x = ${d(x, 2)}; t² is continuous, so F′(x) = f(x) holds everywhere.`
      : `F(x) = ∫ₐˣ t² dt 与基准 F₀(x) = ∫₀ˣ t² dt 只差常数 ${signed(analysis.reference?.gap ?? 0)}。在 x = ${d(x, 2)} 处两条切线斜率都等于 f(x) = x² = ${d(slope ?? 0)}；t² 连续，所以处处有 F′(x) = f(x)。`;
  } else if (!analysis.derivative.exists) {
    probeText = en
      ? `At x = ${d(x, 2)} the integrand jumps: F is still continuous, but the left slope is ${d(analysis.derivative.left)} and the right slope is ${d(analysis.derivative.right)}, so F′(x) does not exist.`
      : `x = ${d(x, 2)} 是被积函数的跳跃点：F 仍然连续，但左导数为 ${d(analysis.derivative.left)}、右导数为 ${d(analysis.derivative.right)}，不相等，所以 F′(x) 不存在。`;
  } else {
    probeText = en
      ? `At x = ${d(x, 2)} the integrand is continuous (value ${d(slope ?? 0)}), so F′(x) = f(x) = ${d(slope ?? 0)}. At the jump x = 0.5 the accumulation is continuous but not differentiable; changing the start a only shifts F by the constant ${signed(analysis.reference?.gap ?? 0)}.`
      : `x = ${d(x, 2)} 处被积函数连续（取值 ${d(slope ?? 0)}），所以 F′(x) = f(x) = ${d(slope ?? 0)}。在跳跃点 x = 0.5 处累积函数连续但不可导；改变起点 a 只让 F 上下平移常数 ${signed(analysis.reference?.gap ?? 0)}。`;
  }
  const readoutText = mode === "campus"
    ? en
      ? `F(x) = ${d(analysis.value)} · F′(x) = f(x) = ${d(slope ?? 0)} · positive ${signed(analysis.positiveTotal)} · negative ${signed(analysis.negativeTotal)}`
      : `F(x) = ${d(analysis.value)} · F′(x) = f(x) = ${d(slope ?? 0)} · 正面积 ${signed(analysis.positiveTotal)} · 负面积 ${signed(analysis.negativeTotal)}`
    : en
      ? `F(x) = ${d(analysis.value)} · F₀(x) = ${d(analysis.reference?.value ?? 0)} · F(x) − F₀(x) = ${signed(analysis.reference?.gap ?? 0)} · f(x) = ${d(slope ?? 0)}`
      : `F(x) = ${d(analysis.value)} · F₀(x) = ${d(analysis.reference?.value ?? 0)} · F(x) − F₀(x) = ${signed(analysis.reference?.gap ?? 0)} · f(x) = ${d(slope ?? 0)}`;

  // ---------- layout ----------
  const compact = width < 440;
  const padL = compact ? 40 : 48;
  const padR = compact ? 12 : 16;
  const top = compact ? 26 : 28;
  const bottom = 30;
  const panelH = compact ? 114 : 128;
  const gap = compact ? 36 : 38;
  const height = top + panelH * 2 + gap + bottom;
  const plotW = Math.max(140, width - padL - padR);
  const bottomTop = top + panelH + gap;
  const [domMin, domMax] = fn.domain;
  const X = (value: number) => padL + ((value - domMin) / (domMax - domMin)) * plotW;
  const Yf = (value: number) => top + ((fn.viewF.yMax - value) / (fn.viewF.yMax - fn.viewF.yMin)) * panelH;
  const Ya = (value: number) => bottomTop + ((fn.viewAcc.yMax - value) / (fn.viewAcc.yMax - fn.viewAcc.yMin)) * panelH;

  const N = 200;
  const fCurvePath = fn.continuous
    ? Array.from({ length: N + 1 }, (_, i) => {
        const t = domMin + ((domMax - domMin) * i) / N;
        return `${i === 0 ? "M" : "L"}${X(t).toFixed(1)} ${Yf(fn.f(t)).toFixed(1)}`;
      }).join(" ")
    : "";
  const accValueAt = (t: number) => fn.F(t) - fn.F(a);
  const refValueAt = (t: number) => fn.F(t) - fn.F(REFERENCE_START);
  const accPath = Array.from({ length: N + 1 }, (_, i) => {
    const t = domMin + ((domMax - domMin) * i) / N;
    return `${i === 0 ? "M" : "L"}${X(t).toFixed(1)} ${Ya(accValueAt(t)).toFixed(1)}`;
  }).join(" ");
  const refPath = mode === "real-analysis"
    ? Array.from({ length: N + 1 }, (_, i) => {
        const t = domMin + ((domMax - domMin) * i) / N;
        return `${i === 0 ? "M" : "L"}${X(t).toFixed(1)} ${Ya(refValueAt(t)).toFixed(1)}`;
      }).join(" ")
    : "";

  const regionPath = (region: AreaRegion) => {
    const K = 36;
    const baseline = Yf(0);
    const pts: string[] = [`M${X(region.from).toFixed(1)} ${baseline.toFixed(1)}`];
    const span = region.to - region.from;
    for (let i = 0; i <= K; i++) {
      const t = region.from + (span * i) / K;
      const probeT = i === 0 ? region.from + span * 1e-7 : i === K ? region.to - span * 1e-7 : t;
      const raw = fn.f(probeT);
      const yScreen = Math.max(top, Math.min(top + panelH, Yf(raw)));
      pts.push(`L${X(t).toFixed(1)} ${yScreen.toFixed(1)}`);
    }
    pts.push(`L${X(region.to).toFixed(1)} ${baseline.toFixed(1)} Z`);
    return pts.join(" ");
  };

  const halo = {
    stroke: "var(--page-sheet)",
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
  };

  const slopeColor = slope === null || slope === undefined
    ? "var(--study-brick-ink)"
    : slope < -1e-12
      ? "var(--study-brick-ink)"
      : slope > 1e-12
        ? "var(--study-jade-ink)"
        : "var(--accent-ink)";

  // bottom-panel tangent endpoints (data space)
  const tangentOn = (base: number, s: number) => {
    const y1 = base + s * (domMin - x);
    const y2 = base + s * (domMax - x);
    return { x1: X(domMin), y1: Ya(y1), x2: X(domMax), y2: Ya(y2) };
  };
  const tangent = analysis.derivative.exists && slope !== null ? tangentOn(analysis.value, slope) : null;
  const refTangent = mode === "real-analysis" && analysis.derivative.exists && slope !== null && analysis.reference
    ? tangentOn(analysis.reference.value, slope)
    : null;
  const cornerExists = !analysis.derivative.exists;

  // gap annotation for the real-analysis comparison
  const gapValue = analysis.reference?.gap ?? 0;
  const annT = (() => {
    if (mode !== "real-analysis") return domMax;
    const cand = domMax - (domMax - domMin) * 0.14;
    return Math.abs(X(cand) - X(x)) < 26 ? domMin + (domMax - domMin) * 0.14 : cand;
  })();
  const annY1 = Ya(accValueAt(annT));
  const annY2 = Ya(refValueAt(annT));

  const aX = X(a);
  const xX = X(x);
  const edgeAnchor = (px: number): "start" | "middle" | "end" =>
    px < padL + 30 ? "start" : px > padL + plotW - 30 ? "end" : "middle";
  let aLabelAnchor: "start" | "middle" | "end" = edgeAnchor(aX);
  let xLabelAnchor: "start" | "middle" | "end" = edgeAnchor(xX);
  if (Math.abs(xX - aX) < 72) {
    if (aX <= xX) {
      aLabelAnchor = aX - padL < 62 ? "start" : "end";
      xLabelAnchor = padL + plotW - xX < 62 ? "end" : "start";
    } else {
      aLabelAnchor = padL + plotW - aX < 62 ? "end" : "start";
      xLabelAnchor = xX - padL < 62 ? "start" : "end";
    }
  }

  const activeIds: readonly AreaFnId[] = mode === "real-analysis" ? REAL_FN_IDS : CAMPUS_FN_IDS;
  const range = { min: domMin, max: domMax, step: 0.05 };
  const aRange = fn.id === "jump" ? { min: 0, max: 1, step: 0.05 } : { min: domMin, max: domMax, step: 0.05 };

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
        mode === "real-analysis"
          ? { zh: "改变积分起点：导数相同，只差常数", en: "Shift the starting point: same derivative, different constant" }
          : { zh: "拖动上限，面积与累积函数的切线同步变化", en: "Move the upper limit: signed area and tangent together" }
      }
      inline
      stageHeight="auto"
      headerControls={
        <>
          {mode === "real-analysis" ? (
            <label className={frameStyles.sliderLabel}>
              <span>
                <UiText zh="积分起点 a" en="Start a" />
              </span>
              <input
                type="range"
                className={frameStyles.slider}
                style={{ "--pct": pct(a, aRange.min, aRange.max) } as CSSProperties}
                min={aRange.min}
                max={aRange.max}
                step={aRange.step}
                value={a}
                onChange={(event) => setA(Number(event.target.value))}
                {...uiLabel("调节积分起点 a", "Adjust integration start a")}
              />
              <span className={styles.sliderValue}>{d(a, 2)}</span>
            </label>
          ) : null}
          <label className={frameStyles.sliderLabel}>
            <span>
              <UiText zh="上限 x" en="Upper limit x" />
            </span>
            <input
              type="range"
              className={frameStyles.slider}
              style={{ "--pct": pct(x, range.min, range.max) } as CSSProperties}
              min={range.min}
              max={range.max}
              step={range.step}
              value={x}
              onChange={(event) => setX(Number(event.target.value))}
              {...uiLabel("调节积分上限 x", "Adjust upper limit x")}
            />
            <span className={styles.sliderValue}>{d(x, 2)}</span>
          </label>
          <button type="button" className={frameStyles.btn} onClick={reset}>
            <UiText zh="重置" en="Reset" />
          </button>
        </>
      }
      toolbar={
        <div className={frameStyles.btnGroup} role="group" {...uiLabel("选择被积函数", "Choose integrand")}>
          {activeIds.map((id) => (
            <button
              key={id}
              type="button"
              className={frameStyles.btn}
              aria-pressed={fnId === id}
              onClick={() => switchFn(id)}
            >
              {en
                ? id === "quad"
                  ? "t² − 1 on [−2, 2]"
                  : id === "sin"
                    ? "sin t on [0, 2π]"
                    : id === "t2"
                      ? "t² (continuous)"
                      : "step at 0.5 (jump)"
                : areaPresetLabel(id, "zh")}
            </button>
          ))}
        </div>
      }
      probe={<span className={styles.note}>{probeText}</span>}
      readout={<span className={styles.readoutText}>{readoutText}</span>}
      announcement={probeText}
    >
      <div className={styles.stageInner}>
        <div className={styles.legend} aria-hidden="true">
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatch} />
            {fnTitle(fn, en ? "en" : "zh")}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-jade-ink)" }}>
            <span className={styles.swatchBox} />
            {en ? "positive signed area" : "正面积"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-brick-ink)" }}>
            <span className={styles.swatchBox} />
            {en ? "negative signed area" : "负面积"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatch} />
            {mode === "real-analysis" ? (en ? "F(x) with start a" : "以 a 为起点的 F(x)") : en ? "accumulation F(x)" : "累积函数 F(x)"}
          </span>
          {mode === "real-analysis" ? (
            <span className={styles.legendItem} style={{ color: "var(--muted)" }}>
              <span className={styles.swatchDash} />
              {en ? "reference F₀(x), start 0" : "基准 F₀(x)，起点 0"}
            </span>
          ) : null}
          <span className={styles.legendItem} style={{ color: "var(--accent-ink)" }}>
            <span className={styles.swatchDash} />
            {en ? "x and a" : "上限 x 与起点 a"}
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
              <clipPath id={clipTopId}>
                <rect x={padL} y={top} width={plotW} height={panelH} />
              </clipPath>
              <clipPath id={clipBotId}>
                <rect x={padL} y={bottomTop} width={plotW} height={panelH} />
              </clipPath>
            </defs>

            {/* ---------- top panel: integrand and signed area ---------- */}
            <g>
              <g stroke="var(--rule)" strokeWidth={1}>
                {Y_TICKS_F[fn.id].map((value) => (
                  <line key={`fyg-${value}`} x1={padL} y1={Yf(value)} x2={padL + plotW} y2={Yf(value)} />
                ))}
                {X_TICKS[fn.id].filter((tick) => tick.value !== 0).map((tick) => (
                  <line key={`fxg-${tick.value}`} x1={X(tick.value)} y1={top} x2={X(tick.value)} y2={top + panelH} />
                ))}
              </g>
              {/* signed regions */}
              <g clipPath={`url(#${clipTopId})`}>
                {analysis.regions
                  .filter((region) => Math.abs(region.value) > 1e-12)
                  .map((region, index) => (
                    <path
                      key={`rg-${index}`}
                      d={regionPath(region)}
                      fill={
                        region.value >= 0
                          ? "color-mix(in srgb, var(--study-jade-ink) 24%, transparent)"
                          : "color-mix(in srgb, var(--study-brick-ink) 24%, transparent)"
                      }
                    />
                  ))}
              </g>
              {/* axes */}
              <line x1={padL} y1={Yf(0)} x2={padL + plotW} y2={Yf(0)} stroke="var(--muted)" strokeWidth={1.3} />
              <line x1={padL} y1={top} x2={padL} y2={Yf(0)} stroke="var(--muted)" strokeWidth={1.3} />
              {/* curve f */}
              <g clipPath={`url(#${clipTopId})`}>
                {fn.continuous ? (
                  <path d={fCurvePath} fill="none" stroke="var(--ink)" strokeWidth={2.4} strokeLinecap="round" />
                ) : (
                  <>
                    <line x1={X(domMin)} y1={Yf(0)} x2={X(0.5)} y2={Yf(0)} stroke="var(--ink)" strokeWidth={2.4} />
                    <line x1={X(0.5)} y1={Yf(1)} x2={X(domMax)} y2={Yf(1)} stroke="var(--ink)" strokeWidth={2.4} />
                    <line x1={X(0.5)} y1={Yf(0)} x2={X(0.5)} y2={Yf(1)} stroke="var(--muted)" strokeWidth={1.1} strokeDasharray="3 3" />
                    <circle cx={X(0.5)} cy={Yf(0)} r={4} fill="var(--page-sheet)" stroke="var(--ink)" strokeWidth={1.8} />
                    <circle cx={X(0.5)} cy={Yf(1)} r={4} fill="var(--ink)" />
                  </>
                )}
              </g>
              {/* vertical lines for a and x across the top panel */}
              <line x1={aX} y1={top} x2={aX} y2={top + panelH} stroke="var(--accent-ink)" strokeWidth={1.3} strokeDasharray="4 4" opacity={0.75} />
              <line x1={xX} y1={top} x2={xX} y2={top + panelH} stroke="var(--accent-ink)" strokeWidth={1.6} />
              {/* area labels */}
              {analysis.regions
                .filter((region) => Math.abs(region.value) > 1e-12)
                .map((region, index) => {
                  const mid = (region.from + region.to) / 2;
                  const val = fn.f(mid);
                  const widthPx = Math.abs(X(region.to) - X(region.from));
                  const heightPx = Math.abs(Yf(val) - Yf(0));
                  if (widthPx < 34 || heightPx < 14) return null;
                  const cx = (X(region.from) + X(region.to)) / 2;
                  const cy = (Yf(0) + Yf(val)) / 2 + 5;
                  return (
                    <text
                      key={`rl-${index}`}
                      x={cx}
                      y={cy}
                      fontSize={14}
                      fontWeight={600}
                      fill={region.value >= 0 ? "var(--study-jade-ink)" : "var(--study-brick-ink)"}
                      textAnchor="middle"
                      {...halo}
                    >
                      {signed(region.value, 3)}
                    </text>
                  );
                })}
              {/* point on f at x */}
              <circle
                cx={xX}
                cy={Yf(fn.f(x))}
                r={4.8}
                fill={slope !== null && slope < -1e-12 ? "var(--study-brick-ink)" : slope !== null && slope > 1e-12 ? "var(--study-jade-ink)" : "var(--accent-ink)"}
                stroke="var(--page-sheet)"
                strokeWidth={1.8}
              />
              {/* top margin labels for a and x */}
              <g fontSize={14} fontWeight={600} fill="var(--muted)" {...halo}>
                <text x={aX} y={top - 9} textAnchor={aLabelAnchor}>
                  {`a = ${d(a, 2)}`}
                </text>
                <text x={xX} y={top - 9} textAnchor={xLabelAnchor} fill="var(--accent-ink)">
                  {`x = ${d(x, 2)}`}
                </text>
              </g>
              <g fontSize={14} fill="var(--muted)">
                {Y_TICKS_F[fn.id].map((value) => (
                  <text key={`fyt-${value}`} x={padL - 6} y={Yf(value) + 5} textAnchor="end">
                    {String(value).replace("-", "−")}
                  </text>
                ))}
              </g>
            </g>

            {/* ---------- bottom panel: accumulation function and tangent ---------- */}
            <g>
              <g stroke="var(--rule)" strokeWidth={1}>
                {Y_TICKS_ACC[fn.id].map((value) => (
                  <line key={`ayg-${value}`} x1={padL} y1={Ya(value)} x2={padL + plotW} y2={Ya(value)} />
                ))}
                {X_TICKS[fn.id].filter((tick) => tick.value !== 0).map((tick) => (
                  <line key={`axg-${tick.value}`} x1={X(tick.value)} y1={bottomTop} x2={X(tick.value)} y2={bottomTop + panelH} />
                ))}
              </g>
              <line x1={padL} y1={Ya(0)} x2={padL + plotW} y2={Ya(0)} stroke="var(--muted)" strokeWidth={1.3} />
              <line x1={padL} y1={bottomTop} x2={padL} y2={Ya(0)} stroke="var(--muted)" strokeWidth={1.3} />
              <g clipPath={`url(#${clipBotId})`}>
                {mode === "real-analysis" ? (
                  <path d={refPath} fill="none" stroke="var(--muted)" strokeWidth={1.8} strokeDasharray="6 4" />
                ) : null}
                <path d={accPath} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinecap="round" />
                {refTangent ? (
                  <line x1={refTangent.x1} y1={refTangent.y1} x2={refTangent.x2} y2={refTangent.y2} stroke="var(--muted)" strokeWidth={1.8} strokeDasharray="5 4" />
                ) : null}
                {tangent ? (
                  <line x1={tangent.x1} y1={tangent.y1} x2={tangent.x2} y2={tangent.y2} stroke={slopeColor} strokeWidth={2.2} />
                ) : null}
                {cornerExists ? (
                  <>
                    <line
                      x1={X(x)}
                      y1={Ya(analysis.value)}
                      x2={X(domMin)}
                      y2={Ya(analysis.value + analysis.derivative.left * (domMin - x))}
                      stroke="var(--study-brick-ink)"
                      strokeWidth={2.1}
                    />
                    <line
                      x1={X(x)}
                      y1={Ya(analysis.value)}
                      x2={X(domMax)}
                      y2={Ya(analysis.value + analysis.derivative.right * (domMax - x))}
                      stroke="var(--study-jade-ink)"
                      strokeWidth={2.1}
                    />
                  </>
                ) : null}
              </g>
              {/* vertical guide across both panels at x (and a) */}
              <line x1={xX} y1={top} x2={xX} y2={bottomTop + panelH} stroke="var(--accent-ink)" strokeWidth={1.4} strokeDasharray="6 4" opacity={0.8} />
              <line x1={aX} y1={top} x2={aX} y2={bottomTop + panelH} stroke="var(--accent-ink)" strokeWidth={1.1} strokeDasharray="2 4" opacity={0.55} />
              {/* start point */}
              <circle cx={aX} cy={Ya(0)} r={4} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={1.6} />
              {/* current point */}
              <circle cx={xX} cy={Ya(analysis.value)} r={5.2} fill={slopeColor} stroke="var(--page-sheet)" strokeWidth={2} />
              {/* gap arrow for the real-analysis comparison */}
              {mode === "real-analysis" && Math.abs(annY1 - annY2) > 6 ? (
                <g stroke="var(--muted)" strokeWidth={1.4}>
                  <line x1={X(annT)} y1={annY1} x2={X(annT)} y2={annY2} />
                  <circle cx={X(annT)} cy={annY1} r={2.5} fill="var(--muted)" />
                  <circle cx={X(annT)} cy={annY2} r={2.5} fill="var(--muted)" />
                </g>
              ) : null}
              {mode === "real-analysis" ? (
                <text
                  x={padL + 8}
                  y={bottomTop + 15}
                  fontSize={14}
                  fontWeight={600}
                  fill={Math.abs(gapValue) < 1e-12 ? "var(--muted)" : "var(--accent-ink)"}
                  {...halo}
                >
                  {Math.abs(gapValue) < 1e-12
                    ? en ? "C = 0: curves coincide" : "C = 0：两条曲线重合"
                    : en ? `constant C = ${signed(gapValue)}` : `常数 C = ${signed(gapValue)}`}
                </text>
              ) : null}
              {cornerExists ? (
                <g fontSize={14} fontWeight={600} fill="var(--study-brick-ink)" {...halo}>
                  <text x={xX} y={bottomTop + 15} textAnchor={xX > padL + plotW - 70 ? "end" : "start"} dx={xX > padL + plotW - 70 ? -6 : 6}>
                    {en ? "F′(x) does not exist" : "F′(x) 不存在"}
                  </text>
                  <text x={X(domMin) + 8} y={bottomTop + panelH - 6} fill="var(--study-brick-ink)">
                    {`${en ? "left slope" : "左导数"} ${d(analysis.derivative.left, 0)}`}
                  </text>
                  <text x={padL + plotW - 6} y={bottomTop + panelH - 6} textAnchor="end" fill="var(--study-jade-ink)">
                    {`${en ? "right slope" : "右导数"} ${d(analysis.derivative.right, 0)}`}
                  </text>
                </g>
              ) : null}
              {/* bottom panel title + ticks */}
              <g fontSize={14} fill="var(--muted)">
                {Y_TICKS_ACC[fn.id].map((value) => (
                  <text key={`ayt-${value}`} x={padL - 6} y={Ya(value) + 5} textAnchor="end">
                    {String(value).replace("-", "−")}
                  </text>
                ))}
                {X_TICKS[fn.id].map((tick) => (
                  <text key={`axt-${tick.value}`} x={X(tick.value)} y={Ya(0) + 16} textAnchor="middle">
                    {tick.label}
                  </text>
                ))}
              </g>
              <g fontSize={14} fontWeight={600} fill="var(--muted)" {...halo}>
                <text x={padL + 2} y={bottomTop - 9}>
                  {mode === "real-analysis"
                    ? en ? "F(x) solid vs F₀(x) dashed" : "F(x)（实线）与 F₀(x)（虚线）"
                    : en ? "F(x) and its tangent" : "变上限函数 F(x) 与切线"}
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </InteractiveFrame>
    </div>
  );
}
