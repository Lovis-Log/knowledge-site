import type { Element as HtmlElement, Root as HtmlRoot, RootContent, Text as HtmlText } from "hast";
import { findSearchMatches, normalizeSearchQuery } from "./search-highlight";

const SKIP_TAGS = new Set(["script", "style", "mark", "svg", "math"]);
const BLOCK_TAGS = new Set([
  "p", "li", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6",
  "td", "th", "dt", "dd", "pre", "figcaption",
]);

function hasClass(el: HtmlElement, name: string): boolean {
  const raw: unknown = el.properties?.className;
  if (Array.isArray(raw)) return raw.includes(name);
  if (typeof raw === "string") return raw.split(/\s+/).includes(name);
  return false;
}

function isSkippedElement(el: HtmlElement): boolean {
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.tagName === "code" && (hasClass(el, "math-inline") || hasClass(el, "language-math") || hasClass(el, "math-display"))) {
    return true;
  }
  if (el.tagName === "pre") {
    const first = el.children[0];
    if (first?.type === "element" && first.tagName === "code" &&
      (hasClass(first, "language-math") || hasClass(first, "math-display"))) {
      return true;
    }
  }
  return false;
}

type TextRef = {
  parent: HtmlElement | HtmlRoot;
  node: HtmlText;
  start: number;
  end: number;
};

function collectInlineText(container: HtmlElement | HtmlRoot, out: TextRef[], state: { offset: number }) {
  for (const child of container.children) {
    if (child.type === "text") {
      if (!child.value) continue;
      const start = state.offset;
      state.offset += child.value.length;
      out.push({ parent: container, node: child, start, end: state.offset });
      continue;
    }
    if (child.type !== "element") continue;
    if (isSkippedElement(child)) {
      // Insert a non-matching boundary so text on opposite sides of a math
      // formula doesn't falsely concatenate into one contiguous match.
      state.offset += 1;
      continue;
    }
    if (BLOCK_TAGS.has(child.tagName)) continue;
    if (child.tagName === "br") {
      state.offset += 1;
      continue;
    }
    collectInlineText(child, out, state);
  }
}

function highlightBlock(block: HtmlElement | HtmlRoot, query: string) {
  const refs: TextRef[] = [];
  collectInlineText(block, refs, { offset: 0 });
  if (!refs.length) return;

  let combined = "";
  let cursor = 0;
  for (const ref of refs) {
    if (ref.start > cursor) combined += "\u0000".repeat(ref.start - cursor);
    combined += ref.node.value;
    cursor = ref.end;
  }

  const matches = findSearchMatches(combined, query);
  if (!matches.length) return;

  // Group replacements by parent so child splice indices stay valid.
  const replacements = new Map<HtmlText, RootContent[]>();
  for (const ref of refs) {
    const local: Array<{ start: number; end: number }> = [];
    for (const match of matches) {
      if (match.end <= ref.start) continue;
      if (match.start >= ref.end) break;
      const s = Math.max(ref.start, match.start) - ref.start;
      const e = Math.min(ref.end, match.end) - ref.start;
      if (e > s) local.push({ start: s, end: e });
    }
    if (!local.length) continue;

    const value = ref.node.value;
    const nodes: RootContent[] = [];
    let at = 0;
    for (const span of local) {
      if (span.start > at) nodes.push({ type: "text", value: value.slice(at, span.start) });
      nodes.push({
        type: "element",
        tagName: "mark",
        properties: { className: ["search-match"] },
        children: [{ type: "text", value: value.slice(span.start, span.end) }],
      });
      at = span.end;
    }
    if (at < value.length) nodes.push({ type: "text", value: value.slice(at) });
    replacements.set(ref.node, nodes);
  }

  if (!replacements.size) return;
  const touchedParents = new Set<HtmlElement | HtmlRoot>();
  for (const ref of refs) {
    if (replacements.has(ref.node)) touchedParents.add(ref.parent);
  }
  for (const parent of touchedParents) {
    const nextChildren: RootContent[] = [];
    for (const child of parent.children) {
      const swap = child.type === "text" ? replacements.get(child) : undefined;
      if (swap) nextChildren.push(...swap);
      else nextChildren.push(child);
    }
    parent.children = nextChildren as typeof parent.children;
  }
}

/**
 * Highlight contiguous query matches across inline formatting boundaries inside
 * rendered Markdown blocks while leaving math nodes (`code.math-inline` and
 * `pre > code.language-math`) untouched for KaTeX rendering.
 */
export function rehypeSearchHighlight(query?: string) {
  const normalized = query ? normalizeSearchQuery(query) : "";
  return (tree: HtmlRoot) => {
    if (!normalized || !query) return;

    const visit = (node: HtmlRoot | HtmlElement) => {
      if (node.type === "root" || BLOCK_TAGS.has(node.tagName)) {
        highlightBlock(node, query);
      }
      for (const child of node.children) {
        if (child.type !== "element") continue;
        if (isSkippedElement(child)) continue;
        visit(child);
      }
    };

    visit(tree);
  };
}
