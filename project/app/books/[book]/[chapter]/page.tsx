import { buildSceneSnapshots } from "@/lib/scene-snapshots";
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { ReadingImageProvider, type ReadingImages } from "@/components/zoom-image";
import { getPackedPageCatalog } from "@/content/catalog";
import { getAllBooks, getBook, getChapter } from "@/content";
import type { Lang } from "@/content/types";
import { ProtectedContent } from "@/content/client";
import ChapterView from "@/components/chapter-view";
import { ServerInlineMarkdown, ServerMarkdown } from "@/components/server-markdown";
import { parseNumberedTranslations } from "@/lib/campus-folds";
import { studyBlockProfile } from "@/lib/study-blocks";
import { buildBookDirectory, buildChapterOutline } from "@/lib/toc";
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
  const directory = buildBookDirectory(volume);
  const outline = buildChapterOutline(book, entry);
  const { langs, bilingual, hasTranslation } = outline;
  const isOriginal = Boolean(entry.tags?.includes("原文"));
  const studyProfile = studyBlockProfile(volume.slug, { isOriginal });
  const numberedParagraphs = volume.slug === "english-news-reading";
  const inlineTranslations =
    studyProfile === "english-news" && entry.translation
      ? parseNumberedTranslations(entry.translation.body)
      : undefined;
  const usesInlineTranslations = Boolean(inlineTranslations && inlineTranslations.size > 0);
  const showStandaloneTranslation = hasTranslation && !usesInlineTranslations;
  const bodyChars =
    langs.reduce((sum, lang) => sum + entry.versions[lang]!.body.length, 0) +
    (showStandaloneTranslation ? entry.translation!.body.length : 0);
  const longChapter = bodyChars >= 16_000;

  const langBlock = (lang: Lang): Record<string, string> =>
    bilingual
      ? { "data-lang-block": lang, lang: lang === "zh" ? "zh-CN" : "en" }
      : { lang: lang === "zh" ? "zh-CN" : "en" };

  const summaries: Partial<Record<Lang, ReactNode>> = {};
  for (const lang of langs) {
    const summary = entry.versions[lang]?.summary;
    if (summary) summaries[lang] = <ServerInlineMarkdown>{summary}</ServerInlineMarkdown>;
  }

  const articleContent = (
    <>
      <div data-reading-block="notes">
        {langs.map((lang) => (
          <div key={lang} className="prose lang-block" data-highlight-view={lang} {...langBlock(lang)}>
            <ServerMarkdown
              sceneContext={{ book, chapter }}
              sceneSnapshots={studyProfile ? buildSceneSnapshots({ book, chapter }, lang, entry.versions[lang]!.body) : undefined}
              questions={entry.versions[lang]!.questions}
              studyProfile={studyProfile}
              inlineTranslations={inlineTranslations}
              markdown={entry.versions[lang]!.body}
              lang={lang}
              numberedParagraphs={numberedParagraphs}
            />
          </div>
        ))}
      </div>
      {showStandaloneTranslation && (
        <div
          data-reading-block="translation"
          data-highlight-view="translation"
          className="prose lang-block"
          lang="zh-CN"
        >
          <ServerMarkdown
            markdown={entry.translation!.body}
            lang="en"
            numberedParagraphs={numberedParagraphs}
          />
        </div>
      )}
    </>
  );

  return (
    <ProtectedContent catalog={getPackedPageCatalog({ book, chapter, includeBody: false })} recoverSessionInPage>
      <ReadingImageProvider images={previews[book + "/" + chapter] ?? {}}>
        <ChapterView
          directory={directory}
          bookSlug={book}
          chapterSlug={chapter}
          outline={outline}
          summaries={summaries}
          articleContent={articleContent}
          studyProfile={studyProfile}
          showStandaloneTranslation={showStandaloneTranslation}
          longChapter={longChapter}
        />
      </ReadingImageProvider>
    </ProtectedContent>
  );
}
