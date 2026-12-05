"use client";
import { UiText } from "@/components/ui-text";
import { notFound } from "next/navigation";
import { ChapterPager } from "@/components/chapter-pager";
import { InlineMarkdown, Markdown } from "@/components/markdown";
import { ReadingLayout } from "@/components/reading-layout";
import { useMemo, useRef } from "react";
import { useReadingState } from "@/lib/reading-state-client";
import { useHighlightQueue } from "@/lib/reading-highlight-queue";
import { ReadingHighlights } from "@/components/reading-highlights";
import { useLongChapterLayout } from "@/components/long-chapter-layout";
import { ReadingProgress } from "@/components/reading-progress";
import { ReadingToolbar } from "@/components/reading-toolbar";
import { SessionRecovery } from "@/components/session-recovery";
import { SourceList } from "@/components/source-list";
import { TableOfContents } from "@/components/table-of-contents";
import { FavoriteButton } from "@/components/favorites";
import { useContent } from "@/content/client";
import type { Lang } from "@/content/types";
import { contentTypeLabel } from "@/lib/content-labels";
import { tagLabel } from "@/lib/tag-labels";
import { formatDate, paddedNumber } from "@/lib/format";
import { chapterGroupOf, chapterHeading } from "@/lib/chapter-label";
import { availableLangs, pickVersion } from "@/lib/language";
import { studyPeriodLabel } from "@/lib/study-period";
import { buildToc, buildHomeworkToc } from "@/lib/toc";

export default function ChapterView({
  bookSlug,
  chapterSlug,
}: {
  bookSlug: string;
  chapterSlug: string;
}) {
  const article = useRef<HTMLDivElement>(null);
  useLongChapterLayout(article, bookSlug, chapterSlug);
  const { state, account, authExpired, failed, refresh } = useReadingState(bookSlug, chapterSlug);
  const queue = useHighlightQueue(account, bookSlug, chapterSlug);
  const { getBook, getChapter, getAdjacentChapters } = useContent();
  const book = getBook(bookSlug);
  const chapter = getChapter(bookSlug, chapterSlug);
  const outline = useMemo(() => {
    if (!book || !chapter) return null;
    const langs = availableLangs(chapter.versions);
    const bilingual = langs.length > 1;
    const translation = bilingual ? undefined : chapter.translation;
    const hasHomeworkToc = chapter.group === "homework" ||
      (book.slug === "campus-linear-algebra-analytic-geometry" && chapter.slug === "exercise-slides");
    const toc = hasHomeworkToc ? buildHomeworkToc : buildToc;
    return {
      langs,
      bilingual,
      hasTranslation: Boolean(translation),
      tocs: langs.map((lang) => ({ lang, items: toc(chapter.versions[lang]!.body, lang) })),
      translationToc: translation ? toc(translation.body, "en") : [],
    };
  }, [book, chapter]);
  if (!book || !chapter || !outline?.langs.length) notFound();
  const { langs, bilingual, hasTranslation, tocs, translationToc } = outline;

  const adjacent = getAdjacentChapters(bookSlug, chapterSlug);
  const grouped = Boolean(chapterGroupOf(chapter, book.groups));
  const heading = chapterHeading(chapter, book.groups);
  const campusReading = book.category === "campus-courses";
  const numberedParagraphs = book.slug === "english-news-reading";
  const grade = studyPeriodLabel(book);

  const langBlock = (lang: Lang): Record<string, string> =>
    bilingual
      ? { "data-lang-block": lang, lang: lang === "zh" ? "zh-CN" : "en" }
      : { lang: lang === "zh" ? "zh-CN" : "en" };

  return (
    <div
      className="shell shell--reading"
      data-reading-preset={campusReading ? "campus-notes" : undefined}
    >
      <ReadingLayout
        progress={<ReadingProgress key={book.slug + "/" + chapter.slug} book={book.slug} chapter={chapter.slug} account={account} entry={state?.progress[0]} />}
        aside={
          <>
            <div data-reading-block="notes">
              {tocs.map(({ lang, items }) => (
                <div key={lang} {...langBlock(lang)}>
                  <TableOfContents items={items} />
                </div>
              ))}
            </div>
            {hasTranslation && (
              <div data-reading-block="translation">
                <TableOfContents items={translationToc} />
              </div>
            )}
          </>
        }
      >
        <header className="chapter-header">
          <p className="eyebrow">
            <UiText
              zh={heading}
              en={grouped ? heading : `Chapter ${paddedNumber(chapter.number)}`}
            />
          </p>
          {langs.map((lang) => {
            const version = chapter.versions[lang]!;
            return (
              <div key={lang} {...langBlock(lang)}>
                <h1 className="chapter-title">{version.title}</h1>
                {version.summary && (
                  <div className="chapter-lede">
                    <InlineMarkdown>{version.summary}</InlineMarkdown>
                  </div>
                )}
              </div>
            );
          })}
          {(chapter.publishedAt || bilingual || grade || book.studyPeriod) && (
            <div className="chapter-meta">
              {grade ? (
                <span>
                  <UiText zh={grade.zh} en={grade.en} />
                </span>
              ) : book.studyPeriod ? (
                <span>
                  <UiText zh={book.studyPeriod} en={book.studyPeriod} />
                </span>
              ) : (
                chapter.publishedAt && (
                  <span>
                    <UiText
                      zh={`首发于 ${formatDate(chapter.publishedAt)}`}
                      en={`Published ${formatDate(chapter.publishedAt)}`}
                    />
                  </span>
                )
              )}
              {bilingual && <span className="badge">中 / EN</span>}
            </div>
          )}
          {(chapter.contentType || chapter.tags?.length) && (
            <div className="chapter-tags">
              {chapter.contentType && (
                <span className="tag tag--type">
                  <UiText zh={contentTypeLabel(chapter.contentType)} />
                </span>
              )}
              {chapter.tags?.map((tag) => {
                const label = tagLabel(tag);
                return (
                  <span key={tag} className="tag">
                    <UiText zh={label.zh} en={label.en} />
                  </span>
                );
              })}
            </div>
          )}
          <div className="chapter-controls">
            <ReadingToolbar langs={langs} hasTranslation={hasTranslation} />
            <FavoriteButton book={book.slug} chapter={chapter.slug} />
          </div>
        </header>

        {(authExpired || queue.problem === "auth") && (
          <SessionRecovery onRetry={refresh} />
        )}

        <details className="toc-inline">
          <summary>
            <UiText zh="篇内目录" />
          </summary>
          <div data-reading-block="notes">
            {tocs.map(({ lang, items }) => (
              <div key={lang} {...langBlock(lang)}>
                <ul className="toc-inline__list">
                  {items.map((item) => (
                    <li key={item.id} className={`toc__item--h${item.depth}`}>
                      <a
                        href={`#${item.id}`}
                        aria-label={item.text}
                        dangerouslySetInnerHTML={{ __html: item.html }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {hasTranslation && (
            <div data-reading-block="translation">
              <ul className="toc-inline__list">
                {translationToc.map((item) => (
                  <li key={item.id} className={`toc__item--h${item.depth}`}>
                    <a
                      href={`#${item.id}`}
                      aria-label={item.text}
                      dangerouslySetInnerHTML={{ __html: item.html }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </details>

        <div ref={article}>
          <div data-reading-block="notes">
            {langs.map((lang) => (
              <div key={lang} className="prose lang-block" data-highlight-view={lang} {...langBlock(lang)}>
                <Markdown markdown={chapter.versions[lang]!.body} lang={lang} numberedParagraphs={numberedParagraphs} />
              </div>
            ))}
          </div>
          {hasTranslation && (
            <div
              data-reading-block="translation"
              data-highlight-view="translation"
              className="prose lang-block"
              lang="zh-CN"
            >
              <Markdown markdown={chapter.translation!.body} lang="en" numberedParagraphs={numberedParagraphs} />
            </div>
          )}
        </div>
        <ReadingHighlights key={book.slug + "/" + chapter.slug + "/" + (account ?? "")} root={article}
          account={account} queue={queue} state={state} failed={failed}
          authExpired={authExpired || queue.problem === "auth"} refresh={refresh} />
        <SourceList sources={chapter.sources} />
        <ChapterPager
          bookSlug={book.slug}
          groups={book.groups}
          prev={adjacent.prev}
          next={adjacent.next}
        />
      </ReadingLayout>
    </div>
  );
}
