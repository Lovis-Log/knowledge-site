import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnnotationMarkdown } from "../../components/markdown";

function render(markdown: string) {
  return renderToStaticMarkup(createElement(AnnotationMarkdown, { markdown }));
}

test("typed GFM tables render with formulas, pipes, empty cells and scroll wrapper", () => {
  const markdown = [
    "| 项目 | 公式 | 代码 |  |",
    "| :--- | :---: | ---: | --- |",
    "| 速度 | $\\vert x\\vert$ | `a \\|\\| b` |  |",
    "|  | $a+b$ | x \\| y | 末尾 |",
  ].join("\n");
  const html = render(markdown);

  assert.match(html, /<div class="table-wrap"><table>/);
  assert.match(html, /<thead><tr><th[^>]*>项目<\/th>/);
  assert.match(html, /<td[^>]*><span class="katex">/);
  assert.match(html, /<code>a \|\| b<\/code>/);
  assert.match(html, /x \| y/);
  // Both an empty header cell and an empty body cell stay in their rows.
  assert.match(html, /<th><\/th>/);
  assert.match(html, /<td><\/td>/);
});

test("bare br in a pasted table cell breaks the line while other HTML stays inert", () => {
  const html = render("| A | B |\n| --- | --- |\n| 第一行<br>第二行 | <script>alert(1)</script> |");
  assert.match(html, /第一行<br\/>第二行/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);

  const arbitrary = render('<lm-b onclick="x()">重点</lm-b>');
  assert.equal(arbitrary.includes("annotation-bold"), false);
  assert.doesNotMatch(arbitrary, /onclick="x\(\)"/);
});

test("ordinary paragraphs keep multiple spaces, single line breaks and paragraph breaks", () => {
  const html = render("甲  乙\n丙\n\n丁");

  assert.match(html, /<p>甲  乙<br\/>丙<\/p>\s*<p>丁<\/p>/);
  assert.doesNotMatch(html, /<br\/>\n/);
});

test("annotation table styles preserve whitespace and allow narrow-screen scrolling", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../../components/reading-annotation-panel.module.css", import.meta.url), "utf8");
  assert.match(css, /\.markdownBody p\s*\{[^}]*1\.85em;[^}]*white-space:\s*pre-wrap;/);
  assert.match(css, /\.markdownBody th,\s*\.markdownBody td,[^}]*white-space:\s*pre-wrap;/);
  assert.match(css, /\.markdownBody :global\(\.table-wrap\),\s*\.textarea :global\(\.table-wrap\)\s*\{[^}]*overflow-x:\s*auto/);
});

test("paragraphs retain additional blank lines and ordinary line indentation", () => {
  const html = render("  甲\n  乙\n\n\n\n丙");
  assert.match(html, /<p>  甲<br\/>  乙<\/p>\s*<p><br\/><br\/>丙<\/p>/);
});
