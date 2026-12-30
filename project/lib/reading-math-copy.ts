/**
 * Preserve KaTeX source when copying from the reader.
 *
 * KaTeX renders every formula twice: a clipped MathML layer whose
 * `<annotation encoding="application/x-tex">` keeps the source, and a visible
 * `.katex-html` layer made of many inline-block spans. The MathML layer is
 * `user-select: none`, so a native copy only sees the visible spans. Browsers
 * then serialize one span per line (`0\n<\nn\n1…`) or drop the source entirely.
 *
 * This module replaces that clipboard payload when a selection touches a
 * formula in the article or in the reading (non-editing) annotation panel. The
 * plain text keeps surrounding prose and writes TeX as `$...$` / `$$...$$`;
 * the HTML keeps a sanitized slice of the original structure, including the
 * full `.katex` unit with its annotation, so `annotationPaste()` can rebuild
 * the same math. Selections without a formula are left to the browser.
 */

export type ReadingMathCopy = { plain: string; html: string };

export function displayMathMarkdown(source: string) {
  const tex = source.trim();
  return tex.includes("\n") ? "$$\n" + tex + "\n$$" : "$$" + tex + "$$";
}

const excludedSelector = [
  "input", "textarea", "select", "option",
  "[contenteditable]:not([contenteditable='false'])",
  ".cm-editor", "[role='textbox']",
].join(",");

const dropSelector = [
  "script", "style", "noscript", "template", "link", "meta",
  "iframe", "object", "embed", "canvas", "audio", "video", "source", "track",
  "input", "textarea", "select", "option", "svg",
  "[hidden]", ".reader-sr-only", ".reading-annotation-marks",
  ".reading-math-highlight",
].join(",");

// `.vlist-s` is an invisible KaTeX strut: keep it in copied markup, but never
// quote its text. Other dropped elements are never part of the prose either.
const textSkipSelector = `${dropSelector}, .vlist-s`;

const blockTags = new Set([
  "address", "article", "aside", "blockquote", "details", "div", "dl", "dd", "dt",
  "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6",
  "header", "li", "main", "nav", "ol", "p", "pre", "section", "table", "tbody",
  "td", "tfoot", "th", "thead", "tr", "ul",
]);

type State = { doc: Document; plain: string };
type Slice = { start: number; end: number };
type FormulaSlice = {
  root: Element;
  tex: string;
  selectedText: string;
  fullText: string;
  full: boolean;
};

function elementOf(node: Node | null): Element | null {
  if (!node) return null;
  return node.nodeType === 1 ? (node as Element) : node.parentElement;
}

function formulaRoot(element: Element | null): Element | null {
  if (!element) return null;
  const display = element.closest(".katex-display");
  if (display) return display;
  return element.closest(".katex");
}

function regionOf(element: Element, article: HTMLElement): Element | null {
  const panel = element.closest("[data-reading-annotation-panel]");
  if (panel) return panel.getAttribute("data-mode") === "edit" ? null : panel;
  return article.contains(element) ? article : null;
}

function rangeAllowed(range: Range, article: HTMLElement) {
  if (range.collapsed) return false;
  const start = elementOf(range.startContainer);
  const end = elementOf(range.endContainer);
  if (!start || !end) return false;
  if (start.closest(excludedSelector) || end.closest(excludedSelector)) return false;
  const startRegion = regionOf(start, article);
  const endRegion = regionOf(end, article);
  if (!startRegion || startRegion !== endRegion) return false;
  const common = elementOf(range.commonAncestorContainer) ?? start;
  if (common.closest(excludedSelector)) return false;
  for (const element of common.querySelectorAll(excludedSelector)) {
    if (range.intersectsNode(element)) return false;
  }
  return true;
}

/** The selected part of a text node, or nothing when the range misses it. */
function selectedSlice(range: Range, node: Text): Slice | null {
  const length = node.data.length;
  if (!length) return null;
  // A boundary point at the node's start or end must not pull in untouched
  // siblings. comparePoint is inclusive, so also check which side it is on.
  if (range.comparePoint(node, 0) > 0 || range.comparePoint(node, length) < 0) return null;
  let start = range.startContainer === node ? range.startOffset : 0;
  let end = range.endContainer === node ? range.endOffset : length;
  start = Math.max(0, Math.min(length, start));
  end = Math.max(0, Math.min(length, end));
  return end > start ? { start, end } : null;
}

function visibleLayer(root: Element): Element | null {
  if (root.classList.contains("katex-html")) return root;
  return root.querySelector(".katex-html");
}

function visibleTextNodes(layer: Element): Text[] {
  const nodes: Text[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === 3) {
      nodes.push(node as Text);
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    if (element.matches(textSkipSelector)) return;
    for (const child of Array.from(element.childNodes)) visit(child);
  };
  for (const child of Array.from(layer.childNodes)) visit(child);
  return nodes;
}

function visibleText(layer: Element) {
  return visibleTextNodes(layer).map((node) => node.data).join("");
}

function selectedVisibleText(layer: Element, range: Range) {
  let text = "";
  for (const node of visibleTextNodes(layer)) {
    const slice = selectedSlice(range, node);
    if (slice) text += node.data.slice(slice.start, slice.end);
  }
  return text;
}

function formulaTex(root: Element) {
  const annotation = Array.from(root.querySelectorAll("annotation"))
    .find((item) => /tex/i.test(item.getAttribute("encoding") ?? ""));
  return (annotation?.textContent ??
    root.getAttribute("data-latex") ?? root.getAttribute("data-tex") ?? "").trim();
}

function isDisplayMath(root: Element) {
  return root.classList.contains("katex-display") || Boolean(root.closest(".katex-display"));
}

function formulaSlice(root: Element, range: Range): FormulaSlice | null {
  const layer = visibleLayer(root);
  if (!layer) return null;
  const fullText = visibleText(layer);
  if (!fullText) return null;
  const selectedText = selectedVisibleText(layer, range);
  if (!selectedText) return null;
  // Allow a clipped end only when the selection extends into prose. An
  // intentional selection within the formula must never grow to its neighbours.
  const crossesEdge = !root.contains(range.startContainer) || !root.contains(range.endContainer);
  return {
    root,
    tex: formulaTex(root),
    selectedText,
    fullText,
    full: selectedText === fullText ||
      (crossesEdge && fullText.length >= 6 && selectedText.length === fullText.length - 1),
  };
}

/* --------------------------------------------------------------- sanitizing */

function safeUrl(value: string, image = false) {
  const url = value.trim();
  if (!url) return false;
  if (/^https?:\/\//i.test(url) || url.startsWith("/") || url.startsWith("./") ||
      url.startsWith("../") || url.startsWith("#")) return true;
  return image && /^data:image\//i.test(url);
}

function cleanAttributes(element: Element) {
  for (const attribute of Array.from(element.attributes)) {
    const name = attribute.name.toLowerCase();
    if (name.startsWith("on") || name === "style" || name === "id" ||
        name === "srcdoc" || name === "srcset" || name === "nonce" ||
        name === "integrity" || name === "contenteditable") {
      element.removeAttribute(attribute.name);
      continue;
    }
    if (name === "href" && !safeUrl(attribute.value)) element.removeAttribute(attribute.name);
    if ((name === "src" || name === "poster") && !safeUrl(attribute.value, true))
      element.removeAttribute(attribute.name);
  }
}

function shouldDrop(element: Element) {
  return element.matches(dropSelector);
}

function cleanDeep(root: Element) {
  cleanAttributes(root);
  for (const child of Array.from(root.children)) {
    if (shouldDrop(child)) {
      child.remove();
      continue;
    }
    cleanDeep(child);
  }
}

function sanitizeTree(node: Node) {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType !== 1) continue;
    const element = child as Element;
    if (shouldDrop(element)) {
      element.remove();
      continue;
    }
    cleanAttributes(element);
    sanitizeTree(element);
  }
}

function cleanClone(element: Element) {
  const clone = element.cloneNode(false) as Element;
  cleanAttributes(clone);
  return clone;
}

/* ------------------------------------------------------------------ writing */

function lineBreak(state: State) {
  if (state.plain && !state.plain.endsWith("\n")) state.plain += "\n";
}

function fallbackFormula(root: Element, range: Range, state: State, slice: FormulaSlice) {
  const doc = state.doc;
  const display = isDisplayMath(root);
  const wrapper = doc.createElement("span");
  wrapper.className = display ? "katex-display" : "katex";
  const host = display ? doc.createElement("span") : wrapper;
  if (display) host.className = "katex";
  const holder = doc.createDocumentFragment();
  const layer = visibleLayer(root);
  if (layer) {
    if (slice.full) {
      const copy = layer.cloneNode(true) as Element;
      cleanDeep(copy);
      holder.append(copy);
    } else {
      // Reuse the visible glyph markup, but never copy mathml: without an
      // annotation this is deliberately plain glyph text, not a fake formula.
      appendNode(layer, range, { doc, plain: "" }, holder, true);
    }
  }
  if (!holder.childNodes.length) {
    const visual = doc.createElement("span");
    visual.className = "katex-html";
    visual.textContent = slice.full ? slice.fullText : slice.selectedText;
    holder.append(visual);
  }
  host.append(holder);
  if (display) wrapper.append(host);
  return wrapper;
}

function appendFormula(root: Element, range: Range, state: State, parent: ParentNode) {
  const slice = formulaSlice(root, range);
  if (!slice) return;
  const display = isDisplayMath(root);
  if (slice.full && slice.tex) {
    if (display) {
      lineBreak(state);
      state.plain += displayMathMarkdown(slice.tex);
      lineBreak(state);
    } else {
      if (state.plain.endsWith("$")) {
        state.plain += " ";
        parent.append(state.doc.createTextNode(" "));
      }
      state.plain += `$${slice.tex}$`;
    }
    const clone = root.cloneNode(true) as Element;
    cleanDeep(clone);
    parent.append(clone);
    return;
  }
  // No recoverable source, or a real partial selection: keep only glyph
  // characters from the selection instead of expanding beyond it.
  state.plain += slice.full ? slice.fullText : slice.selectedText;
  parent.append(fallbackFormula(root, range, state, slice));
}

function appendNode(node: Node, range: Range, state: State, parent: ParentNode, formulaVisual = false) {
  if (node.nodeType === 3) {
    const slice = selectedSlice(range, node as Text);
    if (!slice) return;
    const value = (node as Text).data.slice(slice.start, slice.end);
    state.plain += value;
    parent.append(state.doc.createTextNode(value));
    return;
  }
  if (node.nodeType !== 1) return;
  const element = node as Element;
  if (formulaRoot(element) === element) {
    appendFormula(element, range, state, parent);
    return;
  }
  if (shouldDrop(element)) return;
  if (formulaVisual && element.matches(".vlist-s")) return;
  if (!formulaVisual && element.matches("[aria-hidden='true']")) return;
  if (!formulaVisual && !range.intersectsNode(element)) return;

  const tag = element.tagName.toLowerCase();
  if (tag === "br") {
    state.plain += "\n";
    parent.append(cleanClone(element));
    return;
  }
  if (tag === "hr") {
    lineBreak(state);
    parent.append(cleanClone(element));
    return;
  }
  if (tag === "img") {
    state.plain += element.getAttribute("alt") ?? "";
    parent.append(cleanClone(element));
    return;
  }

  const clone = cleanClone(element);
  const childState: State = { doc: state.doc, plain: "" };
  for (const child of Array.from(element.childNodes))
    appendNode(child, range, childState, clone, formulaVisual);

  // Inside a partial formula the markup is only useful where a glyph was
  // actually selected. Ordinary prose keeps selected images and line breaks.
  const meaningful = childState.plain.length > 0 || (!formulaVisual && clone.childNodes.length > 0);
  if (!meaningful) return;
  if (blockTags.has(tag)) lineBreak(state);
  state.plain += childState.plain;
  if (blockTags.has(tag)) lineBreak(state);
  parent.append(clone);
}

function finishPlain(value: string) {
  return value.replace(/^\n+/, "").replace(/\n+$/, "");
}

function finishHtml(fragment: DocumentFragment, doc: Document, plain: string) {
  const container = doc.createElement("div");
  container.append(fragment);
  if (container.innerHTML) return container.innerHTML;
  container.textContent = plain;
  return container.innerHTML;
}

/* ------------------------------------------------------------------ entries */

function rangeCopy(range: Range, article: HTMLElement): ReadingMathCopy | undefined {
  if (!rangeAllowed(range, article)) return undefined;
  const common = elementOf(range.commonAncestorContainer);
  const enclosing = formulaRoot(common);
  if (!enclosing && !Array.from(common?.querySelectorAll(".katex") ?? []).some(el => range.intersectsNode(el)))
    return undefined;
  const doc = range.startContainer.ownerDocument ?? document;
  const state: State = { doc, plain: "" };
  const fragment = doc.createDocumentFragment();
  const start = enclosing ?? range.commonAncestorContainer;
  appendNode(start, range, state, fragment);
  const plain = finishPlain(state.plain);
  if (!plain) return undefined;
  return { plain, html: finishHtml(fragment, doc, plain) };
}

function formulaRangesCopy(ranges: readonly Range[], article: HTMLElement): ReadingMathCopy | undefined {
  const root = formulaRoot(elementOf(ranges[0].startContainer));
  if (!root) return undefined;
  for (const range of ranges) {
    if (range.collapsed || !rangeAllowed(range, article)) return undefined;
    if (formulaRoot(elementOf(range.startContainer)) !== root ||
        formulaRoot(elementOf(range.endContainer)) !== root) return undefined;
  }
  const layer = visibleLayer(root);
  if (!layer) return undefined;
  const fullText = visibleText(layer);
  if (!fullText) return undefined;
  const selectedText = ranges.map((range) => range.startContainer === range.endContainer &&
    range.startContainer.nodeType === 3 && layer.contains(range.startContainer)
    ? range.toString() : selectedVisibleText(layer, range)).join("");
  if (!selectedText) return undefined;
  const full = selectedText.length === fullText.length;
  const tex = formulaTex(root);
  const display = isDisplayMath(root);
  const plain = full && tex
    ? display ? displayMathMarkdown(tex) : `$${tex}$`
    : full ? fullText : selectedText;

  const doc = ranges[0].startContainer.ownerDocument ?? document;
  const fragment = doc.createDocumentFragment();
  if (full && tex) {
    const clone = root.cloneNode(true) as Element;
    cleanDeep(clone);
    fragment.append(clone);
  } else {
    const wrapper = doc.createElement("span");
    wrapper.className = display ? "katex-display" : "katex";
    const host = display ? doc.createElement("span") : wrapper;
    if (display) host.className = "katex";
    if (full) {
      const copy = layer.cloneNode(true) as Element;
      cleanDeep(copy);
      host.append(copy);
    } else {
      const visual = doc.createElement("span");
      visual.className = "katex-html";
      for (const range of ranges) {
        const piece = range.cloneContents();
        sanitizeTree(piece);
        visual.append(piece);
      }
      host.append(visual);
    }
    if (display) wrapper.append(host);
    fragment.append(wrapper);
  }
  return { plain, html: finishHtml(fragment, doc, plain) };
}

/**
 * Build a clipboard payload for a native selection or a custom math-drag
 * selection. Returns undefined whenever the selection should keep the
 * browser's default copy behavior (outside the reader, editable fields, or
 * selections without a formula).
 */
export function readingMathCopy(
  selection: Selection | null,
  article: HTMLElement,
  customRanges?: readonly Range[],
): ReadingMathCopy | undefined {
  const ranges: Range[] = [];
  if (selection) {
    for (let index = 0; index < selection.rangeCount; index++)
      ranges.push(selection.getRangeAt(index));
  }
  if (customRanges?.length && ranges.length <= 1) {
    const native = ranges[0];
    const customRoot = formulaRoot(elementOf(customRanges[0].startContainer));
    // Prefer the custom visual-order range while the native selection is
    // collapsed (the normal math-drag state) or still confined to the same
    // formula. A Select All that grew past the formula keeps the native path.
    const inside = Boolean(native && customRoot && !native.collapsed &&
      customRoot.contains(native.startContainer) && customRoot.contains(native.endContainer));
    if (!native || native.collapsed || inside) {
      const copy = formulaRangesCopy(customRanges, article);
      if (copy) return copy;
    }
  }
  if (ranges.length > 1) return undefined;
  if (ranges.length === 1 && !ranges[0].collapsed) return rangeCopy(ranges[0], article);
  return undefined;
}
