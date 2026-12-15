"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { annotationLines, type AnnotationFragment, type AnnotationLine } from "@/lib/annotation-line-geometry";
import { uiLabel } from "@/lib/ui-language";

export type AnnotationLocation = { id: string; ranges: readonly Range[]; draft?: boolean };
type Box = { left: number; right: number; top: number; bottom: number };
type Marker = { left: number; top: number; ids: string[]; block: HTMLElement };
type HitArea = { id: string; box: Box; underline: number };
type Geometry = { lines: AnnotationLine[]; areas: HitArea[]; formulas: Marker[] };

const empty: Geometry = { lines: [], areas: [], formulas: [] };
const textBlock = "p,li,dt,dd,td,th,pre,blockquote,h1,h2,h3,h4,h5,h6";

function measure(article: HTMLElement, locations: readonly AnnotationLocation[]): Geometry {
  const origin = article.getBoundingClientRect();
  const x = origin.left + article.clientLeft;
  const y = origin.top + article.clientTop;
  const viewportWidth = document.documentElement.clientWidth;
  const blocks = new Map<Element, AnnotationFragment[]>();
  const formulas = new Map<HTMLElement, Marker>();
  const visibility = new Map<Element, boolean>();
  const bounds = new Map<Element, DOMRect>();
  const fonts = new Map<Element, number>();

  function rect(element: Element) {
    let box = bounds.get(element);
    if (!box) {
      box = element.getBoundingClientRect();
      bounds.set(element, box);
    }
    return box;
  }

  function visible(element: Element) {
    let result = visibility.get(element);
    if (result === undefined) {
      result = element.checkVisibility?.({ contentVisibilityAuto: true }) ?? !!rect(element).height;
      visibility.set(element, result);
    }
    return result;
  }

  function fontSize(element: Element) {
    let size = fonts.get(element);
    if (!size) {
      size = parseFloat(getComputedStyle(element).fontSize) || 16;
      fonts.set(element, size);
    }
    return size;
  }

  for (const { id, ranges, draft = false } of locations) {
    for (const range of ranges) {
      const node = range.startContainer;
      const element = node instanceof Element ? node : node.parentElement;
      if (!element?.isConnected) continue;

      const formula = element.closest<HTMLElement>(".katex");
      // Numbered exercises often use $\displaystyle ...$ alongside the
      // exercise number. Keep short expressions on the surrounding baseline.
      const large = formula?.querySelector('mstyle[displaystyle="true"]') &&
        Array.from(formula.querySelectorAll(".katex-html > .base")).some(base =>
          rect(base).height >= 1.8 * fontSize(formula));
      const display = element.closest<HTMLElement>(".katex-display, .code-block") ?? (large ? formula : null);
      const block = display ?? element.closest(textBlock) ?? element.closest(".prose") ?? article;
      if (!visible(block)) continue;
      if (display) {
        if (!formulas.has(display)) {
          const box = rect(display);
          const edge = display === formula ? rect(display.closest(textBlock) ?? article).right : box.right;
          const gutter = edge + 44 <= viewportWidth - 4;
          const left = gutter ? edge : Math.min(edge, viewportWidth - 4) - 44;
          const middle = (box.top + box.bottom - 44) / 2;
          let top = middle;
          if (!gutter) {
            const overlaps = (r: DOMRect) => r.right > left && r.top < middle + 44 && r.bottom > middle;
            let occupied = display.matches(".code-block") || display.scrollWidth > display.clientWidth + 1;
            if (display === formula) {
              const tail = new Range();
              tail.selectNodeContents(display.closest(textBlock) ?? display.parentElement!);
              tail.setStartAfter(display);
              occupied ||= box.right > left || Array.from(tail.getClientRects()).some(overlaps);
            } else if (!occupied) {
              occupied = Array.from(display.querySelectorAll(".katex-html > .base")).some(base => overlaps(rect(base)));
            }
            if (occupied) top = box.top - 44;
          }
          formulas.set(display, {
            left: left - x, top: top - y,
            ids: [], block: display,
          });
        }
        const { ids } = formulas.get(display)!;
        if (!draft && !ids.includes(id)) ids.push(id);
        continue;
      }

      const scrollbox = element.closest<HTMLElement>(".table-wrap, pre");
      const clip = scrollbox && rect(scrollbox);
      const clipLeft = clip && scrollbox ? clip.left + scrollbox.clientLeft : 0;
      const clipRight = scrollbox ? clipLeft + scrollbox.clientWidth : viewportWidth;
      const size = fontSize(formula ? block : element);
      const add = (box: DOMRect, baseline: number) => {
        const left = Math.max(0, box.left, clipLeft) - x;
        const right = Math.min(viewportWidth, box.right, clipRight) - x;
        if (right <= left || box.bottom <= box.top) return;
        const fragment = { id, draft, left, right, top: box.top - y, bottom: box.bottom - y, baseline: baseline - y, size };
        const fragments = blocks.get(block);
        if (fragments) fragments.push(fragment);
        else blocks.set(block, [fragment]);
      };

      if (formula) {
        // KaTeX can wrap between bases. Each strut supplies the text baseline
        // even when fractions or scripts make its bounding box much taller.
        for (const strut of formula.querySelectorAll(".katex-html > .base > .strut")) {
          const descent = parseFloat(getComputedStyle(strut).verticalAlign) || 0;
          add(rect(strut.parentElement!), rect(strut).bottom + descent);
        }
      } else {
        for (const box of range.getClientRects()) add(box, box.bottom - size * 0.22);
      }
    }
  }

  const lines = Array.from(blocks.values()).flatMap(annotationLines);
  const areas = lines.flatMap((line) => line.fragments.flatMap(({ id, draft, ...box }) =>
    draft ? [] : [{ id, box, underline: line.top }]));
  // Adjacent equations can share a gutter. Keep both touch targets usable.
  const markers = [...formulas.values()].sort((a, b) => a.top - b.top);
  for (let i = 1; i < markers.length; i++) {
    const previous = markers[i - 1], marker = markers[i];
    if (Math.abs(previous.left - marker.left) < 44) marker.top = Math.max(marker.top, previous.top + 44);
  }
  return { areas, lines, formulas: markers };
}

export function annotationIdsAt(areas: HitArea[], article: HTMLElement, clientX: number, clientY: number) {
  if (!areas.length) return [];
  const origin = article.getBoundingClientRect();
  const x = clientX - origin.left - article.clientLeft;
  const y = clientY - origin.top - article.clientTop;
  return [...new Set(areas.filter(({ box, underline }) => x >= box.left - 1 && x <= box.right + 1 &&
    y >= box.top && y <= Math.max(box.bottom, underline + 5)).map(({ id }) => id))];
}

export function AnnotationIcon({ size = 20, weight = 1.8 }: { size?: number; weight?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="6" y="3" width="14" height="18" rx="2" />
    <path d="M4 7h4m-4 5h4m-4 5h4m3-9h5m-5 4h5" />
  </svg>;
}

export function ReadingAnnotationMarks({ root, locations, onOpen, hitAreas }: {
  root: RefObject<HTMLDivElement | null>;
  locations: readonly AnnotationLocation[];
  onOpen: (ids: string[], trigger: HTMLElement) => void;
  hitAreas: RefObject<HitArea[]>;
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
      const next = measure(article!, locations);
      hitAreas.current = next.areas;
      setGeometry(next);
    }
    function schedule() {
      if (active && !frame) frame = requestAnimationFrame(update);
    }
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    // Page scroll is handled by the browser. Only nested scrollports change
    // the position or clipping of a selection relative to this layer.
    article.addEventListener("scroll", schedule, { capture: true, passive: true });
    article.addEventListener("contentvisibilityautostatechange", schedule, true);
    article.addEventListener("load", schedule, true);
    window.addEventListener("resize", schedule);
    void document.fonts.ready.then(schedule);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      article.removeEventListener("scroll", schedule, true);
      article.removeEventListener("contentvisibilityautostatechange", schedule, true);
      article.removeEventListener("load", schedule, true);
      window.removeEventListener("resize", schedule);
    };
  }, [root, locations, hitAreas]);

  const article = root.current;
  if (!article || (!geometry.lines.length && !geometry.formulas.length)) return null;
  return createPortal(<div className="reading-annotation-marks">
    {geometry.lines.map(({ ids, left, right, top }, i) => {
      const style = { left, top, width: right - left };
      return !ids.length ? <span key={i} className="reading-annotation-line" style={style} /> :
        <button key={i} className="reading-annotation-line" type="button" tabIndex={-1} style={style}
          {...uiLabel("阅读批注", "Read annotation")}
          onPointerDown={(event) => event.preventDefault()}
          onClick={(event) => {
            const matches = annotationIdsAt(hitAreas.current, article, event.clientX, event.clientY);
            onOpen(matches.length ? matches : ids, event.currentTarget);
          }} />;
    })}
    {geometry.formulas.map(({ ids, left, top }, i) => (
      <button key={i} type="button" className="reading-annotation-formula" style={{ left, top }} disabled={!ids.length}
        {...uiLabel("查看公式批注", "Read formula annotation")}
        onClick={(event) => onOpen(ids, event.currentTarget)}>
        <AnnotationIcon size={25} weight={2.25} />
      </button>
    ))}
  </div>, article);
}
