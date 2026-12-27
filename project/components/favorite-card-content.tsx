"use client";

import { useEffect, useState } from "react";
import type { FavoriteCardContent } from "@/lib/favorite-card-content";
import type { FavoriteCardItem } from "@/lib/favorite-cards";
import { isAuthError, isNotFoundError, SessionRecovery, toError } from "./session-recovery";
import { InlineMarkdown, Markdown } from "./markdown";
import { UiText } from "./ui-text";
import styles from "./personal-library.module.css";
import local from "./favorites.module.css";

type LoadContents = (
  account: string,
  book: string,
  chapter: string,
) => Promise<Map<string, FavoriteCardContent>>;

type Status = "idle" | "loading" | "loaded" | "unavailable" | "error" | "auth";

export function SavedKnowledgeCard({
  account,
  card,
  expanded,
  loadContents,
}: {
  account: string | null;
  card: FavoriteCardItem;
  expanded: boolean;
  loadContents: LoadContents;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [content, setContent] = useState<FavoriteCardContent | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const showExcerpt = Boolean(card.excerpt && card.excerpt !== card.cardTitle);

  useEffect(() => {
    if (!expanded) return;
    if (!account) {
      setError(new Error("无法确认当前账号，请刷新页面重试 / Unable to verify current account; please refresh and retry"));
      setStatus("error");
      return;
    }
    if (!card.available) {
      setStatus("unavailable");
      setError(null);
      return;
    }
    if (status !== "idle") return;

    let active = true;
    setStatus("loading");
    setError(null);
    void loadContents(account, card.book, card.chapter)
      .then((contents) => {
        if (!active) return;
        const found = contents.get(card.cardKey);
        if (!found) {
          setContent(null);
          setStatus("unavailable");
          return;
        }
        setContent(found);
        setStatus("loaded");
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setContent(null);
        if (isAuthError(caught)) {
          setStatus("auth");
          setError(toError(caught));
        } else if (isNotFoundError(caught)) {
          setStatus("unavailable");
          setError(null);
        } else {
          setStatus("error");
          setError(toError(caught));
        }
      });
    return () => {
      active = false;
    };
  }, [
    expanded,
    account,
    card.available,
    card.book,
    card.chapter,
    card.cardKey,
    attempt,
    loadContents,
  ]);

  if (status === "loaded" && content) {
    return (
      <div className={local.cardContent} data-study-blocks={content.profile}>
        <div className="prose">
          <Markdown
            markdown={content.markdown}
            lang={content.lang}
            studyProfile={content.profile}
            inlineTranslations={content.inlineTranslations}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.cardTitle}>
        <InlineMarkdown>{card.cardTitle}</InlineMarkdown>
      </div>
      {showExcerpt && (
        <p className={styles.cardExcerpt}>
          <InlineMarkdown>{card.excerpt}</InlineMarkdown>
        </p>
      )}
      {status === "loading" && (
        <p className={local.cardState} role="status" aria-live="polite">
          <UiText zh="正在载入原卡片…" en="Loading saved card…" />
        </p>
      )}
      {status === "unavailable" && (
        <p className={local.cardNotice}>
          <UiText
            zh="原卡片已调整或下架，已保留收藏时的摘要。"
            en="This card was revised or removed; the saved excerpt is kept."
          />
        </p>
      )}
      {status === "error" && (
        <div className={local.cardNotice} role="alert">
          <span>
            {error?.message || (
              <UiText zh="原卡片加载失败，已保留收藏时的摘要。" en="Failed to load this card; the saved excerpt is kept." />
            )}
          </span>
          <button
            type="button"
            data-flat-control=""
            className={local.cardRetry}
            onClick={() => {
              setStatus("idle");
              setAttempt((value) => value + 1);
            }}
          >
            <UiText zh="重试" en="Retry" />
          </button>
        </div>
      )}
      {status === "auth" && (
        <SessionRecovery
          error={error?.message}
          onRetry={() => {
            setStatus("idle");
            setAttempt((value) => value + 1);
          }}
        />
      )}
    </>
  );
}
