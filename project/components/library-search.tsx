"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useContent } from '@/content/client';
import { createSearchIndex } from '@/lib/search';
import { uiLabel, uiPlaceholder } from '@/lib/ui-language';
import { bookTitle } from '@/lib/book-titles';
import { UiText } from './ui-text';
import { startNavigation } from './navigation-feedback';
import './library-search.css';

export function LibrarySearch() {
  const { books } = useContent();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useMemo(() => createSearchIndex(books.flatMap(book => {
    const bookTitles = bookTitle(book);
    return book.chapters.map(({ slug, versions, tags }) => ({
      book: book.slug, bookTitle: Object.values(bookTitles).join(' '), bookTitles,
      category: book.category, chapter: slug,
      titles: [versions.zh?.title ?? versions.en?.title ?? '', versions.en?.title ?? versions.zh?.title ?? ''],
      summaries: Object.values(versions).map(version => version?.summary ?? ''), tags: tags ?? [],
    }));
  })), [books]);
  const results = useMemo(() => query.trim() ? search(query) : [], [search, query]);
  const expanded = open && Boolean(query.trim());
  useEffect(() => {
    if (expanded && active >= 0) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, expanded]);
  function go(index: number) {
    const entry = results[index];
    if (!entry) { setOpen(true); input.current?.focus(); return; }
    setOpen(false);
    const href = `/books/${entry.book}/${entry.chapter}/`;
    startNavigation(href, { resetScroll: true });
    router.push(href, { scroll: false });
  }
  return <div className="library-search" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }}>
    <form role="search" onSubmit={event => { event.preventDefault(); go(active < 0 ? 0 : active); }}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>
      <input ref={input} type="search" role="combobox" autoComplete="off" value={query}
        {...uiLabel('搜索笔记', 'Search notes')} {...uiPlaceholder('搜索书籍、章节或标签…', 'Search books, chapters or tags…')}
        aria-autocomplete="list" aria-expanded={expanded} aria-controls="library-search-options"
        aria-activedescendant={expanded && active >= 0 ? `library-result-${active}` : undefined}
        onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape') { setOpen(false); setActive(-1); }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault(); setOpen(true);
            setActive(index => results.length ? (index < 0 ? (event.key === 'ArrowDown' ? 0 : results.length - 1) : (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length) : -1);
          }
        }} />
      {query && <button type="button" className="library-search__clear" {...uiLabel('清空搜索', 'Clear search')}
        onClick={() => { setQuery(''); setActive(-1); setOpen(false); input.current?.focus(); }}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>}
      <button type="submit"><UiText zh="搜索" en="Search" /></button>
    </form>
    <div hidden={!expanded} className="library-search__suggestions">
      <ul ref={list} id="library-search-options" role="listbox" {...uiLabel('搜索候选', 'Search suggestions')}>
        {results.map((entry, index) => <li key={entry.book + '/' + entry.chapter} id={`library-result-${index}`} role="option"
          aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => go(index)}
          onMouseEnter={() => setActive(index)}>
          <strong><UiText zh={entry.titles[0]} en={entry.titles[1]} /></strong>
          <small><UiText {...entry.bookTitles} /></small>
        </li>)}
      </ul>
      {!results.length && <p role="status"><UiText zh="没有匹配结果，试试其他关键词。" en="No matches. Try another keyword." /></p>}
    </div>
  </div>;
}
