import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BASIS_SCENE_ID,
  JENNIFER_BASIS,
  JENNIFER_INITIAL_UNITS,
  SIMILARITY_INITIAL,
  TEXTBOOK_B,
  TEXTBOOK_INITIAL,
  clampBasisVector,
  clampSimilarityProbe,
  clampSimilarityVector,
  fmtMatrix,
  fmtNumber,
  fmtThird,
  fmtThirdVec,
  fmtVec,
  jenniferFromPoint,
  jenniferReadout,
  jenniferRoundTrip,
  matApply,
  matDet,
  matFromCols,
  matInverse,
  matRows,
  resolveBasisVariant,
  rotateVector,
  similarityReadout,
  textbookReadout,
  vecEq,
  type Mat2,
  type Vec2,
} from "../../components/interactive/scenes/basis-coordinates-model";
import {
  DOT_B,
  DOT_INITIAL_A,
  DOT_SCENE_ID,
  DUAL_U,
  DUAL_W,
  clampDotA,
  clampDualLength,
  dotAngleDeg,
  dotSupportsLang,
  dualLengthFromPoint,
  dualityReadout,
  projectOn,
  resolveDotVariant,
  rotateDotATo,
} from "../../components/interactive/scenes/dot-projection-model";
import {
  QUADRIC_PRESETS,
  QUADRIC_SCENE_ID,
  clampQuadricZ,
  quadricCompare,
  quadricSection,
} from "../../components/interactive/scenes/quadric-slices-model";
import { geometrySnapshot } from "../../lib/visual-geometry";

const REPO_ROOT = resolve(process.cwd(), "..");

// ---------- models: independent reference values and boundaries ----------

test("basis textbook: A y = b, standard basis, dependent and zero vectors", () => {
  const initial = textbookReadout(TEXTBOOK_INITIAL, TEXTBOOK_B);
  assert.equal(initial.dependent, false);
  assert.equal(initial.det, 1);
  assert.deepEqual(initial.coords, [-1, 3]);
  assert.ok(vecEq(matApply(initial.matrix, initial.coords!), TEXTBOOK_B));
  assert.deepEqual(matRows(initial.matrix), [[1, 1], [0, 1]]);

  const standard = textbookReadout({ b1: [1, 0], b2: [0, 1] });
  assert.deepEqual(standard.coords, [2, 3]);

  const dependent = textbookReadout({ b1: [1, 0], b2: [2, 0] });
  assert.equal(dependent.dependent, true);
  assert.equal(dependent.det, 0);
  assert.equal(dependent.coords, null);
  assert.equal(dependent.inverse, null);

  assert.equal(textbookReadout({ b1: [0, 0], b2: [0, 1] }).dependent, true);

  // Solve a grid of snapped bases and verify recomposition.
  for (let ax = -2; ax <= 2; ax += 1) {
    for (let bx = -2; bx <= 2; bx += 1) {
      const state = { b1: [ax / 2, 0] as Vec2, b2: [bx / 2, 1] as Vec2 };
      const r = textbookReadout(state);
      if (r.dependent) {
        assert.equal(r.coords, null);
        assert.equal(r.det, 0);
      } else {
        assert.ok(vecEq(matApply(r.matrix, r.coords!), TEXTBOOK_B, 1e-9));
      }
    }
  }

  // Dragging snaps to a half-unit grid and never accepts the zero vector.
  assert.deepEqual(clampBasisVector([2.2, -1.3], [1, 1]), [2, -1.5]);
  assert.deepEqual(clampBasisVector([0.1, -0.1], [1, 0]), [1, 0]);
  assert.deepEqual(clampBasisVector([9, 9], [1, 0]), [2.5, 2.5]);

  // Rotating b2 onto the x-axis makes the pair dependent even with floating-point sin/cos.
  const rotated = { b1: [1, 0] as Vec2, b2: rotateVector([1, 1], -45) };
  assert.ok(Math.abs(rotated.b2[1]) < 1e-12);
  assert.equal(textbookReadout(rotated).dependent, true);
  assert.equal(textbookReadout(rotated).det, 0);
});

test("basis jennifer: A c = x and A⁻¹ x = c round-trip exactly on the third lattice", () => {
  const start = jenniferReadout(JENNIFER_INITIAL_UNITS);
  assert.equal(fmtThirdVec(start.units), "(5/3, 1/3)");
  assert.equal(fmtThirdVec(start.xNumerators), "(3, 2)");
  assert.ok(vecEq(start.x, [3, 2], 1e-12));
  assert.equal(start.roundTrip, true);
  assert.deepEqual(start.backUnits, [5, 1]);

  const lecture = jenniferReadout([-3, 6]);
  assert.equal(fmtThird(-3), "−1");
  assert.equal(fmtThird(6), "2");
  assert.equal(fmtThirdVec(lecture.xNumerators), "(−4, 1)");
  assert.ok(vecEq(lecture.x, [-4, 1], 1e-12));

  assert.equal(matDet(matFromCols(JENNIFER_BASIS[0], JENNIFER_BASIS[1])), 3);
  const inv = matInverse(matFromCols(JENNIFER_BASIS[0], JENNIFER_BASIS[1]))!;
  assert.ok(vecEq(matApply(inv, [3, 2]), [5 / 3, 1 / 3], 1e-12));

  for (let u1 = -6; u1 <= 6; u1++) {
    for (let u2 = -6; u2 <= 6; u2++) {
      const r = jenniferReadout([u1, u2]);
      assert.equal(r.roundTrip, true);
      const { x, back, error } = jenniferRoundTrip([u1 / 3, u2 / 3]);
      assert.ok(error < 1e-12);
      assert.ok(Math.abs(x[0] - r.x[0]) < 1e-12 && Math.abs(x[1] - r.x[1]) < 1e-12);
      assert.ok(Math.abs(back[0] - u1 / 3) < 1e-12 && Math.abs(back[1] - u2 / 3) < 1e-12);
    }
  }

  // Dragging in the plane snaps to her coordinate lattice (thirds) and clamps to the box.
  assert.deepEqual(jenniferFromPoint([3, 2]), [5, 1]);
  assert.deepEqual(jenniferFromPoint([3.1, 2.05]), [5, 1]);
  assert.deepEqual(jenniferFromPoint([-4, 1]), [-3, 6]);
  assert.deepEqual(jenniferFromPoint([9, 9]), [6, 6]);
  assert.deepEqual(jenniferFromPoint([-9, -9]), [-6, -6]);
});

test("basis similarity: B = M⁻¹AM preserves trace and determinant, both routes agree", () => {
  const eigen = similarityReadout(SIMILARITY_INITIAL);
  assert.equal(eigen.dependent, false);
  assert.deepEqual(matRows(eigen.B!), [[4, 0], [0, 2]]);
  assert.ok(vecEq(eigen.vNew!, [0.5, 0.5], 1e-12));
  assert.ok(vecEq(eigen.route1New!, [2, 1], 1e-12));
  assert.ok(vecEq(eigen.route1Old!, [3, 1], 1e-12));
  assert.ok(vecEq(eigen.route2New!, [2, 1], 1e-12));
  assert.ok(vecEq(eigen.Av, [3, 1], 1e-12));
  assert.equal(eigen.match, true);

  const standard = similarityReadout({ w1: [1, 0], w2: [0, 1], v: [1, 0] });
  assert.deepEqual(matRows(standard.B!), matRows({ a: 3, b: 1, c: 1, d: 3 }));
  const skew = similarityReadout({ w1: [1, 0], w2: [1, 1], v: [1, 0] });
  assert.deepEqual(matRows(skew.B!), [[2, 0], [1, 4]]);

  const dependent = similarityReadout({ w1: [1, 1], w2: [2, 2], v: [1, 0] });
  assert.equal(dependent.dependent, true);
  assert.equal(dependent.B, null);
  assert.equal(dependent.Minv, null);
  assert.equal(dependent.match, null);

  assert.deepEqual(clampSimilarityVector([1.2, 0.1], [1, 1]), [1, 0]);
  assert.deepEqual(clampSimilarityVector([0, 0], [1, 1]), [1, 1]);
  assert.deepEqual(clampSimilarityVector([9, -9], [1, 0]), [2.5, -2.5]);
  assert.deepEqual(clampSimilarityProbe([0.7, -0.4]), [0.5, -0.5]);

  const probes: Vec2[] = [
    [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1],
    [-0.5, 0.5], [0.5, 0.5],
  ];
  let validCases = 0;
  for (let a = -2; a <= 2; a++) {
    for (let b = -2; b <= 2; b++) {
      for (let c = -2; c <= 2; c++) {
        for (let d = -2; d <= 2; d++) {
          const w1: Vec2 = [a, b];
          const w2: Vec2 = [c, d];
          if (Math.hypot(a, b) < 0.5 || Math.hypot(c, d) < 0.5) continue;
          const det = a * d - b * c;
          for (const v of probes) {
            const r = similarityReadout({ w1, w2, v });
            if (det === 0) {
              assert.equal(r.dependent, true);
              assert.equal(r.B, null);
              assert.equal(r.match, null);
              continue;
            }
            validCases++;
            assert.equal(r.dependent, false);
            const B = r.B!;
            // Similar matrices keep trace 6 and determinant 8 for A = [[3, 1], [1, 3]].
            assert.ok(Math.abs(B.a + B.d - 6) < 1e-9, `trace drift: ${fmtMatrix(B, 6)}`);
            assert.ok(Math.abs(matDet(B) - 8) < 1e-9, `det drift: ${fmtMatrix(B, 6)}`);
            assert.equal(r.match, true);
            assert.ok(vecEq(r.route1New!, r.route2New!, 1e-9));
            assert.ok(vecEq(r.route1Old!, r.Av, 1e-9));
            // M⁻¹ A v equals B (M⁻¹ v) directly.
            const avNew = matApply(matInverse(matFromCols(w1, w2))!, r.Av);
            assert.ok(vecEq(avNew, r.route1New!, 1e-9));
          }
        }
      }
    }
  }
  assert.ok(validCases > 1000);
});

test("dot textbook: directed projection flips sign at obtuse angles while length stays non-negative", () => {
  const acute = projectOn([2, 2], DOT_B);
  assert.ok(acute.valid);
  assert.ok(Math.abs(acute.thetaDeg! - 45) < 1e-9);
  assert.equal(acute.projection, 2);
  assert.equal(acute.length, 2);
  assert.equal(acute.dot, 6);
  assert.equal(acute.sign, "positive");
  assert.equal(acute.angleKind, "acute");
  assert.ok(vecEq(acute.unit, [1, 0]));
  assert.ok(vecEq(acute.foot, [2, 0]));

  const right = projectOn([0, 2], DOT_B);
  assert.ok(right.valid);
  assert.equal(right.thetaDeg, 90);
  assert.equal(right.projection, 0);
  assert.equal(right.length, 0);
  assert.equal(right.dot, 0);
  assert.equal(right.sign, "zero");
  assert.equal(right.angleKind, "right");
  assert.ok(vecEq(right.foot, [0, 0]));

  const obtuse = projectOn([-2, 2], DOT_B);
  assert.ok(obtuse.valid);
  assert.ok(Math.abs(obtuse.thetaDeg! - 135) < 1e-9);
  assert.equal(obtuse.projection, -2);
  assert.equal(obtuse.length, 2);
  assert.equal(obtuse.dot, -6);
  assert.equal(obtuse.sign, "negative");
  assert.equal(obtuse.angleKind, "obtuse");
  assert.ok(vecEq(obtuse.foot, [-2, 0]));

  const zeroDirection = projectOn([2, 2], [0, 0]);
  assert.equal(zeroDirection.valid, false);

  // Generic direction b = (3, 4): dot = |b| · Π_b a and |Π| ≤ |a|.
  const generic = projectOn([1, 2], [3, 4]);
  assert.ok(generic.valid);
  assert.ok(Math.abs(generic.dot - 11) < 1e-12);
  assert.ok(Math.abs(generic.projection - 2.2) < 1e-12);
  assert.ok(Math.abs(generic.dot - generic.bLength * generic.projection) < 1e-12);
  assert.ok(generic.length <= generic.aLength + 1e-9);
  assert.ok(vecEq(generic.foot, [1.32, 1.76], 1e-12));

  for (let x = -2.5; x <= 2.5; x += 0.25) {
    for (let y = -2.5; y <= 2.5; y += 0.25) {
      if (Math.hypot(x, y) < 0.5) continue;
      const r = projectOn([x, y], DOT_B);
      assert.ok(r.valid);
      assert.ok(Math.abs(r.dot - 3 * r.projection) < 1e-9);
      assert.ok(r.length >= 0);
      assert.equal(r.length, Math.abs(r.projection));
    }
  }

  assert.deepEqual(clampDotA([0.1, -0.1], [2, 2]), [2, 2]);
  assert.deepEqual(clampDotA([9, 9], [1, 0]), [2.5, 2.5]);
  const rotated = rotateDotATo([2, 2], 90);
  assert.ok(Math.abs(dotAngleDeg(rotated) - 90) < 1e-9);
  assert.ok(Math.abs(Math.hypot(rotated[0], rotated[1]) - Math.hypot(2, 2)) < 1e-9);
});

test("dot duality: unit-direction projection is constant while dot product scales with |v|", () => {
  const base = dualityReadout(3);
  assert.equal(base.length, 3);
  assert.ok(vecEq(base.v, [1.8, 2.4], 1e-9));
  assert.equal(base.projection, 3);
  assert.equal(base.dot, 9);
  assert.ok(vecEq(base.foot, [1.8, 2.4], 1e-9));
  assert.ok(Math.abs(base.u[0] - 3 / 5) < 1e-12 && Math.abs(base.u[1] - 4 / 5) < 1e-12);
  assert.ok(Math.abs(Math.hypot(DUAL_U[0], DUAL_U[1]) - 1) < 1e-12);
  assert.deepEqual(DUAL_W, [5, 0]);

  for (const length of [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]) {
    const r = dualityReadout(length);
    assert.equal(r.projection, 3);
    assert.ok(Math.abs(r.dot - 3 * length) < 1e-9);
    assert.ok(vecEq(r.foot, [1.8, 2.4], 1e-9));
    assert.ok(Math.abs(r.v[0] * DUAL_W[0] + r.v[1] * DUAL_W[1] - r.dot) < 1e-9);
    const unit = [r.v[0] / length, r.v[1] / length] as const;
    assert.ok(Math.abs(unit[0] * DUAL_W[0] + unit[1] * DUAL_W[1] - 3) < 1e-9);
    assert.ok(Math.abs(r.v[0] - length * DUAL_U[0]) < 1e-9);
    assert.ok(Math.abs(r.v[1] - length * DUAL_U[1]) < 1e-9);
  }
  // At |v| = 1 the dot product equals the directed projection.
  assert.equal(dualityReadout(1).dot, 3);
  assert.equal(dualityReadout(1).projection, 3);
  assert.equal(clampDualLength(9), 5);
  assert.equal(clampDualLength(0.1), 0.5);
  assert.equal(clampDualLength(2.24), 2);
  assert.equal(dualLengthFromPoint([1, 2]), 2);
  assert.equal(dualLengthFromPoint([9, 9]), 5);
  assert.equal(dualLengthFromPoint([-9, -9]), 0.5);
});

test("quadric slices: one-sheet always ellipse; two-sheet empty, point and ellipse thresholds", () => {
  const waist = quadricSection("one-sheet", 0);
  assert.equal(waist.kind, "ellipse");
  if (waist.kind === "ellipse") {
    assert.equal(waist.rx, 1);
    assert.equal(waist.ry, 1);
  }
  const high = quadricSection("one-sheet", 1);
  assert.equal(high.kind, "ellipse");
  if (high.kind === "ellipse") {
    assert.ok(Math.abs(high.rx - Math.SQRT2) < 1e-12);
    assert.ok(Math.abs(high.ry - Math.SQRT2) < 1e-12);
  }
  assert.equal(quadricSection("one-sheet", -2).kind, "ellipse");

  assert.equal(quadricSection("two-sheet", 0).kind, "empty");
  assert.equal(quadricSection("two-sheet", 0.5).kind, "empty");
  assert.equal(quadricSection("two-sheet", 0.999).kind, "empty");
  const pointUp = quadricSection("two-sheet", 1);
  assert.deepEqual(pointUp, { kind: "point", z: 1 });
  const pointDown = quadricSection("two-sheet", -1);
  assert.deepEqual(pointDown, { kind: "point", z: -1 });
  const above = quadricSection("two-sheet", 1.5);
  assert.equal(above.kind, "ellipse");
  if (above.kind === "ellipse") {
    assert.ok(Math.abs(above.rx - Math.sqrt(1.25)) < 1e-12);
    assert.ok(Math.abs(above.ry - Math.sqrt(1.25)) < 1e-12);
  }
  assert.equal(quadricSection("two-sheet", 1.000001).kind, "ellipse");

  // Reflection symmetry z ↔ −z for the one-sheet sections.
  for (const z of [0.3, 0.7, 1.2, 2]) {
    const positive = quadricSection("one-sheet", z);
    const negative = quadricSection("one-sheet", -z);
    assert.equal(positive.kind, "ellipse");
    assert.equal(negative.kind, "ellipse");
    if (positive.kind === "ellipse" && negative.kind === "ellipse") {
      assert.ok(Math.abs(positive.rx - negative.rx) < 1e-12);
    }
  }

  // General semiaxes (a = 2, b = 3, c = 4) at z = 5: scale = √(25/16 − 1) = 3/4.
  const general = quadricSection("two-sheet", 5, { a: 2, b: 3, c: 4 });
  assert.equal(general.kind, "ellipse");
  if (general.kind === "ellipse") {
    assert.ok(Math.abs(general.rx - 1.5) < 1e-12);
    assert.ok(Math.abs(general.ry - 2.25) < 1e-12);
  }
  assert.equal(quadricSection("two-sheet", 3.9, { c: 4 }).kind, "empty");
  assert.deepEqual(quadricSection("two-sheet", 4, { c: 4 }), { kind: "point", z: 4 });
  assert.throws(() => quadricSection("one-sheet", 0, { a: 0 }), RangeError);

  assert.deepEqual(QUADRIC_PRESETS.map((p) => p.z), [0, 0.5, 1, 1.5]);
  assert.equal(clampQuadricZ(5), 2);
  assert.equal(clampQuadricZ(-3), -2);
  assert.equal(clampQuadricZ(1.04), 1);
  const compare = quadricCompare(1);
  assert.equal(compare.one.kind, "ellipse");
  assert.equal(compare.two.kind, "point");
});

// ---------- geometrySnapshot contract ----------

const POSITIONS: readonly {
  scene: string;
  book: string;
  chapter: string;
  langs: readonly ("zh" | "en")[];
  must: readonly string[];
}[] = [
  {
    scene: BASIS_SCENE_ID,
    book: "campus-linear-algebra-analytic-geometry",
    chapter: "4-4-bases-and-coordinates",
    langs: ["zh"],
    must: ["(−1, 3)", "(2, 3)", "det A"],
  },
  {
    scene: BASIS_SCENE_ID,
    book: "3b1b-essence-of-linear-algebra",
    chapter: "13-change-of-basis",
    langs: ["zh", "en"],
    must: ["(3, 2)", "(5/3, 1/3)", "(2, 1)"],
  },
  {
    scene: BASIS_SCENE_ID,
    book: "mit-linear-algebra",
    chapter: "31-change-of-basis",
    langs: ["zh", "en"],
    must: ["[[4, 0], [0, 2]]", "(2, 1)", "(3, 1)"],
  },
  {
    scene: DOT_SCENE_ID,
    book: "campus-linear-algebra-analytic-geometry",
    chapter: "3-2-dot-cross-and-mixed-products",
    langs: ["zh"],
    must: ["45°", "+2", "6", "3 × 2"],
  },
  {
    scene: DOT_SCENE_ID,
    book: "3b1b-essence-of-linear-algebra",
    chapter: "09-dot-products-and-duality",
    langs: ["zh", "en"],
    must: ["(3/5, 4/5)", "(1.8, 2.4)", "3", "9"],
  },
  {
    scene: QUADRIC_SCENE_ID,
    book: "campus-linear-algebra-analytic-geometry",
    chapter: "6-4-quadric-surfaces",
    langs: ["zh"],
    must: ["空截面", "退化点 (0, 0, 1)", "√2", "√1.25"],
  },
];

test("geometrySnapshot: every target position returns model-true, localized rows", () => {
  for (const position of POSITIONS) {
    const context = { book: position.book, chapter: position.chapter };
    const zh = geometrySnapshot(position.scene, context, "zh");
    const en = geometrySnapshot(position.scene, context, "en");
    assert.ok(zh, `missing zh snapshot: ${position.scene} @ ${position.chapter}`);
    assert.ok(position.langs.includes("en") ? en : en === undefined);
    for (const lang of ["zh", "en"] as const) {
      if (!position.langs.includes(lang)) continue;
      const snap = geometrySnapshot(position.scene, context, lang)!;
      assert.equal(snap.scene, position.scene);
      assert.equal(typeof snap.title, "string");
      assert.ok(snap.title.trim().length > 0);
      assert.ok((snap.takeaway ?? "").trim().length > 10);
      assert.ok(Array.isArray(snap.rows) && snap.rows.length >= 3 && snap.rows.length <= 6);
      for (const row of snap.rows) {
        assert.ok(row.length >= 2 && row.length <= 4, `row exceeds 4 columns: ${row.join(" | ")}`);
        assert.ok(row[0].trim().length > 0, "row name missing");
        for (const cell of row) assert.ok(cell.trim().length > 0, "empty cell");
      }
      const flat = [snap.title, snap.takeaway ?? "", ...snap.rows.flat()].join(" ");
      for (const needle of position.must) {
        assert.ok(flat.includes(needle), `${position.scene}/${position.chapter}/${lang} missing ${needle}`);
      }
      if (lang === "en") assert.ok(!/[\u3000-\u303f\uff00-\uffef\u4e00-\u9fff]/.test(flat), `English snapshot contains CJK: ${flat}`);
    }
    if (position.langs.includes("en")) {
      assert.notEqual(zh!.title, en!.title);
      assert.notEqual(zh!.takeaway, en!.takeaway);
    }
  }
});

test("geometrySnapshot: rejects unknown scenes, contexts and unsupported languages", () => {
  const la = { book: "campus-linear-algebra-analytic-geometry", chapter: "4-4-bases-and-coordinates" };
  const mit = { book: "mit-linear-algebra", chapter: "31-change-of-basis" };
  const quadric = { book: "campus-linear-algebra-analytic-geometry", chapter: "6-4-quadric-surfaces" };
  const dot = { book: "campus-linear-algebra-analytic-geometry", chapter: "3-2-dot-cross-and-mixed-products" };
  assert.equal(geometrySnapshot("basis-coordinates", la, "en"), undefined);
  assert.equal(geometrySnapshot("dot-projection", dot, "en"), undefined);
  assert.equal(geometrySnapshot("quadric-slices", quadric, "en"), undefined);
  assert.equal(geometrySnapshot("basis-coordinates", mit, "fr"), undefined);
  assert.equal(geometrySnapshot("unknown-scene", mit, "zh"), undefined);
  assert.equal(geometrySnapshot("basis-coordinates", { book: "mit-linear-algebra", chapter: "01-geometry-of-equations" }, "zh"), undefined);
  assert.equal(geometrySnapshot("basis-coordinates", { book: "3b1b-essence-of-linear-algebra", chapter: "13-change-of-basis" }, "zh")?.scene, "basis-coordinates");
  assert.equal(geometrySnapshot("dot-projection", { book: "3b1b-essence-of-linear-algebra", chapter: "09-dot-products-and-duality" }, "zh")?.scene, "dot-projection");
});

test("scene context routing follows the real book/chapter keys", () => {
  assert.equal(resolveBasisVariant({ book: "campus-linear-algebra-analytic-geometry", chapter: "4-4-bases-and-coordinates" }), "textbook");
  assert.equal(resolveBasisVariant({ book: "3b1b-essence-of-linear-algebra", chapter: "13-change-of-basis" }), "jennifer");
  assert.equal(resolveBasisVariant({ book: "mit-linear-algebra", chapter: "31-change-of-basis" }), "similarity");
  assert.equal(resolveBasisVariant({ book: "mit-linear-algebra", chapter: "02-elimination" }), undefined);
  assert.equal(resolveBasisVariant(undefined), undefined);
  assert.equal(resolveBasisVariant({ book: "constructor", chapter: "toString" }), undefined);

  assert.equal(resolveDotVariant({ book: "campus-linear-algebra-analytic-geometry", chapter: "3-2-dot-cross-and-mixed-products" }), "textbook");
  assert.equal(resolveDotVariant({ book: "3b1b-essence-of-linear-algebra", chapter: "09-dot-products-and-duality" }), "duality");
  assert.equal(resolveDotVariant({ book: "3b1b-essence-of-linear-algebra", chapter: "13-change-of-basis" }), undefined);
  assert.equal(resolveDotVariant(undefined), undefined);

  assert.equal(dotSupportsLang("textbook", "zh"), true);
  assert.equal(dotSupportsLang("textbook", "en"), false);
  assert.equal(dotSupportsLang("duality", "en"), true);
});

test("snapshot rows agree with live initial readouts from the same models", () => {
  const fmt = (v: Vec2) => fmtVec(v);
  const t = geometrySnapshot(BASIS_SCENE_ID, { book: "campus-linear-algebra-analytic-geometry", chapter: "4-4-bases-and-coordinates" }, "zh")!;
  const tRows = t.rows!;
  const tr = textbookReadout(TEXTBOOK_INITIAL);
  assert.ok(tRows.some((row) => row.includes(fmt(tr.coords!))));
  assert.ok(tRows.some((row) => row.includes(fmt(tr.b))));

  const j = geometrySnapshot(BASIS_SCENE_ID, { book: "3b1b-essence-of-linear-algebra", chapter: "13-change-of-basis" }, "zh")!;
  const jRows = j.rows!;
  const jr = jenniferReadout(JENNIFER_INITIAL_UNITS);
  assert.ok(jRows.some((row) => row.includes(fmtThirdVec(jr.units))));
  assert.ok(j.takeaway!.includes("(3, 2)"));
  assert.ok(jRows.some((row) => row.includes(fmtThirdVec(jr.xNumerators))));

  const s = geometrySnapshot(BASIS_SCENE_ID, { book: "mit-linear-algebra", chapter: "31-change-of-basis" }, "zh")!;
  const sRows = s.rows!;
  const sr = similarityReadout(SIMILARITY_INITIAL);
  assert.ok(sRows.some((row) => row.includes(fmtMatrix(sr.B!))));
  assert.ok(sRows.some((row) => row.some((cell) => cell.includes(fmt(sr.route1New!)) && cell.includes(fmt(sr.route2New!)))));
  assert.ok(sRows.some((row) => row.some((cell) => cell.includes("(3, 1)"))));
  assert.equal(sr.route1New![0], sr.route2New![0]);
  assert.equal(sr.route1New![1], sr.route2New![1]);
  assert.ok(sr.Av[0] === 3 && sr.Av[1] === 1);

  const d = geometrySnapshot(DOT_SCENE_ID, { book: "campus-linear-algebra-analytic-geometry", chapter: "3-2-dot-cross-and-mixed-products" }, "zh")!;
  const dr = projectOn(DOT_INITIAL_A, DOT_B);
  assert.ok(dr.valid);
  const dFlat = d.rows!.flat().join(" ");
  assert.ok(dFlat.includes(fmtNumber(dr.thetaDeg!, 1) + "°"));
  assert.ok(dFlat.includes("+" + fmtNumber(dr.projection)));
  assert.ok(dFlat.includes("45°（锐角）"));

  const du = geometrySnapshot(DOT_SCENE_ID, { book: "3b1b-essence-of-linear-algebra", chapter: "09-dot-products-and-duality" }, "zh")!;
  const duFlat = du.rows!.flat().join(" ");
  assert.ok(duFlat.includes(fmtVec(dualityReadout(3).v)));
  assert.ok(duFlat.includes("9"));
});

// ---------- real chapter fences and captions ----------

const CHAPTERS = [
  {
    file: "校内课程/线性代数与解析几何/17 - 4-4-bases-and-coordinates.zh.md",
    scene: "basis-coordinates",
    book: "campus-linear-algebra-analytic-geometry",
    chapter: "4-4-bases-and-coordinates",
    lang: "zh",
    caption: "读图说明：",
    images: [
      "/images/math-la2/17-same-vector-two-bases.svg",
      "/images/math-la2/17-basis-and-coordinate-transform.svg",
      "/images/math-la2/17-axes-rotation-geometry.svg",
    ],
  },
  {
    file: "校内课程/线性代数与解析几何/11 - 3-2-dot-cross-and-mixed-products.zh.md",
    scene: "dot-projection",
    book: "campus-linear-algebra-analytic-geometry",
    chapter: "3-2-dot-cross-and-mixed-products",
    lang: "zh",
    caption: "读图说明：",
    images: [
      "/images/math-la2/11-dot-product-work-proj.svg",
      "/images/math-la2/11-cross-product-geometry.svg",
      "/images/math-la2/11-triangle-area-example.svg",
      "/images/math-la2/11-mixed-product-volume.svg",
    ],
  },
  {
    file: "校内课程/线性代数与解析几何/26 - 6-4-quadric-surfaces.zh.md",
    scene: "quadric-slices",
    book: "campus-linear-algebra-analytic-geometry",
    chapter: "6-4-quadric-surfaces",
    lang: "zh",
    caption: "读图说明：",
    images: [
      "/course-materials/campus-linear-algebra-analytic-geometry/figures/ellipsoid.webp",
      "/course-materials/campus-linear-algebra-analytic-geometry/figures/paraboloid.webp",
      "/course-materials/campus-linear-algebra-analytic-geometry/figures/saddle.webp",
      "/course-materials/campus-linear-algebra-analytic-geometry/figures/one-sheet.webp",
      "/images/math-la3/26-saddle-traces-analysis-zh.svg",
      "/images/math-la3/26-one-vs-two-sheet-hyperboloids-zh.svg",
      "/course-materials/campus-linear-algebra-analytic-geometry/figures/cone.webp",
      "/images/math-la3/26-quadric-reduction-example-4-1-zh.svg",
      "/images/math-la3/26-quadric-classification-map-zh.svg",
    ],
  },
  {
    file: "专业课程/数学/3B1B Essence of Linear Algebra/13 - change-of-basis.zh.md",
    scene: "basis-coordinates",
    book: "3b1b-essence-of-linear-algebra",
    chapter: "13-change-of-basis",
    lang: "zh",
    caption: "读图说明：",
    images: ["/images/pro-math/3b1b-la-change-of-basis-zh.svg"],
  },
  {
    file: "专业课程/数学/3B1B Essence of Linear Algebra/13 - change-of-basis.en.md",
    scene: "basis-coordinates",
    book: "3b1b-essence-of-linear-algebra",
    chapter: "13-change-of-basis",
    lang: "en",
    caption: "Reading guide:",
    images: ["/images/pro-math/3b1b-la-change-of-basis-en.svg"],
  },
  {
    file: "专业课程/数学/MIT Linear Algebra/31 - change-of-basis.zh.md",
    scene: "basis-coordinates",
    book: "mit-linear-algebra",
    chapter: "31-change-of-basis",
    lang: "zh",
    caption: "读图说明：",
    images: [],
  },
  {
    file: "专业课程/数学/MIT Linear Algebra/31 - change-of-basis.en.md",
    scene: "basis-coordinates",
    book: "mit-linear-algebra",
    chapter: "31-change-of-basis",
    lang: "en",
    caption: "Reading guide:",
    images: [],
  },
  {
    file: "专业课程/数学/3B1B Essence of Linear Algebra/09 - dot-products-and-duality.zh.md",
    scene: "dot-projection",
    book: "3b1b-essence-of-linear-algebra",
    chapter: "09-dot-products-and-duality",
    lang: "zh",
    caption: "读图说明：",
    images: ["/images/pro-math/3b1b-la-dot-duality-zh.svg"],
  },
  {
    file: "专业课程/数学/3B1B Essence of Linear Algebra/09 - dot-products-and-duality.en.md",
    scene: "dot-projection",
    book: "3b1b-essence-of-linear-algebra",
    chapter: "09-dot-products-and-duality",
    lang: "en",
    caption: "Reading guide:",
    images: ["/images/pro-math/3b1b-la-dot-duality-en.svg"],
  },
] as const;

test("target chapters declare one top-level interactive fence with a reading guide and transfer question", () => {
  for (const item of CHAPTERS) {
    const path = resolve(REPO_ROOT, "Knowledge Site", item.file);
    const raw = readFileSync(path, "utf8");
    const lines = raw.split(/\r?\n/);
    // The opening fence must be at column 0 and not inside a blockquote or a fold.
    const openings: number[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (/^```interactive\s*$/.test(lines[i])) openings.push(i);
    }
    assert.equal(openings.length, 1, `${item.file}: expected exactly one interactive fence`);
    const start = openings[0];
    assert.equal(lines[start + 1].trim(), `scene: ${item.scene}`);
    assert.match(lines[start + 2], /^```\s*$/);
    assert.equal(lines.slice(start + 1, start + 2).join("\n").includes("script:"), false);
    // Blank line, then the italic caption directly after the fence.
    assert.equal(lines[start + 3].trim(), "");
    const caption = lines[start + 4].trim();
    assert.ok(caption.startsWith(`*${item.caption}`), `${item.file}: caption must start with *${item.caption}`);
    assert.ok(caption.endsWith("*"), `${item.file}: caption must be one italic paragraph`);
    assert.match(caption, /[？?]/, `${item.file}: caption must end with a transfer question`);
    // Blank line after caption, then ordinary content.
    assert.equal(lines[start + 5].trim(), "");

    const snap = geometrySnapshot(item.scene, { book: item.book, chapter: item.chapter }, item.lang);
    assert.ok(snap, `snapshot missing for ${item.file}`);
    assert.ok(raw.includes("scene: " + item.scene));

    for (const image of item.images) {
      assert.ok(raw.includes(image), `${item.file}: existing image ${image} must be preserved`);
    }
  }
});

test("scene modules keep named exports, inline auto-stage frames and stay free of private content", () => {
  const scenes = [
    { id: "basis-coordinates", component: "BasisCoordinatesScene", model: "basis-coordinates-model.ts", reuse: true },
    { id: "dot-projection", component: "DotProjectionScene", model: "dot-projection-model.ts", reuse: true },
    { id: "quadric-slices", component: "QuadricSlicesScene", model: "quadric-slices-model.ts", reuse: false },
  ];
  for (const scene of scenes) {
    const dir = resolve(process.cwd(), "components/interactive/scenes");
    const src = readFileSync(resolve(dir, scene.id + ".tsx"), "utf8");
    assert.match(src, /^"use client";/, scene.id);
    assert.ok(src.includes(`export function ${scene.component}(`), `${scene.id} must export ${scene.component}`);
    assert.ok(src.includes("SceneComponentProps"), scene.id);
    const frames = src.split("<InteractiveFrame").length - 1;
    assert.ok(frames >= 1, `${scene.id} must render InteractiveFrame`);
    const inlineAuto = src.match(/<InteractiveFrame[\s\S]{0,420}?inline[\s\S]{0,160}?stageHeight="auto"/g) ?? [];
    assert.equal(inlineAuto.length, frames, `${scene.id}: every frame must be inline with stageHeight="auto"`);
    if (scene.reuse) assert.ok(src.includes("sceneContext"), `${scene.id} must resolve reuse presets from sceneContext`);
    assert.ok(!/lib\/scene-snapshots|question-index|Knowledge Site|geometrySnapshot/.test(src), `${scene.id} must not import server snapshots`);
    const model = readFileSync(resolve(dir, scene.model), "utf8");
    assert.ok(!/^"use client"/m.test(model), `${scene.model} must be a pure shared model`);
    assert.ok(!/from ["'](?:react|next|@\/)/.test(model), `${scene.model} must stay free of UI/Next imports`);
  }
  const library = readFileSync(resolve(process.cwd(), "lib/visual-geometry.ts"), "utf8");
  assert.ok(!/^"use client"/m.test(library), "visual-geometry.ts is server-only and must not be a client module");
  assert.ok(library.includes("export function geometrySnapshot(scene: string, context: SceneContext, lang: string): SceneSnapshot | undefined"));
  assert.ok(!/fetch\(|react|next\//.test(library.replace(/\/\/.*$/gm, "")), "geometrySnapshot stays a pure function");
});

test("fence placement keeps existing explanation sections before the new interactive block", () => {
  const placements: Array<{ file: string; after: string; before: string }> = [
    {
      file: "校内课程/线性代数与解析几何/17 - 4-4-bases-and-coordinates.zh.md",
      after: "是两个可逆矩阵之积，可逆。反过来，若 $A$ 可逆，$(\\alpha)A$ 的列也线性无关，确实构成基。",
      before: "## 三、坐标变换公式",
    },
    {
      file: "校内课程/线性代数与解析几何/11 - 3-2-dot-cross-and-mixed-products.zh.md",
      after: "*图：a·b = |a||b|cos θ = a₁b₁+a₂b₂+a₃b₃；内积相等只保证投影相同，不保证向量相等。*",
      before: "### 内积的性质",
    },
    {
      file: "校内课程/线性代数与解析几何/26 - 6-4-quadric-surfaces.zh.md",
      after: "*图：左：右端 +1 连通且含两族直母线（双直纹面）；右：右端 −1 在 |z| < c 形成空带、分成上下两叶。*",
      before: "## 椭圆锥面",
    },
    {
      file: "专业课程/数学/3B1B Essence of Linear Algebra/13 - change-of-basis.zh.md",
      after: "具体说：如果我们把她的坐标 $(\\dfrac{5}{3},\\dfrac{1}{3})$ 直接当成我们的坐标来读，会得到一个错误的箭头；这个矩阵把它纠正成她真正指的那个箭头。",
      before: "## 从我们的语言翻译成她的",
    },
    {
      file: "专业课程/数学/3B1B Essence of Linear Algebra/13 - change-of-basis.en.md",
      after: "Concretely: if we read her coordinates $(\\dfrac{5}{3},\\dfrac{1}{3})$ as if they were ours, we get the wrong arrow; this matrix corrects it into the arrow she intended.",
      before: "## From our language into hers",
    },
    {
      file: "专业课程/数学/MIT Linear Algebra/31 - change-of-basis.zh.md",
      after: "> 对图像压缩而言，特征向量基理论上最优，但求一个 $512^2$ 维矩阵的特征向量代价太高。实际做法是选一个「足够好且算得快」的基，例如小波或傅里叶。",
      before: "## 常见误区",
    },
    {
      file: "专业课程/数学/MIT Linear Algebra/31 - change-of-basis.en.md",
      after: "> For image compression, the eigenvector basis would be optimal in theory, but finding eigenvectors of a $512^2$-dimensional matrix is far too expensive. Practice chooses a basis that is good enough and fast, such as wavelets or Fourier.",
      before: "## Common mistakes",
    },
    {
      file: "专业课程/数学/3B1B Essence of Linear Algebra/09 - dot-products-and-duality.zh.md",
      after: "*图：点积的几何投影与 $1\\times2$ 矩阵的对偶是同一件事——与 $\\hat{u}$ 做点积，就是读出 $v$ 在斜数轴上的落点。*",
      before: "## 对偶",
    },
    {
      file: "专业课程/数学/3B1B Essence of Linear Algebra/09 - dot-products-and-duality.en.md",
      after: "*Figure: the geometric projection and the $1\\times2$ matrix are the same thing — dotting with $\\hat{u}$ is just reading $v$'s landing on the tilted number line.*",
      before: "## Duality",
    },
  ];
  for (const { file, after, before } of placements) {
    const raw = readFileSync(resolve(REPO_ROOT, "Knowledge Site", file), "utf8");
    const afterIndex = raw.indexOf(after);
    const fenceIndex = raw.indexOf("```interactive");
    const beforeIndex = raw.indexOf(before, fenceIndex >= 0 ? fenceIndex : 0);
    assert.ok(afterIndex >= 0, `${file}: anchor text not found`);
    assert.ok(fenceIndex > afterIndex, `${file}: fence must come after the explanation anchor`);
    assert.ok(beforeIndex > fenceIndex, `${file}: fence must come before the next section`);
  }
});
