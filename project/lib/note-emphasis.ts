/**
 * Semantic classification for study blockquotes, knowledge cards,
 * and foldable proof/solution/appendix/translation blocks across all
 * interactive books (campus STEM, professional courses, AI Era, English news,
 * and non-original curated notes).
 */
export type NoteEmphasis = "key" | "proof";

export type CampusCardKind =
  | "theorem"
  | "property"
  | "example"
  | "key"
  | "pitfall"
  | "problem"
  | "pattern"
  | "expression"
  | "term";

export type CampusFoldKind = "proof" | "solution" | "analysis" | "appendix" | "translation";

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

// Key takeaways, pitfalls, patterns, expressions, and notices (optionally carrying a subtitle via `：` or `（...）`).
const KEY_TAKEAWAY_LABELS =
  /^(?:关键结论|理解关键|核心结论|核心要点|核心观点|核心框架|核心判断|要点|总结|小结|本章小结|阅读提醒|参数题的通用原则|Key takeaway|Key conclusion|Core insight|Core principle|Core framework|Takeaway|Summary|Recap)(?=$|\s*[：:]|\s*[（(]|\u3000)/i;
const PITFALL_LABELS =
  /^(?:误区|易错点|易混点|注意|常见误区|常见错误|避坑|边界与局限|原参考程序与题意不符之处|Pitfall|Common pitfall|Common mistake|Caution|Watch out|Limitation)(?=$|\s*[：:]|\s*[（(]|\u3000)/i;
const PATTERN_LABELS =
  /^(?:架构对比|设计模式|设计原则|核心\s*Trade-?off|关键权衡|工程实践|工作流模式|决策原则|Architecture comparison|Design pattern|Design principle|Key trade-?off|Trade-?off|Engineering pattern|Workflow pattern)(?:$|\s*[：:]|\s*[（(])/i;
const EXPRESSION_LABELS =
  /^(?:地道表达|核心表达|高频搭配|长难句|写作迁移|Useful expression|Key expression|Idiom)(?:$|\s*[：:]|\s*[（(])/i;
const STANDALONE_PROBLEM = /^(?:题目|Problem)\s*[：:]?$/i;

// Numbered labels (`定理 1`, `推论 1.1`, `定理 2''`, `Theorem 1`) and named ones
// (`握手定理`, `Stolz 定理`, `动量守恒定律`, `迈耶公式`, `惯性定理`).
const NUMBERED_THEOREM =
  /^(?:(?:定理|推论|引理|命题)(?:\s*\d+(?:\.\d+)*['′’]*)?|(?:Theorem|Corollary|Lemma|Proposition)(?:\s+\d+(?:\.\d+)*['′’]*)?)(?:$|\s*[：:.。]$|\s*[（(])/i;
const NUMBERED_PROPERTY =
  /^(?:性质(?:\s*\d+(?:\.\d+)*)?|Property(?:\s+\d+(?:\.\d+)*)?)(?:$|\s*[：:.。]$|\s*[（(])/i;
const NAMED_THEOREM_SUFFIX =
  /(?:定理|定律|推论|引理|命题|公式|法则|准则|判据|判别法)(?:\s*[（(][^）)]*[）)])?$/;
const NAMED_PROPERTY_SUFFIX = /性质(?:\s*[（(][^）)]*[）)])?$/;
const GENERIC_FORMULA = /^(?:一般|常用|基本|上述|该)公式$/;

// Logical inference rules only. Engineering conventions and grading rules
// are ordinary prose even when their labels end in “规则”.
export function isInferenceRule(label: string): boolean {
  return /^(?:(?:全称|存在)量词(?:消去|引入)|置换|归结|(?:约束变元的?)?换名|代入|假言推理|拒取|合取|化简|附加)规则(?:\s*[（(][A-Z]{1,4}[）)])?$/.test(label.trim());
}
// Named labels that are prose headings, solution openers, questions, or
// sentences merely mentioning a theorem must stay ordinary paragraphs.
const NAMED_REJECT_PUNCT = /[：:。！？!?；;，,]/;
const NAMED_REJECT_LEAD =
  /^(?:[（(]\s*(?:\d+|[一二三四五六七八九十]+)\s*[）)]|\d+\s*[.．、)）]|[一二三四五六七八九十]+\s*、|为什么|为何|怎样|如何|什么|何时|哪些|哪|关于|浅谈|例题?|习题|练习|证明|分析|思路|方法|步骤|补充|变体|普通版|提示|总结|小结|拓展|延伸|利用|使用|运用|应用|借助|通过|根据|依据|按照|用|解(?=$|[\s\d（(：:.。])|证(?=$|[\s\d（(：:.。])|答(?=$|[\s：:])|法(?=$|[\s\d（(：:.。]))/;
const NAMED_REJECT_WORDS =
  /(?:解法|做法|证法|[对将把][^，。；：:]{0,12}用|^由.+?(?:定理|定律|推论|引理|命题|公式|法则|准则|判据|判别法))/;
const NOTE_LABELS = /^(?:补充说明|说明|适用条件|条件核对|Note|Remark|Condition)(?:$|\s*[：:]|\s*[（(])/i;

function theoremPropertyKind(value: string): "theorem" | "property" | undefined {
  if (!value) return undefined;
  if (NUMBERED_THEOREM.test(value)) return "theorem";
  if (NUMBERED_PROPERTY.test(value)) return "property";
  if (
    GENERIC_FORMULA.test(value) ||
    NAMED_REJECT_PUNCT.test(value) ||
    NAMED_REJECT_LEAD.test(value) ||
    NAMED_REJECT_WORDS.test(value)
  ) {
    return undefined;
  }
  if (NAMED_PROPERTY_SUFFIX.test(value)) return "property";
  if (NAMED_THEOREM_SUFFIX.test(value) || isInferenceRule(value)) return "theorem";
  return undefined;
}

// Proof blockquotes (`补充证明` / `另证` / legacy instructor proofs / AI supplements,
// optionally followed by punctuation or parenthetical note). Deliberately does NOT
// match bare `证明` or `补充证明与说明`.
const PROOF_BLOCKQUOTE_LABELS =
  /^(?:补充证明|另证|(?:教师|老师|课件|教材)\s*证明(?:[一二三四五六七八九十\d]+)?|AI\s*补充\s*证明|(?:AI[\s-]*)?supplement(?:al|ary)?\s+proof|(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?|Lecturer(?:['’]s)?|Slide|Textbook)\s+proofs?)(?=$|\s*[：:]|\s*[（(]|\s)/i;

// Older notes used source-qualified labels (`教师解答`, `教师证明`, `课件解答`,
// `教材答案`, ...), while AI-written supplements carry `AI补充` / `AI 补充解答`.
// Recognise both families everywhere and render neutral fold labels: 解答 / 证明,
// except supplemental labels, which keep 「补充」 (and English equivalents).
interface FoldLabelMatch {
  meta: CampusFoldMeta;
  label: string;
}

function legacyLabelBoundary(rest: string): boolean {
  return !rest || /^[\s　A-Da-d：:.。，,；;（(、\-—]/.test(rest);
}

function legacyOrAiFoldMeta(value: string): FoldLabelMatch | undefined {
  const input = value.trim();
  if (!input) return undefined;

  const result = (meta: CampusFoldMeta, label: string): FoldLabelMatch => ({ meta, label });

  const solution = (label: string) => result({ zh: "解答", en: "Solution", kind: "solution" }, label);
  const proof = (label: string) => result({ zh: "证明", en: "Proof", kind: "proof" }, label);
  const alternative = (label: string) =>
    result({ zh: "另解", en: "Alternative solution", kind: "solution" }, label);

  // Legacy instructor / slide / textbook markers (Chinese).
  let match = /^(?:教师|老师|课件|教材)\s*(?:解答|答案|题解)/.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) return solution(match[0].trim());

  match = /^(?:教师|老师|课件|教材)\s*(?:证明|证法)(?:[一二三四五六七八九十\d]+)?/.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) return proof(match[0].trim());

  match = /^(?:教师|老师)\s*另解/.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) return alternative(match[0].trim());

  match = /^(?:教师|老师)\s*另证/.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "另证", en: "Alternative proof", kind: "proof" }, match[0].trim());
  }

  // AI supplements (Chinese): keep 「补充」 in the displayed label.
  match = /^(?:AI|人工智能)\s*补充\s*(?:证明|证)/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充证明", en: "Supplemental proof", kind: "proof" }, match[0].trim());
  }
  match = /^(?:AI|人工智能)\s*补充\s*(?:解析|分析)/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充解析", en: "Supplemental analysis", kind: "analysis" }, match[0].trim());
  }
  match = /^(?:AI|人工智能)\s*补充\s*(?:解答|答案|求解|解)/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充解答", en: "Supplemental solution", kind: "solution" }, match[0].trim());
  }
  match = /^(?:AI|人工智能)\s*补充/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充", en: "Supplement", kind: "solution" }, match[0].trim());
  }

  // Legacy instructor / slide / textbook markers (English).
  match = /^(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?|Lecturer(?:['’]s)?|Slide|Textbook)\s+(?:worked\s+)?(?:solutions?|answers?)/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) return solution(match[0].trim());

  match = /^(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?|Lecturer(?:['’]s)?|Slide|Textbook)\s+proofs?/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) return proof(match[0].trim());

  match = /^(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?)\s+(?:alternative|alternate)\s+solutions?/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) return alternative(match[0].trim());

  match = /^(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?)\s+(?:alternative|alternate)\s+proofs?/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "另证", en: "Alternative proof", kind: "proof" }, match[0].trim());
  }

  // Supplemental / AI supplements (English): keep "Supplemental"/"Supplement".
  match = /^(?:AI[\s-]*)?supplement(?:al|ary)?\s+proofs?/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充证明", en: "Supplemental proof", kind: "proof" }, match[0].trim());
  }
  match = /^(?:AI[\s-]*)?supplement(?:al|ary)?\s+(?:solutions?|answers?)/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充解答", en: "Supplemental solution", kind: "solution" }, match[0].trim());
  }
  match = /^(?:AI[\s-]*)?supplement(?:al|ary)?\s+(?:analys[ie]s|explanation)/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充解析", en: "Supplemental analysis", kind: "analysis" }, match[0].trim());
  }
  match = /^AI[\s-]*supplement(?:al|ary)?/i.exec(input);
  if (match && legacyLabelBoundary(input.slice(match[0].length))) {
    return result({ zh: "补充", en: "Supplement", kind: "solution" }, match[0].trim());
  }

  return undefined;
}

export function noteEmphasis(label: string): NoteEmphasis | undefined {
  const value = label.trim();
  if (!value) return undefined;
  if (PROOF_BLOCKQUOTE_LABELS.test(value)) return "proof";
  if (
    STANDALONE_PROBLEM.test(value) ||
    KEY_TAKEAWAY_LABELS.test(value) ||
    PITFALL_LABELS.test(value) ||
    PATTERN_LABELS.test(value) ||
    EXPRESSION_LABELS.test(value) ||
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
 * Classifies a blockquote's opening bold label for study styling and card discovery.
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
  if (PATTERN_LABELS.test(value)) {
    return {
      emphasis: "key",
      className: "em-key math-item-card",
      cardKind: "pattern",
      cardLabel: cleanCardLabel(value),
    };
  }
  if (EXPRESSION_LABELS.test(value)) {
    return {
      emphasis: "key",
      className: "em-key",
      cardKind: "expression",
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
 * Classifies blockquotes that should collapse into `.fold-proof` under study interactive mode.
 */
export function campusBlockquoteFold(label: string): CampusFoldMeta | undefined {
  const value = label.trim();
  if (!value) return undefined;
  const legacy = legacyOrAiFoldMeta(value);
  if (legacy) return legacy.meta;
  if (/^补充证明(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "补充证明", en: "Supplemental proof", kind: "proof" };
  }
  if (/^另证(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "另证", en: "Alternative proof", kind: "proof" };
  }
  if (/^另解(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "另解", en: "Alternative solution", kind: "solution" };
  }
  if (/^补充解答(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "补充解答", en: "Supplemental solution", kind: "solution" };
  }
  if (/^教师解答(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^课件解答(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^(?:证明|推导)(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return value.startsWith("推导")
      ? { zh: "推导", en: "Derivation", kind: "proof" }
      : { zh: "证明", en: "Proof", kind: "proof" };
  }
  if (/^(?:解答|参考解答|参考答案|自测答案|答案与解析)(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    if (value.startsWith("参考答案") || value.startsWith("自测答案")) {
      return { zh: "参考答案", en: "Reference answer", kind: "solution" };
    }
    if (value.startsWith("答案与解析")) {
      return { zh: "答案与解析", en: "Answer & analysis", kind: "solution" };
    }
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^(?:解析|补充解析)(?:$|\s*[：:]|\s*[（(])/.test(value)) {
    return { zh: "解析", en: "Analysis", kind: "analysis" };
  }
  // English proof / solution / answer blockquotes (bilingual STEM & AI notes)
  if (/^Supplemental proof(?:$|\s*[:(])/i.test(value)) {
    return { zh: "补充证明", en: "Supplemental proof", kind: "proof" };
  }
  if (/^Alternative proof(?:$|\s*[:(])/i.test(value)) {
    return { zh: "另证", en: "Alternative proof", kind: "proof" };
  }
  if (/^(?:Proof|Derivation)(?:$|\s*[:(])/i.test(value)) {
    return /^derivation/i.test(value)
      ? { zh: "推导", en: "Derivation", kind: "proof" }
      : { zh: "证明", en: "Proof", kind: "proof" };
  }
  if (/^(?:Reference answer|Answer|Self-check answer)(?:$|\s*[:(])/i.test(value)) {
    return { zh: "参考答案", en: "Reference answer", kind: "solution" };
  }
  if (/^(?:Solution|Worked solution)(?:$|\s*[:(])/i.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  // Explicit heavy-attachment / appendix folds (AI Era, CS engineering, tutorials, curated notes).
  // Preserve the full descriptive subtitle on the fold bar (e.g. `附录：记忆检索 Tool Schema（JSON）`).
  if (
    /^(?:附录|完整代码|完整实现|Prompt\s*模板|提示词模板|Tool\s*Schema|配置模板|JSON\s*Schema|实验细节|详细推导|详细步骤)(?:$|\s*[：:]|\s*[（(])/i.test(
      value,
    )
  ) {
    const cleaned = cleanCardLabel(value);
    return { zh: cleaned, en: cleaned, kind: "appendix" };
  }
  if (
    /^(?:Appendix|Full code|Full implementation|Prompt template|Config template|Implementation details|Detailed derivation)(?:$|\s*[:(])/i.test(
      value,
    )
  ) {
    const cleaned = cleanCardLabel(value);
    return { zh: cleaned, en: cleaned, kind: "appendix" };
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
  const legacy = legacyOrAiFoldMeta(value);
  if (legacy) return legacy.meta;
  if (/^补充证明(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "补充证明", en: "Supplemental proof", kind: "proof" };
  }
  if (/^另证(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "另证", en: "Alternative proof", kind: "proof" };
  }
  if (/^另解(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "另解", en: "Alternative solution", kind: "solution" };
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
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^课件解答(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^教材答案(?:$|\s*[：:.。]|\s*[（(])/.test(value)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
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
  // English bold-only openers (for bilingual STEM / pro-course notes).
  if (/^(?:Proof|Derivation)(?:$|\s*[:.])$/i.test(value)) {
    return /^derivation/i.test(value)
      ? { zh: "推导", en: "Derivation", kind: "proof" }
      : { zh: "证明", en: "Proof", kind: "proof" };
  }
  if (/^(?:Reference answer|Answer)(?:$|\s*[:.])$/i.test(value)) {
    return { zh: "参考答案", en: "Reference answer", kind: "solution" };
  }
  if (/^Solution(?:$|\s*[:.])$/i.test(value)) {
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
  const legacy = legacyOrAiFoldMeta(value);
  if (legacy) return legacy;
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
    keyword(/^另解(?=$|\s*[：:.。]|\s*[（(])/, { zh: "另解", en: "Alternative solution", kind: "solution" }) ??
    parenthetical() ??
    keyword(/^(?:原证明|证明要点|证明|证)(?=$|\s*[：:.。]|\s*[（(])/, { zh: "证明", en: "Proof", kind: "proof" }) ??
    keyword(/^推导(?=$|\s*[：:.。]|\s*[（(])/, { zh: "推导", en: "Derivation", kind: "proof" }) ??
    keyword(/^补充解答(?=$|\s*[：:.。]|\s*[（(])/, { zh: "补充解答", en: "Supplemental solution", kind: "solution" }) ??
    keyword(/^(?:教师解答|教师答案)(?=$|[\s　A-Da-d（(：:.。])/, { zh: "解答", en: "Solution", kind: "solution" }) ??
    keyword(/^课件解答(?=$|\s*[：:.。]|\s*[（(])/, { zh: "解答", en: "Solution", kind: "solution" }) ??
    keyword(/^教材答案(?=$|\s*[：:.。]|\s*[（(])/, { zh: "解答", en: "Solution", kind: "solution" }) ??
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
 * that receive `.math-item-card` containers under STEM interactive mode.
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
    /^例(?:\s*\d+(?:[.\-—]\d+)*)?(?:$|\s*[：:.．。]$|\s*[（(])/.test(value) ||
    /^Example(?:\s+\d+(?:[.\-—]\d+)*)?(?:$|\s*[:.]|\s*\()/i.test(value);
  if (exampleStarter) {
    return { kind: "example", label: cleanCardLabel(value) };
  }
  return undefined;
}

const KEY_LABELS = /^(题目|关键结论|理解关键|总结|小结|注意|误区|易错点|易混点)$/;

export function defaultNoteEmphasis(label: string): NoteEmphasis | undefined {
  const value = label.trim();
  // Both `**补充证明**：` and `**补充证明：**` are used in the notes.
  if (/^(?:补充证明|教师证明|AI\s*补充证明)\s*[：:]?$/.test(value)) return "proof";
  return KEY_LABELS.test(value) ? "key" : undefined;
}
