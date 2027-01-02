# knowledge-site

LovisMind 知识网站：Next.js 预生成静态页面，Cloudflare Pages Worker 负责访问控制、API 与受保护阅读，D1 保存内容版本、账号与同步数据。生产采用 `AUTH_MODE=email`（邮箱验证码注册与找回密码、密码登录），公开首页为 Landing Page，书库入口为 `/library/`；本地验证与部署见 [backend/README.md](backend/README.md)。

## 架构概览

- **前端**：Next.js 16 App Router（`output: 'export'`、`trailingSlash: true`）、React 19、TypeScript 5.9，无 Tailwind；GSAP 负责书店与书本动效。构建期由 unified / remark / rehype + KaTeX + highlight.js 将章节正文直出为静态 HTML 与轻量客户端小岛，Markdown 渲染、CodeMirror 6 批注编辑器与交互画布均按需加载。
- **运行时**：Pages Worker 对 HTML、RSC 导航数据与私有 API 保持 `private, no-store`，公开静态资源长效缓存，站内图片使用浏览器私有缓存。进章通过 `GET /api/chapter-bootstrap` 单次聚合登录态、进度、高亮、收藏、批注与 CSRF；更新日志经鉴权接口 `GET /api/content/updates` 懒加载。
- **数据与功能**：D1 保存内容版本、账号、收藏、进度、高亮、批注、留言与投稿；`/favorites/` 与 `/annotations/` 提供按大类、书籍与章节折叠的管理页；留言板限每账号每分钟 20 条，投稿与反馈仅本人及管理员可见。界面语言、主题、字号与目录状态保存在浏览器。
- **构建约束**：`out/` 含正文与导航数据，必须经 Worker fail-closed 部署，不能作为纯静态站直出；`npm run dev` 仅用于界面调试，完整阅读需 `dev:full` 与本地 D1。

## 仓库与内容边界

仓库根目录是整个 Obsidian vault，`.gitignore` 使用白名单，只跟踪 `project/` 与 `Knowledge Site/`。**本仓库公开可见**，字幕稿、摘录与私人笔记永不提交；不要使用 `git add -A` 或 `git add .`，仅按任务暂存文件。

## 本地开发

```bash
cd project
npm ci
# 先按 backend/README.md 配置本地 .dev.vars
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

Windows 下若构建找不到分类或内容目录，可在 PowerShell 中显式指定内容源：

```powershell
$env:KNOWLEDGE_SITE_DIR = (Resolve-Path -LiteralPath '../Knowledge Site').Path
npm run build
```

统一验收命令为 `npm run release:check`（使用构建产物与独立测试数据库），生产发布为 `npm run release`，具体检查与恢复流程见 [RELEASING.md](RELEASING.md)。仅提交本任务文件，不要提交本地密钥、数据库、测试账号或构建产物。

## 系统语言与正文语言

顶栏 `EN / 中` 切换界面语言（未选择时默认 `en`，保存在 `shufang:ui-lang-v2`）；正文语言单独保存在 `shufang:lang`，互不影响。系统文案位于 `lib/ui-language.ts`，分类与书籍译文位于 `lib/content-translations.ts`，经 `components/ui-text.tsx` 输出；新增书籍或分类需补充英文展示文案，`verify:ui` 会提示遗漏。关于页英文随页面维护，不增设独立英文路由。

## 目录结构

```
project/
├─ app/            # 路由：/、/library/、/books/[book]/[chapter]/、/favorites/、/annotations/、/guestbook/、/about/、/settings/ 与认证管理页
├─ components/     # 页头、3D 书封与书架、知识图谱、阅读器、批注与客户端小岛
│  └─ interactive/ # 按需懒加载的交互式实验画布及注册表
├─ content/        # Book / Chapter 类型与数据接缝（index.ts、client.tsx）
├─ lib/            # notes.ts（Knowledge Site 加载器）、content-labels.ts 等
├─ public/         # covers/ 书封、images/ 教学配图、brand/ 品牌素材
└─ scripts/        # 内容导入、Worker 构建、发布编排与测试
```

默认读取仓库根目录的 `Knowledge Site/`，可用环境变量 `KNOWLEDGE_SITE_DIR` 覆盖。

## 内容维护

成稿放在 `Knowledge Site/`，完整约定见 [Knowledge Site/README.md](../Knowledge%20Site/README.md)：

- 目录按「大类 / 子分类 / 书名」组织；每本书以 `_book.md` 声明 `slug`、`title`、`category` 与简介。
- 章节按 `NN - 标题` 命名（序号两位补零），中英双版以 `.zh` / `.en` 配对且 `slug` 一致。
- 每篇 frontmatter 必填 `slug`、`title`、`summary`、`updatedAt`、`sources`；分类写在 `Knowledge Site/taxonomy.json`，校内课程可用 `groups` / `group` / `displayNumber` 配置独立目录与编号。

## 文档

- [RELEASING.md](RELEASING.md) — 唯一现行发布、验证与恢复流程
- [backend/README.md](backend/README.md) — 账号系统、接口与数据库迁移
- [docs/defect-ledger.md](docs/defect-ledger.md) — 高频复发缺陷台账与自我进化工作流
- [components/interactive/README.md](components/interactive/README.md) — 交互式实验画布注册与开发说明
- [docs/cpp-diagram-template.md](docs/cpp-diagram-template.md) — C++ 程序状态图模板与验收规范
- [Knowledge Site/README.md](../Knowledge%20Site/README.md) — 笔记目录、命名与 frontmatter 约定
- 历史归档快照位于 `docs/archive/`（[plan.md](docs/archive/plan.md)、[lightweight-features.md](docs/archive/lightweight-features.md) 等，仅供追溯）
