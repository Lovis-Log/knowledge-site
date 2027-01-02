// Pure, dependency-free matcher shared by catalog search and highlight rendering.
// Semantics stay contiguous-substring based after NFKC + whitespace collapse +
// lowercasing; no space-separated token splitting is introduced here.

export type SearchMatch = { start: number; end: number };

type NormalizedText = {
  text: string;
  starts: number[];
  ends: number[];
};

const WHITESPACE = /\s/;
const COMBINING_MARK = /\p{M}/u;

/** Normalize one original cluster while recording the original UTF-16 range that produced each normalized code unit. */
function normalizeWithMap(input: string): NormalizedText {
  let text = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let pendingWsStart = -1;
  let pendingWsEnd = -1;

  const flushWhitespace = () => {
    if (pendingWsStart < 0) return;
    // Leading whitespace is trimmed because text is still empty here.
    if (text.length > 0) {
      text += " ";
      starts.push(pendingWsStart);
      ends.push(pendingWsEnd);
    }
    pendingWsStart = -1;
    pendingWsEnd = -1;
  };

  let index = 0;
  while (index < input.length) {
    const codePoint = input.codePointAt(index)!;
    const unit = String.fromCodePoint(codePoint);
    let end = index + unit.length;
    // Keep combining marks with their starter so NFKC can compose them (e.g. e + U+0301 -> é).
    while (end < input.length) {
      const nextCodePoint = input.codePointAt(end)!;
      const next = String.fromCodePoint(nextCodePoint);
      if (!COMBINING_MARK.test(next)) break;
      end += next.length;
    }

    const normalizedCluster = input.slice(index, end).normalize("NFKC").toLowerCase();
    for (const char of normalizedCluster) {
      if (WHITESPACE.test(char)) {
        if (pendingWsStart < 0) {
          pendingWsStart = index;
          pendingWsEnd = end;
        } else {
          pendingWsEnd = end;
        }
        continue;
      }
      flushWhitespace();
      text += char;
      // Map each UTF-16 code unit of an expansion (e.g. ﬃ -> ffi) back to the whole source cluster.
      for (let offset = 0; offset < char.length; offset++) {
        starts.push(index);
        ends.push(end);
      }
    }
    index = end;
  }

  return { text, starts, ends };
}

/** Canonical query form: NFKC, collapsed whitespace, trimmed and lowercased. */
export function normalizeSearchQuery(query: string): string {
  return normalizeWithMap(query).text;
}

/** Contiguous normalized substring check; an empty query matches everything (existing catalog behavior). */
export function matchesSearchQuery(text: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  return normalizeWithMap(text).text.includes(normalizedQuery);
}

/**
 * Lightweight projection of inline annotation Markdown to visible text so
 * search filtering matches queries spanning inline formatting tags (e.g.
 * `linear **algebra**` or `**核心**结论`) without importing Remark/Markdown.
 */
export function stripInlineMarkdownForSearch(markdown: string): string {
  if (!markdown) return "";
  return markdown
    .replace(/<\/?lm-[lbr]{1,3}>/gi, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|~~)/g, "")
    .replace(/`+/g, "")
    .replace(/<br\s*\/?>/gi, " ");
}

/**
 * Find normalized matches in `text` and map them back to UTF-16 ranges in the
 * original string. Overlapping/adjacent ranges are merged and boundaries never
 * fall inside a surrogate pair.
 */
export function findSearchMatches(text: string, query: string): SearchMatch[] {
  const needle = normalizeSearchQuery(query);
  if (!needle || !text) return [];

  const { text: haystack, starts, ends } = normalizeWithMap(text);
  const matches: SearchMatch[] = [];
  if (haystack.length < needle.length) return matches;

  let from = 0;
  const last = haystack.length - needle.length;
  while (from <= last) {
    const at = haystack.indexOf(needle, from);
    if (at < 0) break;
    const start = starts[at];
    const end = ends[at + needle.length - 1];
    const previous = matches[matches.length - 1];
    if (previous && start <= previous.end) {
      if (end > previous.end) previous.end = end;
    } else {
      matches.push({ start, end });
    }
    from = at + 1;
  }
  return matches;
}
