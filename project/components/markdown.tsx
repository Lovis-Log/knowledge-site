import ReactMarkdown, { defaultUrlTransform, type ExtraProps, type Options } from "react-markdown";
import { memo, type ReactNode } from "react";
import katex from "katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkBreaks from "remark-breaks";
import { remarkAnnotationFormat } from "@/lib/annotation-format";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import type { Lang } from "@/content/types";
import { recoverUnfencedCode } from "@/lib/annotation-code-recovery";
import { dropHomeworkTopicComments } from "@/lib/homework-topic";
import { enhanceInlineMath, escapeXmlText } from "@/lib/math-display";
import { noteEmphasis } from "@/lib/note-emphasis";
import { ZoomImage } from "./zoom-image";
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

/**
 * mdast-util-to-hast emits a newline text node after every `<br>` for readable
 * HTML. Annotation paragraphs preserve spaces with `white-space: pre-wrap`,
 * where that node would become a second line break. Drop it beside `<br>`.
 */
function rehypeTrimBreakNewlines() {
  return (tree: unknown) => {
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const parent = node as { children?: unknown[] };
      if (!Array.isArray(parent.children)) return;
      parent.children = parent.children.filter((child, index, children) => {
        const next = child as { type?: string; value?: string } | null;
        const previous = children[index - 1] as { type?: string; tagName?: string } | undefined;
        return !(next?.type === "text" && next.value === "\n" && previous?.type === "element" && previous.tagName === "br");
      });
      parent.children.forEach(walk);
    };
    walk(tree);
  };
}

export function MathFormula({ tex, display = false }: { tex: string; display?: boolean }) {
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
    return <span className={name} dangerouslySetInnerHTML={{ __html: html.slice(opening.length, -7) }} />;
  }
  return <span className="katex-error" style={{ color: "#cc0000" }} title={errorMessage}>{tex}</span>;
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

const components: Options["components"] = {
  code: inlineCode,
  strong: ({ node, children, ...props }) => {
    const label = codeText(node).trimStart();
    const cue = /^(?:定义|定理|引理|命题|推论|证明(?:思路)?|例题|解答|解|注意|提示|说明|结论)(?=$|[\s\d：:。．（(、])/u.test(label) ||
      /^(?:definition|theorem|lemma|proposition|corollary|proof(?: idea| sketch)?|example|solution|note|remark)(?=$|[\d\s.:。(（,])/i.test(label);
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
export const AnnotationMarkdown = memo(function AnnotationMarkdown({ markdown }: { markdown: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath, remarkAnnotationFormat, remarkBreaks]}
      rehypePlugins={[rehypeTrimBreakNewlines, [rehypeHighlight, { detect: false, ignoreMissing: true }]]}
      components={annotationComponents}
    >
      {recoverUnfencedCode(markdown)}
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

export const Markdown = memo(function Markdown({ markdown, lang, numberedParagraphs }: {
  markdown: string; lang: Lang; numberedParagraphs?: boolean;
}) {
  const rehypePlugins: Options["rehypePlugins"] = [
    rehypeDropHomeworkTopics,
    rehypeSlug,
    [rehypeArticleElements, { lang }],
    [rehypeHighlight, { detect: false, ignoreMissing: true }],
  ];

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={rehypePlugins}
      components={numberedParagraphs ? numberedParagraphComponents : components}
    >
      {markdown}
    </ReactMarkdown>
  );
});
