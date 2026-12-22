---
slug: "30-homework-07"
title: "第 7 次作业（泰勒公式与不等式证明）"
summary: "第 7 次作业的原题与解析，以教师解答为主，保留不同思路的补充证明。"
updatedAt: "2026-12-22"
content_type: "reference"
group: "homework"
displayNumber: "07"
tags:
  - "数学分析"
sources:
  - kind: article
    title: "7.png"
    url: "https://drive.google.com/file/d/1VsHdPaAXp7rYKYb8ToT4xkHcGhbztNkx/view?usp=drivesdk"
  - kind: article
    title: "第7次作业解答.pdf（教师解答）"
    url: "https://drive.google.com/file/d/1snLnaaU6y-2z87jUT-tCuL288HoMZiLm/view?usp=drivesdk"
---

题面按原作业图片转录。每题先给出教师解答，不同思路的补充解法标为「另证」。

## 第 1 题

<!-- homework-topic: 写出 $\dfrac{1}{\sqrt{1+x}}$ 展开到 $x^4$ 的带 Peano 余项的 Maclaurin 公式 -->

写出 $\dfrac{1}{\sqrt{1+x}}$ 带 Peano 余项的 Maclaurin 展开式（展开到 $x^4$）。

> **教师解答**
>
> 利用二项式展开
>
> $$
> (1+x)^\lambda=\sum_{k=0}^{n}\binom{\lambda}{k}x^k+o(x^n),
> \qquad x\to0,
> $$
>
> 其中
>
> $$
> \binom{\lambda}{k}
> =
> \frac{\lambda(\lambda-1)\cdots(\lambda-k+1)}{k!}.
> $$
>
> 取 $\lambda=-\dfrac12$，逐项计算：
>
> $$
> \binom{-\frac{1}{2}}{1}=-\frac12,\qquad
> \binom{-\frac{1}{2}}{2}=\frac38,\qquad
> \binom{-\frac{1}{2}}{3}=-\frac{5}{16},\qquad
> \binom{-\frac{1}{2}}{4}=\frac{35}{128}.
> $$
>
> 所以
>
> $$
> \frac{1}{\sqrt{1+x}}
> =
> 1-\frac{x}{2}+\frac{3x^2}{8}-\frac{5x^3}{16}+\frac{35x^4}{128}+o(x^4),
> \qquad x\to0.
> $$
>
> 这是 $x\to0$ 时的局部展开，余项为 Peano 余项。

## 第 2 题

<!-- homework-topic: 把多项式 $P(x)=1+3x+5x^2-2x^3$ 按 $(x+1)$ 的乘幂展开 -->

按 $(x+1)$ 的乘幂展开多项式

$$
P(x)=1+3x+5x^2-2x^3.
$$

> **教师解答**
>
> 在 $x_0=-1$ 处用 Taylor 公式。先算各阶导数：
>
> $$
> P(-1)=5,\qquad P'(-1)=-13,\qquad P''(-1)=22,\qquad P'''(-1)=-12.
> $$
>
> 代入
>
> $$
> f(x)=f(x_0)+\frac{f'(x_0)}{1!}(x-x_0)+\cdots+
> \frac{f^{(n)}(x_0)}{n!}(x-x_0)^n+o\bigl((x-x_0)^n\bigr)
> $$
>
> 得
>
> $$
> P(x)=5-13(x+1)+11(x+1)^2-2(x+1)^3.
> $$
>
> 多项式展开是有限项，余项为零。
>
> 也可利用展开式的唯一性，直接改写：
>
> $$
> \begin{aligned}
> P(x)
> &=
> 1+3[(x+1)-1]+5[(x+1)-1]^2-2[(x+1)-1]^3\\
> &=
> 1+[3(x+1)-3]+[5(x+1)^2-10(x+1)+5]\\
> &\qquad
> -[2(x+1)^3-6(x+1)^2+6(x+1)-2]\\
> &=
> 5-13(x+1)+11(x+1)^2-2(x+1)^3.
> \end{aligned}
> $$

## 第 3 题

<!-- homework-topic: 求 $f(x)=xe^x$ 带 Lagrange 余项的 $n$ 阶 Maclaurin 公式 -->

求函数 $f(x)=xe^x$ 的 $n$ 阶 Maclaurin 公式，带 Lagrange 余项。

> **教师解答**
>
> 带 Lagrange 余项的 Maclaurin 公式为
>
> $$
> f(x)=f(0)+\frac{f'(0)}{1!}x+\cdots+\frac{f^{(n)}(0)}{n!}x^n
> +\frac{f^{(n+1)}(\theta x)}{(n+1)!}x^{n+1},
> \qquad 0<\theta<1.
> $$
>
> 用 Leibniz 公式求各阶导数：
>
> $$
> f^{(k)}(x)=(e^x)^{(k)}x+C_k^1(e^x)^{(k-1)}x'
> =e^x(x+k),\qquad k=0,1,2,\cdots
> $$
>
> （$k=0$ 时第二项取零）。所以
>
> $$
> f^{(k)}(0)=k,\qquad k=0,1,2,\cdots
> $$
>
> 因此
>
> $$
> xe^x
> =
> x+x^2+\frac12x^3+\cdots+\frac{1}{(n-1)!}x^n
> +\frac{e^{\theta x}(\theta x+n+1)}{(n+1)!}x^{n+1},
> \qquad 0<\theta<1.
> $$
>
> 也可用归纳法验证 $f^{(k)}(x)=(x+k)e^x$：$k=1$ 时 $f'(x)=(1+x)e^x$；若 $f^{(k)}(x)=(x+k)e^x$，则
>
> $$
> f^{(k+1)}(x)=e^x+(x+k)e^x=(x+k+1)e^x.
> $$
>
> 本题通常取 $n\ge1$；若 $n=0$，和式取空和，公式仍成立。

## 第 4 题

<!-- homework-topic: 用 Taylor 展开求三个极限 -->

求下列极限。

### (1) $\displaystyle\lim_{x\to0}\frac{e^{x^3}-1-x^3}{(\sin 2x)^6}$

> **教师解答**
>
> 分子中一次项 $x^3$ 已被减掉，展开后首个不消失的项是 $\dfrac{(x^3)^2}{2}$，为六阶；分母也是六阶，所以比较首个非零项。
>
> 由 $e^u=1+u+\dfrac{u^2}{2}+o(u^2)$，令 $u=x^3$：
>
> $$
> e^{x^3}-1-x^3=\frac{x^6}{2}+o(x^6).
> $$
>
> 又 $(\sin2x)^6\sim(2x)^6=64x^6$，所以
>
> $$
> \lim_{x\to0}\frac{e^{x^3}-1-x^3}{(\sin2x)^6}
> =
> \frac{\frac12}{64}
> =
> \frac{1}{128}.
> $$

### (2) $\displaystyle\lim_{x\to+\infty}\left(x+\frac12\right)\ln\left(1+\frac1x\right)$

> **教师解答**
>
> 当 $x\to+\infty$ 时，
>
> $$
> \ln\left(1+\frac1x\right)=\frac1x+o\left(\frac1x\right).
> $$
>
> 于是
>
> $$
> \begin{aligned}
> \left(x+\frac12\right)\ln\left(1+\frac1x\right)
> &=
> \left(x+\frac12\right)\left(\frac1x+o\left(\frac1x\right)\right)\\
> &=
> 1+\frac{1}{2x}+o(1)\\
> &\to1.
> \end{aligned}
> $$
>
> 所以极限为 $1$。

### (3) $\displaystyle\lim_{x\to0^+}\frac{e^x-1-x}{\sqrt{1-x}-\cos\sqrt{x}}$

> **教师解答**
>
> 分子：
>
> $$
> e^x-1-x
> =
> \left(1+x+\frac{x^2}{2}+o(x^2)\right)-1-x
> =
> \frac{x^2}{2}+o(x^2).
> $$
>
> 分母分别展开：
>
> $$
> \sqrt{1-x}=1-\frac{x}{2}-\frac{x^2}{8}+o(x^2),
> \qquad
> \cos\sqrt{x}=1-\frac{x}{2}+\frac{x^2}{24}+o(x^2).
> $$
>
> 相减得
>
> $$
> \sqrt{1-x}-\cos\sqrt{x}
> =
> \left(-\frac18-\frac1{24}\right)x^2+o(x^2)
> =
> -\frac{x^2}{6}+o(x^2).
> $$
>
> 所以
>
> $$
> \lim_{x\to0^+}\frac{e^x-1-x}{\sqrt{1-x}-\cos\sqrt{x}}
> =
> \frac{\frac12}{-\frac16}
> =
> -3.
> $$

## 第 5 题

<!-- homework-topic: 估计 $e^x$ 三阶近似在 $0<x\le\dfrac12$ 上的误差，并求误差小于 $0.01$ 的 $\sqrt e$ 近似值 -->

证明：当 $0<x\le\dfrac12$ 时，按公式

$$
e^x\approx1+x+\frac{x^2}{2}+\frac{x^3}{6}
$$

计算 $e^x$ 的近似值时，所产生的误差小于 $0.01$；并求 $\sqrt{e}$ 的近似值，使误差小于 $0.01$。

> **教师解答**
>
> 由 $e^x$ 带 Lagrange 余项的 Maclaurin 公式，
>
> $$
> e^x=\left(1+x+\frac{x^2}{2}+\frac{x^3}{6}\right)+\frac{e^\xi}{4!}x^4,
> \qquad 0<\xi<x.
> $$
>
> 记三阶近似后的余项为 $R(x)=\dfrac{e^\xi}{24}x^4$（教师解答按 $x$ 的幂次记作 $R_4$）。当 $0<x\le\dfrac12$ 时，
>
> $$
> 0<R(x)<\frac{e^{\frac{1}{2}}}{24}\cdot\frac{1}{16}
> <\frac{1}{12}\cdot\frac{1}{16}
> <0.01.
> $$
>
> 因此按该公式计算 $e^x$ 的误差小于 $0.01$。
>
> 取 $x=\dfrac12$，由同一公式
>
> $$
> \sqrt e=e^{\frac{1}{2}}
> \approx
> 1+\frac12+\frac18+\frac1{48}
> =
> \frac{79}{48}
> \approx1.646.
> $$
>
> 其真值为 $\sqrt e=1.64872127\cdots$，实际误差约为 $0.0029<0.01$。

> **补充说明**：上界放缩中 $\dfrac{e^{\frac{1}{2}}}{24}<\dfrac{1}{12}$ 用到了 $e<4\implies e^{\frac{1}{2}}<2$，从而 $\dfrac{e^{\frac{1}{2}}}{24}<\dfrac{2}{24}=\dfrac{1}{12}$，再乘 $\left(\dfrac12\right)^4=\dfrac{1}{16}$ 得 $\dfrac{1}{192}<0.01$，全程无需查 $e$ 的精确小数。

## 第 6 题

<!-- homework-topic: 证明 Landau 不等式 $M_1^2\le2M_0M_2$ -->

设 $f$ 在 $\mathbb R$ 上有二阶导数。如果

$$
M_k=\sup_{x\in\mathbb R}\left|f^{(k)}(x)\right|,\qquad k=0,1,2
$$

都为有限数，求证：

$$
M_1^2\le2M_0M_2.
$$

> **教师解答**
>
> 由带 Lagrange 余项的 Taylor 公式，对任意 $x\in\mathbb R$、$h>0$，存在 $\xi\in(x,x+h)$、$\eta\in(x-h,x)$，使得
>
> $$
> f(x+h)=f(x)+f'(x)h+\frac{f''(\xi)}{2}h^2,
> $$
>
> $$
> f(x-h)=f(x)-f'(x)h+\frac{f''(\eta)}{2}h^2.
> $$
>
> 两式相减：
>
> $$
> f(x+h)-f(x-h)
> =
> 2f'(x)h+\frac{f''(\xi)-f''(\eta)}{2}h^2.
> $$
>
> 所以
>
> $$
> f'(x)=\frac{f(x+h)-f(x-h)}{2h}
> -\frac{f''(\xi)-f''(\eta)}{4}h.
> $$
>
> 从而
>
> $$
> |f'(x)|\le\frac{2M_0}{2h}+\frac{2M_2}{4}h
> =\frac{M_0}{h}+\frac{M_2}{2}h,
> \qquad \forall x\in\mathbb R,\ \forall h>0.
> $$
>
> 于是
>
> $$
> M_1\le\min_{h>0}\left\{\frac{M_0}{h}+\frac{M_2}{2}h\right\}
> =
> 2\sqrt{\frac{M_0M_2}{2}}
> =
> \sqrt{2M_0M_2},
> $$
>
> 最小值在 $h=\sqrt{\dfrac{2M_0}{M_2}}$ 处取得。结论得证。
>
> 若 $M_0=0$ 或 $M_2=0$，可对 $h\to0^+$ 或 $h\to+\infty$ 取极限得到同样结论，无需单独讨论。

> **补充说明**：怎么想到同时在 $x+h$ 和 $x-h$ 两处展开再相减？目标是把 $|f'(x)|$ 用 $M_0$（控制 $f$）和 $M_2$（控制 $f''$）夹住，而不让未知的 $f(x)$ 留在不等式里。单侧展开会多出一项 $f(x)$，而对称展开后相减恰好消掉 $f(x)$、留下 $2f'(x)h$；步长 $h>0$ 可以任选，最后对 $\dfrac{M_0}{h}+\dfrac{M_2}{2}h$ 用基本不等式取最优 $h$ 即可。

## 第 7 题

<!-- homework-topic: 证明 Taylor 展开式中的 $\theta_h\to\dfrac{1}{n+1}\ (h\to0)$ -->

设 $f$ 在点 $x_0$ 有 $n+1$ 阶导数，且 $f^{(n+1)}(x_0)\ne0$。$f$ 在 $x_0$ 处的 Taylor 展开式为

$$
f(x_0+h)
=
f(x_0)+f'(x_0)h+\frac{f''(x_0)}{2!}h^2+\cdots+
\frac{f^{(n)}(x_0+\theta_h h)}{n!}h^n,
\qquad
\theta_h\in(0,1).
$$

求证：

$$
\lim_{h\to0}\theta_h=\frac{1}{n+1}.
$$

> **教师解答**
>
> 由带 Peano 余项的 Taylor 公式，
>
> $$
> f(x_0+h)=f(x_0)+f'(x_0)h+\cdots+\frac{f^{(n)}(x_0)}{n!}h^n
> +\frac{f^{(n+1)}(x_0)}{(n+1)!}h^{n+1}+o(h^{n+1}),
> \qquad h\to0.
> $$
>
> 与题设的 Lagrange 余项展开式对照，消去相同的低阶项：
>
> $$
> \frac{f^{(n)}(x_0+\theta_h h)}{n!}h^n
> =
> \frac{f^{(n)}(x_0)}{n!}h^n
> +\frac{f^{(n+1)}(x_0)}{(n+1)!}h^{n+1}+o(h^{n+1}).
> $$
>
> 两边除以 $h^n$，再乘以 $n!$：
>
> $$
> f^{(n)}(x_0+\theta_h h)-f^{(n)}(x_0)
> =
> \frac{f^{(n+1)}(x_0)}{n+1}h+o(h).
> $$
>
> 除以 $h$：
>
> $$
> \frac{f^{(n)}(x_0+\theta_h h)-f^{(n)}(x_0)}{h}
> =
> \frac{f^{(n+1)}(x_0)}{n+1}+o(1).
> $$
>
> 令 $h\to0$，得
>
> $$
> \lim_{h\to0}\frac{f^{(n)}(x_0+\theta_h h)-f^{(n)}(x_0)}{h}
> =
> \frac{f^{(n+1)}(x_0)}{n+1}.
> $$
>
> 另一方面，由 $f^{(n)}$ 在 $x_0$ 处可导的定义（$0<\theta_h<1$，故 $\theta_h h\to0$ 且 $\theta_h h\ne0$），
>
> $$
> \lim_{h\to0}\frac{f^{(n)}(x_0+\theta_h h)-f^{(n)}(x_0)}{\theta_h h}
> =
> f^{(n+1)}(x_0).
> $$
>
> 两式相除：
>
> $$
> \lim_{h\to0}\theta_h
> =
> \frac{\frac{f^{(n+1)}(x_0)}{n+1}}{f^{(n+1)}(x_0)}
> =
> \frac{1}{n+1}.
> $$
>
> 因为 $f^{(n+1)}(x_0)\ne0$，除法合法。结论得证。
>
> 注意：题设展开式是 $n-1$ 次 Taylor 多项式加上含 $f^{(n)}$ 的余项，不要与“展开到 $n+1$ 阶、余项用 $f^{(n+1)}$”的公式混淆。

> **补充说明**：思路关键是“把同一个 $f(x_0+h)$ 写两遍”：题设给了带 $n$ 阶 Lagrange 余项的写法，再补一份带 $n+1$ 阶 Peano 余项的写法，前 $n-1$ 阶完全相同，一相减就把 $\theta_h$ 孤立进了 $f^{(n)}(x_0+\theta_h h)-f^{(n)}(x_0)$，随后除以 $h$ 再与 $f^{(n)}$ 在 $x_0$ 处的导数定义比值相除，直接解出 $\theta_h\to\dfrac{1}{n+1}$。

## 第 8 题

<!-- homework-topic: 由 $f\left(\dfrac13\right)=1$ 与 $x=\dfrac13$ 处取极大值确定 $f(x)=axe^{bx}$ 的 $a,b$ -->

设 $f(x)=axe^{bx}$，试确定常数 $a,b$，使得 $f\left(\dfrac13\right)=1$，且函数在 $x=\dfrac13$ 处有极大值。

> **教师解答**
>
> 求导：
>
> $$
> f'(x)=ae^{bx}+axbe^{bx}=e^{bx}(a+abx).
> $$
>
> 由 $f\left(\dfrac13\right)=1$ 和 $f'\left(\dfrac13\right)=0$（可导函数在极值点处导数为零），
>
> $$
> \frac a3 e^{\frac{b}{3}}=1,
> \qquad
> e^{\frac{b}{3}}\left(a+\frac{ab}{3}\right)=0.
> $$
>
> 第一式给出 $a\ne0$，第二式给出 $1+\dfrac b3=0$，所以
>
> $$
> b=-3.
> $$
>
> 代回第一式：
>
> $$
> \frac a3 e^{-1}=1,
> \qquad
> a=3e.
> $$
>
> 检验：此时
>
> $$
> f'(x)=3e^{1-3x}(1-3x).
> $$
>
> 当 $x<\dfrac13$ 时 $f'(x)>0$，当 $x>\dfrac13$ 时 $f'(x)<0$，函数先增后减，所以 $x=\dfrac13$ 是极大值点，且 $f\left(\dfrac13\right)=1$。因此
>
> $$
> a=3e,\qquad b=-3.
> $$

## 第 9 题

<!-- homework-topic: 证明严格下凸函数在 $[a,b]$ 上的最大值只在端点取得，且切线在曲线下方 -->

设 $f(x)$ 在 $[a,b]$ 上连续，且为严格下凸函数，证明：

(1) 在 $[a,b]$ 上函数 $f(x)$ 只可能在端点处达到最大值；

(2) 若 $f(x)$ 可导，则曲线 $y=f(x)$ 上每点处的切线 $y=g(x)$ 均在曲线下方（$g\le f$）。

### (1)

> **教师解答**
>
> 题目没有假设 $f$ 可导，所以不能用二阶导数，只能用严格下凸的定义。
>
> 记 $h(x)=\alpha x+\beta$ 为连接 $(a,f(a))$ 与 $(b,f(b))$ 的弦。由严格下凸的定义，
>
> $$
> f(x)<h(x),\qquad x\in(a,b).
> $$
>
> 而 $h$ 在 $[a,b]$ 上的最大值只能是 $h(a)=f(a)$ 或 $h(b)=f(b)$，所以对任意 $x\in(a,b)$，
>
> $$
> f(x)<h(x)\le\max\{f(a),f(b)\}.
> $$
>
> 因此 $f$ 在 $[a,b]$ 上的最大值只可能在端点 $a$ 或 $b$ 处达到。

### (2)

> **教师解答**
>
> 设 $x_0\in(a,b)$，切线为
>
> $$
> g(x)=f(x_0)+f'(x_0)(x-x_0).
> $$
>
> 记 $k=f'(x_0)$。严格下凸函数有一个性质：从曲线上的点 $C=(x_0,f(x_0))$ 出发的割线斜率，随另一端点在曲线上向右移动而严格增大。这一性质可由下凸定义推出：对 $x_0<y<x_2$（严格下凸时不等号严格），
>
> $$
> \frac{f(y)-f(x_0)}{y-x_0}
> <
> \frac{f(x_2)-f(x_0)}{x_2-x_0};
> $$
>
> 令 $y\to x_0^+$ 即得 $k<k_{CB}$。因此
>
> $$
> k=\lim_{C'\to C}k_{CC'}<k_{CB},
> $$
>
> 其中 $C'$ 是曲线上 $C$ 右侧附近的点，$B=(x_2,f(x_2))$，$x_2>x_0$。也就是
>
> $$
> k<\frac{f(x_2)-f(x_0)}{x_2-x_0}.
> $$
>
> 两边乘以 $x_2-x_0>0$：
>
> $$
> k(x_2-x_0)<f(x_2)-f(x_0),
> $$
>
> 即
>
> $$
> g(x_2)-g(x_0)<f(x_2)-f(x_0),
> $$
>
> 所以 $g(x_2)<f(x_2)$。
>
> 同理，对 $x_1<x_0$，有
>
> $$
> k>\frac{f(x_0)-f(x_1)}{x_0-x_1}.
> $$
>
> 两边乘以 $x_0-x_1>0$：
>
> $$
> k(x_0-x_1)>f(x_0)-f(x_1),
> $$
>
> 即
>
> $$
> g(x_0)-g(x_1)>f(x_0)-f(x_1),
> $$
>
> 所以 $g(x_1)<f(x_1)$。
>
> 因此对任意 $x\ne x_0$，$g(x)<f(x)$；而 $g(x_0)=f(x_0)$。切线在曲线下方。
>
> 端点处的切线按单侧导数理解，结论仍成立。

> **补充说明**
>
> ![严格下凸函数的弦在曲线上方与切线在曲线下方几何图](/images/campus-mathematical-analysis/hw07-q09-convex-chord-tangent.svg)
>
> *读图说明：左图对比曲线与端弦 $h(x)$，不需可导性就能看出内点必严格小于端点较大值；右图从切点 $C(x_0,f(x_0))$ 看左割线斜率 $k_{AC}<k$、右割线斜率 $k_{CB}>k$，因此切线在左右两侧都被托在曲线下方。*

## 第 10 题

<!-- homework-topic: 证明六个不等式（含 $x>2\ln x$、$\cos x>1-\dfrac{x^2}{2}$ 与 Jensen 型不等式） -->

证明下列不等式。

### (1) $x>2\ln x\quad(x>0)$

> **教师解答**
>
> 令
>
> $$
> f(x)=x-2\ln x,\qquad x>0.
> $$
>
> 则
>
> $$
> f'(x)=1-\frac2x.
> $$
>
> 当 $0<x<2$ 时 $f'(x)<0$，当 $x>2$ 时 $f'(x)>0$，所以 $f$ 在 $x=2$ 处取得最小值：
>
> $$
> f(2)=2-2\ln2=2\ln\frac e2>0.
> $$
>
> 因此对任意 $x>0$，
>
> $$
> x-2\ln x\ge f(2)>0,
> $$
>
> 即 $x>2\ln x$。

### (2) $\cos x>1-\dfrac{x^2}{2}\quad(x\ne0)$

> **教师解答**
>
> 令
>
> $$
> f(x)=\cos x-1+\frac{x^2}{2}.
> $$
>
> 则
>
> $$
> f'(x)=-\sin x+x=x-\sin x.
> $$
>
> 当 $x>0$ 时，$\sin x<x$，所以 $f'(x)>0$，从而
>
> $$
> f(x)>f(0)=0,\qquad x>0.
> $$
>
> 又 $f$ 是偶函数，所以 $x<0$ 时同样有 $f(x)>0$。因此对 $x\ne0$，
>
> $$
> \cos x>1-\frac{x^2}{2}.
> $$

### (3) $x>\ln(1+x)>x-\dfrac{x^2}{2}\quad(x>0)$

> **教师解答**
>
> 令 $f(x)=\ln(1+x)-x$，$x>0$。则
>
> $$
> f'(x)=\frac{1}{1+x}-1<0,
> $$
>
> 所以 $f(x)<f(0)=0$，即
>
> $$
> x>\ln(1+x).
> $$
>
> 再令
>
> $$
> g(x)=\ln(1+x)-x+\frac{x^2}{2},\qquad x>0.
> $$
>
> 则
>
> $$
> g'(x)=\frac{1}{1+x}-1+x=\frac{x^2}{1+x}>0,
> $$
>
> 所以 $g(x)>g(0)=0$，即
>
> $$
> \ln(1+x)>x-\frac{x^2}{2}.
> $$
>
> 合起来：
>
> $$
> x>\ln(1+x)>x-\frac{x^2}{2},\qquad x>0.
> $$

> **另证（Taylor 余项）**
>
> 由 $\ln(1+x)$ 的 Lagrange 余项展开，存在 $\xi\in(0,x)$，使得
>
> $$
> \ln(1+x)=x-\frac{x^2}{2(1+\xi)^2}.
> $$
>
> 因为 $\dfrac{x^2}{2(1+\xi)^2}>0$，所以 $\ln(1+x)<x$。
>
> 再展开到二阶，存在 $\eta\in(0,x)$，使得
>
> $$
> \ln(1+x)=x-\frac{x^2}{2}+\frac{x^3}{3(1+\eta)^3}.
> $$
>
> 因为 $\dfrac{x^3}{3(1+\eta)^3}>0$，所以 $\ln(1+x)>x-\dfrac{x^2}{2}$。

### (4) $\ln(1+x)\ge\dfrac{\arctan x}{1+x}\quad(x\ge0)$

> **教师解答**
>
> 令
>
> $$
> f(x)=(1+x)\ln(1+x)-\arctan x,\qquad x\ge0.
> $$
>
> 则 $f(0)=0$，且
>
> $$
> f'(x)=1+\ln(1+x)-\frac{1}{1+x^2}.
> $$
>
> 在 $x>0$ 上，
>
> $$
> f''(x)=\frac{1}{1+x}+\frac{2x}{(1+x^2)^2}>0,
> $$
>
> 所以 $f'$ 严格增加；又 $f'(0)=0$，故 $f'(x)>0$（$x>0$）。于是 $f$ 在 $[0,+\infty)$ 上单调增加，
>
> $$
> f(x)\ge f(0)=0,\qquad x\ge0.
> $$
>
> 即
>
> $$
> (1+x)\ln(1+x)\ge\arctan x.
> $$
>
> 两边除以 $1+x>0$：
>
> $$
> \ln(1+x)\ge\frac{\arctan x}{1+x}.
> $$

### (5) $1+x^2\le2^x\quad(0\le x\le1)$（利用第 9 题结论）

> **教师解答**
>
> 令
>
> $$
> f(x)=1+x^2-2^x,\qquad 0\le x\le1.
> $$
>
> 则
>
> $$
> f'(x)=2x-2^x\ln2,
> \qquad
> f''(x)=2-2^x(\ln2)^2.
> $$
>
> 当 $0\le x\le1$ 时，$2^x\le2$，所以
>
> $$
> f''(x)\ge2-2(\ln2)^2=2\left(1-(\ln2)^2\right)>0.
> $$
>
> 因此 $f$ 在 $[0,1]$ 上严格下凸。由第 9 题 (1)，$f$ 的最大值只能在端点处达到。计算
>
> $$
> f(0)=1-1=0,\qquad f(1)=1+1-2=0,
> $$
>
> 所以
>
> $$
> f(x)\le0,\qquad 0\le x\le1,
> $$
>
> 即
>
> $$
> 1+x^2\le2^x.
> $$
>
> 等号在 $x=0$ 和 $x=1$ 处成立。

> **补充说明**：直接求 $f'(x)=2x-2^x\ln2=0$ 解不出显式驻点，而算二阶导 $f''(x)=2-2^x(\ln2)^2>0$ 却立即可知 $f$ 严格下凸。再配合端点 $f(0)=f(1)=0$ 和第 9 题 (1)，绕开求驻点直接得 $f(x)\le0$。
>
> ![用下凸性端点最大值证明 1 + x² ≤ 2ˣ（0 ≤ x ≤ 1）的对照图](/images/campus-mathematical-analysis/hw07-q10-5-convex-ineq.svg)
>
> *读图说明：左图显示 $y=2^x$ 与 $y=1+x^2$ 在 $0$ 和 $1$ 处相交、中间形成绿色夹层；右图绘出差函数 $f(x)=1+x^2-2^x$，凸弧两端钉在 $x$ 轴上，内部必然整体下垂为负。*

### (6) $x_1\ln x_1+x_2\ln x_2+x_3\ln x_3>-\ln3$

其中 $x_1>x_2>x_3>0$，$x_1+x_2+x_3=1$。

> **教师解答**
>
> 令
>
> $$
> f(x)=x\ln x,\qquad x>0.
> $$
>
> 则
>
> $$
> f'(x)=1+\ln x,
> \qquad
> f''(x)=\frac1x>0,
> $$
>
> 所以 $f$ 在 $(0,+\infty)$ 上严格下凸。取
>
> $$
> p_1=p_2=p_3=\frac13,
> $$
>
> 由 Jensen 不等式，
>
> $$
> \sum_{k=1}^{3}p_kf(x_k)
> \ge
> f\left(\sum_{k=1}^{3}p_kx_k\right).
> $$
>
> 即
>
> $$
> \frac{x_1\ln x_1+x_2\ln x_2+x_3\ln x_3}{3}
> \ge
> \frac{x_1+x_2+x_3}{3}\ln\frac{x_1+x_2+x_3}{3}
> =
> \frac13\ln\frac13.
> $$
>
> 整理得
>
> $$
> x_1\ln x_1+x_2\ln x_2+x_3\ln x_3\ge-\ln3.
> $$
>
> 等号成立当且仅当 $x_1=x_2=x_3$。但题设 $x_1>x_2>x_3$，三者不全相等，所以等号不能成立。因此
>
> $$
> x_1\ln x_1+x_2\ln x_2+x_3\ln x_3>-\ln3.
> $$

## 第 11 题

<!-- homework-topic: 作出 $y=\dfrac{x^2}{1+x}$ 的图形并写出全部特征 -->

画出函数

$$
y=\frac{x^2}{1+x}
$$

的图形（需体现函数各特征要素）。

> **教师解答**
>
> 先改写：
>
> $$
> y=\frac{x^2}{1+x}=x-1+\frac{1}{x+1}.
> $$
>
> 所以
>
> $$
> y'=1-\frac{1}{(x+1)^2}=\frac{x(x+2)}{(x+1)^2},
> \qquad
> y''=\frac{2}{(x+1)^3}.
> $$
>
> 间断点 $x=-1$；驻点 $x=-2$ 和 $x=0$。列表：
>
> | $x$ | $(-\infty,-2)$ | $-2$ | $(-2,-1)$ | $-1$ | $(-1,0)$ | $0$ | $(0,+\infty)$ |
> |---|---|---|---|---|---|---|---|
> | $y'$ | $+$ | $0$ | $-$ | 不存在 | $-$ | $0$ | $+$ |
> | $y''$ | $-$ | $-$ | $-$ | 不存在 | $+$ | $+$ | $+$ |
> | $y$ | ↗，上凸 | 极大值 $-4$ | ↘，上凸 | $\pm\infty$ | ↘，下凸 | 极小值 $0$ | ↗，下凸 |
>
> 函数值：
>
> $$
> y(-2)=\frac{4}{-1}=-4,\qquad y(0)=0.
> $$
>
> 渐近线：$x=-1$（垂直），$y=x-1$（斜）。当 $x\to-1^+$ 时 $y\to+\infty$，当 $x\to-1^-$ 时 $y\to-\infty$；当 $x\to\pm\infty$ 时 $y-(x-1)=\dfrac{1}{x+1}\to0$。
>
> 作图要点：
>
> - 左支（$x<-1$）：从 $x\to-\infty$ 时的 $y\to-\infty$ 上升，在 $(-2,-4)$ 处达到极大，再下降，当 $x\to-1^-$ 时趋于 $-\infty$。
> - 右支（$x>-1$）：当 $x\to-1^+$ 时从 $+\infty$ 下降，经过 $(0,0)$ 处达到极小，再上升，当 $x\to+\infty$ 时从上方逼近斜渐近线 $y=x-1$。

> **补充说明**
>
> ![函数 y = x²/(1 + x) 的渐近线、极值点与凹凸分区完整图像](/images/campus-mathematical-analysis/hw07-q11-rational-curve.svg)
>
> *读图说明：铅直渐近线 $x=-1$ 将图像分成互不相连的左右两支——左支上凸且极大值在 $(-2,-4)$，右支下凸且极小值在 $(0,0)$；曲线与斜渐近线 $y=x-1$ 的差值 $\dfrac{1}{x+1}$ 决定了左支恒在渐近线下方、右支恒在上方。*

## 第 12 题

<!-- homework-topic: 求两光源连线上照度最小的点 -->

设有光强度为 $a$ 与 $b$ 的两个光源，它们之间的距离是 $d$。假定照度与光强度成正比而与距离的平方成反比。试问在两光源的连接线上什么地方其光的照度最小？

> **教师解答**
>
> 设该点距光源 $a$ 为 $x$，距光源 $b$ 为 $d-x$，$0<x<d$。照度（略去公共比例常数）为
>
> $$
> f(x)=\frac{a}{x^2}+\frac{b}{(d-x)^2},\qquad 0<x<d.
> $$
>
> 当 $x\to0^+$ 或 $x\to d^-$ 时，$f(x)\to+\infty$，所以最小值在 $(0,d)$ 内取得；又 $f$ 在 $(0,d)$ 内可导，最小值点必为驻点。
>
> 求导：
>
> $$
> f'(x)=-\frac{2a}{x^3}+\frac{2b}{(d-x)^3}.
> $$
>
> 令 $f'(x)=0$：
>
> $$
> \frac{a}{x^3}=\frac{b}{(d-x)^3}
> \quad\Longrightarrow\quad
> \frac{\sqrt[3]{a}}{x}=\frac{\sqrt[3]{b}}{d-x}.
> $$
>
> 记公共值为 $k$，则 $\sqrt[3]{a}=kx$，$\sqrt[3]{b}=k(d-x)$，相加得
>
> $$
> k=\frac{\sqrt[3]{a}+\sqrt[3]{b}}{d}.
> $$
>
> 所以
>
> $$
> x=\frac{\sqrt[3]{a}}{k}
> =
> \frac{\sqrt[3]{a}}{\sqrt[3]{a}+\sqrt[3]{b}}d.
> $$
>
> 在此处照度最小。
>
> 若把“连接线”理解为整条直线，则远处照度趋于 $0$，不存在最小值；本题按两光源之间的线段理解。

## 第 13 题

<!-- homework-topic: 求 $y$ 轴上点 $(0,b)$ 到抛物线 $x^2=4y$ 的最短距离 -->

求由 $y$ 轴上的一个给定点 $(0,b)$ 到抛物线 $x^2=4y$ 上的点的最短距离。

> **教师解答**
>
> 抛物线上的点可写成 $\left(x,\dfrac{x^2}{4}\right)$。它到 $(0,b)$ 的距离平方为
>
> $$
> d^2=f(x)=x^2+\left(\frac{x^2}{4}-b\right)^2,\qquad x\in\mathbb R.
> $$
>
> 因为 $f$ 连续可导，且 $f(x)\to+\infty$（$|x|\to\infty$），所以最小值能取到，且只能在驻点取得。求导：
>
> $$
> f'(x)=2x+x\left(\frac{x^2}{4}-b\right)
> =\frac14x(x^2-4b+8).
> $$
>
> 令 $f'(x)=0$，得
>
> $$
> x=0,\qquad x^2=4b-8.
> $$
>
> **情形 1：$b\le2$。** 此时 $4b-8\le0$，只有驻点 $x=0$。最小值在 $x=0$ 处取得：
>
> $$
> d^2=f(0)=b^2,\qquad d=|b|.
> $$
>
> **情形 2：$b>2$。** 此时还有驻点 $x=\pm2\sqrt{b-2}$。计算
>
> $$
> f(0)=b^2,\qquad
> f\left(\pm2\sqrt{b-2}\right)=4b-4.
> $$
>
> 因为 $b>2$ 时
>
> $$
> b^2-(4b-4)=(b-2)^2>0,
> $$
>
> 所以最小值在 $x=\pm2\sqrt{b-2}$ 处取得：
>
> $$
> d=\sqrt{4b-4}=2\sqrt{b-1}.
> $$
>
> 综上，
>
> $$
> d_{\min}=
> \begin{cases}
> |b|, & b\le2,\\
> 2\sqrt{b-1}, & b>2.
> \end{cases}
> $$
>
> 教师原解答在两种情形的文字结论中均写作“最短距离为 $b$”：第一种情形应为 $|b|$，第二种情形应为 $2\sqrt{b-1}$；最终的分段结论是正确的。

> **另证（换元与二次函数）**
>
> 距离平方中只出现 $x^2$，令 $t=x^2\ge0$，配方得
>
> $$
> d^2=\frac{\bigl(t-4(b-2)\bigr)^2}{16}+4(b-1).
> $$
>
> 当 $b\le2$ 时，顶点在 $t\le0$ 处，取可行区间中离顶点最近的 $t=0$，得 $d=|b|$。当 $b>2$ 时，顶点 $t=4(b-2)$ 可取，得 $d=2\sqrt{b-1}$。

> **补充说明**：为什么分类界线恰好出现在 $b=2$？从几何上看，抛物线 $y=\dfrac{x^2}{4}$ 在顶点 $(0,0)$ 处的二阶导为 $y''(0)=\dfrac12$，曲率半径恰为 $R=\dfrac{1}{y''(0)}=2$。以 $(0,b)$ 为圆心向外扩大圆时，$b\le2$ 时圆总先在顶点处相切；一旦 $b>2$，过顶点的圆曲率比抛物线小、会切穿抛物线，因此最短距离点分岔到左右对称两翼。
>
> ![点 (0, b) 到抛物线 x² = 4y 最短距离在 b = 2 处的临界分岔图](/images/campus-mathematical-analysis/hw07-q13-parabola-shortest-dist.svg)
>
> *读图说明：左图取 $b=1.5\le2$，最小圆仅触及顶点 $(0,0)$；右图取 $b=3.5>2$，最小圆对称切于两侧绿点 $\bigl(\pm2\sqrt{b-2},\,b-2\bigr)$，半径 $2\sqrt{b-1}$ 严格小于到顶点的距离 $b$。*


## 第 14 题

<!-- homework-topic: 证明 $|\sin b-\sin a|\le|b-a|$ 与对数平均不等式 -->

证明不等式：

### (1) $|\sin b-\sin a|\le|b-a|$

> **教师解答**
>
> 若 $a=b$，不等式显然成立。以下设 $a\ne b$。
>
> 由 Lagrange 中值定理，存在 $\xi$ 介于 $a,b$ 之间，使得
>
> $$
> \sin b-\sin a=\cos\xi\,(b-a).
> $$
>
> 取绝对值：
>
> $$
> |\sin b-\sin a|
> =
> |\cos\xi|\,|b-a|
> \le
> |b-a|.
> $$

### (2) $\dfrac{a-b}{a}<\ln\dfrac ab<\dfrac{a-b}{b}\quad(a>b>0)$

> **教师解答**
>
> 由 Lagrange 中值定理，存在 $\xi$ 满足 $a>\xi>b>0$，使得
>
> $$
> \ln\frac ab=\ln a-\ln b=\frac{1}{\xi}(a-b).
> $$
>
> 因为 $a>\xi>b>0$，所以
>
> $$
> \frac1a<\frac1\xi<\frac1b.
> $$
>
> 又 $a-b>0$，三边同乘 $a-b$：
>
> $$
> \frac{a-b}{a}<\frac{a-b}{\xi}<\frac{a-b}{b}.
> $$
>
> 即
>
> $$
> \frac{a-b}{a}<\ln\frac ab<\frac{a-b}{b}.
> $$

## 第 15 题

<!-- homework-topic: 证明非线性函数 $f$（$f(0)=0,f(1)=1$）在 $(0,1)$ 内有 $f'(\xi)>1$ -->

设函数 $f(x)\in C[0,1]$，在 $(0,1)$ 内可导，且 $f(0)=0$，$f(1)=1$。又设 $f(x)$ 是 $x$ 的非线性函数。求证：在 $(0,1)$ 内至少存在一点 $\xi$，使得 $f'(\xi)>1$。

> **教师解答**
>
> 因为 $f(x)$ 是 $x$ 的非线性函数，所以存在 $x_0\in(0,1)$，使得
>
> $$
> f(x_0)\ne x_0.
> $$
>
> 分两种情况。
>
> **情形 1：$f(x_0)>x_0$。** 在 $[0,x_0]$ 上用 Lagrange 中值定理，存在 $\xi\in(0,x_0)$，使得
>
> $$
> f'(\xi)=\frac{f(x_0)-f(0)}{x_0-0}
> =\frac{f(x_0)}{x_0}>1.
> $$
>
> **情形 2：$f(x_0)<x_0$。** 在 $[x_0,1]$ 上用 Lagrange 中值定理，存在 $\xi\in(x_0,1)$，使得
>
> $$
> f'(\xi)=\frac{f(1)-f(x_0)}{1-x_0}
> =\frac{1-f(x_0)}{1-x_0}>1.
> $$
>
> 结论得证。

> **另证（反证法）**
>
> 假设对任意 $x\in(0,1)$，都有 $f'(x)\le1$。令
>
> $$
> g(x)=f(x)-x,\qquad 0\le x\le1.
> $$
>
> 则 $g$ 在 $[0,1]$ 上连续，在 $(0,1)$ 内可导，且
>
> $$
> g(0)=0,\qquad g(1)=0,\qquad g'(x)=f'(x)-1\le0.
> $$
>
> 所以 $g$ 在 $[0,1]$ 上单调不增。由 $g(0)=0$ 得 $g(x)\le0$；又由 $g(1)=0$ 和单调不增得 $g(x)\ge g(1)=0$。于是 $g(x)=0$，即 $f(x)=x$，与 $f$ 是非线性函数矛盾。因此必存在 $\xi\in(0,1)$，使 $f'(\xi)>1$。

> **补充说明**
>
> ![非线性函数过 (0, 0) 与 (1, 1) 必有斜率大于 1 的切线示意图](/images/campus-mathematical-analysis/hw07-q15-nonlinear-slope.svg)
>
> *读图说明：曲线只要不与对角线 $y=x$ 重合，就必存在偏离点 $x_0$；偏在上方（左图）则前半段 $[0,x_0]$ 的红弦斜率 $>1$，偏在下方（右图）则后半段 $[x_0,1]$ 的红弦斜率 $>1$，拉格朗日中值定理立刻给出平行的金色切线。*
