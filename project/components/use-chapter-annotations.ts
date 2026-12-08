"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createAnnotationAnchor, indexAnnotations, resolveAnnotation, type AnnotationIndex } from "@/lib/reading-annotation-anchor";
import { annotationEntries, useReadingAnnotations } from "@/lib/reading-annotations-client";
import { annotationMarkdownLimit, type NewAnnotation } from "@/lib/reading-annotation-types";
import type { HighlightView } from "@/lib/reading-state-types";
import type { AnnotationLocation } from "./reading-annotation-marks";

type Draft = {
  selection: NewAnnotation;
  markdown: string;
  editing: boolean;
  baseRevision?: number;
};
type Panel = { mode: "list"; ids?: string[] } | { mode: "read"; id: string } | { mode: "edit"; draft: Draft };
const encoder = new TextEncoder();

export function useChapterAnnotations(root: RefObject<HTMLDivElement | null>, account: string | undefined,
  book: string, chapter: string, revision: number) {
  const sync = useReadingAnnotations(account, book, chapter);
  const entries = useMemo(() => annotationEntries(sync), [sync.notes, sync.writes, sync.auth]);
  const [panel, setPanel] = useState<Panel>();
  const [editorNotice, setEditorNotice] = useState<"limit" | "error">();
  const [locations, setLocations] = useState<AnnotationLocation[]>([]);
  const [selectionTooLong, setSelectionTooLong] = useState(false);
  const entryButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const indexes = useRef(new WeakMap<HTMLElement, AnnotationIndex>());
  const draft = panel?.mode === "edit" ? panel.draft : undefined;
  const selection = draft?.selection;
  const selectedId = panel?.mode === "read" ? panel.id : draft?.editing ? draft.selection.id : undefined;
  const selected = selectedId ? entries.get(selectedId) : undefined;
  const disabled = !account || sync.auth;

  const indexOf = useCallback((element: HTMLElement) => {
    let index = indexes.current.get(element);
    if (!index) {
      index = indexAnnotations(element);
      indexes.current.set(element, index);
    }
    return index;
  }, []);

  useLayoutEffect(() => {
    const locations: AnnotationLocation[] = [];
    for (const element of root.current?.querySelectorAll<HTMLElement>("[data-highlight-view]") ?? []) {
      const view = element.dataset.highlightView;
      for (const { note, deleting } of entries.values()) {
        if (note.anchor.view !== view || deleting) continue;
        const ranges = resolveAnnotation(indexOf(element), note);
        if (ranges.length) locations.push({ id: note.id, ranges });
      }
      if (selection && selection.anchor.view === view && !entries.has(selection.id)) {
        const ranges = resolveAnnotation(indexOf(element), selection);
        if (ranges.length) locations.push({ id: selection.id, ranges, draft: true });
      }
    }
    setLocations(locations);
  }, [root, entries, selection, indexOf, revision]);

  const located = new Set(locations.map(({ id }) => id));
  const items = [...entries.values()].sort((a, b) => a.note.anchor.view.localeCompare(b.note.anchor.view) ||
    a.note.anchor.start - b.note.anchor.start || a.note.createdAt - b.note.createdAt);
  const toItem = ({ note, status }: typeof items[number]) => ({
    id: note.id, excerpt: note.excerpt, view: note.anchor.view, located: located.has(note.id), status,
  });

  function allowDiscard() {
    if (!draft || draft.markdown === draft.selection.markdown) return true;
    return window.confirm(document.documentElement.dataset.uiLang === "zh"
      ? "舍弃尚未保存的批注改动？" : "Discard unsaved annotation changes?");
  }

  function open(ids: string[] | undefined, trigger: HTMLElement | null) {
    if (disabled || !allowDiscard()) return false;
    opener.current = trigger ?? entryButton.current;
    setEditorNotice(undefined);
    setSelectionTooLong(false);
    const available = ids?.filter((id) => entries.has(id));
    setPanel(available?.length === 1 ? { mode: "read", id: available[0] } : { mode: "list", ids: available });
    return true;
  }

  function close() {
    if (!allowDiscard()) return;
    setPanel(undefined);
    setEditorNotice(undefined);
    requestAnimationFrame(() => {
      const target = opener.current?.isConnected ? opener.current : entryButton.current;
      target?.focus({ preventScroll: true });
    });
  }

  function start(element: HTMLElement, view: HighlightView, range: Range, excerpt: string, trigger: HTMLElement | null) {
    if (disabled || !allowDiscard()) return false;
    const anchored = createAnnotationAnchor(indexOf(element), view, range, excerpt);
    if (!anchored) {
      setSelectionTooLong(true);
      return false;
    }
    opener.current = trigger ?? entryButton.current;
    setSelectionTooLong(false);
    setEditorNotice(undefined);
    const selection: NewAnnotation = { ...anchored, id: crypto.randomUUID(), markdown: "" };
    setPanel({ mode: "edit", draft: { selection, markdown: "", editing: false } });
    return true;
  }

  function edit() {
    if (!selected || selected.status === "pending") return;
    setEditorNotice(undefined);
    setPanel({ mode: "edit", draft: {
      selection: selected.note, markdown: selected.note.markdown, editing: true,
      baseRevision: selected.remote?.revision,
    } });
  }

  function save() {
    if (!draft || disabled) return;
    const { selection, editing, baseRevision } = draft;
    const markdown = draft.markdown.trim();
    if (!markdown || encoder.encode(markdown).length > annotationMarkdownLimit) {
      setEditorNotice("limit");
      return;
    }
    const entry = entries.get(selection.id);
    const remote = entry?.remote;
    const previousRevision = baseRevision ?? ("revision" in selection ? Number(selection.revision) : 0);
    // Recover a rejected local create, or copy a conflicting edit whose server
    // row was deleted. A fresh id cannot revive a tombstone.
    const id = !remote && previousRevision > 0 ? crypto.randomUUID() : selection.id;
    const change = remote && editing ? {
      action: "update" as const, id, revision: previousRevision, markdown,
    } : {
      action: "create" as const,
      annotation: { id, anchor: selection.anchor, excerpt: selection.excerpt, sourceVersion: selection.sourceVersion, markdown },
    };
    if (!sync.save(change, remote)) {
      setEditorNotice("error");
      return;
    }
    if (id !== selection.id) sync.discard(selection.id);
    setEditorNotice(undefined);
    setPanel({ mode: "read", id });
  }

  function remove() {
    if (!selected || selected.status === "pending") return;
    if (!selected.remote) sync.discard(selected.note.id);
    else if (!sync.save({ action: "delete", id: selected.remote.id, revision: selected.remote.revision }, selected.remote)) {
      setEditorNotice("error");
      return;
    }
    setEditorNotice(undefined);
    setPanel({ mode: "list" });
  }

  return {
    entryButton, disabled, authExpired: sync.auth, count: items.length, locations, selectionTooLong,
    opened: Boolean(panel && !disabled),
    open, start,
    resetIndexes: () => { indexes.current = new WeakMap(); },
    clearSelectionNotice: () => setSelectionTooLong(false),
    panel: panel && !disabled ? {
      mode: panel.mode === "read" && !selected ? "list" as const : panel.mode,
      items: (panel.mode === "list" && panel.ids?.length
        ? items.filter(({ note }) => panel.ids!.includes(note.id)) : items).map(toItem),
      selected: selected && { ...toItem(selected), markdown: selected.note.markdown },
      draft: draft && { excerpt: draft.selection.excerpt, markdown: draft.markdown, editing: draft.editing },
      notice: editorNotice ?? selected?.status ?? (items.some((item) => item.status === "pending") ? "pending" as const :
        sync.failed ? "error" as const : !sync.loaded ? "loading" as const : undefined),
      onSelect: (id: string) => setPanel({ mode: "read", id }),
      onEdit: edit,
      onDelete: remove,
      onChange: (markdown: string) => {
        if (!draft) return;
        setEditorNotice(undefined);
        setPanel({ mode: "edit", draft: { ...draft, markdown } });
      },
      onSave: save,
      onList: () => { if (allowDiscard()) { setPanel({ mode: "list" }); setEditorNotice(undefined); } },
      onClose: close,
      onRetry: sync.retry,
    } : undefined,
  };
}
