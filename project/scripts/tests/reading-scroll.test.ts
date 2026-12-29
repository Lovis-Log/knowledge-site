import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import {
  cancelReadingJump,
  elementScrollTarget,
  fixedTopChromeOffset,
  isReadingJumping,
  LEAD_IN_MAX_PX,
  planSmartJump,
  READING_JUMP_DONE_EVENT,
  revealAnchorTarget,
  smartScroll,
} from "../../lib/reading-scroll";
import {
  capturePosition,
  positionKey,
  positionMatchesEntry,
  positionResolver,
  readSavedPosition,
  type SavedPosition,
} from "../../lib/reading-position";
import { scrollToAnchor } from "../../components/navigation-feedback";
import { ReadingProgress } from "../../components/reading-progress";

function withDom(
  run: (ctx: {
    win: Window;
    calls: Array<{ top: number; behavior?: string }>;
    getScrollY: () => number;
    setScrollY: (y: number) => void;
    triggerResize: () => void;
    setReducedMotion: (reduced: boolean) => void;
    setEmitStaleScrollEnd: (enabled: boolean) => void;
  }) => Promise<void> | void,
) {
  const win = new Window({ url: "http://localhost/books/math/ch2/#zh-sec" });
  const calls: Array<{ top: number; behavior?: string }> = [];
  let scrollY = 0;
  let reducedMotion = false;
  let emitStaleScrollEnd = false;
  const resizeCallbacks: Array<() => void> = [];

  Object.defineProperty(win, "scrollY", { get: () => scrollY, configurable: true });
  Object.defineProperty(win, "innerHeight", { value: 844, configurable: true });
  Object.defineProperty(win, "innerWidth", { value: 390, configurable: true });
  Object.defineProperty(win.document.documentElement, "scrollHeight", {
    value: 30000,
    configurable: true,
  });

  win.matchMedia = ((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof win.matchMedia;

  win.scrollTo = ((options: ScrollToOptions) => {
    const top = Math.max(0, options.top ?? 0);
    calls.push({ top, behavior: options.behavior });
    if (options.behavior === "smooth" && emitStaleScrollEnd) {
      // Simulate a stale scrollend from the prior instant hop arriving before movement.
      emitStaleScrollEnd = false;
      win.dispatchEvent(new win.Event("scrollend"));
      setTimeout(() => {
        scrollY = top;
        win.dispatchEvent(new win.Event("scroll"));
        setTimeout(() => win.dispatchEvent(new win.Event("scrollend")), 10);
      }, 10);
      return;
    }
    scrollY = top;
    win.dispatchEvent(new win.Event("scroll"));
    if (options.behavior === "smooth") {
      setTimeout(() => win.dispatchEvent(new win.Event("scrollend")), 10);
    }
  }) as unknown as typeof win.scrollTo;

  class MockResizeObserver {
    private cb: () => void;
    constructor(cb: () => void) {
      this.cb = cb;
    }
    observe() {
      resizeCallbacks.push(this.cb);
    }
    disconnect() {
      const idx = resizeCallbacks.indexOf(this.cb);
      if (idx >= 0) resizeCallbacks.splice(idx, 1);
    }
  }

  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    CustomEvent: globalThis.CustomEvent,
    HTMLElement: globalThis.HTMLElement,
    Element: globalThis.Element,
    getComputedStyle: globalThis.getComputedStyle,
    ResizeObserver: globalThis.ResizeObserver,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };

  Object.assign(globalThis, {
    window: win,
    document: win.document,
    localStorage: win.localStorage,
    CustomEvent: win.CustomEvent,
    HTMLElement: win.HTMLElement,
    Element: win.Element,
    getComputedStyle: win.getComputedStyle.bind(win),
    ResizeObserver: MockResizeObserver,
    requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 5),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  });

  const cleanup = () => {
    cancelReadingJump(false);
    Object.assign(globalThis, previous);
    void win.close();
  };

  return Promise.resolve()
    .then(() =>
      run({
        win,
        calls,
        getScrollY: () => scrollY,
        setScrollY: (y: number) => {
          scrollY = y;
        },
        triggerResize: () => {
          for (const cb of [...resizeCallbacks]) cb();
        },
        setReducedMotion: (v: boolean) => {
          reducedMotion = v;
        },
        setEmitStaleScrollEnd: (v: boolean) => {
          emitStaleScrollEnd = v;
        },
      }),
    )
    .finally(cleanup);
}

test("planSmartJump picks instant for reduced motion, smooth for short hops, and staged for long jumps", () => {
  assert.deepEqual(planSmartJump(0, 5000, 900, true), { mode: "instant", firstTop: 5000 });
  assert.deepEqual(planSmartJump(100, 900, 900, false), { mode: "smooth", firstTop: 900 });

  const down = planSmartJump(0, 8000, 900, false);
  assert.equal(down.mode, "staged");
  assert.equal(down.firstTop, 8000 - LEAD_IN_MAX_PX);
  assert.equal(down.finalTop, 8000);

  const up = planSmartJump(8000, 0, 900, false);
  assert.equal(up.mode, "staged");
  assert.equal(up.firstTop, LEAD_IN_MAX_PX);
  assert.equal(up.finalTop, 0);
});

test("smartScroll calibrates when layout shifts during a long jump and cleans up on completion", async () => {
  const win = new Window({ url: "http://localhost/" });
  const calls: Array<{ top: number; behavior?: string }> = [];
  let scrollY = 0;
  let shifted = false;

  Object.defineProperty(win, "scrollY", { get: () => scrollY, configurable: true });
  Object.defineProperty(win, "innerHeight", { value: 900, configurable: true });
  win.matchMedia = (() => ({ matches: false })) as unknown as typeof win.matchMedia;
  win.scrollTo = ((options: ScrollToOptions) => {
    const top = Math.max(0, options.top ?? 0);
    calls.push({ top, behavior: options.behavior });
    scrollY = top;
    // Simulate skipped blocks above the target expanding once scrolled near it.
    if (top > 4000 && !shifted) shifted = true;
    win.dispatchEvent(new win.Event("scroll"));
    if (options.behavior === "smooth") {
      setTimeout(() => win.dispatchEvent(new win.Event("scrollend")), 10);
    }
  }) as unknown as typeof win.scrollTo;

  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    CustomEvent: globalThis.CustomEvent,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };
  Object.assign(globalThis, {
    window: win,
    document: win.document,
    CustomEvent: win.CustomEvent,
    requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 5),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  });

  try {
    let doneEvent = 0;
    win.addEventListener(READING_JUMP_DONE_EVENT, () => { doneEvent++; });

    const finished = await new Promise<boolean>((resolve) => {
      // Target initially measures at 7000px, then shifts down to 7850px once blocks reveal.
      smartScroll(() => (shifted ? 7850 : 7000), { onDone: resolve });
      assert.equal(isReadingJumping(), true);
      assert.equal(win.document.documentElement.dataset.readingJumping, "1");
    });

    assert.equal(finished, false);
    assert.equal(isReadingJumping(), false);
    assert.equal(win.document.documentElement.dataset.readingJumping, undefined);
    assert.equal(doneEvent, 1);
    assert.equal(scrollY, 7850);
    assert.equal(calls[0]?.behavior, "instant");
    assert.ok(calls.some((call) => call.behavior === "smooth"));

    await new Promise<void>((resolve) => {
      smartScroll(() => 0, { toTop: true, onDone: () => resolve() });
      // The instant first leg can emit a stale completion before arrival.
      win.dispatchEvent(new win.Event("scrollend"));
    });
    assert.equal(scrollY, 0);
    assert.equal(isReadingJumping(), false);
    scrollY = 500;
    smartScroll(() => 0, { toTop: true });
    win.dispatchEvent(new win.Event("touchstart"));
    assert.equal(isReadingJumping(), false);
    assert.equal(scrollY, 500);
  } finally {
    Object.assign(globalThis, previous);
    void win.close();
  }
});

test("smartScroll converges across multi-wave content-visibility shifts and ignores stale scrollend", () =>
  withDom(async ({ calls, getScrollY, setEmitStaleScrollEnd }) => {
    // Target shifts 4 times as skipped blocks above it expand into real heights.
    const resolveTarget = () => {
      const y = getScrollY();
      if (y < 6000) return 9000;
      if (y < 11000) return 13500;
      if (y < 15000) return 17500;
      if (y < 18500) return 19600;
      return 19600;
    };

    setEmitStaleScrollEnd(true);
    const cancelled = await new Promise<boolean>((resolve) => {
      smartScroll(resolveTarget, { onDone: resolve });
    });

    assert.equal(cancelled, false);
    assert.equal(getScrollY(), 19600);
    assert.equal(isReadingJumping(), false);
    assert.ok(calls.some((c) => c.behavior === "smooth"));
  }));

test("smartScroll instant and reduced-motion modes converge without smooth scrolling", () =>
  withDom(async ({ calls, getScrollY, setReducedMotion }) => {
    setReducedMotion(true);
    let wave = 0;
    const targets = [6000, 9200, 11800, 12450];
    const resolveTarget = () => {
      const target = targets[Math.min(wave, targets.length - 1)];
      if (getScrollY() >= target - 10 && wave < targets.length - 1) wave++;
      return targets[Math.min(wave, targets.length - 1)];
    };

    const cancelled = await new Promise<boolean>((resolve) => {
      smartScroll(resolveTarget, { onDone: resolve });
    });

    assert.equal(cancelled, false);
    assert.equal(getScrollY(), 12450);
    assert.ok(calls.every((c) => c.behavior === "instant"));
  }));

test("smartScroll settle adjusts for post-landing async layout shift and yields immediately to user takeover", () =>
  withDom(async ({ win, getScrollY, setScrollY, triggerResize }) => {
    let targetY = 4800;
    await new Promise<boolean>((resolve) => {
      smartScroll(() => targetY, { instant: true, settle: true, onDone: resolve });
    });
    assert.equal(getScrollY(), 4800);
    assert.equal(isReadingJumping(), false);

    // Late image/font decode expands content above the target by +240px.
    targetY = 5040;
    triggerResize();
    await new Promise((r) => setTimeout(r, 35));
    assert.equal(getScrollY(), 5040);
    assert.equal(isReadingJumping(), false);

    // User touches the screen to scroll away; later layout shifts must not yank them back.
    win.dispatchEvent(new win.Event("touchstart"));
    setScrollY(5300);
    targetY = 5800;
    triggerResize();
    await new Promise((r) => setTimeout(r, 35));
    assert.equal(getScrollY(), 5300);
  }));

function mockRect(win: Window, box: { top: number; bottom: number; left: number; right: number; width: number; height: number }) {
  return new win.DOMRect(box.left, box.top, box.width, box.height);
}

function mockVisibleRects(win: Window) {
  return [new win.DOMRect(0, 0, 10, 10)] as unknown as ReturnType<Window["Element"]["prototype"]["getClientRects"]>;
}

test("mobile fixed header and reader bar offsets prevent section targets from hiding under fixed chrome", () =>
  withDom(async ({ win, getScrollY }) => {
    const header = win.document.createElement("header");
    header.className = "site-header";
    header.getBoundingClientRect = () =>
      mockRect(win, { top: 0, bottom: 58, left: 0, right: 390, width: 390, height: 58 });
    const mobileBar = win.document.createElement("div");
    mobileBar.className = "reader-mobile-bar";
    mobileBar.style.position = "fixed";
    mobileBar.getBoundingClientRect = () =>
      mockRect(win, { top: 58, bottom: 104, left: 0, right: 390, width: 390, height: 46 });

    const main = win.document.createElement("div");
    main.className = "reading-main";
    const fold = win.document.createElement("div");
    fold.className = "fold-proof";
    fold.dataset.open = "false";
    const langWrap = win.document.createElement("div");
    langWrap.dataset.langBlock = "en";
    const heading = win.document.createElement("h3");
    heading.id = "en-section-2";
    heading.getClientRects = () => mockVisibleRects(win);
    let docY = 3200;
    heading.getBoundingClientRect = () =>
      mockRect(win, { top: docY - getScrollY(), bottom: docY - getScrollY() + 28, left: 16, right: 374, width: 358, height: 28 });

    fold.appendChild(heading);
    langWrap.appendChild(fold);
    main.appendChild(langWrap);
    win.document.body.append(header, mobileBar, main);
    win.document.documentElement.dataset.lang = "zh";

    assert.equal(fixedTopChromeOffset(), 104);
    // Element with no explicit CSS scroll-margin-top must still clear header(58)+bar(46)+14 = 118px.
    assert.equal(elementScrollTarget(heading as unknown as HTMLElement), 3200 - 118);

    // Cross-chapter anchor jump reveals hidden lang block, opens enclosing fold, and lands cleanly.
    let foldOpened = false;
    fold.addEventListener("lovismind:fold-open", () => { foldOpened = true; });
    assert.equal(scrollToAnchor("#en-section-2", win.document, { instant: true, settle: true }), true);
    assert.equal(win.document.documentElement.dataset.lang, "en");
    assert.equal(fold.dataset.open, "true");
    assert.equal(foldOpened, true);
    // Simulate content-visibility shifting the heading down after the initial instant jump.
    docY = 3740;
    await new Promise((r) => setTimeout(r, 150));
    assert.equal(getScrollY(), 3740 - 118);
  }));

test("reading-position tolerates server clock clamping, rejects newer cross-device progress, and handles mobile chrome & legacy records", () =>
  withDom(({ win, getScrollY, setScrollY }) => {
    const header = win.document.createElement("header");
    header.className = "site-header";
    header.getBoundingClientRect = () =>
      mockRect(win, { top: 0, bottom: 64, left: 0, right: 1200, width: 1200, height: 64 });

    const article = win.document.createElement("div");
    article.className = "reading-main";
    const view = win.document.createElement("div");
    view.dataset.highlightView = "zh";
    view.getBoundingClientRect = () =>
      mockRect(win, { top: 0, bottom: 12000, left: 100, right: 900, width: 800, height: 12000 });
    view.getClientRects = () => mockVisibleRects(win);

    const card = win.document.createElement("div");
    card.className = "math-item-card";
    const fold = win.document.createElement("div");
    fold.className = "fold-proof";
    fold.dataset.open = "true";
    const p = win.document.createElement("p");
    p.textContent = "定理 4.2：单调有界数列必有极限。";
    let pDocY = 4200;
    p.getBoundingClientRect = () =>
      mockRect(win, { top: pDocY - getScrollY(), bottom: pDocY - getScrollY() + 48, left: 120, right: 880, width: 760, height: 48 });
    card.getBoundingClientRect = () =>
      mockRect(win, { top: 3900 - getScrollY(), bottom: 4800 - getScrollY(), left: 110, right: 890, width: 780, height: 900 });

    fold.appendChild(p);
    card.appendChild(fold);
    view.appendChild(card);
    article.appendChild(view);
    win.document.body.append(header, article);

    // Probe y1 hits container padding (.math-item-card); probe y2 hits inner <p>.
    // capturePosition must prefer the fine-grained leaf <p> over the outer card container.
    (win.document as unknown as { elementsFromPoint?: (x: number, y: number) => unknown[] }).elementsFromPoint = (
      _x: number,
      y: number,
    ) => (y < 100 ? [card, view, article] : [p, fold, card, view, article]);

    // Simulate reading at scrollY = 4116 so p.top = 84px (20px below desktop 64px header).
    setScrollY(4116);
    const articleEl = article as unknown as Element;
    const captured = capturePosition(articleEl, 1766900005000, 42.3456);
    assert.ok(captured);
    assert.equal(captured.offset, 84);
    assert.equal(captured.chromeOffset, 64);
    assert.equal(captured.resume, 42.3456);
    assert.equal(captured.path.length, 3); // card -> fold -> p

    // Server clamped observedAt down by 1200ms due to device clock skew, preserving exact resume.
    assert.equal(positionMatchesEntry(captured, 1766900003800, 42.3456), true);
    // Another device saved a newer/different position -> must reject local anchor and fall back to percentage.
    assert.equal(positionMatchesEntry(captured, 1766900004000, 78.1), false);
    assert.equal(positionMatchesEntry(captured, 1766900009000, 42.3456), false);

    const key = positionKey("user-a", "math", "ch4");
    win.localStorage.setItem(key, JSON.stringify(captured));

    // Account isolation: another account must not read user-a's position.
    assert.equal(
      positionResolver(articleEl, positionKey("user-b", "math", "ch4"), 1766900003800, 42.3456),
      null,
    );

    // Reopen on mobile (header 58 + mobile bar 46 = 104), with fold closed and images above expanding +500px!
    fold.dataset.open = "false";
    pDocY = 4700;
    setScrollY(0);
    header.getBoundingClientRect = () =>
      mockRect(win, { top: 0, bottom: 58, left: 0, right: 390, width: 390, height: 58 });
    const mobileBar = win.document.createElement("div");
    mobileBar.className = "reader-mobile-bar";
    mobileBar.style.position = "fixed";
    mobileBar.getBoundingClientRect = () =>
      mockRect(win, { top: 58, bottom: 104, left: 0, right: 390, width: 390, height: 46 });
    win.document.body.appendChild(mobileBar);

    const resolver = positionResolver(articleEl, key, 1766900003800, 42.3456);
    assert.ok(resolver);
    assert.equal(fold.dataset.open, "true");
    // Desktop offset 84 + chrome delta (104 - 64 = +40) => restored top = 124 (20px below mobile bar).
    assert.equal(resolver(), 4700 - 124);

    // Preloaded snapshot still resolves even if localStorage was later overwritten by scrolling at top.
    win.localStorage.setItem(key, JSON.stringify({ ...captured, observedAt: 1766999999999, resume: 3.1, offset: 200 }));
    const preloadedResolver = positionResolver(articleEl, key, 1766900003800, 42.3456, captured);
    assert.ok(preloadedResolver);
    assert.equal(preloadedResolver(), 4700 - 124);

    // A partially visible paragraph on desktop must not be shifted to an arbitrary 100px line.
    mobileBar.remove();
    const desktop = positionResolver(articleEl, key, captured.observedAt, captured.resume, { ...captured, offset: 40 });
    assert.ok(desktop);
    assert.equal(desktop(), 4700 - (40 + 58 - 64));
    win.document.body.appendChild(mobileBar);

    // Legacy localStorage record without resume/chromeOffset still works on exact observedAt match.
    const legacy: SavedPosition = {
      view: captured.view,
      path: captured.path,
      signature: captured.signature,
      offset: 30,
      observedAt: 1766800000000,
    };
    win.localStorage.setItem(key, JSON.stringify(legacy));
    const legacyResolver = positionResolver(articleEl, key, 1766800000000);
    assert.ok(legacyResolver);
    // Mobile minVisibleBottom = 104 + 16 = 120; height = 48 => top clamped to 120 - 48 = 72 (not buried under 104px bar).
    assert.equal(legacyResolver(), 4700 - 72);
    // Legacy server-only record (no matching localStorage timestamp) falls back to null (percentage).
    assert.equal(positionResolver(articleEl, key, 1), null);
  }));

test("revealAnchorTarget switches translation/notes view and opens nested folds", () =>
  withDom(({ win }) => {
    const root = win.document.documentElement;
    root.dataset.readingView = "translation";
    const notes = win.document.createElement("div");
    notes.dataset.readingBlock = "notes";
    const outer = win.document.createElement("div");
    outer.className = "fold-proof";
    outer.dataset.open = "false";
    const inner = win.document.createElement("div");
    inner.className = "fold-proof";
    inner.dataset.open = "false";
    const heading = win.document.createElement("h3");
    inner.appendChild(heading);
    outer.appendChild(inner);
    notes.appendChild(outer);
    win.document.body.appendChild(notes);

    assert.equal(revealAnchorTarget(heading as unknown as HTMLElement), true);
    assert.equal(root.dataset.readingView, "notes");
    assert.equal(outer.dataset.open, "true");
    assert.equal(inner.dataset.open, "true");
  }));

test("ReadingProgress preserves paragraph anchor across fast unmount and restores it despite server clock clamping", () =>
  withDom(async ({ win, getScrollY, setScrollY }) => {
    const prevAct = (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;
    const prevFetch = globalThis.fetch;
    const prevHistory = globalThis.history;
    const prevLocation = globalThis.location;
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

    const posted: Array<Record<string, unknown>> = [];
    globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
      if (String(url) === "/api/auth/csrf") {
        return new Response(JSON.stringify({ token: "a".repeat(64) }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (init?.body && typeof init.body === "string") {
        posted.push(JSON.parse(init.body) as Record<string, unknown>);
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
    Object.assign(globalThis, {
      history: win.history,
      location: win.location,
    });

    try {
      const header = win.document.createElement("header");
      header.className = "site-header";
      header.getBoundingClientRect = () =>
        mockRect(win, { top: 0, bottom: 58, left: 0, right: 390, width: 390, height: 58 });
      const mobileBar = win.document.createElement("div");
      mobileBar.className = "reader-mobile-bar";
      mobileBar.style.position = "fixed";
      mobileBar.getBoundingClientRect = () =>
        mockRect(win, { top: 58, bottom: 104, left: 0, right: 390, width: 390, height: 46 });

      const article = win.document.createElement("div");
      article.className = "reading-main";
      let articleHeight = 10000;
      article.getBoundingClientRect = () =>
        mockRect(win, { top: -getScrollY(), bottom: articleHeight - getScrollY(), left: 0, right: 390, width: 390, height: articleHeight });

      const view = win.document.createElement("div");
      view.dataset.highlightView = "zh";
      view.getBoundingClientRect = () =>
        mockRect(win, { top: -getScrollY(), bottom: articleHeight - getScrollY(), left: 16, right: 374, width: 358, height: articleHeight });
      view.getClientRects = () => mockVisibleRects(win);

      const p = win.document.createElement("p");
      p.textContent = "关键推导：由柯西收敛准则可得该级数一致收敛。";
      let pDocY = 4600;
      p.getBoundingClientRect = () =>
        mockRect(win, { top: pDocY - getScrollY(), bottom: pDocY - getScrollY() + 60, left: 16, right: 374, width: 358, height: 60 });

      view.appendChild(p);
      article.appendChild(view);

      const resumeSlotEl = win.document.createElement("div");
      const host = win.document.createElement("div");
      win.document.body.append(header, mobileBar, article, resumeSlotEl, host);

      (win.document as unknown as { elementsFromPoint?: (x: number, y: number) => unknown[] }).elementsFromPoint =
        () => [p, view, article];

      const resumeSlot = { current: resumeSlotEl as unknown as HTMLDivElement };
      const root = createRoot(host as unknown as Element);

      await act(async () => {
        root.render(
          createElement(ReadingProgress, {
            book: "math",
            chapter: "ch2",
            account: "acct-1",
            resumeSlot,
          }),
        );
      });

      // Scroll to p (top = 122px) -> triggers initial throttled capture, then nudge +24px and
      // immediately navigate away (pathname changes before 120ms trailing capture fires).
      await act(async () => {
        setScrollY(4478);
        win.dispatchEvent(new win.Event("scroll"));
        await new Promise((r) => setTimeout(r, 20));
        setScrollY(4502);
        win.dispatchEvent(new win.Event("scroll"));
        await new Promise((r) => setTimeout(r, 20));
      });

      // Simulate route pathname already switched before ReadingProgress unmounts.
      win.history.replaceState(null, "", "/books/math/ch3/");
      await act(async () => {
        root.unmount();
        await new Promise((r) => setTimeout(r, 20));
      });

      const saved = readSavedPosition(positionKey("acct-1", "math", "ch2"));
      const progressWrite = [...posted].reverse().find((item) => item.action === "progress");
      assert.ok(saved, "fast unmount must still persist the re-stamped paragraph anchor");
      assert.ok(progressWrite, "fast unmount must still flush reading progress");
      assert.equal(saved.observedAt, progressWrite.observedAt);
      assert.equal(saved.offset, 122 - 24); // shifted exactly by +24px scroll delta

      // Return to ch2 with server clock having clamped observedAt down by 2000ms, and
      // images/content-visibility above p having expanded pDocY by +600px!
      win.history.replaceState(null, "", "/books/math/ch2/");
      setScrollY(0);
      pDocY = 5200;
      articleHeight = 11200;
      const clampedEntry = {
        book: "math",
        chapter: "ch2",
        resume: progressWrite.resume as number,
        furthest: progressWrite.furthest as number,
        observedAt: (progressWrite.observedAt as number) - 2000,
        lastReadAt: (progressWrite.lastReadAt as number) - 2000,
      };

      const root2 = createRoot(host as unknown as Element);
      await act(async () => {
        root2.render(
          createElement(ReadingProgress, {
            book: "math",
            chapter: "ch2",
            account: "acct-1",
            entry: clampedEntry,
            resumeSlot,
          }),
        );
      });

      const button = resumeSlotEl.querySelector(".chapter-position-action") as unknown as HTMLButtonElement | null;
      assert.ok(button, "resume button should render in resumeSlot");
      await act(async () => {
        button.click();
        await new Promise((r) => setTimeout(r, 150));
      });

      // Must land on exact paragraph position (pDocY 5200 - restored top 98 = 5102),
      // NOT the shifted percentage (~5078 or stale offset).
      assert.equal(getScrollY(), 5200 - (122 - 24));

      await act(async () => {
        root2.unmount();
      });
    } finally {
      (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = prevAct;
      globalThis.fetch = prevFetch;
      Object.assign(globalThis, {
        history: prevHistory,
        location: prevLocation,
      });
    }
  }));
