"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { annotationExcerpt, createAnnotationAnchor, indexAnnotations, resolveAnnotation, type AnnotationIndex } from "@/lib/reading-annotation-anchor";
import { annotationEntries, useReadingAnnotations } from "@/lib/reading-annotations-client";
import { annotationMarkdownLimit, type NewAnnotation } from "@/lib/reading-annotation-types";
import { smartScroll } from "@/lib/reading-scroll";
import type { HighlightView } from "@/lib/reading-state-types";
import { setLanguage } from "./language-toggle";
import { setReadingView } from "./reading-toolbar";
import type { AnnotationLocation } from "./reading-annotation-marks";

type Draft = {
  editor: string;
  selection: NewAnnotation;
  markdown: string;
  title: string;
  editing: boolean;
  baseRevision?: number;
  listIds?: readonly string[];
};
type Panel = { mode: "list"; ids: string[]; active?: string } | { mode: "edit"; draft: Draft };
const encoder = new TextEncoder();
const autosaveKey = (account: string) => "shufang:annotation-autosave:" + account;
const noOpenIds: readonly string[] = [];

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
  const [autosave, setAutosave] = useState(true);
  const lastWrite = useRef<{ editor: string; markdown: string; title: string }>(undefined);
  useLayoutEffect(() => {
    try { setAutosave(!account || localStorage.getItem(autosaveKey(account)) !== "off"); }
    catch { setAutosave(true); }
  }, [account]);
  const [reveal, setReveal] = useState(0);
  const [locations, setLocations] = useState<AnnotationLocation[]>([]);
  const [selectionTooLong, setSelectionTooLong] = useState(false);
  const entryButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const indexes = useRef(new WeakMap<HTMLElement, AnnotationIndex>());
  const locationKey = useRef("");
  const draft = panel?.mode === "edit" ? panel.draft : undefined;
  const selection = draft?.selection;
  const editingId = draft?.editing ? draft.selection.id : undefined;
  const openIds = panel?.mode === "list" ? panel.ids : noOpenIds;
  const activeId = panel?.mode === "list" ? panel.active : undefined;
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
    // An annotation's source anchor is immutable. Editing the body or receiving
    // a save acknowledgement should not remeasure every mark in the article.
    const key = JSON.stringify([account, book, chapter, revision,
      [...entries.values()].filter(entry => !entry.deleting).map(entry => entry.note.id).sort(),
      selection && !entries.has(selection.id) ? selection.id : null]);
    if (key === locationKey.current) return;
    locationKey.current = key;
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
  }, [root, entries, selection, indexOf, revision, account, book, chapter]);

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
      return {
        id: note.id, title: note.title, excerpt, markdown: note.markdown,
        original: ranges ? annotationExcerpt(ranges) : undefined,
        view: note.anchor.view, createdAt: note.createdAt, located: Boolean(ranges), status,
      };
    });
  }, [entries, located, root]);
  const activeItem = items.find((item) => item.id === editingId);
  const original = useMemo(() => {
    const ranges = selection ? located.get(selection.id) : undefined;
    return ranges && annotationExcerpt(ranges);
  }, [selection, located]);

  function open(ids: string[] | undefined, trigger: HTMLElement | null) {
    if (disabled || draft) return false;
    opener.current = trigger ?? entryButton.current;
    setEditorNotice(undefined);
    setSelectionTooLong(false);
    const known = items.filter(({ id }) => ids?.includes(id)).map(({ id }) => id);
    setPanel((current) => ({ mode: "list",
      ids: [...new Set([...(current?.mode === "list" ? current.ids : []), ...known])],
      active: known[0],
    }));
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
    setPanel({ mode: "edit", draft: { editor: crypto.randomUUID(), selection, markdown: "", title: "", editing: false } });
    return true;
  }

  function edit(id: string) {
    const entry = entries.get(id);
    if (!entry || entry.status === "pending") return;
    setEditorNotice(undefined);
    setPanel({ mode: "edit", draft: {
      editor: crypto.randomUUID(), selection: entry.note, markdown: entry.note.markdown, title: entry.note.title ?? "", editing: true,
      baseRevision: entry.remote?.revision,
      listIds: openIds,
    } });
  }

  function goTo(id: string, mobile: boolean) {
    const note = entries.get(id)?.note;
    if (!note) return;
    const range = located.get(id)?.[0];
    const element = range && rangeElement(range);
    if (!range || !element?.isConnected) return;
    const view = note.anchor.view;
    if (view === "translation") setReadingView("translation");
    else {
      if (document.documentElement.dataset.readingView === "translation") setReadingView("notes");
      if (element.closest("[data-lang-block]")) setLanguage(view);
    }
    // Open every enclosing solution before measuring the saved text range.
    for (let fold = element.closest(".fold-proof"); fold; fold = fold.parentElement?.closest(".fold-proof") ?? null) {
      if (fold.getAttribute("data-open") !== "true") fold.querySelector<HTMLElement>(".fold-proof-btn")?.click();
    }
    if (mobile) close(false);
    requestAnimationFrame(() => {
      smartScroll(() => {
        if (!element.isConnected) return null;
        const display = element.closest(".katex-display");
        const box = display?.getBoundingClientRect() ?? range.getClientRects()[0] ?? element.getBoundingClientRect();
        const header = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
        const offset = Math.max(header, 0) + Math.min(100, window.innerHeight * 0.12);
        return Math.max(0, window.scrollY + box.top - offset);
      });
    });
  }

  // Resolve only after both the chapter and the account's anchors are ready.
  const followed = useRef("");
  useLayoutEffect(() => {
    if (!sync.loaded || disabled || !root.current || !location.hash.startsWith("#annotation-")) return;
    const id = location.hash.slice("#annotation-".length);
    if (!id || followed.current === id || !entries.has(id)) return;
    const frame = requestAnimationFrame(() => {
      followed.current = id;
      const ranges = located.get(id);
      if (!ranges?.length) {
        open([id], null);
        return;
      }
      goTo(id, false);
      if (typeof Highlight !== "undefined" && CSS.highlights) {
        const mark = new Highlight(...ranges);
        CSS.highlights.set("lovismind-annotation-target", mark);
        window.setTimeout(() => {
          if (CSS.highlights.get("lovismind-annotation-target") === mark)
            CSS.highlights.delete("lovismind-annotation-target");
        }, 3200);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [sync.loaded, disabled, root, entries, located, revision]);

  const entry = selection && entries.get(selection.id);
  const value = draft?.markdown ?? "";
  const title = draft?.title.trim() ?? "";
  const valid = Boolean(value.trim()) && encoder.encode(value).length <= annotationMarkdownLimit;
  const saved = lastWrite.current?.editor === draft?.editor ? lastWrite.current : undefined;
  const changedElsewhere = Boolean(saved && !entry?.status &&
    (entry?.remote?.markdown !== saved.markdown || (entry?.remote?.title ?? "") !== saved.title));
  const problem = changedElsewhere || entry?.status === "conflict" || entry?.status === "error";
  const dirty = !!draft && (value !== (saved ?? draft.selection).markdown ||
    title !== ((saved ?? draft.selection).title ?? ""));

  function save(automatic = false) {
    if (!draft || disabled || !valid) {
      if (!automatic) setEditorNotice("limit");
      return false;
    }
    const { selection, editor, baseRevision } = draft;
    const remote = entry?.remote;
    const missing = !remote && ((baseRevision ?? 0) > 0 || changedElsewhere);
    // Only an explicit save may resolve a conflict or copy a deleted note.
    if (automatic && (problem || missing)) return false;
    const id = missing ? crypto.randomUUID() : selection.id;
    if (dirty || problem || missing) {
      const previousRevision = saved && remote && remote.markdown === saved.markdown &&
        (remote.title ?? "") === saved.title ? remote.revision : baseRevision;
      const change = remote ? {
        action: "update" as const, id, revision: problem ? remote.revision : previousRevision ?? remote.revision,
        markdown: value, title,
      } : {
        action: "create" as const,
        annotation: { id, anchor: selection.anchor, excerpt: selection.excerpt,
          sourceVersion: selection.sourceVersion, markdown: value, title },
      };
      if (!sync.save(change, remote, editor)) {
        setEditorNotice("error");
        return false;
      }
      lastWrite.current = { editor, markdown: value, title };
      if (id !== selection.id) sync.discard(selection.id);
    }
    setEditorNotice(undefined);
    if (!automatic) {
      setPanel({ mode: "list", ids: [...(draft.listIds ?? []).filter(openId => openId !== selection.id), id], active: id });
      setReveal(number => number + 1);
    }
    return true;
  }

  const flush = useRef<() => boolean>(() => true);
  flush.current = () => !autosave || !dirty || !value.trim() || (valid && save(true));
  const dirtySince = useRef(0);
  useLayoutEffect(() => {
    if (!autosave || !dirty || !valid || problem || disabled) {
      dirtySince.current = 0;
      return;
    }
    // Pause briefly between keystrokes, but also checkpoint continuous typing.
    dirtySince.current ||= Date.now();
    const delay = Math.min(550, Math.max(0, dirtySince.current + 3000 - Date.now()));
    const timer = window.setTimeout(() => {
      dirtySince.current = 0;
      flush.current();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [autosave, dirty, valid, value, title, problem, disabled, draft?.editor]);
  useLayoutEffect(() => {
    if (!draft) return;
    const commit = () => { flush.current(); };
    const visibility = () => { if (document.hidden) commit(); };
    window.addEventListener("pagehide", commit);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pagehide", commit);
      document.removeEventListener("visibilitychange", visibility);
      commit();
    };
  }, [draft?.editor]);

  function remove(id: string) {
    const entry = entries.get(id);
    if (!entry || entry.status === "pending") return;
    if (!entry.remote) sync.discard(entry.note.id);
    else if (!sync.save({ action: "delete", id: entry.remote.id, revision: entry.remote.revision }, entry.remote)) {
      setEditorNotice("error");
      return;
    }
    setEditorNotice(undefined);
    setPanel({ mode: "list", ids: openIds.filter((openId) => openId !== id) });
  }

  return {
    edit, entries, loaded: sync.loaded, failed: sync.failed,
    entryButton, disabled, authExpired: sync.auth, locations, selectionTooLong,
    opened: Boolean(panel && !disabled),
    open, start,
    warmup: (element: HTMLElement) => { indexOf(element); },
    resetIndexes: () => { indexes.current = new WeakMap(); },
    clearSelectionNotice: () => setSelectionTooLong(false),
    panel: panel && !disabled ? {
      mode: panel.mode,
      items,
      openIds,
      activeId,
      reveal,
      original,
      draft: draft && { excerpt: activeItem?.excerpt ?? (draft.selection.excerpt.length >= 1000
        ? fullExcerpt(located.get(draft.selection.id) ?? []) || draft.selection.excerpt : draft.selection.excerpt),
      markdown: draft.markdown, title: draft.title, editing: draft.editing },
      notice: editorNotice
        ?? (changedElsewhere ? "conflict" as const : undefined)
        ?? (items.some((item) => item.status === "error") ? "error" as const
          : items.some((item) => item.status === "conflict") ? "conflict" as const
            : items.find((item) => item.id === activeId)?.status
            ?? (items.some((item) => item.status === "pending") && (!draft || !navigator.onLine) ? "pending" as const
              : sync.failed ? "error" as const : !sync.loaded ? "loading" as const : undefined)),
      onSelect: (id: string) => {
        setEditorNotice(undefined);
        setPanel((current) => {
          if (current?.mode !== "list") return current;
          if (current.ids.includes(id)) return { mode: "list", ids: current.ids.filter((openId) => openId !== id) };
          return { mode: "list", ids: [...current.ids, id], active: id };
        });
      },
      onCollapseAll: () => setPanel({ mode: "list", ids: [] }),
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
      autosave,
      saving: entry?.status === "pending" || (autosave && valid && dirty && !problem),
      onAutosave: (enabled: boolean) => {
        setAutosave(enabled);
        try { if (account) localStorage.setItem(autosaveKey(account), enabled ? "on" : "off"); }
        catch { /* The preference still applies to this chapter. */ }
      },
      onSave: () => save(),
      onCancel: () => {
        if (!draft) return;
        if (!flush.current()) {
          setEditorNotice(valid ? "error" : "limit");
          return;
        }
        const id = draft.selection.id;
        const include = draft.editing || !!entry || lastWrite.current?.editor === draft.editor;
        setPanel({ mode: "list", ids: draft.listIds ? [...draft.listIds] : include ? [id] : [], active: include ? id : undefined });
        setEditorNotice(undefined);
        setReveal((value) => value + 1);
      },
      onClose: () => {
        if (!flush.current()) {
          setEditorNotice(valid ? "error" : "limit");
          return;
        }
        close();
      },
      onRetry: sync.retry,
    } : undefined,
  };
}
