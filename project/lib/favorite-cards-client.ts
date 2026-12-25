"use client";

import { accountSessionChange, api, ApiError } from "./api";
import {
  isValidCardKey,
  isValidCardKind,
  type FavoriteCardItem,
  type FavoriteCardKind,
  type FavoriteCardPayload,
} from "./favorite-cards";

export const FAVORITE_CARDS_ENDPOINT = "/api/favorite-cards";
export const FAVORITE_CARDS_CHANGED_EVENT = "lovismind:favorite-cards-changed";

const CACHE_PREFIX = "shufang:favorite-cards:v1:";
const PENDING_PREFIX = "shufang:favorite-cards-pending:v1:";
const SESSION_ACCOUNT_KEY = "shufang:favorite-cards-session-account";

export type PendingCardOp =
  | { action: "put"; payload: FavoriteCardPayload; queuedAt: number }
  | { action: "delete"; book: string; chapter: string; cardKey: string; queuedAt: number };

export type FavoriteCardFailureKind = "auth" | "account" | "terminal" | "transient";

export function classifyCardFavoriteError(error: unknown): FavoriteCardFailureKind {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return "auth";
    if (error.status === 409 && error.code === "ACCOUNT_CHANGED") return "account";
    if (error.status === 429 || error.status >= 500) return "transient";
    return "terminal";
  }
  return "transient";
}

export function cardCompositeKey(book: string, chapter: string, cardKey: string): string {
  return `${book}\u0000${chapter}\u0000${cardKey}`;
}

export function rememberSessionAccount(account: string | null) {
  try {
    if (typeof window === "undefined") return;
    if (account) window.sessionStorage.setItem(SESSION_ACCOUNT_KEY, account);
    else window.sessionStorage.removeItem(SESSION_ACCOUNT_KEY);
  } catch {
    /* Session storage is optional. */
  }
}

export function readSessionAccount(): string | null {
  try {
    if (typeof window === "undefined") return null;
    const value = window.sessionStorage.getItem(SESSION_ACCOUNT_KEY);
    return value && value.trim() ? value : null;
  } catch {
    return null;
  }
}

function isStoredItem(value: unknown): value is FavoriteCardItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<FavoriteCardItem>;
  return (
    typeof item.book === "string" &&
    typeof item.chapter === "string" &&
    isValidCardKey(item.cardKey) &&
    typeof item.cardTitle === "string" &&
    isValidCardKind(item.cardKind) &&
    typeof item.excerpt === "string" &&
    typeof item.createdAt === "number" &&
    Number.isFinite(item.createdAt)
  );
}

function isPendingOp(value: unknown): value is PendingCardOp {
  if (!value || typeof value !== "object") return false;
  const op = value as Partial<PendingCardOp>;
  if (typeof op.queuedAt !== "number" || !Number.isFinite(op.queuedAt)) return false;
  if (op.action === "delete") {
    return (
      typeof op.book === "string" &&
      typeof op.chapter === "string" &&
      isValidCardKey(op.cardKey)
    );
  }
  if (op.action === "put" && op.payload && typeof op.payload === "object") {
    const p = op.payload;
    return (
      typeof p.book === "string" &&
      typeof p.chapter === "string" &&
      isValidCardKey(p.cardKey) &&
      typeof p.cardTitle === "string" &&
      isValidCardKind(p.cardKind) &&
      typeof p.excerpt === "string"
    );
  }
  return false;
}

export function readLocalCardCache(account: string): FavoriteCardItem[] {
  try {
    if (typeof window === "undefined" || !account) return [];
    const raw = window.localStorage.getItem(CACHE_PREFIX + account);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { items?: unknown };
    if (!Array.isArray(parsed?.items)) return [];
    return parsed.items.filter(isStoredItem);
  } catch {
    return [];
  }
}

export function writeLocalCardCache(account: string, items: readonly FavoriteCardItem[]) {
  try {
    if (typeof window === "undefined" || !account) return;
    window.localStorage.setItem(
      CACHE_PREFIX + account,
      JSON.stringify({ updatedAt: Date.now(), items: items.slice(0, 500) }),
    );
  } catch {
    /* Local storage is optional. */
  }
}

export function mergeChapterIntoLocalCache(
  account: string,
  book: string,
  chapter: string,
  chapterItems: readonly FavoriteCardItem[],
) {
  const existing = readLocalCardCache(account).filter(
    (item) => !(item.book === book && item.chapter === chapter),
  );
  const combined = [...chapterItems, ...existing].sort((a, b) => b.createdAt - a.createdAt);
  writeLocalCardCache(account, combined);
}

export function clearLocalCardCache(account: string) {
  try {
    if (typeof window === "undefined" || !account) return;
    window.localStorage.removeItem(CACHE_PREFIX + account);
  } catch {
    /* Local storage is optional. */
  }
}

export function readPendingCardOps(account: string): PendingCardOp[] {
  try {
    if (typeof window === "undefined" || !account) return [];
    const raw = window.localStorage.getItem(PENDING_PREFIX + account);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isPendingOp);
  } catch {
    return [];
  }
}

function writePendingCardOps(account: string, ops: readonly PendingCardOp[]) {
  try {
    if (typeof window === "undefined" || !account) return;
    if (!ops.length) window.localStorage.removeItem(PENDING_PREFIX + account);
    else window.localStorage.setItem(PENDING_PREFIX + account, JSON.stringify(ops));
  } catch {
    /* Local storage is optional. */
  }
}

function opKey(op: PendingCardOp): string {
  return op.action === "put"
    ? cardCompositeKey(op.payload.book, op.payload.chapter, op.payload.cardKey)
    : cardCompositeKey(op.book, op.chapter, op.cardKey);
}

export function enqueuePendingCardOp(account: string, op: PendingCardOp): PendingCardOp[] {
  const targetKey = opKey(op);
  const next = readPendingCardOps(account).filter((entry) => opKey(entry) !== targetKey);
  next.push(op);
  writePendingCardOps(account, next);
  return next;
}

export function removePendingCardOp(
  account: string,
  book: string,
  chapter: string,
  cardKey: string,
): PendingCardOp[] {
  const targetKey = cardCompositeKey(book, chapter, cardKey);
  const next = readPendingCardOps(account).filter((entry) => opKey(entry) !== targetKey);
  writePendingCardOps(account, next);
  return next;
}

export function optimisticCardItem(payload: FavoriteCardPayload, createdAt = Date.now()): FavoriteCardItem {
  return {
    ...payload,
    createdAt,
    href: `/books/${payload.book}/${payload.chapter}/#${payload.cardKey}`,
    chapterTitle: null,
    available: true,
  };
}

export function applyPendingCardOps(
  baseItems: readonly FavoriteCardItem[],
  pendingOps: readonly PendingCardOp[],
  filter?: { book?: string; chapter?: string },
): FavoriteCardItem[] {
  const byKey = new Map<string, FavoriteCardItem>();
  for (const item of baseItems) {
    if (filter?.book && item.book !== filter.book) continue;
    if (filter?.chapter && item.chapter !== filter.chapter) continue;
    byKey.set(cardCompositeKey(item.book, item.chapter, item.cardKey), item);
  }

  for (const op of pendingOps) {
    const book = op.action === "put" ? op.payload.book : op.book;
    const chapter = op.action === "put" ? op.payload.chapter : op.chapter;
    if (filter?.book && book !== filter.book) continue;
    if (filter?.chapter && chapter !== filter.chapter) continue;
    const key = opKey(op);
    if (op.action === "delete") {
      byKey.delete(key);
    } else {
      const existing = byKey.get(key);
      byKey.set(key, {
        ...optimisticCardItem(op.payload, existing?.createdAt ?? op.queuedAt),
        chapterTitle: existing?.chapterTitle ?? null,
      });
    }
  }

  return [...byKey.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export function notifyFavoriteCardsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(FAVORITE_CARDS_CHANGED_EVENT));
  try {
    if (typeof BroadcastChannel === "function") {
      const channel = new BroadcastChannel(FAVORITE_CARDS_CHANGED_EVENT);
      channel.postMessage(null);
      channel.close();
    }
  } catch {
    /* Cross-tab broadcast is optional. */
  }
}

export function subscribeFavoriteCardsSync(onChange: () => void, onAccountChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === accountSessionChange) onAccountChange();
    else if (event.key?.startsWith(CACHE_PREFIX) || event.key?.startsWith(PENDING_PREFIX)) onChange();
  };
  const handlePageshow = (event: PageTransitionEvent) => {
    if (event.persisted) onAccountChange();
  };
  const sessionChannel =
    typeof BroadcastChannel === "function" ? new BroadcastChannel(accountSessionChange) : undefined;
  const cardsChannel =
    typeof BroadcastChannel === "function" ? new BroadcastChannel(FAVORITE_CARDS_CHANGED_EVENT) : undefined;

  sessionChannel?.addEventListener("message", onAccountChange);
  cardsChannel?.addEventListener("message", onChange);
  window.addEventListener("storage", handleStorage);
  window.addEventListener("account:updated", onAccountChange);
  window.addEventListener(FAVORITE_CARDS_CHANGED_EVENT, onChange);
  window.addEventListener("pageshow", handlePageshow);

  return () => {
    sessionChannel?.close();
    cardsChannel?.close();
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("account:updated", onAccountChange);
    window.removeEventListener(FAVORITE_CARDS_CHANGED_EVENT, onChange);
    window.removeEventListener("pageshow", handlePageshow);
  };
}

export async function flushPendingFavoriteCards(account: string) {
  const ops = readPendingCardOps(account);
  if (!ops.length) {
    return { flushed: 0, remaining: 0, authExpired: false, accountChanged: false };
  }

  let flushed = 0;
  for (const op of ops) {
    try {
      if (op.action === "put") {
        await api(FAVORITE_CARDS_ENDPOINT, "PUT", { account, ...op.payload });
        removePendingCardOp(account, op.payload.book, op.payload.chapter, op.payload.cardKey);
      } else {
        await api(FAVORITE_CARDS_ENDPOINT, "DELETE", {
          account,
          book: op.book,
          chapter: op.chapter,
          cardKey: op.cardKey,
        });
        removePendingCardOp(account, op.book, op.chapter, op.cardKey);
      }
      flushed++;
    } catch (error) {
      const kind = classifyCardFavoriteError(error);
      if (kind === "auth") {
        rememberSessionAccount(null);
        return {
          flushed,
          remaining: readPendingCardOps(account).length,
          authExpired: true,
          accountChanged: false,
        };
      }
      if (kind === "account") {
        rememberSessionAccount(null);
        return {
          flushed,
          remaining: readPendingCardOps(account).length,
          authExpired: false,
          accountChanged: true,
        };
      }
      if (kind === "terminal") {
        // Drop permanently invalid queued mutations so they don't block future syncs.
        if (op.action === "put") {
          removePendingCardOp(account, op.payload.book, op.payload.chapter, op.payload.cardKey);
        } else {
          removePendingCardOp(account, op.book, op.chapter, op.cardKey);
        }
        continue;
      }
      // Transient failure: stop flushing and retry once connectivity recovers.
      break;
    }
  }

  if (flushed > 0) notifyFavoriteCardsChanged();
  return {
    flushed,
    remaining: readPendingCardOps(account).length,
    authExpired: false,
    accountChanged: false,
  };
}

export async function fetchFavoriteCards(filter?: {
  book?: string;
  chapter?: string;
  kind?: FavoriteCardKind;
}): Promise<{ account: string; items: FavoriteCardItem[]; fromCache: boolean }> {
  const params = new URLSearchParams();
  if (filter?.book) params.set("book", filter.book);
  if (filter?.chapter) params.set("chapter", filter.chapter);
  if (filter?.kind) params.set("kind", filter.kind);
  const query = params.toString();
  const url = query ? `${FAVORITE_CARDS_ENDPOINT}?${query}` : FAVORITE_CARDS_ENDPOINT;

  try {
    const response = await api<{ account: string; items: FavoriteCardItem[] }>(url);
    const { account } = response;
    rememberSessionAccount(account);

    let items = response.items;
    const pendingBefore = readPendingCardOps(account);
    if (pendingBefore.length) {
      const flushed = await flushPendingFavoriteCards(account);
      if (flushed.flushed > 0 && !flushed.authExpired && !flushed.accountChanged) {
        const refreshed = await api<{ account: string; items: FavoriteCardItem[] }>(url);
        items = refreshed.items;
      }
    }

    const merged = applyPendingCardOps(items, readPendingCardOps(account), filter);
    if (filter?.book && filter?.chapter) {
      mergeChapterIntoLocalCache(account, filter.book, filter.chapter, merged);
    } else if (!filter?.book && !filter?.chapter && !filter?.kind) {
      writeLocalCardCache(account, merged);
    }
    return { account, items: merged, fromCache: false };
  } catch (error) {
    const kind = classifyCardFavoriteError(error);
    if (kind === "auth" || kind === "account") {
      rememberSessionAccount(null);
      throw error;
    }
    const cachedAccount = readSessionAccount();
    if (kind === "transient" && cachedAccount) {
      const cached = applyPendingCardOps(
        readLocalCardCache(cachedAccount),
        readPendingCardOps(cachedAccount),
        filter,
      );
      return { account: cachedAccount, items: cached, fromCache: true };
    }
    throw error;
  }
}

export async function saveFavoriteCard(
  account: string,
  payload: FavoriteCardPayload,
): Promise<{ status: "synced" | "queued"; item: FavoriteCardItem }> {
  try {
    const result = await api<{ item: FavoriteCardItem }>(FAVORITE_CARDS_ENDPOINT, "PUT", {
      account,
      ...payload,
    });
    removePendingCardOp(account, payload.book, payload.chapter, payload.cardKey);
    const existing = readLocalCardCache(account).filter(
      (item) => cardCompositeKey(item.book, item.chapter, item.cardKey) !==
        cardCompositeKey(payload.book, payload.chapter, payload.cardKey),
    );
    writeLocalCardCache(account, [result.item, ...existing]);
    notifyFavoriteCardsChanged();
    return { status: "synced", item: result.item };
  } catch (error) {
    const kind = classifyCardFavoriteError(error);
    if (kind === "transient") {
      const queuedAt = Date.now();
      enqueuePendingCardOp(account, { action: "put", payload, queuedAt });
      const item = optimisticCardItem(payload, queuedAt);
      const existing = readLocalCardCache(account).filter(
        (entry) => cardCompositeKey(entry.book, entry.chapter, entry.cardKey) !==
          cardCompositeKey(payload.book, payload.chapter, payload.cardKey),
      );
      writeLocalCardCache(account, [item, ...existing]);
      notifyFavoriteCardsChanged();
      return { status: "queued", item };
    }
    if (kind === "auth" || kind === "account") rememberSessionAccount(null);
    throw error;
  }
}

export async function removeFavoriteCard(
  account: string,
  target: { book: string; chapter: string; cardKey: string },
): Promise<{ status: "synced" | "queued" }> {
  try {
    await api(FAVORITE_CARDS_ENDPOINT, "DELETE", { account, ...target });
    removePendingCardOp(account, target.book, target.chapter, target.cardKey);
    const remaining = readLocalCardCache(account).filter(
      (entry) => cardCompositeKey(entry.book, entry.chapter, entry.cardKey) !==
        cardCompositeKey(target.book, target.chapter, target.cardKey),
    );
    writeLocalCardCache(account, remaining);
    notifyFavoriteCardsChanged();
    return { status: "synced" };
  } catch (error) {
    const kind = classifyCardFavoriteError(error);
    if (kind === "transient") {
      enqueuePendingCardOp(account, { action: "delete", ...target, queuedAt: Date.now() });
      const remaining = readLocalCardCache(account).filter(
        (entry) => cardCompositeKey(entry.book, entry.chapter, entry.cardKey) !==
          cardCompositeKey(target.book, target.chapter, target.cardKey),
      );
      writeLocalCardCache(account, remaining);
      notifyFavoriteCardsChanged();
      return { status: "queued" };
    }
    if (kind === "auth" || kind === "account") rememberSessionAccount(null);
    throw error;
  }
}
