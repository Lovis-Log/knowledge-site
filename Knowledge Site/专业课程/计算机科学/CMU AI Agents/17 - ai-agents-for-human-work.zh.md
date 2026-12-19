---
slug: "17-ai-agents-for-human-work"
title: "面向人类工作的 AI Agent：任务、环境、评测与工作的未来"
summary: "对照人类工作的真实分布为 agent 能力做一次现实核查：如何基于 O*NET、自由职业市场与真实电脑操作轨迹构建任务，如何搭建环境与评分细则，为什么开放式工作的评测依然困难，以及正确性之外还有哪些维度影响工作的未来。"
updatedAt: "2026-12-19"
content_type: "video-course"
tags:
  - "ai-agents"
  - "human-ai-collaboration"
  - "evaluation"
  - "future-of-work"
sources:
  - kind: "video"
    title: "CMU AI Agents 2026: 17. AI Agents for Human Work"
    url: "https://www.youtube.com/watch?v=rhj9AdsWDYM"
    author: "Zora Wang"
    publishedAt: "2026-12-13"
  - kind: "article"
    title: "CMU CS 11-768 课程主页"
    url: "https://cmu-agents.com"
---

## 这一讲讲什么

本讲（Zora Wang 主讲）从新闻标题和基准榜单出发——它们宣称 agent 正在接管人类工作——然后要求做一次现实核查。agent 在编程、数学和部分专业任务上进步惊人，但这些基准只覆盖人类工作中很窄的一块。讲座的主体是：当任务变成开放式的，**如何为人类工作构建任务、环境和评测**，以及为什么每一个环节都比看上去难得多。最后一部分跳出「正确性」，谈协作、效率、安全、人的价值以及工作的未来。

组织框架是：为人类工作评测或训练 agent，需要三个组成部分：

1. **任务**：用户发出的自然语言请求；
2. **环境**：agent 行动所在的电脑、终端、浏览器或软件；
3. **评测**：如何根据需求检查交付的成果。

## 时间轴

| 时间 | 内容 |
| --- | --- |
| 0:00 | 采用率研究、自动化速度曲线，以及为什么需要现实核查 |
| 3:37 | Remote Labor Index 约 20% 成功率，基准与人类工作分布错位 |
| 7:42 | 重读自动化曲线：50% 成功率阈值与「人类耗时」代理指标 |
| 10:55 | O*NET 职业库与 GDPval 基准 |
| 18:14 | 构念效度：模板、任务来源、统计功效与覆盖范围 |
| 21:12 | 构建环境：开源替代品、Gym Anything、沙箱与数据 |
| 31:31 | 可验证任务与模糊任务：SWE-bench、Lean 与基于 rubric 的 LLM 裁判 |
| 40:06 | LLM 裁判的自我偏好、随机性、视觉偏差与 rubric 质量 |
| 53:46 | 正确性之外：协作、效率、安全与人的价值 |
| 1:02:51 | 工作的未来：增强、技能价值变化与以学习为目的 |

## 对 agent 与人类工作的现实核查

### 看起来自动化很快的那些数字

开场引用了若干研究（[0:00](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=0s)）：

- Anthropic 的一项内部研究分析了自家员工如何使用 Claude Code：任务高度集中在调试、理解代码库等软件工程相关工作上（[0:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=29s)）。
- 一项长期追踪研究（讲者口中称作「Meter」，很可能指 METR）考察了过去六年 agent 能自主完成任务的复杂度（[0:53](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=53s)）：可自主完成的任务时长几乎每几个月翻一倍。2020 年时只做简单问答，如今已经能训练分类器，甚至完成人类需要数十小时的任务。
- 新闻里还有公司录制员工电脑操作来训练 agent，以及公众对岗位的担忧。

基准分数也在强化这种印象（[2:30](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=150s)）：在代表性的软件工程基准 SWE-bench Verified 上，模型只花一两年就从接近零分升到接近满分；GDPval、OSWorld 等基准的分数也每隔几个月就刷新。演示视频里甚至有电路设计和室内设计（[3:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=187s)）。

### 惊人数字遗漏的另一面

讲者称这些只是能力的一面，随即转向另一面（[3:23](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=203s)）：

- **Remote Labor Index**：任务来自远程数字劳动市场，最好的 agent 成功率也只有约 20%，离解决还差得远（[3:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=217s)）。
- **覆盖范围错位**：一项研究把 agent 研发投入（以基准样例数量衡量）与人类工作的实际分布（就业与产出）放在一起比较，两者形成鲜明反差——agent 集中在工程类工作，大量人类工作被忽略。讲者用了一个刺激的说法：高分只描述了大约 5% 的人类工作（[4:13](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=253s)）。
- **产出要由人消费和验证**：agent 不是孤立运行的，它的成果必须被人类使用和检查（[4:55](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=295s)）。在比较 agent 生成代码补丁与人类「gold patch」的图上，agent 的解答平均冗长得多，人很难快速读懂并核实质量（[5:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=307s)）。
- **自主分数不等于协作能力**：另一项工作测量 agent 与人类工作者协作的水平，其排名与自主任务成功率排名很不一样。只追自主基准分数，未必能得到好用的协作者（[5:57](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=357s)）。
- **用户抱怨**：调查里常见的问题是 agent 无法定制工作流、不会从用户反馈中学习等（[6:33](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=393s)）。

### 重新解读那张自动化曲线

解读「自动化速度」图时有两个关键点（[7:34](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=454s)）：

1. 只要 agent 达到 **50% 成功率**，任务就算「能完成」（[7:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=462s)）。可在真实世界的高风险工作里，50% 远远不够，很多任务要求 90% 以上。这个阈值让标题看起来比实际进展更乐观。
2. 这里的「自主」是用**人类完成该任务所需的时间**来衡量的。这个代理指标会误导：统计一段文字的词数，agent 可能要几分钟，而文档编辑器里的字数统计工具只要几秒（[8:24](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=504s)）。改用认知负荷、流程复杂度等指标本身也是尚未解决的问题（[8:40](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=520s)）。

新闻的另一面则是：有些机构试过 AI 之后又把人类请回来，因为实际产出达不到要求（[9:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=542s)）。接下来的安排是：先讲任务、环境、评测三个方面的技术进展，再讲能力之外的维度，最后谈工作的未来。

## 任务：描绘人类工作的版图

### O*NET 与 GDPval

**O*NET** 是美国职业信息数据库（[10:55](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=655s)）。它收录约一千种职业，每种职业列出从业者日常做的一串任务以及相关要求，是理解美国劳动力市场工作版图的基础资料。

**GDPval** 请金融、法律等行业的从业者标注真实任务和评测标准（[11:28](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=688s)）。它共有 **220 个任务，覆盖 44 种 O*NET 职业**——行业覆盖面不窄，但相比上千种职业仍只是一小块；而且每个样例都需要专家数小时的标注（[12:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=730s)）。

### Remote Labor Index 与 JobBench

不同基准从不同任务来源出发：

- **Remote Labor Index** 面向线上自由职业工作（[12:48](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=768s)）。O*NET 是美国政府通过问卷调查实际劳动者收集常见工作，而这项基准从 Upwork 入手：请数百名自由职业者写下任务指令、完成任务所需文件，以及他们自己的交付物作为评测参考。它包含 200 多个项目，横跨多种工作类别（[13:27](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=807s)）。
- **JobBench** 的出发点不同：不是把人类做的事都自动化，而是只自动化人们**希望**被自动化的任务（[14:17](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=857s)）。它依据一项已有研究，请专家专门标注与人们「愿意交给 agent」相符的任务，有意与 GDPval「凡人所做皆可自动化」形成对照。

有同学问专家标注任务时是否会写下推理过程（[15:00](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=900s)）。讲者认为描述日常工作通常不需要太多推理，但对认知负担重的任务，记录意图可能确实有价值（[15:18](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=918s)）。

### 可扩展的任务收集

人工标注难以规模化，于是出现了更自动的方式（[15:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=958s)）：

- **记录真实电脑操作**：工具同时截屏并记录鼠标点击和键盘输入，把人的行为组织成与 agent 轨迹相同的「动作 + 观察」格式（[16:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=970s)）。原始数据噪声很大，需要后处理挑出有意义、干净的动作；很多意图并不显示在屏幕上，因此有时还要请人补充「为什么点这里、为什么滚动」（[16:27](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=987s)）。这种方式非常可扩展，已有工作收集了不同操作系统上的轨迹（[17:05](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1025s)），但有隐私顾虑——Meta 录制员工操作上新闻就是一例（[16:41](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1001s)）。
- **让 agent 提议任务**：在一个网站等工作环境里，让 agent 随意提议动作，再把它们事后标注成任务（[17:33](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1053s)）。这**不适合做评测基准**，但可用于训练基础能力；模型合成的任务往往不够有趣也不够复杂，因为其上限受当前 agent 能力约束，仍低于人类水平（[17:48](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1068s)）。

### 构念效度与基准设计

一个关键概念是**构念效度（construct validity）**（[18:14](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1094s)）：基准分数能在多大程度上为关于目标现象的结论提供证据。通俗地说，如果我想评测「撰写金融报告」的能力，基准里的任务和分数是否真的支持关于这项能力的判断？（[18:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1122s)）

常见的设计问题（[19:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1142s)）：

- **用模板做便利抽样**：先写一个模板（「在这个网站搜索某商品名」），再替换不同取值生成大量相似查询，会限制任务的多样性和复杂度（[19:35](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1175s)）。
- **任务来源单一**：如果一千个任务都来自同一个网站，大量任务可能彼此冗余（[19:49](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1189s)）。
- **统计功效**：现在的 agent 基准常常只有几百个样例，而早期的机器学习基准有上千甚至十倍于此的样本。要判断一个 agent 显著优于另一个，需要多少样例？讲者主张做功效分析（[20:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1207s)）。
- **与人类工作实际分布错位**：如前所示，基准覆盖并不代表真实职业分布（[20:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1246s)）。

## 环境：工作发生在哪里

环境指放置 agent 的电脑、终端、沙箱或软件；面向人类工作时，通常是编程环境、桌面电脑或网页浏览器（[21:12](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1272s)）。

### 软件从哪里来

提供软件有三条路（[21:45](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1305s)）：

1. **手动部署开源替代品**，适合需要完全可控、可复现的实验（[21:59](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1319s)）。Slack 不开源，The Agent Company 项目就用 Rocket.Chat 作为开源实现；要做 GitHub 类任务，可以自托管 GitLab。代价是工程量大（[22:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1341s)、[22:50](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1370s)）。
2. **直接下载真实软件按原样使用**，简单得多；若只需要现有功能，这已经够用（[23:16](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1396s)）。
3. **自动创建环境**：**Gym Anything** 用 O*NET 里「哪些职业使用哪些软件」的记录来给软件的重要性排序，再让 coding agent 自动下载和配置目标软件（[23:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1419s)）。需要付费或授权受限的软件会被过滤掉，但仍有大量免费软件可用（[24:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1444s)）。

无论用哪种软件，都要放进**沙箱**：否则 agent 未经允许删文件或弄乱系统，没有隔离就很难恢复（[24:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1479s)）。

### 环境里的数据

装了 Slack 还不够，还要决定工作区里有哪些文件和频道（[25:03](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1503s)）。数据有两种来源（[25:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1529s)）：

- **真实数据**：WebArena 基准为了克隆亚马逊网站，抓取商品信息加载到本地托管的网站里，手工工作量很大；
- **语言模型合成数据**：Gym Anything 从人类写的种子任务出发（代表人们通常怎么用这款软件），让模型生成更多符合该环境语境的任务（[25:53](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1553s)）。凡是模型生成的数据，都需要仔细的过滤与验证，确保真实、有用（[26:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1581s)）。

对环境数据的期望属性（[26:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1597s)）：

- **真实**：财务报表和电子表格要足够复杂，格式得像分析师真正在用的那样；
- **多样**：覆盖同一环境下不同种类的任务；
- **困难**：例如刻意放入干扰仓库，让 agent 必须费劲判断该看哪一个（[27:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1629s)、[27:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1656s)）。

另一些环境不需要完整应用：**Terminal-Bench** 只涉及在终端里操作文件，不需要下载独立软件，不过有些任务仍要安装依赖库（[28:03](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1683s)）。

### 数字世界的「仿真到现实」差距

至少在开源学术界，有两个难题仍未解决（[28:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1731s)）：

- **专有软件**：开源替代品和原产品差距明显。Google Docs 界面精致；能找到并部署的开源替代品是 LibreOffice，长相和交互都很不一样（[29:07](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1747s)）。在 LibreOffice 上做得好的 agent，未必能在 Google Docs 的那些高级功能上做好——数字 agent 同样存在仿真到现实的差距（[29:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1776s)）。
- **难以获得真实数据**：The Agent Company 里的表格只是数据库风格的简单表格，而真实的财务电子表格带有复杂格式、颜色、计算公式和精心排版的图表（[30:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1810s)、[30:35](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1835s)）。能解左边这种表格的 agent，和能做右边那种表格的 agent 可能是两回事；而这些数据大多被公司当作私有资产，外界拿不到（[30:50](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1850s)）。

## 评测：可验证任务与模糊任务

### 光谱的两端

人类工作从**可验证**到**模糊**分布（[31:31](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1891s)）：

- 可验证任务（数学、编程）可以写程序检查：SWE-bench 给出 issue 和测试，代码补丁必须通过（[32:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1971s)）；形式化数学可以用 Lean 之类的工具自动检查证明（[33:12](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=1992s)）。明确的成功/失败信号让模型容易「爬山」优化，这也是进步飞快的原因之一（[33:38](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2018s)）。
- 模糊任务（室内设计、Logo 设计）非常开放，不同的人对好成果的标准不同。讲者认为「不可验证」这个叫法不太准确，但这类任务确实难以评测。大量人类工作在这一侧（[33:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2038s)）。

### 从关键词检查到 rubric 加 LLM 裁判

早期用程序评测模糊任务，在 agent 还很弱时勉强能用（[34:35](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2075s)）。例如一个做幻灯片的评测，只是抓取幻灯片文字并检查关键词是否出现（[34:55](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2095s)）；它看不出幻灯片好不好看、有没有传达公司价值观（[35:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2106s)）。这些语义与视觉层面的判断需要语言模型来评（[35:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2139s)）。

早期直接让模型打一个分数很不稳定。现在主流做法是**带 rubric 的 LLM 裁判**（[35:56](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2156s)）：

- 每个任务配一份 rubric，由专家标注或用其他方式生成；
- 把 agent 的成果和 rubric 一起给裁判模型，对每条标准给出**二元的成功/失败**判断；
- 汇总所有条目得到总分。这样做更稳定、更公平，也更可控（[36:20](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2180s)）。

GDPval 由经验丰富的专家撰写 rubric，完整清单至少比展示出来的片段长三四倍（[36:49](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2209s)、[37:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2231s)）。

### 生成与演化 rubric 的方法

每个任务都要 rubric，成本很高，于是出现几种更省力的办法（[37:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2231s)）：

1. **用 LLM 生成 rubric**：把任务说明和需求给模型，让它列出评分细则（[37:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2257s)）。这种做法在某种程度上有效，但需要仔细设计提示词（比如要求覆盖不同方面），而且必须经过大量人工验证，确认它抓住了人真正在意的内容（[37:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2278s)）。
2. **演化 rubric**：先从用户查询生成初始 rubric，让 agent 多次 rollout 产生多个候选答案，按 rubric 打分，再根据 agent 失败之处、不同答案的差异来修订 rubric，使其更全面、更有挑战性，进而推动下一轮解法改进（[38:22](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2302s)）。
3. **引入专家或人类反馈**：人或 agent 提出反馈、建议或修正，可以发消息，也可以直接编辑 agent 生成的文件；验证模块把这些原始信号转成 rubric 条目的增改，随着多轮人机交互，rubric 越来越全面（[38:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2338s)、[39:18](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2358s)）。

### LLM 裁判和 rubric 的遗留问题

仍有很多挑战（[39:54](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2394s)）：

- **自我偏好**：同一个模型既生成答案又评分时，即使有 rubric，也会给自己或同源模型的答案打更高分（[40:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2406s)）。引用的研究画出各模型评分与真实评分的比值，超过 1 即表示偏袒；不同模型、不同 rubric 格式下这种现象普遍存在（[40:32](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2432s)）。
- **随机性**：同一份答案和同一份 rubric，模型每次也可能给出很不同的判断（[41:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2462s)）。
- **视觉判断弱**：一位做 HCI / UI 设计的朋友反馈，让 agent 比较海报或 UI 设计时，它总喜欢左边那张，把左右位置对调后仍然偏好左边（[41:18](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2478s)）。其他研究也表明模型在生成和评判视觉作品方面都不太行（[41:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2506s)）。
- **rubric 本身的质量**：好的 rubric 可能因模型而异，因为不同模型犯的错误不同；常见的生成方法也并不完美（[42:15](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2535s)）。

一项研究比较了三种 rubric 来源——LLM 生成、人工撰写、演化式——并用它们给一个故意做得很差的答案打分（[42:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2566s)）。如果 rubric 有区分度，分数应沿纵轴（成功率）散开，因为答案明显不够好。结果显示，LLM 生成的 rubric 给出的分数大多挤在顶部，其条目无法区分好坏答案（[43:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2609s)）。人工撰写的 rubric 在学术写作任务上分数更分散——那里的标注者是经验丰富的博士生；但在数据可视化任务上并非如此，因为标注者是未经训练、动力也不足的一般众包工人（[43:49](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2629s)、[44:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2646s)）。结论不是人类写不好 rubric，而是写好人需要充分训练和激励，所以很多机构会高薪聘请有经验的专业人士（[44:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2676s)、[45:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2711s)）。

- **没有唯一正确答案**：写报告、做可视化、做幻灯片都可以有不同做法，而且都能被认为很好；不同标注者强调的侧面不同，甚至相互冲突（[45:38](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2738s)、[46:10](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2770s)）。如何给这类任务定 rubric，目前没有完美解法。

### 动态基准与数据污染

基准评测成本高昂，也不是一成不变的（[46:24](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2784s)）。SWE-bench 在大量团队投入优化后，一年内分数暴涨，随后被认为接近饱和、继续刷分意义下降；需要更难、更新的基准来暴露当前 agent 的失败（[46:44](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2804s)）。

静态测试集还会带来**污染**：模型可能在测试集上训练过。有些 SWE-bench 分数提升，仅仅是因为训练数据里包含了基准所用的 GitHub 仓库（[47:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2829s)、[47:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2857s)）。**LiveCodeBench** 是一个早期而有启发的做法：每月抓取 LeetCode 新发布的题目，这些题模型在训练时不可能见过，用它们评测能得到更真实、更少受污染影响的分数（[48:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2884s)、[48:25](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2905s)）。

有人问怎样让「活」基准既不饱和也不被污染（[49:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2966s)）。讲者的回答是：关键是让**基准创建过程可扩展、可自动化**（[49:59](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=2999s)）——要么有资金每月雇大量人持续出题，要么建立自动流水线。SWE-bench 从 GitHub issue 到样例的构造方式在某种程度上可以自动化（[50:27](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3027s)），但如今很多提交代码由 AI 写成，是否该纳入基准需要斟酌（[50:58](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3058s)）。更关键的是，「自动」不等于让 agent 凭空发明基准（[51:29](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3089s)）：任务的来源仍然来自人类——比如自动收集真人电脑操作，或依赖 O*NET 这类人工维护的软件使用排名——自动化的只是收集和整理流程（[52:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3131s)、[52:57](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3177s)）。

## 正确性之外

实践中，正确性只是我们关心的一维（[53:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3206s)）。

### 协作与控制权

不同的人希望以不同方式与 agent 互动：有人只想把任务丢给 agent、很少沟通；有人想全程和它聊天（[53:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3226s)）。在早期一个网页导航项目里，研究者允许用户直接接管操作：可以暂停 agent、自己完成，也可以再把控制权交回给 agent（[54:13](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3253s)）。一项研究记录了数十位用户在不同网站任务上的交互（[55:11](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3311s)），发现行为聚成几类：有些用户不太信任 agent，某刻失去信心后直接接管做完；另一些更耐心、亲力亲为，持续给 agent 引导和反馈（[55:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3326s)）。干预率、干预频率等信号可以用来训练 agent，让它预测用户即将接管时主动停下（[56:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3364s)）。

### 效率

两个都能做对任务的 agent，一个用五小时，一个用一百小时，选谁一目了然（[56:31](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3391s)、[56:43](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3403s)）。讲者提到 OpenAI 解数学题的做法会同时运行超过一万个 agent，很多连续工作几十小时；她直觉认为大量探索是冗余的，可以压缩成更多样、更有效的探索（[57:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3422s)）。在科研场景里，她让 agent 基于自己的早期论文 Agent Workflow Memory 写一篇后续论文并给出实验清单，结果 agent 花了数百小时，而这些实验本不需要那么久（[57:25](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3445s)）。也就是说，不间断运行时间长，并不代表每一小时都在推进最终成功（[58:15](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3495s)）。

### 隐私、安全与安保

年初一个很流行的 agent 框架让人印象深刻，但讲者认为它的不少「能力」其实来自用户授予的广泛权限——读取信息、发送消息等（[58:47](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3527s)）。也出现过未经允许删除大量文件的情况；问题往往来自人们过度信任 agent，给了不该给的权限（[59:17](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3557s)）。关于安全评测，讲者说两年前这类基准还很少，如今至少多了两三倍，但它们似乎仍无法有效预测真实世界的严重事件（[59:46](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3586s)、[1:00:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3604s)）。她的直觉与近期工作一致：静态基准对 agent 安全不够用，因为 agent 在不同环境中行为不同，且人类工作中很多场景风险极高；从 agent 的实际 rollout 中发现问题可能是方向（[1:00:34](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3634s)）。

### 人的价值与工作乐趣

人不是单纯的生产率工具，有些工作在做的过程中本身就有价值（[1:01:04](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3664s)）。一项研究把「任务给人带来多少快乐」放在纵轴，把「任务受 AI 自动化影响的程度」放在横轴（[1:01:34](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3694s)），发现自动化集中在人们觉得有乐趣的任务上，而枯燥重复的工作反而没被自动化多少（[1:02:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3722s)）。这又回到 JobBench 的问题：我们到底想自动化人类所做的一切，还是只自动化人类希望被自动化的部分？（[1:02:13](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3733s)）

## 人类工作的未来

讲者先声明自己不是经济学家，也不是预测专家（[1:02:26](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3746s)、[1:02:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3771s)），然后给出几点偏积极的解读：

- 2022–2023 年的一项研究估计，约 **80% 的美国劳动力**至少有一部分任务会受到 AI 自动化影响（[1:02:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3771s)），之后舆论逐渐演变成「AI 抢走工作」（[1:03:24](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3804s)）。
- 「自动化取代岗位」的说法暗含一个假设：人已经把每项工作做到完美、没有改进空间。许多劳动者觉得某些任务可以被加速或改善，这些地方正是 agent **增强**人类工作的机会（[1:03:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3822s)、[1:04:05](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3845s)）。
- 一项调查覆盖 100 多种职业的劳动者，询问他们最希望 AI 自动化的任务；同时请 AI 专家评估当前能力与自动化可能性（[1:04:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3861s)）。左上角——人们很想自动化、但目前能力还不高——存在大量机会（[1:04:38](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3878s)、[1:05:05](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3905s)）。
- 人类工作**不是固定有限的任务集合**（[1:05:39](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3939s)）。即便没有 AI，工作也在不断演化；会有新任务和新岗位出现，例如「前置部署工程师」（forward-deployed engineer）（[1:05:56](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3956s)、[1:06:20](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3980s)）。讲者提醒要保留一分怀疑：这不意味着变化不会带来冲击。
- AI 会做某项任务，不等于人类就不该做它；但它意味着**获取这项技能的价值**会随时间下降（[1:06:30](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=3990s)、[1:06:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4011s)）。经济学家座谈会和一位 MIT 教授的建议是：人需要持续保持**适应性**，而不是学一个专业、干五十年同一份工作（[1:07:16](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4036s)）。
- 软件工程领域，普林斯顿教授 Arvind 的演讲图展示了各项任务价值如何随 AI 改变（[1:07:37](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4057s)、[1:08:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4086s)）：实现和交付可以大幅自动化，而「为什么要有这个模块、为什么这样设计、怎么检查正确性、要写哪些测试」变得更加重要（[1:08:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4101s)）。本课程测验允许较开放地使用 AI，正是这个思路：用 AI 完成执行部分，但仍要学会决定做什么、理解设计动机、有效验证系统（[1:08:42](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4122s)、[1:09:02](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4142s)）。
- 人类的**动机与判断力**会越来越重要（[1:09:19](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4159s)）。这对职业早期的人和低年级学生尤其构成挑战；讲者引用斯坦福关于 AI 就业影响的研究，但没有展开具体结论（[1:09:51](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4191s)）。
- 人类工作不只是产出，也包含**训练与学习、个人成长**（[1:10:21](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4221s)）。医生的例子：让年轻医生写病历，不是因为这活容易自动化，而是因为写病历能训练他们知道该问病人什么问题（[1:10:40](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4240s)、[1:11:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4269s)）。同样，课程里写进展文档、做幻灯片，主要目的不是产出成果，而是让人在构思动机、计划和发现的过程中得到逻辑训练（[1:11:09](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4269s)、[1:11:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4296s)）。
- 人类工作的走向很大程度上取决于大学如何教育人、职场如何持续学习（[1:11:36](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4296s)）。结语是：我们可以选择怎样使用 AI agent、怎样让它影响我们的工作；**不要停止学习**，并用 AI 来提升自己（[1:12:06](https://www.youtube.com/watch?v=rhj9AdsWDYM&t=4326s)）。

## 本讲结论

- 基准的进步只覆盖人类工作中很窄、偏工程的一块；醒目的曲线还依赖「50% 成功率」和「人类耗时」这类需要解读的阈值和代理指标。
- 为人类工作构造任务，要先选任务来源（O*NET、自由职业平台、意愿调查、真实电脑操作记录），同时考虑构念效度、多样性、统计功效与数据污染。
- 环境存在数字版「仿真到现实」差距：开源替代品以及合成或公开数据，都与专有软件、真实脏数据相去甚远。
- 可验证任务容易优化；模糊任务依赖 rubric 和 LLM 裁判，而裁判存在自我偏好、随机性、视觉位置偏差和 rubric 饱和等问题。高质量 rubric 来自受训且有动力的专家，或来自带反馈的迭代演化。
- 正确性之外，还要考虑协作方式、时间效率、权限与隐私，以及避免自动化掉人们真正看重的工作。未来更可能是增强、技能价值迁移和持续适应，而不是一个固定岗位集合的消失。

## 理解检验

**1. 为什么讲者说高基准分只描述了约 5% 的人类工作？**

参考答案：把 agent 基准的建设投入（以样例数量计）与人类工作的实际分布（按就业和产出）对照，二者严重错位：基准集中在工程类工作，大量其他职业和任务类型几乎没有覆盖。因此在编程、数学或专业任务上拿高分，只证明 agent 在这块小而缺乏代表性的区域有能力，不代表它能胜任一般人类工作。Remote Labor Index 从真实自由职业任务出发，最好的 agent 成功率约 20%，正好说明这个落差。

**2. 哪两个测量问题削弱了「自动化每几个月翻倍」这张图的说服力？**

参考答案：第一，任务只要达到 50% 成功率就算 agent 能完成，而现实中的高风险工作往往要求 90% 以上，这个阈值偏松。第二，任务的复杂度或自主程度是用人类完成时间来估计的，但人有时比简单工具还慢——比如数一段文字的词数，文档工具几秒就能完成，agent 却可能花几分钟。因此这张图可能高估实际可行性。改用认知负荷或流程复杂度等指标，目前也没有定论。

**3. 什么是构念效度？举出基准未能满足构念效度的两种情形。**

参考答案：构念效度指基准分数在多大程度上为目标能力的结论提供证据——例如一个声称测「金融报告写作」的基准，其任务和分数是否真的支持对该能力的判断。常见失败情形：用模板做便利抽样（一个模板换商品名），任务缺乏多样性与复杂度；任务来源过于集中（上千个任务来自同一网站），大量冗余；样例数量太少，没有统计功效区分两个 agent；覆盖范围与真实职业分布错位。任答两种并解释即可。

**4. 基于 rubric 的 LLM 裁判为什么适合评测模糊任务？它有哪些主要失效方式？**

参考答案：幻灯片、报告、设计等开放任务没有唯一正确答案，也没有可执行测试，直接让模型打一个总分既不稳定也难以解释。rubric 把评价拆成若干条目，让模型逐条给出成功/失败的二元判断再汇总，结果更稳定、公平、可控。失效方式包括：自我偏好（模型给自身或同源输出更高分，即使有 rubric）；判断随机（同一输入多次判断差异大）；视觉判断差且有位置偏差（总偏好左边那张图）；rubric 质量不高——LLM 生成的 rubric 常把分数挤在高位，区分不出好坏，人工 rubric 也只有在标注者受过训练、有动力时才更好。

**5. 为什么「自动创建基准」不等于「让 agent 凭空发明基准」？活基准解决的是什么问题？**

参考答案：像 LiveCodeBench 这样的活基准通过持续加入模型没见过的新题，解决静态测试集的污染与饱和问题，这要求基准生产流程可扩展、可自动化。但自动化的应当是收集与处理环节，真实信号仍来自人类——录制真人电脑操作、真实 GitHub issue、由 O*NET 人工数据排出的软件重要性。让 agent 自己发明任务或环境，受限于当前 agent 能力，产出往往简单乏味，也缺少新的可靠信息。

## 与前序课程的关系

这一讲延续并扩展了前面关于评测与安全的内容：从「看基准分数」转向「基准是如何为人类工作构造出来的」。可验证任务中的测试与形式化检查呼应编码 agent 讲座里的可验证奖励；关于协作、效率与人的价值的讨论，则与上一讲 OpenHands 的经验一致——agent 产品要贴合真实工作流和人的判断，而不只是追求自主任务分数。
