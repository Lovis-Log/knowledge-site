import { openAncestorFolds } from "./open-folds";
import { fixedTopChromeOffset } from "./reading-scroll";

export type SavedPosition = {
  view: string;
  path: number[];
  signature: number;
  offset: number;
  observedAt: number;
  resume?: number;
  chromeOffset?: number;
};

const LEAF_BLOCK_SELECTOR =
  "p,li,h2,h3,h4,h5,h6,pre,table,.fold-proof-btn,.katex-display,figure,.ielts-card,.code-block,.table-wrap,.study-scene";
const CONTAINER_BLOCK_SELECTOR = ".math-item-card,blockquote";
const IGNORED_OVERLAY_SELECTOR =
  "[data-card-favorite-host],[data-highlight-ignore],.reading-annotation-marks,.site-header,.reader-mobile-bar";

function signature(element: Element) {
  let hash = 0;
  for (const c of element.tagName + (element.textContent ?? "").slice(0, 96))
    hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  return hash;
}

function visibleView(article: Element): HTMLElement | null {
  return (
    Array.from(article.querySelectorAll<HTMLElement>("[data-highlight-view]")).find(
      (el) => typeof el.getClientRects !== "function" || el.getClientRects().length > 0,
    ) ?? null
  );
}

function hitElementsAt(x: number, y: number): Element[] {
  if (typeof document.elementsFromPoint === "function") {
    return document.elementsFromPoint(x, y);
  }
  const single = document.elementFromPoint?.(x, y);
  return single ? [single] : [];
}

function buildSavedPosition(
  block: Element,
  view: HTMLElement,
  observedAt: number,
  resume: number | undefined,
  chromeOffset: number,
): SavedPosition {
  const path: number[] = [];
  for (let el = block; el !== view; el = el.parentElement!) {
    path.unshift(Array.prototype.indexOf.call(el.parentElement!.children, el));
  }
  const position: SavedPosition = {
    view: view.dataset.highlightView!,
    path,
    signature: signature(block),
    offset: block.getBoundingClientRect().top,
    observedAt,
    chromeOffset,
  };
  if (typeof resume === "number" && Number.isFinite(resume)) {
    position.resume = resume;
  }
  return position;
}

// Only examine elements under the reading line. Measuring the preceding
// offscreen blocks would defeat content-visibility on long chapters.
export function capturePosition(
  article: Element,
  observedAt: number,
  resume?: number,
): SavedPosition | null {
  const activeView = visibleView(article);
  const bounds = (activeView ?? article).getBoundingClientRect();
  if (bounds.width <= 0) return null;
  const chromeBottom = fixedTopChromeOffset();
  const clampX = (raw: number) => Math.min(window.innerWidth - 1, Math.max(0, raw));
  const probeXs = [
    clampX(bounds.left + bounds.width / 2),
    clampX(bounds.left + Math.min(bounds.width * 0.25, 120)),
  ];
  const probeYs = [
    chromeBottom + 18,
    chromeBottom + 56,
    chromeBottom + 112,
    chromeBottom + 184,
    chromeBottom + 272,
  ];

  let fallback: { block: Element; view: HTMLElement } | null = null;

  for (const y of probeYs) {
    if (y >= window.innerHeight) break;
    for (const x of probeXs) {
      for (const hit of hitElementsAt(x, y)) {
        if (!article.contains(hit) || hit.closest(IGNORED_OVERLAY_SELECTOR)) continue;
        const leaf = hit.closest(LEAF_BLOCK_SELECTOR);
        if (leaf) {
          const view = leaf.closest<HTMLElement>("[data-highlight-view]");
          if (view && article.contains(view)) {
            return buildSavedPosition(leaf, view, observedAt, resume, chromeBottom);
          }
        }
        if (!fallback) {
          const container = hit.closest(CONTAINER_BLOCK_SELECTOR);
          const view = container?.closest<HTMLElement>("[data-highlight-view]");
          if (container && view && article.contains(view)) {
            fallback = { block: container, view };
          }
        }
      }
    }
  }

  return fallback
    ? buildSavedPosition(fallback.block, fallback.view, observedAt, resume, chromeBottom)
    : null;
}

export function positionKey(account: string, book: string, chapter: string) {
  return "lovismind:position:" + JSON.stringify([account, book, chapter]);
}

export function readSavedPosition(key: string): SavedPosition | null {
  try {
    const pos = JSON.parse(localStorage.getItem(key) ?? "null") as SavedPosition | null;
    if (
      !pos ||
      typeof pos !== "object" ||
      typeof pos.view !== "string" ||
      !Array.isArray(pos.path) ||
      typeof pos.signature !== "number" ||
      !Number.isFinite(pos.offset) ||
      typeof pos.observedAt !== "number"
    ) {
      return null;
    }
    return pos;
  } catch {
    return null;
  }
}

export function positionMatchesEntry(
  pos: SavedPosition,
  timestamp: number,
  resume?: number,
): boolean {
  if (pos.observedAt === timestamp) return true;
  // Server clamps observed_at to Math.min(clientObservedAt, serverNow).
  // When a device clock runs ahead of the server, the server stores a smaller
  // observedAt while preserving the exact resume value submitted by this device.
  if (
    typeof pos.resume === "number" &&
    Number.isFinite(pos.resume) &&
    typeof resume === "number" &&
    Number.isFinite(resume) &&
    timestamp > 0 &&
    timestamp <= pos.observedAt &&
    Math.abs(pos.resume - resume) < 1e-4
  ) {
    return true;
  }
  return false;
}

export function positionResolver(
  article: Element,
  key: string,
  timestamp: number,
  resume?: number,
  preloaded?: SavedPosition | null,
) {
  try {
    const candidates = [preloaded ?? null, readSavedPosition(key)].filter(
      (item): item is SavedPosition => item !== null,
    );
    const pos = candidates.find((item) => positionMatchesEntry(item, timestamp, resume));
    if (!pos) return null;
    const view = Array.from(article.querySelectorAll<HTMLElement>("[data-highlight-view]"))
      .find(el => el.dataset.highlightView === pos.view && (typeof el.getClientRects !== "function" || el.getClientRects().length > 0));
    if (!view) return null;
    let block: Element | undefined = view;
    for (const index of pos.path) {
      block = block?.children[index];
      if (!block) return null;
    }
    if (signature(block) !== pos.signature) return null;
    // A heading should restore its outer answers without opening its own answer.
    const target = block.matches(".fold-proof-btn") ? block.closest(".fold-proof")?.parentElement : block;
    if (target) openAncestorFolds(target);
    const resolvedBlock = block;
    return () => {
      if (!resolvedBlock.isConnected) return null;
      const rect = resolvedBlock.getBoundingClientRect();
      const currentChrome = fixedTopChromeOffset();
      const adjustedOffset =
        typeof pos.chromeOffset === "number" && Number.isFinite(pos.chromeOffset)
          ? pos.offset + (currentChrome - pos.chromeOffset)
          : pos.offset;
      const minVisibleBottom = currentChrome > 0 ? currentChrome + 16 : 100;
      const maxTop = Math.max(currentChrome + 16, window.innerHeight * 0.6);
      const top = Math.min(maxTop, Math.max(minVisibleBottom - rect.height, adjustedOffset));
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      return Math.max(0, Math.min(window.scrollY + rect.top - top, maxScroll));
    };
  } catch { return null; }
}
