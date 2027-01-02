import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { annotationLines, type AnnotationFragment } from "../../lib/annotation-line-geometry";
import {
  ANNOTATION_MARKER_SIZE,
  CODE_MARKER_MERGE_DISTANCE,
  layoutCodeMarkers,
  measureAnnotationMarks,
} from "../../components/reading-annotation-marks";

function fragment(options: Partial<AnnotationFragment>): AnnotationFragment {
  return { id: "first", draft: false, left: 10, right: 50, top: 30, bottom: 49, baseline: 44, size: 20, ...options };
}

test("one rule follows the row despite inline math, overlaps and a draft", () => {
  const lines = annotationLines([
    fragment({}),
    fragment({ left: 50, right: 80, top: 19, bottom: 57, baseline: 45 }),
    fragment({ id: "second", left: 65, right: 110 }),
    fragment({ id: "draft", draft: true, left: 95, right: 120 }),
  ]);
  assert.equal(lines.length, 1);
  assert.deepEqual(lines.map(({ left, right, top, ids }) => ({ left, right, top, ids })),
    [{ left: 10, right: 120, top: 57, ids: ["first", "second"] }]);
});

test("unselected gaps and distinct baselines keep their own rules", () => {
  const lines = annotationLines([
    fragment({}),
    fragment({ left: 60, right: 100, baseline: 43, bottom: 47 }),
    fragment({ id: "next", top: 62, bottom: 81, baseline: 76 }),
  ]);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].top, lines[1].top);
  assert.ok(lines[1].top < lines[2].top);
  assert.ok(lines[0].right < lines[1].left);
});

const tallBlock = { left: 100, right: 760, top: 200, bottom: 900 };

test("code annotation icons sit beside their own lines in a tall code block", () => {
  const [top] = layoutCodeMarkers([{ id: "top", draft: false, top: 260, bottom: 286 }], tallBlock, 1200);
  assert.equal(top.left, tallBlock.right, "desktop icon sits in the right gutter outside the code scroll area");
  assert.equal(top.top, (260 + 286) / 2 - ANNOTATION_MARKER_SIZE / 2);

  const [middle] = layoutCodeMarkers([{ id: "middle", draft: false, top: 500, bottom: 526 }], tallBlock, 1200);
  assert.equal(middle.top, (500 + 526) / 2 - ANNOTATION_MARKER_SIZE / 2);
  assert.ok(top.top < middle.top, "top annotation does not jump to the block's midpoint");

  const [bottom] = layoutCodeMarkers([{ id: "bottom", draft: false, top: 870, bottom: 896 }], tallBlock, 1200);
  assert.equal(bottom.top, tallBlock.bottom - ANNOTATION_MARKER_SIZE, "bottom icon stays alongside the block");
  assert.ok(middle.top < bottom.top);

  const separate = layoutCodeMarkers([
    { id: "top", draft: false, top: 260, bottom: 286 },
    { id: "bottom", draft: false, top: 870, bottom: 896 },
  ], tallBlock, 1200);
  assert.deepEqual(separate.map((marker) => marker.ids), [["top"], ["bottom"]]);
  assert.ok(separate[1].top > separate[0].top);
});

test("code annotations merge only when nearby, overlapping or part of one annotation", () => {
  const near = layoutCodeMarkers([
    { id: "first", draft: false, top: 300, bottom: 326 },
    { id: "second", draft: false, top: 326, bottom: 352 },
  ], tallBlock, 1200);
  assert.equal(near.length, 1);
  assert.deepEqual(near[0].ids, ["first", "second"]);
  assert.equal(near[0].top, (300 + 352) / 2 - ANNOTATION_MARKER_SIZE / 2);

  const overlapping = layoutCodeMarkers([
    { id: "wide", draft: false, top: 400, bottom: 452 },
    { id: "same-lines", draft: false, top: 426, bottom: 452 },
  ], tallBlock, 1200);
  assert.equal(overlapping.length, 1);
  assert.deepEqual(overlapping[0].ids, ["wide", "same-lines"]);

  const oneAnnotation = layoutCodeMarkers([
    { id: "split", draft: false, top: 260, bottom: 286 },
    { id: "split", draft: false, top: 600, bottom: 626 },
  ], tallBlock, 1200);
  assert.equal(oneAnnotation.length, 1, "spans of one annotation share one icon");
  assert.deepEqual(oneAnnotation[0].ids, ["split"]);
  assert.equal(oneAnnotation[0].top, (260 + 626) / 2 - ANNOTATION_MARKER_SIZE / 2);

  const draft = layoutCodeMarkers([{ id: "draft", draft: true, top: 300, bottom: 326 }], tallBlock, 1200);
  assert.deepEqual(draft[0].ids, []);
  const draftWithSaved = layoutCodeMarkers([
    { id: "saved", draft: false, top: 300, bottom: 326 },
    { id: "draft", draft: true, top: 326, bottom: 352 },
  ], tallBlock, 1200);
  assert.equal(draftWithSaved.length, 1);
  assert.deepEqual(draftWithSaved[0].ids, ["saved"]);
  assert.deepEqual(layoutCodeMarkers([], tallBlock, 1200), []);
});

test("separate code annotation icons are pushed apart instead of colliding", () => {
  const first = { id: "first", draft: false, top: 300, bottom: 326 };
  // Centers 32px apart: too far to merge, yet closer than one 44px button.
  const second = { id: "second", draft: false, top: 332, bottom: 358 };
  assert.ok(
    (second.top + second.bottom) / 2 - (first.top + first.bottom) / 2 > CODE_MARKER_MERGE_DISTANCE,
  );
  const markers = layoutCodeMarkers([first, second], tallBlock, 1200);
  assert.equal(markers.length, 2);
  assert.deepEqual(markers.map((marker) => marker.ids), [["first"], ["second"]]);
  assert.ok(markers[1].top >= markers[0].top + ANNOTATION_MARKER_SIZE);
});

test("narrow screens keep code annotation icons at the right edge beside the selection", () => {
  const block = { left: 24, right: 370, top: 200, bottom: 900 };
  const [marker] = layoutCodeMarkers([{ id: "bottom", draft: false, top: 870, bottom: 896 }], block, 390);
  assert.equal(marker.left, block.right - ANNOTATION_MARKER_SIZE);
  assert.equal(marker.top, block.bottom - ANNOTATION_MARKER_SIZE);
});

function withDom(t: import("node:test").TestContext) {
  const win = new Window({ url: "http://localhost/" });
  Object.defineProperty(win.document.documentElement, "clientWidth", { configurable: true, value: 1200 });
  const globals: Record<string, unknown> = {
    window: win,
    document: win.document,
    Element: win.Element,
    HTMLElement: win.HTMLElement,
    Node: win.Node,
    Text: win.Text,
    Range: win.Range,
    DOMRect: win.DOMRect,
    getComputedStyle: win.getComputedStyle.bind(win),
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  t.after(() => void win.close());
  return win;
}

function rectOf(left: number, top: number, width: number, height: number) {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON() { return this; },
  } as DOMRect;
}

function setBox(node: Element, box: DOMRect) {
  Object.defineProperty(node, "getBoundingClientRect", { configurable: true, value: () => box });
  Object.defineProperty(node, "checkVisibility", { configurable: true, value: () => box.height > 0 });
}

function textRange(doc: Document, text: Text, box: DOMRect): Range {
  const range = doc.createRange();
  range.selectNodeContents(text);
  Object.defineProperty(range, "getClientRects", { configurable: true, value: () => [box] });
  Object.defineProperty(range, "getBoundingClientRect", { configurable: true, value: () => box });
  return range;
}

function katexFormula(
  doc: Document,
  { displayStyle, baseBox, strutBox, fontSize = "18px" }: {
    displayStyle: boolean;
    baseBox: DOMRect;
    strutBox: DOMRect;
    fontSize?: string;
  },
) {
  const katex = doc.createElement("span");
  katex.className = "katex";
  katex.style.fontSize = fontSize;
  setBox(katex, baseBox);
  if (displayStyle) {
    const mathml = doc.createElement("span");
    mathml.className = "katex-mathml";
    const mstyle = doc.createElement("mstyle");
    mstyle.setAttribute("displaystyle", "true");
    mathml.appendChild(mstyle);
    katex.appendChild(mathml);
  }
  const html = doc.createElement("span");
  html.className = "katex-html";
  const base = doc.createElement("span");
  base.className = "base";
  setBox(base, baseBox);
  const strut = doc.createElement("span");
  strut.className = "strut";
  strut.style.verticalAlign = "-4px";
  setBox(strut, strutBox);
  base.appendChild(strut);
  html.appendChild(base);
  katex.appendChild(html);
  const range = doc.createRange();
  range.selectNodeContents(html);
  return { katex, range };
}

test("mixed annotation spanning text and display math draws only the formula icon without extra underlines", (t) => {
  const win = withDom(t);
  const doc = win.document as unknown as Document;
  const article = doc.createElement("div");
  setBox(article, rectOf(100, 50, 700, 800));
  doc.body.appendChild(article);

  const p = doc.createElement("p");
  setBox(p, rectOf(100, 100, 680, 28));
  const prose = doc.createTextNode("由 Wallis 乘积公式可得");
  p.appendChild(prose);
  article.appendChild(p);

  const display = doc.createElement("div");
  display.className = "katex-display";
  setBox(display, rectOf(100, 140, 680, 64));
  const { katex, range: formulaRange } = katexFormula(doc, {
    displayStyle: true,
    baseBox: rectOf(220, 144, 240, 56),
    strutBox: rectOf(220, 144, 0, 56),
  });
  display.appendChild(katex);
  article.appendChild(display);

  const proseRange = textRange(doc, prose, rectOf(100, 104, 180, 22));
  const geometry = measureAnnotationMarks(article, [
    { id: "mixed", ranges: [proseRange, formulaRange] },
    { id: "prose-overlap", ranges: [proseRange] },
  ]);

  assert.equal(geometry.formulas.length, 1);
  assert.equal(geometry.formulas[0].kind, "formula");
  assert.deepEqual(geometry.formulas[0].ids, ["mixed"]);
  assert.equal(geometry.lines.length, 1, "overlapping prose-only annotation keeps its dashed underline");
  assert.deepEqual(geometry.lines[0].ids, ["prose-overlap"]);
  assert.deepEqual(geometry.areas.map((area) => area.id), ["prose-overlap"]);

  // A mixed draft spanning prose + display formula also renders only its dimmed icon.
  const draftOnly = measureAnnotationMarks(article, [
    { id: "draft-mixed", draft: true, ranges: [proseRange, formulaRange] },
  ]);
  assert.equal(draftOnly.lines.length, 0);
  assert.equal(draftOnly.formulas.length, 1);
  assert.deepEqual(draftOnly.formulas[0].ids, []);
});

test("mixed annotation spanning text and code block draws only the code icon while preserving overlapping text underlines", (t) => {
  const win = withDom(t);
  const doc = win.document as unknown as Document;
  const article = doc.createElement("div");
  setBox(article, rectOf(100, 50, 700, 800));
  doc.body.appendChild(article);

  const p = doc.createElement("p");
  setBox(p, rectOf(100, 100, 680, 28));
  const intro = doc.createTextNode("实现代码如下：");
  p.appendChild(intro);
  article.appendChild(p);

  const codeBlock = doc.createElement("div");
  codeBlock.className = "code-block";
  setBox(codeBlock, rectOf(100, 140, 660, 160));
  const pre = doc.createElement("pre");
  const code = doc.createElement("code");
  const codeText = doc.createTextNode("return acc;");
  code.appendChild(codeText);
  pre.appendChild(code);
  codeBlock.appendChild(pre);
  article.appendChild(codeBlock);

  const introRange = textRange(doc, intro, rectOf(100, 104, 120, 22));
  const codeRange = textRange(doc, codeText, rectOf(116, 170, 90, 20));
  const geometry = measureAnnotationMarks(article, [
    { id: "code-mixed", ranges: [introRange, codeRange] },
    { id: "intro-only", ranges: [introRange] },
  ]);

  assert.equal(geometry.formulas.length, 1);
  assert.equal(geometry.formulas[0].kind, "code");
  assert.deepEqual(geometry.formulas[0].ids, ["code-mixed"]);
  assert.equal(geometry.lines.length, 1);
  assert.deepEqual(geometry.lines[0].ids, ["intro-only"]);
});

test("large inline-syntax display formula with numbering and punctuation draws only icon, while ordinary inline math draws underlines", (t) => {
  const win = withDom(t);
  const doc = win.document as unknown as Document;
  const article = doc.createElement("div");
  setBox(article, rectOf(100, 50, 700, 800));
  doc.body.appendChild(article);

  const numbered = doc.createElement("p");
  setBox(numbered, rectOf(100, 100, 680, 56));
  const numText = doc.createTextNode("(1) ");
  const { katex: largeMath, range: largeRange } = katexFormula(doc, {
    displayStyle: true,
    baseBox: rectOf(136, 102, 220, 48), // 48 >= 1.8 * 18
    strutBox: rectOf(136, 102, 0, 48),
  });
  const punctText = doc.createTextNode("；");
  numbered.append(numText, largeMath, punctText);
  article.appendChild(numbered);

  const inlinePara = doc.createElement("p");
  setBox(inlinePara, rectOf(100, 190, 680, 28));
  const lead = doc.createTextNode("设 ");
  const { katex: smallMath, range: smallRange } = katexFormula(doc, {
    displayStyle: false,
    baseBox: rectOf(124, 194, 48, 22), // ordinary inline math
    strutBox: rectOf(124, 194, 0, 22),
  });
  const tail = doc.createTextNode(" 为常数");
  inlinePara.append(lead, smallMath, tail);
  article.appendChild(inlinePara);

  const geometry = measureAnnotationMarks(article, [
    {
      id: "exercise-large",
      ranges: [
        textRange(doc, numText, rectOf(100, 114, 28, 22)),
        largeRange,
        textRange(doc, punctText, rectOf(358, 114, 14, 22)),
      ],
    },
    {
      id: "inline-note",
      ranges: [
        textRange(doc, lead, rectOf(100, 194, 24, 22)),
        smallRange,
        textRange(doc, tail, rectOf(172, 194, 54, 22)),
      ],
    },
  ]);

  assert.equal(geometry.formulas.length, 1);
  assert.deepEqual(geometry.formulas[0].ids, ["exercise-large"]);
  assert.equal(geometry.lines.length, 1, "standalone prose + inline math keeps its dashed underline");
  assert.deepEqual(geometry.lines[0].ids, ["inline-note"]);
  assert.deepEqual(geometry.areas.every((area) => area.id === "inline-note"), true);
});

test("prose sentence with inline dfrac keeps dashed underlines and bridges math gaps", (t) => {
  const win = withDom(t);
  const doc = win.document as unknown as Document;
  const article = doc.createElement("div");
  setBox(article, rectOf(100, 50, 700, 800));
  doc.body.appendChild(article);

  const sentence = doc.createElement("p");
  setBox(sentence, rectOf(100, 120, 680, 52));
  const lead = doc.createTextNode("因为 ");
  const { katex: dfracMath, range: dfracRange } = katexFormula(doc, {
    displayStyle: true,
    baseBox: rectOf(148, 122, 60, 44), // 44 >= 1.8 * 18 from enhanced inline \dfrac
    strutBox: rectOf(148, 122, 0, 30),
  });
  const tail = doc.createTextNode(" 恒成立");
  sentence.append(lead, dfracMath, tail);
  article.appendChild(sentence);

  const geometry = measureAnnotationMarks(article, [
    {
      id: "sentence-dfrac",
      ranges: [
        textRange(doc, lead, rectOf(100, 132, 42, 22)), // 6px gap to dfracMath
        dfracRange,
        textRange(doc, tail, rectOf(214, 132, 66, 22)), // 6px gap after dfracMath
      ],
    },
  ]);

  assert.equal(geometry.formulas.length, 0, "prose sentence with inline dfrac must not degrade to icon-only");
  assert.equal(geometry.lines.length, 1, "inline math gaps within one annotation bridge into one continuous underline");
  assert.deepEqual(geometry.lines[0].ids, ["sentence-dfrac"]);

  // Separate prose annotations separated by 6px still stay disconnected.
  const proseOnly = annotationLines([
    fragment({ id: "a", left: 10, right: 50 }),
    fragment({ id: "b", left: 56, right: 100 }),
  ]);
  assert.equal(proseOnly.length, 2);

  // Pathological long digit runs beside large inline math must run linearly with no ReDoS.
  const longDigits = doc.createTextNode("123456789012345678901234567890项");
  sentence.append(longDigits);
  const t0 = performance.now();
  const perfGeo = measureAnnotationMarks(article, [
    {
      id: "perf-linear",
      ranges: [textRange(doc, longDigits, rectOf(100, 132, 220, 22)), dfracRange],
    },
  ]);
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 50, `expected linear timing, got ${elapsed}ms`);
  assert.equal(perfGeo.formulas.length, 0);
});

test("folding removes underline hit areas and opening clips them until the line appears", (t) => {
  const doc = withDom(t).document as unknown as Document;
  const article = doc.createElement("div");
  article.innerHTML = '<div class="fold-proof" data-open="true"><div class="fold-proof-clip"><p>solution</p></div></div>';
  doc.body.append(article);
  const fold = article.firstElementChild!;
  const clip = fold.firstElementChild!;
  const p = clip.firstElementChild!;
  setBox(article, rectOf(0, 0, 700, 800));
  setBox(p, rectOf(10, 100, 600, 32));
  const range = textRange(doc, p.firstChild as Text, rectOf(10, 104, 120, 20));
  const measure = () => measureAnnotationMarks(article, [{ id: "answer", ranges: [range] }]);
  setBox(clip, rectOf(0, 80, 700, 12));
  assert.equal(measure().lines.length, 0);
  setBox(clip, rectOf(0, 80, 700, 100));
  assert.equal(measure().lines.length, 1);
  fold.setAttribute("data-open", "false");
  assert.equal(measure().areas.length, 0);
  assert.equal(measure().lines.length, 0);
});
