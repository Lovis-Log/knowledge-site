import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";

const hooks = registerHooks({
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, {get: (_, key) => key});" };
    }
    if (/\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default {};" };
    }
    if (/[\\/]node_modules[\\/]next[\\/]navigation\.js$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: `export function usePathname(){ return "/library/"; }`,
      };
    }
    if (/[\\/]node_modules[\\/]next[\\/]link\.js$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: `
          import { createElement } from "react";
          export default function Link({ href, children, prefetch, scroll, replace, onNavigate, ...rest }) {
            return createElement("a", { href, ...rest }, children);
          }
        `,
      };
    }
    if (/[\\/]node_modules[\\/]next[\\/]dynamic\.js$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: `export default function dynamic(){ return function Dynamic(){ return null; }; }`,
      };
    }
    return next(url, context);
  },
});
const [{ FavoritesView }, { Submissions }, { SubmissionDialog }] = await Promise.all([
  import("../../components/favorites"),
  import("../../components/submissions"),
  import("../../components/submission-dialog"),
]);
hooks.deregister();

function json(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

async function withDom(
  run: (
    window: Window,
    render: (node: ReactNode) => Promise<void>,
    flush: () => Promise<void>,
  ) => Promise<void>,
) {
  const window = new Window({ url: "https://lovismind.example/favorites/" });
  const globals = {
    window, document: window.document, location: window.location, HTMLElement: window.HTMLElement,
    MutationObserver: window.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  const container = window.document.createElement("main");
  window.document.body.append(container);
  const root = createRoot(container as unknown as HTMLElement);
  const flush = async () => {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
  };
  try {
    await run(window, (node) => act(async () => root.render(node)), flush);
  } finally {
    await act(async () => root.unmount());
    await window.close();
    for (const [key, original] of previous) {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

test("favorites collapse-all icon collapses groups, restores them, and keeps category filters working", async () => {
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") {
      return json({ items: [{
        book: "unknown-book", chapter: "", href: "/books/unknown-book/",
        title: { zh: "测试书", en: "Test book" },
      }] });
    }
    if (url.startsWith("/api/favorite-cards")) return json({ account: "u1", items: [] });
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(FavoritesView, { shelves: [] }));
      await flush();
      const { document } = window;

      const collapse = document.querySelector('button[aria-label="Collapse all"]') as unknown as HTMLButtonElement;
      assert.ok(collapse, "collapse-all button should exist");
      assert.equal(collapse.getAttribute("data-ui-aria-zh"), "全部收起");
      assert.equal(collapse.textContent?.trim(), "", "collapse-all should be icon-only");
      assert.equal(collapse.querySelector("svg")?.getAttribute("aria-hidden"), "true");
      assert.equal(collapse.getAttribute("aria-disabled"), "false");

      const group = document.querySelector('button[aria-expanded]') as unknown as HTMLButtonElement;
      assert.equal(group.getAttribute("aria-expanded"), "true");

      await act(async () => { collapse.click(); });
      await flush();
      assert.equal(group.getAttribute("aria-expanded"), "false");
      assert.equal(collapse.getAttribute("aria-disabled"), "true");

      await act(async () => { group.click(); });
      await flush();
      assert.equal(group.getAttribute("aria-expanded"), "true");
      assert.equal(collapse.getAttribute("aria-disabled"), "false");

      const filters = [...document.querySelectorAll('button[aria-pressed]')] as unknown as HTMLButtonElement[];
      const books = filters.find((button) => button.textContent?.includes("书籍"))!;
      assert.ok(books);
      await act(async () => { books.click(); });
      await flush();
      assert.equal(books.getAttribute("aria-pressed"), "true");
      assert.equal(document.querySelector('button[aria-expanded]')?.getAttribute("aria-expanded"), "true");
      assert.equal(
        document.querySelector('button[aria-label="Collapse all"]')?.getAttribute("aria-disabled"),
        "false",
      );
      assert.ok(document.body.textContent?.includes("unknown-book"));

      const articles = [...document.querySelectorAll('button[aria-pressed]')]
        .find((button) => button.textContent?.includes("文章")) as unknown as HTMLButtonElement;
      await act(async () => { articles.click(); });
      await flush();
      assert.ok(document.body.textContent?.includes("暂无收藏"));
      assert.equal(
        document.querySelector('button[aria-label="Collapse all"]')?.getAttribute("aria-disabled"),
        "true",
      );

      const all = filters.find((button) => button.textContent?.includes("全部"))!;
      await act(async () => { all.click(); });
      await flush();
      assert.equal(document.querySelector('button[aria-expanded]')?.getAttribute("aria-expanded"), "true");
      assert.equal(
        document.querySelector('button[aria-label="Collapse all"]')?.getAttribute("aria-disabled"),
        "false",
      );
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("member submissions start collapsed with a smooth disclosure, while admin lists stay open", async () => {
  const item = {
    id: 1, title: "测试投稿", summary: "", message: "投稿正文", url: "",
    status: "pending", note: "", source: "submission", version: 1, created_at: 1766700000,
  };
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.startsWith("/api/submissions")) return json({ items: [item], next: null });
    if (url.startsWith("/api/admin/submissions")) return json({ items: [item], next: null });
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(Submissions, { account: "u1", available: true }));
      await flush();
      const { document } = window;

      const textarea = document.getElementById("submission-message") as unknown as HTMLTextAreaElement;
      assert.equal(textarea.getAttribute("rows"), "6");
      const toggle = document.querySelector('[aria-controls="submission-list-body"]') as unknown as HTMLButtonElement;
      assert.ok(toggle);
      assert.equal(toggle.getAttribute("aria-expanded"), "false");
      const body = document.getElementById("submission-list-body")!;
      assert.equal(body.getAttribute("data-open"), "false");
      assert.equal(body.hasAttribute("inert"), true);
      assert.ok(body.textContent?.includes("测试投稿"));
      assert.ok(document.body.textContent?.includes("上一页"));

      await act(async () => { toggle.click(); });
      await flush();
      assert.equal(toggle.getAttribute("aria-expanded"), "true");
      assert.equal(body.getAttribute("data-open"), "true");
      assert.equal(body.hasAttribute("inert"), false);

      await act(async () => { toggle.click(); });
      await flush();
      assert.equal(toggle.getAttribute("aria-expanded"), "false");
      assert.equal(body.hasAttribute("inert"), true);
    });

    await withDom(async (window, render, flush) => {
      await render(createElement(Submissions, { mode: "submissions" }));
      await flush();
      const { document } = window;
      const toggle = document.querySelector('[aria-controls="submission-list-body"]') as unknown as HTMLButtonElement;
      assert.equal(toggle.getAttribute("aria-expanded"), "true");
      assert.equal(document.getElementById("submission-list-body")!.hasAttribute("inert"), false);
      assert.ok(toggle.textContent?.includes("全部投稿"));
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("submission entry tooltip and accessible name read 投稿与反馈", async () => {
  await withDom(async (window, render, flush) => {
    await render(createElement(SubmissionDialog, {
      account: "u1", verified: true, ready: true, lookupError: "", onRetry: () => {},
    }));
    await flush();
    const trigger = window.document.querySelector('button[aria-haspopup="dialog"]');
    assert.ok(trigger);
    assert.equal(trigger.getAttribute("aria-label"), "Submissions & feedback");
    assert.equal(trigger.getAttribute("data-ui-aria-zh"), "投稿与反馈");
    assert.ok(trigger.textContent?.includes("投稿与反馈"));
    assert.ok(trigger.textContent?.includes("Submissions & feedback"));
  });
});
