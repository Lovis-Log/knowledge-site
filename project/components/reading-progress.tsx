"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { queueReadingWrite } from "@/lib/reading-state-client";
import { nextObservedAt } from "@/lib/reading-queue-policy";
import {
  capturePosition,
  positionKey,
  positionResolver,
  readSavedPosition,
  type SavedPosition,
} from "@/lib/reading-position";
import { cancelReadingJump, smartScroll, articlePercentTarget, isReadingJumping, READING_JUMP_DONE_EVENT } from "@/lib/reading-scroll";
import type { ReadingProgressEntry } from "@/lib/reading-state-types";
import { uiLabel } from "@/lib/ui-language";
import { BULK_FOLD_DONE_EVENT } from "./fold-proof";
import { UiText } from "./ui-text";

function scrollMax(article: Element) {
  const end = article.getBoundingClientRect().bottom + window.scrollY;
  return Math.max(0, end - window.innerHeight);
}

function currentPercent(max: number) {
  if (max === 0) return 100;
  return Math.min(100, Math.max(0, window.scrollY / max * 100));
}

function displayPercent(value: number) {
  return value >= 100 ? 100 : Math.floor(value);
}

type SyncProgress = (account: string | undefined, saved: ReadingProgressEntry | undefined) => void;

export function ReadingProgress({ book, chapter, account, entry, resumeSlot }: {
  book: string;
  chapter: string;
  account?: string;
  entry?: ReadingProgressEntry;
  resumeSlot: RefObject<HTMLDivElement | null>;
}) {
  const [shown, setShown] = useState(0);
  const canResume = (entry?.resume ?? 0) > 2;
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const syncProgress = useRef<SyncProgress | null>(null);
  const navigateProgress = useRef<(() => void) | null>(null);

  useLayoutEffect(() => setSlot(resumeSlot.current), [resumeSlot]);

  useLayoutEffect(() => {
    const article = document.querySelector(".reading-main");
    if (!article) return;
    const pathname = window.location.pathname;
    let owner: string | undefined;
    let canOpen = false;
    let opened = false;
    let resumePoint: number | undefined;
    let resumeTime = 0;
    let savedPosition: SavedPosition | null = null;
    let anchorTimer = 0;
    let anchor: SavedPosition | null = null;
    let anchorScrollY = 0;
    let lastAnchorCaptureAt = 0;
    let restoring = false;
    let lastScrollY = window.scrollY;
    let furthest = 0;
    let observedAt = 0;
    let dirty: ReadingProgressEntry | undefined;
    let saveTimer = 0;
    let scrollFrame = 0;
    let layoutTimer = 0;

    const isCurrentArticle = () => article.isConnected && window.location.pathname === pathname;
    const captureCurrentAnchor = (entry: ReadingProgressEntry) => {
      const captured = capturePosition(article, entry.observedAt, entry.resume);
      if (captured) {
        anchor = captured;
        anchorScrollY = window.scrollY;
        lastAnchorCaptureAt = Date.now();
      }
      return captured;
    };

    const flush = () => {
      window.clearTimeout(saveTimer);
      saveTimer = 0;
      if (!owner || !dirty) return;
      window.clearTimeout(anchorTimer);
      anchorTimer = 0;
      if (anchor?.observedAt !== dirty.observedAt) {
        if (isCurrentArticle() && Math.abs(lastScrollY - window.scrollY) <= 4) {
          captureCurrentAnchor(dirty);
        }
        if (anchor && anchor.observedAt !== dirty.observedAt && Math.abs(lastScrollY - anchorScrollY) <= 360) {
          // If the user navigated away before the 120ms trailing capture fired,
          // shift the last captured block offset by the delta scrolled since capture.
          anchor = {
            ...anchor,
            observedAt: dirty.observedAt,
            resume: dirty.resume,
            offset: anchor.offset - (lastScrollY - anchorScrollY),
          };
          anchorScrollY = lastScrollY;
        }
      }
      if (anchor?.observedAt === dirty.observedAt) {
        try { localStorage.setItem(positionKey(owner, book, chapter), JSON.stringify(anchor)); }
        catch { /* Storage unavailable. The synced percentage still works. */ }
      }
      queueReadingWrite(owner, dirty);
      dirty = undefined;
    };

    const syncDisplayedPercent = () => {
      if (!isCurrentArticle()) return;
      const next = displayPercent(currentPercent(scrollMax(article)));
      setShown((prev) => (prev === next ? prev : next));
    };

    const scheduleLayoutSync = () => {
      window.clearTimeout(layoutTimer);
      layoutTimer = window.setTimeout(() => {
        if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          syncDisplayedPercent();
        });
      }, 90);
    };

    navigateProgress.current = () => {
      const target = resumePoint;
      if (target === undefined || !isCurrentArticle()) return;
      if (window.location.hash) history.replaceState(history.state, "", window.location.pathname + window.location.search);
      restoring = true;
      const resolve = owner && positionResolver(article, positionKey(owner, book, chapter), resumeTime, target, savedPosition);
      smartScroll(resolve || (() => articlePercentTarget(article, target)), {
        settle: true,
        observe: article,
        onDone() {
          restoring = false;
          lastScrollY = window.scrollY;
          syncDisplayedPercent();
        },
      });
    };

    function open() {
      if (!owner || !canOpen || opened || document.visibilityState !== "visible") return;
      opened = true;
      queueReadingWrite(owner, { book, chapter, openedAt: Date.now() });
    }

    const handleScrollFrame = () => {
      scrollFrame = 0;
      if (!isCurrentArticle() || document.visibilityState !== "visible") return;
      if (isReadingJumping() || document.documentElement.dataset.bulkFolding === "1") {
        lastScrollY = window.scrollY;
        return;
      }
      const y = window.scrollY;
      const position = currentPercent(scrollMax(article));
      const next = displayPercent(position);
      setShown((prev) => (prev === next ? prev : next));
      if (y === lastScrollY) return;
      lastScrollY = y;
      // Programmatic jumps must not overwrite the saved resume point mid-flight.
      if (restoring) return;
      furthest = Math.max(furthest, position);
      observedAt = nextObservedAt(observedAt);
      const nextDirty: ReadingProgressEntry = { book, chapter, resume: position, furthest, observedAt, lastReadAt: Date.now() };
      dirty = nextDirty;
      if (!anchor || Date.now() - lastAnchorCaptureAt >= 260) {
        captureCurrentAnchor(nextDirty);
      }
      window.clearTimeout(anchorTimer);
      anchorTimer = window.setTimeout(() => {
        anchorTimer = 0;
        if (dirty && isCurrentArticle()) captureCurrentAnchor(dirty);
      }, 120);
      if (!saveTimer) saveTimer = window.setTimeout(flush, 3500);
    };

    const onScroll = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(handleScrollFrame);
    };

    const onJumpDone = () => {
      lastScrollY = window.scrollY;
      syncDisplayedPercent();
    };

    const onBulkFoldDone = () => {
      lastScrollY = window.scrollY;
      // Keep the reading progress aligned to the anchored paragraph without
      // overwriting the saved resume point or jumping erratically.
      syncDisplayedPercent();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        open();
        syncDisplayedPercent();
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
        restoring = false;
        cancelReadingJump(false);
        resumePoint = undefined;
        resumeTime = 0;
        savedPosition = null;
        anchor = null;
        anchorScrollY = 0;
        lastAnchorCaptureAt = 0;
        lastScrollY = window.scrollY;
      }
      if (nextOwner) owner = nextOwner;
      if (nextOwner && entry && (resumePoint === undefined || entry.observedAt > observedAt)) {
        resumePoint = entry.resume;
        resumeTime = entry.observedAt;
        savedPosition = readSavedPosition(positionKey(nextOwner, book, chapter));
      }
      furthest = Math.max(furthest, entry?.furthest ?? 0);
      observedAt = Math.max(observedAt, entry?.observedAt ?? 0);
      if (dirty && entry && dirty.observedAt <= entry.observedAt) {
        const previousObservedAt = dirty.observedAt;
        observedAt = nextObservedAt(observedAt);
        dirty = { ...dirty, observedAt, furthest };
        if (anchor?.observedAt === previousObservedAt) {
          anchor = { ...anchor, observedAt, resume: dirty.resume };
        }
      }
      open();
      flush();
    };

    const observer = new ResizeObserver(scheduleLayoutSync);
    observer.observe(article);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleLayoutSync, { passive: true });
    window.addEventListener("pagehide", flush);
    window.addEventListener(READING_JUMP_DONE_EVENT, onJumpDone);
    window.addEventListener(BULK_FOLD_DONE_EVENT, onBulkFoldDone);
    document.addEventListener("visibilitychange", onVisibility);
    syncDisplayedPercent();
    return () => {
      syncProgress.current = null;
      navigateProgress.current = null;
      if (restoring) cancelReadingJump(false);
      // Routing may already have moved the viewport or detached the chapter.
      flush();
      observer.disconnect();
      cancelAnimationFrame(scrollFrame);
      window.clearTimeout(layoutTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleLayoutSync);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener(READING_JUMP_DONE_EVENT, onJumpDone);
      window.removeEventListener(BULK_FOLD_DONE_EVENT, onBulkFoldDone);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [book, chapter]);

  useLayoutEffect(() => { syncProgress.current?.(account, entry); }, [account, entry, book, chapter]);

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
        <span style={{ transform: "scaleX(" + shown / 100 + ")" }} />
      </div>
    </div>
    {slot && canResume && account && createPortal(
      <button type="button" className="chapter-position-action" onClick={() => navigateProgress.current?.()}>
        <UiText zh="继续上次阅读" en="Resume reading" />
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor"
          strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10h14m-6-6 6 6-6 6" />
        </svg>
      </button>, slot)}</>
  );
}
