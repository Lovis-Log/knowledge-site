import ReactMarkdown, { type ExtraProps, type Options } from "react-markdown";
import { memo } from "react";
import katex from "katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import type { Lang } from "@/content/types";
import { dropHomeworkTopicComments } from "@/lib/homework-topic";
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
function rehypeLangIds(options: { lang: string }) {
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

function MathFormula({ tex, display = false }: { tex: string; display?: boolean }) {
  const name = display ? "katex-display" : "katex";
  const opening = `<span class="${name}">`;
  const settings = { displayMode: display, trust: false, strict: "ignore" as const };
  let html = "";
  let errorMessage: string | undefined;
  try {
    html = katex.renderToString(tex, settings);
  } catch (error) {
    errorMessage = String(error);
    try { html = katex.renderToString(tex, { ...settings, throwOnError: false }); }
    catch { /* Keep the source expression visible if recovery fails. */ }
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
  img: ({ node: _node, src, alt, title }) => (
    <ZoomImage src={typeof src === "string" ? src : undefined} alt={alt} title={title} />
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
    [rehypeLangIds, { lang }],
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
