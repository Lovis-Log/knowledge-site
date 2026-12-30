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

1. **接单对照（Intake & Match）**：动手前先扫一遍下方 `D-01`–`D-12`。若命中已有类别，直接核对历史根因与回归样本，禁止只靠直觉打补丁。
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
| **D-02** | 教学配图字号过小、斜杠分式与风格漂移 | 1120 宽图仍用 `<18px` 字号；数学分式写 `a/2`、`√(...)`、`÷`；为手机做简化窄图或裸字母线稿；静图通过源字号检查但手机读不清关键对照；重绘旧图因路径仍在 allowlist 被跳过检查 | 旧脚本默认值过小；新图未自动接入发布检查；allowlist 仅按路径未校验内容哈希；无参全扫漏掉 `course-materials` | **CI 硬门禁 + 视觉复核**：`repo-guardrails.test.ts` 对不在 `svg-legacy-allowlist.json` 或 SHA-256 哈希已变的新/重绘 SVG 跑 `check-svg-math-layout.py --new-spec`（全扫覆盖 `images` 与 `course-materials`）；新图另配无头 Chrome 逐图目检 | 正例：数分第 13 讲综合图、作业 10 单图；反例基线：`calculus-finals/box.svg`；`scene-runtime.test.ts` 查代数首帧水平分式 | 2026-12-30 |
| **D-03** | 正文清洗与 Markdown 排版瑕疵 | 正文填空线未转义 `____` 误变斜体；多点未换行；「教师解答」「易错点」回流；视频正文混入时间戳链接 | 过去仅靠交付前人肉搜索，缺少仓库级静态扫描 | **CI 硬门禁**：`repo-guardrails.test.ts` 全量扫描 `Knowledge Site/` 拦截正文未转义 `____`、`教师解答/证明`、`易错点/易错提醒`；`site-performance.test.ts` 查视频时间戳链接 | 数分作业 9 第 3（1）/8（4）题、物理作业 12 填空第 3 题与热力学例题 8、CMU AI Agents 全课 | 2026-12-30 |
| **D-04** | 收藏卡片延迟渲染、章节折叠与批注体验/格式冲突 | 收藏书内卡片/题目未按章折叠导致展开卡顿；知识卡片先闪白底或重开锁死；批注列表误置顶；批注浮窗缩放光标被覆盖；历史批注原文公式在章节改写 `\frac`→`\dfrac` 后展平失效；批注中 AI 常见中文标点加粗（`**结论：**`）与 Gemini/表格公式粘贴失效；**块级公式复制/粘贴强行把 `$$` 拆成多行或夹空行，编辑删掉一个 `$` 或换行即连累后文全部公式渲染崩溃；桌面批注浮窗搜索框随窗口拉宽无限拉伸**；格式浮条压顶栏或切预览残留 | 缺少章节级折叠与首帧语义色壳；`status !== "idle"` 阻断重入；全局 `!important` 覆盖局部光标；历史公式恢复仅靠精确 SHA-256；批注解析漏挂 `remarkCjkFriendly`；粘贴把单行块级公式写成 `$$\n...\n$$` 且未隔离残缺 `$$` 定界符 / `math.meta`；桌面浮窗 `.floating .searchBox` 共用 `flex: 1` 未锁宽 | **CI 硬门禁**：`favorite-card-content.test.ts`、`favorites-submission-ui.test.ts`、`annotation-panel-interactions.test.ts`、`annotation-format.test.ts`、`annotation-paste.test.ts`、`annotation-live-markdown.test.ts`、`annotation-rendering.test.ts`、`reading-math-copy.test.ts`、`repo-guardrails.test.ts`、`backend/tests/reading-annotations.test.ts`、`reading-annotation-anchor.test.ts` | `/favorites/`、`/annotations/`（数分作业 9 第 3 题变限积分旧批注）、桌面批注浮窗 8 向缩放与固定宽搜索框（`max-width: 200px`）、单行 `$$2e = k\lambda$$` 粘贴与残缺 `$`/`$$` 局部容错编辑、物理作业 12 短公式 `T₁`/`T₃` | 2026-12-30 |
| **D-05** | 同设备续读与目录跳转落点漂移 | 端侧时钟偏差覆盖新进度；长章节图片或虚拟化区块回流后目录跳转/续读偏移 | 未优先按同设备段落锚点恢复并在回流后二次校准 | **CI 硬门禁**：`reading-scroll.test.ts`、`favorites-submission-ui.test.ts` | 数分第 4 讲长章、上方增高 2000px 后恢复原段落（距顶 ~105px） | 2026-12-30 |
| **D-06** | 规则文档多处复制漂移、死链与截断 | 规则整段拷贝多份后自相矛盾；根 `AGENTS.md` 超 10 KB 被截断；删改标题留下失效锚点链接 | 缺少体积与死链自动化断言 | **CI 硬门禁**：`repo-guardrails.test.ts` 强制 `AGENTS.md < 10,240 B` 并校验核心规则/README/台账内部相对路径与标题锚点有效 | `AGENTS.md`、`project/AGENTS.md`、`Knowledge Site/README.md`、`project/docs/defect-ledger.md`、`project/RELEASING.md` | 2026-12-30 |
| **D-07** | 环境工具漏探与手动交接缺路径 | 无 Google Drive MCP 时漏探本机 `gdrive` CLI 或使用错误子命令；豆包手动提示词缺输入/输出完整绝对路径 | 流程依赖前置探测与字段核对 | **流程门禁**：按 `RELEASING.md` 与 `google-drive.md` 先执行 `gdrive auth status`（上传用 `gdrive mutate upload`，回读用 `gdrive readonly info`）；按 `doubao-prompt.md` 核对绝对路径与独占输出目录 | D1 备份上传至 `19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5`、豆包手动提示词 | 2026-12-30 |
| **D-08** | 文案堆砌 AI 味小字、陈旧数量词与废弃入口 | 自明主标题下堆砌解释性副标题；校内课程简介写死「12 份作业 / 4 套卷」很快过期；已淘汰的老用户用户名登录/绑定邮箱入口残留在 UI 与文档 | 缺少文案与入口的静态回归断言 | **CI 硬门禁**：`landing-interactions.test.ts`、`auth-screen.test.ts`、`repo-guardrails.test.ts`（断言首页无多余解释小字与左上角副标、登录弹窗无副标题与旧用户名入口、校内课程简介无作业/试卷硬编码数量） | 首页 `/`、登录/注册弹窗、`/settings/`、6 门校内课程 `_book.md` 及英文译文、`/about/` | 2026-12-30 |
| **D-09** | 包体积泄漏、客户端重复水合、API/D1 风暴与长章强制重排 | 复用轻量组件（如 `FavoriteButton`、`AnnotationTitle`）顺带拉入 350–620 KB 重依赖（KaTeX/Markdown/CodeMirror）；阅读页客户端同步重跑 Markdown/KaTeX 造成 >300ms 阻塞；单次进章触发 6 个独立请求与重复 D1 扫描；长章挂载期对嵌套标题逐一调 `getClientRects()` 或对高频卡片用 `:has()` 强行解开 `content-visibility: auto` 造成 >300ms 布局长任务；场景加载表进入无场景章节，首帧切换推移后文；性能调优误在 `/` 暂停全局弹性网格 | 轻重组件混放同文件；正文 Markdown 放在客户端组件；目录/日志全量塞入首屏 HTML；多接口分散鉴权与未缓存旧迁检查；`TableOfContents` 逐标题触发布局读取与 `:has()` 整子树样式失效；`ElasticGrid` 误加 `pathname === "/"` 暂停 | **CI 硬门禁**：`repo-guardrails.test.ts` 锁定模块导入边界与 `out/` 路由 JS/HTML 体积预算；`site-performance.test.ts`、`landing-interactions.test.ts` 与 `backend/tests/chapter-bootstrap.test.ts` 校验 `ServerMarkdown` 一致性、聚合引导、弹性网格与缓存 | `/library/`、`/about/`、`/favorites/`、`/annotations/`、`/` 弹性网格、`campus-mathematical-analysis/32-homework-08`、`campus-discrete-mathematics/10-final-review` | 2026-12-30 |
| **D-10** | 交互可视化外壳分裂、冗长读图说明、粗顿交互与画布溢出 | 新旧交互图卡片/无框不统一且漏「交互」徽标；`.prose p` 致标题错位；悬停改变底栏行数跳动；背包交互图缺上轮基线与依赖箭头；`heat-stencil`/`backward-choice` 退化为纯文字表格；**SVG 场景 `.svg { overflow: visible }` 致近共线分解线冲出画布压住正文；滑块步长过粗（如 `1/3`、`5°`）拖动卡顿；拖拽圆点过大且压箭尖；右侧堆砌三列文字表与重复底栏；方框按钮杂乱**；交互图前后堆砌 200–800 字读图说明书与附题；Canvas 内含 `9–10.5px` 微型字 | `InteractiveFrame` 与各场景自定义控件分裂；SVG 缺 `<clipPath>` 与线段裁剪；滑块步长绑定稀疏预设；大实心圆点缺留白环；纯 DOM 表格代替视觉图+单行公式栏 | **CI 硬门禁 + 浏览器目检**：`scene-runtime.test.ts`、`visual-geometry.test.ts` 锁定无框壳、`交互` 徽标与几何模型；`repo-guardrails.test.ts` 强制全站场景 CSS 零 `.svg { overflow: visible }`、Interactive V2 细线滑块/下划线页签、紧凑纸环手柄、去三列文字表与读图说明 ≤ 130 原字符；无头 Chrome 核验 1280/390/320px 深浅主题 | 3B1B 线代第 13 讲 `basis-coordinates`（Jennifer 连续滑块 + 斜基网格 + 单行公式栏）、线代 4.4 `basis-coordinates`（`219°/211°` 近共线零溢出）、点积与二次曲面、`linear-transform` Canvas 纸环手柄、数分第 4 讲 `epsilon-n-compare`、OJ 23 D `knapsack-order`、物理 `work-area` | 2026-12-30 |
| **D-11** | 定制光标遗漏滑块/搜索框与原生光标泄漏 | 滑动条 `input[type="range"]` 显示文本“工”字光标；搜索框原生 `×`（`::-webkit-search-cancel-button`）与叠放放大镜绕过定制光标；交互图拖拽手柄/可点击节点直接写 `cursor: grab/pointer/ew-resize` 退回系统原生光标 | `reader-refinements.css` 对所有 `input` 强设 `cursor-text.svg !important` 漏排 `[type="range"]`；四处搜索框未隐藏原生 `×` 换自定义按钮；场景 CSS/内联样式缺品牌 SVG 光标 URL | **CI 硬门禁 + 浏览器目检**：`repo-guardrails.test.ts` 校验全部 9 个活跃品牌光标 SVG 有效、`reader-refinements.css` 隐藏原生清空钮并排除 `range` 文本光标、四处搜索框均含自定义清空钮、交互目录零裸 `grab/grabbing/ew-resize` 泄漏 | `/favorites/` 与 `/annotations/` 搜索框、批注浮窗与移动目录搜索框、数分第 4 讲 `epsilon-n-compare` 滑块、相图/拟合/物理拖拽手柄 | 2026-12-30 |
| **D-12** | 发布流水线旁路、健康检查过宽、跨平台门禁漂移与私有路由鉴权口径不一 | 直接 `git push main` 绕过 D1 暂存与全量测试；`/api/release` 面对 `{}` 目录与零章节仍报 `ready: true`；Windows CRLF 哈希导致 489 个旧 SVG 在 Linux CI 失配；独立 `content:import` 误激活生产指针；邮箱模式下部分私有 API 漏检绑定邮箱；多 worktree 并发锁与失败构建互锁 | 缺 GitHub Actions CI 与 `pre-push` 防直推护栏；`releaseReady()` 未校验预期条目数与章节存在；allowlist 哈希未归一化 LF；`requireUser` 漏传 `emailAuth`；锁仅限单目录 | **CI 硬门禁**：`.github/workflows/ci.yml`（Linux 全量 `release:check`）、`.githooks/pre-push`（拦截非 `release.ts` 直推 `main`）、`repo-guardrails.test.ts`（D-02 LF 归一化哈希 + D-12）、`backend/tests/release-health.test.ts`、`backend/tests/email-auth.test.ts`、`scripts/tests/content-release.test.ts` | `/api/release`（`entries === expectedEntries`）、`old_reader` 全私有路由 403 矩阵、`LovisMind CI` Ubuntu 构建、`.githooks/pre-push` | 2026-12-30 |

---

## 三、每次修复与合并前 5 问自检

1. **是否查过台账？** 改动模块是否命中 `D-01`–`D-12`，对应回归样本是否都测过？
2. **有没有升级为 CI 硬门禁？** 若修复了真实 Bug 或性能退化，是否已写入测试/校验脚本，让未来回退立刻报红？
3. **有没有拖入重依赖或膨胀首屏？** 新增 `import` 是否把 `markdown.tsx`、`katex`、`highlight.js`、`codemirror` 或大 JSON 拖进了不该包含它的路由？
4. **规则有没有只写一处且无死链？** 是否只在单一事实源修改并同步被调用技能，且 `AGENTS.md < 10 KB`？
5. **有没有残留 AI 味小字或易过时计数？** 标题自明处是否已去冗余副标题，校内课程简介是否不含硬编码作业/试卷数量？
