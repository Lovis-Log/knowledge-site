# LovisMind

> Where readings linger and thoughts intertwine. 文字留痕，思绪成网。

LovisMind 是 Lovis 的个人知识库。书库按课程与主题组织课堂笔记、作业解析、AI 实践和精选阅读。课程笔记会补充关键推导与证明，直接收录的文章在目录中标为「原文」。各篇开头的「来源」提供原文、视频或课件链接。

[访问 LovisMind](https://lovismind.top/) · [关于本站](https://lovismind.top/about/) · [更新日志](https://lovismind.top/about/#updates)

## 书库

全站目前收录 4 个大类、24 本书（含 500+ 张教学配图与 23 个交互式可视化实验）：

| 大类 | 内容 |
|---|---|
| [校内课程](Knowledge%20Site/%E6%A0%A1%E5%86%85%E8%AF%BE%E7%A8%8B/) | 6 门校内课程的课堂笔记、作业解析与期末复习整理 |
| [专业课程](Knowledge%20Site/%E4%B8%93%E4%B8%9A%E8%AF%BE%E7%A8%8B/) | 11 门数学、计算机与人工智能体系化课程笔记（MIT、3B1B、Harvard、CMU 等） |
| [AI Era](Knowledge%20Site/AI%20Era/) | 3 本大模型原理、智能体工程与 AI 编程实践笔记 |
| [精选收录](Knowledge%20Site/%E7%B2%BE%E9%80%89%E6%94%B6%E5%BD%95/) | 4 本外刊精读、金融财经、社会与思辨及个人精选的原文收录与笔记 |

## 阅读与交流

- **书库与知识图谱**：书库顶部展示「最近学习」与可筛选、可清理一个月前条目的「全部记录」；书架采用全出血 3D 精装书封，点击先以 3D 翻页打开双页目录预览，也可进入独立书目页。支持分类标签、领域筛选、模糊/子序列搜索，以及查看课程先修与进阶脉络的交互式知识图谱。校内课程支持「课程目录 / 作业目录 / 试卷目录」分组切换，从作业或试卷返回会自动回到对应目录。
- **结构化学习与交互实验**：全站笔记（除原文收录与工程制图外）接入可收藏知识卡片、独立题目收藏、整横条可折叠证明/解答/参考答案，以及覆盖微积分、线代、物理、离散数学、算法、大模型与 Agent 的 23 个交互式实验画布。外刊精读支持每段英文下方直接展开中文译文，并将地道表达、术语与长难句拆分为独立知识卡片；文章页提供一键「展开全部 / 收起全部」并锁定阅读位置。
- **收藏、批注与同步**：可在「我的收藏」与「我的批注」独立页按书库大类、3D 书封卡片与章节逐级折叠集中管理书籍、文章、知识卡片、题目与批注，支持一键展开/收起与实时搜索。选中正文文字、公式或代码即可高亮和批注，桌面批注浮窗支持四边四角直接拖动缩放，批注编辑器按需加载并支持实时排版（Markdown、公式、表格、代码）、实时保存、长代码块按行就近对齐侧边图标，所有收藏、进度、高亮与私有批注随账号跨设备同步。
- **阅读体验与性能架构**：章节正文在构建期通过服务端 Markdown / KaTeX / 代码高亮编译为静态 HTML 与轻量客户端小岛，打开章节时由 `/api/chapter-bootstrap` 一次聚合加载进度、高亮、收藏与批注，大幅减少首屏脚本与请求开销。支持浅色与深色主题、桌面端字号调节（手机端固定清晰紧凑字号）、独立的界面语言与双语正文切换，以及文章配图灯箱（手机双指缩放、桌面滚轮缩放、查看原图）。手机阅读页配备顶部吸顶单行工具栏，提供全书可折叠与可搜索的底部抽屉目录、底部批注面板与右下角全局回顶按钮；长章节采用 `content-visibility: auto` 按需渲染以保持滚动顺滑。
- **交流与反馈**：留言板供站内读者交流和回复；「投稿与反馈」支持私密推荐资料或反馈问题，记录仅本人和管理员可见。

## 访问权限与来源

网站书库需要登录，通过邮箱验证码完成注册后即可使用邮箱和密码登录，找回密码同样使用邮箱验证码。GitHub 仓库及其中的 `Knowledge Site/` 成稿公开可见。

笔记基于学校课件、公开课程、文章、视频及个人实践整理，部分内容使用 AI 辅助。引用或使用其中的代码前，可从篇首的「来源」核对原始资料。

## 仓库结构

仓库根目录同时是一个 Obsidian vault。主要代码和发布内容放在以下两个目录。

```
project/           Next.js 站点（代码与构建脚本）
Knowledge Site/    成稿笔记（站点内容源，公开可见）
```

`.gitignore` 采用白名单。提交时只暂存本次涉及的文件。

## 本地开发

需要 Node.js 24。首次启动完整站点时，先按[后端说明](project/backend/README.md)配置本地 `.dev.vars`，再从仓库根目录执行以下命令。

```bash
cd project
npm ci
npm run types:backend
npm run db:migrate
npm run content:import
npm run admin:init
npm run build
npm run dev:full   # http://localhost:8788
```

`admin:init` 用于初始化本地管理员。`npm run dev` 可单独调试界面，完整的登录阅读通过 `dev:full` 和本地 D1 运行。统一构建与测试使用 `npm run release:check`，站点生产发布使用 `npm run release`。详细步骤和恢复流程见[发布指南](project/RELEASING.md)。

## 添加内容

1. 按已确认的分类，在 `Knowledge Site/大类/子分类/书名/` 下新建书籍目录，写 `_book.md` 声明 `slug`、`title`、`category` 与简介。
2. 章节文件命名为 `NN - 标题.zh.md` / `NN - 标题.en.md`，`NN` 与 frontmatter 的 `slug` 前缀一致。
3. 每章填写 `slug`、`title`、`summary`、`updatedAt`、`content_type` 与 `sources`。已知原资源的首发日期时，在对应来源中填 `publishedAt`。
4. 分类写进 `Knowledge Site/taxonomy.json`。有课程与作业分组的书籍，可用 `groups` 和 `group` 配置独立目录。

完整约定见 [Knowledge Site/README.md](Knowledge%20Site/README.md)。

## 技术栈

- Next.js 16 App Router、React 19、TypeScript 5.9 与全局 CSS 变量。
- Cloudflare Pages 承载静态导出，Worker 负责访问控制、章节状态聚合引导（`/api/chapter-bootstrap`）与内容/同步 API，D1 保存内容版本、账号与同步状态。
- 章节正文构建期经 unified/remark/rehype + KaTeX + highlight.js 服务端直出，交互小岛（折叠块、灯箱、实验画布）与批注 CodeMirror 6 编辑器按需加载，GSAP 与 Canvas 支撑书库动效与交互实验画布。

## 文档

- [project/RELEASING.md](project/RELEASING.md) — 唯一现行发布与恢复流程
- [project/README.md](project/README.md) — 站点结构、开发与部署
- [project/docs/defect-ledger.md](project/docs/defect-ledger.md) — 高频复发缺陷台账与自我进化工作流
- [project/components/interactive/README.md](project/components/interactive/README.md) — 交互式实验画布注册与开发说明
- [Knowledge Site/README.md](Knowledge%20Site/README.md) — 笔记目录、命名与 frontmatter 约定
