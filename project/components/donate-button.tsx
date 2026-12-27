"use client";

import { dismissDialog } from "@/lib/ui-motion";

import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { api, ApiError } from "@/lib/api";
import { ReaderLink as Link } from "./navigation-feedback";
import './donate-enhancements.css';

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const QR_CODES = [
  {
    src: "/images/wechat-pay.png",
    alt: "微信支付收款码 / WeChat Pay QR code",
    width: 876,
    height: 985,
    zh: "微信支付",
    en: "WeChat Pay",
  },
  {
    src: "/images/alipay.jpg",
    alt: "支付宝收款码 / Alipay QR code",
    width: 1024,
    height: 1164,
    zh: "支付宝",
    en: "Alipay",
  },
] as const;

const warmedQrCodes = new Map<string, HTMLImageElement>();

// Warm the two original payment codes after idle or as soon as the reader shows
// intent, so the dialog opens with its images already cached and decoded.
export function warmQrCodes(intent = false) {
  if (typeof window === "undefined") return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!intent && (connection?.saveData || connection?.effectiveType?.includes("2g"))) return;
  for (const { src } of QR_CODES) {
    const ready = warmedQrCodes.get(src);
    if (ready) {
      if (intent && !ready.complete) ready.fetchPriority = "high";
      continue;
    }
    const preload = new Image();
    preload.decoding = "async";
    preload.fetchPriority = intent ? "high" : "low";
    preload.onerror = () => warmedQrCodes.delete(src);
    warmedQrCodes.set(src, preload);
    preload.src = src;
    if (typeof preload.decode === "function") preload.decode().catch(() => {});
  }
}

export function DonateButton({ account }: { account?: string }) {
  const [open, setOpen] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const sending = useRef(false);
  const requestId = useRef('');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDialogElement>(null);

  const close = () => dismissDialog(panelRef.current, () => panelRef.current?.close());

  useEffect(() => {
    const idleId = typeof window.requestIdleCallback === "function"
      ? window.requestIdleCallback(() => warmQrCodes(), { timeout: 1500 })
      : window.setTimeout(() => warmQrCodes(), 500);
    return () => {
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      panel.close();
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (showNote) panelRef.current?.querySelector<HTMLElement>("#donate-note-text, #donate-note a")?.focus();
  }, [showNote]);

  return (
    <div className="donate">
      <button
        ref={triggerRef}
        type="button"
        className="donate__trigger"
        {...uiLabel("支持本站")}
        aria-haspopup="dialog"
        onPointerEnter={() => warmQrCodes(true)}
        onPointerDown={() => warmQrCodes(true)}
        onFocus={() => warmQrCodes(true)}
        onClick={() => { warmQrCodes(true); setOpen(true); }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4 9h12v4.5A5.5 5.5 0 0 1 10.5 19h-1A5.5 5.5 0 0 1 4 13.5Z" />
          <path d="M16 10.5h1.4a2.75 2.75 0 0 1 0 5.5H16" />
          <path d="M8 6.2c.9-.9.9-2 0-2.7M12 6.2c.9-.9.9-2 0-2.7" />
        </svg>
      </button>
      <span className="donate__tip" aria-hidden="true">
        <UiText zh="支持本站" />
      </span>

      {open
        ? createPortal(
            <dialog
              ref={panelRef}
              className="donate-modal"
              aria-labelledby="donate-title"
              onCancel={event => { event.preventDefault(); close(); }}
              onClose={event => { if (!event.currentTarget.open) { setOpen(false); setShowNote(false); } }}
              onClick={event => { if (event.target === event.currentTarget) close(); }}
            >
              <div className="donate-modal__panel">
                <button
                  autoFocus
                  type="button"
                  className="donate-modal__close"
                  {...uiLabel("关闭")}
                  onClick={close}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>

                <p className="donate-modal__eyebrow"><UiText zh="支持本站" /></p>

                <h2 id="donate-title" className="donate-modal__title" {...uiLabel("感谢你的支持")}>
                  <UiText zh="感谢你的支持" />
                </h2>

                <p className="donate-modal__copy">
                  <UiText zh="本站笔记内容将会持续更新与完善。制作不易，如果这些内容对你有帮助，欢迎打赏支持。谢谢！" />
                </p>

                <div className="donate-codes">
                  {QR_CODES.map((code) => (
                    <figure key={code.src} className="donate-modal__qr">
                      <img
                        src={code.src}
                        alt={code.alt}
                        width={code.width}
                        height={code.height}
                        loading="eager"
                        decoding="async"
                        fetchPriority="high"
                      />
                      <figcaption><UiText zh={code.zh} en={code.en} /></figcaption>
                    </figure>
                  ))}
                </div>

                <button className="donate-note-toggle" type="button" aria-expanded={showNote} aria-controls="donate-note" onClick={() => setShowNote(value => !value)}>
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></svg>
                  <UiText zh="捎信（可选）" en="Send a note (optional)" />
                  <svg className="donate-note-arrow" aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 2 6 6-6 6" />
                  </svg>
                </button>
                {showNote && !account && <p id="donate-note" className="donate-note"><Link href="/login/" onClick={close}>
                  <UiText zh="登录后捎信" en="Sign in to send a note" />
                </Link></p>}
                {showNote && account && <form id="donate-note" className="donate-note" onSubmit={async event => {
                  event.preventDefault();
                  if (sending.current || !note.trim()) return;
                  sending.current = true; setBusy(true); setError('');
                  requestId.current ||= crypto.randomUUID();
                  try {
                    await api('/api/submissions', 'POST', { account, message: note, url: '', source: 'donation', requestId: requestId.current });
                    setSent(true); setNote(''); requestId.current = '';
                  } catch (caught) {
                    if (caught instanceof ApiError && caught.code === 'ACCOUNT_CHANGED')
                      window.dispatchEvent(new Event('account:updated'));
                    setError((caught as Error).message);
                  }
                  finally { sending.current = false; setBusy(false); }
                }}>
                  <label htmlFor="donate-note-text"><UiText zh="写给站长" en="A note for the author" /></label>
                  <textarea id="donate-note-text" rows={3} maxLength={2000} required value={note} disabled={busy}
                    onChange={event => { setNote(event.target.value); setSent(false); requestId.current = ''; }} />
                  <button type="submit" disabled={busy || !note.trim()}>{busy ? <UiText zh="发送中…" en="Sending…" /> : <UiText zh="发送" en="Send" />}</button>
                  {sent && <p role="status"><UiText zh="捎信已送达，谢谢你。" en="Your note has been delivered. Thank you." /></p>}
                  {error && <p role="alert">{error} <Link href="/login/" onClick={close}><UiText zh="登录" en="Sign in" /></Link></p>}
                </form>}
              </div>
            </dialog>,
            document.body,
          )
        : null}
    </div>
  );
}
