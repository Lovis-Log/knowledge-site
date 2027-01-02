"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cardTemplateForBook, type FavoriteCardItem } from "@/lib/favorite-cards";
import {
  discoverKnowledgeCards,
  expandFoldProofAncestors,
  type DiscoveredCard,
} from "@/lib/favorite-cards-dom";
import {
  classifyCardFavoriteError,
  fetchFavoriteCards,
  flushPendingFavoriteCards,
  removeFavoriteCard,
  saveFavoriteCard,
  subscribeFavoriteCardsSync,
} from "@/lib/favorite-cards-client";
import { smartScrollToElement } from "@/lib/reading-scroll";
import { uiLabel } from "@/lib/ui-language";
import { DestinationIcon } from "./page-heading";
import { isAuthError, SessionRecovery, toError } from "./session-recovery";
import { UiText } from "./ui-text";
import styles from "./card-favorites.module.css";

export interface CardFavoritesProps {
  book: string;
  chapter: string;
  /** Optional explicit article container ref; defaults to adjacent `.reading-annotation-content`. */
  root?: RefObject<HTMLElement | null>;
}

type CardSlot = {
  card: DiscoveredCard;
  host: HTMLSpanElement;
};

type ToastState = {
  id: number;
  zh: string;
  en: string;
  tone?: "default" | "error";
};

function decodeHashTarget(hash: string): string {
  if (!hash || hash.length < 2) return "";
  try {
    return decodeURIComponent(hash.slice(1)).trim();
  } catch {
    return hash.slice(1).trim();
  }
}

function locateArticleRoot(
  explicitRoot: RefObject<HTMLElement | null> | undefined,
  anchor: HTMLElement | null,
): HTMLElement | null {
  if (explicitRoot?.current) return explicitRoot.current;
  if (anchor) {
    const prev = anchor.previousElementSibling;
    if (prev instanceof HTMLElement && prev.matches(".reading-annotation-content")) return prev;
    const next = anchor.nextElementSibling;
    if (next instanceof HTMLElement && next.matches(".reading-annotation-content")) return next;
    const inParent = anchor.parentElement?.querySelector<HTMLElement>(".reading-annotation-content");
    if (inParent) return inParent;
    const inMain = anchor.closest("main, article, .reading-layout")?.querySelector<HTMLElement>(
      ".reading-annotation-content",
    );
    if (inMain) return inMain;
  }
  return document.querySelector<HTMLElement>(".reading-annotation-content");
}

const SKIP_FIRST_CHILD =
  "svg, [data-highlight-ignore], [data-card-favorite-host], .reading-math-highlight, .reading-annotation-marks";
const INLINE_CLEARANCE_BLOCK = "p, h1, h2, h3, h4, h5, h6, .ielts-entry-card__head";

function findFirstContentChild(card: HTMLElement): HTMLElement | null {
  for (const child of Array.from(card.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.matches(SKIP_FIRST_CHILD)) continue;
    return child;
  }
  return null;
}

function resolveStarClearance(card: HTMLElement): { target: HTMLElement; className: string } {
  if (card.matches("p, li, h1, h2, h3, h4, h5, h6")) {
    return { target: card, className: styles.starClearanceInline };
  }
  const first = findFirstContentChild(card);
  if (!first) {
    return { target: card, className: styles.starClearanceInline };
  }
  if (first.matches(INLINE_CLEARANCE_BLOCK)) {
    return { target: first, className: styles.starClearanceFirst };
  }
  if (first.matches("ul, ol")) {
    const firstItem = first.querySelector<HTMLElement>(":scope > li");
    if (firstItem) {
      return { target: firstItem, className: styles.starClearanceFirst };
    }
  }
  return { target: card, className: styles.starClearanceTop };
}

function isOwnHostMutation(records: readonly MutationRecord[]): boolean {
  return records.every((record) => {
    if (record.type !== "childList") return false;
    if (
      record.target instanceof Element &&
      record.target.closest("[data-card-favorite-host], .reading-annotation-marks, .reading-math-highlight, [data-highlight-ignore]")
    ) {
      return true;
    }
    const touched = [...record.addedNodes, ...record.removedNodes];
    return (
      touched.length > 0 &&
      touched.every(
        (node) =>
          node instanceof Element &&
          node.matches("[data-card-favorite-host], .reading-math-highlight, .reading-annotation-marks, [data-highlight-ignore]"),
      )
    );
  });
}

export function CardFavorites({ book, chapter, root }: CardFavoritesProps) {
  const template = cardTemplateForBook(book);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [slots, setSlots] = useState<CardSlot[]>([]);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const [authExpired, setAuthExpired] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState<string | undefined>();
  const [toast, setToast] = useState<ToastState | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const accountRef = useRef<string | null>(null);
  const writeRevision = useRef(0);
  const savedKeysRef = useRef<Set<string>>(savedKeys);
  savedKeysRef.current = savedKeys;

  // Serialize rapid clicks on the same card so latest user intent always wins.
  const desiredStateRef = useRef<Map<string, boolean>>(new Map());
  const inFlightRef = useRef<Set<string>>(new Set());
  const hostsByCardRef = useRef<Map<HTMLElement, HTMLSpanElement>>(new Map());
  const styledCardsRef = useRef<Set<HTMLElement>>(new Set());
  const pendingHashRef = useRef<string>("");
  const handledHashRef = useRef<string>("");
  const toastTimerRef = useRef<number>(0);
  const jumpTimer = useRef(0);
  const jumpFrame = useRef(0);
  const flashTimerRef = useRef<number>(0);
  const missingTimerRef = useRef<number>(0);

  const showToast = useCallback((zh: string, en: string, tone: "default" | "error" = "default", durationMs = 2600) => {
    window.clearTimeout(toastTimerRef.current);
    const id = Date.now() + Math.random();
    setToast({ id, zh, en, tone });
    if (durationMs > 0) {
      toastTimerRef.current = window.setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, durationMs);
    }
  }, []);

  const flashCard = useCallback((element: HTMLElement) => {
    window.clearTimeout(flashTimerRef.current);
    element.classList.remove(styles.flashTarget);
    // Force reflow so repeat jumps to the same card replay the pulse cleanly.
    void element.offsetWidth;
    element.classList.add(styles.flashTarget);
    flashTimerRef.current = window.setTimeout(() => {
      element.classList.remove(styles.flashTarget);
    }, 2000);
  }, []);

  const jumpToCard = useCallback(
    (card: DiscoveredCard, rawHash: string) => {
      if (!template) return;
      handledHashRef.current = rawHash;
      pendingHashRef.current = "";
      window.clearTimeout(missingTimerRef.current);

      cancelAnimationFrame(jumpFrame.current);
      window.clearTimeout(jumpTimer.current);
      // A saved question may be in the other language. Reveal it before measuring its position.
      const view = card.element.closest<HTMLElement>("[data-lang-block]")?.dataset.langBlock;
      if (view === "zh" || view === "en") document.documentElement.dataset.lang = view;
      const expanded = expandFoldProofAncestors(card.element, template);
      const scrollNow = () => {
        if (!card.element.isConnected) return;
        smartScrollToElement(card.element);
        flashCard(card.element);
      };

      if (expanded) {
        jumpFrame.current = requestAnimationFrame(() => {
          scrollNow();
          // Recalibrate once CSS grid-template-rows reveal settles.
          jumpTimer.current = window.setTimeout(() => {
            if (card.element.isConnected) smartScrollToElement(card.element);
          }, 320);
        });
      } else {
        jumpFrame.current = requestAnimationFrame(scrollNow);
      }
    },
    [flashCard, template],
  );

  // 1. Fetch chapter favorite cards & subscribe to account/cross-tab/online sync.
  useEffect(() => {
    if (!template) return;
    let active = true;
    accountRef.current = null;
    desiredStateRef.current.clear();
    inFlightRef.current.clear();
    setLoaded(false);
    setAuthExpired(false);
    setAuthErrorMessage(undefined);

    let requestId = 0;
    const load = () => {
      const current = ++requestId;
      const revision = writeRevision.current;
      void fetchFavoriteCards({ book, chapter })
        .then(({ account, items }) => {
          if (!active || current !== requestId || revision !== writeRevision.current) return;
          accountRef.current = account;
          setSavedKeys(previous => {
            const keys = new Set(items.map((item: FavoriteCardItem) => item.cardKey));
            for (const key of inFlightRef.current) {
              if (previous.has(key)) keys.add(key);
              else keys.delete(key);
            }
            return keys;
          });
          setLoaded(true);
          setAuthExpired(false);
          setAuthErrorMessage(undefined);
        })
        .catch((caught: unknown) => {
          if (!active || current !== requestId) return;
          if (isAuthError(caught)) {
            accountRef.current = null;
            setSavedKeys(new Set());
            setAuthExpired(true);
            setAuthErrorMessage(toError(caught).message);
            setLoaded(true);
          } else {
            const err = toError(caught);
            setLoaded(true);
            showToast(err.message, err.message, "error", 3600);
          }
        });
    };

    load();

    const handleOnline = () => {
      const account = accountRef.current;
      if (!account) {
        load();
        return;
      }
      void flushPendingFavoriteCards(account).then((result) => {
        if (!active) return;
        if (result.authExpired) {
          setAuthExpired(true);
        } else if (result.flushed > 0 || result.accountChanged) {
          load();
        }
      });
    };

    const unsubscribe = subscribeFavoriteCardsSync(
      () => {
        if (active) load();
      },
      () => {
        if (!active) return;
        ++requestId;
        accountRef.current = null;
        setSavedKeys(new Set());
        setReloadTick((v) => v + 1);
      },
    );
    window.addEventListener("online", handleOnline);

    return () => {
      active = false;
      accountRef.current = null;
      unsubscribe();
      window.removeEventListener("online", handleOnline);
    };
  }, [book, chapter, template, reloadTick, showToast]);

  // 2. Discover cards in article DOM, attach isolated portal hosts, handle async rendering & chapter switches.
  useEffect(() => {
    if (!template) {
      setSlots([]);
      return;
    }

    let disposed = false;
    let rafId = 0;
    let articleObserver: MutationObserver | null = null;
    let bodyObserver: MutationObserver | null = null;
    let currentArticle: HTMLElement | null = null;

    const clearanceTargets = new Map<HTMLElement, string>();

    const clearStarClearance = () => {
      for (const [el, className] of clearanceTargets.entries()) {
        el.classList.remove(className);
      }
      clearanceTargets.clear();
    };

    const cleanupHosts = () => {
      for (const host of hostsByCardRef.current.values()) {
        host.remove();
      }
      hostsByCardRef.current.clear();
      clearStarClearance();
      for (const cardEl of styledCardsRef.current) {
        cardEl.classList.remove(styles.positionedCard, styles.floatingCard, styles.keyCard, styles.flashTarget);
      }
      styledCardsRef.current.clear();
    };

    const tryResolvePendingHash = (cards: readonly DiscoveredCard[]) => {
      const targetHash = pendingHashRef.current;
      if (!targetHash) return;
      const match = cards.find((item) => item.key === targetHash || item.element.id === targetHash);
      if (match) {
        jumpToCard(match, targetHash);
        return;
      }
      // Schedule an invalid/missing card notice if the hash targets a card.
      if (targetHash.startsWith("card-") || savedKeysRef.current.has(targetHash)) {
        window.clearTimeout(missingTimerRef.current);
        missingTimerRef.current = window.setTimeout(() => {
          if (disposed || pendingHashRef.current !== targetHash) return;
          const byId = document.getElementById(targetHash);
          if (byId) return;
          pendingHashRef.current = "";
          showToast(
            "未找到收藏的题目或知识卡片，内容可能已调整或移除。",
            "This question or card may have been revised or removed.",
            "error",
            4500,
          );
        }, 850);
      }
    };

    const syncCards = () => {
      if (disposed) return;
      const article = locateArticleRoot(root, anchorRef.current);
      if (!article) return;

      if (currentArticle !== article) {
        articleObserver?.disconnect();
        currentArticle = article;
        articleObserver = new MutationObserver((records) => {
          if (isOwnHostMutation(records)) return;
          scheduleScan();
        });
        articleObserver.observe(article, { childList: true, subtree: true });
      }

      const discovered = discoverKnowledgeCards(article, template);
      const activeElements = new Set(discovered.map((item) => item.element));

      // Remove stale hosts if chapter re-rendered or cards disappeared.
      for (const [cardEl, host] of hostsByCardRef.current.entries()) {
        if (!activeElements.has(cardEl) || !cardEl.isConnected) {
          host.remove();
          hostsByCardRef.current.delete(cardEl);
        }
      }
      for (const cardEl of styledCardsRef.current) {
        if (!activeElements.has(cardEl) || !cardEl.isConnected) {
          cardEl.classList.remove(styles.positionedCard, styles.floatingCard, styles.keyCard, styles.flashTarget);
          styledCardsRef.current.delete(cardEl);
        }
      }

      const nextClearance = new Map<HTMLElement, string>();
      const nextSlots: CardSlot[] = [];
      for (const card of discovered) {
        const isKeyQuote = card.element.matches(
          'blockquote.em-key, blockquote[data-note-emphasis="key"]',
        );
        const head = card.hasHead
          ? card.element.querySelector<HTMLElement>(template.headSelector)
          : null;

        if (isKeyQuote) {
          card.element.classList.add(styles.keyCard);
          card.element.classList.remove(styles.floatingCard);
        } else {
          card.element.classList.add(styles.positionedCard);
          card.element.classList.toggle(styles.floatingCard, !head);
        }
        styledCardsRef.current.add(card.element);

        if (!head) {
          const { target, className } = resolveStarClearance(card.element);
          nextClearance.set(target, className);
        }

        let host = hostsByCardRef.current.get(card.element);
        const mountParent = head ?? card.element;
        const hostClass = head ? styles.headHost : styles.floatingHost;

        if (!host) {
          host = document.createElement("span");
          host.className = hostClass;
          host.setAttribute("data-card-favorite-host", card.key);
          host.setAttribute("data-highlight-ignore", "true");
          mountParent.appendChild(host);
          hostsByCardRef.current.set(card.element, host);
        } else {
          if (host.className !== hostClass) host.className = hostClass;
          if (host.getAttribute("data-card-favorite-host") !== card.key) {
            host.setAttribute("data-card-favorite-host", card.key);
          }
          if (host.parentElement !== mountParent) {
            mountParent.appendChild(host);
          }
        }

        nextSlots.push({ card, host });
      }

      for (const [el, prevClass] of clearanceTargets.entries()) {
        if (nextClearance.get(el) !== prevClass) {
          el.classList.remove(prevClass);
          clearanceTargets.delete(el);
        }
      }
      for (const [el, nextClass] of nextClearance.entries()) {
        if (clearanceTargets.get(el) !== nextClass) {
          el.classList.add(nextClass);
          clearanceTargets.set(el, nextClass);
        }
      }

      setSlots((prev) =>
        prev.length === nextSlots.length &&
        prev.every(
          (slot, idx) =>
            slot.card.element === nextSlots[idx].card.element &&
            slot.card.key === nextSlots[idx].card.key &&
            slot.host === nextSlots[idx].host,
        )
          ? prev
          : nextSlots,
      );
      tryResolvePendingHash(discovered);
    };

    const scheduleScan = () => {
      if (disposed || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncCards();
      });
    };

    // Capture initial hash for this chapter.
    const initialHash = decodeHashTarget(window.location.hash);
    handledHashRef.current = "";
    pendingHashRef.current = initialHash;

    syncCards();

    // If article root hasn't mounted yet (async client load), watch parent briefly.
    if (!currentArticle) {
      const watchTarget = anchorRef.current?.parentElement ?? document.body;
      bodyObserver = new MutationObserver(() => {
        if (locateArticleRoot(root, anchorRef.current)) {
          bodyObserver?.disconnect();
          bodyObserver = null;
          scheduleScan();
        }
      });
      bodyObserver.observe(watchTarget, { childList: true, subtree: true });
    }

    const handleHashChange = () => {
      const target = decodeHashTarget(window.location.hash);
      if (!target || target === handledHashRef.current) return;
      pendingHashRef.current = target;
      syncCards();
    };
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(jumpFrame.current);
      window.clearTimeout(jumpTimer.current);
      window.clearTimeout(missingTimerRef.current);
      window.clearTimeout(flashTimerRef.current);
      articleObserver?.disconnect();
      bodyObserver?.disconnect();
      window.removeEventListener("hashchange", handleHashChange);
      cleanupHosts();
      setSlots([]);
    };
  }, [book, chapter, root, template, jumpToCard, showToast]);

  useEffect(() => {
    return () => {
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(flashTimerRef.current);
      window.clearTimeout(missingTimerRef.current);
    };
  }, []);

  const toggleCard = useCallback(
    async (card: DiscoveredCard) => {
      if (!template || authExpired) return;
      const account = accountRef.current;
      if (!account) {
        setReloadTick((v) => v + 1);
        return;
      }

      const currentlySaved = savedKeysRef.current.has(card.key);
      writeRevision.current++;
      const nextSaved = !currentlySaved;

      // Optimistically update star immediately.
      desiredStateRef.current.set(card.key, nextSaved);
      setSavedKeys((current) => {
        const copy = new Set(current);
        if (nextSaved) copy.add(card.key);
        else copy.delete(card.key);
        return copy;
      });

      if (inFlightRef.current.has(card.key)) return;
      inFlightRef.current.add(card.key);

      try {
        while (accountRef.current === account && desiredStateRef.current.has(card.key)) {
          const targetSaved = desiredStateRef.current.get(card.key)!;
          desiredStateRef.current.delete(card.key);

          try {
            if (targetSaved) {
              const result = await saveFavoriteCard(account, {
                book,
                chapter,
                cardKey: card.key,
                cardTitle: card.title,
                cardKind: card.kind,
                excerpt: card.excerpt,
              });
              if (!desiredStateRef.current.has(card.key)) {
                if (result.status === "queued") {
                  showToast(
                    "已暂存本地，联网后将自动同步",
                    "Saved locally; will sync when online",
                  );
                } else {
                  if (card.kind === "question" || card.kind === "example") showToast("已收藏题目", "Question saved");
                  else showToast("已收藏知识卡片", "Saved knowledge card");
                }
              }
            } else {
              const result = await removeFavoriteCard(account, {
                book,
                chapter,
                cardKey: card.key,
              });
              if (!desiredStateRef.current.has(card.key)) {
                if (result.status === "queued") {
                  showToast(
                    "已暂存取消，联网后将自动同步",
                    "Removal saved locally; will sync when online",
                  );
                } else {
                  showToast("已取消收藏", "Removed from favorites");
                }
              }
            }
          } catch (caught: unknown) {
            if (accountRef.current !== account) return;
            const failure = classifyCardFavoriteError(caught);
            // Roll back optimistic state on rejection.
            desiredStateRef.current.delete(card.key);
            setSavedKeys((current) => {
              const copy = new Set(current);
              if (targetSaved) copy.delete(card.key);
              else copy.add(card.key);
              return copy;
            });

            if (failure === "auth") {
              setAuthExpired(true);
              setAuthErrorMessage(toError(caught).message);
              break;
            }
            if (failure === "account") {
              accountRef.current = null;
              setReloadTick((v) => v + 1);
              showToast(
                "账号已切换，已刷新收藏状态",
                "Account changed; refreshed favorites",
                "error",
                3600,
              );
              break;
            }
            const err = toError(caught);
            showToast(err.message, err.message, "error", 3600);
            break;
          }
        }
      } finally {
        if (accountRef.current === account) {
          writeRevision.current++;
          inFlightRef.current.delete(card.key);
        }
      }
    },
    [authExpired, book, chapter, showToast, template],
  );

  if (!template) return null;

  return (
    <>
      <span ref={anchorRef} hidden data-card-favorites-anchor="" />
      {slots.map(({ card, host }) => {
        const isSaved = savedKeys.has(card.key);
        return createPortal(
          <button
            type="button"
            data-flat-control=""
            className={styles.starButton}
            aria-pressed={isSaved}
            disabled={!loaded || authExpired}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              void toggleCard(card);
            }}
            {...(card.kind === "question" || card.kind === "example"
              ? isSaved ? uiLabel("取消收藏题目", "Remove question from favorites") : uiLabel("收藏题目", "Save question")
              : isSaved
              ? uiLabel("取消收藏知识卡片", "Remove knowledge card from favorites")
              : uiLabel("收藏知识卡片", "Save knowledge card"))}
          >
            <DestinationIcon kind="favorites" />
          </button>,
          host,
          card.key,
        );
      })}
      {typeof document !== "undefined" &&
        (toast || authExpired) &&
        createPortal(
          <div className={styles.toastRegion}>
            {authExpired && (
              <div className={`${styles.toast} ${styles.toastError}`} role="alert">
                <SessionRecovery
                  error={authErrorMessage}
                  onRetry={() => {
                    setAuthExpired(false);
                    setReloadTick((v) => v + 1);
                  }}
                />
              </div>
            )}
            {toast && (
              <div
                key={toast.id}
                className={`${styles.toast} ${toast.tone === "error" ? styles.toastError : ""}`}
                role={toast.tone === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                <span>
                  <UiText zh={toast.zh} en={toast.en} />
                </span>
                <button
                  type="button"
                  data-flat-control=""
                  className={styles.toastClose}
                  onClick={() => setToast(null)}
                  {...uiLabel("关闭提示", "Dismiss notice")}
                >
                  ×
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
