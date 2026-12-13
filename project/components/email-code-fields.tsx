"use client";

import { useEffect, useId, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { UiText } from "./ui-text";
import styles from "./email-code-fields.module.css";

export function EmailCodeFields({ purpose, defaultEmail, fieldClassName, disabled }: {
  purpose: "register" | "reset" | "bind";
  defaultEmail?: string;
  fieldClassName?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const emailInput = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [until, setUntil] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!until) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) setUntil(0);
    };
    update();
    const timer = window.setInterval(update, 500);
    return () => window.clearInterval(timer);
  }, [until]);

  async function send() {
    if (sending || until || !emailInput.current?.reportValidity()) return;
    setSending(true);
    setError("");
    try {
      await api("/api/auth/email-code", "POST", { email, purpose });
      setSentTo(email);
      setUntil(Date.now() + 60_000);
    } catch (caught) {
      if (caught instanceof ApiError && caught.retryAfter) setUntil(Date.now() + caught.retryAfter * 1000);
      setError(caught instanceof Error ? caught.message : "发送失败 / Could not send the code");
    } finally {
      setSending(false);
    }
  }

  return <>
    <div className={fieldClassName ?? styles.field}>
      <label htmlFor={`${id}-address`}><UiText zh="邮箱" en="Email" /></label>
      <input ref={emailInput} id={`${id}-address`} name="email" type="email" autoComplete="email" autoCapitalize="none"
        spellCheck={false} required maxLength={254} value={email} onChange={event => { setEmail(event.target.value); setError(""); }} />
    </div>
    <div className={fieldClassName ?? styles.field}>
      <label htmlFor={`${id}-code`}><UiText zh="验证码" en="Verification code" /></label>
      <div className={styles.codeRow}>
        <input key={email} id={`${id}-code`} name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
          required pattern="[0-9]{6}" minLength={6} maxLength={6} />
        <button type="button" disabled={disabled || sending || Boolean(until)} onClick={() => void send()}>
          {sending ? <UiText zh="发送中…" en="Sending…" /> : until ?
            <UiText zh={`${seconds} 秒后重发`} en={`Resend in ${seconds}s`} /> :
            <UiText zh={sentTo === email ? "重新发送" : "发送验证码"} en={sentTo === email ? "Resend code" : "Send code"} />}
        </button>
      </div>
    </div>
    {error ? <p className={styles.status} role="alert">{error}</p> : sentTo && email === sentTo && <p className={styles.status} role="status">
      <UiText zh={`${purpose === "reset" ? "若此邮箱已绑定可用账号，" : ""}请查收验证码，如长时间未收到请检查是否被误认为垃圾邮件。`}
        en={`${purpose === "reset" ? "If an active account uses this email, check" : "Check"} your inbox for the code. If it doesn’t arrive soon, check your spam folder.`} />
    </p>}
  </>;
}
