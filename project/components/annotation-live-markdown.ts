import { EditorState, StateEffect, StateField, type Range, type Transaction } from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";
import type { RootContent, Root, PhrasingContent, Table, TableRow } from "mdast";
import katex from "katex";
import { mathEdgeRuns } from "@/lib/annotation-math";
import { annotationFlags, formatClasses, parseAnnotation } from "@/lib/annotation-format";
import { enableMathTouch, mathClickOffset, mathCoords, mathMouseSelection, registerFormula } from "./annotation-math-hit";

const editFormula = StateEffect.define<number>();

export function editAdjacentFormula(view: EditorView) {
  const { head } = view.state.selection.main;
  let target: { start: number; offset: number } | undefined;
  view.state.field(liveMarkdown).atoms.between(head, head, (start, end, range) => {
    const widget = range.spec.widget;
    if (widget instanceof Formula && head >= start && head <= end)
      target = { start, offset: widget.start };
  });
  if (!target) return false;
  view.dispatch({ selection: { anchor: target.start + target.offset },
    effects: editFormula.of(target.start), scrollIntoView: true });
  return true;
}

class Formula extends WidgetType {
  constructor(readonly tex: string, readonly display: boolean, readonly start: number, readonly length: number,
    readonly flags: string) { super(); }
  eq(other: Formula) {
    return this.tex === other.tex && this.display === other.display && this.start === other.start &&
      this.length === other.length && this.flags === other.flags;
  }
  coordsAt(dom: HTMLElement, pos: number, side: number) { return mathCoords(dom, pos, side); }
  toDOM(view: EditorView) {
    const element = document.createElement("span");
    element.className = "annotation-formula";
    element.classList.add(...formatClasses(this.flags));
    element.dataset.length = String(this.length);
    registerFormula(element, this.tex, this.start, this.display);
    enableMathTouch(element, view);
    katex.render(this.tex, element, { displayMode: this.display, throwOnError: false, trust: false, strict: "ignore" });
    // Resolve the position at click time. Earlier edits may have moved this widget.
    element.onclick = event => {
      if (event.shiftKey || !view.state.selection.main.empty) return;
      const pos = view.posAtDOM(element);
      const anchor = pos + mathClickOffset(element, event);
      // Remove the atomic widget in the same transaction as the first click,
      // even when CodeMirror has yet to deliver its focus-change effect.
      view.focus();
      view.dispatch({ selection: { anchor },
        effects: [focusEffect.of(view.hasFocus), editFormula.of(pos)], scrollIntoView: true });
    };
    return element;
  }
  ignoreEvent() { return false; }
}

function appendInline(parent: Node, children: readonly PhrasingContent[]) {
  for (const child of children) {
    switch (child.type) {
      case "text":
        parent.appendChild(document.createTextNode(child.value));
        break;
      case "break":
        parent.appendChild(document.createElement("br"));
        break;
      case "inlineMath": {
        const span = document.createElement("span");
        span.className = "annotation-table-formula";
        try {
          span.innerHTML = katex.renderToString(child.value,
            { displayMode: false, throwOnError: false, trust: false, strict: "ignore" });
        } catch {
          span.textContent = child.value;
        }
        parent.appendChild(span);
        break;
      }
      case "strong": {
        const strong = document.createElement("strong");
        appendInline(strong, child.children);
        parent.appendChild(strong);
        break;
      }
      case "emphasis": {
        const flags = annotationFlags(child as RootContent);
        const element = document.createElement(flags ? "span" : "em");
        if (flags) element.className = formatClasses(flags).join(" ");
        appendInline(element, child.children);
        parent.appendChild(element);
        break;
      }
      case "inlineCode": {
        const code = document.createElement("code");
        code.textContent = child.value;
        parent.appendChild(code);
        break;
      }
      case "delete": {
        const element = document.createElement("del");
        appendInline(element, child.children);
        parent.appendChild(element);
        break;
      }
      case "link": {
        const element = document.createElement("span");
        element.className = "annotation-link";
        appendInline(element, child.children);
        parent.appendChild(element);
        break;
      }
      case "image": {
        const element = document.createElement("span");
        element.className = "annotation-md-image";
        element.textContent = child.alt?.trim() || "Image";
        parent.appendChild(element);
        break;
      }
      case "html":
        parent.appendChild(document.createTextNode(child.value));
        break;
      default:
        if ("children" in child) appendInline(parent, child.children as PhrasingContent[]);
        else if ("value" in child && typeof child.value === "string")
          parent.appendChild(document.createTextNode(child.value));
    }
  }
}

function tableRowElement(row: TableRow, tag: "th" | "td", align: readonly (string | null | undefined)[]) {
  const tr = document.createElement("tr");
  row.children.forEach((cell, index) => {
    const element = document.createElement(tag);
    const position = align[index];
    if (position === "left" || position === "center" || position === "right")
      element.style.textAlign = position;
    const offset = cell.children[0]?.position?.start.offset ?? cell.position?.start.offset;
    if (offset != null) element.dataset.annotationPos = String(offset);
    appendInline(element, cell.children);
    tr.appendChild(element);
  });
  return tr;
}

/**
 * A Markdown table rendered while the caret is outside it. Clicking a cell
 * reveals the source at that cell so the table stays editable as Markdown.
 */
class TableWidget extends WidgetType {
  constructor(readonly node: Table, readonly start: number, readonly end: number, readonly source: string) {
    super();
  }
  eq(other: TableWidget) {
    return other.source === this.source && other.start === this.start && other.end === this.end;
  }
  toDOM(view: EditorView) {
    const wrapper = document.createElement("div");
    wrapper.className = "table-wrap annotation-table-widget";
    wrapper.contentEditable = "false";
    const table = document.createElement("table");
    const align = this.node.align ?? [];
    const [header, ...body] = this.node.children;
    if (header) {
      const thead = document.createElement("thead");
      thead.appendChild(tableRowElement(header, "th", align));
      table.appendChild(thead);
    }
    if (body.length) {
      const tbody = document.createElement("tbody");
      for (const row of body) tbody.appendChild(tableRowElement(row, "td", align));
      table.appendChild(tbody);
    }
    wrapper.appendChild(table);
    wrapper.addEventListener("click", (event) => {
      const selection = view.state.selection.main;
      if (!selection.empty || event.shiftKey || event.button !== 0) return;
      const cell = (event.target as Element | null)?.closest<HTMLElement>("[data-annotation-pos]");
      const offset = Number(cell?.dataset.annotationPos);
      const pos = Number.isFinite(offset) ? Math.min(Math.max(offset, this.start), this.end) : this.start;
      event.preventDefault();
      event.stopPropagation();
      view.focus();
      view.dispatch({ selection: { anchor: pos } });
    });
    return wrapper;
  }
  ignoreEvent() { return true; }
}

function render(state: EditorState, tree: Root, focused: boolean, editing?: number) {
  const doc = state.doc;
  const { from, to } = state.selection.main;
  const parts: Range<Decoration>[] = [];
  const atoms: Range<Decoration>[] = [];
  let active: number | undefined;
  const inside = (a: number, b: number) => focused && from === to && from > a && from < b;
  const hide = (a: number, b: number) => {
    if (b > a && !inside(a, b)) {
      const range = Decoration.replace({}).range(a, b);
      parts.push(range);
      atoms.push(range);
    }
  };
  const mark = (a: number, b: number, name: string) => {
    if (a < b) parts.push(Decoration.mark({ class: name }).range(a, b));
  };
  const line = (pos: number, name: string) => parts.push(Decoration.line({ class: name }).range(doc.lineAt(pos).from));
  function visit(node: RootContent, flags = "") {
    const a = node.position?.start.offset, b = node.position?.end.offset;
    if (a == null || b == null || a >= b) return;
    switch (node.type) {
      case "inlineMath":
      case "math": {
        if (editing === a && focused && from > a && to < b) {
          active = a;
          mark(a, b, "annotation-source");
        } else if (node.value) {
          const raw = doc.sliceString(a, b);
          const match = raw.indexOf(node.value, 1);
          const offset = match < 0 ? (/^\$+\s*/.exec(raw)?.[0].length ?? 1) : match;
          // A replacement widget can sit outside the surrounding CodeMirror mark.
          const widget = new Formula(node.value, node.type === "math", offset, b - a, flags);
          const range = Decoration.replace({ widget }).range(a, b);
          parts.push(range);
          atoms.push(range);
        } else mark(a, b, "annotation-source");
        return;
      }
      case "heading": {
        line(a, "annotation-heading annotation-h" + node.depth);
        const first = node.children[0]?.position?.start.offset;
        if (first && a !== from) hide(a, first);
        break;
      }
      case "listItem":
        line(a, "annotation-list");
        break;
      case "blockquote":
        for (let n = doc.lineAt(a).number; n <= doc.lineAt(b).number; n++) {
          const row = doc.line(n);
          line(row.from, "annotation-quote");
          const marker = /^\s*> ?/.exec(row.text);
          if (marker && row.from !== from) hide(row.from, row.from + marker[0].length);
        }
        break;
      case "inlineCode": {
        const ticks = /^\x60+/.exec(doc.sliceString(a, b))?.[0].length ?? 1;
        hide(a, a + ticks);
        hide(b - ticks, b);
        mark(a + ticks, b - ticks, "annotation-code");
        return;
      }
      case "code": {
        const first = doc.lineAt(a), last = doc.lineAt(b);
        const fence = /^\s*(`{3,}|~{3,})/.exec(first.text)?.[1];
        for (let n = first.number; n <= last.number; n++) {
          const row = doc.line(n);
          line(row.from, "annotation-code-line");
          if (fence && (n === first.number || n === last.number && row.text.trim().startsWith(fence)) &&
            !(from === to && from >= row.from && from <= row.to)) hide(row.from, row.to);
        }
        return;
      }
      case "table": {
        const first = doc.lineAt(a), last = doc.lineAt(b);
        const fullLines = a === first.from && b === last.to;
        const editingSource = focused && from < b && to > a;
        if (fullLines && !editingSource) {
          const widget = new TableWidget(node, a, b, doc.sliceString(a, b));
          parts.push(Decoration.replace({ widget, block: true }).range(a, b));
          return;
        }
        for (let number = first.number; number <= last.number; number++)
          line(doc.line(number).from, "annotation-table-source");
        break;
      }
      case "link":
      case "strong":
      case "delete":
      case "emphasis": {
        const left = node.children[0]?.position?.start.offset, right = node.children.at(-1)?.position?.end.offset;
        if (left == null || right == null) return;
        const ownFlags = annotationFlags(node);
        flags += ownFlags;
        const name = ownFlags ? formatClasses(ownFlags).join(" ") : "annotation-" + node.type;
        mark(left, right, name);
        hide(a, left);
        hide(right, b);
        break;
      }
    }
    if ("children" in node) node.children.forEach(child => visit(child, flags));
  }
  tree.children.forEach(child => visit(child));
  return { decorations: Decoration.set(parts, true), atoms: Decoration.set(atoms, true), editing: active };
}

const focusEffect = StateEffect.define<boolean>();

// A selection can start or finish inside styled text. Remove leftover delimiters
// in the same undo step when deleting the run or typing across its boundary.
function protectFormats(tr: Transaction) {
  if (!tr.docChanged || tr.isUserEvent("input.format") ||
    !(tr.isUserEvent("input") || tr.isUserEvent("delete") || tr.isUserEvent("move"))) return tr;
  const cleanup: { from: number; to: number; insert?: string }[] = [];
  // Replacing a mixed selection must not leave an unmatched dollar sign.
  // Keep the unselected part of the equation, and put new text outside it.
  const { from, to } = tr.startState.selection.main;
  let unsafeCut = false;
  if (from < to) tr.startState.field(liveMarkdown).atoms.between(from, to, (a, b, deco) => {
    const widget = deco.spec.widget;
    if (!(widget instanceof Formula) || (from > a && to < b) || (from <= a && to >= b)) return;
    const left = a + widget.start, right = left + widget.tex.length;
    tr.changes.iterChanges((start, end, before, after) => {
      if (start !== from || end !== to) return;
      const runs = mathEdgeRuns(tr.startState.doc.toString(), left, right, from, to);
      if (from > a && from < b) {
        const cut = runs[0]?.start ?? from;
        // A partial deletion inside a fraction must never discard the
        // unselected numerator or denominator when grouping expands.
        if (cut === left && from > left && !runs[0]?.flags) unsafeCut = true;
        const prefix = tr.startState.sliceDoc(a, cut).replace(/[_^]$/, "");
        cleanup.push({ from: before - (from - a), to: before,
          insert: cut <= left ? "" : prefix + tr.startState.sliceDoc(right, b) });
      }
      if (to > a && to < b) {
        const cut = runs.at(-1)?.end ?? to;
        if (cut === right && to < right && !runs.at(-1)?.flags) unsafeCut = true;
        cleanup.push({ from: after, to: after + b - to,
          insert: cut >= right ? "" : tr.startState.sliceDoc(a, left) + tr.startState.sliceDoc(cut, b) });
      }
    });
  });
  if (unsafeCut) return [];
  function visit(node: RootContent) {
    if (!("children" in node)) return;
    const start = node.position?.start.offset, end = node.position?.end.offset;
    if (start == null || end == null || !tr.changes.touchesRange(start, end)) return;
    if (annotationFlags(node)) {
      const left = node.children[0]?.position?.start.offset, right = node.children.at(-1)?.position?.end.offset;
      if (left != null && right != null) {
        const a = tr.changes.mapPos(start, 1), b = tr.changes.mapPos(left, -1);
        const c = tr.changes.mapPos(right, 1), d = tr.changes.mapPos(end, -1);
        if (b - a !== left - start || d - c !== end - right || b >= c ||
          tr.newDoc.lineAt(b).number !== tr.newDoc.lineAt(c).number) {
          if (a < b) cleanup.push({ from: a, to: b });
          if (c < d) cleanup.push({ from: c, to: d });
        }
      }
    }
    node.children.forEach(visit);
  }
  tr.startState.field(liveMarkdown).tree.children.forEach(visit);
  return cleanup.length ? [tr, { changes: cleanup, sequential: true }] : tr;
}

export const liveMarkdown = StateField.define({
  create(state) {
    const tree = parseAnnotation(state.doc.toString());
    return { tree, focused: false, ...render(state, tree, false) };
  },
  update(previous, transaction) {
    const focused = transaction.effects.find(effect => effect.is(focusEffect))?.value ?? previous.focused;
    if (!transaction.docChanged && !transaction.selection && focused === previous.focused) return previous;
    const tree = transaction.docChanged ? parseAnnotation(transaction.newDoc.toString()) : previous.tree;
    const selection = transaction.newSelection.main;
    const editing = transaction.effects.find(effect => effect.is(editFormula))?.value ?? previous.editing;
    if (!transaction.docChanged && editing == null && !selection.empty &&
        !transaction.startState.selection.main.empty && focused === previous.focused) return previous;
    return { tree, focused, ...render(transaction.state, tree, focused, editing) };
  },
  provide: field => [
    EditorView.decorations.from(field, value => value.decorations),
    mathMouseSelection,
    EditorView.atomicRanges.of(view => view.dom.hasAttribute("data-selecting-formula")
      ? Decoration.none : view.state.field(field).atoms),
    EditorState.transactionFilter.of(protectFormats),
    EditorView.focusChangeEffect.of((_state, value) => focusEffect.of(value)),
  ],
});
