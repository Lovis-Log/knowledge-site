"use client";

import type { FavoriteCardItem } from "./favorite-cards";
import type { ReadingAnnotation } from "./reading-annotation-types";
import type { ReadingState } from "./reading-state-types";
import { accountSessionChange, api, primeCsrfToken, registerAuthMeBootstrap } from "./api";

export type BootstrapUser = {
  id: string;
  username: string;
  nickname: string;
  role: "user" | "admin";
  status: string;
};

export type ChapterBootstrapPayload = {
  user: BootstrapUser;
  csrfToken?: string;
  readingState: ReadingState;
  favoriteSaved: boolean;
  favoriteCards: { account: string; items: FavoriteCardItem[] };
  annotations: { account: string; annotations: ReadingAnnotation[] };
};

export type BootstrapSlice = "auth" | "readingState" | "favoriteSaved" | "favoriteCards" | "annotations";

type Entry = {
  key: string;
  startedAt: number;
  promise: Promise<ChapterBootstrapPayload>;
  consumed: Set<BootstrapSlice>;
};

const HANDOFF_WINDOW_MS = 4000;
let activeEntry: Entry | null = null;
let listenersBound = false;

function chapterKey(book: string, chapter: string) {
  return `${book}\u0000${chapter}`;
}

export function clearChapterBootstrap() {
  activeEntry = null;
}

function bindInvalidationListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  registerAuthMeBootstrap(consumeActiveBootstrapAuth);
  const reset = () => clearChapterBootstrap();
  window.addEventListener("account:updated", reset);
  window.addEventListener("storage", (event) => {
    if (event.key === accountSessionChange) reset();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) reset();
  });
  if (typeof BroadcastChannel === "function") {
    try {
      const channel = new BroadcastChannel(accountSessionChange);
      channel.addEventListener("message", reset);
    } catch {
      /* BroadcastChannel may be unavailable in restricted contexts. */
    }
  }
}

export function primeChapterBootstrap(book: string, chapter: string): Promise<ChapterBootstrapPayload> | null {
  if (typeof window === "undefined" || !book || !chapter) return null;
  bindInvalidationListeners();
  const key = chapterKey(book, chapter);
  const now = Date.now();
  if (activeEntry && activeEntry.key === key && now - activeEntry.startedAt < HANDOFF_WINDOW_MS) {
    return activeEntry.promise;
  }
  const query = new URLSearchParams({ book, chapter });
  const promise = api<ChapterBootstrapPayload>(`/api/chapter-bootstrap?${query.toString()}`).then((payload) => {
    if (payload.csrfToken) primeCsrfToken(payload.csrfToken);
    return payload;
  });
  const entry: Entry = {
    key,
    startedAt: now,
    promise,
    consumed: new Set(),
  };
  activeEntry = entry;
  void promise.catch(() => {
    if (activeEntry === entry) activeEntry = null;
  });
  return promise;
}

export function consumeChapterBootstrapSlice(
  book: string,
  chapter: string,
  slice: BootstrapSlice,
): Promise<ChapterBootstrapPayload> | null {
  if (!activeEntry) return null;
  const key = chapterKey(book, chapter);
  if (activeEntry.key !== key) return null;
  if (Date.now() - activeEntry.startedAt >= HANDOFF_WINDOW_MS) {
    activeEntry = null;
    return null;
  }
  if (activeEntry.consumed.has(slice)) return null;
  activeEntry.consumed.add(slice);
  return activeEntry.promise;
}

export function consumeActiveBootstrapAuth(): Promise<{ user: BootstrapUser | null }> | null {
  if (!activeEntry && typeof window !== "undefined") {
    const match = /^\/books\/([^/]+)\/([^/]+)\/?$/.exec(window.location.pathname);
    if (match) {
      try {
        primeChapterBootstrap(decodeURIComponent(match[1]), decodeURIComponent(match[2]));
      } catch {
        /* Ignore malformed URI segments and fall back to /api/auth/me. */
      }
    }
  }
  if (!activeEntry) return null;
  if (Date.now() - activeEntry.startedAt >= HANDOFF_WINDOW_MS) {
    activeEntry = null;
    return null;
  }
  if (activeEntry.consumed.has("auth")) return null;
  activeEntry.consumed.add("auth");
  return activeEntry.promise.then((payload) => ({ user: payload.user }));
}

if (typeof window !== "undefined") {
  bindInvalidationListeners();
}
