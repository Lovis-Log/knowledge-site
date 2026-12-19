import { readFileSync } from "node:fs";
import { ReadingImageProvider, type ReadingImages } from "@/components/zoom-image";
import { getPackedPageCatalog } from "@/content/catalog";
import { getAllBooks, getChapter } from "@/content";
import { ProtectedContent } from "@/content/client";
import ChapterView from "@/components/chapter-view";
import { buildChapterOutline } from "@/lib/toc";
import { notFound } from "next/navigation";
import "highlight.js/styles/github.css";
import "@/app/campus-notes.css";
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
  if (!entry) notFound();
  return (
    <ProtectedContent catalog={getPackedPageCatalog({ book, chapter })} recoverSessionInPage>
      <ReadingImageProvider images={previews[book + "/" + chapter] ?? {}}>
        <ChapterView bookSlug={book} chapterSlug={chapter} outline={buildChapterOutline(book, entry)} />
      </ReadingImageProvider>
    </ProtectedContent>
  );
}
