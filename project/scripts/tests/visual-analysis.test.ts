import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { getAllBooks } from "../../content/index";
import { studyFences } from "../../lib/study-fences";
import { instanceKey } from "../../components/interactive/scene-source";
import type { SceneComponentProps, SceneContext } from "../../components/interactive/types";
import { analysisSnapshot } from "../../lib/visual-analysis";
import {
  DEFAULT_EPSILON_DELTA_STATE,
  SAMPLE_PER_SIDE,
  analyzeEpsilonDelta,
  analyticDelta,
  bindingSide,
  centerValue,
  epsilonDeltaSnapshot,
  findCounterexample,
  leftWidth,
  rightWidth,
  samplePunctured,
} from "../../components/interactive/scenes/epsilon-delta-model";
import {
  BRACKET_PRESETS,
  applyBracketChoice,
  bisectBracketSnapshot,
  bracketStep,
  initialBracketState,
  intervalLength,
  type BracketPreset,
} from "../../components/interactive/scenes/bisect-bracket-model";
import {
  DEFAULT_MEAN_STATES,
  analyzeMean,
  meanPresetFor,
  meanValueSnapshot,
  type MeanState,
} from "../../components/interactive/scenes/mean-value-model";
import {
  DEFAULT_NEWTON_STATE,
  DIVERGE_LIMIT,
  NEWTON_PRESETS,
  newtonSnapshot,
  traceNewton,
} from "../../components/interactive/scenes/newton-steps-model";
import {
  AREA_INTEGRANDS,
  DEFAULT_AREA_STATES,
  REFERENCE_START,
  analyzeArea,
  areaModeFor,
  areaRateSnapshot,
  signedRegions,
  type AreaState,
} from "../../components/interactive/scenes/area-rate-model";
const cssHooks = registerHooks({
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, {get: (_, key) => String(key)});" };
    }
    return next(url, context);
  },
});
const { EpsilonDeltaScene } = await import("../../components/interactive/scenes/epsilon-delta");
const { BisectBracketScene } = await import("../../components/interactive/scenes/bisect-bracket");
const { MeanValueScene } = await import("../../components/interactive/scenes/mean-value");
const { NewtonStepsScene } = await import("../../components/interactive/scenes/newton-steps");
const { AreaRateScene } = await import("../../components/interactive/scenes/area-rate");
cssHooks.deregister();

const PROJECT = process.cwd();
const SCENES_DIR = join(PROJECT, "components", "interactive", "scenes");

function approx(actual: number, expected: number, tol = 1e-9, label = "") {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`,
  );
}

const TARGETS: Array<{ scene: string; context: SceneContext; lang: "zh" | "en" }> = [
  { scene: "epsilon-delta", context: { book: "campus-mathematical-analysis", chapter: "06-limits-of-functions" }, lang: "zh" },
  { scene: "bisect-bracket", context: { book: "campus-mathematical-analysis", chapter: "08-properties-of-continuous-functions-on-closed-intervals" }, lang: "zh" },
  { scene: "mean-value", context: { book: "campus-mathematical-analysis", chapter: "15-mean-value-theorems-and-lhopital" }, lang: "zh" },
  { scene: "newton-steps", context: { book: "campus-mathematical-analysis", chapter: "22-newton-iteration" }, lang: "zh" },
  { scene: "area-rate", context: { book: "campus-mathematical-analysis", chapter: "25-fundamental-theorem-of-calculus" }, lang: "zh" },
  { scene: "mean-value", context: { book: "3b1b-essence-of-calculus", chapter: "09-average-value-and-slope" }, lang: "zh" },
  { scene: "mean-value", context: { book: "3b1b-essence-of-calculus", chapter: "09-average-value-and-slope" }, lang: "en" },
  { scene: "mean-value", context: { book: "mit-real-analysis", chapter: "17-mean-value-taylor" }, lang: "zh" },
  { scene: "mean-value", context: { book: "mit-real-analysis", chapter: "17-mean-value-taylor" }, lang: "en" },
  { scene: "area-rate", context: { book: "mit-real-analysis", chapter: "20-fundamental-theorem" }, lang: "zh" },
  { scene: "area-rate", context: { book: "mit-real-analysis", chapter: "20-fundamental-theorem" }, lang: "en" },
];

/* ===================== 1. ε–δ (new 09) ===================== */

test("epsilon-delta: sharp bound is ln(1 + ε), right side binds, domain is 0 < ε < 1", () => {
  approx(analyticDelta(0.05), 0.04879016416943201, 1e-14);
  approx(analyticDelta(0.2), 0.18232155679395462, 1e-14);
  approx(analyticDelta(0.5), 0.4054651081081644, 1e-14);
  approx(leftWidth(0.5), Math.log(2), 1e-14);
  for (const eps of [0.05, 0.1, 0.2, 0.5, 0.8]) {
    assert.ok(rightWidth(eps) < leftWidth(eps), `right side should bind at ε=${eps}`);
    assert.equal(bindingSide(eps), "right");
    assert.equal(analyticDelta(eps), Math.min(rightWidth(eps), leftWidth(eps)));
  }
  for (const bad of [0, 1, -0.1, 1.2, Number.NaN]) {
    assert.throws(() => analyticDelta(bad), RangeError);
  }
});

test("epsilon-delta: admissible iff δ ≤ δ*, and larger δ always yields a real counterexample", () => {
  for (const eps of [0.05, 0.2, 0.5]) {
    const dStar = analyticDelta(eps);
    for (const delta of [dStar * 0.5, dStar, dStar + 0.01, dStar * 2]) {
      const result = analyzeEpsilonDelta(eps, delta, "shifted");
      const admissible = delta <= dStar;
      assert.equal(result.admissible, admissible, `eps=${eps} delta=${delta}`);
      if (admissible) {
        assert.equal(result.counterexample, null);
        assert.equal(result.sample.outside, 0, `no sampled point may leave the band at eps=${eps}, delta=${delta}`);
        assert.ok(result.sample.maxError < eps);
        // Independent dense check of the punctured neighborhood.
        for (let k = 1; k <= 2000; k++) {
          const x = (delta * k) / 2001;
          for (const sx of [-x, x]) assert.ok(Math.abs(Math.exp(sx) - 1) < eps, `violation at x=${sx}`);
        }
      } else {
        const c = result.counterexample;
        assert.ok(c, "expected a counterexample");
        assert.ok(Math.abs(c.x) > 0 && Math.abs(c.x) < delta, "counterexample must lie strictly inside the punctured δ-neighborhood");
        assert.equal(Math.sign(c.x), result.bindingSide === "right" ? 1 : -1);
        assert.ok(c.error >= eps, `counterexample error ${c.error} must be at least ε=${eps}`);
        approx(c.error, Math.abs(Math.exp(c.x) - 1), 1e-12);
      }
      assert.deepEqual([result.band.low, result.band.high], [1 - eps, 1 + eps]);
    }
  }
  assert.equal(findCounterexample(0.2, analyticDelta(0.2)), null);
  assert.ok(findCounterexample(0.2, analyticDelta(0.2) + 0.002));
  assert.throws(() => analyzeEpsilonDelta(0.2, 0), RangeError);
  assert.throws(() => analyzeEpsilonDelta(1.2, 0.1), RangeError);
});

test("epsilon-delta: centre x = 0 is excluded and its value never changes the verdict", () => {
  assert.equal(centerValue("one"), 1);
  assert.equal(centerValue("shifted"), 1.5);
  assert.equal(centerValue("undefined"), undefined);
  for (const [eps, delta] of [[0.2, 0.3], [0.2, 0.18], [0.5, 0.5]] as const) {
    const shifted = analyzeEpsilonDelta(eps, delta, "shifted");
    const one = analyzeEpsilonDelta(eps, delta, "one");
    const undef = analyzeEpsilonDelta(eps, delta, "undefined");
    for (const r of [shifted, one, undef]) {
      assert.equal(r.admissible, shifted.admissible);
      assert.equal(r.counterexample?.x ?? null, shifted.counterexample?.x ?? null);
      assert.equal(r.center.excluded, true);
    }
    assert.equal(one.center.inBand, true);
    assert.equal(shifted.center.value, 1.5);
    assert.equal(shifted.center.inBand, Math.abs(0.5) < eps);
    assert.equal(undef.center.value, undefined);
    assert.equal(undef.center.inBand, false);
  }
  // With ε = 0.2 the centre value 1.5 is out of band, yet δ = 0.18 is still valid.
  const valid = analyzeEpsilonDelta(0.2, 0.18, "shifted");
  assert.equal(valid.admissible, true);
  assert.equal(valid.center.inBand, false);
});

test("epsilon-delta: punctured sampling never includes x = 0", () => {
  const sample = samplePunctured(0.2, 0.3, 30);
  assert.equal(sample.count, 60);
  assert.ok(sample.points.every((p) => p.x !== 0));
  assert.equal(SAMPLE_PER_SIDE, 240);
  const symmetric = sample.points.filter((p) => p.x > 0);
  assert.equal(symmetric.length, 30);
  for (const p of symmetric) {
    assert.ok(sample.points.some((q) => Math.abs(q.x + p.x) < 1e-15));
  }
  assert.equal(sample.maxError, Math.max(...sample.points.map((p) => p.error)));
  assert.equal(sample.outside, sample.points.filter((p) => !p.inBand).length);
});

/* ===================== 2. bisect-bracket (new 10) ===================== */

test("bisect-bracket: manual half choice rejects same-sign halves and keeps √2 bracketed", () => {
  const preset = BRACKET_PRESETS.continuous;
  const start = initialBracketState("continuous");
  const step = bracketStep(preset, start.history[0]);
  assert.equal(step.fa, -1);
  assert.equal(step.fm, 0.25);
  assert.equal(step.fb, 2);
  assert.equal(step.correct, "left");
  assert.equal(step.signChangeAtEnds, true);
  assert.equal(step.length, 1);
  assert.equal(step.halfLength, 0.5);

  const wrong = applyBracketChoice(start, "right");
  assert.equal(wrong.step.accepted, false);
  assert.equal(wrong.state.history.length, 1);
  assert.equal(wrong.step.next, null);

  let state = applyBracketChoice(start, "left").state;
  assert.deepEqual(state.history, [{ a: 1, b: 2 }, { a: 1, b: 1.5 }]);
  const nextStep = bracketStep(preset, state.history[state.history.length - 1]);
  assert.equal(nextStep.correct, "right"); // [1, 1.5] at m = 1.25: f(1.25) = −0.4375 < 0
  assert.equal(applyBracketChoice(state, "left").step.accepted, false);

  for (let n = 1; n <= 14; n++) {
    const interval = state.history[state.history.length - 1];
    approx(intervalLength(interval), 2 ** -n, 1e-12, `length after ${n} steps`);
    const s = bracketStep(preset, interval);
    assert.ok(s.signChangeAtEnds, `endpoints must stay opposite at step ${n}`);
    assert.ok(preset.f(interval.a) * preset.f(interval.b) < 0);
    assert.ok(Math.SQRT2 >= interval.a - 1e-12 && Math.SQRT2 <= interval.b + 1e-12, "√2 stays inside");
    assert.ok(s.correct === "left" || s.correct === "right");
    const applied = applyBracketChoice(state, s.correct);
    assert.equal(applied.step.accepted, true);
    state = applied.state;
  }
  const tiny = state.history[state.history.length - 1];
  approx(tiny.b - tiny.a, 2 ** -15, 1e-12);
  assert.throws(() => bracketStep(preset, { a: 2, b: 1 }), RangeError);
});

test("bisect-bracket: discontinuous step has opposite signs everywhere but no zero", () => {
  const preset = BRACKET_PRESETS.jump;
  assert.equal(preset.zeroFree, true);
  assert.equal(preset.root, null);
  assert.equal(preset.discontinuity, 0);
  for (let x = -1.3; x <= 1.3; x += 0.01) {
    assert.ok(Math.abs(preset.f(x)) === 1, `f(${x}) must be ±1`);
    assert.notEqual(preset.f(x), 0);
  }
  assert.equal(preset.f(0), 1);
  let state = initialBracketState("jump");
  assert.deepEqual(state.history, [{ a: -1, b: 1 }]);
  const first = bracketStep(preset, state.history[0]);
  assert.equal(first.fa, -1);
  assert.equal(first.fb, 1);
  assert.equal(first.fm, 1); // f(0) = 1 belongs to the right piece
  assert.equal(first.correct, "left"); // [−1, 0] keeps f(−1) < 0 < f(0)
  assert.equal(applyBracketChoice(state, "right").step.accepted, false);
  state = applyBracketChoice(state, "left").state;
  assert.deepEqual(state.history[state.history.length - 1], { a: -1, b: 0 });
  for (let n = 2; n <= 12; n++) {
    const interval = state.history[state.history.length - 1];
    const s = bracketStep(preset, interval);
    assert.equal(s.correct, "right"); // [a, m] has f = −1 twice; [m, 0] keeps −1 and +1
    const applied = applyBracketChoice(state, "right");
    assert.equal(applied.step.accepted, true);
    state = applied.state;
    const next = state.history[state.history.length - 1];
    approx(next.b, 0, 1e-15);
    approx(next.a, -(2 ** (1 - n)), 1e-12);
    assert.equal(preset.f(next.a), -1);
    assert.equal(preset.f(next.b), 1);
    assert.equal(intervalLength(next), 2 ** (1 - n));
  }
  // The limit point 0 is not a zero of the discontinuous function.
  assert.equal(preset.f(0), 1);
});

test("bisect-bracket: an exact midpoint zero is reported as found, not as a half", () => {
  const linear: BracketPreset = {
    ...BRACKET_PRESETS.continuous,
    f: (x) => x,
    start: { a: -1, b: 1 },
  };
  const step = bracketStep(linear, { a: -1, b: 1 });
  assert.equal(step.atRoot, true);
  assert.equal(step.correct, "root");
  const applied = bracketStep(linear, { a: -1, b: 1 }, "left");
  assert.equal(applied.accepted, true);
  assert.equal(applied.next, null);
  assert.equal(bracketStep(linear, { a: -1, b: 1 }, "right").next, null);
});

/* ===================== 3. mean-value (new 11, reused 25/26) ===================== */

test("mean-value: context selects the three chapter presets", () => {
  assert.equal(meanPresetFor({ book: "campus-mathematical-analysis", chapter: "15-mean-value-theorems-and-lhopital" }), "campus");
  assert.equal(meanPresetFor({ book: "3b1b-essence-of-calculus", chapter: "09-average-value-and-slope" }), "average-slope");
  assert.equal(meanPresetFor({ book: "mit-real-analysis", chapter: "17-mean-value-taylor" }), "real-analysis");
  assert.equal(meanPresetFor({ book: "unknown", chapter: "x" }), "campus");
  assert.equal(meanPresetFor(), "campus");
});

test("mean-value campus: x³ − 3x yields two or one strictly interior tangencies", () => {
  const both = analyzeMean(DEFAULT_MEAN_STATES.campus);
  assert.equal(both.a, -2);
  assert.equal(both.b, 2);
  assert.equal(both.slope, 1);
  assert.equal(both.continuous, true);
  assert.equal(both.differentiable, true);
  assert.equal(both.points.length, 2);
  approx(both.points[0], -2 / Math.sqrt(3), 1e-9);
  approx(both.points[1], 2 / Math.sqrt(3), 1e-9);
  for (const p of both.points) {
    assert.ok(p > both.a && p < both.b);
    approx(3 * p * p - 3, both.slope, 1e-9);
  }

  const single = analyzeMean({ preset: "campus", a: 0, b: 2 });
  assert.equal(single.slope, 1);
  assert.equal(single.points.length, 1);
  approx(single.points[0], 2 / Math.sqrt(3), 1e-9);

  const symmetric = analyzeMean({ preset: "campus", a: -1, b: 1 });
  assert.equal(symmetric.slope, -2);
  assert.equal(symmetric.points.length, 2);
  approx(symmetric.points[0], -1 / Math.sqrt(3), 1e-9);
  approx(symmetric.points[1], 1 / Math.sqrt(3), 1e-9);

  // Sweep slider combinations against the closed form.
  for (let a = -2; a <= 1.5; a += 0.5) {
    for (let b = a + 0.5; b <= 2.2; b += 0.5) {
      const r = analyzeMean({ preset: "campus", a, b });
      const expectedSlope = a * a + a * b + b * b - 3;
      approx(r.slope, expectedSlope, 1e-12);
      const expected = expectedSlope + 3 >= 0
        ? [Math.sqrt((expectedSlope + 3) / 3), -Math.sqrt((expectedSlope + 3) / 3)]
            .filter((x) => x > a + 1e-9 && x < b - 1e-9)
            .sort((p, q) => p - q)
        : [];
      assert.equal(r.points.length, expected.length, `a=${a}, b=${b}`);
      expected.forEach((x, i) => approx(r.points[i], x, 1e-6, `root ${i} for [${a}, ${b}]`));
    }
  }
  assert.throws(() => analyzeMean({ preset: "campus", a: 2, b: 1 }), RangeError);
});

test("mean-value average-slope: average of sin x equals chord slope of −cos x, two tangencies on [0, π]", () => {
  const r = analyzeMean(DEFAULT_MEAN_STATES["average-slope"]);
  assert.equal(r.a, 0);
  approx(r.b, Math.PI, 1e-15);
  approx(r.slope, 2 / Math.PI, 1e-12);
  assert.equal(r.average, r.slope);
  approx(r.ga, -1, 1e-15);
  approx(r.gb, 1, 1e-15);
  const c1 = Math.asin(2 / Math.PI);
  assert.equal(r.points.length, 2);
  approx(r.points[0], c1, 1e-6);
  approx(r.points[1], Math.PI - c1, 1e-6);
  for (const p of r.points) {
    assert.ok(p > 0 && p < Math.PI);
    approx(Math.sin(p), r.slope, 1e-8);
  }
  const half1 = analyzeMean({ preset: "average-slope", a: 0, b: Math.PI / 2 });
  assert.equal(half1.points.length, 1);
  approx(half1.points[0], c1, 1e-6);
  const half2 = analyzeMean({ preset: "average-slope", a: Math.PI / 2, b: Math.PI });
  assert.equal(half2.points.length, 1);
  approx(half2.points[0], Math.PI - c1, 1e-6);
  // Independent dense check: every returned tangent is parallel, and no sign change is missed.
  for (const [a, b] of [[0, Math.PI], [0.2, 2.0], [0.5, 2.8], [1.0, 3.0]] as const) {
    const res = analyzeMean({ preset: "average-slope", a, b });
    for (const p of res.points) {
      assert.ok(p > a && p < b);
      approx(Math.sin(p), res.slope, 1e-6);
    }
    let expectedCount = 0;
    let prev = Math.sin(a + 1e-9) - res.slope;
    for (let i = 1; i <= 4000; i++) {
      const x = a + 1e-9 + ((b - a - 2e-9) * i) / 4000;
      const h = Math.sin(x) - res.slope;
      if (prev * h < 0) expectedCount++;
      prev = h;
    }
    assert.equal(res.points.length, expectedCount, `count for [${a}, ${b}]`);
  }
});

test("mean-value real analysis: hypotheses vs interior non-differentiable counterexamples", () => {
  // Satisfying the hypotheses: x² on [0, 2].
  const ok = analyzeMean({ preset: "real-analysis", mode: "ok", b: 2 });
  assert.equal(ok.continuous, true);
  assert.equal(ok.differentiable, true);
  assert.equal(ok.corner, null);
  assert.equal(ok.slope, 2);
  assert.equal(ok.points.length, 1);
  approx(ok.points[0], 1, 1e-9);
  for (const b of [0.5, 1, 2, 2.5]) {
    const r = analyzeMean({ preset: "real-analysis", mode: "ok", b });
    assert.equal(r.points.length, 1);
    approx(r.points[0], b / 2, 1e-6);
  }

  // |x| on [−1, 1]: continuous, interior corner at 0, chord slope 0, no horizontal tangent.
  const fail = analyzeMean(DEFAULT_MEAN_STATES["real-analysis"]);
  assert.equal(fail.continuous, true);
  assert.equal(fail.differentiable, false);
  assert.equal(fail.corner, 0);
  assert.equal(fail.slope, 0);
  assert.deepEqual(fail.points, []);
  for (const b of [0.2, 0.5, 1, 1.5, 2, 2.5]) {
    const r = analyzeMean({ preset: "real-analysis", mode: "fail", b });
    assert.ok(Math.abs(r.slope) < 1, `chord slope ${r.slope} stays inside (−1, 1)`);
    assert.deepEqual(r.points, [], `|x| on [−1, ${b}] has no parallel tangent`);
  }

  // −x (x ≤ 0), x² (x > 0) on [−2, 2]: also a corner at 0, yet a parallel tangent still exists.
  const still = analyzeMean({ preset: "real-analysis", mode: "still", b: 2 });
  assert.equal(still.continuous, true);
  assert.equal(still.differentiable, false);
  assert.equal(still.corner, 0);
  assert.equal(still.slope, 0.5);
  assert.equal(still.points.length, 1);
  approx(still.points[0], 0.25, 1e-9);
  approx(2 * still.points[0], still.slope, 1e-12);
  // Right endpoint slider: the parallel tangent disappears for b ≤ √2 (the root collapses to the corner).
  assert.deepEqual(analyzeMean({ preset: "real-analysis", mode: "still", b: 1 }).points, []);
  assert.deepEqual(analyzeMean({ preset: "real-analysis", mode: "still", b: 1.4 }).points, []);
  assert.deepEqual(analyzeMean({ preset: "real-analysis", mode: "still", b: Math.SQRT2 }).points, []);
  const near = analyzeMean({ preset: "real-analysis", mode: "still", b: 1.42 });
  assert.equal(near.points.length, 1);
  approx(near.points[0], (1.42 * 1.42 - 2) / (2 * (1.42 + 2)), 1e-6);
  assert.ok(near.points[0] > 0 && near.points[0] < 1.42);
  const wide = analyzeMean({ preset: "real-analysis", mode: "still", b: 2.5 });
  assert.equal(wide.points.length, 1);
  approx(wide.points[0], (2.5 * 2.5 - 2) / (2 * (2.5 + 2)), 1e-6);
  assert.throws(() => analyzeMean({ preset: "real-analysis", mode: "ok", b: 0 }), RangeError);
});

/* ===================== 4. newton-steps (new 12) ===================== */

test("newton-steps: √7 from x₀ = 3 matches the textbook table and converges quadratically", () => {
  const trace = traceNewton("sqrt7", 3);
  assert.equal(trace.finalStatus, "converged");
  assert.equal(trace.steps.length, 4);
  const expectedX = [3, 2.6666666666666665, 2.6458333333333335, 2.6457513123359582, 2.6457513110645907];
  trace.steps.forEach((step, i) => {
    approx(step.x, expectedX[i], 1e-12, `x${i}`);
    assert.equal(step.status, i === 3 ? "converged" : "ok");
    assert.ok(step.next !== null);
    if (i < 3) approx(step.next!, expectedX[i + 1], 1e-12, `x${i + 1}`);
  });
  approx(trace.convergedX!, Math.sqrt(7), 1e-15);
  approx(trace.root!, Math.sqrt(7), 1e-15);
  // Tangent intercept relation and quadratic error shrinkage.
  let prevError = Infinity;
  for (const step of trace.steps) {
    assert.ok(step.next !== null);
    approx(step.next!, step.x - step.fx / step.dfx, 1e-12);
    const error = Math.abs(step.next! - Math.sqrt(7));
    assert.ok(error < prevError, `error should shrink at step ${step.k}`);
    prevError = error;
  }
  for (const x0 of [0.5, 1, 2, 4, 5]) {
    const t = traceNewton("sqrt7", x0);
    assert.equal(t.finalStatus, "converged", `x0=${x0}`);
    approx(t.convergedX!, Math.sqrt(7), 1e-12);
  }
});

test("newton-steps: ln x = sin x from x₀ = e matches the chapter table and enforces x > 0", () => {
  const trace = traceNewton("lnsin", Math.E);
  assert.equal(trace.finalStatus, "converged");
  assert.equal(trace.steps.length, 4);
  const table = [2.718281828459045, 2.2578156206366229, 2.2195124901730048, 2.2191071951738732, 2.2191071489137468];
  trace.steps.forEach((step, i) => approx(step.x, table[i], 1e-12, `lnsin x${i}`));
  approx(trace.convergedX!, table[4], 1e-12);
  approx(trace.root!, table[4], 1e-12);
  assert.throws(() => traceNewton("lnsin", 0), RangeError);
  assert.throws(() => traceNewton("lnsin", -1), RangeError);
  assert.throws(() => traceNewton("sqrt7", Number.NaN), RangeError);
  for (const x0 of [0.5, 0.8, 3, 4]) {
    const t = traceNewton("lnsin", x0);
    assert.equal(t.finalStatus, "converged", `lnsin x0=${x0}`);
    assert.ok(t.convergedX! > 0);
    assert.ok(Math.abs(Math.log(t.convergedX!) - Math.sin(t.convergedX!)) < 1e-12);
  }
});

test("newton-steps: derivative-zero stop, 2-cycle and divergence are explicit terminal states", () => {
  const flat = traceNewton("sqrt7", 0);
  assert.equal(flat.finalStatus, "flat");
  assert.equal(flat.steps.length, 1);
  assert.equal(flat.steps[0].status, "flat");
  assert.equal(flat.steps[0].dfx, 0);
  assert.equal(flat.steps[0].next, null);

  const cycle = traceNewton("cycle", 0);
  assert.equal(cycle.finalStatus, "cycle");
  assert.equal(cycle.steps.length, 2);
  assert.equal(cycle.steps[0].status, "ok");
  assert.equal(cycle.steps[0].next, 1);
  assert.equal(cycle.steps[1].status, "cycle");
  assert.equal(cycle.steps[1].next, 0);
  assert.equal(cycle.steps[1].repeatOf, 0);
  // Reference root of x³ − 2x + 2 by independent bisection on [−2, −1.5].
  let lo = -2;
  let hi = -1.5;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fm = mid * mid * mid - 2 * mid + 2;
    if (fm > 0) hi = mid;
    else lo = mid;
  }
  approx(cycle.root!, (lo + hi) / 2, 1e-9);
  assert.ok(cycle.root! < -1.7 && cycle.root! > -1.8);

  const arctan = traceNewton("arctan", 3);
  assert.equal(arctan.finalStatus, "diverged");
  approx(arctan.steps[0].next!, 3 - 10 * Math.atan(3), 1e-12);
  const last = arctan.steps[arctan.steps.length - 1];
  assert.equal(last.status, "diverged");
  assert.ok(Math.abs(last.next!) > DIVERGE_LIMIT);
  assert.ok(last.k >= 2);
  assert.equal(NEWTON_PRESETS.arctan.defaultX0, 3);
  assert.equal(NEWTON_PRESETS.sqrt7.defaultX0, 3);
});

/* ===================== 5. area-rate (new 13, reused 27) ===================== */

test("area-rate: context selects campus 25 or MIT real analysis 20", () => {
  assert.equal(areaModeFor({ book: "campus-mathematical-analysis", chapter: "25-fundamental-theorem-of-calculus" }), "campus");
  assert.equal(areaModeFor({ book: "mit-real-analysis", chapter: "20-fundamental-theorem" }), "real-analysis");
  assert.equal(areaModeFor({ book: "unknown", chapter: "x" }), "campus");
  assert.equal(areaModeFor(), "campus");
});

test("area-rate campus: signed area, negative integrand and decreasing accumulation", () => {
  const quad = analyzeArea(DEFAULT_AREA_STATES.campus);
  assert.equal(quad.a, -2);
  assert.equal(quad.x, 0);
  approx(quad.value, 2 / 3, 1e-12);
  approx(quad.positiveTotal, 4 / 3, 1e-12);
  approx(quad.negativeTotal, -2 / 3, 1e-12);
  assert.equal(quad.regions.length, 2);
  approx(quad.regions[0].from, -2, 1e-12);
  approx(quad.regions[0].to, -1, 1e-12);
  assert.equal(quad.regions[0].sign, 1);
  approx(quad.regions[0].value, 4 / 3, 1e-12);
  approx(quad.regions[1].from, -1, 1e-12);
  approx(quad.regions[1].to, 0, 1e-12);
  assert.equal(quad.regions[1].sign, -1);
  approx(quad.regions[1].value, -2 / 3, 1e-12);
  assert.equal(quad.derivative.exists, true);
  approx(quad.derivative.slope!, -1, 1e-12);
  assert.equal(quad.continuous, true);
  assert.equal(quad.reference, null);

  // F(x) = ∫_{−2}^x (t² − 1) dt decreases exactly where t² − 1 < 0, i.e. on (−1, 1).
  const F = (x: number) => x * x * x / 3 - x + 2 / 3;
  for (let x = -1.8; x <= -1.05; x += 0.05) {
    assert.ok(F(x + 0.01) > F(x), `F must increase at ${x}`);
  }
  for (let x = -0.9; x <= 0.9; x += 0.05) {
    assert.ok(F(x + 0.01) < F(x), `F must decrease at ${x}`);
  }
  for (let x = 1.05; x <= 1.8; x += 0.05) {
    assert.ok(F(x + 0.01) > F(x), `F must increase at ${x}`);
  }
  // Tangent slope equals the integrand; f = 0 at x = ±1 gives horizontal tangents.
  for (const x of [-2, -1, 0, 1, 2]) {
    const r = analyzeArea({ mode: "campus", fnId: "quad", a: -2, x });
    approx(r.derivative.slope!, x * x - 1, 1e-12);
    approx(r.value, F(x), 1e-12);
    approx(r.regions.reduce((s, g) => s + g.value, 0), r.value, 1e-10);
  }
  const sin = analyzeArea({ mode: "campus", fnId: "sin", a: 0, x: 4 });
  approx(sin.value, 1 - Math.cos(4), 1e-12);
  assert.equal(sin.regions.length, 2);
  approx(sin.regions[0].to, Math.PI, 1e-9);
  approx(sin.regions[0].value, 2, 1e-9);
  approx(sin.regions[1].value, -0.34635637913638806, 1e-9);
  approx(sin.derivative.slope!, Math.sin(4), 1e-12);
  const sinPi = analyzeArea({ mode: "campus", fnId: "sin", a: 0, x: Math.PI });
  approx(sinPi.value, 2, 1e-9);
  approx(sinPi.derivative.slope!, 0, 1e-9);
  assert.throws(() => analyzeArea({ mode: "campus", fnId: "quad", a: -2, x: 2.5 }), RangeError);
});

test("area-rate real analysis: shifting the start adds a constant and keeps the derivative", () => {
  const base = analyzeArea(DEFAULT_AREA_STATES["real-analysis"]);
  assert.equal(base.a, -1.5);
  assert.equal(base.x, 1);
  approx(base.value, 1 / 3 + 1.125, 1e-12);
  assert.ok(base.reference);
  approx(base.reference!.start, REFERENCE_START, 1e-15);
  approx(base.reference!.value, 1 / 3, 1e-12);
  approx(base.reference!.gap, 1.125, 1e-12);
  approx(base.derivative.slope!, 1, 1e-12);
  approx(base.reference!.derivative.slope!, 1, 1e-12);

  for (const a of [-2, -1.5, -1, 0, 1, 2]) {
    for (const x of [-2, -1, 0, 1, 2]) {
      const r = analyzeArea({ mode: "real-analysis", fnId: "t2", a, x });
      const expected = (x ** 3 - a ** 3) / 3;
      approx(r.value, expected, 1e-12, `F_${a}(${x})`);
      approx(r.reference!.value, x ** 3 / 3, 1e-12);
      approx(r.reference!.gap, -(a ** 3) / 3, 1e-12);
      approx(r.value - r.reference!.value, r.reference!.gap, 1e-12);
      approx(r.derivative.slope!, x * x, 1e-12);
      approx(r.reference!.derivative.slope!, x * x, 1e-12);
      approx(r.derivative.slope!, r.reference!.derivative.slope!, 1e-15);
      approx(r.regions.reduce((s, g) => s + g.value, 0), r.value, 1e-10);
    }
  }
  const reversed = analyzeArea({ mode: "real-analysis", fnId: "t2", a: 1, x: -1 });
  approx(reversed.value, -2 / 3, 1e-12);
  approx(reversed.regions.reduce((s, g) => s + g.value, 0), reversed.value, 1e-10);
});

test("area-rate real analysis: jump integrand keeps F continuous but breaks differentiability at 0.5", () => {
  const fn = AREA_INTEGRANDS.jump;
  assert.equal(fn.continuous, false);
  assert.equal(fn.corner, 0.5);
  const atJump = analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0, x: 0.5 });
  assert.equal(atJump.derivative.exists, false);
  assert.equal(atJump.derivative.slope, null);
  assert.equal(atJump.derivative.left, 0);
  assert.equal(atJump.derivative.right, 1);
  assert.equal(atJump.value, 0);
  // Continuity of F at 0.5 even though f jumps.
  for (const dx of [1e-9, 1e-6, 1e-3]) {
    const left = analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0, x: 0.5 - dx });
    const right = analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0, x: 0.5 + dx });
    approx(left.value, 0, 2 * dx);
    approx(right.value, 0, 2 * dx + 1e-12);
  }
  const before = analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0, x: 0.25 });
  assert.equal(before.derivative.exists, true);
  assert.equal(before.derivative.slope, 0);
  const after = analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0, x: 0.75 });
  assert.equal(after.derivative.exists, true);
  assert.equal(after.derivative.slope, 1);
  approx(after.value, 0.25, 1e-12);
  const shifted = analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0.6, x: 0.8 });
  approx(shifted.value, 0.2, 1e-12);
  approx(shifted.reference!.value, 0.3, 1e-12);
  approx(shifted.reference!.gap, -0.1, 1e-12);
  assert.equal(shifted.derivative.exists, true);
  approx(shifted.derivative.slope!, 1, 1e-12);
  assert.equal(shifted.regions.length, 1);
  approx(shifted.regions[0].from, 0.6, 1e-12);
  approx(shifted.regions[0].to, 0.8, 1e-12);
  assert.throws(() => analyzeArea({ mode: "real-analysis", fnId: "jump", a: 0.2, x: 1.2 }), RangeError);
});

test("area-rate: signed regions always telescope to F(x) − F(a) across a slider sweep", () => {
  for (let i = 0; i <= 16; i++) {
    const x = -2 + i * 0.25;
    const r = analyzeArea({ mode: "campus", fnId: "quad", a: -2, x });
    approx(r.regions.reduce((s, g) => s + g.value, 0), r.value, 1e-10, `quad x=${x}`);
    approx(r.positiveTotal + r.negativeTotal, r.value, 1e-10);
  }
  for (let i = 0; i <= 62; i++) {
    const x = i * 0.1;
    const r = analyzeArea({ mode: "campus", fnId: "sin", a: 0, x });
    approx(r.regions.reduce((s, g) => s + g.value, 0), r.value, 1e-10, `sin x=${x}`);
    assert.ok(r.positiveTotal >= 0 && r.negativeTotal <= 1e-12);
  }
  for (const a of [-2, -1, 0, 1, 2]) {
    for (const x of [-2, -1, 0, 1, 2]) {
      const r = analyzeArea({ mode: "real-analysis", fnId: "t2", a, x });
      approx(r.regions.reduce((s, g) => s + g.value, 0), r.value, 1e-10, `t2 a=${a} x=${x}`);
    }
    for (const x of [0, 0.25, 0.5, 0.75, 1]) {
      const r = analyzeArea({ mode: "real-analysis", fnId: "jump", a: (a + 2) / 4, x });
      approx(r.regions.reduce((s, g) => s + g.value, 0), r.value, 1e-10, `jump a=${a} x=${x}`);
    }
  }
  const empty = signedRegions(AREA_INTEGRANDS.quad, 0, 0);
  assert.deepEqual(empty, []);
});

/* ===================== 6. snapshots & server boundary ===================== */

test("analysisSnapshot returns model-consistent bilingual snapshots for every scene and reuse context", () => {
  const seen = new Set<string>();
  for (const { scene, context, lang } of TARGETS) {
    const snapshot = analysisSnapshot(scene, context, lang);
    assert.ok(snapshot, `missing snapshot for ${scene} in ${context.book}/${context.chapter} (${lang})`);
    assert.equal(snapshot!.scene, scene);
    assert.ok(snapshot!.title.trim().length > 0 && snapshot!.takeaway.trim().length > 0);
    assert.ok(Array.isArray(snapshot!.rows) && snapshot!.rows!.length >= 4, `${scene} needs enough rows`);
    for (const row of snapshot!.rows!) {
      assert.ok(row.length >= 2 && row.length <= 4, `${scene} row must be a label plus 1–3 values: ${JSON.stringify(row)}`);
      assert.ok(row[0].trim().length > 0, "first cell is the row name");
      for (const cell of row) {
        assert.equal(typeof cell, "string");
        assert.ok(cell.trim().length > 0 && !cell.includes("\n"), `empty or multi-line cell in ${scene}`);
        assert.ok(!/<\/?[a-z][^>]*>/i.test(cell), "snapshot cells are plain text, not HTML");
        assert.ok(!cell.includes("÷") && !/\d\/\d/.test(cell) && !/\s\/\s/.test(cell), `avoid slash fractions in plain cells: ${cell}`);
      }
    }
    assert.ok(!/\d\/\d/.test(snapshot!.takeaway), `avoid slash fractions in takeaway: ${snapshot!.takeaway}`);
    seen.add(`${scene}:${context.book}/${context.chapter}:${lang}`);
  }
  assert.equal(seen.size, TARGETS.length);
  assert.equal(analysisSnapshot("not-a-scene", TARGETS[0].context, "zh"), undefined);
});

test("analysisSnapshot localizes by content language and differs between reuse contexts", () => {
  for (const { scene, context } of TARGETS.filter((t) => t.lang === "zh")) {
    const zh = analysisSnapshot(scene, context, "zh")!;
    const en = analysisSnapshot(scene, context, "en")!;
    assert.notEqual(zh.title, en.title, `${scene} title should be localized`);
    assert.notEqual(zh.takeaway, en.takeaway, `${scene} takeaway should be localized`);
  }
  const campus = analysisSnapshot("mean-value", { book: "campus-mathematical-analysis", chapter: "15-mean-value-theorems-and-lhopital" }, "zh")!;
  const average = analysisSnapshot("mean-value", { book: "3b1b-essence-of-calculus", chapter: "09-average-value-and-slope" }, "zh")!;
  const real = analysisSnapshot("mean-value", { book: "mit-real-analysis", chapter: "17-mean-value-taylor" }, "zh")!;
  assert.equal(new Set([campus.title, average.title, real.title]).size, 3);
  assert.notEqual(campus.takeaway, average.takeaway);
  assert.notEqual(average.takeaway, real.takeaway);
  assert.ok(average.takeaway.includes("0.6366") && average.takeaway.includes("π 分之 2"));
  assert.ok(campus.takeaway.includes("1.1547") && campus.takeaway.includes("−1.1547"));
  assert.ok(real.takeaway.includes("0.25") && real.takeaway.includes("条件缺失"));
  const arCampus = analysisSnapshot("area-rate", { book: "campus-mathematical-analysis", chapter: "25-fundamental-theorem-of-calculus" }, "zh")!;
  const arReal = analysisSnapshot("area-rate", { book: "mit-real-analysis", chapter: "20-fundamental-theorem" }, "zh")!;
  assert.notEqual(arCampus.title, arReal.title);
  assert.ok(arCampus.takeaway.includes("0.6667") && arCampus.takeaway.includes("下降"));
  assert.ok(arReal.takeaway.includes("1.1250") && arReal.takeaway.includes("常数"));
});

test("analysisSnapshot matches the model snapshots used by the first interactive frame", () => {
  const edCtx: SceneContext = { book: "campus-mathematical-analysis", chapter: "06-limits-of-functions" };
  assert.deepEqual(analysisSnapshot("epsilon-delta", edCtx, "zh"), epsilonDeltaSnapshot(DEFAULT_EPSILON_DELTA_STATE, "zh"));
  assert.deepEqual(analysisSnapshot("epsilon-delta", edCtx, "en"), epsilonDeltaSnapshot(DEFAULT_EPSILON_DELTA_STATE, "en"));
  const bbCtx: SceneContext = { book: "campus-mathematical-analysis", chapter: "08-properties-of-continuous-functions-on-closed-intervals" };
  assert.deepEqual(analysisSnapshot("bisect-bracket", bbCtx, "zh"), bisectBracketSnapshot(initialBracketState("continuous"), "zh"));
  const neCtx: SceneContext = { book: "campus-mathematical-analysis", chapter: "22-newton-iteration" };
  assert.deepEqual(analysisSnapshot("newton-steps", neCtx, "zh"), newtonSnapshot(DEFAULT_NEWTON_STATE, "zh"));
  for (const ctx of [
    { book: "campus-mathematical-analysis", chapter: "15-mean-value-theorems-and-lhopital" },
    { book: "3b1b-essence-of-calculus", chapter: "09-average-value-and-slope" },
    { book: "mit-real-analysis", chapter: "17-mean-value-taylor" },
  ]) {
    const preset = meanPresetFor(ctx);
    assert.deepEqual(analysisSnapshot("mean-value", ctx, "en"), meanValueSnapshot(DEFAULT_MEAN_STATES[preset] as MeanState, "en"));
  }
  for (const ctx of [
    { book: "campus-mathematical-analysis", chapter: "25-fundamental-theorem-of-calculus" },
    { book: "mit-real-analysis", chapter: "20-fundamental-theorem" },
  ]) {
    const mode = areaModeFor(ctx);
    const state: AreaState = mode === "real-analysis" ? DEFAULT_AREA_STATES["real-analysis"] : DEFAULT_AREA_STATES.campus;
    assert.deepEqual(analysisSnapshot("area-rate", ctx, "zh"), areaRateSnapshot(state, "zh"));
  }
  // Defaults inside the components are the same constants referenced by analysisSnapshot.
  assert.equal(DEFAULT_EPSILON_DELTA_STATE.eps, 0.2);
  assert.equal(DEFAULT_EPSILON_DELTA_STATE.delta, 0.3);
  assert.equal(DEFAULT_NEWTON_STATE.presetId, "sqrt7");
  assert.equal(DEFAULT_NEWTON_STATE.x0, 3);
});

test("visual-analysis stays server-only and client scene modules carry no private content or autoplay", () => {
  const serverSource = readFileSync(join(PROJECT, "lib", "visual-analysis.ts"), "utf8");
  assert.ok(!/^\s*["']use client["']/.test(serverSource), "visual-analysis.ts must not be a client module");
  assert.match(serverSource, /export function analysisSnapshot\(\s*scene:\s*string,\s*context:\s*SceneContext,\s*lang:\s*string,?\s*\):\s*SceneSnapshot \| undefined/);
  assert.ok(!serverSource.includes("Knowledge Site") && !serverSource.includes("content/index"));

  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return walk(full);
      return /\.(ts|tsx)$/.test(name) ? [full] : [];
    });
  const clientFiles = [...walk(join(PROJECT, "components")), ...walk(join(PROJECT, "lib"))];
  for (const file of clientFiles) {
    const source = readFileSync(file, "utf8");
    if (/^\s*["']use client["']/.test(source)) {
      assert.ok(!/from\s+["'][^"']*visual-analysis["']/.test(source), `${file} must not import the server-only visual-analysis module`);
    }
  }
  for (const name of ["epsilon-delta", "bisect-bracket", "mean-value", "newton-steps", "area-rate"]) {
    const tsx = readFileSync(join(SCENES_DIR, `${name}.tsx`), "utf8");
    const model = readFileSync(join(SCENES_DIR, `${name}-model.ts`), "utf8");
    for (const [label, source] of [[`${name}.tsx`, tsx], [`${name}-model.ts`, model]] as const) {
      assert.ok(!/from\s+["'][^"']*\/visual-analysis["']/.test(source), `${label} must not import the snapshot module`);
      assert.ok(!/from\s+["'][^"']*(?:content\/|\/content["']|lib\/notes)/.test(source), `${label} must not read chapter content`);
      assert.ok(!source.includes("Knowledge Site"), `${label} must not contain chapter prose`);
      assert.ok(!/\b(?:setInterval|setTimeout|requestAnimationFrame|autoPlay|autoplay)\b/.test(source), `${label} must not autoplay`);
      assert.ok(!/<(?:audio|video)\b/i.test(source), `${label} must not embed media`);
    }
  }
});

/* ===================== 7. rendered markup & narrow-screen guardrails ===================== */

const COMPONENTS: Record<string, ComponentType<SceneComponentProps>> = {
  "epsilon-delta": EpsilonDeltaScene,
  "bisect-bracket": BisectBracketScene,
  "mean-value": MeanValueScene,
  "newton-steps": NewtonStepsScene,
  "area-rate": AreaRateScene,
};

test("all five scenes render inline, bilingual controls and responsive inline SVG (no canvas)", () => {
  const seen = new Set<string>();
  for (const { scene, context, lang } of TARGETS.filter((t) => t.lang === "zh")) {
    const key = `${scene}:${context.book}/${context.chapter}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const snapshot = analysisSnapshot(scene, context, lang);
    const html = renderToStaticMarkup(
      createElement(COMPONENTS[scene], {
        sceneId: scene,
        sceneContext: context,
        snapshot,
        onFirstFrame: () => {},
      }),
    );
    assert.ok(html.includes('data-inline="true"'), `${scene} must render the inline frame`);
    assert.ok(html.includes(`data-interactive-scene="${scene}"`), `${scene} keeps its scene id`);
    assert.ok(html.includes("<svg"), `${scene} must render an inline SVG`);
    assert.ok(/viewBox="0 0 \d+ \d+"/.test(html), `${scene} SVG must carry a responsive viewBox`);
    assert.ok(html.includes('role="img"') && html.includes("aria-label="), `${scene} SVG needs an accessible name`);
    assert.ok(html.includes('data-ui-block="zh"') && html.includes('data-ui-block="en"'), `${scene} controls and titles must be bilingual`);
    assert.ok(html.includes("重置") && html.includes("Reset"), `${scene} needs a reset button`);
    assert.ok(!html.includes("<canvas"), `${scene} must not use a canvas`);
    assert.ok(!html.includes('autoplay'), `${scene} must not autoplay`);
    const ranges = (html.match(/type="range"/g) ?? []).length;
    if (scene === "bisect-bracket") {
      assert.equal(ranges, 0, "bisect-bracket chooses halves with native buttons");
      assert.ok(html.includes("保留左半段") && html.includes("Keep left half"));
    } else if (scene === "area-rate") {
      assert.equal(ranges, context.book === "mit-real-analysis" ? 2 : 1);
    } else if (scene === "mean-value") {
      assert.equal(ranges, context.book === "mit-real-analysis" ? 1 : 2);
    } else {
      assert.equal(ranges, scene === "epsilon-delta" ? 2 : 1);
    }
    // Rendering without a snapshot (e.g. before the page wiring lands) stays graceful.
    const withoutSnapshot = renderToStaticMarkup(
      createElement(COMPONENTS[scene], { sceneId: scene, sceneContext: context }),
    );
    assert.equal(withoutSnapshot.includes(`data-interactive-scene="${scene}"`), true);
  }
  // Context selection inside the component changes the preset copy.
  const meanCampus = renderToStaticMarkup(createElement(MeanValueScene, { sceneId: "mean-value", sceneContext: { book: "campus-mathematical-analysis", chapter: "15-mean-value-theorems-and-lhopital" } }));
  const meanAverage = renderToStaticMarkup(createElement(MeanValueScene, { sceneId: "mean-value", sceneContext: { book: "3b1b-essence-of-calculus", chapter: "09-average-value-and-slope" } }));
  const meanReal = renderToStaticMarkup(createElement(MeanValueScene, { sceneId: "mean-value", sceneContext: { book: "mit-real-analysis", chapter: "17-mean-value-taylor" } }));
  assert.notEqual(meanCampus, meanAverage);
  assert.notEqual(meanAverage, meanReal);
  assert.ok(meanAverage.includes("−cos x") && meanAverage.includes("sin x"));
  assert.ok(meanReal.includes("|x|") && meanReal.includes("not differentiable"));
  const areaCampus = renderToStaticMarkup(createElement(AreaRateScene, { sceneId: "area-rate", sceneContext: { book: "campus-mathematical-analysis", chapter: "25-fundamental-theorem-of-calculus" } }));
  const areaReal = renderToStaticMarkup(createElement(AreaRateScene, { sceneId: "area-rate", sceneContext: { book: "mit-real-analysis", chapter: "20-fundamental-theorem" } }));
  assert.notEqual(areaCampus, areaReal);
  assert.ok(areaReal.includes("F₀(x)"));
});

test("scene CSS module keeps narrow-screen readouts at 16px", () => {
  const css = readFileSync(join(SCENES_DIR, "visual-analysis.module.css"), "utf8");
  assert.match(css, /@media \(max-width: 767px\)\s*\{[\s\S]*?\.note\s*\{[\s\S]*?font-size:\s*1rem/);
  assert.match(css, /@media \(max-width: 767px\)\s*\{[\s\S]*?\.sliderValue\s*\{[\s\S]*?font-size:\s*1rem/);
  assert.match(css, /@media \(max-width: 767px\)\s*\{[\s\S]*?\.chip\s*\{[\s\S]*?font-size:\s*1rem/);
  assert.match(css, /@media \(max-width: 767px\)\s*\{[\s\S]*?\.legend[\s\S]*?font-size:\s*1rem/);
});

/* ===================== 8. chapters: fence + italic caption, protected figures ===================== */

test("the eight analysis chapters embed the fences with an adjacent italic caption and keep existing figures", () => {
  const books = getAllBooks();
  const expectedFigures: Record<string, string[]> = {
    "campus-mathematical-analysis/06-limits-of-functions": [
      "/images/math-ma-lectures/06-epsilon-delta-box.svg",
      "/images/math-ma-lectures/06-sinx-over-x-and-heine.svg",
      "/images/math-ma-lectures/06-one-sided-and-24-types.svg",
    ],
    "campus-mathematical-analysis/08-properties-of-continuous-functions-on-closed-intervals": [
      "/images/math-ma-lectures/08-ivt-and-fixed-point.svg",
      "/images/math-ma-lectures/08-uniform-continuity.svg",
    ],
    "campus-mathematical-analysis/15-mean-value-theorems-and-lhopital": [
      "/images/campus-mathematical-analysis/lecture15-p05-rolle.webp",
      "/images/campus-mathematical-analysis/lecture15-p08-secant-minus-curve.webp",
      "/images/math-ma-lectures/15-cauchy-mvt-geometry.svg",
    ],
    "campus-mathematical-analysis/22-newton-iteration": [
      "/images/campus-mathematical-analysis/22-newton-tangent.webp",
      "/images/math-ma-lectures/22-bisection-and-newton-failures.svg",
    ],
    "campus-mathematical-analysis/25-fundamental-theorem-of-calculus": [
      "/images/campus-mathematical-analysis/lecture25-p02-x2-area.webp",
      "/images/campus-mathematical-analysis/lecture25-p07-newton-leibniz.webp",
      "/images/math-ma-lectures/36-ftc-area-strip-and-symmetry.svg",
    ],
  };
  let fenceCount = 0;
  for (const target of TARGETS) {
    const [bookSlug, chapterSlug] = [target.context.book, target.context.chapter];
    const book = books.find((b) => b.slug === bookSlug);
    assert.ok(book, `missing book ${bookSlug}`);
    const chapter = book!.chapters.find((c) => c.slug === chapterSlug);
    assert.ok(chapter, `missing chapter ${chapterSlug}`);
    const version = chapter!.versions[target.lang];
    assert.ok(version, `missing ${target.lang} version of ${bookSlug}/${chapterSlug}`);
    const body = version!.body;
    const lines = body.split(/\r?\n/);
    const fences = [...studyFences(lines)].filter((f) => f.interactive);
    assert.equal(fences.length, 1, `${bookSlug}/${chapterSlug} ${target.lang} should have exactly one interactive fence`);
    const fence = fences[0];
    assert.equal(fence.spec?.scene, target.scene);
    assert.equal(fence.spec?.fallback, undefined);
    // Fence sits at column 0 and is surrounded by blank lines.
    assert.equal(lines[fence.start], "```interactive");
    assert.ok(fence.start === 0 || lines[fence.start - 1].trim() === "");
    assert.equal(lines[fence.start + 1], `scene: ${target.scene}`);
    assert.equal(lines[fence.start + 2], "```");
    assert.equal(lines[fence.start + 3].trim(), "");
    const caption = lines[fence.start + 4];
    if (target.lang === "en") {
      assert.match(caption, /^\*Figure: .+\*$/, `${bookSlug}/${chapterSlug} en caption`);
      assert.ok(caption.includes("?"), "caption must end with a checkable question");
    } else {
      assert.match(caption, /^\*读图说明：.+\*$/, `${bookSlug}/${chapterSlug} zh caption`);
      assert.ok(caption.includes("？"), "caption must contain a checkable question");
    }
    // The caption paragraph is reachable by the global snapshot key convention.
    const key = instanceKey(target.context, target.lang, target.scene, fence.start + 1);
    assert.ok(key.includes(target.scene));
    for (const figure of expectedFigures[`${bookSlug}/${chapterSlug}`] ?? []) {
      assert.ok(body.includes(figure), `${bookSlug}/${chapterSlug} ${target.lang} lost existing figure ${figure}`);
    }
    fenceCount++;
  }
  // 5 monographs are Chinese-only in scope, 3 reuse chapters are bilingual: 5 + 6 = 11 fences.
  assert.equal(fenceCount, 11);
});
