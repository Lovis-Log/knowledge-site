"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { EmailCodeFields } from "@/components/email-code-fields";
import { UiText } from "@/components/ui-text";
import { PasswordInput } from "@/components/password-input";
import { api, ApiError, safeNext } from "@/lib/api";
import { navigateDocument } from "../navigation-feedback";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/password-policy";
import styles from "./landing.module.css";

export type AuthView = "login" | "register" | "reset-password";

const views = {
  login: { zh: "欢迎回来。", en: "Welcome back.", action: { zh: "登录", en: "Sign in" } },
  register: { zh: "创建你的账号。", en: "Create your account.", action: { zh: "创建账号", en: "Create account" } },
  "reset-password": { zh: "找回密码。", en: "Reset your password.", action: { zh: "保存新密码", en: "Save new password" } },
};

const statuses: Record<string, { zh: string; en: string }> = {
  pending: { zh: "原账号申请仍在等待审核。", en: "Your previous application is awaiting review." },
  rejected: { zh: "原账号申请未通过审核。", en: "Your previous application was declined." },
  disabled: { zh: "账号已被禁用，请联系管理员。", en: "Your account is disabled. Contact the administrator." },
};

export function AuthArt() {
  return <div className={styles.authArt}>
    <span className={styles.authOverline}>LOVISMIND / KNOWLEDGE VAULT</span>
    <div>
      <div className={styles.authArtTitle}><UiText zh="给思想一处安静的归所。" en="Where ideas find a home." /></div>
      <p><UiText zh="在这里阅读、联想，并记住值得珍藏的事物。" en="A quiet space to read, connect and remember." /></p>
    </div>
    <small>PERSONAL KNOWLEDGE VAULT · 2026</small>
  </div>;
}

export function AuthFlow({ view, next, standalone = false }: {
  view: AuthView;
  next?: string;
  standalone?: boolean;
}) {
  const [mode, setMode] = useState(view);
  const [legacy, setLegacy] = useState(false);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<"register" | "reset-password" | "linked" | null>(null);
  const [accountStatus, setAccountStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  function clearCooldown() { setRetryAt(0); setRemaining(0); }
  useEffect(() => {
    if (!retryAt) return;
    function tick() {
      const seconds = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setRetryAt(0);
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  const [currentNext, setCurrentNext] = useState(next);
  const login = mode === "login";
  const reset = mode === "reset-password";
  const selected = views[mode];

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setCurrentNext(next ?? query.get("next") ?? undefined);
    if (view === "login" && query.get("email-linked") === "1") setNotice("linked");
    const resume = (event: PageTransitionEvent) => {
      if (event.persisted) { submitting.current = false; setBusy(false); }
    };
    window.addEventListener("pageshow", resume);
    return () => window.removeEventListener("pageshow", resume);
  }, [next, view]);

  function go(target: AuthView) {
    clearCooldown();
    setMode(target);
    setLegacy(false);
    setError("");
    setAccountStatus("");
    setNotice(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || (login && retryAt > Date.now())) return;
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setError("");
    setAccountStatus("");
    setNotice(null);
    if (!login && values.password !== values.confirmPassword) {
      setError("两次输入的密码不一致。 / Passwords do not match.");
      return;
    }
    submitting.current = true;
    setBusy(true);
    let leaving = false;
    try {
      await api(`/api/auth/${mode}`, "POST", values);
      if (login) {
        const target = safeNext(currentNext ?? null);
        navigateDocument(legacy ? "/settings/" : target);
        leaving = true;
      } else {
        go("login");
        setEmail(values.email ?? "");
        setNotice(reset ? "reset-password" : "register");
      }
    } catch (caught) {
      if (login && caught instanceof ApiError && caught.code === "RATE_LIMITED" && caught.retryAfter)
        setRetryAt(Date.now() + caught.retryAfter * 1000);
      else if (caught instanceof ApiError && caught.accountStatus) setAccountStatus(caught.accountStatus);
      else setError(caught instanceof Error ? caught.message : "请求失败 / Request failed");
    } finally {
      if (!leaving) { submitting.current = false; setBusy(false); }
    }
  }

  function modeLink(target: AuthView, label: { zh: string; en: string }) {
    if (!standalone) return <button type="button" disabled={busy} onClick={() => go(target)}><UiText {...label} /></button>;
    const suffix = currentNext ? `?next=${encodeURIComponent(currentNext)}` : "";
    return <a href={`/${target}/${suffix}`}><UiText {...label} /></a>;
  }

  return <div className={standalone ? `${styles.authPane} ${styles.authPanePage}` : styles.authPane}>
    <h2 className={styles.authTitle} id="authHeading"><UiText zh={selected.zh} en={selected.en} /></h2>
    <p className={styles.authSub}>
      {login ? <UiText zh={legacy ? "登录系统已升级。请先用原用户名和密码登录，再绑定邮箱。" : "用邮箱登录，进入书库并同步阅读记录。"}
        en={legacy ? "We’ve upgraded sign-in. Use your original username and password, then link an email." : "Sign in with email to read and sync your progress."} /> :
        reset ? <UiText zh="用绑定邮箱接收验证码，设置新密码。"
          en="Request a code at your linked email to set a new password." /> :
          <UiText zh="用邮箱注册，并设置对外显示的用户名。" en="Sign up with an email and choose a public username." />}
    </p>
    {error && <p className={styles.formError} role="alert">{error}</p>}
    {login && remaining > 0 && <p className={styles.formError}>
      <UiText zh={`此账号或网络的登录尝试过多，请在 ${remaining} 秒后重试。`}
        en={`Too many sign-in attempts for this account or network. Try again in ${remaining}s.`} />
    </p>}
    {statuses[accountStatus] && <p className={styles.formError} role="alert"><UiText {...statuses[accountStatus]} /></p>}
    {notice && <p role="status">{notice === "linked" ? <UiText zh="邮箱已绑定，请用邮箱和原密码登录。" en="Email linked. Sign in with it and your existing password." /> :
      <UiText zh={notice === "register" ? "注册成功，请登录。" : "密码已重置，请重新登录。"}
        en={notice === "register" ? "Account created. Sign in to continue." : "Password reset. Sign in with your new password."} />}</p>}
    <form key={`${mode}-${legacy}`} onSubmit={submit} method="post" autoComplete="on">
      {login && !legacy && <div className={styles.field}>
        <label htmlFor="lm-email"><UiText zh="邮箱" en="Email" /></label>
        <input id="lm-email" name="email" type="email" required maxLength={254} defaultValue={email} autoComplete="username"
          onChange={clearCooldown} autoCapitalize="none" spellCheck={false} />
      </div>}
      {!login && <EmailCodeFields purpose={reset ? "reset" : "register"} defaultEmail={email} fieldClassName={styles.field} disabled={busy} />}
      {(login && legacy || mode === "register") && <div className={styles.field}>
        <label htmlFor="lm-username"><UiText zh="用户名" en="Username" /></label>
        <input id="lm-username" name="username" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9_]{3,32}"
          onChange={clearCooldown} autoComplete={login ? "username" : "off"} autoCapitalize="none" spellCheck={false} />
      </div>}
      <div className={styles.field}>
        <label htmlFor="lm-password"><UiText zh={reset ? "新密码" : "密码"} en={reset ? "New password" : "Password"} /></label>
        <PasswordInput id="lm-password" name="password" required minLength={login ? 1 : PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH} autoComplete={login ? "current-password" : "new-password"} />
      </div>
      {!login && <div className={styles.field}>
        <label htmlFor="lm-confirm"><UiText zh="确认密码" en="Confirm password" /></label>
        <PasswordInput id="lm-confirm" name="confirmPassword" required minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH} autoComplete="new-password" />
      </div>}
      <button className={styles.fullButton} type="submit" disabled={busy || (login && remaining > 0)}>
        {busy ? <UiText zh="处理中…" en="Please wait…" /> : <UiText {...selected.action} />}
        <span aria-hidden="true">→</span>
      </button>
    </form>
    <div className={styles.switch}>
      {login ? modeLink("register", { zh: "注册账号", en: "Create an account" }) : modeLink("login", { zh: "返回登录", en: "Back to sign in" })}
    </div>
    {login && <div className={styles.switch}>{modeLink("reset-password", { zh: "忘记密码？", en: "Forgot password?" })}</div>}
    {login && <div className={styles.switch}>
      <button type="button" disabled={busy} onClick={() => { clearCooldown(); setLegacy(!legacy); setError(""); setAccountStatus(""); setNotice(null); }}>
        <UiText zh={legacy ? "使用邮箱登录" : "使用旧用户名登录"} en={legacy ? "Sign in with email" : "Sign in with a legacy username"} />
      </button>
    </div>}
  </div>;
}
