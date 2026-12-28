---
slug: "44-chapter-04-exercises"
title: "第四章总习题（一元函数积分学）"
summary: "第四章《总习题（4）》全 30 题的原题、教材答案提示与逐题补充解答：原函数与可积性概念辨析、不定积分与定积分计算、变限积分求导与单调性、中值定理与积分不等式证明、反常积分、几何与物理应用。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "总习题四"
tags:
  - "数学分析"
sources:
  - kind: article
    title: "第四章总习题原图（第 245–250 页）"
    url: "https://drive.google.com/drive/folders/1fA9a7lEAXbXCGLh_j4FTwc8ajHahhurD"
---

> 第四章《总习题（4）》共 30 题（对应教材第 245–250 页）。每小题均保留完整印刷题面并紧附补充解答与教材答案/提示；对教材第 6（1）、27、28 题的答案印刷偏差以及第 5（5）、9 题的隐含条件在对应解答中已作说明。

## 第 1 题

<!-- homework-topic: 是非题：原函数、可积性与定积分概念 -->

是非题：

**（1）** 若 $f(x),g(x)\in C[a,b]$，且 $f(x)<g(x)$，则当 $a<b$ 时，必有 $\displaystyle\int_a^b f(x)\,\mathrm dx<\int_a^b g(x)\,\mathrm dx$。

> **补充解答**
>
> **结论**：是。
>
> **思路**：把严格不等式移到一侧构造连续正函数 $h(x)=g(x)-f(x)$，利用闭区间上连续函数的最值定理拿到一个严格大于 $0$ 的常数下界，再由定积分保号性得出严格不等号。
>
> 令 $h(x)=g(x)-f(x)$。由 $f,g\in C[a,b]$ 知 $h\in C[a,b]$，且在 $[a,b]$ 上恒有 $h(x)>0$。根据闭区间上连续函数的最值定理，$h$ 在 $[a,b]$ 上必取到最小值
>
> $$
> m=\min_{x\in[a,b]}h(x)>0.
> $$
>
> 又 $a<b$，故由定积分的保序性得
>
> $$
> \int_a^b\bigl[g(x)-f(x)\bigr]\,\mathrm dx=\int_a^b h(x)\,\mathrm dx\ge m(b-a)>0,
> $$
>
> 移项即得 $\displaystyle\int_a^b f(x)\,\mathrm dx<\int_a^b g(x)\,\mathrm dx$。
>
> **教材答案**：是。

> **易错点**　设 $a<b$ 且连续函数满足 $f\le g$。只要有一点满足 $f(x)<g(x)$，连续性就保证在它附近有一段正长度的区间使 $g-f$ 严格为正，因此两积分仍严格不等。只有 $f\equiv g$ 时两积分才相等。若 $a=b$，两积分都为零。

**（2）** 若 $f(x)$ 的某个原函数为常数，则 $f(x)\equiv 0$。

> **补充解答**
>
> **结论**：是。
>
> **思路**：直接按原函数定义求导即可。
>
> 设 $F(x)\equiv C$（$C$ 为常数）是 $f(x)$ 在其定义区间上的一个原函数，则按原函数定义，对该区间内任意 $x$ 均有
>
> $$
> f(x)=F'(x)=(C)'=0,
> $$
>
> 即 $f(x)\equiv 0$。
>
> **教材答案**：是。

**（3）** 一切初等函数在其定义区间上都有原函数。

> **补充解答**
>
> **结论**：是。
>
> **思路**：把“初等函数 $\to$ 连续 $\to$ 有原函数”这条链条接起来，同时区分“存在原函数”与“原函数是初等函数”。
>
> 任何初等函数在其**定义区间**（包含于定义域内的区间）上都是连续的；而区间上的连续函数必存在原函数（任取区间内一点 $x_0$，变上限积分 $F(x)=\displaystyle\int_{x_0}^x f(t)\,\mathrm dt$ 就是它的一个原函数）。因此一切初等函数在其定义区间上都有原函数。
>
> **教材答案**：是。

> **易错点**：不要把“有原函数”误解为“原函数仍是初等函数”。例如 $e^{-x^2}$、$\dfrac{\sin x}{x}$ 在其定义区间上都有原函数，只是这些原函数不能用初等函数表示。另外题目特意写的是“定义区间”而非“定义域”，排除了定义域退化为孤立点的情形。

**（4）** 若 $f(x)$ 在某一区间内不连续，则在这个区间内 $f(x)$ 必无原函数。

> **补充解答**
>
> **结论**：非。
>
> **思路**：连续只是存在原函数的充分条件，而非必要条件。虽然有第一类间断点的函数不能成为导函数（受达布介值性质限制），但带有第二类振荡间断点的函数完全可以有原函数，直接构造经典的 $x^2\sin\dfrac{1}{x}$ 反例即可。
>
> 在区间 $(-\infty,+\infty)$ 上令
>
> $$
> F(x)=
> \begin{cases}
> x^2\sin\frac{1}{x}, & x\neq 0,\\
> 0, & x=0.
> \end{cases}
> $$
>
> 当 $x\neq 0$ 时，$F'(x)=2x\sin\dfrac{1}{x}-\cos\dfrac{1}{x}$；当 $x=0$ 时，由导数定义有
>
> $$
> F'(0)=\lim_{x\to 0}\frac{x^2\sin\frac{1}{x}-0}{x}=\lim_{x\to 0}x\sin\frac{1}{x}=0.
> $$
>
> 记 $f(x)=F'(x)$，则 $F(x)$ 是 $f(x)$ 在 $\mathbb R$ 上的原函数；然而 $\displaystyle\lim_{x\to 0}f(x)$ 不存在（$\cos\dfrac{1}{x}$ 剧烈振荡），故 $f(x)$ 在 $x=0$ 处不连续。命题不成立。
>
> **教材答案**：非。

> **易错点**：有可去间断点或跳跃间断点（第一类间断点）的函数在包含该点的区间上确实无原函数，但第二类振荡间断点并不排斥原函数的存在。

**（5）** 定积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 的几何意义为：介于函数 $f(x)$ 的曲线，$x$ 轴与 $x=a$、$x=b$ 之间的曲边梯形的面积。

> **补充解答**
>
> **结论**：非。
>
> **思路**：检查定积分的符号规则。定积分是“有向面积的代数和”，只有在 $a<b$ 且 $f(x)\ge 0$ 时才等于曲边梯形的几何面积。
>
> 当 $a<b$ 时，定积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 的几何意义是曲线 $y=f(x)$、$x$ 轴与直线 $x=a,x=b$ 所围图形面积的**代数和**：$x$ 轴上方的面积取正号，$x$ 轴下方的面积取负号（若 $a>b$ 还会整体反号）。例如 $\displaystyle\int_{-\pi}^{\pi}\sin x\,\mathrm dx=0$，而对应的几何面积为 $4$。原说法漏掉了 $f(x)\ge 0$（以及 $a<b$）的条件，故错。
>
> **教材答案**：非。

**（6）** 若 $\displaystyle\int_a^b f(x)\,\mathrm dx=0$，则在 $[a,b]$ 上必有 $f(x)\equiv 0$。

> **补充解答**
>
> **结论**：非。
>
> **思路**：反例有两类：一是正负抵消的连续函数，二是非负但个别点非零的不连续函数。
>
> 反例 1（正负抵消）：取 $f(x)=x$，$[a,b]=[-1,1]$，则 $\displaystyle\int_{-1}^1 x\,\mathrm dx=0$，但 $f(x)\not\equiv 0$。
>
> 反例 2（非负但不连续）：在 $[0,1]$ 上令 $f(0)=1$，其余点 $f(x)=0$，则 $\displaystyle\int_0^1 f(x)\,\mathrm dx=0$，但 $f(x)\not\equiv 0$。
>
> **教材答案**：非。

> **易错点**：要由 $\displaystyle\int_a^b f(x)\,\mathrm dx=0$ 推出 $f(x)\equiv 0$，必须同时满足 $f(x)\in C[a,b]$ 且 $f(x)$ 在 $[a,b]$ 上保号（恒 $\ge 0$ 或恒 $\le 0$），缺一不可。

**（7）** 若 $f(x)$ 与 $g(x)$ 在 $[a,b]$ 上都不可积，则 $f(x)+g(x)$ 在 $[a,b]$ 上必定不可积。

> **补充解答**
>
> **结论**：非。
>
> **思路**：两个不可积函数的“坏行为”可以在相加时精确抵消，用狄利克雷函数 $D(x)$ 与 $-D(x)$ 即可举出反例。
>
> 设 $a<b$，取狄利克雷函数
>
> $$
> f(x)=D(x)=
> \begin{cases}
> 1, & x\in\mathbb Q,\\
> 0, & x\notin\mathbb Q,
> \end{cases}
> \qquad g(x)=-D(x).
> $$
>
> $f(x)$ 与 $g(x)$ 在 $[a,b]$ 上都不可积，但 $f(x)+g(x)\equiv 0$ 是常函数，在 $[a,b]$ 上显然可积。故命题不成立。
>
> **教材答案**：非。

**（8）** 若 $f(x)$ 在 $[a,b]$ 上可积，而 $g(x)$ 在 $[a,b]$ 上不可积，则 $f(x)+g(x)$ 在 $[a,b]$ 上必定不可积。

> **补充解答**
>
> **结论**：是。
>
> **思路**：看到“一个好、一个坏，问和是好是坏”，标准动作是反证法配合可积函数的线性性（差仍可积）。
>
> 用反证法。假设 $h(x)=f(x)+g(x)$ 在 $[a,b]$ 上可积。因为 $f(x)$ 在 $[a,b]$ 上可积，而两个可积函数之差仍可积，所以
>
> $$
> g(x)=h(x)-f(x)
> $$
>
> 在 $[a,b]$ 上必定可积，这与已知“$g(x)$ 在 $[a,b]$ 上不可积”矛盾。因此 $f(x)+g(x)$ 在 $[a,b]$ 上必定不可积。
>
> **教材答案**：是。

**（9）** 若 $f(x)$ 在 $(a,b)$ 内有原函数，则 $f(x)$ 在 $[a,b]$ 上必定可积。

> **补充解答**
>
> **结论**：非。
>
> **思路**：闭区间 $[a,b]$ 上黎曼可积的必要条件是**有界**。在开区间 $(a,b)$ 内有原函数甚至在闭区间 $[a,b]$ 上处处有原函数，都不能保证 $f$ 在 $[a,b]$ 上有界。
>
> 反例 1（端点无界）：在 $[0,1]$ 上定义
>
> $$
> f(x)=
> \begin{cases}
> \frac{1}{2\sqrt{x}}, & x\in(0,1],\\
> 0, & x=0.
> \end{cases}
> $$
>
> 在 $(0,1)$ 内，$F(x)=\sqrt{x}$ 是 $f(x)$ 的原函数；但 $f(x)$ 在 $[0,1]$ 上无界（$x\to 0^+$ 时 $f(x)\to+\infty$），故在 $[0,1]$ 上黎曼不可积。
>
> 反例 2（即使在闭区间 $[0,1]$ 上处处有原函数也不行）：取 $F(x)=x^2\sin\dfrac{1}{x^2}$（$x\neq 0$），$F(0)=0$，则 $f(x)=F'(x)$ 在 $[0,1]$ 上处处存在，但 $x\to 0^+$ 时 $f(x)=2x\sin\dfrac{1}{x^2}-\dfrac{2}{x}\cos\dfrac{1}{x^2}$ 无界，同样不可积。
>
> **教材答案**：非。

> **易错点**：不要把“存在原函数”和“黎曼可积”划等号——两者互不包含：有跳跃间断点的阶梯函数可积却无原函数，无界导函数有原函数却不可积。

## 第 2 题

<!-- homework-topic: 填空题：原函数、对称积分与换元 -->

填空题：

**（1）** 设 $e^{-x^2}$ 是 $f(x)$ 的一个原函数，且 $f'(x)$ 连续，则 $\displaystyle\int x f'(x)\,\mathrm dx=$ \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：被积式是 $x f'(x)$，立刻用分部积分把导数从 $f'$ 转移到 $x$ 上，变成直接用原函数 $e^{-x^2}$ 与 $f(x)=(e^{-x^2})'$ 表示的结果。
>
> 因为 $e^{-x^2}$ 是 $f(x)$ 的一个原函数，所以
>
> $$
> \int f(x)\,\mathrm dx=e^{-x^2}+C,\qquad f(x)=\left(e^{-x^2}\right)'=-2xe^{-x^2}.
> $$
>
> 对 $\displaystyle\int x f'(x)\,\mathrm dx$ 分部积分，取 $u=x$，$\mathrm dv=f'(x)\,\mathrm dx$，则 $\mathrm du=\mathrm dx$，$v=f(x)$：
>
> $$
> \begin{aligned}
> \int x f'(x)\,\mathrm dx
> &=x f(x)-\int f(x)\,\mathrm dx\\
> &=x\left(-2xe^{-x^2}\right)-e^{-x^2}+C\\
> &=-2x^2 e^{-x^2}-e^{-x^2}+C.
> \end{aligned}
> $$
>
> **教材答案**：$-2x^2 e^{-x^2}-e^{-x^2}+C$。

> **易错点**：不要把“$e^{-x^2}$ 是 $f(x)$ 的原函数”看反成“$f(x)=e^{-x^2}$”。原函数求导才得到被积函数 $f(x)=-2xe^{-x^2}$。

**（2）** 设 $f(x)$ 连续，且 $f(x)=x+2\displaystyle\int_0^1 f(t)\,\mathrm dt$，则 $f(x)=$ \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：定积分 $\displaystyle\int_0^1 f(t)\,\mathrm dt$ 是一个与 $x$ 无关的**常数**，把它设为未知数 $A$，再两边在 $[0,1]$ 上积分列方程解出 $A$。
>
> 记常数 $A=\displaystyle\int_0^1 f(t)\,\mathrm dt$，则 $f(x)=x+2A$。两边对 $x$ 从 $0$ 到 $1$ 积分：
>
> $$
> A=\int_0^1 f(x)\,\mathrm dx=\int_0^1 (x+2A)\,\mathrm dx=\left[\frac{x^2}{2}+2Ax\right]_0^1=\frac{1}{2}+2A.
> $$
>
> 解得 $A=-\dfrac{1}{2}$，代回得
>
> $$
> f(x)=x-1.
> $$
>
> **教材答案**：$x-1$。

**（3）** $\displaystyle\int_{-\frac{1}{2}}^{\frac{1}{2}}\left[\dfrac{\sin x}{x^6+1}+\sqrt{\ln^2(1-x)}\right]\mathrm dx=$ \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：积分区间 $\left[-\dfrac{1}{2},\dfrac{1}{2}\right]$ 关于原点对称，先检查奇偶性消去第一项；第二项的根号开出来必须加绝对值 $\lvert\ln(1-x)\rvert$，再按正负分界点 $x=0$ 分段。
>
> 第一项 $\dfrac{\sin x}{x^6+1}$ 在 $\left[-\dfrac{1}{2},\dfrac{1}{2}\right]$ 上连续且为奇函数，故
>
> $$
> \int_{-\frac{1}{2}}^{\frac{1}{2}}\frac{\sin x}{x^6+1}\,\mathrm dx=0.
> $$
>
> 第二项 $\sqrt{\ln^2(1-x)}=\lvert\ln(1-x)\rvert$：
>
> - 当 $x\in\left[-\dfrac{1}{2},0\right]$ 时，$1-x\in\left[1,\dfrac{3}{2}\right]$，故 $\ln(1-x)\ge 0$；
> - 当 $x\in\left[0,\dfrac{1}{2}\right]$ 时，$1-x\in\left[\dfrac{1}{2},1\right]$，故 $\ln(1-x)\le 0$。
>
> 拆成两段并令 $u=1-x$（$\mathrm dx=-\mathrm du$）：
>
> $$
> \begin{aligned}
> \int_{-\frac{1}{2}}^{\frac{1}{2}}\lvert\ln(1-x)\rvert\,\mathrm dx
> &=\int_{-\frac{1}{2}}^{0}\ln(1-x)\,\mathrm dx-\int_{0}^{\frac{1}{2}}\ln(1-x)\,\mathrm dx\\
> &=\int_{1}^{\frac{3}{2}}\ln u\,\mathrm du-\int_{\frac{1}{2}}^{1}\ln u\,\mathrm du.
> \end{aligned}
> $$
>
> 利用 $\displaystyle\int \ln u\,\mathrm du=u\ln u-u+C$（分部积分：$u_{\text{原}}=\ln u,\mathrm dv=\mathrm du$）分别代入上下限：
>
> $$
> \begin{aligned}
> \int_{1}^{\frac{3}{2}}\ln u\,\mathrm du
> &=\left[u\ln u-u\right]_{1}^{\frac{3}{2}}
> =\left(\frac{3}{2}\ln\frac{3}{2}-\frac{3}{2}\right)-(0-1)
> =\frac{3}{2}\ln 3-\frac{3}{2}\ln 2-\frac{1}{2},\\
> -\int_{\frac{1}{2}}^{1}\ln u\,\mathrm du
> &=-\left[u\ln u-u\right]_{\frac{1}{2}}^{1}
> =-\left[(0-1)-\left(\frac{1}{2}\ln\frac{1}{2}-\frac{1}{2}\right)\right]
> =\frac{1}{2}-\frac{1}{2}\ln 2.
> \end{aligned}
> $$
>
> 两式相加，$-\dfrac{1}{2}$ 与 $+\dfrac{1}{2}$ 抵消，得
>
> $$
> \int_{-\frac{1}{2}}^{\frac{1}{2}}\left[\frac{\sin x}{x^6+1}+\sqrt{\ln^2(1-x)}\right]\mathrm dx=\frac{3}{2}\ln 3-2\ln 2.
> $$
>
> **教材答案**：$\dfrac{3}{2}\ln 3-2\ln 2$。

> **易错点**：最容易把 $\sqrt{\ln^2(1-x)}$ 直接去掉根号写成 $\ln(1-x)$，漏掉绝对值后在 $\left[0,\dfrac{1}{2}\right]$ 上符号取反，结果会算错成 $\dfrac{3}{2}\ln 3-\ln 2-1$。

**（4）** 设 $f(x)=\begin{cases}1+x^2, & x<0,\\ e^{-x}, & x\ge 0,\end{cases}$ 则 $\displaystyle\int_1^3 f(x-2)\,\mathrm dx=$ \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：先换元 $u=x-2$ 把自变量归位，再在分段点 $u=0$ 处拆成两段定积分。
>
> 令 $u=x-2$，则 $\mathrm dx=\mathrm du$；$x=1$ 时 $u=-1$，$x=3$ 时 $u=1$。分段计算：
>
> $$
> \begin{aligned}
> \int_1^3 f(x-2)\,\mathrm dx
> &=\int_{-1}^{1}f(u)\,\mathrm du
> =\int_{-1}^{0}(1+u^2)\,\mathrm du+\int_{0}^{1}e^{-u}\,\mathrm du\\
> &=\left[u+\frac{u^3}{3}\right]_{-1}^{0}+\left[-e^{-u}\right]_{0}^{1}\\
> &=\left(0-\left(-1-\frac{1}{3}\right)\right)+\left(-e^{-1}+1\right)
> =\frac{4}{3}+1-\frac{1}{e}=\frac{7}{3}-\frac{1}{e}.
> \end{aligned}
> $$
>
> **教材答案**：$\dfrac{7}{3}-\dfrac{1}{e}$。

**（5）** 设 $f(x)=\displaystyle\int_1^x \dfrac{\ln t}{1+t}\,\mathrm dt$，其中 $x>0$，则 $f(x)+f\left(\dfrac{1}{x}\right)=$ \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：题目把 $f(x)$ 与 $f\left(\dfrac{1}{x}\right)$ 配对相加，提示对 $f\left(\dfrac{1}{x}\right)$ 作倒数代换 $t=\dfrac{1}{u}$，把上下限统一成 $[1,x]$ 后合并被积函数，分母 $1+u$ 就会自然消去。
>
> 在 $f\left(\dfrac{1}{x}\right)=\displaystyle\int_1^{\frac{1}{x}}\dfrac{\ln t}{1+t}\,\mathrm dt$ 中令 $t=\dfrac{1}{u}$，则 $\mathrm dt=-\dfrac{\mathrm du}{u^2}$；当 $t=1$ 时 $u=1$，当 $t=\dfrac{1}{x}$ 时 $u=x$，且 $\ln\dfrac{1}{u}=-\ln u$：
>
> $$
> f\left(\frac{1}{x}\right)=\int_1^x \frac{-\ln u}{1+\frac{1}{u}}\left(-\frac{\mathrm du}{u^2}\right)=\int_1^x \frac{\ln u}{u(u+1)}\,\mathrm du.
> $$
>
> 与 $f(x)=\displaystyle\int_1^x \dfrac{\ln u}{1+u}\,\mathrm du$ 相加并通分：
>
> $$
> \begin{aligned}
> f(x)+f\left(\frac{1}{x}\right)
> &=\int_1^x \ln u\left(\frac{1}{1+u}+\frac{1}{u(1+u)}\right)\mathrm du\\
> &=\int_1^x \frac{\ln u}{u}\,\mathrm du
> =\left[\frac{1}{2}\ln^2 u\right]_1^x
> =\frac{1}{2}\ln^2 x.
> \end{aligned}
> $$
>
> **另解（求导法）**：记 $g(x)=f(x)+f\left(\dfrac{1}{x}\right)$（$x>0$），求导得 $g'(x)=\dfrac{\ln x}{1+x}+\dfrac{-\ln x}{1+\dfrac{1}{x}}\left(-\dfrac{1}{x^2}\right)=\dfrac{\ln x}{x}$，又 $g(1)=0$，积分同样得 $g(x)=\dfrac{1}{2}\ln^2 x$。
>
> **教材答案**：$\dfrac{1}{2}\ln^2 x$。

## 第 3 题

<!-- homework-topic: 选择题：积分换元、奇偶比较、变限零点与反常积分 -->

选择题（四个答案中只有一个是正确的）：

**（1）** 设 $f(x)$ 为已知连续函数，$I=t\displaystyle\int_0^{\frac{s}{t}} f(tx)\,\mathrm dx$，其中 $t>0,s>0$，则 $I$ 的值（　）。

- （A）依赖于 $s$ 和 $t$
- （B）依赖于 $s,t,x$
- （C）依赖于 $t$ 和 $x$，不依赖于 $s$
- （D）依赖于 $s$，不依赖于 $t$

> **补充解答**
>
> **结论**：（D）。
>
> **思路**：看到被积函数里是 $f(tx)$、外面乘着 $t$、上限是 $\dfrac{s}{t}$，作伸缩代换 $u=tx$ 就能把 $t$ 全部消掉。
>
> 令 $u=tx$，则 $\mathrm du=t\,\mathrm dx$；当 $x=0$ 时 $u=0$，当 $x=\dfrac{s}{t}$ 时 $u=s$。于是
>
> $$
> I=t\int_0^{\frac{s}{t}} f(tx)\,\mathrm dx=\int_0^s f(u)\,\mathrm du.
> $$
>
> 积分变量 $x$ 是哑变量，结果只取决于上限 $s$（及已知函数 $f$），不依赖于 $t$。故选（D）。
>
> **教材答案**：（D）。

**（2）** 设 $M=\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\dfrac{\sin x}{1+x^2}\cos^4 x\,\mathrm dx$，$N=\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}(\sin^3 x+\cos^4 x)\,\mathrm dx$，$P=\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}(x^2\sin^3 x-\cos^4 x)\,\mathrm dx$，则有（　）。

- （A）$N<P<M$
- （B）$M<P<N$
- （C）$N<M<P$
- （D）$P<M<N$

> **补充解答**
>
> **结论**：（D）。
>
> **思路**：三个定积分都在对称区间 $\left[-\dfrac{\pi}{2},\dfrac{\pi}{2}\right]$ 上，先逐项判断奇偶性，把奇函数项清零后立即看出正负号。
>
> 记 $I_0=\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\cos^4 x\,\mathrm dx$。因 $\cos^4 x$ 连续非负且不恒为零，故 $I_0>0$。
>
> - $M$ 的被积函数 $\dfrac{\sin x}{1+x^2}\cos^4 x$ 为奇函数，故 $M=0$；
> - $N$ 中 $\sin^3 x$ 为奇函数，积分为 $0$，故 $N=I_0>0$；
> - $P$ 中 $x^2\sin^3 x$ 为奇函数，积分为 $0$，故 $P=-I_0<0$。
>
> 因此 $P<M<N$，选（D）。
>
> **教材答案**：（D）。

**（3）** 设 $f(x)\in C[a,b]$，且 $f(x)>0$，则 $\displaystyle\int_a^x f(t)\,\mathrm dt+\int_b^x \dfrac{1}{f(t)}\,\mathrm dt=0$ 在开区间 $(a,b)$ 内的根有（　）。

- （A）0 个
- （B）1 个
- （C）2 个
- （D）无穷多个

> **补充解答**
>
> **结论**：（B）。
>
> **思路**：方程左端是两个变上限积分之和，令其为 $F(x)$，通过“端点异号（存在性）+ 导数恒正（唯一性）”一次性确定根的个数。
>
> 记
>
> $$
> F(x)=\int_a^x f(t)\,\mathrm dt+\int_b^x \frac{1}{f(t)}\,\mathrm dt,\qquad x\in[a,b].
> $$
>
> 因为 $f\in C[a,b]$ 且 $f(x)>0$，所以 $\dfrac{1}{f(x)}\in C[a,b]$ 且恒正，$F(x)$ 在 $[a,b]$ 上连续可导，并且
>
> $$
> F'(x)=f(x)+\frac{1}{f(x)}>0\qquad(x\in[a,b]),
> $$
>
> 故 $F(x)$ 在 $[a,b]$ 上严格单调增加。再算两端点值（注意 $a<b$）：
>
> $$
> F(a)=\int_b^a \frac{1}{f(t)}\,\mathrm dt=-\int_a^b \frac{1}{f(t)}\,\mathrm dt<0,\qquad F(b)=\int_a^b f(t)\,\mathrm dt>0.
> $$
>
> 由零点定理知 $F(x)$ 在 $(a,b)$ 内至少有一个零点；再由严格单调性知零点唯一。故选（B）。
>
> **教材答案**：（B）。

**（4）** 下列反常积分发散的是（　）。

- （A）$\displaystyle\int_{-1}^{1}\dfrac{\mathrm dx}{\sin x}$
- （B）$\displaystyle\int_{-1}^{1}\dfrac{\mathrm dx}{\sqrt{1-x^2}}$
- （C）$\displaystyle\int_{0}^{+\infty}e^{-x^2}\,\mathrm dx$
- （D）$\displaystyle\int_{2}^{+\infty}\dfrac{\mathrm dx}{x\ln^2 x}$

> **补充解答**
>
> **结论**：（A）。
>
> **思路**：逐项找出所有瑕点与无穷限，按反常积分定义拆开后与 $p$-积分比较。特别警惕（A）在区间内部 $x=0$ 有瑕点。
>
> - （A）$x=0\in(-1,1)$ 是瑕点，必须拆为 $\displaystyle\int_{-1}^{0}\dfrac{\mathrm dx}{\sin x}+\int_{0}^{1}\dfrac{\mathrm dx}{\sin x}$。在 $(0,1]$ 上 $\dfrac{1}{\sin x}>0$ 且 $x\to 0^+$ 时 $\dfrac{1}{\sin x}\sim\dfrac{1}{x}$，而 $\displaystyle\int_0^1 \dfrac{\mathrm dx}{x}$ 发散，故 $\displaystyle\int_0^1 \dfrac{\mathrm dx}{\sin x}$ 发散，从而原反常积分发散。
> - （B）$\displaystyle\int_{-1}^{1}\dfrac{\mathrm dx}{\sqrt{1-x^2}}=\lim_{a\to -1^+,b\to 1^-}\bigl[\arcsin x\bigr]_a^b=\dfrac{\pi}{2}-\left(-\dfrac{\pi}{2}\right)=\pi$，收敛。
> - （C）拆为 $\displaystyle\int_0^1 e^{-x^2}\,\mathrm dx+\int_1^{+\infty}e^{-x^2}\,\mathrm dx$；当 $x\ge 1$ 时 $0<e^{-x^2}\le e^{-x}$，而 $\displaystyle\int_1^{+\infty}e^{-x}\,\mathrm dx=e^{-1}$ 收敛，故由比较判别法收敛。
> - （D）令 $u=\ln x$，得 $\displaystyle\int_2^{+\infty}\dfrac{\mathrm dx}{x\ln^2 x}=\int_{\ln 2}^{+\infty}\dfrac{\mathrm du}{u^2}=\dfrac{1}{\ln 2}$，收敛。
>
> 故选（A）。
>
> **教材答案**：（A）。

> **易错点**：切忌因为 $\dfrac{1}{\sin x}$ 是奇函数、积分区间 $[-1,1]$ 对称，就直接误判（A）等于 $0$。奇偶对称抵消要求积分本身收敛；瑕点在内部时，左右两段必须**各自**收敛才算收敛。

## 第 4 题

<!-- homework-topic: 填空题：面积、弧长、变速路程与变力做功 -->

填空题：

**（1）** 由曲线 $y=\ln x$ 与两直线 $y=(e+1)-x$ 及 $y=0$ 所围成的平面图形的面积是 \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：先求三条边界的交点。如果按 $x$ 积分，需要在交点 $x=e$ 处分成两段；改为对 $y$ 积分，左边界恒为 $x=e^y$、右边界恒为 $x=e+1-y$，一段就能算完。
>
> 求交点：
>
> - $y=\ln x$ 与 $y=0$ 交于 $(1,0)$；
> - $y=(e+1)-x$ 与 $y=0$ 交于 $(e+1,0)$；
> - 联立 $\ln x=(e+1)-x$，注意到 $x=e$ 满足 $\ln e=1=(e+1)-e$，且 $\ln x$ 严格递增、$(e+1)-x$ 严格递减，故交点唯一，为 $(e,1)$。
>
> 选 $y$ 为积分变量，$y\in[0,1]$，横向截面宽度为 $(e+1-y)-e^y$：
>
> $$
> \begin{aligned}
> S&=\int_0^1\bigl[(e+1-y)-e^y\bigr]\,\mathrm dy\\
> &=\left[(e+1)y-\frac{y^2}{2}-e^y\right]_0^1\\
> &=\left(e+1-\frac{1}{2}-e\right)-(0-0-1)=\frac{3}{2}.
> \end{aligned}
> $$
>
> **教材答案**：$\dfrac{3}{2}$。

**（2）** 曲线 $y=\displaystyle\int_0^x \sqrt{\sin t}\,\mathrm dt\;(0\le x\le \pi)$ 的弧长为 \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：弧长公式只需要 $y'$，不必真的把 $y$ 积出来！由变上限求导直接得 $y'=\sqrt{\sin x}$，代入 $\sqrt{1+(y')^2}$ 后用半角恒等式 $1+\sin x=\left(\sin\dfrac{x}{2}+\cos\dfrac{x}{2}\right)^2$ 去根号。
>
> 由变上限积分求导公式，$y'=\sqrt{\sin x}$（$x\in[0,\pi]$）。因此弧长为
>
> $$
> s=\int_0^\pi\sqrt{1+(y')^2}\,\mathrm dx=\int_0^\pi\sqrt{1+\sin x}\,\mathrm dx.
> $$
>
> 利用 $1+\sin x=\sin^2\dfrac{x}{2}+\cos^2\dfrac{x}{2}+2\sin\dfrac{x}{2}\cos\dfrac{x}{2}=\left(\sin\dfrac{x}{2}+\cos\dfrac{x}{2}\right)^2$，且当 $x\in[0,\pi]$ 时 $\dfrac{x}{2}\in\left[0,\dfrac{\pi}{2}\right]$，恒有 $\sin\dfrac{x}{2}+\cos\dfrac{x}{2}\ge 0$，所以可直接去根号：
>
> $$
> s=\int_0^\pi\left(\sin\frac{x}{2}+\cos\frac{x}{2}\right)\mathrm dx
> =\left[-2\cos\frac{x}{2}+2\sin\frac{x}{2}\right]_0^\pi
> =(0+2)-(-2+0)=4.
> $$
>
> **教材答案**：$4$。

> **易错点**：去根号时要确认 $\sin\dfrac{x}{2}+\cos\dfrac{x}{2}$ 的符号；积分凑微分 $\mathrm d\left(\dfrac{x}{2}\right)$ 时不要漏掉因子 $2$。

**（3）** 质点以速度 $t\sin t^2\;(\mathrm{m/s})$ 作直线运动，则从时刻 $t_1=\sqrt{\dfrac{\pi}{2}}\;(\mathrm{s})$ 到时刻 $t_2=\sqrt{\pi}\;(\mathrm{s})$ 内质点所经过的路程等于 \_\_\_\_\_\_ $\mathrm{m}$。

> **补充解答**
>
> **思路**：路程是速率 $\lvert v(t)\rvert$ 的积分，先检查给定时间段内速度是否变号，再凑微分 $t\,\mathrm dt=\dfrac{1}{2}\,\mathrm d(t^2)$。
>
> 当 $t\in\left[\sqrt{\dfrac{\pi}{2}},\sqrt{\pi}\right]$ 时，$t^2\in\left[\dfrac{\pi}{2},\pi\right]$，此时 $\sin t^2\ge 0$ 且 $t>0$，故 $v(t)=t\sin t^2\ge 0$。令 $u=t^2$（$\mathrm du=2t\,\mathrm dt$）：
>
> $$
> s=\int_{\sqrt{\frac{\pi}{2}}}^{\sqrt{\pi}} t\sin t^2\,\mathrm dt
> =\frac{1}{2}\int_{\frac{\pi}{2}}^{\pi}\sin u\,\mathrm du
> =\frac{1}{2}\bigl[-\cos u\bigr]_{\frac{\pi}{2}}^{\pi}
> =\frac{1}{2}\bigl[-(-1)-0\bigr]=\frac{1}{2}\;(\mathrm m).
> $$
>
> **教材答案**：$\dfrac{1}{2}$。

**（4）** 岸边有一小帆船，一阵风把它沿直线方向吹出 $\pi\;(\mathrm{m})$。已知帆船离岸边 $x\;(\mathrm{m})$ 时，帆上所受的风力为 $100\sin x\;(\mathrm{N})$，则阵风对帆船所作的功为 \_\_\_\_\_\_。

> **补充解答**
>
> **思路**：力与位移同向，直接按变力做功公式 $W=\displaystyle\int_0^\pi F(x)\,\mathrm dx$ 计算。
>
> $$
> W=\int_0^\pi 100\sin x\,\mathrm dx=100\bigl[-\cos x\bigr]_0^\pi=100\bigl[-(-1)-(-1)\bigr]=200\;\mathrm J.
> $$
>
> **教材答案**：$200\;\mathrm J$。

## 第 5 题

<!-- homework-topic: 选择题：双纽线面积、旋转体体积、重心与弧长比较 -->

选择题（四个答案中只有一个是正确的）：

**（1）** 双纽线 $(x^2+y^2)^2=x^2-y^2$ 所围成的区域面积可用定积分表示为（　）。

- （A）$2\displaystyle\int_0^{\frac{\pi}{4}}\cos 2\theta\,\mathrm d\theta$
- （B）$4\displaystyle\int_0^{\frac{\pi}{4}}\cos 2\theta\,\mathrm d\theta$
- （C）$2\displaystyle\int_0^{\frac{\pi}{4}}\sqrt{\cos 2\theta}\,\mathrm d\theta$
- （D）$\dfrac{1}{2}\displaystyle\int_0^{\frac{\pi}{4}}\cos^2 2\theta\,\mathrm d\theta$

> **补充解答**
>
> **结论**：（A）。
>
> **思路**：见到 $x^2+y^2$ 与 $x^2-y^2$ 立即转极坐标；再由图形关于两坐标轴的对称性，把总面积化为第一象限扇区面积的 $4$ 倍。
>
> 代入 $x=r\cos\theta,y=r\sin\theta$，方程化为
>
> $$
> r^4=r^2(\cos^2\theta-\sin^2\theta)=r^2\cos 2\theta
> \quad\Longrightarrow\quad
> r^2=\cos 2\theta.
> $$
>
> 要求 $\cos 2\theta\ge 0$，即 $\theta\in\left[-\dfrac{\pi}{4},\dfrac{\pi}{4}\right]\cup\left[\dfrac{3\pi}{4},\dfrac{5\pi}{4}\right]$。图形关于 $x$ 轴、$y$ 轴均对称，共有 4 个全等的扇区，第一象限对应 $\theta\in\left[0,\dfrac{\pi}{4}\right]$。由极坐标面积公式 $\mathrm dS=\dfrac{1}{2}r^2\,\mathrm d\theta$ 得
>
> $$
> S=4\cdot\frac{1}{2}\int_0^{\frac{\pi}{4}}r^2\,\mathrm d\theta=2\int_0^{\frac{\pi}{4}}\cos 2\theta\,\mathrm d\theta.
> $$
>
> 故选（A）（其具体数值为 $1$）。
>
> **教材答案**：（A）。

![双纽线 r² = cos 2θ 关于两坐标轴的四重对称性与第一象限 0 ≤ θ ≤ π/4 扇区示意](/images/campus-mathematical-analysis/rev04-q05-1-lemniscate.svg)

*图：双纽线仅在 $\cos 2\theta\ge 0$ 的两对角区域存在（$\theta=\pm\dfrac{\pi}{4}$ 为原点切线），蓝色扇区 $\theta\in\left[0,\dfrac{\pi}{4}\right]$ 恰占总面积的 $\dfrac{1}{4}$，故乘以 $4\times\dfrac{1}{2}=2$。*

> **易错点**　取非负半径时，$r=\sqrt{\cos 2\theta}$ 完全正确。选项（C）错在把半径直接当成面积公式中的 $r^2$。面积元是 $\dfrac12 r^2\,\mathrm d\theta$，四个对称部分合起来的系数为 $4\times\dfrac12=2$。

**（2）** 曲线 $y=e^{-x}$ 与直线 $y=0$ 之间位于第一象限内的平面图形绕 $x$ 轴旋转，所产生的旋转体体积为（　）。

- （A）$\dfrac{1}{2}$
- （B）$\infty$
- （C）$\pi$
- （D）$\dfrac{\pi}{2}$

> **补充解答**
>
> **结论**：（D）。
>
> **思路**：第一象限对应无界区间 $x\in[0,+\infty)$，绕 $x$ 轴旋转用圆盘法列无穷限反常积分。
>
> $$
> V=\pi\int_0^{+\infty}\left(e^{-x}\right)^2\,\mathrm dx
> =\pi\int_0^{+\infty}e^{-2x}\,\mathrm dx
> =\pi\lim_{b\to+\infty}\left[-\frac{1}{2}e^{-2x}\right]_0^b
> =\frac{\pi}{2}.
> $$
>
> 故选（D）。
>
> **教材答案**：（D）。

> **易错点**：圆盘法是对 $y^2=e^{-2x}$ 积分，不要漏掉平方（否则会错算出 $\pi$ 误选 C），也不要漏掉外面的 $\pi$（否则误选 A）。

**（3）** 由曲线 $y^2=2px$ 和 $x^2=2py$ 围成的图形的重心坐标为（　）。

- （A）$\left(0,\dfrac{9}{10}p\right)$
- （B）$\left(\dfrac{9}{10}p,\dfrac{9}{10}p\right)$
- （C）$\left(\dfrac{9}{10}p,0\right)$
- （D）$(p,p)$

> **补充解答**
>
> **结论**：（B）。
>
> **思路**：两条抛物线关于直线 $y=x$ 对称，所以重心必在 $y=x$ 上（即 $\bar x=\bar y$），立刻排除（A）（C），只需算一次 $\bar x$ 即可在（B）（D）间定夺。
>
> 先设 $p>0$。联立 $y^2=2px$ 与 $x^2=2py$，消去 $y$ 得 $x^4=8p^3x$，解得两交点为 $(0,0)$ 和 $(2p,2p)$。在 $[0,2p]$ 上，上边界为 $y=\sqrt{2px}$，下边界为 $y=\dfrac{x^2}{2p}$。
>
> 计算面积 $S$：
>
> $$
> S=\int_0^{2p}\left(\sqrt{2px}-\frac{x^2}{2p}\right)\mathrm dx
> =\left[\sqrt{2p}\cdot\frac{2}{3}x^{\frac{3}{2}}-\frac{x^3}{6p}\right]_0^{2p}
> =\frac{8}{3}p^2-\frac{4}{3}p^2=\frac{4}{3}p^2.
> $$
>
> 计算对 $y$ 轴的静矩 $M_y$：
>
> $$
> M_y=\int_0^{2p}x\left(\sqrt{2px}-\frac{x^2}{2p}\right)\mathrm dx
> =\left[\sqrt{2p}\cdot\frac{2}{5}x^{\frac{5}{2}}-\frac{x^4}{8p}\right]_0^{2p}
> =\frac{16}{5}p^3-2p^3=\frac{6}{5}p^3.
> $$
>
> 从而
>
> $$
> \bar x=\frac{M_y}{S}=\frac{\frac{6}{5}p^3}{\frac{4}{3}p^2}=\frac{9}{10}p.
> $$
>
> 由关于 $y=x$ 的对称性得 $\bar y=\bar x=\dfrac{9}{10}p$（若 $p<0$，图形关于原点中心对称，同样得到 $\left(\dfrac{9}{10}p,\dfrac{9}{10}p\right)$；题设隐含 $p\neq 0$）。故选（B）。
>
> **教材答案**：（B）。

**（4）** 记椭圆 $x=a\cos t,y=b\sin t$ 的周长为 $s_1$，正弦曲线 $y=\sqrt{a^2-b^2}\sin\dfrac{x}{b}$ 的一个周期上的弧长为 $s_2$，则（　）。

- （A）$s_1<s_2$
- （B）$s_1>s_2$
- （C）$s_1=s_2$
- （D）以上答案都不正确

> **补充解答**
>
> **结论**：（C）。
>
> **思路**　分别写出弧长积分，再把正弦曲线的横坐标换成角度变量，就能直接比较两个积分。若 $a=b>0$，椭圆变成圆，正弦曲线变成水平直线。在长为 $2\pi b$ 的区间上，直线段的长度仍等于圆周长。
>
> 题设隐含 $a\ge b>0$（使 $\sqrt{a^2-b^2}$ 有意义且正弦周期为 $2\pi b>0$）。
>
> 椭圆 $x=a\cos t,y=b\sin t$（$t\in[0,2\pi]$）的周长为
>
> $$
> \begin{aligned}
> s_1&=\int_0^{2\pi}\sqrt{(-a\sin t)^2+(b\cos t)^2}\,\mathrm dt\\
> &=\int_0^{2\pi}\sqrt{a^2\sin^2 t+b^2(1-\sin^2 t)}\,\mathrm dt\\
> &=\int_0^{2\pi}\sqrt{b^2+(a^2-b^2)\sin^2 t}\,\mathrm dt.
> \end{aligned}
> $$
>
> 正弦曲线 $y=\sqrt{a^2-b^2}\sin\dfrac{x}{b}$ 的周期为 $2\pi b$，导数 $y'=\dfrac{\sqrt{a^2-b^2}}{b}\cos\dfrac{x}{b}$，一个周期上的弧长为
>
> $$
> s_2=\int_0^{2\pi b}\sqrt{1+\frac{a^2-b^2}{b^2}\cos^2\frac{x}{b}}\,\mathrm dx.
> $$
>
> 作换元 $t=\dfrac{x}{b}$（$\mathrm dx=b\,\mathrm dt$，$x\in[0,2\pi b]\implies t\in[0,2\pi]$）：
>
> $$
> s_2=\int_0^{2\pi}\sqrt{b^2+(a^2-b^2)\cos^2 t}\,\mathrm dt.
> $$
>
> 因为 $\cos^2 t=\sin^2\left(t+\dfrac{\pi}{2}\right)$，且被积函数以 $2\pi$ 为周期，整个周期上的积分平移 $\dfrac{\pi}{2}$ 后不变，故 $s_2=s_1$。选（C）。
>
> **教材答案**：（C）。

**（5）** 平面区域 $y\le\sqrt{1+x^2},\;0\le x\le 1$ 绕 $y$ 轴旋转所成旋转体的体积为（　）。

- （A）$\pi\displaystyle\int_1^{\sqrt{2}}(y^2-1)\,\mathrm dy$
- （B）$\sqrt{2}\pi-\pi\displaystyle\int_1^{\sqrt{2}}(y^2-1)\,\mathrm dy$
- （C）$\pi\displaystyle\int_0^1(1+x^2)\,\mathrm dx$
- （D）$\sqrt{2}\pi-\pi\displaystyle\int_0^1(1+x^2)\,\mathrm dx$

> **补充解答**
>
> **结论**：（B）。
>
> **思路**：按题意（结合四个选项可知题目省略了下边界 $y\ge 0$，即区域为 $0\le y\le\sqrt{1+x^2},\;0\le x\le 1$），绕 $y$ 轴旋转时，观察外包矩形 $[0,1]\times[0,\sqrt{2}]$：把它整个绕 $y$ 轴旋转得到底半径 $1$、高 $\sqrt{2}$ 的圆柱，再减去上方由 $y=\sqrt{1+x^2}$ 与 $y$ 轴围成的凹腔体积即可。
>
> 记所给有界区域为 $D=\{(x,y)\mid 0\le x\le 1,\;0\le y\le\sqrt{1+x^2}\}$。它位于矩形 $R=[0,1]\times[0,\sqrt{2}]$ 内，且 $R\setminus D$ 为上方凹腔：
>
> $$
> 1\le y\le\sqrt{2},\qquad 0\le x\le\sqrt{y^2-1}.
> $$
>
> 矩形 $R$ 绕 $y$ 轴旋转所得圆柱的体积为 $\pi\cdot 1^2\cdot\sqrt{2}=\sqrt{2}\pi$；上方凹腔绕 $y$ 轴旋转的体积（圆盘法，对 $y$ 积分）为 $\pi\displaystyle\int_1^{\sqrt{2}}x^2\,\mathrm dy=\pi\int_1^{\sqrt{2}}(y^2-1)\,\mathrm dy$。两者相减得
>
> $$
> V=\sqrt{2}\pi-\pi\int_1^{\sqrt{2}}(y^2-1)\,\mathrm dy.
> $$
>
> 故选（B）。
>
> **教材答案**：（B）。

![区域 0 ≤ y ≤ √(1+x²) (0 ≤ x ≤ 1) 绕 y 轴旋转的完整圆柱与顶部挖去凹腔剖面图](/images/campus-mathematical-analysis/rev04-q05-5-hollow-cylinder.svg)

*图：把 $[0,1]\times[0,\sqrt{2}]$ 绕 $y$ 轴旋成实心圆柱（体积 $\sqrt{2}\pi$），再挖去上方红色凹腔（水平截面半径满足 $x^2=y^2-1$），即直接得到选项（B）的表达式。*

> **易错点**：原题印刷漏写了“$y\ge 0$”（若无此界则区域向 $y\to-\infty$ 无界），审题时需结合选项确认指第一象限曲边梯形；另外选项（C）是绕 $x$ 轴旋转的体积公式，不要与绕 $y$ 轴混淆。

## 第 6 题

<!-- homework-topic: 变上下限积分求导 -->

求下列函数的导数：

**（1）** $\dfrac{\mathrm d}{\mathrm dx}\displaystyle\int_{\frac{1}{x}}^{\sqrt{x}}\cos^2 t\,\mathrm dt\quad(x>0)$；

> **补充解答**
>
> **思路**：被积函数仅含积分变量 $t$，上下限均为 $x$ 的可导函数，直接套用变上下限求导公式“上限代入乘上限导数，减去下限代入乘下限导数”。
>
> 因为 $(\sqrt{x})'=\dfrac{1}{2\sqrt{x}}$，$\left(\dfrac{1}{x}\right)'=-\dfrac{1}{x^2}$，且 $x>0$，故按印刷题面 $\cos^2 t$ 直接求导得
>
> $$
> \begin{aligned}
> \frac{\mathrm d}{\mathrm dx}\int_{\frac{1}{x}}^{\sqrt{x}}\cos^2 t\,\mathrm dt
> &=\cos^2(\sqrt{x})\cdot\frac{1}{2\sqrt{x}}-\cos^2\left(\frac{1}{x}\right)\cdot\left(-\frac{1}{x^2}\right)\\
> &=\frac{1}{2\sqrt{x}}\cos^2\sqrt{x}+\frac{1}{x^2}\cos^2\frac{1}{x}.
> \end{aligned}
> $$
>
> **教材答案**：$\dfrac{1}{2\sqrt{x}}\cos x+\dfrac{1}{x^2}\cos\dfrac{1}{x^2}$（对应被积式 $\cos t^2$，与题面 $\cos^2 t$ 不一致）。

> **补充说明（与教材答案的印刷核对）**：教材第 249 页答案写的是 $\dfrac{1}{2\sqrt{x}}\cos x+\dfrac{1}{x^2}\cos\dfrac{1}{x^2}$，该结果对应被积函数为 $\cos(t^2)$ 时的导数：
>
> $$
> \frac{\mathrm d}{\mathrm dx}\int_{\frac{1}{x}}^{\sqrt{x}}\cos(t^2)\,\mathrm dt
> =\cos\bigl((\sqrt{x})^2\bigr)\cdot\frac{1}{2\sqrt{x}}-\cos\left(\frac{1}{x^2}\right)\cdot\left(-\frac{1}{x^2}\right)
> =\frac{1}{2\sqrt{x}}\cos x+\frac{1}{x^2}\cos\frac{1}{x^2}.
> $$
>
> 教材第 247 页印刷题面明确为 $\cos^2 t$，题面与书后答案存在一处上标位置印刷不一致；按印刷题面应以上方 $\cos^2\sqrt{x}$、$\cos^2\dfrac{1}{x}$ 的结果为准。

> **易错点**：下限 $\dfrac{1}{x}$ 的导数带负号 $-\dfrac{1}{x^2}$，与公式中的减号相乘后变为加号。

**（2）** $\dfrac{\mathrm d}{\mathrm dx}\displaystyle\int_x^{x^2}e^{-t^2}\,\mathrm dt$。

> **补充解答**
>
> **思路**：直接套用变上下限求导公式，注意把上限 $x^2$ 代入 $e^{-t^2}$ 时得到 $e^{-(x^2)^2}=e^{-x^4}$。
>
> $$
> \frac{\mathrm d}{\mathrm dx}\int_x^{x^2}e^{-t^2}\,\mathrm dt
> =e^{-(x^2)^2}\cdot(x^2)'-e^{-x^2}\cdot(x)'
> =2xe^{-x^4}-e^{-x^2}.
> $$
>
> **教材答案**：$2xe^{-x^4}-e^{-x^2}$。

> **易错点**：$(x^2)^2=x^4$，不要误写成 $e^{-2x^2}$ 或漏乘上限导数 $2x$。

## 第 7 题

<!-- homework-topic: 变限积分之商的 0/0 型极限 -->

求 $\displaystyle\lim_{x\to 0^+}\dfrac{\int_0^{\sin x}\sqrt{\tan x}\,\mathrm dx}{\int_0^{\tan x}\sqrt{\sin x}\,\mathrm dx}$。

> **补充解答**
>
> **思路**：分子分母的积分上限在 $x\to 0^+$ 时都趋于 $0$，且被积函数连续非负，是标准的 $\dfrac{0}{0}$ 型未定式。先将积分号内的哑变量改写为 $t$（避免与上限 $x$ 混淆），再用洛必达法则求导并配合等价无穷小化简。
>
> 记哑变量为 $t$，原极限写作
>
> $$
> \lim_{x\to 0^+}\frac{\int_0^{\sin x}\sqrt{\tan t}\,\mathrm dt}{\int_0^{\tan x}\sqrt{\sin t}\,\mathrm dt}.
> $$
>
> 当 $x\to 0^+$ 时，分子分母均趋于 $0$，且在 $0$ 的右去心邻域内可导、分母导数非零。应用洛必达法则与变上限求导公式：
>
> $$
> \begin{aligned}
> \lim_{x\to 0^+}\frac{\int_0^{\sin x}\sqrt{\tan t}\,\mathrm dt}{\int_0^{\tan x}\sqrt{\sin t}\,\mathrm dt}
> &=\lim_{x\to 0^+}\frac{\sqrt{\tan(\sin x)}\cdot\cos x}{\sqrt{\sin(\tan x)}\cdot\sec^2 x}\\
> &=\lim_{x\to 0^+}\cos^3 x\cdot\sqrt{\frac{\tan(\sin x)}{\sin(\tan x)}}.
> \end{aligned}
> $$
>
> 当 $x\to 0^+$ 时，$\sin x\sim x$，$\tan x\sim x$，进而 $\tan(\sin x)\sim\sin x\sim x$ 且 $\sin(\tan x)\sim\tan x\sim x$，同时 $\cos^3 x\to 1$。因此
>
> $$
> \lim_{x\to 0^+}\cos^3 x\cdot\sqrt{\frac{\tan(\sin x)}{\sin(\tan x)}}=1\cdot\sqrt{1}=1.
> $$
>
> **教材答案**：$1$。

> **易错点**：原题把积分变量与积分上限都写成了 $x$，切忌把 $\sqrt{\tan x}$ 当成自由变量提出积分号外；求导时也不要漏乘复合上限的导数 $\cos x$ 和 $\sec^2 x$。

## 第 8 题

<!-- homework-topic: 定积分估值定理 -->

估计积分 $I=\displaystyle\int_0^{2\pi}\dfrac{\mathrm dx}{10+3\cos x}$ 的值。

> **补充解答**
>
> **思路**：看到“估计积分的值”，直接用定积分估值定理 $m(b-a)\le\displaystyle\int_a^b f(x)\,\mathrm dx\le M(b-a)$，由 $-1\le\cos x\le 1$ 确定被积函数的最大、最小值即可。
>
> 对一切 $x\in[0,2\pi]$，均有 $-1\le\cos x\le 1$，因此分母满足
>
> $$
> 7\le 10+3\cos x\le 13.
> $$
>
> 取倒数（不等号反向）得被积函数的上下界：
>
> $$
> \frac{1}{13}\le\frac{1}{10+3\cos x}\le\frac{1}{7}.
> $$
>
> 由定积分估值定理，乘以区间长度 $2\pi-0=2\pi$，得
>
> $$
> \frac{2\pi}{13}\le I\le\frac{2\pi}{7}.
> $$
>
> （注：该积分的精确值为 $\dfrac{2\pi}{\sqrt{10^2-3^2}}=\dfrac{2\pi}{\sqrt{91}}$，确实严格落在估计区间内。）
>
> **教材答案**：$\dfrac{2\pi}{13}\le I\le\dfrac{2\pi}{7}$。

## 第 9 题

<!-- homework-topic: 变限积分平均值的单调性 -->

已知 $f(x)\in C[0,a]$，在 $(0,a)$ 内可导，且 $f'(x)<0$。讨论 $F(x)=\dfrac{1}{x}\displaystyle\int_0^{kx}f(t)\,\mathrm dt$ 在 $(0,a)$ 内的单调性，其中 $k>0$ 为常数。

> **补充解答**
>
> **思路**：先把 $F(x)$ 看成几何意义——$F(x)=k\cdot\dfrac{1}{kx}\displaystyle\int_0^{kx}f(t)\,\mathrm dt$ 是递减函数 $f$ 在 $[0,kx]$ 上平均值的 $k$ 倍，区间越往右拉，纳入的函数值越小，所以 $F(x)$ 必然单调减少。严谨论证只需对 $F(x)$ 求导，把分子写成一个定积分判断符号。
>
> **定义域说明**　若 $0<k\le1$，题设区间 $(0,a)$ 内的每个 $x$ 都满足 $kx\le a$。若 $k>1$ 且 $f$ 只定义在 $[0,a]$ 上，则只能取 $0<x\le\dfrac ak$。右端点可以取到，因为此时积分上限恰为 $a$。
>
> 在定义区间内部求导，得
>
> $$
> F'(x)=\frac{x\cdot k f(kx)-\int_0^{kx}f(t)\,\mathrm dt}{x^2}
> =\frac{k x f(kx)-\int_0^{kx}f(t)\,\mathrm dt}{x^2}.
> $$
>
> 将第一项 $kx f(kx)$ 改写为 $\displaystyle\int_0^{kx}f(kx)\,\mathrm dt$，与第二项合并：
>
> $$
> F'(x)=\frac{1}{x^2}\int_0^{kx}\bigl[f(kx)-f(t)\bigr]\,\mathrm dt.
> $$
>
> 因为 $f\in C[0,a]$ 且在 $(0,a)$ 内 $f'(x)<0$，所以 $f$ 严格单调减少。对任意 $t\in[0,kx)$ 均有 $t<kx$，从而 $f(kx)-f(t)<0$。又 $kx>0$ 且被积函数连续，故积分严格小于 $0$，即
>
> $$
> F'(x)<0.
> $$
>
> 因此，$0<k\le1$ 时，$F$ 在 $(0,a)$ 上严格递减。$k>1$ 时，$F$ 在 $\left(0,\dfrac ak\right]$ 上严格递减。对包含右端点的闭子区间也能使用中值定理，因为 $F$ 在右端点连续。
>
> （注：教材第 249 页「答案与提示」中未列本题答案。）

> **易错点**：对 $\displaystyle\int_0^{kx}f(t)\,\mathrm dt$ 求导时切勿漏乘上限 $kx$ 的导数 $k$；合并分子时用 $kx f(kx)=\displaystyle\int_0^{kx}f(kx)\,\mathrm dt$ 比盲目继续求二阶导更直接，且不依赖 $f''$ 的存在性。

> **理解关键**　区间伸长时，新加入的函数值都小于原平均值。把导数的分子写成端点值与区间内各点函数值之差的积分，正好把这一点转成符号判断。

## 第 10 题

<!-- homework-topic: 变上限积分函数的极值 -->

求函数 $y=\displaystyle\int_0^x (t-1)(t-2)^2\,\mathrm dt$ 的极值。

> **补充解答**
>
> **思路**：变上限积分求极值完全不用先积出多项式再求导——直接用微积分基本定理写出 $y'(x)$，找驻点并判断两侧导数符号即可；只在确认是极值点后才计算该点的定积分值。
>
> 对 $y$ 求导得
>
> $$
> y'(x)=(x-1)(x-2)^2.
> $$
>
> 令 $y'(x)=0$，得驻点 $x=1$ 与 $x=2$。检查 $y'(x)$ 在驻点两侧的符号（因 $(x-2)^2\ge 0$ 恒非负）：
>
> - 当 $x<1$ 时，$x-1<0$，故 $y'(x)<0$；
> - 当 $1<x<2$ 时，$x-1>0$，故 $y'(x)>0$；
> - 当 $x>2$ 时，$x-1>0$，故 $y'(x)>0$。
>
> 由此可见：$x=1$ 处导数由负变正，是**极小值点**；$x=2$ 两侧导数同正，不是极值点（而是水平拐点）。
>
> 计算极小值 $y(1)$，展开 $(t-1)(t-2)^2=(t-1)(t^2-4t+4)=t^3-5t^2+8t-4$：
>
> $$
> y(1)=\int_0^1 (t^3-5t^2+8t-4)\,\mathrm dt
> =\left[\frac{t^4}{4}-\frac{5t^3}{3}+4t^2-4t\right]_0^1
> =\frac{1}{4}-\frac{5}{3}+4-4=-\frac{17}{12}.
> $$
>
> 故函数在 $x=1$ 处取得极小值 $-\dfrac{17}{12}$，无极大值。
>
> **教材答案**：有极小值 $-\dfrac{17}{12}$。

> **易错点**：偶次因子 $(x-2)^2$ 在零点 $x=2$ 两侧不变号，不要看到驻点就直接下结论说是极值点。

## 第 11 题

<!-- homework-topic: 积分中值定理证明单调正函数不等式 -->

设 $f(x)\in C[0,1]$，单调减少且取正值，求证：对于满足 $0<\alpha<\beta<1$ 的任何 $\alpha,\beta$，都有

$$
\beta\int_0^\alpha f(x)\,\mathrm dx>\alpha\int_\alpha^\beta f(x)\,\mathrm dx.
$$

> **补充解答**
>
> **思路**：左端积分区间是 $[0,\alpha]$（长 $\alpha$），右端积分区间是 $[\alpha,\beta]$（长 $\beta-\alpha$），且两段相邻。用积分第一中值定理把两个积分分别换成“区间长度 $\times$ 中值点函数值”，系数立刻露出 $\alpha\beta$ 与 $\alpha(\beta-\alpha)$，配合 $f$ 单调减少和严格正值即可一步放缩。
>
> 因为 $f(x)\in C[0,1]$，在 $[0,\alpha]$ 与 $[\alpha,\beta]$ 上分别应用积分中值定理，存在 $\xi_1\in[0,\alpha]$ 与 $\xi_2\in[\alpha,\beta]$，使得
>
> $$
> \int_0^\alpha f(x)\,\mathrm dx=\alpha f(\xi_1),\qquad
> \int_\alpha^\beta f(x)\,\mathrm dx=(\beta-\alpha)f(\xi_2).
> $$
>
> 因为 $0\le\xi_1\le\alpha\le\xi_2\le\beta$，且 $f$ 在 $[0,1]$ 上单调减少、取正值，所以
>
> $$
> f(\xi_1)\ge f(\xi_2)>0.
> $$
>
> 又由 $0<\alpha<\beta$ 知 $\beta>\beta-\alpha>0$，于是
>
> $$
> \beta\int_0^\alpha f(x)\,\mathrm dx
> =\alpha\beta f(\xi_1)
> \ge\alpha\beta f(\xi_2)
> \gt \alpha(\beta-\alpha)f(\xi_2)
> =\alpha\int_\alpha^\beta f(x)\,\mathrm dx.
> $$
>
> 证毕。
>
> **教材提示**：利用积分中值定理。

> **易错点**：一是看清右端积分下限是 $\alpha$ 而非 $0$；二是严格不等号的关键来自 $\beta>\beta-\alpha$ 与 $f(\xi_2)>0$，这也解释了题设为何特意给出“取正值”（若 $f\equiv 0$ 则两端相等，严格不等号不成立）。

## 第 12 题

<!-- homework-topic: 积分中值定理与罗尔定理联合证明 -->

设 $f(x)$ 在 $[0,1]$ 上可微，且 $f(1)=2\displaystyle\int_0^{\frac{1}{2}}x f(x)\,\mathrm dx$。试证：$\exists\,\xi\in(0,1)$，使 $f(\xi)+\xi f'(\xi)=0$。

> **补充解答**
>
> **思路**：观察结论 $f(\xi)+\xi f'(\xi)=0$，可以看出它是乘积函数 $g(x)=x f(x)$ 的导数 $g'(\xi)=0$！再把已知条件改写成 $g$ 的形式：$g(1)=2\displaystyle\int_0^{\frac{1}{2}}g(x)\,\mathrm dx$。右边恰好是 $g$ 在 $\left[0,\dfrac{1}{2}\right]$ 上的积分平均值，用积分中值定理就能找到一点 $c\in\left[0,\dfrac{1}{2}\right]$ 使 $g(c)=g(1)$，最后在 $[c,1]$ 上用罗尔定理收尾。
>
> 构造辅助函数
>
> $$
> g(x)=x f(x),\qquad x\in[0,1].
> $$
>
> 由 $f$ 在 $[0,1]$ 上可微知 $g$ 在 $[0,1]$ 上连续、可微，且 $g'(x)=f(x)+x f'(x)$，同时 $g(1)=f(1)$。
>
> 在 $\left[0,\dfrac{1}{2}\right]$ 上对连续函数 $g(x)$ 应用积分中值定理，存在 $c\in\left[0,\dfrac{1}{2}\right]$，使得
>
> $$
> \int_0^{\frac{1}{2}}g(x)\,\mathrm dx=\frac{1}{2}g(c).
> $$
>
> 代入题设 $f(1)=2\displaystyle\int_0^{\frac{1}{2}}x f(x)\,\mathrm dx$，得
>
> $$
> g(1)=f(1)=2\cdot\frac{1}{2}g(c)=g(c).
> $$
>
> 因为 $c\le\dfrac{1}{2}<1$，区间 $[c,1]$ 是 $[0,1]$ 的非退化子区间。在 $[c,1]$ 上对 $g(x)$ 应用罗尔定理，必存在 $\xi\in(c,1)\subset(0,1)$，使得
>
> $$
> g'(\xi)=f(\xi)+\xi f'(\xi)=0.
> $$
>
> 证毕。
>
> **教材提示**：利用积分中值定理和罗尔定理。

> **易错点**：不必纠结积分中值点 $c$ 能否取到端点 $0$——即使 $c=0$，$[0,1]$ 依然满足罗尔定理条件，得到的 $\xi\in(c,1)$ 仍严格落在开区间 $(0,1)$ 内。

> **理解关键**　结论中的 $f(x)+xf'(x)$ 是 $xf(x)$ 的导数。积分中值定理先提供函数值相等的两点，罗尔定理再提供导数为零的内点。

## 第 13 题

<!-- homework-topic: 柯西-施瓦茨不等式估计函数最大值 -->

设 $f'(x)\in C[a,b]$，$f(a)=0$，求证 $\left(\displaystyle\max_{a\le x\le b}f(x)\right)^2\le(b-a)\displaystyle\int_a^b\left[f'(x)\right]^2\,\mathrm dx$。

> **补充解答**
>
> **思路**：一边是函数值（平方），一边是导数平方的积分，连接它们的桥梁是牛顿-莱布尼茨公式 $f(x)=\displaystyle\int_a^x f'(t)\,\mathrm dt$；再把“积分的平方”放大为“平方的积分”，标准工具就是柯西-施瓦茨不等式。
>
> 因为 $f'\in C[a,b]$ 且 $f(a)=0$，所以 $f\in C[a,b]$，且在 $[a,b]$ 上必存在最大值点 $x_0\in[a,b]$，满足 $f(x_0)=\displaystyle\max_{a\le x\le b}f(x)$。
>
> 由牛顿-莱布尼茨公式，
>
> $$
> f(x_0)=f(x_0)-f(a)=\int_a^{x_0}1\cdot f'(t)\,\mathrm dt.
> $$
>
> 对 $[a,x_0]$ 上的积分应用柯西-施瓦茨不等式：
>
> $$
> \bigl[f(x_0)\bigr]^2
> =\left(\int_a^{x_0}1\cdot f'(t)\,\mathrm dt\right)^2
> \le\left(\int_a^{x_0}1^2\,\mathrm dt\right)\left(\int_a^{x_0}\left[f'(t)\right]^2\,\mathrm dt\right)
> =(x_0-a)\int_a^{x_0}\left[f'(t)\right]^2\,\mathrm dt.
> $$
>
> 因为 $a\le x_0\le b$ 且 $\left[f'(t)\right]^2\ge 0$，有 $x_0-a\le b-a$ 及 $\displaystyle\int_a^{x_0}\left[f'(t)\right]^2\,\mathrm dt\le\int_a^b\left[f'(t)\right]^2\,\mathrm dt$，故
>
> $$
> \left(\max_{a\le x\le b}f(x)\right)^2
> =\bigl[f(x_0)\bigr]^2
> \le(b-a)\int_a^b\left[f'(x)\right]^2\,\mathrm dx.
> $$
>
> 证毕。
>
> **教材提示**：注意到 $f(x)=\displaystyle\int_a^x f'(t)\,\mathrm dt$，并利用柯西-许瓦兹不等式。

> **易错点**：如果把 $x_0$ 直接写成 $b$ 就只能估到 $[f(b)]^2$，而不是最大值；必须先取到最大值点 $x_0\in[a,b]$，再把 $[a,x_0]$ 放大到 $[a,b]$。

## 第 14 题

<!-- homework-topic: 单调增函数的积分不等式 -->

设 $f(x)\in C[a,b]$，单调增加，求证 $\displaystyle\int_a^b x f(x)\,\mathrm dx\ge\dfrac{a+b}{2}\int_a^b f(x)\,\mathrm dx$。

> **补充解答**
>
> **思路**：按教材提示，把常量上限 $b$ 改为变量 $t\in[a,b]$ 构造差函数 $F(t)$，转化为验证 $F(a)=0$ 与 $F'(t)\ge 0$。求导后发现恰好能凑出 $\dfrac{1}{2}\displaystyle\int_a^t\bigl[f(t)-f(x)\bigr]\,\mathrm dx$，利用 $f$ 单调增加一眼定号。
>
> 对 $t\in[a,b]$ 构造函数
>
> $$
> F(t)=\int_a^t x f(x)\,\mathrm dx-\frac{a+t}{2}\int_a^t f(x)\,\mathrm dx.
> $$
>
> 显然 $F(a)=0$。因为 $f\in C[a,b]$，$F(t)$ 在 $[a,b]$ 上可导，由乘积求导与变上限求导得
>
> $$
> \begin{aligned}
> F'(t)&=t f(t)-\frac{1}{2}\int_a^t f(x)\,\mathrm dx-\frac{a+t}{2}f(t)\\
> &=\frac{t-a}{2}f(t)-\frac{1}{2}\int_a^t f(x)\,\mathrm dx\\
> &=\frac{1}{2}\int_a^t\bigl[f(t)-f(x)\bigr]\,\mathrm dx.
> \end{aligned}
> $$
>
> 因为 $f$ 在 $[a,b]$ 上单调增加，对任意 $x\in[a,t]$ 均有 $f(t)-f(x)\ge 0$，故 $F'(t)\ge 0$ 在 $[a,b]$ 上恒成立。从而 $F(t)$ 在 $[a,b]$ 上单调增加，因此
>
> $$
> F(b)\ge F(a)=0,
> $$
>
> 即 $\displaystyle\int_a^b x f(x)\,\mathrm dx\ge\dfrac{a+b}{2}\int_a^b f(x)\,\mathrm dx$。证毕。
>
> （注：本题也可用第 9 次作业第 6 题的中点 $m=\dfrac{a+b}{2}$ 对折代换法证明，两种思路分别展示了“变上限微分法”与“对称配对法”的典型用法。）
>
> **教材提示**：将 $b$ 换成 $t$，用微分学的方法证明不等式。

## 第 15 题

<!-- homework-topic: 不定积分、定积分与反常积分综合计算 -->

计算下列积分：

**（1）** $\displaystyle\int\dfrac{x\ln x}{(1+x^2)^{\frac{3}{2}}}\,\mathrm dx$；

> **补充解答**
>
> **思路**：$\ln x$ 求导能消去对数，而剩下的 $\dfrac{x}{(1+x^2)^{\frac{3}{2}}}\,\mathrm dx$ 恰好是 $-\dfrac{1}{\sqrt{1+x^2}}$ 的微分！先分部积分把对数打掉，再对剩余的代数根式积分令 $t=\sqrt{1+x^2}$ 有理化。
>
> 由 $\ln x$ 知定义域为 $x>0$。注意到 $\dfrac{x}{(1+x^2)^{\frac{3}{2}}}\,\mathrm dx=\dfrac{1}{2}(1+x^2)^{-\frac{3}{2}}\,\mathrm d(1+x^2)=\mathrm d\left(-\dfrac{1}{\sqrt{1+x^2}}\right)$，分部积分取 $u=\ln x$，$v=-\dfrac{1}{\sqrt{1+x^2}}$：
>
> $$
> \int\frac{x\ln x}{(1+x^2)^{\frac{3}{2}}}\,\mathrm dx
> =-\frac{\ln x}{\sqrt{1+x^2}}+\int\frac{\mathrm dx}{x\sqrt{1+x^2}}.
> $$
>
> 对右端积分令 $t=\sqrt{1+x^2}$（$t>1$），则 $x^2=t^2-1$，$x\,\mathrm dx=t\,\mathrm dt$：
>
> $$
> \begin{aligned}
> \int\frac{\mathrm dx}{x\sqrt{1+x^2}}
> &=\int\frac{x\,\mathrm dx}{x^2\sqrt{1+x^2}}
> =\int\frac{t\,\mathrm dt}{(t^2-1)t}
> =\int\frac{\mathrm dt}{t^2-1}\\
> &=\frac{1}{2}\int\left(\frac{1}{t-1}-\frac{1}{t+1}\right)\mathrm dt
> =\frac{1}{2}\ln\frac{t-1}{t+1}+C.
> \end{aligned}
> $$
>
> 分子分母同乘 $t-1$（$x>0$ 时 $t-1=\sqrt{1+x^2}-1>0$）：
>
> $$
> \frac{1}{2}\ln\frac{t-1}{t+1}
> =\frac{1}{2}\ln\frac{(t-1)^2}{t^2-1}
> =\frac{1}{2}\ln\frac{(\sqrt{1+x^2}-1)^2}{x^2}
> =\ln\frac{\sqrt{1+x^2}-1}{x}.
> $$
>
> 故原积分为
>
> $$
> \int\frac{x\ln x}{(1+x^2)^{\frac{3}{2}}}\,\mathrm dx
> =-\frac{\ln x}{\sqrt{1+x^2}}+\ln\frac{\sqrt{1+x^2}-1}{x}+C.
> $$
>
> **教材答案**：$-\dfrac{\ln x}{\sqrt{1+x^2}}+\ln\dfrac{\sqrt{1+x^2}-1}{x}+C$。

> **易错点**：$-\displaystyle\int v\,\mathrm du$ 中 $v$ 带负号，两个负号相抵后剩余积分前为“$+$”；另外 $\ln\dfrac{\sqrt{1+x^2}-1}{x}$ 与 $-\ln\dfrac{\sqrt{1+x^2}+1}{x}$ 是完全等价的写法。

**（2）** $\displaystyle\int\dfrac{1-\cos x}{1+\cos x}\,\mathrm dx$；

> **补充解答**
>
> **思路**：看到 $1-\cos x$ 与 $1+\cos x$ 的比值，直接用半角公式化成 $\tan^2\dfrac{x}{2}$，再用 $\tan^2\dfrac{x}{2}=\sec^2\dfrac{x}{2}-1$ 一步积分。
>
> $$
> \begin{aligned}
> \int\frac{1-\cos x}{1+\cos x}\,\mathrm dx
> &=\int\frac{2\sin^2\frac{x}{2}}{2\cos^2\frac{x}{2}}\,\mathrm dx
> =\int\tan^2\frac{x}{2}\,\mathrm dx\\
> &=\int\left(\sec^2\frac{x}{2}-1\right)\mathrm dx
> =2\tan\frac{x}{2}-x+C.
> \end{aligned}
> $$
>
> **教材答案**：$2\tan\dfrac{x}{2}-x+C$。

> **易错点**：$\displaystyle\int\sec^2\dfrac{x}{2}\,\mathrm dx=2\tan\dfrac{x}{2}+C$，不要漏掉凑微分 $\mathrm d\left(\dfrac{x}{2}\right)$ 产生的系数 $2$。

**（3）** $\displaystyle\int x^3\sqrt{1+x^2}\,\mathrm dx$；

> **补充解答**
>
> **思路**：根号外是奇次幂 $x^3=x^2\cdot x$，留出一个 $x\,\mathrm dx$ 配合 $t=\sqrt{1+x^2}$，剩下的 $x^2=t^2-1$ 全变成 $t$ 的多项式。
>
> 令 $t=\sqrt{1+x^2}$，则 $x^2=t^2-1$，$x\,\mathrm dx=t\,\mathrm dt$：
>
> $$
> \begin{aligned}
> \int x^3\sqrt{1+x^2}\,\mathrm dx
> &=\int x^2\sqrt{1+x^2}\cdot x\,\mathrm dx
> =\int (t^2-1)t\cdot t\,\mathrm dt\\
> &=\int (t^4-t^2)\,\mathrm dt
> =\frac{t^5}{5}-\frac{t^3}{3}+C
> =\frac{t^3}{15}(3t^2-5)+C.
> \end{aligned}
> $$
>
> 回代 $t=\sqrt{1+x^2}$（$t^2=1+x^2$）：
>
> $$
> \frac{1}{15}(1+x^2)\bigl(3(1+x^2)-5\bigr)\sqrt{1+x^2}+C
> =\frac{1}{15}(1+x^2)(3x^2-2)\sqrt{1+x^2}+C
> =\frac{1}{15}(3x^4+x^2-2)\sqrt{1+x^2}+C.
> $$
>
> **教材答案**：$\dfrac{1}{15}(3x^4+x^2-2)\sqrt{1+x^2}+C$。

**（4）** $\displaystyle\int\dfrac{x^3}{(1+x^3)^2}\,\mathrm dx$；

> **补充解答**
>
> **思路**：直接把 $(1+x^3)^2=(1+x)^2(1-x+x^2)^2$ 做部分分式会有 6 个待定系数，计算冗长。观察分子 $x^3=x\cdot x^2$，而 $\dfrac{x^2\,\mathrm dx}{(1+x^3)^2}=\mathrm d\left(-\dfrac{1}{3(1+x^3)}\right)$，**先分部积分降次**，把分母的平方降为一次后再做简单部分分式！
>
> 取 $u=x$，$\mathrm dv=\dfrac{x^2\,\mathrm dx}{(1+x^3)^2}=\dfrac{1}{3}\dfrac{\mathrm d(1+x^3)}{(1+x^3)^2}$，则 $\mathrm du=\mathrm dx$，$v=-\dfrac{1}{3(1+x^3)}$：
>
> $$
> \int\frac{x^3}{(1+x^3)^2}\,\mathrm dx
> =-\frac{x}{3(1+x^3)}+\frac{1}{3}\int\frac{\mathrm dx}{1+x^3}.
> $$
>
> 将 $\dfrac{1}{1+x^3}=\dfrac{1}{(1+x)(1-x+x^2)}$ 拆为部分分式：
>
> $$
> \frac{1}{(1+x)(1-x+x^2)}=\frac{A}{1+x}+\frac{Bx+C}{1-x+x^2}.
> $$
>
> 去分母得 $1=A(1-x+x^2)+(Bx+C)(1+x)$。取 $x=-1$ 得 $3A=1\implies A=\dfrac{1}{3}$；比较 $x^2$ 系数得 $A+B=0\implies B=-\dfrac{1}{3}$；比较常数项得 $A+C=1\implies C=\dfrac{2}{3}$。于是
>
> $$
> \begin{aligned}
> \int\frac{\mathrm dx}{1+x^3}
> &=\frac{1}{3}\int\frac{\mathrm dx}{1+x}-\frac{1}{3}\int\frac{x-2}{x^2-x+1}\,\mathrm dx\\
> &=\frac{1}{3}\ln|1+x|-\frac{1}{3}\int\left[\frac{1}{2}\cdot\frac{2x-1}{x^2-x+1}-\frac{3}{2}\cdot\frac{1}{\left(x-\frac{1}{2}\right)^2+\left(\frac{\sqrt{3}}{2}\right)^2}\right]\mathrm dx\\
> &=\frac{1}{3}\ln|1+x|-\frac{1}{6}\ln(1-x+x^2)+\frac{1}{2}\cdot\frac{2}{\sqrt{3}}\arctan\frac{2x-1}{\sqrt{3}}+C_1\\
> &=\frac{1}{6}\ln\frac{(1+x)^2}{1-x+x^2}+\frac{\sqrt{3}}{3}\arctan\frac{2x-1}{\sqrt{3}}+C_1.
> \end{aligned}
> $$
>
> 乘以 $\dfrac{1}{3}$ 代回原式，得
>
> $$
> \int\frac{x^3}{(1+x^3)^2}\,\mathrm dx
> =-\frac{x}{3(1+x^3)}+\frac{1}{18}\ln\frac{(1+x)^2}{1-x+x^2}+\frac{\sqrt{3}}{9}\arctan\frac{2x-1}{\sqrt{3}}+C.
> $$
>
> **教材答案**：$-\dfrac{x}{3(1+x^3)}+\dfrac{1}{18}\ln\dfrac{(1+x)^2}{1-x+x^2}+\dfrac{\sqrt{3}}{9}\arctan\dfrac{2x-1}{\sqrt{3}}+C$。

> **易错点**：配方计算 $\displaystyle\int\dfrac{x-2}{x^2-x+1}\,\mathrm dx$ 时，把分子拆成 $\dfrac{1}{2}(2x-1)-\dfrac{3}{2}$ 后，前面还有 $-\dfrac{1}{3}$，负负得正后 $\arctan$ 项前为正号，且别忘了最终整体再乘一次分部积分带来的 $\dfrac{1}{3}$。

**（5）** $\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\dfrac{e^x}{1+e^x}\sin^4 x\,\mathrm dx$；

> **补充解答**
>
> **思路**：对称区间 $\left[-\dfrac{\pi}{2},\dfrac{\pi}{2}\right]$ 上出现 $\dfrac{e^x}{1+e^x}$ 乘偶函数 $\sin^4 x$，这是“对称区间反号配对”的标志性信号——因为 $\dfrac{e^x}{1+e^x}+\dfrac{e^{-x}}{1+e^{-x}}=1$，配对相加立刻消去指数因子！
>
> 记原积分为 $I$，作代换 $x=-t$（$\mathrm dx=-\mathrm dt$），利用 $\sin^4(-t)=\sin^4 t$：
>
> $$
> I=\int_{\frac{\pi}{2}}^{-\frac{\pi}{2}}\frac{e^{-t}}{1+e^{-t}}\sin^4 t\,(-\mathrm dt)
> =\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\frac{1}{1+e^t}\sin^4 t\,\mathrm dt
> =\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\frac{1}{1+e^x}\sin^4 x\,\mathrm dx.
> $$
>
> 与原式相加：
>
> $$
> 2I=\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\left(\frac{e^x}{1+e^x}+\frac{1}{1+e^x}\right)\sin^4 x\,\mathrm dx
> =\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\sin^4 x\,\mathrm dx
> =2\int_0^{\frac{\pi}{2}}\sin^4 x\,\mathrm dx,
> $$
>
> 故由 Wallis 点火公式得
>
> $$
> I=\int_0^{\frac{\pi}{2}}\sin^4 x\,\mathrm dx=\frac{3}{4}\cdot\frac{1}{2}\cdot\frac{\pi}{2}=\frac{3\pi}{16}.
> $$
>
> **教材答案**：$\dfrac{3\pi}{16}$。

**（6）** $\displaystyle\int_0^{\frac{1}{2}}\dfrac{\arcsin\sqrt{x}}{\sqrt{1-x}}\,\mathrm dx$；

> **补充解答**
>
> **思路**：$\arcsin\sqrt{x}$ 和 $\sqrt{1-x}$ 同时提示令 $\sqrt{x}=\sin t$（即 $t=\arcsin\sqrt{x}$），这样分母的 $\sqrt{1-x}=\cos t$ 恰好与 $\mathrm dx=2\sin t\cos t\,\mathrm dt$ 中的 $\cos t$ 约掉，化为极简的 $\displaystyle\int t\sin t\,\mathrm dt$。
>
> 令 $t=\arcsin\sqrt{x}$，则 $x=\sin^2 t$，$\mathrm dx=2\sin t\cos t\,\mathrm dt$，$\sqrt{1-x}=\cos t$。当 $x=0$ 时 $t=0$，当 $x=\dfrac{1}{2}$ 时 $\sin t=\dfrac{\sqrt{2}}{2}$，故 $t=\dfrac{\pi}{4}$。代入后分部积分（取 $u=t,\mathrm dv=\sin t\,\mathrm dt,v=-\cos t$）：
>
> $$
> \begin{aligned}
> \int_0^{\frac{1}{2}}\frac{\arcsin\sqrt{x}}{\sqrt{1-x}}\,\mathrm dx
> &=\int_0^{\frac{\pi}{4}}\frac{t}{\cos t}\cdot 2\sin t\cos t\,\mathrm dt
> =2\int_0^{\frac{\pi}{4}}t\sin t\,\mathrm dt\\
> &=2\left(\bigl[-t\cos t\bigr]_0^{\frac{\pi}{4}}+\int_0^{\frac{\pi}{4}}\cos t\,\mathrm dt\right)\\
> &=2\bigl[-t\cos t+\sin t\bigr]_0^{\frac{\pi}{4}}\\
> &=2\left(-\frac{\pi}{4}\cdot\frac{\sqrt{2}}{2}+\frac{\sqrt{2}}{2}\right)
> =\sqrt{2}-\frac{\sqrt{2}}{4}\pi.
> \end{aligned}
> $$
>
> **教材答案**：$\sqrt{2}-\dfrac{\sqrt{2}}{4}\pi$。

**（7）** $\displaystyle\int_{-\pi}^{5\pi}(\cos x\cos 2x\cos 4x+\sin x\sin 2x\sin 4x)\,\mathrm dx$；

> **补充解答**
>
> **思路**：积分区间 $[-\pi,5\pi]$ 长度是 $6\pi=3\times 2\pi$，恰好是周期 $2\pi$ 的整数倍！因此先折成 $3$ 倍的 $[-\pi,\pi]$ 积分，再用奇偶性与区间对称性分别判零，免去繁琐的积化和差展开。
>
> 记被积函数为 $g(x)=g_1(x)+g_2(x)$，其中 $g_1(x)=\cos x\cos 2x\cos 4x$，$g_2(x)=\sin x\sin 2x\sin 4x$。两者均以 $2\pi$ 为周期，而 $[-\pi,5\pi]$ 恰为 3 个周期，故
>
> $$
> \int_{-\pi}^{5\pi}g(x)\,\mathrm dx=3\int_{-\pi}^{\pi}g_1(x)\,\mathrm dx+3\int_{-\pi}^{\pi}g_2(x)\,\mathrm dx.
> $$
>
> - $g_2(-x)=(-\sin x)(-\sin 2x)(-\sin 4x)=-g_2(x)$ 为奇函数，故 $\displaystyle\int_{-\pi}^{\pi}g_2(x)\,\mathrm dx=0$。
> - $g_1(x)$ 为偶函数，故 $\displaystyle\int_{-\pi}^{\pi}g_1(x)\,\mathrm dx=2\int_0^{\pi}g_1(x)\,\mathrm dx$。对 $[0,\pi]$ 作代换 $x=\pi-t$，因
>
> $$
> g_1(\pi-t)=\cos(\pi-t)\cos(2\pi-2t)\cos(4\pi-4t)=(-\cos t)\cos 2t\cos 4t=-g_1(t),
> $$
>
> 所以 $\displaystyle\int_0^{\pi}g_1(x)\,\mathrm dx=-\int_0^{\pi}g_1(t)\,\mathrm dt\implies\int_0^{\pi}g_1(x)\,\mathrm dx=0$。
>
> 综上，原积分为 $0$。（亦可积化和差展开为 $\cos(kx)$ 与 $\sin(kx)$，$k\in\{1,3,5,7\}$ 的线性组合，每项在 $3$ 个完整周期上的积分均为 $0$。）
>
> **教材答案**：$0$。

**（8）** $\displaystyle\int_{-1}^{1}\dfrac{\mathrm d}{\mathrm dx}\left(\dfrac{1}{1+2^{\frac{1}{x}}}\right)\mathrm dx$；

> **补充解答**
>
> **思路**：先检查原函数能否跨过零点。记 $F(x)=\dfrac{1}{1+2^{\frac{1}{x}}}$，不能直接用 $F(1)-F(-1)$——必须先检查 $F(x)$ 在 $[-1,1]$ 上是否处处连续。
>
> 令 $F(x)=\dfrac{1}{1+2^{\frac{1}{x}}}$（$x\neq 0$），求导得被积函数
>
> $$
> f(x)=F'(x)=\frac{2^{\frac{1}{x}}\ln 2}{x^2\left(1+2^{\frac{1}{x}}\right)^2}>0\qquad(x\neq 0).
> $$
>
> 检查 $x=0$ 处的极限：
>
> - 当 $x\to 0^-$ 时，$\dfrac{1}{x}\to-\infty$，$2^{\frac{1}{x}}\to 0$，故 $F(0^-)=\displaystyle\lim_{x\to 0^-}\dfrac{1}{1+2^{\frac{1}{x}}}=1$；
> - 当 $x\to 0^+$ 时，$\dfrac{1}{x}\to+\infty$，$2^{\frac{1}{x}}\to+\infty$，故 $F(0^+)=\displaystyle\lim_{x\to 0^+}\dfrac{1}{1+2^{\frac{1}{x}}}=0$。
>
> 可见 $F(x)$ 在 $x=0$ 处有高度为 $-1$ 的**跳跃间断点**，并非 $[-1,1]$ 上的原函数；而 $x\to 0$ 时 $f(x)\to 0$，补充定义 $f(0)=0$ 后 $f\in C[-1,1]$，故在 $[-1,1]$ 上可积。
>
> 必须在 $x=0$ 处将积分拆成 $[-1,0]$ 与 $[0,1]$ 两段，在每段内分别利用单侧极限应用牛顿-莱布尼茨公式：
>
> $$
> \begin{aligned}
> \int_{-1}^{1}f(x)\,\mathrm dx
> &=\lim_{\varepsilon\to 0^+}\int_{-1}^{-\varepsilon}F'(x)\,\mathrm dx+\lim_{\delta\to 0^+}\int_{\delta}^{1}F'(x)\,\mathrm dx\\
> &=\bigl[F(0^-)-F(-1)\bigr]+\bigl[F(1)-F(0^+)\bigr]\\
> &=\left(1-\frac{1}{1+2^{-1}}\right)+\left(\frac{1}{1+2^1}-0\right)\\
> &=\left(1-\frac{2}{3}\right)+\left(\frac{1}{3}-0\right)=\frac{2}{3}.
> \end{aligned}
> $$
>
> **教材答案**：$\dfrac{2}{3}$。

![分段原函数 F 在原点下跳 1 与被积函数 f 非负的对照示意图](/images/campus-mathematical-analysis/rev04-q15-8-jump-nl.svg)

*图：左图展示 $F(x)$ 在 $x=0$ 处发生 $-1$ 的下跳，直接套 $F(1)-F(-1)=-\dfrac{1}{3}$ 会把这一下跳错误算入积分；右图展示 $f(x)\ge 0$ 在原点平滑归零，左右两段面积各为 $\dfrac{1}{3}$，总和为 $\dfrac{2}{3}$。*

> **易错点**：补定义后的 $f$ 连续、非负且不恒为零，所以积分严格为正；若忽略 $F(x)$ 在 $x=0$ 的跳跃而直接写 $F(1)-F(-1)=\dfrac{1}{3}-\dfrac{2}{3}=-\dfrac{1}{3}$，光看符号就能立刻发现出错。

**（9）** $\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\cot x\,\mathrm dx$；

> **补充解答**
>
> **思路**：$\cot x=\dfrac{\cos x}{\sin x}$ 在区间内部 $x=0$ 处无界（瑕点），不可直接按奇函数判 $0$，必须以 $x=0$ 为界拆分，检查两段是否各自收敛。
>
> $x=0\in\left(-\dfrac{\pi}{2},\dfrac{\pi}{2}\right)$ 是被积函数的瑕点。将积分拆为
>
> $$
> \int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\cot x\,\mathrm dx
> =\int_{-\frac{\pi}{2}}^{0}\cot x\,\mathrm dx+\int_{0}^{\frac{\pi}{2}}\cot x\,\mathrm dx.
> $$
>
> 考察右半段：
>
> $$
> \int_{0}^{\frac{\pi}{2}}\cot x\,\mathrm dx
> =\lim_{\varepsilon\to 0^+}\int_{\varepsilon}^{\frac{\pi}{2}}\frac{\cos x}{\sin x}\,\mathrm dx
> =\lim_{\varepsilon\to 0^+}\bigl[\ln\sin x\bigr]_{\varepsilon}^{\frac{\pi}{2}}
> =\lim_{\varepsilon\to 0^+}(0-\ln\sin\varepsilon)=+\infty.
> $$
>
> 右半段发散（左半段同样发散到 $-\infty$），故原反常积分**发散**。
>
> **教材答案**：发散。

> **易错点**：和第 3（4）题一样，奇函数在对称区间上的反常积分若在原点发散，不能用“奇函数积分为 $0$”抵消；$0$ 只是柯西主值，不是广义积分收敛值。

**（10）** $\displaystyle\int_0^2\dfrac{\mathrm dx}{\sqrt{\lvert x^2-1\rvert}}$。

> **补充解答**
>
> **思路**：$x=1\in(0,2)$ 既是绝对值去符号的分界点，又是分母为零的瑕点。在 $x=1$ 处拆成 $[0,1)$ 与 $(1,2]$ 两段反常积分，分别对应 $\arcsin x$ 与 $\ln\left(x+\sqrt{x^2-1}\right)$ 两个标准原函数。
>
> 在 $x=1$ 处拆分为两段反常积分：
>
> - 在 $[0,1)$ 上，$x^2-1<0$，故 $\lvert x^2-1\rvert=1-x^2$：
>   $$
>   \int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}
>   =\lim_{\varepsilon\to 0^+}\bigl[\arcsin x\bigr]_0^{1-\varepsilon}
>   =\frac{\pi}{2}-0=\frac{\pi}{2}.
>   $$
> - 在 $(1,2]$ 上，$x^2-1>0$，故 $\lvert x^2-1\rvert=x^2-1$：
>   $$
>   \int_1^2\frac{\mathrm dx}{\sqrt{x^2-1}}
>   =\lim_{\delta\to 0^+}\Bigl[\ln\bigl(x+\sqrt{x^2-1}\bigr)\Bigr]_{1+\delta}^2
>   =\ln(2+\sqrt{3})-\ln 1=\ln(2+\sqrt{3}).
>   $$
>
> 两段均收敛，相加得
>
> $$
> \int_0^2\frac{\mathrm dx}{\sqrt{\lvert x^2-1\rvert}}=\frac{\pi}{2}+\ln(2+\sqrt{3}).
> $$
>
> **教材答案**：$\dfrac{\pi}{2}+\ln(2+\sqrt{3})$。

## 第 16 题

<!-- homework-topic: 证明题：区间对称、凸函数上界、倒数换元与对数不等式 -->

证明题：

**（1）** 设 $f(x)\in C[a,b]$，求证 $\displaystyle\int_a^b f(x)\,\mathrm dx=\int_a^b f(b+a-x)\,\mathrm dx$，并由此导出等式 $\displaystyle\int_0^\pi x f(\sin x)\,\mathrm dx=\dfrac{\pi}{2}\int_0^\pi f(\sin x)\,\mathrm dx$；

> **补充解答**
>
> **思路**：第一问是区间翻折代换 $t=b+a-x$；第二问利用 $\sin(\pi-x)=\sin x$，把第一问的公式套到 $x f(\sin x)$ 上，翻转后出现 $(\pi-x)f(\sin x)$，与原积分相加即可把 $x$ 消成常数 $\pi$。
>
> **第一问**：令 $t=b+a-x$，则 $x=b+a-t$，$\mathrm dx=-\mathrm dt$。当 $x=a$ 时 $t=b$，当 $x=b$ 时 $t=a$。于是
>
> $$
> \int_a^b f(x)\,\mathrm dx
> =\int_b^a f(b+a-t)\,(-\mathrm dt)
> =\int_a^b f(b+a-t)\,\mathrm dt
> =\int_a^b f(b+a-x)\,\mathrm dx.
> $$
>
> **第二问**（隐含 $f\in C[0,1]$，使 $f(\sin x)$ 在 $[0,\pi]$ 上连续）：记 $I=\displaystyle\int_0^\pi x f(\sin x)\,\mathrm dx$。在 $[0,\pi]$ 上对连续函数 $g(x)=x f(\sin x)$ 应用第一问结论（取 $a=0,b=\pi$），并利用 $\sin(\pi-x)=\sin x$：
>
> $$
> I=\int_0^\pi (\pi-x)f\bigl(\sin(\pi-x)\bigr)\,\mathrm dx
> =\pi\int_0^\pi f(\sin x)\,\mathrm dx-\int_0^\pi x f(\sin x)\,\mathrm dx
> =\pi\int_0^\pi f(\sin x)\,\mathrm dx-I.
> $$
>
> 移项得 $2I=\pi\displaystyle\int_0^\pi f(\sin x)\,\mathrm dx$，即
>
> $$
> \int_0^\pi x f(\sin x)\,\mathrm dx=\frac{\pi}{2}\int_0^\pi f(\sin x)\,\mathrm dx.
> $$
>
> 证毕。（注：教材第 249–250 页「答案与提示」中未列第 16 题答案。）

**（2）** 设 $f''(x)>0\;(x\in[a,b])$，求证 $\dfrac{1}{b-a}\displaystyle\int_a^b f(x)\,\mathrm dx\le\dfrac{f(a)+f(b)}{2}$；

> **补充解答**
>
> **思路**：两边同乘 $b-a$，右端 $\dfrac{f(a)+f(b)}{2}(b-a)$ 正是连接 $(a,f(a))$ 与 $(b,f(b))$ 的弦下方梯形的面积！而 $f''(x)>0$ 说明函数下凸，整段曲线都压在弦的下方，直接证明 $f(x)\le L(x)$ 再两边积分即可。
>
> 连接端点 $(a,f(a))$ 与 $(b,f(b))$ 的割线（弦）方程为
>
> $$
> L(x)=f(a)+\frac{f(b)-f(a)}{b-a}(x-a),\qquad x\in[a,b].
> $$
>
> 构造差函数 $h(x)=f(x)-L(x)$，则 $h(a)=h(b)=0$，且在 $[a,b]$ 上 $h''(x)=f''(x)>0$。
>
> 由罗尔定理，存在 $c\in(a,b)$ 使 $h'(c)=0$。因为 $h''(x)>0$，所以 $h'(x)$ 在 $[a,b]$ 上严格单调增加，从而在 $[a,c)$ 上 $h'(x)<0$，在 $(c,b]$ 上 $h'(x)>0$。故 $h(x)$ 在 $[a,c]$ 上严格递减、在 $[c,b]$ 上严格递增，因此在 $[a,b]$ 上恒有
>
> $$
> h(x)\le\max\{h(a),h(b)\}=0,\qquad\text{即 }f(x)\le L(x)
> $$
>
> （且在开区间 $(a,b)$ 内严格成立 $f(x)<L(x)$）。两边在 $[a,b]$ 上积分（$a<b$）：
>
> $$
> \int_a^b f(x)\,\mathrm dx
> \le\int_a^b L(x)\,\mathrm dx
> =\int_a^b\left[f(a)+\frac{f(b)-f(a)}{b-a}(x-a)\right]\mathrm dx
> =\frac{f(a)+f(b)}{2}(b-a).
> $$
>
> 两边同除以 $b-a>0$，即得
>
> $$
> \frac{1}{b-a}\int_a^b f(x)\,\mathrm dx\le\frac{f(a)+f(b)}{2}.
> $$
>
> 证毕。

![下凸函数 y = f(x) 位于弦 y = L(x) 下方、曲边梯形面积不超过梯形面积的几何示意图](/images/campus-mathematical-analysis/rev04-q16-2-convex-trapezoid.svg)

*图：当 $f''(x)>0$ 时，蓝色曲边梯形位于红色弦 $L(x)$ 下方，沙色楔形即为梯形多出的面积，直观对应 Hermite–Hadamard 不等式的上界（与第 9 次作业第 5 题的中点切线下界正好配对）。*

**（3）** 证明 $\displaystyle\int_x^1\dfrac{\mathrm dx}{1+x^2}=\int_1^{\frac{1}{x}}\dfrac{\mathrm dx}{1+x^2}\;(x>0)$；

> **补充解答**
>
> **思路**：看到上下限从 $[x,1]$ 变成 $\left[1,\dfrac{1}{x}\right]$，立刻想到倒数换元 $t=\dfrac{1}{u}$；同时先把积分内的哑变量改写为 $t$，以免与上限 $x$ 混淆。
>
> 将积分变量改记为 $t$。在左端积分 $\displaystyle\int_x^1\dfrac{\mathrm dt}{1+t^2}$ 中令 $t=\dfrac{1}{u}$（$x>0$ 保证区间不含 $0$），则 $\mathrm dt=-\dfrac{\mathrm du}{u^2}$；当 $t=x$ 时 $u=\dfrac{1}{x}$，当 $t=1$ 时 $u=1$。于是
>
> $$
> \int_x^1\frac{\mathrm dt}{1+t^2}
> =\int_{\frac{1}{x}}^1\frac{1}{1+\frac{1}{u^2}}\left(-\frac{\mathrm du}{u^2}\right)
> =-\int_{\frac{1}{x}}^1\frac{\mathrm du}{u^2+1}
> =\int_1^{\frac{1}{x}}\frac{\mathrm du}{1+u^2}.
> $$
>
> 哑变量换回原记号即得所证等式。证毕。（该等式在积分意义下等价于恒等式 $\arctan x+\arctan\dfrac{1}{x}=\dfrac{\pi}{2}\;(x>0)$。）

**（4）** 证明 $\displaystyle\int_1^a\dfrac{1}{x}f\left(x^2+\dfrac{a^2}{x^2}\right)\mathrm dx=\int_1^a\dfrac{1}{x}f\left(x+\dfrac{a^2}{x}\right)\mathrm dx$；

> **补充解答**
>
> **思路**：左端自变量是 $x^2+\dfrac{a^2}{x^2}$，右端是 $x+\dfrac{a^2}{x}$！第一步自然是令 $u=x^2$ 把二次变一次，此时上限从 $a$ 变成 $a^2$、前面多出因子 $\dfrac{1}{2}$；接着把 $[1,a^2]$ 在 $a$ 处劈成 $[1,a]$ 与 $[a,a^2]$ 两段，并对第二段做倒数翻折 $u=\dfrac{a^2}{t}$——注意到 $u+\dfrac{a^2}{u}$ 与 $\dfrac{\mathrm du}{u}$ 在此代换下都保持不变，两段正好相等，抵消掉 $\dfrac{1}{2}$！
>
> 题设隐含 $a>0$（且 $f$ 在相关取值区间上连续）。在左端作换元 $u=x^2$，则 $\mathrm du=2x\,\mathrm dx\implies\dfrac{\mathrm dx}{x}=\dfrac{\mathrm du}{2u}$；当 $x=1$ 时 $u=1$，当 $x=a$ 时 $u=a^2$。因此
>
> $$
> \begin{aligned}
> \int_1^a\frac{1}{x}f\left(x^2+\frac{a^2}{x^2}\right)\mathrm dx
> &=\frac{1}{2}\int_1^{a^2}\frac{1}{u}f\left(u+\frac{a^2}{u}\right)\mathrm du\\
> &=\frac{1}{2}\int_1^a\frac{1}{u}f\left(u+\frac{a^2}{u}\right)\mathrm du+\frac{1}{2}\int_a^{a^2}\frac{1}{u}f\left(u+\frac{a^2}{u}\right)\mathrm du.
> \end{aligned}
> $$
>
> 对第二个积分作倒数代换 $u=\dfrac{a^2}{t}$，则 $\mathrm du=-\dfrac{a^2}{t^2}\,\mathrm dt\implies\dfrac{\mathrm du}{u}=-\dfrac{\mathrm dt}{t}$；当 $u=a$ 时 $t=a$，当 $u=a^2$ 时 $t=1$，且 $u+\dfrac{a^2}{u}=\dfrac{a^2}{t}+t$。于是
>
> $$
> \int_a^{a^2}\frac{1}{u}f\left(u+\frac{a^2}{u}\right)\mathrm du
> =\int_a^1 f\left(\frac{a^2}{t}+t\right)\left(-\frac{\mathrm dt}{t}\right)
> =\int_1^a\frac{1}{t}f\left(t+\frac{a^2}{t}\right)\mathrm dt.
> $$
>
> 将此结果代回上式，两段积分相等并合并：
>
> $$
> \int_1^a\frac{1}{x}f\left(x^2+\frac{a^2}{x^2}\right)\mathrm dx
> =\frac{1}{2}\cdot 2\int_1^a\frac{1}{x}f\left(x+\frac{a^2}{x}\right)\mathrm dx
> =\int_1^a\frac{1}{x}f\left(x+\frac{a^2}{x}\right)\mathrm dx.
> $$
>
> 证毕。

> **易错点**：$\dfrac{\mathrm du}{u}$ 是乘法群上的不变微分，作 $u=\dfrac{a^2}{t}$ 时不仅要换被积式，还要把上下限从 $[a,a^2]$ 翻转成 $[a,1]$，负号与翻转相消后两段才相加成 $2$ 倍。该证明对 $0<a<1$、$a=1$ 和 $a>1$ 均成立。

**（5）** 证明 $\ln\dfrac{p}{q}\le\dfrac{p-q}{\sqrt{pq}}$，其中 $p\ge q>0$。

> **补充解答**
>
> **思路**：不等式对 $p,q$ 是零次齐次的（分子分母同除以 $q$ 后只与比值 $\dfrac{p}{q}$ 有关）。看到右端分母是 $\sqrt{pq}$，令 $u=\sqrt{\dfrac{p}{q}}\ge 1$，立刻把双变量不等式压成单变量不等式 $2\ln u\le u-\dfrac{1}{u}$，求导或直接写成平方积分即证！
>
> 令 $u=\sqrt{\dfrac{p}{q}}$，由 $p\ge q>0$ 知 $u\ge 1$，且
>
> $$
> \ln\frac{p}{q}=\ln(u^2)=2\ln u,\qquad
> \frac{p-q}{\sqrt{pq}}=\sqrt{\frac{p}{q}}-\sqrt{\frac{q}{p}}=u-\frac{1}{u}.
> $$
>
> 构造辅助函数 $\varphi(u)=u-\dfrac{1}{u}-2\ln u$（$u\ge 1$）。显然 $\varphi(1)=1-1-0=0$，求导得
>
> $$
> \varphi'(u)=1+\frac{1}{u^2}-\frac{2}{u}=\left(1-\frac{1}{u}\right)^2\ge 0\qquad(u\ge 1).
> $$
>
> 故 $\varphi(u)$ 在 $[1,+\infty)$ 上单调增加，从而对一切 $u\ge 1$ 有 $\varphi(u)\ge\varphi(1)=0$（等价于直接积分形式 $u-\dfrac{1}{u}-2\ln u=\displaystyle\int_1^u\left(1-\dfrac{1}{t}\right)^2\mathrm dt\ge 0$），即 $2\ln u\le u-\dfrac{1}{u}$。回代 $u=\sqrt{\dfrac{p}{q}}$ 得
>
> $$
> \ln\frac{p}{q}\le\frac{p-q}{\sqrt{pq}}.
> $$
>
> 证毕（当且仅当 $p=q$ 时取等号）。

## 第 17 题

<!-- homework-topic: 待定系数法求递推积分与最小二乘逼近 -->

试确定常数 $A,B$，使得

**（1）** $\displaystyle\int\dfrac{\mathrm dx}{(a+b\cos x)^2}=\dfrac{A\sin x}{a+b\cos x}+B\int\dfrac{\mathrm dx}{a+b\cos x}\;(|a|\neq|b|)$；

> **补充解答**
>
> **思路**：等式两边都含不定积分，**千万不要硬算左端积分**！直接对等式两边求导，消去积分号后通分比较 $\cos x$ 项与常数项系数，列出关于 $A,B$ 的二元一次方程组即可。
>
> 等式两边对 $x$ 求导：
>
> $$
> \frac{1}{(a+b\cos x)^2}
> =\frac{A\cos x(a+b\cos x)-A\sin x(-b\sin x)}{(a+b\cos x)^2}+\frac{B}{a+b\cos x}.
> $$
>
> 右端分子化简（利用 $\cos^2 x+\sin^2 x=1$）并与第二项通分，两边同乘 $(a+b\cos x)^2$：
>
> $$
> \begin{aligned}
> 1&=Aa\cos x+Ab(\cos^2 x+\sin^2 x)+B(a+b\cos x)\\
> &=(Ab+Ba)+(Aa+Bb)\cos x.
> \end{aligned}
> $$
>
> 为使上式对一切 $x$ 恒成立，令常数项与 $\cos x$ 系数分别相等：
>
> $$
> \begin{cases}
> Ab+Ba=1,\\
> Aa+Bb=0.
> \end{cases}
> $$
>
> 第一式乘 $b$ 减第二式乘 $a$，得 $A(b^2-a^2)=b$；因 $|a|\neq|b|$，有 $a^2-b^2\neq 0$，解得
>
> $$
> A=\frac{b}{b^2-a^2},\qquad B=\frac{a}{a^2-b^2}.
> $$
>
> **教材答案**：$A=\dfrac{b}{b^2-a^2},\;B=\dfrac{a}{a^2-b^2}$。

> **易错点**：$A$ 与 $B$ 的分母符号相反（一个为 $b^2-a^2$，一个为 $a^2-b^2$），解方程时注意核对正负号。

**（2）** $\displaystyle\int_{-1}^{1}(x^3-Ax+B)^2\,\mathrm dx$ 取最小值。

> **补充解答**
>
> **思路**：把被积式的平方展开并利用 $[-1,1]$ 的奇偶对称性，奇次幂积分全为零，目标函数自然分裂成关于 $A$ 与关于 $B$ 各自独立的二次多项式，直接配方就能同时找到全局唯一最小值点！
>
> 展开 $(x^3-Ax+B)^2=(x^3-Ax)^2+2B(x^3-Ax)+B^2$。因为 $2B(x^3-Ax)$ 是奇函数，在 $[-1,1]$ 上积分为 $0$，而其余项均为偶函数，故
>
> $$
> \begin{aligned}
> J(A,B)&=\int_{-1}^{1}(x^3-Ax+B)^2\,\mathrm dx\\
> &=2\int_0^1\left(x^6-2Ax^4+A^2x^2+B^2\right)\mathrm dx\\
> &=2\left(\frac{1}{7}-\frac{2}{5}A+\frac{1}{3}A^2+B^2\right)\\
> &=\frac{2}{3}\left(A-\frac{3}{5}\right)^2+2B^2+\frac{8}{175}.
> \end{aligned}
> $$
>
> 当且仅当 $A=\dfrac{3}{5}$ 且 $B=0$ 时，两个平方项同时为零，积分取得最小值 $\dfrac{8}{175}$。
>
> （几何意义：在 $L^2[-1,1]$ 中用一次函数 $Ax-B$ 最佳平方逼近奇函数 $x^3$，常数项 $B$ 必为 $0$，斜率 $A=\dfrac{\int_{-1}^1 x^3\cdot x\,\mathrm dx}{\int_{-1}^1 x^2\,\mathrm dx}=\dfrac{2}{5}\cdot\dfrac{3}{2}=\dfrac{3}{5}$。）
>
> **教材答案**：$A=\dfrac{3}{5},\;B=0$。

## 第 18 题

<!-- homework-topic: 零点定理证明积分平分点的存在性 -->

设 $f(x)\in C[a,b]$，且 $f(x)>0$。求证：$\exists\,\xi\in[a,b]$，使得

$$
\int_a^\xi f(x)\,\mathrm dx=\int_\xi^b f(x)\,\mathrm dx=\frac{1}{2}\int_a^b f(x)\,\mathrm dx.
$$

> **补充解答**
>
> **思路**：只要找到 $\xi\in[a,b]$ 使得左半段积分等于总积分的一半，右半段就自动等于另一半。构造连续的变上限积分差函数 $F(t)=\displaystyle\int_a^t f(x)\,\mathrm dx-\dfrac{1}{2}\int_a^b f(x)\,\mathrm dx$，检查两端点异号后用零点定理即可。
>
> 若 $a=b$，取 $\xi=a$，三者均为 $0$，等式平凡成立。下面设 $a<b$，记 $I=\displaystyle\int_a^b f(x)\,\mathrm dx$。由 $f\in C[a,b]$ 且 $f(x)>0$ 知 $I>0$。
>
> 在 $[a,b]$ 上构造函数
>
> $$
> F(t)=\int_a^t f(x)\,\mathrm dx-\frac{1}{2}I,\qquad t\in[a,b].
> $$
>
> 由变上限积分的连续性知 $F(t)\in C[a,b]$，且端点取值满足
>
> $$
> F(a)=0-\frac{1}{2}I=-\frac{1}{2}I<0,\qquad F(b)=I-\frac{1}{2}I=\frac{1}{2}I>0.
> $$
>
> 由闭区间连续函数的零点定理，存在 $\xi\in(a,b)\subset[a,b]$，使得 $F(\xi)=0$，即
>
> $$
> \int_a^\xi f(x)\,\mathrm dx=\frac{1}{2}\int_a^b f(x)\,\mathrm dx.
> $$
>
> 又由定积分的区间可加性，
>
> $$
> \int_\xi^b f(x)\,\mathrm dx=\int_a^b f(x)\,\mathrm dx-\int_a^\xi f(x)\,\mathrm dx=\frac{1}{2}\int_a^b f(x)\,\mathrm dx.
> $$
>
> 证毕。（进一步，由于 $F'(t)=f(t)>0$，该平分点 $\xi$ 实际上还是唯一的。注：教材「答案与提示」中未列本题答案。）

> **理解关键**　把分点当作变量。左侧积分随分点连续变化，两端的差值异号时才可以应用零点定理。

## 第 19 题

<!-- homework-topic: 黎曼和极限与变限积分极限 -->

求极限：

**（1）** $\displaystyle\lim_{n\to\infty}\dfrac{1^p+2^p+\cdots+n^p}{n^{p+1}}\;(p\ge 1)$；

> **补充解答**
>
> **思路**：从分母 $n^{p+1}$ 拆出一个 $\dfrac{1}{n}$ 当区间步长，把其余 $n^p$ 放进每一项的 $p$ 次幂里，可以看出 $f(x)=x^p$ 在 $[0,1]$ 上的等距黎曼和。
>
> 将通项改写为
>
> $$
> \frac{1^p+2^p+\cdots+n^p}{n^{p+1}}=\frac{1}{n}\sum_{k=1}^{n}\left(\frac{k}{n}\right)^p.
> $$
>
> 因为 $p\ge 1$，函数 $f(x)=x^p$ 在 $[0,1]$ 上连续因而可积，上式恰为 $f(x)=x^p$ 在 $[0,1]$ 上 $n$ 等分、取右端点的黎曼和。故
>
> $$
> \lim_{n\to\infty}\frac{1^p+2^p+\cdots+n^p}{n^{p+1}}
> =\int_0^1 x^p\,\mathrm dx
> =\left[\frac{x^{p+1}}{p+1}\right]_0^1
> =\frac{1}{p+1}.
> $$
>
> **教材答案**：$\dfrac{1}{p+1}$。

**（2）** $\displaystyle\lim_{x\to 0}\dfrac{\int_0^x t f(x^2-t^2)\,\mathrm dt}{x^4}$，其中 $f(x)$ 在 $x=0$ 的某邻域内连续，且 $f(0)=0,\;f'(0)=1$。

> **补充解答**
>
> **思路**：被积函数里含自由变量 $x$（$f(x^2-t^2)$），不能直接对上限求导；看到外面正好乘着 $t\,\mathrm dt$，作代换 $u=x^2-t^2$ 把 $x$ 全部移到积分限上，再用洛必达法则配合 $f'(0)=1$ 即可。
>
> 对分子积分令 $u=x^2-t^2$，则 $\mathrm du=-2t\,\mathrm dt\implies t\,\mathrm dt=-\dfrac{1}{2}\,\mathrm du$；当 $t=0$ 时 $u=x^2$，当 $t=x$ 时 $u=0$。于是
>
> $$
> \int_0^x t f(x^2-t^2)\,\mathrm dt
> =\int_{x^2}^{0}f(u)\left(-\frac{1}{2}\,\mathrm du\right)
> =\frac{1}{2}\int_0^{x^2}f(u)\,\mathrm du.
> $$
>
> 代入原极限，这是 $\dfrac{0}{0}$ 型未定式；因 $f$ 在 $0$ 附近连续，分子可导，应用洛必达法则并结合 $f(0)=0,\;f'(0)=1$：
>
> $$
> \begin{aligned}
> \lim_{x\to 0}\frac{\int_0^x t f(x^2-t^2)\,\mathrm dt}{x^4}
> &=\lim_{x\to 0}\frac{\frac{1}{2}\int_0^{x^2}f(u)\,\mathrm du}{x^4}\\
> &=\lim_{x\to 0}\frac{\frac{1}{2}f(x^2)\cdot 2x}{4x^3}
> =\frac{1}{4}\lim_{x\to 0}\frac{f(x^2)-f(0)}{x^2}
> =\frac{1}{4}f'(0)=\frac{1}{4}.
> \end{aligned}
> $$
>
> **教材答案**：$\dfrac{1}{4}$。

> **易错点**：切忌在未换元前对分子直接套变上限求导；另外最后一步不可再对 $\dfrac{f(x^2)}{x^2}$ 用洛必达，因为题目只给了 $f$ 在 $x=0$ 处可导，并未假设 $f$ 在 $0$ 的去心邻域内可导，必须直接按导数定义 $\displaystyle\lim_{u\to 0}\dfrac{f(u)-f(0)}{u}=f'(0)$ 算出结果。

## 第 20 题

<!-- homework-topic: 含参变限积分求导与导函数在原点的连续性 -->

设 $f(x)$ 连续，$g(x)=\displaystyle\int_0^1 f(xt)\,\mathrm dt$，且 $\displaystyle\lim_{x\to 0}\dfrac{f(x)}{x}=A$（$A$ 为常数）。求 $g'(x)$，并讨论 $g'(x)$ 在 $x=0$ 处的连续性。

> **补充解答**
>
> **思路**：先由极限条件读出隐含信息 $f(0)=0$；求 $g'(x)$ 必须分 $x\neq 0$ 与 $x=0$ 两段处理——$x\neq 0$ 时作代换 $u=xt$ 化为变上限积分用商法则求导，$x=0$ 处则只能回导数定义；最后核对 $\displaystyle\lim_{x\to 0}g'(x)$ 是否等于 $g'(0)$ 时，把 $g'(x)$ 拆成两项极限分别算，避免误对未知可导性的 $f(x)$ 求导！
>
> **第一步：提取 $f(0)$ 与分情况化简 $g(x)$**。
>
> 由 $\displaystyle\lim_{x\to 0}\dfrac{f(x)}{x}=A$ 有限且 $f$ 连续，必有 $f(0)=\displaystyle\lim_{x\to 0}f(x)=0$。
>
> - 当 $x=0$ 时，$g(0)=\displaystyle\int_0^1 f(0)\,\mathrm dt=0$；
> - 当 $x\neq 0$ 时，令 $u=xt$（$\mathrm du=x\,\mathrm dt$；$t=0\implies u=0$，$t=1\implies u=x$），得
>   $$
>   g(x)=\frac{1}{x}\int_0^x f(u)\,\mathrm du.
>   $$
>
> **第二步：求 $g'(x)$**。
>
> - 当 $x\neq 0$ 时，由商的求导法则与变上限求导得
>   $$
>   g'(x)=\frac{x f(x)-\int_0^x f(u)\,\mathrm du}{x^2}=\frac{1}{x^2}\left[x f(x)-\int_0^x f(u)\,\mathrm du\right].
>   $$
> - 当 $x=0$ 时，由导数定义与洛必达法则（$\dfrac{0}{0}$ 型，分子因 $f$ 连续而可导）得
>   $$
>   g'(0)=\lim_{x\to 0}\frac{g(x)-g(0)}{x-0}
>   =\lim_{x\to 0}\frac{\int_0^x f(u)\,\mathrm du}{x^2}
>   =\lim_{x\to 0}\frac{f(x)}{2x}
>   =\frac{A}{2}.
>   $$
>
> 综合得
>
> $$
> g'(x)=
> \begin{cases}
> \frac{1}{x^2}\left[x f(x)-\int_0^x f(u)\,\mathrm du\right], & x\neq 0,\\
> \frac{A}{2}, & x=0.
> \end{cases}
> $$
>
> **第三步：讨论 $g'(x)$ 在 $x=0$ 处的连续性**。
>
> 将 $x\neq 0$ 时的 $g'(x)$ 拆成两项，分别利用已知极限与上一步已算出的极限：
>
> $$
> \lim_{x\to 0}g'(x)
> =\lim_{x\to 0}\left[\frac{f(x)}{x}-\frac{\int_0^x f(u)\,\mathrm du}{x^2}\right]
> =A-\frac{A}{2}=\frac{A}{2}=g'(0).
> $$
>
> 因此 $g'(x)$ 在 $x=0$ 处**连续**。
>
> **教材答案**：$g'(x)=\dfrac{1}{x^2}\left[x f(x)-\displaystyle\int_0^x f(u)\,\mathrm du\right]$（$x\neq 0$），$g'(0)=\dfrac{A}{2}$，$g'(x)$ 在 $x=0$ 处连续。

> **易错点**：计算 $\displaystyle\lim_{x\to 0}\dfrac{x f(x)-\int_0^x f(u)\,\mathrm du}{x^2}$ 时，绝不能把分子整体直接套洛必达法则写成 $f(x)+x f'(x)-f(x)$——题目没有假设 $f$ 在 $0$ 的去心邻域内可导！拆成 $\dfrac{f(x)}{x}-\dfrac{\int_0^x f(u)\,\mathrm du}{x^2}$ 才是严格合法的做法。

> **理解关键**　题设只给出 $f$ 连续，不能在积分号内直接对 $f(xt)$ 求导。先换元消去被积函数中的参数，原点处再用导数定义。

## 第 21 题

<!-- homework-topic: 积分平均值的右极限与单调性 -->

设 $f(x)\in C[a,b]\;(a<b)$，且单调增加，又设 $F(x)=\displaystyle\int_a^x\dfrac{f(t)}{x-a}\,\mathrm dt,\;x\in(a,b]$。

**（1）** 求 $\displaystyle\lim_{x\to a^+}F(x)$；

> **补充解答**
>
> **思路**：分母 $x-a$ 与积分变量 $t$ 无关，可以先提到积分号外面，变成 $[a,x]$ 上的积分平均值，用积分中值定理（或洛必达法则）一步求出右极限。
>
> 将与 $t$ 无关的 $\dfrac{1}{x-a}$ 提至积分号外：
>
> $$
> F(x)=\frac{1}{x-a}\int_a^x f(t)\,\mathrm dt,\qquad x\in(a,b].
> $$
>
> 因 $f\in C[a,b]$，对每个 $x\in(a,b]$ 应用积分中值定理，存在 $\xi_x\in[a,x]$ 使 $F(x)=f(\xi_x)$。当 $x\to a^+$ 时，$\xi_x\to a^+$，由 $f$ 在 $a$ 处右连续得
>
> $$
> \lim_{x\to a^+}F(x)=\lim_{x\to a^+}f(\xi_x)=f(a).
> $$
>
> （亦可直接对 $\dfrac{\int_a^x f(t)\,\mathrm dt}{x-a}$ 用洛必达法则得 $\displaystyle\lim_{x\to a^+}f(x)=f(a)$。）
>
> **教材答案**：$f(a)$。

**（2）** 证明 $F(x)$ 在 $(a,b)$ 内单调增加。

> **补充解答**
>
> **思路**：对 $F(x)=\dfrac{1}{x-a}\displaystyle\int_a^x f(t)\,\mathrm dt$ 求导，再把分子 $(x-a)f(x)-\displaystyle\int_a^x f(t)\,\mathrm dt$ 合并为同一个积分，利用 $f$ 单调增加直接判非负。
>
> 对 $x\in(a,b)$，求导得
>
> $$
> \begin{aligned}
> F'(x)&=\frac{(x-a)f(x)-\int_a^x f(t)\,\mathrm dt}{(x-a)^2}\\
> &=\frac{1}{(x-a)^2}\int_a^x\bigl[f(x)-f(t)\bigr]\,\mathrm dt.
> \end{aligned}
> $$
>
> 因为 $f$ 在 $[a,b]$ 上单调增加，对一切 $t\in[a,x]$ 均有 $f(x)-f(t)\ge 0$，故积分非负，从而 $F'(x)\ge 0$ 在 $(a,b)$ 内恒成立。因此 $F(x)$ 在 $(a,b)$ 内单调增加。证毕。

> **易错点**：不可把 $\dfrac{f(t)}{x-a}$ 原样套变上限求导公式，必须先把含 $x$ 的因子 $\dfrac{1}{x-a}$ 提至积分号外后再用商（或乘积）的求导法则。

## 第 22 题

<!-- homework-topic: 对称区间互补函数积分公式及其应用 -->

设 $f(x),g(x)\in C[-a,a]\;(a>0)$，$g(x)$ 为偶函数，$f(x)$ 满足 $f(x)+f(-x)=A$（$A$ 为常数）。

**（1）** 证明 $\displaystyle\int_{-a}^a f(x)g(x)\,\mathrm dx=A\int_0^a g(x)\,\mathrm dx$；

> **补充解答**
>
> **思路**：把 $[-a,a]$ 拆成 $[-a,0]$ 与 $[0,a]$，对左半段作反号换元 $x=-t$ 翻到 $[0,a]$，利用 $g(-t)=g(t)$ 合并即可出现 $f(t)+f(-t)=A$。
>
> $$
> \int_{-a}^a f(x)g(x)\,\mathrm dx=\int_{-a}^0 f(x)g(x)\,\mathrm dx+\int_0^a f(x)g(x)\,\mathrm dx.
> $$
>
> 对第一段令 $x=-t$（$\mathrm dx=-\mathrm dt$；$x=-a\implies t=a$，$x=0\implies t=0$），由 $g(-t)=g(t)$ 得
>
> $$
> \int_{-a}^0 f(x)g(x)\,\mathrm dx
> =\int_a^0 f(-t)g(-t)\,(-\mathrm dt)
> =\int_0^a f(-t)g(t)\,\mathrm dt.
> $$
>
> 将变量改记为 $x$ 并与第二段合并：
>
> $$
> \int_{-a}^a f(x)g(x)\,\mathrm dx
> =\int_0^a\bigl[f(x)+f(-x)\bigr]g(x)\,\mathrm dx
> =A\int_0^a g(x)\,\mathrm dx.
> $$
>
> 证毕。
>
> **教材提示**：利用换元法。

**（2）** 利用（1）的结论求 $\displaystyle\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\lvert\sin x\rvert\arctan e^x\,\mathrm dx$。

> **补充解答**
>
> **思路**：识别配对结构：$g(x)=\lvert\sin x\rvert$ 是偶函数，而 $f(x)=\arctan e^x$ 满足 $f(x)+f(-x)=\arctan e^x+\arctan e^{-x}=\dfrac{\pi}{2}$！直接套（1）的公式即可。
>
> 取 $a=\dfrac{\pi}{2}$，$g(x)=\lvert\sin x\rvert$（显然为偶函数），$f(x)=\arctan e^x$。
>
> 验证 $f(x)+f(-x)$ 为常数：因为 $e^x>0$，对 $u>0$ 令 $\varphi(u)=\arctan u+\arctan\dfrac{1}{u}$，有
>
> $$
> \varphi'(u)=\frac{1}{1+u^2}+\frac{1}{1+\frac{1}{u^2}}\left(-\frac{1}{u^2}\right)=0,
> $$
>
> 故 $\varphi(u)\equiv\varphi(1)=\dfrac{\pi}{4}+\dfrac{\pi}{4}=\dfrac{\pi}{2}$。从而对一切 $x\in\mathbb R$，
>
> $$
> f(x)+f(-x)=\arctan e^x+\arctan e^{-x}=\frac{\pi}{2}.
> $$
>
> 应用（1）的结论（在 $\left[0,\dfrac{\pi}{2}\right]$ 上 $\lvert\sin x\rvert=\sin x$）：
>
> $$
> \int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\lvert\sin x\rvert\arctan e^x\,\mathrm dx
> =\frac{\pi}{2}\int_0^{\frac{\pi}{2}}\sin x\,\mathrm dx
> =\frac{\pi}{2}\bigl[-\cos x\bigr]_0^{\frac{\pi}{2}}
> =\frac{\pi}{2}.
> $$
>
> **教材答案**：取 $f(x)=\arctan e^x,\;g(x)=\lvert\sin x\rvert,\;a=\dfrac{\pi}{2}$，积分 $=\dfrac{\pi}{2}$。

## 第 23 题

<!-- homework-topic: 含参曲边面积的最小值 -->

问当 $a$ 在 $\left(0,\dfrac{\pi}{2}\right)$ 内取何值时，曲线 $y=\sin(x-a)\;\left(0\le x\le\dfrac{\pi}{2}\right)$ 与 $x$ 轴、$y$ 轴及直线 $x=\dfrac{\pi}{2}$ 所围图形的面积最小，并求此最小面积。

> **补充解答**
>
> **思路**：曲线 $y=\sin(x-a)$ 在 $x=a$ 处穿过 $x$ 轴，把 $\left[0,\dfrac{\pi}{2}\right]$ 分为负瓣 $[0,a]$ 与正瓣 $\left[a,\dfrac{\pi}{2}\right]$。面积必须是绝对值的积分，按 $x=a$ 拆成两段求出 $S(a)$ 后再求导找最小值。
>
> 当 $x\in[0,a]$ 时，$x-a\in[-a,0]\subset\left(-\dfrac{\pi}{2},0\right]$，故 $\sin(x-a)\le 0$；当 $x\in\left[a,\dfrac{\pi}{2}\right]$ 时，$x-a\in\left[0,\dfrac{\pi}{2}-a\right]\subset\left[0,\dfrac{\pi}{2}\right)$，故 $\sin(x-a)\ge 0$。
>
> 因此所围图形的总面积为
>
> $$
> \begin{aligned}
> S(a)&=\int_0^{\frac{\pi}{2}}\lvert\sin(x-a)\rvert\,\mathrm dx
> =-\int_0^a\sin(x-a)\,\mathrm dx+\int_a^{\frac{\pi}{2}}\sin(x-a)\,\mathrm dx\\
> &=\bigl[\cos(x-a)\bigr]_0^a+\bigl[-\cos(x-a)\bigr]_a^{\frac{\pi}{2}}\\
> &=(1-\cos a)+\left(-\cos\left(\frac{\pi}{2}-a\right)+1\right)\\
> &=2-\cos a-\sin a.
> \end{aligned}
> $$
>
> 对 $a\in\left(0,\dfrac{\pi}{2}\right)$ 求导：
>
> $$
> S'(a)=\sin a-\cos a,\qquad S''(a)=\cos a+\sin a>0.
> $$
>
> 令 $S'(a)=0$ 得唯一驻点 $a=\dfrac{\pi}{4}\in\left(0,\dfrac{\pi}{2}\right)$；由 $S''(a)>0$ 知 $a=\dfrac{\pi}{4}$ 为唯一最小值点，最小面积为
>
> $$
> S\left(\frac{\pi}{4}\right)=2-\frac{\sqrt{2}}{2}-\frac{\sqrt{2}}{2}=2-\sqrt{2}.
> $$
>
> **教材答案**：$a=\dfrac{\pi}{4}$，最小面积为 $2-\sqrt{2}$。

![曲线 y = sin(x − a) 在 0 ≤ x ≤ π/2 上以 x = a 为界分为负瓣与正瓣的面积示意图](/images/campus-mathematical-analysis/rev04-q23-sine-shift-area.svg)

*图：面积必须按零点 $x=a$ 分段对负瓣取反；当 $a=\dfrac{\pi}{4}$ 时左右两瓣对称，总面积 $S(a)=2-\sqrt{2}\sin\left(a+\dfrac{\pi}{4}\right)$ 取得最小值 $2-\sqrt{2}$。*

> **易错点**：忘记对 $[0,a]$ 段取负号而直接算 $\displaystyle\int_0^{\frac{\pi}{2}}\sin(x-a)\,\mathrm dx$，得到的是正负抵消后的有向面积 $\cos a-\sin a$，而非几何面积。

## 第 24 题

<!-- homework-topic: 绕动竖轴旋转体体积之和的最小值 -->

设由 $y=\dfrac{1}{x^2},\;y=0,\;x=1,\;x=2$ 所围成的曲边梯形被直线 $x=t\;(1<t<2)$ 分成 $A,B$ 两部分，将 $A,B$ 分别绕直线 $x=t$ 旋转，所得旋转体体积分别为 $V_A$ 和 $V_B$。问 $t$ 为何值时，$V_A+V_B$ 最小？

> **补充解答**
>
> **思路**：绕竖直直线 $x=t$ 旋转，用**柱壳法**最省力，不必分段反解 $x=\dfrac{1}{\sqrt{y}}$。关键是写清柱壳半径：$A$ 区在转轴左侧，点 $x$ 到转轴的距离是 $t-x$；$B$ 区在转轴右侧，距离是 $x-t$。写出 $V(t)=V_A+V_B$ 后直接对 $t$ 求导即可（甚至不必先算出原函数再求导！）。
>
> 由柱壳法，$x\in[1,t]$（$A$ 区）的旋转半径为 $t-x$，$x\in[t,2]$（$B$ 区）的旋转半径为 $x-t$，高度均为 $y=\dfrac{1}{x^2}$，故
>
> $$
> V_A=2\pi\int_1^t (t-x)\frac{1}{x^2}\,\mathrm dx,\qquad
> V_B=2\pi\int_t^2 (x-t)\frac{1}{x^2}\,\mathrm dx.
> $$
>
> 记总体积为 $V(t)=V_A+V_B$，把 $t$ 提到积分号外：
>
> $$
> V(t)=2\pi\left[t\int_1^t\frac{\mathrm dx}{x^2}-\int_1^t\frac{\mathrm dx}{x}+\int_t^2\frac{\mathrm dx}{x}-t\int_t^2\frac{\mathrm dx}{x^2}\right].
> $$
>
> 计算各基本积分（也可直接对变限积分求导）：
>
> $$
> \begin{aligned}
> V(t)&=2\pi\left[t\left(1-\frac{1}{t}\right)-\ln t+(\ln 2-\ln t)-t\left(\frac{1}{t}-\frac{1}{2}\right)\right]\\
> &=2\pi\left(\frac{3}{2}t-2-2\ln t+\ln 2\right).
> \end{aligned}
> $$
>
> 对 $t\in(1,2)$ 求导：
>
> $$
> V'(t)=2\pi\left(\frac{3}{2}-\frac{2}{t}\right)=\pi\frac{3t-4}{t},\qquad
> V''(t)=\frac{4\pi}{t^2}>0.
> $$
>
> 令 $V'(t)=0$，得唯一驻点 $t=\dfrac{4}{3}\in(1,2)$；又 $V''(t)>0$，故当 $t=\dfrac{4}{3}$ 时，$V_A+V_B$ 取得最小值。
>
> **教材答案**：$\dfrac{4}{3}$。

![曲边梯形 y = 1/x² 被直线 x = t 分为 A、B 两区并绕 x = t 旋转的柱壳半径示意图](/images/campus-mathematical-analysis/rev04-q24-split-shells.svg)

*图：无论 $x$ 在转轴左侧（$A$ 区）还是右侧（$B$ 区），柱壳半径都必须取非负距离 $\lvert x-t\rvert$；当 $t=\dfrac{4}{3}$ 时恰使 $A,B$ 两区面积 $\displaystyle\int_1^t\dfrac{\mathrm dx}{x^2}=\dfrac{1}{4}$ 与 $\displaystyle\int_t^2\dfrac{\mathrm dx}{x^2}=\dfrac{1}{4}$ 相等，这正是 $V'(t)=2\pi(S_A-S_B)=0$ 的几何含义！*

> **易错点**：若把 $A$ 区的柱壳半径也误写成 $x-t$，则 $V_A$ 变成负值，算出来的变成 $V_B-V_A$ 而非 $V_A+V_B$。

> **理解关键**　把转轴向右移一小段，左边各柱壳半径增加，右边各柱壳半径减少。两部分面积相等时，两种变化的一阶贡献正好抵消。

## 第 25 题

<!-- homework-topic: 曲线三等分面积的参数求解 -->

若曲线 $y=\cos x\;\left(0\le x\le\dfrac{\pi}{2}\right)$ 与 $x$ 轴、$y$ 轴所围图形面积被曲线 $y=a\sin x,\;y=b\sin x\;(a>b>0)$ 三等分，试确定 $a,b$ 的值。

> **补充解答**
>
> **思路**：先算总面积为 $1$，则三块面积各为 $\dfrac{1}{3}$。不要分别算三块夹心区域的面积，而是统一算出“单个射线曲线 $y=k\sin x$（$k>0$）**下方**的那一块面积 $S(k)$”——令 $S(b)=\dfrac{1}{3}$、$S(a)=\dfrac{2}{3}$，一套公式解出两个参数！
>
> 曲线 $y=\cos x$（$0\le x\le\dfrac{\pi}{2}$）与坐标轴所围区域的总面积为
>
> $$
> S_{\text{总}}=\int_0^{\frac{\pi}{2}}\cos x\,\mathrm dx=\bigl[\sin x\bigr]_0^{\frac{\pi}{2}}=1.
> $$
>
> 任取 $k>0$，求曲线 $y=k\sin x$ 与 $y=\cos x$ 在 $\left(0,\dfrac{\pi}{2}\right)$ 内的交点横坐标 $x_k$：
>
> $$
> k\sin x_k=\cos x_k\quad\Longrightarrow\quad\tan x_k=\frac{1}{k},
> $$
>
> 从而（$x_k\in\left(0,\dfrac{\pi}{2}\right)$）
>
> $$
> \sin x_k=\frac{1}{\sqrt{1+k^2}},\qquad \cos x_k=\frac{k}{\sqrt{1+k^2}}.
> $$
>
> 记原区域中位于 $y=k\sin x$ 下方的面积为 $S(k)$。在 $[0,x_k]$ 上上边界是 $y=k\sin x$，在 $\left[x_k,\dfrac{\pi}{2}\right]$ 上上边界是 $y=\cos x$，故
>
> $$
> \begin{aligned}
> S(k)&=\int_0^{x_k}k\sin x\,\mathrm dx+\int_{x_k}^{\frac{\pi}{2}}\cos x\,\mathrm dx\\
> &=k\bigl[-\cos x\bigr]_0^{x_k}+\bigl[\sin x\bigr]_{x_k}^{\frac{\pi}{2}}\\
> &=k(1-\cos x_k)+(1-\sin x_k)\\
> &=k+1-\frac{k^2+1}{\sqrt{1+k^2}}=k+1-\sqrt{1+k^2}.
> \end{aligned}
> $$
>
> 因为 $a>b>0$，在第一象限内 $y=a\sin x$ 在 $y=b\sin x$ 上方，所以两曲线将总面积 $1$ 三等分等价于
>
> $$
> S(b)=\frac{1}{3},\qquad S(a)=\frac{2}{3}.
> $$
>
> 解方程 $k+1-\sqrt{1+k^2}=c$（其中 $c\in(0,1)$）：移项得 $\sqrt{1+k^2}=k+1-c$，两边平方（因 $k+1-c>0$）：
>
> $$
> 1+k^2=k^2+2(1-c)k+(1-c)^2
> \quad\Longrightarrow\quad
> 2(1-c)k=1-(1-c)^2=c(2-c)
> \quad\Longrightarrow\quad
> k=\frac{c(2-c)}{2(1-c)}.
> $$
>
> 分别代入 $c=\dfrac{1}{3}$ 与 $c=\dfrac{2}{3}$：
>
> $$
> b=\frac{\frac{1}{3}\cdot\frac{5}{3}}{2\cdot\frac{2}{3}}=\frac{5}{12},\qquad
> a=\frac{\frac{2}{3}\cdot\frac{4}{3}}{2\cdot\frac{1}{3}}=\frac{4}{3}.
> $$
>
> **教材答案**：$a=\dfrac{4}{3},\;b=\dfrac{5}{12}$。

![两条正弦曲线 y = (4/3)sin x 与 y = (5/12)sin x 将 y = cos x 下方区域三等分的示意图](/images/campus-mathematical-analysis/rev04-q25-three-equal-areas.svg)

*图：在交点 $x_k$ 左侧由 $y=k\sin x$ 封顶、右侧由 $y=\cos x$ 封顶，因此下方区域面积必须拆成 $[0,x_k]$ 与 $\left[x_k,\dfrac{\pi}{2}\right]$ 两段之和，化简得简洁公式 $S(k)=k+1-\sqrt{1+k^2}$。*

> **易错点**：一是把 $a$ 和 $b$ 对应的面积份额写反（$a>b$ 意味着 $y=a\sin x$ 更陡、下方包住 $\dfrac{2}{3}$ 的面积，$y=b\sin x$ 较缓、下方包住 $\dfrac{1}{3}$ 的面积）；二是忘了在交点 $x_k$ 处分段而只积了 $[0,x_k]$ 一段。

## 第 26 题

<!-- homework-topic: 抛物线与 y 轴所围面积最小化 -->

一抛物线的轴平行于 $x$ 轴，开口向左，且通过原点及点 $(2,1)$。求当它与 $y$ 轴之间的面积为最小时的抛物线方程。

> **补充解答**
>
> **思路**：轴平行于 $x$ 轴说明方程写成 $x$ 关于 $y$ 的二次函数 $x=ay^2+by+c$；“开口向左”锁定 $a<0$，“过原点和 $(2,1)$”把三个待定系数消成只剩一个参数，再用 $y$ 作积分变量算出面积并求极小值。
>
> 设抛物线方程为 $x=ay^2+by+c$，由开口向左知 $a<0$。
>
> - 过原点 $(0,0)\implies c=0$；
> - 过点 $(2,1)\implies a+b=2\implies b=2-a$。
>
> 为便于书写符号，令 $p=-a>0$，则 $a=-p$，$b=p+2$，抛物线方程化为
>
> $$
> x=-py^2+(p+2)y=y\bigl(p+2-py\bigr).
> $$
>
> 令 $x=0$，得抛物线与 $y$ 轴的两个交点纵坐标为 $y_1=0$ 与 $y_2=\dfrac{p+2}{p}>0$；在 $y\in\left[0,\dfrac{p+2}{p}\right]$ 上 $x\ge 0$。故它与 $y$ 轴所围面积为
>
> $$
> \begin{aligned}
> S(p)&=\int_0^{\frac{p+2}{p}}\bigl[-py^2+(p+2)y\bigr]\,\mathrm dy\\
> &=\left[-\frac{p}{3}y^3+\frac{p+2}{2}y^2\right]_0^{\frac{p+2}{p}}\\
> &=\left(-\frac{1}{3}+\frac{1}{2}\right)\frac{(p+2)^3}{p^2}
> =\frac{(p+2)^3}{6p^2}\qquad(p>0).
> \end{aligned}
> $$
>
> 对 $p>0$ 求导：
>
> $$
> S'(p)=\frac{3(p+2)^2\cdot p^2-(p+2)^3\cdot 2p}{6p^4}
> =\frac{(p+2)^2(p-4)}{6p^3}.
> $$
>
> 当 $0<p<4$ 时 $S'(p)<0$，当 $p>4$ 时 $S'(p)>0$，故 $p=4$ 是唯一最小值点。此时 $a=-4$，$b=p+2=6$，所求抛物线方程为
>
> $$
> x=6y-4y^2.
> $$
>
> **教材答案**：$x=6y-4y^2$（设方程为 $x=ay^2+by+c$）。

> **易错点**：开口向左对应 $a<0$，所以 $y_2=-\dfrac{b}{a}=\dfrac{2-a}{-a}>0$，积分上下限为 $0$ 到 $y_2$（不是 $y_2$ 到 $0$）；用正参数 $p=-a>0$ 可以从根本上避免负号混淆。

## 第 27 题

<!-- homework-topic: 圆柱形蓄水桶抽水做功（元素法） -->

设有一圆柱形蓄水桶，它的底半径为 $R\;(\mathrm m)$，高为 $H\;(\mathrm m)$，其中蓄满了水。

**（1）** 求将水从桶口抽出一半所作的功；

> **补充解答**
>
> **思路**：各层水被提升到桶口的距离不同，因此以**距桶口的深度 $x$** 为积分变量建轴（桶口 $x=0$，桶底 $x=H$）。深度 $x$ 处厚 $\mathrm dx$ 的薄水层体积为 $\pi R^2\,\mathrm dx$，重力为 $\rho g\pi R^2\,\mathrm dx$，提升高度为 $x$，由此写出功微元 $\mathrm dW=\rho g\pi R^2 x\,\mathrm dx$。
>
> 取垂直向下坐标轴 $x$，原点在桶口，桶底在 $x=H$。记水的密度为 $\rho$（国际单位制下 $\rho=1000\;\mathrm{kg/m^3}$），重力加速度为 $g$。在深度 $[x,x+\mathrm dx]$ 内薄水层被提到桶口所作的功微元为
>
> $$
> \mathrm dW=\rho g\pi R^2 x\,\mathrm dx.
> $$
>
> 抽出一半水即抽出上半桶 $x\in\left[0,\dfrac{H}{2}\right]$ 的水：
>
> $$
> W_1=\int_0^{\frac{H}{2}}\rho g\pi R^2 x\,\mathrm dx
> =\rho g\pi R^2\left[\frac{x^2}{2}\right]_0^{\frac{H}{2}}
> =\frac{1}{8}\rho g\pi R^2 H^2.
> $$
>
> 代入水的密度 $\rho=1000\;\mathrm{kg/m^3}$，得 $W_1=125g\pi R^2 H^2\;\mathrm J$（即 $\dfrac{1}{8}g\pi R^2 H^2\;\mathrm{kJ}$）。
>
> **教材答案**：$\dfrac{1}{8}g\pi R^2 H^2\;(\mathrm J)$（漏乘 $\rho=1000\;\mathrm{kg/m^3}$，单位与 $\mathrm{kJ}$ 差 $10^3$ 倍）。

> **补充说明（与教材答案的单位核对）**：教材第 250 页答案写作 $\dfrac{1}{8}g\pi R^2 H^2\;(\mathrm J)$，实际上遗漏了水的密度因子 $\rho=10^3\;\mathrm{kg/m^3}$（若取水的密度为 $1\;\mathrm{t/m^3}$，单位应为 $\mathrm{kJ}$ 而非 $\mathrm J$）。下同。

**（2）** 求将水从桶口全部抽出所作的功；

> **补充解答**
>
> **思路**：沿用（1）的坐标与功微元，将积分区间取为整桶深度 $[0,H]$。
>
> $$
> W_2=\int_0^H\rho g\pi R^2 x\,\mathrm dx
> =\rho g\pi R^2\left[\frac{x^2}{2}\right]_0^H
> =\frac{1}{2}\rho g\pi R^2 H^2.
> $$
>
> 代入 $\rho=1000\;\mathrm{kg/m^3}$，得 $W_2=500g\pi R^2 H^2\;\mathrm J$（即 $\dfrac{1}{2}g\pi R^2 H^2\;\mathrm{kJ}$）。
>
> **教材答案**：$\dfrac{1}{2}g\pi R^2 H^2\;(\mathrm J)$（同（1），漏乘 $\rho=1000\;\mathrm{kg/m^3}$）。

**（3）** 如果原来桶中只蓄有半桶水，那么将水全部抽出所作的功是多少？

> **补充解答**
>
> **思路**：半桶水位于桶的**下半部分**，即深度区间 $\left[\dfrac{H}{2},H\right]$，因此积分限为 $\dfrac{H}{2}$ 到 $H$（也可以直接用总功减去上半桶功 $W_2-W_1$）。
>
> $$
> W_3=\int_{\frac{H}{2}}^H\rho g\pi R^2 x\,\mathrm dx
> =\rho g\pi R^2\left[\frac{x^2}{2}\right]_{\frac{H}{2}}^H
> =\rho g\pi R^2\left(\frac{H^2}{2}-\frac{H^2}{8}\right)
> =\frac{3}{8}\rho g\pi R^2 H^2.
> $$
>
> 代入 $\rho=1000\;\mathrm{kg/m^3}$，得 $W_3=375g\pi R^2 H^2\;\mathrm J$（即 $\dfrac{3}{8}g\pi R^2 H^2\;\mathrm{kJ}$）。
>
> **教材答案**：$\dfrac{3}{8}g\pi R^2 H^2\;(\mathrm J)$（同（1），漏乘 $\rho=1000\;\mathrm{kg/m^3}$）。

> **易错点**：抽下半桶水所作的功（$\dfrac{3}{8}$ 份）是抽上半桶水（$\dfrac{1}{8}$ 份）的 **3 倍**，因为下半桶水的平均提升高度 $\dfrac{3}{4}H$ 是上半桶平均提升高度 $\dfrac{1}{4}H$ 的 3 倍；不要误以为“都是半桶水，做功相等”。

> **理解关键**　每一薄层的重量等于密度、重力加速度和体积的乘积。提升距离随深度改变，所以要对各层做的功积分。

## 第 28 题

<!-- homework-topic: 梯形水闸静压力计算（元素法） -->

某水库的水闸是下底为 $2\;\mathrm m$，上底为 $6\;\mathrm m$，高为 $10\;\mathrm m$ 的梯形，则当水灌满时水闸所受的静压力为多少？

> **补充解答**
>
> **思路**：水深越深压强 $p=\rho g x$ 越大，因此只能按**水平薄条**切分。从水面（上底）向下建深度轴 $x\in[0,10]$，用线性插值写出深度 $x$ 处的水平宽度 $w(x)$，即可列静压力微元 $\mathrm dF=\rho g x\cdot w(x)\,\mathrm dx$。
>
> 以水面（梯形上底所在直线）为原点 $x=0$，垂直向下建深度轴，闸底对应 $x=10\;\mathrm m$。深度 $x$ 处水闸的水平宽度 $w(x)$ 随深度线性递减，满足 $w(0)=6$、$w(10)=2$，故
>
> $$
> w(x)=6-\frac{6-2}{10}x=6-0.4x\qquad(0\le x\le 10).
> $$
>
> 在深度 $[x,x+\mathrm dx]$ 内水平窄条的面积微元为 $\mathrm dA=w(x)\,\mathrm dx=(6-0.4x)\,\mathrm dx$，该处静水压强为 $p(x)=\rho g x$，故静压力微元为
>
> $$
> \mathrm dF=\rho g x(6-0.4x)\,\mathrm dx.
> $$
>
> 在 $[0,10]$ 上积分得水闸所受总静压力：
>
> $$
> \begin{aligned}
> F&=\int_0^{10}\rho g x(6-0.4x)\,\mathrm dx
> =\rho g\left[3x^2-\frac{2}{15}x^3\right]_0^{10}\\
> &=\rho g\left(300-\frac{2000}{15}\right)
> =\rho g\left(300-\frac{400}{3}\right)
> =\frac{500}{3}\rho g.
> \end{aligned}
> $$
>
> 代入水的密度 $\rho=1000\;\mathrm{kg/m^3}$、重力加速度 $g\approx 9.8\;\mathrm{m/s^2}$，得
>
> $$
> F=\frac{5\times 10^5}{3}g\approx\frac{4.9\times 10^6}{3}\approx 1.633\times 10^6\;\mathrm N.
> $$
>
> **教材答案**：$\dfrac{500}{3}\;\mathrm N$（漏乘 $\rho g$，实际应为 $\dfrac{500}{3}\rho g\approx 1.633\times 10^6\;\mathrm N$）。

![梯形水闸上底 6 m、下底 2 m、高 10 m 在深度 x 处的水平微元条与静压力示意图](/images/campus-mathematical-analysis/rev04-q28-trapezoid-dam.svg)

*图：向下建立深度轴 $x\in[0,10]$，宽度从上底 $6\;\mathrm m$ 线性缩至下底 $2\;\mathrm m$，得 $w(x)=6-0.4x$，微压力 $\mathrm dF=\rho g x\cdot w(x)\,\mathrm dx$。*

> **补充说明（与教材答案的印刷核对）**：教材第 250 页答案印作 $\dfrac{500}{3}\;\mathrm N$，系**遗漏了水的重度因子 $\rho g$**（仅算出了面积对水面的静矩 $\displaystyle\int_0^{10}x\,w(x)\,\mathrm dx=\dfrac{500}{3}\;\mathrm m^3$ 就直接附上了单位 $\mathrm N$，与实际静压力 $\dfrac{500}{3}\rho g\approx 1.633\times 10^6\;\mathrm N$ 相差近一万倍）。

> **理解关键**　同一水平薄条上压强相同，深度决定压强，宽度决定受压面积。取竖条时压强沿条变化，不能直接拿一个端点的压强乘面积。

## 第 29 题

<!-- homework-topic: 柱壳法体积函数的二阶导数 -->

设非负函数 $y=f(x)\in C[0,+\infty)$，且 $f(0)=0$。$V(t)$ 表示由曲线 $y=f(x)$，直线 $x=t\;(t>0)$，$y=0$ 所围图形绕直线 $x=t$ 旋转而成的几何体的体积。试证明 $\dfrac{\mathrm d^2 V}{\mathrm dt^2}=2\pi f(t)$。

> **补充解答**
>
> **思路**：区域在 $[0,t]$ 上（$f(0)=0$ 保证曲线从原点出发，与 $x=t$、$y=0$ 自然围成封闭曲边三角形），绕竖轴 $x=t$ 旋转时直接用柱壳法写出 $V(t)$；因为被积式 $(t-x)f(x)$ 含自由变量 $t$，求导前先把 $t$ 提到积分号外拆成两个标准变上限积分，求两次导即得。
>
> 在区间 $[0,t]$ 内，横坐标 $x$ 处厚 $\mathrm dx$、高 $f(x)$ 的竖直微条距转轴 $x=t$ 的距离为 $t-x$，绕 $x=t$ 旋转生成的薄柱壳体积微元为 $\mathrm dV=2\pi(t-x)f(x)\,\mathrm dx$。因此
>
> $$
> V(t)=\int_0^t 2\pi(t-x)f(x)\,\mathrm dx
> =2\pi t\int_0^t f(x)\,\mathrm dx-2\pi\int_0^t x f(x)\,\mathrm dx.
> $$
>
> 因为 $f\in C[0,+\infty)$，右端两项对 $t>0$ 均可导。求一阶导数（前项用乘积求导法则，两项中的 $2\pi t f(t)$ 精确抵消）：
>
> $$
> \frac{\mathrm dV}{\mathrm dt}
> =2\pi\int_0^t f(x)\,\mathrm dx+2\pi t f(t)-2\pi t f(t)
> =2\pi\int_0^t f(x)\,\mathrm dx.
> $$
>
> 再对 $t$ 求导一次，得
>
> $$
> \frac{\mathrm d^2 V}{\mathrm dt^2}=2\pi f(t).
> $$
>
> 证毕。
>
> **教材提示**：$V(t)=\displaystyle\int_0^t 2\pi(t-x)f(x)\,\mathrm dx$。

> **易错点**：不可直接把 $V(t)=\displaystyle\int_0^t 2\pi(t-x)f(x)\,\mathrm dx$ 的被积式代入上限 $x=t$ 而错得 $V'(t)=0$——被积式里含有求导变量 $t$，必须先展开把 $t$ 提至积分号外后再求导。

## 第 30 题

<!-- homework-topic: 正切曲线绕 x 轴旋转曲面面积 -->

求由正切曲线 $y=\tan x$ 从 $x=0$ 到 $x=\dfrac{\pi}{4}$ 的部分绕 $x$ 轴旋转而成的曲面的面积。

> **补充解答**
>
> **思路**：先列绕 $x$ 轴旋转的侧面积公式 $S=2\pi\displaystyle\int_0^{\frac{\pi}{4}}\tan x\sqrt{1+\sec^4 x}\,\mathrm dx$。盯住 $\tan x\,\mathrm dx$ 与根号内的 $\sec^4 x=(\sec^2 x)^2$：因为 $\mathrm d(\sec^2 x)=2\sec^2 x\tan x\,\mathrm dx$，令 $u=\sec^2 x$ 立刻把三角函数消光变成 $\pi\displaystyle\int_1^2\dfrac{\sqrt{1+u^2}}{u}\,\mathrm du$，再令 $t=\sqrt{1+u^2}$ 有理化即可收官！
>
> 在 $\left[0,\dfrac{\pi}{4}\right]$ 上，$y=\tan x\ge 0$，$y'=\sec^2 x$。由绕 $x$ 轴旋转曲面面积公式：
>
> $$
> S=2\pi\int_0^{\frac{\pi}{4}}y\sqrt{1+(y')^2}\,\mathrm dx
> =2\pi\int_0^{\frac{\pi}{4}}\tan x\sqrt{1+\sec^4 x}\,\mathrm dx.
> $$
>
> 第一步换元：令 $u=\sec^2 x$，则 $\mathrm du=2\sec^2 x\tan x\,\mathrm dx=2u\tan x\,\mathrm dx$，即 $\tan x\,\mathrm dx=\dfrac{\mathrm du}{2u}$。当 $x=0$ 时 $u=\sec^2 0=1$；当 $x=\dfrac{\pi}{4}$ 时 $u=\sec^2\dfrac{\pi}{4}=2$。代入得
>
> $$
> S=2\pi\int_1^2\sqrt{1+u^2}\cdot\frac{\mathrm du}{2u}
> =\pi\int_1^2\frac{\sqrt{1+u^2}}{u}\,\mathrm du.
> $$
>
> 第二步换元：令 $t=\sqrt{1+u^2}$，则 $u^2=t^2-1$，$u\,\mathrm du=t\,\mathrm dt\implies\dfrac{\mathrm du}{u}=\dfrac{t\,\mathrm dt}{t^2-1}$。当 $u=1$ 时 $t=\sqrt{2}$；当 $u=2$ 时 $t=\sqrt{5}$。于是
>
> $$
> \begin{aligned}
> S&=\pi\int_{\sqrt{2}}^{\sqrt{5}}\frac{t^2}{t^2-1}\,\mathrm dt
> =\pi\int_{\sqrt{2}}^{\sqrt{5}}\left(1+\frac{1}{t^2-1}\right)\mathrm dt\\
> &=\pi\left[t+\frac{1}{2}\ln\frac{t-1}{t+1}\right]_{\sqrt{2}}^{\sqrt{5}}\\
> &=\pi(\sqrt{5}-\sqrt{2})+\frac{\pi}{2}\ln\frac{(\sqrt{5}-1)(\sqrt{2}+1)}{(\sqrt{5}+1)(\sqrt{2}-1)}.
> \end{aligned}
> $$
>
> 化简对数内的分式（利用 $\sqrt{5}-1=\dfrac{4}{\sqrt{5}+1}$ 及 $\dfrac{1}{\sqrt{2}-1}=\sqrt{2}+1$）：
>
> $$
> \frac{(\sqrt{5}-1)(\sqrt{2}+1)}{(\sqrt{5}+1)(\sqrt{2}-1)}
> =\frac{4(\sqrt{2}+1)^2}{(\sqrt{5}+1)^2}
> =\left[\frac{2(\sqrt{2}+1)}{\sqrt{5}+1}\right]^2.
> $$
>
> 代回并消去 $\dfrac{1}{2}$ 与平方，得
>
> $$
> S=\pi(\sqrt{5}-\sqrt{2})+\pi\ln\frac{2(\sqrt{2}+1)}{\sqrt{5}+1}.
> $$
>
> **教材答案**：$\pi(\sqrt{5}-\sqrt{2})+\pi\ln\dfrac{2(\sqrt{2}+1)}{\sqrt{5}+1}$。

> **易错点**：旋转曲面面积公式是 $2\pi\displaystyle\int y\sqrt{1+(y')^2}\,\mathrm dx$，不要遗漏弧长微元里的 $\sqrt{1+(y')^2}$ 而误写成 $2\pi\displaystyle\int y\,\mathrm dx$；第二步换元 $t=\sqrt{1+u^2}$ 时，分子 $\sqrt{1+u^2}\cdot t=t^2$，拆成 $1+\dfrac{1}{t^2-1}$ 后再按部分分式积分最不易出错。

## 总结

1. **区分两类存在性。** 连续性既能保证存在原函数，也能保证闭区间上的可积性。遇到间断点时，两件事要分别判断。
2. **求导前先辨认变量。** 变上、下限各贡献一项，下限项带负号。如果参数还在被积函数中，先检查能否换元。
3. **从局部量建立积分。** 旋转体先量到转轴的距离，抽水先量提升高度，静压力先量到液面的深度。画出薄层，再核对微元的单位。
