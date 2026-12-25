"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Book } from "@/content/types";
import { bookTitle } from "@/lib/book-titles";
import { ReaderLink } from "./navigation-feedback";
import { BookCover } from "./book-cover";
import { UiText } from "./ui-text";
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

export function LibraryGroup({ label, children }: { label: Label; children: ReactNode }) {
  return <section className={styles.group}>
    <h2><UiText {...label} /></h2>
    {children}
  </section>;
}

export function Fold({
  heading,
  children,
  level = 3,
  defaultOpen = true,
  forceOpen,
  collapseSignal,
  onOpenChange,
}: {
  heading: ReactNode;
  children: ReactNode;
  level?: number;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  collapseSignal?: number;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(() => (forceOpen ? true : defaultOpen));
  const prevForceOpen = useRef(Boolean(forceOpen));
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
    if (collapseSignal) setOpen(false);
  }, [collapseSignal]);

  useEffect(() => {
    onOpenChangeRef.current?.(open);
  }, [open]);

  useEffect(() => () => { onOpenChangeRef.current?.(false); }, []);

  return <div className={styles.fold} data-level={level}>
    <div role="heading" aria-level={level}>
      <button className={styles.disclosure} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 2 6 6-6 6" /></svg>
        <span>{heading}</span>
      </button>
    </div>
    <div className={styles.reveal} inert={!open} data-open={open}><div>{children}</div></div>
  </div>;
}

export function Volume({ book, slug, action, children }: {
  book?: Book; slug: string; action?: ReactNode; children?: ReactNode;
}) {
  const title = book ? <UiText {...bookTitle(book)} /> : slug;
  return <div className={styles.volume}>
    {book && <ReaderLink href={`/books/${slug}/`} prefetch={false} className={styles.cover} aria-hidden="true" tabIndex={-1}>
      <BookCover book={book} size="sm" />
    </ReaderLink>}
    <div className={styles.content}>
      <div className={styles.row}>
        <h3>{book ? <ReaderLink prefetch={false} href={`/books/${slug}/`}>{title}</ReaderLink> : title}</h3>
        {action}
      </div>
      {children}
    </div>
  </div>;
}
