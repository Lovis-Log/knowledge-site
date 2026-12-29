---
slug: "25-fundamental-theorem-of-calculus"
title: "定积分的计算与微积分基本定理"
summary: "从变上限积分函数到牛顿–莱布尼兹公式，整理定积分的直接计算、分部积分、换元法，以及对称性、周期性与三角函数的正交性。"
updatedAt: "2026-12-22"
content_type: "reference"
group: "course"
displayNumber: "25"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "25定积分的计算-微积分基本定理.pdf", "url": "https://drive.google.com/file/d/1FwvSzS9dHz89BhiCUUF43lKB6aLws5Ab/view?usp=drivesdk"}]
prereqs:
  - target: "campus-mathematical-analysis/23-indefinite-integrals"
    label: "不定积分"
  - target: "campus-mathematical-analysis/24-definite-integrals"
    label: "定积分的定义、判别和性质"
---

第四章「一元函数积分学」的 4.3 节讲「定积分的计算——微积分基本定理」，它要回答的问题很直接：如何计算定积分？

上一讲把定积分定义成 Riemann 和的极限。按定义去算，要先分割、取点、求和，再让分割范数趋于零；除了 $x^2$、$\sqrt x$ 这类能凑出求和公式的函数，这条路几乎走不通。这一讲要建立的，是微分与积分之间的一条反向通道：只要找到被积函数的一个原函数，积分值就等于原函数在两个端点的差。这条通道由牛顿（1642–1727）和莱布尼兹（1646–1716）在十七世纪分别建立，公式因此也叫牛顿–莱布尼兹公式。

先看三个引例。它们分别用定义、几何、物理三条路算面积或路程，最后都落到同一个形式上。

## 三个引例

**引例 1（用定义）** 按 Riemann 和直接算：

$$
\int_0^1 x^2\,\mathrm dx
=\lim_{n\to\infty}\frac1n\sum_{i=1}^n\left(\frac in\right)^2
=\lim_{n\to\infty}\frac1{n^3}\sum_{i=1}^n i^2
=\frac13.
$$

![函数 y=x² 在 [0,1] 上的图形，曲线下方与 x 轴、x=1 围成曲边三角形](/images/campus-mathematical-analysis/lecture25-p02-x2-area.webp)

*图 1：引例 1 所求的面积，就是 $y=x^2$ 在 $[0,1]$ 下方那块曲边三角形。*

**引例 2（用几何特性）** 求 $y=\sqrt x$ 在 $[0,1]$ 下方的面积。将单位正方形中 $y=\sqrt x$ 下方的区域关于 $y=x$ 反射，得到 $y=x^2$ 上方的区域，两者面积相同。所以

$$
\int_0^1\sqrt x\,\mathrm dx=1-\int_0^1 y^2\,\mathrm dy=1-\frac13=\frac23.
$$

![函数 y=√x 在 [0,1] 上的图形，与 y=x² 互为反函数](/images/campus-mathematical-analysis/lecture25-p02-sqrt-area.webp)

*图 2：引例 2 把 $y=\sqrt x$ 下方的面积换成 $y=x^2$ 上方的面积，用单位正方形减掉后者。*

**引例 3（用物理意义）** 若已知速度是位移的导数，$v(t)=S'(t)$，则一段时间内的位移等于

$$
\int_{t_0}^{t_1}v(t)\,\mathrm dt=S(t_1)-S(t_0).
$$

这个等式本身仍是待证的；按定义，左端是

$$
\int_{t_0}^{t_1}v(t)\,\mathrm dt=\lim_{\lambda\to0}\sum_{i=1}^n v(\xi_i)\Delta t_i .
$$

三个结果分别是 $\dfrac13$、$\dfrac23$、$S(t_1)-S(t_0)$。前两个恰好等于对应原函数在端点的差：$x^2$ 的原函数是 $\dfrac{x^3}{3}$，$\sqrt x$ 的原函数是 $\dfrac23x^{\frac{3}{2}}$；第三个则直接把“原函数端点差”写在了等号右边。这就提示：对一般的连续函数 $f$，只要找到 $F$ 使 $F'=f$，就应当有

$$
\int_a^b f(x)\,\mathrm dx=F(b)-F(a).
$$

剩下的事，是把这条猜测变成定理，并说明它成立的条件。

> **理解关键**：三条路算的是同一个量。定义法给出 Riemann 和，几何法把区域翻转成已知图形，物理法把积分读成位移；三者最后都落到「原函数在端点的差」，说明 N–L 公式不是新技巧，而是积分与微分互逆的另一种写法。

## 可积与“有原函数”并不等价

先证一个条件较弱的版本。它不要求 $f$ 连续，只要求 $f$ 可积、并且已经有一个原函数。

**定理（定积分与不定积分）** 设 $f(x)$ 在 $[a,b]$ 上可积；若 $f(x)$ 具有原函数 $F(x)$，即 $F'(x)=f(x)$，则有

$$
\int_a^b f(x)\,\mathrm dx=F(b)-F(a).
$$

**证明** 注意到在定积分的定义中，积分值与选点 $\xi_i$ 无关，即

$$
I=\int_a^b f(x)\,\mathrm dx=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i .
$$

因此可以在每个小区间上特别地取点。利用微分中值定理，可取到适当的 $\xi_i\in(x_{i-1},x_i)$，使得

$$
F(x_i)-F(x_{i-1})=F'(\xi_i)(x_i-x_{i-1})=f(\xi_i)\Delta x_i .
$$

代入得

$$
I=\int_a^b f(x)\,\mathrm dx
=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i
=\lim_{\lambda\to0}\sum_{i=1}^n\bigl[F(x_i)-F(x_{i-1})\bigr]
=F(b)-F(a),
$$

最后一个等号是因为中间的和逐项相消，只剩首尾两项。

![Riemann 和的矩形近似：每个小区间上以 f(ξᵢ) 为高、Δxᵢ 为宽的矩形逼近曲边梯形](/images/campus-mathematical-analysis/lecture25-p03-riemann-sum.webp)

*图 3：$f(\xi_i)\Delta x_i$ 是第 $i$ 个矩形的面积；证明把每个矩形的高 $f(\xi_i)$ 换成 $F'(\xi_i)$，矩形面积就成了原函数的增量。*

> **补充说明**：中值定理给出的 $\xi_i$ 随分割而变。可积性保证任意取点都得到同一个极限，因此可以选这组中值点。

> **关键结论**：可积性保证了右端的极限存在，原函数的存在性保证了这个极限能算出来。

问题在于，定理的两个条件都不好验证：判断可积要估计振幅，判断有原函数要先“猜”出一个 $F$。可积和具有原函数都是作为条件给出的，这两个条件的判别通常并不方便；而且它们之间没有必然联系。

**可积不一定有原函数。** 任何一个具有有限个跳跃间断的函数都是可积的，但不具有原函数。

课件给出的理由是「导函数只能有第二类间断点（见第六次作业）」。

> **补充说明**：可积性这一部分适用于闭区间上有界、且除有限个跳跃间断点外均连续的函数。仅知道跳跃间断点有限，还不能排除其他间断。不能有原函数则是因为导函数具有介值性，一个跳跃间断点就足以排除。

**有原函数也不一定可积。** 取

$$
F(x)=
\begin{cases}
x^2\sin\dfrac1{x^2}, & x\ne0,\\[2mm]
0, & x=0,
\end{cases}
\qquad
f(x)=F'(x)=
\begin{cases}
2x\sin\dfrac1{x^2}-\dfrac2x\cos\dfrac1{x^2}, & x\ne0,\\[2mm]
0, & x=0.
\end{cases}
$$

$f$ 在 $[0,1]$ 上有原函数 $F$，但 $f$ 在 $[0,1]$ 上无界：取 $x_k=\dfrac1{\sqrt{2k\pi}}$，则 $\dfrac1{x_k^2}=2k\pi$，$\cos\dfrac1{x_k^2}=1$，于是

$$
f(x_k)=-2\sqrt{2k\pi}\to-\infty\qquad(k\to\infty).
$$

无界函数一定不可积，所以 $f$ 在 $[0,1]$ 上不可积。

两个反例合起来说明：可积性与原函数存在性各管一头，不能互相替代。真正把两者统一起来的是**连续性**——连续函数既可积，又一定有原函数（下一节把这个原函数具体构造出来）。

## 变上限积分函数

若 $f$ 在 $[a,b]$ 上可积，由定积分的区间可加性，对每个 $x\in[a,b]$，$\displaystyle\int_a^x f(t)\,\mathrm dt$ 都存在。当 $x$ 在 $[a,b]$ 中变化时，这个积分的值也随之变化，可以看作 $[a,b]$ 上关于 $x$ 的函数。

**定义 1** 设 $f(x)\in\mathcal R[a,b]$，称

$$
F(x)=\int_a^x f(t)\,\mathrm dt,\qquad x\in[a,b]
$$

为 $f$ 的**变上限积分函数**。

> **误区**：经常笔误写成 $\displaystyle\int_a^x f(x)\,\mathrm dx$。积分变量必须用 $t$：上限 $x$ 是函数的自变量，积分变量只是“求和时的哑变量”，两者用了同一个字母就会混淆。

**定理 1** 设 $f(x)$ 在 $[a,b]$ 上连续，$\displaystyle F(x)=\int_a^x f(t)\,\mathrm dt$，$x\in[a,b]$ 为变上限积分函数，则 $F(x)$ 在 $[a,b]$ 上可微，且有

$$
F'(x)=f(x).
$$

> **补充说明**：课件把结论写作 $F$ 在 $[a,b]$ 上可微。区间端点处只能取单侧导数，严格说法是 $F$ 在 $(a,b)$ 内可微，在端点处有相应的单侧导数；下面的证明对内部点逐字成立。

**证明** 由区间可加性，

$$
F(x+\Delta x)-F(x)
=\int_a^{x+\Delta x}f(t)\,\mathrm dt-\int_a^x f(t)\,\mathrm dt
=\int_x^{x+\Delta x}f(t)\,\mathrm dt.
$$

因为 $f$ 连续，由积分中值定理，存在 $\xi$ 介于 $x$ 与 $x+\Delta x$ 之间，使得

$$
F(x+\Delta x)-F(x)=f(\xi)\cdot\Delta x.
$$

当 $\Delta x\to0$ 时 $\xi\to x$，由 $f$ 的连续性得 $f(\xi)\to f(x)$，于是

$$
F'(x)=\lim_{\Delta x\to0}\frac{F(x+\Delta x)-F(x)}{\Delta x}
=\lim_{\Delta x\to0}f(\xi)=f(x).
$$

定理 1 的意义有三层：

- 它说明**连续函数一定有原函数**，而且原函数可以显式写成变上限积分；
- 它把“求导”和“积分”接上了：先积分再求导，回到被积函数；
- 它扩充了原函数的形式。$\displaystyle\int_a^x\frac{\sin t}{t}\,\mathrm dt$（$x>0$）是 $\dfrac{\sin x}{x}$ 的一个原函数，$\displaystyle\int_a^x e^{-t^2}\,\mathrm dt$ 是 $e^{-x^2}$ 的一个原函数，尽管它们都不是初等函数。变上限积分给出了这类原函数的表达形式。

注意证明中三个条件各司其职：区间可加性把差化成一小段上的积分，积分中值定理把这一小段积分写成 $f(\xi)\Delta x$，连续性让 $f(\xi)\to f(x)$。缺一个都走不下去。

```interactive
scene: area-rate
```

*读图说明：拖动上限 $x$，上栏按 $f(t)$ 的正负分色画出从 $a$ 到 $x$ 的带符号面积，下栏的 $F(x)$ 与切线同步移动，切线斜率等于上栏的高度 $f(x)$。把 $x$ 拖进 $t^2-1<0$ 的区段，为什么 $F(x)$ 随 $x$ 增大反而下降？再找 $f(x)=0$ 的位置，看切线怎样变平；切到 $\sin t$ 预设，负面积区段出现在哪里？*

## 微积分基本定理

**定理 2（微积分基本定理，牛顿–莱布尼兹公式，N–L 公式）** 设 $f(x)$ 在 $[a,b]$ 上连续，$F(x)$ 是 $f(x)$ 在 $[a,b]$ 上的一个原函数，则

$$
\int_a^b f(x)\,\mathrm dx=F(b)-F(a)=\Bigl.F(x)\Bigr|_a^b.
$$

![牛顿（英国，1642–1727）与莱布尼兹（德国，1646–1716）的肖像；右侧卡片为莱布尼兹生平简介](/images/campus-mathematical-analysis/lecture25-p07-newton-leibniz.webp)

*图 4：牛顿（Newton，英国，1642–1727）与莱布尼兹（Leibniz，德国，1646–1716）。原图卡片称戈特弗里德·威廉·莱布尼茨为德国数学家、哲学家，涉及法学、力学、光学、语言学等四十多个范畴，被誉为十七世纪的亚里士多德。卡片列出牛顿生卒日期为 1643 年 1 月 4 日至 1727 年 3 月 31 日，并称二人同为微积分的创建人。*

**证明** 由定理 1，$G(x)=\displaystyle\int_a^x f(t)\,\mathrm dt$ 也是 $f(x)$ 的一个原函数，因而存在常数 $C$，使得

$$
G(x)=\int_a^x f(t)\,\mathrm dt=F(x)+C.
$$

于是

$$
\int_a^b f(t)\,\mathrm dt=G(b)-G(a)=F(b)-F(a)=\Bigl.F(x)\Bigr|_a^b.
$$

> **关键结论**：定理 2 相比前面那个“弱版本”，把两个难验证的条件换成了一个容易验证的条件：$f$ 连续。连续性同时保证了两件事——可积（第 24 讲的定理 1），以及原函数存在（本讲定理 1）。这就是它成为“基本定理”的原因。

课件据此给出两条注记：

- 函数 $f(x)$ 连续既保证了可积性，也确保了原函数（不一定初等）的存在性；
- 若通过求不定积分的方法能求出一个原函数，则利用该定理可方便地求出积分值。

> **补充说明**：求出一个原函数 $F$ 后代入上下限相减。求不定积分时加的常数 $C$ 会在相减时消去。

## 变上下限积分函数求导

定理 1 只处理上限是 $x$ 的情形，即 $\displaystyle\frac{\mathrm d}{\mathrm dx}\int_a^x f(t)\,\mathrm dt=f(x)$。若上下限都是 $x$ 的函数，要用复合函数求导。

**定理** 设在 $[a,b]$ 上，$\varphi(x)$、$\psi(x)$ 可导，$f(x)$ 连续，则

$$
\frac{\mathrm d}{\mathrm dx}\int_{\varphi(x)}^{\psi(x)}f(t)\,\mathrm dt
=f\bigl(\psi(x)\bigr)\psi'(x)-f\bigl(\varphi(x)\bigr)\varphi'(x).
$$

**证明** 设 $F$ 是 $f$ 的一个原函数，则

$$
\int_{\varphi(x)}^{\psi(x)}f(t)\,\mathrm dt=F\bigl(\psi(x)\bigr)-F\bigl(\varphi(x)\bigr).
$$

两边对 $x$ 求导，用链式法则：

$$
\frac{\mathrm d}{\mathrm dx}\int_{\varphi(x)}^{\psi(x)}f(t)\,\mathrm dt
=F'\bigl(\psi(x)\bigr)\psi'(x)-F'\bigl(\varphi(x)\bigr)\varphi'(x)
=f\bigl(\psi(x)\bigr)\psi'(x)-f\bigl(\varphi(x)\bigr)\varphi'(x).
$$

> **误区**：上限项乘上限的导数，下限项乘下限的导数后取负号。使用公式时，$f$ 应在包含两个积分限值域的区间上连续，才能在这整个区间上应用原函数和变限求导。

**例 1** 设 $x>0$，计算 $F(x)=\displaystyle\int_0^{x^2}\sin\sqrt t\,\mathrm dt$ 的导数；并求 $\displaystyle\lim_{x\to0^+}\frac{\int_0^{x^2}\sin\sqrt t\,\mathrm dt}{x^3}$。

**解**（1）上限是 $x^2$，被积函数是 $\sin\sqrt t$，所以

$$
F'(x)=\bigl(\sin\sqrt{x^2}\bigr)(x^2)'=2x\sin x.
$$

> **误区**：$\sqrt{x^2}=|x|$，在题设 $x>0$ 时可写成 $x$。若改在 $x<0$ 讨论，则 $\sin\sqrt{x^2}=\sin(-x)=-\sin x$，导数为 $-2x\sin x$。

（2）先说明为什么是待定型：由于 $\displaystyle\int_a^a f(x)\,\mathrm dx=0$，当 $x\to0^+$ 时分子 $\displaystyle\int_0^{x^2}\sin\sqrt t\,\mathrm dt\to0$，分母 $x^3\to0$，所以这是 $\dfrac00$ 待定型。由 L'Hospital 法则，分子求导用上面的公式：

$$
\lim_{x\to0^+}\frac{\int_0^{x^2}\sin\sqrt t\,\mathrm dt}{x^3}
=\lim_{x\to0^+}\frac{2x\sin x}{3x^2}
=\lim_{x\to0^+}\frac{2\sin x}{3x}
=\frac23.
$$

> **补充说明**：这里只求导数和极限，变限求导可以直接得到洛必达法则所需的分子导数。若要求出积分本身，可先令 $u=\sqrt t$，再对 $2u\sin u$ 分部积分。

## 直接用 N–L 公式计算

有了定理 2，计算定积分就变成“求原函数 + 代端点”。下面几例覆盖幂函数、三角函数和需要先做几何观察的情形。

**例 2** 计算 $\displaystyle\int_0^1 x^\alpha\,\mathrm dx$，$\alpha>0$。

**解** 因为 $\displaystyle\int x^\alpha\,\mathrm dx=\frac1{\alpha+1}x^{\alpha+1}+C$，取 $F(x)=\dfrac1{\alpha+1}x^{\alpha+1}$，由 N–L 公式，

$$
\int_0^1 x^\alpha\,\mathrm dx=\left.\frac1{\alpha+1}x^{\alpha+1}\right|_0^1
=\frac1{\alpha+1}-0=\frac1{\alpha+1}.
$$

> **补充说明**：$\alpha>0$ 保证 $x^\alpha$ 取 $x=0$ 时的值为 $0$ 后在 $[0,1]$ 上连续。$\alpha=0$ 按常函数 $1$ 处理；$\alpha<0$ 时 $x^\alpha$ 在 $0$ 附近无界，须作为反常积分另行讨论。代入 $\alpha=2$ 和 $\alpha=\frac12$ 得到引例 1、2 的结果 $\frac13$ 和 $\frac23$。

**例 3** 求 $\displaystyle\int_0^\pi\sin x\,\mathrm dx$。

**解** $-\cos x$ 是 $\sin x$ 的一个原函数，所以

$$
\int_0^\pi\sin x\,\mathrm dx=\left.-\cos x\right|_0^\pi=-\cos\pi+\cos0=2.
$$

同一个积分按定义可以写成

$$
\int_0^\pi\sin x\,\mathrm dx=\lim_{n\to\infty}\frac\pi n\sum_{i=1}^n\sin\frac{i\pi}{n},
$$

按定义还需求和并取极限；用牛顿–莱布尼兹公式只需找原函数并代入端点。课件把按定义这条路写成「$=\cdots?$」，留作对照。

![正弦曲线，标出 x=0、π/2、π 三个取样点](/images/campus-mathematical-analysis/lecture25-p12-sine-riemann.webp)

*图 5：课件在例 3 旁附的正弦曲线，标出 $x=0,\dfrac\pi2,\pi$ 三个取样点；$[0,\pi]$ 上曲线全在 $x$ 轴上方，面积就是积分值。*

> **补充说明**：按定义的那个和也能算出具体数值。由恒等式 $\displaystyle\sum_{i=1}^n\sin\frac{i\pi}{n}=\cot\frac{\pi}{2n}$，得 $\displaystyle\lim_{n\to\infty}\frac\pi n\cot\frac{\pi}{2n}=\lim_{n\to\infty}2\cdot\frac{\pi}{2n}\cot\frac{\pi}{2n}=2$（把 $\dfrac{\pi}{2n}$ 看成整体，用 $\lim_{u\to0}u\cot u=1$），与 N–L 公式的结果一致。这一步要凑出三角和公式，正是定义法难走的地方。

**例 4** 计算 $\displaystyle\int_0^a\sqrt{a^2-x^2}\,\mathrm dx$，$a>0$。

**解** 被积函数的原函数是

$$
\frac12\left(x\sqrt{a^2-x^2}+a^2\arcsin\frac xa\right),
$$

由 N–L 公式，

$$
\int_0^a\sqrt{a^2-x^2}\,\mathrm dx
=\left.\left(\frac12x\sqrt{a^2-x^2}+\frac{a^2}{2}\arcsin\frac xa\right)\right|_0^a
=\frac{a^2}{2}\arcsin1=\frac{\pi a^2}{4}.
$$

![半径为 a 的圆，第一象限部分涂色](/images/campus-mathematical-analysis/lecture25-p13-quarter-circle.webp)

*图 6：被积函数 $y=\sqrt{a^2-x^2}$ 是上半圆周，在 $[0,a]$ 上的积分就是第一象限那块四分之一圆的面积。*

> **补充说明**：原函数里的 $\arcsin\dfrac xa$ 来自三角换元 $x=a\sin t$。例 11 用另一种三角换元计算同一个四分之一圆的面积。

**例 5** 计算 $\displaystyle\lim_{n\to\infty}\left(\frac1{n+1}+\frac1{n+2}+\cdots+\frac1{2n}\right)$。

**解** 先把和式改写成 Riemann 和的形式：

$$
\frac1{n+1}+\frac1{n+2}+\cdots+\frac1{2n}
=\frac1n\left(\frac1{1+\frac1n}+\frac1{1+\frac2n}+\cdots+\frac1{1+\frac nn}\right).
$$

这相当于在 $[0,1]$ 上对 $f(x)=\dfrac1{1+x}$ 作 $\Delta x_i=\dfrac1n$ 的等距分割，并在小区间 $[x_{i-1},x_i]$ 上取右端点 $\xi_i=x_i$ 得到的 Riemann 和。于是

$$
\lim_{n\to\infty}\left(\frac1{n+1}+\cdots+\frac1{2n}\right)
=\lim_{\lambda\to0}\sum_{i=1}^n\frac1{1+\xi_i}\Delta x_i
=\int_0^1\frac{\mathrm dx}{1+x}
=\Bigl.\ln(1+x)\Bigr|_0^1=\ln2.
$$

> **补充说明**：把通项写成 $\dfrac1{n+i}=\dfrac1n\cdot\dfrac1{1+\frac in}$，就能认出分割宽度 $\dfrac1n$ 和右端点 $\dfrac in$。若 $g$ 在 $[0,1]$ 上 Riemann 可积，形如 $\dfrac1n\sum_{i=1}^n g\left(\dfrac in\right)$ 的和收敛到 $\int_0^1g(x)\,\mathrm dx$。
>
> 也可以把和式写成 $H_{2n}-H_n$。由调和数的渐近式 $H_n=\ln n+\gamma+o(1)$，同样得到 $\ln2$。

## 定积分的分部积分法

对连续函数而言，定积分的计算与不定积分的求解密切相关，不定积分的运算法则可直接推出相应定积分的运算法则，只多了代上下限这一步。

由不定积分的分部积分公式 $\displaystyle\int uv'\,\mathrm dx=uv-\int vu'\,\mathrm dx$ 可得定积分的分部积分公式。

**定理 3** 设 $u(x)$、$v(x)$ 在 $[a,b]$ 上有连续导数，则

$$
\int_a^b u(x)v'(x)\,\mathrm dx
=\Bigl.[u(x)v(x)\Bigr]_a^b-\int_a^b v(x)u'(x)\,\mathrm dx,
$$

或写成微分形式

$$
\int_a^b u\,\mathrm dv=\Bigl.[uv\Bigr]_a^b-\int_a^b v\,\mathrm du.
$$

**例 6** 求由曲线 $y=x\sin x$（$0\le x\le\pi$）和 $x$ 轴围成的面积。

**解** 由定积分的几何意义，$[0,\pi]$ 上 $x\sin x\ge0$，面积就是积分值。应用分部积分公式，取 $u=x$、$\mathrm dv=\sin x\,\mathrm dx$，则 $\mathrm du=\mathrm dx$、$v=-\cos x$：

$$
S=\int_0^\pi x\sin x\,\mathrm dx
=\Bigl.(-x\cos x)\Bigr|_0^\pi+\int_0^\pi\cos x\,\mathrm dx
=\pi+\Bigl.\sin x\Bigr|_0^\pi=\pi.
$$

代上限 $\pi$ 时 $-x\cos x=\pi$，代下限 $0$ 时为 $0$；后面那个积分 $\displaystyle\int_0^\pi\cos x\,\mathrm dx=0$。所以面积是 $\pi$。

![曲线 y=x·sin x 在 [0,π] 上与 x 轴围成的区域](/images/campus-mathematical-analysis/lecture25-p16-xsinx-area.webp)

*图 7：例 6 要算的面积。曲线在 $[0,\pi]$ 上始终非负，因此面积等于积分值，不需要分段处理。*

**例 7（Wallis 公式）** 求 $I_n=\displaystyle\int_0^{\frac\pi2}\sin^n x\,\mathrm dx$，$n=0,1,2,\cdots$。

**解** 利用递推关系式求解。首先算初值：

$$
I_0=\int_0^{\frac\pi2}\mathrm dx=\frac\pi2,\qquad
I_1=\int_0^{\frac\pi2}\sin x\,\mathrm dx=1.
$$

对 $n\ge2$，把 $\sin^n x$ 拆成 $\sin^{n-1}x\cdot\sin x$，并把 $\sin x\,\mathrm dx$ 凑成 $-\mathrm d(\cos x)$：

$$
I_n=-\int_0^{\frac\pi2}\sin^{n-1}x\,\mathrm d(\cos x)
=-\Bigl.\sin^{n-1}x\cos x\Bigr|_0^{\frac\pi2}
+(n-1)\int_0^{\frac\pi2}\sin^{n-2}x\cos^2x\,\mathrm dx.
$$

边界项在两端都是 $0$（$x=0$ 时 $\sin^{n-1}x=0$，$x=\dfrac\pi2$ 时 $\cos x=0$）。再用 $\cos^2x=1-\sin^2x$：

$$
I_n=(n-1)\int_0^{\frac\pi2}\sin^{n-2}x\,(1-\sin^2x)\,\mathrm dx=(n-1)(I_{n-2}-I_n).
$$

移项得递推关系

$$
I_n=\frac{n-1}{n}I_{n-2}\qquad(n\ge2).
$$

对 $n\ge2$ 按奇偶反复降阶，并规定 $0!!=1$，得到

$$
\int_0^{\frac\pi2}\sin^n x\,\mathrm dx=
\begin{cases}
\dfrac{n-1}{n}\cdot\dfrac{n-3}{n-2}\cdots\dfrac12\cdot\dfrac\pi2
=\dfrac{(n-1)!!}{n!!}\cdot\dfrac\pi2, & n\ \text{为偶数},\\[3mm]
\dfrac{n-1}{n}\cdot\dfrac{n-3}{n-2}\cdots\dfrac23\cdot1
=\dfrac{(n-1)!!}{n!!}\cdot1, & n\ \text{为奇数}.
\end{cases}
$$

**怎么想到这样做**：被积函数是同一个因子的幂，且每分部一次幂次降两阶，最后回到 $I_n$ 自身，形成递推。判断“该分部”的信号是：$\sin^{n-1}x$ 求导后仍是指数形式，而 $\sin x\,\mathrm dx$ 容易积分。偶数情形最终落到 $I_0=\dfrac\pi2$，奇数情形落到 $I_1=1$，所以两行的尾因子不同。

## 定积分的换元积分法

**定理 4** 设 $f(x)$ 在区间 $[a,b]$ 上连续，$x=\varphi(t)$ 在区间 $[\alpha,\beta]$（**或区间 $[\beta,\alpha]$**）上有连续导数，且满足 $\varphi(\alpha)=a$ 和 $\varphi(\beta)=b$，则

$$
\int_a^b f(x)\,\mathrm dx=\int_\alpha^\beta f\bigl(\varphi(t)\bigr)\varphi'(t)\,\mathrm dt.
$$

**证明** 设 $F'(x)=f(x)$。由复合求导：$\bigl[F(\varphi(t))\bigr]'=f(\varphi(t))\varphi'(t)$。按 N–L 公式，则有

$$
\int_\alpha^\beta f\bigl(\varphi(t)\bigr)\varphi'(t)\,\mathrm dt
=F\bigl(\varphi(\beta)\bigr)-F\bigl(\varphi(\alpha)\bigr)
=F(b)-F(a)
=\int_a^b f(x)\,\mathrm dx.
$$

> **关键结论**（课件原注的三条）
>
> - 无需求出 $f(x)$ 的原函数，换元后只需求定积分 $\displaystyle\int_\alpha^\beta f(\varphi(t))\varphi'(t)\,\mathrm dt$ 的值；
> - $\varphi(t)$ 不要求具有反函数，且其值域可以比 $[a,b]$ 大，但需包含在 $f$ 的自然定义域内；
> - 不要求 $\alpha<\beta$，但要确保积分上、下限的对应：$\varphi(\alpha)=a$ 和 $\varphi(\beta)=b$。

> **理解关键**（为什么可以不要反函数）
>
> 证明只走两步：先对 $F(\varphi(t))$ 用复合求导，再对右端用 N–L 公式。全过程没有解出 $t=\varphi^{-1}(x)$，也没有用到 $\varphi$ 的单调性，所以“$\varphi$ 有反函数”从来不是换元法的前提。定理中写“或区间 $[\beta,\alpha]$”，正是为了在 $\alpha>\beta$ 时仍有一个合法的导数区间：此时右边的积分下限大于上限，N–L 公式照样成立，只是沿 $t$ 的反方向累加。
>
> 如果 $\varphi$ 的值域超出 $[a,b]$，课件备注要求 $f$ 在该值域上有定义。要直接沿用上述原函数证明，可进一步要求 $f$ 在包含整个值域的区间上连续。

**例 9** 求 $\displaystyle\int_1^2\frac{\mathrm dx}{x(1+x^4)}$。

**解** 令 $x=\varphi(t)=t^{\frac14}$，于是 $\mathrm dx=\frac14t^{-\frac34}\,\mathrm dt$。

因为 $\varphi(1)=1$，$\varphi(16)=2$，所以积分区间由 $x\in[1,2]$ 变为 $t\in[1,16]$。应用换元积分公式，

$$
\int_1^2\frac{\mathrm dx}{x(1+x^4)}
=\int_1^{16}\frac{\frac14t^{-\frac34}\,\mathrm dt}{t^{\frac14}(1+t)}
=\int_1^{16}\frac{\mathrm dt}{4t(1+t)}
=\left.\frac14\ln\frac{t}{1+t}\right|_1^{16}
=\frac14\ln\frac{32}{17}.
$$

本题也可以对积分作如下的变形（“凑”微分），然后令 $x^4=t$ 进行换元积分。

$$
\int_1^2\frac{\mathrm dx}{x(1+x^4)}
=\int_1^2\frac{\mathrm d(x^4)}{4x^4(1+x^4)}.
$$

> **补充说明**（两种换元其实是同一件事）
>
> 先令 $x=t^{\frac{1}{4}}$，等价于令 $t=x^4$：$x>0$ 时 $x=t^{\frac{1}{4}}$，$\mathrm dx=\frac14t^{-\frac{3}{4}}\,\mathrm dt$。前一种写法让分子 $\mathrm dx$ 中的 $t^{-\frac{3}{4}}$ 除以分母的 $x=t^{\frac{1}{4}}$，指数相减得 $t^{-1}$，根式一次消掉；后一种写法把 $4x^3\,\mathrm dx$ 直接凑成 $\mathrm d(x^4)$，一步到位。
>
> 两种写法都必须把 $x$ 的区间 $[1,2]$ 换成 $t$ 的区间 $[1,16]$。被积函数换成了 $t$、积分限还留着 $x$ 的数值，是换元法最常见的失误。

**例 10** 求 $\displaystyle\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx$。

**解法一** 对积分作如下的变形

$$
\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
=-\int_0^{\frac\pi2}(1-\cos^2x)\cos^4x\,\mathrm d(\cos x).
$$

令 $\cos x=t$，因为当 $x=0$ 时 $t=1$，当 $x=\frac\pi2$ 时 $t=0$，于是

$$
\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
=-\int_1^0(1-t^2)t^4\,\mathrm dt
=\int_0^1(t^4-t^6)\,\mathrm dt
=\frac{2}{35}.
$$

> **误区**（课件原注）
>
> 注意换元后的积分上、下限的对应，避免如下错误求解：
>
> $$
> \int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
> =-\int_0^1(1-t^2)t^4\,\mathrm dt
> =-\frac{2}{35}.
> $$
>
> 错在没有换限：$x$ 从 $0$ 到 $\frac\pi2$ 时 $t=\cos x$ 从 $1$ 降到 $0$，下限应是 $1$、上限应是 $0$。把 $-\int_1^0$ 改成 $-\int_0^1$，等于把区间方向又翻了一次，符号自然相反。

**解法二** 利用例 7 得到的 $\displaystyle\int_0^{\frac\pi2}\sin^nx\,\mathrm dx$ 的求解公式

$$
\begin{aligned}
\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
&=\int_0^{\frac\pi2}\sin^3x(1-\sin^2x)^2\,\mathrm dx\\
&=\int_0^{\frac\pi2}(\sin^3x-2\sin^5x+\sin^7x)\,\mathrm dx
=\frac23-2\cdot\frac{4\cdot2}{5\cdot3}+\frac{6\cdot4\cdot2}{7\cdot5\cdot3}
=\frac{2}{35}.
\end{aligned}
$$

> **补充说明**（两种解法的分工）
>
> 解法一处理“$\sin$ 奇次、$\cos$ 偶次”：拆出一个 $\sin x$ 与 $\mathrm dx$ 凑成 $-\mathrm d(\cos x)$，剩下的 $\sin^2x$ 写成 $1-\cos^2x$，整个被积函数化为 $t$ 的多项式。
>
> 解法二把 $\cos^4x$ 全换成 $(1-\sin^2x)^2$，展开后每一项都是 $\sin^k x$ 的形式，再逐项套用例 7 的 Wallis 公式。式中的 $\frac23$、$\frac{4\cdot2}{5\cdot3}$、$\frac{6\cdot4\cdot2}{7\cdot5\cdot3}$ 分别对应 $I_3$、$I_5$、$I_7$（$I_1=1$），第二项前的系数 $2$ 来自展开式里的 $-2\sin^5x$。两法结果都是 $\frac{2}{35}$，可以互相验算。

> **关键结论**（课件原注）
>
> 利用换元法可证明
>
> $$
> \int_0^{\frac\pi2}\cos^nx\,\mathrm dx=\int_0^{\frac\pi2}\sin^nx\,\mathrm dx.
> $$

> **补充证明**（取 $x=\frac\pi2-t$）
>
> 令 $x=\frac\pi2-t$，则 $\mathrm dx=-\mathrm dt$，$x$ 从 $0$ 到 $\frac\pi2$ 时 $t$ 从 $\frac\pi2$ 到 $0$，且 $\cos^n\left(\frac\pi2-t\right)=\sin^nt$。于是
>
> $$
> \int_0^{\frac\pi2}\cos^nx\,\mathrm dx
> =\int_{\frac\pi2}^0\sin^nt\,(-\mathrm dt)
> =\int_0^{\frac\pi2}\sin^nt\,\mathrm dt.
> $$
>
> $\mathrm dt$ 前的负号把积分限从 $\left[\frac\pi2,0\right]$ 翻回 $\left[0,\frac\pi2\right]$，两个负号恰好抵消。这也说明右端的 $\sin^n$ 与左端的 $\cos^n$ 在 $\left[0,\frac\pi2\right]$ 上积分相同，例 7 的公式对余弦同样适用。

**课堂练习** 求 $\displaystyle\int_0^1(1-t^2)^n\,\mathrm dt$。

> **补充解答**（令 $t=\sin\theta$）
>
> 令 $t=\sin\theta$，$\mathrm dt=\cos\theta\,\mathrm d\theta$，$t$ 从 $0$ 到 $1$ 时 $\theta$ 从 $0$ 到 $\frac\pi2$，于是
>
> $$
> \int_0^1(1-t^2)^n\,\mathrm dt
> =\int_0^{\frac\pi2}\cos^{2n}\theta\cdot\cos\theta\,\mathrm d\theta
> =\int_0^{\frac\pi2}\cos^{2n+1}\theta\,\mathrm d\theta
> =\frac{(2n)!!}{(2n+1)!!}.
> $$
>
> 最后一步用例 7 的奇数情形：$2n+1$ 为奇数，尾因子为 $1$，分子是 $(2n)!!$、分母是 $(2n+1)!!$。这里的 $t$ 只是积分变量，与例 10 换元后令 $\cos x=t$ 的 $t$ 没有关系。

**例 11** 求半径为 $a$ 的圆的面积。

**解** 设圆的方程为 $x^2+y^2=a^2$，利用对称性，只需求它在第一象限部分的面积（如图）。在第一象限，它的方程是 $y=\sqrt{a^2-x^2}$，$x\in[0,a]$，因此，相应的面积应为 $\displaystyle\int_0^a\sqrt{a^2-x^2}\,\mathrm dx$。

![半径为 a 的圆，第一象限部分以黄色标出](/images/campus-mathematical-analysis/lecture25-p22-circle-area.webp)

*图 8：半径为 $a$ 的圆。黄色区域为整圆面积的四分之一。*

令 $x=a\cos t$，于是 $\mathrm dx=-a\sin t\,\mathrm dt$，积分区间由 $x\in[0,a]$ 变为 $t\in\left[\frac\pi2,0\right]$，于是

$$
\int_0^a\sqrt{a^2-x^2}\,\mathrm dx
=-a^2\int_{\frac\pi2}^0\sin^2t\,\mathrm dt
=a^2\int_0^{\frac\pi2}\sin^2t\,\mathrm dt.
$$

由 $\sin^2t=\dfrac{1-\cos 2t}{2}$ 得

$$
a^2\int_0^{\frac\pi2}\sin^2t\,\mathrm dt
=\frac{a^2}{2}\left(t-\frac{\sin2t}{2}\right)\Big|_0^{\frac\pi2}
=\frac{\pi a^2}{4}.
$$

> **补充说明**　课件括号内的 $a$ 和加号应分别为 $t$ 和减号。

所以，整个圆的面积为 $S=\pi a^2$。

也可直接用公式 $\displaystyle\int_0^{\frac\pi2}\sin^2t\,\mathrm dt=\frac{1!!}{2!!}\cdot I_0=\frac{\pi}{4}$（$I_0=\frac\pi2$）。

> **补充说明**（与例 4 对照）
>
> 例 4 直接用原函数 $\frac12\left(x\sqrt{a^2-x^2}+a^2\arcsin\frac xa\right)$ 代端点，本例先换元成 $a^2\sin^2t$ 再用 Wallis 公式，两者算的是同一个四分之一圆。记不住 $\arcsin$ 的原函数时，三角换元是更稳的路；反过来，若只需 $\sqrt{a^2-x^2}$ 的积分且原函数记得牢，直接代端点更快。
>
> 换元也可以取 $x=a\sin t$：此时 $x\in[0,a]$ 对应 $t\in\left[0,\frac\pi2\right]$，与 $x=a\cos t$ 的区间方向相反，代值结果相同。

**例 12** 计算 $\displaystyle\int_{\ln2}^1\frac{\mathrm dx}{\sqrt{e^x-1}}$。

**解** 作变换 $\sqrt{e^x-1}=u$，则 $x=\ln(1+u^2)$，$\mathrm dx=\frac{2u}{1+u^2}\,\mathrm du$。

当 $x$ 从 $\ln2$ 变到 $1$ 时，$u$ 从 $1$ 变到 $\sqrt{e-1}$。于是

$$
\int_{\ln2}^1\frac{\mathrm dx}{\sqrt{e^x-1}}
=\int_1^{\sqrt{e-1}}\frac{2u\,\mathrm du}{u(1+u^2)}
=2\int_1^{\sqrt{e-1}}\frac{\mathrm du}{1+u^2}
=2\arctan u\Big|_1^{\sqrt{e-1}}
=2\arctan\sqrt{e-1}-\frac\pi2.
$$

> **补充说明**（为什么整体设元）
>
> 根号里是 $e^x-1$，把整个根号设为 $u$，$e^x=1+u^2$ 就能解出 $x=\ln(1+u^2)$，$\mathrm dx$ 也随之变成 $u$ 的有理式，一次换元到底。若只令 $e^x=t$，会得到 $\displaystyle\int\frac{\mathrm dt}{t\sqrt{t-1}}$，还要再换一次。
>
> 换限要逐个代：$x=\ln2$ 对应 $u=\sqrt{e^{\ln2}-1}=1$，$x=1$ 对应 $u=\sqrt{e-1}$。$x$ 的上限 $1$ 不能直接搬成 $u$ 的上限。

**例 13** 设

$$
f(x)=
\begin{cases}
\sin\dfrac x2, & x\ge0,\\[2mm]
x\arctan x, & x<0.
\end{cases}
$$

计算 $\displaystyle I=\int_0^{\pi+1}f(x-1)\,\mathrm dx$。

**解** 作变换 $x-1=u$ 得

$$
\begin{aligned}
I&=\int_0^{\pi+1}f(x-1)\,\mathrm dx
=\int_{-1}^{\pi}f(u)\,\mathrm du
=\int_{-1}^0f(u)\,\mathrm du+\int_0^\pi f(u)\,\mathrm du\\
&=\int_{-1}^0u\arctan u\,\mathrm du+\int_0^\pi\sin\frac u2\,\mathrm du
=I_1+I_2.
\end{aligned}
$$

$$
\begin{aligned}
I_1&=\frac12\int_{-1}^0\arctan u\,\mathrm d(u^2)
=\frac12u^2\arctan u\Big|_{-1}^0-\frac12\int_{-1}^0\frac{u^2}{1+u^2}\,\mathrm du\\
&=\frac\pi8-\frac12\int_{-1}^0\left(1-\frac1{1+u^2}\right)\mathrm du
=\frac\pi8-\frac12(u-\arctan u)\Big|_{-1}^0
=\frac\pi4-\frac12,
\end{aligned}
$$

$$
I_2=\int_0^\pi\sin\frac u2\,\mathrm du
=-2\cos\frac u2\Big|_0^\pi
=2.
$$

于是，$I=I_1+I_2=\frac\pi4+\frac32$。

> **补充说明**（拆段与分部的动机）
>
> 被积函数是 $f(x-1)$，平移 $x-1=u$ 后区间成为 $[-1,\pi]$，正好跨过 $f$ 的分段点 $u=0$，所以必须拆成 $[-1,0]$ 与 $[0,\pi]$ 两段，分别用 $x\arctan x$ 与 $\sin\frac x2$ 的表达式。
>
> $I_1$ 里 $u\arctan u$ 的搭配适合分部：把 $\arctan u$ 留作求导对象，把 $u\,\mathrm du$ 凑成 $\frac12\mathrm d(u^2)$。分部后的 $\frac{u^2}{1+u^2}$ 再拆成 $1-\frac1{1+u^2}$，这是有理式降次的标准做法。代下限时注意 $\frac12u^2\arctan u$ 在 $u=-1$ 处为 $-\frac\pi8$，减去它才得到 $+\frac\pi8$。

**例 14** 计算 $\displaystyle I=\int_0^1\frac{\ln(1+x)}{1+x^2}\,\mathrm dx$。

**解** 作变换 $x=\tan t$，则 $\mathrm dx=\sec^2t\,\mathrm dt$。于是

$$
\begin{aligned}
I&=\int_0^{\frac\pi4}\ln(1+\tan t)\,\mathrm dt
=\int_0^{\frac\pi4}\ln\frac{\sin t+\cos t}{\cos t}\,\mathrm dt\\
&=\int_0^{\frac\pi4}\ln\frac{\sqrt2\cos\left(\frac\pi4-t\right)}{\cos t}\,\mathrm dt\\
&=\int_0^{\frac\pi4}\ln\sqrt2\,\mathrm dt
+\int_0^{\frac\pi4}\ln\cos\left(\frac\pi4-t\right)\mathrm dt
-\int_0^{\frac\pi4}\ln\cos t\,\mathrm dt.
\end{aligned}
$$

对上式第二个积分作变量代换 $u=\frac\pi4-t$ 得

$$
\int_0^{\frac\pi4}\ln\cos\left(\frac\pi4-t\right)\mathrm dt
=\int_{\frac\pi4}^0\ln\cos u\,(-\mathrm du)
=\int_0^{\frac\pi4}\ln\cos u\,\mathrm du.
$$

因此

$$
\begin{aligned}
I&=\int_0^{\frac\pi4}\ln\sqrt2\,\mathrm dt
+\int_0^{\frac\pi4}\ln\cos u\,\mathrm du
-\int_0^{\frac\pi4}\ln\cos t\,\mathrm dt\\
&=\int_0^{\frac\pi4}\ln\sqrt2\,\mathrm dt
=\frac\pi8\ln2.
\end{aligned}
$$

> **补充说明**（三步各自的作用）
>
> 第一步，分母 $1+x^2$ 提示 $x=\tan t$，$\mathrm dx=\sec^2t\,\mathrm dt$ 与分母约掉，被积函数变成 $\ln(1+\tan t)$。第二步，把 $1+\tan t$ 通分成 $\frac{\sin t+\cos t}{\cos t}$，再用辅助角公式写成 $\sqrt2\cos\left(\frac\pi4-t\right)$：分子里的 $\sqrt2$ 是常数，$\cos\left(\frac\pi4-t\right)$ 则留下一个与 $\cos t$ 同形的因子。第三步，用 $u=\frac\pi4-t$ 把 $\ln\cos\left(\frac\pi4-t\right)$ 翻成 $\ln\cos u$，与第三项逐字相同，正好抵消，只剩 $\ln\sqrt2$ 的积分。
>
> 这类题的通法是：先用换元把结构变简单，再制造“同形但方向相反”的两项，让它们相消。

**例 15** 计算 $\displaystyle\int_0^{\frac\pi2}\frac{\sin^2x}{\sin x+\cos x}\,\mathrm dx$。

**解** 作变量代换 $x=\frac\pi2-t$，得到

$$
\int_0^{\frac\pi2}\frac{\sin^2x}{\sin x+\cos x}\,\mathrm dx
=\int_0^{\frac\pi2}\frac{\cos^2t}{\sin t+\cos t}\,\mathrm dt.
$$

因此

$$
\begin{aligned}
I&=\int_0^{\frac\pi2}\frac{\sin^2x}{\sin x+\cos x}\,\mathrm dx
=\frac12\left(\int_0^{\frac\pi2}\frac{\sin^2x}{\sin x+\cos x}\,\mathrm dx+\int_0^{\frac\pi2}\frac{\cos^2x}{\sin x+\cos x}\,\mathrm dx\right)\\
&=\frac12\int_0^{\frac\pi2}\frac{1}{\sin x+\cos x}\,\mathrm dx
=\frac{1}{2\sqrt2}\int_0^{\frac\pi2}\frac{1}{\sin\left(x+\frac\pi4\right)}\,\mathrm dx\\
&=\frac{1}{2\sqrt2}\int_{\frac\pi4}^{\frac{3\pi}{4}}\frac{1}{\sin x}\,\mathrm dx
=\frac{1}{2\sqrt2}\left(\ln\frac{1-\cos x}{\sin x}\right)\Big|_{\frac\pi4}^{\frac{3\pi}{4}}
=\frac{1}{\sqrt2}\ln(1+\sqrt2).
\end{aligned}
$$

> **补充说明**（分母不变、分子互换）
>
> 分母 $\sin x+\cos x$ 在 $x\mapsto\frac\pi2-x$ 下不变：$\sin\left(\frac\pi2-t\right)+\cos\left(\frac\pi2-t\right)=\cos t+\sin t$；分子 $\sin^2x$ 却变成 $\cos^2t$。所以原积分 $I$ 也等于把分子换成 $\cos^2x$ 的同一个积分。两式相加，分子成为 $\sin^2x+\cos^2x=1$，分母不变，$I$ 就被解出来了。
>
> 最后一步用了 $\displaystyle\int\frac{\mathrm dx}{\sin x}=\ln\left|\tan\frac x2\right|=\ln\frac{1-\cos x}{\sin x}$。在 $\left[\frac\pi4,\frac{3\pi}{4}\right]$ 上 $\sin x>0$、$1-\cos x>0$，绝对值可以去掉。代值后两端之比为 $\frac{1+\sqrt2}{\sqrt2-1}=(1+\sqrt2)^2$，对数差是 $2\ln(1+\sqrt2)$，再乘 $\frac{1}{2\sqrt2}$ 得 $\frac{1}{\sqrt2}\ln(1+\sqrt2)$。

## 对称区间与周期区间

定积分还有两条由换元法直接推出的性质，分别处理对称区间与周期区间。

**定理 5** 设 $f(x)$ 在对称区间 $[-a,a]$ 上可积，

（1）若 $f(x)$ 是偶函数，则成立 $\displaystyle\int_{-a}^a f(x)\,\mathrm dx=2\int_0^a f(x)\,\mathrm dx$；

（2）若 $f(x)$ 是奇函数，则成立 $\displaystyle\int_{-a}^a f(x)\,\mathrm dx=0$。

**证明** 由 $\displaystyle\int_{-a}^a f(x)\,\mathrm dx=\int_{-a}^0 f(x)\,\mathrm dx+\int_0^a f(x)\,\mathrm dx$，对 $\displaystyle\int_{-a}^0 f(x)\,\mathrm dx$ 作变量代换 $x=-t$，得

$$
\int_{-a}^0f(x)\,\mathrm dx
=-\int_a^0f(-t)\,\mathrm dt
=\begin{cases}
\displaystyle\int_0^af(x)\,\mathrm dx, & f(x)\ \text{为偶函数},\\[2mm]
-\displaystyle\int_0^af(x)\,\mathrm dx, & f(x)\ \text{为奇函数},
\end{cases}
$$

从而定理得证。

> **补充说明**（两个容易漏的细节）
>
> 一是 $-\int_a^0=\int_0^a$：代换 $x=-t$ 后 $\mathrm dx=-\mathrm dt$，上下限由 $[-a,0]$ 变成 $[a,0]$，负号与倒序的限一起把积分翻回 $[0,a]$。二是 $f(-t)$ 要按奇偶性改写：偶函数 $f(-t)=f(t)$，奇函数 $f(-t)=-f(t)$；改写后把哑变量 $t$ 换回 $x$，才能与第二段 $\int_0^af(x)\,\mathrm dx$ 直接相加。
>
> 定理只要求 $f$ 可积，并不要求连续，证明只用了区间可加性和换元。对称性改变的是计算量，不是可积性条件。

**定理 6** 设 $f(x)$ 是以 $T$ 为周期的可积函数，则对任意 $a$，

$$
\int_a^{a+T}f(x)\,\mathrm dx=\int_0^Tf(x)\,\mathrm dx.
$$

**证明**

$$
\begin{aligned}
\int_a^{a+T}f(x)\,\mathrm dx
&=\int_a^0f(x)\,\mathrm dx+\int_0^Tf(x)\,\mathrm dx+\int_T^{a+T}f(x)\,\mathrm dx\\
&=\int_a^0f(x)\,\mathrm dx+\int_0^Tf(x)\,\mathrm dx+\int_0^af(t+T)\,\mathrm dt\\
&=\int_0^Tf(x)\,\mathrm dx.
\end{aligned}
$$

> **补充说明**（第三段怎么消掉）
>
> 对第三段作代换 $x=t+T$：$\mathrm dx=\mathrm dt$，$x=T$ 对应 $t=0$，$x=a+T$ 对应 $t=a$，于是 $\displaystyle\int_T^{a+T}f(x)\,\mathrm dx=\int_0^af(t+T)\,\mathrm dt$。由 $f$ 以 $T$ 为周期，$f(t+T)=f(t)$，这一段等于 $\int_0^af(t)\,\mathrm dt$，也就是 $-\int_a^0f(x)\,\mathrm dx$，与第一段逐项抵消。
>
> 这里 $a$ 可正可负，代换与抵消对两种符号都成立，所以定理写“对任意 $a$”。直观上，周期函数在任意一个长度为 $T$ 的区间上积累的量都相同，起点不影响结果；这也是后面 Fourier 系数可以改在任意周期区间上积分的依据。

![微积分基本定理细条面积证明与奇偶及周期积分几何图解：左栏展示变上限积分增量 ΔF 等于窄条矩形 f(ξ)Δx，令 Δx→0 即得 F'(x)=f(x)；右栏上下分别展示奇函数在对称区间 −a 到 a 正负面积抵消为零，以及周期函数平移剪贴块 A 与块 A' 导出任意周期区间积分相等](/images/math-ma-lectures/36-ftc-area-strip-and-symmetry.svg)

*图：左栏把“积分的导数是原函数”还原成细条面积高度 f(ξ)→f(x)；右栏通过正负抵消与周期剪贴直观读懂对称区间与周期区间的化简规律。*

## 三角函数的正交性

**例 16** 证明函数 $\{1,\sin x,\cos x,\sin2x,\cos2x,\cdots,\sin nx,\cos nx,\cdots\}$ 是 $[-\pi,\pi]$ 上的正交函数列。

> **理解关键**（“正交函数列”的含义）
>
> 指这组函数中任意两个不同函数的乘积在 $[-\pi,\pi]$ 上积分为 $0$，而每个函数与自身的乘积积分不为 $0$。下面的证明分三组验证：$\sin$ 与 $\cos$ 之间、$\sin$ 与 $\sin$ 之间、$\cos$ 与 $\cos$ 之间。

**证明** 将 $1$ 记为 $\cos0x$。由于 $\sin mx\cos nx$ 是奇函数，$\forall m=1,2,\cdots$ 和 $\forall n=0,1,2,\cdots$，所以

$$
\int_{-\pi}^{\pi}\sin mx\cos nx\,\mathrm dx=0.
$$

其次，由于 $\sin mx\sin nx$ 是偶函数，$\forall m=1,2,\cdots$ 和 $\forall n=0,1,2,\cdots$，所以

$$
\begin{aligned}
\int_{-\pi}^{\pi}\sin mx\sin nx\,\mathrm dx
&=2\int_0^\pi\sin mx\sin nx\,\mathrm dx
=\int_0^\pi\bigl[\cos(m-n)x-\cos(m+n)x\bigr]\mathrm dx\\
&=\begin{cases}
\left[\dfrac{\sin(m-n)x}{m-n}-\dfrac{\sin(m+n)x}{m+n}\right]\Big|_0^\pi, & m\ne n,\\[3mm]
\left(x-\dfrac{\sin2mx}{2m}\right)\Big|_0^\pi, & m=n,
\end{cases}
=\begin{cases}
0, & m\ne n,\\
\pi, & m=n.
\end{cases}
\end{aligned}
$$

**续证** 同理可证，对任何 $m=0,1,2,\cdots$ 和 $n=0,1,2,\cdots$，有

$$
\int_{-\pi}^{\pi}\cos mx\cos nx\,\mathrm dx
=\begin{cases}
0, & m\ne n,\\
\pi, & m=n\ne0,\\
2\pi, & m=n=0.
\end{cases}
$$

所以，这组函数确是 $[-\pi,\pi]$ 上的正交函数列。

> **补充说明**（三组积分各自的来源）
>
> 第一组 $\sin mx\cos nx$ 不必计算：正弦是奇函数、余弦是偶函数，乘积为奇函数，由定理 5，它在对称区间 $[-\pi,\pi]$ 上的积分为 $0$。
>
> 第二组用积化和差：$\sin mx\sin nx=\frac12\bigl[\cos(m-n)x-\cos(m+n)x\bigr]$，而偶函数又给出 $\int_{-\pi}^{\pi}=2\int_0^\pi$，因子 $2$ 与 $\frac12$ 正好抵消，所以右端 $\int_0^\pi[\cos(m-n)x-\cos(m+n)x]\,\mathrm dx$ 前面没有系数。$m=n$ 时 $\cos(m-n)x=1$，被积函数成为 $1-\cos2mx$，积出 $\left(x-\frac{\sin2mx}{2m}\right)\Big|_0^\pi=\pi$；$m\ne n$ 时两个正弦在 $0$ 与 $\pi$ 处都为 $0$。
>
> 第三组同理：$\cos mx\cos nx=\frac12\bigl[\cos(m-n)x+\cos(m+n)x\bigr]$，抵消因子 $2$ 后是 $\int_0^\pi[\cos(m-n)x+\cos(m+n)x]\,\mathrm dx$。$m=n\ne0$ 时是 $\int_0^\pi(1+\cos2mx)\,\mathrm dx=\pi$；$m=n=0$ 时两个余弦都等于 $1$，积分成为 $\int_0^\pi2\,\mathrm dx=2\pi$。
>
> 把 $1$ 记作 $\cos0x$ 不只是记号上的方便：它让常数函数并入余弦族，第三组的三种情形（$m\ne n$、$m=n\ne0$、$m=n=0$）才能由同一个余弦公式统一写出。

> **误区**
>
> 余弦同名积分在 $m=n\ne0$ 时是 $\pi$，在 $m=n=0$ 时是 $2\pi$，差一倍；两者混用会让 Fourier 级数的常数项系数出错。另外，正交函数列还要求每个函数与自身的内积不为 $0$——本例中为 $\pi$ 或 $2\pi$——只验证“不同函数的乘积积分为 $0$”是不够的。

## 课堂小结

> **关键结论**：可积且已有原函数时，定积分等于原函数在端点的差。连续性保证可积，也保证可以用变上限积分构造一个原函数。定积分的分部积分和换元积分都以此为基础。

> **误区**：变限积分求导要带上积分限的导数，下限项取负号。换元应同时改写被积函数、微分与积分限。使用奇偶性前检查区间是否关于原点对称，使用周期性前检查区间长度是否为一个周期。

> **补充说明**：若 $\displaystyle\int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}$ 的被积函数在端点无界，应先在 $[0,b]$ 上用 N–L 公式，再令 $b\to1^-$，得到 $\lim_{b\to1^-}\arcsin b=\dfrac\pi2$。
