"use client";

import "@/app/shelf-and-recents.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookCover } from "@/components/book-cover";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { RocketLoader } from "@/components/rocket-loader";
import { UiText } from "@/components/ui-text";
import { useContent } from "@/content/client";
import type { Book, Chapter } from "@/content/types";
import { api } from "@/lib/api";
import { bookTitle } from "@/lib/book-titles";
import { chapterGroupOf, chapterNumberLabel } from "@/lib/chapter-label";
import { contentTypeLabel } from "@/lib/content-labels";
import { pickVersion } from "@/lib/language";
import { useReadingState } from "@/lib/reading-state-client";
import type {
  ReadingHistoryBookCount,
  ReadingHistoryPage,
  ReadingProgressEntry,
} from "@/lib/reading-state-types";
import { uiLabel } from "@/lib/ui-language";

type BadgeText = { zh: string; en: string };

function chapterBadge(book: Book, chapter: Chapter): BadgeText {
  const group = chapterGroupOf(chapter, book.groups);
  if (group) {
    if (group.id === "course") return { zh: group.title || "课程", en: "Course" };
    if (group.id === "homework") return { zh: group.title || "作业", en: "Homework" };
    return { zh: group.title, en: group.title };
  }
  if (chapter.versions.zh && chapter.versions.en) {
    return { zh: "双语", en: "Bilingual" };
  }
  if (book.submission) return { zh: "投稿", en: "Submission" };
  if (book.contentType) {
    const label = contentTypeLabel(book.contentType);
    return { zh: label, en: label === "系统课程" ? "Course" : label };
  }
  return { zh: "阅读", en: "Notes" };
}

function formatRelativeTime(timestamp: number): { zh: string; en: string } {
  if (!timestamp) return { zh: "较早", en: "Earlier" };
  const diff = Math.max(0, Date.now() - timestamp);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return { zh: "刚刚", en: "Just now" };
  if (diff < hour) {
    const mins = Math.floor(diff / minute);
    return { zh: `${mins} 分钟前`, en: `${mins}m ago` };
  }
  if (diff < day) {
    const hours = Math.floor(diff / hour);
    return { zh: `${hours} 小时前`, en: `${hours}h ago` };
  }
  const days = Math.floor(diff / day);
  if (days === 1) return { zh: "昨天", en: "Yesterday" };
  if (days < 7) return { zh: `${days} 天前`, en: `${days}d ago` };
  const date = new Date(timestamp);
  const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return { zh: iso, en: iso };
}

type TimePeriodKey = "today" | "week" | "earlier";

function classifyPeriod(timestamp: number, startOfToday: number, startOfWeek: number): TimePeriodKey {
  if (timestamp >= startOfToday) return "today";
  if (timestamp >= startOfWeek) return "week";
  return "earlier";
}

const PERIOD_LABELS: Record<TimePeriodKey, { zh: string; en: string }> = {
  today: { zh: "今天", en: "Today" },
  week: { zh: "近 7 天", en: "Last 7 days" },
  earlier: { zh: "更早", en: "Earlier" },
};

export function ContinueReading() {
  const { books } = useContent();
  const { state } = useReadingState();
  const [historyOpen, setHistoryOpen] = useState(false);

  const cards = useMemo(() => {
    const seenBuckets = new Set<string>();
    const result: {
      entry: ReadingProgressEntry;
      book: Book;
      chapter: Chapter;
      bucket: string;
      badge: BadgeText;
    }[] = [];

    for (const entry of state?.progress ?? []) {
      const book = books.find((b) => b.slug === entry.book);
      const chapter = book?.chapters.find((c) => c.slug === entry.chapter);
      if (!book || !chapter) continue;
      const bucket = `${book.slug}:${chapter.group ?? "default"}`;
      if (seenBuckets.has(bucket)) continue;
      seenBuckets.add(bucket);
      result.push({
        entry,
        book,
        chapter,
        bucket,
        badge: chapterBadge(book, chapter),
      });
      if (result.length >= 4) break;
    }
    return result;
  }, [books, state]);

  if (!cards.length) return null;

  return (
    <section className="recents-section" {...uiLabel("最近学习", "Recent reading")}>
      <div className="recents-section__head">
        <h2 className="recents-section__title" id="continue-heading">
          <UiText zh="最近学习" en="Recent reading" />
        </h2>
        <button
          type="button"
          className="recents-more-link"
          onClick={() => setHistoryOpen(true)}
          {...uiLabel("查看全部阅读记录", "View all reading history")}
        >
          <UiText zh="全部记录" en="All history" />
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>

      <div className="recents-grid">
        {cards.map(({ entry, book, chapter, bucket, badge }) => {
          const title = bookTitle(book);
          const chZh = pickVersion(chapter.versions).title;
          const chEn = chapter.versions.en?.title ?? chZh;
          const num = chapterNumberLabel(chapter);
          const pct = Math.max(0, Math.min(100, Math.floor(entry.resume)));
          const href = `/books/${book.slug}/${chapter.slug}/`;
          return (
            <Link key={bucket} prefetch={false} href={href} className="recent-card">
              <div className="recent-cover-wrap">
                <span className="book3d" data-book={book.slug}>
                  <span className="book3d-cover">
                    <BookCover book={book} size="sm" priority />
                  </span>
                </span>
              </div>
              <div className="recent-info">
                <span className="recent-book" title={title.zh}>
                  <UiText zh={title.zh} en={title.en} />
                </span>
                <span className="recent-chapter" title={`${num} · ${chZh}`}>
                  <UiText zh={`${num} · ${chZh}`} en={`${num} · ${chEn}`} />
                </span>
                <div className="recent-progress-row">
                  <span className="recent-bar" aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                  </span>
                  <span className="recent-pct">{pct}%</span>
                </div>
                <div className="recent-foot">
                  <span className="recent-go">
                    <UiText zh="继续阅读" en="Continue" />
                    <span className="recent-go__arr" aria-hidden="true">
                      →
                    </span>
                  </span>
                  <span className="lm-tag-pill">
                    <UiText zh={badge.zh} en={badge.en} />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {historyOpen && <ReadingHistoryDialog books={books} onClose={() => setHistoryOpen(false)} />}
    </section>
  );
}

function ReadingHistoryDialog({
  books,
  onClose,
}: {
  books: Book[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const [selectedBook, setSelectedBook] = useState<string>("all");
  const [items, setItems] = useState<ReadingProgressEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [bookCounts, setBookCounts] = useState<ReadingHistoryBookCount[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const bookMap = useMemo(() => new Map(books.map((book) => [book.slug, book])), [books]);

  const fetchPage = useCallback(async (bookSlug: string, before: string | null, append: boolean) => {
    const id = ++requestIdRef.current;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ history: "1", limit: "20" });
      if (bookSlug !== "all") params.set("book", bookSlug);
      if (before) params.set("before", before);
      const data = await api<ReadingHistoryPage>(`/api/reading-state?${params.toString()}`);
      if (requestIdRef.current !== id) return;
      setItems((prev) => (append ? [...prev, ...data.items] : data.items));
      setNextCursor(data.next);
      if (!before && bookSlug === "all") {
        setBookCounts(data.books ?? []);
        setTotalCount(data.total ?? data.items.length);
      }
    } catch (caught) {
      if (requestIdRef.current !== id) return;
      setError(caught instanceof Error ? caught.message : "无法读取阅读记录 / Unable to load reading history");
    } finally {
      if (requestIdRef.current === id) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    void fetchPage("all", null, false);
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [fetchPage]);

  const handleSelectBook = (slug: string) => {
    if (slug === selectedBook) return;
    setSelectedBook(slug);
    setItems([]);
    setNextCursor(null);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    void fetchPage(slug, null, false);
  };

  const grouped = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const buckets: Record<TimePeriodKey, { entry: ReadingProgressEntry; book: Book; chapter: Chapter }[]> = {
      today: [],
      week: [],
      earlier: [],
    };
    for (const entry of items) {
      const book = bookMap.get(entry.book);
      const chapter = book?.chapters.find((c) => c.slug === entry.chapter);
      if (!book || !chapter) continue;
      const period = classifyPeriod(entry.lastReadAt, startOfToday, startOfWeek);
      buckets[period].push({ entry, book, chapter });
    }
    return (["today", "week", "earlier"] as const)
      .map((key) => ({ key, entries: buckets[key] }))
      .filter((group) => group.entries.length > 0);
  }, [items, bookMap]);

  const visibleBookCounts = useMemo(
    () => bookCounts.filter((entry) => bookMap.has(entry.book)),
    [bookCounts, bookMap],
  );

  const dialogNode = (
    <dialog
      ref={dialogRef}
      className="history-dialog"
      aria-labelledby="history-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="history-dialog__head">
        <h2 className="history-dialog__title" id="history-dialog-title">
          <UiText zh="全部阅读记录" en="All reading history" />
        </h2>
        <button type="button" className="lm-pill-btn" onClick={onClose}>
          <UiText zh="关闭" en="Close" />
        </button>
      </div>

      <div
        className="history-dialog__filters"
        role="group"
        {...uiLabel("按书籍筛选", "Filter by book")}
      >
        <button
          type="button"
          className="lm-pill-btn"
          aria-pressed={selectedBook === "all"}
          onClick={() => handleSelectBook("all")}
        >
          <UiText
            zh={totalCount > 0 ? `全部 (${totalCount})` : "全部"}
            en={totalCount > 0 ? `All (${totalCount})` : "All"}
          />
        </button>
        {visibleBookCounts.map(({ book: slug, count }) => {
          const book = bookMap.get(slug);
          if (!book) return null;
          const title = bookTitle(book);
          return (
            <button
              key={slug}
              type="button"
              className="lm-pill-btn"
              aria-pressed={selectedBook === slug}
              onClick={() => handleSelectBook(slug)}
            >
              <UiText zh={`${title.zh} (${count})`} en={`${title.en} (${count})`} />
            </button>
          );
        })}
      </div>

      <div ref={bodyRef} className="history-dialog__body">
        {loading ? (
          <div style={{ padding: "32px 0" }}>
            <RocketLoader compact />
          </div>
        ) : error ? (
          <div className="history-dialog__empty">
            <p role="alert">{error}</p>
            <button
              type="button"
              className="lm-pill-btn"
              onClick={() => void fetchPage(selectedBook, null, false)}
            >
              <UiText zh="重试" en="Retry" />
            </button>
          </div>
        ) : !grouped.length ? (
          <p className="history-dialog__empty">
            <UiText zh="暂无阅读记录" en="No reading history yet" />
          </p>
        ) : (
          <>
            {grouped.map((group) => (
              <div key={group.key}>
                <div className="history-group-title">
                  <UiText zh={PERIOD_LABELS[group.key].zh} en={PERIOD_LABELS[group.key].en} />
                </div>
                <ul className="history-list">
                  {group.entries.map(({ entry, book, chapter }) => {
                    const title = bookTitle(book);
                    const chZh = pickVersion(chapter.versions).title;
                    const chEn = chapter.versions.en?.title ?? chZh;
                    const num = chapterNumberLabel(chapter);
                    const badge = chapterBadge(book, chapter);
                    const pct = Math.max(0, Math.min(100, Math.floor(entry.resume)));
                    const rel = formatRelativeTime(entry.lastReadAt);
                    const href = `/books/${book.slug}/${chapter.slug}/`;
                    return (
                      <li key={`${entry.book}/${entry.chapter}`}>
                        <Link
                          prefetch={false}
                          href={href}
                          className="history-row"
                          onClick={onClose}
                        >
                          <div className="history-row__main">
                            <div className="history-row__title">
                              <span className="history-row__book">
                                <UiText zh={title.zh} en={title.en} />
                              </span>
                              <span className="lm-tag-pill">
                                <UiText zh={badge.zh} en={badge.en} />
                              </span>
                            </div>
                            <span className="history-row__chapter" title={`${num} · ${chZh}`}>
                              <UiText zh={`${num} · ${chZh}`} en={`${num} · ${chEn}`} />
                            </span>
                          </div>
                          <div className="history-row__meta">
                            <span className="history-row__time">
                              <UiText zh={rel.zh} en={rel.en} />
                            </span>
                            <span className="history-row__pct">
                              {pct >= 100 ? "✓ 100%" : `${pct}%`}
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {nextCursor && (
              <div className="history-dialog__more">
                <button
                  type="button"
                  className="lm-pill-btn"
                  disabled={loadingMore}
                  onClick={() => void fetchPage(selectedBook, nextCursor, true)}
                >
                  {loadingMore ? (
                    <UiText zh="加载中…" en="Loading…" />
                  ) : (
                    <UiText zh="加载更多" en="Load more" />
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );

  if (typeof document === "undefined") return null;
  return createPortal(dialogNode, document.body);
}
