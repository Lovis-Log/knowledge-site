// Pure model for the `least-squares` scene: straight-line least squares with
// vertical residuals, shared by the modelling chapter (supplementary univariate
// slice) and the MIT linear algebra lecture (three-point example and the
// orthogonality check e·1 = 0, e·t = 0 against the columns of A).

export interface LsPoint {
  x: number;
  y: number;
}

export interface LsPreset {
  id: "modeling" | "la16";
  points: readonly LsPoint[];
  /** b₀ (or C) = step0 · i0, with integer grid index i0. */
  step0: number;
  i0Min: number;
  i0Max: number;
  /** b₁ (or D) = step1 · i1, with integer grid index i1. */
  step1: number;
  i1Min: number;
  i1Max: number;
  defaultI0: number;
  defaultI1: number;
  /** Fixed x positions of the two line handles. */
  handleXa: number;
  handleXb: number;
  domain: { xMin: number; xMax: number; yMin: number; yMax: number };
  xticks: readonly number[];
  yticks: readonly number[];
}

export type LsPresetId = LsPreset["id"];

export const LS_PRESETS: Record<LsPresetId, LsPreset> = {
  // Supplementary univariate slice for chapter 12 (not the textbook data):
  // x = 1..5, y = 2, 4, 5, 8, 9. Optimum (b₀, b₁) = (0.2, 1.8), SSE = 0.8.
  // The default line (0.4, 1.4) starts away from the optimum: SSE = 7.4.
  modeling: {
    id: "modeling",
    points: [
      { x: 1, y: 2 },
      { x: 2, y: 4 },
      { x: 3, y: 5 },
      { x: 4, y: 8 },
      { x: 5, y: 9 },
    ],
    step0: 0.05,
    i0Min: -20,
    i0Max: 80,
    step1: 0.05,
    i1Min: 0,
    i1Max: 60,
    defaultI0: 8,
    defaultI1: 28,
    handleXa: 2,
    handleXb: 4,
    domain: { xMin: 0.5, xMax: 5.5, yMin: 0, yMax: 10.5 },
    xticks: [1, 2, 3, 4, 5],
    yticks: [0, 2, 4, 6, 8, 10],
  },
  // MIT 18.06 lecture 16: (t, b) = (1,1), (2,2), (3,2), b = C + D t.
  // Optimum C = 2/3, D = 1/2, e = (−1/6, 1/3, −1/6), Q = 1/6.
  // Twelfths are exact grid nodes, so the default state is the exact optimum.
  la16: {
    id: "la16",
    points: [
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
    ],
    step0: 1 / 12,
    i0Min: 0,
    i0Max: 18,
    step1: 1 / 12,
    i1Min: 0,
    i1Max: 18,
    defaultI0: 8,
    defaultI1: 6,
    handleXa: 1.5,
    handleXb: 2.75,
    domain: { xMin: 0.5, xMax: 3.5, yMin: 0, yMax: 2.6 },
    xticks: [1, 2, 3],
    yticks: [0, 1, 2],
  },
};

export function lsPresetForContext(
  context?: { book: string; chapter: string },
): LsPresetId | undefined {
  if (!context) return undefined;
  if (context.book === "mit-linear-algebra" && context.chapter === "16-least-squares") {
    return "la16";
  }
  if (context.book === "python-math-modeling" && context.chapter === "12-regression-analysis") {
    return "modeling";
  }
  return undefined;
}

export function getLsPreset(id: LsPresetId): LsPreset {
  return LS_PRESETS[id];
}

export interface LsLine {
  b0: number;
  b1: number;
}

export function lsLine(preset: LsPreset, i0: number, i1: number): LsLine {
  return { b0: preset.step0 * i0, b1: preset.step1 * i1 };
}

export function lsClampIndices(
  preset: LsPreset,
  i0: number,
  i1: number,
): { i0: number; i1: number } {
  const clampIndex = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Math.round(Number.isFinite(value) ? value : min)));
  return {
    i0: clampIndex(i0, preset.i0Min, preset.i0Max),
    i1: clampIndex(i1, preset.i1Min, preset.i1Max),
  };
}

export function lsResiduals(points: readonly LsPoint[], b0: number, b1: number): number[] {
  return points.map(point => point.y - (b0 + b1 * point.x));
}

export function lsSse(points: readonly LsPoint[], b0: number, b1: number): number {
  return lsResiduals(points, b0, b1).reduce((sum, value) => sum + value * value, 0);
}

export interface LsFit {
  b0: number;
  b1: number;
  sse: number;
  residuals: number[];
}

/** Closed-form least-squares line (normal equations for one predictor). */
export function lsClosedForm(points: readonly LsPoint[]): LsFit {
  const n = points.length;
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / n;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const point of points) {
    sxx += (point.x - meanX) ** 2;
    sxy += (point.x - meanX) * (point.y - meanY);
  }
  const b1 = sxy / sxx;
  const b0 = meanY - b1 * meanX;
  const residuals = lsResiduals(points, b0, b1);
  const sse = residuals.reduce((sum, value) => sum + value * value, 0);
  return { b0, b1, sse, residuals };
}

export interface LsChecks {
  residuals: number[];
  sse: number;
  /** e · 1 (column of ones of the design matrix); equals −½ ∂Q/∂b₀. */
  sumResidual: number;
  /** e · x (second column of the design matrix); equals −½ ∂Q/∂b₁. */
  sumXResidual: number;
  gradient0: number;
  gradient1: number;
}

export function lsChecks(points: readonly LsPoint[], b0: number, b1: number): LsChecks {
  const residuals = lsResiduals(points, b0, b1);
  const sse = residuals.reduce((sum, value) => sum + value * value, 0);
  const sumResidual = residuals.reduce((sum, value) => sum + value, 0);
  const sumXResidual = residuals.reduce((sum, value, index) => sum + value * points[index].x, 0);
  return {
    residuals,
    sse,
    sumResidual,
    sumXResidual,
    gradient0: -2 * sumResidual,
    gradient1: -2 * sumXResidual,
  };
}

/** Grid indices nearest to the closed-form least-squares solution. */
export function lsOptimumIndices(preset: LsPreset): { i0: number; i1: number } {
  const fit = lsClosedForm(preset.points);
  return lsClampIndices(preset, fit.b0 / preset.step0, fit.b1 / preset.step1);
}

export function lsIsOptimal(preset: LsPreset, i0: number, i1: number): boolean {
  const optimum = lsOptimumIndices(preset);
  return optimum.i0 === i0 && optimum.i1 === i1;
}

/** Dragging the level handle translates the line while keeping its slope. */
export function lsDragLevel(
  preset: LsPreset,
  i0: number,
  i1: number,
  pointerY: number,
  xa: number,
): { i0: number; i1: number } {
  const { b1 } = lsLine(preset, i0, i1);
  const b0 = pointerY - b1 * xa;
  return lsClampIndices(preset, b0 / preset.step0, i1);
}

/** Dragging the slope handle rotates the line around the fixed point at xa. */
export function lsDragSlope(
  preset: LsPreset,
  i0: number,
  i1: number,
  pointerY: number,
  xa: number,
  xb: number,
): { i0: number; i1: number } {
  const { b0, b1 } = lsLine(preset, i0, i1);
  const ya = b0 + b1 * xa;
  if (Math.abs(xb - xa) < 1e-9) return { i0, i1 };
  const rawB1 = (pointerY - ya) / (xb - xa);
  const i1New = lsClampIndices(preset, 0, rawB1 / preset.step1).i1;
  const newB1 = preset.step1 * i1New;
  const newB0 = ya - newB1 * xa;
  const i0New = lsClampIndices(preset, newB0 / preset.step0, i1New).i0;
  return { i0: i0New, i1: i1New };
}
