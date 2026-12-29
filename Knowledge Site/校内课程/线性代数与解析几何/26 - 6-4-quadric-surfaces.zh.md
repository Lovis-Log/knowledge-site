---
slug: "6-4-quadric-surfaces"
title: "6.4 二次曲面"
summary: "二次曲面的标准型、截痕法与方程化简。"
updatedAt: "2026-11-17"
content_type: "reference"
group: "course"
displayNumber: "6.4"
tags:
  - "解析几何"
sources:
  - kind: article
    title: "6.4 二次曲面 (1).pptx"
    url: "https://docs.google.com/presentation/d/1tjk1DkJSw2UhUsk-25HHD8sxLpPqCNmw/edit?usp=drivesdk&ouid=109132636810390340175&rtpof=true&sd=true"
prereqs:
  - target: "campus-linear-algebra-analytic-geometry/6-1-quadratic-forms-and-standard-forms"
    label: "6.1 二次型及其标准形"
  - target: "campus-linear-algebra-analytic-geometry/6-3-surfaces-and-their-equations"
    label: "6.3 曲面及其方程"
---

三元二次方程

$$
Ax^2+By^2+Cz^2+Dxy+Eyz+Fzx+Gx+Hy+Iz+J=0
$$

（二次项系数不全为零）的图形通常称为**二次曲面**。它的基本类型有椭球面、抛物面、双曲面和锥面；适当选取直角坐标系，可以把它们化成标准方程。本节介绍几种常见标准型的特点，研究的基本方法是**截痕法**：用平行于坐标面的平面去截曲面，由截痕的形状和变化推断曲面的整体形状。

## 椭球面

设 $a>0$，$b>0$，$c>0$，方程

$$
\frac{x^2}{a^2}+\frac{y^2}{b^2}+\frac{z^2}{c^2}=1
$$

所表示的曲面称为**椭球面**，$a,b,c$ 称为椭球的**半轴**。

![椭球面及其与坐标面的交线](</course-materials/campus-linear-algebra-analytic-geometry/figures/ellipsoid.webp>)

**（1）范围** 由方程得

$$
\frac{x^2}{a^2}\le1,\qquad \frac{y^2}{b^2}\le1,\qquad \frac{z^2}{c^2}\le1,
$$

即

$$
|x|\le a,\qquad |y|\le b,\qquad |z|\le c.
$$

椭球面完全包含在长方体 $[-a,a]\times[-b,b]\times[-c,c]$ 内。

**（2）与坐标面的交线** 都是椭圆：

$$
\begin{cases}
\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=1,\\[6pt]
z=0,
\end{cases}
\qquad
\begin{cases}
\dfrac{y^2}{b^2}+\dfrac{z^2}{c^2}=1,\\[6pt]
x=0,
\end{cases}
\qquad
\begin{cases}
\dfrac{x^2}{a^2}+\dfrac{z^2}{c^2}=1,\\[6pt]
y=0.
\end{cases}
$$

**（3）截痕** 与平面 $z=z_1$（$|z_1|<c$）的交线为椭圆：

$$
\begin{cases}
\dfrac{x^2}{a^2\left(1-\dfrac{z_1^2}{c^2}\right)}
+\dfrac{y^2}{b^2\left(1-\dfrac{z_1^2}{c^2}\right)}=1,\\[10pt]
z=z_1.
\end{cases}
$$

因为 $1-\dfrac{z_1^2}{c^2}>0$，两个分母都为正。当 $|z_1|$ 从 $0$ 增大到 $c$ 时，截面椭圆逐渐缩小，到 $z_1=\pm c$ 时缩为一点 $(0,0,\pm c)$。同样，$y=y_1$（$|y_1|\le b$）及 $x=x_1$（$|x_1|\le a$）的截痕也都是椭圆。

**（4）特殊情形** 当 $a=b$ 时，

$$
\frac{x^2}{a^2}+\frac{y^2}{a^2}+\frac{z^2}{c^2}=1,
\qquad
\frac{x^2+y^2}{a^2}+\frac{z^2}{c^2}=1
$$

为**旋转椭球面**，可看作 $xOz$ 面上的椭圆

$$
\frac{x^2}{a^2}+\frac{z^2}{c^2}=1
$$

绕 $z$ 轴旋转而成。当 $a=b=c$ 时为球面

$$
x^2+y^2+z^2=a^2.
$$

## 抛物面

### 椭圆抛物面

方程

$$
\frac{x^2}{2p}+\frac{y^2}{2q}=z
$$

（$p,q$ 同号）表示**椭圆抛物面**。当 $p,q>0$ 时开口朝 $z$ 轴正向；当 $p,q<0$ 时开口朝负向。

![椭圆抛物面（$p,q>0$）](</course-materials/campus-linear-algebra-analytic-geometry/figures/paraboloid.webp>)

用 $z=z_1$ 截，当 $z_1$ 与 $p$ 同号时截痕是椭圆

$$
\frac{x^2}{2pz_1}+\frac{y^2}{2qz_1}=1,
$$

当 $z_1=0$ 时截痕缩为原点，当 $z_1$ 与 $p$ 异号时没有实截痕。用 $x=x_1$ 或 $y=y_1$ 截，截痕都是抛物线。所以曲面像一个沿 $z$ 轴方向无限延伸的“碗”。

特别地，当 $p=q$ 时为绕 $z$ 轴的**旋转抛物面**：

$$
\frac{x^2}{2p}+\frac{y^2}{2p}=z.
$$

### 双曲抛物面（鞍形曲面）

方程

$$
-\frac{x^2}{2p}+\frac{y^2}{2q}=z
$$

（$p,q$ 同号）表示**双曲抛物面**，也叫**鞍形曲面**。

![双曲抛物面（鞍形曲面）](</course-materials/campus-linear-algebra-analytic-geometry/figures/saddle.webp>)

设 $p,q>0$。用 $x=x_1$ 截，得

$$
z=\frac{y^2}{2q}-\frac{x_1^2}{2p},
$$

是开口朝上的抛物线；用 $y=y_1$ 截，得

$$
z=-\frac{x^2}{2p}+\frac{y_1^2}{2q},
$$

是开口朝下的抛物线。两个方向的弯曲方向相反，这正是“鞍形”的来源。用 $z=z_1$ 截，截痕是双曲线（$z_1\ne0$ 时）：

$$
\frac{y^2}{2qz_1}-\frac{x^2}{2pz_1}=1;
$$

当 $z_1=0$ 时截痕退化为两条相交直线 $y=\pm\sqrt{\dfrac{q}{p}}\,x$。

![截痕法拆解双曲抛物面（马鞍面）：z = y²/(2q) − x²/(2p)](/images/math-la3/26-saddle-traces-analysis-zh.svg)

*图：取 p = q = 1，三组平行于坐标面的截痕呈现“一族朝上抛物线 + 一族朝下抛物线 + 一族双曲线”。*

## 双曲面

### 单叶双曲面

方程

$$
\frac{x^2}{a^2}+\frac{y^2}{b^2}-\frac{z^2}{c^2}=1\qquad(a,b,c>0)
$$

表示**单叶双曲面**。

![单叶双曲面](</course-materials/campus-linear-algebra-analytic-geometry/figures/one-sheet.webp>)

用 $z=z_1$ 截，截痕是椭圆

$$
\frac{x^2}{a^2}+\frac{y^2}{b^2}=1+\frac{z_1^2}{c^2},
$$

$|z_1|$ 越大，椭圆越大，所以曲面沿 $z$ 轴方向无限张开，中间“腰”最细。用 $x=x_1$ 或 $y=y_1$ 截，截痕是双曲线。

单叶双曲面是**双直纹面**：经过曲面上每一点，恰有两条完全落在曲面上的直线，分别属于两族。同一族的两条不同直线异面，异族直线可以相交，也可以平行。例如在 $x^2+y^2-z^2=1$ 上，两条直线 $(1,t,t)$ 与 $(-1,t,t)$ 都满足曲面方程，方向同为 $(0,1,1)$，因而平行。直纹面可用笔直的构件构造。

### 双叶双曲面

方程

$$
\frac{x^2}{a^2}+\frac{y^2}{b^2}-\frac{z^2}{c^2}=-1\qquad(a,b,c>0)
$$

表示**双叶双曲面**。它与单叶双曲面的差别只在右端常数：$-1$ 使方程等价于

$$
\frac{z^2}{c^2}-\frac{x^2}{a^2}-\frac{y^2}{b^2}=1.
$$

用平面 $y=y_1$ 截，截痕为双曲线；用 $x=x_1$ 截，截痕也是双曲线；用 $z=z_1$（$|z_1|>c$）截，截痕为椭圆

$$
\frac{x^2}{a^2\left(\dfrac{z_1^2}{c^2}-1\right)}
+\frac{y^2}{b^2\left(\dfrac{z_1^2}{c^2}-1\right)}=1.
$$

当 $|z_1|<c$ 时没有实截痕，所以曲面分成 $z\ge c$ 与 $z\le-c$ 两叶。

**单叶与双叶的区别**：

| 单叶双曲面 | 双叶双曲面 |
|---|---|
| $\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}-\dfrac{z^2}{c^2}=1$ | $\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}-\dfrac{z^2}{c^2}=-1$ |
| 连通，中间有细腰 | 分成上下两叶 |
| 与 $z=z_1$ 的截痕对所有 $z_1$ 都是椭圆 | 只有 $\lvert z_1\rvert>c$ 才有椭圆截痕 |

![单叶双曲面 vs 双叶双曲面：仅差右端符号 ±1](/images/math-la3/26-one-vs-two-sheet-hyperboloids-zh.svg)

*图：左：右端 +1 连通且含两族直母线（双直纹面）；右：右端 −1 在 |z| < c 形成空带、分成上下两叶。*

```interactive
scene: quadric-slices
```

*读图说明：拖动右侧 $z_0$ 轨道或滑杆移动截平面 $z=z_0$（取 $a=b=c=1$），对比两个曲面的截线：单叶双曲面始终截得椭圆，$z_0=0$ 时腰最细；双叶双曲面在 $|z_0|<1$ 时为空截面，$|z_0|=1$ 时退化为一点 $(0,0,\pm1)$，$|z_0|>1$ 才截得椭圆。把 $z_0$ 从 $0$ 移到 $2$，为什么两边的截线只在 $|z_0|>1$ 时才同时出现？*

## 椭圆锥面

方程

$$
\frac{x^2}{a^2}+\frac{y^2}{b^2}=z^2\qquad(a,b>0)
$$

表示**椭圆锥面**，顶点在原点。

![椭圆锥面](</course-materials/campus-linear-algebra-analytic-geometry/figures/cone.webp>)

用 $z=z_1$ 截，截痕是椭圆

$$
\frac{x^2}{a^2z_1^2}+\frac{y^2}{b^2z_1^2}=1\quad(z_1\ne0),
$$

$|z_1|$ 越大椭圆越大；当 $z_1=0$ 时缩为原点。用 $y=0$ 截，得

$$
\frac{x^2}{a^2}=z^2,\qquad z=\pm\frac{x}{a},
$$

是两条过原点的直线；用 $x=0$ 截同样得到两条直线。当 $a=b$ 时为圆锥面。

## 二次曲面方程化为标准方程

设三元二次方程的一般形式为

$$
a_{11}x^2+a_{22}y^2+a_{33}z^2+2a_{12}xy+2a_{13}xz+2a_{23}yz+b_1x+b_2y+b_3z+c=0.
$$

记 $U=(x,y,z)^T$，$A=(a_{ij})_{3\times3}$（对称），$B=(b_1,b_2,b_3)^T$，则方程可写成矩阵形式

$$
U^TAU+B^TU+c=0.
$$

由于 $A$ 是实对称矩阵，存在正交矩阵 $Q$ 使

$$
Q^TAQ=\operatorname{diag}(\lambda_1,\lambda_2,\lambda_3),
$$

其中 $\lambda_1,\lambda_2,\lambda_3$ 为 $A$ 的特征值。作正交变换 $U=QV$，$V=(x_1,y_1,z_1)^T$，则

$$
V^T\operatorname{diag}(\lambda_1,\lambda_2,\lambda_3)V+B^TQV+c=0.
$$

再令 $B^TQ=(d_1,d_2,d_3)$，得

$$
\lambda_1x_1^2+\lambda_2y_1^2+\lambda_3z_1^2+d_1x_1+d_2y_1+d_3z_1+c=0.
$$

最后通过配方法并作平移变换，即可化为标准方程。正交变换保持图形的形状和大小不变，所以变换后的曲面类型与原曲面相同。若某个 $\lambda_i=0$，配方后不能消去该方向的线性项，可能出现抛物柱面等退化或半退化情形，需要单独讨论。

### 例 4.1

将二次曲面

$$
2xy+2xz+2yz-\sqrt2\,x+\sqrt2\,y-1=0
$$

化为标准方程，并指出是什么曲面。

**第一步：写出矩阵方程**

令 $U=(x,y,z)^T$，

$$
A=\begin{pmatrix}
0&1&1\\
1&0&1\\
1&1&0
\end{pmatrix},
\qquad
B=(-\sqrt2,\sqrt2,0)^T,
$$

则原方程可写为

$$
U^TAU+B^TU-1=0.
$$

**第二步：求 $A$ 的特征值及对应的标准正交特征向量**

$$
|\lambda E-A|=
\begin{vmatrix}
\lambda&-1&-1\\
-1&\lambda&-1\\
-1&-1&\lambda
\end{vmatrix}
=(\lambda-2)(\lambda+1)^2,
$$

故特征值为 $\lambda_1=2$，$\lambda_2=\lambda_3=-1$。

对 $\lambda_1=2$，解 $(2E-A)X=0$，得特征向量 $(1,1,1)^T$，单位化

$$
q_1=\left(\frac{1}{\sqrt3},\frac{1}{\sqrt3},\frac{1}{\sqrt3}\right)^T.
$$

对 $\lambda=-1$，解 $(-E-A)X=0$，即 $x+y+z=0$，取两个正交的解：

$$
q_2=\left(\frac{1}{\sqrt2},-\frac{1}{\sqrt2},0\right)^T,
\qquad
q_3=\left(\frac{1}{\sqrt6},\frac{1}{\sqrt6},-\frac{2}{\sqrt6}\right)^T.
$$

这里 $q_2,q_3$ 必须都与 $q_1$ 正交，且彼此正交，否则 $Q$ 不是正交矩阵。它们也可同时取相反符号，不影响结论。

**第三步：写出正交变换**

令 $Q=(q_1,q_2,q_3)$，作正交变换 $U=QV$，$V=(x_1,y_1,z_1)^T$。则

$$
Q^TAQ=\operatorname{diag}(2,-1,-1),
$$

且

$$
B^TQ=\left(0,-2,0\right),
$$

因为

$$
B^Tq_1=\frac{-\sqrt2+\sqrt2}{\sqrt3}=0,\qquad
B^Tq_2=\frac{-\sqrt2-\sqrt2}{\sqrt2}=-2,\qquad
B^Tq_3=\frac{-\sqrt2+\sqrt2}{\sqrt6}=0.
$$

代入得

$$
2x_1^2-y_1^2-z_1^2-2y_1-1=0.
$$

**第四步：配方并平移**

配方：

$$
2x_1^2-(y_1+1)^2-z_1^2=0.
$$

作平移变换

$$
\begin{cases}
x_2=x_1,\\
y_2=y_1+1,\\
z_2=z_1,
\end{cases}
$$

得到原方程的标准方程

$$
2x_2^2-y_2^2-z_2^2=0.
$$

它表示一个**圆锥面**：$y_2^2+z_2^2=2x_2^2$，顶点在新坐标系原点，对称轴沿 $x_2$ 轴。因为 $y_2,z_2$ 两个平方项的系数相同（都是 $-1$），这是**圆锥面**而非一般的椭圆锥面：垂直于 $x_2$ 轴的截面是圆，过 $x_2$ 轴的平面截出的都是两条相交直线。把方程写成 $y_2^2+z_2^2=(\sqrt2\,x_2)^2$，可见半顶角 $\alpha$ 满足 $\tan\alpha=\sqrt2$，即 $\alpha=\arctan\sqrt2\approx54.7^\circ$。若换回原坐标，顶点为

$$
U=Q(0,-1,0)^T=-q_2=\left(-\frac{1}{\sqrt2},\frac{1}{\sqrt2},0\right),
$$

代回原方程可验证它确实在曲面上。

![例 4.1 化简全过程：正交旋转去交叉项 → 平移去一次项](/images/math-la3/26-quadric-reduction-example-4-1-zh.svg)

*图：一般方程 2xy+2xz+2yz−√2x+√2y−1=0 经两步刚体变换，显露出沿 x₂ 轴张开的圆锥面。*

## 与 6.1 的联系

二次方程

$$
2x^2+5y^2+5z^2+4xy-4xz-8yz=a^2
$$

通过 6.1 中的正交变换 $(x,y,z)^T=P(u,v,w)^T$ 化为

$$
u^2+v^2+10w^2=a^2,
$$

这是椭球面。正交变换保持图形的形状和大小，所以原方程表示的也是椭球面。这正是“用二次型化简二次曲面”的典型过程：先用正交变换消去交叉项，再由标准形的系数符号判断曲面类型。

## 思考题

指出下列方程的图形：

| 方程 | 平面解析几何中 | 空间解析几何中 |
|---|---|---|
| $x=5$ | 平行于 $y$ 轴的直线 | 平行于 $yOz$ 面的平面 |
| $x^2+y^2=9$ | 圆心在 $(0,0)$、半径为 $3$ 的圆 | 以 $z$ 轴为中心轴的圆柱面 |
| $y=x+1$ | 斜率为 $1$ 的直线 | 平行于 $z$ 轴的平面 |

同一方程在平面与空间中含义不同，关键是看它缺少哪个变量：空间中缺少一个变量，图形就沿该变量方向无限延伸。

![六大标准二次曲面速查图谱与二维/三维方程辨析](/images/math-la3/26-quadric-classification-map-zh.svg)

*图：看二次项符号组合与右端常数一眼定型；同时注意同一方程在平面与空间中含义截然不同。*

## 课堂小结

二次曲面的标准型由二次项系数的符号、零的个数以及右端常数共同决定：三项全正（右端为 $1$）为椭球面；两项同号、一项为零，且一次项只出现在零系数方向，为抛物面（同号为椭圆抛物面，异号为双曲抛物面）；两正一负且右端为 $1$ 为单叶双曲面，右端为 $-1$（等价于两负一正、右端为 $1$）为双叶双曲面；右端为零且两正一负为椭圆锥面。研究方法是截痕法：用平行于坐标面的平面截曲面，由截痕是椭圆、双曲线还是抛物线，以及截痕随平面移动的变化，判断曲面类型和开口方向。把一般三元二次方程化为标准方程，步骤是写出对称矩阵 $A$ 与向量 $B$，用正交矩阵 $Q$ 对角化 $A$，再配方、平移；正交变换不改变图形形状，只改变坐标轴方向。误区：单叶与双叶只差右端常数 $1$ 与 $-1$，但图形一个连通、一个分两叶；双曲抛物面两个方向的抛物线开口相反，不能与椭圆抛物面混淆；配方时若某个特征值为零，不能直接平移消去该方向的一次项，要单独判断退化情形。
