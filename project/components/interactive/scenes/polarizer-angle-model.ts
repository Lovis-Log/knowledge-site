// Pure Malus's-law model for the `polarizer-angle` scene.
// Fixed linearly polarized incident light (0°) and a rotating ideal analyzer.
export const POLARIZER = {
  alphaMinDeg: 0,
  alphaMaxDeg: 90,
  stepDeg: 1,
  defaultAlphaDeg: 45,
  i0: 1,
} as const;

export type PolarizerLevel = "full" | "half" | "zero" | "partial";

export type PolarizerSummary = {
  alphaDeg: number;
  /** |cos α|, the transmitted amplitude ratio E∥ / E₀. */
  cosAlpha: number;
  /** |sin α|, the absorbed amplitude ratio E⊥ / E₀. */
  sinAlpha: number;
  /** cos² α, the transmitted intensity ratio. */
  intensityRatio: number;
  intensity: number;
  level: PolarizerLevel;
  atMin: boolean;
  atMax: boolean;
};

export function clampAlphaDeg(raw: number): number {
  if (!Number.isFinite(raw)) throw new RangeError("Expected a finite angle");
  const clamped = Math.min(POLARIZER.alphaMaxDeg, Math.max(POLARIZER.alphaMinDeg, raw));
  return Math.round(clamped / POLARIZER.stepDeg) * POLARIZER.stepDeg;
}

export function transmissionAt(alphaDeg: number): number {
  const rad = (alphaDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  return c * c;
}

export function intensityAt(alphaDeg: number, i0: number = POLARIZER.i0): number {
  return i0 * transmissionAt(alphaDeg);
}

export function polarizerSummary(rawAlpha: number): PolarizerSummary {
  if (!Number.isFinite(rawAlpha)) throw new RangeError("Expected a finite angle");
  const alphaDeg = clampAlphaDeg(rawAlpha);
  const rad = (alphaDeg * Math.PI) / 180;
  const cosAlpha = Math.abs(Math.cos(rad));
  const sinAlpha = Math.abs(Math.sin(rad));
  const intensityRatio = transmissionAt(alphaDeg);
  const level: PolarizerLevel =
    alphaDeg === POLARIZER.alphaMinDeg
      ? "full"
      : alphaDeg === POLARIZER.alphaMaxDeg
        ? "zero"
        : alphaDeg === 45
          ? "half"
          : "partial";
  return {
    alphaDeg,
    cosAlpha,
    sinAlpha,
    intensityRatio,
    intensity: POLARIZER.i0 * intensityRatio,
    level,
    atMin: alphaDeg === POLARIZER.alphaMinDeg,
    atMax: alphaDeg === POLARIZER.alphaMaxDeg,
  };
}
