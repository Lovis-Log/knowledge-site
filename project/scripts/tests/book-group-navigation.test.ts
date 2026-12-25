import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getPackedPageCatalog } from "../../content/catalog";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { getAllBooks, getLibrarySections } from "../../content/index";
import type { Book, Chapter, ChapterGroup } from "../../content/types";
import {
  bookGroupHref,
  bookGroupStorageKey,
  bookGroupUrl,
  buildBreadcrumbs,
  librarySectionHref,
  resolveBookGroupId,
  validChapterGroup,
} from "../../lib/crumbs";

const hooks = registerHooks({
  load(url, context, next) {
    if (/\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default {};" };
    }
    if (/[\\/]node_modules[\\/]next[\\/]navigation\.js$/.test(url)) {
      return {
        format: "module", shortCircuit: true,
        source: `
          export function usePathname(){ return globalThis.__testPathname ?? "/books/campus-test/"; }
          export function useRouter(){ return { refresh() {} }; }
        `,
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
    return next(url, context);
  },
});
const [{ ChapterGroupTabs }, { ChapterPager }, { BookCard }, { ProtectedContent }] = await Promise.all([
  import("../../components/chapter-group-tabs"),
  import("../../components/chapter-pager"),
  import("../../components/book-card"),
  import("../../content/client"),
]);
hooks.deregister();

const groups: ChapterGroup[] = [
  { id: "course", title: "课程", heading: "课程目录" },
  { id: "homework", title: "作业", heading: "作业目录" },
];

function chapter(slug: string, group: string | undefined, title: string): Chapter {
  return {
    slug, number: 1, group,
    versions: { zh: { title, body: "" } },
    updatedAt: "2026-01-01",
    sources: [],
  };
}

const book: Book = {
  slug: "campus-test",
  title: "测试课程",
  description: "",
  category: "campus-courses",
  updatedAt: "2026-01-01",
  groups,
  chapters: [
    chapter("lecture-01", "course", "第一讲"),
    chapter("homework-01", "homework", "作业一"),
  ],
};
const tabs = groups.map((group) => ({
  ...group,
  chapters: book.chapters.filter((item) => item.group === group.id),
}));

async function withDom(
  url: string,
  run: (window: Window, render: (node: ReactNode) => Promise<void>) => Promise<void>,
) {
  const window = new Window({ url });
  const globals = {
    window, document: window.document, location: window.location, HTMLElement: window.HTMLElement,
    MutationObserver: window.MutationObserver, IS_REACT_ACT_ENVIRONMENT: true,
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

function activeTab(window: Window) {
  return [...window.document.querySelectorAll('[role="tab"]')]
    .find((tab) => tab.getAttribute("aria-selected") === "true")?.id;
}

function renderTabs(window: Window, render: (node: ReactNode) => Promise<void>) {
  return render(createElement(ChapterGroupTabs, { book, groups: tabs, progress: new Map(), summaries: {} }));
}

test("grouped chapters point back to their own contents tab in breadcrumbs", () => {
  const books = getAllBooks();
  const sections = getLibrarySections();
  const physics = books.find((item) => item.slug === "campus-basic-physics")!;
  const homework = physics.chapters.find((item) => item.group === "homework")!;
  const course = physics.chapters.find((item) => item.group === "course")!;

  const crumbs = buildBreadcrumbs(books, sections, {});
  const physicsSection = sections.find((section) =>
    section.books.some((item) => item.slug === physics.slug),
  )!;
  assert.equal(librarySectionHref(physicsSection.slug), `/library/?section=${physicsSection.slug}`);
  assert.equal(librarySectionHref("a/b c"), "/library/?section=a%2Fb%20c");
  assert.equal(crumbs[`/categories/${physicsSection.slug}`].at(-1)!.href, `/library/?section=${physicsSection.slug}`);
  assert.equal(crumbs[`/books/${physics.slug}`].at(-2)!.href, `/library/?section=${physicsSection.slug}`);
  assert.equal(crumbs[`/books/${physics.slug}`].at(-1)!.href, `/books/${physics.slug}/`);
  assert.equal(crumbs[`/books/${physics.slug}/${homework.slug}`].at(-2)!.href, `/books/${physics.slug}/?group=homework`);
  assert.equal(crumbs[`/books/${physics.slug}/${course.slug}`].at(-2)!.href, `/books/${physics.slug}/?group=course`);
  assert.equal(crumbs[`/books/${physics.slug}/${homework.slug}`].at(-1)!.href, `/books/${physics.slug}/${homework.slug}/`);

  const ungrouped = books.find((item) => !item.groups?.length && item.chapters.length > 0)!;
  const plain = buildBreadcrumbs([ungrouped], [], {});
  assert.equal(
    plain[`/books/${ungrouped.slug}/${ungrouped.chapters[0].slug}`].at(-2)!.href,
    `/books/${ungrouped.slug}/`,
  );

  const orphanGroup = {
    ...physics,
    chapters: [{ ...homework, slug: "orphan", group: "missing" }],
  };
  assert.equal(
    buildBreadcrumbs([orphanGroup], [], {})[`/books/${physics.slug}/orphan`].at(-2)!.href,
    `/books/${physics.slug}/`,
  );
});

test("group tab helpers read the query parameter, memory and first group in order", () => {
  assert.equal(resolveBookGroupId(groups, "?group=homework", null), "homework");
  assert.equal(resolveBookGroupId(groups, "?group=missing", "homework"), "homework");
  assert.equal(resolveBookGroupId(groups, "", "homework"), "homework");
  assert.equal(resolveBookGroupId(groups, "", "gone"), "course");
  assert.equal(resolveBookGroupId(groups, "?group=missing", null), "course");
  assert.equal(resolveBookGroupId([], "?group=homework", "homework"), undefined);

  assert.equal(validChapterGroup(groups, "homework")?.heading, "作业目录");
  assert.equal(validChapterGroup(groups, "missing"), undefined);
  assert.equal(validChapterGroup(undefined, "homework"), undefined);

  assert.equal(bookGroupHref("campus-test"), "/books/campus-test/");
  assert.equal(bookGroupHref("campus-test", "homework"), "/books/campus-test/?group=homework");
  assert.equal(bookGroupHref("campus-test", "homework", "chapters-heading"), "/books/campus-test/?group=homework#chapters-heading");
  assert.equal(bookGroupHref("campus-test", undefined, "chapters-heading"), "/books/campus-test/#chapters-heading");

  assert.equal(
    bookGroupUrl("https://lovismind.example/books/campus-test/?group=homework#chapters-heading", "course"),
    "/books/campus-test/?group=course#chapters-heading",
  );
  assert.equal(
    bookGroupUrl("https://lovismind.example/books/campus-test/?from=library", "homework"),
    "/books/campus-test/?from=library&group=homework",
  );
});

test("library covers and titles override a remembered homework tab for courses only", async () => {
  const catalog = getPackedPageCatalog();
  for (const sample of [book, { ...book, groups: undefined }]) {
    const html = renderToStaticMarkup(createElement(ProtectedContent, {
      catalog, children: createElement(BookCard, { book: sample }),
    }));
    await withDom("https://lovismind.example/library/", async (window, render) => {
      const card = window.document.createElement("div");
      card.innerHTML = html;
      const cover = card.querySelector(".book-card__cover")!;
      const href = cover.getAttribute("href");
      assert.equal(card.querySelector(".book-card__title a")?.getAttribute("href"), href);
      if (sample.groups) {
        window.sessionStorage.setItem(bookGroupStorageKey(book.slug), "homework");
        window.history.replaceState(null, "", href!);
        await renderTabs(window, render);
        assert.equal(activeTab(window), "campus-test-tab-course");
      } else assert.equal(href, "/books/campus-test/");
    });
  }
});

test("book tabs restore the homework tab from the URL and stay in sync with history", async () => {
  await withDom(
    "https://lovismind.example/books/campus-test/?group=homework#chapters-heading",
    async (window, render) => {
      await renderTabs(window, render);
      assert.equal(activeTab(window), "campus-test-tab-homework");
      assert.equal(window.document.getElementById("campus-test-panel-homework")!.hasAttribute("hidden"), false);
      assert.equal(window.document.getElementById("campus-test-panel-course")!.hasAttribute("hidden"), true);
      assert.equal(window.sessionStorage.getItem(bookGroupStorageKey(book.slug)), "homework");

      const courseTab = window.document.getElementById("campus-test-tab-course") as unknown as HTMLButtonElement;
      await act(async () => { courseTab.click(); });
      assert.equal(activeTab(window), "campus-test-tab-course");
      assert.equal(window.location.search, "?group=course");
      assert.equal(window.location.hash, "#chapters-heading");
      assert.equal(window.sessionStorage.getItem(bookGroupStorageKey(book.slug)), "course");

      // Browser Back/Forward lands on a book entry with a different ?group=.
      await act(async () => {
        window.history.replaceState(null, "", "/books/campus-test/?group=homework#chapters-heading");
        window.dispatchEvent(new window.Event("popstate"));
      });
      assert.equal(activeTab(window), "campus-test-tab-homework");
      assert.equal(window.sessionStorage.getItem(bookGroupStorageKey(book.slug)), "homework");
    },
  );
});

test("book tabs fall back to the remembered group when the URL has no valid group", async () => {
  await withDom("https://lovismind.example/books/campus-test/", async (window, render) => {
    window.sessionStorage.setItem(bookGroupStorageKey(book.slug), "homework");
    await renderTabs(window, render);
    assert.equal(activeTab(window), "campus-test-tab-homework");
  });

  await withDom("https://lovismind.example/books/campus-test/?group=missing", async (window, render) => {
    window.sessionStorage.setItem(bookGroupStorageKey(book.slug), "homework");
    await renderTabs(window, render);
    assert.equal(activeTab(window), "campus-test-tab-homework");
  });

  await withDom("https://lovismind.example/books/campus-test/", async (window, render) => {
    await renderTabs(window, render);
    assert.equal(activeTab(window), "campus-test-tab-course");
  });
});

test("chapter pager returns to the current group's contents tab", async () => {
  await withDom("https://lovismind.example/books/campus-test/homework-01/", async (window, render) => {
    const contentsHref = () => window.document.querySelector(".pager__contents")!.getAttribute("href");

    await render(createElement(ChapterPager, { bookSlug: book.slug, groups: book.groups, group: "homework", next: book.chapters[0] }));
    assert.equal(contentsHref(), "/books/campus-test/?group=homework#chapters-heading");

    await render(createElement(ChapterPager, { bookSlug: book.slug, groups: book.groups, prev: book.chapters[0] }));
    assert.equal(contentsHref(), "/books/campus-test/#chapters-heading");

    await render(createElement(ChapterPager, { bookSlug: book.slug, groups: book.groups, group: "missing" }));
    assert.equal(contentsHref(), "/books/campus-test/#chapters-heading");
  });
});