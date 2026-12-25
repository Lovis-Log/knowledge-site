import type { Element as HtmlElement, Root as HtmlRoot, RootContent } from "hast";
import {
  campusBlockquoteFold,
  campusCardStarter,
  campusProseFold,
  type CampusFoldMeta,
} from "./note-emphasis";

/**
 * The five campus courses with interactive folding & knowledge cards
 * (lectures + homework). Engineering Drawing is intentionally excluded.
 */
export const CAMPUS_INTERACTIVE_BOOKS = [
  "campus-mathematical-analysis",
  "campus-linear-algebra-analytic-geometry",
  "campus-basic-physics",
  "campus-discrete-mathematics",
  "campus-cpp-programming",
] as const;

const CAMPUS_INTERACTIVE_SET = new Set<string>(CAMPUS_INTERACTIVE_BOOKS);

export function isCampusInteractiveBook(bookSlug: string): boolean {
  return CAMPUS_INTERACTIVE_SET.has(bookSlug);
}

export const FOLD_OPEN_EVENT = "lovismind:fold-open";

/**
 * Expands any closed `.fold-proof` ancestors of `node` (used for programmatic
 * jumps such as annotations, favorites, or deep-link hashes).
 */
export function openAncestorFolds(node: Node | null): boolean {
  if (!node) return false;
  let el: Element | null = node instanceof Element ? node : node.parentElement;
  let opened = false;
  while (el) {
    const fold = el.closest<HTMLElement>(".fold-proof");
    if (!fold) break;
    if (fold.dataset.open !== "true") {
      fold.dataset.open = "true";
      fold.dispatchEvent(new CustomEvent(FOLD_OPEN_EVENT, { bubbles: true }));
      opened = true;
    }
    el = fold.parentElement;
  }
  return opened;
}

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

function leadingPlainFold(p: HtmlElement): CampusFoldMeta | undefined {
  if (p.tagName !== "p") return undefined;
  const first = firstMeaningfulChild(p);
  if (!first || first.type !== "text" || typeof first.value !== "string") return undefined;
  const text = first.value.trimStart();
  if (/^解\s*[：:]/.test(text)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^证明\s*[：:]/.test(text)) {
    return { zh: "证明", en: "Proof", kind: "proof" };
  }
  return undefined;
}

function headingDepth(el: HtmlElement): number | undefined {
  const match = /^h([1-6])$/.exec(el.tagName);
  return match ? Number(match[1]) : undefined;
}

function headingFoldMeta(el: HtmlElement): CampusFoldMeta | undefined {
  const depth = headingDepth(el);
  if (depth !== 3 && depth !== 4) return undefined;
  const text = plainText(el).trim();
  if (/^(?:补充证明|另证)(?:$|[\s（(：:])/.test(text)) {
    return { zh: "补充证明", en: "Supplemental proof", kind: "proof" };
  }
  if (/^证明(?:$|[\s（(：:])/.test(text)) {
    return { zh: "证明", en: "Proof", kind: "proof" };
  }
  if (/^补充解答(?:$|[\s（(：:])/.test(text)) {
    return { zh: "补充解答", en: "Supplemental solution", kind: "solution" };
  }
  if (/^教师解答(?:$|[\s（(：:])/.test(text)) {
    return { zh: "教师解答", en: "Instructor solution", kind: "solution" };
  }
  if (/^(?:解答|解)(?:$|[\s（(：:])/.test(text)) {
    return { zh: "解答", en: "Solution", kind: "solution" };
  }
  if (/^解析(?:$|[\s（(：:])/.test(text)) {
    return { zh: "解析", en: "Analysis", kind: "analysis" };
  }
  return undefined;
}

function headingExampleStarter(el: HtmlElement): { label: string } | undefined {
  if (el.tagName !== "h3" && el.tagName !== "h4") return undefined;
  const text = plainText(el).trim();
  const match = /^(例题|例\s*[\d.\-—]+)(?:$|[\s（(：:])/.exec(text);
  if (!match) return undefined;
  return { label: match[1].trim() };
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
  /^(?:情形|情况|第[一二三四五六七八九十\d]+步|步骤|必要性|充分性|归纳奠基|归纳假设|归纳步骤|基础步骤|思路|分析|解析|补充解析|解答|解(?=$|[\s（(：:.。])|代码|参考程序|输入|输出|运行结果|验算|检验|评分标准|结论|要点|边界情形|讨论|法\s*\d+|方法\s*[一二三\d]|（\d+）|\(\d+\)|[①②③④⑤⑥⑦⑧⑨⑩]|\$)/;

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
    (current.zh === "答案" || current.zh === "教师解答") &&
    /^(?:解|解答|解析|补充解析)(?:$|\s*[：:.。]|\s*[（(])/.test(v)
  ) {
    return {
      zh: current.zh === "教师解答" ? "教师解答" : "答案与解析",
      en: current.zh === "教师解答" ? "Instructor solution" : "Answer & analysis",
      kind: "solution",
    };
  }
  return undefined;
}

function isContinuationBold(label: string): boolean {
  const value = label.trim();
  if (CONTINUATION_BOLD.test(value)) return true;
  // Sub-case headers like `1.` or `(1)` or `a = 0` or `当 ... 时`
  if (/^\d+\s*[.．、)]/.test(value)) return true;
  return false;
}

function isStandaloneTopicBold(p: HtmlElement): boolean {
  const info = leadingStrongInfo(p);
  if (!info) return false;
  if (HARD_STOP_BOLD.test(info.label)) return true;
  if (isContinuationBold(info.label)) return false;
  // Bold inline section lead ending with sentence punctuation or colon (e.g. **无穷大量的四则运算。**, **应用一：重证例 5。**)
  if (/[。：:]$/.test(info.label) && info.label.length >= 4) return true;
  return false;
}

function isDisplayMathPre(el: HtmlElement): boolean {
  if (el.tagName !== "pre") return false;
  const child = el.children[0];
  if (!child || child.type !== "element" || child.tagName !== "code") return false;
  const cls = child.properties?.className;
  return Array.isArray(cls) && cls.includes("language-math");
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
  return /^(?:图|读图说明)[：:\s]/u.test(text);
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
      const depth = headingDepth(node)!;
      const group: RootContent[] = [node];
      let j = i + 1;
      while (j < nodes.length) {
        const next = nodes[j];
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
            const { label } = blockquoteLeadLabel(next);
            if (/^题目\s*[：:]?$/.test(label)) break;
          }
          if (next.tagName === "p") {
            const info = leadingStrongInfo(next);
            if (info && HARD_STOP_BOLD.test(info.label)) break;
          }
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
      const strongInfo = leadingStrongInfo(node);
      const plainMeta = strongInfo ? undefined : leadingPlainFold(node);
      const startMeta = strongInfo ? campusProseFold(strongInfo.label) : plainMeta;

      if (startMeta) {
        let meta: CampusFoldMeta = { ...startMeta };
        const group: RootContent[] = [node];
        let j = i + 1;
        const startedWithAnswer = startMeta.zh === "答案";
        let stoppedByQed = endsWithQed(node);
        let absorbedAnswerNote = false;

        while (!stoppedByQed && j < nodes.length) {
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
          if (headingDepth(next) !== undefined || next.tagName === "hr") break;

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
            break;
          }

          if (next.tagName === "p") {
            const nextStrong = leadingStrongInfo(next);
            if (nextStrong) {
              const merged = isMergeableFollowupFold(meta, nextStrong.label);
              if (merged) {
                meta = merged;
                group.push(next);
                j += 1;
                if (endsWithQed(next)) stoppedByQed = true;
                continue;
              }
              // Separate alternative solution/proof (e.g. `解法二`, `补充解答`, `教师解答`) starts its own fold.
              const nextFold = campusProseFold(nextStrong.label);
              if (nextFold && !/^(?:解析|补充解析|参考程序)$/.test(nextFold.zh)) {
                break;
              }
              if (isStandaloneTopicBold(next)) {
                break;
              }
            } else if (leadingPlainFold(next)) {
              if (startedWithAnswer) {
                meta = { zh: "答案与解析", en: "Answer & analysis", kind: "solution" };
                group.push(next);
                j += 1;
                if (endsWithQed(next)) stoppedByQed = true;
                continue;
              }
              break;
            }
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

        const isSoloOpener = Boolean(strongInfo && !strongInfo.hasRest);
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

/**
 * Pass 2: Wrap theorem, property, corollary, lemma, and example statements
 * (plus their immediately attached proof/solution fold) in `.math-item-card`.
 */
function groupCards(nodes: RootContent[]): RootContent[] {
  const out: RootContent[] = [];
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
    let startDepth: number | undefined;

    if (node.tagName === "p") {
      const strongInfo = leadingStrongInfo(node);
      if (strongInfo) {
        cardInfo = campusCardStarter(strongInfo.label);
      }
    } else {
      const hEx = headingExampleStarter(node);
      if (hEx) {
        cardInfo = { kind: "example", label: hEx.label };
        isHeadingCard = true;
        startDepth = headingDepth(node);
      }
    }

    if (!cardInfo) {
      out.push(node);
      i += 1;
      continue;
    }

    const group: RootContent[] = [node];
    let j = i + 1;
    let seenFold = false;
    let statementBlocks = 0;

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
        if (!isHeadingCard || nextDepth <= (startDepth ?? 3)) break;
      }
      if (next.tagName === "hr" || next.tagName === "blockquote") break;

      if (next.tagName === "p") {
        const nextStrong = leadingStrongInfo(next);
        if (nextStrong) {
          // Stop on any new card, definition, problem, or unrelated section header.
          if (campusCardStarter(nextStrong.label) || isStandaloneTopicBold(next)) break;
        }
        // Keep statement diagrams + captions if they appear inside the problem prompt before its fold,
        // but don't swallow trailing lecture commentary after a theorem/example without a fold.
        if (!isImageOnlyParagraph(next) && !isFigureCaptionParagraph(next)) {
          statementBlocks += 1;
          // If no fold appeared yet and we have multiple standalone paragraphs after a theorem/property,
          // stop conservatively so we don't swallow surrounding lecture prose.
          if (cardInfo.kind !== "example" && statementBlocks > 2) break;
          if (cardInfo.kind === "example" && statementBlocks > 4) break;
        }
      } else if (next.tagName === "pre" && !isDisplayMathPre(next)) {
        // C++ lecture examples include their code block directly inside the example card.
        statementBlocks += 1;
      } else if (next.tagName === "ul" || next.tagName === "ol" || next.tagName === "table") {
        statementBlocks += 1;
      } else {
        break;
      }

      group.push(next);
      j += 1;
    }

    while (group.length > 1 && isWhitespaceText(group[group.length - 1])) {
      group.pop();
      j -= 1;
    }

    out.push(makeCardWrapper(cardInfo.kind, cardInfo.label, group));
    i = j;
  }

  return out;
}

/**
 * Rehype plugin that wraps campus proofs/solutions/homework analyses into
 * `.fold-proof` blocks and groups theorems/properties/examples into `.math-item-card`
 * containers while keeping every text node and KaTeX expression in exact DOM order.
 */
export function rehypeCampusInteractive() {
  return (tree: HtmlRoot) => {
    if (!Array.isArray(tree.children)) return;
    const folded = groupFolds(tree.children);
    tree.children = groupCards(folded);
  };
}
