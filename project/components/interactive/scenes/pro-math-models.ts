/**
 * Pure mathematical models for the four "pro math" interactive scenes:
 * Fourier epicycles, derivative & secant, 2×2 SVD geometry, and Edmonds–Karp max flow.
 * Zero React/DOM imports so every formula and algorithm can be verified in Node.
 */

/* ===================== 1. Fourier epicycles ===================== */

export interface BilingualLabel {
  zh: string;
  en: string;
}

export type FourierWaveformId = "square" | "sawtooth" | "triangle" | "pulse";

export interface FourierPreset extends BilingualLabel {
  id: FourierWaveformId;
  defaultHarmonics: number;
  defaultPhase: number;
  /** True when the ideal waveform has a jump discontinuity (Gibbs phenomenon). */
  hasJump: boolean;
}

export const FOURIER_MIN_HARMONICS = 1;
export const FOURIER_MAX_HARMONICS = 15;

export const FOURIER_PRESETS: readonly FourierPreset[] = [
  { id: "square", zh: "方波", en: "Square", defaultHarmonics: 5, defaultPhase: 0.9, hasJump: true },
  { id: "sawtooth", zh: "锯齿波", en: "Sawtooth", defaultHarmonics: 7, defaultPhase: 0.9, hasJump: true },
  { id: "triangle", zh: "三角波", en: "Triangle", defaultHarmonics: 5, defaultPhase: 0.9, hasJump: false },
  { id: "pulse", zh: "脉冲波", en: "Pulse", defaultHarmonics: 9, defaultPhase: 0.9, hasJump: true },
];

function clampNum(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Wrap any angle into (-π, π]. */
export function wrapFourierAngle(x: number): number {
  const twoPi = Math.PI * 2;
  let a = x % twoPi;
  if (a > Math.PI) a -= twoPi;
  if (a <= -Math.PI) a += twoPi;
  return a;
}

export function getFourierPreset(id: FourierWaveformId): FourierPreset {
  const found = FOURIER_PRESETS.find((p) => p.id === id);
  return found ?? FOURIER_PRESETS[0];
}

/**
 * Ideal target waveform f(x) on one period (-π, π]:
 *  - square:   +1 on (0, π), -1 on (-π, 0), 0 at the jumps
 *  - sawtooth: x / π, 0 at the jump ±π
 *  - triangle: 1 - 2|x| / π (peak +1 at 0, -1 at ±π)
 *  - pulse:    +1 on (-π/2, π/2), 0 elsewhere, 1/2 at the edges
 */
export function fourierTarget(id: FourierWaveformId, x: number): number {
  const a = wrapFourierAngle(x);
  switch (id) {
    case "square":
      if (Math.abs(a) < 1e-12 || Math.abs(Math.abs(a) - Math.PI) < 1e-12) return 0;
      return a > 0 ? 1 : -1;
    case "sawtooth":
      if (Math.abs(Math.abs(a) - Math.PI) < 1e-12) return 0;
      return a / Math.PI;
    case "triangle":
      return 1 - (2 * Math.abs(a)) / Math.PI;
    case "pulse": {
      const aa = Math.abs(a);
      if (Math.abs(aa - Math.PI / 2) < 1e-12) return 0.5;
      return aa < Math.PI / 2 ? 1 : 0;
    }
  }
}

/** Exact jump height of the ideal target at its discontinuities (0 for triangle). */
export function fourierJumpHeight(id: FourierWaveformId): number {
  switch (id) {
    case "square":
      return 2;
    case "sawtooth":
      return 2;
    case "triangle":
      return 0;
    case "pulse":
      return 1;
  }
}

/** Constant (DC) term a₀/2 of the real Fourier series. */
export function fourierDc(id: FourierWaveformId): number {
  return id === "pulse" ? 0.5 : 0;
}

/** Real Fourier coefficients a_k, b_k for f(x) ~ a₀/2 + Σ (a_k cos kx + b_k sin kx). */
export function fourierCoeff(id: FourierWaveformId, k: number): { a: number; b: number } {
  if (k < 1 || !Number.isInteger(k)) return { a: 0, b: 0 };
  switch (id) {
    case "square":
      return k % 2 === 1 ? { a: 0, b: 4 / (k * Math.PI) } : { a: 0, b: 0 };
    case "sawtooth":
      return { a: 0, b: (2 * (k % 2 === 1 ? 1 : -1)) / (k * Math.PI) };
    case "triangle":
      return k % 2 === 1 ? { a: 8 / (Math.PI * Math.PI * k * k), b: 0 } : { a: 0, b: 0 };
    case "pulse":
      return { a: (2 * Math.sin((k * Math.PI) / 2)) / (k * Math.PI), b: 0 };
  }
}

/** N-term Fourier partial sum S_N(θ) = a₀/2 + Σ_{k=1..N} (a_k cos kθ + b_k sin kθ). */
export function fourierPartialSum(id: FourierWaveformId, harmonics: number, theta: number): number {
  const n = clampNum(Math.floor(harmonics), 0, 200);
  let sum = fourierDc(id);
  for (let k = 1; k <= n; k++) {
    const { a, b } = fourierCoeff(id, k);
    if (a !== 0) sum += a * Math.cos(k * theta);
    if (b !== 0) sum += b * Math.sin(k * theta);
  }
  return sum;
}

const ODD_INV_SQ_SUM = (Math.PI * Math.PI) / 8; // Σ_{odd k} 1/k²
const ALL_INV_SQ_SUM = (Math.PI * Math.PI) / 6; // Σ_{k≥1} 1/k²
const ODD_INV_FOURTH_SUM = Math.pow(Math.PI, 4) / 96; // Σ_{odd k} 1/k⁴

/**
 * Exact L2 (RMS) approximation error sqrt(mean((S_N − f)²)) over one period,
 * computed from Parseval's identity as the tail energy Σ_{k>N} (a_k² + b_k²)/2.
 */
export function fourierL2Error(id: FourierWaveformId, harmonics: number): number {
  const n = Math.max(0, Math.floor(harmonics));
  switch (id) {
    case "square": {
      let partial = 0;
      for (let k = 1; k <= n; k += 2) partial += 1 / (k * k);
      return Math.sqrt(Math.max(0, (8 / (Math.PI * Math.PI)) * (ODD_INV_SQ_SUM - partial)));
    }
    case "sawtooth": {
      let partial = 0;
      for (let k = 1; k <= n; k++) partial += 1 / (k * k);
      return Math.sqrt(Math.max(0, (2 / (Math.PI * Math.PI)) * (ALL_INV_SQ_SUM - partial)));
    }
    case "triangle": {
      let partial = 0;
      for (let k = 1; k <= n; k += 2) partial += 1 / (k * k * k * k);
      return Math.sqrt(Math.max(0, (32 / Math.pow(Math.PI, 4)) * (ODD_INV_FOURTH_SUM - partial)));
    }
    case "pulse": {
      let partial = 0;
      for (let k = 1; k <= n; k += 2) partial += 1 / (k * k);
      return Math.sqrt(Math.max(0, (2 / (Math.PI * Math.PI)) * (ODD_INV_SQ_SUM - partial)));
    }
  }
}

export interface FourierStats {
  l2Error: number;
  peak: number;
  trough: number;
  peakAngle: number;
  /** Peak S_N(x) above the ideal peak +1 (0 for triangle). */
  gibbsOvershoot: number;
  /** Overshoot as a fraction of the ideal jump height (N-independent limit ≈ 0.0895). */
  gibbsFractionOfJump: number;
}

/** Sample S_N densely on [−π, π) to measure peak, trough and Gibbs overshoot. */
export function fourierStats(
  id: FourierWaveformId,
  harmonics: number,
  samples = 4096,
): FourierStats {
  const n = clampNum(Math.floor(harmonics), 1, 200);
  const count = Math.max(256, Math.floor(samples));
  let peak = -Infinity;
  let trough = Infinity;
  let peakAngle = 0;
  for (let i = 0; i < count; i++) {
    const x = -Math.PI + (i / count) * Math.PI * 2;
    const y = fourierPartialSum(id, n, x);
    if (y > peak) {
      peak = y;
      peakAngle = x;
    }
    if (y < trough) trough = y;
  }
  const jump = fourierJumpHeight(id);
  const gibbsOvershoot = Math.max(0, peak - 1);
  return {
    l2Error: fourierL2Error(id, n),
    peak,
    trough,
    peakAngle,
    gibbsOvershoot,
    gibbsFractionOfJump: jump > 0 ? gibbsOvershoot / jump : 0,
  };
}

export interface FourierEpicycle {
  /** Signed frequency k (negative for conjugate terms). */
  k: number;
  /** Radius |c_k| = hypot(a_k, b_k) / 2. */
  radius: number;
  /** Phase arg(c_k) = atan2(-b_k, a_k). */
  phase: number;
  /** Current rotation angle k·θ + phase. */
  angle: number;
  /** Cumulative real part (equals contribution to S_N after DC offset). */
  x: number;
  /** Cumulative imaginary part. */
  y: number;
}

export interface FourierChain {
  dc: number;
  epicycles: FourierEpicycle[];
  tipX: number;
  tipY: number;
}

/**
 * Complex epicycle chain: starts at (a₀/2, 0) and appends vectors
 * 2·c_k·e^{ikθ} sorted by radius descending, where c_k = (a_k − i b_k)/2.
 * The tip's real part Re(tip) is exactly S_N(θ).
 */
export function fourierEpicycleChain(
  id: FourierWaveformId,
  harmonics: number,
  theta: number,
): FourierChain {
  const n = clampNum(Math.floor(harmonics), 0, 200);
  const dc = fourierDc(id);
  const terms: Array<{ k: number; radius: number; phase: number }> = [];
  for (let k = 1; k <= n; k++) {
    const { a, b } = fourierCoeff(id, k);
    const radius = Math.hypot(a, b) / 2;
    if (radius < 1e-12) continue;
    const phase = Math.atan2(-b, a);
    terms.push({ k, radius, phase });
    terms.push({ k: -k, radius, phase: -phase });
  }
  terms.sort((p, q) => q.radius - p.radius || Math.abs(p.k) - Math.abs(q.k) || q.k - p.k);

  let x = dc;
  let y = 0;
  const epicycles: FourierEpicycle[] = [];
  for (const t of terms) {
    const angle = t.k * theta + t.phase;
    x += t.radius * Math.cos(angle);
    y += t.radius * Math.sin(angle);
    epicycles.push({ k: t.k, radius: t.radius, phase: t.phase, angle, x, y });
  }
  return { dc, epicycles, tipX: x, tipY: y };
}

/* ===================== 2. Derivative & secant ===================== */

export type DerivativeFnId = "x2" | "cubic" | "sin" | "exp";

export interface DerivativeFnPreset extends BilingualLabel {
  id: DerivativeFnId;
  formula: string;
  derivativeFormula: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  defaultX0: number;
  defaultH: number;
  hMin: number;
  hMax: number;
}

export const DERIVATIVE_MIN_ABS_H = 0.04;
export const DERIVATIVE_MAX_ABS_H = 2;
export const DERIVATIVE_ZOOM_LEVELS = [1, 4, 12] as const;

export const DERIVATIVE_PRESETS: readonly DerivativeFnPreset[] = [
  {
    id: "x2",
    zh: "二次函数 x²",
    en: "Quadratic x²",
    formula: "f(x) = x²",
    derivativeFormula: "f′(x) = 2x",
    xMin: -2.2,
    xMax: 2.2,
    yMin: -1.0,
    yMax: 5.0,
    defaultX0: 1.0,
    defaultH: 0.8,
    hMin: -DERIVATIVE_MAX_ABS_H,
    hMax: DERIVATIVE_MAX_ABS_H,
  },
  {
    id: "cubic",
    zh: "三次函数 x³ − x",
    en: "Cubic x³ − x",
    formula: "f(x) = x³ − x",
    derivativeFormula: "f′(x) = 3x² − 1",
    xMin: -1.7,
    xMax: 1.7,
    yMin: -3.4,
    yMax: 3.4,
    defaultX0: 1.0,
    defaultH: 0.5,
    hMin: -DERIVATIVE_MAX_ABS_H,
    hMax: DERIVATIVE_MAX_ABS_H,
  },
  {
    id: "sin",
    zh: "正弦 sin x",
    en: "Sine sin x",
    formula: "f(x) = sin x",
    derivativeFormula: "f′(x) = cos x",
    xMin: -2.8,
    xMax: 2.8,
    yMin: -1.5,
    yMax: 1.5,
    defaultX0: 0.6,
    defaultH: 0.9,
    hMin: -DERIVATIVE_MAX_ABS_H,
    hMax: DERIVATIVE_MAX_ABS_H,
  },
  {
    id: "exp",
    zh: "指数 e^{0.6x}",
    en: "Exponential e^{0.6x}",
    formula: "f(x) = e^{0.6x}",
    derivativeFormula: "f′(x) = 0.6·e^{0.6x}",
    xMin: -2.2,
    xMax: 2.2,
    yMin: -0.6,
    yMax: 4.2,
    defaultX0: 0.8,
    defaultH: 0.7,
    hMin: -DERIVATIVE_MAX_ABS_H,
    hMax: DERIVATIVE_MAX_ABS_H,
  },
];

export function getDerivativeFnPreset(id: DerivativeFnId): DerivativeFnPreset {
  const found = DERIVATIVE_PRESETS.find((p) => p.id === id);
  return found ?? DERIVATIVE_PRESETS[0];
}

export function evalDerivativeFn(id: DerivativeFnId, x: number): number {
  switch (id) {
    case "x2":
      return x * x;
    case "cubic":
      return x * x * x - x;
    case "sin":
      return Math.sin(x);
    case "exp":
      return Math.exp(0.6 * x);
  }
}

export function evalDerivativeExact(id: DerivativeFnId, x: number): number {
  switch (id) {
    case "x2":
      return 2 * x;
    case "cubic":
      return 3 * x * x - 1;
    case "sin":
      return Math.cos(x);
    case "exp":
      return 0.6 * Math.exp(0.6 * x);
  }
}

/** Difference quotient (f(x₀ + h) − f(x₀)) / h; falls back to f′(x₀) when h = 0. */
export function secantSlope(id: DerivativeFnId, x0: number, h: number): number {
  if (Math.abs(h) < 1e-12) return evalDerivativeExact(id, x0);
  return (evalDerivativeFn(id, x0 + h) - evalDerivativeFn(id, x0)) / h;
}

/** Absolute gap between the secant slope and the exact derivative at x₀. */
export function secantError(id: DerivativeFnId, x0: number, h: number): number {
  return Math.abs(secantSlope(id, x0, h) - evalDerivativeExact(id, x0));
}

function round4(v: number): number {
  return Math.round(v * 1e4) / 1e4;
}

export interface SecantParams {
  x0: number;
  h: number;
}

/**
 * Clamp (x₀, h) into the preset domain while guaranteeing |h| ≥ DERIVATIVE_MIN_ABS_H
 * and keeping x₀ + h inside [xMin, xMax].
 */
export function normalizeSecantParams(
  id: DerivativeFnId,
  x0: number,
  h: number,
): SecantParams {
  const meta = getDerivativeFnPreset(id);
  const minAbs = DERIVATIVE_MIN_ABS_H;
  const pad = 0.06;
  const lo = meta.xMin + pad;
  const hi = meta.xMax - pad;

  let nx0 = Number.isFinite(x0) ? x0 : meta.defaultX0;
  let nh = Number.isFinite(h) ? h : meta.defaultH;
  nx0 = clampNum(nx0, lo, hi);
  if (Math.abs(nh) < minAbs) nh = nh < 0 ? -minAbs : minAbs;
  nh = clampNum(nh, meta.hMin, meta.hMax);

  const sign = nh < 0 ? -1 : 1;
  let x1 = clampNum(nx0 + nh, lo, hi);
  let effH = x1 - nx0;
  if (Math.abs(effH) < minAbs) {
    x1 = clampNum(nx0 + sign * minAbs, lo, hi);
    effH = x1 - nx0;
    if (Math.abs(effH) < minAbs) {
      nx0 = clampNum(x1 - sign * minAbs, lo, hi);
      effH = x1 - nx0;
    }
  }
  return { x0: round4(nx0), h: round4(effH) };
}

export interface DerivativeView {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/**
 * Base preset view at zoom = 1; otherwise a local window of size (base / zoom)
 * centered on (x₀, f(x₀)) so the curve visibly flattens onto its tangent line.
 */
export function derivativeZoomView(
  id: DerivativeFnId,
  x0: number,
  zoom: number,
): DerivativeView {
  const meta = getDerivativeFnPreset(id);
  const z = Number.isFinite(zoom) && zoom > 1 ? zoom : 1;
  if (z === 1) {
    return { xMin: meta.xMin, xMax: meta.xMax, yMin: meta.yMin, yMax: meta.yMax };
  }
  const cx = x0;
  const cy = evalDerivativeFn(id, x0);
  const halfW = (meta.xMax - meta.xMin) / (2 * z);
  const halfH = (meta.yMax - meta.yMin) / (2 * z);
  return {
    xMin: cx - halfW,
    xMax: cx + halfW,
    yMin: cy - halfH,
    yMax: cy + halfH,
  };
}

/* ===================== 3. 2×2 SVD geometry ===================== */

/** Row-major 2×2 matrix: [[a, b], [c, d]]; maps (x, y) → (a·x + b·y, c·x + d·y). */
export interface Mat2x2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export type SvdPresetId = "elliptic" | "shear" | "rank1" | "reflection";

export interface SvdPreset extends BilingualLabel {
  id: SvdPresetId;
  matrix: Mat2x2;
}

export const SVD_PRESETS: readonly SvdPreset[] = [
  {
    id: "elliptic",
    zh: "椭圆拉伸",
    en: "Elliptic Stretch",
    matrix: { a: 1.8, b: 0.8, c: 0.4, d: 1.2 },
  },
  {
    id: "shear",
    zh: "剪切",
    en: "Shear",
    matrix: { a: 1, b: 1.2, c: 0, d: 1 },
  },
  {
    id: "rank1",
    zh: "秩 1 坍缩",
    en: "Rank-1 Collapse",
    matrix: { a: 1.2, b: 0.8, c: 0.6, d: 0.4 },
  },
  {
    id: "reflection",
    zh: "反射缩放",
    en: "Reflection+Scale",
    matrix: { a: -1.4, b: 0, c: 0, d: 0.9 },
  },
];

export const MAT2_IDENTITY: Mat2x2 = { a: 1, b: 0, c: 0, d: 1 };

export function getSvdPreset(id: SvdPresetId): SvdPreset {
  const found = SVD_PRESETS.find((p) => p.id === id);
  return found ?? SVD_PRESETS[0];
}

export function mat2Det(m: Mat2x2): number {
  return m.a * m.d - m.b * m.c;
}

export function mat2Trace(m: Mat2x2): number {
  return m.a + m.d;
}

export function mat2Transpose(m: Mat2x2): Mat2x2 {
  return { a: m.a, b: m.c, c: m.b, d: m.d };
}

/** Matrix product m · n. */
export function mat2Mul(m: Mat2x2, n: Mat2x2): Mat2x2 {
  return {
    a: m.a * n.a + m.b * n.c,
    b: m.a * n.b + m.b * n.d,
    c: m.c * n.a + m.d * n.c,
    d: m.c * n.b + m.d * n.d,
  };
}

/** m · v on a column vector. */
export function mat2Apply(m: Mat2x2, v: Vec2): Vec2 {
  return { x: m.a * v.x + m.b * v.y, y: m.c * v.x + m.d * v.y };
}

export function mat2MaxAbsDiff(m: Mat2x2, n: Mat2x2): number {
  return Math.max(
    Math.abs(m.a - n.a),
    Math.abs(m.b - n.b),
    Math.abs(m.c - n.c),
    Math.abs(m.d - n.d),
  );
}

export interface Matrix2Rank {
  rank: 0 | 1 | 2;
  det: number;
}

export function mat2Rank(m: Mat2x2, tol = 1e-9): 0 | 1 | 2 {
  const scale = Math.max(1, Math.abs(m.a), Math.abs(m.b), Math.abs(m.c), Math.abs(m.d));
  if (Math.abs(mat2Det(m)) > tol * scale * scale) return 2;
  const maxEntry = Math.max(Math.abs(m.a), Math.abs(m.b), Math.abs(m.c), Math.abs(m.d));
  return maxEntry > tol ? 1 : 0;
}

export interface Svd2Result {
  matrix: Mat2x2;
  /** Orthonormal columns u₁, u₂. */
  u: [Vec2, Vec2];
  /** Orthonormal columns v₁, v₂ (v₂ = 90° CCW rotation of v₁). */
  v: [Vec2, Vec2];
  /** Singular values σ₁ ≥ σ₂ ≥ 0. */
  sigma: [number, number];
  det: number;
  rank: 0 | 1 | 2;
  /** σ₁ / σ₂, or Infinity when σ₂ = 0. */
  conditionNumber: number;
  /** V is a rotation by angle alpha (radians). */
  alpha: number;
  /** True when U is a rotation (det U = +1); false when U is a reflection (det U = −1). */
  uIsRotation: boolean;
  /** Angle β of U when uIsRotation (radians). */
  beta: number;
  /** Reflection axis angle γ for U when !uIsRotation: U = R(γ) diag(1, −1) R(−γ). */
  gamma: number;
}

/**
 * Exact closed-form 2×2 SVD: A = U Σ Vᵀ with σ₁ ≥ σ₂ ≥ 0.
 * V is built as a proper rotation from the leading eigenvector of AᵀA;
 * U columns are u₁ = A v₁ / σ₁ and u₂ = ±90° rotation of u₁ chosen to match A v₂.
 */
export function svd2(m: Mat2x2): Svd2Result {
  const { a, b, c, d } = m;
  const det = a * d - b * c;
  const p = a * a + c * c; // (AᵀA)₁₁
  const q = a * b + c * d; // (AᵀA)₁₂
  const r = b * b + d * d; // (AᵀA)₂₂

  const scale = Math.max(1, p, r, Math.abs(q));
  const disc = Math.sqrt(Math.max(0, (p - r) * (p - r) + 4 * q * q));
  const lam1 = Math.max(0, (p + r + disc) / 2);
  // Use λ1·λ2 = det(AᵀA) = det(A)² to avoid catastrophic cancellation for rank-1 matrices.
  const lam2 = lam1 > 1e-300 ? Math.max(0, (det * det) / lam1) : 0;
  const sigma: [number, number] = [Math.sqrt(lam1), Math.sqrt(lam2)];

  // Leading unit eigenvector v₁ of AᵀA.
  let v1x: number;
  let v1y: number;
  if (Math.abs(q) > 1e-12 * scale) {
    // (p − λ)x + q y = 0 → direction (q, λ − p), or (λ − r, q)
    const dx = q;
    const dy = lam1 - p;
    const len = Math.hypot(dx, dy) || 1;
    v1x = dx / len;
    v1y = dy / len;
  } else if (p >= r) {
    v1x = 1;
    v1y = 0;
  } else {
    v1x = 0;
    v1y = 1;
  }
  const v1: Vec2 = { x: v1x, y: v1y };
  const v2: Vec2 = { x: -v1y, y: v1x };

  // u₁ = A v₁ / σ₁
  let u1: Vec2;
  if (sigma[0] > 1e-12) {
    const av1 = mat2Apply(m, v1);
    u1 = { x: av1.x / sigma[0], y: av1.y / sigma[0] };
    const len = Math.hypot(u1.x, u1.y) || 1;
    u1 = { x: u1.x / len, y: u1.y / len };
  } else {
    u1 = { x: 1, y: 0 };
  }
  const u2ccw: Vec2 = { x: -u1.y, y: u1.x };
  let u2: Vec2 = u2ccw;
  if (sigma[1] > 1e-12) {
    const av2 = mat2Apply(m, v2);
    if (av2.x * u2ccw.x + av2.y * u2ccw.y < 0) {
      u2 = { x: -u2ccw.x, y: -u2ccw.y };
    }
  }

  const uDet = u1.x * u2.y - u1.y * u2.x;
  const uIsRotation = uDet > 0;
  const alpha = Math.atan2(v1.y, v1.x);
  const beta = uIsRotation ? Math.atan2(u1.y, u1.x) : 0;
  // For a reflection with first column u₁ = (cos 2γ, sin 2γ): γ = ½ atan2(u₁y, u₁x).
  const gamma = uIsRotation ? 0 : Math.atan2(u1.y, u1.x) / 2;

  const rank = mat2Rank(m);
  const conditionNumber = sigma[1] > 1e-12 ? sigma[0] / sigma[1] : Infinity;

  return {
    matrix: m,
    u: [u1, u2],
    v: [v1, v2],
    sigma,
    det,
    rank,
    conditionNumber,
    alpha,
    uIsRotation,
    beta,
    gamma,
  };
}

/** Rebuild A = U Σ Vᵀ from an SVD result. */
export function svd2Reconstruct(svd: Svd2Result): Mat2x2 {
  const [u1, u2] = svd.u;
  const [v1, v2] = svd.v;
  const [s1, s2] = svd.sigma;
  return {
    a: s1 * u1.x * v1.x + s2 * u2.x * v2.x,
    b: s1 * u1.x * v1.y + s2 * u2.x * v2.y,
    c: s1 * u1.y * v1.x + s2 * u2.y * v2.x,
    d: s1 * u1.y * v1.y + s2 * u2.y * v2.y,
  };
}

function rotMat(theta: number): Mat2x2 {
  const co = Math.cos(theta);
  const si = Math.sin(theta);
  return { a: co, b: -si, c: si, d: co };
}

/**
 * Continuous 3-stage SVD pipeline matrix M(t), t ∈ [0, 3]:
 *  t = 0 → I
 *  t = 1 → Vᵀ  (right rotation by −alpha)
 *  t = 2 → Σ Vᵀ (stretch along the rotated axes by σ₁, σ₂)
 *  t = 3 → U Σ Vᵀ = A  (left rotation U, or a smooth collapse-and-flip when U is a reflection)
 */
export function svdStageMatrix(svd: Svd2Result, t: number): Mat2x2 {
  const [s1, s2] = svd.sigma;
  const vT = rotMat(-svd.alpha);

  if (t <= 0) return { ...MAT2_IDENTITY };
  if (t <= 1) {
    const s = clampNum(t, 0, 1);
    return rotMat(-svd.alpha * s);
  }
  if (t <= 2) {
    const s = clampNum(t - 1, 0, 1);
    const sigmaStep: Mat2x2 = {
      a: 1 + (s1 - 1) * s,
      b: 0,
      c: 0,
      d: 1 + (s2 - 1) * s,
    };
    return mat2Mul(sigmaStep, vT);
  }
  const s = clampNum(t - 2, 0, 1);
  const sigmaM: Mat2x2 = { a: s1, b: 0, c: 0, d: s2 };
  let uStep: Mat2x2;
  if (svd.uIsRotation) {
    uStep = rotMat(svd.beta * s);
  } else {
    // Blend I → U through singular matrices: the plane momentarily collapses to a line
    // and re-expands mirrored, matching det(U) = −1.
    const uFinal: Mat2x2 = {
      a: svd.u[0].x,
      b: svd.u[1].x,
      c: svd.u[0].y,
      d: svd.u[1].y,
    };
    uStep = {
      a: 1 + (uFinal.a - 1) * s,
      b: uFinal.b * s,
      c: uFinal.c * s,
      d: 1 + (uFinal.d - 1) * s,
    };
  }
  return mat2Mul(uStep, mat2Mul(sigmaM, vT));
}

export interface SvdStageInfo {
  /** Active stage 0..3 (integer part of t). */
  stage: 0 | 1 | 2 | 3;
  /** Local progress 0..1 inside the active stage. */
  local: number;
}

export function svdStageInfo(t: number): SvdStageInfo {
  const clamped = clampNum(t, 0, 3);
  const stage = Math.min(3, Math.floor(clamped + 1e-9)) as 0 | 1 | 2 | 3;
  const local = clamped - stage;
  return { stage, local: clampNum(local, 0, 1) };
}

/* ===================== 4. Max flow (Edmonds–Karp) ===================== */

export interface FlowEdge {
  id: number;
  from: number;
  to: number;
  capacity: number;
  /** Optional visual bend (px at canonical scale); purely cosmetic. */
  bend?: number;
}

export interface FlowNetworkPreset extends BilingualLabel {
  id: string;
  nodes: readonly string[];
  /** Normalized node positions in [0, 1] (x right, y down). */
  positions: ReadonlyArray<readonly [number, number]>;
  source: number;
  sink: number;
  edges: readonly FlowEdge[];
}

export const MAX_FLOW_PRESETS: readonly FlowNetworkPreset[] = [
  {
    id: "classic-6",
    zh: "经典六点网络",
    en: "Classic 6-Node",
    nodes: ["s", "u₁", "u₂", "v₁", "v₂", "t"],
    positions: [
      [0.09, 0.5],
      [0.33, 0.2],
      [0.33, 0.8],
      [0.66, 0.2],
      [0.66, 0.8],
      [0.91, 0.5],
    ],
    source: 0,
    sink: 5,
    edges: [
      { id: 0, from: 0, to: 1, capacity: 8 },
      { id: 1, from: 0, to: 2, capacity: 7 },
      { id: 2, from: 1, to: 3, capacity: 6 },
      { id: 3, from: 1, to: 4, capacity: 5, bend: 16 },
      { id: 4, from: 2, to: 3, capacity: 7, bend: 16 },
      { id: 5, from: 3, to: 5, capacity: 9 },
      { id: 6, from: 4, to: 5, capacity: 8 },
    ],
  },
  {
    id: "bottleneck-bridge",
    zh: "瓶颈桥网络",
    en: "Bottleneck Bridge",
    nodes: ["s", "A", "B", "C", "D", "t"],
    positions: [
      [0.09, 0.5],
      [0.33, 0.2],
      [0.33, 0.8],
      [0.66, 0.2],
      [0.66, 0.8],
      [0.91, 0.5],
    ],
    source: 0,
    sink: 5,
    edges: [
      { id: 0, from: 0, to: 1, capacity: 10 },
      { id: 1, from: 0, to: 2, capacity: 10 },
      { id: 2, from: 1, to: 2, capacity: 6, bend: 14 },
      { id: 3, from: 1, to: 3, capacity: 3 },
      { id: 4, from: 1, to: 4, capacity: 4, bend: 16 },
      { id: 5, from: 2, to: 3, capacity: 2, bend: 16 },
      { id: 6, from: 2, to: 4, capacity: 4 },
      { id: 7, from: 3, to: 5, capacity: 5 },
      { id: 8, from: 4, to: 5, capacity: 6 },
    ],
  },
];

export function getMaxFlowPreset(id: string): FlowNetworkPreset {
  const found = MAX_FLOW_PRESETS.find((p) => p.id === id);
  return found ?? MAX_FLOW_PRESETS[0];
}

/** Residual capacity of an edge in the forward (+1) or backward (−1) direction. */
export function residualCapacity(edge: FlowEdge, flow: number, direction: 1 | -1): number {
  return direction === 1 ? Math.max(0, edge.capacity - flow) : Math.max(0, flow);
}

export interface FlowPathStep {
  edgeId: number;
  /** Traversal start node (for a backward residual edge this is the original edge's `to`). */
  from: number;
  /** Traversal end node. */
  to: number;
  /** +1 = forward residual edge, −1 = backward residual edge that cancels flow. */
  direction: 1 | -1;
  /** Residual capacity available before augmenting. */
  residual: number;
}

export interface FlowAugmentStep {
  /** 1-based augmentation number. */
  index: number;
  /** Node sequence [s, …, t]. */
  nodes: number[];
  path: FlowPathStep[];
  /** Bottleneck Δ along the augmenting path. */
  bottleneck: number;
  usesBackward: boolean;
  flowBefore: number;
  flowAfter: number;
  /** Flow on every original edge after this augmentation (indexed by edge position). */
  flowsAfter: number[];
}

export interface FlowCutEdge {
  edgeId: number;
  from: number;
  to: number;
  capacity: number;
  flow: number;
}

export interface MaxFlowTrace {
  presetId: string;
  source: number;
  sink: number;
  initialFlows: number[];
  steps: FlowAugmentStep[];
  finalFlows: number[];
  maxFlow: number;
  sourceSide: number[];
  sinkSide: number[];
  cutEdges: FlowCutEdge[];
  minCutCapacity: number;
  verified: boolean;
}

export interface FlowVerification {
  valid: boolean;
  capacityOk: boolean;
  conservationOk: boolean;
  flowValue: number;
  netInflowAtSink: number;
}

/** Check 0 ≤ f(e) ≤ c(e) and flow conservation at every non-(s, t) node. */
export function verifyMaxFlow(
  net: FlowNetworkPreset,
  flows: readonly number[],
): FlowVerification {
  let capacityOk = flows.length === net.edges.length;
  const balance = new Array<number>(net.nodes.length).fill(0);
  for (let i = 0; i < net.edges.length; i++) {
    const e = net.edges[i];
    const f = flows[i] ?? 0;
    if (!Number.isFinite(f) || f < -1e-9 || f > e.capacity + 1e-9) capacityOk = false;
    balance[e.from] -= f;
    balance[e.to] += f;
  }
  let conservationOk = true;
  for (let v = 0; v < net.nodes.length; v++) {
    if (v === net.source || v === net.sink) continue;
    if (Math.abs(balance[v]) > 1e-9) conservationOk = false;
  }
  const rawFlowValue = -balance[net.source];
  const flowValue = rawFlowValue === 0 ? 0 : rawFlowValue;
  const rawInflow = balance[net.sink];
  const netInflowAtSink = rawInflow === 0 ? 0 : rawInflow;
  const valid =
    capacityOk &&
    conservationOk &&
    Math.abs(flowValue - netInflowAtSink) < 1e-9 &&
    flowValue >= -1e-9;
  return { valid, capacityOk, conservationOk, flowValue, netInflowAtSink };
}

/**
 * Edmonds–Karp max flow with deterministic BFS (edges scanned in declaration order,
 * forward residual checked before backward residual). Returns every augmentation
 * step, the final flows, and the min-cut (S, T) proving |f_max| = c(S, T).
 */
export function solveMaxFlow(presetId: string): MaxFlowTrace {
  const net = getMaxFlowPreset(presetId);
  const nodeCount = net.nodes.length;
  const edgeCount = net.edges.length;
  const flows = new Array<number>(edgeCount).fill(0);
  const steps: FlowAugmentStep[] = [];
  let total = 0;
  const eps = 1e-9;

  while (steps.length < 2000) {
    const parentEdge = new Array<number>(nodeCount).fill(-1);
    const parentDir = new Array<1 | -1>(nodeCount).fill(1);
    const visited = new Array<boolean>(nodeCount).fill(false);
    visited[net.source] = true;
    const queue: number[] = [net.source];
    for (let head = 0; head < queue.length && !visited[net.sink]; head++) {
      const u = queue[head];
      for (let ei = 0; ei < edgeCount; ei++) {
        const e = net.edges[ei];
        if (e.from === u && flows[ei] < e.capacity - eps && !visited[e.to]) {
          visited[e.to] = true;
          parentEdge[e.to] = ei;
          parentDir[e.to] = 1;
          queue.push(e.to);
          if (e.to === net.sink) break;
        } else if (e.to === u && flows[ei] > eps && !visited[e.from]) {
          visited[e.from] = true;
          parentEdge[e.from] = ei;
          parentDir[e.from] = -1;
          queue.push(e.from);
          if (e.from === net.sink) break;
        }
      }
    }
    if (!visited[net.sink]) break;

    const revPath: FlowPathStep[] = [];
    let cur = net.sink;
    let guard = 0;
    while (cur !== net.source && guard++ <= nodeCount + edgeCount) {
      const ei = parentEdge[cur];
      if (ei < 0) break;
      const dir = parentDir[cur];
      const e = net.edges[ei];
      const residual = dir === 1 ? e.capacity - flows[ei] : flows[ei];
      revPath.push({
        edgeId: ei,
        from: dir === 1 ? e.from : e.to,
        to: dir === 1 ? e.to : e.from,
        direction: dir,
        residual,
      });
      cur = dir === 1 ? e.from : e.to;
    }
    revPath.reverse();
    const bottleneck = revPath.reduce((m, p) => Math.min(m, p.residual), Infinity);
    const flowBefore = total;
    for (const p of revPath) {
      flows[p.edgeId] += p.direction * bottleneck;
    }
    total += bottleneck;
    steps.push({
      index: steps.length + 1,
      nodes: [net.source, ...revPath.map((p) => p.to)],
      path: revPath,
      bottleneck,
      usesBackward: revPath.some((p) => p.direction === -1),
      flowBefore,
      flowAfter: total,
      flowsAfter: [...flows],
    });
  }

  // Final residual reachability from s gives the minimum cut (S, T).
  const reach = new Array<boolean>(nodeCount).fill(false);
  reach[net.source] = true;
  const queue: number[] = [net.source];
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    for (let ei = 0; ei < edgeCount; ei++) {
      const e = net.edges[ei];
      if (e.from === u && flows[ei] < e.capacity - eps && !reach[e.to]) {
        reach[e.to] = true;
        queue.push(e.to);
      } else if (e.to === u && flows[ei] > eps && !reach[e.from]) {
        reach[e.from] = true;
        queue.push(e.from);
      }
    }
  }
  const sourceSide = net.nodes.map((_, i) => i).filter((i) => reach[i]);
  const sinkSide = net.nodes.map((_, i) => i).filter((i) => !reach[i]);
  const cutEdges: FlowCutEdge[] = [];
  net.edges.forEach((e, ei) => {
    if (reach[e.from] && !reach[e.to]) {
      cutEdges.push({
        edgeId: e.id,
        from: e.from,
        to: e.to,
        capacity: e.capacity,
        flow: flows[ei],
      });
    }
  });
  const minCutCapacity = cutEdges.reduce((acc, e) => acc + e.capacity, 0);
  const verification = verifyMaxFlow(net, flows);
  const verified = verification.valid && Math.abs(total - minCutCapacity) < eps;

  return {
    presetId: net.id,
    source: net.source,
    sink: net.sink,
    initialFlows: new Array<number>(edgeCount).fill(0),
    steps,
    finalFlows: [...flows],
    maxFlow: total,
    sourceSide,
    sinkSide,
    cutEdges,
    minCutCapacity,
    verified,
  };
}

export interface FlowSnapshot {
  /** 0 = initial network; 1..steps.length = after k-th augmentation; steps.length + 1 = final cut view. */
  stepIndex: number;
  flows: number[];
  totalFlow: number;
  step: FlowAugmentStep | null;
  isFinal: boolean;
}

export function maxFlowStepCount(trace: MaxFlowTrace): number {
  return trace.steps.length + 1;
}

export function flowSnapshot(trace: MaxFlowTrace, stepIndex: number): FlowSnapshot {
  const finalIndex = trace.steps.length + 1;
  const idx = clampNum(Math.floor(stepIndex), 0, finalIndex);
  if (idx === 0) {
    return {
      stepIndex: 0,
      flows: [...trace.initialFlows],
      totalFlow: 0,
      step: null,
      isFinal: false,
    };
  }
  if (idx >= finalIndex) {
    return {
      stepIndex: finalIndex,
      flows: [...trace.finalFlows],
      totalFlow: trace.maxFlow,
      step: null,
      isFinal: true,
    };
  }
  const step = trace.steps[idx - 1];
  return {
    stepIndex: idx,
    flows: [...step.flowsAfter],
    totalFlow: step.flowAfter,
    step,
    isFinal: false,
  };
}
