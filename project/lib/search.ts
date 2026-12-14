import { tagLabel } from './tag-labels';
import { canonicalTag, tagAliases } from './tag-aliases';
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
const normalize = (s: string) => s.normalize('NFKC').toLowerCase();
const aliases = new Map<string, string[]>();
for (const [alias, tag] of Object.entries(tagAliases)) {
    aliases.set(tag, [...(aliases.get(tag) ?? []), alias]);
}

// One immutable catalog per mounted library. Defer normalization until the first query.
export function createSearchIndex<T extends SearchEntry>(entries: T[]) {
    function prepare(entry: T) {
        const titles = normalize([entry.bookTitle, ...entry.titles].join(' '));
        const tags = entry.tags.flatMap(tag => {
            const canonical = canonicalTag(tag), label = tagLabel(tag);
            return [tag, canonical, label.zh, label.en, ...(aliases.get(canonical) ?? [])];
        });
        return { entry, titles, all: normalize([titles, ...entry.summaries, ...tags].join(' ')) };
    }
    let rows: ReturnType<typeof prepare>[] | undefined;
    return (query: string, category = '', tag = '') => {
        const tokens = normalize(query).trim().split(/\s+/).filter(Boolean);
        const filter = canonicalTag(tag);
        // Stable title-hit buckets avoid sorting and allocating per-match scores.
        const buckets: T[][] = Array.from({ length: tokens.length + 1 }, () => []);
        next: for (const { entry, titles, all } of rows ??= entries.map(prepare)) {
            if (category && entry.category !== category) continue;
            if (tag && !entry.tags.some(t => canonicalTag(t) === filter)) continue;
            let rank = tokens.length;
            for (const token of tokens) {
                if (titles.includes(token)) rank--;
                else if (!all.includes(token)) continue next;
            }
            buckets[rank].push(entry);
        }
        return buckets.flat();
    };
}
