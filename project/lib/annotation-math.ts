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

// At a text/math boundary the selection includes one delimiter and may
// include one side of a style added by a previous toolbar operation.
export function mathEdgeRuns(doc: string, start: number, end: number, from: number, to: number) {
  const forward = from <= start;
  let left = Math.max(start, from), right = Math.min(end, to);
  if (left >= right) return [];
  // An unbraced script consumes just one token. In x_2+y, keep +y
  // outside the subscript, including when undoing nested formatting.
  if (!forward) {
    const token = /^(?:\\[a-zA-Z]+|\\.|.)/u.exec(doc.slice(left, right))?.[0];
    if (token) {
      const script = mathStyleRun(doc, left, left + token.length);
      if (/[_^]/.test(doc[script.start - 1]) && script.end < right)
        return [script, unwrapMathRun(doc, script.end, right)];
    }
  }
  let before = left, after = right;
  const pairs = Object.values(styles);
  for (const [open, close] of forward ? pairs.reverse() : pairs) {
    if (forward && doc.startsWith(open, left) && doc.startsWith(close, after)) {
      left += open.length;
      after += close.length;
    } else if (!forward && doc.slice(0, before).endsWith(open) && doc.slice(0, right).endsWith(close)) {
      before -= open.length;
      right -= close.length;
    }
  }
  // A cut inside a fraction or paired delimiter cannot be wrapped as
  // independent TeX. Keep the construct intact instead of saving broken math.
  const span = balancedMathSpan(doc, left, right);
  if (!span || span.from < start || span.to > end ||
      /\\(?:left|right|begin|end)\b/.test(doc.slice(left, right)))
    return [unwrapMathRun(doc, start, end)];
  return [mathStyleRun(doc, span.from, span.to)];
}

function unwrapMathRun(doc: string, left: number, right: number) {
  for (const [open, close] of Object.values(styles).reverse()) {
    if (doc.startsWith(open, left) && doc.slice(0, right).endsWith(close)) {
      left += open.length;
      right -= close.length;
    }
  }
  return mathStyleRun(doc, left, right);
}
