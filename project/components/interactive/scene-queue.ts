import type { SceneLoader, SceneModule } from "./scene-loaders";

export function createSceneQueue(limit = 2) {
  const modules = new Map<string, Promise<SceneModule>>();
  const waiting = new Map<string, () => void>();
  let active = 0;
  function pump() {
    while (active < limit && waiting.size) {
      const id = waiting.keys().next().value!;
      const start = waiting.get(id)!;
      waiting.delete(id);
      active++;
      start();
    }
  }
  return function load(id: string, loader: SceneLoader, urgent = false) {
    let request = modules.get(id);
    if (!request) {
      request = new Promise<SceneModule>((resolve, reject) => {
        waiting.set(id, () => {
          Promise.resolve().then(loader).then(resolve, error => {
            modules.delete(id);
            reject(error);
          }).finally(() => { active--; pump(); });
        });
      });
      modules.set(id, request);
    }
    if (urgent && waiting.has(id)) {
      const rest = [...waiting];
      const selected = waiting.get(id)!;
      waiting.clear();
      waiting.set(id, selected);
      for (const [key, start] of rest) waiting.set(key, start);
    }
    pump();
    return request;
  };
}

export const loadScene = createSceneQueue();
