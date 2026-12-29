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
} satisfies Record<string, SceneLoader>;

export function directLoader(scene: string): SceneLoader | undefined {
  return Object.hasOwn(sceneLoaders, scene) ? sceneLoaders[scene as keyof typeof sceneLoaders] : undefined;
}
