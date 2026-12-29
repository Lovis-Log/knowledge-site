import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getBook } from "../../content/index";
import type { Chapter } from "../../content/types";
import { isDiagramGuide } from "../../lib/study-aids";
import { parseScene } from "../../lib/study-blocks";
import { studyFences } from "../../lib/study-fences";
import { physicsSnapshot } from "../../lib/visual-physics";
import * as motion from "../../components/interactive/scenes/motion-trace-model";
import * as work from "../../components/interactive/scenes/work-area-model";
import * as slit from "../../components/interactive/scenes/slit-width-model";
import * as polarizer from "../../components/interactive/scenes/polarizer-angle-model";

const PHYSICS_BOOK = "campus-basic-physics";
const CASES = [
  { chapter: "01-kinematics", scene: "motion-trace", component: "MotionTraceScene", headingBefore: "### 1.2.2 位移", headingAfter: "### 1.2.3 速度" },
  { chapter: "04-work-and-energy", scene: "work-area", component: "WorkAreaScene", headingBefore: "### 4.1.2 变力的功", headingAfter: "### 4.1.3 功率" },
  { chapter: "23-diffraction", scene: "slit-width", component: "SlitWidthScene", headingBefore: "### 23.2.5 中央明纹的角宽度与线宽度", headingAfter: "### 23.2.6 各级明纹的角宽度与白光入射" },
  { chapter: "24-polarization", scene: "polarizer-angle", component: "PolarizerAngleScene", headingBefore: "### 24.2.5 马吕斯定律", headingAfter: "### 24.2.6 $\\alpha$ 到底取哪个角（最容易错的一步）" },
] as const;

const near = (actual: number, expected: number, eps: number, message?: string) => {
  assert.ok(Math.abs(actual - expected) <= eps, message ?? `${actual} should be within ${eps} of ${expected}`);
};

test("motion-trace model: out-and-back walk keeps displacement and distance distinct", () => {
  const demo = motion.initialWalk();
  const start = motion.walkSummary(demo);
  assert.equal(start.x, 0);
  assert.equal(start.atStart, true);
  assert.equal(start.distance, 8);
  assert.equal(start.displacement, 0);
  assert.equal(start.magnitude, 0);
  assert.deepEqual(start.vertices, [0, 4, 0]);
  assert.equal(start.equalityHolds, false);

  // Migration path: fresh walk 0 → +4 m → −2 m.
  const fresh = motion.moveWalk({ x: 0, vertices: [0] }, 4).state;
  const back = motion.moveWalk(fresh, -2);
  assert.equal(back.state.x, -2);
  assert.deepEqual(back.state.vertices, [0, 4, -2]);
  const migrated = motion.walkSummary(back.state);
  assert.equal(migrated.distance, 10);
  assert.equal(migrated.displacement, -2);
  assert.equal(migrated.direction, "negative");
  assert.equal(migrated.equalityHolds, false);

  // Reversal and continuation keep turning points compressed in the same direction.
  // Starting from the demo state (already back at 0), walking to 2 m adds a new leg.
  let state = motion.moveWalk(demo, 2).state;
  assert.deepEqual(state.vertices, [0, 4, 0, 2]);
  assert.equal(motion.walkSummary(state).distance, 10);
  assert.equal(motion.walkSummary(state).displacement, 2);
  assert.equal(motion.walkSummary(state).surplus, 8);
  // From a fresh walk: 0 → 4 → 2 → 5 collapses collinear samples and keeps turning points.
  let freshWalk = motion.moveWalk({ x: 0, vertices: [0] }, 4).state;
  freshWalk = motion.moveWalk(freshWalk, 2).state;
  assert.deepEqual(freshWalk.vertices, [0, 4, 2]);
  assert.equal(motion.walkSummary(freshWalk).distance, 6);
  assert.equal(motion.walkSummary(freshWalk).surplus, 4);
  freshWalk = motion.moveWalk(freshWalk, 5).state;
  assert.deepEqual(freshWalk.vertices, [0, 4, 2, 5]);
  assert.equal(motion.walkSummary(freshWalk).distance, 9);
  assert.equal(motion.walkSummary(freshWalk).displacement, 5);

  // One-way straight motion is the equality case.
  const oneWay = motion.walkSummary(motion.moveWalk({ x: 0, vertices: [0] }, 4).state);
  assert.equal(oneWay.distance, 4);
  assert.equal(oneWay.magnitude, 4);
  assert.equal(oneWay.equalityHolds, true);

  // Sampling a monotone drag in 0.25 m steps equals one jump (only turning points are stored).
  let sampled = { x: 0, vertices: [0] };
  for (let x = 0.25; x <= 4; x += 0.25) sampled = motion.moveWalk(sampled, x).state;
  assert.deepEqual(sampled.vertices, [0, 4]);
  assert.equal(motion.walkSummary(sampled).distance, 4);

  // Same-position moves keep the identical state object and accumulate nothing.
  const same = motion.moveWalk(demo, 0);
  assert.equal(same.state, demo);
  assert.equal(same.clamped, false);
  assert.equal(motion.walkSummary(same.state).distance, 8);

  // Clamping at both track ends and boundary reporting.
  const atMax = motion.moveWalk(demo, 9);
  assert.equal(atMax.target, motion.MOTION_TRACK.max);
  assert.equal(atMax.clamped, true);
  assert.equal(atMax.atBoundary, "max");
  assert.equal(motion.walkSummary(atMax.state).distance, 14);
  const stayMax = motion.moveWalk(atMax.state, 100);
  assert.equal(stayMax.state, atMax.state);
  assert.equal(stayMax.clamped, true);
  const atMin = motion.moveWalk(demo, -5);
  assert.equal(atMin.target, motion.MOTION_TRACK.min);
  assert.equal(atMin.clamped, true);
  assert.equal(atMin.atBoundary, "min");
  assert.equal(motion.walkSummary(atMin.state).distance, 10);

  // 0.25 m snapping.
  assert.equal(motion.clampTrack(3.1), 3);
  assert.equal(motion.clampTrack(3.2), 3.25);
  assert.equal(motion.clampTrack(-4), -2);
  assert.equal(motion.clampTrack(20), 6);
  assert.throws(() => motion.clampTrack(Number.NaN), RangeError);
  assert.throws(() => motion.moveWalk(demo, Number.POSITIVE_INFINITY), RangeError);

  // Invariants over a pseudo-random sequence of moves.
  let seed = 1234567;
  let walk = motion.initialWalk();
  for (let i = 0; i < 300; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const target = -2 + (seed / 2147483648) * 8;
    walk = motion.moveWalk(walk, target).state;
    const summary = motion.walkSummary(walk);
    assert.ok(summary.distance + 1e-12 >= summary.magnitude);
    assert.equal(summary.distance, motion.walkDistance(walk.vertices));
    assert.ok(summary.x >= motion.MOTION_TRACK.min && summary.x <= motion.MOTION_TRACK.max);
    assert.equal(summary.vertices[0], 0);
    assert.equal(summary.vertices.at(-1), walk.x);
  }
  assert.notEqual(motion.initialWalk().vertices, motion.initialWalk().vertices);
});

test("work-area model: equal cancellation at 6 m, sign split and independent quadrature", () => {
  assert.equal(work.forceAt(0), -6);
  assert.equal(work.forceAt(2), -2);
  assert.equal(work.forceAt(3), 0);
  assert.equal(work.forceAt(6), 6);

  const full = work.workSummary(work.WORK_AREA.defaultB);
  assert.equal(full.b, 6);
  assert.equal(full.force, 6);
  assert.equal(full.positive, 9);
  assert.equal(full.negative, -9);
  assert.equal(full.total, 0);
  assert.equal(full.cancels, true);
  assert.equal(full.regime, "cancels");

  const stopAtZero = work.workSummary(3);
  assert.equal(stopAtZero.positive, 0);
  assert.equal(stopAtZero.negative, -9);
  assert.equal(stopAtZero.total, -9);
  assert.equal(stopAtZero.force, 0);
  assert.equal(stopAtZero.regime, "negative");

  const atFour = work.workSummary(4);
  assert.equal(atFour.positive, 1);
  assert.equal(atFour.negative, -9);
  assert.equal(atFour.total, -8);
  assert.equal(atFour.force, 2);
  assert.equal(atFour.regime, "mixed");
  assert.equal(atFour.cancels, false);

  const atZero = work.workSummary(0);
  assert.deepEqual([atZero.positive, atZero.negative, atZero.total, atZero.force], [0, 0, 0, -6]);
  assert.equal(atZero.regime, "zero");

  const at55 = work.workSummary(5.5);
  assert.equal(at55.positive, 6.25);
  assert.equal(at55.negative, -9);
  assert.equal(at55.total, -2.75);

  // Continuity across the zero-force point.
  const before = work.workSummary(2.75);
  const after = work.workSummary(3.25);
  assert.equal(before.positive, 0);
  assert.equal(after.positive, 0.0625);
  assert.equal(before.negative, -8.9375);
  assert.equal(after.negative, -9);
  assert.equal(before.total, -8.9375);
  assert.equal(after.total, -8.9375);

  // Independent Simpson quadrature of ∫F dx and its positive/negative parts.
  const simpson = (fn: (x: number) => number, a: number, b: number, n = 2000) => {
    const h = (b - a) / n;
    let sum = fn(a) + fn(b);
    for (let i = 1; i < n; i += 1) sum += fn(a + i * h) * (i % 2 === 0 ? 2 : 4);
    return (sum * h) / 3;
  };
  for (const b of [0, 0.25, 1, 2.75, 3, 4.5, 6]) {
    const numeric = simpson(work.forceAt, 0, b);
    near(work.workTotal(b), numeric, 1e-6);
    near(work.workTotal(b), b * b - 6 * b, 1e-12);
    const positiveNumeric = simpson((x) => Math.max(0, work.forceAt(x)), 0, b);
    const negativeNumeric = simpson((x) => Math.min(0, work.forceAt(x)), 0, b);
    const split = work.workSummary(b);
    near(split.positive, positiveNumeric, 1e-4);
    near(split.negative, negativeNumeric, 1e-4);
    near(split.total, split.positive + split.negative, 1e-12);
  }

  // Every grid point: non-positive total work, non-negative positive area, unique cancellation at 6 m.
  let cancellations = 0;
  for (let b = 0; b <= 6; b += 0.25) {
    const split = work.workSummary(b);
    assert.ok(split.positive >= 0);
    assert.ok(split.negative <= 0);
    assert.ok(split.total <= 0);
    if (split.cancels) cancellations += 1;
    assert.equal(split.regime === "cancels", b === 6);
  }
  assert.equal(cancellations, 1);

  // Clamping and 0.25 m snapping.
  assert.equal(work.workSummary(-3).b, 0);
  assert.equal(work.workSummary(9).b, 6);
  assert.equal(work.workSummary(6.1).b, 6);
  assert.equal(work.workSummary(3.1).b, 3);
  assert.equal(work.workSummary(3.2).b, 3.25);
  assert.equal(work.clampB(100), 6);
  assert.throws(() => work.clampB(Number.NaN), RangeError);
  assert.throws(() => work.workSummary(Number.POSITIVE_INFINITY), RangeError);
});

test("slit-width model: first dark fringe, paraxial estimate and angular-domain boundary", () => {
  const base = slit.slitSummary(slit.SLIT.defaultAUm);
  assert.equal(base.aUm, 50);
  assert.equal(base.aMm, 0.05);
  near(base.ratio, 0.012, 1e-12);
  near(base.thetaDarkDeg, (Math.asin(0.012) * 180) / Math.PI, 1e-12);
  near(base.thetaDarkDeg, 0.687566, 1e-5);
  near(base.yFirstDarkMm, 12.0009, 1e-3);
  near(base.centralWidthMm, 24.0018, 1e-3);
  near(base.domainHalfWidthMm, 87.4886, 1e-3);
  assert.equal(base.insideDomain, true);
  assert.ok(base.nearAxisErrorPct < 0.01);
  near(base.yNearApproxMm, 12, 1e-12);
  near(base.centralWidthNearMm, 24, 1e-12);
  assert.equal(base.atMin, false);
  assert.equal(base.atMax, false);

  // Zero-intensity dark conditions and central maximum.
  assert.equal(slit.intensityAtSlit(0, 50), 1);
  assert.ok(Math.abs(slit.intensityAtSlit(slit.firstDarkRad(50), 50)) < 1e-12);
  const theta1 = slit.firstDarkRad(50);
  assert.ok(Math.abs(slit.intensityAt(base.yFirstDarkMm, 50)) < 1e-9);
  assert.ok(slit.intensityAtSlit(theta1 * 0.5, 50) > 0);
  for (let k = 1; k <= 7; k += 1) {
    const theta = Math.asin(k * base.ratio);
    assert.ok(theta <= (5 * Math.PI) / 180);
    assert.ok(Math.abs(slit.intensityAtSlit(theta, 50)) < 1e-10, `dark order ${k}`);
    assert.ok(Math.abs(slit.intensityAt(slit.screenYMm(theta), 50)) < 1e-10, `dark order ${k} on screen`);
  }
  for (const theta of [-0.08, -0.03, -0.005, 0, 0.01, 0.06]) {
    const value = slit.intensityAtSlit(theta, 50);
    assert.ok(value >= 0 && value <= 1 + 1e-12);
  }

  // Narrow boundary: 5 µm pushes the first dark fringe outside the ±5° domain.
  const narrow = slit.slitSummary(slit.SLIT.aMinUm);
  near(narrow.ratio, 0.12, 1e-12);
  near(narrow.thetaDarkDeg, 6.8921, 1e-3);
  assert.equal(narrow.insideDomain, false);
  assert.equal(narrow.atMin, true);
  near(narrow.yFirstDarkMm, 120.873, 0.01);
  assert.ok(narrow.yFirstDarkMm > narrow.domainHalfWidthMm);
  near(narrow.centralWidthMm, 241.747, 0.02);
  near(narrow.edgeIntensity, 0.1103, 1e-3);
  near(slit.intensityAtSlit((5 * Math.PI) / 180, 5), narrow.edgeIntensity, 1e-12);

  // Wide boundary: 0.4 mm gives a narrow central maximum.
  const wide = slit.slitSummary(slit.SLIT.aMaxUm);
  near(wide.ratio, 0.0015, 1e-12);
  near(wide.thetaDarkDeg, 0.08594, 1e-4);
  near(wide.yFirstDarkMm, 1.5, 1e-4);
  near(wide.centralWidthMm, 3, 1e-4);
  assert.equal(wide.insideDomain, true);
  assert.equal(wide.atMax, true);
  assert.ok(wide.edgeIntensity < 1e-4);

  // Just inside the boundary: 10 µm → θ₁ ≈ 3.44°.
  const ten = slit.slitSummary(10);
  near(ten.thetaDarkDeg, 3.4398, 1e-3);
  near(ten.yFirstDarkMm, 60.11, 0.01);
  assert.equal(ten.insideDomain, true);
  assert.ok(ten.yFirstDarkMm < ten.domainHalfWidthMm);

  // Halving the slit roughly doubles θ₁ and the central width (small-angle limit).
  const halfA = slit.slitSummary(25);
  const ratioTheta = halfA.thetaDarkDeg / base.thetaDarkDeg;
  const ratioWidth = halfA.centralWidthMm / base.centralWidthMm;
  near(ratioTheta, 2, 0.001);
  near(ratioWidth, 2, 0.001);

  // The whole 5–400 µm grid: domain membership matches the archived boundary (a ≥ 10 µm on this grid).
  for (let aUm = slit.SLIT.aMinUm; aUm <= slit.SLIT.aMaxUm; aUm += slit.SLIT.aStepUm) {
    const summary = slit.slitSummary(aUm);
    assert.equal(summary.aUm, aUm);
    assert.equal(summary.insideDomain, aUm >= 10, `a=${aUm}`);
    if (summary.insideDomain) assert.ok(summary.yFirstDarkMm < summary.domainHalfWidthMm);
    else assert.ok(summary.yFirstDarkMm > summary.domainHalfWidthMm);
    assert.ok(summary.edgeIntensity >= 0 && summary.edgeIntensity <= 1 + 1e-12);
    near(slit.intensityAtSlit(summary.thetaDarkDeg * Math.PI / 180, aUm), 0, 1e-12);
  }

  // Snapping and validation.
  assert.equal(slit.clampSlitUm(0), 5);
  assert.equal(slit.clampSlitUm(1000), 400);
  assert.equal(slit.clampSlitUm(52), 50);
  assert.equal(slit.clampSlitUm(53), 55);
  assert.throws(() => slit.clampSlitUm(Number.NaN), RangeError);
  assert.throws(() => slit.firstDarkRad(0.5), RangeError);
});

test("polarizer-angle model: Malus's law at 0°, 45° and 90° with monotonic intensity", () => {
  const full = polarizer.polarizerSummary(0);
  assert.equal(full.alphaDeg, 0);
  assert.equal(full.level, "full");
  assert.equal(full.atMin, true);
  near(full.intensityRatio, 1, 1e-12);
  near(full.cosAlpha, 1, 1e-12);
  near(full.sinAlpha, 0, 1e-12);

  const half = polarizer.polarizerSummary(45);
  assert.equal(half.alphaDeg, 45);
  assert.equal(half.level, "half");
  near(half.intensityRatio, 0.5, 1e-12);
  near(half.cosAlpha, Math.SQRT1_2, 1e-12);
  near(half.sinAlpha, Math.SQRT1_2, 1e-12);
  near(half.intensity, 0.5, 1e-12);

  const zero = polarizer.polarizerSummary(90);
  assert.equal(zero.alphaDeg, 90);
  assert.equal(zero.level, "zero");
  assert.equal(zero.atMax, true);
  assert.ok(zero.intensityRatio < 1e-30);
  assert.ok(zero.cosAlpha < 1e-15);
  near(zero.sinAlpha, 1, 1e-12);

  const thirty = polarizer.polarizerSummary(30);
  assert.equal(thirty.level, "partial");
  near(thirty.intensityRatio, 0.75, 1e-12);
  near(polarizer.polarizerSummary(60).intensityRatio, 0.25, 1e-12);

  // Amplitude and intensity identities, plus a custom incident intensity.
  for (let deg = 0; deg <= 90; deg += 1) {
    const summary = polarizer.polarizerSummary(deg);
    near(summary.cosAlpha ** 2 + summary.sinAlpha ** 2, 1, 1e-12);
    near(summary.intensityRatio, Math.cos((deg * Math.PI) / 180) ** 2, 1e-12);
    if (deg > 0) assert.ok(summary.intensityRatio <= polarizer.polarizerSummary(deg - 1).intensityRatio + 1e-12);
    near(polarizer.intensityAt(deg, 2.5), 2.5 * summary.intensityRatio, 1e-12);
  }
  near(polarizer.transmissionAt(-30), polarizer.transmissionAt(30), 1e-12);
  near(polarizer.transmissionAt(180 - 30), polarizer.transmissionAt(30), 1e-12);

  // Clamping, rounding and validation.
  assert.equal(polarizer.clampAlphaDeg(-10), 0);
  assert.equal(polarizer.clampAlphaDeg(120), 90);
  assert.equal(polarizer.clampAlphaDeg(45.4), 45);
  assert.equal(polarizer.clampAlphaDeg(45.6), 46);
  assert.throws(() => polarizer.clampAlphaDeg(Number.NaN), RangeError);
  assert.throws(() => polarizer.polarizerSummary(Number.POSITIVE_INFINITY), RangeError);
});

test("physicsSnapshot: model-derived bilingual rows only for the four assigned chapters", () => {
  const expectations: Record<string, { zh: string[]; en: string[] }> = {
    "motion-trace": { zh: ["8 m", "4 m", "0 m", "位移", "路程"], en: ["8 m", "4 m", "0 m", "Displacement", "distance"] },
    "work-area": { zh: ["+9", "−9", "0 J", "2x − 6", "面积"], en: ["+9", "−9", "0 J", "2x − 6", "area"] },
    "slit-width": {
      zh: ["0.050", "0.688", "12.00", "24.00", "6.89", "3.00", "±5°"],
      en: ["0.050", "0.688", "12.00", "24.00", "6.89", "3.00", "±5°"],
    },
    "polarizer-angle": { zh: ["0.707", "0.50", "45°", "I₀"], en: ["0.707", "0.50", "45°", "I₀"] },
  };
  for (const { chapter, scene } of CASES) {
    const context = { book: PHYSICS_BOOK, chapter };
    for (const lang of ["zh", "zh-CN", "en"]) {
      const snapshot = physicsSnapshot(scene, context, lang);
      assert.ok(snapshot, `${scene} ${lang}`);
      assert.equal(snapshot.scene, scene);
      assert.ok(snapshot.title.trim().length > 0);
      assert.ok(snapshot.takeaway.trim().length > 0);
      assert.ok(Array.isArray(snapshot.rows) && snapshot.rows.length >= 3);
      const english = lang.startsWith("en");
      if (english) {
        assert.doesNotMatch(snapshot.title, /[\u4e00-\u9fff]/);
        assert.doesNotMatch(snapshot.takeaway, /[\u4e00-\u9fff]/);
      } else {
        assert.match(snapshot.title, /[\u4e00-\u9fff]/);
      }
      for (const row of snapshot.rows!) {
        assert.ok(Array.isArray(row) && row.length >= 2 && row.length <= 4, `${scene} row width`);
        assert.ok(row[0].trim().length > 0, `${scene} row label`);
        for (const cell of row) {
          assert.equal(typeof cell, "string");
          assert.ok(cell.trim().length > 0);
          assert.doesNotMatch(cell, /undefined|NaN|Infinity|\[object/);
          assert.ok(!cell.includes("/") && !cell.includes("÷"), `no slash fractions in "${cell}"`);
          if (english) assert.doesNotMatch(cell, /[\u4e00-\u9fff]/, `English row leaked Chinese: ${cell}`);
        }
      }
      const flatten = [snapshot.title, snapshot.takeaway, ...snapshot.rows!.flat()].join(" | ");
      for (const token of expectations[scene][english ? "en" : "zh"]) assert.ok(flatten.includes(token), `${scene} ${lang} missing ${token}`);
      // Plain serializable data (safe for the RSC prop boundary).
      assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), snapshot);
      assert.deepEqual(physicsSnapshot(scene, context, lang), snapshot);
    }
  }

  // The snapshot numbers follow the models, not separately maintained constants.
  const walk = motion.walkSummary(motion.initialWalk());
  const motionZh = physicsSnapshot("motion-trace", { book: PHYSICS_BOOK, chapter: "01-kinematics" }, "zh")!;
  assert.ok(motionZh.rows!.flat().join(" ").includes(`${walk.distance} m`));
  const workZh = physicsSnapshot("work-area", { book: PHYSICS_BOOK, chapter: "04-work-and-energy" }, "zh")!;
  const split = work.workSummary(work.WORK_AREA.defaultB);
  assert.ok(workZh.rows!.flat().join(" ").includes(`+${split.positive} J`));
  assert.ok(workZh.rows!.flat().join(" ").includes(`−${Math.abs(split.negative)} J`));
  const slitZh = physicsSnapshot("slit-width", { book: PHYSICS_BOOK, chapter: "23-diffraction" }, "zh")!;
  const base = slit.slitSummary(slit.SLIT.defaultAUm);
  assert.ok(slitZh.rows!.flat().join(" ").includes(base.yFirstDarkMm.toFixed(2)));
  assert.ok(slitZh.rows!.flat().join(" ").includes(base.centralWidthMm.toFixed(2)));
  const polarizerZh = physicsSnapshot("polarizer-angle", { book: PHYSICS_BOOK, chapter: "24-polarization" }, "zh")!;
  assert.ok(polarizerZh.rows!.flat().join(" ").includes(polarizer.polarizerSummary(45).cosAlpha.toFixed(3)));

  // Wrong scene, wrong chapter/book or unsupported language must not leak a snapshot.
  for (const { chapter, scene } of CASES) {
    for (const other of CASES) {
      if (other.scene === scene) continue;
      assert.equal(physicsSnapshot(other.scene, { book: PHYSICS_BOOK, chapter }, "zh"), undefined);
    }
    assert.equal(physicsSnapshot(scene, { book: "campus-cpp-programming", chapter }, "zh"), undefined);
    assert.equal(physicsSnapshot(scene, { book: PHYSICS_BOOK, chapter: "99-missing" }, "zh"), undefined);
    assert.equal(physicsSnapshot(scene, { book: PHYSICS_BOOK, chapter }, "fr"), undefined);
    assert.equal(physicsSnapshot(scene, { book: PHYSICS_BOOK, chapter }, "english"), undefined);
  }
  assert.equal(physicsSnapshot("knapsack-order", { book: PHYSICS_BOOK, chapter: "01-kinematics" }, "zh"), undefined);
});

test("real physics chapters embed top-level interactive fences and keep original figures intact", () => {
  const book = getBook(PHYSICS_BOOK);
  assert.ok(book);
  const originals: Record<string, string[]> = {
    "01-kinematics": ["/course-materials/campus-basic-physics/figures/01-01.webp"],
    "04-work-and-energy": ["/images/basic-physics/04-work-definition.svg"],
    "23-diffraction": [
      "/course-materials/campus-basic-physics/figures/23-01.webp",
      "/images/basic-physics/23-single-slit-intensity.svg",
      "/course-materials/campus-basic-physics/figures/23-02.webp",
    ],
    "24-polarization": [
      "/course-materials/campus-basic-physics/figures/24-fidelity-p09-transmission.webp",
      "/course-materials/campus-basic-physics/figures/24-fidelity-p10-polarizer-analyzer.webp",
      "/course-materials/campus-basic-physics/figures/24-04.webp",
    ],
  };
  for (const { chapter, scene, headingBefore, headingAfter } of CASES) {
    const entry: Chapter | undefined = book.chapters.find((item) => item.slug === chapter);
    assert.ok(entry, chapter);
    const version = entry.versions.zh as Chapter["versions"]["zh"];
    assert.ok(version, `${chapter} zh`);
    assert.ok(!entry.versions.en, `${chapter} stays Chinese-only`);
    const body: string = version?.body ?? "";
    for (const src of originals[chapter]) assert.ok(body.includes(src), `${chapter} keeps ${src}`);
    const lines = body.split(/\r?\n/);
    const fences = [...studyFences(lines)].filter((fence) => fence.interactive);
    assert.equal(fences.length, 1, `${chapter} has one interactive fence`);
    const [fence] = fences;
    assert.deepEqual(fence.spec, { scene, fallback: undefined });
    assert.equal(lines[fence.start], "```interactive");
    assert.equal(lines[fence.start + 1], `scene: ${scene}`);
    assert.equal(lines[fence.end - 1], "```");
    assert.equal(lines[fence.start - 1], "", `${chapter} blank line before fence`);
    assert.equal(lines[fence.end], "", `${chapter} blank line after fence`);

    const beforeIndex = lines.indexOf(headingBefore);
    const afterIndex = lines.indexOf(headingAfter);
    assert.ok(beforeIndex > 0 && afterIndex > fence.end, `${chapter} section anchors`);
    assert.ok(fence.start > beforeIndex && fence.end < afterIndex, `${chapter} fence inside numbering section`);

    // Italic reading guide followed by a transfer prompt.
    const guide = lines[fence.end + 1];
    assert.ok(guide.startsWith("*读图说明：") && guide.endsWith("*"), `${chapter} italic guide`);
    assert.equal(isDiagramGuide(guide.replace(/^\*+/, ""), false), true);
    assert.equal(lines[fence.end + 2], "", `${chapter} blank line before transfer prompt`);
    const transfer = lines[fence.end + 3];
    assert.ok(transfer.startsWith("*换条件：") && transfer.endsWith("*"), `${chapter} italic transfer prompt`);
    assert.ok(transfer.includes("？"), `${chapter} transfer prompt asks a question`);
    assert.equal(lines[fence.end + 4], "", `${chapter} blank line after transfer prompt`);
    assert.equal(lines[fence.end + 5], headingAfter, `${chapter} next heading follows directly`);
    assert.deepEqual(parseScene(lines.slice(fence.start + 1, fence.end - 1).join("\n")), { scene, fallback: undefined });
    for (const text of [guide, transfer]) {
      assert.ok(!text.includes("/") || /\\mathrm|\\frac|\\dfrac/.test(text), `${chapter} prose uses LaTeX fractions`);
    }
    const snapshot = physicsSnapshot(scene, { book: PHYSICS_BOOK, chapter }, "zh");
    assert.ok(snapshot);
  }
});

test("scene components keep named exports, inline frame, local handles and no autoplay loops", () => {
  const dir = new URL("../../components/interactive/scenes/", import.meta.url);
  const dragSource = readFileSync(new URL("physics-drag.ts", dir), "utf8");
  assert.match(dragSource, /onPointerDown/);
  assert.match(dragSource, /setPointerCapture/);
  assert.match(dragSource, /onPointerCancel/);
  assert.match(dragSource, /onLostPointerCapture/);
  assert.match(dragSource, /event\.key === "Escape"/);
  assert.match(dragSource, /restore\(active\.start\)/);
  assert.match(dragSource, /release\(event\.pointerId\)/);
  assert.match(dragSource, /event\.pointerType === "mouse" && event\.button !== 0/);
  assert.match(dragSource, /active\.pointerId !== event\.pointerId/);
  assert.match(dragSource, /"scroll", markDirty, true/);
  assert.match(dragSource, /"resize", markDirty/);

  for (const { scene, component } of CASES) {
    const source = readFileSync(new URL(`${scene}.tsx`, dir), "utf8");
    assert.match(source, new RegExp(`export function ${component}\\(\\{ sceneId, onFirstFrame \\}: SceneComponentProps\\)`), scene);
    assert.match(source, /<InteractiveFrame/, scene);
    assert.match(source, /sceneId=\{sceneId\}/, scene);
    assert.match(source, /inline\b/, scene);
    assert.match(source, /stageHeight="auto"/, scene);
    assert.match(source, /<UiText\b/, scene);
    assert.match(source, /useUiLang\(\)/, scene);
    assert.match(source, /onFirstFrame\?\.\(\)/, scene);
    assert.match(source, /useSvgDrag</, scene);
    assert.match(source, /role="slider"/, scene);
    assert.match(source, /tabIndex=\{0\}/, scene);
    assert.match(source, /aria-valuetext=/, scene);
    assert.match(source, /type="range"/, scene);
    assert.match(source, /onChange=/, scene);
    assert.match(source, /onKeyDown=\{onHandleKeyDown\}/, scene);
    assert.match(source, /styles\.hit/, scene);
    assert.match(source, /onPointerUp=\{commitAnnouncement\}/, scene);
    // No autoplay loops, timers or heavy/private imports in client scene modules.
    assert.doesNotMatch(source, /requestAnimationFrame|setInterval|setTimeout|autoPlay|autoplay/, scene);
    assert.doesNotMatch(source, /visual-physics|scene-snapshots|content\/index|study-blocks|markdown|katex|highlight\.js/, scene);
  }
  const modelSources = ["motion-trace-model.ts", "work-area-model.ts", "slit-width-model.ts", "polarizer-angle-model.ts"].map((file) =>
    readFileSync(new URL(file, dir), "utf8"),
  );
  for (const source of modelSources) {
    assert.doesNotMatch(source, /document\.|window\.|from ["']react["']/, "models stay DOM-free");
  }
  const snapshotSource = readFileSync(new URL("../../lib/visual-physics.ts", import.meta.url), "utf8");
  assert.doesNotMatch(snapshotSource, /["']use client["']|from ["']react["']/);
  assert.match(snapshotSource, /export function physicsSnapshot\(scene: string, context: SceneContext, lang: string\): SceneSnapshot \| undefined/);
});
