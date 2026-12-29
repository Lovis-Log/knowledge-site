// Server-only snapshot builder for the visual-modelling scenes.
// Never import this module from client components or ship its output for
// unrelated chapters: pages pass the returned outline to the authorised
// chapter reader only. Every value is derived from the same pure model the
// interactive scene uses, localised to the chapter language.

import type { SceneContext, SceneSnapshot } from "../components/interactive/types";
import {
  LP_PRESETS,
  lpOptimum,
  lpSlacks,
  lpVertices,
} from "../components/interactive/scenes/lp-support-model";
import {
  FIT_SAMPLE_CONFIG,
  fitLine,
  fitSummary,
} from "../components/interactive/scenes/fit-vs-interpolate-model";
import {
  LS_PRESETS,
  lsChecks,
  lsClosedForm,
  lsLine,
  lsOptimumIndices,
  lsResiduals,
} from "../components/interactive/scenes/least-squares-model";

function num(value: number, digits = 3): string {
  if (Math.abs(value) < 0.5 * 10 ** -digits) return "0";
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded).replace("-", "−");
}

function fraction(value: number, maxDenominator = 12): string {
  if (Math.abs(value) < 1e-9) return "0";
  const sign = value < 0 ? "−" : "";
  const magnitude = Math.abs(value);
  if (Math.abs(magnitude - Math.round(magnitude)) < 1e-9) {
    return `${sign}${Math.round(magnitude)}`;
  }
  for (let denominator = 2; denominator <= maxDenominator; denominator += 1) {
    const numerator = Math.round(magnitude * denominator);
    if (Math.abs(magnitude - numerator / denominator) < 1e-9) {
      if (numerator % denominator === 0) {
        return `${sign}${numerator / denominator}`;
      }
      return `${sign}${numerator}/${denominator}`;
    }
  }
  return `${sign}${num(magnitude, 3)}`;
}

function lpSnapshot(presetId: "modeling" | "bakery", en: boolean): SceneSnapshot {
  const preset = LP_PRESETS[presetId];
  if (presetId === "bakery") {
    const optimum = lpOptimum("bakery", preset.tDefault10);
    const corner = optimum.points[0];
    const slacks = lpSlacks("bakery", corner);
    const slackOf = (id: string) => slacks.find(item => item.id === id)?.value ?? 0;
    const dual = preset.dual!;
    const vertexValue = (x: number, y: number) => num(preset.scale * (x + y), 0);
    const otherVertices = lpVertices("bakery").filter(
      point => !(point.x === corner.x && point.y === corner.y),
    );
    const otherText = otherVertices
      .map(point => `(${num(point.x)}, ${num(point.y)}) ${en ? "$" : ""}${vertexValue(point.x, point.y)}${en ? "" : " 美元"}`)
      .join(" · ");
    return {
      scene: "lp-support",
      title: en
        ? "How does the $100 dual bound meet the optimal corner in the bake sale?"
        : "烘焙问题里，100 美元的上界和最优角点怎样对上？",
      takeaway: en
        ? "Eggs and sugar both bind at (3, 2) while 10.5 cups of flour remain; the dual weights (4, 8, 0) give a $100 upper bound in the same dollar units, matching the optimum."
        : "蛋和糖两条约束在 (3, 2) 处同时收紧，面粉还剩 10.5 杯；对偶权重 (4, 8, 0) 用同一美元口径给出上界 100 美元，与最优值相等。",
      rows: en
        ? [
            ["Optimal corner", "(3, 2)", `z = 20×3 + 20×2 = $${num(optimum.z, 0)}`, "The egg and sugar constraints are both tight"],
            ["Slack", `eggs ${num(slackOf("eggs"))}, sugar ${num(slackOf("sugar"))}`, `flour ${num(slackOf("flour"))} cups`, "The flour constraint 1.5x₁ ≤ 15 is redundant on the feasible region"],
            ["Dual upper bound", `y = (${dual.weights.join(", ")})`, `4×9 + 8×8 + 0×15 = $${num(dual.bound, 0)}`, "Same dollar units as the objective; the bound equals the optimum"],
            ["Vertex values", otherText, "Maximum at (3, 2)", "Every other vertex is below $100"],
          ]
        : [
            ["最优角点", "(3, 2)", `z = 20×3 + 20×2 = ${num(optimum.z, 0)} 美元`, "蛋与糖两条约束同时收紧"],
            ["松弛量", `蛋 ${num(slackOf("eggs"))}，糖 ${num(slackOf("sugar"))}`, `面粉 ${num(slackOf("flour"))} 杯`, "面粉约束 1.5x₁ ≤ 15 在可行域内多余"],
            ["对偶上界", `y = (${dual.weights.join(", ")})`, `4×9 + 8×8 + 0×15 = ${num(dual.bound, 0)} 美元`, "与目标函数同为美元口径，上界等于最优值"],
            ["顶点目标值", otherText, "最大在 (3, 2)", "其余角点都低于 100 美元"],
          ],
    };
  }
  const atDefault = lpOptimum("modeling", 10);
  const corner = atDefault.points[0];
  const edgeHalf = lpOptimum("modeling", 5);
  const edgeTwo = lpOptimum("modeling", 20);
  const point = (p: { x: number; y: number }) => `(${num(p.x)}, ${num(p.y)})`;
  const slacks = lpSlacks("modeling", corner);
  return {
    scene: "lp-support",
    title: en
      ? "Where does the objective line touch the feasible region?"
      : "目标直线移到哪条边，最优解什么时候不唯一？",
    takeaway: en
      ? "Slide the objective line along c: the last point it touches is optimal. Touching one vertex gives a unique optimum; lying along an edge makes every point of that edge optimal."
      : "目标直线沿 c 方向平移，可行域最后被碰到的位置就是最优解：碰到单个顶点时唯一，碰到整条边时整条边都是最优解。",
    rows: en
      ? [
          ["Default t = 1", "z = x₁ + x₂", `Unique optimal corner ${point(corner)}, z* = ${num(atDefault.z)}`, `Both constraints are tight: slacks ${slacks.map(item => num(item.value)).join(", ")}`],
          ["Rotate to t = 0.5", "z = x₁ + 0.5x₂", `Whole edge ${point(edgeHalf.points[0])}–${point(edgeHalf.points[1])} optimal, z* = ${num(edgeHalf.z)}`, "2x₁ + x₂ = 6 is parallel to the objective lines"],
          ["Rotate to t = 2", "z = x₁ + 2x₂", `Whole edge ${point(edgeTwo.points[0])}–${point(edgeTwo.points[1])} optimal, z* = ${num(edgeTwo.z)}`, "x₁ + 2x₂ = 6 is parallel to the objective lines"],
          ["Slide the objective line", "z = k, 0 ≤ k ≤ z* on the region", "The last point it touches is optimal", "A line beyond the optimum meets the region nowhere"],
        ]
      : [
          ["默认 t = 1", "z = x₁ + x₂", `唯一最优角点 ${point(corner)}，z* = ${num(atDefault.z)}`, `两条约束都收紧，松弛量 ${slacks.map(item => num(item.value)).join("、")}`],
          ["转到 t = 0.5", "z = x₁ + 0.5x₂", `整条边 ${point(edgeHalf.points[0])}–${point(edgeHalf.points[1])} 最优，z* = ${num(edgeHalf.z)}`, "2x₁ + x₂ = 6 与目标等值线平行"],
          ["转到 t = 2", "z = x₁ + 2x₂", `整条边 ${point(edgeTwo.points[0])}–${point(edgeTwo.points[1])} 最优，z* = ${num(edgeTwo.z)}`, "x₁ + 2x₂ = 6 与目标等值线平行"],
          ["平移目标直线", "z = k，可行域内 0 ≤ k ≤ z*", "最后碰到的点就是最优解", "越过最优值的直线与可行域无公共点"],
        ],
  };
}

function fitSnapshot(en: boolean): SceneSnapshot {
  const points = FIT_SAMPLE_CONFIG.initial;
  const summary = fitSummary(points);
  const fit = fitLine(points);
  const maxResidual = summary.interpolation ? num(summary.interpolation.maxNodeResidual, 3) : "—";
  return {
    scene: "fit-vs-interpolate",
    title: en
      ? "Interpolation hits every point, fitting stays close overall: what happens when the middle sample moves?"
      : "插值逐点穿过，拟合整体最近：拖动中间样本会怎样？",
    takeaway: en
      ? "The interpolating curve is pinned at every sample, so its node residuals are all zero; the least-squares line only minimises the sum of squared vertical residuals. When the middle sample shares its x with another point, no interpolating function exists."
      : "插值曲线被每个样本钉住，节点残差全为 0；最小二乘直线只让竖直残差平方和最小。中间样本与另一点横坐标相同时，插值函数不存在。",
    rows: en
      ? [
          ["Interpolating polynomial", "Degree 4 through all 5 samples", `Max node |residual| = ${maxResidual} (all zero)`, "Pinned at every point; a high-degree curve may swing between nodes"],
          ["Least-squares line", `y = ${num(fit.b0)} + ${num(fit.b1)}x`, `Σeᵢ² = ${num(fit.sse, 3)}`, "Misses the points but minimises the vertical residual sum of squares"],
          ["Repeated x", "Two samples share x, e.g. x = 2", "No interpolating curve exists", "Interpolation needs distinct xᵢ; the least-squares line can still be computed"],
        ]
      : [
          ["插值多项式", "4 次多项式通过全部 5 个样本", `节点最大 |残差| = ${maxResidual}（全为 0）`, "逐点钉死，高次曲线在节点之间可能摆动"],
          ["最小二乘直线", `y = ${num(fit.b0)} + ${num(fit.b1)}x`, `Σeᵢ² = ${num(fit.sse, 3)}`, "不逐点通过，让竖直残差平方和最小"],
          ["横坐标重复时", "两个样本 x 相同，如 x = 2", "插值曲线不存在", "插值要求 xᵢ 互不相同；最小二乘直线仍可计算"],
        ],
  };
}

function lsModelingSnapshot(en: boolean): SceneSnapshot {
  const preset = LS_PRESETS.modeling;
  const optimum = lsClosedForm(preset.points);
  const defaultLine = lsLine(preset, preset.defaultI0, preset.defaultI1);
  const defaultSse = lsChecks(preset.points, defaultLine.b0, defaultLine.b1).sse;
  const defaultResiduals = lsResiduals(preset.points, defaultLine.b0, defaultLine.b1);
  const optimalResiduals = lsResiduals(preset.points, optimum.b0, optimum.b1);
  return {
    scene: "least-squares",
    title: en
      ? "How do you drag the line so the vertical residual sum of squares reaches its minimum?"
      : "怎样拖动直线，让竖直残差平方和降到最小？",
    takeaway: en
      ? `Residuals are vertical offsets yᵢ − (b₀ + b₁xᵢ). The sum of squares is smallest at the least-squares solution (b₀, b₁) = (${num(optimum.b0)}, ${num(optimum.b1)}), where Σeᵢ² = ${num(optimum.sse)}. The vertical segments are not perpendicular distances to the line.`
      : `残差是样本点到直线的竖直距离 yᵢ − (b₀ + b₁xᵢ)。平方和在最小二乘解 (b₀, b₁) = (${num(optimum.b0)}, ${num(optimum.b1)}) 处取最小值 ${num(optimum.sse)}；图中的竖直残差不是点到直线的垂距。`,
    rows: en
      ? [
          ["Start (0.4, 1.4)", "ŷ = 0.4 + 1.4x", `Σeᵢ² = ${num(defaultSse, 3)}`, `Vertical residuals ${defaultResiduals.map(value => num(value, 2)).join(", ")}`],
          ["Least-squares solution (0.2, 1.8)", "ŷ = 0.2 + 1.8x", `Σeᵢ² = ${num(optimum.sse, 3)}`, `Vertical residuals ${optimalResiduals.map(value => num(value, 2)).join(", ")}; minimum sum of squares`],
          ["Supplementary univariate slice", "x = 1, 2, 3, 4, 5", "y = 2, 4, 5, 8, 9", "Not the textbook multivariate data; vertical residuals are not perpendicular distances"],
        ]
      : [
          ["起点 (0.4, 1.4)", "ŷ = 0.4 + 1.4x", `Σeᵢ² = ${num(defaultSse, 3)}`, `竖直残差 ${defaultResiduals.map(value => num(value, 2)).join("、")}`],
          ["最小二乘解 (0.2, 1.8)", "ŷ = 0.2 + 1.8x", `Σeᵢ² = ${num(optimum.sse, 3)}`, `竖直残差 ${optimalResiduals.map(value => num(value, 2)).join("、")}，平方和最小`],
          ["补充单变量切片", "x = 1, 2, 3, 4, 5", "y = 2, 4, 5, 8, 9", "非原书多元数据；竖直残差不是点到直线的垂距"],
        ],
  };
}

function lsLectureSnapshot(en: boolean): SceneSnapshot {
  const preset = LS_PRESETS.la16;
  const fit = lsClosedForm(preset.points);
  const indices = lsOptimumIndices(preset);
  const line = lsLine(preset, indices.i0, indices.i1);
  const checks = lsChecks(preset.points, line.b0, line.b1);
  const dot = (value: number) => (Math.abs(value) < 1e-9 ? "0" : num(value, 3));
  const residualVector = `(${checks.residuals.map(value => fraction(value)).join(", ")})`;
  const cText = fraction(line.b0);
  const dText = fraction(line.b1);
  const slopeTerm = dText === "1/2" ? "t/2" : `${dText}t`;
  const sseText = fraction(checks.sse);
  return {
    scene: "least-squares",
    title: en
      ? `At C = ${cText} and D = ${dText}, is the residual orthogonal to both columns of A?`
      : `在 C = ${cText}、D = ${dText} 处，残差真的与 A 的两列正交吗？`,
    takeaway: en
      ? `The vertical residual e = b − (C + Dt) = ${residualVector} satisfies e·(1,1,1) = 0 and e·(1,2,3) = 0, which is the normal equation AᵀA x̂ = Aᵀb. The minimum residual sum of squares is ${sseText}.`
      : `竖直残差 e = b − (C + Dt) = ${residualVector} 满足 e·(1,1,1) = 0 且 e·(1,2,3) = 0，对应正规方程 AᵀA x̂ = Aᵀb；最小残差平方和为 ${sseText}。`,
    rows: en
      ? [
          ["Optimal line", `C = ${cText}, D = ${dText}`, `b = ${cText} + ${slopeTerm}`, "Solved from the normal equations AᵀA x̂ = Aᵀb"],
          ["Residual vector e", residualVector, `e·(1,1,1) = ${dot(checks.sumResidual)}`, "Orthogonal to column 1 of A, (1,1,1)"],
          ["Column check", `e·(1,2,3) = ${dot(checks.sumXResidual)}`, "Orthogonal to column 2 of A, (1,2,3)", "Both dot products vanish exactly at the normal equations"],
          ["Sum of squares", `Q = ${sseText} ≈ ${num(checks.sse, 3)}`, "Vertical residuals yᵢ − (C + Dtᵢ)", "The picture draws vertical residuals, not perpendicular distances to the line"],
        ]
      : [
          ["最优直线", `C = ${cText}，D = ${dText}`, `b = ${cText} + ${slopeTerm}`, "由正规方程 AᵀA x̂ = Aᵀb 解得"],
          ["残差向量 e", residualVector, `e·(1,1,1) = ${dot(checks.sumResidual)}`, "与 A 的第 1 列 (1,1,1) 正交"],
          ["列正交检验", `e·(1,2,3) = ${dot(checks.sumXResidual)}`, "与 A 的第 2 列 (1,2,3) 正交", "两个点积为 0 等价于正规方程"],
          ["残差平方和", `Q = ${sseText} ≈ ${num(checks.sse, 3)}`, "竖直残差 yᵢ − (C + Dtᵢ)", "图中画的是竖直残差，不是点到直线的垂距"],
        ],
  };
}

export function modelingSnapshot(
  scene: string,
  context: SceneContext,
  lang: string,
): SceneSnapshot | undefined {
  const en = lang === "en";
  if (scene === "lp-support") {
    if (context.book === "python-math-modeling" && context.chapter === "05-linear-programming") {
      return lpSnapshot("modeling", en);
    }
    if (context.book === "mit-discrete-applied-mathematics" && context.chapter === "12-linear-programming") {
      return lpSnapshot("bakery", en);
    }
    return undefined;
  }
  if (scene === "fit-vs-interpolate") {
    if (context.book === "python-math-modeling" && context.chapter === "07-interpolation-and-fitting") {
      return fitSnapshot(en);
    }
    return undefined;
  }
  if (scene === "least-squares") {
    if (context.book === "python-math-modeling" && context.chapter === "12-regression-analysis") {
      return lsModelingSnapshot(en);
    }
    if (context.book === "mit-linear-algebra" && context.chapter === "16-least-squares") {
      return lsLectureSnapshot(en);
    }
    return undefined;
  }
  return undefined;
}
