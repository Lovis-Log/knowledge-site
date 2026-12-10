"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { queueReadingWrite } from "@/lib/reading-state-client";
import { nextObservedAt } from "@/lib/reading-queue-policy";
import type { ReadingProgressEntry } from "@/lib/reading-state-types";
import { uiLabel } from "@/lib/ui-language";
import { UiText } from "./ui-text";

function scrollMax(article: Element) {
  const end = article.getBoundingClientRect().bottom + window.scrollY;
  return Math.max(0, end - window.innerHeight);
}

function currentPercent(max: number) {
  if (max === 0) return 100;
  return Math.min(100, Math.max(0, window.scrollY / max * 100));
}

type SyncProgress = (account: string | undefined, saved: ReadingProgressEntry | undefined) => void;

export function ReadingProgress({ book, chapter, account, entry, resumeSlot, topSlot, mobileTopSlot }: {
  book: string;
  chapter: string;
  account?: string;
  entry?: ReadingProgressEntry;
  resumeSlot: RefObject<HTMLDivElement | null>;
  topSlot: RefObject<HTMLDivElement | null>;
  mobileTopSlot: RefObject<HTMLDivElement | null>;
}) {
  const [percent, setPercent] = useState(0);
  const [canResume, setCanResume] = useState(false);
  const [slots, setSlots] = useState<(HTMLDivElement | null)[]>([]);
  const syncProgress = useRef<SyncProgress | null>(null);
  const navigateProgress = useRef<((action: "resume" | "top") => void) | null>(null);

  useLayoutEffect(() => setSlots([resumeSlot.current, topSlot.current, mobileTopSlot.current]),
    [resumeSlot, topSlot, mobileTopSlot]);

  useEffect(() => {
    const article = document.querySelector(".reading-main");
    if (!article) return;
    const pathname = window.location.pathname;
    let owner: string | undefined;
    let canOpen = false;
    let opened = false;
    let resumePoint: number | undefined;
    let restorePercent: number | undefined;
    let restoreTarget: number | undefined;
    let lastScrollY = window.scrollY;
    let furthest = 0;
    let observedAt = 0;
    let dirty: ReadingProgressEntry | undefined;
    let saveTimer = 0;

    const isCurrentArticle = () => article.isConnected && window.location.pathname === pathname;
    const flush = () => {
      window.clearTimeout(saveTimer);
      saveTimer = 0;
      if (!owner || !dirty) return;
      queueReadingWrite(owner, dirty);
      dirty = undefined;
    };

    const updateLayout = () => {
      if (!isCurrentArticle()) return;
      const max = scrollMax(article);
      if (restorePercent !== undefined && document.visibilityState === "visible") {
        const target = max * restorePercent / 100;
        if (restoreTarget === undefined || Math.abs(restoreTarget - target) > 1) {
          restoreTarget = target;
          // Use the same CSS scroll behavior as outline links, including reduced motion.
          if (Math.abs(window.scrollY - target) > 1) window.scrollTo({ top: target });
        }
      }
      setPercent(currentPercent(max));
    };

    navigateProgress.current = (action) => {
      const target = action === "top" ? 0 : resumePoint;
      if (target === undefined || !isCurrentArticle()) return;
      if (window.location.hash) history.replaceState(history.state, "", window.location.pathname + window.location.search);
      restoreTarget = undefined;
      restorePercent = target;
      updateLayout();
    };

    function open() {
      if (!owner || !canOpen || opened || document.visibilityState !== "visible") return;
      opened = true;
      queueReadingWrite(owner, { book, chapter, openedAt: Date.now() });
    }

    function stopRestoring() {
      restorePercent = undefined;
      restoreTarget = undefined;
    }

    function interruptRestore() {
      if (restoreTarget !== undefined && Math.abs(window.scrollY - restoreTarget) > 1) {
        lastScrollY = window.scrollY;
        window.scrollTo({ top: lastScrollY, behavior: "instant" });
      }
      stopRestoring();
    }

    const onScroll = () => {
      if (!isCurrentArticle() || document.visibilityState !== "visible") return;
      const y = window.scrollY;
      const position = currentPercent(scrollMax(article));
      setPercent(position);
      if (y === lastScrollY) return;
      lastScrollY = y;
      // Layout growth and scroll anchoring must not replace the saved resume point.
      if (restorePercent !== undefined) return;
      stopRestoring();
      furthest = Math.max(furthest, position);
      observedAt = nextObservedAt(observedAt);
      dirty = { book, chapter, resume: position, furthest, observedAt, lastReadAt: Date.now() };
      if (!saveTimer) saveTimer = window.setTimeout(flush, 3500);
    };

    const onKey = (event: KeyboardEvent) => {
      if (/^(Arrow|Page|Home$|End$| $)/.test(event.key)) interruptRestore();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        open();
        updateLayout();
      } else flush();
    };

    syncProgress.current = (nextOwner, entry) => {
      canOpen = Boolean(nextOwner);
      if (nextOwner && owner && owner !== nextOwner) {
        // A pending position belongs to the account that observed it.
        flush();
        opened = false;
        furthest = 0;
        observedAt = 0;
        interruptRestore();
        resumePoint = undefined;
        setCanResume(false);
        lastScrollY = window.scrollY;
      }
      if (nextOwner) owner = nextOwner;
      if (nextOwner && entry && resumePoint === undefined) {
        resumePoint = entry.resume;
        setCanResume(resumePoint > 2);
      }
      furthest = Math.max(furthest, entry?.furthest ?? 0);
      observedAt = Math.max(observedAt, entry?.observedAt ?? 0);
      if (dirty && entry && dirty.observedAt <= entry.observedAt) {
        observedAt = nextObservedAt(observedAt);
        dirty = { ...dirty, observedAt, furthest };
      }
      open();
      flush();
    };

    const observer = new ResizeObserver(updateLayout);
    observer.observe(article);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateLayout);
    window.addEventListener("pagehide", flush);
    window.addEventListener("wheel", interruptRestore, { passive: true });
    window.addEventListener("touchstart", interruptRestore, { passive: true });
    window.addEventListener("pointerdown", interruptRestore, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", stopRestoring);
    document.addEventListener("visibilitychange", onVisibility);
    updateLayout();
    return () => {
      syncProgress.current = null;
      navigateProgress.current = null;
      // Routing may already have moved the viewport or detached the chapter.
      flush();
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateLayout);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("wheel", interruptRestore);
      window.removeEventListener("touchstart", interruptRestore);
      window.removeEventListener("pointerdown", interruptRestore);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", stopRestoring);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [book, chapter]);

  useEffect(() => { syncProgress.current?.(account, entry); }, [account, entry, book, chapter]);

  const shown = percent >= 100 ? 100 : Math.floor(percent);
  return (
    <><div className="chapter-progress">
      <div className="chapter-progress__label" aria-hidden="true">
        <UiText zh="阅读进度" en="Reading progress" /><span>{shown}%</span>
      </div>
      <div
        className="chapter-progress__track"
        role="progressbar"
        {...uiLabel("阅读进度", "Reading progress")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={shown}
      >
        <span style={{ width: shown + "%" }} />
      </div>
    </div>
    {slots.map((slot, index) => slot && (index !== 0 || (canResume && account)) && createPortal(
      <button type="button" className="reader-action chapter-position-action" onClick={() => navigateProgress.current?.(index ? "top" : "resume")}>
        {index ? <UiText zh="回到顶部" en="Back to top" /> : <UiText zh="继续上次阅读" en="Resume reading" />}
      </button>, slot, index))}</>
  );
}
