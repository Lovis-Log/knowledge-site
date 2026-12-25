import type { Book, ChapterGroup } from "@/content/types";
import type { LibrarySection } from "@/content";
import { pickVersion } from "@/lib/language";
import { bookTitle } from "./book-titles";

export type Crumb = { label: string; labelEn?: string; href: string };

export const BOOK_GROUP_STORAGE_PREFIX = "shufang:book-group:";

export function bookGroupStorageKey(bookSlug: string) {
  return BOOK_GROUP_STORAGE_PREFIX + bookSlug;
}

/** 只有该书真实配置的分组才生效，避免旧链接或手输参数切换出空页签 */
export function validChapterGroup(
  groups: readonly ChapterGroup[] | undefined,
  groupId: string | undefined | null,
) {
  return groupId ? groups?.find((group) => group.id === groupId) : undefined;
}

/** 书本目录页地址；分组章节回到对应页签，书本自身与未分组章节保持无参数地址 */
export function bookGroupHref(bookSlug: string, groupId?: string, hash?: string) {
  const query = groupId ? `?group=${encodeURIComponent(groupId)}` : "";
  const fragment = hash ? `#${hash}` : "";
  return `/books/${bookSlug}/${query}${fragment}`;
}

/** 页签初值：地址参数优先，其次本会话记住的分组，最后回到第一个分组 */
export function resolveBookGroupId(
  groups: readonly ChapterGroup[],
  search: string,
  stored?: string | null,
): string | undefined {
  let requested: string | null = null;
  try {
    requested = new URLSearchParams(search).get("group");
  } catch {
    requested = null;
  }
  if (requested && validChapterGroup(groups, requested)) return requested;
  if (stored && validChapterGroup(groups, stored)) return stored;
  return groups[0]?.id;
}

/** 书库分类页统一入口：新书库页面按 section 参数切换分类页签 */
export function librarySectionHref(sectionSlug: string) {
  return `/library/?section=${encodeURIComponent(sectionSlug)}`;
}

/** 切换页签时更新地址里的 group 参数，保留其余参数与锚点 */
export function bookGroupUrl(currentHref: string, groupId: string) {
  const url = new URL(currentHref);
  url.searchParams.set("group", groupId);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** 以去掉尾部斜杠的路径为键，供页头按当前路由取面包屑 */
export function buildBreadcrumbs(
  books: Book[],
  sections: LibrarySection[],
  taxonomyEnglish: Record<string, { name: string }>,
): Record<string, Crumb[]> {
  const library = { label: "书库", labelEn: "Library", href: "/library/" };
  const map: Record<string, Crumb[]> = {
    "/about": [library, { label: "关于", labelEn: "About", href: "/about/" }],
  };

  for (const section of sections) {
    map[`/categories/${section.slug}`] = [
      library,
      {
        label: section.name,
        labelEn: taxonomyEnglish[section.slug]?.name,
        href: librarySectionHref(section.slug),
      },
    ];
  }

  for (const book of books) {
    const section = sections.find((item) =>
      item.books.some((itemBook) => itemBook.slug === book.slug),
    );
    const parentCrumbs = section ? map["/categories/" + section.slug] : [library];
    const display = bookTitle(book);
    const bookCrumb = { label: display.zh, labelEn: display.en, href: `/books/${book.slug}/` };
    map[`/books/${book.slug}`] = [...parentCrumbs, bookCrumb];

    for (const chapter of book.chapters) {
      const group = validChapterGroup(book.groups, chapter.group);
      map[`/books/${book.slug}/${chapter.slug}`] = [
        ...parentCrumbs,
        group ? { ...bookCrumb, href: bookGroupHref(book.slug, group.id) } : bookCrumb,
        {
          label: pickVersion(chapter.versions).title,
          href: `/books/${book.slug}/${chapter.slug}/`,
        },
      ];
    }
  }

  return map;
}