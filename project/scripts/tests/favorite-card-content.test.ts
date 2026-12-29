import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { Window } from "happy-dom";
import type { Shelf } from "../../components/personal-library";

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
const [{ FavoritesView }, { indexFavoriteCardContents }] = await Promise.all([
  import("../../components/favorites"),
  import("../../lib/favorite-card-content"),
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

const shelves = [{
  slug: "campus",
  label: { zh: "校内课程", en: "Campus courses" },
  books: [{
    slug: "test-book",
    title: "测试之书",
    displayTitle: { zh: "测试之书", en: "Test Book" },
    description: "",
    category: "math",
    updatedAt: "2026-01-01",
    chapters: [],
  }],
}] as unknown as Shelf[];

test("saved knowledge cards load their full original card from the protected chapter only when the book opens", async () => {
  const fullBody = [
    "## limits",
    "",
    "> **关键结论**：完整原文包含分式 $\\dfrac{a}{b}$、列表与长段落。",
    ">",
    "> - 第一项保留公式 $x_n^2$",
    "> - 第二项继续说明 " + "补足超过摘要上限的内容。".repeat(30) + " 完整尾部标记。",
  ].join("\n");
  let contentReads = 0;
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") return json({ items: [] });
    if (url === "/api/favorite-cards") {
      return json({
        account: "u1",
        items: [{
          book: "test-book", chapter: "02-limits", cardKey: "card-limits-key-1",
          cardKind: "key", cardTitle: "旧标题", excerpt: "截断的旧摘要",
          createdAt: 1, href: "/books/test-book/02-limits/#card-limits-key-1",
          chapterTitle: { zh: "极限", en: "Limits" }, available: true,
        }],
      });
    }
    if (url === "/api/content/chapters/test-book/02-limits") {
      contentReads++;
      return json({
        slug: "02-limits", number: 2, updatedAt: "2026-01-01", sources: [],
        versions: { zh: { title: "极限", body: fullBody } },
      });
    }
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(FavoritesView, { shelves }));
      await flush();
      const { document } = window;
      const text = () => document.body.textContent ?? "";
      const bookToggle = () => document.querySelectorAll('button[aria-expanded]')[1] as unknown as HTMLButtonElement;
      const chapterToggle = () => document.querySelectorAll('button[aria-expanded]')[2] as unknown as HTMLButtonElement;

      assert.equal(bookToggle().getAttribute("aria-expanded"), "false");
      assert.equal(chapterToggle().getAttribute("aria-expanded"), "false");
      assert.equal(contentReads, 0);
      assert.ok(text().includes("旧标题"));
      assert.ok(text().includes("截断的旧摘要"));
      assert.equal(text().includes("完整尾部标记"), false);

      await act(async () => { bookToggle().click(); });
      await act(async () => { chapterToggle().click(); });
      await flush();
      await flush();
      await flush();
      assert.equal(bookToggle().getAttribute("aria-expanded"), "true");
      assert.equal(chapterToggle().getAttribute("aria-expanded"), "true");
      assert.equal(contentReads, 1);
      assert.ok(text().includes("完整尾部标记"), "full original card content should render untruncated");
      assert.equal(text().includes("截断的旧摘要"), false, "stored truncated excerpt must not duplicate the full card");
      assert.equal(text().includes("旧标题"), false, "full card replaces the stored fallback title");
      assert.ok(document.querySelector(".katex"), "formulas in the full card should be typeset");
      assert.ok(document.querySelector('a[href="/books/test-book/02-limits/#card-limits-key-1"]')?.textContent?.includes("前往"));
      assert.ok(document.querySelector('button[aria-label="Remove knowledge card from favorites"]'));

      await act(async () => { chapterToggle().click(); });
      await flush();
      await act(async () => { chapterToggle().click(); });
      await flush();
      assert.equal(contentReads, 1);
      assert.ok(text().includes("完整尾部标记"));
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("saved knowledge cards fall back safely when the original card is unavailable", async () => {
  let contentReads = 0;
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") return json({ items: [] });
    if (url === "/api/favorite-cards") {
      return json({
        account: "u1",
        items: [{
          book: "test-book", chapter: "02-limits", cardKey: "card-limits-key-1",
          cardKind: "key", cardTitle: "已下架标题", excerpt: "保留的旧摘要",
          createdAt: 1, href: "/books/test-book/02-limits/#card-limits-key-1",
          chapterTitle: { zh: "极限", en: "Limits" }, available: true,
        }],
      });
    }
    if (url === "/api/content/chapters/test-book/02-limits") {
      contentReads++;
      return new Response(JSON.stringify({ code: "NOT_FOUND", message: "内容不存在" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(FavoritesView, { shelves }));
      await flush();
      const { document } = window;
      const bookToggle = () => document.querySelectorAll('button[aria-expanded]')[1] as unknown as HTMLButtonElement;
      const chapterToggle = () => document.querySelectorAll('button[aria-expanded]')[2] as unknown as HTMLButtonElement;
      await act(async () => { bookToggle().click(); });
      await act(async () => { chapterToggle().click(); });
      await flush();
      await flush();
      await flush();
      assert.equal(contentReads, 1);
      const text = document.body.textContent ?? "";
      assert.ok(text.includes("已下架标题"));
      assert.ok(text.includes("保留的旧摘要"));
      assert.ok(text.includes("原卡片已调整或下架"));
      assert.ok(document.querySelector('a[href="/books/test-book/02-limits/#card-limits-key-1"]')?.textContent?.includes("前往"));
      assert.ok(document.querySelector('button[aria-label="Remove knowledge card from favorites"]'));
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("saved knowledge card chapter cache resets on account change and stays account-isolated", async () => {
  let phase = 1;
  const reads: string[] = [];
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") return json({ items: [] });
    if (url === "/api/favorite-cards") {
      return phase === 1
        ? json({ account: "u1", items: [{
            book: "test-book", chapter: "02-limits", cardKey: "card-limits-key-1",
            cardKind: "key", cardTitle: "账号一", excerpt: "摘要一", createdAt: 1,
            href: "/books/test-book/02-limits/#card-limits-key-1",
            chapterTitle: { zh: "极限", en: "Limits" }, available: true,
          }] })
        : json({ account: "u2", items: [{
            book: "test-book", chapter: "03-derivatives", cardKey: "card-derivatives-key-1",
            cardKind: "key", cardTitle: "账号二", excerpt: "摘要二", createdAt: 2,
            href: "/books/test-book/03-derivatives/#card-derivatives-key-1",
            chapterTitle: { zh: "导数", en: "Derivatives" }, available: true,
          }] });
    }
    if (url === "/api/content/chapters/test-book/02-limits") {
      reads.push(url);
      return json({
        slug: "02-limits", number: 2, updatedAt: "2026-01-01", sources: [],
        versions: { zh: { title: "极限", body: "## limits\n\n> **关键结论**：账号一完整内容标记。" } },
      });
    }
    if (url === "/api/content/chapters/test-book/03-derivatives") {
      reads.push(url);
      return json({
        slug: "03-derivatives", number: 3, updatedAt: "2026-01-01", sources: [],
        versions: { zh: { title: "导数", body: "## derivatives\n\n> **关键结论**：账号二完整内容标记。" } },
      });
    }
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(FavoritesView, { shelves }));
      await flush();
      const { document } = window;
      const bookToggle = () => document.querySelectorAll('button[aria-expanded]')[1] as unknown as HTMLButtonElement;
      const chapterToggle = () => document.querySelectorAll('button[aria-expanded]')[2] as unknown as HTMLButtonElement;
      await act(async () => { bookToggle().click(); });
      await act(async () => { chapterToggle().click(); });
      await flush();
      await flush();
      await flush();
      assert.deepEqual(reads, ["/api/content/chapters/test-book/02-limits"]);
      assert.ok((document.body.textContent ?? "").includes("账号一完整内容标记"));

      phase = 2;
      await act(async () => { window.dispatchEvent(new window.Event("account:updated")); });
      await flush();
      await flush();
      const text = document.body.textContent ?? "";
      assert.equal(text.includes("账号一完整内容标记"), false);
      assert.equal(text.includes("账号一"), false);
      const nextBookToggle = () => document.querySelectorAll('button[aria-expanded]')[1] as unknown as HTMLButtonElement;
      const nextChapterToggle = () => document.querySelectorAll('button[aria-expanded]')[2] as unknown as HTMLButtonElement;
      assert.equal(nextBookToggle().getAttribute("aria-expanded"), "false");
      assert.equal(nextChapterToggle().getAttribute("aria-expanded"), "false");
      await act(async () => { nextBookToggle().click(); });
      await act(async () => { nextChapterToggle().click(); });
      await flush();
      await flush();
      await flush();
      assert.deepEqual(reads, [
        "/api/content/chapters/test-book/02-limits",
        "/api/content/chapters/test-book/03-derivatives",
      ]);
      assert.ok((document.body.textContent ?? "").includes("账号二完整内容标记"));
      assert.equal((document.body.textContent ?? "").includes("账号一完整内容标记"), false);
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("card content extractor preserves full formatting and formulas beyond saved excerpt limits", () => {
  const window = new Window();
  Object.defineProperty(globalThis, "document", { configurable: true, value: window.document });
  try {
    const tail = "保留完整尾部标记";
    const chapter = {
      slug: "02-limits", number: 2, updatedAt: "2026-01-01", sources: [],
      versions: {
        zh: {
          title: "极限",
          body: [
            "## limits",
            "",
            "> **关键结论**：完整正文包含分式 $\\dfrac{a}{b}$ 与强调。",
            ">",
            "> - 列表项一",
            "> - 列表项二 " + "很长的说明。".repeat(120) + tail,
          ].join("\n"),
        },
      },
    } as any;
    const content = indexFavoriteCardContents(chapter, "campus-mathematical-analysis").get("card-limits-key-1");
    assert.ok(content);
    assert.equal(content.lang, "zh");
    assert.equal(content.profile, "campus-stem");
    assert.match(content.markdown, /\\dfrac\{a\}\{b\}/);
    assert.match(content.markdown, /- 列表项二/);
    assert.ok(content.markdown.includes(tail));
    assert.ok(content.markdown.length > 400);
  } finally {
    Reflect.deleteProperty(globalThis, "document");
    void window.close();
  }
});

test("the linked-list pitfall resolves by its article key through the final line", async () => {
  const { loadBooks } = await import("../../lib/notes");
  const { Markdown } = await import("../../components/markdown");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { discoverKnowledgeCards } = await import("../../lib/favorite-cards-dom");
  const book = loadBooks().find(item => item.slug === "campus-cpp-programming")!;
  const chapter = book.chapters.find(item => item.slug === "23-oj-final-review-02")!;
  const version = chapter.versions.zh!;
  await withDom(async (window) => {
    const root = window.document.createElement("div");
    root.innerHTML = renderToStaticMarkup(createElement(Markdown, {
      markdown: version.body, lang: "zh", studyProfile: "campus-stem", questions: version.questions,
    }));
    const card = discoverKnowledgeCards(root as unknown as HTMLElement)
      .find(item => item.kind === "pitfall" && item.element.textContent?.includes("可能改动表头"));
    assert.ok(card);
    const original = indexFavoriteCardContents(chapter, book.slug).get(card.key);
    assert.ok(original);
    assert.match(original.markdown, /以免与下一批输出粘连/);
    assert.doesNotMatch(original.markdown, /#include|技能互补搭档/);
  });
});

test("saved knowledge cards render semantic tinted shells immediately, prewarm on hover, survive mid-flight toggle, and reuse cache across filter tabs", async () => {
  let contentReads = 0;
  let resolveChapter!: (res: Response) => void;
  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") return json({ items: [] });
    if (url === "/api/favorite-cards") {
      return json({
        account: "u1",
        items: [{
          book: "test-book", chapter: "02-limits", cardKey: "card-limits-pit-1",
          cardKind: "pitfall", cardTitle: "常见误区", excerpt: "不要忽略定义域条件。",
          createdAt: 1, href: "/books/test-book/02-limits/#card-limits-pit-1",
          chapterTitle: { zh: "极限", en: "Limits" }, available: true,
        }],
      });
    }
    if (url === "/api/content/chapters/test-book/02-limits") {
      contentReads++;
      return await new Promise<Response>((resolve) => { resolveChapter = resolve; });
    }
    throw new Error(`unexpected request ${url}`);
  }) as typeof fetch;
  const previousFetch = globalThis.fetch;
  globalThis.fetch = fetchMock;
  try {
    await withDom(async (window, render, flush) => {
      await render(createElement(FavoritesView, { shelves }));
      await flush();
      const { document } = window;
      const bookToggle = () => document.querySelectorAll('button[aria-expanded]')[1] as unknown as HTMLButtonElement;
      const chapterToggle = () => document.querySelectorAll('button[aria-expanded]')[2] as unknown as HTMLButtonElement;

      // Frame 0 (before fetch): semantic brick shell is already present for pitfall cards.
      const shellBefore = document.querySelector('[data-tone="brick"]');
      assert.ok(shellBefore, "pitfall card should render a semantic brick shell before hydration");

      // Focus/pointerdown prewarms the chapter before the user clicks open.
      await act(async () => {
        bookToggle().focus();
      });
      assert.equal(contentReads, 1, "focusing or hovering the book header prewarms its knowledge card chapter");

      // Expand -> collapse -> re-expand while request is still in flight (must not deadlock).
      await act(async () => { bookToggle().click(); });
      await act(async () => { chapterToggle().click(); });
      assert.ok(document.querySelector('[data-tone="brick"]'), "loading state retains semantic tinted shell");
      await act(async () => { chapterToggle().click(); });
      await act(async () => { chapterToggle().click(); });

      resolveChapter(json({
        slug: "02-limits", number: 2, updatedAt: "2026-01-01", sources: [],
        versions: { zh: { title: "极限", body: "## limits\n\n> **误区**：完整渲染后的误区正文标记。" } },
      }));
      await flush();
      await flush();
      await flush();
      assert.equal(contentReads, 1);
      assert.ok((document.body.textContent ?? "").includes("完整渲染后的误区正文标记"));

      // Switch to the knowledge-cards filter: remounted card must hydrate synchronously from cache without loading flash.
      const buttons = Array.from(document.querySelectorAll("button")) as unknown as HTMLButtonElement[];
      const cardsTab = buttons.find((btn) => (btn.textContent ?? "").includes("知识卡片"))!;
      assert.ok(cardsTab);
      await act(async () => { cardsTab.click(); });
      assert.equal(contentReads, 1);
      assert.ok((document.body.textContent ?? "").includes("完整渲染后的误区正文标记"));
      assert.equal((document.body.textContent ?? "").includes("正在载入原卡片"), false);
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});
