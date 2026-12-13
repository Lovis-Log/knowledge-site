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
const katexHtml = /class="[^"]*\bkatex(?:-display)?\b|data-latex=/i;
const skipTags = new Set(["script", "style", "head", "title", "meta", "link", "template",
  "noscript", "svg", "button", "input", "textarea", "select", "option"]);
const blockTags = new Set(["div", "section", "article", "main", "header", "footer", "figure",
  "figcaption", "aside", "nav", "table", "thead", "tbody", "tfoot", "dl", "dt", "dd", "details",
  "summary", "address", "form", "fieldset"]);

function normalizeNewlines(value: string) {
  return value.replace(/\r\n?/g, "\n");
}

function collapseWhitespace(value: string) {
  return value.replace(/\s+/g, " ");
}

function longestRun(value: string) {
  return (value.match(/`+/g) ?? []).reduce((size, run) => Math.max(size, run.length), 0);
}

/** A paste is rebuilt from HTML only when that HTML can carry structure. */
function useHtml(text: string, html: string) {
  if (!html.trim() || markdownFence.test(text)) return false;
  return !text || richHtml.test(html) || katexHtml.test(html);
}

export function annotationPaste(plain: string, html: string): string {
  const text = normalizeNewlines(plain ?? "");
  if (typeof document !== "undefined" && useHtml(text, html)) {
    try {
      // Template contents stay inert, including remote images and frames.
      const template = document.createElement("template");
      template.innerHTML = html;
      const markdown = finish(convertMath(serializeChildren(template.content)));
      if (markdown) return markdown;
    } catch { /* Malformed or deeply nested clipboard HTML. */ }
  }
  return /\\[([]/.test(text) ? finish(convertMath(text)) : text;
}

/* ------------------------------------------------------------------ blocks */

function block(value: string) {
  const content = value.trim();
  return content ? `\n\n${content}\n\n` : "";
}

function indent(value: string, size: number) {
  const pad = " ".repeat(size);
  return value.split("\n").map((line) => (line ? `${pad}${line}` : line)).join("\n");
}

function wrap(marker: string, value: string) {
  const content = value.trim();
  return content ? `${marker}${content}${marker}` : "";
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

function renderCode(pre: Element) {
  const code = pre.querySelector("code");
  const source = normalizeNewlines((code ?? pre).textContent ?? "").replace(/^\n+/, "").replace(/\n+$/, "");
  if (!source.trim()) return "";
  const fence = "`".repeat(Math.max(3, longestRun(source) + 1));
  return `${fence}${codeLanguage(pre, code)}\n${source}\n${fence}`;
}

function renderInlineCode(element: Element) {
  const source = normalizeNewlines(element.textContent ?? "");
  if (!source) return "";
  const fence = "`".repeat(Math.max(1, longestRun(source) + 1));
  const padded = source.startsWith("`") || source.endsWith("`") || source.startsWith(" ") || source.endsWith(" ");
  return padded ? `${fence} ${source} ${fence}` : `${fence}${source}${fence}`;
}

function renderList(element: Element) {
  const ordered = element.tagName.toLowerCase() === "ol";
  const start = ordered ? Math.max(1, Number.parseInt(element.getAttribute("start") ?? "1", 10) || 1) : 1;
  const items = Array.from(element.children).filter((child) => child.tagName.toLowerCase() === "li");
  if (!items.length) return serializeChildren(element).trim();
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
      body += serializeNode(child);
    }
    return marker + body.trim().replace(/\n{2,}/g, "\n") + nested;
  }).join("\n");
}

/* -------------------------------------------------------------------- math */

function isMathUnit(element: Element) {
  const tag = element.tagName.toLowerCase();
  return tag === "math" || element.classList.contains("katex") ||
    element.classList.contains("katex-display") || element.classList.contains("katex-mathml") ||
    element.hasAttribute("data-latex");
}

function isDisplayMath(element: Element) {
  if (element.classList.contains("katex-display")) return true;
  if (element.getAttribute("display") === "block") return true;
  return Boolean(element.closest(".katex-display"));
}

/**
 * KaTeX renders the formula twice: a MathML layer that carries the source TeX
 * in `<annotation>` and an aria-hidden visual layer with the same glyphs. Read
 * the annotation once and skip both layers, so no character is duplicated.
 */
function renderMath(element: Element) {
  const annotations = Array.from(element.querySelectorAll("annotation"));
  const annotation = annotations.find((item) => /tex/i.test(item.getAttribute("encoding") ?? ""));
  const tex = normalizeNewlines(annotation?.textContent ??
    element.getAttribute("data-latex") ?? element.getAttribute("data-tex") ?? "").trim();
  const display = isDisplayMath(element);
  if (tex) return display ? block(`$$\n${tex}\n$$`) : `$${tex}$`;
  const mathml = element.tagName.toLowerCase() === "math" ? element : element.querySelector("math, .katex-mathml");
  const visual = element.querySelector(".katex-html");
  const fallback = collapseWhitespace((mathml ?? visual ?? element).textContent ?? "").trim();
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

function convertDelimiters(text: string) {
  return text
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, body: string) => `\n\n$$\n${body.trim()}\n$$\n\n`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, body: string) => `$${body.trim()}$`);
}

/* --------------------------------------------------------------- serialize */

function serializeChildren(parent: Node) {
  let result = "";
  for (const child of Array.from(parent.childNodes)) result += serializeNode(child);
  return result;
}

function serializeNode(node: Node): string {
  if (node.nodeType === 3) return collapseWhitespace(node.nodeValue ?? "");
  if (node.nodeType !== 1) return "";
  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  if (skipTags.has(tag)) return "";
  if (element.hasAttribute("hidden")) return "";
  // The visual KaTeX layer duplicates the MathML text; the `.katex` unit
  // above already handled it. A lone layer with no wrapper is kept once.
  if (element.classList.contains("katex-html") && element.closest(".katex")) return "";
  if (isMathUnit(element)) return renderMath(element);

  switch (tag) {
    case "br": return "\n";
    case "a": {
      const label = serializeChildren(element);
      const href = element.getAttribute("href");
      return href && /^https?:\/\/[^<>\s]+$/i.test(href) && label && label !== href
        ? `[${label}](<${href}>)` : label;
    }
    case "pre": return block(renderCode(element));
    case "code": return renderInlineCode(element);
    case "strong":
    case "b": return wrap("**", serializeChildren(element));
    case "em":
    case "i": return wrap("*", serializeChildren(element));
    case "del":
    case "s": return wrap("~~", serializeChildren(element));
    case "p": return block(serializeChildren(element).trim());
    case "blockquote": {
      const quote = serializeChildren(element).trim().split("\n").map((line) => `> ${line}`.trimEnd());
      return block(quote.join("\n"));
    }
    case "ul":
    case "ol": return block(renderList(element));
    case "li": return serializeChildren(element);
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": return block(`${"#".repeat(Number(tag[1]))} ${serializeChildren(element).trim()}`);
    case "hr": return block("---");
    case "img": return element.getAttribute("alt") ?? "";
    case "tr": return `\n${serializeChildren(element)}\n`;
    case "td":
    case "th": return `${serializeChildren(element).trim()} `;
    default: break;
  }
  if (blockTags.has(tag)) return block(serializeChildren(element).trim());
  return serializeChildren(element);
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
