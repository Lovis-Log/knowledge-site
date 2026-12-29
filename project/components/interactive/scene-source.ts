import type { SceneContext, SceneSource } from "./types";

export function instanceKey(context: SceneContext | undefined, lang: string, id: string, line?: number) {
  return [context?.book, context?.chapter, lang, id, line].join(":");
}

export function sceneProps(spec: { scene: string; fallback?: string }, source: SceneSource, lang: string, line?: number) {
  const instance = instanceKey(source.sceneContext, lang, spec.scene, line);
  const snapshot = source.sceneSnapshots?.[instance];
  return { ...spec, instance, sceneContext: source.sceneContext, snapshot: snapshot?.scene === spec.scene ? snapshot : undefined };
}
