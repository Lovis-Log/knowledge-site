---
slug: "34-classroom-quiz-01"
title: "课堂测验 1（极限与连续）"
summary: "课堂测验 1 与《课堂测验 2 解答》共用的五道填空与四道解答题，含递推数列所有实数初值的分类。"
updatedAt: "2026-12-29"
content_type: "reference"
group: "homework"
displayNumber: "测验 1"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "2026级工科数学分析（一）课堂测验-1.pdf", "url": "https://drive.google.com/file/d/1zTUK6mmb1l3SL2ZR_QFHFKrumt4juHjH/view?usp=drivesdk"}, {"kind": "article", "title": "2026级工科数学分析（一）课堂测验-1解答.pdf", "url": "https://drive.google.com/file/d/1tc-25wjW0sQ5kvoF2Ge9m-IoQrObegn2/view?usp=drivesdk"}, {"kind": "article", "title": "31课堂测验2解答.pdf", "url": "https://drive.google.com/file/d/1bCbFHRkjPiqfcnGeGTGneAMD-jIadf7t/view"}, {"kind": "article", "title": "习题选讲.pdf", "url": "https://drive.google.com/file/d/1p-fJDMjb-kOEBqgEi1FtpioGZIRIcuJ4/view"}]
---

华南理工大学本科生阶段考试《工科数学分析（一）》2026—2027 学年第一学期「极限与连续」试卷。考试形式为闭卷，答案写在答题纸上；共 5 个大题，满分 100 分，考试时间 90 分钟。

《课堂测验 2 解答》与本卷题目相同，合并列在来源中。填空题附推导，第五题分别讨论参考答案指定的初值和原卷未限定的初值。

## 一、填空题（共 5 小题，每小题 6 分，共 30 分）

### 第 1 题（6 分）函数极限的 $\varepsilon$–$\delta$ 定义

**原题**：写出函数极限 $\lim_{x\to x_0}f(x)=A$ 的 $\varepsilon-\delta$ 定义。

**解答**　对任意 $\varepsilon>0$，存在 $\delta>0$，使得当 $0<|x-x_0|<\delta$ 时，$|f(x)-A|<\varepsilon$。

### 第 2 题（6 分）$1^{\infty}$ 型幂指函数极限

**原题**：$\displaystyle\lim_{x\to0}\left(\sqrt{1+x\sin x}\right)^{\dfrac{1}{1-\cos x}}=\underline{\qquad}$。

**解答**　$e$。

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

**原题**：设 $[x]$ 表示不超过 $x$ 的最大整数部分，求 $\displaystyle\lim_{x\to0}x\left[\dfrac{1}{x}\right]=\underline{\qquad}$。

**解答**　$1$。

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

> **易错点**　同乘负数会改变大小方向：对任意实数 $u<v$ 和 $x<0$，都有 $ux>vx$。本题中不等式两端均乘以 $x<0$，原先靠近 $0$ 的严格左端与右端同时反向，才得到 $1\le x\left[\dfrac1x\right]<1-x$；若漏掉反向，就会把 $x<0$ 一侧的夹逼界写反，导致无法夹向 $1$。

### 第 4 题（6 分）阶乘型裂项

**原题**：$\displaystyle\lim_{n\to\infty}\left[\dfrac{1}{2!}+\dfrac{2}{3!}+\cdots+\dfrac{n}{(n+1)!}\right]=\underline{\qquad}$。

**解答**　$1$。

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

**解答**　无穷间断点。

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

**原题**：求极限 $\displaystyle\lim_{x\to1}\left[\dfrac{\dfrac1m}{1-x^{\dfrac1m}}-\dfrac{\dfrac1n}{1-x^{\dfrac1n}}\right]$。

**解答**

记 $S_k(x)=1+x^{\dfrac{1}{k}}+x^{\dfrac{2}{k}}+\cdots+x^{\dfrac{k-1}{k}}$，则 $x^{\dfrac{1}{k}}-1=\dfrac{x-1}{S_k(x)}$。于是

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

> **补充解答**
>
> $x\to1$ 时两个分式各自都趋于无穷，属于"$\infty-\infty$"。用 $t=\ln x$ 换元，幂 $x^{\dfrac{1}{m}}$ 变成 $e^{t/m}$，指数上的参数就可以直接展开；并且能立刻看出两式的**主项完全相同、正好抵消**，因此必须展开到二阶而不能只留一阶。
>
> 先准备一个展开式。由 $1-e^{u}=-u-\dfrac{u^{2}}{2}+O(u^{3})$，
>
> $$
> \frac{1}{1-e^{u}}=-\frac1u\cdot\frac{1}{1+\frac u2+O(u^{2})}=-\frac1u\left(1-\frac u2+O(u^{2})\right)=-\frac1u+\frac12+O(u),\qquad u\to0 .
> $$
>
> 令 $x=e^{t}$，则 $x\to1$ 等价于 $t\to0$，且 $x^{\dfrac{1}{m}}=e^{t/m}$、$x^{\dfrac{1}{n}}=e^{t/n}$。代入上式（取 $u=t/m$ 与 $u=t/n$）：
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
> （用 $y=x^{\dfrac{1}{mn}}$ 把两个根式统一成 $y^{n}$、$y^{m}$ 再作二项展开，本质是同一个计算；上面这版少一次复合展开，出错更少。若改用洛必达，需注意通分后分子在 $x=1$ 处是**二阶**零点，一阶项正好抵消，因此要连用两次洛必达法则。）

> **理解关键**　$S_n(1)=n$、$S_m(1)=m$，减去这两个常数后，分子中的常数项恰好抵消。每项都能用 $\lim_{x\to1}(x^a-1)/(x-1)=a$ 求极限。

## 三、（20 分）

<!-- homework-topic: 有界性与上确界 -->

**原题**：证明 $\dfrac{1+x^{2}}{1-x^{2}+x^{4}}$ 在 $\mathbb{R}$ 上有界，并给出上确界。

**证明**

令 $t=x^2\in[0,+\infty)$，则

$$
\frac{1+x^2}{1-x^2+x^4}=\frac{1+t}{1-t+t^2}=g(t).
$$

由于 $1-t+t^2=(t-1)^2+t>0$，$g$ 在 $[0,+\infty)$ 上连续。又 $\lim_{t\to+\infty}g(t)=0$，故存在 $t_0>0$，当 $t>t_0$ 时 $g(t)<1$。在 $[0,t_0]$ 上，$g$ 有最大值 $M>0$。取 $L=\max\{1,M\}$，则对一切 $t\ge0$ 都有 $0<g(t)\le L$，原函数在 $\mathbb R$ 上有界。

为求上确界，将分母写成关于 $t+1$ 的二次式：

$$
\frac{t+1}{t^2-t+1}=\frac{t+1}{(t+1)^2-3(t+1)+3}.
$$

因为 $t+1>0$，所以

$$
\begin{aligned}
\frac{t+1}{t^2-t+1}
&=\left(t+1+\frac3{t+1}-3\right)^{-1}\\
&\le\left(2\sqrt{(t+1)\cdot\frac3{t+1}}-3\right)^{-1}\\
&=(2\sqrt3-3)^{-1}=1+\frac{2\sqrt3}{3}.
\end{aligned}
$$

当 $t=\sqrt3-1\ge0$ 时等号成立，故 $1+\dfrac{2\sqrt3}{3}$ 是能取到的最大值，也是上确界。对应 $x=\pm\sqrt{\sqrt3-1}$。

> **易错点**　用均值不等式先估计的是 $\dfrac{t^2-t+1}{t+1}$ 的下界。这个下界为正，取倒数时不等号反向，才能给出原函数的上界。

## 四、（20 分）

<!-- homework-topic: $e^{\alpha x^{2}}$ 的一致连续性 -->

**原题**：设 $\alpha$ 是实数，请讨论 $f(x)=e^{\alpha x^{2}}$ 在定义域上的一致连续性。

**证明**

$f$ 的定义域为 $\mathbb R$，且在 $\mathbb R$ 上连续。下面按 $\alpha$ 的符号完整讨论。

**（1）$\alpha=0$。** 此时 $f(x)\equiv1$ 是常值函数，从而在 $\mathbb R$ 上一致连续。

**（2）$\alpha<0$。** 令 $\gamma=-\alpha>0$，则
$$
\lim_{x\to+\infty}e^{\alpha x^2}=0,\qquad
\lim_{x\to-\infty}e^{\alpha x^2}=0.
$$
任给 $\varepsilon>0$，存在 $A>0$，使 $|x|>A$ 时 $|f(x)|<\dfrac{\varepsilon}{2}$。又 $f$ 在闭区间 $[-A-1,A+1]$ 上连续，因而一致连续，存在 $\delta_1>0$，使该区间内任意两点距离小于 $\delta_1$ 时函数值之差的绝对值小于 $\varepsilon$。取 $\delta=\min\{1,\delta_1\}$。对任意 $x,y\in\mathbb R$ 且 $|x-y|<\delta$：

- 若 $|x|>A$ 且 $|y|>A$，则 $|f(x)-f(y)|\le|f(x)|+|f(y)|<\varepsilon$；
- 否则至少有一个落在 $[-A,A]$ 内，另一个必落在 $[-A-1,A+1]$ 内，由该区间上的一致连续性得 $|f(x)-f(y)|<\varepsilon$。

故 $\alpha<0$ 时 $f$ 在 $\mathbb R$ 上一致连续。

**（3）$\alpha>0$。** 取 $\varepsilon_0=1$。对任意 $\delta>0$，因为
$$
\sqrt{n+1}-\sqrt n=\frac1{\sqrt{n+1}+\sqrt n}\to0,\qquad
e^{\alpha n}\to+\infty,
$$
可取充分大的正整数 $n$，使
$$
\frac1{\sqrt{n+1}+\sqrt n}<\delta,\qquad e^{\alpha n}>\frac1{e^\alpha-1}.
$$
令 $x_n=\sqrt n$，$y_n=\sqrt{n+1}$，则
$$
|x_n-y_n|=\sqrt{n+1}-\sqrt n<\delta,
$$
但
$$
|f(x_n)-f(y_n)|=e^{\alpha(n+1)}-e^{\alpha n}
=(e^\alpha-1)e^{\alpha n}>1=\varepsilon_0.
$$
这说明存在固定的 $\varepsilon_0=1$，对任意 $\delta>0$ 都能找到距离小于 $\delta$ 的两点，其函数值之差不小于 $\varepsilon_0$，故 $\alpha>0$ 时 $f$ 在 $\mathbb R$ 上不一致连续。

> **理解关键**　让两个自变量的平方相差 $1$，函数值之比就固定为 $e^\alpha$，而自变量间距 $\sqrt{n+1}-\sqrt n$ 随 $n$ 增大趋于零；这正是用点列否定一致连续的标准方式。

![课堂测验 1 填空第 5 题极限函数与第四题 e^(αx²) 一致连续性图解：左栏绘制 fₙ(x)=nx/(1+nx²) 随 n=4,25,100 逐点逼近 1/x（x=0 恒 0）形成无穷间断点；右栏对比 α<0（两端归零一致连续）、α=0（常值 1）与 α>0（xₙ=√n、yₙ=√(n+1) 间距趋零但纵差爆炸）](/images/math-ma-lectures/34-quiz01-limit-func-and-exp.svg)

*图：左栏观察连续函数列如何在原点撕裂出无穷间断点；右栏按 α 符号分三支，直观理解第四题为何专门挑平方差为 1 的点列来否定 α>0 时的一致连续性。*

## 五、（20 分）

<!-- homework-topic: 递推数列的敛散性 -->

**原题**：设数列 $\{b_n\}$ 由 $b_1$ 和 $b_{n+1}=1+\dfrac{1}{b_n}\ (n\in\mathbb{N}^{+})$ 生成，讨论 $\{b_n\}$ 的敛散性，若收敛则求出其极限。

**解答**（参考答案：$b_1=1$）

参考答案取 $b_1=1$，原卷没有写初值。先按这一初值求解。

若 $\{b_n\}$ 有极限 $b$，则令 $n\to\infty$ 得 $b=1+\dfrac1b$，即 $b^2-b-1=0$，两根为 $\dfrac{1\pm\sqrt5}{2}$。由归纳法可知各项均不小于 $1$，所以极限若存在必不小于 $1$，唯一可能的极限是黄金分割比 $b=\dfrac{1+\sqrt5}{2}\approx1.618$。

由 $b_n\ge1$ 及 $b\ge1.5$，得 $b_nb\ge\dfrac32$，故 $\dfrac1{b_nb}\le\dfrac23$。又 $b=1+\dfrac1b$，将递推式与这个等式相减：

$$
\begin{aligned}
|b_{n+1}-b|
&=\left|1+\frac1{b_n}-\left(1+\frac1b\right)\right|
=\frac{|b_n-b|}{b_nb}\\
&\le \frac23|b_n-b|
\le\left(\frac23\right)^2|b_{n-1}-b|
\le\cdots\le\left(\frac23\right)^n|b_1-b|.
\end{aligned}
$$

因此对 $n\ge1$ 有 $|b_n-b|\le\left(\dfrac23\right)^{n-1}|b_1-b|$。令 $n\to\infty$，右端趋零，故 $b_n\to b$。

**另解**（$b_1=1$）

注意 $b_{n+2}=1+\dfrac1{1+\dfrac1{b_n}}=2-\dfrac1{1+b_n}\le2$，结合 $b_1=1,b_2=2$ 可知 $0\le b_n\le2$。又

$$
b_{n+2}-b_n=1-\frac1{1+b_n}-1+\frac1{1+b_{n-2}}
=\frac{b_n-b_{n-2}}{(1+b_n)(1+b_{n-2})},
$$

所以 $b_{n+2}-b_n$ 与 $b_n-b_{n-2}$ 同号。由 $b_1=1,b_2=2,b_3=1.5,b_4=1.666\ldots$，知奇数项单调增加且有上界，偶数项单调减少且有下界，故两个子列都收敛。

奇、偶子列的极限都满足 $u=2-\dfrac1{1+u}$，即 $u^2-u-1=0$。两者均为正，只能取同一正根 $\alpha=\dfrac{1+\sqrt5}{2}$，所以原数列也收敛于 $\alpha$。

**原卷未限定初值时**

> **补充解答**
>
> 设 $T(x)=1+\dfrac1x$（$x\ne0$）。原卷只写 $b_1$ 而未限定其符号或取值，因此必须对一切实数 $b_1$ 分类，并把“递推中途中断”和“无限数列发散”分开。
>
> **（一）递推中途中断的初值。** 某项为 $0$ 时，下一项 $1+\dfrac1{b_n}$ 无定义。若某项为零，由逆推式
>
> $$
> T(x)=y\iff x=\frac1{y-1}\qquad(y\ne1)
> $$
>
> 可见前一项唯一确定。从 $0$ 逆推依次得到 $-1,-\dfrac12,-\dfrac23,\ldots$。令 Fibonacci 数列满足 $F_0=0$、$F_1=1$、$F_{k+1}=F_k+F_{k-1}$（$k\ge1$），则
>
> $$
> T\!\left(-\frac{F_{k-1}}{F_k}\right)
> =-\frac{F_{k-2}}{F_{k-1}}\qquad(k\ge2).
> $$
>
> 因此从 $b_1=-\dfrac{F_{k-1}}{F_k}$ 出发，第 $k$ 项恰为 $0$。此时递推只能进行到第 $k$ 项，下一步因分母为零而停止；这属于“递推无定义/中断”，不是无限数列发散。反过来，任何中途到零的初值由逆推唯一性都必为这种形式。
>
> **（二）常数列。** 解 $x=T(x)$ 得两个不动点
>
> $$
> \alpha=\frac{1+\sqrt5}{2},\qquad
> \beta=\frac{1-\sqrt5}{2}.
> $$
>
> 若 $b_1=\beta$，则每一项都等于 $\beta$，数列收敛于 $\beta$。
>
> **（三）其余无限延续的初值。** 设 $b_1$ 既不在上述中断初值集合中，也不等于 $\beta$。若某个 $b_j=0$，按逆推唯一性会推出 $b_1$ 属于中断初值集合，矛盾；故所有项都不为零，递推可无限进行。又若某个 $b_j=\beta$，由 $T(x)=\beta$ 的唯一解 $x=\beta$ 逐步逆推，会得到 $b_1=\beta$，同样矛盾，所以所有 $b_n\ne\beta$。
>
> 递推式满足
>
> $$
> T(x)-\alpha=\frac{\beta(x-\alpha)}{x},\qquad
> T(x)-\beta=\frac{\alpha(x-\beta)}{x}.
> $$
>
> 这里用了 $\alpha+\beta=1$、$\alpha\beta=-1$。令
>
> $$
> r_n=\frac{b_n-\alpha}{b_n-\beta},
> $$
>
> 则分母不为零，且两式相除得
>
> $$
> r_{n+1}=\frac{\beta}{\alpha}r_n,\qquad
> r_n=\left(\frac{\beta}{\alpha}\right)^{n-1}r_1.
> $$
>
> 因为
>
> $$
> \left|\frac{\beta}{\alpha}\right|
> =\left|\frac{1-\sqrt5}{1+\sqrt5}\right|
> =\frac{3-\sqrt5}{2}<1,
> $$
>
> 所以 $r_n\to0$。由
>
> $$
> b_n=\frac{\alpha-\beta r_n}{1-r_n}
> $$
>
> 及 $1-r_n\ne0$，得到 $b_n\to\alpha=\dfrac{1+\sqrt5}{2}$。
>
> **（四）是否存在无限发散情形。** 以上三类覆盖全部实数初值：初值属于 $\left\{-\dfrac{F_{k-1}}{F_k}:k\ge1\right\}$ 时有限步后中断；初值为 $\beta$ 时恒为常数列；其余实数初值都给出收敛于 $\alpha$ 的无限数列。因此本题不存在“无限延续却发散”的实数初值；“中断”和“发散”不能混为一谈。
>
> **结论**
>
> - $b_1\in\left\{-\dfrac{F_{k-1}}{F_k}:k\ge1\right\}$ 时，递推到达零后中断，不能继续定义下一项。
> - $b_1=\dfrac{1-\sqrt5}{2}$ 时，数列为常数列，极限为该初值。
> - 其余实数初值都给出收敛数列，极限为 $\dfrac{1+\sqrt5}{2}$；这些初值中没有无限发散的情形。

> **补充说明**（压缩序列与 Cauchy 列）　在 $b_1=1$ 的情形，由递推式
>
> $$
> |b_{n+1}-b_n|
> =\frac{|b_n-b_{n-1}|}{b_nb_{n-1}},
> \qquad
> b_nb_{n-1}=1+b_{n-1}>\frac32,
> $$
>
> 得 $|b_{n+1}-b_n|\le\dfrac23|b_n-b_{n-1}|$。令 $q=\dfrac23$，则 $|b_{n+1}-b_n|\le q^{n-1}|b_2-b_1|$。对 $m,n\ge1$ 沿着区间累加可得
>
> $$
> |b_{n+m}-b_n|\le\frac{q^{n-1}}{1-q}|b_2-b_1|\longrightarrow0,
> $$
>
> 故 $\{b_n\}$ 是 Cauchy 列，从而收敛。这一路线不需要先猜出极限值。

> **理解关键**　当 $b_1=1$ 时，$b_n=\dfrac{F_{n+1}}{F_n}$。因为相邻斐波那契数之比满足同一个递推式且初值相同，归纳即可得到这个表达式。

![递推数列 bₙ₊₁=1+1/bₙ 全实数初值动力系统图：左栏绘制 T(x)=1+1/x 与 y=x 交于吸引不动点 α=(1+√5)/2 与排斥不动点 β=(1−√5)/2，并画出 b₁=1 的交错螺旋蛛网收敛过程；右栏在实数轴上标出中断奇点 −Fₖ₋₁/Fₖ 聚向 β 以及全体实数初值的三类命运](/images/math-ma-lectures/34-quiz01-golden-recursion.svg)

*图：左栏顺着红线螺旋看奇子列递增、偶子列递减如何交替夹向黄金分割比 α；右栏对照数轴一眼看清为何仅在可数个负 Fibonacci 比值处中断、在 β 处停留，其余实数初值一律奔向 α。*

## 总结

一致连续要求“同一个 $\delta$ 对定义域内所有 $x$ 都有效”：先写出 $|f(x)-f(y)|$ 的全局估计，或把无穷区间拆成有限闭区间与两端小值区；否定一致连续则要构造一条点列，使 $|x_n-y_n|\to0$ 而 $|f(x_n)-f(y_n)|$ 始终不小于某个正的 $\varepsilon_0$。有界性与上确界要分别证明“是界”和“最小上界”，最值存在后还要检查等号条件。递推数列先检查分母和定义域：分母可能为零时要先找出所有导致中断的初值；求极限前先由不动点方程筛选候选值，再用压缩估计或单调有界证明收敛。遇到含参数的递推或函数，不能擅自假设参数为正；分类讨论必须覆盖全部可能情形。
