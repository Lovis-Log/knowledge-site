import assert from "node:assert/strict";
import { test } from "node:test";
import { EditorState } from "@codemirror/state";
import { liveMarkdown } from "../../components/annotation-live-markdown";
import { formatChanges, formatRuns, parseAnnotation, type AnnotationFormat } from "../../lib/annotation-format";
import { balancedMathSpan } from "../../lib/annotation-math";
import katex from "katex";

function toggle(doc: string, format: AnnotationFormat, from = 0, to = doc.length) {
  const runs = formatRuns(parseAnnotation(doc), doc, from, to);
  return EditorState.create({ doc }).update({ changes: formatChanges(doc, runs, format) }).newDoc.toString();
}

test("annotation styles combine, toggle off and preserve the rest of a run", () => {
  const first = toggle("重点内容", "large");
  const red = toggle(first, "red");
  assert.equal(toggle(red, "red"), first);
  const start = red.indexOf("内容");
  assert.equal(toggle(red, "large", start, start + 2), "<lm-lr>重点</lm-lr><lm-r>内容</lm-r>");
  assert.equal(toggle(first, "large"), "重点内容");
});

test("mixed Markdown keeps its structure through a multi-line formatting round trip", () => {
  const source = "## 结论\n- **因为** $A^{-1}$\n- [原理](https://example.org/)\n\n```js\nalert(1)\n```";
  const decorated = toggle(source, "bold");
  assert.match(decorated, /<lm-b>\$A\^\{-1\}\$<\/lm-b>/);
  assert.ok(decorated.endsWith("```js\nalert(1)\n```"));
  assert.equal(toggle(decorated, "bold"), source);
});

test("deleting styled text or crossing its edge never leaves a dangling marker", () => {
  const doc = toggle("abc", "red") + "123";
  const start = doc.indexOf("abc");
  const state = EditorState.create({ doc, extensions: [liveMarkdown] });
  function erase(from: number, to: number) {
    return state.update({ changes: { from, to }, userEvent: "delete.backward" }).newDoc.toString();
  }
  assert.equal(erase(start, start + 3), "123");
  assert.equal(erase(start + 2, doc.length - 2), "ab23");
  assert.equal(erase(start, start + 1), "<lm-r>bc</lm-r>123");
  assert.equal(erase(0, doc.length), "");
});

test("format markers cannot opt in to arbitrary HTML", () => {
  const raw = '<lm-r onclick="x()">text</lm-r>';
  assert.equal(JSON.stringify(parseAnnotation(raw)).includes("annotation-red"), false);
});

test("visual subscript formatting stays inside the formula and toggles independently", () => {
  const source = "递增 $0<n_1<n_2$ 一列";
  const formatTwo = (doc: string, name: AnnotationFormat) => {
    const i = doc.lastIndexOf("2");
    return toggle(doc, name, i, i + 1);
  };
  const bold = formatTwo(source, "bold");
  const both = formatTwo(bold, "red");
  assert.equal(both, "递增 $0<n_1<n_{\\textcolor{#dc414c}{{\\boldsymbol{2}}}}$ 一列");
  assert.doesNotThrow(() => katex.renderToString(both.split("$")[1]));
  assert.equal(formatTwo(both, "red"), bold);
  assert.equal(formatTwo(formatTwo(both, "bold"), "red"), source);
  assert.deepEqual(balancedMathSpan("n_{12}+z", 0, 5), { from: 0, to: 6 });
});

test("a display equation can style just its numerator without changing the denominator", () => {
  const source = "$$\n\\frac{a+b}{a-1}\n$$";
  const start = source.indexOf("a+b");
  const styled = toggle(source, "large", start, start + 3);
  assert.equal(styled, "$$\n\\frac{{\\large a+b}}{a-1}\n$$");
  assert.doesNotThrow(() => katex.renderToString(styled.split("\n")[1]));
});
