import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import { HighlightText } from "../../components/search-highlight-text";
import {
  findSearchMatches,
  matchesSearchQuery,
  normalizeSearchQuery,
  type SearchMatch,
} from "../../lib/search-highlight";

function assertNeverSplitsSurrogate(text: string, matches: SearchMatch[]) {
  for (const { start, end } of matches) {
    assert.ok(start >= 0 && end <= text.length && start < end, `invalid range ${start}..${end}`);
    for (const boundary of [start, end]) {
      if (boundary <= 0 || boundary >= text.length) continue;
      const before = text.charCodeAt(boundary - 1);
      const after = text.charCodeAt(boundary);
      const splitsPair = before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
      assert.equal(splitsPair, false, `range ${start}..${end} splits a surrogate pair at ${boundary}`);
    }
  }
}

test("normalizeSearchQuery applies NFKC, whitespace collapse, trim and lowercase", () => {
  assert.equal(normalizeSearchQuery("  Hello   World  "), "hello world");
  assert.equal(normalizeSearchQuery("ＡＢＣ　１２３"), "abc 123");
  assert.equal(normalizeSearchQuery("ﬁle ﬃ"), "file ffi");
  assert.equal(normalizeSearchQuery("e\u0301"), "é");
  assert.equal(normalizeSearchQuery("İ"), "i\u0307");
  assert.equal(normalizeSearchQuery(" \n\t "), "");
});

test("matchesSearchQuery keeps contiguous normalized substring semantics", () => {
  const query = normalizeSearchQuery("Linear Algebra");
  assert.equal(matchesSearchQuery("linear algebra notes", query), true);
  assert.equal(matchesSearchQuery("linear notes on algebra", query), false);
  assert.equal(matchesSearchQuery("线性代数", normalizeSearchQuery("代数")), true);
  assert.equal(matchesSearchQuery("ﬁle system", normalizeSearchQuery("FILE")), true);
  assert.equal(matchesSearchQuery("ＡＢＣ", normalizeSearchQuery("abc")), true);
  assert.equal(matchesSearchQuery("cafe\u0301", normalizeSearchQuery("café")), true);
  assert.equal(matchesSearchQuery("hello  \n world", normalizeSearchQuery("hello world")), true);
  assert.equal(matchesSearchQuery("hello world", normalizeSearchQuery("missing")), false);
  assert.equal(matchesSearchQuery("anything", normalizeSearchQuery("   ")), true);
  assert.equal(matchesSearchQuery("İstanbul", normalizeSearchQuery("istanbul")), false);
});

test("findSearchMatches handles ASCII, case folding and CJK offsets", () => {
  assert.deepEqual(findSearchMatches("Alpha beta alpha", "alpha"), [
    { start: 0, end: 5 },
    { start: 11, end: 16 },
  ]);
  assert.deepEqual(findSearchMatches("Linear Algebra", "LINEAR"), [{ start: 0, end: 6 }]);
  assert.deepEqual(findSearchMatches("线性代数与向量空间", "向量"), [{ start: 5, end: 7 }]);
  assert.deepEqual(findSearchMatches("v1.2.3", "1.2"), [{ start: 1, end: 4 }]);
});

test("findSearchMatches maps ligature and fullwidth expansions back to whole source characters", () => {
  assert.equal("ﬁ".length, 1);
  assert.deepEqual(findSearchMatches("aﬁb", "fi"), [{ start: 1, end: 2 }]);
  assert.deepEqual(findSearchMatches("aﬁb", "f"), [{ start: 1, end: 2 }]);
  assert.deepEqual(findSearchMatches("ﬃ", "fi"), [{ start: 0, end: 1 }]);
  assert.deepEqual(findSearchMatches("ＡＢＣ测试", "abc"), [{ start: 0, end: 3 }]);
  assert.deepEqual(findSearchMatches("Ａbc测试", "ABC"), [{ start: 0, end: 3 }]);
  assert.deepEqual(findSearchMatches("ﬁle", "ｆｉｌ"), [{ start: 0, end: 2 }]);
});

test("findSearchMatches treats combining sequences and precomposed forms consistently", () => {
  const decomposed = "cafe\u0301 au lait";
  const precomposed = "café au lait";
  assert.deepEqual(findSearchMatches(decomposed, "café"), [{ start: 0, end: 5 }]);
  assert.deepEqual(findSearchMatches(precomposed, "cafe\u0301"), [{ start: 0, end: 4 }]);
  assert.deepEqual(findSearchMatches(decomposed, "café au"), [{ start: 0, end: 8 }]);
});

test("findSearchMatches maps case-folding length changes (İ -> i + combining dot)", () => {
  const text = "İstanbul";
  assert.equal(text.normalize("NFKC").toLowerCase(), "i\u0307stanbul");
  assert.deepEqual(findSearchMatches(text, "i\u0307stanbul"), [{ start: 0, end: 8 }]);
  assert.deepEqual(findSearchMatches(text, "İ"), [{ start: 0, end: 1 }]);
  assert.deepEqual(findSearchMatches(text, "stanbul"), [{ start: 1, end: 8 }]);
});

test("findSearchMatches collapses whitespace and maps matches across whitespace runs", () => {
  const text = "hello   \n  world";
  assert.deepEqual(findSearchMatches(text, "hello world"), [{ start: 0, end: text.length }]);
  assert.deepEqual(findSearchMatches(text, "  hello   "), [{ start: 0, end: 5 }]);
  assert.deepEqual(findSearchMatches(text, "world"), [{ start: text.length - 5, end: text.length }]);
});

test("findSearchMatches never splits surrogate pairs and handles astral symbols", () => {
  const math = "𝑥 + y = 2";
  const mathMatches = findSearchMatches(math, "x");
  assert.deepEqual(mathMatches, [{ start: 0, end: 2 }]);
  assertNeverSplitsSurrogate(math, mathMatches);

  const emoji = "🚀 launch 🚀";
  const emojiMatches = findSearchMatches(emoji, "🚀");
  assert.deepEqual(emojiMatches, [{ start: 0, end: 2 }, { start: 10, end: 12 }]);
  assertNeverSplitsSurrogate(emoji, emojiMatches);

  const mixed = "a𝑥b𝑥c";
  const mixedMatches = findSearchMatches(mixed, "x");
  assert.deepEqual(mixedMatches, [{ start: 1, end: 3 }, { start: 4, end: 6 }]);
  assertNeverSplitsSurrogate(mixed, mixedMatches);
});

test("findSearchMatches merges overlapping and adjacent ranges", () => {
  assert.deepEqual(findSearchMatches("aaa", "aa"), [{ start: 0, end: 3 }]);
  assert.deepEqual(findSearchMatches("aaa", "a"), [{ start: 0, end: 3 }]);
  assert.deepEqual(findSearchMatches("ababa", "aba"), [{ start: 0, end: 5 }]);
  const text = "ﬁ ﬃ ﬁ";
  const matches = findSearchMatches(text, "f");
  assert.deepEqual(matches, [{ start: 0, end: 1 }, { start: 2, end: 3 }, { start: 4, end: 5 }]);
  assertNeverSplitsSurrogate(text, matches);
});

test("findSearchMatches returns no ranges for empty or unmatched queries", () => {
  assert.deepEqual(findSearchMatches("Alpha", ""), []);
  assert.deepEqual(findSearchMatches("Alpha", "   \n "), []);
  assert.deepEqual(findSearchMatches("", "alpha"), []);
  assert.deepEqual(findSearchMatches("Alpha", "omega"), []);
  assert.deepEqual(findSearchMatches("线性代数", "微积分"), []);
});

test("HighlightText renders marks and skips allocation on blank queries", () => {
  assert.equal(
    renderToStaticMarkup(createElement(HighlightText, { text: "Alpha beta alpha", query: "alpha" })),
    '<mark class="search-match">Alpha</mark> beta <mark class="search-match">alpha</mark>',
  );
  assert.equal(
    renderToStaticMarkup(
      createElement(HighlightText, { text: "aﬁb", query: "fi", className: "hit" }),
    ),
    'a<mark class="hit">ﬁ</mark>b',
  );
  assert.equal(
    renderToStaticMarkup(createElement(HighlightText, { text: "Alpha", query: "   " })),
    "Alpha",
  );
  assert.equal(
    renderToStaticMarkup(createElement(HighlightText, { text: "Alpha", query: "omega" })),
    "Alpha",
  );
});
