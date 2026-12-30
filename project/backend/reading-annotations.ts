import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { truncateSafeMathText } from "../lib/favorite-cards";
import { annotationMarkdownLimit, annotationTitleLimit, type AnnotationAnchor, type ReadingAnnotation } from "../lib/reading-annotation-types";

type Target = { book: string; chapter: string };
type Fail = (status: number, code: string, message: string) => never;

type AnnotationRow = {
  id: string;
  view: AnnotationAnchor["view"];
  start: number;
  quote: string;
  prefix: string;
  suffix: string;
  format: number;
  heading: string | null;
  excerpt: string;
  sourceVersion: string;
  markdown: string;
  title: string | null;
  revision: number;
  createdAt: number;
  updatedAt: number;
};

type OperationRow = {
  annotationId: string;
  action: string;
  book: string;
  chapter: string;
};

const activeLimit = 100;
const quoteLimit = 3000;
const excerptLimit = 1000;
const contextLimit = 32;
const headingLimit = 250;
const sourceVersionLimit = 128;
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const encoder = new TextEncoder();
const formulaBoundary = "\ufffc";
const formulaTokenPattern = /\ufffc([^\ufffc]*)\ufffc/g;
const formulaFingerprintPattern = /^[0-9a-f]{64}$/;
const annotationColumns =
  "id,view,start,quote,prefix,suffix,anchor_format AS format,heading,excerpt," +
  "source_version AS sourceVersion,markdown,title,revision,created_at AS createdAt,updated_at AS updatedAt";

function invalid(fail: Fail): never {
  return fail(400, "INVALID_ANNOTATION", "批注无效 / Invalid annotation");
}

function utf8Length(value: string) {
  return encoder.encode(value).length;
}

function toAnnotation(row: AnnotationRow): ReadingAnnotation {
  const anchor: AnnotationAnchor = {
    view: row.view,
    start: row.start,
    quote: row.quote,
    prefix: row.prefix,
    suffix: row.suffix,
    format: 1,
  };
  return {
    id: row.id,
    anchor: row.heading ? { ...anchor, heading: row.heading } : anchor,
    excerpt: row.excerpt,
    sourceVersion: row.sourceVersion,
    markdown: row.markdown,
    ...(row.title ? { title: row.title } : {}),
    revision: row.revision,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function readAnnotation(
  db: D1DatabaseSession,
  account: string,
  { book, chapter }: Target,
  id: string,
) {
  const row = await db.prepare(
    `SELECT ${annotationColumns} FROM reading_annotations
     WHERE user_id=? AND book=? AND chapter=? AND id=? AND deleted=0`,
  ).bind(account, book, chapter, id).first<AnnotationRow>();
  return row ? toAnnotation(row) : null;
}

function findOperation(db: D1DatabaseSession, account: string, operationId: string) {
  return db.prepare(
    "SELECT annotation_id AS annotationId,action,book,chapter FROM reading_annotation_operations WHERE user_id=? AND operation_id=?",
  ).bind(account, operationId).first<OperationRow>();
}

function recordOperation(
  db: D1DatabaseSession,
  account: string,
  operationId: string,
  annotationId: string,
  action: "create" | "update" | "delete",
  { book, chapter }: Target,
  createdAt: number,
) {
  // Only an operation that actually changed the annotation is remembered. A
  // rejected stale revision must leave its operation id available for a retry
  // after the client refreshes, while accepted replays stay idempotent.
  return db.prepare(`
    INSERT INTO reading_annotation_operations(user_id,operation_id,annotation_id,action,book,chapter,created_at)
    SELECT ?,?,?,?,?,?,?
    WHERE EXISTS(
      SELECT 1 FROM reading_annotations
      WHERE user_id=? AND book=? AND chapter=? AND id=? AND last_operation_id=?
    )
    ON CONFLICT(user_id,operation_id) DO NOTHING
  `).bind(
    account, operationId, annotationId, action, book, chapter, createdAt,
    account, book, chapter, annotationId, operationId,
  );
}

async function replay(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  action: "create" | "update" | "delete",
  operation: OperationRow,
  fail: Fail,
) {
  if (operation.action !== action || operation.annotationId !== id ||
    operation.book !== target.book || operation.chapter !== target.chapter)
    return invalid(fail);
  // Replies describe the current state, including a tombstone reached by a
  // later delete, so a retry can never resurrect removed content.
  return { annotation: await readAnnotation(db, account, target, id) };
}

function parseCreate(data: Record<string, unknown>, fail: Fail) {
  const raw = data.annotation;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return invalid(fail);
  const annotation = raw as Record<string, unknown>;
  const id = annotation.id;
  if (typeof id !== "string" || !uuidPattern.test(id)) return invalid(fail);
  const rawAnchor = annotation.anchor;
  if (!rawAnchor || typeof rawAnchor !== "object" || Array.isArray(rawAnchor))
    return invalid(fail);
  const anchor = rawAnchor as Record<string, unknown>;
  const view = anchor.view;
  if (view !== "zh" && view !== "en" && view !== "translation") return invalid(fail);
  const start = anchor.start;
  if (typeof start !== "number" || !Number.isSafeInteger(start) || start < 0 || start > 10_000_000)
    return invalid(fail);
  const quote = anchor.quote;
  if (typeof quote !== "string" || !quote.trim() || utf8Length(quote) > quoteLimit)
    return invalid(fail);
  const { prefix, suffix } = anchor;
  if (typeof prefix !== "string" || prefix.length > contextLimit ||
    typeof suffix !== "string" || suffix.length > contextLimit)
    return invalid(fail);
  if (anchor.format !== undefined && anchor.format !== 1) return invalid(fail);
  let heading: string | null = null;
  if (anchor.heading !== undefined && anchor.heading !== null) {
    if (typeof anchor.heading !== "string" || anchor.heading.length > headingLimit)
      return invalid(fail);
    heading = anchor.heading.trim() || null;
  }
  const excerpt = annotation.excerpt;
  if (typeof excerpt !== "string" || excerpt.length > excerptLimit) return invalid(fail);
  const sourceVersion = annotation.sourceVersion;
  if (typeof sourceVersion !== "string" || sourceVersion.length > sourceVersionLimit)
    return invalid(fail);
  const markdown = annotation.markdown;
  if (typeof markdown !== "string" || utf8Length(markdown) > annotationMarkdownLimit)
    return invalid(fail);
  const title = readTitle(annotation.title, fail) || null;
  return { id, view, start, quote, prefix, suffix, heading, excerpt, sourceVersion, markdown, title };
}

function readTitle(value: unknown, fail: Fail): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length > annotationTitleLimit || /[\r\n]/.test(value)) return invalid(fail);
  return value.trim();
}

async function create(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  data: Record<string, unknown>,
  fail: Fail,
) {
  const operationId = data.operationId as string;
  const note = parseCreate(data, fail);
  const { book, chapter } = target;
  const existing = await findOperation(db, account, operationId);
  if (existing) return replay(db, account, target, note.id, "create", existing, fail);
  const createdAt = Date.now();
  const [inserted] = await db.batch([
    // The count and duplicate checks run inside the write statement so a
    // chapter cannot exceed the active-note bound under concurrent creates.
    db.prepare(`
      INSERT INTO reading_annotations(
        user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format,heading,excerpt,
        source_version,markdown,title,revision,created_at,updated_at,deleted,last_operation_id)
      SELECT ?,?,?,?,?,?,?,?,?,1,?,?,?,?,?,1,?,?,0,?
      WHERE NOT EXISTS(
        SELECT 1 FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND id=?
      )
        AND (SELECT COUNT(*) FROM reading_annotations
          WHERE user_id=? AND book=? AND chapter=? AND deleted=0) < ?
        AND NOT EXISTS(
          SELECT 1 FROM reading_annotation_operations WHERE user_id=? AND operation_id=?
        )
      ON CONFLICT DO NOTHING
      RETURNING ${annotationColumns}
    `).bind(
      account, book, chapter, note.id, note.view, note.start, note.quote, note.prefix, note.suffix,
      note.heading, note.excerpt, note.sourceVersion, note.markdown, note.title, createdAt, createdAt, operationId,
      account, book, chapter, note.id,
      account, book, chapter, activeLimit,
      account, operationId,
    ),
    recordOperation(db, account, operationId, note.id, "create", target, createdAt),
  ]);
  const row = inserted.results?.[0] as AnnotationRow | undefined;
  if (row) return { annotation: toAnnotation(row) };
  const operation = await findOperation(db, account, operationId);
  if (operation) return replay(db, account, target, note.id, "create", operation, fail);
  const current = await readAnnotation(db, account, target, note.id);
  if (current) return { annotation: current };
  // A tombstone is terminal for its id: retrying the create must not restore
  // content that was already removed, but it stays a successful no-op.
  const tombstone = await db.prepare(
    "SELECT 1 AS found FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND id=?",
  ).bind(account, book, chapter, note.id).first();
  if (tombstone) return { annotation: null };
  const count = await db.prepare(
    "SELECT COUNT(*) AS n FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND deleted=0",
  ).bind(account, book, chapter).first<{ n: number }>();
  if ((count?.n ?? 0) >= activeLimit)
    fail(409, "ANNOTATION_LIMIT", "本章批注已达上限 / Chapter annotation limit reached");
  fail(409, "ANNOTATION_CONFLICT", "批注已更新，请刷新后重试 / Annotation changed; refresh and try again");
}

async function writeFailure(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  action: "update" | "delete",
  operationId: string,
  fail: Fail,
) {
  const operation = await findOperation(db, account, operationId);
  if (operation) return replay(db, account, target, id, action, operation, fail);
  const row = await db.prepare(
    "SELECT revision,deleted FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND id=?",
  ).bind(account, target.book, target.chapter, id).first<{ revision: number; deleted: number }>();
  if (!row) fail(404, "NOT_FOUND", "批注不存在 / Annotation not found");
  // Deleting an already deleted note is a harmless replay even from a client
  // that refreshed and received a fresh operation id.
  if (action === "delete" && row.deleted) return { annotation: null };
  fail(409, "ANNOTATION_CONFLICT", "批注已更新，请刷新后重试 / Annotation changed; refresh and try again");
}

async function update(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  revision: number,
  markdown: string,
  title: string | undefined,
  operationId: string,
  fail: Fail,
) {
  const { book, chapter } = target;
  const updatedAt = Date.now();
  const [updated] = await db.batch([
    db.prepare(`
      UPDATE reading_annotations
      SET markdown=?,title=CASE WHEN ? THEN ? ELSE title END,revision=revision+1,updated_at=?,last_operation_id=?
      WHERE user_id=? AND book=? AND chapter=? AND id=? AND revision=? AND deleted=0
        AND NOT EXISTS(
          SELECT 1 FROM reading_annotation_operations WHERE user_id=? AND operation_id=?
        )
      RETURNING ${annotationColumns}
    `).bind(
      markdown, Number(title !== undefined), title || null, updatedAt, operationId,
      account, book, chapter, id, revision,
      account, operationId,
    ),
    recordOperation(db, account, operationId, id, "update", target, updatedAt),
  ]);
  const row = updated.results?.[0] as AnnotationRow | undefined;
  if (row) return { annotation: toAnnotation(row) };
  return writeFailure(db, account, target, id, "update", operationId, fail);
}

async function remove(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  revision: number,
  operationId: string,
  fail: Fail,
) {
  const { book, chapter } = target;
  const updatedAt = Date.now();
  const [removed] = await db.batch([
    // The tombstone keeps the id and revision but clears reader text.
    db.prepare(`
      UPDATE reading_annotations
      SET deleted=1,revision=revision+1,updated_at=?,last_operation_id=?,
        markdown='',title=NULL,excerpt='',quote='',prefix='',suffix='',heading=NULL
      WHERE user_id=? AND book=? AND chapter=? AND id=? AND revision=? AND deleted=0
        AND NOT EXISTS(
          SELECT 1 FROM reading_annotation_operations WHERE user_id=? AND operation_id=?
        )
    `).bind(
      updatedAt, operationId,
      account, book, chapter, id, revision,
      account, operationId,
    ),
    recordOperation(db, account, operationId, id, "delete", target, updatedAt),
  ]);
  if (removed.meta.changes) return { annotation: null };
  return writeFailure(db, account, target, id, "delete", operationId, fail);
}

const mathFingerprintEncoder = new TextEncoder();
function mathFingerprint(value: string) {
  return bytesToHex(sha256(mathFingerprintEncoder.encode(value)));
}

function mathFingerprintIndex(): Map<string, string> {
  return new Map<string, string>();
}

export type MarkdownToken = { kind: "text"; value: string } | { kind: "math"; tex: string };

function registerMathAliases(
  fingerprints: Map<string, string>,
  exactKeys: Set<string>,
  tex: string,
) {
  const register = (variant: string, isExact = false) => {
    if (!variant) return;
    const key = mathFingerprint(variant);
    if (isExact) {
      exactKeys.add(key);
      fingerprints.set(key, tex);
    } else if (!exactKeys.has(key) && !fingerprints.has(key)) {
      fingerprints.set(key, tex);
    }
  };
  register(tex, true);
  if (tex.includes("\n")) register(tex.replace(/\n/g, "\r\n"), true);

  // Common TeX typesetting upgrades (e.g. \frac -> \dfrac, adding \displaystyle,
  // \mathrm d vs \mathrm{d}, \leqslant vs \le) should still resolve older anchors.
  const variants = new Set<string>();
  const addVariant = (v: string) => {
    if (v && v !== tex) variants.add(v);
  };
  const fracSwapped = tex.replace(/\\(?:d|t)frac(?![a-zA-Z])/g, "\\frac");
  addVariant(fracSwapped);
  const dfracSwapped = tex.replace(/\\frac(?![a-zA-Z])/g, "\\dfrac");
  addVariant(dfracSwapped);
  for (const base of [tex, fracSwapped, dfracSwapped]) {
    const noDisplay = base.replace(/^\\displaystyle\s*/, "");
    addVariant(noDisplay);
    if (!base.startsWith("\\displaystyle")) {
      addVariant(`\\displaystyle${base}`);
      addVariant(`\\displaystyle ${base}`);
    }
    addVariant(base.replace(/\\mathrm\s+([a-zA-Z]+)/g, "\\mathrm{$1}"));
    addVariant(base.replace(/\\mathrm\{([a-zA-Z]+)\}/g, "\\mathrm $1"));
    addVariant(base.replace(/\\leqslant(?![a-zA-Z])/g, "\\le"));
    addVariant(base.replace(/\\geqslant(?![a-zA-Z])/g, "\\ge"));
    addVariant(base.replace(/\\leqslant(?![a-zA-Z])/g, "\\leq"));
    addVariant(base.replace(/\\geqslant(?![a-zA-Z])/g, "\\geq"));
  }
  for (const variant of variants) register(variant, false);
}

/**
 * Tokenize chapter Markdown into prose and math spans, mirroring remark-math's
 * delimiter handling (fenced/inline code, escaped dollars, blockquote-prefixed
 * display math, `$$...$$` inline math, and leading/trailing padding).
 */
export function tokenizeMarkdownMath(markdown: string): MarkdownToken[] {
  const tokens: MarkdownToken[] = [];
  const pushText = (value: string) => {
    if (!value) return;
    const prev = tokens.at(-1);
    if (prev?.kind === "text") prev.value += value;
    else tokens.push({ kind: "text", value });
  };
  const pushMath = (tex: string) => {
    if (!tex) return;
    tokens.push({ kind: "math", tex });
  };
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const quoteMarker = /^ {0,3}> ?/;
  const quotePrefixInfo = (line: string) => {
    let length = 0;
    let markers = 0;
    while (true) {
      const match = quoteMarker.exec(line.slice(length));
      if (!match) break;
      length += match[0].length;
      markers++;
    }
    return { length, markers };
  };
  const stripQuoteMarkers = (line: string, markers: number) => {
    let index = 0;
    for (let count = 0; count < markers; count++) {
      const match = quoteMarker.exec(line.slice(index));
      if (!match) break;
      index += match[0].length;
    }
    return line.slice(index);
  };
  const listMarker = (rest: string) => {
    const match = /^ {0,3}(?:[-+*]|\d{1,9}[.)])([ \t]+)/.exec(rest);
    return match ? match[0].length : 0;
  };
  const closesMarker = (rest: string, marker: string, min: number) => {
    const trimmed = rest.replace(/^ {0,3}/, "");
    let count = 0;
    while (trimmed[count] === marker) count++;
    return count >= min && !trimmed.slice(count).trim();
  };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const quoteInfo = quotePrefixInfo(raw);
    const afterQuote = raw.slice(quoteInfo.length);
    const leadingList = listMarker(afterQuote);
    const fence = /^ {0,3}(`{3,}|~{3,})/.exec(afterQuote.slice(leadingList));
    if (fence) {
      const marker = fence[1][0];
      const length = fence[1].length;
      i++;
      while (i < lines.length) {
        const rest = lines[i].slice(quotePrefixInfo(lines[i]).length);
        i++;
        if (closesMarker(rest, marker, length)) break;
      }
      pushText("\n");
      continue;
    }

    const flowRest = afterQuote.slice(leadingList);
    const listIndent = leadingList;
    const open = /^([ \t]*)(\${2,})[ \t]*$/.exec(flowRest);
    if (open) {
      const fenceLength = open[2].length;
      const indent = open[1].length;
      const content: string[] = [];
      let j = i + 1;
      while (j < lines.length) {
        const rest = stripQuoteMarkers(lines[j], quoteInfo.markers);
        let cut = 0;
        while (cut < indent && rest[cut] === " ") cut++;
        let line = rest.slice(cut);
        if (listIndent) {
          let spaces = 0;
          while (spaces < listIndent && line[spaces] === " ") spaces++;
          line = line.slice(spaces);
        }
        if (closesMarker(line, "$", fenceLength)) {
          j++;
          break;
        }
        content.push(line);
        j++;
      }
      pushMath(content.join("\n"));
      pushText("\n");
      i = j;
      continue;
    }

    const chunkLines: string[] = [];
    let j = i;
    while (j < lines.length) {
      const rest = lines[j].slice(quotePrefixInfo(lines[j]).length);
      if (!rest.trim()) break;
      if (/^ {0,3}(`{3,}|~{3,})/.test(rest)) break;
      if (/^ {0,3}#{1,6}(?:\s|$)/.test(rest) && chunkLines.length > 0) break;
      if (/^[ \t]*\${2,}[ \t]*$/.test(rest) && j > i) break;
      chunkLines.push(rest);
      j++;
    }
    if (!chunkLines.length) {
      pushText("\n");
      i++;
      continue;
    }
    scanInlineMathTokens(chunkLines.join("\n"), pushText, pushMath);
    pushText("\n");
    i = j;
  }
  return tokens;
}

/**
 * Extract every inline and display formula from chapter Markdown, keyed by the
 * same SHA-256 fingerprint that the reader's annotation index embeds inside
 * `reading_annotations.quote`, plus common TeX normalization aliases.
 */
export function extractMarkdownMathFingerprints(markdown: string): Map<string, string> {
  const fingerprints = mathFingerprintIndex();
  const exactKeys = new Set<string>();
  for (const token of tokenizeMarkdownMath(markdown)) {
    if (token.kind === "math") registerMathAliases(fingerprints, exactKeys, token.tex);
  }
  return fingerprints;
}

function scanInlineMathTokens(
  chunk: string,
  addText: (text: string) => void,
  addMath: (tex: string) => void,
) {
  let pos = 0;
  let textStart = 0;
  const flushText = (end: number) => {
    if (end > textStart) addText(chunk.slice(textStart, end));
  };
  while (pos < chunk.length) {
    const char = chunk[pos];
    if (char === "\\") {
      pos += Math.min(2, chunk.length - pos);
      continue;
    }
    if (char === "`") {
      let ticks = 0;
      while (chunk[pos + ticks] === "`") ticks++;
      let cursor = pos + ticks;
      let end = -1;
      while (cursor < chunk.length) {
        if (chunk[cursor] === "`") {
          let close = 0;
          while (chunk[cursor + close] === "`") close++;
          if (close === ticks) {
            end = cursor + close;
            break;
          }
          cursor += close;
        } else cursor++;
      }
      pos = end === -1 ? pos + ticks : end;
      continue;
    }
    if (char !== "$") {
      pos++;
      continue;
    }
    let open = 0;
    while (chunk[pos + open] === "$") open++;
    const start = pos + open;
    let cursor = start;
    let close = -1;
    while (cursor < chunk.length) {
      if (chunk[cursor] === "$") {
        let run = 0;
        while (chunk[cursor + run] === "$") run++;
        if (run === open) {
          close = cursor;
          break;
        }
        cursor += run;
      } else cursor++;
    }
    if (close === -1) {
      pos = start;
      continue;
    }
    flushText(pos);
    let tex = chunk.slice(start, close);
    const padStart = tex[0] === " " || tex[0] === "\n";
    const padEnd = tex.length > 0 && (tex[tex.length - 1] === " " || tex[tex.length - 1] === "\n");
    if (padStart && padEnd && tex.slice(1, -1).length > 0) tex = tex.slice(1, -1);
    addMath(tex);
    pos = close + open;
    textStart = pos;
  }
  flushText(chunk.length);
}

function normalizeProseForMatch(value: string) {
  return value
    .replace(/^ {0,3}#{1,6}[ \t]+/gm, "")
    .replace(/\*\*|__|~~/g, "")
    .replace(/\\([\\`*_{}[\]()#+\-.!|])/g, "$1")
    .replace(/\s+/gu, " ");
}

/**
 * Fallback recovery when a chapter formula's TeX changed after the annotation
 * was created: align the quote's prose segments against tokenized chapter
 * Markdown and pick the matching math spans only when there is a unique match.
 */
function recoverByContextTokens(quote: string, tokens: readonly MarkdownToken[]): string | null {
  const parts: Array<{ kind: "text"; value: string } | { kind: "math" }> = [];
  let cursor = 0;
  for (const match of quote.matchAll(formulaTokenPattern)) {
    const start = match.index ?? 0;
    if (start > cursor) parts.push({ kind: "text", value: quote.slice(cursor, start) });
    parts.push({ kind: "math" });
    cursor = start + match[0].length;
  }
  if (cursor < quote.length) parts.push({ kind: "text", value: quote.slice(cursor) });
  const mathCount = parts.filter((part) => part.kind === "math").length;
  const anchorChars = parts
    .filter((part): part is { kind: "text"; value: string } => part.kind === "text")
    .map((part) => part.value.replace(/\s+/gu, ""))
    .join("").length;
  if (!mathCount || anchorChars < 4) return null;

  const normTokens = tokens.map((token) =>
    token.kind === "text"
      ? { kind: "text" as const, value: normalizeProseForMatch(token.value) }
      : token,
  );
  const normParts = parts.map((part) =>
    part.kind === "text"
      ? { kind: "text" as const, value: normalizeProseForMatch(part.value) }
      : part,
  );

  const matchAt = (startIndex: number): string[] | null => {
    const captured: string[] = [];
    let ti = startIndex;
    for (let pi = 0; pi < normParts.length; pi++) {
      const part = normParts[pi];
      const tok = normTokens[ti];
      if (!tok) return null;
      if (part.kind === "math") {
        if (tok.kind !== "math") return null;
        captured.push(tok.tex);
        ti++;
      } else {
        if (tok.kind !== "text") return null;
        const expected = part.value.trim();
        const actual = tok.value.trim();
        if (pi === 0) {
          if (expected && !actual.endsWith(expected)) return null;
        } else if (pi === normParts.length - 1) {
          if (expected && !actual.startsWith(expected)) return null;
        } else if (actual !== expected) {
          return null;
        }
        ti++;
      }
    }
    return captured;
  };

  let unique: string[] | null = null;
  for (let i = 0; i <= normTokens.length - normParts.length; i++) {
    const found = matchAt(i);
    if (!found) continue;
    if (unique) return null; // Ambiguous match: do not guess.
    unique = found;
  }
  if (!unique) return null;

  let mi = 0;
  const rebuilt = parts.map((part) => {
    if (part.kind === "text") return part.value;
    const tex = unique![mi++].replace(/\s+/gu, " ").trim();
    return tex ? `$${tex}$` : "";
  }).join("").replace(/\s+/gu, " ").trim();
  return rebuilt ? truncateSafeMathText(rebuilt, excerptLimit) : null;
}

/** True when a stored excerpt lacks math delimiters but its anchor quote contains formulas. */
export function needsExcerptRecovery(excerpt: string, quote: string) {
  return Boolean(quote) && quote.includes(formulaBoundary) && !excerpt.includes("$");
}

/**
 * Replace formula fingerprints in an anchor quote with `$...$` TeX from the
 * chapter's formulas, or fall back to unique context alignment / stored excerpt.
 */
export function recoverExcerptFromQuote(
  excerpt: string,
  quote: string,
  fingerprints: ReadonlyMap<string, string>,
  tokens?: readonly MarkdownToken[],
): string {
  if (!needsExcerptRecovery(excerpt, quote)) return excerpt;
  let resolved = true;
  const recovered = quote.replace(formulaTokenPattern, (match, inner: string) => {
    const tex = fingerprints.get(inner);
    if (tex !== undefined) return `$${tex.replace(/\s+/gu, " ").trim()}$`;
    // Older anchors may carry raw TeX between formula boundaries.
    if (inner && !formulaFingerprintPattern.test(inner)) {
      return `$${inner.replace(/\s+/gu, " ").trim()}$`;
    }
    resolved = false;
    return match;
  });
  if (resolved && recovered !== quote) {
    const normalized = recovered.replace(/\s+/gu, " ").trim();
    return normalized ? truncateSafeMathText(normalized, excerptLimit) : excerpt;
  }
  if (tokens?.length) {
    const contextual = recoverByContextTokens(quote, tokens);
    if (contextual) return contextual;
  }
  return excerpt;
}

type ChapterContent = {
  versions?: Partial<Record<string, { body?: unknown }>>;
  translation?: { body?: unknown };
};

function chapterBodies(json: string): Partial<Record<AnnotationAnchor["view"], string>> {
  try {
    const chapter = JSON.parse(json) as ChapterContent;
    const body = (value: unknown) => (typeof value === "string" ? value : undefined);
    return {
      zh: body(chapter.versions?.zh?.body),
      en: body(chapter.versions?.en?.body),
      translation: body(chapter.translation?.body),
    };
  } catch {
    return {};
  }
}

export type AnnotationPageRow = Pick<AnnotationRow,
  "id" | "title" | "excerpt" | "quote" | "markdown" | "updatedAt" | "revision" | "start" | "view"> &
  Target & { cursor: number };

// Stable cursor even when an edit changes the sort order while the library loads.
export async function annotationPage(db: D1DatabaseSession, account: string, before: number) {
  const limit = 64;
  const { results } = await db.prepare(
    `SELECT rowid AS cursor, book, chapter, id, title, excerpt, quote, markdown, updated_at AS updatedAt,
            revision, start, view FROM reading_annotations
     WHERE user_id=? AND deleted=0 AND rowid < ? ORDER BY rowid DESC LIMIT ?`,
  ).bind(account, before, limit + 1).all<AnnotationPageRow>();
  const next = results.length > limit ? results[limit - 1].cursor : null;
  return { next, rows: results.slice(0, limit) };
}

/**
 * Recover TeX-bearing excerpts for existing annotation rows whose stored
 * excerpt flattened KaTeX output. Chapter Markdown is batch-fetched once per
 * unique chapter in the page and each chapter is scanned at most once.
 */
export async function annotationPageExcerpts(
  db: D1DatabaseSession,
  contentVersion: string,
  rows: readonly AnnotationPageRow[],
  resolveTarget: (book: string, chapter: string) => Target,
): Promise<string[]> {
  const excerpts = rows.map((row) => row.excerpt);
  const pending = rows
    .map((row, index) => ({ row, index, target: resolveTarget(row.book, row.chapter) }))
    .filter(({ row }) => needsExcerptRecovery(row.excerpt, row.quote));
  if (!pending.length) return excerpts;
  const keys = new Map<string, Target>();
  for (const { target } of pending) {
    if (target.book && target.chapter) keys.set(`chapters/${target.book}/${target.chapter}`, target);
  }
  if (!keys.size) return excerpts;
  const keyList = [...keys.keys()];
  const placeholders = keyList.map(() => "?").join(",");
  const { results } = await db.prepare(
    `SELECT key, json FROM content_entries WHERE version_id=? AND key IN (${placeholders})`,
  ).bind(contentVersion, ...keyList).all<{ key: string; json: string }>();
  const bodies = new Map<string, Partial<Record<AnnotationAnchor["view"], string>>>();
  for (const entry of results) bodies.set(entry.key, chapterBodies(entry.json));
  const fingerprintIndexes = new Map<string, { fingerprints: Map<string, string>; tokens: MarkdownToken[] }>();
  for (const { row, index, target } of pending) {
    const key = `chapters/${target.book}/${target.chapter}`;
    const body = bodies.get(key)?.[row.view];
    if (!body) continue;
    const cacheKey = `${key}\u0000${row.view}`;
    let entry = fingerprintIndexes.get(cacheKey);
    if (!entry) {
      const tokens = tokenizeMarkdownMath(body);
      const fingerprints = mathFingerprintIndex();
      const exactKeys = new Set<string>();
      for (const token of tokens) {
        if (token.kind === "math") registerMathAliases(fingerprints, exactKeys, token.tex);
      }
      entry = { fingerprints, tokens };
      fingerprintIndexes.set(cacheKey, entry);
    }
    excerpts[index] = recoverExcerptFromQuote(row.excerpt, row.quote, entry.fingerprints, entry.tokens);
  }
  return excerpts;
}

/**
 * Recover flattened-math excerpts on single-chapter annotation lists (only hits
 * `content_entries` when at least one row actually needs recovery).
 */
export async function recoverChapterAnnotationExcerpts(
  db: D1DatabaseSession,
  contentVersion: string,
  target: Target,
  annotations: readonly ReadingAnnotation[],
): Promise<ReadingAnnotation[]> {
  if (!annotations.some((note) => needsExcerptRecovery(note.excerpt, note.anchor.quote))) {
    return annotations as ReadingAnnotation[];
  }
  const rows = annotations.map((note, index) => ({
    cursor: index,
    book: target.book,
    chapter: target.chapter,
    id: note.id,
    title: note.title ?? null,
    excerpt: note.excerpt,
    quote: note.anchor.quote,
    markdown: note.markdown,
    updatedAt: note.updatedAt,
    revision: note.revision,
    start: note.anchor.start,
    view: note.anchor.view,
  }));
  const excerpts = await annotationPageExcerpts(db, contentVersion, rows, () => target);
  return annotations.map((note, index) =>
    excerpts[index] === note.excerpt ? note : { ...note, excerpt: excerpts[index] },
  );
}

export function readingAnnotationsChapterQuery(
  db: D1DatabaseSession,
  account: string,
  { book, chapter }: Target,
) {
  return db.prepare(
    `SELECT ${annotationColumns} FROM reading_annotations
     WHERE user_id=? AND book=? AND chapter=? AND deleted=0
     ORDER BY start,id`,
  ).bind(account, book, chapter);
}

export function mapReadingAnnotationRows(rows: readonly AnnotationRow[]): ReadingAnnotation[] {
  return rows.map(toAnnotation);
}

export async function getReadingAnnotations(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  contentVersion?: string,
) {
  const { results } = await readingAnnotationsChapterQuery(db, account, target).all<AnnotationRow>();
  const mapped = mapReadingAnnotationRows(results);
  const annotations = contentVersion
    ? await recoverChapterAnnotationExcerpts(db, contentVersion, target, mapped)
    : mapped;
  return { account, annotations };
}

export async function saveReadingAnnotation(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  data: Record<string, unknown>,
  fail: Fail,
) {
  if (data.account !== account)
    fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
  const operationId = data.operationId;
  if (typeof operationId !== "string" || !uuidPattern.test(operationId)) invalid(fail);
  if (data.action === "create") return create(db, account, target, data, fail);
  if (data.action !== "update" && data.action !== "delete") return invalid(fail);
  const id = data.id;
  if (typeof id !== "string" || !uuidPattern.test(id)) return invalid(fail);
  const revision = data.revision;
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 1)
    return invalid(fail);
  if (data.action === "delete")
    return remove(db, account, target, id, revision, operationId, fail);
  const markdown = data.markdown;
  if (typeof markdown !== "string" || utf8Length(markdown) > annotationMarkdownLimit)
    return invalid(fail);
  return update(db, account, target, id, revision, markdown, readTitle(data.title, fail), operationId, fail);
}
