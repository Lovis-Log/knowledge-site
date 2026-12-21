# 成稿笔记的发布目录

这里只放**已经整理好的学习笔记**。本目录会随 Git 提交并公开到 GitHub，站点在构建时直接读取这里的 Markdown。

写入新稿或精修前先查本页对应体裁。用户确认适用于同类稿件的排版和组织修改时，按 [仓库规则](../AGENTS.md#内容规范与前端偏好的同步) 同步本页相应章节及实际使用的技能、模板和示例。

## 各学科教学配图

各学科的学习笔记、讲义、作业和复习解析，新写与精修都要逐节、逐题检查。抽象过程、数据结构、空间关系和复杂样例须在讲解处配图。概念和场景用 AI 教学插图建立直觉，标注「AI 示意图，非原文插图」。涉及精确数值、方向、几何或状态变化时用程序绘图，逐步核算。已有清晰原图可沿用，简单题不强配，不设每篇张数上限。图旁解释读图方法，写具体替代文本，检查手机可读性、放大效果、标签与正文一致性。原文收录、原题和忠实译文保持原貌，新增图只放在允许补充的讲解区。

## 不该放在这里的内容

- YouTube 字幕稿、原始转录（`CMU AI agent/`、`MIT Linear Algebra(...)/` 等）
- 网页摘录、剪藏（`Clippings/`）
- 私人笔记、草稿、未完成的片段

这些内容留在 vault 其他目录，`.gitignore` 白名单会阻止它们进入仓库。

## 目录组织：大类 → 可选子分类 → 书名

```
Knowledge Site/
├─ taxonomy.json
├─ 校内课程/
│  └─ 工科数学分析/
├─ 专业课程/
│  ├─ 数学/
│  │  ├─ MIT Real Analysis/
│  │  ├─ MIT Discrete Applied Mathematics/
│  │  └─ MIT Linear Algebra/
│  ├─ 计算机科学/
│  │  ├─ C++ Programming/
│  │  ├─ Harvard Python Programming/
│  │  ├─ Python for AI/
│  │  └─ CMU AI Agents/
├─ AI Era/
│  ├─ AI 工程与设计/
│  ├─ 大模型原理与使用/
│  ├─ LLM Wiki Workflow/
│  └─ Vibe Coding Tutorials/
└─ 精选收录/
   ├─ 外刊精读/
   ├─ 社会与思辨/
   ├─ 金融财经/
   └─ 个人精选/
```

- 每个书名文件夹内保留 `_book.md` 和章节 Markdown；大类、子分类是容器目录。
- 文件夹名称与已确认的书名一致，网站显示名称读取 `_book.md` 的 `title`。
- 网站递归发现书籍，URL 取自书籍和章节的 `slug`；移动或重命名文件夹不改变已发布链接。
- 章节文件用 `NN - 标题` 命名，序号两位补零。新章节的 `slug` 前缀与初始序号一致；已发布章节合并或重排时保留原 `slug`，以免旧链接失效。
- 中英双版用 `.zh` / `.en` 后缀配对；同一章的两种语言使用一致的文件序号与 `slug`。
- 校内课程、AI Era 与精选收录直接展示书籍；专业课程保留子分类。网站排序由 `taxonomy.json` 的 sections 决定，依次为校内课程、专业课程、AI Era、精选收录。
- 封面固定使用英文展示名，封面下方的加粗书名跟随界面语言；展示译名集中在服务端的 `project/lib/book-title-translations.ts`，随受保护目录下发，不替换其他正式书名。
- 只有一种语言也可以，站点不会显示语言切换。

## 语言规则

- **中文原始资料只生成中文笔记**，不生成英文版。
- **英文原始资料通常生成中文 + 英文两份**，两份独立成文但事实与结论一致。外刊精读使用下方的原文与译文配对格式。
- 语言由文件后缀推断，不写 `lang` 字段。

## 外刊精读

- 默认阅读稿为 `NN - slug.zh.md`，含英语全文与中文精读。逐段对应的完整中文译文为 `NN - slug.translation.md`。两份的章号、`slug` 和 frontmatter 一致。
- 默认阅读稿使用八个二级标题，依次为「英语原文」「背景补充」「文章脉络」「地道表达」「术语与黑话补充」「长难句拆解」「雅思迁移」「口语延伸」。原文自带小标题与单句拆解使用三级标题。
- 原文与译文的每个自然段以 `[1] `、`[2] ` 等开头。右方括号后留一个半角空格，原文与译文的段号逐段对应，跨小标题连续编号。来源正文确有缺失时，标明实际覆盖范围。
- 写作细则、起稿模板和验收示例见 `deeplearn-notes` 技能的 `references/ielts-reading.md`、`assets/ielts-note-template.md` 和 `references/ielts-examples.md`。

## `_book.md`

每本书必须有一个 `_book.md`：

```yaml
---
slug: cmu-ai-agents          # ASCII，稳定 URL
title: CMU AI Agents
subtitle: CS 11-768 · Fall 2026
description: 卡片上的一句话简介。    # 尽量 40 字内，最多两行
longDescription: 详情页的详细简介，两到三句。  # 必填：详情页只显示这一条，不要照抄 description
category: ai-courses         # 必须是 taxonomy.json 中的 slug
updatedAt: 2026-10-30
author: Daniel Fried, Graham Neubig   # 可选：单一作者或机构
content_type: video-course            # 可选：书本级类型，取值同章节
links:                                # 可选：原始来源（YouTube / X / 原文页）
  - label: YouTube 讲座
    url: https://www.youtube.com/watch?v=UwfjzyLnvMg
collection: true                      # 可选：多来源汇编，卡片显示「多来源」且不填 author
---
```

`coverImage` 可选，图片放 `project/public/covers/`。多来源汇编的书（如 Vibe Coding）不写 `author`，只写 `collection: true`。

校内课程可把目录分成「课程」「作业」等多组：在 `_book.md` 用可选的 `groups` 按顺序声明 `id`、`title`（章节页序号前缀，如「作业」）和 `heading`（目录标题，如「作业目录」），并用 `studyPeriod`（如 `大一`）表示学期。章节用 `group` 归组、用 `displayNumber` 独立编号，`number` 仍由文件序号决定，只作稳定标识。没有这些字段的书保持单组目录、原有编号与日期。

### 校内课程封面与原始资料

- 课程封面必须使用同书架邻居的复古纸本、黄铜器具学术插画风格，不用 SVG 几何线稿或临时占位图；文件为 `webp`、`png` 或 `jpeg` 栅格图，放在 `project/public/covers/`。若注册了响应式缩略图，必须同时提供 `-240.webp` 和 `-480.webp`。
- 版式统一，但书壳颜色要区分：每本课程在 `project/app/globals.css` 有独立的 `[data-book="<slug>"]` 配色，背景色互不重复，正文色与背景对比度不低于 4.5。发布前查看整排书架、详情页小封面和手机宽度。
- 课件、作业原图等原始资料先查云盘去重，保留原格式上传。回读文件身份和预览 URL 后，将 `drive.google.com/file/d/<id>/view` 或 `docs.google.com` 预览入口回填章节 `sources` 或正文。课程文件夹入口用 `drive.google.com/drive/folders/<id>`，写入 `_book.md` 的 `links`。用户负责共享和匿名可见性确认。共享待处理时使用已核实的预览入口发布，交付时注明权限状态。
- 不要用站内 `/course-materials/.../lectures`、`/homework`、`file://`、本机路径或 Google `uc?export=download` 等下载直链代替 Drive 预览；仅构建通过或链接格式存在都不算核验完成，必须实际点开确认不是自动下载。云盘受阻时不要降级成站内下载并宣布发布完成。
- 正文插图仍可使用 `/course-materials/.../figures/...` 或 `/images/...`；普通外部文献、官网和公开课程页面链接不受 Drive 规则限制。
- `npm run verify` 会运行 `verify-campus-publication.ts`，在本地检查封面文件、响应式缩略图、书壳配色/对比度和 Drive 链接结构；它不联网、不登录，也不核验真实权限。完整人工步骤见 [发布与恢复指南](../project/RELEASING.md)。

### 校内课程正文

- 后补教师答案时，按题面、条件和小题逐一匹配，完整保留教师各解，放在对应题下并更新来源。已有 AI 解答若明显更繁琐或与教师思路完全重复，删除该解及相关指代。简明且思路不同的可留在教师答案后，标为「补充解答」。未匹配的题不删原解。
- C++ 作业（含 OJ、实验和复习题组）保留 `## A`、`## B` 等题号和 `homework-topic`，不另加大标题。按「题目 → 解答 → 解析」逐题排版。题目引用块按原图顺序保留题目描述、输入、输出、样例输入、样例输出及提示，样例分别用 text 围栏，逐字符核对空格、缩进、换行、大小写、公式和数据范围。后补原题替换推测。缺原题时标「根据代码整理，原题暂缺」，缺部分只标明缺项，不杜撰样例或约束。
- 「解答」独占一行，下接 cpp 围栏。展示时去掉复述题面的注释并按下文统一排版，保留实现注释、原程序和教师答案，原件不改。解析紧随代码，结合具体变量说明为什么这样做、关键步骤与易错点，用短段、边界反例或样例推演讲清出错后果。程序与原题不符时具体指出。不设 AI 补充解法、替代程序或逐题云盘链接。
- 题图和代码原格式存入对应作业组的 Google Drive 文件夹，按题号加简短题意命名，如 `A-单链表多项式乘法.png`、`A-单链表多项式乘法.cpp`，多图依阅读顺序追加 `-01`、`-02`。省略课程和作业大标题。先查重，再回读名称、目录、大小和链接。核对题数、题号、样例、代码、解析及整组来源。
- C++ 课程、OJ 和总复习的展示代码以最新原件为准，统一四空格缩进、左花括号同行、运算符留空及逻辑分段。保留变量、算法、实现注释和输出字面量，格式敏感题与故意错误保留题意。按新代码复测，删除已修复的问题说明。解析用短段解释思路，分开样例与边界，少用连续行内代码。二分法画区间收缩和临界值对比，链表画指针变化，递归画调用与返回。整组来源只在页首 sources 展示一次，正文不重复。
- 配图遵循上方「各学科教学配图」。

- 按课件原顺序完整呈现教学内容，尽量沿用原句、术语、编号和符号。保留有教学信息的图表与图注、公式、条件、备注、证明、例题、已有解法，以及动画页每步新增的内容。纯封面、页码和完全重复的展示可合并或省略。
- 在相关原文下用引用块标记新增的「补充证明」「补充说明」或「补充解答」，块内正文和公式共同显示左侧竖线。原有重点和新增易错提醒可用首行加粗的「关键结论」「理解关键」或「易错点」引用块显示底色。课件公式或条件疑似有误时保留原式或原句，在补充块说明依据。
- 新稿和精修均逐页对照原件，核对教学内容、图片和图注、条件和推导。交接记录课件页码与正文位置，验收时检查公式渲染、补充竖线和重点底色。

```markdown
> **补充说明**：把两个有向积分相减时，先确认积分限的方向。

> **易错点**：换元后，积分限和被积表达式须使用同一个变量。
```

## 章节 frontmatter

```yaml
---
slug: 01-what-is-an-agent      # ASCII，稳定 URL，一经发布不改
title: 什么是 AI Agent
summary: 一句话说明本章讲什么
updatedAt: 2026-11-01
content_type: video-course     # 见下方类型表
tags:
  - ai-agents
  - agent-architecture
sources:
  - kind: video                # video | blog | podcast | article
    title: "CMU AI Agents 2026: 1. What are Agents?"
    url: https://www.youtube.com/watch?v=UwfjzyLnvMg
    author: Graham Neubig
    publishedAt: 2026-09-08
---
```

必填：`slug`、`title`、`summary`、`updatedAt`、`sources`。

`group` 与 `displayNumber` 可选，仅用于声明了 `groups` 的书；`number` 由文件序号生成，不写在 frontmatter 里。

`publishedAt` 可选，写在章节 frontmatter 顶层表示本章原资源首发日期；不写时自动取 `sources` 中最早的 `publishedAt`。课程笔记日期未知时不要补写日期，由 `_book.md` 的 `studyPeriod` 负责展示时间。

- 全文收录原文且没有另写笔记时，在 `tags` 中加入 `原文`，以便书目目录在标题旁展示。带翻译的全文收录可沿用此标签。
- 来源入口统一出现在文章标签下方。用 `sources` 填原始链接和必要的补充链接，可附标题、作者或平台及首发日期。阅读说明写在正文相关位置，来源区只显示链接及其资料信息。图注、行内引用和与特定题目绑定的原件链接随对应内容呈现。
- 书籍简介概述内容和来源类型，说明原始链接位于各篇开头。汇编类可交代来自多作者或多渠道，校内课程说明课件和课程练习来源。书籍简介省去独立作者署名。简介和目录区均不展示资料链接列表，校内课程也一样。保留书目中的资料文件夹数据，检查章节开头的「来源」仍能打开原件。
- 校内 C++ 课程明确标为「补充解答」的独立程序沿用 `using namespace std;`，在关键步骤、边界条件和易错写法处加简洁中文注释。表达式和反例按题意保留为片段。老师的答案、原课件与未标为「补充解答」的 OJ 参考代码沿用原稿。

`content_type` 取值：`video-course`、`technical-tutorial`、`science-explainer`、`news`、`opinion`、`podcast-interview`、`reference`、`social-post`。

## 内容分类

`taxonomy.json` 是主题分类的受控词表：

```json
{
  "sections": [
    { "slug": "courses", "name": "专业课程", "description": "…" }
  ],
  "categories": [
    { "slug": "ai-courses", "section": "courses", "name": "人工智能", "description": "…" }
  ]
}
```

- 书的 `category` 必须来自该词表；未知分类会导致 `npm run verify` 失败。
- 首页按大类展示全部书籍，推荐书目排在前面；大类页按子分类展示全部书籍。
- 文件夹路径须与词表中的大类、子分类以及书籍 `title` 一致。
- 新增或调整命名、分类、归属，须先按根目录 `AGENTS.md` 征求用户选择。

## 视频学习笔记

视频课程、讲座和播客的中英文学习笔记只在独立「时间轴 / Timeline」表格中以纯文本列出时间。讲解、标题、列表、图注及练习不加时间戳或时间跳转链接。完整视频链接放在来源。新稿和精修均核对两种语言，搜索时间链接并检查有无残留括号。

## Markdown 兼容性

站点渲染器支持：GFM 表格、任务列表、围栏代码、`$...$` 与 `$$...$$`（KaTeX）、普通引用块、图片。

数学公式排版约定：
- 数学分式统一使用水平分数线：行内公式 `$...$` 使用 `\dfrac{a}{b}`（上下标内部如 `e^{\frac{1}{2}}` 可用 `\frac`），行间公式 `$$...$$` 使用 `\frac{a}{b}`，不在数学分式中使用斜杠 `/`。
- 物理单位（如 `\mathrm{m/s^2}`、`\mathrm{kg/m^3}`）、商结构（如 `G/H`）以及代码或整数除法示意（如 `82/2`）保留 `/`。
- 行内 `\sum`、`\prod`、`\lim` 等带上下标的大运算符，站点会自动以 `\limits` 上下限形式舒展排版，写作时也可直接写 `\limits`。

不支持，**发布稿必须避免**：

| 禁用 | 替代 |
| --- | --- |
| `> [!abstract]` 等 Obsidian callout | `> **一句话总结**` |
| `[[Wiki Link]]` | `[文字](https://…)` 或省略 |
| `![[embed]]` | 标准 `![](/images/x.svg)` |
| 正文一级标题 `#` | 从 `##` 开始 |
| HTML 块 | Markdown 原生语法 |

## 生成与发布

成稿内容使用以上格式与来源规则。发布统一遵循 [发布与恢复指南](../project/RELEASING.md)。仅暂存本任务文件并提交后，在 `project/` 执行 `npm run release`，由同一个命令检查、导入对应 D1 内容、推送 main 并确认生产部署。

仅检查执行 `npm run release:check`。只执行 `git push` 不包含数据库内容更新，不能视为完整发布。
