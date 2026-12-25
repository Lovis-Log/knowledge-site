---
slug: "27-geometric-applications"
title: "定积分的几何应用"
summary: "从一片扇形、一段弦和一个截面出发，推导面积、弧长、体积与旋转曲面面积公式，再用切线转角刻画曲率。"
updatedAt: "2026-12-19"
content_type: "reference"
group: "course"
displayNumber: "27"
tags: ["数学分析"]
sources:
  - kind: "article"
    title: "27定积分的几何应用.pdf"
    url: "https://drive.google.com/file/d/1fdpB1GwWDwxtYKecoej6YQEyhK4ARrDY/view?usp=drivesdk"
prereqs:
  - target: "campus-mathematical-analysis/25-fundamental-theorem-of-calculus"
    label: "定积分的计算与微积分基本定理"
---

第四章「一元函数积分学」第 4.4 节。同一拱摆线与横轴围成的区域有多大？让它绕横轴转一周，所得立体占多少空间，外表面又有多大？这三个问题都可以用同一组参数方程来算。区别在于每次取出的一小片是什么。

## 1. 平面图形的面积

### 直角坐标下的面积

在 $[a,b]$ 上，若 $f\ge 0$，曲线与横轴之间的面积为 $\int_a^b f(x)\,\mathrm dx$；若 $f\le 0$，则积 $-f$。若在 $c$ 处由正变负，应分成两段。两条曲线之间，若 $f\ge g$，竖条的高是 $f-g$。

![四种竖条的高度与曲线的位置](/images/campus-mathematical-analysis/27-geometry-3.webp)

$$
S=\int_a^c f(x)\,\mathrm dx+\int_c^b[-f(x)]\,\mathrm dx.
$$

统一写成

$$
S=\int_a^b|f(x)|\,\mathrm dx,\qquad
S=\int_a^b|f(x)-g(x)|\,\mathrm dx.
$$

计算时仍根据具体情况去掉绝对值。

**例 1**　计算曲线 $y=x^2$ 和 $x=y^2$ 所围区域的面积。

![两条抛物线在第一象限围出的区域](/images/campus-mathematical-analysis/27-geometry-4.webp)

**解**　交点为 $(0,0)$ 和 $(1,1)$。在 $[0,1]$ 上，$\sqrt x\ge x^2$，所以

$$
S=\int_0^1(\sqrt x-x^2)\,\mathrm dx
=\left[\frac23 x\sqrt x-\frac13 x^3\right]_0^1=\frac13.
$$

### 参数方程下的面积

若 $y=f(x)$ 由 $x=x(t),\,y=y(t)$ 表示，$t\in[T_1,T_2]$，$x(t)$ 有连续导数且 $x'(t)\ne0$，换元得

$$
S=\int_{T_1}^{T_2}|y(t)x'(t)|\,\mathrm dt.
$$

**例 3**　求椭圆 $\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=1$ 的面积。

![椭圆第一象限的四分之一面积](/images/campus-mathematical-analysis/27-geometry-5.webp)

**解**　取 $x=a\cos t,\ y=b\sin t$。只求第一象限部分。$x$ 从 $0$ 变到 $a$ 时，$t$ 从 $\dfrac\pi2$ 变到 $0$，所以

$$
\frac S4=\int_0^a y\,\mathrm dx
=ab\int_{\frac{\pi}{2}}^0\sin t\,(\cos t)'\,\mathrm dt
=ab\int_0^{\frac{\pi}{2}}\sin^2t\,\mathrm dt=\frac{\pi ab}4.
$$

即 $S=\pi ab$。

**例 4**　求旋轮线（摆线）$x=a(t-\sin t),\ y=a(1-\cos t)$，$0\le t\le 2\pi$ 与 $x$ 轴所围区域的面积。

![圆滚动一周时圆周上一点描出的摆线](/images/campus-mathematical-analysis/27-geometry-6.webp)

**解**　对 $S=\int_0^{2\pi a}y\,\mathrm dx$ 换元，得

$$
\begin{aligned}
S&=a^2\int_0^{2\pi}(1-\cos t)^2\,\mathrm dt\\
&=a^2\int_0^{2\pi}\left(1-2\cos t+\frac{1+\cos 2t}2\right)\mathrm dt=3\pi a^2.
\end{aligned}
$$

### 极径扫过的面积

设 $r=r(\theta)$ 在 $[\alpha,\beta]$ 上连续，$\beta-\alpha\le2\pi$。求两条极径 $\theta=\alpha,\theta=\beta$ 与曲线围成的面积。取分点 $\alpha=\theta_0<\theta_1<\cdots<\theta_n=\beta$，记 $\Delta\theta_i=\theta_i-\theta_{i-1}$。在各小区间任取 $\xi_i$，用半径 $r(\xi_i)$、圆心角 $\Delta\theta_i$ 的小扇形近似相应的曲边扇形。

![用窄扇形近似极径扫过的曲边扇形](/images/campus-mathematical-analysis/27-geometry-7.webp)

$$
S\approx\frac12\sum_{i=1}^n r^2(\xi_i)\Delta\theta_i,\qquad
\lambda=\max_{1\le i\le n}\Delta\theta_i.
$$

令最大圆心角趋于零，得

$$
S=\frac12\lim_{\lambda\to0}\sum_{i=1}^n r^2(\xi_i)\Delta\theta_i
=\frac12\int_\alpha^\beta r^2(\theta)\,\mathrm d\theta.
$$

**例 5**　求双曲螺线 $r\theta=a$ 在 $\theta$ 从 $\dfrac\pi4$ 变到 $2\pi+\dfrac\pi4$ 时极径扫过的面积。

![双曲螺线转一周的起止极径](/images/campus-mathematical-analysis/27-geometry-8.webp)

**解**　代入 $r=\dfrac a\theta$，得

$$
S=\frac{a^2}2\int_{\frac{\pi}{4}}^{\frac{9\pi}{4}}\frac{\mathrm d\theta}{\theta^2}
=\frac{a^2}2\left[-\frac1\theta\right]_{\frac{\pi}{4}}^{\frac{9\pi}{4}}
=\frac{16a^2}{9\pi}.
$$

**例 6**　求三叶玫瑰线 $r=a\sin3\theta,\ \theta\in[0,\pi]$ 所围区域的面积。

![三叶玫瑰的六个半叶与负极径方向](/images/campus-mathematical-analysis/27-geometry-9.webp)

**解**　利用对称性，只求第一象限半叶的面积，此时 $\theta\in[0,\dfrac\pi6]$。令 $\varphi=3\theta$，得

$$
S=6\cdot\frac{a^2}2\int_0^{\frac{\pi}{6}}\sin^23\theta\,\mathrm d\theta
=a^2\int_0^{\frac{\pi}{2}}\sin^2\varphi\,\mathrm d\varphi=\frac{\pi a^2}4.
$$

> **易错点**
>
> 当 $\dfrac\pi3<\theta<\dfrac{2\pi}3$ 时，极径为负，点在射线的反向，描出下方一叶。把参数区间延长到 $2\pi$ 会重复描线，积分也会重复计数。

## 2. 曲线的弧长

### 从折线到弧长微元

设平面曲线为 $x=x(t),\ y=y(t)$。作分划 $T_1=t_0<t_1<\cdots<t_n=T_2$，得依次排列的 $n+1$ 个点 $P_i=(x(t_i),y(t_i))$。以 $\overline{P_{i-1}P_i}$ 记线段长。

![内接折线与一小段弦](/images/campus-mathematical-analysis/27-geometry-12.webp)

**定义**　若 $\lambda=\max_i\Delta t_i\to0$ 时，折线长的极限存在、有限且与分划无关，则称曲线可求长，极限称为弧长。刘徽、祖冲之等用割圆术求圆周率，正是这样的思想。

$$
l=\lim_{\lambda\to0}\sum_{i=1}^n\overline{P_{i-1}P_i}.
$$

用勾股定理计算每段弦长，再用导数近似增量，

$$
\sum_{i=1}^n\sqrt{(\Delta x_i)^2+(\Delta y_i)^2}
\approx\sum_{i=1}^n\sqrt{x'(t_i)^2+y'(t_i)^2}\,\Delta t_i.
$$

**定义 1**　若 $x',y'$ 连续且 $x'^2+y'^2\ne0$，称曲线为光滑曲线。非零速度保证切线存在，切线方向连续变化。

**定理 1（弧长公式）**　光滑曲线可求长。弧长微分及弧长为

$$
\mathrm dl=\sqrt{x'^2+y'^2}\,\mathrm dt,\qquad
l=\int_{T_1}^{T_2}\sqrt{x'(t)^2+y'(t)^2}\,\mathrm dt.
$$

> **补充证明**　记位置向量为 $\mathbf p$，速度为 $\mathbf v$。把每段位移写成速度的积分。由反三角不等式，
>
> $$
> \left|\|\Delta\mathbf p_i\|-\|\mathbf v(t_i)\|\Delta t_i\right|
> \le\int_{t_{i-1}}^{t_i}\|\mathbf v(t)-\mathbf v(t_i)\|\,\mathrm dt.
> $$
>
> 速度在闭区间上一致连续。分划足够细时，右边不超过 $\varepsilon\Delta t_i$，累加误差至多为 $\varepsilon(T_2-T_1)$，故折线长与速度模的积分和有相同极限。

### 不可求长的连续曲线

科赫（Koch）在 1904 年发表《关于一条连续而无切线，可由初等几何构作的曲线》（*Sur une courbe continue sans tangente, obtenue par une construction géométrique élémentaire*）。

![科赫曲线第零至第四次迭代与科赫雪花](/images/campus-mathematical-analysis/27-geometry-14.webp)

> **补充说明**　每次将一段换成四段各为原长三分之一的线段。第 $n$ 次折线长为 $L_0(\dfrac{4}{3})^n$，可以任意大。这些折线的顶点都在极限曲线上，因而曲线虽连续却没有有限弧长。

### 显式方程与极坐标

对 $y=f(x)$ 取 $x=t,\ y=f(t)$，有

$$
l=\int_a^b\sqrt{1+[f'(x)]^2}\,\mathrm dx.
$$

对极坐标方程 $r=r(\theta)$，有

$$
\begin{aligned}
x&=r\cos\theta,&x'&=r'\cos\theta-r\sin\theta,\\
y&=r\sin\theta,&y'&=r'\sin\theta+r\cos\theta.
\end{aligned}
$$

两式平方相加，交叉项消去，得 $x'^2+y'^2=r^2+r'^2$，所以

$$
l=\int_\alpha^\beta\sqrt{r^2(\theta)+[r'(\theta)]^2}\,\mathrm d\theta.
$$

**例 7**　求半径为 $a$ 的圆的周长。

**解法一**　用 $y=\sqrt{a^2-x^2}$，只算第一象限。

$$
l=4\int_0^a\sqrt{1+[f'(x)]^2}\,\mathrm dx
=4a\int_0^a\frac{\mathrm dx}{\sqrt{a^2-x^2}}
=4a\left[\arcsin\frac xa\right]_0^a=2\pi a.
$$

**解法二**　用 $x=a\cos t,\ y=a\sin t$，同样只算第一象限。

$$
l=4a\int_0^{\frac{\pi}{2}}\sqrt{\cos^2t+\sin^2t}\,\mathrm dt=2\pi a.
$$

**解法三**　用 $r=a$，此时 $r'=0$，故 $l=\int_0^{2\pi}\sqrt{r^2+r'^2}\,\mathrm d\theta=a\int_0^{2\pi}\mathrm d\theta=2\pi a$。

**例 8**　求星形线 $x=a\cos^3t,\ y=a\sin^3t$ 的弧长。

![星形线与坐标轴上的四个尖点](/images/campus-mathematical-analysis/27-geometry-17.webp)

**解**　第一象限对应 $0\le t\le\dfrac\pi2$，由对称性，

$$
\begin{aligned}
s&=4\int_0^{\frac{\pi}{2}}\sqrt{x'^2+y'^2}\,\mathrm dt\\
&=4\int_0^{\frac{\pi}{2}}\sqrt{(-3a\cos^2t\sin t)^2+(3a\sin^2t\cos t)^2}\,\mathrm dt\\
&=12a\int_0^{\frac{\pi}{2}}\cos t\sin t\,\mathrm dt
=6a[\sin^2t]_0^{\frac{\pi}{2}}=6a.
\end{aligned}
$$

> **易错点**　开方得到 $3a|\cos t\sin t|$。先限定象限才能去掉绝对值。尖点处速度为零，可分段计算后取端点极限。

### 空间曲线的弧长

同理，若 $x',y',z'$ 在 $[T_1,T_2]$ 上连续且平方和不为零，则空间曲线 $(x(t),y(t),z(t))$ 的弧长为

$$
l=\int_{T_1}^{T_2}\sqrt{x'^2+y'^2+z'^2}\,\mathrm dt.
$$

**例 9**　求圆锥螺线 $x=at\cos t,\ y=-at\sin t,\ z=bt$ 第一圈的长度。

![圆锥螺线与它在水平面上的投影](/images/campus-mathematical-analysis/27-geometry-19.webp)

**解**　取 $a>0$，记 $s^2=1+\dfrac{b^2}{a^2}$，$s>0$。第一圈对应 $0\le t\le2\pi$。

$$
\begin{aligned}
l&=\int_0^{2\pi}\sqrt{a^2(\cos t-t\sin t)^2+a^2(-\sin t-t\cos t)^2+b^2}\,\mathrm dt\\
&=\int_0^{2\pi}\sqrt{a^2t^2+a^2+b^2}\,\mathrm dt\\
&=\frac a2\left[t\sqrt{t^2+s^2}+s^2\ln|t+\sqrt{t^2+s^2}|\right]_0^{2\pi}\\
&=a\left(\pi\sqrt{4\pi^2+s^2}+\frac{s^2}2\ln\frac{2\pi+\sqrt{4\pi^2+s^2}}s\right).
\end{aligned}
$$

当 $b=0$ 时，$s^2=1$，螺线退化为平面上的阿基米德螺线。它与 $r=a\theta$ 第一圈的长度相同，

$$
l=\frac a2\left[2\pi\sqrt{4\pi^2+1}+\ln(2\pi+\sqrt{4\pi^2+1})\right].
$$

## 3. 体积

### 祖暅原理与截面面积

《九章算术》所传的祖暅原理说，“夫叠碁成立积，缘幂势既同，则积不容异。”南北朝数学家祖暅（祖冲之之子）在计算球体积时总结了这一原理。两个等高立体在每一高度的截面积都相等，体积就相等。

![等高立体的等积截面及半球与挖去圆锥的圆柱](/images/campus-mathematical-analysis/27-geometry-21.webp)

在 $[a,b]$ 上作分划 $a=x_0<x_1<\cdots<x_n=b$。记 $\Delta x_i=x_i-x_{i-1}$，在每个小区间取一点 $\xi_i$。夹在平面 $x=x_{i-1}$ 与 $x=x_i$ 间的薄片，近似看成底面积为 $A(\xi_i)$、高为 $\Delta x_i$ 的柱体。

![垂直于横轴的截面及其面积](/images/campus-mathematical-analysis/27-geometry-22.webp)

若 $A(x)$ 连续，令 $\lambda=\max_i\Delta x_i\to0$，得

$$
V=\lim_{\lambda\to0}\sum_{i=1}^n A(\xi_i)\Delta x_i=\int_a^b A(x)\,\mathrm dx.
$$

**例 10（斜截圆柱）**　已知直圆柱底面半径为 $a$，平面 $P_1$ 过底面圆周上一点，与底面所在平面 $P_2$ 成夹角 $\theta$。求圆柱被这两平面截得部分的体积。

![经过底面圆周一点的斜截面](/images/campus-mathematical-analysis/27-geometry-23.webp)

**解**　取 $P_2$ 为 $xy$ 平面，底面圆心为原点，令接触点落在 $y$ 轴上，取其坐标为 $(0,-a,0)$。对 $y\in[-a,a]$，垂直于 $y$ 轴的截面是竖立的矩形，底为 $2\sqrt{a^2-y^2}$，高为 $(y+a)\tan\theta$。于是

$$
\begin{aligned}
A(y)&=2\sqrt{a^2-y^2}(y+a)\tan\theta,\\
V&=\int_{-a}^a A(y)\,\mathrm dy\\
&=2\tan\theta\left(\int_{-a}^a y\sqrt{a^2-y^2}\,\mathrm dy
+a\int_{-a}^a\sqrt{a^2-y^2}\,\mathrm dy\right)\\
&=2\tan\theta\left(0+a\cdot\frac{\pi a^2}2\right)=\pi a^3\tan\theta.
\end{aligned}
$$

第一项是奇函数在对称区间上的积分，第二个积分恰是半圆面积。

**例 10（两圆柱相交）**　求 $x^2+y^2=a^2$ 及 $x^2+z^2=a^2$ 两柱面所围的公共体积。

![两个相互垂直的圆柱在第一卦限内的公共部分](/images/campus-mathematical-analysis/27-geometry-24.webp)

**解**　先求体积的八分之一。过 $(x,0,0)$ 作垂直于 $x$ 轴的截面，得边长 $\sqrt{a^2-x^2}$ 的正方形，所以

$$
V=8\int_0^a(a^2-x^2)\,\mathrm dx=\frac{16}3a^3.
$$

### 旋转体的体积

曲线 $y=f(x)$ 与横轴之间的区域绕 $x$ 轴旋转一周，截面为半径 $|f(x)|$ 的圆盘。故 $A(x)=\pi[f(x)]^2$，

$$
V=\pi\int_a^b[f(x)]^2\,\mathrm dx.
$$

![旋转体的母线与圆盘截面](/images/campus-mathematical-analysis/27-geometry-25.webp)

若 $x=x(t),y=y(t)$，$x',y'$ 连续，且 $x'\ne0$ 以保证 $y$ 是 $x$ 的函数，则

$$
V=\pi\int_{T_1}^{T_2}y^2(t)|x'(t)|\,\mathrm dt.
$$

**例 11**　求半径为 $a$ 的球的体积。

**解**　将上半圆周 $y=\sqrt{a^2-x^2}$ 与 $x$ 轴围成的半圆绕 $x$ 轴旋转一周，得

$$
V=\pi\int_{-a}^a(a^2-x^2)\,\mathrm dx
=\pi\left[a^2x-\frac{x^3}3\right]_{-a}^a=\frac43\pi a^3.
$$

> **补充说明**　回看祖暅原理的图。在距底面 $h$ 处，半球的截面半径为 $\sqrt{a^2-h^2}$。从半径和高都为 $a$ 的圆柱中挖去一个顶点在底面圆心的同高圆锥，剩下的圆环面积也为 $\pi(a^2-h^2)$。两者的截面形状不同，面积却处处相等。

**例 12**　求旋轮线一拱与 $x$ 轴围成的图形绕 $x$ 轴旋转一周所得旋转体的体积。

**解**　代入例 4 的参数方程 $x=a(t-\sin t),\ y=a(1-\cos t)$，得

$$
V=\pi\int_0^{2\pi}y^2(t)|x'(t)|\,\mathrm dt
=\pi a^3\int_0^{2\pi}(1-\cos t)^3\,\mathrm dt=5\pi^2a^3.
$$

> **补充说明**　展开后，$\cos t$ 和 $\cos^3t$ 在整周期上的积分都为零，留下 $2\pi+3\pi=5\pi$。

### 极坐标下的旋转体体积（拓展）

设 $0\le r\le r(\theta)$，$\theta\in[\alpha,\beta]\subset[0,\pi]$。小扇形绕极轴旋转 $\Delta\varphi$ 后得到一个曲底四棱锥。记 $r_i=r(\xi_i)$，底面的两边近似为 $r_i\Delta\theta_i$ 和 $r_i\sin\xi_i\,\Delta\varphi$，高约为 $r_i$。

![小扇形绕极轴转过微小角度形成的曲底四棱锥](/images/campus-mathematical-analysis/27-geometry-28.webp)

$$
V_1\approx\frac13(r_i\Delta\theta_i)(r_i\sin\xi_i\,\Delta\varphi)r_i.
$$

旋转一周，相当于对方位角积分，得 $\Delta V_i\approx\dfrac{2\pi}3 r_i^3\sin\xi_i\,\Delta\theta_i$。累加取极限，

$$
V=\frac{2\pi}3\int_\alpha^\beta r^3(\theta)\sin\theta\,\mathrm d\theta.
$$

## 4. 旋转曲面的面积

设光滑曲线 $(x(t),y(t))$ 在 $[T_1,T_2]$ 上满足 $y(t)\ge0$。将它绕 $x$ 轴旋转一周。作分划 $T_1=t_0<\cdots<t_n=T_2$，取 $P_i=(x(t_i),y(t_i))$。连接相邻两点，线段绕轴转一周得到圆台侧面。

![母线上一段弦旋转形成的圆台侧面](/images/campus-mathematical-analysis/27-geometry-30.webp)

$$
\begin{aligned}
\Delta S_i&=\pi[y(t_{i-1})+y(t_i)]\overline{P_{i-1}P_i}\\
&\approx2\pi y(t_i)\sqrt{x'(t_i)^2+y'(t_i)^2}\,\Delta t_i.
\end{aligned}
$$

令分划的最大步长 $\lambda$ 趋于零，

$$
S=\lim_{\lambda\to0}\sum_{i=1}^n\Delta S_i
=2\pi\int_{T_1}^{T_2}y(t)\sqrt{x'(t)^2+y'(t)^2}\,\mathrm dt.
$$

> **理解关键**
>
> 圆盘体积用截面积乘轴向厚度 $\pi y^2|\mathrm dx|$。圆台侧面积用平均周长乘斜高，极限中是 $2\pi y\,\mathrm dl$。母线越陡，斜高与轴向厚度相差越大。

**例 13**　求半径为 $a$ 的球的表面积。

**解**　将上半圆周 $f(x)=\sqrt{a^2-x^2}$ 绕横轴旋转一周，得

$$
S=2\pi\int_{-a}^a f(x)\sqrt{1+[f'(x)]^2}\,\mathrm dx
=2\pi a\int_{-a}^a\frac{\sqrt{a^2-x^2}}{\sqrt{a^2-x^2}}\,\mathrm dx=4\pi a^2.
$$

**例 14**　求旋轮线一拱绕 $x$ 轴旋转一周所得旋转曲面的面积。

**解**　代入 $x=a(t-\sin t),\ y=a(1-\cos t)$。在 $[0,2\pi]$ 上，$\sin\dfrac t2\ge0$，故

$$
\begin{aligned}
S&=2\pi a^2\int_0^{2\pi}(1-\cos t)\sqrt{(1-\cos t)^2+\sin^2t}\,\mathrm dt\\
&=2\sqrt2\pi a^2\int_0^{2\pi}(1-\cos t)\sqrt{1-\cos t}\,\mathrm dt\\
&=16\pi a^2\int_0^\pi\sin^3u\,\mathrm du
=\frac{64}3\pi a^2,\qquad u=\frac t2.
\end{aligned}
$$

### 定积分的几何应用小结

下表列出微元，在对应区间上积分即得总量。弧长一行本身就是弧长微分。旋转轴为 $x$ 轴，母线取上半平面，极坐标体积公式沿用前述角度限制。

| 几何量 | 显式方程 | 参数方程 | 极坐标方程 |
| --- | --- | --- | --- |
| 平面面积 | $f(x)\,\mathrm dx$ | $\lvert yx'\rvert\,\mathrm dt$ | $\dfrac12r^2\,\mathrm d\theta$ |
| 弧长 $\mathrm dl$ | $\sqrt{1+f'^2}\,\mathrm dx$ | $\sqrt{x'^2+y'^2}\,\mathrm dt$ | $\sqrt{r^2+r'^2}\,\mathrm d\theta$ |
| 旋转体体积 | $\pi f^2\,\mathrm dx$ | $\pi y^2\lvert x'\rvert\,\mathrm dt$ | $\dfrac{2\pi}3r^3\sin\theta\,\mathrm d\theta$ |
| 旋转曲面面积 | $2\pi f\,\mathrm dl$ | $2\pi y\,\mathrm dl$ | $2\pi r\sin\theta\,\mathrm dl$ |

一般立体仍可按祖暅原理用截面积计算，$V=\int_a^b A(x)\,\mathrm dx$。

## 5. 平面曲线的曲率

### 切线转角与弧长

曲率度量曲线的弯曲程度。沿弧段 $AB$ 前进，记切线方向变化的角度为 $\Delta\varphi$，弧长为 $\Delta s$，称 $\overline K=\dfrac{\Delta\varphi}{\Delta s}$ 为平均曲率。

![相同弧长比较转角，相同转角比较弧长](/images/campus-mathematical-analysis/27-geometry-35.webp)

直线的切线方向不变，$\Delta\varphi=0$，所以 $\overline K=0$。半径为 $R$ 的圆上，切线的转角等于半径 $OA$ 与 $OB$ 的夹角 $\Delta\alpha$，故

$$
\overline K=\frac{\Delta\varphi}{\Delta s}
=\frac{\Delta\alpha}{R\Delta\alpha}=\frac1R.
$$

![圆的两条切线与对应的半径](/images/campus-mathematical-analysis/27-geometry-36.webp)

圆周上每一段的平均曲率相同。半径越大，弯曲程度越小，所以地球表面在小范围内看起来近似平面。

**定义 1**　若 $B\to A$ 时，极限 $\lim\limits_{\Delta s\to0}\dfrac{\Delta\varphi}{\Delta s}$ 存在，将它记作 $\dfrac{\mathrm d\varphi}{\mathrm ds}$，其绝对值称为曲线在 $A$ 点的曲率，

$$
K=\left|\frac{\mathrm d\varphi}{\mathrm ds}\right|
=\left|\lim_{\Delta s\to0}\frac{\Delta\varphi}{\Delta s}\right|.
$$

![两点靠近时切线倾角的变化](/images/campus-mathematical-analysis/27-geometry-37.webp)

### 显函数的曲率

曲线具有连续导数时，$\Delta x$ 充分小可用弦 $MN$ 代替弧，$\Delta s\approx\sqrt{(\Delta x)^2+(\Delta y)^2}$。沿 $x$ 增大的方向，

$$
\mathrm ds=\sqrt{(\mathrm dx)^2+(\mathrm dy)^2}
=\sqrt{1+y'^2}\,\mathrm dx=\sqrt{1+[f'(x)]^2}\,\mathrm dx.
$$

![弦长、横纵坐标增量和切线转角](/images/campus-mathematical-analysis/27-geometry-38.webp)

在二阶可导处，由切线斜率 $k=y'=\tan\varphi$，局部取 $\varphi=\arctan y'=\arctan f'(x)$，两边对 $x$ 求导得

$$
\frac{\mathrm d\varphi}{\mathrm dx}=\frac{y''}{1+y'^2},\qquad
\mathrm d\varphi=\frac{y''}{1+y'^2}\,\mathrm dx.
$$

以角度微分除以弧长微分，得

$$
K=\left|\frac{\dfrac{y''}{1+y'^2}\,\mathrm dx}{\sqrt{1+y'^2}\,\mathrm dx}\right|
=\frac{|y''|}{(1+y'^2)^{\frac{3}{2}}}.
$$

### 参数方程的曲率

对 $x=x(t),y=y(t)$，在 $x'\ne0$ 处，局部取 $\varphi=\arctan\dfrac{\mathrm dy}{\mathrm dx}=\arctan\dfrac{y'}{x'}$。这里撇号表示对 $t$ 求导。

$$
\begin{aligned}
\mathrm d\varphi
&=\frac{1}{1+\left(\dfrac{y'}{x'}\right)^2}
\frac{y''x'-y'x''}{x'^2}\,\mathrm dt
=\frac{y''x'-y'x''}{x'^2+y'^2}\,\mathrm dt,\\
\mathrm ds&=\sqrt{x'^2+y'^2}\,\mathrm dt,\\
K&=\frac{|y''x'-y'x''|}{(x'^2+y'^2)^{\frac{3}{2}}}.
\end{aligned}
$$

把显函数视为以 $x$ 为参数的曲线 $(x,y(x))$，分子成为 $|y''\cdot1-y'\cdot0|$，分母为 $(1+y'^2)^{\frac{3}{2}}$，与前式一致。对圆 $x=R\cos t,\ y=R\sin t$，代入得 $K=\dfrac{R^2}{R^3}=\dfrac1R$。

> **补充说明**　竖直切线处不能直接用斜率求角。只要速度不为零，仍可改用另一坐标轴量角，参数曲率公式依然成立。

**定义 2**　当 $K>0$ 时，称 $\rho=\dfrac1K$ 为曲率半径。在该点与曲线相切、半径为 $\rho$ 且圆心位于曲线弯向一侧的圆，称为曲率圆。

![曲率圆及同一曲线上不同位置的曲率半径](/images/campus-mathematical-analysis/27-geometry-41.webp)

## 课堂小结

先画出微元，再选积分变量。平面面积看条带的高或扇形的圆心角，体积看截面积，旋转曲面面积看一小段弧扫过的窄带。换参数时检查描线次数、积分方向和开方后的绝对值。求曲率时，切线转角要除以实际走过的弧长。
