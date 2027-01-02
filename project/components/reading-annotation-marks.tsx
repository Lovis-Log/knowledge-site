"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { annotationLines, type AnnotationFragment, type AnnotationLine } from "@/lib/annotation-line-geometry";
import { isReadingJumping, READING_JUMP_DONE_EVENT } from "@/lib/reading-scroll";
import { uiLabel } from "@/lib/ui-language";

export type AnnotationLocation = { id: string; ranges: readonly Range[]; draft?: boolean };
type Box = { left: number; right: number; top: number; bottom: number };
type MarkerKind = "formula" | "code";
type Marker = { left: number; top: number; ids: string[]; block: HTMLElement; kind: MarkerKind };
type HitArea = { id: string; box: Box; underline: number };
type Geometry = { lines: AnnotationLine[]; areas: HitArea[]; formulas: Marker[] };
export type CodeAnnotationBounds = { id: string; draft: boolean; top: number; bottom: number };
export type PlacedCodeMarker = { ids: string[]; left: number; top: number };

export const ANNOTATION_MARKER_SIZE = 44;
export const CODE_MARKER_MERGE_DISTANCE = 28;

const empty: Geometry = { lines: [], areas: [], formulas: [] };
const textBlock = "p,li,dt,dd,td,th,pre,blockquote,h1,h2,h3,h4,h5,h6";

/**
 * Place annotation buttons beside the annotated lines of one code block.
 * Ranges of the same annotation share one icon; different annotations close
 * together on adjacent lines merge, while annotations far apart in a long
 * block each get an icon beside their own lines. Coordinates stay in viewport
 * space, matching `block` and `viewportWidth`.
 */
export function layoutCodeMarkers(
  annotations: readonly CodeAnnotationBounds[],
  block: Box,
  viewportWidth: number,
): PlacedCodeMarker[] {
  if (!annotations.length) return [];
  const size = ANNOTATION_MARKER_SIZE;
  const lowestTop = Math.max(block.top, block.bottom - size);
  const iconTop = (top: number, bottom: number) =>
    Math.min(lowestTop, Math.max(block.top, (top + bottom) / 2 - size / 2));

  const edge = block.right;
  const gutter = edge + size <= viewportWidth - 4;
  const left = gutter ? edge : Math.min(edge, viewportWidth - 4) - size;

  // One annotation can resolve to several text spans in the same block.
  const byId = new Map<string, CodeAnnotationBounds>();
  for (const annotation of annotations) {
    const existing = byId.get(annotation.id);
    if (!existing) {
      byId.set(annotation.id, { ...annotation });
      continue;
    }
    existing.top = Math.min(existing.top, annotation.top);
    existing.bottom = Math.max(existing.bottom, annotation.bottom);
    existing.draft = existing.draft && annotation.draft;
  }

  const sorted = [...byId.values()].sort((a, b) => (a.top + a.bottom) - (b.top + b.bottom) || a.top - b.top);
  const groups: Array<{ top: number; bottom: number; icon: number; ids: string[] }> = [];
  for (const item of sorted) {
    const target = iconTop(item.top, item.bottom);
    const last = groups.at(-1);
    const overlaps = Boolean(last && item.top < last.bottom && last.top < item.bottom);
    const nearby = Boolean(last && Math.abs(target - last.icon) <= CODE_MARKER_MERGE_DISTANCE);
    if (last && (overlaps || nearby)) {
      last.top = Math.min(last.top, item.top);
      last.bottom = Math.max(last.bottom, item.bottom);
      last.icon = iconTop(last.top, last.bottom);
      if (!item.draft) last.ids.push(item.id);
      continue;
    }
    groups.push({ top: item.top, bottom: item.bottom, icon: target, ids: item.draft ? [] : [item.id] });
  }

  const markers = groups.map((group) => ({ left, top: group.icon, ids: group.ids }));
  for (let index = 1; index < markers.length; index++) {
    const previous = markers[index - 1];
    const marker = markers[index];
    if (Math.abs(previous.left - marker.left) < size) {
      marker.top = Math.max(marker.top, previous.top + size);
    }
  }
  return markers;
}

function codeRangeBounds(range: Range, box: DOMRect): { top: number; bottom: number } {
  const rects = Array.from(range.getClientRects()).filter((rect) =>
    rect.width > 0 && rect.height > 0 && rect.bottom > box.top && rect.top < box.bottom);
  if (rects.length) {
    return {
      top: Math.max(box.top, Math.min(...rects.map((rect) => rect.top))),
      bottom: Math.min(box.bottom, Math.max(...rects.map((rect) => rect.bottom))),
    };
  }
  const fallback = range.getBoundingClientRect();
  if (fallback.height > 0 && fallback.bottom > box.top && fallback.top < box.bottom) {
    return {
      top: Math.max(box.top, fallback.top),
      bottom: Math.min(box.bottom, fallback.bottom),
    };
  }
  return { top: box.top, bottom: box.bottom };
}

export function measureAnnotationMarks(article: HTMLElement, locations: readonly AnnotationLocation[]): Geometry {
  const origin = article.getBoundingClientRect();
  const x = origin.left + article.clientLeft;
  const y = origin.top + article.clientTop;
  const viewportWidth = document.documentElement.clientWidth;
  const blocks = new Map<Element, AnnotationFragment[]>();
  const formulas = new Map<HTMLElement, Marker>();
  const codeAnnotations = new Map<HTMLElement, CodeAnnotationBounds[]>();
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

  // Strictly linear O(n) check: true when non-formula text consists solely of
  // exercise numbering, punctuation, and whitespace (no substantial prose words).
  function isExerciseNumberingOnly(text: string): boolean {
    if (!text) return true;
    const stripped = text
      .replace(/[（(]\s*(?:\d+|[一二三四五六七八九十]+|[a-zA-Z])\s*[）)]/gu, " ")
      .replace(/[①-⑩]/gu, " ")
      .replace(/\b\d+\b/g, " ");
    return !/[\p{L}\p{N}]/u.test(stripped);
  }

  function displayTarget(element: Element, formula: HTMLElement | null): { target: HTMLElement | null; largeInline: boolean } {
    const blockDisplay = element.closest<HTMLElement>(".katex-display, .code-block");
    if (blockDisplay) return { target: blockDisplay, largeInline: false };
    // Numbered exercises often use $\displaystyle ...$ alongside the
    // exercise number, while prose sentences can also carry inline \dfrac.
    const large = Boolean(
      formula?.querySelector('mstyle[displaystyle="true"]') &&
      Array.from(formula.querySelectorAll(".katex-html > .base")).some(
        (base) => rect(base).height >= 1.8 * fontSize(formula),
      ),
    );
    return large ? { target: formula, largeInline: true } : { target: null, largeInline: false };
  }

  for (const { id, ranges, draft = false } of locations) {
    const classified: Array<{
      range: Range;
      element: Element;
      formula: HTMLElement | null;
      display: HTMLElement | null;
      largeInline: boolean;
    }> = [];
    let hardDisplay = false;
    let hasLargeInline = false;
    for (const range of ranges) {
      const node = range.startContainer;
      const element = node instanceof Element ? node : node.parentElement;
      if (!element?.isConnected || element.closest('.fold-proof[data-open="false"]')) continue;
      const formula = element.closest<HTMLElement>(".katex");
      const { target: display, largeInline } = displayTarget(element, formula);
      if (display) {
        if (largeInline) hasLargeInline = true;
        else hardDisplay = true;
      }
      classified.push({ range, element, formula, display, largeInline });
    }

    let iconOnly = hardDisplay;
    if (!iconOnly && hasLargeInline) {
      let nonFormulaText = "";
      for (const item of classified) {
        if (!item.formula && !item.display) nonFormulaText += item.range.toString();
      }
      iconOnly = isExerciseNumberingOnly(nonFormulaText);
    }

    // If one annotation spans prose/numbering/punctuation together with a
    // display equation, code block, or large inline-syntax display formula,
    // render only its side icon(s) and skip redundant dashed underlines for
    // this annotation without affecting overlapping prose-only annotations.
    if (iconOnly) {
      for (const { range, formula, display } of classified) {
        if (!display || !visible(display)) continue;
        const clip = display.closest(".fold-proof-clip");
        if (clip && rect(display).top >= rect(clip).bottom) continue;
        if (display.matches(".code-block")) {
          const codeBounds = codeRangeBounds(range, rect(display));
          const entry: CodeAnnotationBounds = { id, draft, top: codeBounds.top, bottom: codeBounds.bottom };
          const entries = codeAnnotations.get(display);
          if (entries) entries.push(entry);
          else codeAnnotations.set(display, [entry]);
          continue;
        }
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
            ids: [], block: display, kind: "formula",
          });
        }
        const { ids } = formulas.get(display)!;
        if (!draft && !ids.includes(id)) ids.push(id);
      }
      continue;
    }

    for (const { range, element, formula } of classified) {
      const block = element.closest(textBlock) ?? element.closest(".prose") ?? article;
      if (!visible(block)) continue;

      const scrollbox = element.closest<HTMLElement>(".table-wrap, pre");
      const answerClip = element.closest(".fold-proof-clip");
      const clip = scrollbox && rect(scrollbox);
      const clipLeft = clip && scrollbox ? clip.left + scrollbox.clientLeft : 0;
      const clipRight = scrollbox ? clipLeft + scrollbox.clientWidth : viewportWidth;
      const size = fontSize(formula ? block : element);
      const add = (box: DOMRect, baseline: number, math = false) => {
        const left = Math.max(0, box.left, clipLeft) - x;
        const right = Math.min(viewportWidth, box.right, clipRight) - x;
        if (answerClip && box.bottom > rect(answerClip).bottom) return;
        if (right <= left || box.bottom <= box.top) return;
        const fragment = { id, draft, left, right, top: box.top - y, bottom: box.bottom - y, baseline: baseline - y, size, math };
        const fragments = blocks.get(block);
        if (fragments) fragments.push(fragment);
        else blocks.set(block, [fragment]);
      };

      if (formula) {
        // KaTeX can wrap between bases. Each strut supplies the text baseline
        // even when fractions or scripts make its bounding box much taller.
        const struts = formula.querySelectorAll(".katex-html > .base > .strut");
        if (struts.length) {
          for (const strut of struts) {
            const descent = parseFloat(getComputedStyle(strut).verticalAlign) || 0;
            add(rect(strut.parentElement!), rect(strut).bottom + descent, true);
          }
        } else {
          const bases = formula.querySelectorAll(".katex-html > .base");
          if (bases.length) {
            for (const base of bases) {
              const box = rect(base);
              add(box, box.bottom - size * 0.22, true);
            }
          } else {
            const fallback = formula.querySelector(".katex-html") ?? formula;
            const box = rect(fallback);
            add(box, box.bottom - size * 0.22, true);
          }
        }
      } else {
        for (const box of range.getClientRects()) add(box, box.bottom - size * 0.22, false);
      }
    }
  }

  const lines = Array.from(blocks.values()).flatMap(annotationLines);
  const areas = lines.flatMap((line) => line.fragments.flatMap(({ id, draft, ...box }) =>
    draft ? [] : [{ id, box, underline: line.top }]));
  const codeMarkers: Marker[] = [];
  for (const [block, entries] of codeAnnotations) {
    const box = rect(block);
    for (const placed of layoutCodeMarkers(entries, box, viewportWidth)) {
      codeMarkers.push({
        left: placed.left - x, top: placed.top - y,
        ids: placed.ids, block, kind: "code",
      });
    }
  }
  // Adjacent equations and code annotations can share a gutter. Keep both
  // touch targets usable.
  const markers = [...formulas.values(), ...codeMarkers].sort((a, b) => a.top - b.top);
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
    let resizeTimer = 0;
    let lastHeight = article.offsetHeight;
    function update() {
      frame = 0;
      lastHeight = article!.offsetHeight;
      const next = measureAnnotationMarks(article!, locations);
      hitAreas.current = next.areas;
      setGeometry(next);
    }
    function schedule() {
      if (active && !frame) frame = requestAnimationFrame(update);
    }
    function scheduleSettled() {
      if (!active) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(schedule, 90);
    }
    function onContentVisibility(event: Event) {
      // Skip intermediate blocks flying past during a programmatic jump;
      // measure once when the jump finishes at the destination.
      if (isReadingJumping()) return;
      const target = event.target;
      const touchesAnnotated = target instanceof Element && locations.some(({ ranges }) =>
        ranges.some((range) => target.contains(range.startContainer)));
      if (touchesAnnotated) {
        schedule();
        return;
      }
      if (article!.offsetHeight !== lastHeight) scheduleSettled();
    }
    // Redraw before the next paint and follow the moving clip throughout the transition.
    function onFoldChange() {
      window.clearTimeout(resizeTimer);
      schedule();
    }
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    const folds = new MutationObserver(onFoldChange);
    folds.observe(article, { subtree: true, attributes: true, attributeFilter: ["data-open"] });
    // Page scroll is handled by the browser. Only nested scrollports change
    // the position or clipping of a selection relative to this layer.
    article.addEventListener("scroll", schedule, { capture: true, passive: true });
    article.addEventListener("contentvisibilityautostatechange", onContentVisibility, true);
    article.addEventListener("load", schedule, true);
    window.addEventListener("resize", scheduleSettled, { passive: true });
    window.addEventListener(READING_JUMP_DONE_EVENT, schedule);
    void document.fonts.ready.then(schedule);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      folds.disconnect();
      article.removeEventListener("scroll", schedule, true);
      article.removeEventListener("contentvisibilityautostatechange", onContentVisibility, true);
      article.removeEventListener("load", schedule, true);
      window.removeEventListener("resize", scheduleSettled);
      window.removeEventListener(READING_JUMP_DONE_EVENT, schedule);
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
    {geometry.formulas.map(({ ids, left, top, kind }, i) => (
      <button key={i} type="button" className="reading-annotation-formula" data-annotation-kind={kind} style={{ left, top }} disabled={!ids.length}
        {...(kind === "code"
          ? uiLabel("查看代码批注", "Read code annotation")
          : uiLabel("查看公式批注", "Read formula annotation"))}
        onClick={(event) => onOpen(ids, event.currentTarget)}>
        <AnnotationIcon size={25} weight={2.25} />
      </button>
    ))}
  </div>, article);
}
