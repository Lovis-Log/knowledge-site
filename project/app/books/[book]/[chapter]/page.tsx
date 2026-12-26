import { readFileSync } from "node:fs";
import { ReadingImageProvider, type ReadingImages } from "@/components/zoom-image";
import { getPackedPageCatalog } from "@/content/catalog";
import { getAllBooks, getBook, getChapter } from "@/content";
import { ProtectedContent } from "@/content/client";
import ChapterView from "@/components/chapter-view";
import { chapterNumberLabel } from "@/lib/chapter-label";
import { buildChapterOutline } from "@/lib/toc";
import { notFound } from "next/navigation";
import "highlight.js/styles/github.css";
import "@/app/campus-notes.css";
import "@/app/reader-mobile.css";
const previews: Record<string, ReadingImages> = process.env.LOVISMIND_STATIC_EXPORT === "1"
  ? JSON.parse(readFileSync(".backend-build/reading-images.json", "utf8")) : {};

export const dynamicParams = false;
export function generateStaticParams() {
  return getAllBooks().flatMap((b) =>
    b.chapters.map((c) => ({ book: b.slug, chapter: c.slug })),
  );
}
export default async function Page({
  params,
}: {
  params: Promise<{ book: string; chapter: string }>;
}) {
  const { book, chapter } = await params;
  const entry = getChapter(book, chapter);
  const volume = getBook(book);
  if (!entry || !volume) notFound();
  const directory = volume.chapters.map(item => ({
    slug: item.slug, number: chapterNumberLabel(item), group: item.group,
    zh: item.versions.zh?.title, en: item.versions.en?.title,
  }));
  return (
    <ProtectedContent catalog={getPackedPageCatalog({ book, chapter })} recoverSessionInPage>
      <link rel="preload" as="fetch" crossOrigin="anonymous"
        href={`/api/reading-state?${new URLSearchParams({ book, chapter })}`} />
      <ReadingImageProvider images={previews[book + "/" + chapter] ?? {}}>
        <ChapterView directory={directory} bookSlug={book} chapterSlug={chapter} outline={buildChapterOutline(book, entry)} />
      </ReadingImageProvider>
    </ProtectedContent>
  );
}
