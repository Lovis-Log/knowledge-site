"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { uiLabel } from "@/lib/ui-language";

export type AnnotationLocation = { id: string; ranges: readonly Range[]; draft?: boolean };
type Box = { left: number; right: number; top: number; bottom: number };
type Line = Box & { ids: string[]; draft: boolean };
type Marker = { left: number; top: number; ids: string[]; draft: boolean };
type Geometry = { lines: Line[]; areas: { id: string; box: Box }[]; formulas: Marker[] };
const empty: Geometry = { lines: [], areas: [], formulas: [] };

function onScreen(box: Box) {
  return box.right > 0 && box.left < innerWidth && box.bottom > 0 && box.top < innerHeight;
}

function clip(box: Box, container?: Box) {
  const left = Math.max(0, box.left, container?.left ?? 0);
  const right = Math.min(innerWidth, box.right, container?.right ?? innerWidth);
  return right > left && box.bottom > box.top ? { left, right, top: box.top, bottom: box.bottom } : null;
}

function measure(locations: readonly AnnotationLocation[]) {
  const areas: Geometry["areas"] = [];
  const lines: Line[] = [];
  const formulas = new Map<HTMLElement, Marker>();
  const bounds = new Map<Element, DOMRect>();
  function rect(element: Element) {
    let box = bounds.get(element);
    if (!box) {
      box = element.getBoundingClientRect();
      bounds.set(element, box);
    }
    return box;
  }
  for (const { id, ranges, draft = false } of locations) {
    for (const range of ranges) {
      const node = range.startContainer;
      const element = node instanceof Element ? node : node.parentElement;
      if (!element?.isConnected) continue;
      const block = element.closest<HTMLElement>(".katex-display, [data-reading-block-sized], .prose :is(p,li,dt,dd,td,th,pre,blockquote,h1,h2,h3,h4,h5,h6)");
      if (block && (!onScreen(rect(block)) || rect(block).height === 0)) continue;
      const formula = element.closest<HTMLElement>(".katex");
      const display = formula?.closest<HTMLElement>(".katex-display");
      const scrollbox = element.closest<HTMLElement>(".table-wrap, pre");
      if (display) {
        const box = rect(display);
        if (!onScreen(box)) continue;
        if (!formulas.has(display)) formulas.set(display, {
          left: Math.min(box.right, innerWidth - 44),
          top: box.right + 44 <= innerWidth ? box.top : box.top - 27,
          ids: [], draft,
        });
        const marker = formulas.get(display)!;
        if (!draft && !marker.ids.includes(id)) marker.ids.push(id);
        marker.draft &&= draft;
        continue;
      }
      for (const candidate of formula ? [rect(formula)] : Array.from(range.getClientRects())) {
        if (!onScreen(candidate)) continue;
        const box = clip(candidate, scrollbox ? rect(scrollbox) : undefined);
        if (!box) continue;
        lines.push({ ...box, top: box.bottom, ids: draft ? [] : [id], draft });
        if (!draft) areas.push({ box, id });
      }
    }
  }

  const rows: Line[] = [];
  const ordered = lines.sort((a, b) => Math.round(a.bottom / 2) - Math.round(b.bottom / 2) || a.left - b.left);
  for (const line of ordered) {
    const previous = rows.at(-1);
    if (previous && line.draft === previous.draft && Math.abs(previous.top - line.top) <= 1.5 &&
        line.left <= previous.right + 2 && line.left >= previous.left - 1) {
      previous.right = Math.max(previous.right, line.right);
      previous.ids = [...new Set([...previous.ids, ...line.ids])];
    } else rows.push(line);
  }
  return { areas, lines: rows, formulas: [...formulas.values()] };
}

export function annotationIdsAt(areas: Geometry["areas"], x: number, y: number) {
  return [...new Set(areas.filter(({ box }) => x >= box.left - 1 && x <= box.right + 1 &&
    y >= box.top && y <= box.bottom + 5).map(({ id }) => id))];
}

export function ReadingAnnotationMarks({ root, locations, onOpen, hitAreas }: {
  root: RefObject<HTMLDivElement | null>;
  locations: readonly AnnotationLocation[];
  onOpen: (ids: string[], trigger: HTMLElement) => void;
  hitAreas: RefObject<Geometry["areas"]>;
}) {
  const [geometry, setGeometry] = useState(empty);
  useLayoutEffect(() => {
    const article = root.current;
    if (!article || !locations.length) {
      hitAreas.current = [];
      setGeometry(empty);
      return;
    }
    let active = true;
    let frame = 0;
    function update() {
      frame = 0;
      const next = measure(locations);
      hitAreas.current = next.areas;
      setGeometry(next);
    }
    function schedule() {
      if (active && !frame) frame = requestAnimationFrame(update);
    }
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    article.addEventListener("contentvisibilityautostatechange", schedule, true);
    article.addEventListener("load", schedule, true);
    void document.fonts.ready.then(schedule);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
      article.removeEventListener("contentvisibilityautostatechange", schedule, true);
      article.removeEventListener("load", schedule, true);
    };
  }, [root, locations, hitAreas]);

  if (!geometry.lines.length && !geometry.formulas.length) return null;
  return createPortal(<div className="reading-annotation-marks">
    {geometry.lines.map(({ ids, left, right, top, draft }, i) => {
      const style = { left, top, width: right - left };
      return draft ? <span key={i} className="reading-annotation-line" style={style} /> :
        <button key={i} className="reading-annotation-line" type="button" tabIndex={-1} style={style}
          {...uiLabel("阅读批注", "Read annotation")}
          onPointerDown={(event) => event.preventDefault()}
          onClick={(event) => {
            const matches = annotationIdsAt(hitAreas.current, event.clientX, event.clientY);
            onOpen(matches.length ? matches : ids, event.currentTarget);
          }} />;
    })}
    {geometry.formulas.map(({ ids, left, top, draft }, i) => {
      const style = { left, top };
      return <button key={i} type="button" className="reading-annotation-formula" style={style} disabled={draft}
        {...uiLabel("查看公式批注", "Read formula annotation")}
        onClick={(event) => onOpen(ids, event.currentTarget)}>
        <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-5l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm2 4h8m-8 3h5" />
        </svg>
      </button>;
    })}
  </div>, document.body);
}
