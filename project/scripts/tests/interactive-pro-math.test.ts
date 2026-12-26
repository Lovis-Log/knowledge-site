import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DERIVATIVE_MIN_ABS_H,
  DERIVATIVE_PRESETS,
  DERIVATIVE_ZOOM_LEVELS,
  FOURIER_MAX_HARMONICS,
  FOURIER_MIN_HARMONICS,
  FOURIER_PRESETS,
  MAX_FLOW_PRESETS,
  SVD_PRESETS,
  derivativeZoomView,
  evalDerivativeExact,
  evalDerivativeFn,
  flowSnapshot,
  fourierCoeff,
  fourierDc,
  fourierEpicycleChain,
  fourierJumpHeight,
  fourierL2Error,
  fourierPartialSum,
  fourierStats,
  fourierTarget,
  getFourierPreset,
  getMaxFlowPreset,
  mat2Apply,
  mat2Det,
  mat2MaxAbsDiff,
  mat2Mul,
  mat2Rank,
  mat2Transpose,
  maxFlowStepCount,
  normalizeSecantParams,
  secantError,
  secantSlope,
  solveMaxFlow,
  svd2,
  svd2Reconstruct,
  svdStageInfo,
  svdStageMatrix,
  verifyMaxFlow,
  wrapFourierAngle,
  type Mat2x2,
  type Vec2,
} from "../../components/interactive/scenes/pro-math-models";

/* ===================== 1. Fourier epicycles ===================== */

function approx(actual: number, expected: number, tol = 1e-9, label = "") {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`,
  );
}

test("fourier presets expose the four waveforms with valid default harmonics", () => {
  assert.deepEqual(
    FOURIER_PRESETS.map((p) => p.id),
    ["square", "sawtooth", "triangle", "pulse"],
  );
  for (const preset of FOURIER_PRESETS) {
    assert.ok(preset.defaultHarmonics >= FOURIER_MIN_HARMONICS);
    assert.ok(preset.defaultHarmonics <= FOURIER_MAX_HARMONICS);
    assert.equal(getFourierPreset(preset.id).id, preset.id);
  }
  assert.equal(getFourierPreset("square").hasJump, true);
  assert.equal(getFourierPreset("triangle").hasJump, false);
});

test("fourierTarget reproduces exact reference samples and wrap-around periodicity", () => {
  approx(wrapFourierAngle(Math.PI), Math.PI);
  approx(wrapFourierAngle(-Math.PI), Math.PI);
  approx(wrapFourierAngle((5 * Math.PI) / 2), Math.PI / 2);
  approx(wrapFourierAngle((-7 * Math.PI) / 2), Math.PI / 2);

  // Square wave
  assert.equal(fourierTarget("square", Math.PI / 2), 1);
  assert.equal(fourierTarget("square", -Math.PI / 2), -1);
  assert.equal(fourierTarget("square", 0), 0);
  // Sawtooth
  assert.equal(fourierTarget("sawtooth", Math.PI / 2), 0.5);
  assert.equal(fourierTarget("sawtooth", -Math.PI / 2), -0.5);
  assert.equal(fourierTarget("sawtooth", -Math.PI / 4), -0.25);
  // Triangle
  assert.equal(fourierTarget("triangle", 0), 1);
  assert.equal(fourierTarget("triangle", Math.PI / 2), 0);
  assert.equal(fourierTarget("triangle", Math.PI), -1);
  assert.equal(fourierTarget("triangle", -Math.PI / 2), 0);
  // Rectangular pulse
  assert.equal(fourierTarget("pulse", 0), 1);
  assert.equal(fourierTarget("pulse", Math.PI / 3), 1);
  assert.equal(fourierTarget("pulse", Math.PI / 2), 0.5);
  assert.equal(fourierTarget("pulse", (2 * Math.PI) / 3), 0);
  assert.equal(fourierTarget("pulse", -Math.PI), 0);
});

test("fourierCoeff matches analytic coefficients and jump heights", () => {
  // Square: b_k = 4/(kπ) for odd k, 0 otherwise
  assert.deepEqual(fourierCoeff("square", 1), { a: 0, b: 4 / Math.PI });
  assert.deepEqual(fourierCoeff("square", 2), { a: 0, b: 0 });
  approx(fourierCoeff("square", 3).b, 4 / (3 * Math.PI));
  // Sawtooth: b_k = 2(-1)^{k+1}/(kπ)
  approx(fourierCoeff("sawtooth", 1).b, 2 / Math.PI);
  approx(fourierCoeff("sawtooth", 2).b, -1 / Math.PI);
  approx(fourierCoeff("sawtooth", 3).b, 2 / (3 * Math.PI));
  // Triangle: a_k = 8/(π² k²) for odd k
  approx(fourierCoeff("triangle", 1).a, 8 / (Math.PI * Math.PI));
  assert.equal(fourierCoeff("triangle", 2).a, 0);
  approx(fourierCoeff("triangle", 3).a, 8 / (9 * Math.PI * Math.PI));
  // Pulse: a_k = 2 sin(kπ/2)/(kπ), DC = 1/2
  assert.equal(fourierDc("pulse"), 0.5);
  approx(fourierCoeff("pulse", 1).a, 2 / Math.PI);
  approx(fourierCoeff("pulse", 2).a, 0);
  approx(fourierCoeff("pulse", 3).a, -2 / (3 * Math.PI));
  approx(fourierCoeff("pulse", 5).a, 2 / (5 * Math.PI));

  assert.equal(fourierJumpHeight("square"), 2);
  assert.equal(fourierJumpHeight("sawtooth"), 2);
  assert.equal(fourierJumpHeight("pulse"), 1);
  assert.equal(fourierJumpHeight("triangle"), 0);
});

test("fourierPartialSum reproduces closed-form reference values", () => {
  // Square wave at θ = π/2: (4/π)(1 − 1/3 + 1/5 − ...)
  let squareRef = 0;
  for (let k = 1; k <= 15; k += 2) squareRef += ((k - 1) / 2) % 2 === 0 ? 1 / k : -1 / k;
  squareRef *= 4 / Math.PI;
  approx(fourierPartialSum("square", 1, Math.PI / 2), 4 / Math.PI);
  approx(fourierPartialSum("square", 15, Math.PI / 2), squareRef);
  approx(fourierPartialSum("square", 15, -Math.PI / 2), -squareRef);
  approx(fourierPartialSum("square", 15, 0), 0);
  approx(fourierPartialSum("square", 15, Math.PI), 0);

  // Sawtooth at θ = π/2 converges to +0.5 (sum is half the square-wave sum there)
  approx(fourierPartialSum("sawtooth", 1, Math.PI / 2), 2 / Math.PI);
  approx(fourierPartialSum("sawtooth", 15, Math.PI / 2), squareRef / 2);
  // Sawtooth at θ = π/3: 2/π Σ (-1)^{k+1} sin(kπ/3)/k
  let sawRef = 0;
  for (let k = 1; k <= 9; k++) sawRef += ((k % 2 === 1 ? 1 : -1) * Math.sin((k * Math.PI) / 3)) / k;
  sawRef *= 2 / Math.PI;
  approx(fourierPartialSum("sawtooth", 9, Math.PI / 3), sawRef);

  // Triangle: N=1 at 0 is 8/π², at π/2 is 0, at π is −8/π²; partial sums climb monotonically to 1
  approx(fourierPartialSum("triangle", 1, 0), 8 / (Math.PI * Math.PI));
  let triangleRef = 0;
  for (let k = 1; k <= 15; k += 2) triangleRef += 8 / (Math.PI * Math.PI * k * k);
  approx(triangleRef, 0.9747, 1e-4);
  approx(fourierPartialSum("triangle", 15, 0), triangleRef, 1e-12);
  approx(fourierPartialSum("triangle", 15, Math.PI / 2), 0, 1e-12);
  approx(fourierPartialSum("triangle", 1, Math.PI), -8 / (Math.PI * Math.PI));
  approx(fourierPartialSum("triangle", 15, Math.PI), -triangleRef, 1e-12);

  // Pulse: N=1 at 0 is 1/2 + 2/π (overshoot above 1); odd partial sum at 0 alternates toward 1
  approx(fourierPartialSum("pulse", 1, 0), 0.5 + 2 / Math.PI);
  approx(fourierPartialSum("pulse", 1, Math.PI), 0.5 - 2 / Math.PI);
  let pulseRef = 0.5;
  for (let k = 1; k <= 15; k++) pulseRef += (2 * Math.sin((k * Math.PI) / 2) * Math.cos(k * 0)) / (k * Math.PI);
  approx(pulseRef, 0.98018, 1e-4);
  approx(fourierPartialSum("pulse", 15, 0), pulseRef, 1e-12);
  approx(fourierPartialSum("pulse", 15, Math.PI / 2), 0.5, 1e-12);
  // The Gibbs peak of the pulse wave occurs adjacent to its jumps at ±π/2 and exceeds 1
  const pulsePeak = fourierStats("pulse", 15, 8192);
  approx(pulsePeak.peakAngle, -Math.PI / 2 + 0.196, 0.01);
  assert.ok(fourierPartialSum("pulse", 15, Math.PI / 2 - 0.2) > 1.05);
  assert.equal(fourierPartialSum("pulse", 15, pulsePeak.peakAngle), pulsePeak.peak);
});

test("fourier epicycle chain tip real part equals S_N(θ) and preserves term count", () => {
  for (const wave of FOURIER_PRESETS) {
    for (const n of [1, 2, 5, 10, 15]) {
      for (const theta of [0, 0.37, 1.2, Math.PI / 2, Math.PI, -2.1]) {
        const chain = fourierEpicycleChain(wave.id, n, theta);
        approx(chain.tipX, fourierPartialSum(wave.id, n, theta), 1e-10, `${wave.id} N=${n} θ=${theta}`);
        // Every epicycle radius equals |c_k| = hypot(a,b)/2
        for (const epi of chain.epicycles) {
          const { a, b } = fourierCoeff(wave.id, Math.abs(epi.k));
          approx(epi.radius, Math.hypot(a, b) / 2, 1e-12);
          assert.ok(epi.radius > 0);
        }
        // Final cumulative point equals tip
        if (chain.epicycles.length > 0) {
          const last = chain.epicycles[chain.epicycles.length - 1];
          approx(last.x, chain.tipX, 1e-10);
          approx(last.y, chain.tipY, 1e-10);
        }
        // Radii are sorted descending
        for (let i = 1; i < chain.epicycles.length; i++) {
          assert.ok(chain.epicycles[i].radius <= chain.epicycles[i - 1].radius + 1e-12);
        }
      }
    }
  }
  // Square N=5 has 6 non-zero signed terms (±1, ±3, ±5); triangle N=5 has 6 too.
  assert.equal(fourierEpicycleChain("square", 5, 0.5).epicycles.length, 6);
  assert.equal(fourierEpicycleChain("triangle", 5, 0.5).epicycles.length, 6);
  // Sawtooth N=5 has all 10 signed terms
  assert.equal(fourierEpicycleChain("sawtooth", 5, 0.5).epicycles.length, 10);
  // Pulse has DC offset 1/2
  assert.equal(fourierEpicycleChain("pulse", 3, 0.5).dc, 0.5);
  // Largest epicycle for the square wave is the fundamental: radius 2/π
  approx(fourierEpicycleChain("square", 5, 0).epicycles[0].radius, 2 / Math.PI);
});

test("fourier L2 error matches Parseval tail and decreases monotonically", () => {
  // N = 0 means DC only: the pulse still has its 1/2 offset, so the error equals the AC energy √0.25 = 0.5
  approx(fourierL2Error("square", 0), 1, 1e-12);
  approx(fourierL2Error("sawtooth", 0), Math.sqrt(1 / 3), 1e-12);
  approx(fourierL2Error("triangle", 0), Math.sqrt(1 / 3), 1e-12);
  approx(fourierL2Error("pulse", 0), 0.5, 1e-12);
  // Once any harmonic is included the DC term is present too: pulse error at N=1 → sqrt(0.5 − (a1²/2))
  approx(fourierL2Error("pulse", 1), Math.sqrt(0.25 - 2 / (Math.PI * Math.PI)), 1e-12);

  for (const wave of FOURIER_PRESETS) {
    let prev = Infinity;
    for (const n of [1, 2, 3, 5, 7, 10, 15]) {
      const err = fourierL2Error(wave.id, n);
      // Adding a zero coefficient (e.g. square N=2 ↔ N=1) leaves the error unchanged.
      assert.ok(err <= prev + 1e-12, `${wave.id} N=${n} must not increase error`);
      prev = err;
    }
    assert.ok(fourierL2Error(wave.id, 15) < 0.25, `${wave.id} N=15 L2 error should be small`);
    assert.ok(fourierL2Error(wave.id, 15) < fourierL2Error(wave.id, 1));
  }
  // Square/triangle only gain odd harmonics: N=1 and N=2 are identical, N=3 strictly improves
  assert.equal(fourierL2Error("square", 1), fourierL2Error("square", 2));
  assert.ok(fourierL2Error("square", 3) < fourierL2Error("square", 1));
  assert.equal(fourierL2Error("triangle", 1), fourierL2Error("triangle", 2));
  assert.ok(fourierL2Error("triangle", 3) < fourierL2Error("triangle", 1));
  // Sawtooth gains every harmonic: N=2 strictly improves over N=1
  assert.ok(fourierL2Error("sawtooth", 2) < fourierL2Error("sawtooth", 1));
  // Triangle converges much faster (1/k⁴ tail): N=15 below 0.005 and far smaller than sawtooth's 1/k² tail
  assert.ok(fourierL2Error("triangle", 15) < 5e-3);
  assert.ok(fourierL2Error("triangle", 15) < fourierL2Error("sawtooth", 15) / 10);
  // Square N=15 exact tail check: sqrt((8/π²)(π²/8 − Σ_{odd≤15} 1/k²))
  let partial = 0;
  for (let k = 1; k <= 15; k += 2) partial += 1 / (k * k);
  const expected = Math.sqrt((8 / (Math.PI * Math.PI)) * ((Math.PI * Math.PI) / 8 - partial));
  approx(fourierL2Error("square", 15), expected, 1e-12);
  assert.ok(expected > 0.15 && expected < 0.17);
});

test("fourier Gibbs overshoot appears on jump waveforms but not on triangle", () => {
  // Square wave: peak ~1.180 at N=15, approaching 1 + 0.17898 as N grows
  const square15 = fourierStats("square", 15);
  approx(square15.peak, 1.1803, 2e-3);
  assert.ok(square15.gibbsOvershoot > 0.178 && square15.gibbsOvershoot < 0.182);
  assert.ok(square15.gibbsFractionOfJump > 0.085 && square15.gibbsFractionOfJump < 0.095);
  assert.ok(square15.trough < -1.178 && square15.trough > -1.182);
  const squareLarge = fourierStats("square", 101, 16384);
  approx(squareLarge.gibbsFractionOfJump, 0.08949, 5e-4);

  // Sawtooth: overshoot builds toward the same 0.17898 limit (slowly: ~0.1158 at N=15)
  const saw15 = fourierStats("sawtooth", 15);
  approx(saw15.peak, 1.1158, 2e-3);
  assert.ok(saw15.gibbsOvershoot > 0.11 && saw15.gibbsOvershoot < 0.12);
  assert.ok(fourierStats("sawtooth", 101, 16384).gibbsOvershoot > 0.16);
  assert.ok(saw15.gibbsOvershoot > fourierStats("sawtooth", 5).gibbsOvershoot);

  // Pulse jumps by 1 → overshoot approaches ½ of the square-wave overshoot (~0.0895)
  const pulse15 = fourierStats("pulse", 15);
  approx(pulse15.peak, 1.0901, 2e-3);
  assert.ok(pulse15.gibbsOvershoot > 0.085 && pulse15.gibbsOvershoot < 0.095);

  // Triangle: no overshoot, peak approaches 1 monotonically from below
  const triangle15 = fourierStats("triangle", 15);
  assert.equal(triangle15.gibbsOvershoot, 0);
  assert.ok(triangle15.peak <= 1 + 1e-12);
  assert.ok(triangle15.peak > 0.97 && triangle15.peak < 0.98);
  assert.ok(triangle15.peak > fourierStats("triangle", 5).peak);

  // Overshoot does not vanish with more harmonics (Gibbs phenomenon persists)
  const square1 = fourierStats("square", 1);
  approx(square1.gibbsOvershoot, 4 / Math.PI - 1, 1e-3);
  assert.ok(square1.gibbsOvershoot > 0.27);
  assert.ok(square15.gibbsOvershoot > 0.17);
  approx(square15.l2Error, fourierL2Error("square", 15), 1e-12);
});

/* ===================== 2. Derivative & secant ===================== */

test("derivative presets expose values and exact derivatives", () => {
  assert.deepEqual(
    DERIVATIVE_PRESETS.map((p) => p.id),
    ["x2", "cubic", "sin", "exp"],
  );
  // x²
  assert.equal(evalDerivativeFn("x2", 3), 9);
  assert.equal(evalDerivativeExact("x2", 3), 6);
  // x³ − x
  approx(evalDerivativeFn("cubic", 2), 6);
  assert.equal(evalDerivativeExact("cubic", 2), 11);
  approx(evalDerivativeFn("cubic", -1), 0);
  assert.equal(evalDerivativeExact("cubic", 0), -1);
  // sin x
  approx(evalDerivativeFn("sin", Math.PI / 2), 1);
  approx(evalDerivativeExact("sin", Math.PI / 2), 0, 1e-12);
  approx(evalDerivativeExact("sin", 0), 1);
  // e^{0.6x}
  approx(evalDerivativeFn("exp", 0), 1);
  approx(evalDerivativeExact("exp", 0), 0.6);
  approx(evalDerivativeFn("exp", 1), Math.exp(0.6));
  approx(evalDerivativeExact("exp", 1), 0.6 * Math.exp(0.6));
});

test("secantSlope matches exact reference difference quotients", () => {
  // x²: secant slope = 2x₀ + h exactly
  assert.equal(secantSlope("x2", 1, 0.5), 2.5);
  assert.equal(secantSlope("x2", 1, -0.5), 1.5);
  approx(secantSlope("x2", -1.5, 0.25), -2.75);
  assert.equal(secantError("x2", 1, 0.5), 0.5);
  assert.equal(secantError("x2", 1, -0.5), 0.5);

  // x³ − x at x₀ = 1.2, h = 0.3: f(1.5) = 1.875, f(1.2) = 0.528, slope = 4.49
  approx(secantSlope("cubic", 1.2, 0.3), 4.49, 1e-12);
  approx(secantError("cubic", 1.2, 0.3), 4.49 - 3.32, 1e-12);
  // Symmetric difference quotient at x₀ = 1.2 is closer: (f(1.5)-f(0.9))/0.6
  const sym = (evalDerivativeFn("cubic", 1.5) - evalDerivativeFn("cubic", 0.9)) / 0.6;
  approx(sym, 3.41, 1e-12);

  // sin at π/4, h = 0.5
  const sinSlope = (Math.sin(Math.PI / 4 + 0.5) - Math.sin(Math.PI / 4)) / 0.5;
  approx(secantSlope("sin", Math.PI / 4, 0.5), sinSlope, 1e-12);
  approx(secantError("sin", Math.PI / 4, 0.5), Math.abs(sinSlope - Math.SQRT1_2), 1e-12);

  // exp: exact closed form f(x₀)(e^{0.6h} − 1)/h
  const expRef = Math.exp(0.6) * ((Math.exp(0.15) - 1) / 0.25);
  approx(secantSlope("exp", 1, 0.25), expRef, 1e-12);
  approx(secantError("exp", 1, 0.25), Math.abs(expRef - 0.6 * Math.exp(0.6)), 1e-12);

  // h = 0 falls back to exact derivative (no NaN/Infinity)
  for (const id of ["x2", "cubic", "sin", "exp"] as const) {
    assert.equal(secantSlope(id, 0.7, 0), evalDerivativeExact(id, 0.7));
    assert.ok(Number.isFinite(secantSlope(id, 0.7, 0)));
  }
});

test("secant error converges to zero as h → 0 for every function", () => {
  for (const preset of DERIVATIVE_PRESETS) {
    const x0 = preset.defaultX0;
    const errSmall = secantError(preset.id, x0, 1e-6);
    assert.ok(errSmall < 1e-4, `${preset.id} error at h=1e-6 was ${errSmall}`);
    const errBig = secantError(preset.id, x0, 0.8);
    assert.ok(errSmall < errBig, `${preset.id} smaller h should shrink error`);
  }
});

test("normalizeSecantParams clamps domain, keeps h ≠ 0 and respects minimum gap", () => {
  // h = 0 gets bumped to the minimum magnitude
  const zeroPos = normalizeSecantParams("x2", 0, 0);
  assert.equal(zeroPos.h, DERIVATIVE_MIN_ABS_H);
  assert.equal(zeroPos.x0, 0);
  const zeroNeg = normalizeSecantParams("x2", 0, -0);
  assert.equal(zeroNeg.h, DERIVATIVE_MIN_ABS_H);
  const tinyNeg = normalizeSecantParams("x2", 0, -0.001);
  assert.equal(tinyNeg.h, -DERIVATIVE_MIN_ABS_H);

  // h beyond slider range clamps to ±2
  const hMaxClamp = normalizeSecantParams("x2", 0, 9);
  assert.ok(hMaxClamp.h <= 2);
  assert.ok(Math.abs(hMaxClamp.h - 2) < 1e-6);
  const hMinClamp = normalizeSecantParams("x2", 0, -9);
  assert.ok(hMinClamp.h >= -2);

  // x₀ + h stays inside the domain, and |h| never collapses below the minimum
  for (const preset of DERIVATIVE_PRESETS) {
    for (const x0 of [preset.xMin - 5, preset.xMin + 0.05, 0, preset.xMax - 0.05, preset.xMax + 5]) {
      for (const h of [-2, -0.3, 0, 0.01, 0.3, 2]) {
        const res = normalizeSecantParams(preset.id, x0, h);
        assert.ok(res.x0 >= preset.xMin && res.x0 <= preset.xMax, `${preset.id} x0=${res.x0}`);
        assert.ok(res.x0 + res.h >= preset.xMin - 1e-6 && res.x0 + res.h <= preset.xMax + 1e-6, `${preset.id} x1=${res.x0 + res.h}`);
        assert.ok(Math.abs(res.h) >= DERIVATIVE_MIN_ABS_H - 1e-6, `${preset.id} |h|=${Math.abs(res.h)}`);
        assert.ok(Math.abs(res.h) <= 2 + 1e-6);
        assert.ok(Math.abs(res.h) >= 1e-6);
      }
    }
  }

  // Non-finite inputs fall back to preset defaults
  const fallback = normalizeSecantParams("sin", Number.NaN, Number.NaN);
  const sinPreset = DERIVATIVE_PRESETS.find((p) => p.id === "sin")!;
  approx(fallback.x0, sinPreset.defaultX0, 1e-4);
  approx(fallback.h, sinPreset.defaultH, 1e-4);
});

test("derivativeZoomView zooms around (x₀, f(x₀)) with 1× / 4× / 12× levels", () => {
  assert.deepEqual([...DERIVATIVE_ZOOM_LEVELS], [1, 4, 12]);
  const meta = DERIVATIVE_PRESETS[0];
  const base = derivativeZoomView("x2", 1, 1);
  assert.deepEqual(base, { xMin: meta.xMin, xMax: meta.xMax, yMin: meta.yMin, yMax: meta.yMax });

  for (const zoom of [4, 12]) {
    const view = derivativeZoomView("x2", 1, zoom);
    approx((view.xMin + view.xMax) / 2, 1, 1e-12);
    approx((view.yMin + view.yMax) / 2, 1, 1e-12);
    approx(view.xMax - view.xMin, (meta.xMax - meta.xMin) / zoom, 1e-12);
    approx(view.yMax - view.yMin, (meta.yMax - meta.yMin) / zoom, 1e-12);
  }
  // Invalid zoom values clamp to 1× base view
  assert.deepEqual(derivativeZoomView("x2", 1, 0), base);
  assert.deepEqual(derivativeZoomView("x2", 1, -3), base);

  // On the zoomed window around a base point the curve is nearly linear:
  // max deviation from the tangent line over the 12× window is tiny.
  const x0 = 1;
  const view = derivativeZoomView("x2", x0, 12);
  const slope = evalDerivativeExact("x2", x0);
  const y0 = evalDerivativeFn("x2", x0);
  let maxDeviation = 0;
  for (let i = 0; i <= 40; i++) {
    const x = view.xMin + ((view.xMax - view.xMin) * i) / 40;
    const dev = Math.abs(evalDerivativeFn("x2", x) - (y0 + slope * (x - x0)));
    maxDeviation = Math.max(maxDeviation, dev);
  }
  // deviation = (x − x₀)², at the window edge = (2.2/12)² ≈ 0.0336; relative to the window height (~0.5) small
  assert.ok(maxDeviation < 0.034);
  assert.ok(maxDeviation / (view.yMax - view.yMin) < 0.07);
});

/* ===================== 3. 2×2 SVD geometry ===================== */

function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

function checkOrthonormal(u: readonly [Vec2, Vec2], label: string) {
  approx(Math.hypot(u[0].x, u[0].y), 1, 1e-9, `${label} |c1|`);
  approx(Math.hypot(u[1].x, u[1].y), 1, 1e-9, `${label} |c2|`);
  approx(dot(u[0], u[1]), 0, 1e-9, `${label} c1·c2`);
}

function assertSvdValid(m: Mat2x2, label: string) {
  const svd = svd2(m);
  assert.ok(svd.sigma[0] >= svd.sigma[1] - 1e-12, `${label} σ1 ≥ σ2`);
  assert.ok(svd.sigma[1] >= -1e-12, `${label} σ2 ≥ 0`);
  checkOrthonormal(svd.u, `${label} U`);
  checkOrthonormal(svd.v, `${label} V`);
  const rebuilt = svd2Reconstruct(svd);
  assert.ok(
    mat2MaxAbsDiff(rebuilt, m) < 1e-9,
    `${label} UΣVᵀ=${JSON.stringify(rebuilt)} vs A=${JSON.stringify(m)}`,
  );
  // Also verify through mat2Mul: U * diag(σ) * Vᵀ
  const uT: Mat2x2 = { a: svd.u[0].x, b: svd.u[1].x, c: svd.u[0].y, d: svd.u[1].y };
  const sigma: Mat2x2 = { a: svd.sigma[0], b: 0, c: 0, d: svd.sigma[1] };
  const vMat: Mat2x2 = { a: svd.v[0].x, b: svd.v[1].x, c: svd.v[0].y, d: svd.v[1].y };
  const product = mat2Mul(uT, mat2Mul(sigma, mat2Transpose(vMat)));
  assert.ok(mat2MaxAbsDiff(product, m) < 1e-9, `${label} matrix product`);
  // |det A| = σ1 σ2
  approx(svd.sigma[0] * svd.sigma[1], Math.abs(mat2Det(m)), 1e-9, `${label} |det| = σ1σ2`);
  // A v_i = σ_i u_i
  for (const i of [0, 1] as const) {
    const av = mat2Apply(m, svd.v[i]);
    approx(av.x, svd.sigma[i] * svd.u[i].x, 1e-9, `${label} Av${i + 1}.x`);
    approx(av.y, svd.sigma[i] * svd.u[i].y, 1e-9, `${label} Av${i + 1}.y`);
  }
  return svd;
}

test("svd2 presets match analytic singular values, determinants, ranks and condition numbers", () => {
  assert.deepEqual(SVD_PRESETS.map((p) => p.id), ["elliptic", "shear", "rank1", "reflection"]);

  // Elliptic stretch [[1.8, 0.8], [0.4, 1.2]]: det = 1.84
  const elliptic = svd2(SVD_PRESETS[0].matrix);
  assert.equal(elliptic.det.toFixed(2), "1.84");
  approx(elliptic.sigma[0], Math.sqrt(4.770274), 1e-5);
  approx(elliptic.sigma[1], Math.sqrt(0.709726), 1e-5);
  approx(elliptic.sigma[0] * elliptic.sigma[1], 1.84, 1e-9);
  approx(elliptic.conditionNumber, 2.59262, 1e-4);
  assert.equal(elliptic.rank, 2);

  // Shear [[1, 1.2], [0, 1]]: det = 1, κ = σ1² = (3.44 + √7.8336)/2 = 3.11943
  const shear = svd2(SVD_PRESETS[1].matrix);
  assert.equal(shear.det, 1);
  approx(shear.sigma[0], 1.76619, 1e-4);
  approx(shear.sigma[1], 0.56619, 1e-4);
  approx(shear.sigma[0] * shear.sigma[1], 1, 1e-9);
  approx(shear.conditionNumber, 3.11943, 1e-4);
  assert.equal(shear.rank, 2);

  // Rank-1 collapse [[1.2, 0.8], [0.6, 0.4]]: σ1 = √2.6, σ2 = 0, κ = ∞
  const rank1 = svd2(SVD_PRESETS[2].matrix);
  approx(rank1.sigma[0], Math.sqrt(2.6), 1e-9);
  approx(rank1.sigma[1], 0, 1e-9);
  assert.equal(rank1.rank, 1);
  assert.equal(rank1.conditionNumber, Infinity);
  approx(rank1.det, 0, 1e-12);

  // Reflection+Scale [[−1.4, 0], [0, 0.9]]: σ = (1.4, 0.9), det = −1.26, U is a reflection
  const refl = svd2(SVD_PRESETS[3].matrix);
  approx(refl.sigma[0], 1.4, 1e-12);
  approx(refl.sigma[1], 0.9, 1e-12);
  approx(refl.det, -1.26, 1e-12);
  assert.equal(refl.rank, 2);
  assert.equal(refl.uIsRotation, false);
  approx(refl.conditionNumber, 1.4 / 0.9, 1e-12);
  assert.equal(mat2Det({ a: refl.u[0].x, b: refl.u[1].x, c: refl.u[0].y, d: refl.u[1].y }) < 0, true);
  assert.equal(mat2Det({ a: refl.v[0].x, b: refl.v[1].x, c: refl.v[0].y, d: refl.v[1].y }) > 0, true);

  for (const p of SVD_PRESETS) assertSvdValid(p.matrix, p.id);
});

test("svd2 handles degenerate boundary matrices (zero, identity, scalar, rotation, repeated singular values)", () => {
  const zero = assertSvdValid({ a: 0, b: 0, c: 0, d: 0 }, "zero");
  assert.deepEqual(zero.sigma, [0, 0]);
  assert.equal(zero.rank, 0);
  assert.equal(zero.conditionNumber, Infinity);

  const id = assertSvdValid({ a: 1, b: 0, c: 0, d: 1 }, "identity");
  approx(id.sigma[0], 1, 1e-12);
  approx(id.sigma[1], 1, 1e-12);
  approx(id.conditionNumber, 1, 1e-12);

  // 90° rotation: singular values both 1, κ = 1
  const rot = assertSvdValid({ a: 0, b: -1, c: 1, d: 0 }, "rotation");
  approx(rot.sigma[0], 1, 1e-12);
  approx(rot.sigma[1], 1, 1e-12);
  approx(rot.conditionNumber, 1, 1e-12);

  // Negative scalar −2I is a 180° rotation: σ = (2, 2), U is still a rotation (det +1)
  const neg = assertSvdValid({ a: -2, b: 0, c: 0, d: -2 }, "neg-scalar");
  approx(neg.sigma[0], 2, 1e-12);
  approx(neg.sigma[1], 2, 1e-12);
  assert.equal(neg.uIsRotation, true);
  approx(Math.abs(neg.beta), Math.PI, 1e-12);

  // Diagonal matrix with negative entry: σ = (3, 2)
  const diag = assertSvdValid({ a: 3, b: 0, c: 0, d: -2 }, "diag");
  approx(diag.sigma[0], 3, 1e-12);
  approx(diag.sigma[1], 2, 1e-12);
  approx(diag.conditionNumber, 1.5, 1e-12);

  // Rank-1 matrices with q = 0 handled by the axis branch: [[2, 0], [0, 0]]
  const axisRank1 = assertSvdValid({ a: 2, b: 0, c: 0, d: 0 }, "axis-rank1");
  approx(axisRank1.sigma[0], 2, 1e-12);
  approx(axisRank1.sigma[1], 0, 1e-9);
  assert.equal(axisRank1.rank, 1);

  // Vertical rank-1: [[0, 0], [0, 5]]
  const vertRank1 = assertSvdValid({ a: 0, b: 0, c: 0, d: 5 }, "vert-rank1");
  approx(vertRank1.sigma[0], 5, 1e-12);
  approx(vertRank1.sigma[1], 0, 1e-9);

  // Tiny near-rank-1 matrix remains rank 1
  const nearRank1 = assertSvdValid({ a: 1, b: 2, c: 2, d: 4 }, "exact-rank1");
  approx(nearRank1.sigma[0], Math.sqrt(25), 1e-9);
  approx(nearRank1.sigma[1], 0, 1e-9);
});

test("svd2 reconstructs a deterministic sweep of diverse matrices", () => {
  let seed = 20261226;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 80; i++) {
    const m: Mat2x2 = {
      a: (rand() - 0.5) * 6,
      b: (rand() - 0.5) * 6,
      c: (rand() - 0.5) * 6,
      d: (rand() - 0.5) * 6,
    };
    assertSvdValid(m, `random-${i}`);
    // Rank agrees with mat2Rank
    assert.equal(svd2(m).rank, mat2Rank(m), `random-${i} rank`);
  }
  // Also sweep specific structured families
  for (const s of [0.25, 1, 2.5]) {
    for (let k = 1; k < 8; k++) {
      const angle = (k * Math.PI) / 8;
      const co = Math.cos(angle);
      const si = Math.sin(angle);
      assertSvdValid({ a: s * co, b: -s * si, c: s * si, d: s * co }, `scaled-rot-${s}-${k}`);
      assertSvdValid({ a: s * co, b: s * si, c: s * si, d: -s * co }, `scaled-refl-${s}-${k}`);
    }
  }
});

test("svdStageMatrix traces the 3-stage pipeline continuously from I to A", () => {
  for (const preset of SVD_PRESETS) {
    const m = preset.matrix;
    const svd = svd2(m);
    // t = 0 → I
    assert.ok(mat2MaxAbsDiff(svdStageMatrix(svd, 0), { a: 1, b: 0, c: 0, d: 1 }) < 1e-12, `${preset.id} t=0`);
    // t = 1 → Vᵀ = R(−α) = [[v1x, v1y], [v2x, v2y]]?  V = [v1 v2], Vᵀ = [v1ᵀ; v2ᵀ]
    const expectedVT: Mat2x2 = {
      a: svd.v[0].x,
      b: svd.v[0].y,
      c: svd.v[1].x,
      d: svd.v[1].y,
    };
    assert.ok(mat2MaxAbsDiff(svdStageMatrix(svd, 1), expectedVT) < 1e-9, `${preset.id} t=1`);
    // t = 2 → diag(σ1, σ2) Vᵀ
    const expectedSigmaVT: Mat2x2 = {
      a: svd.sigma[0] * expectedVT.a,
      b: svd.sigma[0] * expectedVT.b,
      c: svd.sigma[1] * expectedVT.c,
      d: svd.sigma[1] * expectedVT.d,
    };
    assert.ok(mat2MaxAbsDiff(svdStageMatrix(svd, 2), expectedSigmaVT) < 1e-9, `${preset.id} t=2`);
    // t = 3 → U Σ Vᵀ = A
    assert.ok(mat2MaxAbsDiff(svdStageMatrix(svd, 3), m) < 1e-9, `${preset.id} t=3`);
    // Continuity: small parameter steps never jump more than a bounded amount
    let prev = svdStageMatrix(svd, 0);
    for (let i = 1; i <= 300; i++) {
      const t = (i / 300) * 3;
      const cur = svdStageMatrix(svd, t);
      assert.ok(mat2MaxAbsDiff(cur, prev) < 0.08, `${preset.id} continuous at t=${t}`);
      prev = cur;
    }
    // t out of range clamps
    assert.ok(mat2MaxAbsDiff(svdStageMatrix(svd, -2), svdStageMatrix(svd, 0)) < 1e-12);
    assert.ok(mat2MaxAbsDiff(svdStageMatrix(svd, 9), svdStageMatrix(svd, 3)) < 1e-12);
  }

  // Stage 2 preserves the unit circle's images as an ellipse with semi-axes σ1, σ2:
  // M(2) v1 = σ1 e1, M(2) v2 = σ2 e2
  const shear = svd2(SVD_PRESETS[1].matrix);
  const m2 = svdStageMatrix(shear, 2);
  const mv1 = mat2Apply(m2, shear.v[0]);
  const mv2 = mat2Apply(m2, shear.v[1]);
  approx(mv1.x, shear.sigma[0], 1e-9);
  approx(mv1.y, 0, 1e-9);
  approx(mv2.x, 0, 1e-9);
  approx(mv2.y, shear.sigma[1], 1e-9);

  // Reflection preset stage 3 passes through a collapsed (singular) matrix at s = 0.5
  const refl = svd2(SVD_PRESETS[3].matrix);
  const mid = svdStageMatrix(refl, 2.5);
  approx(mat2Det(mid), 0, 1e-12);

  const info0 = svdStageInfo(0);
  assert.deepEqual(info0, { stage: 0, local: 0 });
  const infoMid = svdStageInfo(1.25);
  assert.equal(infoMid.stage, 1);
  approx(infoMid.local, 0.25, 1e-12);
  const infoEnd = svdStageInfo(3);
  assert.equal(infoEnd.stage, 3);
  assert.equal(svdStageInfo(99).stage, 3);
  assert.equal(svdStageInfo(-4).stage, 0);
});

/* ===================== 4. Max flow (Edmonds–Karp) ===================== */

test("max flow presets are valid 6-node capacitated networks starting empty", () => {
  assert.equal(MAX_FLOW_PRESETS.length, 2);
  assert.deepEqual(
    MAX_FLOW_PRESETS.map((p) => p.en),
    ["Classic 6-Node", "Bottleneck Bridge"],
  );
  for (const preset of MAX_FLOW_PRESETS) {
    assert.equal(preset.nodes.length, 6, preset.id);
    assert.equal(preset.positions.length, 6, preset.id);
    assert.equal(preset.source, 0);
    assert.equal(preset.sink, 5);
    preset.edges.forEach((e, idx) => {
      assert.equal(e.id, idx);
      assert.ok(e.capacity > 0);
      assert.notEqual(e.from, e.to);
      assert.ok(e.from >= 0 && e.from < 6 && e.to >= 0 && e.to < 6);
    });
    assert.equal(getMaxFlowPreset(preset.id).id, preset.id);
  }
});

test("Classic 6-Node Edmonds–Karp trace matches hand-checked augmentations including a backward edge", () => {
  const t = solveMaxFlow("classic-6");
  assert.equal(t.steps.length, 4);
  assert.equal(t.maxFlow, 14);
  assert.equal(t.minCutCapacity, 14);
  assert.equal(t.verified, true);
  assert.equal(maxFlowStepCount(t), 5);

  // Step 1: s → u₁ → v₁ → t, Δ = 6
  assert.deepEqual(t.steps[0].nodes, [0, 1, 3, 5]);
  assert.equal(t.steps[0].bottleneck, 6);
  assert.equal(t.steps[0].flowAfter, 6);
  assert.equal(t.steps[0].usesBackward, false);
  assert.deepEqual(t.steps[0].flowsAfter, [6, 0, 6, 0, 0, 6, 0]);

  // Step 2: s → u₁ → v₂ → t, Δ = 2
  assert.deepEqual(t.steps[1].nodes, [0, 1, 4, 5]);
  assert.equal(t.steps[1].bottleneck, 2);
  assert.equal(t.steps[1].flowAfter, 8);
  assert.deepEqual(t.steps[1].flowsAfter, [8, 0, 6, 2, 0, 6, 2]);

  // Step 3: s → u₂ → v₁ → t, Δ = 3
  assert.deepEqual(t.steps[2].nodes, [0, 2, 3, 5]);
  assert.equal(t.steps[2].bottleneck, 3);
  assert.equal(t.steps[2].flowAfter, 11);
  assert.equal(t.steps[2].usesBackward, false);
  assert.deepEqual(t.steps[2].flowsAfter, [8, 3, 6, 2, 3, 9, 2]);

  // Step 4: s → u₂ → v₁ → u₁ (backward on edge 2) → v₂ → t, Δ = 3
  const s4 = t.steps[3];
  assert.deepEqual(s4.nodes, [0, 2, 3, 1, 4, 5]);
  assert.equal(s4.usesBackward, true);
  assert.equal(s4.bottleneck, 3);
  assert.equal(s4.flowBefore, 11);
  assert.equal(s4.flowAfter, 14);
  assert.deepEqual(
    s4.path.map((p) => [p.edgeId, p.from, p.to, p.direction, p.residual]),
    [
      [1, 0, 2, 1, 4],
      [4, 2, 3, 1, 4],
      [2, 3, 1, -1, 6],
      [3, 1, 4, 1, 3],
      [6, 4, 5, 1, 6],
    ],
  );
  assert.deepEqual(s4.flowsAfter, [8, 6, 3, 5, 6, 9, 5]);
  assert.deepEqual(t.finalFlows, [8, 6, 3, 5, 6, 9, 5]);

  // Min cut: S = {s, u₁, u₂, v₁}, T = {v₂, t}; cut edges u₁→v₂ (5) + v₁→t (9) = 14
  assert.deepEqual(t.sourceSide, [0, 1, 2, 3]);
  assert.deepEqual(t.sinkSide, [4, 5]);
  assert.deepEqual(
    t.cutEdges.map((e) => [e.edgeId, e.from, e.to, e.capacity, e.flow]),
    [
      [3, 1, 4, 5, 5],
      [5, 3, 5, 9, 9],
    ],
  );

  // Final flow is capacity-feasible and conservative
  const verification = verifyMaxFlow(getMaxFlowPreset("classic-6"), t.finalFlows);
  assert.equal(verification.valid, true);
  assert.equal(verification.capacityOk, true);
  assert.equal(verification.conservationOk, true);
  assert.equal(verification.flowValue, 14);
  assert.equal(verification.netInflowAtSink, 14);
});

test("Bottleneck Bridge trace matches the 4-step flow of 11 with a non-trivial min cut", () => {
  const t = solveMaxFlow("bottleneck-bridge");
  assert.equal(t.steps.length, 4);
  assert.equal(t.maxFlow, 11);
  assert.equal(t.minCutCapacity, 11);
  assert.equal(t.verified, true);

  assert.deepEqual(t.steps[0].nodes, [0, 1, 3, 5]); // s→A→C→t, Δ=3
  assert.equal(t.steps[0].bottleneck, 3);
  assert.equal(t.steps[0].flowAfter, 3);
  assert.deepEqual(t.steps[1].nodes, [0, 1, 4, 5]); // s→A→D→t, Δ=4
  assert.equal(t.steps[1].bottleneck, 4);
  assert.equal(t.steps[1].flowAfter, 7);
  assert.deepEqual(t.steps[2].nodes, [0, 2, 3, 5]); // s→B→C→t, Δ=2
  assert.equal(t.steps[2].bottleneck, 2);
  assert.equal(t.steps[2].flowAfter, 9);
  assert.deepEqual(t.steps[3].nodes, [0, 2, 4, 5]); // s→B→D→t, Δ=2
  assert.equal(t.steps[3].bottleneck, 2);
  assert.equal(t.steps[3].flowAfter, 11);
  for (const step of t.steps) assert.equal(step.usesBackward, false);

  // Final flows: sA 7/10, sB 4/10, AB 0/6, AC 3/3, AD 4/4, BC 2/2, BD 2/4, Ct 5/5, Dt 6/6
  assert.deepEqual(t.finalFlows, [7, 4, 0, 3, 4, 2, 2, 5, 6]);
  // Min cut: S = {s, A, B, D}, T = {C, t}; cut = A→C (3) + B→C (2) + D→t (6) = 11
  assert.deepEqual(t.sourceSide, [0, 1, 2, 4]);
  assert.deepEqual(t.sinkSide, [3, 5]);
  assert.deepEqual(
    t.cutEdges.map((e) => [e.edgeId, e.from, e.to, e.capacity, e.flow]),
    [
      [3, 1, 3, 3, 3],
      [5, 2, 3, 2, 2],
      [8, 4, 5, 6, 6],
    ],
  );
  assert.equal(verifyMaxFlow(getMaxFlowPreset("bottleneck-bridge"), t.finalFlows).valid, true);
  // Edge A→B is never used by this BFS order
  assert.equal(t.finalFlows[2], 0);
});

test("flowSnapshot returns consistent initial, intermediate and final states", () => {
  for (const preset of MAX_FLOW_PRESETS) {
    const trace = solveMaxFlow(preset.id);
    const finalIndex = maxFlowStepCount(trace);
    assert.equal(finalIndex, trace.steps.length + 1);

    const init = flowSnapshot(trace, 0);
    assert.equal(init.isFinal, false);
    assert.equal(init.step, null);
    assert.equal(init.totalFlow, 0);
    assert.deepEqual(init.flows, preset.edges.map(() => 0));

    let prevTotal = 0;
    for (let k = 1; k <= trace.steps.length; k++) {
      const snap = flowSnapshot(trace, k);
      assert.equal(snap.isFinal, false);
      assert.equal(snap.step?.index, k);
      assert.equal(snap.totalFlow, snap.step?.flowAfter);
      assert.ok(snap.totalFlow > prevTotal, "flow strictly increases each augmentation");
      prevTotal = snap.totalFlow;
      assert.deepEqual(snap.flows, trace.steps[k - 1].flowsAfter);
      // Every snapshot is a feasible flow
      const ver = verifyMaxFlow(preset, snap.flows);
      assert.equal(ver.valid, true, `${preset.id} step ${k}`);
      assert.equal(ver.flowValue, snap.totalFlow);
      // Augmenting path bottleneck equals the flow increase
      assert.equal(snap.step!.bottleneck, snap.step!.flowAfter - snap.step!.flowBefore);
    }

    const final = flowSnapshot(trace, finalIndex);
    assert.equal(final.isFinal, true);
    assert.equal(final.step, null);
    assert.equal(final.totalFlow, trace.maxFlow);
    assert.deepEqual(final.flows, trace.finalFlows);
    // Out-of-range indices clamp
    assert.deepEqual(flowSnapshot(trace, finalIndex + 10).flows, trace.finalFlows);
    assert.deepEqual(flowSnapshot(trace, -5).flows, init.flows);
  }
});

test("verifyMaxFlow rejects capacity violations, non-conservative flows and wrong lengths", () => {
  const net = getMaxFlowPreset("classic-6");
  const badCap = [9, 0, 0, 0, 0, 0, 0]; // edge 0 capacity is 8
  const vCap = verifyMaxFlow(net, badCap);
  assert.equal(vCap.valid, false);
  assert.equal(vCap.capacityOk, false);

  const badConservation = [6, 0, 6, 0, 0, 0, 0]; // flow enters v₁ but never leaves
  const vCons = verifyMaxFlow(net, badConservation);
  assert.equal(vCons.valid, false);
  assert.equal(vCons.conservationOk, false);

  const wrongLen = verifyMaxFlow(net, [1, 2]);
  assert.equal(wrongLen.valid, false);
  assert.equal(wrongLen.capacityOk, false);

  const zero = verifyMaxFlow(net, net.edges.map(() => 0));
  assert.equal(zero.valid, true);
  assert.equal(zero.flowValue, 0);
});

test("flow residual capacities respect edge direction and degenerate cases", () => {
  const t = solveMaxFlow("classic-6");
  assert.equal(t.steps[3].path[2].direction, -1);
  // The backward edge cancels 3 units from edge 2 (u₁→v₁): 6 → 3
  assert.equal(t.finalFlows[2], 3);
  assert.equal(t.initialFlows.every((f) => f === 0), true);
  // Max flow cannot exceed the total capacity leaving the source
  const net = getMaxFlowPreset("classic-6");
  const sourceCap = net.edges.filter((e) => e.from === net.source).reduce((s, e) => s + e.capacity, 0);
  assert.ok(t.maxFlow <= sourceCap);
  assert.ok(t.maxFlow === 14 && sourceCap === 15);
  // Cut capacity computed from cutEdges matches minCutCapacity
  assert.equal(
    t.cutEdges.reduce((s, e) => s + e.capacity, 0),
    t.minCutCapacity,
  );
  // At the end, every cut edge is saturated and no flow returns from T to S
  for (const cut of t.cutEdges) assert.equal(cut.flow, cut.capacity);
  const S = new Set(t.sourceSide);
  net.edges.forEach((e, i) => {
    if (!S.has(e.from) && S.has(e.to)) assert.equal(t.finalFlows[i], 0);
  });
  // Every step's backward residual equals the current flow on that edge
  const flowsBeforeStep4 = t.steps[2].flowsAfter;
  assert.equal(t.steps[3].path[2].residual, flowsBeforeStep4[2]);
});
