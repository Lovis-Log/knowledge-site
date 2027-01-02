import assert from "node:assert/strict";
import { test } from "node:test";
import { EditorState } from "@codemirror/state";
import { liveMarkdown } from "../../components/annotation-live-markdown";
import { formatChanges, formatRuns, parseAnnotation, type AnnotationFormat } from "../../lib/annotation-format";
import { balancedMathSpan, balanceStyleReplacement } from "../../lib/annotation-math";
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
  assert.match(decorated, /- \*\*因为\*\*/);
  assert.ok(decorated.endsWith("```js\nalert(1)\n```"));
  // Removing bold across the entire selection also unbolds Markdown **strong**.
  assert.equal(toggle(decorated, "bold"), source.replace("**因为**", "因为"));
  const red = toggle(source, "red");
  assert.equal(toggle(red, "red"), source.replace("**因为**", "<lm-b>因为</lm-b>"));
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

test("dragging between text and a formula toggles only the selected letters and digits", () => {
  for (const [source, first, last] of [
    ["前文 $x+2+y$ 后文", "前", "2"],
    ["前文 $x+2+y$ 后文", "2", "后"],
    ["前文 $n_1+n_2$ 后文", "2", "后"],
    ["前文 $n_2+y$ 后文", "2", "后"],
    ["前文 $n_1+n_2$ 后文", "前", "1"],
  ]) {
    let doc = source;
    for (const style of ["red", "bold", "large", "red", "large", "bold"] as const) {
      doc = toggle(doc, style, doc.indexOf(first), doc.lastIndexOf(last) + 1);
      assert.doesNotThrow(() => katex.renderToString(doc.split("$")[1]));
      if (style === "red" && !doc.includes("boldsymbol")) {
        if (source.includes("n_2+y")) assert.ok(doc.includes("{2}}{\\textcolor{#dc414c}{+y}}"));
        if (first === "2" && source.includes("x+2")) assert.ok(doc.includes("$x+{\\textcolor{#dc414c}{2+y}}$"));
        if (last === "2") assert.ok(doc.includes("{\\textcolor{#dc414c}{x+2}}+y$"));
      }
    }
    assert.equal(doc, source);
  }
});

test("typing across a formula boundary keeps both delimiters of the remaining math", () => {
  const doc = "前文 $x+2+y$ 后文";
  for (const [from, to, expected] of [
    [0, doc.indexOf("2") + 1, "新$+y$ 后文"],
    [doc.indexOf("2"), doc.length, "前文 $x+$新"],
  ] as const) {
    const state = EditorState.create({ doc, selection: { anchor: from, head: to }, extensions: [liveMarkdown] });
    assert.equal(state.update({ ...state.replaceSelection("新"), userEvent: "input.type" }).newDoc.toString(), expected);
  }
});

test("formatting a run inside a Markdown table cell keeps the table structure", () => {
  const source = "| 项目 | 说明 |\n| --- | --- |\n| 重点 | 保留 |";
  const start = source.indexOf("重点");
  const bold = toggle(source, "bold", start, start + 2);
  assert.equal(bold, "| 项目 | 说明 |\n| --- | --- |\n| <lm-b>重点</lm-b> | 保留 |");
  const tree = parseAnnotation(bold);
  assert.ok(tree.children.some((node) => node.type === "table"));
  const json = JSON.stringify(tree);
  assert.ok(json.includes("annotation-bold"));
  assert.ok(json.includes('"type":"tableCell"'));
  const again = bold.indexOf("重点");
  assert.equal(toggle(bold, "bold", again, again + 2), source);
});

test("re-selecting a formatted inline formula from inside its glyphs toggles styles cleanly", () => {
  const source = "典型的 $n = 10, m = 15$ 例子";
  const mathStart = source.indexOf("$");
  const mathEnd = source.lastIndexOf("$") + 1;
  const red = toggle(source, "red", mathStart, mathEnd);
  assert.equal(red, "典型的 <lm-r>$n = 10, m = 15$</lm-r> 例子");

  // Dragging across the rendered formula selects offsets strictly inside $...$.
  const innerStart = red.indexOf("$") + 1;
  const innerEnd = red.lastIndexOf("$");
  const runs = formatRuns(parseAnnotation(red), red, innerStart, innerEnd);
  assert.ok(runs.every((run) => run.flags.includes("r")));
  assert.equal(toggle(red, "red", innerStart, innerEnd), source);

  // Removing red from only part of an <lm-r>-wrapped formula pushes red to the rest.
  const ten = red.indexOf("10");
  const partialUnred = toggle(red, "red", ten, ten + 2);
  assert.ok(!partialUnred.includes("<lm-r>"));
  assert.doesNotThrow(() => katex.renderToString(partialUnred.split("$")[1]));
  const ten2 = partialUnred.indexOf("10");
  assert.ok(!formatRuns(parseAnnotation(partialUnred), partialUnred, ten2, ten2 + 2)[0].flags.includes("r"));

  // Adding bold to part of an <lm-r>-wrapped formula keeps <lm-r> outside.
  const partialBold = toggle(red, "bold", ten, ten + 2);
  assert.equal(partialBold, "典型的 <lm-r>$n = {\\boldsymbol{10}}, m = 15$</lm-r> 例子");
  assert.doesNotThrow(() => katex.renderToString(partialBold.split("$")[1]));
  const boldTen = partialBold.indexOf("10");
  assert.equal(toggle(partialBold, "bold", boldTen, boldTen + 2), red);
});

test("re-selecting mixed text and formula ending inside the formula cancels both", () => {
  const source = "典型的 $n = 10$";
  const red = toggle(source, "red", 0, source.length);
  assert.equal(red, "<lm-r>典型的 </lm-r><lm-r>$n = 10$</lm-r>");
  // Mouse drag ends on `0` (right before the closing `$`).
  const from = red.indexOf("典");
  const to = red.lastIndexOf("$");
  assert.equal(toggle(red, "red", from, to), source);
});

test("multi-child <lm-...> wrappers and partial inner math styles toggle cleanly", () => {
  const multi = "<lm-r>重点 $n = 10$ 结论</lm-r>";
  assert.equal(toggle(multi, "red", multi.indexOf("重"), multi.indexOf("论") + 1), "重点 $n = 10$ 结论");
  const justMath = toggle(multi, "red", multi.indexOf("n"), multi.indexOf("10") + 2);
  assert.equal(justMath, "<lm-r>重点 </lm-r>$n = 10$<lm-r> 结论</lm-r>");

  // Sub-selection inside styled math removes style from only the chosen token.
  const styled = "${\\textcolor{#dc414c}{n = 10}}$";
  const partial = toggle(styled, "red", styled.indexOf("10"), styled.indexOf("10") + 2);
  assert.doesNotThrow(() => katex.renderToString(partial.split("$")[1]));
  assert.equal(partial, "${\\textcolor{#dc414c}{n =}} 10$");
  assert.equal(toggle(partial, "red", partial.indexOf("n"), partial.indexOf("=") + 1), "$n = 10$");

  // Superset selection starting inside a styled math token stays balanced and merges cleanly.
  const prefixStyled = "${\\textcolor{#dc414c}{n}} = 10$";
  const span = balancedMathSpan(prefixStyled, prefixStyled.indexOf("n"), prefixStyled.indexOf("10") + 2);
  assert.deepEqual(span, { from: 1, to: prefixStyled.length - 1 });
  const allRed = toggle(prefixStyled, "red", span!.from, span!.to);
  assert.equal(allRed, "<lm-r>$n = 10$</lm-r>");
  assert.equal(toggle(allRed, "red", allRed.indexOf("n"), allRed.indexOf("10") + 2), "$n = 10$");

  // Cross-style drag inside math (`1+y` inside `{\textcolor{#dc414c}{x+1}}+y`) works for formatting and typing.
  const cross = "${\\textcolor{#dc414c}{x+1}}+y$";
  const onePos = cross.lastIndexOf("1");
  const crossSpan = balancedMathSpan(cross, onePos, cross.indexOf("y") + 1);
  assert.deepEqual(crossSpan, { from: onePos, to: cross.indexOf("y") + 1 });
  const crossBold = toggle(cross, "bold", crossSpan!.from, crossSpan!.to);
  assert.doesNotThrow(() => katex.renderToString(crossBold.split("$")[1]));
  assert.equal(toggle(crossBold, "bold", crossBold.lastIndexOf("1"), crossBold.lastIndexOf("y") + 1), cross);

  const edited = balanceStyleReplacement(cross, onePos, cross.indexOf("y") + 1, "z");
  const afterEdit = cross.slice(0, edited.from) + edited.insert + cross.slice(edited.to);
  assert.doesNotThrow(() => katex.renderToString(afterEdit.split("$")[1]));
});

test("whole display math and Markdown strong text toggle on and off", () => {
  const block = "$$\n\\frac{a+b}{a-1}\n$$";
  const redBlock = toggle(block, "red", 0, block.length);
  assert.equal(redBlock, "$$\n{\\textcolor{#dc414c}{\\frac{a+b}{a-1}}}\n$$");
  assert.doesNotThrow(() => katex.renderToString(redBlock.slice(3, -3), { displayMode: true }));
  assert.equal(toggle(redBlock, "red", 0, redBlock.length), block);

  // Markdown **strong** unbolds cleanly, including partial selection next to punctuation.
  const heading = "**彼得松图（Petersen Graph）** — 典型的 <lm-r>3-正则图</lm-r>";
  assert.equal(
    toggle(heading, "bold", heading.indexOf("彼"), heading.indexOf("）") + 1),
    "彼得松图（Petersen Graph） — 典型的 <lm-r>3-正则图</lm-r>",
  );
  const partialUnbold = toggle(heading, "bold", heading.indexOf("彼"), heading.indexOf("图") + 1);
  assert.equal(partialUnbold, "彼得松图<lm-b>（Petersen Graph）</lm-b> — 典型的 <lm-r>3-正则图</lm-r>");
  const unboldAll = toggle(partialUnbold, "bold", partialUnbold.indexOf("（"), partialUnbold.indexOf("）") + 1);
  assert.equal(unboldAll, "彼得松图（Petersen Graph） — 典型的 <lm-r>3-正则图</lm-r>");

  // Combining Markdown **strong** with red works without breaking CommonMark flanking.
  const wrapped = "前**重点**后";
  const both = toggle(wrapped, "red", wrapped.indexOf("重"), wrapped.indexOf("点") + 1);
  const tree = JSON.stringify(parseAnnotation(both));
  assert.ok(tree.includes("annotation-bold") && tree.includes("annotation-red"));
  assert.equal(toggle(both, "red", both.indexOf("重"), both.indexOf("点") + 1), "前<lm-b>重点</lm-b>后");
  assert.equal(toggle(both, "bold", both.indexOf("重"), both.indexOf("点") + 1), "前<lm-r>重点</lm-r>后");
});

test("parseAnnotation supports CJK-friendly bold around Chinese punctuation and inline math", () => {
  for (const sample of ["**结论：**测试", "**（1）**步骤", "前**“重点”**后", "前**$x^2$**后"]) {
    const tree = parseAnnotation(sample);
    const json = JSON.stringify(tree);
    assert.ok(json.includes('"type":"strong"'), `expected strong node for ${sample}`);
  }
});

test("parseAnnotation recovers all four adjacent math delimiter collisions with exact offsets", () => {
  const cases = [
    { source: "$a$$b$", expected: ["a", "b"] },
    { source: "$a$$$b$$", expected: ["a", "b"] },
    { source: "$$a$$$$b$$", expected: ["a", "b"] },
    { source: "$$a$$$b$", expected: ["a", "b"] },
    { source: "前$x+1$$y+2$$z+3$后", expected: ["x+1", "y+2", "z+3"] },
  ];
  for (const { source, expected } of cases) {
    const tree = parseAnnotation(source);
    const mathNodes: Array<{ value: string; start?: number; end?: number }> = [];
    const walk = (node: any) => {
      if (node.type === "inlineMath" || node.type === "math") {
        mathNodes.push({ value: node.value, start: node.position?.start.offset, end: node.position?.end.offset });
      }
      if (Array.isArray(node.children)) node.children.forEach(walk);
    };
    walk(tree);
    assert.deepEqual(mathNodes.map((m) => m.value), expected, `adjacent split for ${source}`);
    for (const node of mathNodes) {
      assert.ok(node.start != null && node.end != null);
      const raw = source.slice(node.start, node.end);
      assert.ok(raw.startsWith("$") && raw.endsWith("$"), `exact offset slice ${raw}`);
      assert.doesNotThrow(() => katex.renderToString(node.value));
    }
  }

  // Non-math currency/prose, escaped dollars, code spans, and empty $$$$ must not falsely parse as math.
  for (const safe of ["Price is $5 only", "Price is \\$5 or \\$10", "`$a$$b$`", "\\$a\\$\\$b\\$", "$$$$", "Costs $$ 5"]) {
    const tree = parseAnnotation(safe);
    const mathValues: string[] = [];
    const walk = (node: any) => {
      if (node.type === "inlineMath" || node.type === "math") mathValues.push(node.value);
      if (Array.isArray(node.children)) node.children.forEach(walk);
    };
    walk(tree);
    assert.deepEqual(mathValues.filter(Boolean), [], `must not misparse ${safe}`);
  }
});
