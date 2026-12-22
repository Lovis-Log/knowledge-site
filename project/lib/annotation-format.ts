import type { Root, RootContent, PhrasingContent } from "mdast";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { mathEdgeRuns, mathStyleRun, wrapMath } from "./annotation-math";

export const formats = ["large", "bold", "red"] as const;
export type AnnotationFormat = typeof formats[number];

export function formatClasses(flags: string) {
  return formats.filter((name) => flags.includes(name[0])).map((name) => "annotation-" + name);
}

// GFM table cells escape array column-spec pipes as `\|`; restore them inside
// math before KaTeX parses the column specification.
const arrayMathSpec = /(\\begin\{(?:array|tabular)\}(?:\[[^\]]*\])?\s*\{)([^}]*)(\})/g;
function restoreArrayPipes(value: string) {
  return value.includes("\\|")
    ? value.replace(arrayMathSpec, (_match, open: string, spec: string, close: string) =>
      open + spec.replace(/\\\|/g, "|") + close)
    : value;
}

// Recognize only paired, attribute-free annotation markers. Never enable raw HTML.
// A bare <br> is the one inline HTML token pasted table cells need; treat it
// as Markdown's own break node instead of allowing arbitrary HTML through.
export function remarkAnnotationFormat() {
  function visit(node: Root | RootContent) {
    if (node.type === "inlineMath" || node.type === "math") {
      node.value = restoreArrayPipes(node.value);
      return;
    }
    if (!("children" in node)) return;
    const children: RootContent[] = node.children;
    const stack: { start: number; flags: string }[] = [];
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.type !== "html") { visit(child); continue; }
      if (/^<br\s*\/?>$/i.test(child.value)) {
        children[i] = { type: "break", position: child.position } as RootContent;
        continue;
      }
      const match = /^<(\/?)lm-([lbr]{1,3})>$/.exec(child.value);
      if (!match) continue;
      const flags = match[2];
      if (!match[1]) { stack.push({ start: i, flags }); continue; }
      const open = stack.at(-1);
      if (!open || open.flags !== flags) continue;
      stack.pop();
      const first = children[open.start];
      const content = children.slice(open.start + 1, i) as PhrasingContent[];
      children.splice(open.start, i - open.start + 1, {
        type: "emphasis", children: content,
        position: first.position && child.position && { start: first.position.start, end: child.position.end },
        data: { hName: "span", hProperties: { className: formatClasses(flags) } },
      });
      i = open.start;
    }
  }
  return (tree: Root) => visit(tree);
}

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkAnnotationFormat);
export function parseAnnotation(source: string) {
  return parser.runSync(parser.parse(source)) as Root;
}

export function annotationFlags(node: RootContent) {
  if (node.type !== "emphasis" || node.data?.hName !== "span") return "";
  const classes = node.data.hProperties?.className;
  return formats.filter(name => Array.isArray(classes) && classes.includes("annotation-" + name))
    .map(name => name[0]).join("");
}

function wrap(body: string, flags: string) {
  return body && flags ? `<lm-${flags}>${body}</lm-${flags}>` : body;
}

// Format inline runs independently. Markdown block markers, link destinations,
// equation internals and fenced source must survive even a multi-line selection.
export function formatRuns(tree: Root, source: string, from: number, to: number) {
  const runs: { start: number; end: number; left: number; right: number; flags: string; math?: boolean }[] = [];
  function visit(node: RootContent, wrapper?: RootContent) {
    const start = node.position?.start.offset, end = node.position?.end.offset;
    if (start == null || end == null || start >= to || end <= from) return;
    if ("children" in node) {
      const single = annotationFlags(node) && node.children.length === 1 && !source.slice(start, end).includes("\n");
      for (const child of node.children) visit(child, single ? node : undefined);
      return;
    }
    if (node.type === "inlineMath" || node.type === "math") {
      if (from > start && to < end) {
        runs.push(mathStyleRun(source, from, to));
        return;
      }
      if (from > start || to < end) {
        const offset = source.slice(start, end).indexOf(node.value, 1);
        if (offset > 0) runs.push(...mathEdgeRuns(source, start + offset, start + offset + node.value.length, from, to));
        return;
      }
    }
    if (node.type !== "text" && node.type !== "inlineMath" && node.type !== "inlineCode") return;
    const lo = node.type === "text" ? Math.max(from, start) : start;
    const hi = node.type === "text" ? Math.min(to, end) : end;
    for (const match of source.slice(lo, hi).matchAll(/[^\n]+/g)) {
      if (!match[0].trim()) continue;
      const left = lo + match.index, right = left + match[0].length;
      runs.push({ start: wrapper?.position?.start.offset ?? left, end: wrapper?.position?.end.offset ?? right,
        left, right, flags: wrapper ? annotationFlags(wrapper) : "" });
    }
  }
  tree.children.forEach(child => visit(child));
  return runs;
}

export function formatChanges(source: string, runs: ReturnType<typeof formatRuns>, format: AnnotationFormat) {
  const key = format[0];
  const remove = runs.every(run => run.flags.includes(key));
  return runs.map(({ start, end, left, right, flags, math }) => {
    const next = remove ? flags.replace(key, "") : flags.includes(key) ? flags : flags + key;
    if (math) return { from: start, to: end, ...wrapMath(source.slice(left, right), next), length: right - left };
    const before = flags ? wrap(source.slice(start + flags.length + 5, left), flags) : "";
    const after = flags ? wrap(source.slice(right, end - flags.length - 6), flags) : "";
    const insert = before + wrap(source.slice(left, right), next) + after;
    return { from: start, to: end, insert, inner: before.length + (next ? next.length + 5 : 0), length: right - left };
  });
}
