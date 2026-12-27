"use client";

import "@/app/shelf-and-recents.css";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BookCard } from "@/components/book-card";
import { warmBookCovers } from "@/components/book-cover";
import { BookShelf } from "@/components/book-shelf";
import { BookSpreadProvider } from "@/components/book-spread-dialog";
import { useReadingState } from "@/lib/reading-state-client";
import { ContinueReading } from "@/components/continue-reading";
import { LibraryToolbar } from "@/components/library-toolbar";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { PageEntry } from "@/components/page-entry";
import { RocketLoader } from "@/components/rocket-loader";
import { UiCount, UiText } from "@/components/ui-text";
import { useContent } from "@/content/client";
import type { Book, LibrarySection } from "@/content/types";
import { librarySectionHref } from "@/lib/crumbs";
import {
  chunkBooksFirstFourThenFive,
  getBookDiscipline,
  type DisciplineKey,
  type GraphDomain,
} from "@/lib/knowledge-graph";
import { matchBookByQuery } from "@/lib/search";
import { uiLabel } from "@/lib/ui-language";

const loadKnowledgeGraph = () =>
  import("@/components/knowledge-graph").then((mod) => mod.KnowledgeGraph);

const KnowledgeGraph = dynamic(loadKnowledgeGraph, {
  ssr: false,
  loading: () => (
    <div style={{ padding: "56px 0" }}>
      <RocketLoader />
    </div>
  ),
});

function orderedSectionBooks(section: LibrarySection): Book[] {
  const seen = new Set(section.preview.map((b) => b.slug));
  return [...section.preview, ...section.books.filter((b) => !seen.has(b.slug))];
}

function useMobileShelf() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const sync = () => setMobile(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return mobile;
}

function validSectionSlug(sections: readonly LibrarySection[], candidate: string | null | undefined) {
  return candidate && sections.some((section) => section.slug === candidate) ? candidate : null;
}

function sectionFromLocation(
  sections: readonly LibrarySection[],
  search: string,
  fallback?: string,
) {
  let params: URLSearchParams | null = null;
  try {
    params = new URLSearchParams(search);
  } catch {
    params = null;
  }
  const requested = params?.get("section") ?? params?.get("category");
  return validSectionSlug(sections, requested) ?? validSectionSlug(sections, fallback) ?? "all";
}

function isLibraryPath(pathname: string) {
  return pathname.replace(/\/+$/, "") === "/library";
}

function replaceLibrarySectionQuery(slug: string) {
  if (!isLibraryPath(window.location.pathname)) return;
  const url = new URL(window.location.href);
  if (slug === "all") {
    url.searchParams.delete("section");
    url.searchParams.delete("category");
  } else {
    url.searchParams.set("section", slug);
    url.searchParams.delete("category");
  }
  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (next !== current) window.history.replaceState(window.history.state, "", next);
}

export default function LibraryView({ initialSection = "all" }: { initialSection?: string }) {
  const { books, sections, relations = [], graphNodes = [], taxonomyEnglish } = useContent();
  const isMobile = useMobileShelf();
  const [activeSection, setActiveSection] = useState<string>(() =>
    validSectionSlug(sections, initialSection) ?? "all",
  );
  const [discipline, setDiscipline] = useState<DisciplineKey>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"shelf" | "graph">("shelf");
  const [graphDomain, setGraphDomain] = useState<GraphDomain>("all");

  useEffect(() => warmBookCovers(books), [books]);

  useEffect(() => {
    const syncFromLocation = () => {
      setActiveSection(sectionFromLocation(sections, window.location.search, initialSection));
    };
    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [sections, initialSection]);

  useEffect(() => {
    const onReset = () => {
      setActiveSection("all");
      setDiscipline("all");
      setSearchQuery("");
      setViewMode("shelf");
      setGraphDomain("all");
      replaceLibrarySectionQuery("all");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    };
    window.addEventListener("lovismind:library-reset", onReset);
    return () => window.removeEventListener("lovismind:library-reset", onReset);
  }, []);

  const matchedBookSlugs = useMemo(() => {
    const q = searchQuery.trim();
    if (!q && discipline === "all") return null;
    const set = new Set<string>();
    for (const book of books) {
      if (discipline !== "all" && getBookDiscipline(book, graphNodes) !== discipline) continue;
      if (q && !matchBookByQuery(book, q)) continue;
      set.add(book.slug);
    }
    return set;
  }, [books, discipline, graphNodes, searchQuery]);

  const matchedBooks = useMemo(() => {
    if (!matchedBookSlugs) return books;
    return books.filter((book) => matchedBookSlugs.has(book.slug));
  }, [books, matchedBookSlugs]);

  const visibleSections = useMemo(() => {
    return sections
      .filter((section) => activeSection === "all" || section.slug === activeSection)
      .map((section) => {
        const ordered = orderedSectionBooks(section).filter((book) =>
          matchedBookSlugs ? matchedBookSlugs.has(book.slug) : true,
        );
        return { section, books: ordered };
      })
      .filter((entry) => entry.books.length > 0);
  }, [sections, activeSection, matchedBookSlugs]);

  const handleSectionChange = (slug: string) => {
    setActiveSection(slug);
    const onLibrary = isLibraryPath(window.location.pathname);
    if (onLibrary) {
      replaceLibrarySectionQuery(slug);
    } else {
      window.history.replaceState(
        window.history.state,
        "",
        slug === "all" ? "/library/" : librarySectionHref(slug),
      );
    }
    if (viewMode === "graph") {
      if (slug === "ai-era") setGraphDomain("csai");
      else if (slug === "curated") setGraphDomain("other");
      else if (slug === "all") setGraphDomain("all");
    }
  };

  const handleDisciplineChange = (next: DisciplineKey) => {
    setDiscipline(next);
    if (viewMode === "graph") {
      if (next === "math") setGraphDomain("math");
      else if (next === "cs" || next === "ai") setGraphDomain("csai");
      else if (next === "other") setGraphDomain("other");
      else setGraphDomain("all");
    }
  };

  const handleResetFilters = () => {
    setActiveSection("all");
    setDiscipline("all");
    setSearchQuery("");
  };

  const handlePrefetchGraph = useCallback(() => {
    void loadKnowledgeGraph();
  }, []);

  const { state: readingState } = useReadingState();
  return (
    <BookSpreadProvider readingState={readingState}>
      <div className="shell library-page">
        <h1 className="reader-sr-only">
          <UiText zh="书库" en="Library" />
        </h1>

        <ContinueReading state={readingState} />

        <LibraryToolbar
          books={books}
          sections={sections}
          taxonomyEnglish={taxonomyEnglish}
          activeSection={activeSection}
          onSectionChange={handleSectionChange}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          discipline={discipline}
          onDisciplineChange={handleDisciplineChange}
          viewMode={viewMode}
          onToggleGraph={() => setViewMode((prev) => (prev === "graph" ? "shelf" : "graph"))}
          onPrefetchGraph={handlePrefetchGraph}
          matchedBooks={matchedBooks}
        />

        {viewMode === "graph" ? (
          <KnowledgeGraph
            books={books}
            relations={relations}
            graphNodes={graphNodes}
            domain={graphDomain}
            onDomainChange={setGraphDomain}
            searchQuery={searchQuery}
            matchedSlugs={matchedBookSlugs}
            onBackToShelf={() => setViewMode("shelf")}
          />
        ) : visibleSections.length === 0 ? (
          <div className="shelf-empty-state">
            <p>
              <UiText
                zh="没有找到符合当前筛选条件的书籍。"
                en="No books match the current filters."
              />
            </p>
            <button type="button" className="lm-pill-btn" onClick={handleResetFilters}>
              <UiText zh="重置筛选条件" en="Reset filters" />
            </button>
          </div>
        ) : (
          <div className="shelf-sections">
            {visibleSections.map(({ section, books: sectionBooks }, sectionIndex) => {
              const rows = chunkBooksFirstFourThenFive(sectionBooks);
              return (
                <section
                  key={section.slug}
                  className="shelf-group"
                  data-library-section={section.slug}
                  {...uiLabel(section.name, taxonomyEnglish[section.slug]?.name)}
                >
                  <PageEntry className="section-head shelf-group__head">
                    <div className="shelf-group__intro">
                      <h2
                        id={`section-${section.slug}`}
                        className="section-heading"
                        {...uiLabel(section.name, taxonomyEnglish[section.slug]?.name)}
                      >
                        <Link
                          href={librarySectionHref(section.slug)}
                          onClick={(event) => {
                            if (
                              event.button !== 0 ||
                              event.metaKey ||
                              event.ctrlKey ||
                              event.shiftKey ||
                              event.altKey
                            ) {
                              return;
                            }
                            event.preventDefault();
                            handleSectionChange(section.slug);
                          }}
                        >
                          <UiText zh={section.name} en={taxonomyEnglish[section.slug]?.name} />
                        </Link>
                      </h2>
                      <p className="library-preview__desc">
                        <UiText
                          zh={section.description}
                          en={taxonomyEnglish[section.slug]?.description}
                        />
                      </p>
                    </div>
                    <div className="shelf-group__actions">
                      <span className="shelf-count-badge">
                        <UiCount count={sectionBooks.length} total />
                      </span>
                    </div>
                  </PageEntry>

                  {isMobile ? (
                    <BookShelf headingId={`section-${section.slug}`}>
                      {sectionBooks.map((book, index) => (
                        <BookCard
                          key={book.slug}
                          book={book}
                          index={index}
                          priority={sectionIndex === 0 && index < 2}
                          eager={sectionIndex === 0 && index < 4}
                        />
                      ))}
                    </BookShelf>
                  ) : (
                    <div className="shelf-rows-stack" role="region" aria-labelledby={`section-${section.slug}`}>
                      {rows.map((row, rowIndex) => (
                        <div
                          key={row[0]?.slug ?? rowIndex}
                          className={`shelf-rail ${rowIndex === 0 ? "shelf-rail--first" : "shelf-rail--rest"}`}
                        >
                          {row.map((book, colIndex) => (
                            <BookCard
                              key={book.slug}
                              book={book}
                              index={rowIndex === 0 ? colIndex : 4 + (rowIndex - 1) * 5 + colIndex}
                              priority={sectionIndex === 0 && rowIndex === 0}
                              eager={sectionIndex === 0 && rowIndex <= 1}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </BookSpreadProvider>
  );
}
