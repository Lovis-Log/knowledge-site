"use client";

import "@/app/shelf-and-recents.css";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { Book, Chapter } from "@/content/types";
import type { ReadingState } from "@/lib/reading-state-types";
import { useContent } from "@/content/client";
import { BookCover } from "@/components/book-cover";
import { FavoriteButton } from "@/components/favorite-button";
import { ReaderLink as Link, startNavigation } from "@/components/navigation-feedback";
import { UiCount, UiText } from "@/components/ui-text";
import { bookTitle } from "@/lib/book-titles";
import { chapterNumberLabel } from "@/lib/chapter-label";
import { contentTypeLabel } from "@/lib/content-labels";
import { bookGroupHref, validChapterGroup } from "@/lib/crumbs";
import { formatAuthors } from "@/lib/format";
import { pickVersion } from "@/lib/language";
import { useReadingState } from "@/lib/reading-state-client";
import { studyPeriodLabel } from "@/lib/study-period";
import { uiLabel } from "@/lib/ui-language";

type SpreadContextValue = {
  openBook: (book: Book, triggerEl?: HTMLElement | null) => void;
};

const BookSpreadContext = createContext<SpreadContextValue | null>(null);

export function useBookSpread() {
  return useContext(BookSpreadContext);
}

function isPlainLeftClick(event: MouseEvent<HTMLElement>) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function formatRelativeTime(timestamp: number): { zh: string; en: string } {
  const diff = Math.max(0, Date.now() - timestamp);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return { zh: "刚刚", en: "Just now" };
  if (diff < hour) {
    const mins = Math.floor(diff / minute);
    return { zh: `${mins} 分钟前`, en: `${mins}m ago` };
  }
  if (diff < day) {
    const hours = Math.floor(diff / hour);
    return { zh: `${hours} 小时前`, en: `${hours}h ago` };
  }
  const days = Math.floor(diff / day);
  if (days === 1) return { zh: "昨天", en: "Yesterday" };
  if (days < 7) return { zh: `${days} 天前`, en: `${days}d ago` };
  const date = new Date(timestamp);
  const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return { zh: iso, en: iso };
}

function collectBookTags(book: Book): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const chapter of book.chapters) {
    for (const tag of chapter.tags ?? []) {
      const trimmed = tag.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      tags.push(trimmed);
      if (tags.length >= 5) return tags;
    }
  }
  return tags;
}

export function BookSpreadProvider({ children, readingState }: { children: ReactNode; readingState: ReadingState | null }) {
  const [active, setActive] = useState<{ book: Book; trigger: HTMLElement | null } | null>(null);
  const openBook = useCallback((book: Book, triggerEl?: HTMLElement | null) => {
    setActive({ book, trigger: triggerEl ?? null });
  }, []);
  const handleClosed = useCallback(() => {
    setActive(null);
  }, []);
  const value = useMemo(() => ({ openBook }), [openBook]);

  return (
    <BookSpreadContext.Provider value={value}>
      {children}
      {active && (
        <BookSpreadDialog
          book={active.book}
          trigger={active.trigger}
          readingState={readingState}
          onClosed={handleClosed}
        />
      )}
    </BookSpreadContext.Provider>
  );
}

function BookSpreadDialog({
  book,
  trigger,
  readingState,
  onClosed,
}: {
  book: Book;
  trigger: HTMLElement | null;
  readingState: ReadingState | null;
  onClosed: () => void;
}) {
  const router = useRouter();
  const { sections, taxonomyEnglish, bookEnglish } = useContent();
  // The shelf only has recent entries. Refresh older books and per-chapter progress.
  const { state: fullBook } = useReadingState(book.slug);
  const state = fullBook ?? readingState;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const spreadRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const leftPageRef = useRef<HTMLDivElement>(null);
  const leftBlockRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const tabLineRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef(0);
  const flipProgress = useRef(0);
  const closingRef = useRef(false);
  const diveTimerRef = useRef<number | undefined>(undefined);
  const [diving, setDiving] = useState(false);

  const groups = useMemo(() => {
    if (!book.groups?.length) return [];
    return book.groups.flatMap((group) => {
      const chapters = book.chapters.filter((chapter) => chapter.group === group.id);
      return chapters.length ? [{ ...group, chapters }] : [];
    });
  }, [book]);

  const defaultGroupId = validChapterGroup(book.groups, "course")?.id ?? groups[0]?.id ?? "";
  const [activeGroupId, setActiveGroupId] = useState(defaultGroupId);

  useEffect(() => {
    setActiveGroupId(defaultGroupId);
  }, [defaultGroupId]);

  const progressMap = useMemo(() => {
    const map = new Map<string, { resume: number; furthest: number; lastReadAt: number }>();
    for (const entry of state?.progress ?? []) {
      if (entry.book !== book.slug) continue;
      map.set(entry.chapter, {
        resume: entry.resume,
        furthest: entry.furthest,
        lastReadAt: entry.lastReadAt,
      });
    }
    return map;
  }, [book.slug, state]);

  const latestProgress = useMemo(() => {
    let best: { chapter: Chapter; resume: number; lastReadAt: number } | null = null;
    for (const entry of state?.progress ?? []) {
      if (entry.book !== book.slug) continue;
      const chapter = book.chapters.find((c) => c.slug === entry.chapter);
      if (!chapter) continue;
      if (!best || entry.lastReadAt > best.lastReadAt) {
        best = { chapter, resume: Math.floor(entry.resume), lastReadAt: entry.lastReadAt };
      }
    }
    return best;
  }, [book, state]);

  const visibleChapters = useMemo(() => {
    if (!groups.length) return book.chapters;
    const selected = groups.find((g) => g.id === activeGroupId) ?? groups[0];
    return selected?.chapters ?? book.chapters;
  }, [book.chapters, groups, activeGroupId]);

  const resumeInView = useMemo(() => {
    let best: { chapter: Chapter; lastReadAt: number } | null = null;
    for (const chapter of visibleChapters) {
      const p = progressMap.get(chapter.slug);
      if (!p) continue;
      if (!best || p.lastReadAt > best.lastReadAt) {
        best = { chapter, lastReadAt: p.lastReadAt };
      }
    }
    return best?.chapter ?? latestProgress?.chapter ?? null;
  }, [visibleChapters, progressMap, latestProgress]);

  const doneCount = useMemo(() => {
    let count = 0;
    for (const chapter of book.chapters) {
      const pct = Math.floor(progressMap.get(chapter.slug)?.resume ?? 0);
      if (pct >= 100) count++;
    }
    return count;
  }, [book.chapters, progressMap]);

  const completionPct = book.chapters.length ? Math.round((doneCount / book.chapters.length) * 100) : 0;

  const syncTabLine = useCallback(() => {
    const container = tabsRef.current;
    const line = tabLineRef.current;
    if (!container || !line) return;
    const activeTab = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!activeTab) {
      line.style.opacity = "0";
      return;
    }
    line.style.width = `${activeTab.offsetWidth}px`;
    line.style.transform = `translateX(${activeTab.offsetLeft}px)`;
    line.style.opacity = "1";
  }, []);

  useLayoutEffect(() => {
    syncTabLine();
    const container = tabsRef.current;
    if (!container) return;
    const observer = new ResizeObserver(syncTabLine);
    observer.observe(container);
    const langObserver = new MutationObserver(syncTabLine);
    langObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-ui-lang"],
    });
    return () => {
      observer.disconnect();
      langObserver.disconnect();
    };
  }, [activeGroupId, groups, syncTabLine]);

  const restoreTrigger = useCallback(() => {
    trigger?.classList.remove("is-vanished");
  }, [trigger]);

  const runFlip = useCallback(
    (closing: boolean) => {
      cancelAnimationFrame(rafRef.current);
      const dialog = dialogRef.current;
      const spread = spreadRef.current;
      const backdrop = backdropRef.current;
      const flap = flapRef.current;
      const leftPage = leftPageRef.current;
      const leftBlock = leftBlockRef.current;
      if (!dialog || !spread || !backdrop || !flap || !leftPage || !leftBlock) {
        if (closing) {
          restoreTrigger();
          onClosed();
        }
        return;
      }

      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      const mobile = window.innerWidth <= 767;
      // Measure the untransformed destination even when reversing mid-flight.
      const previousTransform = spread.style.transform;
      spread.style.transform = "none";
      const spreadRect = spread.getBoundingClientRect();
      spread.style.transform = previousTransform;
      const srcCover = trigger?.querySelector<HTMLElement>(".book3d")?.getBoundingClientRect();
      const sx = srcCover && spreadRect.width > 0 ? (srcCover.width * 2) / spreadRect.width : 0.78;
      const sy = srcCover && spreadRect.height > 0 ? srcCover.height / spreadRect.height : 0.78;
      const dx = srcCover ? srcCover.left - spreadRect.left - spreadRect.width / 2 : 0;
      const dy = srcCover
        ? srcCover.top + srcCover.height / 2 - spreadRect.top - spreadRect.height / 2
        : 20;
      const from = closing ? flipProgress.current : 0;
      const to = closing ? 0 : 1;
      const dur = (mobile ? 200 : closing ? 300 : 440) * Math.abs(to - from);
      const t0 = performance.now();

      const tick = (now: number) => {
        const raw = motion.matches || !dur ? 1 : Math.max(0, Math.min(1, (now - t0) / dur));
        const p = from + (to - from) * raw;
        flipProgress.current = p;

        if (mobile) {
          spread.style.opacity = String(p);
          backdrop.style.opacity = String(p);
          spread.style.transform = `translateY(${(1 - p) * 18}px) scale(${0.96 + p * 0.04})`;
        } else {
          const fly = 1 - Math.pow(1 - Math.min(p / 0.68, 1), 3);
          const ft = Math.max(0, (p - 0.08) / 0.92);
          const fold = ft * ft * (3 - 2 * ft);
          const arc = Math.sin(Math.PI * fold);
          const tx = dx * (1 - fly);
          const ty = dy * (1 - fly) - 5 * Math.sin(Math.PI * p);
          const scX = sx + (1 - sx) * fly - 0.05 * arc;
          const scY = sy + (1 - sy) * fly - 0.05 * arc;

          spread.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scX}, ${scY})`;
          if (fold < 0.5) {
            flap.style.display = "block";
            flap.style.transform = `translateZ(2px) rotateY(${-180 * fold}deg)`;
            flap.style.setProperty("--shade", (0.24 * arc).toFixed(3));
            leftPage.style.visibility = "hidden";
            leftPage.style.opacity = "0";
            leftPage.style.transform = "rotateY(90deg)";
            leftBlock.style.visibility = "hidden";
            leftBlock.style.opacity = "0";
            leftBlock.style.transform = "rotateY(90deg)";
          } else {
            const backProgress = (fold - 0.5) * 2;
            const backAngle = 90 * (1 - backProgress);
            flap.style.display = "none";
            leftPage.style.visibility = "visible";
            leftPage.style.opacity = "1";
            leftPage.style.transform = `translateZ(1px) rotateY(${backAngle}deg)`;
            leftPage.style.setProperty("--left-shade", (0.22 * (1 - backProgress)).toFixed(3));
            leftBlock.style.visibility = "visible";
            leftBlock.style.opacity = "1";
            leftBlock.style.transform = `rotateY(${backAngle}deg)`;
          }
          backdrop.style.opacity = String(Math.min(1, Math.max(0, p * 1.45)));
          spread.style.opacity = srcCover ? "1" : String(Math.min(1, p * 5));
        }

        if (raw < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else if (closing) {
          if (dialog.open) dialog.close();
          restoreTrigger();
          trigger?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
          onClosed();
        } else {
          spread.style.transform = "none";
          spread.style.opacity = "1";
          flap.style.display = "none";
          leftPage.style.visibility = "visible";
          leftPage.style.opacity = "1";
          leftPage.style.transform = "none";
          leftPage.style.setProperty("--left-shade", "0");
          leftBlock.style.visibility = "visible";
          leftBlock.style.opacity = "1";
          leftBlock.style.transform = "none";
          backdrop.style.opacity = "1";
          syncTabLine();
        }
      };

      tick(t0);
    },
    [onClosed, restoreTrigger, syncTabLine, trigger],
  );

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (spreadRef.current) spreadRef.current.inert = true;
    runFlip(true);
  }, [runFlip]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    closingRef.current = false;
    if (spreadRef.current) spreadRef.current.inert = false;
    if (!dialog.open) dialog.showModal();
    trigger?.classList.add("is-vanished");
    runFlip(false);

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (diveTimerRef.current !== undefined) window.clearTimeout(diveTimerRef.current);
      if (spreadRef.current) spreadRef.current.inert = false;
      if (dialog.open) dialog.close();
      restoreTrigger();
    };
  }, [restoreTrigger, runFlip, trigger]);

  const navigateWithDive = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!isPlainLeftClick(event)) return;
      event.preventDefault();
      if (closingRef.current) return;
      cancelAnimationFrame(rafRef.current);
      closingRef.current = true;
      if (spreadRef.current) spreadRef.current.inert = true;
      setDiving(true);
      startNavigation(href, { resetScroll: true });
      router.push(href, { scroll: false });
      // Keep the softened transition veil up until the new route unmounts this dialog.
      // Fallback cleanup only triggers if navigation is aborted and the page never changes.
      diveTimerRef.current = window.setTimeout(() => {
        closingRef.current = false;
        if (spreadRef.current) spreadRef.current.inert = false;
        setDiving(false);
      }, 6000);
    },
    [router],
  );

  const section = sections.find((item) => item.books.some((b) => b.slug === book.slug));
  const title = bookTitle(book);
  const grade = studyPeriodLabel(book);
  const isCollection = book.collection && !book.submission;
  const typeBadge = book.submission
    ? { zh: "投稿", en: "Submission" }
    : isCollection
      ? { zh: "多来源", en: "Multiple sources" }
      : book.contentType
        ? { zh: contentTypeLabel(book.contentType), en: undefined }
        : null;
  const bylineZh = book.author ? formatAuthors(book.author) : "";
  const bylineEn = book.author ? formatAuthors(book.author, 2, "en") : "";
  const campus = book.category === "campus-courses";
  const sourceDescription = campus
    ? {
        zh: "资料来自校内课件和课程练习，原始资料链接见各篇开头的「来源」。",
        en: "The notes draw on university course materials and exercises. See Sources at the start of each chapter.",
      }
    : book.submission
      ? {
          zh: "资料来自原书和读者整理的笔记，原始资料链接见各篇开头的「来源」。",
          en: "The materials come from the textbook and reader-contributed notes. See Sources in each chapter.",
        }
      : book.collection || section?.slug === "ai-era" || section?.slug === "curated"
        ? {
            zh: "资料选自不同作者和发布渠道，原文链接见各篇开头的「来源」。",
            en: "The collection draws on different authors and channels. See Sources at the start of each chapter.",
          }
        : {
            zh: "笔记依据公开课程资料整理，原始资料链接见各篇开头的「来源」。",
            en: "The notes draw on publicly available course materials. See Sources at the start of each chapter.",
          };

  const fullCatalogHref = bookGroupHref(book.slug, validChapterGroup(book.groups, activeGroupId || "course")?.id);
  const tags = useMemo(() => collectBookTags(book), [book]);

  useEffect(() => {
    router.prefetch(fullCatalogHref);
  }, [router, fullCatalogHref]);

  useEffect(() => {
    if (!resumeInView) return;
    router.prefetch(`/books/${book.slug}/${resumeInView.slug}/`);
  }, [router, book.slug, resumeInView]);

  const dialogNode = (
    <dialog
      ref={dialogRef}
      className={`book-dialog${diving ? " is-diving" : ""}`}
      aria-labelledby="book-spread-title"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
    >
      <div ref={backdropRef} className="book-backdrop" onClick={requestClose} />
      <div className="book-scene">
        <div ref={spreadRef} className="book-spread" data-book={book.slug}>
          <div ref={leftBlockRef} className="spread-block left" />
          <div className="spread-block right" />
          <div ref={flapRef} className="spread-flap" aria-hidden="true">
            <div className="spread-flap-front">
              <BookCover book={book} priority />
            </div>
            <div className="spread-flap-back" />
          </div>

          <div ref={leftPageRef} className="spread-page left">
            <div className="spread-left-top">
              <div className="spread-thumb">
                <BookCover book={book} size="sm" priority />
              </div>
              <div className="spread-left-heading">
                <div className="spread-title-row">
                  <div style={{ minWidth: 0 }}>
                    {section && (
                      <div className="spread-eyebrow">
                        <UiText zh={section.name} en={taxonomyEnglish[section.slug]?.name} />
                        {grade && (
                          <>
                            {" · "}
                            <UiText zh={grade.zh} en={grade.en} />
                          </>
                        )}
                      </div>
                    )}
                    <h2 className="spread-title" id="book-spread-title">
                      <UiText zh={title.zh} en={title.en} />
                    </h2>
                  </div>
                  <FavoriteButton book={book.slug} />
                </div>
                <div className="spread-meta-chips">
                  {typeBadge && (
                    <span className="spread-chip spread-chip--accent">
                      <UiText zh={typeBadge.zh} en={typeBadge.en} />
                    </span>
                  )}
                  {grade && (
                    <span className="spread-chip">
                      <UiText zh={grade.zh} en={grade.en} />
                    </span>
                  )}
                  {bylineZh && (
                    <span className="spread-chip">
                      <UiText zh={bylineZh} en={bylineEn} />
                    </span>
                  )}
                </div>
              </div>
            </div>

            <p className="spread-desc">
              <UiText
                zh={book.longDescription ?? book.description}
                en={bookEnglish[book.slug]?.longDescription ?? bookEnglish[book.slug]?.description}
              />
            </p>

            {tags.length > 0 && (
              <div className="spread-tags">
                {tags.map((tag) => (
                  <span key={tag} className="spread-tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="spread-progress-card">
              <div className="spread-progress-head">
                <span>
                  <UiText zh="本书阅读进度" en="Reading progress" />
                </span>
                <strong>
                  <UiText
                    zh={`已完成 ${doneCount} / ${book.chapters.length} 节（${completionPct}%）`}
                    en={`${doneCount} / ${book.chapters.length} done (${completionPct}%)`}
                  />
                </strong>
              </div>
              <div className="recent-bar">
                <span style={{ width: `${completionPct}%` }} />
              </div>
              <div className="spread-last-read">
                {latestProgress ? (
                  (() => {
                    const rel = formatRelativeTime(latestProgress.lastReadAt);
                    const chZh = pickVersion(latestProgress.chapter.versions).title;
                    const chEn = latestProgress.chapter.versions.en?.title ?? chZh;
                    const num = chapterNumberLabel(latestProgress.chapter);
                    return (
                      <UiText
                        zh={`最近阅读：${rel.zh} · ${num} ${chZh}（${latestProgress.resume}%）`}
                        en={`Last read: ${rel.en} · ${num} ${chEn} (${latestProgress.resume}%)`}
                      />
                    );
                  })()
                ) : (
                  <UiText zh="尚未开始阅读" en="Not started yet" />
                )}
              </div>
            </div>

            <div className="spread-source-note">
              <UiText zh={sourceDescription.zh} en={sourceDescription.en} />
            </div>

            <div className="spread-left-foot">
              <span>
                <UiText zh={`更新于 ${book.updatedAt}`} en={`Updated ${book.updatedAt}`} />
              </span>
              <Link
                prefetch={false}
                href={fullCatalogHref}
                className="lm-pill-btn"
                onClick={(event) => navigateWithDive(event, fullCatalogHref)}
              >
                <UiText zh="打开独立书目页 ↗" en="Full catalog ↗" />
              </Link>
            </div>
          </div>

          <div className="spread-page right">
            <div className="spread-mobile-head">
              <div className="spread-mobile-head__info">
                <p className="spread-mobile-head__title">
                  <UiText zh={title.zh} en={title.en} />
                </p>
              </div>
              <div className="spread-mobile-head__actions">
                <FavoriteButton book={book.slug} />
                <button
                  type="button"
                  data-flat-control=""
                  className="spread-close"
                  onClick={requestClose}
                  {...uiLabel("关闭目录", "Close contents")}
                >
                  ×
                </button>
              </div>
            </div>

            <div className="spread-right-head">
              {groups.length > 0 ? (
                <div
                  ref={tabsRef}
                  className="lm-seg-tabs"
                  role="tablist"
                  {...uiLabel("目录分组", "Contents group")}
                >
                  {groups.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      data-flat-control=""
                      className="lm-seg-tab"
                      aria-selected={activeGroupId === group.id}
                      onClick={() => setActiveGroupId(group.id)}
                    >
                      <UiText
                        zh={group.heading}
                        en={
                          group.id === "course"
                            ? "Course contents"
                            : group.id === "homework"
                              ? "Homework"
                              : group.id === "exam" ? "Exams" : group.heading
                        }
                      />
                    </button>
                  ))}
                  <span ref={tabLineRef} className="lm-seg-line" aria-hidden="true" />
                </div>
              ) : (
                <h3 className="spread-right-heading">
                  <UiText zh="目录" en="Contents" />
                </h3>
              )}
              <button
                type="button"
                data-flat-control=""
                className="spread-close"
                style={{ display: "var(--spread-desktop-close, grid)" }}
                onClick={requestClose}
                {...uiLabel("关闭目录", "Close contents")}
              >
                ×
              </button>
            </div>

            <div className="spread-scroll-area">
              <ul className="spread-ch-list">
                {visibleChapters.map((chapter) => {
                  const chZh = pickVersion(chapter.versions).title;
                  const chEn = chapter.versions.en?.title ?? chZh;
                  const num = chapterNumberLabel(chapter);
                  const pct = Math.floor(progressMap.get(chapter.slug)?.resume ?? 0);
                  const isResume = resumeInView?.slug === chapter.slug;
                  const href = `/books/${book.slug}/${chapter.slug}/`;
                  return (
                    <li key={chapter.slug}>
                      <Link
                        prefetch={false}
                        href={href}
                        className={`spread-ch-link${isResume ? " is-resume" : ""}`}
                        onPointerEnter={() => router.prefetch(href)}
                        onFocus={() => router.prefetch(href)}
                        onClick={(event) => navigateWithDive(event, href)}
                      >
                        <span className="spread-ch-left">
                          <span className="spread-ch-num">{num}</span>
                          <span className="spread-ch-name" title={chZh}>
                            <UiText zh={chZh} en={chEn} />
                          </span>
                        </span>
                        {pct > 0 && (
                          <span className={`spread-ch-pct${pct >= 100 ? " done" : ""}`}>
                            {pct >= 100 ? "✓" : `${pct}%`}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="spread-pagefoot">
              <span className="spread-pagefoot-hint">
                <UiCount count={visibleChapters.length} kind="chapters" />
              </span>
              <div className="spread-pagefoot-actions">
                <Link
                  prefetch={false}
                  href={fullCatalogHref}
                  className="lm-pill-btn spread-mobile-full-link"
                  onClick={(event) => navigateWithDive(event, fullCatalogHref)}
                >
                  <UiText zh="独立书目页 ↗" en="Full catalog ↗" />
                </Link>
                {resumeInView && (
                  <Link
                    prefetch={false}
                    href={`/books/${book.slug}/${resumeInView.slug}/`}
                    className="lm-pill-btn lm-pill-btn--primary"
                    onClick={(event) =>
                      navigateWithDive(event, `/books/${book.slug}/${resumeInView.slug}/`)
                    }
                  >
                    <UiText
                      zh={`继续阅读 · ${chapterNumberLabel(resumeInView)} →`}
                      en={`Continue · ${chapterNumberLabel(resumeInView)} →`}
                    />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );

  if (typeof document === "undefined") return null;
  return createPortal(dialogNode, document.body);
}
