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
function reviewAnswer(markdown: string) {
  let fence = "";
  let skipNote = false;
  let afterImage = false;
  return markdown.split("\n").filter(line => {
    const text = line.replace(/^\s*(?:>\s*)?/, "");
    const marker = text.match(/^(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && text.trim() === marker) fence = "";
      return !skipNote;
    }
    const quoted = /^\s*>/.test(line);
    if (!quoted) skipNote = false;
    if ((text.startsWith("**") && studyNoteLabel.test(text.slice(2))) || /^易错点[：:]/.test(text)) {
      skipNote = quoted;
      return false;
    }
    if (marker) fence = marker;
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
  const source = body.slice(q.answer, q.end).trim();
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
      while (end < tree.children.length) {
        const next = tree.children[end];
        if (next.type === "element" && (next.properties["data-campus-fold"] ||
            (sourceStart(next) ?? Infinity) >= q.answer ||
            byStart.has(sourceStart(next) ?? -1))) break;
        end++;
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
