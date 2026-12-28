---
slug: "43-chapter-02-exercises"
title: "第二章总习题（极限与连续）"
summary: "《工科数学分析（上）》第二章《总习题（2）》全 25 题的原题、教材答案提示与逐题补充解答，涵盖数列与函数极限、精确定义证明、无穷小阶数、渐近线、连续性与间断点分类及介值定理应用。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "总习题二"
tags:
  - "数学分析"
sources:
  - kind: article
    title: "第二章总习题原图（第 85–88 页）"
    url: "https://drive.google.com/drive/folders/1KPyL9r9PT7_7dX3N7ztFgDvxYTptC98Z"
---

> 本篇整理教材《工科数学分析（上）》第二章「极限与连续」的《总习题（2）》（原书第 85–88 页），共 25 题。书后「答案与提示」合并保留在对应小题的补充解答中；凡书后答案隐含默认条件（如第 4 题（3）、第 4 题（12）、第 16 题、第 25 题（1）），均在解答中注明。

## 第 1 题

<!-- homework-topic: 选择题：无界性、渐近线与单侧极限 -->

选择题（正确答案只有一个）：

**（1）** 函数 $f(x)=x\sin x$（　）.

- （A）当 $x\to\infty$ 时为无穷大
- （B）在 $(-\infty,+\infty)$ 内有界
- （C）在 $(-\infty,+\infty)$ 内无界
- （D）在 $x\to\infty$ 时有有限极限

> **补充解答**
>
> **教材答案**：（C）。
>
> **思路**：把「无界」与「无穷大」区分开——无界只需要存在一列点让 $|f(x)|$ 任意大，无穷大则要求 $x$ 充分大时**所有**点的 $|f(x)|$ 都一齐趋于 $+\infty$。$x\sin x$ 既有因子 $x$ 放大振幅，又有周期零点把函数值不断拉回 $0$，因此是典型的「无界但非无穷大」反例。
>
> - 取点列 $x_k=2k\pi+\dfrac{\pi}{2}\ (k=1,2,\cdots)$，则 $f(x_k)=2k\pi+\dfrac{\pi}{2}\to+\infty$，说明 $f(x)$ 在 $(-\infty,+\infty)$ 内无界。故（C）正确，（B）（D）均错。
> - 取点列 $x'_k=k\pi\ (k=1,2,\cdots)$，则 $x'_k\to+\infty$ 但 $f(x'_k)=0\not\to\infty$，说明当 $x\to\infty$ 时 $f(x)$ 不是无穷大。故（A）错。

> **易错点**：「无界」只需存在无穷大子列，「无穷大」要求任意趋于无穷的点列都让函数趋于无穷；二者不可混用。

**（2）** 曲线 $y=\dfrac{1+e^{-x^2}}{1-e^{-x^2}}$（　）.

- （A）没有渐近线
- （B）仅有水平渐近线
- （C）仅有垂直渐近线
- （D）既有水平渐近线又有垂直渐近线

> **补充解答**
>
> **教材答案**：（D）。
>
> **思路**：找水平渐近线看 $x\to\pm\infty$ 的极限，找垂直渐近线看分母为零处 $1-e^{-x^2}=0$（即 $x=0$）的单侧或双侧极限是否为无穷大。
>
> - 当 $x\to\infty$ 时，$e^{-x^2}\to 0$，于是
>
> $$
> \lim_{x\to\infty}\frac{1+e^{-x^2}}{1-e^{-x^2}}=\frac{1+0}{1-0}=1,
> $$
>
> 故曲线有水平渐近线 $y=1$。
> - 当 $x\to 0$ 时，$e^{-x^2}\to 1^-$，分子 $1+e^{-x^2}\to 2$，分母 $1-e^{-x^2}\to 0^+$，于是
>
> $$
> \lim_{x\to 0}\frac{1+e^{-x^2}}{1-e^{-x^2}}=+\infty,
> $$
>
> 故曲线有垂直渐近线 $x=0$。
>
> 综上，选（D）。

> **易错点**：因为指数是 $-x^2$ 而非 $-x$，无论 $x\to+\infty$ 还是 $x\to-\infty$ 都有 $e^{-x^2}\to 0$，不要把 $x\to-\infty$ 误判为 $e^{+\infty}$。

**（3）** 当 $x\to 1$ 时，函数 $f(x)=\dfrac{x^2-1}{x-1}e^{\frac{1}{x-1}}$ 的极限（　）.

- （A）等于 $2$
- （B）等于 $0$
- （C）为 $\infty$
- （D）不存在但不为 $\infty$

> **补充解答**
>
> **教材答案**：（D）。
>
> **思路**：看到形如 $e^{\frac{1}{x-1}}$ 的因子，当 $x\to 1$ 时指数 $\dfrac{1}{x-1}$ 在左右两侧分别趋于 $+\infty$ 与 $-\infty$，必须拆成左右极限分别求。
>
> 当 $x\neq 1$ 时，$\dfrac{x^2-1}{x-1}=x+1\to 2$。分别求两侧极限：
>
> $$
> \lim_{x\to 1^+}f(x)=\lim_{x\to 1^+}(x+1)e^{\frac{1}{x-1}}=2\cdot(+\infty)=+\infty,
> $$
>
> $$
> \lim_{x\to 1^-}f(x)=\lim_{x\to 1^-}(x+1)e^{\frac{1}{x-1}}=2\cdot 0=0.
> $$
>
> 因为右极限为 $+\infty$、左极限为 $0$，双侧极限不存在；又因左侧极限有限，不满足双侧 $|f(x)|\to+\infty$，故极限也不是 $\infty$。选（D）。

> **易错点**：$\lim\limits_{x\to 1}f(x)=\infty$ 要求左右两侧 $|f(x)|$ **同时**趋于 $+\infty$；只有一侧趋于无穷、另一侧趋于 $0$ 时，不能选（C）。

**（4）** 曲线 $y=e^{\frac{1}{x^2}}\arctan\dfrac{x^2+x+1}{(x-1)(x+2)}$ 的渐近线有（　）条.

- （A）$1$
- （B）$2$
- （C）$3$
- （D）$4$

> **补充解答**
>
> **教材答案**：（B）。
>
> **思路**：分母 $(x-1)(x+2)$ 与指数分母 $x^2$ 给出三个无定义点 $x=0,1,-2$，但**无定义点不一定是垂直渐近线**——外层的 $\arctan$ 始终有界于 $\left(-\dfrac{\pi}{2},\dfrac{\pi}{2}\right)$，它会把 $x=1$ 和 $x=-2$ 处的分式无穷大「拦截」成有限跳跃。因此必须逐点核验极限。
>
> 1. **水平与斜渐近线**：当 $x\to\infty$（含 $+\infty$ 与 $-\infty$）时，$e^{\frac{1}{x^2}}\to e^0=1$，且
>
> $$
> \lim_{x\to\infty}\frac{x^2+x+1}{(x-1)(x+2)}
> =\lim_{x\to\infty}\frac{1+\frac{1}{x}+\frac{1}{x^2}}{\left(1-\frac{1}{x}\right)\left(1+\frac{2}{x}\right)}=1.
> $$
>
> 因此
>
> $$
> \lim_{x\to\infty}y=1\cdot\arctan 1=\frac{\pi}{4},
> $$
>
> 曲线在 $x\to+\infty$ 和 $x\to-\infty$ 方向有同一条水平渐近线 $y=\dfrac{\pi}{4}$（从而无斜渐近线）。
>
> 2. **垂直渐近线**：逐一检查三个无定义点：
>    - $x=0$：当 $x\to 0$ 时，$e^{\frac{1}{x^2}}\to+\infty$，而 $\dfrac{x^2+x+1}{(x-1)(x+2)}\to-\dfrac{1}{2}$，故 $\arctan\dfrac{x^2+x+1}{(x-1)(x+2)}\to-\arctan\dfrac{1}{2}<0$。于是 $\lim\limits_{x\to 0}y=-\infty$，$x=0$ 是垂直渐近线。
>    - $x=1$：当 $x\to 1^\pm$ 时，分式趋于 $\pm\infty$，$\arctan(\cdots)\to\pm\dfrac{\pi}{2}$，而 $e^{\frac{1}{x^2}}\to e$，故
>
>      $$
>      \lim_{x\to 1^\pm}y=\pm\frac{\pi e}{2},
>      $$
>
>      两侧极限均有限，$x=1$ 是跳跃间断点，不是垂直渐近线。
>    - $x=-2$：当 $x\to(-2)^\pm$ 时，分子 $x^2+x+1\to 3>0$，分母 $(x-1)(x+2)\to 0^\mp$，故分式趋于 $\mp\infty$，于是
>
>      $$
>      \lim_{x\to(-2)^\pm}y=\mp\frac{\pi}{2}e^{\frac{1}{4}},
>      $$
>
>      两侧极限均有限，$x=-2$ 也不是垂直渐近线。
>
> 综上，曲线仅有 $y=\dfrac{\pi}{4}$ 和 $x=0$ 两条渐近线，选（B）。

![第 1 题（4）曲线渐近线与有限跳跃对比图：x = 0 为垂直渐近线，y = π/4 为水平渐近线，x = −2 与 x = 1 仅为有限跳跃](/images/campus-mathematical-analysis/rev02-q01-4-asymptotes.svg)

*读图说明：曲线仅在 $x=0$ 处沿红色虚线跌向 $-\infty$、在两端贴近金色虚线 $y=\dfrac{\pi}{4}$；在 $x=-2$ 和 $x=1$ 处虽然分式无界，但被 $\arctan$ 拦成了空心圆点标出的有限跳跃。*

> **理解关键**：判断垂直渐近线的顺序是「找无定义点 → 算该点处的极限 → 看是否至少一侧趋于无穷大」。三个候选点里，只有 $x=0$ 处指数因子 $e^{\frac{1}{x^2}}\to+\infty$ 把整个函数推向 $-\infty$；$x=1$ 和 $x=-2$ 处的分式虽然无界，但被 $\arctan$ 限制在有限范围内，再乘上有限的 $e^{\frac{1}{x^2}}$ 后只是跳跃，不是垂直渐近线。

> **易错点**：见到分母为零就默认有垂直渐近线是最常见的失分原因；遇到 $\arctan$、$\sin$、$e^{-\frac{1}{x^2}}$ 这类有界外层函数时，一定要算清实际极限是否为 $\infty$。

## 第 2 题

<!-- homework-topic: 极限精确定义（ε-N 与 ε-δ 语言）的逐项辨析 -->

在极限 $\lim\limits_{n\to\infty}x_n=a$ 或 $\lim\limits_{x\to x_0}f(x)=A$ 的精确定义中，

**（1）** 先有 $\varepsilon(>0)$，还是先有 $N$（或 $\delta$）？

> **补充解答**
>
> **先有 $\varepsilon(>0)$，后有 $N$（或 $\delta$）**。
>
> 精确定义的量词顺序是「$\forall\varepsilon>0,\ \exists N$（或 $\delta>0$）」。这里的 $\varepsilon$ 是外界预先提出的误差容限，$N$（或 $\delta$）是针对这个给定的 $\varepsilon$ 找出的对应阈值，因此 $N$（或 $\delta$）一般依赖于 $\varepsilon$。

> **易错点**：如果颠倒量词顺序，写成「$\exists\delta>0,\ \forall\varepsilon>0$」，就变成函数在某个固定去心邻域内恒等于 $A$，与极限定义完全不同。

**（2）** 为什么 $\varepsilon$ 要任意给定？

> **补充解答**
>
> 因为极限刻画的是数列项 $x_n$（或函数值 $f(x)$）可以**任意接近** $a$（或 $A$）。
>
> 如果只对某个固定的正数 $\varepsilon_0$ 成立，仅能保证 $|x_n-a|<\varepsilon_0$，距离可能一直停在 $\dfrac{\varepsilon_0}{2}$ 而永不趋于 $0$；只有对**任意**正数 $\varepsilon$（无论多小）都能做到误差小于 $\varepsilon$，才把距离「压到零」。

**（3）** 对于给定的 $\varepsilon$，对应的 $N$（或 $\delta$）是否唯一？

> **补充解答**
>
> **不唯一**。
>
> - 对数列极限，若 $N$ 满足「$n>N\implies|x_n-a|<\varepsilon$」，则任意更大的 $N'>N$ 同样满足条件。
> - 对函数极限，若 $\delta>0$ 满足「$0<|x-x_0|<\delta\implies|f(x)-A|<\varepsilon$」，则任意更小的 $0<\delta'<\delta$ 同样满足条件。
>
> 因此证明极限时只需要**构造出一个**合法的 $N$（或 $\delta$），不必追求最小的 $N$ 或最大的 $\delta$，允许对 $|x_n-a|$ 或 $|f(x)-A|$ 进行适当放大。

**（4）** 当 $\varepsilon$ 减小时，$N$（或 $\delta$）一般会怎样变化？

> **补充解答**
>
> 当 $\varepsilon$ 减小时，误差要求更严格，因此 **$N$ 一般会增大（或保持不变），$\delta$ 一般会减小（或保持不变）**。
>
> 之所以说「一般」：一方面，常数列或常函数无论 $\varepsilon$ 多小都可取同一个 $N$ 或 $\delta$；另一方面，因为 $N$ 与 $\delta$ 不唯一，理论上也可以在 $\varepsilon$ 较大时就提前取一个过大的 $N$ 或过小的 $\delta$。但从「最小可行 $N$」与「最大可行 $\delta$」来看，随 $\varepsilon$ 减小必然分别单调不减与单调不增。

**（5）** $0<|x-x_0|<\delta$ 中为什么要取绝对值？不取绝对值可以吗？不取绝对值表示什么意思？只写 $|x-x_0|<\delta$ 可以吗？$|x-x_0|>0$ 表示什么意思？

> **补充解答**
>
> 按题中五个小问依次回答：
>
> 1. **为什么要取绝对值**：$|x-x_0|<\delta$ 等价于 $x_0-\delta<x<x_0+\delta$，表示 $x$ 从 $x_0$ 的**左右两侧**同时接近 $x_0$（对称邻域）。
> 2. **不取绝对值可以吗**：在双侧极限定义中**不可以**。
> 3. **不取绝对值表示什么意思**：写成 $0<x-x_0<\delta$（即 $x_0<x<x_0+\delta$）只限制 $x$ 从**右侧**趋近 $x_0$，对应右极限 $\lim\limits_{x\to x_0^+}f(x)$；写成 $0<x_0-x<\delta$（即 $x_0-\delta<x<x_0$）只限制从**左侧**趋近 $x_0$，对应左极限 $\lim\limits_{x\to x_0^-}f(x)$。
> 4. **只写 $|x-x_0|<\delta$ 可以吗**：**不可以**。去掉 $0<$ 会把 $x=x_0$ 包含进去，迫使 $|f(x_0)-A|<\varepsilon$ 对一切 $\varepsilon>0$ 成立，即强行要求 $f(x_0)$ 有定义且 $f(x_0)=A$，这就变成「连续」而非「极限」的定义。
> 5. **$|x-x_0|>0$ 表示什么意思**：等价于 $x\neq x_0$，即把中心点 $x_0$ 挖掉（去心邻域），说明极限只考察 $x$ 在 $x_0$ 附近的变化趋势，不涉及 $x=x_0$ 处的取值。

**（6）** $f(x_0)\neq A$，或 $f(x_0)$ 没有意义，对 $\lim\limits_{x\to x_0}f(x)=A$ 有无影响？为什么？

> **补充解答**
>
> **没有影响**。
>
> 因为定义的前提条件是 $0<|x-x_0|<\delta$，始终限定 $x\neq x_0$，检验 $|f(x)-A|<\varepsilon$ 时根本用不到 $x=x_0$ 处的函数值 $f(x_0)$。因此只要 $f(x)$ 在 $x_0$ 的某个去心邻域内有定义且满足 $\varepsilon$-$\delta$ 条件，无论 $f(x_0)\neq A$ 还是 $f(x_0)$ 无定义，都不影响 $\lim\limits_{x\to x_0}f(x)=A$ 成立。

**（7）** 定义中的两个不等式表示什么意思？

> **补充解答**
>
> 两个不等式分别刻画「自变量的趋近范围（前提）」与「函数值或数列项的误差范围（结论）」：
>
> - **数列极限中**：$n>N$ 表示下标充分大（从某一项往后的全部无穷多项）；$|x_n-a|<\varepsilon$ 表示 $x_n$ 与 $a$ 的距离小于给定正数 $\varepsilon$，即 $x_n$ 全部落入开区间 $(a-\varepsilon,a+\varepsilon)$ 内。
> - **函数极限中**：$0<|x-x_0|<\delta$ 表示 $x$ 位于 $x_0$ 的去心 $\delta$-邻域 $(x_0-\delta,x_0)\cup(x_0,x_0+\delta)$ 内（与 $x_0$ 充分接近但不等于 $x_0$）；$|f(x)-A|<\varepsilon$ 表示对应的函数值 $f(x)$ 与 $A$ 的距离小于 $\varepsilon$，即全部落入开区间 $(A-\varepsilon,A+\varepsilon)$ 内。

## 第 3 题

<!-- homework-topic: 用 ε-δ 定义证明 f²(x) 与 √f(x) 的极限 -->

用极限的精确定义证明：

**（1）** 若 $\lim\limits_{x\to x_0}f(x)=A$，则 $\lim\limits_{x\to x_0}f^2(x)=A^2$；

> **补充解答**
>
> **思路**：因式分解得 $|f^2(x)-A^2|=|f(x)+A|\cdot|f(x)-A|$。这里 $|f(x)+A|$ 含变量 $x$，不能直接留作系数，必须先利用极限的局部有界性把它用一个**与 $x$ 无关的正常数**压住（取 $\varepsilon_1=1$ 可得 $|f(x)+A|<2|A|+1$，即便 $A=0$ 也不会出现除以零），再控制 $|f(x)-A|$。
>
> **证明**：由 $\lim\limits_{x\to x_0}f(x)=A$，取 $\varepsilon_1=1$，存在 $\delta_1>0$，当 $0<|x-x_0|<\delta_1$ 时，有 $|f(x)-A|<1$。由三角不等式得
>
> $$
> |f(x)+A|=|(f(x)-A)+2A|\leqslant|f(x)-A|+2|A|<2|A|+1.
> $$
>
> 任给 $\varepsilon>0$，因 $2|A|+1>0$，对正数 $\varepsilon_2=\dfrac{\varepsilon}{2|A|+1}$，由 $\lim\limits_{x\to x_0}f(x)=A$ 知存在 $\delta_2>0$，当 $0<|x-x_0|<\delta_2$ 时，有
>
> $$
> |f(x)-A|<\frac{\varepsilon}{2|A|+1}.
> $$
>
> 取 $\delta=\min\{\delta_1,\delta_2\}>0$。当 $0<|x-x_0|<\delta$ 时，上述两式同时成立，从而
>
> $$
> |f^2(x)-A^2|=|f(x)+A|\cdot|f(x)-A|<(2|A|+1)\cdot\frac{\varepsilon}{2|A|+1}=\varepsilon.
> $$
>
> 故 $\lim\limits_{x\to x_0}f^2(x)=A^2$。

> **理解关键**：两个因子都用 $|f(x)-A|$ 控制，但只有第二个因子可以留成 $\varepsilon$ 的倍数；第一个因子 $|f(x)+A|$ 必须先用 $\varepsilon_1=1$ 换成常数上界 $2|A|+1$。先取 $\delta_1$ 锁住这个上界，再按 $\dfrac{\varepsilon}{2|A|+1}$ 取 $\delta_2$，两个 $\delta$ 取最小即可同时生效。

> **易错点**：若把界写成 $2|A|$ 而不加 $1$，不仅不等式不成立（$f(x)$ 可能略大于 $A$），而且在 $A=0$ 时分母会为零。用 $2|A|+1$ 一步涵盖所有实数 $A$。

**（2）** 若 $\lim\limits_{x\to x_0}f(x)=A>0$，则 $\lim\limits_{x\to x_0}\sqrt{f(x)}=\sqrt{A}$.

> **补充解答**
>
> **思路**：要使 $\sqrt{f(x)}$ 在 $x_0$ 的去心邻域内先有意义，必须先用 $A>0$ 与极限的局部保号性找到 $\delta_1>0$ 保证 $f(x)>0$；然后分子有理化把 $|\sqrt{f(x)}-\sqrt{A}|$ 化成 $\dfrac{|f(x)-A|}{\sqrt{f(x)}+\sqrt{A}}$，并舍去分母中非负的 $\sqrt{f(x)}$ 来放大分式。
>
> **证明**：由 $\lim\limits_{x\to x_0}f(x)=A>0$，取 $\varepsilon_1=\dfrac{A}{2}>0$，存在 $\delta_1>0$，当 $0<|x-x_0|<\delta_1$ 时，有 $|f(x)-A|<\dfrac{A}{2}$，从而
>
> $$
> f(x)>\frac{A}{2}>0,
> $$
>
> 这保证 $\sqrt{f(x)}$ 在 $0<|x-x_0|<\delta_1$ 内有定义且 $\sqrt{f(x)}>0$。在此去心邻域内，
>
> $$
> |\sqrt{f(x)}-\sqrt{A}|=\frac{|f(x)-A|}{\sqrt{f(x)}+\sqrt{A}}<\frac{|f(x)-A|}{\sqrt{A}}.
> $$
>
> 任给 $\varepsilon>0$，对正数 $\sqrt{A}\,\varepsilon>0$，由 $\lim\limits_{x\to x_0}f(x)=A$ 知存在 $\delta_2>0$，当 $0<|x-x_0|<\delta_2$ 时，有
>
> $$
> |f(x)-A|<\sqrt{A}\,\varepsilon.
> $$
>
> 取 $\delta=\min\{\delta_1,\delta_2\}>0$。当 $0<|x-x_0|<\delta$ 时，$\sqrt{f(x)}$ 有定义且
>
> $$
> |\sqrt{f(x)}-\sqrt{A}|<\frac{|f(x)-A|}{\sqrt{A}}<\frac{\sqrt{A}\,\varepsilon}{\sqrt{A}}=\varepsilon.
> $$
>
> 故 $\lim\limits_{x\to x_0}\sqrt{f(x)}=\sqrt{A}$。

> **理解关键**：证明分两层。第一层只解决「$\sqrt{f(x)}$ 有没有意义」：由 $A>0$ 取 $\varepsilon_1=\dfrac{A}{2}$，保证 $f(x)>\dfrac{A}{2}>0$。第二层才做误差估计：有理化后分母 $\sqrt{f(x)}+\sqrt{A}>\sqrt{A}$，把它换成更小的 $\sqrt{A}$ 会使分式变大，于是只需让 $|f(x)-A|<\sqrt{A}\,\varepsilon$。

> **易错点**：不能直接写出 $\sqrt{f(x)}$ 而不先证局部非负——题设只说 $f(x)\to A>0$，没有假定 $f(x)$ 在整个定义域上非负，必须先借 $\delta_1$ 保证 $f(x)>0$。

## 第 4 题

<!-- homework-topic: 12 道常规与综合极限计算（有理化、含参分类、重要极限、三角恒等变形） -->

计算下列极限：

**（1）** $\lim\limits_{x\to 4}\dfrac{\sqrt{2x+1}-3}{\sqrt{x-2}-\sqrt{2}}$；

> **补充解答**
>
> **教材答案**：$\dfrac{2}{3}\sqrt{2}$。
>
> **思路**：代入 $x=4$ 得 $\dfrac{0}{0}$ 型，分子分母均是二次根式之差，同时乘各自的有理化因式即可约去零因子 $(x-4)$。
>
> $$
> \begin{aligned}
> \lim_{x\to 4}\frac{\sqrt{2x+1}-3}{\sqrt{x-2}-\sqrt{2}}
> &=\lim_{x\to 4}\frac{\bigl[(2x+1)-9\bigr]\left(\sqrt{x-2}+\sqrt{2}\right)}{\bigl[(x-2)-2\bigr]\left(\sqrt{2x+1}+3\right)}\\
> &=\lim_{x\to 4}\frac{2(x-4)\left(\sqrt{x-2}+\sqrt{2}\right)}{(x-4)\left(\sqrt{2x+1}+3\right)}\\
> &=\lim_{x\to 4}\frac{2\left(\sqrt{x-2}+\sqrt{2}\right)}{\sqrt{2x+1}+3}
> =\frac{2\cdot 2\sqrt{2}}{6}
> =\frac{2\sqrt{2}}{3}.
> \end{aligned}
> $$

> **易错点**：分子有理化后是 $(2x+1)-9=2(x-4)$，不要漏掉系数 $2$。

**（2）** $\lim\limits_{x\to 0}\dfrac{5x}{\sqrt[3]{1+x}-\sqrt[3]{1-x}}$；

> **补充解答**
>
> **教材答案**：$\dfrac{15}{2}$。
>
> **思路**：分母是两个立方根之差，用立方差公式 $a^3-b^3=(a-b)(a^2+ab+b^2)$ 有理化，或将分母拆成 $(\sqrt[3]{1+x}-1)-(\sqrt[3]{1-x}-1)$ 后利用等价无穷小。下面用立方差公式一步消去 $x$。
>
> 记 $u=\sqrt[3]{1+x}$、$v=\sqrt[3]{1-x}$，则 $u^3-v^3=(1+x)-(1-x)=2x$，故
>
> $$
> \begin{aligned}
> \lim_{x\to 0}\frac{5x}{\sqrt[3]{1+x}-\sqrt[3]{1-x}}
> &=\lim_{x\to 0}\frac{5x\left[(1+x)^{\frac{2}{3}}+(1-x^2)^{\frac{1}{3}}+(1-x)^{\frac{2}{3}}\right]}{(1+x)-(1-x)}\\
> &=\lim_{x\to 0}\frac{5}{2}\left[(1+x)^{\frac{2}{3}}+(1-x^2)^{\frac{1}{3}}+(1-x)^{\frac{2}{3}}\right]\\
> &=\frac{5}{2}(1+1+1)=\frac{15}{2}.
> \end{aligned}
> $$

> **易错点**：分母有理化后的差是 $(1+x)-(1-x)=2x$，不是 $x$；另外三项括号趋于 $3$ 不是 $2$。

**（3）** $\lim\limits_{x\to\infty}\dfrac{(x+1)(x^2+1)\cdots(x^n+1)}{\left[(nx)^n+1\right]^{\frac{n+1}{2}}}$；

> **补充解答**
>
> **教材答案**：$n^{-\frac{n(n+1)}{2}}$。
>
> **思路**：这是 $x\to\infty$ 的幂次比值极限（$n$ 为固定正整数），关键是核对分子与分母中 $x$ 的最高次幂是否一致：分子最高次为 $1+2+\cdots+n=\dfrac{n(n+1)}{2}$，分母最高次恰为 $n\cdot\dfrac{n+1}{2}=\dfrac{n(n+1)}{2}$。上下同除以最高次幂即可。
>
> 当 $x\to+\infty$ 时，分子提出 $x^{1+2+\cdots+n}=x^{\frac{n(n+1)}{2}}$，分母从括号内提出 $(nx)^n$ 后得到 $(nx)^{\frac{n(n+1)}{2}}=n^{\frac{n(n+1)}{2}}x^{\frac{n(n+1)}{2}}$：
>
> $$
> \begin{aligned}
> \lim_{x\to+\infty}\frac{(x+1)(x^2+1)\cdots(x^n+1)}{\left[(nx)^n+1\right]^{\frac{n+1}{2}}}
> &=\lim_{x\to+\infty}\frac{x^{\frac{n(n+1)}{2}}\left(1+\frac{1}{x}\right)\left(1+\frac{1}{x^2}\right)\cdots\left(1+\frac{1}{x^n}\right)}{n^{\frac{n(n+1)}{2}}x^{\frac{n(n+1)}{2}}\left[1+\frac{1}{(nx)^n}\right]^{\frac{n+1}{2}}}\\
> &=\frac{1\cdot 1\cdots 1}{n^{\frac{n(n+1)}{2}}\cdot 1}
> =n^{-\frac{n(n+1)}{2}}.
> \end{aligned}
> $$

> **理解关键**：$x\to+\infty$ 时分子分母同提最高次幂 $x^{\frac{n(n+1)}{2}}$，极限是首项系数之比 $n^{-\frac{n(n+1)}{2}}$；但 $x\to-\infty$ 时不能照搬，因为分母的底数 $(nx)^n+1$ 在 $n$ 为偶数时恒正，而分子首项 $x^{\frac{n(n+1)}{2}}$ 的符号取决于 $\frac{n(n+1)}{2}$ 的奇偶，必须单独判断。

> **易错点（兼记题面严谨性说明）**：当 $x\to-\infty$ 时，需要留意分母的符号——若 $n$ 为奇数，$\dfrac{n+1}{2}$ 是整数，分子分母提取 $x^{\frac{n(n+1)}{2}}$ 后符号相同；若 $n\equiv 0\pmod 4$，$\dfrac{n(n+1)}{2}$ 为偶数，分子分母均正，极限仍为 $n^{-\frac{n(n+1)}{2}}$；但若 $n\equiv 2\pmod 4$（例如 $n=2$），分母 $\left[(2x)^2+1\right]^{\frac{3}{2}}>0$ 恒正，而分子 $(x+1)(x^2+1)\sim x^3<0$，此时 $x\to-\infty$ 的极限为 $-n^{-\frac{n(n+1)}{2}}$，双侧 $x\to\infty$ 极限严格来说不存在。教材答案默认按 $x\to+\infty$ 处理。

**（4）** $\lim\limits_{n\to\infty}\dfrac{1-x^{2n+1}}{2+x^{2n}}$；

> **补充解答**
>
> **教材答案**：$\begin{cases}\dfrac{2}{3}, & x=-1,\\ 0, & x=1,\\ \dfrac{1}{2}, & |x|<1,\\ -x, & |x|>1.\end{cases}$
>
> **思路**：数列极限中含等比项 $x^{2n}=(x^2)^n$，必须按底数绝对值与 $1$ 的大小分类：$|x|<1$ 时 $x^{2n}\to 0$，$|x|>1$ 时 $x^{2n}\to+\infty$，$x=\pm 1$ 时 $x^{2n}=1$ 而奇次幂 $x^{2n+1}=\pm 1$ 符号不同，必须分开算。
>
> - 当 $|x|<1$ 时，$x^{2n}\to 0$，$x^{2n+1}\to 0$，故原式 $=\dfrac{1-0}{2+0}=\dfrac{1}{2}$。
> - 当 $x=1$ 时，$x^{2n}=x^{2n+1}=1$，故原式 $=\dfrac{1-1}{2+1}=0$。
> - 当 $x=-1$ 时，$x^{2n}=1$、$x^{2n+1}=-1$，故原式 $=\dfrac{1-(-1)}{2+1}=\dfrac{2}{3}$。
> - 当 $|x|>1$ 时，分子分母同除以 $x^{2n}$，因 $x^{-2n}\to 0$，得
>
> $$
> \lim_{n\to\infty}\frac{x^{-2n}-x}{2x^{-2n}+1}=\frac{0-x}{0+1}=-x.
> $$
>
> 综上即得上述分段结果。

> **易错点**：不可把 $x=\pm 1$ 合并讨论，因为分子是奇次幂 $x^{2n+1}$，在 $x=1$ 与 $x=-1$ 处一正一负。

**（5）** 若 $-1\leqslant x\leqslant 1$，求 $\lim\limits_{n\to\infty}\dfrac{x(1+\sin\pi x)^n+\sin\pi x}{(1+\sin\pi x)^n+1}$；

> **补充解答**
>
> **教材答案**：$\begin{cases}\sin\pi x, & -1<x\leqslant 0,\\ -\dfrac{1}{2}, & x=-1,\\ \dfrac{1}{2}, & x=1,\\ x, & 0<x<1.\end{cases}$
>
> **思路**：核心仍是等比项 $q^n$ 的收敛分界，其中底数 $q(x)=1+\sin\pi x\geqslant 0$。在 $[-1,1]$ 上只需比较 $1+\sin\pi x$ 与 $1$ 的大小，等价于看 $\sin\pi x$ 的正负号：
>
> - 当 $-1<x<0$ 时，$\sin\pi x\in[-1,0)$，故 $0\leqslant 1+\sin\pi x<1$，从而 $(1+\sin\pi x)^n\to 0$，得
>
> $$
> \lim_{n\to\infty}\frac{x(1+\sin\pi x)^n+\sin\pi x}{(1+\sin\pi x)^n+1}=\frac{0+\sin\pi x}{0+1}=\sin\pi x.
> $$
>
> - 当 $0<x<1$ 时，$\sin\pi x\in(0,1]$，故 $1+\sin\pi x>1$，从而 $(1+\sin\pi x)^n\to+\infty$。分子分母同除以 $(1+\sin\pi x)^n$，得
>
> $$
> \lim_{n\to\infty}\frac{x+\frac{\sin\pi x}{(1+\sin\pi x)^n}}{1+\frac{1}{(1+\sin\pi x)^n}}=x.
> $$
>
> - 当 $x=0$ 时，$\sin 0=0$，原式 $=\dfrac{0\cdot 1^n+0}{1^n+1}=0$，恰好等于 $\sin(\pi\cdot 0)$，可并入 $-1<x\leqslant 0$。
> - 当 $x=-1$ 时，$\sin(-\pi)=0$，原式 $=\dfrac{(-1)\cdot 1^n+0}{1^n+1}=-\dfrac{1}{2}$。
> - 当 $x=1$ 时，$\sin\pi=0$，原式 $=\dfrac{1\cdot 1^n+0}{1^n+1}=\dfrac{1}{2}$。

![第 4 题（5）底数 q(x) = 1 + sin(πx) 与极限函数 L(x) 对照图（图 1）](/images/campus-mathematical-analysis/rev02-q04-5-piecewise-limit.svg)

![第 4 题（5）底数 q(x) = 1 + sin(πx) 与极限函数 L(x) 对照图（图 2）](/images/campus-mathematical-analysis/rev02-q04-5-piecewise-limit-2.svg)

*读图说明：上图把 $[-1,1]$ 按 $q(x)$ 相对临界线 $q=1$ 的大小切成两段和三个临界点；下图直观显示为什么 $x=0$ 处单独算出的 $0$ 恰好把两段连上，而 $x=\pm 1$ 处出现孤立跳跃点。*

> **理解关键**：把 $q(x)=1+\sin\pi x$ 当作公比，按「$0<q<1$、$q>1$、$q=1$」三种情形分别处理：前两种分别让 $q^n\to0$ 和同除 $q^n$，$q=1$ 时只能逐点代入。$x=0$ 算出的 $0$ 正好与左段 $\sin\pi x$ 在 $0$ 处的值衔接；$x=\pm1$ 处算出的 $-\dfrac{1}{2}$ 与 $\dfrac{1}{2}$ 则各自孤立，不能并进任何一段开区间。

> **易错点**：$x=-1,0,1$ 三点都满足 $q(x)=1$，都要单独代入检验；切忌因为 $x=0$ 能并入区间就顺手把 $x=\pm 1$ 也并入。

**（6）** $\lim\limits_{x\to 0}\dfrac{\sqrt{1+x\sin x}-\cos x}{\sin^2\frac{x}{2}}$；

> **补充解答**
>
> **教材答案**：$4$。
>
> **思路**：分子两项在 $x=0$ 时都趋于 $1$，直接添减 $1$ 拆成两项之商：$\sqrt{1+x\sin x}-1$ 与 $1-\cos x$ 都是 $x^2$ 同阶且符号相同（不会抵消），分母 $\sin^2\dfrac{x}{2}$ 也是 $x^2$ 同阶。
>
> $$
> \begin{aligned}
> \lim_{x\to 0}\frac{\sqrt{1+x\sin x}-\cos x}{\sin^2\frac{x}{2}}
> &=\lim_{x\to 0}\frac{\sqrt{1+x\sin x}-1}{\sin^2\frac{x}{2}}
> +\lim_{x\to 0}\frac{1-\cos x}{\sin^2\frac{x}{2}}\\
> &=\lim_{x\to 0}\frac{x\sin x}{\left(\sqrt{1+x\sin x}+1\right)\sin^2\frac{x}{2}}
> +\lim_{x\to 0}\frac{2\sin^2\frac{x}{2}}{\sin^2\frac{x}{2}}.
> \end{aligned}
> $$
>
> 对第一项利用 $x\sin x\sim x^2$、$\sin^2\dfrac{x}{2}\sim\dfrac{x^2}{4}$ 及 $\sqrt{1+x\sin x}+1\to 2$：
>
> $$
> \lim_{x\to 0}\frac{x\sin x}{\left(\sqrt{1+x\sin x}+1\right)\sin^2\frac{x}{2}}
> =\frac{1}{2\cdot\frac{1}{4}}=2.
> $$
>
> 两项相加得 $2+2=4$。

> **易错点**：分母是 $\sin^2\dfrac{x}{2}\sim\dfrac{x^2}{4}$，不要漏掉平方后的系数 $\dfrac{1}{4}$。先拆成两个各自有极限的分式再做等价代换，避免在加减法里直接替换无穷小。

**（7）** $\lim\limits_{x\to 0}(1+3\tan^2 x)^{\cot^2 x}$；

> **补充解答**
>
> **教材答案**：$e^3$。
>
> **思路**：$x\to 0$ 时底数趋于 $1$、指数 $\cot^2 x\to+\infty$，是标准 $1^\infty$ 型。利用 $\cot^2 x=\dfrac{1}{\tan^2 x}$，配凑出重要极限 $(1+u)^{\frac{1}{u}}\to e$。
>
> $$
> \lim_{x\to 0}(1+3\tan^2 x)^{\cot^2 x}
> =\lim_{x\to 0}\left[(1+3\tan^2 x)^{\frac{1}{3\tan^2 x}}\right]^{3\tan^2 x\cdot\cot^2 x}
> =\lim_{x\to 0}\left[(1+3\tan^2 x)^{\frac{1}{3\tan^2 x}}\right]^3
> =e^3.
> $$

> **易错点**：凑指数时内层是 $\dfrac{1}{3\tan^2 x}$，外层乘回的系数是 $3$，不是 $\dfrac{1}{3}$。

**（8）** $\lim\limits_{\alpha\to\pi}\dfrac{\sin\alpha}{1-\left(\frac{\alpha}{\pi}\right)^2}$；

> **补充解答**
>
> **教材答案**：$\dfrac{\pi}{2}$。
>
> **思路**：趋近点不是 $0$ 而是 $\pi$，先作平移换元 $t=\alpha-\pi\to 0$，把 $\sin\alpha$ 化为 $-\sin t$，分母平方差因式分解后立即露出 $\dfrac{\sin t}{t}$。
>
> 令 $t=\alpha-\pi$，则 $\alpha=\pi+t$，当 $\alpha\to\pi$ 时 $t\to 0$，且 $\sin\alpha=\sin(\pi+t)=-\sin t$。分母分解为
>
> $$
> 1-\left(\frac{\alpha}{\pi}\right)^2
> =\left(1-\frac{\alpha}{\pi}\right)\left(1+\frac{\alpha}{\pi}\right)
> =\left(-\frac{t}{\pi}\right)\left(2+\frac{t}{\pi}\right).
> $$
>
> 代入原极限（分子分母的负号相消）：
>
> $$
> \lim_{\alpha\to\pi}\frac{\sin\alpha}{1-\left(\frac{\alpha}{\pi}\right)^2}
> =\lim_{t\to 0}\frac{-\sin t}{-\frac{t}{\pi}\left(2+\frac{t}{\pi}\right)}
> =\lim_{t\to 0}\pi\cdot\frac{\sin t}{t}\cdot\frac{1}{2+\frac{t}{\pi}}
> =\pi\cdot 1\cdot\frac{1}{2}
> =\frac{\pi}{2}.
> $$

> **易错点**：$\sin(\pi+t)=-\sin t$ 带负号，$1-\dfrac{\pi+t}{\pi}=-\dfrac{t}{\pi}$ 也带负号，两负相消得正；丢掉任意一个负号都会得到 $-\dfrac{\pi}{2}$。

**（9）** $\lim\limits_{x\to\infty}\left(\dfrac{x^2}{x^2-1}\right)^x$；

> **补充解答**
>
> **教材答案**：$1$。
>
> **思路**：把底数改写成 $1+\dfrac{1}{x^2-1}$ 凑 $1^\infty$ 型。关键看指数与无穷小相乘后的极限：$x\cdot\dfrac{1}{x^2-1}\to 0$，因此最终极限是 $e^0=1$，不是 $e$。
>
> 当 $x\to\infty$（无论 $x\to+\infty$ 还是 $x\to-\infty$）时，$x^2-1\to+\infty$，有
>
> $$
> \lim_{x\to\infty}\left(\frac{x^2}{x^2-1}\right)^x
> =\lim_{x\to\infty}\left[\left(1+\frac{1}{x^2-1}\right)^{x^2-1}\right]^{\frac{x}{x^2-1}}
> =e^{\lim\limits_{x\to\infty}\frac{x}{x^2-1}}
> =e^0=1.
> $$

> **易错点**：底数里的无穷小是 $x^{-2}$ 阶，外层指数只有 $x$ 的一次方，「指数推力」不够，结果是 $e^0=1$。

**（10）** $\lim\limits_{n\to\infty}n\sqrt{n}\left(\tan\dfrac{x}{\sqrt{n}}-\sin\dfrac{x}{\sqrt{n}}\right)$；

> **补充解答**
>
> **教材答案**：$\dfrac{x^3}{2}$。
>
> **思路**：$\tan t-\sin t=\tan t(1-\cos t)$ 是经典三阶无穷小（$\sim\dfrac{t^3}{2}$），而外面的系数 $n\sqrt{n}=n^{\frac{3}{2}}$ 恰好与 $\left(\dfrac{1}{\sqrt{n}}\right)^3$ 抵消。先提出公因子把差变成乘积，再用基本极限即可（同时涵盖 $x=0$）。
>
> 若 $x=0$，原式恒为 $0=\dfrac{0^3}{2}$。若 $x\neq 0$，记 $t_n=\dfrac{x}{\sqrt{n}}\to 0\ (n\to\infty)$，利用 $\tan t-\sin t=\dfrac{\sin t}{\cos t}(1-\cos t)=\dfrac{2\sin t\sin^2\frac{t}{2}}{\cos t}$：
>
> $$
> \begin{aligned}
> \lim_{n\to\infty}n\sqrt{n}\left(\tan\frac{x}{\sqrt{n}}-\sin\frac{x}{\sqrt{n}}\right)
> &=\lim_{n\to\infty}\frac{x^3}{t_n^3}\cdot\frac{2\sin t_n\sin^2\frac{t_n}{2}}{\cos t_n}\\
> &=x^3\lim_{n\to\infty}\frac{1}{\cos t_n}\cdot\frac{\sin t_n}{t_n}\cdot\frac{1}{2}\left(\frac{\sin\frac{t_n}{2}}{\frac{t_n}{2}}\right)^2\\
> &=x^3\cdot 1\cdot 1\cdot\frac{1}{2}\cdot 1^2
> =\frac{x^3}{2}.
> \end{aligned}
> $$

> **易错点**：不能把括号里的 $\tan\dfrac{x}{\sqrt{n}}$ 和 $\sin\dfrac{x}{\sqrt{n}}$ 分别直接替换成 $\dfrac{x}{\sqrt{n}}$，否则相减得 $0$，丢失真正的主部 $\dfrac{t^3}{2}$。

**（11）** $\lim\limits_{n\to\infty}\left(\sin\sqrt{n+1}-\sin\sqrt{n}\right)$；

> **补充解答**
>
> **教材答案**：$0$。
>
> **思路**：两个正弦相减，但自变量 $\sqrt{n+1}$ 与 $\sqrt{n}$ 的差 $\sqrt{n+1}-\sqrt{n}=\dfrac{1}{\sqrt{n+1}+\sqrt{n}}\to 0$。用和差化积把「自变量之差」单独提到正弦里面，剩下的余弦因子有界。
>
> 由和差化积公式：
>
> $$
> \sin\sqrt{n+1}-\sin\sqrt{n}
> =2\cos\frac{\sqrt{n+1}+\sqrt{n}}{2}\sin\frac{\sqrt{n+1}-\sqrt{n}}{2}.
> $$
>
> 因为 $|\cos u|\leqslant 1$、$|\sin v|\leqslant|v|$，且 $\sqrt{n+1}-\sqrt{n}=\dfrac{1}{\sqrt{n+1}+\sqrt{n}}$，故
>
> $$
> 0\leqslant\left|\sin\sqrt{n+1}-\sin\sqrt{n}\right|
> \leqslant 2\cdot 1\cdot\frac{\sqrt{n+1}-\sqrt{n}}{2}
> =\frac{1}{\sqrt{n+1}+\sqrt{n}}\longrightarrow 0\quad(n\to\infty).
> $$
>
> 由夹逼定理得 $\lim\limits_{n\to\infty}\left(\sin\sqrt{n+1}-\sin\sqrt{n}\right)=0$。

> **易错点**：不能拆成 $\lim\sin\sqrt{n+1}-\lim\sin\sqrt{n}$，因为两项各自的极限都不存在；必须先和差化积合并处理。

**（12）** $\lim\limits_{n\to\infty}\cos\dfrac{x}{2}\cos\dfrac{x}{2^2}\cdots\cos\dfrac{x}{2^n}$.

> **补充解答**
>
> **教材答案**：$\dfrac{\sin x}{x}$。
>
> **思路**：连乘的角每次减半，正好匹配二倍角公式 $2\sin\theta\cos\theta=\sin 2\theta$ 的「多米诺骨牌」效应——在最末项 $\cos\dfrac{x}{2^n}$ 旁乘上并除以 $\sin\dfrac{x}{2^n}$，就可以从右向左一路折叠成 $\sin x$。
>
> - 当 $x=0$ 时，每一项 $\cos 0=1$，乘积恒为 $1$，极限为 $1$。
> - 当 $x\neq 0$ 时，对充分大的 $n$（满足 $2^n>\dfrac{|x|}{\pi}$），有 $0<\dfrac{|x|}{2^n}<\pi$，故 $\sin\dfrac{x}{2^n}\neq 0$。分子分母同乘 $2^n\sin\dfrac{x}{2^n}$，反复应用 $2\sin\theta\cos\theta=\sin 2\theta$：
>
> $$
> \begin{aligned}
> \cos\frac{x}{2}\cos\frac{x}{2^2}\cdots\cos\frac{x}{2^n}
> &=\frac{\cos\frac{x}{2}\cdots\cos\frac{x}{2^{n-1}}\cdot\left(2\sin\frac{x}{2^n}\cos\frac{x}{2^n}\right)}{2\sin\frac{x}{2^n}}\\
> &=\frac{\cos\frac{x}{2}\cdots\cos\frac{x}{2^{n-1}}\sin\frac{x}{2^{n-1}}}{2\sin\frac{x}{2^n}}
> =\cdots
> =\frac{\sin x}{2^n\sin\frac{x}{2^n}}.
> \end{aligned}
> $$
>
> 令 $n\to\infty$，此时 $\dfrac{x}{2^n}\to 0$，于是
>
> $$
> \lim_{n\to\infty}\frac{\sin x}{2^n\sin\frac{x}{2^n}}
> =\frac{\sin x}{x}\lim_{n\to\infty}\frac{\frac{x}{2^n}}{\sin\frac{x}{2^n}}
> =\frac{\sin x}{x}.
> $$
>
> 综上，原极限在 $x\neq 0$ 时为 $\dfrac{\sin x}{x}$，在 $x=0$ 时为 $1$（教材答案写 $\dfrac{\sin x}{x}$，未单列 $x=0$ 情形，但该处恰为其连续补充值 $\lim\limits_{x\to 0}\dfrac{\sin x}{x}=1$）。

> **易错点**：补乘的是 $\sin\dfrac{x}{2^n}$ 且只需对充分大的 $n$ 保证它非零；若 $x=0$ 直接代入 $\dfrac{\sin x}{x}$ 会变成无意义的 $\dfrac{0}{0}$。

## 第 5 题

<!-- homework-topic: 取整函数极限与夹逼时的符号翻转 -->

设 $[x]$ 表示不超过 $x$ 的最大整数部分，求 $\lim\limits_{x\to 0}x\left[\dfrac{1}{x}\right]$.

> **补充解答**
>
> **教材提示与答案**：利用 $\dfrac{1}{x}-1<\left[\dfrac{1}{x}\right]\leqslant\dfrac{1}{x}\ (x\neq 0)$，$\lim\limits_{x\to 0}x\left[\dfrac{1}{x}\right]=1$。
>
> **思路**：处理取整函数 $[u]$ 的标准抓手就是定义不等式 $u-1<[u]\leqslant u$。这里 $x\to 0$ 含正负两侧，两边同乘 $x$ 时，**$x<0$ 会反转不等号方向**，因此必须分左右极限（或直接用小数部分 $\left\{\dfrac{1}{x}\right\}=\dfrac{1}{x}-\left[\dfrac{1}{x}\right]\in[0,1)$ 写成绝对值误差）。
>
> 对任意 $x\neq 0$，由取整定义有
>
> $$
> \frac{1}{x}-1<\left[\frac{1}{x}\right]\leqslant\frac{1}{x}.
> $$
>
> - 当 $x>0$ 时，同乘正数 $x$ 得
>
> $$
> 1-x<x\left[\frac{1}{x}\right]\leqslant 1.
> $$
>
> 因 $\lim\limits_{x\to 0^+}(1-x)=1$，由夹逼定理得 $\lim\limits_{x\to 0^+}x\left[\dfrac{1}{x}\right]=1$。
> - 当 $x<0$ 时，同乘负数 $x$ 不等号反向，得
>
> $$
> 1\leqslant x\left[\frac{1}{x}\right]<1-x.
> $$
>
> 因 $\lim\limits_{x\to 0^-}(1-x)=1$，由夹逼定理得 $\lim\limits_{x\to 0^-}x\left[\dfrac{1}{x}\right]=1$。
>
> 左右极限存在且均等于 $1$，故 $\lim\limits_{x\to 0}x\left[\dfrac{1}{x}\right]=1$。

> **易错点**：直接对 $x\neq 0$ 写 $1-x<x\left[\dfrac{1}{x}\right]\leqslant 1$ 是不严谨的，因为 $x<0$ 时 $1-x>1$，该不等式方向已反。

## 第 6 题

<!-- homework-topic: 非 1^∞ 型幂指极限的识别与夹逼 -->

求 $\lim\limits_{x\to 0^+}\left(\dfrac{2^x+3^x}{5}\right)^{\frac{1}{x}}$.

> **补充解答**
>
> **教材提示与答案**：利用 $0\leqslant\left(\dfrac{2^x+3^x}{5}\right)^{\frac{1}{x}}\leqslant\left(\dfrac{3^x+3^x}{5}\right)^{\frac{1}{x}}$，原式 $=0$。
>
> **思路**：算幂指极限先看「类型」！把 $x=0$ 代入底数得 $\dfrac{2^0+3^0}{5}=\dfrac{2}{5}<1$，而指数 $\dfrac{1}{x}\to+\infty$，所以这是**确定型 $\left(\dfrac{2}{5}\right)^{+\infty}$**，根本不是 $1^\infty$ 型。
>
> **方法一（按教材提示用夹逼）**：当 $x>0$ 时，$2^x<3^x$，故
>
> $$
> 0<\left(\frac{2^x+3^x}{5}\right)^{\frac{1}{x}}
> <\left(\frac{3^x+3^x}{5}\right)^{\frac{1}{x}}
> =\left(\frac{2}{5}\cdot 3^x\right)^{\frac{1}{x}}
> =3\left(\frac{2}{5}\right)^{\frac{1}{x}}.
> $$
>
> 因为 $0<\dfrac{2}{5}<1$，当 $x\to 0^+$ 时 $\dfrac{1}{x}\to+\infty$，所以 $\left(\dfrac{2}{5}\right)^{\frac{1}{x}}\to 0$，从而右端趋于 $0$。由夹逼定理得
>
> $$
> \lim_{x\to 0^+}\left(\frac{2^x+3^x}{5}\right)^{\frac{1}{x}}=0.
> $$
>
> **方法二（取对数直算）**：
>
> $$
> \lim_{x\to 0^+}\frac{1}{x}\ln\frac{2^x+3^x}{5}
> =(+\infty)\cdot\ln\frac{2}{5}=-\infty
> \quad\Longrightarrow\quad
> \lim_{x\to 0^+}\left(\frac{2^x+3^x}{5}\right)^{\frac{1}{x}}=e^{-\infty}=0.
> $$

> **易错点**：本题常与第 25 题（4）$\left(\dfrac{a^x+b^x+c^x}{3}\right)^{\frac{1}{x}}$ 混淆——那里分母等于项数 $3$，底数趋于 $1$ 才是 $1^\infty$ 型；本题分母是 $5$ 而非 $2$，若盲目套 $e^{\lim\frac{1}{x}(\text{底数}-1)}$ 就会出错。

## 第 7 题

<!-- homework-topic: 迭代正弦数列 sin(sin…sin x) 的单调有界收敛 -->

设 $x$ 为任意实数，求 $\lim\limits_{n\to\infty}\underbrace{\sin\sin\cdots\sin}_{n\text{个}}x$.

> **补充解答**
>
> **教材提示与答案**：先对 $0\leqslant x\leqslant\pi$ 证明 $y_n=\sin\sin\cdots\sin x$ 单调减少有下界，从而 $\lim\limits_{n\to\infty}y_n=0$。
>
> **思路**：记 $y_n=\underbrace{\sin\sin\cdots\sin}_{n\text{个}}x$，则 $y_1=\sin x$，$y_{n+1}=\sin y_n$。第一步就已把任意实数 $x$ 压缩进了 $[-1,1]\subset[-\pi,\pi]$，再借助基本不等式 $0<\sin t<t\ (t>0)$ 和正弦的奇偶性即可用单调有界定理收网。
>
> 记 $y_1=\sin x\in[-1,1]$，$y_{n+1}=\sin y_n\ (n\geqslant 1)$，按 $y_1$ 的符号分三种情形：
>
> 1. **若 $y_1=0$**（即 $x=k\pi,\ k\in\mathbb{Z}$）：则 $y_n\equiv 0$，显然 $\lim\limits_{n\to\infty}y_n=0$。
> 2. **若 $0<y_1\leqslant 1$**（特别地，当 $x\in(0,\pi)$ 时满足此情形）：因为对任意 $t\in(0,1]$ 有 $0<\sin t<t$，由数学归纳法可得对一切 $n\geqslant 1$，
>
> $$
> 0<y_{n+1}=\sin y_n<y_n\leqslant 1.
> $$
>
> 因此 $\{y_n\}$ 单调减少且有下界 $0$。由单调有界定理，极限 $L=\lim\limits_{n\to\infty}y_n$ 存在且 $L\in[0,1]$。在递推式 $y_{n+1}=\sin y_n$ 两边令 $n\to\infty$，由 $\sin$ 的连续性得
>
> $$
> L=\sin L.
> $$
>
> 因为 $t\in(0,1]$ 时恒有 $\sin t<t$，方程 $L=\sin L$ 在 $[0,1]$ 上仅有唯一解 $L=0$，故 $\lim\limits_{n\to\infty}y_n=0$。
> 3. **若 $-1\leqslant y_1<0$**：令 $z_n=-y_n$。由 $\sin(-t)=-\sin t$ 得 $z_1=-y_1\in(0,1]$ 且 $z_{n+1}=\sin z_n$。由情形 2 知 $\lim\limits_{n\to\infty}z_n=0$，故 $\lim\limits_{n\to\infty}y_n=0$。
>
> 综上，对任意实数 $x$，均有 $\lim\limits_{n\to\infty}\underbrace{\sin\sin\cdots\sin}_{n\text{个}}x=0$。

> **易错点**：题目说「$x$ 为任意实数」，不能只证 $0\leqslant x\leqslant\pi$ 就结束；用 $y_1=\sin x\in[-1,1]$ 和正弦奇函数性质把负半段归约到正半段，才算覆盖全部实数。

## 第 8 题

<!-- homework-topic: 递推数列（牛顿法求 √2）的单调有界证明 -->

设 $x_1=4$，$x_n=\dfrac{1}{x_{n-1}}+\dfrac{x_{n-1}}{2}\ (n=2,3,\cdots)$，求 $\lim\limits_{n\to\infty}x_n$.

> **补充解答**
>
> **教材提示与答案**：先证 $\{x_n\}$ 单调减少有下界，再求出 $\lim\limits_{n\to\infty}x_n=\sqrt{2}$。
>
> **思路**：递推式右侧两项乘积为常数 $\dfrac{1}{x_{n-1}}\cdot\dfrac{x_{n-1}}{2}=\dfrac{1}{2}$，一眼就能用算术—几何均值不等式托出精确下界 $\sqrt{2}$；而差 $x_n-x_{n-1}=\dfrac{2-x_{n-1}^2}{2x_{n-1}}$ 的符号正好由 $x_{n-1}\geqslant\sqrt{2}$ 决定，所以**必须先证下界、再证单调**。
>
> 1. **正性与下界**：$x_1=4>0$，由递推式和数学归纳法知对一切 $n\geqslant 1$ 均有 $x_n>0$。对任意 $n\geqslant 2$，由均值不等式：
>
> $$
> x_n=\frac{1}{x_{n-1}}+\frac{x_{n-1}}{2}
> \geqslant 2\sqrt{\frac{1}{x_{n-1}}\cdot\frac{x_{n-1}}{2}}=\sqrt{2}.
> $$
>
> 又 $x_1=4>\sqrt{2}$，故对一切 $n\geqslant 1$ 都有 $x_n\geqslant\sqrt{2}$。
>
> 2. **单调减少**：对任意 $n\geqslant 2$，利用 $x_{n-1}\geqslant\sqrt{2}$（即 $x_{n-1}^2\geqslant 2$）：
>
> $$
> x_n-x_{n-1}=\frac{1}{x_{n-1}}+\frac{x_{n-1}}{2}-x_{n-1}=\frac{2-x_{n-1}^2}{2x_{n-1}}\leqslant 0,
> $$
>
> 即 $x_n\leqslant x_{n-1}$，故 $\{x_n\}$ 单调减少。
>
> 3. **求极限**：由单调有界定理，$\{x_n\}$ 收敛。设 $\lim\limits_{n\to\infty}x_n=L$，由保序性知 $L\geqslant\sqrt{2}>0$。在递推式两边令 $n\to\infty$：
>
> $$
> L=\frac{1}{L}+\frac{L}{2}
> \quad\Longrightarrow\quad
> \frac{L}{2}=\frac{1}{L}
> \quad\Longrightarrow\quad
> L^2=2.
> $$
>
> 结合 $L>0$，舍去负根 $-\sqrt{2}$，得 $\lim\limits_{n\to\infty}x_n=\sqrt{2}$。

![第 8 题递推数列 xₙ = 1/xₙ₋₁ + xₙ₋₁/2 的下界与蛛网收敛图](/images/campus-mathematical-analysis/rev02-q08-sqrt2-cobweb.svg)

*读图说明：曲线 $y=\dfrac{1}{x}+\dfrac{x}{2}$ 的全局最小值正好落在与 $y=x$ 的交点 $(\sqrt{2},\sqrt{2})$ 处；从 $x_1=4$ 出发的阶梯被挡在横虚线 $y=\sqrt{2}$ 上方并沿 $y=x$ 下方迅速向左下收拢。*

> **易错点**：切忌未经证明极限存在就直接对递推式两边取极限解方程；另外 $L^2=2$ 有两个解 $\pm\sqrt{2}$，必须用 $x_n\geqslant\sqrt{2}$ 推出的 $L\geqslant\sqrt{2}>0$ 排除负根。

## 第 9 题

<!-- homework-topic: 确定四个无穷小关于 x 的阶数 -->

当 $x\to 0$ 时，试确定下列无穷小对于 $x$ 的阶数：

**（1）** $\sqrt{1+\tan x}-\sqrt{1-\sin x}$；

> **补充解答**
>
> **教材答案**：$1$。
>
> **思路**：确定无穷小关于 $x$ 的阶数 $k$，就是找到正数 $k$ 使 $\lim\limits_{x\to 0}\dfrac{f(x)}{x^k}=c\neq 0$（有限非零常数）。先将两个根式之差有理化，看出分子为 $\tan x+\sin x\sim 2x$，便知 $k=1$。
>
> $$
> \begin{aligned}
> \lim_{x\to 0}\frac{\sqrt{1+\tan x}-\sqrt{1-\sin x}}{x}
> &=\lim_{x\to 0}\frac{\tan x+\sin x}{x\left(\sqrt{1+\tan x}+\sqrt{1-\sin x}\right)}\\
> &=\lim_{x\to 0}\frac{\sin x}{x}\cdot\frac{\sec x+1}{\sqrt{1+\tan x}+\sqrt{1-\sin x}}
> =1\cdot\frac{2}{2}=1\neq 0.
> \end{aligned}
> $$
>
> 故该无穷小关于 $x$ 的阶数为 $1$。

**（2）** $\sqrt{x^2+\sqrt[3]{x^4}}$；

> **补充解答**
>
> **教材答案**：$\dfrac{2}{3}$。
>
> **思路**：当 $x\to 0$ 时，若干个幂函数相加，起主导作用的是**指数最小**的那一项（而非指数最大的项）。这里 $x^2=|x|^2$ 与 $\sqrt[3]{x^4}=|x|^{\frac{4}{3}}$ 中 $\dfrac{4}{3}<2$，开平方后主阶为 $\dfrac{2}{3}$。
>
> 将最低次幂 $|x|^{\frac{4}{3}}$ 从根号内提出：
>
> $$
> \sqrt{x^2+\sqrt[3]{x^4}}
> =\sqrt{|x|^{\frac{4}{3}}\left(|x|^{\frac{2}{3}}+1\right)}
> =|x|^{\frac{2}{3}}\sqrt{1+|x|^{\frac{2}{3}}}.
> $$
>
> 于是
>
> $$
> \lim_{x\to 0}\frac{\sqrt{x^2+\sqrt[3]{x^4}}}{|x|^{\frac{2}{3}}}
> =\lim_{x\to 0}\sqrt{1+|x|^{\frac{2}{3}}}=1\neq 0.
> $$
>
> 故该无穷小关于 $x$ 的阶数为 $\dfrac{2}{3}$。

> **易错点**：$x\to\infty$ 看最高次幂，$x\to 0$ 看最低次幂——若误把 $x^2$ 当主导项，会错答 $1$ 阶。

**（3）** $\dfrac{1}{1-x}-1-x-x^2$；

> **补充解答**
>
> **教材答案**：$3$。
>
> **思路**：看到 $1+x+x^2$ 与 $\dfrac{1}{1-x}$ 相减，立刻联想到等比求和公式 $(1-x)(1+x+x^2)=1-x^3$，通分后前几项全部抵消，只剩三次项。
>
> $$
> \frac{1}{1-x}-1-x-x^2
> =\frac{1-(1-x)(1+x+x^2)}{1-x}
> =\frac{1-(1-x^3)}{1-x}
> =\frac{x^3}{1-x}.
> $$
>
> 于是
>
> $$
> \lim_{x\to 0}\frac{\frac{1}{1-x}-1-x-x^2}{x^3}
> =\lim_{x\to 0}\frac{1}{1-x}=1\neq 0.
> $$
>
> 故该无穷小关于 $x$ 的阶数为 $3$。

**（4）** $2\sin x-\sin 2x$.

> **补充解答**
>
> **教材答案**：$3$。
>
> **思路**：用二倍角公式 $\sin 2x=2\sin x\cos x$ 提出公因子 $2\sin x$，剩下的 $1-\cos x=2\sin^2\dfrac{x}{2}$ 是二阶无穷小，两者相乘即得三阶。
>
> $$
> 2\sin x-\sin 2x=2\sin x(1-\cos x)=4\sin x\sin^2\frac{x}{2}.
> $$
>
> 除以 $x^3$ 取极限：
>
> $$
> \lim_{x\to 0}\frac{2\sin x-\sin 2x}{x^3}
> =\lim_{x\to 0}\frac{\sin x}{x}\left(\frac{\sin\frac{x}{2}}{\frac{x}{2}}\right)^2
> =1\cdot 1^2=1\neq 0.
> $$
>
> 故该无穷小关于 $x$ 的阶数为 $3$。

> **易错点**：不能直接用 $\sin x\sim x$、$\sin 2x\sim 2x$ 相减，一阶项相消得 $0$ 掩盖了真正的 $3$ 阶主部。

## 第 10 题

<!-- homework-topic: 由商的极限非零与分子趋零证明分母趋零 -->

证明：若 $\lim\limits_{x\to x_0}\dfrac{f(x)}{g(x)}=A\neq 0$，且 $\lim\limits_{x\to x_0}f(x)=0$，则 $\lim\limits_{x\to x_0}g(x)=0$.

> **补充解答**
>
> **思路**：目标是把未知极限的 $g(x)$ 改写成已知极限的 $f(x)$ 与 $\dfrac{f(x)}{g(x)}$ 的商：$g(x)=\dfrac{f(x)}{\frac{f(x)}{g(x)}}$。前提是 $\dfrac{f(x)}{g(x)}$ 在 $x_0$ 的去心邻域内不为零，这恰好由 $A\neq 0$ 和极限的局部保号性保证。
>
> **证明**：因为 $\lim\limits_{x\to x_0}\dfrac{f(x)}{g(x)}=A\neq 0$，由极限的局部保号性，存在 $x_0$ 的某去心邻域，在此去心邻域内 $\dfrac{f(x)}{g(x)}\neq 0$（同时隐含 $g(x)\neq 0$）。于是该去心邻域内可写成
>
> $$
> g(x)=\frac{f(x)}{\frac{f(x)}{g(x)}}.
> $$
>
> 因为分子极限 $\lim\limits_{x\to x_0}f(x)=0$，分母极限 $\lim\limits_{x\to x_0}\dfrac{f(x)}{g(x)}=A\neq 0$，由极限的商的运算法则得
>
> $$
> \lim_{x\to x_0}g(x)=\frac{\lim\limits_{x\to x_0}f(x)}{\lim\limits_{x\to x_0}\frac{f(x)}{g(x)}}=\frac{0}{A}=0.
> $$

> **易错点**：条件 $A\neq 0$ 缺一不可——若 $A=0$，结论不成立（例如 $x\to 0$ 时取 $f(x)=x$、$g(x)=1$，满足 $\dfrac{f}{g}\to 0$ 且 $f\to 0$，但 $g\to 1\neq 0$）。

## 第 11 题

<!-- homework-topic: 由无穷远极限待定斜渐近线系数 -->

已知 $\lim\limits_{x\to\infty}\left(\dfrac{x^2}{x+1}-ax-b\right)=0$，求常数 $a,b$.

> **补充解答**
>
> **教材答案**：$a=1,\ b=-1$。
>
> **思路**：本质是求曲线 $y=\dfrac{x^2}{x+1}$ 的斜渐近线 $y=ax+b$。既可以直接通分令分子高于或等于分母次数的系数全为零，也可以直接做多项式除法一眼看出结果。
>
> **方法一（通分比较次数）**：
>
> $$
> \frac{x^2}{x+1}-ax-b
> =\frac{x^2-(ax+b)(x+1)}{x+1}
> =\frac{(1-a)x^2-(a+b)x-b}{x+1}.
> $$
>
> 当 $x\to\infty$ 时，该有理分式极限为 $0$ 当且仅当分子次数严格低于分母次数（即低于 $1$ 次）：
>
> $$
> \begin{cases}
> 1-a=0,\\
> -(a+b)=0,
> \end{cases}
> \quad\Longrightarrow\quad
> a=1,\quad b=-1.
> $$
>
> **方法二（多项式除法）**：因 $\dfrac{x^2}{x+1}=\dfrac{(x^2-1)+1}{x+1}=x-1+\dfrac{1}{x+1}$，故
>
> $$
> \frac{x^2}{x+1}-ax-b=(1-a)x-(1+b)+\frac{1}{x+1}\xrightarrow{x\to\infty}0
> \iff a=1,\ b=-1.
> $$

> **易错点**：只令 $x^2$ 项系数 $1-a=0$ 会把极限停在常数 $-(1+b)$ 而非 $0$；要让整个差趋于 $0$，$x$ 的一次项系数也必须为零。

## 第 12 题

<!-- homework-topic: 由 0/0 型有限极限待定多项式系数 -->

已知 $\lim\limits_{x\to 1}\dfrac{x^2+bx+c}{1-x}=5$，求常数 $b,c$.

> **补充解答**
>
> **教材答案**：$b=-7,\ c=6$。
>
> **思路**：分母 $1-x\to 0$ 而商的极限有限，说明分子在 $x\to 1$ 时**必须趋于 $0$**（否则极限为无穷大），这就给出第一个方程 $1+b+c=0$，并确保分子能分解出公因子 $(x-1)$；约去 $(x-1)$ 后代入 $x=1$ 即得第二个方程。
>
> 因为 $\lim\limits_{x\to 1}(1-x)=0$ 且原极限存在（等于 $5$），故必有
>
> $$
> \lim_{x\to 1}(x^2+bx+c)=1+b+c=0
> \quad\Longrightarrow\quad
> c=-1-b.
> $$
>
> 代回分子并提取公因子 $(x-1)$：
>
> $$
> x^2+bx+c=(x^2-1)+b(x-1)=(x-1)(x+1+b).
> $$
>
> 注意分母是 $1-x=-(x-1)$，约分后取极限：
>
> $$
> \lim_{x\to 1}\frac{(x-1)(x+1+b)}{-(x-1)}
> =\lim_{x\to 1}\bigl[-(x+1+b)\bigr]
> =-(2+b)=5.
> $$
>
> 解得 $b=-7$，代回得 $c=-1-(-7)=6$。

> **易错点**：分母是 $1-x$ 而不是 $x-1$，约分后多出一个负号；若漏掉这个负号会错算成 $b=3,\ c=-4$。

## 第 13 题

<!-- homework-topic: 利用等价无穷小代换求根式差极限 -->

试利用等价无穷小代换求极限 $\lim\limits_{x\to 0}\dfrac{x^2}{\sqrt{1+x\sin x}-\sqrt{\cos x}}$.

> **补充解答**
>
> **教材答案**：$\dfrac{4}{3}$。
>
> **思路**：分母是两个趋于 $1$ 的根式之差，直接对分母整体套等价无穷小容易犯「加减法中替换」的错。先取倒数把分母翻到分子，再添减 $1$ 拆成两个独立的极限之差，就可以合法使用 $(1+u)^{\frac{1}{2}}-1\sim\dfrac{1}{2}u$ 与 $1-\cos x\sim\dfrac{1}{2}x^2$。
>
> 先求原式的倒数极限：
>
> $$
> \frac{\sqrt{1+x\sin x}-\sqrt{\cos x}}{x^2}
> =\frac{\sqrt{1+x\sin x}-1}{x^2}-\frac{\sqrt{\cos x}-1}{x^2}.
> $$
>
> 分别利用等价无穷小 $(1+u)^{\frac{1}{2}}-1\sim\dfrac{1}{2}u\ (u\to 0)$ 计算两项：
>
> - 第一项：因为 $x\sin x\sim x^2$，有 $\sqrt{1+x\sin x}-1\sim\dfrac{1}{2}x\sin x\sim\dfrac{1}{2}x^2$，故
>
> $$
> \lim_{x\to 0}\frac{\sqrt{1+x\sin x}-1}{x^2}=\frac{1}{2}.
> $$
>
> - 第二项：把 $\sqrt{\cos x}$ 写成 $\sqrt{1-(1-\cos x)}$，由 $1-\cos x\sim\dfrac{1}{2}x^2$，有 $\sqrt{\cos x}-1\sim-\dfrac{1}{2}(1-\cos x)\sim-\dfrac{1}{4}x^2$，故
>
> $$
> \lim_{x\to 0}\frac{\sqrt{\cos x}-1}{x^2}=-\frac{1}{4}.
> $$
>
> 于是倒数极限为 $\dfrac{1}{2}-\left(-\dfrac{1}{4}\right)=\dfrac{3}{4}$，从而原极限为
>
> $$
> \lim_{x\to 0}\frac{x^2}{\sqrt{1+x\sin x}-\sqrt{\cos x}}=\frac{1}{\frac{3}{4}}=\frac{4}{3}.
> $$

> **易错点**：第二项中 $\sqrt{\cos x}-1<0$，与前面的减号合并后变成 $+\dfrac{1}{4}$；误写成 $\dfrac{1}{2}-\dfrac{1}{4}=\dfrac{1}{4}$ 会把答案错算成 $4$。

## 第 14 题

<!-- homework-topic: 高阶无穷小不影响主部的局部符号（局部保号性证明） -->

设 $x\to x_0$（或 $x\to\infty$）时，$\alpha(x)\to 0$，$\beta(x)\to 0$，且 $\beta(x)$ 是 $\alpha(x)$ 的高阶无穷小. 证明：存在 $x_0$ 的一个空心邻域 $O_0(x_0)$，在此邻域内表达式 $\alpha(x)+\beta(x)$ 的正负号由 $\alpha(x)$ 确定（或存在充分大的 $X>0$，使当 $|x|>X$ 时，表达式 $\alpha(x)+\beta(x)$ 的正负号由 $\alpha(x)$ 确定）.

> **补充解答**
>
> **思路**：把「正负号由 $\alpha(x)$ 确定」翻译成代数结构——提出主部 $\alpha(x)$，写成 $\alpha(x)+\beta(x)=\alpha(x)\left(1+\dfrac{\beta(x)}{\alpha(x)}\right)$。只要证明括号内的因子在某个去心邻域（或 $|x|>X$）内恒大于 $0$，乘积的正负号就必然与 $\alpha(x)$ 完全一致。
>
> **证明**：
>
> 1. **$x\to x_0$ 的情形**：因为 $\beta(x)$ 是 $\alpha(x)$ 的高阶无穷小，由定义可知在 $x_0$ 的某个去心邻域内 $\alpha(x)\neq 0$，且
>
> $$
> \lim_{x\to x_0}\frac{\beta(x)}{\alpha(x)}=0.
> $$
>
> 在极限定义中取 $\varepsilon=\dfrac{1}{2}>0$，则存在 $\delta>0$，使得在空心邻域 $O_0(x_0)=\{x\mid 0<|x-x_0|<\delta\}$ 内 $\alpha(x)\neq 0$ 且 $\left|\dfrac{\beta(x)}{\alpha(x)}\right|<\dfrac{1}{2}$，于是
>
> $$
> 1+\frac{\beta(x)}{\alpha(x)}>1-\frac{1}{2}=\frac{1}{2}>0.
> $$
>
> 因此对任意 $x\in O_0(x_0)$，
>
> $$
> \alpha(x)+\beta(x)=\alpha(x)\left(1+\frac{\beta(x)}{\alpha(x)}\right)
> $$
>
> 与 $\alpha(x)$ 乘以一个严格正因子，二者恒同号，即 $\alpha(x)+\beta(x)$ 的正负号完全由 $\alpha(x)$ 确定。
>
> 2. **$x\to\infty$ 的情形**：同理，由 $\lim\limits_{x\to\infty}\dfrac{\beta(x)}{\alpha(x)}=0$，取 $\varepsilon=\dfrac{1}{2}$，存在 $X>0$，使当 $|x|>X$ 时 $\alpha(x)\neq 0$ 且 $\left|\dfrac{\beta(x)}{\alpha(x)}\right|<\dfrac{1}{2}$，从而 $1+\dfrac{\beta(x)}{\alpha(x)}>\dfrac{1}{2}>0$。故当 $|x|>X$ 时，$\alpha(x)+\beta(x)=\alpha(x)\left(1+\dfrac{\beta(x)}{\alpha(x)}\right)$ 的正负号也完全由 $\alpha(x)$ 确定。

> **易错点**：此处原题用 $O_0(x_0)$ 表示 $x_0$ 的空心（去心）邻域；论证核心是高阶无穷小定义中隐含 $\alpha(x)\neq 0$ 及比值趋于 $0$，再取 $\varepsilon=\dfrac{1}{2}$（任何 $(0,1)$ 内的常数均可）把 $1+\dfrac{\beta}{\alpha}$ 压在正数一侧。

## 第 15 题

<!-- homework-topic: 判断五类函数的间断点及类型并补充可去间断点 -->

指出下列函数的间断点（若有的话）及其类型. 如果是可去间断点，则补充函数的定义使之连续.

**（1）** $y=\dfrac{x^2-x}{|x|(x^2-1)}$；

> **补充解答**
>
> **教材答案**：$x=0$ 为跳跃间断点；$x=1$ 为可去间断点，可补充定义 $y(1)=\dfrac{1}{2}$；$x=-1$ 为无穷间断点。
>
> **思路**：先找出所有使分母为零的无定义点 $x=0,1,-1$（其余点为初等函数定义域内点，必然连续），再把表达式因式分解化简，逐点求左右极限判断类型。
>
> 当 $x\neq 0,1,-1$ 时，分子分母约去 $(x-1)$：
>
> $$
> y=\frac{x(x-1)}{|x|(x-1)(x+1)}=\frac{x}{|x|(x+1)}
> =\begin{cases}
> \frac{1}{x+1}, & x>0\ \text{且}\ x\neq 1,\\[4pt]
> -\frac{1}{x+1}, & x<0\ \text{且}\ x\neq -1.
> \end{cases}
> $$
>
> 逐点考察三个间断点：
>
> - **$x=0$**：
>
> $$
> \lim_{x\to 0^+}y=\lim_{x\to 0^+}\frac{1}{x+1}=1,\qquad
> \lim_{x\to 0^-}y=\lim_{x\to 0^-}\left(-\frac{1}{x+1}\right)=-1.
> $$
>
> 左右极限存在但不相等，故 $x=0$ 为**第一类间断点（跳跃间断点）**。
> - **$x=1$**：
>
> $$
> \lim_{x\to 1}y=\lim_{x\to 1}\frac{1}{x+1}=\frac{1}{2},
> $$
>
> 极限存在且有限，但原函数在 $x=1$ 处无定义，故 $x=1$ 为**第一类间断点（可去间断点）**；可补充定义 $y(1)=\dfrac{1}{2}$ 使函数在 $x=1$ 处连续。
> - **$x=-1$**：
>
> $$
> \lim_{x\to(-1)^+}y=\lim_{x\to(-1)^+}\left(-\frac{1}{x+1}\right)=-\infty,\qquad
> \lim_{x\to(-1)^-}y=\lim_{x\to(-1)^-}\left(-\frac{1}{x+1}\right)=+\infty,
> $$
>
> 故 $x=-1$ 为**第二类间断点（无穷间断点）**。

> **易错点**：约去公因子 $(x-1)$ 后不要忘了 $x=1$ 处原式仍无定义，它只是变成了可去间断点而非连续点。

**（2）** $y=\dfrac{e^2+e^{\frac{1}{x}}}{e^2-e^{\frac{1}{x}}}$；

> **补充解答**
>
> **教材答案**：$x=0$ 为跳跃间断点，$x=\dfrac{1}{2}$ 为无穷间断点。
>
> **思路**：间断点来自两处——指数的分母 $x=0$，以及整个分式的分母 $e^2-e^{\frac{1}{x}}=0$（即 $\dfrac{1}{x}=2\implies x=\dfrac{1}{2}$）。在 $x=0$ 两侧 $e^{\frac{1}{x}}$ 分别趋于 $+\infty$ 与 $0$，需要分单侧求极限。
>
> - **$x=0$**：
>   - 右极限（$x\to 0^+$ 时 $\dfrac{1}{x}\to+\infty$，$e^{\frac{1}{x}}\to+\infty$，分子分母同除以 $e^{\frac{1}{x}}$）：
>
>     $$
>     \lim_{x\to 0^+}\frac{e^2+e^{\frac{1}{x}}}{e^2-e^{\frac{1}{x}}}
>     =\lim_{x\to 0^+}\frac{e^2 e^{-\frac{1}{x}}+1}{e^2 e^{-\frac{1}{x}}-1}
>     =\frac{0+1}{0-1}=-1.
>     $$
>   - 左极限（$x\to 0^-$ 时 $\dfrac{1}{x}\to-\infty$，$e^{\frac{1}{x}}\to 0$）：
>
>     $$
>     \lim_{x\to 0^-}\frac{e^2+e^{\frac{1}{x}}}{e^2-e^{\frac{1}{x}}}
>     =\frac{e^2+0}{e^2-0}=1.
>     $$
>
>   左右极限均有限但不相等，故 $x=0$ 为**第一类间断点（跳跃间断点）**。
> - **$x=\dfrac{1}{2}$**：当 $x\to\dfrac{1}{2}$ 时，分子趋于 $2e^2\neq 0$，分母 $e^2-e^{\frac{1}{x}}\to 0$（右侧趋于 $0^+$、左侧趋于 $0^-$），故
>
> $$
> \lim_{x\to\frac{1}{2}^+}y=+\infty,\qquad \lim_{x\to\frac{1}{2}^-}y=-\infty,
> $$
>
> 从而 $x=\dfrac{1}{2}$ 为**第二类间断点（无穷间断点）**。

> **易错点**：很容易只看到 $x=0$ 而漏掉分母零点 $e^2-e^{\frac{1}{x}}=0\implies x=\dfrac{1}{2}$。

**（3）** $y=\begin{cases}\cos\dfrac{\pi x}{2}, & |x|\leqslant 1,\\ |x-1|, & |x|>1;\end{cases}$

> **补充解答**
>
> **教材答案**：$x=-1$ 为跳跃间断点。
>
> **思路**：分段函数在每个开区间 $(-\infty,-1)$、$(-1,1)$、$(1,+\infty)$ 内都是初等函数且处处连续，唯一可能的间断点是两个分段接缝 $x=1$ 与 $x=-1$，必须逐个核对左右极限与函数值。
>
> - **检查 $x=1$**：
>
> $$
> y(1)=\cos\frac{\pi}{2}=0,\qquad
> \lim_{x\to 1^-}y=\lim_{x\to 1^-}\cos\frac{\pi x}{2}=0,\qquad
> \lim_{x\to 1^+}y=\lim_{x\to 1^+}|x-1|=0.
> $$
>
> 三者相等，故函数在 $x=1$ 处**连续**。
> - **检查 $x=-1$**：
>
> $$
> y(-1)=\cos\left(-\frac{\pi}{2}\right)=0,\qquad
> \lim_{x\to(-1)^+}y=\lim_{x\to(-1)^+}\cos\frac{\pi x}{2}=0,
> $$
>
> $$
> \lim_{x\to(-1)^-}y=\lim_{x\to(-1)^-}|x-1|=|-1-1|=2.
> $$
>
> 左右极限存在但不相等，故函数仅有唯一间断点 $x=-1$，为**第一类间断点（跳跃间断点）**。

> **易错点**：计算 $x\to(-1)^-$ 时的 $|x-1|$ 容易看花眼算成 $0$，代入 $-1$ 得到 $|-2|=2$。

**（4）** $y=\begin{cases}\dfrac{\ln(1+x)}{x}, & x>0,\\ 0, & x=0,\\ \dfrac{\sqrt{1+x}-\sqrt{1-x}}{x}, & -1\leqslant x<0;\end{cases}$

> **补充解答**
>
> **教材答案**：$x=0$ 为可去间断点，令 $y(0)=1$。
>
> **思路**：函数的定义域为 $[-1,+\infty)$。在 $[-1,0)$ 和 $(0,+\infty)$ 上各分支均为连续初等函数（注意 $x=-1$ 是定义域左端点，$\sqrt{1+x}$ 右连续），唯一可疑点是分段点 $x=0$。
>
> 分别求 $x=0$ 处的左右极限：
>
> - 右极限（由 $\ln(1+x)\sim x$）：
>
> $$
> \lim_{x\to 0^+}y=\lim_{x\to 0^+}\frac{\ln(1+x)}{x}=1.
> $$
>
> - 左极限（分子有理化）：
>
> $$
> \lim_{x\to 0^-}y
> =\lim_{x\to 0^-}\frac{(1+x)-(1-x)}{x\left(\sqrt{1+x}+\sqrt{1-x}\right)}
> =\lim_{x\to 0^-}\frac{2}{\sqrt{1+x}+\sqrt{1-x}}=1.
> $$
>
> 因此 $\lim\limits_{x\to 0}y=1$ 存在，但已知 $y(0)=0\neq 1$。故 $x=0$ 为**第一类间断点（可去间断点）**，将函数在 $x=0$ 处的定义修改为 $y(0)=1$ 即可使之在 $[-1,+\infty)$ 上连续。

**（5）** $y=\lim\limits_{n\to\infty}\dfrac{3nx}{1-nx}$.

> **补充解答**
>
> **教材答案**：$x=0$ 为可去间断点，令 $y(0)=-3$。
>
> **思路**：函数由含参数 $x$ 的极限定义，先按 $x=0$ 与 $x\neq 0$ 求出 $y(x)$ 的显式分段表达式，再找间断点。
>
> - 当 $x=0$ 时，对任意 $n\geqslant 1$ 均有 $\dfrac{3n\cdot 0}{1-0}=0$，故 $y(0)=0$。
> - 当 $x\neq 0$ 时，对充分大的 $n$（$n>\dfrac{1}{|x|}$）分母非零，分子分母同除以 $n$ 得
>
> $$
> y(x)=\lim_{n\to\infty}\frac{3x}{\frac{1}{n}-x}=-3.
> $$
>
> 因此
>
> $$
> y(x)=\begin{cases}
> -3, & x\neq 0,\\
> 0, & x=0.
> \end{cases}
> $$
>
> 于是 $\lim\limits_{x\to 0}y(x)=-3\neq 0=y(0)$，而在所有 $x\neq 0$ 处函数恒为常数 $-3$ 均连续。故 $x=0$ 为唯一间断点，属**第一类间断点（可去间断点）**；令 $y(0)=-3$ 可使之连续。

> **易错点**：不能直接把 $\dfrac{3nx}{1-nx}$ 上下同除以 $nx$ 而忽略 $x=0$——除以 $x$ 必须以 $x\neq 0$ 为前提，$x=0$ 必须单独代入，否则就会漏掉这个可去间断点。

## 第 16 题

<!-- homework-topic: 由分段函数在 x = 0 处连续确定待定常数 a, b -->

设函数

$$
f(x)=\begin{cases}
\frac{\sin ax}{\sqrt{1-\cos x}}, & x<0,\\[6pt]
b, & x=0,\\[4pt]
\frac{1}{x}\bigl[\ln x-\ln(x^2+x)\bigr], & x>0,
\end{cases}
$$

试问 $a,b$ 为何值时，$f(x)$ 为连续函数.

> **补充解答**
>
> **教材答案**：$a=\dfrac{\sqrt{2}}{2},\ b=-1$。
>
> **思路**：先看自然定义域——当 $x=-2k\pi\ (k\in\mathbb{Z}^+)$ 时分母 $\sqrt{1-\cos x}=0$，其余非零点上各分支都是初等函数，自然连续，故「$f(x)$ 在其定义域上连续」等价于在接缝 $x=0$ 处连续，即 $\lim\limits_{x\to 0^-}f(x)=f(0)=\lim\limits_{x\to 0^+}f(x)$。计算左极限时要紧盯 $\sqrt{1-\cos x}=\sqrt{2}\left|\sin\dfrac{x}{2}\right|$ 在 $x<0$ 时的**负号**。
>
> 1. **求右极限（$x\to 0^+$）**：先合并对数把 $\ln x$ 里的无穷大消掉：
>
> $$
> \begin{aligned}
> \lim_{x\to 0^+}f(x)
> &=\lim_{x\to 0^+}\frac{1}{x}\ln\frac{x}{x^2+x}
> =\lim_{x\to 0^+}\frac{1}{x}\ln\frac{1}{1+x}\\
> &=-\lim_{x\to 0^+}\frac{\ln(1+x)}{x}=-1.
> \end{aligned}
> $$
>
> 2. **求左极限（$x\to 0^-$）**：当 $-2\pi<x<0$ 时，$\sin\dfrac{x}{2}<0$，故
>
> $$
> \sqrt{1-\cos x}=\sqrt{2\sin^2\frac{x}{2}}=\sqrt{2}\left|\sin\frac{x}{2}\right|=-\sqrt{2}\sin\frac{x}{2}.
> $$
>
> 代入求左极限：
>
> $$
> \lim_{x\to 0^-}f(x)
> =\lim_{x\to 0^-}\frac{\sin ax}{-\sqrt{2}\sin\frac{x}{2}}
> =\lim_{x\to 0^-}\frac{a\cdot\frac{\sin ax}{ax}}{-\frac{\sqrt{2}}{2}\cdot\frac{\sin\frac{x}{2}}{\frac{x}{2}}}
> =-\sqrt{2}\,a.
> $$
>
> 3. **对接条件**：要使 $f(x)$ 在 $x=0$ 处连续，必须满足 $-\sqrt{2}\,a=b=-1$，解得
>
> $$
> a=\frac{\sqrt{2}}{2},\qquad b=-1.
> $$

> **易错点**：左极限中忘记给 $\left|\sin\dfrac{x}{2}\right|$ 去绝对值加负号，会把 $a$ 错算成 $-\dfrac{\sqrt{2}}{2}$。另注：在 $x=-2k\pi\ (k=1,2,\cdots)$ 处 $1-\cos x=0$ 本身不在函数自然定义域内，题意是在其自然定义域（尤其含 $0$ 的区间 $(-2\pi,+\infty)$）上连续。

## 第 17 题

<!-- homework-topic: 极限定义函数的显式化简与接缝连续条件 -->

设 $f(x)=\lim\limits_{n\to\infty}\dfrac{x^{2n-1}+ax^2+bx}{x^{2n}+1}$ 为连续函数，试确定常数 $a$ 和 $b$.

> **补充解答**
>
> **教材答案**：$a=0,\ b=1$。
>
> **思路**：先按 $|x|<1$、$|x|>1$、$x=1$、$x=-1$ 四种情形把 $f(x)$ 算成分段显式函数，再在两个分段点 $x=1$ 与 $x=-1$ 处分别列左右极限等于函数值的方程，解出 $a,b$。
>
> 1. **求 $f(x)$ 的显式表达式**：
>    - $|x|<1$：$x^{2n-1}\to 0$，$x^{2n}\to 0$，故 $f(x)=ax^2+bx$。
>    - $|x|>1$：分子分母同除以 $x^{2n}$，得
>
>      $$
>      f(x)=\lim_{n\to\infty}\frac{\frac{1}{x}+\frac{ax^2+bx}{x^{2n}}}{1+\frac{1}{x^{2n}}}=\frac{1}{x}.
>      $$
>    - $x=1$：$f(1)=\dfrac{1+a+b}{2}$。
>    - $x=-1$：因 $x^{2n-1}=-1$、$x^{2n}=1$，故 $f(-1)=\dfrac{-1+a-b}{2}$。
>
> 2. **在 $x=1$ 和 $x=-1$ 处建立连续条件**（其余点上 $f(x)$ 为多项式或 $\dfrac{1}{x}$，自然连续）：
>    - 在 $x=1$ 处：$\lim\limits_{x\to 1^+}f(x)=1$，$\lim\limits_{x\to 1^-}f(x)=a+b$，$f(1)=\dfrac{1+a+b}{2}$。三者相等当且仅当 $a+b=1$。
>    - 在 $x=-1$ 处：$\lim\limits_{x\to(-1)^-}f(x)=-1$，$\lim\limits_{x\to(-1)^+}f(x)=a-b$，$f(-1)=\dfrac{-1+a-b}{2}$。三者相等当且仅当 $a-b=-1$。
>
> 联立解得
>
> $$
> \begin{cases}
> a+b=1,\\
> a-b=-1,
> \end{cases}
> \quad\Longrightarrow\quad
> a=0,\quad b=1.
> $$
>
> 此时 $f(x)=x\ (|x|\leqslant 1)$、$f(x)=\dfrac{1}{x}\ (|x|>1)$，在 $(-\infty,+\infty)$ 上处处连续。

> **易错点**：计算 $x=-1$ 时不要把奇次幂 $x^{2n-1}$ 错算成 $+1$；另外注意 $f(\pm 1)$ 恰好等于左右极限的算术平均值，因此只需左右极限相等即可自动保证等于点值。

## 第 18 题

<!-- homework-topic: 两个分段函数之和处处连续的参数条件 -->

设有函数

$$
f(x)=\begin{cases}
x, & x<1,\\
a, & x\geqslant 1,
\end{cases}
\qquad
g(x)=\begin{cases}
b, & x<0,\\
x+2, & x\geqslant 0.
\end{cases}
$$

问当 $a,b$ 为何值时，$F(x)=f(x)+g(x)\in C(-\infty,+\infty)$.

> **补充解答**
>
> **教材答案**：$a=1,\ b=2$。
>
> **思路**：两个函数的分段点错开在 $x=0$ 与 $x=1$ 两处。可以直接把 $F(x)$ 合并成三段显式写出，也可以借「连续函数之和连续」立得结论：$f$ 在 $0$ 处连续，故 $F$ 在 $0$ 处连续等价于 $g$ 在 $0$ 处连续；$g$ 在 $1$ 处连续，故 $F$ 在 $1$ 处连续等价于 $f$ 在 $1$ 处连续。
>
> 按 $x<0$、$0\leqslant x<1$、$x\geqslant 1$ 三段写出 $F(x)=f(x)+g(x)$：
>
> $$
> F(x)=\begin{cases}
> x+b, & x<0,\\
> 2x+2, & 0\leqslant x<1,\\
> a+x+2, & x\geqslant 1.
> \end{cases}
> $$
>
> 在每个开区间 $(-\infty,0)$、$(0,1)$、$(1,+\infty)$ 内 $F(x)$ 是一次函数，必然连续。只需考察 $x=0$ 和 $x=1$：
>
> - **在 $x=0$ 处**：$\lim\limits_{x\to 0^-}F(x)=b$，$F(0)=\lim\limits_{x\to 0^+}F(x)=2$，故连续要求 $b=2$。
> - **在 $x=1$ 处**：$\lim\limits_{x\to 1^-}F(x)=4$，$F(1)=\lim\limits_{x\to 1^+}F(x)=a+3$，故连续要求 $a+3=4$，即 $a=1$。
>
> 因此当 $a=1,\ b=2$ 时，$F(x)\in C(-\infty,+\infty)$。

> **易错点**：两个分段函数的间断点**不在同一点**时，无法在同一点上互相抵消跳跃；只有当两者的断点重合在同一点时，才可能出现「各自间断但相加连续」的情形。

## 第 19 题

<!-- homework-topic: 含参分段函数在 x = 0 处的单侧连续性与间断点分类 -->

设

$$
y=\begin{cases}
x^\alpha\sin\frac{1}{x}, & x>0,\\[4pt]
e^x+\beta, & x\leqslant 0,
\end{cases}
$$

试根据不同的 $\alpha$ 和 $\beta$，讨论函数 $y$ 在 $x=0$ 处的连续性（包括左、右连续性以及间断点的类型）.

> **补充解答**
>
> **教材答案**：当 $\alpha>0,\ \beta=-1$ 时，$y$ 在 $x=0$ 连续；当 $\alpha>0,\ \beta\neq -1$ 时，$x=0$ 为第一类间断点；当 $\alpha\leqslant 0$ 时，$y$ 在 $x=0$ 为左连续，右间断（第二类）。
>
> **思路**：先算固定不变的左侧——无论 $\alpha,\beta$ 取什么值，$y(0)$ 与左极限都由 $e^x+\beta$ 决定且恒相等，所以函数在 $x=0$ 处**永远左连续**。决定性分水岭在右侧 $\lim\limits_{x\to 0^+}x^\alpha\sin\dfrac{1}{x}$：当 $\alpha>0$ 时有界量 $\sin\dfrac{1}{x}$ 被无穷小 $x^\alpha$ 压向 $0$；当 $\alpha\leqslant 0$ 时振幅不再趋于 $0$，右极限不存在。
>
> 1. **左极限与函数值**：对任意 $\alpha,\beta\in\mathbb{R}$，
>
> $$
> \lim_{x\to 0^-}y=\lim_{x\to 0^-}(e^x+\beta)=1+\beta=y(0),
> $$
>
> 故函数在 $x=0$ 处**恒左连续**。
>
> 2. **右极限按 $\alpha$ 分类**：
>    - **情形一：$\alpha>0$**。因 $\left|x^\alpha\sin\dfrac{1}{x}\right|\leqslant x^\alpha\xrightarrow{x\to 0^+}0$，由夹逼定理得 $\lim\limits_{x\to 0^+}y=0$。再按 $\beta$ 与 $-1$ 的关系细分为两类：
>      - 若 $\alpha>0$ 且 $\beta=-1$，则 $\lim\limits_{x\to 0^-}y=y(0)=0=\lim\limits_{x\to 0^+}y$，函数在 $x=0$ 处**连续**（既左连续又右连续）。
>      - 若 $\alpha>0$ 且 $\beta\neq -1$，则 $\lim\limits_{x\to 0^-}y=y(0)=1+\beta\neq 0=\lim\limits_{x\to 0^+}y$，函数在 $x=0$ 处**左连续、右不连续**，$x=0$ 为**第一类间断点（跳跃间断点）**。
>    - **情形二：$\alpha\leqslant 0$**（对任意 $\beta\in\mathbb{R}$）。取两列趋于 $0^+$ 的点列：
>      - $x_k=\dfrac{1}{k\pi}\to 0^+$，有 $y(x_k)=0$；
>      - $x'_k=\dfrac{1}{2k\pi+\frac{\pi}{2}}\to 0^+$，有 $y(x'_k)=\left(2k\pi+\dfrac{\pi}{2}\right)^{-\alpha}$（$\alpha=0$ 时恒为 $1$，$\alpha<0$ 时趋于 $+\infty$）。
>
>      两列函数值极限不同，故 $\lim\limits_{x\to 0^+}y$ 不存在（$\alpha=0$ 时在 $[-1,1]$ 内有界振荡，$\alpha<0$ 时无界振荡）。因此函数在 $x=0$ 处**左连续、右不连续**，$x=0$ 为**第二类间断点（振荡间断点）**。

![第 19 题参数 α 与 β 决定 x = 0 处连续、跳跃与振荡间断的三情形对照图（图 1）](/images/campus-mathematical-analysis/rev02-q19-param-continuity.svg)

![第 19 题参数 α 与 β 决定 x = 0 处连续、跳跃与振荡间断的三情形对照图（图 2）](/images/campus-mathematical-analysis/rev02-q19-param-continuity-2.svg)

![第 19 题参数 α 与 β 决定 x = 0 处连续、跳跃与振荡间断的三情形对照图（图 3）](/images/campus-mathematical-analysis/rev02-q19-param-continuity-3.svg)

*读图说明：左支蓝线 $e^x+\beta$ 始终以实心点落在 $(0,1+\beta)$，保持左连续；右支振幅由金色虚线包络 $\pm x^\alpha$ 锁住——$\alpha>0$ 时包络收拢于原点，$\alpha\leqslant 0$ 时包络不再收拢导致无限振荡。*

> **易错点**：题目括号里明确要求讨论「包括左、右连续性以及间断点的类型」，答完分类后一定要点出**在所有情形下 $x=0$ 处均左连续**；另外 $\alpha=0$ 归入第二类间断点，不要误以为 $x^0=1$ 就能让极限存在。

## 第 20 题

<!-- homework-topic: 由连续函数控制绝对值证明 f(x) 在 x = 0 处连续 -->

设函数 $\varphi(x)$ 在 $x=0$ 处连续，且 $\varphi(0)=0$，$|f(x)|\leqslant\varphi(x)$. 证明 $f(x)$ 在 $x=0$ 处连续.

> **补充解答**
>
> **思路**：连续性包含两件事——确定 $f(0)$ 的值，以及证明 $\lim\limits_{x\to 0}f(x)=f(0)$。把 $x=0$ 代入不等式 $|f(x)|\leqslant\varphi(x)$ 立刻钉死 $f(0)=0$，再对 $-\varphi(x)\leqslant f(x)\leqslant\varphi(x)$ 用夹逼定理即可。
>
> **证明**：在不等式 $|f(x)|\leqslant\varphi(x)$ 中令 $x=0$，得
>
> $$
> 0\leqslant|f(0)|\leqslant\varphi(0)=0
> \quad\Longrightarrow\quad
> f(0)=0.
> $$
>
> 又对定义域内任意 $x$，由 $|f(x)|\leqslant\varphi(x)$ 有
>
> $$
> -\varphi(x)\leqslant f(x)\leqslant\varphi(x).
> $$
>
> 因为 $\varphi(x)$ 在 $x=0$ 处连续且 $\varphi(0)=0$，故
>
> $$
> \lim_{x\to 0}\bigl(-\varphi(x)\bigr)=0,\qquad \lim_{x\to 0}\varphi(x)=\varphi(0)=0.
> $$
>
> 由夹逼定理得
>
> $$
> \lim_{x\to 0}f(x)=0=f(0).
> $$
>
> 因此 $f(x)$ 在 $x=0$ 处连续。

> **易错点**：不能只证 $\lim\limits_{x\to 0}f(x)=0$ 而不先由 $0\leqslant|f(0)|\leqslant\varphi(0)=0$ 推出 $f(0)=0$——缺少 $f(0)=0$ 就不能断言极限值等于函数值。

## 第 21 题

<!-- homework-topic: 柯西函数方程由原点连续推全体实数连续 -->

设 $f(x)$ 满足 $f(x+y)=f(x)+f(y)$，且 $f(x)$ 在 $x=0$ 处连续. 证明 $f(x)$ 在任意 $x$ 处都连续.

> **补充解答**
>
> **思路**：要证 $f$ 在任意点 $x_0$ 连续，就是证增量 $\Delta y=f(x_0+\Delta x)-f(x_0)$ 在 $\Delta x\to 0$ 时趋于 $0$。可加性 $f(x_0+\Delta x)=f(x_0)+f(\Delta x)$ 恰好把 $f(x_0)$ 消掉，直接把「任意点的增量」平移回「原点处的函数值 $f(\Delta x)$」。
>
> **证明**：在 $f(x+y)=f(x)+f(y)$ 中令 $x=y=0$，得
>
> $$
> f(0)=f(0)+f(0)
> \quad\Longrightarrow\quad
> f(0)=0.
> $$
>
> 因为 $f(x)$ 在 $x=0$ 处连续，所以
>
> $$
> \lim_{\Delta x\to 0}f(\Delta x)=f(0)=0.
> $$
>
> 任取 $x_0\in(-\infty,+\infty)$。由题设函数方程，对任意增量 $\Delta x$ 均有
>
> $$
> f(x_0+\Delta x)-f(x_0)=f(\Delta x).
> $$
>
> 令 $\Delta x\to 0$，得
>
> $$
> \lim_{\Delta x\to 0}\bigl[f(x_0+\Delta x)-f(x_0)\bigr]
> =\lim_{\Delta x\to 0}f(\Delta x)=0,
> $$
>
> 即 $\lim\limits_{\Delta x\to 0}f(x_0+\Delta x)=f(x_0)$。因此 $f(x)$ 在任意 $x_0$ 处都连续。

> **易错点**：第一步必须先推出 $f(0)=0$，才能把「在 $x=0$ 处连续」转化为 $\lim\limits_{\Delta x\to 0}f(\Delta x)=0$；不能默认 $f(0)=0$ 而不加证明。

> **理解关键**　加法关系把任意一点的增量化为 $f(x+h)-f(x)=f(h)$。因此在原点控制一次误差，就能在每个点使用同一估计。

## 第 22 题

<!-- homework-topic: 周期函数在 +∞ 趋于零则恒为零 -->

设 $f(x)$ 是周期函数，且 $\lim\limits_{x\to+\infty}f(x)=0$. 试证明 $f(x)\equiv 0$.

> **补充解答**
>
> **思路**：周期函数把任意一点 $x_0$ 处的取值 $f(x_0)$ 不断复制到向右延伸的点列 $x_0+nT\to+\infty$ 上。既然函数在 $+\infty$ 处极限为 $0$，那么这条常数列 $f(x_0+nT)\equiv f(x_0)$ 的极限既是 $f(x_0)$ 又是 $0$，立刻迫使 $f(x_0)=0$。
>
> **证明**：设 $f(x)$ 的一个正周期为 $T>0$（若原周期 $T<0$，取 $-T>0$ 仍为周期），则对任意 $x\in\mathbb{R}$ 及正整数 $n$ 均有 $f(x+nT)=f(x)$。
>
> 任取 $x_0\in\mathbb{R}$，构造点列 $x_n=x_0+nT\ (n=1,2,\cdots)$。由于 $T>0$，当 $n\to\infty$ 时 $x_n\to+\infty$。
>
> - 一方面，由海涅定理（归结原则）与 $\lim\limits_{x\to+\infty}f(x)=0$，有
>
> $$
> \lim_{n\to\infty}f(x_n)=0.
> $$
>
> - 另一方面，由周期性，$f(x_n)=f(x_0+nT)=f(x_0)$ 对一切 $n$ 恒成立，故
>
> $$
> \lim_{n\to\infty}f(x_n)=f(x_0).
> $$
>
> 由数列极限的唯一性得 $f(x_0)=0$。因 $x_0$ 任意，故 $f(x)\equiv 0$。

> **易错点**：必须说明周期 $T>0$，才能保证 $x_0+nT\to+\infty$（若周期为 $0$ 则 $x_0+nT$ 不会趋于 $+\infty$；周期函数定义中周期是非零常数，取正周期即可）。

> **理解关键**　固定任意一点 $x$，沿 $x+nT$ 走向正无穷。周期性让函数值始终等于 $f(x)$，极限条件又要求这列常数趋于零。

## 第 23 题

<!-- homework-topic: 连续函数在两相邻实根之间保号（反证法与零点定理） -->

设 $f(x)$ 为连续函数，$x_1$ 和 $x_2$（$x_1<x_2$）是方程 $f(x)=0$ 的相邻的两个根. 又存在点 $c\in(x_1,x_2)$，使 $f(c)>0$. 证明在区间 $(x_1,x_2)$ 内有 $f(x)>0$.

> **补充解答**
>
> **思路**：「$x_1$ 和 $x_2$ 是相邻的两个根」意味着在开区间 $(x_1,x_2)$ 内**不再存在** $f(x)=0$ 的根。一旦假设区间内存在某点 $x_0$ 使 $f(x_0)<0$，它就与 $f(c)>0$ 构成异号端点，零点定理立刻在 $x_0$ 与 $c$ 之间造出一个新根，与「相邻」矛盾。因此用反证法最直接。
>
> **证明**：因为 $x_1,x_2\ (x_1<x_2)$ 是方程 $f(x)=0$ 的相邻两个根，所以在开区间 $(x_1,x_2)$ 内处处有 $f(x)\neq 0$。
>
> 用反证法：假设存在 $x_0\in(x_1,x_2)$ 使得 $f(x_0)\leqslant 0$。由 $f(x_0)\neq 0$ 知必有 $f(x_0)<0$。又已知 $f(c)>0$，故 $x_0\neq c$。
>
> 记闭区间 $I=[\min\{x_0,c\},\,\max\{x_0,c\}]$，则 $I\subset(x_1,x_2)$。因为 $f(x)$ 在闭区间 $I$ 上连续，且两端点函数值异号（$f(x_0)f(c)<0$），由连续函数的零点定理，存在 $\xi$ 严格介于 $x_0$ 与 $c$ 之间，使得
>
> $$
> f(\xi)=0.
> $$
>
> 因为 $x_0,c\in(x_1,x_2)$，所以 $\xi\in(x_1,x_2)$，这与「$x_1,x_2$ 是 $f(x)=0$ 的相邻两个根」矛盾。
>
> 从而假设不成立，在区间 $(x_1,x_2)$ 内恒有 $f(x)>0$。

> **易错点**：$x_0$ 与 $c$ 的大小关系未知，写闭区间时不要默认 $x_0<c$，用 $[\min\{x_0,c\},\,\max\{x_0,c\}]$ 或分 $x_0<c$ 与 $x_0>c$ 两种情形写出才严谨。

## 第 24 题

<!-- homework-topic: 去分母化多项式后用零点定理定位分式方程的根 -->

证明方程 $\dfrac{5}{x-1}+\dfrac{7}{x-2}+\dfrac{16}{x-3}=0$ 有一根介于 $1$ 与 $2$ 之间，另一根介于 $2$ 与 $3$ 之间.

> **补充解答**
>
> **思路**：不能把方程左端直接记成 $g(x)$ 就在 $[1,2]$ 上套零点定理，因为 $g(x)$ 在端点 $x=1,2,3$ **无定义**（不连续）。最干净的办法是**去分母**：在 $x\neq 1,2,3$ 时原方程与多项式方程 $P(x)=0$ 同解，而多项式在闭区间 $[1,2]$、$[2,3]$ 上处处连续，只需算出 $P(1)$、$P(2)$、$P(3)$ 的正负号即可。
>
> **证明**：方程左端在 $x=1,2,3$ 处无定义，故 $1,2,3$ 均不是原方程的根。当 $x\neq 1,2,3$ 时，两边同乘 $(x-1)(x-2)(x-3)\neq 0$，原方程等价于
>
> $$
> P(x)=5(x-2)(x-3)+7(x-1)(x-3)+16(x-1)(x-2)=0.
> $$
>
> $P(x)$ 是二次多项式（展开为 $28x^2-101x+83$），在 $(-\infty,+\infty)$ 上处处连续。分别计算 $x=1,2,3$ 处的函数值（其余两项自动归零）：
>
> $$
> \begin{aligned}
> P(1)&=5(1-2)(1-3)=10>0,\\
> P(2)&=7(2-1)(2-3)=-7<0,\\
> P(3)&=16(3-1)(3-2)=32>0.
> \end{aligned}
> $$
>
> - 在闭区间 $[1,2]$ 上，$P(x)$ 连续且 $P(1)P(2)=-70<0$，由零点定理，存在 $\xi_1\in(1,2)$ 使 $P(\xi_1)=0$。
> - 在闭区间 $[2,3]$ 上，$P(x)$ 连续且 $P(2)P(3)=-224<0$，由零点定理，存在 $\xi_2\in(2,3)$ 使 $P(\xi_2)=0$。
>
> 因为 $\xi_1\in(1,2)$、$\xi_2\in(2,3)$ 均不等于 $1,2,3$，所以分母 $(x-1)(x-2)(x-3)$ 在 $\xi_1,\xi_2$ 处均非零，回除即知 $\xi_1,\xi_2$ 都是原方程的根。

![第 24 题原分式 g(x) 渐近线跳变与去分母多项式 P(x) 闭区间异号对照图（图 1）](/images/campus-mathematical-analysis/rev02-q24-pole-roots.svg)

![第 24 题原分式 g(x) 渐近线跳变与去分母多项式 P(x) 闭区间异号对照图（图 2）](/images/campus-mathematical-analysis/rev02-q24-pole-roots-2.svg)

*读图说明：上图 $g(x)$ 在两条相邻渐近线之间从 $+\infty$ 连续降到 $-\infty$，必穿过 $x$ 轴，但端点处无定义；下图乘去分母得到光滑抛物线 $P(x)$，在 $x=1,2,3$ 处取值 $+10,-7,+32$ 依次异号，可直接用闭区间零点定理锁定同一对实根 $\xi_1\approx 1.27$ 与 $\xi_2\approx 2.34$。*

> **易错点**：证完 $P(\xi_1)=P(\xi_2)=0$ 后，必须点明 $\xi_1,\xi_2\notin\{1,2,3\}$（不会使原分母为零），才完成与原分式方程的等价回代。

> **理解关键**　原分式在分母为零处没有定义，不能跨过这些点直接用零点定理。去分母后检查多项式在端点的符号，再确认区间内部没有被乘掉的零分母。

## 第 25 题

<!-- homework-topic: 等价无穷小与幂指极限综合计算（5 小题） -->

求下列极限：

**（1）** $\lim\limits_{x\to 0}\dfrac{\ln\cos ax}{\ln\cos bx}$；

> **补充解答**
>
> **教材答案**：$\dfrac{a^2}{b^2}$。
>
> **思路**：题面隐含 $b\neq 0$（否则分母恒为零）。把 $\ln\cos u$ 改写成 $\ln\bigl[1+(\cos u-1)\bigr]$，连续使用两个基本等价无穷小 $\ln(1+v)\sim v$ 与 $1-\cos u\sim\dfrac{1}{2}u^2$，分子分母立即可化简。
>
> 设 $b\neq 0$。
> - 若 $a=0$，分子 $\ln\cos 0=0$ 恒为零，而在 $x=0$ 的充分小去心邻域内分母 $\ln\cos bx\neq 0$，故原极限为 $0=\dfrac{0^2}{b^2}$。
> - 若 $a\neq 0$，当 $x\to 0$ 时 $\cos ax-1\to 0$、$\cos bx-1\to 0$，有
>
> $$
> \ln\cos ax=\ln\bigl[1+(\cos ax-1)\bigr]\sim\cos ax-1\sim-\frac{1}{2}a^2x^2,
> $$
>
> $$
> \ln\cos bx=\ln\bigl[1+(\cos bx-1)\bigr]\sim\cos bx-1\sim-\frac{1}{2}b^2x^2.
> $$
>
> 因此
>
> $$
> \lim_{x\to 0}\frac{\ln\cos ax}{\ln\cos bx}
> =\lim_{x\to 0}\frac{-\frac{1}{2}a^2x^2}{-\frac{1}{2}b^2x^2}
> =\frac{a^2}{b^2}.
> $$

> **易错点**：不要把 $1-\cos ax$ 错等价成 $\dfrac{1}{2}ax^2$——自变量是 $ax$，平方后系数是 $a^2$ 而非 $a$。

**（2）** $\lim\limits_{x\to 0}\dfrac{\sqrt{1+x\sin x}-1}{e^{x^2}-1}$；

> **补充解答**
>
> **教材答案**：$\dfrac{1}{2}$。
>
> **思路**：分子分母均为单独一项，直接套 $(1+u)^{\frac{1}{2}}-1\sim\dfrac{1}{2}u$、$\sin x\sim x$ 与 $e^v-1\sim v$。
>
> 当 $x\to 0$ 时，$x\sin x\sim x^2\to 0$，于是
>
> $$
> \sqrt{1+x\sin x}-1\sim\frac{1}{2}x\sin x\sim\frac{1}{2}x^2,\qquad e^{x^2}-1\sim x^2.
> $$
>
> 因此
>
> $$
> \lim_{x\to 0}\frac{\sqrt{1+x\sin x}-1}{e^{x^2}-1}
> =\lim_{x\to 0}\frac{\frac{1}{2}x^2}{x^2}
> =\frac{1}{2}.
> $$

**（3）** $\lim\limits_{x\to 0}\dfrac{\sqrt[n]{1+\alpha x}-\sqrt[m]{1+\beta x}}{x}\ \left(\dfrac{\alpha}{n}\neq\dfrac{\beta}{m}\right)$；

> **补充解答**
>
> **教材答案**：$\dfrac{\alpha}{n}-\dfrac{\beta}{m}$。
>
> **思路**：分子两项在 $x=0$ 时都趋于 $1$，添减 $1$ 拆成两项各自除以 $x$，再对每一项单独用 $(1+u)^{\frac{1}{k}}-1\sim\dfrac{1}{k}u$（若 $\alpha=0$ 或 $\beta=0$ 则该项恒为 $0$，极限仍为 $0$）。
>
> $$
> \lim_{x\to 0}\frac{\sqrt[n]{1+\alpha x}-\sqrt[m]{1+\beta x}}{x}
> =\lim_{x\to 0}\frac{(1+\alpha x)^{\frac{1}{n}}-1}{x}
> -\lim_{x\to 0}\frac{(1+\beta x)^{\frac{1}{m}}-1}{x}.
> $$
>
> 利用 $\lim\limits_{x\to 0}\dfrac{(1+cx)^{\frac{1}{k}}-1}{x}=\dfrac{c}{k}$（对任意实数 $c$ 与正整数 $k$ 均成立，包括 $c=0$），得两项极限分别为 $\dfrac{\alpha}{n}$ 和 $\dfrac{\beta}{m}$，故
>
> $$
> \lim_{x\to 0}\frac{\sqrt[n]{1+\alpha x}-\sqrt[m]{1+\beta x}}{x}
> =\frac{\alpha}{n}-\frac{\beta}{m}.
> $$

> **易错点**：题干注明 $\dfrac{\alpha}{n}\neq\dfrac{\beta}{m}$，是因为若把分子整体当作一阶无穷小做等价替换，需要主项系数不为零；实际上先拆成两个极限相减，即便 $\dfrac{\alpha}{n}=\dfrac{\beta}{m}$ 也能直接算出极限为 $0$。

**（4）** $\lim\limits_{x\to 0}\left(\dfrac{a^x+b^x+c^x}{3}\right)^{\frac{1}{x}}\ (a>0,b>0,c>0)$；

> **补充解答**
>
> **教材答案**：$\sqrt[3]{abc}$。
>
> **思路**：先看类型——当 $x\to 0$ 时底数趋于 $\dfrac{1+1+1}{3}=1$、指数趋于 $\infty$，是标准 $1^\infty$ 型（注意与第 6 题分母为 $5$ 的情形区分）。取指数对数化为 $\exp\left(\dfrac{1}{x}\ln\bigl(1+u(x)\bigr)\right)$，再把 $a^x+b^x+c^x-3$ 拆成 $(a^x-1)+(b^x-1)+(c^x-1)$，利用 $\lim\limits_{x\to 0}\dfrac{k^x-1}{x}=\ln k$ 即可。
>
> 记 $u(x)=\dfrac{a^x+b^x+c^x}{3}-1=\dfrac{(a^x-1)+(b^x-1)+(c^x-1)}{3}$，则当 $x\to 0$ 时 $u(x)\to 0$。若 $a=b=c=1$，原式恒等于 $1=\sqrt[3]{abc}$；若 $a,b,c$ 不全为 $1$，定义辅助连续函数 $\phi(u)=\dfrac{\ln(1+u)}{u}\ (u\neq 0)$、$\phi(0)=1$，则对一切靠近 $0$ 的 $x\neq 0$（无论 $u(x)$ 是否取零）均有
>
> $$
> \frac{1}{x}\ln\frac{a^x+b^x+c^x}{3}
> =\frac{\ln\bigl(1+u(x)\bigr)}{x}
> =\phi\bigl(u(x)\bigr)\cdot\frac{u(x)}{x}.
> $$
>
> 因 $\lim\limits_{x\to 0}\phi\bigl(u(x)\bigr)=\phi(0)=1$，且
>
> $$
> \lim_{x\to 0}\frac{u(x)}{x}
> =\frac{1}{3}\lim_{x\to 0}\left(\frac{a^x-1}{x}+\frac{b^x-1}{x}+\frac{c^x-1}{x}\right)
> =\frac{\ln a+\ln b+\ln c}{3}
> =\ln\sqrt[3]{abc},
> $$
>
> 所以指数部分极限为 $\ln\sqrt[3]{abc}$，从而原极限为
>
> $$
> \lim_{x\to 0}\left(\frac{a^x+b^x+c^x}{3}\right)^{\frac{1}{x}}
> =e^{\ln\sqrt[3]{abc}}
> =\sqrt[3]{abc}.
> $$

> **易错点**：指数部分算出来是 $\ln\sqrt[3]{abc}$，最后别忘取回 $e^{\ln\sqrt[3]{abc}}=\sqrt[3]{abc}$；此外，通过辅助函数 $\phi(u)$ 处理 $\ln(1+u(x))$ 可以同时严密覆盖 $abc=1$ 时 $u(x)$ 靠近零点的情形（若直接硬除以 $u(x)$ 须先验证 $u(x)\neq 0$）。

**（5）** $\lim\limits_{x\to 0}\dfrac{xe^{2x}(e^{2x}-1)^2\arcsin x^2}{\left(\sqrt[4]{1+x^4}-1\right)\ln(1+8x)}$.

> **补充解答**
>
> **教材答案**：$2$。
>
> **思路**：分子分母全部由乘积因子构成，没有顶层加减法，因此可以放心逐个因子做等价无穷小代换，并先把极限为 $1$ 的非零因子 $e^{2x}$ 单独提出来。
>
> 当 $x\to 0$ 时，各因子的等价无穷小或极限为：
>
> $$
> e^{2x}\to 1,\qquad
> (e^{2x}-1)^2\sim(2x)^2=4x^2,\qquad
> \arcsin x^2\sim x^2,
> $$
>
> $$
> \sqrt[4]{1+x^4}-1\sim\frac{1}{4}x^4,\qquad
> \ln(1+8x)\sim 8x.
> $$
>
> 逐项代入得
>
> $$
> \lim_{x\to 0}\frac{xe^{2x}(e^{2x}-1)^2\arcsin x^2}{\left(\sqrt[4]{1+x^4}-1\right)\ln(1+8x)}
> =\lim_{x\to 0}\frac{x\cdot 1\cdot 4x^2\cdot x^2}{\frac{1}{4}x^4\cdot 8x}
> =\lim_{x\to 0}\frac{4x^5}{2x^5}
> =2.
> $$

> **易错点**：$(e^{2x}-1)^2$ 平方后系数是 $2^2=4$ 不是 $2$；$\sqrt[4]{1+x^4}-1$ 的系数是 $\dfrac{1}{4}$ 不是 $4$；最外层的 $e^{2x}\to 1$ 不要和 $e^{2x}-1\sim 2x$ 搞混。

## 总结

1. **先分清自变量的去向。** 左右极限不同会产生跳跃。判断垂直渐近线时，还要确认至少一侧的函数值趋向无穷。
2. **把极限定义用于误差估计。** 乘积可先控制一个因子的大小，再缩小另一个因子的误差。根式先确认定义域，再有理化。
3. **选择能应用定理的区间。** 用零点定理前检查闭区间上的连续性和端点异号。等价无穷小可在乘除中替换，相减时须留意低阶项抵消。
