import { isDiagramGuide } from "./study-aids";
import { stableHash } from "./favorite-cards";
import { consumeStudyBoundaries, studyBoundaryBefore } from "./study-boundary-comments";
import type { Element as HtmlElement, Root as HtmlRoot, RootContent } from "hast";
import {
  campusBlockquoteFold,
  campusCardStarter,
  campusPlainProseFold,
  campusProseFold,
  classifyBlockquote,
  isInferenceRule,
  type CampusFoldMeta,
} from "./note-emphasis";
import {
  parseScene,
  CAMPUS_STUDY_BOOKS,
  supportsStudyBlocks,
  type StudyBlockProfile,
} from "./study-blocks";

/**
 * Interactive study books with folding & knowledge cards.
 * Engineering Drawing and `原文` chapters are excluded.
 */
export { CAMPUS_STUDY_BOOKS as CAMPUS_INTERACTIVE_BOOKS };
export { supportsStudyBlocks as isCampusInteractiveBook };

/**
 * Extract numbered `[N] ...` paragraphs from a paired `.translation.md` body
 * for inline per-paragraph collapsible translations in `english-news-reading`.
 */
export function parseNumberedTranslations(markdown?: string): Map<number, string> {
  const map = new Map<number, string>();
  if (!markdown) return map;
  const blocks = markdown.trim().split(/\r?\n\s*\r?\n/);
  for (const raw of blocks) {
    const block = raw.trim();
    const match = /^\[(\d+)\]\s+([\s\S]+)$/.exec(block);
    if (!match) continue;
    const num = Number(match[1]);
    const text = match[2].replace(/\r?\n/g, " ").trim();
    if (Number.isFinite(num) && text) {
      map.set(num, text);
    }
  }
  return map;
}

export { FOLD_OPEN_EVENT, openAncestorFolds } from "./open-folds";

type HastNode = {
  type?: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function plainText(node?: HastNode): string {
  if (!node) return "";
  if (typeof node.value === "string") return node.value;
  if (!Array.isArray(node.children)) return "";
  return node.children.map(plainText).join("");
}

function isElement(node: unknown): node is HtmlElement {
  return Boolean(node && typeof node === "object" && (node as HastNode).type === "element");
}

function firstMeaningfulChild(el: HtmlElement): HastNode | undefined {
  return el.children.find(
    (child) => child.type !== "text" || Boolean(child.value && child.value.trim()),
  ) as HastNode | undefined;
}

function leadingStrongInfo(p: HtmlElement): {
  label: string;
  hasRest: boolean;
  strong: HtmlElement;
} | undefined {
  if (p.tagName !== "p") return undefined;
  let strongIndex = -1;
  for (let i = 0; i < p.children.length; i++) {
    const child = p.children[i];
    if (child.type === "text" && !child.value.trim()) continue;
    if (child.type === "element" && child.tagName === "strong") {
      strongIndex = i;
    }
    break;
  }
  if (strongIndex < 0) return undefined;
  const strong = p.children[strongIndex] as HtmlElement;
  const label = plainText(strong).trim();
  if (!label) return undefined;

  let restText = "";
  let hasNonText = false;
  for (let i = strongIndex + 1; i < p.children.length; i++) {
    const child = p.children[i];
    if (child.type === "text") {
      restText += child.value;
    } else {
      hasNonText = true;
    }
  }
  const meaningfulRest = restText.replace(/^[\s　：:。．]+/u, "").trim();
  const hasRest = hasNonText || meaningfulRest.length > 0;
  return { label, hasRest, strong };
}

type FoldStart = { meta: CampusFoldMeta; label: string };

function leadingPlainFold(p: HtmlElement): FoldStart | undefined {
  if (p.tagName !== "p") return undefined;
  const first = firstMeaningfulChild(p);
  if (!first || first.type !== "text" || typeof first.value !== "string") return undefined;
  return campusPlainProseFold(first.value);
}

function leadingStrongFold(p: HtmlElement): FoldStart | undefined {
  const info = leadingStrongInfo(p);
  if (!info) return undefined;
  const meta = campusProseFold(info.label);
  if (!meta) return undefined;
  return { meta, label: info.label };
}

function headingDepth(el: HtmlElement): number | undefined {
  const match = /^h([1-6])$/.exec(el.tagName);
  return match ? Number(match[1]) : undefined;
}

function headingFoldMeta(el: HtmlElement): CampusFoldMeta | undefined {
  const depth = headingDepth(el);
  if (depth !== 3 && depth !== 4) return undefined;
  const raw = plainText(el).trim();
  // Allow leading section numbers such as `### 2.2 证明（…）` or `### 4.2.1 推导`.
  const text = raw.replace(/^\d+(?:\.\d+)*\s+/, "");
  const meta = campusProseFold(text);
  if (meta) {
    // Only solution/proof-like headings fold; `### 思路` / `### 分析` stay ordinary headings.
    if (/^(?:补充证明|另证|证明|推导|补充解答|补充解析|另解|解答|解答与解析|解析|补充)$/.test(meta.zh)) {
      return meta;
    }
  }
  if (/^引理推导(?:$|[\s（(：:])/.test(text)) {
    return { zh: "推导", en: "Derivation", kind: "proof" };
  }
  return undefined;
}

function headingExampleStarter(el: HtmlElement): { label: string } | undefined {
  if (el.tagName !== "h3" && el.tagName !== "h4") return undefined;
  const text = plainText(el).trim();
  const match =
    /^(?:\d+(?:\.\d+)*\s+)?(课堂例题|例题|例)(?:\s*([A-Za-z]|\d+(?:[.\-—]\d+)*))?/.exec(text);
  if (!match) return undefined;
  const rest = text.slice(match[0].length);
  // `例` must be followed by a boundary, a number/letter, or an explicit colon/punct.
  if (!match[2] && rest && !/^(?:$|[\s（(：:.．。])/.test(rest)) return undefined;
  if (match[1] === "例" && match[2] && rest && !/^(?:$|[\s（(：:.．。])/.test(rest)) return undefined;
  const label = match[2] ? `${match[1]} ${match[2]}` : match[1];
  return { label };
}

// Standalone theorem / property headings such as `### 定理 1（有界性定理）`,
// `### 定理 4：导数为零则函数为常数`, `### 性质 1.1：转置不改变特征值`.
// Topic headings (`### 1.2 性质`, `### 长度的性质与柯西不等式`) stay headings.
function headingTheoremStarter(
  el: HtmlElement, nodes: RootContent[], index: number,
): { kind: "theorem" | "property"; label: string; promoted?: boolean } | undefined {
  const depth = headingDepth(el);
  if ((depth !== 3 && depth !== 4) || looksLikeQuestionHeading(el)) return undefined;
  const text = plainText(el).trim().replace(/^\d+(?:\.\d+)*\s+/, "");
  // A numbered theorem can have an explicit, separately quoted statement
  // followed by proof subsections. Keep that existing statement only; never
  // promote a non-leaf section by its title alone.
  const first = nextMeaningfulAt(nodes, index + 1)?.node;
  const number = /^定理\s*\d+(?:\.\d+)*/.exec(text)?.[0];
  const quotedStatement = number && first && isElement(first) && first.tagName === "blockquote" &&
    plainText(first).trimStart().startsWith(number);
  for (let j = index + 1; j < nodes.length; j++) {
    const next = nodes[j];
    if (!isElement(next)) continue;
    const level = headingDepth(next);
    if (level === undefined) continue;
    if (level > depth && !quotedStatement) return undefined;
    break;
  }
  if (first && /^【(?:单选|多选|判断|填空)题】/.test(plainText(first).trim())) return undefined;
  if (isInferenceRule(text)) return { kind: "theorem", label: text, promoted: true };
  if (/^[^，。？！：:]+的[一二三四五六七八九十\d]+(?:条|个)性质$/.test(text)) {
    return { kind: "property", label: text, promoted: true };
  }
  if (/^(?:定理|推论|引理|命题)(?:\s*\d+(?:\.\d+)*['′’]*)?(?:$|\s*[：:]|\s*[（(])/.test(text)) {
    return { kind: "theorem", label: text };
  }
  if (/^性质(?:\s*\d+(?:\.\d+)*)?(?:\s*[：:]|\s*[（(])/.test(text)) {
    return { kind: "property", label: text };
  }
  return undefined;
}

function blockquoteLeadLabel(bq: HtmlElement): { label: string; firstP?: HtmlElement; hasRest: boolean } {
  const firstP = bq.children.find(
    (child): child is HtmlElement => child.type === "element" && child.tagName === "p",
  );
  if (!firstP) return { label: "", hasRest: true };
  const info = leadingStrongInfo(firstP);
  if (!info) return { label: "", firstP, hasRest: true };
  return { label: info.label, firstP, hasRest: info.hasRest };
}

// Takeaway, pitfall, theorem, and problem blockquotes close a card; ordinary notes stay inside.
function isKeyBlockquote(bq: HtmlElement): boolean {
  const { label } = blockquoteLeadLabel(bq);
  if (!label) return false;
  const meta = classifyBlockquote(label);
  return Boolean(meta.cardKind) || meta.emphasis === "key" || meta.emphasis === "proof";
}

const INLINE_PROOF_CONTINUATION_BOLD =
  /^(?:\$?\s*(?:[\(（]\s*(?:\d+|[ivxIVX]+)\s*[\)）]\s*)?(?:\\Rightarrow|\\Leftarrow|\\Leftrightarrow|\\to|⇒|⇐|⇔|→)(?:\s*[\(（]\s*(?:\d+|[ivxIVX]+)\s*[\)）])*\s*\$?|充分性|必要性|反过来|另一方向|情形|情况|第[一二三四五六七八九十\d]+步|步骤|归纳奠基|归纳假设|归纳步骤|基础步骤|边界情形|讨论)(?:$|\s*[：:.。]|\s*[（(])/;

function isSupplementalNoteBlockquote(bq: HtmlElement): boolean {
  const { label } = blockquoteLeadLabel(bq);
  return /^补充说明(?:$|\s*[：:]|\s*[（(])/.test(label);
}

/**
 * Keeps an inline `> **补充说明**` blockquote inside an open proof/solution fold
 * when the proof continues immediately after it. Earlier revisions only accepted
 * bold continuation leads such as `**$(4)\Rightarrow(5)$**`; real manuscripts also
 * resume with display math or a plain paragraph (e.g. `即 ...`). A trailing note
 * followed by a new item, heading, study aid, blockquote or fold still stays outside.
 */
function continuesFoldAfterSupplementalNote(
  nodes: RootContent[],
  startIndex: number,
  currentMeta: CampusFoldMeta,
): boolean {
  if (!["proof", "solution", "analysis"].includes(currentMeta.kind)) return false;
  let k = startIndex;
  while (k < nodes.length) {
    const n = nodes[k];
    if (isWhitespaceText(n)) {
      k += 1;
      continue;
    }
    if (!isElement(n)) return false;
    if (n.tagName === "blockquote") {
      if (isSupplementalNoteBlockquote(n) || isStudyAidElement(n)) {
        k += 1;
        continue;
      }
      return false;
    }
    if (headingDepth(n) !== undefined || n.tagName === "hr" || isInteractivePre(n)) return false;
    if (n.tagName === "pre") return isDisplayMathPre(n);
    if (n.tagName === "ul" || n.tagName === "ol" || n.tagName === "table") return true;
    if (n.tagName !== "p") return false;
    if (isImageOnlyParagraph(n) || isFigureCaptionParagraph(n) || isStudyAidElement(n)) return false;
    const info = leadingStrongInfo(n);
    if (info) {
      if (
        campusCardStarter(info.label) ||
        HARD_STOP_BOLD.test(info.label) ||
        campusProseFold(info.label)
      ) {
        return false;
      }
      return INLINE_PROOF_CONTINUATION_BOLD.test(info.label);
    }
    if (leadingPlainFold(n)) return false;
    // A plain continuation paragraph (e.g. `即 |b_n-b| ...`) or the next part
    // of the proof keeps the note inside; a new numbered item does not.
    const text = plainText(n).trimStart();
    if (/^(?:[（(]\s*\d+\s*[）)]|\d+\s*[.．、](?!\d))/.test(text)) return false;
    return true;
  }
  return false;
}

function isExampleCardBoundaryBold(p: HtmlElement, label: string, hasRest: boolean, inSteps: boolean): boolean {
  if (campusCardStarter(label)) return true;
  if (HARD_STOP_BOLD.test(label)) return true;
  if (/^\d+\s*[.．、]\s*\S/.test(label)) return true;
  if (campusProseFold(label)) return true;
  if (isContinuationBold(label)) return false;
  if (isLectureTopic(p, label, inSteps)) return true;
  if (/^[\w.-]+\.(?:cpp|cc|cxx|c|h|hh|hpp|hxx)$/i.test(label)) return false;
  // Bold-only topic headers (`**重载的约束**`) stay boundaries; inline leads with
  // punctuation, colons, or code identifiers (`**$a=0$ 的情形。**`) belong to the example.
  if (!hasRest && !/[。：:`$？?！!；;，,]/.test(label)) return true;
  return false;
}

function endsWithQed(node: RootContent): boolean {
  if (!isElement(node)) return false;
  const text = plainText(node).trim();
  return /(?:证毕|□|∎|\\square|\\blacksquare|Q\.E\.D\.?)[。．.\s]*$/u.test(text);
}

// Labels that explicitly start a new problem, theorem, or exercise outside a proof/solution.
const HARD_STOP_BOLD =
  /^(?:例题|例(?=$|[\s\d.．\-—（(：:])|定理|性质(?:\s*[\d.]+)?(?:$|[\s（(：:.。])|推论|引理|定义|命题|原题|题目|课堂练习|练习|单选题|多选题|主观题|思考题|题\s*\d+|引例|考点|答案速查|答案来源说明|概念)/;

// Sub-steps and companion sections that legitimately continue an open proof/solution fold.
const CONTINUATION_BOLD =
  /^(?:情形|情况|第[一二三四五六七八九十\d]+步|步骤|必要性|充分性|归纳奠基|归纳假设|归纳步骤|基础步骤|关键思路|思路|分析|解析|补充解析|解答|解(?=$|[\s（(：:.。])|代码|参考程序|输入|输出|运行结果|验算|检验|评分标准|结论|要点|边界情形|讨论|法\s*\d+|方法\s*[一二三\d]|（\d+）|\(\d+\)|[①②③④⑤⑥⑦⑧⑨⑩]|\$)/;

function isMergeableFollowupFold(current: CampusFoldMeta, nextLabel: string): CampusFoldMeta | undefined {
  const v = nextLabel.trim();
  // `解答` + `解析` -> `解答与解析` (C++ OJ homework & labs).
  if (current.zh === "解答" && /^(?:解析|补充解析)(?:$|\s*[：:.。]|\s*[（(])/.test(v)) {
    return { zh: "解答与解析", en: "Solution & analysis", kind: "solution" };
  }
  // `参考程序` + `解析` -> `解答与解析`.
  if (current.zh === "参考程序" && /^(?:解析|补充解析)(?:$|\s*[：:.。]|\s*[（(])/.test(v)) {
    return { zh: "解答与解析", en: "Solution & analysis", kind: "solution" };
  }
  // `答案：C` + `解：` / `解析` -> `答案与解析` (Physics & C++ choice/fill-in questions).
  if (
    current.zh === "答案" &&
    /^(?:解|解答|解析|补充解析)(?:$|\s*[：:.。]|\s*[（(])/.test(v)
  ) {
    return {
      zh: "答案与解析",
      en: "Answer & analysis",
      kind: "solution",
    };
  }
  return undefined;
}

function isContinuationBold(label: string): boolean {
  const value = label.trim();
  if (/^(?:另解|另证|证法|方向|归纳基础|[（(]\s*(?:[a-z]|[ivx]+)\s*[）)])/i.test(value)) return true;
  if (CONTINUATION_BOLD.test(value)) return true;
  // Sub-case headers like `1.` or `(1)` or `a = 0` or `当 ... 时`
  if (/^\d+\s*[.．、)]$/.test(value)) return true;
  return false;
}

// Bold inline leads inside a derivation (`**先证…。**`, `**关键思路：…。**`) are not topic headers.
const INLINE_LEAD_BOLD =
  /^(?:先证|再证|先看|再看|一方面|另一方面|若|当|设|由|因为|所以|于是|从而|因此|故|同理|其中|此时|这里|例如|比如|注意|要点|提示|第一步|第二步|首先|其次|然后|最后|综上|下面|接下来|关键思路|核心思路|思路|分析|证明|证)/;

// Only complete definitional expressions qualify. In particular, a lead
// followed by 若, 把, or a formula is common *inside* a worked solution.
function isLectureTopic(p: HtmlElement, label: string, inSteps: boolean): boolean {
  if (/^(?:一般|常用|基本|上述|该)公式$/.test(label)) return true;
  if (/^(?:表\s*\d+(?:[.-]\d+)*(?:$|[\s：:])|应用\s*[\d一二三四五六七八九十]*[：:]|无编号演示[：:]|[一二三四五六七八九十\d]+条结论$)/.test(label)) return true;
  if (/^(?:[^，。：:]+的(?:进一步)?应用|[\w+]+ 与 [\w+]+ 的(?:区别|对比))[：:]?$/.test(label)) return true;
  if (inSteps || INLINE_LEAD_BOLD.test(label) || !/^[\p{Script=Han}A-Za-z]{2,20}。?$/u.test(label)) return false;
  if (definitionAcrossFormula.has(p)) return true;
  const rest = plainText(p).trimStart().slice(label.length).replace(/^[\s：:]+/, "");
  return /^(?:是指|称[^。！？]{1,40}为)|^[^。！？]{0,120}(?:称为|定义为|[，；](?:则)?称[^。！？]{1,40}为)/.test(rest)
    || /^设[^。！？]{1,80}。若[^。！？]{1,100}，(?:则)?称/.test(rest);
}

// A definition can be interrupted by a display, e.g. “设 … 若 / W(G) … /
// 则称 … 为 …”. Require all three adjacent blocks, never just “设” or “若”.
const definitionAcrossFormula = new WeakSet<HtmlElement>();
function markSplitDefinitions(nodes: RootContent[]) {
  const blocks = nodes.filter(isElement);
  for (let i = 1; i + 1 < blocks.length; i++) {
    if (!isDisplayMathPre(blocks[i])) continue;
    const p = blocks[i - 1];
    const info = leadingStrongInfo(p);
    if (!info || !/^[\s：:]*(?:设|若)/.test(plainText(p).slice(info.label.length))) continue;
    if (blocks[i + 1].tagName === "p" && /^(?:则)?称[^。]{0,48}为/.test(plainText(blocks[i + 1]))) {
      definitionAcrossFormula.add(p);
    }
  }
}

function isStandaloneTopicBold(p: HtmlElement, inSteps = false): boolean {
  const info = leadingStrongInfo(p);
  if (!info) return false;
  if (HARD_STOP_BOLD.test(info.label) || campusCardStarter(info.label)) return true;
  if (isContinuationBold(info.label)) return false;
  if (isLectureTopic(p, info.label, inSteps)) return true;
  if (INLINE_LEAD_BOLD.test(info.label)) return false;
  if (/[：:]/.test(info.label) && !/^\d+\s*[.．、]/.test(info.label)) return false;
  if (!info.hasRest || /^\d+\s*[.．、]\s*\S/.test(info.label)) return true;
  // Bold inline section lead ending with sentence punctuation or colon (e.g. **无穷大量的四则运算。**, **应用一：重证例 5。**)
  if (/[。：:]$/.test(info.label) && info.label.length >= 4 && info.label.length <= 14) return true;
  return false;
}

function isDisplayMathPre(el: HtmlElement): boolean {
  if (el.tagName !== "pre") return false;
  const child = el.children[0];
  if (!child || child.type !== "element" || child.tagName !== "code") return false;
  const cls = child.properties?.className;
  return Array.isArray(cls) && cls.includes("language-math");
}

function isInteractivePre(el: HtmlElement): boolean {
  if (el.tagName !== "pre") return false;
  const child = el.children[0];
  if (!child || child.type !== "element" || child.tagName !== "code") return false;
  const cls = child.properties?.className;
  return Array.isArray(cls) && cls.includes("language-interactive");
}

function isHintMeta(meta: CampusFoldMeta): boolean {
  return meta.zh === "思路" || meta.zh === "分析";
}

const SUBPART_SOLUTION = /^解\s*(?:[（(]\s*(?:\d+|[一二三四五六七八九十]+)\s*[）)]|\d+)/;
const SUBPART_PROOF = /^(?:证明|证)\s*(?:[（(]\s*(?:\d+|[一二三四五六七八九十]+)\s*[）)]|\d+)/;

function isHintMergeTarget(start: FoldStart): boolean {
  if (start.meta.kind === "proof") return true;
  if (start.meta.kind === "solution") {
    return /^(?:解答|补充解答|另解|解答与解析)$/.test(start.meta.zh);
  }
  return false;
}

function hintMergeMeta(start: FoldStart): CampusFoldMeta {
  if (start.meta.kind === "proof") {
    return { zh: "证明", en: "Proof", kind: "proof" };
  }
  return { zh: "解答", en: "Solution", kind: "solution" };
}

function isSubpartContinuation(current: CampusFoldMeta, nextLabel: string): boolean {
  const value = nextLabel.trim();
  if (current.zh === "解答" && SUBPART_SOLUTION.test(value)) return true;
  if (current.zh === "证明" && SUBPART_PROOF.test(value)) return true;
  return false;
}

// Companion openers (`思路`, `分析`, `解析`, `推导`) stay inside an already opened
// solution/proof fold instead of breaking it into a second accordion.
function isCompanionContinuation(current: CampusFoldMeta, next: FoldStart): boolean {
  const nextZh = next.meta.zh;
  if (current.zh === "思路" || current.zh === "分析") {
    return nextZh === "思路" || nextZh === "分析" || nextZh === "解析";
  }
  if (
    /^(?:解答|解答与解析|补充解答|教师解答|课件解答|教材答案|参考答案|参考程序|答案|答案与解析|证明|补充证明|另证|推导|补充|补充解析|另解)$/.test(
      current.zh,
    )
  ) {
    return (
      nextZh === "解析" ||
      nextZh === "补充解析" ||
      nextZh === "思路" ||
      nextZh === "分析" ||
      nextZh === "推导" ||
      nextZh === "参考程序"
    );
  }
  return false;
}

function isImageOnlyParagraph(el: HtmlElement): boolean {
  if (el.tagName !== "p") return false;
  const meaningful = el.children.filter(
    (c) => c.type !== "text" || Boolean(c.value && c.value.trim()),
  );
  if (meaningful.length !== 1) return false;
  const only = meaningful[0];
  return only.type === "element" && only.tagName === "img";
}

function isFigureCaptionParagraph(el: HtmlElement): boolean {
  if (el.tagName !== "p") return false;
  const meaningful = el.children.filter(
    (c) => c.type !== "text" || Boolean(c.value && c.value.trim()),
  );
  if (meaningful.length !== 1) return false;
  const only = meaningful[0];
  if (only.type !== "element" || only.tagName !== "em") return false;
  const text = plainText(only).trim();
  return /^(?:图|读图说明|Figure|Fig\.?)[：:\s]/iu.test(text);
}

function isCampusFoldWrapper(node: RootContent): boolean {
  return isElement(node) && node.properties?.["data-campus-fold"] === "true";
}

function makeFoldWrapper(meta: CampusFoldMeta, children: RootContent[]): HtmlElement {
  return {
    type: "element",
    tagName: "div",
    properties: {
      "data-campus-fold": "true",
      "data-fold-label": meta.zh,
      "data-fold-en": meta.en,
      "data-fold-kind": meta.kind,
    },
    children: children as HtmlElement["children"],
  };
}

function makeCardWrapper(
  kind: "theorem" | "property" | "example",
  label: string,
  children: RootContent[],
): HtmlElement {
  return {
    type: "element",
    tagName: "div",
    properties: {
      className: ["math-item-card"],
      "data-card-kind": kind,
      "data-card-label": label,
    },
    children: children as HtmlElement["children"],
  };
}

function markSoloLead(el: HtmlElement): void {
  el.properties = { ...el.properties, "data-fold-lead": "solo" };
}

function isWhitespaceText(node: RootContent): boolean {
  return node.type === "text" && !node.value.trim();
}

function looksLikeQuestionHeading(el: HtmlElement): boolean {
  if (headingDepth(el) === undefined) return false;
  const text = plainText(el).trim();
  return /^(?:第\s*\d+\s*题|题目?\s*\d+|教材第\s*\d+\s*题|\d+\s*[.．、)]?(?:\s*[（(]\s*\d+\s*[）)])?$|[（(]\s*\d+\s*[）)])/.test(
    text,
  );
}

function looksLikeSolutionHeadingText(text: string): boolean {
  const value = text.trim().replace(/^\d+(?:\.\d+)*\s+/, "");
  if (!value) return false;
  if (/^[（(]\s*\d+\s*[）)]/.test(value)) return true;
  const meta = campusProseFold(value);
  return Boolean(
    meta &&
      /^(?:解答|解答与解析|补充解答|教师解答|课件解答|教材答案|参考答案|参考程序|答案|答案与解析|证明|补充证明|另证|另解|推导|补充|补充解析|解析)$/.test(
        meta.zh,
      ),
  );
}

function isSolutionOpenerElement(el: HtmlElement): boolean {
  if (headingDepth(el) !== undefined) {
    return looksLikeSolutionHeadingText(plainText(el));
  }
  if (el.tagName === "blockquote") {
    const { label } = blockquoteLeadLabel(el);
    const meta = campusBlockquoteFold(label);
    if (meta && ["solution", "proof", "analysis"].includes(meta.kind)) return true;
    return /^(?:思路|分析|解析)(?:$|\s*[：:]|\s*[（(])/.test(label);
  }
  if (el.tagName === "p") {
    const info = leadingStrongInfo(el);
    if (info) {
      const meta = campusProseFold(info.label);
      return Boolean(meta && ["solution", "proof", "analysis"].includes(meta.kind));
    }
    const plain = leadingPlainFold(el);
    if (plain) return ["solution", "analysis"].includes(plain.meta.kind);
  }
  return false;
}

/**
 * A plain paragraph beginning `证明：...` inside a numbered question is the
 * problem statement ("Prove that ..."), not a proof fold. It is followed by
 * the actual solution opener (sometimes after display math or continuation
 * paragraphs). Lecture proofs follow a theorem/example statement instead.
 */
function isPlainProofQuestionStem(nodes: RootContent[], index: number): boolean {
  const node = nodes[index];
  if (!isElement(node) || node.tagName !== "p") return false;
  if (leadingStrongInfo(node)) return false;
  const first = firstMeaningfulChild(node);
  if (!first || first.type !== "text" || typeof first.value !== "string") return false;
  if (!/^证明\s*[：:]/.test(first.value.trimStart())) return false;

  let prevIndex = index - 1;
  while (prevIndex >= 0 && isWhitespaceText(nodes[prevIndex])) prevIndex -= 1;
  const previous = prevIndex >= 0 ? nodes[prevIndex] : undefined;
  if (previous && isElement(previous) && looksLikeQuestionHeading(previous)) return true;

  for (let k = index + 1; k < nodes.length; k++) {
    const next = nodes[k];
    if (isWhitespaceText(next)) continue;
    if (!isElement(next)) return false;
    if (headingDepth(next) !== undefined) {
      return looksLikeSolutionHeadingText(plainText(next));
    }
    if (next.tagName === "hr" || isInteractivePre(next)) return false;
    if (next.tagName === "blockquote") {
      const { label } = blockquoteLeadLabel(next);
      const meta = campusBlockquoteFold(label);
      if (meta) return ["solution", "proof", "analysis"].includes(meta.kind);
      if (isSupplementalNoteBlockquote(next)) continue;
      return false;
    }
    if (next.tagName === "p") {
      if (isStudyAidElement(next) || isFigureCaptionParagraph(next)) return false;
      const info = leadingStrongInfo(next);
      if (info) {
        const meta = campusProseFold(info.label);
        if (meta) return ["solution", "proof", "analysis"].includes(meta.kind);
        if (campusCardStarter(info.label) || isStandaloneTopicBold(next)) return false;
        if (/^[（(]?\s*\d+\s*[）).．、]/.test(info.label)) return false;
        continue;
      }
      const plain = leadingPlainFold(next);
      if (plain) {
        if (["solution", "analysis"].includes(plain.meta.kind)) return true;
        if (plain.meta.kind === "proof") return false;
        continue;
      }
      if (isImageOnlyParagraph(next)) return false;
      continue;
    }
    if (next.tagName === "ul" || next.tagName === "ol" || next.tagName === "table") continue;
    if (next.tagName === "pre") {
      if (isInteractivePre(next)) return false;
      continue;
    }
    return false;
  }
  return false;
}

/**
 * Break an open solution before a new numbered sub-question such as
 * `**(2) 当 a 取何值时 ...？**` that is immediately followed by its own
 * solution/proof opener. Ordinary solution steps (`**(2) 迹：**`) stay inside.
 */
function isSubquestionStart(nodes: RootContent[], index: number): boolean {
  const node = nodes[index];
  if (!isElement(node) || node.tagName !== "p") return false;
  const info = leadingStrongInfo(node);
  if (!info) return false;
  const match = /^(?:[（(]\s*\d+\s*[）)]|\d+\s*[.．、)])\s*(\S[\s\S]*)$/.exec(info.label.trim());
  if (!match) return false;
  const rest = match[1].trim();
  if (!rest) return false;
  // Exclude proof implication steps (`(2)\Rightarrow(1)`) and continuation
  // labels that happen to start with a number (`(2) 解法一：...`).
  if (/^(?:\\Rightarrow|\\Leftarrow|\\Leftrightarrow|\\to|⇒|⇐|⇔|→|\$)/.test(rest)) return false;
  if (/^(?:解法|方法|法[一二三四五六七八九十\d]|证法|第[一二三四五六七八九十\d]+[步问]|思路|分析|解析)/.test(rest)) {
    return false;
  }
  const questionLike =
    /[？?]\s*$/.test(rest) ||
    /^(?:当|若|设|已知|证明|求|讨论|判断|确定|计算|化简|写出|叙述|说明|列举|举例|画|作出|选择)/.test(rest);
  if (!questionLike) return false;
  let k = index + 1;
  while (k < nodes.length && isWhitespaceText(nodes[k])) k += 1;
  const next = k < nodes.length ? nodes[k] : undefined;
  return Boolean(next && isElement(next) && isSolutionOpenerElement(next));
}

/**
 * Pass 1: Group proofs, solutions, and homework analyses into `<div data-campus-fold>`
 * wrappers while preserving every original text node and KaTeX element verbatim.
 */
function groupFolds(nodes: RootContent[]): RootContent[] {
  const out: RootContent[] = [];
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];
    if (!isElement(node)) {
      out.push(node);
      i += 1;
      continue;
    }

    // Rule F1: Blockquote fold (`> **补充证明**`, `> **补充解答**`, `> **教师解答**`, `> **另证**`)
    if (node.tagName === "blockquote") {
      const { label, firstP, hasRest } = blockquoteLeadLabel(node);
      const meta = campusBlockquoteFold(label);
      if (meta) {
        if (firstP && !hasRest) markSoloLead(firstP);
        out.push(makeFoldWrapper(meta, [node]));
        i += 1;
        continue;
      }
      out.push(node);
      i += 1;
      continue;
    }

    // Rule F2: Solution / proof heading (`### 解`, `### 证明`, `#### 证明`)
    const hMeta = headingFoldMeta(node);
    if (hMeta) {
      let inSteps = false;
      const depth = headingDepth(node)!;
      const group: RootContent[] = [node];
      let j = i + 1;
      while (j < nodes.length) {
        const next = nodes[j];
        if (studyBoundaryBefore(next)) break;
        if (isWhitespaceText(next)) {
          group.push(next);
          j += 1;
          continue;
        }
        if (isElement(next)) {
          const nextDepth = headingDepth(next);
          if (nextDepth !== undefined && nextDepth <= depth) break;
          if (next.tagName === "hr") break;
          if (next.tagName === "blockquote") {
            if (
              (isSupplementalNoteBlockquote(next) || isStudyAidElement(next)) &&
              continuesFoldAfterSupplementalNote(nodes, j + 1, hMeta)
            ) {
              group.push(next);
              j += 1;
              continue;
            }
            break;
          }
          if (isInteractivePre(next)) break;
          if (next.tagName === "p" && isSubquestionStart(nodes, j)) break;
          if (next.tagName === "p" && isStandaloneTopicBold(next, inSteps)) break;
          if (next.tagName === "p") inSteps = Boolean(itemNumber(next));
        }
        group.push(next);
        j += 1;
      }
      // Trim trailing whitespace text nodes back out of the fold wrapper.
      while (group.length > 1 && isWhitespaceText(group[group.length - 1])) {
        group.pop();
        j -= 1;
      }
      if (group.length > 1) {
        markSoloLead(node);
        out.push(makeFoldWrapper(hMeta, group));
        i = j;
        continue;
      }
      out.push(node);
      i += 1;
      continue;
    }

    // Rule F3: Prose-level proof / solution / homework analysis block
    if (node.tagName === "p") {
      if (isPlainProofQuestionStem(nodes, i)) {
        node.properties = { ...node.properties, "data-question-stem": "proof" };
        out.push(node);
        i += 1;
        continue;
      }
      const strongInfo = leadingStrongInfo(node);
      const strongStart = leadingStrongFold(node);
      const plainStart = strongStart ? undefined : leadingPlainFold(node);
      // Keep the original order (including annotation offsets) when a
      // supplemental proof interrupts a chain of numbered implications.
      let continuation: FoldStart | undefined;
      if (!strongStart && !plainStart && strongInfo && INLINE_PROOF_CONTINUATION_BOLD.test(strongInfo.label)) {
        const previous = out.findLast(n => !isWhitespaceText(n));
        if (previous && isElement(previous) && previous.properties?.["data-fold-label"] === "补充证明") {
          continuation = { label: strongInfo.label, meta: { kind: "proof", zh: "证明（续）", en: "Proof (continued)" } };
        }
      }
      // A supplemental proof may fill in intermediate numbered parts. Only
      // resume when its last numbered paragraph is the immediate predecessor.
      const part = itemNumber(node);
      if (part && part > 1 && !studyBoundaryBefore(node)) {
        const previous = out.findLast(n => !isWhitespaceText(n));
        if (previous && isElement(previous) && previous.properties["data-fold-label"] === "补充证明") {
          const quote = previous.children.find(isElement);
          const last = quote?.children.filter(isElement).filter(c => c.tagName === "p").map(itemNumber).filter(Boolean).at(-1);
          if (last === part - 1) continuation = { label: "", meta: { kind: "proof", zh: "证明（续）", en: "Proof (continued)" } };
        }
      }
      const start = strongStart ?? plainStart ?? continuation;

      if (start) {
        let meta: CampusFoldMeta = { ...start.meta };
        let hintPending = isHintMeta(meta);
        const group: RootContent[] = [node];
        let j = i + 1;
        const previous = out.findLast(n => !isWhitespaceText(n));
        const problemSolution = start.meta.zh === "解答" && previous && isElement(previous) &&
          previous.tagName === "blockquote" && blockquoteLeadLabel(previous).label === "题目";
        const startedWithAnswer = start.meta.zh === "答案";
        let stoppedByQed = endsWithQed(node);
        let absorbedAnswerNote = false;
        let inSteps = false;

        while (!stoppedByQed && j < nodes.length) {
          const next = nodes[j];
          if (studyBoundaryBefore(next)) break;
          if (isWhitespaceText(next)) {
            group.push(next);
            j += 1;
            continue;
          }
          if (!isElement(next)) {
            group.push(next);
            j += 1;
            continue;
          }
          if (headingDepth(next) !== undefined || next.tagName === "hr") break;
          if (isInteractivePre(next) && !(problemSolution && meta.zh === "解答与解析" &&
              isSceneFigure(next) && resumesExample(nodes, j))) break;
          if (next.tagName === "p" && isSubquestionStart(nodes, j)) break;

          // Retain the source range for indexing. The rendering pass separates study aids.
          if (problemSolution && meta.zh === "解答与解析") {
            if (next.tagName === "blockquote" && blockquoteLeadLabel(next).label === "题目") break;
            group.push(next);
            j += 1;
            continue;
          }

          if (next.tagName === "blockquote") {
            // Multiple-choice answers (`**答案：D。**`) followed immediately by `> **补充说明**`.
            const { label } = blockquoteLeadLabel(next);
            if (startedWithAnswer && !absorbedAnswerNote && /^补充说明(?:$|\s*[：:]|\s*[（(])/.test(label)) {
              meta = { zh: "答案与解析", en: "Answer & analysis", kind: "solution" };
              absorbedAnswerNote = true;
              group.push(next);
              j += 1;
              continue;
            }
            if (
              (isSupplementalNoteBlockquote(next) || isStudyAidElement(next)) &&
              continuesFoldAfterSupplementalNote(nodes, j + 1, meta)
            ) {
              group.push(next);
              j += 1;
              continue;
            }
            break;
          }

          if (next.tagName === "p") {
            const nextStrong = leadingStrongInfo(next);
            const nextStart: FoldStart | undefined = nextStrong
              ? (() => {
                  const nextMeta = campusProseFold(nextStrong.label);
                  return nextMeta ? { meta: nextMeta, label: nextStrong.label } : undefined;
                })()
              : leadingPlainFold(next);

            const merged = nextStrong ? isMergeableFollowupFold(meta, nextStrong.label) : undefined;
            if (merged) {
              meta = merged;
              hintPending = false;
              group.push(next);
              j += 1;
              if (endsWithQed(next)) stoppedByQed = true;
              continue;
            }

            if (nextStart) {
              if (startedWithAnswer && !nextStrong) {
                meta = { zh: "答案与解析", en: "Answer & analysis", kind: "solution" };
                group.push(next);
                j += 1;
                if (endsWithQed(next)) stoppedByQed = true;
                continue;
              }
              if (hintPending && isHintMergeTarget(nextStart)) {
                meta = hintMergeMeta(nextStart);
                hintPending = false;
                group.push(next);
                j += 1;
                if (endsWithQed(next)) stoppedByQed = true;
                continue;
              }
              if (isSubpartContinuation(meta, nextStart.label)) {
                group.push(next);
                j += 1;
                if (endsWithQed(next)) stoppedByQed = true;
                continue;
              }
              if (isCompanionContinuation(meta, nextStart)) {
                group.push(next);
                j += 1;
                if (endsWithQed(next)) stoppedByQed = true;
                continue;
              }
              // Separate alternative solution/proof (e.g. `解法二`, `补充解答`, `教师解答`) starts its own fold.
              break;
            }
            if (nextStrong && isStandaloneTopicBold(next, inSteps)) {
              break;
            }
            inSteps = Boolean(itemNumber(next));
          }

          group.push(next);
          j += 1;
          if (endsWithQed(next)) stoppedByQed = true;
        }

        // Trim trailing whitespace outside the wrapper.
        while (group.length > 1 && isWhitespaceText(group[group.length - 1])) {
          group.pop();
          j -= 1;
        }

        const isSoloOpener = !continuation && Boolean(strongInfo && !strongInfo.hasRest);
        // Never wrap an empty solo cue that has no body after it (except standalone `**答案：D**`).
        if (isSoloOpener && group.length === 1 && !startedWithAnswer) {
          out.push(node);
          i += 1;
          continue;
        }

        // Visually tuck away a redundant solo cue (`**解答**`, `**补充解答**`, `**证明**`)
        // while keeping its text node in DOM so highlight/annotation offsets stay identical.
        if (isSoloOpener && !startedWithAnswer && group.length > 1) {
          markSoloLead(node);
        }

        out.push(makeFoldWrapper(meta, group));
        i = j;
        continue;
      }
    }

    out.push(node);
    i += 1;
  }

  return out;
}

function nextMeaningfulAt(
  nodes: RootContent[],
  start: number,
): { node: RootContent; index: number } | undefined {
  for (let k = start; k < nodes.length; k++) {
    const n = nodes[k];
    if (isWhitespaceText(n)) continue;
    return { node: n, index: k };
  }
  return undefined;
}

function isSceneFigure(el: HtmlElement) {
  return isInteractivePre(el) && Boolean(parseScene(plainText(el)));
}

// A standalone lab still ends the solution. Require both a reading guide
// and an explicit continuation of the worked example after the figure.
function resumesExample(nodes: RootContent[], index: number) {
  const guide = nextMeaningfulAt(nodes, index + 1);
  if (!guide || !isElement(guide.node) || guide.node.tagName !== "p" ||
      !isDiagramGuide(plainText(guide.node).trim(), true)) return false;
  const tail = nextMeaningfulAt(nodes, guide.index + 1);
  return tail && isElement(tail.node) && tail.node.tagName === "p" &&
    /^(?:结合样例|回到本题|继续分析|代入样例|本题中|对于样例)/.test(plainText(tail.node).trim());
}

// True when the upcoming block is (or leads into) an interactive figure canvas.
function startsInteractiveFigure(nodes: RootContent[], start: number): boolean {
  let current = nextMeaningfulAt(nodes, start);
  if (!current || !isElement(current.node)) return false;
  if (isInteractivePre(current.node)) return true;
  if (isImageOnlyParagraph(current.node)) {
    current = nextMeaningfulAt(nodes, current.index + 1);
    if (!current || !isElement(current.node)) return false;
    if (isFigureCaptionParagraph(current.node)) {
      current = nextMeaningfulAt(nodes, current.index + 1);
      return Boolean(current && isElement(current.node) && isInteractivePre(current.node));
    }
    return isInteractivePre(current.node);
  }
  if (isFigureCaptionParagraph(current.node)) {
    current = nextMeaningfulAt(nodes, current.index + 1);
    return Boolean(current && isElement(current.node) && isInteractivePre(current.node));
  }
  return false;
}

function isFigureGroupStart(nodes: RootContent[], start: number): boolean {
  const current = nextMeaningfulAt(nodes, start);
  if (!current || !isElement(current.node)) return false;
  if (isFigureCaptionParagraph(current.node)) return true;
  if (!isImageOnlyParagraph(current.node)) return false;
  const after = nextMeaningfulAt(nodes, current.index + 1);
  return Boolean(after && isElement(after.node) && isFigureCaptionParagraph(after.node));
}

function hasFoldWrapperAhead(nodes: RootContent[], start: number): boolean {
  let scanned = 0;
  for (let k = start; k < nodes.length && scanned < 50; k++) {
    const n = nodes[k];
    if (isWhitespaceText(n)) continue;
    scanned += 1;
    if (!isElement(n)) continue;
    if (isCampusFoldWrapper(n)) return true;
    if (headingDepth(n) !== undefined || n.tagName === "hr") return false;
    if (n.tagName === "blockquote") continue;
    if (n.tagName === "p") {
      const info = leadingStrongInfo(n);
      if (
        info &&
        (campusCardStarter(info.label) || campusProseFold(info.label) || isStandaloneTopicBold(n))
      ) {
        return false;
      }
    }
  }
  return false;
}

function isBareExampleHeading(el: HtmlElement): boolean {
  const text = plainText(el).trim().replace(/^\d+(?:\.\d+)*\s+/, "");
  return /^(?:课堂)?(?:例题|例)$/.test(text);
}

// A separate problem label can introduce several paragraphs and data tables.
// Use the same boundary for the reader and the persisted question index.
const problemLead = /^(?:问题与数据|题目|问题|数据|已知条件|Problem|Question)(?=$|[\s：:。．（(])/i;
const solutionStep = /^(?:假设与变量|问题分析|模型(?:建立|求解)?|建模|求解过程|算法(?:设计)?|程序(?:实现)?|解答?|分析|Solution|Approach)(?=$|[\s：:。．（(])/i;

function professionalPromptEnd(group: RootContent[], initial: number): number {
  let end = initial;
  const title = plainText(group[0]).trim();
  let data = false;
  for (let i = initial; i < group.length; i++) {
    const child = group[i];
    if (isWhitespaceText(child)) continue;
    if (!isElement(child) || isCampusFoldWrapper(child)) break;
    const text = plainText(child).trim();
    if (solutionStep.test(text) || (child.tagName === "pre" && !isDisplayMathPre(child))) break;
    if (end === initial && problemLead.test(text)) {
      data = /^(?:问题与数据|数据)/.test(text) || /^(?:问题|题目|Problem|Question)\s*[：:]?$/i.test(text);
    } else if (data) {
      if (child.tagName === "p" && leadingStrongInfo(child) && !/^(?:表\s*\d|任务|要求)/.test(text)) break;
    } else if (end > initial) {
      // Text following the formula may complete the interrupted question.
      if (!/^(?:的(?:特征值|数值解|特解|解|随机抽样|最大值)|其中\s*\\|在.+(?:的数值解|的解)|表\s*\d)/.test(text)
        && child.tagName !== "table") break;
    } else if (!isDisplayMathPre(child) || !/^例/.test(title) ||
      !(/(?:下列|如下|方程组|求解|积分|检验|求指数分布|计算$|求$)/.test(title) ||
        /^(?:\\(?:min|max|begin\{cases\})|A(?:\^.*)?=\\begin\{bmatrix\}|\(v_)/.test(text))) {
      break;
    }
    end = i + 1;
  }
  return end;
}

// Verbs that turn a bold `**例…**` paragraph into a genuine problem prompt rather
// than an inline illustrative sentence.
const TASK_CUE =
  /(?:求|计算|解(?!释|析)|证明|判断|判别|讨论|说明|研究|确定|写出|指出|列举|试|问|编|设计|输出|转换|画|化简|比较|估算|验证|分析|推导|分解|展开|求导|积分)/u;

function leadingNumber(text: string): number | undefined {
  const match = /^[（(]\s*([1-9]\d?)\s*[）)]/.exec(text);
  if (match) return Number(match[1]);
  if (/^[①-⑳]/.test(text)) return text.charCodeAt(0) - 0x245f;
  return undefined;
}

function itemNumber(p: HtmlElement): number | undefined {
  return leadingNumber(plainText(p).trimStart());
}

function isFormulaParagraph(p: HtmlElement): boolean {
  return p.children.some(isElement) && p.children.every(child =>
    child.type === "text" ? /^[\s，。；：,.;]*$/.test(child.value)
      : isElement(child) && child.tagName === "code" &&
        Array.isArray(child.properties.className) && child.properties.className.includes("language-math"));
}

// Count ordinary exposition only. A sequence can cross displayed formulas
// and their conditions, but cannot jump, restart or absorb trailing prose.
function statementContinuation(starter: string) {
  let number = leadingNumber(starter) ?? 0;
  let prose = 0;
  let formula = false;
  return (block: HtmlElement) => {
    if (isDisplayMathPre(block) || (block.tagName === "p" && isFormulaParagraph(block))) {
      formula = true;
      return true;
    }
    const afterFormula = formula;
    formula = false;
    if (block.tagName !== "p") return true;
    const item = itemNumber(block);
    if (item !== undefined) {
      if (item !== number + 1) return false;
      number = item;
      return true;
    }
    const text = plainText(block).trimStart();
    if ((afterFormula || number) && /^(?:其中|这里|且|当且仅当|记为)/.test(text)) return true;
    if (number) return false;
    if (/^(?:必要性|充分性)[。:：]/.test(text)) {
      prose = 0;
      return true;
    }
    return ++prose <= 2;
  };
}

/**
 * Pass 2: Wrap theorem, property, corollary, lemma, and example statements
 * (plus their immediately attached proof/solution fold) in `.math-item-card`.
 */
function groupCards(nodes: RootContent[], professional: boolean, questionStarts: Set<number>, article: boolean): RootContent[] {
  const out: RootContent[] = [];
  const promotedIds = new Map<string, number>();
  let section = "";
  // The preceding heading owns the historical thm/prop sequence. Use a
  // separate namespace, including for explicitly quoted inference rules.
  const nextPromotedId = (label: string) => {
    const id = "rule-" + stableHash(section + "\n" + label);
    const occurrence = (promotedIds.get(id) ?? 0) + 1;
    promotedIds.set(id, occurrence);
    return occurrence === 1 ? id : id + "-" + occurrence;
  };
  const isQuestion = (el: HtmlElement) => Boolean(el.properties["data-question-key"] ||
    questionStarts.has(el.position?.start.offset ?? -1));
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];
    if (!isElement(node)) {
      out.push(node);
      i += 1;
      continue;
    }

    let cardInfo: { kind: "theorem" | "property" | "example"; label: string } | undefined;
    let isHeadingCard = false;
    let promoted = false;
    let startDepth: number | undefined;
    if (headingDepth(node)) section = String(node.properties.id ?? plainText(node));
    if (node.tagName === "blockquote" && !isQuestion(node)) {
      const { label } = blockquoteLeadLabel(node);
      if (isInferenceRule(label)) node.properties["data-card-id"] = nextPromotedId(label);
    }

    if (node.tagName === "p") {
      const strongInfo = leadingStrongInfo(node);
      if (strongInfo) {
        cardInfo = campusCardStarter(strongInfo.label);
        promoted = isInferenceRule(strongInfo.label);
        // The one published generic formula had a saved key. Keep its exact
        // source as a plain jump target, without reserving a theorem number.
        // The detached snippet index enumerates .math-item-card candidates.
        if (strongInfo.label === "一般公式" && section.replace(/^zh-/, "") === "两条异面直线的公垂线与距离" &&
            !isQuestion(node)) {
          const formula = nextMeaningfulAt(nodes, i + 1);
          if (formula && isElement(formula.node) && isDisplayMathPre(formula.node)) {
            out.push({
              type: "element", tagName: "div",
              properties: {
                className: article ? [] : ["math-item-card"],
                "data-card-id": "card-s0c2c9c-thm-1",
                "data-legacy-formula": "true",
                "data-card-label": strongInfo.label,
              },
              children: nodes.slice(i, formula.index + 1) as HtmlElement["children"],
            });
            i = formula.index + 1;
            continue;
          }
        }
      }
    } else {
      const hEx = headingExampleStarter(node);
      const hTheorem = hEx ? undefined : headingTheoremStarter(node, nodes, i);
      if (hEx) {
        cardInfo = { kind: "example", label: hEx.label };
        isHeadingCard = true;
        startDepth = headingDepth(node);
      } else if (hTheorem) {
        cardInfo = hTheorem;
        promoted = Boolean(hTheorem.promoted);
        isHeadingCard = true;
        startDepth = headingDepth(node);
      }
    }

    if (!cardInfo || (cardInfo.kind !== "example" && isQuestion(node))) {
      out.push(node);
      i += 1;
      continue;
    }

    const starterText = node.tagName === "p" ? plainText(node) : "";
    let promptHasTask = TASK_CUE.test(starterText);
    let derivationLike = false;
    const group: RootContent[] = [node];
    let j = i + 1;
    let seenFold = false;
    let statementBlocks = 0;
    let paragraphBlocks = 0;
    let inSteps = false;
    const continues = statementContinuation(starterText.slice(cardInfo.label.length).replace(/^[\s：:]+/, ""));
    let contentBlocks = 0;
    let promptEnd = 1;
    let promptBlock = false;
    let labelledProblem = false;

    while (j < nodes.length) {
      const next = nodes[j];
      if (isWhitespaceText(next)) {
        group.push(next);
        j += 1;
        continue;
      }
      if (!isElement(next)) {
        group.push(next);
        j += 1;
        continue;
      }

      // Attach the immediate proof/solution fold (and any consecutive alt-proof fold) to the card.
      const boundary = studyBoundaryBefore(next) ??
        (isCampusFoldWrapper(next) && next.children[0] ? studyBoundaryBefore(next.children[0]) : undefined);
      if (boundary === "card" || (boundary && cardInfo.kind === "example") || isQuestion(next)) break;
      if (isCampusFoldWrapper(next)) {
        group.push(next);
        seenFold = true;
        j += 1;
        continue;
      }

      // Once the card's fold(s) have been attached, close the card cleanly.
      if (seenFold) break;

      const nextDepth = headingDepth(next);
      if (nextDepth !== undefined) {
        if (cardInfo.kind !== "example" || !isHeadingCard || nextDepth <= (startDepth ?? 3)) break;
      }
      if (next.tagName === "hr") break;
      if (next.tagName === "blockquote") {
        // Takeaway / pitfall / theorem blockquotes close the card; ordinary notes stay inside.
        if (isKeyBlockquote(next) || /^定义(?:$|[\s（(：:])/.test(blockquoteLeadLabel(next).label)) break;
        const wasEmpty = contentBlocks === 0;
        contentBlocks += 1;
        group.push(next);
        j += 1;
        // A leading blockquote right after an example heading is its quoted problem statement.
        if (isHeadingCard && cardInfo.kind === "example" && wasEmpty) promptEnd = group.length;
        continue;
      }
      // Interactive canvas blocks and their lecture figures stay visible outside folds.
      if (startsInteractiveFigure(nodes, j)) break;
      // Standalone lecture figures stay outside implicit folds unless an explicit fold follows.
      if (isFigureGroupStart(nodes, j) && !hasFoldWrapperAhead(nodes, j)) break;

      if (next.tagName === "p") {
        const nextStrong = leadingStrongInfo(next);
        // In a counted property heading the ordered list is the statement.
        // A fresh ① … proof after the list belongs to the lecture.
        if (promoted && cardInfo.kind === "property" && itemNumber(next) === 1 &&
            group.some(child => isElement(child) && child.tagName === "ol")) break;
        const problemIntro = professional && cardInfo.kind === "example" && !contentBlocks &&
          problemLead.test(plainText(next).trim());
        if (problemIntro) labelledProblem = promptHasTask = true;
        if (nextStrong) {
          // Stop on any new card, definition, problem, or unrelated section header.
          const mergedExamplePrompt =
            isHeadingCard &&
            cardInfo.kind === "example" &&
            contentBlocks === 0 &&
            statementBlocks === 0 &&
            paragraphBlocks === 0 &&
            !isBareExampleHeading(node) &&
            campusCardStarter(nextStrong.label)?.kind === "example";
          const prompt =
            (isHeadingCard && cardInfo.kind === "example" && !statementBlocks && /^题目[。．：:]?$/.test(nextStrong.label)) ||
            mergedExamplePrompt;
          promptBlock = Boolean(prompt);
          const boundaryBold =
            cardInfo.kind === "example"
              ? isExampleCardBoundaryBold(next, nextStrong.label, nextStrong.hasRest, inSteps)
              : isStandaloneTopicBold(next, inSteps);
          const modelStep = labelledProblem && solutionStep.test(nextStrong.label);
          const dataTable = professional && cardInfo.kind === "example" && !contentBlocks &&
            /^表\s*\d/.test(nextStrong.label) && /数据见表\s*\d/.test(starterText);
          if (!prompt && !problemIntro && !modelStep && !dataTable && boundaryBold) break;
          if (campusProseFold(nextStrong.label)) break;
          if (
            !prompt &&
            cardInfo.kind !== "example" &&
            /^(?:证明|证法|解法|思路|分析)/.test(nextStrong.label)
          ) {
            break;
          }
        } else if (leadingPlainFold(next)) {
          break;
        } else if (
          cardInfo.kind !== "example" &&
          /^证明/.test(plainText(next).trimStart())
        ) {
          break;
        }
        // Keep statement diagrams + captions if they appear inside the problem prompt before its fold,
        // but don't swallow trailing lecture commentary after a theorem/example without a fold.
        if (!isImageOnlyParagraph(next) && !isFigureCaptionParagraph(next)) {
          statementBlocks += 1;
          paragraphBlocks += 1;
          inSteps = Boolean(itemNumber(next));
          if (cardInfo.kind !== "example" && !continues(next)) break;
          // Inline illustrative `**例**` paragraphs without a task or derivation blocks keep
          // at most their closely tied continuation paragraphs.
          if (
            cardInfo.kind === "example" &&
            !isHeadingCard &&
            !promptHasTask &&
            !derivationLike &&
            paragraphBlocks > 2
          ) {
            break;
          }
        }
      } else if (next.tagName === "pre") {
        // C++ lecture examples include their code block directly inside the example card;
        // display math formulas belong to the statement/derivation and no longer break the card.
        derivationLike = true;
        continues(next);
        statementBlocks += 1;
      } else if (next.tagName === "ul" || next.tagName === "ol" || next.tagName === "table") {
        continues(next);
        derivationLike = true;
        statementBlocks += 1;
      } else {
        break;
      }

      contentBlocks += 1;
      if (contentBlocks > 120) break;
      group.push(next);
      j += 1;
      if (promptBlock) {
        promptEnd = group.length;
        promptBlock = false;
      }
    }

    while (group.length > 1 && isWhitespaceText(group[group.length - 1])) {
      group.pop();
      j -= 1;
    }

    // A bare section heading such as `### 4.1.4 例题` introduces examples rather than being one.
    if (isHeadingCard && group.length <= 1) {
      out.push(node);
      i = j;
      continue;
    }

    // Heading and prose examples without an explicit solution/proof fold keep their prompt
    // visible and collapse the following derivation into an implicit 「解答」 fold.
    let cardGroup = group;
    if (cardInfo.kind === "example" && (!seenFold || labelledProblem)) {
      let bodyStart = professional ? professionalPromptEnd(group, promptEnd) : promptEnd;
      while (bodyStart < group.length && isWhitespaceText(group[bodyStart])) bodyStart += 1;
      // Complete-code folds can follow a still-unfolded model derivation.
      const existingFold = group.findIndex(child => isElement(child) && isCampusFoldWrapper(child));
      const bodyEnd = existingFold < 0 ? group.length : existingFold;
      const body = group.slice(bodyStart, bodyEnd);
      const hasBody = body.some((child) => !isWhitespaceText(child));
      const shouldFold = isHeadingCard || promptHasTask || derivationLike;
      if (hasBody && shouldFold) {
        const fold = makeFoldWrapper(
          { zh: "解答", en: "Solution", kind: "solution" },
          body,
        );
        cardGroup = [...group.slice(0, bodyStart), fold, ...group.slice(bodyEnd)];
      }
    }

    const card = makeCardWrapper(cardInfo.kind, cardInfo.label, cardGroup);
    if (promoted) card.properties["data-card-id"] = nextPromotedId(cardInfo.label);
    out.push(card);
    i = j;
  }

  return out;
}

function groupExplicitBlockquoteFolds(nodes: RootContent[]): RootContent[] {
  const out: RootContent[] = [];
  let inSelfCheck = false;
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];
    if (!isElement(node)) {
      out.push(node);
      i += 1;
      continue;
    }

    const depth = headingDepth(node);
    if (depth === 2) {
      const title = plainText(node).trim();
      inSelfCheck = /^(?:理解检验|自测|课后思考|思考题|Check Your Understanding|Self-Check)/i.test(title);
    }

    if (node.tagName === "blockquote") {
      const { label, firstP, hasRest } = blockquoteLeadLabel(node);
      const meta = campusBlockquoteFold(label);
      if (meta) {
        if (firstP && !hasRest) markSoloLead(firstP);
        out.push(makeFoldWrapper(meta, [node]));
        i += 1;
        continue;
      }
    }

    // Inside a self-check section, allow bold `**参考答案**` / `**Answer**` paragraphs to fold.
    if (inSelfCheck && node.tagName === "p") {
      const info = leadingStrongInfo(node);
      if (info && /^(?:参考答案|答案|自测答案|解答|解析|Reference answer|Answer|Solution)(?:$|\s*[：:.。]|\s*[（(])/i.test(info.label)) {
        const meta = campusProseFold(info.label) ?? { zh: "参考答案", en: "Reference answer", kind: "solution" as const };
        const group: RootContent[] = [node];
        let j = i + 1;
        while (j < nodes.length) {
          const next = nodes[j];
          if (isWhitespaceText(next)) {
            group.push(next);
            j += 1;
            continue;
          }
          if (!isElement(next)) {
            group.push(next);
            j += 1;
            continue;
          }
          if (headingDepth(next) !== undefined || next.tagName === "hr" || next.tagName === "blockquote") break;
          if (next.tagName === "p") {
            const nextInfo = leadingStrongInfo(next);
            if (nextInfo && !isContinuationBold(nextInfo.label)) break;
            if (/^\d+\s*[.．、]/.test(plainText(next).trimStart())) break;
          }
          group.push(next);
          j += 1;
        }
        while (group.length > 1 && isWhitespaceText(group[group.length - 1])) {
          group.pop();
          j -= 1;
        }
        if (!info.hasRest && group.length > 1) markSoloLead(node);
        out.push(makeFoldWrapper(meta, group));
        i = j;
        continue;
      }
    }

    out.push(node);
    i += 1;
  }

  return out;
}

function paragraphNumberOf(el: HtmlElement): number | null {
  if (el.tagName !== "p") return null;
  const first = el.children.find((child) => child.type !== "text" || Boolean(child.value && child.value.trim()));
  if (!first || first.type !== "text" || typeof first.value !== "string") return null;
  const match = /^\[(\d+)\](?=\s)/.exec(first.value);
  return match ? Number(match[1]) : null;
}

function splitReadingQuestionItem(li: HtmlElement): HtmlElement {
  // Reading comprehension items in `## 雅思迁移` look like:
  // `1. Question?\n定位：[6]–[12]\n依据：...\n答案：...`
  // Keep the question visible and fold `定位 / 依据 / 答案` inside `.fold-proof`.
  const children = li.children as RootContent[];
  if (!children.length) return li;

  const splitInlineNodes = (inlineChildren: HtmlElement["children"]): [HtmlElement, HtmlElement] | null => {
    const splitIndex = inlineChildren.findIndex(
      (child) => child.type === "text" && /\r?\n\s*(?:定位|Location)\s*[：:]/.test(child.value),
    );
    if (splitIndex < 0) return null;
    const targetNode = inlineChildren[splitIndex] as { type: "text"; value: string };
    const match = /(\r?\n\s*)((?:定位|Location)\s*[：:][\s\S]*)$/.exec(targetNode.value);
    if (!match) return null;
    const beforeText = targetNode.value.slice(0, match.index);
    const afterText = match[2];
    const questionChildren = [
      ...inlineChildren.slice(0, splitIndex),
      ...(beforeText ? [{ type: "text" as const, value: beforeText }] : []),
    ];
    const answerChildren = [
      { type: "text" as const, value: afterText },
      ...inlineChildren.slice(splitIndex + 1),
    ];
    const questionP: HtmlElement = { type: "element", tagName: "p", properties: {}, children: questionChildren };
    const fields: HtmlElement["children"] = [];
    for (const node of answerChildren) {
      if (node.type !== "text") { fields.push(node); continue; }
      for (const [index, value] of node.value.split(/\r?\n\s*(?=(?:Evidence|Answer):)/).entries()) {
        if (index) fields.push({ type: "element", tagName: "br", properties: {}, children: [] });
        fields.push({ type: "text", value });
      }
    }
    const answerP: HtmlElement = { type: "element", tagName: "p", properties: {}, children: fields };
    return [questionP, answerP];
  };

  // Case A: Loose `<li>` wrapping a single `<p>` containing newline-separated `定位：` lines.
  const blockElements = children.filter((c) => isElement(c));
  const firstEl = blockElements.find((c): c is HtmlElement => c.tagName === "p");
  if (firstEl && blockElements.length === 1) {
    const pair = splitInlineNodes(firstEl.children);
    if (pair) {
      const fold = makeFoldWrapper(
        { zh: "Answer & evidence", en: "Answer & evidence", kind: "solution" },
        [pair[1]],
      );
      return { ...li, children: [pair[0], fold] };
    }
  }

  // Case B: Tight `<li>` whose children are directly inline text/emphasis nodes without a `<p>`.
  if (blockElements.every((el) => el.tagName !== "p" && el.tagName !== "div")) {
    const pair = splitInlineNodes(li.children);
    if (pair) {
      const fold = makeFoldWrapper(
        { zh: "Answer & evidence", en: "Answer & evidence", kind: "solution" },
        [pair[1]],
      );
      return { ...li, children: [pair[0], fold] };
    }
  }

  // Case C: Multiple `<p>` children inside `<li>`, where a later `<p>` starts with `定位：`.
  const locIdx = children.findIndex(
    (c) => isElement(c) && c.tagName === "p" && /^\s*(?:定位|Location)\s*[：:]/.test(plainText(c)),
  );
  if (locIdx > 0) {
    const fold = makeFoldWrapper(
      { zh: "Answer & evidence", en: "Answer & evidence", kind: "solution" },
      children.slice(locIdx),
    );
    return { ...li, children: [...children.slice(0, locIdx), fold] as HtmlElement["children"] };
  }

  return li;
}

type InlineContent = HtmlElement["children"];

function inlinePlainText(children: InlineContent): string {
  return children
    .map((child) => plainText(child))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function trimInlineChildren(children: InlineContent): InlineContent {
  const out = children.slice();
  while (out.length) {
    const first = out[0];
    if (first.type === "text") {
      const value = first.value.replace(/^\s+/, "");
      if (!value) {
        out.shift();
        continue;
      }
      if (value !== first.value) out[0] = { ...first, value };
    }
    break;
  }
  while (out.length) {
    const last = out[out.length - 1];
    if (last.type === "text") {
      const value = last.value.replace(/\s+$/, "");
      if (!value) {
        out.pop();
        continue;
      }
      if (value !== last.value) out[out.length - 1] = { ...last, value };
    }
    break;
  }
  return out;
}

function hastText(value: string): { type: "text"; value: string } {
  return { type: "text", value };
}

function hastElement(
  tagName: string,
  properties: NonNullable<HtmlElement["properties"]>,
  children: InlineContent,
): HtmlElement {
  return {
    type: "element",
    tagName,
    properties,
    children: children as HtmlElement["children"],
  };
}

function tableRowsOf(table: HtmlElement, section: "thead" | "tbody"): HtmlElement[] {
  const sectionEl = table.children.find(
    (child): child is HtmlElement => isElement(child) && child.tagName === section,
  );
  if (!sectionEl) return [];
  return sectionEl.children.filter(
    (child): child is HtmlElement => isElement(child) && child.tagName === "tr",
  );
}

function tableCellsOfRow(row: HtmlElement, tagName: "td" | "th"): HtmlElement[] {
  return row.children.filter(
    (child): child is HtmlElement => isElement(child) && child.tagName === tagName,
  );
}

function ieltsEntryRow(key: string, value: InlineContent): HtmlElement {
  return hastElement("p", { className: ["ielts-entry-card__row"] }, [
    hastElement("span", { className: ["ielts-entry-card__key"] }, [hastText(key)]),
    hastText(" "),
    hastElement("span", { className: ["ielts-entry-card__val"] }, value),
  ]);
}

function ieltsEntryCard(options: {
  variant: "expression" | "term";
  title: string;
  label: string;
  excerpt: string;
  titleChildren: InlineContent;
  pill?: { text: string; attribute: "data-register" | "data-transfer"; value: string };
  rows: HtmlElement[];
}): HtmlElement {
  const headChildren: InlineContent = [
    hastElement("span", { className: ["ielts-entry-card__title"] }, options.titleChildren),
  ];
  if (options.pill) {
    headChildren.push(
      hastElement(
        "span",
        {
          className: ["ielts-entry-card__pill"],
          [options.pill.attribute]: options.pill.value,
        },
        [hastText(options.pill.text)],
      ),
    );
  }
  return hastElement(
    "div",
    {
      className: ["math-item-card", "ielts-entry-card", `ielts-entry-card--${options.variant}`],
      "data-card-kind": options.variant,
      "data-card-label": options.label,
      "data-card-title": options.title,
      "data-card-excerpt": options.excerpt,
    },
    [
      hastElement("div", { className: ["math-item-head", "ielts-entry-card__head"] }, headChildren),
      hastElement("div", { className: ["ielts-entry-card__body"] }, options.rows),
    ],
  );
}

function ieltsCardList(cards: HtmlElement[]): HtmlElement {
  return hastElement("div", { className: ["ielts-card-list"] }, cards);
}

const IELTS_EXPRESSION_COLUMNS = 5;

/**
 * Split the 5-column `## 地道表达` table into one expanded, favoritable
 * `.math-item-card` per expression row. Falls back (returns undefined) when the
 * table shape differs so unknown layouts keep rendering as a normal table.
 */
function transformIeltsExpressionTable(table: HtmlElement): HtmlElement | undefined {
  const headerCells = tableRowsOf(table, "thead").flatMap((row) => {
    const headers = tableCellsOfRow(row, "th");
    return headers.length ? headers : tableCellsOfRow(row, "td");
  });
  if (headerCells.length !== IELTS_EXPRESSION_COLUMNS) return undefined;
  const bodyRows = tableRowsOf(table, "tbody");
  if (!bodyRows.length) return undefined;

  const cards: HtmlElement[] = [];
  for (const row of bodyRows) {
    const cells = tableCellsOfRow(row, "td");
    if (cells.length !== IELTS_EXPRESSION_COLUMNS) return undefined;
    const [phraseCell, contextCell, meaningCell, registerCell, exampleCell] = cells;
    if (!phraseCell || !contextCell || !meaningCell || !registerCell || !exampleCell) {
      return undefined;
    }
    const title = inlinePlainText(phraseCell.children);
    const contextText = inlinePlainText(contextCell.children);
    const meaning = inlinePlainText(meaningCell.children);
    const register = inlinePlainText(registerCell.children);
    const example = inlinePlainText(exampleCell.children);
    if (!title) return undefined;
    const excerpt =
      [meaning, example].filter(Boolean).join(" · ") || contextText || title;
    cards.push(
      ieltsEntryCard({
        variant: "expression",
        title,
        label: `地道表达 · ${title}`,
        excerpt,
        titleChildren: trimInlineChildren(phraseCell.children),
        pill: register ? { text: register, attribute: "data-register", value: register } : undefined,
        rows: [
          ieltsEntryRow("语境", trimInlineChildren(contextCell.children)),
          ieltsEntryRow("释义与搭配", trimInlineChildren(meaningCell.children)),
          ieltsEntryRow("例句", trimInlineChildren(exampleCell.children)),
        ],
      }),
    );
  }
  return ieltsCardList(cards);
}

const TERM_LABEL_ALIASES: Record<string, string> = {
  可否迁移到雅思: "雅思迁移",
  能否迁移到雅思: "雅思迁移",
  雅思迁移: "雅思迁移",
};

function listItemInlineChildren(li: HtmlElement): InlineContent | undefined {
  const meaningful = li.children.filter(
    (child) => child.type !== "text" || Boolean(child.value && child.value.trim()),
  );
  if (!meaningful.length) return undefined;
  if (meaningful.length === 1 && isElement(meaningful[0]) && meaningful[0].tagName === "p") {
    return meaningful[0].children;
  }
  if (
    meaningful.some(
      (child) =>
        isElement(child) &&
        (child.tagName === "p" ||
          child.tagName === "ul" ||
          child.tagName === "ol" ||
          child.tagName === "div"),
    )
  ) {
    return undefined;
  }
  return li.children;
}

function splitTermSegments(li: HtmlElement): InlineContent[] | undefined {
  const inline = listItemInlineChildren(li);
  if (!inline) return undefined;
  const segments: InlineContent[] = [[]];
  for (const child of inline) {
    if (child.type === "text") {
      const parts = child.value.split(/[｜|]/);
      parts.forEach((part, index) => {
        if (index > 0) segments.push([]);
        if (part) segments[segments.length - 1].push({ ...child, value: part });
      });
    } else {
      segments[segments.length - 1].push(child);
    }
  }
  return segments.map(trimInlineChildren).filter((segment) => segment.length > 0);
}

function parseTermListItem(li: HtmlElement):
  | {
      title: string;
      titleChildren: InlineContent;
      rows: HtmlElement[];
      rowTexts: string[];
      transfer?: "yes" | "no";
      meaning: string;
    }
  | undefined {
  const segments = splitTermSegments(li);
  if (!segments || segments.length < 2) return undefined;
  const titleChildren = segments[0];
  if (!titleChildren) return undefined;
  const title = inlinePlainText(titleChildren);
  if (!title) return undefined;

  const rows: HtmlElement[] = [];
  const rowTexts: string[] = [];
  let transfer: "yes" | "no" | undefined;
  let meaning = "";
  for (const segment of segments.slice(1)) {
    let key = "说明";
    let value: InlineContent = segment;
    const first = segment[0];
    if (first && first.type === "text") {
      const match = /^([^：:]{1,16})[：:]\s*/.exec(first.value);
      if (match) {
        const rawLabel = match[1].trim();
        key = TERM_LABEL_ALIASES[rawLabel] ?? rawLabel;
        const rest = first.value.slice(match[0].length);
        value = [...(rest ? [{ ...first, value: rest }] : []), ...segment.slice(1)];
      }
    }
    value = trimInlineChildren(value);
    if (!value.length) continue;
    const valueText = inlinePlainText(value);
    if (!valueText) continue;
    if (key === "本文含义" && !meaning) meaning = valueText;
    if (key === "雅思迁移") {
      transfer = /^可/.test(valueText) ? "yes" : /^不可/.test(valueText) ? "no" : undefined;
    }
    rows.push(ieltsEntryRow(key, value));
    rowTexts.push(valueText);
  }
  if (!rows.length) return undefined;
  return { title, titleChildren, rows, rowTexts, transfer, meaning };
}

/**
 * Split the `## 术语与黑话补充` bullet list into one expanded, favoritable
 * `.math-item-card` per term. Falls back (returns undefined) when any item
 * cannot be parsed cleanly so the original list is preserved.
 */
function transformIeltsTermsList(list: HtmlElement): HtmlElement | undefined {
  const items = list.children.filter(
    (child): child is HtmlElement => isElement(child) && child.tagName === "li",
  );
  if (!items.length) return undefined;
  const cards: HtmlElement[] = [];
  for (const item of items) {
    const parsed = parseTermListItem(item);
    if (!parsed) return undefined;
    cards.push(
      ieltsEntryCard({
        variant: "term",
        title: parsed.title,
        label: `术语 · ${parsed.title}`,
        excerpt: parsed.meaning || parsed.rowTexts.join(" · ") || parsed.title,
        titleChildren: parsed.titleChildren,
        pill: parsed.transfer
          ? {
              text: parsed.transfer === "yes" ? "可迁移雅思" : "暂不建议迁移",
              attribute: "data-transfer",
              value: parsed.transfer,
            }
          : undefined,
        rows: parsed.rows,
      }),
    );
  }
  return ieltsCardList(cards);
}

/**
 * Transform `english-news-reading` articles:
 * 1. Inject per-paragraph collapsible Chinese translations under `[N]` English paragraphs.
 * 2. Wrap each `###` under `## 长难句拆解` into a `.math-item-card` (`expression`) with
 *    the structural breakdown folded under the original sentence.
 * 3. Fold IELTS reading comprehension answers (`定位 / 依据 / 答案`) under each question.
 * 4. Split `## 地道表达` rows and `## 术语与黑话补充` items into individual expanded
 *    `.math-item-card` entries (`expression` / `term`) that are favoritable.
 * 5. Support explicit blockquote folds & key takeaway / expression cards.
 */
function transformEnglishNews(
  nodes: RootContent[],
  inlineTranslations?: ReadonlyMap<number, string>,
): RootContent[] {
  const base = groupExplicitBlockquoteFolds(nodes);
  const out: RootContent[] = [];
  let section = "";
  let inReadingQuestions = false;
  let i = 0;

  while (i < base.length) {
    const node = base[i];
    if (!isElement(node)) {
      out.push(node);
      i += 1;
      continue;
    }

    const depth = headingDepth(node);
    if (depth === 2) {
      section = plainText(node).trim();
      inReadingQuestions = false;
      out.push(node);
      i += 1;
      continue;
    }

    // 1. Inline paragraph translation fold under `[N] ...` in `## 英语原文`
    if (section === "英语原文" && inlineTranslations?.size && node.tagName === "p") {
      const num = paragraphNumberOf(node);
      out.push(node);
      if (num !== null) {
        const translated = inlineTranslations.get(num);
        if (translated) {
          const trP: HtmlElement = {
            type: "element",
            tagName: "p",
            properties: { lang: "zh-CN" },
            children: [{ type: "text", value: translated }],
          };
          out.push(
            makeFoldWrapper(
              { zh: `[${num}] 中文译文`, en: `[${num}] Chinese translation`, kind: "translation" },
              [trP],
            ),
          );
        }
      }
      i += 1;
      continue;
    }

    // 2. Sentence breakdown cards under `## 长难句拆解`
    if (section === "长难句拆解" && depth === 3) {
      const headingLabel = plainText(node).trim();
      const cardChildren: RootContent[] = [node];
      const breakdownChildren: RootContent[] = [];
      let seenOriginalSentence = false;
      let j = i + 1;

      while (j < base.length) {
        const next = base[j];
        if (isWhitespaceText(next)) {
          if (seenOriginalSentence) breakdownChildren.push(next);
          else cardChildren.push(next);
          j += 1;
          continue;
        }
        if (isElement(next)) {
          const nextDepth = headingDepth(next);
          if (nextDepth !== undefined && nextDepth <= 3) break;
          if (next.tagName === "hr") break;
          if (!seenOriginalSentence && next.tagName === "p") {
            const lead = leadingStrongInfo(next);
            if (lead && /^原句(?:$|\s*[：:])/.test(lead.label)) {
              cardChildren.push(next);
              seenOriginalSentence = true;
              j += 1;
              continue;
            }
          }
        }
        if (seenOriginalSentence) breakdownChildren.push(next);
        else cardChildren.push(next);
        j += 1;
      }

      while (breakdownChildren.length && isWhitespaceText(breakdownChildren[breakdownChildren.length - 1])) {
        breakdownChildren.pop();
      }

      if (seenOriginalSentence && breakdownChildren.some((c) => !isWhitespaceText(c))) {
        cardChildren.push(
          makeFoldWrapper(
            { zh: "结构剖析与写作迁移", en: "Breakdown & writing transfer", kind: "analysis" },
            breakdownChildren,
          ),
        );
      }

      const card: HtmlElement = {
        type: "element",
        tagName: "div",
        properties: {
          className: ["math-item-card"],
          "data-card-kind": "expression",
          "data-card-label": `长难句 · ${headingLabel}`,
        },
        children: cardChildren as HtmlElement["children"],
      };
      out.push(card);
      i = j;
      continue;
    }

    // 3. IELTS Reading comprehension answer folds under `## 雅思迁移` -> `**阅读**`
    if (section === "雅思迁移") {
      if (node.tagName === "p") {
        const lead = leadingStrongInfo(node);
        if (lead && /^阅读(?:$|\s*[：:])/.test(lead.label)) inReadingQuestions = true;
        else if (lead && /^写作(?:$|\s*[：:])/.test(lead.label)) inReadingQuestions = false;
      }
      if (inReadingQuestions && node.tagName === "ol") {
        const nextChildren = node.children.map((child) =>
          isElement(child) && child.tagName === "li" ? splitReadingQuestionItem(child) : child,
        );
        out.push({ ...node, children: nextChildren as HtmlElement["children"] });
        i += 1;
        continue;
      }
    }

    // 4. IELTS expressions (`## 地道表达` table) -> individual expanded cards.
    if (section === "地道表达" && node.tagName === "table") {
      const cardList = transformIeltsExpressionTable(node);
      if (cardList) {
        out.push(cardList);
        i += 1;
        continue;
      }
    }

    // 5. IELTS terms & jargon (`## 术语与黑话补充` list) -> individual expanded cards.
    if (section === "术语与黑话补充" && node.tagName === "ul") {
      const cardList = transformIeltsTermsList(node);
      if (cardList) {
        out.push(cardList);
        i += 1;
        continue;
      }
    }

    out.push(node);
    i += 1;
  }

  return out;
}

const STUDY_AID_LABEL =
  /^(?:误区|易错点|易混点|常见错误|常见误区|避坑|理解关键|关键结论|核心结论|核心要点|核心观点|核心框架|核心判断|要点|总结|小结|本章小结|阅读提醒|注意事项|Pitfalls?|Common (?:pitfall|mistake)s?|Key (?:takeaway|conclusion|insight)|Summary|Recap|Caution|Watch out)(?=$|\s*[：:]|\s*[（(]|\u3000)/i;

function isStudyAidLabel(label: string): boolean {
  const value = label.trim();
  if (!value) return false;
  const meta = classifyBlockquote(value);
  if (meta.cardKind === "pitfall" || meta.cardKind === "key") return true;
  return STUDY_AID_LABEL.test(value);
}

function isStudyAidElement(node: RootContent): boolean {
  if (!isElement(node)) return false;
  if (node.tagName === "blockquote") {
    return isStudyAidLabel(blockquoteLeadLabel(node).label);
  }
  if (node.tagName === "p") {
    return isStudyAidLabel(leadingStrongInfo(node)?.label ?? "");
  }
  return false;
}

function wrapStudyAidParagraph(node: HtmlElement): HtmlElement {
  return {
    type: "element",
    tagName: "blockquote",
    properties: {},
    children: [node],
  };
}

function extractStudyAidsFromNode(child: RootContent): {
  node?: RootContent;
  aids: RootContent[];
} {
  if (isStudyAidElement(child)) {
    if (!isElement(child)) return { aids: [] };
    return {
      aids: [child.tagName === "p" ? wrapStudyAidParagraph(child) : child],
    };
  }
  const containerTags = new Set(["blockquote", "div", "li", "ul", "ol", "section", "td", "th"]);
  if (isElement(child) && containerTags.has(child.tagName)) {
    const nested = extractStudyAidsFromList(child.children as RootContent[]);
    if (nested.aids.length) {
      if (!nested.kept.some((item) => !isWhitespaceText(item))) {
        return { aids: nested.aids };
      }
      child.children = nested.kept as HtmlElement["children"];
      return { node: child, aids: nested.aids };
    }
  }
  return { node: child, aids: [] };
}

function extractStudyAidsFromList(nodes: RootContent[]): {
  kept: RootContent[];
  aids: RootContent[];
} {
  const kept: RootContent[] = [];
  const aids: RootContent[] = [];
  for (let i = 0; i < nodes.length; i += 1) {
    const child = nodes[i];
    if (isStudyAidElement(child)) {
      if (isElement(child)) {
        aids.push(child.tagName === "p" ? wrapStudyAidParagraph(child) : child);
        // Keep the source's trailing separator with the extracted card so
        // highlight/annotation text offsets stay identical to static rendering.
        while (i + 1 < nodes.length && isWhitespaceText(nodes[i + 1])) {
          i += 1;
          aids.push(nodes[i]);
        }
      }
      continue;
    }
    const extracted = extractStudyAidsFromNode(child);
    if (extracted.node) kept.push(extracted.node);
    aids.push(...extracted.aids);
  }
  return { kept, aids };
}

// Keep source order when a figure interrupts a solution. A continuation gets
// its own fold so the diagram and its caption remain visible in either state.
// Study aids (易错点 / 理解关键 / 总结 ...) are never buried in a fold or a
// question card: remove them from the fold, keep the fold contiguous, and
// surface them as independent visible blocks afterwards.
function separateStudyFigures(nodes: RootContent[]): RootContent[] {
  return nodes.flatMap((node): RootContent[] => {
    if (!isElement(node)) return [node];
    if (node.tagName === "p" && isStudyAidElement(node)) {
      return [wrapStudyAidParagraph(node)];
    }
    if (!isCampusFoldWrapper(node)) {
      if (node.tagName === "div") {
        const processed = separateStudyFigures(node.children as RootContent[]);
        const classes = Array.isArray(node.properties?.className)
          ? node.properties.className
          : [];
        const isCard = Array.isArray(classes) && classes.includes("math-item-card");
        if (isCard) {
          const kept: RootContent[] = [];
          const hoisted: RootContent[] = [];
          for (const child of processed) {
            if (isStudyAidElement(child)) hoisted.push(child);
            else kept.push(child);
          }
          node.children = kept as HtmlElement["children"];
          if (hoisted.length) return [node, ...hoisted];
        } else {
          node.children = processed as HtmlElement["children"];
        }
      }
      return [node];
    }
    if (!["solution", "analysis", "proof"].includes(String(node.properties["data-fold-kind"]))) return [node];

    const parts: RootContent[] = [];
    const pendingAids: RootContent[] = [];
    const emitAids = () => {
      if (pendingAids.length) parts.push(...pendingAids.splice(0));
    };
    let pending: HtmlElement["children"] = [];
    const flush = () => {
      if (pending.some(child => !isWhitespaceText(child))) {
        parts.push({ ...node, properties: { ...node.properties }, children: pending });
      } else parts.push(...pending);
      pending = [];
    };
    let afterImage = false;
    const visible = (child: RootContent) => {
      if (!isElement(child)) return false;
      if (child.tagName === "blockquote") {
        return isStudyAidElement(child);
      }
      if (child.tagName !== "p") return child.tagName === "figure" || isSceneFigure(child);
      const label = leadingStrongInfo(child)?.label;
      const image = child.children.some(c => c.type === "element" &&
        (c.tagName === "img" || (c.tagName === "a" && c.children.some(t => t.type === "element" && t.tagName === "img"))));
      // Keep a conclusion visible in source order even if an earlier pitfall
      // was moved after the complete worked example.
      return label === "重要结论" || image || isFigureCaptionParagraph(child) || isStudyAidLabel(label ?? "") || isDiagramGuide(plainText(child).trim(), afterImage);
    };
    const foldChildren = node.children as RootContent[];
    let tableCaption = false;
    for (let index = 0; index < foldChildren.length; index += 1) {
      const originalChild = foldChildren[index];
      const extracted = extractStudyAidsFromNode(originalChild);
      if (extracted.aids.length) {
        pendingAids.push(...extracted.aids);
        // Keep whitespace separators that originally followed this child on
        // the same side of the extracted card as in static rendering.
        while (index + 1 < foldChildren.length && isWhitespaceText(foldChildren[index + 1])) {
          index += 1;
          pendingAids.push(foldChildren[index]);
        }
      }
      const child = extracted.node;
      if (!child) continue;
      const caption = isElement(child) && /^表\s*\d/.test(leadingStrongInfo(child)?.label ?? "");
      const show = visible(child) || caption || (tableCaption && isElement(child) && child.tagName === "table");
      if (isElement(child)) tableCaption = caption;
      if (isElement(child)) afterImage = isImageOnlyParagraph(child) || isSceneFigure(child);
      if (show) {
        flush();
        // A newly exposed conclusion isn't a figure boundary. Leave any
        // pending note and its separator at the original figure/end point.
        if (!isElement(child) || leadingStrongInfo(child)?.label !== "重要结论") emitAids();
        parts.push(...separateStudyFigures([child]));
      } else if (isElement(child) && child.tagName === "blockquote" && child.children.some(visible)) {
        let inner: HtmlElement["children"] = [];
        const quote = () => {
          if (inner.some(c => !isWhitespaceText(c))) pending.push({ ...child, children: inner });
          else pending.push(...inner);
          inner = [];
        };
        for (const c of child.children) {
          if (visible(c)) {
            quote();
            flush();
            emitAids();
            parts.push(...separateStudyFigures([c]));
          } else inner.push(c);
        }
        quote();
      } else pending.push(child as HtmlElement["children"][number]);
    }
    flush();
    emitAids();
    return parts;
  });
}

function isSolutionFoldWrapper(node: RootContent): boolean {
  if (!isCampusFoldWrapper(node) || !isElement(node)) return false;
  return ["solution", "analysis", "proof"].includes(String(node.properties?.["data-fold-kind"]));
}

// Keep study aids visible after their matching solution/proof folds. A card
// that was followed by solution folds gets its extracted aid after those folds;
// an aid nested in a split solution moves after the complete fold.
function moveStudyAidsAfterSolutionFolds(nodes: RootContent[]): RootContent[] {
  const out: RootContent[] = [];
  let i = 0;
  while (i < nodes.length) {
    const node = nodes[i];
    if (isElement(node) && isStudyAidElement(node)) {
      let scan = i;
      while (true) {
        scan += 1;
        while (scan < nodes.length && isWhitespaceText(nodes[scan])) scan += 1;
        if (scan < nodes.length && isElement(nodes[scan]) && isStudyAidElement(nodes[scan])) continue;
        break;
      }
      if (scan < nodes.length && isSolutionFoldWrapper(nodes[scan])) {
        let k = scan;
        let lastFold = scan;
        while (k < nodes.length) {
          if (isWhitespaceText(nodes[k])) {
            k += 1;
            continue;
          }
          if (isSolutionFoldWrapper(nodes[k])) {
            lastFold = k;
            k += 1;
            continue;
          }
          break;
        }
        out.push(...nodes.slice(scan, lastFold + 1));
        out.push(...nodes.slice(i, scan));
        out.push(...nodes.slice(lastFold + 1, k));
        i = k;
        continue;
      }
    }
    out.push(node);
    i += 1;
  }
  return out;
}

// Keep the original inline nodes (especially math, links and code) intact.
function breakStudyPoints(node: HtmlElement, note = false) {
  const label = node.tagName === "p" ? leadingStrongInfo(node)?.label : "";
  const lead = node.tagName === "blockquote" ? blockquoteLeadLabel(node).label : label;
  const inside = note || /^(?:理解关键|总结|小结|要点|关键结论|核心结论|误区|易错点|易混点|常见错误|补充说明|阅读提醒|Key takeaway|Summary|Pitfalls?)/i.test(lead ?? "")
    || ["key", "pitfall", "note", "summary"].includes(String(node.properties["data-card-kind"]));
  if (inside && node.tagName === "p") {
    // CommonMark treats "3. ..." after a paragraph as a soft continuation.
    // Restore the line boundary without re-parsing math or changing source offsets.
    node.children = node.children.flatMap((child): HtmlElement["children"] => {
      if (child.type !== "text" || !child.value.includes("\n")) return [child];
      const parts = child.value.split(/\n(?=[ \t]*(?:\d{1,3}[.．、](?!\d)|[（(]\d{1,3}[）)]))/);
      if (parts.length === 1) return [child];
      return parts.flatMap((value, i): HtmlElement["children"] => [
        ...(i ? [{ type: "element" as const, tagName: "br", properties: {}, children: [] }] : []),
        { type: "text", value },
      ]);
    });
    const marker = /[（(](\d{1,2})[）)]/g;
    const numbers = node.children.flatMap(c => c.type === "text"
      ? [...c.value.matchAll(marker)].map(m => Number(m[1])) : []);
    if (numbers[0] !== 1 || !numbers.includes(2)) return;
    let expected = 1;
    const out: HtmlElement["children"] = [];
    for (const c of node.children) {
      if (c.type !== "text") { out.push(c); continue; }
      let start = 0;
      for (const m of c.value.matchAll(marker)) {
        if (Number(m[1]) !== expected) continue;
        expected++;
        const prefix = c.value.slice(start, m.index);
        if (prefix) out.push({ type: "text", value: prefix });
        const previous = out.at(-1);
        if (previous && !(isElement(previous) && previous.tagName === "br") && !(out.length === 1 && !prefix.trim() && out[0].type === "text"))
          out.push({ type: "element", tagName: "br", properties: {}, children: [] });
        start = m.index!;
      }
      out.push({ type: "text", value: c.value.slice(start) });
    }
    node.children = out;
    return;
  }
  for (const child of node.children) if (isElement(child)) breakStudyPoints(child, inside);
}

export function rehypeVisibleStudyAids() {
  return (tree: HtmlRoot) => {
    // A detached preview can only learn the question key after grouping.
    for (const node of tree.children) {
      if (!isElement(node) || !node.properties["data-question-key"]) continue;
      const kind = node.properties["data-card-kind"];
      if (kind === "theorem" || kind === "property") {
        node.properties["data-card-kind"] = "question";
        delete node.properties["data-card-id"];
        delete node.properties["data-card-label"];
      }
    }
    tree.children = moveStudyAidsAfterSolutionFolds(separateStudyFigures(tree.children));
    for (const node of tree.children) if (isElement(node)) breakStudyPoints(node);
  };
}

export function rehypeStudyBlocks(options?: {
  profile?: StudyBlockProfile;
  questions?: readonly { start: number }[];
  article?: boolean;
  inlineTranslations?: ReadonlyMap<number, string>;
}) {
  const profile = options?.profile ?? "campus-stem";
  const inlineTranslations = options?.inlineTranslations;
  return (tree: HtmlRoot) => {
    if (!Array.isArray(tree.children)) return;
    // Also covers detached favorite-card previews and direct HAST callers.
    consumeStudyBoundaries(tree);
    if (profile === "campus-stem" || profile === "pro-stem") {
      markSplitDefinitions(tree.children);
      const folded = groupFolds(tree.children);
      tree.children = groupCards(folded, profile === "pro-stem", new Set(options?.questions?.map(q => q.start)), !!options?.article);
      return;
    }
    if (profile === "english-news") {
      tree.children = transformEnglishNews(tree.children, inlineTranslations);
      return;
    }
    // `ai-engineering` and `curated-notes`: fluid prose with explicit blockquote cards & folds.
    tree.children = groupExplicitBlockquoteFolds(tree.children);
  };
}

/**
 * Backward-compatible alias for the five campus courses.
 */
export function rehypeCampusInteractive() {
  return rehypeStudyBlocks({ profile: "campus-stem" });
}
