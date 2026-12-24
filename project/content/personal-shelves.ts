import { getPageCatalog } from "./catalog";
import type { Shelf } from "@/components/personal-library";

// Private page metadata only. The account APIs provide article titles on demand.
export function personalShelves(): Shelf[] {
  const { sections, taxonomyEnglish } = getPageCatalog();
  return sections.map(({ slug, name, books }) => ({
    slug, label: { zh: name, en: taxonomyEnglish[slug]?.name ?? name },
    books: books.map(({ slug, title, displayTitle, coverImage, category, updatedAt }) => ({
      slug, title, displayTitle, coverImage, category, updatedAt, description: "", chapters: [],
    })),
  }));
}
