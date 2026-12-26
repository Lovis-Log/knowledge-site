import type { HighlightView, ReadingHighlight } from "./reading-state-types";

const contextLength = 32;
const formulaBoundary = "\ufffc";

export type HighlightIndexMode = "visual" | "rendered" | "formula" | "legacy";

type Segment = { node: Text | Element; start: number; end: number };

export type HighlightIndex = {
  text: string;
  segments: Segment[];
  domSegments: Segment[];
  byNode: ReadonlyMap<Node, Segment>;
  root: HTMLElement;
  mode: HighlightIndexMode | "annotation";
};

/**
 * - visual: rendered glyphs with KaTeX alignment tables ordered by row;
 * - rendered: glyphs in DOM order, for highlights saved before row ordering;
 * - formula:  the original whole-formula anchors, `\ufffc` + TeX + `\ufffc`;
 * - legacy:   text outside formulas, for marks saved before formulas were indexed.
 */
export function indexHighlightText(
  root: HTMLElement,
  mode: HighlightIndex["mode"] = "rendered",
  formulaText?: (source: string) => string,
): HighlightIndex {
  // Skip entire hidden subtrees once using direct tag/class checks instead of
  // calling element.matches() on 100k+ KaTeX spans. Also record which text
  // nodes actually live inside a `.katex-display .mtable` so visualOrder()
  // skips calling complex .closest() selectors on the other 99%+ of nodes.
  const nodes: Segment["node"][] = [];
  const tableNodes = mode === "visual" ? new Set<Segment["node"]>() : null;
  function collect(parent: Element, math = false, inDisplayMath = false, inDisplayTable = false) {
    for (let node = parent.firstChild; node; node = node.nextSibling) {
      if (node instanceof Text) {
        nodes.push(node);
        if (inDisplayTable && tableNodes) tableNodes.add(node);
        continue;
      }
      if (!(node instanceof Element)) continue;
      const tag = node.tagName;
      if (math) {
        if (tag === "svg" || tag === "SVG" || tag === "BUTTON") continue;
        const cl = node.classList;
        if (mode === "visual" && cl.contains("vlist-s")) continue;
        if (node.hasAttribute("hidden") || node.getAttribute("data-highlight-ignore") === "true" || cl.contains("reader-sr-only")) continue;
        collect(node, true, inDisplayMath, inDisplayTable || (inDisplayMath && cl.contains("mtable")));
        continue;
      }
      if (tag === "BUTTON" || tag === "SVG" || tag === "svg") continue;
      if (node.hasAttribute("hidden") || node.getAttribute("data-highlight-ignore") === "true") continue;
      const cl = node.classList;
      if (cl.contains("reader-sr-only")) continue;
      if (cl.contains("katex")) {
        if (mode === "formula" || mode === "annotation") nodes.push(node);
        else if (mode !== "legacy") {
          const rendered = node.querySelector(".katex-html");
          if (rendered) collect(rendered, true, inDisplayMath, false);
        }
        continue;
      }
      if (node.getAttribute("aria-hidden") === "true") continue;
      collect(node, false, inDisplayMath || cl.contains("katex-display"), false);
    }
  }
  collect(root);
  const segments: Segment[] = [];
  const byNode = new Map<Node, Segment>();
  const ordered = tableNodes && tableNodes.size > 0 ? visualOrder(nodes, tableNodes) : nodes;
  const parts: string[] = [];
  let offset = 0;
  for (const node of ordered) {
    const source = node instanceof Text ? node.data
      : node.querySelector('annotation[encoding="application/x-tex"]')?.textContent ?? node.textContent ?? "";
    const value = node instanceof Text ? source
      : formulaBoundary + (formulaText?.(source) ?? source) + formulaBoundary;
    if (!value.length) continue;
    const segment = { node, start: offset, end: offset + value.length };
    offset += value.length;
    parts.push(value);
    segments.push(segment);
    byNode.set(node, segment);
  }
  const text = parts.join("");
  return { text, segments, domSegments: mode === "visual" ? nodes.flatMap((node) => {
    const segment = byNode.get(node);
    return segment ? [segment] : [];
  }) : segments, byNode, root, mode };
}

const alignmentCell = ".mtable > [class^='col-align-'] > .vlist-t > .vlist-r:first-child > .vlist > span";

function visualOrder(nodes: Segment["node"][], tableNodes: ReadonlySet<Segment["node"]>) {
  const result: Segment["node"][] = [];
  const tables = new Map<Element, Map<number, Segment["node"][]>>();
  const rowNumbers = new Map<Element, number>();
  const tableOffsets = new Map<Element, number>();
  for (const node of nodes) {
    if (!tableNodes.has(node)) {
      result.push(node);
      continue;
    }
    let cell = node.parentElement?.closest(alignmentCell);
    if (!cell?.closest(".katex-display")) {
      result.push(node);
      continue;
    }
    let table = cell.closest(".mtable")!;
    // A matrix or aligned expression inside a cell stays with the outer row.
    for (let outer = table.parentElement?.closest(alignmentCell); outer; outer = table.parentElement?.closest(alignmentCell)) {
      cell = outer;
      table = outer.closest(".mtable")!;
    }
    let rows = tables.get(table);
    if (!rows) {
      rows = new Map();
      tables.set(table, rows);
      tableOffsets.set(table, result.length);
    }
    let row = rowNumbers.get(cell);
    if (row === undefined) {
      row = Array.prototype.indexOf.call(cell.parentElement!.children, cell) as number;
      rowNumbers.set(cell, row);
    }
    const glyphs = rows.get(row);
    if (glyphs) glyphs.push(node);
    else rows.set(row, [node]);
  }
  for (const [table, rows] of [...tables].reverse()) {
    const glyphs = [...rows].sort(([a], [b]) => a - b).flatMap(([, row]) => row);
    result.splice(tableOffsets.get(table)!, 0, ...glyphs);
  }
  return result;
}

export function highlightAnchor(
  view: HighlightView,
  text: string,
  start: number,
  end: number,
): ReadingHighlight | null {
  const raw = text.slice(start, end);
  const quote = raw.trim();
  if (!quote || quote.length > 1200) return null;
  const anchored = start + raw.length - raw.trimStart().length;
  return {
    id: crypto.randomUUID(),
    view,
    start: anchored,
    quote,
    prefix: text.slice(Math.max(0, anchored - contextLength), anchored),
    suffix: text.slice(anchored + quote.length, anchored + quote.length + contextLength),
  };
}

// Search text in DOM order to locate even element boundary points. The same
// segments carry their visual offsets, so crossing columns stays on this row.
export function selectionSpan({ domSegments, byNode }: HighlightIndex, range: Range) {
  if (range.startContainer instanceof Text && range.endContainer instanceof Text) {
    const from = byNode.get(range.startContainer), to = byNode.get(range.endContainer);
    if (from && to) {
      const a = from.start + range.startOffset, b = to.start + range.endOffset;
      return { start: Math.min(a, b), end: Math.max(a, b) };
    }
  }
  let low = 0, high = domSegments.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    const node = domSegments[mid].node;
    const length = node instanceof Text ? node.length : node.childNodes.length;
    if (range.comparePoint(node, length) < 0) low = mid + 1;
    else high = mid;
  }
  const firstIndex = low;
  high = domSegments.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (range.comparePoint(domSegments[mid].node, 0) > 0) high = mid;
    else low = mid + 1;
  }
  const first = domSegments[firstIndex];
  const last = domSegments[low - 1];
  if (!first || !last || low <= firstIndex) return null;
  const start = first.start + (range.startContainer === first.node ? range.startOffset : 0);
  const end = range.endContainer === last.node ? last.start + range.endOffset : last.end;
  return { start: Math.min(start, end), end: Math.max(start, end) };
}

export function highlightSelection(index: HighlightIndex, range: Range, view: HighlightView): ReadingHighlight | null {
  const span = selectionSpan(index, range);
  const mark = span && highlightAnchor(view, index.text, span.start, span.end);
  return mark && index.mode === "visual" ? { ...mark, format: 1 } : mark;
}

export function highlightBetween(
  index: HighlightIndex, anchor: { node: Node; offset: number }, focus: { node: Node; offset: number }, view: HighlightView,
) {
  const first = index.byNode.get(anchor.node);
  const last = index.byNode.get(focus.node);
  if (!first || !last) return null;
  const start = first.start + anchor.offset;
  const end = last.start + focus.offset;
  const mark = highlightAnchor(view, index.text, Math.min(start, end), Math.max(start, end));
  return mark ? { ...mark, format: 1 as const } : null;
}

type Anchor = Pick<ReadingHighlight, "start" | "quote" | "prefix" | "suffix">;

function matchesContext(text: string, mark: Anchor, at: number) {
  return text.slice(Math.max(0, at - mark.prefix.length), at) === mark.prefix &&
    text.slice(at + mark.quote.length, at + mark.quote.length + mark.suffix.length) === mark.suffix;
}

export function resolveHighlight(text: string, mark: Anchor): number {
  if (!mark.quote) return -1;
  if (text.startsWith(mark.quote, mark.start) && matchesContext(text, mark, mark.start)) return mark.start;
  let count = 0;
  let first = -1;
  let match = -1;
  for (let at = text.indexOf(mark.quote); at !== -1; at = text.indexOf(mark.quote, at + 1)) {
    if (++count === 1) first = at;
    if (!matchesContext(text, mark, at)) continue;
    if (match !== -1) return -1;
    match = at;
  }
  return count === 1 ? first : match;
}

export function locateHighlight(index: HighlightIndex, mark: Anchor) {
  const start = resolveHighlight(index.text, mark);
  return start < 0 ? null : { start, end: start + mark.quote.length };
}

export function rangesForSpan(index: HighlightIndex, start: number, end: number) {
  const ranges: Range[] = [];
  const { segments } = index;
  let low = 0, high = segments.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (segments[mid].end <= start) low = mid + 1;
    else high = mid;
  }
  for (let i = low; i < segments.length; i++) {
    const segment = segments[i];
    if (segment.start >= end) break;
    const range = new Range();
    if (segment.node instanceof Text) {
      const from = Math.max(0, start - segment.start);
      const to = Math.min(segment.node.length, end - segment.start);
      if (to <= from) continue;
      range.setStart(segment.node, from);
      range.setEnd(segment.node, to);
    } else {
      range.selectNodeContents(segment.node.querySelector(".katex-html") ?? segment.node);
    }
    ranges.push(range);
  }
  return ranges;
}

export function highlightRanges(
  index: HighlightIndex,
  mark: ReadingHighlight,
  fallback: (mode: HighlightIndexMode) => HighlightIndex =
    (mode) => indexHighlightText(index.root, mode),
): Range[] {
  // U+FFFC anchors come from the whole-formula index. For other anchors,
  // prefer matching context across all indexes before falling back to a unique quote.
  if (mark.format === 1) {
    const visual = index.mode === "visual" ? index : fallback("visual");
    const span = locateHighlight(visual, mark);
    return span ? rangesForSpan(visual, span.start, span.end) : [];
  }
  const wholeFormula = mark.quote.includes(formulaBoundary);
  const modes: HighlightIndexMode[] = wholeFormula ? ["formula"] : ["rendered", "formula", "legacy"];
  let unique: { index: HighlightIndex; start: number; end: number } | undefined;
  for (const mode of modes) {
    const candidate = index.mode === mode ? index : fallback(mode);
    const span = locateHighlight(candidate, mark);
    if (!span) continue;
    if (wholeFormula || matchesContext(candidate.text, mark, span.start))
      return rangesForSpan(candidate, span.start, span.end);
    if (mode !== "formula" && !unique) unique = { index: candidate, ...span };
  }
  return unique ? rangesForSpan(unique.index, unique.start, unique.end) : [];
}
