"use client";

import { useEffect, type RefObject } from "react";

const largeChapterElements = 12_000;
const blockSelector =
  ".prose > :is(blockquote, p, ul, ol, .katex-display, .table-wrap, .code-block, .math-item-card, .fold-proof)";
const blockHeight = "--reading-block-height";
const prepared = "data-reading-blocks-prepared";
const sized = "data-reading-block-sized";

export function useLongChapterLayout(root: RefObject<HTMLDivElement | null>, book: string, chapter: string) {
  useEffect(() => {
    const article = root.current;
    if (!article || !CSS.supports("content-visibility", "auto") ||
        article.getElementsByTagName("*").length < largeChapterElements) return;

    const blocks = [...article.querySelectorAll<HTMLElement>(blockSelector)];
    if (!blocks.length) return;

    let active = true;
    let frame = 0;

    function seedUnsized() {
      frame = 0;
      if (!active) return;
      const unsized = blocks.filter((block) => !block.hasAttribute(sized));
      if (!unsized.length) {
        if (!article!.hasAttribute(prepared)) article!.setAttribute(prepared, "");
        return;
      }
      // Read all layout boxes in one pass before writing styles to avoid layout thrashing.
      // Combined with `contain-intrinsic-block-size: auto <height>`, the browser remembers
      // each block's actual height automatically whenever it renders (including after resize
      // or font-size changes), eliminating multi-frame offscreen re-measurement tremors.
      const heights = unsized.map((block) => {
        const rectHeight = block.getBoundingClientRect().height;
        if (rectHeight <= 0) return 0;
        const style = getComputedStyle(block);
        return Math.max(
          0,
          rectHeight -
            parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) -
            parseFloat(style.borderTopWidth) - parseFloat(style.borderBottomWidth),
        );
      });
      for (const [i, block] of unsized.entries()) {
        const height = heights[i];
        if (height > 0) {
          block.setAttribute(sized, "");
          block.style.setProperty(blockHeight, `${Math.round(height)}px`);
        }
      }
      if (!article!.hasAttribute(prepared)) article!.setAttribute(prepared, "");
    }

    function scheduleSeed() {
      if (!active || frame) return;
      frame = requestAnimationFrame(seedUnsized);
    }

    // Seed immediately on the first animation frame after paint so offscreen blocks
    // are virtualized before any window resize or scroll interaction.
    scheduleSeed();

    // Switching bilingual language or translation view reveals a previously display:none
    // block tree whose blocks were not yet measured; seed only those newly visible blocks.
    const viewObserver = new MutationObserver(scheduleSeed);
    viewObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-lang", "data-reading-view"],
    });

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      viewObserver.disconnect();
      article.removeAttribute(prepared);
      for (const block of blocks) {
        block.removeAttribute(sized);
        block.style.removeProperty(blockHeight);
      }
    };
  }, [root, book, chapter]);
}
