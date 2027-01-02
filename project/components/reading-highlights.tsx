"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { highlightBetween, highlightRanges, highlightSelection, indexHighlightText } from "@/lib/highlight-anchor";
import type { HighlightIndex, HighlightIndexMode } from "@/lib/highlight-anchor";
import { drawMathHighlights, mathHighlightAt, type MathHighlightArea, type MathHighlightLayers } from "@/lib/highlight-geometry";
import { readingMathCopy } from "@/lib/reading-math-copy";
import type { HighlightQueueHandle } from "@/lib/reading-highlight-queue";
import type { HighlightView, ReadingHighlight, ReadingState } from "@/lib/reading-state-types";
import { uiLabel } from "@/lib/ui-language";
import { UiText } from "./ui-text";
import { annotationIdsAt, AnnotationIcon, ReadingAnnotationMarks } from "./reading-annotation-marks";
import { useChapterAnnotations } from "./use-chapter-annotations";

const loadAnnotationPanel = () => import("./reading-annotation-panel");
const ReadingAnnotationPanel = dynamic(() => loadAnnotationPanel().then((module) => module.ReadingAnnotationPanel), { ssr: false });

type Target = {
  mark: ReadingHighlight | null;
  remove: boolean;
  rect: DOMRect;
  range: Range;
  element: HTMLElement;
  ranges: Range[];
  atStart: boolean;
  annotationRange?: Range;
  touch?: boolean;
};
type PaintedMark = { mark: ReadingHighlight; ranges: Range[]; element: HTMLElement; math: MathHighlightArea[] };
type MathCaret = { node: Text; offset: number };
type MathPoint = { clientX: number; clientY: number };
type MathDrag = {
  formula: Element;
  origin: DOMRect;
  glyphs: { node: Text; rect: DOMRect }[];
  anchor: MathCaret;
  x: number;
  y: number;
};

const savedPaint = "lovismind-reading-highlight";
const selectionPaint = "lovismind-reading-selection";

function mathFormula({ clientX, clientY }: MathPoint) {
  return document.elementFromPoint(clientX, clientY)?.closest(".katex-display .katex-html");
}

function mathCaret({ formula, origin, glyphs }: Omit<MathDrag, "anchor" | "x" | "y">, point: MathPoint): MathCaret | undefined {
  const bounds = formula.getBoundingClientRect();
  const x = point.clientX - bounds.left + origin.left;
  const y = point.clientY - bounds.top + origin.top;
  let nearest: MathDrag["glyphs"][number] | undefined;
  let best = Infinity;
  for (const glyph of glyphs) {
    const { rect } = glyph;
    const across = Math.max(rect.left - x, 0, x - rect.right);
    const down = Math.max(rect.top - y, 0, y - rect.bottom);
    const center = Math.abs(y - (rect.top + rect.bottom) / 2);
    const score = across ** 2 + down ** 2 + center * 0.05;
    if (score < best) { best = score; nearest = glyph; }
  }
  if (!nearest) return;
  const { node, rect } = nearest;
  if (x <= rect.left) return { node, offset: 0 };
  if (x >= rect.right) return { node, offset: node.length };
  if (node.length === 1) return { node, offset: x - rect.left < rect.width / 2 ? 0 : 1 };

  // KaTeX can emit several letters in one text node. Use actual caret
  // positions so proportional type and multi-code-unit symbols stay precise.
  const range = new Range();
  const viewportX = point.clientX;
  let offset = 0, closest = Infinity, boundary = 0;
  for (const symbol of ["", ...node.data]) {
    boundary += symbol.length;
    range.setStart(node, boundary);
    range.collapse(true);
    const distance = Math.abs(viewportX - range.getBoundingClientRect().left);
    if (distance < closest) { closest = distance; offset = boundary; }
  }
  return { node, offset };
}

function startMathDrag(formula: Element, point: MathPoint): MathDrag | undefined {
  const walker = document.createTreeWalker(formula, NodeFilter.SHOW_TEXT);
  const glyphs: MathDrag["glyphs"] = [];
  const range = new Range();
  for (let node = walker.nextNode(); node instanceof Text; node = walker.nextNode()) {
    if (!node.data.trim() || node.parentElement?.closest(".vlist-s")) continue;
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    if (rect.width && rect.height) glyphs.push({ node, rect });
  }
  const geometry = { formula, origin: formula.getBoundingClientRect(), glyphs };
  const anchor = mathCaret(geometry, point);
  if (anchor) return { ...geometry, anchor, x: point.clientX, y: point.clientY };
}

function paint(name: string, ranges: readonly Range[]) {
  if (!CSS.highlights || typeof Highlight !== "function") return false;
  if (ranges.length) {
    const highlight = new Highlight();
    for (const range of ranges) highlight.add(range);
    CSS.highlights.set(name, highlight);
  } else CSS.highlights.delete(name);
  return true;
}

function collectSvgFragments(areas: readonly (readonly { fragments: Range[] }[])[]) {
  const covered = new Set<Range>();
  for (const group of areas) {
    for (const area of group) {
      for (const fragment of area.fragments) covered.add(fragment);
    }
  }
  return covered;
}

const nativeSelectionFallback = "pre, .code-block, textarea, input";
const liveSkipSelectors = ".vlist-s, .katex-mathml, .fold-proof[data-open='false'], [data-highlight-ignore]";

function nodeAtBoundary(container: Node, offset: number, isEnd: boolean): Node | null {
  if (container instanceof Text) return container;
  const children = container.childNodes;
  if (!children.length) return container;
  if (isEnd) {
    return offset > 0 ? children[Math.min(offset - 1, children.length - 1)] : container;
  }
  return offset < children.length ? children[offset] : container;
}

function lastDescendant(node: Node): Node {
  let cur = node;
  while (cur.lastChild) cur = cur.lastChild;
  return cur;
}

function extractLiveSelectionRanges(range: Range, viewElement: HTMLElement): Range[] | null {
  const ancestor = range.commonAncestorContainer;
  const rootEl = ancestor instanceof Element ? ancestor : ancestor.parentElement;
  if (!rootEl || !viewElement.contains(rootEl)) return null;
  if (rootEl.closest(nativeSelectionFallback) || rootEl.closest(liveSkipSelectors)) return null;
  if (ancestor instanceof Text) {
    if (range.startOffset >= range.endOffset) return null;
    if (rootEl.closest(".katex-html") && !ancestor.data.slice(range.startOffset, range.endOffset).trim()) return null;
    return [range.cloneRange()];
  }

  // Walk strictly from range start to range end (O(selected nodes), never scanning the full chapter).
  const startEdge = nodeAtBoundary(range.startContainer, range.startOffset, false);
  const endEdge = nodeAtBoundary(range.endContainer, range.endOffset, true);
  if (!startEdge || !endEdge) return null;
  const stopNode = range.endContainer instanceof Text ? range.endContainer : lastDescendant(endEdge);

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  walker.currentNode = startEdge;
  const ranges: Range[] = [];

  for (let node: Node | null = startEdge; node; node = walker.nextNode()) {
    if (node instanceof Element) {
      const tag = node.tagName;
      if (tag === "IMG" || tag === "VIDEO" || tag === "CANVAS" || tag === "PRE" ||
          tag === "TEXTAREA" || tag === "INPUT" || node.classList.contains("code-block")) {
        return null;
      }
    } else if (node instanceof Text) {
      const parent = node.parentElement;
      if (parent) {
        if (parent.closest(nativeSelectionFallback)) return null;
        if (!parent.closest(liveSkipSelectors)) {
          const start = node === range.startContainer ? range.startOffset : 0;
          const end = node === range.endContainer ? range.endOffset : node.length;
          if (end > start) {
            const slice = node.data.slice(start, end);
            if (slice.trim() || !parent.closest(".katex-html")) {
              const sub = new Range();
              sub.setStart(node, start);
              sub.setEnd(node, end);
              ranges.push(sub);
            }
          }
        }
      }
    }
    if (node === stopNode) break;
  }
  return ranges.length ? ranges : null;
}

function visibleBoxes(range: Range) {
  return Array.from(range.getClientRects()).filter((box) =>
    box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight &&
    box.right > 0 && box.left < innerWidth);
}

function visibleSelectionRect(range: Range, atStart = false) {
  const node = atStart ? range.startContainer : range.endContainer;
  const edge = range.cloneRange();
  edge.collapse(atStart);
  const caret = edge.getBoundingClientRect();
  if (node instanceof Text && caret.height > 0 && caret.bottom > 0 && caret.top < innerHeight &&
      caret.right >= 0 && caret.left <= innerWidth) return caret;
  const boxes = visibleBoxes(range);
  return atStart ? boxes[0] : boxes.at(-1);
}

function sameAnchor(a: ReadingHighlight, b: ReadingHighlight) {
  return a.format === b.format && a.start === b.start && a.quote === b.quote;
}

function sameRanges(a: readonly Range[], b: readonly Range[]) {
  return a.length === b.length && a.every((range, i) => {
    const other = b[i];
    return range.startContainer === other.startContainer && range.startOffset === other.startOffset &&
      range.endContainer === other.endContainer && range.endOffset === other.endOffset;
  });
}

export function ReadingHighlights({ root, annotationSlot, railAnnotationSlot, account, book, chapter, queue, state, failed, authExpired, refresh }: {
  root: RefObject<HTMLDivElement | null>;
  annotationSlot: RefObject<HTMLDivElement | null>;
  railAnnotationSlot: RefObject<HTMLDivElement | null>;
  account?: string;
  book: string;
  chapter: string;
  queue: HighlightQueueHandle;
  state: ReadingState | null;
  failed?: boolean;
  authExpired?: boolean;
  refresh: () => void;
}) {
  const [target, setTarget] = useState<Target | null>(null);
  const targetRef = useRef<Target | null>(null);
  targetRef.current = target;
  const applying = useRef(false);
  const [revision, setRevision] = useState(0);
  const toolbar = useRef<HTMLDivElement>(null);
  const [toolbarSize, setToolbarSize] = useState({ width: 0, height: 0 });
  const [slots, setSlots] = useState<(HTMLDivElement | null)[]>([]);
  const entryButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const hitAreas = useRef<Parameters<typeof annotationIdsAt>[0]>([]);
  const annotations = useChapterAnnotations(root, account, book, chapter, revision);
  const annotationsRef = useRef(annotations);
  annotationsRef.current = annotations;
  const painted = useRef<PaintedMark[]>([]);
  const savedLayers = useRef<MathHighlightLayers>(new Map());
  const previewLayers = useRef<MathHighlightLayers>(new Map());
  const indexes = useRef(new WeakMap<HTMLElement, Map<HighlightIndexMode, HighlightIndex>>());
  const savedHighlights = state?.highlights;
  const activeElement = target?.element;
  // Keep native touch handles and selection feedback alive while dragging.
  const activeRanges = target?.remove || target?.touch ? undefined : target?.ranges;
  const showToolbar = typeof window !== "undefined" && target && annotations.panel?.mode !== "edit";

  useLayoutEffect(() => setSlots([annotationSlot.current, railAnnotationSlot.current]), [annotationSlot, railAnnotationSlot]);
  // The header and rail entries swap visibility across breakpoints and TOC
  // state; keep the focus-return target on whichever copy is rendered.
  useLayoutEffect(() => {
    const syncEntry = () => {
      const buttons = entryButtons.current;
      const visible = buttons.find((button) => button?.isConnected && button.getClientRects().length > 0);
      annotations.entryButton.current = visible ?? buttons.find((button) => button?.isConnected) ?? null;
    };
    syncEntry();
    const observer = new MutationObserver(syncEntry);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-toc"] });
    window.addEventListener("resize", syncEntry);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncEntry);
    };
  }, [annotations.entryButton, slots]);
  useLayoutEffect(() => {
    const element = toolbar.current;
    if (!element) return;
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = element;
      setToolbarSize((current) => current.width === width && current.height === height ? current : { width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [Boolean(showToolbar)]);

  function getIndex(element: HTMLElement, mode: HighlightIndexMode = "visual") {
    let byMode = indexes.current.get(element);
    if (!byMode) {
      byMode = new Map();
      indexes.current.set(element, byMode);
    }
    let index = byMode.get(mode);
    if (!index) {
      index = indexHighlightText(element, mode);
      byMode.set(mode, index);
    }
    return index;
  }

  useEffect(() => {
    const article = root.current;
    if (!article) return;
    const views = article.querySelectorAll<HTMLElement>("[data-highlight-view]");
    const element = Array.from(views).find(view => view.offsetParent !== null);
    if (!element) return;
    // Give native selection and scrolling a chance to run between idle jobs.
    const jobs = [
      () => getIndex(element),
      () => annotationsRef.current.warmup(element),
      () => loadAnnotationPanel().catch(() => {}),
    ];
    let id: number;
    const run = () => {
      jobs.shift()?.();
      if (jobs.length) schedule();
    };
    const schedule = () => {
      id = window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 1500 }) : window.setTimeout(run, 160);
    };
    schedule();
    return () => window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id);
  }, [root, revision]);

  useEffect(() => {
    if (showToolbar) void loadAnnotationPanel().catch(() => {});
  }, [showToolbar]);

  useEffect(() => {
    const article = root.current;
    if (!article) return;
    const marks = new Map(savedHighlights?.map((mark) => [mark.id, mark]));
    for (const change of [...queue.confirmed, ...queue.pending.map((write) => write.change)]) {
      if (change.action === "highlight") marks.set(change.mark.id, change.mark);
      else marks.delete(change.id);
    }
    const next: PaintedMark[] = [];
    for (const element of article.querySelectorAll<HTMLElement>("[data-highlight-view]")) {
      for (const mark of marks.values()) {
        if (mark.view !== element.dataset.highlightView) continue;
        const ranges = highlightRanges(getIndex(element), mark, (mode) => getIndex(element, mode));
        if (ranges.length) next.push({ mark, ranges, element, math: [] });
      }
    }
    painted.current = next;
    const ranges = next.flatMap((item) => item.ranges);
    const layers = savedLayers.current;
    const visibleSelections = () =>
      next.map((item) =>
        item.ranges.filter(
          (range) => !range.startContainer.parentElement?.closest('.fold-proof[data-open="false"]'),
        ),
      );
    const observed = new Set<HTMLElement>();
    const resize = next.length ? new ResizeObserver(() => scheduleLayers()) : null;
    const renderLayers = () => {
      const visible = visibleSelections();
      const areas = drawMathHighlights(layers, visible, "saved");
      for (const [index, item] of next.entries()) item.math = areas[index];
      const svgCovered = collectSvgFragments(areas);
      const cssOnlyRanges = visible.flat().filter((range) => !svgCovered.has(range));
      registered = paint(savedPaint, cssOnlyRanges);
      for (const block of observed) {
        if (!layers.has(block)) {
          resize?.unobserve(block);
          observed.delete(block);
        }
      }
      for (const block of layers.keys()) {
        if (!observed.has(block)) resize?.observe(block);
        observed.add(block);
      }
    };
    let registered = false;
    renderLayers();
    let active = true;
    let layerFrame = 0;
    const scheduleLayers = () => {
      if (!active || layerFrame) return;
      layerFrame = requestAnimationFrame(() => {
        layerFrame = 0;
        if (active) renderLayers();
      });
    };
    const fontObserver = next.length ? new MutationObserver(scheduleLayers) : null;
    fontObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-font-size"] });
    const foldObserver = next.length ? new MutationObserver(scheduleLayers) : null;
    if (foldObserver) {
      foldObserver.observe(article, { subtree: true, attributes: true, attributeFilter: ["data-open"] });
    }
    if (next.length && document.fonts.status === "loading")
      void document.fonts.ready.then(() => { if (active) scheduleLayers(); });
    return () => {
      active = false;
      cancelAnimationFrame(layerFrame);
      resize?.disconnect();
      foldObserver?.disconnect();
      fontObserver?.disconnect();
      drawMathHighlights(layers, []);
      if (registered) CSS.highlights.delete(savedPaint);
    };
  }, [root, savedHighlights, queue.pending, queue.confirmed, revision]);

  const settled = useRef(queue.revision);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  useEffect(() => {
    if (annotations.authExpired && !authExpired) refreshRef.current();
  }, [annotations.authExpired, authExpired]);
  useEffect(() => {
    if (settled.current === queue.revision || queue.pending.length) return;
    settled.current = queue.revision;
    refreshRef.current();
  }, [queue.revision, queue.pending.length]);
  useEffect(() => {
    if (savedHighlights) queue.acknowledge(savedHighlights);
  }, [savedHighlights]); // Confirm only against a newly fetched server snapshot.

  useEffect(() => {
    if (!activeElement || !activeRanges?.length) return;
    const layers = previewLayers.current;
    const areas = drawMathHighlights(layers, [activeRanges], "preview", { allBlocks: true });
    const svgCovered = collectSvgFragments(areas);
    const uncovered = activeRanges.filter((range) => !svgCovered.has(range));
    const registered = uncovered.length ? paint(selectionPaint, uncovered) : false;
    const fullyPainted = layers.size > 0 && (uncovered.length === 0 || registered);
    if (fullyPainted || registered) activeElement.setAttribute("data-reading-highlight-selection", "");
    return () => {
      activeElement.removeAttribute("data-reading-highlight-selection");
      drawMathHighlights(layers, [], "preview");
      if (registered) CSS.highlights?.delete(selectionPaint);
    };
  }, [activeElement, activeRanges]);

  useEffect(() => {
    const article = root.current;
    if (!article) return;
    const clear = () => setTarget(null);
    const viewFor = (node: Node) => (node instanceof Element ? node : node.parentElement)
      ?.closest<HTMLElement>("[data-highlight-view]");
    let drag: MathDrag | undefined;
    let mathPreview: HTMLElement | undefined;
    let mathMark: ReadingHighlight | undefined;
    let mathFrame = 0;
    let mathFinished = false;
    let livePreviewElement: HTMLElement | undefined;
    let liveFrame = 0;

    const clearLivePreview = () => {
      cancelAnimationFrame(liveFrame);
      liveFrame = 0;
      if (!livePreviewElement) return;
      livePreviewElement.removeAttribute("data-reading-highlight-selection");
      drawMathHighlights(previewLayers.current, [], "preview");
      livePreviewElement = undefined;
    };

    const paintLiveSelection = () => {
      liveFrame = 0;
      if (drag || touchSelection || !matchMedia("(pointer: fine)").matches) {
        clearLivePreview();
        return;
      }
      const selection = window.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed) {
        clearLivePreview();
        return;
      }
      const raw = selection.getRangeAt(0);
      const start = viewFor(raw.startContainer);
      const end = viewFor(raw.endContainer);
      if (!start || !end || start !== end || !article.contains(start)) {
        clearLivePreview();
        return;
      }
      const liveRanges = extractLiveSelectionRanges(raw, start);
      if (!liveRanges) {
        clearLivePreview();
        return;
      }
      drawMathHighlights(previewLayers.current, [liveRanges], "preview", { allBlocks: true });
      if (previewLayers.current.size > 0) {
        if (livePreviewElement && livePreviewElement !== start) {
          livePreviewElement.removeAttribute("data-reading-highlight-selection");
        }
        livePreviewElement = start;
        start.setAttribute("data-reading-highlight-selection", "");
      } else {
        clearLivePreview();
      }
    };

    const scheduleLivePreview = () => {
      if (liveFrame) return;
      liveFrame = requestAnimationFrame(paintLiveSelection);
    };

    const clearMathPreview = () => {
      if (!mathPreview) return;
      mathPreview.removeAttribute("data-reading-highlight-selection");
      drawMathHighlights(previewLayers.current, [], "preview");
      mathPreview = undefined;
      mathMark = undefined;
    };
    const mathSelection = (point: MathPoint) => {
      if (!drag || Math.hypot(drag.x - point.clientX, drag.y - point.clientY) < 3) return;
      const element = viewFor(drag.formula);
      const focus = mathCaret(drag, point);
      if (!element || !focus) return;
      const index = getIndex(element);
      const view = element.dataset.highlightView as HighlightView;
      const bounds = drag.formula.getBoundingClientRect();
      const shiftX = bounds.left - drag.origin.left;
      const left = Math.min(...drag.glyphs.map(({ rect }) => rect.left)) + shiftX;
      const right = Math.max(...drag.glyphs.map(({ rect }) => rect.right)) + shiftX;
      const full = Math.min(drag.x, point.clientX) <= left + 2 && Math.max(drag.x, point.clientX) >= right - 2 &&
        point.clientY >= bounds.top - 4 && point.clientY <= bounds.bottom + 4;
      let mark: ReadingHighlight | null;
      if (full) {
        const glyphs = drag.glyphs.map(({ node }) => node).sort((a, b) =>
          (index.byNode.get(a)?.start ?? 0) - (index.byNode.get(b)?.start ?? 0));
        const first = glyphs[0];
        const last = glyphs[glyphs.length - 1];
        mark = highlightBetween(index, { node: first, offset: 0 }, { node: last, offset: last.length }, view);
      } else {
        if (mathFormula(point) !== drag.formula) return;
        mark = highlightBetween(index, drag.anchor, focus, view);
      }
      if (!mark && drag.anchor.node === focus.node && drag.anchor.offset === focus.offset) return;
      return { element, index, mark, focus, formula: drag.formula, atStart: point.clientX < drag.x };
    };
    const showTarget = (element: HTMLElement, index: HighlightIndex, mark: ReadingHighlight | null, range: Range,
      atStart: boolean, annotationRange: Range, touch = false) => {
      const ranges = mark && (!touch || painted.current.length) ? highlightRanges(index, mark) : [];
      const existing = mark && painted.current.find((item) => item.element === element &&
        (sameAnchor(item.mark, mark) || sameRanges(item.ranges, ranges)));
      const rect = visibleSelectionRect(range, atStart);
      if (!rect) { clearLivePreview(); clear(); return; }
      const willHandOff = Boolean(!existing && !touch && ranges.length > 0);
      if (willHandOff) {
        livePreviewElement = undefined;
      } else {
        // When the target won't mount an active preview effect (e.g. clicking/selecting
        // an existing highlight, >1200-char selection, or touch), clear live preview explicitly.
        clearLivePreview();
      }
      setTarget({ mark: existing?.mark ?? mark, remove: Boolean(existing), rect, range, element, ranges, atStart,
        annotationRange, touch });
    };
    const selected = () => {
      if (mathFinished || toolbar.current?.contains(document.activeElement) ||
          document.activeElement?.closest("[data-reading-annotation-panel]")) return;
      const selection = window.getSelection();
      if (!selection?.rangeCount || selection.isCollapsed) {
        clearLivePreview();
        setTarget((current) => current?.remove ? current : null);
        return;
      }
      const raw = selection.getRangeAt(0);
      const start = viewFor(raw.startContainer);
      const end = viewFor(raw.endContainer);
      const element = start ?? end;
      if (!element || !article.contains(element) || (start && end && start !== end)) { clearLivePreview(); clear(); return; }
      const range = raw.cloneRange();
      if (!start) range.setStart(element, 0);
      if (!end) range.setEnd(element, element.childNodes.length);
      const current = targetRef.current;
      const atStart = selection.focusNode === raw.startContainer && selection.focusOffset === raw.startOffset;
      if (current && !current.remove && current.element === element && current.atStart === atStart &&
          current.range.startContainer === range.startContainer && current.range.startOffset === range.startOffset &&
          current.range.endContainer === range.endContainer && current.range.endOffset === range.endOffset) {
        return;
      }
      const index = getIndex(element);
      const mark = highlightSelection(index, range, element.dataset.highlightView as HighlightView);
      if (!mark && !range.toString().trim()) { clearLivePreview(); clear(); return; }
      showTarget(element, index, mark, range, atStart, range, touchSelection || matchMedia("(pointer: coarse)").matches);
    };
    let pointer: number | null = null;
    let touchSelection = false;
    let queued = 0;
    let settle = 0;
    const cancelSelection = () => {
      window.clearTimeout(settle);
      cancelAnimationFrame(queued);
      queued = 0;
    };
    const queueSelection = () => {
      cancelSelection();
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (pointer === null || touchSelection) selected();
      });
    };
    const schedule = () => {
      // Paint a uniform-height selection box in real time while dragging on desktop.
      if (pointer !== null && !touchSelection) {
        if (!drag) scheduleLivePreview();
        return;
      }
      cancelSelection();
      const coarse = touchSelection || matchMedia("(pointer: coarse)").matches;
      if (!coarse) scheduleLivePreview();
      // Some mobile browsers hand long presses to the native selection UI
      // without sending pointerup. A stable selection must still get actions.
      if (coarse && targetRef.current?.touch && !targetRef.current.remove && !toolbar.current?.contains(document.activeElement)) clear();
      settle = window.setTimeout(queueSelection, coarse ? 30 : 65);
    };
    const clickMark = (event: MouseEvent) => {
      if (mathFinished || window.getSelection()?.isCollapsed === false || !(event.target instanceof Element) ||
        event.target.closest("button") || event.detail === 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const view = viewFor(event.target);
      if (!view) return;
      const hitElement = event.target;
      if (hitElement.closest("a, [data-highlight-ignore]")) return;
      const annotations = annotationsRef.current;
      const notes = annotationIdsAt(hitAreas.current, article, event.clientX, event.clientY);
      if (notes.length && annotations.open(notes, null)) {
        clear();
        return;
      }
      const ordered = painted.current.filter((item) => item.element === view)
        .sort((left, right) => left.mark.quote.length - right.mark.quote.length);
      for (const { mark, ranges, element, math } of ordered) {
        const { clientX, clientY } = event;
        const range = mathHighlightAt(math, hitElement, clientX, clientY) ?? ranges.find((part) =>
          !part.startContainer.parentElement?.closest('.fold-proof[data-open="false"]') &&
          Array.from(part.getClientRects()).some((box) => box.width > 0 && box.height > 0 &&
            clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom));
        if (!range) continue;
        const rect = visibleSelectionRect(range);
        if (rect) {
          setTarget({ mark, remove: true, rect, range, element, ranges, atStart: false, touch: touchSelection });
        }
        return;
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        cancelSelection();
        drag = undefined;
        mathFinished = false;
        clear();
        clearMathPreview();
        clearLivePreview();
      } else if (event.shiftKey && !event.repeat && /^(Arrow|Home$|End$|Page)/.test(event.key)) {
        touchSelection = false;
        mathFinished = false;
        clear();
        scheduleLivePreview();
      }
    };
    const onCopy = (event: ClipboardEvent) => {
      if (event.defaultPrevented || !event.clipboardData) return;
      // A completed math drag keeps a custom glyph range while the native
      // selection collapses at the focus caret; use that range in its place.
      const custom = mathFinished ? targetRef.current?.ranges : undefined;
      const copy = readingMathCopy(window.getSelection(), article, custom?.length ? custom : undefined);
      if (!copy) return;
      event.clipboardData.setData("text/plain", copy.plain);
      event.clipboardData.setData("text/html", copy.html);
      event.preventDefault();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (toolbar.current?.contains(event.target as Node) ||
          (event.target instanceof Element && event.target.closest("[data-reading-annotation-panel], .reading-annotation-marks"))) return;
      cancelSelection();
      clear();
      annotationsRef.current.clearSelectionNotice();
      drag = undefined;
      mathFinished = false;
      clearMathPreview();
      clearLivePreview();
      if (event.isPrimary && event.button === 0 && article.contains(event.target as Node)) {
        pointer = event.pointerId;
        touchSelection = event.pointerType === "touch";
        const formula = event.pointerType === "mouse" && event.target instanceof Element
          ? event.target.closest(".katex-display .katex-html")
          : null;
        if (formula) drag = startMathDrag(formula, event);
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      if (!drag) {
        if (!touchSelection) scheduleLivePreview();
        return;
      }
      cancelAnimationFrame(mathFrame);
      mathFrame = requestAnimationFrame(() => {
        const selection = mathSelection(event);
        if (!selection?.mark) { clearMathPreview(); return; }
        if (mathMark && sameAnchor(mathMark, selection.mark)) return;
        const ranges = highlightRanges(selection.index, selection.mark);
        drawMathHighlights(previewLayers.current, [ranges], "preview");
        const formula = selection.formula.closest<HTMLElement>(".katex-display");
        if (formula && mathPreview !== formula) {
          mathPreview = formula;
          mathPreview.setAttribute("data-reading-highlight-selection", "");
        }
        mathMark = selection.mark;
      });
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      cancelAnimationFrame(mathFrame);
      clearMathPreview();
      const selection = event.type === "pointerup" ? mathSelection(event) : undefined;
      drag = undefined;
      if (!selection) {
        if (event.type !== "pointerup") clearLivePreview();
        queueSelection();
        return;
      }
      clearLivePreview();
      mathFinished = true;
      const range = new Range();
      range.setStart(selection.focus.node, selection.focus.offset);
      range.collapse(true);
      // The custom math drag follows visual row order. The annotation index
      // treats the enclosing KaTeX node as one atom in either drag direction.
      const annotationRange = new Range();
      annotationRange.selectNodeContents(selection.formula);
      showTarget(selection.element, selection.index, selection.mark, range, selection.atStart, annotationRange);
    };
    const onBlur = () => {
      pointer = null;
      drag = undefined;
      cancelSelection();
      cancelAnimationFrame(mathFrame);
      clearMathPreview();
      clearLivePreview();
    };
    let frame = 0;
    const reposition = () => {
      if (frame || !targetRef.current) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setTarget((value) => {
          if (!value) return value;
          const rect = visibleSelectionRect(value.range, value.atStart);
          if (!rect) return null;
          return rect.top === value.rect.top && rect.left === value.rect.left &&
            rect.width === value.rect.width && rect.height === value.rect.height
            ? value : { ...value, rect };
        });
      });
    };
    document.addEventListener("selectionchange", schedule);
    window.visualViewport?.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("scroll", reposition);
    document.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
    document.addEventListener("pointerup", onPointerUp, true);
    document.addEventListener("pointercancel", onPointerUp, true);
    article.addEventListener("click", clickMark);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("copy", onCopy);
    window.addEventListener("blur", onBlur);
    window.addEventListener("scroll", reposition, { capture: true, passive: true });
    window.addEventListener("resize", reposition);
    const observer = new MutationObserver((changes) => {
      clear();
      // Font changes only move existing ranges. Geometry observers reposition
      // marks without rebuilding the chapter text and formula indexes.
      if (changes.some(change => change.attributeName !== "data-font-size")) {
        setRevision((value) => value + 1);
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang", "data-reading-view", "data-font-size"] });
    const content = new MutationObserver((changes) => {
      if (changes.every((change) => {
        const owner = change.target instanceof Element ? change.target : change.target.parentElement;
        if (owner?.closest("[data-highlight-ignore]")) return true;
        return change.type === "childList" &&
        ((change.target instanceof Element && change.target.closest(".reading-annotation-marks")) ||
          [...change.addedNodes, ...change.removedNodes].every((node) =>
            node instanceof Element && node.matches(".reading-math-highlight, .reading-annotation-marks, [data-highlight-ignore]")));
      })) return;
      indexes.current = new WeakMap();
      annotationsRef.current.resetIndexes();
      clear();
      setRevision((value) => value + 1);
    });
    content.observe(article, { childList: true, characterData: true, subtree: true });
    return () => {
      document.removeEventListener("selectionchange", schedule);
      window.visualViewport?.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("scroll", reposition);
      document.removeEventListener("pointermove", onPointerMove, true);
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("pointercancel", onPointerUp, true);
      article.removeEventListener("click", clickMark);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
      cancelSelection();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(mathFrame);
      clearMathPreview();
      clearLivePreview();
      observer.disconnect();
      content.disconnect();
    };
  }, [root]);

  function apply() {
    if (!target?.mark || applying.current) return;
    if (!account) {
      refresh();
      return;
    }
    applying.current = true;
    queueMicrotask(() => { applying.current = false; });
    const { mark, remove } = target;
    if (queue.enqueue(remove ? { action: "remove-highlight", id: mark.id } : { action: "highlight", mark })) {
      window.getSelection()?.removeAllRanges();
      setTarget(null);
    }
  }

  function startAnnotation(trigger: HTMLElement) {
    if (!target?.annotationRange) return;
    if (annotations.start(target.element, target.element.dataset.highlightView as HighlightView,
      target.annotationRange, trigger)) {
      window.getSelection()?.removeAllRanges();
      setTarget(null);
    }
  }

  const notice = !authExpired && (queue.problem || (queue.pending.length ? "pending" : failed && !state ? "unavailable" : undefined));
  const noticeText = notice === "full"
    ? <UiText zh="待同步高亮已满，点击重试" en="Highlight queue full. Tap to retry." />
    : notice === "rejected"
      ? <UiText zh="高亮未保存，点击关闭" en="Highlight not saved. Tap to dismiss." />
      : notice === "retry" || notice === "pending"
        ? <UiText zh="高亮待同步，点击重试" en="Highlight pending. Tap to retry." />
        : <UiText zh="高亮暂不可用，点击重试" en="Highlights unavailable. Tap to retry." />;
  const noticeAction = notice === "unavailable" ? refresh : notice === "rejected" ? queue.dismiss : queue.retry;

  const toolbarHeight = toolbarSize.height || 36;
  const viewportTop = showToolbar ? Math.max(window.visualViewport?.offsetTop ?? 0,
    document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0) : 0;
  const viewportBottom = showToolbar && window.visualViewport
    ? window.visualViewport.offsetTop + window.visualViewport.height : showToolbar ? innerHeight : 0;
  const selectionBoxes = target && showToolbar ? visibleBoxes(target.range) : [];
  const selectionTop = target ? Math.min(target.rect.top, ...selectionBoxes.map((rect) => rect.top)) : 0;
  const selectionBottom = target ? Math.max(target.rect.bottom, ...selectionBoxes.map((rect) => rect.bottom)) : 0;
  const above = selectionTop - toolbarHeight - 8;
  const touch = showToolbar && (target.touch || matchMedia("(pointer: coarse)").matches);
  const toolbarY = touch ? selectionBottom + 30 : above >= viewportTop + 6 ? above : selectionBottom + 8;
  return <>
    {slots.map((slot, index) => slot && createPortal(<button ref={(button) => { entryButtons.current[index] = button; }} type="button" className="reader-action reading-annotation-entry"
      {...uiLabel("查看批注", "View annotations")} aria-haspopup="dialog" aria-expanded={annotations.opened} disabled={annotations.disabled || annotations.panel?.mode === "edit"}
      onClick={(event) => { if (annotations.open(undefined, event.currentTarget)) setTarget(null); }}>
      <span className="annotation-action-icon"><AnnotationIcon /></span>
      <span className="annotation-action-label"><UiText zh="查看批注" en="View annotations" /></span>
    </button>, slot, index))}
    <ReadingAnnotationMarks root={root} locations={annotations.locations} hitAreas={hitAreas}
      onOpen={(ids, trigger) => { if (annotations.open(ids, trigger)) setTarget(null); }} />
    {annotations.panel && <ReadingAnnotationPanel {...annotations.panel} />}
    {(showToolbar || notice) && createPortal(<>
    {showToolbar && (
      <div ref={toolbar} className="reading-highlight-action reading-selection-tools" role="group"
        {...uiLabel("选区操作", "Selection actions")}
        data-touch={touch || undefined}
        style={{
          top: Math.max(viewportTop + 6, Math.min(viewportBottom - toolbarHeight - 8, toolbarY)),
          left: Math.max(8, Math.min(innerWidth - toolbarSize.width - 8,
            (target.atStart ? target.rect.left : target.rect.right) - toolbarSize.width / 2)),
        }}>
        {target.mark && <button type="button" disabled={!account}
          onPointerDown={(event) => event.preventDefault()} onClick={apply}
          {...(target.remove ? uiLabel("移除高亮", "Remove highlight") : uiLabel("添加高亮", "Highlight text"))}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            {target.remove ? <path d="M6 6l12 12M18 6 6 18" /> :
              <path d="m5 14 5 5m-6 1h7m7.5-16.5 2 2a1.5 1.5 0 0 1 0 2.1L12 16l-5 2 2-5 8.4-8.5a1.5 1.5 0 0 1 2.1 0Z" />}
          </svg>
        </button>}
        {target.annotationRange && <button type="button" disabled={annotations.disabled} aria-haspopup="dialog"
          {...uiLabel("添加批注", "Add annotation")}
          onPointerDown={(event) => event.preventDefault()} onClick={(event) => startAnnotation(event.currentTarget)}>
          <AnnotationIcon />
        </button>}
        {annotations.selectionTooLong && <span className="reading-selection-notice" role="status">
          <UiText zh="请缩小批注选区。" en="Select a shorter passage to annotate." />
        </span>}
      </div>
    )}
    {notice && (
      <div className="reading-highlight-action" style={{ left: 12, bottom: 12 }}>
        <span role="status" className="reading-highlight-error"
          style={{ position: "static", inset: "auto", maxWidth: 260 }}>
          <button type="button" onClick={noticeAction} style={{
            width: "auto", height: "auto", padding: 0, border: 0, background: "transparent",
            color: "inherit", font: "inherit", textAlign: "left",
          }}>
            {noticeText}
          </button>
        </span>
      </div>
    )}
  </>, document.body)}
  </>;
}
