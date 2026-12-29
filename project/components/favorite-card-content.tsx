"use client";

import { useEffect, useRef, useState } from "react";
import type { FavoriteCardContent } from "@/lib/favorite-card-content";
import type { FavoriteCardItem } from "@/lib/favorite-cards";
import { isAuthError, isNotFoundError, SessionRecovery, toError } from "./session-recovery";
import { LazyInlineMarkdown, LazyMarkdown, warmMarkdownModule } from "./lazy-markdown";
import { UiText } from "./ui-text";
import styles from "./personal-library.module.css";
import local from "./favorites.module.css";

type LoadContents = (
  account: string,
  book: string,
  chapter: string,
) => Promise<Map<string, FavoriteCardContent>>;

type Status = "idle" | "loading" | "loaded" | "unavailable" | "error" | "auth";
type CardTone = "navy" | "brick" | "paper";

function cardToneOf(kind: string): CardTone {
  if (kind === "pitfall") return "brick";
  if (kind === "expression" || kind === "term") return "paper";
  return "navy";
}

export function SavedKnowledgeCard({
  account,
  card,
  expanded,
  cachedContent,
  loadContents,
}: {
  account: string | null;
  card: FavoriteCardItem;
  expanded: boolean;
  cachedContent?: FavoriteCardContent;
  loadContents: LoadContents;
}) {
  const [status, setStatus] = useState<Status>(() => (cachedContent ? "loaded" : "idle"));
  const [content, setContent] = useState<FavoriteCardContent | null>(() => cachedContent ?? null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const requestIdRef = useRef(0);
  const showExcerpt = Boolean(card.excerpt && card.excerpt !== card.cardTitle);
  const tone = cardToneOf(card.cardKind);

  useEffect(() => {
    if (cachedContent && status !== "loaded") {
      setContent(cachedContent);
      setStatus("loaded");
      setError(null);
    }
  }, [cachedContent, status]);

  useEffect(() => {
    if (!expanded) return;
    if (cachedContent) {
      setContent(cachedContent);
      setStatus("loaded");
      setError(null);
      return;
    }
    if (status === "loaded") return;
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

    let active = true;
    const currentId = ++requestIdRef.current;
    setStatus("loading");
    setError(null);
    void Promise.all([loadContents(account, card.book, card.chapter), warmMarkdownModule()])
      .then(([contents]) => {
        if (!active || requestIdRef.current !== currentId) return;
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
        if (!active || requestIdRef.current !== currentId) return;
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
      requestIdRef.current += 1;
    };
  }, [
    expanded,
    account,
    card.available,
    card.book,
    card.chapter,
    card.cardKey,
    cachedContent,
    attempt,
    loadContents,
  ]);

  if (status === "loaded" && content) {
    return (
      <div className={local.cardContent} data-study-blocks={content.profile}>
        <div className="prose">
          <LazyMarkdown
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
    <div className={local.cardShell} data-tone={tone}>
      <div className={`${styles.cardTitle} ${local.cardShellTitle}`}>
        <LazyInlineMarkdown>{card.cardTitle}</LazyInlineMarkdown>
      </div>
      {showExcerpt && (
        <p className={`${styles.cardExcerpt} ${local.cardShellExcerpt}`}>
          <LazyInlineMarkdown>{card.excerpt}</LazyInlineMarkdown>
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
    </div>
  );
}
