"use client";

import { animateUi, sheetExit } from "@/lib/ui-motion";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Book, Lang } from "@/content/types";
import type { buildChapterOutline, DirectoryItem, DirectorySection } from "@/lib/toc";
import { bookTitle } from "@/lib/book-titles";
import { bookGroupHref } from "@/lib/crumbs";
import { chapterPath } from "@/lib/language";
import { revealAnchorTarget, smartScrollToElement } from "@/lib/reading-scroll";
import { uiLabel, uiPlaceholder } from "@/lib/ui-language";
import { ReaderLink } from "./navigation-feedback";
import { UiText } from "./ui-text";

export type { DirectoryItem, DirectorySection };

type Props = {
  book: Book;
  chapter: string;
  directory: DirectoryItem[];
  outline: ReturnType<typeof buildChapterOutline>;
};

const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

function ChapterChevron() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 3 5 5-5 5" />
    </svg>
  );
}

function SectionChevron() {
  return (
    <svg className="mobile-section-arrow" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 3 5 5-5 5" />
    </svg>
  );
}

export function MobileContents({ book, chapter, directory, outline }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [lang, setLang] = useState<Lang>("zh");
  const [translation, setTranslation] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([chapter]));
  const [mountedChapters, setMountedChapters] = useState<Set<string>>(() => new Set([chapter]));
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const previousOverflow = useRef<string | null>(null);
  const navigating = useRef(false);
  const current = directory.find(item => item.slug === chapter);
  const currentSections: DirectorySection[] = translation ? outline.translationToc :
    (outline.tocs.find(toc => toc.lang === lang) ?? outline.tocs[0])?.items ?? [];
  const title = (item: DirectoryItem) => (lang === "en" ? item.en : item.zh) ?? item.zh ?? item.en ?? "";
  const here = currentSections.find(section => section.id === active);
  const term = normalize(search);

  const unlockOverflow = () => {
    if (previousOverflow.current === null) return;
    document.documentElement.style.overflow = previousOverflow.current;
    previousOverflow.current = null;
  };

  const sectionsFor = (item: DirectoryItem): DirectorySection[] => {
    if (item.slug === chapter) return currentSections;
    if (!item.sections) return [];
    return item.sections[lang] ?? item.sections.zh ?? item.sections.en ?? [];
  };

  useEffect(() => {
    setExpanded(new Set([chapter]));
    setMountedChapters(new Set([chapter]));
    unlockOverflow();
    if (dialog.current?.open) dialog.current.close();
    setOpen(false);
  }, [chapter]);

  useEffect(() => {
    // Reuse the rail's current heading. Do not scan the article again on scroll.
    const rail = document.querySelector(".toc-rail__contents");
    const media = matchMedia("(max-width: 767px)");
    const sync = () => {
      if (!media.matches) { setOpen(false); return; }
      const { lang: rawLang = "zh", readingView } = document.documentElement.dataset;
      const nextLang: Lang = rawLang === "en" ? "en" : "zh";
      const translated = outline.hasTranslation && readingView === "translation";
      const scope = translated ? '[data-reading-block="translation"]' :
        '[data-reading-block="notes"]' + (outline.bilingual ? ' [data-lang-block="' + nextLang + '"]' : "");
      setLang(nextLang);
      setTranslation(translated);
      setActive(rail?.querySelector(scope + " .toc__link.is-active")?.getAttribute("href")?.slice(1) ?? "");
    };
    sync();
    const changes = new MutationObserver(sync);
    if (rail) changes.observe(rail, { subtree: true, attributes: true, attributeFilter: ["class"] });
    changes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang", "data-reading-view"] });
    media.addEventListener("change", sync);
    return () => { changes.disconnect(); media.removeEventListener("change", sync); };
  }, [outline]);

  useLayoutEffect(() => {
    const sheet = dialog.current;
    if (!open || !sheet) return;
    const root = document.documentElement;
    previousOverflow.current = root.style.overflow;
    root.style.overflow = "hidden";
    closing.current = false;
    navigating.current = false;
    sheet.showModal();
    const body = sheet.querySelector<HTMLElement>(".mobile-directory-list");
    const selected = sheet.querySelector<HTMLElement>('[aria-current="location"],[aria-current="page"],.mobile-directory-chapter[data-current]');
    if (body && selected) {
      const bodyRect = body.getBoundingClientRect();
      const targetRect = selected.getBoundingClientRect();
      body.scrollTop += targetRect.top - bodyRect.top - Math.round(body.clientHeight * .26);
    }
    return () => {
      unlockOverflow();
      sheet.close();
      if (!navigating.current) trigger.current?.focus({ preventScroll: true });
      navigating.current = false;
    };
  }, [open]);

  function close(isNavigation = false) {
    const sheet = dialog.current;
    if (isNavigation) navigating.current = true;
    // Restore document scroll immediately so same-chapter smartScroll and
    // cross-chapter anchor positioning never execute while html is overflow:hidden.
    unlockOverflow();
    if (closing.current || !sheet) return;
    closing.current = true;
    const finish = () => {
      if (sheet.isConnected && sheet.open) sheet.close();
      if (sheet.isConnected) setOpen(false);
    };
    const style = typeof getComputedStyle === "function" ? getComputedStyle(sheet) : null;
    const rawTransform = style?.transform;
    const fromTransform = rawTransform && rawTransform !== "none" && rawTransform !== "matrix(1, 0, 0, 1, 0, 0)"
      ? rawTransform
      : "translate3d(0, 0, 0)";
    const fromOpacity = style?.opacity ? Number(style.opacity) : 1;
    sheet.dataset.closing = "";
    sheet.style.pointerEvents = "none";
    const animation = animateUi(
      sheet,
      [
        { transform: fromTransform, opacity: Number.isFinite(fromOpacity) ? fromOpacity : 1 },
        { transform: "translate3d(0, 100%, 0)", opacity: 0 },
      ],
      { ...sheetExit, fill: "forwards" },
    );
    if (!animation) return finish();
    void animation.finished.then(finish, finish);
  }

  function toggleChapter(slug: string) {
    setMountedChapters((prev) => {
      if (prev.has(slug)) return prev;
      const next = new Set(prev);
      next.add(slug);
      return next;
    });
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  const results = open
    ? directory
        .map((item) => {
          const allSections = sectionsFor(item);
          const matchedSections = term
            ? allSections.filter((section) => normalize(section.text).includes(term))
            : allSections;
          const chapterMatches =
            !term || normalize([item.number, item.zh, item.en].join(" ")).includes(term);
          if (!chapterMatches && !matchedSections.length) return null;
          return {
            item,
            sections: term && matchedSections.length ? matchedSections : allSections,
            autoExpand: Boolean(term && matchedSections.length),
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    : [];

  return <>
    <button type="button" className="mobile-directory-trigger" ref={trigger} aria-haspopup="dialog" aria-expanded={open}
      {...uiLabel("目录", "Contents")} onClick={() => { setSearch(""); setExpanded(new Set([chapter])); setMountedChapters(new Set([chapter])); setOpen(true); }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M4 6h16M4 12h12M4 18h16" />
      </svg>
      <span>{here?.text || (current && title(current)) || <UiText zh="目录" en="Contents" />}</span>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
    </button>
    {open && createPortal(<dialog className="mobile-directory" ref={dialog} aria-labelledby="directory-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}>
      <div className="mobile-directory-inner">
        <header>
          <h2 id="directory-title"><ReaderLink href={bookGroupHref(book.slug, current?.group)} prefetch={false} onNavigate={() => close(true)}><UiText {...bookTitle(book)} /></ReaderLink></h2>
          <button type="button" onClick={() => close()} {...uiLabel("关闭目录", "Close contents")}>×</button>
        </header>
        <div className="mobile-directory-search">
          <input type="search" value={search} onChange={event => {
            setSearch(event.currentTarget.value);
            const list = dialog.current?.querySelector(".mobile-directory-list");
            if (list) list.scrollTop = 0;
          }} {...uiLabel("搜索目录", "Search contents")} {...uiPlaceholder("搜索本书章节和全部小节", "Search chapters and sections")} />
          {search && (
            <button
              type="button"
              className="mobile-directory-search-clear"
              {...uiLabel("清空搜索", "Clear search")}
              onClick={(event) => {
                setSearch("");
                const list = dialog.current?.querySelector(".mobile-directory-list");
                if (list) list.scrollTop = 0;
                event.currentTarget.parentElement?.querySelector("input")?.focus();
              }}
            >
              ×
            </button>
          )}
        </div>
        <nav className="mobile-directory-list" {...uiLabel("目录", "Contents")}>
          {!results.length && <p className="mobile-directory-empty" role="status"><UiText zh="没有匹配的章节或小节" en="No matching chapters or sections" /></p>}
          {results.map(({ item, sections, autoExpand }, i) => {
            const group = book.groups?.find(g => g.id === item.group);
            const selected = item.slug === chapter;
            const hasSections = sections.length > 0;
            const isExpanded = hasSections && (autoExpand || expanded.has(item.slug));
            const shouldRenderSections = hasSections && (isExpanded || mountedChapters.has(item.slug));
            const chapterTitle = title(item);
            const panelId = `mobile-dir-${item.slug}`;
            const label = <><small>{item.number}</small><span>{chapterTitle}</span></>;
            return <div key={item.slug} className="mobile-directory-chapter" data-current={selected ? "" : undefined} data-expanded={isExpanded ? "" : undefined}>
              {group && group.id !== results[i - 1]?.item.group && <h3><UiText zh={group.heading}
                en={group.id === "homework" ? "Homework" : group.id === "course" ? "Course" : group.id === "exam" ? "Exams" : group.heading} /></h3>}
              <div className="mobile-directory-chapter-row">
                {hasSections ? (
                  <button
                    type="button"
                    className="mobile-directory-toggle"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    {...uiLabel(
                      isExpanded ? `收起 ${chapterTitle}` : `展开 ${chapterTitle}`,
                      isExpanded ? `Collapse ${chapterTitle}` : `Expand ${chapterTitle}`,
                    )}
                    onClick={() => toggleChapter(item.slug)}
                  >
                    <ChapterChevron />
                  </button>
                ) : (
                  <span className="mobile-directory-toggle-spacer" aria-hidden="true" />
                )}
                {selected ? (
                  <button
                    type="button"
                    className="mobile-directory-chapter-link"
                    aria-current={here ? undefined : "page"}
                    onClick={() => {
                      close();
                      history.replaceState(history.state, "", location.pathname + location.search);
                      const header = document.querySelector<HTMLElement>(".chapter-header");
                      if (header) smartScrollToElement(header);
                    }}
                  >
                    {label}
                  </button>
                ) : (
                  <ReaderLink
                    href={chapterPath(book.slug, item.slug)}
                    prefetch={false}
                    className="mobile-directory-chapter-link"
                    onNavigate={() => close(true)}
                  >
                    {label}
                  </ReaderLink>
                )}
              </div>
              {shouldRenderSections && (
                <div id={panelId} className="mobile-directory-sections" data-open={isExpanded} inert={!isExpanded}>
                  <div className="mobile-directory-sections-inner">
                    {sections.map((section) => {
                      const content = section.html
                        ? <span className="mobile-section-text" dangerouslySetInnerHTML={{ __html: section.html }} />
                        : <span className="mobile-section-text">{section.text}</span>;
                      if (selected) {
                        return (
                          <a
                            key={section.id}
                            className="mobile-section"
                            data-depth={section.depth}
                            href={"#" + section.id}
                            aria-current={active === section.id ? "location" : undefined}
                            onClick={(event) => {
                              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                              const target = document.getElementById(section.id);
                              if (!target) return;
                              event.preventDefault();
                              close();
                              if (location.hash !== "#" + section.id) history.pushState(history.state, "", "#" + section.id);
                              revealAnchorTarget(target);
                              smartScrollToElement(target, { settle: true });
                            }}
                          >
                            {content}
                            <SectionChevron />
                          </a>
                        );
                      }
                      return (
                        <ReaderLink
                          key={section.id}
                          className="mobile-section"
                          data-depth={section.depth}
                          href={`${chapterPath(book.slug, item.slug)}#${section.id}`}
                          prefetch={false}
                          onNavigate={() => close(true)}
                        >
                          {content}
                          <SectionChevron />
                        </ReaderLink>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>;
          })}
        </nav>
      </div>
    </dialog>, document.body)}
  </>;
}
