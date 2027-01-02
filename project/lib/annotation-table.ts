import { formatChanges, formatRuns, parseAnnotation, type AnnotationFormat } from "./annotation-format";

export type TableAlign = "left" | "center" | "right" | null;

export interface ParsedTableCell {
  raw: string;
  trimmed: string;
  /** Exact UTF-16 start offset of `trimmed` within the full document. */
  from: number;
  /** Exact UTF-16 end offset of `trimmed` within the full document. */
  to: number;
}

export interface ParsedTableRow {
  lineFrom: number;
  lineTo: number;
  cells: ParsedTableCell[];
}

export interface ParsedMarkdownTable {
  start: number;
  end: number;
  aligns: TableAlign[];
  /** Row 0 is the header row; rows 1..n are body rows. */
  rows: ParsedTableRow[];
}

export interface TableMutationResult {
  from: number;
  to: number;
  insert: string;
  focusRow: number;
  focusCol: number;
}

/**
 * Split one GFM table row into cell slices, keeping escaped pipes (`\|`) and
 * pipes inside inline code spans intact.
 */
function splitTableRow(line: string, lineStart: number): ParsedTableCell[] {
  const cells: ParsedTableCell[] = [];
  let start = 0;
  let end = line.length;
  while (start < end && (line[start] === " " || line[start] === "\t")) start++;
  while (end > start && (line[end - 1] === " " || line[end - 1] === "\t")) end--;
  if (line[start] === "|") start++;
  if (end > start && line[end - 1] === "|") {
    let slashes = 0;
    for (let k = end - 2; k >= start && line[k] === "\\"; k--) slashes++;
    if (slashes % 2 === 0) end--;
  }

  let cellStart = start;
  for (let i = start; i <= end; i++) {
    // GFM splits table rows at every unescaped pipe regardless of backtick state,
    // so an unclosed backtick typed in one cell can never absorb neighboring columns.
    const isSeparator = i === end || (line[i] === "|" && !isEscaped(line, i, cellStart));
    if (!isSeparator) continue;
    const raw = line.slice(cellStart, i);
    const lead = /^[ \t]*/.exec(raw)![0].length;
    const trail = /[ \t]*$/.exec(raw)![0].length;
    const trimmed = raw.slice(lead, raw.length - trail);
    const from = lineStart + cellStart + lead;
    const to = from + trimmed.length;
    cells.push({ raw, trimmed, from, to });
    cellStart = i + 1;
  }
  return cells;
}

function isEscaped(text: string, index: number, floor: number): boolean {
  let slashes = 0;
  for (let i = index - 1; i >= floor && text[i] === "\\"; i--) slashes++;
  return slashes % 2 === 1;
}

function parseAlign(cell: string): TableAlign | undefined {
  const trimmed = cell.trim();
  if (!/^:?-{1,}:?$/.test(trimmed)) return undefined;
  const left = trimmed.startsWith(":");
  const right = trimmed.endsWith(":");
  if (left && right) return "center";
  if (left) return "left";
  if (right) return "right";
  return null;
}

/** Parse a GFM table slice from `source` at `[start, end]`. Returns `null` if malformed. */
export function parseMarkdownTable(source: string, start: number, end: number): ParsedMarkdownTable | null {
  const raw = source.slice(start, end);
  const lines = raw.split("\n");
  if (lines.length < 2) return null;

  const lineOffsets: Array<{ from: number; to: number; text: string }> = [];
  let cursor = start;
  for (const line of lines) {
    const clean = line.endsWith("\r") ? line.slice(0, -1) : line;
    lineOffsets.push({ from: cursor, to: cursor + clean.length, text: clean });
    cursor += line.length + 1;
  }

  const headerCells = splitTableRow(lineOffsets[0].text, lineOffsets[0].from);
  const sepCells = splitTableRow(lineOffsets[1].text, lineOffsets[1].from);
  if (!headerCells.length || sepCells.length < headerCells.length) return null;

  const aligns: TableAlign[] = [];
  for (const sep of sepCells) {
    const align = parseAlign(sep.trimmed);
    if (align === undefined) return null;
    aligns.push(align);
  }

  const colCount = Math.max(headerCells.length, aligns.length);
  while (aligns.length < colCount) aligns.push(null);

  const padRow = (rowCells: ParsedTableCell[], lineTo: number): ParsedTableCell[] => {
    const out = rowCells.slice(0, colCount);
    while (out.length < colCount) {
      out.push({ raw: "", trimmed: "", from: lineTo, to: lineTo });
    }
    return out;
  };

  const rows: ParsedTableRow[] = [
    {
      lineFrom: lineOffsets[0].from,
      lineTo: lineOffsets[0].to,
      cells: padRow(headerCells, lineOffsets[0].to),
    },
  ];
  for (let i = 2; i < lineOffsets.length; i++) {
    const entry = lineOffsets[i];
    if (!entry.text.trim()) continue;
    rows.push({
      lineFrom: entry.from,
      lineTo: entry.to,
      cells: padRow(splitTableRow(entry.text, entry.from), entry.to),
    });
  }

  return { start, end, aligns, rows };
}

/**
 * Sanitize user-edited Markdown for a single GFM table cell:
 * - Newlines become `<br>`
 * - Bare pipes outside inline code & `$...$` become `\|`
 * - Inside `$...$` (outside `\begin{array|tabular}{...}` column specs), `\|` becomes `\Vert` and `|` becomes `\vert`
 */
export function sanitizeTableCellMarkdown(input: string): string {
  const normalized = input.replace(/\r\n?/g, "\n").trim().replace(/\n+/g, "<br>");
  if (!normalized.includes("|")) return normalized;

  let out = "";
  let inCode = 0;
  let inMath = false;
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if (!inMath && ch === "`") {
      let run = 0;
      while (i + run < normalized.length && normalized[i + run] === "`") run++;
      if (inCode === 0) inCode = run;
      else if (inCode === run) inCode = 0;
      out += normalized.slice(i, i + run);
      i += run;
      continue;
    }
    if (inCode === 0 && ch === "$" && !isEscaped(normalized, i, 0)) {
      inMath = !inMath;
      out += ch;
      i++;
      continue;
    }
    if (ch === "|") {
      if (inCode > 0) {
        out += isEscaped(normalized, i, 0) ? "|" : "\\|";
      } else if (inMath) {
        // Keep `\|` inside array/tabular column specs escaped for GFM; convert bare math pipes.
        const escaped = isEscaped(normalized, i, 0);
        const insideArraySpec = /\\begin\{(?:array|tabular)\}(?:\[[^\]]*\])?\s*\{[^}]*$/.test(out);
        if (insideArraySpec) {
          out += escaped ? "|" : "\\|";
        } else if (escaped) {
          out = out.slice(0, -1) + "\\Vert";
          if (/[A-Za-z]/.test(normalized[i + 1] ?? "")) out += " ";
        } else {
          out += "\\vert";
          if (/[A-Za-z]/.test(normalized[i + 1] ?? "")) out += " ";
        }
      } else {
        out += isEscaped(normalized, i, 0) ? "|" : "\\|";
      }
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function alignToken(align: TableAlign): string {
  if (align === "center") return ":---:";
  if (align === "left") return ":---";
  if (align === "right") return "---:";
  return "---";
}

export function serializeMarkdownTable(aligns: readonly TableAlign[], rows: readonly (readonly string[])[]): string {
  const cols = Math.max(1, aligns.length, ...rows.map((r) => r.length));
  const normAligns = Array.from({ length: cols }, (_, i) => aligns[i] ?? null);
  const formatRow = (cells: readonly string[]) =>
    `| ${Array.from({ length: cols }, (_, i) => cells[i] ?? "").join(" | ")} |`;

  const header = rows[0] ?? Array.from({ length: cols }, () => "");
  const sep = `| ${normAligns.map(alignToken).join(" | ")} |`;
  const body = rows.slice(1).map(formatRow);
  return [formatRow(header), sep, ...body].join("\n");
}

function matrixOf(table: ParsedMarkdownTable): string[][] {
  return table.rows.map((row) => row.cells.map((cell) => cell.trimmed));
}

export function updateTableCell(
  source: string,
  tableStart: number,
  tableEnd: number,
  rowIndex: number,
  colIndex: number,
  nextCellMarkdown: string,
): TableMutationResult | null {
  const parsed = parseMarkdownTable(source, tableStart, tableEnd);
  if (!parsed || rowIndex < 0 || rowIndex >= parsed.rows.length) return null;
  if (colIndex < 0 || colIndex >= parsed.aligns.length) return null;
  const rows = matrixOf(parsed);
  rows[rowIndex][colIndex] = sanitizeTableCellMarkdown(nextCellMarkdown);
  return {
    from: parsed.start,
    to: parsed.end,
    insert: serializeMarkdownTable(parsed.aligns, rows),
    focusRow: rowIndex,
    focusCol: colIndex,
  };
}

export function insertTableRow(
  source: string,
  tableStart: number,
  tableEnd: number,
  afterRowIndex: number,
): TableMutationResult | null {
  const parsed = parseMarkdownTable(source, tableStart, tableEnd);
  if (!parsed) return null;
  const rows = matrixOf(parsed);
  const insertAt = Math.max(1, Math.min(rows.length, afterRowIndex + 1));
  const emptyRow = Array.from({ length: parsed.aligns.length }, () => "");
  rows.splice(insertAt, 0, emptyRow);
  return {
    from: parsed.start,
    to: parsed.end,
    insert: serializeMarkdownTable(parsed.aligns, rows),
    focusRow: insertAt,
    focusCol: 0,
  };
}

export function deleteTableRow(
  source: string,
  tableStart: number,
  tableEnd: number,
  rowIndex: number,
): TableMutationResult | null {
  const parsed = parseMarkdownTable(source, tableStart, tableEnd);
  if (!parsed || rowIndex < 1 || rowIndex >= parsed.rows.length) return null;
  const rows = matrixOf(parsed);
  if (rows.length <= 2) {
    // Keep at least one body row so the Markdown table stays valid; clear its contents.
    rows[1] = Array.from({ length: parsed.aligns.length }, () => "");
    return {
      from: parsed.start,
      to: parsed.end,
      insert: serializeMarkdownTable(parsed.aligns, rows),
      focusRow: 1,
      focusCol: 0,
    };
  }
  rows.splice(rowIndex, 1);
  return {
    from: parsed.start,
    to: parsed.end,
    insert: serializeMarkdownTable(parsed.aligns, rows),
    focusRow: Math.min(rowIndex, rows.length - 1),
    focusCol: 0,
  };
}

export function insertTableColumn(
  source: string,
  tableStart: number,
  tableEnd: number,
  afterColIndex: number,
): TableMutationResult | null {
  const parsed = parseMarkdownTable(source, tableStart, tableEnd);
  if (!parsed) return null;
  const insertAt = Math.max(0, Math.min(parsed.aligns.length, afterColIndex + 1));
  const aligns = [...parsed.aligns];
  aligns.splice(insertAt, 0, null);
  const rows = matrixOf(parsed).map((row) => {
    const next = [...row];
    next.splice(insertAt, 0, "");
    return next;
  });
  return {
    from: parsed.start,
    to: parsed.end,
    insert: serializeMarkdownTable(aligns, rows),
    focusRow: 0,
    focusCol: insertAt,
  };
}

export function deleteTableColumn(
  source: string,
  tableStart: number,
  tableEnd: number,
  colIndex: number,
): TableMutationResult | null {
  const parsed = parseMarkdownTable(source, tableStart, tableEnd);
  if (!parsed || parsed.aligns.length <= 1) return null;
  if (colIndex < 0 || colIndex >= parsed.aligns.length) return null;
  const aligns = [...parsed.aligns];
  aligns.splice(colIndex, 1);
  const rows = matrixOf(parsed).map((row) => {
    const next = [...row];
    next.splice(colIndex, 1);
    return next;
  });
  return {
    from: parsed.start,
    to: parsed.end,
    insert: serializeMarkdownTable(aligns, rows),
    focusRow: 0,
    focusCol: Math.min(colIndex, aligns.length - 1),
  };
}

export interface CellFormatPlan {
  nextCellMarkdown: string;
  selectionFrom: number;
  selectionTo: number;
  active: AnnotationFormat[];
}

/**
 * Inspect active formatting flags (`large` / `bold` / `red`) for a selection
 * inside a single table cell's Markdown text.
 */
export function inspectCellFormats(
  cellMarkdown: string,
  selFrom: number,
  selTo: number,
): { hasRuns: boolean; active: AnnotationFormat[] } {
  const from = Math.max(0, Math.min(cellMarkdown.length, Math.min(selFrom, selTo)));
  const to = Math.max(0, Math.min(cellMarkdown.length, Math.max(selFrom, selTo)));
  if (from >= to) return { hasRuns: false, active: [] };
  const tree = parseAnnotation(cellMarkdown);
  const runs = formatRuns(tree, cellMarkdown, from, to);
  if (!runs.length) return { hasRuns: false, active: [] };
  const all: AnnotationFormat[] = ["large", "bold", "red"];
  const active = all.filter((name) => runs.every((run) => run.flags.includes(name[0])));
  return { hasRuns: true, active };
}

/**
 * Toggle `large` / `bold` / `red` on a local `[selFrom, selTo]` range inside a
 * table cell's Markdown, reusing the exact annotation formatter (including
 * inline math formatting) without reverting the table to raw Markdown source.
 */
export function formatCellMarkdownRange(
  cellMarkdown: string,
  selFrom: number,
  selTo: number,
  format: AnnotationFormat,
): CellFormatPlan | null {
  const from = Math.max(0, Math.min(cellMarkdown.length, Math.min(selFrom, selTo)));
  const to = Math.max(0, Math.min(cellMarkdown.length, Math.max(selFrom, selTo)));
  if (from >= to) return null;

  const tree = parseAnnotation(cellMarkdown);
  const runs = formatRuns(tree, cellMarkdown, from, to);
  if (!runs.length) return null;

  const changes = formatChanges(cellMarkdown, runs, format);
  if (!changes.length) return null;

  let next = "";
  let cursor = 0;
  for (const change of changes) {
    next += cellMarkdown.slice(cursor, change.from) + change.insert;
    cursor = change.to;
  }
  next += cellMarkdown.slice(cursor);

  const first = changes[0];
  const last = changes[changes.length - 1];
  let shift = 0;
  for (let i = 0; i < changes.length - 1; i++) {
    shift += changes[i].insert.length - (changes[i].to - changes[i].from);
  }
  const selectionFrom = Math.max(0, Math.min(next.length, first.from + first.inner));
  const selectionTo = Math.max(
    selectionFrom,
    Math.min(next.length, last.from + shift + last.inner + last.length),
  );
  const { active } = inspectCellFormats(next, selectionFrom, selectionTo);
  return { nextCellMarkdown: next, selectionFrom, selectionTo, active };
}
