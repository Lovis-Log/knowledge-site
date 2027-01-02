import assert from "node:assert/strict";
import { test } from "node:test";
import type { Element as HtmlElement, Root as HtmlRoot, RootContent } from "hast";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import { remarkAnnotationFormat } from "../../lib/annotation-format";
import { rehypeSearchHighlight } from "../../lib/rehype-search-highlight";

function serializeHast(node: HtmlRoot | RootContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "root") return node.children.map(serializeHast).join("");
  if (node.type !== "element") return "";
  const el = node as HtmlElement;
  const cls = el.properties?.className;
  const attr = Array.isArray(cls)
    ? ` class="${cls.join(" ")}"`
    : typeof cls === "string"
      ? ` class="${cls}"`
      : "";
  return `<${el.tagName}${attr}>${el.children.map(serializeHast).join("")}</${el.tagName}>`;
}

function render(markdown: string, query?: string): string {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkAnnotationFormat)
    .use(remarkRehype)
    .use(rehypeSearchHighlight, query);
  const tree = processor.runSync(processor.parse(markdown)) as HtmlRoot;
  return serializeHast(tree);
}

test("rehypeSearchHighlight marks plain text and cross-formatting spans", () => {
  const html = render("这是 **核心**结论，还有 `const x = 1` 代码。", "核心结论");
  assert.match(html, /<strong><mark class="search-match">核心<\/mark><\/strong><mark class="search-match">结论<\/mark>/);

  const codeHtml = render("使用 `const x = 1` 变量。", "const x");
  assert.match(codeHtml, /<code><mark class="search-match">const x<\/mark> = 1<\/code>/);
});

test("rehypeSearchHighlight leaves inline and display math code nodes untouched for KaTeX", () => {
  const html = render("设 $alpha + beta$，再看 alpha。\n\n$$\nalpha = 1\n$$", "alpha");
  assert.match(html, /<code class="[^"]*math-inline[^"]*">alpha \+ beta<\/code>/);
  assert.match(html, /<pre><code class="language-math math-display">alpha = 1<\/code><\/pre>/);
  assert.match(html, /再看 <mark class="search-match">alpha<\/mark>/);
  assert.doesNotMatch(html, /math-inline[^"]*"><mark/);
  assert.doesNotMatch(html, /math-display[^"]*"><mark/);
});

test("rehypeSearchHighlight does not bridge across math formulas or no-op on empty query", () => {
  const bridged = render("前$x$后", "前后");
  assert.doesNotMatch(bridged, /search-match/);

  const empty = render("普通段落", "   ");
  assert.doesNotMatch(empty, /search-match/);
});

test("rehypeSearchHighlight supports NFKC ligatures and fullwidth matching", () => {
  const html = render("ＡＢＣ 与 ﬁle 名称", "abc");
  assert.match(html, /<mark class="search-match">ＡＢＣ<\/mark>/);
  const lig = render("ﬁle 名称", "fi");
  assert.match(lig, /<mark class="search-match">ﬁ<\/mark>le/);
});
