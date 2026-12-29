import { test } from "node:test";
import assert from "node:assert/strict";
import { loadBooks } from "../../lib/notes";
import { questionText } from "../../lib/questions";

const books = loadBooks();
function exercises(book: string, chapter: string) {
  const v = books.find(b => b.slug === book)?.chapters.find(c => c.slug === chapter)?.versions.zh;
  assert.ok(v?.questions, chapter);
  return v.questions.map(q => questionText(v.body, q));
}

test("lecture exercise favorites keep their shared conditions and only their own solution", () => {
  const parts = exercises("campus-linear-algebra-analytic-geometry", "exercise-slides");
  assert.equal(parts.length, 26);
  const projections = parts.filter(p => p.prompt.includes("P(2,-2,5)"));
  assert.equal(projections.length, 5);
  assert.match(projections[1].prompt, /的模/);
  assert.doesNotMatch(projections[1].prompt.replace(/<!--.*?-->/g, "") + projections[1].answer, /方向余弦|误区|易错点|理解关键/);
  for (const part of parts) {
    assert.ok(part.answer.trim());
    assert.doesNotMatch(part.prompt, /\*\*(?:解答|补充解答|证明)\*\*/);
  }
});

test("physics answer sheets keep the added item, original numbering and distinct Carnot methods", () => {
  const gas = exercises("campus-basic-physics", "homework-11");
  const heat = exercises("campus-basic-physics", "homework-12");
  assert.equal(gas.length, 15);
  assert.equal(heat.length, 15);
  assert.match(gas[7].prompt, /每个自由度/);
  assert.match(gas[8].prompt, /氦气/);
  assert.match(heat[3].answer, /24000/);
  assert.match(heat[3].answer, /补充解答/);
  for (const part of [...gas, ...heat]) {
    assert.doesNotMatch(part.prompt, /\*\*(?:解答|补充解答)\*\*/);
    assert.doesNotMatch(part.answer, /误区|易错点|理解关键|## 总结/);
  }
});
