import type { SceneContext, SceneSnapshot } from "../types";

/* Pure model for the accumulation-function scene (FTC version 1).
   It serves:
   - campus-mathematical-analysis/25-fundamental-theorem-of-calculus: move the upper limit x
   - mit-real-analysis/20-fundamental-theorem: move the integration start a and compare
     accumulation functions that differ by a constant, plus a discontinuous integrand. */

export type AreaMode = "campus" | "real-analysis";
export type AreaFnId = "quad" | "sin" | "t2" | "jump";
export type CampusFnId = "quad" | "sin";
export type RealFnId = "t2" | "jump";

export type AreaIntegrand = {
  id: AreaFnId;
  f: (t: number) => number;
  /** Continuous antiderivative on the domain, so ∫_a^x f = F(x) − F(a). */
  F: (x: number) => number;
  domain: [number, number];
  continuous: boolean;
  corner: number | null;
  viewF: { yMin: number; yMax: number };
  viewAcc: { yMin: number; yMax: number };
};

export type AreaRegion = {
  from: number;
  to: number;
  sign: 1 | -1;
  /** Oriented signed area contribution of this piece: ∫_a^x restricted to [from, to]. */
  value: number;
};

export type RateDerivative = {
  exists: boolean;
  slope: number | null;
  left: number;
  right: number;
};

export type AreaState =
  | { mode: "campus"; fnId: CampusFnId; a: number; x: number }
  | { mode: "real-analysis"; fnId: RealFnId; a: number; x: number };

export type AreaAnalysis = {
  mode: AreaMode;
  fnId: AreaFnId;
  a: number;
  x: number;
  value: number;
  regions: AreaRegion[];
  positiveTotal: number;
  negativeTotal: number;
  derivative: RateDerivative;
  continuous: boolean;
  corner: number | null;
  reference: {
    start: number;
    value: number;
    /** F_a(x) − F_ref(x): independent of x. */
    gap: number;
    derivative: RateDerivative;
  } | null;
};

export const REFERENCE_START = 0;

export const AREA_INTEGRANDS: Record<AreaFnId, AreaIntegrand> = {
  quad: {
    id: "quad",
    f: (t) => t * t - 1,
    F: (x) => (x * x * x) / 3 - x,
    domain: [-2, 2],
    continuous: true,
    corner: null,
    viewF: { yMin: -1.4, yMax: 3.4 },
    viewAcc: { yMin: -0.4, yMax: 1.7 },
  },
  sin: {
    id: "sin",
    f: (t) => Math.sin(t),
    F: (x) => -Math.cos(x),
    domain: [0, Math.PI * 2],
    continuous: true,
    corner: null,
    viewF: { yMin: -1.35, yMax: 1.35 },
    viewAcc: { yMin: -0.4, yMax: 2.45 },
  },
  t2: {
    id: "t2",
    f: (t) => t * t,
    F: (x) => (x * x * x) / 3,
    domain: [-2, 2],
    continuous: true,
    corner: null,
    viewF: { yMin: -0.55, yMax: 4.5 },
    viewAcc: { yMin: -5.6, yMax: 5.6 },
  },
  jump: {
    id: "jump",
    f: (t) => (t < 0.5 ? 0 : 1),
    F: (x) => Math.max(x - 0.5, 0),
    domain: [0, 1],
    continuous: false,
    corner: 0.5,
    viewF: { yMin: -0.35, yMax: 1.35 },
    viewAcc: { yMin: -0.8, yMax: 0.9 },
  },
};

export const CAMPUS_FN_IDS: readonly CampusFnId[] = ["quad", "sin"];
export const REAL_FN_IDS: readonly RealFnId[] = ["t2", "jump"];

export const DEFAULT_AREA_STATES: { campus: Extract<AreaState, { mode: "campus" }>; "real-analysis": Extract<AreaState, { mode: "real-analysis" }> } = {
  campus: { mode: "campus", fnId: "quad", a: -2, x: 0 },
  "real-analysis": { mode: "real-analysis", fnId: "t2", a: -1.5, x: 1 },
};

export function areaModeFor(context?: SceneContext): AreaMode {
  if (context?.book === "mit-real-analysis" && context.chapter === "20-fundamental-theorem") {
    return "real-analysis";
  }
  return "campus";
}

export function defaultAreaState(mode: AreaMode): AreaState {
  return mode === "real-analysis" ? { ...DEFAULT_AREA_STATES["real-analysis"] } : { ...DEFAULT_AREA_STATES.campus };
}

export function areaSliderRange(fnId: AreaFnId): { min: number; max: number; step: number } {
  const [min, max] = AREA_INTEGRANDS[fnId].domain;
  return { min, max, step: fnId === "sin" ? 0.05 : 0.05 };
}

export function derivativeAt(fn: AreaIntegrand, x: number): RateDerivative {
  if (fn.corner !== null && Math.abs(x - fn.corner) <= 1e-12) {
    const left = fn.f(fn.corner - 1e-9);
    const right = fn.f(fn.corner + 1e-9);
    const exists = Math.abs(left - right) <= 1e-12;
    return { exists, slope: exists ? left : null, left, right };
  }
  const slope = fn.f(x);
  return { exists: true, slope, left: slope, right: slope };
}

/** Split ∫_a^x into constant-sign pieces; the pieces telescope to F(x) − F(a). */
export function signedRegions(fn: AreaIntegrand, a: number, x: number): AreaRegion[] {
  if (a === x) return [];
  const orientation = x > a ? 1 : -1;
  const lo = Math.min(a, x);
  const hi = Math.max(a, x);
  const base: number[] = [lo, hi];
  if (fn.corner !== null && fn.corner > lo && fn.corner < hi) base.push(fn.corner);
  base.sort((p, q) => p - q);
  const pieces: Array<[number, number]> = [];
  const N = 600;

  for (let seg = 0; seg + 1 < base.length; seg++) {
    const L = base[seg];
    const R = base[seg + 1];
    if (R - L <= 1e-14) continue;
    const edge = (R - L) * 1e-7;
    const cuts: number[] = [L, R];
    // Keep the last non-zero sign so an exact grid hit on a zero (e.g. x = −1 on
    // t² − 1) does not hide the sign change that follows.
    let lastX = L + edge;
    let lastSign = Math.sign(fn.f(lastX));
    for (let i = 1; i <= N; i++) {
      const xx = i === N ? R - edge : L + ((R - L) * i) / N;
      const sg = Math.sign(fn.f(xx));
      if (sg === 0) continue;
      if (lastSign !== 0 && sg !== lastSign) {
        let l = lastX;
        let r = xx;
        const fl = lastSign;
        for (let it = 0; it < 80; it++) {
          const mid = (l + r) / 2;
          const sgm = Math.sign(fn.f(mid));
          if (sgm === 0) {
            l = mid;
            r = mid;
            break;
          }
          if (sgm === fl) l = mid;
          else r = mid;
        }
        cuts.push((l + r) / 2);
      }
      lastX = xx;
      lastSign = sg;
    }
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const from = cuts[i];
      const to = cuts[i + 1];
      if (to - from > 1e-12) pieces.push([from, to]);
    }
  }

  const regions: AreaRegion[] = [];
  for (const [from, to] of pieces) {
    const mid = (from + to) / 2;
    const value = orientation * (fn.F(to) - fn.F(from));
    const sign: 1 | -1 = fn.f(mid) < 0 ? -1 : 1;
    regions.push({ from, to, sign, value });
  }
  return regions;
}

export function analyzeArea(state: AreaState): AreaAnalysis {
  const fn = AREA_INTEGRANDS[state.fnId];
  const [min, max] = fn.domain;
  if (!Number.isFinite(state.a) || !Number.isFinite(state.x) || state.a < min || state.a > max || state.x < min || state.x > max) {
    throw new RangeError(`a and x must lie in [${min}, ${max}]`);
  }
  const value = fn.F(state.x) - fn.F(state.a);
  const regions = signedRegions(fn, state.a, state.x);
  const positiveTotal = regions.reduce((sum, r) => (r.value > 0 ? sum + r.value : sum), 0);
  const negativeTotal = regions.reduce((sum, r) => (r.value < 0 ? sum + r.value : sum), 0);
  const derivative = derivativeAt(fn, state.x);
  const reference =
    state.mode === "real-analysis"
      ? {
          start: REFERENCE_START,
          value: fn.F(state.x) - fn.F(REFERENCE_START),
          gap: fn.F(REFERENCE_START) - fn.F(state.a),
          derivative: derivativeAt(fn, state.x),
        }
      : null;
  return {
    mode: state.mode,
    fnId: state.fnId,
    a: state.a,
    x: state.x,
    value,
    regions,
    positiveTotal,
    negativeTotal,
    derivative,
    continuous: fn.continuous,
    corner: fn.corner,
    reference,
  };
}

export function formatAreaNumber(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  const threshold = 0.5 * 10 ** -digits;
  const rounded = Math.abs(value) < threshold ? 0 : value;
  return rounded.toFixed(digits).replace("-", "−");
}

export function formatSignedArea(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  const body = formatAreaNumber(Math.abs(value), digits);
  if (Number(body) === 0) return body;
  return value > 0 ? `+${body}` : `−${body}`;
}

export function areaPresetLabel(id: AreaFnId, lang: "zh" | "en"): string {
  if (id === "quad") return lang === "en" ? "t² − 1 on [−2, 2]" : "t² − 1 在 [−2, 2]";
  if (id === "sin") return lang === "en" ? "sin t on [0, 2π]" : "sin t 在 [0, 2π]";
  if (id === "t2") return lang === "en" ? "t² (continuous)" : "t²（连续）";
  return lang === "en" ? "Step at 0.5 (jump)" : "阶跃（t = 0.5 间断）";
}

type Lang = "zh" | "en";

function describeRegions(regions: AreaRegion[], lang: Lang): string {
  const visible = regions.filter((r) => Math.abs(r.value) > 1e-12);
  if (visible.length === 0) return lang === "en" ? "Empty interval: integral 0" : "区间为空：积分为 0";
  const d = (v: number, digits = 4) => formatAreaNumber(v, digits);
  return visible
    .map((r) => {
      const range = `[${d(r.from, 2)}, ${d(r.to, 2)}]`;
      if (lang === "en") {
        const kind = r.sign > 0 ? "f ≥ 0" : "f < 0";
        return `${range} (${kind}): ${formatSignedArea(r.value)}`;
      }
      const kind = r.sign > 0 ? "f ≥ 0" : "f < 0";
      return `${range}（${kind}）${formatSignedArea(r.value)}`;
    })
    .join(lang === "en" ? ", " : "；");
}

/** Server snapshot for the static first frame. */
export function areaRateSnapshot(
  state: AreaState = DEFAULT_AREA_STATES.campus,
  lang: Lang = "zh",
): SceneSnapshot {
  const fn = AREA_INTEGRANDS[state.fnId];
  const result = analyzeArea(state);
  const d = (v: number, digits = 4) => formatAreaNumber(v, digits);
  const signed = (v: number, digits = 4) => formatSignedArea(v, digits);

  if (state.mode === "campus") {
    const title = lang === "en"
      ? "Move the upper limit: signed area and tangent together"
      : "拖动上限，面积与累积函数的切线同步变化";
    const slope = result.derivative.slope ?? 0;
    const slopeWord = slope < -1e-12
      ? lang === "en" ? "negative: F decreases as x increases" : "斜率为负：F(x) 随 x 增大而下降"
      : slope > 1e-12
        ? lang === "en" ? "positive: F increases as x increases" : "斜率为正：F(x) 随 x 增大而上升"
        : lang === "en" ? "zero: horizontal tangent" : "斜率为零：切线水平";
    const fnLabel = state.fnId === "quad" ? "f(t) = t² − 1" : "f(t) = sin t";
    const rows = lang === "en"
      ? [
          ["Integrand", `${fnLabel}, start a = ${d(state.a, 2)}`, "Continuous on [a, x]: the accumulation F(x) = ∫ₐˣ f(t) dt is differentiable"],
          ["Current upper limit", `x = ${d(state.x, 2)}`, `F(x) = ${d(result.value)}; f(x) = ${d(slope)}`],
          ["Signed area", describeRegions(result.regions, "en"), `Positive part ${signed(result.positiveTotal)} + negative part ${signed(result.negativeTotal)} = ${d(result.value)}`],
          ["Tangent slope", `F′(x) = f(x) = ${d(slope)}`, slopeWord],
          ["Sign regions", "Where f(t) < 0 the area below the axis is negative", "F still rises from the positive area and falls where the integrand is negative"],
        ]
      : [
          ["被积函数", `${fnLabel}，起点 a = ${d(state.a, 2)}`, "f 在 [a, x] 上连续，变上限函数 F(x) = ∫ₐˣ f(t) dt 可导"],
          ["当前上限", `x = ${d(state.x, 2)}`, `F(x) = ${d(result.value)}；f(x) = ${d(slope)}`],
          ["带符号面积", describeRegions(result.regions, "zh"), `正值部分 ${signed(result.positiveTotal)} 与负值部分 ${signed(result.negativeTotal)} 相加得 ${d(result.value)}`],
          ["切线斜率", `F′(x) = f(x) = ${d(slope)}`, slopeWord],
          ["正负区段", "横轴下方的部分按负值计入面积", "被积函数为负的区段把 F(x) 往下拉，F 在那里下降"],
        ];
    const takeaway = lang === "en"
      ? `From a = ${d(state.a, 2)} to x = ${d(state.x, 2)}, the signed area is ${d(result.value)} (${describeRegions(result.regions, "en")}). The tangent of F at x has slope F′(x) = f(x) = ${d(slope)}; where f(x) < 0 the accumulation F decreases as x grows.`
      : `从 a = ${d(state.a, 2)} 积分到 x = ${d(state.x, 2)}，带符号面积为 ${d(result.value)}（${describeRegions(result.regions, "zh")}）。F 在 x 处的切线斜率是 F′(x) = f(x) = ${d(slope)}；f(x) < 0 的区段里，上限增大时 F 反而下降。`;
    return { scene: "area-rate", title, takeaway, rows };
  }

  // MIT Real Analysis 20: moving the starting point a.
  const title = lang === "en"
    ? "Shift the starting point: same derivative, different constant"
    : "改变积分起点：导数相同，只差常数";
  const ref = result.reference!;
  const corner = result.corner ?? 0.5;
  const slope = result.derivative.slope ?? 0;
  const gapText = Math.abs(ref.gap) < 1e-12
    ? lang === "en" ? "0: the two curves coincide" : "0：两条曲线重合"
    : signed(ref.gap);
  const rows = lang === "en"
    ? [
        ["Integrand", `f(t) = ${state.fnId === "t2" ? "t² on [−2, 2]" : "0 for t < 0.5 and 1 for t ≥ 0.5"}`, result.continuous ? "Continuous: F′(x) = f(x) holds everywhere" : "Discontinuous at 0.5: F is continuous but F′(0.5) does not exist"],
        ["Starting point", `a = ${d(state.a, 2)}; reference start a₀ = ${REFERENCE_START}`, `Current F(x) = ∫ₐˣ f; reference F₀(x) = ∫₀ˣ f`],
        ["Relation", `F(x) − F₀(x) = ${gapText} (constant)`, "Only a vertical shift: the shape of the accumulation curve is unchanged"],
        [
          "Same derivative",
          state.fnId === "t2" ? `At x = ${d(state.x, 2)} both tangents have slope f(x) = ${d(slope)}` : `At x = ${d(state.x, 2)}: ${result.derivative.exists ? `derivative ${d(slope)}` : `left slope ${d(result.derivative.left)} ≠ right slope ${d(result.derivative.right)}, no derivative`}`,
          "Changing the start changes the constant, never F′(x)",
        ],
        ["Continuity range", `Step input jumps at x = ${d(corner, 2)}`, "F stays continuous there, but left and right slopes are 0 and 1: F′(0.5) does not exist"],
      ]
    : [
        ["被积函数", `f(t) = ${state.fnId === "t2" ? "t² 在 [−2, 2]" : "t < 0.5 取 0，t ≥ 0.5 取 1"}`, result.continuous ? "连续：处处有 F′(x) = f(x)" : "在 0.5 间断：F 仍连续，但 F′(0.5) 不存在"],
        ["积分起点", `a = ${d(state.a, 2)}；基准起点 a₀ = ${REFERENCE_START}`, "当前 F(x) = ∫ₐˣ f；基准 F₀(x) = ∫₀ˣ f"],
        ["函数关系", `F(x) − F₀(x) = ${gapText}（常数）`, "只差一个常数：累积曲线只是上下平移，形状不变"],
        [
          "导数相同",
          state.fnId === "t2" ? `x = ${d(state.x, 2)} 处两条切线斜率都等于 f(x) = ${d(slope)}` : `x = ${d(state.x, 2)} 处：${result.derivative.exists ? `导数为 ${d(slope)}` : `左导数 ${d(result.derivative.left)} 与右导数 ${d(result.derivative.right)} 不等，F′ 不存在`}`,
          "改变积分起点只改变常数，不改变 F′(x)",
        ],
        ["连续性范围", `阶跃被积函数在 x = ${d(corner, 2)} 跳跃`, "F 在该点仍连续，但左右斜率为 0 与 1：F′(0.5) 不存在"],
      ];
  const takeaway = lang === "en"
    ? `Changing the integration start from 0 to a = ${d(state.a, 2)} only adds the constant ${gapText} to the accumulation function: F(x) − F₀(x) is constant, so both curves have the same derivative F′(x) = f(x). Where the integrand is continuous this derivative exists; for the step function at 0.5, F remains continuous but has left slope 0 and right slope 1, so F′(0.5) does not exist.`
    : `把积分起点从 0 改到 a = ${d(state.a, 2)}，累积函数只差常数 ${gapText}：F(x) − F₀(x) 是常数，所以两条曲线导数相同，都等于 F′(x) = f(x)。被积函数连续处这个导数存在；对在 0.5 跳跃的阶跃函数，F 仍连续，但左斜率为 0、右斜率为 1，F′(0.5) 不存在。`;
  return { scene: "area-rate", title, takeaway, rows };
}
