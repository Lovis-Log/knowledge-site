---
slug: "homework-07"
title: "第 7 次作业（机械波）"
summary: "机械波原题与解答。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "07"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "7 机械波习题 (1).pdf", "url": "https://drive.google.com/file/d/1Sr3lzqDxV8wDxsdnsvgJqggmIlG0XnUK/view?usp=drivesdk"}, {"kind": "article", "title": "7 机械波习题详解.pdf", "url": "https://drive.google.com/file/d/1nnHoHDDQXI-jy5gkM1zC_O8BrUKYfbYZ/view?usp=drivesdk"}]
---

原卷计算题第 5 题未附解答，题下保留补充解答。详解另有一道驻波选择题，列在篇末。

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 由波函数判断周期、频率、波长与波速 -->

已知一平面简谐波的表达式为 $y=A\cos(at-bx)$（$a$、$b$ 为正值常量），则［ ］

（A）波的频率为 $a$；（B）波的传播速度为 $b/a$；

（C）波长为 $\dfrac{\pi}{b}$；（D）波的周期为 $\dfrac{2\pi}{a}$。

**解答**　D

由 $y=A\cos(at-bx)=A\cos\left(\dfrac{2\pi}{\dfrac{2\pi}{a}}t-\dfrac{2\pi}{\dfrac{2\pi}{b}}x\right)$，可知周期 $T=\dfrac{2\pi}{a}$，波长为 $\dfrac{2\pi}{b}$。

> **补充说明**：频率 $\nu=\dfrac{a}{2\pi}$（不是 $a$），波速 $u=\dfrac{\omega}{k}=\dfrac{a}{b}$（不是 $b/a$），波长 $\lambda=\dfrac{2\pi}{b}$（不是 $\dfrac{\pi}{b}$），只有周期 $\dfrac{2\pi}{a}$ 正确，选 D。

### 题目 2 · 选择题 2

<!-- homework-topic: 由 $P$ 点振动方程判断各点振动方程与波函数 -->

如图，一平面简谐波以波速 $u$ 沿 $x$ 轴正方向传播，$O$ 为坐标原点。已知 $P$ 点的振动方程为 $y=A\cos\omega t$，则［ ］

![O、P、C 三点与波速 u 方向](/course-materials/campus-basic-physics/figures/37-01.png)

（A）$O$ 点的振动方程为 $y=A\cos[\omega(t-\dfrac{l}{u})]$；

（B）波的表达式为 $y=A\cos\{\omega[t-(\dfrac{l}{u})-(\dfrac{x}{u})]\}$；

（C）波的表达式为 $y=A\cos\{\omega[t+(\dfrac{l}{u})-(\dfrac{x}{u})]\}$；

（D）$C$ 点的振动方程为 $y=A\cos[\omega(t-\dfrac{3l}{u})]$。

**解答**　C

波向右传播，原点 $O$ 的振动相位要超前 $P$ 点 $\dfrac{\omega l}{u}$，所以原点 $O$ 的振动方程为 $y=A\cos\{\omega[t+(\dfrac{l}{u})+\varphi_0]\}$（$P$ 点初相为 $0$，故 $\varphi_0=0$），因而波方程为

$$
y=A\cos\left\{\omega\left[t-\frac{x}{u}+\frac{l}{u}\right]\right\}
$$

可得答案为 C。

> **补充说明**：把 $x=l$ 代入波方程得 $y=A\cos\omega t$，与 $P$ 点振动方程一致；$O$ 点（$x=0$）为 $A\cos[\omega(t+\dfrac{l}{u})]$，比 $P$ 点早振动 $\dfrac{l}{u}$。

### 题目 3 · 选择题 3

<!-- homework-topic: 由 $t=t'$ 时刻波形曲线求原点的振动方程 -->

一平面简谐波以速度 $u$ 沿 $x$ 轴正方向传播，在 $t=t'$ 时波形曲线如图所示。则坐标原点 $O$ 的振动方程为［ ］

![t=t' 时刻波形，b 标出半个波长](/course-materials/campus-basic-physics/figures/37-02.webp)

（A）$y=a\cos\left[\dfrac{u}{b}(t-t')+\dfrac{\pi}{2}\right]$；

（B）$y=a\cos\left[2\pi\dfrac{u}{b}(t-t')-\dfrac{\pi}{2}\right]$；

（C）$y=a\cos\left[\pi\dfrac{u}{b}(t+t')+\dfrac{\pi}{2}\right]$；

（D）$y=a\cos\left[\pi\dfrac{u}{b}(t-t')-\dfrac{\pi}{2}\right]$。

**解答**　D

令波的表达式为

$$
y=a\cos\left[2\pi\left(\nu t-\frac{x}{\lambda}\right)+\varphi\right]
$$

当 $t=t'$ 时，

$$
y=a\cos\left[2\pi\left(\nu t'-\frac{x}{\lambda}\right)+\varphi\right]
$$

由图知，此时 $x=0$ 处的相位（对 $t$ 而言的初相）$2\pi\nu t'+\varphi=-\dfrac{\pi}{2}$，所以 $\varphi=-\dfrac{\pi}{2}-2\pi\nu t'$。
由图得 $\lambda=2b$，$\nu=\dfrac{u}{\lambda}=\dfrac{u}{2b}$。
故 $x=0$ 处

$$
y=a\cos[2\pi\nu t+\varphi]=a\cos\left[\frac{\pi u}{b}(t-t')-\frac{\pi}{2}\right]
$$

选 D。

> **易错点**　波形图的横轴是位置。右行波满足 $\dfrac{\partial y}{\partial t}=-u\dfrac{\partial y}{\partial x}$，左行波则取正号。只读曲线斜率还不能确定质点速度方向。

### 题目 4 · 选择题 4

<!-- homework-topic: 行波中质元动能与弹性势能的关系 -->

当一平面简谐机械波在弹性媒质中传播时，下述各结论哪个是正确的？［ ］

（A）媒质质元的振动动能增大时，其弹性势能减小，总机械能守恒；

（B）媒质质元的振动动能和弹性势能都作周期性变化，但二者的相位不相同；

（C）媒质质元的振动动能和弹性势能的相位在任一时刻都相同，但二者的数值不等；

（D）媒质质元在其平衡位置处弹性势能最大。

**解答**　D

当机械波传播到某一媒质质元时，媒质质元在平衡位置处形变最大，因此其弹性势能也最大。运动到最大位移处形变最小，其弹性势能最小。媒质质元的振动动能和弹性势能是等相位的，能量向前传播，媒质质元机械能不守恒。所以答案应选 D。

> **补充说明**：行波中动能密度与势能密度同相位且数值相等，故（C）“数值不等”不对；总机械能随能量向前传播而周期性变化，不守恒。

## 二、填空题

### 题目 5 · 填空题 1

<!-- homework-topic: 由波函数求给定点的振动方程与两点相位差 -->

已知一平面简谐波的表达式为 $y=0.25\cos(125t-0.37x)$（SI），则

$x_1=10\ \text{m}$ 点处质点的振动方程为 \_\_\_\_\_\_；

$x_1=10\ \text{m}$ 和 $x_2=25\ \text{m}$ 两点间的振动相位差为 \_\_\_\_\_\_。

**解答**　$y=0.25\cos(125t-3.7)$（SI）；$\Delta\varphi=-5.55\ \text{rad}$。

（1）$x_1=10\ \text{m}$ 的振动方程为

$$
y_{x=10}=0.25\cos(125t-3.7)
$$

（2）因 $x_2=25\ \text{m}$ 的振动方程为 $y_{x=25}=0.25\cos(125t-9.25)$，所以 $x_2$ 与 $x_1$ 两点间相位差

$$
\Delta\varphi=\varphi_2-\varphi_1=-5.55\ \text{rad}
$$

> **补充说明**：相位差大小为 $5.55\ \text{rad}$，按 $\varphi_2-\varphi_1$ 计为 $-5.55\ \text{rad}$，即 $x_2$ 处相位比 $x_1$ 处落后 $5.55\ \text{rad}$。

### 题目 6 · 填空题 2

<!-- homework-topic: 波沿 $-x$ 传播时求 $O$ 点振动方程与波动表达式 -->

如图所示，一平面简谐波沿 $Ox$ 轴负向传播，波速大小为 $u$，若 $P$ 处质点的振动方程为 $y_P=A\cos(\omega t+\varphi)$，则

$O$ 处质点的振动方程 \_\_\_\_\_\_；

该波的波动表达式 \_\_\_\_\_\_。

![P 在 O 左侧，相距 L，波沿 −x 传播](/course-materials/campus-basic-physics/figures/37-03.png)

**解答**　$y_O=A\cos\left[\omega\left(t+\dfrac{L}{u}\right)+\varphi\right]$；$y=A\cos\left[\omega\left(t+\dfrac{x+L}{u}\right)+\varphi\right]$（SI）

（1）$O$ 处质点振动方程

$$
y_O=A\cos\left[\omega\left(t+\frac{L}{u}\right)+\varphi\right]
$$

（2）波动表达式

$$
y=A\cos\left[\omega\left(t+\frac{x+L}{u}\right)+\varphi\right]
$$

> **补充说明**：$\omega\dfrac{x+L}{u}=\omega\dfrac{x}{u}+\dfrac{\omega L}{u}$，与用 $\varphi_0=\varphi+\dfrac{\omega L}{u}$ 写出的结果一致；波沿 $-x$ 传播，$O$ 点相位比 $P$ 点超前 $\dfrac{\omega L}{u}$。

> **理解关键**　沿负方向传播时，位置越靠左，振动越滞后。写出相位后让它保持不变，检查随时间增加的位置是否向左移动。

### 题目 7 · 填空题 3

<!-- homework-topic: 由 $t=0$ 波形求波动表达式与 $P$ 点振动方程 -->

图示为一平面简谐波在 $t=0$ 时刻的波形图，则该波的波动表达式 \_\_\_\_\_\_；$P$ 处质点的振动方程为 \_\_\_\_\_\_。

![t=0 波形，u=0.08 m/s，P 在 x=0.20 m 处](/course-materials/campus-basic-physics/figures/37-04.webp)

**解答**　$y=0.04\cos\left[2\pi\left(\dfrac{t}{5}-\dfrac{x}{0.4}\right)-\dfrac{\pi}{2}\right]$（SI）；$y_P=0.04\cos\left(0.4\pi t-\dfrac{3\pi}{2}\right)$（SI）

（1）$O$ 处质点，$t=0$ 时

$$
y_O=A\cos\varphi=0,\qquad v_O=-A\omega\sin\varphi>0
$$

所以 $\varphi=-\dfrac{1}{2}\pi$，又有

$$
T=\frac{\lambda}{u}=\frac{0.40}{0.08}=5\ \text{s}
$$

故波动表达式为

$$
y=0.04\cos\left[2\pi\left(\frac{t}{5}-\frac{x}{0.4}\right)-\frac{\pi}{2}\right]\quad(\text{SI})
$$

（2）$P$ 处质点的振动方程为

$$
y_P=0.04\cos\left[2\pi\left(\frac{t}{5}-\frac{0.2}{0.4}\right)-\frac{\pi}{2}\right]=0.04\cos\left(0.4\pi t-\frac{3\pi}{2}\right)\quad(\text{SI})
$$

> **补充说明**：$y_P=0.04\cos\left(0.4\pi t-\dfrac{3\pi}{2}\right)=0.04\cos\left(0.4\pi t+\dfrac{\pi}{2}\right)$，两种写法等价。

### 题目 8 · 填空题 4

<!-- homework-topic: 平面简谐波的能量密度与通过截面的总能量 -->

一平面简谐波，频率为 $1.0\times10^{3}\ \text{Hz}$，波速为 $1.0\times10^{3}\ \text{m/s}$，振幅为 $1.0\times10^{-4}\ \text{m}$，在截面积为 $4.0\times10^{-4}\ \text{m}^2$ 的管内介质中传播，若介质的密度为 $8.0\times10^{2}\ \text{kg}\cdot\text{m}^{-3}$，则该波的能量密度 \_\_\_\_\_\_；该波在 $60\ \text{s}$ 内垂直通过截面的总能量为 \_\_\_\_\_\_。

**解答**　平均能量密度 $\bar w\approx1.58\times10^2\ \mathrm{J\cdot m^{-3}}$，通过截面的能量约为 $3.79\times10^3\ \mathrm J$。

（1）先求平均能流密度，再除以波速得到平均能量密度。

$$
I=\frac{1}{2}\rho vA^2\omega^2=2\pi^2\rho vA^2\nu^2=1.58\times10^{5}\ \text{W}\cdot\text{m}^{-2}
$$

故 $\bar w=\dfrac Iu\approx1.58\times10^2\ \mathrm{J\cdot m^{-3}}$。

（2）

$$
W=P\cdot\Delta t=IS\Delta t=3.79\times10^{3}\ \text{J}
$$

> **补充说明**：详解第一空答案 $1.58\times10^5\ \text{W}\cdot\text{m}^{-2}$ 实际是平均能流密度（波的强度）$I=\bar w u$；按题干所问“能量密度”，平均能量密度应为 $\bar w=\dfrac{I}{u}=\dfrac12\rho A^2\omega^2=1.58\times10^2\ \text{J}\cdot\text{m}^{-3}$（瞬时值在 $0\sim3.16\times10^2\ \text{J}\cdot\text{m}^{-3}$ 间变化）。计算总能量用平均值，第二空 $3.79\times10^3\ \text{J}$ 正确。

> **易错点**　能量密度按体积计。时间间隔内通过截面的波列长度是波速乘时间，不能换成质元振动的路程。

### 题目 9 · 填空题 5

<!-- homework-topic: 两列相干波在 $P$ 点相遇的合振动方程 -->

如图所示，两列相干波在 $P$ 点相遇。一列波在 $B$ 点引起的振动是 $y_{10}=3\times10^{-3}\cos2\pi t$；另一列波在 $C$ 点引起的振动是 $y_{20}=3\times10^{-3}\cos\left(2\pi t+\dfrac{1}{2}\pi\right)$；令 $\overline{BP}=0.45\ \text{m}$，$\overline{CP}=0.30\ \text{m}$，两波的传播速度 $u=0.20\ \text{m/s}$。若不考虑传播途中振幅的减小，则 $P$ 点的合振动的振动方程为 \_\_\_\_\_\_。

![B、C 到 P 的两条传播路径](/course-materials/campus-basic-physics/figures/37-05.webp)

**解答**　$y=6\times10^{-3}\cos\left(2\pi t-\dfrac{1}{2}\pi\right)$（SI）。

第一列波在 $P$ 点引起的振动方程为

$$
y_1=3\times10^{-3}\cos\left(2\pi t-\frac{1}{2}\pi\right)
$$

第二列波在 $P$ 点引起的振动方程为

$$
y_2=3\times10^{-3}\cos\left(2\pi t-\frac{1}{2}\pi\right)
$$

所以，$P$ 点的合振动的振动方程

$$
y=y_1+y_2=6\times10^{-3}\cos\left(2\pi t-\frac{1}{2}\pi\right)
$$

> **补充说明**：由 $\omega=2\pi$ 得 $\nu=1\ \text{Hz}$，$\lambda=\dfrac{u}{\nu}=0.20\ \text{m}$。第一列波程 $BP=0.45\ \text{m}=2.25\lambda$，滞后 $4.5\pi$，在 $P$ 点相位为 $0-4.5\pi\equiv-\dfrac{\pi}{2}$；第二列波程 $CP=0.30\ \text{m}=1.5\lambda$，滞后 $3\pi$，在 $P$ 点相位为 $\dfrac{\pi}{2}-3\pi=-2.5\pi\equiv-\dfrac{\pi}{2}$。两波同相叠加，振幅相加为 $6\times10^{-3}\ \text{m}$。

> **理解关键**　先用各自的传播距离修正初相，再比较两波到达同一点时的相位。只比较两个波源的初相会漏掉路程差。

## 三、计算题

### 题目 10 · 计算题 1

<!-- homework-topic: 由波源初态求 $x=4\,\mathrm m$ 处的振动表达式与振动速度 -->

平面简谐波沿 $x$ 轴正方向传播，振幅为 $2\ \text{cm}$，频率为 $50\ \text{Hz}$，波速为 $200\ \text{m/s}$。在 $t=0$ 时，$x=0$ 处的质点正在平衡位置向 $y$ 轴正方向运动，求 $x=4\ \text{m}$ 处媒质质点振动的表达式及该点在 $t=2\ \text{s}$ 时的振动速度。

**解答**　（1）$y=2\times10^{-2}\cos\left(100\pi t-\dfrac{1}{2}\pi\right)$（SI）；（2）$v=6.28\ \text{m/s}$。

设 $x=0$ 处质点振动的表达式为 $y_0=A\cos(\omega t+\varphi)$，已知 $t=0$ 时，$y_0=0$，且 $v_0>0$，所以 $\varphi=-\dfrac{1}{2}\pi$，因此得

$$
y_0=A\cos(2\pi\nu t+\varphi)=2\times10^{-2}\cos\left(100\pi t-\frac{1}{2}\pi\right)
$$

由波的传播概念，可得该平面简谐波的表达式为

$$
y=A\cos\left(2\pi\nu t+\varphi-2\pi\nu\frac{x}{u}\right)=2\times10^{-2}\cos\left(100\pi t-\frac{1}{2}\pi-\frac{1}{2}\pi x\right)
$$

$x=4\ \text{m}$ 处的质点在 $t$ 时刻的位移

$$
y=2\times10^{-2}\cos\left(100\pi t-\frac{1}{2}\pi\right)
$$

该质点在 $t=2\ \text{s}$ 时的振动速度为

$$
v=-2\times10^{-2}\times100\pi\sin\left(200\pi-\frac{1}{2}\pi\right)=2\pi=6.28\ \text{m/s}
$$

> **补充说明**：$v>0$，故该时刻速度方向沿 $+y$ 方向。

### 题目 11 · 计算题 2

<!-- homework-topic: 波沿 $-x$ 传播时由 $P$ 点振动曲线求振动方程、波函数与原点振动 -->

一平面简谐波沿 $Ox$ 轴的负方向传播，波长为 $\lambda$，$P$ 处质点的振动规律如图所示。

（1）求 $P$ 处质点的振动方程；

（2）求此波的波动表达式；

（3）若图中 $d=\dfrac{1}{2}\lambda$，求坐标原点 $O$ 处质点的振动方程。

![yP–t 曲线与 O、P 及间距 d](/course-materials/campus-basic-physics/figures/37-06.webp)

**解答**　（1）$y_P=A\cos\left(\dfrac{\pi}{2}t+\pi\right)$；（2）$y=A\cos\left[2\pi\left(\dfrac{t}{4}+\dfrac{x-d}{\lambda}\right)+\pi\right]$；（3）$y_O=A\cos\left(\dfrac{1}{2}\pi t\right)$。

（1）由振动曲线可知，$P$ 处质点振动方程为

$$
y_P=A\cos\left[\left(\frac{2\pi}{4}t\right)+\pi\right]=A\cos\left(\frac{1}{2}\pi t+\pi\right)
$$

（2）波动表达式为

$$
y=A\cos\left[2\pi\left(\frac{t}{4}+\frac{x-d}{\lambda}\right)+\pi\right]
$$

（3）$O$ 处质点的振动方程

$$
y_O=A\cos\left(\frac{1}{2}\pi t\right)
$$

### 题目 12 · 计算题 3

<!-- homework-topic: 两列反向传播的波在 $x=\lambda/4$ 处的合振动与速度 -->

一平面简谐波沿 $Ox$ 轴正方向传播，波的表达式为 $y=A\cos2\pi\left(\nu t-\dfrac{x}{\lambda}\right)$，而另一平面简谐波沿 $Ox$ 轴负方向传播，波的表达式为 $y=2A\cos2\pi\left(\nu t+\dfrac{x}{\lambda}\right)$。

求：（1）$x=\dfrac{\lambda}{4}$ 处介质质点的合振动方程；（2）$x=\dfrac{\lambda}{4}$ 处介质质点的速度表达式。

**解答**　（1）$y=A\cos\left(2\pi\nu t+\dfrac{1}{2}\pi\right)$；（2）$v=2\pi\nu A\cos(2\pi\nu t+\pi)$。

（1）在 $x=\dfrac{\lambda}{4}$ 处

$$
y_1=A\cos\left(2\pi\nu t-\frac{1}{2}\pi\right),\qquad y_2=2A\cos\left(2\pi\nu t+\frac{1}{2}\pi\right)
$$

因 $y_1$ 与 $y_2$ 反相，所以合振动振幅为二者之差：$A_s=2A-A=A$，且合振动的初相 $\varphi$ 与振幅较大者（即 $y_2$）的初相相同，为 $\dfrac{1}{2}\pi$。所以，合振动方程

$$
y=A\cos\left(2\pi\nu t+\frac{1}{2}\pi\right)
$$

（2）$x=\dfrac{\lambda}{4}$ 处质点的速度

$$
v=\frac{\mathrm{d}y}{\mathrm{d}t}=-2\pi\nu A\sin\left(2\pi\nu t+\frac{1}{2}\pi\right)=2\pi\nu A\cos(2\pi\nu t+\pi)
$$

### 题目 13 · 计算题 4

<!-- homework-topic: 固定端反射时的反射波、驻波表达式与波腹波节位置 -->

设入射波的表达式为 $y_1=A\cos2\pi\left(\dfrac{x}{\lambda}+\dfrac{t}{T}\right)$，在 $x=0$ 处发生反射，反射点为一固定端。设反射时无能量损失，求

（1）反射波的表达式；（2）合成的驻波的表达式；

（3）波腹和波节的位置。

**解答**　（1）$y_2=A\cos\left[2\pi\left(\dfrac{x}{\lambda}-\dfrac{t}{T}\right)+\pi\right]=-A\cos2\pi\left(\dfrac{x}{\lambda}-\dfrac{t}{T}\right)$；（2）$y=2A\cos\left(\dfrac{2\pi}{\lambda}x+\dfrac{\pi}{2}\right)\cos\left(\dfrac{2\pi}{T}t-\dfrac{\pi}{2}\right)=-2A\sin\dfrac{2\pi x}{\lambda}\sin\dfrac{2\pi t}{T}$；（3）波腹：$x=\dfrac{1}{2}\left(n-\dfrac{1}{2}\right)\lambda$，$n=1,2,3,\cdots$；波节：$x=\dfrac{1}{2}n\lambda$，$n=1,2,3,\cdots$。

（1）反射点是固定端，所以反射有相位 $\pi$ 的突变，且反射波振幅为 $A$，因此反射波的表达式为

$$
y_2=A\cos\left[2\pi\left(\frac{x}{\lambda}-\frac{t}{T}\right)+\pi\right]=-A\cos2\pi\left(\frac{x}{\lambda}-\frac{t}{T}\right)
$$

（2）驻波的表达式是

$$
y=y_1+y_2=2A\cos\left(\frac{2\pi}{\lambda}x+\frac{\pi}{2}\right)\cos\left(\frac{2\pi}{T}t-\frac{\pi}{2}\right)=-2A\sin\frac{2\pi x}{\lambda}\sin\frac{2\pi t}{T}
$$

（3）波腹位置满足 $\dfrac{2\pi x}{\lambda}+\dfrac{1}{2}\pi=n\pi$，即

$$
x=\frac{1}{2}\left(n-\frac{1}{2}\right)\lambda,\quad n=1,2,3,\cdots
$$

波节位置满足 $\dfrac{2\pi x}{\lambda}+\dfrac{1}{2}\pi=n\pi+\dfrac{1}{2}\pi$，即

$$
x=\frac{1}{2}n\lambda,\quad n=1,2,3,\cdots
$$

> **补充说明**：详解的波节通式从 $n=1$ 起列出 $x>0$ 的波节；固定端 $x=0$ 也是波节（对应 $n=0$）。两式也可写成波腹 $x=(2n-1)\dfrac{\lambda}{4}$（$n=1,2,\cdots$）、波节 $x=\dfrac{n\lambda}{2}$（$n=0,1,2,\cdots$）。

![固定端反射驻波图：左端 x=0 为固定端波节 N；蓝线为某时刻波形，金色虚线为上下包络 ±2A sin(2πx÷λ)；节点 N 在 x=0、λ÷2、λ、3λ÷2、2λ，波腹 A 在 λ÷4、3λ÷4、5λ÷4、7λ÷4；右上方标出入射波向左、反射波向右且反射带 π 相移](/images/basic-physics/hw07-fixed-end-standing.svg)

*图：从固定端 $x=0$ 起，每隔 $\dfrac\lambda2$ 有一个波节。波腹位于两相邻波节正中，距最近的波节 $\dfrac\lambda4$。*

> **易错点**　固定端必须在每一时刻都满足位移为零。反射波要反转传播方向，还要使端点处的两列波始终相消。

### 题目 14 · 计算题 5

<!-- homework-topic: 在 $x=l$ 处固定端反射时求反射波表达式 -->

设沿弦线传播的一入射波表达式为：$y_1=A\cos2\pi\left[\left(\dfrac{t}{T}-\dfrac{x}{\lambda}\right)+\varphi\right]$（SI），波在 $x=l$ 处的 $B$ 点发生反射，反射点为固定端，设波在传播过程中振幅不变，求反射波的表达式。

**补充解答**　$y_2=A\cos\left[2\pi\left(\dfrac{t}{T}+\dfrac{x}{\lambda}\right)+2\pi\varphi+\pi-\dfrac{4\pi l}{\lambda}\right]$

入射波沿 $+x$ 传播，反射波沿 $-x$ 传播，设

$$
y_2=A\cos\left[2\pi\left(\frac{t}{T}+\frac{x}{\lambda}\right)+\Phi\right]
$$

固定端 $x=l$ 处合位移恒为零，即 $y_2(l,t)=-y_1(l,t)$，等价于相位差 $\pi$：

$$
2\pi\left(\frac{t}{T}+\frac{l}{\lambda}\right)+\Phi=2\pi\left(\frac{t}{T}-\frac{l}{\lambda}\right)+2\pi\varphi+\pi
$$

解得

$$
\Phi=2\pi\varphi+\pi-\frac{4\pi l}{\lambda}
$$

故

$$
y_2=A\cos\left[2\pi\left(\frac{t}{T}+\frac{x}{\lambda}\right)+2\pi\varphi+\pi-\frac{4\pi l}{\lambda}\right]
$$

也可写成 $y_2=-A\cos\left[2\pi\left(\dfrac{t}{T}+\dfrac{x}{\lambda}-\dfrac{2l}{\lambda}\right)+2\pi\varphi\right]$，两种写法等价：前者把固定端带来的 $\pi$ 跃变显式写出，后者把相位原点搬到反射点，便于检查 $x=l$ 处 $y_1+y_2=0$。

> **理解关键**　固定端在 $x=l$ 时，反射波要保留往返路程带来的相位。把原点处反射的表达式照搬过来，一般无法满足边界条件。

## 四、详解附题

### 题目 15 · 详解选择题 5

<!-- homework-topic: 已知波节位置确定反向行波的初相位 -->

弦上有一简谐波，其表达式为

$$
y_1=2.0\times10^{-2}\cos\left[2\pi\left(\frac{t}{0.02}-\frac{x}{20}\right)+\frac{\pi}{3}\right]\quad(\mathrm{SI}).
$$

为了在此弦上形成驻波，并且在 $x=0$ 处为波节，此弦上应还有一简谐波。下列四个选项均为

$$
y_2=2.0\times10^{-2}\cos\left[2\pi\left(\frac{t}{0.02}+\frac{x}{20}\right)+\varphi\right]\quad(\mathrm{SI}),
$$

其中 $\varphi$ 应取哪个值？

（A）$\dfrac{\pi}{3}$　（B）$\dfrac{2\pi}{3}$　（C）$\dfrac{4\pi}{3}$　（D）$-\dfrac{\pi}{3}$。

**解答**　C

在原点两简谐波的相位相反。

> **补充说明**
>
> 波节在任何时刻的位移都为零。令 $x=0$，两个等振幅余弦项要始终抵消，相位差须为 $\pi$ 的奇数倍。因此 $\varphi=\dfrac{\pi}{3}+\pi=\dfrac{4\pi}{3}$（模 $2\pi$）。

## 总结

1. 看波形先分清横轴是位置还是时间。跟踪同一相位确定传播方向，固定位置求导才得到质元速度。
2. 干涉比较同一点处的相位，驻波检查端点条件。相邻波节相距半个波长，波节到最近波腹相距四分之一波长。
