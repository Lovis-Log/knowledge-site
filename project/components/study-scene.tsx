"use client";

import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { directLoader, type SceneLoader, type SceneModule } from "./interactive/scene-loaders";
import { loadScene } from "./interactive/scene-queue";
import { KnapsackView } from "./interactive/knapsack-view";
import type { SceneContext, SceneSnapshot } from "./interactive/types";
import { UiText } from "./ui-text";
import { ZoomImage } from "./zoom-image";

class SceneBoundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function legacy(scene: string): SceneLoader {
  return async () => {
    const registry = await import("./interactive");
    const definition = registry.getInteractiveScene(scene);
    if (!definition) throw new Error("Unknown scene");
    return { default: definition.Component };
  };
}

function Mounted({ children, ready }: { children: ReactNode; ready: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!stage.current?.querySelector("canvas")) ready();
  }, [ready]);
  return <div ref={stage}>{children}</div>;
}

type Props = {
  scene: string; fallback?: string; instance?: string; sceneContext?: SceneContext; snapshot?: SceneSnapshot;
};

function Still({ snapshot, scene, fallback }: Props) {
  if (snapshot?.jobs && snapshot.comparison) return <KnapsackView jobs={snapshot.jobs} steps={snapshot.comparison} />;
  return <div className="study-still">
    {snapshot && <strong>{snapshot.title}</strong>}
    {fallback && <ZoomImage src={fallback} alt={snapshot?.alt ?? snapshot?.takeaway ?? scene} />}
    {snapshot?.rows && <table><tbody>{snapshot.rows.map(([label,...values], i) =>
      <tr key={i}><th scope="row">{label}</th>{values.map((value,k) => <td key={k}>{value}</td>)}</tr>)}</tbody></table>}
    {snapshot && <div>{snapshot.takeaway}</div>}
    {!snapshot && !fallback && <UiText zh="交互图示" en="Interactive figure" />}
  </div>;
}

export function StudyScene(props: Props) {
  const { scene, fallback, snapshot, sceneContext, instance = scene } = props;
  const frame = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const generation = useRef(0);
  const [attempt, setAttempt] = useState(0);
  const [module, setModule] = useState<SceneModule>();
  const [status, setStatus] = useState<"static" | "waiting" | "live" | "failed">("static");
  const explicitFocus = useRef(false);
  const activate = useRef<() => void>(() => {});
  const ready = useRef<() => void>(() => {});
  const fail = useRef<() => void>(() => {});
  const onReady = useCallback(() => ready.current(), []);
  const onError = useCallback(() => fail.current(), []);

  useEffect(() => {
    const host = frame.current!;
    const token = ++generation.current;
    let firstFrame = false, stayStatic = false, visible = false, started = false, requested = false;
    let timer: number | undefined;
    let warm: IntersectionObserver | undefined, viewport: IntersectionObserver | undefined;
    const current = () => token === generation.current && !stayStatic;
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
        mark("loaded");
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
        }, {rootMargin: "480px"});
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
      generation.current++;
      stop();
      host.removeEventListener("study-drawn", drawn);
      host.removeEventListener("study-failed", failure);
      document.removeEventListener("focusin", swap);
      document.removeEventListener("focusout", deferSwap);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [attempt, instance, scene]);

  const live = status === "live";
  const failed = status === "failed";
  useLayoutEffect(() => {
    if (live && explicitFocus.current && (document.activeElement === action.current || document.activeElement === document.body)) {
      frame.current?.querySelector<HTMLElement>(".study-live :is(button:not(:disabled),input,[tabindex='0'])")?.focus({ preventScroll: true });
    }
  }, [live]);
  const Scene = module?.default;
  return <div ref={frame} data-highlight-ignore="true" data-study-scene={scene} data-scene-state={status}>
    <div className="study-stack">
      <div className="study-static" ref={still} aria-hidden={live} inert={live}><Still {...props} /></div>
      {Scene && <div className="study-live" aria-hidden={!live} inert={!live}>
        <SceneBoundary key={attempt} fail={onError}>
          <Suspense fallback={null}>
            <Mounted ready={onReady}>
              <Scene sceneId={scene} snapshot={snapshot} sceneContext={sceneContext} onFirstFrame={onReady} onError={onError} />
            </Mounted>
          </Suspense>
        </SceneBoundary>
      </div>}
    </div>
    <div className="study-action">
      <button type="button" ref={action} onClick={() => {
        if (failed) { setStatus("static"); setAttempt(n => n + 1); }
        else activate.current();
      }}>{failed ? <UiText zh="重试交互" en="Retry" /> : <UiText zh="启用交互" en="Enable interaction" />}</button>
      {failed && <span role="status"><UiText zh="可继续看静图" en="Static view available" /></span>}
    </div>
    {snapshot?.jobs && fallback && <details className="study-original" open={failed || undefined}>
      <summary><UiText zh="查看原图" en="View original figure" /></summary>
      <ZoomImage src={fallback} alt={snapshot.alt} />
    </details>}
  </div>;
}
