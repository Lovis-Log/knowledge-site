import type { RefObject } from "react";
import { directLoader, type SceneLoader, type SceneModule } from "./scene-loaders";
import { loadScene } from "./scene-queue";

function legacy(scene: string): SceneLoader {
  return async () => {
    const registry = await import("./registry");
    const definition = registry.getInteractiveScene(scene);
    if (!definition) throw new Error("Unknown scene");
    return { default: definition.Component };
  };
}

type Binding = {
  scene: string;
  instance: string;
  attempt: number;
  host: HTMLDivElement;
  still: RefObject<HTMLDivElement | null>;
  action: RefObject<HTMLButtonElement | null>;
  explicitFocus: RefObject<boolean>;
  activate: RefObject<() => void>;
  ready: RefObject<() => void>;
  fail: RefObject<() => void>;
  setModule: (value: SceneModule | undefined) => void;
  setStatus: (value: "waiting" | "live" | "failed") => void;
};

export function bindScene({ scene, instance, attempt, host, still, action, explicitFocus,
  activate, ready, fail, setModule, setStatus }: Binding) {
  let disposed = false, loaded = false;
  let firstFrame = false, stayStatic = false, visible = false, started = false, requested = false;
  let timer: number | undefined;
  let warm: IntersectionObserver | undefined, viewport: IntersectionObserver | undefined;
  const current = () => !disposed && !stayStatic;
  const mark = (name: string) => performance.mark?.("study:" + instance + ":" + name);
  const stop = () => {
    clearTimeout(timer);
    warm?.disconnect();
    viewport?.disconnect();
  };
  const failure = () => {
    if (!current()) return;
    stayStatic = true;
    stop();
    setModule(undefined);
    setStatus("failed");
    mark("fallback");
  };
  const swap = () => {
    if (!current() || !firstFrame || document.hidden || !visible) return;
    const focusBlocked = still.current?.contains(document.activeElement) || document.querySelector(".lightbox");
    if (focusBlocked) return;
    mark("ready");
    setStatus("live");
    document.removeEventListener("visibilitychange", resume);
    stop();
    document.removeEventListener("focusin", swap);
    document.removeEventListener("focusout", deferSwap);
  };
  const deferSwap = () => queueMicrotask(swap);
  const drawn = () => {
    if (!current() || firstFrame) return;
    firstFrame = true;
    clearTimeout(timer);
    mark("first-frame");
    swap();
  };
  const request = (mount: boolean, explicit = false) => {
    if (!current() || document.hidden) return;
    if (mount && !started) {
      started = true;
      setStatus("waiting");
      timer = window.setTimeout(failure, 8000);
    }
    if (!requested) { mark("import"); requested = true; }
    loadScene(scene, directLoader(scene) ?? legacy(scene), explicit || mount).then(result => {
      if (!current()) return;
      if (!loaded) mark("loaded");
      loaded = true;
      if (visible && started && !document.hidden) setModule(result);
    }, failure);
  };
  const start = () => {
    visible = true;
    explicitFocus.current = document.activeElement === action.current;
    request(true, true);
  };
  const resume = () => {
    if (document.hidden || !visible) return;
    if (firstFrame) swap();
    else request(true);
  };
  activate.current = start;
  ready.current = drawn;
  fail.current = failure;
  host.addEventListener("study-drawn", drawn);
  host.addEventListener("study-failed", failure);
  document.addEventListener("focusin", swap);
  document.addEventListener("focusout", deferSwap);
  document.addEventListener("visibilitychange", resume);
  const connection = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string}}).connection;
  if ("IntersectionObserver" in window) {
    if (!connection?.saveData && !/2g/.test(connection?.effectiveType ?? "")) {
      warm = new IntersectionObserver(entries => {
        if (entries.at(-1)?.isIntersecting && !document.hidden) {
          mark("warm");
          request(false);
          warm?.disconnect();
        }
      }, { rootMargin: ["knapsack-order", "epsilon-n-compare", "ode-phase-field"].includes(scene) ? "800px" : "480px" });
      warm.observe(host);
    }
    viewport = new IntersectionObserver(entries => {
      visible = Boolean(entries.at(-1)?.isIntersecting);
      if (visible) { mark("visible"); resume(); }
      else if (!firstFrame && started) { clearTimeout(timer); started = false; }
    });
    viewport.observe(host);
  }
  if (attempt) start();
  return () => {
    disposed = true;
    stop();
    host.removeEventListener("study-drawn", drawn);
    host.removeEventListener("study-failed", failure);
    document.removeEventListener("focusin", swap);
    document.removeEventListener("focusout", deferSwap);
    document.removeEventListener("visibilitychange", resume);
  };
}
