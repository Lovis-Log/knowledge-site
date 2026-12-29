// Pure work model for the `work-area` scene.
// A linear force F(x) = 2x - 6 N on x in [0, 6] m gives equal negative and
// positive areas over the whole interval: -9 J from 0 to 3 m, +9 J from 3 to 6 m.
export const WORK_AREA = {
  xMin: 0,
  xMax: 6,
  step: 0.25,
  zeroAt: 3,
  defaultB: 6,
  k: 2,
  c: -6,
} as const;

export type WorkRegime = "zero" | "negative" | "mixed" | "cancels";

export type WorkSplit = {
  b: number;
  force: number;
  /** Area above the x-axis in joules (>= 0). */
  positive: number;
  /** Signed area below the x-axis in joules (<= 0). */
  negative: number;
  total: number;
  cancels: boolean;
  regime: WorkRegime;
};

export function forceAt(x: number): number {
  return WORK_AREA.k * x + WORK_AREA.c;
}

/** Antiderivative of forceAt, chosen so that workTotal(0) = 0. */
export function workAntiderivative(x: number): number {
  return x * x - 6 * x;
}

export function workTotal(b: number): number {
  return workAntiderivative(b) - workAntiderivative(WORK_AREA.xMin);
}

export function clampB(raw: number): number {
  if (!Number.isFinite(raw)) throw new RangeError("Expected a finite endpoint");
  const clamped = Math.min(WORK_AREA.xMax, Math.max(WORK_AREA.xMin, raw));
  const snapped = Math.round(clamped / WORK_AREA.step) * WORK_AREA.step;
  return Math.min(WORK_AREA.xMax, Math.max(WORK_AREA.xMin, snapped));
}

export function workSummary(rawB: number): WorkSplit {
  if (!Number.isFinite(rawB)) throw new RangeError("Expected a finite endpoint");
  const b = clampB(rawB);
  const totalRaw = workTotal(b);
  const zero = WORK_AREA.zeroAt;
  const positive = b <= zero ? 0 : totalRaw - workTotal(zero);
  const negative = b <= zero ? totalRaw : workTotal(zero);
  const total = positive + negative;
  const cancels = b === WORK_AREA.xMax;
  const regime: WorkRegime = b === WORK_AREA.xMin ? "zero" : b <= zero ? "negative" : cancels ? "cancels" : "mixed";
  return {
    b,
    force: forceAt(b),
    positive: positive === 0 ? 0 : positive,
    negative: negative === 0 ? 0 : negative,
    total: total === 0 ? 0 : total,
    cancels,
    regime,
  };
}
