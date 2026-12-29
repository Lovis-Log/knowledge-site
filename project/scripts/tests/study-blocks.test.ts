import { studyFences } from "../../lib/study-fences";
﻿import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { parseScene, readPrereqs, studyBlockProfile, supportsStudyBlocks, validatePrereqs } from "../../lib/study-blocks";

test("prerequisites reject broken links and cycles", () => {
  assert.throws(() => validatePrereqs(new Map([["a", ["b"]]])), /Invalid prerequisite/);
  assert.throws(() => validatePrereqs(new Map([["a", ["b"]], ["b", ["a"]]])), /Circular/);
});

test("study blocks classify all enabled sections and exclude engineering drawing and originals", () => {
  assert.equal(supportsStudyBlocks("campus-mathematical-analysis"), true);
  assert.equal(studyBlockProfile("campus-mathematical-analysis"), "campus-stem");
  assert.equal(studyBlockProfile("mit-linear-algebra"), "pro-stem");
  assert.equal(studyBlockProfile("agent-engineering"), "ai-engineering");
  assert.equal(studyBlockProfile("english-news-reading"), "english-news");
  assert.equal(studyBlockProfile("personal-selection"), "curated-notes");
  assert.equal(studyBlockProfile("personal-selection", { isOriginal: true }), null);
  assert.equal(supportsStudyBlocks("campus-engineering-drawing"), false);
  assert.equal(supportsStudyBlocks("campus-other"), false);
});

test("scene declaration permits only local figures, never code or external URLs", () => {
  assert.deepEqual(parseScene("scene: linear-transform\r\nfallback: /images/grid.svg\n"),
    { scene: "linear-transform", fallback: "/images/grid.svg" });
  for (const line of ["scene: other", "script: alert(1)", "fallback: //outside/image.png",
    "fallback: /images/../private.svg", "fallback: /images/test.html"]) {
    assert.equal(parseScene("scene: demo\n" + line), undefined);
  }
});

test("chapter prerequisites use labeled, distinct internal routes", () => {
  const link = { target: "campus-mathematical-analysis/04-sequences-and-limits", label: "数列与数列极限" };
  assert.deepEqual(readPrereqs([link], "test"), [link]);
  for (const bad of [[link, link], [{ ...link, label: "" }], [null], "url", [{ ...link, target: "../bad" }]])
    assert.throws(() => readPrereqs(bad, "test"));
});

import { getAllBooks } from "../../content/index";
import { listInteractiveScenes } from "../../components/interactive/registry";
import * as model from "../../components/interactive/scenes/scene-math";

test("real lesson fences resolve to a scene permitted for that course", () => {
  const scenes = listInteractiveScenes();
  const used = new Set<string>();
  for (const book of getAllBooks()) for (const chapter of book.chapters) {
    for (const version of Object.values(chapter.versions)) {
      for (const { interactive, spec } of studyFences(version.body.split(/\r?\n/))) {
        if (!interactive) continue;
        assert.ok(spec, chapter.slug);
        if (spec.fallback) assert.ok(existsSync("public" + spec.fallback), spec.fallback);
        const def = scenes.find(item => item.id === spec.scene);
        assert.ok(def, `Unknown scene: ${spec.scene}`);
        const allowed = def.courses ?? [def.course];
        assert.ok(allowed.includes(book.slug), `${spec.scene} not permitted in ${book.slug}`);
        used.add(book.slug);
      }
    }
  }
  assert.ok(used.size >= 5);
});

test("course models reproduce reference values and boundary cases", () => {
  for (const eps of [0.01, 0.05, 0.1, 0.2]) {
    const threshold = model.ex1ThresholdN(eps);
    for (let n = threshold + 1; n <= threshold + 100; n++)
      assert.ok(Math.abs(model.ex1Sequence(n) - 1 / 3) < eps);
  }
  assert.equal(model.evalMaclaurinPoly("exp", 2, 1), 2.5);
  assert.equal(model.det2({ a: 1, b: 2, c: 2, d: 4 }), 0);
  assert.equal(model.evalShm(2, 3, 0, 0).a, -18);
  for (const t of [0, 0.125, 0.25, 0.5]) {
    assert.ok(Math.abs(model.evalStandingWave(1, 0.25, t).y) < 1e-12);
    assert.ok(Math.abs(model.evalStandingWave(1, t, 0.25).y) < 1e-12);
  }
  assert.equal(model.computeDijkstraSteps().at(-1)?.dist.v, 5);
  assert.equal(model.buildFactorialTrace(4).at(-1)?.frames[0].returnVal, 24);
  assert.equal(model.getLinkedListInsertState("wrong", 2).hasSelfLoop, true);
  assert.deepEqual(model.getLinkedListInsertState("correct", 2).orphaned, []);
});

test("ode-phase-field model: Heun reference step, equilibria, dissipation and invariants", () => {
  // Heun (RK2) reference step on x' = v, v' = −x from (1, 0), h = 0.1
  const [hx, hy] = model.heunStep("harmonic", 0, 1, 0, 0.1);
  assert.ok(Math.abs(hx - 0.995) < 1e-12, `unexpected Heun x: ${hx}`);
  assert.ok(Math.abs(hy - -0.1) < 1e-12, `unexpected Heun v: ${hy}`);

  // Pendulum field θ' = ω, ω' = −μω − sin θ
  const atPeak = model.odeField("damped-pendulum", Math.PI / 2, 0, 0.5);
  assert.ok(Math.abs(atPeak[0]) < 1e-12 && Math.abs(atPeak[1] + 1) < 1e-12);
  assert.deepEqual(model.odeField("damped-pendulum", 0, 1, 0.5), [1, -0.5]);
  assert.deepEqual(model.odeField("lotka-volterra", 1, 1.2, 1.2), [0, 0]);

  // Equilibrium classification boundaries (μ = 0 center, 0 < μ < 2 spiral, μ ≥ 2 node)
  const pendCenter = model.odeEquilibria("damped-pendulum", 0);
  assert.equal(pendCenter[1].kind, "center");
  assert.equal(pendCenter[0].kind, "saddle");
  assert.equal(pendCenter[2].kind, "saddle");
  assert.equal(model.odeEquilibria("damped-pendulum", 0.35)[1].kind, "spiral-sink");
  assert.equal(model.odeEquilibria("damped-pendulum", 2)[1].kind, "node-sink");
  assert.equal(model.analyzeOde("damped-pendulum", 0).conserved, true);
  assert.equal(model.analyzeOde("damped-pendulum", 0.35).conserved, false);
  const lvEq = model.odeEquilibria("lotka-volterra", 1.5);
  assert.ok(Math.abs(lvEq[1].y - 1.5) < 1e-12);
  assert.equal(lvEq[1].kind, "center");
  assert.equal(model.odeEquilibria("saddle", 1)[0].kind, "saddle");

  // Damped pendulum dissipates energy; undamped preserves it
  const pendMeta = model.getOdePreset("damped-pendulum");
  const e0 = model.odeEnergy("damped-pendulum", 2.3, 0, 0.5)!.value;
  const damped = model.odeTrajectory("damped-pendulum", 0.5, 2.3, 0, 0.04, 260, pendMeta.bounds);
  const dampedEnd = damped.at(-1)!;
  const eEnd = model.odeEnergy("damped-pendulum", dampedEnd[0], dampedEnd[1], 0.5)!.value;
  assert.ok(eEnd < e0 * 0.2, `damped energy must decay (${e0} -> ${eEnd})`);
  const conservative = model.odeTrajectory("damped-pendulum", 0, 2.3, 0, 0.04, 260, pendMeta.bounds);
  const consEnd = conservative.at(-1)!;
  const eCons = model.odeEnergy("damped-pendulum", consEnd[0], consEnd[1], 0)!.value;
  assert.ok(Math.abs(eCons - e0) < 0.05, `undamped energy must stay near ${e0}, got ${eCons}`);

  // Lotka–Volterra Hamiltonian H = x − ln x + y − α ln y is conserved along Heun orbits
  const lvMeta = model.getOdePreset("lotka-volterra");
  const h0 = model.odeEnergy("lotka-volterra", 1.8, 0.9, 1.2)!.value;
  const orbit = model.odeTrajectory("lotka-volterra", 1.2, 1.8, 0.9, 0.03, 400, lvMeta.bounds);
  assert.ok(orbit.length > 200);
  for (const [x, y] of orbit) {
    const h = model.odeEnergy("lotka-volterra", x, y, 1.2)!.value;
    assert.ok(Math.abs(h - h0) < 1e-2, `H drifted by ${h - h0}`);
  }
  assert.equal(model.odeEnergy("lotka-volterra", 0, 1, 1.2), null);

  // Saddle trajectories leave the bounded domain and stop; backward tracing works too
  const saddleMeta = model.getOdePreset("saddle");
  const saddleFwd = model.odeTrajectory("saddle", 1, 1.45, 2.25, 0.03, 600, saddleMeta.bounds);
  assert.ok(saddleFwd.length > 2 && saddleFwd.length < 200);
  for (const [x, y] of saddleFwd) assert.ok(Number.isFinite(x) && Number.isFinite(y));
  const backward = model.odeTrajectory(
    "damped-pendulum",
    0.35,
    2.3,
    0,
    -pendMeta.dt,
    pendMeta.backSteps,
    pendMeta.bounds,
  );
  assert.ok(backward.length > 10);

  // Nullclines: x' = 0 on y = α and y' = 0 on x = 1 for Lotka–Volterra
  const nulls = model.odeNullclines("lotka-volterra", 1.2, lvMeta.bounds);
  assert.ok(nulls.dxZero.some((line) => line.every(([, y]) => Math.abs(y - 1.2) < 1e-9)));
  assert.ok(nulls.dyZero.some((line) => line.every(([x]) => Math.abs(x - 1) < 1e-9)));
});

test("gradient-descent model: stability threshold, momentum recurrence, oscillation and divergence", () => {
  // Reference loss / gradient values
  const gRavine = model.gdGrad("ravine", 2, 1);
  assert.ok(Math.abs(gRavine[0] - 0.8) < 1e-12 && Math.abs(gRavine[1] - 7) < 1e-12);
  assert.ok(Math.abs(model.gdLoss("ravine", 2, 1) - 4.3) < 1e-12);
  assert.equal(model.gdLoss("rosenbrock", 1, 1), 0);
  const gMin = model.gdGrad("rosenbrock", 1, 1);
  assert.ok(Math.abs(gMin[0]) < 1e-12 && Math.abs(gMin[1]) < 1e-12);

  // Stability thresholds 2 / λmax(H)
  assert.ok(Math.abs(model.gdCriticalEta("ravine") - 2 / 7) < 1e-12);
  assert.ok(Math.abs(model.gdCriticalEta("bowl") - 2) < 1e-12);
  assert.ok(Math.abs(model.gdCriticalEta("saddle") - 2) < 1e-12);
  assert.ok(
    Math.abs(model.gdCriticalEta("rosenbrock") - 2 / (11 + Math.sqrt(113))) < 1e-9,
    `rosenbrock eta_crit = ${model.gdCriticalEta("rosenbrock")}`,
  );

  // Bowl at η = 1 converges in exactly one step to the optimum
  const oneStep = model.runGradientDescentTrace("bowl", [2, -4], 1, 0, 20);
  assert.equal(oneStep.status, "converged");
  assert.deepEqual(oneStep.points[1], [0, 0]);
  assert.equal(oneStep.points.length, 2);

  // Momentum recurrence: v ← βv + ∇f, x ← x − ηv
  const mom = model.runGradientDescentTrace("bowl", [2, 0], 0.1, 0.5, 3);
  assert.ok(Math.abs(mom.points[1][0] - 1.8) < 1e-12);
  assert.ok(Math.abs(mom.points[2][0] - 1.52) < 1e-12);
  assert.ok(Math.abs(mom.points[3][0] - 1.228) < 1e-12);

  // Boundary: η = 2/λmax oscillates without diverging; η > 2/λmax diverges
  const edge = model.runGradientDescentTrace("bowl", [2, -4], 2, 0, 120);
  assert.equal(edge.status, "oscillating");
  assert.equal(edge.diverged, false);
  const beyond = model.runGradientDescentTrace("bowl", [2, -4], 2.2, 0, 120);
  assert.equal(beyond.status, "diverged");
  assert.equal(beyond.diverged, true);

  // Ill-conditioned ravine: momentum reaches a lower loss and converges
  const compare = model.runGradientDescent("ravine", [-2.5, 2.2], 0.09, 0.85, 200);
  assert.equal(compare.momentum.status, "converged");
  assert.ok(
    compare.momentum.losses.at(-1)! < compare.vanilla.losses.at(-1)!,
    "momentum should beat vanilla on the ravine",
  );

  // Saddle escapes along the unstable direction even with η < η_crit
  const saddle = model.runGradientDescentTrace("saddle", [2, 1.4], 0.1, 0, 200);
  assert.equal(saddle.status, "diverged");

  // Marching-squares contour segments stay on the level set
  for (const id of ["bowl", "ravine"] as const) {
    const level = 1.2;
    const segs = model.gdContourSegments(id, level, model.getGdPreset(id).bounds, 64);
    assert.ok(segs.length > 20, `${id} should yield closed contours`);
    for (const s of segs) {
      assert.ok(Math.abs(model.gdLoss(id, s.x1, s.y1) - level) < 0.05, `${id} contour start`);
      assert.ok(Math.abs(model.gdLoss(id, s.x2, s.y2) - level) < 0.05, `${id} contour end`);
    }
  }
  const roseSegs = model.gdContourSegments(
    "rosenbrock",
    0.5,
    model.getGdPreset("rosenbrock").bounds,
    48,
  );
  assert.ok(roseSegs.length > 10);
  assert.ok(roseSegs.every((s) => [s.x1, s.y1, s.x2, s.y2].every(Number.isFinite)));
});

test("nash-payoff-matrix model: pure & mixed equilibria, payoffs and best-response boundaries", () => {
  const byId = Object.fromEntries(model.NASH_PRESETS.map((p) => [p.id, p.payoffs]));
  const mp = byId["matching-pennies"];

  // Matching Pennies: unique mixed NE (1/2, 1/2) with zero payoffs
  const mpEq = model.findNashEquilibria(mp);
  assert.equal(mpEq.length, 1);
  assert.equal(mpEq[0].kind, "mixed");
  assert.ok(Math.abs(mpEq[0].p - 0.5) < 1e-12 && Math.abs(mpEq[0].q - 0.5) < 1e-12);
  assert.ok(Math.abs(mpEq[0].payoffs[0]) < 1e-12 && Math.abs(mpEq[0].payoffs[1]) < 1e-12);
  assert.equal(model.bestResponse1(mp, 0.25), "second");
  assert.equal(model.bestResponse1(mp, 0.75), "first");
  assert.equal(model.bestResponse1(mp, 0.5), "indifferent");
  assert.equal(model.bestResponse2(mp, 0.25), "first");
  assert.equal(model.bestResponse2(mp, 0.75), "second");
  assert.equal(model.br1SwitchQ(mp), 0.5);
  assert.equal(model.br2SwitchP(mp), 0.5);

  // Battle of the Sexes: 2 pure + mixed (2/3, 1/3), payoffs (2/3, 2/3)
  const bos = model.findNashEquilibria(byId["battle-of-sexes"]);
  assert.equal(bos.length, 3);
  assert.equal(bos.filter((e) => e.kind === "pure").length, 2);
  const bosMixed = bos.find((e) => e.kind === "mixed")!;
  assert.ok(Math.abs(bosMixed.p - 2 / 3) < 1e-12);
  assert.ok(Math.abs(bosMixed.q - 1 / 3) < 1e-12);
  assert.ok(Math.abs(bosMixed.payoffs[0] - 2 / 3) < 1e-12);
  assert.ok(Math.abs(bosMixed.payoffs[1] - 2 / 3) < 1e-12);

  // Prisoner's Dilemma: defecting strictly dominates; unique pure NE (0, 0) → (1, 1)
  const pd = model.findNashEquilibria(byId["prisoners-dilemma"]);
  assert.equal(pd.length, 1);
  assert.deepEqual([pd[0].p, pd[0].q], [0, 0]);
  assert.deepEqual(pd[0].payoffs, [1, 1]);
  assert.ok(model.payoffIfBottom(byId["prisoners-dilemma"], 1) > model.payoffIfTop(byId["prisoners-dilemma"], 1));
  assert.ok(model.payoffIfBottom(byId["prisoners-dilemma"], 0) > model.payoffIfTop(byId["prisoners-dilemma"], 0));

  // Stag Hunt: 2 pure + mixed (2/3, 2/3), payoffs 8/3
  const sh = model.findNashEquilibria(byId["stag-hunt"]);
  assert.equal(sh.length, 3);
  const shMixed = sh.find((e) => e.kind === "mixed")!;
  assert.ok(Math.abs(shMixed.p - 2 / 3) < 1e-12 && Math.abs(shMixed.q - 2 / 3) < 1e-12);
  assert.ok(Math.abs(shMixed.payoffs[0] - 8 / 3) < 1e-12);

  // Hawk–Dove: pure (Hawk, Dove) & (Dove, Hawk), mixed (3/5, 3/5), payoff 6/5
  const hd = model.findNashEquilibria(byId["hawk-dove"]);
  assert.equal(hd.length, 3);
  const hdPure = hd
    .filter((e) => e.kind === "pure")
    .map((e) => `${e.p},${e.q}`)
    .sort();
  assert.deepEqual(hdPure, ["0,1", "1,0"]);
  const hdMixed = hd.find((e) => e.kind === "mixed")!;
  assert.ok(Math.abs(hdMixed.p - 0.6) < 1e-12 && Math.abs(hdMixed.q - 0.6) < 1e-12);
  assert.ok(Math.abs(hdMixed.payoffs[0] - 1.2) < 1e-12);

  // Expected payoffs & regret at an off-equilibrium profile
  const [u1, u2] = model.expectedPayoffs(byId["battle-of-sexes"], 0.5, 0.5);
  assert.ok(Math.abs(u1 - 0.75) < 1e-12);
  assert.ok(Math.abs(u2 - 0.75) < 1e-12);
  const [r1, r2] = model.nashRegrets(byId["stag-hunt"], 0.5, 0.5);
  assert.ok(r1 > 0 && r2 > 0);
  assert.equal(model.isNashEquilibrium(byId["stag-hunt"], 0.5, 0.5), false);

  // Every reported equilibrium has zero regret; degenerate flat game has 4 pure NE and no mixed NE
  for (const preset of model.NASH_PRESETS) {
    for (const eq of model.findNashEquilibria(preset.payoffs)) {
      assert.ok(model.isNashEquilibrium(preset.payoffs, eq.p, eq.q), preset.id);
    }
  }
  const flat: model.PayoffMatrix2x2 = { a: [1, 1, 1, 1], b: [1, 1, 1, 1] };
  const flatEq = model.findNashEquilibria(flat);
  assert.equal(flatEq.length, 4);
  assert.ok(flatEq.every((e) => e.kind === "pure"));
  assert.equal(model.br1SwitchQ(flat), null);
  assert.equal(model.br2SwitchP(flat), null);
});

test("attention-weights model: dₖ=1 invariance, scaling saturation, temperature and causal mask", () => {
  assert.deepEqual(model.ATTENTION_TOKENS.zh, ["河", "岸", "边", "的", "银行"]);
  assert.deepEqual(model.ATTENTION_TOKENS.en, ["The", "bank", "by", "the", "river"]);

  // Softmax boundary cases
  const uniform = model.softmaxRow([0, 0, 0, 0, 0]);
  assert.ok(uniform.every((v) => Math.abs(v - 0.2) < 1e-12));
  const peaked = model.softmaxRow([0, 1000, -Infinity]);
  assert.equal(peaked[1], 1);
  assert.equal(peaked[2], 0);

  // Reference: dₖ = 8, τ = 1 with scaling reproduces the designed target logits
  const base = model.computeAttention("en", 8, true, 1, false);
  assert.ok(Math.abs(base.logits[1][4] - 2.6) < 1e-9);
  assert.ok(base.weights[1].every((v) => v > 0));
  assert.ok(Math.abs(base.weights[1].reduce((a, b) => a + b, 0) - 1) < 1e-12);
  assert.ok(Math.abs(base.weights[1][4] - 0.6231898) < 1e-5);
  assert.equal(Math.max(...base.weights[1]), base.weights[1][4]);

  // Boundary dₖ = 1: √dₖ = 1 so scaled and unscaled coincide
  for (const lang of ["en", "zh"] as const) {
    const d1s = model.computeAttention(lang, 1, true, 1, false);
    const d1u = model.computeAttention(lang, 1, false, 1, false);
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        assert.ok(Math.abs(d1s.logits[i][j] - d1u.logits[i][j]) < 1e-12);
        assert.ok(Math.abs(d1s.weights[i][j] - d1u.weights[i][j]) < 1e-12);
      }
    }
    assert.ok(Math.max(...d1s.weights[1]) < 0.5, "low-dₖ attention must not be singular");
  }

  // Large dₖ without scaling saturates Softmax into one-hot; scaling keeps entropy & gradients
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  for (const lang of ["en", "zh"] as const) {
    const un = model.computeAttention(lang, 128, false, 1, false);
    const sc = model.computeAttention(lang, 128, true, 1, false);
    const unSmall = model.computeAttention(lang, 8, false, 1, false);
    // Query 1 (“bank” / “岸”) collapses to one-hot when unscaled at dₖ = 128
    assert.ok(Math.max(...un.weights[1]) > 0.999, `${lang} unscaled row 1 should saturate`);
    assert.ok(un.entropies[1] < 0.02);
    assert.ok(un.maxJacobians[1] < 0.002);
    assert.ok(mean(sc.entropies) > 1.0);
    assert.ok(mean(sc.entropies) > mean(un.entropies) + 0.5);
    assert.ok(mean(un.entropies) < mean(unSmall.entropies));
    assert.ok(Math.min(...sc.maxJacobians) > 0.15);
    assert.ok(mean(sc.maxJacobians) > mean(un.maxJacobians) * 1.5);
    assert.ok(Math.min(...un.maxJacobians) < 0.005);
    for (const h of [...sc.entropies, ...un.entropies]) {
      assert.ok(h >= -1e-12 && h <= Math.log(5) + 1e-12);
    }
  }

  // Temperature: τ = 2 halves logits and flattens; τ = 0.5 sharpens
  const hot = model.computeAttention("en", 8, true, 2, false);
  const cold = model.computeAttention("en", 8, true, 0.5, false);
  assert.ok(Math.abs(hot.logits[1][4] - 2.6 / 2) < 1e-9);
  assert.ok(cold.entropies[1] < base.entropies[1]);
  assert.ok(hot.entropies[1] > base.entropies[1]);

  // Causal mask zeroes future keys and forces row 0 to a one-hot distribution
  const causal = model.computeAttention("zh", 8, true, 1, true);
  assert.deepEqual(
    causal.weights[0].map((v) => Math.round(v)),
    [1, 0, 0, 0, 0],
  );
  assert.equal(causal.entropies[0], 0);
  assert.equal(causal.maxJacobians[0], 0);
  for (let i = 0; i < 5; i++) {
    let sum = 0;
    for (let j = 0; j < 5; j++) {
      if (j > i) {
        assert.equal(causal.weights[i][j], 0);
        assert.equal(causal.logits[i][j], -Infinity);
      }
      sum += causal.weights[i][j];
    }
    assert.ok(Math.abs(sum - 1) < 1e-12);
    assert.ok(causal.entropies[i] <= model.attentionMaxRowEntropy(i, true) + 1e-9);
  }
  assert.equal(model.attentionMaxRowEntropy(0, true), 0);
  assert.equal(model.attentionMaxRowEntropy(4, true), Math.log(5));
  assert.equal(model.attentionMaxRowEntropy(2, false), Math.log(5));

  // dₖ clamping boundaries
  assert.equal(model.computeAttention("en", 0, true, 1, false).dk, 1);
  assert.equal(model.computeAttention("en", 999, true, 1, false).dk, 128);
});
