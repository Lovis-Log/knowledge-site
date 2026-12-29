---
slug: "37-homework-09"
title: "第 9 次作业（不定积分、定积分与变限积分）"
summary: "第 9 次作业的原题与解析：以解答为主，覆盖 6 道不定积分、12 道定积分、对称性与周期性、凸性与单调性、变限求导、极限与不等式，并附 4 处勘误与重点说明。"
updatedAt: "2026-12-29"
content_type: "reference"
group: "homework"
displayNumber: "09"
tags:
  - "数学分析"
sources:
  - kind: article
    title: "第9次作业答案.pdf"
    url: "https://drive.google.com/file/d/19NJkFtnNiv9pVRRSRJGS2xuxBEvF0C6G/view?usp=drivesdk"
  - kind: article
    title: "第9次作业.pdf"
    url: "https://drive.google.com/file/d/16aViXxZjTyD8yIZzijULdAvhZAZEdV2O/view?usp=drivesdk"
  - kind: article
    title: "习题选讲.pdf"
    url: "https://drive.google.com/file/d/1p-fJDMjb-kOEBqgEi1FtpioGZIRIcuJ4/view"
---

> 交作业截止时间：**12 月 20 日 23:59**。
>
> 每题均附原解答与重点说明。其中第 1 题（6）、第 7 题（1）原答案所解题面与原作业不符，第 2 题（7）、第 2 题（10）原计算有误，均原样保留原解答并在下方另附更正与原题解答。

## 第 1 题

<!-- homework-topic: 不定积分 -->

求不定积分。

### （1）$\displaystyle\int\dfrac{\mathrm dx}{\sqrt{1+e^x}}$

**解答**

令 $t=\sqrt{1+e^x}$，则 $t^2=1+e^x$，$e^x=t^2-1$，且 $2t\,\mathrm dt=e^x\,\mathrm dx=(t^2-1)\,\mathrm dx$，故

$$
\mathrm dx=\frac{2t}{t^2-1}\,\mathrm dt.
$$

于是

$$
\int\frac{\mathrm dx}{\sqrt{1+e^x}}=2\int\frac{\mathrm dt}{t^2-1}=\int\left(\frac{1}{t-1}-\frac{1}{t+1}\right)\mathrm dt=\ln\left|\frac{t-1}{t+1}\right|+C.
$$

代回 $t=\sqrt{1+e^x}$，得

$$
\int\frac{\mathrm dx}{\sqrt{1+e^x}}=\ln\frac{\sqrt{1+e^x}-1}{\sqrt{1+e^x}+1}+C.
$$

> **补充说明**
>
> 根号里含 $e^x$，只令 $u=e^x$ 仍会留根号；把**整个根号**设为 $t$，才能同时把 $e^x$ 与 $\mathrm dx$ 都化成 $t$ 的有理式。因为 $t=\sqrt{1+e^x}>1$，恒有 $t-1>0$、$t+1>0$，回代时绝对值可以直接去掉。
>
> **易错点**：$2\displaystyle\int\dfrac{\mathrm dt}{t^2-1}$ 用部分分式得 $\ln\left|\dfrac{t-1}{t+1}\right|$，不要与分母为 $t^2+1$ 的 $\arctan$ 型混淆。

### （2）$\displaystyle\int\dfrac{x}{1+\cos x}\,\mathrm dx$

**解答**

由 $1+\cos x=2\cos^2\dfrac{x}{2}$，且 $\mathrm d\left(\tan\dfrac{x}{2}\right)=\dfrac{1}{2}\sec^2\dfrac{x}{2}\,\mathrm dx=\dfrac{\mathrm dx}{1+\cos x}$，分部积分得

$$
\int\frac{x}{1+\cos x}\,\mathrm dx=\int x\,\mathrm d\left(\tan\frac{x}{2}\right)=x\tan\frac{x}{2}-\int\tan\frac{x}{2}\,\mathrm dx.
$$

又 $\displaystyle\int\tan\dfrac{x}{2}\,\mathrm dx=-2\ln\left|\cos\dfrac{x}{2}\right|$，故

$$
\int\frac{x}{1+\cos x}\,\mathrm dx=x\tan\frac{x}{2}+2\ln\left|\cos\frac{x}{2}\right|+C.
$$

> **补充说明**
>
> 分子 $x$ 求导后降为 $1$，因此先看其余因子能否直接凑微分：半角公式把 $\dfrac{\mathrm dx}{1+\cos x}$ 化为 $\dfrac{1}{2}\sec^2\dfrac{x}{2}\,\mathrm dx=\mathrm d\left(\tan\dfrac{x}{2}\right)$，顺势选 $u=x$、$v=\tan\dfrac{x}{2}$ 作分部积分。剩余项凑微分 $\mathrm d\left(\cos\dfrac{x}{2}\right)=-\dfrac{1}{2}\sin\dfrac{x}{2}\,\mathrm dx$：
>
> $$
> \int\tan\frac{x}{2}\,\mathrm dx=-2\int\frac{\mathrm d\left(\cos\frac{x}{2}\right)}{\cos\frac{x}{2}}=-2\ln\left|\cos\frac{x}{2}\right|+C_1.
> $$
>
> 表达式在 $x\ne(2k+1)\pi$ 上有效。
>
> **易错点**：$v=\tan\dfrac{x}{2}$ 中的系数 $\dfrac{1}{2}$ 已被吸收进微分，不要多乘 $2$；计算 $\displaystyle\int\tan\dfrac{x}{2}\,\mathrm dx$ 时也不要漏掉因子 $-2$。

### （3）$\displaystyle\int\dfrac{\mathrm dx}{(x^2+1)(x^2+x)}$

**解答**

被积函数分母为 $x(x+1)(x^2+1)$，作部分分式分解：

$$
\frac{1}{x(x+1)(x^2+1)}=\frac{A}{x}+\frac{B}{x+1}+\frac{Cx+D}{x^2+1}.
$$

比较系数得 $A=1$，$B=-\dfrac{1}{2}$，$C=-\dfrac{1}{2}$，$D=-\dfrac{1}{2}$。于是

$$
\begin{aligned}
\int\frac{\mathrm dx}{(x^2+1)(x^2+x)}&=\ln|x|-\frac{1}{2}\ln|x+1|-\frac{1}{2}\int\frac{x+1}{x^2+1}\,\mathrm dx\\
&=\ln|x|-\frac{1}{2}\ln|x+1|-\frac{1}{4}\ln(x^2+1)-\frac{1}{2}\arctan x+C.
\end{aligned}
$$

> **补充说明**
>
> **待定系数与拆项步骤**：去分母得 $1=A(x+1)(x^2+1)+Bx(x^2+1)+(Cx+D)x(x+1)$。代入 $x=0$ 得 $A=1$，代入 $x=-1$ 得 $-2B=1\Rightarrow B=-\dfrac{1}{2}$；再比较最高两项系数：
>
> - $x^3$ 项：$A+B+C=0\implies C=-\dfrac{1}{2}$；
> - $x^2$ 项：$A+C+D=0\implies D=-\dfrac{1}{2}$。
>
> 最后把 $\dfrac{x+1}{x^2+1}$ 拆成凑微分的 $\dfrac{x}{x^2+1}$ 与标准项 $\dfrac{1}{x^2+1}$：
>
> $$
> \int\frac{x+1}{x^2+1}\,\mathrm dx=\frac{1}{2}\int\frac{\mathrm d(x^2+1)}{x^2+1}+\int\frac{\mathrm dx}{x^2+1}=\frac{1}{2}\ln(x^2+1)+\arctan x+C_1,
> $$
>
> 乘以 $-\dfrac{1}{2}$ 即得原解答。不可约二次因子 $x^2+1$ 对应的分子必须设为一次式 $Cx+D$。

### （4）$\displaystyle\int\tan^3 x\,\mathrm dx$

**解答**

$$
\tan^3 x=\tan x(\sec^2 x-1)=\tan x\sec^2 x-\tan x,
$$

故

$$
\int\tan^3 x\,\mathrm dx=\int\tan x\sec^2 x\,\mathrm dx-\int\tan x\,\mathrm dx=\frac{1}{2}\tan^2 x+\ln|\cos x|+C.
$$

> **补充说明**
>
> 正切高次幂的常用思路是借 $\tan^2 x=\sec^2 x-1$ 拆出 $\sec^2 x\,\mathrm dx=\mathrm d(\tan x)$ 降阶。
>
> **易错点**：$\displaystyle\int\tan x\,\mathrm dx=-\ln|\cos x|+C_1$ 自带负号，前有减号时负负得正，结果为 $+\ln|\cos x|$。

### （5）$\displaystyle\int\dfrac{\mathrm dx}{2+\sin x}$

**解答**

令万能代换 $t=\tan\dfrac{x}{2}$，则 $\sin x=\dfrac{2t}{1+t^2}$，$\mathrm dx=\dfrac{2\,\mathrm dt}{1+t^2}$。于是

$$
\int\frac{\mathrm dx}{2+\sin x}=\int\frac{\mathrm dt}{t^2+t+1}=\int\frac{\mathrm dt}{\left(t+\frac{1}{2}\right)^2+\frac{3}{4}}=\frac{2}{\sqrt{3}}\arctan\frac{2t+1}{\sqrt{3}}+C.
$$

代回 $t=\tan\dfrac{x}{2}$，得

$$
\int\frac{\mathrm dx}{2+\sin x}=\frac{2}{\sqrt{3}}\arctan\frac{2\tan\frac{x}{2}+1}{\sqrt{3}}+C.
$$

> **补充说明**
>
> 遇到 $\sin x$、$\cos x$ 的有理分式且无法直接凑微分时，万能代换 $t=\tan\dfrac{x}{2}$ 可将其统一化为 $t$ 的有理式：分母通分得 $2(1+t^2)+2t$，约去公因子 $2$ 化为 $t^2+t+1$；配方后套用 $\displaystyle\int\dfrac{\mathrm du}{u^2+a^2}=\dfrac{1}{a}\arctan\dfrac{u}{a}+C$（其中 $u=t+\dfrac{1}{2}$，$a=\dfrac{\sqrt{3}}{2}$），系数 $\dfrac{1}{a}=\dfrac{2}{\sqrt{3}}$。

### （6）$\displaystyle\int\dfrac{\mathrm dx}{(1+\sqrt[3]{x})\sqrt x}$

**解答**

（注：原答案将原题分母中的 $\sqrt[3]{x}$ 误写为 $\dfrac{3}{\sqrt{x}}$，以下保留原解。）

令 $t=\sqrt{x}$，则 $\mathrm dx=2t\,\mathrm dt$，于是

$$
\int\frac{\mathrm dx}{\left(1+\frac{3}{\sqrt{x}}\right)\sqrt{x}}=2\int\frac{t}{t+3}\,\mathrm dt=2\int\left(1-\frac{3}{t+3}\right)\mathrm dt=2t-6\ln(t+3)+C.
$$

故

$$
\int\frac{\mathrm dx}{\left(1+\frac{3}{\sqrt{x}}\right)\sqrt{x}}=2\sqrt{x}-6\ln(\sqrt{x}+3)+C.
$$

> **补充说明**
>
> **勘误**：原作业题面为 $\displaystyle\int\dfrac{\mathrm dx}{(1+\sqrt[3]{x})\sqrt{x}}$，而非 $\displaystyle\int\dfrac{\mathrm dx}{\left(1+\dfrac{3}{\sqrt{x}}\right)\sqrt{x}}$。原解答对其改写后题目的推导本身无误，但与原题不同；原题正确解答见下方补充解答。

> **补充解答**
>
> **思路**：原题同时含有 $\sqrt{x}=x^{\dfrac{1}{2}}$ 与 $\sqrt[3]{x}=x^{\dfrac{1}{3}}$，两个根指数的最小公倍数是 $6$。令 $x=t^6$（$t=\sqrt[6]{x}>0$）可一次消去两个根号。
>
> 令 $x=t^6$，则 $\mathrm dx=6t^5\,\mathrm dt$，$\sqrt{x}=t^3$，$\sqrt[3]{x}=t^2$。代入得
>
> $$
> \int\frac{\mathrm dx}{(1+\sqrt[3]{x})\sqrt{x}}
> =\int\frac{6t^5\,\mathrm dt}{(1+t^2)t^3}
> =6\int\frac{t^2}{1+t^2}\,\mathrm dt
> =6\int\left(1-\frac{1}{1+t^2}\right)\mathrm dt
> =6t-6\arctan t+C.
> $$
>
> 回代 $t=\sqrt[6]{x}$，得原题正确结果：
>
> $$
> \boxed{\int\frac{\mathrm dx}{(1+\sqrt[3]{x})\sqrt{x}}=6\sqrt[6]{x}-6\arctan\sqrt[6]{x}+C.}
> $$

## 第 2 题

<!-- homework-topic: 定积分与反常积分 -->

求定积分。

### （1）$\displaystyle\int_1^4 x\sqrt{x^2+4}\,\mathrm dx$

**解答**

令 $u=x^2+4$，$\mathrm du=2x\,\mathrm dx$。当 $x=1$ 时 $u=5$，当 $x=4$ 时 $u=20$。

$$
\int_1^4 x\sqrt{x^2+4}\,\mathrm dx=\frac{1}{2}\int_5^{20}u^{\frac{1}{2}}\,\mathrm du=\left.\frac{1}{3}u^{\frac{3}{2}}\right|_5^{20}=\frac{1}{3}\left(40\sqrt{5}-5\sqrt{5}\right)=\frac{35\sqrt{5}}{3}.
$$

> **补充说明**
>
> 根号外恰有 $x\,\mathrm dx=\dfrac{1}{2}\mathrm d(x^2+4)$，直接换元最省事。注意系数 $\dfrac{1}{2}\cdot\dfrac{2}{3}=\dfrac{1}{3}$，以及 $20^{\dfrac{3}{2}}=20\sqrt{20}=40\sqrt{5}$。

### （2）$\displaystyle\int_{-2}^{0}\dfrac{2x+4}{x^2+4x+5}\,\mathrm dx$

**解答**

令 $u=x^2+4x+5$，$\mathrm du=(2x+4)\,\mathrm dx$。$x=-2$ 时 $u=1$，$x=0$ 时 $u=5$。

$$
\int_{-2}^{0}\frac{2x+4}{x^2+4x+5}\,\mathrm dx=\int_1^5\frac{\mathrm du}{u}=\ln 5.
$$

> **补充说明**
>
> 分子恰好是分母的导数，且 $x^2+4x+5=(x+2)^2+1>0$ 恒正，无需绝对值；注意下限是 $-2$、上限是 $0$，不要颠倒方向。

### （3）$\displaystyle\int_1^9 x\sqrt[3]{1-x}\,\mathrm dx$

**解答**

令 $t=\sqrt[3]{1-x}$，则 $x=1-t^3$，$\mathrm dx=-3t^2\,\mathrm dt$；$x=1$ 时 $t=0$，$x=9$ 时 $t=-2$。

$$
\begin{aligned}
\int_1^9 x\sqrt[3]{1-x}\,\mathrm dx&=\int_0^{-2}(1-t^3)t(-3t^2)\,\mathrm dt=3\int_{-2}^0(t^3-t^6)\,\mathrm dt\\
&=3\left[\frac{t^4}{4}-\frac{t^7}{7}\right]_{-2}^0=-3\left(4+\frac{128}{7}\right)=-\frac{468}{7}.
\end{aligned}
$$

> **补充说明**
>
> 根号内是一次式，把整个立方根设为 $t$ 能直接解出 $x=1-t^3$，把被积函数化为多项式。微分带来的负号恰好把积分限从 $[0,-2]$ 翻正为 $[-2,0]$；代入下限时注意 $(-2)^4=16$、$(-2)^7=-128$，所以 $-\left[\dfrac{16}{4}-\dfrac{-128}{7}\right]=-\left(4+\dfrac{128}{7}\right)$。

### （4）$\displaystyle\int_1^{e^2}\dfrac{\mathrm dx}{x\sqrt{1+\ln x}}$

**解答**

令 $u=1+\ln x$，$\mathrm du=\dfrac{\mathrm dx}{x}$。$x=1$ 时 $u=1$，$x=e^2$ 时 $u=3$。

$$
\int_1^{e^2}\frac{\mathrm dx}{x\sqrt{1+\ln x}}=\int_1^3 u^{-\frac{1}{2}}\,\mathrm du=\left.2\sqrt{u}\right|_1^3=2(\sqrt{3}-1).
$$

> **补充说明**
>
> $\dfrac{\mathrm dx}{x}=\mathrm d(\ln x)$ 与根号内的 $1+\ln x$ 直接匹配，换元时同步把区间 $[1,e^2]$ 改为 $[1,3]$ 即可。

### （5）$\displaystyle\int_{-\dfrac{\pi}{2}}^{\dfrac{\pi}{2}}\sqrt{\cos\theta-\cos^3\theta}\,\mathrm d\theta$

**解答**

被积函数为偶函数，且

$$
\sqrt{\cos\theta-\cos^3\theta}=\sqrt{\cos\theta}\,|\sin\theta|.
$$

故

$$
I=2\int_0^{\frac{\pi}{2}}\sqrt{\cos\theta}\sin\theta\,\mathrm d\theta.
$$

令 $u=\cos\theta$，$\mathrm du=-\sin\theta\,\mathrm d\theta$，则

$$
I=2\int_0^1 u^{\frac{1}{2}}\,\mathrm du=\frac{4}{3}.
$$

> **补充说明**
>
> 根号内先因式分解为 $\cos\theta(1-\cos^2\theta)=\cos\theta\sin^2\theta$；在 $\left[-\dfrac{\pi}{2},\dfrac{\pi}{2}\right]$ 上 $\cos\theta\ge 0$，但开方时 $\sqrt{\sin^2\theta}=|\sin\theta|$ 不能直接去掉绝对值（左半区间 $\sin\theta<0$）。先借偶函数把积分折到 $\left[0,\dfrac{\pi}{2}\right]$，再令 $u=\cos\theta$，上下限由 $[1,0]$ 与负号相消翻为 $[0,1]$。

### （6）$\displaystyle\int_2^3\dfrac{e^{\dfrac{1}{x}}}{x^2}\,\mathrm dx$

**解答**

令 $u=\dfrac{1}{x}$，$\mathrm du=-\dfrac{\mathrm dx}{x^2}$。$x=2$ 时 $u=\dfrac{1}{2}$，$x=3$ 时 $u=\dfrac{1}{3}$。

$$
\int_2^3\frac{e^{\frac{1}{x}}}{x^2}\,\mathrm dx=\int_{\frac{1}{2}}^{\frac{1}{3}}\left(-e^u\right)\mathrm du=\int_{\frac{1}{3}}^{\frac{1}{2}}e^u\,\mathrm du=e^{\frac{1}{2}}-e^{\frac{1}{3}}.
$$

> **补充说明**
>
> $\dfrac{\mathrm dx}{x^2}=-\mathrm d\left(\dfrac{1}{x}\right)$ 与指数 $\dfrac{1}{x}$ 直接凑对，注意负号与上下限 $\left[\dfrac{1}{2},\dfrac{1}{3}\right]$ 的翻转同时抵消。

### （7）$\displaystyle\int_0^\pi(\cos\theta+1)^5\,\mathrm d\theta$

**解答**

由 $1+\cos\theta=2\cos^2\dfrac{\theta}{2}$，令 $u=\dfrac{\theta}{2}$，则

$$
I=2^5\int_0^\pi\cos^{10}\frac{\theta}{2}\,\mathrm d\theta=128\int_0^{\frac{\pi}{2}}\cos^{10}u\,\mathrm du.
$$

由 Wallis 公式 $\displaystyle\int_0^{\dfrac{\pi}{2}}\cos^{10}u\,\mathrm du=\dfrac{9!!}{10!!}\cdot\dfrac{\pi}{2}$，于是

$$
I=128\cdot\frac{9\cdot 7\cdot 5\cdot 3\cdot 1}{10\cdot 8\cdot 6\cdot 4\cdot 2}\cdot\frac{\pi}{2}=\frac{63\pi}{4}.
$$

> **补充说明**
>
> **勘误**：原解在换元这一步把外系数算大了一倍。由 $2^5=32$ 及 $u=\dfrac{\theta}{2}$ 得 $\mathrm d\theta=2\,\mathrm du$，外系数应为 $32\times 2=64$，而非 $128$：
>
> $$
> I=32\cdot 2\int_0^{\frac{\pi}{2}}\cos^{10}u\,\mathrm du
> =64\cdot\frac{9!!}{10!!}\cdot\frac{\pi}{2}
> =64\cdot\frac{945}{3840}\cdot\frac{\pi}{2}
> =64\cdot\frac{63}{256}\cdot\frac{\pi}{2}
> =\boxed{\frac{63\pi}{8}}.
> $$
>

### （8）$\displaystyle\int_{-\dfrac{\pi}{2}}^{\dfrac{\pi}{2}}\dfrac{e^x}{1+e^x}\sin^4 x\,\mathrm dx$

**解答**

记该积分为 $I$。作代换 $x\mapsto -x$，得

$$
I=\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\frac{e^{-x}}{1+e^{-x}}\sin^4 x\,\mathrm dx=\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\frac{1}{1+e^x}\sin^4 x\,\mathrm dx.
$$

两式相加：

$$
2I=\int_{-\frac{\pi}{2}}^{\frac{\pi}{2}}\sin^4 x\,\mathrm dx=2\int_0^{\frac{\pi}{2}}\sin^4 x\,\mathrm dx.
$$

故

$$
I=\int_0^{\frac{\pi}{2}}\sin^4 x\,\mathrm dx=\frac{3!!}{4!!}\cdot\frac{\pi}{2}=\frac{3\pi}{16}.
$$

> **补充说明**
>
> **如何想到 $x\mapsto -x$**：积分区间对称，但 $\dfrac{e^x}{1+e^x}$ 既不奇也不偶；遇到这类函数，优先检验“原函数与镜像之和”——这里 $\dfrac{e^x}{1+e^x}+\dfrac{e^{-x}}{1+e^{-x}}=1$，而 $\sin^4 x$ 是偶函数，两式相加就能直接消掉指数因子。
>
> ![对称区间上 g(x) 与镜像 g(−x) 上下叠合为 sin⁴x 的面积示意图](/images/campus-mathematical-analysis/hw09-q02-8-mirror-symmetry.svg)
>
> *读图说明：蓝线 $g(x)$ 与红线镜像 $g(-x)$ 的下方阴影面积完全相等（都等于 $I$）；在每个横坐标 $x$ 处把两者高度相加，恰好贴合绿色虚线 $\sin^4 x$，因此 $2I=\displaystyle\int_{-\dfrac{\pi}{2}}^{\dfrac{\pi}{2}}\sin^4 x\,\mathrm dx$。*

### （9）$\displaystyle\int_0^a\sqrt{\dfrac{a-x}{a+x}}\,\mathrm dx$（$x=a\sin t$）

**解答**

令 $x=a\sin t$，$\mathrm dx=a\cos t\,\mathrm dt$；$x=0$ 时 $t=0$，$x=a$ 时 $t=\dfrac{\pi}{2}$。在 $\left[0,\dfrac{\pi}{2}\right]$ 上

$$
\sqrt{\frac{1-\sin t}{1+\sin t}}=\frac{1-\sin t}{\cos t}.
$$

于是

$$
I=\int_0^{\frac{\pi}{2}}\frac{1-\sin t}{\cos t}\cdot a\cos t\,\mathrm dt=a\int_0^{\frac{\pi}{2}}(1-\sin t)\,\mathrm dt=a\left(\frac{\pi}{2}-1\right).
$$

> **补充说明**
>
> 根号化简的关键是对 $\dfrac{1-\sin t}{1+\sin t}$ 分子分母同乘 $1-\sin t$（当 $t\in\left[0,\dfrac{\pi}{2}\right)$ 时 $1-\sin t\ge 0$、$\cos t>0$）：
>
> $$
> \sqrt{\frac{1-\sin t}{1+\sin t}}=\sqrt{\frac{(1-\sin t)^2}{1-\sin^2 t}}=\sqrt{\frac{(1-\sin t)^2}{\cos^2 t}}=\frac{1-\sin t}{\cos t}.
> $$
>
> 与 $a\cos t$ 相乘约去 $\cos t$ 后被积函数连续延伸至端点 $t=\dfrac{\pi}{2}$；当 $a=0$ 时积分与公式均给出 $0$，当 $a\ne 0$ 时结果统一为 $a\left(\dfrac{\pi}{2}-1\right)$。

### （10）$\displaystyle\int_0^1\dfrac{\ln(1+x)}{(2-x)^2}\,\mathrm dx$

**解答**

分部积分：令 $u=\ln(1+x)$，$\mathrm dv=\dfrac{\mathrm dx}{(2-x)^2}$，则 $v=\dfrac{1}{2-x}$。

$$
I=\left[\frac{\ln(1+x)}{2-x}\right]_0^1-\int_0^1\frac{\mathrm dx}{(2-x)(1+x)}.
$$

边界项为 $\ln 2$。又

$$
\frac{1}{(2-x)(1+x)}=\frac{1}{3}\left(\frac{1}{2-x}+\frac{1}{1+x}\right),
$$

故

$$
\int_0^1\frac{\mathrm dx}{(2-x)(1+x)}=\frac{1}{3}\bigl[-\ln(2-x)+\ln(1+x)\bigr]_0^1=\frac{1}{3}\ln 2.
$$

因此

$$
I=\ln 2-\frac{1}{3}\ln 2=\frac{2}{3}\ln 2.
$$

> **补充说明**
>
> **勘误**：原解在计算第二项定积分时漏算了 $x=0$ 处的下限取值。逐项代入上下限：
>
> - $x=1$ 时：$-\ln(2-1)+\ln(1+1)=-\ln 1+\ln 2=\ln 2$；
> - $x=0$ 时：$-\ln(2-0)+\ln(1+0)=-\ln 2+\ln 1=-\ln 2$。
>
> 两者相减为 $\ln 2-(-\ln 2)=2\ln 2$，因此
>
> $$
> \int_0^1\frac{\mathrm dx}{(2-x)(1+x)}=\frac{1}{3}\bigl[(\ln 2-\ln 1)-(\ln 1-\ln 2)\bigr]=\frac{2}{3}\ln 2,
> $$
>
> 从而正确结果为
>
> $$
> \boxed{I=\ln 2-\frac{2}{3}\ln 2=\frac{1}{3}\ln 2.}
> $$
>
> **易错点**：$v=\displaystyle\int(2-x)^{-2}\,\mathrm dx=-\int(2-x)^{-2}\,\mathrm d(2-x)=\dfrac{1}{2-x}$（两个负号相消），而 $\displaystyle\int\dfrac{\mathrm dx}{2-x}=-\ln(2-x)$ 带出一个负号；代入下限 $x=0$ 时 $-\ln(2-0)=-\ln 2$ 不为零，不可略去。

### （11）$\displaystyle\int_0^{\dfrac{1}{2}} x\ln\dfrac{1+x}{1-x}\,\mathrm dx$

**解答**

分部积分：令 $u=\ln\dfrac{1+x}{1-x}$，$\mathrm dv=x\,\mathrm dx$，则 $v=\dfrac{x^2}{2}$，且 $u'=\dfrac{1}{1+x}+\dfrac{1}{1-x}=\dfrac{2}{1-x^2}$。

$$
I=\left[\frac{x^2}{2}\ln\frac{1+x}{1-x}\right]_0^{\frac{1}{2}}-\int_0^{\frac{1}{2}}\frac{x^2}{1-x^2}\,\mathrm dx.
$$

边界项为 $\dfrac{1}{8}\ln 3$。而

$$
\frac{x^2}{1-x^2}=-1+\frac{1}{1-x^2},\qquad \int\frac{x^2}{1-x^2}\,\mathrm dx=-x+\frac{1}{2}\ln\frac{1+x}{1-x}.
$$

于是

$$
\int_0^{\frac{1}{2}}\frac{x^2}{1-x^2}\,\mathrm dx=-\frac{1}{2}+\frac{1}{2}\ln 3,
$$

从而

$$
I=\frac{1}{8}\ln 3-\left(-\frac{1}{2}+\frac{1}{2}\ln 3\right)=\frac{1}{2}-\frac{3}{8}\ln 3.
$$

> **补充说明**
>
> 这里把对数放进 $u$ 求导消去 $\ln$。先写成 $u=\ln(1+x)-\ln(1-x)$ 求导更不易错符号；假分式拆分 $\dfrac{x^2}{1-x^2}=-1+\dfrac{1}{2}\left(\dfrac{1}{1+x}+\dfrac{1}{1-x}\right)$ 中不要漏掉 $-1$，最后一步去括号时两项都要变号。

### （12）$\displaystyle\int_0^2\dfrac{\mathrm dx}{\sqrt{|x^2-1|}}$

**解答**

以 $x=1$ 为分界分段：

$$
I=\int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}+\int_1^2\frac{\mathrm dx}{\sqrt{x^2-1}}.
$$

$$
\int_0^1\frac{\mathrm dx}{\sqrt{1-x^2}}=\left.\arcsin x\right|_0^1=\frac{\pi}{2},
$$

$$
\int_1^2\frac{\mathrm dx}{\sqrt{x^2-1}}=\left.\ln\left(x+\sqrt{x^2-1}\right)\right|_1^2=\ln\left(2+\sqrt{3}\right).
$$

故

$$
I=\frac{\pi}{2}+\ln\left(2+\sqrt{3}\right).
$$

> **补充说明**
>
> $x=1$ 是区间内部的无界奇点（瑕点），同时也是绝对值变号的分界点。严格来说两段都是瑕积分，应写成单侧极限 $\displaystyle\lim_{c\to 1^-}\left.\arcsin x\right|_0^c=\dfrac{\pi}{2}$ 与 $\displaystyle\lim_{c\to 1^+}\left.\ln\left(x+\sqrt{x^2-1}\right)\right|_c^2=\ln(2+\sqrt{3})-\ln 1$，两端极限均有限，故原反常积分收敛。
>
> ![被积函数 1/√|x² − 1| 在内部奇点 x = 1 处拆分为两段反常积分的图像](/images/campus-mathematical-analysis/hw09-q02-12-singularity-split.svg)
>
> *读图说明：虚线 $x=1$ 两侧函数值均趋于 $+\infty$，而绝对值内的表达式变号——蓝色左段按 $\dfrac{1}{\sqrt{1-x^2}}$ 积得 $\dfrac{\pi}{2}$，红色右段按 $\dfrac{1}{\sqrt{x^2-1}}$ 积得 $\ln(2+\sqrt{3})$，两片无界区域的面积都有限。*

## 第 3 题

<!-- homework-topic: 正弦余弦互换与区间对称 -->

设 $f(x)\in C[0,\pi]$，证明：

### （1）$\displaystyle\int_0^{\dfrac{\pi}{2}}f(\sin x)\,\mathrm dx=\int_0^{\dfrac{\pi}{2}}f(\cos x)\,\mathrm dx$

**解答**

设 $f(x)\in C[0,\pi]$。令 $t=\dfrac{\pi}{2}-x$，则

$$
\int_0^{\frac{\pi}{2}}f(\sin x)\,\mathrm dx=\int_{\frac{\pi}{2}}^0 f(\cos t)(-\mathrm dt)=\int_0^{\frac{\pi}{2}}f(\cos t)\,\mathrm dt.
$$

即

$$
\int_0^{\frac{\pi}{2}}f(\sin x)\,\mathrm dx=\int_0^{\frac{\pi}{2}}f(\cos x)\,\mathrm dx.
$$

> **补充说明**
>
> 把 $\sin x$ 换成 $\cos t$ 最直接的对称变换就是 $t=\dfrac{\pi}{2}-x$；换元后上下限翻转与 $-\mathrm dt$ 恰好相消。

### （2）$\displaystyle\int_0^\pi xf(\sin x)\,\mathrm dx=\dfrac{\pi}{2}\int_0^\pi f(\sin x)\,\mathrm dx$，并由此计算 $\displaystyle\int_0^\pi\dfrac{x\sin x}{1+\cos^2 x}\,\mathrm dx$

**解答**

令 $t=\pi-x$，则

$$
\int_0^\pi xf(\sin x)\,\mathrm dx=\int_0^\pi(\pi-t)f(\sin t)\,\mathrm dt=\pi\int_0^\pi f(\sin t)\,\mathrm dt-\int_0^\pi tf(\sin t)\,\mathrm dt.
$$

移项得

$$
2\int_0^\pi xf(\sin x)\,\mathrm dx=\pi\int_0^\pi f(\sin x)\,\mathrm dx,
$$

故

$$
\int_0^\pi xf(\sin x)\,\mathrm dx=\frac{\pi}{2}\int_0^\pi f(\sin x)\,\mathrm dx.
$$

由此计算 $I=\displaystyle\int_0^\pi\dfrac{x\sin x}{1+\cos^2 x}\,\mathrm dx$。取 $f(\sin x)=\dfrac{\sin x}{1+\cos^2 x}$，则

$$
I=\frac{\pi}{2}\int_0^\pi\frac{\sin x}{1+\cos^2 x}\,\mathrm dx.
$$

令 $u=\cos x$，$\mathrm du=-\sin x\,\mathrm dx$，得

$$
\int_0^\pi\frac{\sin x}{1+\cos^2 x}\,\mathrm dx=\int_{-1}^1\frac{\mathrm du}{1+u^2}=\left.2\arctan u\right|_0^1=\frac{\pi}{2}.
$$

因此

$$
I=\frac{\pi}{2}\cdot\frac{\pi}{2}=\frac{\pi^2}{4}.
$$

> **补充说明**
>
> **思路**：区间 $[0,\pi]$ 关于 $\dfrac{\pi}{2}$ 对称且 $\sin(\pi-t)=\sin t$，作 $t=\pi-x$ 可让 $f(\sin x)$ 保持不变而把前面的 $x$ 变成 $\pi-t$，移项相加即消去 $x$。应用结论前需确认 $\dfrac{\sin x}{1+\cos^2 x}$ 确实只依赖 $\sin x$：因为 $1+\cos^2 x=2-\sin^2 x$，对应连续函数 $f(u)=\dfrac{u}{2-u^2}$。

## 第 4 题

<!-- homework-topic: 周期函数在一个周期上的积分 -->

设 $f(x)$ 是以 $T$ 为周期的连续函数，证明积分 $\displaystyle\int_a^{a+T}f(x)\,\mathrm dx$ 的值与 $a$ 无关。

**解答**

设 $f(x)$ 是以 $T$ 为周期的连续函数。记

$$
F(a)=\int_a^{a+T}f(x)\,\mathrm dx.
$$

将其拆为

$$
F(a)=\int_0^T f(x)\,\mathrm dx+\int_T^{a+T}f(x)\,\mathrm dx-\int_0^a f(x)\,\mathrm dx.
$$

对第二个积分作代换 $x=t+T$，由周期性 $f(t+T)=f(t)$，得

$$
\int_T^{a+T}f(x)\,\mathrm dx=\int_0^a f(t)\,\mathrm dt.
$$

于是后两项相消，

$$
F(a)=\int_0^T f(x)\,\mathrm dx,
$$

该值只与周期 $T$ 有关，与 $a$ 无关。

> **补充说明**
>
> 拆区间依据的是定积分对有向区间的可加性（$\displaystyle\int_a^{a+T}=\int_a^0+\int_0^T+\int_T^{a+T}$，其中 $\displaystyle\int_a^0=-\int_0^a$），对任意实数 $a$（不论正负或大于 $T$）都成立。
>
> ![周期函数在区间 (a, a + T) 与 (0, T) 上等面积平移拼合示意图](/images/campus-mathematical-analysis/hw09-q04-periodic-integral.svg)
>
> *读图说明：周期平移 $x=t+T$ 把右侧红区 Ⅱ（$[T,a+T]$）原封不动搬回左侧红区 Ⅰ（$[0,a]$），一加一减恰好抵消，只剩标准周期 $[0,T]$ 上的面积。*

> **补充解答**
>
> **另证（变限积分求导法）**：因为 $f$ 连续，函数 $F(a)=\displaystyle\int_a^{a+T}f(x)\,\mathrm dx$ 关于 $a$ 可导，由变限积分求导公式与周期性得
>
> $$
> F'(a)=f(a+T)-f(a)=0.
> $$
>
> 故 $F(a)$ 为常数，即与 $a$ 无关。

## 第 5 题

<!-- homework-topic: 凸函数的区间平均值 -->

设 $f(x)\in C[a,b]$ 为下凸函数，证明

$$
\int_a^b f(x)\,\mathrm dx\ge f\left(\frac{a+b}{2}\right)(b-a).
$$

**解答**

设 $f(x)\in C[a,b]$ 为下凸（凸）函数。由积分形式的 Jensen 不等式，对区间上的平均点 $\bar{x}=\dfrac{a+b}{2}$ 有

$$
f\left(\frac{a+b}{2}\right)\le\frac{1}{b-a}\int_a^b f(x)\,\mathrm dx.
$$

下面给出直接证明。令 $x=a+b-t$，由下凸性，对任意 $x\in[a,b]$，

$$
f(x)+f(a+b-x)\ge 2f\left(\frac{a+b}{2}\right).
$$

两边在 $[a,b]$ 上积分：

$$
\int_a^b f(x)\,\mathrm dx+\int_a^b f(a+b-x)\,\mathrm dx\ge 2f\left(\frac{a+b}{2}\right)(b-a).
$$

第二个积分经代换 $t=a+b-x$ 后等于 $\displaystyle\int_a^b f(t)\,\mathrm dt$，故

$$
2\int_a^b f(x)\,\mathrm dx\ge 2f\left(\frac{a+b}{2}\right)(b-a),
$$

即

$$
\int_a^b f(x)\,\mathrm dx\ge f\left(\frac{a+b}{2}\right)(b-a).
$$

> **补充说明**
>
> **思路**：这是 Hermite–Hadamard 不等式的左半边。关键是把区间上关于中点 $m=\dfrac{a+b}{2}$ 对称的两点 $x$ 与 $a+b-x$（即 $m\pm t$）两两配对，利用中点凸性 $\dfrac{f(x)+f(a+b-x)}{2}\ge f(m)$ 后再整体积分，无需借助导数或切线，仅用连续与下凸定义即可完成证明。当 $f$ 为一次函数（直线）时等号成立。
>
> ![下凸函数积分下界与中点高度矩形的面积几何对照图](/images/campus-mathematical-analysis/hw09-q05-convex-midpoint-area.svg)
>
> *读图说明：任取一对关于中点 $m$ 对称的点 $m\pm t$（即 $x$ 与 $a+b-x$），红弦中点不低于曲线上的金点 $f(m)$；把所有对称对在区间上积分，即得蓝色曲边面积不小于金色矩形面积 $f(m)(b-a)$。*

## 第 6 题

<!-- homework-topic: 单调函数的积分不等式 -->

设 $f(x)\in C[a,b]$ 为单调增函数，证明

$$
\int_a^b xf(x)\,\mathrm dx\ge\frac{a+b}{2}\int_a^b f(x)\,\mathrm dx.
$$

**解答**

设 $f(x)\in C[a,b]$ 单调增加，记 $c=\dfrac{a+b}{2}$。考虑

$$
\int_a^b(x-c)f(x)\,\mathrm dx.
$$

由

$$
\int_a^b(x-c)\,\mathrm dx=0,
$$

可将其写为

$$
\int_a^b(x-c)\bigl[f(x)-f(c)\bigr]\,\mathrm dx.
$$

当 $x\ge c$ 时 $x-c\ge 0$，且 $f(x)-f(c)\ge 0$；当 $x\le c$ 时 $x-c\le 0$，且 $f(x)-f(c)\le 0$。故被积函数处处非负，从而

$$
\int_a^b(x-c)\bigl[f(x)-f(c)\bigr]\,\mathrm dx\ge 0.
$$

展开并注意 $\displaystyle\int_a^b(x-c)\,\mathrm dx=0$，得

$$
\int_a^b xf(x)\,\mathrm dx-c\int_a^b f(x)\,\mathrm dx\ge 0.
$$

因此

$$
\int_a^b xf(x)\,\mathrm dx\ge\frac{a+b}{2}\int_a^b f(x)\,\mathrm dx.
$$

> **补充说明**
>
> **为何想到减常数 $f(c)$**：直接看 $(x-c)f(x)$ 在中点 $c$ 两侧变号，无法逐点判断正负；但因为 $\displaystyle\int_a^b(x-c)\,\mathrm dx=0$，从 $f(x)$ 中减去任意常数都不改变积分值。特意减去中点值 $f(c)$，就让 $f(x)-f(c)$ 与 $x-c$ 恰好在同一点 $c$ 处同时变号，乘积处处非负，一步到位。

> **补充解答**
>
> **另证（中点对折配对法）**：记 $m=\dfrac{a+b}{2}$，把 $\displaystyle\int_a^b(x-m)f(x)\,\mathrm dx$ 拆成 $[a,m]$ 与 $[m,b]$ 两段。对第一段令 $x=2m-t$（$\mathrm dx=-\mathrm dt$，$x-m=m-t$，区间 $[a,m]$ 翻为 $[b,m]$ 后由负号翻回 $[m,b]$）：
>
> $$
> \int_a^m(x-m)f(x)\,\mathrm dx=\int_m^b(m-t)f(2m-t)\,\mathrm dt.
> $$
>
> 与第二段合并得
>
> $$
> \int_a^b(x-m)f(x)\,\mathrm dx=\int_m^b(x-m)\bigl[f(x)-f(2m-x)\bigr]\,\mathrm dx\ge 0,
> $$
>
> 因为 $x\in[m,b]$ 时 $x-m\ge 0$ 且 $2m-x\le m\le x\Rightarrow f(x)\ge f(2m-x)$。移项即得结论。
>
> ![单调增函数积分不等式关于中点 m 对折配对的几何示意图](/images/campus-mathematical-analysis/hw09-q06-monotone-folding.svg)
>
> *读图说明：关于中点虚线 $m$ 对折后，每个左半点 $2m-x$（负权重）与右半点 $x$（正权重）配成一对，右侧绿柱比左侧红柱高出的部分 $f(x)-f(2m-x)\ge 0$ 乘正权重 $x-m\ge 0$，逐点非负。*

## 第 7 题

<!-- homework-topic: 变限积分求导与积分变量 -->

求导。

### （1）设 $f(x)$ 连续，$F(x)=\displaystyle\int_{\dfrac{1}{x}}^{\ln x}f(t)\,\mathrm dt$，求 $F'(x)$

**解答**

（注：原答案将原题误写为 $F(x)=\displaystyle\int_1^x\ln x\,f(t)\,\mathrm dx$，且该行积分微元排为 $\mathrm dx$，下文仍按 $\mathrm dt$ 书写；以下保留原解。）

被积表达式中 $\ln x$ 与积分变量 $t$ 无关，可提出积分号：

$$
F(x)=\ln x\cdot\int_1^x f(t)\,\mathrm dt.
$$

由乘积求导法则与变上限求导公式，

$$
F'(x)=\frac{1}{x}\int_1^x f(t)\,\mathrm dt+\ln x\cdot f(x).
$$

> **补充说明**
>
> **勘误**：原作业题面为上下限均含 $x$ 的变限积分 $F(x)=\displaystyle\int_{\dfrac{1}{x}}^{\ln x}f(t)\,\mathrm dt$，并非 $\displaystyle\int_1^x\ln x\,f(t)\,\mathrm dt$。原解答对其误写后的函数求导本身无误；原题正确解答见下方补充解答。

> **补充解答**
>
> 上下限均为 $x$ 的函数，在定义域 $x>0$（使 $\ln x$ 与 $\dfrac{1}{x}$ 均有意义）上直接套用变限积分求导公式——上限代入乘上限导数，减去下限代入乘下限导数：
>
> $$
> \begin{aligned}
> F'(x)&=f(\ln x)\cdot(\ln x)'-f\left(\frac{1}{x}\right)\cdot\left(\frac{1}{x}\right)'\\
> &=f(\ln x)\cdot\frac{1}{x}-f\left(\frac{1}{x}\right)\cdot\left(-\frac{1}{x^2}\right)\\
> &=\boxed{\frac{f(\ln x)}{x}+\frac{1}{x^2}f\left(\frac{1}{x}\right)}\qquad(x>0).
> \end{aligned}
> $$
>
> **易错点**：下限 $\dfrac{1}{x}$ 的导数为 $-\dfrac{1}{x^2}$，与公式前面的减号相乘变加号。

### （2）求 $\displaystyle\dfrac{\mathrm d}{\mathrm dx}\int_a^b\sin x^2\,\mathrm dx$；$\displaystyle\dfrac{\mathrm d}{\mathrm da}\int_a^b\sin x^2\,\mathrm dx$；$\displaystyle\dfrac{\mathrm d}{\mathrm db}\int_a^b\sin x^2\,\mathrm dx$（本题考察变量符号的理解）

**解答**

- 视 $a,b$ 为常数，被积函数 $\sin x^2$ 与求导变量无关，故
  $$
  \frac{\mathrm d}{\mathrm dx}\int_a^b\sin x^2\,\mathrm dx=0.
  $$
- 对下限 $a$ 求导：
  $$
  \frac{\mathrm d}{\mathrm da}\int_a^b\sin x^2\,\mathrm dx=-\sin a^2.
  $$
- 对上限 $b$ 求导：
  $$
  \frac{\mathrm d}{\mathrm db}\int_a^b\sin x^2\,\mathrm dx=\sin b^2.
  $$

> **补充说明**
>
> 定积分 $\displaystyle\int_a^b\sin x^2\,\mathrm dx$ 中的 $x$ 只是积分哑变量，改写为 $A(a,b)=\displaystyle\int_a^b\sin t^2\,\mathrm dt$ 后一眼可知它只依赖于 $a,b$、与外面的 $x$ 无关，因此对 $x$ 求导恒为 $0$。
>
> **易错点**：切忌把哑变量 $x$ 当成自由变量去“积分号下求导”或套变上限公式；动笔前先把积分哑变量换个字母，即可避免混淆。

### （3）$\displaystyle\dfrac{\mathrm d}{\mathrm dx}\left(\int_0^{x^2}tf(t-x)\,\mathrm dt\right)$，其中 $f(x)$ 为连续函数（本题需通过换元法消去被积函数中 $x$）

**解答**

先换元消去被积函数中的 $x$。令 $u=t-x$，则 $t=u+x$，$\mathrm dt=\mathrm du$；$t=0$ 时 $u=-x$，$t=x^2$ 时 $u=x^2-x$。于是

$$
G(x)=\int_{-x}^{x^2-x}(u+x)f(u)\,\mathrm du.
$$

由变限积分求导公式，

$$
\begin{aligned}
G'(x)&=(x^2-x+x)f(x^2-x)\cdot(2x-1)\\
&\quad-(-x+x)f(-x)\cdot(-1)+\int_{-x}^{x^2-x}f(u)\,\mathrm du.
\end{aligned}
$$

第二项中被积系数 $-x+x=0$，故为 $0$。因此

$$
G'(x)=x^2(2x-1)f(x^2-x)+\int_{-x}^{x^2-x}f(u)\,\mathrm du.
$$

> **补充说明**
>
> **展开原解答中的一步求导**：若只用一元变限积分求导公式，可先将 $G(x)$ 拆成不含参变量 $x$ 的两项：
>
> $$
> G(x)=\int_{-x}^{x^2-x}uf(u)\,\mathrm du+x\int_{-x}^{x^2-x}f(u)\,\mathrm du.
> $$
>
> 第一项直接求导得 $(x^2-x)(2x-1)f(x^2-x)-xf(-x)$；第二项按乘积法则求导得 $\displaystyle\int_{-x}^{x^2-x}f(u)\,\mathrm du+x(2x-1)f(x^2-x)+xf(-x)$。两项相加时 $-xf(-x)$ 与 $+xf(-x)$ 相互抵消，$(x^2-x)+x=x^2$，正好解释了原解答中的合并结果。

## 第 8 题

<!-- homework-topic: 积分与黎曼和的极限 -->

求极限：（利用洛必达法则，变上限函数求导，定积分定义等）。

### （1）$\displaystyle\lim_{x\to+\infty}\dfrac{\int_0^x(\arctan t)^2\,\mathrm dt}{\sqrt{x^2+1}}$

**解答**

由洛必达法则，

$$
\lim_{x\to+\infty}\frac{(\arctan x)^2}{\frac{x}{\sqrt{x^2+1}}}=\left(\frac{\pi}{2}\right)^2\cdot 1=\frac{\pi^2}{4}.
$$

> **补充说明**
>
> 分母 $\sqrt{x^2+1}\to+\infty$（且分子也趋于 $+\infty$），满足洛必达法则条件。注意分母求导是 $\dfrac{x}{\sqrt{x^2+1}}\to 1$，分子 $(\arctan x)^2\to\left(\dfrac{\pi}{2}\right)^2=\dfrac{\pi^2}{4}$，不要漏掉平方。

### （2）$\displaystyle\lim_{x\to+\infty}\dfrac{\int_1^x\sqrt{t+\dfrac{1}{t}}\,\mathrm dt}{x\sqrt x}$

**解答**

由洛必达法则，

$$
\lim_{x\to+\infty}\frac{\sqrt{x+\frac{1}{x}}}{\frac{3}{2}x^{\frac{1}{2}}}=\frac{2}{3}\lim_{x\to+\infty}\sqrt{\frac{x+\frac{1}{x}}{x}}=\frac{2}{3}.
$$

> **补充说明**
>
> 分母写成 $x^{\dfrac{3}{2}}$ 后求导为 $\dfrac{3}{2}x^{\dfrac{1}{2}}$，不要误算成 $\sqrt{x}$；根号内化简为 $\sqrt{1+\dfrac{1}{x^2}}\to 1$。

### （3）$\displaystyle\lim_{n\to\infty}\dfrac{1^p+2^p+\cdots+n^p}{n^{p+1}}$（$p\ge 1$）

**解答**

化为黎曼和：

$$
\frac{1^p+2^p+\cdots+n^p}{n^{p+1}}=\frac{1}{n}\sum_{k=1}^n\left(\frac{k}{n}\right)^p\longrightarrow\int_0^1 x^p\,\mathrm dx=\frac{1}{p+1}.
$$

> **补充说明**
>
> 从分母 $n^{p+1}$ 中提出一个 $\dfrac{1}{n}$ 作为小区间的步长，余下的 $n^p$ 恰好与 $k^p$ 合成 $\left(\dfrac{k}{n}\right)^p$，即 $f(x)=x^p$ 在 $[0,1]$ 上等距分割、取右端点的黎曼和；条件 $p\ge 1$ 保证 $x^p\in C[0,1]$ 可积。

### （4）$\displaystyle\lim_{n\to\infty}\left(\dfrac{1}{n+1}+\dfrac{1}{n+2}+\cdots+\dfrac{1}{n+n}\right)$

**解答**

$$
\sum_{k=1}^n\frac{1}{n+k}=\frac{1}{n}\sum_{k=1}^n\frac{1}{1+\frac{k}{n}}\longrightarrow\int_0^1\frac{\mathrm dx}{1+x}=\ln 2.
$$

> **补充说明**
>
> 分子分母同除以 $n$ 即可抽出步长 $\dfrac{1}{n}$ 与分点 $\dfrac{k}{n}$，识别出 $f(x)=\dfrac{1}{1+x}$ 在 $[0,1]$ 上的定积分。

### （5）$\displaystyle\lim_{x\to 0}\dfrac{\int_0^x tf(x^2-t^2)\,\mathrm dt}{x^4}$，其中 $f(x)$ 在 $x=0$ 的某邻域内连续，且 $f(0)=0$，$f'(0)=1$

**解答**

令 $u=x^2-t^2$，$\mathrm du=-2t\,\mathrm dt$，则

$$
\int_0^x tf(x^2-t^2)\,\mathrm dt=\frac{1}{2}\int_0^{x^2}f(u)\,\mathrm du.
$$

由洛必达法则，

$$
\lim_{x\to 0}\frac{\frac{1}{2}\int_0^{x^2}f(u)\,\mathrm du}{x^4}=\lim_{x\to 0}\frac{\frac{1}{2}f(x^2)\cdot 2x}{4x^3}=\lim_{x\to 0}\frac{f(x^2)}{4x^2}.
$$

由 $f(0)=0$，$f'(0)=1$，$f(x^2)\sim x^2$，故极限为 $\dfrac{1}{4}$。

> **补充说明**
>
> **为何先换元再洛必达**：被积函数内含有求导变量 $x$，不能直接套变上限求导；恰好外面有因子 $t$，令 $u=x^2-t^2$ 不仅把 $x$ 移到了积分上限，还把 $t\,\mathrm dt=-\dfrac{1}{2}\,\mathrm du$ 完整吸收（$t=0\Rightarrow u=x^2$，$t=x\Rightarrow u=0$，负号与上下限翻转相消）。
>
> **易错点**：题目只给了 $f$ 在 $0$ 点可导，并未假设 $f$ 在 $0$ 附近处处可导，因此化到 $\displaystyle\lim_{x\to 0}\dfrac{f(x^2)}{4x^2}$ 后应直接用导数定义 $\dfrac{f(x^2)-f(0)}{x^2-0}\to f'(0)=1$，不要再次套用洛必达法则。

## 第 9 题

<!-- homework-topic: 导数平方积分的下界 -->

设 $f(x)$ 在 $[0,1]$ 上有连续的导函数，且 $f(1)-f(0)=1$，证明

$$
\int_0^1\left[f'(x)\right]^2\,\mathrm dx\ge 1.
$$

**解答**

设 $f(x)$ 在 $[0,1]$ 上有连续导函数，且 $f(1)-f(0)=1$。由柯西–施瓦茨不等式，

$$
\left(\int_0^1 f'(x)\cdot 1\,\mathrm dx\right)^2\le\int_0^1\left[f'(x)\right]^2\,\mathrm dx\cdot\int_0^1 1^2\,\mathrm dx.
$$

左端为 $[f(1)-f(0)]^2=1$，右端第二项为 $1$，故

$$
1\le\int_0^1\left[f'(x)\right]^2\,\mathrm dx,
$$

即

$$
\int_0^1\left[f'(x)\right]^2\,\mathrm dx\ge 1.
$$

> **补充说明**
>
> **思路**：题设等价于给定一次积分 $\displaystyle\int_0^1 f'(x)\,\mathrm dx=1$，要求估计平方积分 $\displaystyle\int_0^1[f'(x)]^2\,\mathrm dx$ 的下界——这正是配常数函数 $1$ 用 Cauchy–Schwarz 不等式的标准情形（也可直接展开 $\displaystyle\int_0^1\bigl[f'(x)-1\bigr]^2\,\mathrm dx\ge 0$ 一步得到）。当且仅当 $f'(x)\equiv 1$，即 $f(x)=x+C$ 时等号成立。
>
> **易错点**：不能假定 $f'(x)\ge 0$ 逐点放缩，题目只约束积分值，$f'$ 在局部完全可以取负。

## 第 10 题

<!-- homework-topic: 变上限积分之商的单调性 -->

设 $f(x)\in C[0,+\infty)$，并且 $x\in[0,+\infty)$ 时，$f(x)>0$。证明：函数

$$
F(x)=\frac{\int_0^x tf(t)\,\mathrm dt}{\int_0^x f(t)\,\mathrm dt}
$$

在 $(0,+\infty)$ 内为单调增加的函数。

**解答**

设 $f(x)\in C[0,+\infty)$，且 $f(x)>0$。记

$$
F(x)=\frac{\int_0^x tf(t)\,\mathrm dt}{\int_0^x f(t)\,\mathrm dt},\qquad x>0.
$$

由商的求导法则，

$$
F'(x)=\frac{xf(x)\displaystyle\int_0^x f(t)\,\mathrm dt-f(x)\displaystyle\int_0^x tf(t)\,\mathrm dt}{\left(\displaystyle\int_0^x f(t)\,\mathrm dt\right)^2}.
$$

分子提取 $f(x)$：

$$
\text{分子}=f(x)\left[x\int_0^x f(t)\,\mathrm dt-\int_0^x tf(t)\,\mathrm dt\right]=f(x)\int_0^x(x-t)f(t)\,\mathrm dt.
$$

当 $x>0$、$t\in[0,x]$ 时，$x-t\ge 0$，又 $f(t)>0$，故

$$
\int_0^x(x-t)f(t)\,\mathrm dt>0,
$$

且 $f(x)>0$，分母为正，因此 $F'(x)>0$。所以 $F(x)$ 在 $(0,+\infty)$ 内单调增加。

> **补充说明**
>
> **关键手法与直觉**：分子表面上是两个变上限积分之差，提取公因子 $f(x)$ 后再把与 $t$ 无关的 $x$ 放回积分号内，合并成单一积分 $\displaystyle\int_0^x(x-t)f(t)\,\mathrm dt$，被积函数在 $[0,x)$ 上严格为正且连续，符号立判（物理上，$F(x)$ 正是密度为 $f(t)>0$ 的细杆 $[0,x]$ 的质心位置，右端不断加质量，质心自然严格右移）。
>
> **易错点**：分母严格为正依赖 $f$ 连续且恒正；对分子积分求导时，$\dfrac{\mathrm d}{\mathrm dx}\displaystyle\int_0^x tf(t)\,\mathrm dt=xf(x)$，不要误写成 $tf(t)$。

> **理解关键**　判断积分之商的导数符号时，先把端点值乘区间长度写成常函数的积分，就可以在同一区间比较被积函数。

## 总结

不定积分先看被积函数的结构：复合函数的导数痕迹用凑微分，含 $\sqrt[n]{x}$ 或 $\sqrt{x}$ 的混合根式取各根指数的最小公倍数换元，三角有理式可用半角代换。定积分换元必须同步换上下限，并检查换元是否可逆；分部积分把边界项与剩余积分分开写，代入上下限时尤其注意下限不为零。对称区间先利用奇偶性或 $x\mapsto a-x$ 的对称性；周期函数先拆出一个完整周期再处理剩余区间。反常积分先在有限截断上计算，再对每段分别取极限，只有各段都收敛才能相加。变限积分求导先辨认积分变量，若积分限或被积式含参变量，先换元把它化为标准形式。证明积分不等式或单调性时，构造差函数、求导并判断符号；使用积分中值定理或柯西不等式前核对连续与可积条件。
