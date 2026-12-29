"use client";

import { openAncestorFolds } from "./open-folds";

export const READING_JUMP_DONE_EVENT = "lovismind:reading-jump-done";
export const LONG_JUMP_MIN_PX = 1600;
export const LONG_JUMP_VIEWPORTS = 2.2;
export const LEAD_IN_MAX_PX = 420;
export const LEAD_IN_RATIO = 0.55;
export const CALIBRATION_TOLERANCE_PX = 1;
const MAX_STAGE_HOPS = 6;
const MAX_CALIBRATIONS = 6;
const MAX_INSTANT_PASSES = 8;
const SETTLE_WINDOW_MS = 1200;
const SETTLE_MAX_ADJUSTMENTS = 12;

export type SmartJumpPlan =
  | { mode: "instant"; firstTop: number }
  | { mode: "smooth"; firstTop: number }
  | { mode: "staged"; firstTop: number; finalTop: number };

export function planSmartJump(
  currentY: number,
  targetY: number,
  viewportHeight: number,
  reducedMotion: boolean,
): SmartJumpPlan {
  const clampedTarget = Math.max(0, targetY);
  const delta = clampedTarget - currentY;
  const distance = Math.abs(delta);
  if (reducedMotion || distance <= 1) {
    return { mode: "instant", firstTop: clampedTarget };
  }
  const threshold = Math.max(viewportHeight * LONG_JUMP_VIEWPORTS, LONG_JUMP_MIN_PX);
  if (distance <= threshold) {
    return { mode: "smooth", firstTop: clampedTarget };
  }
  const leadIn = Math.min(Math.round(viewportHeight * LEAD_IN_RATIO), LEAD_IN_MAX_PX);
  const nearTop = Math.max(0, clampedTarget - Math.sign(delta) * leadIn);
  return { mode: "staged", firstTop: nearTop, finalTop: clampedTarget };
}

/**
 * Measure the bottom edge of fixed top reading chrome (`.site-header` plus
 * `.reader-mobile-bar` when fixed on mobile). Reads only the two bar boxes,
 * never scanning article content.
 */
export function fixedTopChromeOffset(): number {
  if (typeof document === "undefined" || typeof window === "undefined") return 0;
  let bottom = 0;
  const header = document.querySelector<HTMLElement>(".site-header");
  if (header) {
    const rect = header.getBoundingClientRect();
    if (rect.height > 0 && rect.bottom > 0 && rect.top <= 4) {
      bottom = Math.max(bottom, rect.bottom);
    }
  }
  const mobileBar = document.querySelector<HTMLElement>(".reader-mobile-bar");
  if (mobileBar) {
    const style = typeof getComputedStyle === "function" ? getComputedStyle(mobileBar) : null;
    if (style?.position === "fixed" || style?.position === "sticky") {
      const rect = mobileBar.getBoundingClientRect();
      if (rect.height > 0 && rect.bottom > 0 && rect.top <= bottom + 4) {
        bottom = Math.max(bottom, rect.bottom);
      }
    }
  }
  return Math.max(0, bottom);
}

/**
 * Ensure an anchor element is visible before measuring it: switch hidden
 * bilingual/translation containers if needed and open enclosing folds.
 */
export function revealAnchorTarget(element: HTMLElement): boolean {
  let revealed = false;
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    const readingBlock = element.closest<HTMLElement>("[data-reading-block]")?.dataset.readingBlock;
    if (readingBlock === "translation" && root.dataset.readingView !== "translation") {
      root.dataset.readingView = "translation";
      revealed = true;
    } else if (readingBlock === "notes" && root.dataset.readingView === "translation") {
      root.dataset.readingView = "notes";
      revealed = true;
    }
    const langBlock = element.closest<HTMLElement>("[data-lang-block]")?.dataset.langBlock;
    if ((langBlock === "zh" || langBlock === "en") && root.dataset.lang !== langBlock) {
      root.dataset.lang = langBlock;
      revealed = true;
    }
  }
  return openAncestorFolds(element) || revealed;
}

export function elementScrollTarget(element: HTMLElement): number | null {
  if (!element.isConnected) return null;
  const rect = element.getBoundingClientRect();
  if (
    typeof element.getClientRects === "function" &&
    element.getClientRects().length === 0 &&
    rect.width === 0 &&
    rect.height === 0 &&
    rect.top === 0 &&
    rect.left === 0
  ) {
    return null;
  }
  const style = typeof getComputedStyle === "function" ? getComputedStyle(element) : null;
  const cssMargin = style ? parseFloat(style.scrollMarginTop) || 0 : 0;
  const chromeFloor = fixedTopChromeOffset();
  const minMargin = chromeFloor > 0 ? chromeFloor + 14 : 0;
  const margin = Math.max(cssMargin || 96, minMargin);
  const raw = rect.top + window.scrollY - margin;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(max, raw));
}

export function articlePercentTarget(article: Element, percent: number): number | null {
  if (!article.isConnected) return null;
  const end = article.getBoundingClientRect().bottom + window.scrollY;
  const max = Math.max(0, end - window.innerHeight);
  return Math.max(0, Math.min(max, max * percent / 100));
}

let activeCancel: ((stopScroll?: boolean) => void) | null = null;
let activeSettleCancel: (() => void) | null = null;
let settleAdjusting = false;

export function isReadingJumping() {
  return activeCancel !== null || settleAdjusting;
}

export function cancelReadingJump(stopScroll = false) {
  activeSettleCancel?.();
  activeCancel?.(stopScroll);
}

type SmartScrollOptions = {
  toTop?: boolean;
  instant?: boolean;
  settle?: boolean;
  observe?: Element | null;
  onDone?: (cancelled: boolean) => void;
};

function startPostLandingSettle(resolveTarget: () => number | null, observe?: Element | null) {
  activeSettleCancel?.();

  let done = false;
  let adjustments = 0;
  let rafId = 0;
  let releaseFrame = 0;
  let expectedScrollY = window.scrollY;
  const abort = new AbortController();
  const { signal } = abort;
  const root = document.documentElement;
  const target = observe ?? document.querySelector(".reading-main") ?? root;

  const stop = () => {
    if (done) return;
    done = true;
    abort.abort();
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(releaseFrame);
    window.clearTimeout(endTimer);
    observer?.disconnect();
    if (settleAdjusting) {
      settleAdjusting = false;
      if (!activeCancel) delete root.dataset.readingJumping;
    }
    if (activeSettleCancel === stop) activeSettleCancel = null;
  };
  activeSettleCancel = stop;

  const checkDrift = () => {
    rafId = 0;
    if (done || activeCancel || root.dataset.bulkFolding === "1") {
      if (root.dataset.bulkFolding === "1") stop();
      return;
    }
    const exact = resolveTarget();
    if (exact === null) {
      stop();
      return;
    }
    if (Math.abs(exact - window.scrollY) <= CALIBRATION_TOLERANCE_PX) {
      expectedScrollY = window.scrollY;
      return;
    }
    if (adjustments >= SETTLE_MAX_ADJUSTMENTS) {
      stop();
      return;
    }
    adjustments++;
    settleAdjusting = true;
    root.dataset.readingJumping = "1";
    window.scrollTo({ top: exact, behavior: "instant" });
    expectedScrollY = window.scrollY;
    cancelAnimationFrame(releaseFrame);
    releaseFrame = requestAnimationFrame(() => {
      releaseFrame = 0;
      settleAdjusting = false;
      if (!activeCancel) delete root.dataset.readingJumping;
      expectedScrollY = window.scrollY;
      window.dispatchEvent(new CustomEvent(READING_JUMP_DONE_EVENT, { detail: { cancelled: false } }));
    });
  };

  const scheduleCheck = () => {
    if (done || rafId || activeCancel) return;
    rafId = requestAnimationFrame(checkDrift);
  };

  const onUserScroll = () => {
    if (done || settleAdjusting || activeCancel) return;
    if (Math.abs(window.scrollY - expectedScrollY) > 12) stop();
  };

  const onKey = (event: KeyboardEvent) => {
    if (/^(Arrow|Page|Home$|End$| $)/.test(event.key)) stop();
  };

  window.addEventListener("wheel", stop, { passive: true, signal });
  window.addEventListener("touchstart", stop, { passive: true, signal });
  window.addEventListener("pointerdown", stop, { passive: true, signal });
  window.addEventListener("keydown", onKey, { signal });
  window.addEventListener("scroll", onUserScroll, { passive: true, signal });

  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleCheck);
  if (target) {
    observer?.observe(target);
    target.addEventListener("load", scheduleCheck, { capture: true, passive: true, signal });
    target.addEventListener("contentvisibilityautostatechange", scheduleCheck, { capture: true, passive: true, signal });
  }
  const fonts = (document as Document & { fonts?: { status?: string; ready?: Promise<unknown> } }).fonts;
  if (fonts?.ready && fonts.status !== "loaded") {
    void fonts.ready.then(() => scheduleCheck(), () => {});
  }

  const endTimer = window.setTimeout(stop, SETTLE_WINDOW_MS);
  return stop;
}

export function smartScroll(resolveTarget: () => number | null, options: SmartScrollOptions = {}) {
  cancelReadingJump(false);

  const initial = resolveTarget();
  if (initial === null) {
    options.onDone?.(true);
    return () => {};
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const forceInstant = Boolean(reduced || options.instant);
  const root = document.documentElement;
  root.dataset.readingJumping = "1";

  let finished = false;
  let frame = 0;
  let idleTimer = 0;
  let capTimer = 0;
  let settleTimer = 0;
  let hops = 0;
  let calibrations = 0;
  let instantPasses = 0;
  let quietFrames = 0;
  const abort = new AbortController();
  const { signal } = abort;

  function cleanup(cancelled: boolean, stopScroll = false) {
    if (finished) return;
    finished = true;
    abort.abort();
    cancelAnimationFrame(frame);
    window.clearTimeout(idleTimer);
    window.clearTimeout(capTimer);
    window.clearTimeout(settleTimer);
    if (activeCancel === cancel) activeCancel = null;
    delete root.dataset.readingJumping;
    if (stopScroll) {
      window.scrollTo({ top: window.scrollY, behavior: "instant" });
    }
    window.dispatchEvent(new CustomEvent(READING_JUMP_DONE_EVENT, { detail: { cancelled } }));
    options.onDone?.(cancelled);
    if (!cancelled && options.settle && !options.toTop && !activeCancel) {
      startPostLandingSettle(resolveTarget, options.observe);
    }
  }

  function cancel(stopScroll = false) {
    cleanup(true, stopScroll);
  }
  activeCancel = cancel;

  const interrupt = () => cleanup(true, true);
  const onKey = (event: KeyboardEvent) => {
    if (/^(Arrow|Page|Home$|End$| $)/.test(event.key)) interrupt();
  };
  window.addEventListener("wheel", interrupt, { passive: true, signal });
  window.addEventListener("touchstart", interrupt, { passive: true, signal });
  window.addEventListener("pointerdown", interrupt, { passive: true, signal });
  window.addEventListener("keydown", onKey, { signal });

  function finishWithCalibration(instantOnly: boolean) {
    if (finished) return;
    const exact = resolveTarget();
    if (exact === null) return cleanup(false);
    const drift = exact - window.scrollY;
    if (Math.abs(drift) > CALIBRATION_TOLERANCE_PX && calibrations < MAX_CALIBRATIONS) {
      calibrations++;
      if (!instantOnly && !forceInstant && Math.abs(drift) <= LEAD_IN_MAX_PX * 1.2 && calibrations <= 2) {
        smoothAndWait(exact);
        return;
      }
      window.scrollTo({ top: exact, behavior: "instant" });
      frame = requestAnimationFrame(() => finishWithCalibration(true));
      return;
    }
    cleanup(false);
  }

  function smoothAndWait(target: number) {
    if (finished) return;
    window.clearTimeout(idleTimer);
    window.clearTimeout(capTimer);
    const startY = window.scrollY;
    if (Math.abs(target - startY) <= 1) {
      finishWithCalibration(false);
      return;
    }

    let arrived = false;
    let moved = false;
    const waitAbort = new AbortController();
    const onAbort = () => waitAbort.abort();
    signal.addEventListener("abort", onAbort, { once: true });

    const onArrived = () => {
      if (arrived || finished) return;
      arrived = true;
      waitAbort.abort();
      signal.removeEventListener("abort", onAbort);
      window.clearTimeout(idleTimer);
      window.clearTimeout(capTimer);
      frame = requestAnimationFrame(() => finishWithCalibration(false));
    };

    const bumpIdle = () => {
      if (Math.abs(window.scrollY - startY) > 1) moved = true;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(onArrived, 140);
    };

    const onScrollEnd = () => {
      // Ignore a stale scrollend emitted by a preceding instant staging hop.
      if (!moved && Math.abs(target - window.scrollY) > CALIBRATION_TOLERANCE_PX) return;
      onArrived();
    };

    window.addEventListener("scrollend", onScrollEnd, { signal: waitAbort.signal });
    window.addEventListener("scroll", bumpIdle, { passive: true, signal: waitAbort.signal });
    bumpIdle();
    capTimer = window.setTimeout(onArrived, 950);
    window.scrollTo({ top: target, behavior: "smooth" });
    if (Math.abs(window.scrollY - startY) > 1) moved = true;
  }

  function stageToward(target: number) {
    if (finished) return;
    const leadIn = Math.min(Math.round(window.innerHeight * LEAD_IN_RATIO), LEAD_IN_MAX_PX);
    const delta = target - window.scrollY;
    const nearTop = Math.max(0, target - Math.sign(delta) * leadIn);
    window.scrollTo({ top: nearTop, behavior: "instant" });
    frame = requestAnimationFrame(() => {
      if (finished) return;
      const refreshed = resolveTarget();
      if (refreshed === null) return cleanup(false);
      const remaining = Math.abs(refreshed - window.scrollY);
      if (remaining > leadIn * 1.8 && hops < MAX_STAGE_HOPS) {
        hops++;
        stageToward(refreshed);
        return;
      }
      smoothAndWait(refreshed);
    });
  }

  function settleInstant(afterTimer: boolean) {
    if (finished) return;
    const refreshed = resolveTarget();
    if (refreshed === null) return cleanup(false);
    if (Math.abs(refreshed - window.scrollY) > CALIBRATION_TOLERANCE_PX && instantPasses < MAX_INSTANT_PASSES) {
      instantPasses++;
      quietFrames = 0;
      window.scrollTo({ top: refreshed, behavior: "instant" });
      frame = requestAnimationFrame(() => settleInstant(afterTimer));
      return;
    }
    if (!afterTimer) {
      if (quietFrames < 1) {
        quietFrames++;
        frame = requestAnimationFrame(() => settleInstant(false));
        return;
      }
      settleTimer = window.setTimeout(() => settleInstant(true), 90);
      return;
    }
    cleanup(false);
  }

  const plan = planSmartJump(window.scrollY, initial, window.innerHeight, forceInstant);
  if (options.toTop) {
    // A staged instant scroll can emit scrollend during the smooth leg. Drive
    // this fixed destination by elapsed time, independent of scroll events.
    const start = plan.mode === "staged" ? plan.firstTop : window.scrollY;
    const duration = plan.mode === "instant" ? 0 : Math.min(360, 150 + start * 0.22);
    let started: number | undefined;
    const land = () => {
      if (finished) return;
      if (window.scrollY !== 0) window.scrollTo({ top: 0, behavior: "instant" });
      cleanup(false);
    };
    const tick = (now: number) => {
      if (finished) return;
      started ??= now;
      const remaining = Math.max(0, 1 - (now - started) / duration);
      window.scrollTo({ top: start * remaining ** 3, behavior: "instant" });
      frame = requestAnimationFrame(remaining ? tick : land);
    };
    window.scrollTo({ top: duration ? start : 0, behavior: "instant" });
    frame = requestAnimationFrame(duration ? tick : land);
  } else if (plan.mode === "instant") {
    window.scrollTo({ top: plan.firstTop, behavior: "instant" });
    frame = requestAnimationFrame(() => settleInstant(false));
  } else if (plan.mode === "staged") {
    stageToward(plan.finalTop);
  } else {
    smoothAndWait(plan.firstTop);
  }

  return () => cancel(false);
}

export function smartScrollToElement(element: HTMLElement, options: SmartScrollOptions = {}) {
  return smartScroll(() => elementScrollTarget(element), options);
}

export function smartScrollToArticlePercent(
  article: Element,
  percent: number,
  options: SmartScrollOptions = {},
) {
  return smartScroll(() => articlePercentTarget(article, percent), options);
}
