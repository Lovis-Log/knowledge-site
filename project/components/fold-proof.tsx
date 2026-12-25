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
import { FOLD_OPEN_EVENT } from "@/lib/campus-folds";
import { UiText } from "./ui-text";

interface FoldEntry {
  getOpen: () => boolean;
  setOpen: (next: boolean) => void;
}

interface CampusFoldContextValue {
  register: (id: string, entry: FoldEntry) => () => void;
  notify: () => void;
  count: number;
  allOpen: boolean;
  toggleAll: () => void;
}

const CampusFoldContext = createContext<CampusFoldContextValue | null>(null);

export function CampusFoldProvider({ children }: { children: ReactNode }) {
  const entriesRef = useRef<Map<string, FoldEntry>>(new Map());
  const [summary, setSummary] = useState({ count: 0, allOpen: false });

  const recompute = useCallback(() => {
    const entries = entriesRef.current;
    const count = entries.size;
    let openCount = 0;
    for (const entry of entries.values()) {
      if (entry.getOpen()) openCount += 1;
    }
    const allOpen = count > 0 && openCount === count;
    setSummary((prev) =>
      prev.count === count && prev.allOpen === allOpen ? prev : { count, allOpen },
    );
  }, []);

  const register = useCallback(
    (id: string, entry: FoldEntry) => {
      entriesRef.current.set(id, entry);
      recompute();
      return () => {
        entriesRef.current.delete(id);
        recompute();
      };
    },
    [recompute],
  );

  const toggleAll = useCallback(() => {
    const entries = entriesRef.current;
    if (!entries.size) return;
    let everyOpen = true;
    for (const entry of entries.values()) {
      if (!entry.getOpen()) {
        everyOpen = false;
        break;
      }
    }
    const target = !everyOpen;
    for (const entry of entries.values()) {
      entry.setOpen(target);
    }
    recompute();
  }, [recompute]);

  const value = useMemo<CampusFoldContextValue>(
    () => ({
      register,
      notify: recompute,
      count: summary.count,
      allOpen: summary.allOpen,
      toggleAll,
    }),
    [register, recompute, summary.count, summary.allOpen, toggleAll],
  );

  return <CampusFoldContext.Provider value={value}>{children}</CampusFoldContext.Provider>;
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

function hashTargetsElement(container: HTMLElement): boolean {
  if (typeof window === "undefined") return false;
  const rawHash = window.location.hash;
  if (!rawHash || rawHash.length <= 1) return false;
  let id: string;
  try {
    id = decodeURIComponent(rawHash.slice(1));
  } catch {
    id = rawHash.slice(1);
  }
  if (!id) return false;
  const target = document.getElementById(id);
  return Boolean(target && container.contains(target));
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
  const { register, notify } = useCampusFolds() ?? {};

  const updateOpen = useCallback(
    (next: boolean) => {
      if (openRef.current === next) return;
      openRef.current = next;
      setOpenState(next);
      notify?.();
    },
    [notify],
  );

  // Register with ReadingLayout so the right-rail Expand All / Collapse All stays in sync.
  useEffect(() => {
    if (!register) return;
    return register(reactId, {
      getOpen: () => openRef.current,
      setOpen: (next) => {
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
    if (open) {
      if (clip.scrollTop !== 0) clip.scrollTop = 0;
      if (clip.scrollLeft !== 0) clip.scrollLeft = 0;
    }
  }, [open]);

  // Sync external `data-open` DOM mutations (e.g., annotation back-jump) and `beforematch` / hash jumps.
  useEffect(() => {
    const box = boxRef.current;
    const clip = clipRef.current;
    if (!box || !clip) return;

    const syncFromAttribute = () => {
      const attr = box.getAttribute("data-open");
      if (attr === "true" && !openRef.current) updateOpen(true);
      else if (attr === "false" && openRef.current) updateOpen(false);
    };

    const observer = new MutationObserver(syncFromAttribute);
    observer.observe(box, { attributes: true, attributeFilter: ["data-open"] });

    const onCustomOpen = () => updateOpen(true);
    const onBeforeMatch = () => updateOpen(true);
    const onHashCheck = () => {
      if (!openRef.current && hashTargetsElement(clip)) updateOpen(true);
    };
    const onSelectionChange = () => {
      if (openRef.current) return;
      const selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;
      const anchor = selection.anchorNode;
      const focus = selection.focusNode;
      if ((anchor && clip.contains(anchor)) || (focus && clip.contains(focus))) {
        updateOpen(true);
      }
    };

    box.addEventListener(FOLD_OPEN_EVENT, onCustomOpen);
    box.addEventListener("beforematch", onBeforeMatch);
    window.addEventListener("hashchange", onHashCheck);
    document.addEventListener("selectionchange", onSelectionChange);
    onHashCheck();
    // A find operation can finish between hydration and passive effects.
    onSelectionChange();

    return () => {
      observer.disconnect();
      box.removeEventListener(FOLD_OPEN_EVENT, onCustomOpen);
      box.removeEventListener("beforematch", onBeforeMatch);
      window.removeEventListener("hashchange", onHashCheck);
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [updateOpen]);

  // Native Ctrl+F in Chromium/Firefox/WebKit scrolls `overflow: hidden` clips to reveal a match.
  const handleClipScroll = useCallback(() => {
    const clip = clipRef.current;
    if (!clip || openRef.current) return;
    if (clip.scrollTop !== 0 || clip.scrollLeft !== 0) {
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
        onClick={() => updateOpen(!openRef.current)}
      >
        <span className="fold-proof-left">
          <span className="fold-chev" aria-hidden="true">▸</span>
          <span className="fold-proof-label">
            {labelEn ? <UiText zh={label} en={labelEn} /> : label}
          </span>
        </span>
      </button>
      <div className="fold-proof-body" id={bodyId}>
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
