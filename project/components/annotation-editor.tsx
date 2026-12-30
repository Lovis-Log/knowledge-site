"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView, drawSelection, keymap, placeholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { formatChanges, formatRuns, formats, type AnnotationFormat } from "@/lib/annotation-format";
import { balanceStyleReplacement } from "@/lib/annotation-math";
import { annotationPaste } from "@/lib/annotation-paste";
import { uiLabel } from "@/lib/ui-language";
import { editAdjacentFormula, liveMarkdown } from "./annotation-live-markdown";
import { formulaSelection } from "./annotation-math-hit";
import styles from "./reading-annotation-panel.module.css";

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
  const [bar, setBar] = useState<{ left: number; top: number; active: string[]; width: number; height: number }>();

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
        if (!view || current.current.hidden || (!view.hasFocus && !controls.current?.contains(document.activeElement))) return setBar(undefined);
        const { from, to, head, empty } = view.state.selection.main;
        if (empty) return setBar(undefined);
        const runs = selectedRuns(view);
        if (!runs.length) return setBar(undefined);
        const first = view.coordsAtPos(from, 1);
        const last = view.coordsAtPos(to, -1);
        const panelRect = panel.getBoundingClientRect();
        const fieldRect = container.getBoundingClientRect();
        const bodyRect = body.getBoundingClientRect();
        const header = panel.querySelector("header");
        const footer = panel.querySelector("footer");
        const mobile = panel.hasAttribute("data-mobile");
        const barWidth = controls.current?.offsetWidth || (mobile ? 138 : 120);
        const barHeight = controls.current?.offsetHeight || (mobile ? 50 : 44);
        const panelTop = panelRect.top + panel.clientTop;
        const minTop = header ? Math.max(4, Math.round(header.getBoundingClientRect().bottom - panelTop + 4)) : 4;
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
        const active = formats.filter(name => runs.every(run => run.flags.includes(name[0])));
        setBar((previous) =>
          previous &&
          previous.left === placed.left &&
          previous.top === placed.top &&
          previous.width === barWidth &&
          previous.height === barHeight &&
          previous.active.length === active.length &&
          previous.active.every((flag, index) => flag === active[index])
            ? previous
            : { left: placed.left, top: placed.top, active, width: barWidth, height: barHeight },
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
                (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete")) {
              return replaceMathSelection(view, event.key.length === 1 ? event.key : "", event.key === "Delete");
            }
            return false;
          },
          beforeinput(event, view) {
            if (event.isComposing) return false;
            if (event.inputType === "insertText" && event.data) return replaceMathSelection(view, event.data);
            if (event.inputType.startsWith("delete")) return replaceMathSelection(view, "", event.inputType.endsWith("Forward"));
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
            // A pasted table must start on its own line, and any following
            // prose must not be interpreted as another table row.
            let inserted = value;
            if (!code && /^\|.*\|\n\|[ :|-]+\|/m.test(value)) {
              const before = view.state.sliceDoc(0, from);
              const after = view.state.sliceDoc(to);
              if (before && !before.endsWith("\n\n")) inserted = (before.endsWith("\n") ? "\n" : "\n\n") + inserted;
              if (after && !after.startsWith("\n\n")) inserted += after.startsWith("\n") ? "\n" : "\n\n";
            }
            view.dispatch({ ...view.state.replaceSelection(inserted), userEvent: "input.paste", scrollIntoView: true });
            return true;
          },
        }),
        keymap.of([
          { key: "F2", run: editAdjacentFormula },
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

  const toolbarNode = !props.hidden && bar && <div ref={controls} className={styles.formatBar} role="toolbar" {...uiLabel("文字格式", "Text formatting")}
    style={{ top: bar.top, left: bar.left }}
    onMouseDown={event => event.preventDefault()}
    onPointerDown={event => event.preventDefault()}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget) && !editor.current?.hasFocus) setBar(undefined);
    }}
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); editor.current?.focus(); }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
        const i = buttons.findIndex(button => button === document.activeElement);
        buttons[(i + (event.key === "ArrowLeft" ? 2 : 1)) % 3]?.focus();
        event.preventDefault();
      }
    }}>
    {formats.map(name => <button key={name} type="button" {...labels[name]} aria-pressed={bar.active.includes(name)}
      onClick={() => { if (editor.current) format(editor.current, name); }}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {name === "bold" ? <path strokeWidth="3" d="M7 12h8a4 4 0 0 0 0-8H7v16h9a4 4 0 0 0 0-8" /> :
          name === "large" ? <path d="M2 20 8.5 5 15 20M4.5 15h8M16 8l3-3 3 3M19 5v9" /> :
          <><path d="m6 16 6-13 6 13M8 12h8" /><path d="M4 21h16" stroke="var(--note-red)" strokeWidth="3" /></>}
      </svg>
    </button>)}
  </div>;

  return <>
    <div className={styles.textarea} aria-invalid={props.invalid} ref={host} />
    {toolbarNode && (panelRef.current ? createPortal(toolbarNode, panelRef.current) : toolbarNode)}
  </>;
}
