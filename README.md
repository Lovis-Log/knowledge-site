# LovisMind

> Where readings linger and thoughts intertwine. 文字留痕，思绪成网。

LovisMind 是 Lovis 的个人知识库，按课程与主题整理课堂笔记、作业解析、AI 实践与精选阅读。

[访问 LovisMind](https://lovismind.top/) · [关于本站](https://lovismind.top/about/) · [更新日志](https://lovismind.top/about/#updates)

## 内容与仓库边界

仓库根目录是整个 Obsidian vault，`.gitignore` 使用白名单，仅跟踪两类公开内容：

| 目录 | 内容 | 是否进入 Git |
|---|---|---|
| `project/` | Next.js 站点代码与技术文档 | 是 |
| `Knowledge Site/` | 成稿笔记（站点内容源：校内课程、专业课程、AI Era、精选收录） | 是（公开可见） |
| vault 其他目录（字幕稿、摘录、私人笔记） | 原始素材与个人配置 | **否** |

笔记基于公开课程资料与个人学习整理，部分内容由 AI 辅助整理；引用前请核对篇首「来源」。**本仓库公开可见**，请不要提交字幕稿与私人摘录，提交时仅暂存本任务文件，禁止 `git add .` 或 `git add -A`。

## 本地开发

需要 Node.js 24。首次启动完整站点时先按[后端说明](project/backend/README.md)配置本地 `.dev.vars`，再从仓库根目录执行：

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

`npm run dev` 仅用于界面调试；统一验收使用 `npm run release:check`，生产发布使用 `npm run release`。

## 文档

- [project/README.md](project/README.md) — 站点架构、开发与部署说明
- [project/RELEASING.md](project/RELEASING.md) — 唯一现行发布与恢复流程
- [project/backend/README.md](project/backend/README.md) — 账号系统、接口与数据库迁移
- [project/docs/defect-ledger.md](project/docs/defect-ledger.md) — 高频复发缺陷台账与自我进化工作流
- [project/components/interactive/README.md](project/components/interactive/README.md) — 交互式实验画布注册与开发说明
- [Knowledge Site/README.md](Knowledge%20Site/README.md) — 笔记目录、命名与 frontmatter 约定
