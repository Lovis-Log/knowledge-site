import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import React, { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";
import matter from "gray-matter";
import {
  CAMPUS_INTERACTIVE_BOOKS,
  isCampusInteractiveBook,
  openAncestorFolds,
  parseNumberedTranslations,
} from "../../lib/campus-folds";
import {
  campusBlockquoteFold,
  campusCardStarter,
  campusPlainProseFold,
  campusProseFold,
  classifyBlockquote,
  noteEmphasis,
} from "../../lib/note-emphasis";
import { indexHighlightText, type HighlightIndexMode } from "../../lib/highlight-anchor";
import { indexAnnotations } from "../../lib/reading-annotation-anchor";
import { Markdown } from "../../components/markdown";
import { ServerMarkdown } from "../../components/server-markdown";
import { PRO_COURSE_STUDY_BOOKS, studyBlockProfile } from "../../lib/study-blocks";
import { discoverKnowledgeCards } from "../../lib/favorite-cards-dom";
import { ReadingLayout } from "../../components/reading-layout";

const REPO_ROOT = join(import.meta.dirname, "..", "..", "..");

function setupDom(html = "<!doctype html><html><body></body></html>") {
  const win = new Window({ url: "https://lovismind.example/books/campus-mathematical-analysis/04-sequences-and-limits/" });
  win.document.write(html);
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    Element: globalThis.Element,
    HTMLElement: globalThis.HTMLElement,
    Text: globalThis.Text,
    MutationObserver: globalThis.MutationObserver,
    CustomEvent: globalThis.CustomEvent,
    Event: globalThis.Event,
    IS_REACT_ACT_ENVIRONMENT: (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT,
  };
  Object.assign(globalThis, {
    window: win,
    document: win.document,
    Node: win.Node,
    Element: win.Element,
    HTMLElement: win.HTMLElement,
    Text: win.Text,
    MutationObserver: win.MutationObserver,
    CustomEvent: win.CustomEvent,
    Event: win.Event,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  return {
    win,
    cleanup() {
      win.close();
      for (const [k, v] of Object.entries(previous)) {
        if (v === undefined) delete (globalThis as Record<string, unknown>)[k];
        else (globalThis as Record<string, unknown>)[k] = v;
      }
    },
  };
}

test("study interactive book scope includes all 23 books across four sections and excludes engineering drawing", () => {
  assert.equal(CAMPUS_INTERACTIVE_BOOKS.length, 5);
  for (const slug of [
    "campus-mathematical-analysis",
    "campus-linear-algebra-analytic-geometry",
    "campus-basic-physics",
    "campus-discrete-mathematics",
    "campus-cpp-programming",
    "mit-linear-algebra",
    "agent-engineering",
    "english-news-reading",
    "personal-selection",
  ]) {
    assert.equal(isCampusInteractiveBook(slug), true, slug);
  }
  assert.equal(isCampusInteractiveBook("campus-engineering-drawing"), false);
  assert.equal(isCampusInteractiveBook("nonexistent-book"), false);
});

test("semantic emphasis covers five-course variants while rejecting false positives", () => {
  assert.equal(noteEmphasis("补充证明（CP 规则 / 附加前提证明法）"), "proof");
  assert.equal(noteEmphasis("另证（反证法）"), "proof");
  assert.equal(noteEmphasis("理解关键（可逆条件）"), "key");
  assert.equal(noteEmphasis("易错点：原参考程序的循环边界与输出格式"), "key");
  assert.equal(noteEmphasis("易错点（术语辨析）"), "key");
  assert.equal(noteEmphasis("定理 1（带 Peano 余项的 Taylor 定理）"), "key");
  assert.equal(noteEmphasis("推论 1.1"), "key");

  assert.equal(classifyBlockquote("易错点（术语辨析）").className, "em-key");
  assert.equal(classifyBlockquote("易错点（术语辨析）").cardKind, "pitfall");
  assert.equal(classifyBlockquote("关键结论").className, "em-key");
  assert.equal(classifyBlockquote("关键结论").cardKind, "key");
  assert.equal(classifyBlockquote("定理 1").className, "em-key math-item-card");
  assert.equal(classifyBlockquote("题目").emphasis, "key");
  assert.equal(classifyBlockquote("题目").className, undefined);
  assert.equal(classifyBlockquote("补充说明").className, "em-note");

  assert.equal(campusBlockquoteFold("补充解答")?.zh, "补充解答");
  assert.equal(campusBlockquoteFold("教师解答")?.zh, "解答");
  assert.equal(campusBlockquoteFold("教师解答")?.en, "Solution");
  assert.equal(campusBlockquoteFold("教师证明")?.zh, "证明");
  assert.equal(campusBlockquoteFold("教师证明")?.en, "Proof");
  assert.equal(campusBlockquoteFold("补充证明（反证法）")?.zh, "补充证明");
  assert.equal(campusBlockquoteFold("补充说明"), undefined);

  assert.equal(campusProseFold("证明")?.zh, "证明");
  assert.equal(campusProseFold("解：")?.zh, "解答");
  assert.equal(campusProseFold("解答")?.zh, "解答");
  assert.equal(campusProseFold("解析。")?.zh, "解析");
  assert.equal(campusProseFold("答案：D。")?.zh, "答案");
  assert.equal(campusProseFold("答案速查"), undefined);
  assert.equal(campusProseFold("证明的思路"), undefined);

  assert.equal(campusCardStarter("定理 1.1")?.kind, "theorem");
  assert.equal(campusCardStarter("性质 4.1")?.kind, "property");
  assert.equal(campusCardStarter("性质 4.1 的意义"), undefined);
  assert.equal(campusCardStarter("例 1-1.")?.kind, "example");
  assert.equal(campusCardStarter("例 3.1")?.kind, "example");
  assert.equal(campusCardStarter("例如"), undefined);
});

const SAMPLE_CHAPTERS: Array<{
  name: string;
  file: string;
  expectFolds: boolean;
  expectCards?: boolean;
  expectEmKey?: boolean;
}> = [
  {
    name: "工科数学分析 · 第 4 讲",
    file: "Knowledge Site/校内课程/工科数学分析/04 - sequences-and-limits.zh.md",
    expectFolds: true,
    expectCards: true,
    expectEmKey: true,
  },
  {
    name: "工科数学分析 · 第 16 讲（引用定理）",
    file: "Knowledge Site/校内课程/工科数学分析/16 - taylor-theorem-with-peano-remainder.zh.md",
    expectFolds: true,
    expectCards: true,
    expectEmKey: true,
  },
  {
    name: "工科数学分析 · 作业 1（### 解）",
    file: "Knowledge Site/校内课程/工科数学分析/24 - homework-01.zh.md",
    expectFolds: true,
  },
  {
    name: "工科数学分析 · 作业 3（> 补充解答）",
    file: "Knowledge Site/校内课程/工科数学分析/26 - homework-03.zh.md",
    expectFolds: true,
  },
  {
    name: "工科数学分析 · 作业 4（**解**：）",
    file: "Knowledge Site/校内课程/工科数学分析/27 - homework-04.zh.md",
    expectFolds: true,
    expectEmKey: true,
  },
  {
    name: "线性代数 · 1.4 行列式性质",
    file: "Knowledge Site/校内课程/线性代数与解析几何/03 - 1-4-properties-and-computation-of-determinants.zh.md",
    expectFolds: true,
    expectCards: true,
    expectEmKey: true,
  },
  {
    name: "线性代数 · 作业 1（**补充解答**）",
    file: "Knowledge Site/校内课程/线性代数与解析几何/28 - homework-01.zh.md",
    expectFolds: true,
  },
  {
    name: "线性代数 · 期末 A 卷（**答案** + 补充说明）",
    file: "Knowledge Site/校内课程/线性代数与解析几何/39 - final-exam-a-2025-2026.zh.md",
    expectFolds: true,
  },
  {
    name: "基础物理 · 第 1 章运动学（plain 解：+ ### 例）",
    file: "Knowledge Site/校内课程/基础物理/01 - 01-kinematics.zh.md",
    expectFolds: true,
    expectCards: true,
  },
  {
    name: "基础物理 · 作业 1（**答案** + **解：**）",
    file: "Knowledge Site/校内课程/基础物理/31 - homework-01.zh.md",
    expectFolds: true,
  },
  {
    name: "离散数学 · 第 1 章命题逻辑",
    file: "Knowledge Site/校内课程/离散数学/01 - propositional-logic.zh.md",
    expectFolds: true,
    expectCards: true,
    expectEmKey: true,
  },
  {
    name: "离散数学 · 第 9 章树",
    file: "Knowledge Site/校内课程/离散数学/09 - trees.zh.md",
    expectFolds: true,
    expectCards: true,
    expectEmKey: true,
  },
  {
    name: "离散数学 · 期末复习",
    file: "Knowledge Site/校内课程/离散数学/10 - final-review.zh.md",
    expectFolds: true,
    expectEmKey: true,
  },
  {
    name: "C++ · 第 3 章流程控制",
    file: "Knowledge Site/校内课程/C++程序设计教程/03 - control-flow.zh.md",
    expectFolds: true,
    expectCards: true,
    expectEmKey: true,
  },
  {
    name: "C++ · OJ 作业 1（**解答** + **解析**）",
    file: "Knowledge Site/校内课程/C++程序设计教程/06 - oj-homework-01.zh.md",
    expectFolds: true,
    expectEmKey: true,
  },
];

test("folding & cards preserve exact highlight and annotation text offsets across all five courses", async () => {
  const { win, cleanup } = setupDom();
  try {
    const modes: HighlightIndexMode[] = ["visual", "rendered", "formula", "legacy"];
    for (const sample of SAMPLE_CHAPTERS) {
      const raw = await readFile(join(REPO_ROOT, sample.file), "utf8");
      const { content } = matter(raw);

      // Compare with a static illustration at the same block boundary. The
      // interactive declaration itself is metadata, never selectable prose.
      const staticContent = content.replace(/^```interactive\r?\n[\s\S]*?^```\r?$/gm,
        "![](/images/static-reference.svg)");
      const plainHtml = renderToStaticMarkup(
        React.createElement(Markdown, { markdown: staticContent, lang: "zh" }),
      );
      const interactiveHtml = renderToStaticMarkup(
        React.createElement(Markdown, { markdown: content, lang: "zh", campusInteractive: true }),
      );

      const offRoot = win.document.createElement("div");
      offRoot.className = "prose";
      offRoot.innerHTML = plainHtml;

      const onRoot = win.document.createElement("div");
      onRoot.className = "prose";
      onRoot.innerHTML = interactiveHtml;

      // Exact character-for-character equality across every highlight indexing mode.
      for (const mode of modes) {
        const offIdx = indexHighlightText(offRoot as unknown as HTMLElement, mode);
        const onIdx = indexHighlightText(onRoot as unknown as HTMLElement, mode);
        assert.equal(
          onIdx.text,
          offIdx.text,
          `Highlight text mismatch (${mode}) in ${sample.name}`,
        );
      }

      // Exact annotation SHA-256 version equality.
      const offAnn = indexAnnotations(offRoot as unknown as HTMLElement);
      const onAnn = indexAnnotations(onRoot as unknown as HTMLElement);
      assert.equal(
        onAnn.version,
        offAnn.version,
        `Annotation sourceVersion hash mismatch in ${sample.name}`,
      );

      const folds = onRoot.querySelectorAll(".fold-proof");
      if (sample.expectFolds) {
        assert.ok(folds.length > 0, `Expected folds in ${sample.name}`);
        for (const fold of folds) {
          assert.equal(fold.getAttribute("data-open"), "false");
          assert.ok(fold.querySelector(".fold-proof-btn"), `Missing .fold-proof-btn in ${sample.name}`);
          // Must never use [hidden] or inert (would break Ctrl+F or highlight indexing).
          assert.equal(fold.querySelector("[hidden]"), null);
          assert.equal(fold.querySelector("[inert]"), null);
        }
      }
      if (sample.expectCards) {
        assert.ok(
          onRoot.querySelectorAll(".math-item-card").length > 0,
          `Expected .math-item-card in ${sample.name}`,
        );
      }
      if (sample.expectEmKey) {
        assert.ok(
          onRoot.querySelectorAll("blockquote.em-key").length > 0,
          `Expected blockquote.em-key in ${sample.name}`,
        );
      }
    }
  } finally {
    cleanup();
  }
});

test("examples keep their prompt while later topics and takeaway cards stay outside solutions", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 例 4.26", "**题目。**", "求函数值。", "**解析。** 代入。",
      "**重载的约束**", "正文。", "**解析。** 另一解。", "**3. 作用域**",
      "### 证明", "计算得证。", "> **关键结论** 独立结论。",
    ].join("\n\n");
    const article = win.document.createElement("div");
    article.innerHTML = renderToStaticMarkup(React.createElement(Markdown,
      { markdown, lang: "zh", campusInteractive: true }));
    assert.match(article.querySelector(".math-item-card")?.textContent ?? "", /求函数值/);
    const folds = article.querySelectorAll(".fold-proof");
    assert.equal(folds.length, 3);
    for (const fold of folds) assert.doesNotMatch(fold.textContent, /重载的约束|作用域|独立结论/);
  } finally {
    cleanup();
  }
});

test("ReadingLayout toggles all folds, supports Ctrl+F / external data-open / keyboard tabindex, and falls back when no folds exist", async () => {
  const { win, cleanup } = setupDom();
  const container = win.document.createElement("div");
  win.document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);

  const sampleMarkdown = [
    "**例 1** 求极限。",
    "",
    "**证明** 参考 [维基](https://example.com) 得证。证毕。",
    "",
    "> **补充解答**：另一方法如下。",
  ].join("\n");

  const renderPage = async (campusInteractive: boolean) => {
    await act(async () => {
      root.render(
        React.createElement(
          ReadingLayout,
          {
            progress: React.createElement(
              "div",
              { className: "chapter-rail-actions" },
              React.createElement("div", null, React.createElement("button", { className: "reader-action" }, "查看批注")),
              React.createElement("div", null, React.createElement("button", { className: "reader-action chapter-position-action" }, "回到顶部")),
            ),
            aside: React.createElement("nav", null, "TOC"),
            children: React.createElement(
              React.Fragment,
              null,
              React.createElement("div", { className: "chapter-controls" }),
              React.createElement(
                "div",
                { className: "prose" },
                React.createElement(Markdown, { markdown: sampleMarkdown, lang: "zh", campusInteractive }),
              ),
            ),
          },
        ),
      );
    });
  };

  try {
    // 1. With campusInteractive={true}: folds exist, directory button replaces Back-to-top.
    await renderPage(true);
    const rail = container.querySelector(".toc-rail")!;
    assert.equal(rail.getAttribute("data-has-folds"), "true");

    const folds = Array.from(container.querySelectorAll(".fold-proof")) as unknown as HTMLElement[];
    assert.equal(folds.length, 2);
    assert.equal(folds[0].getAttribute("data-open"), "false");
    assert.equal(folds[1].getAttribute("data-open"), "false");

    // Link inside collapsed fold is removed from Tab order while collapsed.
    const innerLink = folds[0].querySelector("a")!;
    assert.equal(innerLink.getAttribute("tabindex"), "-1");

    const railToggle = rail.querySelector(".chapter-rail-actions .chapter-fold-toggle") as unknown as HTMLButtonElement | null;
    assert.ok(railToggle, "Expected Expand All toggle in .chapter-rail-actions");
    assert.equal(railToggle.getAttribute("aria-pressed"), "false");
    assert.equal(railToggle.getAttribute("data-ui-aria-zh"), "展开全部");
    assert.equal(railToggle.textContent?.trim(), "");

    // Click Expand All -> all folds open, link tabindex restored, button flips to Collapse All.
    await act(async () => {
      railToggle.click();
    });
    assert.equal(folds[0].getAttribute("data-open"), "true");
    assert.equal(folds[1].getAttribute("data-open"), "true");
    assert.equal(innerLink.getAttribute("tabindex"), null);
    assert.equal(railToggle.getAttribute("aria-pressed"), "true");
    assert.equal(railToggle.getAttribute("data-ui-aria-zh"), "收起全部");

    // Click Collapse All -> all folds collapse again.
    await act(async () => {
      railToggle.click();
    });
    assert.equal(folds[0].getAttribute("data-open"), "false");
    assert.equal(folds[1].getAttribute("data-open"), "false");
    assert.equal(innerLink.getAttribute("tabindex"), "-1");

    // Ctrl+F simulation: scrolling overflow:hidden clip auto-expands fold 0.
    const clip0 = folds[0].querySelector(".fold-proof-clip") as unknown as HTMLElement;
    clip0.scrollTop = 32;
    await act(async () => {
      clip0.dispatchEvent(new win.Event("scroll") as unknown as Event);
    });
    assert.equal(folds[0].getAttribute("data-open"), "true");
    assert.equal(clip0.scrollTop, 0);

    // Programmatic annotation back-jump via openAncestorFolds opens fold 1 and syncs toggle-all.
    await act(async () => {
      openAncestorFolds(folds[1].querySelector("p") as unknown as Node);
    });
    assert.equal(folds[1].getAttribute("data-open"), "true");
    assert.equal(folds[1].querySelector(".fold-proof-btn")?.getAttribute("aria-expanded"), "true");
    assert.equal(railToggle.getAttribute("aria-pressed"), "true");

    // 2. With campusInteractive={false} (no folds): rail button falls back cleanly to Back-to-top.
    await renderPage(false);
    assert.equal(rail.getAttribute("data-has-folds"), null);
    assert.equal(rail.querySelector(".chapter-fold-toggle"), null);
    assert.ok(rail.querySelector(".chapter-position-action"), "Back-to-top button must stay available when no folds exist");
  } finally {
    await act(async () => {
      root.unmount();
    });
    cleanup();
  }
});

test("campus-notes.css defines grid fold animation, dark mode, mobile target, and reduced-motion rules", async () => {
  const css = await readFile(join(REPO_ROOT, "project/app/campus-notes.css"), "utf8");
  assert.match(css, /\.fold-proof-body\s*\{[\s\S]*grid-template-rows:\s*0fr;/);
  assert.match(css, /\.fold-proof\[data-open="true"\]\s+\.fold-proof-body\s*\{[\s\S]*grid-template-rows:\s*1fr;/);
  assert.match(css, /html\[data-theme="dark"\][\s\S]*\.fold-proof/);
  assert.match(css, /@media\s*\(max-width:\s*767px\)[\s\S]*\.fold-proof-btn[\s\S]*min-height:\s*44px/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.fold-proof-body/);
  assert.match(css, /html\[data-bulk-folding="1"\][\s\S]*\.fold-proof-body/);
});

test("study cards share rounded outlines and semantic tones across themes", async () => {
  const css = await readFile(join(REPO_ROOT, "project/app/campus-notes.css"), "utf8");
  const theme = await readFile(join(REPO_ROOT, "project/app/theme.css"), "utf8");
  assert.match(css, /border: 1px solid var\(--study-border\);\s*border-radius: 12px;/);
  for (const tone of ["amber","jade","brick","navy","paper"]) {
    assert.ok(theme.split("--study-" + tone + "-bg:").length >= 3, tone);
  }
});

function renderCampusMarkdown(win: Window, markdown: string) {
  const root = win.document.createElement("div");
  root.className = "prose";
  root.innerHTML = renderToStaticMarkup(
    React.createElement(Markdown, { markdown, lang: "zh", campusInteractive: true }),
  );
  return root;
}

function foldLabels(root: {
  querySelectorAll: (selector: string) => ArrayLike<{ textContent?: string | null }>;
}): string[] {
  return Array.from(root.querySelectorAll(".fold-proof-label [data-ui-block='zh']")).map(
    (el) => el.textContent?.trim() ?? "",
  );
}

function foldLabelsEn(root: {
  querySelectorAll: (selector: string) => ArrayLike<{ textContent?: string | null }>;
}): string[] {
  return Array.from(root.querySelectorAll(".fold-proof-label [data-ui-block='en']")).map(
    (el) => el.textContent?.trim() ?? "",
  );
}

async function renderRealChapter(
  win: Window,
  bookSlug: string,
  chapterSlug: string,
  lang: "zh" | "en" = "zh",
) {
  const { loadBooks } = await import("../../lib/notes");
  const book = loadBooks().find((item) => item.slug === bookSlug);
  const chapter = book?.chapters.find((item) => item.slug === chapterSlug);
  const version = chapter?.versions[lang];
  assert.ok(version, `${bookSlug}/${chapterSlug}/${lang} should exist`);
  const root = win.document.createElement("div");
  root.className = "prose";
  root.innerHTML = renderToStaticMarkup(
    React.createElement(Markdown, {
      markdown: version.body,
      lang,
      campusInteractive: true,
      questions: version.questions,
    }),
  );
  return { root, version, chapter, book };
}

test("display math stays inside theorem and example card statements and folds still attach", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "**定理 1** 对任意实数 $x$，有",
      "$$",
      "x^2\\ge 0.",
      "$$",
      "",
      "**证明** 由平方非负即得。",
      "",
      "**例** 求解方程组",
      "",
      "$$",
      "\\begin{cases}x+y=1,\\\\x-y=0.\\end{cases}",
      "$$",
      "",
      "**解** 两式相加得 $x=\\dfrac12$，$y=\\dfrac12$。",
      "",
      "**性质 4.1** 行列式与转置行列式相等，即",
      "",
      "$$",
      "D=D^{T}.",
      "$$",
      "",
      "证明的思路是看通项。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 3, "theorem, example, and property cards should all be created");

    const theorem = cards[0];
    assert.ok(theorem.querySelector(".katex-display"), "theorem display math must stay inside the card");
    assert.deepEqual(foldLabels(theorem), ["证明"]);

    const example = cards[1];
    assert.ok(example.querySelector(".katex-display"), "example display math must stay inside the card");
    assert.deepEqual(foldLabels(example), ["解答"]);
    assert.match(example.querySelector(".fold-proof")?.textContent ?? "", /x=\\dfrac12|两式相加/);

    const property = cards[2];
    assert.ok(property.querySelector(".katex-display"), "property display math must stay inside the card");
    assert.doesNotMatch(property.textContent ?? "", /证明的思路是看通项/);
  } finally {
    cleanup();
  }
});

test("named theorems, laws, formulas, and properties become cards while solution openers stay ordinary", () => {
  const { win, cleanup } = setupDom();
  try {
    for (const label of [
      "握手定理",
      "Stolz 定理",
      "惯性定理",
      "判定定理",
      "动量守恒定律",
      "质心运动定理",
      "质点的角动量定理",
      "角动量守恒定律",
      "质点系角动量定理",
      "质点系动能定理",
      "机械能守恒定律",
      "道尔顿分压定律",
      "热力学第一定律",
      "牛顿第一定律（惯性定律）",
      "迈耶公式",
      "辛普森法近似计算公式",
      "复合运算相关定理",
      "函数相关定理",
      "一个常用推论",
      "逆命题",
      "判别法",
      "等价判据",
      "瑞利判据",
      "递推公式",
      "置换规则",
      "归结规则",
      "全称量词消去规则（UI）",
      "定理 2''（Heine 定理）",
    ]) {
      assert.equal(campusCardStarter(label)?.kind, "theorem", label);
      assert.equal(campusCardStarter(label)?.label, label, label);
    }
    for (const label of [
      "笛卡儿积的基本性质",
      "合同的性质",
      "集合的性质",
      "逆关系的性质",
      "由定义直接得到的性质",
    ]) {
      assert.equal(campusCardStarter(label)?.kind, "property", label);
      assert.equal(campusCardStarter(label)?.label, label, label);
    }
    for (const label of [
      "（2）解法一：对链条用动能定理",
      "解法 1：用转动定律。",
      "解法 2：用动能定理。",
      "答案：动量守恒定律",
      "用动能定理",
      "对链条用动能定理",
      "四、可导是逐点的性质。",
      "无穷大量的运算性质。",
      "单调有界定理的进一步应用：",
      "性质 4.1 的意义",
      "为什么用克拉默法则",
      "热力学第一定律的另一种表述",
      "性质与结论",
      "一般公式", "常用公式", "基本公式", "上述公式", "该公式",
      "命名规则", "计分规则",
    ]) {
      assert.equal(campusCardStarter(label), undefined, label);
    }
    assert.equal(classifyBlockquote("握手定理").cardKind, "theorem");
    assert.equal(classifyBlockquote("握手定理").className, "em-key math-item-card");
    assert.equal(classifyBlockquote("笛卡儿积的基本性质").cardKind, "property");
    assert.equal(noteEmphasis("动量守恒定律"), "key");
    assert.equal(noteEmphasis("为什么用克拉默法则"), undefined);

    const markdown = [
      "**握手定理**",
      "",
      "设图 $G=(V,E)$ 为无向图，则",
      "",
      "$$",
      "\\sum_{i=1}^{n} d(v_i) = 2e.",
      "$$",
      "",
      "**证明** 每条边贡献 2 度。",
      "",
      "**推论** 奇度顶点个数为偶数。",
      "",
      "**证明** 总度数为偶数。",
      "",
      "**热力学第一定律**：系统吸热等于内能增量与对外做功之和，即",
      "",
      "$$",
      "Q = U_2 - U_1 + A.",
      "$$",
      "",
      "**笛卡儿积的基本性质**：",
      "",
      "1. $A \\times B \\ne B \\times A$。",
      "2. $|A \\times B| = |A| \\cdot |B|$。",
      "",
      "**例 1** 求链条刚离开平台时的速率。",
      "",
      "**分析**：用动能定理。",
      "",
      "**（2）解法一：对链条用动能定理** 重力做功等于动能增量。",
      "",
      "**解** 由动能定理求解。",
      "",
      "**动量守恒定律**：若合外力为零，则总动量不变。",
      "",
      "$$",
      "\\vec p = \\text{const}.",
      "$$",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 6, "five statement cards plus one example card");
    const byLabel = (label: string) =>
      cards.find((card) => card.getAttribute("data-card-label") === label);

    const handshake = byLabel("握手定理")!;
    assert.equal(handshake.getAttribute("data-card-kind"), "theorem");
    assert.ok(handshake.querySelector(".katex-display"), "display math stays inside the named theorem card");
    assert.deepEqual(foldLabels(handshake), ["证明"]);
    assert.match(handshake.querySelector(".fold-proof")?.textContent ?? "", /每条边贡献/);

    const corollary = byLabel("推论")!;
    assert.deepEqual(foldLabels(corollary), ["证明"]);
    assert.match(corollary.querySelector(".fold-proof")?.textContent ?? "", /总度数为偶数/);

    const firstLaw = byLabel("热力学第一定律")!;
    assert.ok(firstLaw.querySelector(".katex-display"));
    assert.doesNotMatch(firstLaw.textContent ?? "", /笛卡儿积/);

    const productProperties = byLabel("笛卡儿积的基本性质")!;
    assert.equal(productProperties.getAttribute("data-card-kind"), "property");
    assert.equal(productProperties.querySelectorAll("li").length, 2);
    assert.equal(productProperties.querySelector(".fold-proof"), null);

    const example = byLabel("例 1")!;
    assert.deepEqual(foldLabels(example), ["解答"]);
    assert.match(example.querySelector(".fold-proof")?.textContent ?? "", /对链条用动能定理/);
    assert.match(example.querySelector(".fold-proof")?.textContent ?? "", /由动能定理求解/);

    // The solution opener mentioning a theorem stays inside the example fold, not a card of its own.
    assert.equal(byLabel("（2）解法一：对链条用动能定理"), undefined);
    assert.ok(cards.every((card) => card.getAttribute("data-card-label") !== "（2）解法一：对链条用动能定理"));

    // A named theorem right after a solution fold closes that fold and starts a fresh card.
    const momentum = byLabel("动量守恒定律")!;
    assert.equal(momentum.getAttribute("data-card-kind"), "theorem");
    assert.ok(momentum.querySelector(".katex-display"));
    for (const fold of Array.from(root.querySelectorAll(".fold-proof"))) {
      assert.doesNotMatch(fold.textContent ?? "", /动量守恒定律/);
    }
  } finally {
    cleanup();
  }
});

test("standalone theorem and property headings become cards without double-wrapping bold statements", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 定理 1（有界性定理）",
      "",
      "> 若函数 $f(x)$ 在闭区间 $[a,b]$ 上连续，则它在 $[a,b]$ 上有界。",
      "",
      "也就是说，存在常数 $M>0$。",
      "",
      "### 证明",
      "",
      "用反证法。",
      "",
      "### 性质 1.1：转置不改变特征值",
      "",
      "$n$ 阶方阵 $A$ 与其转置 $A^T$ 有相同的特征值。",
      "",
      "**证明** 两者的特征多项式相同。",
      "",
      "### 定理 2",
      "",
      "> **定理 2** 构造块中的定理陈述。",
      "",
      "### 1.2 性质",
      "",
      "普通小节。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 2, "heading theorem and heading property cards");
    const bounded = cards.find((c) => c.getAttribute("data-card-label") === "定理 1（有界性定理）")!;
    assert.ok(bounded);
    assert.equal(bounded.getAttribute("data-card-kind"), "theorem");
    assert.equal(bounded.querySelector("h3")?.textContent?.trim(), "定理 1（有界性定理）");
    assert.match(bounded.querySelector("blockquote")?.textContent ?? "", /有界/);
    assert.deepEqual(foldLabels(bounded), ["证明"]);
    assert.match(bounded.querySelector(".fold-proof")?.textContent ?? "", /用反证法/);
    const property = cards.find((c) => c.getAttribute("data-card-label") === "性质 1.1：转置不改变特征值")!;
    assert.ok(property);
    assert.equal(property.getAttribute("data-card-kind"), "property");
    assert.deepEqual(foldLabels(property), ["证明"]);
    // Headings that only introduce a bold theorem statement stay ordinary and never double-wrap it.
    const blockquoteCard = root.querySelector("blockquote.math-item-card");
    assert.equal(blockquoteCard?.getAttribute("data-card-label"), "定理 2");
    assert.equal(root.querySelectorAll("blockquote.math-item-card").length, 1);
    assert.equal(root.querySelectorAll("div.math-item-card div.math-item-card, div.math-item-card blockquote.math-item-card").length, 0);
    // `### 1.2 性质` is a topic heading, not a property card.
    assert.ok(
      Array.from(root.querySelectorAll("h3")).some(
        (heading) => heading.textContent?.trim() === "1.2 性质" && !heading.closest(".math-item-card"),
      ),
    );
  } finally {
    cleanup();
  }
});

test("思路 and 分析 fold without spoilers and merge with a following 解 or 证明", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 例 7",
      "求极限。",
      "",
      "$$",
      "L=1.",
      "$$",
      "",
      "**思路**：先展开。",
      "",
      "解：展开得结论。",
      "",
      "### 例 8",
      "求证命题。",
      "",
      "**分析**：从定义出发。",
      "",
      "**证明** 由定义直接得到。",
      "",
      "**例 4.4** 求深度。",
      "",
      "**分析**：用动能定理。",
      "",
      "**解法 1（动能定理）** 积分得 $d$。",
      "",
      "**解法 2（牛顿定律）** 另法。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 3);

    const ex7 = cards[0];
    const folds7 = Array.from(ex7.querySelectorAll(".fold-proof"));
    assert.equal(folds7.length, 1, "思路 and 解 must merge into one fold");
    assert.deepEqual(foldLabels(ex7), ["解答"]);
    assert.match(folds7[0].textContent ?? "", /思路/);
    assert.match(folds7[0].textContent ?? "", /展开得结论/);
    // The idea must not be exposed as a direct unstyled paragraph inside the card.
    for (const child of Array.from(ex7.children)) {
      if (child.classList.contains("fold-proof")) continue;
      assert.doesNotMatch(child.textContent ?? "", /先展开/);
    }

    const ex8 = cards[1];
    assert.deepEqual(foldLabels(ex8), ["证明"]);
    assert.match(ex8.querySelector(".fold-proof")?.textContent ?? "", /从定义出发/);
    assert.match(ex8.querySelector(".fold-proof")?.textContent ?? "", /直接得到/);

    const ex44 = cards[2];
    assert.deepEqual(foldLabels(ex44), ["分析", "解法 1（动能定理）", "解法 2（牛顿定律）"]);
  } finally {
    cleanup();
  }
});

test("solution and proof label variants fold, including spaces, methods, and sub-numbers", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "**例 1** 求值。",
      "",
      "**解法 1** 第一法。",
      "",
      "**解法 2（换元）** 第二法。",
      "",
      "**方法一** 甲法。",
      "",
      "**方法 2** 乙法。",
      "",
      "**证法一（元素法）** 丙法。",
      "",
      "**证法二** 丁法。",
      "",
      "**例 2** 求两问。",
      "",
      "**解 (1)** 第一问答案。",
      "",
      "**解 (2)** 第二问答案。",
      "",
      "**例 3** 求两问。",
      "",
      "解 (1)：第一问。",
      "",
      "解 (2)：第二问。",
      "",
      "**例 4** 题面。",
      "",
      "解 1：甲。",
      "",
      "解 2：乙。",
      "",
      "**定理 1** 结论。",
      "",
      "证明（1）对 $n$ 归纳。",
      "",
      "证明（2）同理。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 5);
    assert.deepEqual(foldLabels(cards[0]), [
      "解法 1",
      "解法 2（换元）",
      "方法一",
      "方法 2",
      "证法一（元素法）",
      "证法二",
    ]);
    assert.deepEqual(foldLabels(cards[1]), ["解答"]);
    assert.match(cards[1].querySelector(".fold-proof")?.textContent ?? "", /第一问答案/);
    assert.match(cards[1].querySelector(".fold-proof")?.textContent ?? "", /第二问答案/);
    assert.deepEqual(foldLabels(cards[2]), ["解答"]);
    assert.match(cards[2].querySelector(".fold-proof")?.textContent ?? "", /第二问/);
    assert.deepEqual(foldLabels(cards[3]), ["解答"]);
    assert.match(cards[3].querySelector(".fold-proof")?.textContent ?? "", /乙/);
    assert.deepEqual(foldLabels(cards[4]), ["证明"]);
    assert.match(cards[4].querySelector(".fold-proof")?.textContent ?? "", /同理/);

    assert.equal(campusProseFold("解法 1")?.zh, "解法 1");
    assert.equal(campusProseFold("解法 2（换元）")?.zh, "解法 2（换元）");
    assert.equal(campusProseFold("方法一")?.zh, "方法一");
    assert.equal(campusProseFold("证法一（元素法）")?.zh, "证法一（元素法）");
    assert.equal(campusProseFold("方法二不需要找前驱，但有几个限制："), undefined);
    assert.equal(campusPlainProseFold("证明（1）对 $n$ 归纳。")?.meta.zh, "证明");
    assert.equal(campusPlainProseFold("解 (2)：第二问。")?.meta.zh, "解答");
    assert.equal(campusPlainProseFold("答：不能。")?.meta.zh, "解答");
  } finally {
    cleanup();
  }
});

test("narrative prose is never falsely folded or turned into example cards", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "证明中真正要照顾的是端点。",
      "",
      "证明分两步。",
      "",
      "解题顺序固定为：选坐标系。",
      "",
      "方法二不需要找前驱，但有几个限制：",
      "",
      "**例 3、例 4 的手法一样**",
      "",
      "**例 8 之所以可以那样做**",
      "",
      "**例** 在 $1,2,3$ 的全排列中，",
      "",
      "有 $3$ 个偶排列：$123$，$231$，$312$；",
      "",
      "有 $3$ 个奇排列：$132$，$213$，$321$。",
      "",
      "一般地，当 $n>1$ 时，奇偶排列各占一半。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const folds = root.querySelectorAll(".fold-proof");
    assert.equal(folds.length, 0, "narrative commentary must not fold");
    const illustrative = root.querySelector("div.math-item-card");
    assert.ok(illustrative, "the illustrative example is still a card");
    assert.equal(illustrative.querySelector(".fold-proof"), null, "no empty fold for an inline illustration");
    assert.match(illustrative.textContent ?? "", /偶排列/);
    assert.match(illustrative.textContent ?? "", /奇排列/);
    assert.doesNotMatch(illustrative.textContent ?? "", /一般地/);
    assert.equal(root.querySelectorAll("div.math-item-card").length, 1);

    assert.equal(campusCardStarter("例 3、例 4 的手法一样"), undefined);
    assert.equal(campusCardStarter("例 8 之所以可以那样做"), undefined);
    assert.equal(campusProseFold("证明中真正要照顾的是端点"), undefined);
    assert.equal(campusProseFold("证明分两步"), undefined);
    assert.equal(campusProseFold("解题顺序固定为：选坐标系"), undefined);
    assert.equal(campusPlainProseFold("证明中真正要照顾的是端点。"), undefined);
    assert.equal(campusPlainProseFold("证明分两步。"), undefined);
    assert.equal(campusPlainProseFold("解题顺序固定为：选坐标系。"), undefined);
  } finally {
    cleanup();
  }
});

test("numbered proof and derivation headings fold, while topic headings stay ordinary", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 2.2 证明（邻域内有 $n$ 阶导数）",
      "",
      "由定义可得。",
      "",
      "### 1.4 极限的存在性证明与计算",
      "",
      "一般性讨论。",
      "",
      "### 4.2.1 推导",
      "",
      "逐项相消得结论。",
      "",
      "### 5.2.3 转动定律的推导",
      "",
      "另一段讨论。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    assert.deepEqual(foldLabels(root), ["证明", "推导"]);
    const folds = Array.from(root.querySelectorAll(".fold-proof"));
    assert.match(folds[0].textContent ?? "", /由定义可得/);
    assert.match(folds[1].textContent ?? "", /逐项相消/);
    assert.doesNotMatch(folds[0].textContent ?? "", /一般性讨论/);
    assert.doesNotMatch(folds[1].textContent ?? "", /另一段讨论/);
  } finally {
    cleanup();
  }
});

test("heading and bold-title example starters wrap their derivation into an implicit 解答 fold", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 例 A",
      "",
      "已知条件，求证结论。",
      "",
      "### 例 B",
      "",
      "另一题，求值。",
      "",
      "### 例：求三角形面积",
      "",
      "已知两边与夹角，求面积。",
      "",
      "### 5.3.2 例：均匀细棒的转动惯量",
      "",
      "对 $J=\\int r^2dm$ 积分。",
      "",
      "### 6.4.1 例6.17 学生成绩表按关键字排序",
      "",
      "排序并输出。",
      "",
      "#### 课堂例题：用一级指针遍历二维数组",
      "",
      "逐行遍历。",
      "",
      "### 例 1.2 匀加速直线运动",
      "",
      "由 $v=v_0+at$ 积分得位移。",
      "",
      "**例 2.1 质点与均匀杆的引力**",
      "",
      "一质点旁边放置均匀杆，求引力。",
      "",
      "$$",
      "F=G\\frac{mM}{l(l+L)}.",
      "$$",
      "",
      "**例 4.1 定义和调用函数**",
      "",
      "```cpp",
      "int main() { return 0; }",
      "```",
      "",
      "**例4.4 计算圆柱体的体积**",
      "",
      "求体积。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 10, "all heading and bold-title example starters should become cards");
    for (const card of cards) {
      assert.ok(card.querySelector(".fold-proof"), "example derivation should be folded");
      assert.deepEqual(foldLabels(card), ["解答"]);
    }
    assert.equal(cards[0].querySelector("h3")?.textContent?.trim(), "例 A");
    assert.match(cards[3].querySelector("h3")?.textContent ?? "", /5\.3\.2 例/);
    assert.equal(cards[5].querySelector("h4")?.textContent?.trim(), "课堂例题：用一级指针遍历二维数组");
    assert.match(cards[6].querySelector("h3")?.textContent ?? "", /例 1\.2/);
    assert.match(cards[7].textContent ?? "", /例 2\.1 质点与均匀杆的引力/);
    assert.match(cards[8].textContent ?? "", /int main/);
    assert.match(cards[9].textContent ?? "", /例4\.4 计算圆柱体的体积/);
    assert.equal(campusCardStarter("例 2.1 质点与均匀杆的引力")?.kind, "example");
    assert.equal(campusCardStarter("例4.4 计算圆柱体的体积")?.kind, "example");
    assert.equal(campusCardStarter("例1.4.5 判断")?.kind, "example");
    assert.equal(campusCardStarter("例 2.1 质点与均匀杆的引力")?.label, "例 2.1 质点与均匀杆的引力");
  } finally {
    cleanup();
  }
});

test("implicit heading-example folds keep interactive canvases and their figures outside", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 例 5：$(1+x)^{\\lambda}$",
      "",
      "设 $\\lambda\\in\\mathbb R$。逐次求导：",
      "",
      "$$",
      "f'(x)=\\lambda(1+x)^{\\lambda-1}.",
      "$$",
      "",
      "![示意图](/images/example.svg)",
      "",
      "*图：说明文字。*",
      "",
      "```interactive",
      "scene: taylor-approx",
      "fallback: /images/example.svg",
      "```",
      "",
      "*读图说明：拖动观察。*",
      "",
      "### 例 6：$\\arctan x$",
      "",
      "先算低阶导数：",
      "",
      "$$",
      "f'(x)=\\frac{1}{1+x^2}.",
      "$$",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 2);
    assert.deepEqual(foldLabels(cards[0]), ["解答"]);
    assert.match(cards[0].querySelector(".fold-proof")?.textContent ?? "", /逐次求导/);
    assert.equal(cards[0].querySelector("img"), null, "figure stays outside the example card and fold");
    assert.ok(root.querySelector("img"), "figure remains visible outside");
    assert.match(cards[1].textContent ?? "", /例 6/);
    assert.deepEqual(foldLabels(cards[1]), ["解答"]);
  } finally {
    cleanup();
  }
});

test("C++ prompt paragraphs keep their prompt visible while tables and code fold as 解答", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "**例** 将 $(82)_{10}$ 转换为二进制。",
      "",
      "| 除法 | 商 | 余数 |",
      "|:---|:---:|:---:|",
      "| $82/2$ | 41 | 0 |",
      "",
      "**例 2.1** 编写程序，输出各种类型所占内存单元的字节数。",
      "",
      "```cpp",
      "int main() { return 0; }",
      "```",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 2);
    const firstChildren = Array.from(cards[0].children).filter((c) => c.classList.contains("fold-proof"));
    assert.equal(firstChildren.length, 1);
    assert.match(cards[0].children[0].textContent ?? "", /转换为二进制/);
    assert.match(firstChildren[0].textContent ?? "", /82\/2/);
    const secondFold = cards[1].querySelector(".fold-proof");
    assert.ok(secondFold);
    assert.match(cards[1].children[0].textContent ?? "", /编写程序/);
    assert.match(secondFold.textContent ?? "", /int main/);
    assert.deepEqual(foldLabels(cards[0]), ["解答"]);
    assert.deepEqual(foldLabels(cards[1]), ["解答"]);
  } finally {
    cleanup();
  }
});

test("heading examples with a quoted statement keep it visible and attach explicit proof folds", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 例 11",
      "",
      "> 例 11 设 $f$ 满足条件，证明结论。",
      "",
      "关键是构造辅助函数：",
      "",
      "> 利用乘积求导。",
      "",
      "### 22.5.5 例：薄膜插入双缝光路",
      "",
      "**例 22-1.** 已知双缝距離，求条纹移动。",
      "",
      "**解**：由光程差得 $k=\\dfrac{(1-n)t}{\\lambda}$。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 2);
    assert.match(cards[0].querySelector("blockquote")?.textContent ?? "", /证明结论/);
    assert.match(cards[0].querySelector(".fold-proof")?.textContent ?? "", /利用乘积求导/);
    assert.match(cards[1].textContent ?? "", /22\.5\.5 例/);
    assert.match(cards[1].textContent ?? "", /例 22-1/);
    assert.deepEqual(foldLabels(cards[1]), ["解答"]);
  } finally {
    cleanup();
  }
});

test("discrete math tree equivalence theorem folds all six directions continuously and separates supplemental proofs", async () => {
  const { win, cleanup } = setupDom();
  try {
    const raw = await readFile(
      join(REPO_ROOT, "Knowledge Site/校内课程/离散数学/09 - trees.zh.md"),
      "utf8",
    );
    const { content } = matter(raw);
    const root = renderCampusMarkdown(win, content);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    const thm1 = cards.find((c) => c.getAttribute("data-card-label") === "定理 9.1.1");
    const thm2 = cards.find((c) => c.getAttribute("data-card-label") === "定理 9.1.2");
    assert.ok(thm1, "定理 9.1.1 card should exist");
    assert.ok(thm2, "定理 9.1.2 card should exist");

    // Preserve original order and offsets for existing highlights and notes.
    assert.deepEqual(foldLabels(thm1), ["证明", "补充证明", "证明（续）", "补充证明", "证明（续）"]);
    const [origFold, supFold1, middle, supFold2, end] = Array.from(thm1.querySelectorAll(".fold-proof"));
    const origText = [origFold, middle, end].map(fold => fold.textContent).join("");
    assert.match(middle.textContent ?? "", /数学归纳法来证明.*是无回路的/);
    assert.equal(middle.getAttribute("data-open"), "false");
    assert.equal(end.getAttribute("data-open"), "false");
    for (const dir of ["(1)\\Rightarrow(2)", "(2)\\Rightarrow(3)", "(3)\\Rightarrow(4)", "(4)\\Rightarrow(5)", "(5)\\Rightarrow(6)", "(6)\\Rightarrow(1)"]) {
      assert.ok(origText.includes(dir), `Original proof fold must include ${dir}`);
    }
    assert.match(origText, /对结点个数.*用数学归纳法来证明.*是无回路的/);
    assert.match(origText, /两个细节/);
    assert.match(origText, /原本已邻接/);
    assert.doesNotMatch(origText, /补充证明/);
    assert.doesNotMatch(origText, /关键结论/);
    assert.doesNotMatch(origText, /定理 9\.1\.2/);

    assert.equal(supFold1.getAttribute("data-open"), "false");
    assert.match(supFold1.textContent ?? "", /严密化/);
    assert.equal(supFold2.getAttribute("data-open"), "false");
    assert.match(supFold2.textContent ?? "", /补证“连通性”/);

    // Between 定理 9.1.1 and 定理 9.1.2, only the trailing (6)⇒(1) note and key takeaway remain visible.
    const topKids = Array.from(root.children);
    const i1 = topKids.indexOf(thm1);
    const i2 = topKids.indexOf(thm2);
    assert.ok(i1 >= 0 && i2 > i1);
    const between = topKids.slice(i1 + 1, i2);
    assert.equal(between.length, 2, "only (6)⇒(1) note and 关键结论 should sit between Theorem 9.1.1 and Theorem 9.1.2");
    assert.equal(between[0].tagName.toLowerCase(), "blockquote");
    assert.match(between[0].textContent ?? "", /补充说明/);
    assert.equal(between[1].tagName.toLowerCase(), "blockquote");
    assert.ok(between[1].classList.contains("em-key"));
    assert.match(between[1].textContent ?? "", /关键结论/);

    // 定理 9.1.2 statement stays visible outside every fold, with its own proof fold.
    assert.equal(thm2.closest(".fold-proof"), null);
    assert.match(thm2.textContent ?? "", /至少有两片树叶/);
    assert.deepEqual(foldLabels(thm2), ["证明"]);

    // Verify no bare direction paragraphs leaked outside folds between the two theorems.
    for (const el of between) {
      assert.doesNotMatch(el.textContent ?? "", /对结点个数.*用数学归纳法来证明/);
    }
  } finally {
    cleanup();
  }
});

test("inline 补充说明 stays inside a proof only before explicit proof continuations", async () => {
  const { win, cleanup } = setupDom();
  try {
    // Real chapter: 工科数学分析 19 - convexity-of-functions.zh.md Theorem 3.
    const raw = await readFile(
      join(REPO_ROOT, "Knowledge Site/校内课程/工科数学分析/19 - convexity-of-functions.zh.md"),
      "utf8",
    );
    const { content } = matter(raw);
    const convexRoot = renderCampusMarkdown(win, content);
    const thm3Proof = Array.from(convexRoot.querySelectorAll(".fold-proof")).find((f) =>
      (f.textContent ?? "").includes("严格下凸时，还需排除"),
    );
    assert.ok(thm3Proof, "Theorem 3 proof fold should exist");
    assert.match(thm3Proof.textContent ?? "", /必要性/);
    assert.match(thm3Proof.textContent ?? "", /补充说明/);
    assert.match(thm3Proof.textContent ?? "", /充分性/);

    // Synthetic boundaries for both prose and heading proof folds.
    const markdown = [
      "### 证明",
      "",
      "**必要性**：由条件可得。",
      "",
      "> **补充说明**：注意这里取了等号。",
      "",
      "**充分性**：反向构造。",
      "",
      "> **补充说明**：这是收尾说明，应留在外面。",
      "",
      "**(3)** 证明下一道小题。",
      "",
      "**证明**",
      "",
      "**$(1)\\Rightarrow(2)$**：第一步。",
      "",
      "> **补充说明**：细节说明。",
      "",
      "**$(2)\\Rightarrow(1)$**：第二步。",
      "",
      "> **另证**：另一种证法。",
      "",
      "> **关键结论**：独立结论。",
      "",
      "**定理 2** 后续定理题干。",
    ].join("\n");
    const root = renderCampusMarkdown(win, markdown);
    assert.deepEqual(foldLabels(root), ["证明", "证明", "另证"]);
    const [hProof, pProof, altProof] = Array.from(root.querySelectorAll(".fold-proof"));
    assert.match(hProof.textContent ?? "", /必要性/);
    assert.match(hProof.textContent ?? "", /充分性/);
    assert.doesNotMatch(hProof.textContent ?? "", /收尾说明/);
    assert.doesNotMatch(hProof.textContent ?? "", /下一道小题/);
    assert.match(pProof.textContent ?? "", /细节说明/);
    assert.match(pProof.textContent ?? "", /第二步/);
    assert.doesNotMatch(pProof.textContent ?? "", /另一种证法/);
    assert.match(altProof.textContent ?? "", /另一种证法/);
    assert.doesNotMatch(root.querySelector(".fold-proof")?.textContent ?? "", /关键结论/);
    const thm2 = Array.from(root.querySelectorAll("div.math-item-card")).find(
      (c) => c.getAttribute("data-card-label") === "定理 2",
    );
    assert.ok(thm2, "定理 2 stays a visible card outside folds");
    assert.equal(thm2.closest(".fold-proof"), null);
  } finally {
    cleanup();
  }
});

test("english-news profile injects inline paragraph translations, sentence cards, and reading answer folds", () => {
  const { win, cleanup } = setupDom();
  try {
    const translationMd = [
      "[1] 科技股连续第二天下跌。",
      "",
      "[2] 英特尔股价重挫。",
    ].join("\n");
    const markdown = [
      "## 英语原文",
      "",
      "[1] Tech stocks tumbled for the second day.",
      "",
      "[2] Shares in Intel plummeted.",
      "",
      "## 文章脉络",
      "",
      "> **阅读提醒**：不要把个别公司的下跌读成全行业结论。",
      "",
      "## 长难句拆解",
      "",
      "### 让步状语从句叠加分词结果状语",
      "",
      "**原句**：[1] While tech firms spend big, earnings lag.",
      "",
      "**主干**：earnings lag。",
      "",
      "**写作迁移**：*While budgets grow, outcomes lag.*",
      "",
      "## 雅思迁移",
      "",
      "**阅读**",
      "",
      "1. 为什么英特尔下跌？",
      "   定位：[2]",
      '   依据："Shares in Intel plummeted."',
      "   答案：电脑需求走弱且支出大增。",
    ].join("\n");

    const inlineTranslations = parseNumberedTranslations(translationMd);
    assert.equal(inlineTranslations.size, 2);

    const root = win.document.createElement("div");
    root.className = "prose";
    root.innerHTML = renderToStaticMarkup(
      React.createElement(Markdown, {
        markdown,
        lang: "zh",
        numberedParagraphs: true,
        studyProfile: "english-news",
        inlineTranslations,
      }),
    );

    const translationFolds = Array.from(root.querySelectorAll('.fold-proof[data-fold-kind="translation"]'));
    assert.equal(translationFolds.length, 2);
    assert.match(translationFolds[0].textContent ?? "", /\[1\] 中文译文/);
    assert.match(translationFolds[0].textContent ?? "", /科技股连续第二天下跌/);

    const sentenceCards = Array.from(root.querySelectorAll('div.math-item-card[data-card-kind="expression"]'));
    assert.equal(sentenceCards.length, 1);
    assert.match(sentenceCards[0].textContent ?? "", /While tech firms spend big/);
    const sentenceFold = sentenceCards[0].querySelector(".fold-proof");
    assert.ok(sentenceFold, "Sentence card should fold breakdown");
    assert.match(sentenceFold.textContent ?? "", /结构剖析与写作迁移/);

    const readingFold = Array.from(root.querySelectorAll("ol li .fold-proof"));
    assert.equal(readingFold.length, 1);
    assert.match(readingFold[0].textContent ?? "", /Answer & evidence/);

    const reminderCard = root.querySelector('blockquote.em-key[data-card-kind="key"]');
    assert.ok(reminderCard, "阅读提醒 becomes a bookmarkable key card");
  } finally {
    cleanup();
  }
});

test("ai-engineering profile keeps main prose fluid while supporting pattern cards and custom appendix folds", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "## 记忆架构",
      "",
      "证明这套设计有效的方法不是堆上下文，而是分层存储。",
      "",
      "> **架构对比：Agent 三层记忆设计**",
      ">",
      "> | 层级 | 载体 |",
      "> | --- | --- |",
      "> | 工作记忆 | 上下文窗口 |",
      "",
      "> **附录：记忆检索 Tool Schema（JSON）**",
      ">",
      "> ```json",
      '> {"name":"recall_memory"}',
      "> ```",
    ].join("\n");

    const root = win.document.createElement("div");
    root.className = "prose";
    root.innerHTML = renderToStaticMarkup(
      React.createElement(Markdown, {
        markdown,
        lang: "zh",
        studyProfile: "ai-engineering",
      }),
    );

    // Ordinary prose starting with 证明 is NOT folded in ai-engineering.
    const folds = Array.from(root.querySelectorAll(".fold-proof"));
    assert.equal(folds.length, 1);
    assert.match(folds[0].textContent ?? "", /附录：记忆检索 Tool Schema（JSON）/);

    const patternCard = root.querySelector('blockquote.em-key.math-item-card[data-card-kind="pattern"]');
    assert.ok(patternCard, "架构对比 blockquote becomes a pattern card with table");
    assert.ok(patternCard.querySelector("table"), "Table stays rendered inside the card");
  } finally {
    cleanup();
  }
});

test("thermodynamics emphasis and numbered takeaways render without changing inline math", async () => {
  const { win, cleanup } = setupDom();
  try {
    const source = await readFile(join(REPO_ROOT, "Knowledge Site/校内课程/基础物理/10 - 10-thermodynamics.zh.md"), "utf8");
    const samples = source.split(/\r?\n/).filter(line => line.includes("任何过程（任何循环）") ||
      line.startsWith("> **理解关键**（多段折线题"));
    assert.equal(samples.length, 2);
    const root = renderCampusMarkdown(win, samples.join("\n\n"));
    assert.ok(Array.from(root.querySelectorAll("strong")).some(el => el.textContent === "任何过程（任何循环）"));
    assert.equal(root.querySelectorAll("blockquote br").length, 3);
    assert.ok(root.querySelector("blockquote .katex"));
  } finally { cleanup(); }
});

test("the semicircle caption remains visible below its figure with the solution closed", async () => {
  const { win, cleanup } = setupDom();
  try {
    const source = await readFile(join(REPO_ROOT, "Knowledge Site/校内课程/工科数学分析/40 - physical-applications.zh.md"), "utf8");
    const root = renderCampusMarkdown(win, matter(source).content);
    const caption = Array.from(root.querySelectorAll("em")).find(el => el.textContent?.startsWith("图 2：半径"));
    assert.ok(caption);
    assert.equal(caption.closest(".fold-proof"), null);
    assert.ok(root.querySelector(".fold-proof"));
  } finally { cleanup(); }
});

test("34 classroom quiz folds teacher proofs, keeps 误区 outside the question card after solutions, and preserves proof steps around notes", async () => {
  const { win, cleanup } = setupDom();
  try {
    const { root, version, chapter, book } = await renderRealChapter(
      win,
      "campus-mathematical-analysis",
      "34-classroom-quiz-01",
    );
    const labels = foldLabels(root);
    assert.ok(labels.includes("证明"), "第三、四大题的教师证明应折叠为证明");
    assert.ok(labels.includes("解答"), "教师解答应显示为解答");
    assert.ok(labels.includes("另解"), "教师另解应显示为另解");
    assert.ok(labels.every((label) => !/教师|老师|教材|课件/.test(label)));
    assert.equal(foldLabelsEn(root).includes("Proof"), true);

    const folds = Array.from(root.querySelectorAll(".fold-proof"));
    const proofFolds = folds.filter(
      (fold) => fold.querySelector(".fold-proof-label [data-ui-block='zh']")?.textContent?.trim() === "证明",
    );
    const thirdProof = proofFolds.find((fold) => (fold.textContent ?? "").includes("为求上确界"));
    assert.ok(thirdProof, "第三大题应生成教师证明折叠");
    assert.match(thirdProof.textContent ?? "", /最大值/);
    assert.match(thirdProof.textContent ?? "", /等号成立/, "证明中间的补充说明不得截断后续证明");
    const fourthProof = proofFolds.find((fold) => (fold.textContent ?? "").includes("不一致连续"));
    assert.ok(fourthProof, "第四大题应生成教师证明折叠");
    assert.match(fourthProof.textContent ?? "", /一致连续/);

    const fifthSolution = folds.find((fold) => (fold.textContent ?? "").includes("原卷没有写初值"));
    assert.ok(fifthSolution);
    assert.equal(
      fifthSolution.querySelector(".fold-proof-label [data-ui-block='zh']")?.textContent?.trim(),
      "解答",
    );
    assert.match(fifthSolution.textContent ?? "", /初值/);
    assert.match(fifthSolution.textContent ?? "", /因此/, "教师解答中的补充说明后仍继续折叠其余步骤");

    const q3Key = "card-q-8c4b2b25-f2e7";
    const q3Card = root.querySelector(`.math-item-card[data-question-key="${q3Key}"]`);
    assert.ok(q3Card);
    assert.doesNotMatch(q3Card.textContent ?? "", /误区/);
    const pitfall = Array.from(root.querySelectorAll("blockquote")).find((node) =>
      (node.textContent ?? "").trimStart().startsWith("误区"),
    );
    assert.ok(pitfall, "填空 3 的误区应保持独立可见块");
    assert.equal(pitfall.closest(".fold-proof"), null);
    assert.equal(pitfall.closest(".math-item-card"), null);
    const answerFold = q3Card.nextElementSibling;
    assert.ok(answerFold?.matches(".fold-proof"));
    const supplementFold = folds.find((fold) =>
      (fold.textContent ?? "").includes("从取整函数的双边不等式"),
    );
    assert.ok(answerFold && supplementFold);
    assert.ok((answerFold.compareDocumentPosition(pitfall) & 4) !== 0, "误区应位于教师解答之后");
    assert.ok((supplementFold.compareDocumentPosition(pitfall) & 4) !== 0, "误区应位于补充解答之后");

    for (const term of ["理解关键"]) {
      const aid = Array.from(root.querySelectorAll("blockquote")).find((node) =>
        (node.textContent ?? "").trimStart().startsWith(term),
      );
      assert.ok(aid, `${term} 应独立可见`);
      assert.equal(aid.closest(".fold-proof"), null);
      assert.equal(aid.closest(".math-item-card"), null);
    }

    const { indexFavoriteCardContents } = await import("../../lib/favorite-card-content");
    const favorite = indexFavoriteCardContents(chapter!, book!.slug).get(q3Key);
    assert.ok(favorite);
    assert.match(favorite.markdown, /取整函数与两侧夹逼/);
    assert.match(favorite.markdown, /原题/);
    assert.doesNotMatch(favorite.markdown, /误区/);
    assert.ok(version.questions?.some((q) => q.key === q3Key));
  } finally {
    cleanup();
  }
});

test("31 classroom quiz folds 教师证明一/二 as 证明 and keeps the pitfall outside the question card", async () => {
  const { win, cleanup } = setupDom();
  try {
    const { root } = await renderRealChapter(win, "campus-mathematical-analysis", "31-classroom-quiz");
    const folds = Array.from(root.querySelectorAll(".fold-proof"));
    const proofFolds = folds.filter(
      (fold) => fold.querySelector(".fold-proof-label [data-ui-block='zh']")?.textContent?.trim() === "证明",
    );
    assert.ok(proofFolds.some((fold) => (fold.textContent ?? "").includes("Cantor 定理")));
    assert.ok(proofFolds.some((fold) => (fold.textContent ?? "").includes("平方差")));
    assert.ok(proofFolds.length >= 2);
    assert.ok(foldLabels(root).every((label) => !/教师|老师|教材|课件/.test(label)));
    const pitfall = Array.from(root.querySelectorAll("blockquote")).find((node) =>
      (node.textContent ?? "").trimStart().startsWith("误区：当"),
    );
    assert.ok(pitfall);
    assert.equal(pitfall.closest(".fold-proof"), null);
    assert.equal(pitfall.closest(".math-item-card"), null);
  } finally {
    cleanup();
  }
});

test("linear algebra homework-10 keeps subquestions 9(2) and 12(2) out of the previous answer fold", async () => {
  const { win, cleanup } = setupDom();
  try {
    const { root, chapter, book } = await renderRealChapter(
      win,
      "campus-linear-algebra-analytic-geometry",
      "homework-10",
    );
    const folds = Array.from(root.querySelectorAll(".fold-proof"));
    const q9a = root.querySelector('.math-item-card[data-question-key="card-q-f474e541-1afa"]');
    const q9b = root.querySelector('.math-item-card[data-question-key="card-q-f676f1fa-a0af"]');
    assert.ok(q9a && q9b);
    assert.match(q9a.textContent ?? "", /正定/);
    assert.doesNotMatch(q9a.textContent ?? "", /负定/);
    assert.match(q9b.textContent ?? "", /负定/);
    assert.equal(q9b.closest(".fold-proof"), null);
    const q9aAnswer = folds.find((fold) => (fold.textContent ?? "").includes("正定要求各阶顺序主子式"));
    assert.ok(q9aAnswer);
    assert.doesNotMatch(q9aAnswer.textContent ?? "", /负定/);
    const q9bAnswer = folds.find((fold) => (fold.textContent ?? "").includes("负定等价于"));
    assert.ok(q9bAnswer);
    assert.match(q9bAnswer.textContent ?? "", /负定等价于/);

    const q12a = root.querySelector('.math-item-card[data-question-key="card-q-98264eb6-bace"]');
    const q12b = root.querySelector('.math-item-card[data-question-key="card-q-a9512b95-4ff4"]');
    assert.ok(q12a && q12b);
    assert.match(q12b.textContent ?? "", /伴随矩阵/);
    assert.equal(q12b.closest(".fold-proof"), null);
    const q12aAnswer = folds.find((fold) => (fold.textContent ?? "").includes("本课程的正定矩阵"));
    assert.ok(q12aAnswer);
    assert.doesNotMatch(q12aAnswer.textContent ?? "", /伴随矩阵/);
    const pitfall = Array.from(root.querySelectorAll("blockquote")).find((node) =>
      (node.textContent ?? "").trimStart().startsWith("误区"),
    );
    assert.ok(pitfall);
    assert.equal(pitfall.closest(".fold-proof"), null);
    assert.equal(pitfall.closest(".math-item-card"), null);

    const { indexFavoriteCardContents } = await import("../../lib/favorite-card-content");
    const cards = indexFavoriteCardContents(chapter!, book!.slug);
    const first = cards.get("card-q-f474e541-1afa");
    const second = cards.get("card-q-f676f1fa-a0af");
    assert.ok(first && second);
    assert.doesNotMatch(first.markdown, /负定|\(2\)/);
    assert.match(second.markdown, /负定/);
    assert.doesNotMatch(second.markdown, /负定等价于/);
    const adjugate = cards.get("card-q-a9512b95-4ff4");
    assert.ok(adjugate);
    assert.match(adjugate.markdown, /伴随矩阵/);
    assert.doesNotMatch(adjugate.markdown, /参考答案|误区|补充证明/);
  } finally {
    cleanup();
  }
});

test("linear algebra homework-03 treats 证明：... statements as question stems, not proof folds", async () => {
  const { win, cleanup } = setupDom();
  try {
    const { root, version, chapter, book } = await renderRealChapter(
      win,
      "campus-linear-algebra-analytic-geometry",
      "homework-03",
    );
    const cases: Array<[string, RegExp]> = [
      ["card-q-dca9bcb4-f207", /证明：与任意/],
      ["card-q-6a4b4da5-1a23", /证明：若/],
      ["card-q-1faaa21d-526d", /证明：任一方阵/],
    ];
    for (const [key, stem] of cases) {
      const card = root.querySelector(`.math-item-card[data-question-key="${key}"]`);
      assert.ok(card, key);
      assert.match(card.textContent ?? "", stem, `${key} 题卡应保留证明题干`);
      assert.match(card.textContent ?? "", /证明：/);
      assert.equal(card.querySelector(".fold-proof"), null);
      assert.ok(!foldLabels(root).includes("证明"), "题干不得生成证明折叠");
    }
    const { questionText } = await import("../../lib/questions");
    for (const [key, stem] of cases) {
      const question = version.questions?.find((q) => q.key === key);
      assert.ok(question);
      const text = questionText(version.body, question!);
      assert.match(text.prompt, stem);
      assert.match(text.prompt, /证明：/);
      assert.match(text.answer, /补充解答/);
      assert.doesNotMatch(text.answer, /^证明：/);
    }
    const q6 = version.questions?.find((q) => q.key === "card-q-dca9bcb4-f207");
    assert.ok(q6);
    const q6Text = questionText(version.body, q6!);
    assert.match(q6Text.prompt, /## 6\./);
    assert.doesNotMatch(q6Text.answer, /数量矩阵只能是数量矩阵/);
    const { indexFavoriteCardContents } = await import("../../lib/favorite-card-content");
    const favorite = indexFavoriteCardContents(chapter!, book!.slug).get("card-q-dca9bcb4-f207");
    assert.ok(favorite);
    assert.match(favorite.markdown, /证明：与任意/);
  } finally {
    cleanup();
  }
});

test("legacy instructor and AI supplement labels normalize to 解答/证明/补充 in Chinese and English", () => {
  const cases: Array<[string, string, string, string]> = [
    ["教师解答", "解答", "Solution", "solution"],
    ["教师答案", "解答", "Solution", "solution"],
    ["课件解答", "解答", "Solution", "solution"],
    ["教材答案", "解答", "Solution", "solution"],
    ["教师解答（$b_1=1$）", "解答", "Solution", "solution"],
    ["教师另解", "另解", "Alternative solution", "solution"],
    ["教师证明", "证明", "Proof", "proof"],
    ["教师证明一（补齐拼接条件）", "证明", "Proof", "proof"],
    ["教师证明二（补齐端点）", "证明", "Proof", "proof"],
    ["Instructor solution", "解答", "Solution", "solution"],
    ["Teacher's solution", "解答", "Solution", "solution"],
    ["Slide solution", "解答", "Solution", "solution"],
    ["Textbook answer", "解答", "Solution", "solution"],
    ["Teacher's proof", "证明", "Proof", "proof"],
    ["Instructor's proof", "证明", "Proof", "proof"],
    ["AI补充", "补充", "Supplement", "solution"],
    ["AI 补充解答", "补充解答", "Supplemental solution", "solution"],
    ["AI补充证明", "补充证明", "Supplemental proof", "proof"],
    ["AI supplemental proof", "补充证明", "Supplemental proof", "proof"],
    ["AI supplement solution", "补充解答", "Supplemental solution", "solution"],
    ["补充解答", "补充解答", "Supplemental solution", "solution"],
    ["补充证明", "补充证明", "Supplemental proof", "proof"],
  ];
  for (const [label, zh, en, kind] of cases) {
    const blockquote = campusBlockquoteFold(label);
    assert.deepEqual(blockquote, { zh, en, kind }, `blockquote ${label}`);
    const prose = campusProseFold(label);
    assert.deepEqual(prose, { zh, en, kind }, `prose ${label}`);
    const plain = campusPlainProseFold(`${label}：说明。`);
    assert.equal(plain?.meta.zh, zh, `plain ${label}`);
    assert.equal(plain?.meta.en, en, `plain ${label}`);
  }
  assert.equal(campusProseFold("证明的思路"), undefined);
  assert.equal(campusProseFold("教师解答与说明"), undefined);
});

test("legacy and AI labels render normalized fold bars in both languages", () => {
  const { win, cleanup } = setupDom();
  try {
    const markdown = [
      "### 教师证明",
      "由定义得证。",
      "",
      "> **教师解答**",
      "> 答案为 D。",
      "",
      "**AI 补充解答** 额外说明。",
      "",
      "**AI补充** 继续说明。",
      "",
      "**Instructor solution** English explanation.",
      "",
      "**Teacher's proof** English proof.",
      "",
      "**AI supplemental proof** English supplement.",
    ].join("\n\n");
    const root = renderCampusMarkdown(win, markdown);
    assert.deepEqual(foldLabels(root), ["证明", "解答", "补充解答", "补充", "解答", "证明", "补充证明"]);
    assert.deepEqual(foldLabelsEn(root), [
      "Proof",
      "Solution",
      "Supplemental solution",
      "Supplement",
      "Solution",
      "Proof",
      "Supplemental proof",
    ]);
  } finally {
    cleanup();
  }
});

test("study aids stay visible outside folds and cards, after solutions, while proof steps stay contiguous", () => {
  const { win, cleanup } = setupDom();
  try {
    const midProof = [
      "### 例 1",
      "",
      "题干：求值。",
      "",
      "**解** 第一步。",
      "",
      "> **理解关键**：中间提示。",
      "",
      "第二步完成。",
      "",
      "> **总结**：独立总结。",
      "",
      "> **易错点**：常见错误。",
    ].join("\n");
    const root = renderCampusMarkdown(win, midProof);
    const folds = Array.from(root.querySelectorAll(".fold-proof"));
    assert.equal(folds.length, 1);
    assert.match(folds[0].textContent ?? "", /第一步/);
    assert.match(folds[0].textContent ?? "", /第二步完成/);
    assert.doesNotMatch(folds[0].textContent ?? "", /理解关键|总结|易错点/);
    const cards = Array.from(root.querySelectorAll("div.math-item-card"));
    assert.equal(cards.length, 1);
    assert.doesNotMatch(cards[0].textContent ?? "", /理解关键|总结|易错点/);
    const aids = Array.from(root.querySelectorAll("blockquote.em-key"));
    assert.equal(aids.length, 3);
    for (const aid of aids) {
      assert.equal(aid.closest(".fold-proof"), null);
      assert.equal(aid.closest(".math-item-card"), null);
    }
    assert.match(aids[0].textContent ?? "", /理解关键/);
    assert.match(aids[1].textContent ?? "", /总结/);
    assert.match(aids[2].textContent ?? "", /易错点/);

    const beforeSolution = [
      "**例 3** 题目：求极限。",
      "",
      "> **易错点**：先看条件。",
      "",
      "**解** 计算完成。",
    ].join("\n");
    const root2 = renderCampusMarkdown(win, beforeSolution);
    const card2 = root2.querySelector("div.math-item-card");
    const fold2 = root2.querySelector(".fold-proof");
    const pitfall2 = root2.querySelector("blockquote.em-key");
    assert.ok(card2 && fold2 && pitfall2);
    assert.doesNotMatch(card2.textContent ?? "", /易错点/);
    assert.equal(pitfall2.closest(".fold-proof"), null);
    assert.equal(pitfall2.closest(".math-item-card"), null);
    assert.ok((fold2.compareDocumentPosition(pitfall2) & 4) !== 0, "易错点应常显在对应解答之后");
  } finally {
    cleanup();
  }
});

function highlightTexts(root: HTMLElement) {
  return (["visual", "rendered", "formula", "legacy", "annotation"] as const)
    .map(mode => indexHighlightText(root, mode).text);
}

test("D-01: boundary comments leave no text, offsets or extra separators in either renderer", () => {
  const { win, cleanup } = setupDom();
  try {
    for (const [marker, lead] of [["fold", "**证明** a"], ["card", "**定理** a"]]) {
      const source = lead + "\n\nb";
      const marked = lead + "\n\n<!-- " + marker + ":end -->\n\nb";
      const expected = highlightTexts(renderCampusMarkdown(win, source) as unknown as HTMLElement);
      for (const Renderer of [ServerMarkdown, Markdown]) {
        for (const studyProfile of [null, "campus-stem", "pro-stem"] as const) {
          const root = win.document.createElement("div");
          root.innerHTML = renderToStaticMarkup(React.createElement(Renderer, { markdown: marked, lang: "zh", studyProfile }));
          assert.deepEqual(highlightTexts(root as unknown as HTMLElement), expected);
          assert.equal(root.lastElementChild?.textContent, "b");
          assert.equal(root.lastElementChild?.tagName, "P");
          assert.doesNotMatch(root.innerHTML, /(?:fold|card):end/);
        }
      }
    }
  } finally { cleanup(); }
});

test("D-01: consecutive statement items cross formulas but stop at commentary, gaps and new questions", () => {
  const { win, cleanup } = setupDom();
  try {
    for (const nums of [["①", "②", "③", "④"], ["(1)", "(2)", "(3)", "(4)"], ["（1）", "（2）", "（3）", "（4）"]]) {
      const root = renderCampusMarkdown(win, [
        "**定理**", "设有以下结论", nums[0] + " 甲", nums[1] + " 乙", "$$\nx=y\n$$", "其中 x 为正。",
        nums[2] + " 丙", "$z$", "记为 z。", nums[3] + " 丁", "接下来解释。", "(6) 独立段落",
      ].join("\n\n"));
      const card = root.querySelector(".math-item-card");
      assert.match(card?.textContent ?? "", /丁$/);
      assert.doesNotMatch(card?.textContent ?? "", /接下来|独立段落/);
    }
    const source = "### 置换规则\n\n条件。\n\n### 引入\n\n**置换规则** 操作。\n\n**置换规则** 操作。\n\n**定理** 结论。";
    const root = win.document.createElement("div");
    root.innerHTML = renderToStaticMarkup(React.createElement(Markdown, {
      markdown: source, lang: "zh", campusInteractive: true,
      questions: [{ start: 0, answer: source.indexOf("### 引入"), end: source.indexOf("### 引入"), key: "card-q-abc" }],
    }));
    const cards = discoverKnowledgeCards(root as unknown as HTMLElement);
    assert.equal(cards[0].kind, "question");
    assert.equal(cards[0].element.dataset.cardKind, "question");
    assert.ok(cards[1].key.startsWith("rule-") && cards[2].key.startsWith("rule-"));
    assert.notEqual(cards[1].key, cards[2].key);
    assert.match(cards[3].key, /-thm-1$/);
  } finally { cleanup(); }
});

test("D-01: detached favorites retain the historical formula anchor, question priority and rule IDs", async () => {
  const { loadBooks } = await import("../../lib/notes");
  const { indexFavoriteCardContents } = await import("../../lib/favorite-card-content");
  const { win, cleanup } = setupDom();
  try {
    const books = loadBooks();
    for (const [slug, chapterSlug] of [
      ["campus-discrete-mathematics", "02-predicate-logic"],
      ["campus-discrete-mathematics", "10-final-review"],
      ["campus-linear-algebra-analytic-geometry", "3-4-lines-in-space"],
    ]) {
      const chapter = books.find(b => b.slug === slug)!.chapters.find(c => c.slug === chapterSlug)!;
      const snippets = indexFavoriteCardContents(chapter, slug);
      if (chapterSlug === "10-final-review") {
        assert.match(snippets.get("card-q-35afff3f-a31a")?.markdown ?? "", /约束变元的换名规则/);
      } else if (chapterSlug === "3-4-lines-in-space") {
        const formula = snippets.get("card-s0c2c9c-thm-1")?.markdown ?? "";
        assert.match(formula, /^\*\*一般公式\*\*[\s\S]*d\(L_1,L_2\)/);
        assert.doesNotMatch(formula, /公垂线的垂足/);
      } else {
        const version = chapter.versions.zh!;
        const root = win.document.createElement("div");
        root.innerHTML = renderToStaticMarkup(React.createElement(ServerMarkdown, {
          markdown: version.body, lang: "zh", studyProfile: "campus-stem", questions: version.questions,
        }));
        const rules = discoverKnowledgeCards(root as unknown as HTMLElement).filter(c => c.key.startsWith("rule-"));
        assert.equal(rules.length, 4);
        for (const rule of rules) assert.ok(snippets.get(rule.key)?.markdown.includes(rule.element.dataset.cardLabel!));
      }
    }
  } finally { cleanup(); }
});

test("D-01: campus and professional STEM preserve question, statement, fold and study-aid boundaries", async () => {
  const { unified } = await import("unified");
  const remarkParse = (await import("remark-parse")).default;
  const remarkGfm = (await import("remark-gfm")).default;
  const remarkMath = (await import("remark-math")).default;
  const remarkCjkFriendly = (await import("remark-cjk-friendly/parseOnly")).default;
  const remarkRehype = (await import("remark-rehype")).default;
  const { dropHomeworkTopicComments } = await import("../../lib/homework-topic");
  const { consumeStudyBoundaries } = await import("../../lib/study-boundary-comments");
  const { rehypeQuestions, sourceStart } = await import("../../lib/questions");
  const { rehypeStudyBlocks, rehypeVisibleStudyAids } = await import("../../lib/campus-folds");
  const { loadBooks } = await import("../../lib/notes");
  const { classifyBlockquote } = await import("../../lib/note-emphasis");

  type Node = any;
  const plain = (node: Node): string =>
    !node ? "" : node.type === "text" ? node.value ?? "" : (node.children ?? []).map(plain).join("");
  const classNames = (node: Node): string[] => {
    const raw = node?.properties?.className;
    return Array.isArray(raw) ? raw.map(String) : typeof raw === "string" ? raw.split(/\s+/) : [];
  };
  const isElement = (node: Node): boolean => node?.type === "element";
  const isFold = (node: Node): boolean =>
    isElement(node) && node.properties?.["data-campus-fold"] === "true";
  const blockquoteLabel = (node: Node): string => {
    const p = (node.children ?? []).find((c: Node) => isElement(c) && c.tagName === "p");
    const first = (p?.children ?? []).find((c: Node) => c.type !== "text" || (c.value ?? "").trim());
    return first?.type === "element" && first.tagName === "strong" ? plain(first).trim() : "";
  };
  const aidLabel =
    /^(?:误区|易混点|常见错误|常见误区|理解关键|关键结论|核心结论|要点|总结|小结|本章小结|阅读提醒|注意事项|Pitfalls?|Common (?:pitfall|mistake)s?|Key (?:takeaway|conclusion|insight)|Summary|Recap)(?=$|\s*[：:]|\s*[（(]|\u3000)/i;
  const isAid = (node: Node): boolean => {
    if (!isElement(node)) return false;
    if (node.tagName === "blockquote") {
      const label = blockquoteLabel(node);
      const meta = classifyBlockquote(label);
      return meta.cardKind === "pitfall" || meta.cardKind === "key" || aidLabel.test(label);
    }
    if (node.tagName === "p") {
      const first = (node.children ?? []).find((c: Node) => c.type !== "text" || (c.value ?? "").trim());
      if (first?.type === "element" && first.tagName === "strong") {
        const label = plain(first).trim();
        return aidLabel.test(label);
      }
    }
    return false;
  };

  const books = loadBooks();
  let scanned = 0;
  const checked = new Set<string>();
  // Compare the very same HAST immediately before/after interactive wrapping.
  // This isolates grouping from the later intentional relocation of study
  // aids and from React Markdown's removal of inter-cell table whitespace.
  const indexBlocks = (tree: Node) => {
    const { win, cleanup } = setupDom();
    try {
      const root = win.document.createElement("div");
      const append = (parent: typeof root | ReturnType<typeof win.document.createElement>, n: Node) => {
        if (n.type === "text") parent.appendChild(win.document.createTextNode(n.value));
        if (!isElement(n)) return;
        const el = win.document.createElement(n.tagName as string);
        parent.appendChild(el);
        for (const child of n.children ?? []) append(el, child);
      };
      for (const n of tree.children) append(root, n);
      return highlightTexts(root as unknown as HTMLElement);
    } finally { cleanup(); }
  };
  const number = (n: Node) => Number(/^[（(]\s*(\d+)\s*[）)]/.exec(plain(n).trim())?.[1]);
  for (const bookSlug of [...CAMPUS_INTERACTIVE_BOOKS, ...PRO_COURSE_STUDY_BOOKS]) {
    const profile = studyBlockProfile(bookSlug)!;
    const book = books.find((item) => item.slug === bookSlug);
    assert.ok(book, bookSlug);
    for (const chapter of book!.chapters) {
      if (chapter.tags?.includes("原文")) continue;
      for (const [lang, version] of Object.entries(chapter.versions)) {
        const processor = unified()
          .use(remarkParse)
          .use(remarkGfm)
          .use(remarkCjkFriendly)
          .use(remarkMath)
          .use(remarkRehype, { allowDangerousHtml: true })
          .use(() => (tree: Node) => dropHomeworkTopicComments(tree));
        // Raw underscores can silently turn the text between two blanks into emphasis.
        if (profile === "campus-stem" && bookSlug !== "campus-cpp-programming") {
          assert.doesNotMatch(version.body.replace(/^\x60{3}.*?^\x60{3}/gms, ""), /_{4,}/,
            bookSlug + "/" + chapter.slug + ": escape Markdown fill-in blanks");
        }
        const tree = processor.runSync(processor.parse(version.body)) as Node;
        const path = [bookSlug, chapter.slug, lang].join("/");
        consumeStudyBoundaries(tree);
        const staticIndex = indexBlocks(tree);
        rehypeStudyBlocks({ profile, questions: version.questions, article: true })(tree);
        if (version.questions) rehypeQuestions(version.questions)(tree);
        const interactiveIndex = indexBlocks(tree);
        assert.ok(staticIndex.every((value, i) => value === interactiveIndex[i]), path + " shifted highlight text");
        rehypeVisibleStudyAids()(tree);
        await new Promise<void>(resolve => setImmediate(resolve));
        scanned += 1;

        const parent = new Map<Node, Node>();
        const starts = new Map<number, Node>();
        const visit = (node: Node, par?: Node) => {
          if (par) parent.set(node, par);
          if (isElement(node)) {
            const start = sourceStart(node);
            if (start !== undefined && !starts.has(start)) starts.set(start, node);
          }
          for (const child of node.children ?? []) visit(child, node);
        };
        visit(tree);
        const ancestors = (node: Node): Node[] => {
          const out: Node[] = [];
          let current: Node | undefined = node;
          while (current) {
            out.push(current);
            current = parent.get(current);
          }
          return out;
        };

        const ids = new Set<string>();
        const walk = (node: Node, inFold: Node | undefined, inCard: Node | undefined) => {
          if (!isElement(node)) return;
          const fold = isFold(node) ? node : inFold;
          const isCard =
            classNames(node).includes("math-item-card") ||
            node.properties?.["data-question-key"] ||
            node.properties?.["data-card-kind"] === "question";
          const card = isCard ? node : inCard;
          const kind = node.properties?.["data-card-kind"];
          const id = node.properties?.["data-card-id"];
          if (id) {
            assert.ok(!ids.has(id), path + " duplicate card ID " + id);
            ids.add(id);
          }
          if (kind === "theorem" || kind === "property") {
            assert.ok(!node.properties["data-question-key"], path + " question became a theorem");
            const siblings = parent.get(node).children;
            const next = siblings.slice(siblings.indexOf(node) + 1).find(isElement);
            // A top-level method (2) can legitimately follow a theorem in
            // method (1). Only a continuation of the card's own list is orphaned.
            if (next?.tagName === "p" && number(next) >= 2) {
              const last = node.children.filter((n: Node) => n.tagName === "p" && number(n)).at(-1);
              assert.notEqual(number(last), number(next) - 1, path + " orphan " + plain(next).slice(0, 40));
            }
          }
          if (fold && node.tagName === "p" && node.children[0]?.tagName === "strong") {
            const lead = plain(node.children[0]).trim();
            assert.doesNotMatch(lead, /^(?:定义(?:$|[\s（(：:\d])|表\s*\d|应用[：:]|四条结论$|通路的应用$)/, path);
            if (process.env.STUDY_BOUNDARY_REPORT && /^[\p{Script=Han}]{2,16}$/u.test(lead) &&
                !campusProseFold(lead) && !campusBlockquoteFold(lead)) {
              console.info(path, node.position?.start.line, plain(node).slice(0, 60));
            }
          }
          if (isFold(node)) {
            const label = String(node.properties?.["data-fold-label"] ?? "");
            assert.ok(
              !/^(?:教师|老师|课件|教材)|^AI/.test(label),
              `${bookSlug}/${chapter.slug}/${lang}: legacy fold label ${label}`,
            );
          }
          if (isAid(node)) {
            assert.equal(
              fold,
              undefined,
              `${bookSlug}/${chapter.slug}/${lang}: study aid inside fold: ${plain(node).trim().slice(0, 40)}`,
            );
            assert.equal(
              card,
              undefined,
              `${bookSlug}/${chapter.slug}/${lang}: study aid inside card: ${plain(node).trim().slice(0, 40)}`,
            );
          }
          for (const child of node.children ?? []) walk(child, fold, card);
        };
        for (const node of tree.children) walk(node, undefined, undefined);

        const nodes = [...parent.keys()].filter(isElement);
        const byLead = (label: string) => nodes.find(n => n.tagName === "strong" && plain(n) === label);
        const free = (label: string) => {
          const strong = byLead(label);
          assert.ok(strong && !ancestors(strong).some(n => isFold(n) || classNames(n).includes("math-item-card")),
            path + " swallowed " + label);
          checked.add(label);
        };
        const cards = nodes.filter(n => classNames(n).includes("math-item-card"));
        const labelOf = (n: Node) => n.properties["data-card-label"] ?? "";
        if (bookSlug === "campus-discrete-mathematics") {
          if (chapter.slug.startsWith("01-")) {
            for (const label of ["置换规则", "归结规则"]) {
              assert.ok(cards.find(n => labelOf(n) === label)?.properties["data-card-id"], label);
              checked.add(label);
            }
            assert.ok(!cards.some(n => labelOf(n) === "推理定律"));
          }
          if (chapter.slug.startsWith("02-")) {
            const rules = cards.filter(n => /量词.*规则（[UE][IG]）/.test(labelOf(n)));
            assert.deepEqual(rules.map(labelOf), ["全称量词消去规则（UI）", "存在量词消去规则（EI）",
              "全称量词引入规则（UG）", "存在量词引入规则（EG）"]);
            for (const rule of rules) {
              assert.ok(rule.properties["data-card-id"]);
              assert.match(plain(rule), /成立条件/);
              assert.ok(rule.children.some((n: Node) => n.tagName === "pre"));
              assert.ok(rule.children.some((n: Node) => n.tagName === "ol"));
            }
            assert.match(plain(rules[1]), /见证名[\s\S]*不能用此规则[\s\S]*不要与公式中/);
            const figure = nodes.find(n => n.tagName === "img" && /quantifier-rules/.test(n.properties.src));
            assert.ok(figure && !ancestors(figure).some(n => isFold(n) || cards.includes(n)));
            assert.equal(cards.filter(n => /^例 2\.6\.\d$/.test(labelOf(n)) && n.properties["data-question-key"]).length, 7);
            checked.add("UI");
          }
          if (chapter.slug.startsWith("03-")) {
            const prop = cards.find(n => labelOf(n) === "包含关系的三条性质");
            assert.ok(prop?.properties["data-card-id"] && prop.properties["data-card-kind"] === "property");
          }
          if (chapter.slug.startsWith("04-")) {
            free("同余关系");
            free("四条结论");
            const theorem = cards.find(n => labelOf(n) === "定理（等价类的性质）");
            assert.deepEqual(theorem.children.filter((n: Node) => n.tagName === "p").map(number).filter(Boolean), [1, 2, 3, 4]);
            assert.doesNotMatch(plain(theorem), /这四条合起来/);
          }
          if (chapter.slug.startsWith("07-")) {
            for (const label of ["正则图", "环图与轮图", "方体图", "二分图", "带权图", "通路的应用", "点割集与边割集", "应用：资源分配图与死锁"]) free(label);
          }
          if (chapter.slug.startsWith("08-")) {
            free("表 8.1.1：2 位格雷码");
            free("表 8.1.2：3 位格雷码");
          }
          if (chapter.slug === "10-final-review") {
            const q = cards.find(n => n.properties["data-question-key"] === "card-q-35afff3f-a31a");
            assert.equal(q?.properties["data-card-kind"], "question");
            assert.match(plain(q), /^约束变元的换名规则/);
            checked.add("换名");
          }
        }
        if (bookSlug === "campus-mathematical-analysis") {
          const label = chapter.slug === "homework-05" || chapter.slug.endsWith("-homework-05")
            ? "另解（几何平均不超过算术平均）" : chapter.slug.startsWith("09-") ? "(ii)" : "";
          if (label) {
            const fold = ancestors(byLead(label)).find(isFold);
            assert.ok(fold, path + " split " + label);
            if (label === "(ii)") assert.match(plain(fold), /\(i\)[\s\S]*\(ii\)[\s\S]*所以同阶/);
            else assert.match(plain(fold), /把面积写成[\s\S]*S=/);
            checked.add(label);
          }
          if (chapter.slug.startsWith("06-")) {
            const theorem = cards.find(n => labelOf(n) === "定理 3" && /充分必要条件/.test(plain(n)));
            assert.match(plain(theorem), /必要性。[\s\S]*充分性。[\s\S]*存在且有限/);
            checked.add("定理 3");
          }
        }
        for (const label of ["方阵的迹", "方阵多项式", "迭代", "增反膜", "第一宇宙速度", "一般公式"]) {
          if (profile === "campus-stem" && byLead(label) && version.body.includes("\n**" + label + "**")) free(label);
        }

        for (const q of version.questions ?? []) {
          const node = starts.get(q.start);
          assert.ok(node, `${bookSlug}/${chapter.slug}/${lang}: question start missing ${q.key}`);
          const chain = ancestors(node);
          assert.equal(
            chain.find(isFold),
            undefined,
            `${bookSlug}/${chapter.slug}/${lang}: question ${q.key} starts inside a fold`,
          );
          const card = chain.find(
            (item) =>
              item.properties?.["data-question-key"] === q.key ||
              (classNames(item).includes("math-item-card") &&
                item.properties?.["data-card-kind"] === "question"),
          );
          assert.ok(card, `${bookSlug}/${chapter.slug}/${lang}: question ${q.key} has no card`);
        }
      }
    }
  }
  for (const label of ["UI", "换名", "点割集与边割集", "(ii)", "另解（几何平均不超过算术平均）", "定理 3", "增反膜", "第一宇宙速度"]) {
    assert.ok(checked.has(label), "missing fixture " + label);
  }
  assert.ok(scanned > 500, "expected both STEM profiles, got " + scanned);
});

test("study notes keep resumed numbering on a new line after math without splitting decimals", () => {
  const { win, cleanup } = setupDom();
  try {
    const root = renderCampusMarkdown(win, [
      "> **补充说明**", ">", "> 1. 第一项", "> 2. 第二项", ">",
      "> $$", "> x=2", "> $$", ">", "> 结果为 $x$。", "> 3. **下一项**", "> 3.14 是近似值。",
    ].join("\n"));
    assert.equal(root.querySelectorAll("blockquote br").length, 1);
    assert.match(root.querySelector("blockquote br")?.nextSibling?.textContent ?? "", /^3\./);
    assert.ok(root.querySelector(".katex-display"));
  } finally { cleanup(); }
});

test("physics fill-in lines remain visible without emphasizing intervening prose", async () => {
  const { win, cleanup } = setupDom();
  try {
    const { root } = await renderRealChapter(win, "campus-basic-physics", "homework-12");
    const p = Array.from(root.querySelectorAll("p")).find(el => el.textContent?.includes("1-2′-3 过程中，吸收的热量"));
    assert.ok(p);
    assert.equal(p.textContent?.match(/_{6}/g)?.length, 2);
    assert.equal(p.querySelector("strong, em"), null);
  } finally { cleanup(); }
});

test("a standalone lab adjacent to a solution cannot absorb the next lesson", () => {
  for (const tail of ["下一节讲数组。", "---\n\n结合样例继续。", "> **题目**：下一题", "## 后记\n\n结合样例继续。"]) {
    const markdown = ["> **题目**：计算。", "**解答**", "程序。", "**解析**", "先推导。",
      "~~~interactive\nscene: knapsack-order\n~~~", "*读图说明：比较两列。*", tail].join("\n\n");
    const win = new Window();
    const div = win.document.createElement("div");
    div.innerHTML = renderToStaticMarkup(React.createElement(Markdown, { markdown, studyProfile: "campus-stem", lang: "zh" }));
    assert.ok(div.querySelector("[data-study-scene]"));
    for (const fold of div.querySelectorAll("[data-fold-kind]")) assert.doesNotMatch(fold.textContent, /下一节|下一题|结合样例/);
    void win.close();
  }
});
