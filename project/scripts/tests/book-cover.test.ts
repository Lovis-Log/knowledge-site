import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Window, type HTMLImageElement as DomImage } from "happy-dom";
import { BookCover } from "../../components/book-cover";
import type { Book } from "../../content/types";

function bookWithCover(slug: string, coverImage?: string): Book {
  return {
    slug,
    title: "Test Book",
    description: "",
    chapters: [],
    displayTitle: { zh: "测试书", en: "Test Book" },
    ...(coverImage ? { coverImage } : {}),
  } as unknown as Book;
}

async function withDom(
  run: (window: Window, render: (node: ReactNode) => Promise<void>) => Promise<void>,
) {
  const window = new Window({ url: "https://lovismind.example/library/" });
  // happy-dom reports failed/empty images as complete with naturalWidth 0, which
  // would trigger the pre-hydration error path on first mount. Keep images
  // pending until a test dispatches an error event.
  Object.defineProperty(window.HTMLImageElement.prototype, "complete", {
    configurable: true,
    get() { return false; },
  });
  const globals = {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  const container = window.document.createElement("main");
  window.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  const render = (node: ReactNode) => act(async () => root.render(node));
  try {
    await run(window, render);
  } finally {
    await act(async () => root.unmount());
    await window.close();
    for (const [key, original] of previous) {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

test("responsive cover thumbnails retry once, then fall back to the full image and local art", async () => {
  await withDom(async (window, render) => {
    const { document } = window;
    const book = bookWithCover("finance-test", "/covers/editorial-news.webp");
    await render(createElement(BookCover, { book }));

    const first = document.querySelector<DomImage>(".book-cover__img");
    assert.ok(first);
    assert.equal(first.getAttribute("src"), "/covers/editorial-news-240.webp");
    assert.equal(
      first.getAttribute("srcset"),
      "/covers/editorial-news-240.webp 240w, /covers/editorial-news-480.webp 480w",
    );
    assert.equal(first.getAttribute("sizes"), "(max-width: 767px) calc((100vw - 56px) * 0.34), (max-width: 1023px) calc(19vw - 27px), 195px");
    assert.equal(first.getAttribute("loading"), "lazy");
    assert.equal(document.querySelector(".book-cover__plate--fallback"), null);

    // First failure: remount the responsive thumbnail once.
    await act(async () => { first.dispatchEvent(new window.Event("error")); });
    const retried = document.querySelector<DomImage>(".book-cover__img");
    assert.ok(retried);
    assert.notEqual(retried, first);
    assert.equal(retried.getAttribute("src"), "/covers/editorial-news-240.webp");
    assert.match(retried.getAttribute("srcset") ?? "", /editorial-news-480\.webp 480w$/);

    // Second failure: request the original illustration without srcset.
    await act(async () => { retried.dispatchEvent(new window.Event("error")); });
    const full = document.querySelector<DomImage>(".book-cover__img");
    assert.ok(full);
    assert.equal(full.getAttribute("src"), "/covers/editorial-news.webp");
    assert.equal(full.hasAttribute("srcset"), false);
    assert.equal(full.hasAttribute("sizes"), false);
    assert.equal(document.querySelector(".book-cover__plate--fallback"), null);

    // Final failure: keep the local vector art inside the paper plate.
    await act(async () => { full.dispatchEvent(new window.Event("error")); });
    assert.equal(document.querySelector(".book-cover__img"), null);
    assert.ok(document.querySelector(".book-cover__art"));
    assert.ok(document.querySelector(".book-cover__plate--fallback"));
  });
});

test("an unregistered cover source skips thumbnails and falls back to local art on failure", async () => {
  await withDom(async (window, render) => {
    const { document } = window;
    const book = bookWithCover("plain-cover", "/covers/custom-cover.webp");
    await render(createElement(BookCover, { book, size: "sm", priority: true }));

    const image = document.querySelector<DomImage>(".book-cover__img");
    assert.ok(image);
    assert.equal(image.getAttribute("src"), "/covers/custom-cover.webp");
    assert.equal(image.hasAttribute("srcset"), false);
    assert.equal(image.getAttribute("loading"), "eager");
    assert.equal(image.getAttribute("fetchpriority"), "high");

    await act(async () => { image.dispatchEvent(new window.Event("error")); });
    assert.equal(document.querySelector(".book-cover__img"), null);
    assert.ok(document.querySelector(".book-cover__art"));
    assert.ok(document.querySelector(".book-cover__plate--fallback"));
  });
});
