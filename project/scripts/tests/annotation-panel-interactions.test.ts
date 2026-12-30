import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";

const cssHooks = registerHooks({
  load(url, context, next) {
    if (/\.module\.css(?:\?|$)/.test(url)) {
      return { format: "module", shortCircuit: true, source: "export default new Proxy({}, { get: (_, key) => key });" };
    }
    return next(url, context);
  },
});

const { default: AnnotationEditor, computeFormatBarPosition } = await import("../../components/annotation-editor");
const { computeListAlignment, computeResizedFrame, ReadingAnnotationPanel } = await import("../../components/reading-annotation-panel");
cssHooks.deregister();

function setupDom(t: import("node:test").TestContext, reducedMotion = false) {
  const win = new Window({ url: "http://localhost/" });
  Object.defineProperty(win.document, "compatMode", { configurable: true, value: "CSS1Compat" });
  Object.defineProperty(win, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query.includes("prefers-reduced-motion: reduce") ? reducedMotion : false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    }),
  });
  const globals: Record<string, unknown> = {
    window: win,
    document: win.document,
    Element: win.Element,
    HTMLElement: win.HTMLElement,
    Node: win.Node,
    Text: win.Text,
    Range: win.Range,
    DOMRect: win.DOMRect,
    CSS: { highlights: new Map() },
    MutationObserver: win.MutationObserver,
    ResizeObserver: win.ResizeObserver,
    IntersectionObserver: win.IntersectionObserver,
    getComputedStyle: win.getComputedStyle.bind(win),
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  t.after(() => void win.close());
  return win;
}

const noop = () => {};

test("computeFormatBarPosition places desktop toolbar right above single-line selection without editor offset drift", () => {
  const panel = { left: 600, right: 1030, top: 86, bottom: 626, clientLeft: 1, clientTop: 1, clientWidth: 428, clientHeight: 538 };
  const clip = { left: 662, right: 1014, top: 278, bottom: 560 };
  // Selecting "Wallis乘积" on line 1 inside .editor (191px below panel top).
  const placed = computeFormatBarPosition({
    first: { left: 684, right: 684, top: 290, bottom: 314 },
    last: { left: 774, right: 774, top: 290, bottom: 314 },
    headAtStart: false,
    panel,
    clip,
    footerTop: 570,
    barWidth: 120,
    barHeight: 44,
    mobile: false,
  });

  assert.ok(placed);
  // Viewport top = panel.top + clientTop + placed.top = 87 + 153 = 240, so toolbar bottom is 284 (6px above 290).
  assert.equal(placed.top, 290 - 87 - 44 - 6);
  // Centered over [684, 774] => midpoint 729 => relative to panelLeft 601 is 128 => left = 128 - 60 = 68.
  assert.equal(placed.left, 68);
});

test("computeFormatBarPosition keeps mixed-height same-line selections centered above the tallest glyph and clamps edges", () => {
  const panel = { left: 100, right: 530, top: 60, bottom: 600, clientLeft: 1, clientTop: 1, clientWidth: 428, clientHeight: 538 };
  const clip = { left: 162, right: 514, top: 210, bottom: 530 };

  // Mixed normal text (top 240..262) + enlarged/formula glyph (top 228..264) on the same visual line.
  const mixed = computeFormatBarPosition({
    first: { left: 450, right: 450, top: 240, bottom: 262 },
    last: { left: 505, right: 505, top: 228, bottom: 264 },
    headAtStart: false,
    panel,
    clip,
    footerTop: 544,
    barWidth: 120,
    barHeight: 44,
    mobile: false,
  });
  assert.ok(mixed);
  assert.equal(mixed.top, 228 - 61 - 44 - 6, "sits above the taller glyph on the same line");
  assert.equal(mixed.left, 428 - 120 - 8, "clamps cleanly inside the right panel edge");

  // Near top of panel flips below selection without overlapping the footer.
  const flipped = computeFormatBarPosition({
    first: { left: 170, right: 170, top: 82, bottom: 104 },
    last: { left: 220, right: 220, top: 82, bottom: 104 },
    headAtStart: false,
    panel,
    clip: { left: 162, right: 514, top: 70, bottom: 530 },
    footerTop: 544,
    barWidth: 120,
    barHeight: 44,
    mobile: false,
  });
  assert.ok(flipped);
  assert.equal(flipped.top, 104 - 61 + 6);

  // Respects panel header minTop by flipping below selection instead of covering the header.
  const underHeader = computeFormatBarPosition({
    first: { left: 170, right: 170, top: 140, bottom: 162 },
    last: { left: 220, right: 220, top: 140, bottom: 162 },
    headAtStart: false,
    panel,
    clip: { left: 162, right: 514, top: 130, bottom: 530 },
    footerTop: 544,
    minTop: 56,
    barWidth: 120,
    barHeight: 44,
    mobile: false,
  });
  assert.ok(underHeader);
  assert.equal(underHeader.top, 162 - 61 + 6);

  // Scrolled outside editor clip hides toolbar.
  const hidden = computeFormatBarPosition({
    first: { left: 180, right: 180, top: 150, bottom: 174 },
    last: { left: 240, right: 240, top: 150, bottom: 174 },
    headAtStart: false,
    panel,
    clip,
    footerTop: 544,
    barWidth: 120,
    barHeight: 44,
    mobile: false,
  });
  assert.equal(hidden, null);
});

test("computeFormatBarPosition places mobile toolbar below selection handles and above the save footer", () => {
  const panel = { left: 0, right: 390, top: 220, bottom: 720, clientLeft: 1, clientTop: 1, clientWidth: 388, clientHeight: 498 };
  const clip = { left: 14, right: 376, top: 340, bottom: 640 };

  const normal = computeFormatBarPosition({
    first: { left: 60, right: 60, top: 360, bottom: 384 },
    last: { left: 180, right: 180, top: 360, bottom: 384 },
    headAtStart: false,
    panel,
    clip,
    footerTop: 660,
    barWidth: 138,
    barHeight: 50,
    mobile: true,
  });
  assert.ok(normal);
  assert.equal(normal.top, 384 - 221 + 28);

  const nearFooter = computeFormatBarPosition({
    first: { left: 60, right: 60, top: 610, bottom: 634 },
    last: { left: 180, right: 180, top: 610, bottom: 634 },
    headAtStart: false,
    panel,
    clip,
    footerTop: 660,
    barWidth: 138,
    barHeight: 50,
    mobile: true,
  });
  assert.ok(nearFooter);
  // Clamped above footerTop (660 - 221 - 50 - 6 = 383).
  assert.equal(nearFooter.top, 383);
});

test("computeListAlignment computes exact bottom spacer without padding overshoot and avoids upward snap clamp", () => {
  // 6 items x 60px = 360px; body clientHeight = 460, paddingTop = 16, paddingBottom = 18.
  // Opening item 6 (at y = 16 + 300 = 316, details = 150px):
  const lastOpen = computeListAlignment({
    scrollTop: 0,
    bodyTop: 100,
    bodyClientHeight: 460,
    paddingBottom: 18,
    activeTop: 100 + 316,
    listBottom: 100 + 16 + 360 + 150,
    currentSpacer: 0,
    instant: false,
  });
  assert.equal(lastOpen.targetTop, 308);
  // Exact spacer: 308 + 460 - (16 + 360 + 150 + 18) = 224 (no 26px excess).
  assert.equal(lastOpen.neededSpacer, 224);
  assert.equal(lastOpen.spacer, 224);

  // Opening first item when already at top (targetTop === 0) needs zero spacer.
  const firstAtTop = computeListAlignment({
    scrollTop: 0,
    bodyTop: 100,
    bodyClientHeight: 460,
    paddingBottom: 18,
    activeTop: 100 + 8,
    listBottom: 100 + 8 + 120,
    currentSpacer: 0,
    instant: false,
  });
  assert.equal(firstAtTop.targetTop, 0);
  assert.equal(firstAtTop.spacer, 0);

  // Switching smoothly up from item 10 (scrollTop 548, currentSpacer 254) to item 9 (targetTop 488)
  // keeps enough spacer for scrollTop=548 so the browser doesn't snap-clamp before smooth scrolling.
  const switchUp = computeListAlignment({
    scrollTop: 548,
    bodyTop: 100,
    bodyClientHeight: 460,
    paddingBottom: 18,
    activeTop: 100 + 556 - 60 - 548, // item 9 is 60px above item 10
    listBottom: 100 + 16 + 600 + 120 - 548,
    currentSpacer: 254,
    instant: false,
  });
  assert.equal(switchUp.targetTop, 488);
  assert.equal(switchUp.neededSpacer, 194);
  assert.equal(switchUp.spacer, 254);
});

test("ReadingAnnotationPanel collapses last item spacer smoothly and respects reduced motion", async (t) => {
  const win = setupDom(t, false);
  const doc = win.document as unknown as Document;
  const host = doc.createElement("div");
  doc.body.appendChild(host);
  const root = createRoot(host);

  const items = [
    { id: "first", excerpt: "一", markdown: "甲", view: "zh" as const, createdAt: 1, located: true },
    { id: "last", excerpt: "末条批注", markdown: "乙", view: "zh" as const, createdAt: 2, located: true },
  ];
  const baseProps = {
    mode: "list" as const,
    items,
    reveal: 1,
    autosave: true,
    saving: false,
    onSetOpenIds: noop,
    onSelect: noop,
    onEdit: noop,
    onDelete: noop,
    onGoTo: noop,
    onChange: noop,
    onTitleChange: noop,
    onSave: noop,
    onCancel: noop,
    onClose: noop,
    onAutosave: noop,
  };

  try {
    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, { ...baseProps, openIds: ["last"], activeId: "last" }));
    });
    const body = doc.querySelector<HTMLElement>("[data-reading-annotation-body]")!;
    const spacer = body.lastElementChild as HTMLElement;
    const list = body.querySelector("ul")!;
    const lastButton = body.querySelectorAll("ul > li > button")[1] as HTMLElement;
    assert.ok(body && spacer && list && lastButton);

    const scrollCalls: Array<{ top: number; behavior: string }> = [];
    Object.defineProperty(body, "clientHeight", { configurable: true, value: 460 });
    Object.defineProperty(body, "scrollTop", { configurable: true, writable: true, value: 0 });
    Object.defineProperty(body, "scrollTo", {
      configurable: true,
      value: (opts: { top: number; behavior: string }) => {
        scrollCalls.push(opts);
        body.scrollTop = opts.top;
      },
    });
    Object.defineProperty(body, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: 100, bottom: 560, left: 0, right: 420, width: 420, height: 460 }),
    });
    Object.defineProperty(lastButton, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: 100 + 316 - body.scrollTop, bottom: 100 + 376 - body.scrollTop, left: 0, right: 400, width: 400, height: 60 }),
    });
    Object.defineProperty(list, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: 116 - body.scrollTop, bottom: 100 + 526 - body.scrollTop, left: 0, right: 400, width: 400, height: 410 }),
    });

    // Re-trigger alignment with mocked layout metrics.
    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, { ...baseProps, reveal: 2, openIds: ["last"], activeId: "last" }));
    });
    const openHeight = parseFloat(spacer.style.height);
    assert.ok(openHeight > 200, `expected bottom spacer for last item, got ${spacer.style.height}`);
    assert.equal(spacer.style.transition, "none");
    assert.equal(body.scrollTop, 308);

    // Collapse the last item: scrollTop stays anchored for frame 0 and spacer animates to 0px.
    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, { ...baseProps, reveal: 2, openIds: [], activeId: undefined }));
    });
    assert.equal(spacer.style.height, "0px");
    assert.match(spacer.style.transition, /height var\(--dur-base\) var\(--fold-ease\)/);
    assert.deepEqual(scrollCalls.at(-1), { top: 308, behavior: "instant" });
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});

test("ReadingAnnotationPanel collapses last item spacer immediately when prefers-reduced-motion is enabled", async (t) => {
  const win = setupDom(t, true);
  const doc = win.document as unknown as Document;
  const host = doc.createElement("div");
  doc.body.appendChild(host);
  const root = createRoot(host);

  const items = [
    { id: "first", excerpt: "一", markdown: "甲", view: "zh" as const, createdAt: 1, located: true },
    { id: "last", excerpt: "末条批注", markdown: "乙", view: "zh" as const, createdAt: 2, located: true },
  ];
  const baseProps = {
    mode: "list" as const,
    items,
    reveal: 1,
    autosave: true,
    saving: false,
    onSetOpenIds: noop,
    onSelect: noop,
    onEdit: noop,
    onDelete: noop,
    onGoTo: noop,
    onChange: noop,
    onTitleChange: noop,
    onSave: noop,
    onCancel: noop,
    onClose: noop,
    onAutosave: noop,
  };

  try {
    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, { ...baseProps, openIds: ["last"], activeId: "last" }));
    });
    const body = doc.querySelector<HTMLElement>("[data-reading-annotation-body]")!;
    const spacer = body.lastElementChild as HTMLElement;
    const list = body.querySelector("ul")!;
    const lastButton = body.querySelectorAll("ul > li > button")[1] as HTMLElement;

    Object.defineProperty(body, "clientHeight", { configurable: true, value: 460 });
    Object.defineProperty(body, "scrollTop", { configurable: true, writable: true, value: 0 });
    Object.defineProperty(body, "scrollTo", {
      configurable: true,
      value: (opts: { top: number }) => { body.scrollTop = opts.top; },
    });
    Object.defineProperty(body, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: 100, bottom: 560, left: 0, right: 420, width: 420, height: 460 }),
    });
    Object.defineProperty(lastButton, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: 100 + 316 - body.scrollTop, bottom: 100 + 376 - body.scrollTop, left: 0, right: 400, width: 400, height: 60 }),
    });
    Object.defineProperty(list, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ top: 116 - body.scrollTop, bottom: 100 + 526 - body.scrollTop, left: 0, right: 400, width: 400, height: 410 }),
    });

    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, { ...baseProps, reveal: 2, openIds: ["last"], activeId: "last" }));
    });
    assert.ok(parseFloat(spacer.style.height) > 200);

    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, { ...baseProps, reveal: 2, openIds: [], activeId: undefined }));
    });
    assert.equal(spacer.style.height, "0px");
    assert.equal(spacer.style.transition, "none");
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});

test("AnnotationEditor portals formatBar directly into panel so nested positioned .editor does not shift it", async (t) => {
  const win = setupDom(t, false);
  const doc = win.document as unknown as Document;
  const panel = doc.createElement("div");
  panel.setAttribute("data-reading-annotation-panel", "");
  Object.defineProperty(panel, "clientLeft", { configurable: true, value: 1 });
  Object.defineProperty(panel, "clientTop", { configurable: true, value: 1 });
  Object.defineProperty(panel, "clientWidth", { configurable: true, value: 428 });
  Object.defineProperty(panel, "clientHeight", { configurable: true, value: 538 });
  Object.defineProperty(panel, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 600, right: 1030, top: 86, bottom: 626, width: 430, height: 540 }),
  });

  const body = doc.createElement("div");
  body.setAttribute("data-reading-annotation-body", "");
  Object.defineProperty(body, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 601, right: 1029, top: 140, bottom: 568, width: 428, height: 428 }),
  });
  const editorWrap = doc.createElement("div");
  editorWrap.style.position = "relative";
  const mountHost = doc.createElement("div");
  editorWrap.appendChild(mountHost);
  body.appendChild(editorWrap);
  const footer = doc.createElement("footer");
  Object.defineProperty(footer, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 601, right: 1029, top: 570, bottom: 625, width: 428, height: 55 }),
  });
  panel.append(body, footer);
  doc.body.appendChild(panel);

  // Stub Range.getClientRects / getBoundingClientRect so CodeMirror coordsAtPos returns real coordinates for "Wallis乘积".
  const proto = win.Range.prototype as unknown as {
    getClientRects: () => DOMRect[];
    getBoundingClientRect: () => DOMRect;
  };
  const origRects = proto.getClientRects;
  const origBound = proto.getBoundingClientRect;
  proto.getClientRects = function (this: Range) {
    const startOffset = this.startOffset;
    const x = 684 + startOffset * 10;
    const rect = { left: x, right: x + 10, top: 290, bottom: 314, width: 10, height: 24, x, y: 290, toJSON() { return this; } } as DOMRect;
    return [rect];
  };
  proto.getBoundingClientRect = function (this: Range) {
    return this.getClientRects()[0];
  };
  t.after(() => {
    proto.getClientRects = origRects;
    proto.getBoundingClientRect = origBound;
  });

  const root = createRoot(mountHost);
  try {
    await act(async () => {
      root.render(createElement(AnnotationEditor, {
        value: "Wallis乘积",
        label: "lbl",
        counter: "cnt",
        invalid: false,
        autoFocus: true,
        onFocus: noop,
        onChange: noop,
        onSave: noop,
      }));
    });
    const textarea = mountHost.querySelector(".textarea") as HTMLElement;
    assert.ok(textarea);
    Object.defineProperty(textarea, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ left: 662, right: 1014, top: 278, bottom: 560, width: 352, height: 282 }),
    });
    const content = mountHost.querySelector<HTMLElement>(".cm-content")!;
    content.focus();

    // Select "Wallis乘积" via DOM selection inside CodeMirror.
    const textNode = content.firstChild?.firstChild as Text | null;
    assert.ok(textNode && textNode.nodeType === 3);
    const sel = doc.getSelection()!;
    const range = doc.createRange();
    range.setStart(textNode, 0);
    range.setEnd(textNode, textNode.data.length);
    sel.removeAllRanges();
    sel.addRange(range);
    doc.dispatchEvent(new win.Event("selectionchange") as unknown as Event);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 120));
    });

    const toolbar = panel.querySelector<HTMLElement>('[role="toolbar"]');
    assert.ok(toolbar, "format toolbar renders when text is selected");
    assert.equal(toolbar.parentElement, panel, "format toolbar is portaled directly to panel, not inside .editor");
    assert.equal(editorWrap.contains(toolbar), false);
    const topPx = parseFloat(toolbar.style.top);
    // Viewport top = panelTop (87) + topPx should sit above selection top (290), NOT ~160px below it.
    assert.ok(87 + topPx < 290, `expected toolbar above selection (290), got viewport y=${87 + topPx}`);

    // Keyboard navigation inside the portaled toolbar stays intact.
    const buttons = Array.from(toolbar.querySelectorAll<HTMLButtonElement>("button"));
    assert.equal(buttons.length, 3);
    buttons[0].focus();
    await act(async () => {
      buttons[0].dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }) as unknown as Event);
    });
    assert.equal(doc.activeElement, buttons[1]);
    await act(async () => {
      buttons[1].dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true }) as unknown as Event);
    });
    assert.equal(doc.activeElement, content);
  } finally {
    await act(async () => root.unmount());
    panel.remove();
  }
});

test("formatBar CSS portals cleanly above editor rail without translateX transform, and panel uses tailSpacer instead of ::after transition", async () => {
  const css = await readFile(new URL("../../components/reading-annotation-panel.module.css", import.meta.url), "utf8");
  const formatBarBlock = /^\.formatBar\s*\{([^}]+)\}/m.exec(css)?.[1] ?? "";
  assert.match(formatBarBlock, /position:\s*absolute;/);
  assert.match(formatBarBlock, /z-index:\s*15;/);
  assert.doesNotMatch(formatBarBlock, /transform:\s*translateX/);
  assert.doesNotMatch(css, /\.body(?::not\(\[data-aligned\]\))?::after/);
  assert.match(css, /\.tailSpacer\s*\{[^}]*flex:\s*none;[^}]*height:\s*0;/);
});

test("computeResizedFrame resizes accurately from all 8 edges and corners with min-size and viewport clamping", () => {
  const base = {
    startLeft: 400,
    startTop: 120,
    startWidth: 500,
    startHeight: 600,
    minWidth: 430,
    maxWidth: 1256,
    minHeight: 540,
    maxHeight: 816,
    viewportWidth: 1280,
    viewportHeight: 840,
  };

  assert.deepEqual(computeResizedFrame({ ...base, dir: "e", dx: 80, dy: 0 }), { left: 400, top: 120, width: 580, height: 600 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "s", dx: 0, dy: 70 }), { left: 400, top: 120, width: 500, height: 670 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "w", dx: -60, dy: 0 }), { left: 340, top: 120, width: 560, height: 600 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "n", dx: 0, dy: -40 }), { left: 400, top: 80, width: 500, height: 640 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "nw", dx: -50, dy: -30 }), { left: 350, top: 90, width: 550, height: 630 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "ne", dx: 50, dy: -30 }), { left: 400, top: 90, width: 550, height: 630 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "sw", dx: -50, dy: 40 }), { left: 350, top: 120, width: 550, height: 640 });
  assert.deepEqual(computeResizedFrame({ ...base, dir: "se", dx: 50, dy: 40 }), { left: 400, top: 120, width: 550, height: 640 });

  // Clamps at minimum dimensions (430 x 540) without sliding the opposite edge.
  const minW = computeResizedFrame({ ...base, dir: "w", dx: 200, dy: 0 });
  assert.equal(minW.width, 430);
  assert.equal(minW.left + minW.width, base.startLeft + base.startWidth);
  const minN = computeResizedFrame({ ...base, dir: "n", dx: 0, dy: 200 });
  assert.equal(minN.height, 540);
  assert.equal(minN.top + minN.height, base.startTop + base.startHeight);

  // Clamps to viewport inset (12px) on left/top and right/bottom.
  const clampedNW = computeResizedFrame({ ...base, dir: "nw", dx: -900, dy: -900 });
  assert.equal(clampedNW.left, 12);
  assert.equal(clampedNW.top, 12);
  const clampedSE = computeResizedFrame({ ...base, dir: "se", dx: 900, dy: 900 });
  assert.equal(clampedSE.left + clampedSE.width, base.viewportWidth - 12);
  assert.equal(clampedSE.top + clampedSE.height, base.viewportHeight - 12);
});

test("ReadingAnnotationPanel exposes 8 edge/corner resize handles with authorized custom double-arrow SVG cursors", async (t) => {
  const win = setupDom(t, false);
  const doc = win.document as unknown as Document;
  const host = doc.createElement("div");
  doc.body.appendChild(host);
  const root = createRoot(host);

  try {
    await act(async () => {
      root.render(createElement(ReadingAnnotationPanel, {
        mode: "list",
        items: [],
        openIds: [],
        reveal: 1,
        autosave: true,
        saving: false,
        onSetOpenIds: noop,
        onSelect: noop,
        onEdit: noop,
        onDelete: noop,
        onGoTo: noop,
        onChange: noop,
        onTitleChange: noop,
        onSave: noop,
        onCancel: noop,
        onClose: noop,
        onAutosave: noop,
      }));
    });
    const handles = Array.from(doc.querySelectorAll<HTMLElement>("[data-annotation-resize]"));
    assert.equal(handles.length, 8, "all 4 edges and 4 corners should be directly resizable");
    assert.deepEqual(
      handles.map((el) => `${el.dataset.resizeDir}:${el.dataset.annotationResize}`),
      ["n:ns", "s:ns", "w:ew", "e:ew", "nw:nwse", "ne:nesw", "sw:nesw", "se:nwse"],
    );
    const separator = doc.querySelector<HTMLElement>('[data-resize-dir="sw"][role="separator"]');
    assert.ok(separator, "keyboard separator accessibility remains available");
    assert.equal(doc.querySelector("button.resize"), null, "legacy corner resize button should be removed");
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }

  const refinementsCss = await readFile(new URL("../../app/reader-refinements.css", import.meta.url), "utf8");
  for (const kind of ["ew", "ns", "nwse", "nesw"]) {
    assert.match(refinementsCss, new RegExp(`data-annotation-resize="${kind}"`));
    assert.match(refinementsCss, new RegExp(`data-resize-cursor="${kind}"`));
    const svg = await readFile(new URL(`../../public/brand/cursor-resize-${kind}.svg`, import.meta.url), "utf8");
    assert.match(svg, /^<svg\b/);
  }
});

test("desktop search stays compact while sheet search fills available space", async () => {
  const css = await readFile(new URL("../../components/reading-annotation-panel.module.css", import.meta.url), "utf8");
  assert.match(css, /\.floating \.searchBox\s*\{[^}]*flex:\s*0 1 200px;[^}]*\bwidth:\s*200px;[^}]*max-width:\s*200px;/);
  assert.match(css, /\.floating \.collapse\s*\{[^}]*margin-inline-start:\s*auto;/);
  assert.match(css, /\.sheet \.searchBox\s*\{[^}]*flex:\s*1;[^}]*min-width:\s*0;/);
});
