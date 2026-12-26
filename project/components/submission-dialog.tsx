"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { uiLabel } from "@/lib/ui-language";
import { RocketLoader } from "./rocket-loader";
import { SessionRecovery } from "./session-recovery";
import { UiText } from "./ui-text";
import styles from "./submissions.module.css";

const loadSubmissions = () =>
  import("./submissions").then((mod) => mod.Submissions);

const Submissions = dynamic(loadSubmissions, {
  ssr: false,
  loading: () => <RocketLoader compact />,
});

export function SubmissionDialog({ account, verified, ready, lookupError, onRetry }: {
  account: string;
  verified: boolean;
  ready: boolean;
  lookupError: string;
  onRetry: () => void;
}) {
  const [openFor, setOpenFor] = useState<string>();
  const [startedFor, setStartedFor] = useState<string>();
  const [mounted, setMounted] = useState(false);
  const open = openFor === account;
  const started = startedFor === account;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const show = useCallback(() => { setStartedFor(account); setOpenFor(account); }, [account]);

  useEffect(() => { setMounted(true); }, []);

  useLayoutEffect(() => {
    setOpenFor((owner) => owner === account ? owner : undefined);
    setStartedFor((owner) => owner === account ? owner : undefined);
  }, [account]);

  useEffect(() => {
    if (!verified) return;
    const url = new URL(window.location.href);
    if (!/^\/library\/?$/.test(url.pathname) || url.searchParams.get("submit") !== "1") return;
    url.searchParams.delete("submit");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    show();
  }, [show, verified]);

  const close = useCallback(() => setOpenFor(undefined), []);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`site-nav__destination ${styles.trigger}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        style={verified ? undefined : { display: "none" }}
        onPointerEnter={() => void loadSubmissions()}
        onFocus={() => void loadSubmissions()}
        onClick={show}
        {...uiLabel("投稿与反馈", "Submissions & feedback")}
      >
        <svg className="site-nav__icon" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 6 9 7 9-7" />
        </svg>
        <span className="site-nav__tip" aria-hidden="true"><UiText zh="投稿与反馈" en="Submissions & feedback" /></span>
      </button>
      {mounted ? createPortal(
      <dialog
        ref={dialogRef}
        data-modal-motion=""
        className={styles.dialog}
        aria-labelledby="submission-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className={styles.panel}>
          <header className={styles.head}>
            <h2 id="submission-dialog-title" className={styles.title}>
              <svg className={styles.titleIcon} aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 6 9 7 9-7" />
              </svg>
              <UiText zh="投稿与反馈" en="Submissions & feedback" />
            </h2>
            <button
              type="button"
              className={styles.close}
              onClick={close}
              {...uiLabel("关闭", "Close")}
            >
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </header>
          {started && <Submissions key={account} account={account} available={verified} />}
          {open && !verified && (ready
            ? <SessionRecovery onRetry={onRetry} />
            : lookupError
              ? <p role="alert">{lookupError}{" "}<button type="button" onClick={onRetry}><UiText zh="重试" en="Retry" /></button></p>
              : <RocketLoader compact />)}
        </div>
      </dialog>,
      document.body,
      ) : null}
    </>
  );
}
