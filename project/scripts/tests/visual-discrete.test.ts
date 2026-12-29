import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseScene } from "../../lib/study-blocks";
import { studyFences } from "../../lib/study-fences";
import { discreteSnapshot } from "../../lib/visual-discrete";
import {
  LOGIC_PRESETS,
  assignmentText,
  buildLogicAnalysis,
  classifyLogicValues,
  getLogicPreset,
  logicPresetsFor,
  toggleLogicBit,
} from "../../components/interactive/scenes/logic-counterexample-model";
import {
  CLOSURE_PRESETS,
  booleanProduct,
  closureTrace,
  edgeText,
  transitiveClosureMatrix,
  type ClosureTrace,
} from "../../components/interactive/scenes/relation-closure-model";
import {
  ROW_LABELS,
  applyReductionChoice,
  canonicalChoice,
  determinantOfPreset,
  getRowPreset,
  initialReduction,
  isReductionDone,
  rat,
  ratAdd,
  ratCompareAbs,
  ratDiv,
  ratEq,
  ratIsZero,
  ratMul,
  ratSub,
  ratToText,
  reductionChoices,
  reductionStatus,
  rowOpLabel,
  rowPresetsFor,
  rowVariableNames,
  walkReduction,
  type Rat,
  type ReductionStatus,
  type RowReductionPresetGroup,
} from "../../components/interactive/scenes/row-reduction-model";

/* ------------------------------------------------------------------ logic */

function independentImplication(a: boolean, b: boolean): boolean {
  return !a || b;
}

test("logic counterexample model: truth tables, counterexample rows and converses", () => {
  const three = buildLogicAnalysis("p-implies-q-and-not-r");
  assert.equal(three.rows.length, 8);
  assert.deepEqual(three.rows.map(row => assignmentText(row.bits)), [
    "000", "001", "010", "011", "100", "101", "110", "111",
  ]);
  for (const row of three.rows) {
    const [p, q, r] = row.bits.map(Boolean);
    const consequent = q && !r;
    const main = independentImplication(p, consequent);
    const converse = independentImplication(consequent, p);
    assert.equal(Boolean(row.main), main);
    assert.equal(Boolean(row.converse), converse);
    assert.equal(row.counterexample, p && !consequent);
    assert.equal(row.converseCounterexample, consequent && !p);
    assert.deepEqual(row.parts, [Number(!r), Number(consequent)]);
  }
  assert.deepEqual(three.counterexamples.map(index => assignmentText(three.rows[index].bits)), ["100", "101", "111"]);
  assert.deepEqual(three.converseCounterexamples.map(index => assignmentText(three.rows[index].bits)), ["010"]);
  assert.equal(three.mainTrue, 5);
  assert.equal(three.classification, "satisfiable");

  const basic = buildLogicAnalysis("p-implies-q");
  assert.deepEqual(basic.counterexamples.map(index => assignmentText(basic.rows[index].bits)), ["10"]);
  assert.deepEqual(basic.converseCounterexamples.map(index => assignmentText(basic.rows[index].bits)), ["01"]);
  assert.equal(basic.mainTrue, 3);

  const negated = buildLogicAnalysis("not-p-implies-q");
  assert.deepEqual(negated.counterexamples.map(index => assignmentText(negated.rows[index].bits)), ["00"]);
  assert.deepEqual(negated.converseCounterexamples.map(index => assignmentText(negated.rows[index].bits)), ["11"]);

  const tautology = buildLogicAnalysis("pq-implies-p");
  assert.equal(tautology.rows.length, 4);
  assert.equal(tautology.mainTrue, 4);
  assert.equal(tautology.counterexamples.length, 0);
  assert.equal(tautology.classification, "tautology");
  assert.deepEqual(tautology.converseCounterexamples.map(index => assignmentText(tautology.rows[index].bits)), ["10"]);

  assert.equal(classifyLogicValues([1, 1, 1]), "tautology");
  assert.equal(classifyLogicValues([0, 0, 0]), "contradiction");
  assert.equal(classifyLogicValues([1, 0, 1]), "satisfiable");
  assert.throws(() => classifyLogicValues([]), RangeError);
  assert.equal(LOGIC_PRESETS.length, 4);
  for (const preset of LOGIC_PRESETS) {
    const analysis = buildLogicAnalysis(preset.id);
    assert.equal(analysis.rows.length, 2 ** preset.vars.length);
    assert.equal(analysis.preset.id, preset.id);
    assert.ok(analysis.mainTrue >= 1);
  }
  assert.equal(getLogicPreset("missing").id, LOGIC_PRESETS[0].id);
  assert.deepEqual(logicPresetsFor().defaultId, LOGIC_PRESETS[0].id);
});

test("logic counterexample model: toggling a variable flips exactly one bit and round-trips", () => {
  const preset = getLogicPreset("p-implies-q-and-not-r");
  for (let index = 0; index < 8; index++) {
    for (let variable = 0; variable < 3; variable++) {
      const flipped = toggleLogicBit(preset, index, variable);
      const before = index.toString(2).padStart(3, "0");
      const after = flipped.toString(2).padStart(3, "0");
      for (let k = 0; k < 3; k++) {
        assert.equal(after[k] === before[k], k !== variable);
      }
      assert.equal(toggleLogicBit(preset, flipped, variable), index);
    }
  }
  assert.throws(() => toggleLogicBit(preset, 8, 0), RangeError);
  assert.throws(() => toggleLogicBit(preset, 0, 3), RangeError);
});

/* --------------------------------------------------------------- relation */

function reachabilityClosure(size: number, relation: readonly (readonly [number, number])[]): number[][] {
  // Independent Warshall implementation on the original relation.
  const matrix = Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
  for (const [from, to] of relation) matrix[from][to] = 1;
  const reach = matrix.map(row => row.slice());
  for (let k = 0; k < size; k++) {
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (reach[i][k] && reach[k][j]) reach[i][j] = 1;
      }
    }
  }
  return reach;
}

function assertClosureTrace(trace: ClosureTrace): void {
  const size = trace.preset.nodes.length;
  const first = trace.steps[0];
  const final = trace.steps[trace.steps.length - 1];
  assert.equal(first.round, 0);
  assert.equal(first.fixed, false);
  assert.equal(final.fixed, true);
  assert.equal(final.idempotent, true);
  assert.deepEqual(final.matrix, reachabilityClosure(size, trace.preset.relation));
  assert.deepEqual(transitiveClosureMatrix(final.matrix), final.matrix);
  // Minimal closure: every entry removed from the closure would break transitivity on the original relation.
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      if (final.matrix[i][j] !== 1) continue;
      if (first.matrix[i][j] === 1) continue;
      // A derived pair must have a chain of original edges.
      let frontier = [i];
      const seen = new Set(frontier);
      while (frontier.length) {
        const next: number[] = [];
        for (const node of frontier) {
          for (let to = 0; to < size; to++) {
            if (first.matrix[node][to] === 1 && !seen.has(to)) {
              seen.add(to);
              next.push(to);
            }
          }
        }
        frontier = next;
      }
      assert.ok(seen.has(j), `Derived pair (${i},${j}) lacks an original-edge path`);
    }
  }
  // Monotone steps with original edges preserved; new edges carry a witness present before the round.
  for (let index = 1; index < trace.steps.length; index++) {
    const previous = trace.steps[index - 1];
    const step = trace.steps[index];
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        assert.ok(step.matrix[i][j] >= previous.matrix[i][j]);
      }
    }
    for (const edge of step.newEdges) {
      assert.equal(edge.kind, "derived");
      assert.equal(edge.round, step.round);
      assert.equal(previous.matrix[edge.from][edge.to], 0);
      assert.equal(step.matrix[edge.from][edge.to], 1);
      assert.notEqual(edge.via, undefined);
      const via = edge.via!;
      assert.equal(previous.matrix[edge.from][via], 1);
      assert.equal(previous.matrix[via][edge.to], 1);
    }
    assert.equal(step.newEdges.length, step.edges.length - previous.edges.length);
    assert.equal(step.fixed, step.newEdges.length === 0);
    assert.equal(step.idempotent, JSON.stringify(transitiveClosureMatrix(step.matrix)) === JSON.stringify(step.matrix));
  }
  assert.equal(final.idempotent, true);
  for (const step of trace.steps) {
    for (const edge of step.edges) {
      const original = step.originalMatrix[edge.from][edge.to] === 1;
      assert.equal(edge.kind, original ? "original" : "derived");
      if (original) assert.equal(edge.round, 0);
      else assert.ok(edge.round >= 1);
      assert.equal(step.matrix[edge.from][edge.to], 1);
    }
    assert.equal(step.edges.length, step.matrix.flat().filter(Boolean).length);
  }
}

test("relation closure model: textbook example, cycle and matrix example traces", () => {
  const textbook = closureTrace(CLOSURE_PRESETS[0]);
  assert.equal(textbook.steps.length, 3);
  assert.deepEqual(textbook.steps[0].matrix, [[1, 1, 0], [1, 0, 0], [0, 1, 0]]);
  assert.deepEqual(textbook.steps[1].matrix, [[1, 1, 0], [1, 1, 0], [1, 1, 0]]);
  assert.deepEqual(textbook.steps[2].matrix, [[1, 1, 0], [1, 1, 0], [1, 1, 0]]);
  assert.deepEqual(textbook.steps[1].newEdges.map(edge => edgeText(edge, textbook.preset.nodes)), ["(2,2)", "(3,1)"]);
  assert.deepEqual(textbook.steps[1].newEdges.map(edge => edge.via), [0, 1]);
  assert.equal(textbook.steps[1].newEdges[0].kind, "derived");
  assert.equal(textbook.steps[0].edges.every(edge => edge.kind === "original"), true);
  assert.equal(textbook.steps[2].newEdges.length, 0);
  // (3,3) is never added.
  assert.equal(textbook.closureMatrix[2][2], 0);
  assert.equal(textbook.steps[2].idempotent, true);
  assert.equal(textbook.steps[0].idempotent, false);
  assertClosureTrace(textbook);

  const cycle = closureTrace(CLOSURE_PRESETS[1]);
  assert.deepEqual(cycle.steps.map(step => step.round), [0, 1, 2, 3]);
  assert.deepEqual(cycle.steps.map(step => step.newEdges.length), [0, 3, 3, 0]);
  assert.deepEqual(cycle.closureMatrix, [[1, 1, 1], [1, 1, 1], [1, 1, 1]]);
  assertClosureTrace(cycle);

  const matrix = closureTrace(CLOSURE_PRESETS[2]);
  assert.equal(matrix.steps.length, 3);
  assert.deepEqual(matrix.steps[1].newEdges.map(edge => edgeText(edge, matrix.preset.nodes)), ["(1,2)", "(3,3)"]);
  assert.deepEqual(matrix.closureMatrix, [[1, 1, 1], [0, 1, 0], [1, 1, 1]]);
  assertClosureTrace(matrix);
});

test("relation closure model: exhaustive 3-node relations match independent Warshall and stay idempotent", () => {
  const size = 3;
  const allPairs: [number, number][] = [];
  for (let from = 0; from < size; from++) {
    for (let to = 0; to < size; to++) allPairs.push([from, to]);
  }
  for (let mask = 0; mask < 1 << allPairs.length; mask++) {
    const relation = allPairs.filter((_, bit) => mask & (1 << bit));
    const trace = closureTrace({ id: `mask-${mask}`, nodes: ["1", "2", "3"], relation });
    const expected = reachabilityClosure(size, relation);
    assert.deepEqual(trace.closureMatrix, expected);
    assert.equal(trace.steps[trace.steps.length - 1].fixed, true);
    assert.deepEqual(transitiveClosureMatrix(expected), expected);
    // Re-running the closure on the closed relation reproduces it exactly.
    const again = closureTrace({
      id: `again-${mask}`,
      nodes: ["1", "2", "3"],
      relation: expected.flatMap((row, from) => row.map((value, to) => (value ? ([from, to] as [number, number]) : null)).filter(Boolean) as [number, number][]),
    });
    assert.equal(again.steps.length, 2);
    assert.deepEqual(again.closureMatrix, expected);
    assert.equal(again.steps[1].newEdges.length, 0);
  }
});

test("relation closure model: boolean matrix helpers", () => {
  const left = [[1, 1, 0], [1, 0, 0], [0, 1, 0]];
  const squared = booleanProduct(left, left);
  assert.deepEqual(squared, [[1, 1, 0], [1, 1, 0], [1, 0, 0]]);
  assert.deepEqual(transitiveClosureMatrix([[0, 0, 0], [0, 0, 0], [0, 0, 0]]), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  assert.throws(() => booleanProduct([[1]], [[1, 0]]), RangeError);
});

/* ---------------------------------------------------------- row reduction */

type Matrix3 = number[][];

function det3(matrix: Matrix3): number {
  const [a, b, c] = matrix[0];
  const [d, e, f] = matrix[1];
  const [g, h, i] = matrix[2];
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

function minorDet3(matrix: Matrix3, rows: number[], cols: number[]): number {
  const [a, b, c] = [matrix[rows[0]][cols[0]], matrix[rows[0]][cols[1]], matrix[rows[0]][cols[2]]];
  const [d, e, f] = [matrix[rows[1]][cols[0]], matrix[rows[1]][cols[1]], matrix[rows[1]][cols[2]]];
  const [g, h, i] = [matrix[rows[2]][cols[0]], matrix[rows[2]][cols[1]], matrix[rows[2]][cols[2]]];
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

function rankInteger(matrix: number[][], columns: number): number {
  if (columns >= 3) {
    for (const cols of columns === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]) {
      if (minorDet3(matrix, [0, 1, 2], cols) !== 0) return 3;
    }
  }
  for (let r1 = 0; r1 < 3; r1++) {
    for (let r2 = r1 + 1; r2 < 3; r2++) {
      for (let c1 = 0; c1 < columns; c1++) {
        for (let c2 = c1 + 1; c2 < columns; c2++) {
          if (matrix[r1][c1] * matrix[r2][c2] - matrix[r1][c2] * matrix[r2][c1] !== 0) return 2;
        }
      }
    }
  }
  for (let r = 0; r < 3; r++) for (let c = 0; c < columns; c++) if (matrix[r][c] !== 0) return 1;
  return 0;
}

function cramerSolution(matrix: Matrix3, rhs: number[]): number[] {
  const det = det3(matrix);
  return [0, 1, 2].map(column => {
    const replaced = matrix.map((row, r) => row.map((value, c) => (c === column ? rhs[r] : value)));
    return det3(replaced) / det;
  });
}

function integerMatrix(matrix: readonly (readonly Rat[])[]): number[][] {
  return matrix.map(row => row.map(value => {
    assert.equal(value.d, 1, "Expected an integral canonical state");
    return value.n;
  }));
}

test("row reduction model: exact rational arithmetic and validation", () => {
  assert.deepEqual(rat(6, -4), { n: -3, d: 2 });
  assert.deepEqual(rat(0, 5), { n: 0, d: 1 });
  assert.equal(ratToText(rat(5, 2)), "5/2");
  assert.equal(ratToText(rat(-3)), "-3");
  assert.equal(ratEq(ratAdd(rat(1, 3), rat(2, 3)), rat(1)), true);
  assert.equal(ratEq(ratSub(rat(1, 2), rat(1, 3)), rat(1, 6)), true);
  assert.equal(ratEq(ratMul(rat(2, 3), rat(9, 4)), rat(3, 2)), true);
  assert.equal(ratEq(ratDiv(rat(2, 3), rat(4, 5)), rat(5, 6)), true);
  assert.equal(ratIsZero(rat(0, 7)), true);
  assert.equal(ratCompareAbs(rat(-1, 2), rat(2, 3)) < 0, true);
  assert.equal(ratCompareAbs(rat(-3), rat(1)) > 0, true);
  assert.throws(() => rat(1, 0), RangeError);
  assert.throws(() => ratDiv(rat(1), rat(0)), RangeError);
  assert.throws(() => rat(0.5), RangeError);
  assert.throws(() => initialReduction({ id: "bad", matrix: [[1, 2, 3]] }), RangeError);
  assert.throws(() => initialReduction({ id: "bad", matrix: [[1, 2, 3, 4], [1, 2, 3, 4]] }), RangeError);
  assert.throws(() => initialReduction({ id: "bad", matrix: [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3]] }), RangeError);
});

type WalkExpectation = {
  ctx: { book: string; chapter: string };
  group: "mit" | "campus";
  presetId: string;
  swaps: number;
  pivots: string[];
  kind: "unique" | "none";
  solution?: string[];
  det?: string;
  rankA: number;
  rankAug: number;
  finalMatrix: string[];
  ops: string[];
};

const WALK_EXPECTATIONS: WalkExpectation[] = [
  {
    ctx: { book: "mit-linear-algebra", chapter: "02-elimination" },
    group: "mit",
    presetId: "lecture",
    swaps: 0,
    pivots: ["1", "2", "5"],
    kind: "unique",
    solution: ["2", "1", "-2"],
    det: "10",
    rankA: 3,
    rankAug: 3,
    finalMatrix: ["1 2 1 2", "0 2 -2 6", "0 0 5 -10"],
    ops: ["eliminate-1", "advance", "eliminate-2", "advance", "advance"],
  },
  {
    ctx: { book: "mit-linear-algebra", chapter: "02-elimination" },
    group: "mit",
    presetId: "swap-eight",
    swaps: 1,
    pivots: ["1", "4", "-2"],
    kind: "unique",
    solution: ["5/2", "5/4", "-3"],
    det: "8",
    rankA: 3,
    rankAug: 3,
    finalMatrix: ["1 2 1 2", "0 4 1 2", "0 0 -2 6"],
    ops: ["eliminate-1", "advance", "swap-2", "advance", "advance"],
  },
  {
    ctx: { book: "mit-linear-algebra", chapter: "02-elimination" },
    group: "mit",
    presetId: "singular",
    swaps: 0,
    pivots: ["1", "2"],
    kind: "none",
    det: "0",
    rankA: 2,
    rankAug: 3,
    finalMatrix: ["1 2 1 2", "0 2 -2 6", "0 0 0 -10"],
    ops: ["eliminate-1", "advance", "eliminate-2", "advance", "advance"],
  },
  {
    ctx: { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" },
    group: "campus",
    presetId: "example-1",
    swaps: 2,
    pivots: ["1", "1", "3"],
    kind: "unique",
    solution: ["19", "-5", "-2"],
    det: "3",
    rankA: 3,
    rankAug: 3,
    finalMatrix: ["1 2 4 1", "0 1 -3 1", "0 0 3 -6"],
    ops: ["swap-1", "eliminate-1", "eliminate-2", "advance", "swap-2", "eliminate-2", "advance", "advance"],
  },
  {
    ctx: { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" },
    group: "campus",
    presetId: "example-1-1",
    swaps: 1,
    pivots: ["2", "2", "1"],
    kind: "unique",
    solution: ["9", "-1", "-6"],
    det: "-4",
    rankA: 3,
    rankAug: 3,
    finalMatrix: ["2 -1 3 1", "0 2 -1 4", "0 0 1 -6"],
    ops: ["eliminate-1", "eliminate-2", "advance", "swap-2", "eliminate-2", "advance", "advance"],
  },
  {
    ctx: { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" },
    group: "campus",
    presetId: "example-1-3",
    swaps: 1,
    pivots: ["1", "-3"],
    kind: "none",
    det: "0",
    rankA: 2,
    rankAug: 3,
    finalMatrix: ["1 -2 1 -2", "0 -3 3 -3", "0 0 0 3"],
    ops: ["swap-1", "eliminate-1", "eliminate-2", "advance", "eliminate-2", "advance", "advance"],
  },
];

function opKey(state: { op?: { kind: string; target?: number; b?: number } }): string {
  const op = state.op;
  if (!op) return "init";
  if (op.kind === "eliminate") return `eliminate-${op.target}`;
  if (op.kind === "swap") return `swap-${op.b}`;
  return "advance";
}

test("row reduction model: canonical walks reproduce lecture and textbook outcomes with equivalent solution sets", () => {
  for (const expected of WALK_EXPECTATIONS) {
    const group = rowPresetsFor(expected.ctx);
    assert.equal(group.id, expected.group);
    const preset = getRowPreset(group, expected.presetId);
    const original = preset.matrix.map(row => row.slice());
    const originalA = original.map(row => row.slice(0, 3));
    const originalRhs = original.map(row => row[3]);
    const originalRankA = rankInteger(originalA, 3);
    const originalRankAug = rankInteger(original, 4);
    const walk = walkReduction(preset);
    const finalState = walk.states[walk.states.length - 1];
    assert.equal(finalState.swaps, expected.swaps, `${expected.presetId} swaps`);
    assert.deepEqual(finalState.pivots.map(pivot => ratToText(pivot.value)), expected.pivots, `${expected.presetId} pivots`);
    assert.deepEqual(finalState.pivots.map(pivot => pivot.col), expected.pivots.map((_, index) => index));
    assert.equal(walk.states.map(opKey).join(","), ["init", ...expected.ops].join(","), `${expected.presetId} ops`);
    assert.deepEqual(finalState.matrix.map(row => row.map(ratToText).join(" ")), expected.finalMatrix, `${expected.presetId} final matrix`);
    assert.equal(isReductionDone(finalState), true);

    const status = walk.status;
    assert.equal(status.kind, expected.kind, `${expected.presetId} outcome`);
    if (status.kind === "unique") {
      assert.deepEqual(status.solution.map(ratToText), expected.solution);
      assert.equal(ratToText(status.det), expected.det);
      assert.equal(status.verified, true);
      assert.equal(status.backSub.length, 3);
      assert.deepEqual(status.backSub.map(step => step.col), [2, 1, 0]);
      // Independent check: determinant and Cramer's rule on the original integer matrix.
      assert.equal(status.det.d, 1);
      assert.equal(det3(originalA), status.det.n);
      assert.deepEqual(cramerSolution(originalA, originalRhs).map(value => String(value)), status.solution.map(value => String(ratToNumber(value))));
      // Each elimination step matches the original solution set (Cramer on every intermediate integer state).
      for (const state of walk.states) {
        const matrix = integerMatrix(state.matrix);
        const coeffs = matrix.map(row => row.slice(0, 3));
        const rhs = matrix.map(row => row[3]);
        assert.equal(rankInteger(coeffs, 3), originalRankA);
        assert.equal(rankInteger(matrix, 4), originalRankAug);
        if (rankInteger(coeffs, 3) === 3) {
          assert.deepEqual(cramerSolution(coeffs, rhs).map(String), status.solution.map(value => String(ratToNumber(value))));
        }
      }
    } else {
      assert.equal(determinantOfPreset(preset).n, 0);
      assert.equal(det3(originalA), 0);
      assert.equal(ratToText(determinantOfPreset(preset)), expected.det ?? "0");
      assert.equal(status.kind, "none");
      if (status.kind === "none") {
        assert.equal(status.rankA, expected.rankA);
        assert.equal(status.rankAug, expected.rankAug);
        const row = finalState.matrix[status.inconsistentRow];
        assert.equal(row.slice(0, 3).every(ratIsZero), true);
        assert.equal(ratIsZero(row[3]), false);
        for (const state of walk.states) {
          const matrix = integerMatrix(state.matrix);
          const coeffs = matrix.map(line => line.slice(0, 3));
          assert.equal(rankInteger(coeffs, 3), originalRankA);
          assert.equal(rankInteger(matrix, 4), originalRankAug);
          assert.equal(rankInteger(matrix, 4) > rankInteger(coeffs, 3), true);
        }
      }
    }
    // determinantOfPreset is independent of the walk and matches the pivots/swaps rule.
    if (status.kind === "unique") {
      assert.equal(ratEq(determinantOfPreset(preset), status.det), true);
    }
  }
  assert.equal(WALK_EXPECTATIONS.length, 6);
});

function ratToNumber(value: Rat): number {
  return value.n / value.d;
}

test("row reduction model: zero pivot offers only swaps; nonzero pivot also offers eliminations", () => {
  const group = rowPresetsFor({ book: "mit-linear-algebra", chapter: "02-elimination" });
  const lecture = getRowPreset(group, "lecture");
  const start = initialReduction(lecture);
  assert.deepEqual(reductionChoices(start).map(choice => `${choice.kind}:${"row" in choice ? choice.row : ""}`), [
    "eliminate:1", "swap:1",
  ]);
  assert.equal(canonicalChoice(start)?.kind, "eliminate");
  assert.throws(() => applyReductionChoice(start, { kind: "swap", row: 2 }), RangeError);
  assert.throws(() => applyReductionChoice(start, { kind: "eliminate", row: 2 }), RangeError);

  const swapEight = getRowPreset(group, "swap-eight");
  const walk = walkReduction(swapEight);
  const zeroPivotState = walk.states[2];
  assert.equal(ratIsZero(zeroPivotState.matrix[1][1]), true);
  assert.equal(ratToText(zeroPivotState.matrix[2][1]), "4");
  assert.deepEqual(reductionChoices(zeroPivotState), [{ kind: "swap", row: 2 }]);
  assert.equal(canonicalChoice(zeroPivotState)?.kind, "swap");
  assert.throws(() => applyReductionChoice(zeroPivotState, { kind: "eliminate", row: 2 }), RangeError);
  assert.throws(() => applyReductionChoice(zeroPivotState, { kind: "advance" }), RangeError);
  const afterSwap = applyReductionChoice(zeroPivotState, { kind: "swap", row: 2 });
  assert.equal(afterSwap.swaps, 1);
  assert.equal(ratToText(afterSwap.matrix[1][1]), "4");
  assert.equal(ratToText(afterSwap.matrix[2][1]), "0");
  assert.equal(afterSwap.row, 1);
  assert.equal(afterSwap.col, 1);

  const singular = getRowPreset(group, "singular");
  const singularWalk = walkReduction(singular);
  const skipState = singularWalk.states[4];
  assert.equal(skipState.row, 2);
  assert.equal(skipState.col, 2);
  assert.equal(ratIsZero(skipState.matrix[2][2]), true);
  assert.deepEqual(reductionChoices(skipState), [{ kind: "advance" }]);
  const skipped = applyReductionChoice(skipState, { kind: "advance" });
  assert.equal(skipped.col, 3);
  assert.equal(isReductionDone(skipped), true);
  const skippedStatus: ReductionStatus = reductionStatus(skipped, singular);
  assert.equal(skippedStatus.kind, "none");

  const campus = rowPresetsFor({ book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" });
  const exampleOne = getRowPreset(campus, "example-1");
  const campusStart = initialReduction(exampleOne);
  assert.deepEqual(reductionChoices(campusStart).map(choice => `${choice.kind}:${"row" in choice ? choice.row : ""}`), [
    "eliminate:1", "eliminate:2", "swap:1", "swap:2",
  ]);
  const firstSwap = applyReductionChoice(campusStart, { kind: "swap", row: 1 });
  assert.deepEqual(firstSwap.matrix.map(row => row.map(ratToText).join(" ")), [
    "1 2 4 1", "3 13 -6 4", "-1 -1 -7 0",
  ]);
  const eliminateSecond = applyReductionChoice(firstSwap, { kind: "eliminate", row: 1 });
  assert.equal(eliminateSecond.op?.kind, "eliminate");
  if (eliminateSecond.op?.kind === "eliminate") {
    assert.equal(ratToText(eliminateSecond.op.multiplier), "3");
    assert.equal(ratToText(eliminateSecond.op.afterB), "1");
    assert.equal(rowOpLabel(eliminateSecond.op), "r₂ - 3r₁");
  }
  // Swapping to a smaller pivot is allowed even when the current pivot is nonzero.
  const stepBeforeSecondSwap = walkReduction(exampleOne).states[4];
  assert.equal(ratToText(stepBeforeSecondSwap.matrix[1][1]), "7");
  const swapped = applyReductionChoice(stepBeforeSecondSwap, { kind: "swap", row: 2 });
  assert.equal(ratToText(swapped.matrix[1][1]), "1");
  assert.equal(swapped.swaps, 2);
});

test("row reduction model: alternative pivot choices stay exact and reach the same solution set", () => {
  const group: RowReductionPresetGroup = rowPresetsFor({ book: "mit-linear-algebra", chapter: "02-elimination" });
  const preset = getRowPreset(group, "lecture");
  let state = initialReduction(preset);
  // Swap rows 1 and 2 first even though the (1,1) pivot is 1; the multiplier becomes fractional.
  state = applyReductionChoice(state, { kind: "swap", row: 1 });
  state = applyReductionChoice(state, { kind: "eliminate", row: 1 });
  assert.equal(state.op?.kind, "eliminate");
  if (state.op?.kind === "eliminate") {
    assert.equal(ratToText(state.op.multiplier), "1/3");
    assert.equal(ratToText(state.op.afterB), "-2");
  }
  assert.deepEqual(state.matrix[1].map(ratToText), ["0", "-2/3", "2/3", "-2"]);
  state = applyReductionChoice(state, { kind: "advance" });
  state = applyReductionChoice(state, { kind: "eliminate", row: 2 });
  assert.equal(state.op?.kind, "eliminate");
  if (state.op?.kind === "eliminate") {
    assert.equal(ratToText(state.op.multiplier), "-6");
    assert.equal(ratToText(state.op.afterB), "-10");
  }
  assert.deepEqual(state.matrix[2].map(ratToText), ["0", "0", "5", "-10"]);
  state = applyReductionChoice(state, { kind: "advance" });
  state = applyReductionChoice(state, { kind: "advance" });
  const status = reductionStatus(state, preset);
  assert.equal(status.kind, "unique");
  if (status.kind === "unique") {
    assert.deepEqual(status.solution.map(ratToText), ["2", "1", "-2"]);
    assert.equal(status.verified, true);
    assert.equal(ratToText(status.det), "10");
  }
  // The canonical shortcut from the same state chooses a valid next step, never an illegal one.
  let probe = initialReduction(preset);
  for (let step = 0; step < 12 && !isReductionDone(probe); step++) {
    const choice = canonicalChoice(probe);
    assert.ok(choice);
    probe = applyReductionChoice(probe, choice);
  }
  assert.equal(isReductionDone(probe), true);
});

test("row reduction model: preset groups, variable labels and titles align with chapter context", () => {
  const mit = rowPresetsFor({ book: "mit-linear-algebra", chapter: "02-elimination" });
  const campus = rowPresetsFor({ book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" });
  const fallback = rowPresetsFor({ book: "unknown", chapter: "unknown" });
  assert.equal(mit.id, "mit");
  assert.equal(campus.id, "campus");
  assert.equal(fallback.id, "mit");
  assert.deepEqual(rowVariableNames(mit), ["x", "y", "z"]);
  assert.deepEqual(rowVariableNames(campus), ["x₁", "x₂", "x₃"]);
  assert.deepEqual(ROW_LABELS, ["r₁", "r₂", "r₃"]);
  assert.deepEqual(mit.presets.map(item => item.id), ["lecture", "swap-eight", "singular"]);
  assert.deepEqual(campus.presets.map(item => item.id), ["example-1", "example-1-1", "example-1-3"]);
  // The MIT singular variant changes only the bottom-right entry; the temporary failure only the (2,2) entry.
  assert.deepEqual(getRowPreset(mit, "singular").matrix, [[1, 2, 1, 2], [3, 8, 1, 12], [0, 4, -4, 2]]);
  assert.deepEqual(getRowPreset(mit, "swap-eight").matrix, [[1, 2, 1, 2], [3, 6, 1, 12], [0, 4, 1, 2]]);
  assert.equal(getRowPreset(mit, "missing").id, "lecture");
});

/* --------------------------------------------------------------- snapshots */

const SNAPSHOT_CASES: { scene: string; context: { book: string; chapter: string }; lang: "zh" | "en" }[] = [
  { scene: "logic-counterexample", context: { book: "campus-discrete-mathematics", chapter: "01-propositional-logic" }, lang: "zh" },
  { scene: "logic-counterexample", context: { book: "campus-discrete-mathematics", chapter: "01-propositional-logic" }, lang: "en" },
  { scene: "relation-closure", context: { book: "campus-discrete-mathematics", chapter: "04-relations-and-functions" }, lang: "zh" },
  { scene: "relation-closure", context: { book: "campus-discrete-mathematics", chapter: "04-relations-and-functions" }, lang: "en" },
  { scene: "row-reduction", context: { book: "mit-linear-algebra", chapter: "02-elimination" }, lang: "zh" },
  { scene: "row-reduction", context: { book: "mit-linear-algebra", chapter: "02-elimination" }, lang: "en" },
  { scene: "row-reduction", context: { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" }, lang: "zh" },
  { scene: "row-reduction", context: { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" }, lang: "en" },
];

test("discrete snapshots: shape, localization and no slash fractions", () => {
  for (const item of SNAPSHOT_CASES) {
    const snapshot = discreteSnapshot(item.scene, item.context, item.lang);
    assert.ok(snapshot, `${item.scene} ${item.lang}`);
    assert.equal(snapshot.scene, item.scene);
    assert.ok(snapshot.title.trim().length > 0);
    assert.ok(snapshot.takeaway.trim().length > 0);
    assert.ok(Array.isArray(snapshot.rows) && snapshot.rows!.length >= 3);
    for (const row of snapshot.rows!) {
      assert.ok(row.length >= 2 && row.length <= 4, `${item.scene} row width ${row.length}`);
      assert.ok(row[0].trim().length > 0, "first cell is the row name");
      for (const cell of row) {
        assert.ok(cell.trim().length > 0);
        assert.doesNotMatch(cell, /[/÷]/, `plain snapshot rows avoid slash fractions: ${cell}`);
      }
    }
    assert.doesNotMatch(snapshot.title, /[/÷]/);
    assert.doesNotMatch(snapshot.takeaway, /[/÷]/);
    const text = [snapshot.title, snapshot.takeaway, ...snapshot.rows!.flat()].join("\n");
    if (item.lang === "zh") {
      assert.match(text, /[\u4e00-\u9fff]/, "zh snapshots are in Chinese");
    } else {
      assert.doesNotMatch(text, /[\u4e00-\u9fff]/, `en snapshots contain no CJK: ${text}`);
      assert.match(text, /[A-Za-z]{3}/);
    }
  }
});

test("discrete snapshots: values come from the shared models", () => {
  const logic = discreteSnapshot("logic-counterexample", { book: "campus-discrete-mathematics", chapter: "01-propositional-logic" }, "zh")!;
  const analysis = buildLogicAnalysis("p-implies-q-and-not-r");
  for (const index of analysis.counterexamples) {
    assert.ok(logic.rows![0][2].includes(`(${analysis.rows[index].bits.join(",")})`));
  }
  assert.ok(logic.rows![0][3].includes(`${analysis.mainTrue} 真`));
  assert.ok(logic.rows![1][2].includes("(0,1,0)"));
  assert.ok(logic.rows![2].join(" ").includes("(1,0,0)"));
  assert.ok(logic.rows![2].join(" ").includes("(0,1,0)"));

  const relation = discreteSnapshot("relation-closure", { book: "campus-discrete-mathematics", chapter: "04-relations-and-functions" }, "zh")!;
  const trace = closureTrace(CLOSURE_PRESETS[0]);
  const newPairs = trace.steps[1].newEdges.map(edge => edgeText(edge, trace.preset.nodes));
  for (const pair of newPairs) {
    assert.ok(relation.takeaway.includes(pair));
    assert.ok(relation.rows![1].join(" ").includes(pair));
  }
  assert.ok(relation.rows!.join(" ").includes("(3,3)"));
  assert.ok(relation.rows![3].join(" ").includes("t(t(R)) = t(R)"));
  assert.ok(relation.rows![3][2].includes(`${trace.closureMatrix.flat().filter(Boolean).length}`));

  const mit = discreteSnapshot("row-reduction", { book: "mit-linear-algebra", chapter: "02-elimination" }, "zh")!;
  const mitWalk = walkReduction(getRowPreset(rowPresetsFor({ book: "mit-linear-algebra", chapter: "02-elimination" }), "lecture"));
  assert.equal(mitWalk.status.kind, "unique");
  if (mitWalk.status.kind === "unique") {
    assert.ok(mit.rows!.join(" ").includes(`(${mitWalk.status.solution.map(ratToText).join(",")})`));
    assert.ok(mit.takeaway.includes(`1×2×5 = ${ratToText(mitWalk.status.det)}`));
  }
  const mitText = mit.rows!.flat().join(" | ");
  for (const fragment of ["12 - 3×2 = 6", "2 - 2×6 = -10", "主元 1、2、5 全非零", "8→6", "临时失败", "4≠0", "1→-4", "奇异", "[0 0 0 | -10]", "r(A)=2 < r(Ã)=3"]) {
    assert.ok(mitText.includes(fragment), `MIT snapshot missing ${fragment}`);
  }

  const campus = discreteSnapshot("row-reduction", { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" }, "zh")!;
  const campusWalk = walkReduction(getRowPreset(rowPresetsFor({ book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" }), "example-1"));
  assert.equal(campusWalk.status.kind, "unique");
  if (campusWalk.status.kind === "unique") {
    assert.ok(campus.rows!.join(" ").includes("(19,-5,-2)"));
    assert.ok(campus.takeaway.includes(`1×1×3 = ${ratToText(campusWalk.status.det)}`));
  }
  const campusText = campus.rows!.flat().join(" | ");
  for (const fragment of ["4 - 3×1 = 1", "0 + 1 = 1", "1 - 7×1 = -6", "57 - 65 + 12 = 4", "[0 0 0 | 3]", "r(A)=2 < r(Ã)=3"]) {
    assert.ok(campusText.includes(fragment), `campus snapshot missing ${fragment}`);
  }

  const mitEn = discreteSnapshot("row-reduction", { book: "mit-linear-algebra", chapter: "02-elimination" }, "en")!;
  assert.equal(mitEn.rows![0][0], "Matrix");
  assert.ok(mitEn.rows![4][1].includes("Temporary failure"));
  assert.ok(mitEn.rows![5][1].includes("Singular"));
  assert.ok(mitEn.takeaway.includes("det A = 1×2×5 = 10"));
  const campusEn = discreteSnapshot("row-reduction", { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" }, "en")!;
  assert.equal(campusEn.rows![0][0], "r₁ ↔ r₂");
  assert.ok(campusEn.rows![0][1].includes("trade places"));
  assert.ok(campusEn.rows![5][1].includes("Contrast"));
});

test("discrete snapshots: chapter gating and server-only boundaries", () => {
  assert.equal(discreteSnapshot("logic-counterexample", { book: "campus-discrete-mathematics", chapter: "02-predicate-logic" }, "zh"), undefined);
  assert.equal(discreteSnapshot("relation-closure", { book: "campus-discrete-mathematics", chapter: "01-propositional-logic" }, "zh"), undefined);
  assert.equal(discreteSnapshot("row-reduction", { book: "campus-linear-algebra-analytic-geometry", chapter: "4-2-n-dimensional-vectors" }, "zh"), undefined);
  assert.equal(discreteSnapshot("knapsack-order", { book: "mit-linear-algebra", chapter: "02-elimination" }, "zh"), undefined);
  assert.equal(discreteSnapshot("unknown-scene", { book: "mit-linear-algebra", chapter: "02-elimination" }, "zh"), undefined);

  const lib = readFileSync("lib/visual-discrete.ts", "utf8");
  assert.doesNotMatch(lib, /["']use client["']/, "lib/visual-discrete.ts stays server-only");
  for (const scene of ["logic-counterexample", "relation-closure", "row-reduction"]) {
    const source = readFileSync(`components/interactive/scenes/${scene}.tsx`, "utf8");
    assert.match(source, /^["']use client["'];/);
    assert.doesNotMatch(source, /visual-discrete["']/);
    assert.doesNotMatch(source, /setInterval|setTimeout|requestAnimationFrame|autoplay|autoPlay/i);
    assert.doesNotMatch(source, /katex|highlight\.js|codemirror|updates\.json/i);
    assert.match(source, /inline\b/);
    assert.match(source, /stageHeight="auto"/);
  }
  const css = readFileSync("components/interactive/scenes/visual-discrete.module.css", "utf8");
  assert.doesNotMatch(css, /@keyframes|animation:/);
  assert.match(css, /@container study/);
  assert.match(css, /font-size:\s*1rem/);
  assert.match(css, /prefers-reduced-motion/);
});

/* ----------------------------------------------------------------- content */

const CHAPTER_CASES: {
  file: string;
  scene: string;
  lang: "zh" | "en";
  context: { book: string; chapter: string };
  captionPrefix: string;
  preservedFigures: string[];
}[] = [
  {
    file: "../Knowledge Site/校内课程/离散数学/01 - propositional-logic.zh.md",
    scene: "logic-counterexample",
    lang: "zh",
    context: { book: "campus-discrete-mathematics", chapter: "01-propositional-logic" },
    captionPrefix: "读图说明：",
    preservedFigures: ["/images/math-dm/ch01-implication-direction.svg", "/images/math-dm/ch01-formula-classification.svg"],
  },
  {
    file: "../Knowledge Site/校内课程/离散数学/04 - relations-and-functions.zh.md",
    scene: "relation-closure",
    lang: "zh",
    context: { book: "campus-discrete-mathematics", chapter: "04-relations-and-functions" },
    captionPrefix: "读图说明：",
    preservedFigures: [
      "/images/math-dm/ch04-closures-visual-construction.svg",
      "/images/math-dm/ch04-closure-matrix-example.svg",
      "/images/math-dm/ch04-warshall-evolution.svg",
    ],
  },
  {
    file: "../Knowledge Site/校内课程/线性代数与解析几何/14 - 4-1-elimination-method.zh.md",
    scene: "row-reduction",
    lang: "zh",
    context: { book: "campus-linear-algebra-analytic-geometry", chapter: "4-1-elimination-method" },
    captionPrefix: "读图说明：",
    preservedFigures: ["/images/math-la2/14-gaussian-elimination-trace.svg", "/images/math-la2/14-echelon-rank-decision.svg"],
  },
  {
    file: "../Knowledge Site/专业课程/数学/MIT Linear Algebra/02 - elimination.zh.md",
    scene: "row-reduction",
    lang: "zh",
    context: { book: "mit-linear-algebra", chapter: "02-elimination" },
    captionPrefix: "读图说明：",
    preservedFigures: [],
  },
  {
    file: "../Knowledge Site/专业课程/数学/MIT Linear Algebra/02 - elimination.en.md",
    scene: "row-reduction",
    lang: "en",
    context: { book: "mit-linear-algebra", chapter: "02-elimination" },
    captionPrefix: "Figure:",
    preservedFigures: [],
  },
];

test("chapters: one top-level interactive fence with an adjacent italic caption and transfer question", () => {
  for (const chapter of CHAPTER_CASES) {
    const body = readFileSync(chapter.file, "utf8").replace(/\r\n/g, "\n");
    const lines = body.split("\n");
    const blocks = [...studyFences(lines)].filter(block => block.interactive);
    assert.equal(blocks.length, 1, `${chapter.file} should declare exactly one interactive fence`);
    const block = blocks[0];
    assert.ok(block.spec, `${chapter.file} fence must parse`);
    assert.equal(block.spec.scene, chapter.scene, `${chapter.file} scene id`);
    assert.equal(block.spec.fallback, undefined, `${chapter.file} uses the generated snapshot, not a fallback image`);
    assert.equal(lines[block.start], "```interactive", `${chapter.file} fence starts at column 0`);
    assert.equal(lines[block.end - 1], "```", `${chapter.file} fence closes cleanly`);
    assert.equal(parseScene(lines.slice(block.start + 1, block.end - 1).join("\n"))?.scene, chapter.scene);
    // The fence must not sit inside a blockquote or indented block.
    for (let index = block.start; index < block.end; index++) {
      assert.doesNotMatch(lines[index], /^\s*>/, `${chapter.file} fence is top-level`);
    }
    let captionIndex = block.end;
    while (captionIndex < lines.length && !lines[captionIndex].trim()) captionIndex += 1;
    const caption = lines[captionIndex].trim();
    assert.ok(caption.startsWith("*") && caption.endsWith("*") && caption.length > 4, `${chapter.file} adjacent caption is italic`);
    assert.ok(caption.slice(1, -1).startsWith(chapter.captionPrefix), `${chapter.file} caption starts with ${chapter.captionPrefix}`);
    assert.match(caption, /[？?]/, `${chapter.file} caption carries a transfer question`);
    assert.match(caption, /^[^`]+$/, `${chapter.file} caption is plain italic prose`);
    // Snapshot exists for the content language and names the same scene.
    const snapshot = discreteSnapshot(chapter.scene, chapter.context, chapter.lang);
    assert.ok(snapshot, `${chapter.file} snapshot for ${chapter.lang}`);
    assert.equal(snapshot.scene, chapter.scene);
    for (const figure of chapter.preservedFigures) {
      assert.ok(body.includes(figure), `${chapter.file} keeps existing figure ${figure}`);
    }
  }
});

test("chapters: MIT English and Chinese elimination stay aligned on the same example", () => {
  const zh = readFileSync("../Knowledge Site/专业课程/数学/MIT Linear Algebra/02 - elimination.zh.md", "utf8").replace(/\r\n/g, "\n");
  const en = readFileSync("../Knowledge Site/专业课程/数学/MIT Linear Algebra/02 - elimination.en.md", "utf8").replace(/\r\n/g, "\n");
  for (const body of [zh, en]) {
    assert.ok(body.includes("\\begin{bmatrix}\n1 & 2 & 1\\\\\n3 & 8 & 1\\\\\n0 & 4 & 1\n\\end{bmatrix}"));
    assert.ok(body.includes("(2,1,-2)"));
    assert.ok(body.includes("scene: row-reduction"));
  }
  const zhBlocks = [...studyFences(zh.split("\n"))].filter(block => block.interactive);
  const enBlocks = [...studyFences(en.split("\n"))].filter(block => block.interactive);
  assert.equal(zhBlocks.length, enBlocks.length);
  assert.equal(zhBlocks[0].spec?.scene, enBlocks[0].spec?.scene);
});
