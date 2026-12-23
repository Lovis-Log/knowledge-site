import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { enhanceInlineMath } from "../../lib/math-display";
import { Markdown } from "../../components/markdown";

test("enhanceInlineMath upgrades top-level inline fractions and large operators while preserving scripts", () => {
  assert.equal(enhanceInlineMath("\\frac{1}{2} + x"), "\\dfrac{1}{2} + x");
  assert.equal(enhanceInlineMath("e^{\\frac{1}{2}} + \\frac{a}{b}"), "e^{\\frac{1}{2}} + \\dfrac{a}{b}");
  assert.equal(enhanceInlineMath("a_{\\frac{n}{2}}"), "a_{\\frac{n}{2}}");
  assert.equal(enhanceInlineMath("\\sum_{i=1}^{n} \\frac{1}{i^2}"), "\\sum\\limits_{i=1}^{n} \\dfrac{1}{i^2}");
  assert.equal(enhanceInlineMath("\\prod_{k=1}^m x_k"), "\\prod\\limits_{k=1}^m x_k");
  assert.equal(enhanceInlineMath("\\lim_{x \\to 0} \\frac{\\sin x}{x}"), "\\lim\\limits_{x \\to 0} \\dfrac{\\sin x}{x}");
  assert.equal(enhanceInlineMath("\\sum\\nolimits_{i=1}^n a_i"), "\\sum\\nolimits_{i=1}^n a_i");
  assert.equal(enhanceInlineMath("\\text{ratio \\frac{1}{2}} + \\frac{1}{2}"), "\\text{ratio \\frac{1}{2}} + \\dfrac{1}{2}");
  assert.equal(enhanceInlineMath("x^{\\sum_{i=1}^n i}"), "x^{\\sum_{i=1}^n i}");
});

test("Markdown inline MathFormula renders dfrac and op-limits while preserving original TeX annotation", () => {
  const formula = "\\sum_{i=1}^{n} \\frac{1}{i^2}";
  const html = renderToStaticMarkup(createElement(Markdown, { markdown: `求和 $${formula}$ 如下。`, lang: "zh" }));
  assert.match(html, /class="[^"]*\bop-limits\b/);
  assert.match(html, /class="[^"]*\bmfrac\b/);
  assert.match(html, /class="katex"[^>]*data-tall-math=""/);
  const annotation = /<annotation encoding="application\/x-tex">([^<]+)<\/annotation>/.exec(html)?.[1];
  assert.equal(annotation?.trim(), formula);

  const tagged = renderToStaticMarkup(createElement(Markdown, { markdown: "$$\nx = 1 \\tag{1}\n$$", lang: "zh" }));
  assert.match(tagged, /class="katex-display"[^>]*data-math-tagged=""/);
});
