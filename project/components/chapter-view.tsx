"use client";
import Link from "next/link";
import { studyBlockProfile } from "@/lib/study-blocks";
import { CardFavorites } from "./card-favorites";
import { parseNumberedTranslations } from "@/lib/campus-folds";
import { UiText } from "@/components/ui-text";
import { notFound } from "next/navigation";
import { ChapterPager } from "@/components/chapter-pager";
import { InlineMarkdown, Markdown } from "@/components/markdown";
import { MobileContents, type DirectoryItem } from "./mobile-contents";
import { anchorIdFromHash } from "@/components/navigation-feedback";
import { ReadingLayout } from "@/components/reading-layout";
import { useEffect, useRef, type MouseEvent } from "react";
import { useReadingState } from "@/lib/reading-state-client";
import { isReadingJumping, revealAnchorTarget, smartScrollToElement } from "@/lib/reading-scroll";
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
import { bookGroupStorageKey } from "@/lib/crumbs";
import { chapterGroupOf, chapterHeading } from "@/lib/chapter-label";
import { studyPeriodLabel } from "@/lib/study-period";
import type { buildChapterOutline } from "@/lib/toc";

let initialHashAligned = false;

export default function ChapterView({
  bookSlug,
  chapterSlug,
  outline,
  directory,
}: {
  directory: DirectoryItem[];
  bookSlug: string;
  chapterSlug: string;
  outline: ReturnType<typeof buildChapterOutline>;
}) {
  const article = useRef<HTMLDivElement>(null);
  const annotationSlot = useRef<HTMLDivElement>(null);
  const railAnnotationSlot = useRef<HTMLDivElement>(null);
  const resumeSlot = useRef<HTMLDivElement>(null);
  useLongChapterLayout(article, bookSlug, chapterSlug);
  const { state, preview, account, authExpired, failed, refresh } = useReadingState(bookSlug, chapterSlug);
  const queue = useHighlightQueue(account, bookSlug, chapterSlug);
  const book = useContent().books.find(item => item.slug === bookSlug);
  const index = book?.chapters.findIndex(item => item.slug === chapterSlug) ?? -1;
  const chapter = book?.chapters[index];
  const group = book && chapter ? chapterGroupOf(chapter, book.groups) : undefined;
  const groupId = group?.id;
  useEffect(() => {
    if (!groupId) return;
    try {
      window.sessionStorage.setItem(bookGroupStorageKey(bookSlug), groupId);
    } catch {
      // Storage may be unavailable; returning links still carry ?group=.
    }
  }, [bookSlug, groupId]);

  useEffect(() => {
    if (initialHashAligned) return;
    initialHashAligned = true;
    if (isReadingJumping() || !window.location.hash) return;
    const navEntry = performance.getEntriesByType?.("navigation")?.[0] as PerformanceNavigationTiming | undefined;
    if (navEntry?.type === "back_forward") return;
    const id = anchorIdFromHash(window.location.hash);
    const target = id ? document.getElementById(id) : null;
    if (!target || !article.current?.contains(target)) return;
    revealAnchorTarget(target);
    smartScrollToElement(target, { instant: true, settle: true, observe: article.current });
  }, [bookSlug, chapterSlug]);
  if (!book || !chapter || !outline.langs.length) notFound();
  const { langs, bilingual, hasTranslation, tocs, translationToc } = outline;

  const grouped = Boolean(group);
  const heading = chapterHeading(chapter, book.groups);
  const campusReading = book.category === "campus-courses";
  const isOriginal = Boolean(chapter.tags?.includes("原文"));
  const studyProfile = studyBlockProfile(book.slug, { isOriginal });
  const studyInteractive = Boolean(studyProfile);
  const numberedParagraphs = book.slug === "english-news-reading";
  const inlineTranslations =
    studyProfile === "english-news" && chapter.translation
      ? parseNumberedTranslations(chapter.translation.body)
      : undefined;
  const usesInlineTranslations = Boolean(inlineTranslations && inlineTranslations.size > 0);
  const showStandaloneTranslation = hasTranslation && !usesInlineTranslations;
  const effectiveOutline = showStandaloneTranslation
    ? outline
    : { ...outline, hasTranslation: false, translationToc: [] };
  const bodyChars =
    langs.reduce((sum, lang) => sum + chapter.versions[lang]!.body.length, 0) +
    (showStandaloneTranslation ? chapter.translation!.body.length : 0);
  const longChapter = bodyChars >= 16_000;
  const grade = studyPeriodLabel(book);

  const langBlock = (lang: Lang): Record<string, string> =>
    bilingual
      ? { "data-lang-block": lang, lang: lang === "zh" ? "zh-CN" : "en" }
      : { lang: lang === "zh" ? "zh-CN" : "en" };

  function handleInlineTocClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const hash = `#${id}`;
    if (window.location.hash !== hash) {
      history.pushState(history.state, "", hash);
    }
    revealAnchorTarget(target);
    smartScrollToElement(target, { settle: true });
  }

  return (
    <div
      className="shell shell--reading"
      data-study-blocks={studyProfile || undefined}
      data-reading-preset={campusReading ? "campus-notes" : undefined}
    >
      <ReadingLayout
        progress={<>
          <div className="chapter-rail-actions"><div ref={railAnnotationSlot} /></div>
          <ReadingProgress key={book.slug + "/" + chapter.slug} book={book.slug} chapter={chapter.slug}
            account={account} entry={state?.progress[0] ?? preview} resumeSlot={resumeSlot} />
        </>}
        aside={
          <>
            <div data-reading-block="notes">
              {tocs.map(({ lang, items }) => (
                <div key={lang} {...langBlock(lang)}>
                  <TableOfContents items={items} />
                </div>
              ))}
            </div>
            {showStandaloneTranslation && (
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
          {(chapter.publishedAt || bilingual || grade || book.studyPeriod || chapter.contentType || chapter.tags?.length) && (
            <div className="chapter-meta-row">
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
            </div>
          )}
          <SourceList sources={chapter.sources} />
          {studyInteractive && !!chapter.prereqs?.length && (
            <div className="chapter-prereqs">
              <span><UiText zh="前置知识" en="Prerequisites" /></span>
              {chapter.prereqs.map(({ target, label }) => (
                <Link key={target} prefetch={false} href={`/books/${target}/`}>{label}</Link>
              ))}
            </div>
          )}
          <div className="chapter-controls">
            <ReadingToolbar langs={langs} hasTranslation={showStandaloneTranslation} />
            <div className="chapter-personal-controls reader-mobile-bar">
              <MobileContents book={book} chapter={chapterSlug} directory={directory} outline={effectiveOutline} />
              <FavoriteButton book={book.slug} chapter={chapter.slug} />
              <div ref={annotationSlot} />
            </div>
            <div className="chapter-resume-slot" ref={resumeSlot} />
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
                        onClick={(event) => handleInlineTocClick(event, item.id)}
                        dangerouslySetInnerHTML={{ __html: item.html }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {showStandaloneTranslation && (
            <div data-reading-block="translation">
              <ul className="toc-inline__list">
                {translationToc.map((item) => (
                  <li key={item.id} className={`toc__item--h${item.depth}`}>
                    <a
                      href={`#${item.id}`}
                      aria-label={item.text}
                      onClick={(event) => handleInlineTocClick(event, item.id)}
                      dangerouslySetInnerHTML={{ __html: item.html }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </details>

        <div
          className="reading-annotation-content"
          data-long-chapter={longChapter ? "" : undefined}
          data-cpp-exercises={book.slug === "campus-cpp-programming" && (groupId === "homework" || groupId === "exam") ? "" : undefined}
          ref={article}
        >
          <div data-reading-block="notes">
            {langs.map((lang) => (
              <div key={lang} className="prose lang-block" data-highlight-view={lang} {...langBlock(lang)}>
                <Markdown
                  questions={chapter.versions[lang]!.questions}
                  studyProfile={studyProfile}
                  inlineTranslations={inlineTranslations}
                  markdown={chapter.versions[lang]!.body}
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
              <Markdown markdown={chapter.translation!.body} lang="en" numberedParagraphs={numberedParagraphs} />
            </div>
          )}
        </div>
        {studyInteractive && <CardFavorites root={article} key={"cards/" + book.slug + "/" + chapter.slug}
          book={book.slug} chapter={chapter.slug} />}
        <ReadingHighlights key={book.slug + "/" + chapter.slug + "/" + (account ?? "")} root={article}
          annotationSlot={annotationSlot} railAnnotationSlot={railAnnotationSlot} book={book.slug} chapter={chapter.slug}
          account={account} queue={queue} state={state} failed={failed}
          authExpired={authExpired || queue.problem === "auth"} refresh={refresh} />
        <ChapterPager
          bookSlug={book.slug}
          groups={book.groups}
          group={groupId}
          prev={book.chapters[index - 1]}
          next={book.chapters[index + 1]}
        />
      </ReadingLayout>
    </div>
  );
}
