import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";
import { Markdown } from "../../components/markdown";
import { loadBooks } from "../../lib/notes";
import { questionText } from "../../lib/questions";
import { discoverKnowledgeCards } from "../../lib/favorite-cards-dom";

const books = loadBooks();

function versionOf(book: string, chapter: string) {
  const version = books.find(b => b.slug === book)?.chapters.find(c => c.slug === chapter)?.versions.zh;
  assert.ok(version?.questions, chapter);
  return { ...version, questions: version.questions };
}

test("independent calculus questions retain the shared instruction and just their own answer", () => {
  const v = versionOf("campus-mathematical-analysis", "44-chapter-04-exercises");
  const parts = v.questions.filter(q => questionText(v.body, q).prompt.includes("## 第 6 题"));
  assert.equal(parts.length, 2);
  assert.notEqual(parts[0].key, parts[1].key);
  assert.match(parts[0].title ?? "", /第 6（1）题/);
  const first = questionText(v.body, parts[0]);
  assert.match(first.prompt, /求下列函数的导数/);
  assert.match(first.prompt, /（1）/);
  assert.doesNotMatch(first.prompt, /补充解答|教材答案|（2）/);
  assert.match(first.answer, /教材答案/);
  assert.doesNotMatch(first.answer, /\*\*（2）\*\*/);
});

test("OJ preserves legacy keys, hides corrections, and returns full samples without the solution", () => {
  const win = new Window();
  try {
    for (const slug of ["23-oj-final-review-02", "24-oj-final-exam-02"]) {
      const v = versionOf("campus-cpp-programming", slug);
      const render = (indexed: boolean) => {
        const root = win.document.createElement("div");
        root.innerHTML = renderToStaticMarkup(createElement(Markdown, {
          markdown: v.body, lang: "zh", studyProfile: "campus-stem",
          questions: indexed ? v.questions : undefined,
        }));
        const cards = discoverKnowledgeCards(root as unknown as HTMLElement);
        return { root, keys: cards.filter(c => c.kind === (indexed ? "question" : "example")).map(c => c.key) };
      };
      const { root, keys } = render(true);
      assert.equal(keys.length, 6);
      assert.deepEqual(keys, v.questions.map(q => q.key));
      if (slug.startsWith("23")) assert.deepEqual(keys, render(false).keys);
      for (const q of v.questions) {
        const {prompt, answer} = questionText(v.body,q);
        assert.match(prompt,/样例输入/);
        assert.match(prompt,/样例输出/);
        assert.doesNotMatch(prompt,/\*\*解答\*\*/);
        assert.match(answer,/\*\*解析\*\*/);
      }
      for (const fold of root.querySelectorAll(".fold-proof")) fold.remove();
      assert.doesNotMatch(root.textContent, /链式重叠漏合并|一维数组把|多算了第 11 次|#include/);
    }
  } finally { void win.close(); }
});

test("question IDs are unique across language views of each chapter and ranges stay in bounds", () => {
  for (const book of books) for (const chapter of book.chapters) {
    const seen = new Set<string>();
    for (const v of Object.values(chapter.versions)) for (const q of v.questions ?? []) {
      assert.ok(!seen.has(q.key), book.slug + "/" + chapter.slug + "/" + q.key);
      seen.add(q.key);
      assert.ok(q.start >= 0 && q.start < q.answer && q.answer <= q.end && q.end <= v.body.length);
      if (q.common) assert.ok(q.common[0] >= 0 && q.common[0] < q.common[1] && q.common[1] <= q.start);
    }
  }
});

test("previously saved example 4.25 and IELTS reading questions remain addressable", () => {
  const cpp = versionOf("campus-cpp-programming","04-functions");
  const example = cpp.questions.find(q => q.key === "card-sbaf3a7-ex-4-25");
  assert.ok(example);
  assert.match(questionText(cpp.body,example).prompt,/例 4.25/);
  const reading = versionOf("english-news-reading","01-us-tech-stocks-ai-spending");
  const {prompt, answer} = questionText(reading.body,reading.questions[0]);
  assert.doesNotMatch(prompt,/定位：|依据：|答案：/);
  assert.match(answer,/定位：/);
  assert.match(answer,/答案：/);
});
