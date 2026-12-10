"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { annotationExcerpt, createAnnotationAnchor, indexAnnotations, resolveAnnotation, type AnnotationIndex } from "@/lib/reading-annotation-anchor";
import { annotationEntries, useReadingAnnotations } from "@/lib/reading-annotations-client";
import { annotationMarkdownLimit, type NewAnnotation } from "@/lib/reading-annotation-types";
import type { HighlightView } from "@/lib/reading-state-types";
import { setLanguage } from "./language-toggle";
import { setReadingView } from "./reading-toolbar";
import type { AnnotationLocation } from "./reading-annotation-marks";

type Draft = {
  selection: NewAnnotation;
  markdown: string;
  title: string;
  editing: boolean;
  baseRevision?: number;
};
type Panel = { mode: "list"; id?: string } | { mode: "edit"; draft: Draft };
const encoder = new TextEncoder();

function rangeElement(range: Range) {
  const node = range.startContainer;
  return node instanceof Element ? node : node.parentElement;
}

function fullExcerpt(ranges: readonly Range[]) {
  let lastBlock: Element | null | undefined;
  return ranges.map((range) => {
    const element = rangeElement(range);
    const block = element?.closest("p,li,dt,dd,td,th,pre,blockquote,h1,h2,h3,h4,h5,h6,.katex-display");
    const separator = lastBlock && block !== lastBlock ? "\n" : "";
    lastBlock = block;
    return separator + range.toString();
  }).join("").trim();
}

export function useChapterAnnotations(root: RefObject<HTMLDivElement | null>, account: string | undefined,
  book: string, chapter: string, revision: number) {
  const sync = useReadingAnnotations(account, book, chapter);
  const entries = useMemo(() => annotationEntries(sync), [sync.notes, sync.writes, sync.auth]);
  const [panel, setPanel] = useState<Panel>();
  const [editorNotice, setEditorNotice] = useState<"limit" | "error">();
  const [reveal, setReveal] = useState(0);
  const [locations, setLocations] = useState<AnnotationLocation[]>([]);
  const [selectionTooLong, setSelectionTooLong] = useState(false);
  const entryButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const indexes = useRef(new WeakMap<HTMLElement, AnnotationIndex>());
  const draft = panel?.mode === "edit" ? panel.draft : undefined;
  const selection = draft?.selection;
  const selectedId = panel?.mode === "list" ? panel.id : draft?.editing ? draft.selection.id : undefined;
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

  const located = useMemo(() => new Map(locations.map(({ id, ranges }) => [id, ranges])), [locations]);
  const items = useMemo(() => {
    const order = new Map(Array.from(root.current?.querySelectorAll<HTMLElement>("[data-highlight-view]") ?? [],
      (element, index) => [element.dataset.highlightView, index]));
    return [...entries.values()].filter(({ deleting }) => !deleting).sort(({ note: a }, { note: b }) => {
      const byView = (order.get(a.anchor.view) ?? Infinity) - (order.get(b.anchor.view) ?? Infinity);
      if (byView) return byView;
      const first = located.get(a.id)?.[0];
      const second = located.get(b.id)?.[0];
      if (first && second) return first.compareBoundaryPoints(Range.START_TO_START, second) || a.createdAt - b.createdAt;
      if (first || second) return first ? -1 : 1;
      return a.anchor.start - b.anchor.start || a.createdAt - b.createdAt;
    }).map(({ note, status }) => {
      const ranges = located.get(note.id);
      const excerpt = ranges && (!note.excerpt || note.excerpt.length >= 1000)
        ? fullExcerpt(ranges) || note.excerpt : note.excerpt;
      return { id: note.id, title: note.title, excerpt, view: note.anchor.view, createdAt: note.createdAt, located: Boolean(ranges), status };
    });
  }, [entries, located, root]);
  const activeItem = items.find((item) => item.id === selectedId);
  const activeRanges = located.get(selection?.id ?? selectedId ?? "");
  const original = useMemo(() => activeRanges && annotationExcerpt(activeRanges), [activeRanges]);

  function open(ids: string[] | undefined, trigger: HTMLElement | null) {
    if (disabled || draft) return false;
    opener.current = trigger ?? entryButton.current;
    setEditorNotice(undefined);
    setSelectionTooLong(false);
    setPanel({ mode: "list", id: items.find(({ id }) => ids?.includes(id))?.id });
    setReveal((value) => value + 1);
    return true;
  }

  function close(restoreFocus = true) {
    setPanel(undefined);
    setEditorNotice(undefined);
    if (restoreFocus) requestAnimationFrame(() => {
      const target = opener.current?.isConnected ? opener.current : entryButton.current;
      target?.focus({ preventScroll: true });
    });
  }

  function start(element: HTMLElement, view: HighlightView, range: Range, excerpt: string, trigger: HTMLElement | null) {
    if (disabled || draft) return false;
    const anchored = createAnnotationAnchor(indexOf(element), view, range, excerpt);
    if (!anchored) {
      setSelectionTooLong(true);
      return false;
    }
    opener.current = trigger ?? entryButton.current;
    setSelectionTooLong(false);
    setEditorNotice(undefined);
    const selection: NewAnnotation = { ...anchored, id: crypto.randomUUID(), markdown: "" };
    setPanel({ mode: "edit", draft: { selection, markdown: "", title: "", editing: false } });
    return true;
  }

  function edit() {
    if (!selected || selected.status === "pending") return;
    setEditorNotice(undefined);
    setPanel({ mode: "edit", draft: {
      selection: selected.note, markdown: selected.note.markdown, title: selected.note.title ?? "", editing: true,
      baseRevision: selected.remote?.revision,
    } });
  }

  function goTo(mobile: boolean) {
    if (!selected) return;
    const range = located.get(selected.note.id)?.[0];
    const element = range && rangeElement(range);
    if (!range || !element?.isConnected) return;
    const view = selected.note.anchor.view;
    if (view === "translation") setReadingView("translation");
    else {
      if (document.documentElement.dataset.readingView === "translation") setReadingView("notes");
      if (element.closest("[data-lang-block]")) setLanguage(view);
    }
    if (mobile) close(false);
    requestAnimationFrame(() => {
      const display = element.closest(".katex-display");
      const box = display?.getBoundingClientRect() ?? range.getClientRects()[0] ?? element.getBoundingClientRect();
      const header = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
      const offset = Math.max(header, 0) + Math.min(100, window.innerHeight * 0.12);
      window.scrollTo({ top: window.scrollY + box.top - offset });
    });
  }

  function save() {
    if (!draft || disabled) return;
    const { selection, editing, baseRevision } = draft;
    const markdown = draft.markdown.trim();
    const title = draft.title.trim();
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
      action: "update" as const, id, revision: previousRevision, markdown, title,
    } : {
      action: "create" as const,
      annotation: { id, anchor: selection.anchor, excerpt: selection.excerpt, sourceVersion: selection.sourceVersion, markdown, title },
    };
    if (!sync.save(change, remote)) {
      setEditorNotice("error");
      return;
    }
    if (id !== selection.id) sync.discard(selection.id);
    setEditorNotice(undefined);
    setPanel({ mode: "list", id });
    setReveal((value) => value + 1);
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
    entryButton, disabled, authExpired: sync.auth, locations, selectionTooLong,
    opened: Boolean(panel && !disabled),
    open, start,
    resetIndexes: () => { indexes.current = new WeakMap(); },
    clearSelectionNotice: () => setSelectionTooLong(false),
    panel: panel && !disabled ? {
      mode: panel.mode,
      items,
      reveal,
      original,
      selected: selected && activeItem && { ...activeItem, markdown: selected.note.markdown },
      draft: draft && { excerpt: activeItem?.excerpt ?? (draft.selection.excerpt.length >= 1000
        ? fullExcerpt(located.get(draft.selection.id) ?? []) || draft.selection.excerpt : draft.selection.excerpt),
      markdown: draft.markdown, title: draft.title, editing: draft.editing },
      notice: editorNotice ?? selected?.status ?? (items.some((item) => item.status === "pending") ? "pending" as const :
        sync.failed ? "error" as const : !sync.loaded ? "loading" as const : undefined),
      onSelect: (id: string) => { setEditorNotice(undefined); setPanel({ mode: "list", id: id === selectedId ? undefined : id }); },
      onEdit: edit,
      onDelete: remove,
      onGoTo: goTo,
      onChange: (markdown: string) => {
        if (!draft) return;
        setEditorNotice(undefined);
        setPanel((current) => current?.mode === "edit" ? { mode: "edit", draft: { ...current.draft, markdown } } : current);
      },
      onTitleChange: (title: string) => {
        setPanel((current) => current?.mode === "edit" ? { mode: "edit", draft: { ...current.draft, title } } : current);
      },
      onSave: save,
      onCancel: () => {
        if (draft?.editing) {
          setPanel({ mode: "list", id: draft.selection.id });
          setEditorNotice(undefined);
          setReveal((value) => value + 1);
        } else close();
      },
      onClose: () => close(),
      onRetry: sync.retry,
    } : undefined,
  };
}
