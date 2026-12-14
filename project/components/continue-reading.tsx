"use client";

import { UiText } from "@/components/ui-text";

import { uiLabel } from "@/lib/ui-language";
import { ReaderLink as Link } from "./navigation-feedback";
import { useReadingState } from "@/lib/reading-state-client";

import { useContent } from "@/content/client";

export function ContinueReading() {
  const { books } = useContent();
  const { state } = useReadingState();
  // Only resolve recent entries, skipping chapters no longer published.
  let item;
  for (const entry of state?.progress ?? []) {
    const book = books.find(b => b.slug === entry.book);
    const chapter = book?.chapters.find(c => c.slug === entry.chapter);
    if (book && chapter) {
      item = { ...entry, bookTitle: book.title, title: chapter.versions.zh?.title ?? chapter.versions.en?.title ?? "" };
      break;
    }
  }
  if (!item) return null;

  return (
    <section className="continue" {...uiLabel("继续阅读")}>
      <p className="continue__kicker" id="continue-heading" {...uiLabel("继续阅读")}>
        <UiText zh="继续阅读" />
      </p>
      <Link href={`/books/${item.book}/${item.chapter}/`} className="continue__link">
        <span className="continue__book">{item.bookTitle}</span>
        <span className="continue__title">{item.title}</span>
        <span className="continue__arrow" aria-hidden="true">
          →
        </span>
      </Link>
    </section>
  );
}
