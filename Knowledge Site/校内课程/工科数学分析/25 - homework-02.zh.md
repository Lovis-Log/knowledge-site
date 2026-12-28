---
slug: "25-homework-02"
title: "第 2 次作业（极限定义、夹逼与 e）"
summary: "第 2 次作业的原题与解析。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "02"
tags:
  - "数学分析"
sources:
  - kind: article
    title: "第二次.png"
    url: "https://drive.google.com/file/d/14wzyBN9PoJj37a-ULmQGu2r2x0OBZODP/view?usp=drivesdk"
  - kind: article
    title: "第二次（改前）.png"
    url: "https://drive.google.com/file/d/1bBzC38lrJIKXH2fJXyIBPEB8KfxzpUt4/view?usp=drivesdk"
---

本份作业没有配套的参考答案，以下每题都是补充解答，思路按"为什么这样做"给出，计算过程不省略关键步骤。

题目覆盖三件事：用 $\varepsilon$-$N$ 语言证明收敛、用两边夹定理估计数列、以及围绕 $e$ 的单调性论证。第四、五题把单调有界与 Stolz 定理各用了一次。

---

## 第 1 题

<!-- homework-topic: 用 $\varepsilon$-$N$ 语言证明三个数列极限 -->

用极限定义，即 $\varepsilon$-$N$ 语言证明：

(1) $\lim\limits_{n\to\infty}\dfrac{2n^2+6n+1}{n^2+2n+4}=2$；

(2) 已知 $\lim\limits_{n\to\infty}x_n=a$，证明 $\lim\limits_{n\to\infty}|x_n|=|a|$；

(3) 已知非负数列 $\{x_n\}$ 收敛于实数 $a$，证明 $\lim\limits_{n\to\infty}\sqrt{x_n}=\sqrt a$。

### (1)

> **补充解答**
>
> **思路**：按 $\varepsilon$-$N$ 定义，先算出通项与极限 $2$ 的差，再把它放大成一个形如 $\dfrac{C}{n}$ 的简单上界，这样反解 $N$ 就不必解二次不等式。
>
> 先通分求差：
>
> $$
> \left|\frac{2n^2+6n+1}{n^2+2n+4}-2\right|
> =\frac{|(2n^2+6n+1)-2(n^2+2n+4)|}{n^2+2n+4}
> =\frac{|2n-7|}{n^2+2n+4}.
> $$
>
> 为了避免分类讨论 $2n-7$ 的正负，分子用三角不等式放大：当 $n\ge1$ 时 $|2n-7|\le 2n+7\le 2n+7n=9n$；分母去掉正项 $2n+4$ 变小，使分式进一步变大：$n^2+2n+4>n^2$。于是
>
> $$
> \left|\frac{2n^2+6n+1}{n^2+2n+4}-2\right|<\frac{9n}{n^2}=\frac{9}{n}.
> $$
>
> 对任意 $\varepsilon>0$，取 $N=\left[\dfrac{9}{\varepsilon}\right]+1$。当 $n>N$ 时，$n>\dfrac{9}{\varepsilon}$，即 $\dfrac{9}{n}<\varepsilon$，从而
>
> $$
> \left|\frac{2n^2+6n+1}{n^2+2n+4}-2\right|<\frac{9}{n}<\varepsilon.
> $$
>
> 故 $\lim\limits_{n\to\infty}\dfrac{2n^2+6n+1}{n^2+2n+4}=2$。
>
### (2)

> **补充解答**
>
> **思路**：要估计 $\big||x_n|-|a|\big|$，希望用已知的 $|x_n-a|$ 把它压住，正好对应反向三角不等式（几何上“两点到原点距离之差不超过两点间距离”）。
>
> 由反向三角不等式，对一切 $n$ 有
>
> $$
> \big||x_n|-|a|\big|\le|x_n-a|.
> $$
>
> 任给 $\varepsilon>0$，由 $\lim\limits_{n\to\infty}x_n=a$，存在正整数 $N$，当 $n>N$ 时 $|x_n-a|<\varepsilon$。于是当 $n>N$ 时也有
>
> $$
> \big||x_n|-|a|\big|\le|x_n-a|<\varepsilon,
> $$
>
> 即 $\lim\limits_{n\to\infty}|x_n|=|a|$。
>
### (3)

> **补充解答**
>
> **思路**：先确认 $\sqrt a$ 有意义——由非负性 $x_n\ge0$ 和极限保序性得 $a\ge0$。接下来想把 $|\sqrt{x_n}-\sqrt a|$ 变成含 $|x_n-a|$ 的式子，最自然的是分子有理化 $\dfrac{|x_n-a|}{\sqrt{x_n}+\sqrt a}$；但分母在 $a=0$ 时没有正下界，所以必须把 $a=0$ 与 $a>0$ 分开处理。
>
> 由 $x_n\ge0$ 及极限保序性，先得 $a\ge0$。
>
> **情形一：$a=0$。** 任给 $\varepsilon>0$，要使 $\sqrt{x_n}<\varepsilon$，只需 $x_n<\varepsilon^2$。由 $x_n\to0$，对正数 $\varepsilon^2$ 存在 $N$，当 $n>N$ 时 $0\le x_n<\varepsilon^2$，两边开方得
>
> $$
> 0\le\sqrt{x_n}<\varepsilon,
> $$
>
> 即 $\lim\limits_{n\to\infty}\sqrt{x_n}=0=\sqrt a$。
>
> **情形二：$a>0$。** 因为 $x_n\ge0$，有 $\sqrt{x_n}\ge0$，从而分母满足 $\sqrt{x_n}+\sqrt a\ge\sqrt a>0$。直接分子有理化：
>
> $$
> \left|\sqrt{x_n}-\sqrt a\right|
> =\frac{|x_n-a|}{\sqrt{x_n}+\sqrt a}
> \le\frac{|x_n-a|}{\sqrt a}.
> $$
>
> 任给 $\varepsilon>0$，由 $x_n\to a$，对正数 $\varepsilon\sqrt a$ 存在 $N$，当 $n>N$ 时 $|x_n-a|<\varepsilon\sqrt a$，于是
>
> $$
> \left|\sqrt{x_n}-\sqrt a\right|\le\frac{|x_n-a|}{\sqrt a}<\varepsilon.
> $$
>
> 综上，$\lim\limits_{n\to\infty}\sqrt{x_n}=\sqrt a$。
>
---

## 第 2 题

<!-- homework-topic: 用两边夹方法证明三个数列极限 -->

用两边夹方法证明：

(1) $\lim\limits_{n\to\infty}\sqrt[n]{n}=1$；

(2) $\lim\limits_{n\to\infty}\dfrac{3^n}{n!}=0$；

(3) $\lim\limits_{n\to\infty}\dfrac12\cdot\dfrac34\cdot\dfrac56\cdots\dfrac{2n-1}{2n}=0$。

### (1)

> **补充解答**
>
> **思路**：要证 $\sqrt[n]{n}\to1$，自然设差值 $h_n=\sqrt[n]{n}-1\ge0$，再两边 $n$ 次方消掉根号：$n=(1+h_n)^n$。二项式展开时，若只留一阶项 $n\ge1+nh_n$，只能得出 $h_n\le\dfrac{n-1}{n}<1$，压不到 $0$；必须多留一项到二阶 $\dfrac{n(n-1)}{2}h_n^2$，消去一个 $n$ 后分母还剩 $n-1\to\infty$，才能把 $h_n$ 夹到 $0$。
>
> 令 $\sqrt[n]{n}=1+h_n$，则当 $n\ge1$ 时 $h_n\ge0$。对 $n\ge2$ 用二项式展开，舍去其余非负项、只保留 $h_n^2$ 项：
>
> $$
> n=(1+h_n)^n=1+nh_n+\frac{n(n-1)}{2}h_n^2+\cdots\ge\frac{n(n-1)}{2}h_n^2.
> $$
>
> 两边同除以正数 $\dfrac{n(n-1)}{2}$ 并开方，得
>
> $$
> 0\le h_n\le\sqrt{\frac{2}{n-1}},
> $$
>
> 即
>
> $$
> 1\le\sqrt[n]{n}\le1+\sqrt{\frac{2}{n-1}}.
> $$
>
> 当 $n\to\infty$ 时右端趋于 $1$，由两边夹定理得 $\lim\limits_{n\to\infty}\sqrt[n]{n}=1$。
>
### (2)

> **补充解答**
>
> **思路**：把 $\dfrac{3^n}{n!}$ 写成 $\dfrac{3}{1}\cdot\dfrac{3}{2}\cdot\dfrac{3}{3}\cdot\dfrac{3}{4}\cdots\dfrac{3}{n}$。前 $3$ 项都不小于 $1$，从第 $4$ 项起每个因子都满足 $\dfrac{3}{k}\le\dfrac{3}{4}<1$。于是把前 $3$ 项打包成固定常数，后面 $n-3$ 个因子统一放大成 $\dfrac{3}{4}$，就能用收敛的等比数列压住它。
>
> 当 $n\ge4$ 时，按 $k\le3$ 与 $k\ge4$ 拆开：
>
> $$
> \frac{3^n}{n!}=\frac{3^3}{3!}\cdot\frac{3}{4}\cdot\frac{3}{5}\cdots\frac{3}{n}.
> $$
>
> 因为 $k\ge4$ 时有 $\dfrac{3}{k}\le\dfrac{3}{4}$，所以
>
> $$
> 0<\frac{3^n}{n!}\le\frac{9}{2}\left(\frac{3}{4}\right)^{n-3}.
> $$
>
> 由于 $0<\dfrac{3}{4}<1$，右端当 $n\to\infty$ 时趋于 $0$。由两边夹定理得 $\lim\limits_{n\to\infty}\dfrac{3^n}{n!}=0$。
>
### (3)

> **补充解答**
>
> **思路**：记 $p_n=\prod\limits_{k=1}^{n}\dfrac{2k-1}{2k}$。每个因子都略小于 $1$，直接放缩很难压到 $0$。观察分子是奇数、分母是偶数，若补上一个“偶数除以更大奇数”的配对乘积 $q_n=\prod\limits_{k=1}^{n}\dfrac{2k}{2k+1}$，两式相乘就会首尾相消，只剩 $\dfrac{1}{2n+1}$；再比较每对因子的大小，就能把 $p_n^2$ 夹住。
>
> 记 $p_n=\prod\limits_{k=1}^{n}\dfrac{2k-1}{2k}$，构造配对数列
>
> $$
> q_n=\prod_{k=1}^{n}\frac{2k}{2k+1}.
> $$
>
> 对每个 $k\ge1$，由 $(2k-1)(2k+1)=4k^2-1<4k^2$，两边同除以 $2k(2k+1)>0$ 得 $\dfrac{2k-1}{2k}<\dfrac{2k}{2k+1}$。逐项相乘，有 $0<p_n<q_n$，于是
>
> $$
> 0<p_n^2<p_nq_n=\prod_{k=1}^{n}\left(\frac{2k-1}{2k}\cdot\frac{2k}{2k+1}\right)=\frac{1}{3}\cdot\frac{3}{5}\cdot\frac{5}{7}\cdots\frac{2n-1}{2n+1}=\frac{1}{2n+1}.
> $$
>
> 开方得
>
> $$
> 0<p_n<\frac{1}{\sqrt{2n+1}}.
> $$
>
> 当 $n\to\infty$ 时右端趋于 $0$，由两边夹定理得 $\lim\limits_{n\to\infty}p_n=0$。
>
---

## 第 3 题

<!-- homework-topic: 证明 $(1+1/n)^n$、$(1+1/n)^{n+1}$ 的单调性与 $e$，对数不等式及 $x_n=\sum 1/k-\ln n$ 收敛 -->

证明：

(1) 数列 $a_n=\left(1+\dfrac1n\right)^n$ 严格单调增加收敛到 $e$；

(2) 数列 $b_n=\left(1+\dfrac1n\right)^{n+1}$ 严格单调减少收敛到 $e$；

(3) $\dfrac{1}{n+1}<\ln\left(1+\dfrac1n\right)<\dfrac1n$，$\forall n\ge1$（原题注：$\ln x$ 表示 $\log_e x$）；

(4) 数列 $x_n=1+\dfrac12+\dfrac13+\cdots+\dfrac1n-\ln n$ 收敛。

### (1)

> **补充解答** 用"几何平均小于算术平均"。取 $n+1$ 个正数：$1$ 与 $n$ 个 $1+\dfrac1n$。它们的几何平均为
>
> $$\sqrt[n+1]{1\cdot\left(1+\frac1n\right)^n}=a_n^{\frac{1}{n+1}},$$
>
> 算术平均为
>
> $$\frac{1+n\left(1+\frac1n\right)}{n+1}=\frac{n+2}{n+1}=1+\frac{1}{n+1}.$$
>
> 由几何平均小于算术平均（各数不全相等，故严格），
>
> $$a_n^{\frac{1}{n+1}}<1+\frac{1}{n+1}\ \Longrightarrow\ a_n<\left(1+\frac1{n+1}\right)^{n+1}=a_{n+1},$$
>
> 故 $\{a_n\}$ 严格单调增加。
>
> 再证有上界。由二项式展开，
>
> $$a_n=\sum_{k=0}^{n}\frac{n(n-1)\cdots(n-k+1)}{k!\,n^k}\le\sum_{k=0}^{n}\frac{1}{k!}\le1+1+\frac12+\frac1{2^2}+\cdots+\frac1{2^{n-1}}<3,$$
>
> 因为 $k!\ge2^{k-1}$。由单调有界定理 $\{a_n\}$ 收敛，把这个极限记作 $e$。
>
> 构造那几个数的原则是：算术平均要等于 $1+\dfrac{1}{n+1}$，而 $n+1$ 个数的和应为 $n+2$，取"$1$ 加 $n$ 个 $1+\dfrac1n$"正好凑成 $n+2$。
>
### (2)

> **补充解答** 直接对 $b_n$ 用均值不等式不便，改成证它的倒数单调增加。记
>
> $$c_n=\frac{1}{b_n}=\left(1-\frac{1}{n+1}\right)^{n+1}.$$
>
> 取 $n+2$ 个正数：$1$ 与 $n+1$ 个 $1-\dfrac{1}{n+1}$。几何平均为 $c_n^{\dfrac{1}{n+2}}$，算术平均为
>
> $$\frac{1+(n+1)\left(1-\frac{1}{n+1}\right)}{n+2}=\frac{1+n}{n+2}=1-\frac{1}{n+2}.$$
>
> 由几何平均小于算术平均，
>
> $$c_n<\left(1-\frac{1}{n+2}\right)^{n+2}=c_{n+1},$$
>
> 故 $\{c_n\}$ 严格单调增加，且 $c_n<1$，有上界，收敛。于是 $\{b_n\}$ 严格单调减少，有下界 $1$，也收敛。
>
> 再定极限值：$\dfrac{b_n}{a_n}=1+\dfrac1n\to1$，而已知 $a_n\to e$，故 $b_n\to e$。
>
### (3)

> **补充解答** 由 (1)(2)，$a_n$ 严格增加趋于 $e$，$b_n$ 严格减少趋于 $e$，故对一切 $n\ge1$
>
> $$a_n<e<b_n,\qquad\text{即}\qquad\left(1+\frac1n\right)^n<e<\left(1+\frac1n\right)^{n+1}.$$
>
> 两边取自然对数（$\ln$ 单调增加）：
>
> $$n\ln\left(1+\frac1n\right)<1<(n+1)\ln\left(1+\frac1n\right).$$
>
> 由左边得 $\ln\left(1+\dfrac1n\right)<\dfrac1n$；由右边得 $\ln\left(1+\dfrac1n\right)>\dfrac{1}{n+1}$。合起来即所要证的不等式。
>
> 注意左边严格成立的理由：$a_n<e$ 是严格的，因为 $a_n$ 严格增加且极限为 $e$，任何一项都小于极限。
>
### (4)

> **补充解答**
>
> **思路**：单调有界定理需要“单调性 + 有界性”，而第 (3) 问刚证完的双侧不等式 $\dfrac{1}{n+1}<\ln\left(1+\dfrac{1}{n}\right)<\dfrac{1}{n}$ 恰好一侧管单调、一侧管下界。
>
> 先看单调性。由 $x_{n+1}-x_n=\dfrac{1}{n+1}-\bigl[\ln(n+1)-\ln n\bigr]=\dfrac{1}{n+1}-\ln\left(1+\dfrac{1}{n}\right)$ 及 (3) 的左半 $\dfrac{1}{n+1}<\ln\left(1+\dfrac{1}{n}\right)$，得
>
> $$
> x_{n+1}-x_n=\frac{1}{n+1}-\ln\left(1+\frac1n\right)<0,
> $$
>
> 即 $\{x_n\}$ 严格单调减少。
>
> 再找下界。由 (3) 的右半，$\dfrac{1}{k}>\ln\left(1+\dfrac{1}{k}\right)=\ln(k+1)-\ln k$，对 $k=1,2,\cdots,n$ 累加裂项：
>
> $$
> x_n=\sum_{k=1}^{n}\frac{1}{k}-\ln n>\sum_{k=1}^{n}\bigl[\ln(k+1)-\ln k\bigr]-\ln n=\ln(n+1)-\ln n>0.
> $$
>
> 故 $\{x_n\}$ 单调减少且有下界 $0$，由单调有界定理收敛（极限即欧拉常数 $\gamma\approx0.5772$）。
>
> ![e 的双侧单调夹逼与欧拉常数 xₙ 面积差几何图](/images/campus-mathematical-analysis/hw02-q03-e-bounds-euler-gamma.svg)
>
> *读图说明：左图中 $a_n$ 从下方、$b_n$ 从上方趋近 $e$。右图从 $1$ 到 $n$ 的金色面积是 $\displaystyle\sum_{k=1}^{n-1}\dfrac1k-\ln n$，再加上 $\dfrac1n$ 才是 $x_n$。*
>
---

## 第 4 题

<!-- homework-topic: 由 $x_1=2,\ x_n=\sin x_{n-1}$ 证明 $\{x_n\}$ 为无穷小量 -->

设 $x_1=2$，$x_n=\sin x_{n-1}$，$\forall n\ge2$。证明：数列 $\{x_n\}$ 为无穷小量。

> **补充解答** 先看前几项定位：$x_1=2$，$x_2=\sin2\approx0.909$。$2$ 落在 $(\dfrac\pi2,\pi)$ 内，但它的正弦落在 $(0,1)$ 内。所以从第二项起，各项都跑进了 $(0,1)$，而 $(0,1)\subset(0,\dfrac\pi2)$。
>
> **第一步：$n\ge2$ 时 $0<x_n<1$。** 由 $\sin2\in(0,1)$ 得 $x_2\in(0,1)$；若 $x_{n-1}\in(0,1)\subset(0,\dfrac\pi2)$，则 $x_n=\sin x_{n-1}\in(0,1)$（因为 $0<\sin t<1$ 对 $0<t<\dfrac\pi2$ 成立）。归纳即得。
>
> **第二步：$\{x_n\}$ 从第二项起单调减少。** 对 $t>0$ 有 $\sin t<t$，故 $n\ge3$ 时
>
> $$x_n=\sin x_{n-1}<x_{n-1}.$$
>
> **第三步：求极限。** $\{x_n\}$ 单调减少有下界 $0$，收敛，设 $x_n\to L$，则 $L\in[0,1]$。在 $x_n=\sin x_{n-1}$ 两边令 $n\to\infty$，由 $\sin$ 的连续性得
>
> $$L=\sin L .$$
>
> 方程 $t=\sin t$ 只有 $t=0$ 一个解：$t>0$ 时 $\sin t<t$，$t<0$ 时 $\sin t>t$。故 $L=0$，即 $\{x_n\}$ 是无穷小量。
>
> 这里容易出的错是直接对 $x_n=\sin x_{n-1}$ 取极限就断言"$L=\sin L$ 所以 $L=0$"，却忘了先证收敛。取极限这一步只在极限存在时才有意义，而存在性是靠单调有界定理提供的。另外要注意 $x_1=2$ 并不在 $\left(0,\dfrac{\pi}{2}\right)$ 内，单调性只能从第二项起算，这不影响极限。
>
> ![递推数列 x₁ = 2, xₙ = sin xₙ₋₁ 的蛛网迭代图](/images/campus-mathematical-analysis/hw02-q04-sin-cobweb.svg)
>
> *读图说明：红线展示第一步如何把 $x_1=2$ 从 $\left(\dfrac{\pi}{2},\pi\right)$ 映射进 $(0,1)$；此后绿色阶梯始终夹在 $y=\sin x$ 与 $y=x$ 之间，沿对角线单调收缩至原点 $(0,0)$。*
>
---

## 第 5 题

<!-- homework-topic: 用 Stolz 定理求 $\dfrac{1+1/\sqrt2+\cdots+1/\sqrt n}{\sqrt n}$ 的极限 -->

计算极限

$$\lim_{n\to\infty}\frac{1+\dfrac{1}{\sqrt2}+\cdots+\dfrac{1}{\sqrt n}}{\sqrt n}.$$

> **补充解答**
>
> **思路**：分子是无法写成封闭公式的和式、分母是严格递增趋于 $+\infty$ 的 $\sqrt n$，属于 $\dfrac{\infty}{\infty}$ 型。遇到“和式除以递增发散数列”，首先想到 Stolz 定理——做一次差分就能把分子的整串求和削成只剩最后一项 $\dfrac{1}{\sqrt n}$。
>
> 取 $x_n=\sum\limits_{k=1}^{n}\dfrac{1}{\sqrt k}$，$y_n=\sqrt n$。$\{y_n\}$ 严格单调增加且 $\lim\limits_{n\to\infty}y_n=+\infty$，满足 Stolz 定理的条件。计算差分之比：
>
> $$
> \frac{x_n-x_{n-1}}{y_n-y_{n-1}}=\frac{\dfrac{1}{\sqrt n}}{\sqrt n-\sqrt{n-1}}.
> $$
>
> 分母 $\sqrt n-\sqrt{n-1}$ 是 $\infty-\infty$ 型，分子分母同乘 $\sqrt n+\sqrt{n-1}$ 有理化：
>
> $$
> \frac{x_n-x_{n-1}}{y_n-y_{n-1}}
> =\frac{1}{\sqrt n}\cdot\frac{\sqrt n+\sqrt{n-1}}{(\sqrt n)^2-(\sqrt{n-1})^2}
> =\frac{\sqrt n+\sqrt{n-1}}{\sqrt n}
> =1+\sqrt{1-\frac{1}{n}}\longrightarrow 1+1=2.
> $$
>
> 由 Stolz 定理，原极限为 $2$。
>
---

## 说明

本次作业的题目在流传过程中有过一次调整：较早的版本在第 4 题下设两问，第 (2) 问要求探索无穷小量的阶（求 $\alpha$ 使 $\lim n^\alpha x_n$ 为正实数，提示用 Stolz 定理），且没有第 5 题；当前版本删去了第 4 题第 (2) 问，并把"计算极限"作为新的第 5 题。上面按当前版本作答，不重复收录已删去的小问。

> **理解关键**　Stolz 定理比较的是相邻两项的增量。先把分子和分母都写成同一指标的数列，再分别作差，分母的差也要保留。

## 总结

极限题先判断类型，再选工具：数列用放缩时把分子统一放大、分母统一缩小，并把常数控制写成与 $n$ 无关的显式上界；$\varepsilon$-$N$ 证明中的 $N$ 只要求存在，不必追求最小。处理含 $n$ 次根或 $n$ 次方的数列，常先作二项式或比值变形，再用夹逼定理。证明 $a_n=(1+\dfrac1n)^n$ 单调有界时，比较相邻两项的比值或二项式展开都可；得到极限 $e$ 后，$b_n=(1+\dfrac1n)^{n+1}$ 的极限由比值 $b_n/a_n=1+\dfrac1n$ 立即得到。递推数列则先分“前段延续、极限方程筛选、单调有界确认”三步；若初值影响走向，必须分段讨论。Stolz 定理适用于分母严格递增趋于无穷的商式，使用前核对条件，使用后注意线性缩放会改变极限值。
