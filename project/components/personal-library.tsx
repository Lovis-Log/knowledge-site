"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import type { Book } from "@/content/types";
import { bookTitle } from "@/lib/book-titles";
import { ReaderLink } from "./navigation-feedback";
import { BookCover } from "./book-cover";
import { HighlightText } from "./search-highlight-text";
import { UiPair, UiText } from "./ui-text";
import styles from "./personal-library.module.css";

type Label = { zh: string; en: string };
export type Shelf = { slug: string; label: Label; books: Book[] };

export function groupLibrary<T extends { book: string }>(shelves: Shelf[], items: T[]) {
  const lookup = new Map(shelves.flatMap(shelf => shelf.books.map(book => [book.slug, { shelf, book }] as const)));
  const groups = new Map<string, { slug: string; label: Label; books: Map<string, { book?: Book; items: T[] }> }>();
  for (const item of items) {
    const found = lookup.get(item.book);
    const { slug, label } = found?.shelf ?? { slug: "unknown", label: { zh: "其他", en: "Other" } };
    if (!groups.has(slug)) groups.set(slug, { slug, label, books: new Map() });
    const books = groups.get(slug)!.books;
    if (!books.has(item.book)) books.set(item.book, { book: found?.book, items: [] });
    books.get(item.book)!.items.push(item);
  }
  return [...groups.values()];
}

function useCollapsible({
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
    if (forceOpen && !prevForceOpen.current) {
      setOpen(true);
    } else if (!forceOpen && prevForceOpen.current) {
      setOpen(defaultOpen);
    }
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

export function BookCover3D({ book, eager = false }: { book: Book; eager?: boolean }) {
  return (
    <span className={styles.book3dSlot} data-book={book.slug}>
      <span className={styles.book3d}>
        <span className={styles.book3dCover}>
          <BookCover book={book} size="sm" eager={eager} />
        </span>
      </span>
    </span>
  );
}

export function LibraryGroup({
  label,
  count,
  defaultOpen = true,
  forceOpen,
  collapseSignal,
  expandSignal,
  onOpenChange,
  children,
}: {
  label: Label;
  count?: number;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  collapseSignal?: number;
  expandSignal?: number;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useCollapsible({ defaultOpen, forceOpen, collapseSignal, expandSignal, onOpenChange });
  return (
    <section className={styles.group}>
      <h2 className={styles.groupHeading}>
        <button
          type="button"
          data-flat-control=""
          className={styles.groupToggle}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className={styles.groupBar} aria-hidden="true" />
          <span className={styles.groupLabel}><UiText {...label} /></span>
          {typeof count === "number" && <small className={styles.groupCount}>{count}</small>}
          <svg
            className={styles.groupChevron}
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
          <span className={styles.groupRule} aria-hidden="true" />
        </button>
      </h2>
      <div className={styles.groupReveal} inert={!open} data-open={open}>
        <div className={styles.groupRevealInner}>
          <div className={styles.groupBody}>{children}</div>
        </div>
      </div>
    </section>
  );
}

export function Fold({
  heading,
  children,
  level = 3,
  defaultOpen = true,
  forceOpen,
  collapseSignal,
  expandSignal,
  onOpenChange,
}: {
  heading: ReactNode;
  children: ReactNode;
  level?: number;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  collapseSignal?: number;
  expandSignal?: number;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useCollapsible({ defaultOpen, forceOpen, collapseSignal, expandSignal, onOpenChange });

  return <div className={styles.fold} data-level={level}>
    <div role="heading" aria-level={level}>
      <button className={styles.disclosure} type="button" data-flat-control="" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 2 6 6-6 6" /></svg>
        <span>{heading}</span>
      </button>
    </div>
    <div className={styles.reveal} inert={!open} data-open={open}><div>{children}</div></div>
  </div>;
}

export function Volume({
  book,
  slug,
  eager = false,
  titlePrefix,
  action,
  children,
}: {
  book?: Book;
  slug: string;
  eager?: boolean;
  titlePrefix?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  const title = book ? <UiText {...bookTitle(book)} /> : slug;
  return <div className={styles.volume}>
    {book && <ReaderLink href={`/books/${slug}/`} prefetch={false} className={styles.cover} aria-hidden="true" tabIndex={-1}>
      <BookCover3D book={book} eager={eager} />
    </ReaderLink>}
    <div className={styles.content}>
      <div className={`${styles.row} ${styles.volumeHeader}`}>
        <h3 className={styles.volumeTitle}>
          {titlePrefix}
          {book ? (
            <ReaderLink prefetch={false} href={`/books/${slug}/`} className={styles.volumeTitleLink}>
              {title}
            </ReaderLink>
          ) : (
            <span>{title}</span>
          )}
        </h3>
        {action}
      </div>
      {children}
    </div>
  </div>;
}

export function VolumeFold({
  book,
  slug,
  eager = false,
  meta,
  highlightQuery,
  defaultOpen = false,
  forceOpen,
  collapseSignal,
  expandSignal,
  onOpenChange,
  children,
}: {
  book?: Book;
  slug: string;
  eager?: boolean;
  meta?: ReactNode;
  highlightQuery?: string;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  collapseSignal?: number;
  expandSignal?: number;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useCollapsible({ defaultOpen, forceOpen, collapseSignal, expandSignal, onOpenChange });
  const titlePair = book ? bookTitle(book) : null;
  const trimmedQuery = highlightQuery?.trim() ?? "";
  const title = titlePair
    ? trimmedQuery
      ? (
          <UiPair
            zh={<HighlightText text={titlePair.zh} query={trimmedQuery} />}
            en={<HighlightText text={titlePair.en ?? titlePair.zh} query={trimmedQuery} />}
          />
        )
      : <UiText {...titlePair} />
    : trimmedQuery
      ? <HighlightText text={slug} query={trimmedQuery} />
      : slug;
  const toggle = () => setOpen((prev) => !prev);
  const toggleFromRow = (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button, a")) return;
    toggle();
  };

  return (
    <div className={styles.bookVolume} data-open={open}>
      <div className={styles.bookVolumeHead} onClick={toggleFromRow}>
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
            onClick={toggle}
          >
            <span className={styles.bookToggleText}>
              <span className={styles.bookToggleTitle}>{title}</span>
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
      </div>
      <div className={styles.bookReveal} inert={!open} data-open={open}>
        <div className={styles.bookRevealInner}>
          <div className={styles.bookArticles}>{children}</div>
        </div>
      </div>
    </div>
  );
}
