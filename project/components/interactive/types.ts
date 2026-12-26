import type { ComponentType } from "react";

export interface BilingualText {
  zh: string;
  en: string;
}

export interface InteractiveProps {
  scene: string;
}

export interface SceneComponentProps {
  sceneId: string;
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
