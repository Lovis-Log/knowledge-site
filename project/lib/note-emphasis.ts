/**
 * Semantic classification for campus course blockquotes, knowledge cards,
 * and foldable proof/solution blocks across the five interactive campus books.
 */
export type NoteEmphasis = "key" | "proof";

export type CampusCardKind = "theorem" | "property" | "example" | "key" | "pitfall" | "problem";

export type CampusFoldKind = "proof" | "solution" | "analysis";

export interface CampusFoldMeta {
  zh: string;
  en: string;
  kind: CampusFoldKind;
}

export interface BlockquoteCardMeta {
  emphasis?: NoteEmphasis;
  className?: string;
  cardKind?: CampusCardKind;
  cardLabel?: string;
}

// Key takeaways, pitfalls, and notices (optionally carrying a subtitle via `：` or `（...）`).
const KEY_TAKEAWAY_LABELS = /^(关键结论|理解关键|核心结论|核心要点|要点|参数题的通用原则)(?:$|\s*[：:]|\s*[（(])/;
const PITFALL_LABELS = /^(易错点|易混点|注意|原参考程序与题意不符之处)(?:$|\s*[：:]|\s*[（(])/;
const STANDALONE_PROBLEM = /^题目\s*[：:]?$/;
const QUOTED_THEOREM = /^(定理|推论|引理|命题)(?:\s*\d+(?:\.\d+)*['’]?)?(?:$|\s*[：:.。]$|\s*[（(])/;
const QUOTED_PROPERTY = /^性质(?:\s*\d+(?:\.\d+)*)?(?:$|\s*[：:.。]$|\s*[（(])/;
const NOTE_LABELS = /^(补充说明|说明|适用条件|条件核对)(?:$|\s*[：:]|\s*[（(])/;

// Proof blockquotes (`补充证明` / `另证`, optionally followed by punctuation or parenthetical note).
// Deliberately does NOT match `证明` or `补充证明与说明`.
const PROOF_BLOCKQUOTE_LABELS = /^(?:补充证明|另证)(?:$|\s*[：:]|\s*[（(])/;

export function noteEmphasis(label: string): NoteEmphasis | undefined {
  const value = label.trim();
  if (!value) return undefined;
  if (PROOF_BLOCKQUOTE_LABELS.test(value)) return "proof";
  if (
    STANDALONE_PROBLEM.test(value) ||
    KEY_TAKEAWAY_LABELS.test(value) ||
    PITFALL_LABELS.test(value) ||
    QUOTED_THEOREM.test(value) ||
    QUOTED_PROPERTY.test(value)
  ) {
    return "key";
  }
  return undefined;
}

function cleanCardLabel(label: string): string {
  return label.trim().replace(/[：:。．]+$/u, "").trim();
}

/**
 * Classifies a blockquote's opening bold label for campus styling and card discovery.
 * Keeps `> **题目**` as `data-note-emphasis="key"` without `.em-key` so OJ problem
 * statements retain warm card chrome without being mistaken for key conclusions.
 */
export function classifyBlockquote(label: string): BlockquoteCardMeta {
  const value = label.trim();
  if (!value) return {};
  if (PROOF_BLOCKQUOTE_LABELS.test(value)) {
    return { emphasis: "proof" };
  }
  if (STANDALONE_PROBLEM.test(value)) {
    return { emphasis: "key", cardKind: "problem", cardLabel: cleanCardLabel(value) };
  }
  if (QUOTED_THEOREM.test(value)) {
    return {
      emphasis: "key",
      className: "em-key math-item-card",
      cardKind: "theorem",
      cardLabel: cleanCardLabel(value),
    };
  }
  if (QUOTED_PROPERTY.test(value)) {
    return {
      emphasis: "key",
      className: "em-key math-item-card",
      cardKind: "property",
      cardLabel: cleanCardLabel(value),
    };
  }
  if (PITFALL_LABELS.test(value)) {
    return {
      emphasis: "key",
      className: "em-key",
      cardKind: "pitfall",
      cardLabel: cleanCardLabel(value),
    };
  }
  if (KEY_TAKEAWAY_LABELS.test(value)) {
    return {
      emphasis: "key",
      className: "em-key",
      cardKind: "key",
      cardLabel: cleanCardLabel(value),
    };
  }
  if (NOTE_LABELS.test(value)) {
    return { className: "em-note" };
  }
  return {};
}

/**
 * Classifies blockquotes that should collapse into `.fold-proof` under campus interactive mode.
 */
export function campusBlockquoteFold(label: string): CampusFoldMeta | undefined {
  const value = label.trim();
  if (!value) return undefined;
  if (/^补充证明(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "补充证明", en: "Supplemental proof", kind: "proof" };
  }
  if (/^另证(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "另证", en: "Alternative proof", kind: "proof" };
  }
  if (/^补充解答(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "补充解答", en: "Supplemental solution", kind: "solution" };
  }
  if (/^教师解答(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "教师解答", en: "Instructor solution", kind: "solution" };
  }
  if (/^课件解答(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "课件解答", en: "Slide solution", kind: "solution" };
  }
  if (/^证明(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "证明", en: "Proof", kind: "proof" };
  }
  if (/^(?:解答|参考解答)(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^(?:解析|补充解析)(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "解析", en: "Analysis", kind: "analysis" };
  }
  return undefined;
}

/**
 * Classifies prose-level proof, solution, or homework analysis openers.
 * Deliberately rejects compound nouns like "证明思路" / "解空间" / "答案速查".
 */
export function campusProseFold(label: string): CampusFoldMeta | undefined {
  const value = label.trim();
  if (!value) return undefined;
  if (/^补充证明(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "补充证明", en: "Supplemental proof", kind: "proof" };
  }
  if (/^另证(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "另证", en: "Alternative proof", kind: "proof" };
  }
  if (/^(?:原证明|证明要点|证明|证)(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "证明", en: "Proof", kind: "proof" };
  }
  if (/^补充解答(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "补充解答", en: "Supplemental solution", kind: "solution" };
  }
  if (/^(?:教师解答|教师答案)(?:$|[\s　A-Da-d（(：:.。])/.test(value)) {
    return { zh: "教师解答", en: "Instructor solution", kind: "solution" };
  }
  if (/^课件解答(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "课件解答", en: "Slide solution", kind: "solution" };
  }
  if (/^教材答案(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "教材答案", en: "Textbook answer", kind: "solution" };
  }
  if (/^参考答案(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "参考答案", en: "Reference answer", kind: "solution" };
  }
  if (/^参考程序(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "参考程序", en: "Reference code", kind: "solution" };
  }
  if (/^(?:解答|求解)(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^解法(?:[一二三四五六七八九十\d]+)?(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    const clean = cleanCardLabel(value);
    return { zh: clean, en: "Solution", kind: "solution" };
  }
  if (/^解(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^(?:解析|补充解析)(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "解析", en: "Analysis", kind: "analysis" };
  }
  if (/^答案\s*[：:]/.test(value)) {
    return { zh: "答案", en: "Answer", kind: "solution" };
  }
  return undefined;
}

/**
 * Classifies prose-level theorem, property, corollary, lemma, or example starters
 * that receive `.math-item-card` containers under campus interactive mode.
 */
export function campusCardStarter(
  label: string,
): { kind: Extract<CampusCardKind, "theorem" | "property" | "example">; label: string } | undefined {
  const value = label.trim();
  if (!value) return undefined;
  if (/^(?:定理|推论|引理|命题)(?:\s*\d+(?:\.\d+)*['’]?)?(?:$|\s*[：:.。]$|\s*[（(])/.test(value)) {
    return { kind: "theorem", label: cleanCardLabel(value) };
  }
  if (/^性质(?:\s*\d+(?:\.\d+)*)?(?:$|\s*[：:.。]$|\s*[（(])/.test(value)) {
    return { kind: "property", label: cleanCardLabel(value) };
  }
  if (/^(?:例题|例)(?:\s*\d+(?:[.\-—]\d+)*)?(?:$|\s*[：:.．。]$|\s*[（(])/.test(value)) {
    return { kind: "example", label: cleanCardLabel(value) };
  }
  return undefined;
}

const KEY_LABELS = /^(题目|关键结论|理解关键|注意|易错点|易混点)$/;

export function defaultNoteEmphasis(label: string): NoteEmphasis | undefined {
  const value = label.trim();
  // Both `**补充证明**：` and `**补充证明：**` are used in the notes.
  if (/^补充证明\s*[：:]?$/.test(value)) return "proof";
  return KEY_LABELS.test(value) ? "key" : undefined;
}
