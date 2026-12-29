"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Lang } from "@/content/types";
import { api } from "@/lib/api";
import { LazyInlineMarkdown, LazyMarkdown, warmMarkdownModule } from "./lazy-markdown";
import { isAuthError, isNotFoundError, SessionRecovery, toError } from "./session-recovery";
import { UiText } from "./ui-text";
import styles from "./question-review.module.css";

export interface QuestionResponse {
  prompt: string;
  answer: string;
  lang: Lang;
}

type ReviewStatus = "idle" | "loading" | "loaded" | "unavailable" | "error";

export interface QuestionReviewProps {
  account: string | null;
  book: string;
  chapter: string;
  cardKey: string;
  available: boolean;
  excerpt: string;
  action?: ReactNode;
  cachedQuestion?: QuestionResponse;
  loadQuestionData?: (
    account: string,
    book: string,
    chapter: string,
    cardKey: string,
  ) => Promise<QuestionResponse>;
  onWarmQuestion?: () => void;
}

export function normalizeQuestionResponse(value: unknown): QuestionResponse {
  if (!value || typeof value !== "object") {
    throw new Error("题目内容格式无效 / Invalid question response");
  }
  const raw = value as Record<string, unknown>;
  if (typeof raw.prompt !== "string" || !raw.prompt.trim()) {
    throw new Error("题目内容为空 / Question content is empty");
  }
  return {
    prompt: raw.prompt,
    answer: typeof raw.answer === "string" ? raw.answer : "",
    lang: raw.lang === "en" ? "en" : "zh",
  };
}

export function QuestionReview({
  account,
  book,
  chapter,
  cardKey,
  available,
  excerpt,
  action,
  cachedQuestion,
  loadQuestionData,
  onWarmQuestion,
}: QuestionReviewProps) {
  const reactId = useId();
  const safeId = reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const panelId = `question-review-${safeId}`;
  const answerPanelId = `question-answer-${safeId}`;

  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ReviewStatus>(() => (cachedQuestion ? "loaded" : "idle"));
  const [data, setData] = useState<QuestionResponse | null>(() => cachedQuestion ?? null);
  const [answerMounted, setAnswerMounted] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [authExpired, setAuthExpired] = useState(false);

  const scopeKey = `${account ?? ""}\u0000${book}\u0000${chapter}\u0000${cardKey}`;
  const scopeRef = useRef(scopeKey);
  scopeRef.current = scopeKey;
  const prevScopeRef = useRef(scopeKey);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (prevScopeRef.current === scopeKey) return;
    prevScopeRef.current = scopeKey;
    requestIdRef.current += 1;
    setOpen(false);
    setStatus(cachedQuestion ? "loaded" : "idle");
    setData(cachedQuestion ?? null);
    setAnswerMounted(false);
    setAnswerOpen(false);
    setError(null);
    setAuthExpired(false);
  }, [scopeKey, cachedQuestion]);

  useEffect(() => {
    if (cachedQuestion && status !== "loaded") {
      setData(cachedQuestion);
      setStatus("loaded");
      setError(null);
      setAuthExpired(false);
    }
  }, [cachedQuestion, status]);

  const loadQuestion = useCallback(() => {
    if (!account) {
      setStatus("error");
      setError(new Error("无法确认当前账号，请刷新页面重试 / Unable to verify current account; please refresh and retry"));
      setAuthExpired(false);
      return;
    }

    if (cachedQuestion) {
      setData(cachedQuestion);
      setStatus("loaded");
      setError(null);
      setAuthExpired(false);
      return;
    }

    const activeScope = scopeRef.current;
    const currentId = ++requestIdRef.current;
    setStatus("loading");
    setError(null);
    setAuthExpired(false);
    setAnswerOpen(false);

    const request = loadQuestionData
      ? loadQuestionData(account, book, chapter, cardKey)
      : (() => {
          const params = new URLSearchParams({
            book,
            chapter,
            key: cardKey,
            account,
          });
          return api<QuestionResponse>(`/api/question?${params.toString()}`).then(normalizeQuestionResponse);
        })();

    void Promise.all([request, warmMarkdownModule()])
      .then(([normalized]) => {
        if (
          !mountedRef.current ||
          requestIdRef.current !== currentId ||
          scopeRef.current !== activeScope
        ) {
          return;
        }
        setData(normalized);
        setStatus("loaded");
      })
      .catch((caught: unknown) => {
        if (
          !mountedRef.current ||
          requestIdRef.current !== currentId ||
          scopeRef.current !== activeScope
        ) {
          return;
        }
        setData(null);
        if (isNotFoundError(caught)) {
          setStatus("unavailable");
          setError(null);
          setAuthExpired(false);
          return;
        }
        setStatus("error");
        setError(toError(caught));
        setAuthExpired(isAuthError(caught));
      });
  }, [account, book, chapter, cardKey, cachedQuestion, loadQuestionData]);

  function handleToggle() {
    if (open) {
      if (status === "loading") {
        requestIdRef.current += 1;
        setStatus("idle");
      }
      setAnswerOpen(false);
      setOpen(false);
      return;
    }
    setOpen(true);
    if (status !== "loaded") {
      loadQuestion();
    }
  }

  const hasAnswer = Boolean(data?.answer.trim());
  const showExcerpt = Boolean(excerpt) && !(open && status === "loaded" && data);
  const canInspect = available && Boolean(account);

  return (
    <>
      {showExcerpt && (
        <p className={styles.excerpt}>
          <LazyInlineMarkdown>{excerpt}</LazyInlineMarkdown>
        </p>
      )}

      <div
        id={panelId}
        className={styles.panelReveal}
        data-open={open}
        inert={!open}
        aria-hidden={!open}
      >
        <div className={styles.panelRevealInner}>
          <div className={styles.panel}>
            {status === "loading" && (
              <div className={styles.stateRow} role="status" aria-live="polite">
                <span className={styles.spinner} aria-hidden="true" />
                <p className={styles.stateMessage}>
                  <UiText zh="正在加载完整题目…" en="Loading full question…" />
                </p>
              </div>
            )}

            {status === "unavailable" && (
              <div className={styles.stateRow} role="status" aria-live="polite">
                <p className={styles.stateMessage}>
                  <UiText
                    zh="原题目已下架或无法读取，已保留原摘录与跳转链接。"
                    en="This question is unavailable; the saved excerpt and link are kept."
                  />
                </p>
              </div>
            )}

            {status === "error" && (
              authExpired ? (
                <SessionRecovery error={error?.message} onRetry={loadQuestion} />
              ) : (
                <div className={styles.stateRow} role="alert">
                  <p className={`${styles.stateMessage} ${styles.errorText}`}>
                    {error?.message || (
                      <UiText zh="加载题目失败，已保留原摘录。" en="Failed to load question; saved excerpt is kept." />
                    )}
                  </p>
                  <button
                    type="button"
                    data-flat-control=""
                    className={styles.retryBtn}
                    onClick={loadQuestion}
                  >
                    <UiText zh="重试" en="Retry" />
                  </button>
                </div>
              )
            )}

            {status === "loaded" && data && (
              <>
                <div
                  className={`prose ${styles.prose} ${styles.promptProse}`}
                  lang={data.lang === "en" ? "en" : "zh-CN"}
                >
                  <LazyMarkdown markdown={data.prompt} lang={data.lang} />
                </div>

                {hasAnswer ? (
                  <div className={styles.answerSection}>
                    <button
                      type="button"
                      data-flat-control=""
                      className={styles.answerBtn}
                      aria-expanded={answerOpen}
                      aria-controls={answerPanelId}
                      onClick={() => { setAnswerMounted(true); setAnswerOpen((prev) => !prev); }}
                    >
                      <svg
                        className={styles.answerChevron}
                        width="16" height="16"
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 2 6 6-6 6" />
                      </svg>
                      <span>
                        {answerOpen ? (
                          <UiText zh="收起参考答案" en="Hide answer" />
                        ) : (
                          <UiText zh="查看参考答案" en="Show answer" />
                        )}
                      </span>
                    </button>

                    <div id={answerPanelId} className={styles.panelReveal} data-open={answerOpen}
                      aria-hidden={!answerOpen} inert={!answerOpen}>
                      <div className={styles.panelRevealInner}>
                        {answerMounted && (
                          <div className={styles.answerBody}>
                            <div className={`prose ${styles.prose} ${styles.answerProse}`} lang={data.lang === "en" ? "en" : "zh-CN"}>
                              <LazyMarkdown markdown={data.answer} lang={data.lang} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className={styles.noAnswer}>
                    <UiText zh="暂无参考答案" en="No reference answer yet" />
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className={styles.footer}>
        {canInspect && (
          <button
            type="button"
            data-flat-control=""
            className={styles.toggleBtn}
            aria-expanded={open}
            aria-controls={panelId}
            aria-busy={open && status === "loading"}
            onPointerEnter={onWarmQuestion}
            onFocus={onWarmQuestion}
            onPointerDown={onWarmQuestion}
            onClick={handleToggle}
          >
            {open ? (
              <UiText zh="收起题目" en="Hide question" />
            ) : (
              <UiText zh="查看题目" en="View question" />
            )}
          </button>
        )}
        {action && <div className={styles.footerEnd}>{action}</div>}
      </div>
    </>
  );
}
