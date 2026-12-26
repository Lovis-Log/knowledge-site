"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Book } from "@/content/types";
import type { buildChapterOutline } from "@/lib/toc";
import { bookTitle } from "@/lib/book-titles";
import { openAncestorFolds } from "@/lib/campus-folds";
import { bookGroupHref } from "@/lib/crumbs";
import { chapterPath } from "@/lib/language";
import { smartScrollToElement } from "@/lib/reading-scroll";
import { uiLabel, uiPlaceholder } from "@/lib/ui-language";
import { ReaderLink } from "./navigation-feedback";
import { UiText } from "./ui-text";

export interface DirectoryItem {
  slug: string;
  number: string;
  group?: string;
  zh?: string;
  en?: string;
}

type Props = {
  book: Book;
  chapter: string;
  directory: DirectoryItem[];
  outline: ReturnType<typeof buildChapterOutline>;
};

const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

export function MobileContents({ book, chapter, directory, outline }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [lang, setLang] = useState("zh");
  const [translation, setTranslation] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const current = directory.find(item => item.slug === chapter);
  const sections = translation ? outline.translationToc :
    (outline.tocs.find(toc => toc.lang === lang) ?? outline.tocs[0])?.items ?? [];
  const title = (item: DirectoryItem) => (lang === "en" ? item.en : item.zh) ?? item.zh ?? item.en ?? "";
  const here = sections.find(section => section.id === active);
  const term = normalize(search);

  useEffect(() => {
    // Reuse the rail's current heading. Do not scan the article again on scroll.
    const rail = document.querySelector(".toc-rail__contents");
    const media = matchMedia("(max-width: 767px)");
    const sync = () => {
      if (!media.matches) { setOpen(false); return; }
      const { lang = "zh", readingView } = document.documentElement.dataset;
      const translated = outline.hasTranslation && readingView === "translation";
      const scope = translated ? '[data-reading-block="translation"]' :
        '[data-reading-block="notes"]' + (outline.bilingual ? ' [data-lang-block="' + lang + '"]' : "");
      setLang(lang);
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
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    closing.current = false;
    sheet.showModal();
    const body = sheet.querySelector<HTMLElement>(".mobile-directory-list");
    const selected = sheet.querySelector<HTMLElement>('[aria-current="location"],[aria-current="page"]');
    if (body && selected) body.scrollTop = selected.offsetTop - Math.round(body.clientHeight * .28);
    return () => {
      root.style.overflow = previous;
      sheet.close();
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  function close() {
    const sheet = dialog.current;
    if (closing.current || !sheet) return;
    closing.current = true;
    const finish = () => { if (sheet.isConnected) setOpen(false); };
    if (!sheet.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    sheet.dataset.closing = "";
    sheet.style.pointerEvents = "none";
    const exit = sheet.animate([{ transform: "translateY(100%)", opacity: 0 }],
      { duration: 180, easing: "ease-in", fill: "forwards" });
    void exit.finished.then(finish, finish);
  }

  const hits = !open || !term ? sections : sections.filter(section => normalize(section.text).includes(term));
  const results = open ? directory.filter(item =>
    !term || (item.slug === chapter && hits.length) ||
    normalize([item.number, item.zh, item.en].join(" ")).includes(term)) : [];

  return <>
    <button type="button" className="mobile-directory-trigger" ref={trigger} aria-haspopup="dialog" aria-expanded={open}
      {...uiLabel("目录", "Contents")} onClick={() => { setSearch(""); setOpen(true); }}>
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
          <h2 id="directory-title"><ReaderLink href={bookGroupHref(book.slug, current?.group)} prefetch={false} onNavigate={close}><UiText {...bookTitle(book)} /></ReaderLink></h2>
          <button type="button" onClick={close} {...uiLabel("关闭目录", "Close contents")}>×</button>
        </header>
        <input type="search" value={search} onChange={event => {
          setSearch(event.currentTarget.value);
          const list = dialog.current?.querySelector(".mobile-directory-list");
          if (list) list.scrollTop = 0;
        }} {...uiLabel("搜索目录", "Search contents")} {...uiPlaceholder("搜索本书章节和本文小节", "Search chapters and sections")} />
        <nav className="mobile-directory-list" {...uiLabel("目录", "Contents")}>
          {!results.length && <p role="status"><UiText zh="没有匹配的章节或小节" en="No matching chapters or sections" /></p>}
          {results.map((item, i) => {
            const group = book.groups?.find(g => g.id === item.group);
            const selected = item.slug === chapter;
            const label = <><small>{item.number}</small><span>{title(item)}</span></>;
            return <div key={item.slug}>
              {group && group.id !== results[i-1]?.group && <h3><UiText zh={group.heading}
                en={group.id === "homework" ? "Homework" : group.id === "course" ? "Course" : group.heading} /></h3>}
              {selected ? <button type="button" aria-current={here ? undefined : "page"} onClick={() => {
                close();
                history.replaceState(history.state, "", location.pathname + location.search);
                smartScrollToElement(document.querySelector<HTMLElement>(".chapter-header")!);
              }}>{label}</button> :
                <ReaderLink href={chapterPath(book.slug, item.slug)} prefetch={false} onNavigate={close}>{label}</ReaderLink>}
              {selected && hits.map(section => <a key={section.id} className="mobile-section" data-depth={section.depth}
                href={"#" + section.id} aria-current={active === section.id ? "location" : undefined}
                onClick={event => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  const target = document.getElementById(section.id);
                  if (!target) return;
                  event.preventDefault();
                  close();
                  if (location.hash !== "#" + section.id) history.pushState(history.state, "", "#" + section.id);
                  openAncestorFolds(target);
                  smartScrollToElement(target);
                }} dangerouslySetInnerHTML={{ __html: section.html }} />)}
            </div>;
          })}
        </nav>
      </div>
    </dialog>, document.body)}
  </>;
}
