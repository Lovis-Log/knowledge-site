---
slug: "10-final-review"
title: "期末复习：逻辑、集合、关系与图论"
summary: "按知识点整理选择题，结合填空、计算和证明练习量词、闭包、偏序、最短路、图着色与生成树。"
updatedAt: "2026-12-29"
content_type: "reference"
group: "course"
displayNumber: "复习"
tags: ["离散数学", "期末复习"]
sources: [{"kind": "article", "title": "复习题 - 知识点.pptx", "url": "https://docs.google.com/presentation/d/1gYJymPwyHw-P8Y86K34hEdOjdMio_0Hj/edit?usp=drivesdk&ouid=109132636810390340175&rtpof=true&sd=true"}, {"kind": "article", "title": "复习题.pptx", "url": "https://docs.google.com/presentation/d/1Gu-9k5yTbOJ5vWS6adp5dA2-lZS2B3lF/edit?usp=drivesdk&ouid=109132636810390340175&rtpof=true&sd=true"}, {"kind": "article", "title": "考试题型-中文-test.pptx", "url": "https://docs.google.com/presentation/d/1pW3amemdH8WuRDtxd5WDKyWjr2Yfzheg/edit?usp=drivesdk&ouid=109132636810390340175&rtpof=true&sd=true"}]
---

课件给出的考试题型为单项选择 10 题，每题 2 分，填空 10 题，每题 3 分，计算与证明等大题 7 题，每题 6 至 8 分，共 50 分。三部分合计 100 分。

复习时可以先按专题做题，再用后面的填空和大题检验能否独立写出推导。填空第 5 题和计算证明第 3 题在题型课件中缺号，沿用原编号。计算证明第 10 题的大学生推理与谓词逻辑例题合并讲解。

## 命题逻辑

### 命题的判定

【多选题】下列语句是命题的有？

- A. 明年中秋节的晚上是晴天
- B. $x + 5 > 6$
- C. $xy > 0$，当且仅当 $x$ 和 $y$ 都大于 $0$
- D. 你真棒！

> **补充解答**：课件标答为 **A、C**。
>
> 命题是指能够判断真假且真值唯一的**陈述句**，逐项分析如下：
>
> - **A 正确**：属于陈述句，虽然当前尚未发生、暂时无法得知结果，但其真值在客观上是唯一确定的（要么真、要么假），因此是命题。
> - **B 错误**：含有自由变元 $x$，真假随 $x$ 的取值而变化，属于开公式（命题函数），不是命题。
> - **C 正确**：在数学语句语境下，可理解为隐含全称量词的数学论断“对任意实数 $x, y$，$xy > 0$ 当且仅当 $x > 0$ 且 $y > 0$”。该论断为**假**（反例：$x = -1, y = -1$ 时 $xy = 1 > 0$，但 $x, y$ 均小于 $0$），因为具有确定的真值（假），所以是假命题，仍属于命题。
> - **D 错误**：属于感叹句，没有真假可言，不是命题。

> **误区**：不要把“假命题”误判为“不是命题”，也不要把“暂时未知真假的陈述句（如明年天气、尚未证明的数学猜想）”误判为“不是命题”。另外，选项 C 若脱离全称隐含语境、仅视 $x, y$ 为未指派的自由变元，严格形式上属于开公式；按本课程题库口径，将其视为隐含全称量化的假命题，因此入选。

### 蕴含命题的真值判断

**（题型说明：课件含两版问法，选项完全相同）**

- **多选题版**：下列命题中**真值为真**的命题有？
- **单选题版**：下列命题中**真值为假**的命题有？

选项：

- A. 如果太阳从西边出来，那么地球自转
- B. 如果地球自转，那么太阳从西边出来
- C. 如果太阳从东边出来，那么地球自转
- D. 如果地球自转，那么太阳从东边出来

> **补充解答**：
>
> - 问“真值为真”（多选）时，答案为 **A、C、D**。
> - 问“真值为假”（单选）时，答案为 **B**。
>
> 记基本事实的真值：“太阳从西边出来”为 $0$（假），“太阳从东边出来”为 $1$（真），“地球自转”为 $1$（真）。根据蕴含联结词 $p \to q$ 的真值定义（**仅当前件为真且后件为假时为假，其余均为真**）：
>
> - A：$0 \to 1 = 1$（真）
> - B：$1 \to 0 = 0$（假）
> - C：$1 \to 1 = 1$（真）
> - D：$1 \to 1 = 1$（真）

> **误区**：数理逻辑中的蕴含 $p \to q$ 只看前后件的真值组合，不要求两者存在现实因果关系。“前件为假”时无论后件真假，蕴含式恒为真（俗称“善意推定”或“假推一切皆真”），因此选项 A 为真命题。

### 命题符号化：他虽聪明，但不用功

【单选题】若 $p$：他聪明；$q$：他用功；则“他虽聪明，但不用功”可符号化为？

- A. $p \lor q$
- B. $p \land \neg q$
- C. $p \to \neg q$
- D. $p \lor \neg q$

> **补充解答**：答案为 **B**。
>
> 自然语言中的转折连词“虽然……但是……”“尽管……然而……”在命题逻辑中只表达前后两个事实**同时成立**，本质上是**合取** $\land$。“不用功”为 $\neg q$，故符号化为 $p \land \neg q$。

### 命题符号化：当且仅当

【单选题】设 $P$：我将去超市，$Q$：我有时间。命题“我将去超市，当且仅当我有时间”符号化为（）

- A. $Q \to P$
- B. $P \to Q$
- C. $P \leftrightarrow Q$
- D. $\neg P \lor \neg Q$

> **补充解答**：答案为 **C**。
>
> “当且仅当”对应双向蕴含（等价联结词）$\leftrightarrow$，表示 $P$ 与 $Q$ 互为充分必要条件，即 $(P \to Q) \land (Q \to P)$，记作 $P \leftrightarrow Q$。

### 复合命题的真值判断

【单选题】设 $p$：$2$ 是素数，$q$：$3$ 是素数，$r$：$\sqrt{2}$ 是有理数，下列命题公式中哪一个的真值为假？

- A. $(p \lor q) \to r$
- B. $r \to (p \lor q)$
- C. $(p \land q) \to p$
- D. $(r \lor q) \leftrightarrow p$

> **补充解答**：答案为 **A**。
>
> 先确定各原子命题的真值：$2$ 和 $3$ 都是素数，故 $p = 1$、$q = 1$；$\sqrt{2}$ 是无理数，故 $r = 0$。逐项代入计算：
>
> - A：$(1 \lor 1) \to 0 = 1 \to 0 = 0$（假）
> - B：$0 \to (1 \lor 1) = 0 \to 1 = 1$（真）
> - C：$(1 \land 1) \to 1 = 1 \to 1 = 1$（真；事实上该式本身就是永真式）
> - D：$(0 \lor 1) \leftrightarrow 1 = 1 \leftrightarrow 1 = 1$（真）

### 命题公式的成真赋值

【多选题】命题公式 $(p \land q) \to \neg p$ 的成真赋值是

- A. $p = 0,\; q = 0$
- B. $p = 0,\; q = 1$
- C. $p = 1,\; q = 0$
- D. $p = 1,\; q = 1$

> **补充解答**：答案为 **A、B、C**。
>
> 先用等值演算化简原公式：
>
> $$
> (p \land q) \to \neg p \Leftrightarrow \neg(p \land q) \lor \neg p \Leftrightarrow (\neg p \lor \neg q) \lor \neg p \Leftrightarrow \neg p \lor \neg q.
> $$
>
> 该式仅在 $\neg p = 0$ 且 $\neg q = 0$（即 $p = 1,\; q = 1$，选项 D）时为假；其余三组赋值（A、B、C）均使公式取值为 $1$，都是成真赋值。

### 永真式辨析

【单选题】下列命题公式不是永真式的是？

- A. $(p \to q) \to p$
- B. $p \to (q \to p)$
- C. $\neg p \lor (q \to p)$
- D. $(p \to q) \lor p$

> **补充解答**：答案为 **A**。
>
> 利用蕴含等值式 $A \to B \Leftrightarrow \neg A \lor B$ 将各选项统一化为只含 $\neg, \land, \lor$ 的形式，判断最为快捷：
>
> - **A**：$(p \to q) \to p \Leftrightarrow \neg(\neg p \lor q) \lor p \Leftrightarrow (p \land \neg q) \lor p \Leftrightarrow p$（吸收律）。当取 $p = 0$（无论 $q$ 取 $0$ 还是 $1$）时，公式值为 $0$，因此是**可满足式**而非永真式。
> - **B**：$p \to (q \to p) \Leftrightarrow \neg p \lor (\neg q \lor p) \Leftrightarrow (\neg p \lor p) \lor \neg q \Leftrightarrow 1 \lor \neg q \Leftrightarrow 1$（永真式）。
> - **C**：$\neg p \lor (q \to p) \Leftrightarrow \neg p \lor \neg q \lor p \Leftrightarrow 1$（与 B 等价，永真式）。
> - **D**：$(p \to q) \lor p \Leftrightarrow (\neg p \lor q) \lor p \Leftrightarrow (\neg p \lor p) \lor q \Leftrightarrow 1$（永真式）。

### 命题公式等值辨析

【单选题】下列哪一组命题不是等值的？

- A. $\neg(A \to B),\; A \land \neg B$
- B. $\neg(A \leftrightarrow B),\; (A \land \neg B) \lor (\neg A \land B)$
- C. $A \to (B \lor C),\; \neg A \land (B \lor C)$
- D. $A \to (B \lor C),\; (A \land \neg B) \to C$

> **补充解答**：答案为 **C**。
>
> - **A 等值**：$\neg(A \to B) \Leftrightarrow \neg(\neg A \lor B) \Leftrightarrow A \land \neg B$（蕴含否定常用式）。
> - **B 等值**：$A \leftrightarrow B$ 在 $A, B$ 同真或同假时为真，故其否定 $\neg(A \leftrightarrow B)$ 在 $A, B$ 一真一假时为真，恰好等于 $(A \land \neg B) \lor (\neg A \land B)$（即异或 $A \oplus B$）。
> - **C 不等值**：由蕴含等值式，$A \to (B \lor C) \Leftrightarrow \neg A \lor (B \lor C)$，选项误将 $\lor$ 写成了 $\land$。取反例 $A = 0, B = 0, C = 0$，前式为 $0 \to 0 = 1$，后式为 $1 \land 0 = 0$。
> - **D 等值**：$(A \land \neg B) \to C \Leftrightarrow \neg(A \land \neg B) \lor C \Leftrightarrow \neg A \lor B \lor C \Leftrightarrow A \to (B \lor C)$。

### 等价变形：$P \leftrightarrow \neg Q$

【单选题】$P \leftrightarrow \neg Q \Leftrightarrow$ （）

- A. $\neg P \to (P \to Q)$
- B. $(P \lor \neg Q) \land (\neg P \lor Q)$
- C. $(\neg P \lor \neg Q) \land (P \lor \neg Q)$
- D. $(\neg P \lor \neg Q) \land (P \lor Q)$

> **补充解答**：答案为 **D**。
>
> 按双向蕴含的定义展开并消去 $\to$：
>
> $$
> P \leftrightarrow \neg Q \Leftrightarrow (P \to \neg Q) \land (\neg Q \to P) \Leftrightarrow (\neg P \lor \neg Q) \land (Q \lor P) \Leftrightarrow (\neg P \lor \neg Q) \land (P \lor Q).
> $$
>
> 核对其他选项：A 化简为 $P \lor \neg P \lor Q \Leftrightarrow 1$；B 等价于 $P \leftrightarrow Q$；C 由分配律化简为 $(\neg P \land P) \lor \neg Q \Leftrightarrow \neg Q$。

### 最小联结词集判定

【单选题】下列命题联结词集合中，哪个是最小联结词集？

- A. $\{\neg, \land, \to\}$
- B. $\{\neg, \land, \lor\}$
- C. $\{\uparrow\}$
- D. $\{\land, \to\}$

> **补充解答**：答案为 **C**。
>
> **最小联结词集（极小完备集）**须同时满足两个条件：① **功能完备**（可表示一切真值函数）；② **极小性**（去掉集合中任意一个联结词后都不再完备）。
>
> - **A、B 错误**：二者都是完备集，但均含有冗余联结词（它们的真子集 $\{\neg, \land\}$、$\{\neg, \lor\}$、$\{\neg, \to\}$ 均已各自完备），因此不是最小联结词集。
> - **C 正确**：$\uparrow$ 为“与非”（Sheffer 竖线），定义为 $p \uparrow q \Leftrightarrow \neg(p \land q)$。用它可构造完备集 $\{\neg, \land\}$：
>
> $$
> \neg p \Leftrightarrow p \uparrow p, \qquad p \land q \Leftrightarrow (p \uparrow q) \uparrow (p \uparrow q),
> $$
>
> 且该集合仅含一个元素，不可能有更小的完备真子集，故 $\{\uparrow\}$ 是最小联结词集。
> - **D 错误**：$\{\land, \to\}$ **不是完备集**。因为当所有命题变元均赋值为 $1$ 时，$1 \land 1 = 1$ 且 $1 \to 1 = 1$，由 $\{\land, \to\}$ 复合而成的任意公式在全 $1$ 赋值下恒为 $1$（保真性），永远无法表示 $\neg p$。

> **关键结论**：常见最小联结词集共有 5 组：$\{\uparrow\}$、$\{\downarrow\}$（或非）、$\{\neg, \land\}$、$\{\neg, \lor\}$、$\{\neg, \to\}$。

### 命题公式的对偶式

【单选题】命题公式 $\neg P \lor (Q \land R)$ 的对偶式是（）

- A. $P \to (Q \lor R)$
- B. $P \land (Q \lor R)$
- C. $\neg P \land (Q \lor R)$
- D. $\neg P \lor (Q \land R)$

> **补充解答**：答案为 **C**。
>
> 对只含联结词 $\{\neg, \land, \lor\}$ 及常元 $0, 1$ 的公式 $A$，其**对偶式 $A^*$** 的求法为：将公式中的 $\land$ 与 $\lor$ 互换、$0$ 与 $1$ 互换，**保持所有命题变元及否定联结词 $\neg$ 原封不动**。因此：
>
> $$
> \bigl(\neg P \lor (Q \land R)\bigr)^* = \neg P \land (Q \lor R).
> $$

> **误区**：求对偶式时**不要动否定符 $\neg$**（不要把求对偶式与求否定 $\neg A$ 混淆，后者才用德摩根律把 $\neg$ 分配进去）；也不要把结果改写为含 $\to$ 的形式（例如选项 A 虽逻辑等价于 $\neg P \lor Q \lor R$，但既不等价于 C，也不是只含 $\neg, \land, \lor$ 的标准对偶形式）。

### 范式的唯一性

【单选题】一个公式在等价意义下，下面哪个表达式是唯一的？

- A. 析取范式
- B. 合取范式
- C. 主析取范式
- D. 以上答案都不对

> **补充解答**：答案为 **C**。
>
> 任意命题公式的普通析取范式和普通合取范式都**不唯一**（例如 $p$ 既可写成 $p$，也可写成 $p \lor (p \land q)$）；但在逻辑等价意义下（不计极小项或极大项的排列顺序），任何命题公式的**主析取范式**与**主合取范式**都是**存在且唯一**的（特例：永假式的主析取范式为空、永真式的主合取范式为空）。

### 假命题辨析：范式唯一性与蕴含

【单选题】下面哪一个命题是假命题？

- A. 如果 $2$ 是偶数，那么一个公式的析取范式唯一
- B. 如果 $2$ 是偶数，那么一个公式的析取范式不唯一
- C. 如果 $2$ 是奇数，那么一个公式的析取范式唯一
- D. 如果 $2$ 是奇数，那么一个公式的析取范式不唯一

> **补充解答**：答案为 **A**。
>
> 已知“$2$ 是偶数”为真（$1$）、“$2$ 是奇数”为假（$0$）；“一个公式的析取范式唯一”为假（$0$）、“不唯一”为真（$1$）。逐项计算蕴含真值：
>
> - A：$1 \to 0 = 0$（假命题）
> - B：$1 \to 1 = 1$（真命题）
> - C：$0 \to 0 = 1$（真命题）
> - D：$0 \to 1 = 1$（真命题）

### $(P \to Q) \to R$ 的合取范式与主合取范式

**（题型说明：课件含两版问法，D 选项细节略有差异）**

- **多选题版**：$(P \to Q) \to R$ 的**合取范式**为？
- **单选题版**：$(P \to Q) \to R$ 的**主合取范式**为？

选项：

- A. $(P \land \neg Q) \lor R$
- B. $(P \lor R) \land (\neg Q \lor R)$
- C. $(P \land \neg Q \land R) \lor (P \land \neg Q \land \neg R) \lor (P \land Q \land R) \lor (P \land \neg Q \land R) \lor (\neg P \land Q \land R) \lor (\neg P \land \neg Q \land R)$
- D（合取范式多选版）：$(P \lor Q \lor R) \land (P \lor \neg Q \lor R) \land (P \lor \neg Q \lor R) \land (\neg P \lor \neg Q \lor R)$
- D（主合取范式单选版）：$(P \lor Q \lor R) \land (P \lor \neg Q \lor R) \land (\neg P \lor \neg Q \lor R)$

> **补充解答**：
>
> - 问“合取范式”（多选）时，答案为 **B、D**。
> - 问“主合取范式”（单选）时，答案为 **D**。
>
> **推导过程**：
>
> 第一步，消去蕴含并化为合取范式（CNF）：
>
> $$
> (P \to Q) \to R \Leftrightarrow \neg(\neg P \lor Q) \lor R \Leftrightarrow (P \land \neg Q) \lor R \Leftrightarrow (P \lor R) \land (\neg Q \lor R).
> $$
>
> 由此可见，**A 是析取范式**（两个简单合取式的析取），**B 是合取范式**（但不是主合取范式，因为各析取项缺少变元）。
>
> 第二步，对 B 的每个简单析取式补齐缺失的命题变元，求主合取范式（PCNF）：
>
> $$
> \begin{aligned}
> P \lor R &\Leftrightarrow (P \lor R) \lor (Q \land \neg Q) \Leftrightarrow (P \lor Q \lor R) \land (P \lor \neg Q \lor R), \\
> \neg Q \lor R &\Leftrightarrow (\neg Q \lor R) \lor (P \land \neg P) \Leftrightarrow (P \lor \neg Q \lor R) \land (\neg P \lor \neg Q \lor R).
> \end{aligned}
> $$
>
> 合并并按幂等律消去重复项 $(P \lor \neg Q \lor R)$，得唯一的主合取范式：
>
> $$
> (P \lor Q \lor R) \land (P \lor \neg Q \lor R) \land (\neg P \lor \neg Q \lor R) = M_0 \land M_2 \land M_6.
> $$
>
> 选项 C 的外层是析取，属于析取范式而非合取范式（且内部还重复写了一项 $P \land \neg Q \land R$）。

> **补充说明**：在“合取范式”多选版课件中，选项 D 把 $(P \lor \neg Q \lor R)$ 重复写了两遍，作为一般合取范式仍是等值成立的（由幂等律），因此多选版标答为 B、D；后续修订的“主合取范式”单选版已去掉该重复项，得到标准的 3 个极大项合取，唯一正确答案为 D。

### $\neg(P \to Q)$ 的析取范式

【单选题】命题公式 $\neg(P \to Q)$ 的析取范式是（）

- A. $P \land \neg Q$
- B. $\neg P \land Q$
- C. $\neg P \lor Q$
- D. $P \lor \neg Q$

> **补充解答**：答案为 **A**。
>
> $$
> \neg(P \to Q) \Leftrightarrow \neg(\neg P \lor Q) \Leftrightarrow P \land \neg Q.
> $$
>
> 单个简单合取式 $P \land \neg Q$ 本身就构成了（仅含 1 项的）析取范式，同时也是该公式的主析取范式 $m_2$。

### 主析取范式的极小项个数

【单选题】命题公式 $(\neg P \to Q) \to (\neg Q \lor P)$ 的主析取范式中的极小项的个数为

- A. $0$
- B. $1$
- C. $2$
- D. $3$

> **补充解答**：答案为 **D**。
>
> **方法一（等值化简）**：
>
> $$
> (\neg P \to Q) \to (\neg Q \lor P) \Leftrightarrow (P \lor Q) \to (\neg Q \lor P) \Leftrightarrow \neg(P \lor Q) \lor \neg Q \lor P \Leftrightarrow (\neg P \land \neg Q) \lor \neg Q \lor P \Leftrightarrow \neg Q \lor P.
> $$
>
> 对 2 个变元 $(P, Q)$，共有 $2^2 = 4$ 组赋值。$\neg Q \lor P$ 仅在 $P = 0,\; Q = 1$ 时为假（对应唯一极大项 $M_1$），其余 $3$ 组赋值均成真，因此主析取范式中共有 **$3$ 个极小项**（$m_0 \lor m_2 \lor m_3$）。
>
> **方法二（直接找成假赋值）**：原式为蕴含式，取 $0$ 当且仅当 $\neg Q \lor P = 0$ 且 $\neg P \to Q = 1$。由 $\neg Q \lor P = 0$ 唯一解得 $P = 0,\; Q = 1$，代入前件 $\neg 0 \to 1 = 1 \to 1 = 1$ 成立。故成假赋值恰好 $1$ 组，成真赋值（即极小项个数）为 $4 - 1 = 3$。

> **关键结论**：含 $n$ 个命题变元的公式满足：$\text{极小项个数} + \text{极大项个数} = 2^n$。求极小项个数时，如果公式本身是蕴含式或析取式，先找**成假赋值**（极大项个数）再用 $2^n$ 相减往往快得多。

### 逆否命题的等价蕴含

【单选题】如果 $A \to B$，那么以下各种蕴含关系哪一个成立？（）

- A. $B \to A$
- B. $\neg A \to \neg B$
- C. $\neg B \to A$
- D. $\neg B \to \neg A$

> **补充解答**：答案为 **D**。
>
> 原命题 $A \to B$ 与其**逆否命题** $\neg B \to \neg A$ 逻辑等值（$A \to B \Leftrightarrow \neg B \to \neg A$）。选项 A 是逆命题、选项 B 是否命题、选项 C 为 $\neg B \to A \Leftrightarrow B \lor A$，均不能由 $A \to B$ 推出。

### 有效结论判断：前提 $P \to \neg Q,\; P$

【多选题】对于前提 $P \to \neg Q,\; P$，其有效结论为？

- A. $P$
- B. $\neg P$
- C. $Q$
- D. $\neg Q$

> **补充解答**：答案为 **A、D**。
>
> - **A 正确**：前提集合中的任意前提本身都是有效结论，即 $(P \to \neg Q) \land P \Rightarrow P$（化简律）。
> - **D 正确**：由 $P \to \neg Q$ 与 $P$ 运用假言推理（Modus Ponens），得有效结论 $\neg Q$。
> - **B、C 错误**：当 $P = 1,\; Q = 0$ 时两个前提均为真，而 $\neg P$ 与 $Q$ 均为假。

> **误区**：做多选题求“有效结论”时，容易只选推出来的 $\neg Q$ 而漏掉前提自身 $P$。凡是能使“前提合取 $\to$ 结论”成为永真式的公式，都是该前提集合的有效结论。

### 推理定律辨析

【单选题】下面 $4$ 个推理定律中，不正确的是（）

- A. $A \Rightarrow A \land B$
- B. $(A \lor B) \land \neg A \Rightarrow B$
- C. $(A \to B) \land A \Rightarrow B$
- D. $(A \to B) \land \neg B \Rightarrow \neg A$

> **补充解答**：答案为 **A**。
>
> - **A 错误**：单从 $A$ 为真无法推出 $B$ 也为真（反例：$A = 1,\; B = 0$ 时 $A \land B = 0$）。正确的定律分别是**附加律** $A \Rightarrow A \lor B$ 和**化简律** $A \land B \Rightarrow A$。
> - **B 正确**：析取三段论。
> - **C 正确**：假言推理（分离规则 / Modus Ponens）。
> - **D 正确**：拒取式（Modus Tollens）。

### 命题等价与蕴含公式辨析

【单选题】下列命题公式成立的是（）

- A. $\neg A \land \neg B \Leftrightarrow A \lor B$
- B. $\neg B \to A \Leftrightarrow A \to B$
- C. $A \to B \Rightarrow B$
- D. $\neg A \land (A \lor B) \Rightarrow B$

> **补充解答**：答案为 **D**。
>
> - **A 错误**：德摩根律应为 $\neg A \land \neg B \Leftrightarrow \neg(A \lor B)$，选项漏写了右侧的否定号。
> - **B 错误**：逆否等值式应为 $\neg B \to \neg A \Leftrightarrow A \to B$，而 $\neg B \to A \Leftrightarrow B \lor A$。
> - **C 错误**：缺少前提 $A$（反例：$A = 0,\; B = 0$ 时 $A \to B = 1$ 但 $B = 0$）。
> - **D 正确**：即析取三段论，因为 $\neg A \land (A \lor B) \Leftrightarrow (\neg A \land A) \lor (\neg A \land B) \Leftrightarrow \neg A \land B \Rightarrow B$。

### 逻辑谜题：三箱寻宝

**题目**：作为把公主从海盗那里营救回来的报酬，国王给你机会来赢得隐藏在三个箱子中的宝藏，但只有一个箱子中有宝藏，另外两个箱子是空的。要想拿到宝藏，你必须选对箱子。第一和第二个箱子上都写着“这个箱子是空的”，第三个箱子上写着“宝藏在第二个箱子中”。从来不撒谎的皇后告诉你只有一个提示是真的，其他两句都是假的。你会选择哪个箱子来赢得宝藏？

> **解答**：
>
> 设 $p_i$ 表示命题“宝藏在第 $i$ 个箱子中”，$i = 1, 2, 3$。那么三个箱子的提示可分别表示为 $\neg p_1$，$\neg p_2$ 和 $p_2$。所以皇后的提示可以翻译为
>
> $$
> \begin{aligned}
> &\quad (\neg p_1 \land \neg\neg p_2 \land \neg p_2) \lor (\neg\neg p_1 \land \neg p_2 \land \neg p_2) \lor (\neg\neg p_1 \land \neg\neg p_2 \land p_2) \text{ 为真} \\
> &\Leftrightarrow (p_1 \land \neg p_2) \lor (p_1 \land p_2) \\
> &\Leftrightarrow p_1 \land (\neg p_2 \lor p_2) \\
> &\Leftrightarrow p_1 \land 1 \\
> &\Leftrightarrow p_1 \text{ 为真}
> \end{aligned}
> $$

> **补充说明**：
>
> 1. **最终结论**：$p_1$ 为真，说明**宝藏在第一个箱子中**，因此应选择第一个箱子。
> 2. **第一步化简细节**：
>    - 第一项中 $\neg\neg p_2 \land \neg p_2 \Leftrightarrow p_2 \land \neg p_2 \Leftrightarrow 0$，整项为假，直接消去；
>    - 第二项由双重否定律和幂等律化为 $p_1 \land \neg p_2$；
>    - 第三项同理化为 $p_1 \land p_2$。
> 3. **直觉速解（矛盾对技巧）**：第二箱的提示（$\neg p_2$）与第三箱的提示（$p_2$）恰好互为否定，因此两句话中**必有一真一假**。既然三条提示中总共只有一句真话，那么第一箱的提示（$\neg p_1$，“第一个箱子是空的”）必然为假，立即可得 $p_1$ 为真，宝藏在第一个箱子中（进而知道第二箱为空，即第二箱的提示为真、第一与第三箱的提示为假）。

### 命题推理证明：发邮件、写程序与早睡

**原题**：证明前提“如果你发电子邮件给我，则我会写完程序”，“如果你不发电子邮件给我，则我会早点睡觉”，以及“如果我早点睡觉，则我醒来时会感觉精力充沛”，导致结论“如果我不写完程序，则我醒来时会感觉精力充沛”。

> **解答**：
>
> 设 $p$ 表示命题“你发电子邮件给我”，$q$ 是命题“我会写完程序”，$r$ 是命题“我早点睡觉”，$s$ 是命题“我醒来时会感觉精力充沛”。则前提可表示为
>
> $$
> p \to q, \quad \neg p \to r, \quad r \to s
> $$
>
> 结论可表示为 $\neg q \to s$。

> **证明**：
>
> | 步骤 | 公式 | 理由 |
> | --- | --- | --- |
> | 1 | $p \to q$ | 前提引入 |
> | 2 | $\neg q \to \neg p$ | (1) 逆否命题 |
> | 3 | $\neg p \to r$ | 前提引入 |
> | 4 | $\neg q \to r$ | (2)(3) 假言三段论 |
> | 5 | $r \to s$ | 前提引入 |
> | 6 | $\neg q \to s$ | (4)(5) 假言三段论 |

> **补充证明（CP 规则 / 附加前提证明法）**：
>
> 当结论形如蕴含式 $A \to B$ 时，也可以将前件 $\neg q$ 作为附加前提引入，推导出后件 $s$ 后再用 CP 规则得出结论：
>
> 1. $\neg q$ —— 附加前提引入
> 2. $p \to q$ —— 前提引入
> 3. $\neg p$ —— (1)(2) 拒取式
> 4. $\neg p \to r$ —— 前提引入
> 5. $r$ —— (3)(4) 假言推理
> 6. $r \to s$ —— 前提引入
> 7. $s$ —— (5)(6) 假言推理
> 8. $\neg q \to s$ —— (1)–(7) CP 规则

> **理解关键**：看到一串首尾相连的蕴含前提（$p \to q$、$\neg p \to r$、$r \to s$）而结论是 $\neg q \to s$，核心思路就是把第一条前提翻成逆否命题 $\neg q \to \neg p$，让 $\neg p$ 与 $r$ 顺次搭成链条 $\neg q \to \neg p \to r \to s$，连续两次假言三段论即可直达结论。

### 命题归结证明：$(p \land q) \lor r,\; r \to s \Rightarrow p \lor s$

**题目**：证明假设 $(p \land q) \lor r,\; r \to s$ 蕴含结论：$p \lor s$。

> **证明**：
>
> 前提中公式 $(p \land q) \lor r$ 可写成子式 $p \lor r$ 和 $q \lor r$，结论中公式 $r \to s$ 可写成子式 $\neg r \lor s$，利用归结证明法证明如下：
>
> | 步骤 | 公式 | 理由 |
> | --- | --- | --- |
> | 1 | $p \lor r$ | 前提引入 |
> | 2 | $\neg r \lor s$ | 前提引入 |
> | 3 | $p \lor s$ | (1)(2) 归结规则 |

> **补充说明**：
>
> 1. **原课件笔误勘误**：原课件文字中“结论中公式 $r \to s$”实为笔误，$r \to s$ 是本题的**第二个前提**，结论是 $p \lor s$。
> 2. **完整子句化依据**：
>    - 对第一个前提使用分配律：$(p \land q) \lor r \Leftrightarrow (p \lor r) \land (q \lor r)$，再由化简律得到子句 $p \lor r$（另一个子句 $q \lor r$ 本题无需使用）；
>    - 对第二个前提使用蕴含等值式：$r \to s \Leftrightarrow \neg r \lor s$；
>    - 两个子句中分别出现一对互补文字 $r$ 与 $\neg r$，应用**归结规则** $(A \lor B) \land (\neg B \lor C) \Rightarrow A \lor C$ 消去 $r$ 与 $\neg r$，即得 $p \lor s$。

## 谓词逻辑

### 谓词符号化：有的人喜欢所有的花

【单选题】设 $D$：全总个体域，$F(x)$：$x$ 是花，$M(x)$：$x$ 是人（原课件作“$M(x)$：是人”），$H(x, y)$：$x$ 喜欢 $y$。命题“有的人喜欢所有的花”的逻辑符号化表示为？

- A. $\forall x(M(x) \to \forall y(F(y) \to H(x, y)))$
- B. $\forall x(M(x) \land \forall y(F(y) \to H(x, y)))$
- C. $\exists x(M(x) \to \forall y(F(y) \to H(x, y)))$
- D. $\exists x(M(x) \land \forall y(F(y) \to H(x, y)))$

> **补充解答**：答案为 **D**。
>
> 在全总个体域中引入特性谓词（如 $M(x)$、$F(y)$）限制个体范围时，遵循固定配对规律：
>
> - **存在量词 $\exists$ 配合取 $\land$**：“有的人满足某性质” $\leadsto \exists x(M(x) \land \cdots)$；
> - **全称量词 $\forall$ 配蕴含 $\to$**：“所有的花都满足某性质” $\leadsto \forall y(F(y) \to \cdots)$。
>
> 将“$x$ 喜欢所有的花”符号化为 $\forall y(F(y) \to H(x, y))$，再与“$x$ 是人”合取并用 $\exists x$ 约束，得 $\exists x(M(x) \land \forall y(F(y) \to H(x, y)))$，即 D。

> **误区**：
>
> - **为什么 C 错误？** 如果写成 $\exists x(M(x) \to \cdots)$，只要全总个体域中存在任意一个**不是人**的对象（例如一块石头 $a$），$M(a) = 0$，蕴含式前件为假则整式直接为真，根本不需要任何人喜欢花！
> - **为什么 B 错误？** $\forall x(M(x) \land \cdots)$ 宣称“宇宙万物都是人且……”，同样违背全总个体域的语义；A 表示的则是“**所有人**都喜欢所有的花”。

### 谓词符号化：没有不犯错误的人

【单选题】设 $H(x)$：$x$ 是人，$P(x)$：$x$ 犯错误。“没有不犯错误的人”的逻辑符号化为？

- A. $\exists x(H(x) \to P(x))$
- B. $\neg(\exists x(H(x) \land \neg P(x)))$（注：原课件末尾多印一个右括号，作 $\neg(\exists x(H(x) \land \neg P(x))))$）
- C. $\neg(\exists x(H(x) \to \neg P(x)))$
- D. $\forall x(H(x) \to P(x))$

> **补充解答**：课件标答为 **B**。
>
> 按汉语字面结构逐层直译：“不犯错误的人”是“$x$ 是人且 $x$ 不犯错误”，即 $H(x) \land \neg P(x)$；“存在不犯错误的人”是 $\exists x(H(x) \land \neg P(x))$；再对整体取否定表示“没有”，得 $\neg(\exists x(H(x) \land \neg P(x)))$，对应选项 B。

> **误区**：**在逻辑等值意义下，选项 B 与选项 D 完全等价**！推导如下：
>
> $$
> \neg\exists x(H(x) \land \neg P(x)) \Leftrightarrow \forall x\neg(H(x) \land \neg P(x)) \Leftrightarrow \forall x(\neg H(x) \lor P(x)) \Leftrightarrow \forall x(H(x) \to P(x)).
> $$
>
> 语义上，“没有不犯错误的人”与“凡是人都会犯错误”等价。本题在多份课件中均设为单选题且仅标 B 为答案，侧重考查按“没有……”直译出 $\neg\exists x(\cdots \land \neg \cdots)$；复习时需牢记两者的等值转换关系，主观题中写任一形式均正确，遇到原题单选时优先选直译形式 B。

### 谓词符号化：没有一个国家级运动员不是健壮的

【单选题】设 $C(x)$：$x$ 是国家级运动员，$G(x)$：$x$ 是健壮的，则命题“没有一个国家级运动员不是健壮的”可符号化为（）

- A. $\neg\forall x(C(x) \land \neg G(x))$
- B. $\neg\forall x(C(x) \to \neg G(x))$
- C. $\neg\exists x(C(x) \to \neg G(x))$
- D. $\neg\exists x(C(x) \land \neg G(x))$

> **补充解答**：答案为 **D**。
>
> “没有一个国家级运动员不是健壮的”即“不存在既是国家级运动员又不健壮的人”，故符号化为 $\neg\exists x(C(x) \land \neg G(x))$（若按全称量词改写则等价于 $\forall x(C(x) \to G(x))$，四个选项中未列出该形式，故 D 唯一正确）。
>
> 对比其余干扰项的真实含义：
>
> - A：$\neg\forall x(C(x) \land \neg G(x))$ 意为“并非所有个体都是不健壮的国家级运动员”；
> - B：$\neg\forall x(C(x) \to \neg G(x)) \Leftrightarrow \exists x(C(x) \land G(x))$，意为“**至少有一个**国家级运动员是健壮的”（与“全部健壮”不同）；
> - C：存在量词误配蕴含联结词 $\to$，化简为 $\forall x(C(x) \land G(x))$，意为“宇宙万物都是健壮的国家级运动员”。

### 整数集个体域下的谓词真值判断

【多选题】取个体域为整数集，下列公式为真的有？

- A. $\exists x\exists y(x \cdot y = 2)$
- B. $\exists y\forall x(x \cdot y = 0)$
- C. $\forall x\forall y(x \cdot y = y)$
- D. $\forall x(x \cdot y = x)$

> **补充解答**：答案为 **A、B**。
>
> 个体域 $D = \mathbb{Z}$，逐项判断：
>
> - **A 为真**：取 $x = 1,\; y = 2 \in \mathbb{Z}$，满足 $1 \cdot 2 = 2$。
> - **B 为真**：取 $y = 0 \in \mathbb{Z}$，则对任意整数 $x$ 均有 $x \cdot 0 = 0$ 成立。
> - **C 为假**：取反例 $x = 2,\; y = 1 \in \mathbb{Z}$，有 $2 \cdot 1 = 2 \neq 1$。
> - **D 不为真（非闭公式）**：公式中的 $y$ 未被任何量词约束，是**自由变元**。在未给定 $y$ 的具体取值前，该式不是闭公式（不是命题），没有确定真值（仅当 $y = 1$ 时才为真，当 $y = 0$ 或 $2$ 时为假）。

> **误区**：看到 D 中的 $x \cdot y = x$，不要下意识自动脑补成“存在 $y = 1$ 使得对任意 $x$ 有 $x \cdot y = x$”！没有写 $\exists y$ 时，$y$ 只是自由变元，不能当作存在量化处理。

### 量词辖域的识别

【单选题】表达式 $\forall x(P(x, y) \lor Q(z)) \land \exists y(R(x, y) \to \forall z Q(z))$ 中 $\forall x$ 的辖域是（）

- A. $P(x, y)$
- B. $P(x, y) \lor Q(z)$
- C. $R(x, y)$
- D. $P(x, y) \land R(x, y)$

> **补充解答**：答案为 **B**。
>
> 量词的**辖域**是紧跟在该量词后面的最小合式公式。紧跟在 $\forall x$ 后的是带括号的整体 $(P(x, y) \lor Q(z))$，因此 $\forall x$ 的辖域为 $P(x, y) \lor Q(z)$。后半部分 $\exists y(R(x, y) \to \forall z Q(z))$ 中的 $x$ 处于 $\forall x$ 辖域之外，属于**自由出现**。

### 约束变元的换名规则

【单选题】对公式 $\forall x\forall y(P(x, y) \lor Q(y, z)) \land \exists x P(x, y)$ 换名，使每一变元只呈现一种出现形式，可化为（）

- A. $\forall x\forall u(P(x, u) \lor Q(u, z)) \land \exists t P(t, y)$
- B. $\forall x\forall y(P(x, u) \lor Q(u, z)) \land \exists x P(x, u)$
- C. $\forall x\forall y(P(x, y) \lor Q(y, z)) \land \exists x P(x, u)$
- D. $\forall u\forall y(P(u, y) \lor Q(y, z)) \land \exists u P(u, y)$

> **补充解答**：答案为 **A**。
>
> 先分析原公式 $\forall x\forall y(P(x, y) \lor Q(y, z)) \land \exists x P(x, y)$ 中各变元的出现状态：
>
> - $y$ 在前半部分受 $\forall y$ 约束（约束出现），在后半部分 $\exists x P(x, y)$ 中不受任何量词约束（自由出现）——同一个变元既有约束出现又有自由出现；
> - $x$ 虽在前后两部分都为约束出现，但分别受两个不同量词（$\forall x$ 与 $\exists x$）约束，为避免混淆也应改名区分。
>
> 依据**约束变元换名规则**（仅对约束变元改名；指导变元与辖域内同名约束变元同步替换；新变元不能在原辖域中出现）：
>
> - 将前半部分的约束变元 $y$ 换名为 $u$：$\forall x\forall u(P(x, u) \lor Q(u, z))$；
> - 将后半部分的约束变元 $x$ 换名为 $t$：$\exists t P(t, y)$。
>
> 合并得 $\forall x\forall u(P(x, u) \lor Q(u, z)) \land \exists t P(t, y)$，此时 $x, u, t$ 仅作约束变元，$y, z$ 仅作自由变元，且每个量词各有独立变元，故选 **A**。
>
> 核对干扰项：B 中量词 $\forall y$ 未随辖域内的 $u$ 同步改名，且改掉了自由变元 $y$；C 直接改了自由变元 $y$（违反换名只改约束变元的规则）且两处量词仍共用 $x$；D 未解决 $y$ 兼具约束与自由出现的问题，且两处量词仍共用 $u$。

### 有限论域下的量词消去

【单选题】设论域 $D = \{a, b\}$，与 $\exists x A(x)$ 等价的命题公式是（）

- A. $A(a) \land A(b)$
- B. $A(a) \to A(b)$
- C. $A(a) \lor A(b)$
- D. $A(b) \to A(a)$

> **补充解答**：答案为 **C**。
>
> 在有限个体域 $D = \{a_1, a_2, \dots, a_n\}$ 中，量词可等价展开为命题公式：
>
> $$
> \forall x A(x) \Leftrightarrow A(a_1) \land A(a_2) \land \dots \land A(a_n), \qquad \exists x A(x) \Leftrightarrow A(a_1) \lor A(a_2) \lor \dots \lor A(a_n).
> $$
>
> 当 $D = \{a, b\}$ 时，$\exists x A(x) \Leftrightarrow A(a) \lor A(b)$，选 C（选项 A 对应的是 $\forall x A(x)$）。

### 有限论域下的成假解释

【多选题】给定公式 $\exists x P(x) \to \forall x P(x)$，当 $D = \{a, b\}$ 时，解释（）使该公式真值为 $0$

- A. $P(a) = 0,\; P(b) = 0$
- B. $P(a) = 0,\; P(b) = 1$
- C. $P(a) = 1,\; P(b) = 0$
- D. $P(a) = 1,\; P(b) = 1$

> **补充解答**：答案为 **B、C**。
>
> 在个体域 $D = \{a, b\}$ 上消去量词：
>
> $$
> \exists x P(x) \to \forall x P(x) \Leftrightarrow (P(a) \lor P(b)) \to (P(a) \land P(b)).
> $$
>
> 蕴含式取值为 $0$ 当且仅当前件 $P(a) \lor P(b) = 1$（至少一个为 $1$）且后件 $P(a) \land P(b) = 0$（至少一个为 $0$），即 $P(a)$ 与 $P(b)$ **一真一假**。因此解释 B 和 C 使公式真值为 $0$；而 A（$0 \to 0 = 1$）和 D（$1 \to 1 = 1$）均使公式为真。

### 谓词重言式（永真式）辨析

【多选题】下列谓词公式中，为重言式的有？

- A. $\forall x(\neg F(x) \to \neg F(x))$
- B. $\forall x F(x) \to \exists x F(x)$
- C. $\neg(F(x) \to (\forall y G(x, y) \to F(x)))$
- D. $\neg\forall x F(x) \leftrightarrow \exists x \neg F(x)$

> **补充解答**：答案为 **A、B、D**。
>
> 逐项检验是否在任意非空个体域与任意解释下恒为真：
>
> - **A 正确**：内层 $\neg F(x) \to \neg F(x)$ 恒为真（同一律），对其加全称量词仍恒为真。
> - **B 正确**：一阶逻辑约定**个体域非空**（$D \neq \varnothing$）。若 $\forall x F(x)$ 为真，任取个体域中一个元素 $c \in D$ 必有 $F(c)$ 为真，从而 $\exists x F(x)$ 必为真，故 $\forall x F(x) \to \exists x F(x)$ 恒为真。
> - **C 错误**：令 $p = F(x),\; q = \forall y G(x, y)$，则括号内为 $p \to (q \to p) \Leftrightarrow \neg p \lor \neg q \lor p \Leftrightarrow 1$，取否定后整式恒为 $0$，是**永假式（矛盾式）**。
> - **D 正确**：由量词否定等值式 $\neg\forall x F(x) \Leftrightarrow \exists x \neg F(x)$，双向蕴含恒为真。

> **补充说明**：在部分教材的严格术语中，“重言式”特指命题重言式的代换实例，而将包含量词语义恒真的公式统一称为“永真式（逻辑有效式）”。本题题干沿用泛称口径，用“重言式”指代永真式（逻辑有效式），因此 B、D 也入选。

### 谓词公式类型判定（一）：$\forall x\forall y(F(x, y) \to F(y, x))$

【单选题】公式 $\forall x\forall y(F(x, y) \to F(y, x))$ 为

- A. 永真式
- B. 永假式
- C. 可满足式
- D. 以上都不是

> **补充解答**：答案为 **C**。
>
> 该公式刻画的是二元关系 $F$ 的“对称性”，其真值随解释 $I$ 而改变：
>
> - **成真解释**：取个体域 $D = \mathbb{R}$，$F(x, y)$ 解释为 $x = y$，公式为真；
> - **成假解释**：取个体域 $D = \mathbb{R}$，$F(x, y)$ 解释为 $x < y$，取 $x = 1, y = 2$ 时 $1 < 2$ 为真但 $2 < 1$ 为假，公式为假。
>
> 既存在成真解释又存在成假解释，故为非永真的**可满足式**，选 C。

### 谓词公式类型判定（二）：$\neg(\forall x F(x) \to \exists y G(y)) \land \exists y G(y)$

【单选题】公式 $\neg(\forall x F(x) \to \exists y G(y)) \land \exists y G(y)$ 的类型为

- A. 永真式
- B. 永假式
- C. 可满足式
- D. 以上都不是

> **补充解答**：答案为 **B**。
>
> 本题无需展开量词，将两个子公式整体视为命题变元即可速解：令 $p = \forall x F(x),\; q = \exists y G(y)$，原式即
>
> $$
> \neg(p \to q) \land q \Leftrightarrow (p \land \neg q) \land q \Leftrightarrow p \land (\neg q \land q) \Leftrightarrow p \land 0 \Leftrightarrow 0.
> $$
>
> 原式是命题矛盾式的代换实例，在任何解释下真值恒为 $0$，因此是**永假式**。

### 谓词等价式辨析（多选）

【多选题】下列公式中等值的是？

- A. $\neg\forall x A(x)$ 和 $\exists x \neg A(x)$
- B. $\forall x(A(x) \lor B(x))$ 与 $\forall x A(x) \lor \forall x B(x)$
- C. $\forall x(A(x) \land B(x))$ 与 $\forall x A(x) \land \forall x B(x)$
- D. $\forall x\exists y A(x, y)$ 与 $\exists x\forall y A(x, y)$

> **补充解答**：答案为 **A、C**。
>
> - **A 等值**：量词否定等值式。
> - **B 不等值**：全称量词 $\forall$ 对析取 $\lor$ **不能分配**（仅右推左成立）。反例：取 $D = \mathbb{Z}$，$A(x)$ 为“$x$ 是偶数”，$B(x)$ 为“$x$ 是奇数”。左边“每个整数要么是偶数要么是奇数”为**真**，右边“所有整数都是偶数，或所有整数都是奇数”为**假**。
> - **C 等值**：全称量词 $\forall$ 对合取 $\land$ 满足分配律。
> - **D 不等值**：前者是“对任意 $x$，都能找到一个（可随 $x$ 变化的）$y$”，后者是“先存在一个固定的 $x$，使它对所有 $y$ 都成立”，量词次序相反。反例：取 $D = \mathbb{Z}$，$A(x, y)$ 为 $x < y$，则 $\forall x\exists y(x < y)$ 为**真**（任何整数都有比它大的整数），而 $\exists x\forall y(x < y)$ 为**假**（不存在小于一切整数的整数）。

### 一阶逻辑等价式辨析（单选）

【单选题】下列给出的一阶逻辑等价式中，（）是错误的

- A. $\exists x(A(x) \lor B(x)) \Leftrightarrow \exists x A(x) \lor \exists x B(x)$
- B. $\forall x(A(x) \lor B(x)) \Leftrightarrow \forall x A(x) \lor \forall x B(x)$
- C. $\neg\forall x A(x) \Leftrightarrow \exists x(\neg A(x))$
- D. $A \to \forall x B(x) \Leftrightarrow \forall x(A \to B(x))$

> **补充解答**：答案为 **B**。
>
> - **A 正确**：存在量词 $\exists$ 对析取 $\lor$ 满足分配律。
> - **B 错误**：全称量词 $\forall$ 对析取 $\lor$ 不满足分配律（反例见上题：整数的奇偶性）。
> - **C 正确**：量词否定等值式。
> - **D 正确**：量词辖域扩张与收缩等值式（隐含前提：$A$ 中不含 $x$ 的自由出现）。因为 $A \to \forall x B(x) \Leftrightarrow \neg A \lor \forall x B(x) \Leftrightarrow \forall x(\neg A \lor B(x)) \Leftrightarrow \forall x(A \to B(x))$。若去掉这一前提，D 也会失效；本题按教材默认条件判断。

### 谓词蕴含关系式辨析

【多选题】下列蕴含关系式成立的是？

- A. $\forall x A(x) \land \forall x B(x) \Rightarrow \forall x(A(x) \lor B(x))$
- B. $\exists x A(x) \to \forall x B(x) \Rightarrow \forall x(A(x) \to B(x))$
- C. $\forall x(A(x) \to B(x)) \Rightarrow \forall x A(x) \to \forall x B(x)$
- D. $\exists x\forall y A(x, y) \Rightarrow \forall y\exists x A(x, y)$

> **补充解答**：答案为 **A、B、C、D**（四项全部成立）。
>
> 逐项证明（核心是利用 $\forall$ 对 $\lor$ 的单向蕴含与量词顺序蕴含）：
>
> - **A 成立**：先由 $\forall$ 对 $\land$ 的分配律得 $\forall x A(x) \land \forall x B(x) \Leftrightarrow \forall x(A(x) \land B(x))$；再由合取强于析取（$A(x) \land B(x) \Rightarrow A(x) \lor B(x)$），得 $\forall x(A(x) \land B(x)) \Rightarrow \forall x(A(x) \lor B(x))$。
> - **B 成立**：先消去蕴含并移入否定号：
>
> $$
> \exists x A(x) \to \forall x B(x) \Leftrightarrow \neg\exists x A(x) \lor \forall x B(x) \Leftrightarrow \forall x\neg A(x) \lor \forall x B(x).
> $$
>
> 再利用全称量词与析取的单向蕴含 $\forall x P(x) \lor \forall x Q(x) \Rightarrow \forall x(P(x) \lor Q(x))$，得
>
> $$
> \forall x\neg A(x) \lor \forall x B(x) \Rightarrow \forall x(\neg A(x) \lor B(x)) \Leftrightarrow \forall x(A(x) \to B(x)).
> $$
>
> - **C 成立**：假设前提 $\forall x(A(x) \to B(x))$ 与附加前提 $\forall x A(x)$ 同时为真。对任意个体 $c$，由 UI 同时得 $A(c) \to B(c)$ 与 $A(c)$，假言推理得 $B(c)$，由 UG 即得 $\forall x B(x)$。故 $\forall x(A(x) \to B(x)) \Rightarrow \forall x A(x) \to \forall x B(x)$。（注意反向不成立。）
> - **D 成立**：若存在某个**固定的**个体 $c$，对任意 $y$ 都有 $A(c, y)$ 成立，那么对于任意给定的 $y$，只要都取这个 $x = c$ 即可使 $A(x, y)$ 成立，故 $\forall y\exists x A(x, y)$ 必为真。（反之不成立：每个人都有母亲，不代表存在一位所有人的共同母亲。）

![量词分配与顺序蕴含：三条双向等价（∀ 配 ∧、∃ 配 ∨、∃ 配 →）与四条仅单向蕴含（∀ 配 ∨、∃ 配 ∧、∀ 配 →、∃x∀y 推 ∀y∃x）](/images/dm23-logic-quantifier-assign-zh-v2.svg)

*图：量词分配与顺序。绿色 $\Leftrightarrow$ 可双向改写，棕色 $\Rightarrow$ 只能从左推到右；$\forall$ 配 $\lor$、$\exists$ 配 $\land$ 等交叉组合不能反向拆开。*

![量词跨蕴含移出：量词在前提时翻转（∃→∀、∀→∃），在结论时符号不变（∀ 仍为 ∀、∃ 仍为 ∃）](/images/dm23-logic-quantifier-scope-zh-v2.svg)

*图：辖域移出规则（要求 $B$ 不含自由 $x$）。原因在于 $P \to Q \Leftrightarrow \neg P \lor Q$：前件自带否定号，穿过量词时令 $\forall$ 与 $\exists$ 互换；后件没有否定号，量词直接外提。*

### 谓词逻辑等价式证明：$\exists x A(x) \to B \Leftrightarrow \forall x(A(x) \to B)$

**题目**：证明 $\exists x A(x) \to B \Leftrightarrow \forall x(A(x) \to B)$（其中 $B$ 不含 $x$ 的自由出现）。

> **证明**：
>
> $$
> \begin{aligned}
> \exists x A(x) \to B &\Leftrightarrow \neg\exists x A(x) \lor B \\
> &\Leftrightarrow \forall x \neg A(x) \lor B \\
> &\Leftrightarrow \forall x(\neg A(x) \lor B) \\
> &\Leftrightarrow \forall x(A(x) \to B)
> \end{aligned}
> $$

> **补充说明**：每一步使用的核心等值式依次为：
>
> 1. 蕴含等值式：$P \to Q \Leftrightarrow \neg P \lor Q$；
> 2. 量词否定等值式：$\neg\exists x A(x) \Leftrightarrow \forall x \neg A(x)$；
> 3. 量词辖域扩张等值式：$\forall x \neg A(x) \lor B \Leftrightarrow \forall x(\neg A(x) \lor B)$（**必须要求 $B$ 中不含 $x$ 的自由出现**）；
> 4. 蕴含等值式逆用：$\neg A(x) \lor B \Leftrightarrow A(x) \to B$。

> **关键结论**：把不含自由变元 $x$ 的公式 $B$ 纳入量词辖域（或把量词提到蕴含式之外）时，有一条极好用的口诀——**“前件翻，后件不变”**：
>
> - 前件移出要翻转：$\exists x A(x) \to B \Leftrightarrow \forall x(A(x) \to B)$，$\forall x A(x) \to B \Leftrightarrow \exists x(A(x) \to B)$；
> - 后件移出不翻转：$B \to \forall x A(x) \Leftrightarrow \forall x(B \to A(x))$，$B \to \exists x A(x) \Leftrightarrow \exists x(B \to A(x))$。
>
> 根本原因在于 $P \to Q \Leftrightarrow \neg P \lor Q$：前件自带一个否定号 $\neg$，它穿过量词时必然令 $\forall$ 与 $\exists$ 互换。

### 谓词逻辑蕴含式与等价式辨析：$\exists x(A(x) \to B(x))$ 与 $\forall x A(x) \to \exists x B(x)$

**原题面**：证明 $\exists x(A(x) \to B(x)) \Rightarrow \forall x A(x) \to \exists x B(x)$（课件旁注见第 41 页）

> **证明**：
>
> $$
> \begin{aligned}
> &\quad \exists x(A(x) \to B(x)) \\
> &\Leftrightarrow \exists x(\neg A(x) \lor B(x)) \\
> &\Leftrightarrow (\exists x \neg A(x) \lor \exists x B(x)) \\
> &\Leftrightarrow \neg\forall x A(x) \lor \exists x B(x) \\
> &\Leftrightarrow \forall x A(x) \to \exists x B(x)
> \end{aligned}
> $$

> **补充说明**　课件在这道题旁标了问号。逐行检查可见，消去蕴含、把存在量词分配到析取两侧、使用量词否定式和还原蕴含这四步都可逆。
>
> 因此，不仅单向蕴含 $\exists x(A(x) \to B(x)) \Rightarrow \forall x A(x) \to \exists x B(x)$ 成立，反向蕴含同样成立，该式本质上是一个**一阶逻辑等价式**：
>
> $$
> \exists x(A(x) \to B(x)) \Leftrightarrow \forall x A(x) \to \exists x B(x).
> $$
>
> 与之形成鲜明对比的是全称量词版 $\forall x(A(x) \to B(x)) \Rightarrow \forall x A(x) \to \forall x B(x)$：因为 $\forall$ 对 $\lor$ **不能**双向分配，所以全称版确实只是单向蕴含，而非等价式。

### 前束范式求解

【多选题】给定公式 $\forall x(F(x, y) \to \forall y G(x, y))$ 的前束范式（原课件作“前束范数”）是？

- A. $\forall x\exists y(F(x, z) \to G(x, y))$
- B. $\forall x\forall y(F(x, z) \to G(x, y))$
- C. $\forall x\forall y(F(x, y) \to G(x, y))$
- D. $\forall y\forall x(F(x, z) \to G(x, y))$

> **补充解答**：答案为 **B、D**。
>
> 求解前束范式的核心步骤是“**先消同名冲突，再把量词逐一移到最前端**”：
>
> 1. **识别冲突**：在 $\forall x(F(x, y) \to \forall y G(x, y))$ 中，$F(x, y)$ 里的 $y$ 是**自由变元**，而 $\forall y G(x, y)$ 里的 $y$ 是**约束变元**。如果直接把 $\forall y$ 提到前面写成 C（$\forall x\forall y(F(x, y) \to G(x, y))$），原本自由的 $y$ 会被 $\forall y$ 错误捕获，彻底改变公式含义，故 C 错误。
> 2. **改名避冲突并前移量词**：按本题各选项的记法，先用自由变元代替规则把自由变元 $y$ 改记为新变元 $z$，得 $\forall x(F(x, z) \to \forall y G(x, y))$。此时 $F(x, z)$ 不含 $y$，且 $\forall y$ 位于蕴含式的**后件**，按“后件不变”规则将 $\forall y$ 提到前面（不翻转，故 A 中变成 $\exists y$ 是错误的），得：
>
> $$
> \forall x\forall y(F(x, z) \to G(x, y)) \quad \text{（选项 B）}.
> $$
>
> 3. **同类量词可交换**：相邻的两个全称量词可以互换顺序，故 $\forall y\forall x(F(x, z) \to G(x, y))$（选项 D）与 B 等价，同样正确。

> **误区**：
>
> - 原题中“前束范数”系“前束范式”的笔误。
> - **规范做主观题时**：为保持与原公式严格**逻辑等价**（不改变自由变元名），标准做法是优先用**约束变元换名规则**改写后件的约束变元 $y \mapsto z$，写出 $\forall x\forall z(F(x, y) \to G(x, z))$ 或 $\forall z\forall x(F(x, y) \to G(x, z))$；本题选项采用了改写自由变元的记法，做选择题时重点盯住两条红线：① 不能让量词捕获自由变元（排 C）；② 后件量词移出不能翻转（排 A）。

### 谓词推理证明：所有的好书定价都高

**题目**：符号化下面命题，并证明其结论：所有的好书定价都高，没有一本书定价高。所以没有一本书是好书。

> **证明**：
>
> 设 $P(x)$：$x$ 是好的；$Q(x)$：$x$ 定价高；$R(x)$：$x$ 是书；
>
> 则前提为：$\forall x(P(x) \land R(x) \to Q(x))$，$\neg\exists x(R(x) \land Q(x))$
>
> 结论是：$\neg\exists x(P(x) \land R(x))$
>
> | 步骤 | 公式 | 理由 |
> | --- | --- | --- |
> | 1 | $\exists x(P(x) \land R(x))$ | 否定结论引入 |
> | 2 | $P(c) \land R(c)$ | (1) EI |
> | 3 | $P(c)$ | (2) 化简 |
> | 4 | $\forall x(P(x) \land R(x) \to Q(x))$ | 前提引入 |
> | 5 | $P(c) \land R(c) \to Q(c)$ | (4) UI |
> | 6 | $Q(c)$ | (2)(5) 假言三段论 |
> | 7 | $R(c)$ | (2) 化简 |
> | 8 | $R(c) \land Q(c)$ | (6)(7) 合取 |
> | 9 | $\exists x(R(x) \land Q(x))$ | (8) EG |
> | 10 | $\neg\exists x(R(x) \land Q(x))$ | 前提引入 |
> | 11 | $F$ | (9)(10) 矛盾律 |

> **补充说明**：
>
> 1. **思路动机（为什么用反证法、为什么先 EI 后 UI）**：
>    - 结论是否定存在命题 $\neg\exists x(P(x) \land R(x))$。使用**归谬法（反证法）**引入否定结论 $\exists x(P(x) \land R(x))$ 后，立刻得到一条存在式，从而能用 **EI** 取出具体个体 $c$；
>    - 随后对全称前提使用 **UI**，即可合法地将全称变元 $x$ 实例化为同一个 $c$，进而推出 $Q(c)$ 与 $R(c) \land Q(c)$，再用 **EG** 得到 $\exists x(R(x) \land Q(x))$，与第二条前提产生矛盾 $F$，证毕。
> 2. **原课件三处小笔误勘误**：
>    - 原幻灯片标题写为“命题演算的推理”，本题实为**谓词演算的推理**；
>    - 第 (6) 步由 (2) $P(c) \land R(c)$ 和 (5) $P(c) \land R(c) \to Q(c)$ 推出 $Q(c)$，所用规则应为**假言推理（分离规则 / Modus Ponens）**，而非“假言三段论”；
>    - 第 (3) 步化简出的 $P(c)$ 在后续步骤中并未使用，属于多余步骤（因为第 (6) 步直接引用了第 (2) 步整体 $P(c) \land R(c)$），考试书写时可省去第 (3) 步。

### 谓词推理证明：例题 2.6.3（大学生勤奋聪明取得成功）

**原题**：证明“每个大学生都是聪明的，每个勤奋又聪明的大学生在学业中都会取得成功，有些大学生是勤奋的，所以有些大学生在学业中会取得成功。”是正确的推理。

> **证明**：
>
> 设 $P(x)$：$x$ 是大学生，$Q(x)$：$x$ 是聪明的，$R(x)$：$x$ 是勤奋的，$S(x)$：$x$ 在学业中都会取得成功。
>
> 则前提为：$\forall x(P(x) \to Q(x))$，$\forall x(P(x) \land R(x) \land Q(x) \to S(x))$，$\exists x(P(x) \land R(x))$，
>
> 结论是：$\exists x(P(x) \land S(x))$。
>
> | 步骤 | 公式 | 理由 |
> | --- | --- | --- |
> | 1 | $\exists x(P(x) \land R(x))$ | 前提引入 |
> | 2 | $P(c) \land R(c)$ | (1) EI |
> | 3 | $P(c)$ | (2) 化简 |
> | 4 | $\forall x(P(x) \to Q(x))$ | 前提引入 |
> | 5 | $P(c) \to Q(c)$ | (4) UI |
> | 6 | $Q(c)$ | (3)(5) 假言推理 |
> | 7 | $R(c)$ | (2) 化简 |
> | 8 | $P(c) \land Q(c) \land R(c)$ | (3)(6)(7) 合取引入 |
> | 9 | $\forall x(P(x) \land R(x) \land Q(x) \to S(x))$ | 前提引入 |
> | 10 | $P(c) \land Q(c) \land R(c) \to S(c)$ | (9) UI |
> | 11 | $S(c)$ | (8)(10) 假言推理 |
> | 12 | $P(c) \land S(c)$ | (3)(11) 合取引入 |
> | 13 | $\exists x(P(x) \land S(x))$ | (12) EG |


![谓词推理的 EI、UI 顺序对照：上方先 EI 引入新常元 c 再用 UI 都取 c，成功推出结论；下方先 UI 用了 c 再 EI 只能取新元 d，P(d) 与 P(c) 断链](/images/dm23-logic-ei-ui-flow-zh-v2.svg)

*图：谓词自然推理中新常元的使用方法。先看上方有效路径如何让全部命题落在同一个体 $c$ 上，再对照下方为什么不能把已有常元 $c$ 当成 EI 的新常元（补救须对全称前提重新 UI 取 $d$）。*

> **误区**：
>
> 1. **这里为什么先用 EI，再用 UI？** 存在指定规则 **EI** 要求引入的个体常元 $c$ 必须是**此前推理中从未出现过的新常元**；而全称指定规则 **UI** 可以将全称变元实例化为**任意个体**（包括刚刚通过 EI 得到的 $c$）。若先用 UI 写出 $P(c) \to Q(c)$，后面再用 EI 时就绝对不能再取同一个 $c$（只能另取新元 $d$），于是 $P(d)$ 与 $P(c) \to Q(c)$ 无法直接匹配。仍可重新对全称前提使用 UI，得到 $P(d) \to Q(d)$，再与 $P(d)$ 合用。
> 2. **细节说明**：第 (9) 步到第 (10) 步中，前提中的 $P(x) \land R(x) \land Q(x)$ 在实例化后写作 $P(c) \land Q(c) \land R(c)$，隐含使用了合取交换律以与第 (8) 步完全对齐。

## 集合

### 集合表示的正误判断

下列关于集合的表示中正确的是？

- A．$\{a\}\in\{a,b,c\}$
- B．$\{a\}\subseteq\{a,b,c\}$
- C．$\varnothing\in\{a,b,c\}$
- D．$\{a\}\in\{a,b,c\}$

原题标注：B。

> **补充解答**：选 B。$\{a,b,c\}$ 的元素是 $a,b,c$ 三个对象，而 $\{a\}$ 是由 $a$ 构成的集合。$\{a\}$ 中的每个元素（只有 $a$）都属于 $\{a,b,c\}$，所以 $\{a\}\subseteq\{a,b,c\}$。$\{a\}$ 本身不是 $\{a,b,c\}$ 的元素，故 A、D 错；$\varnothing$ 是 $\{a,b,c\}$ 的子集但不是它的元素，故 C 错。

> **误区**：$\in$ 连接“元素与集合”，$\subseteq$ 连接“集合与集合”。原题 A、D 两个选项文字相同，判断时按同一表达式处理即可，不影响唯一正确项 B。

### 集合 $\{0\}$ 的全部子集

集合 $\{0\}$ 的所有子集是？

- A．$\varnothing$
- B．$\varnothing,\{0\}$
- C．$\{\varnothing\}$
- D．$\{\varnothing,\{0\}\}$

原题标注：B。

> **补充解答**：选 B。集合 $\{0\}$ 只有一个元素 $0$，其子集由“取不取 $0$”决定：不取得到 $\varnothing$，取到得到 $\{0\}$。一般 $n$ 元集有 $2^n$ 个子集，这里共 $2^1=2$ 个。

> **误区**：$\varnothing$ 是 $\{0\}$ 的子集；$\{\varnothing\}$ 是“以空集为元素的集合”，它不是 $\{0\}$ 的子集，因为 $\varnothing\notin\{0\}$。

### 含集合元素的包含关系（单选题）

设集合 $A=\{2,\{a\},3,4\}$，$B=\{\{a\},3,4,1\}$，$E$ 为全集，则下列命题正确的是

- A．$\{2\}\in A$
- B．$\{a\}\subseteq A$
- C．$\varnothing\subseteq\{\{a\}\}\subseteq B\subseteq E$
- D．$\{\{a\},3,4,1\}\subset B$

原题标注：C。

> **补充解答**：选 C。先逐项读清元素：$A$ 的元素是 $2,\{a\},3,4$；$B$ 的元素是 $\{a\},3,4,1$。逐项判断：A 中 $2\in A$，但 $\{2\}$ 不是 $A$ 的元素；B 中 $\{a\}\in A$，而 $\{a\}\subseteq A$ 要求 $a\in A$，实际 $a$ 不在 $A$ 中；C 中 $\{\{a\}\}$ 的唯一元素 $\{a\}$ 属于 $B$，故 $\{\{a\}\}\subseteq B$；又 $B$ 的元素都属于全集 $E$，且 $\varnothing$ 是任意集合的子集，所以 $\varnothing\subseteq\{\{a\}\}\subseteq B\subseteq E$ 成立。注意 $2\in A$ 但 $2\notin B$，所以 $A\not\subseteq B$。D 的左边恰好就是 $B$ 本身，$B\subset B$ 不成立。

> **误区**：看到 $\{a\}$ 时要分清它在集合中扮演“元素”还是“子集”。$\{a\}\in A$ 与 $\{a\}\subseteq A$ 是两回事，后者要求 $a\in A$。

### 集合 $S$ 的子集判断（单选题）

设 $S=\{\varnothing,\{1\},\{1,2\}\}$，则有（　）$\subseteq S$。

- A．$\{\{1,2\}\}$
- B．$\{1,2\}$
- C．$\{1\}$
- D．$\{2\}$

原题标注：A。

> **补充解答**：选 A。$S$ 的三个元素是 $\varnothing$、$\{1\}$、$\{1,2\}$。A 的唯一元素 $\{1,2\}$ 是 $S$ 的元素，所以 $\{\{1,2\}\}\subseteq S$。B 要求 $1,2\in S$，但 $1$ 和 $2$ 本身都不是 $S$ 的元素；C 要求 $1\in S$，同样不成立；D 要求 $2\in S$，也不成立。

> **误区**：$\{1,2\}$ 作为整体是 $S$ 的元素，但拆开后的 $1,2$ 不是 $S$ 的元素；子集判断看的是“外层集合的每个元素是否在 $S$ 中”。

### 幂集的计算（兼填空第 6 题）

设集合 $A=\{1,a\}$，则 $A$ 的幂集 $P(A)=$（　）

- A．$\{\{1\},\{a\}\}$
- B．$\{\varnothing,\{1\},\{a\}\}$
- C．$\{\varnothing,\{1\},\{a\},\{1,a\}\}$
- D．$\{\{1\},\{a\},\{1,a\}\}$

原题标注：C。

> **补充解答**：选 C。$A$ 有 $2$ 个元素，全部子集为 $\varnothing$、$\{1\}$、$\{a\}$、$\{1,a\}$，幂集是把这 $4$ 个子集再收集成集合，因此是 $\{\varnothing,\{1\},\{a\},\{1,a\}\}$。

> **误区**：幂集的元素是子集。空集 $\varnothing$ 永远是原集合的子集，因此也永远是幂集的元素；遗漏 $\varnothing$ 或遗漏全集 $A$ 是选 B、D 的常见原因。

### 差集为空与包含关系

设 $A,B$ 为集合，当 $A-B=\varnothing$，有（　）？

- A．$B\neq\varnothing$
- B．$A\subseteq B$
- C．$B\subseteq A$
- D．$B=\varnothing$

原题标注：B。

> **补充解答**：选 B。$A-B=\{x\mid x\in A\land x\notin B\}$。它为空等价于“不存在属于 $A$ 而不属于 $B$ 的元素”，也就是 $A$ 的每个元素都在 $B$ 中，即 $A\subseteq B$。A、C、D 都不是必然结论：取 $A=\{1\},B=\{1,2\}$，满足 $A-B=\varnothing$，但 $B\subseteq A$ 与 $B=\varnothing$ 均不成立；取 $A=B=\varnothing$，则 $B\neq\varnothing$ 不成立。

> **误区**：不要把 $A-B=\varnothing$ 理解成“两集合相等”或“$B$ 为空”；它只说明 $A$ 被 $B$ 包含，方向不能写反。

### 空集与 $\{\varnothing\}$ 的命题

下面命题正确的是：（多选）

- A．$\varnothing\subseteq\varnothing$
- B．$\varnothing\in\varnothing$
- C．$\varnothing\subseteq\{\varnothing\}$
- D．$\varnothing\in\{\varnothing\}$

原题标注：A、C、D。

> **补充解答**：选 A、C、D。A 对：空集是任意集合的子集，包括它自己；B 错：空集不含任何元素，所以没有任何对象满足 $x\in\varnothing$；C 对：空集是任意集合的子集；D 对：$\{\varnothing\}$ 是含有一个元素 $\varnothing$ 的单元素集，因此 $\varnothing\in\{\varnothing\}$。

> **误区**：区分 $\varnothing$ 与 $\{\varnothing\}$：前者没有元素，后者有一个元素 $\varnothing$。常见的错误是把“$\varnothing$ 是子集”误记成“$\varnothing$ 是任意集合的元素”。

### 知识点：集合与元素

**集合**：集合是由一些对象聚集在一起构成的。构成集合的对象可以是各种类型的事物。

**集合的元素**：集合中的对象叫集合的元素，或成员。

集合中的元素可以具有共同性质，也可以表面上看起来不相干。在集合论中，规定元素之间是彼此相异的，并且是没有次序关系的。

**集合的表示**：通常用大写的英文字母来标记一些集合。集合的元素通常用小写字母，如果 $a$ 是集合 $A$ 的一个元素，可以记为 $a\in A$；如果 $a$ 不是集合 $A$ 的一个元素，可以记为 $a\notin A$。

> **理解关键**：集合由“元素是否属于它”完全决定，元素的书写顺序和重复书写都不改变集合。例如 $\{1,2\}=\{2,1\}=\{1,1,2\}$。

### 知识点：空集与集合的性质

**空集**：不含任何元素的集合称为空集，记为 $\varnothing$。空集可以符号化表示为 $\varnothing=\{x\mid x\neq x\}$。空集 $\varnothing$ 是一切集合的子集。空集是唯一的。

**集合的性质**：

1. 对任何集合 $A$ 都有 $A\subseteq A$。
2. 设 $A,B$ 为集合，$A\subseteq B\land B\subseteq A\Leftrightarrow A=B$。
3. 设 $A,B,C$ 为集合，$A\subseteq B\land B\subseteq C\Rightarrow A\subseteq C$。

> **理解关键**：性质 2 是证明两集合相等的标准方法——互相包含。性质 3 是包含关系的传递性，用于把包含关系串成链。

> **误区**：$\varnothing$ 是任意集合的子集，但 $\varnothing$ 不是任意集合的元素；$\varnothing$ 只是 $\{\varnothing\}$、$\{\varnothing,1\}$ 等显式把 $\varnothing$ 列为元素的集合的成员。

### 同时包含于两个集合的集合个数

集合 $B=\{a,b,c\}$，$C=\{a,b,d\}$，集合 $A$ 满足 $A\subseteq B$，$A\subseteq C$，则集合 $A$ 的个数为（　）？

- A．2
- B．3
- C．4
- D．5

原题标注：C。

> **补充解答**：选 C。$A\subseteq B$ 且 $A\subseteq C$ 等价于 $A\subseteq B\cap C$。而 $B\cap C=\{a,b\}$，所以 $A$ 只能是 $\{a,b\}$ 的子集：$\varnothing$、$\{a\}$、$\{b\}$、$\{a,b\}$，共 $2^2=4$ 个。

> **误区**：不要漏掉 $A=\varnothing$。题目没有说 $A$ 非空；漏掉空集会得到 3 个而误选 B。

### 集合 $S$ 的子集判断（多选题）

设 $S=\{\varnothing,\{1\},\{1,2\}\}$，则有（　）$\subseteq S$。（多选）

- A．$\{\{1,2\}\}$
- B．$\{1,2\}$
- C．$\{\varnothing\}$
- D．$\{2\}$

原题标注：A、C。

> **补充解答**：选 A、C。$S$ 的元素为 $\varnothing,\{1\},\{1,2\}$。A 的唯一元素 $\{1,2\}\in S$，成立；C 的唯一元素 $\varnothing\in S$，故 $\{\varnothing\}\subseteq S$ 成立。B 需要 $1,2\in S$，不成立；D 需要 $2\in S$，不成立。

> **误区**：这是同题面的多选版本，比单选版本多了“$\{\varnothing\}\subseteq S$”这一正确项。判断时只需逐个检查左侧集合的每个元素是否属于 $S$，不要受题型影响。

### 含集合元素的包含关系（多选题）

设集合 $A=\{\{a\},3,4\}$，$B=\{\{a\},3,4,1\}$，$E$ 为全集，则下列命题正确的是（多选）

- A．$A\in B$
- B．$\{a\}\in A$
- C．$\varnothing\subseteq\{\{a\}\}\subseteq A\subseteq B\subseteq E$
- D．$\{\{a\},3,4,1\}\subset B$

原题标注：B、C。

> **补充解答**：选 B、C。$A$ 的元素是 $\{a\},3,4$，所以 $\{a\}\in A$，B 对。A 是一个集合，而 $B$ 的元素是 $\{a\},3,4,1$，其中没有 $A$ 这个对象，A 错。C 中 $\{\{a\}\}$ 的唯一元素 $\{a\}$ 属于 $A$，所以 $\{\{a\}\}\subseteq A$；又 $A$ 的三个元素都在 $B$ 中，且 $1\in B$ 而 $1\notin A$，故 $A\subseteq B$ 为真包含；再加上 $B\subseteq E$ 与 $\varnothing\subseteq\{\{a\}\}$，整条链成立。D 的左边就是 $B$ 本身，不是 $B$ 的真子集，D 错。

> **误区**：这组选项把“元素”与“集合”的层级放在一起考：$\{a\}\in A$、$\{\{a\}\}\subseteq A$、$A\subseteq B$ 是三句不同的话。判断链式包含时，逐段看“左集合的每个元素是否都在右集合里”。

### 知识点：集合间的关系

**集合相等**：设 $A,B$ 为集合，当且仅当它们恰有完全相同的元素时，称 $A$ 与 $B$ 相等，记作 $A=B$。符号化表示为

$$
A=B\Leftrightarrow \forall x\,(x\in A\leftrightarrow x\in B).
$$

**集合包含关系**：设 $A,B$ 为两个集合，如果 $B$ 中的每个元素都是 $A$ 中的元素，则称 $B$ 为 $A$ 的子集合，简称子集。这时也称 $B$ 被 $A$ 包含，或 $A$ 包含 $B$。记作 $B\subseteq A$ 或 $A\supseteq B$。可符号化表示为

$$
B\subseteq A\Leftrightarrow \forall x\,(x\in B\rightarrow x\in A).
$$

如果 $B$ 不被 $A$ 包含，则记作 $B\not\subseteq A$。

**集合真包含关系**：设 $A,B$ 为集合，如果 $B\subseteq A$ 且 $B\neq A$（即集合 $B$ 的每一个元素都属于 $A$，但集合 $A$ 中至少有一个元素不属于 $B$），则称 $B$ 是 $A$ 的真子集。这时也称 $B$ 被 $A$ 真包含，或 $A$ 真包含 $B$。记作 $A\supset B$，亦即 $B\subset A$。可符号化表示为

$$
B\subset A\Leftrightarrow \forall x\,(x\in B\rightarrow x\in A)\land \exists x\,(x\in A\land x\notin B).
$$

> **理解关键**：$\subseteq$ 允许两边相等，$\subset$ 要求至少多出一个元素。证明 $A=B$ 常拆成 $A\subseteq B$ 与 $B\subseteq A$；证明 $B\subset A$ 则先证 $B\subseteq A$，再在 $A$ 中找出一个不属于 $B$ 的元素。

### 知识点：集合的并、交运算

**集合的并运算**：设 $A，B$ 为集合，由 $A$ 和 $B$ 的所有元素组成的集合称为 $A$ 与 $B$ 的并集，可表示为：

$$
A\cup B=\{x\mid x\in A\vee x\in B\}.
$$

**集合的交运算**：设 $A，B$ 为集合，由同时属于集合 $A$ 和集合 $B$ 的元素组成的集合，称为集合 $A$ 与集合 $B$ 的交集，可符号化表示为：

$$
A\cap B=\{x\mid x\in A\wedge x\in B\}.
$$

> **理解关键**：并集看“属于 $A$ 或属于 $B$”（至少属于一个），交集看“属于 $A$ 且属于 $B$”（同时属于两个）。原课件用文氏图表示：$A\cup B$ 涂满两个圆，$A\cap B$ 只涂中间重叠的叶形区域；五种运算的区域对照见下文配图。

### 知识点：集合的差、补运算

**集合的差运算**：设 $A，B$ 为任意二个集合，由属于 $A$ 但不属于 $B$ 的元素构成的集合，称为 $A$ 和 $B$ 的差，又称为集合 $B$ 对于 $A$ 的补集或相对补集，记为 $A-B$。可符号化表示为：

$$
A-B=\{x\mid x\in A\wedge x\notin B\}.
$$

**集合的补运算**：设 $E$ 为全集，$A\subseteq E$，则称 $E$ 和 $A$ 的差集为 $A$ 的补集或绝对补集，记作 $\sim A$，即：

$$
\sim A=E-A=\{x\mid x\in E\wedge x\notin A\}.
$$

或：

$$
\sim A=E-A=\{x\mid x\notin A\}.
$$

$$
\sim E=\varnothing,\quad \sim\varnothing=E,\quad \sim(\sim A)=A,
$$

$$
A\cap\sim A=\varnothing,\quad A\cup\sim A=E.
$$

> **理解关键**：差集 $A-B$ 从 $A$ 中挖去属于 $B$ 的部分，结果一定包含于 $A$；补集 $\sim A$ 必须先有全集 $E$，结果依赖 $E$ 的范围。原课件的两幅文氏图分别涂出“$A$ 内、$B$ 外”和“$A$ 外、$E$ 内”。

> **误区**：$A-B$ 与 $B-A$ 一般不相等；当 $A,B$ 没有包含关系时两者都非空且不同。$\sim A$ 不是 $A-B$，而是 $E-A$，因为全集不同结果就不同。

### 知识点：集合的对称差运算

**集合的对称差运算**：设 $A，B$ 为集合，由属于 $A$ 而不属于 $B$ 的所有元素和属于 $B$ 而不属于 $A$ 的所有元素组成的集合，称为集合 $A$ 与 $B$ 的对称差，记为 $A\oplus B$。可符号化表示为：

$$
A\oplus B=\{x\mid (x\in A\wedge x\notin B)\vee(x\in B\wedge x\notin A)\}.
$$

$$
A\oplus B=(A-B)\cup(B-A)
$$

$$
=(A\cap\sim B)\cup(B\cap\sim A).
$$

> **理解关键**：$x\in A\oplus B$ 当且仅当 $x$ 恰好属于 $A,B$ 中的一个。因此 $A\oplus B$ 是“只在一个集合里”的全部元素，重叠部分和两个都不属于的部分都不涂。原课件的文氏图把两个“月牙”涂色，中间重叠处留白。

![文氏图：全集 E 中两圆 A、B 依次展示并集、交集、差集 A−B、补集 ~A、对称差 A⊕B 与图例，金色为结果区域](/images/dm23-sets-venn-v2.svg)

*图：并、交、差、补、对称差各自由哪些区域构成，金色为结果区域。$A-B$ 只保留属于 $A$ 且不属于 $B$ 的部分；$A\oplus B$ 是两弯月之和；$\sim A$ 取全集 $E$ 中所有不属于 $A$ 的元素。*

### 幂集的元素个数

若集合 $A$ 的元素个数为 $10$，则其幂集的元素个数为（　）

- A．1024
- B．310
- C．100
- D．1

原题标注：A。

> **补充解答**：选 A。$|A|=n$ 时，每个元素都有“选入子集／不选入子集”两种可能，且各元素的选择相互独立，因此子集共有 $2^n$ 个。这里 $n=10$，故 $|P(A)|=2^{10}=1024$。

> **误区**：幂集的元素是子集，不是原集合的元素；$10$ 元集本身只有 $10$ 个元素，但它的幂集有 $1024$ 个元素。B、C 是把元素个数与 $2^n$ 混淆的干扰项。

### 知识点：幂集

设 $A$ 为集合，把 $A$ 的全体子集构成的集合叫做 $A$ 的幂集，记作 $P(A)$（或 $2^A$），符号化表示为

$$
P(A)=\{x\mid x\subseteq A\}.
$$

若 $A$ 是 $n$ 元集，则 $P(A)$ 有 $2^n$ 个元素。

> **理解关键**：$P(A)$ 的成员是 $A$ 的子集，所以 $\varnothing\in P(A)$ 且 $A\in P(A)$；而 $A$ 的元素 $a$ 满足 $a\in A$，一般 $a\notin P(A)$（除非恰好有 $a\subseteq A$）。计算 $P(A)$ 时可从空集开始，按子集大小 $0,1,\ldots,n$ 枚举，共 $C_n^0+C_n^1+\cdots+C_n^n=2^n$ 个。

### 知识点：集合的直积（笛卡尔积）

设 $A，B$ 为集合，取 $A$ 中的元素作为第一元素，取 $B$ 中的元素做为第二元素构成有序对，所有这样的有序对组成的集合，称为 $A$ 和 $B$ 的笛卡儿积（直积），表示为 $A\times B$。于是

$$
A\times B=\{\langle x,y\rangle\mid x\in A\wedge y\in B\}.
$$

> **理解关键**：有序对 $\langle x,y\rangle$ 讲究顺序，$\langle x,y\rangle\neq\langle y,x\rangle$（当 $x\neq y$）。因此在一般情况下 $A\times B\neq B\times A$。若 $|A|=n$，$|B|=m$，则 $|A\times B|=nm$。

### 笛卡尔积等式的成立判断（多选题）

下列各式中成立的是（　）？（多选）

- A．$(A\cap B)\times(C\cap D)=(A\times C)\cap(B\times D)$
- B．$(A\cup B)\times(C\cup D)=(A\times C)\cup(B\times D)$
- C．$A\times(B\cup C)=(A\times B)\cup(A\times C)$
- D．$(A\cap B)\times C=(A\times C)\cap(B\times C)$

原题标注：A、C、D。

> **补充解答**：选 A、C、D。判断两个集合相等，任取一个有序对看它是否属于左右两边。
>
> A：$\langle x,y\rangle\in(A\cap B)\times(C\cap D)$ 当且仅当 $x\in A\cap B$ 且 $y\in C\cap D$，即 $x\in A,B$ 且 $y\in C,D$，这恰好等价于 $\langle x,y\rangle\in A\times C$ 且 $\langle x,y\rangle\in B\times D$，所以相等。
>
> C：$\langle x,y\rangle\in A\times(B\cup C)$ 当且仅当 $x\in A$ 且 ($y\in B$ 或 $y\in C$)，等价于 ($\langle x,y\rangle\in A\times B$) 或 ($\langle x,y\rangle\in A\times C$)，是左分配律。
>
> D：与 A 同理，$\langle x,y\rangle$ 同时属于 $A\times C$ 和 $B\times C$ 当且仅当 $x\in A\cap B$ 且 $y\in C$。
>
> B 不成立。反例：取 $A=C=\{1\}$，$B=D=\{2\}$。则 $1\in A\cup B$，$2\in C\cup D$，所以 $\langle1,2\rangle\in(A\cup B)\times(C\cup D)$；但 $A\times C=\{\langle1,1\rangle\}$，$B\times D=\{\langle2,2\rangle\}$，两者都不含 $\langle1,2\rangle$。正确的展开应保留四个交叉项：
>
> $$
> (A\cup B)\times(C\cup D)=(A\times C)\cup(A\times D)\cup(B\times C)\cup(B\times D).
> $$

> **误区**：分配律对“叉乘的一边是并”成立，但两边同时取并时不能只留下 $A\times C$ 与 $B\times D$，漏掉的 $A\times D$、$B\times C$ 正是反例的来源。

### 知识点：集合直积的分配律

设 $A，B，C$ 为任意集合，则

$$
A\times(B\cup C)=(A\times B)\cup(A\times C),
$$

$$
A\times(B\cap C)=(A\times B)\cap(A\times C),
$$

$$
(A\cup B)\times C=(A\times C)\cup(B\times C),
$$

$$
(A\cap B)\times C=(A\times C)\cap(B\times C).
$$

> **理解关键**：这些等式都是把“有序对的第二（或第一）坐标属于并/交”展开成“有序对分别属于两个直积的并/交”。记忆时抓住：并、交对 $\times$ 的分配都成立，但交叉并集必须四项齐全，不能合并成两项。

## 关系与函数

### 笛卡尔积等式中的不成立项

下列各式中不成立的是（　）？

- A．$(A\cap B)\times(C\cap D)=(A\times C)\cap(B\times D)$
- B．$(A\cup B)\times(C\cup D)=(A\times C)\cup(B\times D)$
- C．$A\times(B\cup C)=(A\times B)\cup(A\times C)$
- D．$(A\cap B)\times C=(A\times C)\cap(B\times C)$

原题标注：B。

> **补充解答**：选 B。A、C、D 都是直积对交、并的分配律，可逐对验证：$\langle x,y\rangle$ 属于左边当且仅当它的两个坐标分别满足对应条件，正好等价于属于右边。B 漏掉了交叉项：取 $A=C=\{1\}$、$B=D=\{2\}$，则 $\langle1,2\rangle\in(A\cup B)\times(C\cup D)$，但 $\langle1,2\rangle$ 不属于 $A\times C=\{\langle1,1\rangle\}$ 也不属于 $B\times D=\{\langle2,2\rangle\}$，所以 B 不成立。正确展开是
>
> $$
> (A\cup B)\times(C\cup D)=(A\times C)\cup(A\times D)\cup(B\times C)\cup(B\times D).
> $$

> **误区**：本题问“不成立”，与多选版“成立的是”方向相反；同一组选项在两种问法下答案互为补集（成立的恰为 A、C、D）。

### $n$ 元集合上的二元关系个数

设 $X$ 为集合，$|X|=n$，在 $X$ 上有（　）种不同的关系？

- A．$n^2$
- B．$2^n$
- C．$2^{2n}$
- D．$2^{n^2}$

原题标注：D。

> **补充解答**：选 D。$X$ 上的二元关系是 $X\times X$ 的子集，而 $|X\times X|=n^2$，所以 $X\times X$ 有 $2^{n^2}$ 个不同的子集，即 $X$ 上有 $2^{n^2}$ 个不同的二元关系。

> **误区**：$n^2$ 是 $X\times X$ 中元素（有序对）的个数，不是关系个数；$2^n$ 是 $X$ 的子集个数。关系是“有序对的集合”，计数时先数有序对再用子集个数公式。

### 父亲、母亲关系与复合关系 $S^{-1}\circ R$

设 $R$ 和 $S$ 是 $P$ 上的关系，$P$ 是所有人的集合，$R=\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的父亲}\}$，$S=\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的母亲}\}$，则 $S^{-1}\circ R$ 表示关系（　）。

- A．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的丈夫}\}$
- B．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的孙子或孙女}\}$
- C．$\varnothing$
- D．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的祖父或祖母}\}$

原题标注：A。

> **补充解答**：选 A。按复合定义，$S^{-1}\circ R$ 表示先作用 $R$ 再作用 $S^{-1}$：
>
> $$
> \langle x,z\rangle\in S^{-1}\circ R\iff \exists y\in P,\ \langle x,y\rangle\in R\ \text{且}\ \langle y,z\rangle\in S^{-1}.
> $$
>
> $\langle x,y\rangle\in R$ 表示 $x$ 是 $y$ 的父亲；$\langle y,z\rangle\in S^{-1}$ 等价于 $\langle z,y\rangle\in S$，即 $z$ 是 $y$ 的母亲。于是 $x$ 是 $y$ 的父亲、$z$ 是 $y$ 的母亲，$x$ 与 $z$ 是 $y$ 的父母，按课件把共同孩子的父母视为夫妻的约定选 A。只凭关系定义可推出两人有共同的孩子，婚姻关系还需额外假设。B、D 把“隔代”与“同代”混淆，C 忽略了满足条件的人确实存在。

> **误区**：$\langle y,z\rangle\in S^{-1}$ 要把顺序翻回来读成“$z$ 是 $y$ 的母亲”；复合关系 $S^{-1}\circ R$ 的自变量先经过右边的 $R$。

### 关系的平方 $R^2$

设集合 $A=\{a,b,c,d\}$，$R$ 为 $A$ 上的关系，$R=\{\{a,a\},\{a,b\},\{b,d\},\{c,d\}\}$，$R^2$ 为（　）？

- A．$\{\{a,a\},\{a,b\},\{b,d\},\{c,d\}\}$
- B．$\{\{a,a\},\{a,b\},\{b,d\},\{a,d\}\}$
- C．$\{\{a,a\},\{a,b\},\{a,d\}\}$
- D．$\{\{a,d\},\{b,c\},\{b,d\}\}$

原题标注：C。

> **补充解答**：选 C。原题用 $\{a,a\}$ 的写法表示有序对，按有序对 $\langle a,a\rangle,\langle a,b\rangle,\langle b,d\rangle,\langle c,d\rangle$ 理解。$R^2=R\circ R$，元素是“走两步”的有序对：
>
> - $\langle a,a\rangle\in R$ 且 $\langle a,a\rangle\in R$，得到 $\langle a,a\rangle$；
> - $\langle a,a\rangle\in R$ 且 $\langle a,b\rangle\in R$，得到 $\langle a,b\rangle$；
> - $\langle a,b\rangle\in R$ 且 $\langle b,d\rangle\in R$，得到 $\langle a,d\rangle$；
> - 以 $d$ 为第一分量的有序对不在 $R$ 中，所以 $\langle b,d\rangle$ 与 $\langle c,d\rangle$ 都无法继续走第二步。
>
> 所以 $R^2=\{\langle a,a\rangle,\langle a,b\rangle,\langle a,d\rangle\}$，即 C。

> **误区**：$R^2$ 不是把 $R$ 中每个有序对“各坐标平方”，也不是 $R$ 本身；必须找中间点 $y$，把 $\langle x,y\rangle$ 与 $\langle y,z\rangle$ 接成 $\langle x,z\rangle$。A 原样照抄 $R$，B 多保留了无法延伸的 $\langle b,d\rangle$。

### 关系复合运算的恒等式

设 $R、S、P$ 是任意二元关系，下列集合关系式成立的是（　）？（多选）

- A．$R\circ S=S\circ R$
- B．$P\circ(R\circ S)=(P\circ R)\circ S$
- C．$R\circ(S\cup P)=(R\circ S)\cup(R\circ P)$
- D．$R\circ(S\cap P)=(R\circ S)\cap(R\circ P)$

原题标注：B、C。

> **补充解答**：选 B、C。
>
> B 是复合的结合律：$\langle x,z\rangle\in P\circ(R\circ S)$ 当且仅当存在 $y,w$ 使 $x$ 经 $S$ 到 $w$、经 $R$ 到 $y$、经 $P$ 到 $z$，这与先算 $P\circ R$ 再与 $S$ 复合完全一致。
>
> C 是复合对“右边关系的并”的分配律：$\langle x,z\rangle\in R\circ(S\cup P)$ 当且仅当存在 $y$ 使 $\langle x,y\rangle\in S\cup P$ 且 $\langle y,z\rangle\in R$，也就是 $\langle x,z\rangle$ 属于 $R\circ S$ 或 $R\circ P$。
>
> A 一般不成立，复合不满足交换律：取 $R=\{\langle1,2\rangle\}$，$S=\{\langle2,3\rangle\}$，则 $S\circ R=\{\langle1,3\rangle\}$，而 $R\circ S=\varnothing$（从 $2$ 出发不能先用 $S$ 再用 $R$）。D 一般不成立，只保证 $R\circ(S\cap P)\subseteq(R\circ S)\cap(R\circ P)$：取 $R=\{\langle2,4\rangle,\langle3,4\rangle\}$，$S=\{\langle1,2\rangle\}$，$P=\{\langle1,3\rangle\}$，则 $S\cap P=\varnothing$，左边为 $\varnothing$；但 $\langle1,4\rangle$ 同时属于 $R\circ S$ 与 $R\circ P$，右边非空。

> **误区**：复合满足结合律，对并满足两条分配律，对交只有包含关系；不要把它和集合运算的分配律混为一谈。

### 由 $x+y=10$ 定义的关系的性质

设集合 $A=\{1,2,\ldots,10\}$ 上的关系 $R=\{\langle x,y\rangle\mid x+y=10,x\in A,y\in A\}$ 具有下列哪些性质？（　）

- A．反自反
- B．对称性
- C．反对称性
- D．传递性

原题标注：B。（原题为单选题，虽然问“哪些性质”。）

> **补充解答**：选 B。写出 $R$ 的全部元素：
>
> $$
> R=\{\langle1,9\rangle,\langle2,8\rangle,\langle3,7\rangle,\langle4,6\rangle,\langle5,5\rangle,\langle6,4\rangle,\langle7,3\rangle,\langle8,2\rangle,\langle9,1\rangle\}.
> $$
>
> 因为 $\langle5,5\rangle\in R$，所以不是反自反；若 $x+y=10$ 则 $y+x=10$，每个有序对的反向都在 $R$ 中，故对称；由 $\langle1,9\rangle,\langle9,1\rangle\in R$ 且 $1\neq9$ 知不是反对称；由 $\langle1,9\rangle,\langle9,1\rangle\in R$ 但 $\langle1,1\rangle\notin R$ 知不传递。因此只有 B。

> **误区**：$x+y=10$ 有整数解 $x=5$，所以出现了自环 $\langle5,5\rangle$，这直接排除反自反；若把条件改为 $x+y=7$（见后文），自环消失，结论会变成“反自反且对称”。

### 关系运算对自反、对称、传递性的保持

设 $R$ 和 $S$ 是集合 $A$ 上的关系，则下列说法正确的是（　）？

- A．若 $R$ 和 $S$ 是自反的，则 $R\circ S$ 是自反的
- B．若 $R$ 和 $S$ 是反自反的，则 $R\circ S$ 是反自反的
- C．若 $R$ 和 $S$ 是对称的，则 $R\circ S$ 是对称的
- D．若 $R$ 和 $S$ 是传递的，则 $R\circ S$ 是传递的

原题标注：A。

> **补充解答**：选 A。对任意 $x\in A$，由 $R,S$ 自反得 $\langle x,x\rangle\in R$ 且 $\langle x,x\rangle\in S$，以 $x$ 为中间点即得 $\langle x,x\rangle\in R\circ S$，所以 $R\circ S$ 自反。
>
> B 错：取 $A=\{1,2\}$，$R=S=\{\langle1,2\rangle,\langle2,1\rangle\}$，两者都反自反，但 $R\circ S$ 含 $\langle1,1\rangle,\langle2,2\rangle$。C 错：取 $R=\{\langle1,2\rangle,\langle2,1\rangle\}$，$S=\{\langle2,3\rangle,\langle3,2\rangle\}$，两者对称，但 $S\circ R=\{\langle1,3\rangle\}$ 不对称（缺 $\langle3,1\rangle$）。D 错：取 $R=\{\langle4,2\rangle,\langle5,3\rangle\}$，$S=\{\langle1,4\rangle,\langle2,5\rangle\}$，两者都是匹配、因而传递，但 $R\circ S=\{\langle1,2\rangle,\langle2,3\rangle\}$ 不含 $\langle1,3\rangle$，不传递。

> **误区**：自反性最容易通过，因为可以用同一个点 $x$ 作中间点；反自反、对称、传递在复合后均可能被破坏，判断时优先构造小反例或从“任意 $x$”直接证明。

### 自反关系交、并、差中的自反关系个数

若 $R_1$ 和 $R_2$ 是 $A$ 上的自反关系，则 $R_1\cap R_2$，$R_1\cup R_2$，$R_1-R_2$ 中自反关系有（　）个？

- A．0
- B．1
- C．2
- D．3

原题标注：C。

> **补充解答**：选 C。对任意 $x\in A$，由 $R_1,R_2$ 自反知 $\langle x,x\rangle\in R_1$ 且 $\langle x,x\rangle\in R_2$。因此 $\langle x,x\rangle\in R_1\cap R_2$ 且 $\langle x,x\rangle\in R_1\cup R_2$，所以交集和并集都自反。而对 $R_1-R_2$，每个 $\langle x,x\rangle$ 都已属于 $R_2$，被差运算删去，故 $\langle x,x\rangle\notin R_1-R_2$（$A$ 非空时），$R_1-R_2$ 不自反。自反的共有 2 个。

> **误区**：交集、并集保持自反，差集不保持；不要以为“$R_1$ 自反所以 $R_1-R_2$ 也自反”。对比后文“对称关系交、并、差中的对称关系个数”：对称性在差运算下保持，而自反性不保持。

### 自反闭包的保持性质（$A=\{1,2,3\}$）

设集合 $A=\{1,2,3\}$ 上的关系 $R=\{\langle1,1\rangle,\langle1,2\rangle,\langle1,3\rangle,\langle3,3\rangle\}$，则 $R$ 的自反闭包具备下列哪些性质？（多选）

- A．自反性
- B．对称性
- C．反对称性
- D．传递性

原题标注：A、C、D。

> **补充解答**：选 A、C、D。先求自反闭包：
>
> $$
> r(R)=R\cup I_A=\{\langle1,1\rangle,\langle2,2\rangle,\langle3,3\rangle,\langle1,2\rangle,\langle1,3\rangle\}.
> $$
>
> 自反性由构造保证。对称性不成立：$\langle1,2\rangle\in r(R)$ 但 $\langle2,1\rangle\notin r(R)$。反对称性成立：非对角线上的有序对只有 $\langle1,2\rangle,\langle1,3\rangle$，反向对均不在 $r(R)$ 中。传递性成立：可能接续的链只有 $\langle1,2\rangle$ 后接 $\langle2,2\rangle$ 得 $\langle1,2\rangle$、$\langle1,3\rangle$ 后接 $\langle3,3\rangle$ 得 $\langle1,3\rangle$，端点对都在；$\langle1,1\rangle$ 与其他对相接也封闭。因此 A、C、D。

> **误区**：自反闭包只补对角线元素，不会补 $\langle2,1\rangle$ 这样的反向对，所以它不能把原本不对称的关系变成对称；求完闭包后要重新逐条验性质。

### 传递关系的判断（$A=\{1,2,3,4\}$）

设集合 $A=\{1,2,3,4\}$，下列哪些关系是可传递的？（多选）

- A．$R=\{\langle1,1\rangle\}$
- B．$R=\{\langle1,2\rangle,\langle2,2\rangle\}$
- C．$R=\{\langle1,2\rangle,\langle2,3\rangle,\langle1,3\rangle,\langle2,1\rangle\}$
- D．$R=\{\langle1,2\rangle,\langle4,3\rangle,\langle2,2\rangle,\langle2,1\rangle,\langle3,1\rangle\}$

原题标注：A、B。

> **补充解答**：选 A、B。传递性要求：只要 $\langle x,y\rangle,\langle y,z\rangle$ 同时在 $R$ 中，就必须有 $\langle x,z\rangle\in R$；若根本找不到这样的接续链，则自动传递。
>
> A 只有自环 $\langle1,1\rangle$，与自身接续仍得 $\langle1,1\rangle$，传递。B 中 $\langle1,2\rangle$ 与 $\langle2,2\rangle$ 接续得 $\langle1,2\rangle$ 已在 $R$ 中，$\langle2,2\rangle$ 与自身接续仍得 $\langle2,2\rangle$，传递。
>
> C 不传递：$\langle2,1\rangle,\langle1,2\rangle\in R$，但 $\langle2,2\rangle\notin R$（同时 $\langle1,2\rangle,\langle2,1\rangle$ 接续需要 $\langle1,1\rangle$，也缺）。
>
> D 不传递：$\langle1,2\rangle,\langle2,1\rangle\in R$，但 $\langle1,1\rangle\notin R$；另外 $\langle4,3\rangle,\langle3,1\rangle$ 接续需要 $\langle4,1\rangle$，也缺。

> **误区**：验证传递性要检查每一对可接续的有序对，不能只看其中一两条；发现一条链缺少端点对即可否定。

### $S$ 是 $R$ 的哪种闭包（单选题）

设集合 $A=\{1,2,3,4\}$ 上的二元关系 $R=\{\langle1,1\rangle,\langle2,2\rangle,\langle2,3\rangle,\langle4,4\rangle\}$，$S=\{\langle1,1\rangle,\langle2,2\rangle,\langle2,3\rangle,\langle3,2\rangle,\langle4,4\rangle\}$，则 $S$ 是 $R$ 的（　）闭包。

- A．自反
- B．传递
- C．对称
- D．以上都不是

原题标注：C。

> **补充解答**：选 C。对称闭包 $s(R)=R\cup R^{-1}$。$R^{-1}=\{\langle1,1\rangle,\langle2,2\rangle,\langle3,2\rangle,\langle4,4\rangle\}$，与 $R$ 合并恰得 $S$。自反闭包应为 $R\cup I_A$，还缺 $\langle3,3\rangle$，故不是自反闭包；$R$ 本身已传递（$\langle2,3\rangle$ 后没有以 $3$ 开头的对），所以 $t(R)=R\neq S$；既然 $S$ 确实是对称闭包，D 也不选。

> **误区**：求闭包时对照定义找“最少要补哪些对”。对称闭包只补反向对 $\langle3,2\rangle$，不会顺手补 $\langle3,3\rangle$。

### $\{1,2,3\}$ 上的等价关系个数

设 $S=\{1,2,3\}$，则 $S$ 上不同的等价关系有（　）个？

- A．1
- B．3
- C．5
- D．无数个

原题标注：C。

> **补充解答**：选 C。等价关系与集合的划分一一对应。$\{1,2,3\}$ 的划分共有 5 个：
>
> 1. $\{\{1,2,3\}\}$，对应全域关系；
> 2. $\{\{1,2\},\{3\}\}$；
> 3. $\{\{1,3\},\{2\}\}$；
> 4. $\{\{1\},\{2,3\}\}$；
> 5. $\{\{1\},\{2\},\{3\}\}$，对应恒等关系。
>
> 每个划分 $A_1,\ldots,A_m$ 定义等价关系 $R=\bigcup_{i=1}^m A_i\times A_i$，反之等价关系 $R$ 的商集 $A/R$ 就是划分，因此恰好 5 个。

> **误区**：数的是划分的个数而不是等价类的个数；不要漏掉“全部在一个类”和“全是单点类”这两个极端划分。

### 由关系矩阵判断偏序关系

由下列矩阵表示的关系，（　）是偏序关系？

- A．$\begin{pmatrix}1&0&1&1\\0&1&1&0\\0&0&1&1\\0&1&0&1\end{pmatrix}$
- B．$\begin{pmatrix}1&0&1\\1&1&1\\0&0&1\end{pmatrix}$
- C．$\begin{pmatrix}1&0&1\\0&1&0\\1&0&1\end{pmatrix}$
- D．$\begin{pmatrix}1&0&1&0\\0&1&1&0\\1&0&1&1\\1&1&0&1\end{pmatrix}$

原题标注：B。

> **补充解答**：选 B。偏序关系必须同时满足自反、反对称、传递；矩阵上分别看主对角线全为 1、关于主对角线对称的两个非对角元不同时为 1、以及“$m_{ij}=1$ 且 $m_{jk}=1\Rightarrow m_{ik}=1$”。
>
> B：主对角线全为 1，自反；非对角线上 $m_{13}=1$ 而 $m_{31}=0$，$m_{21}=1$ 而 $m_{12}=0$，$m_{23}=1$ 而 $m_{32}=0$，故反对称；非平凡的接续链只有 $\langle2,1\rangle,\langle1,3\rangle\Rightarrow\langle2,3\rangle$（已在），其余含自环的接续自动成立，故传递。B 是偏序。
>
> A：主对角线全为 1，但 $m_{42}=1$ 且 $m_{23}=1$，而 $m_{43}=0$，不传递；C 中 $m_{13}=m_{31}=1$ 且 $1\neq3$，不反对称；D 中 $m_{13}=m_{31}=1$，不反对称。

> **补充说明**：关系矩阵的行、列均按 $1,2,3,4$（或 $1,2,3$）编号，$m_{ij}=1$ 表示 $\langle i,j\rangle$ 属于该关系。

> **误区**：偏序是“自反 + 反对称 + 传递”，不是“对称”；矩阵法中先看对角线（自反），再看每一对对称位置的 1 是否冲突（反对称），最后查接续链（传递）。

### $\{1,2,3\}$ 上的偏序关系判断

设集合 $A=\{1,2,3\}$，下列关系 $R$ 中哪些是偏序关系？（多选）

- A．$\{\langle1,1\rangle,\langle2,2\rangle,\langle3,3\rangle\}$
- B．$\{\langle1,1\rangle,\langle2,2\rangle,\langle3,3\rangle,\langle3,2\rangle,\langle2,3\rangle\}$
- C．$\{\langle1,1\rangle,\langle2,2\rangle,\langle3,3\rangle,\langle1,3\rangle\}$
- D．$\{\langle1,1\rangle,\langle2,2\rangle,\langle3,3\rangle,\langle1,2\rangle,\langle2,1\rangle,\langle1,3\rangle,\langle3,1\rangle,\langle3,2\rangle,\langle2,3\rangle\}$

原题标注：A、C。

> **补充解答**：选 A、C。
>
> A 是恒等关系 $I_A$，自反、反对称、传递，是最细的偏序（任意两个不同元素都不可比）。
>
> B 同时含有 $\langle3,2\rangle$ 与 $\langle2,3\rangle$ 而 $2\neq3$，不反对称。
>
> C 只比 $I_A$ 多出 $\langle1,3\rangle$：自反；反对称（$\langle3,1\rangle$ 不在）；传递（没有可接续的非平凡链，$\langle1,3\rangle$ 之后无 $\langle3,z\rangle$ 除 $\langle3,3\rangle$ 外），所以是偏序。
>
> D 包含全部 9 个有序对，即全域关系 $A\times A$，其中 $\langle1,2\rangle,\langle2,1\rangle$ 同时存在，不反对称，不是偏序。

> **误区**：偏序不要求任意两个元素可比（A、C 都有不可比的元素对）；偏序也不要求对称性，恰恰不允许不同元素之间出现非平凡的双向对。

### 双射函数的判断

下列函数，哪一个是双射？

- A．$f:R\to R,\ f(x)=x^2+2$
- B．$f:N\to N,\ f(x)=x\bmod 3$
- C．$f:N\to\{0,1\},\ f(x)=x\bmod 2$
- D．$f:R\to R,\ f(x)=2x-5$

原题标注：D。

> **补充解答**：选 D。
>
> A：$f(1)=f(-1)=3$，不是单射；且值域为 $[2,+\infty)$，不覆盖 $R$，也不是满射。
>
> B：$f(0)=f(3)=0$，不是单射；值域为 $\{0,1,2\}$，不覆盖陪域 $N$，也不满射。
>
> C：$f(0)=f(2)=0$，不是单射；它到 $\{0,1\}$ 确实是满射，但既非单射，因此不是双射。
>
> D：若 $2x-5=2y-5$ 则 $x=y$，单射；对任意 $y\in R$，取 $x=\dfrac{y+5}{2}\in R$ 得 $f(x)=y$，满射。所以 $f$ 是双射。

> **误区**：双射要同时看单射和满射，且满射与陪域有关；C 的问题是定义域 $N$ 上不同元素映射到同一值，不是陪域太小。

**考试题型卷变式**　选项 C 换成 $f:R\to R,\ f(x)=\dfrac{1}{x+10}$，其余三项相同。原题仍标注 D。

> **补充解答**　$x=-10$ 时分母为 $0$，表达式无定义，因此它甚至不是从 $R$ 到 $R$ 的处处有定义的函数；即使把定义域缩小为 $R\setminus\{-10\}$，$\dfrac{1}{x+10}\neq0$ 对任意 $x$ 成立，$0\in R$ 没有原像，仍不是满射，更不是双射。

> **误区**：判断函数先看“定义域中每个 $x$ 是否都有唯一像”，再看单射、满射；分式函数要排查分母为零的点。

### 逆映射等式的不成立项

$f:A\to A$ 是双射，$f^{-1}:A\to A$ 是 $f:A\to A$ 的逆映射，$a\in A$，$f(a)=b$，下面不成立的式子为（　）

- A．$f^{-1}(f(a))=a$
- B．$f(f^{-1}(b))=b$
- C．$f(f^{-1}(a))=f^{-1}(f(a))$
- D．$f(f^{-1}(a))\neq f^{-1}(f(a))$

原题标注：D。

> **补充解答**：选 D。双射的逆映射在两侧都满足恒等：对任意 $x\in A$，$f^{-1}(f(x))=x$ 且 $f(f^{-1}(x))=x$。于是 A 成立；因 $b=f(a)\in A$，B 成立；C 两边都等于 $a$，成立；D 断言两者不等，与 C 相反，不成立。

> **误区**：在 $f:A\to A$ 的双射情形，$f\circ f^{-1}$ 与 $f^{-1}\circ f$ 都等于 $A$ 上的恒等映射，所以它们相等。只有定义域、陪域不同的复合等式才需要小心区分作用范围。

### 知识点：反函数

设集合 $A$ 和 $B$，函数 $f:A\to B$ 是一个双射函数，则称 $f$ 的逆关系叫做 $f$ 的反函数（逆映射），记做 $f^{-1}$，称 $f$ 是可逆的。如果函数 $f$ 是从 $A$ 到 $B$ 的双射函数，则 $f^{-1}$ 是从 $B$ 到 $A$ 的双射函数。若 $f:A\to B$ 是双射函数，则 $(f^{-1})^{-1}=f$。若 $f:A\to B$，$g:B\to C$ 均为双射函数，则 $(g\circ f)^{-1}=f^{-1}\circ g^{-1}$。

> **理解关键**：只有双射才可逆。求逆映射时把原映射中的每个有序对 $\langle x,y\rangle$ 换成 $\langle y,x\rangle$；复合的逆要把顺序倒过来：$(g\circ f)^{-1}=f^{-1}\circ g^{-1}$，因为先用 $g^{-1}$ 还原 $g$ 的输出，再用 $f^{-1}$ 还原 $f$ 的输入。

> **误区**：$(g\circ f)^{-1}\neq g^{-1}\circ f^{-1}$（一般甚至无法复合）；而且 $f^{-1}$ 的定义域是 $f$ 的陪域 $B$，值域是 $f$ 的定义域 $A$，方向与 $f$ 相反。

### 对称关系交、并、差中的对称关系个数

若 $R_1$ 和 $R_2$ 是 $A$ 上的对称关系，则 $R_1\cap R_2$，$R_1\cup R_2$，$R_1-R_2$ 中对称关系有（　）个？

- A．0
- B．1
- C．2
- D．3

原题标注：D。

> **补充解答**：选 D。
>
> 交集：若 $\langle x,y\rangle\in R_1\cap R_2$，则 $\langle x,y\rangle\in R_1$ 且 $\langle x,y\rangle\in R_2$，由两者对称得 $\langle y,x\rangle\in R_1$ 且 $\langle y,x\rangle\in R_2$，所以 $\langle y,x\rangle\in R_1\cap R_2$。
>
> 并集：若 $\langle x,y\rangle\in R_1\cup R_2$，不妨设它在 $R_1$ 中，由 $R_1$ 对称得 $\langle y,x\rangle\in R_1\subseteq R_1\cup R_2$；在 $R_2$ 中同理。
>
> 差集：若 $\langle x,y\rangle\in R_1-R_2$，则 $\langle x,y\rangle\in R_1$ 且 $\langle x,y\rangle\notin R_2$。由 $R_1$ 对称得 $\langle y,x\rangle\in R_1$；若 $\langle y,x\rangle\in R_2$，再由 $R_2$ 对称会得 $\langle x,y\rangle\in R_2$，矛盾。所以 $\langle y,x\rangle\in R_1-R_2$，差集也对称。
>
> 因此三个都对称，共 3 个。

> **误区**：与“自反”对比——自反关系的差 $R_1-R_2$ 会把所有对角线对删掉而不自反；对称关系没有这个障碍，差运算仍保持对称。

### 知识点：关系的自反性与对称性

**自反性**：设 $R$ 是集合 $A$ 上的一个关系，如果对 $A$ 中的每一个元素 $x$，均有 $\langle x,x\rangle\in R$，则称 $R$ 是自反关系，即

$$
R\text{是自反的}\Leftrightarrow \forall x\,(x\in A\rightarrow\langle x,x\rangle\in R).
$$

**对称关系**：设 $R$ 是 $A$ 上的一个关系，如果对 $A$ 中的元素 $x$ 和 $y$，如有 $\langle x,y\rangle\in R$，必有 $\langle y,x\rangle\in R$，则称 $R$ 是对称关系，即

$$
R\text{是对称的}\Leftrightarrow \forall x\forall y\,(x\in A\land y\in A\land\langle x,y\rangle\in R\rightarrow\langle y,x\rangle\in R).
$$

> **理解关键**：自反性只看对角线 $\langle x,x\rangle$ 是否全部出现；对称性只看每一对非对角线有序对是否成对出现。二者相互独立：恒等关系既自反又对称，$\{\langle1,2\rangle,\langle2,1\rangle\}$ 对称但不自反。

### 知识点：关系性质的保持

设 $R、S$ 是集合 $A$ 上的二元关系，则：

1. 若 $R、S$ 是自反的，则 $R^{-1}$，$R\cup S$，$R\cap S$，$R\circ S$ 也是自反的；
2. 若 $R、S$ 是反自反的，则 $R^{-1}$，$R\cup S$，$R\cap S$，$R-S$ 也是反自反的；
3. 若 $R、S$ 是对称的，则 $R^{-1}$，$R\cup S$，$R\cap S$，$R-S$ 也是对称的；
4. 若 $R、S$ 是反对称的，则 $R^{-1}$，$R\cap S$，$R-S$ 也是反对称的；
5. 若 $R、S$ 是传递的，则 $R^{-1}$，$R\cap S$ 也是传递的。

> **理解关键**：这张表说明哪些运算一定保持某种性质。自反性对复合、交、并、逆都保持，但差集不保持；对称性对交、并、差、逆都保持，但复合不保持；传递性只对逆、交保持，对并、差、复合都不保持。

> **误区**：两个传递关系的并集不一定传递：取 $R=\{\langle1,2\rangle\}$，$S=\{\langle2,3\rangle\}$，两者各自传递，但 $R\cup S$ 含 $\langle1,2\rangle,\langle2,3\rangle$ 而不含 $\langle1,3\rangle$。反对称性的差集保持：若 $\langle x,y\rangle,\langle y,x\rangle\in R-S$，它们也在 $R$ 中，由 $R$ 反对称得 $x=y$。

### 知识点：二元关系

如果一个集合非空且它的元素都是有序对，或集合为空，则称该集合为一个二元关系，记作 $R$。二元关系也可简称为关系。对于二元关系 $R$，如果有序对 $\langle a,b\rangle\in R$，称 $a$ 与 $b$ 有 $R$ 关系，记作 $aRb$；当 $\langle a,b\rangle\notin R$ 时，称 $a$ 与 $b$ 没有 $R$ 关系，记作 $a\not R b$。

设 $A、B$ 为集合，$A\times B$ 的任意一个子集是集合 $A$ 到 $B$ 的一个二元关系。当 $A=B$ 时称为 $A$ 上的二元关系。

对于集合 $A、B$，如果 $|A|=n$，$|B|=m$，则 $|A\times B|=nm$，$A\times B$ 的子集有 $2^{nm}$ 个，所以集合 $A$ 到集合 $B$ 有 $2^{nm}$ 个不同的二元关系。如果 $B=A$，则 $|A\times A|=n^2$，$A\times A$ 的子集有 $2^{n^2}$ 个，所以 $A$ 上有 $2^{n^2}$ 个不同的二元关系。

- 空关系：$\varnothing\subseteq A\times A$
- 全域关系：$E_A=A\times A=\{\langle x,y\rangle\mid x\in A\land y\in A\}$
- 恒等关系：$I_A=\{\langle x,x\rangle\mid x\in A\}$

> **理解关键**：关系就是“带标记的有序对集合”。$aRb$ 只是 $\langle a,b\rangle\in R$ 的简写，并不是某种运算；空关系、全域关系、恒等关系分别是“没有一对有关系”“所有对都有关系”“只有每个元素和自身有关系”。

> **误区**：$A$ 到 $A$ 的关系有 $2^{n^2}$ 个，不是 $2^n$ 或 $2^{2n}$；$I_A$ 有 $n$ 个元素，$E_A$ 有 $n^2$ 个元素。

### 由 $x+y=7$ 定义的关系的性质

若集合 $A=\{1,2,3,4,5,6\}$ 上的关系 $R=\{\langle x,y\rangle\mid x+y=7\text{ 且 }x,y\in A\}$，则 $R$ 的性质为（　）

- A．自反的
- B．传递的
- C．自反且对称的
- D．反自反且对称的

原题标注：D。

> **补充解答**：选 D。列出元素：
>
> $$
> R=\{\langle1,6\rangle,\langle2,5\rangle,\langle3,4\rangle,\langle4,3\rangle,\langle5,2\rangle,\langle6,1\rangle\}.
> $$
>
> 对角线上没有元素：$x+x=7$ 在整数集 $A$ 中无解，所以 $R$ 反自反，A、C 错。每对 $\langle x,y\rangle$ 的反向 $\langle y,x\rangle$ 仍满足和为 $7$，所以对称。传递性不成立：$\langle1,6\rangle,\langle6,1\rangle\in R$，但 $\langle1,1\rangle\notin R$，B 错。因此 D。

> **误区**：与 $x+y=10$ 的题对比——奇数和没有整数自环，所以反自反；对称性来自加法交换律；传递性总会因“$\langle x,y\rangle$ 与 $\langle y,x\rangle$ 接续”而被破坏。

### 传递关系的判断（另一组）

设集合 $A=\{1,2,3,4\}$，下列哪些关系是可传递的？（多选）

- A．$R=\{\langle1,3\rangle\}$
- B．$R=\{\langle1,2\rangle,\langle2,2\rangle\}$
- C．$R=\{\langle1,2\rangle,\langle2,3\rangle,\langle1,3\rangle,\langle2,1\rangle\}$
- D．$R=\{\langle1,2\rangle,\langle4,3\rangle,\langle4,1\rangle,\langle4,2\rangle,\langle3,1\rangle,\langle3,2\rangle\}$

原题标注：A、B、D。

> **补充解答**：选 A、B、D。
>
> A 只有 $\langle1,3\rangle$，第二分量 $3$ 没有对应的出边，无可接续链，传递。B 的 $\langle1,2\rangle$ 与 $\langle2,2\rangle$ 接续得 $\langle1,2\rangle$ 已在，传递。
>
> C 不传递：$\langle2,1\rangle,\langle1,2\rangle$ 接续需 $\langle2,2\rangle$，但 $R$ 中没有 $\langle2,2\rangle$（同样 $\langle1,2\rangle,\langle2,1\rangle$ 需 $\langle1,1\rangle$ 也没有）。
>
> D 中非平凡关系是 $4\prec3\prec1\prec2$ 的全部传递对：$4\to3,4\to1,4\to2,3\to1,3\to2,1\to2$。逐条检查长度为 2 的链：$4\to3\to1$ 需 $4\to1$（有）；$4\to3\to2$ 需 $4\to2$（有）；$4\to1\to2$ 需 $4\to2$（有）；$3\to1\to2$ 需 $3\to2$（有）；其余以 $2$ 结尾的链无法继续。全部闭合，传递。

> **误区**：这一组 D 与上一组 D 形似但不同：本组 D 包含 $\langle4,1\rangle$、$\langle3,2\rangle$ 等传递所需的对，上一组缺少这些对。必须逐链核对，不能凭感觉选。

### 知识点：自反性与反自反性

**自反性**：设 $R$ 是集合 $A$ 上的一个关系，如果对 $A$ 中的每一个元素 $x$，均有 $\langle x,x\rangle\in R$，则称 $R$ 是自反关系，即

$$
R\text{是自反的}\Leftrightarrow \forall x\,(x\in A\rightarrow\langle x,x\rangle\in R).
$$

**反自反性**：设 $R$ 是集合 $A$ 上的一个关系，如果对 $A$ 中的每一个元素 $x$，均有 $\langle x,x\rangle\notin R$，则称 $R$ 是反自反关系，即

$$
R\text{是反自反的}\Leftrightarrow \forall x\,(x\in A\rightarrow\langle x,x\rangle\notin R).
$$

- 如果关系 $R$ 是自反的，则关系 $R$ 一定不是反自反的，反之亦然。
- 如果关系 $R$ 不是自反的，则关系 $R$ 不一定就是反自反的，反之亦然。也就是存在既不是自反也不是反自反的关系。
- 如果关系 $R$ 是自反的，当且仅当 $R$ 的关系图中每个结点都有环；如果关系 $R$ 是反自反的，当且仅当 $R$ 的关系图中每个结点都没有环。
- 如果关系 $R$ 是自反的，当且仅当 $R$ 的关系矩阵中主对角线上都为 $1$；如果关系 $R$ 是反自反的，当且仅当 $R$ 的关系矩阵中主对角线上都为 $0$。

> **理解关键**：自反要求主对角线“全为 1”，反自反要求“全为 0”。若主对角线既出现 1 又出现 0，则既不自反也不反自反，例如 $A=\{1,2\}$、$R=\{\langle1,1\rangle\}$ 时主对角线一个 1 一个 0，两者都不是。

> **误区**：不要把“不自反”直接当成“反自反”，只有当所有自环都缺失时才是反自反。

### 知识点：对称性与反对称性

**对称关系**：设 $R$ 是 $A$ 上的一个关系，如果对 $A$ 中的元素 $x$ 和 $y$，如有 $\langle x,y\rangle\in R$，必有 $\langle y,x\rangle\in R$，则称 $R$ 是对称关系，即

$$
R\text{是对称的}\Leftrightarrow \forall x\forall y\,(x\in A\land y\in A\land\langle x,y\rangle\in R\rightarrow\langle y,x\rangle\in R).
$$

**反对称关系**：设 $R$ 是 $A$ 上的一个关系，如果对 $A$ 中的元素 $x$ 和 $y$，若 $\langle x,y\rangle\in R$ 和 $\langle y,x\rangle\in R$，就必有 $x=y$，则称 $R$ 是反对称关系，即

$$
R\text{是反对称的}\Leftrightarrow \forall x\forall y\,(x\in A\land y\in A\land\langle x,y\rangle\in R\land\langle y,x\rangle\in R\rightarrow x=y).
$$

若关系 $R$ 是反对称的，当 $x\neq y$ 时，$\langle x,y\rangle\in R$，则 $\langle y,x\rangle\notin R$。

1. 对称性和反对称性的概念不是对立的，一个关系可以不具有对称性的同时也不具有反对称性，且存在既对称也反对称的关系。
2. 关系 $R$ 是对称的当且仅当在其关系图上，若两点之间有边，则必定是成对出现的方向相反的两条边；关系 $R$ 是反对称关系当且仅当在其关系图上，若两点之间有边，只有一条边。
3. 对称关系 $R$ 的关系矩阵是对称矩阵，即 $m_{ij}=m_{ji}$，$i,j=1,2,\ldots,n$；反对称关系 $R$ 的关系矩阵中，不在主对角线上的关于主对角线对称的元素不能同时为 $1$，即若 $m_{ij}=1$，$i,j=1,2,\ldots,n$，$i\neq j$，则 $m_{ji}=0$。

> **理解关键**：对称是“有 $\langle x,y\rangle$ 就必须有 $\langle y,x\rangle$”；反对称是“有 $\langle x,y\rangle$ 就不能同时有 $\langle y,x\rangle$（除非 $x=y$）”。恒等关系 $I_A$ 既对称又反对称；$\{\langle1,2\rangle,\langle2,1\rangle,\langle2,3\rangle\}$ 既不对称（缺 $\langle3,2\rangle$）也不反对称（同时有 $\langle1,2\rangle,\langle2,1\rangle$）。

> **误区**：反对称性不是“反对”对称，也不禁止 $\langle x,y\rangle$ 单向出现；它只禁止不同元素之间同时双向出现。

### 知识点：传递性

设 $R$ 是 $A$ 上的一个关系，$x、y、z$ 是 $A$ 中的元素，若 $\langle x,y\rangle\in R$，$\langle y,z\rangle\in R$，必有 $\langle x,z\rangle\in R$，则称 $R$ 是传递关系，即

$$
R\text{是传递的}\Leftrightarrow \forall x\forall y\forall z\,(x\in A\land y\in A\land z\in A\land\langle x,y\rangle\in R\land\langle y,z\rangle\in R\rightarrow\langle x,z\rangle\in R).
$$

1. 关系 $R$ 是传递关系当且仅当在关系图中，若存在从结点 $a$ 到结点 $b$ 的有向边和从结点 $b$ 到结点 $c$ 的有向边，则一定有从结点 $a$ 到结点 $c$ 的有向边。
2. 关系 $R$ 是传递关系当且仅当在关系矩阵中，若 $m_{ij}=1$ 且 $m_{jk}=1$，则 $m_{ik}=1$，$i,j,k=1,2,\ldots,n$。

> **理解关键**：传递性检查的是“两步路必须能缩成一步”。自环 $\langle y,y\rangle$ 与 $\langle x,y\rangle$ 接续时，端点对就是 $\langle x,y\rangle$ 本身，自动满足，所以自环不会破坏传递性。

> **误区**：只检查一部分链不够；只要存在一条 $\langle x,y\rangle,\langle y,z\rangle$ 而 $\langle x,z\rangle$ 不在 $R$，传递性就不成立。

### $S$ 是 $R$ 的哪种闭包（变式）

设集合 $A=\{1,2,3,4\}$ 上的二元关系 $R=\{\langle1,1\rangle,\langle2,2\rangle,\langle2,3\rangle,\langle4,4\rangle\}$，$S=\{\langle1,1\rangle,\langle2,2\rangle,\langle2,3\rangle,\langle3,2\rangle,\langle3,3\rangle,\langle4,4\rangle\}$，则 $S$ 是 $R$ 的（　）闭包。

- A．自反
- B．对称
- C．传递
- D．以上都不是

原题标注：D。

> **补充解答**：选 D。分别求三个闭包再比较：
>
> $$
> r(R)=R\cup I_A=\{\langle1,1\rangle,\langle2,2\rangle,\langle2,3\rangle,\langle3,3\rangle,\langle4,4\rangle\},
> $$
>
> 比 $S$ 少了 $\langle3,2\rangle$，所以 $S$ 不是自反闭包。
>
> $$
> s(R)=R\cup R^{-1}=\{\langle1,1\rangle,\langle2,2\rangle,\langle2,3\rangle,\langle3,2\rangle,\langle4,4\rangle\},
> $$
>
> 比 $S$ 少了 $\langle3,3\rangle$，所以 $S$ 不是对称闭包。
>
> $R$ 本身已传递（$\langle2,3\rangle$ 后没有从 $3$ 出发的非平凡对），所以 $t(R)=R$，不等于 $S$，故也不是传递闭包。
>
> 因此以上都不是，选 D。

> **误区**：$S$ 同时补了 $\langle3,2\rangle$ 和 $\langle3,3\rangle$，它是“先对称闭包再传递闭包”$t(s(R))$ 的结果，而不是三种基本闭包中的任何一个。单选时看到“多补了元素”就要想到“以上都不是”。

### 知识点：关系的闭包

设 $R$ 是非空集合 $A$ 上的关系，$R$ 可能不具有某种性质，如自反性、对称性或传递性。有时我们需要 $R$ 具有某种性质，因此，可以通过关系的闭包运算，在 $R$ 中添加最少的有序对构成新关系 $R'$，使 $R'$ 具有所需的性质。

设 $R$ 是非空集合 $A$ 上的二元关系，如果 $A$ 上的关系 $R'$ 满足

1. $R'$ 是自反的（对称的或传递的）；
2. $R'\supseteq R$；
3. 对 $A$ 上的任何包含 $R$ 的自反（对称或传递）关系 $R''$，都有 $R''\supseteq R'$。

称 $R'$ 是 $R$ 的自反（对称或传递）闭包。一般将 $R$ 的自反闭包记作 $r(R)$，对称闭包记作 $s(R)$，传递闭包记作 $t(R)$。

> **理解关键**：闭包是“包含 $R$ 且具有所需性质的最小关系”。三条中第 2 条保证不丢原有对，第 3 条保证“最小”——任何别的满足条件的关系都包含它。因此闭包是唯一的。

> **误区**：闭包不是随便补几个对；补多补少都不行。例如 $S$ 若比对称闭包多补 $\langle3,3\rangle$，虽然仍对称且包含 $R$，但不满足最小性。

### 知识点：闭包的性质与求法

设 $R$ 是非空集合 $A$ 上的二元关系，有：

1. $R$ 是自反的，当且仅当 $r(R)=R$；
2. $R$ 是对称的，当且仅当 $s(R)=R$；
3. $R$ 是传递的，当且仅当 $t(R)=R$。

设 $R_1$ 和 $R_2$ 为非空集合 $A$ 上的二元关系，且 $R_1\subseteq R_2$，则有

1. $r(R_1)\subseteq r(R_2)$；
2. $s(R_1)\subseteq s(R_2)$；
3. $t(R_1)\subseteq t(R_2)$。

**闭包构造方法**：设 $R$ 为非空集合 $A$ 上的关系，则有

1. $r(R)=R\cup I_A$；
2. $s(R)=R\cup R^{-1}$；
3. $t(R)=R\cup R^2\cup R^3\cup\cdots=\bigcup\limits_{i=1}^{\infty}R^i$。

**通过关系矩阵运算求关系的闭包**：设关系 $R$、$r(R)$、$s(R)$、$t(R)$ 的关系矩阵分别为 $M_R$、$M_{r(R)}$、$M_{s(R)}$、$M_{t(R)}$，则

$$
M_{r(R)}=M_R\vee E,\qquad M_{s(R)}=M_R\vee M_R^{T},
$$

$$
M_{t(R)}=M_R\vee M_R^{2}\vee M_R^{3}\vee\cdots,
$$

其中 $E$ 是和 $M_R$ 同阶的单位矩阵，$M_R^{T}$ 是 $M_R$ 的转置矩阵。

> **理解关键**：自反闭包只需把缺失的对角线对 $\langle x,x\rangle$ 补上，即并上 $I_A$；对称闭包把每个 $\langle x,y\rangle$ 的反向 $\langle y,x\rangle$ 补上，即并上 $R^{-1}$；传递闭包要把所有长度 $\ge2$ 的路径端点对补上，$R^i$ 恰好收集长度为 $i$ 的路径。矩阵法里加法换成逻辑或 $\vee$、乘法换成逻辑与，按此计算 $M_R^i$。

> **误区**：$t(R)$ 的并集从 $R^1=R$ 开始，一直取到不再出现新有序对为止（有限集上最多到 $R^n$）；不要漏掉 $R$ 本身。$r(R)=R\cup I_A$ 与 $s(R)=R\cup R^{-1}$ 都只添一次即封闭，不需要迭代。

### 父亲、母亲关系与复合关系 $R^{-1}\circ S$

设 $R$ 和 $S$ 是 $P$ 上的关系，$P$ 是所有人的集合，$R=\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的父亲}\}$，$S=\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的母亲}\}$，则 $R^{-1}\circ S$ 表示关系（　）。

- A．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的丈夫}\}$
- B．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的孙子或孙女}\}$
- C．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的妻子}\}$
- D．$\{\langle x,y\rangle\mid x,y\in P\land  x\text{是}y\text{的祖父或祖母}\}$

原题标注：C。

> **补充解答**：选 C。$R^{-1}\circ S$ 表示先作用 $S$ 再作用 $R^{-1}$：
>
> $$
> \langle x,z\rangle\in R^{-1}\circ S\iff \exists y,\ \langle x,y\rangle\in S\ \text{且}\ \langle y,z\rangle\in R^{-1}.
> $$
>
> $\langle x,y\rangle\in S$ 表示 $x$ 是 $y$ 的母亲；$\langle y,z\rangle\in R^{-1}$ 等价于 $\langle z,y\rangle\in R$，即 $z$ 是 $y$ 的父亲。于是 $x$ 是 $y$ 的母亲、$z$ 是 $y$ 的父亲，按本题把孩子的父母视为夫妻的约定选 C。

> **误区**：与前面的 $S^{-1}\circ R$ 题对比：$S^{-1}\circ R$ 先取父亲再取母亲（得丈夫），$R^{-1}\circ S$ 先取母亲再取父亲（得妻子）。复合符号从右往左作用，逆关系再把有序对方向翻一次。

### 知识点：关系的逆运算

$R$ 是从集合 $A$ 到 $B$ 的关系，$R$ 的所有有序对的元素顺序交换得到的有序对的集合是从 $B$ 到 $A$ 的关系，该关系称为 $R$ 的逆关系，记为 $R^{-1}$，即

$$
R^{-1}=\{\langle y,x\rangle\mid\langle x,y\rangle\in R\}=\{\langle x,y\rangle\mid yRx\}.
$$

**逆关系的性质**：设 $R$ 和 $S$ 是任意关系，则有

1. $(R^{-1})^{-1}=R$；
2. $(R\cup S)^{-1}=R^{-1}\cup S^{-1}$；
3. $(R\cap S)^{-1}=R^{-1}\cap S^{-1}$；
4. $(\sim R)^{-1}=\sim(R^{-1})$；
5. $(R-S)^{-1}=R^{-1}-S^{-1}$；
6. 若 $R\subseteq S$，则 $R^{-1}\subseteq S^{-1}$。

> **理解关键**：求逆关系就是把每个有序对的两个坐标对调，因此若 $R$ 从 $A$ 到 $B$，则 $R^{-1}$ 从 $B$ 到 $A$。逆运算与并、交、差、补、包含都相容，这与复合对交只保持包含不同。

> **误区**：$(R-S)^{-1}=R^{-1}-S^{-1}$ 成立，因为“$\langle x,y\rangle\in R$ 且不在 $S$”翻转后仍是“在 $R^{-1}$ 且不在 $S^{-1}$”；注意对复合则要颠倒顺序：$(S\circ R)^{-1}=R^{-1}\circ S^{-1}$。

### 知识点：关系的复合运算

设 $R$ 是集合 $A$ 到集合 $B$ 上的一个二元关系，$S$ 是集合 $B$ 到集合 $C$ 上的一个二元关系，则 $R$ 和 $S$ 的复合关系 $S\circ R$ 为集合 $A$ 到集合 $C$ 上的一个二元关系，定义如下：

$$
S\circ R=\{\langle x,z\rangle\mid x\in A\land z\in C\land\exists y\,(y\in B\land\langle x,y\rangle\in R\land\langle y,z\rangle\in S)\}.
$$

从 $R$ 和 $S$ 求 $S\circ R$ 的运算，称为关系的复合运算，又称关系的合成运算。

**复合运算相关定理**：设 $R、S$ 和 $P$ 是任意二元关系，则有

1. $P\circ(S\circ R)=(P\circ S)\circ R$；
2. $(S\cup P)\circ R=(S\circ R)\cup(P\circ R)$，
   $R\circ(S\cup P)=R\circ S\cup R\circ P$，
   $(S\cap P)\circ R\subseteq S\circ R\cap P\circ R$，
   $R\circ(S\cap P)\subseteq R\circ S\cap R\circ P$；
3. $(S\circ R)^{-1}=R^{-1}\circ S^{-1}$。

> **理解关键**：$S\circ R$ 的读法是“先 $R$ 后 $S$”——从 $x$ 经 $R$ 走到中间点 $y$，再经 $S$ 走到 $z$。因此求复合就是找“中间点”$y$；结合律允许把多步复合按任意加括号方式计算。逆关系会把路径反向并倒序：$x\xrightarrow{R}y\xrightarrow{S}z$ 变成 $z\xrightarrow{S^{-1}}y\xrightarrow{R^{-1}}x$。

> **误区**：复合不满足交换律；对交集只有包含于而不是相等，因为同一个 $\langle x,z\rangle$ 可能借 $S$ 中的一条边和 $P$ 中的另一条边分别得到。

### 自反闭包的保持性质（$A=\{1,2,3\}$ 变式）

设集合 $A=\{1,2,3\}$ 上的关系 $R=\{\langle1,1\rangle,\langle1,2\rangle,\langle2,1\rangle,\langle3,3\rangle\}$，则 $R$ 的自反闭包具备下列哪些性质？（多选）

- A．自反性
- B．对称性
- C．反对称性
- D．传递性

原题标注：A、B、D。

> **补充解答**：选 A、B、D。先求
>
> $$
> r(R)=R\cup I_A=\{\langle1,1\rangle,\langle1,2\rangle,\langle2,1\rangle,\langle2,2\rangle,\langle3,3\rangle\}.
> $$
>
> 自反性由构造保证。对称性：$\langle1,2\rangle,\langle2,1\rangle$ 成对出现，其余为自环，成立。反对称性：由于 $\langle1,2\rangle,\langle2,1\rangle$ 同时存在且 $1\neq2$，不成立。传递性：$\langle1,2\rangle,\langle2,1\rangle$ 接续得 $\langle1,1\rangle$，$\langle2,1\rangle,\langle1,2\rangle$ 接续得 $\langle2,2\rangle$，二者都在；其余接续均有端点对在，成立。所以 A、B、D。

> **误区**：这题与 $R=\{\langle1,1\rangle,\langle1,2\rangle,\langle1,3\rangle,\langle3,3\rangle\}$ 那题只差几个对，但性质答案从“A、C、D”变为“A、B、D”。根本原因是要先补 $r(R)$ 再逐条验，不能套记答案。

### 知识点：闭包对关系性质的保持

设 $R$ 是非空集合 $A$ 上的二元关系，有：

1. 若 $R$ 是自反的，则 $s(R)$ 和 $t(R)$ 也是自反的；
2. 若 $R$ 是对称的，则 $r(R)$ 和 $t(R)$ 也是对称的；
3. 若 $R$ 是传递的，则 $r(R)$ 是传递的。

设 $R$ 是非空集合 $A$ 上的二元关系，则 $tsr(R)=t(s(r(R)))$ 是 $R$ 的自反、对称、传递的闭包。

| $R$ 的性质 | 自反闭包 $r(R)$ | 对称闭包 $s(R)$ | 传递闭包 $t(R)$ |
| --- | --- | --- | --- |
| $R$ 是自反的 | 保持自反性 | 保持自反性 | 保持自反性 |
| $R$ 是对称的 | 保持对称性 | 保持对称性 | 保持对称性 |
| $R$ 是传递的 | 保持传递性 | 不保持 | 保持传递性 |

> **理解关键**：三种闭包分别单独补对角线、补反向对、补路径端点。自反性最稳定，三种闭包都保持；传递性最脆弱，对称闭包不保持它——例如 $R=\{\langle1,2\rangle\}$ 传递，但 $s(R)=\{\langle1,2\rangle,\langle2,1\rangle\}$ 因缺 $\langle1,1\rangle$ 而不传递。

> **误区**：$tsr(R)$ 的写法是复合次序 $t(s(r(R)))$：先自反闭包，再对称闭包，最后传递闭包，得到包含 $R$ 的最小等价关系（若 $R$ 在非空集合上）。顺序不能随意交换；交换后可能还要再补闭包。

### 知识点：等价关系与等价类

**等价关系**：设 $R$ 为非空集合 $A$ 上的关系，若 $R$ 是自反的、对称的和传递的，则称 $R$ 为 $A$ 上的等价关系。若 $\langle x,y\rangle\in R$，称 $x$ 等价于 $y$，记作 $x\sim y$。

**等价类**：设 $R$ 是非空集合 $A$ 上的等价关系，$x$ 是集合 $A$ 中的一个元素，所有与 $x$ 有 $R$ 关系的元素组成的集合叫做 $x$ 的等价类，记作 $[x]_R$，则有

$$
[x]_R=\{y\mid y\in A\land xRy\}.
$$

常见的等价关系：集合上的恒等关系和全域关系、同余关系。设 $x$ 和 $y$ 为整数，$n$ 为正整数。如果 $x$ 除以 $n$ 的余数和 $y$ 除以 $n$ 的余数相等，则称 $x$ 与 $y$ 模 $n$ 同余，用 $x\equiv y\pmod n$ 表示。

$$
R=\{\langle x,y\rangle\mid x\equiv y\pmod n\},
$$

称 $R$ 为模 $n$ 同余关系。

> **理解关键**：等价关系 = 自反 + 对称 + 传递，三者缺一不可。等价类 $[x]_R$ 是“所有与 $x$ 等价的元素”的集合；同一等价类的元素彼此等价，不同等价类互不相交。

> **误区**：等价关系不要求“反对称”；相反，非平凡的等价类中不同元素两两双向相关。恒等关系是“每个类只有自己”的等价关系，全域关系是“所有元素同属一个类”的等价关系。

### 等价关系的判断（$R_1、R_2$）

$R_1$ 和 $R_2$ 都是集合 $A$ 上的等价关系，下列 $A$ 上的二元关系中，（　）是 $A$ 上的等价关系？

- A．$R_1^{-1}$
- B．$R_1-R_2$
- C．$r(R_1-R_2)$
- D．$R_1\circ R_2$

原题标注：A。

> **补充解答**：选 A。$R_1$ 是等价关系，特别地对称，因此 $R_1^{-1}=R_1$，仍是等价关系。
>
> B 不自反：对任意 $x\in A$，$\langle x,x\rangle\in R_1$ 且 $\langle x,x\rangle\in R_2$，所以 $\langle x,x\rangle\notin R_1-R_2$（$A$ 非空）。
>
> C 只补了对角线，未必对称或传递。取 $A=\{1,2,3\}$，$R_1=A\times A$（全域关系），$R_2$ 以 $\{1,2\}$、$\{3\}$ 为等价类。则 $R_1-R_2$ 是 $\{1,2\}$ 与 $\{3\}$ 之间的全部跨块有序对；$r(R_1-R_2)$ 虽然对称，但 $\langle1,3\rangle,\langle3,2\rangle$ 都在其中，而 $\langle1,2\rangle$ 不在（因为 $1,2$ 同属 $R_2$ 的一个类），不传递。
>
> D 复合不一定对称或传递。另取 $A=\{1,2,3\}$，$R_1$ 的等价类为 $\{1,2\},\{3\}$，$R_2$ 的等价类为 $\{2,3\},\{1\}$。则 $R_1\circ R_2$ 含 $\langle1,2\rangle$（$1$ 经 $R_2$ 到 $1$，再经 $R_1$ 到 $2$）和 $\langle2,3\rangle$（$2$ 经 $R_2$ 到 $3$，再经 $R_1$ 到 $3$），却不含 $\langle1,3\rangle$（$1$ 的 $R_2$ 类只有 $1$，$1$ 的 $R_1$ 类只有 $1,2$，到不了 $3$），不传递。

> **误区**：等价关系的逆、交仍是等价关系；差、复合、并一般不是。不要因为 $R_1,R_2$ 都“很好”就认为它们的差或复合也很好。

### 集合的划分判断

集合 $A=\{1,2,3,4,5,6,7\}$，下面哪个集合是集合 $A$ 的划分？

- A．$\{\{1,2,3\},\{1,4,5,6\},\{2,3,5,7\}\}$
- B．$\{\varnothing,\{1,2,3,4\},\{5,6,7\}\}$
- C．$\{\{1,2,3\},\{4,5\},\{6,7\}\}$
- D．$\{\{1,2,6\},\{3,4,5\}\}$

原题标注：C。

> **补充解答**：选 C。划分要求：每块非空；各块两两不相交；所有块的并恰为 $A$。
>
> A 中 $\{1,2,3\}$ 与 $\{1,4,5,6\}$ 都含 $1$，且 $\{1,2,3\}$ 与 $\{2,3,5,7\}$ 都含 $2,3$，块之间相交，不是划分。
>
> B 含有空块 $\varnothing$，违反“每块非空”，直接不是划分。
>
> C 三块分别覆盖 $1,2,3$、$4,5$、$6,7$，两两不交且并为 $A$，是划分。
>
> D 两块并为 $\{1,2,3,4,5,6\}$，缺少元素 $7$，不是 $A$ 的划分。

> **误区**：判断划分要同时核对“非空、不交、覆盖”三条；只满足不交或只满足覆盖都不够。若只要求“并是 $A$”而允许相交，则只是覆盖，不是划分。

### 知识点：等价类的性质、商集与划分

设 $R$ 是非空集合 $A$ 上的等价关系，对任意的 $x,y\in A$，下面的结论成立：

1. $\forall x\in A$，$[x]_R\neq\varnothing$ 且 $[x]_R\subseteq A$；
2. $\forall x,y\in A$，若 $\langle x,y\rangle\in R$，则 $[x]_R=[y]_R$；
3. $\forall x,y\in A$，若 $\langle x,y\rangle\notin R$，则 $[x]_R\cap[y]_R=\varnothing$；
4. $\bigcup\limits_{x\in A}[x]_R=A$。

**商集**：设 $R$ 为非空集合 $A$ 上的等价关系，以 $R$ 的所有等价类为元素构成的集合，叫做 $A$ 在 $R$ 下的商集，记作 $A/R$，

$$
A/R=\{[x]_R\mid x\in A\}.
$$

**覆盖和划分**：设 $A$ 是非空集合，$A$ 的一簇子集 $A_1,A_2,\ldots,A_m$ 满足以下条件：

1. $A_i\neq\varnothing$（$i=1,2,3,\ldots$）；
2. $\bigcup\limits_{i=1}^{m}A_i=A$；
3. $A_i\cap A_j=\varnothing$（$i\neq j$）。

若满足条件 (1)(2)，称 $\{A_1,A_2,\ldots,A_m\}$ 是 $A$ 的覆盖。若满足条件 (1)(2)(3)，称 $\{A_1,A_2,\ldots,A_m\}$ 是 $A$ 的一个划分，且称 $\{A_1,A_2,\ldots,A_m\}$ 中的任一元素为 $A$ 的一个类或划分的一个块。

> **理解关键**：等价关系 $R$ 的每个等价类是一个“块”；商集 $A/R$ 是“以块为元素的集合”。等价关系与划分一一对应：划分的块定义等价关系“同块即等价”，等价关系的商集就是划分。

> **误区**：$[x]_R$ 是 $A$ 的子集，而 $A/R$ 是“子集的集合”，二者层级不同。例如 $A=\{1,2\}$，$R$ 为全域关系时，$[1]_R=A$，$A/R=\{A\}$（一个元素），不是 $A$。

### 知识点：偏序关系与可比性

**偏序关系**：设 $R$ 为非空集合 $A$ 上的关系，如果 $R$ 是自反的、反对称的和传递的，则称 $R$ 为 $A$ 上的偏序关系，简称偏序，记作 $\preceq$。集合 $A$ 和 $A$ 上的偏序关系 $R$ 一起叫做偏序集，记作 $(A,R)$。如果 $R$ 是集合 $A$ 上的偏序关系，$\langle a,b\rangle\in R$ 可以表示为 $a\preceq b$。

**可比与不可比**：设 $(A,\preceq)$ 为偏序集，对于任意的 $x,y\in A$，如果 $x\preceq y$ 或者 $y\preceq x$ 成立，则称 $x$ 与 $y$ 是可比的；如果既没有 $x\preceq y$ 成立，也没有 $y\preceq x$ 成立，则称 $x$ 与 $y$ 是不可比的。如果 $x\prec y$（即 $x\preceq y\land x\neq y$），且不存在 $z\in A$ 使得 $x\prec z\prec y$，则称 $y$ 覆盖 $x$。

> **理解关键**：偏序只要求自反、反对称、传递，不要求任意两元素可比；若任意两元素可比，则称为全序（线序）。$x\prec y$ 表示 $x\preceq y$ 且 $x\neq y$。“$y$ 覆盖 $x$”就是哈斯图中从 $x$ 到 $y$ 连边的条件——二者之间没有第三个元素插足。

> **误区**：覆盖关系不是“$x\preceq y$”的全部，而是去掉可由传递性推出的那些对之后的极小关系；哈斯图只画覆盖边。

### 哈斯图中元素 1 的角色

设集合 $A=\{1,2,3,4,5\}$ 上的偏序关系的哈斯图如图一所示，则元素 $1$ 为 $A$ 的（　）（多选）

- A．最大元
- B．最小元
- C．极大元
- D．以上答案都不对

原题标注：A、C。

![哈斯图：顶点 1 在最上方，2 在左中，3 在右中，4 在下方中部，5 在右下方；边为 1-2、1-3、2-4、3-4、3-5](/images/dm23-sets-hasse-v2.svg)

*图：偏序集 $A=\{1,2,3,4,5\}$ 的哈斯图，向上表示更大，连线只画覆盖关系。读图时先找最大（小）元与极大（小）元，再对子集 $B=\{3,4,5\}$ 找上界与最小上界。*

> **补充解答**：选 A、C。哈斯图中向上表示“更大”，连线表示覆盖：$2\prec1$，$3\prec1$，$4\prec2$，$4\prec3$，$5\prec3$。
>
> 元素 $1$ 位于最上方，$1$ 与 $A$ 中其余元素都有路径关系：$4\prec2\prec1$，$4\prec3\prec1$，$5\prec3\prec1$，且 $1\preceq1$，所以所有 $x\in A$ 都满足 $x\preceq1$，$1$ 是最大元。最大元当然也是极大元（没有比它更大的元素），C 也对。$1$ 不是最小元：例如 $4\prec1$ 而 $4\neq1$，$1\not\preceq4$；极小元是 $4,5$。

> **误区**：最大元要求“比所有元素都大”，极大元只要求“没有元素比它大”。本题 $1$ 同时是最大元和极大元；但在一般的偏序中，极大元可能不唯一、也不一定是最大元。

### 知识点：最小（大）元与极小（大）元

设 $(A,\preceq)$ 为偏序集，$B\subseteq A$。

1. 若 $\exists y\,(y\in B)$，使得 $\forall x\,(x\in B\rightarrow y\preceq x)$ 成立，则称 $y$ 是 $B$ 的最小元。
2. 若 $\exists y\,(y\in B)$，使得 $\forall x\,(x\in B\rightarrow x\preceq y)$ 成立，则称 $y$ 是 $B$ 的最大元。
3. 若 $\exists y\,(y\in B)$，使得 $\neg\exists x\,(x\in B\land x\prec y)$ 成立，则称 $y$ 是 $B$ 的极小元。
4. 若 $\exists y\,(y\in B)$，使得 $\neg\exists x\,(x\in B\land y\prec x)$ 成立，则称 $y$ 是 $B$ 的极大元。

相关性质：

1. $B$ 的最大元和最小元可能存在，也可能不存在，如果存在，则是唯一的。
2. $B$ 中不一定存在着极大元和极小元，如果存在，可以是不唯一的。
3. $B$ 的最大元也是极大元，$B$ 的最小元也是极小元。
4. $B$ 的极大元不一定是最大元，$B$ 的极小元不一定是最小元。

> **理解关键**：最大（小）元是“与 $B$ 中所有元素都可比较且处在顶端（底端）”的元素，必须属于 $B$；极大（小）元只要求 $B$ 内没有比它更大（更小）的元素，不要求与所有元素可比。有限非空偏序集一定有极大元和极小元（沿链向上/向下走到不能再走），但可能没有最大元和最小元。

> **误区**：最大元唯一但极大元可以不唯一；如本题的 $A$ 中最大元是 $1$，极小元是 $4,5$（两个），没有最小元。不要用“极大”代替“最大”。

### 子集 $B=\{3,4,5\}$ 中元素 3 的角色

设集合 $A=\{1,2,3,4,5\}$ 上的偏序关系的哈斯图如图一所示，若 $A$ 的子集 $B=\{3,4,5\}$，则元素 $3$ 为 $B$ 的（　）

- A．下界
- B．最大下界
- C．最小上界
- D．以上答案都不对

原题标注：C。

> **补充解答**：选 C。由哈斯图，$B=\{3,4,5\}$ 内 $4\prec3$，$5\prec3$，所以 $3$ 是 $B$ 的最大元，从而是 $B$ 的一个上界。再看 $A$ 中 $B$ 的所有上界：$3$ 本身是上界，$1$ 也满足 $3\preceq1$、$4\preceq1$、$5\preceq1$，所以 $1$ 也是上界；此外 $2$ 与 $5$ 不可比，不是上界。上界集合为 $\{3,1\}$，其中 $3\preceq1$，故最小上界（上确界）是 $3$。
>
> $3$ 不是下界：下界须满足 $3\preceq x$ 对每个 $x\in B$，但 $3\not\preceq4$、$3\not\preceq5$，所以 A、B 错；既然 C 成立，D 也不选。

> **误区**：上界、下界可以在 $B$ 内也可以在 $B$ 外，但必须来自整个偏序集 $A$；最小上界是“所有上界中最小的”，不是在 $B$ 中找最大元。本题 $3$ 同时是 $B$ 的最大元和 $B$ 的上确界；注意 $1$ 也是上界，必须比较 $3\preceq1$ 才能断定最小上界是 $3$。

### 知识点：上界、下界与上下确界

设 $(A,\preceq)$ 为偏序集，$B\subseteq A$ 且 $B\neq\varnothing$。

1. 若 $\exists a\,(a\in A)$，使得 $\forall x\,(x\in B\rightarrow x\preceq a)$ 成立，则称 $a$ 是 $B$ 的上界。
2. 若 $\exists a\,(a\in A)$，使得 $\forall x\,(x\in B\rightarrow a\preceq x)$ 成立，则称 $a$ 是 $B$ 的下界。
3. 若 $a$ 是 $B$ 的上界，且对 $B$ 的任意上界 $b$ 均有 $a\preceq b$，则称 $a$ 为 $B$ 的最小上界或上确界。
4. 若 $a$ 是 $B$ 的下界，且对 $B$ 的任意下界 $b$ 均有 $b\preceq a$，则称 $a$ 为 $B$ 的最大下界或下确界。

当 $(A,\preceq)$ 为偏序集，$B\subseteq A$ 且 $B\neq\varnothing$：$B$ 的上、下界不一定存在，如果存在，可以不唯一；$B$ 的上、下确界不一定存在，如果存在，一定唯一。

> **理解关键**：上（下）界是在整个 $A$ 中找“不小于（不大于）$B$ 中所有元素”的元素；上（下）界可能有很多个，也可能不存在。上（下）确界是这些界中“最紧”的一个：上确界是最小的上界，下确界是最大的下界。在有限偏序集中若上界存在，上确界不必单独找——把所有上界取出，看其中是否有最小元即可。

> **误区**：上界不要求属于 $B$；下界也不要求属于 $B$。最大元和最小元必须属于 $B$ 本身，这是它们与上、下界的区别。例如本题 $B=\{3,4,5\}$ 的上界 $1$ 不属于 $B$。

### 从 $A$ 到 $B$ 的函数判断（$R_1、R_2、R_3$）

设集合 $A=\{a,b\}$，$B=\{1,2\}$，$R_1，R_2，R_3$ 是 $A$ 到 $B$ 的二元关系：

$$
R_1=\{\langle a,2\rangle,\langle b,2\rangle\},\quad R_2=\{\langle a,1\rangle,\langle a,2\rangle,\langle b,2\rangle\},\quad R_3=\{\langle a,1\rangle,\langle b,2\rangle\}.
$$

则（　）不是从 $A$ 到 $B$ 的函数。

- A．$R_1$ 和 $R_2$
- B．$R_2$
- C．$R_3$
- D．$R_1$ 和 $R_3$

原题标注：B。

> **补充解答**：选 B。函数要求定义域中每个元素都恰有一个像：$R_1$ 中 $a\mapsto2$、$b\mapsto2$，每个定义域元素出现一次，是函数（虽然两个元素映到同一值、且陪域中的 $1$ 没被取到，但不影响它是函数）；$R_2$ 中 $a$ 同时对应 $1$ 和 $2$，像不唯一，不是函数；$R_3$ 中 $a\mapsto1$、$b\mapsto2$，是函数。所以只有 $R_2$ 不是函数。

> **误区**：函数不要求单射或满射。$R_1$ 不是单射（$a,b$ 都映到 $2$）也不是满射（没取到 $1$），但仍是函数；$R_2$ 的问题仅是 $a$ 的像不唯一。

### 从 $X$ 到 $Y$ 的函数判断（多选题）

设 $X=\{1,2,3\}$，$Y=\{a,b,c\}$，确定下列关系是否为从 $X$ 到 $Y$ 的函数：（多选）

- A．$\{\langle1,a\rangle,\langle2,a\rangle,\langle3,c\rangle\}$
- B．$\{\langle1,c\rangle,\langle2,a\rangle,\langle3,b\rangle\}$
- C．$\{\langle1,c\rangle,\langle1,b\rangle,\langle3,a\rangle\}$
- D．$\{\langle1,b\rangle,\langle2,b\rangle,\langle3,b\rangle\}$

原题标注：A、B、D。

> **补充解答**：选 A、B、D。判断标准：$X$ 中每个元素 $1,2,3$ 都恰好作为一次第一坐标出现。
>
> A：$1\mapsto a,2\mapsto a,3\mapsto c$，每个定义域元素有唯一像，是函数（$2,3$ 的像不同，$a$ 被映两次允许）。
>
> B：$1\mapsto c,2\mapsto a,3\mapsto b$，是函数，是一一对应。
>
> C：$1$ 同时映到 $c$ 和 $b$，像不唯一，而且 $2$ 没有像；不是函数。
>
> D：$1,2,3$ 都映到 $b$，每个有唯一像，是常值函数。

> **误区**：不同的 $x$ 可以有相同像（A、D），陪域元素也可以没被取到（A 中 $b$ 未取到），这些都不妨碍“是函数”；只有“定义域某元素无像”或“一元素多像”才会否决函数资格。

### 知识点：函数

设 $f$ 是从集合 $A$ 到 $B$ 的一个二元关系，且对于任一 $x\in A$，都有唯一的 $y\in B$，使得 $\langle x,y\rangle\in f$，则称 $f$ 为从 $A$ 到 $B$ 的函数或映射，记作 $f:A\to B$。

如果 $f$ 是从 $A$ 到 $B$ 的函数，则称 $A$ 是 $f$ 的定义域，$B$ 是 $f$ 的陪域。如果 $\langle x,y\rangle\in f$，则可写成 $y=f(x)$，称 $y$ 为 $x$ 的像，$x$ 为 $y$ 的原像。$A$ 中元素的所有像元素构成的集合，称为 $f$ 的值域。可以用 $\operatorname{dom}f$ 表示 $f$ 的定义域，$\operatorname{ran}f$ 表示 $f$ 的值域，所以有 $\operatorname{dom}f=A$，$\operatorname{ran}f\subseteq B$。

> **理解关键**：函数是一种特殊的二元关系，特殊在“每个 $x\in A$ 恰有一个 $y\in B$ 与之对应”。陪域 $B$ 是“允许的像所在的集合”，值域 $\operatorname{ran}f=f(A)$ 是“实际取到的像的集合”，值域包含于陪域。

> **误区**：$f:A\to B$ 是函数的条件是定义域 $A$ 全用上且每个只用一次；陪域 $B$ 可以有空余。该条件与 $B=A$ 时逆关系 $f^{-1}$ 成为函数（即 $f$ 双射）不是一回事。

### 双射函数的判断（$R、N$ 上的函数）

对于以下函数：（$R$ 为实数集合，$N$ 为自然数集合）是双射的函数有：（多选）

- A．$f:R\to R,\ f(x)=x^2-x$
- B．$f:R\to R,\ f(x)=x^3$
- C．$f:N\to N,\ f(x)=x+5$
- D．$f:R\to R^+,\ f(x)=2^x,\ R^+=\{x\mid x\in R,\text{且 }x>0\}$

原题标注：B、D。

> **补充解答**：选 B、D。
>
> A：$f(0)=f(1)=0$，不单射；且 $x^2-x=\left(x-\dfrac12\right)^2-\dfrac14\ge-\dfrac14$，值域为 $\left[-\dfrac14,+\infty\right)$，不包含 $-1$（$-1$ 无原像），不满射。
>
> B：若 $x^3=y^3$，则 $x=y$，单射；对任意 $y\in R$，$x=\sqrt[3]{y}\in R$ 且 $x^3=y$，满射。是双射。
>
> C：$x+5=y$ 有 $x=y-5$，单射；但 $y=0,1,2,3,4$ 时 $x=y-5<0$ 不在 $N$ 中，不满射（即使把 $N$ 从 $1$ 起算，$1\sim5$ 也没有原像）。不是双射。
>
> D：$2^x$ 严格递增，单射；对任意 $y\in R^+$，取 $x=\log_2 y\in R$，有 $2^x=y$，满射。是双射。

> **误区**：同一表达式 $2^x$，若写成 $f:R\to R$ 就不是满射（取不到 $0$ 和负数）；只有陪域限定为 $R^+$ 时才是双射。判断满射一定要看陪域。C 在自然数集上平移，丢掉了最小值附近的值。

### 知识点：单射、满射与双射

给定函数 $f:A\to B$：

- 若对于 $\forall x_1,x_2\in A$，$x_1\neq x_2$，都有 $f(x_1)\neq f(x_2)$，则称 $f$ 是单射函数（或一对一映射）。
- 若对 $\forall y\in B$，都有 $x\in A$，使得 $f(x)=y$，则称 $f$ 是满射函数（或从 $A$ 到 $B$ 上的映射）。
- 若 $f$ 既是满射又是单射，则称 $f$ 是双射函数（或一一对应映射）。

> **理解关键**：单射是“不同自变量给不同函数值”，等价地“$f(x_1)=f(x_2)\Rightarrow x_1=x_2$”；满射是“陪域中每个 $y$ 都被至少一个 $x$ 取到”，即 $\operatorname{ran}f=B$；双射是两者兼有，等价于“定义域与陪域之间的一一配对”。有限集上双射要求 $|A|=|B|$。

> **误区**：单射与满射互相不能推出；$x^2$ 从 $R$ 到 $R$ 两者都不是，$2^x$ 从 $R$ 到 $R$ 是单射但非满射，$x\bmod2$ 从 $N$ 到 $\{0,1\}$ 是满射但非单射。

### 复合函数值的计算

令 $f$ 和 $g$ 为函数。$f$ 是从 $\{a,b,c\}$ 到 $\{1,2,3\}$ 的函数，$f(a)=3$，$f(b)=2$，$f(c)=1$。$g$ 是从 $\{a,b,c\}$ 到它自己的函数，$g(a)=b$，$g(b)=c$，$g(c)=a$。则 $f\circ g(b)$（　）

- A．1
- B．2
- C．3
- D．无定义

原题标注：A。

> **补充解答**：选 A。复合函数按“先内层再外层”计算：
>
> $$
> (f\circ g)(b)=f(g(b)).
> $$
>
> 先算 $g(b)=c$；因为 $c\in\{a,b,c\}$ 正是 $f$ 的定义域，所以可以继续算 $f(c)=1$。因此 $f\circ g(b)=1$。

> **误区**：不要算成 $g(f(b))=g(2)$：$f$ 的值域 $\{1,2,3\}$ 与 $g$ 的定义域 $\{a,b,c\}$ 不相交，那样确实无定义，但题目问的是 $f\circ g$，定义域由 $g$ 决定，$g$ 的值在 $\{a,b,c\}$ 中，恰好能送入 $f$。注意复合次序 $f\circ g$ 表示先 $g$ 后 $f$。

### 知识点：复合函数

设 $f$ 是从集合 $A$ 到集合 $B$ 的函数，$g$ 是从集合 $B$ 到集合 $C$ 的函数，$f$ 和 $g$ 的复合用 $g\circ f$ 表示为

$$
g\circ f=\{\langle x,z\rangle\mid x\in A\land z\in C\land\exists y\,(y\in B\land\langle x,y\rangle\in f\land\langle y,z\rangle\in g)\}.
$$

$g\circ f$ 是从 $A$ 到 $C$ 的函数，称为 $f$ 和 $g$ 的复合函数。对任意 $x\in A$ 都有

$$
(g\circ f)(x)=g(f(x)).
$$

**函数相关定理**：设 $f:A\to B$，$g:B\to C$，$h:C\to D$ 均为函数，则

$$
h\circ(g\circ f)=(h\circ g)\circ f.
$$

设函数 $f:A\to B$，则

$$
f=f\circ I_A=I_B\circ f.
$$

> **理解关键**：$g\circ f$ 的定义域是 $A$，先由 $f$ 把 $A$ 送到 $B$，再由 $g$ 把 $B$ 送到 $C$；能复合的前提是 $f$ 的值域包含于 $g$ 的定义域（这里 $f:A\to B$、$g:B\to C$ 已保证）。复合满足结合律，恒等函数 $I_A$、$I_B$ 在两侧充当“恒等元”。

> **误区**：复合次序不能颠倒：$g\circ f$ 先 $f$ 后 $g$，一般不等于 $f\circ g$；对函数而言，写 $(g\circ f)(x)=g(f(x))$，括号从内向外算。若把定义域、陪域写错导致无法复合，要先检查中间集合是否匹配。

## 图

### 度数为 k 与 k+1 的结点数

【单选题】设图 $G$ 有 $n$ 个结点，$m$ 条边，且 $G$ 中每个结点的度数不是 $k$，就是 $k+1$，则 $G$ 中度数为 $k$ 的结点数是（ ）

- A. $\dfrac{n}{2}$
- B. $n(n+1)$
- C. $nk-2m$
- D. $n(k+1)-2m$

> **补充解答**　**D**
>
> 设度数为 $k$ 的结点有 $x$ 个，则度数为 $k+1$ 的结点有 $n-x$ 个。由握手定理（各结点度数之和等于边数的两倍）：
>
> $$
> kx + (k+1)(n-x) = 2m
> $$
>
> 展开得 $n(k+1) - x = 2m$，解得：
>
> $$
> x = n(k+1) - 2m
> $$

> **误区**：选项 C 的 $nk-2m$ 恰好与正确答案差一个负号和常数项（把度数为 $k+1$ 的结点数算反容易误选 C）。代入特例检验最稳妥：例如 $K_3$ 有 $n=3, m=3$，令 $k=1$，显然度数为 $1$ 的结点数为 $0$，而 $n(k+1)-2m = 3 \times 2 - 6 = 0$。

### 无环无向图的类型判定

【单选题】设 $G=(V,E)$ 为无环的无向图，$|V|=6$，$|E|=16$，则 $G$ 是（ ）

- A. 完全图
- B. 零图
- C. 简单图
- D. 多重图

> **补充解答**　**D**
>
> 若 $6$ 个结点的无向图没有平行边且无环（即简单图），则任意两个不同结点之间最多有一条边，最大边数为：
>
> $$
> \binom{6}{2} = \frac{6 \times 5}{2} = 15
> $$
>
> 题中已知无环但 $|E|=16>15$，由抽屉原理必存在至少一对结点之间有多条边（平行边），因此 $G$ 是**多重图**。

> **误区**：无向完全图 $K_6$ 只有 $15$ 条边，不是 $16$ 条；零图要求 $|E|=0$；简单图要求既无环又无平行边。

### 完全有向图的边数

【单选题】$n$ 个结点的完全有向图含有边的数目（ ）

- A. $n \cdot n$
- B. $n(n+1)$（注：`考试题型` 卷中该选项为 $\dfrac{n(n-1)}{2}$）
- C. $\dfrac{n}{2}$
- D. $n(n-1)$

> **补充解答**　**D**
>
> 在（简单）完全有向图中，无自环，且任意两个不同结点 $u,v$ 之间恰有两条方向相反的有向边 $\langle u,v\rangle$ 与 $\langle v,u\rangle$。共有 $n$ 个起点，每个起点有 $n-1$ 个不同终点，故总边数为 $n(n-1)$。

> **误区**：若题目问的是“完全有向图”且未说明含自环，按课程教材默认指无自环的完全有向图，边数为 $n(n-1)$；不要误选无向完全图的 $\dfrac{n(n-1)}{2}$ 或允许自环的 $n^2$。

### 图同构的条件

【单选题】图 $G_1$ 和 $G_2$ 的结点和边分别存在一一对应关系是 $G_1$ 和 $G_2$ 同构的（ ）

- A. 充分条件
- B. 必要条件
- C. 充分必要条件
- D. 既不充分也不必要条件

> **补充解答**　**B**
>
> 图同构不仅要求结点集之间、边集之间分别存在双射，还要求**保持关联关系**（即原图中某条边关联哪两个结点，映射后的边必须关联对应的两个结点）。仅存在结点和边的一一对应关系并不能推出同构，反例如路径图 $P_4$ 与星形图 $K_{1,3}$：两者均有 $4$ 个结点、$3$ 条边，但度数序列分别为 $(2,2,1,1)$ 与 $(3,1,1,1)$，并不同构。因此该条件只是**必要条件**。

### 3-正则图的边数

【单选题】已知图 $G$ 中有 $30$ 个结点，每个结点的度数均为 $3$，问 $G$ 中有多少条边？

- A. $40$
- B. $45$
- C. $50$
- D. $37$

> **补充解答**　**B**
>
> 由握手定理 $\sum\limits_{v \in V} \deg(v) = 2|E|$，得：
>
> $$
> |E| = \frac{30 \times 3}{2} = 45
> $$

### 5 阶无向完全图的边数（兼填空第 2 题）

【单选题】$5$ 阶无向完全图的边数为（ ）

- A. $5$
- B. $10$
- C. $15$
- D. $20$

> **补充解答**　**B**
>
> $n$ 阶无向完全图 $K_n$ 的边数为 $\dfrac{n(n-1)}{2}$。代入 $n=5$：
>
> $$
> |E(K_5)| = \frac{5 \times 4}{2} = 10
> $$

### 无向图度数列的判定

【单选题】下面四组数能构成无向图的度数列的有（ ）

- A. $2,3,4,5,6,7$
- B. $1,2,2,3,4$
- C. $2,1,1,1,2$
- D. $3,3,5,6,0$

> **补充解答**　**B**
>
> 根据握手定理的推论，任何无向图中所有结点度数之和必为偶数（等价于奇数度结点个数为偶数）。逐项求和：
>
> - A：$2+3+4+5+6+7 = 27$（奇数，排除）
> - B：$1+2+2+3+4 = 12$（偶数，可行）
> - C：$2+1+1+1+2 = 7$（奇数，排除）
> - D：$3+3+5+6+0 = 17$（奇数，排除）

### 无向简单图度数序列的判定

【单选题】给定下列序列，可构成无向简单图的结点度数序列的是（ ）

- A. $(1,1,2,2,3)$
- B. $(1,1,2,2,2)$
- C. $(0,1,3,3,3)$
- D. $(1,3,4,4,5)$

> **补充解答**　**B**
>
> 先用握手定理排除奇数和序列，再对偶数和序列用 Havel-Hakimi 定理（或度数上界）检验：
>
> - A：$1+1+2+2+3 = 9$（奇数，排除）
> - B：$1+1+2+2+2 = 8$（偶数）。排序 $(2,2,2,1,1) \to (1,1,1,1) \to (1,1,0) \to (0,0)$，可行（例如 $5$ 个结点的路径图 $P_5$）。
> - C：$0+1+3+3+3 = 10$（偶数），但删去度数为 $0$ 的孤立结点后剩 $4$ 个结点，序列为 $(3,3,3,1)$。其中 $3$ 个度数为 $3$ 的结点必须各自与其余全部 $3$ 个结点相连，从而迫使第 $4$ 个结点的度数也必须是 $3$，与“$1$”矛盾。
> - D：$1+3+4+4+5 = 17$（奇数，且最大度数 $5 > n-1=4$，排除）

> **误区**：只检查“总度数为偶数”和“最大度数 $\le n-1$”是**必要但不充分**的，选项 C 就是专门用来检验这一点的典型陷阱。

### 二分图 K3,3 中的回路长度

【多选题】在二分图 $K_{3,3}$ 中有长度为（ ）的回路

- A. $3$
- B. $4$
- C. $5$
- D. $6$

> **补充解答**　**B, D**
>
> 二分图的充要条件之一是**不含奇数长度的回路**，因为从一部出发每走一条边必然切换到另一部，要回到原部必须经过偶数条边。因此排除长度为 $3$、$5$ 的 A 和 C。
>
> 设 $K_{3,3}$ 的两个部为 $\{u_1,u_2,u_3\}$ 与 $\{v_1,v_2,v_3\}$，则：
>
> - 长度为 $4$ 的回路存在，如 $u_1 - v_1 - u_2 - v_2 - u_1$
> - 长度为 $6$ 的回路存在，如 $u_1 - v_1 - u_2 - v_2 - u_3 - v_3 - u_1$（也是哈密顿回路）

### 有向图 V1 到 V4 长度为 3 的通路数

【单选题】在如下的有向图中，从 $v_1$ 到 $v_4$ 长度为 $3$ 的通路有（ ）条

![有向图，顶点 v1 在左上、v3 在右上、v4 在右下、v2 在左下，包含双向弧 v1 与 v2、以及 v1→v3、v1→v4、v2→v4、v4→v3](/images/dm23-graphs-digraph-paths.png)

*图：题设 $4$ 阶有向图原图（下文关于 $v_1\to v_4$ 长度 $\le 3$、邻接矩阵及 $v_1\to v_3$ 长度 $\le 3$ 的三题共用此图）。*

- A. $1$
- B. $2$
- C. $3$
- D. $4$

> **补充解答**　**A**
>
> 按结点顺序 $(v_1,v_2,v_3,v_4)$ 列出有向边：$v_1\to v_2$、$v_2\to v_1$、$v_1\to v_3$、$v_1\to v_4$、$v_2\to v_4$、$v_4\to v_3$。因此邻接矩阵及其幂为：
>
> $$
> A = \begin{pmatrix}
> 0 & 1 & 1 & 1 \\
> 1 & 0 & 0 & 1 \\
> 0 & 0 & 0 & 0 \\
> 0 & 0 & 1 & 0
> \end{pmatrix}, \quad
> A^2 = \begin{pmatrix}
> 1 & 0 & 1 & 1 \\
> 0 & 1 & 2 & 1 \\
> 0 & 0 & 0 & 0 \\
> 0 & 0 & 0 & 0
> \end{pmatrix}, \quad
> A^3 = \begin{pmatrix}
> 0 & 1 & 2 & 1 \\
> 1 & 0 & 1 & 1 \\
> 0 & 0 & 0 & 0 \\
> 0 & 0 & 0 & 0
> \end{pmatrix}
> $$
>
> 矩阵 $A^3$ 的第 $1$ 行第 $4$ 列元素为 $1$，对应唯一长度为 $3$ 的通路：
>
> $$
> v_1 \to v_2 \to v_1 \to v_4
> $$

> **误区**：本课程教材中“通路”（walk/途径）允许重复经过结点和边，因此 $v_1 \to v_2 \to v_1 \to v_4$ 是合法的长度为 $3$ 的通路。

### 有向图 V1 到 V4 长度不超过 3 的通路数

【单选题】在如下的有向图中，从 $v_1$ 到 $v_4$ 长度小于等于 $3$ 的通路有（ ）条

![同上 4 阶有向图，求从 v1 到 v4 长度不超过 3 的通路数](/images/dm23-graphs-digraph-paths.png)

*图：同题设 $4$ 阶有向图。*

- A. $1$
- B. $2$
- C. $3$
- D. $4$

> **补充解答**　**C**
>
> 沿用上一题的 $A, A^2, A^3$，从 $v_1$ 到 $v_4$（第 $1$ 行第 $4$ 列）的通路数按长度累加：
>
> $$
> (A)_{14} + (A^2)_{14} + (A^3)_{14} = 1 + 1 + 1 = 3
> $$
>
> 具体三条通路为：
>
> - 长度 $1$：$v_1 \to v_4$
> - 长度 $2$：$v_1 \to v_2 \to v_4$
> - 长度 $3$：$v_1 \to v_2 \to v_1 \to v_4$

### 强连通图的判定

【单选题】下面的各图中，\_\_\_\_ 是强连通？

![四个 4 阶有向图选项 A、B、C、D，用于判定哪一个是强连通图](/images/dm23-graphs-strong-connected.png)

*图：四个选项对应的有向图（顶点按左上、右上、右下、左下记为 $1,2,3,4$）。*

- A. 见图 A
- B. 见图 B
- C. 见图 C
- D. 见图 D

> **补充解答**　**A**
>
> 有向图强连通，当且仅当任意两结点之间互相可达；快速排错可先检查是否存在**出度为 $0$**（汇点）或**入度为 $0$**（源点）的结点，只要有就一定不强连通。逐图核对（左上 $1$、右上 $2$、右下 $3$、左下 $4$）：
>
> - **A**：包含有向回路 $1 \to 4 \to 3 \to 2 \to 1$，经过全部 $4$ 个结点（另有一条对角边 $1 \to 3$），因此任意两结点互相可达，是强连通图。
> - **B**：结点 $4$ 的两条关联边 $1 \to 4$ 与 $3 \to 4$ 均指向 $4$，出度为 $0$，无法离开，不是强连通图。
> - **C**：结点 $1$ 的三条关联边 $2 \to 1$、$3 \to 1$、$4 \to 1$ 均指向 $1$，出度为 $0$，不是强连通图。
> - **D**：尽管右侧 $2$ 与 $3$ 之间有一对双向弧，但结点 $1$ 的三条关联边 $2 \to 1$、$3 \to 1$、$4 \to 1$ 仍全部指向 $1$，出度为 $0$，不是强连通图。

### 强连通图的充要条件

【单选题】设 $|V|>1$，$D=(V,E)$ 是强连通图，当且仅当（ ）

- A. $D$ 中至少有一条通路
- B. $D$ 中至少有一条回路
- C. $D$ 中有通过每个结点至少一次的通路
- D. $D$ 中有通过每个结点至少一次的回路

> **补充解答**　**D**
>
> - **充分性**：若存在一条经过每个结点至少一次的有向回路 $C$，则对任意两结点 $u,v$，沿 $C$ 总能从 $u$ 走到 $v$，也能从 $v$ 走到 $u$，故 $D$ 强连通。
> - **必要性**：若 $D$ 强连通，设 $V=\{v_1,v_2,\dots,v_n\}$，则依次存在有向通路 $v_1\leadsto v_2$、$v_2\leadsto v_3$、……、$v_{n-1}\leadsto v_n$、$v_n\leadsto v_1$，将它们首尾相接即得一条通过每个结点至少一次的有向回路。

> **误区**：选项 C 只保证是**单向连通**（例如有向链 $v_1\to v_2\to \dots \to v_n$）；只有闭合成“回路”（D）才能保证任意两点双向可达。

### 有向图的邻接矩阵（一）

【单选题】下图的邻接矩阵为（ ）

![4 阶有向图，顶点 v1 左上、v2 右上、v3 右下、v4 左下，含 v1→v2、v1→v3、v2→v3、v3→v2、弯曲弧 v2→v4、v4→v1、v4→v3](/images/dm23-graphs-adj-matrix-1.png)

*图：题设 $4$ 阶有向图原图。注意外侧弯曲弧由 $v_2$ 出发经 $v_1$ 上方连向 $v_4$。*

- A.
  $$
  \begin{bmatrix}
  1 & 0 & 1 & 0 \\
  0 & 1 & 1 & 1 \\
  0 & 1 & 0 & 0 \\
  1 & 0 & 1 & 0
  \end{bmatrix}
  $$
- B.
  $$
  \begin{bmatrix}
  0 & 1 & 1 & 0 \\
  0 & 0 & 1 & 1 \\
  0 & 1 & 0 & 1 \\
  1 & 0 & 1 & 0
  \end{bmatrix}
  $$
- C.
  $$
  \begin{bmatrix}
  0 & 1 & 1 & 0 \\
  0 & 0 & 1 & 1 \\
  0 & 1 & 0 & 0 \\
  1 & 0 & 1 & 0
  \end{bmatrix}
  $$
- D.
  $$
  \begin{bmatrix}
  0 & 0 & 0 & 1 \\
  1 & 0 & 1 & 0 \\
  1 & 1 & 0 & 1 \\
  0 & 1 & 0 & 0
  \end{bmatrix}
  $$

> **补充解答**　**C**
>
> 邻接矩阵中 $a_{ij}$ 表示从 $v_i$ 指向 $v_j$ 的有向边条数（行是起点，列是终点）。逐结点核对出边：
>
> - $v_1$：$v_1 \to v_2,\; v_1 \to v_3 \implies$ 第 $1$ 行 $(0,1,1,0)$
> - $v_2$：$v_2 \to v_3,\; v_2 \to v_4$（外侧弯曲弧）$\implies$ 第 $2$ 行 $(0,0,1,1)$
> - $v_3$：$v_3 \to v_2 \implies$ 第 $3$ 行 $(0,1,0,0)$
> - $v_4$：$v_4 \to v_1,\; v_4 \to v_3 \implies$ 第 $4$ 行 $(1,0,1,0)$
>
> 对比四个选项：A 主对角线出现不存在的自环；B 第 $3$ 行多了不存在的 $v_3 \to v_4$；D 是转置矩阵（把列和行写反了）；唯有 **C** 完全正确。

### 可达矩阵刻画的关系

【单选题】设图 $G$ 是简单有向图，可达矩阵 $P(G)$ 刻画下列关系中的（ ）

- A. 点与边
- B. 边与点
- C. 点与点
- D. 边与边

> **补充解答**　**C**
>
> 可达矩阵 $P(G)=(p_{ij})_{n\times n}$ 中，$p_{ij}=1$ 当且仅当从结点 $v_i$ 到结点 $v_j$ 存在（长度 $\ge 1$，或按某些教材约定 $\ge 0$）的有向通路，因此它刻画的是**点与点**之间的可达关系。

> **误区**：区分三个常见矩阵——**邻接矩阵**与**可达矩阵**都刻画**点与点**的关系；**关联矩阵**刻画**点与边**的关系（行对应点，列对应边）。

### 有向图的邻接矩阵（二）

【单选题】右图的邻接矩阵为（ ）

![4 阶有向图，顶点 v1 左上、v3 右上、v4 右下、v2 左下，含双向弧 v1 与 v2、v1→v3、v1→v4、v2→v4、v4→v3](/images/dm23-graphs-digraph-paths.png)

*图：题设 $4$ 阶有向图（与前文通路计数题为同一张图）。*

- A.
  $$
  \begin{bmatrix}
  1 & 1 & 1 & 1 \\
  1 & 1 & 0 & 1 \\
  0 & 0 & 1 & 0 \\
  0 & 0 & 1 & 1
  \end{bmatrix}
  $$
- B.
  $$
  \begin{bmatrix}
  0 & -1 & +1 & +1 \\
  +1 & 0 & 0 & +1 \\
  -1 & 0 & 0 & -1 \\
  0 & -1 & +1 & 0
  \end{bmatrix}
  $$
- C.
  $$
  \begin{bmatrix}
  0 & 1 & 1 & 1 \\
  1 & 0 & 0 & 1 \\
  0 & 0 & 0 & 0 \\
  0 & 0 & 1 & 0
  \end{bmatrix}
  $$
- D.
  $$
  \begin{bmatrix}
  1 & -1 & +1 & +1 \\
  +1 & 1 & 0 & +1 \\
  -1 & 0 & 1 & -1 \\
  0 & -1 & +1 & 1
  \end{bmatrix}
  $$

> **补充解答**　**C**
>
> 按 $(v_1,v_2,v_3,v_4)$ 逐行写出各结点的出边（无自环，故主对角线全为 $0$；边权非负，不带负号）：
>
> - $v_1$：$v_1 \to v_2,\; v_1 \to v_3,\; v_1 \to v_4 \implies (0,1,1,1)$
> - $v_2$：$v_2 \to v_1,\; v_2 \to v_4 \implies (1,0,0,1)$
> - $v_3$：无出边 $\implies (0,0,0,0)$
> - $v_4$：$v_4 \to v_3 \implies (0,0,1,0)$
>
> 显然选 **C**。选项 A 主对角线全为 $1$（误加自环），选项 B、D 把反向入边标成了 $-1$（混淆了邻接矩阵和带符号关联矩阵的写法）。

### 有向图 V1 到 V3 长度不超过 3 的通路数

【单选题】在如下的有向图中，从 $v_1$ 到 $v_3$ 长度小于等于 $3$ 的通路有（ ）条？

![同上 4 阶有向图，求从 v1 到 v3 长度不超过 3 的通路数](/images/dm23-graphs-digraph-paths.png)

*图：同题设 $4$ 阶有向图。*

- A. $1$
- B. $2$
- C. $3$
- D. $4$

> **补充解答**　**D**
>
> 由前面计算的 $A, A^2, A^3$，读取第 $1$ 行第 $3$ 列（即 $v_1$ 到 $v_3$）：
>
> $$
> (A)_{13} + (A^2)_{13} + (A^3)_{13} = 1 + 1 + 2 = 4
> $$
>
> 逐一列举全部 $4$ 条通路：
>
> - 长度 $1$：$v_1 \to v_3$
> - 长度 $2$：$v_1 \to v_4 \to v_3$
> - 长度 $3$：$v_1 \to v_2 \to v_4 \to v_3$ 以及 $v_1 \to v_2 \to v_1 \to v_3$

> **误区**：计算长度为 $3$ 的通路时最容易漏掉含二元回路的 $v_1 \to v_2 \to v_1 \to v_3$。考试时用矩阵乘法 $A^2, A^3$ 核算可以彻底杜绝漏数。

## 特殊图

### 完全图为欧拉图的条件

【单选题】若完全图 $G$ 中有 $n$ 个结点（$n \ge 2$），$m$ 条边，则当（ ）时，图 $G$ 是欧拉图

- A. $n$ 为奇数
- B. $n$ 为偶数
- C. $m$ 为奇数
- D. $m$ 为偶数

> **补充解答**　**A**
>
> 无向连通图是欧拉图，当且仅当**每个结点的度数均为偶数**。完全图 $K_n$（$n \ge 2$）本身连通，且每个结点的度数均为 $n-1$。因此：
>
> $$
> K_n \text{ 是欧拉图} \iff n-1 \text{ 为偶数} \iff n \text{ 为奇数}
> $$

> **误区**：不要只看边数 $m$ 的奇偶性。例如 $K_4$ 有 $m=6$ 条边（偶数），但每个结点度数为 $3$，不是欧拉图；$K_3$ 有 $m=3$ 条边（奇数），但每个结点度数为 $2$，反而是欧拉图。

### 欧拉图的判定

【多选题】在下图中，（ ）是欧拉图。

![四个无向图 (1) 六芒星、(2) 带中心点的四边形轮图、(3) 带一条对角线的菱形、(4) 带两条斜对角线的 3x3 网格图](/images/dm23-graphs-euler.png)

*图：题设四个待判定的无向连通图 (1)～(4)。*

- A. （1）
- B. （2）
- C. （3）
- D. （4）

> **补充解答**　**A, D**
>
> 连通无向图是欧拉图，当且仅当**所有结点的度数都是偶数**（零个奇度结点）。逐图统计各结点度数：
>
> - **（1）六芒星**：$6$ 个外角点度数均为 $2$，$6$ 个内部交点度数均为 $4$，全部为偶数 $\implies$ **是欧拉图**。
> - **（2）中心加四边形的轮图**（按第 7 章记号是 $W_5$，即 $C_4$ 再接一个中心点）：中心点度数为 $4$，外圈 $4$ 个点度数均为 $3$（共有 $4$ 个奇度结点）$\implies$ 不是欧拉图。
> - **（3）加对角线 $ab$ 的菱形**：上下两点度数为 $2$，$a,b$ 两点度数为 $3$（共有 $2$ 个奇度结点）$\implies$ 仅是半欧拉图，不是欧拉图。
> - **（4）加两条斜线的 $3\times 3$ 网格**：四个角点度数均为 $2$；四条边的中点度数均为 $4$（因为两条斜线各连接了“左中—上中”与“下中—中右”）；正中心点度数为 $4$。全部为偶数 $\implies$ **是欧拉图**。

### 哈密顿图的判定（一）

【多选题】下图中是哈密顿图的为（ ）

![四个无向图 A、B、C、D，用于判定哪些是哈密顿图](/images/dm23-graphs-hamilton-1.png)

*图：四个选项 [A]、[B]、[C]、[D] 对应的无向图原图。*

- A. 见图 [A]
- B. 见图 [B]
- C. 见图 [C]
- D. 见图 [D]

> **补充解答**　**B, D**
>
> 哈密顿图是指存在一条恰好经过每个结点一次的回路的图。常用的**必要条件**有两个：① 删去任意非空顶点子集 $S$，剩余连通分支数 $\omega(G-S) \le |S|$；② 任何度数为 $2$ 的结点，其两条关联边都必须入选哈密顿回路。逐图分析：
>
> - **[A]**：共有 $9$ 个结点，四个角点的度数均为 $2$，因此哈密顿回路必须包含围绕外框的 $8$ 条边。这 $8$ 条边已提前闭合成一个长度为 $8$ 的回路，无法再并入正中心结点 $\implies$ **不是哈密顿图**。
> - **[B]**：共有 $7$ 个结点（注意底部矩形内部两条对角线的交叉处标有实心结点），可记顶结点为 $t$，中层从左到右为 $m_1, m_2, m_3$，底层从左到右为 $b_1, b_2$，交叉中心点为 $x$。存在哈密顿回路 $t - b_1 - b_2 - m_3 - x - m_1 - m_2 - t$（左侧外弧为 $t-b_1$）$\implies$ **是哈密顿图**。
> - **[C]**：共有 $11$ 个结点，可进行黑白二染色（二分图）：{顶、底、内左、内右、中心} 共 $5$ 个白点，{最左、最右、左上斜、右上斜、左下斜、右下斜} 共 $6$ 个黑点。删去 $5$ 个白点得到 $6$ 个孤立黑点，$\omega(G-S)=6 > 5=|S|$ $\implies$ **不是哈密顿图**。
> - **[D]**：共有 $10$ 个结点（上下各 $1$ 个三角顶点，中间为 $2\times 4$ 网格）。记上排四点为 $L_1,C_1,C_2,R_1$，下排四点为 $L_2,C_3,C_4,R_2$，上方三角顶点为 $T$、下方三角顶点为 $B$，则 $T-C_1-L_1-L_2-C_3-B-C_4-R_2-R_1-C_2-T$ 是一条经过全部 $10$ 个结点的哈密顿回路 $\implies$ **是哈密顿图**。

> **误区**：奇数个结点的**二分图**（如 [C]）一定不是哈密顿图，因为任何回路在二分图中必然黑白交替，长度只能是偶数。

### 哈密顿图的判定（二）

【单选题】下图中是哈密顿图的为（ ）

![四个带字母标注的无向图 A、B、C、D，用于判定哪一个是哈密顿图](/images/dm23-graphs-hamilton-2.png)

*图：四个选项 A、B、C、D 对应的无向图原图（原课件此题标注“此题未设置答案”）。*

- A. 见图 A（顶点 $a\text{–}f$）
- B. 见图 B（顶点 $a\text{–}k$）
- C. 见图 C（顶点 $a\text{–}j$）
- D. 见图 D（顶点 $a\text{–}m$）

> **补充解答**　**C**（原课件未设置答案，经逐图构造与必要条件反证唯一确定）
>
> - **A**：共 $6$ 个结点，是完全二分图 $K_{2,4}$（两部为 $\{a,f\}$ 与 $\{b,c,d,e\}$）。删去 $S=\{a,f\}$ 得到 $4$ 个孤立点，连通分支数 $4 > |S|=2$ $\implies$ **不是哈密顿图**。
> - **B**：共 $11$ 个结点，是二分图：白点集 $S=\{a,c,g,h,i\}$（$5$ 个），黑点集 $\{b,d,e,f,j,k\}$（$6$ 个）。删去 $S$ 后余 $6$ 个孤立点，$6 > 5$ $\implies$ **不是哈密顿图**。
> - **C**：共 $10$ 个结点（注意图中存在斜边 $e\text{–}j$，不存在边 $f\text{–}h$）。存在明确的哈密顿回路：
>
>   $$
>   a - b - c - d - g - i - h - j - e - f - a
>   $$
>
>   恰好遍历全部 $10$ 个结点各一次 $\implies$ **是哈密顿图**。
> - **D**：共 $13$ 个结点，同样是二分图：白点集 $S=\{a,c,e,h,j,l\}$（$6$ 个），黑点集 $\{b,d,f,g,i,k,m\}$（$7$ 个）。可逐边验证同色无边（中心 $m$ 只连 $h,j,l$）。删去 $S$ 后余 $7$ 个孤立点，$7 > 6$ $\implies$ **不是哈密顿图**。

> **误区**：图 D 外观对称、非常像哈密顿图，但用**二分图着色**可以一眼看出它有 $6$ 个白点和 $7$ 个黑点（总点数为奇数），绝不可能存在哈密顿回路。

### 带权图的中国邮路长度

【单选题】如图所示的带权图中经过每条边至少一次的回路（中国邮路）长度为（ ）

![6 个顶点 A、B、C、D、E、F 的带权无向图，边权为 AB=1、AE=4、BE=2、BC=7、BF=5、EF=1、CF=3、CD=2、DF=6](/images/dm23-graphs-chinese-postman.png)

*图：题设带权无向图原图（含 $9$ 条边）。*

- A. $31$
- B. $35$
- C. $40$
- D. $36$

> **补充解答**　**B**
>
> 1. **求原图所有边权之和**：
>
>    $$
>    W = 1 + 4 + 2 + 7 + 5 + 1 + 3 + 2 + 6 = 31
>    $$
>
> 2. **找出全部奇度结点**：
>
>    - $\deg(A)=2$，$\deg(B)=4$，$\deg(C)=3$（奇）
>    - $\deg(D)=2$，$\deg(E)=3$（奇），$\deg(F)=4$
>
>    全图恰有两个奇度结点：$C$ 和 $E$。
>
> 3. **求奇度结点间的最短路径**：在 $C$ 与 $E$ 之间，经 $F$ 的路径 $C - F - E$ 权值为 $3 + 1 = 4$（其他路径如 $C-B-E$ 权 $9$，$C-F-B-E$ 权 $10$，均更大）。
> 4. **添加重复边得到欧拉化回路**：将 $C - F$ 与 $F - E$ 各重复走一次，总最小长度为：
>
>    $$
>    31 + 4 = 35
>    $$

> **误区**：选项 A 的 $31$ 只是原图边权总和，因为存在奇度结点 $C, E$，原图不是欧拉图，不能每条边恰好走一次。

### 完全二分图关联矩阵的行数

【单选题】完全二分（部）图 $K_{m,n}$ 的关联矩阵有多少行？

- A. $m$
- B. $n$
- C. $mn$
- D. $m+n$

> **补充解答**　**D**
>
> 图的关联矩阵 $M(G)$ 定义为 $|V| \times |E|$ 阶矩阵：**行对应结点，列对应边**。完全二分图 $K_{m,n}$ 的结点数为 $m+n$，故关联矩阵有 $m+n$ 行。

> **补充说明**：课件讲者备注列出了常见特殊图记号：$K_n$ 为完全图，$C_n$ 为环图，$W_n$ 为轮图，$Q_n$ 为方体图（超立方体图）。

### 完全二分图关联矩阵的列数

【单选题】完全二分（部）图 $K_{m,n}$ 的关联矩阵有多少列？

- A. $m$
- B. $n$
- C. $mn$
- D. $m+n$

> **补充解答**　**C**
>
> 关联矩阵的**列对应边**。完全二分图 $K_{m,n}$ 中，一部的 $m$ 个结点分别与另一部的 $n$ 个结点各有一条边相连，故边数为 $mn$，关联矩阵有 $mn$ 列。

### 不存在完美匹配的图

【单选题】下面哪个图不存在完美匹配？

![三个无向图 (1) 6 顶点含上下三角形与割点、(2) 6 顶点梯子图、(3) 5 顶点无向图](/images/dm23-graphs-matching.png)

*图：题设三个无向图 (1)、(2)、(3)。*

- A. （1）
- B. （2）
- C. （3）
- D. 都不存在

> **补充解答**　**C**
>
> 完美匹配（完全匹配）要求图中的**每一个结点**都被匹配边覆盖，且匹配边互不邻接，因此**存在完美匹配的必要条件是结点总数 $|V|$ 为偶数**。逐图核对：
>
> - **（1）**：$|V|=6$，存在完美匹配，例如 $\{e_1, e_5, e_8\}$。
> - **（2）**：$|V|=6$，存在完美匹配，例如 $\{e_1, e_4, e_7\}$。
> - **（3）**：$|V|=5$（奇数），无论如何配对至少剩下一个孤立未匹配结点，因此**不可能存在完美匹配**。

### 完全二分图结点着色的最少颜色数

【单选题】对 $K_{m,n}$ 图的结点着色，最少用几种颜色？

- A. $m$
- B. $n$
- C. $m+n$
- D. $2$

> **补充解答**　**D**
>
> 按标准定义，$K_{m,n}$（$m,n \ge 1$）是含有边的二分图：同一部内的结点两两不相邻，因此只需给第一部的全部结点染颜色 $1$，给第二部的全部结点染颜色 $2$，即可完成正常点着色；而由于图中至少有一条边，至少需要 $2$ 种颜色。故点色数 $\chi(K_{m,n}) = 2$。

### 连通平面图的面数（兼填空第 10 题）

【单选题】一个连通平面图共有 $9$ 个结点，它们的度数分别为：$2,2,2,3,3,3,4,5,6$，这个图共有（ ）个面？填空题按相反的顺序列出同一组度数。

- A. $6$
- B. $7$
- C. $8$
- D. $9$

> **补充解答**　**C**
>
> 由握手定理求边数 $e$：
>
> $$
> 2e = 2+2+2+3+3+3+4+5+6 = 30 \implies e = 15
> $$
>
> 已知顶点数 $v=9$ 且图连通，由欧拉平面图公式 $v - e + f = 2$（含外部无限面）得：
>
> $$
> f = e - v + 2 = 15 - 9 + 2 = 8
> $$

> **误区**：欧拉公式中的面数 $f$ 已经包含了最外侧的**无限面**，不要漏算而答成 $7$。

### 与 K5 同胚的图删边变平面图

【单选题】设无向图 $G$ 与 $K_5$ 同胚，至少从中删去（ ）条边才能使得图为平面图。

- A. $0$
- B. $1$
- C. $2$
- D. $3$

> **补充解答**　**B**
>
> 由库拉托夫斯基（Kuratowski）定理，任何与 $K_5$ 同胚的图都不是平面图，因此至少需删去 $1$ 条边。而从 $K_5$ 中删去任意 $1$ 条边得到 $K_5 - e$（$v=5, e=9$，满足 $e \le 3v-6=9$），它确实可以无交叉地画在平面上（例如将某对不相邻顶点放在三角形两侧，分别与三角形三个顶点相连）。由于同胚只是在边上做二度结点细分，删去原 $K_5$ 对应路径上的任意 $1$ 条边即可破坏 $K_5$ 同胚结构并得到平面图。故最少删去 **$1$** 条边。

### 正则图补图、对偶图与自互补图命题辨析

【单选题】下面命题正确的是：

- A. 设 $G$ 是 $n$ 阶 $k$-正则图，$G$ 的补图也是正则图。
- B. 若两个图同构，它们的对偶图也同构。
- C. 不存在 $4$ 个结点的自互补图。
- D. 存在 $6$ 个结点的自互补图。

> **补充解答**　**A**
>
> - **A（正确）**：在 $n$ 阶 $k$-正则（简单）图中，每个结点度数为 $k$；在补图 $\overline{G}$ 中，每个结点的度数变为 $(n-1)-k$，故 $\overline{G}$ 是 $(n-1-k)$-正则图。
> - **B（错误）**：同一平面图的不同平面嵌入方式可能产生互不同构的对偶图；且非平面图根本不存在对偶图。
> - **C（错误）**：存在 $4$ 个结点的自互补图，即路径图 $P_4$（形状像“Z”字），其补图 $\overline{P_4}$ 仍是一条 $4$ 阶路径，与 $P_4$ 同构。
> - **D（错误）**：若 $n$ 阶图 $G$ 自互补（$G \cong \overline{G}$），则 $G$ 与 $\overline{G}$ 边数相等，从而 $K_n$ 的总边数 $\dfrac{n(n-1)}{2}$ 必须为**偶数**（即 $n \equiv 0$ 或 $1 \pmod 4$）。当 $n=6$ 时，$\dfrac{6 \times 5}{2} = 15$ 为奇数，无法平分，故不存在 $6$ 个结点的自互补图。

## 树

### 6 顶点连通图删边变树

【单选题】设图 $G$ 是有 $6$ 个顶点的连通图，总度数为 $20$，则从 $G$ 中删去（ ）条边后使之变成树？

- A. $10$
- B. $5$
- C. $3$
- D. $2$

> **补充解答**　**B**
>
> 由握手定理，原图边数为 $m = \dfrac{20}{2} = 10$。$6$ 个顶点的生成树恰有 $n - 1 = 6 - 1 = 5$ 条边，因此需要删去：
>
> $$
> 10 - 5 = 5 \text{（条边）}
> $$

> **误区**：选项 A 的 $10$ 是原图的总边数，不是删去的边数。删边时须保留连通性，不能删去桥；最终留下的生成树恰有 $5$ 条边。

### 树的生成树棵数

【单选题】设 $G$ 是一棵树，则 $G$ 的生成树有（ ）棵？

- A. $0$
- B. $1$
- C. $2$
- D. 不确定

> **补充解答**　**B**
>
> 树本身连通且无回路（恰有 $n-1$ 条边），删去任何一条边都会使图不连通，因此它唯一的生成树就是它自身，共 $1$ 棵。

### 无向树的必然性质

【多选题】设 $G$ 是一棵无向树，则 $G$ 一定是（ ）

- A. 平面图
- B. 半哈密顿图
- C. 二分图
- D. 连通图

> **补充解答**　**A, C, D**
>
> - **A. 平面图（正确）**：树不含回路，可按层级无交叉地画在平面上。
> - **B. 半哈密顿图（错误）**：半哈密顿图要求存在一条经过所有结点一次的**哈密顿通路**，而星形树 $K_{1,3}$（中心连 $3$ 片叶）不存在这样的通路。
> - **C. 二分图（正确）**：树不含回路，当然不含奇回路，故必为二分图（也可按到某个根结点距离的奇偶性二染色）。
> - **D. 连通图（正确）**：树的定义即是连通且无回路的无向图。

### 非树的判定

【单选题】下面哪一种图不是树？

- A. 无回路的连通图
- B. 有 $n$ 个结点，$n-1$ 条边的连通图
- C. 每对结点间都有路的图
- D. 连通但删去一条边则不连通的图

> **补充解答**　**C**
>
> 选项 A、B、D 均是树的经典等价定义（其中 B、D 是无向图成为树的充要条件）。而选项 C “每对结点间都有路的图”只说明图是**连通图**，没有排除回路（也没有限定“唯一通路”），反例如三角形 $K_3$。

### 5 个结点根树的最大元数

【单选题】$5$ 个结点可构成的根树中，其元数 $m$ 最多为（ ）

- A. $2$
- B. $3$
- C. $4$
- D. $5$

> **补充解答**　**C**
>
> 根树的元数 $m$ 是树中各结点**最大出度**（最多有多少个直接子结点）。共有 $5$ 个结点，除去根结点自身还剩 $4$ 个结点，让这 $4$ 个结点全部直接作为根的子结点（有向星形树 $K_{1,4}$），即达到最大元数 $m = 4$。

### 完全 m 元树叶子与分支点关系

【单选题】完全 $m$ 元树 $T$ 中有 $t$ 片树叶，$i$ 个分支，则有关系式（ ）

- A. $i = t - 1$
- B. $(m - 1)i + 1 = t$
- C. $(m - 1)i = t$
- D. $(m - 1)t = i - 1$

> **补充解答**　**B**
>
> 本题按题意把“完全 $m$ 元树”理解为每个分支点（内部结点）恰好有 $m$ 个子结点的 $m$ 元正则树；第 9 章还把“所有树叶同层”的称为完全 $m$ 元正则树，那是更强的条件，下面的计数式同样适用。于是总边数为 $e = mi$。另一方面，整棵树的总结点数为 $n = i + t$，由树的边数公式 $e = n - 1$ 得：
>
> $$
> mi = i + t - 1 \implies (m - 1)i + 1 = t
> $$

> **误区**：可代入特例秒检——$m=2$ 的完全二叉树，若 $i=1$（只有根和 $2$ 片叶），则 $t=2$，只有 $(2-1)\cdot 1 + 1 = 2$ 成立。

### 根树的连通性

【多选题】设 $G$ 是一棵根树，则 $G$ 一定是（ ）

- A. 强连通图
- B. 单向连通图
- C. 弱连通图
- D. 有向连通图

> **补充解答**　**C, D**
>
> 根树的所有边都从父结点指向子结点，因此从根出发可以到达任意结点，但一般叶结点出度为 $0$，无法回到根（排除强连通 A），且不同分支上的两个叶结点之间互相不可达（排除单向连通 B）。去掉边方向后得到的基图是一棵无向树，必为连通图，因此根树一定是**弱连通图**（C）。

> **补充说明**：第 7 章把具有强连通、单向连通或弱连通之一的有向图统称为“有向连通图”，根树至少是弱连通的，因此 D 也成立；部分教材和本题标准答案则把“有向连通图”用作**弱连通图**的同义词。两种口径下本题都选 **C、D**，但不要据此把“有向连通”当成强连通的同义词。

### 前缀码的判定

【单选题】下面给出的各符号串集合，哪个不是前缀码？

- A. $\{11, 00, 10, 01\}$
- B. $\{a, b, c, ac, abc, bc\}$
- C. $\{11, 101, 010, 0001, 0011\}$
- D. $\{a, b, cb, cde\}$

> **补充解答**　**B**
>
> 前缀码要求集合中**任意一个码字都不是另一个码字的前缀**。检查各选项：
>
> - A：四个码字等长（均为 $2$）且互不相同，必为前缀码。
> - B：`a` 是 `ac` 和 `abc` 的前缀，`b` 是 `bc` 的前缀，**不是前缀码**。
> - C：`11`、`101`、`010`、`0001`、`0011` 两两互不为前缀，是前缀码。
> - D：`a`、`b`、`cb`、`cde` 互不为前缀，是前缀码。

### 二元树的先根（先序）遍历

【单选题】设 $T$ 是如下的二元树 $T$，下面（ ）是对 $T$ 先根遍历访问所有结点的结果？（注：`考试题型` 卷题面表述为“先序遍历”）

![带字母标注的二叉树，根为 a，左子树为 b(d(h,i(n)),e)，右子树为 c(f(j,k),g(l,m(o)))](/images/dm23-graphs-binary-tree.png)

*图：题设二元树 $T$ 原图。*

- A. `hdnibeajfkclgom`
- B. `abdhinecfjkglmo`
- C. `hnidebjkflomgca`
- D. `abcdefghijklmo`

> **补充解答**　**B**
>
> 先根（先序）遍历按“**根 $\to$ 左子树 $\to$ 右子树**”递归访问：
>
> 1. 根：`a`
> 2. 左子树（根 `b`）：`b` $\to$ 左子树 `d`（`d` $\to$ `h` $\to$ `i` $\to$ `n`）$\to$ 右子树 `e`，得 `bdhine`
> 3. 右子树（根 `c`）：`c` $\to$ 左子树 `f`（`f` $\to$ `j` $\to$ `k`）$\to$ 右子树 `g`（`g` $\to$ `l` $\to$ `m` $\to$ `o`），得 `cfjkglmo`
>
> 合并得 **`abdhinecfjkglmo`**（选项 B）。

> **补充说明**：其余干扰项恰好对应另外三种常见遍历——A `hdnibeajfkclgom` 为**中根（中序）遍历**（左-根-右）；C `hnidebjkflomgca` 为**后根（后序）遍历**（左-右-根）；D `abcdefghijklmo` 接近**层序遍历**（原选项文本少写了第 $5$ 层的 `n`）。

### Huffman 最佳前缀码的平均位数

【单选题】设 $6$ 个字母在通信中出现的频率如下：$a:35\%$，$b:15\%$，$c:20\%$，$d:10\%$，$e:15\%$，$f:5\%$，用 Huffman 算法求传输它们的最佳前缀码。在这个前缀码中，编码一个字母需要的平均位数是多少？

- A. $2$
- B. $2.45$
- C. $2.43$
- D. $3$

> **补充解答**　**B**
>
> 每次从当前权值集合中取出最小的两个结点合并，直至只剩一棵树：
>
> 1. 初始权值：$\{f:5,\; d:10,\; b:15,\; e:15,\; c:20,\; a:35\}$
> 2. 合并 $f(5) + d(10) = 15$，剩余 $\{15(fd),\; 15(b),\; 15(e),\; 20(c),\; 35(a)\}$
> 3. 合并 $15(b) + 15(e) = 30$，剩余 $\{15(fd),\; 20(c),\; 30(be),\; 35(a)\}$
> 4. 合并 $15(fd) + 20(c) = 35$，剩余 $\{30(be),\; 35(fdc),\; 35(a)\}$
> 5. 合并 $30(be) + 35(a) = 65$，剩余 $\{35(fdc),\; 65(bea)\}$
> 6. 合并 $35(fdc) + 65(bea) = 100$，构造完成。
>
> ![Huffman 树：根 100，左子树 35（分出 15 与叶 c·20，15 再分出 f·5 与 d·10），右子树 65（分出 30 与叶 a·35，30 再分出 b·15 与 e·15）；左边标 0、右边标 1](/images/dm23-huffman-v2.svg)
>
> *图：Huffman 树，结点内为权值，叶结点写作“字母·权值”；左边标 0、右边标 1。*
>
> 从根出发，向左记 0，向右记 1。图中可读出一组最佳前缀码，$a=11$，$b=100$，$c=01$，$d=001$，$e=101$，$f=000$。每个字母都在叶子上，因此到达一个字母后就可以回到根，从下一位开始解码。
>
> 此时各字母编码长度（深度）为：$a:2$，$c:2$，$b:3$，$e:3$，$d:3$，$f:3$。平均位数（加权路径长度 / 总频率）为：
>
> $$
> L = 0.35 \times 2 + 0.20 \times 2 + (0.15 + 0.15 + 0.10 + 0.05) \times 3 = 0.70 + 0.40 + 1.35 = 2.45
> $$

> **补充说明**：合并同权值节点时选法不同（例如第 3 步先合并 $fd(15)+b(15)=30$，最后把 $a(35)$ 放在根的直接子结点上，深度为 $a:1,\; b,c,e:3,\; d,f:4$），所得平均码长为 $0.35 \times 1 + 0.50 \times 3 + 0.15 \times 4 = 2.45$。虽然具体的 0/1 码字和树形可能不唯一，但 Huffman 算法的**最小平均码长唯一**，恒为 $2.45$。

## 填空与短答

第 2、6、10 题分别与前面的五阶无向完全图、幂集和连通平面图题合并。

### 1. 从 $a$ 到 $z$ 的最短距离

![带权图左端是 a，右端是 z，中间三列依次为 b、c，d、e 和 f、g](/images/dm23-path.png)

> **补充解答**
>
> 从 $a$ 出发，沿边记录到每个点的暂定距离，每次确定其中最小的一个。先得到 $c=3$、$b=4$。经过 $c$ 到 $b$ 要走 $3+2=5$，保留原来的 4。经过 $b$ 到 $d$ 得 7，再沿竖边到 $e$ 只需 8，优于从 $c$ 直接到 $e$ 的 11。
>
> 从 $d$ 走到 $f$ 要花 12，改经 $e$ 只需 $8+3=11$。到 $g$ 的距离为 $\min(8+5,11+2)=13$。最后比较两条进入 $z$ 的边，$\min(11+4,13+3)=15$。沿更新距离的前驱倒推，得到 $a\to b\to d\to e\to f\to z$。

### 3. 公式的类型

依次判断 $p\lor q$、$\neg p\lor p$、$\neg p\land p$ 的类型。

> **补充解答**　第一式仅在两者都假时为假，是可满足的偶然式。第二式恒真，是重言式。第三式恒假，是矛盾式。

### 4. 有些狗喜欢所有的鱼

令 $F(x)$ 表示「$x$ 是鱼」，$M(x)$ 表示「$x$ 是狗」，$H(x,y)$ 表示「$x$ 喜欢 $y$」。将题中命题符号化。

> **补充解答**
>
> $$
> \exists x\bigl(M(x)\land\forall y(F(y)\to H(x,y))\bigr).
> $$
>
> 外层固定同一只狗，内层再让 $y$ 遍历论域。交换两个量词后，每条鱼可以对应不同的狗。

### 7. 关系的复合

Let $A=\{a,b,c,d\}$, $f$ is a relation on $A$, $f=\{(a,a),(d,b),(b,d),(c,c)\}$. 求 $f\circ f$。

> **补充解答**　$a,c$ 各有自环，$b,d$ 互换。连续走两步，每个元素都恰好回到自己，所以 $f\circ f=\{(a,a),(b,b),(c,c),(d,d)\}$。

### 8. 自反闭包

集合 $A=\{1,2,3,4\}$ 上的关系 $R=\{(1,1),(2,2),(2,3),(4,4)\}$，求它的自反闭包。

> **补充解答**　只缺 $(3,3)$，补上后得到 $\{(1,1),(2,2),(2,3),(3,3),(4,4)\}$。$(3,2)$ 与自反性无关。

### 9. 正则图的边数

10 阶 3 正则图有多少条边？

> **补充解答**　由握手定理，$2|E|=10\times3=30$，故有 15 条边。

## 计算与证明

### 1. 真值表与异或

写出公式 $\bigl(p\lor(r\land q)\bigr)\leftrightarrow(p\oplus\neg r)$ 的真值表。

> **解答**
>
> | $p$ | $q$ | $r$ | $\neg r$ | $r\land q$ | $p\lor(r\land q)$ | $p\oplus\neg r$ | 全式 |
> | --- | --- | --- | --- | --- | --- | --- | --- |
> | T | T | T | F | T | T | T | T |
> | T | T | F | T | F | T | F | F |
> | T | F | T | F | F | T | T | T |
> | T | F | F | T | F | T | F | F |
> | F | T | T | F | T | T | F | F |
> | F | T | F | T | F | F | T | F |
> | F | F | T | F | F | F | F | T |
> | F | F | F | T | F | F | T | F |

> **误区**　异或在两端取值相异时为真，等价在两端取值相同时为真。第七行的左右两式均假，整式为真。

### 2. 补集、并、交、差和对称差

全集为 $\{1,2,3,4,5,6\}$，$A=\{1,3,5\}$，$B=\{1,2,3\}$。求下列集合。

> **解答**
>
> $$
> \begin{aligned}
> \overline A&=\{2,4,6\},& A\cup B&=\{1,2,3,5\},\\
> A\cap B&=\{1,3\},& A-B&=\{5\},\\
> B-A&=\{2\},& A\oplus B&=\{2,5\}.
> \end{aligned}
> $$

> **补充说明**　对称差只留下恰好属于一个集合的元素，即 $(A-B)\cup(B-A)$。

### 4. 用三种方法证明德摩根律

**原题**　证明 $\overline{A\cap B}=\overline A\cup\overline B$。

> **证明**
>
> **方法一　隶属表**
>
> 用 1 表示元素属于该集合，0 表示不属于。第四列与最后一列逐行相同。
>
> | $A$ | $B$ | $A\cap B$ | $\overline{A\cap B}$ | $\overline A$ | $\overline B$ | $\overline A\cup\overline B$ |
> | --- | --- | --- | --- | --- | --- | --- |
> | 1 | 1 | 1 | 0 | 0 | 0 | 0 |
> | 1 | 0 | 0 | 1 | 0 | 1 | 1 |
> | 0 | 1 | 0 | 1 | 1 | 0 | 1 |
> | 0 | 0 | 0 | 1 | 1 | 1 | 1 |
>
> **方法二　集合描述法**
>
> $$
> \begin{aligned}
> \overline{A\cap B}
> &=\{x\mid x\notin A\cap B\}\\
> &=\{x\mid\neg(x\in A\land x\in B)\}\\
> &=\{x\mid\neg(x\in A)\lor\neg(x\in B)\}\\
> &=\{x\mid x\notin A\lor x\notin B\}\\
> &=\{x\mid x\in\overline A\lor x\in\overline B\}\\
> &=\overline A\cup\overline B.
> \end{aligned}
> $$
>
> **方法三　双向包含**
>
> 任取 $x\in\overline{A\cap B}$，则 $x\notin A\cap B$，即 $x\in A$ 与 $x\in B$ 不能同时成立。故 $x\notin A$ 或 $x\notin B$，从而 $x\in\overline A\cup\overline B$，左边包含于右边。
>
> 反过来，任取 $x\in\overline A\cup\overline B$，则 $x\in\overline A$ 或 $x\in\overline B$，即 $x\notin A$ 或 $x\notin B$。因此 $\neg(x\in A\land x\in B)$，即 $x\notin A\cap B$，于是 $x\in\overline{A\cap B}$。右边也包含于左边，故两集合相等。

### 5. 平方函数何时可逆

证明从非负实数集到非负实数集的函数 $f(x)=x^2$ 可逆。

**证明**　先证单射。任取非负实数 $x,y$，若 $f(x)=f(y)$，则 $x^2=y^2$，所以 $(x+y)(x-y)=0$。由 $x,y$ 均非负，得 $x=y$。

再证满射。对每个非负实数 $x$，都有非负实数 $\sqrt{x}$ 满足 $(\sqrt{x})^2=x$。所以 $f$ 是满射，也是双射，因而可逆。

> **补充说明**　反函数为 $f^{-1}(x)=\sqrt x$。若允许负数作为输入，$1$ 和 $-1$ 的像相同，单射性随即失效。

### 6. 自反闭包与对称闭包可以交换吗

**原题**　证明 $r(s(R))=s(r(R))$。

**证明**　设 $R$ 是集合 $A$ 上的关系，$D=\{(x,x)\mid x\in A\}$。有

$$
\begin{aligned}
s(r(R))&=s(R\cup D)\\
&=(R\cup D)\cup(R\cup D)^{-1}\\
&=(R\cup D)\cup(R^{-1}\cup D^{-1})\\
&=(R\cup R^{-1})\cup(D\cup D^{-1})\\
&=s(R)\cup D=r(s(R)).
\end{aligned}
$$

> **理解关键**　自反闭包补自环，对称闭包补反向边。自环反向后仍是原自环，所以 $D^{-1}=D$。课件图中把 $D$ 的取值条件写成了 $x\in R$，这里按底集 $A$ 写出恒等关系。

### 7. 哈斯图中的界与极值

对图中三个子集分别求极小元、极大元、最小元、最大元、下界、上界、最大下界与最小上界。

![哈斯图从 a 向上分成 b、c 两支，b 与 c 都通往 e，最上方 h 与 i 不可比](/images/dm23-order.png)

> **解答**
>
> 沿连线向上读偏序。表中列出所有符合条件的元素，横线表示不存在。
>
> | 项目 | $\{a,b,c\}$ | $\{b,c,d,g\}$ | $\{h,i\}$ |
> | --- | --- | --- | --- |
> | 极小元 | $a$ | $b,c$ | $h,i$ |
> | 极大元 | $b,c$ | $g$ | $h,i$ |
> | 最小元 | $a$ | — | — |
> | 最大元 | — | $g$ | — |
> | 下界 | $a$ | $a$ | $a,b,c,d,e,g$ |
> | 上界 | $e,g,i,h$ | $g,i,h$ | — |
> | 最大下界 | $a$ | $a$ | $g$ |
> | 最小上界 | $e$ | $g$ | — |

> **误区**　极值在子集内部找，界在整个偏序集中找。$b,c$ 都能向上走到 $e$，所以第一列有最小上界 $e$。但 $e$ 不属于该子集，不能充当它的最大元。

### 8. 树的边数与唯一通路

证明有 $n$ 个顶点的树有 $n-1$ 条边。

**证明**　树是平面图，没有圈，平面上只有一个区域。将 $r=1$ 代入欧拉公式 $r=e-v+2$，得到 $1=e-n+2$，即 $e=n-1$。

### 树的唯一通路与边数条件

**原题**　设无向图 $G=\langle V,E\rangle$ 有 $n$ 个顶点、$m$ 条边。证明下面两条等价。

1. 每对不同顶点之间有唯一的简单通路。
2. $G$ 连通且 $n=m+1$。

> **证明**　**从 1 推出 2**　若图不连通，从两个不同的连通分支中各取一个顶点，它们之间没有通路，矛盾。下面对顶点数归纳。$n=1$ 时 $m=0$。假设 $k$ 个顶点时已有 $k-1$ 条边。从这 $k$ 个顶点扩充到 $k+1$ 个顶点时，新顶点必须连回原图。若它通过两条边分别接到 $u,v$，从 $v$ 到新顶点就既可以直达，也可以沿原图中从 $v$ 到 $u$ 的通路再走到新顶点，与唯一性矛盾。因此只多一条边，共 $k$ 条。

> **补充证明**　归纳时要说明任给的图为什么能这样拆开。取一条最长简单通路，它的端点没有通往通路外的邻点，否则可以延长。它也不能连向通路上除相邻点外的其他顶点，否则出现圈，圈上两点之间就有两条简单通路。因此端点是叶子。删去它及唯一关联边，其余顶点间的原有简单通路全部保留，正好可以使用归纳假设。

> **证明**　**从 2 推出 1**　$n=1,2$ 时结论显然。假设 $n=k$ 时结论成立。当 $n=k+1$ 时，$m=k$。删去一片叶子及其关联边，剩下的连通图有 $k$ 个顶点、$k-1$ 条边，由归纳假设任意两点之间有唯一简单通路。将叶子接回顶点 $u$，任何其他顶点到这片叶子都必须先沿唯一的简单通路到达 $u$，再经过刚接回的边。叶子也不可能成为其余两点间简单通路的中间顶点。结论成立。

> **补充证明**　这次只知道连通与边数。因为度数和 $2m=2n-2<2n$，至少有一个顶点度数小于 2。连通且 $n\ge2$ 时没有孤立点，这个顶点的度数恰为 1。

### 9. 七门考试怎样排期

期末考试有 7 门课。选了课程 1 的同学中有人也选了 2、3、4、7，选了 2 的同学中有人也选了 3、4、5、7，选了 3 的同学中有人也选了 4、6、7，选了 4 的同学中有人也选了 5、6，选了 5 的同学中有人也选了 6、7。至少要安排几个时间段才能避免考试冲突？

> **补充解答**　课程 1、2、3、4 两两冲突，至少需要四个时段。按下图的四种颜色分组，同色课程没有共同考生，故四个时段足够。

![七门课程的冲突图，中间标出四阶完全子图，右侧依次给课程着色](/images/dm23-color.png)

左图用边连接有共同考生的两门课。中间的红边标出课程 $1,2,3,4$ 组成的 $K_4$，这四门必须分开考。右下图给出四种颜色，按同色分组即可安排为 $\{1,6\}$、$\{2\}$、$\{3,5\}$、$\{4,7\}$。最少需要 **4 个时间段**。

![按题干列出的 15 对冲突连边，深色粗线连接课程 1 至 4。同色课程在同一时段考试，四组依次为 1 和 6、2、3 和 5、4 和 7。](/images/dm23-exams-v2.svg)

*图：按题干 15 对冲突边重画的排期图；粗线标出 $K_4$，同色分组 $\{1,6\},\{2\},\{3,5\},\{4,7\}$ 给出四时段方案。*

**读图**　先看粗线。课程 $1,2,3,4$ 两两冲突，至少要分四场。再看同色的点，它们之间都没有连线。上方原图还画出了 $6$ 与 $7$ 的连线，题干没有列出这对冲突。这张补充图按题干绘制，两种情况下这份排期都可行。

> **理解关键**　课程 $1,2,3,4$ 构成 $K_4$，给出“至少 4 个时段”的下界；给出的四时段方案达到上界 4。下界与上界相等，才能断定最少就是 4 个时段。

### 八座城市的铁路网

要在图中 8 个城市之间铺设铁轨，要求各城市之间直接或间接可达。边权表示城市间距离，求总距离最小的铺设方案。

![八城铁路候选线路，左侧 A、B、E、G 与右侧 C、D、F、H 之间有三条跨区边](/images/dm23-rail.png)

> **补充解答**　沿图从短边开始，只有连接两个不同连通分支的边才加入。先选 $EG$，长度为 1。再选长度为 2 的 $AB,BE,EF,FH,HD$。此时除 $C$ 外的七座城市已经连通。
>
> $C$ 可以通过 $CF$ 或 $CD$ 接入，两条边的长度都是 3，任选其一。共选七条边，总长为 $1+5\times2+3=14$。图中只有一条长度为 1 的边，其余边至少为 2，且连接 $C$ 必须用一条至少为 3 的边，因此 14 也是下界。

### 用二元有序树写出波兰记法

用二元有序树表示 $\neg(p\land q)\leftrightarrow(p\lor\neg q)$，写出波兰记法和逆波兰记法。

**解**　由底向上构造。先构造 $p\land q$、$p$ 和 $\neg q$ 的子树，再构造 $\neg(p\land q)$ 与 $p\lor\neg q$ 的子树，最后把它们依次作为根结点 $\leftrightarrow$ 的左、右子树。

![等价联结词为根，左子树对合取取反，右子树把 p 与非 q 作析取](/images/dm23-polish.png)

> **补充解答**
>
> - 前序遍历先读根，再读左、右子树，得到波兰记法 $\leftrightarrow\;\neg\;\land\;p\;q\;\lor\;p\;\neg\;q$。
> - 后序遍历最后读根，得到逆波兰记法 $p\;q\;\land\;\neg\;p\;q\;\neg\;\lor\;\leftrightarrow$。

## 课堂小结

- **命题逻辑**先抓主联结词和括号，再谈真值与等价。“只有 $p$ 才 $q$”写成 $q\to p$；$p\to q$ 只在 $1\to0$ 时为假；双向蕴含与异或可按“同真同假、恰有一真”展开。判断永真、等值或求成真赋值时，优先等值化简；求主范式时补齐每个变元并利用幂等律去重，主析取与主合取的编号集合互为补集。推理证明先看结论形状：蕴含式可用附加前提（CP），结论是否定或存在式常用归谬，子句集用归结；每一步都要写出依据，避免把肯定后件、否定前件当作有效规则。
- **谓词逻辑**的关键是“域—谓词—量词辖域”。全总个体域下，全称命题用特性谓词配蕴含，存在命题用合取；同一个字母在不同的辖域中可以同时有约束和自由两种身份，换名前先看清哪一处被哪个量词约束，前束化时先消除同名捕获。量词分配与移出都有方向：$\forall$ 对 $\land$、$\exists$ 对 $\lor$ 可双向分配，交叉分配只有单向蕴含；把量词移过蕴含时要检查 $B$ 是否含自由 $x$，并注意“前件翻、后件不变”。自然推理中记清 UI、EI、UG、EG 的条件，存在例示的常元必须全新，前提中全称与存在并存时通常先 EI 后 UI。
- **集合**要把“元素属于集合”和“集合包含于集合”分开：判断 $\in$ 看右侧是否列出该对象，判断 $\subseteq$ 看左侧每个元素是否都在右侧；$\varnothing$ 与 $\{\varnothing\}$、$P(\varnothing)$ 的层级尤其容易混。集合恒等式先用“交补/并补”把差与补化开，必要时回到“任取 $x$，把属于左边等价变形为属于右边”的元素法。子集个数、幂集个数与笛卡儿积计数分别对应 $2^n$、$2^{|A|}$ 与 $|A||B|$，反例优先取小集合或空集。
- **关系与函数**先确定底集和有序对，再谈运算与性质。复合按“先右后左”计算，矩阵用布尔积；对并满足分配律，对交只有包含关系，逆运算会把复合顺序倒过来。把五种性质翻译成图或矩阵特征（对角线、转置、$R\circ R\subseteq R$）可减少逐对检查；闭包分别补对角线、反向边和路径端点，等价闭包按 $t(s(r(R)))$ 求。偏序中极大（小）元在子集内找，上、下界在整个偏序集中找；确界是界中的最小（大）者，可以与最大（小）元不同。函数判断先查定义域覆盖与单值性，再按陪域检查单射、满射；满射与陪域有关，双射才可逆。
- **图论**以握手定理和矩阵表示为主线：环贡献 2 度，奇数度顶点有偶数个；$A^k$ 的元素计数的是长度恰为 $k$ 的通路数，可达矩阵先把正长度可达补上零长度；无向图的连通性、割点与桥要从删点/删边后分支数是否增加判断，并检查极小性。特殊图中，欧拉图看边（连通且全为偶度），哈密顿图看顶点（必要条件用于排除，充分条件不满足时需另证）；最短路径用非负权的 Dijkstra，中国邮路通过配对奇点并检查回路重复边，匹配用增广路翻转，平面图用 $n-e+f=2$ 及其推论，着色用完全子图给下界、具体方案给上界。
- **树**的六条等价刻画可统一为“连通、无回路、边数 $n-1$ 三者中任取两条”；生成树保持连通并删去回路边。最小生成树按权从小到大只选连接不同分支的边；若要最大间隔的 $k$ 聚类，可删去最小生成树中最重的 $k-1$ 条边。根树按出度区分叶与分支点，前序、中序、后序只改变“根”相对左右子树的位置；$m$ 元正则树用 $n=mi+1$、$l=(m-1)i+1$ 两个关系式统一推导，Huffman 树可用所有分支点权值之和求带权路径长度，前缀码的码字必须都在叶子上。
- 证明与计算题的检查顺序可以固定为：**先看条件与量词，再找不变量或上/下界，最后用反例、构造或等式把结论扣紧**。求最优值时必须同时说明“任何方案不能更好”（下界）和“给出的方案确实做到”（上界）。
