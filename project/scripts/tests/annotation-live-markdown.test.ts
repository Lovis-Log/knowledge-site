import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";

const window = new Window({ url: "http://localhost/" });
Object.defineProperty(window.document, "compatMode", { configurable: true, value: "CSS1Compat" });
const globals: Record<string, unknown> = {
  document: window.document,
  window,
  HTMLElement: window.HTMLElement,
  Element: window.Element,
  Node: window.Node,
  NodeFilter: window.NodeFilter,
  Text: window.Text,
  Range: window.Range,
  MutationObserver: window.MutationObserver,
  ResizeObserver: window.ResizeObserver,
  IntersectionObserver: window.IntersectionObserver,
  DOMRect: window.DOMRect,
  getComputedStyle: window.getComputedStyle.bind(window),
  requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
};
for (const [key, value] of Object.entries(globals)) {
  Object.defineProperty(globalThis, key, { configurable: true, value });
}

const { EditorState } = await import("@codemirror/state");
const { EditorView } = await import("@codemirror/view");
const { liveMarkdown } = await import("../../components/annotation-live-markdown");

test.after(() => {
  for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
  void window.close();
});

function mount(doc: string) {
  const parent = document.createElement("div");
  document.body.appendChild(parent);
  const view = new EditorView({
    state: EditorState.create({ doc, extensions: [liveMarkdown] }),
    parent,
  });
  return {
    view,
    done() { view.destroy(); parent.remove(); },
  };
}

test("a Markdown table is displayed as a table while the caret is outside it", () => {
  const doc = "前文\n\n| 项目 | 值 |\n| --- | --- |\n| 甲乙 | $a+b$ |\n|  | `c\\|d` |\n\n后文";
  const { view, done } = mount(doc);
  try {
    const table = view.dom.querySelector(".annotation-table-widget table");
    assert.ok(table, "rendered table widget");
    assert.deepEqual(
      Array.from(view.dom.querySelectorAll(".annotation-table-widget th")).map((cell) => cell.textContent),
      ["项目", "值"],
    );
    const cells = Array.from(view.dom.querySelectorAll(".annotation-table-widget td"));
    assert.equal(cells.length, 4);
    assert.equal(cells[0]?.textContent, "甲乙");
    assert.ok(cells[1]?.querySelector(".katex"), "inline math rendered in the cell");
    assert.equal(cells[2]?.textContent, "");
    assert.equal(cells[3]?.querySelector("code")?.textContent, "c|d");
    assert.equal(view.dom.querySelectorAll(".annotation-table-source").length, 0);
  } finally {
    done();
  }
});

test("clicking a table cell reveals its Markdown source and moving away restores the table", async () => {
  const doc = "前文\n\n| 项目 | 值 |\n| --- | --- |\n| 甲乙 | 42 |\n\n后文";
  const { view, done } = mount(doc);
  try {
    const cell = view.dom.querySelectorAll<HTMLElement>(".annotation-table-widget td")[0]!;
    cell.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }) as unknown as Event);
    await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(view.dom.querySelector(".annotation-table-widget"), null);
    assert.equal(view.dom.querySelectorAll(".annotation-table-source").length, 3);
    assert.ok(view.state.selection.main.head >= doc.indexOf("| 项目"));
    assert.ok(view.state.selection.main.head <= doc.indexOf("| 甲乙") + 4);

    view.dispatch({ selection: { anchor: doc.length } });
    assert.ok(view.dom.querySelector(".annotation-table-widget table"));
  } finally {
    done();
  }
});

test("inline math and formatting inside a table source stay editable", async () => {
  const doc = "前\n\n| 公式 | 说明 |\n| --- | --- |\n| $x^2$ | **重点** |\n\n后";
  const { view, done } = mount(doc);
  try {
    const start = doc.indexOf("| 公式");
    view.focus();
    await new Promise((resolve) => setTimeout(resolve, 25));
    view.dispatch({ selection: { anchor: start + 1 } });
    assert.equal(view.dom.querySelector(".annotation-table-widget"), null);
    assert.ok(view.dom.querySelector(".annotation-formula"), "math widget while editing source");
    assert.equal(view.state.selection.main.head, start + 1);
  } finally {
    done();
  }
});

test("compact display widgets enter source editing without moving later math", async () => {
  const doc = "前文\n$$2e = k\\lambda$$\n后文 $k$";
  const { view, done } = mount(doc);
  try {
    const display = view.dom.querySelector<HTMLElement>(".annotation-formula:has(.katex-display)")!;
    assert.ok(display);
    display.dispatchEvent(new window.MouseEvent("click", { bubbles: true, button: 0 }) as unknown as Event);
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.ok(view.state.selection.main.head >= doc.indexOf("2e"));
    assert.ok(view.state.selection.main.head < doc.lastIndexOf("$$") + 2);
    assert.equal(view.dom.querySelector(".annotation-source")?.textContent, "$$2e = k\\lambda$$");
    view.dispatch({ changes: { from: view.state.selection.main.head, insert: "x" } });
    assert.equal(view.dom.querySelectorAll(".annotation-formula").length, 1);
    view.dispatch({ selection: { anchor: 0 } });
    assert.ok(view.dom.querySelector(".katex-display"));
  } finally {
    done();
  }
});
