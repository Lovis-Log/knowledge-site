"use client";

import { useRef, type CSSProperties, type MouseEvent } from "react";
import { UiText, UiCount } from "@/components/ui-text";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { BookCover } from "@/components/book-cover";
import { FastTooltip } from "@/components/fast-tooltip";
import { useBookSpread } from "@/components/book-spread-dialog";
import type { Book } from "@/content/types";
import { contentTypeLabel } from "@/lib/content-labels";
import { bookGroupHref, validChapterGroup } from "@/lib/crumbs";
import { bookTitle } from "@/lib/book-titles";
import { studyPeriodLabel } from "@/lib/study-period";
import { uiLabel } from "@/lib/ui-language";

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function BookCard({
  book,
  index = 0,
  priority = false,
  eager = false,
}: {
  book: Book;
  index?: number;
  priority?: boolean;
  eager?: boolean;
}) {
  const spread = useBookSpread();
  const cardRef = useRef<HTMLElement>(null);
  const href = bookGroupHref(book.slug, validChapterGroup(book.groups, "course")?.id);
  const title = bookTitle(book);
  const isCollection = book.collection && !book.submission;
  const badge = book.submission
    ? { zh: "投稿", en: "Submission" }
    : isCollection
      ? { zh: "多来源", en: "Multiple sources" }
      : book.contentType
        ? { zh: contentTypeLabel(book.contentType), en: undefined }
        : null;
  const grade = studyPeriodLabel(book);

  const handleOpen = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!spread || !isPlainLeftClick(event)) return;
    event.preventDefault();
    spread.openBook(book, cardRef.current);
  };

  const warmCover = () => {
    const img = cardRef.current?.querySelector<HTMLImageElement>(".book-cover__img");
    if (img && !img.complete) return;
    void img?.decode?.().catch(() => {});
  };

  return (
    <article
      ref={cardRef}
      className="book-card book-card--shelf"
      style={{ "--i": index } as CSSProperties}
      onPointerEnter={warmCover}
      onFocus={warmCover}
    >
      <Link
        prefetch={false}
        href={href}
        className="book-card__cover"
        onClick={handleOpen}
        {...uiLabel(title.zh, title.en)}
      >
        <div className="book3d-slot">
          <span className="book3d" data-book={book.slug}>
            <span className="book3d-cover">
              <BookCover book={book} priority={priority} eager={eager} />
            </span>
          </span>
        </div>
      </Link>
      <div className="book-card__body">
        <FastTooltip zh={title.zh} en={title.en}>
          <h3 className="book-card__title">
            <Link href={href} prefetch={false} onClick={handleOpen}>
              <UiText zh={title.zh} en={title.en} />
            </Link>
          </h3>
        </FastTooltip>
        <div className="book-card__submeta">
          {grade ? (
            <span className="book-card__tag-pill">
              <UiText zh={grade.zh} en={grade.en} />
            </span>
          ) : badge ? (
            <span className="book-card__tag-pill">
              <UiText zh={badge.zh} en={badge.en} />
            </span>
          ) : null}
          <span className="book-card__chapter-count">
            <UiCount count={book.chapters.length} kind="chapters" />
          </span>
        </div>
      </div>
    </article>
  );
}
