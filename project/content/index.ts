import type { Book, CategoryGroup, Chapter, CourseRelation, GraphNodeConfig, LibrarySection } from "@/content/types";
import { cache } from "react";
import { loadBooks, readTaxonomy, type TaxonomyCategory } from "@/lib/notes";

export type { CategoryGroup, LibrarySection } from "./types";

// Only next build has immutable inputs. Never retain a module snapshot in
// dev, tests or CLI exports, where the vault may change between calls.
const readBooks = cache(loadBooks);
let snapshot: Book[] | undefined;
function getBooks() {
  return process.env.LOVISMIND_STATIC_EXPORT === "1" ? snapshot ??= readBooks() : readBooks();
}

export function getAllBooks(): Book[] {
  return [...getBooks()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getBook(slug: string): Book | undefined {
  return getBooks().find((book) => book.slug === slug);
}

export function getChapter(bookSlug: string, chapterSlug: string): Chapter | undefined {
  return getBook(bookSlug)?.chapters.find((chapter) => chapter.slug === chapterSlug);
}

export function getAdjacentChapters(
  bookSlug: string,
  chapterSlug: string,
): { prev?: Chapter; next?: Chapter } {
  const chapters = getBook(bookSlug)?.chapters ?? [];
  const index = chapters.findIndex((chapter) => chapter.slug === chapterSlug);
  if (index === -1) return {};
  return {
    prev: index > 0 ? chapters[index - 1] : undefined,
    next: index < chapters.length - 1 ? chapters[index + 1] : undefined,
  };
}

export interface ChapterRef {
  book: Book;
  bookTitle: string;
  chapter: Chapter;
  title: string;
}

export function getAllChapterRefs(): ChapterRef[] {
  return getAllBooks().flatMap((book) =>
    book.chapters.map((chapter) => ({
      book,
      bookTitle: book.title,
      chapter,
      title: chapter.versions.zh?.title ?? chapter.versions.en?.title ?? "",
    })),
  );
}

function categoryGroups(books: Book[], categories: TaxonomyCategory[]): CategoryGroup[] {
  const order = new Map(categories.map((category, index) => [category.slug, index]));
  const groups = new Map<string, CategoryGroup>();

  for (const book of books) {
    const slug = book.category || "uncategorized";
    if (!groups.has(slug)) {
      const known = categories.find((category) => category.slug === slug);
      groups.set(slug, {
        slug,
        name: known?.name ?? (slug === "uncategorized" ? "未分类" : slug),
        description: known?.description,
        books: [],
      });
    }
    groups.get(slug)!.books.push(book);
  }

  return [...groups.values()].sort(
    (a, b) =>
      (order.get(a.slug) ?? Number.MAX_SAFE_INTEGER) -
      (order.get(b.slug) ?? Number.MAX_SAFE_INTEGER),
  );
}

export function getLibrarySections(sortedBooks = getAllBooks()): LibrarySection[] {
  const { categories, sections } = readTaxonomy();
  const groups = categoryGroups(sortedBooks, categories);
  return sections.map((section) => {
    const slugs = new Set(categories.filter((category) => category.section === section.slug).map((category) => category.slug));
    const sectionBooks = sortedBooks.filter((book) => slugs.has(book.category));
    const bySlug = new Map(sectionBooks.map((book) => [book.slug, book]));
    const featured = [...new Set(section.featuredBooks ?? [])]
      .map((slug) => bySlug.get(slug))
      .filter((book): book is Book => Boolean(book));
    const featuredSlugs = new Set(featured.map((book) => book.slug));
    return {
      ...section,
      groups: groups.filter((group) => slugs.has(group.slug)),
      books: sectionBooks,
      preview: [...featured, ...sectionBooks.filter((book) => !featuredSlugs.has(book.slug))].slice(0, 4),
    };
  });
}

export function getCourseRelations(): CourseRelation[] {
  return readTaxonomy().relations;
}

export function getGraphNodes(): GraphNodeConfig[] {
  return readTaxonomy().graphNodes;
}
