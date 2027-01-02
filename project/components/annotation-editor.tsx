"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView, drawSelection, keymap, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { formatChanges, formatRuns, formats, parseAnnotation, type AnnotationFormat } from "@/lib/annotation-format";
import { balanceStyleReplacement } from "@/lib/annotation-math";
import { annotationPaste } from "@/lib/annotation-paste";
import { uiLabel } from "@/lib/ui-language";
import {
  editAdjacentFormula,
  editFormula,
  findMathNodeAt,
  liveMarkdown,
  TABLE_SELECTION_EVENT,
  type MathNodeSpan,
  type TableSelectionDetail,
} from "./annotation-live-markdown";
import { formulaSelection } from "./annotation-math-hit";
import styles from "./reading-annotation-panel.module.css";

const MULTILINE_MATH_ENV =
  /\\\\|\\begin\{(?:aligned|align\*?|cases|dcases|rcases|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix|array|tabular|gather\*?|split|multline\*?|eqnarray\*?)\}/;

/**
 * External paste of a standalone single-line `$$tex$$` defaults to inline
 * `$tex$` for flexible flow; true multi-line environments keep block `$$...$$`.
 */
function normalizePastedSingleFormula(inserted: string, inTableLine: boolean): string {
  const trimmed = inserted.trim();
  const singleDisplay = /^\$\$([^\n$]+)\$\$$/.exec(trimmed);
  if (!singleDisplay) return inserted;
  const body = singleDisplay[1].trim();
  if (!body) return inserted;
  if (!inTableLine && MULTILINE_MATH_ENV.test(body)) return inserted;
  return `$${body}$`;
}

function isUnescapedDollarAt(doc: string, index: number): boolean {
  if (index < 0 || index >= doc.length || doc[index] !== "$") return false;
  let slashes = 0;
  for (let i = index - 1; i >= 0 && doc[i] === "\\"; i--) slashes++;
  return slashes % 2 === 0;
}

/**
 * Guard Backspace/Delete across parsed math delimiters (`$$|tex$$`, `$$tex|$$`,
 * `$|$`) and prevent deleting the sole space between two formulas from fusing
 * `$a$ $b$` into `$a$$b$`. Runs on both `keydown` and `beforeinput`.
 */
function guardMathDelimiterDelete(view: EditorView, forward: boolean): boolean {
  const { from, to, empty } = view.state.selection.main;
  if (!empty) return false;
  const doc = view.state.doc.toString();

  // 1. Inside a parsed math node (source-editing mode): protect delimiters.
  const math = findMathNodeAt(view.state, from, to);
  if (math) {
    const emptyBody = !math.tex.trim();
    if (!forward && from <= math.innerStart) {
      if (emptyBody) {
        view.dispatch({
          changes: { from: math.start, to: math.end, insert: "" },
          selection: { anchor: math.start },
          effects: editFormula.of(null),
          userEvent: "delete.backward",
        });
      } else {
        // Move caret cleanly outside before the opening `$` / `$$` without deleting it.
        view.dispatch({
          selection: { anchor: math.start },
          effects: editFormula.of(null),
          scrollIntoView: true,
        });
      }
      return true;
    }
    if (forward && from >= math.innerEnd) {
      if (emptyBody) {
        view.dispatch({
          changes: { from: math.start, to: math.end, insert: "" },
          selection: { anchor: math.start },
          effects: editFormula.of(null),
          userEvent: "delete.forward",
        });
      } else {
        view.dispatch({
          selection: { anchor: math.end },
          effects: editFormula.of(null),
          scrollIntoView: true,
        });
      }
      return true;
    }
  }

  // 2. Prevent deleting the sole space separating two adjacent formulas (`$a$ $b$`).
  if (!forward && from >= 2 && doc[from - 1] === " " &&
      isUnescapedDollarAt(doc, from - 2) && isUnescapedDollarAt(doc, from)) {
    view.dispatch({ selection: { anchor: from - 1 }, scrollIntoView: true });
    return true;
  }
  if (forward && from >= 1 && from + 1 < doc.length && doc[from] === " " &&
      isUnescapedDollarAt(doc, from - 1) && isUnescapedDollarAt(doc, from + 1)) {
    view.dispatch({ selection: { anchor: from + 1 }, scrollIntoView: true });
    return true;
  }
  return false;
}

/** Skip cleanly across multi-`$` delimiters so ArrowLeft/Right never parks between `$` and `$`. */
function stepAcrossMathDelimiter(view: EditorView, dir: -1 | 1): boolean {
  const { from, to, empty } = view.state.selection.main;
  if (!empty) return false;
  const math = findMathNodeAt(view.state, from, to);
  if (!math) return false;
  if (dir < 0 && from <= math.innerStart) {
    view.dispatch({ selection: { anchor: math.start }, effects: editFormula.of(null), scrollIntoView: true });
    return true;
  }
  if (dir > 0 && from >= math.innerEnd) {
    view.dispatch({ selection: { anchor: math.end }, effects: editFormula.of(null), scrollIntoView: true });
    return true;
  }
  return false;
}

function buildToggledFormula(doc: string, math: MathNodeSpan): { replacement: string; anchorOffset: number; expectedTex: string } | null {
  if (math.inTable) return null;
  const body = math.tex.trim();
  if (!body) return null;

  if (math.display) {
    const compact = body.replace(/\s*\r?\n\s*/g, " ");
    const replacement = `$${compact}$`;
    // Validate round-trip through the real parser so escaped symbols like `$$\text{\$5}$$`
    // are never corrupted by switching to single-dollar delimiters.
    const tree = parseAnnotation(replacement);
    const para = tree.children.length === 1 && tree.children[0].type === "paragraph" ? tree.children[0] : null;
    const only = para?.children.length === 1 ? para.children[0] : null;
    if (!only || only.type !== "inlineMath" || only.value.trim() !== compact) return null;
    return { replacement, anchorOffset: replacement.length, expectedTex: compact };
  }

  const before = doc.slice(0, math.start);
  const after = doc.slice(math.end);
  const lineBefore = before.slice(before.lastIndexOf("\n") + 1);
  const nextNewline = after.indexOf("\n");
  const lineAfter = nextNewline < 0 ? after : after.slice(0, nextNewline);
  const needLead = lineBefore.trim().length > 0 ? "\n" : "";
  const needTrail = lineAfter.trim().length > 0 ? "\n" : "";
  const candidate = `$$${body}$$`;
  const tree = parseAnnotation(candidate);
  const first = tree.children.length === 1 ? tree.children[0] : null;
  const mathNode = first?.type === "math"
    ? first
    : first?.type === "paragraph" && first.children.length === 1 && first.children[0].type === "inlineMath"
      ? first.children[0]
      : null;
  if (!mathNode || mathNode.value.trim() !== body) return null;
  const replacement = `${needLead}${candidate}${needTrail}`;
  return { replacement, anchorOffset: needLead.length + candidate.length, expectedTex: body };
}

function toggleFormulaDisplayMode(view: EditorView): boolean {
  const { from, to } = view.state.selection.main;
  const math = findMathNodeAt(view.state, from, to);
  if (!math) return false;
  const plan = buildToggledFormula(view.state.doc.toString(), math);
  if (!plan) return false;
  view.dispatch({
    changes: { from: math.start, to: math.end, insert: plan.replacement },
    selection: EditorSelection.cursor(math.start + plan.anchorOffset),
    effects: editFormula.of(null),
    userEvent: "input.format",
    scrollIntoView: true,
  });
  view.focus();
  return true;
}

export type RectLike = { left: number; right: number; top: number; bottom: number };

export type FormatBarLayoutInput = {
  first: RectLike | null;
  last: RectLike | null;
  headAtStart: boolean;
  panel: RectLike & { clientLeft: number; clientTop: number; clientWidth: number; clientHeight: number };
  clip: RectLike;
  footerTop: number | null;
  minTop?: number;
  barWidth: number;
  barHeight: number;
  mobile: boolean;
};

/**
 * Place the formatting toolbar inside the annotation panel's padding box so
 * nested positioned wrappers (`.editor`), scrolling containers, and panel
 * chrome cannot skew or clip its coordinates.
 */
export function computeFormatBarPosition({
  first,
  last,
  headAtStart,
  panel,
  clip,
  footerTop,
  minTop = 4,
  barWidth,
  barHeight,
  mobile,
}: FormatBarLayoutInput): { left: number; top: number } | null {
  const edge = headAtStart ? first : last;
  if (!edge) return null;
  const panelLeft = panel.left + panel.clientLeft;
  const panelTop = panel.top + panel.clientTop;
  const panelWidth = panel.clientWidth || (panel.right - panel.left);
  const panelHeight = panel.clientHeight || (panel.bottom - panel.top);
  const clipTop = Math.max(clip.top, panelTop);
  const clipBottom = Math.min(clip.bottom, panelTop + panelHeight);
  if (edge.bottom < clipTop || edge.top > clipBottom) return null;

  const firstHeight = first ? Math.max(1, first.bottom - first.top) : 0;
  const lastHeight = last ? Math.max(1, last.bottom - last.top) : 0;
  const overlap = first && last ? Math.min(first.bottom, last.bottom) - Math.max(first.top, last.top) : 0;
  const sameLine = Boolean(
    first &&
    last &&
    first.left <= last.right + 1 &&
    overlap >= Math.min(firstHeight, lastHeight) * 0.35,
  );

  const x = sameLine && first && last
    ? (first.left + last.right) / 2
    : (edge.left + edge.right) / 2;
  const margin = 8;
  const maxLeft = Math.max(margin, panelWidth - barWidth - margin);
  const left = Math.round(Math.min(maxLeft, Math.max(margin, x - panelLeft - barWidth / 2)));

  const floorTop = Math.max(4, minTop);
  const footerLimit = footerTop !== null
    ? footerTop - panelTop - barHeight - 6
    : panelHeight - barHeight - (mobile ? 60 : 52);
  const maxTop = Math.max(floorTop, Math.min(panelHeight - barHeight - 4, footerLimit));

  if (mobile) {
    const selBottom = Math.min(
      clipBottom,
      sameLine && first && last
        ? Math.max(first.bottom, last.bottom)
        : Math.max(first?.bottom ?? edge.bottom, last?.bottom ?? edge.bottom),
    );
    const top = Math.round(Math.min(maxTop, Math.max(floorTop, selBottom - panelTop + 28)));
    return { left, top };
  }

  const gap = 6;
  const anchorTop = sameLine && first && last
    ? Math.min(first.top, last.top)
    : (first && first.top >= Math.max(clipTop, panelTop + floorTop + barHeight + gap) ? first.top : edge.top);
  const anchorBottom = sameLine && first && last
    ? Math.max(first.bottom, last.bottom)
    : edge.bottom;
  const above = anchorTop - panelTop - barHeight - gap;
  const rawTop = above >= floorTop ? Math.min(maxTop, above) : Math.min(maxTop, anchorBottom - panelTop + gap);
  return { left, top: Math.round(Math.max(floorTop, rawTop)) };
}

const labels = {
  large: uiLabel("放大字号", "Enlarge text"),
  bold: uiLabel("加粗", "Bold"),
  red: uiLabel("标红", "Red text"),
};

function buildEditorPlaceholder() {
  const wrap = document.createElement("span");
  const zh = document.createElement("span");
  zh.dataset.uiBlock = "zh";
  zh.lang = "zh-CN";
  zh.textContent = "批注内容（支持 Markdown、表格与公式）";
  const en = document.createElement("span");
  en.dataset.uiBlock = "en";
  en.lang = "en";
  en.textContent = "Annotation (Markdown, tables and math)";
  wrap.append(zh, en);
  return wrap;
}

function selectedRuns(view: EditorView) {
  const { from, to } = view.state.selection.main;
  return formatRuns(view.state.field(liveMarkdown).tree, view.state.doc.toString(), from, to);
}

// The rendered widget is contenteditable=false. Commit a local replacement
// through CodeMirror so native typing cannot discard the surrounding formula.
function replaceMathSelection(view: EditorView, input: string, forward = false) {
  let { from, to, empty } = view.state.selection.main;
  let partial = false, mixed = false;
  let formulaStart = 0, formulaEnd = 0;
  view.state.field(liveMarkdown).atoms.between(from, to, (a, b, deco) => {
    if (!deco.spec.widget) return;
    if (from > a && to < b) {
      partial = true;
      formulaStart = a;
      formulaEnd = b;
    } else if ((from > a && from < b) || (to > a && to < b)) mixed = true;
  });
  if (mixed) {
    view.dispatch({ ...view.state.replaceSelection(input), userEvent: input ? "input.type" : "delete.selection" });
    return true;
  }
  if (!partial) return false;
  input = input.replace(/^\$(.*)\$$/, "$1");
  if (empty && !input) {
    const doc = view.state.doc.toString();
    const adjacent = forward ? Array.from(doc.slice(to))[0] : Array.from(doc.slice(0, from)).at(-1);
    if (!adjacent || /[{}$\\_^]/.test(adjacent)) return true;
    if (forward) to += adjacent.length;
    else from -= adjacent.length;
  }
  const script = from !== to && /[_^]/.test(view.state.sliceDoc(from - 1, from));
  const rawInsert = script ? "{" + input + "}" : input;
  const formula = view.state.sliceDoc(formulaStart, formulaEnd);
  const balanced = balanceStyleReplacement(formula, from - formulaStart, to - formulaStart, rawInsert);
  view.dispatch({
    changes: { from: formulaStart + balanced.from, to: formulaStart + balanced.to, insert: balanced.insert },
    selection: { anchor: formulaStart + balanced.cursor - Number(script) },
    userEvent: input ? "input.type" : "delete.selection",
  });
  return true;
}

function format(view: EditorView, name: AnnotationFormat) {
  const changes = formatChanges(view.state.doc.toString(), selectedRuns(view), name);
  if (!changes.length) return false;
  const first = changes[0], last = changes[changes.length - 1];
  const set = view.state.changes(changes);
  const docLength = set.newLength;
  const start = Math.max(0, Math.min(docLength, first.from + first.inner));
  let shift = 0;
  for (let i = 0; i < changes.length - 1; i++) {
    shift += changes[i].insert.length - (changes[i].to - changes[i].from);
  }
  const end = Math.max(start, Math.min(docLength, last.from + shift + last.inner + last.length));
  const backwards = view.state.selection.main.head === view.state.selection.main.from;
  view.dispatch({ changes: set, selection: EditorSelection.single(backwards ? end : start, backwards ? start : end),
    userEvent: "input.format" });
  view.focus();
  return true;
}

type Props = {
  value: string;
  label: string;
  counter: string;
  invalid: boolean;
  hidden?: boolean;
  autoFocus: boolean;
  onFocus: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
};

export default function AnnotationEditor(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const controls = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const repositionRef = useRef<() => void>(() => {});
  const current = useRef(props);
  current.current = props;
  const [bar, setBar] = useState<{
    left: number;
    top: number;
    active: string[];
    width: number;
    height: number;
    canFormatText: boolean;
    formula?: MathNodeSpan;
    tableCommit?: (name: AnnotationFormat) => void;
  }>();
  const tableSelectionRef = useRef<TableSelectionDetail | null>(null);

  useLayoutEffect(() => {
    const container = host.current!;
    const panel = container.closest<HTMLElement>("[data-reading-annotation-panel]")!;
    const body = container.closest<HTMLElement>("[data-reading-annotation-body]") ?? panel;
    panelRef.current = panel;
    let frame = 0;
    let pointer: number | undefined;
    let settle = 0;
    function hide() {
      window.clearTimeout(settle);
      settle = 0;
      cancelAnimationFrame(frame);
      setBar(undefined);
    }
    function beginSelection(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = event.pointerId;
      hide();
    }
    function endSelection(event: PointerEvent) {
      if (event.pointerId !== pointer) return;
      pointer = undefined;
      view.dom.removeAttribute("data-selecting-formula");
      if (event.type === "pointercancel") waitForSelection();
      else position();
    }
    function cancelSelection() {
      pointer = undefined;
      view.dom.removeAttribute("data-selecting-formula");
      hide();
    }
    // Native touch handles and repeated Shift+Arrow changes may arrive without
    // a pointer release in this editor. Match the reader's quiet interval.
    function waitForSelection() {
      hide();
      if (pointer === undefined) settle = window.setTimeout(() => {
        settle = 0;
        position();
      }, 55);
    }
    function position() {
      if (pointer !== undefined || settle) return;
      if (current.current.hidden) return setBar(undefined);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const view = editor.current;
        if (!view || current.current.hidden) return setBar(undefined);

        const panelRect = panel.getBoundingClientRect();
        const fieldRect = container.getBoundingClientRect();
        const bodyRect = body.getBoundingClientRect();
        const header = panel.querySelector("header");
        const footer = panel.querySelector("footer");
        const mobile = panel.hasAttribute("data-mobile");
        const panelTop = panelRect.top + panel.clientTop;
        const minTop = header ? Math.max(4, Math.round(header.getBoundingClientRect().bottom - panelTop + 4)) : 4;

        // 1. Active selection inside an interactive table cell gets direct toolbar formatting.
        const tableSel = tableSelectionRef.current;
        if (tableSel) {
          const barWidth = controls.current?.offsetWidth || (mobile ? 138 : 120);
          const barHeight = controls.current?.offsetHeight || (mobile ? 50 : 44);
          const placed = computeFormatBarPosition({
            first: tableSel.rect,
            last: tableSel.rect,
            headAtStart: false,
            panel: {
              left: panelRect.left, right: panelRect.right, top: panelRect.top, bottom: panelRect.bottom,
              clientLeft: panel.clientLeft, clientTop: panel.clientTop,
              clientWidth: panel.clientWidth, clientHeight: panel.clientHeight,
            },
            clip: {
              left: Math.max(fieldRect.left, bodyRect.left),
              right: Math.min(fieldRect.right, bodyRect.right),
              top: Math.max(fieldRect.top, bodyRect.top),
              bottom: Math.min(fieldRect.bottom, bodyRect.bottom),
            },
            footerTop: footer ? footer.getBoundingClientRect().top : null,
            minTop,
            barWidth,
            barHeight,
            mobile,
          });
          if (!placed) return setBar(undefined);
          setBar({
            left: placed.left,
            top: placed.top,
            active: tableSel.active,
            width: barWidth,
            height: barHeight,
            canFormatText: true,
            tableCommit: tableSel.commitFormat,
          });
          return;
        }

        if (!view.hasFocus && !controls.current?.contains(document.activeElement)) return setBar(undefined);
        const { from, to, head, empty } = view.state.selection.main;
        const runs = empty ? [] : selectedRuns(view);
        const activeFormula = findMathNodeAt(view.state, from, to);
        const canToggleFormula = Boolean(
          activeFormula && buildToggledFormula(view.state.doc.toString(), activeFormula),
        );
        if (!runs.length && !canToggleFormula) return setBar(undefined);

        const first = empty && activeFormula
          ? view.coordsAtPos(activeFormula.start, 1) ?? view.coordsAtPos(from, 1)
          : view.coordsAtPos(from, 1);
        const last = empty && activeFormula
          ? view.coordsAtPos(activeFormula.end, -1) ?? view.coordsAtPos(to, -1)
          : view.coordsAtPos(to, -1);
        const defaultWidth = (runs.length ? (mobile ? 138 : 120) : 0) + (canToggleFormula ? 52 : 0);
        const barWidth = controls.current?.offsetWidth || defaultWidth;
        const barHeight = controls.current?.offsetHeight || (mobile ? 50 : 44);
        const placed = computeFormatBarPosition({
          first,
          last,
          headAtStart: head === from,
          panel: {
            left: panelRect.left,
            right: panelRect.right,
            top: panelRect.top,
            bottom: panelRect.bottom,
            clientLeft: panel.clientLeft,
            clientTop: panel.clientTop,
            clientWidth: panel.clientWidth,
            clientHeight: panel.clientHeight,
          },
          clip: {
            left: Math.max(fieldRect.left, bodyRect.left),
            right: Math.min(fieldRect.right, bodyRect.right),
            top: Math.max(fieldRect.top, bodyRect.top),
            bottom: Math.min(fieldRect.bottom, bodyRect.bottom),
          },
          footerTop: footer ? footer.getBoundingClientRect().top : null,
          minTop,
          barWidth,
          barHeight,
          mobile,
        });
        if (!placed) return setBar(undefined);
        const active = runs.length ? formats.filter(name => runs.every(run => run.flags.includes(name[0]))) : [];
        const formula = canToggleFormula ? activeFormula! : undefined;
        setBar((previous) =>
          previous &&
          previous.left === placed.left &&
          previous.top === placed.top &&
          previous.width === barWidth &&
          previous.height === barHeight &&
          previous.canFormatText === (runs.length > 0) &&
          previous.tableCommit === undefined &&
          previous.formula?.start === formula?.start &&
          previous.formula?.end === formula?.end &&
          previous.formula?.tex === formula?.tex &&
          previous.formula?.display === formula?.display &&
          previous.active.length === active.length &&
          previous.active.every((flag, index) => flag === active[index])
            ? previous
            : {
                left: placed.left,
                top: placed.top,
                active,
                width: barWidth,
                height: barHeight,
                canFormatText: runs.length > 0,
                formula,
              },
        );
      });
    }
    repositionRef.current = position;
    const view = new EditorView({
      parent: container, doc: current.current.value,
      extensions: [
        EditorState.allowMultipleSelections.of(false), EditorView.lineWrapping, history(), drawSelection(),
        placeholder(buildEditorPlaceholder), liveMarkdown,
        EditorView.contentAttributes.of({ role: "textbox", "aria-multiline": "true", spellcheck: "true",
          "aria-labelledby": current.current.label, "aria-describedby": current.current.counter,
          "aria-keyshortcuts": "F2 Alt+F10" }),
        EditorView.domEventHandlers({
          focus() { current.current.onFocus(); position(); },
          blur() { position(); },
          keydown(event, view) {
            if (event.isComposing || event.keyCode === 229) return false;
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              current.current.onSave();
              return true;
            }
            if (!event.ctrlKey && !event.metaKey && !event.altKey &&
                (event.key === "Backspace" || event.key === "Delete")) {
              if (guardMathDelimiterDelete(view, event.key === "Delete")) return true;
            }
            if (!event.ctrlKey && !event.metaKey && !event.altKey &&
                (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete")) {
              return replaceMathSelection(view, event.key.length === 1 ? event.key : "", event.key === "Delete");
            }
            return false;
          },
          beforeinput(event, view) {
            if (event.isComposing) return false;
            if (event.inputType === "insertText" && event.data) return replaceMathSelection(view, event.data);
            if (event.inputType.startsWith("delete")) {
              const forward = event.inputType.endsWith("Forward");
              if (guardMathDelimiterDelete(view, forward)) return true;
              return replaceMathSelection(view, "", forward);
            }
            return false;
          },
          paste(event, view) {
            const data = event.clipboardData;
            if (!data) return false;
            const plain = data.getData("text/plain").replace(/\r\n?/g, "\n");
            if (plain && !plain.includes("\n") && replaceMathSelection(view, plain)) return true;
            const { from, to } = view.state.selection.main;
            const code = view.state.field(liveMarkdown).tree.children.some(node =>
              node.type === "code" && from >= (node.position?.start.offset ?? Infinity) && from <= (node.position?.end.offset ?? -1));
            const value = code ? plain : annotationPaste(plain, data.getData("text/html"));
            if (!value) return false;
            const lineText = view.state.doc.lineAt(from).text;
            const inTableLine = /^\s*\|.*\|\s*$/.test(lineText);
            let inserted = code ? value : normalizePastedSingleFormula(value, inTableLine);
            // A pasted table must start on its own line, and any following
            // prose must not be interpreted as another table row.
            if (!code && /^\|.*\|\n\|[ :|-]+\|/m.test(inserted)) {
              const before = view.state.sliceDoc(0, from);
              const after = view.state.sliceDoc(to);
              if (before && !before.endsWith("\n\n")) inserted = (before.endsWith("\n") ? "\n" : "\n\n") + inserted;
              if (after && !after.startsWith("\n\n")) inserted += after.startsWith("\n") ? "\n" : "\n\n";
            } else if (!code && inserted.startsWith("$") && inserted.endsWith("$")) {
              // Keep adjacent pasted formulas cleanly separated so `$` delimiters never collide.
              const doc = view.state.doc.toString();
              const isDisplayPaste = inserted.startsWith("$$");
              if (isUnescapedDollarAt(doc, from - 1)) {
                inserted = (isDisplayPaste ? "\n" : " ") + inserted;
              }
              if (isUnescapedDollarAt(doc, to)) {
                inserted = inserted + (isDisplayPaste ? "\n" : " ");
              }
            }
            view.dispatch({ ...view.state.replaceSelection(inserted), userEvent: "input.paste", scrollIntoView: true });
            return true;
          },
        }),
        keymap.of([
          { key: "F2", run: editAdjacentFormula },
          { key: "ArrowLeft", run: view => stepAcrossMathDelimiter(view, -1) },
          { key: "ArrowRight", run: view => stepAcrossMathDelimiter(view, 1) },
          { key: "Mod-b", run: view => format(view, "bold") },
          { key: "Alt-F10", run: () => { controls.current?.querySelector("button")?.focus(); return !!controls.current; } },
          ...historyKeymap, ...defaultKeymap,
        ]),
        EditorView.updateListener.of(update => {
          if (update.selectionSet || update.docChanged || update.viewportChanged || update.focusChanged)
            paint?.update();
          if (update.docChanged) current.current.onChange(update.state.doc.toString());
          if (pointer !== undefined) return;
          if (update.selectionSet && !update.docChanged && !update.state.selection.main.empty) waitForSelection();
          else if (update.selectionSet || update.docChanged || update.geometryChanged || update.focusChanged) position();
        }),
      ],
    });
    const paint = formulaSelection(view);
    editor.current = view;
    if (current.current.autoFocus && (document.activeElement === panel || panel.contains(document.activeElement) === false))
      view.focus();
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    observer.observe(container);
    const onTableSelection = (event: Event) => {
      tableSelectionRef.current = (event as CustomEvent<TableSelectionDetail | null>).detail ?? null;
      position();
    };
    const onEditorSave = () => current.current.onSave();
    container.addEventListener(TABLE_SELECTION_EVENT, onTableSelection);
    container.addEventListener("lovismind:editor-save", onEditorSave);
    container.addEventListener("pointerdown", beginSelection, true);
    document.addEventListener("pointerup", endSelection, true);
    document.addEventListener("pointercancel", endSelection, true);
    window.addEventListener("blur", cancelSelection);
    window.addEventListener("resize", position, { passive: true });
    window.visualViewport?.addEventListener("resize", position);
    window.visualViewport?.addEventListener("scroll", position);
    panel.addEventListener("scroll", position, true);
    panel.addEventListener("toggle", position, true);
    return () => {
      observer.disconnect();
      container.removeEventListener(TABLE_SELECTION_EVENT, onTableSelection);
      container.removeEventListener("lovismind:editor-save", onEditorSave);
      container.removeEventListener("pointerdown", beginSelection, true);
      document.removeEventListener("pointerup", endSelection, true);
      document.removeEventListener("pointercancel", endSelection, true);
      window.removeEventListener("blur", cancelSelection);
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("scroll", position);
      panel.removeEventListener("scroll", position, true);
      panel.removeEventListener("toggle", position, true);
      panelRef.current = null;
      repositionRef.current = () => {};
      editor.current = null;
      paint.clear();
      view.destroy();
      window.clearTimeout(settle);
      cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    editor.current?.contentDOM.setAttribute("aria-invalid", String(props.invalid));
  }, [props.invalid]);

  useLayoutEffect(() => {
    if (props.hidden) setBar(undefined);
  }, [props.hidden]);

  useLayoutEffect(() => {
    const view = editor.current;
    if (!view || view.state.doc.toString() === props.value) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: props.value } });
  }, [props.value]);

  useLayoutEffect(() => {
    if (!bar || !controls.current) return;
    const measuredW = controls.current.offsetWidth;
    const measuredH = controls.current.offsetHeight;
    if ((measuredW > 0 && measuredW !== bar.width) || (measuredH > 0 && measuredH !== bar.height)) {
      repositionRef.current();
    }
  }, [bar]);

  const toolbarNode = !props.hidden && bar && <div ref={controls} className={styles.formatBar} data-annotation-format-bar="" role="toolbar" {...uiLabel("文字格式", "Text formatting")}
    style={{ top: bar.top, left: bar.left }}
    onMouseDown={event => event.preventDefault()}
    onPointerDown={event => event.preventDefault()}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget) && !editor.current?.hasFocus && !tableSelectionRef.current) setBar(undefined);
    }}
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); editor.current?.focus(); }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
        if (!buttons.length) return;
        const i = buttons.findIndex(button => button === document.activeElement);
        const step = event.key === "ArrowLeft" ? buttons.length - 1 : 1;
        buttons[(Math.max(0, i) + step) % buttons.length]?.focus();
        event.preventDefault();
      }
    }}>
    {bar.canFormatText && formats.map(name => <button key={name} type="button" {...labels[name]} aria-pressed={bar.active.includes(name)}
      onClick={() => {
        if (bar.tableCommit) bar.tableCommit(name);
        else if (editor.current) format(editor.current, name);
      }}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {name === "bold" ? <path strokeWidth="3" d="M7 12h8a4 4 0 0 0 0-8H7v16h9a4 4 0 0 0 0-8" /> :
          name === "large" ? <path d="M2 20 8.5 5 15 20M4.5 15h8M16 8l3-3 3 3M19 5v9" /> :
          <><path d="m6 16 6-13 6 13M8 12h8" /><path d="M4 21h16" stroke="var(--note-red)" strokeWidth="3" /></>}
      </svg>
    </button>)}
    {bar.canFormatText && bar.formula && <span className={styles.formatDivider} aria-hidden="true" />}
    {bar.formula && <button type="button" className={styles.formatModeBtn}
      aria-pressed={bar.formula.display}
      {...(bar.formula.display
        ? uiLabel("转为行内公式", "Switch to inline math")
        : uiLabel("转为居中公式", "Switch to centered display math"))}
      onClick={() => {
        if (editor.current) toggleFormulaDisplayMode(editor.current);
      }}>
      {bar.formula.display ? "$" : "$$"}
    </button>}
  </div>;

  return <>
    <div className={styles.textarea} aria-invalid={props.invalid} ref={host} />
    {toolbarNode && (panelRef.current ? createPortal(toolbarNode, panelRef.current) : toolbarNode)}
  </>;
}
