import { getAllBooks, getCourseRelations, getGraphNodes, getLibrarySections } from "./index";
import type { Catalog, Chapter } from "./types";
import { packCatalog } from "./catalog-storage";
import { bookEnglish, taxonomyEnglish } from "@/lib/content-translations";

function metadata(chapter: Chapter): Chapter {
  return {
    ...chapter,
    versions: Object.fromEntries(
      Object.entries(chapter.versions).map(([lang, v]) => [
        lang,
        { title: v.title, summary: v.summary, body: "" },
      ]),
    ),
    translation: chapter.translation
      ? { title: chapter.translation.title, summary: chapter.translation.summary, body: "" }
      : undefined,
  };
}
export function getPageCatalog({
  book,
  chapter,
  category,
}: { book?: string; chapter?: string; category?: string } = {}, allBooks = getAllBooks()): Catalog {
  const sections = getLibrarySections(allBooks);
  const selected = book
    ? allBooks.filter((item) => item.slug === book)
    : category
      ? sections.find((section) => section.slug === category)?.books ?? []
      : allBooks;
  // A reader only needs this chapter and the two pager links. Book,
  // category, library and D1 catalogs still carry the complete directory.
  const books = selected.map(item => {
    const at = book && chapter ? item.chapters.findIndex(entry => entry.slug === chapter) : -1;
    const entries = at < 0 ? item.chapters : item.chapters.slice(Math.max(0, at - 1), at + 2);
    return { ...item, chapters: entries.map(entry => at >= 0 && entry.slug === chapter ? entry : metadata(entry)) };
  });
  const bySlug = new Map(books.map((item) => [item.slug, item]));
  const pickBooks = (items: typeof books) =>
    items.flatMap((item) => bySlug.get(item.slug) ?? []);
  return {
    books,
    sections: sections.map((section) => ({
      ...section,
      books: pickBooks(section.books),
      preview: book ? [] : pickBooks(section.preview),
      groups: book ? [] : section.groups.map((group) => ({
        ...group,
        books: pickBooks(group.books),
      })),
    })),
    relations: book ? [] : getCourseRelations(),
    graphNodes: book ? [] : getGraphNodes(),
    taxonomyEnglish,
    bookEnglish: Object.fromEntries(
      books.flatMap(({ slug }) => bookEnglish[slug] ? [[slug, bookEnglish[slug]]] : []),
    ),
  };
}

export function getPackedPageCatalog(options?: Parameters<typeof getPageCatalog>[0]) {
  return packCatalog(getPageCatalog(options));
}
