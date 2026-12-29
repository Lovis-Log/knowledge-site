<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## LovisMind 项目入口

先读[仓库规则](../AGENTS.md)、[缺陷复发台账](docs/defect-ledger.md)与共享技能 `lovismind-ui`。交互过渡使用 `app/globals.css` 的时长与曲线，命令式界面动画使用 `lib/ui-motion.ts`，教学画布沿用 `lib/motion.ts` 与[画布规范](components/interactive/README.md)。生产发布、预览与 D1 备份流程以[发布指南](RELEASING.md)为准。
