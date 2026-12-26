import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { unified } from "unified";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import type { Element as HtmlElement, Root as HtmlRoot } from "hast";

import { parseNumberedTranslations, rehypeStudyBlocks } from "../../lib/campus-folds";
import { FAVORITE_CARD_KINDS, FAVORITE_CARD_KIND_LABELS } from "../../lib/favorite-cards";
import { inferCardKind } from "../../lib/favorite-cards-dom";

const here = dirname(fileURLToPath(import.meta.url));
const IELTS_DIR = resolve(here, "../../..", "Knowledge Site", "精选收录", "外刊精读");
const zhFiles = readdirSync(IELTS_DIR)
  .filter((name) => /^\d{2}.*\.zh\.md$/.test(name))
  .sort();

type MdNode = {
  type?: string;
  value?: string;
  depth?: number;
  children?: MdNode[];
};

function normalize(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Collect mdast plain text (strong/emphasis wrappers stripped, escapes resolved). */
function mdText(node?: MdNode): string {
  if (!node) return "";
  if (node.type === "text" || node.type === "inlineCode") return node.value ?? "";
  if (node.type === "break") return " ";
  if (node.type === "image") return node.children ? mdText(node) : "";
  return (node.children ?? []).map(mdText).join("");
}

function sectionNodes(mdast: MdNode, title: string): MdNode[] {
  const children = mdast.children ?? [];
  const start = children.findIndex(
    (node) => node.type === "heading" && node.depth === 2 && normalize(mdText(node)) === title,
  );
  assert.ok(start >= 0, `Missing section ## ${title}`);
  const nodes: MdNode[] = [];
  for (let i = start + 1; i < children.length; i++) {
    const node = children[i];
    if (node.type === "heading" && node.depth === 2) break;
    nodes.push(node);
  }
  return nodes;
}

function isEl(node: unknown): node is HtmlElement {
  return Boolean(node && typeof node === "object" && (node as { type?: string }).type === "element");
}

function classesOf(element: HtmlElement): string[] {
  const value: unknown = element.properties?.className;
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") return value.split(/\s+/).filter(Boolean);
  return [];
}

function directChild(element: HtmlElement, className: string): HtmlElement | undefined {
  return element.children.find(
    (child): child is HtmlElement => isEl(child) && classesOf(child).includes(className),
  );
}

function hastText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const value = node as { type?: string; value?: string; children?: unknown[] };
  if (value.type === "text") return value.value ?? "";
  if (Array.isArray(value.children)) return value.children.map(hastText).join("");
  return "";
}

function normalizedHastText(node: unknown): string {
  return normalize(hastText(node));
}

function collectElements(root: HtmlRoot, predicate: (element: HtmlElement) => boolean): HtmlElement[] {
  const found: HtmlElement[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const current = node as { children?: unknown[] };
    if (isEl(node) && predicate(node)) found.push(node);
    if (Array.isArray(current.children)) current.children.forEach(walk);
  };
  walk(root);
  return found;
}

function paragraphsOfSection(lines: string[]): number[] {
  const blocks = lines.join("\n").split(/\r?\n\s*\r?\n/);
  const numbers: number[] = [];
  for (const block of blocks) {
    const match = /^\[(\d+)\]\s+\S/.exec(block.trim());
    if (match) numbers.push(Number(match[1]));
  }
  return numbers;
}

function linesBetweenHeadings(markdown: string, heading: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === heading);
  assert.ok(start >= 0, `Missing heading ${heading}`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) {
      end = i;
      break;
    }
  }
  return lines.slice(start + 1, end);
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype)
  .use(rehypeStudyBlocks, { profile: "english-news" });

test("all 10 IELTS notes exist and drop the duplicate source line and core-expression summary", () => {
  assert.equal(zhFiles.length, 10, "Expected 10 IELTS .zh.md files");
  for (const file of zhFiles) {
    const markdown = readFileSync(join(IELTS_DIR, file), "utf8");

    // `## 英语原文` starts directly with [1] — no duplicated 来源： line from the page header.
    const originalSection = linesBetweenHeadings(markdown, "## 英语原文");
    assert.equal(
      originalSection.filter((line) => /^来源[:：]/.test(line.trim())).length,
      0,
      `${file}: duplicate 来源 line under 英语原文`,
    );
    assert.equal(/^来源[:：]/m.test(markdown), false, `${file}: stray 来源 line`);
    const firstParagraph = originalSection.find((line) => line.trim() !== "");
    assert.match(firstParagraph ?? "", /^\[1\]\s/, `${file}: 英语原文 should start with [1]`);

    // `## 地道表达` no longer ends with the redundant `> **核心表达**` summary blockquote.
    const expressionSection = linesBetweenHeadings(markdown, "## 地道表达");
    assert.equal(
      expressionSection.filter((line) => /^>\s*\*\*核心表达\*\*/.test(line)).length,
      0,
      `${file}: redundant 核心表达 blockquote remains`,
    );
    assert.equal(/核心表达/.test(markdown), false, `${file}: unexpected 核心表达 reference`);

    // `> **阅读提醒**` under `## 文章脉络` stays intact.
    const outlineSection = linesBetweenHeadings(markdown, "## 文章脉络");
    assert.ok(
      outlineSection.some((line) => /^>\s*\*\*阅读提醒\*\*/.test(line)),
      `${file}: 阅读提醒 should stay under 文章脉络`,
    );
  }
});

test("IELTS paragraph numbers [1]..[N] match paired .translation.md files 1-to-1", () => {
  assert.equal(zhFiles.length, 10);
  for (const file of zhFiles) {
    const markdown = readFileSync(join(IELTS_DIR, file), "utf8");
    const originalSection = linesBetweenHeadings(markdown, "## 英语原文");
    const zhNumbers = paragraphsOfSection(originalSection);
    assert.ok(zhNumbers.length > 0, `${file}: no numbered paragraphs found`);

    const translationPath = join(IELTS_DIR, file.replace(/\.zh\.md$/, ".translation.md"));
    assert.ok(existsSync(translationPath), `${file}: missing translation file`);
    const translations = parseNumberedTranslations(readFileSync(translationPath, "utf8"));
    const translationNumbers = [...translations.keys()].sort((a, b) => a - b);

    assert.deepEqual(zhNumbers, translationNumbers, `${file}: paragraph numbers diverge from translation`);
    assert.deepEqual(
      zhNumbers,
      Array.from({ length: zhNumbers.length }, (_, index) => index + 1),
      `${file}: paragraph numbers should be sequential`,
    );
  }
});

test("IELTS 地道表达 rows and 术语与黑话补充 items become expanded, favoritable knowledge cards", () => {
  assert.equal(zhFiles.length, 10);
  let totalExpressionCards = 0;
  let totalTermCards = 0;

  for (const file of zhFiles) {
    const markdown = readFileSync(join(IELTS_DIR, file), "utf8");
    const mdast = processor.parse(markdown) as unknown as MdNode;

    // --- Expected expressions parsed from the real Markdown table ---
    const expressionSection = sectionNodes(mdast, "地道表达");
    assert.equal(
      expressionSection.filter((node) => node.type === "blockquote").length,
      0,
      `${file}: 地道表达 should not keep a summary blockquote`,
    );
    const expressionTable = expressionSection.find((node) => node.type === "table");
    assert.ok(expressionTable, `${file}: missing 地道表达 table`);
    const tableRows = (expressionTable.children ?? []).filter((node) => node.type === "tableRow");
    assert.ok(tableRows.length >= 2, `${file}: 地道表达 table has no body rows`);
    assert.deepEqual(
      (tableRows[0].children ?? []).map((cell) => normalize(mdText(cell))),
      ["表达", "原文语境", "含义与搭配限制", "语域", "原创例句"],
      `${file}: unexpected 地道表达 table header`,
    );
    const expectedExpressions = tableRows.slice(1).map((row) => {
      const cells = (row.children ?? []).map((cell) => normalize(mdText(cell)));
      assert.equal(cells.length, 5, `${file}: expression row should have 5 cells`);
      const [phrase, context, meaning, register, example] = cells;
      assert.ok(phrase && context && meaning && register && example, `${file}: empty expression cell`);
      return { phrase, context, meaning, register, example };
    });
    assert.ok(
      expectedExpressions.length >= 8,
      `${file}: expected at least 8 expressions, got ${expectedExpressions.length}`,
    );

    // --- Expected terms parsed from the real Markdown bullet list ---
    const termSection = sectionNodes(mdast, "术语与黑话补充");
    const termList = termSection.find((node) => node.type === "list");
    assert.ok(termList, `${file}: missing 术语与黑话补充 list`);
    const termItems = (termList.children ?? []).filter((node) => node.type === "listItem");
    const expectedTerms = termItems.map((item) => {
      const segments = normalize(mdText(item))
        .split(/[｜|]/)
        .map((segment) => segment.trim())
        .filter(Boolean);
      assert.ok(segments.length >= 2, `${file}: term item has no ｜ segments: ${normalize(mdText(item))}`);
      const title = segments[0];
      const entries = segments.slice(1).map((segment) => {
        const match = /^([^：:]{1,16})[：:]\s*(.*)$/.exec(segment);
        assert.ok(match, `${file}: unparsable term segment: ${segment}`);
        return { label: match[1].trim(), value: match[2].trim() };
      });
      const meaning = entries.find((entry) => entry.label === "本文含义")?.value ?? "";
      const transferEntry = entries.find((entry) => /^(?:可否|能否)?迁移到雅思$|^雅思迁移$/.test(entry.label));
      return { title, entries, meaning, transfer: transferEntry?.value };
    });
    assert.ok(expectedTerms.length >= 4, `${file}: expected at least 4 terms, got ${expectedTerms.length}`);

    // --- Render through the real remark/rehype study-blocks pipeline ---
    const hast = processor.runSync(processor.parse(markdown)) as unknown as HtmlRoot;
    const allCards = collectElements(hast, (element) =>
      classesOf(element).includes("ielts-entry-card"),
    );
    const expressionCards = allCards.filter(
      (card) => card.properties?.["data-card-kind"] === "expression",
    );
    const termCards = allCards.filter((card) => card.properties?.["data-card-kind"] === "term");

    totalExpressionCards += expressionCards.length;
    totalTermCards += termCards.length;

    assert.equal(
      expressionCards.length,
      expectedExpressions.length,
      `${file}: every 地道表达 row should become one card`,
    );
    assert.equal(
      termCards.length,
      expectedTerms.length,
      `${file}: every 术语与黑话补充 item should become one card`,
    );
    assert.ok(expressionCards.length >= 8, `${file}: expression card count below 8`);
    assert.ok(termCards.length >= 4, `${file}: term card count below 4`);

    // The raw table/list must be replaced, not duplicated.
    const remainingHeaderTables = collectElements(
      hast,
      (element) => element.tagName === "table" && normalizedHastText(element).includes("原文语境"),
    );
    assert.equal(remainingHeaderTables.length, 0, `${file}: raw 地道表达 table should be replaced by cards`);
    const remainingTermLists = collectElements(
      hast,
      (element) =>
        (element.tagName === "ul" || element.tagName === "ol") &&
        normalizedHastText(element).includes("本文含义"),
    );
    assert.equal(remainingTermLists.length, 0, `${file}: raw 术语与黑话补充 list should be replaced by cards`);

    // Every generated card is expanded (no fold container) and carry a favorite host header.
    for (const card of allCards) {
      assert.equal(
        collectElements(card as unknown as HtmlRoot, (element) =>
          classesOf(element).includes("fold-proof"),
        ).length,
        0,
        `${file}: generated IELTS card must stay expanded`,
      );
      const head = directChild(card, "ielts-entry-card__head");
      assert.ok(head, `${file}: card missing head`);
      assert.ok(classesOf(head).includes("math-item-head"), `${file}: card head needs .math-item-head for favorites`);
      assert.ok(directChild(card, "ielts-entry-card__body"), `${file}: card missing body`);
    }

    // --- Verify each expression card against its table row ---
    expectedExpressions.forEach((expected, index) => {
      const card = expressionCards[index];
      const cardText = normalizedHastText(card);
      const title = String(card.properties?.["data-card-title"] ?? "").trim();
      assert.equal(title, expected.phrase, `${file}: expression #${index + 1} title`);
      assert.ok(title.length > 0, `${file}: expression #${index + 1} has empty title`);
      assert.equal(card.properties?.["data-card-label"], `地道表达 · ${expected.phrase}`);
      assert.equal(
        card.properties?.["data-card-excerpt"],
        `${expected.meaning} · ${expected.example}`,
        `${file}: expression #${index + 1} excerpt`,
      );

      const head = directChild(card, "ielts-entry-card__head");
      assert.ok(head);
      const titleSpan = directChild(head, "ielts-entry-card__title");
      assert.ok(titleSpan, `${file}: expression #${index + 1} missing title span`);
      assert.equal(normalizedHastText(titleSpan), expected.phrase);
      const pill = directChild(head, "ielts-entry-card__pill");
      assert.ok(pill, `${file}: expression #${index + 1} missing register pill`);
      assert.equal(pill.properties?.["data-register"], expected.register);
      assert.equal(normalizedHastText(pill), expected.register);

      const body = directChild(card, "ielts-entry-card__body");
      assert.ok(body);
      const rows = body.children.filter(
        (child): child is HtmlElement => isEl(child) && classesOf(child).includes("ielts-entry-card__row"),
      );
      assert.deepEqual(
        rows.map((row) => normalizedHastText(directChild(row, "ielts-entry-card__key"))),
        ["语境", "释义与搭配", "例句"],
        `${file}: expression #${index + 1} row keys`,
      );
      assert.deepEqual(
        rows.map((row) => normalizedHastText(directChild(row, "ielts-entry-card__val"))),
        [expected.context, expected.meaning, expected.example],
        `${file}: expression #${index + 1} row values`,
      );

      // Zero dropped text: every original cell is readable inside the card.
      for (const piece of [expected.phrase, expected.context, expected.meaning, expected.register, expected.example]) {
        assert.ok(cardText.includes(piece), `${file}: expression #${index + 1} dropped text: ${piece}`);
      }
    });

    // --- Verify each term card against its bullet item ---
    expectedTerms.forEach((expected, index) => {
      const card = termCards[index];
      const cardText = normalizedHastText(card);
      const title = String(card.properties?.["data-card-title"] ?? "").trim();
      assert.equal(title, expected.title, `${file}: term #${index + 1} title`);
      assert.ok(title.length > 0, `${file}: term #${index + 1} has empty title`);
      assert.equal(card.properties?.["data-card-label"], `术语 · ${expected.title}`);
      assert.equal(
        card.properties?.["data-card-excerpt"],
        expected.meaning || expected.entries.map((entry) => entry.value).join(" · ") || expected.title,
        `${file}: term #${index + 1} excerpt`,
      );

      const head = directChild(card, "ielts-entry-card__head");
      assert.ok(head);
      const titleSpan = directChild(head, "ielts-entry-card__title");
      assert.ok(titleSpan, `${file}: term #${index + 1} missing title span`);
      assert.equal(normalizedHastText(titleSpan), expected.title);

      const transfer = expected.transfer;
      const expectedTransfer = transfer === undefined
        ? undefined
        : /^可/.test(transfer)
          ? "yes"
          : /^不可/.test(transfer)
            ? "no"
            : undefined;
      const pill = directChild(head, "ielts-entry-card__pill");
      if (expectedTransfer) {
        assert.ok(pill, `${file}: term #${index + 1} missing transfer pill`);
        assert.equal(pill.properties?.["data-transfer"], expectedTransfer);
        assert.equal(
          normalizedHastText(pill),
          expectedTransfer === "yes" ? "可迁移雅思" : "暂不建议迁移",
        );
      } else {
        assert.equal(pill, undefined, `${file}: term #${index + 1} should not show a transfer pill`);
      }

      const body = directChild(card, "ielts-entry-card__body");
      assert.ok(body);
      const rows = body.children.filter(
        (child): child is HtmlElement => isEl(child) && classesOf(child).includes("ielts-entry-card__row"),
      );
      assert.equal(rows.length, expected.entries.length, `${file}: term #${index + 1} row count`);
      expected.entries.forEach((entry, rowIndex) => {
        const expectedKey = /^(?:可否|能否)?迁移到雅思$|^雅思迁移$/.test(entry.label)
          ? "雅思迁移"
          : entry.label;
        const row = rows[rowIndex];
        assert.equal(
          normalizedHastText(directChild(row, "ielts-entry-card__key")),
          expectedKey,
          `${file}: term #${index + 1} row ${rowIndex + 1} key`,
        );
        assert.equal(
          normalizedHastText(directChild(row, "ielts-entry-card__val")),
          entry.value,
          `${file}: term #${index + 1} row ${rowIndex + 1} value`,
        );
      });

      // Zero dropped text: term name and every segment value stay readable in the card.
      assert.ok(cardText.includes(expected.title), `${file}: term #${index + 1} dropped title`);
      for (const entry of expected.entries) {
        assert.ok(cardText.includes(entry.value), `${file}: term #${index + 1} dropped text: ${entry.value}`);
      }
    });
  }

  assert.ok(totalExpressionCards >= 80, `Expected at least 80 expression cards across 10 articles, got ${totalExpressionCards}`);
  assert.ok(totalTermCards >= 40, `Expected at least 40 term cards across 10 articles, got ${totalTermCards}`);
});

test("term card kind is registered for favorites and inferred from labels", () => {
  assert.ok(FAVORITE_CARD_KINDS.includes("term"));
  assert.deepEqual(FAVORITE_CARD_KIND_LABELS.term, { zh: "术语", en: "Term" });

  const fakeElement = (kind: string | null, label = "") => ({
    getAttribute: (name: string) => (name === "data-card-kind" ? kind : null),
    matches: () => false,
  });
  assert.equal(inferCardKind(fakeElement("term") as never, ""), "term");
  for (const label of ["术语 · produce", "术语", "黑话补充", "Term · produce", "Jargon"]) {
    assert.equal(inferCardKind(fakeElement(null) as never, label), "term", label);
  }
});
