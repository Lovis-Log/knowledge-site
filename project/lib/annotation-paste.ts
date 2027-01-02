import { displayMathMarkdown } from "./reading-math-copy";

/**
 * Turn pasted content into annotation Markdown.
 *
 * AI replies arrive as plain text with `\(...\)` / `\[...\]` math, while a
 * rendered page arrives as HTML whose code lives in `<pre><code>` and whose
 * KaTeX output carries both a MathML layer and a duplicated visual layer.
 * This module rebuilds a small, predictable subset of Markdown from that HTML
 * — fenced code, `$...$` / `$$...$$` math, paragraphs, lists and emphasis —
 * and falls back to the plain text whenever the HTML has no structure worth
 * trusting. It never fetches resources and never emits raw HTML.
 */

const fenceOpen = /^\s{0,3}(`{3,}|~{3,})/;
const languageClass = /(?:^|\s)language-([\w+#.-]+)/;
const markdownFence = /^[ \t]*(?:`{3,}|~{3,})/m;
const richHtml = /<(?:pre|code|math|li|ul|ol|h[1-6]|blockquote|table|strong|b|em|i|details)\b/i;
const mathHtml = /class=["'][^"']*\b(?:katex|msupsub|mfrac|MathJax|math-inline|math-block)\b|data-(?:tex|latex|math|mathml)=|<(?:annotation|mjx-container|m:omath|sup|sub)\b|type=["']math\/tex/i;
const skipTags = new Set(["script", "style", "head", "title", "meta", "link", "template",
  "noscript", "svg", "button", "input", "textarea", "select", "option"]);
const blockTags = new Set(["div", "section", "article", "main", "header", "footer", "figure",
  "figcaption", "aside", "nav", "table", "thead", "tbody", "tfoot", "dl", "dt", "dd", "details",
  "summary", "address", "form", "fieldset"]);

function normalizeNewlines(value: string) {
  return value.replace(/\r\n?/g, "\n");
}

function collapseWhitespace(value: string) {
  // HTML collapses ASCII whitespace but keeps non-breaking spaces intact.
  return value.replace(/[ \t\n\r\f\v]+/g, " ");
}

function longestRun(value: string) {
  return (value.match(/`+/g) ?? []).reduce((size, run) => Math.max(size, run.length), 0);
}

/** A paste is rebuilt from HTML only when that HTML can carry structure. */
function useHtml(text: string, html: string) {
  if (!html.trim() || markdownFence.test(text)) return false;
  return !text || /<p>\s*\$\$\s*<\/p>/i.test(html) || richHtml.test(html) || mathHtml.test(html);
}

export function annotationPaste(plain: string, html: string): string {
  const text = normalizeNewlines(plain ?? "");
  if (typeof document !== "undefined" && useHtml(text, html)) {
    try {
      // Template contents stay inert, including remote images and frames.
      const template = document.createElement("template");
      template.innerHTML = html;
      const fragment = template.content;
      // Copying from the annotation CodeMirror editor with rendered KaTeX/widgets
      // wraps every line in `<div class="cm-line">`, while CM already writes exact
      // Markdown source into `text/plain`. Prefer `text` so line breaks never double.
      if (text.trim() && fragment.querySelector(".cm-line, .cm-content")) {
        const hasPlainMath = /\\[([]/.test(text) || /^[ \t]*\$\$/m.test(text);
        return hasPlainMath ? finish(convertMath(text)) : text;
      }
      // Some browsers keep just the sibling .base spans when copying part
      // of an equation. Group those fragments without swallowing prose.
      for (const base of fragment.querySelectorAll(".base")) {
        if (base.closest(".katex-html, .katex") || !base.querySelector(".mord, .mrel, .mfrac")) continue;
        const group = document.createElement("span");
        group.className = "katex-html";
        base.before(group);
        while (group.nextElementSibling?.matches(".base")) group.append(group.nextElementSibling);
      }
      for (const node of fragment.querySelectorAll('script[type^="math/tex"]')) {
        const tex = node.textContent?.trim();
        if (!tex) continue;
        const formula = document.createElement("span");
        formula.dataset.tex = tex;
        if (node.getAttribute("type")?.includes("display")) formula.className = "katex-display";
        if (node.previousElementSibling?.matches(".MathJax, .MathJax_Display, mjx-container"))
          node.previousElementSibling.remove();
        node.replaceWith(formula);
      }
      const markdown = finish(convertMath(serializeChildren(template.content)));
      if (markdown) return markdown;
    } catch { /* Malformed or deeply nested clipboard HTML. */ }
  }
  const hasPlainMath = /\\[([]/.test(text) || /^[ \t]*\$\$/m.test(text);
  return hasPlainMath ? finish(convertMath(text)) : text;
}

/* ------------------------------------------------------------------ blocks */

function block(value: string, cell = false) {
  const content = value.trim();
  if (!content) return "";
  return cell ? content : `\n\n${content}\n\n`;
}

function indent(value: string, size: number) {
  const pad = " ".repeat(size);
  return value.split("\n").map((line) => (line ? `${pad}${line}` : line)).join("\n");
}

function wrap(marker: string, value: string) {
  const lead = /^[ \t]*/.exec(value)?.[0] ?? "";
  const trail = /[ \t]*$/.exec(value)?.[0] ?? "";
  const content = value.trim();
  if (!content) return "";
  if (content.startsWith(marker) && content.endsWith(marker) && content.length > marker.length * 2) {
    return `${lead}${content}${trail}`;
  }
  return `${lead}${marker}${content}${marker}${trail}`;
}

function codeLanguage(pre: Element, code: Element | null) {
  for (const element of [code, pre]) {
    if (!element) continue;
    const name = languageClass.exec(element.getAttribute("class") ?? "")?.[1] ??
      element.getAttribute("data-language") ?? "";
    const clean = name.trim().toLowerCase();
    if (/^[a-z0-9+#.-]{1,20}$/.test(clean)) return clean;
  }
  return "";
}

/* ----------------------------------------------------------------- tables */

/** Escape literal pipes so GFM does not read them as cell boundaries. */
function escapeTextPipes(value: string) {
  // An odd backslash run before a pipe would otherwise split the cell.
  return value.replace(/(\\*)\|/g, (_, slashes: string) => "\\".repeat(slashes.length * 2 + 1) + "|");
}

function escapeCodePipes(source: string) {
  return source.replace(/\|/g, "\\|");
}

function hasOddPipeEscape(source: string) {
  let slashes = 0;
  for (const char of source) {
    if (char === "\\") { slashes++; continue; }
    if (char === "|" && slashes % 2 === 1) return true;
    slashes = 0;
  }
  return false;
}

function renderCellCode(source: string) {
  if (!source) return "";
  if (!hasOddPipeEscape(source)) return inlineCodeSource(escapeCodePipes(source));
  // A pipe after an odd backslash run cannot carry the extra escape. Keep
  // those pipes as escaped text between the code spans instead.
  let result = "";
  let start = 0;
  let slashes = 0;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (char === "\\") { slashes++; continue; }
    if (char === "|" && slashes % 2 === 1) {
      result += inlineCodeSource(escapeCodePipes(source.slice(start, index))) + "\\|";
      start = index + 1;
    }
    slashes = 0;
  }
  return result + inlineCodeSource(escapeCodePipes(source.slice(start)));
}

/**
 * GFM splits table rows at every pipe, even inside `$...$`. Keep TeX's meaning:
 * `\|` is the double-bar command and a bare `|` is `\vert`. Array column specs
 * are the one place where TeX needs a literal pipe, so those are escaped for
 * GFM and restored while parsing the math node.
 */
const arraySpecPattern = /\\begin\{(?:array|tabular)\}(?:\[[^\]]*\])?\s*\{[^}]*\}/g;

function cellMathPipes(tex: string) {
  let result = "";
  for (let index = 0; index < tex.length; index++) {
    const char = tex[index];
    if (char !== "|") { result += char; continue; }
    let slashes = 0;
    for (let cursor = result.length - 1; cursor >= 0 && result[cursor] === "\\"; cursor--) slashes++;
    result = slashes % 2 ? result.slice(0, -1) + "\\Vert" : result + "\\vert";
    if (/[A-Za-z]/.test(tex[index + 1] ?? "")) result += " ";
  }
  return result;
}

function cellMath(tex: string) {
  let result = "";
  let last = 0;
  for (const match of tex.matchAll(arraySpecPattern)) {
    const start = match.index ?? 0;
    result += cellMathPipes(tex.slice(last, start));
    const full = match[0];
    const open = full.lastIndexOf("{");
    result += full.slice(0, open + 1) + full.slice(open + 1).replace(/\\?\|/g, "\\|");
    last = start + full.length;
  }
  result += cellMathPipes(tex.slice(last));
  return result;
}

type CellValue = { text: string; align: "" | "left" | "center" | "right" };

const cellBlockTags = new Set(["p", "div", "section", "article", "header", "footer", "figure",
  "figcaption", "aside", "nav", "dl", "dt", "dd", "details", "summary", "address", "form",
  "fieldset", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "ul", "ol", "pre"]);

/** Flatten a table cell to one line while keeping its inline Markdown. */
function serializeCellContainer(element: Element): string {
  const parts: string[] = [];
  let inline = "";
  const flush = () => {
    const content = inline.replace(/[ \t\n\r\f\v]+/g, " ").trim();
    if (content) parts.push(content);
    inline = "";
  };
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === 1 && cellBlockTags.has((child as Element).tagName.toLowerCase())) {
      flush();
      const value = serializeNode(child, true).trim();
      if (value) parts.push(value);
      continue;
    }
    inline += serializeNode(child, true);
  }
  flush();
  return parts.join("<br>");
}

function cellAlign(element: Element): CellValue["align"] {
  const raw = (element.getAttribute("align") ??
    /text-align\s*:\s*(left|center|right)/i.exec(element.getAttribute("style") ?? "")?.[1] ?? "").toLowerCase();
  return raw === "left" || raw === "center" || raw === "right" ? raw : "";
}

function tableRows(table: Element) {
  const rows: Element[] = [];
  const visit = (parent: Element) => {
    for (const child of Array.from(parent.children)) {
      const tag = child.tagName.toLowerCase();
      if (tag === "tr") rows.push(child);
      else if (tag === "thead" || tag === "tbody" || tag === "tfoot") visit(child);
    }
  };
  visit(table);
  return rows;
}

function renderTable(element: Element, cell = false) {
  const grid: CellValue[][] = [];
  // Markdown has no merged cells. Keep the top-left value and fill the
  // other positions with blanks so later rows keep their column headers.
  const rows = tableRows(element);
  const occupiedUntil: number[] = [];
  for (const [index, row] of rows.entries()) {
    const values: CellValue[] = [];
    const skipSpans = () => {
      while (occupiedUntil[values.length] > index) values.push({ text: "", align: "" });
    };
    for (const child of Array.from(row.children)) {
      const tag = child.tagName.toLowerCase();
      if (tag !== "td" && tag !== "th") continue;
      skipSpans();
      const colspan = Math.min(50, Math.max(1, Number.parseInt(child.getAttribute("colspan") ?? "1", 10) || 1));
      const rowspan = Number.parseInt(child.getAttribute("rowspan") ?? "1", 10);
      const end = rowspan === 0 ? rows.length : index + Math.max(1, rowspan || 1);
      const text = serializeCellContainer(child).replace(/\n+/g, "<br>").trim();
      for (let col = 0; col < colspan; col++) {
        occupiedUntil[values.length] = end;
        values.push({ text: col ? "" : text, align: cellAlign(child) });
      }
    }
    skipSpans();
    if (values.length) grid.push(values);
  }
  if (!grid.length) return "";
  if (cell) return grid.map((row) => row.map((item) => item.text).join(" / ")).join("<br>");

  const columns = Math.max(...grid.map((row) => row.length));
  for (const row of grid) while (row.length < columns) row.push({ text: "", align: "" });
  const header = grid[0];
  const line = (row: CellValue[]) => `| ${row.map((item) => item.text).join(" | ")} |`;
  const aligns = header.map((item, index) => item.align || grid.find((row) => row[index]?.align)?.[index].align || "");
  const separator = `| ${aligns.map((align) => align === "center" ? ":---:"
    : align === "right" ? "---:" : align === "left" ? ":---" : "---").join(" | ")} |`;
  return [line(header), separator, ...grid.slice(1).map(line)].join("\n");
}

function renderCode(pre: Element, cell = false) {
  const code = pre.querySelector("code");
  const source = normalizeNewlines((code ?? pre).textContent ?? "").replace(/^\n+/, "").replace(/\n+$/, "");
  if (!source.trim()) return "";
  if (cell) return source.split("\n").map((line) => line.trim() ? renderCellCode(line.trim()) : "").join("<br>");
  const fence = "`".repeat(Math.max(3, longestRun(source) + 1));
  return `${fence}${codeLanguage(pre, code)}\n${source}\n${fence}`;
}

function inlineCodeSource(source: string) {
  if (!source) return "";
  const fence = "`".repeat(Math.max(1, longestRun(source) + 1));
  const padded = source.startsWith("`") || source.endsWith("`") || source.startsWith(" ") || source.endsWith(" ");
  return padded ? `${fence} ${source} ${fence}` : `${fence}${source}${fence}`;
}

function renderInlineCode(element: Element, cell = false) {
  let source = normalizeNewlines(element.textContent ?? "");
  if (cell) return renderCellCode(source.replace(/\s*\n\s*/g, " "));
  return inlineCodeSource(source);
}

function renderList(element: Element, cell = false) {
  const ordered = element.tagName.toLowerCase() === "ol";
  const start = ordered ? Math.max(1, Number.parseInt(element.getAttribute("start") ?? "1", 10) || 1) : 1;
  const items = Array.from(element.children).filter((child) => child.tagName.toLowerCase() === "li");
  if (!items.length) return serializeChildren(element, cell).trim();
  if (cell) return items.map((item, index) => {
    const marker = ordered ? `${start + index}. ` : "- ";
    const body = serializeCellContainer(item);
    return body ? marker + body : "";
  }).filter(Boolean).join("<br>");
  return items.map((item, index) => {
    const marker = ordered ? `${start + index}. ` : "- ";
    let body = "";
    let nested = "";
    for (const child of Array.from(item.childNodes)) {
      if (child.nodeType === 1) {
        const tag = (child as Element).tagName.toLowerCase();
        if (tag === "ul" || tag === "ol") {
          nested += `\n${indent(renderList(child as Element), marker.length)}`;
          continue;
        }
      }
      body += serializeNode(child, cell);
    }
    return marker + body.trim().replace(/\n{3,}/g, "\n\n").replace(/\n/g, `\n${" ".repeat(marker.length)}`) + nested;
  }).join("\n");
}

/* -------------------------------------------------------------------- math */

function isMathUnit(element: Element) {
  const tag = element.tagName.toLowerCase();
  return tag === "math" || tag === "mjx-container" || tag === "m:omath" || element.hasAttribute("data-mathml") ||
    (tag === "annotation" && /tex/i.test(element.getAttribute("encoding") ?? "")) ||
    element.classList.contains("katex") ||
    element.classList.contains("katex-display") || element.classList.contains("katex-mathml") ||
    element.classList.contains("katex-html") || element.classList.contains("math-inline") ||
    element.classList.contains("math-block") || element.hasAttribute("data-tex") ||
    element.hasAttribute("data-latex") || element.hasAttribute("data-math");
}

function isDisplayMath(element: Element) {
  if (element.classList.contains("katex-display") || element.classList.contains("math-block")) return true;
  if (["true", "block"].includes(element.getAttribute("display") ?? "")) return true;
  return Boolean(element.closest(".katex-display, .math-block"));
}

/** TeX kept beside the rendering: an annotation or a `data-tex`/`data-math` holder. */
function mathSource(element: Element) {
  if (element.localName === "annotation") return element.textContent?.trim();
  const annotation = Array.from(element.querySelectorAll("annotation"))
    .find((item) => /tex/i.test(item.getAttribute("encoding") ?? ""));
  const holder = element.hasAttribute("data-tex") || element.hasAttribute("data-latex") || element.hasAttribute("data-math")
    ? element : element.closest("[data-tex],[data-latex],[data-math]");
  return normalizeNewlines(annotation?.textContent ?? holder?.getAttribute("data-tex") ??
    holder?.getAttribute("data-latex") ?? holder?.getAttribute("data-math") ?? "").trim();
}

/*
 * A clipboard copy may lose the `.katex` wrapper or the MathML layer and
 * leave only the visual layer: `.base`, `.mord`, `.msupsub`, `.mfrac`. Its
 * glyphs are then read back into TeX — scripts from the vlist positions —
 * instead of being flattened into one broken line per glyph. When the layout
 * carries no confident structure the text stays compact and unwrapped.
 */
type Rebuild = { text: string; structured: boolean };

/** KaTeX raises superscripts higher; scripts below this em offset are subscripts. */
const supScriptTop = -2.8;

function rowTop(row: Element) {
  const match = /top:\s*(-?[\d.]+)em/.exec(row.getAttribute("style") ?? "");
  return match ? Number.parseFloat(match[1]) : Number.NaN;
}

/** The positioned cells of a KaTeX vlist: script or fraction rows. */
function vlistRows(element: Element) {
  const list = element.querySelector(".vlist-t .vlist");
  if (!list) return [];
  return Array.from(list.children).filter((child) => child.tagName.toLowerCase() === "span" &&
    /top:/.test(child.getAttribute("style") ?? "") &&
    Boolean(collapseWhitespace(child.textContent ?? "").trim()));
}

function scripted(marker: string, body: string) {
  return body.length === 1 && /[0-9A-Za-z]/.test(body) ? `${marker}${body}` : `${marker}{${body}}`;
}

function visualScripts(element: Element, state: Rebuild) {
  const rows = vlistRows(element);
  const tops = rows.map(rowTop);
  if (rows.length === 1 && !Number.isNaN(tops[0])) {
    const body = visualText(rows[0], state);
    if (!body) return "";
    state.structured = true;
    return scripted(tops[0] < supScriptTop ? "^" : "_", body);
  }
  if (rows.length === 2 && !Number.isNaN(tops[0]) && !Number.isNaN(tops[1])) {
    const [upper, lower] = tops[0] < tops[1] ? [rows[0], rows[1]] : [rows[1], rows[0]];
    const sup = visualText(upper, state);
    const sub = visualText(lower, state);
    if (!sup || !sub) return "";
    state.structured = true;
    return `${scripted("_", sub)}${scripted("^", sup)}`;
  }
  return "";
}

function visualFraction(element: Element, state: Rebuild) {
  const rows = vlistRows(element);
  if (rows.length !== 2) return "";
  const tops = rows.map(rowTop);
  if (Number.isNaN(tops[0]) || Number.isNaN(tops[1])) return "";
  const [upper, lower] = tops[0] < tops[1] ? rows : [rows[1], rows[0]];
  const numerator = visualText(upper, state);
  const denominator = visualText(lower, state);
  if (!numerator || !denominator) return "";
  state.structured = true;
  return `\\frac{${numerator}}{${denominator}}`;
}

const blankMathClass = new Set(["strut", "pstrut", "vlist-s", "frac-line"]);

function visualText(node: Node, state: Rebuild): string {
  if (node.nodeType === 3) return collapseWhitespace(node.nodeValue ?? "").trim();
  if (node.nodeType !== 1) return "";
  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  if (skipTags.has(tag) || tag === "br" || element.classList.contains("msupsub")) return "";
  for (const name of blankMathClass) if (element.classList.contains(name)) return "";
  if (element.classList.contains("mfrac")) {
    const fraction = visualFraction(element, state);
    if (fraction) return fraction;
  }
  let text = "";
  for (const child of Array.from(element.childNodes)) {
    text += child.nodeType === 1 && (child as Element).classList.contains("msupsub")
      ? visualScripts(child as Element, state) || (child.textContent ?? "").replace(/[\s\u200b]/g, "") : visualText(child, state);
  }
  return text;
}

// Standard MathML and MathJax's accessibility layer are often all that
// survives a copy from a document viewer. Preserve the explicit structure.
function mathML(element: Element): string {
  // tagName retains Office's m: prefix even in namespace-aware parsers.
  const tag = element.tagName.toLowerCase();
  if (tag === "annotation" || tag === "annotation-xml" || skipTags.has(tag) || /^(m|w):\w*pr$/.test(tag)) return "";
  if (!element.children.length) return (element.textContent ?? "").trim().replace(/−/g, "-");
  const parts = Array.from(element.children, mathML).filter(Boolean);
  if (!parts.length) return "";
  const [base, a, b] = parts;
  if (tag === "msub" || tag === "m:ssub") return base + scripted("_", a ?? "");
  if (tag === "msup" || tag === "m:ssup") return base + scripted("^", a ?? "");
  if (tag === "msubsup" || tag === "m:ssubsup") return base + scripted("_", a ?? "") + scripted("^", b ?? "");
  if (tag === "mfrac" || tag === "m:f") return `\\frac{${base}}{${a ?? ""}}`;
  if (tag === "m:rad") return a ? `\\sqrt[${base}]{${a}}` : `\\sqrt{${base}}`;
  if (tag === "msqrt") return `\\sqrt{${parts.join("")}}`;
  if (tag === "mroot") return `\\sqrt[${a}]{${base}}`;
  if (tag === "mtable") return "\\begin{matrix}" + parts.join("\\\\") + "\\end{matrix}";
  if (tag === "mtr") return parts.join("&");
  if (tag === "semantics") return base;
  return parts.join("");
}

/**
 * KaTeX renders the formula twice: a MathML layer that carries the source TeX
 * in `<annotation>` and an aria-hidden visual layer with the same glyphs. Read
 * the annotation once and skip both layers, so no character is duplicated.
 * Without a source the visual layer is rebuilt, then flattened if unsure.
 */
function renderMath(element: Element, cell = false) {
  let math: Element | null = ["math", "m:omath"].includes(element.tagName.toLowerCase()) ? element : element.querySelector("math");
  const embedded = element.getAttribute("data-mathml");
  if (!math && embedded) {
    const template = document.createElement("template");
    template.innerHTML = embedded;
    math = template.content.querySelector("math");
  }
  const tex = mathSource(element) || (math ? mathML(math) : "");
  const display = isDisplayMath(element);
  if (tex) {
    if (cell) return `$${cellMath(tex)}$`;
    return display ? block(displayMathMarkdown(tex)) : `$${tex}$`;
  }
  const visual = element.classList.contains("katex-html")
    ? element : element.querySelector(".katex-html");
  if (visual) {
    const state: Rebuild = { text: "", structured: false };
    state.text = visualText(visual, state);
    if (state.text) {
      if (cell) return state.structured ? `$${cellMath(state.text)}$` : escapeTextPipes(state.text);
      if (state.structured) return display ? block(displayMathMarkdown(state.text)) : `$${state.text}$`;
      return display ? block(state.text) : state.text;
    }
  }
  const mathml = element.tagName.toLowerCase() === "math" ? element : element.querySelector("math, .katex-mathml");
  const fallback = collapseWhitespace((mathml ?? element).textContent ?? "").trim();
  if (cell) return escapeTextPipes(fallback);
  return display ? block(fallback) : fallback;
}

/** Convert AI-style delimiters outside fences and inline code. */
function convertMath(text: string) {
  const lines = text.split("\n");
  const output: string[] = [];
  let chunk: string[] = [];
  let fence: { char: string; size: number } | undefined;

  const flush = () => {
    if (!chunk.length) return;
    output.push(convertMathInline(chunk.join("\n")));
    chunk = [];
  };

  for (const line of lines) {
    const opening = fenceOpen.exec(line);
    if (fence) {
      output.push(line);
      if (opening && opening[1][0] === fence.char && opening[1].length >= fence.size &&
          !line.slice(opening[0].length).trim()) fence = undefined;
      continue;
    }
    if (opening) {
      flush();
      fence = { char: opening[1][0], size: opening[1].length };
      output.push(line);
      continue;
    }
    chunk.push(line);
  }
  flush();
  return output.join("\n");
}

function convertMathInline(text: string) {
  let result = "";
  let index = 0;
  while (index < text.length) {
    if (text[index] !== "`") {
      let next = text.indexOf("`", index);
      if (next < 0) next = text.length;
      result += convertDelimiters(text.slice(index, next));
      index = next;
      continue;
    }
    let end = index;
    while (text[end] === "`") end++;
    const ticks = text.slice(index, end);
    // The closing run must be the same length as the opening run.
    let close = -1;
    for (let cursor = text.indexOf("`", end); cursor >= 0; cursor = text.indexOf("`", cursor + 1)) {
      let runEnd = cursor;
      while (text[runEnd] === "`") runEnd++;
      if (runEnd - cursor === ticks.length) { close = cursor; break; }
      cursor = runEnd - 1;
    }
    if (close < 0) {
      result += ticks;
      index = end;
      continue;
    }
    // A code span is copied verbatim, delimiters and all.
    result += text.slice(index, close + ticks.length);
    index = close + ticks.length;
  }
  return result;
}

function isTableRowLine(line: string) {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length >= 3;
}

function convertDelimitersInTableRow(line: string) {
  return line
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, body: string) => `$${cellMath(body.trim())}$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, body: string) => `$${cellMath(body.trim())}$`);
}

function convertDelimiters(text: string) {
  // Handle Markdown table rows without breaking columns or inserting newlines.
  const lines = text.split("\n");
  const normalized: string[] = [];
  let proseBuf: string[] = [];

  const flushProse = () => {
    if (!proseBuf.length) return;
    let blockText = proseBuf.join("\n");
    blockText = blockText
      // Some clipboard HTML puts the two fences and the body in separate paragraphs.
      .replace(/^([ \t]*)\$\$[ \t]*\n((?:(?![ \t]*\$\$).*\n)+?)[ \t]*\$\$[ \t]*$/gm,
        (raw, lead: string, body: string) => body.trim() ? lead + displayMathMarkdown(body) : raw)
      .replace(/^([ \t]*(?:>[ \t]*)*(?:(?:[-+*]|\d+[.)])[ \t]+)?)\\\[([^\n]+?)\\\][ \t]*$/gm,
        (_, prefix: string, body: string) => prefix + displayMathMarkdown(body))
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, body: string) => "\n\n" + displayMathMarkdown(body) + "\n\n")
      .replace(/\\\(([\s\S]+?)\\\)/g, (_, body: string) => "$" + body.trim() + "$");
    normalized.push(blockText);
    proseBuf = [];
  };

  for (const line of lines) {
    if (isTableRowLine(line)) {
      flushProse();
      normalized.push(convertDelimitersInTableRow(line));
    } else {
      proseBuf.push(line);
    }
  }
  flushProse();
  return normalized.join("\n");
}

/* --------------------------------------------------------------- serialize */

function serializeChildren(parent: Node, cell = false) {
  let result = "";
  for (const child of Array.from(parent.childNodes)) result += serializeNode(child, cell);
  return result;
}

function serializeNode(node: Node, cell = false): string {
  if (node.nodeType === 3) {
    const text = collapseWhitespace(node.nodeValue ?? "");
    return cell ? escapeTextPipes(text) : text;
  }
  if (node.nodeType !== 1) return "";
  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  if (skipTags.has(tag)) return "";
  if (element.hasAttribute("hidden")) return "";
  // The visual KaTeX layer duplicates the MathML text; the `.katex` unit
  // above already handled it. A lone layer with no wrapper is kept once.
  if (element.classList.contains("katex-html") && element.closest(".katex")) return "";
  if (isMathUnit(element)) return renderMath(element, cell);

  switch (tag) {
    case "br": return cell ? "<br>" : "\n";
    case "sup":
    case "sub": {
      const value = element.textContent?.trim();
      if (!value) return "";
      if (tag === "sup" && (element.closest("a") || element.querySelector("a") || /^\[\d+\]$/.test(value))) {
        return cell ? escapeTextPipes(value) : value;
      }
      const script = scripted(tag === "sup" ? "^" : "_", value);
      return cell ? `$${cellMath(script)}$` : "$" + script + "$";
    }
    case "a": {
      const label = serializeChildren(element, cell);
      const href = element.getAttribute("href");
      return href && /^https?:\/\/[^<>\s]+$/i.test(href) && label && label !== href
        ? `[${label}](<${cell ? href.replace(/\|/g, "%7C") : href}>)` : label;
    }
    case "pre": return block(renderCode(element, cell), cell);
    case "code": return renderInlineCode(element, cell);
    case "strong":
    case "b": return wrap("**", serializeChildren(element, cell));
    case "em":
    case "i": return wrap("*", serializeChildren(element, cell));
    case "del":
    case "s": return wrap("~~", serializeChildren(element, cell));
    case "p": return cell ? serializeChildren(element, true).trim() : block(serializeChildren(element).trim());
    case "blockquote": {
      if (cell) return serializeChildren(element, true).trim();
      const quote = serializeChildren(element).trim().split("\n").map((line) => `> ${line}`.trimEnd());
      return block(quote.join("\n"));
    }
    case "ul":
    case "ol": return block(renderList(element, cell), cell);
    case "li": return cell ? serializeCellContainer(element) : serializeChildren(element);
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const content = serializeChildren(element, cell).trim();
      return cell ? content : block(`${"#".repeat(Number(tag[1]))} ${content}`);
    }
    case "hr": return cell ? "" : block("---");
    case "img": {
      const alt = element.getAttribute("alt") ?? "";
      return cell ? escapeTextPipes(alt) : alt;
    }
    case "table": {
      const caption = Array.from(element.children)
        .find((child) => child.tagName.toLowerCase() === "caption");
      const table = renderTable(element, cell);
      if (!table) return "";
      if (cell) return table;
      const title = caption ? serializeCellContainer(caption).replace(/\n+/g, " ").trim() : "";
      return block(`${title ? `${title}\n\n` : ""}${table}`);
    }
    default: break;
  }
  if (blockTags.has(tag)) return block(serializeChildren(element, cell).trim(), cell);
  return serializeChildren(element, cell);
}

/* ------------------------------------------------------------------- clean */

/**
 * Tidy the finished Markdown without touching fenced code: keep single line
 * breaks, collapse runs of blank lines outside fences and trim line ends.
 * Two trailing spaces are Markdown's hard break, so they stay.
 */
function trimLine(line: string) {
  return /\S {2,}$/.test(line) ? line : line.replace(/[ \t]+$/, "");
}

function finish(text: string) {
  const lines = normalizeNewlines(text).split("\n");
  const output: string[] = [];
  let fence: { char: string; size: number } | undefined;
  let blank = false;

  for (const line of lines) {
    const opening = fenceOpen.exec(line);
    if (fence) {
      output.push(line);
      if (opening && opening[1][0] === fence.char && opening[1].length >= fence.size &&
          !line.slice(opening[0].length).trim()) fence = undefined;
      continue;
    }
    if (opening) {
      if (blank && output.length) output.push("");
      blank = false;
      fence = { char: opening[1][0], size: opening[1].length };
      output.push(trimLine(line));
      continue;
    }
    if (!line.trim()) {
      if (output.length) blank = true;
      continue;
    }
    if (blank) {
      output.push("");
      blank = false;
    }
    output.push(trimLine(line));
  }

  while (output.length && !output[output.length - 1].trim()) output.pop();
  while (output.length && !output[0].trim()) output.shift();
  return output.join("\n");
}
