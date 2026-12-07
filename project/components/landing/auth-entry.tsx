"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { UiText } from "@/components/ui-text";
import type { AuthModal } from "./auth-modal";
import { restoreAuthFocus } from "./library-entry";
import styles from "./landing-redesign.module.css";

const loadAuthModal = () => import("./auth-modal").then(({ AuthModal }) => AuthModal);

export function LandingAuth({ loadModal = loadAuthModal, ...props }: ComponentProps<typeof AuthModal> & {
  loadModal?: typeof loadAuthModal;
}) {
  const [Modal, setModal] = useState<typeof AuthModal | null>(null);
  const [failed, setFailed] = useState(false);
  const { view, next, onClose, returnFocusTo } = props;
  const close = () => {
    onClose();
    restoreAuthFocus(returnFocusTo);
  };

  useEffect(() => {
    let live = true;
    void loadModal().then(
      (loaded) => { if (live) setModal(() => loaded); },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [loadModal]);

  useEffect(() => {
    if (Modal) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        restoreAuthFocus(returnFocusTo);
      }
    }
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [Modal, onClose, returnFocusTo]);

  if (Modal) return <Modal {...props} />;
  const href = `/${view}/${next ? "?next=" + encodeURIComponent(next) : ""}`;
  return <div className={styles.authFallback}>
    <span role="status">{failed
      ? <UiText zh="账号窗口加载失败" en="The account form could not load" />
      : <UiText zh="正在打开账号窗口…" en="Opening account form…" />}</span>
    <a href={href}><UiText zh="直接打开页面" en="Open the page directly" /></a>
    <button type="button" onClick={close}><UiText zh="关闭" en="Close" /></button>
  </div>;
}
