"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { FOLD_OPEN_EVENT, openAncestorFolds } from "@/lib/campus-folds";
import { smartScroll } from "@/lib/reading-scroll";
import { UiText } from "./ui-text";

export const BULK_FOLD_DONE_EVENT = "lovismind:bulk-fold-done";

interface FoldEntry {
  getOpen: () => boolean;
  setOpen: (next: boolean) => void;
}

interface FoldRegistry {
  register: (id: string, entry: FoldEntry) => () => void;
  notify: (id: string, open: boolean) => void;
}

const RegistryContext = createContext<FoldRegistry | null>(null);

interface CampusFoldContextValue {
  count: number;
  allOpen: boolean;
  toggleAll: () => void;
}

const CampusFoldContext = createContext<CampusFoldContextValue | null>(null);

function resolveFoldAnchor(
  block: HTMLElement,
  anchorLine: number,
  fallbackRef: { current: { element: HTMLElement; top: number } | null },
): { element: HTMLElement; top: number } | null {
  if (block.matches(".fold-proof")) {
    const btn = block.querySelector<HTMLElement>(":scope > .fold-proof-btn");
    if (!btn) return null;
    const btnRect = btn.getBoundingClientRect();
    if (!btnRect.height) return null;
    // Never anchor to a fold whose header has scrolled above the viewport:
    // collapsing it would yank visible content up by the entire answer height.
    if (btnRect.bottom >= anchorLine) return { element: btn, top: btnRect.top };
    fallbackRef.current = { element: btn, top: Math.max(anchorLine, btnRect.top) };
    return null;
  }
  const rect = block.getBoundingClientRect();
  if (!rect.height || rect.bottom < anchorLine) return null;
  if (block.matches(".math-item-card") && rect.top < anchorLine - 40) {
    for (const child of block.children) {
      if (!(child instanceof HTMLElement) ||
          !child.matches("h3,h4,p,ul,ol,blockquote,.table-wrap,.code-block,.katex-display,.fold-proof")) continue;
      const resolved = resolveFoldAnchor(child, anchorLine, fallbackRef);
      if (resolved) return resolved;
    }
    return null;
  }
  if (block.matches(".ielts-card-list") && rect.top < anchorLine - 40) {
    for (const child of block.children) {
      if (!(child instanceof HTMLElement)) continue;
      const resolved = resolveFoldAnchor(child, anchorLine, fallbackRef);
      if (resolved) return resolved;
    }
    return null;
  }
  return { element: block, top: rect.top };
}

function findViewportReadingAnchor(): { element: HTMLElement; top: number } | null {
  if (typeof window === "undefined") return null;
  const article = Array.from(document.querySelectorAll<HTMLElement>(".reading-main .prose"))
    .find(node => node.getClientRects().length);
  if (!article) return null;
  const headerBottom = Math.max(
    document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0,
    window.matchMedia?.("(max-width: 767px)").matches ? document.querySelector(".reader-mobile-bar")?.getBoundingClientRect().bottom ?? 0 : 0,
  );
  const anchorLine = Math.max(0, headerBottom) + 16;

  // Probe top-level boxes only. Reading nested bounds in preceding cards
  // would force the browser to lay out skipped offscreen subtrees.
  const blocks = article.children;
  let low = 0;
  let high = blocks.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    const rect = blocks[mid].getBoundingClientRect();
    if (!rect.height) break; // hidden child: scan the remaining interval in order
    if (rect.bottom < anchorLine) low = mid + 1;
    else high = mid;
  }
  const fallbackRef: { current: { element: HTMLElement; top: number } | null } = { current: null };
  for (let i = low; i < blocks.length; i++) {
    const block = blocks[i];
    if (!(block instanceof HTMLElement) ||
        !block.matches("h2,h3,h4,p,ul,ol,blockquote,.katex-display,.table-wrap,.code-block,.math-item-card,.fold-proof,.ielts-card-list")) continue;
    const resolved = resolveFoldAnchor(block, anchorLine, fallbackRef);
    if (resolved) return resolved;
  }
  return fallbackRef.current;
}

function warmAnswer(box: Element) {
  for (const img of box.querySelectorAll<HTMLImageElement>('.zoomable img[loading="lazy"]')) {
    img.loading = "eager";
    void img.decode?.().catch(() => {});
  }
}

export function CampusFoldProvider({ children }: { children: ReactNode }) {
  const entriesRef = useRef<Map<string, FoldEntry>>(new Map());
  const [summary, setSummary] = useState({ count: 0, allOpen: false });
  const bulkClearFrame = useRef(0);

  // Track open fold IDs in a Set so duplicate registrations or notifications
  // stay O(1) and idempotent with zero counter drift.
  const openIdsRef = useRef<Set<string>>(new Set());
  const publish = useCallback(() => {
    const count = entriesRef.current.size;
    const allOpen = count > 0 && openIdsRef.current.size === count;
    setSummary(prev => prev.count === count && prev.allOpen === allOpen ? prev : { count, allOpen });
  }, []);

  // Each registration, removal and individual toggle is constant work. Only
  // a bulk action visits the whole registry, and it publishes exactly once.
  const registry = useMemo<FoldRegistry>(() => ({
    register(id, entry) {
      entriesRef.current.set(id, entry);
      if (entry.getOpen()) openIdsRef.current.add(id);
      else openIdsRef.current.delete(id);
      publish();
      return () => {
        if (!entriesRef.current.delete(id)) return;
        openIdsRef.current.delete(id);
        publish();
      };
    },
    notify(id, open) {
      if (!entriesRef.current.has(id)) return;
      if (open) openIdsRef.current.add(id);
      else openIdsRef.current.delete(id);
      publish();
    },
  }), [publish]);

  // Native lazy loading cannot see through a closed grid clip. Warm only
  // nearby answers, retaining the browser's responsive image selection.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        warmAnswer(target);
        observer.unobserve(target);
      }
    }, { rootMargin: "700px 0px" });
    const boxes = new Set<Element>();
    for (const img of document.querySelectorAll(".reading-main .fold-proof .zoomable img")) {
      const box = img.closest(".fold-proof");
      if (box) boxes.add(box);
    }
    for (const box of boxes) observer.observe(box);
    return () => observer.disconnect();
  }, [summary.count]);

  // Single shared listener for hash jumps and selection inside closed folds (avoids O(N)
  // document `selectionchange` listeners when a chapter has dozens of foldable blocks).
  useEffect(() => {
    const checkHash = () => {
      const rawHash = window.location.hash;
      if (!rawHash || rawHash.length <= 1) return;
      let id: string;
      try {
        id = decodeURIComponent(rawHash.slice(1));
      } catch {
        id = rawHash.slice(1);
      }
      if (!id) return;
      const target = document.getElementById(id);
      if (target?.closest('.fold-proof[data-open="false"]')) {
        openAncestorFolds(target);
      }
    };

    let findFrame = 0;
    const checkSelection = () => {
      const selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;
      const anchor = selection.anchorNode;
      const focus = selection.focusNode;
      const anchorEl = anchor instanceof Element ? anchor : anchor?.parentElement;
      const focusEl = focus instanceof Element ? focus : focus?.parentElement;
      const closed = anchorEl?.closest('.fold-proof[data-open="false"]');
      if (closed && anchorEl) {
        openAncestorFolds(anchorEl);
        // Find can select text in a zero-height clip without scrolling the
        // viewport. Only follow a match wholly inside the newly opened body.
        // Leave cross-block selections and already visible hits undisturbed.
        if (!selection.isCollapsed && focusEl && closed.contains(focusEl) && anchorEl.closest(".fold-proof-body")) {
          const range = selection.getRangeAt(0);
          window.cancelAnimationFrame(findFrame);
          findFrame = window.requestAnimationFrame(() => {
            findFrame = 0;
            const current = () => closed.isConnected && closed.getAttribute("data-open") === "true" &&
              selection.rangeCount && selection.getRangeAt(0) === range;
            if (!current()) return;
            const rect = range.getBoundingClientRect();
            if (rect.bottom > 120 && rect.top < window.innerHeight) return;
            smartScroll(() => {
              if (!current()) return null;
              const top = window.scrollY + range.getBoundingClientRect().top - window.innerHeight * .4;
              return Math.min(top, document.documentElement.scrollHeight - window.innerHeight);
            });
          });
        }
      }
      if (focusEl && focusEl !== anchorEl && focusEl.closest('.fold-proof[data-open="false"]')) {
        openAncestorFolds(focusEl);
      }
    };

    window.addEventListener("hashchange", checkHash);
    document.addEventListener("selectionchange", checkSelection);
    checkHash();
    checkSelection();

    return () => {
      window.removeEventListener("hashchange", checkHash);
      document.removeEventListener("selectionchange", checkSelection);
      if (findFrame) window.cancelAnimationFrame(findFrame);
      if (bulkClearFrame.current) window.cancelAnimationFrame?.(bulkClearFrame.current);
      delete document.documentElement.dataset.bulkFolding;
    };
  }, []);

  const toggleAll = useCallback(() => {
    const entries = entriesRef.current;
    if (!entries.size) return;
    const target = openIdsRef.current.size !== entries.size;
    const anchor = window.scrollY > 24 ? findViewportReadingAnchor() : null;

    if (bulkClearFrame.current) window.cancelAnimationFrame?.(bulkClearFrame.current);
    document.documentElement.dataset.bulkFolding = "1";

    flushSync(() => {
      openIdsRef.current.clear();
      for (const [id, entry] of entries.entries()) {
        entry.setOpen(target);
        if (target) openIdsRef.current.add(id);
      }
      publish();
    });

    const alignAnchor = () => {
      if (!anchor || !anchor.element.isConnected) return;
      const afterTop = anchor.element.getBoundingClientRect().top;
      const delta = afterTop - anchor.top;
      if (Math.abs(delta) > 1) {
        window.scrollTo({
          top: Math.max(0, window.scrollY + delta),
          behavior: "instant",
        });
      }
    };

    alignAnchor();

    const finishBulk = () => {
      bulkClearFrame.current = 0;
      alignAnchor();
      delete document.documentElement.dataset.bulkFolding;
      window.dispatchEvent(new CustomEvent(BULK_FOLD_DONE_EVENT));
    };

    if (typeof window.requestAnimationFrame === "function") {
      bulkClearFrame.current = window.requestAnimationFrame(() => {
        alignAnchor();
        bulkClearFrame.current = window.requestAnimationFrame(finishBulk);
      });
    } else {
      finishBulk();
    }
  }, [publish]);

  const value = useMemo<CampusFoldContextValue>(
    () => ({
      count: summary.count,
      allOpen: summary.allOpen,
      toggleAll,
    }),
    [summary.count, summary.allOpen, toggleAll],
  );

  return <RegistryContext.Provider value={registry}>
    <CampusFoldContext.Provider value={value}>{children}</CampusFoldContext.Provider>
  </RegistryContext.Provider>;
}

export function useCampusFolds() {
  return useContext(CampusFoldContext);
}

const INTERACTIVE_DESCENDANTS =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';
const PREV_TABINDEX_ATTR = "data-fold-prev-tabindex";

function setDescendantsTabbable(container: HTMLElement, tabbable: boolean) {
  if (!tabbable) {
    for (const el of container.querySelectorAll<HTMLElement>(INTERACTIVE_DESCENDANTS)) {
      if (!el.hasAttribute(PREV_TABINDEX_ATTR)) {
        el.setAttribute(PREV_TABINDEX_ATTR, el.getAttribute("tabindex") ?? "none");
      }
      el.setAttribute("tabindex", "-1");
    }
    return;
  }
  for (const el of container.querySelectorAll<HTMLElement>(`[${PREV_TABINDEX_ATTR}]`)) {
    const prev = el.getAttribute(PREV_TABINDEX_ATTR);
    el.removeAttribute(PREV_TABINDEX_ATTR);
    if (prev === null || prev === "none") el.removeAttribute("tabindex");
    else el.setAttribute("tabindex", prev);
  }
}

export interface FoldProofProps {
  label: string;
  labelEn?: string;
  kind?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function FoldProof({
  label,
  labelEn,
  kind = "proof",
  defaultOpen = false,
  children,
}: FoldProofProps) {
  const reactId = useId();
  const bodyId = `fold-body-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [open, setOpenState] = useState(defaultOpen);
  const openRef = useRef(open);
  openRef.current = open;

  const boxRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const clipScrolledRef = useRef(false);
  const animTimerRef = useRef(0);
  const { register, notify } = useContext(RegistryContext) ?? {};

  const animateManualToggle = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    box.dataset.foldAnimate = "1";
    window.clearTimeout(animTimerRef.current);
    animTimerRef.current = window.setTimeout(() => {
      animTimerRef.current = 0;
      if (boxRef.current) delete boxRef.current.dataset.foldAnimate;
    }, 320);
  }, []);

  useEffect(() => () => {
    window.clearTimeout(animTimerRef.current);
  }, []);

  const updateOpen = useCallback(
    (next: boolean, manual = false) => {
      if (openRef.current === next) return;
      if (manual) animateManualToggle();
      else if (boxRef.current) delete boxRef.current.dataset.foldAnimate;
      openRef.current = next;
      setOpenState(next);
      notify?.(reactId, next);
    },
    [animateManualToggle, notify, reactId],
  );

  // Register with ReadingLayout so the right-rail Expand All / Collapse All stays in sync.
  useEffect(() => {
    if (!register) return;
    return register(reactId, {
      getOpen: () => openRef.current,
      setOpen: (next) => {
        if (boxRef.current) delete boxRef.current.dataset.foldAnimate;
        openRef.current = next;
        setOpenState(next);
      },
    });
  }, [register, reactId]);

  // Keep closed body descendants out of the Tab sequence without using `inert` or `[hidden]`,
  // preserving native Ctrl+F find-in-page and highlight/annotation text-node indexing.
  useEffect(() => {
    const clip = clipRef.current;
    if (!clip) return;
    setDescendantsTabbable(clip, open);
    // Avoid forcing synchronous scroll-offset reads on offscreen bulk-opened folds,
    // while still resetting any clip that was previously scrolled while closed.
    if (open && (clipScrolledRef.current || !document.documentElement.hasAttribute("data-bulk-folding"))) {
      clipScrolledRef.current = false;
      if (clip.scrollTop !== 0) clip.scrollTop = 0;
      if (clip.scrollLeft !== 0) clip.scrollLeft = 0;
    }
  }, [open]);

  // Sync external `data-open` DOM mutations (e.g., annotation back-jump) and `beforematch`.
  // Shared `hashchange` and `selectionchange` handling lives in CampusFoldProvider.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const syncFromAttribute = () => {
      const attr = box.getAttribute("data-open");
      if (attr === "true" && !openRef.current) updateOpen(true);
      else if (attr === "false" && openRef.current) updateOpen(false);
    };

    const observer = new MutationObserver(syncFromAttribute);
    observer.observe(box, { attributes: true, attributeFilter: ["data-open"] });

    const onCustomOpen = () => updateOpen(true);
    const onBeforeMatch = () => updateOpen(true);

    box.addEventListener(FOLD_OPEN_EVENT, onCustomOpen);
    box.addEventListener("beforematch", onBeforeMatch);

    return () => {
      observer.disconnect();
      box.removeEventListener(FOLD_OPEN_EVENT, onCustomOpen);
      box.removeEventListener("beforematch", onBeforeMatch);
    };
  }, [updateOpen]);

  // Native Ctrl+F in Chromium/Firefox/WebKit scrolls `overflow: hidden` clips to reveal a match.
  const handleClipScroll = useCallback(() => {
    const clip = clipRef.current;
    if (!clip || openRef.current) return;
    if (clip.scrollTop !== 0 || clip.scrollLeft !== 0) {
      clipScrolledRef.current = true;
      clip.scrollTop = 0;
      clip.scrollLeft = 0;
      updateOpen(true);
    }
  }, [updateOpen]);

  const handleBodyFocus = useCallback(() => {
    if (!openRef.current) updateOpen(true);
  }, [updateOpen]);

  return (
    <div
      ref={boxRef}
      className="fold-proof"
      data-open={open ? "true" : "false"}
      data-fold-kind={kind}
    >
      <button
        type="button"
        className="fold-proof-btn"
        aria-expanded={open}
        aria-controls={bodyId}
        onPointerDown={() => { if (boxRef.current) warmAnswer(boxRef.current); }}
        onFocus={() => { if (boxRef.current) warmAnswer(boxRef.current); }}
        onClick={() => updateOpen(!openRef.current, true)}
      >
        <span className="fold-proof-left">
          <span className="fold-chev" aria-hidden="true">▸</span>
          <span className="fold-proof-label">
            {labelEn ? <UiText zh={label} en={labelEn} /> : label}
          </span>
        </span>
      </button>
      <div
        className="fold-proof-body"
        id={bodyId}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === "grid-template-rows" && boxRef.current) {
            window.clearTimeout(animTimerRef.current);
            animTimerRef.current = 0;
            delete boxRef.current.dataset.foldAnimate;
          }
        }}
      >
        <div
          ref={clipRef}
          className="fold-proof-clip"
          onScroll={handleClipScroll}
          onFocus={handleBodyFocus}
        >
          <div className="fold-proof-inner">{children}</div>
        </div>
      </div>
    </div>
  );
}
