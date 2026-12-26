import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { parseScene, readPrereqs, studyBlockProfile, supportsStudyBlocks, validatePrereqs } from "../../lib/study-blocks";

test("prerequisites reject broken links and cycles", () => {
  assert.throws(() => validatePrereqs(new Map([["a", ["b"]]])), /Invalid prerequisite/);
  assert.throws(() => validatePrereqs(new Map([["a", ["b"]], ["b", ["a"]]])), /Circular/);
});

test("study blocks classify all enabled sections and exclude engineering drawing and originals", () => {
  assert.equal(supportsStudyBlocks("campus-mathematical-analysis"), true);
  assert.equal(studyBlockProfile("campus-mathematical-analysis"), "campus-stem");
  assert.equal(studyBlockProfile("mit-linear-algebra"), "pro-stem");
  assert.equal(studyBlockProfile("agent-engineering"), "ai-engineering");
  assert.equal(studyBlockProfile("english-news-reading"), "english-news");
  assert.equal(studyBlockProfile("personal-selection"), "curated-notes");
  assert.equal(studyBlockProfile("personal-selection", { isOriginal: true }), null);
  assert.equal(supportsStudyBlocks("campus-engineering-drawing"), false);
  assert.equal(supportsStudyBlocks("campus-other"), false);
});

test("scene declaration permits only local figures, never code or external URLs", () => {
  assert.deepEqual(parseScene("scene: linear-transform\r\nfallback: /images/grid.svg\n"),
    { scene: "linear-transform", fallback: "/images/grid.svg" });
  for (const line of ["scene: other", "script: alert(1)", "fallback: //outside/image.png",
    "fallback: /images/../private.svg", "fallback: /images/test.html"]) {
    assert.equal(parseScene("scene: demo\n" + line), undefined);
  }
});

test("chapter prerequisites use labeled, distinct internal routes", () => {
  const link = { target: "campus-mathematical-analysis/04-sequences-and-limits", label: "数列与数列极限" };
  assert.deepEqual(readPrereqs([link], "test"), [link]);
  for (const bad of [[link, link], [{ ...link, label: "" }], [null], "url", [{ ...link, target: "../bad" }]])
    assert.throws(() => readPrereqs(bad, "test"));
});

import { getAllBooks } from "../../content/index";
import { listInteractiveScenes } from "../../components/interactive/registry";
import * as model from "../../components/interactive/scenes/scene-math";

test("real lesson fences resolve to a scene permitted for that course", () => {
  const scenes = listInteractiveScenes();
  const used = new Set<string>();
  for (const book of getAllBooks()) for (const chapter of book.chapters) {
    for (const version of Object.values(chapter.versions)) {
      for (const [, body] of version.body.matchAll(/^```interactive\s*\n([\s\S]*?)^```/gm)) {
        const spec = parseScene(body);
        assert.ok(spec, chapter.slug);
        if (spec.fallback) assert.ok(existsSync("public" + spec.fallback), spec.fallback);
        const def = scenes.find(item => item.id === spec.scene);
        assert.ok(def, `Unknown scene: ${spec.scene}`);
        const allowed = def.courses ?? [def.course];
        assert.ok(allowed.includes(book.slug), `${spec.scene} not permitted in ${book.slug}`);
        used.add(book.slug);
      }
    }
  }
  assert.ok(used.size >= 5);
});

test("course models reproduce reference values and boundary cases", () => {
  for (const eps of [0.01, 0.05, 0.1, 0.2]) {
    const threshold = model.ex1ThresholdN(eps);
    for (let n = threshold + 1; n <= threshold + 100; n++)
      assert.ok(Math.abs(model.ex1Sequence(n) - 1 / 3) < eps);
  }
  assert.equal(model.evalMaclaurinPoly("exp", 2, 1), 2.5);
  assert.equal(model.det2({ a: 1, b: 2, c: 2, d: 4 }), 0);
  assert.equal(model.evalShm(2, 3, 0, 0).a, -18);
  for (const t of [0, 0.125, 0.25, 0.5]) {
    assert.ok(Math.abs(model.evalStandingWave(1, 0.25, t).y) < 1e-12);
    assert.ok(Math.abs(model.evalStandingWave(1, t, 0.25).y) < 1e-12);
  }
  assert.equal(model.computeDijkstraSteps().at(-1)?.dist.v, 5);
  assert.equal(model.buildFactorialTrace(4).at(-1)?.frames[0].returnVal, 24);
  assert.equal(model.getLinkedListInsertState("wrong", 2).hasSelfLoop, true);
  assert.deepEqual(model.getLinkedListInsertState("correct", 2).orphaned, []);
});
