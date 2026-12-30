# 本仓库工作规则

## 单一事实源（改前先查，改后同源同步）

避免多文档整段复制导致漂移；本文件仅保留全仓底线与红线（须严格 `< 10 KB`），完整细则与回归样本见各单一事实源：

| 领域 | 单一事实源 |
| --- | --- |
| 前端设计、交互、光标、动效与回归样本 | 共享技能 `lovismind-ui`（含 `references/场景与回归样本.md`、`references/验证指南.md`） |
| 交互式可视化画布（Interactive V2） | [交互画布规范](project/components/interactive/README.md) |
| 笔记体裁、公式、新教学配图与题目收藏 | [成稿规范](<Knowledge Site/README.md>)、[C++ 教学配图模板](project/docs/cpp-diagram-template.md) 与共享技能 `deepnotes` |
| 发布、预览、回滚与 D1 备份清理 | [发布与恢复指南](project/RELEASING.md) |
| 账号架构、在线 API 与数据库迁移 | [后端说明](project/backend/README.md) |
| 高频复发缺陷台账与自我进化闭环 | [缺陷复发台账](project/docs/defect-ledger.md) |
| T3 多 Agent 协作路由与模型策略 | `C:/Users/LENOVO/.t3/userdata/team-mode/SKILL.md` 及同目录 `route-health.json` |

## 独立分支先行

- 新功能、功能调整或大范围修复均先基于 `origin/main` 建独立分支（如 `neon/<任务名>`、`codex/<任务名>`），不在 `main` 上直接实现；切分支前核对工作区并保留未提交改动。
- 完成后按下方发布流程验证上线；用户要求暂不合并或暂不发布时保留工作分支。

## 更新日志与文案克制（反 AI 味）

- `project/content/updates.json` 面向读者简洁归纳可见变化（同课修订合并，核对日期、版本、中英文与链接）；内部规范与工程细节留在维护文档或提交说明。
- **反 AI 味底线**：主标题、分区标题、弹窗与卡片已自明时，**禁止**在下方堆砌解释性小字、宣传套话或重复说明；仅在确需操作前提、权限边界或例外提示时保留极短实质短句。

## 前端与架构核心红线（细则见 `lovismind-ui` 与 `defect-ledger.md`）

- **优先级与定制光标**：LovisMind 偏好高于通用设计技能。悬停逐类授权，严禁全局 `button:hover` 阴影框或透明控件上浮；全站品牌定制 SVG 光标须完整覆盖滑块（`range` 排除文本工字光标）、拖拽手柄与自定义搜索清空按钮，严禁泄漏原生光标。弹窗与弹层经 portal 挂载到 `document.body`。
- **隐私与访问边界**：私有 HTML、RSC 与 API 保持 `private, no-store`；`AUTH_MODE=email` 下所有私有路由统一要求已绑定邮箱；切换账号彻底隔离旧态缓存；公开截图仅用演示数据。
- **学习块、收藏与批注**：题干与独立小问常显，原解与 AI 补解默认折叠且不加「教师」前缀；误区、理解关键、总结、配图与图注放解答外常显，**解答区内严禁嵌套暖金框**。收藏与批注均按大类 → 书 → 章 → 条目逐级折叠并防白闪/加载锁死；桌面批注浮窗 8 向拖动缩放、搜索框锁宽、列表原地开合。
- **性能与包体积底线（D-09）**：手机端（≤767px）固定 16px 正文并隐藏字号控件；首页保留独立叙事动效曲线；`prefers-reduced-motion` 直接呈现结果。重依赖（`markdown.tsx`/`katex`/`highlight.js`/`codemirror`/`updates.json`）严禁静态导入共享入口或轻量按钮；章节正文构建期服务端直出，进章走单次 `/api/chapter-bootstrap`。性能改动须同设备同构建实测对照。
- **结构与安全红线**：改动分类、书名、URL `slug` 或数据库 Schema 前先确认并保留旧路径兼容；严禁提交密钥、`.dev.vars` 或未备份的破坏性 D1 操作。

## 内容、公式与教学配图红线（细则见 `Knowledge Site/README.md`）

- **正文与公式**：数学分式统一水平分数线（行内 `\dfrac{a}{b}`、行间 `\frac{a}{b}`），禁止用 `/` 或 `÷` 排数学分式（单位、商结构、代码与整数除法除外）；填空线逐个转义 `\_\_\_\_`；学习提示统一称「误区」；视频笔记仅在独立「时间轴 / Timeline」纯文本列时间（≤10 行，中英对齐），正文无时间戳链接。增改题目后运行 `npm run questions:index` 核对题键不变。
- **新教学配图与交互图**：新图及重绘旧图正文/标注硬底线 `≥ 18px`、角标 `≥ 14px`，经 `svg_math_text.py` / `svgkit.py` 输出水平分数线与带横梁根号，保留「图形 + 局部解释/桥接公式」，交付前必过 `check-svg-math-layout.py --new-spec`（`D-02` LF 归一化哈希门禁）与无头浏览器目检。固定关系用静图，交互图遵循 [交互画布规范](project/components/interactive/README.md) 且围栏下仅留极简单句。
- **校内课程简介、封面与原件**：校内课程 `_book.md` 及英文译文简介**禁止**写死作业份数、题数、章数、课件数或试卷套数；封面沿用全出血 3D 精装学术插画（无叠字、禁用 SVG 占位、每书独立高对比书脊色）；课件与作业原件按原格式备份至 Google Drive 并回读真实预览链接，共享由用户手动完成。

## 缺陷复发闭环与自我进化

1. **改前对照台账**：处理 Bug 或复发问题前先查 [defect-ledger.md](project/docs/defect-ledger.md)（`D-01`–`D-12`）。
2. **根因修复 + 门禁固化**：凡可机器校验的约束须在同一任务中沉淀进测试或校验脚本（`npm run release:check` 拦截）。
3. **同源同步 + 更新台账**：可复用规范只写回单一事实源并同步被调用共享技能（含私有 `Lovis-Log/agent-skills`），替换冲突旧条款并更新台账，禁止跨文件整段复制。

## 修改完成后直接发布

除非用户明确要求仅出方案、只读检查、仅本地修改或暂不发布，常规任务默认端到端完成，不再逐步追问：

1. 完成修改、必要的读者向更新日志与对应验证（全量本地门禁 `npm run release:check`）。
2. 仅显式暂存本任务涉及文件并提交，严禁 `git add .` / `git add -A`；本地已配置 `.githooks/pre-push`（`npm run hooks:install`）拦截绕过发布脚本直推 `main`。
3. 在 `project/` 执行 `npm run release`（合并 `origin/main` → 全量门禁 → 核验迁移与暂存 D1 → 推送 `HEAD:main` → 轮询生产 `/api/release` 与匿名烟雾测试 → 快进本地 `main` → 触发 D1 留存准备），同时核验 GitHub Actions `LovisMind CI` 通过。
4. 若需清理生产 D1 历史版本，按 [RELEASING.md](project/RELEASING.md#内容版本备份与清理) 备份至 Google Drive `19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5`（无 MCP 时优先用本机 `gdrive` CLI：`gdrive auth status` / `gdrive mutate upload` / `gdrive readonly info`），核验回执后执行 `npm run content:retention -- prune`。
5. 生产确认上线后再一次性汇报提交号、上线状态、D1 留存结果与同步更新的规范。

## T3 协作与豆包手动提示词

- T3 多 Agent 协作路由、并发软上限与 worktree 清理以 `C:/Users/LENOVO/.t3/userdata/team-mode/SKILL.md` 及 `route-health.json` 为准；用户要求单干或限定范围时立即遵从。
- **豆包仅限用户点名时生成手动提示词**，**严禁**通过任何工具、浏览器、应用或 CLI 自动调用或操作豆包；提示词正文须自带核实过的输入、参考稿与独占输出完整绝对路径。
