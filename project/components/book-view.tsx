"use client";
import { UiText, UiCount } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/book-cover";
import { ChapterList } from "@/components/chapter-list";
import { ChapterGroupTabs } from "@/components/chapter-group-tabs";
import { FavoriteButton } from "@/components/favorites";
import { useContent } from "@/content/client";
import { useReadingState } from "@/lib/reading-state-client";
import { bookTitle } from "@/lib/book-titles";
import { studyPeriodLabel } from "@/lib/study-period";
import type { ReactNode } from "react";

export default function BookView({ slug, summaries }: { slug: string; summaries: Record<string, ReactNode> }) {
  const { getBook, getLibrarySections, taxonomyEnglish, bookEnglish } =
    useContent();
  const { state } = useReadingState(slug);
  const progress = new Map(state?.progress.map((entry) => [entry.chapter, entry.resume]));
  const book = getBook(slug);
  if (!book) notFound();
  const grade = studyPeriodLabel(book);
  const section = getLibrarySections().find((item) =>
    item.books.some((itemBook) => itemBook.slug === book.slug),
  );
  const campus = book.category === "campus-courses";
  const sourceDescription = campus
    ? { zh: "资料来自校内课件和课程练习。", en: "The notes draw on university course materials and exercises." }
    : book.submission
      ? { zh: "资料来自原书和读者整理的笔记。", en: "The materials come from the textbook and reader-contributed notes." }
      : book.collection || section?.slug === "ai-era" || section?.slug === "curated"
        ? {
          zh: "资料选自不同作者和发布渠道。",
          en: "The collection draws on different authors and publication channels.",
        }
        : { zh: "笔记依据公开课程资料整理。", en: "The notes draw on publicly available course materials." };
  const materialFolders = campus ? book.links?.filter((link) =>
    /^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(link.url)) ?? [] : [];
  const groups = book.groups?.flatMap((group) => {
    const chapters = book.chapters.filter((chapter) => chapter.group === group.id);
    return chapters.length ? [{ ...group, chapters }] : [];
  });
  const ungrouped = groups?.length
    ? book.chapters.filter((chapter) => !groups.some((group) => group.id === chapter.group))
    : [];

  return (
    <div className="shell">
      {section && (
        <Link className="book-back" href={`/categories/${section.slug}/`}>
          <span aria-hidden="true">←</span>
          <UiText
            zh={`返回${section.name}`}
            en={`Back to ${taxonomyEnglish[section.slug]?.name ?? section.name}`}
          />
        </Link>
      )}
      <header className="book-header">
        <BookCover book={book} size="sm" priority />
        <div className="book-header__heading">
          {grade ? (
            <p className="eyebrow"><UiText {...grade} /></p>
          ) : book.subtitle && <p className="eyebrow">{book.subtitle}</p>}
          <h1 className="book-title"><UiText {...bookTitle(book)} /></h1>
        </div>
        <div className="book-header__body">
          <p className="book-lede">
            <UiText
              zh={book.longDescription ?? book.description}
              en={
                bookEnglish[book.slug]
                  ? bookEnglish[book.slug].longDescription
                  : undefined
              }
            />
            <UiText zh={`${sourceDescription.zh} 原始资料链接见各篇开头的「来源」。`}
              en={` ${sourceDescription.en} See Sources at the start of each chapter for the links.`} />
          </p>
          <div className="book-header__actions">
            <p className="book-meta"><UiCount count={book.chapters.length} kind="chapters" /></p>
            <FavoriteButton book={book.slug} />
          </div>
        </div>
      </header>

      <section className="book-chapters" {...uiLabel("目录")}>
        <h2
          id="chapters-heading"
          className="section-heading"
          {...uiLabel("目录")}
        >
          <UiText zh="目录" />
        </h2>
        {materialFolders.length > 0 && <ul className="course-material-links">
          {materialFolders.map(({ url, label }) => <li key={url}>
            <a href={url} target="_blank" rel="noreferrer noopener">
              <UiText zh={label} en={label === "原始课件" ? "Original slides" :
                label === "OJ 作业原件" ? "Original OJ assignments" : "Course materials (Google Drive)"} />
            </a>
          </li>)}
        </ul>}
        {groups?.length ? (
          <>
            <ChapterGroupTabs book={book} progress={progress} groups={groups} summaries={summaries} />
            {ungrouped.length > 0 && (
              <div className="chapter-group">
                <ChapterList book={book} progress={progress} chapters={ungrouped} summaries={summaries} />
              </div>
            )}
          </>
        ) : (
          <ChapterList book={book} progress={progress} summaries={summaries} />
        )}
      </section>
    </div>
  );
}
