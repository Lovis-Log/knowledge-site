"use client";

import { dismissDialog } from "@/lib/ui-motion";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FastTooltip } from "@/components/fast-tooltip";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { RocketLoader } from "@/components/rocket-loader";
import { UiText } from "@/components/ui-text";
import type { Book, Chapter } from "@/content/types";
import { api } from "@/lib/api";
import { bookTitle } from "@/lib/book-titles";
import { chapterGroupOf, chapterNumberLabel } from "@/lib/chapter-label";
import { isRedundantChapterNumber } from "@/lib/chapter-label-dedup";
import { contentTypeLabel } from "@/lib/content-labels";
import { pickVersion } from "@/lib/language";
import type {
  ReadingHistoryBookCount,
  ReadingHistoryPage,
  ReadingProgressEntry,
} from "@/lib/reading-state-types";
import { uiLabel } from "@/lib/ui-language";

type BadgeText = { zh: string; en: string };
type TimePeriodKey = "today" | "week" | "earlier";

const PERIOD_LABELS: Record<TimePeriodKey, { zh: string; en: string }> = {
  today: { zh: "今天", en: "Today" },
  week: { zh: "近 7 天", en: "Last 7 days" },
  earlier: { zh: "更早", en: "Earlier" },
};

function chapterBadge(book: Book, chapter: Chapter): BadgeText {
  const group = chapterGroupOf(chapter, book.groups);
  if (group) {
    if (group.id === "course") return { zh: group.title || "课程", en: "Course" };
    if (group.id === "exam") return { zh: group.title || "试卷", en: "Exams" };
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

function classifyPeriod(timestamp: number, startOfToday: number, startOfWeek: number): TimePeriodKey {
  if (timestamp >= startOfToday) return "today";
  if (timestamp >= startOfWeek) return "week";
  return "earlier";
}

export function ReadingHistoryDialog({
  books,
  onClose,
}: {
  books: Book[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const [owner, setOwner] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const clearButton = useRef<HTMLButtonElement>(null);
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
      setOwner(data.account);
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

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyPaddingRight = body.style.paddingRight;
    const scrollbarWidth = Math.max(0, window.innerWidth - root.clientWidth);
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      const paddingRight = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${paddingRight + scrollbarWidth}px`;
    }
    return () => {
      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;
      body.style.paddingRight = previousBodyPaddingRight;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onWheel = (event: WheelEvent) => {
      let scroller: HTMLElement | null = null;
      let node: Element | null = event.target instanceof Element ? event.target : null;
      while (node && node !== dialog) {
        if (node instanceof HTMLElement) {
          const style = window.getComputedStyle(node);
          const scrollableY = style.overflowY === "auto" || style.overflowY === "scroll";
          if (scrollableY && node.scrollHeight > node.clientHeight + 1) {
            scroller = node;
            break;
          }
        }
        node = node.parentElement;
      }
      if (!scroller) {
        event.preventDefault();
        return;
      }
      const delta = event.deltaY;
      if (delta === 0) return;
      const atTop = scroller.scrollTop <= 0;
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
      if ((delta < 0 && atTop) || (delta > 0 && atBottom)) {
        event.preventDefault();
      }
    };
    dialog.addEventListener("wheel", onWheel, { passive: false });
    return () => dialog.removeEventListener("wheel", onWheel);
  }, []);

  const dismissClear = () => {
    setConfirming(false);
    clearButton.current?.focus({ preventScroll: true });
  };

  async function clearHistory() {
    if (!owner || clearing) return;
    setClearing(true);
    try {
      await api("/api/reading-state", "POST", { action: "clear-old-history", account: owner });
      setSelectedBook("all");
      setItems([]);
      setBookCounts([]);
      setTotalCount(0);
      setNextCursor(null);
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
      await fetchPage("all", null, false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "清理失败 / Cleanup failed");
    } finally {
      setClearing(false);
      setConfirming(false);
      requestAnimationFrame(() => clearButton.current?.focus({ preventScroll: true }));
    }
  }

  const handleSelectBook = (slug: string) => {
    if (clearing) return;
    setConfirming(false);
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

  const dismiss = () => dismissDialog(dialogRef.current, onClose);
  const dialogNode = (
    <dialog
      ref={dialogRef}
      className="history-dialog"
      aria-labelledby="history-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (confirming) dismissClear();
        else dismiss();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) dismiss();
      }}
    >
      <div className="history-dialog__head">
        <h2 className="history-dialog__title" id="history-dialog-title">
          <UiText zh="全部阅读记录" en="All reading history" />
        </h2>
        <div className="history-clear">
          <button ref={clearButton} type="button" className="lm-pill-btn" aria-expanded={confirming}
            aria-describedby="history-clear-tip" disabled={!owner || loading || loadingMore || clearing}
            onClick={() => setConfirming(!confirming)}>
            <UiText zh="清理" en="Clean up" />
          </button>
          <span id="history-clear-tip" role="tooltip"><UiText zh="清理一个月以前的阅读记录，保留进度" en="Hide history older than one month and keep reading progress" /></span>
        </div>
        <button type="button" className="lm-pill-btn" onClick={dismiss}>
          <UiText zh="关闭" en="Close" />
        </button>
      </div>

      {confirming && <div className="history-confirm" role="group" {...uiLabel("确认清理", "Confirm cleanup")}>
        <span><UiText zh="清理所有书籍一个月以前的记录？续读位置和进度会保留。" en="Clear history older than one month for all books? Your place and progress will be kept." /></span>
        <button type="button" className="lm-pill-btn" disabled={clearing} onClick={dismissClear}><UiText zh="取消" en="Cancel" /></button>
        <button type="button" className="lm-pill-btn" disabled={clearing} onClick={clearHistory}><UiText zh="确认清理" en="Confirm" /></button>
      </div>}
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
                    const redundant = isRedundantChapterNumber(num, [chZh, chEn]);
                    const chapterZh = num && !redundant ? `${num} · ${chZh}` : chZh;
                    const chapterEn = num && !redundant ? `${num} · ${chEn}` : chEn;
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
                              <FastTooltip zh={title.zh} en={title.en}>
                                <span className="history-row__book">
                                  <UiText zh={title.zh} en={title.en} />
                                </span>
                              </FastTooltip>
                              <span className="lm-tag-pill">
                                <UiText zh={badge.zh} en={badge.en} />
                              </span>
                            </div>
                            <FastTooltip zh={chapterZh} en={chapterEn}>
                              <span className="history-row__chapter">
                                <UiText zh={chapterZh} en={chapterEn} />
                              </span>
                            </FastTooltip>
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
