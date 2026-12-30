// Pure model for the `quadric-slices` scene (E2 新19).
// Surfaces of revolution x² + y² − z²/c² = ±1 (a = b = 1) cut by z = z₀.

export type QuadricSurface = "one-sheet" | "two-sheet";

export type QuadricSection =
  | { readonly kind: "ellipse"; readonly rx: number; readonly ry: number }
  | { readonly kind: "point"; readonly z: number }
  | { readonly kind: "empty" };

export const QUADRIC_SCENE_ID = "quadric-slices";
export const QUADRIC_BOOK = "campus-linear-algebra-analytic-geometry";
export const QUADRIC_CHAPTER = "6-4-quadric-surfaces";

export const QUADRIC_INITIAL_Z = 1;
export const QUADRIC_Z_MIN = -2;
export const QUADRIC_Z_MAX = 2;
export const QUADRIC_Z_STEP = 0.1;
export const QUADRIC_POINT_EPS = 1e-9;

export function resolveQuadricContext(context: { book: string; chapter: string } | undefined): boolean {
  return context?.book === QUADRIC_BOOK && context?.chapter === QUADRIC_CHAPTER;
}

export function quadricSupportsLang(lang: string): boolean {
  return lang === "zh";
}

export function cleanZ(value: number): number {
  const cleaned = Math.round(value * 10) / 10;
  return Math.abs(cleaned) < 1e-12 ? 0 : cleaned;
}

export function clampQuadricZ(value: number): number {
  return cleanZ(Math.min(QUADRIC_Z_MAX, Math.max(QUADRIC_Z_MIN, value)));
}

/** Cross-section x²/a² + y²/b² = k(z) for z = z₀, with c > 0. */
export function quadricSection(
  surface: QuadricSurface,
  z: number,
  options: { a?: number; b?: number; c?: number } = {},
): QuadricSection {
  const a = options.a ?? 1;
  const b = options.b ?? 1;
  const c = options.c ?? 1;
  if (!(a > 0 && b > 0 && c > 0)) throw new RangeError("Semiaxes a, b, c must be positive");
  const ratio = (z * z) / (c * c);
  if (surface === "one-sheet") {
    const k = Math.sqrt(1 + ratio);
    return { kind: "ellipse", rx: a * k, ry: b * k };
  }
  const relative = ratio - 1;
  if (relative < -QUADRIC_POINT_EPS) return { kind: "empty" };
  if (Math.abs(relative) <= QUADRIC_POINT_EPS) return { kind: "point", z: cleanZ(z) };
  const k = Math.sqrt(relative);
  return { kind: "ellipse", rx: a * k, ry: b * k };
}

/** Radius of the circular hoop at height z (a = b = 1), or null when the hoop does not exist. */
export function quadricHoopRadius(surface: QuadricSurface, z: number, c = 1): number | null {
  const section = quadricSection(surface, z, { c });
  return section.kind === "ellipse" ? section.rx : null;
}

export interface QuadricSliceRow {
  readonly z: number;
  readonly one: QuadricSection;
  readonly two: QuadricSection;
}

export const QUADRIC_PRESETS: readonly { readonly id: string; readonly z: number; readonly zh: string; readonly en: string }[] = [
  { id: "waist", z: 0, zh: "z = 0 细腰", en: "z = 0 waist" },
  { id: "gap", z: 0.5, zh: "z = 0.5 空截面", en: "z = 0.5 empty" },
  { id: "point", z: 1, zh: "z = 1 退化点", en: "z = 1 point" },
  { id: "ellipse", z: 1.5, zh: "z = 1.5 双叶椭圆", en: "z = 1.5 ellipse" },
];

export function quadricCompare(z: number): QuadricSliceRow {
  return compareAt(clampQuadricZ(z));
}

export function smoothZ(value: number): number {
  const z = Math.min(QUADRIC_Z_MAX, Math.max(QUADRIC_Z_MIN, value));
  const target = Math.round(z);
  return Math.abs(z - target) <= 0.015 ? target : Math.round(z * 50) / 50;
}

export function continuousQuadricCompare(value: number): QuadricSliceRow {
  return compareAt(smoothZ(value));
}

function compareAt(z0: number): QuadricSliceRow {
  return {
    z: z0,
    one: quadricSection("one-sheet", z0),
    two: quadricSection("two-sheet", z0),
  };
}
