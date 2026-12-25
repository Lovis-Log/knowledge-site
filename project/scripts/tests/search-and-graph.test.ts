import assert from "node:assert/strict";
import test from "node:test";
import { createSearchIndex, matchBookByQuery, matchesSubsequence, normalizeSearchText } from "../../lib/search";
import {
  buildGraphLayout,
  chunkBooksFirstFourThenFive,
  getBookDiscipline,
} from "../../lib/knowledge-graph";
import { loadBooks, readTaxonomy } from "../../lib/notes";

test("normalizeSearchText fixes common math & AI typos and abbreviations without double expansion", () => {
  assert.equal(normalizeSearchText("傅立叶级数"), "傅里叶级数");
  assert.equal(normalizeSearchText("拉氏变换"), "拉普拉斯变换");
  assert.equal(normalizeSearchText("苛西收敛准则"), "柯西收敛准则");
  assert.equal(normalizeSearchText("约当标准型"), "若尔当标准型");
  assert.equal(normalizeSearchText("线代"), "线性代数");
  assert.equal(normalizeSearchText("离散"), "离散数学");
  assert.equal(normalizeSearchText("离散数学"), "离散数学");
  assert.equal(normalizeSearchText("大模型"), "llm");
  assert.equal(normalizeSearchText("智能体"), "agent");
  assert.equal(normalizeSearchText("C++"), "cpp");
});

test("createSearchIndex supports normalized queries and subsequence fallback without polluting exact matches", () => {
  const index = createSearchIndex([
    {
      book: "3b1b-differential-equations",
      bookTitle: "3B1B Differential Equations",
      chapter: "04-fourier",
      category: "mathematics",
      titles: ["傅里叶级数与热方程", "Fourier Series"],
      summaries: ["用傅里叶级数拆解周期函数"],
      tags: ["傅里叶"],
    },
    {
      book: "campus-mathematical-analysis",
      bookTitle: "工科数学分析",
      chapter: "05-completeness",
      category: "campus-courses",
      titles: ["实数的完备性与柯西准则", "Completeness"],
      summaries: ["单调有界与柯西收敛"],
      tags: ["极限"],
    },
    {
      book: "llm-principles",
      bookTitle: "大模型原理与使用",
      chapter: "02-attention",
      category: "ai-era",
      titles: ["Transformer 与注意力机制", "Attention"],
      summaries: ["LLM 核心结构"],
      tags: ["llm"],
    },
  ]);

  assert.equal(index("傅立叶")[0]?.chapter, "04-fourier");
  assert.equal(index("苛西")[0]?.chapter, "05-completeness");
  assert.equal(index("大模型")[0]?.chapter, "02-attention");

  // Subsequence fallback when exact substring yields 0 hits
  assert.equal(matchesSubsequence("实数的完备性与柯西准则", "完备柯西"), true);
  const subHits = index("完备柯西");
  assert.equal(subHits.length, 1);
  assert.equal(subHits[0]?.chapter, "05-completeness");

  // Exact match stays clean and does not append weak subsequence noise
  const exactHits = index("柯西");
  assert.equal(exactHits.length, 1);
  assert.equal(exactHits[0]?.chapter, "05-completeness");
});

test("matchBookByQuery matches real books using term normalization", () => {
  const books = loadBooks();
  const la = books.find((b) => b.slug === "campus-linear-algebra-analytic-geometry");
  assert.ok(la, "Expected campus linear algebra book in vault");
  assert.equal(matchBookByQuery(la, "线代"), true);
  assert.equal(matchBookByQuery(la, "解几"), true);
  assert.equal(matchBookByQuery(la, "不存在的量子恐龙词"), false);
});

test("all 26 real books are classified cleanly and graph layouts have zero overlap across all 4 modes", () => {
  const books = loadBooks();
  const { relations, graphNodes } = readTaxonomy();
  assert.equal(books.length, 26, "Expected 26 books in Knowledge Site");

  const counts = { math: 0, cs: 0, ai: 0, other: 0 };
  for (const book of books) {
    counts[getBookDiscipline(book, graphNodes)]++;
  }
  assert.deepEqual(counts, { math: 10, cs: 5, ai: 6, other: 5 });

  const expectations = [
    { domain: "all" as const, expectedNodes: 26, allowEdges: true },
    { domain: "math" as const, expectedNodes: 10, allowEdges: true },
    { domain: "csai" as const, expectedNodes: 11, allowEdges: true },
    { domain: "other" as const, expectedNodes: 5, allowEdges: false },
  ];

  for (const { domain, expectedNodes, allowEdges } of expectations) {
    const { spec, nodes, edges } = buildGraphLayout(books, relations, graphNodes, domain);
    assert.equal(nodes.length, expectedNodes, `Expected ${expectedNodes} nodes in ${domain} mode`);

    if (!allowEdges) {
      assert.equal(edges.length, 0, "Other mode must have 0 edges");
    } else {
      assert.ok(edges.length > 0, `${domain} mode should have edges`);
      const otherIds = new Set(nodes.filter((n) => n.domain === "other").map((n) => n.id));
      for (const edge of edges) {
        assert.equal(otherIds.has(edge.from), false, `Other book ${edge.from} must not have outgoing edges`);
        assert.equal(otherIds.has(edge.to), false, `Other book ${edge.to} must not have incoming edges`);
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      assert.ok(a.px >= 70 && a.px <= spec.width - 70, `Node ${a.id} px=${a.px} out of bounds in ${domain}`);
      assert.ok(a.py >= 50 && a.py <= spec.height - 60, `Node ${a.id} py=${a.py} out of bounds in ${domain}`);
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = Math.hypot(a.px - b.px, a.py - b.py);
        assert.ok(
          dist >= 115,
          `Nodes ${a.id} and ${b.id} too close (${dist.toFixed(1)}px < 115px) in ${domain}`,
        );
      }
    }
  }
});

test("chunkBooksFirstFourThenFive puts 4 on row 1 and 5 on subsequent rows", () => {
  assert.deepEqual(chunkBooksFirstFourThenFive([]), []);
  assert.deepEqual(chunkBooksFirstFourThenFive([1, 2, 3]).map((r) => r.length), [3]);
  assert.deepEqual(chunkBooksFirstFourThenFive([1, 2, 3, 4]).map((r) => r.length), [4]);
  assert.deepEqual(chunkBooksFirstFourThenFive([1, 2, 3, 4, 5, 6]).map((r) => r.length), [4, 2]);
  assert.deepEqual(
    chunkBooksFirstFourThenFive(Array.from({ length: 12 }, (_, i) => i)).map((r) => r.length),
    [4, 5, 3],
  );
  assert.deepEqual(
    chunkBooksFirstFourThenFive(Array.from({ length: 14 }, (_, i) => i)).map((r) => r.length),
    [4, 5, 5],
  );
});
