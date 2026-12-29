import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { studyFences } from "../../lib/study-fences";
import { parseScene } from "../../lib/study-blocks";
import {
  EPSILON_N_ALT_TERMS,
  EPSILON_N_CH04_DEFAULT,
  EPSILON_N_DEFAULT,
  EPSILON_N_LIMIT,
  EPSILON_N_MAX,
  EPSILON_N_MAX_TERMS,
  EPSILON_N_MIN,
  EPSILON_N_PRESETS,
  EPSILON_N_STEP,
  evaluateAlternatingContrast,
  evaluateEpsilonNSnapshot,
  evaluateEx1Terms,
  ex1ProofThresholdN,
  ex1TightSufficientN,
  normalizeEpsilon,
  resolveEpsilonNConfig,
} from "../../components/interactive/scenes/epsilon-n-compare-model";
import {
  SECANT_COINCIDENT_EPS,
  SECANT_PRESETS,
  SECANT_STEP_H,
  beginSecantDrag,
  consumeSecantDragMove,
  evalSecantFn,
  evaluateSecantState,
  evaluateSecantTangent,
  finishSecantDrag,
  getSecantPreset,
  isSecantPointInDomain,
  moveInteractiveSecantBase,
  normalizeInteractiveSecantParams,
  recordSecantDragMove,
  resolveDerivativeSecantConfig,
  secantBaseX0Bounds,
  secantX0Bounds,
  secantZoomView,
  stepSecantH,
  type SecantFnId,
} from "../../components/interactive/scenes/derivative-secant-model";
import {
  DERIVATIVE_MAX_ABS_H,
  DERIVATIVE_MIN_ABS_H,
  DERIVATIVE_PRESETS,
  normalizeSecantParams,
} from "../../components/interactive/scenes/pro-math-models";
import { alternatingSign, ex1Sequence, ex1ThresholdN } from "../../components/interactive/scenes/scene-math";

const PROJECT_DIR = resolve(process.cwd());
const REPO_ROOT = resolve(PROJECT_DIR, "..");
const KNOWLEDGE_SITE = resolve(process.env.KNOWLEDGE_SITE_DIR || join(REPO_ROOT, "Knowledge Site"));
const MA_DIR = join(KNOWLEDGE_SITE, "校内课程", "工科数学分析");
const CH04 = join(MA_DIR, "04 - sequences-and-limits.zh.md");
const CH11 = join(MA_DIR, "11 - derivatives-and-differentiation-rules.zh.md");
const V2_SVG = join(PROJECT_DIR, "public", "images", "math-ma-lectures", "04-epsilon-n-strip-v2.svg");
const OLD_SVG = join(PROJECT_DIR, "public", "images", "math-ma-lectures", "04-epsilon-n-strip.svg");

function close(actual: number, expected: number, tol = 1e-12, label = "") {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`,
  );
}

function epsGrid(): number[] {
  const values: number[] = [];
  for (let eps = EPSILON_N_MIN; eps <= EPSILON_N_MAX + 1e-9; eps += EPSILON_N_STEP) {
    values.push(Number(eps.toFixed(3)));
  }
  return values;
}

function minimalSufficientN(eps: number, limit = 4000): number {
  let lastOutside = 2;
  for (let n = 2; n <= limit; n++) {
    if (!(Math.abs(ex1Sequence(n) - EPSILON_N_LIMIT) < eps)) lastOutside = n;
    else if (n > 200 && Math.abs(ex1Sequence(n) - EPSILON_N_LIMIT) < eps / 2) break;
  }
  return lastOutside;
}

/* ===================== 1. epsilon-n-compare ===================== */

test("epsilon-n: chapter 04 config comes only from explicit sceneContext; other chapters keep legacy defaults", () => {
  const ch04 = resolveEpsilonNConfig({
    book: "campus-mathematical-analysis",
    chapter: "04-sequences-and-limits",
  });
  assert.deepEqual(ch04, { initialEpsilon: 0.05, comparisonCenter: 1, isCampusLecture04: true });
  assert.equal(ch04.initialEpsilon, EPSILON_N_CH04_DEFAULT);
  assert.equal(EPSILON_N_DEFAULT, 0.08);

  for (const ctx of [
    undefined,
    { book: "3b1b-essence-of-calculus", chapter: "07-limits-and-lhopital" },
    { book: "mit-real-analysis", chapter: "04-sequences-convergence" },
    { book: "campus-mathematical-analysis", chapter: "05-completeness-of-real-numbers" },
    { book: "campus-mathematical-analysis" },
  ]) {
    assert.deepEqual(resolveEpsilonNConfig(ctx as never), {
      initialEpsilon: 0.08,
      comparisonCenter: 0,
      isCampusLecture04: false,
    });
  }
});

test("epsilon-n: proof threshold N = max{2, floor(5/(9ε)) + 1} yields 28/12/7 and is sufficient but not minimal", () => {
  assert.equal(ex1ProofThresholdN(0.02), 28);
  assert.equal(ex1ProofThresholdN(0.05), 12);
  assert.equal(ex1ProofThresholdN(0.08), 7);
  assert.equal(ex1TightSufficientN(0.02), 27);
  assert.equal(ex1TightSufficientN(0.05), 11);
  assert.equal(ex1TightSufficientN(0.08), 6);
  for (const eps of [0.02, 0.05, 0.08]) {
    assert.equal(ex1ProofThresholdN(eps), ex1ThresholdN(eps));
  }

  // 11 and 12 are both sufficient for ε = 0.05; neither is the smallest sufficient N (which is 7).
  for (let n = 13; n <= 400; n++) {
    assert.ok(Math.abs(ex1Sequence(n) - EPSILON_N_LIMIT) < 0.05, `n=${n}`);
    assert.ok(Math.abs(ex1Sequence(n) - 1 / 3) < 0.05, `n=${n}`);
  }
  for (let n = 12; n <= 400; n++) {
    assert.ok(Math.abs(ex1Sequence(n) - EPSILON_N_LIMIT) < 0.05, `tight N=11 at n=${n}`);
  }
  const minimal = minimalSufficientN(0.05);
  assert.equal(minimal, 7, "smallest sufficient N for ε=0.05");
  assert.ok(minimal < ex1TightSufficientN(0.05));
  assert.ok(ex1TightSufficientN(0.05) < ex1ProofThresholdN(0.05));

  for (const eps of epsGrid()) {
    const proof = ex1ProofThresholdN(eps);
    const tight = ex1TightSufficientN(eps);
    assert.ok(Number.isInteger(proof) && proof >= 2, `integer N for ε=${eps}`);
    assert.ok(tight <= proof);
    for (let n = proof + 1; n <= proof + 120; n++) {
      assert.ok(
        Math.abs(ex1Sequence(n) - EPSILON_N_LIMIT) < eps,
        `proof threshold insufficient: eps=${eps} n=${n}`,
      );
    }
    for (let n = tight + 1; n <= tight + 120; n++) {
      assert.ok(
        Math.abs(ex1Sequence(n) - EPSILON_N_LIMIT) < eps,
        `tight threshold insufficient: eps=${eps} n=${n}`,
      );
    }
    const smallest = minimalSufficientN(eps);
    assert.ok(smallest <= tight, `minimal ${smallest} > tight ${tight} at eps=${eps}`);
    // Every slider ε is strictly below a proof-boundary value, and the gate never exceeds 30 terms.
    assert.ok(proof <= EPSILON_N_MAX_TERMS, `gate ${proof} beyond 30 terms for eps=${eps}`);
  }
});

test("epsilon-n: integer-magnitude boundary ratios do not under-floor from floating error", () => {
  for (const [eps, proof, tight] of [
    [5 / 9, 2, 2],
    [5 / 18, 3, 2],
    [1 / 9, 6, 5],
    [5 / (9 * 12), 13, 12],
    [5 / (9 * 28), 29, 28],
  ] as const) {
    assert.equal(ex1ProofThresholdN(eps), proof, `proof at ${eps}`);
    assert.equal(ex1TightSufficientN(eps), tight, `tight at ${eps}`);
    assert.equal(ex1ThresholdN(eps), proof, `scene-math threshold at ${eps}`);
  }
});

test("epsilon-n: strict band inequality and point-by-point term classification at ε = 0.05", () => {
  const snap = evaluateEpsilonNSnapshot(0.05, 1);
  assert.equal(snap.eps, 0.05);
  assert.equal(snap.thresholdN, 12);
  assert.equal(snap.tightSufficientN, 11);
  assert.equal(snap.lowerBound, 1 / 3 - 0.05);
  assert.equal(snap.upperBound, 1 / 3 + 0.05);
  assert.equal(snap.maxDisplayedN, 30);
  assert.equal(snap.ex1Terms.length, 29);
  assert.equal(snap.ex1Terms[0].n, 2);
  assert.equal(snap.ex1Terms.at(-1)?.n, 30);
  for (const term of snap.ex1Terms) {
    assert.equal(term.value, ex1Sequence(term.n));
    assert.equal(term.error, Math.abs(term.value - 1 / 3));
    assert.equal(term.inside, term.error < 0.05);
    assert.equal(term.afterThreshold, term.n > 12);
    if (term.afterThreshold) assert.equal(term.inside, true, `n=${term.n} after N must be inside`);
  }
  assert.equal(snap.displayedAfterThresholdCount, 18);
  assert.equal(snap.displayedAfterThresholdAllInside, true);
  // n = 2 equals 1/3; n = 3..7 lie below the band; n = 8..12 are already inside before N = 12.
  assert.equal(snap.ex1Terms.find((t) => t.n === 2)?.error, 0);
  assert.deepEqual(
    snap.ex1Terms.filter((t) => t.n <= 7 && !t.inside).map((t) => t.n),
    [3, 4, 5, 6, 7],
  );
  assert.deepEqual(
    snap.ex1Terms.filter((t) => t.n >= 8 && t.n <= 12 && t.inside).map((t) => t.n),
    [8, 9, 10, 11, 12],
  );

  // Strict `< ε`: at ε exactly equal to |x₈ − 1/3| the term is outside; above it is inside.
  const err8 = Math.abs(ex1Sequence(8) - EPSILON_N_LIMIT);
  assert.equal(evaluateEx1Terms(err8).find((t) => t.n === 8)?.inside, false);
  assert.equal(evaluateEx1Terms(err8 + 1e-12).find((t) => t.n === 8)?.inside, true);
});

test("epsilon-n: right panel tests candidate +1 — even terms inside, odd terms outside, both subsequences diverge", () => {
  for (const eps of epsGrid()) {
    const plus = evaluateAlternatingContrast(eps, 1);
    assert.equal(plus.center, 1);
    assert.equal(plus.lower, 1 - eps);
    assert.equal(plus.upper, 1 + eps);
    assert.equal(plus.terms.length, EPSILON_N_ALT_TERMS);
    assert.equal(plus.insideCount, 7);
    assert.equal(plus.outsideCount, 7);
    assert.equal(plus.evenSubsequenceValue, 1);
    assert.equal(plus.oddSubsequenceValue, -1);
    for (const term of plus.terms) {
      assert.equal(term.value, alternatingSign(term.n));
      assert.equal(term.parity, term.n % 2 === 0 ? "even" : "odd");
      assert.equal(term.distance, Math.abs(term.value - 1));
      assert.equal(term.inside, term.n % 2 === 0, `ε=${eps} n=${term.n}`);
    }
    // Every threshold still has odd terms outside, so ruling out +1 alone cannot prove divergence;
    // the odd/even subsequences are constantly −1 and +1, so no candidate limit can survive.
    assert.ok(plus.terms.some((t) => !t.inside && t.parity === "odd"));

    // Legacy chapters keep centre 0 (no selectable ε ≥ 0.02 puts ±1 inside the 0-band).
    const zero = evaluateAlternatingContrast(eps, 0);
    assert.equal(zero.center, 0);
    assert.equal(zero.insideCount, 0);
    assert.equal(zero.outsideCount, 14);
  }
  // Strict `< ε`: at ε = 2 the odd terms sit exactly on the band boundary (distance 2) and stay out;
  // just above 2 both subsequences are inside. The UI never reaches either value.
  assert.equal(evaluateAlternatingContrast(2, 1).insideCount, 7);
  assert.equal(evaluateAlternatingContrast(2.01, 1).insideCount, 14);
  assert.equal(evaluateAlternatingContrast(0.32, 1).insideCount, 7);
});

test("epsilon-n: ε normalization clamps and quantizes slider input", () => {
  assert.equal(normalizeEpsilon(0.01), EPSILON_N_MIN);
  assert.equal(normalizeEpsilon(0.9), EPSILON_N_MAX);
  assert.equal(normalizeEpsilon(0.0500001), 0.05);
  assert.equal(normalizeEpsilon(Number.NaN, 0.05), 0.05);
  assert.deepEqual([...EPSILON_N_PRESETS], [0.02, 0.05, 0.08]);
  for (const preset of [...EPSILON_N_PRESETS, EPSILON_N_STEP * 9]) {
    assert.equal(normalizeEpsilon(preset), preset);
  }
  const snap = evaluateEpsilonNSnapshot(9, 0);
  assert.equal(snap.eps, EPSILON_N_MAX);
  assert.equal(snap.thresholdN, 2);
  assert.equal(snap.contrast.center, 0);
});

test("epsilon-n: static fallback v2 matches the chapter and interactive first-frame contract", () => {
  assert.ok(existsSync(V2_SVG), "new v2 fallback must exist");
  assert.ok(existsSync(OLD_SVG), "old fallback stays in place until the rollback window ends");
  const svg = readFileSync(V2_SVG, "utf8");
  for (const expected of [
    "<title>",
    "<desc>",
    "N = 12",
    "取 11 也足够",
    "门限不唯一",
    "充分门限（非最小）",
    "开带 (1−ε, 1+ε)",
    "候选极限 +1",
    "偶项",
    "奇项",
    "−1、+1",
    "排除一切候选极限",
    "前 30 项",
    "0.05",
  ]) {
    assert.ok(svg.includes(expected), `v2 SVG missing: ${expected}`);
  }
  assert.equal(/N\s*=\s*11/.test(svg), false, "v2 SVG must not label N = 11 as the threshold");

  // The new SVG must pass the D-02 new-spec gate (≥18px labels, horizontal fractions, no collisions).
  let ran = false;
  for (const python of ["python", "python3"]) {
    try {
      execFileSync(
        python,
        [
          "-X",
          "utf8",
          join(PROJECT_DIR, "scripts", "check-svg-math-layout.py"),
          "--new-spec",
          "--files",
          V2_SVG,
        ],
        { cwd: PROJECT_DIR, stdio: "pipe" },
      );
      ran = true;
      break;
    } catch (error) {
      const failure = error as { code?: string; status?: number };
      if (failure.code === "ENOENT") continue;
      assert.fail(
        `check-svg-math-layout.py --new-spec failed for v2 SVG: ${String((error as { stderr?: Buffer }).stderr ?? error)}`,
      );
    }
  }
  if (!ran) console.warn("python not available; skipped check-svg-math-layout.py --new-spec");
});

/* ===================== 2. derivative-secant ===================== */

test("secant: chapter 11 config from sceneContext; other chapters keep legacy defaults", () => {
  const ch11 = resolveDerivativeSecantConfig({
    book: "campus-mathematical-analysis",
    chapter: "11-derivatives-and-differentiation-rules",
  });
  assert.deepEqual(ch11, {
    initialFnId: "x2",
    initialX0: 1.0,
    initialH: 0.7,
    hMin: -0.9,
    hMax: 0.9,
    isCampusLecture11: true,
  });
  for (const ctx of [
    undefined,
    { book: "3b1b-essence-of-calculus", chapter: "02-paradox-of-the-derivative" },
    { book: "mit-real-analysis", chapter: "16-derivatives-rules" },
    { book: "campus-mathematical-analysis", chapter: "12-derivatives-and-differentials" },
  ]) {
    assert.deepEqual(resolveDerivativeSecantConfig(ctx as never), {
      initialFnId: "x2",
      initialX0: 1.0,
      initialH: 0.8,
      hMin: -2,
      hMax: 2,
      isCampusLecture11: false,
    });
  }
  // Legacy presets are untouched and the new presets extend them without altering defaults.
  assert.deepEqual(
    DERIVATIVE_PRESETS.map((p) => p.id),
    ["x2", "cubic", "sin", "exp"],
  );
  assert.deepEqual(
    SECANT_PRESETS.map((p) => p.id),
    ["x2", "cubic", "sin", "exp", "abs", "sqrt"],
  );
  assert.equal(getSecantPreset("x2").defaultX0, 1);
  assert.equal(getSecantPreset("x2").defaultH, 0.8);
  assert.equal(getSecantPreset("missing" as SecantFnId).id, "x2");
});

test("secant: quadratic reference — (1+h)² − 1 over h = 2 + h on both sides; h = 0 is coincident and divides nothing", () => {
  const initial = evaluateSecantState("x2", 1, 0.7);
  assert.equal(initial.x1, 1.7);
  close(initial.y0!, 1);
  close(initial.y1!, 2.89);
  close(initial.deltaY!, 1.89);
  close(initial.secantSlope!, 2.7);
  assert.equal(initial.secantStatus, "defined");
  close(initial.secantError!, 0.7);
  assert.equal(initial.tangent.status, "differentiable");
  close(initial.tangent.exactDerivative!, 2);

  close(evaluateSecantState("x2", 1, -0.1).secantSlope!, 1.9);
  close(evaluateSecantState("x2", 1, 0.1).secantSlope!, 2.1);
  for (let cents = -90; cents <= 90; cents++) {
    const h = cents / 100;
    const ev = evaluateSecantState("x2", 1, h);
    if (cents === 0) {
      assert.equal(ev.secantStatus, "coincident");
      assert.equal(ev.secantSlope, null);
      continue;
    }
    assert.equal(ev.secantStatus, "defined");
    close(ev.secantSlope!, 2 + h, 1e-12, `h=${h}`);
    close(ev.secantError!, Math.abs(h), 1e-12, `h=${h}`);
    assert.ok(Number.isFinite(ev.secantSlope!));
  }

  for (const h of [0, 1e-12, -1e-12, 1e-10, SECANT_COINCIDENT_EPS * 0.5]) {
    const ev = evaluateSecantState("x2", 1, h);
    assert.equal(ev.secantStatus, "coincident", `h=${h}`);
    assert.equal(ev.secantSlope, null, `no division for h=${h}`);
    assert.equal(ev.secantError, null);
    assert.equal(ev.deltaY, 0);
    assert.equal(ev.x1, 1);
    assert.equal(ev.y1, ev.y0);
    close(ev.y0!, 1);
    close(ev.tangent.exactDerivative!, 2);
  }
  close(evaluateSecantState("x2", 1, 0.01).secantSlope!, 2.01);
  close(evaluateSecantState("x2", 1, -0.01).secantSlope!, 1.99);
});

test("secant: 0.01 stepping enters h = 0 exactly without floating drift", () => {
  assert.deepEqual(stepSecantH("x2", 1, 0.01, -SECANT_STEP_H), { x0: 1, h: 0, coincident: true });
  assert.deepEqual(stepSecantH("x2", 1, -0.01, SECANT_STEP_H), { x0: 1, h: 0, coincident: true });
  assert.deepEqual(stepSecantH("x2", 1, 0, SECANT_STEP_H), { x0: 1, h: 0.01, coincident: false });
  assert.deepEqual(stepSecantH("x2", 1, 0, -SECANT_STEP_H), { x0: 1, h: -0.01, coincident: false });
  let state = normalizeInteractiveSecantParams("x2", 1, 0.7, { hMin: -0.9, hMax: 0.9 });
  for (let i = 0; i < 70; i++) {
    state = stepSecantH("x2", state.x0, state.h, -SECANT_STEP_H, { hMin: -0.9, hMax: 0.9 });
  }
  assert.equal(state.h, 0);
  assert.equal(state.coincident, true);
  state = stepSecantH("x2", state.x0, state.h, SECANT_STEP_H, { hMin: -0.9, hMax: 0.9 });
  assert.equal(state.h, 0.01);
  assert.equal(state.coincident, false);
  let neg = normalizeInteractiveSecantParams("x2", 1, -0.3, { hMin: -0.9, hMax: 0.9 });
  for (let i = 0; i < 30; i++) {
    neg = stepSecantH("x2", neg.x0, neg.h, SECANT_STEP_H, { hMin: -0.9, hMax: 0.9 });
  }
  assert.equal(neg.h, 0);
  assert.equal(neg.coincident, true);
  // Shift-step (×10) still lands on the 0.01 grid.
  const big = stepSecantH("x2", 1, 0.7, -SECANT_STEP_H * 10, { hMin: -0.9, hMax: 0.9 });
  assert.equal(big.h, 0.6);
});

test("secant: interactive normalization clamps to plot, domain and chapter h-bounds without calling legacy min-|h|", () => {
  // Legacy helper still forbids h = 0 for existing callers.
  const legacy = normalizeSecantParams("x2", 1, 0);
  assert.ok(Math.abs(legacy.h) >= DERIVATIVE_MIN_ABS_H - 1e-12);
  // New helper explicitly supports h = 0 and clamps chapter-11 h to [−0.9, 0.9].
  const opts = { hMin: -0.9, hMax: 0.9 };
  assert.deepEqual(normalizeInteractiveSecantParams("x2", 1, 0, opts), { x0: 1, h: 0, coincident: true });
  assert.equal(normalizeInteractiveSecantParams("x2", 1, 5, opts).h, 0.9);
  assert.equal(normalizeInteractiveSecantParams("x2", 1, -5, opts).h, -0.9);
  assert.equal(normalizeInteractiveSecantParams("x2", 9, 0.7, opts).x0, secantX0Bounds("x2").max);
  assert.equal(normalizeInteractiveSecantParams("x2", -9, 0.7, opts).x0, secantX0Bounds("x2").min);
  const atMax = normalizeInteractiveSecantParams("x2", 0, 5, {});
  assert.equal(atMax.h, DERIVATIVE_MAX_ABS_H);
  assert.ok(atMax.x0 + atMax.h <= secantX0Bounds("x2").max + 1e-9);
  const nearRight = normalizeInteractiveSecantParams("x2", 1, 1.9, {});
  close(nearRight.x0 + nearRight.h, secantX0Bounds("x2").max, 1e-9);

  for (const preset of SECANT_PRESETS) {
    const bounds = secantX0Bounds(preset.id);
    assert.ok(bounds.min <= bounds.max);
    for (const x0 of [bounds.min - 1, bounds.min, 0, 0.5, 1, bounds.max, bounds.max + 1]) {
      for (const h of [-5, -0.9, -0.01, 0, 0.01, 0.7, 0.9, 5]) {
        const res = normalizeInteractiveSecantParams(preset.id, x0, h, opts);
        assert.ok(res.x0 >= bounds.min - 1e-9 && res.x0 <= bounds.max + 1e-9, `${preset.id} x0 ${res.x0}`);
        assert.ok(Math.abs(res.h) <= 0.9 + 1e-9, `${preset.id} h ${res.h}`);
        assert.ok(Math.abs(res.h * 100 - Math.round(res.h * 100)) < 1e-9, `${preset.id} h grid ${res.h}`);
        assert.equal(res.coincident, res.h === 0);
        assert.ok(res.x0 + res.h >= bounds.min - 1e-6, `${preset.id} x1 low ${res.x0 + res.h}`);
        assert.ok(res.x0 + res.h <= bounds.max + 1e-6, `${preset.id} x1 high ${res.x0 + res.h}`);
        const ev = evaluateSecantState(preset.id, res.x0, res.h);
        assert.equal(ev.secantStatus, res.coincident ? "coincident" : "defined", `${preset.id} status`);
        if (res.coincident) assert.equal(ev.secantSlope, null);
        else assert.ok(Number.isFinite(ev.secantSlope!), `${preset.id} finite slope`);
      }
    }
  }
});

test("secant: domain boundaries, corners and out-of-domain states never divide or fabricate tangents", () => {
  // |x| at the corner x₀ = 0: left derivative −1, right derivative +1.
  const corner = evaluateSecantTangent("abs", 0);
  assert.equal(corner.status, "corner");
  assert.equal(corner.exactDerivative, null);
  assert.equal(corner.leftDerivative, -1);
  assert.equal(corner.rightDerivative, 1);
  close(evaluateSecantState("abs", 0, -0.2).secantSlope!, -1);
  close(evaluateSecantState("abs", 0, 0.2).secantSlope!, 1);
  assert.equal(evaluateSecantState("abs", 0, -0.2).secantError, null);
  const absCoincident = evaluateSecantState("abs", 0, 0);
  assert.equal(absCoincident.secantStatus, "coincident");
  assert.equal(absCoincident.secantSlope, null);
  assert.equal(absCoincident.tangent.status, "corner");
  // Crossing the corner away from x₀ = 0: y0 = y1 = 0.3, slope 0, exact derivative +1 at 0.3.
  const crossing = evaluateSecantState("abs", 0.3, -0.6);
  assert.equal(crossing.secantStatus, "defined");
  close(crossing.secantSlope!, 0);
  close(crossing.secantError!, 1);
  close(evaluateSecantTangent("abs", -1.2).exactDerivative!, -1);
  close(evaluateSecantState("abs", -1.2, 0.2).secantSlope!, -1);

  // √x: domain [0, +∞); at x₀ = 0 only right approach exists and slope 1/√h → +∞.
  const boundary = evaluateSecantTangent("sqrt", 0);
  assert.equal(boundary.status, "boundary-vertical");
  assert.equal(boundary.exactDerivative, null);
  assert.equal(boundary.leftDerivative, null);
  assert.equal(boundary.rightDerivative, Infinity);
  assert.equal(isSecantPointInDomain("sqrt", 0), true);
  assert.equal(isSecantPointInDomain("sqrt", -1e-6), false);
  assert.ok(Number.isNaN(evalSecantFn("sqrt", -1)));
  const right = evaluateSecantState("sqrt", 0, 0.01);
  assert.equal(right.secantStatus, "defined");
  close(right.secantSlope!, 10);
  assert.equal(right.secantError, null);
  assert.equal(right.tangent.status, "boundary-vertical");
  const boundaryCoincident = evaluateSecantState("sqrt", 0, 0);
  assert.equal(boundaryCoincident.secantStatus, "coincident");
  assert.equal(boundaryCoincident.secantSlope, null);
  assert.equal(boundaryCoincident.tangent.status, "boundary-vertical");
  close(evaluateSecantTangent("sqrt", 0.25).exactDerivative!, 1);
  const sqrtLeft = evaluateSecantState("sqrt", 0.5, -0.25);
  close(sqrtLeft.secantSlope!, (Math.sqrt(0.25) - Math.sqrt(0.5)) / -0.25);
  close(sqrtLeft.secantError!, Math.abs(sqrtLeft.secantSlope! - 1 / (2 * Math.sqrt(0.5))));

  // Out-of-domain points: secant is undefined, division is skipped, and no NaN leaks out.
  for (const po of [-0.1, -2]) {
    const ev = evaluateSecantState("sqrt", po, 0.2);
    assert.equal(ev.secantStatus, "out-of-domain");
    assert.equal(ev.secantSlope, null);
    assert.equal(ev.y0, null);
    assert.equal(ev.tangent.status, "out-of-domain");
    assert.equal(ev.tangent.exactDerivative, null);
  }
  const evX1Out = evaluateSecantState("sqrt", 0.5, -1);
  assert.equal(evX1Out.secantStatus, "out-of-domain");
  assert.equal(evX1Out.secantSlope, null);
  assert.equal(evX1Out.y1, null);

  // Other legacy functions stay differentiable with exact derivatives.
  close(evaluateSecantTangent("cubic", 1).exactDerivative!, 2);
  close(evaluateSecantTangent("sin", 0).exactDerivative!, 1);
  close(evaluateSecantTangent("exp", 0).exactDerivative!, 0.6);
});

test("secant: drag state machine queues latest input, commits once, restores on cancel and ignores foreign pointers", () => {
  const opts = { hMin: -0.9, hMax: 0.9 };
  // Drag Q from x = 1.7 with grab offset 0.05 to pointer world 1.40 → h = 0.35.
  const s = beginSecantDrag(11, "p1", 1, 0.7, 1.75);
  close(s.grabOffsetWorldX, 0.05);
  assert.equal(recordSecantDragMove(s, 99, 1.2), false);
  assert.equal(s.dirty, false);
  assert.equal(recordSecantDragMove(s, 11, 1.3), true);
  assert.equal(recordSecantDragMove(s, 11, 1.4), true);
  const applied = consumeSecantDragMove(s, "x2", 1, 0.7, opts);
  assert.deepEqual(applied, { x0: 1, h: 0.35, coincident: false });
  assert.equal(consumeSecantDragMove(s, "x2", 1, 0.35, opts), null, "consumed once per dirty move");
  const committed = finishSecantDrag(s, 11, true, "x2", 1, 0.35, 1.3, opts);
  assert.deepEqual(committed, { handled: true, committed: true, x0: 1, h: 0.25, coincident: false });
  assert.equal(finishSecantDrag(null, 11, true, "x2", 1, 0.3).handled, false);
  assert.equal(finishSecantDrag(s, 12, true, "x2", 1, 0.3).handled, false);

  // Cancel (Esc / pointercancel / lost capture / blur) restores the exact pre-press values.
  const c = beginSecantDrag(7, "p1", 1, 0.7, 1.7);
  recordSecantDragMove(c, 7, 1.4);
  consumeSecantDragMove(c, "x2", 1, 0.7, opts);
  const cancelled = finishSecantDrag(c, 7, false, "x2", 1, 0.4, 1.2, opts);
  assert.deepEqual(cancelled, { handled: true, committed: false, x0: 1, h: 0.7, coincident: false });

  // Coincidence and clamping while dragging.
  const z = beginSecantDrag(1, "p1", 1, 0.7, 1.7);
  recordSecantDragMove(z, 1, 1.0);
  assert.deepEqual(consumeSecantDragMove(z, "x2", 1, 0.7, opts), { x0: 1, h: 0, coincident: true });
  const far = beginSecantDrag(2, "p1", 1, 0.7, 1.7);
  recordSecantDragMove(far, 2, 4);
  assert.deepEqual(consumeSecantDragMove(far, "x2", 1, 0.7, opts), { x0: 1, h: 0.9, coincident: false });

  // Drag P keeps h fixed (Q moves rigidly with P) and stops at the feasible plot edge.
  const p = beginSecantDrag(3, "p0", 1, 0.7, 1.0);
  recordSecantDragMove(p, 3, 1.3);
  assert.deepEqual(consumeSecantDragMove(p, "x2", 1, 0.7, opts), { x0: 1.3, h: 0.7, coincident: false });
  recordSecantDragMove(p, 3, 2.5);
  const pMax = consumeSecantDragMove(p, "x2", 1.3, 0.7, opts)!;
  assert.equal(pMax.h, 0.7);
  close(pMax.x0 + pMax.h, secantX0Bounds("x2").max, 1e-9);
  close(pMax.x0, secantX0Bounds("x2").max - 0.7, 1e-9);
  recordSecantDragMove(p, 3, -5);
  const pMin = consumeSecantDragMove(p, "x2", 1.3, 0.7, opts)!;
  assert.equal(pMin.h, 0.7);
  assert.equal(pMin.x0, secantX0Bounds("x2").min);
  // Fixing x₀ while forcing h = 0 still collapses to coincident (direct h input).
  assert.deepEqual(normalizeInteractiveSecantParams("sqrt", 0, -0.5, opts), { x0: 0, h: 0, coincident: true });
  // Moving P instead keeps h and stops P where Q would hit the domain boundary.
  assert.deepEqual(moveInteractiveSecantBase("sqrt", 0, -0.5, opts), { x0: 0.5, h: -0.5, coincident: false });
  assert.deepEqual(moveInteractiveSecantBase("sqrt", 9, 0.5, opts), { x0: 2.64, h: 0.5, coincident: false });
});

test("secant: base-point bounds keep Q inside the plot for any fixed h", () => {
  const opts = { hMin: -0.9, hMax: 0.9 };
  const x2 = secantX0Bounds("x2");
  const r2 = (v: number) => Math.round(v * 100) / 100;
  assert.deepEqual(secantBaseX0Bounds("x2", 0.7, opts), { min: x2.min, max: r2(x2.max - 0.7) });
  assert.deepEqual(secantBaseX0Bounds("x2", -0.7, opts), { min: r2(x2.min + 0.7), max: x2.max });
  assert.deepEqual(secantBaseX0Bounds("x2", 0, opts), { min: x2.min, max: x2.max });
  const sqrt = secantX0Bounds("sqrt");
  assert.deepEqual(secantBaseX0Bounds("sqrt", -0.5, opts), { min: 0.5, max: sqrt.max });
  assert.deepEqual(secantBaseX0Bounds("sqrt", 0.5, opts), { min: 0, max: r2(sqrt.max - 0.5) });
  // Moving P is clamped without changing h; h itself is clamped to the chapter range first.
  assert.deepEqual(moveInteractiveSecantBase("x2", 99, 0.7, opts), { x0: r2(x2.max - 0.7), h: 0.7, coincident: false });
  assert.deepEqual(moveInteractiveSecantBase("x2", -99, 5, opts), { x0: x2.min, h: 0.9, coincident: false });
  assert.deepEqual(moveInteractiveSecantBase("x2", 99, 5, opts), { x0: r2(x2.max - 0.9), h: 0.9, coincident: false });
  assert.deepEqual(moveInteractiveSecantBase("x2", 0.5, 0, opts), { x0: 0.5, h: 0, coincident: true });
  for (const preset of SECANT_PRESETS) {
    for (const h of [-0.9, -0.5, -0.01, 0, 0.01, 0.6, 0.9]) {
      const { min, max } = secantBaseX0Bounds(preset.id, h, opts);
      assert.ok(min <= max, `${preset.id} h=${h}`);
      for (const raw of [min - 3, min, (min + max) / 2, max, max + 3]) {
        const res = moveInteractiveSecantBase(preset.id, raw, h, opts);
        assert.ok(res.x0 >= min - 1e-9 && res.x0 <= max + 1e-9, `${preset.id} h=${h} x0=${res.x0}`);
        assert.equal(res.h, h);
        assert.ok(res.x0 + res.h >= secantX0Bounds(preset.id).min - 1e-6);
        assert.ok(res.x0 + res.h <= secantX0Bounds(preset.id).max + 1e-6);
        if (!(preset.id === "sqrt" && res.x0 + res.h < -1e-9)) {
          assert.equal(isSecantPointInDomain(preset.id, res.x0), true);
          assert.equal(isSecantPointInDomain(preset.id, res.x0 + res.h), true);
        }
      }
    }
  }
});

test("secant: zoom view centres on the base point and falls back to preset bounds", () => {
  assert.deepEqual(secantZoomView("x2", 1, 1), { xMin: -2.2, xMax: 2.2, yMin: -1, yMax: 5 });
  const z4 = secantZoomView("x2", 1, 4);
  close(z4.xMin, 1 - 0.55);
  close(z4.xMax, 1 + 0.55);
  close(z4.yMin, 1 - 0.75);
  close(z4.yMax, 1 + 0.75);
  const z12 = secantZoomView("x2", 1, 12);
  close(z12.xMin, 1 - 4.4 / 24);
  close(z12.yMin, 1 - 6 / 24);
  const fallback = secantZoomView("sqrt", 1, 0);
  assert.deepEqual(fallback, { xMin: -0.4, xMax: 3.2, yMin: -0.3, yMax: 2.1 });
});

/* ===================== 3. Chapter integration ===================== */

test("chapter 04 merges the duplicate ε–N figure, fixes the supplement formula and keeps the proof intact", () => {
  const raw = readFileSync(CH04, "utf8");
  const lines = raw.split(/\r?\n/);
  const fences = [...studyFences(lines)].filter((f) => f.interactive);
  const epsFences = fences.filter((f) => f.spec?.scene === "epsilon-n-compare");
  assert.equal(epsFences.length, 1);
  assert.deepEqual(epsFences[0].spec, {
    scene: "epsilon-n-compare",
    fallback: "/images/math-ma-lectures/04-epsilon-n-strip-v2.svg",
  });

  // No leftover standalone image/fence referencing the old path → the figure appears once.
  assert.equal(raw.includes("/images/math-ma-lectures/04-epsilon-n-strip.svg"), false);
  assert.equal(/!\[[^\]]*\]\(\/images\/math-ma-lectures\/04-epsilon-n/.test(raw), false);

  // Supplement formula uses proper floor brackets and says N = 11 also suffices, neither minimal.
  assert.equal(raw.includes("\\dfrac{\\lfloor5}{(9\\varepsilon)\\rfloor}"), false);
  assert.ok(raw.includes("\\left\\lfloor\\dfrac{5}{9\\varepsilon}\\right\\rfloor"));
  assert.ok(raw.includes("取 $11$ 也足够，门限不唯一"));
  assert.ok(raw.includes("不是最小门限"));

  // Original proof line is preserved verbatim.
  assert.ok(
    raw.includes(
      "取 $N=\\max\\left\\{2,\\left[\\frac{5}{9\\varepsilon}\\right]+1\\right\\}$，则 $n>N$ 时 $\\frac{5}{9n}<\\varepsilon$",
    ),
  );

  // Reading note stays outside any fold, immediately after the fence, and matches the model口径.
  const fenceEnd = epsFences[0].end;
  const note = lines.slice(fenceEnd, fenceEnd + 4).join("\n").trim();
  assert.match(note, /^\*读图说明：/);
  for (const token of [
    "\\varepsilon=0.05",
    "N=12",
    "取 $11$ 也足够",
    "前 30 项",
    "候选极限 $+1$",
    "(1-\\varepsilon,1+\\varepsilon)",
    "偶项",
    "奇项",
    "奇、偶子列",
    "排除一切候选极限",
    "直接跳变",
  ]) {
    assert.ok(note.includes(token), `ch04 reading note missing: ${token}`);
  }
});

test("chapter 11 adds the derivative-secant interactive with an always-visible reading guide and preserves 例 3", () => {
  const raw = readFileSync(CH11, "utf8");
  const lines = raw.split(/\r?\n/);
  const fences = [...studyFences(lines)].filter((f) => f.interactive);
  const secFences = fences.filter((f) => f.spec?.scene === "derivative-secant");
  assert.equal(secFences.length, 1);
  assert.deepEqual(secFences[0].spec, { scene: "derivative-secant", fallback: undefined });
  assert.ok(parseScene(lines.slice(secFences[0].start + 1, secFences[0].end - 1).join("\n")));

  const fenceAt = raw.indexOf("scene: derivative-secant");
  const sectionAt = raw.indexOf("## 导数的几何意义");
  const exampleAt = raw.indexOf("**例 3**");
  assert.ok(sectionAt >= 0 && exampleAt > sectionAt);
  assert.ok(fenceAt > sectionAt && fenceAt < exampleAt, "fence sits inside 导数的几何意义 before 例 3");

  const note = lines.slice(secFences[0].end, secFences[0].end + 4).join("\n").trim();
  assert.match(note, /^\*读图说明：/);
  for (const token of [
    "P(1,1)",
    "Q(1+h,(1+h)^2)",
    "2+h",
    "1.9",
    "2.1",
    "切线斜率 $2$",
    "分母为零",
    "割线未定义",
    "排除重合点",
    "方向键",
    "取消并恢复原值",
    "|x|",
    "\\sqrt{x}",
  ]) {
    assert.ok(note.includes(token), `ch11 reading note missing: ${token}`);
  }
  // 例 3 statement, solution endpoint and original optical figure remain untouched.
  assert.ok(raw.includes("设抛物线 $y^2=2px\\ (p>0)$"));
  assert.ok(raw.includes("|TF|=\\frac p2+x_0"));
  assert.ok(raw.includes("/images/math-ma-lectures/11-secant-to-tangent-and-parabola.svg"));
});

test("other chapters keep their original scene fences and legacy defaults untouched", () => {
  const epsOthers = [
    "专业课程/数学/3B1B Essence of Calculus/07 - limits-and-lhopital.zh.md",
    "专业课程/数学/3B1B Essence of Calculus/07 - limits-and-lhopital.en.md",
    "专业课程/数学/MIT Real Analysis/04 - sequences-convergence.zh.md",
    "专业课程/数学/MIT Real Analysis/04 - sequences-convergence.en.md",
  ];
  for (const rel of epsOthers) {
    const raw = readFileSync(join(KNOWLEDGE_SITE, rel), "utf8");
    const specs = [...studyFences(raw.split(/\r?\n/))].filter((f) => f.interactive).map((f) => f.spec);
    assert.ok(
      specs.some((s) => s?.scene === "epsilon-n-compare" && s.fallback === undefined),
      `${rel} must keep a bare epsilon-n-compare fence`,
    );
    assert.equal(raw.includes("04-epsilon-n-strip-v2.svg"), false);
  }
  const secOthers = [
    "专业课程/数学/3B1B Essence of Calculus/02 - paradox-of-the-derivative.zh.md",
    "专业课程/数学/3B1B Essence of Calculus/02 - paradox-of-the-derivative.en.md",
    "专业课程/数学/MIT Real Analysis/16 - derivatives-rules.zh.md",
    "专业课程/数学/MIT Real Analysis/16 - derivatives-rules.en.md",
  ];
  for (const rel of secOthers) {
    const raw = readFileSync(join(KNOWLEDGE_SITE, rel), "utf8");
    const specs = [...studyFences(raw.split(/\r?\n/))].filter((f) => f.interactive).map((f) => f.spec);
    assert.ok(
      specs.some((s) => s?.scene === "derivative-secant" && s.fallback === undefined),
      `${rel} must keep a bare derivative-secant fence`,
    );
  }
});
