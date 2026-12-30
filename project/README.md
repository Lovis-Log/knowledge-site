# knowledge-site

LovisMind — 从 Obsidian vault 发布的知识网站。Next.js 预生成页面，Cloudflare Pages Worker 和 D1 提供账号认证、同步数据与受保护阅读。

生产环境启用邮箱验证码注册与邮箱找回密码（`AUTH_MODE=email`），账号设置已启用改名、改密与注销。公开首页为 Landing Page，登录、注册与找回密码弹窗接入真实账号系统；书库入口为 `/library/`。本地验证与部署步骤见 [backend/README.md](backend/README.md)。

## 阅读与交流功能

- 书库页顶部提供「最近学习」卡片与固定尺寸的「全部记录」阅读历史弹窗（支持按书筛选、时段分组与手动清理一个月前的历史条目，保留进度与续读位置）；下方为统一单行书库工具栏（分类标签、领域筛选、模糊/子序列搜索与交互式知识图谱切换）。书架使用满版全出血 3D 精装封面，左键点击以 3D 翻页打开双页目录预览弹窗，也可进入独立书目页；校内课程支持「课程目录 / 作业目录 / 试卷目录」分组切换并记住当前分组。
- 全站四类内容（排除《计算机工程制图》与原文收录篇目）接入模块四学习能力：可收藏的知识卡片（支持块级公式与对比表）、独立题目收藏、整横条可折叠证明/解答/参考答案、47 个按需懒加载的交互式实验画布，以及右侧/移动端一键「展开全部 / 收起全部」图标按钮（锁定视口锚点）。外刊精读自动将 `.translation.md` 注入对应英文段下方的可折叠译文，并将「地道表达」与「术语与黑话补充」拆分为独立知识卡片。
- 书籍、文章、知识卡片与题目收藏、阅读进度、高亮与私有批注随账号保存在 D1 并跨设备同步；提供独立的「我的收藏」（`/favorites/`）与「我的批注」（`/annotations/`）管理页，均按大类、3D 书封卡片与章节逐级折叠，支持实时搜索、卡片语义底色预热与批注原文数学公式排版还原；桌面批注浮窗支持四边四角直接拖动缩放与键盘缩放。界面语言、正文语言、主题、桌面字号与侧栏目录状态保存在当前浏览器；手机阅读页固定舒适小号正文，顶栏下方提供吸顶单行工具栏与全书可折叠/可搜索底部目录，全站右下角提供全局悬浮回顶按钮。
- 章节正文与摘要在构建期通过服务端 Markdown / KaTeX / highlight.js 编译直出静态 HTML 与轻量客户端小岛（`components/server-markdown.tsx`），客户端仅加载交互小岛与按需懒加载的批注/卡片渲染器，避免在书库页、阅读页和批注列表首屏引入整套 Markdown 或 CodeMirror 6 运行时。行内分式自动以清晰水平分数线呈现，`\sum`、`\prod`、`\lim` 等带上下标的大运算符保持舒适行距；正文配图支持点击进入灯箱浏览（手机双指缩放、电脑滚轮缩放、点击图片外空白区域退出）。长章节通过静态 `data-long-chapter` 标记启用 CSS `content-visibility: auto` 虚拟化以保持滚动与折叠流畅。
- 打开章节页时，前端通过单次 `GET /api/chapter-bootstrap` 聚合读取登录态、阅读进度、高亮、收藏状态、收藏卡片、章节批注及 CSRF 令牌，将首屏 6 次 API 往返收敛为 1 次批量 D1 查询；更新日志在切换到「更新日志」标签时通过鉴权接口 `GET /api/content/updates` 按需加载。
- 留言板采用可自动增高的紧凑输入框，显示字数并支持中英文提示。发布限额为每账号每分钟 20 条，达到限额时保留草稿并显示重试倒计时；本人可删除留言，管理员可隐藏或恢复。「投稿与反馈」弹窗挂载在顶层文档，记录仅本人及管理员可见。
- 账号认证在 `AUTH_MODE=email` 下使用 6 位邮箱验证码完成注册与找回密码；后端仍为历史兼容保留旧账号绑定接口，但前端界面已统一为纯邮箱入口。
- 公开静态资源（`/_next/static/*`、`/brand/*`、Landing 配图）配置长效缓存，鉴权后的站内图片使用仅限浏览器的私有缓存（`private, max-age=86400`），HTML、RSC 导航数据与 API 维持 `private, no-store`。
- 导航提供进度条和慢请求入口，打开文章从篇首开始（显式段落锚点优先），点击「继续上次阅读」、篇内目录或回顶执行智能平滑跳转并校准落点。关于页说明功能、账号隐私与 AI 辅助内容的局限；邮箱为可选中的纯文本，外部致谢和源码链接在新标签页打开。

## 仓库与内容边界

本仓库根目录是整个 Obsidian vault，但 `.gitignore` 使用白名单，只跟踪两类内容：

| 目录 | 内容 | 是否进入 Git |
|---|---|---|
| `project/` | Next.js 代码与技术文档 | 是 |
| `Knowledge Site/` | 整理成稿的学习笔记（站点内容源） | 是（公开可见） |
| `CMU AI agent/`、`MIT Linear Algebra(...)/` | YouTube 字幕稿 | **否** |
| `Clippings/`、`Vibe coding tutorials/` | 网页摘录、原始字幕 | **否** |
| vault 其他目录 | 私人笔记、配置 | **否** |

**本仓库是公开的**：提交到 `Knowledge Site/` 的笔记会对所有人可见。字幕稿与摘录永远不提交；不要用 `git add -A` 或 `git add .`，只按目录添加。

## 技术栈

- Next.js 16（App Router，`output: 'export'` 静态导出，`trailingSlash: true`）
- React 19 / TypeScript 5.9
- 构建期 unified + remark-gfm + remark-math + KaTeX + highlight.js + rehype-slug 服务端直出正文；客户端按需懒加载 react-markdown（卡片/批注展示）与 CodeMirror 6（批注实时排版编辑）
- GSAP（书库与书本交互动效）+ 全局 CSS 变量，无 Tailwind；Pages Worker + D1 提供运行时后端与单次章节状态引导（`/api/chapter-bootstrap`）

## 本地开发

```bash
cd project
npm ci
# 先按 backend/README.md 配置本地 .dev.vars 中的邀请码加密密钥
npm run types:backend
npm run db:migrate
npm run content:import
npm run admin:init
npm run build
npm run verify
npm run verify:ui
npm run test:auth
npm run dev:full  # http://localhost:8788
```

完整阅读功能需要 Workers/D1，`out/` 内含正文和导航数据，必须通过 Pages Worker 部署，并将 Pages 设置为 fail-closed。`npm run dev` 仅用于界面调试，不包含认证 API。

Windows 下若构建提示找不到分类或内容目录，可在 PowerShell 中显式指定内容源后再构建：

```powershell
$env:KNOWLEDGE_SITE_DIR = (Resolve-Path -LiteralPath '../Knowledge Site').Path
npm run build
```

统一验收命令为 `npm run release:check`，使用构建产物和独立测试数据库；具体检查与上线验收见 [发布指南](RELEASING.md)。

## 系统语言与正文语言

顶栏主题切换与头像之间的 `EN / 中` 按钮切换系统界面。未主动选择时默认按英文启动（`en`），主动切换后保存在 `shufang:ui-lang-v2`。章节内的正文语言单独保存在 `shufang:lang`，两个开关互不影响，页面 URL 不变。

系统通用文案位于 `lib/ui-language.ts`；分类展示译名和书籍英文简介位于 `lib/content-translations.ts`，经鉴权后下发，页面通过 `components/ui-text.tsx` 输出双语界面。新增书籍或分类时，按已有 slug 补充英文展示文案；缺失译文时保留原文，`verify:ui` 会提示遗漏。正式书名、章节标题、摘要、正文和内容目录不随系统语言改变。关于页的英文正文随该页面维护，双语界面不增加独立英文 SEO 路由。

## 目录结构

```
project/
├─ app/                     # 路由：/、/library/、/books/[book]/[chapter]/、/favorites/、/annotations/、/guestbook/、/about/、/settings/、认证与管理页
├─ components/              # 页头、3D 书封与书架、知识图谱、章节阅读器、批注面板与客户端小岛
│  └─ interactive/          # 47 个按需懒加载的交互式实验画布及注册表
├─ content/
│  ├─ types.ts              # Book / Chapter / Source 类型
│  └─ index.ts              # 唯一数据接缝（按分类分组、章节查询）
├─ lib/
│  ├─ notes.ts              # Knowledge Site/ Markdown 加载器
│  └─ content-labels.ts     # content_type 的中文标签
├─ public/
│  ├─ covers/               # 全出血 3D 书封插画与响应式缩略图
│  └─ images/               # 教学示意图（SVG）
└─ scripts/                 # 内容导入、Worker 构建、受保护导出与发布编排脚本
```

构建和内容导出通过 `content/index.ts` 读取文件；页面通过 `content/client.tsx` 使用目录上下文。HTML 和 RSC 导航数据均经 Worker 鉴权后返回，运行时收藏、留言和账号操作使用鉴权 API。构建脚本记录分段导航请求与静态导出文件的精确映射，避免预取 404。Markdown 解析集中在 `lib/notes.ts`。默认读取仓库根目录的 `Knowledge Site/`，可用环境变量 `KNOWLEDGE_SITE_DIR` 覆盖。

## 内容维护约定

成稿笔记放在仓库根目录的 `Knowledge Site/`，约定详见 [Knowledge Site/README.md](../Knowledge%20Site/README.md)：

- 按“大类 / 子分类 / 书名”组织目录；每本书有 `_book.md` 声明稳定 URL 的 slug、显示书名、`category` 与简介，加载器递归发现书籍。
- 章节文件用 `NN - 标题` 命名，序号两位补零。
- 中英双版用 `.zh` / `.en` 后缀配对，同一章的 `slug` 与章节序号必须一致。
- 每个文件 frontmatter 必填 `slug`、`title`、`summary`、`updatedAt`、`sources`；语言由后缀推断。
- 可选字段 `groups`（书籍）、`group` 与 `displayNumber`（章节）、`studyPeriod`（书籍）用于校内课程的分组目录、独立编号和学期显示；未设置的旧书保持原有目录、编号与日期。
- 主题分类来自 `Knowledge Site/taxonomy.json`；书库页（`/library/`）按大类标签展示，专业课程按子分类展示；首页为站点介绍与登录入口。
- 只有单一语言时正常显示，不出现切换按钮。

发布统一遵循 [发布与恢复指南](RELEASING.md)。仅提交本任务文件后，在 `project/` 执行 `npm run release`；仅检查执行 `npm run release:check`。不要将本地密钥、数据库、测试账号或构建产物提交。

## 部署

生产沿用 main 推送触发 `lovismind` 的 Pages Git 构建。统一命令先检查并暂存内容，再等待对应提交和内容版本上线。预览使用独立 Pages 项目与 D1。命令、首次配置、失败恢复和回滚以 [发布指南](RELEASING.md) 为准。

## 文档

- [RELEASING.md](RELEASING.md) — 唯一现行发布、验证与恢复流程
- [docs/defect-ledger.md](docs/defect-ledger.md) — 高频复发缺陷台账与自我进化工作流
- [backend/README.md](backend/README.md) — 账号系统、接口与数据库配置
- [components/interactive/README.md](components/interactive/README.md) — 交互式实验画布注册与开发说明
- [docs/cpp-diagram-template.md](docs/cpp-diagram-template.md) — C++ 程序状态图模板与验收规范
- [Knowledge Site/README.md](../Knowledge%20Site/README.md) — 笔记目录、命名与 frontmatter 约定
- 历史归档快照位于 `docs/archive/`（含早期静态站 [plan.md](docs/archive/plan.md) 与 [lightweight-features.md](docs/archive/lightweight-features.md) 等，仅供追溯）

## 搜索、投稿与更新公告

元数据搜索在浏览器内执行；投稿弹窗挂载在顶层文档，记录仅本人及管理员可见。账号设置中的改名、改密与永久注销已在预览和生产环境启用（由 `wrangler.jsonc` 环境变量控制）。历史上线验收记录与内容公告操作备忘见 [docs/archive/lightweight-features.md](docs/archive/lightweight-features.md)。
