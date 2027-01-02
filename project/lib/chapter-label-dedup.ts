// Pure helper deciding whether a chapter number prefix duplicates its title.
// Only clearly redundant labels (e.g. `12` vs `第 12 次作业` / `Homework 12`,
// `2020 级 B` vs `B 卷（2020 级）`, `复习` vs `期末复习`) are suppressed.

const TOKEN_RE = /[a-z]+|\d+|\p{Script=Han}+|[\p{L}]+/gu;

function normalizeLabel(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function tokenize(value: string): string[] {
  return normalizeLabel(value).match(TOKEN_RE) ?? [];
}

function canonicalToken(token: string): string {
  return /^\d+$/.test(token) ? token.replace(/^0+(?=\d)/, "") : token;
}

export function isRedundantChapterNumber(numberLabel: string, titles: string[]): boolean {
  const number = normalizeLabel(numberLabel);
  if (!number) return false;
  const numberTokens = tokenize(number);
  if (!numberTokens.length) return false;

  for (const title of titles) {
    const normalizedTitle = normalizeLabel(title);
    if (!normalizedTitle) continue;
    const titleTokens = new Set(tokenize(normalizedTitle).map(canonicalToken));
    let allPresent = true;
    for (const token of numberTokens) {
      const canonical = canonicalToken(token);
      if (/^[a-z0-9]+$/.test(canonical)) {
        if (!titleTokens.has(canonical)) {
          allPresent = false;
          break;
        }
      } else if (!normalizedTitle.includes(token)) {
        // CJK and other non-ASCII script tokens have no word boundaries; allow substring matches.
        allPresent = false;
        break;
      }
    }
    if (allPresent) return true;
  }
  return false;
}
