# LovisMind 缺陷复发台账与自我进化工作流

本文件是 LovisMind 的缺陷经验库与防复发门禁总表。目标很直接：**把每次踩过的坑和用户反复指出的问题，从「口头提醒」升级为「CI 硬门禁 + 单一事实源规则 + 固定回归样本」**，确保同类错误不再发生第二次。

> 完整开发与内容规范保留在各自单一事实源，本文件不重复拷贝整段规范：
> - 仓库总则：[AGENTS.md](../../AGENTS.md)
> - 内容、公式与配图规范：[Knowledge Site/README.md](../../Knowledge%20Site/README.md)
> - 发布、预览与 D1 备份：[RELEASING.md](../RELEASING.md)
> - 前端设计、交互与回归样本：共享技能 `lovismind-ui`

---

## 一、自我进化闭环工作流

每次修复 Bug、处理反复提及的体验/排版问题，或确认一条可复用规则时，固定走完以下五步：

```mermaid
flowchart LR
  A["1. 接单对照台账"] --> B["2. 排查结构性根因"]
  B --> C["3. 升级为 CI 硬门禁"]
  C --> D["4. 单一事实源同步"]
  D --> E["5. 入账与定期收敛"]
```

1. **接单对照（Intake & Match）**：动手前先扫一遍下方 `D-01`–`D-09`。若命中已有类别，直接核对历史根因与回归样本，禁止只靠直觉打补丁。
2. **根因修复（Root-Cause Fix）**：修结构性原因（CSS 级联覆盖、异步状态机锁死、解析器边界、跨模块重依赖泄漏、多文档漂移等），不只遮掩单个页面症状。
3. **门禁固化（Upgrade to Automated Guardrail）**：凡能机器检查的约束，**在同一任务中**补进 `project/scripts/tests/*.test.ts`（含 `repo-guardrails.test.ts`）或发布校验脚本（`verify-*.ts`），使 `npm run release:check` 成为不可绕过的硬门禁。**严禁把纯人工自查伪装成自动化门禁**，在表中如实标注门禁等级。
4. **同源同步（Single-Source Sync）**：只修改对应单一事实源与实际调用的共享技能/模板，**替换**冲突旧条款；禁止把同一段文字复制到多个文档导致二次漂移。
5. **入账与收敛（Ledger Update & Graduation）**：补充最新验证日期、门禁命令与回归样本；新增类别按 `D-XX` 顺延编号。**收敛规则**：当台账超过 15 条时，凡已由「CI 硬门禁」覆盖且连续 5 个以上版本零复发的条目，精炼压缩为 1 行归档索引，防止台账本身膨胀。

---

## 二、高频复发缺陷台账

> 门禁等级定义：**CI 硬门禁**（每次 `npm run release:check` / `test:release` 自动拦截，无法跳过）；**半自动门禁**（需结合浏览器/外网人工复核的交互或云盘步骤）。

| 编号 | 缺陷类别 | 典型复发症状 | 核心根因 | 门禁等级与校验命令 | 固定回归样本 | 最近核验 |
| --- | --- | --- | --- | --- | --- | --- |
| **D-01** | 学习块、题卡与折叠边界/套色混乱 | 证明未折叠或吞掉下一小问；误区/配图卷入解答折叠块；收藏题卡静青碧解答区内再套一层暖金框；题解中的交互围栏打断后续样例，或进入收藏摘录 | `campus-folds.ts` / 题索引边界漏形态；`QuestionReview` 缺 `studyProfile` 致 `.prose blockquote` 默认暖金样式泄漏 | **CI 硬门禁**：`campus-folds.test.ts`、`question-review.test.ts`、`ui-polish.test.ts`、`npm run questions:index` | 离散数学期末复习「永真式辨析」「主析取范式的极小项个数」、数分总习题四第 6 题、数分测验 1、线代作业 3/10、3B1B 线代第 6 讲、Python 数学建模例 13.1/13.4/13.6；OJ 23 C/D 与 24 F，双入口和收藏分界 | 2026-12-30 |
| **D-02** | 教学配图字号过小、斜杠分式与风格漂移 | 1120 宽图仍用 `<18px` 字号；数学分式写 `a/2`、`√(...)`、`÷`；为手机做简化窄图或裸字母线稿；静图通过源字号检查但手机读不清关键对照 | 旧脚本默认值过小；新图未自动接入发布检查 | **CI 硬门禁 + 视觉复核**：`repo-guardrails.test.ts` 自动对所有不在 `svg-legacy-allowlist.json` 中的新 SVG 跑 `check-svg-math-layout.py --new-spec`；新图另配无头 Chrome 逐图目检 | 正例：数分第 13 讲综合图、作业 10 单图；反例基线：`calculus-finals/box.svg`（旧图不回改，新图严禁复现）；新图缩略态与灯箱目检、原生读数。`scene-runtime.test.ts` 检查换基、投影和最小二乘首帧分式，动态读数及 SVG 残差标注另做浏览器复验 | 2026-12-30 |
| **D-03** | 正文清洗与 Markdown 排版瑕疵 | 正文填空线未转义 `____` 误变斜体；多点未换行；「教师解答」「易错点」回流；视频正文混入时间戳链接 | 过去仅靠交付前人肉搜索，缺少仓库级静态扫描 | **CI 硬门禁**：`repo-guardrails.test.ts` 全量扫描 `Knowledge Site/` 拦截正文未转义 `____`、`教师解答/证明`、`易错点/易错提醒`；`site-performance.test.ts` 查视频时间戳链接 | 数分作业 9 第 3（1）/8（4）题、物理作业 12 填空第 3 题与热力学例题 8、CMU AI Agents 全课 | 2026-12-30 |
| **D-04** | 收藏卡片延迟渲染、章节折叠与批注体验/格式冲突 | 收藏书内卡片/题目未按章折叠导致展开卡顿；知识卡片先闪白底或重开锁死；批注列表误置顶；批注浮窗缩放光标被覆盖；历史批注原文公式在章节改写 `\frac`→`\dfrac` 后展平失效；批注中 AI 常见中文标点加粗（`**结论：**`）与 Gemini/表格公式粘贴失效；格式浮条压顶栏或切预览残留 | 缺少章节级折叠与首帧语义色壳；`status !== "idle"` 阻断重入；全局 `!important` 覆盖局部光标；历史公式恢复仅靠精确 SHA-256；批注解析漏挂 `remarkCjkFriendly`；粘贴与浮条未护栏表格/预览态 | **CI 硬门禁**：`favorite-card-content.test.ts`、`favorites-submission-ui.test.ts`、`annotation-panel-interactions.test.ts`、`annotation-format.test.ts`、`annotation-paste.test.ts`、`backend/tests/reading-annotations.test.ts`、`reading-annotation-anchor.test.ts` | `/favorites/`、`/annotations/`（数分作业 9 第 3 题变限积分旧批注）、桌面批注浮窗 8 向缩放与浮条定位、物理作业 12 短公式 `T₁`/`T₃` | 2026-12-30 |
| **D-05** | 同设备续读与目录跳转落点漂移 | 端侧时钟偏差覆盖新进度；长章节图片或虚拟化区块回流后目录跳转/续读偏移 | 未优先按同设备段落锚点恢复并在回流后二次校准 | **CI 硬门禁**：`reading-scroll.test.ts`、`favorites-submission-ui.test.ts` | 数分第 4 讲长章、上方增高 2000px 后恢复原段落（距顶 ~105px） | 2026-12-30 |
| **D-06** | 规则文档多处复制漂移、死链与截断 | 规则整段拷贝多份后自相矛盾；根 `AGENTS.md` 超 10 KB 被截断；删改标题留下失效锚点链接 | 缺少体积与死链自动化断言 | **CI 硬门禁**：`repo-guardrails.test.ts` 强制 `AGENTS.md < 10,240 B` 并校验核心规则/README/台账内部相对路径与标题锚点有效 | `AGENTS.md`、`project/AGENTS.md`、`Knowledge Site/README.md`、`project/docs/defect-ledger.md`、`project/RELEASING.md` | 2026-12-30 |
| **D-07** | 环境工具漏探与手动交接缺路径 | 无 Google Drive MCP 时漏探本机 `gdrive` CLI；豆包手动提示词缺输入/输出完整绝对路径 | 流程依赖前置探测与字段核对 | **流程门禁**：按 `RELEASING.md` 与 `google-drive.md` 先执行 `gdrive account current`；按 `doubao-prompt.md` 核对绝对路径与独占输出目录 | D1 备份上传至 `19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5`、豆包手动提示词 | 2026-12-30 |
| **D-08** | 文案堆砌 AI 味小字、陈旧数量词与废弃入口 | 自明主标题下堆砌解释性副标题；校内课程简介写死「12 份作业 / 4 套卷」很快过期；已淘汰的老用户用户名登录/绑定邮箱入口残留在 UI 与文档 | 缺少文案与入口的静态回归断言 | **CI 硬门禁**：`landing-interactions.test.ts`、`auth-screen.test.ts`、`repo-guardrails.test.ts`（断言首页无多余解释小字与左上角副标、登录弹窗无副标题与旧用户名入口、校内课程简介无作业/试卷硬编码数量） | 首页 `/`、登录/注册弹窗、`/settings/`、6 门校内课程 `_book.md` 及英文译文、`/about/` | 2026-12-30 |
| **D-09** | 包体积泄漏、客户端重复水合、API/D1 风暴与长章强制重排 | 复用轻量组件（如 `FavoriteButton`、`AnnotationTitle`）顺带拉入 350–620 KB 重依赖（KaTeX/Markdown/CodeMirror）；阅读页客户端同步重跑 Markdown/KaTeX 造成 >300ms 阻塞；单次进章触发 6 个独立请求与重复 D1 扫描；长章挂载期对嵌套标题逐一调 `getClientRects()` 或对高频卡片用 `:has()` 强行解开 `content-visibility: auto` 造成 >300ms 布局长任务；场景加载表进入无场景章节，首帧切换推移后文；性能调优误在 `/` 暂停全局弹性网格 | 轻重组件混放同文件；正文 Markdown 放在客户端组件；目录/日志全量塞入首屏 HTML；多接口分散鉴权与未缓存旧迁检查；`TableOfContents` 逐标题触发布局读取与 `:has()` 整子树样式失效；`ElasticGrid` 误加 `pathname === "/"` 暂停 | **CI 硬门禁**：`repo-guardrails.test.ts` 锁定模块导入边界与 `out/` 路由 JS/HTML 体积预算；`site-performance.test.ts`、`landing-interactions.test.ts` 与 `backend/tests/chapter-bootstrap.test.ts` 校验 `ServerMarkdown` 一致性、聚合引导、弹性网格与缓存 | `/library/`、`/about/`、`/favorites/`、`/annotations/`、`/` 弹性网格、`campus-mathematical-analysis/32-homework-08`、`campus-discrete-mathematics/10-final-review` | 2026-12-30 |
| **D-10** | 交互可视化外壳分裂、标签错位、悬停跳动与窄屏截断 | 新旧交互图卡片/无框不统一且新图/背包漏左上角「交互」标签；`.prose p` 外边距导致标签与标题错位；悬停改变底栏行数引发整页跳动；`live` 态隐藏静态层占 200px 空白；背包 9 列在手机 `< 20rem` 被 `<details>` 与 `min-width: 21rem` 裁切第 8 列 | `InteractiveFrame` 在 `inline` 分支隐藏 `.badge` 并用 `<p>` 排标题；底栏允许自由折行；`study-static` 仅 `visibility: hidden`；背包窄屏强设 `min-width: 21rem` | **CI 硬门禁 + 浏览器目检**：`scene-runtime.test.ts` 锁定统一无框壳、`交互` 徽标、非 `<p>` 标题、单行防跳底栏与 9 列无 `<details>` 背包；无头 Chrome 核验 1280/390/320px | 数分第 4 讲 `epsilon-n-compare`（悬停零跳动、零错位）、OJ 23 D `knapsack-order`（320/390px 九列全显）、MIT 线代第 16 讲 `least-squares` | 2026-12-30 |

---

## 三、每次修复与合并前 5 问自检

1. **是否查过台账？** 改动模块是否命中 `D-01`–`D-09`，对应回归样本是否都测过？
2. **有没有升级为 CI 硬门禁？** 若修复了真实 Bug 或性能退化，是否已写入测试/校验脚本，让未来回退立刻报红？
3. **有没有拖入重依赖或膨胀首屏？** 新增 `import` 是否把 `markdown.tsx`、`katex`、`highlight.js`、`codemirror` 或大 JSON 拖进了不该包含它的路由？
4. **规则有没有只写一处且无死链？** 是否只在单一事实源修改并同步被调用技能，且 `AGENTS.md < 10 KB`？
5. **有没有残留 AI 味小字或易过时计数？** 标题自明处是否已去冗余副标题，校内课程简介是否不含硬编码作业/试卷数量？
