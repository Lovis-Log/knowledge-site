"use client";

import { animateUi, enter } from "@/lib/ui-motion";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Animate the page when its content mounts or returns from the router cache. */
export function PageEntry({ children, className, stagger = false }: { children: ReactNode; className: string; stagger?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = stagger ? root.current?.querySelectorAll<HTMLElement>("[data-entry-item]") : root.current ? [root.current] : [];
    // Bound both animation count and delay independently of release history length.
    const animations: (Animation | undefined)[] = [];
    for (const target of targets ?? []) {
      if (animations.length === 4) break;
      animations.push(animateUi(target,
        [{ opacity: 0.72, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }],
        { ...enter, delay: animations.length * 24, fill: "backwards" }));
    }
    return () => animations.forEach(animation => animation?.cancel());
  }, [stagger]);
  return <div ref={root} className={className} data-page-entry>{children}</div>;
}
