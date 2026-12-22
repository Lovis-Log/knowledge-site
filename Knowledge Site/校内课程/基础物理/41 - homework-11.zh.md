---
slug: "homework-11"
title: "第 11 次作业（气体动理论）"
summary: "14 道气体动理论原题与补充解答，涵盖速率分布、均分定理、碰撞频率与费米电子气。"
updatedAt: "2026-12-22"
content_type: "reference"
group: "homework"
displayNumber: "11"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "11 气体动理论习题.pdf", "url": "https://drive.google.com/file/d/1KDXadH78YYfHalHAbHuwQXgwAPu_ZbvV/view?usp=drivesdk"}]
---

原卷标题为「习题十一　气体动力学」，各题「答案」栏均留空，本页解析均为**补充解答**。原卷填空题编号为 1、2、4、5，计算题编号为 1–5，按原编号保留。

---

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 速率分布函数求平均平动动能 -->

用分子质量 $m$，总分子数 $N$，分子速率 $v$ 和速率分布函数 $f(v)$ 表示的分子平动动能平均值为［　］

（A）$\displaystyle\int_0^\infty N f(v)\,dv$；（B）$\displaystyle\int_0^\infty \frac12 m v^2 f(v)\,dv$；（C）$\displaystyle\int_0^\infty \frac12 m v^2 N f(v)\,dv$；（D）$\displaystyle\int_0^\infty \frac12 m v f(v)\,dv$。

> **补充解答**　B。
>
> 速率分布函数 $f(v)$ 满足归一化 $\int_0^\infty f(v)\,dv=1$，$f(v)\,dv$ 是速率落在 $v\sim v+dv$ 的概率（即分子数占总数的比例）。单个分子平动动能为 $\frac12 m v^2$，对概率加权求平均：
>
> $$
> \bar{\varepsilon}_k=\int_0^\infty \frac12 m v^2 f(v)\,dv
> $$
>
> 其余选项的含义：A 积分后等于 $N$（总分子数）；C 等于 $N\bar{\varepsilon}_k$，是**总**平动动能；D 中被积函数只有 $mv$ 的一次方，量纲不是能量。

### 题目 2 · 选择题 2

<!-- homework-topic: 最概然速率的物理意义 -->

下列对最概然速率 $v_p$ 的表述中，不正确的是［　］

（A）$v_p$ 是气体分子可能具有的最大速率；
（B）就单位速率区间而言，分子速率取 $v_p$ 的概率最大；
（C）分子速率分布函数 $f(v)$ 取极大值时所对应的速率就是 $v_p$；
（D）在相同速率间隔条件下分子处在 $v_p$ 所在的那个间隔内的分子数最多。

> **补充解答**　A。
>
> $v_p$ 由 $\dfrac{df}{dv}=0$ 定出，是 $f(v)$ 的极大值点，即在 $v_p$ 附近单位速率区间内的分子数（概率）最大。取相同的小间隔 $\Delta v$，$\Delta N=Nf(v)\Delta v$，在 $v_p$ 处对应的 $\Delta N$ 最大，所以 C、D 与 B 表述的是同一件事，均正确。
>
> 速率分布曲线在 $v>v_p$ 一侧只是逐渐衰减、并不截断，理论上分子速率可以任意大（只是概率极小），所以 $v_p$ 不是“可能具有的最大速率”。麦克斯韦分布也没有上限。

### 题目 3 · 选择题 3

<!-- homework-topic: 方均根速率与温度、摩尔质量的关系 -->

有两个容器，一个盛氢气，另一个盛氧气，如果两种气体分子的方均根速率相等，那么由此可以得出下列结论，正确的是［　］

（A）氧气的温度比氢气的高；（B）氢气的温度比氧气的高；
（C）两种气体的温度相同；（D）两种气体的压强相同。

> **补充解答**　A。
>
> 方均根速率由能量均分和理想气体状态方程给出：
>
> $$
> \sqrt{\overline{v^2}}=\sqrt{\frac{3kT}{m}}=\sqrt{\frac{3RT}{M}}
> $$
>
> 两种气体的方均根速率相等，则
>
> $$
> \frac{T_{\mathrm{H_2}}}{M_{\mathrm{H_2}}}=\frac{T_{\mathrm{O_2}}}{M_{\mathrm{O_2}}}
> $$
>
> 氧气摩尔质量 $M_{\mathrm{O_2}}=32\ \mathrm{g/mol}$ 是氢气 $M_{\mathrm{H_2}}=2\ \mathrm{g/mol}$ 的 $16$ 倍，所以
>
> $$
> T_{\mathrm{O_2}}=16\,T_{\mathrm{H_2}}
> $$
>
> 氧气的温度更高。压强还需知道数密度或体积，题中条件不足，D 不能推出。

> **易错点**　同温下只有**同种类**气体（或摩尔质量相同）的方均根速率才相等；不同种类气体方均根速率相等，并不意味着温度相同。由 $\sqrt{\overline{v^2}}\propto\sqrt{T/M}$，重气体的摩尔质量大，要得到同样的方均根速率就必须有更高的温度。

### 题目 4 · 选择题 4

<!-- homework-topic: 由 U–p 过原点的直线判断等容过程 -->

如下图所示，若在某个过程中，一定量的理想气体的热力学能（内能）$U$ 随压强 $p$ 的变化关系为一直线（其延长线过 $U$—$p$ 图的原点），则该过程为［　］

（A）等温过程；（B）等压过程；（C）等容过程；（D）绝热过程。

![选择题 4 图：U–p 图上一条过原点的倾斜直线，横轴为 p，纵轴为 U。](/course-materials/campus-basic-physics/figures/hw11-01.webp)

*图：$U$–$p$ 图。直线（及其反向延长线）过原点，表示 $U\propto p$。*

> **补充解答**　C。
>
> 对一定量 $\nu$ 的理想气体，由 $U=\nu\dfrac{i}{2}RT$ 和 $pV=\nu RT$ 得
>
> $$
> U=\frac{i}{2}pV
> $$
>
> 其中 $i$ 是分子自由度。所以
>
> $$
> \frac{U}{p}=\frac{i}{2}V
> $$
>
> 图中 $U$–$p$ 图线过原点，即 $\dfrac{U}{p}=\text{常量}$。对同一气体、一定量，$i$ 是不变的常数，因此 $V$ 必须保持不变，该过程是**等容过程**。由 $pV=\nu RT$ 可知此时 $T\propto p$，压强增大时温度成正比升高，$U\propto T$ 也成正比增大，与直线关系一致。

> **理解关键**　看到 $U$–$p$ 图先写出 $U=\dfrac{i}{2}pV$。若图线是过原点的直线，说明 $\dfrac{U}{p}$ 不变，而 $\dfrac{U}{p}$ 里留下的正是 $\dfrac{i}{2}V$，所以直接锁定等容。若图线是水平线，则 $U$（对理想气体即 $T$）不变，对应的是等温过程；等压过程中 $U\propto T\propto V$ 会随状态改变，并不对应水平线。

### 题目 5 · 选择题 5

<!-- homework-topic: 单原子与双原子理想气体单位体积内能比较 -->

有 A、B 两种容积不同的容器，A 中装有单原子理想气体，B 中装有双原子理想气体，若两种气体的压强相同，则这两种气体的单位体积的热力学能（内能）$\left(\dfrac{U}{V}\right)_A$ 和 $\left(\dfrac{U}{V}\right)_B$ 的关系为［　］

（A）$\left(\dfrac{U}{V}\right)_A<\left(\dfrac{U}{V}\right)_B$；（B）$\left(\dfrac{U}{V}\right)_A>\left(\dfrac{U}{V}\right)_B$；（C）$\left(\dfrac{U}{V}\right)_A=\left(\dfrac{U}{V}\right)_B$；（D）无法判断。

> **补充解答**　A。
>
> 由 $U=\nu\dfrac{i}{2}RT$ 及 $pV=\nu RT$：
>
> $$
> U=\frac{i}{2}pV\quad\Longrightarrow\quad \frac{U}{V}=\frac{i}{2}p
> $$
>
> 单位体积的热力学能只由分子自由度 $i$ 和压强 $p$ 决定，与容器容积无关。单原子气体 $i_A=3$，双原子刚性分子气体 $i_B=5$，压强相同：
>
> $$
> \left(\frac{U}{V}\right)_A=\frac{3}{2}p,\qquad
> \left(\frac{U}{V}\right)_B=\frac{5}{2}p
> $$
>
> 所以 $\left(\dfrac{U}{V}\right)_A<\left(\dfrac{U}{V}\right)_B$。

> **易错点**　若题目问的是总内能，还须知道两容器各有多少摩尔气体，此时条件不足；这里问的是**单位体积**的内能（内能密度），体积已被约掉，所以可直接比较。另按教材约定，双原子气体取刚性模型 $i=5$（常温下振动自由度不激发）。

---

## 二、填空题

### 题目 6 · 填空题 1

<!-- homework-topic: 用速率分布函数表示分子数、平均平动动能与概率 -->

用分子质量 $m$，总分子数 $N$，分子速率 $v$ 和速率分布函数 $f(v)$ 表示下列各量：

1）速率大于 $100\ \mathrm{m/s}$ 的分子数______；
2）分子平动动能的平均值______；
3）多次观察某一分子速率，发现其速率大于 $100\ \mathrm{m/s}$ 的概率______。

> **补充解答**
>
> 1）$\displaystyle N\int_{100}^{\infty}f(v)\,dv$；
>
> 2）$\displaystyle \int_0^\infty \frac12 m v^2 f(v)\,dv$；
>
> 3）$\displaystyle \int_{100}^{\infty}f(v)\,dv$。
>
> 速率大于 $100\ \mathrm{m/s}$ 的分子所占比例为 $\int_{100}^\infty f(v)dv$，乘以总分子数 $N$ 即得分子数；单个分子的速率是随机变量，$f(v)$ 是它的概率密度，所以单次取速率大于 $100\ \mathrm{m/s}$ 的概率就是该积分。多次重复观察时，频率趋于这个概率，因此第 3）问不再乘 $N$，也无需再乘 $m$。

### 题目 7 · 填空题 2

<!-- homework-topic: 麦克斯韦速率分布曲线比较温度 -->

氢气在不同温度下的速率分布曲线如图所示，则其中曲线 1 所示温度 $T_1$ 与曲线 2 所示温度 $T_2$ 的高低有 $T_1$______$T_2$（填“大于”、“小于”或“等于”）。

![填空题 2 图：f(v)–v 曲线上曲线 1 与曲线 2，曲线 1 峰值更高且更靠左，曲线 2 峰值较低且更靠右。](/course-materials/campus-basic-physics/figures/hw11-02.webp)

*图：氢气在不同温度下的速率分布曲线。曲线 1 的峰靠左且高，曲线 2 的峰靠右且低。*

> **补充解答**　小于。
>
> 麦克斯韦速率分布函数为
>
> $$
> f(v)=4\pi\left(\frac{M}{2\pi RT}\right)^{\frac{3}{2}}v^2
> \exp\!\left(-\frac{Mv^2}{2RT}\right)
> $$
>
> 最概然速率 $v_p=\sqrt{\dfrac{2RT}{M}}\propto\sqrt{T}$，峰值满足 $f(v_p)\propto T^{-\frac{1}{2}}$。温度升高时，曲线峰值向右移动（$v_p$ 增大），同时变矮、变宽，但曲线下面积始终为 $1$。图中曲线 1 的峰值在更小的速率处且更高，说明它对应较低的温度，故
>
> $$
> T_1<T_2
> $$

### 题目 8 · 填空题 4

<!-- homework-topic: 容器骤停的定向动能转化为内能 -->

质量为 $50.0\ \mathrm{g}$、温度为 $18.0\ ^\circ\mathrm{C}$ 的氦气装在容积为 $10.0$ 升的封闭容器内，容器以 $v=200\ \mathrm{m/s}$ 的速率做匀速直线运动。若容器突然停止，定向运动的动能全部转化为分子热运动的动能，则平衡后氦气的温度将增加______$\mathrm{K}$；压强将增加______$\mathrm{Pa}$。

> **补充解答**　约为 $6.42\ \mathrm{K}$；约为 $6.67\times10^4\ \mathrm{Pa}$。
>
> 氦气是单原子理想气体，$i=3$，摩尔质量 $M=4.0\times10^{-3}\ \mathrm{kg/mol}$。质量 $m_{\text{总}}=50.0\ \mathrm{g}=0.0500\ \mathrm{kg}$，物质的量
>
> $$
> \nu=\frac{m_{\text{总}}}{M}=\frac{0.0500}{4.0\times10^{-3}}=12.5\ \mathrm{mol}
> $$
>
> 容器随气体定向平动的宏观动能为
>
> $$
> E_k=\frac12 m_{\text{总}}v^2
> =\frac12\times0.0500\times200^2=1.00\times10^3\ \mathrm{J}
> $$
>
> 容器骤停，这部分定向动能全部转化为气体内能。氦气内能 $U=\nu\dfrac32 RT$，温度升高 $\Delta T$ 时
>
> $$
> \Delta U=\nu\frac32 R\Delta T=E_k
> $$
>
> $$
> \Delta T=\frac{2E_k}{3\nu R}
> =\frac{2\times1.00\times10^3}{3\times12.5\times8.31}
> \approx6.42\ \mathrm{K}
> $$
>
> 容器容积 $V=10.0\ \mathrm{L}=1.00\times10^{-2}\ \mathrm{m^3}$ 不变，由 $pV=\nu RT$，温度增加 $\Delta T$ 引起压强增加
>
> $$
> \Delta p=\frac{\nu R\Delta T}{V}
> =\frac{12.5\times8.31\times6.42}{1.00\times10^{-2}}
> \approx6.67\times10^4\ \mathrm{Pa}
> $$
>
> 题目只问增量，初温 $18.0\ ^\circ\mathrm{C}$ 不参与计算（若求末温或末压才需换算成 $T=291.15\ \mathrm{K}$）。

> **易错点**　氦是单原子气体，内能增量用 $\Delta U=\nu\frac32 R\Delta T$，不要误用双原子的 $\frac52$。质量要换算成 $\mathrm{kg}$、体积要换算成 $\mathrm{m^3}$；另外这里转化的是整体定向运动动能 $\frac12 m_{\text{总}}v^2$，不是单个分子的无规则热运动动能。

### 题目 9 · 填空题 5

<!-- homework-topic: 等温降压时平均碰撞频率与平均自由程的变化 -->

一定量的理想气体，在温度不变的情况下，当压强降低时，分子的平均碰撞次数 $Z$ 的变化情况是 $Z$______（填“减小”、“增大”或“不变”），平均自由程 $\lambda$ 的变化情况是 $\lambda$______（填“减小”、“增大”或“不变”）。

> **补充解答**　减小；增大。
>
> 平均碰撞频率和平均自由程分别为
>
> $$
> Z=\sqrt2\pi d^2 \bar v n,\qquad
> \lambda=\frac{1}{\sqrt2\pi d^2 n}=\frac{kT}{\sqrt2\pi d^2 p}
> $$
>
> 温度不变时，平均速率 $\bar v=\sqrt{\dfrac{8kT}{\pi m}}$ 不变；压强降低，由 $p=nkT$ 知分子数密度 $n$ 减小。因此 $Z\propto n$ 随压强降低而**减小**；$\dfrac{\lambda\propto1}{n\propto} T/p$ 随压强降低而**增大**。

> **易错点**　温度不变只保证 $\bar v$ 不变，但 $Z$ 还与数密度 $n$ 成正比；压强降低时分子变稀，碰撞频率随之减小，并不是“温度不变所以碰撞频率不变”。

---

## 三、计算题

### 题目 10 · 计算题 1

<!-- homework-topic: 分子流弹性碰撞器壁求压强 -->

设想每秒有 $10^{23}$ 个氧分子（质量为 $32$ 原子质量单位）以 $500\ \mathrm{m\cdot s^{-1}}$ 的速度沿着与器壁法线成 $45^\circ$ 角的方向撞在面积为 $2\times10^{-4}\ \mathrm{m^3}$ 的器壁上，求这群分子作用在器壁上的压强。

> **补充解答**　约为 $1.88\times10^4\ \mathrm{Pa}$。
>
> 每个氧分子质量
>
> $$
> m=32u=32\times1.66\times10^{-27}
> \approx5.31\times10^{-26}\ \mathrm{kg}
> $$
>
> 分子速度与器壁法线成 $45^\circ$，只有法向分量 $v_n=v\cos45^\circ$ 在碰撞中反向。按气体动理论的标准模型，分子与器壁发生**弹性碰撞**：切向分量不变，法向分量由 $v_n$ 变为 $-v_n$，每个分子给器壁的冲量为
>
> $$
> \Delta p_1=2mv_n=2mv\cos45^\circ
> $$
>
> 每秒有 $N=10^{23}$ 个分子撞在器壁上（$\Delta t=1\ \mathrm{s}$），器壁受到的平均力
>
> $$
> F=\frac{N\Delta p_1}{\Delta t}
> =N\cdot2mv\cos45^\circ
> $$
>
> 代入数据：
>
> $$
> F=10^{23}\times2\times5.31\times10^{-26}
> \times500\times\frac{\sqrt2}{2}
> \approx3.76\ \mathrm{N}
> $$
>
> 压强
>
> $$
> p=\frac{F}{S}
> =\frac{3.76}{2\times10^{-4}}
> \approx1.88\times10^4\ \mathrm{Pa}
> $$
>
> 数量级约 $1.9\times10^4\ \mathrm{Pa}$。

> **补充说明**（器壁面积单位）　原卷题面印作“面积为 $2\times10^{-4}\ \mathrm{m^3}$”。面积不能以 $\mathrm{m^3}$ 为单位，按题意应为 $2\times10^{-4}\ \mathrm{m^2}$，上面按 $\mathrm{m^2}$ 计算。
>
> **补充说明**（碰撞模型）　压强结果依赖碰撞是否弹性：气体动理论把器壁碰撞视为弹性反射，故冲量取 $2mv\cos45^\circ$；若分子撞后被吸收或粘在壁面上，冲量只有 $mv\cos45^\circ$，压强减半为 $9.4\times10^3\ \mathrm{Pa}$。本题按弹性反射估算。

> **易错点**　（1）只需取速度沿法线的分量 $v\cos45^\circ$，不能用 $v$ 代替，也不能取 $\sin45^\circ$（此处恰好相等，但若角度不同就会出错；法向分量总对应 $\cos\theta$）。（2）弹性碰撞的动量变化是“入射减反射” $mv_n-(-mv_n)=2mv_n$，因子 $2$ 不能漏。（3）面积要换算成 $\mathrm{m^2}$ 并与压强单位 $\mathrm{Pa}=\mathrm{N/m^2}$ 对应。

![分子斜撞器壁示意图：器壁竖直，水平虚线为法线；分子以 45° 入射，速度 v 可分解为沿法线向右的 v cos45° 与沿切向向上的 v sin45°；弹性反射后切向分量不变、法向分量反向，反射速度 v′ 向左上；每个分子给器壁的冲量沿法线向右，大小 2mv cos45°](/images/basic-physics/hw11-molecule-wall.svg)

*图：沿器壁法线看，碰撞前后法向速度分量反向，切向分量不变。单个分子给器壁的冲量大小为 $2mv\cos45^\circ$。*

### 题目 11 · 计算题 2

<!-- homework-topic: 麦克斯韦速率分布估计区间分子数之比 -->

设氢气的温度为 $300\ ^\circ\mathrm{C}$。求速度大小在 $3000\ \mathrm{m/s}$ 到 $3010\ \mathrm{m/s}$ 之间的分子数 $N_1$ 与速度大小在 $v_p$ 到 $v_p+10\ \mathrm{m/s}$ 之间的分子数 $N_2$ 之比。

> **补充解答**　$N_1:N_2\approx0.774:1$（约 $0.77$）。
>
> 温度换算成热力学温度 $T=300+273=573\ \mathrm{K}$，氢气摩尔质量 $M=2.0\times10^{-3}\ \mathrm{kg/mol}$。麦克斯韦速率分布下，速率在 $v\sim v+\Delta v$ 内（$\Delta v$ 很小）的分子数为
>
> $$
> \Delta N=N f(v)\Delta v,\qquad
> f(v)=4\pi\left(\frac{M}{2\pi RT}\right)^{\frac{3}{2}}
> v^2 e^{-\frac{Mv^2}{2RT}}
> $$
>
> 最概然速率
>
> $$
> v_p=\sqrt{\frac{2RT}{M}}
> =\sqrt{\frac{2\times8.31\times573}{2.0\times10^{-3}}}
> \approx2.18\times10^3\ \mathrm{m/s}
> $$
>
> 两段速率间隔相同（都是 $10\ \mathrm{m/s}$），公共常数和 $\Delta v$ 在比值中约掉：
>
> $$
> \frac{N_1}{N_2}
> =\frac{v_1^2 e^{-\frac{Mv_1^2}{2RT}}\Delta v}
> {v_p^2 e^{-\frac{Mv_p^2}{2RT}}\Delta v}
> $$
>
> 在 $v=v_p$ 处指数因子 $e^{-\frac{Mv_p^2}{2RT}}=e^{-1}$，则
>
> $$
> \frac{N_1}{N_2}
> =\frac{v_1^2}{v_p^2}
> \exp\!\left(1-\frac{v_1^2}{v_p^2}\right)
> $$
>
> $3000\sim3010\ \mathrm{m/s}$ 区间很窄，取其中值 $v_1\approx3005\ \mathrm{m/s}$：
>
> $$
> \frac{v_1}{v_p}=\frac{3005}{2182}\approx1.377,\qquad
> \frac{v_1^2}{v_p^2}\approx1.896
> $$
>
> $$
> \frac{N_1}{N_2}
> \approx1.896\times e^{1-1.896}
> =1.896\times e^{-0.896}
> \approx1.896\times0.408
> \approx0.774
> $$
>
> 即 $N_1:N_2\approx0.77:1$。

> **补充说明**（近似与取值）　因 $10\ \mathrm{m/s}$ 远小于 $3000\ \mathrm{m/s}$，在区间内用端点或中点代入 $v^2e^{-\frac{Mv^2}{2RT}}$ 差别很小：用 $3000\ \mathrm{m/s}$ 代替 $3005\ \mathrm{m/s}$ 得约 $0.777$，用 $3010\ \mathrm{m/s}$ 得约 $0.771$，均约 $0.77$；这正是把 $\Delta N=\int f(v)dv$ 用矩形 $f(v)\Delta v$ 近似。另外温度必须用 $573\ \mathrm{K}$，不能代 $300$；$v_p$ 就在 $2180\ \mathrm{m/s}$ 附近，而 $v_1$ 比 $v_p$ 大，处在峰值右侧，所以 $N_1<N_2$，比值小于 $1$。

### 题目 12 · 计算题 3

<!-- homework-topic: 费米速率分布函数的归一化与平均动能 -->

导体中自由电子的运动可以看成类似于气体分子的运动，所以常常称导体中的电子为电子气，设导体中共有 $N$ 个自由电子，电子气中电子的最大速率为 $v_f$（称做费米速率），电子的速率分布函数为：

$$
f(v)=
\begin{cases}
4\pi A v^2, & 0\le v\le v_f,\\
0, & v>v_f,
\end{cases}
$$

式中 $A$ 为常量，求：（1）用 $N$ 和 $v_f$ 确定常数 $A$；（2）电子气中一个自由电子的平均动能。

> **补充解答**　（1）$\displaystyle A=\frac{3N}{4\pi v_f^3}$；（2）$\displaystyle \bar{\varepsilon}_k=\frac{3}{10}mv_f^2=\frac35\varepsilon_F$，其中 $\displaystyle \varepsilon_F=\frac12 mv_f^2$。
>
> （1）题设 $f(v)$ 表示速率在 $v\sim v+dv$ 内的电子数，即 $dN=f(v)dv=4\pi Av^2dv$。全部电子数 $N$ 应等于分布曲线下的总面积：
>
> $$
> N=\int_0^{v_f}4\pi A v^2\,dv
> =4\pi A\cdot\frac{v_f^3}{3}
> $$
>
> 解得
>
> $$
> A=\frac{3N}{4\pi v_f^3}
> $$
>
> （2）每个电子的动能为 $\frac12 mv^2$，先对所有电子求和再除以 $N$：
>
> $$
> \bar{\varepsilon}_k
> =\frac1N\int_0^{v_f}\frac12 mv^2\cdot4\pi A v^2\,dv
> =\frac{2\pi mA}{N}\int_0^{v_f}v^4\,dv
> =\frac{2\pi mA}{N}\cdot\frac{v_f^5}{5}
> $$
>
> 代入 $A=\dfrac{3N}{4\pi v_f^3}$：
>
> $$
> \bar{\varepsilon}_k
> =\frac{2\pi m}{5N}\cdot\frac{3N v_f^5}{4\pi v_f^3}
> =\frac{3}{10}mv_f^2
> $$
>
> 令 $\varepsilon_F=\dfrac12 mv_f^2$（费米能），则 $\bar{\varepsilon}_k=\dfrac35\varepsilon_F$。

> **补充说明**（分布函数是否归一化到 1）　本题问“用 $N$ 和 $v_f$ 确定 $A$”，所以把题给的 $f(v)$ 读作**电子数按速率的分布** $\mathrm dN/\mathrm dv$，积分得 $N$。若把同一题面中的 $f(v)$ 当作归一化概率密度（$\int f\,dv=1$），则同一表达式里的常数会是 $A_0=\frac{3}{4\pi v_f^3}$（与 $N$ 无关），而 $\mathrm dN=Nf\,dv$ 对应 $A=NA_0$；两种写法下平均动能都同为 $\frac{3}{10}mv_f^2$。本页按题面“用 $N$ 和 $v_f$”取前一种读法。

> **易错点**　（1）积分上限是 $v_f$ 而不是 $\infty$，$v>v_f$ 时 $f(v)=0$；但若先按 $N=1$ 归一化，就会漏掉 $N$，与题目要求不符。（2）平均动能是 $\frac12mv^2$ 对电子数加权，不能先求方均根速率再代；这里 $\overline{v^2}=\int \dfrac{v^2\mathrm dN}{N}=\dfrac{3v_f^2}{5}$，所以 $\bar{\varepsilon}_k=\frac12 m\overline{v^2}=\frac{3}{10}mv_f^2$，两种做法一致。

![费米速率分布图：横轴 v 从 0 到大于 v_f，纵轴 f(v)=dN÷dv；0 到 v_f 区间 f(v)=4πA v² 为过原点开口向上抛物线，在 v_f 达峰值 3N÷v_f 后骤降为零，曲线下面积标为总电子数 N](/images/basic-physics/hw11-fermi-distribution.svg)

*图：曲线下面积是电子总数 $N$，由此确定 $A=\dfrac{3N}{4\pi v_f^3}$。用每个速率对应的动能 $\dfrac12mv^2$ 加权，再除以 $N$，得到平均动能 $\dfrac{3mv_f^2}{10}$。*

### 题目 13 · 计算题 4

<!-- homework-topic: 水蒸气分解为氢气氧气后的内能增量 -->

将 $1\ \mathrm{mol}$ 温度为 $T$ 的水蒸气分解为同温度的氢气和氧气，试求氢气和氧气的热力学能（内能）之和比水蒸气的热力学能增加了多少？（所有气体分子均视为刚性分子）。

> **补充解答**　增加了 $\dfrac34RT$（约 $6.24T\ \mathrm{J}$）。
>
> 刚性理想气体分子的热力学能为 $U=\nu\dfrac{i}{2}RT$，其中 $\nu$ 为摩尔数，$i$ 为自由度：
>
> - 水蒸气 $\mathrm{H_2O}$ 是刚性非线性三原子分子，$i=6$；
> - 氢气 $\mathrm{H_2}$、氧气 $\mathrm{O_2}$ 是刚性双原子分子，$i=5$。
>
> 分解前 $1\ \mathrm{mol}$ 水蒸气：
>
> $$
> U_{\text{水}}=1\times\frac62 RT=3RT
> $$
>
> 原子守恒：$1\ \mathrm{mol\ H_2O}$ 含 $2\ \mathrm{mol}$ 氢原子和 $1\ \mathrm{mol}$ 氧原子，同温下分解生成
>
> $$
> 1\ \mathrm{mol\ H_2},\qquad \frac12\ \mathrm{mol\ O_2}
> $$
>
> 分解后氢气和氧气的内能之和（温度同为 $T$）：
>
> $$
> U_{\text{后}}
> =1\times\frac52 RT+\frac12\times\frac52 RT
> =\frac52 RT+\frac54 RT
> =\frac{15}{4}RT
> $$
>
> 内能增量
>
> $$
> \Delta U=U_{\text{后}}-U_{\text{水}}
> =\frac{15}{4}RT-3RT
> =\frac34 RT
> $$
>
> 所以氢气和氧气的内能之和比水蒸气增加了 $\dfrac34RT$，为正值（若 $T=300\ \mathrm{K}$，约 $1.87\times10^3\ \mathrm{J}$）。

> **易错点**　（1）$1\ \mathrm{mol\ H_2O}$ 只生成 $\frac12\ \mathrm{mol}$ 氧气，不是 $1\ \mathrm{mol}$，氧气内能项前有系数 $\frac12$。（2）水是 V 形非线性三原子分子，$i=6$，不是 $3$ 或 $5$。（3）题目比较的是同温度下这些**理想气体**内能之和，不考虑化学键能与外界加热；分解实际需要吸收能量，但这里只按题设计算内能差。

### 题目 14 · 计算题 5

<!-- homework-topic: 用平均自由程估计球形容器最多容纳的分子数 -->

在半径为 $R$ 的球形容器里贮有分子有效直径为 $d$ 的气体，试求该容器中最多可以容纳多少个分子，才能使气体分子间不至于相碰？

> **补充解答**　$\displaystyle N_{\max}=\frac{\sqrt2}{3}\frac{R^2}{d^2}\approx0.471\frac{R^2}{d^2}$。
>
> 气体分子间“不至于相碰”是统计意义：使分子的平均自由程不小于它穿越容器所需的特征距离。取该距离为球形容器的直径 $2R$，即要求
>
> $$
> \lambda\ge2R
> $$
>
> 平均自由程与分子数密度 $n$ 的关系为
>
> $$
> \lambda=\frac{1}{\sqrt2\pi d^2 n}
> $$
>
> 由此得到数密度上限
>
> $$
> n\le\frac{1}{\sqrt2\pi d^2\cdot2R}
> =\frac{1}{2\sqrt2\pi d^2R}
> $$
>
> 球形容器体积
>
> $$
> V=\frac43\pi R^3
> $$
>
> 最多可容纳的分子数
>
> $$
> N_{\max}=n_{\max}V
> =\frac{1}{2\sqrt2\pi d^2R}\cdot\frac43\pi R^3
> =\frac{2R^2}{3\sqrt2 d^2}
> =\frac{\sqrt2}{3}\frac{R^2}{d^2}
> \approx0.471\frac{R^2}{d^2}
> $$
>
> 分子数只能取整数，实际取不超过该值的最大整数。

> **补充说明**（建模条件与自洽性）　“不至于相碰”没有绝对判据，本题按平均自由程模型取 $\lambda\ge2R$。由于平均自由程并不保证每个分子的飞行距离都超过容器直径，结果系数 $0.47$ 是模型系数；若把特征距离改取半径 $R$，结果加倍为 $0.943\,\dfrac{R^2}{d^2}$。当 $d\ll R$ 时，所得 $N_{\max}$ 对应气体非常稀薄，分子本身占据的体积 $N\cdot\frac\pi6 d^3\propto R^2d$ 远小于容器体积，平均自由程公式适用的稀薄条件自洽。

> **易错点**　（1）$\lambda=\dfrac{1}{\sqrt2\pi d^2n}$ 中的 $d$ 是分子有效直径，不是半径；碰撞截面是 $\pi d^2$，它等于半径为 $d$ 的圆面积，而不是分子几何截面 $\dfrac{\pi d^2}{4}$。（2）球体积是 $\frac43\pi R^3$，不要把 $R$ 误代成直径。（3）由 $\lambda\ge2R$ 推出的是数密度上限 $n\le n_{\max}$，最大分子数取等号 $N_{\max}=n_{\max}V$，代入的应是 $n_{\max}$ 而不是把不等号方向颠倒。
