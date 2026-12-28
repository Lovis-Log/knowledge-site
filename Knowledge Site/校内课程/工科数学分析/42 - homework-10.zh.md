---
slug: "42-homework-10"
title: "第 10 次作业（反常积分与定积分的几何应用）"
summary: "第 10 次作业的原题与补充解答：用定义判别并计算 5 道反常积分，配方求高斯型积分常数，分部积分建立 Γ 积分递推，以及面积、旋转体体积、弧长与旋转曲面侧面积等几何应用。"
updatedAt: "2026-12-28"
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
> 分子 $e^x$ 恰好是分母 $1+e^x$ 的导数，所以原函数可以写成分母的对数。先把下限截在 $a<0$，得到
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

**（2）** $\displaystyle\int_{0}^{4}\dfrac{\mathrm dx}{\sqrt{16-x^2}}$；

> **补充解答**
>
> 在 $x=4$ 处分母为零。先只积到 $0<b<4$，把根号里的 $16-x^2$ 写成 $16\left(1-\left(\dfrac x4\right)^2\right)$，就能认出反正弦的导数。具体地，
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

**（3）** $\displaystyle\int_{3}^{+\infty}\dfrac{\mathrm dx}{x(\ln x)^2}$；

> **补充解答**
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

**（4）** $\displaystyle\int_{0}^{+\infty}e^{-ax}\sin bx\,\mathrm dx$，$a>0$；

> **补充解答**
>
> 把上限暂时截在 $M>0$，记这个定积分为 $I_M$。指数函数求导后只多一个常数因子，正弦积分两次又会回到正弦。因此可以让指数函数求导，让三角函数积分，看看第二次能否把 $I_M$ 换回来。
>
> 若 $b=0$，被积函数恒为零。下面设 $b\ne0$。第一次用 $\int_0^M u\,\mathrm dv=[uv]_0^M-\int_0^M v\,\mathrm du$，取
>
> $$
> \begin{aligned}
> u&=e^{-ax}, &\mathrm du&=-ae^{-ax}\,\mathrm dx,\\
> \mathrm dv&=\sin bx\,\mathrm dx, &v&=-\frac{\cos bx}{b}.
> \end{aligned}
> $$
>
> $v$ 和 $\mathrm du$ 各带一个负号，相乘为正。公式中减去的是这个乘积的积分，所以
>
> $$
> \begin{aligned}
> I_M&=\int_0^M e^{-ax}\sin bx\,\mathrm dx\\
> &=\left[-\frac{e^{-ax}\cos bx}{b}\right]_0^M
> -\int_0^M\left(-\frac{\cos bx}{b}\right)(-ae^{-ax})\,\mathrm dx\\
> &=-\frac{e^{-aM}\cos bM}{b}+\frac1b
> -\frac ab\int_0^M e^{-ax}\cos bx\,\mathrm dx.
> \end{aligned}
> $$
>
> 把剩下的余弦积分记为 $J_M$。这次仍取 $u=e^{-ax}$，但 $\mathrm dv=\cos bx\,\mathrm dx$，所以 $v=\dfrac{\sin bx}{b}$。下限处 $\sin 0=0$，而积分里的负号和 $\mathrm du$ 中的负号抵消：
>
> $$
> \begin{aligned}
> J_M&=\left[\frac{e^{-ax}\sin bx}{b}\right]_0^M
> -\int_0^M\frac{\sin bx}{b}(-ae^{-ax})\,\mathrm dx\\
> &=\frac{e^{-aM}\sin bM}{b}+\frac ab I_M.
> \end{aligned}
> $$
>
> 现在把 $J_M$ 代回第一次的式子。将括号乘开，把含 $I_M$ 的项移到左边，再同乘 $b^2$：
>
> $$
> \begin{aligned}
> I_M&=\frac{1-e^{-aM}\cos bM}{b}
> -\frac ab\left(\frac{e^{-aM}\sin bM}{b}+\frac ab I_M\right),\\
> \left(1+\frac{a^2}{b^2}\right)I_M
> &=\frac{1-e^{-aM}\cos bM}{b}-\frac{ae^{-aM}\sin bM}{b^2},\\
> (a^2+b^2)I_M&=b-e^{-aM}(b\cos bM+a\sin bM).
> \end{aligned}
> $$
>
> 括号的绝对值不超过 $\lvert b\rvert+a$，而 $a>0$ 保证 $e^{-aM}\to0$。因此积分收敛，且
>
> $$
> \int_0^{+\infty}e^{-ax}\sin bx\,\mathrm dx
> =\lim_{M\to+\infty}I_M=\frac{b}{a^2+b^2}.
> $$
>
> 这个结果也包含 $b=0$ 的情形。

**（5）** $\displaystyle\int_{0}^{+\infty}\dfrac{x\ln x}{(1+x^2)^2}\,\mathrm dx$．

> **补充解答**
>
> $\ln x$ 在 $x=1$ 两侧异号，而把 $x$ 换成倒数，恰好能把 $(1,+\infty)$ 映到 $(0,1)$，并使 $\ln x$ 变号。先看两段能否各自收敛，再比较它们的大小。
>
> 记 $f(x)=\dfrac{x\ln x}{(1+x^2)^2}$。因为 $\lim_{x\to0^+}x\ln x=0$，补上 $f(0)=0$ 后函数在 $[0,1]$ 上连续。于是第一段积分有有限值，记为 $A$。
>
> 第二段先积到 $M>1$。令 $x=\dfrac1t$，则 $\mathrm dx=-\dfrac{\mathrm dt}{t^2}$。分母变为 $\dfrac{(1+t^2)^2}{t^4}$，所以
>
> $$
> \begin{aligned}
> f(x)\,\mathrm dx
> &=\frac{t^{-1}(-\ln t)}{(1+t^2)^2}\,t^4
>   \left(-\frac{\mathrm dt}{t^2}\right)\\
> &=\frac{t\ln t}{(1+t^2)^2}\,\mathrm dt=f(t)\,\mathrm dt.
> \end{aligned}
> $$
>
> 两个负号抵消了，但 $x$ 从 $1$ 增至 $M$ 时，$t$ 从 $1$ 减至 $\dfrac1M$。交换积分限才产生最后的负号：
>
> $$
> \int_1^M f(x)\,\mathrm dx
> =\int_1^{\frac1M} f(t)\,\mathrm dt
> =-\int_{\frac1M}^1 f(t)\,\mathrm dt
> \xrightarrow[M\to+\infty]{}-A.
> $$
>
> 两段分别收敛，原积分等于 $A+(-A)=0$。

## 第 2 题

<!-- homework-topic: 高斯积分与配方法 -->

已知 $\displaystyle\int_{-\infty}^{+\infty}e^{-x^2}\,\mathrm dx=\sqrt{\pi}$，且 $\displaystyle\int_{-\infty}^{+\infty}Ae^{-x^2-x}\,\mathrm dx=1$，求 $A$.

> **补充解答**
>
> 已知的高斯积分要求指数是负的平方。为消去一次项，先给 $x^2+x$ 补上 $\dfrac14$，再把多加的常数减掉。连同外面的负号一起展开，得到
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

## 第 3 题

<!-- homework-topic: 分部积分与 Γ 积分递推 -->

利用分部积分计算 $\displaystyle\int_{0}^{+\infty}x^ne^{-x}\,\mathrm dx$（$n$ 为自然数）.

> **补充解答**
>
> $x^n$ 每求导一次，次数就降一阶，而 $e^{-x}$ 积分后只变号。这样分部积分可以把第 $n$ 阶的积分化成第 $n-1$ 阶，所以先算好递推的起点。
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
> \begin{aligned}
> \int_0^b x^ne^{-x}\,\mathrm dx
> &=\Bigl[-x^ne^{-x}\Bigr]_0^b-\int_0^b(-e^{-x})nx^{n-1}\,\mathrm dx\\
> &=-b^ne^{-b}+n\int_0^b x^{n-1}e^{-x}\,\mathrm dx.
> \end{aligned}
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
> 故边界项趋于 $0$。已知 $I_0$ 收敛，如果 $I_{n-1}$ 收敛，右边就有有限极限，因此 $I_n$ 也收敛，且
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

## 第 4 题

<!-- homework-topic: 两曲线围成的平面图形面积 -->

求曲线 $y=\sqrt{x}$ 与 $y=x$ 所围图形的面积.

> **补充解答**
>
> 由 $\sqrt x=x$ 得 $x=x^2$，两交点的横坐标是 $0$ 和 $1$。在这段区间上，$\sqrt x-x=\sqrt x(1-\sqrt x)\ge0$，所以竖条的上端落在 $y=\sqrt x$ 上。
>
> ![单位正方形内根号曲线在直线上方，金色竖条从直线延伸至曲线](/images/campus-mathematical-analysis/hw10-strip.svg)
>
> 图中竖条的高为 $\sqrt x-x$。把宽为 $\mathrm dx$ 的竖条从左到右累加，得到
>
> $$
> S=\int_0^1\left(\sqrt x-x\right)\mathrm dx
> =\left[\frac23x^{\frac32}-\frac12x^2\right]_0^1
> =\frac23-\frac12=\frac16.
> $$

## 第 5 题

<!-- homework-topic: 极坐标下两曲线公共部分的面积 -->

求 $r=3\cos\theta$ 与 $r=1+\cos\theta$ 所围图形的公共部分的面积.

> **补充解答**
>
> 沿固定方向从极点向外走，一旦越过任意一条曲线，就离开了公共区域。所以每个方向只取两个极径中较小的那个。先找出圆所占的方向范围，再看哪里需要换边界。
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

## 第 6 题

<!-- homework-topic: 绕 y 轴旋转的旋转体体积（柱壳法） -->

曲线 $y=(x-1)(x-2)$ 和 $x$ 轴围成一平面图形，求此平面图形绕 $y$ 轴旋转一周所成旋转体的体积.

> **补充解答**
>
> 绕 $y$ 轴转一周，一根竖条上的点到转轴的距离相同，都会走过周长为 $2\pi x$ 的圆。把竖条扫出的薄壳展开，就能用周长乘条高来算它的侧面积。
>
> ![抛物线与横轴之间取一根竖条，水平虚线标出到纵轴的半径，右侧标出竖条高度](/images/campus-mathematical-analysis/hw10-shell.svg)
>
> 图中的水平距离决定柱壳的半径，竖直距离决定它的高。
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

## 第 7 题

<!-- homework-topic: 显式曲线的弧长 -->

求曲线 $y=\ln(1-x^2)$ 上相应于 $0\le x\le\dfrac12$ 的一段弧的长度.

> **补充解答**
>
> 弧长微元为 $\sqrt{1+y'^2}\,\mathrm dx$。先对对数求导，保留分母 $1-x^2$，下一步就能直接通分。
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
> 分子写成 $-(1-x^2)+2$，就能先分出常数 $-1$。剩下的分式用 $2=(1-x)+(1+x)$ 拆开，分别得到两个对数的导数。于是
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

## 第 8 题

<!-- homework-topic: 心脏线的全长 -->

求心脏线 $r=a(1+\cos\theta)$ 的全长.

> **补充解答**
>
> 心脏线关于极轴对称。先沿图中实线从最右端走到尖点，算出上半段弧长，再乘 $2$。这样选区间还能直接判断半角余弦的符号。
>
> ![心脏线上半段沿极角从零增至π，从最右点经过纵轴到达原点，下半段为镜像](/images/campus-mathematical-analysis/hw10-heart.svg)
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

## 第 9 题

<!-- homework-topic: 星形线所围面积 -->

求星形线 $\begin{cases}x=a\cos^3t,\\ y=a\sin^3t\end{cases}$ 所围图形的面积.

> **补充解答**
>
> 四个象限内的图形全等，先算第一象限下的面积。参数增大时，曲线上的点从右向左走，恰好和按 $x$ 从小到大积分的方向相反。
>
> ![星形线的第一象限区域着色，箭头从横轴正端沿曲线指向纵轴正端](/images/campus-mathematical-analysis/hw10-astroid.svg)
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

## 第 10 题

<!-- homework-topic: 旋转曲面的侧面积 -->

求下列平面曲线绕指定轴旋转所得旋转体的侧面积：

**（1）** $y=\sin x$，$0\le x\le\pi$，绕 $x$ 轴；

> **补充解答**
>
> 把曲线分成小弧段。每段绕 $x$ 轴扫出一条窄带，宽是弧长 $\mathrm dl$，周长是 $2\pi y$，所以面积微元是 $2\pi y\,\mathrm dl$。
>
> $y=\sin x$，$y'=\cos x$，$\mathrm dl=\sqrt{1+\cos^2x}\,\mathrm dx$。在 $[0,\pi]$ 上 $\sin x\ge0$，故
>
> $$
> S=2\pi\int_0^\pi\sin x\sqrt{1+\cos^2x}\,\mathrm dx.
> $$
>
> 根号内有 $\cos x$，外面的 $\sin x\,\mathrm dx$ 正好是它的微分取负。令 $u=\cos x$，则 $\sin x\,\mathrm dx=-\mathrm du$。上下限从 $0,\pi$ 变为 $1,-1$。交换积分限后，再用偶对称性，得到
>
> $$
> S=2\pi\int_1^{-1}\sqrt{1+u^2}\,(-\mathrm du)
> =2\pi\int_{-1}^1\sqrt{1+u^2}\,\mathrm du
> =4\pi\int_0^1\sqrt{1+u^2}\,\mathrm du.
> $$
>
> 记 $J=\int_0^1\sqrt{1+u^2}\,\mathrm du$。根号直接积分不容易，但它的导数是 $\dfrac{u}{\sqrt{1+u^2}}$。把被积式看成根号乘 $1$，对前者求导、对后者积分：
>
> $$
> \begin{aligned}
> J&=\left[u\sqrt{1+u^2}\right]_0^1
> -\int_0^1u\cdot\frac{u}{\sqrt{1+u^2}}\,\mathrm du\\
> &=\sqrt2-\int_0^1\frac{u^2}{\sqrt{1+u^2}}\,\mathrm du.
> \end{aligned}
> $$
>
> 为了把原来的根号凑回来，将分子 $u^2$ 写成 $(1+u^2)-1$，于是
>
> $$
> \begin{aligned}
> J&=\sqrt2-\int_0^1\left(\sqrt{1+u^2}-\frac1{\sqrt{1+u^2}}\right)\mathrm du\\
> &=\sqrt2-J+\int_0^1\frac{\mathrm du}{\sqrt{1+u^2}}.
> \end{aligned}
> $$
>
> 最后一项令 $w=u+\sqrt{1+u^2}$，则 $\mathrm dw=\left(1+\dfrac{u}{\sqrt{1+u^2}}\right)\mathrm du=\dfrac{w}{\sqrt{1+u^2}}\,\mathrm du$。把右边的 $-J$ 移到左边，得到
>
> $$
> 2J=\sqrt2+\int_1^{1+\sqrt2}\frac{\mathrm dw}{w}
> =\sqrt2+\ln(1+\sqrt2).
> $$
>
> 因此
>
> $$
> S=4\pi\cdot\frac12\left[\sqrt2+\ln(1+\sqrt2)\right]
> =2\pi\left[\sqrt2+\ln(1+\sqrt2)\right].
> $$

**（2）** $x=a(t-\sin t)$，$y=a(1-\cos t)$，$0\le t\le2\pi$，绕直线 $y=2a$.

> **补充解答**
>
> 先找每段小弧旋转的半径。摆线最高点恰好在转轴上，所以那里半径为零，两端的半径反而最大。
>
> ![摆线一拱的最高点与水平转轴相切，金色竖线从摆线上一点向上量到转轴](/images/campus-mathematical-analysis/hw10-cycloid.svg)
>
> 图中金色线段的长度就是半径。还需要求这段曲线的弧长微元。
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

> 原卷页末说明：以上作业书面完成，并在系统提交。自我测试：完成第四章总习题，并自行对照答案订正。

> **理解关键**　曲面面积的微元是小圆周长乘弧长。半径取到旋转轴的距离，弧长元素还要计入斜率，直接乘横坐标增量会低估面积。

## 总结

> **关键结论**　算反常积分时，先在有限区间内完成换元或分部积分，再取极限。若分成两段，每一段都要有有限极限，才能把结果相加。
>
> 几何题可以先在图上标出要累加的那一小块。第 4 题累加竖条的面积，第 6 题把竖条绕轴转成薄壳，体积微元为 $2\pi rh\,\mathrm dx$。第 10 题转动的是小弧段，扫出的窄带面积为 $2\pi r\,\mathrm dl$。这里的 $r$ 始终从曲线量到实际的旋转轴。
