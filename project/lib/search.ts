import { tagLabel } from "./tag-labels";
import { canonicalTag, tagAliases } from "./tag-aliases";

export type SearchEntry = {
  book: string;
  bookTitle: string;
  bookTitles?: { zh: string; en: string };
  chapter: string;
  category: string;
  titles: string[];
  summaries: string[];
  tags: string[];
};

const TERM_NORMALIZATION_RULES: ReadonlyArray<[RegExp, string]> = [
  [/傅立叶/g, "傅里叶"],
  [/拉氏/g, "拉普拉斯"],
  [/苛西/g, "柯西"],
  [/约当/g, "若尔当"],
  [/勒贝葛/g, "勒贝格"],
  [/里曼/g, "黎曼"],
  [/泰乐/g, "泰勒"],
  [/罗必达/g, "洛必达"],
  [/洛比达/g, "洛必达"],
  [/线代/g, "线性代数"],
  [/高数/g, "数学分析"],
  [/数分/g, "数学分析"],
  [/微方/g, "微分方程"],
  [/解几/g, "解析几何"],
  [/离散(?!数学|应用|概率)/g, "离散数学"],
  [/大物/g, "基础物理"],
  [/大语言模型/g, "llm"],
  [/大模型/g, "llm"],
  [/智能体/g, "agent"],
  [/强化学习/g, "rl"],
  [/c\+\+/g, "cpp"],
];

const baseNormalize = (s: string) => s.normalize("NFKC").toLowerCase();

export function normalizeSearchText(input: string): string {
  let out = baseNormalize(input);
  for (const [pattern, replacement] of TERM_NORMALIZATION_RULES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

export function matchesSubsequence(haystack: string, needle: string): boolean {
  const cleanNeedle = needle.replace(/\s+/g, "");
  if (cleanNeedle.length < 2) return false;
  let idx = 0;
  for (let i = 0; i < haystack.length && idx < cleanNeedle.length; i++) {
    if (haystack[i] === cleanNeedle[idx]) idx++;
  }
  return idx === cleanNeedle.length;
}

const aliases = new Map<string, string[]>();
for (const [alias, tag] of Object.entries(tagAliases)) {
  aliases.set(tag, [...(aliases.get(tag) ?? []), alias]);
}

function indexBlob(parts: string[]): string {
  const raw = baseNormalize(parts.join(" "));
  const normalized = normalizeSearchText(raw);
  return normalized === raw ? raw : `${raw} ${normalized}`;
}

// One immutable catalog per mounted library. Defer normalization until the first query.
export function createSearchIndex<T extends SearchEntry>(entries: T[]) {
  function prepare(entry: T) {
    const titles = indexBlob([entry.bookTitle, ...entry.titles]);
    const tags = entry.tags.flatMap((tag) => {
      const canonical = canonicalTag(tag);
      const label = tagLabel(tag);
      return [tag, canonical, label.zh, label.en, ...(aliases.get(canonical) ?? [])];
    });
    const all = indexBlob([entry.bookTitle, ...entry.titles, ...entry.summaries, ...tags]);
    return { entry, titles, all };
  }

  let rows: ReturnType<typeof prepare>[] | undefined;

  return (query: string, category = "", tag = "") => {
    const tokens = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean);
    const filter = canonicalTag(tag);
    const prepared = (rows ??= entries.map(prepare));

    if (!tokens.length) {
      return prepared
        .filter(({ entry }) => {
          if (category && entry.category !== category) return false;
          if (tag && !entry.tags.some((t) => canonicalTag(t) === filter)) return false;
          return true;
        })
        .map(({ entry }) => entry);
    }

    // Stable title-hit buckets avoid sorting and allocating per-match scores.
    const buckets: T[][] = Array.from({ length: tokens.length + 1 }, () => []);
    next: for (const { entry, titles, all } of prepared) {
      if (category && entry.category !== category) continue;
      if (tag && !entry.tags.some((t) => canonicalTag(t) === filter)) continue;
      let rank = tokens.length;
      for (const token of tokens) {
        if (titles.includes(token)) rank--;
        else if (!all.includes(token)) continue next;
      }
      buckets[rank].push(entry);
    }

    const exact = buckets.flat();
    if (exact.length > 0) return exact;

    // Subsequence fallback ONLY when exact substring produces zero matches.
    const compactQuery = tokens.join("");
    if (compactQuery.length < 2) return [];
    const titleFallback: T[] = [];
    const bodyFallback: T[] = [];
    for (const { entry, titles, all } of prepared) {
      if (category && entry.category !== category) continue;
      if (tag && !entry.tags.some((t) => canonicalTag(t) === filter)) continue;
      if (tokens.every((token) => (token.length >= 2 ? matchesSubsequence(titles, token) : titles.includes(token)))) {
        titleFallback.push(entry);
      } else if (
        tokens.every((token) => (token.length >= 2 ? matchesSubsequence(all, token) : all.includes(token)))
      ) {
        bodyFallback.push(entry);
      }
    }
    return [...titleFallback, ...bodyFallback];
  };
}

export interface SearchableBookLike {
  slug: string;
  title: string;
  displayTitle?: { zh: string; en: string };
  subtitle?: string;
  description?: string;
  author?: string;
  chapters: Array<{
    versions: {
      zh?: { title: string; summary?: string };
      en?: { title: string; summary?: string };
    };
    tags?: string[];
  }>;
}

export function matchBookByQuery(book: SearchableBookLike, query: string): boolean {
  const tokens = normalizeSearchText(query).trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;

  const parts: string[] = [
    book.slug,
    book.title,
    book.displayTitle?.zh ?? "",
    book.displayTitle?.en ?? "",
    book.subtitle ?? "",
    book.description ?? "",
    book.author ?? "",
  ];
  for (const ch of book.chapters) {
    if (ch.versions.zh?.title) parts.push(ch.versions.zh.title);
    if (ch.versions.en?.title) parts.push(ch.versions.en.title);
    if (ch.versions.zh?.summary) parts.push(ch.versions.zh.summary);
    if (ch.versions.en?.summary) parts.push(ch.versions.en.summary);
    if (ch.tags?.length) {
      for (const tag of ch.tags) {
        const canonical = canonicalTag(tag);
        const label = tagLabel(tag);
        parts.push(tag, canonical, label.zh, label.en, ...(aliases.get(canonical) ?? []));
      }
    }
  }

  const blob = indexBlob(parts);
  if (tokens.every((token) => blob.includes(token))) return true;
  const compact = tokens.join("");
  if (compact.length < 2) return false;
  return tokens.every((token) => (token.length >= 2 ? matchesSubsequence(blob, token) : blob.includes(token)));
}
