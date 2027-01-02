"use client";

import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import styles from "./fast-tooltip.module.css";

const COLD_DELAY = 140;
const WARM_DELAY = 50;
const WARM_WINDOW = 400;
const FOCUSABLE = "a,button,input,summary";
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

let lastHideAt = -Infinity;
let hideActive: (() => void) | null = null;
let activeFocusOwner: Element | null = null;

type TriggerProps = { ref?: Ref<HTMLElement> };

/**
 * Instant desktop tooltip for truncated text. Hover only fires on fine
 * pointers; keyboard focus works via `:focus-visible`. The box portals into
 * the nearest open `<dialog>` (top layer) so it renders above modal backdrops.
 */
export function FastTooltip({
  zh,
  en,
  children,
}: {
  zh: string;
  en?: string;
  children: ReactElement;
}) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const openRef = useRef(false);
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const [posTick, setPosTick] = useState(0);

  const hide = useCallback(() => {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!openRef.current) return;
    openRef.current = false;
    lastHideAt = performance.now();
    if (hideActive === hide) {
      hideActive = null;
      activeFocusOwner = null;
    }
    setOpen(false);
    setStyle(null);
  }, []);

  const showNow = useCallback((focusOwner?: Element | null) => {
    const el = triggerRef.current;
    if (!el) return;
    if (focusOwner && activeFocusOwner === focusOwner) return;
    if (el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) return;
    const english = document.documentElement.dataset.uiLang === "en";
    const resolved = english ? (en || zh) : (zh || en || "");
    if (!resolved) return;
    const nextHost = el.closest("dialog") ?? document.body;
    // Ignore duplicate activation on an already-open tooltip so style isn't wiped.
    if (openRef.current && hideActive === hide) {
      setText(resolved);
      setHost(nextHost);
      setPosTick((v) => v + 1);
      return;
    }
    if (hideActive && hideActive !== hide) hideActive();
    hideActive = hide;
    activeFocusOwner = focusOwner ?? null;
    setText(resolved);
    setHost(nextHost);
    openRef.current = true;
    setStyle(null);
    setOpen(true);
    setPosTick((v) => v + 1);
  }, [en, hide, zh]);

  const schedule = useCallback((focusOwner?: Element | null) => {
    if (timerRef.current != null) window.clearTimeout(timerRef.current);
    const delay = performance.now() - lastHideAt < WARM_WINDOW ? WARM_DELAY : COLD_DELAY;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      showNow(focusOwner);
    }, delay);
  }, [showNow]);

  const setTrigger = useCallback((node: HTMLElement | null) => {
    triggerRef.current = node;
  }, []);

  // Trigger events: desktop hover and keyboard focus-visible only.
  useEffect(() => {
    const el = triggerRef.current;
    if (!el) return;
    const canHover = () => window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
    const ownsFocus = el.matches(FOCUSABLE) || Boolean(el.querySelector(FOCUSABLE));
    const focusHost = ownsFocus ? el : el.closest<HTMLElement>(FOCUSABLE);

    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !canHover()) return;
      schedule(null);
    };
    const onPointerLeave = () => hide();
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const control = target?.closest(FOCUSABLE) ?? focusHost ?? el;
      if (control.matches(":focus-visible")) schedule(ownsFocus ? null : focusHost);
    };
    const onFocusOut = () => hide();
    const onDismiss = () => hide();

    el.addEventListener("pointerenter", onPointerEnter);
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("pointerdown", onDismiss);
    el.addEventListener("click", onDismiss);
    focusHost?.addEventListener("focusin", onFocusIn);
    focusHost?.addEventListener("focusout", onFocusOut);
    return () => {
      el.removeEventListener("pointerenter", onPointerEnter);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("pointerdown", onDismiss);
      el.removeEventListener("click", onDismiss);
      focusHost?.removeEventListener("focusin", onFocusIn);
      focusHost?.removeEventListener("focusout", onFocusOut);
      if (timerRef.current != null) window.clearTimeout(timerRef.current);
      if (hideActive === hide) {
        hideActive = null;
        activeFocusOwner = null;
      }
    };
  }, [hide, schedule]); // reattach when ref target mounts (children element identity is stable per render)

  // Global dismiss + aria-describedby wiring while visible.
  useEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    let control: Element | null = null;
    let previous: string | null = null;
    if (el) {
      control = el.matches(FOCUSABLE) ? el : (el.querySelector(FOCUSABLE) ?? el.closest(FOCUSABLE));
      if (control) {
        previous = control.getAttribute("aria-describedby");
        control.setAttribute(
          "aria-describedby",
          previous ? `${previous} ${tooltipId}` : tooltipId,
        );
      }
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    const onScroll = () => hide();
    const onResize = () => hide();
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointerdown", onScroll, true);
    window.addEventListener("blur", onResize);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerdown", onScroll, true);
      window.removeEventListener("blur", onResize);
      if (control) {
        if (previous) control.setAttribute("aria-describedby", previous);
        else control.removeAttribute("aria-describedby");
      }
    };
  }, [hide, open, tooltipId]);

  // Position after the tooltip box exists: clamp to viewport and flip above if needed.
  useClientLayoutEffect(() => {
    if (!open || !tipRef.current || !triggerRef.current) return;
    const tip = tipRef.current;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const gap = 8;
    const pad = 8;
    let top = rect.bottom + gap;
    if (top + height > window.innerHeight - pad) {
      const above = rect.top - height - gap;
      top = above >= pad ? above : Math.max(pad, window.innerHeight - height - pad);
    }
    const maxLeft = Math.max(pad, window.innerWidth - width - pad);
    const left = Math.min(Math.max(pad, rect.left), maxLeft);
    setStyle({ top, left });
  }, [open, text, host, posTick]);

  if (!children) return null;
  const trigger = cloneElement(children as ReactElement<TriggerProps>, { ref: setTrigger });

  return (
    <>
      {trigger}
      {open && host
        ? createPortal(
            <div
              ref={tipRef}
              id={tooltipId}
              role="tooltip"
              className={styles.tip}
              style={style ?? { top: 0, left: 0, visibility: "hidden" }}
            >
              {text}
            </div>,
            host,
          )
        : null}
    </>
  );
}
