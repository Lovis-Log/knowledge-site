"use client";

import { ReaderLink as Link } from "@/components/navigation-feedback";
import { useEffect, useRef, useState } from "react";
import { accountSessionChange, api } from "@/lib/api";
import { isAuthError, SessionRecovery, toError } from "./session-recovery";
import { UiText } from "./ui-text";
import { uiLabel } from "@/lib/ui-language";
import { groupLibrary, LibraryGroup, Volume, type Shelf } from "./personal-library";
import styles from "./personal-library.module.css";
import { DestinationIcon, PageHeading } from "./page-heading";
import { RocketLoader } from "./rocket-loader";

type Target = { book: string; chapter?: string };
type Favorite = Required<Target> & {
  href: string | null;
  title: { zh: string; en: string } | null;
};

export function FavoriteButton({ book, chapter = "" }: Target) {
  return <FavoriteToggle key={book + "/" + chapter} book={book} chapter={chapter} />;
}

function FavoriteToggle({ book, chapter }: Required<Target>) {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [attempt, retry] = useState(0);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ book, chapter });
    api<{ saved: boolean }>("/api/favorites/status?" + query)
      .then((value) => {
        if (!active) return;
        setSaved(value.saved);
        setError(null);
        setAuthExpired(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(toError(caught));
        setAuthExpired(isAuthError(caught));
      });
    return () => { active = false; };
  }, [book, chapter, attempt]);

  function retryStatus() {
    setError(null);
    setAuthExpired(false);
    retry(attempt + 1);
  }

  async function toggle() {
    if (saved === null || writing.current || authExpired) return;
    writing.current = true;
    const next = !saved;
    setBusy(true);
    setError(null);
    setAuthExpired(false);
    setSaved(next);
    try {
      await api("/api/favorites", "POST", { book, chapter, saved: next });
    } catch (caught: unknown) {
      setSaved(!next);
      setError(toError(caught));
      setAuthExpired(isAuthError(caught));
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="favorite-control">
      <Star saved={saved} busy={busy} disabled={authExpired || (saved === null && !error)}
        retry={saved === null && !!error} onClick={saved === null ? retryStatus : toggle} />
      {error && !authExpired && <small role="alert">{error.message}</small>}
      {authExpired && <SessionRecovery error={error?.message} onRetry={retryStatus} />}
    </div>
  );
}

function Star({ saved, busy, disabled, retry, onClick }: {
  saved: boolean | null; busy: boolean; disabled: boolean; retry?: boolean; onClick: () => void;
}) {
  return <button type="button" data-flat-control="" className={styles.star} aria-pressed={saved ?? undefined} aria-busy={busy}
    disabled={busy || disabled} onClick={onClick}
    {...(retry ? uiLabel("重试", "Retry") : saved ? uiLabel("取消收藏", "Remove from favorites") : uiLabel("收藏", "Add to favorites"))}>
    <DestinationIcon kind="favorites" />
  </button>;
}

export function FavoritesView({ shelves }: { shelves: Shelf[] }) {
  const [filter, setFilter] = useState<"all" | "books" | "articles">("all");
  const [items, setItems] = useState<Favorite[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [failed, setFailed] = useState<Favorite | null>(null);
  const [busy, setBusy] = useState("");
  const [attempt, retry] = useState(0);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    const reset = () => {
      active = false;
      setItems(null);
      setFailed(null);
      retry(value => value + 1);
    };
    const storage = (event: StorageEvent) => { if (event.key === accountSessionChange) reset(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) reset(); };
    window.addEventListener("storage", storage);
    window.addEventListener("account:updated", reset);
    window.addEventListener("pageshow", restore);
    api<{ items: Favorite[] }>("/api/favorites")
      .then((value) => {
        if (!active) return;
        setItems(value.items);
        setError(null);
        setAuthExpired(false);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(toError(caught));
        setAuthExpired(isAuthError(caught));
      });
    return () => {
      active = false;
      window.removeEventListener("storage", storage);
      window.removeEventListener("account:updated", reset);
      window.removeEventListener("pageshow", restore);
    };
  }, [attempt]);

  async function remove(item: Favorite) {
    if (writing.current) return;
    writing.current = true;
    setBusy(item.book + "/" + item.chapter);
    setError(null);
    setAuthExpired(false);
    setFailed(null);
    try {
      await api("/api/favorites", "POST", { book: item.book, chapter: item.chapter, saved: false });
      setItems((current) => current?.filter((entry) => entry !== item) ?? null);
    } catch (caught: unknown) {
      setError(toError(caught));
      setAuthExpired(isAuthError(caught));
      setFailed(item);
    } finally {
      writing.current = false;
      setBusy("");
    }
  }

  function retryFailed() {
    if (failed) void remove(failed);
    else {
      setError(null);
      setAuthExpired(false);
      retry(attempt + 1);
    }
  }

  const books = items?.filter(item => !item.chapter).length ?? 0;
  const total = items?.length ?? 0;
  const visible = (items ?? []).filter(item => filter === "all" || Boolean(item.chapter) === (filter === "articles"));
  const groups = groupLibrary(shelves, visible);
  const star = (item: Favorite) => <Star saved busy={busy === item.book + "/" + item.chapter}
    disabled={!!busy || authExpired} onClick={() => void remove(item)} />;
  return (
    <div className={`shell reader-interactions ${styles.page}`}>
      <PageHeading kind="favorites" zh="我的收藏" en="My favorites" />
      {error && authExpired ? <SessionRecovery error={error.message} onRetry={retryFailed} /> :
        error && <p role="alert">{error.message}{failed && <>{" "}
          <button type="button" className="reader-action" onClick={retryFailed}><UiText zh="重试" en="Retry" /></button>
        </>}</p>}
      {!items && (error ? (authExpired ? null :
        <button type="button" className="reader-action" onClick={retryFailed}><UiText zh="重试" en="Retry" /></button>) :
        <RocketLoader />)}
      {items && <>
        <div className={styles.tabs} role="group" {...uiLabel("收藏类型", "Favorite type")}>
          {([["all", "全部", "All", total], ["books", "书籍", "Books", books],
            ["articles", "文章", "Articles", total - books]] as const).map(([key, zh, en, count]) =>
            <button type="button" key={key} data-flat-control="" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              <UiText zh={zh} en={en} /><small>{count}</small>
            </button>)}
        </div>
        <div key={filter} className={styles.results}>
          {!groups.length && <p className={styles.empty}><UiText zh="暂无收藏" en="No favorites yet" /></p>}
          {groups.map(({ slug, label, books }) => <LibraryGroup key={slug} label={label}>
            {[...books].map(([key, { book, items }]) => {
              const savedBook = items.find(item => !item.chapter);
              return <Volume key={key} book={book} slug={key} action={savedBook && star(savedBook)}>
                {items.filter(item => item.chapter).map(item =>
                  <div className={styles.row} key={item.chapter}>
                    {item.href && item.title
                      ? <Link prefetch={false} href={item.href}><UiText {...item.title} /></Link>
                      : <span><UiText zh="内容已下架" en="Content unavailable" /> · {item.chapter}</span>}
                    {star(item)}
                  </div>)}
              </Volume>;
            })}
          </LibraryGroup>)}
        </div>
      </>}
    </div>
  );
}
