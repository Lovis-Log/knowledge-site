import { EditorState, StateEffect, StateField, type Range, type Transaction } from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";
import type { RootContent, Root } from "mdast";
import katex from "katex";
import { annotationFlags, formatClasses, parseAnnotation } from "@/lib/annotation-format";

class Formula extends WidgetType {
  constructor(readonly tex: string, readonly display: boolean) { super(); }
  eq(other: Formula) { return this.tex === other.tex && this.display === other.display; }
  toDOM(view: EditorView) {
    const element = document.createElement("span");
    element.className = "annotation-formula";
    katex.render(this.tex, element, { displayMode: this.display, throwOnError: false, trust: false, strict: "ignore" });
    // Resolve the position at click time. Earlier edits may have moved this widget.
    element.onclick = event => {
      if (event.shiftKey || !view.state.selection.main.empty) return;
      const pos = view.posAtDOM(element);
      view.dispatch({ selection: { anchor: pos + (this.display ? 3 : 1) }, scrollIntoView: true });
      view.focus();
    };
    return element;
  }
  ignoreEvent() { return false; }
}

function render(state: EditorState, tree: Root, focused: boolean) {
  const doc = state.doc;
  const { from, to } = state.selection.main;
  const parts: Range<Decoration>[] = [];
  const inside = (a: number, b: number) => focused && from === to && from > a && from < b;
  const hide = (a: number, b: number) => {
    if (b > a && !inside(a, b)) parts.push(Decoration.replace({}).range(a, b));
  };
  const mark = (a: number, b: number, name: string) => {
    if (a < b) parts.push(Decoration.mark({ class: name }).range(a, b));
  };
  const line = (pos: number, name: string) => parts.push(Decoration.line({ class: name }).range(doc.lineAt(pos).from));
  function visit(node: RootContent) {
    const a = node.position?.start.offset, b = node.position?.end.offset;
    if (a == null || b == null || a >= b) return;
    switch (node.type) {
      case "inlineMath":
      case "math": {
        if (!inside(a, b) && node.value) {
          parts.push(Decoration.replace({ widget: new Formula(node.value, node.type === "math") }).range(a, b));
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
      case "link":
      case "strong":
      case "delete":
      case "emphasis": {
        const left = node.children[0]?.position?.start.offset, right = node.children.at(-1)?.position?.end.offset;
        if (left == null || right == null) return;
        const flags = annotationFlags(node);
        const name = flags ? formatClasses(flags).join(" ") : "annotation-" + node.type;
        mark(left, right, name);
        hide(a, left);
        hide(right, b);
        break;
      }
    }
    if ("children" in node) node.children.forEach(visit);
  }
  tree.children.forEach(visit);
  return Decoration.set(parts, true);
}

const focusEffect = StateEffect.define<boolean>();

// A selection can start or finish inside styled text. Remove leftover delimiters
// in the same undo step when deleting the run or typing across its boundary.
function protectFormats(tr: Transaction) {
  if (!tr.docChanged || tr.isUserEvent("input.format") ||
    !(tr.isUserEvent("input") || tr.isUserEvent("delete") || tr.isUserEvent("move"))) return tr;
  const cleanup: { from: number; to: number }[] = [];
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
    return { tree, focused: false, decorations: render(state, tree, false) };
  },
  update(previous, transaction) {
    const focused = transaction.effects.find(effect => effect.is(focusEffect))?.value ?? previous.focused;
    if (!transaction.docChanged && !transaction.selection && focused === previous.focused) return previous;
    const tree = transaction.docChanged ? parseAnnotation(transaction.newDoc.toString()) : previous.tree;
    return { tree, focused, decorations: render(transaction.state, tree, focused) };
  },
  provide: field => [
    EditorView.decorations.from(field, value => value.decorations),
    EditorState.transactionFilter.of(protectFormats),
    EditorView.focusChangeEffect.of((_state, value) => focusEffect.of(value)),
  ],
});
