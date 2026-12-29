import type { ComponentType } from "react";
import type { SceneComponentProps } from "./types";

export type SceneModule = { default: ComponentType<SceneComponentProps> };
export type SceneLoader = () => Promise<SceneModule>;
export const sceneLoaders = {
  "knapsack-order": () => import("./scenes/knapsack-order").then(m => ({ default: m.KnapsackOrderScene })),
} satisfies Record<string, SceneLoader>;

export function directLoader(scene: string): SceneLoader | undefined {
  return Object.hasOwn(sceneLoaders, scene) ? sceneLoaders[scene as keyof typeof sceneLoaders] : undefined;
}
