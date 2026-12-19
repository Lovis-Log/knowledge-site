import assert from "node:assert/strict";
import { test } from "node:test";
import { annotationLines, type AnnotationFragment } from "../../lib/annotation-line-geometry";
import {
  ANNOTATION_MARKER_SIZE,
  CODE_MARKER_MERGE_DISTANCE,
  layoutCodeMarkers,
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
