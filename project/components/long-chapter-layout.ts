"use client";

import { useEffect, type RefObject } from "react";

const largeChapterElements = 12_000;
const blocksPerFrame = 16;
const blockHeight = "--reading-block-height";
const prepared = "data-reading-blocks-prepared";
const sized = "data-reading-block-sized";
const measuring = "data-reading-block-measuring";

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
    let nextBlock = 0;
    let width = article.clientWidth;

    function measure(blocksToMeasure: HTMLElement[]) {
      const heights = blocksToMeasure.map((block) => {
        const style = getComputedStyle(block);
        return block.getBoundingClientRect().height -
          parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) -
          parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth);
      });
      for (const [i, block] of blocksToMeasure.entries()) {
        const height = heights[i];
        if (height > 0) {
          block.setAttribute(sized, "");
          block.style.setProperty(blockHeight, `${height}px`);
        }
        block.removeAttribute(measuring);
      }
    }

    const prepare = () => {
      frame = 0;
      if (!article.hasAttribute(prepared)) {
        // Seed exact heights for deep links and saved progress on chapter load.
        measure(blocks);
        article.setAttribute(prepared, "");
        return;
      }

      // Keep other offscreen blocks skipped while refreshing their heights.
      // Visible content reflows normally as soon as the preference changes.
      const batch = blocks.slice(nextBlock, nextBlock + blocksPerFrame);
      for (const block of batch) block.setAttribute(measuring, "");
      measure(batch);
      nextBlock += batch.length;
      if (nextBlock < blocks.length) frame = requestAnimationFrame(prepare);
    };

    function schedule() {
      if (!active) return;
      nextBlock = 0;
      if (!frame) frame = requestAnimationFrame(prepare);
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
    // A lazy illustration changes its own block, not every formula in the chapter.
    const imageLoaded = (event: Event) => {
      if (!(event.target instanceof HTMLImageElement)) return;
      const block = event.target.closest<HTMLElement>(".prose > :is(p, blockquote)");
      if (!block || !article.hasAttribute(prepared)) return;
      block.setAttribute(measuring, "");
      measure([block]);
    };
    article.addEventListener("load", imageLoaded, true);
    void document.fonts.ready.then(schedule);

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      settings.disconnect();
      article.removeEventListener("load", imageLoaded, true);
      article.removeAttribute(prepared);
      for (const block of blocks) {
        block.removeAttribute(sized);
        block.style.removeProperty(blockHeight);
      }
    };
  }, [root, book, chapter]);
}
