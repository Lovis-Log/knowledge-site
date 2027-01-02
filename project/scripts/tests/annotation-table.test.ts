import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deleteTableColumn,
  deleteTableRow,
  formatCellMarkdownRange,
  insertTableColumn,
  insertTableRow,
  inspectCellFormats,
  parseMarkdownTable,
  sanitizeTableCellMarkdown,
  updateTableCell,
} from "../../lib/annotation-table";

const SAMPLE = [
  "| 概念 | 公式 | 说明 |",
  "| :--- | :---: | ---: |",
  "| 熵 | $S = k\\ln\\Omega$ | 玻尔兹曼 |",
  "| 功 | $W = \\int P\\,dV$ | 准静态 |",
].join("\n");

test("parseMarkdownTable preserves alignments, exact offsets, and escaped pipes", () => {
  const doc = "前文\n\n" + SAMPLE + "\n\n后文";
  const start = doc.indexOf("| 概念");
  const end = start + SAMPLE.length;
  const parsed = parseMarkdownTable(doc, start, end);
  assert.ok(parsed);
  assert.deepEqual(parsed.aligns, ["left", "center", "right"]);
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.rows[1].cells[0].trimmed, "熵");
  assert.equal(doc.slice(parsed.rows[1].cells[1].from, parsed.rows[1].cells[1].to), "$S = k\\ln\\Omega$");

  const withPipe = "| 集合 | 含义 |\n| --- | --- |\n| `a \\| b` | x \\| y |";
  const pipeParsed = parseMarkdownTable(withPipe, 0, withPipe.length);
  assert.ok(pipeParsed);
  assert.equal(pipeParsed.rows[1].cells.length, 2);
  assert.equal(pipeParsed.rows[1].cells[0].trimmed, "`a \\| b`");
  assert.equal(pipeParsed.rows[1].cells[1].trimmed, "x \\| y");
});

test("insertTableRow and deleteTableRow preserve column alignment and valid table structure", () => {
  const added = insertTableRow(SAMPLE, 0, SAMPLE.length, 1);
  assert.ok(added);
  assert.equal(added.focusRow, 2);
  assert.equal(added.insert.split("\n").length, 5);
  assert.match(added.insert, /\| :--- \| :---: \| ---: \|/);

  const removed = deleteTableRow(added.insert, 0, added.insert.length, 2);
  assert.ok(removed);
  assert.equal(removed.insert, SAMPLE);

  // Deleting the only remaining body row clears it instead of breaking GFM table structure.
  const oneBody = "| A | B |\n| --- | --- |\n| 1 | 2 |";
  const cleared = deleteTableRow(oneBody, 0, oneBody.length, 1);
  assert.ok(cleared);
  assert.equal(cleared.insert, "| A | B |\n| --- | --- |\n|  |  |");
  assert.equal(deleteTableRow(oneBody, 0, oneBody.length, 0), null, "header row cannot be deleted");
});

test("insertTableColumn and deleteTableColumn preserve existing data and guard single column", () => {
  const added = insertTableColumn(SAMPLE, 0, SAMPLE.length, 0);
  assert.ok(added);
  assert.equal(added.focusCol, 1);
  assert.match(added.insert.split("\n")[1], /^\| :--- \| --- \| :---: \| ---: \|$/);

  const removed = deleteTableColumn(added.insert, 0, added.insert.length, 1);
  assert.ok(removed);
  assert.equal(removed.insert, SAMPLE);

  const single = "| Only |\n| --- |\n| val |";
  assert.equal(deleteTableColumn(single, 0, single.length, 0), null);
});

test("updateTableCell and sanitizeTableCellMarkdown preserve multiline breaks and math pipes", () => {
  assert.equal(sanitizeTableCellMarkdown("第一行\n第二行"), "第一行<br>第二行");
  assert.equal(sanitizeTableCellMarkdown("a | b"), "a \\| b");
  assert.equal(sanitizeTableCellMarkdown("$|x| + \\|v\\|$"), "$\\vert x\\vert + \\Vert v\\Vert$");

  const updated = updateTableCell(SAMPLE, 0, SAMPLE.length, 1, 2, "第一行\n第二行");
  assert.ok(updated);
  assert.match(updated.insert, /\| 熵 \| \$S = k\\ln\\Omega\$ \| 第一行<br>第二行 \|/);
});

test("formatCellMarkdownRange formats prose and inline math directly inside a cell", () => {
  const cell = "重点：$x + y$ 与 结论";
  const proseStart = cell.indexOf("结论");
  const boldProse = formatCellMarkdownRange(cell, proseStart, proseStart + 2, "bold");
  assert.ok(boldProse);
  assert.equal(boldProse.nextCellMarkdown, "重点：$x + y$ 与 <lm-b>结论</lm-b>");
  assert.deepEqual(inspectCellFormats(boldProse.nextCellMarkdown, boldProse.selectionFrom, boldProse.selectionTo).active, ["bold"]);

  // Toggle bold back off on the same selection.
  const unbold = formatCellMarkdownRange(boldProse.nextCellMarkdown, boldProse.selectionFrom, boldProse.selectionTo, "bold");
  assert.ok(unbold);
  assert.equal(unbold.nextCellMarkdown, cell);

  // Format inline math red inside a table cell.
  const mathStart = cell.indexOf("$x + y$");
  const redMath = formatCellMarkdownRange(cell, mathStart, mathStart + "$x + y$".length, "red");
  assert.ok(redMath);
  assert.match(redMath.nextCellMarkdown, /<lm-r>\$x \+ y\$<\/lm-r>|\\textcolor/);
});

test("typing an unclosed backtick in a cell never swallows neighboring columns", () => {
  const table = "| a | b | c |\n| --- | --- | --- |\n| x | y | z |";
  const step1 = updateTableCell(table, 0, table.length, 1, 0, "`x");
  assert.ok(step1);
  assert.equal(step1.insert, "| a | b | c |\n| --- | --- | --- |\n| `x | y | z |");

  const step2 = updateTableCell(step1.insert, 0, step1.insert.length, 1, 0, "`x1");
  assert.ok(step2);
  assert.equal(step2.insert, "| a | b | c |\n| --- | --- | --- |\n| `x1 | y | z |");
});
