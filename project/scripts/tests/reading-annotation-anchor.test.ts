import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import {
  createAnnotationAnchor,
  indexAnnotations,
  resolveAnnotation,
  selectionExcerpt,
  serializeAnnotationExcerpt,
} from "../../lib/reading-annotation-anchor";

function withDocument(run: (root: HTMLElement) => void) {
  const window = new Window();
  const globals = { document: window.document, Node: window.Node, NodeFilter: window.NodeFilter,
    Element: window.Element, Text: window.Text, Range: window.Range };
  const original = Object.getOwnPropertyDescriptors(globalThis);
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, value });
  try { run(window.document.body as unknown as HTMLElement); }
  finally {
    for (const name of Object.keys(globals)) {
      if (original[name]) Object.defineProperty(globalThis, name, original[name]);
      else Reflect.deleteProperty(globalThis, name);
    }
    void window.close();
  }
}

const formula = (tex: string, text: string) => `<span class="katex-display"><span class="katex"><span class="katex-mathml">
  <annotation encoding="application/x-tex">${tex}</annotation></span><span class="katex-html">${text}</span></span></span>`;

test("selecting part of a long formula anchors the complete source formula and keeps the excerpt", () => withDocument((root) => {
  root.innerHTML = `<h2 id="zh-proof">证明</h2><p>先代入。</p>${formula("x+".repeat(2000), "x+x+x")}`;
  const glyphs = root.querySelector(".katex-html")!.firstChild!;
  const range = new Range();
  range.setStart(glyphs, 2);
  range.setEnd(glyphs, 3);
  const index = indexAnnotations(root);
  const mark = createAnnotationAnchor(index, "zh", range, "x");
  assert.ok(mark);
  assert.equal(mark.excerpt, "x");
  assert.equal(mark.anchor.heading, "zh-proof");
  assert.equal(mark.anchor.quote.length, 66);
  assert.equal(resolveAnnotation(index, mark)[0]?.startContainer, glyphs.parentNode);
}));

test("an annotation spanning prose and a display formula restores both parts", () => withDocument((root) => {
  root.innerHTML = `<p>Before equation.</p>${formula("x^2", "x2")}<p>After equation.</p>`;
  const before = root.firstElementChild!.firstChild!;
  const after = root.lastElementChild!.firstChild!;
  const range = new Range();
  range.setStart(before, 7);
  range.setEnd(after, 5);
  const index = indexAnnotations(root);
  const mark = createAnnotationAnchor(index, "en", range, "equation. x² After");
  assert.ok(mark);
  const [first, middle, last] = resolveAnnotation(index, mark);
  assert.equal(first.startOffset, 7);
  assert.equal(middle.startContainer, root.querySelector(".katex-html"));
  assert.equal(last.endOffset, 5);
}));

test("identical formulas with identical surrounding text are only placed at offsets in the unchanged version", () => withDocument((root) => {
  const repeated = `<p>${"context before ".repeat(5)}</p>${formula("x^2", "x2")}<p>${"context after ".repeat(5)}</p>`;
  root.innerHTML = `<h2 id="proof">Proof</h2>${repeated}${repeated}`;
  const second = root.querySelectorAll(".katex-html")[1];
  const range = new Range();
  range.selectNodeContents(second);
  const index = indexAnnotations(root);
  const mark = createAnnotationAnchor(index, "en", range, "x²");
  assert.ok(mark);
  assert.equal(resolveAnnotation(index, mark)[0]?.startContainer, second);
  root.innerHTML = `<h2 id="proof">Proof</h2>${repeated}`;
  assert.deepEqual(resolveAnnotation(indexAnnotations(root), mark), []);
}));

test("serializeAnnotationExcerpt preserves inline and display TeX for quote titles", () => {
  assert.equal(
    serializeAnnotationExcerpt([
      { kind: "text", text: "（5） " },
      {
        kind: "math",
        text: "  \\displaystyle\\int_{0}^{+\\infty}\n \\dfrac{x\\ln x}{(1+x^2)^2}\\,\\mathrm dx ",
        display: true,
      },
      { kind: "text", text: "．" },
    ]),
    "（5） $\\displaystyle\\int_{0}^{+\\infty} \\dfrac{x\\ln x}{(1+x^2)^2}\\,\\mathrm dx$．",
  );
  assert.equal(
    serializeAnnotationExcerpt([
      { kind: "inline-code", text: "int main()" },
      { kind: "text", text: "\n   " },
      { kind: "math", text: "x^2 \\ge 0", display: false },
    ]),
    "int main() $x^2 \\ge 0$",
  );
  assert.equal(
    serializeAnnotationExcerpt([
      { kind: "math", text: "   ", display: false },
      { kind: "text", text: "plain" },
    ]),
    "plain",
  );
  const long = serializeAnnotationExcerpt([
    { kind: "text", text: "A " },
    { kind: "math", text: "x+".repeat(600), display: false },
    { kind: "text", text: " B" },
  ]);
  assert.ok(long.length <= 1000);
  assert.equal((long.match(/(?<!\\)\$/g) ?? []).length % 2, 0, "truncation must not split a formula");
});

test("selection excerpts keep formula TeX while anchor quotes stay hash-compatible", () => withDocument((root) => {
  root.innerHTML = `<p>Before <span class="katex"><span class="katex-mathml"><annotation encoding="application/x-tex">x^2</annotation></span><span class="katex-html">x2</span></span> and after.</p>`;
  const p = root.querySelector("p")!;
  const range = new Range();
  range.setStart(p.firstChild!, 0);
  range.setEnd(p.lastChild!, p.lastChild!.textContent!.length);
  const index = indexAnnotations(root);
  const excerpt = selectionExcerpt(index, range);
  assert.equal(excerpt, "Before $x^2$ and after.");
  const mark = createAnnotationAnchor(index, "zh", range, excerpt);
  assert.ok(mark);
  assert.equal(mark.excerpt, excerpt);
  assert.match(mark.anchor.quote, /^Before \ufffc[0-9a-f]{64}\ufffc and after\.$/);
  assert.equal(resolveAnnotation(index, mark).length, 3);
}));

test("selection excerpts collapse multi-line display TeX into one delimited formula", () => withDocument((root) => {
  root.innerHTML = `<p>Then</p>${formula("A\n=\\frac{1}{2}", "A=12")}`;
  const range = new Range();
  range.selectNodeContents(root);
  const index = indexAnnotations(root);
  assert.equal(selectionExcerpt(index, range), "Then $A =\\frac{1}{2}$");
}));

test("long supplied excerpts are truncated without splitting TeX delimiters", () => withDocument((root) => {
  root.innerHTML = `<p>${"x".repeat(10)}</p>`;
  const range = new Range();
  range.selectNodeContents(root.firstElementChild!);
  const index = indexAnnotations(root);
  const mark = createAnnotationAnchor(index, "zh", range, `start $${"a".repeat(2000)}$`);
  assert.ok(mark);
  assert.ok(mark.excerpt.length <= 1000);
  assert.equal((mark.excerpt.match(/(?<!\\)\$/g) ?? []).length % 2, 0);
}));
