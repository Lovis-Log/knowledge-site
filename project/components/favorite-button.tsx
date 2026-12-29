"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { consumeChapterBootstrapSlice } from "@/lib/chapter-bootstrap";
import { uiLabel } from "@/lib/ui-language";
import { DestinationIcon } from "./page-heading";
import styles from "./personal-library.module.css";
import { isAuthError, SessionRecovery, toError } from "./session-recovery";

type Target = { book: string; chapter?: string };

export function Star({
  saved,
  busy,
  disabled,
  retry,
  labelZh,
  labelEn,
  onClick,
}: {
  saved: boolean | null;
  busy: boolean;
  disabled: boolean;
  retry?: boolean;
  labelZh?: string;
  labelEn?: string;
  onClick: () => void;
}) {
  const accessible = retry
    ? uiLabel("重试", "Retry")
    : saved
      ? uiLabel(labelZh ?? "取消收藏", labelEn ?? "Remove from favorites")
      : uiLabel("收藏", "Add to favorites");
  return (
    <button
      type="button"
      data-flat-control=""
      className={styles.star}
      aria-pressed={saved ?? undefined}
      aria-busy={busy}
      disabled={busy || disabled}
      onClick={onClick}
      {...accessible}
    >
      <DestinationIcon kind="favorites" />
    </button>
  );
}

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
    const bootstrap =
      attempt === 0 && chapter ? consumeChapterBootstrapSlice(book, chapter, "favoriteSaved") : null;
    const query = new URLSearchParams({ book, chapter });
    const request = bootstrap
      ? bootstrap
          .then((payload) => ({ saved: payload.favoriteSaved }))
          .catch(() => api<{ saved: boolean }>("/api/favorites/status?" + query))
      : api<{ saved: boolean }>("/api/favorites/status?" + query);
    request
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
    return () => {
      active = false;
    };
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
      <Star
        saved={saved}
        busy={busy}
        disabled={authExpired || (saved === null && !error)}
        retry={saved === null && !!error}
        onClick={saved === null ? retryStatus : toggle}
      />
      {error && !authExpired && <small role="alert">{error.message}</small>}
      {authExpired && <SessionRecovery error={error?.message} onRetry={retryStatus} />}
    </div>
  );
}
