import { openAncestorFolds } from "./campus-folds";

type Position = {
  view: string;
  path: number[];
  signature: number;
  offset: number;
  observedAt: number;
};

function signature(element: Element) {
  let hash = 0;
  for (const c of element.tagName + (element.textContent ?? "").slice(0, 96))
    hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  return hash;
}

// Only examine elements under the reading line. Measuring the preceding
// offscreen blocks would defeat content-visibility on long chapters.
export function capturePosition(article: Element, observedAt: number): Position | null {
  const bounds = article.getBoundingClientRect();
  const x = Math.min(innerWidth - 1, Math.max(0, bounds.left + bounds.width / 2));
  for (const y of [120, 160, 220, 300]) {
    if (y >= innerHeight) break;
    const block = document.elementFromPoint?.(x, y)?.closest(
      "p,li,h2,h3,h4,pre,table,.fold-proof-btn,.katex-display,.math-item-card,blockquote,figure");
    const view = block?.closest<HTMLElement>("[data-highlight-view]");
    if (!block || !view || !article.contains(view)) continue;
    const path: number[] = [];
    for (let el = block; el !== view; el = el.parentElement!)
      path.unshift(Array.prototype.indexOf.call(el.parentElement!.children, el));
    return { view: view.dataset.highlightView!, path, signature: signature(block),
      offset: block.getBoundingClientRect().top, observedAt };
  }
  return null;
}

export function positionKey(account: string, book: string, chapter: string) {
  return "lovismind:position:" + JSON.stringify([account, book, chapter]);
}

export function positionResolver(article: Element, key: string, timestamp: number) {
  try {
    const pos: Position = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!pos || pos.observedAt !== timestamp || !Number.isFinite(pos.offset)) return null;
    const view = Array.from(article.querySelectorAll<HTMLElement>("[data-highlight-view]"))
      .find(el => el.dataset.highlightView === pos.view && el.getClientRects().length);
    if (!view) return null;
    const block = pos.path.reduce<Element>((el, i) => el.children[i], view);
    if (!block || signature(block) !== pos.signature) return null;
    // A heading should restore its outer answers without opening its own answer.
    const target = block.matches(".fold-proof-btn") ? block.closest(".fold-proof")?.parentElement : block;
    if (target) openAncestorFolds(target);
    return () => {
      if (!block.isConnected) return null;
      const rect = block.getBoundingClientRect();
      const top = Math.min(innerHeight * 0.6, Math.max(100 - rect.height, pos.offset));
      return Math.max(0, Math.min(scrollY + rect.top - top, document.documentElement.scrollHeight - innerHeight));
    };
  } catch { return null; }
}
