import type { AnnotationFormat } from "./annotation-format";

export type MathSpan = { from: number; to: number };

const styles = {
  large: ["{\\large ", "}"],
  bold: ["{\\boldsymbol{", "}}"],
  red: ["{\\textcolor{#dc414c}{", "}}"],
} as const;

// Include paired braces when dragging from the base to the last subscript,
// but never take an unmatched brace from a neighbouring fraction or group.
export function balancedMathSpan(tex: string, from: number, to: number): MathSpan | undefined {
  let depth = 0;
  for (let i = from; i < to; i++) {
    if (tex[i] === "\\") { i++; continue; }
    if (tex[i] === "{") depth++;
    if (tex[i] === "}" && --depth < 0) {
      if (tex[from - 1] !== "{") return;
      from--;
      depth++;
    }
  }
  while (depth && tex[to] === "}") { depth--; to++; }
  if (!depth && from < to) return { from, to };
}

export function mathStyleRun(doc: string, left: number, right: number) {
  let start = left, end = right, flags = "";
  for (;;) {
    const name = (Object.keys(styles) as AnnotationFormat[]).find(key => {
      const [open, close] = styles[key];
      return doc.slice(0, start).endsWith(open) && doc.startsWith(close, end);
    });
    if (!name) break;
    flags += name[0];
    start -= styles[name][0].length;
    end += styles[name][1].length;
  }
  return { start, end, left, right, flags, math: true };
}

export function wrapMath(body: string, flags: string) {
  let inner = 0, insert = body;
  for (const key of Object.keys(styles) as AnnotationFormat[]) {
    if (!flags.includes(key[0])) continue;
    const [open, close] = styles[key];
    insert = open + insert + close;
    inner += open.length;
  }
  return { insert, inner };
}
