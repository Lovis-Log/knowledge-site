import { isInferenceRule } from "./note-emphasis";
import {
  CAMPUS_CARD_TEMPLATE,
  CARD_EXCERPT_MAX,
  CARD_TITLE_MAX,
  FAVORITE_CARD_KIND_LABELS,
  isValidCardKey,
  isValidCardKind,
  normalizeCardText,
  stableHash,
  truncateSafeMathText,
  type CardTemplateProfile,
  type FavoriteCardKind,
} from "./favorite-cards";

const KIND_PREFIX: Record<FavoriteCardKind, string> = {
  question: "q",
  example: "ex",
  property: "prop",
  theorem: "thm",
  key: "key",
  pitfall: "pit",
  pattern: "pat",
  expression: "expr",
  term: "term",
  card: "card",
};

function sanitizeCardKey(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 110);
  return isValidCardKey(cleaned) ? cleaned : null;
}

export function inferCardKind(
  element: Pick<Element, "getAttribute" | "matches">,
  labelText: string,
): FavoriteCardKind {
  if (element.getAttribute("data-question-key")) return "question";
  const explicit = element.getAttribute("data-card-kind")?.trim().toLowerCase();
  if (element.getAttribute("data-legacy-formula") === "true") return "theorem";
  if (isValidCardKind(explicit)) return explicit;

  const normalized = labelText.trim();
  if (isInferenceRule(normalized)) return "theorem";
  if (/的[一二三四五六七八九十\d]+(?:条|个)性质$/.test(normalized)) return "property";
  const matchesCue = (zhPattern: RegExp, enPattern: RegExp) =>
    zhPattern.test(normalized) || enPattern.test(normalized);

  if (
    matchesCue(
      /^(?:例题?|例\s*[\d一二三四五六七八九十]|题目|习题|演练)(?=$|[\s\d：:·.。(（、—\-])/u,
      /^(?:example|problem)\b/i,
    )
  ) {
    return "example";
  }
  if (matchesCue(/^(?:性质)(?=$|[\s\d：:·.。(（、—\-])/u, /^(?:property)\b/i)) {
    return "property";
  }
  if (
    matchesCue(
      /^(?:定理|引理|推论|命题|定义|准则|公式)(?=$|[\s\d：:·.。(（、—\-])/u,
      /^(?:theorem|lemma|corollary|proposition|definition)\b/i,
    )
  ) {
    return "theorem";
  }
  if (
    matchesCue(
      /^(?:误区|易错点|易混点|注意|警示|避坑|反例)(?=$|[\s\d：:·.。(（、—\-])/u,
      /^(?:pitfall|caution|warning)\b/i,
    )
  ) {
    return "pitfall";
  }
  if (
    matchesCue(
      /^(?:关键结论|理解关键|核心结论|要点|总结|核心观点|重点)(?=$|[\s\d：:·.。(（、—\-])/u,
      /^(?:key|takeaway)\b/i,
    )
  ) {
    return "key";
  }
  if (
    matchesCue(
      /^(?:设计模式|架构对比)(?=$|[\s\d：:·.。(（、—\-])/u,
      /^(?:trade-?off|pattern)\b/i,
    )
  ) {
    return "pattern";
  }
  if (
    matchesCue(
      /^(?:地道表达|长难句)(?=$|[\s\d：:·.。(（、—\-])/u,
      /^(?:expression)\b/i,
    )
  ) {
    return "expression";
  }
  if (
    matchesCue(
      /^(?:术语|黑话)/u,
      /^(?:term|jargon)\b/i,
    )
  ) {
    return "term";
  }
  if (element.matches('blockquote.em-key, blockquote[data-note-emphasis="key"]')) {
    return "key";
  }
  if (element.matches(".math-item-card")) {
    return "example";
  }
  return "card";
}

/**
 * Extract readable text from a card element while preserving inline LaTeX
 * formulas via KaTeX's `<annotation encoding="application/x-tex">` and skipping
 * injected controls, hidden nodes, and nested `.fold-proof` spoilers.
 */
export function extractReadableCardText(
  root: Element,
  options?: { skipHead?: boolean; skipFold?: boolean },
): string {
  const skipHead = options?.skipHead ?? false;
  const skipFold = options?.skipFold ?? true;
  const parts: string[] = [];

  function walk(node: Node) {
    if (node.nodeType === 3) {
      parts.push(node.nodeValue ?? "");
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (
      el.matches(
        'button, svg, script, style, .reader-sr-only, [hidden], [data-card-favorite-host], [data-highlight-ignore="true"]',
      )
    ) {
      return;
    }
    if (skipFold && el.classList.contains("fold-proof")) return;
    if (skipHead && el.classList.contains("math-item-head")) return;

    if (el.classList.contains("katex")) {
      const tex = el.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
      if (tex) {
        parts.push(`$${tex.replace(/\s+/g, " ")}$`);
      } else {
        const htmlText = el.querySelector(".katex-html")?.textContent ?? el.textContent ?? "";
        parts.push(htmlText);
      }
      return;
    }

    if (el.getAttribute("aria-hidden") === "true") return;

    const isBlock = el.matches("p, li, div, blockquote, h1, h2, h3, h4, h5, h6, tr");
    if (isBlock && parts.length > 0 && !/\s$/.test(parts[parts.length - 1])) {
      parts.push(" ");
    }
    for (let child = el.firstChild; child; child = child.nextSibling) {
      walk(child);
    }
    if (isBlock && parts.length > 0 && !/\s$/.test(parts[parts.length - 1])) {
      parts.push(" ");
    }
  }

  walk(root);
  return parts.join("").replace(/\s+/g, " ").trim();
}

function leadingCueLabel(element: Element, badgeSelector: string): string {
  const badge = element.querySelector(badgeSelector);
  if (badge) {
    const text = extractReadableCardText(badge, { skipFold: true });
    if (text) return text;
  }
  const explicitLabel = element.getAttribute("data-card-label")?.trim();
  if (explicitLabel) return explicitLabel;
  const firstParagraph = element.querySelector(":scope > p, p");
  const firstStrong = firstParagraph?.querySelector("strong");
  if (firstStrong) {
    return extractReadableCardText(firstStrong, { skipFold: true }).replace(/[：:]\s*$/, "").trim();
  }
  return "";
}

function stripLeadingLabel(body: string, label: string): string {
  if (!label) return body;
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped}\\s*[：:·\\-—]?\\s*`, "u");
  return body.replace(pattern, "").trim();
}

export function extractCardTitle(
  element: Element,
  label: string,
  bodyText: string,
  kind: FavoriteCardKind,
): string {
  const explicit = element.getAttribute("data-card-title")?.trim();
  if (explicit) return normalizeCardText(explicit, CARD_TITLE_MAX);

  const remainder = stripLeadingLabel(bodyText, label);
  const leadSentence = remainder.split(/[。！？!?]/u)[0]?.trim() ?? remainder;

  if (label) {
    if (label.length >= 16 || !leadSentence) {
      return normalizeCardText(label, CARD_TITLE_MAX);
    }
    const shortLead = truncateSafeMathText(leadSentence, 56);
    return normalizeCardText(`${label} · ${shortLead}`, CARD_TITLE_MAX);
  }

  if (leadSentence) {
    return normalizeCardText(truncateSafeMathText(leadSentence, 72), CARD_TITLE_MAX);
  }
  return FAVORITE_CARD_KIND_LABELS[kind].zh;
}

export function extractCardExcerpt(element: Element, label: string, bodyText?: string): string {
  const explicit = element.getAttribute("data-card-excerpt")?.trim();
  if (explicit) return normalizeCardText(explicit, CARD_EXCERPT_MAX);

  const body = bodyText ?? extractReadableCardText(element, { skipHead: true, skipFold: true });
  const cleaned = stripLeadingLabel(body, label) || body;
  return normalizeCardText(cleaned, CARD_EXCERPT_MAX);
}

// querySelectorAll returns both lists in document order. Walk each heading
// once per view, preserving the exact preceding heading used by saved keys.
function headingCursor(scope: Element) {
  const headings = scope.querySelectorAll("h1, h2, h3, h4, h5, h6");
  let index = 0;
  return (card: Element) => {
    while (index < headings.length && (headings[index].compareDocumentPosition(card) & 4)) index++;
    const heading = headings[index - 1];
    return heading?.id || heading?.textContent?.trim() || "";
  };
}

function badgeToken(label: string): string | null {
  const match = label.match(/(?:例题?|例|性质|定理|引理|推论|命题|题目)\s*(\d+(?:[.-]\d+)?)/u);
  if (!match) return null;
  return match[1].replace(/\./g, "-");
}

function sectionToken(headingId: string): string {
  if (!headingId) return "top";
  const ascii = headingId
    .toLowerCase()
    .replace(/^(?:zh|en|translation)-/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (ascii.length >= 2 && ascii.length <= 24 && /^[a-z0-9-]+$/.test(ascii)) {
    return ascii;
  }
  return `s${stableHash(headingId).slice(0, 6)}`;
}

export interface DiscoveredCard {
  element: HTMLElement;
  key: string;
  title: string;
  kind: FavoriteCardKind;
  excerpt: string;
  view: string;
  hasHead: boolean;
}

/**
 * Scan an article root for knowledge cards, assign stable `data-card-key` and
 * DOM `id` attributes (without mutating text nodes), and return metadata for
 * portal injection and jump-back positioning.
 */
export function discoverKnowledgeCards(
  root: HTMLElement,
  profile: CardTemplateProfile = CAMPUS_CARD_TEMPLATE,
): DiscoveredCard[] {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(profile.selector + ', [data-legacy-formula="true"]')).filter(
    (el) => !el.closest('[data-card-favorite-ignore="true"]'),
  );
  if (!candidates.length) return [];

  const views = Array.from(root.querySelectorAll<HTMLElement>("[data-highlight-view]"));
  const multipleViews = views.length > 1;
  const cursors = new Map<Element, ReturnType<typeof headingCursor>>();

  const usedKeys = new Set<string>();
  const sectionKindCount = new Map<string, number>();
  const discovered: DiscoveredCard[] = [];

  for (const element of candidates) {
    const viewElement = element.closest<HTMLElement>("[data-highlight-view]");
    const view = viewElement?.dataset.highlightView ?? "zh";
    const scope = viewElement ?? root;
    const label = leadingCueLabel(element, profile.badgeSelector);
    const questionKey = sanitizeCardKey(element.dataset.questionKey ?? "");
    const kind = questionKey ? "question" : inferCardKind(element, label);
    const bodyText = extractReadableCardText(element, { skipHead: true, skipFold: true });
    const title = extractCardTitle(element, label, bodyText, kind);
    const excerpt = extractCardExcerpt(element, label, bodyText);

    const explicitKey = questionKey ??
      (!element.hasAttribute("data-card-generated-key")
        ? sanitizeCardKey(element.getAttribute("data-card-key") ?? "")
        : null) ??
      sanitizeCardKey(element.getAttribute("data-card-id") ?? "") ??
      (element.id && !element.hasAttribute("data-card-generated-id") ? sanitizeCardKey(element.id) : null);

    let baseKey: string;
    let generated = false;
    if (explicitKey) {
      baseKey =
        !questionKey && multipleViews && view !== "zh" && !explicitKey.startsWith(`${view}-`)
          ? `${view}-${explicitKey}`
          : explicitKey;
    } else {
      generated = true;
      let preceding = cursors.get(scope);
      if (!preceding) {
        preceding = headingCursor(scope);
        cursors.set(scope, preceding);
      }
      const heading = preceding(element);
      const sec = sectionToken(heading);
      const kindSlug = KIND_PREFIX[kind];
      const num = badgeToken(label);
      const counterKey = `${view}:${sec}:${kindSlug}:${num ?? ""}`;
      const seq = (sectionKindCount.get(counterKey) ?? 0) + 1;
      sectionKindCount.set(counterKey, seq);

      const viewPrefix = multipleViews && view !== "zh" ? `${view}-` : "";
      baseKey = num
        ? `card-${viewPrefix}${sec}-${kindSlug}-${num}${seq > 1 ? `-${seq}` : ""}`
        : `card-${viewPrefix}${sec}-${kindSlug}-${seq}`;
    }

    let key = baseKey.slice(0, 114);
    let suffix = 2;
    while (usedKeys.has(key)) {
      key = `${baseKey.slice(0, 110)}-${suffix++}`;
    }
    usedKeys.add(key);

    if (element.dataset.cardKey !== key) {
      element.dataset.cardKey = key;
    }
    if (generated) {
      element.setAttribute("data-card-generated-key", "true");
    }
    if (!element.id || element.hasAttribute("data-card-generated-id")) {
      if (element.id !== key) {
        element.id = key;
      }
      element.setAttribute("data-card-generated-id", "true");
    }

    const hasHead = Boolean(element.querySelector(profile.headSelector));
    discovered.push({ element, key, title, kind, excerpt, view, hasHead });
  }

  return discovered;
}

/**
 * Expand any collapsed `.fold-proof` ancestors wrapping `target` (outermost to
 * innermost) by clicking each ancestor's own `.fold-proof-btn`.
 * Returns `true` if at least one collapsed fold was expanded.
 */
export function expandFoldProofAncestors(
  target: Element,
  profile: Pick<CardTemplateProfile, "foldSelector" | "foldButtonSelector"> = CAMPUS_CARD_TEMPLATE,
): boolean {
  const folds: HTMLElement[] = [];
  for (let current = target.parentElement; current; current = current.parentElement) {
    if (current.matches(profile.foldSelector)) {
      folds.push(current);
    }
  }
  if (!folds.length) return false;

  let expanded = false;
  for (const fold of folds.reverse()) {
    const button =
      fold.querySelector<HTMLButtonElement>(`:scope > ${profile.foldButtonSelector}`) ??
      fold.querySelector<HTMLButtonElement>(profile.foldButtonSelector);
    if (!button) continue;
    const isCollapsed =
      fold.getAttribute("data-open") === "false" ||
      button.getAttribute("aria-expanded") === "false";
    if (isCollapsed) {
      button.click();
      expanded = true;
    }
  }
  return expanded;
}
