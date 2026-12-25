"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useBookSpread } from "@/components/book-spread-dialog";
import { startNavigation } from "@/components/navigation-feedback";
import { UiText } from "@/components/ui-text";
import type { Book, LibrarySection } from "@/content/types";
import { bookTitle } from "@/lib/book-titles";
import { DISCIPLINE_OPTIONS, type DisciplineKey } from "@/lib/knowledge-graph";
import { createSearchIndex } from "@/lib/search";
import { uiLabel, uiPlaceholder } from "@/lib/ui-language";

export function LibraryToolbar({
  books,
  sections,
  taxonomyEnglish,
  activeSection,
  onSectionChange,
  searchQuery,
  onSearchChange,
  discipline,
  onDisciplineChange,
  viewMode,
  onToggleGraph,
  onPrefetchGraph,
  matchedBooks,
}: {
  books: readonly Book[];
  sections: readonly LibrarySection[];
  taxonomyEnglish: Record<string, { name: string; description: string }>;
  activeSection: string;
  onSectionChange: (sectionSlug: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  discipline: DisciplineKey;
  onDisciplineChange: (discipline: DisciplineKey) => void;
  viewMode: "shelf" | "graph";
  onToggleGraph: () => void;
  onPrefetchGraph?: () => void;
  matchedBooks: readonly Book[];
}) {
  const router = useRouter();
  const spread = useBookSpread();

  // Sliding underline for category tabs
  const tabsRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const tabBtnRefs = useRef(new Map<string, HTMLButtonElement>());

  // Search dropdown state
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestionsListRef = useRef<HTMLUListElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchReady, setSearchReady] = useState(false);
  const [activeResult, setActiveResult] = useState(-1);

  // Discipline filter menu state
  const filterWrapRef = useRef<HTMLDivElement>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  // Warm the chapter search index after first paint so initial /library/ render
  // does not run regex normalization over every chapter synchronously.
  useEffect(() => {
    if (searchReady) return;
    if (searchOpen || searchQuery.trim()) {
      setSearchReady(true);
      return;
    }
    const warm = () => setSearchReady(true);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warm, 500);
    return () => window.clearTimeout(timer);
  }, [searchOpen, searchQuery, searchReady]);

  const shouldIndex = searchReady || searchOpen || searchQuery.trim().length > 0;
  const chapterSearch = useMemo(() => {
    if (!shouldIndex) return null;
    return createSearchIndex(
      books.flatMap((book) => {
        const titles = bookTitle(book);
        return book.chapters.map(({ slug, versions, tags }) => ({
          book: book.slug,
          bookTitle: `${titles.zh} ${titles.en}`,
          bookTitles: titles,
          category: book.category,
          chapter: slug,
          titles: [
            versions.zh?.title ?? versions.en?.title ?? "",
            versions.en?.title ?? versions.zh?.title ?? "",
          ],
          summaries: Object.values(versions).map((version) => version?.summary ?? ""),
          tags: tags ?? [],
        }));
      }),
    );
  }, [books, shouldIndex]);

  const chapterResults = useMemo(
    () => (chapterSearch && searchQuery.trim() ? chapterSearch(searchQuery).slice(0, 18) : []),
    [chapterSearch, searchQuery],
  );

  const relatedCourses = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const seen = new Set<string>();
    const out: Book[] = [];
    const bookMap = new Map(books.map((b) => [b.slug, b]));
    for (const entry of chapterResults) {
      if (seen.has(entry.book)) continue;
      const b = bookMap.get(entry.book);
      if (!b) continue;
      seen.add(entry.book);
      out.push(b);
      if (out.length >= 4) return out;
    }
    for (const b of matchedBooks) {
      if (seen.has(b.slug)) continue;
      seen.add(b.slug);
      out.push(b);
      if (out.length >= 4) return out;
    }
    return out;
  }, [books, chapterResults, matchedBooks, searchQuery]);

  const searchExpanded = searchOpen && Boolean(searchQuery.trim());

  useEffect(() => {
    if (searchExpanded && activeResult >= 0) {
      suggestionsListRef.current?.children[activeResult]?.scrollIntoView({ block: "nearest" });
    }
  }, [activeResult, searchExpanded]);

  // Sync sliding golden underline under active category tab, including on
  // UI language toggles where tab labels resize inside a full-width container.
  useLayoutEffect(() => {
    const tabsEl = tabsRef.current;
    const lineEl = lineRef.current;
    if (!tabsEl || !lineEl) return;

    const sync = () => {
      const btn = tabBtnRefs.current.get(activeSection);
      if (!btn) {
        lineEl.style.opacity = "0";
        return;
      }
      lineEl.style.width = `${btn.offsetWidth}px`;
      lineEl.style.transform = `translateX(${btn.offsetLeft}px)`;
      lineEl.style.opacity = "1";
    };

    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(tabsEl);
    for (const btn of tabBtnRefs.current.values()) observer.observe(btn);
    const langObserver = new MutationObserver(sync);
    langObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ui-lang"],
    });
    return () => {
      observer.disconnect();
      langObserver.disconnect();
    };
  }, [activeSection, sections]);

  // Close discipline dropdown on outside click or Escape
  useEffect(() => {
    if (!filterOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!filterWrapRef.current?.contains(event.target as Node | null)) {
        setFilterOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFilterOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [filterOpen]);

  const goChapter = (index: number) => {
    const entry = chapterResults[index];
    if (!entry) {
      setSearchOpen(true);
      searchInputRef.current?.focus();
      return;
    }
    setSearchOpen(false);
    const href = `/books/${entry.book}/${entry.chapter}/`;
    startNavigation(href, { resetScroll: true });
    router.push(href, { scroll: false });
  };

  const activeDiscipline =
    DISCIPLINE_OPTIONS.find((opt) => opt.id === discipline) ?? DISCIPLINE_OPTIONS[0];

  return (
    <div className="catalog-bar" id="catalogBar">
      <div
        ref={tabsRef}
        className="catalog-tabs"
        role="tablist"
        {...uiLabel("书库分类", "Library sections")}
      >
        <button
          ref={(el) => {
            if (el) tabBtnRefs.current.set("all", el);
            else tabBtnRefs.current.delete("all");
          }}
          type="button"
          className="cat-tab"
          role="tab"
          aria-selected={activeSection === "all"}
          onClick={() => onSectionChange("all")}
        >
          <UiText zh="全部" en="All" />
          <span className="cat-cnt">{books.length}</span>
        </button>

        {sections.map((section) => (
          <button
            key={section.slug}
            ref={(el) => {
              if (el) tabBtnRefs.current.set(section.slug, el);
              else tabBtnRefs.current.delete(section.slug);
            }}
            type="button"
            className="cat-tab"
            role="tab"
            aria-selected={activeSection === section.slug}
            onClick={() => onSectionChange(section.slug)}
          >
            <UiText zh={section.name} en={taxonomyEnglish[section.slug]?.name} />
            <span className="cat-cnt">{section.books.length}</span>
          </button>
        ))}

        <span ref={lineRef} className="cat-line" aria-hidden="true" />
      </div>

      <div className="catalog-tools">
        <div
          className="tool-search-wrap"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setSearchOpen(false);
            }
          }}
        >
          <form
            role="search"
            className="tool-search"
            onSubmit={(event) => {
              event.preventDefault();
              if (chapterResults.length > 0) {
                goChapter(activeResult < 0 ? 0 : activeResult);
              }
            }}
          >
            <svg
              className="tool-ic"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 5 5" />
            </svg>
            <input
              ref={searchInputRef}
              type="search"
              role="combobox"
              autoComplete="off"
              value={searchQuery}
              {...uiLabel("搜索书籍、章节或标签", "Search books, chapters or tags")}
              {...uiPlaceholder("搜索书籍、章节…", "Search books, chapters…")}
              aria-autocomplete="list"
              aria-expanded={searchExpanded}
              aria-controls="catalog-search-options"
              aria-activedescendant={
                searchExpanded && activeResult >= 0
                  ? `catalog-search-result-${activeResult}`
                  : undefined
              }
              onFocus={() => setSearchOpen(true)}
              onChange={(event) => {
                onSearchChange(event.target.value);
                setSearchOpen(true);
                setActiveResult(-1);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "Escape") {
                  setSearchOpen(false);
                  setActiveResult(-1);
                }
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  if (!chapterResults.length) return;
                  event.preventDefault();
                  setSearchOpen(true);
                  setActiveResult((idx) =>
                    idx < 0
                      ? event.key === "ArrowDown"
                        ? 0
                        : chapterResults.length - 1
                      : (idx + (event.key === "ArrowDown" ? 1 : -1) + chapterResults.length) %
                        chapterResults.length,
                  );
                }
              }}
            />
            {searchQuery && (
              <button
                type="button"
                className="tool-search-clear"
                {...uiLabel("清除搜索", "Clear search")}
                onClick={() => {
                  onSearchChange("");
                  setActiveResult(-1);
                  setSearchOpen(false);
                  searchInputRef.current?.focus();
                }}
              >
                ×
              </button>
            )}
          </form>

          {searchExpanded && (
            <div className="tool-search__suggestions">
              {chapterResults.length > 0 ? (
                <ul
                  ref={suggestionsListRef}
                  id="catalog-search-options"
                  role="listbox"
                  {...uiLabel("章节搜索结果", "Matching chapters")}
                >
                  {chapterResults.map((entry, idx) => (
                    <li
                      key={`${entry.book}/${entry.chapter}`}
                      id={`catalog-search-result-${idx}`}
                      role="option"
                      aria-selected={activeResult === idx}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => goChapter(idx)}
                      onMouseEnter={() => setActiveResult(idx)}
                    >
                      <strong>
                        <UiText zh={entry.titles[0]} en={entry.titles[1]} />
                      </strong>
                      {entry.bookTitles && (
                        <small>
                          <UiText zh={entry.bookTitles.zh} en={entry.bookTitles.en} />
                        </small>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="tool-search__empty" role="status">
                  <UiText
                    zh="没有匹配的章节，试试其他关键词。"
                    en="No matching chapters. Try another keyword."
                  />
                </p>
              )}

              {relatedCourses.length > 0 && (
                <div className="tool-search__courses">
                  <span className="tool-search__courses-label">
                    <UiText zh="关联课程" en="Related courses" />
                  </span>
                  <div className="tool-search__courses-list">
                    {relatedCourses.map((course) => {
                      const title = bookTitle(course);
                      return (
                        <button
                          key={course.slug}
                          type="button"
                          className="tool-search__course-chip"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setSearchOpen(false);
                            spread?.openBook(course, null);
                          }}
                        >
                          <UiText zh={title.zh} en={title.en} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={filterWrapRef} className="filter-wrap">
          <button
            type="button"
            className={`filter-btn${discipline !== "all" ? " is-filtered" : ""}`}
            aria-expanded={filterOpen}
            aria-haspopup="menu"
            onClick={() => setFilterOpen((prev) => !prev)}
          >
            <svg
              className="tool-ic"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7ZM13 15h4v4h-4Z" />
            </svg>
            <span>
              <UiText zh={activeDiscipline.zh} en={activeDiscipline.en} />
            </span>
            <svg
              className="tool-ic tool-ic--sm"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {filterOpen && (
            <div className="filter-menu" role="menu" {...uiLabel("领域筛选", "Filter by field")}>
              {DISCIPLINE_OPTIONS.map((option) => {
                const selected = option.id === discipline;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    aria-pressed={selected}
                    onClick={() => {
                      onDisciplineChange(option.id);
                      setFilterOpen(false);
                    }}
                  >
                    <span>
                      <UiText zh={option.zh} en={option.en} />
                    </span>
                    <span aria-hidden="true">{selected ? "✓" : ""}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <span className="tool-sep" aria-hidden="true" />

        <button
          type="button"
          className="graph-toggle-btn"
          aria-pressed={viewMode === "graph"}
          onPointerEnter={onPrefetchGraph}
          onFocus={onPrefetchGraph}
          onClick={onToggleGraph}
          {...uiLabel("切换知识图谱", "Toggle Knowledge Graph")}
        >
          <svg
            className="tool-ic"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 3h6v5H9ZM2 16h6v5H2Zm14 0h6v5h-6ZM12 8v4M5 16v-4h14v4" />
          </svg>
          <span>
            <UiText zh="知识图谱" en="Knowledge Graph" />
          </span>
        </button>
      </div>
    </div>
  );
}
