"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView, drawSelection, keymap } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { formatChanges, formatRuns, formats, type AnnotationFormat } from "@/lib/annotation-format";
import { annotationPaste } from "@/lib/annotation-paste";
import { uiLabel } from "@/lib/ui-language";
import { liveMarkdown } from "./annotation-live-markdown";
import styles from "./reading-annotation-panel.module.css";

const labels = {
  large: uiLabel("放大字号", "Enlarge text"),
  bold: uiLabel("加粗", "Bold"),
  red: uiLabel("标红", "Red text"),
};

function selectedRuns(view: EditorView) {
  const { from, to } = view.state.selection.main;
  return formatRuns(view.state.field(liveMarkdown).tree, view.state.doc.toString(), from, to);
}

function format(view: EditorView, name: AnnotationFormat) {
  const changes = formatChanges(view.state.doc.toString(), selectedRuns(view), name);
  if (!changes.length) return false;
  const first = changes[0], last = changes[changes.length - 1];
  const set = view.state.changes(changes);
  const start = first.from + first.inner;
  const end = set.mapPos(last.from, -1) + last.inner + last.length;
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
  autoFocus: boolean;
  onFocus: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
};

export default function AnnotationEditor(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const controls = useRef<HTMLDivElement>(null);
  const current = useRef(props);
  current.current = props;
  const [bar, setBar] = useState<{ left: number; top: number; active: string[] }>();

  useLayoutEffect(() => {
    const container = host.current!;
    const panel = container.closest<HTMLElement>("[data-reading-annotation-panel]")!;
    let frame = 0;
    function position() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const view = editor.current;
        if (!view || (!view.hasFocus && !controls.current?.contains(document.activeElement))) return setBar(undefined);
        const { from, to, head, empty } = view.state.selection.main;
        if (empty) return setBar(undefined);
        const runs = selectedRuns(view);
        if (!runs.length) return setBar(undefined);
        const first = view.coordsAtPos(from, 1), last = view.coordsAtPos(to, -1);
        const edge = head === from ? first : last;
        if (!edge) return setBar(undefined);
        const bounds = panel.getBoundingClientRect(), field = container.getBoundingClientRect();
        if (edge.bottom < Math.max(field.top, bounds.top) || edge.top > Math.min(field.bottom, bounds.bottom)) return setBar(undefined);
        const sameLine = first && last && Math.abs(first.top - last.top) < 6;
        const x = sameLine ? (first.left + last.right) / 2 : edge.left;
        const above = (first && first.top >= Math.max(field.top, bounds.top + 52) ? first.top : edge.top) - bounds.top - 50;
        setBar({ left: Math.min(bounds.width - 72, Math.max(72, x - bounds.left)),
          top: above >= 4 ? above : Math.min(bounds.height - 48, edge.bottom - bounds.top + 6),
          active: formats.filter(name => runs.every(run => run.flags.includes(name[0]))) });
      });
    }
    const view = new EditorView({
      parent: container, doc: current.current.value,
      extensions: [
        EditorState.allowMultipleSelections.of(false), EditorView.lineWrapping, history(), drawSelection(), liveMarkdown,
        EditorView.contentAttributes.of({ role: "textbox", "aria-multiline": "true", spellcheck: "true",
          "aria-labelledby": current.current.label, "aria-describedby": current.current.counter }),
        EditorView.domEventHandlers({
          focus() { current.current.onFocus(); position(); },
          blur() { position(); },
          keydown(event) {
            if (event.isComposing || event.keyCode === 229) return false;
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              current.current.onSave();
              return true;
            }
            return false;
          },
          paste(event, view) {
            const data = event.clipboardData;
            if (!data) return false;
            const plain = data.getData("text/plain").replace(/\r\n?/g, "\n");
            const { from } = view.state.selection.main;
            const code = view.state.field(liveMarkdown).tree.children.some(node =>
              node.type === "code" && from >= (node.position?.start.offset ?? Infinity) && from <= (node.position?.end.offset ?? -1));
            const value = code ? plain : annotationPaste(plain, data.getData("text/html"));
            if (!value) return false;
            view.dispatch({ ...view.state.replaceSelection(value), userEvent: "input.paste", scrollIntoView: true });
            return true;
          },
        }),
        keymap.of([
          { key: "Mod-b", run: view => format(view, "bold") },
          { key: "Alt-F10", run: () => { controls.current?.querySelector("button")?.focus(); return !!controls.current; } },
          ...historyKeymap, ...defaultKeymap,
        ]),
        EditorView.updateListener.of(update => {
          if (update.docChanged) current.current.onChange(update.state.doc.toString());
          if (update.selectionSet || update.docChanged || update.geometryChanged || update.focusChanged) position();
        }),
      ],
    });
    editor.current = view;
    if (current.current.autoFocus && (document.activeElement === panel || panel.contains(document.activeElement) === false))
      view.focus();
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    panel.addEventListener("scroll", position, true);
    return () => {
      observer.disconnect();
      panel.removeEventListener("scroll", position, true);
      editor.current = null;
      view.destroy();
      cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    editor.current?.contentDOM.setAttribute("aria-invalid", String(props.invalid));
  }, [props.invalid]);

  return <>
    <div className={styles.textarea} aria-invalid={props.invalid} ref={host} />
    {bar && <div ref={controls} className={styles.formatBar} role="toolbar" {...uiLabel("文字格式", "Text formatting")}
      style={{ top: bar.top, left: bar.left }}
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
    </div>}
  </>;
}
