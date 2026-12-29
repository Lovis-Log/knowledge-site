"use client";

import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import {
  fixedTopChromeOffset,
  isReadingJumping,
  READING_JUMP_DONE_EVENT,
  revealAnchorTarget,
  smartScrollToElement,
} from "@/lib/reading-scroll";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { activeHeadingIndex } from "@/lib/active-heading";
import type { TocItem } from "@/lib/toc";

export function TableOfContents({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState("");
  const lockedId = useRef<string | null>(null);
  const updateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!headings.length) return;

    let frame = 0;
    let resizeTimer = 0;
    let visible: HTMLElement[] = [];
    let cursor = -1;
    let threshold = 128;
    const passed = (index: number) => visible[index].getBoundingClientRect().top <= threshold;

    const refreshVisible = () => {
      // Check visibility at the 1–3 top-level `.prose` language/view containers
      // instead of calling `getClientRects()` on every heading: calling layout
      // APIs on headings nested inside `[data-long-chapter] .math-item-card`
      // forces Chromium to un-skip offscreen `content-visibility: auto` subtrees.
      const proseVisibility = new Map<Element, boolean>();
      visible = headings.filter((heading) => {
        const container = heading.closest(".prose");
        if (!container) return heading.getClientRects().length > 0;
        let shown = proseVisibility.get(container);
        if (shown === undefined) {
          shown = container.getClientRects().length > 0;
          proseVisibility.set(container, shown);
        }
        return shown;
      });
    };

    const update = () => {
      frame = 0;
      if (lockedId.current || isReadingJumping()) return;
      if (!visible.length) return;

      threshold = Math.max(128, fixedTopChromeOffset() + 28);
      cursor = activeHeadingIndex(visible.length, cursor, passed);
      const next = visible[cursor].id;
      setActiveId((prev) => (prev === next ? prev : next));
    };

    updateRef.current = update;

    const onScroll = () => {
      if (lockedId.current || isReadingJumping()) return;
      if (!frame) frame = requestAnimationFrame(update);
    };

    const onResize = () => {
      // Heading visibility only changes with language or reading view (handled
      // by MutationObserver); calling getClientRects() across all headings on
      // every layout resize forces offscreen content-visibility subtrees open.
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(onScroll, 90);
    };

    const onJumpDone = () => {
      if (lockedId.current) return;
      if (!frame) frame = requestAnimationFrame(update);
    };

    const onHashChange = () => {
      const raw = window.location.hash.slice(1);
      if (!raw) return;
      let id = raw;
      try { id = decodeURIComponent(raw); } catch { return; }
      const target = document.getElementById(id);
      if (!target || !headings.includes(target)) return;
      lockedId.current = id;
      setActiveId(id);
      revealAnchorTarget(target);
      smartScrollToElement(target, {
        settle: true,
        onDone(cancelled) {
          if (lockedId.current === id) lockedId.current = null;
          if (cancelled) updateRef.current?.();
        },
      });
    };

    refreshVisible();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    const layout = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
    const main = document.querySelector(".reading-main");
    if (main) layout?.observe(main);
    window.addEventListener(READING_JUMP_DONE_EVENT, onJumpDone);
    window.addEventListener("hashchange", onHashChange);

    const observer = new MutationObserver(() => {
      refreshVisible();
      onScroll();
    });
    // Switching the translation view hides one set of headings and reveals another.
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang", "data-reading-view"] });

    return () => {
      updateRef.current = null;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener(READING_JUMP_DONE_EVENT, onJumpDone);
      window.removeEventListener("hashchange", onHashChange);
      layout?.disconnect();
      observer.disconnect();
      window.clearTimeout(resizeTimer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  function onItemClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const hash = `#${id}`;
    if (window.location.hash !== hash) {
      history.pushState(history.state, "", hash);
    }
    lockedId.current = id;
    setActiveId(id);
    revealAnchorTarget(target);
    smartScrollToElement(target, {
      settle: true,
      onDone(cancelled) {
        if (lockedId.current === id) lockedId.current = null;
        if (cancelled) updateRef.current?.();
      },
    });
  }

  if (!items.length) return null;

  return (
    <nav className="toc" {...uiLabel("篇内目录")}>
      <p className="toc__title"><UiText zh="本篇目录" /></p>
      <ul className="toc__list">
        {items.map((item) => (
          <li key={item.id} className={`toc__item toc__item--h${item.depth}`}>
            <a
              href={`#${item.id}`}
              aria-label={item.text}
              className={activeId === item.id ? "toc__link is-active" : "toc__link"}
              onClick={(event) => onItemClick(event, item.id)}
              dangerouslySetInnerHTML={{ __html: item.html }}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
