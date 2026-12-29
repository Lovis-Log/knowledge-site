---
slug: "homework-06"
title: "第 6 次作业（机械振动）"
summary: "机械振动的原题与解析。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "06"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "6 机械振动习题.pdf", "url": "https://drive.google.com/file/d/1KOF_o7xoGH_gCq0aRHcDq1Rl-RVMRF0d/view?usp=drivesdk"}, {"kind": "article", "title": "6 机械振动习题详解.pdf", "url": "https://drive.google.com/file/d/1K1zArlNlk3CQ99bPzPDRh0Ea77l0dkF4/view?usp=drivesdk"}]
---

填空题第 5 题未附原解，题下另列补充解答。

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 由两质点的相位关系判断振动方程 -->

两个质点各自作简谐振动，它们的振幅相同、周期相同，第一个质点的振动方程为 $x_1=A\cos(\omega t+\alpha)$。当第一个质点从相对于其平衡位置的正位移处回到平衡位置时，第二个质点正在最大正位移处，则第二个质点的振动方程为［ ］

（A）$x_2=A\cos\left(\omega t+\alpha+\dfrac{\pi}{2}\right)$；（B）$x_2=A\cos\left(\omega t+\alpha-\dfrac{\pi}{2}\right)$；

（C）$x_2=A\cos\left(\omega t+\alpha-\dfrac{3\pi}{2}\right)$；（D）$x_2=A\cos(\omega t+\alpha+\pi)$。

**解答**　B

第一个质点自正位移处回到平衡位置，此刻其位移为零、速度沿 $-x$ 方向，相位为 $\dfrac{\pi}{2}$（若取 $-\dfrac{\pi}{2}$ 则速度为正，不符）。第二个质点此刻在最大正位移处，相位为 $0$。

两质点同频，同一时刻的相位之差就是初相之差。第二个质点的相位比第一个少 $\dfrac{\pi}{2}$，故初相为 $\alpha-\dfrac{\pi}{2}$，选 B。

> **易错点**　（C）中的 $\alpha-\dfrac{3\pi}{2}=\alpha+\dfrac{\pi}{2}-2\pi$，因此（C）与（A）等价，均表示超前四分之一周期。题目要求滞后四分之一周期，应选（B）。

### 题目 2 · 选择题 2

<!-- homework-topic: 两弹簧串联振子的周期 -->

劲度系数分别为 $k_1$ 和 $k_2$ 的两个轻弹簧串联在一起，下面挂着质量为 $m$ 的物体，构成一个竖挂的弹簧振子，则该系统的振动周期为［ ］

（A）$T=2\pi\sqrt{\dfrac{m(k_1+k_2)}{2k_1k_2}}$；（B）$T=2\pi\sqrt{\dfrac{m}{(k_1+k_2)}}$；

（C）$T=2\pi\sqrt{\dfrac{m(k_1+k_2)}{k_1k_2}}$；（D）$T=2\pi\sqrt{\dfrac{2m}{k_1+k_2}}$。

**解答**　C

两弹簧串联，各处张力相同，总伸长等于两段伸长之和：

$$
\frac{F}{k}=\frac{F}{k_1}+\frac{F}{k_2}\ \Longrightarrow\ \frac{1}{k}=\frac{1}{k_1}+\frac{1}{k_2}\ \Longrightarrow\ k=\frac{k_1k_2}{k_1+k_2}
$$

即串联后**变软**（$k$ 小于任一个）。代入弹簧振子周期公式 $T=2\pi\sqrt{m/k}$，得

$$
T=2\pi\sqrt{\frac{m(k_1+k_2)}{k_1k_2}}
$$

故答案为 C。选项（D）是"两弹簧并联"的错误写法（并联才使 $k=k_1+k_2$，周期变短），可作对照记忆。

> **易错点**　串联弹簧受力相同，伸长量相加。并联弹簧伸长量相同，回复力相加。先辨认约束，再求等效劲度系数。

### 题目 3 · 选择题 3

<!-- homework-topic: 均匀细棒作复摆的微小振动周期 -->

一长为 $l$ 的均匀细棒悬于通过其一端的光滑水平固定轴上（如图），作成一复摆。已知细棒绕通过其一端的轴的转动惯量 $J=\dfrac{1}{3}ml^2$，此摆作微小振动的周期为［ ］

（A）$2\pi\sqrt{\dfrac{l}{g}}$；（B）$2\pi\sqrt{\dfrac{l}{2g}}$；（C）$2\pi\sqrt{\dfrac{2l}{3g}}$；（D）$\pi\sqrt{\dfrac{l}{3g}}$。

**解答**　C

复摆作微小振动时，重力矩 $M=-mgd\sin\theta\approx-mgd\theta$，与角位移成正比而反向，故

$$
T=2\pi\sqrt{\frac{J}{mgd}}
$$

此处轴到质心的距离 $d=\dfrac{l}{2}$，代入 $J=\dfrac{1}{3}ml^2$：

$$
T=2\pi\sqrt{\frac{\frac{ml^2}{3}}{mg\,\frac{l}{2}}}=2\pi\sqrt{\frac{2l}{3g}}
$$

故选 C。注意这里必须用轴到质心的距离 $\dfrac{l}{2}$，不能把 $d$ 写成 $l$。可作检验：把质量全部集中到质心（$J=\dfrac{ml^2}{4}$）应得单摆公式 $2\pi\sqrt{\dfrac{l}{2g}}$，而 $\dfrac{2l}{3}>\dfrac{l}{2}$，复摆周期比同长单摆略长，符合"质量分布越分散、周期越长"的直觉。

![复摆示意图：长 l 的均匀细棒绕端点 O 转过小角 θ，质心 C 位于棒中点距 O 为 l÷2；重力 mg 从 C 竖直向下，力臂为 (l÷2)sinθ；右栏给出重力矩、转动方程与周期 T=2π√(2l÷(3g))](/images/basic-physics/hw06-compound-pendulum.svg)

*图：悬点的支持力通过转轴，力矩为零。图中重力的力臂为 $\dfrac l2\sin\theta$，小角度时回复力矩近似正比于 $-\theta$。*

### 题目 4 · 选择题 4

<!-- homework-topic: 由初位移与运动方向确定旋转矢量 -->

一个质点作简谐振动，振幅为 $A$，在起始时刻质点的位移为 $\dfrac{1}{2}A$，且向 $x$ 轴的正方向运动，代表此简谐振动的旋转矢量图为［ ］

![旋转矢量图四个选项](/course-materials/campus-basic-physics/figures/36-01.webp)

**解答**　B

由 $x_0=A\cos\varphi_0=\dfrac{1}{2}A$ 得 $\cos\varphi_0=\dfrac{1}{2}$，即 $\varphi_0=\pm\dfrac{\pi}{3}$；又 $v_0=-A\omega\sin\varphi_0>0$，要求 $\sin\varphi_0<0$，故

$$
\varphi_0=-\frac{\pi}{3}\quad\left(\text{或}\ \frac{5\pi}{3}\right)
$$

旋转矢量位于第四象限、矢量端点在 $x$ 轴下方偏右，选 B。四个选项中只有 B 的投影为 $+\frac{A}{2}$ 且箭头（速度方向）指向 $+x$。

> **理解关键**　用余弦表示位移时，初位移只能确定初相的余弦。再看初速度的符号，由 $v_0=-A\omega\sin\varphi$ 选定象限。

### 题目 5 · 选择题 5

<!-- homework-topic: 简谐振动在 $t=0$ 与 $t=T/8$ 时的动能之比 -->

一物体作简谐振动，振动方程为 $x=A\cos\left(\omega t+\dfrac{1}{2}\pi\right)$。则该物体在 $t=0$ 时刻的动能与 $t=\dfrac{T}{8}$（$T$ 为振动周期）时刻的动能之比为［ ］

（A）1:4；（B）1:2；（C）1:1；（D）2:1。

**解答**　D

速度为 $v=-A\omega\sin\left(\omega t+\dfrac{\pi}{2}\right)$，动能

$$
E_k=\frac{1}{2}mA^2\omega^2\sin^2\left(\omega t+\frac{\pi}{2}\right)=\frac{1}{2}mA^2\omega^2\cos^2\omega t
$$

$t=0$ 时 $\cos^2 0=1$，$E_{k0}=\dfrac{1}{2}mA^2\omega^2$，即动能为总能量（此时质点正在平衡位置）；$t=\dfrac{T}{8}$ 时 $\omega t=\dfrac{\pi}{4}$，$\cos^2\dfrac{\pi}{4}=\dfrac{1}{2}$，$E_{k1}=\dfrac{1}{4}mA^2\omega^2$。比值为 $2:1$，选 D。

> 也可用能量分配快速判断：$\dfrac{T}{8}$ 对应的相位增量是 $\dfrac{\pi}{4}$，由平衡位置转过 $\dfrac{\pi}{4}$ 后 $x=A/\sqrt2$，此时 $E_p=\frac12kA^2\cdot\frac12$，故 $E_k$ 也只剩一半。

## 二、填空题

### 题目 6 · 填空题 1

<!-- homework-topic: 由振动曲线读出振幅、角频率与初相 -->

一简谐振动用余弦函数表示，其振动曲线如图所示，则此简谐振动的三个特征量为 $A=$ \_\_\_\_\_\_ cm；$\omega=$ \_\_\_\_\_\_ rad/s；$\varphi=$ \_\_\_\_\_\_。

![x-t 振动曲线](/course-materials/campus-basic-physics/figures/36-02.webp)

**解答**　10；$\dfrac{\pi}{6}$；$\dfrac{\pi}{3}$

由曲线直接读出振幅 $A=10\ \text{cm}$（峰值到横轴的距离）。

定周期：曲线在 $t=1\ \text{s}$ 与 $t=7\ \text{s}$ 两次过零（一次向下、一次向上），相邻两次过零的间隔恰为半个周期，故 $\dfrac{T}{2}=6\ \text{s}$，$T=12\ \text{s}$，

$$
\omega=\frac{2\pi}{T}=\frac{\pi}{6}\ \text{rad/s}
$$

定初相：$t=0$ 时 $x_0=5\ \text{cm}=\dfrac{A}{2}$，且曲线随即向平衡位置（$-x$）移动，故 $\cos\varphi_0=\dfrac{1}{2}$、$\sin\varphi_0>0$，取 $\varphi_0=\dfrac{\pi}{3}$。

> 三个特征量互相印证：用 $x=10\cos\left(\frac{\pi}{6}t+\frac{\pi}{3}\right)$ 检验，$t=4\ \text{s}$ 时相位为 $\pi$，$x=-10$（图中最低点）；$t=10\ \text{s}$ 时相位为 $2\pi$，$x=+10$（图中最高点），与曲线完全吻合。

### 题目 7 · 填空题 2

<!-- homework-topic: 由振动曲线判断速度、加速度所对应的状态点 -->

一水平弹簧简谐振子的振动曲线如图所示。当振子处在位移为零、速度为 $-\omega A$、加速度为零和弹性力为零的状态时，应对应于曲线上的 \_\_\_\_\_\_ 点；当振子处在位移的绝对值为 $A$、速度为零、加速度为 $-\omega^2A$ 和弹性力为 $-kA$ 的状态时，应对应于曲线上的 \_\_\_\_\_\_ 点。

![带 a–f 标记的 x-t 曲线](/course-materials/campus-basic-physics/figures/36-03.webp)

**解答**　（b，f）；（a，e）

位移为零、速度取负的最大值 $-\omega A$ 时，振子正以最大速率向 $-x$ 方向通过平衡点，加速度与弹性力均为零，对应曲线上向下穿过 $t$ 轴的点，即 b 与 f。

位移绝对值为 $A$、速度为零、加速度和弹性力都为负的最大值，即 $x=+A$、$a=-\omega^2A$、$F=-kA$，对应曲线上的正峰值 a 与 e。

> 判据链条是"位置定 $x$、斜率定 $v$ 的符号"：向下穿轴即 $v<0$，向上穿轴即 $v>0$；峰谷处 $v=0$。本题第一个空不能选 d（d 处 $x=0$ 但向上运动，速度应为 $+\omega A$）。

### 题目 8 · 填空题 3

<!-- homework-topic: 两个反相简谐振动的合成 -->

两个同方向的简谐振动曲线如图所示。其合振动的振幅为 \_\_\_\_\_\_；合振动的振动方程为 \_\_\_\_\_\_。

![x1(t) 与 x2(t) 两条曲线](/course-materials/campus-basic-physics/figures/36-04.png)

**解答**　$A_2-A_1$；$x=(A_2-A_1)\cos\left(\dfrac{2\pi}{T}t+\dfrac{\pi}{2}\right)$

由曲线可见两振动同时过零且方向相反（一条向上、一条向下穿过原点），相位差为 $\pi$，即反相。反相合成的振幅为两振幅之差，图中 $A_2>A_1$，故

$$
A=A_2-A_1
$$

反相时合振动与振幅较大的分振动同相。图中 $x_2$ 的振幅大，且 $t=0$ 时 $x_2=0$ 并向 $-x$ 方向运动，即 $\varphi_2=\dfrac{\pi}{2}$，故合振动初相也是 $\dfrac{\pi}{2}$：

$$
x=(A_2-A_1)\cos\left(\frac{2\pi}{T}t+\frac{\pi}{2}\right)
$$

> 详解把两条曲线的初相写成 $\varphi_1=\frac{\pi}{2}$、$\varphi_2=\frac{3\pi}{2}$，与图中走向相反（图中 $x_1$ 在 $t=0$ 向上、$x_2$ 向下）。若照它的取值代入，会得 $\varphi=-\frac{\pi}{2}$；按图中实际走向取值（$\varphi_1=-\frac{\pi}{2}$、$\varphi_2=\frac{\pi}{2}$）才得到 $\frac{\pi}{2}$，与所给答案一致。结论没错，中间标注需按图纠正。

> **易错点**　反相时合振幅是两振幅之差的绝对值。较大振幅对应的相位决定合振动初相，振幅相等时合振动为零。

### 题目 9 · 填空题 4

<!-- homework-topic: 竖直弹簧振子的周期与振动能量 -->

在一竖直轻弹簧下端悬挂质量 $m=5\ \text{g}$ 的小球，弹簧伸长 $l=1\ \text{cm}$ 而平衡。经推动后，该小球在竖直方向作振幅为 $A=4\ \text{cm}$ 的振动，则小球的振动周期为 \_\_\_\_\_\_；振动能量为 \_\_\_\_\_\_。

**解答**　$0.201\ \text{s}$；$3.92\times10^{-3}\ \text{J}$

平衡时 $k\Delta l=mg$，故 $k=\dfrac{mg}{\Delta l}=4.9\ \text{N/m}$。

（1）周期只由 $k$、$m$ 决定，与振幅无关：

$$
T=2\pi\sqrt{\frac{m}{k}}=2\pi\sqrt{\frac{\Delta l}{g}}=2\pi\sqrt{\frac{0.01}{9.8}}=0.201\ \text{s}
$$

（2）以平衡位置为势能零点，重力与弹力的合力才是线性回复力，振动能量仍等于最大弹性势能：

$$
\begin{aligned}
E&=\frac{1}{2}kA^2=\frac{1}{2}\frac{mg}{\Delta l}A^2\\
&=\frac{1}{2}\times\frac{0.005\times9.8}{0.01}\times(0.04)^2
=3.92\times10^{-3}\ \text{J}
\end{aligned}
$$

> 竖直振子与水平振子的能量写法相同，前提是"以新的平衡位置为零点"。若以弹簧原长为零点逐项算重力势能与弹性势能，结果也一样，因为一次项恰好抵消。

### 题目 10 · 填空题 5

<!-- homework-topic: 用拍频确定音叉 $C$ 的频率 -->

为测定某音叉 $C$ 的频率，选取频率已知且与 $C$ 接近的另两个音叉 $A$ 和 $B$，已知 $A$ 的频率为 $800\ \text{Hz}$，$B$ 的频率是 $797\ \text{Hz}$，进行下面试验：

第一步，使音叉 $A$ 和 $C$ 同时振动，测得拍频为每秒 2 次。

第二步，使音叉 $B$ 和 $C$ 同时振动，测得拍频为每秒 5 次。

由此可确定音叉 $C$ 的频率为 \_\_\_\_\_\_。

**补充解答**　$802\ \text{Hz}$

拍频等于两频率之差：

$$
|\nu_C-800|=2\ \Longrightarrow\ \nu_C=798\ \text{或}\ 802\ \text{Hz}
$$

$$
|\nu_C-797|=5\ \Longrightarrow\ \nu_C=792\ \text{或}\ 802\ \text{Hz}
$$

两组解只有 $\nu_C=802\ \text{Hz}$ 同时成立，故音叉 $C$ 的频率为 $802\ \text{Hz}$。

两次测量的公共解唯一，这正是"换一个已知音叉复核"能消除拍频二义性的原因：单次拍频只给出"差多少"，第二次测量才定出"在哪一侧"。

![拍频测频率数轴：横轴频率 790–806 Hz；A=800 Hz 与 C 拍频 2 Hz 给出候选 798、802 Hz；B=797 Hz 与 C 拍频 5 Hz 给出候选 792、802 Hz；两行候选在 802 Hz 处有唯一公共点，用绿色虚线标出](/images/basic-physics/hw06-beats-numberline.svg)

*图：一次拍频测量留下两个候选值。在同一频率轴上对齐两组候选，唯一重合点是 $802\,\mathrm{Hz}$。*

> **理解关键**　一次拍频只给出频率差的绝对值。分别列出两种可能，再用另一组拍频的条件取交集。

## 三、计算题

### 题目 11 · 计算题 1

<!-- homework-topic: 证明竖直弹簧振子作简谐振动并写出数值表达式 -->

在一竖直轻弹簧的下端悬挂一小球，弹簧被拉长 $l_0=1.2\ \text{cm}$ 而平衡。再经拉动后，该小球在竖直方向作振幅为 $A=2\ \text{cm}$ 的振动，试证此振动为简谐振动；选小球在正最大位移处开始计时，写出此振动的数值表达式。

**解答**　$x=2\times10^{-2}\cos(9.1\pi t)$（SI）

设小球质量为 $m$，平衡时弹簧劲度系数

$$
k=\frac{mg}{l_0}
$$

取平衡位置为原点、向下为 $x$ 轴正向。小球在 $x$ 处时，弹簧总伸长 $l_0+x$，由牛顿第二定律

$$
mg-k(l_0+x)=m\frac{\mathrm{d}^2x}{\mathrm{d}t^2}
$$

代入 $k=\dfrac{mg}{l_0}$，常数项 $mg-kl_0=0$ 消去，整理：

$$
\frac{\mathrm{d}^2x}{\mathrm{d}t^2}+\frac{g}{l_0}x=0
$$

加速度与位移成正比且反向，故为简谐振动，角频率

$$
\omega=\sqrt{\frac{g}{l_0}}=\sqrt{\frac{9.8}{0.012}}=28.6\ \text{rad/s}=9.1\pi\ \text{rad/s}
$$

设 $x=A\cos(\omega t+\varphi)$。$t=0$ 时小球在正最大位移处，$x_0=A$、$v_0=0$，故 $\varphi=0$：

$$
x=2\times10^{-2}\cos(9.1\pi t)\quad(\text{SI})
$$

> 检验：$9.1\pi=28.59$，与 $\sqrt{\dfrac{9.8}{0.012}}=28.58$ 只差舍入，数值表达式与时长的量级都自洽（$T\approx0.22\ \text{s}$）。

> **理解关键**　用静平衡位置作原点。重力与静伸长产生的弹力抵消后，合力只剩与偏离平衡位置的位移成正比的回复力。

### 题目 12 · 计算题 2

<!-- homework-topic: 由初始条件求周期、初速、初相与振动方程 -->

一质量 $m=0.25\ \text{kg}$ 的物体，在弹簧的力作用下沿 $x$ 轴运动，平衡位置在原点，弹簧的劲度系数 $k=25\ \text{N/m}$。

（1）求振动的周期 $T$ 和角频率 $\omega$；

（2）如果振幅 $A=15\ \text{cm}$，$t=0$ 时物体位于 $x=7.5\ \text{cm}$ 处，且物体沿 $x$ 轴反向运动，求初速 $v_0$ 及初相 $\varphi$；

（3）写出振动方程表达式。

**解答**　（1）$T=0.63\ \text{s}$，$\omega=10\ \text{rad/s}$；（2）$v_0=-1.3\ \text{m/s}$，$\varphi=\dfrac{\pi}{3}$；（3）$x=15\times10^{-2}\cos\left(10t+\dfrac{\pi}{3}\right)$（SI）

（1）

$$
\omega=\sqrt{\frac{k}{m}}=\sqrt{\frac{25}{0.25}}=10\ \text{rad/s},\qquad T=\frac{2\pi}{\omega}=0.63\ \text{s}
$$

（2）由振幅与 $t=0$ 状态的关系

$$
A=\sqrt{x_0^2+\frac{v_0^2}{\omega^2}}
$$

得

$$
|v_0|=\omega\sqrt{A^2-x_0^2}=10\times\sqrt{0.15^2-0.075^2}=1.3\ \text{m/s}
$$

取负号是因为物体沿 $-x$ 方向运动（"反向"）：

$$
v_0=-1.3\ \text{m/s}
$$

初相由

$$
\tan\varphi=-\frac{v_0}{\omega x_0}=\frac{1.3}{10\times0.075},\qquad \cos\varphi=\frac{x_0}{A}=\frac{1}{2}>0
$$

得 $\varphi=\dfrac{\pi}{3}$。另一个候选 $\dfrac{4\pi}{3}$（或 $-\dfrac{2\pi}{3}$）对应 $\cos\varphi<0$、即 $x_0<0$，舍去。

（3）

$$
x=15\times10^{-2}\cos\left(10t+\frac{\pi}{3}\right)\quad(\text{SI})
$$

> 这里"反向"指朝着平衡位置运动（$v_0<0$），所以 $A$ 不变、速度取负号；若误读成"远离平衡位置"，会得到 $v_0=+1.3\ \text{m/s}$、$\varphi=-\dfrac{\pi}{3}$，位置对了但速度方向反了。

### 题目 13 · 计算题 3

<!-- homework-topic: 势能为总能量一半时的位移及所需最短时间 -->

一质点作简谐振动，其振动方程为

$$
x=6.0\times10^{-2}\cos\left(\frac{1}{3}\pi t-\frac{1}{4}\pi\right)\quad(\text{SI})
$$

（1）当 $x$ 值为多大时，系统的势能为总能量的一半？

（2）质点从平衡位置移动到上述位置所需最短时间为多少？

**解答**　（1）$x=\pm4.24\times10^{-2}\ \text{m}$；（2）$0.75\ \text{s}$

（1）势能 $W_p=\dfrac{1}{2}kx^2$，总能量 $E=\dfrac{1}{2}kA^2$。令 $W_p=\dfrac{1}{2}E$，即 $\dfrac{1}{2}kx^2=\dfrac{1}{4}kA^2$：

$$
x=\pm\frac{A}{\sqrt{2}}=\pm\frac{6.0\times10^{-2}}{\sqrt{2}}=\pm4.24\times10^{-2}\ \text{m}
$$

（2）周期

$$
T=\frac{2\pi}{\omega}=\frac{2\pi}{\frac{\pi}{3}}=6\ \text{s}
$$

从平衡位置到 $|x|=\dfrac{A}{\sqrt{2}}$，相位由 $\pm\dfrac{\pi}{2}$ 转到 $\pm\dfrac{\pi}{4}$ 或 $\dfrac{\pm3\pi}{4}$，最短的一段是 $\dfrac{\pi}{4}$，故

$$
\Delta t=\frac{T}{8}=0.75\ \text{s}
$$

> 用能量算更快：$W_p=\frac12E$ 对应 $\cos^2\theta=\frac12$，即 $|\cos\theta|=1/\sqrt2$，相位差 $\dfrac{\pi}{4}$，正是 $\dfrac{T}{8}$。

> **易错点**　势能为总能量一半时，平衡点两侧各有一个位置。求最短时间还要看初速度方向，选择沿运动方向先到达的相位。

### 题目 14 · 计算题 4

<!-- homework-topic: 子弹射入悬挂重物后的振动方程与总能量 -->

一质量 $M=3.96\ \text{kg}$ 的物体，悬挂在劲度系数 $k=400\ \text{N/m}$ 的轻弹簧下端。一质量 $m=40\ \text{g}$ 的子弹以 $v=152\ \text{m/s}$ 的速度从下方竖直朝上射入物体之中，然后子弹与物体一起作谐振动。若取平衡位置为原点，$x$ 轴指向下方（如图），求：

（1）振动方程（因 $m\ll M$，$m$ 射入 $M$ 后对原来平衡位置的影响可以忽略）；

（2）弹簧振子的总能量。

![弹簧、重物 M 与自下而上的子弹 m，x 轴向下](/course-materials/campus-basic-physics/figures/36-05.png)

**解答**　（1）$x=0.152\cos\left(10t+\dfrac{\pi}{2}\right)$（SI）；（2）$E=4.62\ \text{J}$

（1）子弹射入为完全非弹性碰撞，碰撞瞬间弹簧尚未变形，动量守恒：

$$
mv=(M+m)V\ \Longrightarrow\ V=\frac{mv}{M+m}=\frac{0.040\times152}{4.00}=1.52\ \text{m/s}
$$

碰后系统角频率

$$
\omega_0=\sqrt{\frac{k}{M+m}}=\sqrt{\frac{400}{4.00}}=10\ \text{rad/s}
$$

因 $m\ll M$，碰撞瞬间物体仍在原平衡位置，$t=0$ 时 $x_0=0$；速度向上，与 $x$ 轴正向（向下）相反，$v_0=-V=-1.52\ \text{m/s}$。由 $x=A\cos(\omega_0t+\varphi)$：

$$
x_0=A\cos\varphi=0,\qquad v_0=-A\omega_0\sin\varphi=-1.52<0
$$

第一式给 $\varphi=\pm\dfrac{\pi}{2}$，第二式要求 $\sin\varphi>0$，故取 $\varphi=\dfrac{\pi}{2}$；振幅

$$
A=\frac{V}{\omega_0}=\frac{1.52}{10}=0.152\ \text{m}
$$

$$
x=0.152\cos\left(10t+\frac{\pi}{2}\right)\quad(\text{SI})
$$

（2）以碰后平衡位置为振动势能零点，势能项为重力势能与弹性势能之和。按题设忽略平衡位置的移动，碰后瞬间 $x_0=0$，因此振动机械能等于此刻的动能。

$$
E=\frac{1}{2}(M+m)V^2=\frac{1}{2}\times4.00\times1.52^2=4.62\ \text{J}
$$

> 若计入平衡位置下移 $\Delta=\dfrac{mg}{k}=0.98\ \mathrm{mm}$，碰后初始位移的大小为 $\Delta$，总能量增加 $\dfrac12 k\Delta^2\approx1.92\times10^{-4}\ \mathrm J$。按题设忽略这一项，能量保留三位有效数字仍为 $4.62\ \mathrm J$。

> **理解关键**　子弹嵌入的瞬间先用动量守恒求共同速度。再以碰后总质量计算角频率，用新的平衡位置确定初位移。

### 题目 15 · 计算题 5

<!-- homework-topic: 用旋转矢量求两同向简谐振动的合振动 -->

一质点同时参与两个同方向的简谐振动，其振动方程分别为

$$
x_1=5\times10^{-2}\cos\left(4t+\frac{\pi}{3}\right)\ (\text{SI}),\qquad x_2=3\times10^{-2}\sin\left(4t-\frac{\pi}{6}\right)\ (\text{SI})
$$

画出两振动的旋转矢量图，并求合振动的振动方程。

**解答**　合振动 $x=2\times10^{-2}\cos\left(4t+\dfrac{\pi}{3}\right)$（SI）

先把 $x_2$ 化为余弦形式，正弦化余弦需减去 $\dfrac{\pi}{2}$：

$$
x_2=3\times10^{-2}\cos\left(4t-\frac{\pi}{6}-\frac{\pi}{2}\right)=3\times10^{-2}\cos\left(4t-\frac{2\pi}{3}\right)
$$

两振动同频，相位差

$$
\Delta\varphi=\frac{\pi}{3}-\left(-\frac{2\pi}{3}\right)=\pi
$$

即两旋转矢量方向相反（一个指 $\dfrac{\pi}{3}$，一个指 $-\dfrac{2\pi}{3}$，正好相差半圈）。此时合振幅为两振幅之差，合振动取振幅较大者的相位：

$$
A=5\ \text{cm}-3\ \text{cm}=2\ \text{cm},\qquad \varphi=\frac{\pi}{3}
$$

$$
x=2\times10^{-2}\cos\left(4t+\frac{\pi}{3}\right)\quad(\text{SI})
$$

要点：反相合成不能用勾股定理求振幅，只能直接相减，且合振动与振幅大的分振动同相。

> 易错：$\sin\theta=\cos\left(\theta-\frac{\pi}{2}\right)$，不是 $\cos\left(\theta+\frac{\pi}{2}\right)$。若符号用反，$\varphi_2$ 会变成 $\frac{\pi}{3}$，两振动同相、振幅相加为 $8\ \text{cm}$，与答案差一倍。

![同方向简谐振动合成的旋转矢量图：蓝色矢量 A₁=5 cm 指向 +60°，红色矢量 A₂=3 cm 指向相反方向 −120°，两者共线反向；绿色合矢量长 2 cm 与 A₁ 同向指向 +60°；右栏把 x₂ 的 sin 化为 cos 后给出相位差 π 与合振动方程](/images/basic-physics/hw06-phasor-opposite.svg)

*图：两矢量方向相反，合振幅是两者长度之差 $(5-3)\,\mathrm{cm}$。合矢量沿较长的 $\vec A_1$，初相位为 $\dfrac\pi3$。*

### 题目 16 · 计算题 6

<!-- homework-topic: 由初始状态求指定时刻的位置、受力及最短时间 -->

一质量为 $0.01\ \text{kg}$ 的物体作简谐运动，其振幅为 $0.08\ \text{m}$，周期为 $4\ \text{s}$，起始时刻物体在 $x=0.04\ \text{m}$ 处，向 $Ox$ 轴负方向运动（如图）。试求

（1）$t=1\ \text{s}$ 时，物体所处的位置和所受的力；

（2）由起始位置运动到 $x=-0.04\ \text{m}$ 处所需要的最短时间。

![x 轴上 −0.08、−0.04、0.04、0.08 及 v 方向](/course-materials/campus-basic-physics/figures/36-06.webp)

**解答**　（1）$x=-0.069\ \text{m}$，$F=1.70\times10^{-3}\ \text{N}$（沿 $+x$ 方向）；（2）$0.667\ \text{s}$

角频率 $\omega=\dfrac{2\pi}{T}=\dfrac{\pi}{2}\ \text{rad/s}$。设 $x=A\cos(\omega t+\varphi)$，$t=0$ 时 $x_0=0.04\ \text{m}=\dfrac{A}{2}$、$v_0<0$，故 $\varphi=\dfrac{\pi}{3}$：

$$
x=(0.08\ \text{m})\cos\left[\left(\frac{\pi}{2}\ \text{s}^{-1}\right)t+\frac{\pi}{3}\right]
$$

（1）$t=1.0\ \text{s}$ 代入：

$$
x=0.08\cos\left(\frac{\pi}{2}+\frac{\pi}{3}\right)=0.08\cos\frac{5\pi}{6}=-0.069\ \text{m}
$$

受力由 $F=-kx=-m\omega^2x$：

$$
F=-(0.01\ \text{kg})\left(\frac{\pi}{2}\ \text{s}^{-1}\right)^2(-0.069\ \text{m})=1.70\times10^{-3}\ \text{N}
$$

方向沿 $+x$（指向平衡位置）。

（2）$x=-0.04\ \text{m}=-\dfrac{A}{2}$ 且继续向负方向运动，相位为 $\dfrac{2\pi}{3}$，故转过的相位

$$
\begin{aligned}
\omega t&=\frac{2\pi}{3}-\frac{\pi}{3}=\frac{\pi}{3}\\
\Longrightarrow\quad t&=\frac{\frac{\pi}{3}}{\frac{\pi}{2}}=\frac{2}{3}\ \text{s}=0.667\ \text{s}
\end{aligned}
$$

也可由旋转矢量图直接读出：初矢量在 $\dfrac{\pi}{3}$，末矢量在 $\dfrac{2\pi}{3}$，夹角 $\dfrac{\pi}{3}$ 即最短时间。若取末相位 $\frac{4\pi}{3}$（同一位置但向 $+x$ 运动），时间会变成 $2\ \text{s}$，那是"再次到达"而非"第一次到达"。

---

## 总结

1. 确定简谐运动方程需要初位移和初速度。只读位移，通常会剩下两个可能的初相。
2. 比较能量时用相对平衡位置的位移。求首次到达时间时，沿相位增加的方向找最近的目标状态。
