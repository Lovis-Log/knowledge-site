import { EditorSelection } from "@codemirror/state";
import { EditorView, type MouseSelectionStyle, type ViewUpdate } from "@codemirror/view";
import katex from "katex";
import { balancedMathSpan, type MathSpan } from "@/lib/annotation-math";

type Glyph = MathSpan & { range: Range };
type FormulaInfo = { source: string; start: number; display: boolean; glyphs?: Glyph[] };
const formulas = new WeakMap<HTMLElement, FormulaInfo>();

export function registerFormula(dom: HTMLElement, source: string, start: number, display: boolean) {
  formulas.set(dom, { source, start, display });
}

function letters(root: Element, visit: (text: Text, offset: number, char: string) => void) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node instanceof Text; node = walker.nextNode()) {
    if (node.parentElement?.closest(".vlist-s, .strut, .pstrut")) continue;
    let offset = 0;
    for (const char of node.data) {
      if (!/[\s\u200b]/.test(char)) visit(node, offset, char);
      offset += char.length;
    }
  }
}

const mappableCommand = new Set([
  // Greek letters (lowercase, uppercase, variants)
  "\\alpha", "\\beta", "\\gamma", "\\delta", "\\epsilon", "\\varepsilon", "\\zeta", "\\eta",
  "\\theta", "\\vartheta", "\\iota", "\\kappa", "\\lambda", "\\mu", "\\nu", "\\xi", "\\pi", "\\varpi",
  "\\rho", "\\varrho", "\\sigma", "\\varsigma", "\\tau", "\\upsilon", "\\phi", "\\varphi", "\\chi", "\\psi", "\\omega",
  "\\Gamma", "\\Delta", "\\Theta", "\\Lambda", "\\Xi", "\\Pi", "\\Sigma", "\\Upsilon", "\\Phi", "\\Psi", "\\Omega",
  // Relations, logic, arrows
  "\\le", "\\leq", "\\leqslant", "\\ge", "\\geq", "\\geqslant", "\\ne", "\\neq", "\\equiv", "\\approx",
  "\\sim", "\\simeq", "\\cong", "\\propto", "\\in", "\\notin", "\\ni", "\\subset", "\\subseteq", "\\supset", "\\supseteq",
  "\\subsetneq", "\\supsetneq", "\\prec", "\\succ", "\\preceq", "\\succeq", "\\parallel", "\\perp", "\\mid", "\\nmid",
  "\\vdash", "\\models", "\\iff", "\\implies", "\\impliedby", "\\Rightarrow", "\\Leftarrow", "\\Leftrightarrow",
  "\\to", "\\rightarrow", "\\leftarrow", "\\leftrightarrow", "\\mapsto", "\\longmapsto",
  "\\longrightarrow", "\\longleftarrow", "\\longleftrightarrow", "\\uparrow", "\\downarrow",
  "\\forall", "\\exists", "\\nexists", "\\neg", "\\lnot", "\\land", "\\lor", "\\wedge", "\\vee",
  "\\top", "\\bot", "\\therefore", "\\because",
  // Binary & big operators, sets
  "\\pm", "\\mp", "\\times", "\\div", "\\cdot", "\\ast", "\\star", "\\circ", "\\bullet",
  "\\oplus", "\\ominus", "\\otimes", "\\odot", "\\cup", "\\cap", "\\setminus", "\\uplus", "\\sqcap", "\\sqcup",
  "\\triangle", "\\triangledown", "\\diamond", "\\dagger", "\\ddagger",
  "\\sum", "\\prod", "\\coprod", "\\int", "\\iint", "\\iiint", "\\oint",
  "\\bigcup", "\\bigcap", "\\bigoplus", "\\bigotimes", "\\bigvee", "\\bigwedge",
  // Named math functions
  "\\lim", "\\limsup", "\\liminf", "\\sup", "\\inf", "\\max", "\\min", "\\arg", "\\deg", "\\det", "\\dim",
  "\\exp", "\\gcd", "\\hom", "\\ker", "\\lg", "\\ln", "\\log", "\\Pr",
  "\\sin", "\\cos", "\\tan", "\\cot", "\\sec", "\\csc", "\\arcsin", "\\arccos", "\\arctan", "\\sinh", "\\cosh", "\\tanh",
  // Misc symbols & escaped visible delimiters
  "\\infty", "\\partial", "\\nabla", "\\emptyset", "\\varnothing", "\\aleph", "\\hbar", "\\ell", "\\wp",
  "\\Re", "\\Im", "\\angle", "\\measuredangle", "\\square", "\\blacksquare",
  "\\cdots", "\\ldots", "\\dots", "\\vdots", "\\ddots", "\\prime",
  "\\{", "\\}", "\\|", "\\%", "\\$", "\\&", "\\#", "\\_",
]);

function parseColorCode(color: string | undefined) {
  if (!color) return 0;
  const hex = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (hex) return parseInt(hex[1], 16);
  const rgb = color.match(/\d+/g)?.map(Number);
  return rgb && rgb.length === 3 ? rgb[0] * 65536 + rgb[1] * 256 + rgb[2] : 0;
}

// A fraction's HTML stores the denominator first. Match glyphs against an
// off-screen KaTeX render with a distinct colour per source token, never by
// guessing a character offset from the width or the order in the input.
function mapGlyphs(dom: HTMLElement, info: FormulaInfo): Glyph[] {
  const visible = dom.querySelector(".katex-html");
  if (!visible) return [];
  const tokens: MathSpan[] = [];
  const input = info.source.replace(
    /\\begin\{(?:array|tabular)\}(?:\[[^\]]*\])?\s*\{[^{}]*\}|\\\\\s*\[[^\]]*\]|\\(?:hspace|vspace|kern|mkern|mskip|phantom|hphantom|vphantom|rule)\s*\{[^{}]*\}(?:\s*\{[^{}]*\})?|\\(?:left|right|middle|[bB]igg?[lr]?)\b\s*(?:\\[a-zA-Z]+|\\.|.)|\\(?:begin|end|textcolor|color)\s*\{[^{}]*\}|\\(?:operatorname|text)\s*\{[^{}]*\}|\\[a-zA-Z]+|\\.|[^\s{}^_&]/gu,
    (token, index: number) => {
      const mappable = !token.startsWith("\\")
        || mappableCommand.has(token)
        || /^\\(?:operatorname|text)\s*\{[^{}]*\}$/.test(token);
      if (!mappable) return token;
      tokens.push({ from: index + info.start, to: index + info.start + token.length });
      return "{\\textcolor{#" + (0x100000 + tokens.length).toString(16) + "}{" + token + "}}";
    });
  const scratch = document.createElement("span");
  try {
    katex.render(input, scratch, { output: "html", displayMode: info.display, strict: "ignore", trust: false });
  } catch { return []; }
  const marks: { char: string; span?: MathSpan }[] = [];
  letters(scratch, (node, _, char) => {
    const color = node.parentElement?.closest<HTMLElement>('[style*="color:"]')?.style.color;
    const code = parseColorCode(color);
    marks.push({ char, span: tokens[code - 0x100001] });
  });
  const glyphs: Glyph[] = [];
  let i = 0, matches = true;
  letters(visible, (node, offset, char) => {
    const mark = marks[i++];
    if (mark?.char !== char) { matches = false; return; }
    if (!mark.span) return;
    const range = new Range();
    range.setStart(node, offset);
    range.setEnd(node, offset + char.length);
    glyphs.push({ ...mark.span, range });
  });
  return matches && i === marks.length ? glyphs : [];
}

type Point = { clientX: number; clientY: number };

// CodeMirror skips long replacements in visibleRanges when it draws a
// mixed selection. Fill those gaps without recolouring the selected glyphs.
export function formulaSelection(view: EditorView) {
  const selected = new Set<HTMLElement>();
  const key = "annotation-symbols";
  function clear() {
    for (const dom of selected) dom.removeAttribute("data-selected");
    selected.clear();
    CSS.highlights?.delete(key);
  }
  function update() {
    const { from, to } = view.state.selection.main;
    const visible = view.visibleRanges;
    clear();
    if (from === to || !visible.some(r => r.from < to && r.to > from) ||
        visible.some(r => r.from <= from && r.to >= to)) return;
    const ranges: Range[] = [];
    for (const dom of view.contentDOM.querySelectorAll<HTMLElement>(".annotation-formula")) {
      const start = view.posAtDOM(dom), end = start + Number(dom.dataset.length);
      if (start >= to) break;
      if (end <= from || visible.some(r => r.from < end && r.to > start)) continue;
      const info = formulas.get(dom);
      if (!info) continue;
      if (from <= start + info.start && to >= start + info.start + info.source.length) {
        dom.setAttribute("data-selected", "");
        selected.add(dom);
      } else {
        for (const glyph of info.glyphs ??= mapGlyphs(dom, info)) {
          if (start + glyph.from < to && start + glyph.to > from) ranges.push(glyph.range);
        }
      }
    }
    if (ranges.length && CSS.highlights) CSS.highlights.set(key, new Highlight(...ranges));
  }
  return { update, clear };
}

function measure(dom: HTMLElement) {
  const info = formulas.get(dom);
  const origin = dom.querySelector(".katex-html");
  if (!info || !origin) return () => undefined;
  const glyphs = info.glyphs ??= mapGlyphs(dom, info);
  const initial = origin.getBoundingClientRect();
  const boxes = glyphs.map(glyph => glyph.range.getBoundingClientRect());
  return (point: Point) => {
    if (!boxes.length) return undefined;
    const bounds = origin.getBoundingClientRect();
    const x = point.clientX + initial.left - bounds.left, y = point.clientY + initial.top - bounds.top;
    let best = Infinity, nearest: Glyph | undefined;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const dx = Math.max(0, box.left - x, x - box.right);
      const dy = Math.max(0, box.top - y, y - box.bottom);
      // Keep vertical matching strict so fractions don't cross-select numerator/denominator,
      // while allowing comfortable horizontal tolerance within the formula's own width.
      if (dy > 14 || dx > 24) continue;
      const distance = dx * dx + dy * dy * 4 + Math.abs((box.top + box.bottom) / 2 - y) * .05;
      if (distance < best) { nearest = glyphs[i]; best = distance; }
    }
    return nearest;
  };
}

export type MathClickTarget = {
  mode: "outside-before" | "outside-after" | "inside";
  offset: number;
};

function formulaInkBounds(dom: HTMLElement): { left: number; right: number; width: number } | null {
  const bases = dom.querySelectorAll<HTMLElement>(".katex-html > .base");
  let left = Infinity;
  let right = -Infinity;
  for (const base of bases) {
    const r = base.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (r.left < left) left = r.left;
    if (r.right > right) right = r.right;
  }
  if (right > left && Number.isFinite(left) && Number.isFinite(right)) {
    return { left, right, width: right - left };
  }
  const info = formulas.get(dom);
  const glyphs = info ? (info.glyphs ??= mapGlyphs(dom, info)) : [];
  for (const glyph of glyphs) {
    const r = glyph.range.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (r.left < left) left = r.left;
    if (r.right > right) right = r.right;
  }
  if (right > left && Number.isFinite(left) && Number.isFinite(right)) {
    return { left, right, width: right - left };
  }
  return null;
}

/**
 * Distinguish clicking the empty left/right margin of a display formula from
 * clicking directly on its rendered glyphs (measured from `.katex-html > .base`
 * ink bounds rather than the full-width `.katex-html` container) so users
 * formatting around a formula never accidentally land inside `$$|`.
 */
export function mathClickTarget(dom: HTMLElement, event: MouseEvent): MathClickTarget {
  const info = formulas.get(dom);
  const length = Number(dom.dataset.length) || 0;
  const ink = formulaInkBounds(dom);
  if (ink && ink.width > 0) {
    if (event.clientX < ink.left - 3) return { mode: "outside-before", offset: 0 };
    if (event.clientX > ink.right + 3) return { mode: "outside-after", offset: length };
  }
  return { mode: "inside", offset: measure(dom)(event)?.from ?? info?.start ?? 1 };
}

export function mathClickOffset(dom: HTMLElement, event: MouseEvent) {
  return mathClickTarget(dom, event).offset;
}

export function mathCoords(dom: HTMLElement, pos: number, side: number) {
  const info = formulas.get(dom);
  if (!info || pos < info.start || pos > info.start + info.source.length) return null;
  const glyphs = info.glyphs ??= mapGlyphs(dom, info);
  const after = glyphs.find(g => g.from === pos) ?? glyphs.find(g => g.from > pos);
  const before = glyphs.find(g => g.to === pos) ?? glyphs.findLast(g => g.to < pos);
  const glyph = side > 0 ? after ?? before : before ?? after;
  if (glyph) {
    const box = glyph.range.getBoundingClientRect();
    const x = glyph === after ? box.left : box.right;
    return { top: box.top, bottom: box.bottom, left: x, right: x };
  }
  // Fallback for formulas whose exotic macros cannot be glyph-mapped: anchor
  // toolbar coordinates cleanly to the rendered `.katex-html` box edges.
  const origin = dom.querySelector(".katex-html") ?? dom;
  const box = origin.getBoundingClientRect();
  if (box.width <= 0 && box.height <= 0) return null;
  const x = pos <= info.start ? box.left : box.right;
  return { top: box.top, bottom: box.bottom, left: x, right: x };
}

// Keep the actual character at each end of a drag, even when crossing a
// non-editable widget. Measure a formula only once per gesture.
function gesture(view: EditorView, down: Point, dom: HTMLElement | null) {
  const hits = new WeakMap<HTMLElement, ReturnType<typeof measure>>();
  function glyphAt(element: HTMLElement, point: Point) {
    let hit = hits.get(element);
    if (!hit) hits.set(element, hit = measure(element));
    return hit(point);
  }
  const first = dom && glyphAt(dom, down);
  const info = dom ? formulas.get(dom) : undefined;
  const unmappableWhole = Boolean(dom && info && !first && (info.glyphs ?? []).length === 0);
  if (dom && !first && !unmappableWhole) return null;
  const origin = view.posAndSideAtCoords({ x: down.clientX, y: down.clientY }, false);
  let start = dom ? view.posAtDOM(dom) : origin.pos;
  const bounds = (dom?.querySelector(".katex-html") ?? dom)?.getBoundingClientRect();
  const right = bounds && down.clientX >= (bounds.left + bounds.right) / 2;
  const edge = () => start + (right ? Number(dom!.dataset.length) : 0);
  return {
    update(update: ViewUpdate) {
      if (update.docChanged) start = update.changes.mapPos(start);
    },
    get(event: Point, held = false) {
      const x = event.clientX, y = event.clientY;
      if (!held && Math.hypot(x - down.clientX, y - down.clientY) < 3)
        return EditorSelection.create([EditorSelection.cursor(edge(), origin.assoc)]);
      if (unmappableWhole && dom) {
        const end = start + Number(dom.dataset.length);
        return x < down.clientX ? EditorSelection.single(end, start) : EditorSelection.single(start, end);
      }
      const target = document.elementFromPoint(x, y)?.closest<HTMLElement>(".annotation-formula");
      const inset = Math.sign(x - down.clientX) * 1.25;
      const anchor = dom && (glyphAt(dom, { clientX: down.clientX + inset, clientY: down.clientY }) ?? first);
      if (target && view.contentDOM.contains(target)) {
        const last = glyphAt(target, { clientX: x - inset, clientY: y });
        if (target === dom && anchor) {
          const end = last ?? anchor;
          const span = balancedMathSpan(view.state.sliceDoc(start, start + Number(dom.dataset.length)),
            Math.min(anchor.from, end.from), Math.max(anchor.to, end.to));
          if (!span) return EditorSelection.single(edge());
          const a = start + span.from, b = start + span.to;
          return end.from < anchor.from ? EditorSelection.single(b, a) : EditorSelection.single(a, b);
        }
        if (last) {
          const base = view.posAtDOM(target);
          const forward = base >= start;
          return EditorSelection.single(start + (anchor ? forward ? anchor.from : anchor.to : 0),
            base + (forward ? last.to : last.from));
        }
      }
      const pos = view.posAtCoords({ x, y }, false);
      return EditorSelection.single(start + (anchor ? pos <= start ? anchor.to : anchor.from : 0), pos);
    },
  };
}

export const mathMouseSelection = EditorView.mouseSelectionStyle.of((view, down): MouseSelectionStyle | null => {
  if (down.button !== 0 || down.shiftKey || down.detail !== 1 || !(down.target instanceof Element)) return null;
  const dom = down.target.closest<HTMLElement>(".annotation-formula");
  if (!dom && !view.contentDOM.querySelector(".annotation-formula")) return null;
  const style = gesture(view, down, dom);
  if (style) view.dom.setAttribute("data-selecting-formula", "");
  return style;
});

// A short tap edits the source. A hold selects the symbol and permits a
// drag. Let an immediate swipe scroll the editor or a wide equation.
export function enableMathTouch(dom: HTMLElement, view: EditorView) {
  let timer = 0, down: Touch | undefined, drag: ReturnType<typeof gesture> = null;
  function stop() {
    window.clearTimeout(timer);
    down = undefined;
    drag = null;
  }
  dom.addEventListener("touchstart", event => {
    stop();
    if (event.touches.length !== 1) return;
    down = event.touches[0];
    timer = window.setTimeout(() => {
      if (!down || !dom.isConnected) return;
      drag = gesture(view, down, dom);
      if (!drag) return;
      view.focus();
      view.dispatch({ selection: drag.get(down, true), userEvent: "select.pointer" });
    }, 260);
  }, { passive: true });
  dom.addEventListener("touchmove", event => {
    if (!down || event.touches.length !== 1) return stop();
    const point = event.touches[0];
    if (drag) {
      event.preventDefault();
      view.dispatch({ selection: drag.get(point, true), userEvent: "select.pointer" });
    } else if (Math.hypot(point.clientX - down.clientX, point.clientY - down.clientY) > 6) stop();
  }, { passive: false });
  dom.addEventListener("touchend", event => { if (drag) event.preventDefault(); stop(); });
  dom.addEventListener("touchcancel", stop);
  dom.addEventListener("contextmenu", event => { if (drag) event.preventDefault(); });
}
