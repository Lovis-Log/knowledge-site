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

export function questionText(body: string, q: Question) {
  const shared = q.common ? body.slice(...q.common).trim() : "";
  const prompt = [shared, body.slice(q.start, q.answer).trim()]
    .filter(Boolean)
    .join("\n\n");
  // In some printed multiple-choice papers the supplied answer is filled into the stem.
  const solution = body
    .slice(q.answer, q.end)
    .trim()
    .replace(/^(定位[：:][^\n]*)\n\s*/, "$1\n\n")
    .replace(/\n\s+(?=(?:依据|答案)[：:])/g, "\n\n");
  const filled =
    prompt.includes("**原题**") && solution.match(/答案[：:]\s*([A-D])\b/i);
  return {
    prompt: filled ? prompt.replace("（" + filled[1] + "）", "（　）") : prompt,
    answer: solution,
  };
}

export function sourceStart(node: Element): number | undefined {
  if (node.position) return node.position.start.offset;
  const first = node.children.find((child) => child.type === "element");
  return first?.type === "element" ? sourceStart(first) : undefined;
}

export function rehypeQuestions(questions: readonly Question[]) {
  return (tree: Root) => {
    const byStart = new Map(questions.map((q) => [q.start, q]));
    const mark = (node: Element) => {
      const start = sourceStart(node);
      const q = start == null ? undefined : byStart.get(start);
      if (q && node.tagName !== "ol" && !node.properties["data-campus-fold"]) {
        node.properties["data-question-key"] = q.key;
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
