import { getPackedPageCatalog } from "@/content/catalog";
import { getAllBooks, getChapter } from "@/content";
import { ProtectedContent } from "@/content/client";
import ChapterView from "@/components/chapter-view";
import { buildChapterOutline } from "@/lib/toc";
import { notFound } from "next/navigation";
import "highlight.js/styles/github.css";
import "@/app/campus-notes.css";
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
      <ChapterView bookSlug={book} chapterSlug={chapter} outline={buildChapterOutline(book, entry)} />
    </ProtectedContent>
  );
}
