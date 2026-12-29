import type { SceneContext } from "../types";

export type Rat = { n: number; d: number };

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

export function rat(n: number, d = 1): Rat {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) {
    throw new RangeError("Rational expects integers and a nonzero denominator");
  }
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const factor = gcd(n, d);
  return { n: n / factor, d: d / factor };
}

export const RAT_ZERO: Rat = Object.freeze({ n: 0, d: 1 });
export const RAT_ONE: Rat = Object.freeze({ n: 1, d: 1 });

export function ratAdd(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function ratSub(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function ratMul(a: Rat, b: Rat): Rat {
  return rat(a.n * b.n, a.d * b.d);
}

export function ratDiv(a: Rat, b: Rat): Rat {
  if (b.n === 0) throw new RangeError("Division by zero in elimination");
  return rat(a.n * b.d, a.d * b.n);
}

export function ratNeg(a: Rat): Rat {
  return rat(-a.n, a.d);
}

export function ratIsZero(a: Rat): boolean {
  return a.n === 0;
}

export function ratEq(a: Rat, b: Rat): boolean {
  return a.n === b.n && a.d === b.d;
}

export function ratIsInteger(a: Rat): boolean {
  return a.d === 1;
}

/** Compare |a| with |b|: negative when |a| < |b|. */
export function ratCompareAbs(a: Rat, b: Rat): number {
  return Math.abs(a.n) * b.d - Math.abs(b.n) * a.d;
}

export function ratToNumber(a: Rat): number {
  return a.n / a.d;
}

/** Linear text for aria labels, tests and table cells: integer or n/d. */
export function ratToText(a: Rat): string {
  return a.d === 1 ? String(a.n) : `${a.n}/${a.d}`;
}

export const ROW_COUNT = 3;
export const VARIABLE_COUNT = 3;
export const COLUMN_COUNT = VARIABLE_COUNT + 1;

export type RowReductionPreset = {
  id: string;
  /** Three augmented rows: [a11 a12 a13 | b1], ... */
  matrix: readonly (readonly number[])[];
};

export type RowChoice =
  | { kind: "swap"; row: number }
  | { kind: "eliminate"; row: number }
  | { kind: "advance" };

export type ReductionPivot = { row: number; col: number; value: Rat };

export type ReductionOp =
  | { kind: "swap"; a: number; b: number; rowABefore: Rat[]; rowBBefore: Rat[] }
  | {
      kind: "eliminate";
      target: number;
      pivotRow: number;
      col: number;
      multiplier: Rat;
      pivotRowValues: Rat[];
      beforeRow: Rat[];
      afterRow: Rat[];
      beforeB: Rat;
      afterB: Rat;
    }
  | { kind: "advance"; pivot?: ReductionPivot; skippedColumn?: number };

export type ReductionState = {
  matrix: Rat[][];
  /** Next pivot row (0..ROW_COUNT); reaching ROW_COUNT means finished. */
  row: number;
  /** Next pivot column (0..VARIABLE_COUNT); reaching VARIABLE_COUNT means finished. */
  col: number;
  pivots: ReductionPivot[];
  swaps: number;
  /** Operation that produced this state from the previous one. */
  op?: ReductionOp;
};

export type ReductionStatus =
  | { kind: "progress" }
  | {
      kind: "unique";
      solution: Rat[];
      backSub: { col: number; row: number; value: Rat }[];
      det: Rat;
      verified: boolean;
    }
  | { kind: "none"; inconsistentRow: number; rankA: number; rankAug: number }
  | { kind: "infinite"; freeColumns: number[]; rankA: number };

export type RowReductionPresetGroup = {
  id: "mit" | "campus";
  presets: readonly RowReductionPreset[];
  defaultId: string;
};

const MIT_PRESETS: readonly RowReductionPreset[] = [
  { id: "lecture", matrix: [[1, 2, 1, 2], [3, 8, 1, 12], [0, 4, 1, 2]] },
  { id: "swap-eight", matrix: [[1, 2, 1, 2], [3, 6, 1, 12], [0, 4, 1, 2]] },
  { id: "singular", matrix: [[1, 2, 1, 2], [3, 8, 1, 12], [0, 4, -4, 2]] },
];

const CAMPUS_PRESETS: readonly RowReductionPreset[] = [
  { id: "example-1", matrix: [[3, 13, -6, 4], [1, 2, 4, 1], [-1, -1, -7, 0]] },
  { id: "example-1-1", matrix: [[2, -1, 3, 1], [4, 2, 5, 4], [2, 1, 2, 5]] },
  { id: "example-1-3", matrix: [[-2, 1, 1, 1], [1, -2, 1, -2], [1, 1, -2, 4]] },
];

/** Preset groups by chapter: MIT lecture 2 vs. campus 4.1. Unknown contexts fall back to MIT. */
export function rowPresetsFor(context?: SceneContext): RowReductionPresetGroup {
  if (
    context?.book === "campus-linear-algebra-analytic-geometry" &&
    context.chapter === "4-1-elimination-method"
  ) {
    return { id: "campus", presets: CAMPUS_PRESETS, defaultId: "example-1" };
  }
  return { id: "mit", presets: MIT_PRESETS, defaultId: "lecture" };
}

export function getRowPreset(group: RowReductionPresetGroup, id: string): RowReductionPreset {
  return group.presets.find(preset => preset.id === id) ??
    group.presets.find(preset => preset.id === group.defaultId) ??
    group.presets[0];
}

function validatePreset(preset: RowReductionPreset): void {
  if (preset.matrix.length !== ROW_COUNT) {
    throw new RangeError("Expected a three-row augmented matrix");
  }
  for (const row of preset.matrix) {
    if (row.length !== COLUMN_COUNT || row.some(value => !Number.isSafeInteger(value))) {
      throw new RangeError("Expected three integer coefficients plus one right-hand side per row");
    }
  }
}

export function initialReduction(preset: RowReductionPreset): ReductionState {
  validatePreset(preset);
  return {
    matrix: preset.matrix.map(row => row.map(value => rat(value))),
    row: 0,
    col: 0,
    pivots: [],
    swaps: 0,
  };
}

export function isReductionDone(state: ReductionState): boolean {
  return state.row >= ROW_COUNT || state.col >= VARIABLE_COUNT;
}

/**
 * Valid next operations for the current pivot slot (row, col):
 * zero pivot with a nonzero entry below allows only row swaps (rescue);
 * zero pivot with zeros below advances past the column;
 * nonzero pivot clears each nonzero row below one at a time, or may swap the pivot row with one below.
 */
export function reductionChoices(state: ReductionState): RowChoice[] {
  if (isReductionDone(state)) return [];
  const { row, col, matrix } = state;
  const nonzeroBelow: number[] = [];
  for (let candidate = row + 1; candidate < ROW_COUNT; candidate++) {
    if (!ratIsZero(matrix[candidate][col])) nonzeroBelow.push(candidate);
  }
  if (ratIsZero(matrix[row][col])) {
    if (nonzeroBelow.length) return nonzeroBelow.map(candidate => ({ kind: "swap" as const, row: candidate }));
    return [{ kind: "advance" }];
  }
  if (nonzeroBelow.length) {
    return [
      ...nonzeroBelow.map(candidate => ({ kind: "eliminate" as const, row: candidate })),
      ...nonzeroBelow.map(candidate => ({ kind: "swap" as const, row: candidate })),
    ];
  }
  return [{ kind: "advance" }];
}

/** Hand-friendly strategy: pivot on the smallest nonzero magnitude in the column (ties -> smaller row). */
export function canonicalChoice(state: ReductionState): RowChoice | undefined {
  const choices = reductionChoices(state);
  if (!choices.length) return undefined;
  const { row, col, matrix } = state;
  let best = -1;
  for (let candidate = row; candidate < ROW_COUNT; candidate++) {
    if (ratIsZero(matrix[candidate][col])) continue;
    if (best < 0 || ratCompareAbs(matrix[candidate][col], matrix[best][col]) < 0) best = candidate;
  }
  if (best > row) {
    const swap = choices.find(choice => choice.kind === "swap" && choice.row === best);
    if (swap) return swap;
  }
  const eliminate = choices.find(choice => choice.kind === "eliminate");
  if (eliminate) return eliminate;
  return choices.find(choice => choice.kind === "advance");
}

function sameChoice(left: RowChoice, right: RowChoice): boolean {
  if (left.kind !== right.kind) return false;
  if (left.kind === "advance" || right.kind === "advance") return true;
  return left.row === right.row;
}

export function applyReductionChoice(state: ReductionState, choice: RowChoice): ReductionState {
  if (!reductionChoices(state).some(candidate => sameChoice(candidate, choice))) {
    throw new RangeError("Unavailable row operation for this state");
  }
  const { row, col, matrix } = state;
  const next = matrix.map(line => line.map(value => ({ ...value })));
  if (choice.kind === "swap") {
    const other = choice.row;
    const rowABefore = matrix[row];
    const rowBBefore = matrix[other];
    [next[row], next[other]] = [next[other], next[row]];
    return {
      ...state,
      matrix: next,
      swaps: state.swaps + 1,
      op: { kind: "swap", a: row, b: other, rowABefore, rowBBefore },
    };
  }
  if (choice.kind === "eliminate") {
    const target = choice.row;
    const pivotRowValues = matrix[row];
    const beforeRow = matrix[target];
    const multiplier = ratDiv(matrix[target][col], matrix[row][col]);
    const afterRow = matrix[target].map((value, j) => ratSub(value, ratMul(multiplier, pivotRowValues[j])));
    next[target] = afterRow;
    return {
      ...state,
      matrix: next,
      op: {
        kind: "eliminate",
        target,
        pivotRow: row,
        col,
        multiplier,
        pivotRowValues,
        beforeRow,
        afterRow,
        beforeB: beforeRow[VARIABLE_COUNT],
        afterB: afterRow[VARIABLE_COUNT],
      },
    };
  }
  if (!ratIsZero(matrix[row][col])) {
    const pivot: ReductionPivot = { row, col, value: matrix[row][col] };
    return {
      ...state,
      matrix: next,
      row: row + 1,
      col: col + 1,
      pivots: [...state.pivots, pivot],
      op: { kind: "advance", pivot },
    };
  }
  return {
    ...state,
    matrix: next,
    col: col + 1,
    op: { kind: "advance", skippedColumn: col },
  };
}

function verifyAgainstPreset(preset: RowReductionPreset, solution: readonly Rat[]): boolean {
  return preset.matrix.every(line => {
    let sum = RAT_ZERO;
    for (let j = 0; j < VARIABLE_COUNT; j++) {
      sum = ratAdd(sum, ratMul(rat(line[j]), solution[j]));
    }
    return ratEq(sum, rat(line[VARIABLE_COUNT]));
  });
}

export function reductionStatus(state: ReductionState, preset: RowReductionPreset): ReductionStatus {
  if (!isReductionDone(state)) return { kind: "progress" };
  const { matrix, pivots, swaps } = state;
  const inconsistentRow = matrix.findIndex(line =>
    line.slice(0, VARIABLE_COUNT).every(ratIsZero) && !ratIsZero(line[VARIABLE_COUNT]),
  );
  const rankA = pivots.length;
  if (inconsistentRow >= 0) {
    return { kind: "none", inconsistentRow, rankA, rankAug: rankA + 1 };
  }
  if (rankA === VARIABLE_COUNT) {
    const solution: Rat[] = Array.from({ length: VARIABLE_COUNT }, () => RAT_ZERO);
    const backSub: { col: number; row: number; value: Rat }[] = [];
    for (let col = VARIABLE_COUNT - 1; col >= 0; col--) {
      const pivot = pivots.find(item => item.col === col);
      if (!pivot) throw new Error("Missing pivot for a full-rank system");
      let rhs = matrix[pivot.row][VARIABLE_COUNT];
      for (let j = col + 1; j < VARIABLE_COUNT; j++) {
        rhs = ratSub(rhs, ratMul(matrix[pivot.row][j], solution[j]));
      }
      const value = ratDiv(rhs, matrix[pivot.row][col]);
      solution[col] = value;
      backSub.push({ col, row: pivot.row, value });
    }
    let det = rat(swaps % 2 === 0 ? 1 : -1);
    for (const pivot of pivots) det = ratMul(det, pivot.value);
    return {
      kind: "unique",
      solution,
      backSub,
      det,
      verified: verifyAgainstPreset(preset, solution),
    };
  }
  const pivotColumns = new Set(pivots.map(pivot => pivot.col));
  const freeColumns: number[] = [];
  for (let col = 0; col < VARIABLE_COUNT; col++) {
    if (!pivotColumns.has(col)) freeColumns.push(col);
  }
  return { kind: "infinite", freeColumns, rankA };
}

export function determinantOfPreset(preset: RowReductionPreset): Rat {
  validatePreset(preset);
  const a = preset.matrix;
  const minor = (r1: number, r2: number, c1: number, c2: number) =>
    a[r1][c1] * a[r2][c2] - a[r1][c2] * a[r2][c1];
  const det =
    a[0][0] * minor(1, 2, 1, 2) -
    a[0][1] * minor(1, 2, 0, 2) +
    a[0][2] * minor(1, 2, 0, 1);
  return rat(det);
}

export type ReductionWalk = {
  states: ReductionState[];
  status: ReductionStatus;
};

/** Follow canonicalChoice from the initial augmented matrix until elimination finishes. */
export function walkReduction(preset: RowReductionPreset): ReductionWalk {
  const states: ReductionState[] = [initialReduction(preset)];
  for (let step = 0; step < 24; step++) {
    const state = states[states.length - 1];
    const choice = canonicalChoice(state);
    if (!choice) break;
    states.push(applyReductionChoice(state, choice));
  }
  const last = states[states.length - 1];
  if (!isReductionDone(last)) throw new Error("Row reduction did not finish");
  return { states, status: reductionStatus(last, preset) };
}

export const ROW_LABELS = ["r₁", "r₂", "r₃"] as const;

/** MIT lecture 2 uses x, y, z; campus 4.1 uses x₁, x₂, x₃. */
export function rowVariableNames(group: RowReductionPresetGroup): readonly [string, string, string] {
  return group.id === "campus" ? ["x₁", "x₂", "x₃"] : ["x", "y", "z"];
}

export function matrixRowText(row: readonly Rat[]): string {
  return row.map(ratToText).join(" ");
}

export function matrixText(matrix: readonly (readonly Rat[])[]): string {
  return matrix.map(row => matrixRowText(row)).join("; ");
}

function signedTermText(coeff: Rat, label: string): { negative: boolean; body: string } | undefined {
  if (coeff.n === 0) return undefined;
  const negative = coeff.n < 0;
  const abs = rat(Math.abs(coeff.n), coeff.d);
  const body = abs.n === 1 && abs.d === 1 && label ? label : `${ratToText(abs)}${label}`;
  return { negative, body };
}

/** Join signed terms: [{1,x},{2,y},{-2,z}] -> "x + 2y - 2z". */
export function signedLinearText(terms: readonly { coeff: Rat; label: string }[], fallback = "0"): string {
  let out = "";
  for (const { coeff, label } of terms) {
    const piece = signedTermText(coeff, label);
    if (!piece) continue;
    if (!out) out = piece.negative ? `-${piece.body}` : piece.body;
    else out += piece.negative ? ` - ${piece.body}` : ` + ${piece.body}`;
  }
  return out || fallback;
}

/** "2y - 2z = 6" for one augmented row. */
export function equationText(row: readonly Rat[], vars: readonly string[] = ["x", "y", "z"]): string {
  const left = signedLinearText(
    row.slice(0, VARIABLE_COUNT).map((coeff, j) => ({ coeff, label: vars[j] ?? "" })),
  );
  return `${left} = ${ratToText(row[VARIABLE_COUNT])}`;
}

/** "[0 2 -2 | 6]" */
export function augRowText(row: readonly Rat[]): string {
  return `[${row.slice(0, VARIABLE_COUNT).map(ratToText).join(" ")} | ${ratToText(row[VARIABLE_COUNT])}]`;
}

export function augMatrixText(matrix: readonly (readonly Rat[])[]): string {
  return matrix.map(augRowText).join("; ");
}

/** "r₂ - 3r₁" / "r₃ + r₁" */
export function rowOpLabel(op: Extract<ReductionOp, { kind: "eliminate" }>): string {
  const negative = op.multiplier.n < 0;
  const abs = rat(Math.abs(op.multiplier.n), op.multiplier.d);
  const coefficient = abs.n === 1 && abs.d === 1 ? "" : ratToText(abs);
  return `${ROW_LABELS[op.target]} ${negative ? "+" : "-"} ${coefficient}${ROW_LABELS[op.pivotRow]}`;
}

/** "[3 8 1 | 12] - 3×[1 2 1 | 2] = [0 2 -2 | 6]" */
export function eliminationRowText(op: Extract<ReductionOp, { kind: "eliminate" }>): string {
  const negative = op.multiplier.n < 0;
  const abs = rat(Math.abs(op.multiplier.n), op.multiplier.d);
  const coefficient = abs.n === 1 && abs.d === 1 ? "" : `${ratToText(abs)}×`;
  return `${augRowText(op.beforeRow)} ${negative ? "+" : "-"} ${coefficient}${augRowText(op.pivotRowValues)} = ${augRowText(op.afterRow)}`;
}

/** "12 - 3×2 = 6" / "0 + 1 = 1": the augmented column update. */
export function combineRowText(op: Extract<ReductionOp, { kind: "eliminate" }>): string {
  const negative = op.multiplier.n < 0;
  const abs = rat(Math.abs(op.multiplier.n), op.multiplier.d);
  const coefficient = abs.n === 1 && abs.d === 1 ? "" : `${ratToText(abs)}×`;
  const pivotB = op.pivotRowValues[VARIABLE_COUNT];
  return `${ratToText(op.beforeB)} ${negative ? "+" : "-"} ${coefficient}${ratToText(pivotB)} = ${ratToText(op.afterB)}`;
}

/** "6 + 8 - 2 = 12": substitute a rational solution into an original row. */
export function productCheckText(originalRow: readonly number[], solution: readonly Rat[]): string {
  const products = solution.map((value, j) => ratMul(rat(originalRow[j]), value));
  const left = signedLinearText(products.map(coeff => ({ coeff, label: "" })));
  return `${left} = ${originalRow[VARIABLE_COUNT]}`;
}

export function signOfSwaps(swaps: number): string {
  return swaps % 2 === 0 ? "+1" : "-1";
}

export function valueListText(values: readonly Rat[], separator: string): string {
  return values.map(value => ratToText(value)).join(separator);
}
