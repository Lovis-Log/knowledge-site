---
slug: "exercise-slides"
title: "课件习题"
summary: "课件中的判断题与计算题整理，含课件解答与补充解答。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "course"
displayNumber: "习题"
tags:
  - "线性代数"
  - "解析几何"
sources:
  - kind: article
    title: "习题.pptx"
    url: "https://docs.google.com/presentation/d/192fFRvysb8Vxr7PkLakde-Km-U1TgUeW/edit?usp=drivesdk&ouid=109132636810390340175&rtpof=true&sd=true"
---

本页整理课件中的习题（共 12 页）。

判断题与计算题选自习题课件，原解见课件第 3–11 页。

## 第 1 题 · 判断题

<!-- homework-topic: 判断八个向量运算命题 -->

判断下列结论是否正确，并说明理由（第 1—2 页，共 8 小题）。

### （1）

若 $|\vec a|>|\vec b|$，则 $\vec a>\vec b$。

<!-- homework-topic: 向量能否比较大小 -->

**解答**　错。

**补充解答**　向量之间没有大小顺序，「$\vec a>\vec b$」本身不是有意义的式子。模长只刻画长度，与方向无关：例如 $\vec a=(2,0,0)$、$\vec b=(0,1,0)$，有 $|\vec a|=2>1=|\vec b|$，但两向量无法比较「谁大」。可比较的是模长。

### （2）

若 $\vec a\cdot\vec b=\vec c\cdot\vec b$，且 $\vec b\ne\vec 0$，则 $\vec a=\vec c$。

<!-- homework-topic: 数量积的消去律 -->

**解答**　错。

**补充解答**　移项得 $(\vec a-\vec c)\cdot\vec b=0$，这只说明 $\vec a-\vec c$ 与 $\vec b$ 垂直，即「$\vec a,\vec c$ 在 $\vec b$ 方向上的投影相同」，而非二者相等。反例：取 $\vec b=(1,0,0)$，$\vec a=(1,1,0)$，$\vec c=(1,2,0)$，则 $\vec a\cdot\vec b=\vec c\cdot\vec b=1$，但 $\vec a\ne\vec c$。数量积不能「约去」非零向量，这是与实数乘法最关键的区别。

![向量 a 和 c 的端点都落在直线 x=1 上，纵坐标分别为 1 和 2](/images/math-review/dot.svg)

*图：从两个端点沿虚线向下投影，落点都是 b 的端点。纵坐标的差异在点积中消失了。*

### （3）

$(\vec a\cdot\vec b)\vec c=\vec a(\vec b\cdot\vec c)$。

<!-- homework-topic: 数量积与数乘的结合顺序 -->

**解答**　错。

**补充解答**　左边是 $\vec c$ 的倍数（方向平行于 $\vec c$），右边是 $\vec a$ 的倍数（方向平行于 $\vec a$），二者一般不同向。反例：$\vec a=(1,0,0)$，$\vec b=(1,0,0)$，$\vec c=(0,1,0)$，则 $\vec a\cdot\vec b=1$，左边 $=\vec c=(0,1,0)$；而 $\vec b\cdot\vec c=0$，右边 $=\vec 0$。数量积不满足结合律。

### （4）

$(\vec a\times\vec b)\cdot\vec a=(\vec a\times\vec b)\cdot\vec b=0$。

<!-- homework-topic: 叉积与两向量垂直 -->

**解答**　对。

**补充解答**　$\vec a\times\vec b$ 按定义同时垂直于 $\vec a$ 与 $\vec b$，故与二者的数量积都为零。这也可以由混合积的行列式性质看出：$\vec a,\vec a,\vec b$ 中有两列相同，行列式为零，即 $(\vec a\times\vec b)\cdot\vec a=0$，同理另一式为零。

### （5）

若 $\vec a=\lambda\vec b$，则 $\lambda=\dfrac{\vec a}{\vec b}$。

<!-- homework-topic: 向量不能作除数 -->

**解答**　错。

**补充解答**　向量不能作除数，写 $\vec a/\vec b$ 没有定义。正确的说法是：若 $\vec b\ne\vec 0$ 且 $\vec a\parallel\vec b$，则存在**唯一**实数 $\lambda$ 使 $\vec a=\lambda\vec b$；该 $\lambda$ 只能由分量比或 $\lambda=\pm|\vec a|/|\vec b|$（同向取正、反向取负）得到。

### （6）

若 $\vec a\perp\vec b$，$\vec a\perp\vec c$，则 $\vec a\parallel(\vec b\times\vec c)$。

<!-- homework-topic: 两向量同垂直于第三向量与叉积 -->

**解答**　按本课程约定为对。

**补充解答**　当 $\vec b,\vec c$ 不共线时，它们张成一个平面。$\vec a$ 与 $\vec b\times\vec c$ 都在该平面的同一条法线方向上，因此共线。当 $\vec b,\vec c$ 共线时，$\vec b\times\vec c=\vec 0$，按第 3.1 节的约定，零向量与任意向量共线。如果题目要求叉积给出一个确定的方向，则应另加 $\vec b\times\vec c\ne\vec 0$。

### （7）

$\vec a=(1,1,1)$ 是单位向量。

<!-- homework-topic: 判断单位向量 -->

**解答**　错。

**补充解答**　$|\vec a|=\sqrt{1^2+1^2+1^2}=\sqrt3\ne1$。与它同向的单位向量是 $\vec a^0=\frac{1}{\sqrt3}(1,1,1)$。

### （8）

若 $|\vec a+\vec b|=|\vec a-\vec b|$，则 $\vec a\perp\vec b$。

<!-- homework-topic: |a+b|=|a−b| 与垂直 -->

**解答**　对。

**补充解答**　两边平方（用 $|\vec x|^2=\vec x\cdot\vec x$）：

$$
|\vec a|^2+2\vec a\cdot\vec b+|\vec b|^2=|\vec a|^2-2\vec a\cdot\vec b+|\vec b|^2
\Longrightarrow 4\vec a\cdot\vec b=0\Longrightarrow \vec a\cdot\vec b=0 .
$$

故 $\vec a\perp\vec b$。几何上：$|\vec a+\vec b|$ 与 $|\vec a-\vec b|$ 是以 $\vec a,\vec b$ 为邻边的平行四边形的两条对角线长，对角线相等 $\iff$ 平行四边形为矩形 $\iff$ 邻边垂直。

---

## 第 2 题

<!-- homework-topic: 求两点间向量的投影、模、方向余弦与单位向量 -->

对于空间两点 $P(2,-2,5)$ 和 $Q(-1,6,7)$，求：

### （1）

向量 $\overrightarrow{PQ}$ 在三个坐标轴上的投影；

**解答**

投影公式 $\Pi_{\vec b}\vec a=\vec b^0\cdot\vec a=\dfrac{1}{|\vec b|}(\vec b\cdot\vec a)$。在三个坐标轴上的投影就是三个分量：

$$
\overrightarrow{PQ}\cdot\vec i=-3,\qquad
\overrightarrow{PQ}\cdot\vec j=8,\qquad
\overrightarrow{PQ}\cdot\vec k=2 .
$$

> **理解关键**　有向投影保留正负号。例如沿 $x$ 轴投影为 $-3$，表示沿负方向走了 $3$ 个单位。

### （2）

向量 $\overrightarrow{PQ}$ 的模；

**解答**

$|\overrightarrow{PQ}|=\sqrt{(-3)^2+8^2+2^2}=\sqrt{77}$。

### （3）

向量 $\overrightarrow{PQ}$ 的方向余弦；

**解答**

$\cos\alpha=\dfrac{-3}{\sqrt{77}},\quad \cos\beta=\dfrac{8}{\sqrt{77}},\quad \cos\gamma=\dfrac{2}{\sqrt{77}}$。

### （4）

与向量 $\overrightarrow{PQ}$ 平行的单位向量；

**解答**

$\overrightarrow{PQ}^0=\dfrac{1}{|\overrightarrow{PQ}|}\overrightarrow{PQ}=\dfrac{1}{\sqrt{77}}\{-3,8,2\}$。

> **易错点**　“平行”允许两个相反方向，答案有 $\pm\dfrac{1}{\sqrt{77}}\{-3,8,2\}$ 两个。若要求与 $\overrightarrow{PQ}$ 同向，只取正号。

### （5）

向量 $\overrightarrow{PQ}$ 在向量 $\vec a=\{2,2,1\}$ 上的投影。

**解答**

$\Pi_{\vec a}\overrightarrow{PQ}=\vec a^0\cdot\overrightarrow{PQ}=\dfrac{1}{|\vec a|}(\vec a\cdot\overrightarrow{PQ})=4$。

---

## 第 3 题

<!-- homework-topic: 求三角形的投影、面积、高与中线长 -->

给定三点 $A(4,0,0)$、$B(0,2,0)$、$C(0,0,2)$，对于三角形 $\triangle ABC$，求

### （1）

向量 $\overrightarrow{BA}$ 在 $\overrightarrow{BC}$ 上的投影；

**解答**

$\overrightarrow{BC}=\{0,-2,2\}$，$\overrightarrow{BA}=\{4,-2,0\}$，

$$
\Pi_{\overrightarrow{BC}}\overrightarrow{BA}
=\frac{1}{|\overrightarrow{BC}|}\bigl(\overrightarrow{BC}\cdot\overrightarrow{BA}\bigr)=\sqrt2 .
$$

### （2）

$\triangle ABC$ 的面积；

**解答**

$\overrightarrow{BA}\times\overrightarrow{BC}=\{4,-2,0\}\times\{0,-2,2\}=\{-4,-8,-8\}$，

$$
S_{\triangle ABC}=\frac12\bigl|\overrightarrow{BA}\times\overrightarrow{BC}\bigr|=6 .
$$

### （3）

$BC$ 上高 $AD$ 的长度；

**解答**

由 $\dfrac12|\overrightarrow{BC}|\cdot|\overrightarrow{AD}|=6$，且 $|\overrightarrow{BC}|=2\sqrt2$，得

$$
|\overrightarrow{AD}|=3\sqrt2 .
$$

### （4）

过 $C$ 的中线 $CE$ 的长度。

**解答**

中点 $E$ 为 $AB$ 的中点，坐标为 $(2,1,0)$，

$$
|\overrightarrow{CE}|=\sqrt{(2-0)^2+(1-0)^2+(0-2)^2}=3 .
$$

> **理解关键**　求高时，先把 $\overrightarrow{BA}$ 分成平行和垂直于 $BC$ 的两个分量。求从 $C$ 引出的中线时，先取对边 $AB$ 的中点 $E=(2,1,0)$，再求 $|CE|$。

**注意**：本三角形是 $AB=AC$ 的等腰三角形，等腰的顶角在 $A$ 而不是 $C$，所以「底边上的中线即高」这一性质属于从 $A$ 引出的中线，对 $CE$ 不适用。$CE$ 确实不是高：

![等腰三角形 ABC 中 AD 垂直底边 BC，CE 连接 C 与 AB 中点 E](/images/math-review/median.svg)

*图：先找对边。高 AD 落在 BC 上，中线 CE 则落在 AB 上。等腰三角形中与高重合的是从 A 出发的中线。*

$$
\overrightarrow{CE}\cdot\overrightarrow{AB}=\{2,1,-2\}\cdot\{4,-2,0\}=8-2=6\ne0 .
$$

---

## 第 4 题

<!-- homework-topic: 求两向量和、差之间的夹角与平行四边形面积 -->

若 $|\vec a|=\sqrt3$，$|\vec b|=1$，$\langle\vec a,\vec b\rangle=\dfrac{\pi}{6}$。

### （1）

求 $\langle\vec a+\vec b,\ \vec a-\vec b\rangle$；

**解答**

$$
\cos\langle\vec a+\vec b,\vec a-\vec b\rangle
=\frac{(\vec a+\vec b)\cdot(\vec a-\vec b)}{|\vec a+\vec b|\,|\vec a-\vec b|},
$$

其中

$$
(\vec a+\vec b)\cdot(\vec a-\vec b)=\vec a\cdot\vec a-\vec b\cdot\vec b=3-1=2,
$$
$$
\begin{aligned}
\vec a\cdot\vec b
&=|\vec a||\vec b|\cos\langle\vec a,\vec b\rangle\\
&=\sqrt3\cdot1\cdot\frac{\sqrt3}{2}=\frac32,
\end{aligned}
$$
$$
|\vec a+\vec b|^2=|\vec a|^2+|\vec b|^2+2\vec a\cdot\vec b=3+1+3=7,
$$
$$
|\vec a-\vec b|^2=|\vec a|^2+|\vec b|^2-2\vec a\cdot\vec b=3+1-3=1 .
$$

故

$$
\cos\langle\vec a+\vec b,\vec a-\vec b\rangle=\frac{2}{\sqrt7},\qquad
\theta=\arccos\frac{2}{\sqrt7}.
$$

### （2）

求以 $\vec a+\vec b$、$\vec a-\vec b$ 为邻边的平行四边形的面积。

**解答**

法一：

$$
\bigl|(\vec a+\vec b)\times(\vec a-\vec b)\bigr|
=|\vec a+\vec b|\,|\vec a-\vec b|\sin\theta
=\sqrt7\cdot1\cdot\sqrt{1-\frac47}=\sqrt3 .
$$

法二：

$$
\begin{aligned}
(\vec a+\vec b)\times(\vec a-\vec b)
&=\vec a\times\vec a-\vec b\times\vec b+\vec b\times\vec a-\vec a\times\vec b\\
&=2(\vec b\times\vec a),
\end{aligned}
$$
$$
\bigl|(\vec a+\vec b)\times(\vec a-\vec b)\bigr|=2|\vec b\times\vec a|
=2|\vec a||\vec b|\sin\frac{\pi}{6}=\sqrt3 .
$$

> **理解关键**　展开 $(\vec a+\vec b)\cdot(\vec a-\vec b)$，两个交叉项抵消，只余 $|\vec a|^2-|\vec b|^2$。换成叉积时，交换次序会变号，两个交叉项反而相加。这就是第二种面积算法中系数 $2$ 的来源。

---

## 第 5 题

<!-- homework-topic: 用数量积证明三角形三高共点 -->

用数量积证明三角形的三条高交于一点。

**证明**

如图，设 $AO\perp BC$，$BO\perp CA$，记 $\overrightarrow{AO}=\vec a$，$\overrightarrow{BO}=\vec b$，$\overrightarrow{CO}=\vec c$，则

$$
\overrightarrow{BC}=\vec b-\vec c,\qquad \overrightarrow{CA}=\vec c-\vec a,\qquad \overrightarrow{AB}=\vec a-\vec b,
$$

从而

$$
\vec a\cdot(\vec b-\vec c)=0,\qquad \vec b\cdot(\vec c-\vec a)=0 .
$$

两式相加：

$$
\vec a\cdot(\vec b-\vec c)+\vec b\cdot(\vec c-\vec a)=0
\Longrightarrow -\vec a\cdot\vec c+\vec b\cdot\vec c=0
\Longrightarrow \vec c\cdot(\vec a-\vec b)=0,
$$

即 $OC\perp AB$，故第三条高也过 $O$，三高共点。

![AO 与 BO 分别垂直 BC 和 CA，红色虚线穿过 C 和交点 O 并垂直 AB](/images/math-review/altitudes.svg)

*图：蓝线给出两个已知的点积等式。相加消项后，剩下的等式说明红色虚线也与对边垂直。*

> **理解关键**　非退化三角形的两条高不平行，可以先取它们的交点 $O$。把两个垂直条件写成数量积等于零，相加时利用数量积的对称性消去交叉项，剩下的就是第三条高所需的条件。

> **易错点**　若 $O=C$，向量 $\overrightarrow{CO}$ 没有确定方向，此时第三条高本来就经过 $O$。只有 $O\ne C$ 时才需要由数量积为零推出两条直线垂直。

---

## 第 6 题

<!-- homework-topic: 求两异面直线的公垂线方程 -->

已知两条异面直线

$$
L_1:\ \frac{x}{-2}=\frac{y-1}{0}=\frac{z+2}{1},\qquad
L_2:\ \frac{x+1}{1}=\frac{y+1}{2}=\frac{z-2}{-1},
$$

求这两条直线的公垂线 $L$ 的方程。

**解答**

按「过 $L_1$ 与 $L$ 的平面 $\pi_1$、过 $L_2$ 与 $L$ 的平面 $\pi_2$」作图，公垂线 $L=\pi_1\cap\pi_2$。

$L$ 的方向向量

$$
\vec s=\{-2,0,1\}\times\{1,2,-1\}=\{-2,-1,-4\}.
$$

$\pi_1$ 的法向

$$
\vec n_1=\{2,1,4\}\times\{-2,0,1\}=\{1,-10,2\},
$$

$\pi_1$ 的方程为 $x-10y+2z+14=0$（过 $P_1(0,1,-2)$）。

$\pi_2$ 的法向

$$
\vec n_2=\{2,1,4\}\times\{1,2,-1\}=\{-9,6,3\},
$$

$\pi_2$ 的方程为 $-3x+2y+z-3=0$（过 $P_2(-1,-1,2)$）。

故 $L$ 的方程为

$$
\begin{cases}
x-10y+2z+14=0,\\
-3x+2y+z-3=0 .
\end{cases}
$$

**补充解答**　求两条直线上的垂足时，分别与包含另一条直线的平面联立。将 $L_1$ 的参数式 $(-2t,1,-2+t)$ 代入 $\pi_2$，得

$$
-3(-2t)+2\cdot1+(-2+t)-3=7t-3=0\Longrightarrow t=\frac37,
$$

故 $F_1=\left(-\dfrac67,1,-\dfrac{11}{7}\right)$。再把 $L_2$ 的参数式 $(-1+u,-1+2u,2-u)$ 代入 $\pi_1$，得

$$
(-1+u)-10(-1+2u)+2(2-u)+14=27-21u=0\Longrightarrow u=\frac97,
$$

故 $F_2=\left(\dfrac27,\dfrac{11}{7},\dfrac57\right)$。连接两个垂足，得

$$
F_2-F_1=\left(\frac87,\frac47,\frac{16}{7}\right)=\frac47\{2,1,4\}\parallel\vec s,
$$

故 $F_1F_2$ 同时垂直于 $L_1,L_2$ 的方向，是公垂线段，长度

$$
|F_1F_2|=\frac47\sqrt{4+1+16}=\frac{4\sqrt{21}}{7}.
$$

![分别在两条异面直线与公垂线确定的平面内观察，垂足是 F₁、F₂](/images/math-review/skew.svg)

*图：左右是两个不同平面的正视图。把红线方向 (2, 1, 4) 分别与下方的方向向量作点积，两次都得到零。*

**说明**：课件把 $\pi_1$ 的法向写成 $\{2,1,4\}\times\{-2,0,1\}$，其中 $\{2,1,4\}=-\vec s$，与本文用 $\vec s$ 计算只差一个符号：用 $-\vec s$ 得 $\{1,-10,2\}$，用 $\vec s$ 得 $\{-1,10,-2\}$，二者互为相反向量，过同一点 $P_1$ 给出的平面方程相同（$-x+10y-2z-14=0$ 与 $x-10y+2z+14=0$ 只差整体乘 $-1$）。因此法向的选取不影响最终结果。

---

## 第 7 题 · 空间点集 S₆—S₁₀

<!-- homework-topic: 判断五个空间点集的图形 -->

指出下列空间点集所代表的几何图形。

### （1）

<!-- homework-topic: 方程 x²+y²=1 表示的圆柱面 -->

$$
S_6=\{(x,y,z)\mid x^2+y^2=1\}
$$

**解答**　$xOy$ 面内的单位圆周上下无限移动产生的**圆柱面**。

> **理解关键**　任取高度 $z$，横截面始终是相同的单位圆。

### （2）

<!-- homework-topic: 平面 x+y+z=1 -->

$$
S_7=\{(x,y,z)\mid x+y+z=1\}
$$

**解答**　过三点 $(1,0,0)$、$(0,1,0)$、$(0,0,1)$ 的**平面**。

> **理解关键**　方程是一次的，依次令另两个坐标为零，就得到三个截距。

### （3）

<!-- homework-topic: 平面与球面的交线 -->

$$
S_8=\{(x,y,z)\mid x+y+z=1,\ x^2+y^2+z^2=1\}
$$

**解答**　上述平面与单位球面的**交线**（一个圆）。

> **理解关键**　圆心是原点在平面上的垂足 $\left(\dfrac13,\dfrac13,\dfrac13\right)$。球心到平面的距离为 $\dfrac1{\sqrt3}$，截圆半径为 $\sqrt{1-\dfrac13}=\sqrt{\dfrac23}$。

### （4）

<!-- homework-topic: 圆柱螺旋线 -->

$$
S_9=\{(x,y,z)\mid x=\cos\theta,\ y=\sin\theta,\ z=\theta,\ 0\le\theta<+\infty\}
$$

**解答**　从 $(1,0,0)$ 出发，沿圆柱面 $x^2+y^2=1$ 等速上升的**螺旋线**。

> **理解关键**　将参数增加 $2\pi$，投影回到原来的位置，竖直方向升高 $2\pi$。

### （5）

<!-- homework-topic: 两球面之间的球壳 -->

$$
S_{10}=\{(x,y,z)\mid 1\le x^2+y^2+z^2\le4\}
$$

**解答**　以 $O$ 为心、半径为 $1$ 和 $2$ 的两个球面所夹的**球壳**。

> **理解关键**　两个不等号都允许取等号，所以内外球面都属于这个集合。

![左侧截圆半径与球心到平面的距离构成直角边，右侧闭球壳剖面为含边界的圆环](/images/math-review/shell.svg)

*图：左图红线是截圆的一条直径，半径 r 和距离 d 满足勾股关系。右图只保留两圈之间的着色部分和两条边界。*

![圆柱面展开后螺旋线成为斜线，一整圈上升 2π](/images/math-review/helix.svg)

*图：沿红线从下往上看，半圈时到达圆柱另一侧，一圈后回到同一条母线上。*

---

## 总结与易错点

1. 向量不能比较大小、不能作除数：$|\vec a|>|\vec b|$ 推不出「$\vec a>\vec b$」，$\vec a/\vec b$ 没有定义。
2. 数量积不满足消去律与结合律：$\vec a\cdot\vec b=\vec c\cdot\vec b$ 只能得 $(\vec a-\vec c)\perp\vec b$；$(\vec a\cdot\vec b)\vec c\ne\vec a(\vec b\cdot\vec c)$。
3. 「投影」是标量，「分量」是向量；投影可负，写法 $\Pi_{\vec b}\vec a=\frac{1}{|\vec b|}(\vec b\cdot\vec a)$ 的系数不能漏。
4. 与已知向量平行的单位向量有两个（$\pm$），只写一个会丢解。
5. 用两条邻边的叉积求三角形面积时要乘 $\dfrac12$；用「等腰三角形中线即高」这类几何直觉时，必须先确认等腰的顶角在哪里（本题 $CE$ 并非高）。
6. 求公垂线时，两平面都必须是「含一条已知直线且平行于公垂方向」的平面，最后取交线；只写一个平面或凭印象取点都会出错。
