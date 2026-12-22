---
slug: "34-classroom-quiz-01"
title: "课堂测验 1（极限与连续）"
summary: "五道填空与四道解答题，含递推数列所有实数初值的分类。"
updatedAt: "2026-12-17"
content_type: "reference"
group: "homework"
displayNumber: "测验 1"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "2026级工科数学分析（一）课堂测验-1.pdf", "url": "https://drive.google.com/file/d/1zTUK6mmb1l3SL2ZR_QFHFKrumt4juHjH/view?usp=drivesdk"}, {"kind": "article", "title": "2026级工科数学分析（一）课堂测验-1解答.pdf", "url": "https://drive.google.com/file/d/1tc-25wjW0sQ5kvoF2Ge9m-IoQrObegn2/view?usp=drivesdk"}]
---

华南理工大学本科生阶段考试《工科数学分析（一）》2026—2027 学年第一学期「极限与连续」试卷。考试形式为闭卷，答案写在答题纸上；共 5 个大题，满分 100 分，考试时间 90 分钟。

教师答案日期为 2026 年 10 月 29 日。填空题附推导，第五题分别讨论教师答案指定的初值和原卷未限定的初值。

## 一、填空题（共 5 小题，每小题 6 分，共 30 分）

### 第 1 题（6 分）函数极限的 $\varepsilon$–$\delta$ 定义

**原题**：写出函数极限 $\lim_{x\to x_0}f(x)=A$ 的 $\varepsilon-\delta$ 定义。

**教师答案**　对任意 $\varepsilon>0$，存在 $\delta>0$，使得当 $0<|x-x_0|<\delta$ 时，$|f(x)-A|<\varepsilon$。

### 第 2 题（6 分）$1^{\infty}$ 型幂指函数极限

**原题**：$\displaystyle\lim_{x\to0}\left(\sqrt{1+x\sin x}\right)^{\frac{1}{1-\cos x}}=\underline{\qquad}$。

**教师答案**　$e$。

> **补充解答**
>
> 底数 $\to1$、指数 $\to\infty$，是 $1^{\infty}$ 型。底数带根号、指数是分式，直接变形不便，**取对数把幂化为乘积**是这类题的标准入口。记
>
> $$
> y=\left(\sqrt{1+x\sin x}\right)^{\frac{1}{1-\cos x}},
> $$
>
> 则
>
> $$
> \ln y=\frac{1}{1-\cos x}\cdot\frac12\ln(1+x\sin x).
> $$
>
> 当 $x\to0$ 时 $1-\cos x\sim\dfrac{x^{2}}{2}$，$x\sin x\sim x^{2}$，而 $\ln(1+u)\sim u$，故
>
> $$
> \ln y\sim\frac{1}{\frac{x^{2}}{2}}\cdot\frac12\cdot x^{2}=1,
> $$
>
> 于是 $\lim\limits_{x\to0}y=e^{1}=e$。

### 第 3 题（6 分）取整函数与两侧夹逼

**原题**：设 $[x]$ 表示不超过 $x$ 的最大整数部分，求 $\displaystyle\lim_{x\to0}x\left[\frac{1}{x}\right]=\underline{\qquad}$。

> **易错点**：同乘 $x<0$ 时，不等号要反向。

**教师答案**　$1$。

> **补充解答**
>
> 从取整函数的双边不等式 $\dfrac1x-1<\left[\dfrac1x\right]\le\dfrac1x$ 出发，分 $x>0$ 和 $x<0$ 两种情形讨论。
>
> 当 $x>0$ 时，用 $\dfrac1x-1<\left[\dfrac1x\right]\le\dfrac1x$ 同乘 $x>0$：
>
> $$
> 1-x<x\left[\frac1x\right]\le1 .
> $$
>
> 当 $x<0$ 时，仍用同一不等式 $\dfrac1x-1<\left[\dfrac1x\right]\le\dfrac1x$，同乘 $x<0$，不等号全部反向：
>
> $$
> 1\le x\left[\frac1x\right]<1-x .
> $$
>
> 两种情形都夹向 $1$，由夹逼定理得极限为 $1$。

### 第 4 题（6 分）阶乘型裂项

**原题**：$\displaystyle\lim_{n\to\infty}\left[\frac{1}{2!}+\frac{2}{3!}+\cdots+\frac{n}{(n+1)!}\right]=\underline{\qquad}$。

**教师答案**　$1$。

> **补充解答**
>
> 和式的通项含阶乘，先看能否裂成"后项减前项"：把分子拆成 $(k+1)-1$，
>
> $$
> \frac{k}{(k+1)!}=\frac{(k+1)-1}{(k+1)!}=\frac{1}{k!}-\frac{1}{(k+1)!},
> $$
>
> 于是前 $n$ 项两两相消：
>
> $$
> \sum_{k=1}^{n}\frac{k}{(k+1)!}=\left(\frac1{1!}-\frac1{2!}\right)+\left(\frac1{2!}-\frac1{3!}\right)+\cdots+\left(\frac1{n!}-\frac1{(n+1)!}\right)=1-\frac{1}{(n+1)!}.
> $$
>
> 令 $n\to\infty$，得极限 $1$。

### 第 5 题（6 分）先求极限函数，再判间断点类型

**原题**：设 $f(x)=\lim\limits_{n\to\infty}\dfrac{nx}{1+nx^{2}}$，则 $f(x)$ 的间断点类型是 $\underline{\qquad}$。

**教师答案**　无穷间断点。

> **补充解答**
>
> $n$ 是求极限的变量，$x$ 是参数，所以要**先固定 $x$ 再让 $n\to\infty$**，注意 $x=0$ 与 $x\ne0$ 的分子分母同阶情况不同，必须分开。
>
> 当 $x\ne0$ 时，分子分母同除 $n$：
>
> $$
> \frac{nx}{1+nx^{2}}=\frac{x}{\frac1n+x^{2}}\longrightarrow\frac{x}{x^{2}}=\frac1x .
> $$
>
> 当 $x=0$ 时，对每个 $n$ 都有 $\dfrac{n\cdot0}{1+0}=0$，故 $f(0)=0$。所以
>
> $$
> f(x)=\begin{cases}\dfrac1x, & x\ne0,\\[4pt] 0, & x=0.\end{cases}
> $$
>
> 在 $x=0$ 处，$\lim\limits_{x\to0^{+}}f(x)=+\infty$，$\lim\limits_{x\to0^{-}}f(x)=-\infty$，两侧都不存在有限极限，故 $x=0$ 是**无穷间断点**，属于第二类间断点；$x\ne0$ 处 $f$ 连续，没有其他间断点。

## 二、（10 分）

<!-- homework-topic: 两个发散项相减的极限 -->

**原题**：求极限 $\displaystyle\lim_{x\to1}\left[\frac{\frac1m}{1-x^{\frac1m}}-\frac{\frac1n}{1-x^{\frac1n}}\right]$。

**教师解答**　记 $S_k(x)=1+x^{\frac{1}{k}}+x^{\frac{2}{k}}+\cdots+x^{\frac{k-1}{k}}$，则 $x^{\frac{1}{k}}-1=\dfrac{x-1}{S_k(x)}$。于是

$$
\begin{aligned}
\frac{\frac{1}{m}}{1-x^{\frac{1}{m}}}-\frac{\frac{1}{n}}{1-x^{\frac{1}{n}}}
&=\frac{\frac{1}{n}}{x^{\frac{1}{n}}-1}-\frac{\frac{1}{m}}{x^{\frac{1}{m}}-1}\\
&=\frac{S_n(x)}{n(x-1)}-\frac{S_m(x)}{m(x-1)}\\
&=\frac1{mn}\frac{mS_n(x)-nS_m(x)}{x-1}\\
&=\frac1{mn}\frac{m(S_n(x)-n)-n(S_m(x)-m)}{x-1}\\
&=\frac1{mn}\left[m\sum_{k=1}^{n-1}\frac{x^{k/n}-1}{x-1}
-n\sum_{k=1}^{m-1}\frac{x^{k/m}-1}{x-1}\right].
\end{aligned}
$$

当 $x\to1$ 时，上式趋于

$$
\frac1{mn}\left[m\sum_{k=1}^{n-1}\frac kn-n\sum_{k=1}^{m-1}\frac km\right]
=\frac1{mn}\left[\frac{m(n-1)n}{2n}-\frac{n(m-1)m}{2m}\right]
=\frac{n-m}{2mn}.
$$

> **理解关键**　$S_n(1)=n$、$S_m(1)=m$，减去这两个常数后，分子中的常数项恰好抵消。每项都能用 $\lim_{x\to1}(x^a-1)/(x-1)=a$ 求极限。

> **补充解答**
>
> $x\to1$ 时两个分式各自都趋于无穷，属于"$\infty-\infty$"。用 $t=\ln x$ 换元，幂 $x^{\frac{1}{m}}$ 变成 $e^{t/m}$，指数上的参数就可以直接展开；并且能立刻看出两式的**主项完全相同、正好抵消**，因此必须展开到二阶而不能只留一阶。
>
> 先准备一个展开式。由 $1-e^{u}=-u-\dfrac{u^{2}}{2}+O(u^{3})$，
>
> $$
> \frac{1}{1-e^{u}}=-\frac1u\cdot\frac{1}{1+\frac u2+O(u^{2})}=-\frac1u\left(1-\frac u2+O(u^{2})\right)=-\frac1u+\frac12+O(u),\qquad u\to0 .
> $$
>
> 令 $x=e^{t}$，则 $x\to1$ 等价于 $t\to0$，且 $x^{\frac{1}{m}}=e^{t/m}$、$x^{\frac{1}{n}}=e^{t/n}$。代入上式（取 $u=t/m$ 与 $u=t/n$）：
>
> $$
> \frac{\frac1m}{1-x^{\frac1m}}=\frac1m\left(-\frac{m}{t}+\frac12+O(t)\right)=-\frac1t+\frac{1}{2m}+O(t),
> $$
>
> $$
> \frac{\frac1n}{1-x^{\frac1n}}=\frac1n\left(-\frac{n}{t}+\frac12+O(t)\right)=-\frac1t+\frac{1}{2n}+O(t).
> $$
>
> 两式相减，$-\dfrac1t$ 消去：
>
> $$
> \frac{\frac1m}{1-x^{\frac1m}}-\frac{\frac1n}{1-x^{\frac1n}}=\frac{1}{2m}-\frac{1}{2n}+O(t)\longrightarrow\frac{n-m}{2mn}.
> $$
>
> **答案**：$\dfrac{n-m}{2mn}$。
>
> （用 $y=x^{\frac{1}{mn}}$ 把两个根式统一成 $y^{n}$、$y^{m}$ 再作二项展开，本质是同一个计算；上面这版少一次复合展开，出错更少。若改用洛必达，需注意通分后分子在 $x=1$ 处是**二阶**零点——一阶项正好抵消，这正是原式不是 $\infty-\infty$ 发散的原因——要连用两次，计算量更大，只宜用来验算。）

## 三、（20 分）

<!-- homework-topic: 有界性与上确界 -->

**原题**：证明 $\dfrac{1+x^{2}}{1-x^{2}+x^{4}}$ 在 $\mathbb{R}$ 上有界，并给出上确界。

**教师证明**　令 $t=x^2\in[0,+\infty)$，则

$$
\frac{1+x^2}{1-x^2+x^4}=\frac{1+t}{1-t+t^2}=g(t).
$$

由于 $1-t+t^2=(t-1)^2+t>0$，$g$ 在 $[0,+\infty)$ 上连续。又 $\lim_{t\to+\infty}g(t)=0$，故存在 $t_0>0$，当 $t>t_0$ 时 $g(t)<1$。在 $[0,t_0]$ 上，$g$ 有最大值 $M>0$。取 $L=\max\{1,M\}$，则对一切 $t\ge0$ 都有 $0<g(t)\le L$，原函数在 $\mathbb R$ 上有界。

为求上确界，将分母写成关于 $t+1$ 的二次式：

$$
\frac{t+1}{t^2-t+1}=\frac{t+1}{(t+1)^2-3(t+1)+3}.
$$

> **补充说明**　教师稿下一行左端写作 $\frac{t^2-t+1}{t+1}$。右端带有 $-1$ 次幂，代入 $t=1$ 时右端为 $2$，左端却为 $\dfrac{1}{2}$。沿用上一行的分式，推导如下。

$$
\begin{aligned}
\frac{t+1}{t^2-t+1}
&=\left(t+1+\frac3{t+1}-3\right)^{-1}\\
&\le\left(2\sqrt{(t+1)\cdot\frac3{t+1}}-3\right)^{-1}\\
&=(2\sqrt3-3)^{-1}=1+\frac{2\sqrt3}{3}.
\end{aligned}
$$

当 $t=\sqrt3-1$ 时等号成立，故 $1+\frac{2\sqrt3}{3}$ 是能取到的最大值，也是上确界。

## 四、（20 分）

<!-- homework-topic: $e^{\alpha x^{2}}$ 的一致连续性 -->

**原题**：设 $\alpha$ 是实数，请讨论 $f(x)=e^{\alpha x^{2}}$ 在定义域上的一致连续性。

**教师证明**　$f$ 的定义域为 $\mathbb R$，且在 $\mathbb R$ 上连续。

当 $\alpha=0$ 时，$f(x)\equiv1$ 是常值函数，从而一致连续。

当 $\alpha<0$ 时，$\lim_{x\to+\infty}f(x)=\lim_{x\to-\infty}f(x)=0$。结合 $f$ 在 $\mathbb R$ 上连续，知 $f$ 在 $\mathbb R$ 上一致连续。

当 $\alpha>0$ 时，取 $\varepsilon_0=1$。对任意 $\delta>0$，取充分大的 $n\in\mathbb N$，使

$$
\frac1{\sqrt{n+1}+\sqrt n}<\delta,\qquad e^{\alpha n}>\frac1{e^\alpha-1}.
$$

令 $x_n=\sqrt n$，$y_n=\sqrt{n+1}$，则

$$
|x_n-y_n|<\delta,\qquad |f(x_n)-f(y_n)|=(e^\alpha-1)e^{\alpha n}>1=\varepsilon_0.
$$

故 $\alpha>0$ 时 $f$ 在 $\mathbb R$ 上不一致连续。

> **理解关键**　让两个自变量的平方相差 $1$，就能让函数值之比固定为 $e^\alpha$，而自变量间距随 $n$ 增大趋于零。

![课堂测验 1 填空第 5 题极限函数与第四题 e^(αx²) 一致连续性图解：左栏绘制 fₙ(x)=nx/(1+nx²) 随 n=4,25,100 逐点逼近 1/x（x=0 恒 0）形成无穷间断点；右栏对比 α<0（两端归零一致连续）、α=0（常值 1）与 α>0（xₙ=√n、yₙ=√(n+1) 间距趋零但纵差爆炸）](/images/math-ma-lectures/34-quiz01-limit-func-and-exp.svg)

*图：左栏观察连续函数列如何在原点撕裂出无穷间断点；右栏按 α 符号分三支，直观理解第四题为何专门挑平方差为 1 的点列来否定 α>0 时的一致连续性。*

## 五、（20 分）

<!-- homework-topic: 递推数列的敛散性 -->

**原题**：设数列 $\{b_n\}$ 由 $b_1$ 和 $b_{n+1}=1+\dfrac{1}{b_n}\ (n\in\mathbb{N}^{+})$ 生成，讨论 $\{b_n\}$ 的敛散性，若收敛则求出其极限。

**教师解答（$b_1=1$）**　教师答案给定 $b_1=1$，原卷未写明初值。先按教师答案求解。

若 $\{b_n\}$ 有极限 $b$，则 $b^2-b-1=0$，两根为 $\dfrac{1\pm\sqrt5}{2}$。数列各项非负，故唯一可能的极限是黄金分割比 $b=\dfrac{1+\sqrt5}{2}\approx1.618$。

由归纳法易见 $b_n\ge1$。因 $b\ge1.5$，有 $\dfrac{1}{b_nb}\le2/3$。又 $b=1+\dfrac{1}{b}$，将递推式与这个等式相减：

$$
\begin{aligned}
|b_{n+1}-b|&=\left|1+\frac1{b_n}-\left(1+\frac1b\right)\right|
=\frac{|b_n-b|}{b_nb}\\
&\le q|b_n-b|\le q^2|b_{n-1}-b|\le\cdots\le q^n|b_1-b|.
\end{aligned}
$$

> **补充说明**　原稿记 $q=\dfrac{1}{b_nb}\le2/3$。为使每步都能使用同一个常数，上式统一取 $q=\dfrac{2}{3}$。

即 $|b_n-b|\le q^{n-1}|b_1-b|$（1）。令 $n\to\infty$，得到 $|b_n-b|\to0$，故 $b_n\to b$。

**教师另解**　注意 $b_{n+2}=2-\frac1{1+b_n}\le2$，故 $0\le b_n\le2$。因为

$$
b_{n+2}-b_n=1-\frac1{1+b_n}-1+\frac1{1+b_{n-2}}
=\frac{b_n-b_{n-2}}{(1+b_n)(1+b_{n-2})},
$$

所以 $b_{n+2}-b_n$ 与 $b_n-b_{n-2}$ 同号。由 $b_1=1,b_2=2,b_3=1.5,b_4=1.666\ldots$，知奇数项单调增加有上界，偶数项单调减少有下界，故都收敛，进而得到数列的极限为 $b$。

> **补充说明**　奇、偶子列的极限各自满足 $u=2-\dfrac{1}{1+u}$，即 $u^2-u-1=0$。两者都为正，只能取同一正根。

**教师注 1　压缩序列与 Cauchy 列**　由递推式，

$$
|b_{n+1}-b_n|=\left|1+\frac1{b_n}-1-\frac1{b_{n-1}}\right|
=\frac1{b_nb_{n-1}}|b_n-b_{n-1}|.
$$

又 $b_nb_{n-1}=(1+\dfrac{1}{b_{n-1}})b_{n-1}=1+b_{n-1}>\dfrac{3}{2}$，故

$$
|b_{n+1}-b_n|\le\frac23|b_n-b_{n-1}|.\tag{2}
$$

满足（2）的序列称为压缩序列。令 $q=\dfrac{2}{3}$，则 $|b_{n+1}-b_n|\le q^{n-1}|b_2-b_1|$。对任意正整数 $m,n$，

$$
\begin{aligned}
|b_{n+m}-b_n|
&\le |b_{n+m}-b_{n+m-1}|+\cdots+|b_{n+1}-b_n|\\
&\le(q^{n+m-2}+q^{n+m-3}+\cdots+q^{n-1})|b_2-b_1|\\
&\le q^{n-1}(1+q+q^2+\cdots)|b_2-b_1|\\
&=\frac{q^{n-1}}{1-q}|b_2-b_1|\longrightarrow0\quad(n\to\infty).
\end{aligned}
$$

所以 $\{b_n\}$ 是 Cauchy 列，从而有极限。

**教师注 2　Fibonacci 数列**　设 $F_1=F_2=1$，$F_{n+2}=F_{n+1}+F_n$（$n\in\mathbb N^+$），则

$$
\frac{F_{n+1}}{F_n}=\frac{F_n+F_{n-1}}{F_n}=1+\frac1{\frac{F_n}{F_{n-1}}}.
$$

由上例可知 $\displaystyle\lim_{n\to\infty}\frac{F_{n+1}}{F_n}=\frac{\sqrt5+1}{2}$。

**原卷未限定初值时**

> **补充解答**
>
> 设 $T(x)=1+\dfrac1x$。先判定递推能否一直进行，再利用两个不动点求极限。
>
> **递推中途停止的初值。** 某项为 $0$ 时，下一项无定义。若要从 $0$ 倒推，就解 $T(x)=y$，得 $x=\dfrac{1}{y-1}$。从 $0$ 反推，依次得到 $-1,-\dfrac12,-\dfrac23,\ldots$。令 Fibonacci 数列满足 $F_0=0$、$F_1=1$、$F_{k+1}=F_k+F_{k-1}$（$k\ge1$）。因为
>
> $$
> T\!\left(-\frac{F_{k-1}}{F_k}\right)
> =-\frac{F_{k-2}}{F_{k-1}}\qquad(k\ge2),
> $$
>
> 所以从 $b_1=-\dfrac{F_{k-1}}{F_k}$ 出发，恰在第 $k$ 项到达零。每次反推的前一项唯一，因此这些初值覆盖所有中途到零的情形。
>
> **递推始终有定义时的极限。** 解 $x=T(x)$，得到两个不动点
>
> $$
> \alpha=\frac{1+\sqrt5}{2},\qquad
> \beta=\frac{1-\sqrt5}{2}.
> $$
>
> 若 $b_1=\beta$，则每项都为 $\beta$。否则，因为 $T(x)=\beta$ 的唯一解是 $x=\beta$，所有 $b_n$ 均与 $\beta$ 不同。递推式满足
>
> $$
> T(x)-\alpha=\frac{\beta(x-\alpha)}{x},\qquad
> T(x)-\beta=\frac{\alpha(x-\beta)}{x}.
> $$
>
> 这里用了 $\alpha+\beta=1$、$\alpha\beta=-1$。两式相除可以消去共同的分母 $x$，把递推化为等比关系。令 $r_n=\dfrac{b_n-\alpha}{b_n-\beta}$，则
>
> $$
> r_{n+1}=\frac{\beta}{\alpha}r_n,\qquad
> r_n=\left(\frac{\beta}{\alpha}\right)^{n-1}r_1\longrightarrow0,
> $$
>
> 因为 $|\dfrac{\beta}{\alpha}|<1$。由 $b_n=\dfrac{\alpha-\beta r_n}{1-r_n}$，得到 $b_n\to\alpha$。
>
> **结论**
>
> - $b_1\in\left\{-\dfrac{F_{k-1}}{F_k}:k\ge1\right\}$ 时，递推到达零后中断。
> - $b_1=\dfrac{1-\sqrt5}{2}$ 时，数列为常数列，极限为该初值。
> - 其余实数初值都给出收敛数列，极限为 $\dfrac{1+\sqrt5}{2}$。

![递推数列 bₙ₊₁=1+1/bₙ 全实数初值动力系统图：左栏绘制 T(x)=1+1/x 与 y=x 交于吸引不动点 α=(1+√5)/2 与排斥不动点 β=(1−√5)/2，并画出 b₁=1 的交错螺旋蛛网收敛过程；右栏在实数轴上标出中断奇点 −Fₖ₋₁/Fₖ 聚向 β 以及全体实数初值的三类命运](/images/math-ma-lectures/34-quiz01-golden-recursion.svg)

*图：左栏顺着红线螺旋看奇子列递增、偶子列递减如何交替夹向黄金分割比 α；右栏对照数轴一眼看清为何仅在可数个负 Fibonacci 比值处中断、在 β 处停留，其余实数初值一律奔向 α。*
