import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import {
  LEAD_IN_MAX_PX,
  planSmartJump,
  READING_JUMP_DONE_EVENT,
  smartScroll,
  isReadingJumping,
} from "../../lib/reading-scroll";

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
