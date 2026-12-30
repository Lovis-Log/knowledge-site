import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { maskUnbalancedDisplayMath, parseAnnotation } from "../../lib/annotation-format";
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

test("compact and partially joined display math keep their TeX in both renderers", () => {
  const tex = "2e = k\\lambda";
  for (const source of ["$$" + tex + "$$", "$$" + tex + "\n$$", "$$2e =\nk\\lambda\n$$"]) {
    const node = parseAnnotation(source).children[0];
    assert.equal(node.type, "math");
    assert.equal(node.value.replace(/\s+/g, " "), tex);
    assert.equal(node.position?.start.offset, 0);
    assert.equal(node.position?.end.offset, source.length);
    assert.match(render(source), /class="katex-display"/);
  }
  const html = render("- 如果图中线条代表暗纹：\n$$" + tex + "$$\n后文");
  assert.match(html, /暗纹：[\s\S]*katex-display[\s\S]*后文/);
  assert.doesNotMatch(render("句中 $$x$$ 保持行内"), /katex-display/);
});

test("damaged fences cannot consume later formulas or shift their source offsets", () => {
  const next = "\\Delta e = \\frac{\\lambda}{2}";
  for (const broken of ["$\n2e = k\\lambda\n$$", "$$\n2e = k\\lambda", "$$\n2e = k\\lambda\n$", "$$2e = k\\lambda"]) {
    for (const display of ["$$" + next + "$$", "$$\n" + next + "\n$$"]) {
      const source = "🌙\n\n" + broken + "\n\n后面 $k$\n" + display;
      const masked = maskUnbalancedDisplayMath(source);
      assert.deepEqual(masked.split("\n").map(l => l.length), source.split("\n").map(l => l.length));
      const tree = parseAnnotation(source);
      const inline = tree.children.flatMap(node => node.type === "paragraph" ? node.children : [])
        .find(child => child.type === "inlineMath");
      assert.equal(inline?.position?.start.offset, source.indexOf("$k$"));
      const math = tree.children.find(node => node.type === "math");
      assert.equal(math?.value, next);
      assert.equal(math?.position?.start.offset, source.indexOf(display));
      assert.equal(math?.position?.end.offset, source.length);
      const html = render(source);
      assert.match(html, /class="katex-display"/);
      assert.match(html, /application\/x-tex">k<\/annotation>/);
    }
  }
  const adjacent = "$$\nx\n\n$$\ny\n$$";
  assert.equal(maskUnbalancedDisplayMath(adjacent), "  \nx\n\n$$\ny\n$$");
  assert.match(render(adjacent), /application\/x-tex">y<\/annotation>/);
  for (const fence of ["~~~", "```"]) {
    const code = fence + "tex\r\n$$\r\n" + fence + "\r\n$$\r\nx\r\n$$";
    assert.equal(maskUnbalancedDisplayMath(code), code);
  }
});
