import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { annotationPaste } from "../../lib/annotation-paste";
import { readingMathCopy } from "../../lib/reading-math-copy";

const window = new Window();
Object.defineProperty(globalThis, "document", { configurable: true, value: window.document });
test.after(() => { Reflect.deleteProperty(globalThis, "document"); void window.close(); });

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** A KaTeX unit with the clipped MathML source and per-glyph visible spans. */
function math(tex: string, glyphs: string, display = false) {
  const visual = Array.from(glyphs)
    .map((glyph) => `<span class="mord">${escapeHtml(glyph)}</span>`).join("");
  const inner = `<span class="katex"><span class="katex-mathml"><math><semantics><mrow></mrow>`
    + `<annotation encoding="application/x-tex">${escapeHtml(tex)}</annotation></semantics></math></span>`
    + `<span class="katex-html" aria-hidden="true"><span class="base">${visual}</span></span></span>`;
  return display ? `<span class="katex-display">${inner}</span>` : inner;
}

function mount(html: string) {
  document.body.innerHTML = `<div class="reading-annotation-content" id="article">${html}</div>`;
  return document.getElementById("article") as HTMLElement;
}

function textNodes(root: Node) {
  const nodes: Text[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === 3) nodes.push(node as Text);
    else for (const child of Array.from(node.childNodes)) visit(child);
  };
  visit(root);
  return nodes;
}

function glyphNodes(article: HTMLElement) {
  const layer = article.querySelector(".katex-html")!;
  return textNodes(layer).filter((node) => node.data.length > 0);
}

function domSelection() {
  // happy-dom's Selection is structurally compatible but not the DOM lib type.
  return window.getSelection() as unknown as Selection;
}

function select(start: Node, startOffset: number, end: Node, endOffset: number) {
  const selection = domSelection();
  selection.removeAllRanges();
  const range = document.createRange();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  selection.addRange(range);
  return selection;
}

function wholeText(node: Node) {
  return node.textContent!.length;
}

test("a full inline formula keeps its TeX and the surrounding sentence", () => {
  const article = mount(`<p>公式 ${math("0<n_1<n_2", "0<n1<n2")} 成立</p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph.firstChild!, 0, paragraph.lastChild!, wholeText(paragraph.lastChild!)), article);

  assert.ok(copy);
  assert.equal(copy.plain, "公式 $0<n_1<n_2$ 成立");
  assert.doesNotMatch(copy.plain, /0\n<\nn/);
  assert.equal(copy.plain.split("0<n_1<n_2").length - 1, 1);

  const container = document.createElement("div");
  container.innerHTML = copy.html;
  assert.equal(container.querySelector("annotation")?.textContent, "0<n_1<n_2");
  assert.match(copy.html, /class="katex"/);
  assert.doesNotMatch(copy.html, /<script|onclick=/i);
});

test("the clipboard HTML round-trips through annotationPaste once", () => {
  const article = mount(`<p>公式 ${math("0<n_1<n_2", "0<n1<n2")} 成立</p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph.firstChild!, 0, paragraph.lastChild!, wholeText(paragraph.lastChild!)), article);
  assert.ok(copy);

  const markdown = annotationPaste(copy.plain, copy.html);
  assert.equal(markdown, "公式 $0<n_1<n_2$ 成立");
  assert.equal(markdown.split("$0<n_1<n_2$").length - 1, 1);
});

test("a display formula becomes its own $$ block between paragraphs", () => {
  const article = mount(`<p>求和</p>${math("\\sum_{i=1}^n i", "∑i=1ni", true)}<p>结束</p>`);
  const paragraphs = article.querySelectorAll("p");
  const copy = readingMathCopy(select(paragraphs[0].firstChild!, 0, paragraphs[1].firstChild!, wholeText(paragraphs[1].firstChild!)), article);

  assert.ok(copy);
  assert.equal(copy.plain, "求和\n$$\\sum_{i=1}^n i$$\n结束");
  assert.doesNotMatch(copy.plain, /∑i=1ni/);
  assert.match(copy.html, /application\/x-tex/);
});

test("a precise partial selection keeps only the selected glyphs", () => {
  const article = mount(`<p>${math("0<n_1<n_2", "0<n1<n2")}</p>`);
  const glyphs = glyphNodes(article);
  // "n" and "1" only.
  const copy = readingMathCopy(select(glyphs[2], 0, glyphs[3], glyphs[3].data.length), article);

  assert.ok(copy);
  assert.equal(copy.plain, "n1");
  assert.doesNotMatch(copy.plain, /\$/);
  assert.doesNotMatch(copy.html, /application\/x-tex/);
  assert.doesNotMatch(copy.html, /0&lt;/);
});

test("copying one glyph of a short expression never copies its neighbours", () => {
  const article = mount(`<p>${math("x+y", "x+y")}</p>`);
  const [first] = glyphNodes(article);
  const copy = readingMathCopy(select(first, 0, first, 1), article);
  assert.equal(copy?.plain, "x");
  assert.doesNotMatch(copy!.html, /x\+y|application\/x-tex/);
});

test("an edge that misses only the last glyph still recovers the whole formula", () => {
  const article = mount(`<p>公式 ${math("0<n_1<n_2", "0<n1<n2")} 成立</p>`);
  const paragraph = article.querySelector("p")!;
  const glyphs = glyphNodes(article);
  // Stop at the start of the final "2": one glyph short of the formula end.
  const copy = readingMathCopy(select(paragraph.firstChild!, 0, glyphs[6], 0), article);

  assert.ok(copy);
  assert.equal(copy.plain, "公式 $0<n_1<n_2$");
  assert.equal(copy.plain.split("0<n_1<n_2").length - 1, 1);
  assert.match(copy.html, /application\/x-tex/);
});

test("selecting only the formula never leaks text outside the selection", () => {
  const article = mount(`<p>before OUTSIDE ${math("x^2+y^2", "x2+y2")} after OUTSIDE</p>`);
  const formula = article.querySelector(".katex")!;
  const range = document.createRange();
  range.selectNode(formula);
  const selection = domSelection();
  selection.removeAllRanges();
  selection.addRange(range);

  const copy = readingMathCopy(selection, article);
  assert.ok(copy);
  assert.equal(copy.plain, "$x^2+y^2$");
  assert.doesNotMatch(copy.html, /OUTSIDE/);
});

test("selections without a formula are left to the browser", () => {
  const article = mount(`<p>before ${math("x^2", "x2")} after</p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph.firstChild!, 0, paragraph.firstChild!, wholeText(paragraph.firstChild!)), article);
  assert.equal(copy, undefined);

  const plain = mount("<p>plain only</p>");
  const line = plain.querySelector("p")!;
  assert.equal(readingMathCopy(select(line.firstChild!, 0, line.firstChild!, wholeText(line.firstChild!)), plain), undefined);
});

test("editable fields and CodeMirror keep their native copy behavior", () => {
  const editable = mount(`<div contenteditable="true"><p>${math("x^2", "x2")}</p></div>`);
  const editableGlyphs = glyphNodes(editable);
  assert.equal(readingMathCopy(select(editableGlyphs[0], 0, editableGlyphs[0], 1), editable), undefined);

  const code = mount(`<div class="cm-editor"><div class="cm-content" contenteditable="true">`
    + `<p>${math("x^2", "x2")}</p></div></div>`);
  const codeGlyphs = glyphNodes(code);
  assert.equal(readingMathCopy(select(codeGlyphs[0], 0, codeGlyphs[0], 1), code), undefined);

  const form = mount(`<div><textarea>plain</textarea>${math("x^2", "x2")}</div>`);
  const textarea = form.querySelector("textarea")!;
  assert.equal(readingMathCopy(select(textarea.firstChild!, 0, textarea.firstChild!, 5), form), undefined);
});

test("the annotation reading panel keeps TeX while its edit mode is untouched", () => {
  document.body.innerHTML = `<div id="article"></div>`
    + `<div data-reading-annotation-panel data-mode="list"><div class="markdownBody">`
    + `<p>批注 ${math("a^2", "a2")} 说明</p></div></div>`;
  const article = document.getElementById("article") as HTMLElement;
  const panel = document.querySelector("[data-reading-annotation-panel]")!;
  const paragraph = panel.querySelector("p")!;
  const selection = select(paragraph.firstChild!, 0, paragraph.lastChild!, wholeText(paragraph.lastChild!));

  const copy = readingMathCopy(selection, article);
  assert.ok(copy);
  assert.equal(copy.plain, "批注 $a^2$ 说明");

  panel.setAttribute("data-mode", "edit");
  assert.equal(readingMathCopy(selection, article), undefined);
});

test("a custom math-drag range copies the formula even when the native range collapsed", () => {
  const article = mount(`<p>${math("0<n_1<n_2", "0<n1<n2")}</p>`);
  const glyphs = glyphNodes(article);
  const range = document.createRange();
  range.setStart(glyphs[0], 0);
  range.setEnd(glyphs[6], glyphs[6].data.length);

  const selection = domSelection();
  selection.removeAllRanges();
  const collapsed = document.createRange();
  collapsed.setStart(glyphs[0], 0);
  collapsed.collapse(true);
  selection.addRange(collapsed);

  const copy = readingMathCopy(selection, article, [range]);
  assert.ok(copy);
  assert.equal(copy.plain, "$0<n_1<n_2$");
  assert.match(copy.html, /application\/x-tex/);
});

test("split custom ranges still count as a whole formula", () => {
  const article = mount(`<p>${math("0<n_1<n_2", "0<n1<n2")}</p>`);
  const glyphs = glyphNodes(article);
  const first = document.createRange();
  first.setStart(glyphs[0], 0);
  first.setEnd(glyphs[2], glyphs[2].data.length);
  const second = document.createRange();
  second.setStart(glyphs[3], 0);
  second.setEnd(glyphs[6], glyphs[6].data.length);

  const copy = readingMathCopy(null, article, [first, second]);
  assert.ok(copy);
  assert.equal(copy.plain, "$0<n_1<n_2$");
});

test("a partial custom range degrades to the selected glyphs", () => {
  const article = mount(`<p>${math("0<n_1<n_2", "0<n1<n2")}</p>`);
  const glyphs = glyphNodes(article);
  const range = document.createRange();
  range.setStart(glyphs[2], 0);
  range.setEnd(glyphs[3], glyphs[3].data.length);

  const copy = readingMathCopy(null, article, [range]);
  assert.ok(copy);
  assert.equal(copy.plain, "n1");
  assert.doesNotMatch(copy.html, /application\/x-tex/);
});

test("the custom math range wins while the native range stays in the formula", () => {
  const article = mount(`<p>${math("0<n_1<n_2", "0<n1<n2")}</p>`);
  const glyphs = glyphNodes(article);
  const native = select(glyphs[0], 0, glyphs[2], glyphs[2].data.length);
  const custom = document.createRange();
  custom.setStart(glyphs[2], 0);
  custom.setEnd(glyphs[4], glyphs[4].data.length);

  const copy = readingMathCopy(native, article, [custom]);
  assert.ok(copy);
  assert.equal(copy.plain, "n1<");
});

test("a selection that grew past the formula keeps the native copy path", () => {
  const article = mount(`<p>before ${math("0<n_1<n_2", "0<n1<n2")} after</p>`);
  const paragraph = article.querySelector("p")!;
  const glyphs = glyphNodes(article);
  const native = select(paragraph, 0, paragraph, paragraph.childNodes.length);
  const custom = document.createRange();
  custom.setStart(glyphs[2], 0);
  custom.setEnd(glyphs[3], glyphs[3].data.length);

  const copy = readingMathCopy(native, article, [custom]);
  assert.ok(copy);
  assert.equal(copy.plain, "before $0<n_1<n_2$ after");
});

test("several formulas are each written once without glyph duplication", () => {
  const article = mount(`<p>${math("a+b", "a+b")} 与 ${math("c-d", "c-d")}</p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph, 0, paragraph, paragraph.childNodes.length), article);

  assert.ok(copy);
  assert.equal(copy.plain, "$a+b$ 与 $c-d$");
  assert.equal(copy.plain.split("$a+b$").length - 1, 1);
  assert.equal(copy.plain.split("$c-d$").length - 1, 1);
});

test("adjacent formulas are separated instead of fusing their delimiters", () => {
  const article = mount(`<p>${math("a", "a")}${math("b", "b")}</p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph, 0, paragraph, paragraph.childNodes.length), article);

  assert.ok(copy);
  assert.equal(copy.plain, "$a$ $b$");
  assert.equal(annotationPaste(copy.plain, copy.html), "$a$ $b$");
});

test("a formula without recoverable source falls back to glyph text, not fake TeX", () => {
  const article = mount(`<p><span class="katex"><span class="katex-html" aria-hidden="true">`
    + `<span class="base"><span class="mord">x</span><span class="mord">2</span></span>`
    + `</span></span></p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph.firstChild!, 0, paragraph.firstChild!, 1), article);

  assert.ok(copy);
  assert.equal(copy.plain, "x2");
  assert.doesNotMatch(copy.plain, /\$/);
});

test("clipboard HTML strips active attributes from formula markup", () => {
  const article = mount(`<p><span class="katex" onclick="alert(1)">`
    + `<span class="katex-mathml"><math><semantics><annotation encoding="application/x-tex">z</annotation>`
    + `</semantics></math></span><span class="katex-html" aria-hidden="true" style="color:red">z</span></span></p>`);
  const paragraph = article.querySelector("p")!;
  const copy = readingMathCopy(select(paragraph, 0, paragraph, paragraph.childNodes.length), article);

  assert.ok(copy);
  assert.equal(copy.plain, "$z$");
  assert.doesNotMatch(copy.html, /onclick|style="color:red"/i);
  assert.match(copy.html, /application\/x-tex/);
});

test("custom display selections preserve only necessary inner line breaks", () => {
  for (const [tex, expected] of [["a+b", "$$a+b$$"], ["a+\nb", "$$\na+\nb\n$$"]]) {
    const article = mount(math(tex, "a+b", true));
    const glyphs = glyphNodes(article);
    const range = document.createRange();
    range.setStart(glyphs[0], 0);
    range.setEnd(glyphs[2], glyphs[2].length);
    assert.equal(readingMathCopy(null, article, [range])?.plain, expected);
  }
});
