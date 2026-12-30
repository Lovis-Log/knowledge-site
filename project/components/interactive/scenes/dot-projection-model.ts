// Pure model for the `dot-projection` scene (E2 新18 / 复31).
// Shared by the client scene component and the server-only snapshot builder.

import { clean, clamp, fmtNumber, snapValue, type Vec2 } from "./basis-coordinates-model";

export type DotVariant = "textbook" | "duality";

export const DOT_SCENE_ID = "dot-projection";

const KEY_TEXTBOOK = "campus-linear-algebra-analytic-geometry/3-2-dot-cross-and-mixed-products";
const KEY_DUALITY = "3b1b-essence-of-linear-algebra/09-dot-products-and-duality";

const POSITIONS: Readonly<Record<string, DotVariant>> = {
  [KEY_TEXTBOOK]: "textbook",
  [KEY_DUALITY]: "duality",
};

export function resolveDotVariant(
  context: { book: string; chapter: string } | undefined,
): DotVariant | undefined {
  if (!context) return undefined;
  const key = `${context.book}/${context.chapter}`;
  return Object.hasOwn(POSITIONS, key) ? POSITIONS[key] : undefined;
}

export function dotSupportsLang(variant: DotVariant, lang: string): boolean {
  if (lang === "zh") return true;
  return lang === "en" && variant !== "textbook";
}

export function dot2(a: Vec2, b: Vec2): number {
  return clean(a[0] * b[0] + a[1] * b[1]);
}

export function vecLength(v: Vec2): number {
  return Math.hypot(v[0], v[1]);
}

export function unitVector(v: Vec2): Vec2 | null {
  const len = vecLength(v);
  if (len < 1e-9) return null;
  return [clean(v[0] / len), clean(v[1] / len)];
}

// ---------- 新18: 3-2 数量积与有向投影 ----------

export const DOT_B: Vec2 = [3, 0];
export const DOT_UNIT: Vec2 = [1, 0];
export const DOT_INITIAL_A: Vec2 = [2, 2];
export const DOT_RANGE = 4.2;
export const DOT_A_LIMIT = 2.5;
export const DOT_SNAP = 0.25;

export type ProjectionSign = "positive" | "zero" | "negative";
export type AngleKind = "acute" | "right" | "obtuse";

export interface DotPreset {
  readonly id: string;
  readonly zh: string;
  readonly en: string;
  readonly a: Vec2;
}

export const DOT_PRESETS: readonly DotPreset[] = [
  { id: "acute", zh: "锐角", en: "Acute", a: [2, 2] },
  { id: "right", zh: "直角", en: "Right angle", a: [0, 2] },
  { id: "obtuse", zh: "钝角", en: "Obtuse", a: [-2, 2] },
];

export interface ProjectionResult {
  readonly valid: true;
  readonly a: Vec2;
  readonly b: Vec2;
  readonly unit: Vec2;
  readonly bLength: number;
  readonly aLength: number;
  readonly dot: number;
  readonly projection: number;
  readonly length: number;
  readonly thetaDeg: number | null;
  readonly sign: ProjectionSign;
  readonly angleKind: AngleKind | null;
  readonly foot: Vec2;
}

export interface InvalidProjection {
  readonly valid: false;
  readonly reason: "zero-direction";
}

export function projectOn(a: Vec2, b: Vec2 = DOT_B): ProjectionResult | InvalidProjection {
  const bLength = vecLength(b);
  if (bLength < 1e-9) return { valid: false, reason: "zero-direction" };
  const unit: Vec2 = [clean(b[0] / bLength), clean(b[1] / bLength)];
  const aLength = vecLength(a);
  const dot = dot2(a, b);
  const projection = clean(dot / bLength); // a · b⁰
  const length = clean(Math.abs(projection));
  const thetaDeg =
    aLength < 1e-9
      ? null
      : clean((Math.acos(clamp(dot / (aLength * bLength), -1, 1)) * 180) / Math.PI);
  const sign: ProjectionSign = projection > 1e-9 ? "positive" : projection < -1e-9 ? "negative" : "zero";
  let angleKind: AngleKind | null = null;
  if (thetaDeg !== null) {
    if (Math.abs(thetaDeg - 90) < 1e-6) angleKind = "right";
    else if (thetaDeg < 90) angleKind = "acute";
    else angleKind = "obtuse";
  }
  const foot: Vec2 = [clean(unit[0] * projection), clean(unit[1] * projection)];
  return { valid: true, a, b, unit, bLength, aLength, dot, projection, length, thetaDeg, sign, angleKind, foot };
}

export function clampDotA(p: Vec2, previous: Vec2): Vec2 {
  const x = snapValue(p[0], DOT_SNAP, -DOT_A_LIMIT, DOT_A_LIMIT);
  const y = snapValue(p[1], DOT_SNAP, -DOT_A_LIMIT, DOT_A_LIMIT);
  // Keep a non-zero vector so the angle between a and b stays defined.
  if (Math.hypot(x, y) < 0.5) return previous;
  return [x, y];
}

export function rotateDotATo(v: Vec2, degrees: number): Vec2 {
  const length = vecLength(v);
  if (length < 1e-9) return DOT_INITIAL_A;
  const rad = (degrees * Math.PI) / 180;
  const limit = DOT_RANGE - 0.2;
  const x = clamp(length * Math.cos(rad), -limit, limit);
  const y = clamp(length * Math.sin(rad), -limit, limit);
  return [clean(x), clean(y)];
}

export function dotAngleDeg(v: Vec2): number {
  const deg = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

// ---------- 复31: 3Blue1Brown 09 单位向量与非单位向量 ----------

// Unit direction v̂ = (3/5, 4/5), fixed w = (5, 0): w · v̂ = 3 exactly.
export const DUAL_U: Vec2 = [3 / 5, 4 / 5];
export const DUAL_U_FRACTION = "(3/5, 4/5)";
export const DUAL_W: Vec2 = [5, 0];
export const DUAL_INITIAL_LENGTH = 3;
export const DUAL_LENGTH_MIN = 0.5;
export const DUAL_LENGTH_MAX = 5;
export const DUAL_LENGTH_STEP = 0.5;
export const DUAL_PROJECTION = 3; // w · v̂ = 5 * 3/5

export interface DualityReadout {
  readonly length: number;
  readonly u: Vec2;
  readonly v: Vec2;
  readonly w: Vec2;
  readonly projection: number;
  readonly lengthProj: number;
  readonly dot: number;
  readonly foot: Vec2;
  readonly thetaDeg: number;
}

export function clampDualLength(value: number): number {
  return snapValue(value, DUAL_LENGTH_STEP, DUAL_LENGTH_MIN, DUAL_LENGTH_MAX);
}

export function dualityReadout(rawLength: number): DualityReadout {
  return readLength(clampDualLength(rawLength));
}

export function smoothDualLength(value: number): number {
  return snapValue(value, 0.05, DUAL_LENGTH_MIN, DUAL_LENGTH_MAX);
}

export function continuousDualityReadout(value: number): DualityReadout {
  return readLength(smoothDualLength(value));
}

function readLength(length: number): DualityReadout {
  const u = DUAL_U;
  const v: Vec2 = [clean(length * u[0]), clean(length * u[1])];
  const w = DUAL_W;
  const projection = clean(dot2(w, u)); // 3
  const dot = clean(dot2(w, v)); // 3 * length
  const foot: Vec2 = [clean(projection * u[0]), clean(projection * u[1])]; // (9/5, 12/5), independent of length
  const thetaDeg = clean((Math.acos(clamp(projection / vecLength(w), -1, 1)) * 180) / Math.PI);
  return { length, u, v, w, projection, lengthProj: Math.abs(projection), dot, foot, thetaDeg };
}

/** Project a pointer position onto the fixed ray to change only |v|. */
export function dualLengthFromPoint(p: Vec2): number {
  return clampDualLength(dot2(p, DUAL_U));
}

export function fmtDualLength(length: number): string {
  return fmtNumber(length, 2);
}
