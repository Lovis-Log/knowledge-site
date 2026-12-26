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
