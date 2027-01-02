"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { accountSessionChange, api } from "@/lib/api";
import { annotationEndpoint, type ReadingAnnotation } from "@/lib/reading-annotation-types";
import { matchesSearchQuery, normalizeSearchQuery, stripInlineMarkdownForSearch } from "@/lib/search-highlight";
import { uiLabel, uiPlaceholder } from "@/lib/ui-language";
import { bookTitle } from "@/lib/book-titles";
import { ReaderLink } from "./navigation-feedback";
import { HighlightText } from "./search-highlight-text";
import { UiPair, UiText } from "./ui-text";
import { PageHeading } from "./page-heading";
import { Fold, groupLibrary, LibraryGroup, VolumeFold, type Shelf } from "./personal-library";
import { isAuthError, SessionRecovery, toError } from "./session-recovery";
import { RocketLoader } from "./rocket-loader";
import { LazyAnnotationMarkdown } from "./lazy-markdown";
import { AnnotationTitle } from "./annotation-title";
import { useChapterAnnotations } from "./use-chapter-annotations";
import panelStyles from "./reading-annotation-panel.module.css";
import styles from "./personal-library.module.css";

const NoteBody = memo(LazyAnnotationMarkdown);
type PanelComponent = typeof import("./reading-annotation-panel").ReadingAnnotationPanel;
let cachedPanel: PanelComponent | null = null;
let panelPromise: Promise<PanelComponent> | null = null;
function loadPanel(): Promise<PanelComponent> {
  if (cachedPanel) return Promise.resolve(cachedPanel);
  if (!panelPromise) {
    panelPromise = import("./reading-annotation-panel").then((mod) => {
      cachedPanel = mod.ReadingAnnotationPanel;
      return mod.ReadingAnnotationPanel;
    });
  }
  return panelPromise;
}

type Item = Pick<ReadingAnnotation, "id" | "excerpt" | "markdown" | "revision" | "updatedAt"> & {
  book: string; chapter: string; title: string | null; start: number;
  article: { zh: string; en: string } | null; href: string | null;
};
type Page = { account: string; items: Item[]; next: number | null };
const keyOf = (item: Item) => [item.book, item.chapter, item.id].join("/");

// Reuse the reader's editor, offline queue, revision checks and autosave preference.
// Only subscribe to the selected chapter, never every chapter in the library.
function EditNote({ account, item, finish }: {
  account: string; item: Item; finish: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const state = useChapterAnnotations(root, account, item.book, item.chapter, 0);
  const [Panel, setPanel] = useState<PanelComponent | null>(() => cachedPanel);
  const started = useRef(false);
  const entry = state.entries.get(item.id);
  useEffect(() => {
    if (Panel) return;
    let active = true;
    void loadPanel().then((loaded) => {
      if (active) setPanel(() => loaded);
    });
    return () => { active = false; };
  }, [Panel]);
  useEffect(() => {
    if (!state.loaded || entry?.status === "pending" || state.authExpired) return;
    if (!started.current && entry) {
      started.current = true;
      state.edit(item.id);
    } else if (started.current && state.panel?.mode !== "edit" && !entry?.status) finish();
  }, [state, entry, finish, item.id]);

  if (state.panel?.mode === "edit" && Panel) return <Panel {...state.panel} />;
  const pending = entry?.status === "pending";
  return <div className={styles.notice} role="status">
    {pending ? <UiText zh="批注待同步，联网后会自动重试。" en="Pending sync. Will retry when online." /> :
      state.failed || state.authExpired || entry?.status || (state.loaded && !entry)
        ? <UiText zh="批注已变更或暂时无法同步，请刷新列表。" en="The annotation changed or could not sync. Refresh the list." />
        : <UiText zh="正在打开批注…" en="Opening annotation…" />}
    <button type="button" onClick={finish}><UiText zh="返回列表" en="Back to list" /></button>
  </div>;
}

const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function AnnotationsView({ shelves }: { shelves: Shelf[] }) {
  const [data, setData] = useState<Page>();
  const [error, setError] = useState<Error>();
  const [version, refresh] = useState(0);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [recent, setRecent] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [editing, setEditing] = useState<Item>();
  const [confirming, confirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [collapseSignal, setCollapseSignal] = useState(0);
  const [expandSignal, setExpandSignal] = useState(0);
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set());
  const opener = useRef<HTMLButtonElement>(null);
  const reportOpen = useCallback((key: string, open: boolean) => {
    setOpenKeys((prev) => {
      if (open ? prev.has(key) : !prev.has(key)) return prev;
      const next = new Set(prev);
      if (open) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);
  const reload = () => refresh(value => value + 1);
  useEffect(() => {
    let active = true;
    function reset() {
      active = false;
      setData(undefined);
      setEditing(undefined);
      confirm("");
      setQuery("");
      reload();
    }
    const storage = (event: StorageEvent) => { if (event.key === accountSessionChange) reset(); };
    const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(accountSessionChange) : undefined;
    channel?.addEventListener("message", reset);
    window.addEventListener("storage", storage);
    window.addEventListener("account:updated", reset);
    const restore = (event: PageTransitionEvent) => { if (event.persisted) reset(); };
    window.addEventListener("pageshow", restore);
    async function load() {
      setError(undefined);
      const items = new Map<string, Item>();
      let account = "";
      let next: number | null = null;
      do {
        const page: Page = await api<Page>(annotationEndpoint + "/all" + (next ? "?before=" + next : ""));
        if (!active) return;
        if (account && account !== page.account) return reset();
        account = page.account;
        next = page.next;
        for (const item of page.items) {
          const prior = items.get(keyOf(item));
          if (!prior || item.updatedAt > prior.updatedAt) items.set(keyOf(item), item);
        }
      } while (next);
      setData({ account, items: [...items.values()], next });
      setNow(Date.now());
    }
    void load().catch(caught => {
      if (active) {
        if (isAuthError(caught)) setData(undefined);
        setError(toError(caught));
      }
    });
    return () => {
      active = false;
      channel?.close();
      window.removeEventListener("storage", storage);
      window.removeEventListener("account:updated", reset);
      window.removeEventListener("pageshow", restore);
    };
  }, [version]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(Date.now());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const matchedAll = useMemo(() => {
    const names = new Map(shelves.flatMap(s => s.books.map(b => [b.slug, Object.values(bookTitle(b)).join(" ")] as const)));
    const needle = normalizeSearchQuery(deferredQuery);
    return (data?.items ?? []).filter(item => !needle || [
      names.get(item.book), item.article?.zh, item.article?.en, item.excerpt, item.title,
      item.markdown, stripInlineMarkdownForSearch(item.markdown),
    ].some(part => part ? matchesSearchQuery(part, needle) : false)).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [data, deferredQuery, shelves]);

  const cutoff = now - RECENT_WINDOW_MS;
  const allRecent = useMemo(
    () => (data?.items ?? []).filter((item) => item.updatedAt >= cutoff),
    [cutoff, data],
  );
  const matchedRecent = useMemo(
    () => matchedAll.filter((item) => item.updatedAt >= cutoff),
    [cutoff, matchedAll],
  );
  const hasAnyRecent = allRecent.length > 0;

  // Drop expired entries automatically if the Recent tab remains open across a 7-day boundary,
  // tracked against all recent entries independently of the active search filter.
  useEffect(() => {
    if (!recent || !allRecent.length) return;
    let oldest = Infinity;
    for (const item of allRecent) {
      if (item.updatedAt < oldest) oldest = item.updatedAt;
    }
    if (!Number.isFinite(oldest)) return;
    const wait = oldest + RECENT_WINDOW_MS - Date.now() + 50;
    if (wait <= 0) {
      setNow(Date.now());
      return;
    }
    if (wait > 2_147_483_647) return;
    const timer = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(timer);
  }, [allRecent, recent]);

  const visible = recent ? matchedRecent : matchedAll;

  async function remove(item: Item) {
    if (!data || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(annotationEndpoint, "POST", { action: "delete", account: data.account, book: item.book,
        chapter: item.chapter, revision: item.revision, id: item.id, operationId: crypto.randomUUID() });
      setData(current => current && current.account === data.account
        ? { ...current, items: current.items.filter(note => keyOf(note) !== keyOf(item)) } : current);
      confirm("");
    } catch (e) {
      setError(toError(e));
      confirm("");
    } finally { setBusy(false); }
  }

  function articles(items: Item[]) {
    const groups = new Map<string, Item[]>();
    for (const item of items) {
      if (!groups.has(item.chapter)) groups.set(item.chapter, []);
      groups.get(item.chapter)!.push(item);
    }
    return [...groups];
  }

  const activeHighlight = deferredQuery.trim();
  const titlePairs = useMemo(
    () => new Map(shelves.flatMap(s => s.books.map(b => [b.slug, bookTitle(b)] as const))),
    [shelves],
  );

  function renderHighlightedPair(pair: { zh: string; en?: string }) {
    if (!activeHighlight) return <UiText {...pair} />;
    return <UiPair
      zh={<HighlightText text={pair.zh} query={activeHighlight} />}
      en={<HighlightText text={pair.en ?? pair.zh} query={activeHighlight} />}
    />;
  }

  function note(item: Item) {
    const key = keyOf(item);
    const date = new Date(item.updatedAt);
    const bookPair = titlePairs.get(item.book);
    return <article key={key} className={styles.note}>
      {recent && <p className={styles.path}>
        {bookPair ? renderHighlightedPair(bookPair) : <HighlightText text={item.book} query={activeHighlight} />}
        {" · "}
        {item.article ? renderHighlightedPair(item.article) : <HighlightText text={item.chapter} query={activeHighlight} />}
      </p>}
      {item.title && <h5><AnnotationTitle item={{ excerpt: item.excerpt, title: item.title }} highlightQuery={activeHighlight} /></h5>}
      <blockquote><AnnotationTitle item={{ excerpt: item.excerpt }} highlightQuery={activeHighlight} /></blockquote>
      <div className={panelStyles.markdownBody}><NoteBody markdown={item.markdown} highlightQuery={activeHighlight} /></div>
      <div className={styles.actions}>
        <time dateTime={date.toISOString()}><UiText zh={date.toLocaleDateString("zh-CN")} en={date.toLocaleDateString("en-GB")} /></time>
        {confirming === key ? <>
          <span><UiText zh="删除后无法恢复。" en="This cannot be undone." /></span>
          <button type="button" autoFocus disabled={busy} onClick={() => confirm("")}><UiText zh="取消" en="Cancel" /></button>
          <button type="button" className={styles.danger} disabled={busy} onClick={() => void remove(item)}>
            <UiText zh="确认删除" en="Confirm deletion" />
          </button>
        </> : <>
          <button type="button" disabled={busy || !!editing} onClick={() => confirm(key)}><UiText zh="删除" en="Delete" /></button>
          {item.href && <>
            <button type="button" disabled={busy || !!editing} onClick={event => {
              opener.current = event.currentTarget;
              setEditing(item);
            }}><UiText zh="编辑" en="Edit" /></button>
            <ReaderLink href={item.href + "#annotation-" + item.id} prefetch={false}><UiText zh="前往原处" en="Go to source" /> ↗</ReaderLink>
          </>}
        </>}
      </div>
    </article>;
  }

  const searching = activeHighlight.length > 0;
  const groups = recent ? [] : groupLibrary(shelves, visible);
  const hasGroups = groups.length > 0;
  const hasOpen = openKeys.size > 0;
  return <div className={`shell reader-interactions ${styles.page}`}>
    <PageHeading kind="annotations" zh="我的批注" en="My annotations" />
    {error && (isAuthError(error) ? <SessionRecovery error={error.message} onRetry={reload} /> :
      <p role="alert">{error.message} <button type="button" onClick={reload}><UiText zh="刷新" en="Refresh" /></button></p>)}
    {!data && !error && <RocketLoader />}
    {data && <>
      <div className={styles.tabs}>
        <button type="button" data-flat-control="" aria-pressed={!recent} onClick={() => setRecent(false)}><UiText zh="按分类" en="By category" /></button>
        <button type="button" data-flat-control="" aria-pressed={recent} onClick={() => { setNow(Date.now()); setRecent(true); }}><UiText zh="最近修改" en="Recently edited" /></button>
        <div className={styles.tabTools}>
          {!recent && (
            <button
              type="button"
              className={styles.collapseAll}
              data-flat-control=""
              aria-disabled={!hasGroups}
              {...uiLabel(hasOpen ? "全部收起" : "全部展开", hasOpen ? "Collapse all" : "Expand all")}
              onClick={() => {
                if (!hasGroups) return;
                if (hasOpen) setCollapseSignal(value => value + 1);
                else setExpandSignal(value => value + 1);
              }}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={hasOpen ? "m7 5 5 5 5-5M7 19l5-5 5 5" : "m7 9 5-5 5 5M7 15l5 5 5-5"} />
              </svg>
            </button>
          )}
          <div className={styles.searchWrap}>
            <svg className={styles.searchIcon} aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input type="search" value={query} onChange={event => setQuery(event.target.value)}
              {...uiLabel("搜索批注", "Search annotations")} {...uiPlaceholder("搜索书名、文章、原文或批注", "Search books, articles, quotes or notes")} />
            {query && (
              <button
                type="button"
                className={styles.searchClear}
                data-flat-control=""
                {...uiLabel("清空搜索", "Clear search")}
                onClick={(event) => {
                  setQuery("");
                  const wrap = event.currentTarget.parentElement;
                  wrap?.querySelector("input")?.focus();
                }}
              >
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
      {editing && <EditNote account={data.account} item={editing} finish={() => {
        setEditing(undefined);
        reload();
        requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
      }} />}
      <div key={String(recent)} className={styles.results}>
        {!visible.length && <p className={styles.empty}>
          {!data.items.length ? (
            <UiText zh="还没有批注。选中正文即可添加。" en="Select text in an article to add your first annotation." />
          ) : recent && searching && matchedAll.length > 0 ? (
            <>
              <UiText zh="最近一周没有匹配。" en="No matches in the last 7 days." />{" "}
              <button type="button" data-flat-control="" onClick={() => setRecent(false)}>
                <UiText zh="在全部批注中查看" en="View in all annotations" />
              </button>
            </>
          ) : recent && !searching && !hasAnyRecent ? (
            <>
              <UiText zh="最近一周暂无修改的批注。" en="No annotations edited in the last 7 days." />{" "}
              <button type="button" data-flat-control="" onClick={() => setRecent(false)}>
                <UiText zh="按分类查看全部" en="View all by category" />
              </button>
            </>
          ) : (
            <UiText zh="没有匹配的批注" en="No matching annotations" />
          )}
        </p>}
        {recent ? visible.map(note) : groups.map(({ slug, label, books }, groupIndex) => {
          const groupCount = [...books.values()].reduce((sum, entry) => sum + entry.items.length, 0);
          return <LibraryGroup key={slug} label={label} count={groupCount} defaultOpen={true} forceOpen={searching} expandSignal={expandSignal}>
            {[...books].map(([key, { book, items }], bookIndex) => {
              const chapterGroups = articles(items);
              const chapterCount = chapterGroups.length;
              return <VolumeFold
                key={key}
                book={book}
                slug={key}
                highlightQuery={activeHighlight}
                eager={groupIndex === 0 && bookIndex < 4}
                defaultOpen={false}
                forceOpen={searching}
                collapseSignal={collapseSignal}
                expandSignal={expandSignal}
                onOpenChange={open => reportOpen(`book:${key}`, open)}
                meta={
                  <UiText
                    zh={`${chapterCount} 篇文章 · ${items.length} 条批注`}
                    en={`${chapterCount} ${chapterCount === 1 ? "article" : "articles"} · ${items.length} ${items.length === 1 ? "note" : "notes"}`}
                  />
                }
              >
                {chapterGroups.map(([chapter, notes]) =>
                  <Fold key={chapter} level={4}
                    defaultOpen={false}
                    forceOpen={searching}
                    collapseSignal={collapseSignal}
                    expandSignal={expandSignal}
                    onOpenChange={open => reportOpen(`chapter:${key}/${chapter}`, open)}
                    heading={<>
                      {notes[0].article
                        ? renderHighlightedPair(notes[0].article)
                        : <HighlightText text={chapter} query={activeHighlight} />}
                      <small>{notes.length}</small>
                    </>}>
                    {[...notes].sort((a, b) => a.start - b.start).map(note)}
                  </Fold>)}
              </VolumeFold>;
            })}
          </LibraryGroup>;
        })}
      </div>
    </>}
  </div>;
}
