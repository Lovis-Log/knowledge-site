---
slug: "37-homework-09"
title: "第 9 次作业（不定积分、定积分与变限积分）"
summary: "第 9 次作业的原题与补充解答：6 道不定积分、12 道定积分、对称性与周期性、凸性与单调性、变限求导、极限与不等式。"
updatedAt: "2026-12-14"
content_type: "reference"
group: "homework"
displayNumber: "09"
tags:
  - "数学分析"
sources:
  - kind: article
    title: "第9次作业.pdf"
    url: "https://drive.google.com/file/d/16aViXxZjTyD8yIZzijULdAvhZAZEdV2O/view?usp=drivesdk"
---

> 交作业截止时间为 **12 月 20 日 23:59**。以下为逐题补充解答。

## 第 1 题

<!-- homework-topic: 不定积分 -->

求不定积分。

**（1）** $\displaystyle\int\frac{\mathrm dx}{\sqrt{1+e^x}}$

> **补充解答**
>
> **思路**：根号里带着 $e^x$，直接换元 $u=e^x$ 会得到 $\displaystyle\int\frac{\mathrm du}{u\sqrt{1+u}}$，仍有根号。把**整个根号**设为 $t$，$e^x$ 就能解出来，$\mathrm dx$ 也随之变成 $t$ 的有理式。
>
> 令 $t=\sqrt{1+e^x}$，则 $t^2=1+e^x$，$e^x=t^2-1$，且
>
> $$
> 2t\,\mathrm dt=e^x\,\mathrm dx=(t^2-1)\,\mathrm dx
> \quad\Longrightarrow\quad
> \mathrm dx=\frac{2t\,\mathrm dt}{t^2-1}.
> $$
>
> 代入：
>
> $$
> \int\frac{\mathrm dx}{\sqrt{1+e^x}}
> =\int\frac{1}{t}\cdot\frac{2t\,\mathrm dt}{t^2-1}
> =2\int\frac{\mathrm dt}{t^2-1}
> =\ln\left|\frac{t-1}{t+1}\right|+C.
> $$
>
> 回代 $t=\sqrt{1+e^x}$：
>
> $$
> \int\frac{\mathrm dx}{\sqrt{1+e^x}}
> =\ln\frac{\sqrt{1+e^x}-1}{\sqrt{1+e^x}+1}+C.
> $$
>
> **回验**：记 $t=\sqrt{1+e^x}$，$t'=\dfrac{e^x}{2t}$，则
>
> $$
> \left[\ln(t-1)-\ln(t+1)\right]'=t'\left(\frac1{t-1}-\frac1{t+1}\right)
> =\frac{e^x}{2t}\cdot\frac{2}{t^2-1}=\frac1t.
> $$
>
> **定义域**：$t=\sqrt{1+e^x}>1$，所以 $t-1>0$、$t+1>0$，绝对值可以去掉。
>
> > **易错点**：$2\displaystyle\int\dfrac{\mathrm dt}{t^2-1}$ 的标准结果是 $\ln\left|\dfrac{t-1}{t+1}\right|$，不是 $\arctan$ 型。分界点在分母能否分解：$t^2-1=(t-1)(t+1)$ 用部分分式，$t^2+1$ 才用 $\arctan$。

**（2）** $\displaystyle\int\frac{x}{1+\cos x}\,\mathrm dx$

> **补充解答**
>
> **思路**：分母用半角公式降成单项：$1+\cos x=2\cos^2\dfrac x2$。这样被积函数变成 $x$ 乘 $\sec^2\dfrac x2$，正是分部积分的标准形态——$x$ 求导变 $1$，$\sec^2$ 积分变 $\tan$。
>
> $$
> \int\frac{x}{1+\cos x}\,\mathrm dx
> =\frac12\int x\sec^2\frac x2\,\mathrm dx.
> $$
>
> 取 $u=x$、$\mathrm dv=\dfrac12\sec^2\dfrac x2\,\mathrm dx$，则 $v=\tan\dfrac x2$（因为 $\left(\tan\dfrac x2\right)'=\dfrac12\sec^2\dfrac x2$）：
>
> $$
> \frac12\int x\sec^2\frac x2\,\mathrm dx
> =x\tan\frac x2-\int\tan\frac x2\,\mathrm dx
> =x\tan\frac x2+2\ln\left|\cos\frac x2\right|+C.
> $$
>
> **回验**：
>
> $$
> \left(x\tan\frac x2\right)'=\tan\frac x2+\frac x2\sec^2\frac x2,\qquad
> \left(2\ln\cos\frac x2\right)'=-\tan\frac x2,
> $$
>
> 相加正是 $\dfrac x2\sec^2\dfrac x2=\dfrac{x}{1+\cos x}$。
>
> **定义域**：$\cos\dfrac x2\ne0$，即 $x\ne(2k+1)\pi$。
>
> > **易错点**：$v$ 是 $\tan\dfrac x2$，不是 $2\tan\dfrac x2$。系数 $\dfrac12$ 已经被 $\mathrm dv$ 吸收进 $v$，再乘 $2$ 会把结果放大一倍。

**（3）** $\displaystyle\int\frac{\mathrm dx}{(x^2+1)(x^2+x)}$

> **补充解答**
>
> **思路**：分母先因式分解成三个互不相同的因子：$x^2+x=x(x+1)$，所以分母是 $x(x+1)(x^2+1)$。其中 $x^2+1$ 在实数上不可约，对应的部分分式必须设成一次式 $Cx+D$，不能只设常数。
>
> 设
>
> $$
> \frac{1}{x(x+1)(x^2+1)}=\frac Ax+\frac{B}{x+1}+\frac{Cx+D}{x^2+1}.
> $$
>
> 去分母：
>
> $$
> 1=A(x+1)(x^2+1)+Bx(x^2+1)+(Cx+D)x(x+1).
> $$
>
> 取 $x=0$ 得 $A=1$；取 $x=-1$ 得 $1=B\cdot(-1)\cdot2$，即 $B=-\dfrac12$。再比较最高次与二次项系数：
>
> $$
> x^3:\ 1-\frac12+C=0\Rightarrow C=-\frac12,\qquad
> x^2:\ 1+C+D=0\Rightarrow D=-\frac12.
> $$
>
> 于是
>
> $$
> \int\frac{\mathrm dx}{(x^2+1)(x^2+x)}
> =\int\frac{\mathrm dx}{x}-\frac12\int\frac{\mathrm dx}{x+1}-\frac12\int\frac{x+1}{x^2+1}\,\mathrm dx.
> $$
>
> 最后一个积分拆成两项：$-\dfrac12\displaystyle\int\frac{x}{x^2+1}\,\mathrm dx=-\dfrac14\ln(x^2+1)$，$-\dfrac12\displaystyle\int\frac{\mathrm dx}{x^2+1}=-\dfrac12\arctan x$。合并：
>
> $$
> \int\frac{\mathrm dx}{(x^2+1)(x^2+x)}
> =\ln|x|-\frac12\ln|x+1|-\frac14\ln(x^2+1)-\frac12\arctan x+C.
> $$
>
> **回验**：在 $x=1$ 处，右端导数为 $1-\dfrac14-\dfrac14-\dfrac14=\dfrac14$，而被积函数为 $\dfrac{1}{2\cdot2}=\dfrac14$，一致。
>
> > **易错点**：部分分式的个数必须等于分母（按不可约因子计）的次数之和。这里三个因子共四次，就要设四项；漏掉 $Cx+D$ 中的 $x$ 项，比较系数时会对不上。

**（4）** $\displaystyle\int\tan^3x\,\mathrm dx$

> **补充解答**
>
> **思路**：正切奇次幂的固定套路——拆出一个 $\tan x\sec^2x$ 凑成 $\mathrm d(\tan x)$，剩下的 $\tan^2x$ 用 $\tan^2x=\sec^2x-1$ 降成常数。
>
> $$
> \int\tan^3x\,\mathrm dx=\int\tan x\,(\sec^2x-1)\,\mathrm dx
> =\int\tan x\,\mathrm d(\tan x)-\int\tan x\,\mathrm dx.
> $$
>
> 于是
>
> $$
> \int\tan^3x\,\mathrm dx=\frac12\tan^2x+\ln|\cos x|+C.
> $$
>
> **回验**：
>
> $$
> \left(\frac12\tan^2x+\ln\cos x\right)'=\tan x\sec^2x-\tan x=\tan x(\sec^2x-1)=\tan^3x.
> $$
>
> > **易错点**：$\displaystyle\int\tan x\,\mathrm dx=-\ln|\cos x|$，前面有负号；减去它才变成 $+\ln|\cos x|$。写成 $-\ln|\cos x|$ 是最常见的符号错误。

**（5）** $\displaystyle\int\frac{\mathrm dx}{2+\sin x}$

> **补充解答**
>
> **思路**：$\sin x$ 与 $\cos x$ 的有理式，用万能代换 $t=\tan\dfrac x2$，把三角函数全部变成 $t$ 的有理函数。
>
> $$
> \sin x=\frac{2t}{1+t^2},\qquad \mathrm dx=\frac{2\,\mathrm dt}{1+t^2}.
> $$
>
> 代入：
>
> $$
> \int\frac{\mathrm dx}{2+\sin x}
> =\int\frac{\frac{2\,\mathrm dt}{1+t^2}}{2+\frac{2t}{1+t^2}}
> =\int\frac{2\,\mathrm dt}{2(1+t^2)+2t}
> =\int\frac{\mathrm dt}{t^2+t+1}.
> $$
>
> 配方：
>
> $$
> t^2+t+1=\left(t+\frac12\right)^2+\frac34,
> $$
>
> 所以
>
> $$
> \int\frac{\mathrm dt}{t^2+t+1}
> =\frac{2}{\sqrt3}\arctan\frac{2t+1}{\sqrt3}+C.
> $$
>
> 回代 $t=\tan\dfrac x2$：
>
> $$
> \int\frac{\mathrm dx}{2+\sin x}
> =\frac{2}{\sqrt3}\arctan\left(\frac{2\tan\frac x2+1}{\sqrt3}\right)+C.
> $$
>
> **回验**：对 $x$ 求导，链式因子为 $\dfrac{2}{\sqrt3}\cdot\dfrac{1}{1+\frac{(2t+1)^2}{3}}\cdot\dfrac{2}{\sqrt3}\cdot\dfrac12(1+t^2)$，化简得 $\dfrac{1+t^2}{2(t^2+t+1)}$，正是 $t=\tan\dfrac x2$ 时的 $\dfrac1{2+\sin x}$。
>
> > **易错点**：通分后分母是 $2(1+t^2)+2t$，两个 $2$ 都要保留；若漏掉一个，结果会差系数。另外 $\arctan$ 前的系数是 $\dfrac{2}{\sqrt3}$，来自配方后的 $\dfrac{1}{\dfrac{\sqrt3}{2}}$。

**（6）** $\displaystyle\int\frac{\mathrm dx}{(1+\sqrt[3]{x})\sqrt x}$

> **补充解答**
>
> **思路**：被积函数同时含 $\sqrt x=x^{\frac{1}{2}}$ 与 $\sqrt[3]{x}=x^{\frac{1}{3}}$，两个根指数的最小公倍数是 $6$。令 $x=t^6$ 可以一次把两个根号都消掉。
>
> 令 $x=t^6$，则 $\mathrm dx=6t^5\,\mathrm dt$，$\sqrt x=t^3$，$\sqrt[3]{x}=t^2$：
>
> $$
> \int\frac{\mathrm dx}{(1+\sqrt[3]{x})\sqrt x}
> =\int\frac{6t^5\,\mathrm dt}{(1+t^2)t^3}
> =6\int\frac{t^2}{1+t^2}\,\mathrm dt
> =6\int\left(1-\frac1{1+t^2}\right)\mathrm dt.
> $$
>
> 于是
>
> $$
> =6t-6\arctan t+C
> =6\sqrt[6]{x}-6\arctan\sqrt[6]{x}+C.
> $$
>
> **回验**：记 $t=\sqrt[6]{x}$，$t'=\dfrac{1}{6t^5}$，
>
> $$
> \left(6t-6\arctan t\right)'=6t'\left(1-\frac1{1+t^2}\right)
> =\frac1{t^5}\cdot\frac{t^2}{1+t^2}=\frac1{t^3(1+t^2)}
> =\frac1{\sqrt x\,(1+\sqrt[3]{x})}.
> $$
>
> > **易错点**：只令 $t=\sqrt x$ 或只令 $t=\sqrt[3]{x}$ 都消不干净；必须取公分母 $6$。回代时 $\sqrt[6]{x}$ 不能再写成 $\sqrt x$。

## 第 2 题

<!-- homework-topic: 定积分与反常积分 -->

求定积分。

**（1）** $\displaystyle\int_1^4x\sqrt{x^2+4}\,\mathrm dx$

> **补充解答**
>
> **思路**：根号内是 $x^2+4$，外面正好有 $x\,\mathrm dx=\dfrac12\mathrm d(x^2+4)$，直接用凑微分。
>
> $$
> \int_1^4x\sqrt{x^2+4}\,\mathrm dx
> =\frac12\int_1^4\sqrt{x^2+4}\,\mathrm d(x^2+4)
> =\left.\frac12\cdot\frac23(x^2+4)^{\frac{3}{2}}\right|_1^4.
> $$
>
> 代上下限：$x=4$ 时 $x^2+4=20$，$x=1$ 时 $x^2+4=5$，所以
>
> $$
> =\frac13\left(20^{\frac{3}{2}}-5^{\frac{3}{2}}\right)
> =\frac13\left(40\sqrt5-5\sqrt5\right)
> =\frac{35\sqrt5}{3}.
> $$
>
> > **易错点**：$20^{\frac{3}{2}}=20\sqrt{20}=40\sqrt5$，不要写成 $20\sqrt5$；系数 $\dfrac13$ 来自 $\dfrac12\cdot\dfrac23$。

**（2）** $\displaystyle\int_{-2}^{0}\frac{2x+4}{x^2+4x+5}\,\mathrm dx$

> **补充解答**
>
> **思路**：分子的 $2x+4$ 恰好是分母的导数，整个积分就是 $\ln$（分母）。
>
> $$
> \int_{-2}^{0}\frac{2x+4}{x^2+4x+5}\,\mathrm dx
> =\Bigl.\ln(x^2+4x+5)\Bigr|_{-2}^{0}
> =\ln5-\ln1=\ln5.
> $$
>
> 分母 $x^2+4x+5=(x+2)^2+1>0$，不必加绝对值。
>
> > **易错点**：原件上限是 $0$、下限是 $-2$，写作 $\displaystyle\int_{-2}^{0}$。若把上下限颠倒，结果会变成 $-\ln5$。另外下限代入时 $x^2+4x+5=4-8+5=1$，不是 $0$，所以 $\ln1=0$。

**（3）** $\displaystyle\int_1^9x\sqrt[3]{1-x}\,\mathrm dx$

> **补充解答**
>
> **思路**：根号下一次式 $1-x$，令整个根式为 $t$ 可以把 $x$ 也解出来：$t=\sqrt[3]{1-x}\Rightarrow x=1-t^3$。这样被积函数变成 $t$ 的多项式。
>
> 令 $t=\sqrt[3]{1-x}$，则 $x=1-t^3$，$\mathrm dx=-3t^2\,\mathrm dt$。当 $x=1$ 时 $t=0$，当 $x=9$ 时 $t=\sqrt[3]{-8}=-2$。于是
>
> $$
> \int_1^9x\sqrt[3]{1-x}\,\mathrm dx
> =\int_0^{-2}(1-t^3)\,t\,(-3t^2)\,\mathrm dt
> =-3\int_0^{-2}(t^3-t^6)\,\mathrm dt.
> $$
>
> 计算：
>
> $$
> \int_0^{-2}(t^3-t^6)\,\mathrm dt
> =\left.\left(\frac{t^4}{4}-\frac{t^7}{7}\right)\right|_0^{-2}
> =4-\left(-\frac{128}{7}\right)=\frac{156}{7}.
> $$
>
> 所以
>
> $$
> \int_1^9x\sqrt[3]{1-x}\,\mathrm dx=-3\cdot\frac{156}{7}=-\frac{468}{7}.
> $$
>
> **符号检查**：在 $(1,9)$ 上 $1-x<0$，立方根为负，$x>0$，所以被积函数为负，积分值应为负；$-\dfrac{468}{7}\approx-66.9$，与函数取值的符号一致。
>
> 立方根在负数处也有实值。换元后积分从 $0$ 到 $-2$，上下限的方向要与微分中的负号一起处理。

**（4）** $\displaystyle\int_1^{e^2}\frac{\mathrm dx}{x\sqrt{1+\ln x}}$

> **补充解答**
>
> **思路**：$\dfrac{\mathrm dx}{x}=\mathrm d(\ln x)$，根号里正好是 $1+\ln x$，一次换元即可。
>
> 令 $u=1+\ln x$，则 $\mathrm du=\dfrac{\mathrm dx}{x}$。$x=1$ 时 $u=1$，$x=e^2$ 时 $u=3$：
>
> $$
> \int_1^{e^2}\frac{\mathrm dx}{x\sqrt{1+\ln x}}
> =\int_1^3\frac{\mathrm du}{\sqrt u}
> =\Bigl.2\sqrt u\Bigr|_1^3=2(\sqrt3-1).
> $$
>
> > **易错点**：换元后上下限要跟着换，$[1,e^2]$ 变成 $[1,3]$；直接保留 $x$ 的上下限会得到错误结果。$x>0$ 保证 $\ln x$ 有意义。

**（5）** $\displaystyle\int_{-\frac\pi2}^{\frac\pi2}\sqrt{\cos\theta-\cos^3\theta}\,\mathrm d\theta$

> **补充解答**
>
> **思路**：先化简根号内的式子：
>
> $$
> \cos\theta-\cos^3\theta=\cos\theta\,(1-\cos^2\theta)=\cos\theta\sin^2\theta.
> $$
>
> 在 $\left[-\dfrac\pi2,\dfrac\pi2\right]$ 上 $\cos\theta\ge0$，所以
>
> $$
> \sqrt{\cos\theta-\cos^3\theta}=|\sin\theta|\sqrt{\cos\theta}.
> $$
>
> 被积函数是偶函数（$|\sin\theta|$ 与 $\cos\theta$ 都是偶函数），区间对称，于是
>
> $$
> \int_{-\frac\pi2}^{\frac\pi2}|\sin\theta|\sqrt{\cos\theta}\,\mathrm d\theta
> =2\int_0^{\frac\pi2}\sin\theta\sqrt{\cos\theta}\,\mathrm d\theta.
> $$
>
> 令 $u=\cos\theta$，$\mathrm du=-\sin\theta\,\mathrm d\theta$：
>
> $$
> 2\int_0^{\frac\pi2}\sin\theta\sqrt{\cos\theta}\,\mathrm d\theta
> =2\int_1^0\sqrt u\,(-\mathrm du)
> =2\int_0^1u^{\frac{1}{2}}\,\mathrm du
> =2\cdot\frac23=\frac43.
> $$
>
> > **易错点**：$\sqrt{\sin^2\theta}=|\sin\theta|$，在 $[-\dfrac{\pi}{2},0]$ 上 $\sin\theta<0$，直接写成 $\sin\theta$ 会把左半段的贡献算成负的。先用偶性把区间折到 $[0,\dfrac{\pi}{2}]$，那里 $\sin\theta\ge0$，就不必再讨论符号。

**（6）** $\displaystyle\int_2^3\frac{e^{\frac{1}{x}}}{x^2}\,\mathrm dx$

> **补充解答**
>
> **思路**：$\dfrac{\mathrm dx}{x^2}=-\mathrm d\left(\dfrac1x\right)$，指数上正好是 $\dfrac1x$。
>
> 令 $u=\dfrac1x$，则 $\mathrm du=-\dfrac{\mathrm dx}{x^2}$。$x=2$ 时 $u=\dfrac12$，$x=3$ 时 $u=\dfrac13$：
>
> $$
> \int_2^3\frac{e^{\frac{1}{x}}}{x^2}\,\mathrm dx
> =\int_{\frac12}^{\frac13}e^u\,(-\mathrm du)
> =\int_{\frac13}^{\frac12}e^u\,\mathrm du
> =e^{\frac{1}{2}}-e^{\frac{1}{3}}=\sqrt e-\sqrt[3]{e}.
> $$
>
> > **易错点**：负号与上下限翻转要一起处理，最后区间应是 $\left[\dfrac13,\dfrac12\right]$，不是 $\left[\dfrac12,\dfrac13\right]$。

**（7）** $\displaystyle\int_0^\pi(\cos\theta+1)^5\,\mathrm d\theta$

> **补充解答**
>
> **思路**：用半角公式把底数变成单项：$1+\cos\theta=2\cos^2\dfrac\theta2$。五次方后变成 $\cos^{10}\dfrac\theta2$，再用 Wallis 公式。
>
> $$
> (\cos\theta+1)^5=\left(2\cos^2\frac\theta2\right)^5=32\cos^{10}\frac\theta2.
> $$
>
> 令 $u=\dfrac\theta2$，$\mathrm d\theta=2\,\mathrm du$，$\theta\in[0,\pi]$ 对应 $u\in\left[0,\dfrac\pi2\right]$：
>
> $$
> \int_0^\pi(\cos\theta+1)^5\,\mathrm d\theta
> =32\cdot2\int_0^{\frac\pi2}\cos^{10}u\,\mathrm du
> =64\cdot\frac{9!!}{10!!}\cdot\frac\pi2.
> $$
>
> 其中 $9!!=9\cdot7\cdot5\cdot3\cdot1=945$，$10!!=10\cdot8\cdot6\cdot4\cdot2=3840$，所以
>
> $$
> =64\cdot\frac{945}{3840}\cdot\frac\pi2
> =\frac{63\pi}{8}.
> $$
>
> **数值检查**：$\dfrac{63\pi}{8}\approx24.7$。被积函数在 $\theta=0$ 取最大值 $32$，在 $\theta=\dfrac\pi2$ 降为 $1$，在 $\theta=\pi$ 为 $0$，平均值约 $7.9$，乘区间长 $\pi$ 与 $24.7$ 相符。
>
> > **易错点**：$10!!=3840$，不是 $1024$；$1024=2^{10}$ 是另一个常数，混淆会把结果放大近四倍。系数 $32$ 与换元带来的 $2$ 相乘是 $64$，也不能漏。

**（8）** $\displaystyle\int_{-\frac\pi2}^{\frac\pi2}\frac{e^x}{1+e^x}\sin^4x\,\mathrm dx$

> **补充解答**
>
> **思路**：区间对称，但被积函数既不奇也不偶。这时看“把 $x$ 换成 $-x$”后函数变成什么：
>
> $$
> \frac{e^{-x}}{1+e^{-x}}=\frac{1}{1+e^x},
> $$
>
> 与原来的 $\dfrac{e^x}{1+e^x}$ 相加恰好等于 $1$。而 $\sin^4x$ 是偶函数，所以原积分与它的“镜像”相加，正好把指数因子消掉。
>
> 记 $I$ 为所求积分。对 $I$ 作代换 $x=-t$：
>
> $$
> I=\int_{-\frac\pi2}^{\frac\pi2}\frac{e^{-t}}{1+e^{-t}}\sin^4t\,\mathrm dt
> =\int_{-\frac\pi2}^{\frac\pi2}\frac{1}{1+e^t}\sin^4t\,\mathrm dt.
> $$
>
> 两式相加：
>
> $$
> 2I=\int_{-\frac\pi2}^{\frac\pi2}\left(\frac{e^t}{1+e^t}+\frac{1}{1+e^t}\right)\sin^4t\,\mathrm dt
> =\int_{-\frac\pi2}^{\frac\pi2}\sin^4t\,\mathrm dt.
> $$
>
> 于是
>
> $$
> I=\frac12\int_{-\frac\pi2}^{\frac\pi2}\sin^4x\,\mathrm dx
> =\int_0^{\frac\pi2}\sin^4x\,\mathrm dx
> =\frac{3!!}{4!!}\cdot\frac\pi2=\frac{3\pi}{16}.
> $$
>
> > **易错点**：直接把 $\dfrac{e^x}{1+e^x}$ 当成奇函数或偶函数都不对；它的对称性质是“镜像之和为 $1$”，要先把 $I$ 与镜像相加，不能逐点判断。

**（9）** $\displaystyle\int_0^a\sqrt{\frac{a-x}{a+x}}\,\mathrm dx$（$x=a\sin t$）

> **补充解答**
>
> **思路**：按题目提示作正弦换元。根号内的分式在 $x=a\sin t$ 下变成 $\dfrac{1-\sin t}{1+\sin t}$，开方后分子分母同时出现 $\cos t$，与 $\mathrm dx=a\cos t\,\mathrm dt$ 约掉。
>
> 设 $a\ne0$，令 $x=a\sin t$，$t\in\left[0,\dfrac\pi2\right]$，$\mathrm dx=a\cos t\,\mathrm dt$。当 $0\le t<\dfrac\pi2$ 时，
>
> $$
> \sqrt{\frac{a-x}{a+x}}=\sqrt{\frac{1-\sin t}{1+\sin t}}
> =\frac{1-\sin t}{\cos t},
> $$
>
> 这里用了 $1-\sin t\ge0$、$\cos t>0$，约去 $\cos t$ 后的被积式可连续延伸到 $\dfrac\pi2$。代入：
>
> $$
> \int_0^a\sqrt{\frac{a-x}{a+x}}\,\mathrm dx
> =\int_0^{\frac\pi2}a\cos t\cdot\frac{1-\sin t}{\cos t}\,\mathrm dt
> =a\int_0^{\frac\pi2}(1-\sin t)\,\mathrm dt
> =a\left(\frac\pi2-1\right).
> $$
>
> **另解（有理化）**：当 $a>0$ 且 $0\le x<a$ 时，分子分母同乘 $a-x$，得 $\sqrt{\dfrac{a-x}{a+x}}=\dfrac{a-x}{\sqrt{a^2-x^2}}$，于是
>
> $$
> \int_0^a\frac{a-x}{\sqrt{a^2-x^2}}\,\mathrm dx
> =\left(a\arcsin\frac xa\right)\Big|_0^a-\int_0^a\frac{x\,\mathrm dx}{\sqrt{a^2-x^2}}
> =\frac{\pi a}{2}-a,
> $$
>
> 其中 $\displaystyle\int_0^a\frac{x\,\mathrm dx}{\sqrt{a^2-x^2}}=a$，所以结果与上面一致。
>
> > **易错点**：开方后 $\sqrt{(1-\sin t)^2}=1-\sin t$（不是 $\sin t-1$），因为 $1-\sin t\ge0$。这一点决定了结果的符号。

**（10）** $\displaystyle\int_0^1\frac{\ln(1+x)}{(2-x)^2}\,\mathrm dx$

> **补充解答**
>
> **思路**：对数函数求导会变有理式，$(2-x)^{-2}$ 容易积分，适合分部。取 $u=\ln(1+x)$、$\mathrm dv=\dfrac{\mathrm dx}{(2-x)^2}$，则 $v=\dfrac{1}{2-x}$。
>
> $$
> \int_0^1\frac{\ln(1+x)}{(2-x)^2}\,\mathrm dx
> =\left.\frac{\ln(1+x)}{2-x}\right|_0^1-\int_0^1\frac{\mathrm dx}{(1+x)(2-x)}.
> $$
>
> 第一项：$x=1$ 时为 $\ln2$，$x=0$ 时为 $0$，所以是 $\ln2$。第二项用部分分式：
>
> $$
> \frac{1}{(1+x)(2-x)}=\frac13\left(\frac{1}{1+x}+\frac{1}{2-x}\right),
> $$
>
> 因此
>
> $$
> \int_0^1\frac{\mathrm dx}{(1+x)(2-x)}
> =\frac13\Bigl[\ln(1+x)-\ln(2-x)\Bigr]_0^1
> =\frac13(2\ln2)=\frac23\ln2.
> $$
>
> 合并：
>
> $$
> \int_0^1\frac{\ln(1+x)}{(2-x)^2}\,\mathrm dx=\ln2-\frac23\ln2=\frac13\ln2.
> $$
>
> > **易错点**：$v=\dfrac{1}{2-x}$ 的导数是 $\dfrac{1}{(2-x)^2}$（两个负号相消），不是 $-\dfrac{1}{(2-x)^2}$。第二项前面的负号容易漏，漏掉会得到 $\dfrac53\ln2$。

**（11）** $\displaystyle\int_0^{\frac12}x\ln\frac{1+x}{1-x}\,\mathrm dx$

> **补充解答**
>
> **思路**：$\ln\dfrac{1+x}{1-x}$ 求导后是有理式，$x\,\mathrm dx$ 容易积分，所以取 $u=\ln\dfrac{1+x}{1-x}$、$\mathrm dv=x\,\mathrm dx$。
>
> $$
> u'=\frac{1}{1+x}+\frac{1}{1-x}=\frac{2}{1-x^2},\qquad v=\frac{x^2}{2}.
> $$
>
> 分部：
>
> $$
> \int_0^{\frac12}x\ln\frac{1+x}{1-x}\,\mathrm dx
> =\left.\frac{x^2}{2}\ln\frac{1+x}{1-x}\right|_0^{\frac12}
> -\int_0^{\frac12}\frac{x^2}{1-x^2}\,\mathrm dx.
> $$
>
> 第一项在 $x=\dfrac12$ 时为 $\dfrac18\ln3$，在 $x=0$ 时为 $0$。第二项先拆：
>
> $$
> \frac{x^2}{1-x^2}=-1+\frac{1}{1-x^2},
> $$
>
> 所以
>
> $$
> \int_0^{\frac12}\frac{x^2}{1-x^2}\,\mathrm dx
> =\left[-x+\frac12\ln\frac{1+x}{1-x}\right]_0^{\frac12}
> =-\frac12+\frac12\ln3.
> $$
>
> 代回：
>
> $$
> \int_0^{\frac12}x\ln\frac{1+x}{1-x}\,\mathrm dx
> =\frac18\ln3-\left(-\frac12+\frac12\ln3\right)
> =\frac12-\frac38\ln3.
> $$
>
> > **易错点**：$\dfrac{x^2}{1-x^2}=-1+\dfrac{1}{1-x^2}$ 中的 $-1$ 不能丢。若只积 $\dfrac{1}{1-x^2}$，会得到 $\dfrac12\ln3\approx0.549$；而正确值是 $-\dfrac12+\dfrac12\ln3\approx0.049$。两者相差 $0.5$，最终答案会从 $\dfrac12-\dfrac38\ln3$ 变成 $-\dfrac38\ln3$。

**（12）** $\displaystyle\int_0^2\frac{\mathrm dx}{\sqrt{|x^2-1|}}$

> **补充解答**
>
> **思路**：绝对值在 $x=1$ 两侧符号不同：$x^2-1<0$ 于 $(0,1)$，$x^2-1>0$ 于 $(1,2)$。所以必须从 $1$ 处拆开，两侧分别都是反常积分（被积函数在 $x=1$ 处无界）。
>
> $$
> \int_0^2\frac{\mathrm dx}{\sqrt{|x^2-1|}}
> =\int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}+\int_1^2\frac{\mathrm dx}{\sqrt{x^2-1}}.
> $$
>
> 第一段：
>
> $$
> \int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}=\lim_{c\to1^-}\Bigl.\arcsin x\Bigr|_0^c=\frac\pi2.
> $$
>
> 第二段：
>
> $$
> \int_1^2\frac{\mathrm dx}{\sqrt{x^2-1}}
> =\lim_{c\to1^+}\Bigl.\ln\left(x+\sqrt{x^2-1}\right)\Bigr|_c^2
> =\ln(2+\sqrt3)-\ln1=\ln(2+\sqrt3).
> $$
>
> 所以
>
> $$
> \int_0^2\frac{\mathrm dx}{\sqrt{|x^2-1|}}=\frac\pi2+\ln(2+\sqrt3).
> $$
>
> > **易错点**：不拆区间就整段套 $\arcsin$ 的原函数行不通，因为 $[1,2]$ 上 $\sqrt{1-x^2}$ 没有定义；反过来，用 $\ln\left(x+\sqrt{x^2-1}\right)$ 去算 $[0,1]$ 也会遇到 $\sqrt{x^2-1}$ 无定义。两段在 $x=1$ 处的极限都存在（$\arcsin1=\dfrac\pi2$，$\ln1=0$），所以反常积分收敛。

## 第 3 题

<!-- homework-topic: 正弦余弦互换与区间对称 -->

设 $f(x)\in C[0,\pi]$，证明：

**（1）** $\displaystyle\int_0^{\frac\pi2}f(\sin x)\,\mathrm dx=\int_0^{\frac\pi2}f(\cos x)\,\mathrm dx$

> **补充解答**
>
> **思路**：要把 $\sin$ 换成 $\cos$，最直接的是平移 $\dfrac\pi2$：令 $x=\dfrac\pi2-t$，则 $\sin x=\cos t$。
>
> 令 $x=\dfrac\pi2-t$，$\mathrm dx=-\mathrm dt$。$x=0$ 时 $t=\dfrac\pi2$，$x=\dfrac\pi2$ 时 $t=0$：
>
> $$
> \int_0^{\frac\pi2}f(\sin x)\,\mathrm dx
> =\int_{\frac\pi2}^0f\left(\sin\left(\frac\pi2-t\right)\right)(-\mathrm dt)
> =\int_0^{\frac\pi2}f(\cos t)\,\mathrm dt.
> $$
>
> 把积分变量改回 $x$，即得所证。
>
> > **易错点**：换元后上下限翻转，负号与翻转相消；若只换被积函数不换限，会多一个负号。

**（2）** $\displaystyle\int_0^\pi xf(\sin x)\,\mathrm dx=\frac\pi2\int_0^\pi f(\sin x)\,\mathrm dx$，并由此计算 $\displaystyle\int_0^\pi\frac{x\sin x}{1+\cos^2x}\,\mathrm dx$

> **补充解答**
>
> **思路**：被积函数是 $x$ 乘 $f(\sin x)$。区间 $[0,\pi]$ 关于 $\dfrac\pi2$ 对称，而 $\sin(\pi-t)=\sin t$，所以作代换 $x=\pi-t$ 后，$x$ 变成 $\pi-t$，$f(\sin x)$ 不变。把原积分与新积分相加，$x+(\pi-x)=\pi$ 就把 $x$ 消掉了。这是“$x$ 乘对称函数”的标准处理。
>
> 记 $I=\displaystyle\int_0^\pi xf(\sin x)\,\mathrm dx$。令 $x=\pi-t$，$\mathrm dx=-\mathrm dt$：
>
> $$
> I=\int_\pi^0(\pi-t)f(\sin(\pi-t))(-\mathrm dt)
> =\int_0^\pi(\pi-t)f(\sin t)\,\mathrm dt
> =\pi\int_0^\pi f(\sin t)\,\mathrm dt-I.
> $$
>
> 移项得 $2I=\pi\displaystyle\int_0^\pi f(\sin t)\,\mathrm dt$，即
>
> $$
> I=\frac\pi2\int_0^\pi f(\sin x)\,\mathrm dx.
> $$
>
> 取 $f(u)=\dfrac{u}{2-u^2}$（因为 $1+\cos^2x=2-\sin^2x$），则
>
> $$
> \int_0^\pi\frac{x\sin x}{1+\cos^2x}\,\mathrm dx
> =\frac\pi2\int_0^\pi\frac{\sin x}{1+\cos^2x}\,\mathrm dx.
> $$
>
> 后一个积分令 $u=\cos x$，$\mathrm du=-\sin x\,\mathrm dx$，$x$ 从 $0$ 到 $\pi$ 时 $u$ 从 $1$ 到 $-1$：
>
> $$
> \int_0^\pi\frac{\sin x}{1+\cos^2x}\,\mathrm dx
> =\int_{-1}^1\frac{\mathrm du}{1+u^2}
> =\Bigl.\arctan u\Bigr|_{-1}^1
> =\frac\pi4-\left(-\frac\pi4\right)=\frac\pi2.
> $$
>
> 所以
>
> $$
> \int_0^\pi\frac{x\sin x}{1+\cos^2x}\,\mathrm dx=\frac\pi2\cdot\frac\pi2=\frac{\pi^2}{4}.
> $$
>
> > **易错点**：$[0,\pi]$ 不是对称区间，不能直接用奇偶性；必须先作 $x=\pi-t$ 的代换。另一点是 $\cos^2x=1-\sin^2x$，所以 $1+\cos^2x=2-\sin^2x$，配方时不要写成 $1+\sin^2x$。

## 第 4 题

<!-- homework-topic: 周期函数在一个周期上的积分 -->

设 $f(x)$ 是以 $T$ 为周期的连续函数，证明积分 $\displaystyle\int_a^{a+T}f(x)\,\mathrm dx$ 的值与 $a$ 无关。

> **补充解答**
>
> **思路**：把区间 $[a,a+T]$ 拆成 $[a,0]$、$[0,T]$、$[T,a+T]$ 三段（定积分按有向区间相加，$a$ 的正负不影响这个恒等式），第三段用 $x=t+T$ 平移回 $[0,a]$，就与第一段抵消，只剩一个周期上的积分。这与第 25 讲周期积分的证明方法相同。
>
> $$
> \int_a^{a+T}f(x)\,\mathrm dx
> =\int_a^0f(x)\,\mathrm dx+\int_0^Tf(x)\,\mathrm dx+\int_T^{a+T}f(x)\,\mathrm dx.
> $$
>
> 对第三段令 $x=t+T$，$\mathrm dx=\mathrm dt$，$t$ 从 $0$ 到 $a$，并利用 $f(t+T)=f(t)$：
>
> $$
> \int_T^{a+T}f(x)\,\mathrm dx=\int_0^af(t+T)\,\mathrm dt=\int_0^af(t)\,\mathrm dt.
> $$
>
> 而 $\displaystyle\int_a^0f(x)\,\mathrm dx=-\int_0^af(x)\,\mathrm dx$，两项相消，于是
>
> $$
> \int_a^{a+T}f(x)\,\mathrm dx=\int_0^Tf(x)\,\mathrm dx,
> $$
>
> 右端与 $a$ 无关。
>
> **另证（求导法）**：令 $G(a)=\displaystyle\int_a^{a+T}f(x)\,\mathrm dx$。由变限求导，
>
> $$
> G'(a)=f(a+T)-f(a)=0,
> $$
>
> 所以 $G$ 是常数，即与 $a$ 无关。
>
> > **易错点**：拆区间时第一段的上限是 $0$ 而不是 $T$；换成 $[a,T]$ 会多出一段无法抵消。平移那一步要同时用上“周期”与“积分变量可改名”两件事。

## 第 5 题

<!-- homework-topic: 凸函数的区间平均值 -->

设 $f(x)\in C[a,b]$ 为下凸函数，证明

$$
\int_a^bf(x)\,\mathrm dx\ge f\left(\frac{a+b}{2}\right)(b-a).
$$

> **补充解答**
>
> **思路**：要证的是“函数在区间上的平均值不小于中点值”，这是 Hermite–Hadamard 不等式的左半。凸性最原始的表述是“中点处的函数值不超过两端函数值的平均”：对任意一对关于中点对称的点 $m\pm t$，
>
> $$
> f(m)\le\frac{f(m+t)+f(m-t)}{2}.
> $$
>
> 把这个不等式对 $t$ 从 $0$ 积到 $\dfrac{b-a}{2}$，左端是常数，右端两个积分正好拼成整个 $[a,b]$ 上的积分。
>
> 记 $m=\dfrac{a+b}{2}$，$h=\dfrac{b-a}{2}$。由凸性，对每个 $t\in[0,h]$，
>
> $$
> f(m)\le\frac{f(m+t)+f(m-t)}{2}.
> $$
>
> 两边在 $[0,h]$ 上对 $t$ 积分：
>
> $$
> hf(m)\le\frac12\left(\int_0^hf(m+t)\,\mathrm dt+\int_0^hf(m-t)\,\mathrm dt\right).
> $$
>
> 第一个积分令 $x=m+t$，得 $\displaystyle\int_m^{m+h}f(x)\,\mathrm dx=\int_m^bf(x)\,\mathrm dx$；第二个令 $x=m-t$，得 $\displaystyle\int_{m-h}^mf(x)\,\mathrm dx=\int_a^mf(x)\,\mathrm dx$。两段相加是 $\displaystyle\int_a^bf(x)\,\mathrm dx$，所以
>
> $$
> hf(m)\le\frac12\int_a^bf(x)\,\mathrm dx.
> $$
>
> 两边乘 $2$，并用 $2h=b-a$：
>
> $$
> f\left(\frac{a+b}{2}\right)(b-a)\le\int_a^bf(x)\,\mathrm dx.
> $$
>
> **等号情形**：当 $f$ 是一次函数（直线）时等号成立。
>
> > **易错点**：不能只对 $t=0$ 用凸性；必须把“每一对对称点”的不等式积分，才能从中点值过渡到区间平均值。$f$ 连续保证所有积分存在。

## 第 6 题

<!-- homework-topic: 单调函数的积分不等式 -->

设 $f(x)\in C[a,b]$ 为单调增函数，证明

$$
\int_a^bxf(x)\,\mathrm dx\ge\frac{a+b}{2}\int_a^bf(x)\,\mathrm dx.
$$

> **补充解答**
>
> **思路**：移项后要证 $\displaystyle\int_a^b(x-m)f(x)\,\mathrm dx\ge0$，其中 $m=\dfrac{a+b}{2}$。但 $x-m$ 在 $m$ 左右变号，被积函数本身不定号，不能逐点比较。办法是把区间从 $m$ 切开，左半段作代换 $x=2m-t$ 翻到右半段，两半合并后，$x-m$ 统一为正，括号里出现 $f(x)-f(2m-x)$，再由单调性判断符号。
>
> 记 $m=\dfrac{a+b}{2}$。则
>
> $$
> \int_a^b(x-m)f(x)\,\mathrm dx
> =\int_a^m(x-m)f(x)\,\mathrm dx+\int_m^b(x-m)f(x)\,\mathrm dx.
> $$
>
> 对第一段令 $x=2m-t$，则 $\mathrm dx=-\mathrm dt$；$x=a$ 时 $t=b$，$x=m$ 时 $t=m$，且 $x-m=m-t$：
>
> $$
> \int_a^m(x-m)f(x)\,\mathrm dx
> =\int_b^m(m-t)f(2m-t)(-\mathrm dt)
> =\int_m^b(m-t)f(2m-t)\,\mathrm dt.
> $$
>
> 把积分变量改回 $x$，与第二段合并：
>
> $$
> \int_a^b(x-m)f(x)\,\mathrm dx
> =\int_m^b(x-m)\bigl[f(x)-f(2m-x)\bigr]\,\mathrm dx.
> $$
>
> 当 $x\in[m,b]$ 时，$2m-x\le m\le x$，由 $f$ 单调增加得 $f(x)\ge f(2m-x)$；又 $x-m\ge0$，所以被积函数非负，积分非负。移项即得
>
> $$
> \int_a^bxf(x)\,\mathrm dx\ge m\int_a^bf(x)\,\mathrm dx=\frac{a+b}{2}\int_a^bf(x)\,\mathrm dx.
> $$
>
> > **易错点**：左半段代换后，$x=a$ 对应 $t=b$、$x=m$ 对应 $t=m$，区间方向是 $[b,m]$，负号翻转后才成为 $\displaystyle\int_m^b$；这一步符号错了，整个不等式方向就会反过来。

## 第 7 题

<!-- homework-topic: 变限积分求导与积分变量 -->

求导。

**（1）** 设 $f(x)$ 连续，$F(x)=\displaystyle\int_{\frac{1}{x}}^{\ln x}f(t)\,\mathrm dt$，求 $F'(x)$

> **补充解答**
>
> **思路**：上下限都是 $x$ 的函数，直接用变限求导公式：上限代入乘上限导数，减去下限代入乘下限导数。
>
> $$
> F'(x)=f(\ln x)\cdot\frac1x-f\left(\frac1x\right)\cdot\left(-\frac1{x^2}\right)
> =\frac{f(\ln x)}{x}+\frac{1}{x^2}f\left(\frac1x\right).
> $$
>
> **定义域**：$\ln x$ 要求 $x>0$，$\dfrac1x$ 也要求 $x\ne0$，所以 $x>0$。
>
> > **易错点**：下限 $\dfrac1x$ 的导数是 $-\dfrac1{x^2}$，公式里前面有减号，两个负号相乘变成加号。少写这个加号是最常见的错误。

**（2）** 求 $\displaystyle\frac{\mathrm d}{\mathrm dx}\int_a^b\sin x^2\,\mathrm dx$；$\displaystyle\frac{\mathrm d}{\mathrm da}\int_a^b\sin x^2\,\mathrm dx$；$\displaystyle\frac{\mathrm d}{\mathrm db}\int_a^b\sin x^2\,\mathrm dx$（本题考察变量符号的理解）

> **补充解答**
>
> **思路**：这题考的是“变量符号”的理解。$\displaystyle\int_a^b\sin x^2\,\mathrm dx$ 中的 $x$ 是积分哑变量，整个积分只依赖于 $a$、$b$，与外面的 $x$ 无关。把哑变量改名成 $t$ 看得更清楚：
>
> $$
> A(a,b)=\int_a^b\sin t^2\,\mathrm dt.
> $$
>
> 因此：
>
> $$
> \frac{\mathrm d}{\mathrm dx}\int_a^b\sin x^2\,\mathrm dx=0,
> $$
>
> $$
> \frac{\mathrm d}{\mathrm da}\int_a^b\sin x^2\,\mathrm dx=-\sin a^2,
> $$
>
> $$
> \frac{\mathrm d}{\mathrm db}\int_a^b\sin x^2\,\mathrm dx=\sin b^2.
> $$
>
> 后两个由变上限/变下限求导直接得到：对 $b$ 求导是上限代入，对 $a$ 求导是下限代入并取负号。
>
> > **易错点**：不要对第一个也套“上限代入乘上限导数”。那里的 $x$ 不是积分上限，而是被积表达式里的哑变量。若硬把同一个字母同时当作参数和积分变量去“积分号下求导”，会得到 $\displaystyle\int_a^b2x\cos x^2\,\mathrm dx=\sin b^2-\sin a^2$，这与“积分是常数”自相矛盾。判断时先把积分变量另取一个字母，再检查上下限和被积式是否还有作为自由变量的 $x$。

**（3）** $\displaystyle\frac{\mathrm d}{\mathrm dx}\left(\int_0^{x^2}tf(t-x)\,\mathrm dt\right)$，其中 $f(x)$ 为连续函数（本题需通过换元法消去被积函数中 $x$）

> **补充解答**
>
> 令 $u=t-x$，把 $x$ 从 $f(t-x)$ 的参数中移到积分限和乘数上。展开 $t=u+x$ 后，可对两个变限积分分别用基本定理，所需条件是 $f$ 连续。
>
> $$
> \begin{aligned}
> G(x)
> &=\int_{-x}^{x^2-x}(u+x)f(u)\,\mathrm du\\
> &=\int_{-x}^{x^2-x}u f(u)\,\mathrm du+x\int_{-x}^{x^2-x}f(u)\,\mathrm du.
> \end{aligned}
> $$
>
> 第一项用变限求导，第二项再用乘积法则。下限项合并后为 $(-x+x)f(-x)=0$，所以
>
> $$
> G'(x)=x^2(2x-1)f(x^2-x)+\int_{-x}^{x^2-x}f(u)\,\mathrm du.
> $$

## 第 8 题

<!-- homework-topic: 积分与黎曼和的极限 -->

求极限：（利用洛必达法则，变上限函数求导，定积分定义等）。

**（1）** $\displaystyle\lim_{x\to+\infty}\frac{\int_0^x(\arctan t)^2\,\mathrm dt}{\sqrt{x^2+1}}$

> **补充解答**
>
> **思路**：分子是变上限积分，分母是根式，两者都趋于 $+\infty$，是 $\dfrac{\infty}{\infty}$ 型，用 L'Hospital 法则，分子求导用变上限公式。
>
> $$
> \lim_{x\to+\infty}\frac{\int_0^x(\arctan t)^2\,\mathrm dt}{\sqrt{x^2+1}}
> =\lim_{x\to+\infty}\frac{(\arctan x)^2}{\frac{x}{\sqrt{x^2+1}}}.
> $$
>
> 分母的导数 $\dfrac{x}{\sqrt{x^2+1}}\to1$，分子 $(\arctan x)^2\to\left(\dfrac\pi2\right)^2$，所以
>
> $$
> =\frac{\pi^2}{4}.
> $$
>
> > **易错点**：$\arctan x\to\dfrac\pi2$，平方后是 $\dfrac{\pi^2}{4}$，不要写成 $\dfrac\pi2$。另外分母求导后是 $\dfrac{x}{\sqrt{x^2+1}}$，不是 $\dfrac{1}{2\sqrt{x^2+1}}$。

**（2）** $\displaystyle\lim_{x\to+\infty}\frac{\int_1^x\sqrt{t+\frac1t}\,\mathrm dt}{x\sqrt x}$

> **补充解答**
>
> **思路**：仍是 $\dfrac{\infty}{\infty}$ 型，用 L'Hospital。分子求导得 $\sqrt{x+\dfrac1x}$，分母求导得 $\dfrac32\sqrt x$。
>
> $$
> \lim_{x\to+\infty}\frac{\int_1^x\sqrt{t+\frac1t}\,\mathrm dt}{x\sqrt x}
> =\lim_{x\to+\infty}\frac{\sqrt{x+\frac1x}}{\frac32\sqrt x}
> =\frac23\lim_{x\to+\infty}\sqrt{1+\frac1{x^2}}
> =\frac23.
> $$
>
> > **易错点**：$\left(x\sqrt x\right)'=\dfrac32\sqrt x$，不是 $\sqrt x$；系数 $\dfrac23$ 来自 $\dfrac{1}{\dfrac{3}{2}}$。

**（3）** $\displaystyle\lim_{n\to\infty}\frac{1^p+2^p+\cdots+n^p}{n^{p+1}}$（$p\ge1$）

> **补充解答**
>
> **思路**：把和式写成 Riemann 和：
>
> $$
> \frac{1^p+2^p+\cdots+n^p}{n^{p+1}}
> =\frac1n\sum_{i=1}^n\left(\frac in\right)^p.
> $$
>
> 这是 $f(x)=x^p$ 在 $[0,1]$ 上等距分割、取右端点的 Riemann 和，所以
>
> $$
> \lim_{n\to\infty}\frac1n\sum_{i=1}^n\left(\frac in\right)^p
> =\int_0^1x^p\,\mathrm dx=\frac1{p+1}.
> $$
>
> $p\ge1$ 保证 $x^p$ 在 $[0,1]$ 上连续，因而可积。
>
> > **易错点**：分母是 $n^{p+1}$，提出一个 $\dfrac1n$ 后剩下 $n^p$ 与被积函数 $x^p$ 对应；若分母误看成 $n^p$，结果会多一个因子 $n$。

**（4）** $\displaystyle\lim_{n\to\infty}\left(\frac1{n+1}+\frac1{n+2}+\cdots+\frac1{n+n}\right)$

> **补充解答**
>
> **思路**：与第 25 讲例 5 相同，提 $\dfrac1n$：
>
> $$
> \frac1{n+1}+\cdots+\frac1{n+n}
> =\frac1n\sum_{i=1}^n\frac{1}{1+\frac in}
> \longrightarrow\int_0^1\frac{\mathrm dx}{1+x}=\ln2.
> $$
>
> > **易错点**：第 $i$ 项 $\dfrac1{n+i}$ 对应右端点 $\dfrac in$，不是左端点 $\dfrac{i-1}{n}$。若取左端点，和式应写成 $\displaystyle\frac1n\sum_{i=1}^n\frac1{1+\frac{i-1}{n}}$，极限同样是 $\ln2$，但逐项与 $\dfrac1{n+i}$ 就对不上了。

**（5）** $\displaystyle\lim_{x\to0}\frac{\int_0^xtf(x^2-t^2)\,\mathrm dt}{x^4}$，其中 $f$ 在 $x=0$ 的某邻域内连续，$f(0)=0$，$f'(0)=1$

> **补充解答**
>
> **思路**：被积函数里 $x^2-t^2$ 提示作代换 $u=x^2-t^2$：这样 $t\,\mathrm dt=-\dfrac12\mathrm du$，$x$ 从被积函数里消失，积分变成一个普通的变上限积分 $\displaystyle\int_0^{x^2}f(u)\,\mathrm du$，再用 $f(u)\sim u$ 估计。
>
> 令 $u=x^2-t^2$，则 $\mathrm du=-2t\,\mathrm dt$。$t=0$ 时 $u=x^2$，$t=x$ 时 $u=0$，所以
>
> $$
> \int_0^xtf(x^2-t^2)\,\mathrm dt
> =\frac12\int_0^{x^2}f(u)\,\mathrm du.
> $$
>
> 于是
>
> $$
> \frac{\int_0^xtf(x^2-t^2)\,\mathrm dt}{x^4}
> =\frac12\cdot\frac{\int_0^{x^2}f(u)\,\mathrm du}{x^4}.
> $$
>
> 由 $f(0)=0$、$f'(0)=1$，有 $f(u)=u+o(u)$，因此
>
> $$
> \int_0^{x^2}f(u)\,\mathrm du
> =\int_0^{x^2}\bigl(u+o(u)\bigr)\,\mathrm du
> =\frac{x^4}{2}+o(x^4).
> $$
>
> 所以原极限为
>
> $$
> \frac12\cdot\frac12=\frac14.
> $$
>
> **另解（L'Hospital）**：对 $\dfrac{\int_0^{x^2}f(u)\,\mathrm du}{x^4}$ 用 L'Hospital，分子求导 $2x f(x^2)$，分母求导 $4x^3$，比值为 $\dfrac{f(x^2)}{2x^2}\to\dfrac12$（因为 $f(u)\sim u$），再乘外面的 $\dfrac12$ 得 $\dfrac14$。
>
> > **易错点**：换元后 $t=0$ 对应 $u=x^2$、$t=x$ 对应 $u=0$，上下限是反的，负号与翻转相消后才是 $\dfrac12\int_0^{x^2}f$。若忘了 $f(0)=0$ 只用 $f'(0)=1$，会误以为 $f(u)\approx1$，得到错误答案。

## 第 9 题

<!-- homework-topic: 导数平方积分的下界 -->

设 $f(x)$ 在 $[0,1]$ 上有连续的导函数，且 $f(1)-f(0)=1$，证明

$$
\int_0^1\left[f'(x)\right]^2\,\mathrm dx\ge1.
$$

> **补充解答**
>
> **思路**：条件是“导数的积分等于 $1$”，要证“导数平方的积分不小于 $1$”。这正是 Cauchy–Schwarz 不等式的形态：把 $\displaystyle\int_0^1f'(x)\,\mathrm dx$ 看成 $f'$ 与常数函数 $1$ 的内积，则
>
> $$
> \left(\int_0^1f'(x)\cdot1\,\mathrm dx\right)^2
> \le\left(\int_0^1\left[f'(x)\right]^2\,\mathrm dx\right)\left(\int_0^11^2\,\mathrm dx\right).
> $$
>
> 由 N–L 公式，$\displaystyle\int_0^1f'(x)\,\mathrm dx=f(1)-f(0)=1$，且 $\displaystyle\int_0^11^2\,\mathrm dx=1$，代入得
>
> $$
> 1\le\int_0^1\left[f'(x)\right]^2\,\mathrm dx.
> $$
>
> **等号情形**：Cauchy–Schwarz 取等要求 $f'$ 与 $1$ 成比例，即 $f'(x)\equiv c$；再由 $\displaystyle\int_0^1f'=1$ 得 $c=1$，$f(x)=x+C$。
>
> > **易错点**：不要试图用 $f'\ge0$ 或 $f'\ge1$ 逐点论证——题目只给积分为 $1$，$f'$ 完全可以有负值。这类“积分值给定、估计平方积分”的题，标准工具就是 Cauchy–Schwarz（或 Jensen 不等式）。

## 第 10 题

<!-- homework-topic: 变上限积分之商的单调性 -->

设 $f(x)\in C[0,+\infty)$，且 $x\in[0,+\infty)$ 时 $f(x)>0$。证明函数

$$
F(x)=\frac{\int_0^xtf(t)\,\mathrm dt}{\int_0^xf(t)\,\mathrm dt}
$$

在 $(0,+\infty)$ 内为单调增加的函数。

> **补充解答**
>
> **思路**：判断商的单调性看导数符号。分子、分母都是变上限积分，求导后会出现 $xf(x)\displaystyle\int_0^xf-f(x)\displaystyle\int_0^x tf(t)$ 两项相减；把公因子 $f(x)$ 提出来，剩下的差正好可以合并成一个积分 $\displaystyle\int_0^x(x-t)f(t)\,\mathrm dt$。这个被积函数在 $(0,x)$ 上恒正，符号一眼可见。这种“把两个积分之差写成一个积分”的手法，是处理这类比值单调性的常用技巧。
>
> 记 $N(x)=\displaystyle\int_0^xtf(t)\,\mathrm dt$，$D(x)=\displaystyle\int_0^xf(t)\,\mathrm dt$。由 $f$ 连续且 $f>0$，$D(x)>0$（$x>0$ 时），$F$ 可导。求导：
>
> $$
> F'(x)=\frac{xf(x)D(x)-f(x)N(x)}{D(x)^2}
> =\frac{f(x)\left[x\displaystyle\int_0^xf(t)\,\mathrm dt-\int_0^xtf(t)\,\mathrm dt\right]}{D(x)^2}.
> $$
>
> 方括号内可以合并：
>
> $$
> x\int_0^xf(t)\,\mathrm dt-\int_0^xtf(t)\,\mathrm dt
> =\int_0^x(x-t)f(t)\,\mathrm dt.
> $$
>
> 当 $0<t<x$ 时，$x-t>0$，$f(t)>0$，所以被积函数为正，积分严格大于 $0$。又 $f(x)>0$、$D(x)^2>0$，故
>
> $$
> F'(x)>0\qquad(x>0).
> $$
>
> 所以 $F$ 在 $(0,+\infty)$ 内严格单调增加。
>
> > **易错点**：$D(x)>0$ 需要说明：$f$ 在 $[0,x]$ 上连续且恒正，由第 24 讲定积分性质中的例 1 的结论，$\displaystyle\int_0^xf>0$。若 $f$ 只连续而不恒正，分母可能为零，商就没有定义。另一个易错点是求导时把 $\displaystyle\int_0^xtf(t)\,\mathrm dt$ 的导数误写成 $tf(t)$（那是把上限 $x$ 当成 $t$）；正确结果是 $xf(x)$。
