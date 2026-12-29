# LovisMind 缺陷复发台账与自我进化工作流

本文件是 LovisMind 的缺陷经验库与防复发门禁总表。目标很直接：**把每次踩过的坑和用户反复指出的问题，从「口头提醒」升级为「自动化门禁 + 单一事实源规则 + 固定回归样本」**，确保同类错误不再发生第二次。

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
  B --> C["3. 升级为自动化门禁"]
  C --> D["4. 单一事实源同步"]
  D --> E["5. 更新台账与回归样本"]
```

1. **接单对照（Intake & Match）**：动手前先扫一遍下方 `D-01`–`D-08`。若命中已有类别，直接核对历史根因与回归样本，禁止只靠直觉打补丁。
2. **根因修复（Root-Cause Fix）**：修结构性原因（CSS 级联覆盖、异步状态机锁死、解析器边界、脚本默认值、多文档漂移等），不只遮掩单个页面症状。
3. **门禁固化（Upgrade to Automated Guardrail）**：凡能机器检查的约束，**在同一任务中**补进单元测试（`project/scripts/tests/*.test.ts`）、发布校验脚本（`verify-*.ts`）或 SVG 审计脚本（`check-svg-math-layout.py --new-spec`）。能交给测试/脚本守卫的，绝不只写一句文字叮嘱。
4. **同源同步（Single-Source Sync）**：只修改对应单一事实源与实际调用的共享技能/模板，**替换**冲突旧条款；禁止把同一段文字复制到多个文档导致二次漂移。
5. **入账与收敛（Ledger Update）**：在下方台账补充最新触发日期、新增门禁命令与回归样本；新增缺陷类别按 `D-XX` 顺延编号。已有 100% 强门禁且多版本零复发的条目保持精炼，不堆积流水账。

---

## 二、高频复发缺陷台账

| 编号 | 缺陷类别 | 典型复发症状 | 核心根因 | 自动化门禁 / 校验命令 | 固定回归样本 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| **D-01** | 学习块、题卡与折叠边界/套色混乱 | 证明未折叠或吞掉下一小问/题干；误区、理解关键或讲解配图被卷入解答折叠块；知识点标题题未入题卡；收藏题卡静青碧解答区内再套一层暖金色引用框 | `campus-folds.ts` / 题索引边界未覆盖多形态题面；`QuestionReview` 渲染 Markdown 不传 `studyProfile` 时 `globals.css` `.prose blockquote` 默认暖金样式泄漏进 `.answerSection` | `npx tsx --test scripts/tests/campus-folds.test.ts scripts/tests/question-review.test.ts scripts/tests/ui-polish.test.ts`；`npm run questions:index` | `campus-discrete-mathematics/10-final-review`（「永真式辨析」「主析取范式的极小项个数」）、数分总习题四第 6 题、数分课堂测验 1、线代作业 3/10、3B1B 线代第 6 讲、Python 数学建模例 13.1/13.4/13.6 | 门禁守卫中 |
| **D-02** | 教学配图字号过小、斜杠分式与风格漂移 | 1120 宽图仍用 `14–17px` 字号导致正文缩显后发虚；数学公式写 `(√2/2)a`、`a/2`、`R/√3`、`√(...)` 等斜杠分式或括弧根号；为手机删步做简化窄图；全篇代数演算抄进图里或退化为裸字母线稿 | 旧脚本默认值过小（`svgkit.py` 原默认 `11–14px`）；旧文档允许 `12–15px` 及纯文本符号；`check-svg-math-layout.py` 原未卡最小字号且将斜杠分式仅作 `info` | `python -X utf8 project/scripts/check-svg-math-layout.py --new-spec --files <新图>`（强制主字号 `≥ 18px`、角标 `≥ 14px`、斜杠数学分式报 `error`、`÷`/`^`/明文 `_`/`√(...)`/重复层/碰撞越界全拦截）；`svgkit.py` 新默认字号与 `math_text`；无头 Chrome 逐图目检 | 正例：数分第 13 讲综合图、作业 10 单图；反例基线：`calculus-finals/box.svg`（已发布旧图不回改，新图严禁复现） | 门禁已升级（2026-12-29） |
| **D-03** | 正文清洗与 Markdown 排版瑕疵 | 填空线未转义下划线导致相邻空格间变成斜体；多点说明未逐条换行；残留机械代入验算与冗长笔误说明；旧术语「教师解答」「易错点 / 易错提醒」回流；视频正文混入时间戳或时间链接 | 起稿与精修后缺少针对已知高频污染项的机械扫描 | `deeplearn.py normalize`、`npm run verify`，交付前检索未转义 `____`、`教师` 前缀、`易错点`、正文时间链接与时间轴行数 `≤ 10` | 数分作业 9 第 3（1）/8（4）题、物理作业 12 填空第 3 题与热力学例题 8 | 持续守卫 |
| **D-04** | 收藏卡片延迟渲染、短公式滚动与批注浮窗交互冲突 | 收藏页展开书籍后知识卡片先以无底色白块闪现、切标签重闪或收起重开锁死在 `loading`；批注列表点击条目误滚回顶部；解答开合后高亮/虚线滞后；短公式误现横向滚动条；批注浮窗仅左下角可缩放且光标被全局 `button { cursor !important }` 覆盖 | 异步拉取未做空闲/悬停预热且未首帧渲染语义色壳；`status !== "idle"` 阻断并发重入；全局 `!important` 光标覆盖局部交互光标 | `npx tsx --test scripts/tests/favorite-card-content.test.ts scripts/tests/favorites-submission-ui.test.ts scripts/tests/annotation-panel-interactions.test.ts scripts/tests/annotation-line-geometry.test.ts scripts/tests/reading-annotation-anchor.test.ts` | `/favorites/`（展开书籍、切标签、展开知识卡片与题目）、桌面批注浮窗四边四角缩放、物理作业 12 短公式 `T₁`/`T₃` | 门禁已升级（2026-12-29） |
| **D-05** | 同设备续读与目录跳转落点漂移 | 端侧时钟偏差导致旧进度覆盖新进度；长章节图片或虚拟化区块回流后目录跳转或续读落点偏移 | 未优先按同设备段落锚点恢复并在回流后校准最终位置 | `npx tsx --test scripts/tests/reading-scroll.test.ts scripts/tests/favorites-submission-ui.test.ts` | 数分第 4 讲长章、模拟上方增高 2000px 后恢复原段落（距顶 ~105px） | 门禁守卫中 |
| **D-06** | 规则文档多处复制漂移与上下文截断 | 同一规范被整段复制进 6+ 份文档，改一处后多处自相矛盾（如「误区默认折叠」与「误区常显」并存、`12px` 与 `15px` 并存）；根目录 `AGENTS.md` 膨胀超 18 KB 在会话注入时被截断后半截；旧工作目录留存过期 skill 副本 | 缺少单一事实源约束和文档体积预算，每次追加偏好都多文件同步粘贴 | 根目录 `AGENTS.md` 保持 `< 10 KB`（零截断）；所有规则改在单一事实源并替换旧条款；清理过期副本 | `AGENTS.md` 字节数检查、`lovismind-ui/references/场景与回归样本.md`、`deepnotes/references/visuals.md` | 已重构收敛（2026-12-29） |
| **D-07** | 环境工具漏探与手动交接缺路径 | 当前会话无 Google Drive MCP 时直接声称无法上传 D1 备份，漏探本机已预授权的 `gdrive` CLI；豆包手动提示词未自带输入/输出完整绝对路径，导致无法直接复制使用 | 发布与云盘文档未注明 `gdrive` CLI 回退路径；生成手动提示词前未逐项校验路径字段 | 按 `RELEASING.md` 与 `google-drive.md` 先探测 `gdrive account current`；按 `doubao-prompt.md` 核对绝对路径与独占输出目录 | D1 内容版本备份至私有云盘文件夹 `19-1W7vkvjwPnRFFP63Pf43KBTDZ6qvF5`、豆包批量整理提示词 | 流程已固化（2026-12-29） |
| **D-08** | 界面与文案堆砌 AI 味解释性小字 | 在已经清晰自明的大标题下习惯性补充冗长解释小字、宣传套话或重复操作说明（如“简洁的版面，顺手的阅读工具…”“验证邮箱并注册，登录即可进入书库”），稀释版面焦距且显露模板化 AI 腔 | 缺少「标题自明时不附解释小字」的文案红线，默认套用标题 + 副标题 + 按钮模板 | `npx tsx --test scripts/tests/landing-interactions.test.ts`（首页无冗余解释小字与 3 条核心 FAQ 回归断言） | 首页（`/`）中英文、深浅主题、桌面与 390px 窄屏 | 门禁已建立（2026-12-29） |

---

## 三、每次修复与合并前 4 问自检

1. **是否查过台账？** 本次改动涉及的模块是否对应 `D-01`–`D-08` 中的某一类，对应回归样本是否都测过？
2. **有没有留下机器门禁？** 如果这次修复了一个真实 Bug，是否已新增/补充至少一条自动化测试或脚本校验，保证以后一旦回退会立刻报红？
3. **规则有没有只写一处？** 是否只更新了单一事实源及被调用技能，同时删掉了冲突旧条款，且根目录 `AGENTS.md` 保持在 10 KB 内不被截断？
4. **有没有残留 AI 味小字？** 新增或修改的页面标题、弹窗与卡片，如果主标题已经说清，是否已删掉多余的解释性副标题与过渡废话？
