export const FOLD_OPEN_EVENT = "lovismind:fold-open";

/**
 * Expands any closed `.fold-proof` ancestors of `node` (used for programmatic
 * jumps such as annotations, favorites, or deep-link hashes).
 */
export function openAncestorFolds(node: Node | null): boolean {
  if (!node) return false;
  let el: Element | null = node instanceof Element ? node : node.parentElement;
  let opened = false;
  while (el) {
    const fold = el.closest<HTMLElement>(".fold-proof");
    if (!fold) break;
    if (fold.dataset.open !== "true") {
      fold.dataset.open = "true";
      fold.dispatchEvent(new CustomEvent(FOLD_OPEN_EVENT, { bubbles: true }));
      opened = true;
    }
    el = fold.parentElement;
  }
  return opened;
}
