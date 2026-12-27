import type { Element as HtmlElement, Root as HtmlRoot } from "hast";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import type { Chapter, Lang } from "@/content/types";
import { rehypeStudyBlocks, rehypeVisibleStudyAids, parseNumberedTranslations } from "./campus-folds";
import { discoverKnowledgeCards } from "./favorite-cards-dom";
import { dropHomeworkTopicComments } from "./homework-topic";
import { availableLangs } from "./language";
import { classifyBlockquote } from "./note-emphasis";
import { rehypeQuestions } from "./questions";
import { studyBlockProfile, type StudyBlockProfile } from "./study-blocks";

export interface FavoriteCardContent {
  markdown: string;
  lang: Lang;
  profile: StudyBlockProfile;
  inlineTranslations?: ReadonlyMap<number, string>;
}

type HastNode = {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  position?: {
    start?: { offset?: number };
    end?: { offset?: number };
  };
};

type Candidate = { node: HastNode; lang: string };

function plainText(node?: HastNode): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(plainText).join("");
}

function classNames(node: HastNode): string[] {
  const raw = node.properties?.className;
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") return raw.split(/\s+/).filter(Boolean);
  return [];
}

function isElement(node: HastNode): node is HtmlElement & HastNode {
  return Boolean(node && node.type === "element" && typeof node.tagName === "string");
}

function walkElements(node: HastNode, visit: (node: HastNode) => void) {
  if (!node || typeof node !== "object") return;
  if (node.type === "element") visit(node);
  for (const child of node.children ?? []) walkElements(child, visit);
}

function prefixHeadingIds(node: HastNode, prefix: string) {
  if (!node || typeof node !== "object") return;
  if (
    node.type === "element" &&
    typeof node.tagName === "string" &&
    /^h[1-6]$/.test(node.tagName) &&
    node.properties &&
    typeof node.properties.id === "string"
  ) {
    node.properties.id = prefix + node.properties.id;
  }
  for (const child of node.children ?? []) prefixHeadingIds(child, prefix);
}

function rehypePrefixHeadings(prefix: string) {
  return (tree: HtmlRoot) => {
    prefixHeadingIds(tree as unknown as HastNode, prefix);
  };
}

function rehypeDropHomeworkTopics() {
  return (tree: HtmlRoot) => dropHomeworkTopicComments(tree);
}

/**
 * Mirrors the blockquote classification performed by the shared Markdown
 * renderer so HAST-based discovery produces the same card keys and kinds.
 */
function rehypeClassifyBlockquotes() {
  return (tree: HtmlRoot) => {
    walkElements(tree as unknown as HastNode, (node) => {
      if (node.tagName !== "blockquote") return;
      const paragraph = (node.children ?? []).find(
        (child) => child.type === "element" && child.tagName === "p",
      );
      const first = (paragraph?.children ?? []).find(
        (child) => child.type !== "text" || Boolean(child.value?.trim()),
      );
      const label = first?.type === "element" && first.tagName === "strong" ? plainText(first) : "";
      const meta = classifyBlockquote(label);
      const props = node.properties ?? (node.properties = {});
      if (meta.emphasis) props["data-note-emphasis"] = meta.emphasis;
      if (meta.cardKind) props["data-card-kind"] = meta.cardKind;
      if (meta.cardLabel) props["data-card-label"] = meta.cardLabel;
      if (meta.className) {
        const existing = classNames(node);
        const merged = [existing.join(" "), meta.className].filter(Boolean).join(" ");
        props.className = merged ? merged.split(/\s+/) : [];
      }
    });
  };
}

const BOOLEAN_ATTRIBUTES = new Set(["hidden", "inert", "disabled"]);

function serializeAttributeName(key: string): string {
  if (key === "className") return "class";
  if (key === "htmlFor") return "for";
  if (key === "tabIndex") return "tabindex";
  if (key === "colSpan") return "colspan";
  if (key === "rowSpan") return "rowspan";
  if (key === "ariaLabel") return "aria-label";
  if (key === "ariaHidden") return "aria-hidden";
  if (/^aria[A-Z]/.test(key)) return key.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
  if (/^data[A-Z]/.test(key)) return key.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
  return key;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function serializeAttributeValue(value: string): string {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

/** Minimal HAST→HTML serializer sufficient for detached card discovery. */
function serializeHast(node: HastNode): string {
  if (!node || typeof node !== "object") return "";
  if (node.type === "text") return escapeHtml(node.value ?? "");
  if (node.type !== "element" || typeof node.tagName !== "string") return "";
  let attributes = "";
  for (const [key, raw] of Object.entries(node.properties ?? {})) {
    if (raw === undefined || raw === null || raw === false) continue;
    if (["src", "srcSet", "poster"].includes(key)) continue;
    const name = serializeAttributeName(key);
    if (raw === true) {
      if (BOOLEAN_ATTRIBUTES.has(name) || name.startsWith("data-") || name.startsWith("aria-")) {
        attributes += ` ${name}`;
      } else {
        attributes += ` ${name}=""`;
      }
      continue;
    }
    const value = Array.isArray(raw)
      ? raw.join(" ")
      : typeof raw === "object"
        ? ""
        : String(raw);
    attributes += ` ${name}="${serializeAttributeValue(value)}"`;
  }
  const children = (node.children ?? []).map(serializeHast).join("");
  return `<${node.tagName}${attributes}>${children}</${node.tagName}>`;
}

function isCandidate(node: HastNode): boolean {
  const props = node.properties ?? {};
  if (props["data-question-key"]) return true;
  const classes = classNames(node);
  if (classes.includes("math-item-card")) return true;
  return (
    node.tagName === "blockquote" &&
    (classes.includes("em-key") || props["data-note-emphasis"] === "key")
  );
}

function collectCandidates(node: HastNode, lang: string, out: Candidate[]) {
  if (!node || typeof node !== "object") return;
  if (node.type === "element" && isCandidate(node)) out.push({ node, lang });
  for (const child of node.children ?? []) collectCandidates(child, lang, out);
}

function offsetsOf(node: HastNode): [number, number] | null {
  let start = Infinity;
  let end = -Infinity;
  walkPositions(node);
  function walkPositions(current: HastNode) {
    if (!current || typeof current !== "object") return;
    const from = current.position?.start?.offset;
    const to = current.position?.end?.offset;
    if (typeof from === "number" && typeof to === "number") {
      if (from < start) start = from;
      if (to > end) end = to;
    }
    for (const child of current.children ?? []) walkPositions(child);
  }
  return start < end && Number.isFinite(start) && Number.isFinite(end) ? [start, end] : null;
}

function sliceNode(node: HastNode, body: string): string {
  const offsets = offsetsOf(node);
  return offsets ? body.slice(offsets[0], offsets[1]) : "";
}

/** Reconstruct inline Markdown from HAST for synthetic table/list cards. */
function inlineMarkdown(nodes: HastNode[] | undefined): string {
  return (nodes ?? []).map((node) => {
    if (node.type === "text") return node.value ?? "";
    if (node.type !== "element" || typeof node.tagName !== "string") return "";
    const children = () => inlineMarkdown(node.children);
    switch (node.tagName) {
      case "strong":
        return `**${children()}**`;
      case "em":
        return `*${children()}*`;
      case "del":
        return `~~${children()}~~`;
      case "code": {
        const text = plainText(node);
        const classes = classNames(node);
        if (classes.includes("math-inline")) return `$${text}$`;
        if (classes.includes("language-math")) return `$$${text}$$`;
        return `\`${text}\``;
      }
      case "a": {
        const href = node.properties?.href;
        return typeof href === "string" ? `[${children()}](${href})` : children();
      }
      case "img": {
        const alt = String(node.properties?.alt ?? "");
        const src = String(node.properties?.src ?? "");
        return `![${alt}](${src})`;
      }
      case "br":
        return " ";
      default:
        return children();
    }
  }).join("");
}

function findDescendant(node: HastNode, className: string): HastNode | undefined {
  let found: HastNode | undefined;
  walkElements(node, (el) => {
    if (!found && classNames(el).includes(className)) found = el;
  });
  return found;
}

function findDescendants(node: HastNode, className: string): HastNode[] {
  const found: HastNode[] = [];
  walkElements(node, (el) => {
    if (classNames(el).includes(className)) found.push(el);
  });
  return found;
}

function rowValue(row: HastNode, key: string): string {
  const keyNode = findDescendant(row, "ielts-entry-card__key");
  const label = plainText(keyNode).trim();
  if (label !== key) return "";
  const valueNode = findDescendant(row, "ielts-entry-card__val");
  return inlineMarkdown(valueNode?.children).replace(/\s+/g, " ").trim();
}

function expressionSnippet(card: HastNode): string | null {
  const titleNode = findDescendant(card, "ielts-entry-card__title");
  const title = inlineMarkdown(titleNode?.children).replace(/\s+/g, " ").trim();
  if (!title) return null;
  const pill = findDescendant(card, "ielts-entry-card__pill");
  const register = plainText(pill).trim();
  const rows = findDescendants(card, "ielts-entry-card__row");
  const context = rows.map((row) => rowValue(row, "语境")).find(Boolean) ?? "";
  const meaning = rows.map((row) => rowValue(row, "释义与搭配")).find(Boolean) ?? "";
  const example = rows.map((row) => rowValue(row, "例句")).find(Boolean) ?? "";
  const cells = [title, context, meaning, register, example].map((cell) =>
    cell.replace(/\|/g, "\\|"),
  );
  return [
    "## 地道表达",
    "",
    "| 表达 | 语境 | 释义与搭配 | 语域 | 例句 |",
    "| --- | --- | --- | --- | --- |",
    `| ${cells.join(" | ")} |`,
  ].join("\n");
}

function termSnippet(card: HastNode): string | null {
  const titleNode = findDescendant(card, "ielts-entry-card__title");
  const title = inlineMarkdown(titleNode?.children).replace(/\s+/g, " ").trim();
  if (!title) return null;
  const rows = findDescendants(card, "ielts-entry-card__row");
  const segments = rows.flatMap((row) => {
    const keyNode = findDescendant(row, "ielts-entry-card__key");
    const valueNode = findDescendant(row, "ielts-entry-card__val");
    const label = plainText(keyNode).trim();
    const value = inlineMarkdown(valueNode?.children).replace(/\s+/g, " ").trim();
    return label && value ? [`${label}：${value}`] : [];
  });
  return ["## 术语与黑话补充", "", `- ${[title, ...segments].join(" | ")}`].join("\n");
}

function snippetFor(card: HastNode, lang: string, body: string, profile: StudyBlockProfile): FavoriteCardContent | null {
  const classes = classNames(card);
  let markdown: string | null = null;
  if (classes.includes("ielts-entry-card--expression")) {
    markdown = expressionSnippet(card);
  } else if (classes.includes("ielts-entry-card--term")) {
    markdown = termSnippet(card);
  } else {
    markdown = sliceNode(card, body);
    if (profile === "english-news") {
      const label = String(card.properties?.["data-card-label"] ?? "");
      if (label.startsWith("长难句 · ")) markdown = `## 长难句拆解\n\n${markdown}`;
    }
  }
  const trimmed = markdown?.trim() ?? "";
  if (!trimmed) return null;
  return { markdown: trimmed, lang: lang as Lang, profile };
}

/**
 * Parse one protected chapter into a map of cardKey → full original card
 * Markdown. Runs only on demand; returns null entries for chapters whose
 * cards cannot be resolved.
 */
export function indexFavoriteCardContents(
  chapter: Chapter,
  book: string,
): Map<string, FavoriteCardContent> {
  const result = new Map<string, FavoriteCardContent>();
  if (!chapter || typeof chapter !== "object" || !chapter.versions) return result;
  const isOriginal = Boolean(chapter.tags?.includes("原文"));
  if (isOriginal) return result;
  const profile: StudyBlockProfile = studyBlockProfile(book) ?? "campus-stem";
  const langs = availableLangs(chapter.versions);
  if (!langs.length) return result;

  const inlineTranslations =
    profile === "english-news" && chapter.translation
      ? parseNumberedTranslations(chapter.translation.body)
      : undefined;
  const inlineTranslationsUsed = Boolean(inlineTranslations && inlineTranslations.size > 0);
  const standaloneTranslation = Boolean(chapter.translation) &&
    langs.length === 1 &&
    !(profile === "english-news" && inlineTranslationsUsed);

  const views: Array<{ lang: string; html: string }> = [];
  const candidates: Candidate[] = [];

  for (const lang of langs) {
    const version = chapter.versions[lang];
    if (!version || typeof version.body !== "string") continue;
    let processor = unified()
      .use(remarkParse)
      .use(remarkGfm).use(remarkCjkFriendly)
      .use(remarkMath)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeDropHomeworkTopics)
      .use(rehypeSlug)
      .use(rehypePrefixHeadings, `${lang}-`)
      .use(rehypeStudyBlocks, { profile, inlineTranslations });
    if (version.questions) {
      processor = processor.use(rehypeQuestions, version.questions);
    }
    processor = processor.use(rehypeVisibleStudyAids).use(rehypeClassifyBlockquotes);

    const tree = processor.runSync(processor.parse(version.body)) as unknown as HtmlRoot;
    const root = tree as unknown as HastNode;
    collectCandidates(
      { type: "root", children: root.children as unknown as HastNode[] },
      lang,
      candidates,
    );
    views.push({
      lang,
      html: (root.children ?? []).map(serializeHast).join(""),
    });
  }

  if (standaloneTranslation) {
    // The standalone translation view still counts for the renderer's
    // multi-view key prefixing, even though it produces no cards.
    views.push({ lang: "translation", html: "" });
  }

  if (typeof document === "undefined" || !views.length) return result;

  const container = document.createElement("div");
  for (const view of views) {
    const element = document.createElement("div");
    element.setAttribute("data-highlight-view", view.lang);
    element.innerHTML = view.html;
    container.appendChild(element);
  }
  const discovered = discoverKnowledgeCards(container);
  if (discovered.length !== candidates.length) return result;

  discovered.forEach((card, index) => {
    const candidate = candidates[index];
    const version = chapter.versions[candidate.lang as Lang];
    if (!candidate || !version || typeof version.body !== "string") return;
    const content = snippetFor(candidate.node, candidate.lang, version.body, profile);
    if (content) result.set(card.key, content);
  });
  return result;
}

export function extractFavoriteCardContent(
  chapter: Chapter,
  book: string,
  cardKey: string,
): FavoriteCardContent | null {
  return indexFavoriteCardContents(chapter, book).get(cardKey) ?? null;
}
