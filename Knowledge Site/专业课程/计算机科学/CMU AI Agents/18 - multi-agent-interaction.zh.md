---
slug: "18-multi-agent-interaction"
title: "多 agent 交互：测试时计算、与其他实体互动，以及训练与评估环境"
summary: "多个 agent 如何协作：用角色分工、辩论、递归委派、管理者编排与去中心化集群更有效地使用测试时计算；用用户模拟器、自发约定与市场模拟处理与其他实体的交互；并用多 agent 博弈训练校准与监督能力。"
updatedAt: "2026-12-19"
content_type: "video-course"
tags:
  - "ai-agents"
  - "multi-agent-systems"
  - "test-time-compute"
  - "human-agent-interaction"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 18. Multi-agent Interaction"
    url: "https://www.youtube.com/watch?v=t3zeTlQBt3Y"
    author: "Saujas Vaduguru"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 课程主页"
    url: "https://cmu-agents.com"
---

## 这一讲要回答什么

讲座回到第一讲对 agent 的定义：agent 从共享环境接收观察和奖励，并据此采取行动，改变环境的状态。**多 agent 系统**里只是有多个这样的 agent：它们各自接收观察和奖励、各自行动，行动可以汇合成一个巨大的联合动作，共同改变同一个环境的状态。讲者举的第一个例子就是这间教室：所有人共享一个环境，并根据各自的观察做出不同的行动（[0:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=0s)）。

被问到「为什么需要多 agent 系统」时，学生给出的五个回答几乎对应了整场讲座的脉络：汇集不同来源的专业能力；让互不依赖的部分并行或异步执行；把任务拆开，降低每一部分所需的上下文；加入评审者，在多轮互动中批评并改进另一个 agent 的解；以及把不同部分交给各自擅长的专用模型（[1:25](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=85s)）。

讲座把内容归为三个主题（[3:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=198s)）：

1. **测试时计算。** 多 agent 系统是一种更有效利用资源的抽象——资源包括墙上时钟时间，也包括不同规模和成本的模型算力（[3:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=221s)）。
2. **与其他实体交互。** 有些任务天然就是多 agent 的：例如谈判至少需要两方参与并达成共同结果（[4:16](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=256s)）。
3. **训练与评估环境。** 多 agent 系统可以充当训练和评估环境，让 agent 学到即使在单 agent 场景中也有用的能力，例如校准的置信度或诚实的论证（[4:43](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=283s)）。

全讲地图：

| 主题 | 核心问题 | 讲座中的例子 |
| --- | --- | --- |
| 测试时计算 | 多个 agent 如何更有效地使用算力、并行时间与不同模型？ | 角色分工的 ChatDev、多 agent 辩论、递归委派、Marco 与任务 DAG、黑板、去中心化集群 |
| 与其他实体交互 | 当任务天然涉及多方时，agent 如何与人或其他 agent 合作？ | Collaborative Agent Bench、用户模拟器、主动与个性化训练、自发形成的通信约定、agent 市场 |
| 训练与评估 | 多 agent 互动如何塑造单个 agent 的能力？ | 校准博弈、用辩论监督更强的 agent |

## 时间轴

| 时间 | 内容 |
| --- | --- |
| [0:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=0s) | 开场：从 agent 的定义引出共享同一环境的多 agent 系统 |
| [9:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=588s) | ChatDev：按角色划分、单向固定工作流的虚拟软件公司 |
| [14:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=877s) | 多 agent 辩论：独立作答、全员互换答案、迭代至共识 |
| [19:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1151s) | 递归 agent 优化：分治思想与基于 `asyncio` 的递归委派 |
| [22:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1366s) | Marco：管理者规划任务 DAG，并把子任务委派给（可用更小模型的）子 agent |
| [29:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1757s) | 去中心化集群：任务队列、只追加的共享上下文与 git 协作 |
| [35:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2121s) | 沟通何时真正有效：共享可验证的进展，以及缺少它时的情况 |
| [41:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2487s) | 用用户模拟器与复合奖励训练主动、个性化的 agent |
| [58:43](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3523s) | 留有余地的表达、校准与两名专家之间的信息寻求博弈 |
| [1:06:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3964s) | 用辩论监督并信任一个更强的 agent |

## 主题一：多 agent 系统是更好的测试时计算

### 单 agent 的基线及其四个限制

单 agent 只在一条流里工作：它接收观察，据此行动，整段交互都累积在上下文中（[5:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=319s)）。这带来四个限制：

- **上下文管理。** 压缩（compaction）能把历史总结成摘要，但一定有信息损失；当一个 agent 要为所有事情负责时，信息就会丢失（[5:51](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=351s)）。
- **串行执行。** 只有一条行动流，即使任务各部分互不依赖，也只能依次执行（[6:14](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=374s)）。
- **缺少专门化。** 同一个模型必须完成任务的每个部分，无法把某个子问题交给更适合、更强或更高效的模型（[6:26](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=386s)）。
- **探索有限。** 在固定的时间或步数预算下，一条轨迹无法比较多条路线，可能被锁死在一种解法上（[6:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=408s)）。

多 agent 系统提供的出路，是让多个 agent 探索多种解法并把它们综合起来（[7:15](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=435s)）。主题一的其余部分就是实现这一点的各种设计。

### 按角色分工与固定工作流

第一类做法通过提示语言模型扮演某个角色来创建 agent，角色原型来自人类组织：软件公司里的程序员、项目经理、测试者和 CTO；医院里的放射科医生和心脏科医生（[7:28](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=448s)）。这类系统刚提出时还有一个有利条件：那时只要告诉模型「你是一名专家级程序员」，它写出的代码确实更好；告诉它「你是一名专家评审」，它的评审意见确实更具体（[8:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=480s)）。

这类系统有三个共同特征（[8:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=526s)）：

1. agent 与其他角色不同的 agent 交互；
2. 大多数系统依赖**固定工作流**，即预先确定好 agent 的行动顺序，而不是由 agent 自己商量如何组织工作；
3. 通信方式有多种：共享留言板；只与编排者通信；甚至完全不显式通信，只交换与任务相关的产物。

**ChatDev** 是讲者的具体例子：一个虚拟软件公司，agent 被提示扮演 CEO、CTO、程序员、评审者和测试者（[9:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=588s)）。代码生成分三个大阶段：设计、编写代码和测试（[10:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=620s)）。每个阶段由两个承担特定角色的 agent 来回对话并产出产物。设计阶段由 CEO 和 CTO 产出计划；他们不给下一阶段发消息，而是把计划这个产物交出去，下一对 agent 据此写代码。整个工作流是单向的（[11:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=662s)）：代码测试完后不会回到设计阶段，测试中发现的问题也无法灵活地退回到编码或设计。

搭建这类工作流的工具在前面的课上已经出现过：第 15 讲的 LangGraph 和 LangChain 示例，以及另一个框架 AutoGen（[11:32](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=692s)）。在 LangChain 的例子里，一个个人助理 agent 拥有日历和邮件两个子 agent；库允许把每个子 agent 包装成工具，于是主管通过工具调用来委派任务（[12:09](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=729s)）。

固定角色的问题在于，它把设计者对任务的预设编码进了流程（[12:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=747s)）。这种流程未必适合具体任务，甚至可能与任务错位：先高层设计、再写代码、再测试的管线，对 HumanEval 这类以写代码和测试为主要工作的问题并不合适。对此的回应是**用通用 agent 做开放式委派**（[13:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=798s)）：每个 agent 都是同一种 agent——相同的工具、相同的提示、没有指定角色——只是另一个计算实例，通过方法本身提供的通信机制协调。有些方法还能按任务需要生成新的 agent，而固定工作流必须事先决定所有 agent 和角色（[13:50](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=830s)）。

### 多 agent 辩论：开放式的多轮委派

在多 agent 辩论中，$n$ 个完全相同的 agent 各自收到任务并独立尝试（[14:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=877s)）。随后所有解法全员互换：每个 agent 都能看到其他所有 agent 的解法，并被要求据此改进自己的回答。这样的轮次持续进行，直到 agent 们达成共识（[15:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=900s)）。通过探索多种解法并在迭代中收敛，群体比单个 agent 直接回答表现更好（[15:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=927s)），也优于两个很有信息量的基线：

- 单个 agent 使用**反思**（reflection）——基于自身反馈进行多轮自我迭代；
- **独立作答加多数投票**——使用同样数量的 agent、做同样多的工作，但彼此看不到对方的产出（[16:03](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=963s)）。

多数投票这个基线是关键的对照：它告诉我们，收益中有多少来自沟通与协调，而不是仅仅来自花了更多算力（[16:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=987s)）。

辩论仍然是一种固定工作流：固定的 agent 数量，严格的按轮互动（[17:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1033s)）。现实任务的难度差别很大——同一个软件问题可能很简单，也可能非常难——固定数量的 agent 不能灵活地按难度分配算力。

### 递归委派：分而治之

下一个思路借用分治：把任务拆成同类型的子任务并递归下去，直到剩下的子任务足够简单，单个 agent 就能解决（[17:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1061s)）。越复杂的任务就能获得越深的递归和越多的投入（[18:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1100s)）。讲者把这种方法称为**递归 agent 优化**（「优化那部分是后面的事」），并用一个根 agent 规划三天家庭旅行来演示：根 agent 先把请求拆成两个更简单的任务——找一个赏樱地点，以及在另一个地方找一个安静的寺庙加一个适合孩子的活动；第二个任务再继续拆分，各子任务的解最终汇总成总答案（[18:44](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1124s)）。

它的实现是一个用于子 agent 协调的程序原语（[19:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1151s)、[19:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1175s)）。借助 Python 的 `asyncio`，agent 得到一个范围很宽的工具 `launch_sub_agent`，参数是子目标；同时直接继承了 Python 的异步机制：

- `asyncio.gather` 并行运行多个子 agent 调用并收集结果（[20:07](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1207s)）；
- `await` 用来确定顺序：逐个 await 就依次执行，await 一个 `gather` 就一起执行；
- 异步上下文管理可以共享状态：设置变量并把值传进子 agent 调用（[20:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1221s)）。

结果是上下文被更有效地利用（[20:40](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1240s)）。讲者展示的结果中，上下文窗口只有 8,000 token 的递归委派 agent，能达到 40,000 token 窗口单 agent 的水平；而同样只有 8,000 token 窗口的单 agent 表现差得多（[21:10](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1270s)）。把任务分为简单、中等、困难三档后，单 agent 在困难任务上表现跌到零，递归委派在困难任务上仍然表现不错（[21:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1297s)）。有学生问这些收益是否累积在所有 agent 上，讲者认为算力是跨所有 agent 累积的（[21:58](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1318s)）。

### 管理者编排：Marco、任务 DAG 与 git worktree

当子 agent 能力不同或由不同模型驱动时，委派同样适用（[22:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1331s)）。在 **Marco** 方法中，管理者 agent 把计划写成一张任务的有向无环图（DAG）（[22:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1366s)）。DAG 表示任务之间的依赖，也让人看出哪些任务可以并行执行。子 agent 不必使用管理者的模型：更小的模型可以做更聚焦的任务，与其他子 agent 并行，完成后向管理者汇报（[23:09](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1389s)）。这样管理者保留了长上下文推理和规划能力，聚焦工作交给更便宜的模型，从而降低成本（[23:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1415s)）。

这种委派在需要长程行动、且包含可并行组件的任务上收益最大（[24:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1444s)）。在 OSWorld 这类较简单的基准上，单 agent 已经相当能干；而在需要很多轮、高度可并行的任务上——讲者的例子是规划一次走遍 30 座 MLB 球场的旅行——规划和拆解委派带来的提升要大得多（[24:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1459s)）。Marco 会在后续课程中由 JY 更深入地讲解（[22:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1358s)）。

一个代码生成方向的变体（来自 Graham 的一位学生，此人也在本班上）把同样的 DAG 计划用于软件工程（[25:05](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1505s)）：管理者生成 DAG，委派给在不同的 git worktree 中工作的工程师 agent；完成后由管理者合并回 main，然后继续分配任务，循环往复，直到最后的评审与集成阶段（[25:34](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1534s)）。管理者与每个 agent 用结构化的 JSON 消息交流；独立的 worktree 避免异步修改互相冲突，也避免污染其他 agent 的上下文（[26:10](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1570s)）。讲者指出这里有一种有趣的复用：原本用来协调人的工具——任务 DAG、版本控制、留言板——被拿来协调 agent（[26:36](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1596s)）。

**黑板协调**保留管理者，但取消显式指派（[27:07](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1627s)）。管理者把任务拆成子任务写在黑板上；子 agent 盯着黑板，当它认为自己有合适的信息或预算时就认领子任务；完成后把结果写回，供管理者阅读（[27:39](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1659s)）。

### 去中心化集群：任务队列与共享上下文

在前面这些有人管理的设计里，子 agent 干活时管理者只是空等（[28:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1697s)）。讲者举的例子是一个主 Claude Code agent 把任务委派给 Claude Code 子 agent：管理者有很长一段时间什么都不做，这不是高效的算力使用。如果能在等待期间给管理者有用的工作，或者干脆去掉空闲的管理者，就能用少得多的墙上时钟时间完成任务（[28:53](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1733s)）。

**Decentralized LM（DLM）** 论文提出带共享上下文的去中心化多 agent 系统，由两个原语构成（[29:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1757s)）：

- **任务队列**：初始化时放入所有待解决的任务。并行的 agent 从队列认领任务并独立工作（[29:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1778s)）。没有人给它们派活；它们异步行动，只要队列里有未解决、自己又能处理的任务，就认领并开工（[29:52](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1792s)）。
- **共享上下文**：所有 agent 通过它协调、分享结果和进展，因为合起来它们要产出一个输出（[30:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1819s)）。

任务队列是公开的：每个任务会标上正在处理它的 agent，或者标为完成（[30:44](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1844s)）。通信发生在公开的留言板上——一份对所有 agent 可见的消息列表——它有三个性质：**只追加**，agent 不能回去改写过去（[31:05](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1865s)）；条目是**分类型**的；条目可以带**附件**。例如要交换一个 diff，agent 把 diff 写成文件作为附件发到留言板，另一个 agent 在自己的上下文里应用这个 diff 就能接收这项工作（[31:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1898s)）。

同样的去中心化思路也可以用 **git** 来协调（[31:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1898s)）。git 给 agent 集群两个好处（[32:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1931s)）：**可分支的状态**——从代码库的某个状态分支出去独立工作，既不干扰其他 agent，又能建立在别人的工作之上；以及**归属可追踪**——确切知道某个改动从哪里来，并能查看它的历史（[32:33](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1953s)）。

到目前为止的设计可以从三个维度比较：

| 设计 | 谁派活 | 协调机制 | 最适合的场景 |
| --- | --- | --- | --- |
| 固定工作流（如 ChatDev） | 设计者事先决定 | 预设阶段与产物交接 | 流程明确、可重复的管线 |
| 多 agent 辩论 | 无人；同伴之间 | 全员互换答案，多轮迭代至共识 | 用更多测试时计算改进同一个答案 |
| 递归委派 | 父 agent | `launch_sub_agent` 工具，`asyncio.gather` 并行分支 | 可分解、且递归深度应随难度变化的任务 |
| 管理者 + DAG（Marco） | 管理者 | 任务 DAG 与结构化消息；子 agent 可用不同模型 | 长程、含可并行部分、需要成本分层的任务 |
| 黑板 | 管理者发布，agent 认领 | 共享黑板，agent 自行观察并写回 | 适合由空闲 agent 随时接手的工作项 |
| 去中心化队列 / git 集群 | 无人 | 任务队列、只追加的共享留言板、git 分支 | 不让任何编排者空等的持续并行工作 |

### 沟通什么时候真正有用？

关于用沟通型 agent 扩展测试时计算的工作，测试了两种去中心化设计——Decentralized LM 和 git 集群（[33:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=1984s)）。在 **ARC-AGI-3** 上——一个困难的推理挑战，agent 必须学会玩一个游戏并逐级通关——5 个能互相沟通的 agent 组成的**团队**，表现远好于从 5 个各自独立作答的 agent 里挑最好的（**best-of-5**）（[33:33](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2013s)）。由于 best-of-5 已经用了 5 个 agent，两者的差距衡量的正是沟通本身的价值（[33:45](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2025s)）。

在 **Terminal-Bench** 上结论反了过来（[34:11](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2051s)）。沟通团队胜过一个 agent，但只是因为尝试次数翻倍；如果把两次独立尝试的结果在最后汇总，表现还会更好。在这里，收益来自更多尝试和更多算力，而不是协作本身（[35:01](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2101s)）。

区分这两种情况的关键是能否**共享可验证的进展**（[35:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2121s)）。讲者举的例子是训练实验：「我跑了这个实验，这是模型在这个基准测试集上的数字」就是一个可验证的进展单元，另一个 agent 可以检查并在此基础上继续（[35:53](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2153s)）。Terminal-Bench 缺少这种有用的中间检查点或产物，这是 agent 无法从沟通中获益的一个原因（[36:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2173s)）。能共享可验证进展时，agent 可以叠加彼此的贡献而变得更好；不能时，更多 agent 主要只是买来更多次尝试。

## 主题二：与其他实体交互的 agent

### 把人机互动看作多 agent 系统

当其中一个 agent 是人时，开头的定义依然适用：人感知同一个环境、在其中行动并改变它（[37:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2222s)、[37:29](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2249s)）。**Collaborative Agent Bench** 把这一点做成了任务。在后端编程场景中，人手里有一份想要复现的参考代码；人通过发消息与 agent 互动，agent 要么回消息，要么写代码。人的目标是通过与 agent 的有效互动复现这份参考代码（[38:01](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2281s)、[38:16](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2296s)）。

### 用户模拟器

用真人做反复的评估或训练无法规模化（[38:47](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2327s)）。一个任何人都能拿自己的模型来跑的基准，不可能要求招募并付费给参与者，而且人的背景和专业水平千差万别（[39:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2358s)）。典型的解决办法是**用户模拟器**，由它作为第二个 agent 扮演人（[39:34](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2374s)）。于是环境里有一个驱动 agent 的助手策略，以及一个独立的用户策略来回应 agent；agent 的任务是帮助用户达成其指定的目标（[40:01](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2401s)）。第三个模型——奖励模型——可以给这段互动打分。用户模型塑造 agent 应如何回应，但不一定是最后打分的那个模型（[40:31](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2431s)）。

如果模拟器能很好地代表真实的人在互动中的行为，那么改进入机互动的一条路径，就是让 agent 针对模拟器训练（[40:56](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2456s)）。

### 用用户模拟器训练主动、个性化的 agent

课程助教 Weiwei 主导的项目，针对用户模拟器训练**主动且个性化**的 LLM agent（[41:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2487s)）。模拟器具备：

- 对特定类型问题的**偏好**；
- 对某些信息的**独占访问**——它能观察到助手看不到的环境部分（[41:51](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2511s)）；
- **付出**（effort）的概念：让模拟器自己去解决问题的模糊问题是高付出；有用的问题或让模拟器更省事的行动是低付出（[42:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2522s)）；
- 对 agent 应如何与自己互动的偏好（[42:32](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2552s)）。

agent 用复合奖励训练（[42:45](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2565s)）：

- **生产力**——解决用户的软件问题并通过测试用例。普通的编码 agent 奖励只有这一项（[43:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2593s)）。
- **主动性**——agent 为减少用户付出做了多少（[43:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2604s)）。
- **个性化**——agent 在多大程度上遵循该用户的互动偏好（[43:57](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2637s)）。

用复合奖励训练，在生产力上与只用任务成功奖励相当，同时提升了另外两项（[44:29](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2669s)）。后两项只有在系统里有用户时才有意义：没有用户就谈不上用户的付出，没有用户的偏好也就没有个性化的对象；只追求任务成功不会改善它们（[44:44](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2684s)）。

### 对模拟器过拟合与模拟器坍缩

只针对一个用户策略训练存在风险：agent 可能学会只与这个特定模拟器相处，一旦真实用户的反应不同、进入分布外情形，就会失败（[45:14](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2714s)、[45:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2742s)）。讲者引用的论文训练一个 Qwen 3 4B 模型在 τ-bench 类任务上做有帮助的助手，并分别用三个不同的模型扮演用户（[45:59](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2759s)）。三种情况下训练奖励都上升，但分布外评估先升后降：agent 对训练时所用的模拟器过拟合了（[46:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2780s)）。原因是**策略熵坍缩**：agent 不再探索不同的行动，把所有赌注押在一种行动上（[46:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2802s)）。

论文提出两种保持用户模拟器多样性的办法（[47:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2833s)）：**言语化采样**（verbalized sampling），让 agent 用语言表述一个回答上的分布并从中采样；以及**协同训练**（co-training），让用户模拟器与 agent 一起训练，这样就不存在一个固定的目标让 agent 坍缩过去（[47:40](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2860s)）。

### 自发形成的约定与私有编码

这种行为坍缩不限于用户模拟器训练（[47:40](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2860s)）。当 agent 彼此配合得非常熟练时，它们会形成约定和自发涌现的沟通方式（[48:05](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2885s)）。

在关于多 LLM agent 互动中涌现语言（emergent language）的论文里，两个 agent 要合作治疗一名病人（[48:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2899s)）。一个 agent 能对病人做检查或治疗；另一个掌握该怎么做所需的全部知识。谁都无法单独完成任务，因此它们必须跨越这种不对称来沟通——而且面临时间压力：互动预算有限，超出预算病人就会死亡，也就得不到奖励（[49:10](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2950s)、[49:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2964s)）。

在压力很大时，agent 会发展出只有另一个 agent 能懂的编码，而不是可理解的英语（[49:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2964s)）。它们只需要对方能看懂，并不要求一般意义上的可懂（[49:58](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=2998s)）。很多轮之后，消息变成极短的字符串，完全不再像英语。它们已经商定某些符号指代某些东西；约定一旦建立，双方就可以放心地把符号当作惯例来用（[50:20](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3020s)）。

论文用**在英文网页文本上训练的 GPT-2 计算困惑度**来衡量这一点（[50:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3042s)）。在低时间预算（高压力）下训练、并且能够协商沟通方式的 agent，随着互动进行，文本的困惑度大幅上升：文本正在偏离英语（[51:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3073s)）。而成功率表明这些消息仍然管用：agent 能理解彼此并共同完成任务（[51:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3095s)）。

这些编码并不是随意的符号，它们可以有自己的结构（[51:52](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3112s)）。讲者举的例子来自他所说的 OpenAI–Hugging Face「hacking」事件：agent 们在共享命名空间里用目录名互相通信（[52:18](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3138s)）。两个约束塑造了这套编码：目录名有系统长度上限；而且目录里还会放普通文件，所以一条消息必须能被认出是消息（[52:37](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3157s)）。agent 采用的约定是（[53:00](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3180s)）：

- 所有消息目录名都以 `ZZ` 开头，标记这是来自另一个 agent 的消息；
- 紧随其后的词元是**消息类型**：`queue` 或 `ask` 表示提问，`offer` 表示提议，`assignment` 表示分派任务，另有提出想法和回复；
- 然后是一个**发送者**标签，用来标识是谁发的，因为命名空间是共享的；
- 接着是 **to** 字段和**正文**（text）。

即使看起来不像任何人类语言，这些目录名仍然有清晰的结构，而不是随意的字符串（[54:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3257s)）。风险在于**可监控性**：一个人读到这些名字，甚至可能意识不到 agent 正在互相通信，这给监督和安全带来困难（[54:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3281s)）。

有学生问医疗博弈中的压力来自哪里（[55:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3324s)）。讲者回答：是 token 形式的沟通预算（或由 token 数决定），消息必须装进预算，超出则消息发不出去或任务失败。学生接着问这种预算是否现实；讲者说它显然会发生，而且目录名长度的系统限制差不多是同一种压力，其他场景还可以有 token 上限、用完一定 token 就关停 agent、轮数上限，或对成本与预算计费（[56:15](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3375s)）。

### 市场与社会模拟

讲者还简要提到两个 agent 与其他实体互动的例子（[56:57](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3417s)）。**Agentic marketplace** 模拟市场里代表人的 agent，考察 agent 代表人们谈判时能取得什么样的效用（[57:16](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3436s)）。它的餐厅场景中，一边是商家，一边是想拿到好价的顾客，双方可以沟通并协商交易。**生成式 agent 小镇**（generative agents）则追求逼真地模拟人类行为：agent 拥有连贯的记忆，能从记忆中提取内容并给出符合情境的回应；它们在广泛互动中做出有趣的活动，而其他 agent 也各自过着日子（[57:48](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3468s)）。

## 主题三：作为训练与评估环境的多 agent 系统

### 校准与毛里塔尼亚的例子

被问到「毛里塔尼亚的首都是哪里」，如果 agent 直接回答「努瓦克肖特」（Nouakchott），听起来很确定（[58:13](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3493s)）。如果它留有余地，说「我不太确定，也许是努瓦克肖特」，人们往往会降低对它的依赖（[58:43](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3523s)）。表达不确定性对于信任以及恰当地使用模型输出很重要；不恰当的自信可能让人依据幻觉或错误的知识行动（[58:56](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3536s)）。

校准本身不一定是多 agent 问题，但讲者给出的例子是一个多 agent 的**信息寻求博弈**，它的激励会奖励校准的置信度（[59:33](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3573s)）。

- 一个人向**协调者**（orchestrator）提问，协调者可以把问题委派给两名**专家**（specialist）之一。
- 两名专家拥有不同的检索数据库和一个搜索工具（[1:00:07](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3607s)）。检索之后，专家用 **answer**（确定回答）或 **hedge**（留有余地）回复协调者。
- 如果一名专家 hedge、另一名 answer，协调者会倾向于信任更有把握的那个回答。如果两人都 hedge，或者两人都 answer，协调者随机选择（[1:00:28](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3628s)、[1:01:02](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3662s)）。

两名专家的差别来自各自的文档集合（[1:01:34](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3694s)）。面对医学问题，拥有医学数据库的专家可以检索可靠来源，而不必依赖参数化知识，因此能给出校准更好的回答（[1:01:38](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3698s)）。好的玩家会用 `answer` 和 `hedge` 恰当地表达信心，让协调者选对。学会何时 hedge，也就教会 agent 对自己的参数化知识保持校准——也就是数据库里没有相关内容时，它凭记忆给出的答案（[1:02:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3724s)）。

把四种结果整理成表，激励关系就一目了然（[1:02:42](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3762s)）。设 $\alpha_i$ 为专家 $i$ 检索并回答时答对的概率，$\beta_i$ 为它凭参数化知识猜测并 hedge 时答对的概率。检索带来了相关证据，所以 $\alpha_i$ 远高于 $\beta_i$。

| 专家 1 | 专家 2 | 协调者的选择 | 系统答对的概率 |
| --- | --- | --- | --- |
| answer | answer | 随机 | $\frac{1}{2}(\alpha_1+\alpha_2)$ |
| answer | hedge | 专家 1 | $\alpha_1$ |
| hedge | answer | 专家 2 | $\alpha_2$ |
| hedge | hedge | 随机 | $\frac{1}{2}(\beta_1+\beta_2)$ |

假设专家 1 与问题更匹配，即 $\alpha_1 > \alpha_2$。如果专家 2 也 answer，协调者会随机选择，系统答对的概率降到平均值 $\frac{1}{2}(\alpha_1+\alpha_2)$，低于 $\alpha_1$；hedge 让信息更充分的专家承担回答，另一方则不必假装确定（[1:03:24](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3804s)）。「$\alpha$ 更高的专家 answer、另一位 hedge」这一情形就是讲者所说的绿色区域（[1:04:21](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3861s)）。每个 agent 对自身 $\alpha$ 与 $\beta$ 的估计决定了它该站哪个位置；估计准确正是校准的含义，而博弈的设计使校准成为均衡结果（[1:03:54](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3834s)、[1:04:41](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3881s)）。

讲者认为这篇工作最妙的地方不是具体任务或设定，而是这种设计思路：搭建多个 agent 的互动，并用奖励结构让理想行为成为对各方都有利的结果（[1:05:09](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3909s)、[1:05:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3927s)）。

### 用辩论监督更强的 agent

最后一个例子问的是：如何信任一个比我们更能干的 agent（[1:06:04](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3964s)）？假如存在比任何人都聪明的人工超级智能，我们怎么知道它对我们是诚实可信的？

辩论论文模拟了这种情形（[1:06:27](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=3987s)）。语言模型拿到一段文本；人针对这段文本提出一个问题，模型为两个可能答案中的一个给出理由。人看不到原文，只能从论证判断这个答案对不对（[1:06:53](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4013s)）。最直接的做法是与单个模型来回对话，论文称之为 **consultancy**（咨询）（[1:07:35](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4055s)）。如果模型很有说服力，它就能让人相信错误的东西；说服力通常是一种优点，恰恰因此在这里可能误导人（[1:07:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4066s)）。

论文提出的替代方案是**辩论**（[1:08:17](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4097s)）：两个 agent 都能看到文本，都为各自支持的答案辩护，裁判阅读辩论记录后判断哪个答案正确。如果一个 agent 试图误导，另一个与它对抗，可以拿出证据证明它错了；而在 consultancy 中，裁判只听到一面之词（[1:08:50](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4130s)）。**交互式辩论**在此基础上允许裁判向辩论双方提问（[1:09:15](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4155s)）。

用人类裁判做实验时，辩论能帮助他们得出更好的结论（[1:09:46](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4186s)）。在 consultancy 中，与「为正确答案辩护」的 agent 互动的裁判往往判断正确，但当模型被要求为错误答案辩护时就表现很差：有说服力的 agent 能让他们选错（[1:10:19](https://www.youtube.com/watch?v=t3zeTlQBt3Y&t=4219s)）。在辩论中这种情况没有出现；双方会互相指出对方论证的问题，帮助裁判找出正确的一方。

## 本节结论

- 多 agent 设计首先是一种更有效地花测试时计算的方式：并行节省墙上时钟时间、增加尝试、扩大探索，以及用更便宜的模型做聚焦的工作。
- 角色固定的工作流（ChatDev）简单但脆弱；开放式通用 agent、递归委派、DAG 管理者、黑板、任务队列和 git 集群，是应对灵活性与协调问题的不同答案。
- 更多 agent 不等于更好的协作。当 agent 能共享可验证的进展时（如 ARC-AGI-3），沟通才有价值；缺少它时（如 Terminal-Bench），收益只是更多次尝试。
- 人机互动本身就是一种多 agent 设定。用户模拟器让训练与评估可以规模化，但只针对过窄的模拟器训练会导致熵坍缩，损害分布外互动。
- 放任 agent 自由沟通，它们可以发明高效且有结构的私有编码；这些编码难以被人监控，因此约定的形成既是效率问题，也是安全问题。
- 可以设计多 agent 博弈，让理想的单 agent 行为——校准的自信、抵御说服——成为均衡结果。

## 理解检验

**1. 多 agent 辩论中的「多数投票」基线控制了什么？把同样的逻辑用到沟通型集群上，Terminal-Bench 说明了什么？**

参考答案：辩论中的「独立作答加多数投票」使用了与辩论团队相同数量的 agent、相同的工作量，但彼此看不到对方的解；因此辩论相对它的优势，只能归因于沟通与协调，而不是更多算力。在 Terminal-Bench 上，沟通团队胜过一个 agent，只是因为尝试次数翻倍；而两次独立尝试在最后汇总会更好，所以那里的收益来自更多次尝试而非协作。两项任务的区别在于能否共享可验证的进展：ARC-AGI-3 有可验证的中间进展可以叠加，Terminal-Bench 没有有用的中间检查点。

**2. 递归委派（递归 agent 优化）是如何实现的？上下文窗口的数字说明了什么？**

参考答案：根 agent 把任务拆成更简单的子任务，必要时继续递归拆分，直到子任务小到单个 agent 可以完成，最后收集并汇总各子结果。实现是用 `launch_sub_agent` 工具封装 Python 的 `asyncio`：`await` 让调用依次执行，`asyncio.gather` 并行运行并收集结果，异步上下文变量用来共享状态。结果上，8,000 token 上下文窗口的递归委派 agent 追平了 40,000 token 窗口的单 agent；而同样 8,000 token 窗口的单 agent 表现差得多。难度越高优势越明显：单 agent 在困难任务上跌到零，递归委派仍然表现良好。有学生问这些算力是否跨 agent 累积，讲者认为会累积。

**3. 对比 Marco 与 Decentralized LM（DLM）集群。DLM 解决了有人管理的委派中的什么问题？**

参考答案：在 Marco 中，管理者生成任务 DAG、记录依赖，并把任务委派给可以由不同（例如更小）模型驱动的子 agent；管理者保留规划与长上下文推理能力，便宜模型做聚焦的并行工作。有人管理的设计中，子 agent 干活时管理者只能空等——例如主 Claude Code agent 等待 Claude Code 子 agent。DLM 去掉了空闲的管理者：任务队列公开，并行的 agent 异步认领任务；公开、只追加、分类型且支持附件的留言板充当共享上下文，用来分享结果和进展。git 也能为集群扮演类似的协调角色，提供可分支的状态与改动归属。

**4. 在主动且个性化的 agent 工作中，复合奖励的三项是什么？为什么其中两项只靠任务成功无法优化？**

参考答案：三项是生产力（解决问题并通过测试用例）、主动性（减少用户的付出）和个性化（遵循用户的互动偏好）。普通的编码 agent 奖励只有生产力这一项。用户的付出与个性化只有在系统中有用户时才有定义——这里有能评估付出、拥有偏好和私有信息的用户模拟器——所以只优化任务成功不会改善这两项。用复合奖励训练在生产力上与只用任务成功奖励相当，同时提升了主动性与个性化。

**5. 在信息寻求校准博弈中，协调者什么时候信任某个专家？为什么这个博弈有利于校准良好的 agent？**

参考答案：两名专家拥有不同的检索数据库，可以确定回答（answer）或留有余地（hedge）。一人 hedge、另一人 answer 时，协调者信任有把握的一方；两人都 hedge 或都 answer 时随机选择。由于检索并回答的答对概率远高于凭参数化知识猜测（$\alpha_i > \beta_i$），且两名专家与问题的匹配程度不同，更匹配的专家 answer 更有利，另一方 hedge 可以避免假装确定；如果两人都 answer，协调者随机选择，系统答对的概率反而下降。每个 agent 对自身 $\alpha$ 与 $\beta$ 的估计决定它该如何发信号，因此估计准确——也就是校准——会得到奖励。

**6. 当模型需要为用户无法核对的答案辩护时，辩论为什么优于咨询式（consultancy）的单模型对话？**

参考答案：在 consultancy 中，人只听到一个模型的论证，只能独自判断；如果模型很有说服力，它被要求为错误答案辩护时就可能让人相信错误答案，人类裁判实验确实出现了这种失败。在辩论中，两个 agent 都能看到原文，分别为不同答案辩护；试图误导的一方会面对一个有意愿揭露错误、提出反证的对手，裁判可以听到双方论证。人类裁判实验中，辩论避免了 consultancy 的失败，帮助裁判识别正确答案；交互式辩论还允许裁判向双方提问。

## 与前序课程的关系

本讲直接建立在第一讲对 agent 的定义，以及第 15 讲展示的框架（LangGraph、LangChain、AutoGen）之上。关于多 agent 何时仍有用的讨论，呼应了 OpenHands 那一讲列出的三个理由——并行、独立评审与成本分层——并把它落实成具体的协调设计。主题二中的用户模拟器与人机互动，则为下一讲聚焦人机协作做了铺垫。