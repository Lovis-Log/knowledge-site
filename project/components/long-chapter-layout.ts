"use client";

import { useEffect, type RefObject } from "react";

const largeChapterElements = 3_000;
const longChapterAttr = "data-long-chapter";

/**
 * Most long chapters already emit `data-long-chapter` in static HTML so CSS
 * `content-visibility: auto` skips offscreen subtrees on byte 0 without a
 * blocking JS measurement pass. This fallback handles shorter Markdown files
 * whose expanded math/DOM still crosses the element threshold.
 */
export function useLongChapterLayout(root: RefObject<HTMLDivElement | null>, book: string, chapter: string) {
  useEffect(() => {
    const article = root.current;
    if (!article || article.hasAttribute(longChapterAttr)) return;
    if (typeof CSS === "undefined" || !CSS.supports("content-visibility", "auto")) return;
    if (article.getElementsByTagName("*").length < largeChapterElements) return;

    article.setAttribute(longChapterAttr, "");
    return () => {
      article.removeAttribute(longChapterAttr);
    };
  }, [root, book, chapter]);
}
