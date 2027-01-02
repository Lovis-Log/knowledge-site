import type { Root, RootContent, PhrasingContent } from "mdast";
import { unified } from "unified";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { canonicalFlags, planMathFormat, stripMathFlag, type MathFormatPlan } from "./annotation-math";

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

// Work on a parser-only copy. Never move a UTF-16 offset or line ending.
export function maskUnbalancedDisplayMath(source: string) {
  if (!source.includes("$$")) return source;
  const lines = source.split("\n");
  const content = (line: string) => line.replace(/^[ \t]*(?:>[ \t]*)*(?:(?:[-+*]|\d+[.)])[ \t]+)?/, "").trimEnd();
  // Across a blank line prefer a complete following block over a damaged one.
  function opensNextBlock(index: number) {
    for (let i = index + 1; i < lines.length; i++) {
      const body = content(lines[i]);
      if (body === "$$") return i > index + 1;
      if (!body || /[$`~]/.test(body)) break;
    }
    return false;
  }
  let code = "";
  let pending: { index: number; original: string; hasBody: boolean } | undefined;
  let gap = false;
  for (let i = 0; i < lines.length; i++) {
    const original = lines[i];
    const line = content(original);
    const fence = /^(`{3,}|~{3,})/.exec(line)?.[0];
    if (code) {
      if (fence?.startsWith(code) && line === fence) code = "";
      continue;
    }
    if (fence) {
      code = fence;
      pending = undefined;
      continue;
    }
    if (!line) {
      if (pending?.hasBody) gap = true;
      continue;
    }
    if (line === "$$" && pending?.hasBody && !(gap && opensNextBlock(i))) {
      lines[pending.index] = pending.original;
      pending = undefined;
      continue;
    }
    // A fresh opener, compact formula or inline math starts an independent region.
    if (/^\$\$[^$]+\$$/.test(line)) {
      lines[i] = original.replace("$$", "  ");
      pending = undefined;
    } else if (line.startsWith("$$") && !line.slice(2).includes("$")) {
      pending = { index: i, original, hasBody: line !== "$$" };
      gap = false;
      lines[i] = original.replace("$$", "  ");
    } else if (gap || /(^|[^\\])\$/.test(line)) {
      pending = undefined;
    } else if (pending) {
      pending.hasBody = true;
    }
  }
  return lines.join("\n");
}

// A compact display can share a Markdown paragraph with the preceding list
// label or following prose. Split at block level so no pre ends up inside p.
function splitDisplays(paragraph: Extract<RootContent, { type: "paragraph" }>, source: string) {
  const blocks: RootContent[] = [];
  let prose: PhrasingContent[] = [];
  function flush() {
    const last = prose.at(-1);
    if (last?.type === "text") {
      last.value = last.value.replace(/\r?\n[ \t]*$/, "");
      if (!last.value) prose.pop();
    } else if (last?.type === "break") prose.pop();
    const start = prose[0]?.position?.start, end = prose.at(-1)?.position?.end;
    if (prose.length) blocks.push({ type: "paragraph", children: prose, position: start && end && { start, end } });
    prose = [];
  }
  for (const child of paragraph.children) {
    const a = child.position?.start.offset, b = child.position?.end.offset;
    if (child.type === "inlineMath" && a != null && b != null && child.value.trim() &&
        source.startsWith("$$", a) && source.slice(b - 2, b) === "$$" &&
        child.position?.start.line === child.position?.end.line &&
        /^[ \t]*(?:>[ \t]*)*(?:(?:[-+*]|\d+[.)])[ \t]+)?$/.test(source.slice(source.lastIndexOf("\n", a - 1) + 1, a)) &&
        /^[ \t]*\r?(?:\n|$)/.test(source.slice(b))) {
      flush();
      blocks.push({ type: "math", value: child.value, position: child.position });
    } else {
      if (blocks.length && !prose.length && child.type === "text") {
        child.value = child.value.replace(/^[ \t]*\r?\n/, "");
        if (!child.value) continue;
      }
      prose.push(child);
    }
  }
  if (!blocks.length) return [paragraph];
  flush();
  return blocks;
}

function isEscapedDollar(text: string, index: number): boolean {
  let slashes = 0;
  for (let i = index - 1; i >= 0 && text[i] === "\\"; i--) slashes++;
  return slashes % 2 === 1;
}

function pointAt(source: string, offset: number) {
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < offset && i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: offset - lastNewline, offset };
}

/**
 * Recover adjacent formulas whose `$` / `$$` boundaries collided (`$a$$b$`,
 * `$a$$$b$$`, `$$a$$$$b$$`, `$$a$$$b$`) without altering UTF-16 source offsets.
 * Skips multiline display environments, escaped `\$`, and non-adjacent prose.
 */
function splitAdjacentMathSlice(
  raw: string,
  baseOffset: number,
  source: string,
  requireMultiple: boolean,
): PhrasingContent[] | null {
  if (!raw.includes("$$") || raw.includes("\n")) return null;
  const parts: PhrasingContent[] = [];
  let mathCount = 0;
  let textStart = 0;
  let i = 0;

  const pushText = (from: number, to: number) => {
    if (to <= from) return;
    parts.push({
      type: "text",
      value: raw.slice(from, to),
      position: { start: pointAt(source, baseOffset + from), end: pointAt(source, baseOffset + to) },
    });
  };

  while (i < raw.length) {
    if (raw[i] !== "$" || isEscapedDollar(raw, i)) {
      i++;
      continue;
    }
    const delimLen = raw[i + 1] === "$" ? 2 : 1;
    const bodyStart = i + delimLen;
    if (bodyStart >= raw.length || raw[bodyStart] === "$") {
      i++;
      continue;
    }
    // Single-dollar inline math cannot open with whitespace (guards `$ 5` currency prose).
    if (delimLen === 1 && /\s/.test(raw[bodyStart])) {
      i++;
      continue;
    }
    // Scan for matching closing delimiter on the same line without crossing another `$`.
    let close = -1;
    for (let j = bodyStart; j < raw.length; j++) {
      if (raw[j] !== "$" || isEscapedDollar(raw, j)) continue;
      if (delimLen === 2) {
        if (raw[j + 1] === "$") {
          close = j;
          break;
        }
        // Single `$` inside `$$...` cannot close a `$$` block.
        break;
      }
      // Single-dollar closing cannot be preceded by whitespace.
      if (/\s/.test(raw[j - 1])) break;
      close = j;
      break;
    }
    if (close < 0) {
      i++;
      continue;
    }
    const body = raw.slice(bodyStart, close);
    if (!body.trim()) {
      i++;
      continue;
    }
    pushText(textStart, i);
    const end = close + delimLen;
    parts.push({
      type: "inlineMath",
      value: body,
      position: { start: pointAt(source, baseOffset + i), end: pointAt(source, baseOffset + end) },
      data: {
        hName: "code",
        hProperties: { className: ["language-math", "math-inline"] },
        hChildren: [{ type: "text", value: body }],
      },
    } as PhrasingContent);
    mathCount++;
    i = end;
    textStart = end;
  }

  if (mathCount < (requireMultiple ? 2 : 1)) return null;
  pushText(textStart, raw.length);
  return parts;
}

function recoverAdjacentMathInChildren(children: RootContent[], source: string) {
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const start = child.position?.start.offset;
    const end = child.position?.end.offset;
    if (start == null || end == null || end <= start) continue;

    if (child.type === "inlineMath" || child.type === "math") {
      const raw = source.slice(start, end);
      // Only split merged math nodes whose raw slice yields 2+ valid formulas covering [start, end].
      const inner = raw.replace(/^\$+/, "").replace(/\$+$/, "");
      if (!inner.includes("$$")) continue;
      const split = splitAdjacentMathSlice(raw, start, source, true);
      if (split && split.every((part) => part.type === "inlineMath")) {
        children.splice(i, 1, ...(split as RootContent[]));
        i += split.length - 1;
      }
      continue;
    }

    if (child.type === "text") {
      const raw = source.slice(start, end);
      if (raw !== child.value || !raw.includes("$$")) continue;
      const split = splitAdjacentMathSlice(raw, start, source, true);
      if (split) {
        children.splice(i, 1, ...(split as RootContent[]));
        i += split.length - 1;
      }
    }
  }
}

// Recognize only paired, attribute-free annotation markers. Never enable raw HTML.
// A bare <br> is the one inline HTML token pasted table cells need; treat it
// as Markdown's own break node instead of allowing arbitrary HTML through.
export function remarkAnnotationFormat() {
  function visit(node: Root | RootContent, source: string) {
    if (node.type === "inlineMath" || node.type === "math") {
      if (node.type === "math" && node.meta) {
        node.value = [node.meta, node.value].filter(Boolean).join("\n").trim();
        node.meta = null;
      }
      node.value = restoreArrayPipes(node.value);
      if (node.type === "math") {
        node.data = {
          hName: "pre",
          hChildren: [{
            type: "element", tagName: "code", properties: { className: ["language-math", "math-display"] },
            children: [{ type: "text", value: node.value }],
          }],
        };
      }
      return;
    }
    if (!("children" in node)) return;
    const children: RootContent[] = node.children;
    recoverAdjacentMathInChildren(children, source);
    const stack: { start: number; flags: string }[] = [];
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child.type === "paragraph") {
        recoverAdjacentMathInChildren(child.children as RootContent[], source);
        const blocks = splitDisplays(child, source);
        children.splice(i, 1, ...blocks);
        for (const block of blocks) visit(block, source);
        i += blocks.length - 1;
        continue;
      }
      if (child.type !== "html") { visit(child, source); continue; }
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
  return (tree: Root, file: import("vfile").VFile) => visit(tree, String(file));
}

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkCjkFriendly).use(remarkAnnotationFormat);
export function parseAnnotation(source: string) {
  return parser.runSync(parser.parse(maskUnbalancedDisplayMath(source)), source) as Root;
}

export function annotationFlags(node: RootContent) {
  if (node.type !== "emphasis" || node.data?.hName !== "span") return "";
  const classes = node.data.hProperties?.className;
  return formats.filter(name => Array.isArray(classes) && classes.includes("annotation-" + name))
    .map(name => name[0]).join("");
}

function wrapLm(body: string, flags: string) {
  const normalized = canonicalFlags(flags);
  return body && normalized ? `<lm-${normalized}>${body}</lm-${normalized}>` : body;
}

function canUseStrongMarker(body: string, marker: string) {
  if (!body || !body.trim()) return false;
  if (body !== body.trim()) return false;
  if (body.includes("\n") || body.includes(marker)) return false;
  // Leading or trailing punctuation can fail CommonMark flanking when adjacent
  // to CJK or Latin characters; fall back to <lm-b> in those cases.
  if (/^[\p{P}\p{S}]|[\p{P}\p{S}]$/u.test(body)) return false;
  return true;
}

function wrapInlinePiece(body: string, lmFlags: string, strongMarker: string, preserveRaw?: string) {
  if (!body) return { insert: "", inner: 0, length: 0 };
  const normalizedLm = canonicalFlags(lmFlags);
  if (!normalizedLm && !strongMarker) return { insert: body, inner: 0, length: body.length };
  if (preserveRaw !== undefined && !normalizedLm && strongMarker) {
    return { insert: preserveRaw, inner: strongMarker.length, length: body.length };
  }
  if (strongMarker && !normalizedLm) {
    const lead = /^\s*/.exec(body)![0];
    const trail = /\s*$/.exec(body)![0];
    const core = body.slice(lead.length, body.length - trail.length);
    if (!core) return { insert: body, inner: 0, length: body.length };
    if (canUseStrongMarker(core, strongMarker)) {
      const insert = lead + strongMarker + core + strongMarker + trail;
      return { insert, inner: lead.length + strongMarker.length, length: core.length };
    }
    const wrapped = wrapLm(core, "b");
    return { insert: lead + wrapped + trail, inner: lead.length + 6, length: core.length };
  }
  const combined = strongMarker ? canonicalFlags(normalizedLm + "b") : normalizedLm;
  const insert = wrapLm(body, combined);
  return { insert, inner: combined.length + 5, length: body.length };
}

function mathBounds(source: string, node: RootContent & { type: "inlineMath" | "math"; value: string }) {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start == null || end == null) return undefined;
  const raw = source.slice(start, end);
  if (node.type === "math") {
    const openMatch = /^\$\$+/.exec(raw);
    const closeMatch = /\$\$+$/.exec(raw);
    if (!openMatch || !closeMatch) return undefined;
    const openDelim = openMatch[0];
    const closeDelim = closeMatch[0];
    const innerStart = start + openDelim.length;
    const innerEnd = end - closeDelim.length;
    if (innerStart >= innerEnd) return undefined;
    return { start, end, openDelim, closeDelim, innerStart, innerEnd, tex: source.slice(innerStart, innerEnd) };
  }
  const openMatch = /^\$+/.exec(raw);
  const closeMatch = /\$+$/.exec(raw);
  if (!openMatch || !closeMatch) return undefined;
  const openDelim = openMatch[0];
  const closeDelim = closeMatch[0];
  const innerStart = start + openDelim.length;
  const innerEnd = end - closeDelim.length;
  if (innerStart >= innerEnd) return undefined;
  return { start, end, openDelim, closeDelim, innerStart, innerEnd, tex: source.slice(innerStart, innerEnd) };
}

function isEditableWrapper(node: RootContent, source: string) {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start == null || end == null || source.slice(start, end).includes("\n")) return false;
  return Boolean(annotationFlags(node) || node.type === "strong");
}

function strongMarkerOf(node: RootContent, source: string) {
  if (node.type !== "strong") return "";
  const start = node.position?.start.offset;
  if (start == null) return "";
  const pair = source.slice(start, start + 2);
  return pair === "**" || pair === "__" ? pair : "";
}

export type FormatRun = {
  start: number;
  end: number;
  left: number;
  right: number;
  flags: string;
  math?: boolean;
  /** @internal */
  _kind: "inline" | "math" | "wrapper";
  /** @internal */
  _selFrom: number;
  /** @internal */
  _selTo: number;
  /** @internal */
  _wrapper?: RootContent;
  /** @internal */
  _math?: {
    openDelim: string;
    closeDelim: string;
    innerStart: number;
    innerEnd: number;
    tex: string;
    display: boolean;
    plan: MathFormatPlan;
    lmFlags: string;
    strongMarker: string;
  };
};

// Format inline runs independently. Markdown block markers, link destinations,
// equation internals and fenced source must survive even a multi-line selection.
export function formatRuns(tree: Root, source: string, from: number, to: number): FormatRun[] {
  const runs: FormatRun[] = [];

  function visit(node: RootContent, lmFlags = "", strongMarker = "", outerWrapper?: RootContent) {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start == null || end == null || start >= to || end <= from) return;

    if (node.type === "inlineMath" || node.type === "math") {
      const bounds = mathBounds(source, node);
      if (!bounds) return;
      const inherited = canonicalFlags(lmFlags + (strongMarker ? "b" : ""));
      const selFrom = Math.max(0, from - bounds.innerStart);
      const selTo = Math.min(bounds.tex.length, to - bounds.innerStart);
      const plan = planMathFormat(bounds.tex, selFrom, selTo, inherited);
      if (!plan.hasContent) return;

      const wrapperStart = outerWrapper?.position?.start.offset ?? start;
      const wrapperEnd = outerWrapper?.position?.end.offset ?? end;
      runs.push({
        start: wrapperStart,
        end: wrapperEnd,
        left: Math.max(bounds.innerStart, from),
        right: Math.min(bounds.innerEnd, to),
        flags: plan.activeFlags,
        math: node.type === "math" || !plan.coversAll,
        _kind: outerWrapper ? "wrapper" : "math",
        _selFrom: from,
        _selTo: to,
        _wrapper: outerWrapper,
        _math: {
          openDelim: bounds.openDelim,
          closeDelim: bounds.closeDelim,
          innerStart: bounds.innerStart,
          innerEnd: bounds.innerEnd,
          tex: bounds.tex,
          display: node.type === "math",
          plan,
          lmFlags,
          strongMarker,
        },
      });
      return;
    }

    if ("children" in node) {
      const ownLm = annotationFlags(node);
      const ownStrong = strongMarkerOf(node, source);
      const nextLm = ownLm ? canonicalFlags(lmFlags + ownLm) : lmFlags;
      const nextStrong = ownStrong || strongMarker;
      const nextOuter = outerWrapper ?? (isEditableWrapper(node, source) ? node : undefined);
      for (const child of node.children) visit(child, nextLm, nextStrong, nextOuter);
      return;
    }

    if (node.type !== "text" && node.type !== "inlineCode") return;
    const lo = node.type === "text" ? Math.max(from, start) : start;
    const hi = node.type === "text" ? Math.min(to, end) : end;
    const combinedFlags = canonicalFlags(lmFlags + (strongMarker ? "b" : ""));
    for (const match of source.slice(lo, hi).matchAll(/[^\n]+/g)) {
      if (!match[0].trim()) continue;
      const left = lo + match.index;
      const right = left + match[0].length;
      runs.push({
        start: outerWrapper?.position?.start.offset ?? left,
        end: outerWrapper?.position?.end.offset ?? right,
        left,
        right,
        flags: combinedFlags,
        _kind: outerWrapper ? "wrapper" : "inline",
        _selFrom: from,
        _selTo: to,
        _wrapper: outerWrapper,
      });
    }
  }

  tree.children.forEach((child) => visit(child));
  return runs;
}

type RewriteResult = {
  insert: string;
  selStart: number;
  selEnd: number;
};

function toggleInlineFlags(lmFlags: string, strongMarker: string, format: AnnotationFormat, remove: boolean) {
  const key = format[0];
  if (key === "b") {
    if (remove) {
      return { lmFlags: canonicalFlags(lmFlags.replaceAll("b", "")), strongMarker: "" };
    }
    if (strongMarker) {
      return { lmFlags, strongMarker };
    }
    return { lmFlags: canonicalFlags(lmFlags + "b"), strongMarker: "" };
  }
  const nextLm = remove ? canonicalFlags(lmFlags.replaceAll(key, "")) : canonicalFlags(lmFlags + key);
  return { lmFlags: nextLm, strongMarker };
}

function rewriteNode(
  node: RootContent,
  source: string,
  from: number,
  to: number,
  lmFlags: string,
  strongMarker: string,
  format: AnnotationFormat,
  remove: boolean,
): RewriteResult {
  const start = node.position?.start.offset ?? 0;
  const end = node.position?.end.offset ?? 0;
  const key = format[0];

  if (node.type === "text") {
    const raw = source.slice(start, end);
    if (end <= from || start >= to) {
      const wrapped = wrapInlinePiece(raw, lmFlags, strongMarker);
      return { insert: wrapped.insert, selStart: -1, selEnd: -1 };
    }
    const lo = Math.max(start, from);
    const hi = Math.min(end, to);
    const before = source.slice(start, lo);
    const middle = source.slice(lo, hi);
    const after = source.slice(hi, end);
    const next = toggleInlineFlags(lmFlags, strongMarker, format, remove);
    const beforePart = wrapInlinePiece(before, lmFlags, strongMarker);
    const middlePart = middle.trim()
      ? wrapInlinePiece(middle, next.lmFlags, next.strongMarker)
      : wrapInlinePiece(middle, lmFlags, strongMarker);
    const afterPart = wrapInlinePiece(after, lmFlags, strongMarker);
    const insert = beforePart.insert + middlePart.insert + afterPart.insert;
    if (!middle.trim()) return { insert, selStart: -1, selEnd: -1 };
    return {
      insert,
      selStart: beforePart.insert.length + middlePart.inner,
      selEnd: beforePart.insert.length + middlePart.inner + middlePart.length,
    };
  }

  if (node.type === "inlineCode") {
    const raw = source.slice(start, end);
    if (end <= from || start >= to) {
      const wrapped = wrapInlinePiece(raw, lmFlags, strongMarker);
      return { insert: wrapped.insert, selStart: -1, selEnd: -1 };
    }
    const next = toggleInlineFlags(lmFlags, strongMarker, format, remove);
    const part = wrapInlinePiece(raw, next.lmFlags, next.strongMarker);
    return { insert: part.insert, selStart: part.inner, selEnd: part.inner + part.length };
  }

  if (node.type === "inlineMath") {
    const bounds = mathBounds(source, node);
    const raw = source.slice(start, end);
    if (!bounds || end <= from || start >= to) {
      const wrapped = wrapInlinePiece(raw, lmFlags, strongMarker);
      return { insert: wrapped.insert, selStart: -1, selEnd: -1 };
    }
    const inherited = canonicalFlags(lmFlags + (strongMarker ? "b" : ""));
    const plan = planMathFormat(bounds.tex, from - bounds.innerStart, to - bounds.innerStart, inherited);
    if (!plan.hasContent) {
      const wrapped = wrapInlinePiece(raw, lmFlags, strongMarker);
      return { insert: wrapped.insert, selStart: -1, selEnd: -1 };
    }
    if (plan.coversAll) {
      const next = toggleInlineFlags(lmFlags, strongMarker, format, remove);
      const cleanTex = stripMathFlag(bounds.tex, format);
      const mathRaw = bounds.openDelim + cleanTex + bounds.closeDelim;
      const part = wrapInlinePiece(mathRaw, next.lmFlags, next.strongMarker);
      return { insert: part.insert, selStart: part.inner, selEnd: part.inner + part.length };
    }
    // Partial math inside an inline wrapper.
    const applied = plan.apply(format, remove);
    const mathRaw = bounds.openDelim + applied.tex + bounds.closeDelim;
    const outerHadKey = remove && (lmFlags.includes(key) || (key === "b" && Boolean(strongMarker)));
    const nextLm = outerHadKey ? canonicalFlags(lmFlags.replaceAll(key, "")) : lmFlags;
    const nextStrong = outerHadKey && key === "b" ? "" : strongMarker;
    const part = wrapInlinePiece(mathRaw, nextLm, nextStrong);
    const mathOffset = part.inner + bounds.openDelim.length;
    return {
      insert: part.insert,
      selStart: mathOffset + applied.selStart,
      selEnd: mathOffset + applied.selEnd,
    };
  }

  if ("children" in node) {
    const ownLm = annotationFlags(node);
    const ownStrong = strongMarkerOf(node, source);
    // Keep an already-bold Markdown strong node verbatim when adding bold.
    if (
      ownStrong &&
      !lmFlags &&
      !remove &&
      format === "bold" &&
      from <= start &&
      to >= end
    ) {
      const raw = source.slice(start, end);
      return {
        insert: raw,
        selStart: ownStrong.length,
        selEnd: raw.length - ownStrong.length,
      };
    }

    if (ownLm || ownStrong) {
      const nextLm = ownLm ? canonicalFlags(lmFlags + ownLm) : lmFlags;
      const nextStrong = ownStrong || strongMarker;
      let out = "";
      let selStart = -1;
      let selEnd = -1;
      for (const child of node.children) {
        const res = rewriteNode(child, source, from, to, nextLm, nextStrong, format, remove);
        const base = out.length;
        out += res.insert;
        if (res.selStart >= 0 && res.selEnd >= res.selStart) {
          if (selStart < 0) selStart = base + res.selStart;
          selEnd = base + res.selEnd;
        }
      }
      return { insert: out, selStart, selEnd };
    }

    // Ordinary Markdown inline container (emphasis, delete, link): keep its syntax intact.
    const first = node.children[0]?.position?.start.offset;
    const last = node.children.at(-1)?.position?.end.offset;
    if (first == null || last == null) {
      const raw = source.slice(start, end);
      const part = wrapInlinePiece(raw, lmFlags, strongMarker);
      return { insert: part.insert, selStart: -1, selEnd: -1 };
    }
    const prefix = source.slice(start, first);
    const suffix = source.slice(last, end);
    let innerOut = "";
    let selStart = -1;
    let selEnd = -1;
    for (const child of node.children) {
      const res = rewriteNode(child, source, from, to, lmFlags, strongMarker, format, remove);
      const base = innerOut.length;
      innerOut += res.insert;
      if (res.selStart >= 0 && res.selEnd >= res.selStart) {
        if (selStart < 0) selStart = prefix.length + base + res.selStart;
        selEnd = prefix.length + base + res.selEnd;
      }
    }
    return { insert: prefix + innerOut + suffix, selStart, selEnd };
  }

  const raw = source.slice(start, end);
  const part = wrapInlinePiece(raw, lmFlags, strongMarker);
  return { insert: part.insert, selStart: -1, selEnd: -1 };
}

export function formatChanges(source: string, runs: FormatRun[], format: AnnotationFormat) {
  if (!runs.length) return [];
  const key = format[0];
  const remove = runs.every((run) => run.flags.includes(key));
  const changes: { from: number; to: number; insert: string; inner: number; length: number }[] = [];
  const handledWrappers = new Set<RootContent>();

  for (const run of runs) {
    if (run._kind === "wrapper" && run._wrapper) {
      if (handledWrappers.has(run._wrapper)) continue;
      handledWrappers.add(run._wrapper);
      const wStart = run._wrapper.position?.start.offset ?? run.start;
      const wEnd = run._wrapper.position?.end.offset ?? run.end;
      const rewritten = rewriteNode(run._wrapper, source, run._selFrom, run._selTo, "", "", format, remove);
      const inner = rewritten.selStart >= 0 ? rewritten.selStart : 0;
      const length = rewritten.selStart >= 0 && rewritten.selEnd >= rewritten.selStart
        ? rewritten.selEnd - rewritten.selStart
        : rewritten.insert.length;
      changes.push({ from: wStart, to: wEnd, insert: rewritten.insert, inner, length });
      continue;
    }

    if (run._kind === "math" && run._math) {
      const info = run._math;
      if (!info.display && info.plan.coversAll) {
        const next = toggleInlineFlags(info.lmFlags, info.strongMarker, format, remove);
        const cleanTex = stripMathFlag(info.tex, format);
        const mathRaw = info.openDelim + cleanTex + info.closeDelim;
        const part = wrapInlinePiece(mathRaw, next.lmFlags, next.strongMarker);
        changes.push({
          from: run.start,
          to: run.end,
          insert: part.insert,
          inner: part.inner,
          length: part.length,
        });
      } else {
        const applied = info.plan.apply(format, remove);
        changes.push({
          from: info.innerStart,
          to: info.innerEnd,
          insert: applied.tex,
          inner: applied.selStart,
          length: Math.max(0, applied.selEnd - applied.selStart),
        });
      }
      continue;
    }

    const body = source.slice(run.left, run.right);
    const next = remove
      ? canonicalFlags(run.flags.replaceAll(key, ""))
      : canonicalFlags(run.flags + key);
    const insert = wrapLm(body, next);
    changes.push({
      from: run.left,
      to: run.right,
      insert,
      inner: next ? next.length + 5 : 0,
      length: body.length,
    });
  }

  return changes;
}
