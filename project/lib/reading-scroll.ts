"use client";

export const READING_JUMP_DONE_EVENT = "lovismind:reading-jump-done";
export const LONG_JUMP_MIN_PX = 1600;
export const LONG_JUMP_VIEWPORTS = 2.2;
export const LEAD_IN_MAX_PX = 420;
export const LEAD_IN_RATIO = 0.55;
export const CALIBRATION_TOLERANCE_PX = 6;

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

export function elementScrollTarget(element: HTMLElement): number | null {
  if (!element.isConnected) return null;
  const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 96;
  const raw = element.getBoundingClientRect().top + window.scrollY - margin;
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

export function isReadingJumping() {
  return activeCancel !== null;
}

export function cancelReadingJump(stopScroll = false) {
  activeCancel?.(stopScroll);
}

type SmartScrollOptions = {
  toTop?: boolean;
  onDone?: (cancelled: boolean) => void;
};

export function smartScroll(resolveTarget: () => number | null, options: SmartScrollOptions = {}) {
  cancelReadingJump(false);

  const initial = resolveTarget();
  if (initial === null) {
    options.onDone?.(true);
    return () => {};
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  root.dataset.readingJumping = "1";

  let finished = false;
  let frame = 0;
  let idleTimer = 0;
  let capTimer = 0;
  let settleTimer = 0;
  let hops = 0;
  let calibrations = 0;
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
    if (Math.abs(drift) > CALIBRATION_TOLERANCE_PX && calibrations < 3) {
      calibrations++;
      if (!instantOnly && !reduced && Math.abs(drift) <= LEAD_IN_MAX_PX * 1.2) {
        smoothAndWait(exact);
        return;
      }
      window.scrollTo({ top: exact, behavior: "instant" });
      frame = requestAnimationFrame(() => {
        if (finished) return;
        const after = resolveTarget();
        if (after !== null && Math.abs(after - window.scrollY) > CALIBRATION_TOLERANCE_PX) {
          window.scrollTo({ top: after, behavior: "instant" });
        }
        cleanup(false);
      });
      return;
    }
    cleanup(false);
  }

  function smoothAndWait(target: number) {
    if (finished) return;
    window.clearTimeout(idleTimer);
    window.clearTimeout(capTimer);
    if (Math.abs(target - window.scrollY) <= 1) {
      finishWithCalibration(false);
      return;
    }

    let arrived = false;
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
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(onArrived, 140);
    };

    window.addEventListener("scrollend", onArrived, { once: true, signal: waitAbort.signal });
    window.addEventListener("scroll", bumpIdle, { passive: true, signal: waitAbort.signal });
    bumpIdle();
    capTimer = window.setTimeout(onArrived, 950);
    window.scrollTo({ top: target, behavior: "smooth" });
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
      if (remaining > leadIn * 1.8 && hops < 2) {
        hops++;
        stageToward(refreshed);
        return;
      }
      smoothAndWait(refreshed);
    });
  }

  const plan = planSmartJump(window.scrollY, initial, window.innerHeight, reduced);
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
    frame = requestAnimationFrame(() => {
      if (finished) return;
      const refreshed = resolveTarget();
      if (refreshed !== null && Math.abs(refreshed - window.scrollY) > CALIBRATION_TOLERANCE_PX) {
        window.scrollTo({ top: refreshed, behavior: "instant" });
      }
      settleTimer = window.setTimeout(() => finishWithCalibration(true), 90);
    });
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
