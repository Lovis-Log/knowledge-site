---
slug: "35-stage-assessment"
title: "数学分析阶段测试"
summary: "13 道题涵盖数列与函数极限、连续和求导，附参考答案与评分要点。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "阶段测试"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "数学分析阶段测试试卷.pdf", "url": "https://drive.google.com/file/d/1Lo3x8fjbGXEeTHzx2I19pCJv_Dt1gHOO/view?usp=drivesdk"}]
---

《数学分析》阶段测试试卷。考试范围：数列极限 · 函数极限与连续 · 函数求导。考试时间 90 分钟，满分 100 分。全卷三大题，共 13 小题。

各题解答和评分标准取自原卷第 3–4 页。

## 一、填空题（本大题共 6 小题，每小题 4 分，共 24 分）

### 第 1 题（4 分）

**原题**：$\displaystyle\lim_{n\to\infty}\left(\sqrt{n^{2}+n}-n\right)=\underline{\qquad}$。

**解答**：$\dfrac12$（分子有理化）。

> **补充解答**
>
> $$
> \sqrt{n^{2}+n}-n=\frac{n}{\sqrt{n^{2}+n}+n}=\frac{1}{\sqrt{1+\frac1n}+1}\longrightarrow\frac{1}{2}.
> $$

### 第 2 题（4 分）

**原题**：$\displaystyle\lim_{x\to0}\frac{1-\cos x}{x^{2}}=\underline{\qquad}$。

**解答**：$\dfrac12$。

> **补充解答**：由 $1-\cos x\sim\dfrac{x^{2}}{2}$ 得极限 $\dfrac12$。也可用 $1-\cos x=2\sin^{2}\dfrac x2$ 和 $\dfrac{\sin(\dfrac{x}{2})}{\dfrac{x}{2}}\to1$。

### 第 3 题（4 分）

**原题**：$\displaystyle\lim_{x\to\infty}\left(1+\frac{2}{x}\right)^{x}=\underline{\qquad}$。

**解答**：$e^{2}$。

> **补充解答**：取 $u=\dfrac2x$，用 $\lim\limits_{u\to0}(1+u)^{\frac{1}{u}}=e$：
>
> $$
> \left(1+\frac2x\right)^{x}=\left[\left(1+\frac2x\right)^{\frac{x}{2}}\right]^{2}\longrightarrow e^{2}.
> $$

### 第 4 题（4 分）

**原题**：设 $f(x)=\dfrac{\sin x}{x}\ (x\ne0)$，$f(0)=a$。若 $f(x)$ 在 $x=0$ 处连续，则 $a=\underline{\qquad}$。

**解答**：$a=1$（$\lim\limits_{x\to0}\dfrac{\sin x}{x}=1$）。

### 第 5 题（4 分）

**原题**：设 $y=x^{x}$，则 $\dfrac{dy}{dx}=\underline{\qquad}$。

**解答**：$\dfrac{dy}{dx}=x^{x}\left(\ln x+1\right)$。

> **补充解答**：把 $y$ 写成 $e^{x\ln x}$，再用链式法则：
>
> $$
> y'=e^{x\ln x}\left(\ln x+x\cdot\frac1x\right)=x^{x}(\ln x+1),\qquad x>0 .
> $$

> **易错点**　底数和指数都随 $x$ 变化。求导时，$x\ln x$ 的两项分别贡献 $\ln x$ 和 $1$，只套幂函数公式会漏掉前一项。

### 第 6 题（4 分）

**原题**：设 $f(x)=\arctan x$，则 $f'(1)=\underline{\qquad}$。

**解答**：$\dfrac12$（$f'(x)=\dfrac{1}{1+x^{2}}$，$f'(1)=\dfrac12$）。

## 二、计算题（本大题共 3 小题，每小题 8 分，共 24 分）

### 第 7 题（8 分）

**原题**：求极限 $\displaystyle\lim_{x\to0}\frac{\tan x-\sin x}{x^{3}}$。

**解答**：$\tan x-\sin x=\sin x\left(\dfrac1{\cos x}-1\right)=\sin x\cdot\dfrac{1-\cos x}{\cos x}$，于是

$$
\lim_{x\to0}\frac{\tan x-\sin x}{x^{3}}=\lim_{x\to0}\frac{\sin x}{x}\cdot\frac{1-\cos x}{x^{2}}\cdot\frac{1}{\cos x}=1\cdot\frac12\cdot1=\frac12 .
$$

**评分标准**：三角恒等变形 3 分，拆分后取极限 3 分，结果 2 分（用等价无穷小或泰勒展开亦可）。

> **补充解答**　泰勒展开到三阶，$\tan x=x+\dfrac{x^3}{3}+o(x^3)$，$\sin x=x-\dfrac{x^3}{6}+o(x^3)$。相减后首个非零项为 $\dfrac{x^3}{2}$，极限为 $\dfrac12$。

> **易错点**　$\tan x$ 和 $\sin x$ 都与 $x$ 等价，但一阶项在相减时恰好抵消。直接用 $x$ 替换两项会把决定极限的三阶项也消掉。

### 第 8 题（8 分）

**原题**：设函数 $y=y(x)$ 由方程 $y=1+xe^{y}$ 确定，求 $\dfrac{dy}{dx}$ 与 $\dfrac{d^{2}y}{dx^{2}}$。

**解答**：两边对 $x$ 求导（$y$ 是 $x$ 的函数）：

$$
y'=e^{y}+xe^{y}y',
$$

整理得 $y'\left(1-xe^{y}\right)=e^{y}$。由原方程 $xe^{y}=y-1$，故 $1-xe^{y}=2-y$，于是

$$
\frac{dy}{dx}=\frac{e^{y}}{2-y}.
$$

再对 $x$ 求导：

$$
y''=\frac{e^{y}y'(2-y)+e^{y}y'}{(2-y)^{2}}=\frac{e^{y}y'(3-y)}{(2-y)^{2}},
$$

代入 $y'=\dfrac{e^{y}}{2-y}$：

$$
\frac{d^{2}y}{dx^{2}}=\frac{e^{2y}(3-y)}{(2-y)^{3}} .
$$

**评分标准**：隐函数求导正确 3 分，化简 $\dfrac{dy}{dx}$ 2 分，二阶导 3 分。

> **理解关键**　把 $xe^y$ 换成 $y-1$，就能把一阶导数写成只含 $y$ 的函数。第二次对 $x$ 求导时还要乘上 $y'$。

> **易错点**　除以 $2-y$ 前须排除 $y=2$。此时 $x=e^{-2}$，若存在有限的 $y'$，则求导后的方程要求 $0\cdot y'=e^2$，矛盾。

### 第 9 题（8 分）

**原题**：求极限 $\displaystyle\lim_{n\to\infty}\left(\frac{1}{\sqrt{n^{2}+1}}+\frac{1}{\sqrt{n^{2}+2}}+\cdots+\frac{1}{\sqrt{n^{2}+n}}\right)$。

**解答**：记

$$
S_n=\frac{1}{\sqrt{n^{2}+1}}+\frac{1}{\sqrt{n^{2}+2}}+\cdots+\frac{1}{\sqrt{n^{2}+n}}.
$$

对每个 $k=1,2,\cdots,n$，有

$$
\frac{1}{\sqrt{n^{2}+n}}\le\frac{1}{\sqrt{n^{2}+k}}\le\frac{1}{n},
$$

共 $n$ 项，相加得

$$
\frac{n}{\sqrt{n^{2}+n}}\le S_n\le 1 .
$$

下界趋于 $1$：

$$
\lim_{n\to\infty}\frac{n}{\sqrt{n^{2}+n}}=\lim_{n\to\infty}\frac{1}{\sqrt{1+\frac1n}}=1 .
$$

由夹逼定理，$\lim\limits_{n\to\infty}S_n=1$。

**评分标准**：建立上下界 3 分，求两端极限 3 分，夹逼结论 2 分。

> **理解关键**　每项都趋于零，项数却在增加。把每项夹在两个与 $k$ 无关的量之间，再乘以 $n$，就能看出总和的量级。

## 三、证明题（本大题共 4 小题，共 52 分）

### 第 10 题（12 分）$\varepsilon$–$N$ 语言

**原题**：用 $\varepsilon-N$ 语言证明：$\displaystyle\lim_{n\to\infty}\frac{2n+1}{3n-1}=\frac23$。

**证明**

$$
\left|\frac{2n+1}{3n-1}-\frac23\right|=\left|\frac{3(2n+1)-2(3n-1)}{3(3n-1)}\right|=\frac{5}{3(3n-1)} .
$$

任给 $\varepsilon>0$，取

$$
N=\left[\frac{5}{9\varepsilon}+\frac13\right].
$$

当 $n>N$ 时，因 $n$ 为整数，$n\ge N+1>\dfrac{5}{9\varepsilon}+\dfrac13$，故

$$
3(3n-1)=9n-3>9\left(\frac{5}{9\varepsilon}+\frac13\right)-3=\frac{5}{\varepsilon},
$$

从而

$$
\left|\frac{2n+1}{3n-1}-\frac23\right|=\frac{5}{3(3n-1)}<\varepsilon .
$$

按定义，$\lim\limits_{n\to\infty}\dfrac{2n+1}{3n-1}=\dfrac23$。

**评分标准**：放缩误差项 6 分，选取 $N$ 4 分，结论 2 分。

> **理解关键**　从目标 $\dfrac{5}{9n-3}<\varepsilon$ 反解出 $n>\dfrac{5}{9\varepsilon}+\dfrac13$。题中要求 $n>N$，取下整即可。若改成 $n\ge N$，取下整后再加一，才能保证严格不等式。

### 第 11 题（12 分）递推数列收敛

**原题**：设数列 $\{x_n\}$ 满足 $x_1=\sqrt2$，$x_{n+1}=\sqrt{2+x_n}\ (n\ge1)$。证明 $\{x_n\}$ 收敛并求其极限。

**证明**

**（1）有界性。** $x_1=\sqrt2<2$。若 $x_n<2$，则

$$
x_{n+1}=\sqrt{2+x_n}<\sqrt{4}=2,
$$

且显然 $x_{n+1}>0$。由归纳法，对一切 $n$ 有 $0<x_n<2$。

**（2）单调性。** 由 $x_n>0$，

$$
x_{n+1}^{2}-x_n^{2}=(2+x_n)-x_n^{2}=(2-x_n)(x_n+1)>0,
$$

故 $x_{n+1}>x_n$，$\{x_n\}$ 单调递增。

**（3）求极限。** 单调递增且有上界，故收敛。设 $\lim\limits_{n\to\infty}x_n=L$，在 $x_{n+1}=\sqrt{2+x_n}$ 两边取极限（根号函数连续）：

$$
L=\sqrt{2+L}\ \Longrightarrow\ L^{2}-L-2=0\ \Longrightarrow\ L=2\ \text{或}\ L=-1 .
$$

由 $L\ge x_1=\sqrt2>0$，得 $L=2$。

**结论**：$\lim\limits_{n\to\infty}x_n=2$。

**评分标准**：有界性 4 分，单调性 4 分，求极限 4 分。

> **补充证明**　由 $x_n>0$，有
>
> $$
> |x_{n+1}-2|=\frac{|x_n-2|}{\sqrt{2+x_n}+2}\le\frac12|x_n-2|.
> $$
>
> 逐次使用这个不等式，得 $|x_n-2|\le 2^{1-n}|x_1-2|\to0$，所以 $x_n\to2$。

> **理解关键**　先解不动点方程可以猜出上界 $2$。要证明收敛，还需说明数列单调有界，或直接证明到 $2$ 的距离趋于零。

### 第 12 题（14 分）不动点存在

**原题**：设 $f(x)$ 在 $[a,b]$ 上连续，且 $f(a)<a$，$f(b)>b$。证明存在 $\xi\in(a,b)$ 使得 $f(\xi)=\xi$。

**证明**：令

$$
g(x)=f(x)-x,\qquad x\in[a,b].
$$

$f$ 与 $x$ 都在 $[a,b]$ 上连续，故 $g$ 在 $[a,b]$ 上连续，且

$$
g(a)=f(a)-a<0,\qquad g(b)=f(b)-b>0 .
$$

由连续函数的介值定理（零点定理），存在 $\xi\in(a,b)$ 使 $g(\xi)=0$，即 $f(\xi)=\xi$。

**评分标准**：构造函数 4 分，端点符号相反 5 分，介值定理结论 5 分。

> **理解关键**　看曲线 $y=f(x)$ 与直线 $y=x$ 的高度差。它在左端为负，在右端为正，连续性保证两条线在内部相交。端点异号只保证至少有一个交点。

### 第 13 题（14 分）对称差商的极限

**原题**：设 $f(x)$ 在 $x=a$ 处可导，证明 $\displaystyle\lim_{h\to0}\frac{f(a+h)-f(a-h)}{2h}=f'(a)$。

**证明**：由 $f$ 在 $a$ 处可导，

$$
f(a+h)=f(a)+f'(a)h+o(h),\qquad f(a-h)=f(a)-f'(a)h+o(h)\qquad(h\to0).
$$

两式相减：

$$
f(a+h)-f(a-h)=2f'(a)h+o(h).
$$

除以 $2h$：

$$
\frac{f(a+h)-f(a-h)}{2h}=f'(a)+\frac{o(h)}{2h}\longrightarrow f'(a),
$$

因为 $\dfrac{o(h)}{h}\to0$。证毕。

**评分标准**：局部展开 7 分，取极限 7 分。

> **理解关键**　题设只保证在 $a$ 处可导。直接在这一点写出一阶展开就够了。使用拉格朗日中值定理还需要区间内部处处可导，题设没有给出这一条件。

> **易错点**　逆命题不成立。
>
> 对称差商存在并不蕴含 $f$ 在 $a$ 可导。例如 $f(x)=|x|$、$a=0$，则 $\dfrac{f(h)-f(-h)}{2h}=0$ 对一切 $h\ne0$ 成立，极限为 $0$，但 $f$ 在 $0$ 处不可导。所以本题只能作为"可导 ⇒ 对称差商极限存在"的单向结论使用。

![阶段测试证明第 11–13 题三栏几何图解：左栏绘制题 11 递推 x₁=√2、xₙ₊₁=√(2+xₙ) 沿对角线 y=x 递增趋于 L=2 的蛛网逼近；中栏绘制题 12 连续曲线从 f(a)<a 到 f(b)>b 在开区间 (a,b) 内必穿过 y=x 得不动点；右栏绘制题 13 反例 y=|x| 在 ±h 处对称割线恒水平却在原点不可导](/images/math-ma-lectures/35-stage-recursion-and-fixed-point.svg)

*图：三栏对应压轴三道证明题——前两栏均以直线 y=x 为参照刻画收敛不动点与存在不动点，右栏通过水平对称割线直观说明为何对称差商极限存在推不出可导。*

## 总结

1. **先判断哪些项会抵消。** 根式作差可乘共轭式，三角函数作差可先提取公因子。若低阶项相消，展开要保留到首个非零项。
2. **区分存在性和极限值。** 不动点方程给出候选值，单调有界或误差估计才能说明迭代确实收敛。连续函数的零点定理则只保证存在性。
3. **检查变形所需的条件。** 隐函数求导要检查分母，使用中值定理要检查整个区间。只知道一点可导时，优先从该点的差商出发。
