/** Bounds of a selected text fragment. A nested glyph can inherit its line's center. */
export type HighlightBox = {
  top: number;
  left: number;
  right: number;
  bottom: number;
  size: number;
  rowCenter?: number;
};

export type HighlightBand = { top: number; left: number; width: number; height: number };

/** Fraction rows sit ~0.7em apart, a superscript ~0.2em from its base. */
const rowRatio = 0.35;

/** Join selected fragments horizontally and optionally leave room between rows. */
export function groupHighlightBands(boxes: readonly HighlightBox[], rowGap = 0): HighlightBand[] {
  const ordered = boxes
    .filter((box) => box.right > box.left && box.bottom > box.top && box.size > 0)
    .sort((first, second) => center(first) - center(second));

  const rows: { center: number; size: number; boxes: HighlightBox[] }[] = [];
  for (const box of ordered) {
    const middle = center(box);
    let row: (typeof rows)[number] | undefined;
    let nearest = Infinity;
    for (const candidate of rows) {
      const distance = Math.abs(candidate.center - middle);
      if (distance <= rowRatio * Math.max(box.size, candidate.size) && distance < nearest) {
        nearest = distance;
        row = candidate;
      }
    }
    if (row) {
      row.boxes.push(box);
      row.size = Math.max(row.size, box.size);
    } else {
      rows.push({ center: middle, size: box.size, boxes: [box] });
    }
  }

  return rows.flatMap((row, index) => {
    const previous = rows[index - 1];
    const next = rows[index + 1];
    let top = Math.min(...row.boxes.map((box) => box.top));
    let bottom = Math.max(...row.boxes.map((box) => box.bottom));
    if (rowGap > 0) {
      if (previous) top = Math.max(top, (previous.center + row.center + rowGap) / 2);
      if (next) bottom = Math.min(bottom, (row.center + next.center - rowGap) / 2);
    }
    const left = Math.min(...row.boxes.map((box) => box.left));
    const right = Math.max(...row.boxes.map((box) => box.right));
    return bottom > top ? [{ top, left, width: right - left, height: bottom - top }] : [];
  });
}

function center(box: HighlightBox) {
  return box.rowCenter ?? (box.top + box.bottom) / 2;
}

const tableRow = ".mtable > [class^='col-align-'] > .vlist-t > .vlist-r > .vlist > span";
const textBlock = "p, li, dt, dd, td, th, h1, h2, h3, h4, h5, h6, blockquote";
const leftFence = ":scope > .mopen:not(.nulldelimiter)";
const rightFence = ":scope > .mclose:not(.nulldelimiter)";

function matrixFrame(table: Element) {
  // KaTeX also uses .mtable for aligned equations and cases. In particular,
  // cases has a null right delimiter and keeps its independent rows.
  const fenced = table.closest(".minner");
  if (fenced?.querySelector(leftFence) && fenced.querySelector(rightFence)) return fenced;
  const centered = !table.querySelector(":scope > .col-align-l, :scope > .col-align-r");
  return centered && table.querySelector(":scope > .arraycolsep, :scope > .vertical-separator") ? table : null;
}

function coversText(rendered: Element, selected: ReadonlyMap<Node, Range>) {
  const glyphs = document.createTreeWalker(rendered, NodeFilter.SHOW_TEXT);
  let hasText = false;
  for (let node = glyphs.nextNode(); node instanceof Text; node = glyphs.nextNode()) {
    if (!node.data.trim() || node.parentElement?.closest(".vlist-s")) continue;
    const range = selected.get(node);
    if (!range || node.data.slice(0, range.startOffset).trim() || node.data.slice(range.endOffset).trim()) return false;
    hasText = true;
  }
  return hasText;
}

function measureMathBands(container: HTMLElement, area: DOMRect, fragments: readonly Range[], display: boolean,
  fullCodes: readonly HTMLElement[]) {
  if (!area.width || !area.height) return [];

  const selected = new Map(fragments.map((range) => [range.startContainer, range]));
  const matrices = new Map<Element, Element>();
  let hasMathRows = false;
  if (display) {
    const rendered = container.querySelector(".katex-html");
    if (rendered && coversText(rendered, selected)) {
      // The visual wrapper spans the article. Its contents bound just the formula.
      const whole = new Range();
      whole.selectNodeContents(rendered);
      const { top, left, width, height } = whole.getBoundingClientRect();
      if (width && height) return [{ top, left, width, height }];
    }
    for (const table of container.querySelectorAll(".katex-html .mtable")) {
      const frame = matrixFrame(table);
      if (frame) matrices.set(table, frame);
      else hasMathRows = true;
    }
  }
  const equationCenter = display && !hasMathRows ? (area.top + area.bottom) / 2 : undefined;
  const font = (display ? container.querySelector(".katex") : null) ?? container;
  const size = Number.parseFloat(getComputedStyle(font).fontSize) || 16;

  const boxes: HighlightBox[] = [];
  const delimiters: HighlightBox[] = [];
  const compactBands: HighlightBand[] = [];
  const lineCenters = new Map<Element, number>();
  const addBox = (selected: HighlightBox[], rect: DOMRect, rowCenter?: number) => {
    if (rect.width > 0 && rect.height > 0) {
      const { top, left, right, bottom } = rect;
      selected.push({ top, left, right, bottom, size, rowCenter });
    }
  };
  if (matrices.size) {
    for (const [table, frame] of matrices) {
      if (!coversText(table, selected)) continue;
      const outline = [table, frame.querySelector(leftFence), frame.querySelector(rightFence)];
      const target = hasMathRows ? [] : boxes;
      for (const part of outline) {
        if (part) addBox(target, part.getBoundingClientRect(), equationCenter ?? 0);
      }
      if (hasMathRows) compactBands.push(...groupHighlightBands(target));
    }
  }
  for (const range of fragments) {
    const parent = range.startContainer.parentElement;
    let row = hasMathRows ? parent?.closest(tableRow) : null;
    for (let table = row?.closest(".mtable"); table && matrices.has(table); table = row?.closest(".mtable")) {
      row = table.parentElement?.closest(tableRow);
    }
    // Inline fractions and scripts follow the surrounding text baseline.
    const anchor = display ? row?.querySelector(":scope > .pstrut")
      : parent?.closest(".katex-html .base")?.querySelector(":scope > .strut");
    let rowCenter = equationCenter;
    if (anchor) {
      rowCenter = lineCenters.get(anchor);
      if (rowCenter === undefined) {
        // The KaTeX strut ends at the row baseline plus its descender offset.
        const offset = parseFloat(getComputedStyle(anchor).verticalAlign) || 0;
        rowCenter = anchor.getBoundingClientRect().bottom + offset - size * 0.34;
        lineCenters.set(anchor, rowCenter);
      }
    }

    const selected = hasMathRows && parent?.closest(".delimsizing.mult") ? delimiters : boxes;
    for (const rect of range.getClientRects()) addBox(selected, rect, rowCenter);
  }
  for (const code of fullCodes) {
    for (const box of code.getClientRects()) addBox(boxes, box);
  }

  const rowGap = hasMathRows || !display ? Math.max(2, size * 0.15) : 0;
  const bands = groupHighlightBands(boxes.length ? boxes : delimiters, rowGap);
  if (!boxes.length || !delimiters.length) return [...bands, ...compactBands];

  // Pieces of a tall brace can extend a selected row, but cannot join two rows.
  const extended = bands.map((band) => {
    const y = band.top + band.height / 2;
    let left = band.left;
    let right = band.left + band.width;
    for (const piece of delimiters) {
      if (piece.top <= y && piece.bottom >= y) {
        left = Math.min(left, piece.left);
        right = Math.max(right, piece.right);
      }
    }
    return { ...band, left, width: right - left };
  });
  return [...extended, ...compactBands];
}

export type MathHighlightLayers = Map<HTMLElement, SVGSVGElement>;
export type MathHighlightArea = { container: HTMLElement; bands: HighlightBand[]; fragments: Range[] };

const svgNamespace = "http://www.w3.org/2000/svg";
const paintedCodes = new WeakMap<MathHighlightLayers, Set<HTMLElement>>();

export function drawMathHighlights(layers: MathHighlightLayers, marks: readonly (readonly Range[])[],
  kind: "saved" | "preview" = "saved") {
  const geometry = new Map<HTMLElement, { markIndex: number; fragments: Range[]; fullCodes: HTMLElement[] }[]>();
  const areas: MathHighlightArea[][] = marks.map(() => []);
  const codes = new Set<HTMLElement>();
  for (const [markIndex, ranges] of marks.entries()) {
    const byBlock = new Map<HTMLElement, { fragments: Range[]; needsLayer: boolean }>();
    for (const range of ranges) {
      const node = range.startContainer;
      const element = node instanceof Element ? node : node.parentElement;
      const formula = element?.closest<HTMLElement>(".katex-display");
      const container = formula ?? element?.closest<HTMLElement>(textBlock + ", [data-annotation-title], .annotation-md-heading");
      if (!container) continue;
      let group = byBlock.get(container);
      if (!group) {
        group = { fragments: [], needsLayer: false };
        byBlock.set(container, group);
      }
      group.needsLayer ||= Boolean(formula || element?.closest(".katex-html, code:not(pre code)"));
      const { fragments } = group;
      if (node instanceof Text) {
        fragments.push(range);
        continue;
      }
      // The historical whole-formula format selects all rendered glyphs.
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let glyph = walker.nextNode(); glyph instanceof Text; glyph = walker.nextNode()) {
        if (!glyph.data.trim() || glyph.parentElement?.closest(".vlist-s")) continue;
        const fragment = new Range();
        fragment.selectNodeContents(glyph);
        fragments.push(fragment);
      }
    }
    for (const [container, { fragments, needsLayer }] of byBlock) {
      if (!needsLayer) continue;
      const candidates = new Set(fragments.map((range) => range.startContainer.parentElement?.closest<HTMLElement>("code:not(pre code)")));
      const selected = new Map(fragments.map((range) => [range.startContainer, range]));
      const fullCodes = [...candidates].filter((code): code is HTMLElement => Boolean(code && coversText(code, selected)));
      for (const code of fullCodes) codes.add(code);
      const selections = geometry.get(container);
      const selection = { markIndex, fragments, fullCodes };
      if (selections) selections.push(selection);
      else geometry.set(container, [selection]);
    }
  }
  const attribute = `data-reading-code-${kind}`;
  for (const code of paintedCodes.get(layers) ?? []) if (!codes.has(code)) code.removeAttribute(attribute);
  for (const code of codes) code.setAttribute(attribute, "");
  paintedCodes.set(layers, codes);
  const drawings = Array.from(geometry, ([container, selections]) => {
    const bounds = container.getBoundingClientRect();
    const x = container.scrollLeft - bounds.left - container.clientLeft;
    const y = container.scrollTop - bounds.top - container.clientTop;
    const display = container.classList.contains("katex-display");
    const path = selections.flatMap(({ markIndex, fragments, fullCodes }) => {
      const bands = measureMathBands(container, bounds, fragments, display, fullCodes).map((band) => ({
        ...band, left: band.left + x, top: band.top + y,
      }));
      areas[markIndex].push({ container, bands, fragments });
      return bands.map(({ left, top, width, height }) => `M${left},${top}h${width}v${height}h${-width}Z`);
    }).join("");
    return { container, path };
  });
  for (const [container, layer] of layers) {
    if (geometry.has(container)) continue;
    layer.remove();
    layers.delete(container);
  }
  for (const { container, path } of drawings) {
    let layer = layers.get(container);
    if (!layer) {
      layer = document.createElementNS(svgNamespace, "svg");
      layer.classList.add("reading-math-highlight");
      layer.setAttribute("aria-hidden", "true");
      layer.append(document.createElementNS(svgNamespace, "path"));
      container.prepend(layer);
      layers.set(container, layer);
    }
    const shape = layer.firstElementChild!;
    if (shape.getAttribute("d") !== path) shape.setAttribute("d", path);
  }
  return areas;
}

/** Match the same bands used for painting, including gaps between glyphs. */
export function mathHighlightAt(areas: readonly MathHighlightArea[], element: Element, clientX: number, clientY: number) {
  for (const { container, bands, fragments } of areas) {
    if (!container.contains(element)) continue;
    const bounds = container.getBoundingClientRect();
    const x = clientX - bounds.left - container.clientLeft + container.scrollLeft;
    const y = clientY - bounds.top - container.clientTop + container.scrollTop;
    if (!bands.some(({ left, top, width, height }) => x >= left && x <= left + width && y >= top && y <= top + height)) continue;
    let nearest: Range | undefined;
    let distance = Infinity;
    for (const range of fragments) {
      for (const rect of range.getClientRects()) {
        if (!rect.width || !rect.height) continue;
        const dx = Math.max(rect.left - clientX, 0, clientX - rect.right);
        const dy = Math.max(rect.top - clientY, 0, clientY - rect.bottom);
        const score = dx * dx + dy * dy;
        if (score < distance) { nearest = range; distance = score; }
      }
    }
    if (nearest) return nearest;
  }
}
