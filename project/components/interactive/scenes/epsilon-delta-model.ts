import type { SceneSnapshot } from "../types";

/* Pure model for the ε–δ scene (campus-mathematical-analysis/06-limits-of-functions).
   f(x) = e^x for x ≠ 0, with a separately chosen value at the excluded centre x = 0.
   Limit candidate A = 1 at x₀ = 0; the sharp bound is δ*(ε) = min{ln(1 + ε), −ln(1 − ε)} = ln(1 + ε). */

export type CenterMode = "one" | "shifted" | "undefined";

export type EpsilonDeltaState = {
  eps: number;
  delta: number;
  center: CenterMode;
};

export type SamplePoint = { x: number; error: number; inBand: boolean };

export type Counterexample = { x: number; error: number; side: "left" | "right" };

export type EpsilonDeltaAnalysis = {
  eps: number;
  delta: number;
  limit: number;
  band: { low: number; high: number };
  rightWidth: number;
  leftWidth: number;
  analyticDelta: number;
  bindingSide: "left" | "right";
  admissible: boolean;
  counterexample: Counterexample | null;
  sample: { count: number; maxError: number; atX: number; outside: number };
  center: {
    mode: CenterMode;
    value: number | undefined;
    deviation: number | undefined;
    inBand: boolean;
    excluded: true;
  };
};

export const LIMIT_X = 0;
export const LIMIT_VALUE = 1;

export const EPSILON_MIN = 0.05;
export const EPSILON_MAX = 0.8;
export const EPSILON_STEP = 0.01;
export const DELTA_MIN = 0.02;
export const DELTA_MAX = 0.6;
export const DELTA_STEP = 0.01;
export const SAMPLE_PER_SIDE = 240;

export const SHIFTED_CENTER = 1.5;

export const DEFAULT_EPSILON_DELTA_STATE: EpsilonDeltaState = {
  eps: 0.2,
  delta: 0.3,
  center: "shifted",
};

export const CENTER_MODES: readonly CenterMode[] = ["one", "shifted", "undefined"];

function assertEpsilon(eps: number) {
  if (!Number.isFinite(eps) || eps <= 0 || eps >= 1) {
    throw new RangeError("ε must lie strictly between 0 and 1 so that ln(1 − ε) is defined");
  }
}

function assertDelta(delta: number) {
  if (!Number.isFinite(delta) || delta <= 0) {
    throw new RangeError("δ must be a positive finite number");
  }
}

/** Right half-width of the value band around A = 1 on e^x: ln(1 + ε). */
export function rightWidth(eps: number): number {
  assertEpsilon(eps);
  return Math.log1p(eps);
}

/** Left half-width of the value band around A = 1 on e^x: −ln(1 − ε). */
export function leftWidth(eps: number): number {
  assertEpsilon(eps);
  return -Math.log1p(-eps);
}

/** Largest admissible δ for a fixed ε: min{ln(1 + ε), −ln(1 − ε)} = ln(1 + ε). */
export function analyticDelta(eps: number): number {
  assertEpsilon(eps);
  return Math.min(rightWidth(eps), leftWidth(eps));
}

/** Which side of the asymmetric band is reached first as x moves away from 0. */
export function bindingSide(eps: number): "left" | "right" {
  assertEpsilon(eps);
  return rightWidth(eps) <= leftWidth(eps) ? "right" : "left";
}

export function valueBand(eps: number): { low: number; high: number } {
  assertEpsilon(eps);
  return { low: LIMIT_VALUE - eps, high: LIMIT_VALUE + eps };
}

export function centerValue(mode: CenterMode): number | undefined {
  if (mode === "one") return LIMIT_VALUE;
  if (mode === "shifted") return SHIFTED_CENTER;
  return undefined;
}

/** |e^x − 1| computed accurately near 0. */
export function deviationAt(x: number): number {
  return Math.abs(Math.expm1(x));
}

/**
 * A concrete counterexample inside 0 < |x| < δ, or null when δ ≤ δ*(ε).
 * When δ > δ*(ε) the boundary distance δ* is exceeded by d, so the error strictly exceeds ε.
 */
export function findCounterexample(eps: number, delta: number): Counterexample | null {
  assertEpsilon(eps);
  assertDelta(delta);
  const sharp = analyticDelta(eps);
  if (delta <= sharp) return null;
  const side = bindingSide(eps);
  const d = sharp + (delta - sharp) * 0.75;
  const x = side === "right" ? d : -d;
  return { x, error: deviationAt(x), side };
}

/** Deterministic punctured-neighbourhood sampling; x = 0 is never sampled. */
export function samplePunctured(
  eps: number,
  delta: number,
  perSide = SAMPLE_PER_SIDE,
): { points: SamplePoint[]; count: number; maxError: number; atX: number; outside: number } {
  assertEpsilon(eps);
  assertDelta(delta);
  if (!Number.isInteger(perSide) || perSide < 1) throw new RangeError("perSide must be a positive integer");
  const band = valueBand(eps);
  const points: SamplePoint[] = [];
  let maxError = -1;
  let atX = 0;
  let outside = 0;
  for (let k = 1; k <= perSide; k++) {
    const x = (delta * k) / (perSide + 1);
    for (const sx of [-x, x]) {
      const error = deviationAt(sx);
      const inBand = error < eps;
      if (!inBand) outside += 1;
      if (error > maxError) {
        maxError = error;
        atX = sx;
      }
      points.push({ x: sx, error, inBand });
    }
  }
  return { points, count: points.length, maxError, atX, outside };
}

export function analyzeEpsilonDelta(
  eps: number,
  delta: number,
  center: CenterMode = DEFAULT_EPSILON_DELTA_STATE.center,
): EpsilonDeltaAnalysis {
  assertEpsilon(eps);
  assertDelta(delta);
  const sharp = analyticDelta(eps);
  const side = bindingSide(eps);
  const sample = samplePunctured(eps, delta);
  const value = centerValue(center);
  const deviation = value === undefined ? undefined : Math.abs(value - LIMIT_VALUE);
  return {
    eps,
    delta,
    limit: LIMIT_VALUE,
    band: valueBand(eps),
    rightWidth: rightWidth(eps),
    leftWidth: leftWidth(eps),
    analyticDelta: sharp,
    bindingSide: side,
    admissible: delta <= sharp,
    counterexample: findCounterexample(eps, delta),
    sample: { count: sample.count, maxError: sample.maxError, atX: sample.atX, outside: sample.outside },
    center: {
      mode: center,
      value,
      deviation,
      inBand: deviation !== undefined && deviation < eps,
      excluded: true,
    },
  };
}

export function formatNumber(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  const threshold = 0.5 * 10 ** -digits;
  const rounded = Math.abs(value) < threshold ? 0 : value;
  return rounded.toFixed(digits).replace("-", "−");
}

type Lang = "zh" | "en";

function localized(lang: Lang, zh: string, en: string) {
  return lang === "en" ? en : zh;
}

/** Server snapshot for the static first frame and the no-script fallback. */
export function epsilonDeltaSnapshot(
  state: EpsilonDeltaState = DEFAULT_EPSILON_DELTA_STATE,
  lang: Lang = "zh",
): SceneSnapshot {
  const result = analyzeEpsilonDelta(state.eps, state.delta, state.center);
  const d = (value: number) => formatNumber(value, 4);
  const band = `(${d(result.band.low)}, ${d(result.band.high)})`;
  const counter = result.counterexample;
  const centerDefined = result.center.value !== undefined;
  const centerText = localized(
    lang,
    centerDefined
      ? `f(0) = ${d(result.center.value!)}，偏差 ${d(result.center.deviation!)}`
      : "f(0) 无定义",
    centerDefined
      ? `f(0) = ${d(result.center.value!)}, deviation ${d(result.center.deviation!)}`
      : "f(0) is undefined",
  );
  const verdict = result.admissible
    ? localized(lang, "合格：去心邻域全部落在值带内", "Valid: the punctured neighborhood stays inside the band")
    : localized(lang, "太大：去心邻域内有反例点", "Too large: a counterexample lies in the punctured neighborhood");
  const title = localized(lang, "去心邻域里有没有反例点？", "Is there a counterexample in the punctured neighborhood?");
  const takeaway = result.admissible
    ? localized(
        lang,
        `ε = ${d(result.eps)} 时解析界 δ* = ln(1 + ε) = ${d(result.analyticDelta)}；δ = ${d(result.delta)} 没有越过它，去心邻域内所有点都严格落在值带内。中心点 x = 0 不参与判定。`,
        `For ε = ${d(result.eps)} the sharp bound is δ* = ln(1 + ε) = ${d(result.analyticDelta)}; δ = ${d(result.delta)} does not exceed it, so every point of the punctured neighborhood lies strictly inside the band. The centre x = 0 is excluded.`,
      )
    : localized(
        lang,
        `ε = ${d(result.eps)} 时解析界 δ* = ln(1 + ε) = ${d(result.analyticDelta)}；δ = ${d(result.delta)} 越过它，x = ${d(counter!.x)} 处误差 ${d(counter!.error)} ≥ ε。中心点 x = 0 不参与判定。`,
        `For ε = ${d(result.eps)} the sharp bound is δ* = ln(1 + ε) = ${d(result.analyticDelta)}; δ = ${d(result.delta)} exceeds it, and at x = ${d(counter!.x)} the error ${d(counter!.error)} is at least ε. The centre x = 0 is excluded.`,
      );

  const rows = lang === "en"
    ? [
        ["Fixed tolerance", `ε = ${d(result.eps)}, band ${band}`, "Require |eˣ − 1| < ε whenever 0 < |x| < δ"],
        ["Sharp bound", `δ* = ln(1 + ε) = ${d(result.analyticDelta)}`, `Right side binds first; left width −ln(1 − ε) = ${d(result.leftWidth)} is wider`],
        ["Radius δ", `δ = ${d(result.delta)} ${result.admissible ? "≤ δ*, valid" : "> δ*, too large"}`, verdict],
        [
          "Counterexample",
          counter ? `x = ${d(counter.x)}, error ${d(counter.error)}` : "None (δ does not exceed the sharp bound)",
          counter ? `Error ≥ ε = ${d(result.eps)} while 0 < |x| < δ` : "A counterexample can only appear beyond δ*",
        ],
        ["Centre x = 0", centerText, "Outside 0 < |x|; its value never changes the verdict"],
        ["Sampling check", `${result.sample.count} punctured points, max error ${d(result.sample.maxError)}`, "Sampling only checks; the analytic bound gives the conclusion"],
      ]
    : [
        ["固定容差", `ε = ${d(result.eps)}，值带 ${band}`, "要求 0 < |x| < δ 时 |eˣ − 1| < ε"],
        ["解析界", `δ* = ln(1 + ε) = ${d(result.analyticDelta)}`, `右边界先到；左宽 −ln(1 − ε) = ${d(result.leftWidth)} 更宽`],
        ["邻域半径", `δ = ${d(result.delta)} ${result.admissible ? "≤ δ*，合格" : "> δ*，太大"}`, verdict],
        [
          "反例点",
          counter ? `x = ${d(counter.x)}，|eˣ − 1| = ${d(counter.error)}` : "无（δ 未超过解析界）",
          counter ? `误差 ≥ ε = ${d(result.eps)}，且 0 < |x| < δ` : "越过解析界才可能出现反例",
        ],
        ["中心点", centerText, "不在 0 < |x| 内，取任何值都不改变判定"],
        ["采样核对", `去心邻域 ${result.sample.count} 点，最大误差 ${d(result.sample.maxError)}`, "数值采样只作核对，结论由解析界给出"],
      ];

  return { scene: "epsilon-delta", title, takeaway, rows };
}
