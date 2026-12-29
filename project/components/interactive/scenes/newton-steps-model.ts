import type { SceneSnapshot } from "../types";

/* Pure model for the Newton iteration scene (campus-mathematical-analysis/22-newton-iteration).
   Each trace keeps the tangent at x_k, its x-intercept x_{k+1}, and explicit stop states:
   zero derivative, convergence, a detected cycle, and divergence beyond the view limit. */

export type NewtonPresetId = "sqrt7" | "lnsin" | "cycle" | "arctan";
export type NewtonStepStatus = "ok" | "converged" | "flat" | "cycle" | "diverged" | "domain";
export type NewtonFinalStatus = NewtonStepStatus | "max-steps";

export type NewtonPreset = {
  id: NewtonPresetId;
  f: (x: number) => number;
  df: (x: number) => number;
  defaultX0: number;
  x0Min: number;
  x0Max: number;
  x0Step: number;
  /** Domain restriction for the iterate (ln x needs x > 0). */
  domainMin: number | null;
  root: number | null;
  view: { xMin: number; xMax: number; yMin: number; yMax: number };
};

export type NewtonStep = {
  k: number;
  x: number;
  fx: number;
  dfx: number;
  next: number | null;
  status: NewtonStepStatus;
  repeatOf?: number;
};

export type NewtonTrace = {
  presetId: NewtonPresetId;
  x0: number;
  steps: NewtonStep[];
  finalStatus: NewtonFinalStatus;
  root: number | null;
  convergedX: number | null;
};

export type NewtonState = { presetId: NewtonPresetId; x0: number; k: number };

export const MAX_NEWTON_STEPS = 12;
export const ZERO_DERIVATIVE = 1e-12;
export const CONVERGE_STEP = 1e-12;
export const CONVERGE_F = 1e-13;
export const DIVERGE_LIMIT = 1e6;

function bisectRoot(f: (x: number) => number, a: number, b: number): number {
  let lo = a;
  let hi = b;
  let flo = f(lo);
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (fm === 0) return mid;
    if ((flo < 0) === (fm < 0)) {
      lo = mid;
      flo = fm;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

const LN_SIN = (x: number) => Math.log(x) - Math.sin(x);
const CUBIC = (x: number) => x * x * x - 2 * x + 2;

const ROOTS: Record<NewtonPresetId, number | null> = {
  sqrt7: Math.sqrt(7),
  lnsin: bisectRoot(LN_SIN, 2, 2.5),
  cycle: bisectRoot(CUBIC, -2, -1.5),
  arctan: 0,
};

export const NEWTON_PRESETS: Record<NewtonPresetId, NewtonPreset> = {
  sqrt7: {
    id: "sqrt7",
    f: (x) => x * x - 7,
    df: (x) => 2 * x,
    defaultX0: 3,
    x0Min: 0,
    x0Max: 5,
    x0Step: 0.05,
    domainMin: null,
    root: ROOTS.sqrt7,
    view: { xMin: -0.3, xMax: 5.3, yMin: -8, yMax: 20 },
  },
  lnsin: {
    id: "lnsin",
    f: LN_SIN,
    df: (x) => 1 / x - Math.cos(x),
    defaultX0: Math.E,
    x0Min: 0.5,
    x0Max: 4,
    x0Step: 0.01,
    domainMin: 0,
    root: ROOTS.lnsin,
    view: { xMin: 0, xMax: 4.2, yMin: -1.7, yMax: 2.3 },
  },
  cycle: {
    id: "cycle",
    f: CUBIC,
    df: (x) => 3 * x * x - 2,
    defaultX0: 0,
    x0Min: -2,
    x0Max: 2,
    x0Step: 0.05,
    domainMin: null,
    root: ROOTS.cycle,
    view: { xMin: -2.4, xMax: 2.4, yMin: -10, yMax: 12 },
  },
  arctan: {
    id: "arctan",
    f: (x) => Math.atan(x),
    df: (x) => 1 / (1 + x * x),
    defaultX0: 3,
    x0Min: 0.25,
    x0Max: 4,
    x0Step: 0.05,
    domainMin: null,
    root: ROOTS.arctan,
    view: { xMin: -12, xMax: 6, yMin: -1.9, yMax: 1.9 },
  },
};

export const NEWTON_PRESET_IDS: readonly NewtonPresetId[] = ["sqrt7", "lnsin", "cycle", "arctan"];

export function newtonPresetLabel(id: NewtonPresetId): string {
  if (id === "sqrt7") return "√7：x² − 7";
  if (id === "lnsin") return "ln x = sin x";
  if (id === "cycle") return "x³ − 2x + 2";
  return "arctan x";
}

export function newtonDefaultState(presetId: NewtonPresetId = "sqrt7"): NewtonState {
  return { presetId, x0: NEWTON_PRESETS[presetId].defaultX0, k: 0 };
}

export const DEFAULT_NEWTON_STATE: NewtonState = newtonDefaultState("sqrt7");

/** Compute the full Newton trace from x0, stopping at the first terminal state. */
export function traceNewton(presetId: NewtonPresetId, x0: number): NewtonTrace {
  const preset = NEWTON_PRESETS[presetId];
  if (!Number.isFinite(x0)) throw new RangeError("x0 must be finite");
  if (preset.domainMin !== null && !(x0 > preset.domainMin)) {
    throw new RangeError(`${presetId} needs x0 > ${preset.domainMin}`);
  }
  const xs: number[] = [x0];
  const steps: NewtonStep[] = [];
  let finalStatus: NewtonFinalStatus = "max-steps";
  let convergedX: number | null = null;

  for (let k = 0; k < MAX_NEWTON_STEPS; k++) {
    const x = xs[k];
    const fx = preset.f(x);
    const dfx = preset.df(x);
    if (preset.domainMin !== null && !(x > preset.domainMin) || !Number.isFinite(fx) || !Number.isFinite(dfx)) {
      steps.push({ k, x, fx, dfx, next: null, status: "domain" });
      finalStatus = "domain";
      break;
    }
    if (Math.abs(fx) <= CONVERGE_F) {
      steps.push({ k, x, fx, dfx, next: x, status: "converged" });
      finalStatus = "converged";
      convergedX = x;
      break;
    }
    if (Math.abs(dfx) < ZERO_DERIVATIVE) {
      steps.push({ k, x, fx, dfx, next: null, status: "flat" });
      finalStatus = "flat";
      break;
    }
    const next = x - fx / dfx;
    if (!Number.isFinite(next) || Math.abs(next) > DIVERGE_LIMIT) {
      steps.push({ k, x, fx, dfx, next: Number.isFinite(next) ? next : null, status: "diverged" });
      finalStatus = "diverged";
      break;
    }
    const repeatIdx = xs.findIndex((value, j) => j < k && Math.abs(value - next) <= 1e-9 * Math.max(1, Math.abs(value)));
    if (repeatIdx >= 0) {
      steps.push({ k, x, fx, dfx, next, status: "cycle", repeatOf: repeatIdx });
      finalStatus = "cycle";
      break;
    }
    if (Math.abs(next - x) <= CONVERGE_STEP || Math.abs(preset.f(next)) <= CONVERGE_F) {
      xs.push(next);
      steps.push({ k, x, fx, dfx, next, status: "converged" });
      finalStatus = "converged";
      convergedX = next;
      break;
    }
    steps.push({ k, x, fx, dfx, next, status: "ok" });
    xs.push(next);
  }
  return {
    presetId,
    x0,
    steps,
    finalStatus,
    root: convergedX ?? preset.root,
    convergedX,
  };
}

export function newtonStepAt(trace: NewtonTrace, k: number): NewtonStep {
  const index = Math.max(0, Math.min(trace.steps.length - 1, Math.trunc(k)));
  return trace.steps[index];
}

/** Values that fit inside the preset's view window. */
export function inNewtonView(preset: NewtonPreset, x: number, y: number): boolean {
  const v = preset.view;
  return x >= v.xMin && x <= v.xMax && y >= v.yMin && y <= v.yMax;
}

export function formatNewtonNumber(value: number | null | undefined, digits = 6): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e5)) {
    return value.toExponential(3).replace("-", "−").replace("e+", "e").replace("e-", "e−");
  }
  const fixed = value.toFixed(digits);
  // trim trailing zeros but keep at least two decimals for readability
  const trimmed = fixed.includes(".") ? fixed.replace(/0+$/, "").replace(/\.$/, "") : fixed;
  const [whole, frac = ""] = trimmed.split(".");
  const padded = frac.length < 2 ? `${whole}.${frac.padEnd(2, "0")}` : trimmed;
  return padded.replace("-", "−");
}

export function formatX0(presetId: NewtonPresetId, x0: number): string {
  if (presetId === "lnsin" && Math.abs(x0 - Math.E) < 1e-9) return "e ≈ 2.7183";
  return formatNewtonNumber(x0, 4);
}

type Lang = "zh" | "en";

/** Server snapshot for the static first frame (default: √7 from x₀ = 3). */
export function newtonSnapshot(
  state: NewtonState = DEFAULT_NEWTON_STATE,
  lang: Lang = "zh",
): SceneSnapshot {
  const preset = NEWTON_PRESETS[state.presetId];
  const trace = traceNewton(state.presetId, state.x0);
  const k = Math.max(0, Math.min(trace.steps.length - 1, state.k));
  const step = trace.steps[k];
  const n = (v: number | null | undefined, d = 6) => formatNewtonNumber(v, d);
  const root = preset.root;
  const first = trace.steps[0];
  const cycleTrace = traceNewton("cycle", 0);
  const arctanTrace = traceNewton("arctan", 3);
  const cycleFirst = cycleTrace.steps[0];
  const cycleSecond = cycleTrace.steps[1];
  const arctanFirst = arctanTrace.steps[0];
  const title = lang === "en"
    ? "Change x₀ and follow each tangent's x-intercept"
    : "改变初值，逐步看切线截距";
  const statusText = lang === "en"
    ? `x₀ = ${formatX0(state.presetId, state.x0)}, current iterate x${k} = ${n(step.x)}`
    : `x₀ = ${formatX0(state.presetId, state.x0)}，当前迭代点 x${k} = ${n(step.x)}`;
  const firstStepText = first.next !== null
    ? lang === "en"
      ? `x₁ = ${n(first.next)}: intercept of the tangent at x₀`
      : `x₁ = ${n(first.next)}：过 x₀ 的切线与 x 轴交点`
    : lang === "en"
      ? "f′(x₀) = 0: horizontal tangent, no intercept"
      : "f′(x₀) = 0：切线水平，与 x 轴无交点";

  const sqrtTrace = traceNewton("sqrt7", 3);
  const errors = sqrtTrace.steps
    .map((s) => (s.next ?? s.x) - Math.sqrt(7))
    .map((e) => Math.abs(e));
  const errorList = errors.map((e) => (e < 1e-12 ? "< 1e−16" : e.toExponential(1).replace("-", "−").replace("e-", "e−"))).join(" → ");

  const rows = lang === "en"
    ? [
        ["Preset", `f(x) = ${state.presetId === "sqrt7" ? "x² − 7, f′(x) = 2x" : state.presetId === "lnsin" ? "ln x − sin x, f′(x) = x⁻¹ − cos x" : state.presetId === "cycle" ? "x³ − 2x + 2, f′(x) = 3x² − 2" : "arctan x, f′(x) = (1 + x²)⁻¹"}`, state.presetId === "sqrt7" && root !== null ? `Positive root x* = √7 ≈ ${n(root, 7)}` : statusText],
        ["Initial value", `x₀ = ${formatX0(state.presetId, state.x0)}`, `f(x₀) = ${n(first.fx)}, f′(x₀) = ${n(first.dfx)}`],
        ["First step", firstStepText, "Formula: xₖ₊₁ = xₖ − f(xₖ) divided by f′(xₖ)"],
        ["Convergence (√7)", `x₀ = 3: four steps reach ${n(sqrtTrace.convergedX)}`, `Errors |xₖ − √7|: ${errorList}`],
        [
          "Stops and failures",
          "f′(xₖ) = 0: horizontal tangent, iteration stops",
          `x³ − 2x + 2 from x₀ = 0: x₁ = ${n(cycleFirst.next)} and then x₂ = ${n(cycleSecond?.next)} returns to x₀ (a cycle); arctan x from x₀ = 3 jumps to x₁ = ${n(arctanFirst.next)} and diverges`,
        ],
      ]
    : [
        ["预设", `f(x) = ${state.presetId === "sqrt7" ? "x² − 7，f′(x) = 2x" : state.presetId === "lnsin" ? "ln x − sin x，f′(x) = x⁻¹ − cos x" : state.presetId === "cycle" ? "x³ − 2x + 2，f′(x) = 3x² − 2" : "arctan x，f′(x) = (1 + x²)⁻¹"}`, state.presetId === "sqrt7" && root !== null ? `正根 x* = √7 ≈ ${n(root, 7)}` : statusText],
        ["初值", `x₀ = ${formatX0(state.presetId, state.x0)}`, `f(x₀) = ${n(first.fx)}，f′(x₀) = ${n(first.dfx)}`],
        ["第 1 步", firstStepText, "迭代公式：xₖ₊₁ = xₖ − f(xₖ) 除以 f′(xₖ)"],
        ["收敛（√7）", `x₀ = 3：4 步到达 ${n(sqrtTrace.convergedX)}`, `误差 |xₖ − √7|：${errorList}`],
        [
          "停止与失效",
          "f′(xₖ) = 0：切线水平，迭代停止",
          `x³ − 2x + 2 从 x₀ = 0 出发：x₁ = ${n(cycleFirst.next)}，下一步 x₂ = ${n(cycleSecond?.next)} 回到 x₀，形成循环；arctan x 从 x₀ = 3 出发跳到 x₁ = ${n(arctanFirst.next)} 后发散`,
        ],
      ];

  const takeaway = lang === "en"
    ? `Newton's method replaces the curve by its tangent: x₁ = x₀ − f(x₀) divided by f′(x₀). For f(x) = x² − 7 with x₀ = 3, the iterates ${sqrtTrace.steps.map((s) => n(s.x, 6)).join(" → ")} reach √7 in four steps. If f′(xₖ) = 0 the tangent is horizontal and there is no intercept; x³ − 2x + 2 from x₀ = 0 cycles between 0 and 1, and arctan x from x₀ = 3 diverges.`
    : `牛顿法用切线代替曲线：x₁ = x₀ 减去 f(x₀) 除以 f′(x₀)。对 f(x) = x² − 7、x₀ = 3，迭代点 ${sqrtTrace.steps.map((s) => n(s.x, 6)).join(" → ")} 四步到达 √7。若 f′(xₖ) = 0，切线水平、没有截距；x³ − 2x + 2 从 x₀ = 0 出发在 0 与 1 之间循环，arctan x 从 x₀ = 3 出发发散。`;

  return { scene: "newton-steps", title, takeaway, rows };
}
