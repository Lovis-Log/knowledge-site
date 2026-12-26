"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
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
  register: { zh: "创建账号。", en: "Create an account.", action: { zh: "创建账号", en: "Create account" } },
  "reset-password": { zh: "找回密码。", en: "Reset password.", action: { zh: "保存新密码", en: "Save new password" } },
};

const statuses: Record<string, { zh: string; en: string }> = {
  pending: { zh: "原账号申请仍在等待审核。", en: "Your previous application is awaiting review." },
  rejected: { zh: "原账号申请未通过审核。", en: "Your previous application was declined." },
  disabled: { zh: "账号已被禁用，请联系管理员。", en: "Your account is disabled. Contact the administrator." },
};

export function AuthArt() {
  return <div className={styles.authArt}>
    <span className={styles.authOverline}>LOVISMIND / KNOWLEDGE VAULT</span>
    <div className={styles.authArtBody}>
      <div className={styles.authArtTitle}>
        <span className={styles.authArtLine}><UiText zh="持续学习，" en="Keep learning." /></span>
        <span className={styles.authArtLine}><UiText zh="沉淀知识。" en="Build knowledge." /></span>
      </div>
      <p><UiText zh="于积累沉淀过程中学习，成长" en="Learn and grow as you build on what you know." /></p>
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
  const [transitionKey, setTransitionKey] = useState(0);
  const submitting = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const prevHeightRef = useRef(0);
  const heightAnimRef = useRef<Animation | null>(null);
  const focusIntentRef = useRef<"heading" | "input" | null>(null);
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
  const Heading = standalone ? "h1" : "h2";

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

  useLayoutEffect(() => {
    const prevHeight = prevHeightRef.current;
    prevHeightRef.current = 0;
    const stage = stageRef.current;
    if (!prevHeight || !stage || typeof stage.animate !== "function") return;
    const reduced = typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const nextHeight = stage.getBoundingClientRect().height;
    if (!nextHeight || Math.abs(nextHeight - prevHeight) < 2) return;
    const animation = stage.animate(
      [
        { height: `${prevHeight}px`, overflow: "hidden" },
        { height: `${nextHeight}px`, overflow: "hidden" },
      ],
      { duration: 240, easing: "cubic-bezier(0.19, 1, 0.22, 1)" },
    );
    heightAnimRef.current = animation;
    const clear = () => {
      if (heightAnimRef.current === animation) heightAnimRef.current = null;
    };
    animation.onfinish = clear;
    animation.oncancel = clear;
    return () => {
      animation.cancel();
      clear();
    };
  }, [mode, legacy]);

  useEffect(() => {
    const intent = focusIntentRef.current;
    focusIntentRef.current = null;
    if (!intent) return;
    if (intent === "input") {
      const input = formRef.current?.querySelector<HTMLInputElement>('input[name="username"], input[name="email"]');
      if (input) {
        input.focus({ preventScroll: true });
        return;
      }
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [mode, legacy]);

  function captureStageHeight() {
    // Read before cancelling so a second switch starts at the visible height.
    prevHeightRef.current = stageRef.current?.getBoundingClientRect().height ?? 0;
    heightAnimRef.current?.cancel();
    heightAnimRef.current = null;
  }

  function go(target: AuthView) {
    captureStageHeight();
    focusIntentRef.current = "heading";
    clearCooldown();
    setMode(target);
    setLegacy(false);
    setError("");
    setAccountStatus("");
    setNotice(null);
    setTransitionKey((count) => count + 1);
  }

  function toggleLegacy() {
    captureStageHeight();
    focusIntentRef.current = "input";
    clearCooldown();
    setLegacy((current) => !current);
    setError("");
    setAccountStatus("");
    setNotice(null);
    setTransitionKey((count) => count + 1);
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

  function modeLink(target: AuthView, label: { zh: string; en: string }, className: string) {
    if (!standalone) return <button type="button" className={className} disabled={busy} onClick={() => go(target)}><UiText {...label} /></button>;
    const suffix = currentNext ? `?next=${encodeURIComponent(currentNext)}` : "";
    return <a className={className} href={`/${target}/${suffix}`}><UiText {...label} /></a>;
  }

  return <div className={standalone ? `${styles.authPane} ${styles.authPanePage}` : styles.authPane}>
    <div ref={stageRef} className={styles.authStage}>
      <div key={`${mode}-${legacy}`} className={styles.authView} data-switching={transitionKey > 0 ? "true" : undefined}>
        <Heading ref={headingRef} className={styles.authTitle} id="authHeading" tabIndex={-1}>
          <UiText zh={selected.zh} en={selected.en} />
        </Heading>
        <p className={styles.authSub}>
          {login ? <UiText zh={legacy ? "登录系统已升级。请先用原用户名和密码登录，再绑定邮箱。" : "登录书库，继续阅读，查看你的笔记与批注。"}
            en={legacy ? "We’ve upgraded sign-in. Use your original username and password, then link an email." : "Sign in to the library to keep reading and view your notes and annotations."} /> :
            reset ? <UiText zh="输入账号已绑定的邮箱，通过验证码重设密码。"
              en="Enter the email linked to your account to reset your password with a verification code." /> :
              <UiText zh="使用邮箱注册，保存你的阅读进度、高亮与批注。"
                en="Sign up with your email to save your reading progress, highlights, and annotations." />}
        </p>
        {error && <p className={styles.formError} role="alert">{error}</p>}
        {login && remaining > 0 && <p className={styles.formError}>
          <UiText zh={`此账号或网络的登录尝试过多，请在 ${remaining} 秒后重试。`}
            en={`Too many sign-in attempts for this account or network. Try again in ${remaining}s.`} />
        </p>}
        {statuses[accountStatus] && <p className={styles.formError} role="alert"><UiText {...statuses[accountStatus]} /></p>}
        {notice && <p className={styles.formNotice} role="status">{notice === "linked" ? <UiText zh="邮箱已绑定，请用邮箱和原密码登录。" en="Email linked. Sign in with it and your existing password." /> :
          <UiText zh={notice === "register" ? "注册成功，请登录。" : "密码已重置，请重新登录。"}
            en={notice === "register" ? "Account created. Sign in to continue." : "Password reset. Sign in with your new password."} />}</p>}
        <form ref={formRef} onSubmit={submit} method="post" autoComplete="on">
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
        <div className={styles.authFooter}>
          <div className={styles.switchRow}>
            {login ? <>
              {modeLink("register", { zh: "注册账号", en: "Create an account" }, styles.switchPrimary)}
              <span className={styles.switchDot} aria-hidden="true">·</span>
              {modeLink("reset-password", { zh: "忘记密码？", en: "Forgot password?" }, styles.switchSecondary)}
            </> : modeLink("login", { zh: "返回登录", en: "Back to sign in" }, styles.switchPrimary)}
          </div>
          {login && <div className={styles.legacyRow}>
            <button type="button" className={styles.switchSubtle} disabled={busy} onClick={toggleLegacy}>
              <UiText zh={legacy ? "使用邮箱登录" : "使用旧用户名登录"} en={legacy ? "Sign in with email" : "Sign in with a legacy username"} />
            </button>
          </div>}
        </div>
      </div>
    </div>
  </div>;
}
