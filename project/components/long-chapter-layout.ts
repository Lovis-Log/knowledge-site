"use client";

import { useEffect, type RefObject } from "react";

const largeChapterElements = 12_000;
const blockHeight = "--reading-block-height";
const prepared = "data-reading-blocks-prepared";
const sized = "data-reading-block-sized";

export function useLongChapterLayout(root: RefObject<HTMLDivElement | null>, book: string, chapter: string) {
  useEffect(() => {
    const article = root.current;
    if (!article || !CSS.supports("content-visibility", "auto") ||
        article.getElementsByTagName("*").length < largeChapterElements) return;

    const blocks = [...article.querySelectorAll<HTMLElement>(
      ".prose > :is(blockquote, p, .katex-display)",
    )];
    if (!blocks.length) return;

    let active = true;
    let frame = 0;
    let width = article.clientWidth;

    const prepare = () => {
      frame = 0;
      article.removeAttribute(prepared);
      // Keep offscreen blocks at their normal height so chapter anchors and
      // percentage-based reading positions still map to the same content.
      const heights = blocks.map((block) => {
        const style = getComputedStyle(block);
        return block.getBoundingClientRect().height -
          parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) -
          parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
      });
      for (const [i, block] of blocks.entries()) {
        const height = heights[i];
        block.toggleAttribute(sized, height > 0);
        if (height > 0) block.style.setProperty(blockHeight, `${height}px`);
        else block.style.removeProperty(blockHeight);
      }
      article.setAttribute(prepared, "");
    };

    function schedule() {
      if (active && !frame) frame = requestAnimationFrame(prepare);
    }

    const resize = new ResizeObserver(() => {
      if (article.clientWidth === width) return;
      width = article.clientWidth;
      schedule();
    });
    resize.observe(article);

    const settings = new MutationObserver(schedule);
    settings.observe(document.documentElement, {
      attributes: true, attributeFilter: ["data-font-size", "data-lang", "data-reading-view"],
    });
    article.addEventListener("load", schedule, true);
    void document.fonts.ready.then(schedule);

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      settings.disconnect();
      article.removeEventListener("load", schedule, true);
      article.removeAttribute(prepared);
      for (const block of blocks) {
        block.removeAttribute(sized);
        block.style.removeProperty(blockHeight);
      }
    };
  }, [root, book, chapter]);
}
