"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

type Session<S> = { pointerId: number; start: S; rect: DOMRect; dirty: boolean };

export type SvgDragOptions<S> = {
  svgRef: RefObject<SVGSVGElement | null>;
  handleRef: RefObject<SVGGElement | null>;
  /** Captures the current semantic state before a drag begins. */
  snapshot: () => S;
  /** Restores the state captured before the drag on cancel, Esc or lost capture. */
  restore: (state: S) => void;
  /** Consumes a pointer position and applies the next semantic state. */
  onMove: (clientX: number, clientY: number, rect: DOMRect) => void;
  /** Called after a successful pointerup commit. */
  onCommit?: () => void;
};

/**
 * Local-handle pointer drag for inline SVG scenes.
 * Only the handle captures the pointer; the bounding box is read once on
 * pointerdown and refreshed only after a scroll or resize invalidates it.
 * Normal release commits once; pointercancel, lost capture and Esc restore the
 * state captured before the press.
 */
export function useSvgDrag<S>(options: SvgDragOptions<S>) {
  const session = useRef<Session<S> | null>(null);
  const latest = useRef(options);

  useEffect(() => {
    latest.current = options;
  });

  const measure = () => latest.current.svgRef.current?.getBoundingClientRect() ?? null;

  const markDirty = () => {
    if (session.current) session.current.dirty = true;
  };

  const release = (pointerId: number) => {
    const handle = latest.current.handleRef.current;
    if (handle?.hasPointerCapture?.(pointerId)) {
      try {
        handle.releasePointerCapture(pointerId);
      } catch {
        // The browser may already have released the capture.
      }
    }
  };

  const cancel = () => {
    const active = session.current;
    if (!active) return;
    session.current = null;
    release(active.pointerId);
    latest.current.restore(active.start);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && session.current) {
        event.preventDefault();
        cancel();
      }
    };
    window.addEventListener("scroll", markDirty, true);
    window.addEventListener("resize", markDirty);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", markDirty, true);
      window.removeEventListener("resize", markDirty);
      window.removeEventListener("keydown", onKey);
      session.current = null;
    };
    // The listener definitions only touch refs, so one mount-time binding is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlers = {
    onPointerDown(event: ReactPointerEvent<SVGGElement>) {
      if (session.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const rect = measure();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      event.preventDefault();
      event.stopPropagation();
      const start = latest.current.snapshot();
      session.current = { pointerId: event.pointerId, start, rect, dirty: false };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is an enhancement; the drag still works without it.
      }
    },
    onPointerMove(event: ReactPointerEvent<SVGGElement>) {
      const active = session.current;
      if (!active || active.pointerId !== event.pointerId) return;
      event.preventDefault();
      if (active.dirty) {
        const rect = measure();
        if (rect) active.rect = rect;
        active.dirty = false;
      }
      latest.current.onMove(event.clientX, event.clientY, active.rect);
    },
    onPointerUp(event: ReactPointerEvent<SVGGElement>) {
      const active = session.current;
      if (!active || active.pointerId !== event.pointerId) return;
      event.preventDefault();
      if (active.dirty) {
        const rect = measure();
        if (rect) active.rect = rect;
        active.dirty = false;
      }
      latest.current.onMove(event.clientX, event.clientY, active.rect);
      session.current = null;
      release(event.pointerId);
      latest.current.onCommit?.();
    },
    onPointerCancel(event: ReactPointerEvent<SVGGElement>) {
      const active = session.current;
      if (!active || active.pointerId !== event.pointerId) return;
      cancel();
    },
    onLostPointerCapture(event: ReactPointerEvent<SVGGElement>) {
      const active = session.current;
      if (!active || active.pointerId !== event.pointerId) return;
      cancel();
    },
  };

  return { handlers, cancel };
}
