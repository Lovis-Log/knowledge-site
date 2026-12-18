"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { uiLabel } from "@/lib/ui-language";
import styles from "./landing.module.css";
import { restoreAuthFocus } from "./library-entry";
import { AuthArt, AuthFlow, type AuthView } from "./auth-flow";

export type { AuthView } from "./auth-flow";

const CLOSE_FALLBACK_MS = 210;

export function AuthModal({
  view,
  next,
  returnFocusTo,
  onClose,
}: {
  view: AuthView;
  next?: string;
  returnFocusTo: HTMLElement;
  onClose: () => void;
}) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const closingRef = useRef(false);
  const finishedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  onCloseRef.current = onClose;

  const finishClose = useCallback(() => {
    if (!closingRef.current || finishedRef.current) return;
    finishedRef.current = true;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    onCloseRef.current();
  }, []);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const reduced = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const computed = dialogRef.current ? window.getComputedStyle(dialogRef.current) : null;
    const hasMotion = Boolean(
      computed
      && computed.animationName
      && computed.animationName !== "none"
      && computed.animationDuration !== "0s",
    );
    if (reduced || !hasMotion) {
      finishedRef.current = true;
      onCloseRef.current();
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(finishClose, CLOSE_FALLBACK_MS);
  }, [finishClose]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const syncViewport = () => {
      const backdrop = backdropRef.current;
      if (!backdrop) return;
      if (vv.scale && Math.abs(vv.scale - 1) > 0.05) {
        backdrop.style.removeProperty("--lm-vv-top");
        backdrop.style.removeProperty("--lm-vv-height");
        setKeyboardOpen(false);
        return;
      }
      backdrop.style.setProperty("--lm-vv-top", `${Math.max(0, Math.round(vv.offsetTop))}px`);
      backdrop.style.setProperty("--lm-vv-height", `${Math.max(240, Math.round(vv.height))}px`);
      setKeyboardOpen(window.innerHeight - vv.height > 120 || (vv.width <= 600 && vv.height < 500));
    };
    syncViewport();
    vv.addEventListener("resize", syncViewport);
    vv.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);
    return () => {
      vv.removeEventListener("resize", syncViewport);
      vv.removeEventListener("scroll", syncViewport);
      window.removeEventListener("resize", syncViewport);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("lm-modal-open");
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [
        ...dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]),input:not([disabled]),textarea:not([disabled]),a[href]",
        ),
      ].filter((node) => node.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = Boolean(active && dialogRef.current.contains(active));
      if (!inside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && (active === first || !focusable.includes(active!))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("lm-modal-open");
      restoreAuthFocus(returnFocusTo);
    };
  }, [requestClose, returnFocusTo]);

  return (
    <div
      ref={backdropRef}
      className={styles.backdrop}
      data-closing={closing ? "true" : undefined}
      data-keyboard={keyboardOpen ? "true" : undefined}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        className={styles.auth}
        data-closing={closing ? "true" : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="authHeading"
        onAnimationEnd={(event) => {
          if (closing && event.target === event.currentTarget) finishClose();
        }}
      >
        <AuthArt />
        <AuthFlow view={view} next={next} />
        <button
          ref={closeRef}
          type="button"
          className={styles.authClose}
          disabled={closing}
          onClick={requestClose}
          {...uiLabel("关闭", "Close")}
        >
          ×
        </button>
      </div>
    </div>
  );
}
