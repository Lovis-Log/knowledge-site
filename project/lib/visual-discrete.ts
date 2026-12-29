// Server-side snapshot builder for the discrete / linear-algebra interactive scenes.
// It runs inside the authorized chapter page only (through lib/scene-snapshots.ts).
// Never import this module from a client component: its localized explanations
// belong to the per-request chapter payload, not to public scene chunks.
import type { SceneContext, SceneSnapshot } from "@/components/interactive/types";
import {
  buildLogicAnalysis,
  getLogicPreset,
  type LogicAnalysis,
} from "@/components/interactive/scenes/logic-counterexample-model";
import {
  closureTrace,
  edgeText,
  getClosurePreset,
  sameMatrix,
  transitiveClosureMatrix,
  type ClosureEdge,
  type ClosureTrace,
} from "@/components/interactive/scenes/relation-closure-model";
import {
  augMatrixText,
  augRowText,
  combineRowText,
  eliminationRowText,
  equationText,
  getRowPreset,
  productCheckText,
  ratToText,
  rowOpLabel,
  rowPresetsFor,
  rowVariableNames,
  ROW_LABELS,
  signOfSwaps,
  valueListText,
  walkReduction,
  type ReductionOp,
  type ReductionState,
  type ReductionWalk,
  type RowReductionPresetGroup,
} from "@/components/interactive/scenes/row-reduction-model";

type Lang = "zh" | "en";
type Row = [string, string, string, string];

const row = (label: string, first: string, second: string, third: string): Row => [label, first, second, third];

function quotedList(lang: Lang, items: string[]): string {
  return items.join(lang === "zh" ? "、" : ", ");
}

/* ------------------------------------------------------------------ logic */

function logicSnapshot(lang: Lang): SceneSnapshot {
  const preset = getLogicPreset("p-implies-q-and-not-r");
  const analysis: LogicAnalysis = buildLogicAnalysis(preset.id);
  const total = analysis.rows.length;
  const falseCount = total - analysis.mainTrue;
  const converseTrue = analysis.rows.filter(item => item.converse === 1).length;
  const converseFalse = total - converseTrue;
  const bitsText = (indices: number[]) =>
    quotedList(lang, indices.map(index => `(${analysis.rows[index].bits.join(",")})`));
  const tupleText = (bits: readonly number[]) => `(${bits.join(",")})`;
  const counterexamples = bitsText(analysis.counterexamples);
  const converseCounterexamples = bitsText(analysis.converseCounterexamples);
  const originalOnly = analysis.rows.find(item => item.counterexample && !item.converseCounterexample);
  const converseOnly = analysis.rows.find(item => item.converseCounterexample && !item.counterexample);
  if (!originalOnly || !converseOnly) throw new Error("Expected contrasting counterexample rows");

  if (lang === "zh") {
    return {
      scene: "logic-counterexample",
      title: "前真后假才是蕴含式的反例",
      takeaway: `把 ${preset.vars.join("、")} 的取值逐行代入：只有前件为真、后件为假的行才是反例。${preset.main} 在 ${total} 行中有 ${analysis.counterexamples.length} 个反例；逆命题 ${preset.converse} 只有 ${analysis.converseCounterexamples.length} 个反例，原命题真处逆命题未必为真。`,
      rows: [
        row(
          "原命题",
          `${preset.main}：前件 ${preset.antecedent}，后件 ${preset.consequent}`,
          `反例 ${counterexamples}`,
          `${analysis.mainTrue} 真 ${falseCount} 假：可满足非重言式`,
        ),
        row(
          "逆命题",
          `${preset.converse}：前件 ${preset.consequent}，后件 ${preset.antecedent}`,
          `反例 ${converseCounterexamples}`,
          `${converseTrue} 真 ${converseFalse} 假：与原命题不等价`,
        ),
        row(
          "同行对照",
          `${tupleText(originalOnly.bits)} 原命题假、逆命题真`,
          `${tupleText(converseOnly.bits)} 原命题真、逆命题假`,
          "原命题真推不出逆命题真",
        ),
      ],
    };
  }
  return {
    scene: "logic-counterexample",
    title: "A counterexample is antecedent true, consequent false",
    takeaway: `Substitute the values of ${preset.vars.join(", ")} row by row: a row is a counterexample only when the antecedent is true and the consequent is false. ${preset.main} has ${analysis.counterexamples.length} counterexamples among ${total} rows; its converse ${preset.converse} has only ${analysis.converseCounterexamples.length}, so a true conditional does not make its converse true.`,
    rows: [
      row(
        "Conditional",
        `${preset.main}: antecedent ${preset.antecedent}, consequent ${preset.consequent}`,
        `Counterexamples ${counterexamples}`,
        `${analysis.mainTrue} true, ${falseCount} false: satisfiable, not a tautology`,
      ),
      row(
        "Converse",
        `${preset.converse}: antecedent ${preset.consequent}, consequent ${preset.antecedent}`,
        `Counterexample${analysis.converseCounterexamples.length === 1 ? "" : "s"} ${converseCounterexamples}`,
        `${converseTrue} true, ${converseFalse} false: not equivalent`,
      ),
      row(
        "Same rows",
        `${tupleText(originalOnly.bits)}: conditional false, converse true`,
        `${tupleText(converseOnly.bits)}: conditional true, converse false`,
        "A true A → B does not give B → A",
      ),
    ],
  };
}

/* --------------------------------------------------------------- relation */

function chainText(edge: ClosureEdge, nodes: readonly string[]): string {
  if (edge.via === undefined) return edgeText(edge, nodes);
  return `${nodes[edge.from]}→${nodes[edge.via]}→${nodes[edge.to]}`;
}

function closureSnapshot(lang: Lang): SceneSnapshot {
  const preset = getClosurePreset("textbook-4-5");
  const trace: ClosureTrace = closureTrace(preset);
  const nodes = preset.nodes;
  const first = trace.steps[0];
  const derivedRound = trace.steps.find(step => step.newEdges.length > 0);
  const finalStep = trace.steps[trace.steps.length - 1];
  if (!derivedRound) throw new Error("Expected derived edges in the first composition round");
  const derivedTotal = finalStep.edges.filter(edge => edge.kind === "derived");
  const originalCount = finalStep.edges.length - derivedTotal.length;
  const missingLoops = nodes.filter((_, index) => finalStep.matrix[index][index] === 0);
  const missingLoopText = missingLoops.map(node => `(${node},${node})`).join(lang === "zh" ? "、" : ", ");
  const closingRound = finalStep.round;
  const idempotent = sameMatrix(transitiveClosureMatrix(finalStep.matrix), finalStep.matrix);
  if (!idempotent || !finalStep.idempotent || !finalStep.fixed) {
    throw new Error("Expected a fixed, idempotent closure snapshot");
  }
  const firstEdges = first.edges.map(edge => edgeText(edge, nodes)).join(" ");
  const chains = derivedRound.newEdges.map(edge => chainText(edge, nodes));
  const addedPairs = derivedRound.newEdges.map(edge => edgeText(edge, nodes));

  if (lang === "zh") {
    return {
      scene: "relation-closure",
      title: "传递闭包：逐轮接链，直到不再新增",
      takeaway: `原关系 R 有 ${originalCount} 条原边；第 ${derivedRound.round} 轮复合由 ${chains.join("、")} 接出 ${addedPairs.join("、")}，共 ${finalStep.edges.length} 条。下一轮不再新增，${missingLoopText || "没有缺边"} 不在 t(R) 中；对 t(R) 再取一次闭包仍为 ${finalStep.edges.length} 条，t(t(R)) = t(R)。`,
      rows: [
        row(
          "原关系 R",
          firstEdges,
          `${originalCount} 条原边（实线）`,
          `M_R 有 ${originalCount} 个 1`,
        ),
        row(
          `第 ${derivedRound.round} 轮复合`,
          derivedRound.newEdges
            .map(edge => `${chainText(edge, nodes)} 得 ${edgeText(edge, nodes)}`)
            .join("；"),
          `新增 ${derivedRound.newEdges.length} 条推得边（虚线）`,
          `当前共 ${derivedRound.edges.length} 条边`,
        ),
        row(
          `第 ${closingRound} 轮复合`,
          missingLoopText ? `再复合无新对，不补 ${missingLoopText}` : "再复合无新对",
          "新增 0 条，停止",
          `t(R) 共 ${finalStep.edges.length} 条边`,
        ),
        row(
          "幂等检查",
          "对 t(R) 再取一次闭包",
          `仍 ${finalStep.edges.length} 条，无新增`,
          "t(t(R)) = t(R)",
        ),
      ],
    };
  }
  return {
    scene: "relation-closure",
    title: "Transitive closure: chain edges round by round until nothing new appears",
    takeaway: `R has ${originalCount} original edges. Round ${derivedRound.round} composes ${chains.join(", ")} to add ${addedPairs.join(", ")}, for ${finalStep.edges.length} edges in all. The next round adds nothing, so ${missingLoopText || "no pair"} stays out of t(R); closing t(R) again still gives ${finalStep.edges.length} edges: t(t(R)) = t(R).`,
    rows: [
      row(
        "Original R",
        firstEdges,
        `${originalCount} original edges (solid)`,
        `M_R has ${originalCount} ones`,
      ),
      row(
        `Round ${derivedRound.round}`,
        derivedRound.newEdges
          .map(edge => `${chainText(edge, nodes)} gives ${edgeText(edge, nodes)}`)
          .join("; "),
        `${derivedRound.newEdges.length} derived edges added (dashed)`,
        `${derivedRound.edges.length} edges in total`,
      ),
      row(
        `Round ${closingRound}`,
        missingLoopText ? `No new pairs; ${missingLoopText} not added` : "No new pairs",
        "0 new edges, stop",
        `Closure t(R): ${finalStep.edges.length} edges`,
      ),
      row(
        "Idempotence",
        "Close t(R) once more",
        `Still ${finalStep.edges.length} edges, none new`,
        "t(t(R)) = t(R)",
      ),
    ],
  };
}

/* ---------------------------------------------------------- row reduction */

function operationsOf(walk: ReductionWalk): ReductionOp[] {
  return walk.states
    .map(state => state.op)
    .filter((op): op is ReductionOp => Boolean(op));
}

function stateBeforeOp(
  walk: ReductionWalk,
  kind: ReductionOp["kind"],
  predicate?: (op: ReductionOp) => boolean,
): { before: ReductionState; after: ReductionState; op: ReductionOp } {
  for (let index = 1; index < walk.states.length; index++) {
    const op = walk.states[index].op;
    if (op?.kind === kind && (!predicate || predicate(op))) {
      return { before: walk.states[index - 1], after: walk.states[index], op };
    }
  }
  throw new Error(`Missing ${kind} operation in canonical walk`);
}

function eliminateOps(walk: ReductionWalk): Extract<ReductionOp, { kind: "eliminate" }>[] {
  return operationsOf(walk).filter(
    (op): op is Extract<ReductionOp, { kind: "eliminate" }> => op.kind === "eliminate",
  );
}

function swapOps(walk: ReductionWalk): Extract<ReductionOp, { kind: "swap" }>[] {
  return operationsOf(walk).filter(
    (op): op is Extract<ReductionOp, { kind: "swap" }> => op.kind === "swap",
  );
}

type SnapshotText = { title: string; takeaway: string; rows: Row[] };

function mitRowReductionText(group: RowReductionPresetGroup, lang: Lang): SnapshotText {
  const vars = rowVariableNames(group);
  const lecturePreset = getRowPreset(group, "lecture");
  const walk = walkReduction(lecturePreset);
  if (walk.status.kind !== "unique" || !walk.status.verified) {
    throw new Error("Lecture preset must give a verified unique solution");
  }
  const status = walk.status;
  const initial = walk.states[0];
  const finalState = walk.states[walk.states.length - 1];
  const eliminations = eliminateOps(walk);
  const firstElim = eliminations[0];
  const secondElim = eliminations[1];
  const solutionText = valueListText(status.solution, ",");
  const variablesTuple = `(${vars.join(",")})`;
  const pivots = finalState.pivots.map(pivot => ratToText(pivot.value));
  const backSub = status.backSub
    .map(step => `${equationText(finalState.matrix[step.row], vars)} → ${vars[step.col]} = ${ratToText(step.value)}`)
    .join(lang === "zh" ? "；" : "; ");

  const failurePreset = getRowPreset(group, "swap-eight");
  const failureWalk = walkReduction(failurePreset);
  if (failureWalk.status.kind !== "unique") throw new Error("Temporary-failure preset must remain solvable");
  const failureSwap = stateBeforeOp(failureWalk, "swap");
  const failureSwapOp = failureSwap.op;
  if (failureSwapOp.kind !== "swap") throw new Error("Expected a swap operation");
  const failurePivotRow = failureSwap.before.row;
  const failurePivotCol = failureSwap.before.col;
  const failureBelow = ratToText(failureSwap.before.matrix[failureSwapOp.b][failurePivotCol]);
  const failurePivots = failureWalk.states[failureWalk.states.length - 1].pivots.map(pivot => ratToText(pivot.value));

  const singularPreset = getRowPreset(group, "singular");
  const singularWalk = walkReduction(singularPreset);
  if (singularWalk.status.kind !== "none") throw new Error("Singular preset must have no solution");
  const singularStatus = singularWalk.status;
  const singularFinal = singularWalk.states[singularWalk.states.length - 1];
  const singularRow = singularFinal.matrix[singularStatus.inconsistentRow];
  const singularElims = eliminateOps(singularWalk);
  const singularLast = singularElims[singularElims.length - 1];

  const rows: Row[] = lang === "zh"
    ? [
        row(
          "原矩阵",
          augMatrixText(initial.matrix),
          `b=(${valueListText(initial.matrix.map(line => line[3]), ",")})；解集 {(${solutionText})}`,
          `主元从 ${vars[0]} 列开始`,
        ),
        row(
          rowOpLabel(firstElim),
          eliminationRowText(firstElim),
          `乘数 ${ratToText(firstElim.multiplier)}；增广列 ${combineRowText(firstElim)}`,
          "行变换可逆，解集不变",
        ),
        row(
          rowOpLabel(secondElim),
          eliminationRowText(secondElim),
          `乘数 ${ratToText(secondElim.multiplier)}；增广列 ${combineRowText(secondElim)}`,
          `主元 ${pivots.join("、")} 全非零`,
        ),
        row(
          "回代",
          backSub,
          `${variablesTuple}=(${solutionText})`,
          `代回原第 2 行：${productCheckText(lecturePreset.matrix[1], status.solution)}`,
        ),
        row(
          "8→6",
          `临时失败：${rowOpLabel(firstElim)} 后 (${failurePivotRow + 1},${failurePivotCol + 1})=0，下方 ${failureBelow}≠0 → 换行 ${ROW_LABELS[failureSwapOp.a]}↔${ROW_LABELS[failureSwapOp.b]}`,
          `换行后主元 ${failurePivots.join("、")}，回代得唯一解`,
          "零主元但下方非零：换行可救",
        ),
        row(
          "1→-4",
          `奇异：${rowOpLabel(singularLast)} 得 ${augRowText(singularRow)}`,
          `0 = ${ratToText(singularRow[3])} 矛盾 → 无解`,
          `零主元且下方全 0；r(A)=${singularStatus.rankA} < r(Ã)=${singularStatus.rankAug}`,
        ),
      ]
    : [
        row(
          "Matrix",
          augMatrixText(initial.matrix),
          `b=(${valueListText(initial.matrix.map(line => line[3]), ",")}); solution {(${solutionText})}`,
          `Pivots start in column ${vars[0]}`,
        ),
        row(
          rowOpLabel(firstElim),
          eliminationRowText(firstElim),
          `Multiplier ${ratToText(firstElim.multiplier)}; b: ${combineRowText(firstElim)}`,
          "Reversible: same solution set",
        ),
        row(
          rowOpLabel(secondElim),
          eliminationRowText(secondElim),
          `Multiplier ${ratToText(secondElim.multiplier)}; b: ${combineRowText(secondElim)}`,
          `Pivots ${pivots.join(", ")} all nonzero`,
        ),
        row(
          "Back-sub",
          backSub,
          `${variablesTuple}=(${solutionText})`,
          `Check row 2: ${productCheckText(lecturePreset.matrix[1], status.solution)}`,
        ),
        row(
          "8→6",
          `Temporary failure: after ${rowOpLabel(firstElim)}, (${failurePivotRow + 1},${failurePivotCol + 1})=0 with ${failureBelow}≠0 below → swap ${ROW_LABELS[failureSwapOp.a]}↔${ROW_LABELS[failureSwapOp.b]}`,
          `Pivots ${failurePivots.join(", ")} then back substitution gives a unique solution`,
          "Zero pivot, nonzero below: a swap rescues it",
        ),
        row(
          "1→-4",
          `Singular: ${rowOpLabel(singularLast)} gives ${augRowText(singularRow)}`,
          `0 = ${ratToText(singularRow[3])}, contradiction → no solution`,
          `Zero pivot, zeros below; r(A)=${singularStatus.rankA} < r(Ã)=${singularStatus.rankAug}`,
        ),
      ];

  const title = lang === "zh"
    ? "消元追踪：主元、增广列与同解方程组"
    : "Track elimination: pivots, the augmented column, and equivalent systems";
  const takeaway = lang === "zh"
    ? `每一步初等行变换都可逆，所以增广矩阵化成阶梯形时解集不变。主元 ${pivots.join("、")} 全部非零，回代得唯一解 ${variablesTuple}=(${solutionText})，det A = ${pivots.join("×")} = ${ratToText(status.det)}。`
    : `Every row operation is reversible, so turning the augmented matrix into echelon form keeps the solution set unchanged. The pivots ${pivots.join(", ")} are all nonzero; back substitution gives the unique solution ${variablesTuple}=(${solutionText}) and det A = ${pivots.join("×")} = ${ratToText(status.det)}.`;
  return { title, takeaway, rows };
}

function campusRowReductionText(group: RowReductionPresetGroup, lang: Lang): SnapshotText {
  const vars = rowVariableNames(group);
  const preset = getRowPreset(group, group.defaultId);
  const walk = walkReduction(preset);
  if (walk.status.kind !== "unique" || !walk.status.verified) {
    throw new Error("Campus example 1 must give a verified unique solution");
  }
  const status = walk.status;
  const finalState = walk.states[walk.states.length - 1];
  const eliminations = eliminateOps(walk);
  const firstSwap = stateBeforeOp(walk, "swap");
  const secondSwap = stateBeforeOp(walk, "swap", op => op.kind === "swap" && op.a === 1);
  if (firstSwap.op.kind !== "swap" || secondSwap.op.kind !== "swap") throw new Error("Expected two swaps");
  const firstColumnElims = eliminations.filter(op => op.col === 0);
  const secondColumnElims = eliminations.filter(op => op.col === 1);
  if (firstColumnElims.length !== 2 || secondColumnElims.length !== 1) {
    throw new Error("Unexpected canonical elimination order for example 1");
  }
  const firstSwapPivot = firstSwap.after.matrix[0][0];
  const pivots = finalState.pivots.map(pivot => ratToText(pivot.value));
  const solutionText = valueListText(status.solution, ",");
  const variablesTuple = `(${vars.join(",")})`;
  const backSub = status.backSub
    .map(step => `${equationText(finalState.matrix[step.row], vars)} → ${vars[step.col]} = ${ratToText(step.value)}`)
    .join(lang === "zh" ? "；" : "; ");
  const joinZh = lang === "zh" ? "；" : "; ";
  const elimLabels = (items: typeof eliminations) => items.map(rowOpLabel).join(joinZh);
  const swapLabel = (op: Extract<ReductionOp, { kind: "swap" }>) => `${ROW_LABELS[op.a]} ↔ ${ROW_LABELS[op.b]}`;
  const determinant = ratToText(status.det);
  const pivotProduct = pivots.join("×");
  const swapCount = finalState.swaps;

  const contrastPreset = getRowPreset(group, "example-1-3");
  const contrastWalk = walkReduction(contrastPreset);
  if (contrastWalk.status.kind !== "none") throw new Error("Example 1.3 must have no solution");
  const contrastStatus = contrastWalk.status;
  const contrastFinal = contrastWalk.states[contrastWalk.states.length - 1];
  const contrastRow = contrastFinal.matrix[contrastStatus.inconsistentRow];

  const rows: Row[] = lang === "zh"
    ? [
        row(
          swapLabel(firstSwap.op),
          `${augRowText(firstSwap.before.matrix[0])} 与 ${augRowText(firstSwap.before.matrix[1])} 交换`,
          `b: ${ratToText(firstSwap.before.matrix[0][3])} 与 ${ratToText(firstSwap.before.matrix[1][3])} 一并交换`,
          `首元取 ${ratToText(firstSwapPivot)} 避免分数；解集不变`,
        ),
        row(
          "消元 1",
          `${elimLabels(firstColumnElims)}：${augRowText(firstColumnElims[0].beforeRow)} → ${augRowText(firstColumnElims[0].afterRow)}；${augRowText(firstColumnElims[1].beforeRow)} → ${augRowText(firstColumnElims[1].afterRow)}`,
          `b: ${combineRowText(firstColumnElims[0])}；${combineRowText(firstColumnElims[1])}`,
          `主元 ${ratToText(firstSwapPivot)} 下方消成 0`,
        ),
        row(
          "消元 2",
          `先 ${swapLabel(secondSwap.op)}；再 ${elimLabels(secondColumnElims)}：${eliminationRowText(secondColumnElims[0])}`,
          `b: ${combineRowText(secondColumnElims[0])}`,
          `避开分数乘数；主元 ${pivots.join("、")}`,
        ),
        row(
          "回代",
          backSub,
          `${variablesTuple}=(${solutionText})`,
          `代回原第 1 行：${productCheckText(preset.matrix[0], status.solution)}`,
        ),
        row(
          "det A",
          `主元 ${pivots.join("、")}；换行 ${swapCount} 次符号为 ${signOfSwaps(swapCount)}`,
          `det A = ${pivotProduct} = ${determinant}`,
          "每步行变换可逆：增广矩阵同解",
        ),
        row(
          "例 1.3",
          `对照：消元后最后一行 ${augRowText(contrastRow)}`,
          `0 = ${ratToText(contrastRow[3])} 矛盾 → 无解`,
          `r(A)=${contrastStatus.rankA} < r(Ã)=${contrastStatus.rankAug}，奇异`,
        ),
      ]
    : [
        row(
          swapLabel(firstSwap.op),
          `${augRowText(firstSwap.before.matrix[0])} and ${augRowText(firstSwap.before.matrix[1])} trade places`,
          `b: ${ratToText(firstSwap.before.matrix[0][3])} and ${ratToText(firstSwap.before.matrix[1][3])} swap along`,
          `Leading ${ratToText(firstSwapPivot)} avoids fractions; same solution set`,
        ),
        row(
          "Elim 1",
          `${elimLabels(firstColumnElims)}: ${augRowText(firstColumnElims[0].beforeRow)} → ${augRowText(firstColumnElims[0].afterRow)}; ${augRowText(firstColumnElims[1].beforeRow)} → ${augRowText(firstColumnElims[1].afterRow)}`,
          `b: ${combineRowText(firstColumnElims[0])}; ${combineRowText(firstColumnElims[1])}`,
          `Pivot ${ratToText(firstSwapPivot)} clears the column below`,
        ),
        row(
          "Elim 2",
          `Swap ${swapLabel(secondSwap.op)} first; then ${elimLabels(secondColumnElims)}: ${eliminationRowText(secondColumnElims[0])}`,
          `b: ${combineRowText(secondColumnElims[0])}`,
          `No fractional multiplier; pivots ${pivots.join(", ")}`,
        ),
        row(
          "Back-sub",
          backSub,
          `${variablesTuple}=(${solutionText})`,
          `Check row 1: ${productCheckText(preset.matrix[0], status.solution)}`,
        ),
        row(
          "det A",
          `Pivots ${pivots.join(", ")}; ${swapCount} swaps give sign ${signOfSwaps(swapCount)}`,
          `det A = ${pivotProduct} = ${determinant}`,
          "Every row operation is reversible: same solution set",
        ),
        row(
          "Example 1.3",
          `Contrast: the last row becomes ${augRowText(contrastRow)}`,
          `0 = ${ratToText(contrastRow[3])} is a contradiction → no solution`,
          `r(A)=${contrastStatus.rankA} < r(Ã)=${contrastStatus.rankAug}; singular`,
        ),
      ];

  const title = lang === "zh"
    ? "先换行选小主元，再消元追踪增广列"
    : "Swap to a simple pivot, then eliminate and track the augmented column";
  const takeaway = lang === "zh"
    ? `例 1 先把首元为 1 的方程换到第一行，消元后再交换 ${ROW_LABELS[1]}、${ROW_LABELS[2]} 避免分数。主元 ${pivots.join("、")}，增广列同步变为 (${valueListText(finalState.matrix.map(line => line[3]), ",")})，同解方程组回代得 ${variablesTuple}=(${solutionText})，两次换行后 det A = ${pivotProduct} = ${determinant}。`
    : `Example 1 first swaps the equation whose leading entry is 1 into row 1, then swaps rows 2 and 3 to avoid fractions. The pivots are ${pivots.join(", ")}; b becomes (${valueListText(finalState.matrix.map(line => line[3]), ",")}), back substitution gives ${variablesTuple}=(${solutionText}), and two swaps leave det A = ${pivotProduct} = ${determinant}.`;
  return { title, takeaway, rows };
}

function rowReductionSnapshot(context: SceneContext, lang: Lang): SceneSnapshot {
  const group = rowPresetsFor(context);
  const text = group.id === "campus"
    ? campusRowReductionText(group, lang)
    : mitRowReductionText(group, lang);
  return { scene: "row-reduction", title: text.title, takeaway: text.takeaway, rows: text.rows };
}

/* --------------------------------------------------------------- exported */

export function discreteSnapshot(scene: string, context: SceneContext, lang: string): SceneSnapshot | undefined {
  const language: Lang = lang === "en" ? "en" : "zh";
  if (scene === "logic-counterexample") {
    if (context.book === "campus-discrete-mathematics" && context.chapter === "01-propositional-logic") {
      return logicSnapshot(language);
    }
    return undefined;
  }
  if (scene === "relation-closure") {
    if (context.book === "campus-discrete-mathematics" && context.chapter === "04-relations-and-functions") {
      return closureSnapshot(language);
    }
    return undefined;
  }
  if (scene === "row-reduction") {
    const known =
      (context.book === "campus-linear-algebra-analytic-geometry" && context.chapter === "4-1-elimination-method") ||
      (context.book === "mit-linear-algebra" && context.chapter === "02-elimination");
    if (known) return rowReductionSnapshot(context, language);
    return undefined;
  }
  return undefined;
}
