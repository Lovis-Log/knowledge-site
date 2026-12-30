"use client";

import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { SceneModule } from "./scene-loaders";
import type { SceneContext, SceneSnapshot } from "./types";
import { UiText } from "../ui-text";
import { ZoomImage } from "../zoom-image";

class SceneBoundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function Mounted({ children, ready }: { children: ReactNode; ready: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!stage.current?.querySelector("canvas")) ready();
  }, [ready]);
  return <div ref={stage}>{children}</div>;
}

export type StudySceneProps = {
  scene: string; fallback?: string; instance?: string; sceneContext?: SceneContext; snapshot?: SceneSnapshot;
};

export function SceneHost(props: StudySceneProps & { children: ReactNode }) {
  const { scene, fallback, snapshot, sceneContext, instance = scene } = props;
  const frame = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const generation = useRef(0);
  const [hydrated, setHydrated] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [module, setModule] = useState<SceneModule>();
  const [status, setStatus] = useState<"static" | "waiting" | "live" | "failed">("static");
  const explicitFocus = useRef(false);
  const activate = useRef<() => void>(() => {});
  const ready = useRef<() => void>(() => {});
  const fail = useRef<() => void>(() => {});
  // A disposed canvas may still have callbacks queued during a retry.
  const activeAttempt = useRef(0);
  const onReady = useCallback(() => { if (activeAttempt.current === attempt) ready.current(); }, [attempt]);
  const onError = useCallback(() => { if (activeAttempt.current === attempt) fail.current(); }, [attempt]);

  useEffect(() => {
    const host = frame.current!;
    const token = ++generation.current;
    activeAttempt.current = attempt;
    let release: (() => void) | undefined;
    const failLoad = () => {
      if (token !== generation.current) return;
      generation.current++;
      setStatus("failed");
      setHydrated(true);
    };
    const timer = window.setTimeout(failLoad, 8000);
    import("./scene-runtime").then(({ bindScene }) => {
      if (token !== generation.current) return;
      clearTimeout(timer);
      release = bindScene({ scene, instance, attempt, host, still, action, explicitFocus,
        activate, ready, fail, setModule, setStatus });
      setHydrated(true);
    }).catch(failLoad);
    return () => {
      activeAttempt.current = -1;
      generation.current++;
      clearTimeout(timer);
      release?.();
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
  const heights = snapshot?.minHeights;
  const layout = heights ? Object.fromEntries(heights.map((value,i) => ["--scene-h" + i, value + "px"])) as CSSProperties : undefined;
  return <div ref={frame} data-highlight-ignore="true" data-study-scene={scene} data-scene-state={status}>
    <div className="study-stack" style={layout}>
      <div className="study-static" ref={still} aria-hidden={live} inert={live}>{props.children}</div>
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
      <button type="button" disabled={!hydrated} ref={action} onClick={() => {
        if (failed) { setHydrated(false); setStatus("static"); setAttempt(n => n + 1); }
        else activate.current();
      }}>{failed ? <UiText zh="重试交互" en="Retry" /> : <UiText zh="启用交互" en="Enable interaction" />}</button>
      {failed && <span role="status"><UiText zh="可继续看静图" en="Static view available" /></span>}
    </div>
    {(snapshot?.jobs || (snapshot?.precedingImage && failed)) && fallback && <details className="study-original" open={failed || undefined}>
      <summary><UiText zh="查看原图" en="View original figure" /></summary>
      <ZoomImage src={fallback} alt={snapshot.alt} />
    </details>}
  </div>;
}
