import { ReaderLink as Link } from "@/components/navigation-feedback";
import type { CSSProperties, ReactNode } from "react";
import type { Book, Chapter } from "@/content/types";
import { pickVersion } from "@/lib/language";
import { formatDate } from "@/lib/format";
import { chapterNumberLabel } from "@/lib/chapter-label";
import { studyPeriodLabel } from "@/lib/study-period";
import { UiText } from "@/components/ui-text";

export function ChapterList({
  book,
  chapters = book.chapters,
  progress,
  summaries,
}: {
  book: Book;
  chapters?: Chapter[];
  progress: ReadonlyMap<string, number>;
  summaries: Record<string, ReactNode>;
}) {
  return (
    <ol className="chapter-list">
      {chapters.map((chapter, index) => {
        const zh = pickVersion(chapter.versions);
        const en = chapter.versions.en ?? zh;
        const bilingual = Boolean(chapter.versions.zh && chapter.versions.en);
        const grade = studyPeriodLabel(book);
        const rowMeta = grade
          ? <UiText zh={grade.zh} en={grade.en} />
          : book.studyPeriod ?? (chapter.publishedAt ? formatDate(chapter.publishedAt) : "");
        const percent = Math.floor(progress.get(chapter.slug) ?? 0);
        return (
          <li
            key={chapter.slug}
            className="chapter-list__item"
            style={{ "--i": index } as CSSProperties}
          >
            <Link prefetch={false} href={`/books/${book.slug}/${chapter.slug}/`} className="chapter-row">
              <span className="chapter-row__num">{chapterNumberLabel(chapter)}</span>
              <span className="chapter-row__body">
                <span className="chapter-row__title">
                  <UiText zh={zh.title} en={en.title} />
                  {bilingual && <span className="badge">中 / EN</span>}
                  {chapter.tags?.includes("原文") && <span className="badge"><UiText zh="原文" en="Original" /></span>}
                </span>
                {summaries[chapter.slug] && (
                  <span className="chapter-row__summary">{summaries[chapter.slug]}</span>
                )}
              </span>
              <span className="chapter-row__meta">
                {percent > 0 && (
                  <span className="chapter-row__progress" data-complete={percent === 100 || undefined}>
                    {percent === 100
                      ? <><span aria-hidden="true">✓</span><span className="reader-sr-only"><UiText zh="已完成" en="Completed" /></span></>
                      : <><span aria-hidden="true">{percent}%</span><span className="reader-sr-only"><UiText zh={`上次读到 ${percent}%`} en={`Last read at ${percent}%`} /></span></>}
                  </span>
                )}
                {rowMeta && <span className="chapter-row__date">{rowMeta}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
