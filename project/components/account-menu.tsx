"use client";

import { usePathname } from "next/navigation";
import { SubmissionDialog } from "./submission-dialog";
import { DonateButton } from "./donate-button";
import { ReaderLink as Link } from "@/components/navigation-feedback";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { UiText } from "@/components/ui-text";
import { AccountIcon } from "@/components/account-icon";
import { AccountAvatar } from "@/components/account-avatar";
import { DestinationIcon } from "@/components/page-heading";
import {
  ELASTIC_GRID_EVENT,
  ELASTIC_GRID_STORAGE_KEY,
  readElasticGridEnabled,
  writeElasticGridEnabled,
} from "@/components/elastic-grid";
import { RocketLoader } from "@/components/rocket-loader";
import { accountSessionChange, api } from "@/lib/api";
import { uiLabel } from "@/lib/ui-language";

type Account = {
  id: string;
  username: string;
  nickname: string;
  role: "user" | "admin";
  status: string;
};

function GuestbookIcon() {
  return (
    <svg className="site-nav__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 4h16v12H9l-5 4zM8 8h8m-8 4h8" />
    </svg>
  );
}

// A fixed-size destination that reserves the header slot until /api/auth/me
// answers. It is decorative and inert, so an unresolved account can never be
// mistaken for a signed-in one or trigger an action it may not be allowed.
function PendingDestination({ kind }: { kind: "guestbook" | "submit" }) {
  if (kind === "guestbook")
    return <a className="site-nav__destination site-nav__pending" aria-hidden="true"><GuestbookIcon /></a>;
  return (
    <span className="site-nav__destination site-nav__pending site-nav__pending--submit" aria-hidden="true">
      <svg className="site-nav__icon" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 6 9 7 9-7" />
      </svg>
    </span>
  );
}

function ElasticGridToggle() {
  const [enabled, setEnabled] = useState<boolean>(() => readElasticGridEnabled());

  useEffect(() => {
    const sync = () => setEnabled(readElasticGridEnabled());
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      setEnabled(typeof detail === "boolean" ? detail : readElasticGridEnabled());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== ELASTIC_GRID_STORAGE_KEY) return;
      sync();
    };
    window.addEventListener(ELASTIC_GRID_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    sync();
    return () => {
      window.removeEventListener(ELASTIC_GRID_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      data-flat-control=""
      className="account-pop__grid-toggle"
      onClick={() => writeElasticGridEnabled(!enabled)}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
      </svg>
      <span className="account-pop__toggle-label"><UiText zh="弹性网格" en="Elastic grid" /></span>
      <span className="account-pop__toggle-state" aria-hidden="true">
        <UiText zh={enabled ? "开" : "关"} en={enabled ? "On" : "Off"} />
      </span>
    </button>
  );
}

export function AccountMenu({ children }: { children?: ReactNode }) {
  const pathname = usePathname();
  // The landing page has its own account and appearance controls.
  return pathname === "/" ? null : <AccountControls pathname={pathname}>{children}</AccountControls>;
}

function AccountControls({ pathname, children }: { pathname: string; children?: ReactNode }) {
  const inLibrary = Boolean(pathname && !/^\/(?:login|register|reset-password)?\/?$/.test(pathname));
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<{ user: Account | null; owner?: string }>({ user: null });
  const [ready, setReady] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const sessionRevision = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const user = ready ? session.user : null;
  const pending = !ready;
  // These controls only exist for signed-in readers. While the session is
  // unresolved on a protected page, fixed-size inert slots hold their places
  // so the header never reflows as `/api/auth/me` answers.
  const showGuestbook = Boolean(user);
  const showSubmission = Boolean(user && session.owner && inLibrary);
  const holdPendingChrome = pending && inLibrary;
  const refresh = useCallback(() => {
    setReady(false);
    setLookupError("");
    setAttempt(++sessionRevision.current);
  }, []);

  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    const onRestore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    const onStorage = (event: StorageEvent) => { if (event.key === accountSessionChange) refresh(); };
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(accountSessionChange);
    channel?.addEventListener("message", refresh);
    window.addEventListener("account:updated", refresh);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onVisible);
    window.addEventListener("pageshow", onRestore);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("account:updated", refresh);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("pageshow", onRestore);
      document.removeEventListener("visibilitychange", onVisible);
      channel?.close();
    };
  }, [refresh]);

  useEffect(() => {
    let live = true;
    api<{ user: Account | null }>("/api/auth/me")
      .then((result) => {
        if (!live || attempt !== sessionRevision.current) return;
        setSession((current) => ({ user: result.user, owner: result.user?.id ?? current.owner }));
        setReady(true);
      })
      .catch(() => {
        if (live && attempt === sessionRevision.current) setLookupError("无法读取登录状态 / Unable to check sign-in");
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      {showGuestbook ? (
        <Link href="/guestbook/" prefetch={false} className="site-nav__destination" {...uiLabel("留言板", "Guestbook")}>
          <GuestbookIcon />
          <span className="site-nav__tip" aria-hidden="true"><UiText zh="留言板" en="Guestbook" /></span>
        </Link>
      ) : holdPendingChrome ? <PendingDestination kind="guestbook" /> : null}
      {session.owner && inLibrary && <SubmissionDialog account={session.owner}
        verified={Boolean(user)} ready={ready} lookupError={lookupError} onRetry={refresh} />}
      {!showSubmission && holdPendingChrome && <PendingDestination kind="submit" />}
      {children}
      <div className="account-menu" ref={rootRef}>
        <button
          type="button"
          ref={triggerRef}
          className="site-nav__account"
          aria-haspopup="true"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          {...uiLabel("账号", "Account")}
        >
          {user ? <AccountAvatar username={user.username} /> : <AccountIcon />}
        </button>
        {open && !ready && (
          <div className="account-pop" role="dialog" {...uiLabel("账号菜单", "Account menu")}>
            {lookupError ? <>
              <p className="account-pop__error" role="alert">{lookupError}</p>
              <button type="button" onClick={refresh}>
                <UiText zh="重试" en="Retry" />
              </button>
            </> : <RocketLoader compact />}
          </div>
        )}
        {open && ready && !user && (
          <div className="account-pop" role="dialog" {...uiLabel("账号菜单", "Account menu")}>
            <Link href={"/login/?next=" + encodeURIComponent(window.location.pathname + window.location.search)} onClick={() => setOpen(false)}><UiText zh="登录" en="Sign in" /></Link>
            <ElasticGridToggle />
            <Link href="/about/" onClick={() => setOpen(false)}><UiText zh="关于" en="About" /></Link>
          </div>
        )}
        {open && user && (
          <div className="account-pop" role="dialog" {...uiLabel("账号菜单", "Account menu")}>
            <p className="account-pop__name">
              {user.username}
            </p>
            <Link href="/favorites/" prefetch={false} onClick={() => setOpen(false)}>
              <DestinationIcon kind="favorites" />
              <UiText zh="我的收藏" en="My favorites" />
            </Link>
            <Link href="/annotations/" prefetch={false} onClick={() => setOpen(false)}>
              <DestinationIcon kind="annotations" />
              <UiText zh="我的批注" en="My annotations" />
            </Link>
            {user.role === "admin" && (
              <Link href="/admin/users/" onClick={() => setOpen(false)}>
                <DestinationIcon kind="users" />
                <UiText zh="管理" en="Administration" />
              </Link>
            )}
            <Link href="/settings/" prefetch={false} onClick={() => setOpen(false)}><DestinationIcon kind="settings" /><UiText zh="账号设置" en="Account settings" /></Link>
            <ElasticGridToggle />
            <Link href="/about/" onClick={() => setOpen(false)}><DestinationIcon kind="about" /><UiText zh="关于" en="About" /></Link>
          </div>
        )}
      </div>
      <DonateButton key={session.owner ?? "anonymous"} account={user?.id} />
    </>
  );
}
