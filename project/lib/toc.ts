import katex from "katex";
import rehypeSlug from "rehype-slug";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { dropHomeworkTopicComments, parseHomeworkTopic } from "./homework-topic";
import type { Book, Chapter, Lang } from "@/content/types";
import { chapterNumberLabel } from "./chapter-label";
import { availableLangs } from "./language";

const headingParser = unified().use(remarkParse).use(remarkGfm).use(remarkCjkFriendly).use(remarkMath)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(() => dropHomeworkTopicComments).use(rehypeSlug);

export interface TocItem {
  id: string;
  text: string;
  html: string;
  depth: 2 | 3;
}

export interface DirectorySection {
  id: string;
  text: string;
  html?: string;
  depth: 2 | 3;
}

export interface DirectoryItem {
  slug: string;
  number: string;
  group?: string;
  zh?: string;
  en?: string;
  sections?: Partial<Record<Lang, DirectorySection[]>>;
}

interface ScannedTocItem extends TocItem {
  /** Optional short description written directly below the heading. */
  topic?: string;
}

/** Keep the body's generated heading ids: homework comments must never shift a slug. */
function scanToc(markdown: string, lang: string): ScannedTocItem[] {
  const items: ScannedTocItem[] = [];
  const lines = markdown.split("\n");
  const tree = headingParser.runSync(headingParser.parse(markdown));

  const topicAfter = (start: number): string | undefined => {
    let index = start;
    while (index < lines.length && !lines[index].trim()) index += 1;
    return index < lines.length ? parseHomeworkTopic(lines[index]) : undefined;
  };

  for (const heading of tree.children) {
    if (heading.type !== "element" || (heading.tagName !== "h2" && heading.tagName !== "h3") ||
        !heading.position || typeof heading.properties.id !== "string") continue;
    const line = lines[heading.position.start.line - 1];
    const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;

    const raw = match[2].replace(/`/g, "").trim();
    if (!raw) continue;

    items.push({
      id: `${lang}-${heading.properties.id}`,
      text: plainInline(raw),
      html: renderInline(raw),
      depth: match[1].length === 2 ? 2 : 3,
      topic: topicAfter(heading.position.end.line),
    });
  }

  return items;
}

interface QuestionLabel {
  text: string;
  html: string;
}

/**
 * Homework headings come in several deliberately different shapes: numbered
 * questions, lettered OJ problems, and numbered parts such as 1.(5). A short
 * topic can be attached with `<!-- homework-topic: ... -->` under the heading;
 * the heading text and its generated slug stay untouched.
 */
function questionLabel(item: ScannedTocItem): QuestionLabel | undefined {
  const text = item.text.trim();

  if (/^[A-Z]$/.test(text)) return { text, html: escapeHtml(text) };

  const named = /^(?:题目\s*(\d+)|题\s*(\d+)|第\s*(\d+)\s*题)/.exec(text);
  if (named) {
    const label = `题目 ${Number(named[1] ?? named[2] ?? named[3])}`;
    return { text: label, html: label };
  }

  const scored = item.topic && /^([一二三四五六七八九十])、\s*[（(]\s*\d+\s*分\s*[）)]$/.exec(text);
  if (scored) {
    const label = `题目 ${"一二三四五六七八九十".indexOf(scored[1]) + 1}`;
    return { text: label, html: label };
  }

  const numbered = /^(\d+)\s*[.．、]\s*(.*)$/.exec(text);
  if (!numbered) return undefined;
  const part = /^[（(]\s*(\d+)\s*[）)]/.exec(numbered[2]);
  const label = part
    ? `题目 ${Number(numbered[1])}（${Number(part[1])}）`
    : `题目 ${Number(numbered[1])}`;
  return { text: label, html: label };
}

function withTopic(item: ScannedTocItem, label: QuestionLabel): TocItem {
  const topic = item.topic?.trim();
  if (!topic) return { id: item.id, text: label.text, html: label.html, depth: item.depth };
  return {
    id: item.id,
    text: `${label.text} · ${plainInline(topic)}`,
    html: `${label.html} · ${renderInline(topic)}`,
    depth: item.depth,
  };
}

/** Sections that must never become a question-type group even if they contain h3 steps. */
const NON_QUESTION_SECTIONS =
  /^(解|解答|解析|小结|课堂小结|本章小结|本次小结|资料|相关资料|说明|误区|易错点|本章要点|待确认清单|原始资料)$/;

/**
 * Homework navigation keeps question anchors and, for grouped outlines, the
 * question-type heading that owns them. Solution substeps (`解`, numbered
 * subparts) are never promoted to the question level.
 */
export function buildHomeworkToc(markdown: string, lang: string): TocItem[] {
  const scanned = scanToc(markdown, lang);
  const items: TocItem[] = [];

  for (let index = 0; index < scanned.length; index += 1) {
    const item = scanned[index];
    if (item.depth !== 2) continue;

    const question = questionLabel(item);
    if (question) {
      items.push(withTopic(item, question));
      continue;
    }
    if (NON_QUESTION_SECTIONS.test(item.text.trim())) continue;

    const children: TocItem[] = [];
    for (let child = index + 1; child < scanned.length && scanned[child].depth === 3; child += 1) {
      const childQuestion = questionLabel(scanned[child]);
      if (childQuestion) children.push(withTopic(scanned[child], childQuestion));
    }
    if (!children.length) continue;

    // A non-question h2 is a question-type group only when it owns questions.
    items.push({ id: item.id, text: item.text, html: item.html, depth: 2 });
    items.push(...children);
  }

  return items;
}

const INLINE_MATH_SPLIT = /(\$[^$\n]+\$)/;
const INLINE_MATH_STRIP = /\$([^$\n]+)\$/g;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * 目录标题里的 $...$ 在服务端渲染成 KaTeX 标记，
 * 客户端只拿到 HTML，不必把 katex JS 打进 bundle。
 */
function renderInline(raw: string): string {
  return raw
    .split(INLINE_MATH_SPLIT)
    .map((segment, index) => {
      if (index % 2 === 1) {
        return katex.renderToString(segment.slice(1, -1), {
          throwOnError: false,
          displayMode: false,
        });
      }
      return escapeHtml(segment);
    })
    .join("");
}

function plainInline(raw: string): string {
  return raw.replace(INLINE_MATH_STRIP, "$1");
}

function compactMathHtml(html: string): string | undefined {
  if (!html.includes("katex")) return undefined;
  // Strip MathML from cross-chapter directory entries to keep page HTML compact
  // while preserving visual KaTeX rendering; plain text stays in `text`.
  return html.replace(/<span class="katex-mathml">[\s\S]*?<\/span>/g, "");
}

/**
 * 从 Markdown 中提取 h2 / h3，并按 rehype-slug 的规则生成 id。
 * 双语章节在 id 前加语言前缀，避免两版正文出现重复锚点。
 */
export function buildToc(markdown: string, lang: string): TocItem[] {
  return scanToc(markdown, lang).map(({ id, text, html, depth }) => ({
    id,
    text,
    html,
    depth,
  }));
}

export function buildChapterOutline(book: string, chapter: Chapter) {
  const langs = availableLangs(chapter.versions);
  const bilingual = langs.length > 1;
  const translation = bilingual ? undefined : chapter.translation;
  const toc = chapter.group === "homework" ||
    (book === "campus-linear-algebra-analytic-geometry" && (chapter.slug === "exercise-slides" || chapter.group === "exam"))
    ? buildHomeworkToc : buildToc;
  return {
    langs,
    bilingual,
    hasTranslation: Boolean(translation),
    tocs: langs.map((lang) => ({ lang, items: toc(chapter.versions[lang]!.body, lang) })),
    translationToc: translation ? toc(translation.body, "en") : [],
  };
}

const bookDirectoryCache = new WeakMap<Book, DirectoryItem[]>();

export function buildBookDirectory(book: Book): DirectoryItem[] {
  const cached = bookDirectoryCache.get(book);
  if (cached) return cached;
  const entries: DirectoryItem[] = book.chapters.map((chapter) => {
    const outline = buildChapterOutline(book.slug, chapter);
    const sections: Partial<Record<Lang, DirectorySection[]>> = {};
    for (const { lang, items } of outline.tocs) {
      if (!items.length) continue;
      sections[lang] = items.map((item) => {
        const html = compactMathHtml(item.html);
        return html
          ? { id: item.id, text: item.text, html, depth: item.depth }
          : { id: item.id, text: item.text, depth: item.depth };
      });
    }
    return {
      slug: chapter.slug,
      number: chapterNumberLabel(chapter),
      group: chapter.group,
      zh: chapter.versions.zh?.title,
      en: chapter.versions.en?.title,
      sections: Object.keys(sections).length ? sections : undefined,
    };
  });
  bookDirectoryCache.set(book, entries);
  return entries;
}
