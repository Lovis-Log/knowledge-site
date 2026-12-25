"use client";

import type { InteractiveProps } from "./types";
import {
  getInteractiveScene,
  hasInteractiveScene,
  listInteractiveScenes,
  registerInteractiveScene,
} from "./registry";

export type {
  BilingualText,
  InteractiveProps,
  SceneComponentProps,
  SceneDefinition,
} from "./types";
export {
  getInteractiveScene,
  hasInteractiveScene,
  listInteractiveScenes,
  registerInteractiveScene,
};
export { InteractiveFrame } from "./interactive-frame";

/**
 * Default entry loaded lazily by the Markdown ```interactive fence renderer.
 * Throws explicitly on unknown scene ids so the outer ErrorBoundary can render
 * the declared static fallback image or safe error state.
 */
export default function InteractiveCanvas({ scene }: InteractiveProps) {
  const sceneId = typeof scene === "string" ? scene.trim() : "";
  const definition = getInteractiveScene(sceneId);
  if (!definition) {
    throw new Error(`Unknown interactive scene: "${sceneId || String(scene)}"`);
  }
  const SceneComponent = definition.Component;
  return <SceneComponent sceneId={definition.id} />;
}
