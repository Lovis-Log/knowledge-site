"use client";

import { animateUi, enter, exit, sheetExit } from "@/lib/ui-motion";

import {
  memo,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { annotationMarkdownLimit, annotationTitleLimit } from "@/lib/reading-annotation-types";
import type { AnnotationExcerptPart } from "@/lib/reading-annotation-anchor";
import { matchesSearchQuery, normalizeSearchQuery, stripInlineMarkdownForSearch } from "@/lib/search-highlight";
import { uiLabel, uiPlaceholder } from "@/lib/ui-language";
import { AnnotationMarkdown, MathFormula } from "./markdown";
import { AnnotationTitle, registerMathFormula } from "./annotation-title";
import { HighlightText } from "./search-highlight-text";
import AnnotationEditor from "./annotation-editor";
import { trackAnnotationSelection } from "./annotation-selection";
import { UiText } from "./ui-text";
import styles from "./reading-annotation-panel.module.css";

registerMathFormula(MathFormula);
export { AnnotationTitle };

export type AnnotationPanelMode = "list" | "edit";
export type AnnotationPanelStatus = "pending" | "conflict" | "error";
export type AnnotationPanelNotice = "pending" | "conflict" | "error" | "loading" | "limit";

export type AnnotationPanelItem = {
  id: string;
  excerpt: string;
  title?: string;
  markdown: string;
  original?: readonly AnnotationExcerptPart[];
  view: "zh" | "en" | "translation";
  createdAt: number;
  located: boolean;
  status?: AnnotationPanelStatus;
};

type Position = { left: number; top: number };
type Size = { width: number; height: number };
type ResizeDir = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
type ResizeAxis = "ew" | "ns" | "nwse" | "nesw";
type Drag = Size & {
  id: number;
  x: number;
  y: number;
  position: Position;
  kind: "sheet" | "move" | "resize";
  dir?: ResizeDir;
  moved: boolean;
};

const RESIZE_HANDLES: ReadonlyArray<{
  dir: ResizeDir;
  axis: ResizeAxis;
  zh: string;
  en: string;
}> = [
  { dir: "n", axis: "ns", zh: "向上或向下调整批注面板高度", en: "Resize annotation panel height from top" },
  { dir: "s", axis: "ns", zh: "向上或向下调整批注面板高度", en: "Resize annotation panel height from bottom" },
  { dir: "w", axis: "ew", zh: "向左或向右调整批注面板宽度", en: "Resize annotation panel width from left" },
  { dir: "e", axis: "ew", zh: "向左或向右调整批注面板宽度", en: "Resize annotation panel width from right" },
  { dir: "nw", axis: "nwse", zh: "从左上角调整批注面板大小", en: "Resize annotation panel from top-left" },
  { dir: "ne", axis: "nesw", zh: "从右上角调整批注面板大小", en: "Resize annotation panel from top-right" },
  { dir: "sw", axis: "nesw", zh: "从左下角调整批注面板大小", en: "Resize annotation panel from bottom-left" },
  { dir: "se", axis: "nwse", zh: "从右下角调整批注面板大小", en: "Resize annotation panel from bottom-right" },
];

function resizeAxisOf(dir: ResizeDir): ResizeAxis {
  if (dir === "e" || dir === "w") return "ew";
  if (dir === "n" || dir === "s") return "ns";
  if (dir === "nw" || dir === "se") return "nwse";
  return "nesw";
}

export function computeResizedFrame({
  startLeft,
  startTop,
  startWidth,
  startHeight,
  dx,
  dy,
  dir,
  minWidth,
  maxWidth,
  minHeight,
  maxHeight,
  viewportWidth,
  viewportHeight,
  margin = 12,
}: {
  startLeft: number;
  startTop: number;
  startWidth: number;
  startHeight: number;
  dx: number;
  dy: number;
  dir: ResizeDir;
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  margin?: number;
}) {
  const startRight = startLeft + startWidth;
  const startBottom = startTop + startHeight;

  let width = startWidth;
  let left = startLeft;
  if (dir.includes("w")) {
    const cap = Math.min(maxWidth, startRight - margin);
    width = clamp(startWidth - dx, minWidth, Math.max(minWidth, cap));
    left = clamp(startRight - width, margin, viewportWidth - width - margin);
  } else if (dir.includes("e")) {
    const cap = Math.min(maxWidth, viewportWidth - margin - startLeft);
    width = clamp(startWidth + dx, minWidth, Math.max(minWidth, cap));
    left = startLeft;
  }

  let height = startHeight;
  let top = startTop;
  if (dir.includes("n")) {
    const cap = Math.min(maxHeight, startBottom - margin);
    height = clamp(startHeight - dy, minHeight, Math.max(minHeight, cap));
    top = clamp(startBottom - height, margin, viewportHeight - height - margin);
  } else if (dir.includes("s")) {
    const cap = Math.min(maxHeight, viewportHeight - margin - startTop);
    height = clamp(startHeight + dy, minHeight, Math.max(minHeight, cap));
    top = startTop;
  }

  return { left, top, width, height };
}
const mobileQuery = "(max-width: 767px), (pointer: coarse)";
const encoder = new TextEncoder();
const dateOptions = { dateStyle: "medium", timeStyle: "short" } as const;
const dateZh = new Intl.DateTimeFormat("zh-CN", dateOptions);
const dateEn = new Intl.DateTimeFormat("en", dateOptions);

function viewportBounds(mobile: boolean) {
  const visual = window.visualViewport;
  const height = window.innerHeight || document.documentElement.clientHeight;
  return {
    mobile,
    width: document.documentElement.clientWidth || window.innerWidth,
    layoutHeight: height,
    visibleHeight: visual?.height ?? height,
    visibleTop: visual?.offsetTop ?? 0,
  };
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum));
}

const viewText: Record<AnnotationPanelItem["view"], [string, string]> = {
  zh: ["中文原文", "Chinese text"],
  en: ["英文原文", "English text"],
  translation: ["译文", "Translation"],
};
const statusText: Record<AnnotationPanelStatus, [string, string]> = {
  pending: ["待同步", "Pending sync"],
  conflict: ["有冲突", "Conflict"],
  error: ["未保存", "Not saved"],
};
const noticeText: Record<AnnotationPanelNotice, [string, string]> = {
  pending: ["批注待同步。联网后会自动重试。", "Annotation pending. Sync resumes when you’re online."],
  conflict: ["这条批注在别处有更新。你的改动已保留。", "This annotation changed elsewhere. Your edits have been kept."],
  error: ["批注暂时无法保存。", "Annotations can’t be saved right now."],
  loading: ["正在加载批注…", "Loading annotations…"],
  limit: ["请输入批注内容，并注意字节上限。", "Enter an annotation within the byte limit."],
};

function Chevron() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>;
}

const SourceQuote = memo(function SourceQuote({
  parts,
  excerpt,
  highlightQuery = "",
}: {
  parts?: readonly AnnotationExcerptPart[];
  excerpt?: string;
  highlightQuery?: string;
}) {
  const normalized = highlightQuery ? normalizeSearchQuery(highlightQuery) : "";
  return <blockquote className={styles.quote}>{parts?.length ? parts.map((part, index) => {
    if (part.kind === "math") {
      const matched = Boolean(normalized && matchesSearchQuery(part.text, normalized));
      return matched
        ? <span key={index} className="katex-search-wrap" data-search-match=""><MathFormula tex={part.text} display={part.display} /></span>
        : <MathFormula key={index} tex={part.text} display={part.display} />;
    }
    if (part.kind === "code") return <pre key={index}><code><HighlightText text={part.text} query={highlightQuery} /></code></pre>;
    if (part.kind === "inline-code") return <code key={index}><HighlightText text={part.text} query={highlightQuery} /></code>;
    return <HighlightText key={index} text={part.text} query={highlightQuery} />;
  }) : <AnnotationTitle item={{ excerpt: excerpt ?? "" }} highlightQuery={highlightQuery} />}</blockquote>;
});

export function computeListAlignment({
  scrollTop,
  bodyTop,
  bodyClientHeight,
  paddingBottom,
  activeTop,
  listBottom,
  currentSpacer,
  instant,
}: {
  scrollTop: number;
  bodyTop: number;
  bodyClientHeight: number;
  paddingBottom: number;
  activeTop: number;
  listBottom: number;
  currentSpacer: number;
  instant: boolean;
}) {
  const targetTop = Math.max(0, Math.round(scrollTop + activeTop - bodyTop - 8));
  const contentBottom = scrollTop + listBottom - bodyTop + paddingBottom;
  const neededSpacer = targetTop > 0
    ? Math.max(0, Math.ceil(targetTop + bodyClientHeight - contentBottom))
    : 0;
  // When smoothly scrolling up from a lower aligned row, keep enough spacer
  // for the current scroll position so the browser doesn't clamp before smooth
  // scrolling begins.
  const minForCurrentScroll = !instant && scrollTop > targetTop
    ? Math.max(0, Math.ceil(scrollTop + bodyClientHeight - contentBottom))
    : 0;
  const spacer = Math.max(neededSpacer, Math.min(currentSpacer, minForCurrentScroll));
  return { targetTop, neededSpacer, spacer };
}

export function ReadingAnnotationPanel({
  mode, items, openIds, activeId, draft, notice, reveal, onSelect, onSetOpenIds, onEdit, onDelete, onGoTo,
  onChange, onTitleChange, onSave, onCancel, onClose, onPrepareClose, onRetry, original, autosave, onAutosave, saving,
}: {
  mode: AnnotationPanelMode;
  items: readonly AnnotationPanelItem[];
  openIds: readonly string[];
  activeId?: string;
  draft?: { excerpt: string; markdown: string; title: string; editing: boolean };
  original?: readonly AnnotationExcerptPart[];
  notice?: AnnotationPanelNotice;
  reveal: number;
  onSetOpenIds: (ids: string[]) => void;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onGoTo: (id: string, mobile: boolean) => void;
  onChange: (markdown: string) => void;
  onTitleChange: (title: string) => void;
  onSave: () => void;
  onCancel: () => void;
  onClose: () => void;
  onPrepareClose?: () => boolean;
  onRetry?: () => void;
  autosave: boolean;
  onAutosave: (enabled: boolean) => void;
  saving: boolean;
}) {
  const [viewport, setViewport] = useState<ReturnType<typeof viewportBounds>>();
  const [position, setPosition] = useState<Position>();
  const [sheetHeight, setSheetHeight] = useState<number>();
  const [size, setSize] = useState<Size>();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const term = normalizeSearchQuery(query);
  const activeHighlight = deferredQuery.trim();
  const matches = term ? items.filter(item =>
    [
      item.title,
      item.excerpt,
      item.original?.map(part => part.text).join(""),
      item.markdown,
      stripInlineMarkdownForSearch(item.markdown),
    ].some(text => text ? matchesSearchQuery(text, term) : false)) : items;
  const matchedIds = new Set(matches.map(item => item.id));
  const allOpen = matches.length > 0 && matches.every(item => openIds.includes(item.id));
  const [confirming, setConfirming] = useState<string>();
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [previewing, setPreviewing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag>(undefined);
  const ignoreClick = useRef(false);
  const unoccludedHeight = useRef(0);
  const lastReveal = useRef(-1);
  const closing = useRef(false);
  const exitMotion = useRef<Animation | undefined>(undefined);
  const heightMotion = useRef<Animation | undefined>(undefined);
  const closeRef = useRef(onClose);
  closeRef.current = () => dismiss(onClose, onPrepareClose);
  const titleId = useId();
  const markdownId = useId();
  const inputTitleId = useId();
  const counterId = useId();
  const detailsId = useId();

  const markdown = draft?.markdown ?? "";
  const bytes = encoder.encode(markdown).length;
  const overLimit = bytes > annotationMarkdownLimit;
  const canSave = !overLimit && Boolean(markdown.trim());
  const isEdit = mode === "edit";
  const mobile = viewport?.mobile ?? false;
  const visibleHeight = viewport?.visibleHeight ?? 0;
  const keyboard = mobile && isEdit && unoccludedHeight.current > 0 &&
    visibleHeight + 90 < Math.max(viewport?.layoutHeight ?? 0, unoccludedHeight.current);
  const minHeight = mobile ? Math.min(visibleHeight * 0.94, Math.max(248, Math.round(visibleHeight * 0.54)))
    : Math.min(540, (viewport?.layoutHeight ?? 0) - 32);
  const maxHeight = mobile ? Math.round(visibleHeight * 0.94) : (viewport?.layoutHeight ?? 0) - 24;
  const maxWidth = (viewport?.width ?? 0) - 24;
  const minWidth = Math.min(430, maxWidth);
  const height = keyboard ? visibleHeight : clamp((mobile ? sheetHeight : size?.height) ?? minHeight, minHeight, maxHeight);
  const width = clamp(size?.width ?? minWidth, minWidth, maxWidth);
  const expanded = height > minHeight + 1;
  const maximized = height >= maxHeight - 1;
  const left = clamp(position?.left ?? (viewport?.width ?? 0) - width - 20, 12, (viewport?.width ?? 0) - width - 12);
  const top = clamp(position?.top ?? 86, 12, (viewport?.layoutHeight ?? 0) - height - 12);
  const showView = new Set(items.map((item) => item.view)).size > 1;
  const heading = !isEdit ? ["查看批注", "View annotations"]
    : draft?.editing ? ["编辑批注", "Edit annotation"] : ["新建批注", "New annotation"];
  const noticeCopy = notice ? noticeText[notice] : null;

  useLayoutEffect(() => {
    const media = window.matchMedia(mobileQuery);
    const visual = window.visualViewport;
    const update = () => {
      const next = viewportBounds(media.matches);
      setViewport(old => old && old.width === next.width && old.mobile === next.mobile &&
        old.visibleHeight === next.visibleHeight && old.visibleTop === next.visibleTop &&
        old.layoutHeight === next.layoutHeight ? old : next);
    };
    update();
    media.addEventListener("change", update);
    window.addEventListener("resize", update);
    visual?.addEventListener("resize", update);
    visual?.addEventListener("scroll", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("resize", update);
      visual?.removeEventListener("resize", update);
      visual?.removeEventListener("scroll", update);
    };
  }, []);

  useLayoutEffect(() => () => heightMotion.current?.cancel(), [mobile, keyboard, visibleHeight]);

  // If the reader clicks another annotation or reopens during the 150ms exit,
  // interrupt the exit animation cleanly so the new selection is never closed.
  useLayoutEffect(() => {
    if (!exitMotion.current) return;
    exitMotion.current.cancel();
    exitMotion.current = undefined;
    closing.current = false;
    if (panelRef.current) panelRef.current.inert = false;
  }, [reveal, mode, activeId]);

  useEffect(() => () => {
    exitMotion.current?.cancel();
    exitMotion.current = undefined;
    delete document.documentElement.dataset.resizeCursor;
  }, []);

  const ready = Boolean(viewport);
  useLayoutEffect(() => {
    if (!ready) return;
    const panel = panelRef.current;
    if (!panel?.contains(document.activeElement)) panel?.focus({ preventScroll: true });
  }, [ready, isEdit, mobile]);

  useEffect(() => {
    if (ready && panelRef.current) return trackAnnotationSelection(panelRef.current);
  }, [ready]);

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      closeRef.current();
    }
    document.addEventListener("keydown", keyDown);
    return () => document.removeEventListener("keydown", keyDown);
  }, []);

  useLayoutEffect(() => {
    if (isEdit && bodyRef.current) bodyRef.current.scrollTop = 0;
    else unoccludedHeight.current = 0;
  }, [isEdit]);

  useEffect(() => {
    if (confirming && !openIds.includes(confirming)) setConfirming(undefined);
  }, [confirming, openIds]);

  useLayoutEffect(() => {
    setRevealedIds((previous) => openIds.some((id) => !previous.has(id))
      ? new Set([...previous, ...openIds]) : previous);
  }, [openIds]);

  useLayoutEffect(() => { setQuery(""); }, [reveal]);
  const hasActive = Boolean(activeId && matchedIds.has(activeId));
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const spacer = spacerRef.current;
    const active = activeRef.current;
    if (!body) return;
    if (isEdit) return;
    const fresh = lastReveal.current !== reveal;
    lastReveal.current = reveal;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const scrollToPos = (top: number, behavior: ScrollBehavior) => {
      if (typeof body.scrollTo === "function") body.scrollTo({ top, behavior });
      else body.scrollTop = top;
    };
    const spacerHeight = () => {
      if (!spacer) return 0;
      const measured = spacer.getBoundingClientRect().height;
      return measured > 0 ? measured : parseFloat(spacer.style.height) || 0;
    };

    if (!active) {
      const currentSpacer = spacerHeight();
      const currentScrollTop = body.scrollTop;
      scrollToPos(fresh ? 0 : currentScrollTop, "instant");
      if (!spacer) return;
      if (fresh || reducedMotion || currentSpacer <= 0.5) {
        spacer.style.transition = "none";
        spacer.style.height = "0px";
        return;
      }
      // Lock the starting height, commit transition properties, then collapse to
      // 0px in lockstep with .detailsReveal so scrollTop glides smoothly without
      // a frame-0 clamp jump on the last row.
      spacer.style.transition = "none";
      spacer.style.height = `${currentSpacer}px`;
      void spacer.offsetHeight;
      spacer.style.transition = "height var(--dur-base) var(--fold-ease)";
      void spacer.offsetHeight;
      spacer.style.height = "0px";
      const onEnd = (event: TransitionEvent) => {
        if (event.propertyName === "height" && spacer.style.height === "0px") {
          spacer.style.transition = "none";
        }
      };
      spacer.addEventListener("transitionend", onEnd);
      return () => spacer.removeEventListener("transitionend", onEnd);
    }

    const list = active.closest("ul");
    if (!list) return;
    const instant = fresh || reducedMotion;
    const updateSpace = (allowScrollFloor: boolean) => {
      if (!spacer) return 0;
      const bodyRect = body.getBoundingClientRect();
      const paddingBottom = parseFloat(getComputedStyle(body).paddingBottom) || 0;
      const { targetTop, spacer: nextSpacer } = computeListAlignment({
        scrollTop: body.scrollTop,
        bodyTop: bodyRect.top,
        bodyClientHeight: body.clientHeight,
        paddingBottom,
        activeTop: active.getBoundingClientRect().top,
        listBottom: list.getBoundingClientRect().bottom,
        currentSpacer: allowScrollFloor ? spacerHeight() : 0,
        instant: instant || !allowScrollFloor,
      });
      const nextHeight = `${nextSpacer}px`;
      if (spacer.style.transition !== "none") spacer.style.transition = "none";
      if (spacer.style.height !== nextHeight) spacer.style.height = nextHeight;
      return targetTop;
    };

    const top = updateSpace(true);
    scrollToPos(top, instant ? "instant" : "smooth");
    const onScroll = () => {
      updateSpace(true);
    };
    const observer = new ResizeObserver(() => {
      updateSpace(true);
    });
    observer.observe(list);
    observer.observe(body);
    body.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      body.removeEventListener("scroll", onScroll);
    };
  }, [ready, isEdit, reveal, activeId, hasActive]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus({ preventScroll: true });
  }, [confirming]);

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const field = document.activeElement;
    if (!keyboard || !body || !field?.matches("[contenteditable], input") || !body.contains(field)) return;
    const bounds = body.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    if (rect.bottom > bounds.bottom - 8 || rect.top < bounds.top + 8) {
      body.scrollTop += rect.top - bounds.top - 12;
    }
  }, [keyboard, visibleHeight]);

  function resize(nextWidth: number, nextHeight: number, right: number, nextTop = top) {
    const clampedWidth = clamp(nextWidth, minWidth, maxWidth);
    const clampedHeight = clamp(nextHeight, minHeight, maxHeight);
    setSize({ width: clampedWidth, height: clampedHeight });
    setPosition({
      left: clamp(right - clampedWidth, 12, maxWidth + 12 - clampedWidth),
      top: clamp(nextTop, 12, (viewport?.layoutHeight ?? 0) - clampedHeight - 12),
    });
  }

  function dismiss(done: () => void, prepare?: () => boolean) {
    if (closing.current) return;
    // Validate and flush synchronously before starting any exit motion so save
    // is never delayed by 150ms and validation errors never fade out then flash back.
    if (prepare && !prepare()) return;
    const panel = panelRef.current;
    if (!panel) return done();
    const animation = animateUi(
      panel,
      mobile
        ? [{ transform: "translate3d(0, 0, 0)", opacity: 1 }, { transform: "translate3d(0, 100%, 0)", opacity: 0 }]
        : [{ opacity: 1, transform: "translate3d(0, 0, 0)" }, { opacity: 0, transform: "translate3d(0, 6px, 0)" }],
      { ...(mobile ? sheetExit : exit), fill: "forwards" },
    );
    if (!animation) return done();
    closing.current = true;
    exitMotion.current = animation;
    panel.inert = true;
    const finish = () => {
      if (exitMotion.current !== animation) return;
      exitMotion.current = undefined;
      closing.current = false;
      // Keep fill: "forwards" active through React's unmount to avoid a 1-frame flash.
      if (panel.isConnected) done();
    };
    void animation.finished.then(finish, finish);
  }

  function toggleHeight(shrink: boolean) {
    const panel = panelRef.current;
    if (panel) {
      const from = panel.getBoundingClientRect().height;
      heightMotion.current?.cancel();
      heightMotion.current = animateUi(panel, [{ height: from + "px" },
        { height: (shrink ? minHeight : maxHeight) + "px" }], enter);
    }
    setSheetHeight(shrink ? undefined : maxHeight);
  }

  function startDrag(event: ReactPointerEvent<HTMLElement>, kind: Drag["kind"], dir?: ResizeDir) {
    if (!event.isPrimary || event.button !== 0 || (kind === "sheet" && keyboard) ||
        (kind === "move" && (event.target as Element).closest("button, input"))) return;
    const frame = panelRef.current?.getBoundingClientRect();
    if (!frame) return;
    ignoreClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
      position: { left: frame.left, top: frame.top }, width: frame.width, height: frame.height, kind, dir, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (kind === "move" || kind === "resize") event.preventDefault();
    if (kind === "resize" && dir) {
      document.documentElement.dataset.resizeCursor = resizeAxisOf(dir);
    }
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    let dx = event.clientX - start.x;
    let dy = event.clientY - start.y;
    const crossedThreshold = !start.moved && Math.hypot(dx, dy) > 4;
    if (crossedThreshold) {
      start.moved = true;
      // Only take over after the drag threshold so a tap can reverse the transition,
      // and re-sample the live mid-animation height right before canceling so the
      // sheet never jumps back to its pointerdown height.
      if (start.kind === "sheet" && heightMotion.current) {
        const live = panelRef.current?.getBoundingClientRect();
        if (live) start.height = live.height;
        start.y = event.clientY;
        dy = 0;
        heightMotion.current.cancel();
        heightMotion.current = undefined;
      }
    }
    if (!start.moved) return;
    if (start.kind === "sheet") setSheetHeight(clamp(start.height - dy, minHeight, maxHeight));
    else if (start.kind === "resize") {
      const next = computeResizedFrame({
        startLeft: start.position.left,
        startTop: start.position.top,
        startWidth: start.width,
        startHeight: start.height,
        dx,
        dy,
        dir: start.dir ?? "sw",
        minWidth,
        maxWidth,
        minHeight,
        maxHeight,
        viewportWidth: viewport?.width ?? 0,
        viewportHeight: viewport?.layoutHeight ?? 0,
      });
      setSize({ width: next.width, height: next.height });
      setPosition({ left: next.left, top: next.top });
    }
    else setPosition({
      left: clamp(start.position.left + dx, 12, (viewport?.width ?? 0) - width - 12),
      top: clamp(start.position.top + dy, 12, (viewport?.layoutHeight ?? 0) - height - 12),
    });
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = undefined;
    delete document.documentElement.dataset.resizeCursor;
    ignoreClick.current = start.kind === "sheet" && start.moved && event.type === "pointerup";
  }

  const dragEvents = {
    onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag, onLostPointerCapture: endDrag,
  };

  function listKeys(event: ReactKeyboardEvent<HTMLUListElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("li > button[aria-expanded]"));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
      : clamp(index + (event.key === "ArrowDown" ? 1 : -1), 0, buttons.length - 1);
    buttons[next]?.focus();
  }

  function recordUnoccludedHeight() {
    if (!keyboard) unoccludedHeight.current = Math.max(unoccludedHeight.current, visibleHeight);
  }

  function cancelDelete(id: string) {
    setConfirming(undefined);
    requestAnimationFrame(() => panelRef.current
      ?.querySelector<HTMLButtonElement>(`[data-delete="${id}"]`)?.focus({ preventScroll: true }));
  }

  if (!viewport) return null;
  return createPortal(
    <div ref={panelRef} className={`${styles.panel} ${mobile ? styles.sheet : styles.floating}`}
      role="dialog" aria-labelledby={titleId} tabIndex={-1} data-reading-annotation-panel=""
      data-mode={mode} data-mobile={mobile || undefined} data-keyboard={keyboard || undefined}
      style={mobile ? { height, bottom: viewport.layoutHeight - viewport.visibleTop - visibleHeight } : { left, top, width, height }}>
      {mobile && (
        <button type="button" className={styles.handle} aria-expanded={expanded} disabled={keyboard}
          {...uiLabel(expanded ? "缩小批注面板" : "展开批注面板", expanded ? "Shrink annotation panel" : "Expand annotation panel")}
          onPointerDown={(event) => startDrag(event, "sheet")} {...dragEvents}
          onClick={(event) => {
            if (!ignoreClick.current || !event.detail) toggleHeight(expanded);
            ignoreClick.current = false;
          }}><span /></button>
      )}
      <header className={styles.header} onPointerDown={mobile ? undefined : (event) => startDrag(event, "move")} {...dragEvents}>
        <h2 className={styles.title} id={titleId}><UiText zh={heading[0]} en={heading[1]} /></h2>
        {!isEdit && (
          <>
            <button type="button" className={`${styles.close} ${styles.collapse}`}
              disabled={!matches.length}
              {...uiLabel(allOpen ? "全部收起" : "全部展开", allOpen ? "Collapse all" : "Expand all")}
              onClick={() => {
                setConfirming(undefined);
                onSetOpenIds(allOpen ? openIds.filter(id => !matchedIds.has(id))
                  : [...new Set([...openIds, ...matchedIds])]);
              }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={allOpen ? "m7 5 5 5 5-5M7 19l5-5 5 5" : "m7 9 5-5 5 5M7 15l5 5 5-5"} />
              </svg>
            </button>
            <div className={styles.searchBox} onPointerDown={event => event.stopPropagation()}>
              <input className={styles.search} type="search" value={query}
                {...uiLabel("搜索标题、原文或批注", "Search titles, quotes or annotations")}
                {...uiPlaceholder("搜索批注", "Search notes")}
                onChange={event => {
                  setQuery(event.target.value);
                  setConfirming(undefined);
                  if (activeId) onSetOpenIds([...openIds]);
                  if (bodyRef.current) bodyRef.current.scrollTop = 0;
                }} />
              {query && (
                <button
                  type="button"
                  className={styles.searchClear}
                  {...uiLabel("清空搜索", "Clear search")}
                  onClick={(event) => {
                    setQuery("");
                    setConfirming(undefined);
                    if (bodyRef.current) bodyRef.current.scrollTop = 0;
                    event.currentTarget.parentElement?.querySelector("input")?.focus();
                  }}
                >
                  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              )}
            </div>
          </>
        )}
        {mobile && !keyboard && <button type="button" className={`${styles.close} ${styles.expand}`}
          aria-expanded={maximized} onClick={() => toggleHeight(maximized)}
          {...uiLabel(maximized ? "恢复半屏" : "展开至全屏", maximized ? "Restore half height" : "Expand to full height")}>
          <Chevron />
        </button>}
        <button type="button" className={styles.close} onClick={() => dismiss(onClose, onPrepareClose)} {...uiLabel("关闭批注面板", "Close annotations")}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <div ref={bodyRef} className={styles.body} data-reading-annotation-body="" data-aligned={activeId || undefined}>
        {noticeCopy && (
          <div className={styles.notice} data-tone={notice}
            role={notice === "error" || notice === "conflict" ? "alert" : "status"}>
            <span className={styles.noticeText}><UiText zh={noticeCopy[0]} en={noticeCopy[1]} /></span>
            {onRetry && (notice === "conflict" || notice === "error") && (
              <button type="button" className={styles.noticeRetry} onClick={onRetry}><UiText zh="重试" en="Retry" /></button>
            )}
          </div>
        )}
        {!isEdit && (matches.length ? (
          <ul className={styles.list} onKeyDown={listKeys}>
            {matches.map((item) => {
              const open = openIds.includes(item.id);
              const [zhView, enView] = viewText[item.view];
              const date = item.createdAt > 0 ? new Date(item.createdAt) : undefined;
              const itemDetailsId = `${detailsId}-${item.id}`;
              return (
                <li key={item.id}>
                  <button type="button" className={styles.item} ref={item.id === activeId ? activeRef : undefined}
                    aria-expanded={open} aria-controls={itemDetailsId}
                    onClick={() => { if (confirming !== item.id) setConfirming(undefined); onSelect(item.id); }}>
                    <span className={styles.excerpt} data-annotation-title=""><AnnotationTitle item={item} highlightQuery={activeHighlight} /></span>
                    <span className={styles.meta}>
                      {date && <time dateTime={date.toISOString()}><UiText zh={dateZh.format(date)} en={dateEn.format(date)} /></time>}
                      {showView && <UiText zh={zhView} en={enView} />}
                      {item.status && <span data-tone={item.status}><UiText zh={statusText[item.status][0]} en={statusText[item.status][1]} /></span>}
                      {!item.located && <UiText zh="未定位" en="Source not found" />}
                    </span>
                    <Chevron />
                  </button>
                  <div id={itemDetailsId} className={styles.detailsReveal} data-open={open || undefined}
                    inert={!open || undefined} aria-hidden={!open || undefined}>
                    {(open || revealedIds.has(item.id)) && <div className={styles.details}>
                      <SourceQuote parts={item.original} excerpt={item.excerpt} highlightQuery={open ? activeHighlight : ""} />
                      <div className={styles.markdownBody}><AnnotationMarkdown markdown={item.markdown} highlightQuery={open ? activeHighlight : ""} /></div>
                      {confirming === item.id ? (
                        <div className={styles.confirm} role="group">
                          <p><UiText zh="删除这条批注？删除后无法恢复。" en="Delete this annotation? It can’t be restored." /></p>
                          <div className={styles.confirmActions}>
                            <button type="button" className={styles.button} onClick={() => cancelDelete(item.id)}>
                              <UiText zh="取消" en="Cancel" />
                            </button>
                            <button ref={confirmRef} type="button" className={`${styles.button} ${styles.dangerSolid}`}
                              onClick={() => { setConfirming(undefined); onDelete(item.id); }}>
                              <UiText zh="确认删除" en="Delete" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className={styles.noteActions}>
                          <button type="button" data-delete={item.id} className={`${styles.button} ${styles.danger}`}
                            disabled={item.status === "pending"} onClick={() => setConfirming(item.id)}><UiText zh="删除" en="Delete" /></button>
                          <button type="button" className={styles.button} disabled={item.status === "pending"}
                            onClick={() => { setPreviewing(false); onEdit(item.id); }}><UiText zh="编辑" en="Edit" /></button>
                          <button type="button" className={`${styles.button} ${styles.primary}`} disabled={!item.located}
                            onClick={() => mobile ? dismiss(() => onGoTo(item.id, true)) : onGoTo(item.id, false)}><UiText zh="前往" en="Go to source" /></button>
                        </div>
                      )}
                    </div>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : term ? (
          <p role="status" className={styles.empty}><UiText zh="没有匹配的批注" en="No matching annotations" /></p>
        ) : !noticeCopy && (
          <p className={styles.empty}><UiText zh="还没有批注。选中正文即可添加。" en="No annotations yet. Select text in the article to add one." /></p>
        ))}
        {!isEdit && <div ref={spacerRef} className={styles.tailSpacer} aria-hidden="true" />}
        {isEdit && (
          <>
            <details className={styles.excerptBlock} open={!mobile}>
              <summary className={styles.quoteLabel}><UiText zh="原文" en="Source text" /></summary>
              <SourceQuote parts={original} excerpt={draft?.excerpt} />
            </details>
            <input id={inputTitleId} className={styles.titleInput} type="text" value={draft?.title ?? ""}
              maxLength={annotationTitleLimit} onFocus={recordUnoccludedHeight} onChange={(event) => onTitleChange(event.target.value)}
              {...uiLabel("批注标题（选填）", "Annotation title (optional)")}
              {...uiPlaceholder("批注标题（选填）", "Annotation title (optional)")} />
            <div className={styles.editorWorkspace}>
              <div className={styles.editorRail}>
                <div className={styles.segmented} role="group" {...uiLabel("编辑或预览批注", "Edit or preview annotation")}>
                  <button type="button" data-flat-control="" aria-pressed={!previewing} {...uiLabel("编辑", "Edit")} onClick={() => setPreviewing(false)}>
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                    <span className={styles.railTip} aria-hidden="true"><UiText zh="编辑" en="Edit" /></span>
                  </button>
                  <button type="button" data-flat-control="" aria-pressed={previewing} {...uiLabel("预览", "Preview")} onClick={() => setPreviewing(true)}>
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    <span className={styles.railTip} aria-hidden="true"><UiText zh="预览" en="Preview" /></span>
                  </button>
                </div>
                <button type="button" className={styles.autosave} role="switch" aria-checked={autosave} {...uiLabel("实时保存", "Autosave")}
                  onClick={() => onAutosave(!autosave)}>
                  <span aria-hidden="true" className={styles.track} />
                  <span className={styles.railTip} aria-hidden="true"><UiText zh="实时保存" en="Autosave" /></span>
                </button>
              </div>
              <div className={styles.editor}>
                {previewing && (markdown.trim() ? (
                  <div className={`${styles.markdownBody} ${styles.previewBody}`}><AnnotationMarkdown markdown={markdown} /></div>
                ) : (
                  <p className={styles.empty}><UiText zh="还没有内容可预览。" en="Nothing to preview yet." /></p>
                ))}
                <div className={styles.field} hidden={previewing}>
                  <span className={styles.srOnly} id={markdownId}>
                    <UiText zh="批注内容（支持 Markdown、表格与公式）" en="Annotation (Markdown, tables and math)" />
                  </span>
                  <AnnotationEditor value={markdown} label={markdownId} counter={counterId} invalid={overLimit}
                    hidden={previewing} autoFocus={!mobile} onFocus={recordUnoccludedHeight} onChange={onChange}
                    onSave={() => { if (canSave) { onSave(); setPreviewing(false); } }} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      {isEdit && (
        <footer className={styles.actions}>
          <button type="button" className={styles.button} onClick={onCancel}>
            {autosave ? <UiText zh="返回" en="Back" /> : <UiText zh="取消" en="Cancel" />}
          </button>
          <div className={overLimit ? styles.counterOver : styles.counter} id={counterId} aria-live={overLimit ? "polite" : undefined}>
            <UiText zh={`${bytes} / ${annotationMarkdownLimit} 字节`} en={`${bytes} / ${annotationMarkdownLimit} bytes`} />
            {autosave && saving && <span role="status"><UiText zh=" · 保存中…" en=" · Saving…" /></span>}
          </div>
          <button type="button" className={`${styles.button} ${styles.primary}`} onClick={() => {
            if (canSave) { onSave(); setPreviewing(false); }
          }} disabled={!canSave}><UiText zh="保存" en="Save" /></button>
        </footer>
      )}
      {!mobile && RESIZE_HANDLES.map(({ dir, axis, zh, en }) => {
        const isPrimaryKeyHandle = dir === "sw";
        return (
          <div
            key={dir}
            role={isPrimaryKeyHandle ? "separator" : undefined}
            aria-hidden={isPrimaryKeyHandle ? undefined : true}
            tabIndex={isPrimaryKeyHandle ? 0 : undefined}
            className={`${styles.resizeHandle} ${styles[`resize_${dir}`]}`}
            data-annotation-resize={axis}
            data-resize-dir={dir}
            {...(isPrimaryKeyHandle ? uiLabel("调整批注面板大小", "Resize annotation panel") : uiLabel(zh, en))}
            onPointerDown={(event) => startDrag(event, "resize", dir)}
            {...dragEvents}
            onKeyDown={isPrimaryKeyHandle ? (event) => {
              const change = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
              if (!change) return;
              event.preventDefault();
              resize(width + change[0], height + change[1], left + width);
            } : undefined}
          />
        );
      })}
    </div>,
    document.body,
  );
}
