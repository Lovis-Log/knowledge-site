import type { SceneSnapshot } from "../types";

/* Pure model for the bisection / intermediate-value scene
   (campus-mathematical-analysis/08-properties-of-continuous-functions-on-closed-intervals).
   The reader chooses which half to keep; the model rejects halves that lose the sign change
   and demonstrates a discontinuous function whose endpoints have opposite signs but no zero. */

export type BracketPresetId = "continuous" | "jump";
export type BracketChoice = "left" | "right";
export type BracketInterval = { a: number; b: number };

export type BracketPreset = {
  id: BracketPresetId;
  f: (x: number) => number;
  start: BracketInterval;
  /** A known zero of the continuous example; null for the discontinuous counterexample. */
  root: number | null;
  /** True when f has no zero on the whole domain (the jump example only takes ±1). */
  zeroFree: boolean;
  discontinuity: number | null;
  view: { xMin: number; xMax: number; yMin: number; yMax: number; sampleMin: number; sampleMax: number };
};

export type BracketStep = {
  a: number;
  b: number;
  mid: number;
  fa: number;
  fm: number;
  fb: number;
  length: number;
  halfLength: number;
  signChangeAtEnds: boolean;
  atRoot: boolean;
  correct: BracketChoice | "root" | null;
  chosen: BracketChoice | null;
  accepted: boolean;
  next: BracketInterval | null;
};

export type BracketState = {
  presetId: BracketPresetId;
  history: BracketInterval[];
};

export const BRACKET_PRESETS: Record<BracketPresetId, BracketPreset> = {
  continuous: {
    id: "continuous",
    f: (x) => x * x - 2,
    start: { a: 1, b: 2 },
    root: Math.SQRT2,
    zeroFree: false,
    discontinuity: null,
    view: { xMin: -0.35, xMax: 2.4, yMin: -2.6, yMax: 4.4, sampleMin: -0.2, sampleMax: 2.3 },
  },
  jump: {
    id: "jump",
    f: (x) => (x < 0 ? -1 : 1),
    start: { a: -1, b: 1 },
    root: null,
    zeroFree: true,
    discontinuity: 0,
    view: { xMin: -1.45, xMax: 1.45, yMin: -1.8, yMax: 2.0, sampleMin: -1.3, sampleMax: 1.3 },
  },
};

export const MAX_TRACKED_STEPS = 24;

function signOf(value: number): -1 | 0 | 1 {
  if (Math.abs(value) <= 1e-12) return 0;
  return value < 0 ? -1 : 1;
}

export function initialBracketState(presetId: BracketPresetId = "continuous"): BracketState {
  const preset = BRACKET_PRESETS[presetId];
  return { presetId, history: [{ ...preset.start }] };
}

export function intervalLength(interval: BracketInterval): number {
  return interval.b - interval.a;
}

export function bracketStep(
  preset: BracketPreset,
  interval: BracketInterval,
  choice?: BracketChoice,
): BracketStep {
  const { a, b } = interval;
  if (!Number.isFinite(a) || !Number.isFinite(b) || !(b > a)) {
    throw new RangeError("Expected a bracket with a < b");
  }
  const mid = (a + b) / 2;
  const fa = preset.f(a);
  const fm = preset.f(mid);
  const fb = preset.f(b);
  const sa = signOf(fa);
  const sm = signOf(fm);
  const sb = signOf(fb);
  const signChangeAtEnds = sa * sb < 0;
  const atRoot = sm === 0;
  let correct: BracketChoice | "root" | null = null;
  if (atRoot) correct = "root";
  else if (sa * sm < 0) correct = "left";
  else if (sm * sb < 0) correct = "right";
  const chosen = choice ?? null;
  const accepted = chosen === null ? false : correct === "root" || chosen === correct;
  const next: BracketInterval | null =
    chosen !== null && correct !== "root" && chosen === correct
      ? chosen === "left"
        ? { a, b: mid }
        : { a: mid, b }
      : null;
  return {
    a,
    b,
    mid,
    fa,
    fm,
    fb,
    length: b - a,
    halfLength: (b - a) / 2,
    signChangeAtEnds,
    atRoot,
    correct,
    chosen,
    accepted,
    next,
  };
}

/** Apply a choice to the history; an invalid half leaves the bracket unchanged. */
export function applyBracketChoice(
  state: BracketState,
  choice: BracketChoice,
): { state: BracketState; step: BracketStep } {
  const preset = BRACKET_PRESETS[state.presetId];
  const current = state.history[state.history.length - 1];
  const step = bracketStep(preset, current, choice);
  if (!step.accepted || !step.next) return { state, step };
  const nextHistory = [...state.history, step.next];
  return {
    state: { ...state, history: nextHistory.slice(-(MAX_TRACKED_STEPS + 1)) },
    step,
  };
}

/** After this many steps the jump example has visibly collapsed towards its jump at 0. */
export function jumpLimitNote(presetId: BracketPresetId, steps: number): boolean {
  return presetId === "jump" && steps >= 2;
}

export function formatBracketNumber(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  const threshold = 0.5 * 10 ** -digits;
  const rounded = Math.abs(value) < threshold ? 0 : value;
  return rounded.toFixed(digits).replace("-", "−");
}

export function formatInterval(interval: BracketInterval, digits = 4): string {
  return `[${formatBracketNumber(interval.a, digits)}, ${formatBracketNumber(interval.b, digits)}]`;
}

export function bracketPresetLabel(id: BracketPresetId, lang: "zh" | "en"): string {
  if (id === "continuous") return lang === "en" ? "Continuous f(x) = x² − 2" : "连续 f(x) = x² − 2";
  return lang === "en" ? "Discontinuous step function" : "间断 阶跃函数";
}

type Lang = "zh" | "en";

/** Server snapshot for the static first frame (default: continuous, zero steps). */
export function bisectBracketSnapshot(
  state: BracketState = initialBracketState("continuous"),
  lang: Lang = "zh",
): SceneSnapshot {
  const preset = BRACKET_PRESETS[state.presetId];
  const current = state.history[state.history.length - 1];
  const step = bracketStep(preset, current);
  const steps = state.history.length - 1;
  const n = (value: number, digits = 4) => formatBracketNumber(value, digits);
  const root = preset.root;
  const title = lang === "en"
    ? "Which half keeps the zero between opposite signs?"
    : "手选保留哪一半，零点才留得住？";

  const branchZh =
    step.correct === "left"
      ? `f(${n(step.a)})·f(${n(step.mid)}) < 0 → 保留左半段 ${formatInterval({ a: step.a, b: step.mid })}`
      : step.correct === "right"
        ? `f(${n(step.mid)})·f(${n(step.b)}) < 0 → 保留右半段 ${formatInterval({ a: step.mid, b: step.b })}`
        : "中点处函数值为零，已找到零点";
  const branchEn =
    step.correct === "left"
      ? `f(${n(step.a)})·f(${n(step.mid)}) < 0 → keep left half ${formatInterval({ a: step.a, b: step.mid })}`
      : step.correct === "right"
        ? `f(${n(step.mid)})·f(${n(step.b)}) < 0 → keep right half ${formatInterval({ a: step.mid, b: step.b })}`
        : "The midpoint is already a zero";

  const rows = lang === "en"
    ? [
        ["Continuous example", "f(x) = x² − 2 on [1, 2]", "f(1) = −1 < 0 and f(2) = 2 > 0: opposite signs at the ends"],
        ["Midpoint", `m = ${n(step.mid)}, f(m) = ${n(step.fm)} > 0`, branchEn],
        [
          "Interval length",
          `${n(step.length)} → ${n(step.halfLength)} (halves each step)`,
          root !== null ? `Reference zero √2 ≈ ${n(root)} stays inside the bracket` : "Length halves each step",
        ],
        ["Discontinuous counterexample", "Step f(x) = −1 (x < 0), 1 (x ≥ 0)", "On [−1, 1] the ends have opposite signs, yet f(x) is never 0"],
        ["Why continuity matters", "Continuity passes the sign change to the limit point", "Halving without continuity shrinks to x = 0 where f(0) = 1 ≠ 0"],
      ]
    : [
        ["连续算例", "f(x) = x² − 2 在 [1, 2]", "f(1) = −1 < 0，f(2) = 2 > 0，端点异号"],
        ["二分中点", `m = ${n(step.mid)}，f(m) = ${n(step.fm)} > 0`, branchZh],
        [
          "区间长度",
          `${n(step.length)} → ${n(step.halfLength)}（每步减半）`,
          root !== null ? `参考零点 √2 ≈ ${n(root)} 始终落在区间内` : "每步减半",
        ],
        ["间断反例", "阶跃 f(x) = −1 (x < 0)，1 (x ≥ 0)", "在 [−1, 1] 上端点异号，但 f(x) 处处不为 0"],
        ["为什么", "连续性把异号传给极限点", "只二分不连续，区间缩到 x = 0 仍无零点"],
      ];

  const takeaway = lang === "en"
    ? `Continuity on [a, b] plus f(a)f(b) < 0 guarantees at least one zero in (a, b), not uniqueness. Keep the half whose endpoints still have opposite signs; its length is ${n(step.length)} now and halves each step (${steps} step${steps === 1 ? "" : "s"} taken). The jump example keeps opposite signs and shrinks towards x = 0, yet has no zero because it is discontinuous there.`
    : `闭区间 [a, b] 上连续且 f(a)f(b) < 0，只保证 (a, b) 内至少有一个零点，不保证唯一。每次保留端点仍异号的那一半，长度 ${n(step.length)} 每步减半（已做 ${steps} 步）。阶跃反例的端点一直异号、区间缩向 x = 0，但函数在 0 处间断，始终没有零点。`;

  return { scene: "bisect-bracket", title, takeaway, rows };
}
