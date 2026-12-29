import { studyFences } from "./study-fences";
import { isDiagramGuide, studyNoteLabel } from "./study-aids";
import type { Element, Root } from "hast";

// Offsets refer to the exact normalized Markdown shipped in this chapter version.
export interface Question {
  key: string;
  start: number;
  answer: number;
  end: number;
  common?: [number, number];
  title?: string;
}

// Keep fenced programs verbatim. Independent study notes and explanatory
// figures belong to the chapter. Images in the question itself are essential.
const PROMPT_STUDY_AID =
  /^(?:误区|易错点|易混点|常见错误|常见误区|理解关键|关键结论|核心结论|要点|总结|小结|本章小结|阅读提醒|注意事项|Pitfalls?|Common (?:pitfall|mistake)s?|Key (?:takeaway|conclusion|insight)|Summary|Recap)(?=$|\s*[：:]|\s*[（(]|\u3000)/i;

function stripPromptStudyAids(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const quote = /^>\s*\*\*([^*]+)\*\*/.exec(trimmed);
    const plain = /^\*\*([^*]+)\*\*/.exec(trimmed);
    const label = (quote?.[1] ?? plain?.[1])?.trim();
    if (label && PROMPT_STUDY_AID.test(label)) {
      if (quote) {
        while (i < lines.length && lines[i].trim().startsWith(">")) i += 1;
      } else {
        while (i < lines.length && lines[i].trim()) i += 1;
      }
      continue;
    }
    out.push(line);
    i += 1;
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function isSolutionOpenerLine(raw: string): boolean {
  const line = raw.trim();
  if (!line) return false;
  const heading = /^#{2,6}\s+(.*)$/.exec(line);
  if (heading) {
    const text = heading[1].trim().replace(/^\d+(?:\.\d+)*\s+/, "");
    if (/^[（(]\s*\d+\s*[）)]/.test(text)) return true;
    return /^(?:解|证明|解答|解析|证法|解法|另解|补充解答|补充解析|补充证明|教师解答|教师证明|教师答案|课件解答|教材答案|AI\s*补充)/.test(
      text,
    );
  }
  const body = line.replace(/^>\s*/, "").trim();
  const bold = /^\*\*([^*]+)\*\*/.exec(body);
  const label = bold?.[1] ?? /^(?:解|答|证)\s*[：:]/.exec(body)?.[0];
  if (!label) return false;
  const clean = label.trim().replace(/\s*[：:]$/, "");
  if (/^(?:补充说明|注|说明|注意|误区|易错点|理解关键|关键结论|总结|小结)/.test(clean)) return false;
  if (/^AI\s*补充/.test(clean)) return true;
  if (
    /^(?:(?:参考|教师|教材|课件|补充|标准|原书|官方)?(?:解答|答案|解析|证明|解法|思路|分析|参考程序|解题思路)|解|证|答)(?:$|[\s：:.。（(])/.test(
      clean,
    )
  ) {
    return true;
  }
  if (
    /^(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?|Lecturer(?:['’]s)?|Slide|Textbook)\s+(?:worked\s+)?(?:solutions?|answers?|proofs?)(?:$|[\s：:.(])/i.test(
      clean,
    ) ||
    /^(?:AI[\s-]*)?supplement(?:al|ary)?(?:\s+(?:solutions?|answers?|proofs?))?(?:$|[\s：:.(])/i.test(
      clean,
    )
  ) {
    return true;
  }
  return /^[（(]\s*\d+\s*[）)]/.test(clean);
}

/**
 * Older indexing treated a plain paragraph beginning `证明：...` as the answer
 * start even when it is the question's own statement ("Prove that ..."). Split
 * that leading statement back into the prompt and keep the real solution (which
 * starts at the next explicit opener) as the answer.
 */
function splitLeadingProofStem(source: string): { stem: string; rest: string } | undefined {
  if (!/^\s*证明\s*[：:]/.test(source)) return undefined;
  if (/^\s*\*\*/.test(source)) return undefined;
  const lines = source.split(/\r?\n/);
  let offset = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (i > 0 && isSolutionOpenerLine(line)) {
      const stem = source.slice(0, offset).trim();
      const rest = source.slice(offset).trim();
      if (stem && rest) return { stem, rest };
    }
    offset += line.length + 1;
  }
  return undefined;
}

function reviewAnswer(markdown: string) {
  const lines = markdown.split("\n");
  const blocks = new Map([...studyFences(lines)].map(block => [block.start, block]));
  let skipNote = false;
  let afterImage = false;
  let end = 0;
  let skipBlock = false;
  return lines.filter((line, i) => {
    if (i < end) return !skipBlock;
    const text = line.replace(/^\s*(?:>\s*)*/, "");
    const quoted = /^\s*>/.test(line);
    if (!quoted) skipNote = false;
    const block = blocks.get(i);
    if (block) {
      end = block.end;
      afterImage = Boolean(block.spec);
      skipBlock = skipNote || afterImage;
      return !skipBlock;
    }
    if ((text.startsWith("**") && studyNoteLabel.test(text.slice(2))) || /^(?:误区|易错点)[：:]/.test(text)) {
      afterImage = false;
      skipNote = quoted;
      return false;
    }
    const image = /^\[?!\[.*?\]\(/.test(text);
    const guide = isDiagramGuide(text.replace(/^\*+/, ""), afterImage);
    if (text.trim()) afterImage = image;
    return !skipNote && !image && !guide;
  }).join("\n").trim();
}

// The index fingerprints the original stem, independent of review formatting.
export function questionStem(body: string, q: Question) {
  const shared = q.common ? body.slice(...q.common).trim() : "";
  const prompt = [shared, body.slice(q.start, q.answer).trim()]
    .filter(Boolean)
    .join("\n\n");
  const filled = prompt.includes("**原题**") &&
    body.slice(q.answer, q.end).match(/答案[：:]\s*([A-D])\b/i);
  return filled ? prompt.replace("（" + filled[1] + "）", "（　）") : prompt;
}

export function questionText(body: string, q: Question) {
  let prompt = questionStem(body, q);
  const sourceSlice = body.slice(q.answer, q.end).trim();
  const split = splitLeadingProofStem(sourceSlice);
  const source = split ? split.rest : sourceSlice;
  if (split) prompt = [prompt, split.stem].filter(Boolean).join("\n\n");
  prompt = stripPromptStudyAids(prompt);
  // Older exam sheets put the entire solution under a generic note label.
  const explained = source.replace(/^>\s*\*\*补充说明\*\*[：:]?\s*(?:>\s*\n)?/, "");
  let answer = reviewAnswer(explained)
    .replace(/^((?:定位|Location)[：:][^\n]*)\n\s*/, "$1\n\n")
    .replace(/\n\s+(?=(?:依据|答案|Evidence|Answer)[：:])/g, "\n\n");
  // In graph problems the complete answer can be a single diagram.
  if (!answer && /^!\[/.test(source)) answer = source;
  const output = prompt.match(/\n\*\*输出[：:]\*\*\s*```text\b[\s\S]*$/);
  if (output && source.startsWith("> **补充说明**")) {
    prompt = prompt.slice(0, output.index).trim();
    answer = [output[0].trim(), answer].filter(Boolean).join("\n\n");
  }
  return { prompt, answer };
}

export function sourceStart(node: Element): number | undefined {
  if (node.position) return node.position.start.offset;
  const first = node.children.find((child) => child.type === "element");
  return first?.type === "element" ? sourceStart(first) : undefined;
}

export function rehypeQuestions(questions: readonly Question[]) {
  return (tree: Root) => {
    const byStart = new Map(questions.map((q) => [q.start, q]));
    // Indexed headings and standalone subquestions have no blockquote shell.
    // Group only the prompt, respecting the exact published question offsets.
    for (let i = 0; i < tree.children.length; i++) {
      const first = tree.children[i];
      if (first.type !== "element" || !/^(?:h[2-6]|p)$/.test(first.tagName)) continue;
      const q = byStart.get(sourceStart(first) ?? -1);
      if (!q) continue;
      let end = i + 1;
      let proofStem = false;
      while (end < tree.children.length) {
        const next = tree.children[end];
        if (next.type === "element") {
          if (next.properties["data-campus-fold"]) break;
          const start = sourceStart(next);
          if (byStart.has(start ?? -1)) break;
          if (next.properties["data-question-stem"]) {
            proofStem = true;
            end += 1;
            continue;
          }
          if (proofStem) {
            if (/^h[1-6]$/.test(next.tagName) || next.tagName === "hr") break;
            end += 1;
            continue;
          }
          if ((start ?? Infinity) >= q.answer) break;
        }
        end += 1;
      }
      const children = tree.children.slice(i, end) as Element["children"];
      tree.children.splice(i, end - i, {
        type: "element", tagName: "div", children,
        properties: { className: ["math-item-card"], "data-card-kind": "question" },
      });
    }
    const mark = (node: Element) => {
      const start = sourceStart(node);
      const q = start == null ? undefined : byStart.get(start);
      if (q && node.tagName !== "ol" && !node.properties["data-campus-fold"]) {
        node.properties["data-question-key"] = q.key;
        if (node.tagName === "li" || node.tagName === "p") {
          const classes = node.properties.className ?? [];
          node.properties.className = [...(Array.isArray(classes) ? classes : [String(classes)]), "math-item-card"];
          node.properties["data-card-kind"] = "question";
        }
        if (q.title) node.properties["data-card-title"] = q.title;
        byStart.delete(q.start);
      }
      if (
        byStart.size &&
        (!node.position || node.tagName === "ol" || node.tagName === "ul")
      ) {
        for (const child of node.children)
          if (child.type === "element") mark(child);
      }
    };
    for (const node of tree.children) if (node.type === "element") mark(node);
  };
}
