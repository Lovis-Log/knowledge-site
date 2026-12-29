import type { SceneContext, SceneSnapshot } from "../types";

/* Pure model for the Lagrange mean value theorem scene.
   It serves three chapters through context-selected presets:
   - campus-mathematical-analysis/15-mean-value-theorems-and-lhopital: f(x) = x³ − 3x on [a, b]
   - 3b1b-essence-of-calculus/09-average-value-and-slope: F(x) = −cos x on [a, b] (F′ = sin x)
   - mit-real-analysis/17-mean-value-taylor: hypothesis / counterexample comparison. */

export type MeanPresetId = "campus" | "average-slope" | "real-analysis";
export type RealMode = "ok" | "fail" | "still";

export type MeanState =
  | { preset: "campus"; a: number; b: number }
  | { preset: "average-slope"; a: number; b: number }
  | { preset: "real-analysis"; mode: RealMode; b: number };

export type Curve = {
  g: (x: number) => number;
  /** Derivative, or null at an interior point where it fails to exist. */
  dg: (x: number) => number | null;
  corner: number | null;
  continuous: boolean;
  view: { xMin: number; xMax: number; yMin: number; yMax: number; sampleMin: number; sampleMax: number };
};

export type ParallelAnalysis = {
  preset: MeanPresetId;
  mode: RealMode | null;
  a: number;
  b: number;
  ga: number;
  gb: number;
  slope: number;
  points: number[];
  continuous: boolean;
  differentiable: boolean;
  corner: number | null;
  /** For the average-slope preset: the average value of the derivative equals the chord slope. */
  average: number | null;
};

export const MEAN_RANGES = {
  campus: { min: -2.2, max: 2.2, step: 0.05, minGap: 0.2 },
  averageSlope: { aMin: 0, aMax: Math.PI / 2, bMin: Math.PI / 2, bMax: Math.PI, step: Math.PI / 120 },
  realB: {
    ok: { min: 0.5, max: 2.5, step: 0.05 },
    fail: { min: 0.2, max: 2.5, step: 0.05 },
    still: { min: 0.5, max: 2.5, step: 0.05 },
  },
} as const;

export const DEFAULT_MEAN_STATES: Record<MeanPresetId, MeanState> = {
  campus: { preset: "campus", a: -2, b: 2 },
  "average-slope": { preset: "average-slope", a: 0, b: Math.PI },
  "real-analysis": { preset: "real-analysis", mode: "fail", b: 1 },
};

const CAMPUS_CURVE: Curve = {
  g: (x) => x * x * x - 3 * x,
  dg: (x) => 3 * x * x - 3,
  corner: null,
  continuous: true,
  view: { xMin: -2.45, xMax: 2.45, yMin: -5.2, yMax: 5.2, sampleMin: -2.2, sampleMax: 2.2 },
};

const AVERAGE_CURVE: Curve = {
  g: (x) => -Math.cos(x),
  dg: (x) => Math.sin(x),
  corner: null,
  continuous: true,
  view: { xMin: -0.25, xMax: Math.PI + 0.25, yMin: -1.35, yMax: 1.35, sampleMin: 0, sampleMax: Math.PI },
};

const REAL_CURVES: Record<RealMode, Curve> = {
  ok: {
    g: (x) => x * x,
    dg: (x) => 2 * x,
    corner: null,
    continuous: true,
    view: { xMin: -0.35, xMax: 2.75, yMin: -0.8, yMax: 6.9, sampleMin: 0, sampleMax: 2.5 },
  },
  fail: {
    g: (x) => Math.abs(x),
    dg: (x) => (x < 0 ? -1 : x > 0 ? 1 : null),
    corner: 0,
    continuous: true,
    view: { xMin: -1.45, xMax: 2.75, yMin: -0.7, yMax: 2.9, sampleMin: -1, sampleMax: 2.5 },
  },
  still: {
    g: (x) => (x <= 0 ? -x : x * x),
    dg: (x) => (x < 0 ? -1 : x > 0 ? 2 * x : null),
    corner: 0,
    continuous: true,
    view: { xMin: -2.45, xMax: 2.75, yMin: -0.9, yMax: 6.9, sampleMin: -2, sampleMax: 2.5 },
  },
};

export function meanPresetFor(context?: SceneContext): MeanPresetId {
  if (context?.book === "3b1b-essence-of-calculus" && context.chapter === "09-average-value-and-slope") {
    return "average-slope";
  }
  if (context?.book === "mit-real-analysis" && context.chapter === "17-mean-value-taylor") {
    return "real-analysis";
  }
  return "campus";
}

export function curveForState(state: MeanState): Curve {
  if (state.preset === "campus") return CAMPUS_CURVE;
  if (state.preset === "average-slope") return AVERAGE_CURVE;
  return REAL_CURVES[state.mode];
}

export function intervalBounds(state: MeanState): { a: number; b: number } {
  if (state.preset === "real-analysis") {
    if (state.mode === "ok") return { a: 0, b: state.b };
    if (state.mode === "fail") return { a: -1, b: state.b };
    return { a: -2, b: state.b };
  }
  return { a: state.a, b: state.b };
}

/**
 * Find every x in (a, b) with g′(x) = s.
 * The scan splits at an interior corner (where g′ is undefined) and near the
 * endpoints so roots arbitrarily close to a corner are not missed.
 */
export function solveParallelPoints(
  curve: Curve,
  slope: number,
  a: number,
  b: number,
): number[] {
  if (!(b > a)) return [];
  const cuts: number[] = [a, b];
  const corner = curve.corner;
  if (corner !== null && corner > a && corner < b) cuts.push(corner);
  cuts.sort((p, q) => p - q);
  const raw: number[] = [];
  const N = 800;
  for (let seg = 0; seg + 1 < cuts.length; seg++) {
    const L = cuts[seg];
    const R = cuts[seg + 1];
    const span = R - L;
    if (span <= 1e-14) continue;
    const edge = span * 1e-7;
    const xs: number[] = [];
    const hs: number[] = [];
    for (let i = 0; i <= N; i++) {
      const x = i === 0 ? L + edge : i === N ? R - edge : L + (span * i) / N;
      if (corner !== null && x <= corner && Math.abs(x - corner) < edge * 0.25) continue;
      const d = curve.dg(x);
      if (d === null || !Number.isFinite(d)) continue;
      xs.push(x);
      hs.push(d - slope);
    }
    for (let i = 0; i + 1 < xs.length; i++) {
      const h1 = hs[i];
      const h2 = hs[i + 1];
      if (Math.abs(h1) <= 1e-13) raw.push(xs[i]);
      if (h1 * h2 >= 0) continue;
      let lo = xs[i];
      let hi = xs[i + 1];
      let flo = h1;
      for (let it = 0; it < 80; it++) {
        const mid = (lo + hi) / 2;
        const dm = curve.dg(mid);
        if (dm === null || !Number.isFinite(dm)) {
          lo = mid;
          continue;
        }
        const fm = dm - slope;
        if (fm === 0) {
          lo = mid;
          hi = mid;
          break;
        }
        if (flo < 0 === fm < 0) {
          lo = mid;
          flo = fm;
        } else {
          hi = mid;
        }
      }
      raw.push((lo + hi) / 2);
    }
  }
  raw.sort((p, q) => p - q);
  const points: number[] = [];
  for (const r of raw) {
    if (!(r > a + 1e-9 && r < b - 1e-9)) continue;
    if (corner !== null && Math.abs(r - corner) < 1e-6) continue;
    if (points.length > 0 && Math.abs(r - points[points.length - 1]) < 1e-5) continue;
    points.push(r);
  }
  return points;
}

export function analyzeMean(state: MeanState): ParallelAnalysis {
  const curve = curveForState(state);
  const { a, b } = intervalBounds(state);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !(b > a)) {
    throw new RangeError("Expected a < b");
  }
  const ga = curve.g(a);
  const gb = curve.g(b);
  const slope = (gb - ga) / (b - a);
  const points = solveParallelPoints(curve, slope, a, b);
  const corner = curve.corner !== null && curve.corner > a && curve.corner < b ? curve.corner : null;
  return {
    preset: state.preset,
    mode: state.preset === "real-analysis" ? state.mode : null,
    a,
    b,
    ga,
    gb,
    slope,
    points,
    continuous: curve.continuous,
    differentiable: corner === null,
    corner,
    average: state.preset === "average-slope" ? slope : null,
  };
}

export function analyzeMeanDefault(preset: MeanPresetId): ParallelAnalysis {
  return analyzeMean(DEFAULT_MEAN_STATES[preset]);
}

export function formatMeanNumber(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  const threshold = 0.5 * 10 ** -digits;
  const rounded = Math.abs(value) < threshold ? 0 : value;
  return rounded.toFixed(digits).replace("-", "−");
}

export function realModeLabel(mode: RealMode, lang: "zh" | "en"): string {
  if (mode === "ok") return lang === "en" ? "Conditions hold: x² on [0, b]" : "满足条件：x² 在 [0, b]";
  if (mode === "fail") return lang === "en" ? "Corner, guarantee fails: |x| on [−1, b]" : "内点不可导·保证失效：|x| 在 [−1, b]";
  return lang === "en" ? "Corner, tangent still exists: −x and x²" : "内点不可导·仍有平行切线：−x 与 x²";
}

type Lang = "zh" | "en";

const SUBSCRIPTS = ["₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈"];

function joinPoints(points: number[], lang: Lang, digits = 4, prefix = "ξ"): string {
  if (points.length === 0) return "—";
  return points
    .map((p, i) => `${points.length > 1 ? `${prefix}${SUBSCRIPTS[i] ?? i + 1} = ` : `${prefix} = `}${formatMeanNumber(p, digits)}`)
    .join(lang === "en" ? "; " : "；");
}

/** Server snapshot for the static first frame. */
export function meanValueSnapshot(
  state: MeanState = DEFAULT_MEAN_STATES[meanPresetFor()],
  lang: Lang = "zh",
): SceneSnapshot {
  const curve = curveForState(state);
  const result = analyzeMean(state);
  const n = (v: number, d = 4) => formatMeanNumber(v, d);
  const { a, b, ga, gb, slope, points } = result;
  const titleBase = {
    campus: lang === "en" ? "Fix the chord, then find every parallel tangent" : "两端定下弦，平行切线在哪？",
    "average-slope": lang === "en" ? "Average height and the antiderivative's chord slope" : "平均高度与原函数割线斜率",
    "real-analysis": lang === "en" ? "Mean value theorem: hypotheses and counterexamples" : "中值定理的条件与反例",
  } as const;
  const title = titleBase[state.preset];

  if (state.preset === "campus") {
    const rows = lang === "en"
      ? [
          ["Curve", `f(x) = x³ − 3x on [${n(a, 2)}, ${n(b, 2)}]`, "Polynomial: continuous on [a, b] and differentiable on (a, b)"],
          ["Chord slope", `s = ${n(slope)} from (${n(a, 2)}, ${n(ga)}) to (${n(b, 2)}, ${n(gb)})`, "Slope of the line joining the two endpoints"],
          [
            "Parallel tangents",
            joinPoints(points, lang),
            `All solutions of f′(ξ) = s strictly inside (${n(a, 2)}, ${n(b, 2)}); several roots are allowed`,
          ],
          ["Check", `f′(ξ) = 3ξ² − 3 = ${n(slope)}`, "Each marked point has tangent slope equal to the chord slope"],
          ["Endpoints", `f′(${n(a, 2)}) = ${n(curve.dg(a)!)} and f′(${n(b, 2)}) = ${n(curve.dg(b)!)}`, "Endpoints are excluded: tangency is sought only in the open interval (a, b)"],
        ]
      : [
          ["函数", `f(x) = x³ − 3x，区间 [${n(a, 2)}, ${n(b, 2)}]`, "多项式：闭区间连续、开区间可导"],
          ["弦斜率", `s = ${n(slope)}，连接 (${n(a, 2)}, ${n(ga)}) 与 (${n(b, 2)}, ${n(gb)})`, "两端点连线的斜率 (f(b) − f(a)) 与 (b − a) 之比"],
          ["平行切点", joinPoints(points, lang), `f′(ξ) = s 在开区间 (${n(a, 2)}, ${n(b, 2)}) 内的全部解，允许多解`],
          ["验证", `f′(ξ) = 3ξ² − 3 = ${n(slope)}`, "每个标出的切点切线斜率都等于弦斜率"],
          ["端点", `f′(${n(a, 2)}) = ${n(curve.dg(a)!)}，f′(${n(b, 2)}) = ${n(curve.dg(b)!)}`, "端点不算：只在开区间 (a, b) 内寻找切点"],
        ];
    const takeaway = lang === "en"
      ? `The chord from (${n(a, 2)}, ${n(ga)}) to (${n(b, 2)}, ${n(gb)}) has slope ${n(slope)}. Every ξ with f′(ξ) = ${n(slope)} inside the open interval (${n(a, 2)}, ${n(b, 2)}) gives a tangent parallel to the chord: ${points.length === 0 ? "none here" : joinPoints(points, lang)}. f(x) = x³ − 3x is continuous on [a, b] and differentiable on (a, b).`
      : `连接 (${n(a, 2)}, ${n(ga)}) 与 (${n(b, 2)}, ${n(gb)}) 的弦斜率为 ${n(slope)}。开区间 (${n(a, 2)}, ${n(b, 2)}) 内满足 f′(ξ) = ${n(slope)} 的点都有平行于弦的切线：${points.length === 0 ? "本区间内没有" : joinPoints(points, lang)}。f(x) = x³ − 3x 在闭区间连续、开区间可导。`;
    return { scene: "mean-value", title, takeaway, rows };
  }

  if (state.preset === "average-slope") {
    const rows = lang === "en"
      ? [
          ["Antiderivative", `F(x) = −cos x on [${n(a, 2)}, ${n(b, 2)}]`, "F′(x) = sin x is the function being averaged"],
          ["Chord slope", `s = ${n(slope)} from (${n(a, 2)}, ${n(ga)}) to (${n(b, 2)}, ${n(gb)})`, "Chord slope of F equals the average value of sin x"],
          ["Average height", `average of sin x = ${n(result.average!)}`, "Signed area under sin x divided by the interval width"],
          ["Parallel tangents", joinPoints(points, lang, 4, "c"), "Every c in (a, b) with sin c equal to the average slope"],
          ["Check", "sin c equals the chord slope at each marked c", "The tangent of F at c is parallel to the chord"],
        ]
      : [
          ["原函数", `F(x) = −cos x，区间 [${n(a, 2)}, ${n(b, 2)}]`, "F′(x) = sin x，正是本讲被平均的函数"],
          ["割线斜率", `s = ${n(slope)}，连接 (${n(a, 2)}, ${n(ga)}) 与 (${n(b, 2)}, ${n(gb)})`, "原函数两端连线的斜率等于 sin x 的平均值"],
          ["平均函数值", `sin x 的平均值 = ${n(result.average!)}`, "带符号面积除以区间宽度"],
          ["平行切点", joinPoints(points, lang, 4, "c"), "开区间 (a, b) 内所有使 sin c 等于平均斜率的点"],
          ["验证", "每个标出的 c 处 sin c 等于弦斜率", "原函数在该点的切线与两端连线平行"],
        ];
    const textbook = Math.abs(slope - 2 / Math.PI) < 1e-9;
    const takeaway = lang === "en"
      ? `On [${n(a, 2)}, ${n(b, 2)}], the average of sin x equals the chord slope of F(x) = −cos x: ${n(result.average!)}${textbook ? " — two divided by π" : ""}. The parallel tangents of F sit at ${points.length === 0 ? "no interior point" : joinPoints(points, lang, 4, "c")}; several solutions are allowed.`
      : `在 [${n(a, 2)}, ${n(b, 2)}] 上，sin x 的平均值等于原函数 F(x) = −cos x 两端连线的斜率：${n(result.average!)}${textbook ? "（即 π 分之 2）" : ""}。原函数的平行切点位于 ${points.length === 0 ? "开区间内不存在" : joinPoints(points, lang, 4, "c")}，允许多解。`;
    return { scene: "mean-value", title, takeaway, rows };
  }

  // Real analysis: show the default mode (fail) plus the two contrast rows.
  const fail = analyzeMean({ preset: "real-analysis", mode: "fail", b: 1 });
  const ok = analyzeMean({ preset: "real-analysis", mode: "ok", b: 2 });
  const still = analyzeMean({ preset: "real-analysis", mode: "still", b: 2 });
  const failCorner = fail.corner ?? 0;
  const stillCorner = still.corner ?? 0;
  const stillPoint = still.points[0];
  const rows = lang === "en"
    ? [
        ["Default case", `f(x) = |x| on [−1, 1], chord slope ${n(fail.slope)}`, "On (−1, 0) and (0, 1) the slopes are −1 and 1: no horizontal tangent"],
        ["Hypotheses", `Continuous on [−1, 1]; not differentiable at x = ${n(failCorner, 0)}`, `Differentiability fails at an interior point: the guarantee no longer applies (solutions found: ${fail.points.length})`],
        ["What fails", "Here the conclusion really fails: no parallel tangent", "But a missing hypothesis does not imply that every example lacks a parallel tangent"],
        ["Still exists", `f(x) = −x (x ≤ 0), x² (x > 0) on [−2, 2]`, `Not differentiable at x = ${n(stillCorner, 0)}, yet f′(${stillPoint === undefined ? "—" : n(stillPoint)}) = ${n(still.slope)} equals the chord slope`],
        ["Hypotheses hold", `f(x) = x² on [0, 2], chord slope ${n(ok.slope)}`, `f′(${ok.points.length > 0 ? n(ok.points[0]) : "—"}) = ${n(ok.slope)}: a parallel tangent is guaranteed`],
      ]
    : [
        ["默认算例", `f(x) = |x| 在 [−1, 1]，弦斜率 ${n(fail.slope)}`, "在 (−1, 0) 与 (0, 1) 上导数分别为 −1 和 1，没有水平切线"],
        ["条件核对", `闭区间连续 ✓；内点 x = ${n(failCorner, 0)} 处不可导 ✗`, `内点不可导，定理的保证失效（本区间平行切点数：${fail.points.length}）`],
        ["失效含义", "本例确实没有平行切线", "但条件缺失只说明定理不能保证，不能断言一定没有平行切线"],
        ["仍有平行切线", "f(x) = −x (x ≤ 0)，x² (x > 0) 在 [−2, 2]", `在 x = ${n(stillCorner, 0)} 不可导，却在 x = ${stillPoint === undefined ? "—" : n(stillPoint)} 处有 f′ = ${n(still.slope)}，等于弦斜率`],
        ["满足条件对照", `f(x) = x² 在 [0, 2]，弦斜率 ${n(ok.slope)}`, `f′(${ok.points.length > 0 ? n(ok.points[0]) : "—"}) = ${n(ok.slope)}，平行切线存在`],
      ];
  const takeaway = lang === "en"
    ? "Continuous on [a, b] and differentiable on (a, b) guarantee a tangent parallel to the chord. For f(x) = |x| on [−1, 1] the interior corner at 0 breaks differentiability and there is no horizontal tangent. But the piecewise function −x (x ≤ 0), x² (x > 0) on [−2, 2] also has a corner at 0 yet still has a parallel tangent at x = 0.25: a missing hypothesis means the theorem cannot guarantee a tangent, not that none exists."
    : "闭区间连续、开区间可导保证弦斜率在某内点被切线取到。f(x) = |x| 在 [−1, 1] 上因内点 0 不可导而没有水平切线；但分段函数 −x（x ≤ 0）与 x²（x > 0）在 [−2, 2] 上同样在内点 0 不可导，却仍在 x = 0.25 处有平行切线。条件缺失只说明定理不保证，不能断言一定没有平行切线。";
  return { scene: "mean-value", title, takeaway, rows };
}
