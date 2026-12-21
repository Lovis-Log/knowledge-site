---
slug: "42-homework-10"
title: "第 10 次作业（反常积分与定积分的几何应用）"
summary: "第 10 次作业的原题与补充解答：用定义判别并计算 5 道反常积分，配方求高斯型积分常数，分部积分建立 Γ 积分递推，以及面积、旋转体体积、弧长与旋转曲面侧面积等几何应用。"
updatedAt: "2026-12-21"
content_type: "reference"
group: "homework"
displayNumber: "10"
tags:
  - "数学分析"
sources: [{"kind": "article", "title": "第10次作业.pdf", "url": "https://drive.google.com/file/d/1MeKcfims9l3uVk2XhcKgNjQR_xS0du_U/view?usp=drivesdk"}]
---

> 交作业截止时间为 **12 月 27 日 23:59**。以下为逐题补充解答。

## 第 1 题

<!-- homework-topic: 用定义判别反常积分的敛散性并计算收敛积分的值 -->

用定义判别下列反常积分的敛散性. 如果积分收敛，则计算反常积分的值.

**（1）** $\displaystyle\int_{-\infty}^{0}\dfrac{e^x}{1+e^x}\,\mathrm dx$；

> **补充解答**
>
> **思路**：这是无穷区间 $(-\infty,0]$ 上的反常积分，下限趋于 $-\infty$。按定义先取有限下限 $a$，算普通定积分 $\int_a^0$，再令 $a\to-\infty$ 看极限是否存在。被积函数中 $e^x$ 恰好是 $(1+e^x)'$，可以凑微分直接求原函数。
>
> 取 $a<0$。因为 $1+e^x>0$，所以
>
> $$
> \int_a^0\frac{e^x}{1+e^x}\,\mathrm dx
> =\Bigl[\ln(1+e^x)\Bigr]_a^0
> =\ln 2-\ln(1+e^a).
> $$
>
> 令 $a\to-\infty$，此时 $e^a\to0$，$1+e^a\to1$，于是
>
> $$
> \int_{-\infty}^{0}\frac{e^x}{1+e^x}\,\mathrm dx
> =\lim_{a\to-\infty}\bigl[\ln 2-\ln(1+e^a)\bigr]
> =\ln 2-\ln 1=\ln 2.
> $$
>
> 极限存在且有限，积分收敛，值为 $\ln 2$。
>
> **回验**：求导验证原函数：$\left[\ln(1+e^x)\right]'=\dfrac{e^x}{1+e^x}$。被积函数在 $(-\infty,0]$ 上为正，积分值应为正，$\ln 2>0$ 相符；取 $a=-10$ 时 $e^{-10}\approx4.54\times10^{-5}$，$\ln 2-\ln(1+e^{-10})\approx\ln 2-4.54\times10^{-5}$，已非常接近 $\ln 2$，说明尾部贡献迅速衰减。
>
> **易错点**：原函数 $\ln(1+e^x)$ 在 $x\to-\infty$ 时趋于 $\ln 1=0$，所以上限 $0$ 代入得 $\ln 2$，下限贡献为 $0$。不要因为下限是 $-\infty$ 就以为积分一定发散；判断标准是截断积分的极限是否存在。

**（2）** $\displaystyle\int_{0}^{4}\dfrac{\mathrm dx}{\sqrt{16-x^2}}$；

> **补充解答**
>
> **思路**：先找奇点。被积函数在 $x=4$ 处分母为零、函数值无界，$x=4$ 是奇点，因此这是无界函数的反常积分，不能当作普通定积分直接做。按定义把上限换成 $b<4$，计算 $\int_0^b$ 后令 $b\to4^-$。被积式含 $\sqrt{4^2-x^2}$，原函数应为 $\arcsin\dfrac x4$ 型。
>
> 取 $0<b<4$。由
>
> $$
> \left(\arcsin\frac x4\right)'
> =\frac{1}{\sqrt{1-\frac{x^2}{16}}}\cdot\frac14
> =\frac{1}{\sqrt{16-x^2}},
> $$
>
> 得
>
> $$
> \int_0^b\frac{\mathrm dx}{\sqrt{16-x^2}}
> =\Bigl[\arcsin\frac x4\Bigr]_0^b
> =\arcsin\frac b4.
> $$
>
> 令 $b\to4^-$，则 $\dfrac b4\to1^-$，$\arcsin\dfrac b4\to\arcsin1=\dfrac{\pi}{2}$。所以
>
> $$
> \int_0^4\frac{\mathrm dx}{\sqrt{16-x^2}}=\frac{\pi}{2},
> $$
>
> 积分收敛。
>
> **验算**：也可令 $x=4\sin\theta$ 作换元验算。$\theta$ 从 $0$ 变到 $\dfrac\pi2$ 时 $x$ 从 $0$ 变到 $4$，$\sqrt{16-x^2}=4\cos\theta$，$\mathrm dx=4\cos\theta\,\mathrm d\theta$，故积分变为 $\int_0^{\frac\pi2}\mathrm d\theta=\dfrac\pi2$，与按定义计算一致。这也说明收敛的原因：被积函数在 $x=4$ 附近按 $(4-x)^{-\frac12}$ 增长，相当于 $p=\dfrac12<1$ 的瑕积分，因此收敛。
>
> **易错点**：$x=4$ 是被积函数的奇点，必须取 $\lim_{b\to4^-}$，不能直接当作普通定积分代入上限。原函数是 $\arcsin\dfrac x4$，不是 $\arcsin x$；链式法则产生的 $\dfrac14$ 恰与 $\sqrt{16-x^2}=4\sqrt{1-(\dfrac{x}{4})^2}$ 中的 $4$ 抵消。

**（3）** $\displaystyle\int_{3}^{+\infty}\dfrac{\mathrm dx}{x(\ln x)^2}$；

> **补充解答**
>
> **思路**：这是无穷区间 $[3,+\infty)$ 上的反常积分，被积函数在 $[3,+\infty)$ 上连续且恒正，只有无穷远一端需要处理。被积式同时含 $\ln x$ 与 $\dfrac1x$，而 $\dfrac{\mathrm dx}{x}=\mathrm d(\ln x)$，所以令 $u=\ln x$ 可把它化成幂函数积分 $\int u^{-2}\,\mathrm du$（$p$ 积分，$p=2>1$），再按定义让上限 $b\to+\infty$。
>
> 取 $b>3$。令 $u=\ln x$，则 $\mathrm du=\dfrac{\mathrm dx}{x}$；$x=3$ 时 $u=\ln 3$，$x=b$ 时 $u=\ln b$。于是
>
> $$
> \int_3^b\frac{\mathrm dx}{x(\ln x)^2}
> =\int_{\ln 3}^{\ln b}\frac{\mathrm du}{u^2}
> =\Bigl[-\frac1u\Bigr]_{\ln 3}^{\ln b}
> =\frac{1}{\ln 3}-\frac{1}{\ln b}.
> $$
>
> 当 $b\to+\infty$ 时 $\ln b\to+\infty$，$\dfrac{1}{\ln b}\to0$，所以
>
> $$
> \int_3^{+\infty}\frac{\mathrm dx}{x(\ln x)^2}
> =\lim_{b\to+\infty}\left(\frac{1}{\ln 3}-\frac{1}{\ln b}\right)
> =\frac{1}{\ln 3}.
> $$
>
> 极限存在且有限，积分收敛，值为 $\dfrac{1}{\ln 3}$。
>
> **回验**：求导验证：$\left(-\dfrac{1}{\ln x}\right)'=\dfrac{1}{(\ln x)^2}\cdot\dfrac1x=\dfrac{1}{x(\ln x)^2}$。从 $p$ 积分的角度看，换元后是 $\int_{\ln3}^{+\infty}\dfrac{\mathrm du}{u^2}$，其中 $p=2>1$，必定收敛；数值上 $\dfrac{1}{\ln 3}\approx0.910$，量级合理。
>
> **易错点**：换元时上下限必须一起换：$x=3$ 对应 $u=\ln 3$，$x\to+\infty$ 对应 $u\to+\infty$，不能保留 $x$ 的上下限。常见错误还有把原函数写成含 $x\ln x$ 的式子，忘记 $\mathrm d(\ln x)=\dfrac{\mathrm dx}{x}$ 的配对。下限取 $3>1$ 保证了 $\ln x>0$，被积函数在积分区间上没有奇点。

**（4）** $\displaystyle\int_{0}^{+\infty}e^{-ax}\sin bx\,\mathrm dx$，$a>0$；

> **补充解答**
>
> **思路**：这是无穷区间上的反常积分，截断上限用 $M$（避免与参数 $b$ 混淆）。被积函数是指数函数乘正弦，原函数可通过两次分部积分回到自身，再解出原函数；令 $M\to+\infty$ 时，条件 $a>0$ 保证 $e^{-aM}\to0$，边界项消失，剩下常数项就是积分值。若 $a=0$，这个边界项不会衰减，积分一般发散。
>
> 记 $M>0$，考虑截断积分 $I_M=\displaystyle\int_0^M e^{-ax}\sin bx\,\mathrm dx$。取 $u=e^{-ax}$、$\mathrm dv=\sin bx\,\mathrm dx$，则 $v=-\dfrac1b\cos bx$：
>
> $$
> I_M=\left[-\frac{e^{-ax}\cos bx}{b}\right]_0^M
> -\frac{a}{b}\int_0^M e^{-ax}\cos bx\,\mathrm dx.
> $$
>
> 对后一积分同样分部，取 $u=e^{-ax}$、$\mathrm dv=\cos bx\,\mathrm dx$，则 $v=\dfrac1b\sin bx$：
>
> $$
> \int_0^M e^{-ax}\cos bx\,\mathrm dx
> =\left[\frac{e^{-ax}\sin bx}{b}\right]_0^M
> +\frac{a}{b}\int_0^M e^{-ax}\sin bx\,\mathrm dx.
> $$
>
> 把第二式代入第一式，并把含 $I_M$ 的项移到左边：
>
> $$
> I_M=\frac1b-\frac{e^{-aM}\cos bM}{b}
> -\frac{ae^{-aM}\sin bM}{b^2}-\frac{a^2}{b^2}I_M,
> $$
>
> $$
> \left(1+\frac{a^2}{b^2}\right)I_M
> =\frac1b-\frac{e^{-aM}(b\cos bM+a\sin bM)}{b^2}.
> $$
>
> 两边乘 $\dfrac{b^2}{a^2+b^2}$，得（$b\ne0$）
>
> $$
> I_M=\frac{b}{a^2+b^2}-\frac{e^{-aM}(a\sin bM+b\cos bM)}{a^2+b^2}.
> $$
>
> 当 $a>0$ 时 $e^{-aM}\to0$（$M\to+\infty$），而 $\lvert a\sin bM+b\cos bM\rvert\le\lvert a\rvert+\lvert b\rvert$ 有界，故边界项趋于 $0$。于是
>
> $$
> \int_0^{+\infty}e^{-ax}\sin bx\,\mathrm dx
> =\lim_{M\to+\infty}I_M=\frac{b}{a^2+b^2}.
> $$
>
> 极限存在且有限，积分收敛。$b=0$ 时被积函数恒为 $0$，积分值为 $0$，也符合公式 $\dfrac{0}{a^2}=0$。
>
> **回验**：直接求导验证原函数：
>
> $$
> \left[\frac{e^{-ax}(-a\sin bx-b\cos bx)}{a^2+b^2}\right]'
> =\frac{e^{-ax}\left[a(a\sin bx+b\cos bx)-ab\cos bx+b^2\sin bx\right]}{a^2+b^2}
> =e^{-ax}\sin bx.
> $$
>
> 代上下限 $M$ 与 $0$ 得到的正是上面的 $I_M$。此外 $b=0$ 时公式给出 $0$，$b\to0$ 时被积函数一致趋于 $0$，结果连续；分子是 $b$ 而不是 $a$，与 $\sin bx$ 的系数相匹配。
>
> **易错点**：① 截断上限不要再用 $b$，否则与 $\sin bx$ 中的参数 $b$ 混淆。② 条件 $a>0$ 不可丢：它保证 $e^{-aM}\to0$；若 $a=0$ 且 $b\ne0$，则 $\int_0^M\sin bx\,\mathrm dx=\dfrac{1-\cos bM}{b}$ 的极限不存在，积分发散。③ 两次分部积分的符号极易出错：第二次分部后 $\int e^{-ax}\cos bx\,\mathrm dx$ 前面是“$+\dfrac ab$”，代回第一式时整体乘“$-\dfrac ab$”，于是 $I_M$ 项的系数是 $-\dfrac{a^2}{b^2}$，移项后变加号。④ 结果的分母是 $a^2+b^2$，分子是 $b$，不要与 $\int_0^{+\infty}e^{-ax}\cos bx\,\mathrm dx=\dfrac{a}{a^2+b^2}$ 混淆。

**（5）** $\displaystyle\int_{0}^{+\infty}\dfrac{x\ln x}{(1+x^2)^2}\,\mathrm dx$．

> **补充解答**
>
> **思路**：这个积分两端都要按定义处理：$x\to0^+$ 时 $\ln x\to-\infty$，$x=0$ 是瑕点（但 $x\ln x\to0$，函数可以连续延拓到 $0$）；$x\to+\infty$ 是无穷积分。因此写成 $\int_0^1+\int_1^{+\infty}$ 两段，各自取极限，两段都收敛才能相加。求原函数时，令 $t=x^2$ 可把分母变成 $(1+t)^2$、$\ln x$ 变成 $\dfrac12\ln t$，再用分部积分。
>
> 先求不定积分。令 $t=x^2$，则 $\mathrm dt=2x\,\mathrm dx$，$\ln x=\dfrac12\ln t$（$x>0$），所以
>
> $$
> \int\frac{x\ln x}{(1+x^2)^2}\,\mathrm dx
> =\frac14\int\frac{\ln t}{(1+t)^2}\,\mathrm dt.
> $$
>
> 对后者分部：取 $u=\ln t$、$\mathrm dv=\dfrac{\mathrm dt}{(1+t)^2}$，则 $v=-\dfrac{1}{1+t}$，
>
> $$
> \begin{aligned}
> \int\frac{\ln t}{(1+t)^2}\,\mathrm dt
> &=-\frac{\ln t}{1+t}+\int\frac{\mathrm dt}{t(1+t)}\\
> &=-\frac{\ln t}{1+t}+\int\left(\frac1t-\frac1{1+t}\right)\mathrm dt\\
> &=\frac{t\ln t}{1+t}-\ln(1+t)+C.
> \end{aligned}
> $$
>
> 回代 $t=x^2$，注意 $\ln t=\ln x^2=2\ln x$，得到
>
> $$
> F(x)=\frac{x^2\ln x}{2(1+x^2)}-\frac14\ln(1+x^2)+C.
> $$
>
> 现在按定义分两段计算。
>
> 第一段（瑕点在 $0$）：对 $\varepsilon\in(0,1)$，
>
> $$
> \int_\varepsilon^1\frac{x\ln x}{(1+x^2)^2}\,\mathrm dx
> =F(1)-F(\varepsilon),\qquad F(1)=-\frac{\ln 2}{4}.
> $$
>
> 当 $\varepsilon\to0^+$ 时，$\varepsilon^2\ln\varepsilon\to0$（可用 L'Hospital 法则验证），$\ln(1+\varepsilon^2)\to0$，故 $F(\varepsilon)\to0$。于是
>
> $$
> \int_0^1\frac{x\ln x}{(1+x^2)^2}\,\mathrm dx=-\frac{\ln 2}{4},
> $$
>
> 第一段收敛。
>
> 第二段（无穷积分）：对 $b>1$，把 $F(b)$ 改写为
>
> $$
> \begin{aligned}
> F(b)&=\frac{b^2\ln b}{2(1+b^2)}-\frac14\ln b^2-\frac14\ln\left(1+\frac1{b^2}\right)\\
> &=-\frac{\ln b}{2(1+b^2)}-\frac14\ln\left(1+\frac1{b^2}\right),
> \end{aligned}
> $$
>
> 两项在 $b\to+\infty$ 时都趋于 $0$，所以 $\lim_{b\to+\infty}F(b)=0$。于是
>
> $$
> \int_1^{+\infty}\frac{x\ln x}{(1+x^2)^2}\,\mathrm dx
> =\lim_{b\to+\infty}\bigl[F(b)-F(1)\bigr]
> =0-\left(-\frac{\ln 2}{4}\right)=\frac{\ln 2}{4},
> $$
>
> 第二段也收敛。两段都收敛，所以原积分收敛，且
>
> $$
> \int_0^{+\infty}\frac{x\ln x}{(1+x^2)^2}\,\mathrm dx
> =-\frac{\ln 2}{4}+\frac{\ln 2}{4}=0.
> $$
>
> **回验（倒数对称）**：在 $[1,+\infty)$ 上作代换 $x=\dfrac1t$，$\mathrm dx=-\dfrac{\mathrm dt}{t^2}$；$x=1$ 时 $t=1$，$x=b$ 时 $t=\dfrac1b$，且
>
> $$
> \frac{x\ln x}{(1+x^2)^2}\,\mathrm dx
> =\frac{\frac1t(-\ln t)}{\left(1+\frac1{t^2}\right)^2}\left(-\frac{\mathrm dt}{t^2}\right)
> =\frac{t\ln t}{(1+t^2)^2}\,\mathrm dt.
> $$
>
> 所以
>
> $$
> \int_1^b\frac{x\ln x}{(1+x^2)^2}\,\mathrm dx
> =\int_1^{\frac1b}\frac{t\ln t}{(1+t^2)^2}\,\mathrm dt
> =-\int_{\frac1b}^{1}\frac{t\ln t}{(1+t^2)^2}\,\mathrm dt
> \longrightarrow-\int_0^1\frac{t\ln t}{(1+t^2)^2}\,\mathrm dt.
> $$
>
> 即 $\displaystyle\int_1^{+\infty}\dfrac{x\ln x}{(1+x^2)^2}\,\mathrm dx=-\int_0^1\dfrac{x\ln x}{(1+x^2)^2}\,\mathrm dx$，两段互为相反数，总和为 $0$，与逐段计算一致。也可看出被积函数在 $(0,1)$ 上为负、在 $(1,+\infty)$ 上为正，两部分绝对值相等。
>
> **易错点**：① 不能把 $\int_0^{+\infty}$ 直接代入原函数上下限了事，必须拆成 $\int_0^1$ 与 $\int_1^{+\infty}$ 两个独立的反常积分，确认各自收敛后再相加；这里恰好两段都收敛，并非“发散量相消”。② 部分分式 $\dfrac{1}{t(1+t)}=\dfrac1t-\dfrac1{1+t}$，积分得 $\ln\dfrac{t}{1+t}$，不要漏项或写反。③ 处理 $F(b)$ 的 $\infty-\infty$ 时，先合并成 $-\dfrac{\ln b}{2(1+b^2)}-\dfrac14\ln\left(1+\dfrac1{b^2}\right)$，两项各自趋于 $0$。④ 代换 $t=x^2$ 时 $\ln x^2=2\ln x$ 只对 $x>0$ 成立，本题积分区间为正，可以使用。

## 第 2 题

<!-- homework-topic: 高斯积分与配方法 -->

已知 $\displaystyle\int_{-\infty}^{+\infty}e^{-x^2}\,\mathrm dx=\sqrt{\pi}$，且 $\displaystyle\int_{-\infty}^{+\infty}Ae^{-x^2-x}\,\mathrm dx=1$，求 $A$.

> **补充解答**
>
> **思路**：已知积分是 $\int_{-\infty}^{+\infty}e^{-u^2}\,\mathrm du=\sqrt\pi$，而被积函数的指数是 $-x^2-x$，多了一次项。处理二次指数式的标准方法是**配方**：把 $-x^2-x$ 写成 $-\left(x+\dfrac12\right)^2+\dfrac14$，多出的常数因子 $e^{\frac14}$ 提到积分号外，剩下的 $e^{-\left(x+\frac12\right)^2}$ 通过平移 $u=x+\dfrac12$ 化为已知的高斯积分。
>
> 配方：
>
> $$
> -x^2-x=-\left(x+\frac12\right)^2+\frac14,
> \qquad
> e^{-x^2-x}=e^{\frac14}e^{-\left(x+\frac12\right)^2}.
> $$
>
> 令 $u=x+\dfrac12$，则 $\mathrm du=\mathrm dx$。当 $x$ 从 $-\infty$ 变到 $+\infty$ 时，$u$ 也从 $-\infty$ 变到 $+\infty$（平移不改变无穷区间），所以
>
> $$
> \int_{-\infty}^{+\infty}e^{-x^2-x}\,\mathrm dx
> =e^{\frac14}\int_{-\infty}^{+\infty}e^{-u^2}\,\mathrm du
> =e^{\frac14}\sqrt{\pi}.
> $$
>
> 代入条件：
>
> $$
> 1=\int_{-\infty}^{+\infty}Ae^{-x^2-x}\,\mathrm dx
> =Ae^{\frac14}\sqrt{\pi},
> $$
>
> 因此
>
> $$
> A=\frac{e^{-\frac14}}{\sqrt{\pi}}.
> $$
>
> **验算**：把 $A$ 乘回去：$Ae^{\frac14}\sqrt\pi=\dfrac{e^{-\frac14}}{\sqrt\pi}\cdot e^{\frac14}\sqrt\pi=1$，恰好还原条件。数值上 $\sqrt\pi\approx1.7725$，$e^{\frac14}\approx1.2840$，故 $A\approx\dfrac{1}{2.2758}\approx0.4394$。又因为 $e^{-x^2-x}=e^{\frac14}e^{-(x+\frac12)^2}$ 的积分比 $\int e^{-x^2}\,\mathrm dx$ 多出因子 $e^{\frac14}>1$，要使积分为 $1$，系数 $A$ 必须小于 $\dfrac{1}{\sqrt\pi}$，与结果一致。
>
> **易错点**：配方时符号最容易错：$-x^2-x=-\left(x+\dfrac12\right)^2+\dfrac14$，常数项是 $+\dfrac14$ 而不是 $-\dfrac14$，因此提出的是 $e^{+\frac14}$，最后 $A$ 中是 $e^{-\frac14}$。另外平移 $u=x+\dfrac12$ 后上下限仍是 $-\infty$ 与 $+\infty$，不要误把下限写成 $\dfrac12$。

## 第 3 题

<!-- homework-topic: 分部积分与 Γ 积分递推 -->

利用分部积分计算 $\displaystyle\int_{0}^{+\infty}x^ne^{-x}\,\mathrm dx$（$n$ 为自然数）.

> **补充解答**
>
> **思路**：这是无穷区间上的反常积分，应按定义先写截断积分 $\int_0^b$ 再令 $b\to+\infty$。被积函数是多项式 $x^n$ 乘指数 $e^{-x}$：对 $x^n$ 求导会降次，而 $e^{-x}$ 容易积分，正好用分部积分建立递推 $I_n=nI_{n-1}$，逐次降到 $I_0$ 得阶乘。关键一步是说明边界项 $b^ne^{-b}$ 在 $b\to+\infty$ 时趋于 $0$——指数衰减压过多项式增长。
>
> 对自然数 $n$ 记
>
> $$
> I_n=\int_0^{+\infty}x^ne^{-x}\,\mathrm dx.
> $$
>
> 先看 $n=0$：
>
> $$
> I_0=\int_0^{+\infty}e^{-x}\,\mathrm dx
> =\lim_{b\to+\infty}\bigl[-e^{-x}\bigr]_0^b
> =\lim_{b\to+\infty}\left(1-e^{-b}\right)=1.
> $$
>
> 当 $n\ge1$ 时，对截断积分分部：取 $u=x^n$、$\mathrm dv=e^{-x}\,\mathrm dx$，则 $\mathrm du=nx^{n-1}\,\mathrm dx$，$v=-e^{-x}$，
>
> $$
> \int_0^b x^ne^{-x}\,\mathrm dx
> =\Bigl[-x^ne^{-x}\Bigr]_0^b+n\int_0^b x^{n-1}e^{-x}\,\mathrm dx
> =-b^ne^{-b}+n\int_0^b x^{n-1}e^{-x}\,\mathrm dx,
> $$
>
> 这里下限 $x=0$ 处 $x^ne^{-x}=0$（因 $n\ge1$）。又对 $b>0$，由 $e^b$ 的幂级数展开中 $\dfrac{b^{n+1}}{(n+1)!}$ 这一项，
>
> $$
> 0<b^ne^{-b}=\frac{b^n}{e^b}
> \le\frac{b^n}{\frac{b^{n+1}}{(n+1)!}}
> =\frac{(n+1)!}{b}\to0\qquad(b\to+\infty),
> $$
>
> 故边界项趋于 $0$。令 $b\to+\infty$，得递推关系
>
> $$
> I_n=nI_{n-1}\qquad(n\ge1).
> $$
>
> 反复使用：
>
> $$
> I_n=nI_{n-1}=n(n-1)I_{n-2}=\cdots=n(n-1)\cdots2\cdot1\cdot I_0=n!.
> $$
>
> 所以
>
> $$
> \int_0^{+\infty}x^ne^{-x}\,\mathrm dx=n!\qquad(n=0,1,2,\dots).
> $$
>
> 对每个自然数 $n$ 极限都存在且有限，积分收敛。这也与第 26 讲 Γ 函数的结论 $\Gamma(n+1)=n!$ 一致，该积分正是 $\Gamma(n+1)$。
>
> **验算**：逐项核对低阶情形：$n=0$ 时 $I_0=1=0!$；$n=1$ 时 $I_1=1!=1$；$n=2$ 时 $I_2=2!=2$；$n=3$ 时 $I_3=3!=6$，均吻合。被积函数在 $[0,+\infty)$ 上非负，故 $I_n>0$；$x^ne^{-x}$ 在 $x=n$ 处取最大值 $\left(\dfrac ne\right)^n$，峰值随 $n$ 增大向右移动，积分值也随 $n$ 增大，与阶乘增长的方向一致。
>
> **易错点**：① 下限代入项在 $n\ge1$ 时为 $0$，但 $n=0$ 时下限项是 $-e^0=-1$，不能统一写 $0$，所以 $I_0$ 要单独算。② 边界项 $b^ne^{-b}\to0$ 是判别收敛的一部分，不能默认“显然为 $0$”，应当说明理由。③ 若题中“自然数”不含 $0$，则从 $I_1=1$ 起算，结论仍是 $n!$，两种约定结果相同。

## 第 4 题

<!-- homework-topic: 两曲线围成的平面图形面积 -->

求曲线 $y=\sqrt{x}$ 与 $y=x$ 所围图形的面积.

> **补充解答**
>
> **思路**：两条曲线围成的面积用 $\int_a^b\lvert\text{上曲线}-\text{下曲线}\rvert\,\mathrm dx$：先解交点定积分限，再比较区间内谁在上。$y=\sqrt x$ 与 $y=x$ 都是过原点的增函数，需要找出第二个交点，并判断在交点之间 $\sqrt x$ 与 $x$ 的大小。
>
> 解交点：由 $\sqrt x=x$，两边平方得 $x=x^2$，即 $x(x-1)=0$，所以 $x=0$ 或 $x=1$（平方不产生增根，因为 $x\ge0$ 时两边都非负）。在 $[0,1]$ 上，$\sqrt x\ge x$（因为 $0\le x\le1$ 时 $\sqrt x\ge x$），上曲线是 $y=\sqrt x$。于是
>
> $$
> S=\int_0^1\left(\sqrt x-x\right)\mathrm dx
> =\left[\frac23x^{\frac32}-\frac12x^2\right]_0^1
> =\frac23-\frac12=\frac16.
> $$
>
> **回验**：在 $[0,1]$ 上 $\sqrt x-x=\sqrt x(1-\sqrt x)\ge0$，面积必为正，$\dfrac16>0$ 合理。被积函数 $\sqrt x-x$ 的最大值在 $x=\dfrac14$ 处取得，值为 $\dfrac12-\dfrac14=\dfrac14$，故面积不超过底乘高 $1\times\dfrac14=\dfrac14$，而 $\dfrac16<\dfrac14$，相符。若上下曲线写反，积分会得到 $-\dfrac16$，可以此作符号检查。
>
> **易错点**：① 面积公式中是“上减下”，在 $(0,1)$ 上 $\sqrt x>x$，被积函数应为 $\sqrt x-x$，写成 $x-\sqrt x$ 会得到负值。② 交点 $x=0$ 也是边界，不要漏掉。③ 原函数 $\int\sqrt x\,\mathrm dx=\dfrac23x^{\frac32}$，不要与 $\dfrac{1}{2\sqrt x}$ 混淆。

## 第 5 题

<!-- homework-topic: 极坐标下两曲线公共部分的面积 -->

求 $r=3\cos\theta$ 与 $r=1+\cos\theta$ 所围图形的公共部分的面积.

> **补充解答**
>
> **思路**：求两条极坐标曲线所围区域的公共部分，先要认清各自是什么图形、交点在哪里，再按“同一方向上谁离极点近，边界就是谁”来定积分。沿方向 $\theta$ 从极点出发，公共区域内的点既要满足 $r\le3\cos\theta$（在圆内），又要满足 $r\le1+\cos\theta$（在心脏线内），所以公共区域的上边界取两条曲线中较小的那一段。极坐标面积用 $\dfrac12\int r^2\,\mathrm d\theta$，并在交点对应的角度处拆段。
>
> 先认清图形：
>
> - $r=3\cos\theta$：两边乘 $r$ 得 $r^2=3r\cos\theta$，即 $x^2+y^2=3x$，配方得 $\left(x-\dfrac32\right)^2+y^2=\dfrac94$，是以 $\left(\dfrac32,0\right)$ 为圆心、$\dfrac32$ 为半径、过极点的圆。当 $\theta\in\left[-\dfrac\pi2,\dfrac\pi2\right]$ 时 $r\ge0$，恰好描出整个圆；$\theta$ 超出这个范围时 $r<0$，对应的点仍在同一个圆上，不必另行计入。
> - $r=1+\cos\theta$：心脏线，过极点（$\theta=\pi$ 时 $r=0$），在 $\theta=0$ 方向伸到最远点 $(2,0)$。
>
> ![公共区域按极角分成中间的青绿色区域和上下两块橙色区域](/images/campus-mathematical-analysis/hw10-polar.webp)
>
> 图中两条虚线经过两个非零交点。青绿色部分的外边界是心脏线，橙色部分的外边界是圆弧。极点也在两条曲线上，但在那里极径为零，无须另分区间。
>
> 求非零交点：令 $3\cos\theta=1+\cos\theta$，得 $\cos\theta=\dfrac12$，在 $\left\lvert\theta\right\rvert\le\dfrac\pi2$ 内交点为 $\theta=\pm\dfrac\pi3$，对应直角坐标 $\left(\dfrac34,\pm\dfrac{3\sqrt3}{4}\right)$。
>
> 在 $0\le\theta\le\dfrac\pi2$ 上比较两曲线的极径：
>
> $$
> 3\cos\theta-(1+\cos\theta)=2\cos\theta-1
> \begin{cases}
> \gt 0, & 0\le\theta<\frac\pi3,\\[2mm]
> \lt 0, & \frac\pi3<\theta\le\frac\pi2.
> \end{cases}
> $$
>
> 所以在 $0\le\theta\le\dfrac\pi3$ 内公共区域以心脏线 $r=1+\cos\theta$ 为边界；在 $\dfrac\pi3\le\theta\le\dfrac\pi2$ 内以圆 $r=3\cos\theta$ 为边界。图形关于极轴（$x$ 轴）对称，上下面积相等，故
>
> $$
> S=2\left[\frac12\int_0^{\frac\pi3}(1+\cos\theta)^2\,\mathrm d\theta
> +\frac12\int_{\frac\pi3}^{\frac\pi2}(3\cos\theta)^2\,\mathrm d\theta\right].
> $$
>
> 分别计算两个积分。第一个：
>
> $$
> \begin{aligned}
> \int_0^{\frac\pi3}(1+\cos\theta)^2\,\mathrm d\theta
> &=\int_0^{\frac\pi3}\left(1+2\cos\theta+\cos^2\theta\right)\mathrm d\theta\\
> &=\int_0^{\frac\pi3}\left(\frac32+2\cos\theta+\frac12\cos2\theta\right)\mathrm d\theta\\
> &=\left[\frac32\theta+2\sin\theta+\frac14\sin2\theta\right]_0^{\frac\pi3}\\
> &=\frac\pi2+\frac{9\sqrt3}{8}.
> \end{aligned}
> $$
>
> 第二个：
>
> $$
> \begin{aligned}
> \int_{\frac\pi3}^{\frac\pi2}9\cos^2\theta\,\mathrm d\theta
> &=9\int_{\frac\pi3}^{\frac\pi2}\frac{1+\cos2\theta}{2}\,\mathrm d\theta
> =\frac92\left[\theta+\frac12\sin2\theta\right]_{\frac\pi3}^{\frac\pi2}\\
> &=\frac92\left[\left(\frac\pi2+0\right)-\left(\frac\pi3+\frac{\sqrt3}{4}\right)\right]\\
> &=\frac92\left(\frac\pi6-\frac{\sqrt3}{4}\right)
> =\frac{3\pi}{4}-\frac{9\sqrt3}{8}.
> \end{aligned}
> $$
>
> 相加时 $\dfrac{9\sqrt3}{8}$ 恰好抵消：
>
> $$
> S=\left(\frac\pi2+\frac{9\sqrt3}{8}\right)+\left(\frac{3\pi}{4}-\frac{9\sqrt3}{8}\right)
> =\frac{5\pi}{4}.
> $$
>
> **验算**：数值上 $S=\dfrac{5\pi}{4}\approx3.927$。心脏线所围总面积为 $\dfrac12\int_0^{2\pi}(1+\cos\theta)^2\,\mathrm d\theta=\dfrac{3\pi}{2}\approx4.712$，圆面积为 $\pi\left(\dfrac32\right)^2=\dfrac{9\pi}{4}\approx7.069$，公共面积 $\dfrac{5\pi}{4}$ 小于两者，符合“公共部分”的含义。再核实交点在圆上：$\left(\dfrac34-\dfrac32\right)^2+\left(\dfrac{3\sqrt3}{4}\right)^2=\dfrac{9}{16}+\dfrac{27}{16}=\dfrac94$，正是半径平方 $\left(\dfrac32\right)^2$。
>
> **易错点**：① 只算 $\dfrac12\int_{-\frac\pi3}^{\frac\pi3}(1+\cos\theta)^2\,\mathrm d\theta$ 会漏掉 $\dfrac\pi3\le\lvert\theta\rvert\le\dfrac\pi2$ 内由圆弧围成的两块区域；公共边界由心脏线的一段和圆的两段共同组成。② $r=3\cos\theta$ 在 $\theta\in\left(\dfrac\pi2,\dfrac{3\pi}{2}\right)$ 为负，它对应的点仍在同一个圆上；积分若盲目取 $[-\pi,\pi]$ 会重复计算，只需 $\lvert\theta\rvert\le\dfrac\pi2$。③ 两条曲线都过极点，必须在交点 $\theta=\pm\dfrac\pi3$ 处拆段，使每段上的 $r(\theta)$ 都是同一个边界。

## 第 6 题

<!-- homework-topic: 绕 y 轴旋转的旋转体体积（柱壳法） -->

曲线 $y=(x-1)(x-2)$ 和 $x$ 轴围成一平面图形，求此平面图形绕 $y$ 轴旋转一周所成旋转体的体积.

> **补充解答**
>
> **思路**：旋转轴是 $y$ 轴，而图形边界以 $y=f(x)$ 的形式给出。绕 $y$ 轴旋转时，竖直窄条扫出的是薄壁圆筒（柱壳），体积微元是“侧面积 $2\pi x\cdot\text{高}$ 乘厚度 $\mathrm dx$”，即 $\mathrm dV=2\pi x\lvert y\rvert\,\mathrm dx$；把所有柱壳累加得 $V=2\pi\int_a^b x\lvert y\rvert\,\mathrm dx$。这比把 $y=f(x)$ 反解成两个 $x$ 再对 $y$ 积分更直接。也可以反过来用水平薄片作圆环法，作为验算。
>
> 先看图形：$y=(x-1)(x-2)=x^2-3x+2$ 开口向上，与 $x$ 轴交于 $x=1,2$，在 $(1,2)$ 内 $y<0$，顶点为 $\left(\dfrac32,-\dfrac14\right)$。所以图形是 $1\le x\le2$ 上曲线与 $x$ 轴之间的部分，高为
>
> $$
> \lvert y\rvert=-(x-1)(x-2)=(x-1)(2-x).
> $$
>
> 在横坐标 $x\in[1,2]$ 处取宽 $\mathrm dx$ 的竖直窄条，绕 $y$ 轴旋转一周得到半径 $x$、高 $\lvert y\rvert$、厚度 $\mathrm dx$ 的薄柱壳，体积微元 $\mathrm dV=2\pi x\lvert y\rvert\,\mathrm dx$。于是
>
> $$
> \begin{aligned}
> V&=2\pi\int_1^2x(x-1)(2-x)\,\mathrm dx\\
> &=2\pi\int_1^2\left(-x^3+3x^2-2x\right)\mathrm dx\\
> &=2\pi\left[-\frac{x^4}{4}+x^3-x^2\right]_1^2\\
> &=2\pi\left[0-\left(-\frac14\right)\right]
> =\frac{\pi}{2}.
> \end{aligned}
> $$
>
> **另解（圆环法，验算）**：对水平薄片积分。由 $y=x^2-3x+2$ 解出
>
> $$
> x=\frac{3\pm\sqrt{1+4y}}{2},\qquad -\frac14\le y\le0.
> $$
>
> 高度 $y$ 处的水平薄片绕 $y$ 轴扫出圆环，外半径 $x_+=\dfrac{3+\sqrt{1+4y}}{2}$，内半径 $x_-=\dfrac{3-\sqrt{1+4y}}{2}$，圆环面积
>
> $$
> \pi\left(x_+^2-x_-^2\right)=\pi(x_+-x_-)(x_++x_-)=\pi\sqrt{1+4y}\cdot3=3\pi\sqrt{1+4y}.
> $$
>
> 所以
>
> $$
> V=\int_{-\frac14}^03\pi\sqrt{1+4y}\,\mathrm dy
> =3\pi\cdot\frac16\Bigl[(1+4y)^{\frac32}\Bigr]_{-\frac14}^0
> =\frac{\pi}{2}(1-0)=\frac{\pi}{2}.
> $$
>
> 两种方法结果一致。此外，由抛物线关于直线 $x=\dfrac32$ 对称，图形的形心横坐标 $\bar x=\dfrac32$；底面积 $S=\int_1^2(x-1)(2-x)\,\mathrm dx=\dfrac16$。由古尔丁（Pappus）定理，$V=2\pi\bar xS=2\pi\cdot\dfrac32\cdot\dfrac16=\dfrac\pi2$，与两种积分计算吻合。
>
> **易错点**：① 在 $(1,2)$ 上 $y<0$，高度是 $\lvert y\rvert=(x-1)(2-x)$，直接写 $y$ 会使体积变成 $-\dfrac\pi2$。② 柱壳的半径是 $x$（窄条到 $y$ 轴的距离），不是高 $\lvert y\rvert$，也不是 $2-x$。③ $\pi\int_1^2y^2\,\mathrm dx$ 是绕 $x$ 轴旋转的体积，绕 $y$ 轴必须用柱壳法或圆环法。④ 竖直窄条绕 $y$ 轴一周的周长是 $2\pi x$，不要漏掉 $2\pi$。

## 第 7 题

<!-- homework-topic: 显式曲线的弧长 -->

求曲线 $y=\ln(1-x^2)$ 上相应于 $0\le x\le\dfrac12$ 的一段弧的长度.

> **补充解答**
>
> **思路**：显式曲线 $y=f(x)$ 的弧长公式是 $l=\int_a^b\sqrt{1+[f'(x)]^2}\,\mathrm dx$。先求导再通分，本题的 $1+y'^2$ 恰好是完全平方之比，开方后成为有理函数，最后用部分分式积分。
>
> 求导：
>
> $$
> y'=\frac{-2x}{1-x^2}.
> $$
>
> 于是
>
> $$
> 1+y'^2
> =1+\frac{4x^2}{(1-x^2)^2}
> =\frac{(1-x^2)^2+4x^2}{(1-x^2)^2}
> =\frac{1-2x^2+x^4+4x^2}{(1-x^2)^2}
> =\frac{(1+x^2)^2}{(1-x^2)^2}.
> $$
>
> 在 $0\le x\le\dfrac12$ 上 $1-x^2>0$、$1+x^2>0$，所以
>
> $$
> \sqrt{1+y'^2}=\frac{1+x^2}{1-x^2}.
> $$
>
> 弧长
>
> $$
> \begin{aligned}
> l&=\int_0^{\frac12}\frac{1+x^2}{1-x^2}\,\mathrm dx
> =\int_0^{\frac12}\left(-1+\frac{2}{1-x^2}\right)\mathrm dx\\
> &=\int_0^{\frac12}\left(-1+\frac{1}{1+x}+\frac{1}{1-x}\right)\mathrm dx\\
> &=\left[-x+\ln\frac{1+x}{1-x}\right]_0^{\frac12}
> =-\frac12+\ln\frac{\frac32}{\frac12}
> =\ln 3-\frac12.
> \end{aligned}
> $$
>
> **回验**：求导检验原函数：$\left(\ln\dfrac{1+x}{1-x}-x\right)'=\dfrac{1}{1+x}+\dfrac{1}{1-x}-1=\dfrac{2}{1-x^2}-1=\dfrac{1+x^2}{1-x^2}$，与被积函数一致。数值上 $\ln 3-\dfrac12\approx1.0986-0.5=0.5986$；曲线段两端点为 $(0,0)$ 与 $\left(\dfrac12,\ln\dfrac34\right)\approx(0.5,-0.2877)$，弦长约 $\sqrt{0.5^2+0.2877^2}\approx0.5769$，弧长 $0.5986$ 略大于弦长，符合“弧长不小于弦长”。
>
> **易错点**：① 通分后分子是 $(1+x^2)^2$，开方得 $\lvert1+x^2\rvert=1+x^2$；分母开方得 $\lvert1-x^2\rvert=1-x^2$，在 $0\le x\le\dfrac12$ 上成立；若积分区间跨过 $x=1$，绝对值要去掉必须重新讨论。② 拆项时 $\dfrac{1+x^2}{1-x^2}=-1+\dfrac{2}{1-x^2}$，前面的 $-1$ 不能丢，它贡献了 $-\dfrac12$。③ $\int\dfrac{\mathrm dx}{1-x^2}=\dfrac12\ln\dfrac{1+x}{1-x}$，乘以外面的 $2$ 才是 $\ln\dfrac{1+x}{1-x}$，系数不要漏。

## 第 8 题

<!-- homework-topic: 心脏线的全长 -->

求心脏线 $r=a(1+\cos\theta)$ 的全长.

> **补充解答**
>
> **思路**：极坐标曲线 $r=r(\theta)$ 的弧长微元是 $\mathrm dl=\sqrt{r^2+r'^2}\,\mathrm d\theta$。先算 $r^2+r'^2$，用二倍角公式化成完全平方；再确定参数范围与绝对值符号。心脏线在 $\theta\in[-\pi,\pi]$ 上完整描出一次，且关于极轴对称，可用对称性只算 $[0,\pi]$ 再乘 $2$。
>
> 设 $a>0$。由 $r=a(1+\cos\theta)$ 得 $r'=-a\sin\theta$，所以
>
> $$
> r^2+r'^2
> =a^2\left[(1+\cos\theta)^2+\sin^2\theta\right]
> =a^2\left(1+2\cos\theta+\cos^2\theta+\sin^2\theta\right)
> =2a^2(1+\cos\theta).
> $$
>
> 用 $1+\cos\theta=2\cos^2\dfrac\theta2$，得
>
> $$
> \sqrt{r^2+r'^2}=a\sqrt{4\cos^2\frac\theta2}=2a\left|\cos\frac\theta2\right|.
> $$
>
> 曲线关于极轴对称，全长等于 $[0,\pi]$ 上弧长的 $2$ 倍。当 $0\le\theta\le\pi$ 时 $0\le\dfrac\theta2\le\dfrac\pi2$，$\cos\dfrac\theta2\ge0$，绝对值可以去掉：
>
> $$
> \begin{aligned}
> L&=2\int_0^\pi2a\cos\frac\theta2\,\mathrm d\theta
> =4a\left[2\sin\frac\theta2\right]_0^\pi\\
> &=8a\left(\sin\frac\pi2-\sin0\right)=8a.
> \end{aligned}
> $$
>
> 若 $a<0$，长度取 $8\lvert a\rvert$；通常心脏线约定 $a>0$，答案为 $8a$。
>
> **验算**：也可在 $[-\pi,\pi]$ 上直接积分：该区间上 $\cos\dfrac\theta2\ge0$，所以 $L=\int_{-\pi}^{\pi}2a\cos\dfrac\theta2\,\mathrm d\theta=2a\cdot2\left[\sin\dfrac\theta2\right]_{-\pi}^{\pi}=8a$，与对称性计算一致。$a=1$ 时 $L=8$，稍大于半径相当的圆周长 $2\pi\approx6.283$。
>
> **易错点**：① $\sqrt{4a^2\cos^2\dfrac\theta2}=2\lvert a\rvert\left\lvert\cos\dfrac\theta2\right\rvert$。若取 $[0,2\pi]$ 积分，$\cos\dfrac\theta2$ 在 $(\pi,2\pi]$ 为负，丢掉绝对值会使后一半弧长算成负值，总长为 $0$；所以要么用 $[-\pi,\pi]$，要么用 $[0,\pi]$ 乘 $2$。② 弧长用 $\sqrt{r^2+r'^2}$，不要与极坐标面积公式 $\dfrac12\int r^2\,\mathrm d\theta$ 混淆。③ 不要漏掉 $r'$ 的平方项。

## 第 9 题

<!-- homework-topic: 星形线所围面积 -->

求星形线 $\begin{cases}x=a\cos^3t,\\ y=a\sin^3t\end{cases}$ 所围图形的面积.

> **补充解答**
>
> **思路**：星形线由参数方程给出，关于两条坐标轴和原点都对称，只需算第一象限部分再乘 $4$。第一象限对应 $0\le t\le\dfrac\pi2$，用参数形式的面积公式 $S=\int y\,\lvert\mathrm dx\rvert$；确定符号后化为 $t$ 的定积分，再用 Wallis 公式（或 Beta 函数）计算。
>
> 设 $a>0$。第一象限内 $t\in\left[0,\dfrac\pi2\right]$，$x=a\cos^3t$ 从 $a$ 单调减到 $0$，$y=a\sin^3t$ 从 $0$ 增到 $a$，第一象限部分的面积为
>
> $$
> S_1=\int_0^a y\,\mathrm dx.
> $$
>
> 换元到 $t$：$\mathrm dx=-3a\cos^2t\sin t\,\mathrm dt$；$x=0$ 对应 $t=\dfrac\pi2$，$x=a$ 对应 $t=0$。于是
>
> $$
> S_1=\int_{\frac\pi2}^0a\sin^3t\cdot\left(-3a\cos^2t\sin t\right)\mathrm dt
> =3a^2\int_0^{\frac\pi2}\sin^4t\cos^2t\,\mathrm dt.
> $$
>
> 四个象限的部分面积相等，所以
>
> $$
> S=4S_1=12a^2\int_0^{\frac\pi2}\sin^4t\cos^2t\,\mathrm dt.
> $$
>
> 用 $\cos^2t=1-\sin^2t$ 与 Wallis 公式：
>
> $$
> \begin{aligned}
> \int_0^{\frac\pi2}\sin^4t\cos^2t\,\mathrm dt
> &=\int_0^{\frac\pi2}\left(\sin^4t-\sin^6t\right)\mathrm dt\\
> &=\frac34\cdot\frac12\cdot\frac\pi2
> -\frac56\cdot\frac34\cdot\frac12\cdot\frac\pi2\\
> &=\frac{3\pi}{16}-\frac{5\pi}{32}=\frac{\pi}{32}.
> \end{aligned}
> $$
>
> 因此
>
> $$
> S=12a^2\cdot\frac{\pi}{32}=\frac{3\pi a^2}{8}.
> $$
>
> **验算（Beta 函数与图形范围）**：先算 $\int_0^{\frac\pi2}\sin^4t\cos^2t\,\mathrm dt$：
>
> $$
> \int_0^{\frac\pi2}\sin^4t\cos^2t\,\mathrm dt
> =\frac12\mathrm B\!\left(\frac52,\frac32\right)
> =\frac12\cdot\frac{\Gamma\left(\frac52\right)\Gamma\left(\frac32\right)}{\Gamma(4)}
> =\frac12\cdot\frac{\frac{3\sqrt\pi}{4}\cdot\frac{\sqrt\pi}{2}}{6}
> =\frac{\pi}{32},
> $$
>
> 同样得到 $S=12a^2\cdot\dfrac{\pi}{32}=\dfrac{3\pi a^2}{8}$。$a=1$ 时 $S=\dfrac{3\pi}{8}\approx1.178$。星形线上任一点满足 $x^2+y^2=a^2(\cos^6t+\sin^6t)\le a^2$，所以它位于圆 $x^2+y^2=a^2$（面积 $\pi\approx3.142$）内；又 $\lvert x\rvert+\lvert y\rvert=a(\lvert\cos t\rvert^3+\lvert\sin t\rvert^3)\le a$，图形位于菱形 $\lvert x\rvert+\lvert y\rvert\le a$（面积 $2$）内，$1.178$ 小于 $2$ 与 $3.142$，合理。
>
> **易错点**：① 参数 $t$ 从 $0$ 到 $2\pi$ 描出整条曲线，但若直接对 $[0,2\pi]$ 用 $\int yx'\,\mathrm dt$ 而不分象限、不加绝对值，正负面积会抵消得到 $0$；先取第一象限乘 $4$ 最稳妥。② 换元时 $x$ 从 $0$ 增到 $a$ 对应 $t$ 从 $\dfrac\pi2$ 减到 $0$，负号要处理清楚（本题两个负号相消得正面积）。③ Wallis 公式为 $\int_0^{\frac\pi2}\sin^{2n}t\,\mathrm dt=\dfrac{(2n-1)!!}{(2n)!!}\cdot\dfrac\pi2$，本题 $\int_0^{\frac\pi2}\sin^4t\,\mathrm dt=\dfrac34\cdot\dfrac12\cdot\dfrac\pi2$，不要漏掉最后的 $\dfrac\pi2$。

## 第 10 题

<!-- homework-topic: 旋转曲面的侧面积 -->

求下列平面曲线绕指定轴旋转所得旋转体的侧面积：

**（1）** $y=\sin x$，$0\le x\le\pi$，绕 $x$ 轴；

> **补充解答**
>
> **思路**：曲线 $y=f(x)\ge0$ 绕 $x$ 轴旋转的侧面积公式是 $S=2\pi\int_a^b y\sqrt{1+y'^2}\,\mathrm dx$：把弧分成小段 $\mathrm dl=\sqrt{1+y'^2}\,\mathrm dx$，每段绕轴扫出半径 $y$、宽 $\mathrm dl$ 的窄带，面积为 $2\pi y\,\mathrm dl$。这里 $y=\sin x$ 在 $[0,\pi]$ 上非负，$y'=\cos x$，代入后令 $u=\cos x$ 可化为标准积分 $\int\sqrt{1+u^2}\,\mathrm du$。
>
> $y=\sin x$，$y'=\cos x$，$\mathrm dl=\sqrt{1+\cos^2x}\,\mathrm dx$。在 $[0,\pi]$ 上 $\sin x\ge0$，故
>
> $$
> S=2\pi\int_0^\pi\sin x\sqrt{1+\cos^2x}\,\mathrm dx.
> $$
>
> 令 $u=\cos x$，$\mathrm du=-\sin x\,\mathrm dx$；$x=0$ 时 $u=1$，$x=\pi$ 时 $u=-1$。于是
>
> $$
> S=2\pi\int_1^{-1}\sqrt{1+u^2}\,(-\mathrm du)
> =2\pi\int_{-1}^1\sqrt{1+u^2}\,\mathrm du
> =4\pi\int_0^1\sqrt{1+u^2}\,\mathrm du.
> $$
>
> 计算不定积分。设 $J=\int\sqrt{1+u^2}\,\mathrm du$，分部积分得
>
> $$
> \begin{aligned}
> J&=u\sqrt{1+u^2}-\int\frac{u^2}{\sqrt{1+u^2}}\,\mathrm du
> =u\sqrt{1+u^2}-\int\frac{(1+u^2)-1}{\sqrt{1+u^2}}\,\mathrm du\\
> &=u\sqrt{1+u^2}-J+\ln\left(u+\sqrt{1+u^2}\right),
> \end{aligned}
> $$
>
> 所以
>
> $$
> J=\frac12\left[u\sqrt{1+u^2}+\ln\left(u+\sqrt{1+u^2}\right)\right]+C.
> $$
>
> 代入上下限：
>
> $$
> \int_0^1\sqrt{1+u^2}\,\mathrm du
> =\frac12\left[\sqrt2+\ln(1+\sqrt2)\right].
> $$
>
> 因此
>
> $$
> S=4\pi\cdot\frac12\left[\sqrt2+\ln(1+\sqrt2)\right]
> =2\pi\left[\sqrt2+\ln(1+\sqrt2)\right].
> $$
>
> **验算**：数值上 $S=2\pi\left(\sqrt2+\ln(1+\sqrt2)\right)\approx2\pi(1.4142+0.8814)\approx14.42$。半径为 $1$、长为 $\pi$ 的圆柱侧面积是 $2\pi\cdot1\cdot\pi=2\pi^2\approx19.74$；本题曲线 $y=\sin x$ 在 $[0,\pi]$ 上的平均高度为 $\dfrac1\pi\int_0^\pi\sin x\,\mathrm dx=\dfrac2\pi\approx0.637<1$，而弧长 $\int_0^\pi\sqrt{1+\cos^2x}\,\mathrm dx\approx3.82>\pi$，两者综合后 $14.42<19.74$，结果合理。也可由对称性 $\sin(\pi-x)=\sin x$、$\cos^2(\pi-x)=\cos^2x$ 将积分写成 $S=4\pi\int_0^{\frac\pi2}\sin x\sqrt{1+\cos^2x}\,\mathrm dx$，与上式一致。
>
> **易错点**：① 旋转曲面面积微元是 $2\pi y\,\mathrm dl=2\pi y\sqrt{1+y'^2}\,\mathrm dx$，多一个 $\sqrt{1+y'^2}$；不能写成 $\int2\pi y\,\mathrm dx$，也不能写成圆盘体积 $\pi y^2$。② $y=\sin x$ 在 $[0,\pi]$ 上非负，直接取 $y$；若区间换到 $[\pi,2\pi]$，$y<0$，须取 $\lvert y\rvert$，因为旋转半径是点到轴的距离。③ 换元 $u=\cos x$ 时 $\mathrm du=-\sin x\,\mathrm dx$ 带负号，与上下限翻转相消，最后区间是 $[-1,1]$。

**（2）** $x=a(t-\sin t)$，$y=a(1-\cos t)$，$0\le t\le2\pi$，绕直线 $y=2a$.

> **补充解答**
>
> **思路**：旋转轴从 $x$ 轴换成直线 $y=2a$，公式中“到轴的距离”要相应换成 $\lvert y-2a\rvert$，弧长微元仍用 $\sqrt{x'^2+y'^2}\,\mathrm dt$，即 $S=2\pi\int\lvert y(t)-2a\rvert\sqrt{x'^2+y'^2}\,\mathrm dt$。先看摆线一拱与直线的位置关系：$y=a(1-\cos t)\in[0,2a]$，最高点 $y=2a$ 恰在直线 $y=2a$ 上（$t=\pi$），所以曲线位于直线下方，$\lvert y-2a\rvert=2a-y=a(1+\cos t)$。再把弧长微元用半角公式化简，最后用半角换元算出。
>
> 设 $a>0$。$x'=a(1-\cos t)$，$y'=a\sin t$，所以
>
> $$
> \begin{aligned}
> \sqrt{x'^2+y'^2}
> &=a\sqrt{(1-\cos t)^2+\sin^2t}
> =a\sqrt{2-2\cos t}\\
> &=a\sqrt{4\sin^2\frac t2}
> =2a\sin\frac t2,
> \end{aligned}
> $$
>
> 这里 $0\le t\le2\pi$ 使 $0\le\dfrac t2\le\pi$，$\sin\dfrac t2\ge0$，可以去掉绝对值。曲线上任一点到直线 $y=2a$ 的距离为
>
> $$
> \lvert y-2a\rvert=2a-a(1-\cos t)=a(1+\cos t).
> $$
>
> 于是侧面积
>
> $$
> \begin{aligned}
> S&=2\pi\int_0^{2\pi}a(1+\cos t)\cdot2a\sin\frac t2\,\mathrm dt\\
> &=4\pi a^2\int_0^{2\pi}(1+\cos t)\sin\frac t2\,\mathrm dt.
> \end{aligned}
> $$
>
> 用 $1+\cos t=2\cos^2\dfrac t2$：
>
> $$
> \int_0^{2\pi}(1+\cos t)\sin\frac t2\,\mathrm dt
> =2\int_0^{2\pi}\cos^2\frac t2\sin\frac t2\,\mathrm dt.
> $$
>
> 令 $u=\cos\dfrac t2$，则 $\mathrm du=-\dfrac12\sin\dfrac t2\,\mathrm dt$，$\sin\dfrac t2\,\mathrm dt=-2\,\mathrm du$；$t=0$ 时 $u=1$，$t=2\pi$ 时 $u=-1$：
>
> $$
> 2\int_0^{2\pi}\cos^2\frac t2\sin\frac t2\,\mathrm dt
> =2\int_1^{-1}u^2(-2\,\mathrm du)
> =4\int_{-1}^1u^2\,\mathrm du
> =4\cdot\frac23=\frac83.
> $$
>
> 所以
>
> $$
> S=4\pi a^2\cdot\frac83=\frac{32\pi a^2}{3}.
> $$
>
> **验算**：摆线一拱绕 $x$ 轴旋转的侧面积为 $\dfrac{64\pi a^2}{3}$。绕 $x$ 轴时旋转半径是 $y=a(1-\cos t)$，绕 $y=2a$ 时旋转半径是 $2a-y=a(1+\cos t)$，直接计算两个积分：
>
> $$
> \int_0^{2\pi}(1+\cos t)\sin\frac t2\,\mathrm dt=\frac83,\qquad
> \int_0^{2\pi}(1-\cos t)\sin\frac t2\,\mathrm dt=\frac{16}{3},
> $$
>
> 前者恰为后者的一半，因此本题结果为 $\dfrac{32\pi a^2}{3}$，是绕 $x$ 轴结果的一半，数值上 $\dfrac{32\pi}{3}\approx33.51$。再按加权平均看：摆线一拱长 $8a$，本题的 $\dfrac{S}{2\pi\cdot8a}=\dfrac{2a}{3}$ 是曲线上各点到直线 $y=2a$ 距离按弧长的平均值，介于 $0$ 与最大值 $2a$ 之间，合理。
>
> **易错点**：① 旋转轴是 $y=2a$，半径是 $2a-y=a(1+\cos t)$，不是 $y$，不要照搬绕 $x$ 轴的公式。② 必须先说明曲线在直线的哪一侧：$0\le y\le2a$，所以 $2a-y\ge0$，绝对值可以直接去掉。③ $\sqrt{x'^2+y'^2}=2a\sin\dfrac t2$ 在 $[0,2\pi]$ 上成立，是因为 $\sin\dfrac t2\ge0$；若参数区间不同要注意加绝对值。④ 最后换元 $u=\cos\dfrac t2$ 时 $\mathrm du=-\dfrac12\sin\dfrac t2\,\mathrm dt$，系数 $-\dfrac12$ 容易漏掉而把 $\dfrac83$ 算错。

> 原卷页末说明：以上作业书面完成，并在系统提交。自我测试：完成第四章总习题，并自行对照答案订正。

## 课堂小结

> **关键结论**：反常积分一律“先截断、算定积分、再取极限”：无穷区间截去远处的尾巴，无界函数截去奇点附近的一段，极限存在且有限才收敛，收敛时积分值就是该极限。含参无穷积分 $\int_0^{+\infty}e^{-ax}\sin bx\,\mathrm dx$（$a>0$）靠两次分部积分回到自身，边界项由 $e^{-aM}\to0$ 消失；$\int_0^{+\infty}x^ne^{-x}\,\mathrm dx=n!$。几何应用的核心是选对微元：两曲线围成的面积 $\int(\text{上}-\text{下})\,\mathrm dx$ 或极坐标 $\dfrac12\int r^2\,\mathrm d\theta$；绕 $x$ 轴的体积 $\pi\int y^2\,\mathrm dx$，绕 $y$ 轴的体积用柱壳法 $2\pi\int x\lvert y\rvert\,\mathrm dx$；弧长 $\int\sqrt{1+y'^2}\,\mathrm dx$、$\int\sqrt{x'^2+y'^2}\,\mathrm dt$ 或 $\int\sqrt{r^2+r'^2}\,\mathrm d\theta$；旋转曲面侧面积 $2\pi\int(\text{到轴的距离})\,\mathrm dl$。

> **易错点**：① 先找奇点（如 $\int_0^4\dfrac{\mathrm dx}{\sqrt{16-x^2}}$ 的 $x=4$、$\int_0^{+\infty}\dfrac{x\ln x}{(1+x^2)^2}\,\mathrm dx$ 的 $x=0$），按定义取单侧极限。② 区间内部有瑕点或两端都有问题时要拆段，每段各自收敛才能相加，不能靠对称性或“正负抵消”把发散积分拼成收敛。③ 旋转体体积与侧面积的微元不同：体积用圆盘 $\pi r^2\,\mathrm dx$ 或柱壳 $2\pi rh\,\mathrm dx$，侧面积用 $2\pi r\,\mathrm dl$，不要混用。④ 换旋转轴时半径改为到新轴的距离，如绕 $y=c$ 用 $\lvert y-c\rvert$。⑤ 开方要写成绝对值 $\sqrt{g^2}=\lvert g\rvert$，极坐标与参数弧长在去掉绝对值前先看清参数范围。⑥ 极坐标面积积分前先认清图形和交点，在交点对应的角度处拆段，使每段的 $r(\theta)$ 是同一段边界。
