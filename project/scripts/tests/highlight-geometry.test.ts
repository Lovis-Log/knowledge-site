import { test } from "node:test";
import assert from "node:assert/strict";

import { Window } from "happy-dom";
import { drawMathHighlights, groupHighlightBands } from "../../lib/highlight-geometry";

// Measured rects for `t = \sqrt{\frac{L}{g\sin\theta}}\ln\frac{L+\sqrt{L^2-l^2}}{l}`
// at 21.78px: the selection runs from `ln` to the end of the formula, so the
// numerator, `ln` and the denominator sit on three different math rows.
const ln = { top: 110.4, bottom: 134.4, left: 467.4, right: 484.4, size: 21.78 };
const numerator = [
  { top: 89.7, bottom: 120.7, left: 490.6, right: 502.4, size: 21.78 }, // L
  { top: 95.7, bottom: 119.7, left: 507.2, right: 519.5, size: 21.78 }, // +
  { top: 89.7, bottom: 120.7, left: 542.5, right: 554.3, size: 21.78 }, // L under the root
  { top: 94.4, bottom: 111.4, left: 554.3, right: 561.9, size: 15.25 }, // superscript 2
];
const denominator = { top: 119.3, bottom: 150.3, left: 542.1, right: 548.3, size: 21.78 };

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 0.01, `${actual} ≈ ${expected}`);
}

test("formula selection bands stay continuous per math row", () => {
  const bands = groupHighlightBands([ln, ...numerator, denominator]);

  // One band per row: numerator, baseline `ln`, denominator.
  assert.equal(bands.length, 3);
  assert.ok(bands.every((band) => band.height <= 31.01), "rows never merge into one tall block");

  const top = bands.find((band) => band.top === 89.7);
  const log = bands.find((band) => band.left === 467.4);
  const bottom = bands.find((band) => band.top === 119.3);
  assert.ok(top && log && bottom);

  // The numerator band bridges KaTeX's spacing and reaches the superscript
  // instead of leaving a strip per glyph.
  close(top.left, 490.6);
  close(top.width, 71.3);
  close(top.height, 31);
  close(log.width, 17);
  close(log.height, 24);
  close(bottom.left, 542.1);
  close(bottom.width, 6.2);
  close(bottom.height, 31);

  // A single selected symbol keeps the exact selected bounds.
  const [glyph] = groupHighlightBands([{ top: 10, bottom: 34, left: 5, right: 11.2, size: 21.78 }]);
  assert.equal(glyph.top, 10);
  assert.equal(glyph.left, 5);
  assert.equal(glyph.height, 24);
  close(glyph.width, 6.2);

  // Zero-width fragments (KaTeX's hidden spacing) never become bands.
  assert.deepEqual(groupHighlightBands([{ top: 10, bottom: 34, left: 5, right: 5, size: 21.78 }]), []);
});

test("prose and an inline fraction share one band without joining the next text line", () => {
  const bands = groupHighlightBands([
    { top: 11, bottom: 33, left: 10, right: 55, size: 20 },
    { top: 6, bottom: 21, left: 62, right: 73, size: 20, rowCenter: 22 },
    { top: 25, bottom: 37, left: 63, right: 75, size: 20, rowCenter: 22 },
    { top: 11, bottom: 33, left: 82, right: 110, size: 20 },
    { top: 44, bottom: 66, left: 10, right: 41, size: 20 },
  ], 3);

  assert.deepEqual(bands, [
    { top: 6, left: 10, width: 100, height: 31 },
    { top: 44, left: 10, width: 31, height: 22 },
  ]);
});

test("a fully selected cases formula uses one block while one selected glyph keeps its bounds", async () => {
  const window = new Window();
  const { document, DOMRect } = window;
  const domGlobals = { document, NodeFilter: window.NodeFilter, Element: window.Element, Text: window.Text, Range: window.Range, getComputedStyle: window.getComputedStyle.bind(window) };
  const original = Object.getOwnPropertyDescriptors(globalThis);
  for (const [key, value] of Object.entries(domGlobals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  try {
    document.body.innerHTML = '<div class="katex-display"><span class="katex"><span class="katex-html"><span>A</span><span class="mtable"><span>1</span><span>0</span></span><span class="vlist-s">&#8203;</span></span></span></div>';
    const equation = document.querySelector(".katex-display")!;
    equation.getBoundingClientRect = () => new DOMRect(10, 10, 360, 100);
    const rendered = equation.querySelector(".katex-html")!;
    const bounds = new Map([
      [rendered, new DOMRect(80, 25, 151, 65)],
      [rendered.children[0].firstChild, new DOMRect(80, 48, 24, 18)],
      [rendered.children[1].children[0].firstChild, new DOMRect(200, 28, 12, 18)],
      [rendered.children[1].children[1].firstChild, new DOMRect(200, 68, 12, 18)],
    ]);
    const ranges = [...bounds.keys()].slice(1).map((node) => {
      const range = new window.Range();
      range.selectNodeContents(node!);
      const clientRects = range.getClientRects();
      clientRects.push(bounds.get(node)!);
      range.getClientRects = () => clientRects;
      return range as unknown as Range;
    });
    window.Range.prototype.getBoundingClientRect = function () {
      return bounds.get(this.startContainer) ?? new DOMRect();
    };

    const [whole, partial] = drawMathHighlights(new Map(), [ranges, [ranges[1]]]);
    assert.deepEqual(whole[0].bands, [{ top: 15, left: 70, width: 151, height: 65 }]);
    assert.deepEqual(partial[0].bands, [{ top: 18, left: 190, width: 12, height: 18 }]);
  } finally {
    for (const key of Object.keys(domGlobals)) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
    await window.close();
  }
});

test("preview selection draws rounded bands on prose blocks, skips pre code blocks, and preserves partial fraction bounds", async () => {
  const window = new Window();
  const { document, DOMRect } = window;
  const domGlobals = { document, NodeFilter: window.NodeFilter, Element: window.Element, Text: window.Text, Range: window.Range, getComputedStyle: window.getComputedStyle.bind(window) };
  const original = Object.getOwnPropertyDescriptors(globalThis);
  for (const [key, value] of Object.entries(domGlobals)) Object.defineProperty(globalThis, key, { configurable: true, value });
  try {
    document.body.innerHTML =
      '<p id="prose">Hello world</p>' +
      '<pre id="code"><code>const x = 1;</code></pre>' +
      '<p id="math"><span class="katex"><span class="katex-html"><span class="base"><span class="mfrac"><span class="num">a</span><span class="frac-line"></span><span class="den">b</span></span></span></span></span></p>';
    const prose = document.getElementById("prose")!;
    const pre = document.getElementById("code")!;
    const math = document.getElementById("math")!;
    const numText = math.querySelector(".num")!.firstChild!;
    const denText = math.querySelector(".den")!.firstChild!;
    const fracLine = math.querySelector(".frac-line")!;

    prose.getBoundingClientRect = () => new DOMRect(0, 0, 300, 30);
    pre.getBoundingClientRect = () => new DOMRect(0, 40, 300, 30);
    math.getBoundingClientRect = () => new DOMRect(0, 80, 300, 50);
    fracLine.getBoundingClientRect = () => new DOMRect(10, 102, 24, 2);

    const makeRange = (node: NonNullable<typeof prose.firstChild>, box: InstanceType<typeof DOMRect>) => {
      const range = new window.Range();
      range.selectNodeContents(node);
      const clientRects = range.getClientRects();
      clientRects.push(box);
      range.getClientRects = () => clientRects;
      return range as unknown as Range;
    };

    const proseRange = makeRange(prose.firstChild!, new DOMRect(0, 4, 120, 22));
    const codeRange = makeRange(pre.querySelector("code")!.firstChild!, new DOMRect(4, 44, 90, 20));
    const numRange = makeRange(numText, new DOMRect(12, 84, 14, 16));
    const denRange = makeRange(denText, new DOMRect(12, 108, 14, 16));

    const previewLayers = new Map();
    drawMathHighlights(previewLayers, [[proseRange, codeRange]], "preview", { allBlocks: true });
    assert.equal(previewLayers.has(prose as unknown as HTMLElement), true);
    assert.equal(previewLayers.has(pre as unknown as HTMLElement), false, "pre code blocks stay on native selection");
    const svg = previewLayers.get(prose as unknown as HTMLElement)!;
    assert.equal(svg.getAttribute("data-highlight-kind"), "preview");
    assert.match(svg.firstElementChild!.getAttribute("d") ?? "", /a3,3/, "preview selection bands use rounded corners");

    // Partial numerator-only selection must not pull in the fraction bar or denominator.
    const [numOnly] = drawMathHighlights(new Map(), [[numRange]], "saved");
    assert.equal(numOnly[0].bands[0].left, 12);
    assert.equal(numOnly[0].bands[0].width, 14);

    // Full fraction selection includes the wider fraction bar.
    const [fullFrac] = drawMathHighlights(new Map(), [[numRange, denRange]], "saved");
    assert.equal(fullFrac[0].bands[0].left, 10);
    assert.equal(fullFrac[0].bands[0].width, 24);
  } finally {
    for (const key of Object.keys(domGlobals)) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
    await window.close();
  }
});
