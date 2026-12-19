import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampZoom,
  MAX_ZOOM,
  MIN_ZOOM,
  pinchAround,
  pointInImage,
  zoomAround,
  type ImageView,
} from "../../components/zoom-image";

/** Project a content point through the lightbox image transform. */
function project(view: ImageView, qx: number, qy: number, centerX: number, centerY: number) {
  return {
    x: centerX + view.x + view.scale * (qx - centerX),
    y: centerY + view.y + view.scale * (qy - centerY),
  };
}

/** The content point currently rendered under a viewport point. */
function contentAt(view: ImageView, x: number, y: number, centerX: number, centerY: number) {
  return {
    x: centerX + (x - centerX - view.x) / view.scale,
    y: centerY + (y - centerY - view.y) / view.scale,
  };
}

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);
}

test("wheel zoom keeps the content under the cursor fixed and clamps the range", () => {
  const center = { x: 400, y: 300 };
  const focal = { x: 520, y: 360 };
  const start: ImageView = { scale: 1, x: 0, y: 0 };
  const zoomed = zoomAround(start, 2, focal.x, focal.y, center.x, center.y);
  assert.deepEqual(zoomed, { scale: 2, x: -120, y: -60 });
  const before = contentAt(start, focal.x, focal.y, center.x, center.y);
  const after = project(zoomed, before.x, before.y, center.x, center.y);
  close(after.x, focal.x);
  close(after.y, focal.y);

  const panned: ImageView = { scale: 1.5, x: 30, y: -20 };
  const point = contentAt(panned, focal.x, focal.y, center.x, center.y);
  const next = zoomAround(panned, 1.3, focal.x, focal.y, center.x, center.y);
  const moved = project(next, point.x, point.y, center.x, center.y);
  close(moved.x, focal.x);
  close(moved.y, focal.y);

  assert.equal(clampZoom(100), MAX_ZOOM);
  assert.equal(clampZoom(0.01), MIN_ZOOM);
  const over: ImageView = { scale: 4, x: 10, y: 20 };
  const overPoint = contentAt(over, focal.x, focal.y, center.x, center.y);
  const capped = zoomAround(over, 4, focal.x, focal.y, center.x, center.y);
  assert.equal(capped.scale, MAX_ZOOM);
  const cappedScreen = project(capped, overPoint.x, overPoint.y, center.x, center.y);
  close(cappedScreen.x, focal.x);
  close(cappedScreen.y, focal.y);
});

test("two-finger pinch zooms around the midpoint while panning with both fingers", () => {
  const center = { x: 200, y: 300 };
  const view: ImageView = { scale: 1, x: 0, y: 0 };
  const previous = { x: 260, y: 300, distance: 100 };
  const current = { x: 280, y: 320, distance: 150 };
  const next = pinchAround(view, previous, current, center.x, center.y);
  assert.equal(next.scale, 1.5);
  const anchor = contentAt(view, previous.x, previous.y, center.x, center.y);
  const moved = project(next, anchor.x, anchor.y, center.x, center.y);
  close(moved.x, current.x);
  close(moved.y, current.y);

  // Moving both fingers together pans without changing scale.
  const panned = pinchAround(view, { x: 100, y: 100, distance: 80 }, { x: 130, y: 110, distance: 80 }, center.x, center.y);
  assert.deepEqual(panned, { scale: 1, x: 30, y: 10 });

  const capped = pinchAround(view, previous, { x: 260, y: 300, distance: 1000 }, center.x, center.y);
  assert.equal(capped.scale, MAX_ZOOM);
  assert.ok(Number.isFinite(capped.x) && Number.isFinite(capped.y));

  const collapsed = pinchAround({ scale: 0.7, x: 0, y: 0 }, previous, { x: 260, y: 300, distance: 1 }, center.x, center.y);
  assert.equal(collapsed.scale, MIN_ZOOM);
});

test("backdrop taps only exit when they land outside the rendered image", () => {
  const rect = { left: 100, right: 300, top: 50, bottom: 250 };
  assert.equal(pointInImage(150, 100, rect), true);
  assert.equal(pointInImage(100, 50, rect), true);
  assert.equal(pointInImage(300, 250, rect), true);
  assert.equal(pointInImage(99, 100, rect), false);
  assert.equal(pointInImage(301, 100, rect), false);
  assert.equal(pointInImage(150, 49, rect), false);
  assert.equal(pointInImage(150, 251, rect), false);
});