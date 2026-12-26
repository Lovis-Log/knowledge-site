"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CampusFoldProvider, useCampusFolds } from "./fold-proof";
import { uiLabel } from "@/lib/ui-language";

interface ReadingLayoutProps {
  children: ReactNode;
  aside?: ReactNode;
  progress?: ReactNode;
}

function ReadingLayoutInner({ children, aside, progress }: ReadingLayoutProps) {
  const mainRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const folds = useCampusFolds();
  const hasFolds = Boolean(folds && folds.count > 0);
  const allOpen = Boolean(folds?.allOpen);

  const [slots, setSlots] = useState<{
    railActions: HTMLElement | null;
    controls: HTMLElement | null;
  }>({ railActions: null, controls: null });

  useLayoutEffect(() => {
    const railActions = railRef.current?.querySelector<HTMLElement>(".chapter-rail-actions") ?? null;
    const controls = mainRef.current?.querySelector<HTMLElement>(".chapter-personal-controls") ?? null;
    setSlots((prev) =>
      prev.railActions === railActions && prev.controls === controls
        ? prev
        : { railActions, controls },
    );
  }, [hasFolds, aside, progress]);

  const toggleButton = (
    <button
      type="button"
      className="reader-action chapter-fold-toggle"
      {...(allOpen ? uiLabel("收起全部", "Collapse all") : uiLabel("展开全部", "Expand all"))}
      aria-pressed={allOpen}
      onClick={() => folds?.toggleAll()}
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12h18" />
        <path className="fold-direction" d="M7 8l5-5 5 5" />
        <path className="fold-direction" d="M7 16l5 5 5-5" />
      </svg>
    </button>
  );

  return (
    <div
      className={aside ? "reading-grid" : "reading-grid reading-grid--single"}
      data-has-folds={hasFolds ? "true" : undefined}
    >
      <div className="reading-main" ref={mainRef}>
        {children}
      </div>
      {(aside || progress) && (
        <aside
          className="toc-rail"
          ref={railRef}
          data-has-folds={hasFolds ? "true" : undefined}
        >
          {progress}
          {aside && <div className="toc-rail__contents">{aside}</div>}
        </aside>
      )}
      {hasFolds && slots.railActions && createPortal(toggleButton, slots.railActions)}
      {hasFolds &&
        slots.controls &&
        createPortal(
          <div className="chapter-fold-mobile">{toggleButton}</div>,
          slots.controls,
        )}
    </div>
  );
}

export function ReadingLayout(props: ReadingLayoutProps) {
  return (
    <CampusFoldProvider>
      <ReadingLayoutInner {...props} />
    </CampusFoldProvider>
  );
}
