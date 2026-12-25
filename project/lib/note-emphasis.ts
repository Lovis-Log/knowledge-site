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
// Numbered labels (`定理 1`, `推论 1.1`, `定理 2''`) and named ones
// (`握手定理`, `Stolz 定理`, `动量守恒定律`, `迈耶公式`, `惯性定理`).
const NUMBERED_THEOREM =
  /^(?:定理|推论|引理|命题)(?:\s*\d+(?:\.\d+)*['′’]*)?(?:$|\s*[：:.。]$|\s*[（(])/;
const NUMBERED_PROPERTY = /^性质(?:\s*\d+(?:\.\d+)*)?(?:$|\s*[：:.。]$|\s*[（(])/;
const NAMED_THEOREM_SUFFIX =
  /(?:定理|定律|推论|引理|命题|公式|法则|准则|判据|判别法)(?:\s*[（(][^）)]*[）)])?$/;
const NAMED_PROPERTY_SUFFIX = /性质(?:\s*[（(][^）)]*[）)])?$/;
// Named labels that are prose headings, solution openers, questions, or
// sentences merely mentioning a theorem must stay ordinary paragraphs.
const NAMED_REJECT_PUNCT = /[：:。！？!?；;，,]/;
const NAMED_REJECT_LEAD =
  /^(?:[（(]\s*(?:\d+|[一二三四五六七八九十]+)\s*[）)]|\d+\s*[.．、)）]|[一二三四五六七八九十]+\s*、|为什么|为何|怎样|如何|什么|何时|哪些|哪|关于|浅谈|例题?|习题|练习|证明|分析|思路|方法|步骤|补充|变体|普通版|提示|总结|小结|拓展|延伸|利用|使用|运用|应用|借助|通过|根据|依据|按照|用|解(?=$|[\s\d（(：:.。])|证(?=$|[\s\d（(：:.。])|答(?=$|[\s：:])|法(?=$|[\s\d（(：:.。]))/;
const NAMED_REJECT_WORDS =
  /(?:解法|做法|证法|[对将把][^，。；：:]{0,12}用|^由.+?(?:定理|定律|推论|引理|命题|公式|法则|准则|判据|判别法))/;
const NOTE_LABELS = /^(补充说明|说明|适用条件|条件核对)(?:$|\s*[：:]|\s*[（(])/;

function theoremPropertyKind(value: string): "theorem" | "property" | undefined {
  if (!value) return undefined;
  if (NUMBERED_THEOREM.test(value)) return "theorem";
  if (NUMBERED_PROPERTY.test(value)) return "property";
  if (
    NAMED_REJECT_PUNCT.test(value) ||
    NAMED_REJECT_LEAD.test(value) ||
    NAMED_REJECT_WORDS.test(value)
  ) {
    return undefined;
  }
  if (NAMED_PROPERTY_SUFFIX.test(value)) return "property";
  if (NAMED_THEOREM_SUFFIX.test(value)) return "theorem";
  return undefined;
}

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
    theoremPropertyKind(value) !== undefined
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
  const theoremKind = theoremPropertyKind(value);
  if (theoremKind === "theorem") {
    return {
      emphasis: "key",
      className: "em-key math-item-card",
      cardKind: "theorem",
      cardLabel: cleanCardLabel(value),
    };
  }
  if (theoremKind === "property") {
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

const VARIANT_FOLD_PREFIX =
  /^(?:解法|方法|证法|法)\s*(?:[一二三四五六七八九十]+|\d+)?(?:\s*[（(][^）)]*[）)])?/;

function variantFold(value: string, wholeLabel: boolean): { meta: CampusFoldMeta; label: string } | undefined {
  const match = VARIANT_FOLD_PREFIX.exec(value);
  if (!match) return undefined;
  const rest = value.slice(match[0].length);
  // Reject narrative prose such as 「方法二不需要找前驱…」.
  if (rest && !/^(?:$|\s|[：:.。]|[（(])/.test(rest)) return undefined;
  const prefix = match[0].trim();
  if (!prefix) return undefined;
  // Require a qualifier or punctuation; bare words like 「法线」 never reach here.
  const isProof = /^证法/.test(prefix);
  return {
    meta: {
      zh: (wholeLabel ? cleanCardLabel(value) : prefix) || prefix,
      en: isProof ? "Proof" : "Solution",
      kind: isProof ? "proof" : "solution",
    },
    label: prefix,
  };
}

/**
 * Classifies prose-level proof, solution, homework analysis, and hint openers.
 * Deliberately rejects compound nouns like "证明思路" / "解空间" / "答案速查" and
 * narrative prose like "证明中真正要照顾的是…" / "解题顺序固定为…".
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
  if (/^推导(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "推导", en: "Derivation", kind: "proof" };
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
  if (/^(?:解答|求解)(?:$|\s*[：:.。]|\s*[（(]|\s)/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  const variant = variantFold(value, true);
  if (variant) return variant.meta;
  if (/^解(?:$|\s*[：:.。]|\s*[（(]|\s*\d+)/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^(?:解析|补充解析)(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "解析", en: "Analysis", kind: "analysis" };
  }
  if (/^思路(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "思路", en: "Approach", kind: "analysis" };
  }
  if (/^分析(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "分析", en: "Analysis", kind: "analysis" };
  }
  if (/^答案\s*[：:]/.test(value)) {
    return { zh: "答案", en: "Answer", kind: "solution" };
  }
  if (/^答(?:$|\s*[：:])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  return undefined;
}

/**
 * Plain-paragraph opener detection. Returns both the fold metadata and the
 * matched leading label (needed to tell sub-numbered continuations apart).
 */
export function campusPlainProseFold(
  text: string,
): { meta: CampusFoldMeta; label: string } | undefined {
  const value = text.trimStart();
  if (!value) return undefined;
  const keyword = (
    re: RegExp,
    meta: CampusFoldMeta,
  ): { meta: CampusFoldMeta; label: string } | undefined => {
    const match = re.exec(value);
    return match ? { meta, label: match[0].trim() } : undefined;
  };
  const parenthetical = (): { meta: CampusFoldMeta; label: string } | undefined => {
    const match = /^(补充证明|另证|原证明|证明要点|证明|证)\s*[（(][^）)]*[）)]/.exec(value);
    if (!match) return undefined;
    const head = match[1];
    const label = match[0].trim();
    if (head === "补充证明") return { meta: { zh: "补充证明", en: "Supplemental proof", kind: "proof" }, label };
    if (head === "另证") return { meta: { zh: "另证", en: "Alternative proof", kind: "proof" }, label };
    return { meta: { zh: "证明", en: "Proof", kind: "proof" }, label };
  };
  return (
    keyword(/^补充证明(?=$|\s*[：:.。]|\s*[（(])/, { zh: "补充证明", en: "Supplemental proof", kind: "proof" }) ??
    keyword(/^另证(?=$|\s*[：:.。]|\s*[（(])/, { zh: "另证", en: "Alternative proof", kind: "proof" }) ??
    parenthetical() ??
    keyword(/^(?:原证明|证明要点|证明|证)(?=$|\s*[：:.。]|\s*[（(])/, { zh: "证明", en: "Proof", kind: "proof" }) ??
    keyword(/^推导(?=$|\s*[：:.。]|\s*[（(])/, { zh: "推导", en: "Derivation", kind: "proof" }) ??
    keyword(/^补充解答(?=$|\s*[：:.。]|\s*[（(])/, { zh: "补充解答", en: "Supplemental solution", kind: "solution" }) ??
    keyword(/^(?:教师解答|教师答案)(?=$|[\s　A-Da-d（(：:.。])/, { zh: "教师解答", en: "Instructor solution", kind: "solution" }) ??
    keyword(/^课件解答(?=$|\s*[：:.。]|\s*[（(])/, { zh: "课件解答", en: "Slide solution", kind: "solution" }) ??
    keyword(/^教材答案(?=$|\s*[：:.。]|\s*[（(])/, { zh: "教材答案", en: "Textbook answer", kind: "solution" }) ??
    keyword(/^参考答案(?=$|\s*[：:.。]|\s*[（(])/, { zh: "参考答案", en: "Reference answer", kind: "solution" }) ??
    keyword(/^参考程序(?=$|\s*[：:.。]|\s*[（(])/, { zh: "参考程序", en: "Reference code", kind: "solution" }) ??
    (() => {
      const variant = variantFold(value, false);
      if (variant) return { meta: variant.meta, label: variant.meta.zh };
      return undefined;
    })() ??
    keyword(/^(?:解答|求解)(?=$|\s*[：:.。]|\s*[（(]|\s)/, { zh: "解答", en: "Solution", kind: "solution" }) ??
    (() => {
      const sub = /^解\s*(?:[（(]\s*(?:\d+|[一二三四五六七八九十]+)\s*[）)]|\d+)/.exec(value);
      if (sub) {
        const rest = value.slice(sub[0].length);
        if (!rest || /^(?:$|\s|[：:.。]|[（(])/.test(rest)) {
          return { meta: { zh: "解答", en: "Solution", kind: "solution" } as CampusFoldMeta, label: sub[0].trim() };
        }
      }
      return keyword(/^解(?=$|\s*[：:.。]|\s*[（(])/, { zh: "解答", en: "Solution", kind: "solution" });
    })() ??
    keyword(/^(?:解析|补充解析)(?=$|\s*[：:.。]|\s*[（(])/, { zh: "解析", en: "Analysis", kind: "analysis" }) ??
    (() => {
      const hint = /^(思路|分析)(?=$|\s*[：:.。]|\s*[（(])/.exec(value);
      if (!hint) return undefined;
      const meta: CampusFoldMeta =
        hint[1] === "思路"
          ? { zh: "思路", en: "Approach", kind: "analysis" }
          : { zh: "分析", en: "Analysis", kind: "analysis" };
      return { meta, label: hint[1] };
    })() ??
    keyword(/^答案\s*[：:]/, { zh: "答案", en: "Answer", kind: "solution" }) ??
    keyword(/^答(?=$|\s*[：:])/, { zh: "解答", en: "Solution", kind: "solution" })
  );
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
  const kind = theoremPropertyKind(value);
  if (kind) {
    return { kind, label: cleanCardLabel(value) };
  }
  const exampleStarter =
    /^(?:例题|课堂例题)(?:$|\s*[：:.．。]|\s*[（(])/.test(value) ||
    /^例\s*[：:]\s*\S/.test(value) ||
    // Title inside bold: `**例 2.1 质点与均匀杆的引力**`, `**例4.4 计算圆柱体的体积**`.
    /^例\s*\d+(?:\.\d+)+\s+\S/.test(value) ||
    /^例(?:\s*\d+(?:[.\-—]\d+)*)?(?:$|\s*[：:.．。]$|\s*[（(])/.test(value);
  if (exampleStarter) {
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
