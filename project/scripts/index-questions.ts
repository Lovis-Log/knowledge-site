import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import type { Element, Root } from "hast";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import { Window } from "happy-dom";
import { loadBooks } from "../lib/notes";
import { rehypeStudyBlocks } from "../lib/campus-folds";
import { consumeStudyBoundaries } from "../lib/study-boundary-comments";
import { studyBlockProfile } from "../lib/study-blocks";
import {
  dropHomeworkTopicComments,
  parseHomeworkTopic,
} from "../lib/homework-topic";
import { classifyBlockquote } from "../lib/note-emphasis";
import { discoverKnowledgeCards } from "../lib/favorite-cards-dom";
import { sourceStart, questionStem, type Question } from "../lib/questions";

// Persist identities beside the generated locations. Only the first import adopts legacy DOM keys.
const file = "content/question-index.json";
type Index = Record<
  string,
  { digest: string; questions: (Question & { fingerprint: string })[] }
>;
const previous: Index = existsSync(file)
  ? JSON.parse(readFileSync(file, "utf8"))
  : {};
const result: Index = {};
const hash = (s: string) =>
  createHash("sha256").update(s).digest("hex").slice(0, 24);
const parser = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkCjkFriendly)
  .use(remarkMath)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeSlug);
const win = new Window();
const doc = win.document;
const answerCue =
  /^(?:>\s*)?(?:#{2,6}\s+)?(?:\*\*)?(?:(?:参考|教师|教材|课件|补充|标准|原书|官方|原题|老师)?(?:解答|答案|解析|证明|解法|参考程序|解题思路)|(?:AI|人工智能)\s*补充(?:解答|答案|解析|证明|解|证)?|补充说明|解|答|证|(?:Instructor(?:['’]s)?|Teacher(?:['’]s)?|Lecturer(?:['’]s)?|Slide|Textbook)\s+(?:worked\s+)?(?:solution|answer|proof)s?|AI[\s-]*supplement(?:al)?(?:\s+(?:solution|proof))?|Reference answer|Suggested answer|Solution|Answer|Proof)(?=[*（(：:\s.。]|$)/i;
const part = /^(?:#{2,6}\s+|\*\*)(?:\d+[.．])?[（(]\s*\d+\s*[)）]/;
const isHeading = (s: string) => /^#{2,6}\s/.test(s);
function lastOffset(node: Element): number {
  if (node.position) return node.position.end.offset!;
  return Math.max(
    0,
    ...node.children.map((n) => (n.type === "element" ? lastOffset(n) : 0)),
  );
}
function textOf(node: Element): string {
  return node.children
    .map((n) =>
      n.type === "text" ? n.value : n.type === "element" ? textOf(n) : "",
    )
    .join("");
}

for (const book of loadBooks())
  for (const chapter of book.chapters) {
    const profile = studyBlockProfile(book.slug, {
      isOriginal: chapter.tags?.includes("原文"),
    });
    if (!profile) continue;
    const root = doc.createElement("div");
    const views = Object.entries(chapter.versions).map(([lang, version]) => {
      const body = version.body;
      const path = [book.slug, chapter.slug, lang].join("/");
      const tree = parser.runSync(parser.parse(body)) as Root;
      dropHomeworkTopicComments(tree);
      consumeStudyBoundaries(tree);
      const blocks = tree.children.filter(
        (n): n is Element => n.type === "element",
      );
      const readingItems =
        profile === "english-news"
          ? blocks
              .filter((n) => n.tagName === "ol")
              .flatMap((n) =>
                n.children.filter(
                  (c): c is Element =>
                    c.type === "element" && c.tagName === "li",
                ),
              )
              .filter((n) =>
                /\n\s*(?:\*\*)?(?:定位|Location)\s*[：:]/.test(
                  body.slice(sourceStart(n), lastOffset(n)),
                ),
              )
          : [];
      const rows = blocks.map((n) => ({
        start: sourceStart(n)!,
        s: body.slice(sourceStart(n), lastOffset(n)).trim(),
      }));
      rehypeStudyBlocks({ profile, questions: version.questions })(tree);
      // Reproduce the original card discovery order without producing KaTeX or executing article HTML.
      const view = doc.createElement("div");
      view.setAttribute("data-highlight-view", lang);
      root.appendChild(view);
      const examples = new Map<number, Element>();
      function visit(node: Element) {
        const props = node.properties;
        if (/^h[1-6]$/.test(node.tagName)) {
          const h = doc.createElement(node.tagName);
          h.id = lang + "-" + props.id;
          view.appendChild(h);
        }
        const label =
          node.tagName === "blockquote"
            ? textOf(node)
                .trim()
                .split(/[\s：:]/)[0]
            : "";
        const meta = classifyBlockquote(label);
        if (
          props["data-card-kind"] === "example" ||
          meta.cardKind === "problem"
        ) {
          const el = doc.createElement("div");
          el.className = "math-item-card";
          el.setAttribute("data-card-kind", "example");
          el.setAttribute(
            "data-card-label",
            String(props["data-card-label"] ?? label),
          );
          el.setAttribute("data-start", String(sourceStart(node)));
          view.appendChild(el);
          examples.set(sourceStart(node)!, node);
        }
        for (const child of node.children)
          if (child.type === "element") visit(child);
      }
      for (const n of tree.children) if (n.type === "element") visit(n);
      return { lang, path, body, rows, examples, readingItems };
    });
    const old = discoverKnowledgeCards(root as unknown as HTMLElement);
    for (const { lang, path, body, rows, examples, readingItems } of views) {
      const questions: Index[string]["questions"] = [];
      const prior = previous[path]?.questions ?? [];
      const used = new Set<string>();
      function add(q: Omit<Question, "key">, legacy?: string) {
        const prompt = questionStem(body, { ...q, key: "" });
        if (!prompt || q.answer <= q.start || q.end < q.answer) return;
        const normalized = prompt
            .replace(/<!--.*?-->/g, "")
            .replace(
              /^(?:#+\s*|\*\*)?(?:第\s*\d+\s*题|[（(]\d+[）)]|[A-Z]\b)/gm,
              "",
            )
            .replace(/\s/g, "");
        const fingerprint = hash(normalized);
        // A literal blank used to be written as raw underscores. Reuse that
        // key only when an exact match for the escaped prompt is unavailable.
        const findUnused = (id: string) =>
          prior.find((item) => item.fingerprint === id && !used.has(item.key));
        const legacyBlank = normalized.replace(/(?:\\_){3,}/g, (line) => line.replaceAll("\\", ""));
        const existing = findUnused(fingerprint) ??
          (legacyBlank !== normalized ? findUnused(hash(legacyBlank)) : undefined);
        const key =
          existing?.key ??
          (legacy && !prior.length
            ? legacy
            : "card-q-" + randomUUID().slice(0, 13));
        if (used.has(key))
          throw Error("Duplicate question " + path + " " + key);
        used.add(key);
        questions.push({ key, fingerprint, ...q });
      }
      for (const li of readingItems) {
        const start = sourceStart(li)!;
        const end = lastOffset(li);
        const answer =
          start + body.slice(start, end).search(/\n\s*(?:\*\*)?(?:定位|Location)\s*[：:]/);
        add({ start, answer, end });
      }
      const starts = rows.map((r) => r.start);
      const at = (i: number) => starts[i] ?? body.length;
      const solutions = rows.map((r) => answerCue.test(r.s));
      const homework = chapter.group === "homework" || chapter.group === "exam";
      let selfCheck = false;
      const checks = rows.map(({ s }, i) => {
        if (/^##\s/.test(s))
          selfCheck =
            /^##\s+(理解检验|自测|课后思考|思考题|Check Your Understanding|Self-Check)/i.test(
              s,
            );
        return (
          selfCheck &&
          /^\*\*\s*(?:Q\s*)?\d+[.．、):：]/i.test(s) &&
          !solutions[i]
        );
      });
      const anchors = rows.map(({ s, start }, i) => {
        if (checks[i] || examples.has(start)) return true;
        if (solutions[i]) return false;
        // Review sheets can name a question by topic instead of assigning it a number.
        if (/^###\s/.test(s) && (/^【(?:单选|多选|判断|填空)题】/.test(rows[i + 1]?.s ?? "") ||
            (book.slug === "campus-discrete-mathematics" && chapter.slug === "10-final-review" &&
             !/^###\s+知识点/.test(s)))) return true;
        if (/^>\s*\*\*(?:题目|Problem)\*\*/i.test(s)) return true;
        if (
          isHeading(s) &&
          /^(?:#{2,6}\s+)(?:第\s*\d+\s*题|题目?\s*\d|(?:练习题?|习题|问题|Exercise|Problem|Question)\s*\d)/i.test(
            s,
          )
        )
          return true;
        // Lecture exercise sets can also pair a numbered subheading with its own solution.
        if (!homework && !/^###\s+[（(]\d+[）)]$/.test(s)) return false;
        if (/^###\s+(?:\d+[.．、]|教材第\s*\d+\s*题)/.test(s)) return true;
        if (
          isHeading(s) &&
          (/<!--\s*homework-topic/.test(body.slice(start, at(i + 1))) ||
            /^##\s+[A-Z]$/.test(s))
        )
          return true;
        if (!part.test(s)) return false;
        for (let j = i + 1; j < rows.length; j++) {
          if (solutions[j]) return !/补充说明/.test(rows[j].s.slice(0, 12));
          if (part.test(rows[j].s) || isHeading(rows[j].s)) break;
        }
        return false;
      });
      const offsetKeys = new Map(
        old
          .filter((c) => c.view === lang)
          .map((c) => [Number(c.element.dataset.start), c.key]),
      );
      let parent = -1,
        sharedEnd = -1;
      for (let i = 0; i < rows.length; i++) {
        const { s, start } = rows[i];
        if (!anchors[i]) continue;
        const example = examples.get(start);
        const sub = part.test(s) && !s.startsWith("## ");
        if (!sub && isHeading(s)) {
          parent = i;
          sharedEnd = -1;
        }
        let j = i + 1,
          a = -1;
        while (j < rows.length) {
          if (anchors[j] || /^###\s+知识点/.test(rows[j].s) || (/^##\s/.test(rows[j].s) && !solutions[j])) break;
          if (a < 0 && solutions[j]) a = j;
          j++;
        }
        if (example && example.tagName !== "blockquote") {
          const fold = example.children.find(
            (n) => n.type === "element" && n.properties["data-campus-fold"],
          );
          const end = lastOffset(example);
          const answer =
            fold?.type === "element" ? (sourceStart(fold) ?? end) : end;
          add(
            { start, answer: Math.min(answer, a < 0 ? end : at(a)), end },
            offsetKeys.get(start),
          );
          continue;
        }
        if (j === i + 1 && rows[j]?.s.startsWith("> **题目")) continue;
        if (sub && parent >= 0 && sharedEnd < 0) {
          if (solutions.slice(parent, i).some(Boolean)) continue;
          sharedEnd = i;
        }
        const common: [number, number] | undefined =
          sub && parent >= 0 && sharedEnd > parent
            ? [at(parent), at(sharedEnd)]
            : undefined;
        const title = isHeading(s) ? s.replace(/^#+\s*/, "") : "";
        const partNumber = sub
          ? s.match(/[（(]\s*(\d+)\s*[)）]/)?.[1]
          : undefined;
        const parentNumber = common
          ? rows[parent].s.match(/第\s*(\d+)\s*题/)?.[1]
          : undefined;
        const label =
          parentNumber && partNumber
            ? "第 " + parentNumber + "（" + partNumber + "）题"
            : title;
        const oj =
          example?.tagName === "blockquote" &&
          /^## [A-Z]$/.test(rows[i - 1]?.s ?? "");
        const topic = body
          .slice(oj ? at(i - 1) : common ? at(parent) : start, at(i + 1))
          .split("\n")
          .map(parseHomeworkTopic)
          .find(Boolean);
        if (
          a < 0 &&
          !checks[i] &&
          !example &&
          !(
            rows[i + 1]?.s.startsWith("**原题**") &&
            !part.test(rows[j]?.s ?? "")
          ) &&
          !/^>\s*\*\*题目/.test(s)
        )
          continue;
        const end = at(j);
        const answer = a < 0 ? end : at(a);
        add(
          {
            start,
            answer,
            end,
            common,
            title:
              oj && topic
                ? rows[i - 1].s.slice(3) + " · " + topic
                : label && topic
                  ? label + " · " + topic
                  : parentNumber && partNumber
                    ? label
                    : undefined,
          },
          offsetKeys.get(start),
        );
      }
      if (questions.length) result[path] = { digest: hash(body), questions };
    }
  }
if (process.argv.includes("--check")) {
  const changed = [
    ...new Set([...Object.keys(previous), ...Object.keys(result)]),
  ].filter(
    (path) => JSON.stringify(previous[path]) !== JSON.stringify(result[path]),
  );
  if (changed.length)
    throw Error(
      "Refresh and review question identities with npm run questions:index: " +
        changed.join(", "),
    );
} else
  writeFileSync(
    file,
    "{\n" +
      Object.entries(result)
        .map(
          ([path, value]) => JSON.stringify(path) + ":" + JSON.stringify(value),
        )
        .join(",\n") +
      "\n}\n",
  );
console.log(
  "Indexed",
  Object.keys(result).length,
  Object.values(result).reduce((n, v) => n + v.questions.length, 0),
);
