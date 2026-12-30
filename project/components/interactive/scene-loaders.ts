import type { ComponentType } from "react";
import type { SceneComponentProps } from "./types";

export type SceneModule = { default: ComponentType<SceneComponentProps> };
export type SceneLoader = () => Promise<SceneModule>;
export const sceneLoaders = {
  "knapsack-order": () => import("./scenes/knapsack-order").then(m => ({ default: m.KnapsackOrderScene })),
  "heat-stencil": () => import("./scenes/heat-stencil").then(m => ({ default: m.HeatStencilScene })),
  "backward-choice": () => import("./scenes/backward-choice").then(m => ({ default: m.BackwardChoiceScene })),
  "epsilon-n-compare": () => import("./scenes/epsilon-n-compare").then(m => ({ default: m.EpsilonNCompareScene })),
  "ode-phase-field": () => import("./scenes/ode-phase-field").then(m => ({ default: m.OdePhaseFieldScene })),
  "derivative-secant": () => import("./scenes/derivative-secant").then(m => ({ default: m.DerivativeSecantScene })),
  "array-offset": () => import("./scenes/array-offset").then(m => ({ default: m.ArrayOffsetScene })),
  "loop-control": () => import("./scenes/loop-control").then(m => ({ default: m.LoopControlScene })),
  "merge-windows": () => import("./scenes/merge-windows").then(m => ({ default: m.MergeWindowsScene })),
  "motion-trace": () => import("./scenes/motion-trace").then(m => ({ default: m.MotionTraceScene })),
  "work-area": () => import("./scenes/work-area").then(m => ({ default: m.WorkAreaScene })),
  "slit-width": () => import("./scenes/slit-width").then(m => ({ default: m.SlitWidthScene })),
  "polarizer-angle": () => import("./scenes/polarizer-angle").then(m => ({ default: m.PolarizerAngleScene })),
  "epsilon-delta": () => import("./scenes/epsilon-delta").then(m => ({ default: m.EpsilonDeltaScene })),
  "bisect-bracket": () => import("./scenes/bisect-bracket").then(m => ({ default: m.BisectBracketScene })),
  "mean-value": () => import("./scenes/mean-value").then(m => ({ default: m.MeanValueScene })),
  "newton-steps": () => import("./scenes/newton-steps").then(m => ({ default: m.NewtonStepsScene })),
  "area-rate": () => import("./scenes/area-rate").then(m => ({ default: m.AreaRateScene })),
  "logic-counterexample": () => import("./scenes/logic-counterexample").then(m => ({ default: m.LogicCounterexampleScene })),
  "relation-closure": () => import("./scenes/relation-closure").then(m => ({ default: m.RelationClosureScene })),
  "row-reduction": () => import("./scenes/row-reduction").then(m => ({ default: m.RowReductionScene })),
  "basis-coordinates": () => import("./scenes/basis-coordinates").then(m => ({ default: m.BasisCoordinatesScene })),
  "dot-projection": () => import("./scenes/dot-projection").then(m => ({ default: m.DotProjectionScene })),
  "quadric-slices": () => import("./scenes/quadric-slices").then(m => ({ default: m.QuadricSlicesScene })),
  "lp-support": () => import("./scenes/lp-support").then(m => ({ default: m.LpSupportScene })),
  "fit-vs-interpolate": () => import("./scenes/fit-vs-interpolate").then(m => ({ default: m.FitVsInterpolateScene })),
  "least-squares": () => import("./scenes/least-squares").then(m => ({ default: m.LeastSquaresScene })),
  "taylor-approx": () => import("./scenes/taylor-approx").then(m => ({ default: m.TaylorApproxScene })),
  "linear-transform": () => import("./scenes/linear-transform").then(m => ({ default: m.LinearTransformScene })),
  "shm-phasor": () => import("./scenes/shm-phasor").then(m => ({ default: m.ShmPhasorScene })),
  "standing-wave": () => import("./scenes/standing-wave").then(m => ({ default: m.StandingWaveScene })),
  "dijkstra-step": () => import("./scenes/dijkstra-step").then(m => ({ default: m.DijkstraStepScene })),
  "recursion-stack": () => import("./scenes/recursion-stack").then(m => ({ default: m.RecursionStackScene })),
  "linked-list-insert": () => import("./scenes/linked-list-insert").then(m => ({ default: m.LinkedListInsertScene })),
  "quadratic-principal-axes": () => import("./scenes/quadratic-principal-axes").then(m => ({ default: m.QuadraticPrincipalAxesScene })),
  "euler-handshake": () => import("./scenes/euler-handshake").then(m => ({ default: m.EulerHandshakeScene })),
  "riemann-sum-integral": () => import("./scenes/riemann-sum-integral").then(m => ({ default: m.RiemannSumIntegralScene })),
  "young-interference": () => import("./scenes/young-interference").then(m => ({ default: m.YoungInterferenceScene })),
  "gradient-descent": () => import("./scenes/gradient-descent").then(m => ({ default: m.GradientDescentScene })),
  "nash-payoff-matrix": () => import("./scenes/nash-payoff-matrix").then(m => ({ default: m.NashPayoffMatrixScene })),
  "attention-weights": () => import("./scenes/attention-weights").then(m => ({ default: m.AttentionWeightsScene })),
  "fourier-epicycles": () => import("./scenes/fourier-epicycles").then(m => ({ default: m.FourierEpicyclesScene })),
  "svd-geometry": () => import("./scenes/svd-geometry").then(m => ({ default: m.SvdGeometryScene })),
  "max-flow-augment": () => import("./scenes/max-flow-augment").then(m => ({ default: m.MaxFlowAugmentScene })),
  "huffman-tree-builder": () => import("./scenes/huffman-tree-builder").then(m => ({ default: m.HuffmanTreeBuilderScene })),
  "agent-loop-budget": () => import("./scenes/agent-loop-budget").then(m => ({ default: m.AgentLoopBudgetScene })),
  "monte-carlo-pi": () => import("./scenes/monte-carlo-pi").then(m => ({ default: m.MonteCarloPiScene })),
} satisfies Record<string, SceneLoader>;

export function directLoader(scene: string): SceneLoader | undefined {
  return Object.hasOwn(sceneLoaders, scene) ? sceneLoaders[scene as keyof typeof sceneLoaders] : undefined;
}
