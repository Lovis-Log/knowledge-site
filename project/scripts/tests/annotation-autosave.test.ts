import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import { useChapterAnnotations } from "../../components/use-chapter-annotations";
import { annotationEntries, useReadingAnnotations } from "../../lib/reading-annotations-client";
import type { NewAnnotation } from "../../lib/reading-annotation-types";

function readerWindow(t: import("node:test").TestContext) {
  const window = new Window({ url: "https://reader.test" });
  const globals = { window, document: window.document, localStorage: window.localStorage,
    BroadcastChannel: undefined, IS_REACT_ACT_ENVIRONMENT: true };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  return window;
}

test("slow saves coalesce edits without replaying a create or overriding a newer revision", async t => {
  const window = readerWindow(t);
  const note: NewAnnotation = {
    id: crypto.randomUUID(), markdown: "first", excerpt: "test", sourceVersion: "1",
    anchor: { view: "zh", start: 0, quote: "test", prefix: "", suffix: "", format: 1 },
  };
  const first = Promise.withResolvers<Response>();
  const second = Promise.withResolvers<Response>();
  const requests: Record<string, unknown>[] = [];
  t.mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    if (path.endsWith("csrf")) return Response.json({ token: "a".repeat(64) });
    if (init.method !== "POST") return Response.json({ account: "reader", annotations: [] });
    requests.push(JSON.parse(String(init.body)));
    return requests.length === 1 ? first.promise : second.promise;
  });
  let sync!: ReturnType<typeof useReadingAnnotations>;
  function Reader() {
    sync = useReadingAnnotations("reader", "book", "chapter");
    return null;
  }
  const root = createRoot(window.document.createElement("div") as unknown as HTMLElement);
  try {
    await act(async () => root.render(createElement(Reader)));
    const save = (markdown: string, editor = "editor") =>
      sync.save({ action: "create", annotation: { ...note, markdown } }, undefined, editor);
    await act(async () => { assert.ok(save("first")); });
    await act(async () => {
      assert.ok(save("second"));
      assert.ok(save("latest"));
      assert.equal(save("other", "other-editor"), false);
    });
    assert.equal(requests.length, 1);
    assert.equal(annotationEntries(sync).get(note.id)?.note.markdown, "latest");
    await act(async () => first.resolve(Response.json({ annotation: { ...note, revision: 1 } })));
    assert.equal(requests.length, 2);
    assert.equal(requests[1].action, "update");
    assert.equal(requests[1].revision, 1);
    assert.equal(requests[1].markdown, "latest");
    assert.notEqual(requests[0].operationId, requests[1].operationId);
    await act(async () => { assert.ok(save("local change")); });
    await act(async () => second.resolve(Response.json({ annotation: { ...note, revision: 3 } })));
    const conflict = annotationEntries(sync).get(note.id);
    assert.equal(conflict?.status, "conflict");
    assert.equal(conflict?.note.markdown, "local change");
    assert.equal(requests.length, 2);
  } finally {
    await act(async () => root.unmount());
    await window.close();
  }
});

test("Back keeps other annotations open and flushes exact whitespace before collapse all", async t => {
  const window = readerWindow(t);
  const notes = ["A", "B"].map((markdown, start) => ({
    id: crypto.randomUUID(), markdown, excerpt: "source", sourceVersion: "1",
    anchor: { view: "zh", start, quote: "source", prefix: "", suffix: "", format: 1 },
    revision: 1, createdAt: 1, updatedAt: 1,
  }));
  const requests: string[] = [];
  t.mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    if (path.endsWith("csrf")) return Response.json({ token: "a".repeat(64) });
    if (init.method !== "POST") return Response.json({ account: "reader", annotations: notes });
    const { markdown } = JSON.parse(String(init.body));
    requests.push(markdown);
    return Response.json({ annotation: { ...notes[0], markdown, revision: 2 } });
  });
  let state!: ReturnType<typeof useChapterAnnotations>;
  const article = { current: null };
  function Reader() {
    state = useChapterAnnotations(article, "reader", "book", "back-test", 1);
    return null;
  }
  const root = createRoot(window.document.createElement("div") as unknown as HTMLElement);
  try {
    await act(async () => root.render(createElement(Reader)));
    const ids = notes.map(note => note.id);
    await act(async () => { state.open(ids, null); });
    await act(async () => state.panel!.onEdit(ids[0]));
    const text = "  x   y\n\n\nz  ";
    await act(async () => state.panel!.onChange(text));
    await act(async () => state.panel!.onCancel());
    assert.deepEqual(requests, [text]);
    assert.equal(state.panel!.mode, "list");
    assert.deepEqual(state.panel!.openIds, ids);
    await act(async () => state.panel!.onSetOpenIds([]));
    assert.deepEqual(state.panel!.openIds, []);
    assert.equal(state.panel!.activeId, undefined);
    await act(async () => state.panel!.onSelect(ids[1]));
    assert.deepEqual(state.panel!.openIds, [ids[1]]);
    assert.equal(state.panel!.activeId, undefined);
    await act(async () => state.panel!.onSetOpenIds(ids));
    assert.deepEqual(state.panel!.openIds, ids);
    assert.equal(state.panel!.activeId, undefined);
    assert.equal(state.panel!.items.length, 2);
  } finally {
    await act(async () => root.unmount());
    await window.close();
  }
});
