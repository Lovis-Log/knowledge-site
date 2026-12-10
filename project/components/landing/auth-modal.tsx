"use client";

import { useEffect, useRef } from "react";
import { uiLabel } from "@/lib/ui-language";
import styles from "./landing.module.css";
import { restoreAuthFocus } from "./library-entry";
import { AuthArt, AuthFlow, type AuthView } from "./auth-flow";

export type { AuthView } from "./auth-flow";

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
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.documentElement.classList.add("lm-modal-open");
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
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
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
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
  }, [onClose, returnFocusTo]);

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={styles.auth}
        role="dialog"
        aria-modal="true"
        aria-labelledby="authHeading"
      >
        <AuthArt />
        <AuthFlow view={view} next={next} />
        <button
          ref={closeRef}
          type="button"
          className={styles.authClose}
          onClick={onClose}
          {...uiLabel("关闭", "Close")}
        >
          ×
        </button>
      </div>
    </div>
  );
}
