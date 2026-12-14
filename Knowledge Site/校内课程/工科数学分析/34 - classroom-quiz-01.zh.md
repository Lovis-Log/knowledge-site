---
slug: "34-classroom-quiz-01"
title: "课堂测验 1（极限与连续）"
summary: "五道填空与四道解答题，含递推数列所有实数初值的分类。"
updatedAt: "2026-12-14"
content_type: "reference"
group: "homework"
displayNumber: "测验 1"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "2026级工科数学分析（一）课堂测验-1.pdf", "url": "https://drive.google.com/file/d/1zTUK6mmb1l3SL2ZR_QFHFKrumt4juHjH/view?usp=drivesdk"}]
---

华南理工大学本科生阶段考试《工科数学分析（一）》2026—2027 学年第一学期「极限与连续」试卷。考试形式为闭卷，答案写在答题纸上；共 5 个大题，满分 100 分，考试时间 90 分钟。

本卷解析均为补充解答。

## 一、填空题（共 5 小题，每小题 6 分，共 30 分）

### 第 1 题（6 分）函数极限的 $\varepsilon$–$\delta$ 定义

**原题**：写出函数极限 $\lim_{x\to x_0}f(x)=A$ 的 $\varepsilon-\delta$ 定义。

> **补充解答**
>
> $$
> \forall\varepsilon>0,\ \exists\delta>0,\ \forall x:\quad 0<|x-x_0|<\delta\ \Longrightarrow\ |f(x)-A|<\varepsilon .
> $$
>
> 写法上有三个必须落实的点：$\delta$ 是依赖于 $\varepsilon$ 的量，通常记作 $\delta(\varepsilon)$；不等式左端必须写 $0<|x-x_0|$，即取去心邻域，函数在 $x_0$ 处取什么值、甚至有没有定义都不影响极限；"$\exists\delta$" 要写在 "$\forall x$" 之前，即 $\delta$ 先于 $x$ 选定，不能随 $x$ 变动。

### 第 2 题（6 分）$1^{\infty}$ 型幂指函数极限

**原题**：$\displaystyle\lim_{x\to0}\left(\sqrt{1+x\sin x}\right)^{\frac{1}{1-\cos x}}=\underline{\qquad}$。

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
> \ln y\sim\frac{1}{x^{2}/2}\cdot\frac12\cdot x^{2}=1,
> $$
>
> 于是 $\lim\limits_{x\to0}y=e^{1}=e$。
>
> **答案**：$e$。

### 第 3 题（6 分）取整函数与两侧夹逼

**原题**：设 $[x]$ 表示不超过 $x$ 的最大整数部分，求 $\displaystyle\lim_{x\to0}x\left[\frac{1}{x}\right]=\underline{\qquad}$。

> **易错点**：同乘 $x<0$ 时，不等号要反向。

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
>
> **答案**：$1$。

### 第 4 题（6 分）阶乘型裂项

**原题**：$\displaystyle\lim_{n\to\infty}\left[\frac{1}{2!}+\frac{2}{3!}+\cdots+\frac{n}{(n+1)!}\right]=\underline{\qquad}$。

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
>
> **答案**：$1$。

### 第 5 题（6 分）先求极限函数，再判间断点类型

**原题**：设 $f(x)=\lim\limits_{n\to\infty}\dfrac{nx}{1+nx^{2}}$，则 $f(x)$ 的间断点类型是 $\underline{\qquad}$。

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
>
> **答案**：$x=0$ 为无穷间断点（第二类间断点）。

## 二、（10 分）

<!-- homework-topic: 两个发散项相减的极限 -->

**原题**：求极限 $\displaystyle\lim_{x\to1}\left[\frac{\frac1m}{1-x^{\frac1m}}-\frac{\frac1n}{1-x^{\frac1n}}\right]$。

> **补充解答**
>
> $x\to1$ 时两个分式各自都趋于无穷，属于"$\infty-\infty$"。用 $t=\ln x$ 换元，幂 $x^{1/m}$ 变成 $e^{t/m}$，指数上的参数就可以直接展开；并且能立刻看出两式的**主项完全相同、正好抵消**，因此必须展开到二阶而不能只留一阶。
>
> 先准备一个展开式。由 $1-e^{u}=-u-\dfrac{u^{2}}{2}+O(u^{3})$，
>
> $$
> \frac{1}{1-e^{u}}=-\frac1u\cdot\frac{1}{1+\frac u2+O(u^{2})}=-\frac1u\left(1-\frac u2+O(u^{2})\right)=-\frac1u+\frac12+O(u),\qquad u\to0 .
> $$
>
> 令 $x=e^{t}$，则 $x\to1$ 等价于 $t\to0$，且 $x^{1/m}=e^{t/m}$、$x^{1/n}=e^{t/n}$。代入上式（取 $u=t/m$ 与 $u=t/n$）：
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

> **补充解答**
>
> 要证"有界并给出上确界"，分两步走最稳：先证明有界（连续 + 无穷远处趋于 $0$，中间用紧集上的最值定理），再求上确界（求导定单调）。函数只含 $x^{2}$，令 $t=x^{2}$ 可把问题降成一元有理函数在 $[0,+\infty)$ 上的最值；又因 $f$ 是偶函数，只需看 $x\ge0$。
>
> **第一步：分母恒正、化为一元函数。**
>
> $$
> 1-x^{2}+x^{4}=\left(x^{2}-\frac12\right)^{2}+\frac34\ge\frac34>0,
> $$
>
> 故 $f$ 在 $\mathbb{R}$ 上连续。令 $t=x^{2}\ge0$，
>
> $$
> f(x)=g(t)=\frac{1+t}{1-t+t^{2}},\qquad t\ge0,
> $$
>
> 且 $f(-x)=f(x)$，$f$ 为偶函数。
>
> **第二步：有界性。**
>
> 由 $\lim\limits_{t\to+\infty}g(t)=0$，取 $T>1$，使 $t>T$ 时 $0<g(t)<1$。在闭区间 $[0,T]$ 上 $g$ 连续，由最值定理存在最大值 $M$。于是对一切 $t\ge0$ 有
>
> $$
> 0<g(t)\le\max\{1,M\},
> $$
>
> 又 $f$ 为偶函数，故 $f$ 在 $\mathbb{R}$ 上有界（且恒正）。
>
> **第三步：上确界。**
>
> $$
> g'(t)=\frac{(1-t+t^{2})-(1+t)(2t-1)}{(1-t+t^{2})^{2}}=\frac{2-2t-t^{2}}{(1-t+t^{2})^{2}} .
> $$
>
> 分子 $2-2t-t^{2}=0$ 的正根为 $t_0=\sqrt3-1$。当 $0\le t<t_0$ 时 $g'(t)>0$，$g$ 递增；当 $t>t_0$ 时 $g'(t)<0$，$g$ 递减，故 $t_0$ 是 $[0,+\infty)$ 上的最大值点。
>
> $$
> g(t_0)=\frac{1+\sqrt3-1}{1-(\sqrt3-1)+(\sqrt3-1)^{2}}=\frac{\sqrt3}{6-3\sqrt3}=\frac{\sqrt3\,(2+\sqrt3)}{3(2-\sqrt3)(2+\sqrt3)}=\frac{3+2\sqrt3}{3}.
> $$
>
> 又 $g(0)=1<\dfrac{3+2\sqrt3}{3}\approx2.155$，故上确界即为最大值：
>
> $$
> \sup_{\mathbb{R}}f=\frac{3+2\sqrt3}{3},
> $$
>
> 在 $x=\pm\sqrt{\sqrt3-1}$ 处取到。
>
> **结论**：$f$ 在 $\mathbb{R}$ 上有界，$0<f(x)\le\dfrac{3+2\sqrt3}{3}$，上确界为 $\dfrac{3+2\sqrt3}{3}$。

> **易错点**：只写"分母 $\ge\frac34$，所以 $f\le\frac43(1+x^{2})$"并不构成有界性，因为右端仍随 $x$ 增大。必须有"无穷远处趋于 $0$"这一步把远端切掉。

## 四、（20 分）

<!-- homework-topic: $e^{\alpha x^{2}}$ 的一致连续性 -->

**原题**：设 $\alpha$ 是实数，请讨论 $f(x)=e^{\alpha x^{2}}$ 在定义域上的一致连续性。

> **补充解答**
>
> 判断入口有两条：一是"导数是否有界"，二是"连续函数在区间端部是否有有限极限"。本题的参变量 $\alpha$ 决定函数在无穷远处的行为，所以按 $\alpha=0$、$\alpha<0$、$\alpha>0$ 分类讨论。$\alpha>0$ 时函数在无穷远处爆炸、导数无界，用两列点反证最直接；$\alpha<0$ 时函数连续且两端极限为 $0$，用"切远端 + 紧集上 Cantor 定理"。
>
> **情形一：$\alpha=0$。** $f(x)\equiv1$，对任意 $\varepsilon>0$ 取任意 $\delta>0$ 都有 $|f(x)-f(y)|=0<\varepsilon$，故一致连续。
>
> **情形二：$\alpha<0$。** 记 $\beta=-\alpha>0$，$f(x)=e^{-\beta x^{2}}$ 在 $\mathbb{R}$ 上连续，且 $\lim\limits_{|x|\to\infty}f(x)=0$。
>
> 任给 $\varepsilon>0$。取 $A>1$，使 $|x|\ge A-1$ 时 $0<f(x)<\dfrac{\varepsilon}{2}$（这只需 $A$ 足够大）。$f$ 在闭区间 $[-A,A]$ 上连续，由 Cantor 定理一致连续，故存在 $\delta\in(0,1)$，使 $x,y\in[-A,A]$、$|x-y|<\delta$ 时 $|f(x)-f(y)|<\varepsilon$。
>
> 现设 $|x-y|<\delta$。若 $x,y$ 都在 $[-A,A]$ 内，已证；若都在 $[-A,A]$ 外，则 $|f(x)-f(y)|<\dfrac{\varepsilon}{2}+\dfrac{\varepsilon}{2}=\varepsilon$；若一内一外，例如 $x\in[-A,A]$、$y>A$，则由 $|x-y|<\delta<1$ 得 $x>A-1$，两点都落在 $|x|\ge A-1$ 的区域，同样有 $|f(x)-f(y)|<\varepsilon$。
>
> 所以 $\alpha<0$ 时 $f$ 在 $\mathbb{R}$ 上一致连续。
>
> **情形三：$\alpha>0$。** 断言 $f$ 不一致连续。取
>
> $$
> x_n=\sqrt{n},\qquad y_n=\sqrt{n+c},\qquad c=\frac{\ln2}{\alpha},
> $$
>
> 则
>
> $$
> |y_n-x_n|=\frac{c}{\sqrt{n+c}+\sqrt{n}}\longrightarrow0,
> $$
>
> 但
>
> $$
> f(y_n)-f(x_n)=e^{\alpha(n+c)}-e^{\alpha n}=e^{\alpha n}\left(e^{\alpha c}-1\right)=e^{\alpha n}\ge1 .
> $$
>
> 取 $\varepsilon_0=1$，则对任意 $\delta>0$，只要 $n$ 足够大就有 $|y_n-x_n|<\delta$，而 $|f(y_n)-f(x_n)|\ge\varepsilon_0$，故 $f$ 在 $\mathbb{R}$ 上不一致连续。

> **易错点**：不能反过来用"导数无界"直接断言不一致连续。$\sqrt{x}$ 在 $[0,+\infty)$ 上一致连续，而 $(\sqrt x)'=\dfrac{1}{2\sqrt x}$ 无界；$\alpha>0$ 时必须靠上面这两列点（或函数在无穷远处的增长）来论证，不能只写一句"$f'$ 无界"。

> **补充说明**：对任意给定的 $\delta>0$，取 $x_n=n$、$y_n=n+\dfrac{\delta}{2}$，则 $|x_n-y_n|=\dfrac{\delta}{2}<\delta$，而
>
> $$
> f(y_n)-f(x_n)=e^{\alpha n}\left(e^{\alpha\delta/2}-1\right)\longrightarrow+\infty,
> $$
>
> 同样与一致连续矛盾。这与上面的取法本质相同，只是把"两点距离趋于 $0$"换成了"固定小距离、函数值差爆炸"。
>
> **结论**：$\alpha\le0$ 时 $f(x)=e^{\alpha x^{2}}$ 在 $\mathbb{R}$ 上一致连续（$\alpha=0$ 为常函数，$\alpha<0$ 时两端趋于 $0$）；$\alpha>0$ 时不一致连续。

## 五、（20 分）

<!-- homework-topic: 递推数列的敛散性 -->

**原题**：设数列 $\{b_n\}$ 由 $b_1$ 和 $b_{n+1}=1+\dfrac{1}{b_n}\ (n\in\mathbb{N}^{+})$ 生成，讨论 $\{b_n\}$ 的敛散性，若收敛则求出其极限。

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
> 因为 $|\beta/\alpha|<1$。由 $b_n=\dfrac{\alpha-\beta r_n}{1-r_n}$，得到 $b_n\to\alpha$。
>
> **结论**
>
> - $b_1\in\left\{-\dfrac{F_{k-1}}{F_k}:k\ge1\right\}$ 时，递推到达零后中断。
> - $b_1=\dfrac{1-\sqrt5}{2}$ 时，数列为常数列，极限为该初值。
> - 其余实数初值都给出收敛数列，极限为 $\dfrac{1+\sqrt5}{2}$。
