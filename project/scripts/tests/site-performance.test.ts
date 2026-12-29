import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fc from "fast-check";
import { getBook } from "../../content";
import { getPackedPageCatalog, getPageCatalog } from "../../content/catalog";
import { packCatalog, unpackCatalog } from "../../content/catalog-storage";
import { LandingLibraryLink } from "../../components/landing/library-entry";
import { Markdown } from "../../components/markdown";
import { ServerMarkdown } from "../../components/server-markdown";
import { landingVolumes } from "../../components/landing/landing-copy";
import { activeHeadingIndex } from "../../lib/active-heading";
import { buildToc } from "../../lib/toc";
import { preloadChapterFonts } from "../chapter-fonts";

test("landing access preserves the trigger for focus return and keeps modified clicks native", () => {
  const destinations = ["/library/", "/register/", ...landingVolumes.map(({ href }) => href)];
  const activation = fc.record({
    button: fc.integer({ min: 0, max: 2 }),
    defaultPrevented: fc.boolean(),
    altKey: fc.boolean(), ctrlKey: fc.boolean(), metaKey: fc.boolean(), shiftKey: fc.boolean(),
  });
  fc.assert(fc.property(fc.boolean(), fc.constantFrom(...destinations), activation, (signedIn, href, keys) => {
    const trigger = { target: "", hasAttribute: () => false };
    const opened: [string, HTMLAnchorElement][] = [];
    let prevented = false;
    const link = LandingLibraryLink({ signedIn, href, onOpen: (target, anchor) => opened.push([target, anchor]) });
    assert.equal(link.props.href, href);
    assert.equal(link.props.prefetch, signedIn ? undefined : false);
    link.props.onClick({ ...keys, currentTarget: trigger, preventDefault: () => { prevented = true; } });
    const dialog = !signedIn && !Object.values(keys).some(Boolean);
    assert.equal(prevented, dialog);
    assert.equal(opened.length, Number(dialog));
    if (dialog) {
      assert.equal(opened[0][0], href);
      assert.equal(opened[0][1], trigger);
    }
  }), { numRuns: 500, examples: [[false, "/library/", {
    button: 0, defaultPrevented: false, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false,
  }]] });
});

test("the public HTML export omits the shared account chrome on the homepage", async () => {
  const pages = await Promise.all(["index.html", "login/index.html", "register/index.html", "reset-password/index.html"]
    .map(async (path) => [path, await readFile("out/" + path, "utf8")] as const));
  for (const [path, html] of pages) {
    const landing = path === "index.html";
    assert.equal((html.match(/<button[^>]*class="site-nav__account"/g) ?? []).length, landing ? 0 : 1, path);
    assert.equal((html.match(/<button[^>]*class="ui-language-toggle"/g) ?? []).length, landing ? 0 : 1, path);
    if (landing) assert.match(html, /href="\/library\/"/);
  }
});

test("packed catalogs preserve section order and shared book references", () => {
  const full = getPageCatalog();
  fc.assert(fc.property(fc.shuffledSubarray(full.sections), (sections) => {
    const selection = { ...full, sections };
    const catalog = unpackCatalog(packCatalog(selection));
    assert.deepEqual(catalog, selection);
    for (const section of catalog.sections) {
      for (const book of [...section.books, ...section.preview, ...section.groups.flatMap((group) => group.books)]) {
        assert.equal(book, catalog.books.find(({ slug }) => slug === book.slug));
      }
    }
  }));
  const book = full.books.find(({ chapters }) => chapters.length >= 4)!;
  for (const at of [0, 2, book.chapters.length - 1]) {
    const chapter = book.chapters[at].slug;
    const detail = unpackCatalog(getPackedPageCatalog({ book: book.slug, chapter }));
    const actual = detail.books[0].chapters;
    assert.deepEqual(actual.map(c => c.slug), book.chapters.slice(Math.max(0, at - 1), at + 2).map(c => c.slug));
    for (const entry of actual) {
      const body = entry.versions.zh?.body || entry.versions.en?.body;
      assert.equal(Boolean(body), entry.slug === chapter);
    }
    const bodyless = unpackCatalog(getPackedPageCatalog({ book: book.slug, chapter, includeBody: false }));
    for (const entry of bodyless.books[0].chapters) {
      assert.equal(entry.versions.zh?.body ?? "", "");
      assert.equal(entry.versions.en?.body ?? "", "");
    }
  }
  const slim = unpackCatalog(getPackedPageCatalog({ slim: true }));
  assert.equal(slim.books.length, full.books.length);
  for (const entry of slim.books) {
    assert.equal(entry.links, undefined);
    for (const ch of entry.chapters) {
      assert.deepEqual(ch.sources, []);
      assert.equal(ch.prereqs, undefined);
      assert.equal(ch.translation, undefined);
    }
  }
});

test("inline, display and fenced formulas keep MathML and language anchors", () => {
  fc.assert(fc.property(fc.constantFrom("zh", "en"), fc.constantFrom("inline", "display", "fence"), fc.nat(99), (lang, mode, value) => {
    const formula = `x_{${value}} = \\frac{${value}}{2}`;
    const fence = String.fromCharCode(96).repeat(3);
    const expression = mode === "inline" ? `$${formula}$`
      : mode === "display" ? `$$\n${formula}\n$$` : `${fence}math\n${formula}\n${fence}`;
    const body = `## Formula\n\n${expression}`;
    const html = renderToStaticMarkup(createElement(Markdown, { markdown: body, lang }));
    assert.match(html, new RegExp(`id="${lang}-formula"`));
    assert.match(html, /class="katex-mathml".*?<math[ >]/s);
    assert.match(html, /class="katex-html" aria-hidden="true"/);
    const annotation = /<annotation encoding="application\/x-tex">([^<]+)<\/annotation>/.exec(html)?.[1];
    assert.equal(annotation?.trim(), formula);
    assert.equal(html.includes('class="katex-display"'), mode !== "inline");
  }));
});

test("KaTeX renders invalid and untrusted expressions without interpreting embedded markup", () => {
  fc.assert(fc.property(fc.nat(99), fc.boolean(), (value, display) => {
    const invalid = `\\frac{<marker-${value}>`;
    const unsafe = `\\href{javascript:marker${value}}{x} \\htmlClass{marker-${value}}{y}`;
    for (const tex of [invalid, unsafe]) {
      const body = display ? `$$\n${tex}\n$$` : `$${tex}$`;
      const html = renderToStaticMarkup(createElement(Markdown, { markdown: body, lang: "zh" }));
      assert.doesNotMatch(html, /<marker-\d+>|<a\b|class="marker-\d+"/);
      if (tex === invalid) {
        assert.match(html, /class="katex-error"/);
        assert.ok(html.includes(`&lt;marker-${value}&gt;`));
      }
    }
  }));
});

test("outline links follow rendered headings with inline formatting and duplicate titles", () => {
  const inline = fc.constantFrom("__main__", "`__main__`", "**function**", "[link](/library/)", "x &amp; y", "$x_2$");
  fc.assert(fc.property(fc.constantFrom("zh", "en"), fc.array(inline, { minLength: 1, maxLength: 6 }), (lang, titles) => {
    // All heading levels share one slug sequence, even levels outside the outline.
    const body = titles.map((title) => `#### ${title}\n\n## ${title}\n\n### ${title}`).join("\n\n");
    const html = renderToStaticMarkup(createElement(Markdown, { markdown: body, lang }));
    const bodyIds = [...html.matchAll(/<h[23] id="([^"]+)">/g)].map((match) => match[1]);
    const outline = buildToc(body, lang);
    assert.equal(outline.length, titles.length * 2);
    assert.deepEqual(outline.map((item) => item.id), bodyIds);
  }));
});

test("only dense chapters preload their available KaTeX fonts once", () => {
  const main = "KaTeX_Main-Regular.abc.woff2";
  const ams = "KaTeX_AMS-Regular.def.woff2";
  const small = "KaTeX_Size1-Regular.xyz.woff2";
  const files = [main, ams, small, "KaTeX_Main-Regular.doc", "other.woff2"];
  fc.assert(fc.property(fc.integer({ min: 0, max: 180 }), fc.boolean(), fc.boolean(), (count, useAms, useSmall) => {
    const body = '<span class="katex"></span>'.repeat(count) +
      (useAms ? '<span class="amsrm"></span>' : "") + (useSmall ? '<span class="size1"></span>' : "");
    const html = `<html><head></head><body>${body}</body></html>`;
    const result = preloadChapterFonts(html, files);
    assert.equal(result.slice(result.indexOf("<body>")), html.slice(html.indexOf("<body>")));
    const hints = [...result.matchAll(/<link rel="preload" href="\/_next\/static\/media\/([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(hints, count < 100 ? [] : [main, ...(useAms ? [ams] : []), ...(useSmall ? [small] : [])]);
    assert.equal(preloadChapterFonts(result, files), result);
  }));
});

test("linked illustrations open the viewer without nesting a button in a link", () => {
  const markdown = "[![Race results](/images/graph.png)](https://example.org/source) [text](https://example.org/text)";
  const html = renderToStaticMarkup(createElement(Markdown, { markdown, lang: "en" }));
  assert.match(html, /<button[^>]+class="zoomable"[^>]*><img[^>]+loading="lazy"/);
  assert.doesNotMatch(html, /<a[^>]*><button|href="https:\/\/example.org\/source"/);
  assert.match(html, /href="https:\/\/example.org\/text"/);
});

test("CMU lecture timelines stay plain and prose carries no timestamp links", () => {
  const book = getBook("cmu-ai-agents");
  assert.ok(book?.chapters.length);
  for (const chapter of book.chapters) for (const version of Object.values(chapter.versions)) {
    assert.doesNotMatch(version.body, /\[\d+(?::\d\d){1,2}\]\(|(?:youtube\.com|youtu\.be)\/[^\s)]*[?&](?:t|start)=\d/i, chapter.slug);
  }
});

test("ServerMarkdown matches Markdown output for math, study blocks, headings, linked images and XSS safety", () => {
  const sample = [
    "## 基本概念",
    "",
    "行内公式 $\\frac{1}{2} + \\sum_{k=1}^{n} k$ 与块级公式：",
    "",
    "$$",
    "\\int_0^1 x^2 \\, dx = \\frac{1}{3}",
    "$$",
    "",
    "> **例 1**：求极限 $\\lim_{x \\to 0} \\frac{\\sin x}{x}$。",
    "",
    "> **解答**：由夹逼准则得结果为 $1$。",
    "",
    "> **误区**：不能直接代入 $0/0$。",
    "",
    "> **关键结论**：重要极限成立。",
    "",
    "[![Plot](/images/graph.png)](https://example.org/src)",
    "",
    "```ts",
    "const x = 1;",
    "```",
  ].join("\n");
  const serverHtml = renderToStaticMarkup(createElement(ServerMarkdown, {
    markdown: sample, lang: "zh", studyProfile: "campus-stem",
  }));
  const clientHtml = renderToStaticMarkup(createElement(Markdown, {
    markdown: sample, lang: "zh", studyProfile: "campus-stem",
  }));
  assert.match(serverHtml, /id="zh-基本概念"/);
  assert.match(serverHtml, /class="katex-mathml".*?<math[ >]/s);
  assert.match(serverHtml, /data-fold-kind="solution"/);
  assert.match(serverHtml, /data-card-kind="pitfall"/);
  assert.match(serverHtml, /data-card-kind="key"/);
  assert.match(serverHtml, /<button[^>]+class="zoomable"[^>]*><img[^>]+loading="lazy"/);
  assert.doesNotMatch(serverHtml, /<a[^>]*><button/);
  assert.match(serverHtml, /class="hljs/);
  // Normalized HTML (ignoring React useId suffixes) must match client Markdown output.
  const normalize = (html: string) => html.replace(/fold-body-[^"]+/g, "fold-body-ID");
  assert.equal(normalize(serverHtml), normalize(clientHtml));
  // Heading IDs and KaTeX TeX annotations must match client Markdown identically.
  const extract = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);
  assert.deepEqual(
    extract(serverHtml, /<h[23] id="([^"]+)">/g),
    extract(clientHtml, /<h[23] id="([^"]+)">/g),
  );
  assert.deepEqual(
    extract(serverHtml, /<annotation encoding="application\/x-tex">([^<]+)<\/annotation>/g),
    extract(clientHtml, /<annotation encoding="application\/x-tex">([^<]+)<\/annotation>/g),
  );
  // Untrusted KaTeX expressions remain XSS-safe on the server path too.
  const unsafe = renderToStaticMarkup(createElement(ServerMarkdown, {
    markdown: "$\\href{javascript:alert(1)}{x} \\frac{<marker-9>}$", lang: "zh",
  }));
  assert.doesNotMatch(unsafe, /<marker-9>|<a\b/);
  assert.match(unsafe, /class="katex-error"/);
});

test("live TOC lookup tolerates reverse scroll, jumps, changed layout, empty views and stale hints", () => {
  fc.assert(fc.property(
    fc.array(fc.integer({ min: -500, max: 500 }), { maxLength: 400 }),
    fc.integer({ min: -1, max: 500 }),
    (tops, hint) => {
      tops.sort((a, b) => a - b);
      const expected = tops.length ? Math.max(0, tops.findLastIndex(top => top <= 128)) : -1;
      assert.equal(activeHeadingIndex(tops.length, hint, i => tops[i] <= 128), expected);
    },
  ));
  let reads = 0;
  assert.equal(activeHeadingIndex(1000, 920, i => { reads++; return i <= 920; }), 920);
  assert.equal(reads, 2);
});

test("OJ 23 D keeps its figure visible and its derivation folded at both entry points", async () => {
  const { Window } = await import("happy-dom");
  const v = getBook("campus-cpp-programming")!.chapters.find(c => c.slug === "23-oj-final-review-02")!.versions.zh!;
  const markdown = v.body.replace(/^!\[[^\n]*\]\(\/images\/cpp1223\/cpp1223-oj23-d-.*?(?=结合样例第一组)/ms,
    "~~~interactive\nscene: knapsack-order\n~~~\n\n*读图说明：比较正序。*\n\n");
  const win = new Window();
  for (const C of [Markdown, ServerMarkdown]) {
    const div = win.document.createElement("div");
    div.innerHTML = renderToStaticMarkup(createElement(C, { markdown, lang: "zh", studyProfile: "campus-stem",
      questions: markdown === v.body ? v.questions : undefined }));
    const scene = div.querySelectorAll('[data-study-scene="knapsack-order"]');
    assert.equal(scene.length, 1);
    assert.ok(!scene[0].closest('[data-fold-kind],[data-card-kind="question"]'));
    const paragraphs = [...div.querySelectorAll("p")];
    const guide = paragraphs.find(p => p.textContent.includes("读图说明") && p.textContent.includes("正序"));
    assert.ok(guide && !guide.closest("[data-fold-kind]"));
    for (const key of ["结合样例第一组", "dp[8] = 10", "处理完的任务"]) {
      const el = [...paragraphs, ...div.querySelectorAll("table")].find(p => p.textContent.includes(key));
      assert.ok(el?.closest('[data-fold-kind="solution"],[data-fold-kind="analysis"]'), key);
    }
    const ids = [...div.querySelectorAll(".fold-proof-btn[aria-controls]")].map(b => b.getAttribute("aria-controls"));
    assert.equal(new Set(ids).size, ids.length);
  }
  void win.close();
});
