// Pure single-slit diffraction model for the `slit-width` scene.
// Wavelength (600 nm) and focal length (1.00 m) stay fixed; only slit width a moves.
export const SLIT = {
  lambdaNm: 600,
  focalM: 1,
  domainDeg: 5,
  aMinUm: 5,
  aMaxUm: 400,
  aStepUm: 5,
  defaultAUm: 50,
  presetsUm: [400, 100, 50, 20, 5] as const,
} as const;

const LAMBDA_M = SLIT.lambdaNm * 1e-9;
const DOMAIN_RAD = (SLIT.domainDeg * Math.PI) / 180;

export type SlitSummary = {
  aUm: number;
  aMm: number;
  /** λ / a, the paraxial first-dark angle in radians. */
  ratio: number;
  /** Exact first-dark angle arcsin(λ / a), in degrees. */
  thetaDarkDeg: number;
  /** Paraxial first-dark angle λ / a, in degrees. */
  thetaNearDeg: number;
  /** Exact screen position f·tan(θ₁), in millimetres. */
  yFirstDarkMm: number;
  /** Paraxial screen position f·λ / a, in millimetres. */
  yNearApproxMm: number;
  /** Exact central bright width 2·f·tan(θ₁), in millimetres. */
  centralWidthMm: number;
  /** Paraxial central bright width 2·f·λ / a, in millimetres. */
  centralWidthNearMm: number;
  domainHalfWidthMm: number;
  insideDomain: boolean;
  nearAxisErrorPct: number;
  edgeIntensity: number;
  atMin: boolean;
  atMax: boolean;
};

export function clampSlitUm(raw: number): number {
  if (!Number.isFinite(raw)) throw new RangeError("Expected a finite slit width");
  const clamped = Math.min(SLIT.aMaxUm, Math.max(SLIT.aMinUm, raw));
  const snapped = Math.round(clamped / SLIT.aStepUm) * SLIT.aStepUm;
  return Math.min(SLIT.aMaxUm, Math.max(SLIT.aMinUm, snapped));
}

export function domainHalfWidthMm(): number {
  return SLIT.focalM * Math.tan(DOMAIN_RAD) * 1000;
}

export function slitRatio(aUm: number): number {
  return LAMBDA_M / (aUm * 1e-6);
}

export function firstDarkRad(aUm: number): number {
  const ratio = slitRatio(aUm);
  if (!(ratio > 0 && ratio <= 1)) throw new RangeError("First dark fringe needs λ <= a");
  return Math.asin(ratio);
}

export function screenYMm(thetaRad: number): number {
  return SLIT.focalM * Math.tan(thetaRad) * 1000;
}

export function intensityAtSlit(thetaRad: number, aUm: number): number {
  const alpha = (Math.PI * (aUm * 1e-6) * Math.sin(thetaRad)) / LAMBDA_M;
  if (Math.abs(alpha) < 1e-9) return 1;
  const s = Math.sin(alpha) / alpha;
  return s * s;
}

export function intensityAt(yMm: number, aUm: number): number {
  const y = yMm / 1000;
  const theta = Math.atan(y / SLIT.focalM);
  return intensityAtSlit(theta, aUm);
}

export function slitSummary(rawAUm: number): SlitSummary {
  if (!Number.isFinite(rawAUm)) throw new RangeError("Expected a finite slit width");
  const aUm = clampSlitUm(rawAUm);
  const ratio = slitRatio(aUm);
  const thetaExact = firstDarkRad(aUm);
  const thetaNear = ratio;
  const yExact = screenYMm(thetaExact);
  const yNear = SLIT.focalM * thetaNear * 1000;
  const domain = domainHalfWidthMm();
  return {
    aUm,
    aMm: aUm / 1000,
    ratio,
    thetaDarkDeg: (thetaExact * 180) / Math.PI,
    thetaNearDeg: (thetaNear * 180) / Math.PI,
    yFirstDarkMm: yExact,
    yNearApproxMm: yNear,
    centralWidthMm: 2 * yExact,
    centralWidthNearMm: 2 * yNear,
    domainHalfWidthMm: domain,
    insideDomain: thetaExact <= DOMAIN_RAD + 1e-12,
    nearAxisErrorPct: (Math.abs(yExact - yNear) / yExact) * 100,
    edgeIntensity: intensityAtSlit(DOMAIN_RAD, aUm),
    atMin: aUm === SLIT.aMinUm,
    atMax: aUm === SLIT.aMaxUm,
  };
}
