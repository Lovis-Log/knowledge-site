// Pure model for the `basis-coordinates` scene (E2 新17 / 复29 / 复30).
// Shared by the client scene component and the server-only snapshot builder.

export type Vec2 = readonly [number, number];

export interface Mat2 {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

export type BasisVariant = "textbook" | "jennifer" | "similarity";

export const BASIS_SCENE_ID = "basis-coordinates";
export const BASIS_DEPENDENT_EPS = 1e-9;

const KEY_TEXTBOOK = "campus-linear-algebra-analytic-geometry/4-4-bases-and-coordinates";
const KEY_JENNIFER = "3b1b-essence-of-linear-algebra/13-change-of-basis";
const KEY_SIMILARITY = "mit-linear-algebra/31-change-of-basis";

const POSITIONS: Readonly<Record<string, BasisVariant>> = {
  [KEY_TEXTBOOK]: "textbook",
  [KEY_JENNIFER]: "jennifer",
  [KEY_SIMILARITY]: "similarity",
};

/** Which lesson owns this instance; undefined when the chapter is not registered. */
export function resolveBasisVariant(
  context: { book: string; chapter: string } | undefined,
): BasisVariant | undefined {
  if (!context) return undefined;
  const key = `${context.book}/${context.chapter}`;
  return Object.hasOwn(POSITIONS, key) ? POSITIONS[key] : undefined;
}

export function basisSupportsLang(variant: BasisVariant, lang: string): boolean {
  if (lang === "zh") return true;
  return lang === "en" && variant !== "textbook";
}

// ---------- shared helpers ----------

export const clean = (value: number): number => (Math.abs(value) < 1e-12 ? 0 : value);

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function snapValue(value: number, step: number, min: number, max: number): number {
  const snapped = Math.round(clamp(value, min, max) / step) * step;
  return clean(clamp(snapped, min, max));
}

export function dot2(a: Vec2, b: Vec2): number {
  return clean(a[0] * b[0] + a[1] * b[1]);
}

export function det2(a: Vec2, b: Vec2): number {
  return clean(a[0] * b[1] - a[1] * b[0]);
}

export function vecEq(a: Vec2, b: Vec2, eps = 1e-9): boolean {
  return Math.abs(a[0] - b[0]) <= eps && Math.abs(a[1] - b[1]) <= eps;
}

export function matFromCols(c1: Vec2, c2: Vec2): Mat2 {
  return { a: c1[0], b: c2[0], c: c1[1], d: c2[1] };
}

export function matDet(m: Mat2): number {
  return clean(m.a * m.d - m.b * m.c);
}

export function matApply(m: Mat2, v: Vec2): Vec2 {
  return [clean(m.a * v[0] + m.b * v[1]), clean(m.c * v[0] + m.d * v[1])];
}

export function matInverse(m: Mat2): Mat2 | null {
  const det = matDet(m);
  if (Math.abs(det) < BASIS_DEPENDENT_EPS) return null;
  return { a: clean(m.d / det), b: clean(-m.b / det), c: clean(-m.c / det), d: clean(m.a / det) };
}

export function matMul(left: Mat2, right: Mat2): Mat2 {
  return matFromCols(
    matApply(left, [right.a, right.c]),
    matApply(left, [right.b, right.d]),
  );
}

export function matRows(m: Mat2): readonly [Vec2, Vec2] {
  return [
    [m.a, m.b],
    [m.c, m.d],
  ];
}

export function rotateVector(v: Vec2, degrees: number): Vec2 {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [clean(v[0] * cos - v[1] * sin), clean(v[0] * sin + v[1] * cos)];
}

export function vectorAngleDeg(v: Vec2): number {
  const deg = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

// ---------- number formatting ----------

export function fmtNumber(value: number, maxDigits = 2): string {
  if (!Number.isFinite(value)) return "—";
  const limit = 10 ** maxDigits;
  const rounded = Math.round(value * limit) / limit;
  if (Object.is(rounded, -0) || Math.abs(rounded) < 0.5 / limit) return "0";
  const text = String(Math.abs(rounded));
  return (rounded < 0 ? "−" : "") + text;
}

export function fmtVec(v: Vec2, maxDigits = 2): string {
  return `(${fmtNumber(v[0], maxDigits)}, ${fmtNumber(v[1], maxDigits)})`;
}

export function fmtMatrix(m: Mat2, maxDigits = 2): string {
  const [r1, r2] = matRows(m);
  return `[[${fmtNumber(r1[0], maxDigits)}, ${fmtNumber(r1[1], maxDigits)}], [${fmtNumber(r2[0], maxDigits)}, ${fmtNumber(r2[1], maxDigits)}]]`;
}

// ---------- 新17: textbook basis change (旧基 → 新基, 过渡矩阵) ----------

export interface TextbookState {
  readonly b1: Vec2;
  readonly b2: Vec2;
}

export const TEXTBOOK_B: Vec2 = [2, 3];
export const TEXTBOOK_INITIAL: TextbookState = { b1: [1, 0], b2: [1, 1] };
export const TEXTBOOK_RANGE = 3.8;
export const TEXTBOOK_HANDLE_LIMIT = 2.5;
export const TEXTBOOK_SNAP = 0.5;

export interface TextbookPreset {
  readonly id: string;
  readonly zh: string;
  readonly en: string;
  readonly state: TextbookState;
}

export const TEXTBOOK_PRESETS: readonly TextbookPreset[] = [
  { id: "sample", zh: "书中斜基", en: "Chapter basis", state: { b1: [1, 0], b2: [1, 1] } },
  { id: "standard", zh: "标准基", en: "Standard basis", state: { b1: [1, 0], b2: [0, 1] } },
  { id: "dependent", zh: "共线", en: "Collinear", state: { b1: [1, 0], b2: [2, 0] } },
];

export interface TextbookReadout {
  readonly b: Vec2;
  readonly b1: Vec2;
  readonly b2: Vec2;
  readonly matrix: Mat2;
  readonly det: number;
  readonly dependent: boolean;
  readonly inverse: Mat2 | null;
  readonly coords: Vec2 | null;
}

export function textbookMatrix(state: TextbookState): Mat2 {
  return matFromCols(state.b1, state.b2);
}

export function textbookReadout(state: TextbookState, b: Vec2 = TEXTBOOK_B): TextbookReadout {
  const matrix = textbookMatrix(state);
  const det = matDet(matrix);
  const dependent = Math.abs(det) < BASIS_DEPENDENT_EPS;
  const inverse = dependent ? null : matInverse(matrix);
  const coords = inverse ? matApply(inverse, b) : null;
  return { b, b1: state.b1, b2: state.b2, matrix, det, dependent, inverse, coords };
}

export function clampBasisVector(p: Vec2, previous: Vec2): Vec2 {
  const x = snapValue(p[0], TEXTBOOK_SNAP, -TEXTBOOK_HANDLE_LIMIT, TEXTBOOK_HANDLE_LIMIT);
  const y = snapValue(p[1], TEXTBOOK_SNAP, -TEXTBOOK_HANDLE_LIMIT, TEXTBOOK_HANDLE_LIMIT);
  // A zero basis vector has no direction; keep the last valid handle position instead.
  if (Math.hypot(x, y) < 0.5) return previous;
  return [x, y];
}

export function isTextbookPreset(state: TextbookState, preset: TextbookPreset): boolean {
  return vecEq(state.b1, preset.state.b1) && vecEq(state.b2, preset.state.b2);
}

// ---------- 复29: 3Blue1Brown Jennifer's language (她的坐标 ↔ 我们的坐标) ----------

// A = [[2, -1], [1, 1]]: columns are her basis vectors b1 = (2, 1), b2 = (-1, 1) in our coordinates.
export const JENNIFER_A: Mat2 = { a: 2, b: -1, c: 1, d: 1 };
export const JENNIFER_BASIS: readonly [Vec2, Vec2] = [
  [2, 1],
  [-1, 1],
];
export const JENNIFER_INVERSE: Mat2 = { a: 1 / 3, b: 1 / 3, c: -1 / 3, d: 2 / 3 };
export const JENNIFER_UNIT_LIMIT = 6; // c = units / 3, units ∈ [-6, 6]
export const JENNIFER_RANGE = 6.4;
export const JENNIFER_INITIAL_UNITS: readonly [number, number] = [5, 1]; // c = (5/3, 1/3) ↔ x = (3, 2)
export const JENNIFER_INITIAL_DIRECTION: JenniferDirection = "to-ours";

export type JenniferDirection = "to-ours" | "to-hers";
export type JenniferUnits = readonly [number, number];

export interface JenniferPreset {
  readonly id: string;
  readonly zh: string;
  readonly en: string;
  readonly units: JenniferUnits;
}

export const JENNIFER_PRESETS: readonly JenniferPreset[] = [
  { id: "start", zh: "她的 (5/3, 1/3)", en: "Her (5/3, 1/3)", units: [5, 1] },
  { id: "lecture", zh: "她的 (−1, 2)", en: "Her (−1, 2)", units: [-3, 6] },
];

export interface JenniferReadout {
  readonly units: JenniferUnits;
  /** her coordinates c = units / 3 */
  readonly c: Vec2;
  /** x = A c, kept as numerators over 3 for exact display */
  readonly xNumerators: readonly [number, number];
  readonly x: Vec2;
  /** coordinates after applying A⁻¹ to x, kept as numerators over 3 */
  readonly backUnits: readonly [number, number];
  readonly roundTrip: boolean;
}

export function clampJenniferUnits(units: readonly [number, number]): JenniferUnits {
  return [
    clamp(Math.round(units[0]), -JENNIFER_UNIT_LIMIT, JENNIFER_UNIT_LIMIT),
    clamp(Math.round(units[1]), -JENNIFER_UNIT_LIMIT, JENNIFER_UNIT_LIMIT),
  ];
}

export function jenniferReadout(rawUnits: readonly [number, number]): JenniferReadout {
  const units = clampJenniferUnits(rawUnits);
  const [u1, u2] = units;
  const nx = 2 * u1 - u2;
  const ny = u1 + u2;
  const xNumerators = [nx, ny] as const;
  const backUnits = [Math.round((nx + ny) / 3), Math.round((-nx + 2 * ny) / 3)] as const;
  const roundTrip = backUnits[0] === u1 && backUnits[1] === u2;
  return {
    units,
    c: [u1 / 3, u2 / 3],
    xNumerators,
    x: [nx / 3, ny / 3],
    backUnits,
    roundTrip,
  };
}

/** Convert a point in our coordinates to the nearest her-coordinate lattice point (multiples of 1/3). */
export function jenniferFromPoint(p: Vec2): JenniferUnits {
  // x = ((2u1 - u2)/3, (u1 + u2)/3) ⇒ u1 = x1 + x2, u2 = -x1 + 2x2.
  return clampJenniferUnits([Math.round(p[0] + p[1]), Math.round(-p[0] + 2 * p[1])]);
}

/** Exact integer numerator over 3 for display, e.g. 5 → "5/3", 3 → "1", −4 → "−4/3". */
export function fmtThird(numerator: number): string {
  if (numerator === 0) return "0";
  if (numerator % 3 === 0) return numerator < 0 ? `−${-numerator / 3}` : String(numerator / 3);
  return numerator < 0 ? `−${-numerator}/3` : `${numerator}/3`;
}

export function fmtThirdVec(pair: readonly [number, number]): string {
  return `(${fmtThird(pair[0])}, ${fmtThird(pair[1])})`;
}

/** Numeric round trip through A and A⁻¹ for arbitrary real coordinates (used by tests and readouts). */
export function jenniferRoundTrip(c: Vec2): { x: Vec2; back: Vec2; error: number } {
  const x = matApply(JENNIFER_A, c);
  const inverse = matInverse(JENNIFER_A)!;
  const back = matApply(inverse, x);
  const error = Math.hypot(back[0] - c[0], back[1] - c[1]);
  return { x, back, error };
}

// ---------- 复30: MIT 31 change of basis and similar matrices ----------

// Fixed map A = [[3, 1], [1, 3]]; its eigenbasis (1, 1), (1, -1) gives B = diag(4, 2).
export const SIMILARITY_A: Mat2 = { a: 3, b: 1, c: 1, d: 3 };
export const SIMILARITY_RANGE = 4.6;
export const SIMILARITY_HANDLE_LIMIT = 2.5;
export const SIMILARITY_SNAP = 0.5;
export const SIMILARITY_V_LIMIT = 1;
export const SIMILARITY_V_STEP = 0.5;

export interface SimilarityState {
  readonly w1: Vec2;
  readonly w2: Vec2;
  readonly v: Vec2;
}

export const SIMILARITY_INITIAL: SimilarityState = { w1: [1, 1], w2: [1, -1], v: [1, 0] };

export interface SimilarityPreset {
  readonly id: string;
  readonly zh: string;
  readonly en: string;
  readonly w1: Vec2;
  readonly w2: Vec2;
}

export const SIMILARITY_PRESETS: readonly SimilarityPreset[] = [
  { id: "eigen", zh: "特征向量基", en: "Eigenvector basis", w1: [1, 1], w2: [1, -1] },
  { id: "standard", zh: "标准基", en: "Standard basis", w1: [1, 0], w2: [0, 1] },
  { id: "skew", zh: "斜基", en: "Skew basis", w1: [1, 0], w2: [1, 1] },
  { id: "dependent", zh: "共线", en: "Collinear", w1: [1, 1], w2: [2, 2] },
];

export interface SimilarityReadout {
  readonly dependent: boolean;
  readonly det: number;
  readonly M: Mat2;
  readonly Minv: Mat2 | null;
  readonly B: Mat2 | null;
  readonly v: Vec2;
  readonly Av: Vec2;
  readonly vNew: Vec2 | null;
  readonly route1New: Vec2 | null;
  readonly route1Old: Vec2 | null;
  readonly route2New: Vec2 | null;
  readonly match: boolean | null;
}

export function similarityMatrix(state: Pick<SimilarityState, "w1" | "w2">): Mat2 {
  return matFromCols(state.w1, state.w2);
}

export function similarityReadout(state: SimilarityState): SimilarityReadout {
  const M = similarityMatrix(state);
  const det = matDet(M);
  const dependent = Math.abs(det) < BASIS_DEPENDENT_EPS;
  const Minv = dependent ? null : matInverse(M);
  const Av = matApply(SIMILARITY_A, state.v);
  if (!Minv) {
    return { dependent: true, det, M, Minv: null, B: null, v: state.v, Av, vNew: null, route1New: null, route1Old: null, route2New: null, match: null };
  }
  const B = matMul(matMul(Minv, SIMILARITY_A), M);
  const vNew = matApply(Minv, state.v);
  const route1New = matApply(B, vNew);
  const route1Old = matApply(M, route1New);
  const route2New = matApply(Minv, Av);
  const match = Math.hypot(route1New[0] - route2New[0], route1New[1] - route2New[1]) < 1e-9;
  return { dependent: false, det, M, Minv, B, v: state.v, Av, vNew, route1New, route1Old, route2New, match };
}

export function clampSimilarityVector(p: Vec2, previous: Vec2): Vec2 {
  const x = snapValue(p[0], SIMILARITY_SNAP, -SIMILARITY_HANDLE_LIMIT, SIMILARITY_HANDLE_LIMIT);
  const y = snapValue(p[1], SIMILARITY_SNAP, -SIMILARITY_HANDLE_LIMIT, SIMILARITY_HANDLE_LIMIT);
  if (Math.hypot(x, y) < 0.5) return previous;
  return [x, y];
}

export function clampSimilarityProbe(v: Vec2): Vec2 {
  return [
    snapValue(v[0], SIMILARITY_V_STEP, -SIMILARITY_V_LIMIT, SIMILARITY_V_LIMIT),
    snapValue(v[1], SIMILARITY_V_STEP, -SIMILARITY_V_LIMIT, SIMILARITY_V_LIMIT),
  ];
}

export function isSimilarityPreset(state: Pick<SimilarityState, "w1" | "w2">, preset: SimilarityPreset): boolean {
  return vecEq(state.w1, preset.w1) && vecEq(state.w2, preset.w2);
}

// Pointer controls use a finer lattice than the original discrete exercises.
export function smoothVector(p: Vec2, previous: Vec2, limit: number, parallel?: Vec2): Vec2 {
  const component = (v: number) => Math.abs(v - Math.round(v)) < 0.04
    ? clamp(Math.round(v), -limit, limit)
    : snapValue(v, 0.05, -limit, limit);
  const v: Vec2 = [component(p[0]), component(p[1])];
  const length = Math.hypot(...v);
  if (!length) return previous;
  if (length < 0.5) return [v[0] / (2 * length), v[1] / (2 * length)];
  if (parallel && Math.abs(det2(p, parallel)) < 0.04 * Math.hypot(...parallel)) {
    const k = dot2(v, parallel) / dot2(parallel, parallel);
    const aligned: Vec2 = [k * parallel[0], k * parallel[1]];
    if (Math.hypot(...aligned) >= 0.5 && aligned.every(x => Math.abs(x) <= limit)) return aligned;
  }
  return v;
}

export function jenniferContinuousReadout(c: Vec2) {
  return { c, ...jenniferRoundTrip(c) };
}

export function fmtSmartThird(v: number): string {
  const n = Math.round(3 * v);
  return Math.abs(3 * v - n) < 1e-4 ? fmtThird(n) : fmtNumber(v, 2);
}

export function jenniferPointer(p: Vec2, shift: boolean): Vec2 {
  const c = matApply(JENNIFER_INVERSE, p);
  const nearThird = (v: number) => Math.abs(v - Math.round(v * 3) / 3) < 0.04;
  const magnetic = shift || c.every(nearThird);
  const adjust = (v: number) => magnetic && nearThird(v)
    ? clamp(Math.round(v * 3) / 3, -2, 2)
    : snapValue(v, 0.02, -2, 2);
  return [adjust(c[0]), adjust(c[1])];
}

// Liang–Barsky: intersect the parameter interval with each plot half-plane.
export function clipLineSegment(x1: number, y1: number, x2: number, y2: number,
  minX: number, minY: number, maxX: number, maxY: number): [Vec2, Vec2] | null {
  const dx = x2 - x1, dy = y2 - y1;
  let start = 0, end = 1;
  for (const [p, q] of [[-dx, x1 - minX], [dx, maxX - x1], [-dy, y1 - minY], [dy, maxY - y1]]) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    if (p < 0) start = Math.max(start, q / p);
    else end = Math.min(end, q / p);
    if (start > end) return null;
  }
  return [[x1 + start * dx, y1 + start * dy], [x1 + end * dx, y1 + end * dy]];
}
