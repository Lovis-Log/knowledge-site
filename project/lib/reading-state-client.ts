"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { accountSessionChange, api, ApiError } from "./api";
import { consumeChapterBootstrapSlice } from "./chapter-bootstrap";
import { chapterTarget } from "./chapter-moves";
import { readLastRead, readProgress } from "./progress";
import { flushAccountHighlights } from "./reading-highlight-queue";
import { flushAccountAnnotations } from "./reading-annotations-client";
import { classifyReadingFailure, readingRetryDelay } from "./reading-queue-policy";
import type { ReadingProgressEntry, ReadingState } from "./reading-state-types";

const endpoint = "/api/reading-state";
const positionSavedEvent = "lovismind:reading-position-saved";
const recentCacheKey = "shufang:reading-recent-cache-v1";
const legacyOwnerKey = "shufang:reading-state-import-owner";
const migratedKey = "shufang:reading-state-imported";
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
type ReadingOpen = Pick<ReadingProgressEntry, "book" | "chapter"> & { openedAt: number };
type ReadingWrite = ReadingProgressEntry | ReadingOpen;
const pending = new Map<string, ReadingWrite>();
const writes = new Map<string, Promise<void>>();
const progressAttempts = new Map<string, number>();
const progressTimers = new Map<string, ReturnType<typeof setTimeout>>();
let migration: Promise<boolean> | undefined;

function readRecentCache(): ReadingState | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(recentCacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.account !== "string" || !Array.isArray(parsed.progress)) return null;
    const progress = parsed.progress
      .filter(
        (item: unknown): item is ReadingProgressEntry =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as ReadingProgressEntry).book === "string" &&
          typeof (item as ReadingProgressEntry).chapter === "string" &&
          Number.isFinite((item as ReadingProgressEntry).resume) &&
          Number.isFinite((item as ReadingProgressEntry).furthest) &&
          Number.isFinite((item as ReadingProgressEntry).observedAt) &&
          Number.isFinite((item as ReadingProgressEntry).lastReadAt),
      )
      .map((item: ReadingProgressEntry) => {
        const target = chapterTarget(item.book, item.chapter);
        return target.book === item.book && target.chapter === item.chapter
          ? item
          : { ...item, book: target.book, chapter: target.chapter };
      });
    return { account: parsed.account, progress, highlights: [] };
  } catch {
    return null;
  }
}

function writeRecentCache(account: string, progress: ReadingProgressEntry[]) {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      recentCacheKey,
      JSON.stringify({ account, progress: progress.slice(0, 12) }),
    );
  } catch {
    /* Storage is optional. */
  }
}

export function clearReadingRecentCache() {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(recentCacheKey);
  } catch {
    /* Storage is optional. */
  }
}

function upsertRecentCache(account: string, entry: ReadingWrite) {
  const cached = readRecentCache();
  const base = cached && cached.account === account ? cached.progress : [];
  const entries = new Map(base.map((item) => [keyOf(item), item]));
  const existing = entries.get(keyOf(entry));
  if ("openedAt" in entry) {
    entries.set(keyOf(entry), {
      ...(existing ?? {
        book: entry.book,
        chapter: entry.chapter,
        resume: 0,
        furthest: 0,
        observedAt: 0,
      }),
      lastReadAt: Math.max(entry.openedAt, existing?.lastReadAt ?? 0),
    });
  } else {
    entries.set(keyOf(entry), {
      ...(!existing || entry.observedAt >= existing.observedAt ? entry : existing),
      furthest: Math.max(entry.furthest, existing?.furthest ?? 0),
      lastReadAt: Math.max(entry.lastReadAt, existing?.lastReadAt ?? 0),
    });
  }
  const sorted = [...entries.values()].sort((a, b) => b.lastReadAt - a.lastReadAt);
  writeRecentCache(account, sorted);
}

function keyOf({ book, chapter }: { book: string; chapter: string }) {
  return book + "/" + chapter;
}

function storagePrefix(account: string) {
  return "shufang:reading-pending:" + account + ":";
}

function queueKey(account: string, entry: ReadingWrite) {
  return storagePrefix(account) + keyOf(entry) + ("openedAt" in entry ? ":open" : "");
}

function parseWrite(raw: string | null): ReadingWrite | undefined {
  try {
    const item = JSON.parse(raw ?? "null");
    if (!item || typeof item.book !== "string" || typeof item.chapter !== "string") return;
    if ("openedAt" in item) {
      if (Number.isSafeInteger(item.openedAt) && item.openedAt >= 0) return item;
    } else if ([item.resume, item.furthest, item.observedAt, item.lastReadAt].every(Number.isFinite)) return item;
  } catch { /* Ignore malformed local records. */ }
}

function writeTime(entry: ReadingWrite) {
  return "openedAt" in entry ? entry.openedAt : entry.observedAt;
}

function readPending(account: string): ReadingWrite[] {
  const prefix = storagePrefix(account);
  const entries = new Map<string, ReadingWrite>();
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const entry = parseWrite(localStorage.getItem(key));
      if (entry) entries.set(key, entry);
    }
  } catch { /* Storage is optional. */ }
  for (const [key, entry] of pending) {
    const stored = entries.get(key);
    if (key.startsWith(prefix) && (!stored || writeTime(entry) >= writeTime(stored))) entries.set(key, entry);
  }
  return [...entries.values()];
}

export function queueReadingWrite(account: string, entry: ReadingWrite) {
  const key = queueKey(account, entry);
  let stored: ReadingWrite | undefined;
  try { stored = parseWrite(localStorage.getItem(key)); } catch { /* In-memory requests still work. */ }
  let next = entry;
  for (const previous of [stored, pending.get(key)]) {
    if (!previous) continue;
    const previousIsNewer = writeTime(previous) > writeTime(next);
    if ("furthest" in next && "furthest" in previous) {
      next = { ...(previousIsNewer ? previous : next), furthest: Math.max(next.furthest, previous.furthest) };
    } else if (previousIsNewer) next = previous;
  }
  pending.set(key, next);
  try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* In-memory requests still work. */ }
  upsertRecentCache(account, next);
  flushReadingWrite(account, next, true);
}

function clearProgressRetry(key: string) {
  const timer = progressTimers.get(key);
  if (timer) clearTimeout(timer);
  progressTimers.delete(key);
}

function forgetReadingWrite(account: string, entry: ReadingWrite) {
  const key = queueKey(account, entry);
  pending.delete(key);
  progressAttempts.delete(key);
  clearProgressRetry(key);
  try {
    const stored = parseWrite(localStorage.getItem(key));
    if (!stored || (writeTime(stored) <= writeTime(entry) &&
      (!("furthest" in stored) || ("furthest" in entry && stored.furthest <= entry.furthest))))
      localStorage.removeItem(key);
  } catch { /* Storage is optional. */ }
}

function flushReadingWrite(account: string, entry: ReadingWrite, restart = false) {
  const key = queueKey(account, entry);
  if (writes.has(key) || (!restart && progressTimers.has(key))) return;
  pending.set(key, entry);
  clearProgressRetry(key);
  const action = "openedAt" in entry ? "open" : "progress";
  const write = api(endpoint, "POST", { account, action, ...entry }, { keepalive: true })
    .then(() => {
      progressAttempts.delete(key);
      if (pending.get(key) && pending.get(key) !== entry) return;
      forgetReadingWrite(account, entry);
      window.dispatchEvent(new CustomEvent(positionSavedEvent, { detail: entry.book }));
    })
    .catch((error) => {
      const kind = classifyReadingFailure(error);
      if (kind === "terminal") {
        // A retired chapter or an invalid target must not be replayed forever,
        // but a newer position saved during this request still owns the row.
        if (pending.get(key) && pending.get(key) !== entry) return;
        forgetReadingWrite(account, entry);
        return;
      }
      // Auth/account mismatches stay stored for that verified account only.
      if (kind !== "transient") return;
      const attempt = (progressAttempts.get(key) ?? 0) + 1;
      progressAttempts.set(key, attempt);
      clearProgressRetry(key);
      progressTimers.set(key, setTimeout(() => {
        progressTimers.delete(key);
        const latest = pending.get(key);
        if (latest) flushReadingWrite(account, latest);
      }, Math.max(readingRetryDelay(attempt), (error instanceof ApiError ? error.retryAfter ?? 0 : 0) * 1000)));
    })
    .finally(() => {
      writes.delete(key);
      const newest = pending.get(key);
      // A backoff timer already owns the next attempt; do not bypass it.
      if (newest && newest !== entry) flushReadingWrite(account, newest);
    });
  writes.set(key, write);
}

function migrateLegacy(account: string) {
  if (migration) return migration;
  migration = (async () => {
    if (localStorage.getItem(migratedKey)) return false;
    const owner = localStorage.getItem(legacyOwnerKey);
    if (owner && owner !== account) return false;
    const last = readLastRead();
    const entries = Object.entries(readProgress()).map(([key, percent]) => {
      const [book, chapter] = key.split("/");
      return { book, chapter, percent, openedAt: last && keyOf(last) === key ? Date.parse(last.updatedAt) || 0 : 0 };
    });
    if (last && !entries.some((entry) => keyOf(entry) === keyOf(last)))
      entries.push({ book: last.book, chapter: last.chapter, percent: 0, openedAt: Date.parse(last.updatedAt) || 0 });
    if (!entries.length) return false;
    localStorage.setItem(legacyOwnerKey, account);
    for (let index = 0; index < entries.length; index += 32)
      await api(endpoint, "POST", { account, action: "import", entries: entries.slice(index, index + 32) });
    localStorage.setItem(migratedKey, "1");
    return true;
  })().catch(() => false).finally(() => { migration = undefined; });
  return migration;
}

function mergePending(state: ReadingState, book?: string, chapter?: string) {
  const entries = new Map(state.progress.map((entry) => [keyOf(entry), entry]));
  for (const local of readPending(state.account)) {
    flushReadingWrite(state.account, local);
    if ((book && local.book !== book) || (chapter && local.chapter !== chapter)) continue;
    const remote = entries.get(keyOf(local));
    if ("openedAt" in local) {
      const { book, chapter, openedAt } = local;
      entries.set(keyOf(local), {
        ...(remote ?? { book, chapter, resume: 0, furthest: 0, observedAt: 0 }),
        lastReadAt: Math.max(openedAt, remote?.lastReadAt ?? 0),
      });
      continue;
    }
    entries.set(keyOf(local), {
      ...(!remote || local.observedAt >= remote.observedAt ? local : remote),
      furthest: Math.max(local.furthest, remote?.furthest ?? 0),
      lastReadAt: Math.max(local.lastReadAt, remote?.lastReadAt ?? 0),
    });
  }
  const progress = [...entries.values()].sort((a, b) => b.lastReadAt - a.lastReadAt);
  return { ...state, progress };
}

export function useReadingState(book?: string, chapter?: string, options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const key = [book, chapter].filter(Boolean).join("/");
  const [snapshot, setSnapshot] = useState<{
    key: string;
    value: ReadingState | null;
    account?: string;
    preview?: ReadingProgressEntry;
    failed?: boolean;
    authExpired?: boolean;
  }>();
  const [revision, setRevision] = useState(0);

  // Seed recent-reading cards synchronously before first browser paint so
  // /library/ renders immediately without a layout-shifting flash.
  useClientLayoutEffect(() => {
    if (book || chapter) return;
    const cached = readRecentCache();
    if (!cached) return;
    setSnapshot((current) =>
      current?.key === key && current.value
        ? current
        : { key, value: mergePending(cached), account: cached.account },
    );
  }, [book, chapter, key]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let requestId = 0;
    let attempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const params = new URLSearchParams();
    if (book) params.set("book", book);
    if (chapter) params.set("chapter", chapter);
    const path = params.size ? endpoint + "?" + params : endpoint;
    const clearRetry = () => {
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = undefined;
    };
    const refresh = async (allowBootstrap = false) => {
      const id = ++requestId;
      clearRetry();
      try {
        const bootstrap = allowBootstrap && book && chapter
          ? consumeChapterBootstrapSlice(book, chapter, "readingState")
          : null;
        let value = bootstrap
          ? await bootstrap.then((payload) => payload.readingState).catch(() => api<ReadingState>(path))
          : await api<ReadingState>(path);
        if (!active || requestId !== id) return;
        attempts = 0;
        if (await migrateLegacy(value.account)) value = await api<ReadingState>(path);
        if (!active || requestId !== id) return;
        const merged = mergePending(value, book, chapter);
        if (!book && !chapter) writeRecentCache(value.account, merged.progress);
        setSnapshot({ key, value: merged, account: value.account });
        flushAccountHighlights(value.account);
        flushAccountAnnotations(value.account);
      } catch (error) {
        if (!active || requestId !== id) return;
        if (classifyReadingFailure(error) === "auth") {
          clearReadingRecentCache();
          setSnapshot({ key, value: null, failed: true, authExpired: true });
          return;
        }
        setSnapshot((current) => current?.key === key
          ? { ...current, failed: true }
          : { key, value: null, failed: true });
        attempts += 1;
        retryTimer = setTimeout(() => {
          if (active && requestId === id) void refresh();
        }, readingRetryDelay(attempts));

        // A failure of reading-state doesn't invalidate a session. Verify the
        // account independently so pending progress may still be saved safely.
        try {
          const { user } = await api<{ user: { id: string } | null }>("/api/auth/me");
          if (!active || requestId !== id) return;
          if (!user) {
            clearRetry();
            clearReadingRecentCache();
            setSnapshot({ key, value: null, failed: true, authExpired: true });
            return;
          }
          setSnapshot((current) => ({
            key,
            value: current?.key === key && current.value?.account === user.id ? current.value : null,
            account: user.id,
            failed: true,
          }));
          flushAccountHighlights(user.id);
          flushAccountAnnotations(user.id);
        } catch { /* The next attempt also rechecks the account. */ }
      }
    };
    const onOnline = () => { void refresh(false); };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(false); };
    const onPositionSaved = (event: Event) => {
      // The contents request can finish before the chapter's exit write.
      if (!book || (event as CustomEvent<string>).detail === book) void refresh(false);
    };
    const onAccountReset = () => {
      clearReadingRecentCache();
      setSnapshot({ key, value: null });
      void refresh(false);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === accountSessionChange) onAccountReset();
    };
    void refresh(revision === 0);
    // Share the header's in-flight identity check. A local position may
    // arrive before the server's chapter highlights, but never before auth.
    if (book && chapter) {
      const cached = readRecentCache();
      const saved = cached?.progress.find(item => item.book === book && item.chapter === chapter);
      if (cached && saved && saved.resume > 2 && saved.resume <= 100) {
        const id = requestId;
        void api<{ user: { id: string } | null }>("/api/auth/me").then(({ user }) => {
          if (!active || requestId !== id || user?.id !== cached.account) return;
          setSnapshot(current => current?.key === key ? current : {
            key, value: null, account: cached.account, preview: saved,
          });
        }).catch(() => { /* The chapter request handles recovery. */ });
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("account:updated", onAccountReset);
    window.addEventListener("storage", onStorage);
    if (!chapter) window.addEventListener(positionSavedEvent, onPositionSaved);
    return () => {
      active = false;
      clearRetry();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("account:updated", onAccountReset);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(positionSavedEvent, onPositionSaved);
    };
  }, [book, chapter, enabled, key, revision]);
  const current = snapshot?.key === key ? snapshot : undefined;
  return {
    state: current?.value ?? null,
    preview: current?.preview,
    account: current?.account,
    failed: current?.failed,
    authExpired: current?.authExpired,
    refresh: () => setRevision((value) => value + 1),
  };
}
