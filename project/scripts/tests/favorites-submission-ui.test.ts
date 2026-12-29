import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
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
const [{ FavoritesView }, { AnnotationsView }, { Submissions }, { SubmissionDialog }, { MobileContents }] = await Promise.all([
  import("../../components/favorites"),
  import("../../components/annotations"),
  import("../../components/submissions"),
  import("../../components/submission-dialog"),
  import("../../components/mobile-contents"),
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
  const { createRoot } = await import("react-dom/client");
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

test("favorites folds books by default and expand/collapse-all matches annotations while keeping filters working", async () => {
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

      const toggleAll = () =>
        document.querySelector('button[aria-label="Collapse all"], button[aria-label="Expand all"]') as unknown as HTMLButtonElement;
      const expandedButtons = () =>
        [...document.querySelectorAll('button[aria-expanded]')]
          .filter((btn) => !btn.textContent?.includes("查看题目") && !btn.textContent?.includes("收起题目")) as unknown as HTMLButtonElement[];
      assert.ok(toggleAll(), "toggle-all button should exist");
      assert.equal(toggleAll().getAttribute("aria-label"), "Expand all");
      assert.equal(toggleAll().getAttribute("data-ui-aria-zh"), "全部展开");
      assert.equal(toggleAll().textContent?.trim(), "", "toggle-all should be icon-only");
      assert.equal(toggleAll().querySelector("svg")?.getAttribute("aria-hidden"), "true");
      assert.equal(toggleAll().getAttribute("aria-disabled"), "false");

      // Categories start open, individual books start collapsed.
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "false"]);

      await act(async () => { toggleAll().click(); });
      await flush();
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "true"]);
      assert.equal(toggleAll().getAttribute("aria-label"), "Collapse all");
      assert.equal(toggleAll().getAttribute("data-ui-aria-zh"), "全部收起");
      assert.ok(document.body.textContent?.includes("测试书"));

      // Collapse all only closes books and leaves the category open.
      await act(async () => { toggleAll().click(); });
      await flush();
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "false"]);
      assert.equal(toggleAll().getAttribute("aria-label"), "Expand all");

      const filters = [...document.querySelectorAll('button[aria-pressed]')] as unknown as HTMLButtonElement[];
      const books = filters.find((button) => button.textContent?.includes("书籍"))!;
      assert.ok(books);
      await act(async () => { books.click(); });
      await flush();
      assert.equal(books.getAttribute("aria-pressed"), "true");
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "false"]);
      assert.equal(toggleAll().getAttribute("aria-disabled"), "false");
      assert.ok(document.body.textContent?.includes("测试书"));

      const articles = [...document.querySelectorAll('button[aria-pressed]')]
        .find((button) => button.textContent?.includes("文章")) as unknown as HTMLButtonElement;
      await act(async () => { articles.click(); });
      await flush();
      assert.ok(document.body.textContent?.includes("暂无收藏"));
      assert.equal(toggleAll().getAttribute("aria-disabled"), "true");

      const all = filters.find((button) => button.textContent?.includes("全部"))!;
      await act(async () => { all.click(); });
      await flush();
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "false"]);
      assert.equal(toggleAll().getAttribute("aria-disabled"), "false");

      // Searching expands the matching book automatically.
      const search = document.querySelector('input[type="search"]') as unknown as HTMLInputElement;
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(search, "测试");
        search.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
      });
      await flush();
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "true"]);
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("favorites folds chapters inside each book like annotations and unifies saved articles with saved cards", async () => {
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") {
      return json({
        items: [
          {
            book: "unknown-book",
            chapter: "01-limits",
            href: "/books/unknown-book/01-limits/",
            title: { zh: "极限与连续", en: "Limits" },
          },
          {
            book: "unknown-book",
            chapter: "03-integrals",
            href: "/books/unknown-book/03-integrals/",
            title: { zh: "定积分", en: "Definite integrals" },
          },
        ],
      });
    }
    if (url.startsWith("/api/favorite-cards")) {
      return json({
        account: "u1",
        items: [
          {
            book: "unknown-book",
            chapter: "01-limits",
            cardKey: "card-1",
            cardKind: "key",
            cardTitle: "夹逼准则",
            excerpt: "摘要一",
            createdAt: 1,
            available: true,
            chapterTitle: { zh: "极限与连续", en: "Limits" },
            href: "/books/unknown-book/01-limits/#card-1",
          },
          {
            book: "unknown-book",
            chapter: "02-derivatives",
            cardKey: "card-2",
            cardKind: "question",
            cardTitle: "求导练习",
            excerpt: "摘要二",
            createdAt: 2,
            available: true,
            chapterTitle: { zh: "导数与微分", en: "Derivatives" },
            href: "/books/unknown-book/02-derivatives/#card-2",
          },
        ],
      });
    }
    if (url.startsWith("/api/content/chapters/")) {
      return json({
        slug: "01-limits",
        number: 1,
        updatedAt: "2026-01-01",
        sources: [],
        versions: { zh: { title: "极限与连续", body: "## limits\n\n> **关键结论**：夹逼准则。" } },
      });
    }
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(FavoritesView, { shelves: [] }));
      await flush();
      const { document } = window;

      const toggleAll = () =>
        document.querySelector('button[aria-label="Collapse all"], button[aria-label="Expand all"]') as unknown as HTMLButtonElement;
      const expandedButtons = () =>
        [...document.querySelectorAll('button[aria-expanded]')]
          .filter((btn) => !btn.textContent?.includes("查看题目") && !btn.textContent?.includes("收起题目")) as unknown as HTMLButtonElement[];

      // Category open, Book collapsed, 2 chapters with cards/questions collapsed (03-integrals is article-only direct row).
      assert.deepEqual(
        expandedButtons().map((btn) => btn.getAttribute("aria-expanded")),
        ["true", "false", "false", "false"],
      );

      // Chapter 01 has both saved article and card -> chapter header exposes direct article link + independent unstar.
      const articleHeaderLink = document.querySelector('a[href="/books/unknown-book/01-limits/"]');
      assert.ok(articleHeaderLink, "chapter with both saved article and card should expose article link on chapter header");
      assert.ok(articleHeaderLink.textContent?.includes("文章"));
      // Article-only chapter 03 stays a 1-click row without an extra fold toggle.
      const articleOnlyLink = document.querySelector('a[href="/books/unknown-book/03-integrals/"]');
      assert.ok(articleOnlyLink);
      assert.ok(articleOnlyLink.textContent?.includes("定积分"));

      // Expand all opens Category + Book + both foldable chapters.
      await act(async () => { toggleAll().click(); });
      await flush();
      assert.deepEqual(
        expandedButtons().map((btn) => btn.getAttribute("aria-expanded")),
        ["true", "true", "true", "true"],
      );

      // Collapse all closes Book + both chapters while leaving Category open.
      await act(async () => { toggleAll().click(); });
      await flush();
      assert.deepEqual(
        expandedButtons().map((btn) => btn.getAttribute("aria-expanded")),
        ["true", "false", "false", "false"],
      );

      // Searching for a question auto-expands the matching Book and Chapter.
      const search = document.querySelector('input[type="search"]') as unknown as HTMLInputElement;
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(search, "求导练习");
        search.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
      });
      await flush();
      assert.deepEqual(
        expandedButtons().map((btn) => btn.getAttribute("aria-expanded")),
        ["true", "true", "true"],
      );
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("annotations expand/collapse-all opens categories, books and articles, then collapses books and articles while keeping categories open", async () => {
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.startsWith("/api/reading-annotations/all")) {
      return json({
        account: "u1",
        next: null,
        items: [{
          id: "n1",
          book: "unknown-book",
          chapter: "01-intro",
          title: "关键结论",
          excerpt: "原文摘录",
          markdown: "我的笔记",
          revision: 1,
          updatedAt: 1766700000000,
          start: 0,
          article: { zh: "第一章", en: "Chapter 1" },
          href: "/books/unknown-book/01-intro/",
        }],
      });
    }
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(AnnotationsView, { shelves: [] }));
      await flush();
      const { document } = window;

      const toggleAll = () =>
        document.querySelector('button[aria-label="Collapse all"], button[aria-label="Expand all"]') as unknown as HTMLButtonElement;
      const expandedButtons = () =>
        [...document.querySelectorAll('button[aria-expanded]')]
          .filter((btn) => !btn.textContent?.includes("查看题目") && !btn.textContent?.includes("收起题目")) as unknown as HTMLButtonElement[];

      // Default: category open, book & article closed -> button offers Expand all.
      assert.equal(toggleAll().getAttribute("aria-label"), "Expand all");
      assert.equal(toggleAll().getAttribute("data-ui-aria-zh"), "全部展开");
      assert.equal(toggleAll().getAttribute("aria-disabled"), "false");
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "false", "false"]);

      // Manually collapse category first, then click Expand all -> category, book & article all open.
      await act(async () => { expandedButtons()[0].click(); });
      await flush();
      assert.equal(expandedButtons()[0].getAttribute("aria-expanded"), "false");

      await act(async () => { toggleAll().click(); });
      await flush();
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "true", "true"]);
      assert.equal(toggleAll().getAttribute("aria-label"), "Collapse all");
      assert.equal(toggleAll().getAttribute("data-ui-aria-zh"), "全部收起");

      // Click Collapse all -> books & articles collapse, category remains open.
      await act(async () => { toggleAll().click(); });
      await flush();
      assert.deepEqual(expandedButtons().map((btn) => btn.getAttribute("aria-expanded")), ["true", "false", "false"]);
      assert.equal(toggleAll().getAttribute("aria-label"), "Expand all");
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("mobile directory defaults to expanding only the current chapter and allows expanding other chapters and searching all sections", async () => {
  const book = {
    slug: "test-book",
    title: "测试书",
    displayTitle: { zh: "测试书", en: "Test Book" },
    description: "",
    category: "campus-courses",
    updatedAt: "2026-12-26",
    chapters: [],
  } as any;
  const directory = [
    {
      slug: "01-limits",
      number: "01",
      zh: "极限与连续",
      en: "Limits",
      sections: { zh: [{ id: "zh-eps", text: "ε-δ 定义", depth: 2 as const }] },
    },
    {
      slug: "02-derivatives",
      number: "02",
      zh: "导数与微分",
      en: "Derivatives",
      sections: { zh: [{ id: "zh-chain", text: "链式法则", depth: 2 as const }] },
    },
  ];
  const outline = {
    langs: ["zh" as const],
    bilingual: false,
    hasTranslation: false,
    tocs: [{ lang: "zh" as const, items: [{ id: "zh-chain", text: "链式法则", html: "链式法则", depth: 2 as const }] }],
    translationToc: [],
  };
  await withDom(async (window, render, flush) => {
    const media = (query: string) => Object.assign(new window.EventTarget(), {
      matches: !query.includes("prefers-reduced-motion"),
      addEventListener() {},
      removeEventListener() {},
    });
    Object.defineProperty(globalThis, "matchMedia", { configurable: true, value: media });
    const dialogProto = window.HTMLDialogElement.prototype as unknown as {
      showModal?: () => void;
      close?: () => void;
    };
    if (!dialogProto.showModal) dialogProto.showModal = function showModal() { (this as unknown as HTMLElement).setAttribute("open", ""); };
    if (!dialogProto.close) dialogProto.close = function close() { (this as unknown as HTMLElement).removeAttribute("open"); };
    try {
      await render(createElement(MobileContents, { book, chapter: "02-derivatives", directory, outline }));
      await flush();
      const trigger = window.document.querySelector(".mobile-directory-trigger") as unknown as HTMLButtonElement;
      await act(async () => { trigger.click(); });
      await flush();

      const toggles = [...window.document.querySelectorAll(".mobile-directory-toggle")] as unknown as HTMLButtonElement[];
      assert.equal(toggles.length, 2);
      assert.equal(toggles[0].getAttribute("aria-expanded"), "false");
      assert.equal(toggles[1].getAttribute("aria-expanded"), "true");
      assert.equal(
        window.document.querySelector('a[href="/books/test-book/01-limits/#zh-eps"]'),
        null,
        "collapsed chapter sections should be lazy-mounted",
      );

      // Expanding chapter 01 reveals its subsection link pointing directly to chapter#id.
      await act(async () => { toggles[0].click(); });
      await flush();
      assert.equal(toggles[0].getAttribute("aria-expanded"), "true");
      const crossLink = window.document.querySelector('a[href="/books/test-book/01-limits/#zh-eps"]');
      assert.ok(crossLink, "other chapter subsection link should include chapter path and anchor");

      // Collapsing chapter 01 hides it again.
      await act(async () => { toggles[0].click(); });
      await flush();
      assert.equal(toggles[0].getAttribute("aria-expanded"), "false");

      // Searching for a section in another chapter auto-expands that chapter.
      const search = window.document.querySelector('input[type="search"]') as unknown as HTMLInputElement;
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(search, "ε-δ");
        search.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
      });
      await flush();
      const matchedToggle = window.document.querySelector(".mobile-directory-toggle") as unknown as HTMLButtonElement;
      assert.equal(matchedToggle.getAttribute("aria-expanded"), "true");
      assert.ok(window.document.querySelector('a[href="/books/test-book/01-limits/#zh-eps"]'));

      // Clicking close animates the sheet out smoothly with two explicit keyframes before closing.
      const sheet = window.document.querySelector("dialog.mobile-directory") as unknown as HTMLElement;
      let capturedFrames: Keyframe[] | undefined;
      let finishExit!: () => void;
      sheet.animate = ((frames: Keyframe[]) => {
        capturedFrames = frames;
        return {
          playState: "running",
          finish() {},
          finished: new Promise<void>((resolve) => { finishExit = resolve; }),
        } as unknown as Animation;
      }) as typeof sheet.animate;
      const closeBtn = window.document.querySelector('button[aria-label="Close contents"]') as unknown as HTMLButtonElement;
      await act(async () => { closeBtn.click(); });
      await flush();
      assert.equal(sheet.hasAttribute("data-closing"), true);
      assert.equal(capturedFrames?.length, 2, "sheet exit should provide explicit start and end keyframes");
      assert.ok(window.document.querySelector("dialog.mobile-directory"), "dialog stays mounted until exit finishes");
      await act(async () => { finishExit(); });
      await flush();
      assert.equal(window.document.querySelector("dialog.mobile-directory"), null);
    } finally {
      Reflect.deleteProperty(globalThis, "matchMedia");
    }
  });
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
      assert.equal(document.body.textContent?.includes("上一页"), false);
      assert.equal(document.body.textContent?.includes("下一页"), false);
      assert.ok(document.querySelector("[data-submissions-scroll]"), "member list should render a scroll container");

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
      assert.ok(document.body.textContent?.includes("上一页"));
      assert.ok(document.body.textContent?.includes("下一页"));
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("member submissions scroll to load more without paging buttons and keep empty state button-free", async () => {
  const makeItem = (id: number, title: string) => ({
    id, title, summary: "", message: `正文 ${id}`, url: "",
    status: "pending", note: "", source: "submission", version: 1, created_at: 1766700000,
  });
  const requests: string[] = [];
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (!url.startsWith("/api/submissions")) throw new Error(`unexpected request ${url}`);
    requests.push(url);
    if (url.includes("before=2")) return json({ items: [makeItem(1, "第二页投稿")], next: null });
    return json({ items: [makeItem(3, "第一页投稿 A"), makeItem(2, "第一页投稿 B")], next: 2 });
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(Submissions, { account: "u1", available: true }));
      await flush();
      const { document } = window;
      const toggle = document.querySelector('[aria-controls="submission-list-body"]') as unknown as HTMLButtonElement;
      assert.equal(toggle.getAttribute("aria-expanded"), "false");
      await act(async () => { toggle.click(); });
      await flush();

      const body = document.getElementById("submission-list-body")!;
      const scroller = body.querySelector("[data-submissions-scroll]") as unknown as HTMLElement;
      assert.ok(scroller, "member list should scroll inside its own container");
      const labels = [...document.querySelectorAll("button")].map((button) => button.textContent?.trim() ?? "");
      assert.equal(labels.some((label) => label.includes("上一页") || label.includes("下一页")), false);
      assert.ok(body.textContent?.includes("第一页投稿 A"));
      assert.equal(requests.length, 1);

      Object.defineProperties(scroller, {
        scrollHeight: { configurable: true, value: 600 },
        clientHeight: { configurable: true, value: 200 },
        scrollTop: { configurable: true, writable: true, value: 100 },
      });
      // Mid-list scroll should not fetch another page.
      await act(async () => { scroller.dispatchEvent(new window.Event("scroll") as unknown as Event); });
      await flush();
      assert.equal(requests.length, 1);

      // Reaching the bottom loads the next page and appends it in place.
      scroller.scrollTop = 400;
      await act(async () => { scroller.dispatchEvent(new window.Event("scroll") as unknown as Event); });
      await flush();
      await flush();
      assert.equal(requests.length, 2);
      assert.ok(requests.some((url) => url.includes("before=2")));
      assert.ok(body.textContent?.includes("第一页投稿 A"));
      assert.ok(body.textContent?.includes("第二页投稿"));
      assert.equal(body.textContent?.includes("上一页") || body.textContent?.includes("下一页"), false);

      // Already at the end of the list: further scrolling does not refetch.
      await act(async () => { scroller.dispatchEvent(new window.Event("scroll") as unknown as Event); });
      await flush();
      assert.equal(requests.length, 2);
    });

    await withDom(async (window, render, flush) => {
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        if (String(input).startsWith("/api/submissions")) return json({ items: [], next: null });
        throw new Error(`unexpected request ${String(input)}`);
      }) as typeof fetch;
      await render(createElement(Submissions, { account: "u1", available: true }));
      await flush();
      const { document } = window;
      const toggle = document.querySelector('[aria-controls="submission-list-body"]') as unknown as HTMLButtonElement;
      await act(async () => { toggle.click(); });
      await flush();
      const body = document.getElementById("submission-list-body")!;
      assert.ok(body.textContent?.includes("暂无投稿"));
      assert.equal(body.querySelectorAll("button").length, 0, "empty member list should not render buttons");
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

test("saved questions include legacy examples and reveal solutions only on request", async () => {
  const previous = globalThis.fetch;
  let reads = 0;
  globalThis.fetch = (async (input) => {
    const url = String(input);
    if (url === "/api/favorites") return json({ items: [] });
    if (url === "/api/favorite-cards") return json({ account: "u1", items:
      ["question","example","key"].map((cardKind,i) => ({
        book:"campus-cpp-programming", chapter:"23-oj-final-review-02", cardKey:"card-"+i,
        cardKind, cardTitle:["链表","旧例题","知识点"][i], excerpt:"摘要", createdAt:123,
        available:true, chapterTitle:{zh:"期末",en:"Final"}, href:"/books/campus-cpp-programming/23-oj-final-review-02/#card-"+i,
      })) });
    if (url.startsWith("/api/question?")) {
      assert.match(url,/account=u1/);
      reads++;
      return json({ prompt:"完整题干", answer:"折叠的参考程序", lang:"zh" });
    }
    throw Error(url);
  }) as typeof fetch;
  try {
    await withDom(async ({document},render,flush)=>{
      await render(createElement(FavoritesView,{shelves:[]}));
      await flush();
      const click = async (label:string) => {
        const button = [...document.querySelectorAll("button")].find(el=>el.textContent.includes(label));
        assert.ok(button,label);
        await act(async()=>{button.click();});
        await flush();
      };
      await click("题目");
      assert.equal(document.querySelectorAll("article").length,2);
      assert.equal(reads,0);
      await click("查看题目");
      assert.equal(reads,1);
      assert.match(document.body.textContent,/完整题干/);
      assert.doesNotMatch(document.body.textContent,/折叠的参考程序/);
      await click("查看参考答案");
      assert.match(document.body.textContent,/折叠的参考程序/);
      await click("收起题目");
      await click("知识卡片");
      assert.equal(document.querySelectorAll("article").length,1);
    });
  } finally { globalThis.fetch=previous; }
});
