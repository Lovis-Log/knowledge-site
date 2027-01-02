"use client";

import "@/app/shelf-and-recents.css";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { BookCover } from "@/components/book-cover";
import { FastTooltip } from "@/components/fast-tooltip";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { UiText } from "@/components/ui-text";
import { useContent } from "@/content/client";
import type { Book, Chapter } from "@/content/types";
import { bookTitle } from "@/lib/book-titles";
import { chapterGroupOf } from "@/lib/chapter-label";
import { contentTypeLabel } from "@/lib/content-labels";
import { pickVersion } from "@/lib/language";
import type { ReadingProgressEntry, ReadingState } from "@/lib/reading-state-types";
import { uiLabel } from "@/lib/ui-language";

type BadgeText = { zh: string; en: string };

const loadReadingHistoryDialog = () =>
  import("@/components/reading-history-dialog").then((mod) => mod.ReadingHistoryDialog);

const ReadingHistoryDialog = dynamic(loadReadingHistoryDialog, { ssr: false });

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

export function ContinueReading({ state }: { state: ReadingState | null }) {
  const { books } = useContent();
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
          onPointerEnter={() => void loadReadingHistoryDialog()}
          onFocus={() => void loadReadingHistoryDialog()}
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
          const pct = Math.max(0, Math.min(100, Math.floor(entry.resume)));
          const href = `/books/${book.slug}/${chapter.slug}/`;
          return (
            <Link key={bucket} prefetch={false} intentPrefetch href={href} className="recent-card">
              <div className="recent-cover-wrap">
                <span className="book3d" data-book={book.slug}>
                  <span className="book3d-cover">
                    <BookCover book={book} size="sm" priority />
                  </span>
                </span>
              </div>
              <div className="recent-info">
                <FastTooltip zh={title.zh} en={title.en}>
                  <span className="recent-book">
                    <UiText zh={title.zh} en={title.en} />
                  </span>
                </FastTooltip>
                <FastTooltip zh={chZh} en={chEn}>
                  <span className="recent-chapter">
                    <UiText zh={chZh} en={chEn} />
                  </span>
                </FastTooltip>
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
