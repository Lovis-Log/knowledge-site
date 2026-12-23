import type { AnnotationFormat } from "./annotation-format";

export type MathSpan = { from: number; to: number };

const styles = {
  large: ["{\\large ", "}"],
  bold: ["{\\boldsymbol{", "}}"],
  red: ["{\\textcolor{#dc414c}{", "}}"],
} as const;

const styleOrder: readonly AnnotationFormat[] = ["large", "bold", "red"];

export function canonicalFlags(flags: string) {
  return styleOrder.filter((name) => flags.includes(name[0])).map((name) => name[0]).join("");
}

function addFlag(flags: string, key: string) {
  return flags.includes(key) ? canonicalFlags(flags) : canonicalFlags(flags + key);
}

function removeFlag(flags: string, key: string) {
  return canonicalFlags(flags.replaceAll(key, ""));
}

export type StyleFrame = {
  flag: "l" | "b" | "r";
  openStart: number;
  bodyStart: number;
  bodyEnd: number;
  closeEnd: number;
  braces: number[];
};

const largeOpenRe = /\{\\large\s+/y;

function matchStyleFrame(tex: string, pos: number, limit = tex.length): StyleFrame | undefined {
  if (pos >= limit || tex[pos] !== "{") return undefined;
  let flag: "l" | "b" | "r" | undefined;
  let bodyStart = 0;
  let closeLen = 0;
  let openBraces: number[] = [];

  if (tex.startsWith("{\\textcolor{#dc414c}{", pos)) {
    flag = "r";
    bodyStart = pos + 21;
    closeLen = 2;
    openBraces = [pos, pos + 11, pos + 19, pos + 20];
  } else if (tex.startsWith("{\\boldsymbol{", pos)) {
    flag = "b";
    bodyStart = pos + 13;
    closeLen = 2;
    openBraces = [pos, pos + 12];
  } else {
    largeOpenRe.lastIndex = pos;
    const match = largeOpenRe.exec(tex);
    if (match) {
      flag = "l";
      bodyStart = pos + match[0].length;
      closeLen = 1;
      openBraces = [pos];
    }
  }
  if (!flag || bodyStart > limit) return undefined;

  let depth = 0;
  for (let i = bodyStart; i < limit; i++) {
    if (tex[i] === "\\") {
      i++;
      continue;
    }
    if (tex[i] === "{") {
      depth++;
    } else if (tex[i] === "}") {
      if (depth > 0) {
        depth--;
      } else {
        if (closeLen === 1) {
          return {
            flag,
            openStart: pos,
            bodyStart,
            bodyEnd: i,
            closeEnd: i + 1,
            braces: [...openBraces, i],
          };
        }
        if (i + 1 < limit && tex[i + 1] === "}") {
          return {
            flag,
            openStart: pos,
            bodyStart,
            bodyEnd: i,
            closeEnd: i + 2,
            braces: [...openBraces, i, i + 1],
          };
        }
        return undefined;
      }
    }
  }
  return undefined;
}

export function findStyleFrames(tex: string, lo = 0, hi = tex.length): StyleFrame[] {
  const frames: StyleFrame[] = [];
  for (let i = lo; i < hi; i++) {
    if (tex[i] === "\\") {
      i++;
      continue;
    }
    if (tex[i] === "{") {
      const frame = matchStyleFrame(tex, i, hi);
      if (frame) {
        frames.push(frame);
        i = frame.bodyStart - 1;
      }
    }
  }
  return frames;
}

// Include paired braces when dragging from the base to the last subscript,
// and expand cleanly across our own style wrappers without grabbing an
// unmatched brace from a neighbouring fraction or structural group.
export function balancedMathSpan(tex: string, from: number, to: number): MathSpan | undefined {
  if (from >= to) return undefined;
  const frames = findStyleFrames(tex);
  const styleBraces = new Set<number>();
  for (const frame of frames) {
    for (const pos of frame.braces) styleBraces.add(pos);
  }

  // If a drag starts at the inner edge of a style wrapper and continues past
  // it (or symmetrically ends at the inner edge after starting before it),
  // include the full style wrapper so the span stays syntactically balanced.
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const frame of frames) {
      if (
        from >= frame.bodyStart &&
        from <= frame.bodyEnd &&
        !tex.slice(frame.bodyStart, from).trim() &&
        to > frame.bodyEnd
      ) {
        if (from > frame.openStart) {
          from = frame.openStart;
          expanded = true;
        }
        if (to < frame.closeEnd) {
          to = frame.closeEnd;
          expanded = true;
        }
      }
      if (
        to >= frame.bodyStart &&
        to <= frame.bodyEnd &&
        !tex.slice(to, frame.bodyEnd).trim() &&
        from < frame.openStart
      ) {
        if (to < frame.closeEnd) {
          to = frame.closeEnd;
          expanded = true;
        }
        if (from > frame.openStart) {
          from = frame.openStart;
          expanded = true;
        }
      }
    }
  }

  let depth = 0;
  for (let i = from; i < to; i++) {
    if (tex[i] === "\\") {
      i++;
      continue;
    }
    if (styleBraces.has(i)) continue;
    if (tex[i] === "{") depth++;
    if (tex[i] === "}" && --depth < 0) {
      if (tex[from - 1] !== "{" || styleBraces.has(from - 1)) return undefined;
      from--;
      depth++;
    }
  }
  while (depth > 0 && tex[to] === "}" && !styleBraces.has(to)) {
    depth--;
    to++;
  }
  if (!depth && from < to) return { from, to };
  return undefined;
}

// Re-balance any split style wrapper when typing or deleting across a styled
// sub-range inside a rendered formula.
export function balanceStyleReplacement(
  tex: string,
  from: number,
  to: number,
  insert: string,
): { from: number; to: number; insert: string; cursor: number } {
  const frames = findStyleFrames(tex);
  let prefix = "";
  let suffix = "";
  const enclosingStart = frames
    .filter((frame) => frame.bodyStart <= from && frame.bodyEnd >= from && to > frame.bodyEnd)
    .sort((a, b) => b.bodyStart - a.bodyStart);
  for (const frame of enclosingStart) {
    prefix += frame.flag === "l" ? "}" : "}}";
  }
  const enclosingEnd = frames
    .filter((frame) => frame.openStart >= from && frame.bodyStart <= to && frame.bodyEnd >= to)
    .sort((a, b) => a.openStart - b.openStart);
  for (const frame of enclosingEnd) {
    suffix += styles[styleOrder.find((name) => name[0] === frame.flag)!][0];
  }
  const combined = prefix + insert + suffix;
  return { from, to, insert: combined, cursor: from + prefix.length + insert.length };
}

export function mathStyleRun(doc: string, left: number, right: number) {
  let start = left;
  let end = right;
  let flags = "";
  for (;;) {
    const name = styleOrder.find((key) => {
      if (key === "large") {
        const match = /\{\\large\s+$/.exec(doc.slice(0, start));
        return Boolean(match && doc.startsWith("}", end));
      }
      const [open, close] = styles[key];
      return doc.slice(0, start).endsWith(open) && doc.startsWith(close, end);
    });
    if (!name) break;
    flags += name[0];
    if (name === "large") {
      const match = /\{\\large\s+$/.exec(doc.slice(0, start))!;
      start -= match[0].length;
      end += 1;
    } else {
      start -= styles[name][0].length;
      end += styles[name][1].length;
    }
  }
  return { start, end, left, right, flags: canonicalFlags(flags), math: true as const };
}

export function wrapMath(body: string, flags: string) {
  const normalized = canonicalFlags(flags);
  if (!body || !normalized) return { insert: body, inner: 0 };
  let inner = 0;
  let insert = body;
  for (const key of styleOrder) {
    if (!normalized.includes(key[0])) continue;
    const [open, close] = styles[key];
    insert = open + insert + close;
    inner += open.length;
  }
  return { insert, inner };
}

function wrapMathPreservingSpaces(body: string, flags: string) {
  const normalized = canonicalFlags(flags);
  if (!normalized || !body.trim()) return { insert: body, inner: 0, coreLength: body.length };
  const lead = /^\s*/.exec(body)![0];
  const trail = /\s*$/.exec(body)![0];
  const core = body.slice(lead.length, body.length - trail.length);
  const wrapped = wrapMath(core, normalized);
  return {
    insert: lead + wrapped.insert + trail,
    inner: lead.length + wrapped.inner,
    coreLength: core.length,
  };
}

function findMatchingBrace(tex: string, openPos: number, limit: number): number {
  let depth = 0;
  for (let i = openPos; i < limit; i++) {
    if (tex[i] === "\\") {
      i++;
      continue;
    }
    if (tex[i] === "{") depth++;
    else if (tex[i] === "}" && --depth === 0) return i;
  }
  return -1;
}

function readSingleTokenEnd(tex: string, pos: number, limit: number): number {
  if (pos >= limit) return pos;
  if (tex[pos] === "{") {
    const close = findMatchingBrace(tex, pos, limit);
    return close >= 0 ? close + 1 : pos + 1;
  }
  if (tex[pos] === "\\") {
    const cmd = /^\\(?:[a-zA-Z]+|.)/u.exec(tex.slice(pos, limit));
    return pos + (cmd ? cmd[0].length : 1);
  }
  const first = Array.from(tex.slice(pos, limit))[0];
  return pos + (first ? first.length : 1);
}

function isSingleScriptToken(body: string) {
  const trimmed = body.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("{") && findMatchingBrace(trimmed, 0, trimmed.length) === trimmed.length - 1) return true;
  if (/^\\[a-zA-Z]+$/u.test(trimmed)) return true;
  return Array.from(trimmed).length === 1 && !/[{}\\_^]/.test(trimmed);
}

function formatScriptArg(op: string, content: string) {
  const trimmed = content.trim();
  if (!trimmed) return "";
  return isSingleScriptToken(trimmed) ? op + trimmed : `${op}{${trimmed}}`;
}

// Strip one style flag everywhere inside a TeX slice while keeping script braces valid.
function stripStyleFlag(tex: string, key: "l" | "b" | "r", lo = 0, hi = tex.length): string {
  let out = "";
  for (let i = lo; i < hi; ) {
    if (tex[i] === "\\") {
      const end = readSingleTokenEnd(tex, i, hi);
      out += tex.slice(i, end);
      i = end;
      continue;
    }
    if ((tex[i] === "_" || tex[i] === "^") && i + 1 < hi) {
      const op = tex[i];
      let j = i + 1;
      while (j < hi && /\s/.test(tex[j])) j++;
      const frame = j < hi && tex[j] === "{" ? matchStyleFrame(tex, j, hi) : undefined;
      if (frame && frame.flag === key) {
        const inner = stripStyleFlag(tex, key, frame.bodyStart, frame.bodyEnd);
        out += formatScriptArg(op, inner);
        i = frame.closeEnd;
        continue;
      }
      out += op;
      i++;
      continue;
    }
    if (tex[i] === "{") {
      const frame = matchStyleFrame(tex, i, hi);
      if (frame) {
        const inner = stripStyleFlag(tex, key, frame.bodyStart, frame.bodyEnd);
        if (frame.flag === key) {
          out += inner;
        } else {
          out += wrapMath(inner, frame.flag).insert;
        }
        i = frame.closeEnd;
        continue;
      }
    }
    out += tex[i];
    i++;
  }
  return out;
}

const twoArgCommands = new Set([
  "\\frac", "\\dfrac", "\\tfrac", "\\cfrac", "\\binom", "\\dbinom", "\\tbinom",
  "\\overset", "\\underset", "\\stackrel",
]);
const oneArgSplittableCommands = new Set(["\\sqrt", "\\boxed", "\\phantom", "\\hphantom", "\\vphantom"]);
const oneArgAtomicFullCommands = new Set([
  "\\bar", "\\overline", "\\underline", "\\hat", "\\widehat", "\\tilde", "\\widetilde",
  "\\vec", "\\dot", "\\ddot", "\\check", "\\acute", "\\grave", "\\breve",
  "\\mathbb", "\\mathbf", "\\mathrm", "\\mathit", "\\mathsf", "\\mathtt", "\\mathcal", "\\mathfrak", "\\mathscr",
  "\\text", "\\textbf", "\\textit", "\\textrm", "\\operatorname",
]);

type ArgSlice = {
  start: number;
  end: number;
  innerStart: number;
  innerEnd: number;
  braced: boolean;
};

type MathUnit =
  | { kind: "atom"; start: number; end: number; text: string; flags: string; whitespace: boolean }
  | { kind: "script"; start: number; end: number; op: "_" | "^"; argStart: number; argEnd: number; argBraced: boolean; argInnerStart: number; argInnerEnd: number; flags: string }
  | { kind: "cmd"; start: number; end: number; args: ArgSlice[]; atomicWhenFull: boolean; flags: string }
  | { kind: "group"; start: number; end: number; innerStart: number; innerEnd: number; flags: string }
  | { kind: "delim"; start: number; end: number; innerStart: number; innerEnd: number; flags: string }
  | { kind: "env"; start: number; end: number; innerStart: number; innerEnd: number; flags: string };

function readCommandArg(tex: string, pos: number, limit: number): ArgSlice | undefined {
  let j = pos;
  while (j < limit && /\s/.test(tex[j])) j++;
  if (j >= limit) return undefined;
  if (tex[j] === "{") {
    const close = findMatchingBrace(tex, j, limit);
    if (close < 0) return undefined;
    return { start: j, end: close + 1, innerStart: j + 1, innerEnd: close, braced: true };
  }
  const end = readSingleTokenEnd(tex, j, limit);
  return { start: j, end, innerStart: j, innerEnd: end, braced: false };
}

function findMatchingRight(tex: string, pos: number, limit: number): { innerEnd: number; end: number } | undefined {
  let depth = 1;
  for (let i = pos; i < limit; ) {
    if (tex[i] === "\\") {
      if (tex.startsWith("\\left", i) && !/[a-zA-Z]/.test(tex[i + 5] ?? "")) {
        depth++;
        i += 5;
        while (i < limit && /\s/.test(tex[i])) i++;
        i = readSingleTokenEnd(tex, i, limit);
        continue;
      }
      if (tex.startsWith("\\right", i) && !/[a-zA-Z]/.test(tex[i + 6] ?? "")) {
        const innerEnd = i;
        i += 6;
        while (i < limit && /\s/.test(tex[i])) i++;
        const end = readSingleTokenEnd(tex, i, limit);
        if (--depth === 0) return { innerEnd, end };
        i = end;
        continue;
      }
      i = readSingleTokenEnd(tex, i, limit);
      continue;
    }
    i++;
  }
  return undefined;
}

function findMatchingEndEnv(tex: string, pos: number, limit: number): { innerEnd: number; end: number } | undefined {
  let depth = 1;
  for (let i = pos; i < limit; ) {
    if (tex[i] === "\\") {
      const begin = /^\\begin\s*\{[^{}]*\}/.exec(tex.slice(i, limit));
      if (begin) {
        depth++;
        i += begin[0].length;
        continue;
      }
      const end = /^\\end\s*\{[^{}]*\}/.exec(tex.slice(i, limit));
      if (end) {
        if (--depth === 0) return { innerEnd: i, end: i + end[0].length };
        i += end[0].length;
        continue;
      }
      i = readSingleTokenEnd(tex, i, limit);
      continue;
    }
    i++;
  }
  return undefined;
}

function tokenizeLevel(tex: string, lo: number, hi: number, inheritedFlags: string): MathUnit[] {
  const units: MathUnit[] = [];
  for (let i = lo; i < hi; ) {
    if (/\s/.test(tex[i])) {
      let end = i + 1;
      while (end < hi && /\s/.test(tex[end])) end++;
      units.push({ kind: "atom", start: i, end, text: tex.slice(i, end), flags: inheritedFlags, whitespace: true });
      i = end;
      continue;
    }
    if (tex[i] === "{") {
      const frame = matchStyleFrame(tex, i, hi);
      if (frame) {
        units.push(...tokenizeLevel(tex, frame.bodyStart, frame.bodyEnd, addFlag(inheritedFlags, frame.flag)));
        i = frame.closeEnd;
        continue;
      }
      const close = findMatchingBrace(tex, i, hi);
      if (close >= 0) {
        units.push({
          kind: "group",
          start: i,
          end: close + 1,
          innerStart: i + 1,
          innerEnd: close,
          flags: inheritedFlags,
        });
        i = close + 1;
        continue;
      }
    }
    if ((tex[i] === "_" || tex[i] === "^") && i + 1 < hi) {
      const op = tex[i] as "_" | "^";
      let j = i + 1;
      while (j < hi && /\s/.test(tex[j])) j++;
      if (j < hi) {
        const arg = readCommandArg(tex, j, hi);
        if (arg) {
          units.push({
            kind: "script",
            start: i,
            end: arg.end,
            op,
            argStart: arg.start,
            argEnd: arg.end,
            argBraced: arg.braced,
            argInnerStart: arg.innerStart,
            argInnerEnd: arg.innerEnd,
            flags: inheritedFlags,
          });
          i = arg.end;
          continue;
        }
      }
    }
    if (tex[i] === "\\") {
      if (tex.startsWith("\\left", i) && !/[a-zA-Z]/.test(tex[i + 5] ?? "")) {
        let j = i + 5;
        while (j < hi && /\s/.test(tex[j])) j++;
        const innerStart = readSingleTokenEnd(tex, j, hi);
        const match = findMatchingRight(tex, innerStart, hi);
        if (match) {
          units.push({
            kind: "delim",
            start: i,
            end: match.end,
            innerStart,
            innerEnd: match.innerEnd,
            flags: inheritedFlags,
          });
          i = match.end;
          continue;
        }
      }
      const begin = /^\\begin\s*\{[^{}]*\}/.exec(tex.slice(i, hi));
      if (begin) {
        const innerStart = i + begin[0].length;
        const match = findMatchingEndEnv(tex, innerStart, hi);
        if (match) {
          units.push({
            kind: "env",
            start: i,
            end: match.end,
            innerStart,
            innerEnd: match.innerEnd,
            flags: inheritedFlags,
          });
          i = match.end;
          continue;
        }
      }
      const cmdEnd = readSingleTokenEnd(tex, i, hi);
      const head = tex.slice(i, cmdEnd);
      if (twoArgCommands.has(head)) {
        const first = readCommandArg(tex, cmdEnd, hi);
        const second = first && readCommandArg(tex, first.end, hi);
        if (first && second) {
          units.push({
            kind: "cmd",
            start: i,
            end: second.end,
            args: [first, second],
            atomicWhenFull: false,
            flags: inheritedFlags,
          });
          i = second.end;
          continue;
        }
      }
      if (oneArgSplittableCommands.has(head)) {
        let cursor = cmdEnd;
        if (head === "\\sqrt") {
          while (cursor < hi && /\s/.test(tex[cursor])) cursor++;
          if (tex[cursor] === "[") {
            const closeBracket = tex.indexOf("]", cursor + 1);
            if (closeBracket > cursor && closeBracket < hi) cursor = closeBracket + 1;
          }
        }
        const arg = readCommandArg(tex, cursor, hi);
        if (arg) {
          units.push({
            kind: "cmd",
            start: i,
            end: arg.end,
            args: [arg],
            atomicWhenFull: false,
            flags: inheritedFlags,
          });
          i = arg.end;
          continue;
        }
      }
      if (oneArgAtomicFullCommands.has(head)) {
        const arg = readCommandArg(tex, cmdEnd, hi);
        if (arg) {
          units.push({
            kind: "cmd",
            start: i,
            end: arg.end,
            args: [arg],
            atomicWhenFull: true,
            flags: inheritedFlags,
          });
          i = arg.end;
          continue;
        }
      }
      units.push({ kind: "atom", start: i, end: cmdEnd, text: head, flags: inheritedFlags, whitespace: false });
      i = cmdEnd;
      continue;
    }
    const end = readSingleTokenEnd(tex, i, hi);
    units.push({ kind: "atom", start: i, end, text: tex.slice(i, end), flags: inheritedFlags, whitespace: false });
    i = end;
  }
  return units;
}

function collectLeafFlags(tex: string, lo: number, hi: number, inheritedFlags: string): string[] {
  const result: string[] = [];
  for (const unit of tokenizeLevel(tex, lo, hi, inheritedFlags)) {
    switch (unit.kind) {
      case "atom":
        if (!unit.whitespace) result.push(unit.flags);
        break;
      case "group":
      case "delim":
      case "env":
        result.push(...collectLeafFlags(tex, unit.innerStart, unit.innerEnd, unit.flags));
        break;
      case "script":
        result.push(...collectLeafFlags(tex, unit.argStart, unit.argEnd, unit.flags));
        break;
      case "cmd":
        for (const arg of unit.args) result.push(...collectLeafFlags(tex, arg.innerStart, arg.innerEnd, unit.flags));
        break;
    }
  }
  return result;
}

function intersectFlags(flagSets: readonly string[]): string {
  if (!flagSets.length) return "";
  return styleOrder
    .filter((name) => flagSets.every((flags) => flags.includes(name[0])))
    .map((name) => name[0])
    .join("");
}

function coversNonWhitespace(tex: string, lo: number, hi: number, selFrom: number, selTo: number) {
  const slice = tex.slice(lo, hi);
  const lead = /^\s*/.exec(slice)![0].length;
  const trail = /\s*$/.exec(slice)![0].length;
  const first = lo + lead;
  const last = hi - trail;
  return first < last && selFrom <= first && selTo >= last;
}

function findEnvCell(tex: string, innerStart: number, innerEnd: number, selFrom: number, selTo: number): MathSpan | undefined {
  let cellStart = innerStart;
  let depth = 0;
  for (let i = innerStart; i < innerEnd; ) {
    if (tex[i] === "\\") {
      if (tex[i + 1] === "\\" && depth === 0) {
        if (selFrom >= cellStart && selTo <= i) return { from: cellStart, to: i };
        if (selFrom < i + 2 && selTo > i) return undefined;
        i += 2;
        cellStart = i;
        continue;
      }
      const begin = /^\\begin\s*\{[^{}]*\}/.exec(tex.slice(i, innerEnd));
      if (begin) {
        depth++;
        i += begin[0].length;
        continue;
      }
      const end = /^\\end\s*\{[^{}]*\}/.exec(tex.slice(i, innerEnd));
      if (end) {
        depth = Math.max(0, depth - 1);
        i += end[0].length;
        continue;
      }
      i = readSingleTokenEnd(tex, i, innerEnd);
      continue;
    }
    if (tex[i] === "{") depth++;
    else if (tex[i] === "}") depth = Math.max(0, depth - 1);
    else if (tex[i] === "&" && depth === 0) {
      if (selFrom >= cellStart && selTo <= i) return { from: cellStart, to: i };
      if (selFrom < i + 1 && selTo > i) return undefined;
      cellStart = i + 1;
    }
    i++;
  }
  return selFrom >= cellStart && selTo <= innerEnd ? { from: cellStart, to: innerEnd } : undefined;
}

type Segment = {
  text: string;
  flags: string;
  selected: boolean;
  whitespace: boolean;
  mergeable: boolean;
  raw?: boolean;
};

type LevelResult = {
  activeFlags: string;
  hasContent: boolean;
  apply: (format: AnnotationFormat, remove: boolean) => { text: string; selStart: number; selEnd: number };
};

function emitSegments(segments: Segment[]): { text: string; selStart: number; selEnd: number } {
  // Let whitespace sitting strictly between two identically styled runs merge into the run.
  for (let i = 1; i < segments.length - 1; i++) {
    const seg = segments[i];
    if (!seg.whitespace || seg.raw) continue;
    const prev = segments[i - 1];
    const next = segments[i + 1];
    if (!prev.raw && !next.raw && prev.flags === next.flags && seg.mergeable && next.mergeable) {
      seg.flags = prev.flags;
    }
  }

  // Merge adjacent segments with identical flags when mergeable.
  const merged: Array<{
    text: string;
    flags: string;
    raw?: boolean;
    selStart?: number;
    selEnd?: number;
  }> = [];

  for (const seg of segments) {
    const last = merged.at(-1);
    if (
      last &&
      !last.raw &&
      !seg.raw &&
      seg.mergeable &&
      last.flags === seg.flags
    ) {
      const offset = last.text.length;
      last.text += seg.text;
      if (seg.selected && !seg.whitespace) {
        if (last.selStart === undefined) last.selStart = offset;
        last.selEnd = last.text.length;
      }
      continue;
    }
    merged.push({
      text: seg.text,
      flags: seg.flags,
      raw: seg.raw,
      selStart: seg.selected && !seg.whitespace ? 0 : undefined,
      selEnd: seg.selected && !seg.whitespace ? seg.text.length : undefined,
    });
  }

  let out = "";
  let selStart = -1;
  let selEnd = -1;
  for (const group of merged) {
    const base = out.length;
    if (group.raw || !group.flags) {
      out += group.text;
      if (group.selStart !== undefined && group.selEnd !== undefined) {
        if (selStart < 0) selStart = base + group.selStart;
        selEnd = base + group.selEnd;
      }
      continue;
    }
    const wrapped = wrapMathPreservingSpaces(group.text, group.flags);
    out += wrapped.insert;
    if (group.selStart !== undefined && group.selEnd !== undefined) {
      const leadLen = /^\s*/.exec(group.text)![0].length;
      const innerStart = Math.max(0, group.selStart - leadLen);
      const innerEnd = Math.min(wrapped.coreLength, Math.max(innerStart, group.selEnd - leadLen));
      if (selStart < 0) selStart = base + wrapped.inner + innerStart;
      selEnd = base + wrapped.inner + innerEnd;
    }
  }
  if (selStart < 0) {
    selStart = 0;
    selEnd = out.length;
  }
  return { text: out, selStart, selEnd };
}

function processLevel(
  tex: string,
  lo: number,
  hi: number,
  selFrom: number,
  selTo: number,
  inheritedFlags: string,
): LevelResult {
  const units = tokenizeLevel(tex, lo, hi, inheritedFlags);

  // Check if the selection stays strictly inside a single nested construct.
  for (let idx = 0; idx < units.length; idx++) {
    const unit = units[idx];
    if (unit.end <= selFrom || unit.start >= selTo) continue;

    const rebuildWith = (
      childStart: number,
      childEnd: number,
      childResult: LevelResult,
      wrapChild: (
        inner: string,
        format: AnnotationFormat,
        remove: boolean,
        unitFlags: string,
      ) => { text: string; innerOffset: number },
    ): LevelResult => ({
      activeFlags: childResult.activeFlags,
      hasContent: childResult.hasContent,
      apply(format, remove) {
        const key = format[0] as "l" | "b" | "r";
        const needsPushDown = remove && unit.flags.includes(key);
        const childOuter = needsPushDown ? removeFlag(unit.flags, key) : unit.flags;
        const innerRes = needsPushDown
          ? processLevel(tex, childStart, childEnd, selFrom, selTo, unit.flags).apply(format, remove)
          : childResult.apply(format, remove);
        const rebuilt = wrapChild(innerRes.text, format, remove, childOuter);

        const beforeSegs = units.slice(0, idx).map((u) => unitToUnselectedSegment(tex, u));
        const afterSegs = units.slice(idx + 1).map((u) => unitToUnselectedSegment(tex, u));
        const beforeOut = emitSegments(beforeSegs);
        const afterOut = emitSegments(afterSegs);
        const text = beforeOut.text + rebuilt.text + afterOut.text;
        return {
          text,
          selStart: beforeOut.text.length + rebuilt.innerOffset + innerRes.selStart,
          selEnd: beforeOut.text.length + rebuilt.innerOffset + innerRes.selEnd,
        };
      },
    });

    if (unit.kind === "script" && selFrom >= unit.argStart && selTo <= unit.argEnd) {
      const innerLo = unit.argBraced && !matchStyleFrame(tex, unit.argStart, unit.argEnd)
        ? unit.argInnerStart
        : unit.argStart;
      const innerHi = unit.argBraced && !matchStyleFrame(tex, unit.argStart, unit.argEnd)
        ? unit.argInnerEnd
        : unit.argEnd;
      const child = processLevel(tex, innerLo, innerHi, selFrom, selTo, unit.flags);
      return rebuildWith(innerLo, innerHi, child, (inner) => {
        const formatted = formatScriptArg(unit.op, inner);
        const innerOffset = formatted.startsWith(unit.op + "{") && !isSingleScriptToken(inner)
          ? unit.op.length + 1
          : unit.op.length;
        return { text: formatted, innerOffset };
      });
    }

    if (unit.kind === "cmd") {
      const argIdx = unit.args.findIndex((arg) => selFrom >= arg.innerStart && selTo <= arg.innerEnd);
      if (argIdx >= 0) {
        const arg = unit.args[argIdx];
        const coversWholeArg = coversNonWhitespace(tex, arg.innerStart, arg.innerEnd, selFrom, selTo);
        if (!(unit.atomicWhenFull && coversWholeArg)) {
          const child = processLevel(tex, arg.innerStart, arg.innerEnd, selFrom, selTo, unit.flags);
          return rebuildWith(arg.innerStart, arg.innerEnd, child, (inner, format, remove, outerFlags) => {
            const key = format[0] as "l" | "b" | "r";
            const pushToSiblings = remove && unit.flags.includes(key);
            let out = "";
            let cursor = unit.start;
            let innerOffset = 0;
            unit.args.forEach((a, i) => {
              out += tex.slice(cursor, a.start);
              if (i === argIdx) {
                if (a.braced) {
                  out += "{";
                  innerOffset = out.length;
                  out += inner + "}";
                } else {
                  innerOffset = out.length;
                  out += inner;
                }
              } else {
                const rawArg = tex.slice(a.innerStart, a.innerEnd);
                const siblingBody = pushToSiblings ? wrapMathPreservingSpaces(rawArg, key).insert : rawArg;
                out += a.braced ? `{${siblingBody}}` : siblingBody;
              }
              cursor = a.end;
            });
            out += tex.slice(cursor, unit.end);
            const wrapped = wrapMathPreservingSpaces(out, outerFlags);
            return { text: wrapped.insert, innerOffset: wrapped.inner + innerOffset };
          });
        }
      }
    }

    if (unit.kind === "group" && selFrom >= unit.innerStart && selTo <= unit.innerEnd) {
      if (!coversNonWhitespace(tex, unit.innerStart, unit.innerEnd, selFrom, selTo)) {
        const child = processLevel(tex, unit.innerStart, unit.innerEnd, selFrom, selTo, unit.flags);
        return rebuildWith(unit.innerStart, unit.innerEnd, child, (inner, _format, _remove, outerFlags) => {
          const wrapped = wrapMathPreservingSpaces(`{${inner}}`, outerFlags);
          return { text: wrapped.insert, innerOffset: wrapped.inner + 1 };
        });
      }
    }

    if (unit.kind === "delim" && selFrom >= unit.innerStart && selTo <= unit.innerEnd) {
      const child = processLevel(tex, unit.innerStart, unit.innerEnd, selFrom, selTo, unit.flags);
      return rebuildWith(unit.innerStart, unit.innerEnd, child, (inner, _format, _remove, outerFlags) => {
        const prefix = tex.slice(unit.start, unit.innerStart);
        const suffix = tex.slice(unit.innerEnd, unit.end);
        const wrapped = wrapMathPreservingSpaces(prefix + inner + suffix, outerFlags);
        return { text: wrapped.insert, innerOffset: wrapped.inner + prefix.length };
      });
    }

    if (unit.kind === "env" && selFrom >= unit.innerStart && selTo <= unit.innerEnd) {
      const cell = findEnvCell(tex, unit.innerStart, unit.innerEnd, selFrom, selTo);
      if (cell) {
        const child = processLevel(tex, cell.from, cell.to, selFrom, selTo, unit.flags);
        return rebuildWith(cell.from, cell.to, child, (inner, _format, _remove, outerFlags) => {
          const prefix = tex.slice(unit.start, cell.from);
          const suffix = tex.slice(cell.to, unit.end);
          const wrapped = wrapMathPreservingSpaces(prefix + inner + suffix, outerFlags);
          return { text: wrapped.insert, innerOffset: wrapped.inner + prefix.length };
        });
      }
    }
  }

  // Selection spans one or more units at this level.
  const selectedFlagSets: string[] = [];
  for (const unit of units) {
    if (unit.end <= selFrom || unit.start >= selTo) continue;
    if (unit.kind === "atom") {
      if (!unit.whitespace) selectedFlagSets.push(unit.flags);
    } else if (unit.kind === "script") {
      selectedFlagSets.push(...collectLeafFlags(tex, unit.argStart, unit.argEnd, unit.flags));
    } else if (unit.kind === "cmd") {
      for (const arg of unit.args) selectedFlagSets.push(...collectLeafFlags(tex, arg.innerStart, arg.innerEnd, unit.flags));
    } else {
      selectedFlagSets.push(...collectLeafFlags(tex, unit.innerStart, unit.innerEnd, unit.flags));
    }
  }

  return {
    activeFlags: intersectFlags(selectedFlagSets),
    hasContent: selectedFlagSets.length > 0,
    apply(format, remove) {
      const key = format[0] as "l" | "b" | "r";
      const segments: Segment[] = [];
      for (const unit of units) {
        const intersects = unit.end > selFrom && unit.start < selTo;
        if (!intersects) {
          segments.push(unitToUnselectedSegment(tex, unit));
          continue;
        }
        // Special case: selection starts inside a script's argument and continues
        // after it (e.g., `2+y` in `n_2+y`). Keep the subscript bound only to its
        // own argument and never merge it with following tokens.
        if (unit.kind === "script" && selFrom >= unit.argStart) {
          const innerLo = unit.argBraced && !matchStyleFrame(tex, unit.argStart, unit.argEnd)
            ? unit.argInnerStart
            : unit.argStart;
          const innerHi = unit.argBraced && !matchStyleFrame(tex, unit.argStart, unit.argEnd)
            ? unit.argInnerEnd
            : unit.argEnd;
          const sub = processLevel(tex, innerLo, innerHi, selFrom, Math.min(selTo, unit.argEnd), unit.flags).apply(format, remove);
          segments.push({
            text: formatScriptArg(unit.op, sub.text),
            flags: "",
            selected: true,
            whitespace: false,
            mergeable: false,
            raw: true,
          });
          continue;
        }
        if (unit.kind === "atom") {
          const nextFlags = unit.whitespace
            ? unit.flags
            : remove ? removeFlag(unit.flags, key) : addFlag(unit.flags, key);
          segments.push({
            text: unit.text,
            flags: nextFlags,
            selected: true,
            whitespace: unit.whitespace,
            mergeable: true,
          });
          continue;
        }
        const cleaned = stripStyleFlag(tex, key, unit.start, unit.end);
        const nextFlags = remove ? removeFlag(unit.flags, key) : addFlag(unit.flags, key);
        segments.push({
          text: cleaned,
          flags: nextFlags,
          selected: true,
          whitespace: false,
          mergeable: true,
        });
      }
      return emitSegments(segments);
    },
  };
}

function unitToUnselectedSegment(tex: string, unit: MathUnit): Segment {
  if (unit.kind === "atom") {
    return {
      text: unit.text,
      flags: unit.flags,
      selected: false,
      whitespace: unit.whitespace,
      mergeable: true,
    };
  }
  return {
    text: tex.slice(unit.start, unit.end),
    flags: unit.flags,
    selected: false,
    whitespace: false,
    mergeable: true,
  };
}

export type MathFormatPlan = {
  activeFlags: string;
  hasContent: boolean;
  coversAll: boolean;
  apply: (format: AnnotationFormat, remove: boolean) => {
    tex: string;
    selStart: number;
    selEnd: number;
  };
};

export function planMathFormat(
  tex: string,
  selFrom: number,
  selTo: number,
  outerFlags = "",
): MathFormatPlan {
  const normalizedOuter = canonicalFlags(outerFlags);
  const clampedFrom = Math.max(0, Math.min(tex.length, selFrom));
  const clampedTo = Math.max(clampedFrom, Math.min(tex.length, selTo));

  // Determine whether the selection covers all non-whitespace tokens of the formula.
  const topUnits = tokenizeLevel(tex, 0, tex.length, normalizedOuter);
  const nonEmptyTop = topUnits.filter((unit) => !(unit.kind === "atom" && unit.whitespace));
  const firstUnit = nonEmptyTop[0];
  const lastUnit = nonEmptyTop.at(-1);
  const startsAtFirst = firstUnit
    ? clampedFrom <= firstUnit.start ||
      (firstUnit.kind === "cmd" && firstUnit.atomicWhenFull && firstUnit.args[0] && clampedFrom <= firstUnit.args[0].innerStart)
    : false;
  const endsAtLast = lastUnit
    ? clampedTo >= lastUnit.end ||
      (lastUnit.kind === "cmd" && lastUnit.atomicWhenFull && lastUnit.args.at(-1) && clampedTo >= lastUnit.args.at(-1)!.innerEnd)
    : false;
  const coversAll = Boolean(nonEmptyTop.length && startsAtFirst && endsAtLast);

  const level = processLevel(tex, 0, tex.length, clampedFrom, clampedTo, normalizedOuter);
  return {
    activeFlags: level.activeFlags,
    hasContent: level.hasContent,
    coversAll,
    apply(format, remove) {
      const key = format[0] as "l" | "b" | "r";
      // Keep outer <lm-...> flags outside `$...$` unless removing an outer flag
      // from a partial math selection, in which case push only that flag down.
      const emitOuter = remove && normalizedOuter.includes(key) ? key : "";
      const emitLevel = emitOuter === normalizedOuter
        ? level
        : processLevel(tex, 0, tex.length, clampedFrom, clampedTo, emitOuter);
      const result = emitLevel.apply(format, remove);
      return { tex: result.text, selStart: result.selStart, selEnd: result.selEnd };
    },
  };
}

export function stripMathFlag(tex: string, format: AnnotationFormat) {
  return stripStyleFlag(tex, format[0] as "l" | "b" | "r", 0, tex.length);
}

// Keep mathEdgeRuns exported for protectFormats in annotation-live-markdown.ts.
export function mathEdgeRuns(doc: string, start: number, end: number, from: number, to: number) {
  const forward = from <= start;
  let left = Math.max(start, from);
  let right = Math.min(end, to);
  if (left >= right) return [];
  if (!forward) {
    const token = /^(?:\\[a-zA-Z]+|\\.|.)/u.exec(doc.slice(left, right))?.[0];
    if (token) {
      const script = mathStyleRun(doc, left, left + token.length);
      if (/[_^]/.test(doc[script.start - 1] ?? "") && script.end < right)
        return [script, unwrapMathRun(doc, script.end, right)];
    }
  }
  let before = left;
  let after = right;
  const pairs = Object.values(styles);
  for (const [open, close] of forward ? [...pairs].reverse() : pairs) {
    if (forward && doc.startsWith(open, left) && doc.startsWith(close, after)) {
      left += open.length;
      after += close.length;
    } else if (!forward && doc.slice(0, before).endsWith(open) && doc.slice(0, right).endsWith(close)) {
      before -= open.length;
      right -= close.length;
    }
  }
  const span = balancedMathSpan(doc, left, right);
  if (!span || span.from < start || span.to > end ||
      /\\(?:left|right|begin|end)\b/.test(doc.slice(left, right)))
    return [unwrapMathRun(doc, start, end)];
  return [mathStyleRun(doc, span.from, span.to)];
}

function unwrapMathRun(doc: string, left: number, right: number) {
  for (const [open, close] of [...Object.values(styles)].reverse()) {
    if (doc.startsWith(open, left) && doc.slice(0, right).endsWith(close)) {
      left += open.length;
      right -= close.length;
    }
  }
  return mathStyleRun(doc, left, right);
}
