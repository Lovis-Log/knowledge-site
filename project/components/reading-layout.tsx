"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CampusFoldProvider, useCampusFolds } from "./fold-proof";
import { UiText } from "./ui-text";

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
    const controls = mainRef.current?.querySelector<HTMLElement>(".chapter-controls") ?? null;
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
      aria-pressed={allOpen}
      onClick={() => folds?.toggleAll()}
    >
      {allOpen ? (
        <UiText zh="收起全部" en="Collapse all" />
      ) : (
        <UiText zh="展开全部" en="Expand all" />
      )}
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
