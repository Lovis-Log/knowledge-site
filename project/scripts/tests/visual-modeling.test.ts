import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  LP_PRESETS,
  getLpPreset,
  isLpFeasible,
  lpChangeDirection,
  lpClipLine,
  lpHandlePoint,
  lpLineStatus,
  lpLinear,
  lpNormal,
  lpOptimum,
  lpPolygon,
  lpPresetForContext,
  lpRotateFromPointer,
  lpSlacks,
  lpSliderMaxZ,
  lpSnapLine,
  lpSupport,
  lpVertices,
  lpZ,
  type LpPoint,
  type LpPresetId,
} from "../../components/interactive/scenes/lp-support-model";
import {
  FIT_SAMPLE_CONFIG,
  fitClampSample,
  fitCurve,
  fitDuplicateX,
  fitLagrangeValue,
  fitLine,
  fitSummary,
  fitWithSample,
  type FitSample,
} from "../../components/interactive/scenes/fit-vs-interpolate-model";
import {
  LS_PRESETS,
  getLsPreset,
  lsChecks,
  lsClampIndices,
  lsClosedForm,
  lsDragLevel,
  lsDragSlope,
  lsIsOptimal,
  lsLine,
  lsOptimumIndices,
  lsPresetForContext,
  lsResiduals,
  lsSse,
  type LsPoint,
  type LsPreset,
} from "../../components/interactive/scenes/least-squares-model";
import { modelingSnapshot } from "../../lib/visual-modeling";
import { studyFences } from "../../lib/study-fences";
import { isDiagramGuide } from "../../lib/study-aids";
import { ServerMarkdown } from "../../components/server-markdown";
import type { SceneSnapshot } from "../../components/interactive/types";

const ROOT = resolve(process.cwd(), "..");
const SITE = resolve(ROOT, "Knowledge Site");
const PROJECT = process.cwd();

const close = (actual: number, expected: number, tolerance = 1e-9) => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
};

// ---------------------------------------------------------------------------
// lp-support model
// ---------------------------------------------------------------------------

test("lp-support: feasible polygons match the half-plane intersections", () => {
  assert.deepEqual(lpVertices("modeling"), [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 3 },
  ]);
  assert.deepEqual(lpVertices("bakery"), [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 3, y: 2 },
    { x: 0, y: 3 },
  ]);
  for (const id of ["modeling", "bakery"] as LpPresetId[]) {
    const polygon = lpPolygon(getLpPreset(id));
    assert.deepEqual(polygon, lpVertices(id));
    for (const point of polygon) assert.ok(isLpFeasible(id, point), `${id} vertex must be feasible`);
    assert.equal(isLpFeasible(id, { x: 4.01, y: 2.01 }), false);
    assert.equal(isLpFeasible(id, { x: -0.01, y: 0 }), false);
  }
});

test("lp-support: every direction finds the true support over feasible grid samples", () => {
  for (const id of ["modeling", "bakery"] as LpPresetId[]) {
    const vertices = lpVertices(id);
    for (let t10 = 1; t10 <= 30; t10 += 1) {
      const optimum = lpOptimum(id, t10);
      const support = lpSupport(id, t10);
      assert.equal(optimum.constant, support);
      close(optimum.k, support / 100);
      close(optimum.z, (LP_PRESETS[id].scale * support) / 100);
      for (const point of vertices) {
        assert.ok(lpLinear(t10, point) <= support);
      }
      for (const point of optimum.points) {
        assert.equal(lpLinear(t10, point), support);
        assert.ok(isLpFeasible(id, point));
      }
      const tied = vertices.filter(point => lpLinear(t10, point) === support);
      assert.equal(tied.length, optimum.points.length);
      // Independent brute-force check over a dense grid of feasible points.
      let gridMax = -Infinity;
      for (let x = 0; x <= 4.5; x += 0.25) {
        for (let y = 0; y <= 3.5; y += 0.25) {
          const point = { x, y };
          if (!isLpFeasible(id, point)) continue;
          gridMax = Math.max(gridMax, lpLinear(t10, point));
        }
      }
      assert.ok(gridMax <= support + 1e-9, `${id} t=${t10}: grid exceeds support`);
      if (optimum.kind === "vertex") {
        const vertex = optimum.points[0];
        assert.ok(Math.hypot(vertex.x, vertex.y) <= 5);
      }
    }
  }
});

test("lp-support: corner vs whole-edge optimum at the grid directions", () => {
  const cases: Array<{ id: LpPresetId; edgeT10: number[]; vertexT10: number[] }> = [
    { id: "modeling", edgeT10: [5, 20], vertexT10: [1, 10, 15, 30] },
    { id: "bakery", edgeT10: [5, 30], vertexT10: [1, 10, 15, 20, 25] },
  ];
  for (const { id, edgeT10, vertexT10 } of cases) {
    for (const t10 of edgeT10) assert.equal(lpOptimum(id, t10).kind, "edge", `${id} t=${t10}`);
    for (const t10 of vertexT10) assert.equal(lpOptimum(id, t10).kind, "vertex", `${id} t=${t10}`);
  }
  const def = lpOptimum("modeling", 10);
  assert.deepEqual(def.points, [{ x: 2, y: 2 }]);
  close(def.z, 4);
  assert.deepEqual(lpOptimum("modeling", 5).points, [{ x: 3, y: 0 }, { x: 2, y: 2 }]);
  close(lpOptimum("modeling", 5).z, 3);
  assert.deepEqual(lpOptimum("modeling", 20).points, [{ x: 2, y: 2 }, { x: 0, y: 3 }]);
  close(lpOptimum("modeling", 20).z, 6);
  const bakery = lpOptimum("bakery", 10);
  assert.deepEqual(bakery.points, [{ x: 3, y: 2 }]);
  close(bakery.z, 100);
});

test("lp-support: sliding, snapping, direction changes and pointer mapping", () => {
  for (const id of ["modeling", "bakery"] as LpPresetId[]) {
    for (const t10 of [1, 5, 10, 20, 30]) {
      const support = lpSupport(id, t10);
      const limit = support + 100;
      assert.equal(lpSnapLine(id, t10, -40), 0);
      assert.equal(lpSnapLine(id, t10, limit + 999), limit);
      assert.equal(lpSnapLine(id, t10, support + 2), support);
      assert.equal(lpSnapLine(id, t10, support + 40), support + 40);
      assert.equal(lpLineStatus(id, t10, support), "support");
      assert.equal(lpLineStatus(id, t10, support - 10), "below");
      assert.equal(lpLineStatus(id, t10, support + 10), "outside");
      close(lpSliderMaxZ(id, t10), lpZ(id, limit), 1e-9);
      close(lpZ(id, support), lpOptimum(id, t10).z);
    }
  }
  // Rotating while tangent keeps the line tangent; otherwise the offset is kept.
  const tangent = lpChangeDirection("modeling", 10, 400, 5);
  assert.deepEqual(tangent, { t10: 5, c: 300 });
  const free = lpChangeDirection("modeling", 10, 150, 5);
  assert.deepEqual(free, { t10: 5, c: 150 });
  const clampedT = lpChangeDirection("modeling", 10, 100, 99);
  assert.equal(clampedT.t10, 30);
  assert.equal(lpChangeDirection("bakery", 10, 500, 5).t10, 10);

  // Pointers: 45 degrees maps to t = 1; extreme angles clamp to [0.1, 3].
  const centre = { x: 0, y: 0 };
  assert.equal(lpRotateFromPointer("modeling", centre, { x: 1, y: 1 }), 10);
  assert.equal(lpRotateFromPointer("modeling", centre, { x: 1, y: 0 }), 1);
  assert.equal(lpRotateFromPointer("modeling", centre, { x: 1, y: 10 }), 30);
  assert.equal(lpRotateFromPointer("modeling", centre, { x: -1, y: 1 }), 30);
  assert.equal(lpRotateFromPointer("modeling", centre, { x: 1, y: -1 }), 1);
  assert.equal(lpRotateFromPointer("bakery", centre, { x: 1, y: 1 }), 10);

  // Handle lies on the line; clipping returns points on the line inside the box.
  const handle = lpHandlePoint(10, 400, { x: 1.25, y: 1.25 });
  close(100 * handle.x + 10 * 10 * handle.y, 400, 1e-6);
  const box = { xMin: -0.4, xMax: 4.92, yMin: -0.35, yMax: 3.68 };
  const segment = lpClipLine(10, 400, box);
  assert.ok(segment);
  for (const point of segment!) {
    close(100 * point.x + 10 * 10 * point.y, 400, 1e-6);
    assert.ok(point.x >= box.xMin - 1e-9 && point.x <= box.xMax + 1e-9);
    assert.ok(point.y >= box.yMin - 1e-9 && point.y <= box.yMax + 1e-9);
  }
  const normal = lpNormal(10);
  close(normal.x, Math.SQRT1_2, 1e-12);
  close(normal.y, Math.SQRT1_2, 1e-12);
});

test("lp-support: bakery slacks and dual certificate use the lecture's units", () => {
  const preset = LP_PRESETS.bakery;
  const optimum = lpOptimum("bakery", 10);
  const corner = optimum.points[0];
  assert.deepEqual(corner, { x: 3, y: 2 });
  assert.deepEqual(lpSlacks("bakery", corner), [
    { id: "eggs", value: 0 },
    { id: "sugar", value: 0 },
    { id: "flour", value: 10.5 },
  ]);
  const dual = preset.dual!;
  assert.deepEqual(dual.weights, [4, 8, 0]);
  assert.equal(dual.objective[0], 20);
  assert.equal(dual.objective[1], 20);
  const capacities = preset.constraints.map(constraint => constraint.rhs);
  assert.deepEqual(capacities, [9, 8, 15]);
  const coverage: [number, number] = [0, 0];
  preset.constraints.forEach((constraint, index) => {
    coverage[0] += constraint.a * dual.weights[index];
    coverage[1] += constraint.b * dual.weights[index];
  });
  assert.deepEqual(coverage, dual.coverage);
  assert.ok(coverage[0] >= dual.objective[0] && coverage[1] >= dual.objective[1]);
  const bound = capacities.reduce((sum, b, index) => sum + b * dual.weights[index], 0);
  assert.equal(bound, dual.bound);
  assert.equal(bound, 100);
  // Weak duality on every vertex in the same dollar units.
  for (const vertex of lpVertices("bakery")) {
    const value = 20 * vertex.x + 20 * vertex.y;
    assert.ok(value <= bound);
  }
  assert.equal(20 * corner.x + 20 * corner.y, bound);
  assert.equal(lpPresetForContext({ book: "python-math-modeling", chapter: "05-linear-programming" }), "modeling");
  assert.equal(
    lpPresetForContext({ book: "mit-discrete-applied-mathematics", chapter: "12-linear-programming" }),
    "bakery",
  );
  assert.equal(lpPresetForContext({ book: "mit-linear-algebra", chapter: "16-least-squares" }), undefined);
});

// ---------------------------------------------------------------------------
// fit-vs-interpolate model
// ---------------------------------------------------------------------------

function solveLinearSystem(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const a = matrix.map((row, index) => [...row, rhs[index]]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col];
    assert.ok(Math.abs(divisor) > 1e-12, "singular Vandermonde matrix");
    for (let k = col; k <= n; k += 1) a[col][k] /= divisor;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let k = col; k <= n; k += 1) a[row][k] -= factor * a[col][k];
    }
  }
  return a.map(row => row[n]);
}

function vandermondeCoefficients(points: readonly FitSample[]): number[] {
  const n = points.length;
  const matrix = points.map(point =>
    Array.from({ length: n }, (_, power) => point.x ** power),
  );
  return solveLinearSystem(matrix, points.map(point => point.y));
}

function evalPolynomial(coefficients: readonly number[], x: number): number {
  return coefficients.reduceRight((total, coefficient) => total * x + coefficient, 0);
}

test("fit-vs-interpolate: interpolation matches an independent Vandermonde solve", () => {
  const initial = FIT_SAMPLE_CONFIG.initial;
  const coefficients = vandermondeCoefficients(initial);
  for (const x of [0.5, 0.75, 1.25, 2.37, 3.5, 4.8, 5.25, 5.5]) {
    const value = fitLagrangeValue(initial, x);
    assert.ok(value !== undefined);
    close(value!, evalPolynomial(coefficients, x), 1e-7);
  }
  const summary = fitSummary(initial);
  assert.equal(summary.duplicate.duplicate, false);
  assert.ok(summary.interpolation);
  assert.equal(summary.interpolation!.order, 4);
  assert.ok(summary.interpolation!.maxNodeResidual < 1e-9);
  const fit = fitLine(initial);
  close(fit.b0, 2.15, 1e-12);
  close(fit.b1, 0.2, 1e-12);
  close(fit.sse, 0.225, 1e-12);
  assert.deepEqual(
    fit.residuals.map(value => Math.round(value * 100) / 100),
    [-0.1, 0.2, -0.25, 0.3, -0.15],
  );
  // Normal equations: residuals sum to zero and are orthogonal to x.
  close(fit.residuals.reduce((sum, value) => sum + value, 0), 0, 1e-12);
  close(
    fit.residuals.reduce((sum, value, index) => sum + value * initial[index].x, 0),
    0,
    1e-12,
  );
});

test("fit-vs-interpolate: repeated x coordinates disable interpolation but not fitting", () => {
  const config = FIT_SAMPLE_CONFIG;
  for (const repeated of [1, 2, 4, 5]) {
    const dragged = fitClampSample(config, repeated, 2.5);
    assert.equal(dragged.x, repeated);
    const points = fitWithSample(config, config.initial, dragged);
    const duplicates = fitDuplicateX(points);
    assert.equal(duplicates.duplicate, true);
    assert.deepEqual(duplicates.values, [repeated]);
    assert.equal(fitLagrangeValue(points, 3), undefined);
    assert.equal(fitCurve(points, config.domain.xMin, config.domain.xMax, 20), undefined);
    const summary = fitSummary(points);
    assert.equal(summary.interpolation, undefined);
    assert.ok(Number.isFinite(summary.fit.sse) && summary.fit.sse >= 0);
    assert.ok(summary.fit.residuals.every(Number.isFinite));
  }
  // Moving just off the repeated x restores a finite polynomial.
  const nearby = fitClampSample(config, 2.25, 2.5);
  assert.equal(fitDuplicateX(fitWithSample(config, config.initial, nearby)).duplicate, false);
  const curve = fitCurve(fitWithSample(config, config.initial, nearby), 0.5, 5.5, 40);
  assert.ok(curve && curve.length > 30);
  assert.ok(curve!.every(([, y]) => Number.isFinite(y)));
  // Clamp and snap to the 0.25 grid.
  assert.deepEqual(fitClampSample(config, -99, 99), { x: 0.75, y: 4.5 });
  assert.deepEqual(fitClampSample(config, 99, -99), { x: 5.25, y: 0.25 });
  assert.deepEqual(fitClampSample(config, 2.01, 2.37), { x: 2, y: 2.25 });
});

// ---------------------------------------------------------------------------
// least-squares model
// ---------------------------------------------------------------------------

test("least-squares: modelling slice reproduces the reference optimum and start", () => {
  const preset = LS_PRESETS.modeling;
  const optimum = lsClosedForm(preset.points);
  close(optimum.b0, 0.2, 1e-12);
  close(optimum.b1, 1.8, 1e-12);
  close(optimum.sse, 0.8, 1e-12);
  assert.deepEqual(lsOptimumIndices(preset), { i0: 4, i1: 36 });
  const optLine = lsLine(preset, 4, 36);
  close(optLine.b0, 0.2, 1e-12);
  close(optLine.b1, 1.8, 1e-12);
  assert.equal(lsIsOptimal(preset, 4, 36), true);
  assert.equal(lsIsOptimal(preset, 8, 28), false);
  const start = lsLine(preset, preset.defaultI0, preset.defaultI1);
  close(start.b0, 0.4, 1e-12);
  close(start.b1, 1.4, 1e-12);
  close(lsSse(preset.points, start.b0, start.b1), 7.4, 1e-9);
  assert.deepEqual(
    lsResiduals(preset.points, start.b0, start.b1).map(value => Math.round(value * 10) / 10),
    [0.2, 0.8, 0.4, 2, 1.6],
  );
  const checks = lsChecks(preset.points, optLine.b0, optLine.b1);
  close(checks.sumResidual, 0, 1e-9);
  close(checks.sumXResidual, 0, 1e-9);
  close(checks.gradient0, 0, 1e-9);
  close(checks.gradient1, 0, 1e-9);
  // Exhaustive grid check: no grid line beats the optimum.
  let best = { i0: 0, i1: 0, sse: Infinity };
  for (let i0 = preset.i0Min; i0 <= preset.i0Max; i0 += 1) {
    for (let i1 = preset.i1Min; i1 <= preset.i1Max; i1 += 1) {
      const line = lsLine(preset, i0, i1);
      const sse = lsSse(preset.points, line.b0, line.b1);
      if (sse < best.sse - 1e-12) best = { i0, i1, sse };
    }
  }
  assert.deepEqual({ i0: best.i0, i1: best.i1 }, { i0: 4, i1: 36 });
  close(best.sse, 0.8, 1e-9);
});

test("least-squares: MIT lecture residual is orthogonal to both design columns", () => {
  const preset = LS_PRESETS.la16;
  assert.deepEqual(preset.points, [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 2 }]);
  const optimum = lsClosedForm(preset.points);
  close(optimum.b0, 2 / 3, 1e-12);
  close(optimum.b1, 0.5, 1e-12);
  close(optimum.sse, 1 / 6, 1e-12);
  close(optimum.residuals[0], -1 / 6, 1e-12);
  close(optimum.residuals[1], 1 / 3, 1e-12);
  close(optimum.residuals[2], -1 / 6, 1e-12);
  assert.deepEqual(lsOptimumIndices(preset), { i0: 8, i1: 6 });
  const line = lsLine(preset, 8, 6);
  close(line.b0, 2 / 3, 1e-12);
  close(line.b1, 0.5, 1e-12);
  const checks = lsChecks(preset.points, line.b0, line.b1);
  close(checks.sumResidual, 0, 1e-9);
  close(checks.sumXResidual, 0, 1e-9);
  close(checks.sse, 1 / 6, 1e-9);
  // Explicit design matrix A = [[1,1],[1,2],[1,3]]: e·col1 and e·col2.
  const column1 = [1, 1, 1];
  const column2 = [1, 2, 3];
  const dot = (u: number[], v: number[]) => u.reduce((sum, value, index) => sum + value * v[index], 0);
  close(dot(checks.residuals, column1), 0, 1e-9);
  close(dot(checks.residuals, column2), 0, 1e-9);
  // Non-optimal line breaks both orthogonality checks.
  const off = lsLine(preset, 12, 0);
  close(off.b0, 1, 1e-12);
  close(off.b1, 0, 1e-12);
  const offChecks = lsChecks(preset.points, off.b0, off.b1);
  close(offChecks.sumResidual, 2, 1e-12);
  close(offChecks.sumXResidual, 5, 1e-12);
  assert.ok(Math.abs(offChecks.sumResidual) > 1e-6);
  // Exhaustive grid minimum.
  let best = { i0: 0, i1: 0, sse: Infinity };
  for (let i0 = preset.i0Min; i0 <= preset.i0Max; i0 += 1) {
    for (let i1 = preset.i1Min; i1 <= preset.i1Max; i1 += 1) {
      const candidate = lsLine(preset, i0, i1);
      const sse = lsSse(preset.points, candidate.b0, candidate.b1);
      if (sse < best.sse - 1e-12) best = { i0, i1, sse };
    }
  }
  assert.deepEqual({ i0: best.i0, i1: best.i1 }, { i0: 8, i1: 6 });
  close(best.sse, 1 / 6, 1e-9);
  assert.equal(lsPresetForContext({ book: "mit-linear-algebra", chapter: "16-least-squares" }), "la16");
  assert.equal(lsPresetForContext({ book: "python-math-modeling", chapter: "12-regression-analysis" }), "modeling");
  assert.equal(lsPresetForContext({ book: "mit-linear-algebra", chapter: "02-elimination" }), undefined);
});

test("least-squares: handle drags translate or pivot and clamp to the grid", () => {
  for (const preset of [LS_PRESETS.modeling, LS_PRESETS.la16] as LsPreset[]) {
    const optimum = lsOptimumIndices(preset);
    const base = lsLine(preset, optimum.i0, optimum.i1);
    const ya = base.b0 + base.b1 * preset.handleXa;
    // Level drag keeps the slope and moves the line to the pointer's height at xa.
    const shifted = lsDragLevel(preset, optimum.i0, optimum.i1, ya + 0.5, preset.handleXa);
    assert.equal(shifted.i1, optimum.i1);
    close(lsLine(preset, shifted.i0, shifted.i1).b0, base.b0 + 0.5, preset.step0 + 1e-9);
    // Slope drag keeps the point at xa fixed and aims at the pointer at xb.
    const target = ya + (base.b1 + 0.3) * (preset.handleXb - preset.handleXa);
    const tilted = lsDragSlope(preset, optimum.i0, optimum.i1, target, preset.handleXa, preset.handleXb);
    const tiltedLine = lsLine(preset, tilted.i0, tilted.i1);
    close(tiltedLine.b0 + tiltedLine.b1 * preset.handleXa, ya, preset.step0 + 1e-9);
    close(tiltedLine.b1, base.b1 + 0.3, preset.step1 + 1e-9);
    // Clamping at the slider ends.
    const low = lsDragLevel(preset, optimum.i0, optimum.i1, -100, preset.handleXa);
    assert.equal(low.i0, preset.i0Min);
    const high = lsDragLevel(preset, optimum.i0, optimum.i1, 100, preset.handleXa);
    assert.equal(high.i0, preset.i0Max);
    const steep = lsDragSlope(preset, optimum.i0, optimum.i1, 100, preset.handleXa, preset.handleXb);
    assert.equal(steep.i1, preset.i1Max);
    const flat = lsDragSlope(preset, optimum.i0, optimum.i1, -100, preset.handleXa, preset.handleXb);
    assert.equal(flat.i1, preset.i1Min);
    assert.deepEqual(lsClampIndices(preset, 9999, -9999), { i0: preset.i0Max, i1: preset.i1Min });
  }
});

// ---------------------------------------------------------------------------
// Server snapshot builder (same model, localised, bounded shape)
// ---------------------------------------------------------------------------

const CONTEXTS = [
  ["lp-support", { book: "python-math-modeling", chapter: "05-linear-programming" }, ["zh"]],
  ["fit-vs-interpolate", { book: "python-math-modeling", chapter: "07-interpolation-and-fitting" }, ["zh"]],
  ["least-squares", { book: "python-math-modeling", chapter: "12-regression-analysis" }, ["zh"]],
  ["lp-support", { book: "mit-discrete-applied-mathematics", chapter: "12-linear-programming" }, ["zh", "en"]],
  ["least-squares", { book: "mit-linear-algebra", chapter: "16-least-squares" }, ["zh", "en"]],
] as const;

test("modelingSnapshot: every target chapter gets a localised bounded outline from the same model", () => {
  for (const [scene, context, langs] of CONTEXTS) {
    for (const lang of langs) {
      const snapshot = modelingSnapshot(scene, context, lang);
      assert.ok(snapshot, `${scene} ${context.book}/${context.chapter} ${lang}`);
      assert.equal(snapshot!.scene, scene);
      assert.ok(snapshot!.title.length > 4);
      assert.ok(snapshot!.takeaway.length > 10);
      assert.ok(Array.isArray(snapshot!.rows));
      assert.ok(snapshot!.rows!.length >= 3);
      for (const row of snapshot!.rows!) {
        assert.ok(Array.isArray(row));
        assert.ok(row.length >= 2 && row.length <= 4, `row has ${row.length} columns`);
        for (const cell of row) {
          assert.equal(typeof cell, "string");
          assert.ok(cell.trim().length > 0);
          assert.ok(!/NaN|undefined|Infinity/.test(cell), `bad cell: ${cell}`);
        }
      }
    }
  }
  // Bilingual contexts genuinely localise the outline.
  const mitLpZh = modelingSnapshot("lp-support", CONTEXTS[3][1], "zh")!;
  const mitLpEn = modelingSnapshot("lp-support", CONTEXTS[3][1], "en")!;
  assert.notEqual(mitLpZh.title, mitLpEn.title);
  assert.notEqual(mitLpZh.rows![0][0], mitLpEn.rows![0][0]);
  const mitLsZh = modelingSnapshot("least-squares", CONTEXTS[4][1], "zh")!;
  const mitLsEn = modelingSnapshot("least-squares", CONTEXTS[4][1], "en")!;
  assert.notEqual(mitLsZh.title, mitLsEn.title);
  assert.notEqual(mitLsZh.takeaway, mitLsEn.takeaway);
});

test("modelingSnapshot: values agree with the model and reject mismatched chapters", () => {
  const lpModeling = modelingSnapshot("lp-support", CONTEXTS[0][1], "zh")!;
  const lpText = JSON.stringify(lpModeling);
  const def = lpOptimum("modeling", 10);
  const edge = lpOptimum("modeling", 5);
  const edge2 = lpOptimum("modeling", 20);
  assert.ok(lpText.includes(`(${def.points[0].x}, ${def.points[0].y})`));
  assert.ok(lpText.includes(`z* = ${def.z}`));
  assert.ok(lpText.includes(`z* = ${edge.z}`));
  assert.ok(lpText.includes(`z* = ${edge2.z}`));
  assert.ok(lpText.includes("整条边"));
  assert.ok(lpText.includes("松弛"));

  const lpBakery = modelingSnapshot("lp-support", CONTEXTS[3][1], "zh")!;
  const bakeryText = JSON.stringify(lpBakery);
  const corner = lpOptimum("bakery", 10);
  const slacks = lpSlacks("bakery", corner.points[0]);
  assert.ok(bakeryText.includes(`${corner.z} 美元`));
  assert.ok(bakeryText.includes(`${slacks.find(item => item.id === "flour")!.value} 杯`));
  assert.ok(bakeryText.includes("y = (4, 8, 0)"));
  assert.ok(bakeryText.includes("4×9 + 8×8 + 0×15 = 100 美元"));
  assert.ok(bakeryText.includes("对偶上界"));
  const lpBakeryEn = modelingSnapshot("lp-support", CONTEXTS[3][1], "en")!;
  assert.ok(JSON.stringify(lpBakeryEn).includes("$100"));
  assert.ok(JSON.stringify(lpBakeryEn).includes("10.5 cups"));

  const fit = modelingSnapshot("fit-vs-interpolate", CONTEXTS[1][1], "zh")!;
  const fitModel = fitLine(FIT_SAMPLE_CONFIG.initial);
  const fitText = JSON.stringify(fit);
  assert.ok(fitText.includes(`y = ${Number(fitModel.b0.toFixed(3))} + ${Number(fitModel.b1.toFixed(3))}x`));
  assert.ok(fitText.includes(`Σeᵢ² = ${Number(fitModel.sse.toFixed(3))}`));
  assert.ok(fitText.includes("节点最大 |残差| = 0"));
  assert.ok(fitText.includes("插值曲线不存在"));
  assert.ok(fitText.includes("横坐标重复"));

  const lsModel = modelingSnapshot("least-squares", CONTEXTS[2][1], "zh")!;
  const lsOpt = lsClosedForm(LS_PRESETS.modeling.points);
  const lsText = JSON.stringify(lsModel);
  assert.ok(lsText.includes("补充单变量切片"));
  assert.ok(lsText.includes("(0.2, 1.8)"));
  assert.ok(lsText.includes("Σeᵢ² = 0.8"));
  assert.ok(lsText.includes("Σeᵢ² = 7.4"));
  assert.ok(lsText.includes("不是点到直线的垂距"));
  assert.ok(lsText.includes(String(Number(lsOpt.b0.toFixed(3)))));
  const lsLecture = modelingSnapshot("least-squares", CONTEXTS[4][1], "zh")!;
  const lectureText = JSON.stringify(lsLecture);
  const lectureLine = lsLine(LS_PRESETS.la16, 8, 6);
  const lectureChecks = lsChecks(LS_PRESETS.la16.points, lectureLine.b0, lectureLine.b1);
  assert.ok(Math.abs(lectureChecks.sumResidual) < 1e-9);
  assert.ok(lectureText.includes("C = 2/3，D = 1/2"));
  assert.ok(lectureText.includes("(−1/6, 1/3, −1/6)"));
  assert.ok(lectureText.includes("e·(1,1,1) = 0"));
  assert.ok(lectureText.includes("e·(1,2,3) = 0"));
  assert.ok(lectureText.includes("Q = 1/6"));
  assert.ok(lectureText.includes("不是点到直线的垂距"));
  const lectureEn = JSON.stringify(modelingSnapshot("least-squares", CONTEXTS[4][1], "en")!);
  assert.ok(lectureEn.includes("not perpendicular distances"));
  assert.ok(lectureEn.includes("e·(1,2,3) = 0"));

  // Unknown/mismatched combinations return undefined.
  assert.equal(modelingSnapshot("unknown", CONTEXTS[0][1], "zh"), undefined);
  assert.equal(modelingSnapshot("lp-support", { book: "mit-linear-algebra", chapter: "16-least-squares" }, "zh"), undefined);
  assert.equal(modelingSnapshot("fit-vs-interpolate", { book: "python-math-modeling", chapter: "05-linear-programming" }, "zh"), undefined);
  assert.equal(modelingSnapshot("least-squares", { book: "python-math-modeling", chapter: "05-linear-programming" }, "zh"), undefined);
  assert.equal(modelingSnapshot("lp-support", { book: "campus-cpp-programming", chapter: "23-oj-final-review-02" }, "zh"), undefined);
});

// ---------------------------------------------------------------------------
// Content placement, caption adjacency and protected originals
// ---------------------------------------------------------------------------

interface TargetChapter {
  file: string;
  lang: "zh" | "en";
  scene: string;
  book: string;
  chapter: string;
  before: string;
  after: string;
  captionIncludes: string;
  protected: string[];
}

const TARGETS: TargetChapter[] = [
  {
    file: "专业课程/计算机科学/Python数学实验与建模/05 - 线性规划.zh.md",
    lang: "zh",
    scene: "lp-support",
    book: "python-math-modeling",
    chapter: "05-linear-programming",
    before: "### 5.1.2 解、可行域与基本定理",
    after: "### 5.1.3 可转化为线性规划的问题",
    captionIncludes: "最优解",
    protected: ["**定理 5.1**", "**单纯形法**（G. B. Dantzig，1947）"],
  },
  {
    file: "专业课程/计算机科学/Python数学实验与建模/07 - 插值与拟合.zh.md",
    lang: "zh",
    scene: "fit-vs-interpolate",
    book: "python-math-modeling",
    chapter: "07-interpolation-and-fitting",
    before: "## 插值与拟合的区别",
    after: "## 7.1 插值（原书 p.215–225）",
    captionIncludes: "横坐标",
    protected: ["**插值**：要求曲线**通过**全部给定点", "一句话记：**插值回答"],
  },
  {
    file: "专业课程/计算机科学/Python数学实验与建模/12 - 回归分析.zh.md",
    lang: "zh",
    scene: "least-squares",
    book: "python-math-modeling",
    chapter: "12-regression-analysis",
    before: "### 12.1.1 多元线性回归模型（p.369–372）",
    after: "**2. 回归方程和回归系数的检验。**",
    captionIncludes: "残差",
    protected: ["\\tag{12.11}", "\\boldsymbol X^{\\mathrm T}\\boldsymbol X\\boldsymbol\\beta=\\boldsymbol X^{\\mathrm T}\\boldsymbol Y"],
  },
  {
    file: "专业课程/数学/MIT Discrete Applied Mathematics/12 - linear-programming.zh.md",
    lang: "zh",
    scene: "lp-support",
    book: "mit-discrete-applied-mathematics",
    chapter: "12-linear-programming",
    before: "## 对偶：从约束组合得到上界",
    after: "## 弱对偶与强对偶",
    captionIncludes: "松弛量",
    protected: ["20x_1+20x_2\\le4\\cdot9+8\\cdot8=36+64=100", "**可行域。**"],
  },
  {
    file: "专业课程/数学/MIT Discrete Applied Mathematics/12 - linear-programming.en.md",
    lang: "en",
    scene: "lp-support",
    book: "mit-discrete-applied-mathematics",
    chapter: "12-linear-programming",
    before: "## Duality: upper bounds from combining constraints",
    after: "## Weak and strong duality",
    captionIncludes: "slack",
    protected: ["20x_1+20x_2\\le4\\cdot9+8\\cdot8=36+64=100", "**The feasible region.**"],
  },
  {
    file: "专业课程/数学/MIT Linear Algebra/16 - least-squares.zh.md",
    lang: "zh",
    scene: "least-squares",
    book: "mit-linear-algebra",
    chapter: "16-least-squares",
    before: "## 最小二乘的数值计算",
    after: "## 从微积分也能得到正规方程",
    captionIncludes: "竖直残差",
    protected: ["/images/pro-math/mit-la-least-squares-proj-zh.svg", "\\mathbf{e}\\cdot(1,1,1)"],
  },
  {
    file: "专业课程/数学/MIT Linear Algebra/16 - least-squares.en.md",
    lang: "en",
    scene: "least-squares",
    book: "mit-linear-algebra",
    chapter: "16-least-squares",
    before: "## Computing least squares",
    after: "## The normal equations from calculus",
    captionIncludes: "vertical residual",
    protected: ["/images/pro-math/mit-la-least-squares-proj-en.svg", "\\mathbf{e}\\cdot(1,1,1)"],
  },
];

test("chapters: one top-level interactive fence with an adjacent italic caption and testable question", () => {
  for (const target of TARGETS) {
    const body = readFileSync(resolve(SITE, target.file), "utf8");
    const lines = body.split(/\r?\n/);
    const fences = [...studyFences(lines)].filter(fence => fence.interactive);
    assert.equal(fences.length, 1, `${target.file}: expected exactly one interactive fence`);
    const fence = fences[0];
    assert.equal(lines[fence.start], "```interactive", `${target.file}: fence must start at column 0`);
    assert.equal(lines[fence.end - 1].trim(), "```");
    assert.deepEqual(fence.spec, { scene: target.scene, fallback: undefined });
    const blankBefore = fence.start > 0 && lines[fence.start - 1].trim() === "";
    const blankAfter = fence.end < lines.length && lines[fence.end].trim() === "";
    assert.ok(blankBefore, `${target.file}: blank line before fence`);
    assert.ok(blankAfter, `${target.file}: blank line after fence`);
    const captionLine = lines[fence.end + 1];
    assert.ok(captionLine, `${target.file}: caption line must follow the fence`);
    assert.equal(lines[fence.end + 2].trim(), "", `${target.file}: caption must be separated by a blank line`);
    assert.ok(captionLine.startsWith(target.lang === "en" ? "*Figure:" : "*读图说明："), `${target.file}: caption prefix`);
    assert.ok(captionLine.endsWith("*"), `${target.file}: italic caption must close`);
    assert.ok(captionLine.includes(target.lang === "en" ? "?" : "？"), `${target.file}: caption needs a testable question`);
    assert.ok(captionLine.includes(target.captionIncludes), `${target.file}: caption focus`);
    assert.ok(!/^\s/.test(captionLine), `${target.file}: caption must be top-level`);
    assert.equal(isDiagramGuide(captionLine.slice(1, -1), false), true, `${target.file}: caption must be recognised as a diagram guide`);
    // Placement stays inside the intended explanation section, outside quotes/folds.
    const fenceIndex = body.indexOf("```interactive");
    const beforeIndex = body.indexOf(target.before);
    const afterIndex = body.indexOf(target.after);
    assert.ok(beforeIndex >= 0 && afterIndex > beforeIndex, `${target.file}: section markers`);
    assert.ok(fenceIndex > beforeIndex && fenceIndex < afterIndex, `${target.file}: fence placement`);
    for (const protectedText of target.protected) {
      assert.ok(body.includes(protectedText), `${target.file}: protected text missing: ${protectedText}`);
    }
    // No duplicate declaration hidden in the same chapter.
    assert.equal(lines.filter(line => line === "```interactive").length, 1);
    // The same book/chapter/language yields a snapshot from the shared model builder.
    const snapshot = modelingSnapshot(target.scene, { book: target.book, chapter: target.chapter }, target.lang);
    assert.ok(snapshot, `${target.file}: snapshot must exist for the real chapter context`);
    assert.equal(snapshot!.scene, target.scene);
  }
});


test("chapters: server-rendered static layer carries the snapshot table and caption outside folds", async () => {
  const { Window } = await import("happy-dom");
  for (const target of TARGETS) {
    const body = readFileSync(resolve(SITE, target.file), "utf8");
    const context = { book: target.book, chapter: target.chapter };
    const snapshots: Record<string, SceneSnapshot> = {};
    for (const fence of studyFences(body.split(/\r?\n/))) {
      if (!fence.spec) continue;
      const snapshot = modelingSnapshot(fence.spec.scene, context, target.lang);
      if (!snapshot) continue;
      snapshots[[context.book, context.chapter, target.lang, fence.spec.scene, fence.start + 1].join(":")] = snapshot;
    }
    const html = renderToStaticMarkup(createElement(ServerMarkdown, {
      markdown: body,
      lang: target.lang,
      studyProfile: "pro-stem",
      sceneContext: context,
      sceneSnapshots: snapshots,
    }));
    const window = new Window();
    const div = window.document.createElement("div");
    div.innerHTML = html;
    const scenes = div.querySelectorAll(`[data-study-scene="${target.scene}"]`);
    assert.equal(scenes.length, 1, `${target.file}: one study scene`);
    const scene = scenes[0];
    assert.ok(!scene.closest('[data-fold-kind],[data-card-kind="question"]'), `${target.file}: scene stays outside folds`);
    const snapshot = modelingSnapshot(target.scene, context, target.lang)!;
    const still = scene.querySelector(".study-still");
    assert.ok(still, `${target.file}: static first frame`);
    // textContent concatenates the MathML numerator and denominator. Decode
    // their order before comparing the complete title, takeaway and each cell.
    for (const fraction of still.querySelectorAll("mfrac")) {
      assert.equal(fraction.children.length, 2);
      const [numerator, denominator] = fraction.children;
      assert.match(numerator.textContent, /^(?:\d+|t)$/);
      assert.match(denominator.textContent, /^[1-9]\d*$/);
      fraction.replaceWith(numerator.textContent + "/" + denominator.textContent);
    }
    assert.ok(still!.textContent?.includes(snapshot.title), `${target.file}: static title`);
    assert.ok(still!.textContent?.includes(snapshot.takeaway), `${target.file}: static takeaway`);
    const rows = still!.querySelectorAll("table tr");
    assert.equal(rows.length, snapshot.rows!.length, `${target.file}: static rows`);
    snapshot.rows!.forEach((row, index) => {
      const cells = [...rows[index].querySelectorAll("th,td")].map(cell => cell.textContent?.trim());
      assert.deepEqual(cells, row, `${target.file}: row ${index} cells`);
    });
    const caption = [...div.querySelectorAll("p")].find(paragraph => paragraph.textContent?.includes(target.captionIncludes));
    assert.ok(caption, `${target.file}: caption rendered`);
    assert.ok(!caption!.closest('[data-fold-kind],[data-card-kind="question"]'), `${target.file}: caption stays outside folds`);
    assert.ok(html.includes(`data-interactive-scene="${target.scene}"`) || html.includes("data-study-scene"), `${target.file}: scene markup`);
  }
});

// ---------------------------------------------------------------------------
// Static guardrails for the three client scenes and the server-only builder
// ---------------------------------------------------------------------------

const SCENES = [
  {
    id: "lp-support",
    component: "lp-support.tsx",
    model: "lp-support-model.ts",
    css: "lp-support.module.css",
    exportName: "LpSupportScene",
  },
  {
    id: "fit-vs-interpolate",
    component: "fit-vs-interpolate.tsx",
    model: "fit-vs-interpolate-model.ts",
    css: "fit-vs-interpolate.module.css",
    exportName: "FitVsInterpolateScene",
  },
  {
    id: "least-squares",
    component: "least-squares.tsx",
    model: "least-squares-model.ts",
    css: "least-squares.module.css",
    exportName: "LeastSquaresScene",
  },
];

test("scenes: required exports, inline responsive SVG, local drag/cancel, keyboard controls and no autoplay", () => {
  for (const scene of SCENES) {
    const dir = resolve(PROJECT, "components/interactive/scenes");
    const source = readFileSync(resolve(dir, scene.component), "utf8");
    assert.match(source, /^"use client";/);
    assert.ok(source.includes(`export function ${scene.exportName}(`), `${scene.component}: named export`);
    assert.ok(source.includes("<InteractiveFrame"), `${scene.component}: uses InteractiveFrame`);
    assert.ok(source.includes("inline"), `${scene.component}: inline frame`);
    assert.ok(source.includes('stageHeight="auto"'), `${scene.component}: auto stage height`);
    assert.ok(source.includes("<svg"), `${scene.component}: inline SVG`);
    assert.ok(source.includes("viewBox="), `${scene.component}: responsive viewBox`);
    assert.ok(source.includes("useUiLang"), `${scene.component}: bilingual UI language`);
    assert.ok(source.includes("onPointerDown") && source.includes("onPointerMove"));
    assert.ok(source.includes("onPointerUp") && source.includes("onPointerCancel"));
    assert.ok(source.includes("onLostPointerCapture"), `${scene.component}: lost capture guard`);
    assert.ok(source.includes("Escape"), `${scene.component}: Escape cancel`);
    assert.ok(source.includes('type="range"'), `${scene.component}: keyboard sliders`);
    assert.ok(source.includes("onFirstFrame"), `${scene.component}: first-frame handoff`);
    // No autoplay or animation loops.
    assert.ok(!/setInterval\s*\(/.test(source), `${scene.component}: no interval`);
    assert.ok(!/requestAnimationFrame\s*\(/.test(source), `${scene.component}: no autoplay loop`);
    assert.ok(!/autoplay/i.test(source), `${scene.component}: no autoplay`);
    assert.ok(source.includes(`from "./${scene.model.replace(/\.ts$/, "")}"`), `${scene.component}: imports its model`);
    // Client-side files never import server snapshots, content loaders or chapter bodies.
    for (const forbidden of ["visual-modeling", "scene-snapshots", "lib/notes", "../content", "@/content", "server-only"]) {
      assert.ok(!source.includes(forbidden), `${scene.component}: must not reference ${forbidden}`);
    }
    const modelSource = readFileSync(resolve(dir, scene.model), "utf8");
    assert.ok(!modelSource.startsWith('"use client"'), `${scene.model}: pure model has no client directive`);
    assert.ok(!modelSource.includes("react"), `${scene.model}: pure model does not import React`);
    for (const forbidden of ["visual-modeling", "scene-snapshots", "lib/notes", "../content", "@/content"]) {
      assert.ok(!modelSource.includes(forbidden), `${scene.model}: must not reference ${forbidden}`);
    }
    const css = readFileSync(resolve(dir, scene.css), "utf8");
    assert.ok(css.includes("container-type: inline-size"), `${scene.css}: container queries`);
    assert.ok(css.includes("font-size: 1rem"), `${scene.css}: 16px narrow-screen readouts`);
    assert.ok(css.includes("touch-action: pan-y pinch-zoom"), `${scene.css}: blank-area vertical scroll`);
    assert.ok(css.includes("touch-action: none"), `${scene.css}: local handle touch capture`);
  }
});

test("server builder stays out of client bundles and imports only pure models", () => {
  const source = readFileSync(resolve(PROJECT, "lib/visual-modeling.ts"), "utf8");
  assert.ok(!source.includes('"use client"'));
  assert.ok(!/\bfrom\s+["']react["']/.test(source));
  assert.ok(!/from\s+["'][^"']+\.tsx["']/.test(source));
  assert.ok(source.includes("export function modelingSnapshot("));
  assert.match(source, /import type \{ SceneContext, SceneSnapshot \}/);
  const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map(match => match[1]);
  for (const specifier of imports) {
    assert.ok(
      specifier === "../components/interactive/types" || specifier.endsWith("-model"),
      `visual-modeling imports unexpected module: ${specifier}`,
    );
  }
  // Server-only builder must not leak into client-facing scene directories.
  for (const scene of SCENES) {
    const dir = resolve(PROJECT, "components/interactive/scenes");
    for (const file of [scene.component, scene.model]) {
      assert.ok(!readFileSync(resolve(dir, file), "utf8").includes("modelingSnapshot"));
    }
  }
  // Client scenes keep chapter-specific answers out of shared JS: no chapter prose import.
  const clientText = SCENES.map(scene =>
    readFileSync(resolve(PROJECT, "components/interactive/scenes", scene.component), "utf8"),
  ).join("\n");
  for (const forbidden of ["Knowledge Site", "参考答案", "原书范围"]) {
    assert.ok(!clientText.includes(forbidden), `client scenes must not embed chapter prose: ${forbidden}`);
  }
});
