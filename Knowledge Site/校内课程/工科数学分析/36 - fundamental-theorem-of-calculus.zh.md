---
slug: "25-fundamental-theorem-of-calculus"
title: "定积分的计算与微积分基本定理"
summary: "从变上限积分函数到牛顿–莱布尼兹公式，整理定积分的直接计算、分部积分、换元法，以及对称性、周期性与三角函数的正交性。"
updatedAt: "2026-12-13"
content_type: "reference"
group: "course"
displayNumber: "25"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "25定积分的计算-微积分基本定理.pdf", "url": "https://drive.google.com/file/d/1FwvSzS9dHz89BhiCUUF43lKB6aLws5Ab/view?usp=drivesdk"}]
---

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

**引例 2（用几何特性）** 求 $y=\sqrt x$ 在 $[0,1]$ 下方的面积。将单位正方形中 $y=\sqrt x$ 下方的区域关于 $y=x$ 反射，得到 $y=x^2$ 上方的区域，两者面积相同。所以

$$
\int_0^1\sqrt x\,\mathrm dx=1-\int_0^1 y^2\,\mathrm dy=1-\frac13=\frac23.
$$

**引例 3（用物理意义）** 若已知速度是位移的导数，$v(t)=S'(t)$，则一段时间内的位移等于

$$
\int_{t_0}^{t_1}v(t)\,\mathrm dt=S(t_1)-S(t_0).
$$

三个结果分别是 $\dfrac13$、$\dfrac23$、$S(t_1)-S(t_0)$。前两个恰好等于对应原函数在端点的差：$x^2$ 的原函数是 $\dfrac{x^3}{3}$，$\sqrt x$ 的原函数是 $\dfrac23x^{3/2}$；第三个则直接把“原函数端点差”写在了等号右边。这就提示：对一般的连续函数 $f$，只要找到 $F$ 使 $F'=f$，就应当有

$$
\int_a^b f(x)\,\mathrm dx=F(b)-F(a).
$$

剩下的事，是把这条猜测变成定理，并说明它成立的条件。

## 可积与“有原函数”并不等价

先证一个条件较弱的版本。它不要求 $f$ 连续，只要求 $f$ 可积、并且已经有一个原函数。

**定理（定积分与不定积分）** 设 $f(x)$ 在 $[a,b]$ 上可积，且具有原函数 $F(x)$，即 $F'(x)=f(x)$。则

$$
\int_a^b f(x)\,\mathrm dx=F(b)-F(a).
$$

**证明** 定积分的定义中，积分值与标签点 $\xi_i$ 的取法无关。因此可以在每个小区间上特别地取点：由微分中值定理，存在 $\xi_i\in(x_{i-1},x_i)$，使得

$$
F(x_i)-F(x_{i-1})=F'(\xi_i)(x_i-x_{i-1})=f(\xi_i)\Delta x_i.
$$

于是

$$
\int_a^b f(x)\,\mathrm dx
=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i
=\lim_{\lambda\to0}\sum_{i=1}^n\bigl[F(x_i)-F(x_{i-1})\bigr]
=F(b)-F(a),
$$

最后一个等号是因为中间的和逐项相消，只剩首尾两项。

这个证明用到了一个容易被忽略的细节：中值定理给出的 $\xi_i$ 依赖于分割，但定义要求“任意取点”时极限都一样，所以取这一组特殊的 $\xi_i$ 完全合法。换句话说，**可积性保证了右端的极限存在，原函数的存在性保证了这个极限能算出来**。

问题在于，定理的两个条件都不好验证：判断可积要估计振幅，判断有原函数要先“猜”出一个 $F$。而且这两个条件之间没有必然联系。

**可积不一定有原函数。** 具有有限个跳跃间断点的函数是可积的，但它不可能有原函数。原因是导函数不能有第一类间断点：由 Darboux 定理，导函数虽然未必连续，却仍具有介值性，只能出现第二类间断点。跳跃间断正是第一类间断，所以这样的函数不可能是某个函数的导数。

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

若 $f$ 在 $[a,b]$ 上可积，则对每个 $x\in[a,b]$，$\displaystyle\int_a^x f(t)\,\mathrm dt$ 都有意义。让上限变动，就得到一个关于 $x$ 的函数。

**定义 1** 设 $f(x)\in\mathcal R[a,b]$，称

$$
F(x)=\int_a^x f(t)\,\mathrm dt,\qquad x\in[a,b]
$$

为 $f$ 的**变上限积分函数**。

这里积分变量必须用 $t$，不能写成 $\displaystyle\int_a^x f(x)\,\mathrm dx$。上限 $x$ 是函数的自变量，积分变量只是“求和时的哑变量”，两者用了同一个字母就会混淆。

**定理 1** 设 $f(x)$ 在 $[a,b]$ 上连续，$F(x)=\displaystyle\int_a^x f(t)\,\mathrm dt$，则 $F$ 在 $(a,b)$ 内可微，端点取相应的单侧导数，且

$$
F'(x)=f(x).
$$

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

## 微积分基本定理

**定理 2（微积分基本定理，牛顿–莱布尼兹公式，N–L 公式）** 设 $f(x)$ 在 $[a,b]$ 上连续，$F(x)$ 是 $f(x)$ 在 $[a,b]$ 上的一个原函数，则

$$
\int_a^b f(x)\,\mathrm dx=F(b)-F(a)=\Bigl.F(x)\Bigr|_a^b.
$$

**证明** 由定理 1，$G(x)=\displaystyle\int_a^x f(t)\,\mathrm dt$ 也是 $f$ 的一个原函数。同一个函数的两个原函数只差一个常数，所以存在常数 $C$，使

$$
G(x)=\int_a^x f(t)\,\mathrm dt=F(x)+C.
$$

于是

$$
\int_a^b f(t)\,\mathrm dt=G(b)-G(a)=F(b)-F(a)=\Bigl.F(x)\Bigr|_a^b.
$$

定理 2 相比前面那个“弱版本”，把两个难验证的条件换成了一个容易验证的条件：**$f$ 连续**。连续性同时保证了两件事——可积（第 24 讲的定理 1），以及原函数存在（本讲定理 1）。这就是它成为“基本定理”的原因。

实际计算时的流程是：先用不定积分的方法求出任意一个原函数 $F$，再代入上下限相减。求不定积分时加的常数 $C$ 在相减时自动消掉，所以不必写。

## 变上下限积分函数求导

定理 1 只处理上限是 $x$ 的情形。若上下限都是 $x$ 的函数，要用复合函数求导。

**定理** 设 $\varphi,\psi$ 在自变量所在区间内可导，且 $f$ 在包含两者值域的区间上连续，则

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

这个公式可以记成“上限代入乘上限的导数，减去下限代入乘下限的导数”。下限那项的符号最容易丢，因为下限变大时积分区间在缩短。

**例 1** 设 $x>0$，计算 $F(x)=\displaystyle\int_0^{x^2}\sin\sqrt t\,\mathrm dt$ 的导数；并求 $\displaystyle\lim_{x\to0^+}\frac{\int_0^{x^2}\sin\sqrt t\,\mathrm dt}{x^3}$。

**解**（1）上限是 $x^2$，被积函数是 $\sin\sqrt t$，所以

$$
F'(x)=\bigl(\sin\sqrt{x^2}\bigr)(x^2)'=2x\sin x.
$$

这里 $x>0$ 不能省：$\sqrt{x^2}=|x|$，只有 $x>0$ 时才有 $\sin\sqrt{x^2}=\sin x$；若 $x<0$，$\sin\sqrt{x^2}=\sin(-x)=-\sin x$，结果是 $-2x\sin x$。

（2）当 $x\to0^+$ 时，$\displaystyle\int_0^{x^2}\sin\sqrt t\,\mathrm dt\to0$，$x^3\to0$，是 $\dfrac00$ 型。用 L'Hospital 法则，分子求导用上面的公式：

$$
\lim_{x\to0^+}\frac{\int_0^{x^2}\sin\sqrt t\,\mathrm dt}{x^3}
=\lim_{x\to0^+}\frac{2x\sin x}{3x^2}
=\lim_{x\to0^+}\frac{2\sin x}{3x}
=\frac23.
$$

**怎么想到这样做**：直接积分可以先令 $u=\sqrt t$，再对 $2u\sin u$ 分部积分。这里只求导数和极限，用变限求导可直接得到洛必达法则所需的分子导数。

## 直接用 N–L 公式计算

有了定理 2，计算定积分就变成“求原函数 + 代端点”。下面几例覆盖幂函数、三角函数和需要先做几何观察的情形。

**例 2** 计算 $\displaystyle\int_0^1 x^\alpha\,\mathrm dx$，$\alpha>0$。

**解** 因为 $\displaystyle\int x^\alpha\,\mathrm dx=\frac1{\alpha+1}x^{\alpha+1}+C$，取 $F(x)=\dfrac1{\alpha+1}x^{\alpha+1}$，由 N–L 公式，

$$
\int_0^1 x^\alpha\,\mathrm dx=\left.\frac1{\alpha+1}x^{\alpha+1}\right|_0^1
=\frac1{\alpha+1}-0=\frac1{\alpha+1}.
$$

$\alpha>0$ 保证 $x^\alpha$ 在 $[0,1]$ 上连续、在 $x=0$ 处可补充定义为 $0$，原函数仍是幂函数。$\alpha=0$ 时公式同样成立，结果是 $1$；$\alpha<0$ 时 $x^\alpha$ 在 $0$ 附近无界，就不是正常的定积分了。特例：$\displaystyle\int_0^1x^2\,\mathrm dx=\frac13$，$\displaystyle\int_0^1\sqrt x\,\mathrm dx=\left.\frac23x^{3/2}\right|_0^1=\frac23$，正好和引例 1、2 对上。

**例 3** 求 $\displaystyle\int_0^\pi\sin x\,\mathrm dx$。

**解** $-\cos x$ 是 $\sin x$ 的一个原函数，所以

$$
\int_0^\pi\sin x\,\mathrm dx=\left.-\cos x\right|_0^\pi=-\cos\pi+\cos0=2.
$$

同一个积分按定义可以写成

$$
\int_0^\pi\sin x\,\mathrm dx=\lim_{n\to\infty}\frac\pi n\sum_{i=1}^n\sin\frac{i\pi}{n},
$$

按定义还需求和并取极限；用牛顿–莱布尼兹公式只需找原函数并代入端点。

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

几何上这是半径为 $a$ 的四分之一圆的面积。原函数里的 $\arcsin\dfrac xa$ 看起来突兀，其实来自三角换元 $x=a\sin t$；后面的例 11 会用换元法把同一个结果再算一遍。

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

**怎么想到这样做**：和式的通项是 $\dfrac1{n+i}=\dfrac1n\cdot\dfrac1{1+\frac in}$，把 $\dfrac1n$ 提出来，剩下的正好是 $f\left(\dfrac in\right)$。凡是“$\dfrac1n\sum g\left(\dfrac in\right)$”形状的数列极限，都可以读成 $[0,1]$ 上的 Riemann 和；这里因为能求出原函数，所以再用 N–L 公式收尾。

也可以用调和数的渐近式 $1+\dfrac12+\cdots+\dfrac1n=\ln n+\gamma+o(1)$，把和式写成 $H_{2n}-H_n$，同样得到 $\ln2$。两条路一个用积分、一个用数列，结果一致。

## 定积分的分部积分法

对连续函数，不定积分的运算法则可以直接搬到定积分上，只多了代上下限这一步。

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

**解** 在 $[0,\pi]$ 上 $x\sin x\ge0$，面积就是积分值。取 $u=x$、$\mathrm dv=\sin x\,\mathrm dx$，则 $\mathrm du=\mathrm dx$、$v=-\cos x$：

$$
S=\int_0^\pi x\sin x\,\mathrm dx
=\Bigl.(-x\cos x)\Bigr|_0^\pi+\int_0^\pi\cos x\,\mathrm dx
=\pi+\Bigl.\sin x\Bigr|_0^\pi=\pi.
$$

代上限 $\pi$ 时 $-x\cos x=\pi$，代下限 $0$ 时为 $0$；后面那个积分 $\displaystyle\int_0^\pi\cos x\,\mathrm dx=0$。所以面积是 $\pi$。

**例 7（Wallis 公式）** 求 $I_n=\displaystyle\int_0^{\frac\pi2}\sin^n x\,\mathrm dx$，$n=0,1,2,\cdots$。

**解** 先算初值：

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

**定理 4** 设 $x=\varphi(t)$ 在 $\alpha,\beta$ 之间的闭区间上有连续导数，且 $\varphi(\alpha)=a$、$\varphi(\beta)=b$。若 $f$ 在包含 $\varphi$ 值域的区间上连续，则

$$
\int_a^b f(x)\,\mathrm dx=\int_\alpha^\beta f\bigl(\varphi(t)\bigr)\varphi'(t)\,\mathrm dt.
$$

**证明** 设 $F'(x)=f(x)$。由复合求导，$\bigl[F(\varphi(t))\bigr]'=f(\varphi(t))\varphi'(t)$。对右端用 N–L 公式：

$$
\int_\alpha^\beta f\bigl(\varphi(t)\bigr)\varphi'(t)\,\mathrm dt
=F\bigl(\varphi(\beta)\bigr)-F\bigl(\varphi(\alpha)\bigr)
=F(b)-F(a)=\int_a^b f(x)\,\mathrm dx.
$$

定理 4 的三个要点：

- 换元后**不必**先求出 $f(x)$ 的原函数，只要算出右端这个新的定积分；
- $\varphi$ 可以非单调，值域也可以超出 $[a,b]$，只要仍落在 $f$ 的连续区间内；
- 不要求 $\alpha<\beta$，但必须保证上下限对应：$\varphi(\alpha)=a$，$\varphi(\beta)=b$。这一条是换元法最常见的出错点。

**例 9** 求 $\displaystyle\int_1^2\frac{\mathrm dx}{x(1+x^4)}$。

**解** 令 $x=\varphi(t)=t^{1/4}$，则 $\mathrm dx=\dfrac14t^{-3/4}\,\mathrm dt$。由 $\varphi(1)=1$、$\varphi(16)=2$，积分区间由 $x\in[1,2]$ 变为 $t\in[1,16]$。于是

$$
\int_1^2\frac{\mathrm dx}{x(1+x^4)}
=\int_1^{16}\frac{\frac14t^{-3/4}\,\mathrm dt}{t^{1/4}(1+t)}
=\int_1^{16}\frac{\mathrm dt}{4t(1+t)}
=\left.\frac14\ln\frac{t}{1+t}\right|_1^{16}
=\frac14\ln\frac{32}{17}.
$$

**怎么想到这样做**：分母是 $x(1+x^4)$，$x^4$ 出现得很整齐，取 $x^4=t$ 能把根式一次消掉。直接令 $x^4=t$ 时 $\mathrm dx=\dfrac14t^{-3/4}\mathrm dt$，正好和分母的 $t^{1/4}$ 配对。也可以直接凑出微分：

$$
\int_1^2\frac{\mathrm dx}{x(1+x^4)}=\int_1^2\frac{\mathrm d(x^4)}{4x^4(1+x^4)},
$$

再令 $x^4=t$，本质相同。两种写法都要注意把 $x$ 的区间 $[1,2]$ 换成 $t$ 的区间 $[1,16]$，而不是继续用 $[1,2]$。

**例 10** 求 $\displaystyle\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx$。

**解法一（换元）** 先凑微分：

$$
\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
=-\int_0^{\frac\pi2}(1-\cos^2x)\cos^4x\,\mathrm d(\cos x).
$$

令 $\cos x=t$。当 $x=0$ 时 $t=1$，当 $x=\dfrac\pi2$ 时 $t=0$，于是

$$
\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
=-\int_1^0(1-t^2)t^4\,\mathrm dt
=\int_0^1(t^4-t^6)\,\mathrm dt
=\frac15-\frac17=\frac2{35}.
$$

这里最容易错的一步是上下限：$t$ 从 $1$ 降到 $0$，差一个负号。若忘了换限，直接写 $-\int_0^1(1-t^2)t^4\,\mathrm dt$，就会得到 $-\dfrac2{35}$，符号正好相反。

**解法二（用 Wallis 公式）** 把 $\cos^4x$ 写成 $(1-\sin^2x)^2$：

$$
\int_0^{\frac\pi2}\sin^3x\cos^4x\,\mathrm dx
=\int_0^{\frac\pi2}\bigl(\sin^3x-2\sin^5x+\sin^7x\bigr)\,\mathrm dx
=\frac23-2\cdot\frac{4\cdot2}{5\cdot3}+\frac{6\cdot4\cdot2}{7\cdot5\cdot3}
=\frac2{35}.
$$

两个方法结果一致。解法二把问题化归为例 7，适合幂次较高、但全是正弦的情形；解法一更直接，适合 $\sin$ 与 $\cos$ 的幂次一奇一偶的情形。

由换元 $x=\dfrac\pi2-t$ 还可以证明

$$
\int_0^{\frac\pi2}\cos^nx\,\mathrm dx=\int_0^{\frac\pi2}\sin^nx\,\mathrm dx,
$$

因为 $\cos^n\left(\dfrac\pi2-t\right)=\sin^nt$，而 $\mathrm dt$ 的符号又与翻转的上下限抵消。

**例 11（与例 4 是同一个积分）** 求半径为 $a$ 的圆的面积。

**解** 圆方程为 $x^2+y^2=a^2$。由对称性，只需求第一象限部分的面积。在第一象限 $y=\sqrt{a^2-x^2}$，$x\in[0,a]$，所以面积是 $\displaystyle 4\int_0^a\sqrt{a^2-x^2}\,\mathrm dx$。

令 $x=a\cos t$（取 $x=a\sin t$ 也可以，只是换元后上下限方向相反），则 $\mathrm dx=-a\sin t\,\mathrm dt$，$x\in[0,a]$ 对应 $t\in\left[\dfrac\pi2,0\right]$，于是

$$
\int_0^a\sqrt{a^2-x^2}\,\mathrm dx
=-a^2\int_{\frac\pi2}^0\sin^2t\,\mathrm dt
=a^2\int_0^{\frac\pi2}\sin^2t\,\mathrm dt
=a^2\cdot\frac{1!!}{2!!}\cdot\frac\pi2=\frac{\pi a^2}{4}.
$$

所以整个圆的面积 $S=\pi a^2$。这里第三步用了例 7 的公式 $I_2=\dfrac12I_0=\dfrac\pi4$。也可以用原函数 $\dfrac t2-\dfrac{\sin2t}{4}$ 计算 $I_2$。

例 4 与例 11 算的是同一个四分之一圆：前者用 $\arcsin$ 的原函数直接代端点，后者先换元成 $\sin^2t$ 再用 Wallis 公式。两条路都对，差别只在于“原函数是否容易看出来”。遇到 $\sqrt{a^2-x^2}$ 时，若想不起 $\arcsin$ 的原函数，三角换元是更稳的备份。

**例 12** 计算 $\displaystyle\int_{\ln2}^1\frac{\mathrm dx}{\sqrt{e^x-1}}$。

**解** 令 $\sqrt{e^x-1}=u$，则 $e^x=1+u^2$，$x=\ln(1+u^2)$，$\mathrm dx=\dfrac{2u}{1+u^2}\,\mathrm du$。当 $x$ 从 $\ln2$ 变到 $1$ 时，$u$ 从 $1$ 变到 $\sqrt{e-1}$。于是

$$
\int_{\ln2}^1\frac{\mathrm dx}{\sqrt{e^x-1}}
=\int_1^{\sqrt{e-1}}\frac{2u\,\mathrm du}{u(1+u^2)}
=2\int_1^{\sqrt{e-1}}\frac{\mathrm du}{1+u^2}
=\Bigl.2\arctan u\Bigr|_1^{\sqrt{e-1}}
=2\arctan\sqrt{e-1}-\frac\pi2.
$$

**怎么想到这样做**：根号里是 $e^x-1$，直接把整个根号设为 $u$，$e^x$ 就能解出来，$\mathrm dx$ 也随之变成 $u$ 的有理式。若令 $e^x=t$，会得到 $\displaystyle\int\frac{\mathrm dt}{t\sqrt{t-1}}$，还要再换一次；一次换到底更省事。注意下限 $x=\ln2$ 对应 $u=1$，上限 $x=1$ 对应 $u=\sqrt{e-1}$，两处都不能沿用原来的 $x$。

**例 13** 设

$$
f(x)=
\begin{cases}
\sin\dfrac x2, & x\ge0,\\[2mm]
x\arctan x, & x<0.
\end{cases}
$$

计算 $\displaystyle I=\int_0^{\pi+1}f(x-1)\,\mathrm dx$。

**解** 作变换 $x-1=u$，则 $\mathrm dx=\mathrm du$，$x\in[0,\pi+1]$ 对应 $u\in[-1,\pi]$：

$$
I=\int_{-1}^{\pi}f(u)\,\mathrm du
=\int_{-1}^0u\arctan u\,\mathrm du+\int_0^\pi\sin\frac u2\,\mathrm du=I_1+I_2.
$$

分段点 $u=0$ 正好是 $f$ 的表达式换段处，所以要拆成两段。分别计算：

$$
I_1=\frac12\int_{-1}^0\arctan u\,\mathrm d(u^2)
=\Bigl.\frac12u^2\arctan u\Bigr|_{-1}^0-\frac12\int_{-1}^0\frac{u^2}{1+u^2}\,\mathrm du
=\frac\pi8-\frac12\int_{-1}^0\left(1-\frac1{1+u^2}\right)\mathrm du
=\frac\pi8-\frac12\Bigl.(u-\arctan u)\Bigr|_{-1}^0
=\frac\pi4-\frac12,
$$

$$
I_2=\int_0^\pi\sin\frac u2\,\mathrm du
=\Bigl.-2\cos\frac u2\Bigr|_0^\pi=2.
$$

所以

$$
I=I_1+I_2=\frac\pi4+\frac32.
$$

**怎么想到这样做**：被积函数是 $f(x-1)$，不在 $x$ 的“标准位置”，平移是唯一自然的选择。平移后积分区间变成 $[-1,\pi]$，恰好跨过 $f$ 的分段点 $0$，于是必须拆段。$I_1$ 里出现 $u\arctan u$，用分部积分，把 $\arctan u$ 求导、把 $u$ 积分；$I_2$ 是 $\sin\dfrac u2$ 的直接积分。

**例 14** 计算 $\displaystyle I=\int_0^1\frac{\ln(1+x)}{1+x^2}\,\mathrm dx$。

**解** 令 $x=\tan t$，则 $\mathrm dx=\sec^2t\,\mathrm dt$，$1+x^2=\sec^2t$，$x\in[0,1]$ 对应 $t\in\left[0,\dfrac\pi4\right]$：

$$
I=\int_0^{\frac\pi4}\ln(1+\tan t)\,\mathrm dt
=\int_0^{\frac\pi4}\ln\frac{\sin t+\cos t}{\cos t}\,\mathrm dt
=\int_0^{\frac\pi4}\ln\frac{\sqrt2\cos\left(\frac\pi4-t\right)}{\cos t}\,\mathrm dt.
$$

拆成三项：

$$
I=\int_0^{\frac\pi4}\ln\sqrt2\,\mathrm dt
+\int_0^{\frac\pi4}\ln\cos\left(\frac\pi4-t\right)\mathrm dt
-\int_0^{\frac\pi4}\ln\cos t\,\mathrm dt.
$$

对第二个积分作代换 $u=\dfrac\pi4-t$：

$$
\int_0^{\frac\pi4}\ln\cos\left(\frac\pi4-t\right)\mathrm dt
=\int_{\frac\pi4}^0\ln\cos u\,(-\mathrm du)
=\int_0^{\frac\pi4}\ln\cos u\,\mathrm du.
$$

它和第三个积分完全相同，正好抵消。于是

$$
I=\int_0^{\frac\pi4}\ln\sqrt2\,\mathrm dt=\frac\pi4\cdot\frac12\ln2=\frac\pi8\ln2.
$$

**怎么想到这样做**：分母 $1+x^2$ 提示 $x=\tan t$，换元后 $\mathrm dx$ 与 $\sec^2t$ 抵消，被积函数变成 $\ln(1+\tan t)$。接下来的关键是把 $1+\tan t$ 通分成 $\dfrac{\sin t+\cos t}{\cos t}$，再用辅助角公式把 $\sin t+\cos t$ 写成 $\sqrt2\cos\left(\dfrac\pi4-t\right)$。这时被积函数里出现了 $\ln\cos\left(\dfrac\pi4-t\right)$，而分母又留下 $\ln\cos t$；用 $u=\dfrac\pi4-t$ 把前者翻回 $\ln\cos u$，两者相消，只剩常数 $\ln\sqrt2$。这类题的通法是：**换元把结构变简单，再用区间对称把“同形但反向”的两项配对消掉**。

**例 15** 计算 $\displaystyle\int_0^{\frac\pi2}\frac{\sin^2x}{\sin x+\cos x}\,\mathrm dx$。

**解** 令 $x=\dfrac\pi2-t$，则 $\mathrm dx=-\mathrm dt$，$x\in\left[0,\dfrac\pi2\right]$ 对应 $t\in\left[\dfrac\pi2,0\right]$，且 $\sin x=\cos t$、$\cos x=\sin t$。于是

$$
\int_0^{\frac\pi2}\frac{\sin^2x}{\sin x+\cos x}\,\mathrm dx
=\int_0^{\frac\pi2}\frac{\cos^2t}{\sin t+\cos t}\,\mathrm dt.
$$

把原积分记为 $I$，上式说明 $I$ 也等于把分子换成 $\cos^2x$ 的同一个积分。两式相加：

$$
2I=\int_0^{\frac\pi2}\frac{\sin^2x+\cos^2x}{\sin x+\cos x}\,\mathrm dx
=\int_0^{\frac\pi2}\frac{\mathrm dx}{\sin x+\cos x}.
$$

于是

$$
I=\frac12\int_0^{\frac\pi2}\frac{\mathrm dx}{\sin x+\cos x}
=\frac1{2\sqrt2}\int_0^{\frac\pi2}\frac{\mathrm dx}{\sin\left(x+\frac\pi4\right)}
=\frac1{2\sqrt2}\int_{\frac\pi4}^{\frac{3\pi}{4}}\frac{\mathrm dx}{\sin x}.
$$

而 $\displaystyle\int\frac{\mathrm dx}{\sin x}=\ln\left|\tan\frac x2\right|$，所以

$$
I=\frac1{2\sqrt2}\left.\ln\left(\frac{1-\cos x}{\sin x}\right)\right|_{\frac\pi4}^{\frac{3\pi}{4}}
=\frac1{\sqrt2}\ln(1+\sqrt2).
$$

**怎么想到这样做**：分母 $\sin x+\cos x$ 在 $x\mapsto\dfrac\pi2-x$ 下不变（换成 $\cos t+\sin t$），分子 $\sin^2x$ 却变成 $\cos^2t$。这个“分母不变、分子互换”的结构，正好让 $I$ 与它的变形相加后分子变成 $1$。凡是分母关于 $\dfrac\pi2-x$ 对称、分子是 $\sin^2$ 与 $\cos^2$ 的题，都可以先做这个代换再相加。最后一步 $\displaystyle\int\csc x\,\mathrm dx=\ln\left|\tan\dfrac x2\right|$ 是标准积分，也可以写成 $\ln\left|\dfrac{1-\cos x}{\sin x}\right|$。

## 对称区间与周期区间

对称性可以把积分区间减半，周期性可以把积分区间移到便于计算的位置。

**定理 5** 设 $f(x)$ 在对称区间 $[-a,a]$ 上可积。

（1）若 $f(x)$ 是偶函数，则 $\displaystyle\int_{-a}^a f(x)\,\mathrm dx=2\int_0^a f(x)\,\mathrm dx$；

（2）若 $f(x)$ 是奇函数，则 $\displaystyle\int_{-a}^a f(x)\,\mathrm dx=0$。

**证明** 由区间可加性，

$$
\int_{-a}^a f(x)\,\mathrm dx=\int_{-a}^0f(x)\,\mathrm dx+\int_0^af(x)\,\mathrm dx.
$$

对第一个积分作代换 $x=-t$：

$$
\int_{-a}^0f(x)\,\mathrm dx=-\int_a^0f(-t)\,\mathrm dt
=\begin{cases}
\displaystyle\int_0^af(x)\,\mathrm dx, & f\ \text{为偶函数},\\[2mm]
-\displaystyle\int_0^af(x)\,\mathrm dx, & f\ \text{为奇函数}.
\end{cases}
$$

代回即得两个结论。这里第二个等号用了 $f(-t)=\pm f(t)$，并把积分变量改回 $x$（定积分的值与积分变量用什么字母无关）。

**定理 6** 设 $f(x)$ 是以 $T$ 为周期的可积函数，则对任意 $a$，

$$
\int_a^{a+T}f(x)\,\mathrm dx=\int_0^Tf(x)\,\mathrm dx.
$$

**证明** 把区间拆成三段：

$$
\int_a^{a+T}f(x)\,\mathrm dx
=\int_a^0f(x)\,\mathrm dx+\int_0^Tf(x)\,\mathrm dx+\int_T^{a+T}f(x)\,\mathrm dx.
$$

对第三段作代换 $x=t+T$，则 $\mathrm dx=\mathrm dt$，$t$ 从 $0$ 到 $a$：

$$
\int_T^{a+T}f(x)\,\mathrm dx=\int_0^af(t+T)\,\mathrm dt=\int_0^af(t)\,\mathrm dt.
$$

它和第一段 $\displaystyle\int_a^0f(x)\,\mathrm dx=-\int_0^af(x)\,\mathrm dx$ 正好抵消，剩下 $\displaystyle\int_0^Tf(x)\,\mathrm dx$。

定理 6 的直观含义是：周期函数在任意一个长度为 $T$ 的区间上“积累的量”都相同，起点不影响结果。它也是后面 Fourier 系数计算中“可以在任意周期区间上积分”的依据。

## 三角函数的正交性

**例 16** 证明函数系

$$
\{1,\ \sin x,\ \cos x,\ \sin2x,\ \cos2x,\ \cdots,\ \sin nx,\ \cos nx,\ \cdots\}
$$

是 $[-\pi,\pi]$ 上的正交函数列。

**证明** 把 $1$ 记为 $\cos0x$。所谓正交，是指任意两个不同函数的乘积在 $[-\pi,\pi]$ 上积分为 $0$。

先看 $\sin mx\cos nx$。它对 $x$ 是奇函数（正弦为奇、余弦为偶），所以

$$
\int_{-\pi}^{\pi}\sin mx\cos nx\,\mathrm dx=0
\qquad(m=1,2,\cdots;\ n=0,1,2,\cdots).
$$

再看 $\sin mx\sin nx$。它是偶函数，且 $m,n\ge1$：

$$
\int_{-\pi}^{\pi}\sin mx\sin nx\,\mathrm dx
=2\int_0^\pi\sin mx\sin nx\,\mathrm dx
=\int_0^\pi\bigl[\cos(m-n)x-\cos(m+n)x\bigr]\mathrm dx.
$$

当 $m\ne n$ 时，

$$
=\left[\frac{\sin(m-n)x}{m-n}-\frac{\sin(m+n)x}{m+n}\right]_0^\pi=0;
$$

当 $m=n$ 时，

$$
=\int_0^\pi\bigl(1-\cos2mx\bigr)\mathrm dx=\left(x-\frac{\sin2mx}{2m}\right)\Big|_0^\pi=\pi.
$$

即

$$
\int_{-\pi}^{\pi}\sin mx\sin nx\,\mathrm dx=
\begin{cases}
0, & m\ne n,\\
\pi, & m=n.
\end{cases}
$$

同理，对 $m,n\ge0$，

$$
\int_{-\pi}^{\pi}\cos mx\cos nx\,\mathrm dx=
\begin{cases}
0, & m\ne n,\\
\pi, & m=n\ne0,\\
2\pi, & m=n=0.
\end{cases}
$$

最后一行的 $2\pi$ 来自 $\cos0x\equiv1$：$\displaystyle\int_{-\pi}^{\pi}1\,\mathrm dx=2\pi$。它和 $m=n\ne0$ 时的 $\pi$ 不同，是三角系正交性里唯一需要单独记住的常数。

三组结果合起来说明：任意两个不同的函数乘积积分为 $0$，同一个函数与自身乘积的积分只依赖于它是不是常数 $1$。这正是“正交函数列”的定义。三角函数的这套正交性是 Fourier 级数展开的基础。

## 课堂小结

这一讲的主线是一条“反向通道”：先由三个引例看出 $F(b)-F(a)$ 的形式，再用变上限积分把连续函数的原函数构造出来，最后得到 N–L 公式，并把不定积分的两件工具（分部、换元）搬到定积分上。

逻辑顺序值得记住：

1. **可积 + 有原函数** 就能得到 N–L 公式，但这两个条件都不好验证；
2. **连续** 同时给出可积性和原函数存在性，所以实际使用的是“连续情形”的定理 2；
3. 变上限积分 $\displaystyle F(x)=\int_a^x f(t)\,\mathrm dt$ 是构造原函数的工具，也是求导与积分互逆的具体体现；
4. 求导公式 $\displaystyle\frac{\mathrm d}{\mathrm dx}\int_{\varphi}^{\psi}f=f(\psi)\psi'-f(\varphi)\varphi'$ 是定理 1 的复合版本，处理变限积分和 L'Hospital 型极限时必用；
5. 计算手段按被积函数的结构选择：多项式 × 三角/指数用分部，含 $\sqrt{a^2-x^2}$、$e^x$、根式时用换元，区间对称时先看奇偶，周期函数先平移区间，三角函数幂用 Wallis 递推；
6. 三角系的正交性把“不同函数乘积积分为零”变成一套可查的常数表。

易错点集中在以下几处：

- 把变上限积分写成 $\displaystyle\int_a^xf(x)\,\mathrm dx$，自变量与哑变量混用；正确写法是 $\displaystyle\int_a^xf(t)\,\mathrm dt$。
- 变上限求导漏掉上限函数的内导数：$\displaystyle\frac{\mathrm d}{\mathrm dx}\int_0^{x^2}\sin\sqrt t\,\mathrm dt=2x\sin x$，不是 $\sin x$；也要注意 $\sqrt{x^2}=|x|$，符号取决于 $x$ 的范围。
- 换元时不换上下限，或换元后仍把结果写成 $x$ 的函数；例 10 若忘记 $t$ 从 $1$ 到 $0$，会得到 $-\dfrac2{35}$。
- 误以为换元必须单调、必须有反函数；定理 4 只要求 $\varphi$ 有连续导数且端点对应，$\alpha<\beta$ 也不要求。
- 分部积分忘记代上下限，或把 $\Bigl.[uv\Bigr]_a^b$ 写成 $uv$；例 6 中 $\Bigl.(-x\cos x)\Bigr|_0^\pi=\pi$ 这一项不能漏。
- Wallis 公式的尾因子按奇偶分：偶数乘 $\dfrac\pi2$，奇数乘 $1$；并记住 $0!!=1$。
- 对称性只在对称区间上成立；奇函数在 $[-a,a]$ 上积分为 $0$，但不能由此推出它在 $[0,a]$ 上也为 $0$。
- 周期函数平移区间要先拆段再换元，抵消的是 $\displaystyle\int_a^0$ 与 $\displaystyle\int_0^a$ 两段，不要直接假设 $f$ 在 $[a,a+T]$ 上与原区间逐点相等。
- 三角正交性中 $m=n=0$ 的余弦情形是 $2\pi$，其余同名情形是 $\pi$；混淆会直接算错 Fourier 系数。
- 使用 N–L 公式前必须确认被积函数在闭区间上连续。像 $\displaystyle\int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}$ 在 $x=1$ 处无界，属于反常积分，不能直接代入 $\arcsin1-\arcsin0$ 就宣布完成（结果虽然对，但理由要先说清楚）。
