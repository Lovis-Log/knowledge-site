/**
 * Annotations saved before the paste handler understood rich code were often
 * plain text: a whole C++ program whose indented tail Markdown reads as an
 * indented code block, leaving the first lines and the closing brace as prose.
 *
 * Recover only high-confidence, unfenced program runs at render time. Stored
 * text is never rewritten, fenced snippets and ordinary Markdown are left
 * alone, and every original character (indentation, operators, comments) is
 * carried into the fence unchanged.
 */

const markdownBlock = /^\s{0,3}(?:#{1,6}(?:\s|$)|[-*+]\s|\d+[.)]\s|>|\||<[/!a-z]|(?:-{3,}|={3,})\s*$)/i;
const strongCode = /(?:^|[\s;(])(?:#include|#define|#pragma|#ifndef|using\s+namespace|namespace\s+\w|(?:int|void|double|float|bool|char)\s+main\s*\(|return(?:\s+[^;]+)?\s*;|for\s*\(|while\s*\(|if\s*\(|switch\s*\(|cin\s*>>|cout\s*<<|std::)/;
const inlineCodeStart = /^`/;
const mathStart = /^\$\$?/;
const chineseSentence = /[。！？]/;

function codeTokens(line: string) {
  const tokens = line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  const index = tokens.indexOf("//");
  return index < 0 ? tokens : tokens.slice(0, index);
}

/** A single line that reads as program source rather than prose. */
function isCodeLine(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (markdownBlock.test(raw) || inlineCodeStart.test(trimmed) || mathStart.test(trimmed)) return false;
  const body = codeTokens(trimmed).trimEnd();
  if (!body) return trimmed.startsWith("//");
  if (chineseSentence.test(body)) return false;
  if (strongCode.test(body)) return true;
  if (/^(?:public|private|protected)\s*:/.test(body)) return true;
  if (/^[{}]/.test(body)) return true;
  if (/[;{}]$/.test(body)) return true;
  // Declarations without a trailing semicolon, e.g. `int main(){...` already
  // end in `}` above; require code punctuation before accepting anything else.
  return /^(?:const\s+|static\s+|unsigned\s+|signed\s+|long\s+|short\s+)*(?:int|double|float|char|bool|void|auto|size_t|string)\b/.test(body) &&
    /[=()[\]:,;]/.test(body);
}

function fenceFor(lines: readonly string[]) {
  const longest = lines.reduce((size, line) => {
    const runs = line.match(/`+/g) ?? [];
    return Math.max(size, ...runs.map((run) => run.length));
  }, 0);
  return "`".repeat(Math.max(3, longest + 1));
}

function languageFor(lines: readonly string[]) {
  const source = lines.join("\n");
  if (/using\s+namespace|std::|\bcin\s*>>|\bcout\s*<<|#include\s*<(?:iostream|bits\/[^>]+|cstdio|vector|string|algorithm|map|set|cmath)>/.test(source)) return "cpp";
  if (/#include\s*<stdio\.h>|\bprintf\s*\(|\bscanf\s*\(/.test(source)) return "c";
  return "";
}

type Run = { start: number; end: number };

function codeRuns(lines: readonly string[]) {
  const runs: Run[] = [];
  let fence: { marker: string; size: number } | undefined;
  let start = -1;
  let last = -1;
  const flush = () => {
    if (start >= 0) runs.push({ start, end: last + 1 });
    start = -1;
    last = -1;
  };
  lines.forEach((line, index) => {
    const opening = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (opening && opening[1][0] === fence.marker && opening[1].length >= fence.size &&
          !line.slice(opening[0].length).trim()) fence = undefined;
      flush();
      return;
    }
    if (opening) {
      fence = { marker: opening[1][0], size: opening[1].length };
      flush();
      return;
    }
    if (!line.trim()) return;
    if (!isCodeLine(line)) {
      flush();
      return;
    }
    if (start < 0) start = index;
    last = index;
  });
  flush();
  return runs;
}

function acceptRun(lines: readonly string[]) {
  const source = lines.filter((line) => line.trim());
  if (source.length < 3) return false;
  // A uniformly indented run is already a deliberate nested or top-level code
  // block; only mixed prose needs recovery, and a pasted program starts at the
  // left margin.
  if (!source.some((line) => /^ {0,3}\S/.test(line))) return false;
  const tokens = source.map(codeTokens);
  if (!tokens.some((line) => strongCode.test(line))) return false;
  return tokens.filter((line) => /[;{}]/.test(line)).length >= 2;
}

export function recoverUnfencedCode(markdown: string) {
  if (!markdown.includes("\n")) return markdown;
  const lines = markdown.split("\n");
  const runs = codeRuns(lines).filter(({ start, end }) => acceptRun(lines.slice(start, end)));
  if (!runs.length) return markdown;
  const result: string[] = [];
  let cursor = 0;
  for (const { start, end } of runs) {
    result.push(...lines.slice(cursor, start));
    const body = lines.slice(start, end);
    const fence = fenceFor(body);
    const lang = languageFor(body);
    if (start > 0 && lines[start - 1].trim()) result.push("");
    result.push(fence + lang, ...body, fence);
    if (end < lines.length && lines[end].trim()) result.push("");
    cursor = end;
  }
  return result.concat(lines.slice(cursor)).join("\n");
}
