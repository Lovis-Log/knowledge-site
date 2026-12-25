"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { smartScroll } from "@/lib/reading-scroll";
import { uiLabel } from "@/lib/ui-language";
import styles from "./back-to-top.module.css";

const SHOW_THRESHOLD = 300;

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const frameRef = useRef(0);

  useEffect(() => {
    const update = () => {
      frameRef.current = 0;
      setVisible(window.scrollY > SHOW_THRESHOLD);
    };
    const onScroll = () => {
      if (frameRef.current) return;
      frameRef.current = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const handleClick = useCallback(() => {
    if (document.querySelector(".reading-main")) {
      smartScroll(() => 0);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }, []);

  return (
    <button
      type="button"
      className={styles.button}
      data-visible={visible ? "true" : "false"}
      tabIndex={visible ? undefined : -1}
      aria-hidden={!visible}
      onClick={handleClick}
      {...uiLabel("回到顶部", "Back to top")}
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5" />
        <path d="m5.5 11.5 6.5-6.5 6.5 6.5" />
      </svg>
    </button>
  );
}
