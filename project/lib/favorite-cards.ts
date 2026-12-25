/**
 * Shared pure domain definitions, scope allowlist, reusable template metadata,
 * and validation helpers for knowledge card favorites.
 *
 * Strictly free of DOM, React, and Cloudflare Worker globals so it compiles
 * cleanly under both `tsconfig.build.json` and `backend/tsconfig.json`.
 */

export const CARD_FAVORITE_BOOKS = [
  "campus-mathematical-analysis",
  "campus-linear-algebra-analytic-geometry",
  "campus-basic-physics",
  "campus-discrete-mathematics",
  "campus-cpp-programming",
] as const;

export const CARD_FAVORITE_EXCLUDED_BOOKS = [
  "campus-engineering-drawing",
] as const;

export type CardFavoriteBook = (typeof CARD_FAVORITE_BOOKS)[number];

const enabledBookSet: ReadonlySet<string> = new Set(CARD_FAVORITE_BOOKS);
const excludedBookSet: ReadonlySet<string> = new Set(CARD_FAVORITE_EXCLUDED_BOOKS);

export function isCardFavoriteBook(book: string): boolean {
  return enabledBookSet.has(book) && !excludedBookSet.has(book);
}

export const FAVORITE_CARD_KINDS = [
  "example",
  "property",
  "theorem",
  "key",
  "pitfall",
  "pattern",
  "expression",
  "card",
] as const;

export type FavoriteCardKind = (typeof FAVORITE_CARD_KINDS)[number];

const validKindSet: ReadonlySet<string> = new Set(FAVORITE_CARD_KINDS);

export const FAVORITE_CARD_KIND_LABELS: Record<FavoriteCardKind, { zh: string; en: string }> = {
  example: { zh: "例题", en: "Example" },
  property: { zh: "性质", en: "Property" },
  theorem: { zh: "定理", en: "Theorem" },
  key: { zh: "关键结论", en: "Key takeaway" },
  pitfall: { zh: "易错点", en: "Pitfall" },
  pattern: { zh: "设计模式", en: "Pattern" },
  expression: { zh: "地道表达", en: "Expression" },
  card: { zh: "知识卡片", en: "Knowledge card" },
};

export const CARD_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,119}$/;
export const CARD_TITLE_MAX = 200;
export const CARD_EXCERPT_MAX = 400;

export interface FavoriteCardPayload {
  book: string;
  chapter: string;
  cardKey: string;
  cardTitle: string;
  cardKind: FavoriteCardKind;
  excerpt: string;
}

export interface FavoriteCardItem extends FavoriteCardPayload {
  createdAt: number;
  href: string | null;
  chapterTitle: { zh: string; en: string } | null;
  available: boolean;
}

export interface CardTemplateProfile {
  id: string;
  selector: string;
  defaultKind: FavoriteCardKind;
  headSelector: string;
  badgeSelector: string;
  foldSelector: string;
  foldButtonSelector: string;
}

/**
 * Reusable template profile aligned with module 4.3 & 5.5.
 * Currently active for the five campus courses; extending to AI Era or English
 * News later only requires registering their book slugs and profile mapping.
 */
export const CAMPUS_CARD_TEMPLATE: CardTemplateProfile = {
  id: "campus-stem",
  selector: '.math-item-card, blockquote.em-key, blockquote[data-note-emphasis="key"]',
  defaultKind: "card",
  headSelector: ":scope > .math-item-head",
  badgeSelector: ".math-item-badge",
  foldSelector: ".fold-proof",
  foldButtonSelector: ".fold-proof-btn",
};

export function cardTemplateForBook(book: string): CardTemplateProfile | null {
  if (!isCardFavoriteBook(book)) return null;
  return CAMPUS_CARD_TEMPLATE;
}

export function isValidCardKey(value: unknown): value is string {
  return typeof value === "string" && CARD_KEY_PATTERN.test(value);
}

export function isValidCardKind(value: unknown): value is FavoriteCardKind {
  return typeof value === "string" && validKindSet.has(value);
}

export function normalizeCardText(value: string, max: number): string {
  const collapsed = value.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
  return truncateSafeMathText(collapsed, max);
}

/**
 * Truncate text to `max` characters without splitting an inline `$...$` LaTeX
 * expression in half, so KaTeX / InlineMarkdown always receives balanced input.
 */
export function truncateSafeMathText(value: string, max: number): string {
  if (max <= 0) return "";
  if (value.length <= max) return value;

  const limit = max > 1 ? max - 1 : max;
  let cut = limit;

  // Walk `$...$` spans (ignoring escaped `\$`) to find if `limit` lands inside math.
  let inMath = false;
  let mathStart = -1;
  for (let i = 0; i < value.length && i < limit; i++) {
    if (value[i] === "\\" && i + 1 < value.length) {
      i++;
      continue;
    }
    if (value[i] === "$") {
      if (!inMath) {
        inMath = true;
        mathStart = i;
      } else {
        inMath = false;
        mathStart = -1;
      }
    }
  }
  if (inMath && mathStart >= 0) {
    cut = mathStart;
  }

  let head = value.slice(0, cut).trimEnd();
  head = head.replace(/[，,、；;：:\s]+$/u, "");
  if (!head) {
    const plain = value.replace(/\$/g, "").slice(0, limit).trimEnd();
    return max > 1 ? `${plain}…` : plain;
  }
  return max > 1 ? `${head}…` : head;
}

/** Deterministic 32-bit FNV-1a hash rendered as an 8-char hex ASCII token. */
export function stableHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
