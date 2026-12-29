"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { accountSessionChange, api, ApiError } from "./api";
import { consumeChapterBootstrapSlice } from "./chapter-bootstrap";
import { classifyReadingFailure, readingRetryDelay } from "./reading-queue-policy";
import { annotationBodyLimit, annotationEndpoint, type AnnotationChange, type NewAnnotation, type ReadingAnnotation } from "./reading-annotation-types";

type Target = { account: string; book: string; chapter: string };
type Write = {
  operationId: string;
  editor?: string;
  next?: { markdown: string; title?: string };
  queuedAt?: number;
  change: AnnotationChange;
  previous?: ReadingAnnotation;
  problem?: "conflict" | "error";
};
type Snapshot = {
  notes: readonly ReadingAnnotation[];
  writes: readonly Write[];
  loaded: boolean;
  failed: boolean;
  auth: boolean;
};
type Store = {
  target: Target;
  key: string;
  snapshot: Snapshot;
  listeners: Set<() => void>;
  memory: Map<string, Write>;
  epoch: number;
  active: boolean;
  attempts: number;
  timer?: ReturnType<typeof setTimeout>;
};

const empty: Snapshot = { notes: [], writes: [], loaded: false, failed: false, auth: false };
const storageRoot = "shufang:annotation-write:";
const stores = new Map<string, Store>();
const encoder = new TextEncoder();
const writeId = (write: Write) => write.change.action === "create" ? write.change.annotation.id : write.change.id;

function validNote(note: NewAnnotation | undefined) {
  return typeof note?.id === "string" && typeof note.anchor?.view === "string" &&
    typeof note.anchor.quote === "string" && typeof note.excerpt === "string" && typeof note.markdown === "string";
}

function readWrites(store: Store) {
  const writes = new Map(store.memory);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(store.key) || writes.has(key)) continue;
      try {
        const write = JSON.parse(localStorage.getItem(key) ?? "null") as Write | null;
        if (!write || typeof write.operationId !== "string" || key !== store.key + write.operationId) continue;
        const { change, previous } = write;
        if (write.next && (typeof write.next.markdown !== "string" ||
            (write.next.title !== undefined && typeof write.next.title !== "string"))) continue;
        if (!change || (previous && !validNote(previous))) continue;
        const valid = change.action === "create" ? validNote(change.annotation) :
          (change.action === "update" || change.action === "delete") && typeof change.id === "string" &&
          Number.isSafeInteger(change.revision) && (change.action === "delete" || typeof change.markdown === "string");
        if (valid) writes.set(key, write);
      } catch { /* Skip invalid or incomplete local entries. */ }
    }
  } catch { /* Memory fallback remains usable. */ }
  return [...writes.values()];
}

function readStore(target: Target) {
  const key = `${storageRoot}${target.account}:${target.book}/${target.chapter}:`;
  const existing = stores.get(key);
  if (existing) return existing;
  const store: Store = { target, key, snapshot: empty, listeners: new Set(), memory: new Map(), epoch: 0, active: false, attempts: 0 };
  store.snapshot = { ...empty, writes: readWrites(store) };
  stores.set(key, store);
  return store;
}

function publish(store: Store, updates: Partial<Snapshot> = {}) {
  store.snapshot = { ...store.snapshot, ...updates, writes: readWrites(store) };
  for (const listener of store.listeners) listener();
}

function persist(store: Store, write: Write) {
  const key = store.key + write.operationId;
  try {
    localStorage.setItem(key, JSON.stringify(write));
    store.memory.delete(key);
  } catch { store.memory.set(key, write); }
}

function forget(store: Store, write: Write) {
  const key = store.key + write.operationId;
  store.memory.delete(key);
  try { localStorage.removeItem(key); } catch { /* Optional storage. */ }
}

function requestBody({ target }: Store, { change, operationId }: Write) {
  return { ...target, ...change, operationId };
}

async function load(store: Store) {
  const { account, book, chapter } = store.target;
  const sequence = ++store.epoch;
  try {
    const bootstrap =
      !store.snapshot.loaded ? consumeChapterBootstrapSlice(book, chapter, "annotations") : null;
    const { account: owner, annotations } = bootstrap
      ? await bootstrap
          .then((payload) => payload.annotations)
          .catch(() =>
            api<{ account: string; annotations: ReadingAnnotation[] }>(
              annotationEndpoint + "?" + new URLSearchParams({ book, chapter }),
            ),
          )
      : await api<{ account: string; annotations: ReadingAnnotation[] }>(
          annotationEndpoint + "?" + new URLSearchParams({ book, chapter }),
        );
    if (sequence !== store.epoch) return;
    if (owner !== account) {
      publish(store, { notes: [], auth: true, loaded: false });
      return;
    }
    publish(store, { notes: annotations, failed: false, auth: false, loaded: true });
  } catch (error) {
    if (sequence !== store.epoch) return;
    const auth = classifyReadingFailure(error) === "auth";
    publish(store, auth ? { notes: [], auth: true, loaded: false } : { failed: true });
  }
}

function stopRetry(store: Store) {
  clearTimeout(store.timer);
  store.timer = undefined;
}

async function replay(store: Store, immediately = false) {
  if (immediately) stopRetry(store);
  if (store.timer || store.active || store.snapshot.auth) return;
  store.active = true;
  const drain = async () => {
    for (;;) {
      const write = readWrites(store).find((item) => !item.problem);
      if (!write || store.snapshot.auth) return;
      try {
        const { annotation } = await api<{ annotation: ReadingAnnotation | null }>(
          annotationEndpoint, "POST", requestBody(store, write), { keepalive: true },
        );
        store.epoch += 1;
        store.attempts = 0;
        // An in-flight operation is immutable, including during offline retries.
        // Only the latest subsequent edit needs a new operation and revision.
        const latest = readWrites(store).find(item => item.operationId === write.operationId);
        if (latest?.next && write.change.action !== "delete") {
          const revision = write.change.action === "create" ? 1 : write.change.revision + 1;
          if (!annotation || annotation.revision !== revision) {
            persist(store, { ...latest, problem: "conflict" });
            publish(store);
            await load(store);
            continue;
          }
          persist(store, {
            operationId: crypto.randomUUID(), editor: write.editor, queuedAt: Date.now(), previous: annotation,
            change: { action: "update", id: annotation.id, revision, ...latest.next },
          });
        }
        forget(store, write);
        const notes = store.snapshot.notes.filter((note) => note.id !== writeId(write));
        if (annotation) notes.push(annotation);
        publish(store, { notes });
      } catch (error) {
        const kind = classifyReadingFailure(error);
        if (kind === "auth" || kind === "account") {
          store.epoch += 1;
          publish(store, { notes: [], auth: true, loaded: false });
          return;
        }
        if (kind === "terminal") {
          const conflict = error instanceof ApiError && error.code === "ANNOTATION_CONFLICT";
          const latest = readWrites(store).find(item => item.operationId === write.operationId);
          if (latest) persist(store, { ...latest, problem: conflict ? "conflict" : "error" });
          publish(store);
          if (conflict) await load(store);
          continue;
        }
        store.attempts += 1;
        const retryAfter = error instanceof ApiError ? error.retryAfter ?? 0 : 0;
        store.timer = setTimeout(() => {
          store.timer = undefined;
          void replay(store);
        }, Math.max(readingRetryDelay(store.attempts), retryAfter * 1000));
        return;
      }
    }
  };
  try {
    if (navigator.locks) {
      try { await navigator.locks.request(store.key, drain); }
      catch { await drain(); }
    } else await drain();
  } finally {
    store.active = false;
    if (!store.snapshot.loaded && !store.snapshot.auth && !store.snapshot.failed) void load(store);
    if (!store.timer && !store.snapshot.auth && readWrites(store).some((write) => !write.problem))
      queueMicrotask(() => void replay(store));
  }
}

export function flushAccountAnnotations(account: string) {
  const scope = `${storageRoot}${account}:`;
  const paths = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(scope)) paths.add(key.slice(scope.length, key.lastIndexOf(":")));
    }
  } catch { /* Previously opened chapters also keep their in-memory queues. */ }
  for (const [key, store] of stores) if (key.startsWith(scope) && store.memory.size) {
    paths.add(`${store.target.book}/${store.target.chapter}`);
  }
  for (const path of paths) {
    const [book, chapter] = path.split("/");
    if (!book || !chapter) continue;
    const store = readStore({ account, book, chapter });
    if (store.listeners.size || !readWrites(store).some((write) => !write.problem)) continue;
    if (store.snapshot.auth) void load(store).then(() => replay(store));
    else void replay(store);
  }
}

export function useReadingAnnotations(account: string | undefined, book: string, chapter: string) {
  const store = account && typeof window !== "undefined" ? readStore({ account, book, chapter }) : undefined;
  const subscribe = useCallback((listener: () => void) => {
    store?.listeners.add(listener);
    return () => { store?.listeners.delete(listener); };
  }, [store]);
  const snapshot = useSyncExternalStore(subscribe, () => store?.snapshot ?? empty, () => empty);

  useEffect(() => {
    if (!store) return;
    const sync = async () => {
      await load(store);
      await replay(store, true);
    };
    const onVisible = () => { if (document.visibilityState === "visible") void sync(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key === accountSessionChange) return invalidate();
      if (!event.key?.startsWith(store.key)) return;
      publish(store);
      if (event.newValue === null) void load(store);
      else void replay(store);
    };
    const invalidate = () => {
      store.epoch += 1;
      stopRetry(store);
      publish(store, { notes: [], auth: true, loaded: false });
      void sync();
    };
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(accountSessionChange) : undefined;
    channel?.addEventListener("message", invalidate);
    void sync();
    window.addEventListener("online", sync);
    window.addEventListener("storage", onStorage);
    window.addEventListener("account:updated", invalidate);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      channel?.close();
      window.removeEventListener("online", sync);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("account:updated", invalidate);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [store]);

  return {
    ...snapshot,
    retry: () => {
      if (store) void load(store).then(() => replay(store, true));
    },
    save: (change: AnnotationChange, previous?: ReadingAnnotation, editor?: string) => {
      if (!store || store.snapshot.auth) return false;
      const write: Write = { operationId: crypto.randomUUID(), queuedAt: Date.now(), change, previous, editor };
      const related = readWrites(store).filter((item) => writeId(item) === writeId(write));
      if (encoder.encode(JSON.stringify(requestBody(store, write))).length > annotationBodyLimit) return false;
      const pending = related.find(item => !item.problem);
      if (pending) {
        if (!editor || editor !== pending.editor || pending.change.action === "delete" || change.action === "delete") return false;
        const { markdown, title } = change.action === "create" ? change.annotation : change;
        persist(store, { ...pending, next: { markdown, title } });
        publish(store);
        return true;
      }
      persist(store, write);
      for (const item of related) forget(store, item);
      publish(store);
      void replay(store, true);
      return true;
    },
    discard: (id: string) => {
      if (!store) return;
      for (const write of readWrites(store)) if (write.problem && writeId(write) === id) forget(store, write);
      publish(store);
    },
  };
}

export function annotationEntries({ notes, writes, auth }: Snapshot) {
  type Entry = { note: ReadingAnnotation; status?: "pending" | "conflict" | "error"; remote?: ReadingAnnotation; deleting?: boolean };
  const entries = new Map<string, Entry>();
  if (auth) return entries;
  for (const note of notes) entries.set(note.id, { note, remote: note });
  for (const write of writes) {
    const { change } = write;
    const id = writeId(write);
    const status = write.problem ?? "pending";
    const remote = entries.get(id)?.remote;
    if (change.action === "create") {
      entries.set(id, { note: { ...change.annotation, ...write.next, revision: 0,
        createdAt: remote?.createdAt ?? write.queuedAt ?? 0, updatedAt: write.queuedAt ?? 0 }, status, remote });
    } else {
      const original = remote ?? write.previous;
      if (!original) continue;
      const note = change.action === "update" ? {
        ...original, markdown: change.markdown,
        ...(change.title !== undefined ? { title: change.title || undefined } : {}),
        ...write.next,
      } : original;
      entries.set(id, { note, remote, status, deleting: change.action === "delete" && !write.problem });
    }
  }
  return entries;
}
