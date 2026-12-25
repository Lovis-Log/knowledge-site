"use client";

import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { UiText } from "./ui-text";
import { ZoomImage } from "./zoom-image";

const Scene = lazy(() => import("./interactive"));

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function StudyScene({ scene, fallback }: { scene: string; fallback?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!frame.current || !("IntersectionObserver" in window)) return setReady(true);
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "480px" });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  const image = fallback && <ZoomImage src={fallback} alt="交互图的静态示意图 / Static illustration" />;
  const pending = <UiText zh="正在载入交互图…" en="Loading interactive figure…" />;
  return (
    <div ref={frame} data-highlight-ignore="true" data-study-scene={scene}>
      {ready ? (
        <SceneBoundary key={scene} fallback={image || <UiText zh="交互图暂时无法显示" en="Interactive figure unavailable" />}>
          <Suspense fallback={pending}><Scene scene={scene} /></Suspense>
        </SceneBoundary>
      ) : pending}
    </div>
  );
}
