---
slug: "26-improper-integrals"
title: "反常积分"
summary: "讨论无穷区间与无界函数两类反常积分，建立收敛与发散的定义，得到 p 积分的判别结论，并介绍 Γ 函数与 B 函数。"
updatedAt: "2026-12-22"
content_type: "reference"
group: "course"
displayNumber: "26"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "26反常积分.pdf", "url": "https://drive.google.com/file/d/1QzQzkotYuV0XG2VFWpQTdUIJLcIUI4Yh/view?usp=drivesdk"}]
prereqs:
  - target: "campus-mathematical-analysis/25-fundamental-theorem-of-calculus"
    label: "定积分的计算与微积分基本定理"
---

第四章「一元函数积分学」的 4.4 节讲「反常积分」。定积分要求积分区间有界、被积函数有界，但实际问题中经常遇到区间伸向无穷远、或者被积函数在端点附近无界的积分。这一讲把这两类情形都纳入定积分的框架：先在有界区间上取普通定积分，再对积分限取极限，用极限是否存在来定义收敛与发散。

## 反常积分的两个类型

定积分概念中，要求：

1. 积分区间 $[a,b]$ 是有界的；
2. 被积函数也必须有界。

但是在许多实际问题中所出现的积分，并不具有这些好的性质。本节将研究一类所谓反常积分（亦称为广义积分），主要有这样两个类型：

- **积分区间是无穷区间**，例如
  $$
  \int_{-\infty}^{+\infty}\frac{\mathrm dx}{1+x^2},\qquad
  \int_1^{+\infty}\frac{\mathrm dx}{x^2},\qquad
  \int_{-\infty}^{0}\frac{\mathrm dx}{1+x^2};
  $$
- **被积函数是无界的**，例如
  $$
  \int_0^1\frac{\mathrm dx}{x},\qquad
  \int_0^1\ln x\,\mathrm dx.
  $$

当然，一个反常积分中也可能同时包括上述两个类型，例如 $\displaystyle\int_0^{+\infty}\frac{\mathrm dx}{x+x^2}$。

> **理解关键**：两类反常积分都不是直接套用 Newton–Leibniz 公式，而是先截出一个普通定积分，再让截断参数趋于极限。无穷积分截去的是「远处的尾巴」$\int_b^{+\infty}$，无界函数的积分截去的是「奇点附近的一段」$\int_a^{a+\varepsilon}$ 或 $\int_{b-\varepsilon}^b$。极限存在就说积分收敛，否则说发散。

## 无穷区间上的反常积分

**例 4.1** 求 $\displaystyle\lim_{b\to+\infty}\int_1^b\frac{\mathrm dx}{x^2}$。

**解** 因为
$$
\int_1^b\frac{\mathrm dx}{x^2}
=\left.-\frac1x\right|_1^b
=-\frac1b+1,
$$
所以
$$
\lim_{b\to+\infty}\int_1^b\frac{\mathrm dx}{x^2}
=\lim_{b\to+\infty}\left(-\frac1b+1\right)=1.
$$

上式左端是一个定积分的极限，可把它看成是函数 $f(x)=\dfrac1{x^2}$ 在区间 $[1,+\infty)$ 上的积分，称为 $f(x)$ 在无穷区间 $[1,+\infty)$ 上的积分。

曲线 $y=\dfrac1{x^2}$ 在区间 $[1,+\infty)$ 上下方图形具有有限的面积。

![曲线 y=1/x² 在区间 1 到正无穷下方围成的阴影区域](/images/campus-mathematical-analysis/lecture26-p03-infinite-area.webp)

*图 1：曲线 $y=\dfrac1{x^2}$ 与 $x$ 轴在 $[1,+\infty)$ 上围成的无界区域，面积却是有限的，等于 $\displaystyle\int_1^{+\infty}\frac{\mathrm dx}{x^2}=1$。*

**定义 4.1（无穷积分）** 设 $f(x)$ 定义在区间 $[a,+\infty)$ 上，$\forall b>a$，积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 均存在。

- 若极限 $\displaystyle\lim_{b\to+\infty}\int_a^b f(x)\,\mathrm dx$ 存在，则称其为 $f(x)$ 在无穷区间 $[a,+\infty)$ 上的积分，记作
  $$
  \int_a^{+\infty}f(x)\,\mathrm dx=\lim_{b\to+\infty}\int_a^b f(x)\,\mathrm dx.
  $$
  此时，称无穷积分 $\displaystyle\int_a^{+\infty}f(x)\,\mathrm dx$ 收敛。否则，称无穷积分 $\displaystyle\int_a^{+\infty}f(x)\,\mathrm dx$ 发散。
- 若极限 $\displaystyle\lim_{a\to-\infty}\int_a^b f(x)\,\mathrm dx$ 存在，则称其为 $f(x)$ 在无穷区间 $(-\infty,b]$ 上的积分，记作
  $$
  \int_{-\infty}^b f(x)\,\mathrm dx=\lim_{a\to-\infty}\int_a^b f(x)\,\mathrm dx.
  $$
  此时，称无穷积分 $\displaystyle\int_{-\infty}^b f(x)\,\mathrm dx$ 收敛。否则，称无穷积分 $\displaystyle\int_{-\infty}^b f(x)\,\mathrm dx$ 发散。

**定义 4.2** 设函数 $f(x)$ 定义在区间 $(-\infty,+\infty)$ 上，若对某个数 $c$，无穷积分
$$
\int_{-\infty}^c f(x)\,\mathrm dx\quad\text{与}\quad \int_c^{+\infty}f(x)\,\mathrm dx
$$
都收敛，则称无穷积分 $\displaystyle\int_{-\infty}^{+\infty}f(x)\,\mathrm dx$ 收敛，并记作
$$
\int_{-\infty}^{+\infty}f(x)\,\mathrm dx
=\int_{-\infty}^c f(x)\,\mathrm dx+\int_c^{+\infty}f(x)\,\mathrm dx.
$$
上述两个积分只要有一个发散，就称无穷积分 $\displaystyle\int_{-\infty}^{+\infty}f(x)\,\mathrm dx$ 发散。

利用定积分的区间可加性可以证明，上述定义不依赖于 $c$ 的选取。经常取 $c=0$。

> **补充说明**：定义 4.2 要求左右两端**各自**收敛，而不是把两端的极限合并成 $\displaystyle\lim_{b\to+\infty}\int_{-b}^b f(x)\,\mathrm dx$ 来定义。后者叫 Cauchy 主值，即使存在也不能说明反常积分收敛。例如奇函数 $\dfrac{x}{1+x^2}$ 的 Cauchy 主值为 $0$，但它在 $(-\infty,+\infty)$ 上的两个无穷积分都发散。

**例 4.2** 讨论无穷积分 $\displaystyle\int_1^{+\infty}\frac{\mathrm dx}{x^p}$ 的收敛性，其中 $p$ 为任意实数。

**解** 当 $p\ne1$ 时，
$$
\int_1^b\frac{\mathrm dx}{x^p}
=\left.\frac{1}{-p+1}x^{-p+1}\right|_1^b
=\frac{1}{1-p}\left(b^{1-p}-1\right).
$$
由于 $p>1$ 时 $\displaystyle\lim_{b\to+\infty}b^{1-p}=0$，及 $p<1$ 时 $\displaystyle\lim_{b\to+\infty}b^{1-p}=+\infty$，所以 $p>1$ 时积分收敛，$p<1$ 时积分发散。

若 $p=1$，则
$$
\int_1^{+\infty}\frac{\mathrm dx}{x}
=\lim_{b\to+\infty}\int_1^b\frac{\mathrm dx}{x}
=\lim_{b\to+\infty}(\ln b-\ln1)=+\infty,
$$
这时积分也发散。

综上，
$$
\int_1^{+\infty}\frac{\mathrm dx}{x^p}
=\begin{cases}
\dfrac{1}{p-1}, & p>1,\\[2mm]
\text{发散}, & p\le1.
\end{cases}
$$

> **补充说明**：这个积分称为无穷区间上的 $p$ 积分。指数 $p$ 的作用要分两段看：$p>1$ 时被积函数衰减得足够快，尾巴的面积有限；$0<p\le1$ 时虽然函数趋于 $0$，但衰减太慢，累积面积仍发散。$p=1$ 时原函数是对数，$\ln b$ 无界，正是发散与收敛的分界。计算步骤与定积分相同，唯一多出的是最后一步极限判别。

## 变力做功与无穷积分

物体受力 $F$ 的作用，沿直线从点 $a$ 移动到点 $b$。常力做功
$$
W=F\cdot(b-a).
$$
变力做功 $F=f(x)$ 时，
$$
W=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i=\int_a^b f(x)\,\mathrm dx.
$$

> **理解关键**：把区间 $[a,b]$ 分成小段，每小段上力近似看作常力 $f(\xi_i)$，小段做功为 $f(\xi_i)\Delta x_i$；求和后令最大小段长度 $\lambda\to0$，就是定积分。当 $f$ 只在无穷区间上给出时，自然得到无穷积分 $\int_a^{+\infty}f(x)\,\mathrm dx$。

**例 4.3** 将质量为 $m$ 的火箭自地面发射到离地面高度为 $h$ 处所作的功为多少？火箭脱离地球引力范围所需作的功为多少？

设地球半径为 $R$，质量为 $M$。由万有引力定律，地球对质量为 $m$ 的物体的引力为
$$
F=k\frac{Mm}{r^2},
$$
其中 $k$ 为引力常数，$r$ 为地球中心到物体的距离。

已知引力 $F$ 在 $r\in[a,b]$ 上作功为 $\displaystyle W=\int_a^b F\,\mathrm dr$。题中所求为如下两个做功：
$$
W_h=\int_R^{R+h}k\frac{Mm}{r^2}\,\mathrm dr,\qquad
W=\int_R^{+\infty}k\frac{Mm}{r^2}\,\mathrm dr.
$$

![地球与火箭：r 从地心量起，火箭由 A 上升到 B](/images/campus-mathematical-analysis/lecture26-p08-gravity-work.webp)

*图 2：坐标 $r$ 从地球中心 $O$ 量起，$R$ 是地球半径；火箭从 $A$ 到 $B$，离地高度为 $h$ 时 $r=R+h$。*

**解** 利用 $\dfrac{kMm}{R^2}=mg$ 得 $k=\dfrac{R^2g}{M}$，其中 $g$ 是重力加速度，$g=9.8\ \mathrm{m/s^2}$。于是，将质量为 $m$ 的火箭从 $r=R$ 发射到 $r=R+h$ 所需的功为
$$
\begin{aligned}
W_h&=\int_R^{R+h}k\frac{Mm}{r^2}\,\mathrm dr
=mgR^2\int_R^{R+h}\frac{\mathrm dr}{r^2}\\
&=mgR^2\left(\frac1R-\frac1{R+h}\right).
\end{aligned}
$$
使火箭脱离地球引力范围所需作的功为
$$
\begin{aligned}
W&=mgR^2\int_R^{+\infty}\frac{\mathrm dr}{r^2}
=mgR^2\left[-\frac1r\right]_R^{+\infty}\\
&=mgR^2\left(\frac1R-\frac1{+\infty}\right)=mgR.
\end{aligned}
$$

> **补充说明**：这里用到了在地面处的受力关系 $\dfrac{kMm}{R^2}=mg$，把引力常数消去，答案只含 $m,g,R$。第二段的无穷积分是收敛的 $p$ 积分（$p=2>1$）：离地表越远引力越小，但累积做功仍趋于一个有限值 $mgR$。若积分发散，脱离引力范围就需要无穷多功，第二宇宙速度也无从谈起。

若将物体以初速度 $v_0$ 向上发射，它获得的动能为 $\dfrac12mv_0^2$。当这个动能超过 $W=mgR$ 时，物体就能飞离地球引力范围。于是，由
$$
\frac12mv_0^2=mgR
$$
得
$$
v_0=\sqrt{2gR}.
$$
将 $g=9.81\ \mathrm{m/s^2}$，$R=6371\ \mathrm{km}=6.371\times10^6\ \mathrm m$ 代入上式，求得
$$
v_0=11.2\ \mathrm{km/s}.
$$
这就是物体从地面飞离地球引力范围所必须具有的最小初速度，称为**第二宇宙速度**。
$$
v_0=\sqrt{2\times9.81\times6.371\times10^6}\approx1.12\times10^4\ \mathrm{m/s}=11.2\ \mathrm{km/s}.
$$
**第一宇宙速度** $v_1=7.9\ \mathrm{km/s}$：物体在地表绕地球匀速圆周运动的速度。

> **补充说明**：第二宇宙速度来自能量守恒：初动能恰好等于从地面到无穷远克服引力所作的功 $mgR$ 时，到达无穷远处速度降为 $0$。这里忽略了空气阻力和地球自转，才会得到 $11.2\ \mathrm{km/s}$ 这一理想数值。

## 无界函数的反常积分

**例 4.4** 求 $\displaystyle\lim_{a\to0^+}\int_a^1\frac{\mathrm dx}{\sqrt x}$。

**解** 因
$$
\int_a^1\frac{\mathrm dx}{\sqrt x}
=\left.2\sqrt x\right|_a^1=2-2\sqrt a,
$$
所以
$$
\lim_{a\to0^+}\int_a^1\frac{\mathrm dx}{\sqrt x}
=\lim_{a\to0^+}(2-2\sqrt a)=2.
$$

上式左端是一个定积分的极限，被积函数在 $x=0$ 附近无界，可以把它看成是无界函数 $f(x)=\dfrac1{\sqrt x}$ 在区间 $[0,1]$ 上的积分，记作
$$
\int_0^1\frac{\mathrm dx}{\sqrt x}=2.
$$

**定义 4.3（无界函数的积分）** 设 $\forall\varepsilon>0$，$f(x)$ 在 $[a+\varepsilon,b]$ 上黎曼可积，$\displaystyle\lim_{\varepsilon\to0^+}f(a+\varepsilon)=\infty$（此时，$x=a$ 称为**奇点**）。则称
$$
\lim_{\varepsilon\to0^+}\int_{a+\varepsilon}^b f(x)\,\mathrm dx
$$
为无界函数 $f(x)$ 在 $[a,b]$ 上的反常积分，记作
$$
\int_a^b f(x)\,\mathrm dx=\lim_{\varepsilon\to0^+}\int_{a+\varepsilon}^b f(x)\,\mathrm dx.
$$
若极限 $\displaystyle\lim_{\varepsilon\to0^+}\int_{a+\varepsilon}^b f(x)\,\mathrm dx$ 存在，则称反常积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 收敛。否则，称反常积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 发散。

类似地，$\forall\varepsilon>0$，$f(x)$ 在 $[a,b-\varepsilon]$ 上可积，而 $x=b$ 为 $f(x)$ 的奇点，则也可以定义
$$
\int_a^b f(x)\,\mathrm dx=\lim_{\varepsilon\to0^+}\int_a^{b-\varepsilon}f(x)\,\mathrm dx.
$$
若右边极限存在，则称反常积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 收敛，否则称它发散。

**定义 4.4** 设 $f(x)$ 定义在区间 $[a,c)$ 及 $(c,b]$ 上，$x=c$ 为奇点。若 $\forall\varepsilon,\varepsilon'>0$，$f(x)$ 在 $[a,c-\varepsilon]$ 及 $[c+\varepsilon',b]$ 上可积，则定义
$$
\int_a^b f(x)\,\mathrm dx
=\lim_{\varepsilon\to0^+}\int_a^{c-\varepsilon}f(x)\,\mathrm dx
+\lim_{\varepsilon'\to0^+}\int_{c+\varepsilon'}^b f(x)\,\mathrm dx.
$$
若右端两个极限均存在，则称反常积分 $\displaystyle\int_a^b f(x)\,\mathrm dx$ 收敛，否则称它发散。

注意，上述定义式中，右端两项中的 $\varepsilon$ 和 $\varepsilon'$ 是互相独立的。

> **易错点**：奇点在区间内部时必须从奇点处拆成两段分别判别。即使 $f$ 是奇函数、两侧形状对称，也不能用「正负抵消」直接判定收敛；两端各自发散时，原积分就发散。

**例 4.5** 研究 $\displaystyle\int_{-1}^2\frac{\mathrm dx}{x^4}$ 的收敛性。

**解** 显然 $\displaystyle\lim_{x\to0}\frac1{x^4}=\infty$，即 $x=0$ 是 $f(x)=\dfrac1{x^4}$ 的奇点。将积分拆成两项，即
$$
\int_{-1}^2\frac{\mathrm dx}{x^4}
=\int_{-1}^0\frac{\mathrm dx}{x^4}+\int_0^2\frac{\mathrm dx}{x^4}.
$$
由于
$$
\lim_{\varepsilon\to0^+}\int_\varepsilon^2\frac{\mathrm dx}{x^4}
=\lim_{\varepsilon\to0^+}\left(\frac1{3\varepsilon^3}-\frac1{24}\right)
=+\infty
$$
不存在，所以反常积分 $\displaystyle\int_0^2\frac{\mathrm dx}{x^4}$ 发散。因此，原积分发散。类似地，$\displaystyle\int_{-1}^0\frac{\mathrm dx}{x^4}$ 也发散。

**例 4.6** 讨论反常积分 $\displaystyle\int_a^b\frac{\mathrm dx}{(x-a)^p}$ 的收敛性，其中 $p$ 为任意实数。

**解** 当 $p\ne1$ 时，
$$
\int_{a+\varepsilon}^b\frac{\mathrm dx}{(x-a)^p}
=\left.\frac{1}{1-p}(x-a)^{1-p}\right|_{a+\varepsilon}^b
=\frac{1}{1-p}\left[(b-a)^{1-p}-\varepsilon^{1-p}\right].
$$
因为 $p>1$ 时 $\displaystyle\lim_{\varepsilon\to0^+}\varepsilon^{1-p}=+\infty$，及 $p<1$ 时 $\displaystyle\lim_{\varepsilon\to0^+}\varepsilon^{1-p}=0$，所以 $p>1$ 时积分发散，$p<1$ 时积分收敛。

当 $p=1$ 时，
$$
\int_a^b\frac{\mathrm dx}{x-a}
=\lim_{\varepsilon\to0^+}\int_{a+\varepsilon}^b\frac{\mathrm dx}{x-a}
=\lim_{\varepsilon\to0^+}\bigl[\ln(b-a)-\ln\varepsilon\bigr]=+\infty,
$$
这时积分也发散。

综上，
$$
\int_a^b\frac{\mathrm dx}{(x-a)^p}
=\begin{cases}
\dfrac{(b-a)^{1-p}}{1-p}, & p<1,\\[2mm]
\text{发散}, & p\ge1.
\end{cases}
$$

> **关键结论**：两种 $p$ 积分的收敛方向相反，务必分清：
>
> - 无穷区间 $\displaystyle\int_1^{+\infty}\frac{\mathrm dx}{x^p}$：$p>1$ 收敛；
> - 奇点处 $\displaystyle\int_a^b\frac{\mathrm dx}{(x-a)^p}$：$p<1$ 收敛。
>
> 原因在于变量范围不同：无穷远了，$x^{-p}$ 要靠 $p$ 大才衰减得快；靠近奇点时 $x-a$ 很小，$p$ 大反而使被积函数增长得更快。这也说明像 $\displaystyle\int_{-1}^1\frac{\mathrm dx}{x^2}$ 这类积分不能凭「对称」抵消，必须按定义拆开，而拆开后两端都发散。

## 混合型反常积分

**例 4.7** 研究反常积分 $\displaystyle\int_0^{+\infty}\frac{\mathrm dx}{x^2}$ 的收敛性。

**解** 这个积分既是无穷积分，又是无界函数的反常积分，$x=0$ 是被积函数 $\dfrac1{x^2}$ 的奇点。用点 $x=1$ 将积分分成两部分：
$$
\int_0^{+\infty}\frac{\mathrm dx}{x^2}
=\int_0^1\frac{\mathrm dx}{x^2}+\int_1^{+\infty}\frac{\mathrm dx}{x^2}.
$$
由例 4.2 知，$\displaystyle\int_1^{+\infty}\frac{\mathrm dx}{x^2}$ 收敛；由例 4.6 知，$\displaystyle\int_0^1\frac{\mathrm dx}{x^2}$ 发散。因此原积分发散。

> **补充说明**：遇到混合型积分，先找区间内部的奇点，在奇点与无穷远之间任取一个普通点拆成若干段，使每一段只含一个「坏点」。只要有一段发散，整个反常积分就发散；各段都收敛时才能合并。本题中 $x=1$ 只是为了拆段方便，换成 $x=2$ 结论不变。

## 一个重要无穷积分：Γ 函数

Γ 函数在理论及应用上都有重要意义，这个函数定义为
$$
\Gamma(p)=\int_0^{+\infty}e^{-x}x^{p-1}\,\mathrm dx\qquad(p>0).
$$
可以证明，这个积分在 $p>0$ 时收敛，因而函数 $\Gamma(p)$ 对 $p>0$ 有定义。

> **补充说明**：$p>0$ 时积分在两端都收敛：$x\to+\infty$ 时 $e^{-x}$ 的指数衰减压过多项式增长；$x\to0^+$ 时 $e^{-x}\approx1$，$x^{p-1}$ 可积当且仅当 $p-1>-1$，即 $p>0$。因此定义域选为 $p>0$。

Γ 函数 $\Gamma(p)$ 有以下几个重要性质：

**性质 1（递推公式）**
$$
\Gamma(p+1)=p\Gamma(p)\qquad(p>0).
$$

**证明** 因为
$$
\Gamma(p+1)=\int_0^{+\infty}e^{-x}x^p\,\mathrm dx
=\left.-e^{-x}x^p\right|_0^{+\infty}+p\int_0^{+\infty}e^{-x}x^{p-1}\,\mathrm dx
=p\Gamma(p).
$$

> **补充说明**：证明用的是分部积分：把 $e^{-x}\,\mathrm dx$ 凑成 $-\mathrm d(e^{-x})$，得到边界项与递推项。边界项在 $+\infty$ 处由指数衰减趋于 $0$，在 $0$ 处因 $p>0$ 有 $x^p\to0$，所以边界项整体为 $0$。

直接计算可得
$$
\Gamma(1)=\int_0^{+\infty}e^{-x}\,\mathrm dx=1,
$$
反复运用递推公式得
$$
\Gamma(2)=1\cdot\Gamma(1)=1,\quad
\Gamma(3)=2\cdot\Gamma(2)=2!,\quad
\Gamma(4)=3\cdot\Gamma(2)=3!,\cdots
$$
归纳可得
$$
\Gamma(n+1)=n!,
$$
所以，可以把 Γ 函数看作阶乘的推广。

> **补充说明**：课件中 $\Gamma(4)=3\cdot\Gamma(2)=3!$ 一处有笔误。由递推公式应为 $\Gamma(4)=3\cdot\Gamma(3)=3\cdot2!=6=3!$；按原式 $3\cdot\Gamma(2)=3$ 与 $3!=6$ 并不相等。结论 $\Gamma(n+1)=n!$ 不受影响。

**性质 2** 当 $p\to0^+$ 时，$\Gamma(p)\to+\infty$。

幻灯片旁的提示写作（$\Gamma(p)>\frac1e\int_0^1\frac{\mathrm dx}{x}$）。准确地说，$p>0$ 时
$$
\Gamma(p)>\int_0^1 e^{-x}x^{p-1}\,\mathrm dx
\ge\frac1e\int_0^1 x^{p-1}\,\mathrm dx
=\frac{1}{ep}\longrightarrow+\infty\qquad(p\to0^+).
$$

> **补充说明**：在 $[0,1]$ 上 $e^{-x}\ge e^{-1}$，丢掉 $[1,+\infty)$ 上的正贡献后，$\Gamma(p)$ 仍不小于 $\dfrac1{ep}$，所以 $p\to0^+$ 时必趋于 $+\infty$。

**性质 3**
$$
\int_0^{+\infty}e^{-u^2}u^t\,\mathrm du
=\frac12\Gamma\!\left(\frac{1+t}{2}\right)\qquad(t>-1).
$$
幻灯片注明：换元 $x=u^2$。

**性质 4**
$$
\Gamma\!\left(\frac12\right)=2\int_0^{+\infty}e^{-u^2}\,\mathrm du=\sqrt{\pi}.
$$
幻灯片注明：性质 3 中取 $t=0$。

> **补充说明**：
>
> 性质 3 的换元：令 $x=u^2$，则 $\mathrm du=\dfrac{\mathrm dx}{2\sqrt x}$，且
> $$
> u^t\,\mathrm du=x^{\frac{t}{2}}\cdot\frac{\mathrm dx}{2x^{\frac{1}{2}}}=\frac12x^{\frac{t-1}{2}}\,\mathrm dx.
> $$
> 指数 $\dfrac{t-1}{2}$ 比 Γ 函数中的 $p-1$ 对应 $p=\dfrac{t+1}{2}$，故得 $\frac12\Gamma\!\left(\frac{t+1}{2}\right)$。要求 $t>-1$ 正是要求 $p>0$。
>
> 性质 4 中取 $t=0$ 得 $\displaystyle\int_0^{+\infty}e^{-u^2}\,\mathrm du=\frac12\Gamma\!\left(\frac12\right)$，乘以 $2$ 即 $\Gamma\!\left(\frac12\right)=2\int_0^{+\infty}e^{-u^2}\,\mathrm du=\sqrt\pi$。由此也得到概率积分 $\displaystyle\int_0^{+\infty}e^{-u^2}\,\mathrm du=\frac{\sqrt\pi}{2}$。而 $\Gamma(\dfrac{3}{2})=\frac12\Gamma(\dfrac{1}{2})=\frac{\sqrt\pi}{2}$，例 4.8 马上会用到。

![两类 p 积分收敛方向对照与 Γ(p) 函数曲线图：左栏在 0 到 1 与 1 到正无穷两段同图绘制 1/x^(1/2)、1/x、1/x² 三条曲线，直观展示 x=1 交叉后两侧收敛条件 p<1 与 p>1 正好相反；右栏绘制 Γ(p) 在 p>0 的精确曲线，标出 Γ(1/2)=√π 及阶乘点 (1,0!)、(2,1!)、(3,2!)、(4,3!)](/images/math-ma-lectures/38-p-integral-and-gamma.svg)

*图：左栏紧盯三条曲线在 (1,1) 交叉后的上下易位，牢记“奇点看 p<1、无穷远看 p>1，混合型全发散”；右栏核对 Γ(p) 穿过全部阶乘点且在 p→0⁺ 时趋于 +∞。*

## 一个重要无界函数积分：B 函数

可以证明当 $m>0$，$n>0$ 时反常积分 $\displaystyle\int_0^1 x^{m-1}(1-x)^{n-1}\,\mathrm dx$ 收敛，于是这个积分在 $m>0$，$n>0$ 的范围内定义了一个以 $m$ 和 $n$ 为自变量的二元函数，称为 B 函数（Beta 函数），记为
$$
\mathrm B(m,n)=\int_0^1 x^{m-1}(1-x)^{n-1}\,\mathrm dx\qquad(m>0,\ n>0).
$$
B 函数是工程中应用很广的一类函数。

由换元法容易验证 B 函数关于 $m,n$ 具有对称性，即
$$
\mathrm B(m,n)=\mathrm B(n,m).
$$
B 函数与 Γ 函数之间有如下关系：
$$
\mathrm B(m,n)=\frac{\Gamma(n)\Gamma(m)}{\Gamma(m+n)}\qquad(m>0,\ n>0).
$$

> **补充说明**：对称性只需令 $x=1-t$：$\mathrm dx=-\mathrm dt$，$x$ 从 $0$ 到 $1$ 对应 $t$ 从 $1$ 到 $0$，于是
> $$
> \mathrm B(m,n)=\int_1^0(1-t)^{m-1}t^{n-1}(-\mathrm dt)
> =\int_0^1 t^{n-1}(1-t)^{m-1}\,\mathrm dt=\mathrm B(n,m).
> $$
> Γ 函数与 B 函数的关系把含幂次的乘积型反常积分化为阶乘式的 Γ 值，例 4.8 正是直接应用。

## B 函数实例

**例 4.8** 求 $\displaystyle\int_0^1\sqrt{x-x^2}\,\mathrm dx$。

**解**
$$
\int_0^1\sqrt{x-x^2}\,\mathrm dx
=\int_0^1 x^{\frac{1}{2}}(1-x)^{\frac{1}{2}}\,\mathrm dx
=\mathrm B\!\left(\frac32,\frac32\right).
$$
由 B 函数与 Γ 函数关系，以及 Γ 函数性质，得
$$
\mathrm B\!\left(\frac32,\frac32\right)
=\frac{\Gamma\!\left(\frac32\right)\Gamma\!\left(\frac32\right)}{\Gamma(3)}
=\frac{\left[\frac12\Gamma\!\left(\frac12\right)\right]^2}{2!}
=\frac{\pi}{8}.
$$

![圆 (x-1/2)²+y²=1/4 的上半部分，即曲线 y=√(x-x²)](/images/campus-mathematical-analysis/lecture26-p21-beta-semicircle.webp)

*图 3：$y=\sqrt{x-x^2}$ 的图像是圆心在 $\left(\frac12,0\right)$、半径为 $\frac12$ 的上半圆。*

> **补充说明**：$\Gamma(\dfrac{3}{2})=\frac12\Gamma(\dfrac{1}{2})=\frac{\sqrt\pi}{2}$，$\Gamma(3)=2\Gamma(2)=2!=2$，所以
> $$
> \mathrm B\!\left(\frac32,\frac32\right)
> =\frac{(\frac{\sqrt\pi}{2})^2}{2}=\frac{\pi}{8}.
> $$
> 几何上也能验证：$y=\sqrt{x-x^2}$ 满足 $\left(x-\frac12\right)^2+y^2=\frac14$（$y\ge0$），是半径为 $\frac12$ 的上半圆，面积 $\frac12\pi\left(\frac12\right)^2=\frac{\pi}{8}$。这与 B 函数的结果一致，可作为计算的检验。

## 课堂小结

> **关键结论**：反常积分分两类——无穷区间上的积分与无界函数的积分，混合型要拆段处理。判别收敛靠考察截断后定积分的极限。$\displaystyle\int_1^{+\infty}\frac{\mathrm dx}{x^p}$ 在 $p>1$ 时收敛，$\displaystyle\int_a^b\frac{\mathrm dx}{(x-a)^p}$ 在 $p<1$ 时收敛。Γ 函数满足 $\Gamma(p+1)=p\Gamma(p)$、$\Gamma(n+1)=n!$、$\Gamma(\dfrac{1}{2})=\sqrt\pi$，B 函数满足 $\mathrm B(m,n)=\dfrac{\Gamma(m)\Gamma(n)}{\Gamma(m+n)}$。

> **易错点**：奇点在区间内部时必须从奇点处拆成两段分别判别，不能利用对称性抵消；$(-\infty,+\infty)$ 上的积分要求两侧各自收敛；使用递推公式 $\Gamma(p+1)=p\Gamma(p)$ 时需 $p>0$。
