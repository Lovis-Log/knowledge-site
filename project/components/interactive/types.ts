import type { ComponentType } from "react";

export interface BilingualText {
  zh: string;
  en: string;
}

export interface SceneContext { book: string; chapter: string }
export interface SceneSnapshot {
  scene: string;
  title: string;
  takeaway: string;
  rows?: string[][];
  alt?: string;
  precedingImage?: boolean;
  minHeights?: readonly number[];
  jobs?: import("./scenes/knapsack-order-model").Job[];
  comparison?: import("./scenes/knapsack-order-model").Comparison;
}

export interface SceneSource {
  sceneContext?: SceneContext;
  sceneSnapshots?: Record<string, SceneSnapshot>;
}

export interface InteractiveProps {
  scene: string;
}

export interface SceneComponentProps {
  sceneId: string;
  sceneContext?: SceneContext;
  snapshot?: SceneSnapshot;
  onFirstFrame?: () => void;
  onError?: (error: unknown) => void;
}

export interface SceneDefinition {
  /** Stable kebab-case identifier referenced by ```interactive\nscene: <id>\n``` */
  id: string;
  /** Primary course / discipline grouping for documentation and inspection. */
  course: string;
  /** Optional additional courses permitted to embed this interactive scene. */
  courses?: readonly string[];
  title: BilingualText;
  summary: BilingualText;
  Component: ComponentType<SceneComponentProps>;
}
