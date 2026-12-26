"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { errorMessage, isAuthError, SessionRecovery } from "./session-recovery";
import { UiText } from "./ui-text";
import { uiPlaceholder } from "@/lib/ui-language";
import styles from "./submissions.module.css";
import { RocketLoader } from "./rocket-loader";
import { CopyButton } from "./copy-button";

const attachmentsEmail = "aspiration653@gmail.com";

type Item = {
  id: number;
  title: string;
  summary: string;
  message: string;
  url: string;
  status: string;
  note: string;
  source: string;
  version: number;
  created_at: number;
  author?: string;
};
type Board = {
  items: Item[];
  next: number | null;
};
const statuses: Record<string, [string, string]> = {
  pending: ["待处理", "Pending"],
  adopted: ["已采用", "Adopted"],
  declined: ["未采用", "Not adopted"],
};

export type SubmissionFailure = {
  kind: "load" | "submit" | "action";
  message: string;
  authExpired: boolean;
  retry?: { path: string; data: unknown };
};

export function submissionFailure(
  kind: SubmissionFailure["kind"],
  error: unknown,
  retry?: SubmissionFailure["retry"],
): SubmissionFailure {
  return { kind, message: errorMessage(error), authExpired: isAuthError(error), retry };
}

/** Retries reuse the original idempotency key; editing the draft starts a new one. */
export function nextSubmissionRequestId(current: string, make: () => string) {
  return current || make();
}

type SubmissionsProps = { mode?: "member"; account: string; available: boolean }
  | { mode: "submissions"; account?: never; available?: never };

function verifyChangedAccount(error: unknown) {
  if (error instanceof ApiError && error.code === "ACCOUNT_CHANGED")
    window.dispatchEvent(new Event("account:updated"));
}

export function Submissions({ mode = "member", account, available = true }: SubmissionsProps) {
  const admin = mode !== "member";
  const [board, setBoard] = useState<Board | null>(null);
  const [pages, setPages] = useState<number[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SubmissionFailure | null>(null);
  const authBlocked = Boolean(error?.authExpired);
  const [notice, setNotice] = useState(false);
  const [listOpen, setListOpen] = useState(admin);
  const [message, setMessage] = useState("");
  const [url, setUrl] = useState("");
  const lock = useRef(false);
  const requestId = useRef("");
  const form = useRef<HTMLFormElement>(null);

  const before = pages.at(-1);
  const endpoint = admin ? "/api/admin/submissions" : "/api/submissions";

  useEffect(() => {
    if (!available) return;
    let live = true;
    setLoading(true);
    setBoard(null);
    const query = new URLSearchParams();
    if (before) query.set("before", String(before));
    if (account) query.set("account", account);
    if (admin) query.set("source", "submission");
    api<Board>(`${endpoint}?${query}`)
      .then((value) => {
        if (!live) return;
        setBoard(value);
        setError((current) => (current?.kind === "load" ? null : current));
      })
      .catch((caught: unknown) => {
        if (!live) return;
        verifyChangedAccount(caught);
        setError(submissionFailure("load", caught));
      })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [endpoint, before, revision, admin, mode, account, available]);

  async function act(path: string, data: unknown) {
    if (!available || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    setNotice(false);
    try {
      await api(path, "POST", data);
      setPages([]);
      setRevision((value) => value + 1);
    } catch (caught: unknown) {
      verifyChangedAccount(caught);
      if (caught instanceof ApiError && caught.code === "STALE_SUBMISSION") {
        // Another administrator or the author changed this row. Reload the
        // list so the form receives the current version instead of repeating
        // a write that can never apply.
        setError(submissionFailure("action", caught));
        setPages([]);
        setRevision((value) => value + 1);
        return;
      }
      // Keep the exact write so retrying repeats it instead of only refreshing the list.
      setError(submissionFailure("action", caught, { path, data }));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function edit(value: string, update: (next: string) => void) {
    update(value);
    requestId.current = "";
    setNotice(false);
  }

  async function send() {
    if (!account || !available || lock.current) return;
    const body = message.trim();
    const link = url.trim();
    if (!body && !link) {
      setError({ kind: "submit", message: "请填写正文或链接 / Add text or a link", authExpired: false });
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    setNotice(false);
    requestId.current = nextSubmissionRequestId(requestId.current, () => crypto.randomUUID());
    const id = requestId.current;
    try {
      await api("/api/submissions", "POST", {
        account,
        message: body,
        url: link,
        requestId: id,
      });
      if (requestId.current === id) requestId.current = "";
      form.current?.reset();
      setMessage("");
      setUrl("");
      setNotice(true);
      setPages([]);
      setRevision((value) => value + 1);
    } catch (caught: unknown) {
      verifyChangedAccount(caught);
      // The request id survives so a retry is idempotent; edits invalidate it above.
      setError(submissionFailure("submit", caught));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send();
  }

  function retryError() {
    if (!error) return;
    if (error.kind === "submit") { void send(); return; }
    if (error.kind === "action" && error.retry) { void act(error.retry.path, error.retry.data); return; }
    setError(null);
    setRevision((value) => value + 1);
  }

  if (!available) return null;

  return (
    <>
      {!admin && <form ref={form} onSubmit={submit} onChange={() => { requestId.current = ""; setNotice(false); }} className={styles.form} noValidate>
        <label className={styles.field} htmlFor="submission-message">
          <span className={styles.label}>
            <UiText zh="正文" en="Text" />
            <span className={styles.optional}><UiText zh="可选" en="Optional" /></span>
          </span>
          <textarea id="submission-message" name="message" rows={6} maxLength={2000} disabled={busy}
            {...uiPlaceholder("想分享的内容、推荐理由，或希望补充的资料……", "Something worth sharing, why you recommend it, or material we could add…")}
            value={message} onChange={(event) => edit(event.target.value, setMessage)} />
        </label>
        <label className={styles.field} htmlFor="submission-url">
          <span className={styles.label}>
            <UiText zh="来源链接" en="Source link" />
            <span className={styles.optional}><UiText zh="可选" en="Optional" /></span>
          </span>
          <input id="submission-url" name="url" type="url" inputMode="url" maxLength={2048} disabled={busy}
            placeholder="https://" value={url} onChange={(event) => edit(event.target.value, setUrl)} />
        </label>
        <div className={styles.footer}>
          <p className={styles.attachment}>
            <UiText zh="如有附件可发至邮箱：" en="Email attachments to " />
            <span className={styles.attachmentAddress}>
              <a href={`mailto:${attachmentsEmail}`}>{attachmentsEmail}</a>
              <CopyButton value={attachmentsEmail} />
            </span>
          </p>
          <button className={styles.submit} type="submit" disabled={busy || authBlocked || (!message.trim() && !url.trim())}>
            {busy
              ? <UiText zh="提交中…" en="Sending…" />
              : <UiText zh="提交投稿" en="Send submission" />}
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 14 0m-5-5 5 5-5 5" />
            </svg>
          </button>
        </div>
      </form>}
      {notice && <p className={styles.notice} role="status"><UiText
        zh="已收到投稿，仅你和管理员可见。"
        en="Submission received. Only you and administrators can see it."
      /></p>}
      {error && (error.authExpired
        ? <SessionRecovery error={error.message} onRetry={retryError} />
        : <p className={styles.error} role="alert">{error.message}{" "}
          <button type="button" className={styles.inlineAction} onClick={retryError}>
            <UiText
              zh={error.kind === "submit" ? "重新提交" : error.kind === "action" ? "重试操作" : "重试加载"}
              en={error.kind === "submit" ? "Resend submission" : error.kind === "action" ? "Retry action" : "Retry loading"}
            />
          </button>
        </p>)}

      <section className={styles.listSection} aria-labelledby="submission-list-title">
        <div className={styles.listHeader}>
          <h2 id="submission-list-title">
            <button
              type="button"
              className={styles.listToggle}
              aria-expanded={listOpen}
              aria-controls="submission-list-body"
              onClick={() => setListOpen((open) => !open)}
            >
              <span>{admin ? <UiText zh="全部投稿" en="All submissions" /> : <UiText zh="我的投稿" en="My submissions" />}</span>
              <svg className={styles.listChevron} aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 2 6 6-6 6" />
              </svg>
            </button>
          </h2>
        </div>
        <div id="submission-list-body" className={styles.listReveal} data-open={listOpen} inert={!listOpen}>
          <div className={styles.listRevealInner}>
            {loading && !board
              ? <div className={styles.loading}><RocketLoader compact /></div>
              : board && <>
                {board.items.length === 0 && <p className={styles.empty}>
                  <UiText zh="暂无投稿" en="No submissions yet" />
                </p>}
                <ul className={styles.list}>
                  {board.items.map((item) => (
                    <li className={styles.item} key={item.id}>
                      <div className={styles.itemTop}>
                        <h3>{item.title}</h3>
                        {item.source !== "donation" && <span className={styles.status} data-status={item.status}>
                          <UiText zh={statuses[item.status]?.[0] ?? "待处理"} en={statuses[item.status]?.[1] ?? "Pending"} />
                        </span>}
                      </div>
                      <div className={styles.itemMeta}>
                        {item.author && <strong>{item.author}</strong>}
                        {item.source === "donation" && (
                          <span className={styles.sourceBadge}><UiText zh="来自打赏入口" en="From the donation entry" /></span>
                        )}
                        <time dateTime={new Date(item.created_at * 1000).toISOString()}>
                          {new Date(item.created_at * 1000).toLocaleString()}
                        </time>
                      </div>
                      {item.summary && <p className={styles.body}>{item.summary}</p>}
                      {item.message && <p className={styles.body}>{item.message}</p>}
                      {item.url && <a className={styles.link} href={item.url} target="_blank" rel="noopener noreferrer">{item.url}</a>}
                      {mode === "member" && item.note && <p className={styles.note}><UiText zh="处理说明" en="Review note" />: {item.note}</p>}
                      {admin ? (
                        <form className={styles.review} key={`${item.id}:${item.version}`} onSubmit={(event) => {
                          event.preventDefault();
                          const data = Object.fromEntries(new FormData(event.currentTarget));
                          void act(endpoint, {
                            ...data, id: item.id, version: item.version,
                          });
                        }}>
                          <label>
                            <UiText zh="状态" en="Status" />
                            <select name="status" defaultValue={item.status} disabled={busy}>
                              {Object.keys(statuses).map((value) => (
                                <option key={value} value={value}>{statuses[value][0]} / {statuses[value][1]}</option>
                              ))}
                            </select>
                          </label>
                          <label>
                            <UiText zh="处理说明" en="Review note" />
                            <textarea name="note" defaultValue={item.note} maxLength={300} rows={2} disabled={busy} />
                          </label>
                          <button type="submit" className={styles.inlineAction} disabled={busy}>
                            <UiText zh="保存" en="Save" />
                          </button>
                        </form>
                      ) : item.status !== "adopted" && (
                        <div className={styles.actions}>
                          <button type="button" className={styles.inlineAction} disabled={busy}
                            onClick={() => {
                              if (window.confirm("撤回此投稿？ / Withdraw this submission?"))
                                void act("/api/submissions", { account, action: "withdraw", id: item.id });
                            }}>
                            <UiText zh="撤回" en="Withdraw" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                <div className={styles.pager}>
                  <button type="button" className={styles.inlineAction} disabled={busy || pages.length === 0}
                    onClick={() => setPages((value) => value.slice(0, -1))}>
                    <UiText zh="上一页" en="Previous" />
                  </button>
                  <button type="button" className={styles.inlineAction} disabled={busy || board.next === null}
                    onClick={() => setPages((value) => [...value, board.next!])}>
                    <UiText zh="下一页" en="Next" />
                  </button>
                </div>
              </>}
          </div>
        </div>
      </section>
    </>
  );
}
