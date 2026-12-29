"use client";

import { ReaderLink as Link } from "@/components/navigation-feedback";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import type { Book, Chapter } from "@/content/types";
import { api } from "@/lib/api";
import { bookTitle } from "@/lib/book-titles";
import { FAVORITE_CARD_KIND_LABELS, type FavoriteCardItem } from "@/lib/favorite-cards";
import type { FavoriteCardContent } from "@/lib/favorite-card-content";
import {
  cardCompositeKey,
  fetchFavoriteCards,
  removeFavoriteCard,
  subscribeFavoriteCardsSync,
} from "@/lib/favorite-cards-client";
import { uiLabel, uiPlaceholder } from "@/lib/ui-language";
import { InlineMarkdown } from "./markdown";
import { DestinationIcon, PageHeading } from "./page-heading";
import { BookCover3D, groupLibrary, LibraryGroup, type Shelf } from "./personal-library";
import styles from "./personal-library.module.css";
import local from "./favorites.module.css";
import { SavedKnowledgeCard } from "./favorite-card-content";
import { normalizeQuestionResponse, QuestionReview, type QuestionResponse } from "./question-review";
import { RocketLoader } from "./rocket-loader";
import { isAuthError, SessionRecovery, toError } from "./session-recovery";
import { UiText } from "./ui-text";

type FilterKind = "all" | "books" | "articles" | "cards" | "questions";


function isQuestionKind(kind: string): boolean {
  return kind === "example" || kind === "question";
}

function cardKindLabel(kind: string): { zh: string; en: string } {
  const known = (FAVORITE_CARD_KIND_LABELS as Record<string, { zh: string; en: string } | undefined>)[kind];
  if (known) return known;
  return FAVORITE_CARD_KIND_LABELS.card;
}

type Target = { book: string; chapter?: string };
type Favorite = Required<Target> & {
  href: string | null;
  title: { zh: string; en: string } | null;
};

type FailedAction =
  | { kind: "favorite"; item: Favorite }
  | { kind: "card"; item: FavoriteCardItem };

type LibraryEntry =
  | { kind: "favorite"; book: string; item: Favorite }
  | { kind: "card"; book: string; item: FavoriteCardItem };

export function FavoriteButton({ book, chapter = "" }: Target) {
  return <FavoriteToggle key={book + "/" + chapter} book={book} chapter={chapter} />;
}

function FavoriteToggle({ book, chapter }: Required<Target>) {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [attempt, retry] = useState(0);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ book, chapter });
    api<{ saved: boolean }>("/api/favorites/status?" + query)
      .then((value) => {
        if (!active) return;
        setSaved(value.saved);
        setError(null);
        setAuthExpired(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(toError(caught));
        setAuthExpired(isAuthError(caught));
      });
    return () => { active = false; };
  }, [book, chapter, attempt]);

  function retryStatus() {
    setError(null);
    setAuthExpired(false);
    retry(attempt + 1);
  }

  async function toggle() {
    if (saved === null || writing.current || authExpired) return;
    writing.current = true;
    const next = !saved;
    setBusy(true);
    setError(null);
    setAuthExpired(false);
    setSaved(next);
    try {
      await api("/api/favorites", "POST", { book, chapter, saved: next });
    } catch (caught: unknown) {
      setSaved(!next);
      setError(toError(caught));
      setAuthExpired(isAuthError(caught));
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="favorite-control">
      <Star
        saved={saved}
        busy={busy}
        disabled={authExpired || (saved === null && !error)}
        retry={saved === null && !!error}
        onClick={saved === null ? retryStatus : toggle}
      />
      {error && !authExpired && <small role="alert">{error.message}</small>}
      {authExpired && <SessionRecovery error={error?.message} onRetry={retryStatus} />}
    </div>
  );
}

function Star({
  saved,
  busy,
  disabled,
  retry,
  labelZh,
  labelEn,
  onClick,
}: {
  saved: boolean | null;
  busy: boolean;
  disabled: boolean;
  retry?: boolean;
  labelZh?: string;
  labelEn?: string;
  onClick: () => void;
}) {
  const accessible = retry
    ? uiLabel("重试", "Retry")
    : saved
      ? uiLabel(labelZh ?? "取消收藏", labelEn ?? "Remove from favorites")
      : uiLabel("收藏", "Add to favorites");
  return (
    <button
      type="button"
      data-flat-control=""
      className={styles.star}
      aria-pressed={saved ?? undefined}
      aria-busy={busy}
      disabled={busy || disabled}
      onClick={onClick}
      {...accessible}
    >
      <DestinationIcon kind="favorites" />
    </button>
  );
}

function useFavoriteFold({
  defaultOpen,
  forceOpen,
  collapseSignal,
  expandSignal,
  onOpenChange,
}: {
  defaultOpen: boolean;
  forceOpen?: boolean;
  collapseSignal?: number;
  expandSignal?: number;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(() => (forceOpen ? true : defaultOpen));
  const prevForceOpen = useRef(Boolean(forceOpen));
  const prevCollapse = useRef(collapseSignal);
  const prevExpand = useRef(expandSignal);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (forceOpen && !prevForceOpen.current) setOpen(true);
    else if (!forceOpen && prevForceOpen.current) setOpen(defaultOpen);
    prevForceOpen.current = Boolean(forceOpen);
  }, [forceOpen, defaultOpen]);

  useEffect(() => {
    if (collapseSignal !== undefined && collapseSignal !== prevCollapse.current) {
      prevCollapse.current = collapseSignal;
      setOpen(false);
    }
  }, [collapseSignal]);

  useEffect(() => {
    if (expandSignal !== undefined && expandSignal !== prevExpand.current) {
      prevExpand.current = expandSignal;
      setOpen(true);
    }
  }, [expandSignal]);

  useEffect(() => {
    onOpenChangeRef.current?.(open);
  }, [open]);

  useEffect(() => () => { onOpenChangeRef.current?.(false); }, []);

  return [open, setOpen] as const;
}

function FavoriteBookFold({
  book,
  slug,
  eager = false,
  titlePrefix,
  action,
  meta,
  defaultOpen = false,
  forceOpen,
  collapseSignal,
  expandSignal,
  onOpenChange,
  onWarm,
  children,
}: {
  book?: Book;
  slug: string;
  eager?: boolean;
  titlePrefix?: ReactNode;
  action?: ReactNode;
  meta?: ReactNode;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  collapseSignal?: number;
  expandSignal?: number;
  onOpenChange?: (open: boolean) => void;
  onWarm?: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useFavoriteFold({
    defaultOpen,
    forceOpen,
    collapseSignal,
    expandSignal,
    onOpenChange,
  });
  const title = book ? <UiText {...bookTitle(book)} /> : slug;
  const toggle = () => {
    if (!open) onWarm?.();
    setOpen((prev) => !prev);
  };
  const toggleFromRow = (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button, a")) return;
    toggle();
  };

  return (
    <div className={styles.bookVolume} data-open={open}>
      <div
        className={styles.bookVolumeHead}
        onClick={toggleFromRow}
        onPointerEnter={onWarm}
        onPointerDown={onWarm}
      >
        {book && (
          <div
            className={`${styles.cover} ${styles.bookCoverHit}`}
            aria-hidden="true"
          >
            <BookCover3D book={book} eager={eager} />
          </div>
        )}
        <div role="heading" aria-level={3} className={styles.bookHeadingSlot}>
          <button
            type="button"
            data-flat-control=""
            className={styles.bookToggle}
            aria-expanded={open}
            onFocus={onWarm}
            onClick={toggle}
          >
            <span className={styles.bookToggleText}>
              <span className={`${styles.bookToggleTitle} ${local.bookTitleRow}`}>
                {titlePrefix}
                {title}
              </span>
              {meta && <span className={styles.bookToggleMeta}>{meta}</span>}
            </span>
            <svg
              className={styles.bookChevron}
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m5 2 6 6-6 6" />
            </svg>
          </button>
        </div>
        {action && <div className={local.bookAction}>{action}</div>}
      </div>
      <div className={styles.bookReveal} inert={!open} data-open={open}>
        <div className={styles.bookRevealInner}>
          <div className={styles.bookArticles}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function FavoritesView({ shelves }: { shelves: Shelf[] }) {
  const [filter, setFilter] = useState<FilterKind>("all");
  const [bookFilter, setBookFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Favorite[] | null>(null);
  const [cards, setCards] = useState<FavoriteCardItem[] | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [failed, setFailed] = useState<FailedAction | null>(null);
  const [busy, setBusy] = useState("");
  const [attempt, retry] = useState(0);
  const [collapseSignal, setCollapseSignal] = useState(0);
  const [expandSignal, setExpandSignal] = useState(0);
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set());
  const [, setCacheRevision] = useState(0);
  const writing = useRef(false);
  const chapterCache = useRef<Map<string, Promise<Map<string, FavoriteCardContent>>>>(new Map());
  const resolvedChapterCache = useRef<Map<string, Map<string, FavoriteCardContent>>>(new Map());
  const questionCache = useRef<Map<string, Promise<QuestionResponse>>>(new Map());
  const resolvedQuestionCache = useRef<Map<string, QuestionResponse>>(new Map());
  const reportOpen = useCallback((key: string, open: boolean) => {
    setOpenKeys((prev) => {
      if (open ? prev.has(key) : !prev.has(key)) return prev;
      const next = new Set(prev);
      if (open) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);
  const loadCardContents = useCallback((acct: string, book: string, chapter: string) => {
    const key = `${acct}\u0000${book}\u0000${chapter}`;
    const cached = chapterCache.current.get(key);
    if (cached) return cached;
    const request = api<Chapter>(
      `/api/content/chapters/${encodeURIComponent(book)}/${encodeURIComponent(chapter)}`,
    )
      .then(async (data) => {
        const { indexFavoriteCardContents } = await import("@/lib/favorite-card-content");
        const indexed = indexFavoriteCardContents(data, book);
        if (chapterCache.current.get(key) === request) {
          resolvedChapterCache.current.set(key, indexed);
          setCacheRevision((v) => v + 1);
        }
        return indexed;
      })
      .catch((caught: unknown) => {
        if (chapterCache.current.get(key) === request) {
          chapterCache.current.delete(key);
        }
        throw caught;
      });
    chapterCache.current.set(key, request);
    return request;
  }, []);
  const loadQuestionData = useCallback((acct: string, book: string, chapter: string, cardKey: string) => {
    const key = `${acct}\u0000${book}\u0000${chapter}\u0000${cardKey}`;
    const cached = questionCache.current.get(key);
    if (cached) return cached;
    const params = new URLSearchParams({ book, chapter, key: cardKey, account: acct });
    const request = api<QuestionResponse>(`/api/question?${params.toString()}`)
      .then((raw) => {
        const normalized = normalizeQuestionResponse(raw);
        if (questionCache.current.get(key) === request) {
          resolvedQuestionCache.current.set(key, normalized);
          setCacheRevision((v) => v + 1);
        }
        return normalized;
      })
      .catch((caught: unknown) => {
        if (questionCache.current.get(key) === request) {
          questionCache.current.delete(key);
        }
        throw caught;
      });
    questionCache.current.set(key, request);
    return request;
  }, []);
  const warmBookCards = useCallback((acct: string | null, volumeCards: ReadonlyArray<Extract<LibraryEntry, { kind: "card" }>>) => {
    if (!acct) return;
    const seenChapters = new Set<string>();
    for (const { item: card } of volumeCards) {
      if (!card.available || isQuestionKind(card.cardKind)) continue;
      const chapterKey = `${card.book}\u0000${card.chapter}`;
      if (seenChapters.has(chapterKey)) continue;
      seenChapters.add(chapterKey);
      void loadCardContents(acct, card.book, card.chapter).catch(() => {
        /* Handled cleanly when the card renders. */
      });
    }
  }, [loadCardContents]);

  useEffect(() => {
    let active = true;
    const resetAccount = () => {
      active = false;
      setItems(null);
      setCards(null);
      setAccount(null);
      setFailed(null);
      setBookFilter("all");
      setQuery("");
      setOpenKeys(new Set());
      chapterCache.current.clear();
      resolvedChapterCache.current.clear();
      questionCache.current.clear();
      resolvedQuestionCache.current.clear();
      retry((value) => value + 1);
    };
    let cardRequest = 0;
    let receivedRefresh = false;
    const refreshCardsOnly = () => {
      const current = ++cardRequest;
      if (!active) return;
      void fetchFavoriteCards()
        .then((result) => {
          if (!active || current !== cardRequest || writing.current) return;
          receivedRefresh = true;
          setAccount(result.account);
          setCards(result.items);
        })
        .catch(() => {
          /* Handled on full reload if auth changed. */
        });
    };

    const unsubscribe = subscribeFavoriteCardsSync(refreshCardsOnly, resetAccount);

    Promise.all([
      api<{ items: Favorite[] }>("/api/favorites"),
      fetchFavoriteCards(),
    ])
      .then(([favResult, cardResult]) => {
        if (!active) return;
        setItems(favResult.items);
        if (!receivedRefresh) {
          setCards(cardResult.items);
          setAccount(cardResult.account);
        }
        setError(null);
        setAuthExpired(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        if (isAuthError(caught)) {
          setItems(null);
          setCards(null);
          setAccount(null);
        }
        setError(toError(caught));
        setAuthExpired(isAuthError(caught));
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [attempt]);

  const knowledgeCards = useMemo(
    () => (cards ?? []).filter((card) => !isQuestionKind(card.cardKind)),
    [cards],
  );
  const questionCards = useMemo(
    () => (cards ?? []).filter((card) => isQuestionKind(card.cardKind)),
    [cards],
  );

  // Warm the card parser and up to 4 chapters on real-browser idle so expanding
  // a book renders full colored cards without waiting on chunk/network round trips.
  useEffect(() => {
    if (!account || !knowledgeCards.length) return;
    if (typeof window === "undefined" || typeof window.requestIdleCallback !== "function") return;
    let cancelled = false;
    const idleId = window.requestIdleCallback(() => {
      if (cancelled) return;
      void import("@/lib/favorite-card-content").catch(() => {});
      const seen = new Set<string>();
      for (const card of knowledgeCards) {
        if (!card.available) continue;
        const chapterKey = `${card.book}\u0000${card.chapter}`;
        if (seen.has(chapterKey)) continue;
        seen.add(chapterKey);
        void loadCardContents(account, card.book, card.chapter).catch(() => {});
        if (seen.size >= 4) break;
      }
    }, { timeout: 1200 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback?.(idleId);
    };
  }, [account, knowledgeCards, loadCardContents]);
  const activeBookCards = filter === "questions" ? questionCards : knowledgeCards;

  const cardBooks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of activeBookCards) {
      counts.set(card.book, (counts.get(card.book) ?? 0) + 1);
    }
    const ordered: Array<{ slug: string; label: { zh: string; en: string }; count: number }> = [];
    const seen = new Set<string>();
    for (const shelf of shelves) {
      for (const book of shelf.books) {
        const count = counts.get(book.slug);
        if (!count) continue;
        seen.add(book.slug);
        ordered.push({ slug: book.slug, label: bookTitle(book), count });
      }
    }
    for (const [slug, count] of counts) {
      if (seen.has(slug)) continue;
      ordered.push({ slug, label: { zh: slug, en: slug }, count });
    }
    return ordered;
  }, [activeBookCards, shelves]);

  useEffect(() => {
    if (
      (filter === "cards" || filter === "questions") &&
      bookFilter !== "all" &&
      !cardBooks.some((entry) => entry.slug === bookFilter)
    ) {
      setBookFilter("all");
    }
  }, [filter, bookFilter, cardBooks]);

  async function removeFavorite(item: Favorite) {
    if (writing.current) return;
    writing.current = true;
    setBusy("fav:" + item.book + "/" + item.chapter);
    setError(null);
    setAuthExpired(false);
    setFailed(null);
    try {
      await api("/api/favorites", "POST", { book: item.book, chapter: item.chapter, saved: false });
      setItems((current) => current?.filter((entry) => entry !== item) ?? null);
    } catch (caught: unknown) {
      setError(toError(caught));
      setAuthExpired(isAuthError(caught));
      setFailed({ kind: "favorite", item });
    } finally {
      writing.current = false;
      setBusy("");
    }
  }

  async function removeCard(item: FavoriteCardItem) {
    if (writing.current || !account) return;
    writing.current = true;
    const key = cardCompositeKey(item.book, item.chapter, item.cardKey);
    setBusy("card:" + key);
    setError(null);
    setAuthExpired(false);
    setFailed(null);
    try {
      await removeFavoriteCard(account, {
        book: item.book,
        chapter: item.chapter,
        cardKey: item.cardKey,
      });
      setCards((current) =>
        current?.filter((entry) => cardCompositeKey(entry.book, entry.chapter, entry.cardKey) !== key) ?? null,
      );
    } catch (caught: unknown) {
      setError(toError(caught));
      setAuthExpired(isAuthError(caught));
      setFailed({ kind: "card", item });
    } finally {
      writing.current = false;
      setBusy("");
    }
  }

  function retryFailed() {
    if (failed?.kind === "favorite") void removeFavorite(failed.item);
    else if (failed?.kind === "card") void removeCard(failed.item);
    else {
      setError(null);
      setAuthExpired(false);
      retry(attempt + 1);
    }
  }

  const loaded = items !== null && cards !== null;
  const bookCount = items?.filter((item) => !item.chapter).length ?? 0;
  const articleCount = (items?.length ?? 0) - bookCount;
  const cardCount = knowledgeCards.length;
  const questionCount = questionCards.length;
  const total = bookCount + articleCount + cardCount + questionCount;

  const searching = query.trim().length > 0;
  const needle = query.trim().toLowerCase();
  const bookNames = new Map(
    shelves.flatMap((shelf) =>
      shelf.books.map((book) => {
        const title = bookTitle(book);
        return [book.slug, `${title.zh} ${title.en} ${book.slug}`] as const;
      }),
    ),
  );
  const matches = (...parts: Array<string | null | undefined>) =>
    !needle || parts.join(" ").toLowerCase().includes(needle);

  const visibleEntries: LibraryEntry[] = [];
  if (items && (filter === "all" || filter === "books" || filter === "articles")) {
    for (const item of items) {
      if (filter === "books" && item.chapter) continue;
      if (filter === "articles" && !item.chapter) continue;
      if (!matches(bookNames.get(item.book), item.title?.zh, item.title?.en, item.chapter)) continue;
      visibleEntries.push({ kind: "favorite", book: item.book, item });
    }
  }
  if (cards && (filter === "all" || filter === "cards" || filter === "questions")) {
    for (const card of cards) {
      const isQuestion = isQuestionKind(card.cardKind);
      if (filter === "cards" && isQuestion) continue;
      if (filter === "questions" && !isQuestion) continue;
      if ((filter === "cards" || filter === "questions") && bookFilter !== "all" && card.book !== bookFilter) continue;
      const kindLabel = cardKindLabel(card.cardKind);
      if (
        !matches(
          bookNames.get(card.book),
          card.cardTitle,
          card.excerpt,
          card.chapterTitle?.zh,
          card.chapterTitle?.en,
          kindLabel.zh,
          kindLabel.en,
          isQuestion ? "题目 question" : undefined,
        )
      ) continue;
      visibleEntries.push({ kind: "card", book: card.book, item: card });
    }
  }

  const groups = groupLibrary(shelves, visibleEntries);
  const hasGroups = groups.length > 0;
  const hasOpen = openKeys.size > 0;
  const starFavorite = (item: Favorite) => (
    <Star
      saved
      busy={busy === "fav:" + item.book + "/" + item.chapter}
      disabled={!!busy || authExpired}
      onClick={() => void removeFavorite(item)}
    />
  );
  const starCard = (item: FavoriteCardItem, isQuestion: boolean) => (
    <Star
      saved
      busy={busy === "card:" + cardCompositeKey(item.book, item.chapter, item.cardKey)}
      disabled={!!busy || authExpired}
      labelZh={isQuestion ? "取消收藏题目" : "取消收藏知识卡片"}
      labelEn={isQuestion ? "Remove question from favorites" : "Remove knowledge card from favorites"}
      onClick={() => void removeCard(item)}
    />
  );

  return (
    <div className={`shell reader-interactions ${styles.page}`}>
      <PageHeading kind="favorites" zh="我的收藏" en="My favorites" />
      {error && authExpired ? (
        <SessionRecovery error={error.message} onRetry={retryFailed} />
      ) : (
        error && (
          <p role="alert">
            {error.message}
            {failed && (
              <>
                {" "}
                <button type="button" className="reader-action" onClick={retryFailed}>
                  <UiText zh="重试" en="Retry" />
                </button>
              </>
            )}
          </p>
        )
      )}
      {!loaded &&
        (error ? (
          authExpired ? null : (
            <button type="button" className="reader-action" onClick={retryFailed}>
              <UiText zh="重试" en="Retry" />
            </button>
          )
        ) : (
          <RocketLoader />
        ))}
      {loaded && (
        <>
          <div className={styles.tabs} role="group" {...uiLabel("收藏类型", "Favorite type")}>
            {(
              [
                ["all", "全部", "All", total],
                ["books", "书籍", "Books", bookCount],
                ["articles", "文章", "Articles", articleCount],
                ["cards", "知识卡片", "Knowledge cards", cardCount],
                ["questions", "题目", "Questions", questionCount],
              ] as const
            ).map(([key, zh, en, count]) => (
              <button
                type="button"
                key={key}
                data-flat-control=""
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                <UiText zh={zh} en={en} />
                <small>{count}</small>
              </button>
            ))}
            <div className={styles.tabTools}>
              <button
                type="button"
                className={styles.collapseAll}
                data-flat-control=""
                aria-disabled={!hasGroups}
                {...uiLabel(hasOpen ? "全部收起" : "全部展开", hasOpen ? "Collapse all" : "Expand all")}
                onClick={() => {
                  if (!hasGroups) return;
                  if (hasOpen) setCollapseSignal((value) => value + 1);
                  else setExpandSignal((value) => value + 1);
                }}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={hasOpen ? "m7 5 5 5 5-5M7 19l5-5 5 5" : "m7 9 5-5 5 5M7 15l5 5 5-5"} />
                </svg>
              </button>
              <div className={styles.searchWrap}>
                <svg className={styles.searchIcon} aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  {...uiLabel("搜索收藏", "Search favorites")}
                  {...uiPlaceholder("搜索书名、文章、卡片或题目", "Search books, articles, cards or questions")}
                />
              </div>
            </div>
          </div>

          {(filter === "cards" || filter === "questions") && cardBooks.length > 0 && (
            <div
              className={styles.bookFilters}
              role="group"
              {...(filter === "questions"
                ? uiLabel("按书目筛选题目", "Filter questions by book")
                : uiLabel("按书目筛选", "Filter by book"))}
            >
              <button
                type="button"
                data-flat-control=""
                className={styles.filterPill}
                aria-pressed={bookFilter === "all"}
                onClick={() => setBookFilter("all")}
              >
                <UiText zh="全部课程" en="All courses" />
                <small>{filter === "questions" ? questionCount : cardCount}</small>
              </button>
              {cardBooks.map((entry) => (
                <button
                  type="button"
                  key={entry.slug}
                  data-flat-control=""
                  className={styles.filterPill}
                  aria-pressed={bookFilter === entry.slug}
                  onClick={() => setBookFilter(entry.slug)}
                >
                  <UiText {...entry.label} />
                  <small>{entry.count}</small>
                </button>
              ))}
            </div>
          )}

          <div key={`${filter}:${bookFilter}`} className={styles.results}>
            {!groups.length && (
              <p className={styles.empty}>
                {searching ? (
                  <UiText zh="没有匹配的收藏" en="No matching favorites" />
                ) : filter === "questions" ? (
                  <UiText zh="暂无收藏的题目" en="No saved questions yet" />
                ) : filter === "cards" ? (
                  <UiText zh="暂无收藏的知识卡片" en="No saved knowledge cards yet" />
                ) : filter === "books" ? (
                  <UiText zh="暂无收藏的书籍" en="No saved books yet" />
                ) : filter === "articles" ? (
                  <UiText zh="暂无收藏的文章" en="No saved articles yet" />
                ) : (
                  <UiText zh="暂无收藏" en="No favorites yet" />
                )}
              </p>
            )}
            {groups.map(({ slug, label, books }, groupIndex) => {
              const groupCount = [...books.values()].reduce((sum, entry) => sum + entry.items.length, 0);
              return (
              <LibraryGroup
                key={slug}
                label={label}
                count={groupCount}
                defaultOpen={true}
                forceOpen={searching}
                expandSignal={expandSignal}
              >
                {[...books].map(([key, { book, items: entries }], bookIndex) => {
                  const favorites = entries.filter(
                    (entry): entry is Extract<LibraryEntry, { kind: "favorite" }> => entry.kind === "favorite",
                  );
                  const volumeCards = entries.filter(
                    (entry): entry is Extract<LibraryEntry, { kind: "card" }> => entry.kind === "card",
                  );
                  const savedBook = favorites.find((entry) => !entry.item.chapter)?.item;
                  const savedArticles = favorites.filter((entry) => entry.item.chapter).map((entry) => entry.item);
                  const articleCount = savedArticles.length;
                  const cardCount = volumeCards.length;
                  const bookKey = `book:${key}`;
                  const bookOpen = openKeys.has(bookKey);

                  return (
                    <FavoriteBookFold
                      key={key}
                      book={book}
                      slug={key}
                      eager={groupIndex === 0 && bookIndex < 4}
                      defaultOpen={false}
                      forceOpen={searching}
                      collapseSignal={collapseSignal}
                      expandSignal={expandSignal}
                      onOpenChange={(open) => reportOpen(bookKey, open)}
                      onWarm={() => warmBookCards(account, volumeCards)}
                      action={savedBook && starFavorite(savedBook)}
                      meta={
                        <UiText
                          zh={`${articleCount} 篇文章 · ${cardCount} 张卡片`}
                          en={`${articleCount} ${articleCount === 1 ? "article" : "articles"} · ${cardCount} ${cardCount === 1 ? "card" : "cards"}`}
                        />
                      }
                    >
                      {savedBook && (
                        <div className={`${styles.row} ${styles.articleRow}`} key="book">
                          <div className={styles.articleMain}>
                            <span className={styles.typeTag}><UiText zh="书籍" en="Book" /></span>
                            {savedBook.href && savedBook.title ? (
                              <Link prefetch={false} href={savedBook.href} className={styles.articleLink}>
                                <UiText {...savedBook.title} />
                              </Link>
                            ) : (
                              <span className={styles.articleUnavailable}>
                                <UiText zh="内容已下架" en="Content unavailable" />
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                      {savedArticles.map((item) => (
                        <div className={`${styles.row} ${styles.articleRow}`} key={`art:${item.chapter}`}>
                          <div className={styles.articleMain}>
                            <span className={styles.typeTag}><UiText zh="文章" en="Article" /></span>
                            {item.href && item.title ? (
                              <Link prefetch={false} href={item.href} className={styles.articleLink}>
                                <UiText {...item.title} />
                              </Link>
                            ) : (
                              <span className={styles.articleUnavailable}>
                                <UiText zh="内容已下架" en="Content unavailable" /> · {item.chapter}
                              </span>
                            )}
                          </div>
                          {starFavorite(item)}
                        </div>
                      ))}
                      {volumeCards.length > 0 && (
                        <div className={styles.savedCardList}>
                          {volumeCards.map(({ item: card }) => {
                            const isQuestion = isQuestionKind(card.cardKind);
                            const kindLabel = cardKindLabel(card.cardKind);
                            const cardKeyId = cardCompositeKey(card.book, card.chapter, card.cardKey);
                            const showExcerpt = Boolean(card.excerpt && card.excerpt !== card.cardTitle);
                            const showSubKind =
                              card.cardKind !== "card" &&
                              (!isQuestion || card.cardKind !== "question");
                            const goAction = card.href ? (
                              <Link prefetch={false} href={card.href} className={styles.goButton}>
                                <UiText zh="前往" en="Go to" />
                                <span aria-hidden="true">↗</span>
                              </Link>
                            ) : (
                              <span className={styles.cardUnavailable}>
                                <UiText zh="原内容已下架" en="Source unavailable" />
                              </span>
                            );

                            return (
                              <article className={styles.savedCard} key={`card:${account ?? "none"}:${cardKeyId}`}>
                                <div className={styles.savedCardHead}>
                                  <div className={styles.cardMeta}>
                                    <span className={styles.typeTag}>
                                      {isQuestion ? (
                                        <UiText zh="题目" en="Question" />
                                      ) : (
                                        <UiText zh="知识卡片" en="Card" />
                                      )}
                                    </span>
                                    {showSubKind && (
                                      <span className={styles.cardPill}>
                                        <UiText {...kindLabel} />
                                      </span>
                                    )}
                                    {card.chapterTitle ? (
                                      <span className={styles.cardChapter}>
                                        <UiText {...card.chapterTitle} />
                                      </span>
                                    ) : (
                                      <span className={styles.cardUnavailable}>
                                        <UiText zh="内容已下架" en="Content unavailable" /> · {card.chapter}
                                      </span>
                                    )}
                                  </div>
                                  {starCard(card, isQuestion)}
                                </div>
                                {isQuestion ? (
                                  <>
                                    <div className={styles.cardTitle}>
                                      <InlineMarkdown>{card.cardTitle}</InlineMarkdown>
                                    </div>
                                    <QuestionReview
                                      account={account}
                                      book={card.book}
                                      chapter={card.chapter}
                                      cardKey={card.cardKey}
                                      available={card.available}
                                      excerpt={showExcerpt ? card.excerpt : ""}
                                      action={goAction}
                                      cachedQuestion={
                                        account
                                          ? resolvedQuestionCache.current.get(
                                              `${account}\u0000${card.book}\u0000${card.chapter}\u0000${card.cardKey}`,
                                            )
                                          : undefined
                                      }
                                      loadQuestionData={loadQuestionData}
                                      onWarmQuestion={
                                        account && card.available
                                          ? () => {
                                              void loadQuestionData(account, card.book, card.chapter, card.cardKey).catch(() => {});
                                            }
                                          : undefined
                                      }
                                    />
                                  </>
                                ) : (
                                  <>
                                    <SavedKnowledgeCard
                                      account={account}
                                      card={card}
                                      expanded={bookOpen}
                                      cachedContent={
                                        account
                                          ? resolvedChapterCache.current
                                              .get(`${account}\u0000${card.book}\u0000${card.chapter}`)
                                              ?.get(card.cardKey)
                                          : undefined
                                      }
                                      loadContents={loadCardContents}
                                    />
                                    <div className={styles.savedCardFoot}>{goAction}</div>
                                  </>
                                )}
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </FavoriteBookFold>
                  );
                })}
              </LibraryGroup>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
