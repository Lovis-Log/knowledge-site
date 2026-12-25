"use client";

import { useEffect } from "react";
import { UiText, UiCount } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { notFound } from "next/navigation";
import { BookCard } from "@/components/book-card";
import { warmBookCovers } from "@/components/book-cover";
import { BookSpreadProvider } from "@/components/book-spread-dialog";
import { LibraryNav } from "@/components/library-nav";
import { useContent } from "@/content/client";
import type { Book } from "@/content/types";
import { chunkBooksFirstFourThenFive } from "@/lib/knowledge-graph";

export default function CategoryView({ category }: { category: string }) {
  const { sections, taxonomyEnglish } = useContent();
  const section = sections.find((item) => item.slug === category);
  useEffect(() => (section ? warmBookCovers(section.books) : undefined), [section]);
  if (!section) notFound();

  const renderShelfRows = (books: Book[], priorityFirstRow: boolean) => (
    <div className="shelf-rows-stack">
      {chunkBooksFirstFourThenFive(books).map((row, rowIndex) => (
        <div
          key={row[0]?.slug ?? rowIndex}
          className={`shelf-rail ${rowIndex === 0 ? "shelf-rail--first" : "shelf-rail--rest"}`}
        >
          {row.map((book, colIndex) => (
            <BookCard
              key={book.slug}
              book={book}
              index={rowIndex === 0 ? colIndex : 4 + (rowIndex - 1) * 5 + colIndex}
              priority={priorityFirstRow && rowIndex === 0}
              eager={priorityFirstRow && rowIndex <= 1}
            />
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <BookSpreadProvider>
      <div className="shell category-page">
        <LibraryNav active={section.slug} />
        <header className="section-head category-page__head">
          <div>
            <h1 className="category-page__title">
              <UiText zh={section.name} en={taxonomyEnglish[section.slug]?.name} />
            </h1>
            <p className="library-preview__desc">
              <UiText
                zh={section.description}
                en={taxonomyEnglish[section.slug]?.description}
              />
            </p>
          </div>
          <span className="section-count">
            <UiCount count={section.books.length} total />
          </span>
        </header>
        {section.groupByCategory === false ? (
          renderShelfRows(section.books, true)
        ) : (
          section.groups.map((group, index) => (
            <section
              key={group.slug}
              className="library-group"
              {...uiLabel(group.name, taxonomyEnglish[group.slug]?.name)}
            >
              <div className="library-group__head">
                <span className="library-group__number" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2
                  id={`category-${group.slug}`}
                  className="library-group__title"
                  {...uiLabel(group.name, taxonomyEnglish[group.slug]?.name)}
                >
                  <UiText zh={group.name} en={taxonomyEnglish[group.slug]?.name} />
                </h2>
                <span className="library-group__count">
                  <UiCount count={group.books.length} />
                </span>
              </div>
              {group.description && (
                <p className="library-group__desc">
                  <UiText
                    zh={group.description}
                    en={taxonomyEnglish[group.slug]?.description}
                  />
                </p>
              )}
              {renderShelfRows(group.books, index === 0)}
            </section>
          ))
        )}
      </div>
    </BookSpreadProvider>
  );
}
