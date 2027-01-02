import { EditorState, StateEffect, StateField, type Range, type Transaction } from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";
import { redo, undo } from "@codemirror/commands";
import type { RootContent, Root, PhrasingContent, Table, TableRow } from "mdast";
import katex from "katex";
import { mathEdgeRuns } from "@/lib/annotation-math";
import { annotationFlags, formatClasses, parseAnnotation, type AnnotationFormat } from "@/lib/annotation-format";
import {
  deleteTableColumn,
  deleteTableRow,
  formatCellMarkdownRange,
  insertTableColumn,
  insertTableRow,
  inspectCellFormats,
  parseMarkdownTable,
  updateTableCell,
} from "@/lib/annotation-table";
import { enableMathTouch, mathClickTarget, mathCoords, mathMouseSelection, registerFormula } from "./annotation-math-hit";

export const editFormula = StateEffect.define<number | null>();

export interface InteractiveTableState {
  tableFrom: number;
  row: number;
  col: number;
}

export const setInteractiveTable = StateEffect.define<InteractiveTableState | null>();
export const setRawTable = StateEffect.define<number | null>();

export const TABLE_SELECTION_EVENT = "lovismind:table-selection";

export interface TableSelectionDetail {
  rect: { left: number; right: number; top: number; bottom: number };
  active: AnnotationFormat[];
  commitFormat: (format: AnnotationFormat) => void;
}

export interface MathNodeSpan {
  start: number;
  end: number;
  innerStart: number;
  innerEnd: number;
  openDelim: string;
  closeDelim: string;
  tex: string;
  display: boolean;
  inTable: boolean;
}

/**
 * Locate the single parsed math node covering the caret (while editing source)
 * or enclosing the full non-empty selection. Used for delimiter protection and
 * the inline/display (`$` ↔ `$$`) toggle button.
 */
export function findMathNodeAt(state: EditorState, from: number, to: number): MathNodeSpan | null {
  const doc = state.doc.toString();
  const tree = state.field(liveMarkdown).tree;
  let found: MathNodeSpan | null = null;

  function visit(node: RootContent, inTable: boolean) {
    if (found) return;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start == null || end == null || end <= start) return;
    if (node.type === "inlineMath" || node.type === "math") {
      const matches = from === to
        ? from > start && from < end
        : from >= start && to <= end;
      if (!matches) return;
      const raw = doc.slice(start, end);
      const openDelim = /^\$\$/.test(raw) ? "$$" : "$";
      const closeDelim = /\$\$$/.test(raw) ? "$$" : "$";
      const innerStart = start + openDelim.length;
      const innerEnd = end - closeDelim.length;
      if (innerEnd < innerStart) return;
      found = {
        start,
        end,
        innerStart,
        innerEnd,
        openDelim,
        closeDelim,
        tex: doc.slice(innerStart, innerEnd),
        display: node.type === "math" || (openDelim === "$$" && closeDelim === "$$"),
        inTable,
      };
      return;
    }
    const nextInTable = inTable || node.type === "table";
    if ("children" in node) {
      for (const child of node.children as RootContent[]) visit(child, nextInTable);
    }
  }

  for (const child of tree.children) visit(child, false);
  return found;
}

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
      const target = mathClickTarget(element, event);
      view.focus();
      if (target.mode !== "inside") {
        // Clicking the empty left/right margin of a display equation parks the
        // caret cleanly outside the formula instead of landing inside `$$|`.
        view.dispatch({
          selection: { anchor: pos + target.offset },
          effects: [focusEffect.of(view.hasFocus), editFormula.of(null)],
          scrollIntoView: true,
        });
        return;
      }
      const anchor = pos + target.offset;
      // Remove the atomic widget in the same transaction as the first click,
      // even when CodeMirror has yet to deliver its focus-change effect.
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

function makeBilingualSpan(zh: string, en: string) {
  const frag = document.createDocumentFragment();
  const sZh = document.createElement("span");
  sZh.dataset.uiBlock = "zh";
  sZh.lang = "zh-CN";
  sZh.textContent = zh;
  const sEn = document.createElement("span");
  sEn.dataset.uiBlock = "en";
  sEn.lang = "en";
  sEn.textContent = en;
  frag.append(sZh, sEn);
  return frag;
}

function makeTableButton(zh: string, en: string, aria: string, className?: string) {
  const btn = document.createElement("button");
  btn.type = "button";
  if (className) btn.className = className;
  btn.setAttribute("aria-label", aria);
  btn.append(makeBilingualSpan(zh, en));
  btn.addEventListener("mousedown", (e) => e.preventDefault());
  return btn;
}

function autoResizeInput(input: HTMLTextAreaElement) {
  input.style.height = "auto";
  if (input.scrollHeight > 0) input.style.height = `${input.scrollHeight}px`;
}

function emitEditorEvent(view: EditorView, name: string, detail?: unknown) {
  const Ctor = view.dom.ownerDocument.defaultView?.CustomEvent ?? CustomEvent;
  view.dom.dispatchEvent(new Ctor(name, { bubbles: true, detail }));
}

function emitTableSelection(view: EditorView, detail: TableSelectionDetail | null) {
  emitEditorEvent(view, TABLE_SELECTION_EVENT, detail);
}

function cellDisplayToEdit(cellMarkdown: string) {
  return cellMarkdown.replace(/<br\s*\/?>/gi, "\n");
}

function tableStructureSignature(
  parsed: ReturnType<typeof parseMarkdownTable>,
  active: { row: number; col: number } | null,
): string {
  if (!parsed) return "";
  return JSON.stringify({
    rows: parsed.rows.length,
    aligns: parsed.aligns,
    other: parsed.rows.map((r, ri) =>
      r.cells.map((c, ci) => (active && active.row === ri && active.col === ci ? null : c.trimmed)),
    ),
  });
}

function tableRowElement(
  row: TableRow,
  rowIndex: number,
  tag: "th" | "td",
  align: readonly (string | null | undefined)[],
  active: { row: number; col: number } | null,
  rawCells?: readonly { trimmed: string; from: number }[],
) {
  const tr = document.createElement("tr");
  tr.dataset.rowIndex = String(rowIndex);
  const colCount = Math.max(row.children.length, rawCells?.length ?? 0);
  for (let index = 0; index < colCount; index++) {
    const cell = row.children[index];
    const element = document.createElement(tag);
    element.dataset.rowIndex = String(rowIndex);
    element.dataset.colIndex = String(index);
    const position = align[index];
    if (position === "left" || position === "center" || position === "right")
      element.style.textAlign = position;
    const offset = rawCells?.[index]?.from ?? cell?.children[0]?.position?.start.offset ?? cell?.position?.start.offset;
    if (offset != null) element.dataset.annotationPos = String(offset);

    if (active && active.row === rowIndex && active.col === index) {
      element.classList.add("annotation-table-cell-active");
      const input = document.createElement("textarea");
      input.className = "annotation-table-input";
      input.rows = 1;
      input.value = cellDisplayToEdit(rawCells?.[index]?.trimmed ?? "");
      input.setAttribute("aria-label", `Row ${rowIndex + 1}, Column ${index + 1}`);
      element.appendChild(input);
    } else if (cell) {
      appendInline(element, cell.children);
    }
    tr.appendChild(element);
  }
  return tr;
}

/**
 * Three-state Markdown table widget:
 * 1. Preview (default): crisp rendered table with inline KaTeX & formatting.
 * 2. Interactive (click any cell): edits the cell in-place with unified CM
 *    transactions, direct formatting toolbar support, and row/column controls.
 * 3. Raw Markdown source: explicit `</>` toggle or keyboard entry into source.
 */
class TableWidget extends WidgetType {
  constructor(
    readonly node: Table,
    readonly start: number,
    readonly end: number,
    readonly source: string,
    readonly activeCell: { row: number; col: number } | null = null,
  ) {
    super();
  }

  eq(other: TableWidget) {
    return (
      other.source === this.source &&
      other.start === this.start &&
      other.end === this.end &&
      other.activeCell?.row === this.activeCell?.row &&
      other.activeCell?.col === this.activeCell?.col
    );
  }

  private renderContent(wrapper: HTMLElement, view: EditorView, preserveInput?: HTMLTextAreaElement) {
    const doc = view.state.doc.toString();
    const parsed = parseMarkdownTable(doc, this.start, this.end);
    wrapper.dataset.tableStart = String(this.start);
    wrapper.dataset.tableEnd = String(this.end);
    wrapper.dataset.tableStructure = tableStructureSignature(parsed, this.activeCell);
    if (this.activeCell) wrapper.setAttribute("data-interactive", "");
    else wrapper.removeAttribute("data-interactive");

    const currentStart = () => Number(wrapper.dataset.tableStart);
    const currentEnd = () => Number(wrapper.dataset.tableEnd);

    const dispatchMutation = (
      result: ReturnType<typeof insertTableRow>,
      nextRow?: number,
      nextCol?: number,
    ) => {
      if (!result) return;
      const tStart = currentStart();
      const row = nextRow ?? result.focusRow;
      const col = nextCol ?? result.focusCol;
      emitTableSelection(view, null);
      view.dispatch({
        changes: { from: result.from, to: result.to, insert: result.insert },
        effects: setInteractiveTable.of({ tableFrom: tStart, row, col }),
        userEvent: "input.table",
      });
    };

    if (preserveInput && this.activeCell && parsed) {
      // Keep the focused `<textarea>` alive in place (IME & caret safe) while
      // syncing value only when external edits (e.g. Undo or toolbar format) changed it.
      const expected = cellDisplayToEdit(parsed.rows[this.activeCell.row]?.cells[this.activeCell.col]?.trimmed ?? "");
      if (document.activeElement !== preserveInput || preserveInput.value !== expected) {
        if (preserveInput.dataset.composing !== "1") {
          preserveInput.value = expected;
          autoResizeInput(preserveInput);
        }
      }
      const delRowBtn = wrapper.querySelector<HTMLButtonElement>('[data-table-act="del-row"]');
      const delColBtn = wrapper.querySelector<HTMLButtonElement>('[data-table-act="del-col"]');
      if (delRowBtn) delRowBtn.disabled = this.activeCell.row < 1;
      if (delColBtn) delColBtn.disabled = parsed.aligns.length <= 1;
      return;
    }

    wrapper.replaceChildren();

    if (this.activeCell && parsed) {
      const { row, col } = this.activeCell;
      const tools = document.createElement("div");
      tools.className = "annotation-table-tools";
      tools.setAttribute("role", "toolbar");
      tools.setAttribute("aria-label", "表格操作 / Table actions");

      const addRow = makeTableButton("+ 行", "+ Row", "在下方插入一行 / Insert row below");
      addRow.dataset.tableAct = "add-row";
      addRow.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const s = currentStart(), t = currentEnd();
        dispatchMutation(insertTableRow(view.state.doc.toString(), s, t, row));
      };

      const delRow = makeTableButton("- 行", "- Row", "删除当前行 / Delete current row");
      delRow.dataset.tableAct = "del-row";
      delRow.disabled = row < 1;
      delRow.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const s = currentStart(), t = currentEnd();
        dispatchMutation(deleteTableRow(view.state.doc.toString(), s, t, row));
      };

      const addCol = makeTableButton("+ 列", "+ Col", "在右侧插入一列 / Insert column right");
      addCol.dataset.tableAct = "add-col";
      addCol.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const s = currentStart(), t = currentEnd();
        dispatchMutation(insertTableColumn(view.state.doc.toString(), s, t, col), row);
      };

      const delCol = makeTableButton("- 列", "- Col", "删除当前列 / Delete current column");
      delCol.dataset.tableAct = "del-col";
      delCol.disabled = parsed.aligns.length <= 1;
      delCol.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const s = currentStart(), t = currentEnd();
        dispatchMutation(deleteTableColumn(view.state.doc.toString(), s, t, col), row);
      };

      const rawBtn = makeTableButton("</> 源码", "</> Source", "切换 Markdown 源码 / Edit raw Markdown", "annotation-table-source-btn");
      rawBtn.dataset.tableAct = "source";
      rawBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        emitTableSelection(view, null);
        const s = currentStart(), t = currentEnd();
        const latest = parseMarkdownTable(view.state.doc.toString(), s, t);
        const cellOffset = latest?.rows[row]?.cells[col]?.from ?? s;
        view.focus();
        view.dispatch({
          selection: { anchor: Math.min(Math.max(cellOffset, s), t) },
          effects: [focusEffect.of(true), setInteractiveTable.of(null), setRawTable.of(s)],
          scrollIntoView: true,
        });
      };

      tools.append(addRow, delRow, addCol, delCol, rawBtn);
      wrapper.appendChild(tools);
    }

    const table = document.createElement("table");
    const align = this.node.align ?? [];
    const [header, ...body] = this.node.children;
    if (header) {
      const thead = document.createElement("thead");
      thead.appendChild(tableRowElement(header, 0, "th", align, this.activeCell, parsed?.rows[0]?.cells));
      table.appendChild(thead);
    }
    if (body.length) {
      const tbody = document.createElement("tbody");
      body.forEach((rowNode, idx) => {
        tbody.appendChild(tableRowElement(rowNode, idx + 1, "td", align, this.activeCell, parsed?.rows[idx + 1]?.cells));
      });
      table.appendChild(tbody);
    }
    wrapper.appendChild(table);

    if (this.activeCell && parsed) {
      const input = wrapper.querySelector<HTMLTextAreaElement>(".annotation-table-input");
      if (input) {
        const { row, col } = this.activeCell;
        const commitValue = (nextValue: string) => {
          const s = currentStart(), t = currentEnd();
          const res = updateTableCell(view.state.doc.toString(), s, t, row, col, nextValue);
          if (!res || res.insert === view.state.sliceDoc(res.from, res.to)) return;
          view.dispatch({
            changes: { from: res.from, to: res.to, insert: res.insert },
            effects: setInteractiveTable.of({ tableFrom: s, row, col }),
            userEvent: "input.table",
          });
        };

        const reportSelection = () => {
          const startSel = input.selectionStart ?? 0;
          const endSel = input.selectionEnd ?? 0;
          if (endSel <= startSel) {
            emitTableSelection(view, null);
            return;
          }
          const cellText = input.value;
          const info = inspectCellFormats(cellText, startSel, endSel);
          if (!info.hasRuns) {
            emitTableSelection(view, null);
            return;
          }
          const box = input.getBoundingClientRect();
          emitTableSelection(view, {
            rect: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
            active: info.active,
            commitFormat: (fmt) => {
              const s0 = input.selectionStart ?? startSel;
              const e0 = input.selectionEnd ?? endSel;
              const plan = formatCellMarkdownRange(input.value, s0, e0, fmt);
              if (!plan) return;
              input.value = plan.nextCellMarkdown;
              autoResizeInput(input);
              commitValue(plan.nextCellMarkdown);
              input.focus({ preventScroll: true });
              input.setSelectionRange(plan.selectionFrom, plan.selectionTo);
              reportSelection();
            },
          });
        };

        input.addEventListener("compositionstart", () => { input.dataset.composing = "1"; });
        input.addEventListener("compositionend", () => {
          input.dataset.composing = "0";
          autoResizeInput(input);
          commitValue(input.value);
        });
        input.addEventListener("input", () => {
          autoResizeInput(input);
          if (input.dataset.composing === "1") return;
          commitValue(input.value);
          reportSelection();
        });
        input.addEventListener("select", reportSelection);
        input.addEventListener("keyup", reportSelection);
        input.addEventListener("mouseup", reportSelection);
        input.addEventListener("keydown", (event) => {
          if (event.isComposing || event.keyCode === 229) return;
          const s = currentStart(), t = currentEnd();
          const latest = parseMarkdownTable(view.state.doc.toString(), s, t);
          if (!latest) return;
          const rowCount = latest.rows.length;
          const colCount = latest.aligns.length;

          if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "z") {
            event.preventDefault();
            commitValue(input.value);
            emitTableSelection(view, null);
            if (event.shiftKey) redo(view);
            else undo(view);
            return;
          }
          if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "y") {
            event.preventDefault();
            commitValue(input.value);
            emitTableSelection(view, null);
            redo(view);
            return;
          }
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
            const s0 = input.selectionStart ?? 0;
            const e0 = input.selectionEnd ?? 0;
            if (e0 > s0) {
              event.preventDefault();
              const plan = formatCellMarkdownRange(input.value, s0, e0, "bold");
              if (plan) {
                input.value = plan.nextCellMarkdown;
                autoResizeInput(input);
                commitValue(plan.nextCellMarkdown);
                input.setSelectionRange(plan.selectionFrom, plan.selectionTo);
                reportSelection();
              }
            }
            return;
          }
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            commitValue(input.value);
            emitTableSelection(view, null);
            emitEditorEvent(view, "lovismind:editor-save");
            return;
          }
          if (event.key === "Escape") {
            event.preventDefault();
            commitValue(input.value);
            emitTableSelection(view, null);
            const endPos = Math.min(view.state.doc.length, currentEnd());
            view.focus();
            view.dispatch({
              selection: { anchor: endPos },
              effects: [focusEffect.of(true), setInteractiveTable.of(null), setRawTable.of(null)],
            });
            return;
          }
          if (event.key === "Tab") {
            event.preventDefault();
            commitValue(input.value);
            emitTableSelection(view, null);
            const nextLinear = row * colCount + col + (event.shiftKey ? -1 : 1);
            if (nextLinear >= rowCount * colCount) {
              // Tab on the final cell appends a new row cleanly.
              dispatchMutation(insertTableRow(view.state.doc.toString(), s, currentEnd(), rowCount - 1));
              return;
            }
            if (nextLinear < 0) {
              view.focus();
              view.dispatch({
                selection: { anchor: s },
                effects: [focusEffect.of(true), setInteractiveTable.of(null)],
              });
              return;
            }
            const nr = Math.floor(nextLinear / colCount);
            const nc = nextLinear % colCount;
            view.dispatch({ effects: setInteractiveTable.of({ tableFrom: s, row: nr, col: nc }) });
            return;
          }
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            commitValue(input.value);
            emitTableSelection(view, null);
            if (row + 1 < rowCount) {
              view.dispatch({ effects: setInteractiveTable.of({ tableFrom: s, row: row + 1, col }) });
            } else {
              dispatchMutation(insertTableRow(view.state.doc.toString(), s, currentEnd(), row), row + 1, col);
            }
          }
        });
        const myRow = row;
        const myCol = col;
        const myInput = input;
        input.addEventListener("blur", (event) => {
          commitValue(myInput.value);
          const next = event.relatedTarget as Element | null;
          if (next?.closest("[data-annotation-format-bar]") || wrapper.contains(next)) return;
          emitTableSelection(view, null);
          window.requestAnimationFrame(() => {
            if (!wrapper.isConnected) return;
            const activeEl = document.activeElement;
            if (wrapper.contains(activeEl) || activeEl?.closest("[data-annotation-format-bar]")) return;
            const cur = view.state.field(liveMarkdown).interactiveTable;
            // Abort cleanup if user already switched directly to another cell or table.
            if (!cur || cur.tableFrom !== currentStart() || cur.row !== myRow || cur.col !== myCol) return;
            view.dispatch({ effects: setInteractiveTable.of(null) });
          });
        });

        requestAnimationFrame(() => {
          if (!input.isConnected) return;
          autoResizeInput(input);
          if (document.activeElement !== input) {
            input.focus({ preventScroll: true });
            const len = input.value.length;
            input.setSelectionRange(len, len);
          }
        });
      }
    }
  }

  updateDOM(dom: HTMLElement, view: EditorView) {
    const existingInput = dom.querySelector<HTMLTextAreaElement>(".annotation-table-input");
    const prevRow = Number(dom.dataset.activeRow);
    const prevCol = Number(dom.dataset.activeCol);
    const parsed = parseMarkdownTable(view.state.doc.toString(), this.start, this.end);
    const nextStructure = tableStructureSignature(parsed, this.activeCell);
    const sameStructure = Boolean(dom.dataset.tableStructure && dom.dataset.tableStructure === nextStructure);
    const sameCell = Boolean(
      existingInput &&
      this.activeCell &&
      prevRow === this.activeCell.row &&
      prevCol === this.activeCell.col &&
      sameStructure,
    );
    dom.dataset.activeRow = this.activeCell ? String(this.activeCell.row) : "";
    dom.dataset.activeCol = this.activeCell ? String(this.activeCell.col) : "";
    this.renderContent(dom, view, sameCell ? existingInput! : undefined);
    return true;
  }

  toDOM(view: EditorView) {
    const wrapper = document.createElement("div");
    wrapper.className = "table-wrap annotation-table-widget";
    wrapper.contentEditable = "false";
    wrapper.dataset.activeRow = this.activeCell ? String(this.activeCell.row) : "";
    wrapper.dataset.activeCol = this.activeCell ? String(this.activeCell.col) : "";
    this.renderContent(wrapper, view);

    wrapper.addEventListener("click", (event) => {
      if (event.button !== 0 || event.shiftKey) return;
      const target = event.target as Element | null;
      if (!target || target.closest(".annotation-table-tools, .annotation-table-input")) return;
      const cell = target.closest<HTMLElement>("th[data-row-index], td[data-row-index]");
      if (!cell) return;
      const row = Number(cell.dataset.rowIndex);
      const col = Number(cell.dataset.colIndex);
      if (!Number.isFinite(row) || !Number.isFinite(col)) return;
      const tableFrom = Number(wrapper.dataset.tableStart);
      event.preventDefault();
      event.stopPropagation();
      emitTableSelection(view, null);
      view.dispatch({
        effects: [setRawTable.of(null), setInteractiveTable.of({ tableFrom, row, col })],
      });
    });

    return wrapper;
  }

  ignoreEvent() { return true; }
}

function render(
  state: EditorState,
  tree: Root,
  focused: boolean,
  editing?: number,
  interactiveTable?: InteractiveTableState,
  rawTable?: number,
) {
  const doc = state.doc;
  const { from, to } = state.selection.main;
  const parts: Range<Decoration>[] = [];
  const atoms: Range<Decoration>[] = [];
  let active: number | undefined;
  let activeInteractive: InteractiveTableState | undefined;
  let activeRaw: number | undefined;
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
        const isInteractive = Boolean(interactiveTable && interactiveTable.tableFrom === a);
        const editingSource = focused && from < b && to > a;
        if (fullLines && isInteractive && interactiveTable) {
          activeInteractive = interactiveTable;
          const widget = new TableWidget(node, a, b, doc.sliceString(a, b), {
            row: interactiveTable.row,
            col: interactiveTable.col,
          });
          parts.push(Decoration.replace({ widget, block: true }).range(a, b));
          return;
        }
        if (fullLines && !editingSource) {
          const widget = new TableWidget(node, a, b, doc.sliceString(a, b), null);
          parts.push(Decoration.replace({ widget, block: true }).range(a, b));
          return;
        }
        if (editingSource) activeRaw = a;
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
  return {
    decorations: Decoration.set(parts, true),
    atoms: Decoration.set(atoms, true),
    editing: active,
    interactiveTable: activeInteractive,
    rawTable: activeRaw,
  };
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
    const editEff = transaction.effects.find(effect => effect.is(editFormula));
    const tableEff = transaction.effects.find(effect => effect.is(setInteractiveTable));
    const rawEff = transaction.effects.find(effect => effect.is(setRawTable));
    if (!transaction.docChanged && !transaction.selection && focused === previous.focused &&
        !editEff && !tableEff && !rawEff) return previous;
    const tree = transaction.docChanged ? parseAnnotation(transaction.newDoc.toString()) : previous.tree;
    const selection = transaction.newSelection.main;
    const editing = editEff ? (editEff.value ?? undefined) : (
      previous.editing != null && transaction.docChanged
        ? transaction.changes.mapPos(previous.editing, -1)
        : previous.editing
    );
    let interactiveTable = tableEff
      ? (tableEff.value ?? undefined)
      : previous.interactiveTable
        ? {
            ...previous.interactiveTable,
            tableFrom: transaction.docChanged
              ? transaction.changes.mapPos(previous.interactiveTable.tableFrom, -1)
              : previous.interactiveTable.tableFrom,
          }
        : undefined;
    // Moving CM selection directly while CM has focus leaves interactive table mode.
    if (!tableEff && transaction.selection && focused) interactiveTable = undefined;
    const rawTable = rawEff
      ? (rawEff.value ?? undefined)
      : previous.rawTable != null && transaction.docChanged
        ? transaction.changes.mapPos(previous.rawTable, -1)
        : previous.rawTable;
    if (!transaction.docChanged && editing == null && !interactiveTable && !tableEff && !rawEff &&
        !selection.empty && !transaction.startState.selection.main.empty && focused === previous.focused) return previous;
    return { tree, focused, ...render(transaction.state, tree, focused, editing, interactiveTable, rawTable) };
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
