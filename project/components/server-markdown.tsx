import type { Element as HtmlElement, Root as HtmlRoot, RootContent } from "hast";
import { createElement, Fragment, type ReactNode } from "react";
import katex from "katex";
import { defaultUrlTransform } from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import type { Lang } from "@/content/types";
import { rehypeStudyBlocks, rehypeVisibleStudyAids } from "@/lib/campus-folds";
import { dropHomeworkTopicComments } from "@/lib/homework-topic";
import { consumeStudyBoundaries } from "@/lib/study-boundary-comments";
import { enhanceInlineMath, escapeXmlText } from "@/lib/math-display";
import { classifyBlockquote, defaultNoteEmphasis as noteEmphasis } from "@/lib/note-emphasis";
import { rehypeQuestions, type Question } from "@/lib/questions";
import { rehypeCodeHighlight } from "@/lib/rehype-code-highlight";
import { parseScene, type StudyBlockProfile } from "@/lib/study-blocks";
import { CodeBlock } from "./code-block";
import { FoldProof } from "./fold-proof";
import type { SceneSource } from "./interactive/types";
import { sceneProps } from "./interactive/scene-source";
import { StudyScene } from "./study-scene";
import { ZoomImage } from "./zoom-image";

type CodeTextNode = { value?: string; children?: ReadonlyArray<CodeTextNode> };
function codeText(node?: CodeTextNode): string {
  return typeof node?.value === "string"
    ? node.value
    : node?.children?.map(codeText).join("") ?? "";
}

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

const READING_CUE_ZH =
  /^(?:定义|定理|引理|命题|推论|证明(?:思路)?|例题|解答|解|注意|提示|说明|结论|教师解答|教师证明|教师答案|AI\s*补充(?:解答|证明)?)(?=$|[\s\d：:。．（(、])/u;
const READING_CUE_EN =
  /^(?:definition|theorem|lemma|proposition|corollary|proof(?: idea| sketch)?|example|solution|note|remark|instructor(?:['’]s)? (?:solution|proof)|teacher(?:['’]s)? (?:solution|proof)|ai[\s-]*supplement(?:al)?(?:\s+(?:solution|proof))?)(?=$|[\d\s.:。(（,])/i;

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderKatexMarkup(tex: string, display = false): string {
  const name = display ? "katex-display" : "katex";
  const opening = `<span class="${name}">`;
  const settings = { displayMode: display, trust: false, strict: "ignore" as const };
  const renderedTex = display ? tex : enhanceInlineMath(tex);
  let html = "";
  let errorMessage: string | undefined;
  try {
    html = katex.renderToString(renderedTex, settings);
  } catch (error) {
    errorMessage = String(error);
    try {
      html = katex.renderToString(tex, { ...settings, throwOnError: false });
    } catch {
      /* Keep source expression visible if recovery fails. */
    }
  }
  if (html && renderedTex !== tex) {
    const originalAnnotation = `<annotation encoding="application/x-tex">${escapeXmlText(tex)}</annotation>`;
    html = html.replace(
      /<annotation encoding="application\/x-tex">[\s\S]*?<\/annotation>/,
      () => originalAnnotation,
    );
  }
  if (html.startsWith(opening) && html.endsWith("</span>")) {
    const inner = html.slice(opening.length, -7);
    const tall = !display && /class="[^"]*\b(?:mfrac|op-limits)\b/.test(inner);
    const tagged = display && /class="[^"]*\btag\b/.test(inner);
    const attrs =
      `class="${name}"` +
      (tall ? ' data-tall-math=""' : "") +
      (tagged ? ' data-math-tagged=""' : "");
    return `<span ${attrs}>${inner}</span>`;
  }
  const titleAttr = errorMessage ? ` title="${escapeHtmlAttr(errorMessage)}"` : "";
  return `<span class="katex-error" style="color:#cc0000"${titleAttr}>${escapeHtmlText(tex)}</span>`;
}

function rehypeArticleElements(options: { lang: string }) {
  return (tree: unknown) => {
    const prefix = `${options.lang}-`;
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const element = node as {
        type?: string;
        tagName?: string;
        properties?: Record<string, unknown>;
        children?: unknown[];
      };
      if (
        element.type === "element" &&
        typeof element.tagName === "string" &&
        /^h[1-6]$/.test(element.tagName) &&
        element.properties &&
        typeof element.properties.id === "string"
      ) {
        element.properties.id = `${prefix}${element.properties.id}`;
      }
      if (element.tagName === "a" && element.children?.length === 1) {
        const child = element.children[0] as typeof element;
        if (child.tagName === "img" && child.properties) {
          element.tagName = "img";
          element.properties = { ...child.properties, "data-source": element.properties?.href };
          element.children = [];
        }
      }
      if (Array.isArray(element.children)) element.children.forEach(walk);
    };
    walk(tree);
  };
}

function rehypeDropHomeworkTopics() {
  return (tree: unknown) => dropHomeworkTopicComments(tree);
}

function classListOf(properties?: Record<string, unknown>): string[] {
  const raw = properties?.className;
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") return raw.split(/\s+/).filter(Boolean);
  return [];
}

function isDisplayMathPre(el: HtmlElement): HtmlElement | null {
  if (el.tagName !== "pre") return null;
  const child = el.children[0];
  if (child?.type !== "element" || child.tagName !== "code") return null;
  return classListOf(child.properties).includes("language-math") ? child : null;
}

function isStudyScenePre(el: HtmlElement, enableStudy: boolean): ReturnType<typeof parseScene> | null {
  if (!enableStudy || el.tagName !== "pre") return null;
  const child = el.children[0];
  if (child?.type !== "element" || child.tagName !== "code") return null;
  if (!classListOf(child.properties).includes("language-interactive")) return null;
  return parseScene(codeText(el as unknown as CodeTextNode));
}

function isFoldDiv(el: HtmlElement, enableStudy: boolean): boolean {
  if (!enableStudy || el.tagName !== "div") return false;
  const props = el.properties;
  return Boolean(props && (props["data-campus-fold"] === "true" || props.dataCampusFold === "true"));
}

function blockquoteLabel(el: HtmlElement): string {
  const paragraph = el.children.find(
    (child): child is HtmlElement => child.type === "element" && child.tagName === "p",
  );
  const first = paragraph?.children.find(
    (child) => child.type !== "text" || child.value.trim().length > 0,
  );
  return first?.type === "element" && first.tagName === "strong"
    ? codeText(first as unknown as CodeTextNode)
    : "";
}

function htmlAttrName(prop: string): string {
  if (prop === "className") return "class";
  if (prop === "htmlFor") return "for";
  if (prop === "tabIndex") return "tabindex";
  if (prop === "colSpan") return "colspan";
  if (prop === "rowSpan") return "rowspan";
  if (/^(?:data|aria)[A-Z]/.test(prop)) {
    return prop.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
  }
  return prop.toLowerCase();
}

function reactPropName(prop: string): string {
  if (prop === "class") return "className";
  if (prop === "for") return "htmlFor";
  if (prop === "tabindex") return "tabIndex";
  if (prop === "colspan") return "colSpan";
  if (prop === "rowspan") return "rowSpan";
  if (prop === "readonly") return "readOnly";
  if (/^(?:data|aria)[A-Z]/.test(prop)) {
    return prop.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
  }
  return prop;
}

function computeElementAttrs(
  el: HtmlElement,
  enableStudy: boolean,
): Record<string, string | boolean | number | undefined> {
  const out: Record<string, string | boolean | number | undefined> = {};
  const props = el.properties ?? {};
  for (const [key, raw] of Object.entries(props)) {
    if (raw === undefined || raw === null || raw === false) continue;
    if (key === "className" || key === "class") {
      const value = Array.isArray(raw) ? raw.map(String).join(" ") : String(raw);
      if (value) out.className = value;
      continue;
    }
    if (key === "href" && el.tagName === "a" && typeof raw === "string") {
      const safeHref = defaultUrlTransform(raw);
      out.href = safeHref;
      if (/^https?:\/\//.test(safeHref)) {
        out.target = "_blank";
        out.rel = "noreferrer noopener";
      }
      continue;
    }
    if (key === "src" && typeof raw === "string") {
      out.src = defaultUrlTransform(raw);
      continue;
    }
    if (raw === true) {
      out[reactPropName(key)] = true;
    } else if (Array.isArray(raw)) {
      out[reactPropName(key)] = raw.join(" ");
    } else if (typeof raw === "string" || typeof raw === "number") {
      out[reactPropName(key)] = raw;
    }
  }

  if (el.tagName === "strong") {
    const label = codeText(el as unknown as CodeTextNode).trimStart();
    if (READING_CUE_ZH.test(label) || READING_CUE_EN.test(label)) {
      out["data-reading-cue"] = "";
    }
  } else if (el.tagName === "blockquote") {
    const label = blockquoteLabel(el);
    if (enableStudy) {
      const meta = classifyBlockquote(label);
      const merged = [out.className, meta.className].filter(Boolean).join(" ") || undefined;
      if (merged) out.className = merged;
      if (meta.emphasis !== undefined) out["data-note-emphasis"] = meta.emphasis;
      if (meta.cardKind !== undefined) out["data-card-kind"] = meta.cardKind;
      if (meta.cardLabel !== undefined) out["data-card-label"] = meta.cardLabel;
    } else {
      const emphasis = noteEmphasis(label);
      if (emphasis !== undefined) out["data-note-emphasis"] = emphasis;
    }
  }

  return out;
}

function serializeAttrs(attrs: Record<string, string | boolean | number | undefined>): string {
  let out = "";
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    const name = htmlAttrName(key);
    if (value === true) out += ` ${name}`;
    else out += ` ${name}="${escapeHtmlAttr(String(value))}"`;
  }
  return out;
}

function serializeNodeHtml(
  node: RootContent,
  opts: { enableStudy: boolean; numberedParagraphs: boolean },
): string {
  if (node.type === "text") return escapeHtmlText(node.value);
  if (node.type === "comment") return "";
  if (node.type !== "element") {
    const raw = (node as { value?: unknown }).value;
    return typeof raw === "string" ? escapeHtmlText(raw) : "";
  }

  // Inline math span
  if (node.tagName === "code" && classListOf(node.properties).includes("math-inline")) {
    return renderKatexMarkup(codeText(node as unknown as CodeTextNode), false);
  }
  // Display math pre
  const mathChild = isDisplayMathPre(node);
  if (mathChild) {
    return renderKatexMarkup(codeText(mathChild as unknown as CodeTextNode), true);
  }

  const attrs = computeElementAttrs(node, opts.enableStudy);
  const tag = node.tagName;
  if (VOID_TAGS.has(tag)) {
    return `<${tag}${serializeAttrs(attrs)}>`;
  }

  let inner = "";
  if (tag === "p" && opts.numberedParagraphs) {
    const [first, ...rest] = node.children;
    if (first?.type === "text") {
      const numMatch = /^\[\d+\](?=\s)/.exec(first.value);
      if (numMatch) {
        const number = numMatch[0];
        inner =
          `<span class="news-paragraph-number">${escapeHtmlText(number)}</span>` +
          escapeHtmlText(first.value.slice(number.length)) +
          rest.map((child) => serializeNodeHtml(child, opts)).join("");
      } else {
        inner = node.children.map((child) => serializeNodeHtml(child, opts)).join("");
      }
    } else {
      inner = node.children.map((child) => serializeNodeHtml(child, opts)).join("");
    }
  } else {
    inner = node.children.map((child) => serializeNodeHtml(child, opts)).join("");
  }

  const html = `<${tag}${serializeAttrs(attrs)}>${inner}</${tag}>`;
  if (tag === "table") return `<div class="table-wrap">${html}</div>`;
  return html;
}

function markIslands(root: HtmlRoot, enableStudy: boolean): WeakSet<HtmlElement> {
  const islands = new WeakSet<HtmlElement>();
  const visit = (node: RootContent): boolean => {
    if (node.type !== "element") return false;
    let has =
      node.tagName === "img" ||
      isFoldDiv(node, enableStudy) ||
      (node.tagName === "pre" && !isDisplayMathPre(node));
    for (const child of node.children) {
      if (visit(child)) has = true;
    }
    if (has) islands.add(node);
    return has;
  };
  for (const child of root.children) visit(child);
  return islands;
}

function renderHastNode(
  node: RootContent,
  key: number,
  islands: WeakSet<HtmlElement>,
  opts: { enableStudy: boolean; numberedParagraphs: boolean; source: SceneSource; lang: Lang },
): ReactNode {
  if (node.type === "text") return node.value;
  if (node.type === "comment") return null;
  if (node.type !== "element") {
    const raw = (node as { value?: unknown }).value;
    return typeof raw === "string" ? raw : null;
  }

  // Client island: ZoomImage
  if (node.tagName === "img") {
    const props = node.properties ?? {};
    const src = typeof props.src === "string" ? defaultUrlTransform(props.src) : undefined;
    const alt = typeof props.alt === "string" ? props.alt : undefined;
    const title = typeof props.title === "string" ? props.title : undefined;
    const rawSource = props["data-source"] ?? props.dataSource;
    const href = defaultUrlTransform(String(rawSource ?? ""));
    return <ZoomImage key={key} src={src} alt={alt} title={title} href={href} />;
  }

  // Client island: FoldProof
  if (isFoldDiv(node, opts.enableStudy)) {
    const props = node.properties ?? {};
    const label = String(props["data-fold-label"] ?? props.dataFoldLabel ?? "证明");
    const labelEnRaw = props["data-fold-en"] ?? props.dataFoldEn;
    const kindRaw = props["data-fold-kind"] ?? props.dataFoldKind;
    return (
      <FoldProof
        key={key}
        label={label}
        labelEn={typeof labelEnRaw === "string" ? labelEnRaw : undefined}
        kind={typeof kindRaw === "string" ? kindRaw : undefined}
      >
        {node.children.map((child, idx) => renderHastNode(child, idx, islands, opts))}
      </FoldProof>
    );
  }

  // Pre: StudyScene island, static display math, or CodeBlock island
  if (node.tagName === "pre") {
    const scene = isStudyScenePre(node, opts.enableStudy);
    if (scene) {
      const props = sceneProps(scene, opts.source, opts.lang, node.position?.start.line);
      return <StudyScene key={props.instance} {...props} />;
    }
    const mathChild = isDisplayMathPre(node);
    if (mathChild) {
      const html = renderKatexMarkup(codeText(mathChild as unknown as CodeTextNode), true);
      const opening = '<span class="katex-display"';
      if (html.startsWith(opening) && html.endsWith("</span>")) {
        const gt = html.indexOf(">");
        const tagged = html.slice(0, gt).includes("data-math-tagged");
        return (
          <span
            key={key}
            className="katex-display"
            data-math-tagged={tagged ? "" : undefined}
            dangerouslySetInnerHTML={{ __html: html.slice(gt + 1, -7) }}
          />
        );
      }
      return <span key={key} dangerouslySetInnerHTML={{ __html: html }} />;
    }
    const preAttrs = computeElementAttrs(node, opts.enableStudy);
    const innerHtml = node.children.map((child) => serializeNodeHtml(child, opts)).join("");
    return (
      <CodeBlock key={key} code={codeText(node as unknown as CodeTextNode)} {...(preAttrs as Record<string, unknown>)}>
        <Fragment>
          {/* Preserve single <code> child without creating hundreds of hljs React Fibers */}
          {node.children.length === 1 && node.children[0].type === "element" && node.children[0].tagName === "code" ? (
            <code
              {...(computeElementAttrs(node.children[0], opts.enableStudy) as Record<string, unknown>)}
              dangerouslySetInnerHTML={{
                __html: node.children[0].children
                  .map((child) => serializeNodeHtml(child, opts))
                  .join(""),
              }}
            />
          ) : (
            <span dangerouslySetInnerHTML={{ __html: innerHtml }} />
          )}
        </Fragment>
      </CodeBlock>
    );
  }

  // Island-free element: compress entire subtree into ONE React element with exact HTML!
  if (!islands.has(node)) {
    if (node.tagName === "code" && classListOf(node.properties).includes("math-inline")) {
      const html = renderKatexMarkup(codeText(node as unknown as CodeTextNode), false);
      const opening = '<span class="katex"';
      if (html.startsWith(opening) && html.endsWith("</span>")) {
        const gt = html.indexOf(">");
        const tall = html.slice(0, gt).includes("data-tall-math");
        return (
          <span
            key={key}
            className="katex"
            data-tall-math={tall ? "" : undefined}
            dangerouslySetInnerHTML={{ __html: html.slice(gt + 1, -7) }}
          />
        );
      }
      return <span key={key} dangerouslySetInnerHTML={{ __html: html }} />;
    }

    const attrs = computeElementAttrs(node, opts.enableStudy);
    if (VOID_TAGS.has(node.tagName)) {
      return createElement(node.tagName, { ...attrs, key });
    }
    if (node.tagName === "table") {
      const tableHtml = serializeNodeHtml(node, opts);
      // serializeNodeHtml already wraps <table> in <div class="table-wrap">; extract inner table HTML.
      const innerTable = tableHtml.slice('<div class="table-wrap">'.length, -"</div>".length);
      return <div key={key} className="table-wrap" dangerouslySetInnerHTML={{ __html: innerTable }} />;
    }

    let inner = "";
    if (node.tagName === "p" && opts.numberedParagraphs && node.children[0]?.type === "text") {
      const first = node.children[0];
      const numMatch = /^\[\d+\](?=\s)/.exec(first.value);
      if (numMatch) {
        const number = numMatch[0];
        inner =
          `<span class="news-paragraph-number">${escapeHtmlText(number)}</span>` +
          escapeHtmlText(first.value.slice(number.length)) +
          node.children.slice(1).map((child) => serializeNodeHtml(child, opts)).join("");
      } else {
        inner = node.children.map((child) => serializeNodeHtml(child, opts)).join("");
      }
    } else {
      inner = node.children.map((child) => serializeNodeHtml(child, opts)).join("");
    }
    return createElement(node.tagName, {
      ...attrs,
      key,
      dangerouslySetInnerHTML: { __html: inner },
    });
  }

  // Container element with descendant client island(s): recurse on children.
  const attrs = computeElementAttrs(node, opts.enableStudy);
  let children: ReactNode[];
  if (node.tagName === "p" && opts.numberedParagraphs && node.children[0]?.type === "text") {
    const first = node.children[0];
    const numMatch = /^\[\d+\](?=\s)/.exec(first.value);
    if (numMatch) {
      const number = numMatch[0];
      children = [
        <span key="num" className="news-paragraph-number">{number}</span>,
        first.value.slice(number.length),
        ...node.children.slice(1).map((child, idx) => renderHastNode(child, idx + 1, islands, opts)),
      ];
    } else {
      children = node.children.map((child, idx) => renderHastNode(child, idx, islands, opts));
    }
  } else {
    children = node.children.map((child, idx) => renderHastNode(child, idx, islands, opts));
  }

  if (node.tagName === "table") {
    return (
      <div key={key} className="table-wrap">
        {createElement("table", attrs, ...children)}
      </div>
    );
  }
  return createElement(node.tagName, { ...attrs, key }, ...children);
}

/**
 * Server-only Markdown renderer for chapter pages.
 * Compiles Markdown + KaTeX + highlight.js + study blocks at build time so zero
 * Markdown/KaTeX/hljs JS is shipped to or executed on chapter client hydration,
 * while keeping interactive islands (FoldProof, ZoomImage, CodeBlock, StudyScene)
 * and exact DOM/MathML/highlight offsets 100% intact.
 */
export function ServerMarkdown({
  markdown,
  sceneContext, sceneSnapshots,
  lang,
  numberedParagraphs = false,
  questions,
  studyProfile,
  inlineTranslations,
}: {
  markdown: string;
  lang: Lang;
  numberedParagraphs?: boolean;
  questions?: Question[];
  studyProfile?: StudyBlockProfile | null;
  inlineTranslations?: ReadonlyMap<number, string>;
} & SceneSource) {
  const activeProfile: StudyBlockProfile | null = studyProfile ?? null;
  const enableStudy = Boolean(activeProfile);

  // Build unified processor matching components/markdown.tsx plugin order exactly.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let processor: any = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkCjkFriendly)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeDropHomeworkTopics)
    .use(() => consumeStudyBoundaries)
    .use(rehypeSlug)
    .use(rehypeArticleElements, { lang })
    .use(rehypeCodeHighlight);

  if (activeProfile) {
    processor = processor.use(rehypeStudyBlocks, { profile: activeProfile, inlineTranslations, questions, article: true });
    if (questions) processor = processor.use(rehypeQuestions, questions);
    processor = processor.use(rehypeVisibleStudyAids);
  }

  const tree = processor.runSync(processor.parse(markdown)) as HtmlRoot;
  const islands = markIslands(tree, enableStudy);
  const opts = { enableStudy, numberedParagraphs, source: { sceneContext, sceneSnapshots }, lang };

  return (
    <>
      {tree.children.map((child, index) => renderHastNode(child, index, islands, opts))}
    </>
  );
}

/**
 * Server-only inline Markdown renderer (e.g., chapter summaries) so pages that
 * render summaries on the server never pull client `markdown.tsx` / KaTeX /
 * highlight.js into their browser JS bundles.
 */
export function ServerInlineMarkdown({ children }: { children: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const processor: any = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkCjkFriendly)
    .use(remarkRehype, { allowDangerousHtml: true });
  const tree = processor.runSync(processor.parse(children)) as HtmlRoot;
  const opts = { enableStudy: false, numberedParagraphs: false };
  const parts: string[] = [];
  for (const node of tree.children) {
    if (node.type === "element" && node.tagName === "p") {
      parts.push(node.children.map((child) => serializeNodeHtml(child, opts)).join(""));
    } else {
      parts.push(serializeNodeHtml(node, opts));
    }
  }
  return <span dangerouslySetInnerHTML={{ __html: parts.join(" ") }} />;
}
