import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import fc from "fast-check";
import { Window, type HTMLButtonElement as DomButton } from "happy-dom";

const css = registerHooks({
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, {get: (_, key) => key});" };
    }
    return next(url, context);
  },
});
const [{ AuthModal }, { LandingStory }, { LandingAuth }, { landingCopy, landingQuestions, landingScenes }] = await Promise.all([
  import("../../components/landing/auth-modal"),
  import("../../components/landing/landing-story"),
  import("../../components/landing/auth-entry"),
  import("../../components/landing/landing-copy"),
]);
css.deregister();

async function withDom(run: (window: Window, render: (node: ReactNode) => Promise<void>) => Promise<void>) {
  const window = new Window({ url: "https://lovismind.example/" });
  Object.defineProperty(window.document, "fonts", { value: { ready: Promise.resolve() } });
  const globals = {
    window, document: window.document, location: window.location, HTMLElement: window.HTMLElement,
    MutationObserver: window.MutationObserver, matchMedia: window.matchMedia.bind(window), IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  const container = window.document.createElement("main");
  window.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  try {
    await run(window, (node) => act(async () => root.render(node)));
  } finally {
    await act(async () => root.unmount());
    await window.close();
    for (const [key, original] of previous) {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

test("reading examples follow language and theme without losing the mobile crop", async () => {
  await withDom(async (window, render) => {
    const { document } = window;
    const html = document.documentElement;
    html.dataset.uiLang = "en";
    html.dataset.theme = "light";
    await render(createElement(LandingStory, { paused: true }));
    for (const [lang, theme] of [["zh", "light"], ["zh", "dark"], ["en", "dark"], ["en", "light"]]) {
      await act(async () => {
        html.dataset.uiLang = lang;
        html.dataset.theme = theme;
        await new Promise(resolve => setTimeout(resolve, 5));
      });
      const pictures = document.querySelectorAll("picture");
      assert.equal(pictures.length, 4);
      for (const [index, name] of ["shelf", "read", "mark", "panel"].entries()) {
        const picture = pictures[index];
        const desktop = picture.querySelector('source[media="all"]') ?? picture.querySelector("img");
        const mobile = picture.querySelector('source[media="(max-width: 760px)"]');
        assert.equal(desktop?.getAttribute(desktop.tagName === "IMG" ? "src" : "srcset"), `/images/landing/${name}-${lang}-${theme}.webp`);
        assert.equal(mobile?.getAttribute("srcset"), `/images/landing/${name}-sm-${lang}-${theme}.webp`);
      }
    }
  });
});

test("closing the real auth dialog restores focus by every dismissal route", async () => {
  await fc.assert(fc.asyncProperty(
    fc.constantFrom("login", "register"), fc.constantFrom("escape", "close", "backdrop"), fc.boolean(),
    async (view, dismiss, removeTrigger) => withDom(async (window, render) => {
      const { document } = window;
      const trigger = document.createElement("button");
      const fallback = document.createElement("a");
      fallback.id = "landing-account-entry";
      fallback.href = "/library/";
      document.body.append(trigger, fallback);
      trigger.focus();
      function Example() {
        const [open, setOpen] = useState(true);
        return open ? createElement(AuthModal, {
          view, returnFocusTo: trigger as unknown as HTMLElement, onClose: () => setOpen(false),
        }) : null;
      }
      await render(createElement(Example));
      const dialog = document.querySelector('[role="dialog"]')!;
      assert.ok(dialog);
      assert.equal(document.activeElement, dialog.querySelector(".authClose"));
      if (removeTrigger) trigger.remove();
      await act(async () => {
        if (dismiss === "escape") document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
        else if (dismiss === "close") dialog.querySelector<DomButton>(".authClose")!.click();
        else dialog.parentElement!.dispatchEvent(new window.MouseEvent("mousedown", { bubbles: true }));
      });
      assert.equal(document.querySelector('[role="dialog"]'), null);
      assert.equal(document.activeElement, removeTrigger ? fallback : trigger);
      assert.ok(!document.documentElement.classList.contains("lm-modal-open"));
    }),
  ), { numRuns: 24 });
});

test("the story stays readable while animation modules are pending and when they fail", async () => {
  await fc.assert(fc.asyncProperty(fc.boolean(), fc.boolean(), fc.boolean(), fc.boolean(), async (paused, reduced, spacious, anchored) =>
    withDom(async (window, render) => {
      if (anchored) window.location.hash = "vault-preview";
      const media = (query: string) => Object.assign(new window.EventTarget(), {
        matches: query.includes("prefers-reduced-motion") ? reduced : spacious,
      });
      Object.defineProperty(globalThis, "matchMedia", { configurable: true, value: media });
      let approach = () => {};
      class Observer {
        constructor(callback: IntersectionObserverCallback) {
          approach = () => callback([{ isIntersecting: true }] as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
        }
        observe() {}
        disconnect() {}
      }
      Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: Observer });
      let starts = 0;
      let rejectMotion: (error: Error) => void = () => {};
      const loadMotion = () => {
        starts++;
        return new Promise<never>((_, reject) => { rejectMotion = reject; });
      };
      try {
        await render(createElement(LandingStory, { paused, loadMotion }));
        const assertStatic = () => {
          assert.equal(window.document.querySelector("#vault-preview")?.getAttribute("data-animated"), "false");
          assert.equal(window.document.querySelectorAll("#vault-preview article").length, 3);
        };
        assertStatic();
        const active = !paused && !reduced && spacious;
        assert.equal(starts, Number(anchored && active));
        await act(async () => approach());
        assert.equal(starts, Number(active));
        await act(async () => rejectMotion(new Error("animation module unavailable")));
        assertStatic();
      } finally {
        Reflect.deleteProperty(globalThis, "matchMedia");
        Reflect.deleteProperty(globalThis, "IntersectionObserver");
      }
    }),
  ), { numRuns: 16 });
});

test("failed or pending account chunks offer a direct page with the original destination", async () => {
  await fc.assert(fc.asyncProperty(
    fc.constantFrom("login", "register"), fc.constantFrom(undefined, "/library/", "/books/book/?a=1#章"), fc.boolean(),
    async (view, next, fail) => withDom(async (window, render) => {
      const { document } = window;
      const trigger = document.createElement("button");
      document.body.append(trigger);
      let rejectModal: (error: Error) => void = () => {};
      const loadModal = () => new Promise<never>((_, reject) => { rejectModal = reject; });
      function Example() {
        const [open, setOpen] = useState(true);
        return open ? createElement(LandingAuth, {
          view, next, loadModal, returnFocusTo: trigger as unknown as HTMLElement, onClose: () => setOpen(false),
        }) : null;
      }
      await render(createElement(Example));
      if (fail) await act(async () => rejectModal(new Error("account chunk unavailable")));
      const fallback = document.querySelector(".authFallback")!;
      const destination = new URL(fallback.querySelector("a")!.href);
      assert.equal(destination.pathname, `/${view}/`);
      assert.equal(destination.searchParams.get("next"), next ?? null);
      assert.match(fallback.querySelector("[role=status]")!.textContent, fail ? /could not load/ : /Opening account/);
      await act(async () => document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" })));
      assert.equal(document.querySelector(".authFallback"), null);
      assert.equal(document.activeElement, trigger);
    }),
  ), { numRuns: 14 });
});

test("landing page keeps trimmed copy without filler subtitles and highlights the sharing line", async () => {
  const keys = Object.keys(landingCopy);
  for (const removed of ["heroDescription", "storyDescription", "collectionDescription", "closingDescription"]) {
    assert.equal(keys.includes(removed), false, `${removed} should stay removed`);
  }
  assert.doesNotMatch(landingScenes[0].description.zh, /既可以从头系统学习|也可以直接翻到想了解的部分/);
  assert.doesNotMatch(landingScenes[0].description.en, /start from the beginning|jump directly to a topic/i);
  assert.equal(landingQuestions.length, 3);
  assert.match(landingQuestions[1].answer.zh, /AI/);
  assert.match(landingQuestions[1].answer.en, /AI/);
  for (const q of landingQuestions) {
    assert.doesNotMatch(q.question.zh, /我的阅读记录和批注会公开吗|如何进入书库/);
  }
  const pageSrc = await readFile(new URL("../../components/landing/landing-page.tsx", import.meta.url), "utf8");
  const headerBlock = pageSrc.slice(pageSrc.indexOf("<header"), pageSrc.indexOf("</header>"));
  assert.doesNotMatch(headerBlock, /brandDescription|个人知识库|Personal knowledge/);
  assert.match(pageSrc, /<strong><UiText zh="分享给志同道合的朋友"/);
  assert.doesNotMatch(pageSrc, /heroStageNote|heroDescription|collectionDescription|closingDescription|学过的知识会渐渐淡忘|简洁的版面，顺手的阅读工具/);
  const cssSrc = await readFile(new URL("../../components/landing/landing-redesign.module.css", import.meta.url), "utf8");
  assert.match(cssSrc, /\.reflectionCopy strong\s*\{[^}]*font-weight:\s*700[^}]*color:\s*var\(--lm-gold-deep\)/s);
  assert.match(cssSrc, /data-theme="dark"\]\)\s+\.reflectionCopy strong\s*\{[^}]*color:\s*var\(--lm-gold\)/s);
});

test("global ElasticGrid stays active on the landing page instead of being suspended on /", async () => {
  const gridSrc = await readFile(new URL("../../components/elastic-grid.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(gridSrc, /pathname\s*===\s*["']\/["']/);
  assert.doesNotMatch(gridSrc, /\bsuspended\b/);
});
