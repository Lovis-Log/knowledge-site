---
slug: "24-definite-integrals"
title: "定积分的定义、判别和性质"
summary: "从黎曼和出发定义定积分，讨论可积条件、基本性质与例题。"
updatedAt: "2026-12-07"
content_type: "reference"
group: "course"
displayNumber: "24"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "24定积分的定义, 判别和性质.pdf", "url": "https://drive.google.com/file/d/133dETTY-hL53OP_LvsYdYQhQ1I89bIe8/view?usp=drivesdk"}]
---

上一讲的不定积分是求导的逆运算，得到的是一族函数。这一讲换一条线索：求曲边图形的面积。变速运动的路程、非均匀细杆的质量、曲线下方的面积，最后都归结为同一个做法——把整体切成许多小段，在每一小段上近似，再让分割越来越细。定积分就是这个极限过程的严格化。

这种思想出现得很早。阿基米德用穷竭法求抛物线弓形的面积，刘徽在《九章算术注》中用“割之弥细，所失弥少”说明圆面积，祖暅原理把截面积与体积联系起来。到了开普勒、牛顿时代，行星运动、变速运动等问题使“无限细分后求和”成为一套普遍方法。本节先把定积分定义清楚，再讨论哪些函数一定可积，最后给出它的基本性质。

## 从曲边三角形说起

先看一个具体问题：求由两条直角边和抛物线 $y=x^2$ 围成的曲边三角形的面积，即 $[0,1]$ 上曲线 $y=x^2$ 下方的面积。

把 $[0,1]$ 分成 $n$ 等份：

$$
0<\frac1n<\frac2n<\cdots<\frac nn=1,\qquad h=\frac1n,\quad x_i=\frac in.
$$

因为 $y=x^2$ 在 $[0,1]$ 上单调增加，每个小区间 $[x_{i-1},x_i]$ 上的最小值在左端点，最大值在右端点。以左端点为高作矩形，得到下界

$$
S_n'=\sum_{i=1}^n h\,x_{i-1}^2
=\frac1n\sum_{i=1}^n\left(\frac{i-1}{n}\right)^2
=\frac1{n^3}\sum_{k=0}^{n-1}k^2
=\frac{(n-1)n(2n-1)}{6n^3}.
$$

以右端点为高作矩形，得到上界

$$
S_n''=\sum_{i=1}^n h\,x_i^2
=\frac1{n^3}\sum_{i=1}^n i^2
=\frac{n(n+1)(2n+1)}{6n^3}.
$$

这两个和都随着 $n$ 增大而趋于 $\dfrac13$，并且

$$
S_n'<S<S_n'',\qquad S_n''-S_n'=\frac1n\to0.
$$

由夹逼原理，曲边三角形的面积为

$$
S=\frac13.
$$

如果仍用 $n$ 等分，但在每个小区间 $[x_{i-1},x_i]$ 上任意取一点 $\xi_i$，作和

$$
S_n=\sum_{i=1}^n h\,f(\xi_i)=\sum_{i=1}^n h\,\xi_i^2,
$$

仍然有 $S_n'\le S_n\le S_n''$，所以 $S_n$ 也趋于 $\dfrac13$。这说明：只要分割足够细，无论怎样取点，和都趋于同一个数。定积分要刻画的正是这种“与分法、取法都无关”的极限。

## 划分、取点与 Riemann 和

设函数 $f$ 定义在闭区间 $[a,b]$ 上。

在 $[a,b]$ 内插入分点

$$
P:\quad a=x_0<x_1<x_2<\cdots<x_n=b,
$$

称为 $[a,b]$ 的一个**划分**（也叫分割、剖分、分划）。第 $i$ 个小区间是 $[x_{i-1},x_i]$，其长度为

$$
\Delta x_i=x_i-x_{i-1}\qquad(i=1,2,\cdots,n).
$$

在每个小区间上任取一点

$$
\xi_i\in[x_{i-1},x_i]\qquad(i=1,2,\cdots,n),
$$

称为**标签点**或**取点**。称

$$
\lambda=\|P\|=\max_{1\le i\le n}\Delta x_i
$$

为划分的**宽度**，也叫**分割范数**。它衡量的是“最长的小区间有多长”。

**定义 1** 若当 $\lambda\to0$ 时，极限

$$
\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i
$$

存在，并且极限值既与划分 $P$ 无关，又与标签点 $\{\xi_i\}$ 的取法无关，则称 $f(x)$ 在 $[a,b]$ 上 **Riemann 可积**，简称可积，记作

$$
f(x)\in\mathcal{R}[a,b].
$$

和式

$$
S_n=\sum_{i=1}^n f(\xi_i)\Delta x_i
$$

称为 **Riemann 和**。上述极限值 $I$ 称为 $f(x)$ 在 $[a,b]$ 上的**定积分**，记作

$$
I=\int_a^b f(x)\,\mathrm{d}x,
$$

其中 $a$、$b$ 分别称为积分的**下限**和**上限**。

用 $\varepsilon$-$\delta$ 语言写出来，定义是：设有定数 $I$，若对任意 $\varepsilon>0$，存在 $\delta>0$，使得对任意划分

$$
P:\quad a=x_0<x_1<x_2<\cdots<x_n=b
$$

和任意取点 $\xi_i\in[x_{i-1},x_i]$，只要

$$
\lambda=\max_{1\le i\le n}\Delta x_i<\delta,
$$

便有

$$
\left|\sum_{i=1}^n f(\xi_i)\Delta x_i-I\right|<\varepsilon,
$$

则称 $f(x)$ 在 $[a,b]$ 上 Riemann 可积，$I$ 是它的定积分。

### 定义中的几个关键点

第一，$\lambda$ 是**最大子区间的长度**，不是子区间的个数。$\lambda\to0$ 意味着最长的子区间也趋于零，因而所有子区间的长度都趋于零。这比“$n\to\infty$”强得多。例如把 $[0,1]$ 分成一个长度为 $\dfrac12$ 的大区间和许多极短的小区间，$n$ 可以很大，但 $\lambda$ 仍不小于 $\dfrac12$。因此，用等分并令 $n\to\infty$ 只是定义的一个特例，不能代替一般情形。

第二，划分不要求等分，标签点在每个小区间内可以任意取，包括端点。定义要求极限值对**所有**划分和**所有**取点都相同。只验证某一种划分，或者某一组特殊取点，不能说明函数可积。Dirichlet 函数的例子会说明这一点。

第三，极限 $\displaystyle\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i$ 是一个“整体”的极限：给定 $\varepsilon$，存在统一的 $\delta$，只要 $\lambda<\delta$，不论怎样划分、怎样取点，Riemann 和都落在 $I$ 的 $\varepsilon$-邻域内。$\delta$ 只依赖于 $\varepsilon$，不依赖于划分和取点。

第四，定义有两个使用方向。**证明可积**时，必须对所有划分和所有取点验证；**已知可积后计算积分**时，可以选最方便的划分和取点，因为极限与它们无关。两者不能混用：不能用一个特殊划分的极限存在，代替可积性证明。

### 几何意义与基本约定

当 $f(x)\ge0$ 时，Riemann 和是若干矩形面积之和，定积分是曲线 $y=f(x)$、直线 $x=a$、$x=b$ 与 $x$ 轴围成的曲边梯形的面积。

当 $f(x)$ 变号时，$x$ 轴上方的面积带正号，下方的面积带负号，定积分是**带符号的面积**（净面积）；$\displaystyle\int_a^b|f(x)|\,\mathrm{d}x$ 才是总面积。这一点在性质 4 中还会用到。

通常设 $a<b$。为了计算和讨论方便，作如下约定：

$$
\int_a^a f(x)\,\mathrm{d}x=0,
$$

并且当 $a>b$ 时，

$$
\int_a^b f(x)\,\mathrm{d}x=-\int_b^a f(x)\,\mathrm{d}x.
$$

### 可积的必要条件：有界

Riemann 可积的函数一定有界。若 $f$ 在 $[a,b]$ 上无界，那么对任意划分，总有一个小区间上 $f$ 无界；在这个小区间上选取标签点，可以使 Riemann 和的绝对值任意大，因而不可能对所有取点都靠近同一个数 $I$。所以讨论可积性时，只针对有界函数。

但有界只是必要条件，不是充分条件。有界函数未必可积，下面的 Dirichlet 函数就是反例。

## 两个基本例子

**例 1（Dirichlet 函数）** 讨论 Dirichlet 函数

$$
D(x)=
\begin{cases}
1,& x\text{ 为有理数},\\
0,& x\text{ 为无理数}
\end{cases}
$$

在 $[0,1]$ 上的可积性。

**解** 任取 $[0,1]$ 上的划分 $P$。在任意小区间 $[x_{i-1},x_i]$ 中，既有有理数，又有无理数。

若把所有 $\xi_i$ 都取为有理数，则 $D(\xi_i)=1$，于是

$$
\lim_{\lambda\to0}\sum_{i=1}^n D(\xi_i)\Delta x_i
=\lim_{\lambda\to0}\sum_{i=1}^n 1\cdot\Delta x_i
=\lim_{\lambda\to0}1=1.
$$

若把所有 $\xi_i$ 都取为无理数，则 $D(\xi_i)=0$，于是

$$
\lim_{\lambda\to0}\sum_{i=1}^n D(\xi_i)\Delta x_i
=\lim_{\lambda\to0}\sum_{i=1}^n 0\cdot\Delta x_i
=0.
$$

两种取法给出的极限不同，而定义要求极限与取点无关，所以 $D(x)$ 在 $[0,1]$ 上不是 Riemann 可积的。

这个例子说明：即使每个小区间上都能取到点，且相应的和式极限存在，只要换一种取法极限就变了，函数仍不可积。定义中“与取法无关”这一条不能省。

**例 2（常值函数）** 讨论 $f(x)\equiv c$ 在 $[a,b]$ 上的可积性。

**解** 对任意划分和任意取点，

$$
\sum_{i=1}^n f(\xi_i)\Delta x_i
=\sum_{i=1}^n c\,\Delta x_i
=c\sum_{i=1}^n\Delta x_i
=c(b-a).
$$

这个和与划分、取点都无关，因此 $f$ 在 $[a,b]$ 上 Riemann 可积，且

$$
\int_a^b c\,\mathrm{d}x=c(b-a).
$$

## 可积函数类

直接用定义判断可积性，需要处理所有划分和所有取点，通常很麻烦。下面给出一个方便的判别工具，以及三类常见的可积函数。

### 振幅判据

设 $f$ 在 $[a,b]$ 上有界。对划分 $P$，记 $f$ 在小区间 $[x_{i-1},x_i]$ 上的下确界和上确界分别为

$$
m_i=\inf_{x\in[x_{i-1},x_i]}f(x),\qquad
M_i=\sup_{x\in[x_{i-1},x_i]}f(x),
$$

并称

$$
\omega_i=M_i-m_i
$$

为 $f$ 在该小区间上的**振幅**。振幅衡量的是函数在这个小区间上的“起伏大小”。

以 $M_i$ 为高作矩形，得到上和

$$
U(P,f)=\sum_{i=1}^n M_i\Delta x_i;
$$

以 $m_i$ 为高作矩形，得到下和

$$
L(P,f)=\sum_{i=1}^n m_i\Delta x_i.
$$

显然 $L(P,f)\le U(P,f)$，并且

$$
U(P,f)-L(P,f)=\sum_{i=1}^n\omega_i\Delta x_i.
$$

**判别法** 设 $f$ 在 $[a,b]$ 上有界，则

$$
f\in\mathcal{R}[a,b]
\quad\Longleftrightarrow\quad
\lim_{\lambda\to0}\sum_{i=1}^n\omega_i\Delta x_i=0.
$$

直观地说，$\sum\omega_i\Delta x_i$ 是上和与下和之间的“不确定面积”。如果这部分面积随着分割变细而趋于零，上和与下和就被夹到同一个数，所有 Riemann 和也被夹到同一个数，因而可积；反过来，若 $f$ 可积，上和与下和都趋于积分值，它们的差也趋于零。

特别地，若最大振幅 $\max_i\omega_i$ 随 $\lambda\to0$ 趋于零，则

$$
\sum_{i=1}^n\omega_i\Delta x_i
\le(b-a)\max_{1\le i\le n}\omega_i\to0,
$$

所以 $f$ 可积。连续函数正是这种情形。

这个判据把“所有取点”的麻烦转化成了“振幅之和”的估计，是下面三个定理的共同工具。

### 定理 1：连续函数必定可积

**定理 1** 闭区间 $[a,b]$ 上的连续函数必定可积。

**证明** 设 $f$ 在 $[a,b]$ 上连续。闭区间上的连续函数一致连续：对任意 $\varepsilon>0$，存在 $\delta>0$，使得当 $x,y\in[a,b]$ 且 $|x-y|<\delta$ 时，

$$
|f(x)-f(y)|<\frac{\varepsilon}{b-a}.
$$

于是，对任意划分 $P$，只要 $\lambda<\delta$，每个小区间 $[x_{i-1},x_i]$ 上的任意两点距离都小于 $\delta$，从而

$$
\omega_i=M_i-m_i\le\frac{\varepsilon}{b-a}.
$$

因此

$$
\sum_{i=1}^n\omega_i\Delta x_i
\le\frac{\varepsilon}{b-a}\sum_{i=1}^n\Delta x_i
=\varepsilon.
$$

由振幅判据，$f\in\mathcal{R}[a,b]$。

这里“闭区间”很重要：它保证连续函数一致连续。证明的关键不是“每一点连续”，而是“整个区间上可以用同一个 $\delta$ 控制所有点”。

### 定理 2：有限个不连续点的有界函数必定可积

**定理 2** 闭区间上只有有限个不连续点的有界函数必定可积。

**证明思路** 设 $f$ 的不连续点只有有限个。用总长度任意小的有限个小区间把这些点盖住；在这些小区间上，振幅可能很大，但它们的总长度可以取得很小，所以对 $\sum\omega_i\Delta x_i$ 的贡献可以任意小。在剩下的部分，$f$ 连续，因而一致连续，只要分割足够细，振幅就很小，贡献也可以任意小。两部分合起来，$\sum\omega_i\Delta x_i\to0$，由振幅判据得可积。

这个定理说明：有限个“坏点”不影响可积性。后面推论 1.1 会用它说明，改变可积函数在有限个点上的取值，不改变积分值。

### 定理 3：单调函数必定可积

**定理 3** 闭区间上的单调函数必定可积。

**证明** 只证 $f$ 单调增加的情形；单调减少时对 $-f$ 用同样的论证。

设 $f$ 在 $[a,b]$ 上单调增加。在每个小区间 $[x_{i-1},x_i]$ 上，

$$
m_i=f(x_{i-1}),\qquad M_i=f(x_i),
$$

所以

$$
\omega_i=f(x_i)-f(x_{i-1}).
$$

于是

$$
\sum_{i=1}^n\omega_i\Delta x_i
\le\lambda\sum_{i=1}^n\bigl[f(x_i)-f(x_{i-1})\bigr]
=\lambda\bigl[f(b)-f(a)\bigr]\to0.
$$

由振幅判据，$f\in\mathcal{R}[a,b]$。

闭区间上的单调函数只可能有跳跃间断点，间断点的个数至多可数。即使有可数多个间断点，只要跳跃的“总幅度”有限，振幅判据仍然成立，函数依旧可积。

### 可积函数类的直观图景

把上面几个结果放在一起，可以用“不连续点的多少”来理解 Riemann 积分：

- **连续函数**：每个小区间上的振幅都随 $\lambda\to0$ 一致地趋于零，所以可积；
- **有限个不连续点的有界函数**：振幅不趋于零的小区间只集中在有限个点附近，可以让这些小区间的总长度任意小，所以仍可积；
- **单调函数**：振幅之和不超过 $f(b)-f(a)$，被 $\lambda$ 压住，所以可积；它的间断点至多可数；
- **Dirichlet 函数**：每个小区间上的振幅都是 $1$，$\sum\omega_i\Delta x_i=1$ 不趋于零，所以不可积；它的不连续点集是整个定义域。

Riemann 积分是为连续函数设计的，但它对“少数点上的坏行为”有容忍度。容忍的方式不是忽略这些点，而是要求这些点附近的“不确定面积”可以任意小。Dirichlet 函数在每个小区间上都“坏”，没有这种容忍的余地。

## 定积分的性质

下面利用定积分的定义和对可积函数类的理解，给出定积分的基本性质。这些性质既是理论分析的工具，也是以后计算积分的基础。

### 性质 1：线性性质

**性质 1** 设 $f(x)$ 和 $g(x)$ 都在 $[a,b]$ 上可积，$k_1,k_2$ 是常数，则 $k_1f(x)+k_2g(x)$ 在 $[a,b]$ 上也可积，且

$$
\int_a^b\bigl[k_1f(x)+k_2g(x)\bigr]\,\mathrm{d}x
=k_1\int_a^b f(x)\,\mathrm{d}x
+k_2\int_a^b g(x)\,\mathrm{d}x.
$$

**证明** 对任意划分和任意取点，

$$
\sum_{i=1}^n\bigl[k_1f(\xi_i)+k_2g(\xi_i)\bigr]\Delta x_i
=k_1\sum_{i=1}^n f(\xi_i)\Delta x_i
+k_2\sum_{i=1}^n g(\xi_i)\Delta x_i.
$$

因为 $f$、$g$ 可积，当 $\lambda\to0$ 时，右端两个和分别趋于 $\displaystyle\int_a^b f$ 与 $\displaystyle\int_a^b g$。于是左端的和趋于

$$
k_1\int_a^b f(x)\,\mathrm{d}x+k_2\int_a^b g(x)\,\mathrm{d}x,
$$

并且这个极限与划分、取点无关。所以 $k_1f+k_2g$ 可积，且等式成立。

**推论 1.1** 若 $f(x)\in\mathcal{R}[a,b]$，而 $g(x)$ 只在有限个点上与 $f(x)$ 的取值不相同，则 $g(x)\in\mathcal{R}[a,b]$，并且

$$
\int_a^b f(x)\,\mathrm{d}x=\int_a^b g(x)\,\mathrm{d}x.
$$

**证明** 令

$$
h(x)=g(x)-f(x).
$$

$h$ 只在有限个点非零，因此 $h$ 的不连续点至多有限个。由定理 2，$h\in\mathcal{R}[a,b]$。

在积分定义中，把每个标签点 $\xi_i$ 都取在 $h(\xi_i)=0$ 的位置。这是可以做到的：每个小区间内都有无穷多个点，而 $h$ 的非零点只有有限个。于是 $h$ 的每个 Riemann 和都是 $0$，故

$$
\int_a^b h(x)\,\mathrm{d}x=0.
$$

再由 $g=f+h$ 和线性性质，$g\in\mathcal{R}[a,b]$，并且

$$
\int_a^b g(x)\,\mathrm{d}x
=\int_a^b f(x)\,\mathrm{d}x+\int_a^b h(x)\,\mathrm{d}x
=\int_a^b f(x)\,\mathrm{d}x.
$$

这里的关键是：$h=g-f$ 只在有限个点非零，所以在其余点的某个邻域内恒为零，连续性不受 $f$ 本身间断的影响；因此 $h$ 的不连续点至多有限个。

推论 1.1 可以简记为：**在有限个点上改变可积函数的取值，不影响它的可积性和积分值。**

### 性质 2：乘积可积性

**性质 2** 设 $f$ 和 $g$ 都在 $[a,b]$ 上可积，则 $f(x)g(x)$ 在 $[a,b]$ 上也可积。

**证明思路** 因为 $f$、$g$ 可积，所以它们有界。设

$$
|f(x)|\le M_f,\qquad |g(x)|\le M_g
$$

对一切 $x\in[a,b]$ 成立。在小区间 $I_i=[x_{i-1},x_i]$ 上，对任意 $x,y\in I_i$，有

$$
\begin{aligned}
|f(x)g(x)-f(y)g(y)|
&\le |f(x)|\,|g(x)-g(y)|+|g(y)|\,|f(x)-f(y)|\\
&\le M_f|g(x)-g(y)|+M_g|f(x)-f(y)|.
\end{aligned}
$$

因此

$$
\omega_i(fg)\le M_f\,\omega_i(g)+M_g\,\omega_i(f).
$$

于是

$$
\sum_{i=1}^n\omega_i(fg)\Delta x_i
\le M_f\sum_{i=1}^n\omega_i(g)\Delta x_i
+M_g\sum_{i=1}^n\omega_i(f)\Delta x_i\to0.
$$

由振幅判据，$fg$ 在 $[a,b]$ 上可积。

要注意，乘积的积分一般**不等于**积分的乘积：

$$
\int_a^b f(x)g(x)\,\mathrm{d}x
\ne\left(\int_a^b f(x)\,\mathrm{d}x\right)
\left(\int_a^b g(x)\,\mathrm{d}x\right).
$$

例如取 $[a,b]=[0,2]$，$f(x)=g(x)=1$，则左边是 $2$，右边是 $2\cdot2=4$。

### 性质 3：保序性

**性质 3** 设 $f$ 和 $g$ 都在 $[a,b]$ 上可积，且在 $[a,b]$ 上恒有 $f(x)\ge g(x)$，则

$$
\int_a^b f(x)\,\mathrm{d}x\ge\int_a^b g(x)\,\mathrm{d}x.
$$

**证明** 先证非负函数的积分非负。若 $f(x)\ge0$，则对任意划分和任意取点，$f(\xi_i)\Delta x_i\ge0$，所以每个 Riemann 和都非负。取极限得

$$
\int_a^b f(x)\,\mathrm{d}x
=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i\ge0.
$$

再设 $f(x)\ge g(x)$，则 $f(x)-g(x)\ge0$。由线性性质和上面的结论，

$$
\int_a^b f(x)\,\mathrm{d}x-\int_a^b g(x)\,\mathrm{d}x
=\int_a^b\bigl[f(x)-g(x)\bigr]\,\mathrm{d}x\ge0.
$$

移项即得。

### 性质 4：绝对可积性

**性质 4** 设 $f(x)$ 在 $[a,b]$ 上可积，则 $|f(x)|$ 在 $[a,b]$ 上也可积，且

$$
\left|\int_a^b f(x)\,\mathrm{d}x\right|
\le\int_a^b|f(x)|\,\mathrm{d}x.
$$

**证明** 先证 $|f|$ 可积。对任意 $x,y\in[a,b]$，有反向三角不等式

$$
\bigl||f(x)|-|f(y)|\bigr|\le|f(x)-f(y)|.
$$

因此，在任意小区间 $I_i$ 上，$|f|$ 的振幅不超过 $f$ 的振幅：

$$
\omega_i(|f|)\le\omega_i(f).
$$

于是

$$
\sum_{i=1}^n\omega_i(|f|)\Delta x_i
\le\sum_{i=1}^n\omega_i(f)\Delta x_i\to0
$$

（这里用了 $f$ 可积和振幅判据），所以 $|f|$ 可积。

再由

$$
-|f(x)|\le f(x)\le|f(x)|
$$

和性质 3，得

$$
-\int_a^b|f(x)|\,\mathrm{d}x
\le\int_a^b f(x)\,\mathrm{d}x
\le\int_a^b|f(x)|\,\mathrm{d}x,
$$

即

$$
\left|\int_a^b f(x)\,\mathrm{d}x\right|
\le\int_a^b|f(x)|\,\mathrm{d}x.
$$

性质 4 的逆命题不成立：$|f|$ 可积，$f$ 未必可积。例如在 $[0,1]$ 上定义

$$
f(x)=
\begin{cases}
1,& x\text{ 为有理数},\\
-1,& x\text{ 为无理数}.
\end{cases}
$$

则 $|f(x)|\equiv1$ 可积，但 $f$ 不可积：把所有 $\xi_i$ 取为有理数时，Riemann 和恒为 $1$；取为无理数时，Riemann 和恒为 $-1$，极限与取点有关。

这也说明，$\displaystyle\left|\int_a^b f\right|$ 与 $\displaystyle\int_a^b|f|$ 的几何意义不同：前者是净面积的绝对值，后者是总面积。

### 性质 5：区间可加性

**性质 5** 设 $a<c<b$。

（1）若 $f(x)$ 在 $[a,b]$ 上可积，则 $f(x)$ 在 $[a,c]$ 和 $[c,b]$ 上都可积；

（2）若 $f(x)$ 在 $[a,c]$ 和 $[c,b]$ 上都可积，则 $f(x)$ 在 $[a,b]$ 上可积；

（3）在可积时，

$$
\int_a^b f(x)\,\mathrm{d}x
=\int_a^c f(x)\,\mathrm{d}x
+\int_c^b f(x)\,\mathrm{d}x.
$$

**证明思路** 把 $[a,c]$ 的划分与 $[c,b]$ 的划分合并，就得到 $[a,b]$ 的划分；反过来，$[a,b]$ 的划分限制在 $[a,c]$ 上（必要时补上分点 $c$），也可看作 $[a,c]$ 的划分。振幅和具有可加性，Riemann 和也具有可加性。由振幅判据可得（1）（2），对 Riemann 和取极限可得（3）。

由约定 $\displaystyle\int_a^a f=0$ 和 $\displaystyle\int_a^b f=-\int_b^a f$，当 $f$ 在包含 $a,b,c$ 的区间上可积时，不论 $a,b,c$ 的大小顺序如何，总有

$$
\int_a^b f(x)\,\mathrm{d}x
=\int_a^c f(x)\,\mathrm{d}x
+\int_c^b f(x)\,\mathrm{d}x.
$$

### 性质 6：积分中值定理

**性质 6（积分中值定理）** 设 $f$ 在 $[a,b]$ 上连续，$g$ 在 $[a,b]$ 上可积，且 $g$ 在 $[a,b]$ 上不变号，则存在 $\xi\in[a,b]$，使得

$$
\int_a^b f(x)g(x)\,\mathrm{d}x
=f(\xi)\int_a^b g(x)\,\mathrm{d}x.
$$

**证明** 因为 $g$ 不变号，不妨设 $g(x)\ge0$（若 $g\le0$，把 $g$ 换成 $-g$，等式两边同时变号，结论不变）。

设 $f$ 在 $[a,b]$ 上的最小值为 $m$，最大值为 $M$。对任意 $x\in[a,b]$，有

$$
m\le f(x)\le M.
$$

因为 $g(x)\ge0$，乘以 $g(x)$ 后不等号方向不变：

$$
mg(x)\le f(x)g(x)\le Mg(x).
$$

（由性质 2，$fg$ 可积，因此下面的积分都有意义。）由性质 3 保序性，

$$
m\int_a^b g(x)\,\mathrm{d}x
\le\int_a^b f(x)g(x)\,\mathrm{d}x
\le M\int_a^b g(x)\,\mathrm{d}x.
$$

分两种情况：

若 $\displaystyle\int_a^b g(x)\,\mathrm{d}x>0$，令

$$
\eta=\frac{\displaystyle\int_a^b f(x)g(x)\,\mathrm{d}x}
{\displaystyle\int_a^b g(x)\,\mathrm{d}x},
$$

则 $\eta\in[m,M]$。

若 $\displaystyle\int_a^b g(x)\,\mathrm{d}x=0$，则上面不等式的两端都是 $0$，从而 $\displaystyle\int_a^b f(x)g(x)\,\mathrm{d}x=0$。此时任取 $\eta\in[m,M]$，等式

$$
\int_a^b f(x)g(x)\,\mathrm{d}x=\eta\int_a^b g(x)\,\mathrm{d}x
$$

仍成立（两边都是 $0$）。

总之，存在 $\eta\in[m,M]$，使得

$$
\int_a^b f(x)g(x)\,\mathrm{d}x
=\eta\int_a^b g(x)\,\mathrm{d}x.
$$

因为 $f$ 在 $[a,b]$ 上连续，由介值定理，存在 $\xi\in[a,b]$，使得 $f(\xi)=\eta$。代入即得结论。

$g$ 不变号这个条件不能省。若 $g$ 在区间上变号，乘以 $g(x)$ 时，$g(x)<0$ 的部分不等号会反向，$mg\le fg\le Mg$ 不再成立。例如取 $[a,b]=[-1,1]$，$f(x)=g(x)=x$，则

$$
\int_{-1}^1 f(x)g(x)\,\mathrm{d}x=\int_{-1}^1 x^2\,\mathrm{d}x=\frac23,
\qquad
\int_{-1}^1 g(x)\,\mathrm{d}x=0.
$$

若中值定理成立，就应有某个 $\xi$ 使 $\dfrac23=f(\xi)\cdot0=0$，矛盾。这里 $g(x)=x$ 在 $[-1,1]$ 上变号，条件不满足。

当 $g(x)\equiv1$ 时，积分中值定理变成

$$
\int_a^b f(x)\,\mathrm{d}x=f(\xi)(b-a).
$$

几何上，曲边梯形的面积等于以 $[a,b]$ 为底、以某个 $f(\xi)$ 为高的矩形面积。$f(\xi)$ 可以理解为 $f$ 在 $[a,b]$ 上的平均值。

## 例题

**例 3（连续非负函数的积分为零）** 设函数 $f(x)$ 在 $[a,b]$ 上连续且非负，证明：

$$
\int_a^b f(x)\,\mathrm{d}x=0
\quad\Longleftrightarrow\quad
f(x)\equiv0,\quad x\in[a,b].
$$

**证明** “$\Longleftarrow$” 若 $f\equiv0$，则每个 Riemann 和都是 $0$，积分当然为 $0$。

下证 “$\Longrightarrow$”。设 $\displaystyle\int_a^b f(x)\,\mathrm{d}x=0$，要证 $f(x)\equiv0$。用反证法。假设存在 $x_0\in(a,b)$，使得

$$
f(x_0)=c>0.
$$

由 $f$ 在 $x_0$ 连续，存在 $\delta>0$，使得

$$
f(x)\ge\frac c2,\qquad \forall x\in[x_0-\delta,x_0+\delta].
$$

（必要时把 $\delta$ 取小一些，使 $[x_0-\delta,x_0+\delta]\subset(a,b)$。）

由区间可加性和保序性，

$$
\begin{aligned}
\int_a^b f(x)\,\mathrm{d}x
&=\int_a^{x_0-\delta}f(x)\,\mathrm{d}x
+\int_{x_0-\delta}^{x_0+\delta}f(x)\,\mathrm{d}x
+\int_{x_0+\delta}^b f(x)\,\mathrm{d}x\\
&\ge0+\int_{x_0-\delta}^{x_0+\delta}\frac c2\,\mathrm{d}x+0\\
&=\frac c2\cdot2\delta=c\delta>0,
\end{aligned}
$$

这与 $\displaystyle\int_a^b f(x)\,\mathrm{d}x=0$ 矛盾。所以 $f$ 在 $(a,b)$ 内恒为零；再由连续性，$f(a)=f(b)=0$。故 $f(x)\equiv0$。

若 $f$ 只在端点处为正，可用单侧连续性做同样的论证：例如 $f(a)=c>0$ 时，存在 $\delta>0$，使 $f(x)\ge\dfrac c2$ 在 $[a,a+\delta]$ 上成立，于是积分至少为 $\dfrac c2\delta>0$，同样矛盾。

这个结论中“连续”不能去掉。例如在 $[0,1]$ 上定义 $f(0)=1$，其余点 $f(x)=0$，则 $f$ 非负、Riemann 可积，且积分为 $0$，但 $f$ 并不恒为零。连续性保证正值的点附近有一整段区间都为正，从而积分严格大于零。

**例 4（Hölder 不等式）** 设 $f,g$ 在 $[a,b]$ 上连续，$p,q>1$ 且

$$
\frac1p+\frac1q=1.
$$

证明

$$
\int_a^b|f(x)g(x)|\,\mathrm{d}x
\le\left(\int_a^b|f(x)|^p\,\mathrm{d}x\right)^{1/p}
\left(\int_a^b|g(x)|^q\,\mathrm{d}x\right)^{1/q}.
$$

证明分两步。第一步是一个逐点不等式，第二步把它积分。

**第一步：Young 不等式。** 设 $a,b\ge0$，则

$$
ab\le\frac{a^p}{p}+\frac{b^q}{q},
$$

等号成立当且仅当 $a^p=b^q$。

证明：若 $a=0$ 或 $b=0$，不等式显然成立。下面设 $a,b>0$。考虑函数

$$
\varphi(t)=\ln t,\qquad t>0.
$$

$\varphi$ 在 $(0,+\infty)$ 上严格上凸（曲线开口向下）。由上凸函数的定义，

$$
\ln(ab)
=\frac1p\ln(a^p)+\frac1q\ln(b^q)
\le\ln\left(\frac1p a^p+\frac1q b^q\right).
$$

这里用了 $\dfrac1p+\dfrac1q=1$。再由 $\ln$ 在 $(0,+\infty)$ 上单调增加，去掉对数即得

$$
ab\le\frac{a^p}{p}+\frac{b^q}{q}.
$$

严格上凸性保证了等号成立当且仅当 $a^p=b^q$。

**第二步：证明 Hölder 不等式。** 若 $f\equiv0$ 或 $g\equiv0$，不等式显然成立。下面设 $f,g$ 都不恒为零。令

$$
A=\left(\int_a^b|f(x)|^p\,\mathrm{d}x\right)^{1/p},
\qquad
B=\left(\int_a^b|g(x)|^q\,\mathrm{d}x\right)^{1/q}.
$$

由例 3，$|f|^p$ 和 $|g|^q$ 都是连续非负且不恒为零的函数，所以 $A>0$，$B>0$。

再令

$$
\varphi(x)=\frac{|f(x)|}{A},\qquad
\psi(x)=\frac{|g(x)|}{B},\qquad x\in[a,b].
$$

对每一点 $x$，把 Young 不等式用于 $a=\varphi(x)$，$b=\psi(x)$，得

$$
\varphi(x)\psi(x)
\le\frac{\varphi(x)^p}{p}+\frac{\psi(x)^q}{q}.
$$

即

$$
\frac{|f(x)g(x)|}{AB}
\le\frac{|f(x)|^p}{pA^p}
+\frac{|g(x)|^q}{qB^q}.
$$

两边在 $[a,b]$ 上积分：

$$
\frac1{AB}\int_a^b|f(x)g(x)|\,\mathrm{d}x
\le\frac1{pA^p}\int_a^b|f(x)|^p\,\mathrm{d}x
+\frac1{qB^q}\int_a^b|g(x)|^q\,\mathrm{d}x.
$$

由 $A^p=\displaystyle\int_a^b|f|^p$、$B^q=\displaystyle\int_a^b|g|^q$，右端等于

$$
\frac1p+\frac1q=1.
$$

所以

$$
\int_a^b|f(x)g(x)|\,\mathrm{d}x\le AB,
$$

这正是 Hölder 不等式。

这个证明的关键是**归一化**：Hölder 不等式对 $f$、$g$ 分别是一次齐次的，把 $f$ 除以 $A$、$g$ 除以 $B$ 后，两个 $L^p$、$L^q$ 范数都变成 $1$，问题就化为逐点的 Young 不等式。遇到形如“两个积分之积的幂”的不等式，先想办法把范数归一化，是常用的思路。

当 $p=q=2$ 时，Hölder 不等式给出 Cauchy–Schwarz 不等式：

$$
\left(\int_a^b|f(x)g(x)|\,\mathrm{d}x\right)^2
\le\left(\int_a^b|f(x)|^2\,\mathrm{d}x\right)
\left(\int_a^b|g(x)|^2\,\mathrm{d}x\right).
$$

又因为 $\displaystyle\left|\int_a^b fg\right|\le\int_a^b|fg|$，所以也有

$$
\left(\int_a^b f(x)g(x)\,\mathrm{d}x\right)^2
\le\left(\int_a^b|f(x)|^2\,\mathrm{d}x\right)
\left(\int_a^b|g(x)|^2\,\mathrm{d}x\right).
$$

线性代数中的离散版本是

$$
(a_1b_1+a_2b_2+\cdots+a_nb_n)^2
\le(a_1^2+a_2^2+\cdots+a_n^2)(b_1^2+b_2^2+\cdots+b_n^2),
$$

或写成内积形式

$$
\langle\alpha,\beta\rangle^2
\le\langle\alpha,\alpha\rangle\langle\beta,\beta\rangle.
$$

**例 5（中点泰勒估计，自习）** 设函数 $f(x)$ 在 $[a,b]$ 上二阶可导，

$$
f\left(\frac{a+b}{2}\right)=0,
\qquad
M=\sup_{a\le x\le b}|f''(x)|.
$$

证明

$$
\left|\int_a^b f(x)\,\mathrm{d}x\right|
\le\frac{M(b-a)^3}{24}.
$$

**证明** 记 $m=\dfrac{a+b}{2}$。题目给的是中点函数值，所以在 $m$ 处展开。一阶项 $f'(m)(x-m)$ 在对称区间上积分为零，只需控制二阶余项。由 $f(m)=0$ 和带 Lagrange 余项的 Taylor 公式，对 $x\ne m$ 有

$$
f(x)-f'(m)(x-m)=\frac12f''(\xi_x)(x-m)^2,\qquad
\xi_x\ \text{介于}\ m\ \text{与}\ x\ \text{之间}.
$$

因此对所有 $x\in[a,b]$（包括 $x=m$），

$$
\left|f(x)-f'(m)(x-m)\right|\le\frac M2(x-m)^2.
$$

由于 $\displaystyle\int_a^b(x-m)\,\mathrm{d}x=0$，对余项的逐点估计给出

$$
\begin{aligned}
\left|\int_a^b f(x)\,\mathrm{d}x\right|
&=\left|\int_a^b \bigl[f(x)-f'(m)(x-m)\bigr]\,\mathrm{d}x\right|\\
&\le\frac M2\int_a^b(x-m)^2\,\mathrm{d}x
=\frac M2\cdot\frac{2}{3}\left(\frac{b-a}{2}\right)^3
=\frac{M(b-a)^3}{24}.
\end{aligned}
$$


## 课堂小结

定积分是一个数，由“划分、取点、作 Riemann 和、令分割范数趋于零”四步定义。核心要求是：极限存在，并且与划分、与取点都无关。$\lambda$ 是最大子区间的长度，不是分割份数；等分只是特例。证明可积时必须对所有划分和取点验证；已知可积后计算积分，才可以选特殊的划分和取点。

可积性方面，记住一条必要条件和三类充分条件：可积必有界，有界未必可积；闭区间上的连续函数、只有有限个不连续点的有界函数、单调函数都可积。振幅判据

$$
f\in\mathcal{R}[a,b]
\Longleftrightarrow
\lim_{\lambda\to0}\sum_{i=1}^n\omega_i\Delta x_i=0
$$

是把“所有取点”转化为“振幅估计”的关键工具。Dirichlet 函数是最典型的不可积反例：每个小区间上振幅都是 $1$，无论怎样分割，$\sum\omega_i\Delta x_i$ 都不趋于零。

性质方面，线性、乘积可积、保序、绝对可积、区间可加和积分中值定理构成了定积分的基本运算规则。积分中值定理要求 $g$ 不变号，$g\equiv1$ 时化为 $\displaystyle\int_a^b f=f(\xi)(b-a)$。

易错点集中在以下几处：

- 把 $\lambda\to0$ 误当成 $n\to\infty$，或者只验证等分、右端点这一种取法就断言可积；
- 忘记“极限与划分、取点无关”是定义的一部分，把某一种 Riemann 和的极限存在当成可积；
- 把“可积必有界”反过来用，误以为有界函数一定可积；
- 把“$|f|$ 可积”误当成“$f$ 可积”，忽略绝对可积性的逆命题不成立；
- 在积分中值定理中漏掉“$g$ 不变号”，或者把 $\xi$ 说成唯一的；
- 把 $\displaystyle\int fg$ 与 $\displaystyle\left(\int f\right)\left(\int g\right)$ 混为一谈；
- 在例 3 中丢掉“连续”条件，误以为非负且积分为零就能推出函数恒为零；
- 在 Hölder 不等式中忘记 $p,q>1$ 且 $\dfrac1p+\dfrac1q=1$，或者忘记先处理 $f,g$ 恒为零的情况；
- 在例 5 中忘记中点展开的一阶项积分为零，或者漏掉绝对值与 $M$ 的估计。
