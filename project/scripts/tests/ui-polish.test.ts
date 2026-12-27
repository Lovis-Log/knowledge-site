import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  // Load the DOM renderer only after the window exists so React detects a
  // browser environment and handles controlled input events natively.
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

async function typeInto(window: Window, input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype = input instanceof window.HTMLTextAreaElement
    ? window.HTMLTextAreaElement.prototype
    : window.HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }) as unknown as Event);
  });
}

test("light-mode ink deepens while dark tokens stay intact and language pill returns", async () => {
  const globals = await readFile("app/globals.css", "utf8");
  const theme = await readFile("app/theme.css", "utf8");
  const refinements = await readFile("app/reader-refinements.css", "utf8");

  for (const token of [
    "--ink: #0e192b;",
    "--muted: #2b2722;",
    "--faint: #403b34;",
    "--fainter: #564f46;",
    "--accent: #62420e;",
    "--accent-ink: #5d3e0c;",
  ]) {
    assert.ok(globals.includes(token), `globals.css should declare ${token}`);
  }
  for (const token of ["--ink: #f2f2ef;", "--muted: #c4c4bf;", "--accent: #d9b878;", "--accent-ink: #e6c98f;"]) {
    assert.ok(theme.includes(token), `theme.css dark mode should keep ${token}`);
  }

  assert.match(globals, /\.prose strong,\s*\.prose b \{\s*font-weight: 700;\s*\}/);
  assert.match(
    globals,
    /@media screen \{\s*html:not\(\[data-theme="dark"\]\) \.prose :is\(strong, b\),\s*html:not\(\[data-theme="dark"\]\) \.chapter-lede :is\(strong, b\) \{\s*color: #081222;\s*\}\s*html:not\(\[data-theme="dark"\]\) \.prose strong\[data-reading-cue\] \{\s*color: #5b3b09;\s*font-weight: 700;\s*\}\s*\}/,
  );

  // Article language switcher uses the shared sliding capsule again.
  assert.doesNotMatch(refinements, /segmented:has\(\[data-lang\]\)/);
  assert.doesNotMatch(refinements, /segmented__btn\[data-lang\]/);
  assert.match(refinements, /\.chapter-tabs\[data-study-tabs\]/);

  // Desktop header copy yields to the right rail; it returns when the rail hides.
  assert.match(
    refinements,
    /@media \(min-width: 1200px\) \{\s*html:not\(\[data-toc="closed"\]\) \.chapter-personal-controls \.reading-annotation-entry \{\s*display: none;\s*\}\s*\}/,
  );

  // Mobile fixes prose body size to 16px and hides the font-size control AFTER .control-group so cascade cannot override it; article meta aligns on a single centered row.
  assert.match(globals, /@media screen and \(max-width: 767px\) \{\s*html \.prose,\s*html\[data-font-size\] \.prose \{\s*--body-size: 16px;\s*\}\s*\}/);
  const controlGroupPos = globals.indexOf(".control-group {");
  const hideFontTogglePos = globals.indexOf(".reading-toolbar .control-group.font-size-toggle {");
  assert.ok(controlGroupPos > 0 && hideFontTogglePos > controlGroupPos, "mobile font-size hide rule must come after .control-group");
  assert.match(globals, /\.chapter-meta-row \{\s*display: flex;\s*flex-wrap: wrap;\s*align-items: center;/);

  // Mobile sheet and dialog backdrops fade out via keyframes rather than snapping with animation: none + opacity: 0.
  const mobileCss = await readFile("app/reader-mobile.css", "utf8");
  assert.ok(mobileCss.includes(".chapter-controls .control-group.font-size-toggle { display: none; }"));
  assert.match(mobileCss, /\.mobile-directory\[data-closing\]::backdrop \{ animation: directory-shade-out 200ms ease-out forwards; \}/);
  assert.match(globals, /dialog\[data-exiting\]::backdrop \{\s*animation: shade-out var\(--dur-exit\) var\(--ease-exit\) forwards !important;\s*\}/);

  // Landing editorial reveals preserve smooth long curves distinct from short UI utility transitions.
  const landingCss = await readFile("components/landing/landing-redesign.module.css", "utf8");
  assert.match(landingCss, /\.reveal \{ transition: opacity \.85s cubic-bezier\(\.2, \.7, \.2, 1\), transform \.95s cubic-bezier\(\.2, \.7, \.2, 1\), filter \.85s; \}/);
  assert.match(landingCss, /clip-path \.78s cubic-bezier\(\.2, \.7, \.2, 1\)/);
});

test("submission dialog and form use 投稿与反馈 / Submissions & feedback copy while lists stay 投稿", async () => {
  await withDom(async (window, render, flush) => {
    await render(createElement(SubmissionDialog, {
      account: "u1", verified: true, ready: true, lookupError: "", onRetry: () => {},
    }));
    await flush();
    const heading = window.document.getElementById("submission-dialog-title");
    assert.ok(heading);
    assert.ok(heading.textContent?.includes("投稿与反馈"));
    assert.ok(heading.textContent?.includes("Submissions & feedback"));
  });

  const fetchMock = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith("/api/auth/csrf")) return json({ token: "a".repeat(64) });
    if (url.startsWith("/api/submissions") && init?.method === "POST") return json({ ok: true });
    if (url.startsWith("/api/submissions")) return json({ items: [], next: null });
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
      assert.equal(textarea.getAttribute("data-ui-placeholder-zh"), "想分享的内容、推荐理由、问题反馈，或希望补充的资料……");
      assert.equal(textarea.getAttribute("data-ui-placeholder-en"), "Something worth sharing, feedback, suggestions, or material we could add…");

      const submit = document.querySelector('button[type="submit"]') as unknown as HTMLButtonElement;
      assert.ok(submit);
      assert.ok(submit.textContent?.includes("提交"));
      assert.ok(submit.textContent?.includes("Submit"));
      assert.equal(submit.textContent?.includes("提交投稿"), false);
      assert.equal(submit.textContent?.includes("Send submission"), false);

      assert.ok(document.body.textContent?.includes("我的投稿"));
      assert.ok(document.body.textContent?.includes("My submissions"));

      await typeInto(window, textarea, "希望补充一份习题答案");
      await flush();
      const form = textarea.closest("form")!;
      await act(async () => { form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }) as unknown as Event); });
      await flush();

      const notice = [...document.querySelectorAll('[role="status"]')].find((node) => node.textContent?.includes("已收到"));
      assert.ok(notice);
      assert.ok(notice.textContent?.includes("已收到投稿与反馈，仅你和管理员可见。"));
      assert.ok(notice.textContent?.includes("Submission & feedback received. Only you and administrators can see it."));
      assert.ok(document.body.textContent?.includes("我的投稿"));
    });

    await withDom(async (window, render, flush) => {
      await render(createElement(Submissions, { mode: "submissions" }));
      await flush();
      assert.ok(window.document.body.textContent?.includes("全部投稿"));
      assert.ok(window.document.body.textContent?.includes("All submissions"));
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("favorites search filters books, articles and knowledge cards and expands matching groups", async () => {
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

  const fetchMock = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/favorites") {
      return json({
        items: [
          { book: "test-book", chapter: "", href: "/books/test-book/", title: { zh: "测试之书", en: "Test Book" } },
          { book: "test-book", chapter: "01-sequences", href: "/books/test-book/01-sequences/", title: { zh: "序列与收敛", en: "Sequences and Convergence" } },
        ],
      });
    }
    if (url.startsWith("/api/favorite-cards")) {
      return json({
        account: "u1",
        items: [
          {
            book: "test-book", chapter: "02-limits", cardKey: "card-1", cardTitle: "夹逼定理", cardKind: "theorem",
            excerpt: "双边夹逼求极限", createdAt: 1, href: "/books/test-book/02-limits/#card-1",
            chapterTitle: { zh: "极限与连续", en: "Limits and Continuity" }, available: true,
          },
          {
            book: "unknown-book", chapter: "03-orphan", cardKey: "card-2", cardTitle: "孤立卡片", cardKind: "pitfall",
            excerpt: "未收录课程", createdAt: 2, href: null, chapterTitle: null, available: false,
          },
        ],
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

      const search = document.querySelector('input[type="search"]') as unknown as HTMLInputElement;
      assert.ok(search, "favorites search input should exist");
      assert.equal(search.getAttribute("aria-label"), "Search favorites");
      assert.equal(search.getAttribute("data-ui-aria-zh"), "搜索收藏");
      assert.equal(search.getAttribute("data-ui-placeholder-zh"), "搜索书名、文章、卡片或题目");
      assert.equal(search.getAttribute("data-ui-placeholder-en"), "Search books, articles, cards or questions");
      assert.ok(document.querySelector('button[aria-label="Expand all"]'));
      const bookToggle = () => document.querySelectorAll('button[aria-expanded]')[1] as unknown as HTMLButtonElement;
      assert.equal(bookToggle().getAttribute("aria-expanded"), "false");

      const bodyText = () => document.body.textContent ?? "";
      assert.ok(bodyText().includes("序列与收敛"));
      assert.ok(bodyText().includes("夹逼定理"));
      assert.ok(bodyText().includes("孤立卡片"));

      // Collapse the matching group first, then search; matching groups and books auto-expand.
      const group = document.querySelector('button[aria-expanded]') as unknown as HTMLButtonElement;
      await act(async () => { group.click(); });
      await flush();
      assert.equal(group.getAttribute("aria-expanded"), "false");

      await typeInto(window, search, "test book");
      await flush();
      assert.equal(group.getAttribute("aria-expanded"), "true");
      assert.equal(bookToggle().getAttribute("aria-expanded"), "true");
      assert.ok(bodyText().includes("序列与收敛"), "article in matching book stays visible");
      assert.ok(bodyText().includes("夹逼定理"), "card in matching book stays visible");
      assert.equal(bodyText().includes("孤立卡片"), false, "card from another book is filtered out");

      await typeInto(window, search, "夹逼定理");
      await flush();
      assert.ok(bodyText().includes("夹逼定理"));
      assert.equal(bodyText().includes("序列与收敛"), false, "non-matching article is filtered out");
      assert.equal(bodyText().includes("孤立卡片"), false);

      await typeInto(window, search, "pitfall");
      await flush();
      assert.ok(bodyText().includes("孤立卡片"), "card matches by kind label");
      assert.equal(bodyText().includes("夹逼定理"), false);

      await typeInto(window, search, "no-such-item");
      await flush();
      assert.ok(bodyText().includes("没有匹配的收藏"));
      assert.ok(bodyText().includes("No matching favorites"));

      await typeInto(window, search, "");
      await flush();
      assert.ok(bodyText().includes("序列与收敛"));
      assert.ok(bodyText().includes("夹逼定理"));
      assert.ok(bodyText().includes("孤立卡片"));
      assert.equal(document.querySelector('button[aria-expanded]')?.getAttribute("aria-expanded"), "true");
      assert.equal(bookToggle().getAttribute("aria-expanded"), "false");
    });
  } finally {
    globalThis.fetch = previousFetch;
  }
});
