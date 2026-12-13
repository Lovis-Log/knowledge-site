import { drawMathHighlights, type MathHighlightLayers } from "@/lib/highlight-geometry";

// The live editor draws its own line selections. For ordinary DOM selection in
// quotes, saved notes and previews, reuse the reader's measured KaTeX bands.
export function trackAnnotationSelection(panel: HTMLElement) {
  const layers: MathHighlightLayers = new Map();
  let frame = 0;
  function paint() {
    const selection = document.getSelection();
    const fragments: Range[] = [];
    if (selection?.rangeCount && !selection.isCollapsed && panel.contains(selection.anchorNode) &&
        !selection.anchorNode?.parentElement?.closest(".cm-editor")) {
      const range = selection.getRangeAt(0);
      for (const formula of panel.querySelectorAll(".katex-html")) {
        if (formula.closest(".cm-editor") || !range.intersectsNode(formula)) continue;
        const walker = document.createTreeWalker(formula, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node instanceof Text; node = walker.nextNode()) {
          if (!range.intersectsNode(node) || !node.data.trim() || node.parentElement?.closest(".vlist-s")) continue;
          const part = new Range();
          part.setStart(node, node === range.startContainer ? range.startOffset : 0);
          part.setEnd(node, node === range.endContainer ? range.endOffset : node.length);
          if (!part.collapsed) fragments.push(part);
        }
      }
    }
    drawMathHighlights(layers, fragments.length ? [fragments] : [], "preview");
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(panel);
  document.addEventListener("selectionchange", schedule);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("selectionchange", schedule);
    observer.disconnect();
    drawMathHighlights(layers, [], "preview");
  };
}
