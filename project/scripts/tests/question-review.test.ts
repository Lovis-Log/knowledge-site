import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";
import { Markdown } from "../../components/markdown";
import { buildHomeworkToc } from "../../lib/toc";
import { loadBooks } from "../../lib/notes";
import { questionText } from "../../lib/questions";
import { discoverKnowledgeCards } from "../../lib/favorite-cards-dom";

const books = loadBooks();

function versionOf(book: string, chapter: string) {
  const version = books.find(b => b.slug === book)?.chapters.find(c => c.slug === chapter)?.versions.zh;
  assert.ok(version?.questions, chapter);
  return { ...version, questions: version.questions };
}

test("professional examples keep the full prompt in both the chapter and favorites", () => {
  const cases = [
    ["3b1b-essence-of-linear-algebra", "06-determinant", "zh", "同阶实方阵", "有向体积"],
    ["3b1b-essence-of-linear-algebra", "06-determinant", "en", "real square matrices", "signed volume"],
    ["python-math-modeling", "13-difference-equation-models", "zh", "斐波那契数列", "特征方程"],
    ["python-math-modeling", "13-difference-equation-models", "zh", "养殖场分龄养殖", "假设与变量"],
    ["python-math-modeling", "13-difference-equation-models", "zh", "酵母培养物增长", "问题分析"],
  ] as const;
  const win = new Window();
  try {
    for (const [book, slug, lang, stem, solution] of cases) {
      const version = books.find(b => b.slug === book)?.chapters.find(c => c.slug === slug)?.versions[lang];
      assert.ok(version?.questions, slug);
      const q = version.questions.find(item => questionText(version.body, item).prompt.includes(stem));
      assert.ok(q, stem);
      const { prompt, answer } = questionText(version.body, q);
      const required = stem === "斐波那契数列" ? "F_1=F_2=1" : stem === "养殖场分龄养殖" ? "五年内" :
        stem === "酵母培养物增长" ? "661.8" : "\\det(AB)";
      assert.ok(prompt.includes(required), stem);
      assert.ok(!prompt.includes(solution) && answer.includes(solution), stem);
      const root = win.document.createElement("div");
      root.innerHTML = renderToStaticMarkup(createElement(Markdown, {
        markdown: version.body, lang, studyProfile: "pro-stem", questions: version.questions,
      }));
      const card = root.querySelector('[data-question-key="' + q.key + '"]');
      assert.ok(card, stem);
      for (const fold of root.querySelectorAll(".fold-proof")) fold.remove();
      assert.ok(card.isConnected || root.contains(card));
      assert.ok(card.textContent.includes(required), stem);
    }
  } finally { void win.close(); }
});

test("independent calculus questions retain the shared instruction and just their own answer", () => {
  const v = versionOf("campus-mathematical-analysis", "44-chapter-04-exercises");
  const parts = v.questions.filter(q => questionText(v.body, q).prompt.includes("## 第 6 题"));
  assert.equal(parts.length, 2);
  const html = renderToStaticMarkup(createElement(Markdown, {
    markdown: v.body, lang: "zh", studyProfile: "campus-stem", questions: v.questions,
  }));
  for (const part of parts) {
    assert.equal(html.split('data-question-key="' + part.key + '"').length, 2);
  }
  assert.deepEqual(parts.map(q => q.key), ["card-q-2a749178-0176", "card-q-faa5e77b-5003"]);
  assert.match(parts[0].title ?? "", /第 6（1）题/);
  const first = questionText(v.body, parts[0]);
  assert.match(first.prompt, /求下列函数的导数/);
  assert.match(first.prompt, /（1）/);
  assert.doesNotMatch(first.prompt, /补充解答|教材答案|（2）/);
  assert.match(first.answer, /教材答案/);
  assert.doesNotMatch(first.answer, /\*\*（2）\*\*/);
});

test("OJ preserves legacy keys, shows independent figures and pitfalls, and returns full samples without the solution", () => {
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
        assert.doesNotMatch(answer, /误区|理解关键|!\[/);
        assert.match(answer, /#include/);
      }
      for (const fold of root.querySelectorAll(".fold-proof")) fold.remove();
      assert.doesNotMatch(root.textContent, /链式重叠漏合并|#include/);
      assert.match(root.textContent, /误区/);
      assert.ok(root.querySelector("img"));
      if (slug.startsWith("23")) assert.match(root.textContent, /多算了第 11 次/);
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
  assert.doesNotMatch(prompt,/Location:|Evidence:|Answer:/);
  assert.match(answer,/Location:/);
  assert.match(answer,/Answer:/);
});

test("physics homework frames each prompt and keeps diagrams outside answers", () => {
  const v = versionOf("campus-basic-physics", "homework-12");
  const win = new Window();
  try {
    const root = win.document.createElement("div");
    root.innerHTML = renderToStaticMarkup(createElement(Markdown, {
      markdown: v.body, lang: "zh", studyProfile: "campus-stem", questions: v.questions,
    }));
    const prompts = root.querySelectorAll('[data-question-key][data-card-kind="question"]');
    assert.equal(prompts.length, v.questions.length);
    assert.match(prompts[2].textContent, /卡诺循环/);
    assert.ok(prompts[2].querySelector("img"));
    assert.ok(root.querySelector('img[src*="thermo43-three-paths"]'));
    assert.equal(root.querySelector(".fold-proof img, .fold-proof [data-card-kind=pitfall]"), null);
    assert.equal(root.querySelector('[data-card-kind="question"] .fold-proof'), null);
    assert.doesNotMatch(questionText(v.body, v.questions[1]).answer, /理解关键|补充说明|thermo43/);
  } finally { void win.close(); }
});

test("legacy answer-only notes and diagrams survive review filtering", () => {
  for (const book of books) for (const chapter of book.chapters) {
    for (const v of Object.values(chapter.versions)) for (const q of v.questions ?? []) {
      const original = v.body.slice(q.answer, q.end).trim();
      const { prompt, answer } = questionText(v.body, q);
      if (original) assert.ok(answer, chapter.slug + " " + q.key);
      if (original.startsWith("> **补充说明**")) {
        assert.doesNotMatch(prompt, /\*\*输出：\*\*\s*```text/);
      }
    }
  }
});

test("every IELTS reading exercise has five English prompts with answers kept separate", () => {
  const news = books.find(b => b.slug === "english-news-reading")!;
  assert.ok(news.chapters.length >= 10);
  const original = versionOf(news.slug, "10-energy-of-thought");
  assert.deepEqual(original.questions.map(q => q.key), [
    "card-q-24f652db-c4dc", "card-q-ab5e2bd3-9000", "card-q-98661b94-a09d",
    "card-q-cd64e480-b4b6", "card-q-794d961c-dc22",
  ]);
  const html = renderToStaticMarkup(createElement(Markdown, {
    markdown: original.body, lang: "zh", studyProfile: "english-news", questions: original.questions,
  }));
  const win = new Window();
  try {
    win.document.body.innerHTML = html;
    for (const q of original.questions) {
      const item = win.document.querySelector('[data-question-key="' + q.key + '"]');
      assert.ok(item);
      const fold = item.querySelector('.fold-proof[data-open="false"]');
      assert.ok(fold);
      assert.match(fold.textContent, /Location:[\s\S]*Evidence:[\s\S]*Answer:/);
      fold.remove();
      assert.doesNotMatch(item.textContent, /Location:|Answer:/);
      assert.match(item.textContent, /[A-Za-z]/);
    }
  } finally { win.close(); }
  for (const chapter of news.chapters) {
    const reading = versionOf(news.slug, chapter.slug);
    assert.equal(reading.questions.length, 5, chapter.slug);
    for (const q of reading.questions) {
      const { prompt, answer } = questionText(reading.body, q);
      assert.doesNotMatch(prompt, /Location:|Evidence:|Answer:/);
      assert.doesNotMatch(prompt + answer, /\p{Script=Han}/u, chapter.slug);
      assert.match(answer, /^Location: *\[\d+\][\s\S]+Evidence: .+[\s\S]+Answer: .+/);
    }
  }
});

test("proof-colon stems, subquestions, and study-aid prompts keep review boundaries intact", () => {
  const quiz = versionOf("campus-mathematical-analysis", "34-classroom-quiz-01");
  const q3 = quiz.questions.find((q) => q.key === "card-q-8c4b2b25-f2e7");
  assert.ok(q3);
  const q3Text = questionText(quiz.body, q3!);
  assert.match(q3Text.prompt, /第 3 题/);
  assert.match(q3Text.prompt, /原题/);
  assert.doesNotMatch(q3Text.prompt, /误区/);
  assert.match(q3Text.answer, /^\*\*解答\*\*/);
  assert.match(q3Text.answer, /补充解答/);

  const la10 = versionOf("campus-linear-algebra-analytic-geometry", "homework-10");
  const part1 = la10.questions.find((q) => q.key === "card-q-f474e541-1afa");
  const part2 = la10.questions.find((q) => q.key === "card-q-f676f1fa-a0af");
  assert.ok(part1 && part2);
  const part1Text = questionText(la10.body, part1!);
  const part2Text = questionText(la10.body, part2!);
  assert.match(part1Text.prompt, /正定/);
  assert.doesNotMatch(part1Text.prompt, /负定/);
  assert.doesNotMatch(part1Text.answer, /负定/);
  assert.match(part2Text.prompt, /负定/);
  assert.doesNotMatch(part2Text.prompt, /正定/);
  assert.match(part2Text.answer, /负定等价于/);

  const la03 = versionOf("campus-linear-algebra-analytic-geometry", "homework-03");
  for (const key of [
    "card-q-dca9bcb4-f207",
    "card-q-6a4b4da5-1a23",
    "card-q-1faaa21d-526d",
  ]) {
    const q = la03.questions.find((item) => item.key === key);
    assert.ok(q, key);
    const text = questionText(la03.body, q!);
    assert.match(text.prompt, /证明：/);
    assert.match(text.answer, /补充解答/);
    assert.doesNotMatch(text.answer, /^\s*证明：/);
  }

  const hw01 = versionOf("campus-mathematical-analysis", "24-homework-01");
  const hw01q2 = hw01.questions.find((q) => q.key === "card-q-2f40cc26-2671");
  assert.ok(hw01q2);
  const hw01Text = questionText(hw01.body, hw01q2!);
  assert.match(hw01Text.prompt, /证明：/);
  assert.match(hw01Text.answer, /^\*\*解答\*\*/);

  const hw03 = versionOf("campus-mathematical-analysis", "26-homework-03");
  const hw03q5 = hw03.questions.find((q) => q.key === "card-q-2cb5764e-489a");
  assert.ok(hw03q5);
  const hw03Text = questionText(hw03.body, hw03q5!);
  assert.match(hw03Text.prompt, /证明：若/);
  assert.match(hw03Text.answer, /补充解答/);
  assert.doesNotMatch(hw03Text.answer, /^\s*证明：/);

  // A proof answer on a lecture example must stay in the answer.
  const convexity = versionOf("campus-mathematical-analysis", "19-convexity-of-functions");
  const example = convexity.questions.find((q) => q.key === "card-sbdd1fc-ex-1");
  assert.ok(example);
  const exampleText = questionText(convexity.body, example!);
  assert.match(exampleText.answer, /^证明：若/);
});

test("topic-titled discrete questions keep their choices and folds separate", () => {
  const v = versionOf("campus-discrete-mathematics", "10-final-review");
  const win = new Window();
  try {
    const root = win.document.createElement("div");
    root.innerHTML = renderToStaticMarkup(createElement(Markdown, {
      markdown: v.body, lang: "zh", studyProfile: "campus-stem", questions: v.questions,
    }));
    const cards = Array.from(root.querySelectorAll('[data-card-kind="question"][data-question-key]'));
    assert.equal(cards.length, 140);
    assert.equal(root.querySelectorAll(".fold-proof [data-question-key]").length, 0);
    const choices = cards.filter(card => /【(?:单选|多选)题】/.test(card.textContent));
    assert.equal(choices.length, 72);
    for (const name of ["永真式辨析", "命题公式等值辨析"]) {
      const card = choices.find(node => node.textContent.includes(name));
      assert.ok(card, name);
      assert.equal(card.querySelectorAll("li").length, 4);
      assert.equal(card.querySelector(".fold-proof"), null);
    }
  } finally { void win.close(); }
});

test("C++ review outline and calculus finals expose named questions", () => {
  const cpp = versionOf("campus-cpp-programming", "19-final-review-exercise-4");
  const topics = buildHomeworkToc(cpp.body, "zh").filter(item => item.depth === 3);
  assert.equal(topics.length, 37);
  assert.equal(topics[5].text, "题目 6 · 函数重载");
  for (const year of [2023, 2024]) for (const paper of ["a", "b"]) {
    const v = versionOf("campus-mathematical-analysis", 'final-exam-' + paper + '-' + year + '-' + (year + 1));
    assert.equal(v.questions.length, year === 2023 ? 15 : 14);
    const html = renderToStaticMarkup(createElement(Markdown, {
      markdown: v.body, lang: "zh", studyProfile: "campus-stem", questions: v.questions,
    }));
    assert.doesNotMatch(html, /katex-error|homework-topic/);
    assert.equal((html.match(/data-card-kind="question"/g) ?? []).length, v.questions.length);
    const win = new Window();
    try {
      const root = win.document.createElement("div");
      root.innerHTML = html;
      assert.equal(root.querySelectorAll(".fold-proof").length, v.questions.length);
      assert.equal(root.querySelectorAll('.fold-proof img, .fold-proof [data-card-kind="pitfall"], [data-card-kind="question"] img').length, 0);
      assert.ok(root.querySelectorAll('[data-card-kind="pitfall"]').length > 0);
      assert.ok(root.querySelectorAll('img[src*="calculus-finals"]').length > 0);
      for (const fold of root.querySelectorAll(".fold-proof")) fold.remove();
      assert.equal(root.querySelectorAll('[data-card-kind="question"]').length, v.questions.length);
      assert.doesNotMatch(root.textContent, /补充解答|补充证明/);
    } finally { void win.close(); }
    for (const q of v.questions) {
      const parts = questionText(v.body, q);
      assert.match(parts.prompt, /原题/);
      assert.match(parts.answer, /补充(?:解答|证明)/);
    }
  }
});

test("QuestionReview strips nested warm-gold blockquote chrome inside prompt and jade answer blocks", () => {
  const v = versionOf("campus-discrete-mathematics", "10-final-review");
  const target = v.questions.find((q) => questionText(v.body, q).prompt.includes("主析取范式的极小项个数"));
  assert.ok(target, "discrete math final review sample question should exist");
  const { answer } = questionText(v.body, target!);
  assert.match(answer, /^>\s*\*\*补充解答\*\*/);

  const css = readFileSync(new URL("../../components/question-review.module.css", import.meta.url), "utf8");
  assert.match(css, /\.promptProse\s*>\s*:global\(blockquote\)/);
  assert.match(css, /\.answerProse\s*>\s*:global\(blockquote\)/);
  assert.match(css, /background:\s*transparent;/);
  assert.match(css, /border:\s*0;/);
  assert.match(css, /::before[\s\S]*?display:\s*none;/);
});

test("review drops only closed, valid labs and their guides, retaining fenced programs", () => {
  const answer = (body: string) => questionText(body, { key: "test", start: 0, answer: 0, end: body.length }).answer;
  const lab = "~~~interactive\nscene: knapsack-order\n~~~~";
  for (const prefix of ["", "> ", "> > "]) {
    const block = lab.split("\n").map(line => prefix + line).join("\n");
    assert.equal(answer(block + "\n\n*先看右侧。*\n\n推演"), "推演");
  }
  for (const bad of [lab.slice(0, -2), lab.replace("~~~~", "> ~~~~"), lab.replace("scene:", "evil:"),
    "~~~~~text\n" + lab + "\n~~~~~"]) {
    assert.equal(answer(bad + "\n下文"), bad + "\n下文");
  }
  assert.equal(answer(lab + "\n~~~cpp\nint i;\n~~~\n先看条件"), "~~~cpp\nint i;\n~~~\n先看条件");
  const v = versionOf("campus-cpp-programming", "23-oj-final-review-02");
  const q = v.questions.find(q => q.key === "card-s3e5c8b-ex-1")!;
  const text = questionText(v.body, q).answer;
  for (const term of ["#include", "结合样例第一组", "处理完的任务", "dp[8] = 10"]) assert.ok(text.includes(term));
  assert.doesNotMatch(text, /knapsack-order|knapsack-descending|读图说明/);
});

test("OJ 23 C excludes the teaching table while OJ 24 F excludes only the lab", () => {
  for (const [slug,key] of [["23-oj-final-review-02","card-s415c90-ex-1"],["24-oj-final-exam-02","card-s3c5c88-ex-1"]]) {
    const v = versionOf("campus-cpp-programming",slug);
    const q = v.questions.find(q=>q.key === key)!;
    const {prompt,answer} = questionText(v.body,q);
    assert.ok(prompt && answer.includes("#include"));
    assert.doesNotMatch(prompt + answer, /六对候选|scene: merge-windows|读图说明|oj23-c-bitmask-pair/);
  }
});
