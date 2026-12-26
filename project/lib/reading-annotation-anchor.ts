import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { truncateSafeMathText } from "./favorite-cards";
import { indexHighlightText, rangesForSpan, selectionSpan, type HighlightIndex } from "./highlight-anchor";
import type { AnnotationAnchor, NewAnnotation } from "./reading-annotation-types";
import type { HighlightView } from "./reading-state-types";

const encoder = new TextEncoder();
const formulaBoundary = "\ufffc";
const excerptLimit = 1000;
const fingerprintCache = new Map<string, string>();
const fingerprint = (value: string) => {
  const cached = value.length <= 256 ? fingerprintCache.get(value) : undefined;
  if (cached !== undefined) return cached;
  const hash = bytesToHex(sha256(encoder.encode(value)));
  if (value.length <= 256) {
    if (fingerprintCache.size >= 4096) fingerprintCache.clear();
    fingerprintCache.set(value, hash);
  }
  return hash;
};

export function indexAnnotations(element: HTMLElement) {
  const index = indexHighlightText(element, "annotation", fingerprint);
  const version = fingerprint(index.text);
  const headings = [...element.querySelectorAll<HTMLHeadingElement>("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]")];
  return { index, version, headings };
}

export type AnnotationIndex = ReturnType<typeof indexAnnotations>;

export type AnnotationExcerptPart =
  | { kind: "text" | "code" | "inline-code"; text: string }
  | { kind: "math"; text: string; display: boolean };

export function annotationExcerpt(ranges: readonly Range[]): AnnotationExcerptPart[] {
  const parts: AnnotationExcerptPart[] = [];
  let previousBlock: Element | null = null;
  let previousCode: Element | null = null;
  for (const range of ranges) {
    const node = range.startContainer;
    const element = node instanceof Element ? node : node.parentElement;
    if (!element) continue;
    const formula = element.closest(".katex");
    const tex = formula?.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    const code = element.closest("code, pre");
    const pre = code?.closest("pre");
    const display = Boolean(formula?.closest(".katex-display"));
    const block = element.closest("p,li,dt,dd,td,th,pre,blockquote,h1,h2,h3,h4,h5,h6,.katex-display");
    if (previousBlock && block !== previousBlock) parts.push({ kind: "text", text: "\n" });
    previousBlock = block;
    if (tex != null) parts.push({ kind: "math", text: tex, display });
    else if (code && previousCode === code && parts.at(-1)?.kind === (pre ? "code" : "inline-code")) {
      parts[parts.length - 1].text += range.toString();
    } else parts.push({ kind: pre ? "code" : code ? "inline-code" : "text", text: range.toString() });
    previousCode = code;
  }
  return parts;
}

/**
 * Serialize excerpt parts into a single-line string that preserves each
 * formula as `$...$` TeX so `AnnotationTitle` and exports render real math,
 * bounded to the stored excerpt limit without cutting a formula in half.
 */
export function serializeAnnotationExcerpt(parts: readonly AnnotationExcerptPart[]): string {
  const raw = parts.map((part) => {
    if (part.kind !== "math") return part.text;
    const tex = part.text.replace(/\s+/gu, " ").trim();
    return tex ? `$${tex}$` : "";
  }).join("").replace(/\s+/gu, " ").trim();
  return truncateSafeMathText(raw, excerptLimit);
}

/** Build a TeX-preserving excerpt from the anchored span of a DOM selection. */
export function selectionExcerpt(info: AnnotationIndex, range: Range): string {
  const span = selectionSpan(info.index, range);
  if (!span) return "";
  return serializeAnnotationExcerpt(annotationExcerpt(rangesForSpan(info.index, span.start, span.end)));
}

function nodeAt(index: HighlightIndex, offset: number) {
  let low = 0;
  let high = index.segments.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (index.segments[mid].end <= offset) low = mid + 1;
    else high = mid;
  }
  return index.segments[low]?.node;
}

function headingAt({ headings, index }: AnnotationIndex, offset: number) {
  const node = nodeAt(index, offset);
  if (!node) return undefined;
  let low = 0;
  let high = headings.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    const heading = headings[mid];
    if (heading === node || (heading.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)) low = mid + 1;
    else high = mid;
  }
  const heading = headings[low - 1]?.id;
  return heading && heading.length <= 250 ? heading : undefined;
}

function matchContext(text: string, anchor: AnnotationAnchor, at: number) {
  return text.slice(Math.max(0, at - anchor.prefix.length), at) === anchor.prefix &&
    text.slice(at + anchor.quote.length, at + anchor.quote.length + anchor.suffix.length) === anchor.suffix;
}

function occurrences(text: string, quote: string) {
  const matches: number[] = [];
  for (let start = text.indexOf(quote); start >= 0; start = text.indexOf(quote, start + 1)) matches.push(start);
  return matches;
}

export function createAnnotationAnchor(info: AnnotationIndex, view: HighlightView, range: Range, excerpt: string) {
  const span = selectionSpan(info.index, range);
  if (!span) return null;
  const { text } = info.index;
  const raw = text.slice(span.start, span.end);
  const quote = raw.trim();
  if (!quote || encoder.encode(quote).length > 3000) return null;
  const start = span.start + raw.length - raw.trimStart().length;
  const end = start + quote.length;
  const heading = headingAt(info, start);
  const anchor: AnnotationAnchor = {
    view, start, quote, prefix: text.slice(Math.max(0, start - 32), start), suffix: text.slice(end, end + 32), format: 1,
    ...(heading ? { heading } : {}),
  };
  const ambiguous = quote.includes(formulaBoundary) && occurrences(text, quote).some((at) =>
    at !== start && headingAt(info, at) === heading && matchContext(text, anchor, at));
  const original = excerpt.trim().replace(/\s+/gu, " ");
  return { anchor, sourceVersion: info.version + (ambiguous ? ":ambiguous" : ""), excerpt: truncateSafeMathText(original, excerptLimit) };
}

export function resolveAnnotation(info: AnnotationIndex, { anchor, sourceVersion }: Pick<NewAnnotation, "anchor" | "sourceVersion">) {
  const { index, version } = info;
  const { quote, heading } = anchor;
  if (!quote) return [];
  if (sourceVersion.split(":")[0] === version && index.text.startsWith(quote, anchor.start))
    return rangesForSpan(index, anchor.start, anchor.start + quote.length);
  if (sourceVersion.endsWith(":ambiguous")) return [];

  const matches = occurrences(index.text, quote);
  const withinHeading = matches.filter((at) => headingAt(info, at) === heading);
  const contextual = withinHeading.filter((at) => matchContext(index.text, anchor, at));
  let at = contextual.length === 1 ? contextual[0] : undefined;
  // Match formulas by their source and context after any content change.
  // For prose, unique longer quotations can survive rewriting around them.
  if (at === undefined && !quote.includes(formulaBoundary) && quote.length >= 12 &&
      withinHeading.length === 1 && matches.length === 1) at = withinHeading[0];
  return at === undefined ? [] : rangesForSpan(index, at, at + quote.length);
}
