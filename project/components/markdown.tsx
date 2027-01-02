import type { Root as HtmlRoot, Element as HtmlElement } from "hast";
import ReactMarkdown, { defaultUrlTransform, type ExtraProps, type Options } from "react-markdown";
import { memo, useMemo, type ReactNode } from "react";
import katex from "katex";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkBreaks from "remark-breaks";
import { maskUnbalancedDisplayMath, remarkAnnotationFormat } from "@/lib/annotation-format";
import { rehypeCodeHighlight } from "@/lib/rehype-code-highlight";
import rehypeSlug from "rehype-slug";
import type { Lang } from "@/content/types";
import { recoverUnfencedCode } from "@/lib/annotation-code-recovery";
import { dropHomeworkTopicComments } from "@/lib/homework-topic";
import { consumeStudyBoundaries } from "@/lib/study-boundary-comments";
import { enhanceInlineMath, escapeXmlText } from "@/lib/math-display";
import { rehypeQuestions, type Question } from "@/lib/questions";
import { rehypeSearchHighlight } from "@/lib/rehype-search-highlight";
import { matchesSearchQuery, normalizeSearchQuery } from "@/lib/search-highlight";
import { rehypeStudyBlocks, rehypeVisibleStudyAids } from "@/lib/campus-folds";
import { classifyBlockquote, defaultNoteEmphasis as noteEmphasis } from "@/lib/note-emphasis";
import { FoldProof } from "./fold-proof";
import { ZoomImage } from "./zoom-image";
import { parseScene, type StudyBlockProfile } from "@/lib/study-blocks";
import { sceneProps } from "./interactive/scene-source";
import type { SceneSource } from "./interactive/types";
import { StudyScene } from "./study-scene";
import { CodeBlock } from "./code-block";

// Read highlighted HAST text, preserving indentation and trailing newlines.
type CodeTextNode = { value?: string; children?: ReadonlyArray<CodeTextNode> };
function codeText(node?: CodeTextNode): string {
  return typeof node?.value === 'string' ? node.value : node?.children?.map(codeText).join('') ?? '';
}

/**
 * 给标题 id 加语言前缀：双语章节两版正文同时在 DOM 中，
 * 不加前缀会出现重复锚点。
 */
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
      // An image-only Markdown link belongs in the lightbox, never around a button.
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

/**
 * `<!-- homework-topic: ... -->` feeds the homework table of contents.
 * ReactMarkdown keeps raw HTML nodes as text by default; drop this one comment
 * so it never prints above the question.
 */
function rehypeDropHomeworkTopics() {
  return (tree: unknown) => dropHomeworkTopicComments(tree);
}

// Keep Markdown parsing intact, then restore whitespace in ordinary paragraphs
// from the source line numbers. Leave lists, quotes and code indentation alone.
function rehypeAnnotationSpacing() {
  return (tree: HtmlRoot, file: { value: unknown }) => {
    const lines = String(file.value).split(/\r?\n/);
    function trimBreaks(parent: HtmlRoot | HtmlElement) {
      // mdast adds a formatting newline after <br>. With pre-wrap this
      // would create a second visible line break.
      for (let i = parent.children.length - 1; i >= 0; i--) {
        const child = parent.children[i], prev = parent.children[i - 1];
        if (child.type === "element") trimBreaks(child);
        else if (child.type === "text" && child.value === "\n" &&
            prev?.type === "element" && prev.tagName === "br") parent.children.splice(i, 1);
      }
    }
    trimBreaks(tree);
    const blocks = tree.children.filter(node => node.type === "element");
    const br = (): HtmlElement => ({ type: "element", tagName: "br", properties: {}, children: [] });
    blocks.forEach((block, index) => {
      if (block.tagName !== "p" || !block.position) return;
      const { start, end } = block.position;
      const last = blocks[index - 1]?.position?.end.line;
      // The paragraph margin already accounts for one blank line.
      const extra = last ? Math.max(0, start.line - last - 2) : start.line - 1;
      const content: HtmlElement["children"] = Array.from({ length: extra }, br);
      let line = start.line;
      function indent() {
        const spaces = lines[line - 1]?.match(/^[ \t]+/)?.[0];
        if (spaces) content.push({ type: "text", value: spaces });
      }
      indent();
      for (const child of block.children) {
        content.push(child);
        if (child.type === "element" && child.tagName === "br" && line < end.line) {
          line++;
          indent();
        }
      }
      if (index === blocks.length - 1) {
        for (let i = end.line; i < lines.length; i++) content.push(br());
      }
      block.children = content;
    });
  };
}

export function MathFormula({
  tex,
  display = false,
  highlightQuery,
}: {
  tex: string;
  display?: boolean;
  highlightQuery?: string;
}) {
  const name = display ? "katex-display" : "katex";
  const normalizedQuery = highlightQuery ? normalizeSearchQuery(highlightQuery) : "";
  const searchMatched = Boolean(normalizedQuery && matchesSearchQuery(tex, normalizedQuery));
  const opening = `<span class="${name}">`;
  const settings = { displayMode: display, trust: false, strict: "ignore" as const };
  const renderedTex = display ? tex : enhanceInlineMath(tex);
  let html = "";
  let errorMessage: string | undefined;
  try {
    html = katex.renderToString(renderedTex, settings);
  } catch (error) {
    errorMessage = String(error);
    try { html = katex.renderToString(tex, { ...settings, throwOnError: false }); }
    catch { /* Keep the source expression visible if recovery fails. */ }
  }
  if (html && renderedTex !== tex) {
    // Keep the author's original TeX inside MathML annotation for copy/selection fidelity.
    const originalAnnotation = `<annotation encoding="application/x-tex">${escapeXmlText(tex)}</annotation>`;
    html = html.replace(/<annotation encoding="application\/x-tex">[\s\S]*?<\/annotation>/, () => originalAnnotation);
  }
  // Use both visual glyphs and MathML directly, keeping the outer element
  // available to reading controls.
  if (html.startsWith(opening) && html.endsWith("</span>")) {
    const inner = html.slice(opening.length, -7);
    const tall = !display && /class="[^"]*\b(?:mfrac|op-limits)\b/.test(inner);
    const tagged = display && /class="[^"]*\btag\b/.test(inner);
    return (
      <span
        className={name}
        data-tall-math={tall ? "" : undefined}
        data-math-tagged={tagged ? "" : undefined}
        data-search-match={searchMatched ? "" : undefined}
        dangerouslySetInnerHTML={{ __html: inner }}
      />
    );
  }
  return (
    <span
      className="katex-error"
      style={{ color: "#cc0000" }}
      data-search-match={searchMatched ? "" : undefined}
      title={errorMessage}
    >
      {tex}
    </span>
  );
}

type MarkdownComponents = NonNullable<Options["components"]>;
const inlineCode: NonNullable<MarkdownComponents["code"]> = ({ node, children, ...props }) => {
  const classes = node?.properties.className;
  return Array.isArray(classes) && classes.includes("math-inline")
    ? <MathFormula tex={codeText(node)} />
    : <code {...props}>{children}</code>;
};

function displayMath(node: ExtraProps["node"]) {
  const child = node?.children[0];
  const classes = child?.type === "element" && child.properties.className;
  // Keep display math and fenced math compatible with the previous renderer.
  return child?.type === "element" && child.tagName === "code" &&
    Array.isArray(classes) && classes.includes("language-math")
    ? <MathFormula tex={codeText(child)} display />
    : undefined;
}

function studyScene(node: ExtraProps["node"], source: SceneSource, lang: Lang) {
  const child = node?.children[0];
  const classes = child?.type === "element" && child.properties.className;
  if (!Array.isArray(classes) || !classes.includes("language-interactive")) return;
  const config = parseScene(codeText(node));
  if (!config) return;
  const props = sceneProps(config, source, lang, node?.position?.start.line);
  return <StudyScene key={props.instance} {...props} />;
}

const components: Options["components"] = {
  code: inlineCode,
  strong: ({ node, children, ...props }) => {
    const label = codeText(node).trimStart();
    const cue = /^(?:定义|定理|引理|命题|推论|证明(?:思路)?|例题|解答|解|注意|提示|说明|结论|教师解答|教师证明|教师答案|AI\s*补充(?:解答|证明)?)(?=$|[\s\d：:。．（(、])/u.test(label) ||
      /^(?:definition|theorem|lemma|proposition|corollary|proof(?: idea| sketch)?|example|solution|note|remark|instructor(?:['’]s)? (?:solution|proof)|teacher(?:['’]s)? (?:solution|proof)|ai[\s-]*supplement(?:al)?(?:\s+(?:solution|proof))?)(?=$|[\d\s.:。(（,])/i.test(label);
    return <strong {...props} data-reading-cue={cue ? "" : undefined}>{children}</strong>;
  },
  blockquote: ({ node, children, ...props }) => {
    // Explicit editorial labels distinguish key takeaways from ordinary quotes.
    const paragraph = node?.children.find(
      (child) => child.type === "element" && child.tagName === "p",
    );
    const first = paragraph?.type === "element"
      ? paragraph.children.find((child) => child.type !== "text" || child.value.trim())
      : undefined;
    const label = first?.type === "element" && first.tagName === "strong"
      ? codeText(first)
      : "";
    return (
      <blockquote {...props} data-note-emphasis={noteEmphasis(label)}>
        {children}
      </blockquote>
    );
  },
  pre: ({ node, children, ...props }) => displayMath(node) ?? <CodeBlock code={codeText(node)} {...props}>{children}</CodeBlock>,
  img: ({ node, src, alt, title }) => (
    <ZoomImage src={typeof src === "string" ? src : undefined} alt={alt} title={title}
      href={defaultUrlTransform(String(node?.properties["data-source"] ?? ""))} />
  ),
  a: ({ node: _node, href, children, ...props }) => {
    const external = typeof href === "string" && /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        {...props}
        {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      >
        {children}
      </a>
    );
  },
  table: ({ node: _node, ...props }) => (
    <div className="table-wrap">
      <table {...props} />
    </div>
  ),
};

/**
 * Annotation panels are portaled next to the article, so their headings must
 * never take the article's anchors. Keep the visual level through ARIA only.
 */
function annotationHeading(level: number) {
  return function AnnotationHeading({ children }: { children?: ReactNode }) {
    return (
      <div className="annotation-md-heading" data-level={level} role="heading" aria-level={level}>
        {children}
      </div>
    );
  };
}

/** External images stay out of annotations; show their description as text. */
const annotationImg: NonNullable<MarkdownComponents["img"]> = ({ node: _node, alt }) => {
  const label = typeof alt === "string" && alt.trim() ? alt.trim() : "Image";
  return <span className="annotation-md-image" role="img" aria-label={label}>{label}</span>;
};

const annotationComponents: Options["components"] = {
  ...components,
  img: annotationImg,
  h1: annotationHeading(1),
  h2: annotationHeading(2),
  h3: annotationHeading(3),
  h4: annotationHeading(4),
  h5: annotationHeading(5),
  h6: annotationHeading(6),
};

/** Safe GFM/KaTeX for annotation text: no raw HTML, no heading IDs, no remote images. */
export const AnnotationMarkdown = memo(function AnnotationMarkdown({
  markdown,
  highlightQuery,
}: {
  markdown: string;
  highlightQuery?: string;
}) {
  const query = highlightQuery?.trim() ?? "";
  const rehypePlugins = useMemo<Options["rehypePlugins"]>(
    () =>
      query
        ? [rehypeAnnotationSpacing, rehypeCodeHighlight, [rehypeSearchHighlight, query]]
        : [rehypeAnnotationSpacing, rehypeCodeHighlight],
    [query],
  );
  const activeComponents = useMemo<Options["components"]>(() => {
    if (!query) return annotationComponents;
    return {
      ...annotationComponents,
      code: ({ node, children, ...props }) => {
        const classes = node?.properties.className;
        return Array.isArray(classes) && classes.includes("math-inline")
          ? <MathFormula tex={codeText(node)} highlightQuery={query} />
          : <code {...props}>{children}</code>;
      },
      pre: ({ node, children, ...props }) => {
        const child = node?.children[0];
        const classes = child?.type === "element" && child.properties.className;
        if (child?.type === "element" && child.tagName === "code" &&
          Array.isArray(classes) && classes.includes("language-math")) {
          return <MathFormula tex={codeText(child)} display highlightQuery={query} />;
        }
        return <CodeBlock code={codeText(node)} {...props}>{children}</CodeBlock>;
      },
    };
  }, [query]);
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath, remarkCjkFriendly, remarkAnnotationFormat, remarkBreaks]}
      rehypePlugins={rehypePlugins}
      components={activeComponents}
    >
      {maskUnbalancedDisplayMath(recoverUnfencedCode(markdown))}
    </ReactMarkdown>
  );
});

const numberedParagraphComponents: Options["components"] = {
  ...components,
  p: ({ node: _node, children, ...props }) => {
    const [first, ...rest] = Array.isArray(children) ? children : [children];
    const number = typeof first === "string" ? first.match(/^\[\d+\](?=\s)/)?.[0] : undefined;
    if (typeof first !== "string" || !number) return <p {...props}>{children}</p>;
    return <p {...props}><span className="news-paragraph-number">{number}</span>{first.slice(number.length)}{rest}</p>;
  },
};

/** Summaries share the body math renderer, without paragraph or code-block layout. */
export function InlineMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      components={{
        code: inlineCode,
        pre: ({ node, ...props }) => displayMath(node) ?? <pre {...props} />,
        p: ({ children }) => <span>{children}</span>,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}

const campusFoldDiv: NonNullable<MarkdownComponents["div"]> = ({ node, children, ...props }) => {
  const properties = node?.properties;
  if (properties && (properties["data-campus-fold"] === "true" || properties.dataCampusFold === "true")) {
    const label = String(properties["data-fold-label"] ?? properties.dataFoldLabel ?? "证明");
    const labelEnRaw = properties["data-fold-en"] ?? properties.dataFoldEn;
    const kindRaw = properties["data-fold-kind"] ?? properties.dataFoldKind;
    return (
      <FoldProof
        label={label}
        labelEn={typeof labelEnRaw === "string" ? labelEnRaw : undefined}
        kind={typeof kindRaw === "string" ? kindRaw : undefined}
      >
        {children}
      </FoldProof>
    );
  }
  return <div {...props}>{children}</div>;
};

const campusOverrides: MarkdownComponents = {
  blockquote: ({ node, children, className, ...props }) => {
    // Explicit editorial labels distinguish key takeaways, pitfalls, theorems, and proofs.
    const paragraph = node?.children.find(
      (child) => child.type === "element" && child.tagName === "p",
    );
    const first = paragraph?.type === "element"
      ? paragraph.children.find((child) => child.type !== "text" || child.value.trim())
      : undefined;
    const label = first?.type === "element" && first.tagName === "strong"
      ? codeText(first)
      : "";
    const meta = classifyBlockquote(label);
    const mergedClass = [className, meta.className].filter(Boolean).join(" ") || undefined;
    return (
      <blockquote
        {...props}
        className={mergedClass}
        data-note-emphasis={meta.emphasis}
        data-card-kind={meta.cardKind}
        data-card-label={meta.cardLabel}
      >
        {children}
      </blockquote>
    );
  },
  div: campusFoldDiv,
};

const campusInteractiveComponents: Options["components"] = {
  ...components,
  ...campusOverrides,
};

const numberedCampusInteractiveComponents: Options["components"] = {
  ...numberedParagraphComponents,
  ...campusOverrides,
};

export const Markdown = memo(function Markdown({
  markdown,
  sceneContext, sceneSnapshots,
  lang,
  numberedParagraphs,
  campusInteractive,
  questions,
  studyProfile,
  inlineTranslations,
}: {
  markdown: string;
  lang: Lang;
  numberedParagraphs?: boolean;
  campusInteractive?: boolean;
  questions?: Question[];
  studyProfile?: StudyBlockProfile | null;
  inlineTranslations?: ReadonlyMap<number, string>;
} & SceneSource) {
  const activeProfile: StudyBlockProfile | null =
    studyProfile ?? (campusInteractive ? "campus-stem" : null);
  const enableStudy = Boolean(activeProfile);
  const rehypePlugins: Options["rehypePlugins"] = [
    rehypeDropHomeworkTopics,
    () => consumeStudyBoundaries,
    rehypeSlug,
    [rehypeArticleElements, { lang }],
    rehypeCodeHighlight,
    ...(activeProfile
      ? [[rehypeStudyBlocks, { profile: activeProfile, inlineTranslations, questions, article: true }] as [typeof rehypeStudyBlocks, NonNullable<Parameters<typeof rehypeStudyBlocks>[0]>]]
      : []),
    ...(activeProfile && questions ? [[rehypeQuestions, questions] as [typeof rehypeQuestions, Question[]]] : []),
    ...(activeProfile ? [rehypeVisibleStudyAids] : []),
  ];

  const activeComponents = useMemo(() => enableStudy
    ? {
        ...(numberedParagraphs ? numberedCampusInteractiveComponents : campusInteractiveComponents),
        pre: (({ node, children, ...props }) => studyScene(node, {sceneContext, sceneSnapshots}, lang) ??
          displayMath(node) ?? <CodeBlock code={codeText(node)} {...props}>{children}</CodeBlock>) as MarkdownComponents["pre"],
      }
    : (numberedParagraphs ? numberedParagraphComponents : components), [enableStudy, numberedParagraphs, sceneContext, sceneSnapshots, lang]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath, remarkCjkFriendly]}
      rehypePlugins={rehypePlugins}
      components={activeComponents}
    >
      {markdown}
    </ReactMarkdown>
  );
});
