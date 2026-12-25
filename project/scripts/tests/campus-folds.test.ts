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
} from "../../lib/campus-folds";
import {
  campusBlockquoteFold,
  campusCardStarter,
  campusProseFold,
  classifyBlockquote,
  noteEmphasis,
} from "../../lib/note-emphasis";
import { indexHighlightText, type HighlightIndexMode } from "../../lib/highlight-anchor";
import { indexAnnotations } from "../../lib/reading-annotation-anchor";
import { Markdown } from "../../components/markdown";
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

test("campus interactive book scope includes the five courses and excludes engineering drawing", () => {
  assert.equal(CAMPUS_INTERACTIVE_BOOKS.length, 5);
  for (const slug of [
    "campus-mathematical-analysis",
    "campus-linear-algebra-analytic-geometry",
    "campus-basic-physics",
    "campus-discrete-mathematics",
    "campus-cpp-programming",
  ]) {
    assert.equal(isCampusInteractiveBook(slug), true, slug);
  }
  assert.equal(isCampusInteractiveBook("campus-engineering-drawing"), false);
  assert.equal(isCampusInteractiveBook("mit-linear-algebra"), false);
  assert.equal(isCampusInteractiveBook("english-news-reading"), false);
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
  assert.equal(campusBlockquoteFold("教师解答")?.zh, "教师解答");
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
    assert.match(railToggle.textContent ?? "", /展开全部/);

    // Click Expand All -> all folds open, link tabindex restored, button flips to Collapse All.
    await act(async () => {
      railToggle.click();
    });
    assert.equal(folds[0].getAttribute("data-open"), "true");
    assert.equal(folds[1].getAttribute("data-open"), "true");
    assert.equal(innerLink.getAttribute("tabindex"), null);
    assert.equal(railToggle.getAttribute("aria-pressed"), "true");
    assert.match(railToggle.textContent ?? "", /收起全部/);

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
  assert.match(css, /\.toc-rail\[data-has-folds="true"\]/);
});
