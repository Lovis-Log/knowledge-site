import { getAllBooks, getCourseRelations, getGraphNodes, getLibrarySections } from "./index";
import type { Catalog, Chapter } from "./types";
import { packCatalog } from "./catalog-storage";
import { bookEnglish, taxonomyEnglish } from "@/lib/content-translations";

function metadata(chapter: Chapter, slim = false): Chapter {
  const base: Chapter = {
    ...chapter,
    versions: Object.fromEntries(
      Object.entries(chapter.versions).map(([lang, v]) => [
        lang,
        { title: v.title, summary: v.summary, body: "" },
      ]),
    ),
    translation: slim
      ? undefined
      : chapter.translation
        ? { title: chapter.translation.title, summary: chapter.translation.summary, body: "" }
        : undefined,
  };
  if (!slim) return base;
  return {
    slug: base.slug,
    number: base.number,
    displayNumber: base.displayNumber,
    group: base.group,
    updatedAt: "",
    tags: base.tags,
    sources: [],
    versions: base.versions,
  };
}
export function getPageCatalog({
  book,
  chapter,
  category,
  includeBody = true,
  slim = false,
}: { book?: string; chapter?: string; category?: string; includeBody?: boolean; slim?: boolean } = {}, allBooks = getAllBooks()): Catalog {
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
    const chapters = entries.map(entry =>
      includeBody && at >= 0 && entry.slug === chapter ? entry : metadata(entry, slim),
    );
    if (!slim) return { ...item, chapters };
    const { links: _links, ...rest } = item;
    return { ...rest, chapters };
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
