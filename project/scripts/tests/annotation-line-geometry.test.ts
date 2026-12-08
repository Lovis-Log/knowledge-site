import assert from "node:assert/strict";
import { test } from "node:test";
import { annotationLines, type AnnotationFragment } from "../../lib/annotation-line-geometry";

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
