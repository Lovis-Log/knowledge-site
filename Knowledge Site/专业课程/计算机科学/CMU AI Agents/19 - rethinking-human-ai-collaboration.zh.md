---
slug: "19-rethinking-human-ai-collaboration"
title: "重新思考 agent 时代的人机协作"
summary: "Valerie Chen 的客座讲座：人机协作的三个层面——设计澄清目标、把握时机的交互；从真实交互轨迹中学习以比较和改进 agent 设计；以及衡量委派工作对人的理解与技能的下游影响。"
updatedAt: "2026-12-19"
content_type: "video-course"
tags:
  - "ai-agents"
  - "human-ai-collaboration"
  - "human-agent-interaction"
  - "evaluation"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 19. Rethinking Human-AI Collaboration in the Agentic Era"
    url: "https://www.youtube.com/watch?v=BpIVqnbSwuM"
    author: "Valerie Chen"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 课程主页"
    url: "https://cmu-agents.com"
---

## 这一讲要回答什么

这一讲是客座讲座，讲者是 **Valerie Chen**：当时在斯坦福做博士后，此前在 CMU 机器学习系读博士，研究从代码辅助到 agent 的人机互动，次年将赴 UIUC 任助理教授（[0:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=0s)）。她的目标是把前 agent 时代关于人机互动与协作的文献重新带回讨论：其中哪些仍然适用，哪些可能不再适用，以及 agent 带来了哪些新挑战（[1:21](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=81s)）。编程 agent 是贯穿全讲的例子，讲者也指出这些经验可以迁移到其他 agent 工作流（[1:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=107s)）。

讲座从一个场景开始（[2:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=132s)）：一位用户想开咖啡店，手里有些数据，需要据此决定如何投资，于是请一个数据科学 agent 帮忙。Agent 提出了合理的高层计划——读取数据、清洗数据、做探索性数据分析——用户说「听起来不错，开始吧」（[2:36](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=156s)）。很久之后，agent 倒出一大段工作日志和一大堆代码。用户一看才发现，里面有些假设本该先问清楚，大量工作白做了（[3:04](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=184s)、[3:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=195s)）。

一个真正有帮助的协作 agent，不应该只是端到端跑完分析，把一堆东西丢给数据科学家去审，结果对方发现根本没用（[3:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=208s)）。更好的做法是：agent 只生成流程的一部分，先做初步分析，从用户那里获得反馈，核实一些假设以及数据是如何收集的——这些只需要用户检查几个数据点就能完成——然后再继续（[3:53](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=233s)）。目标是让 agent 支持用户自己的分析过程：完整完成子任务，同时搭好让用户参与进来的脚手架，把用户的领域知识和反馈纳入循环（[4:02](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=242s)、[4:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=263s)）。同样的模式适用于数学、科学、教育和金融（[4:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=275s)）。

为什么前 agent 时代的做法不够用了（[4:51](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=291s)）：

| | 前 agent 时代 | agent 时代 |
| --- | --- | --- |
| 工作流 | 基本由人驱动，调用模型的时机有明确定义 | 行动与交接交错：用户行动、委派、给反馈或追加提示，agent 继续做更多工作 |
| 调用模型 | 用户确切知道何时调用，例如某个分类模型 | 交接点很多，每个交接点需要 agent 有不同的表现 |
| 验证 | 容易：检查某个具体案例的预测结果 | 要检查假设、中间进展和最终结果，并可能提出后续要求 |
| 新挑战 | — | 表达目标与约束；监控和中断正在运行的 agent；检查它做了什么 |

讲者还把问题放在更大的背景里：模型发布时总被宣传为可以独当一面，但实际使用中，人们把它们放在协作的、嵌入各种应用的情境里（[6:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=372s)）。现场举手调查 Codex、Cursor、Claude Code 和 ChatGPT 的使用情况，也说明了编程实践在一年里变化之快（[6:42](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=402s)）。

讲座分为三部分（[7:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=445s)）：

1. **设计交互**——如何为 agent 场景构建恰当的人机互动；
2. **从交互中学习**——如何从用户与 agent 的互动中学习；
3. **下游影响**——长期使用 agent 对使用它的人产生什么影响。

## 时间轴

| 时间 | 内容 |
| --- | --- |
| [0:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=0s) | Valerie Chen 客座讲座：重新思考 agent 时代的人机协作 |
| [2:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=132s) | 咖啡店数据分析场景：端到端交付，还是中途核对假设 |
| [8:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=510s) | 1999 年 HCI 的混合主动交互，以及 2019 年的人机交互指南 |
| [15:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=937s) | 指南对应三个交互阶段：交接前、agent 执行中、检查工作时 |
| [20:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1252s) | 心智理论 agent：借助用户记忆，在动手前澄清目标 |
| [24:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1480s) | JetBrains Fleet：编码中与代码评审时主动建议的五天纵向研究 |
| [31:55](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1915s) | 从真实交互轨迹比较 agent 设计，并部署到 OpenHands |
| [43:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2636s) | 理解力研究：用 agent 组与只用聊天机器人的对照组搭建网站 |
| [52:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3135s) | 复杂代码不只难住人，也难住要继续开发的 agent |
| [54:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3292s) | 前瞻部署工程师技能提升研究：用 Codex 或 Claude Code 学习一个月 |

## 第一部分：设计交互

### 混合主动交互：今天的设计指南背后的悠久历史

讲者把时间拉回 1999 年的 HCI 文献，回到**混合主动交互**（mixed-initiative interaction）：一种灵活的互动策略，每个 agent——人或计算机——都在最合适的时刻贡献它最擅长的部分（[8:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=510s)）。Eric Horvitz 1999 年的论文《Principles of Mixed-Initiative User Interfaces》是最著名的例子：它讨论了当年的 Microsoft Outlook，以及如何根据系统对用户的了解（例如他们如何安排约会）来选择与用户交互的时机（[9:18](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=558s)）。讲者指出，这算是前 LLM 时代个人助理的早期雏形，也正是今天很多人努力想做出的东西（[9:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=587s)）。Horvitz 的原则覆盖了从早期理解用户目标，到实际交互阶段的各个方面（[10:03](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=603s)）。

2019 年，Amershi 等人的后续工作把这些当时并未基于用户研究或产品实证的原则重新整理成几类：开始时该考虑什么、交互过程中该考虑什么、AI 出错时怎么办，以及随着时间推移该怎么办（[10:39](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=639s)）。研究团队让微软各部门的参与者结合自己所在的产品对指南打分并提反馈——哪些方面相关、每条表述是否清楚——据此打磨这份清单，供后来构建人机交互的人使用（[11:14](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=674s)、[11:31](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=691s)）。这项工作成为 HCI 研究者常引用的奠基性文献（[12:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=720s)），讲者稍后也会同时用 Horvitz 与 Amershi 的指南做映射（[16:10](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=970s)）。

接着她现场投票调查：当前的 agent 最需要改进什么？选项正是从 1999 和 2019 两套指南中提炼的（[12:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=744s)）。结果显示这些老问题今天依然存在（[14:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=874s)）：

- **76%** 的人选择「考虑用户目标中的不确定性」；
- **55%** 的人选择「更好地保留近期交互」；
- 其余人选择「降低错误猜测的代价」和「支持通过交互细化结果」。

这些指南对应交互的三个阶段（[15:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=937s)）：

| 阶段 | 用户需要什么 | agent 或界面应该做什么 |
| --- | --- | --- |
| 把任务交给 agent 之前 | 弄清用户目标的不确定性；理解任务范围；知道系统能做什么、做得怎么样 | 恰当地界定任务范围；把系统的能力和局限说清楚（[16:10](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=970s)） |
| agent 执行中 | 注意力与时机；能够介入并终止工作；看到与情境相关的信息；能高效地唤出或收起 agent | 让用户监控进展、打断工作、把任务接回手中，并在需要时再交回 agent（[16:29](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=989s)） |
| 检查工作成果时 | 错误猜测的代价；细化结果；从更多观察中持续学习；高效纠正 agent；理解系统为什么这样做 | 支持低成本的纠正、解释与后续跟进（[16:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1016s)、[17:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1040s)） |

到了 agent 时代，这些类别还在，但内容变了（[17:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1055s)）。以前系统是预先定义好的服务，现在用户要表达目标与约束；以前交互中用户只是等一个预测，现在要监控进展或打断工作；以前完成后接受或推翻一个预测，现在要检查结果，并可能提出后续工作。

讲者一直探索的方向，是让系统从**被动响应**走向**主动**（[18:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1114s)）：不再等用户给一个提示再回答，而是利用手头的上下文——用户的提示、先前的会话，以及在编程场景下的相关代码——决定什么时候该向用户展示什么（[19:05](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1145s)、[19:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1165s)）。

### 用心智理论 agent 主动澄清目标

第一项工作针对「交接之前」的阶段：更清楚地了解用户的目标与约束（[19:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1178s)）。设想用户只说了一句「做一个网站」。基线 agent 高高兴兴地建好，然后报告「我做好了一个购物指南网站」——用户根本不想要购物网站，时间全白花了（[20:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1200s)）。更好的交互是：agent 先查阅它已经知道的关于用户的信息，据此改写请求，并问一个相关的追问——「您是要我搭建您的学术主页吗？」——因为它知道用户即将成为教授。它在动手之前主动介入用户的提示，而不是等半小时后用户来纠正（[20:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1232s)）。

实现方式是一个**心智理论（theory of mind，ToM）agent**，用来增强任意软件工程 agent：当软件工程 agent 觉得用户指令不明确时，就去咨询这个 ToM agent（[20:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1252s)、[21:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1273s)）。拿到初始用户提示后，ToM agent 按层级记忆查看它知道的用户信息：整体用户模型、以往的各个会话，以及原始的历史会话。它从中提取相关信息（例如用户将成为教授），再为软件工程 agent 改写提示——任务是为个人网站做准备，并附上用户偏好的沟通方式（[21:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1273s)、[21:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1294s)）。

新的交互结束后，还要把新对话写回记忆，以记录新的偏好、目标或约束（[22:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1332s)）。讲者把这种能力称为 **sleep-time** 机制，灵感来自 sleep-time compute 方面的工作；她提到 Anthropic 近期的一篇博客也讨论了类似思路，即通过 agent 记忆预判如何更好地与用户互动（[22:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1355s)）。

这个系统曾在开发者的真实日常工作流中试用（[22:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1376s)）。有 ToM 组件时，人们更愿意接受 agent 改写后的提示词。定性反馈里，用户说它帮助把以前对话里已经说过的规则明确写了出来（[23:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1400s)）。它在用户提问有些欠明确、但仍有相关历史上下文可借鉴时最有用；如果提问过于模糊，这个实现仍然吃力（[23:44](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1424s)）。

讨论环节有学生问：这种「sleep-time」步骤和直接把用户的全部上下文都塞给模型有什么区别（[26:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1606s)）？讲者回答：这个系统显式地为用户建模——记录偏好和某种用户画像，例如用户喜欢怎样互动：有人喜欢持续交流，有人喜欢直来直去的沟通、不要废话。这些偏好被显式存储，而不是每次都从一大堆会话记录里重新推断（[27:07](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1627s)、[27:19](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1639s)、[27:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1672s)）。

### 把握主动建议的时机：JetBrains Fleet 研究

第二项工作与 JetBrains 合作，研究在编程时何时该主动出手（[24:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1453s)）。系统既在用户主动写代码时提供主动建议，也在代码写完之后、用户进行代码评审时提供建议，并且集成在 JetBrains Fleet 编辑器中（[24:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1480s)）。

研究者做了一项为期五天的纵向研究：参与者持续使用这个工具，系统收集两种场景下的互动和干预点（[24:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1480s)）。五天里，当建议出现在写完代码后的评审阶段时，人们与建议互动的次数更多——这说明主动干预的时机很关键（[24:58](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1498s)、[25:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1524s)）。可用性反馈也很好：系统容易上手、简单易用，参与者表示会经常继续使用（[25:53](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1553s)）。

第一部分的总结：正如课堂投票所示，2000 年以前的人机交互指南在今天依然高度相关；但 agent 工作流带来了不同于 2019 年图景的新挑战。主动式的 AI 是改善人机互动的一条路径，但时机与形式仍需要精心设计（[26:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1576s)）。

## 第二部分：从与用户的交互中学习

### 从对回答的偏好到对轨迹的偏好

前 agent 时代的 RLHF 收集的是对单条回答的反馈：给定一个提示，人很容易说出两个聊天回复里更喜欢哪一个（[28:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1726s)）。有了 agent 之后，偏好的对象变成了一整条**交互轨迹**（[29:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1755s)）。用户关心的是：与某个版本的 agent 交互，是否比另一个版本更快或更好地把自己带到目标——比如完成咖啡店的数据分析（[29:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1778s)）。在开头的例子里，多数用户会更喜欢那个能给出有用中间反馈的 agent，而不是最后倒出一大堆信息的 agent（[29:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1796s)）。

麻烦在于，要比较两个 agent 版本，就得真的分别与它们交互，并等两个流程都跑完（[30:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1815s)）。协作质量是一种多轮属性（[30:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1828s)），而用户往往不会留下显式反馈。以前的方法寻找替代信号，比如用单元测试衡量任务完成度，或者用 LLM 当裁判，但这些都有各自的问题（[30:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1847s)）。

### 用真实交互数据比较 agent 设计

这一小节的工作要解决的是：agent 部署给真实用户之后，如何优化它的设计（[31:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1872s)）。一个编程 agent 有很多可动的部分——语言模型、记忆如何保存、推理与规划策略——研究者想知道究竟是什么在影响下游的用户满意度，而不只是测试是否通过（[31:41](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1901s)）。

框架分两步高效地比较两种 agent 设计（[31:55](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1915s)）：

1. 假设有一个模型可以预测用户对一次交互的评分；
2. 用这个预测模型，结合手头已有的交互——一部分带有用户的显式标注、一部分没有——计算两种设计之间的效应量（[32:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1943s)）。

数据包括一组显式标注的样本 $(x_i, y_i)$，以及更多没有标注的轨迹（[32:49](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1969s)）。估计量采用**预测驱动推断**（prediction-powered inference，PPI）的思路：针对某个设计，用带标注样本加上一个同时考虑标注与未标注轨迹的修正项；再把两种设计之间的满意度差异，与只用标注反馈的朴素基线对比（[33:07](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=1987s)、[33:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2008s)）。

第二步需要那个评分预测器。原始轨迹是一个复杂的对象：agent 的动作与观察，加上用户发来的所有消息（[33:58](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2038s)）。作者从中提取低维特征，包括用户发了多少条消息、agent 的工作情况（例如是否忘了测试代码）、用户情绪等（[34:17](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2057s)）。在这些特征上训练一个小分类器，它与真实用户评分的相关性比把整条轨迹交给 LLM 裁判更好（[34:43](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2083s)）。

这个框架被部署到 OpenHands 上，历经数月，用户覆盖多种编程语言、自然语言和任务类型（[35:06](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2106s)、[35:29](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2129s)）。一个值得注意的细节：用户在与 agent 协作时会发不少消息。他们并不是丢下一个提示就走人，而是会给出反馈和相关信息，这些都能提取出来用于预测情绪（[36:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2160s)）。

主要发现（[36:09](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2169s)）：

- 更换**模型**的影响最大，用户评分相差 **6%–8%**；
- 改变 agent 的**规划**方式有较小但显著的影响；
- 把保留在上下文中的记忆截掉约**三分之一**，对下游用户评分**没有显著影响**（[36:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2197s)）；
- 使用该框架把置信区间缩小了**最多 40%**，同时仍与只用标注数据的朴素基线保持一致（[37:03](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2223s)）。

### 用真实轨迹训练评审模型

后续工作进一步问：这些交互信号能否不只用来调整 harness，也能用来训练模型（[37:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2250s)）。研究者把真实世界的用户–agent 轨迹切分成工作单元，并将问题建模为半监督学习（[37:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2274s)）。输入既包括前面那种类似评分细则的特征，也包括来自用户的稀疏信号：代码是否随时间保留了下来，对应的 pull request 最终是合并还是关闭（[38:18](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2298s)）。他们训练一个**评审模型**（critic），同时预测稠密结果与稀疏结果。

这个评审模型在几个方面都有改进（[38:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2318s)）：

- **预测真实世界的成功**（如代码留存）：在合成轨迹中加入真实轨迹，比只用合成轨迹效果更好（[38:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2334s)）；
- **SWE-bench 上的 best-of-N**：用评审模型挑选结果，成功率高于随机选一个；
- **提前停止**：当评审模型判断继续做下去不太可能变好时，提前停止可以省下投入（[39:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2360s)）。

讲者还举了一个业界例子：Cursor 的一篇博客介绍了如何通过**实时 RL**、利用 Cursor 用户的交互轨迹来改进其 Composer 模型（[39:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2360s)）。博客没有详细说明奖励如何设计，但提到收集用户与当前模型检查点交互的 token，把它们蒸馏成奖励信号，再根据这些隐含的用户反馈更新下一个检查点——这是更大规模上利用隐含反馈的证据（[39:51](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2391s)、[40:14](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2414s)）。

这一部分的要点：从用户交互中学习时，应着眼于任务完成，而不只是收集用户当下的偏好；真实交互中包含大量信息，既可以用来优化 harness，也可以用来训练模型（[40:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2432s)、[40:48](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2448s)）。

## 第三部分：长期使用 agent 的下游影响

### 完成更多任务，理解更少

SWE-bench 这类任务完成度指标——以及更新近的、把任务扩展到复现整个程序的工作——很少说明更自主的系统对使用者本人有什么影响（[41:39](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2499s)、[42:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2532s)）。在 agent 刚开始流行时的一项工作里，研究者考察了自动化程度提高如何影响用户的工作流、生产力和主观体验（[42:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2532s)、[42:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2558s)）。结果是：与之前的编程辅助相比，人们用 agent 完成了更多任务，投入可能也更少；但在请他们评价各个方面时，最大的困难是**理解 agent 做了什么**，难度明显高于理解 Copilot 式的输出（[42:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2558s)）。在认知负荷和完成新任务的能力上，大多数人强烈同意 agent（OpenHands）更有用；理解这一项则是难点，而且这不是 OpenHands 特有的问题（[43:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2588s)）。

后续研究试图量化这种对理解的影响（[43:31](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2611s)）。参与者被分成两组，所有人都完成同一种任务：搭建网站（[43:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2636s)）。

- **agent 组**：使用更自动化的 agent 工作流；
- **聊天机器人组**：被刻意「削弱」，只能用一个输出高层语法提示的聊天机器人，需要自己写更多代码（[44:27](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2667s)）。

完成后，参与者接受关于自己所做工作的理解力测试（[44:27](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2667s)）。学习科学里常用的固定题目或抽认卡在这里行不通，因为即使是同一个问题，不同用户写出的代码也不同，题目必须为每个人定制（[44:57](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2697s)）。研究者的做法是：把用户写的代码和一组来自既有工作的固定模板交给 agent，让它生成个性化的题目（[45:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2720s)）。题型包括：

- 是否记得某些函数存在；
- 哪个实现对应自己实际写出的版本；
- 某段代码的目标或用途是什么（[45:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2720s)）。

第二部分把理解力定义为对代码的延续能力：参与者要在原有代码上继续扩展，满足额外几个需求，而且只能使用那个能力较弱的聊天机器人（[45:45](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2745s)、[46:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2776s)）。

结果如下（[46:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2776s)）：

- 复现了早先的结论：agent 组解决了更多任务（[46:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2792s)）；
- 在理解力题目上，agent 组得分**显著更低**（agent 组红色，聊天组蓝色）（[46:32](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2792s)）；
- 在扩展代码上，agent 组起初看起来更好，但只是因为他们一开始拿到的代码略好一些；校准了这个起点差异之后，agent 组在延续代码方面仍然更差（[46:50](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2810s)、[47:07](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2827s)）。

有人问是否对参与者的初始能力做了归一化。讲者说研究收集了背景信息并作为特征加入回归，没有发现很大影响；所有参与者都来自同一学生群体。至于比较资深开发者与学生，则留待以后研究（[47:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2845s)、[47:40](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2860s)、[47:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2874s)）。

另一位学生问：这是否意味着 agent 写了大约两倍的代码，因此需要理解的代码量本身就更多（[48:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2900s)）？讲者认为有可能，但不记得论文中的具体数字（[48:49](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2929s)）。提问者建议把理解题正确率乘以代码量来算；讲者觉得这个角度很有意思，并说论文当时还没投 ACL，或许可以补进去（[49:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2964s)、[49:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2986s)）。

### 什么在预测理解程度

进一步分析代码和交互本身，研究者发现了一些与更高理解度相关的策略（[49:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=2986s)、[50:05](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3005s)）：

- 把需求真正转化成语法代码的人，理解得更好；
- 在提示 agent 上花了多少心思有影响；
- 实际读了多少代码有影响——是一键全部接受，还是逐项检查；
- 在回归分析中，**代码行数更多**与理解度负相关；**注释很多**（而 agent 更可能生成大量注释）也与更低的理解度相关（[50:36](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3036s)）。

有学生问理解题的「标准答案」从何而来；讲者说这与代码复杂度有关，参考了一些软件工程指标，但她记不清具体算法，建议读 arXiv 上的完整论文（[51:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3068s)、[51:38](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3098s)）。

### 复杂代码对 agent 同样难以继续开发

一篇密切相关的近期论文表明，代码过于复杂也会损害 **agent** 在已有代码上继续开发的性能（[51:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3106s)）。在各类任务上比较「在 agent 写的代码上继续开发」与「在人写的代码上继续开发」的解决率，agent 在 agent 写的代码上表现更差（[52:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3135s)）。

原因有两个（[52:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3154s)）：

1. **新增的代码行数多得多**；
2. 更重要的是，新增代码里常常有**不必要的检查**——例如检查输入是否合法、一些用不上的错误处理——而在后续开发中这些代码没有被妥善处理。它们是第一轮留下的遗迹，会让后续 agent 难以判断哪些才是有用的（[53:04](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3184s)）。

讲者强调，理解这一点对构建 agent 的人很重要，对进入职场的人也很重要：无论是否做传统软件工程，与 AI 协作的能力都越来越重要（[53:34](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3214s)、[53:50](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3230s)）。但如何培养这种与 AI 工具打好交道的技能，仍是一个开放问题（[54:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3265s)）。

### 学会与 agent 共事：前瞻部署工程师研究

一个越来越常见的岗位是**前瞻部署工程师**（forward deployed engineer，FDE）：不是传统意义上的软件工程师，而是与客户合作，把 AI 工具集成到对方业务中的人（[54:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3265s)）。

讲者预告了一项在讲座时尚未挂上 arXiv 的研究（[54:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3292s)）。在一个月里，以 FDE 岗位为求职目标的计算机专业学生获得 agent 的使用权限，用来学习这些技能（[55:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3323s)）。他们被分到两种条件之一——**Codex** 或 **Claude Code**——完成一系列基于真实 FDE 工作目标的模块和任务（[55:23](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3323s)）。学习是自主进行的，没有正式授课；前测和后测都基于真实的 FDE 任务（[55:50](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3350s)）。参与者有报酬，还能获得公司的真实岗位推荐，这让他们有动力坚持完成一个月（[56:15](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3375s)）。

结果比较了两种条件在 FDE 岗位所需技能上的表现：与客户沟通获取需求、做一个原型工具证明 AI 可以集成进去，以及展示自己的工作（[56:33](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3393s)）。两种条件都有提升，而且 Claude Code 组的提升比 Codex 组更大——讲者说这个结果出乎她的意料（[57:04](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3424s)）。

把所有参与者合在一起看，从第一周到第四周，每个人都提升了：前测中得分最低、基本不会用 agent 的那位学生，一个月后成了后测得分最高的人（[57:30](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3450s)、[57:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3476s)）。

讲者也说明了局限（[58:29](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3509s)）：前测和后测都只有一道题，因此存在个体噪声；有些人的分数下降了，很难说他们是保持原样还是只是没认真学（[58:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3534s)）。不过从第一周到第四周仍能观察到几方面变化：

- **熟悉程度**：两种编程 agent 条件下，参与者自报的 agent 熟悉度都提高了（[59:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3564s)）。
- **工作方式**：处于中间状态——人主导的共享协作——的任务占比上升，由 agent 主导的任务也有所增加：人们学会了更多地委派，并恰当地使用 agent（[59:43](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3583s)、[1:00:12](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3612s)）。
- **监督行为**：从第一周（空心圆）到第四周（实心圆），人们更多审查 AI 输出、更多编辑；更详细地写提示的比例有所上升，但幅度较小且不显著（[1:00:21](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3621s)、[1:00:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3646s)）。这对于前面的理解力发现算是积极信号：坐下来、获得反馈、与 agent 一起工作，确实能改善人们审查和编辑 AI 工作的方式（[1:01:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3668s)）。

这一部分的要点：除了自动化指标，还要记录人实际如何使用 agent，衡量它对用户理解力和代码延续能力的影响（这也能推广到代码之外），并通过技能提升项目改变人们使用 agent 的轨迹（[1:01:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3668s)、[1:01:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3688s)、[1:01:48](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3708s)）。

### 讨论中的开放问题

问答环节涉及若干尚未解决的问题：

- **如何评估主动帮助的「何时」**：现有指标更多针对「做什么」；对于「何时」，讲者建议做试点测试、让用户事后标注录得的交互记录中本应在何时介入，以及改变时机并测量对任务完成或满意度的影响（[1:02:33](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3753s)、[1:03:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3780s)、[1:03:16](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3796s)）。这类评估大多数是在线评估而非离线评估（[1:03:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3836s)）。一项新研究逐步回放轨迹，在每一步问 agent 现在是不是介入的时机，再统计它是否介入过多、过早，或者在用户标出的机会处没有介入（[1:04:00](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3840s)、[1:04:25](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3865s)）。用户能否判断反事实取决于任务：没问清楚的假设或被违背的偏好容易看出来，而依赖 agent 实际动作的结果就难判断得多（[1:04:47](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3887s)、[1:05:24](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3924s)）。
- **可维护性的发现是否改变了讲者自己的工作流**：她坦言大概没有，并说「这可能不太好」；不过她在审查代码时会有意识地留意那些随意加入的假设（[1:05:57](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3957s)、[1:06:20](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=3980s)）。
- **如果 agent 变得擅长在彼此的代码上继续开发，而人类却看不懂**：讲者认为有可能发生；人的监督问题依然存在，因此需要更好的验证方法，以及让人类给反馈和做验证的界面，这与 agent 能否在代码上继续开发是两回事（[1:07:17](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4037s)、[1:08:19](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4099s)、[1:08:46](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4126s)）。
- **不同的用户群体**：专业开发者与经验较少、凭感觉写代码（vibe coders）的人在互动程度和验证输出的方式上差别很大（[1:09:08](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4148s)、[1:09:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4175s)）。交互学习那项工作尽量招募多样化用户，让差异在平均中抵消，但没有按用户画像拆分结果（[1:10:01](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4201s)、[1:10:26](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4226s)）。按用户类型校准的基准大概还不存在；SWE-chat 的样本也偏斜（[1:10:37](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4237s)、[1:10:56](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4256s)）。
- **让 agent 的表述更精炼，让人读得更少**：后续工作会提取显式的交互偏好，并在任务完成之外测量用户的反对与纠正（[1:11:13](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4273s)、[1:11:52](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4312s)、[1:12:21](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4341s)）。
- **语音、即时通讯等新界面**：讲者不认为这是主要方向；界面研究仍然不足，大家把精力放在模型而非交互界面上，这里还有很多做受控研究的空间（[1:12:33](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4353s)、[1:12:55](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4375s)、[1:13:14](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4394s)）。
- **用户画像能否迁移到新任务**：观察到的差异是固定时期内的总体结果；随着模型行为变化，需要滑动窗口式的更新，而持续学习这部分工作没有涉及。旧信息也许需要打折；模型行为变化很大，人的行为可能变化较小，但这需要评估（[1:13:35](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4415s)、[1:13:54](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4434s)、[1:14:28](https://www.youtube.com/watch?v=BpIVqnbSwuM&t=4468s)）。

## 本节结论

- 好的协作应以用户是否获得有见地、有用的结果来衡量，而不是看 agent 端到端自主完成了多少。
- 前 agent 时代的 HCI 指南依然描述了用户的需求；agent 时代增加了交接前的目标表达、执行中的监控与中断，以及完成后的结果检查与后续请求。主动帮助不仅要生成出来，还要选对时机。
- 真实交互轨迹是数据。预测驱动推断把带标注的反馈与未标注轨迹结合起来；基于特征的小型评分预测器可以胜过 LLM 裁判；换模型对评分影响最大（6%–8%），规划的影响较小但显著，截掉三分之一记忆没有显著影响。
- 交互轨迹还能训练评审模型和奖励信号，利用代码是否留存、PR 是否合并或关闭等隐含信号；Cursor 的例子则展示了在更大规模上从交互轨迹中学习。
- 委派工作有人力代价：agent 用户完成了更多任务，但对代码的理解更少、延续代码的能力更差。更多的代码行、大量注释以及不必要的校验或错误处理，让代码对人和 agent 都更难承接。
- 技能是可以学出来的：在一个月的前瞻部署工程师式研究中，Codex 与 Claude Code 两组都有进步，到第四周时参与者更多地审查和编辑 AI 的输出。

## 理解检验

**1. 为什么用咖啡店数据分析的场景来定义好的协作？替代工作流增加了什么？**

参考答案：端到端跑完分析、把一大段日志和代码丢给用户，可能因为 agent 做了一个本该先核实的假设而失败——即使流程跑通了，工作也白费了。替代做法是让 agent 只生成流程的一部分，先做初步分析，从用户那里获得关于假设和数据收集方式的反馈（用户只需检查几个数据点就能完成），然后再继续。好的协作支持用户自己的分析过程、完整完成子任务，并为用户参与搭好脚手架，让领域知识和反馈进入循环；最终以结果对用户是否有用来判断。

**2. 根据 2019 年的指南和课堂投票，agent 交互中哪些阶段重要？与前 agent 时代相比发生了什么变化？**

参考答案：指南对应三个阶段——交接前（用户目标的不确定性、界定任务范围、说清系统能做什么和做得怎样）、agent 执行中（注意力与时机、介入或终止、情境相关信息、唤出与收起 agent）、检查工作时（错误猜测的代价、细化结果、高效纠正、理解系统为何这样做）。投票中 76% 的人选择了用户目标的不确定性，55% 选择了更好保留近期交互。与前 agent 时代相比，agent 时代新增了交接前表达目标与约束、执行中监控或打断正在运行的 agent（而非等待预测），以及完成后检查结果并提出后续要求（而非只接受或推翻预测）。

**3. 心智理论 agent 如何改变「做一个网站」这个请求？它什么时候最有用？**

参考答案：没有它时，agent 收到「做一个网站」可能建出一个用户根本不想要的购物指南网站。ToM agent 会查阅关于用户的层级记忆——整体用户模型、以往会话和原始历史会话——找到相关事实（如用户将成为教授），据此改写提示（例如是个人网站，以及沟通偏好），或在动手前提出澄清问题。新对话结束后会更新记忆（「sleep-time」步骤）。在真实试用中，用户更愿意接受改写后的提示；当提问有些欠明确、但有相关历史上下文时最有用；提问过于模糊时则比较吃力。

**4. 为什么比较两种 agent 设计很难？预测驱动推断框架如何应对？**

参考答案：对 agent 来说，偏好的单位是多轮轨迹而不是单条回答；直接比较要分别与两个版本交互并等两者完成，而且用户往往没有显式反馈，单元测试或 LLM 裁判等替代信号各有问题。框架用轨迹特征（用户消息数、agent 是否忘了测试代码、用户情绪等）训练一个小型用户评分预测器，再用带修正项的 PPI 估计量把带标注反馈与未标注轨迹结合起来，估计两种设计在用户满意度上的差异。在 OpenHands 的部署中，换模型的影响最大（评分相差 6%–8%），改变规划影响较小但显著，截掉约三分之一记忆没有显著影响，置信区间缩小了最多 40%。

**5. 在搭建网站的研究中，agent 组得到了什么、失去了什么？理解力题目如何保证不同用户之间可比？**

参考答案：agent 组完成了更多任务（复现了早先的结论），但在理解力题目上得分显著更低；在消除他们起点代码略好这一优势之后，延续代码的能力也比只用聊天机器人的组更差。因为不同用户写出的代码不同，固定的抽认卡行不通；研究者让 agent 结合用户自己的代码和固定模板生成个性化题目，题型包括是否记得某个函数、哪个实现是自己写的、某段代码的用途，随后再用能力较弱的聊天机器人做一个代码扩展任务。

**6. 前瞻部署工程师研究发现了什么？讲者给它加了哪些保留？**

参考答案：在一项为期一个月、自主学习的项目中，以 FDE 岗位为目标的计算机学生分别使用 Codex 或 Claude Code，完成基于真实 FDE 目标的模块，前后测考察与客户沟通需求、制作原型工具和展示成果等技能。两组都有提升，Claude Code 组的提升更大；合并所有参与者后，从第一周到第四周每个人都提升了，前测最低分成了后测最高分。参与者自报对 agent 更熟悉，工作方式向人主导的共享协作和一定程度的 agent 主导转移，第四周时更多审查和编辑 AI 输出（更详细地写提示的增幅较小且不显著）。保留：前后测各只有一道题，存在个体噪声，有些分数下降，也没有强制参与者的学习投入。

## 与前序课程的关系

本讲接续上一讲的多 agent 交互：其中「agent 与其他实体互动」的主题——用户模拟器、沟通约定、校准——从人的一侧看正是同一片领域。它也与 OpenHands 那一讲的界面实验直接相关：agent 用户完成得更快，却抱怨「看着 agent 干活很无聊」和「很难确认它做得好不好」；本讲的三个部分（交互设计、从交互轨迹中学习、对理解力的影响）正是对这两条抱怨的展开。第二部分从课程前面讲过的 RLHF 式偏好反馈出发，把反馈的单位从单条回答推进到了整条轨迹。