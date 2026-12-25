---
slug: "28-physical-applications"
title: "定积分的物理应用"
summary: "用微元法处理定积分的物理应用：弧的质心、连续量的平均值、变力做功，以及质量、水压力和电荷等静态分布总量。"
updatedAt: "2026-12-17"
content_type: "reference"
group: "course"
displayNumber: "28"
tags: ["数学分析"]
sources: [{"kind": "article", "title": "28定积分的物理应用.pdf", "url": "https://drive.google.com/file/d/1DV6SWvkVqZ7oJFJvzC6SR2eUIaGXifYD/view?usp=drivesdk"}]
prereqs:
  - target: "campus-mathematical-analysis/25-fundamental-theorem-of-calculus"
    label: "定积分的计算与微积分基本定理"
---

第四章「一元函数积分学」的 4.6 节讲「定积分的物理应用」。前面的几讲把定积分当作面积或 Riemann 和的极限来处理，这一讲回到物理背景：当某个量沿一段区间连续分布时，先写出它在小区间上的近似值——微元，再求和取极限得到定积分。质心、平均值、功、水压力、电荷总量都可以用同一套流程计算。

## 微元法

定积分与微元法的各个环节对应如下：

- 定积分：$\displaystyle I=\int_a^b f(x)\,\mathrm dx$；
- 微分：$\mathrm dI=f(x)\,\mathrm dx$；
- 微元（连续 $\to$ 离散）：$\Delta I=f(\xi_i)\Delta x_i$；
- 黎曼和：$\displaystyle\sum_{i=1}^n f(\xi_i)\Delta x_i$；
- 取极限（离散 $\to$ 连续）：
  $$
  I=\int_a^b f(x)\,\mathrm dx=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i.
  $$

**微元法的核心**：根据物理量 $I$ 的定义或规律确定微元 $f(\xi_i)\Delta x_i$ 的表达式。

> **补充说明**：实际操作时通常按四步走：
>
> 1. 选取积分变量 $x$（例如位置、深度、角度）并确定它的变化区间 $[a,b]$；
> 2. 在 $[x,x+\mathrm dx]$ 上「以常代变、以直代曲」，把所求量写成 $f(x)\,\mathrm dx$（略去比 $\mathrm dx$ 更高阶的部分）；
> 3. 检查 $\mathrm dI=f(x)\,\mathrm dx$ 的量纲与物理意义是否合理；
> 4. 在 $[a,b]$ 上积分得到总量。
>
> 微元必须是所求量在小区间上的一阶近似；若误差与 $\Delta x$ 同阶而非更高阶，求和后不会消失，积分就会算错。

## 质心（重心）

### 有限个质点的质心

假如在平面上有 $n$ 个质点 $(x_i,y_i)$（$i=1,2,\cdots,n$），每一个质点的质量为 $m_i$，则这个质点系质心的坐标为
$$
\bar x=\frac{\sum_{i=1}^n m_ix_i}{\sum_{i=1}^n m_i},\qquad
\bar y=\frac{\sum_{i=1}^n m_iy_i}{\sum_{i=1}^n m_i}.
$$

### 弧的质心

为简便起见，设物体为均匀的，即密度为常数 $\rho$，这时重心由图形的形状完全决定，所以均匀物体的质心也叫做**形心**。如何确定质心？

设 $l$ 为一段光滑曲线，把 $l$ 分成 $n$ 个小段 $\Delta l_1,\Delta l_2,\cdots,\Delta l_n$，长度分别为 $\Delta s_1,\Delta s_2,\cdots,\Delta s_n$。则每一小段的质量为 $\rho\Delta s_i$。在 $\Delta l_i$ 内任取一点 $(\xi_i,\eta_i)$，并把这一段看作是质量集中在这点的质点，于是
$$
\bar x\approx\frac{\sum_{i=1}^n\xi_i\rho\Delta s_i}{\sum_{i=1}^n\rho\Delta s_i}
=\frac{\sum_{i=1}^n\xi_i\Delta s_i}{\sum_{i=1}^n\Delta s_i},
\qquad
\bar y\approx\frac{\sum_{i=1}^n\eta_i\rho\Delta s_i}{\sum_{i=1}^n\rho\Delta s_i}
=\frac{\sum_{i=1}^n\eta_i\Delta s_i}{\sum_{i=1}^n\Delta s_i}.
$$
令 $\lambda\to0$ 得曲线的质心坐标为
$$
\bar x=\frac{\int_l x\,\mathrm ds}{\int_l\mathrm ds},\qquad
\bar y=\frac{\int_l y\,\mathrm ds}{\int_l\mathrm ds}.
$$

![光滑曲线分小段，Δsᵢ 上取点 (ξᵢ,ηᵢ)，质量近似集中在该点](/images/campus-mathematical-analysis/lecture28-p04-arc-centroid.webp)

*图 1：把弧段 $\Delta l_i$ 的质量 $\rho\Delta s_i$ 集中在 $(\xi_i,\eta_i)$，再用有限质点系的质心公式。*

弧长的微分：
$$
\mathrm ds=\sqrt{1+f'(x)^2}\,\mathrm dx,\qquad
\mathrm ds=\sqrt{x'(t)^2+y'(t)^2}\,\mathrm dt,\qquad
\mathrm ds=\sqrt{r^2(\theta)+r'^2(\theta)}\,\mathrm d\theta.
$$

> **补充说明**：前两个弧微分公式分别对应直角坐标 $y=f(x)$ 与参数方程 $(x(t),y(t))$，第三个对应极坐标 $r=r(\theta)$。它们的来源都是「以直代曲」：在小区间上，弧长用切线段或小直角三角形斜边近似，再取极限。均匀时密度 $\rho$ 在分子、分母中约去，所以形心坐标只依赖曲线的几何形状。

如果密度 $\rho$ 不是常数，而是连续函数，那么仍用微元分析可得曲线段质心的坐标为
$$
\bar x=\frac{\int_l x\rho\,\mathrm ds}{\int_l\rho\,\mathrm ds},\qquad
\bar y=\frac{\int_l y\rho\,\mathrm ds}{\int_l\rho\,\mathrm ds}.
$$
式中 $\displaystyle\int_l\rho\,\mathrm ds$ 为曲线段 $l$ 的总质量。

**例 1** 求以 $r$ 为半径的半圆弧的形心。

**解** 设此半圆弧的方程为
$$
y=\sqrt{r^2-x^2}.
$$
由对称性知道 $\bar x=0$，因此只要求 $\bar y$。对半圆弧而言
$$
\bar y=\frac{\int_{-r}^r y\sqrt{1+y'^2}\,\mathrm dx}{s}
=\frac{2\pi\int_{-r}^r y\sqrt{1+y'^2}\,\mathrm dx}{2\pi s}
=\frac{S_{\text{球}}}{2\pi s}
=\frac{4\pi r^2}{2\pi\cdot\pi r}
=\frac{2r}{\pi}.
$$

![上半圆弧 y=√(r²-x²)，标出形心位置](/images/campus-mathematical-analysis/lecture28-p05-semicircle-centroid.webp)

*图 2：半径为 $r$ 的上半圆弧，形心在 $y$ 轴上距圆心 $\dfrac{2r}{\pi}$ 处。*

> **补充说明**：分子、分母同乘 $2\pi$ 是为了借用旋转曲面面积公式。半圆弧绕 $x$ 轴旋转一周得到球面，其面积为
> $$
> S_{\text{球}}=2\pi\int_{-r}^r y\sqrt{1+y'^2}\,\mathrm dx=4\pi r^2,
> $$
> 半圆弧长 $s=\pi r$。于是 $\bar y=\dfrac{4\pi r^2}{2\pi\cdot\pi r}=\dfrac{2r}{\pi}$。
>
> 也可以直接算：$y'=-\dfrac{x}{\sqrt{r^2-x^2}}$，$\sqrt{1+y'^2}=\dfrac{r}{\sqrt{r^2-x^2}}$，所以 $y\sqrt{1+y'^2}=r$，分子 $\int_{-r}^r r\,\mathrm dx=2r^2$，除以 $s=\pi r$ 同样得 $\dfrac{2r}{\pi}$。注意 $\dfrac{2r}{\pi}\approx0.637r$，大于 $\dfrac r2$，说明形心偏向弧的顶部——弧的上半部较长且离 $x$ 轴较远；而且形心不在弧上，不必是曲线上的点。

## 平均值

### 一组数的平均值

例如：用游标卡尺测量小球的直径，共测 $n$ 次，测得的数值为 $D_1,D_2,\cdots,D_n$，取算术平均值
$$
\bar D=\frac{D_1+D_2+\cdots+D_n}{n}
$$
来描述小球的直径。

### 连续变化量的平均值

函数 $y=f(x)$ 在区间内连续变化时的平均值，例如平均速度、平均压强、平均功率等。如何求连续函数 $y=f(x)$ 在区间 $[a,b]$ 上的平均值 $\bar y$？

把区间 $[a,b]$ 分成 $n$ 个相等的小区间，分点是 $a=x_0<x_1<x_2<\cdots<x_n=b$，$\Delta x=\dfrac{b-a}{n}$，每一个分点 $x_i$ 上的函数值是 $y_i$（$i=1,2,\cdots,n$）。取 $y_i$ 的算术平均值
$$
\frac{y_1+y_2+\cdots+y_n}{n}
=\frac{1}{b-a}(y_1+y_2+\cdots+y_n)\Delta x.
$$
当 $\Delta x\to0$ 时，上述平均值也就趋于 $\bar y$，即
$$
\bar y=\lim_{\Delta x\to0}\frac{1}{b-a}(y_1+y_2+\cdots+y_n)\Delta x
=\frac{1}{b-a}\lim_{\Delta x\to0}\sum_{i=1}^n y_i\Delta x
=\frac{1}{b-a}\int_a^b f(x)\,\mathrm dx.
$$
即为**积分平均值**：
$$
\bar y=\frac{1}{b-a}\int_a^b f(x)\,\mathrm dx.
$$

> **补充说明**：为什么除以 $b-a$ 而不是除以 $n$？因为把 $\dfrac1b-\dfrac1a$ 改写后，$\dfrac1n=\dfrac{\Delta x}{b-a}$，每个小区间按长度 $\Delta x$ 加权。若 $f$ 为常数 $c$，公式给出 $\bar y=c$；若 $f$ 连续，由积分中值定理，存在 $\xi\in[a,b]$ 使 $\bar y=f(\xi)$，即平均值一定能被区间内某点的函数值取到。几何上，$\bar y$ 是使矩形面积 $\bar y(b-a)$ 等于曲边梯形面积 $\int_a^b f(x)\,\mathrm dx$ 的高度。

**例 2** 交流电的平均功率。

设交流电流 $i(t)=I_m\sin\omega t$，其中 $I_m$ 表示电流的最大值，周期 $T=\dfrac{2\pi}{\omega}$。

**解** 平均功率等于总做功除以总时间，即
$$
\bar P=\frac1T\int_0^T P(t)\,\mathrm dt=\frac1T\int_0^T i^2(t)R\,\mathrm dt.
$$
所以，
$$
\begin{aligned}
\bar P&=\frac{I_m^2R}{\frac{2\pi}{\omega}}\int_0^{\frac{2\pi}{\omega}}\sin^2(\omega t)\,\mathrm dt
=\frac{I_m^2R\omega}{2\pi}\int_0^{\frac{2\pi}{\omega}}\sin^2(\omega t)\,\mathrm dt\\
&=\frac{I_m^2R\omega}{2\pi}\int_0^{\frac{2\pi}{\omega}}\frac{1-\cos2\omega t}{2}\,\mathrm dt
=\frac{I_m^2R}{2}.
\end{aligned}
$$

> **补充说明**：最后一步利用了 $\displaystyle\int_0^{\frac{2\pi}{\omega}}\frac12\,\mathrm dt=\frac{\pi}{\omega}$，而 $\cos2\omega t$ 在一个周期内的积分为 $0$。也可以先令 $u=\omega t$，则 $\bar P=\dfrac{I_m^2R}{2\pi}\int_0^{2\pi}\sin^2u\,\mathrm du=\dfrac{I_m^2R}{2}$。这说明交流电的平均功率等于最大电流平方乘以电阻的一半；若用有效值 $I_{\text{rms}}=I_m/\sqrt2$，就是熟悉的 $P=I_{\text{rms}}^2R$。

## 功

物体受力 $F$ 的作用，沿直线从点 $a$ 移动到点 $b$。

常力做功
$$
W=F(b-a).
$$
变力做功 $F=f(x)$ 时，
$$
W=\lim_{\lambda\to0}\sum_{i=1}^n f(\xi_i)\Delta x_i=\int_a^b f(x)\,\mathrm dx.
$$

> **补充说明**：功的微元是「力 $\times$ 位移微元」，$\mathrm dW=f(x)\,\mathrm dx$。上一讲的例 4.3 把这一公式用到万有引力 $F=k\dfrac{Mm}{r^2}$ 上，并取上限为 $+\infty$ 得到脱离引力范围所需的功，是无穷区间上反常积分的物理来源。

## 静态分布求总量

**例 4** 一根金属棒，其密度分布为 $\rho(x)=2x^2+3x+6\ (\mathrm{kg/m})$，求这根金属棒的质量 $m$。

![金属棒占据 x 轴上从 0 到 6 的区间](/images/campus-mathematical-analysis/lecture28-p10-rod-mass.webp)

*图 3：金属棒占据 $x$ 轴上的区间 $[0,6]$，密度随位置 $x$ 变化。*

**解** 质量微元 $\mathrm dm=\rho(x)\,\mathrm dx$，所以
$$
m=\int_0^6(2x^2+3x+6)\,\mathrm dx
=\left(\frac23x^3+\frac32x^2+6x\right)\Big|_0^6
=234\ (\mathrm{kg}).
$$

> **补充说明**：在小区间 $[x,x+\mathrm dx]$ 上，密度近似为常数 $\rho(x)$，小段质量就是 $\rho(x)\,\mathrm dx$。代上限 $6$：$\frac23\cdot216=144$，$\frac32\cdot36=54$，$6\cdot6=36$，合计 $234$。量纲也正确：$\rho$ 的单位是 $\mathrm{kg/m}$，乘 $\mathrm dx$ 得 $\mathrm{kg}$。

**例 5** 求圆心在水下 $10\ \mathrm m$，半径为 $1\ \mathrm m$ 的竖直放置的圆形铁片所受到的水压力。

**解** 浸在液体中的物体在深度为 $h$ 的地方所受到的压强为
$$
p=h\cdot\rho g,
$$
这里，$\rho$ 是液体的密度，$g$ 是重力加速度。

以铁片的圆心为原点、沿铅垂线方向向下为 $x$ 轴的正向建立坐标系，于是铁片在深度为 $10+x$ 处（$-1\le x\le1$）受到的压强为 $(10+x)\rho g$，在圆铁片上截取与水面平行、以微元 $\mathrm dx$ 为宽度的一条带域，则带域的面积为
$$
\mathrm dS=2\sqrt{1-x^2}\,\mathrm dx.
$$
带域上所受到的压力为
$$
\mathrm dF=p\,\mathrm dS=(10+x)\rho g\cdot2\sqrt{1-x^2}\,\mathrm dx.
$$
于是铁片所受到的水压力为
$$
F=2\rho g\int_{-1}^1(10+x)\sqrt{1-x^2}\,\mathrm dx=10\pi\rho g\ (\mathrm N).
$$

![圆形铁片圆心在水下 10 m，带域宽 dx，深度 10+x](/images/campus-mathematical-analysis/lecture28-p11-water-pressure.webp)

*图 4：深度从水面往下量；圆心处深度 $10$，坐标 $x$ 向下为正，故带域深度为 $10+x$。*

> **补充说明**：带域是水平窄条，它的左右两端在圆 $x^2+y^2=1$ 上，$y=\pm\sqrt{1-x^2}$，所以宽度为 $2\sqrt{1-x^2}$，面积为宽乘高 $\mathrm dx$。同一深度处压强各向同性，把窄条上的压强都取为 $(10+x)\rho g$。
>
> 积分拆成两项：
> $$
> \int_{-1}^1(10+x)\sqrt{1-x^2}\,\mathrm dx
> =10\int_{-1}^1\sqrt{1-x^2}\,\mathrm dx+\int_{-1}^1 x\sqrt{1-x^2}\,\mathrm dx.
> $$
> 第一项是单位半圆面积 $\dfrac{\pi}{2}$；第二项被积函数为奇函数、区间对称，积分为 $0$。故 $F=2\rho g\cdot10\cdot\dfrac{\pi}{2}=10\pi\rho g$。取 $\rho=1000\ \mathrm{kg/m^3}$、$g=9.8\ \mathrm{m/s^2}$，约为 $3.08\times10^5\ \mathrm N$。若圆心深度为 $H$、圆半径为 $r$，同理 $\int_{-r}^r x\sqrt{r^2-x^2}\,\mathrm dx=0$，而圆面积为 $\pi r^2$，所以压力为 $F=\rho gH\cdot\pi r^2$，即圆心处压强乘以圆面积；本题 $H=10$、$r=1$ 给出 $10\pi\rho g$。

**例 6** 若上半个金属环 $x^2+y^2=R^2$（$y\ge0$）上的任何一点处的电荷线密度等于该点到 $y$ 轴的距离的平方，求环上的总电量。

**解** 将金属环的方程写成参数形式
$$
\begin{cases}
x=R\cos t,\\
y=R\sin t,
\end{cases}\qquad t\in[0,\pi],
$$
于是
$$
\mathrm dl=\sqrt{x'^2(t)+y'^2(t)}\,\mathrm dt=R\,\mathrm dt.
$$
电荷密度分布函数 $f(t)=[x(t)]^2=R^2\cos^2t$，因此
$$
\mathrm dQ=f(t)\,\mathrm dl=R^3\cos^2t\,\mathrm dt.
$$
所以，环上的总电量为
$$
Q=R^3\int_0^\pi\cos^2t\,\mathrm dt=\frac{\pi R^3}{2}.
$$

![上半圆环 x²+y²=R²，y≥0](/images/campus-mathematical-analysis/lecture28-p12-charged-ring.webp)

*图 5：上半圆环，参数 $t$ 从 $0$ 到 $\pi$ 恰好走遍整个上半圆。*

> **补充说明**：点到 $y$ 轴的距离是 $|x|$，其平方为 $x^2=R^2\cos^2t$，无须加绝对值。弧微分 $\mathrm dl=\sqrt{(-R\sin t)^2+(R\cos t)^2}\,\mathrm dt=R\,\mathrm dt$，因为半径恒为 $R$。最后
> $$
> \int_0^\pi\cos^2t\,\mathrm dt
> =\int_0^\pi\frac{1+\cos2t}{2}\,\mathrm dt
> =\frac{\pi}{2},
> $$
> 故 $Q=\dfrac{\pi R^3}{2}$。这里线密度不是常数，但微元公式 $\mathrm dQ=f(t)\,\mathrm dl$ 仍然成立：在小段上把线密度近似为常数即可。

## 课堂小结

> **关键结论**：物理应用的总方法是微元法：选变量、取小区间、以常代变写出 $\mathrm dI=f(x)\,\mathrm dx$、积分求总量。曲线形心 $\bar x=\dfrac{\int_l x\,\mathrm ds}{\int_l\mathrm ds}$（变密度时分子分母同乘 $\rho$），积分平均值 $\bar y=\dfrac1{b-a}\int_a^b f(x)\,\mathrm dx$，变力做功 $W=\int_a^b f(x)\,\mathrm dx$，静态分布（质量、水压力、电荷）按分布规律写微元后积分。

> **易错点**：写微元前先建好坐标系并核对每个量的表达式——水压力要区分深度与坐标；对称区间上奇函数的积分为 $0$ 可以简化计算，但非对称的分布不能省略；弧长微元不要漏掉 $\sqrt{1+y'^2}$ 或参数方程的 $R\,\mathrm dt$。
