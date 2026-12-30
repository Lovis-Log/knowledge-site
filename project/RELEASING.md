# 发布与恢复指南

这是 LovisMind 唯一的现行发布指南。根 README 介绍项目，`project/README.md` 介绍开发，`Knowledge Site/README.md` 规定内容格式，`backend/README.md` 说明账号与数据库，`docs/defect-ledger.md` 记录高频复发缺陷与防回归门禁。历史计划、验收报告和部署记录仅供追溯。

## 日常发布

需要 Node.js 24、Git 和已安装的项目依赖。首次运行 `npm ci` 与 `npm run hooks:install`（启用 `.githooks/pre-push`，拦截绕过发布脚本直接推送 `main`）；本机已有 GitHub 推送权限和 Wrangler 的 Cloudflare 登录，账号须能读 Pages、读写生产 D1。登录使用 `npx wrangler login`，不在聊天、代码或命令参数中粘贴密钥。仓库在 `.github/workflows/ci.yml` 运行 Linux 侧 `npm run release:check`，发布脚本使用现有本机认证，不创建额外 CI 凭据。

先仅提交本任务涉及的文件，再从 `project/` 运行：

```sh
npm run release
```

例如内容变更，在仓库根目录按实际文件暂存：

```sh
git add "Knowledge Site/实际书籍目录/实际章节.zh.md"
git commit -m "notes: update chapter"
cd project
npm run release
```

不要使用 `git add .` 或 `git add -A`。脚本要求工作区干净，不替你挑选文件或创建内容提交。它会把远端 `origin/main` 正常合并进当前分支，保留双方提交；冲突时停止，由维护者解决后重新执行。它将当前提交正常推送到 `origin/main`，不强推，也不切换或改写其他工作树中的本地 main。

依次执行：

1. 核对 origin，获取并合并 main。生产不允许用 `KNOWLEDGE_SITE_DIR` 指向仓库外的笔记。
2. 生成类型、构建页面与 Worker，运行前后端类型检查、导出边界、界面语言、内容刷新、认证和发布测试。
3. 核对生产 D1 已应用仓库中的全部迁移，再检查相同版本的条目数和 JSON 完整性。内容完整时跳过导入，否则暂存该内容版本并复核。此时不切换 `content_current`。
4. 推送 `HEAD:main`，由已有 Cloudflare Pages Git 集成构建。项目 `lovismind`，根目录 `project`，命令 `npm ci && npm run build && npm run verify`，输出 `out`，生产和预览均须 fail closed。
5. 查询生产构建状态，并轮询 `/api/release`，确认完整提交号、内容版本、非空目录、预期条目数（`entries >= expectedEntries`）与运行所需的数据表均已就绪，最多等待 20 分钟。
6. 更新兼容旧部署的 `content_current` 指针，检查公开页面可用、首页实图字节一致、匿名书库访问跳转到登录页，写入成功记录；若本地 `main` 未在其他工作树检出且可快进，自动将其快进至已发布提交。

成功前不会报告已上线。脚本的自动验收不代替真实账号的阅读验证；首次变更登录或阅读逻辑后，还需在浏览器检查登录弹窗、书库与代表章节。生产应用验收后，脚本会生成需上传的历史内容备份，随后按下文核对 Drive 并清理。

## 校内课程发布检查

`deepnotes` 校内课程流程的交付包括本地课程书与 LovisMind 网站。每批整理验收完成后，使用本节和「日常发布」把同一批内容一次上线。用户明确要求只整理本地或暂缓发布时，保留当前进度。

`npm run verify` 中的 `verify-campus-publication.ts` 会在本地读取内容 API、`app/globals.css` 与 `public/covers/`，结构性地检查课程封面、书壳配色和原始资料入口。它不联网、不登录、不上传，也不能代替 Google Drive 权限核验。发布校内课程时同时遵守以下人工步骤。

### 封面与书架

- 发布前实际查看同一书架相邻课程的真实封面，沿用既有的复古纸本、黄铜器具学术插画语言；不要为了省时间用 SVG 几何线稿或临时占位图替代插画。
- 课程封面使用 `webp`、`png` 或 `jpeg` 栅格图，放在 `project/public/covers/`，不得直接引用 SVG。若封面在 `components/book-cover.tsx` 的 `thumbSources` 中注册了响应式版本，必须同时存在 `-240.webp` 与 `-480.webp`。
- 版式统一，但每本书的书壳颜色要区分开：`app/globals.css` 为每个课程 slug 写明 `[data-book="..."]` 的 `--cover-bg`、`--cover-ink`、`--cover-accent`，课程之间背景色不得重复，正文色与背景的对比度不低于 4.5。
- 完成后检查整排书架的并置效果、书籍详情页的小封面，以及手机宽度下的封面显示；只看一张大图不算通过。

### 原始资料与 Drive 预览

- 上传前先检查云盘已有资料，按课程和文件去重，保留原格式（如 `pptx`、`pdf`），不要为了网页展示转成图片再充当原件。
- 上传后回读文件身份及预览链接，用 `https://drive.google.com/file/d/<id>/view` 或 `docs.google.com` 查看入口回填章节来源，并在 `_book.md` 提供课程文件夹入口。
- 用户手动将课程文件夹共享为“知道链接的人可查看”，并负责匿名可见性确认。用户要求先发布时，使用已核实的预览 URL 上线，并报告共享状态和对应文件夹入口。
- 不得把课件、作业原图等原始资料继续指向站内 `/course-materials/.../lectures` 或 `/homework`，也不得使用 `file://`、本机路径、Google `uc?export=download`、`confirm=t` 等下载直链。
- 正文插图仍可使用 `/course-materials/.../figures/...` 或 `/images/...`；普通外部文献、官网和公开课程页面的链接不受 Drive 规则限制，不要把它们误改成网盘链接。
- 云盘上传受阻时报告缺失的原件或预览入口。部署验收复用此前有效的正文检查，同一版本的同一检查只执行一次。

## 仅检查与预览

```sh
npm run release:check
```

只构建和运行本地检查，不合并、不推送、不写远端数据库。构建会生成被忽略的内容 SQL 和清单。认证测试使用独立临时数据库。

预览使用独立项目 `lovismind-preview` 和独立 D1，按需先执行对应环境迁移，随后：

```sh
npm run build
npm run verify
npm run content:import -- --remote --env=preview --stage
npm run deploy:preview
```

`content:import` 指向本地或预览时默认导入后激活（`--stage` 只导入）；指向生产（`--remote --env=production`）时**默认仅暂存不激活指针**（生产指针切换由 `npm run release` 在线上就绪后统一执行，仅极端运维才显式传 `--allow-production-activate`）且拒绝 `KNOWLEDGE_SITE_DIR`。`deploy:preview` 默认跟随当前 Git 分支部署到 `lovismind-preview`（如需指定特定预览分支，可追加 `-- --branch <分支名>`）。预览 Worker 读取构建绑定的内容，不依赖全局指针。预览验收通过后，再提交并执行正式发布命令。

邮箱认证预览先对 `lovismind-auth-preview` 应用 D1 迁移，按[邮箱认证说明](backend/README.md#邮箱认证)给 `lovismind-preview` 的 Preview 环境配置 Secrets，再通过 `npm run deploy:preview -- --branch <预览分支>`（如 `codex/email-auth`）或直接切到目标预览分支后执行 `npm run deploy:preview` 部署。验收覆盖匿名访问书库和内容接口、邮箱注册、密码登录、找回密码、旧账号绑定及管理员登录。预览和生产已分别启用 `AUTH_MODE=email`。新环境首次启用时，单独准备对应的迁移和凭证。日常发布沿用现有配置。

## 版本、记录与恢复

内容版本是标准化目录和章节数据的 SHA-256 摘要。Windows CRLF 与 Linux LF 被统一，对象字段和文件扫描顺序固定；内容相同时版本相同。导入可重跑并从完整 SQL 分块边界恢复，不删除或覆盖已完整导入的版本。

每个新 Worker 绑定自身内容版本，构建回滚后会读取它对应的旧内容；`content_current` 供历史部署兼容。

记录位于被忽略的 `.backend-build/releases/<Git SHA>.json`，包含提交、内容版本、条目数、部署 ID/URL（查到时）、状态与时间，不含凭据或笔记正文。需要跨机器留档时，将记录保存到受控备份。

失败时查看记录与 Cloudflare 构建日志。推送前失败不会切换线上内容；推送后失败可能已完成部分部署，不应假定线上未改变。修复代码需新提交并重新发布；只是网络中断或等待超时，可在 HEAD 与远端 main 完全一致时运行：

```sh
npm run release -- --resume
```

恢复仍会重建、检查和补齐相同内容，但不重复推送。若 Pages 构建本身失败，先修复原因或在 Pages 重试该提交，再恢复。其他人已经更新 main 时先同步，不能用旧提交继续激活指针。

脚本通过 Git 公共目录锁（`<git-common-dir>/lovismind-release.lock`，跨 worktree 共享；无 Git 时退回 `.backend-build/release.lock`）防止并发发布或与 D1 留存清理冲突；若进程被强制终止，确认没有发布或留存进程后才能删除遗留锁。若暂存新版本后 Pages 构建失败导致 `origin/main` 与线上版本不一致并阻塞下次发布，确认失败构建已终止后可使用 `npm run content:retention -- prepare --recover-abandoned` 与对应 `prune --recover-abandoned` 归档清理未上线的废弃快照。不同电脑发布依靠正常 Git 推送拒绝覆盖、提交号校验和上线前后远端检查；不要同时发布不同版本。

应用回滚与数据库结构回滚是两回事。需要回滚时，在 Pages 选择已验证、带鉴权的历史部署，并核对该内容版本仍在 D1；账号数据和迁移不会随页面回滚。首次启用此流程之前的 Worker 使用全局指针，回滚到这些旧版时还需将指针配套恢复。数据库恢复单独按备份方案执行，禁止回滚到原公开静态站并继续声称需要登录。

## 阅读预览图复用

构建在已有的 `.backend-build/` 目录保存本地索引与预览。每次读取源图并核对元数据、内容摘要、转换规则及 Sharp 依赖版本，校验预览文件后才复用。日志中的 reused 和 encoded 按尺寸计数。调整生成逻辑时同步更新规则版本，执行 `npx tsx --test scripts/tests/reading-images.test.ts`。索引不随站点发布，只有当前清单引用的图片进入受保护的预览目录。没有历史产物的构建正常全量生成。

## 内容版本备份与清理

生产 D1 保留当前内容版及上一个通过健康检查、内容摘要不同的生产版。排除已撤回的版本时，可给 `prepare` 传入已核对的上一版 Pages 部署地址。仅归档发布产生的版本号及对应章节、目录；账号与其他站务数据、独立的受保护内容使用原有存储。

1. 发布脚本验收生产后自动运行 `npm run content:retention -- prepare`。需要单独继续时可运行同一命令。命令打印压缩归档路径、SHA-256、大小和保留版本。待清理的旧版本积压时，发布脚本会在导入新快照前停止，留出处理备份的空间。
2. 将归档上传到私有 [Lovismind 内容版本备份](https://drive.google.com/drive/folders/19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5)。若当前会话未挂载 Google Drive MCP 连接器，优先探测并使用本机已预授权的 `gdrive` CLI（例如先运行 `gdrive auth status` 确认账号，再用 `gdrive mutate upload <归档路径> --parent 19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5` 上传，并通过 `gdrive readonly info <文件ID> --json` 回读元数据），不要在未探测本机 `gdrive` CLI 前误报无法上传。由维护者或当前 Agent 回读文件所属文件夹、文件名和大小，并核对云端 SHA-256 或用回读的文件计算 SHA-256。用核对后的值建立本地回执，字段为 `id`、`parent`、`name`、`size`（字节数）和 `sha256`。归档和回执放在被忽略的 `.backend-build/content-backups/`。
3. 执行 `npm run content:retention -- prune <归档路径> <回执路径>`。清理命令验证归档内容和回执，并在各批次核对生产提交、D1 内容指针及待删版本。上传或核对失败时保留 D1 原数据。完成后核对线上健康检查和保留的上一版。

恢复更老的版本时，从 Drive 下载对应归档并核对摘要。用 `npm run content:retention -- restore <归档路径> <内容版本ID> <输出.sql>` 生成该版本的 D1 导入 SQL，核对目标环境后导入，再验证历史部署的 `/api/release` 和登录阅读流程。恢复命令生成导入文件，旧部署切换仍按上节进行。

## 数据库迁移与首次配置

新环境先配置正确 D1 绑定、独立 `INVITE_CODE_ENCRYPTION_KEY` 和 fail closed，按 [后端说明](backend/README.md#邀请码加密密钥与增量迁移) 完成迁移和首管初始化。日常发布不重复初始化。

新增迁移必须先在预览验证。生产迁移须与新旧 Worker 兼容，明确执行：

```sh
npx wrangler d1 migrations list DB --remote --env production
npx wrangler d1 migrations apply DB --remote --env production
```

随后运行统一发布命令。结构迁移无法可靠自动撤销，所以脚本不隐藏执行迁移；缺少必要表或字段时会失败。密钥不写入仓库、命令参数或发布记录。

## 搜索、投稿与更新公告

元数据搜索在浏览器内执行；留言板的投稿仅本人及管理员可见。账号设置中改密码和永久注销由环境开关控制，现已在生产启用；新环境启用或调整口令算法时仍须先通过预览平台 CPU 测量。历史上线验收与内容公告维护说明见 [轻量功能说明（历史归档）](docs/archive/lightweight-features.md)。
