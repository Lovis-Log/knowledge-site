import { getPackedPageCatalog } from "@/content/catalog";
import { getAllBooks, getBook } from "@/content";
import { ProtectedContent } from "@/content/client";
import BookView from "@/components/book-view";
import { InlineMarkdown } from "@/components/markdown";
import { UiPair } from "@/components/ui-text";
import { pickVersion } from "@/lib/language";
import { notFound } from "next/navigation";
export const dynamicParams = false;
export function generateStaticParams() {
  return getAllBooks().map((b) => ({ book: b.slug }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ book: string }>;
}) {
  const { book } = await params;
  const entry = getBook(book);
  if (!entry) notFound();
  const summaries = Object.fromEntries(entry.chapters.map((chapter) => {
    const zh = pickVersion(chapter.versions).summary;
    const en = (chapter.versions.en ?? pickVersion(chapter.versions)).summary;
    return [chapter.slug, zh || en ? <UiPair
      zh={<InlineMarkdown>{zh ?? ""}</InlineMarkdown>}
      en={<InlineMarkdown>{en ?? ""}</InlineMarkdown>}
    /> : null];
  }));
  return (
    <ProtectedContent catalog={getPackedPageCatalog({ book })}>
      <BookView slug={book} summaries={summaries} />
    </ProtectedContent>
  );
}
