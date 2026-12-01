---
slug: "homework-09"
title: "第 9 次作业（光的衍射）"
summary: "光的衍射的原题与解析。"
updatedAt: "2026-11-19"
content_type: "reference"
group: "homework"
displayNumber: "09"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "9 光的衍射习题.pdf", "url": "https://drive.google.com/file/d/19BjVoz4TohoMjXjdXY72Zds9KT4StJvG/view?usp=drivesdk"}]
---

> 本份习题覆盖单缝衍射、瑞利判据、光栅（缺级与级次上限）、光栅光谱与布拉格衍射。两套公式必须分清：单缝极小用 $a\sin\theta=k\lambda$，光栅主极大用 $d\sin\theta=k\lambda$，圆孔用 $1.22\lambda/D$。

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 判断单缝衍射屏上某点是亮纹还是暗纹及半波带数 -->

在单缝衍射实验中，缝宽 $a=0.2\ \text{mm}$，透镜焦距 $f=0.4\ \text{m}$，入射光波长 $\lambda=500\ \text{nm}$，则在距离中央亮纹中心位置 $2\ \text{mm}$ 处是亮纹还是暗纹？从这个位置看上去可以把波阵面分为几个半波带？［ ］

（A）亮纹，3 个半波带；（B）亮纹，4 个半波带；

（C）暗纹，3 个半波带；（D）暗纹，4 个半波带。

答案：D

【补充解答】

**第一步：由屏上位置求衍射角。** 近轴下

$$
\sin\theta\approx\frac{x}{f}=\frac{2\times10^{-3}}{0.4}=5\times10^{-3}
$$

**第二步：数半波带。** 缝两边缘到该点的最大光程差 $a\sin\theta$ 是 $\lambda/2$ 的多少倍，就是多少个半波带：

$$
N=\frac{a\sin\theta}{\lambda/2}=\frac{2\times0.2\times10^{-3}\times5\times10^{-3}}{500\times10^{-9}}=4
$$

**第三步：判明暗。** 半波带数为偶数，两两相消，为**暗纹**；$N=2k$ 对应第 $k$ 级极小，此处 $k=2$，正是第二级暗纹。

选 D。

### 题目 2 · 选择题 2

<!-- homework-topic: 单缝两侧第八级极小之间的距离 -->

波长为 $632.8\ \text{nm}$ 的单色光通过一狭缝发生衍射。已知缝宽为 $1.2\ \text{mm}$，缝与观察屏之间的距离为 $D=2.3\ \text{m}$。则屏上两侧的两个第八级极小之间的距离 $\Delta x$ 为［ ］

（A）$1.70\ \text{cm}$；（B）$1.94\ \text{cm}$；（C）$2.18\ \text{cm}$；（D）$0.97\ \text{cm}$。

答案：B

【补充解答】

**第一步：第 $k$ 级极小的位置。** 第 $k$ 级极小满足 $a\sin\theta=k\lambda$，小角下 $\sin\theta\approx\tan\theta=\dfrac{x}{D}$，于是

$$
x_k=k\frac{\lambda D}{a}=8\times\frac{632.8\times10^{-9}\times2.3}{1.2\times10^{-3}}=9.70\times10^{-3}\ \text{m}
$$

**第二步：两侧对称。** 两侧第八级极小关于中央对称，间距为 $2x_8$：

$$
\Delta x=2\times9.70\times10^{-3}=1.94\times10^{-2}\ \text{m}=1.94\ \text{cm}
$$

选 B。

> 这里的 $D$ 是缝到屏的距离，题中屏直接放在 $2.3\ \text{m}$ 处（无透镜），故直接用 $\tan\theta=x/D$；若装置中有会聚透镜，则要换成焦距 $f$。

### 题目 3 · 选择题 3

<!-- homework-topic: 光栅刻痕与缝宽相等时呈现的全部级数 -->

波长为 $600\ \text{nm}$ 的单色光垂直入射到光栅常数为 $2.5\times10^{-3}\ \text{mm}$ 的光栅上，光栅的刻痕与缝宽相等，则光谱上呈现的全部级数为［ ］

（A）$0$、$\pm1$、$\pm2$、$\pm3$、$\pm4$；（B）$0$、$\pm1$、$\pm3$；

（C）$\pm1$、$\pm3$；（D）$0$、$\pm2$、$\pm4$。

答案：B

【补充解答】

**第一步：算级次上限。** $d=2.5\times10^{-3}\ \text{mm}=2.5\times10^{-6}\ \text{m}$，主极大条件 $d\sin\theta=k\lambda$，故

$$
k_{\max}=\frac{d}{\lambda}=\frac{2.5\times10^{-6}}{600\times10^{-9}}=4.17
$$

几何上可能有 $k=0,\pm1,\pm2,\pm3,\pm4$。

**第二步：用缺级删。** 刻痕与缝宽相等，即 $a=b=d/2$，缺级条件

$$
k=\frac{d}{a}k'=2k'\ \Longrightarrow\ k=\pm2,\pm4\ \text{缺级}
$$

剩下 $0,\pm1,\pm3$，选 B。

> 别把 $k=0$ 漏掉：中央零级主极大永远不会缺级（$\theta=0$ 处单缝也是极大），所以"全部级数"一定要带上 0。

### 题目 4 · 选择题 4

<!-- homework-topic: 白光一级光谱的张角 -->

用白光（波长范围：$400\ \text{nm}$–$760\ \text{nm}$）垂直照射光栅常数为 $2.4\times10^{-4}\ \text{cm}$ 的光栅，则第一级光谱的张角为［ ］

（A）$9.5^\circ$；（B）$18.3^\circ$；（C）$8.8^\circ$；（D）$13.9^\circ$。

答案：C

【补充解答】

**第一步：换单位。** $d=2.4\times10^{-4}\ \text{cm}=2.4\times10^{-6}\ \text{m}$。

**第二步：算两端衍射角。** 第一级主极大 $\sin\theta=\dfrac{\lambda}{d}$：

$$
\sin\theta_{400}=\frac{400\times10^{-9}}{2.4\times10^{-6}}=0.1667\ \Longrightarrow\ \theta_{400}=9.59^\circ
$$

$$
\sin\theta_{760}=\frac{760\times10^{-9}}{2.4\times10^{-6}}=0.3167\ \Longrightarrow\ \theta_{760}=18.47^\circ
$$

**第三步：相减得张角。**

$$
\Delta\theta=18.47^\circ-9.59^\circ=8.88^\circ\approx8.8^\circ
$$

选 C。

> 干扰项辨析：$9.5^\circ$ 是紫端单独的衍射角，$18.3^\circ$ 接近红端单独的衍射角（$18.47^\circ$），两者都是"某一端的位置"而不是"张角"；张角必须取两端之差。

### 题目 5 · 选择题 5

<!-- homework-topic: 使 X 射线能被晶体衍射所需的最小晶面间距 -->

欲使波长为 $\lambda$（设为已知）的 X 射线被晶体衍射，则该晶体的晶面间距最小应为［ ］。

（A）$\lambda/4$；（B）$2\lambda$；（C）$\lambda$；（D）$\lambda/2$。

答案：D

【补充解答】

布拉格公式 $2d\sin\theta=k\lambda$，$\theta$ 为**掠射角**（入射线与晶面的夹角），$\sin\theta\le1$。对第一级（$k=1$）能发生衍射要求

$$
2d\ge\lambda\ \Longrightarrow\ d_{\min}=\frac{\lambda}{2}
$$

选 D。

> 若把 $\theta$ 误当成"与法线的夹角"，就会写成 $2d\cos i=k\lambda$ 并得出同样形式却错误的角度条件；本题只需 $d$ 的下限，用 $\sin\theta\le1$ 判断即可。

## 二、填空题

### 题目 6 · 填空题 1

<!-- homework-topic: 两种波长下单缝中央明纹宽度的换算 -->

在单缝夫琅和费衍射实验中，设第一级暗纹的衍射角很小。若以钠黄光（$\lambda_1=589\ \text{nm}$）为入射光，中央明纹宽度为 $4.0\ \text{mm}$；若以蓝紫光（$\lambda_2=442\ \text{nm}$）为入射光，则中央明纹宽度为 ______ mm。

答案：$3.0\ \text{mm}$

【补充解答】

中央明纹宽度为两侧第一级暗纹之间的距离：

$$
l_0=\frac{2\lambda f}{a}
$$

同一装置 $f$、$a$ 不变，故 $l_0\propto\lambda$：

$$
l_0'=l_0\frac{\lambda_2}{\lambda_1}=4.0\times\frac{442}{589}=3.0\ \text{mm}
$$

### 题目 7 · 填空题 2

<!-- homework-topic: 光栅谱线多次重叠时求另一波长 -->

单色光 $\lambda_1=720\ \text{nm}$ 和另一单色光 $\lambda_2$ 经同一光栅衍射时，发生这两种谱线的多次重叠现象。设 $\lambda_1$ 的第 $k_1$ 级主极大与 $\lambda_2$ 的第 $k_2$ 级主极大重叠。现已知当 $k_1$ 分别为 2, 4, 6, … 时，对应的 $k_2$ 分别为 3, 6, 9, …，则波长 $\lambda_2=$ ______ nm。

答案：$480\ \text{nm}$

【补充解答】

同一衍射角处两波长的主极大重合，即 $d\sin\theta$ 相同：

$$
k_1\lambda_1=k_2\lambda_2\ \Longrightarrow\ \lambda_2=\frac{k_1}{k_2}\lambda_1=\frac{2}{3}\times720=480\ \text{nm}
$$

用 $k_1=4$、$k_2=6$ 校核：$\dfrac{4}{6}\times720=480\ \text{nm}$，一致。

> "多次重叠"意味着比值 $k_1:k_2$ 是既约的 $2:3$，其余重叠都是它的整数倍（$4:6$、$6:9$…），所以任取一组即可定出 $\lambda_2$。

### 题目 8 · 填空题 3

<!-- homework-topic: 由第一级衍射角求光栅常数与第二级衍射角 -->

为测定一个光栅的光栅常数，用波长为 $632.8\ \text{nm}$ 的单色光垂直照射光栅，测得第一级主极大的衍射角为 $18^\circ$，则光栅常数 $d=$ ______；第二级主极大的衍射角 ______。

答案：$2.05\times10^{-6}\ \text{m}$；$38.2^\circ$

【补充解答】

**第一步：由一级定 $d$。**

$$
d=\frac{\lambda}{\sin\theta_1}=\frac{632.8\times10^{-9}}{\sin18^\circ}=\frac{632.8\times10^{-9}}{0.3090}=2.05\times10^{-6}\ \text{m}
$$

**第二步：求二级角。**

$$
\sin\theta_2=\frac{2\lambda}{d}=2\sin18^\circ=0.6180\ \Longrightarrow\ \theta_2=38.2^\circ
$$

> 注意 $\theta_2\ne2\theta_1$：光栅方程对 $\sin\theta$ 线性，对 $\theta$ 不线性。$2\times18^\circ=36^\circ$ 是常见错答。

### 题目 9 · 填空题 4

<!-- homework-topic: 宇航员恰好分辨地面两光源时两点间距 -->

一宇航员声称，他恰好能分辨他下方距他为 $H=160\ \text{km}$ 的地面上两个发射波长 $550\ \text{nm}$ 的点光源。假定宇航员的瞳孔直径 $D=5.0\ \text{mm}$，则此两点光源的间距为 $\Delta x=$ ______ m。

答案：$21\ \text{m}$

【补充解答】

**第一步：最小分辨角。** 瞳孔是圆孔，由瑞利判据

$$
\theta_{\min}=1.22\frac{\lambda}{D}=1.22\times\frac{550\times10^{-9}}{5.0\times10^{-3}}=1.34\times10^{-4}\ \text{rad}
$$

**第二步：换算成地面间距。** "恰好分辨"即两点对瞳孔张角等于 $\theta_{\min}$：

$$
\Delta x=H\theta_{\min}=1.6\times10^{5}\times1.34\times10^{-4}=21.5\ \text{m}\approx21\ \text{m}
$$

> 若用单缝式的 $\theta=\lambda/D$ 会得到 $17.6\ \text{m}$，两者差别正来自圆孔的 1.22 因子；人眼、望远镜、相机镜头都是圆孔，必须带 1.22。

### 题目 10 · 填空题 5

<!-- homework-topic: 由两组布拉格反射求 X 射线波长与晶面间距 -->

在比较两条单色 X 射线谱线波长时，注意到谱线 A 在与某种晶体的光滑表面成 $30^\circ$ 的掠射角时出现第 1 级反射极大。谱线 B（已知具有波长 $0.097\ \text{nm}$）则在与同一晶体的同一表面成 $60^\circ$ 的掠射角时出现第 3 级反射极大，则谱线 A 的波长为 $\lambda_A=$ ______ nm；晶面间距为 $d=$ ______ nm。

答案：$\lambda_A=0.168\ \text{nm}$；$d=0.168\ \text{nm}$

【补充解答】

**第一步：列两个布拉格条件**（$\theta$ 为掠射角，已直接给出）：

$$
2d\sin30^\circ=1\cdot\lambda_A,\qquad 2d\sin60^\circ=3\times0.097\ \text{nm}
$$

**第二步：由第二式求 $d$。**

$$
d=\frac{3\times0.097}{2\sin60^\circ}=\frac{0.291}{1.732}=0.168\ \text{nm}
$$

**第三步：代回第一式。**

$$
\lambda_A=2d\sin30^\circ=d=0.168\ \text{nm}
$$

**关于"两问答案相同"**：这不是数据凑巧。第一式里 $2\sin30^\circ=1$，于是 $\lambda_A=d$ 是恒等关系——只要 $k=1$、掠射角 $30^\circ$，波长在数值上必等于晶面间距。真正定出数值的是第二式与 B 的波长。

## 三、计算题

### 题目 11 · 计算题 1

<!-- homework-topic: 中央明纹宽度内可见的级数与光栅不透光部分宽度 -->

波长为 $600\ \text{nm}$ 的单色光垂直照射到一单缝宽度为 $0.05\ \text{mm}$ 的光栅上，在距光栅 $2\ \text{m}$ 的屏幕上，测得相邻两条纹间距 $\Delta x=0.4\ \text{cm}$。求：（1）在单缝衍射的中央明纹宽度内，最多可以看到几级，共几条光栅衍射明纹？（2）光栅不透光部分宽度 $b$ 为多少？

答案：（1）5 级，共 11 条；（2）$b=0.25\ \text{mm}$

【补充解答】

**第一步：由条纹间距求光栅常数。**

$$
d=\frac{\lambda D}{\Delta x}=\frac{600\times10^{-9}\times2}{4\times10^{-3}}=3.0\times10^{-4}\ \text{m}=0.30\ \text{mm}
$$

**第二步：画"包络"的边界。** 单缝衍射中央明纹的半宽等于第一级衍射极小的位置：

$$
x_0=\frac{\lambda D}{a}=\frac{600\times10^{-9}\times2}{0.05\times10^{-3}}=2.4\times10^{-2}\ \text{m}=2.4\ \text{cm}
$$

**第三步：数中央明纹内的主极大。** 主极大位于 $x=k\Delta x$，落在中央明纹内要求

$$
\lvert k\rvert\Delta x<x_0\ \Longrightarrow\ \lvert k\rvert<\frac{2.4}{0.4}=6
$$

故 $k=0,\pm1,\dots,\pm5$。

**第四步：核对缺级。** $\dfrac{d}{a}=\dfrac{0.30}{0.05}=6$，第 6 级缺级——而第 6 级恰好落在 $x_0$ 处（中央明纹的边缘），本来就不计入。故最多 5 级，共 $2\times5+1=11$ 条。

（2）

$$
b=d-a=0.30-0.05=0.25\ \text{mm}
$$

> 边界情形要单独交代：$k=\pm6$ 对应的位置正好是第一级衍射极小，既是"缺级"又已在中央明纹之外，两种说法不矛盾，但答题时应说明"不计入"。

### 题目 12 · 计算题 2

<!-- homework-topic: 单缝衍射中第 3 级与第 2 级明纹重合求波长 -->

在复色光照射下的单缝衍射图样中，某一波长单色光的第 3 级明纹位置恰与波长 $\lambda=600\ \text{nm}$ 的单色光的第 2 级明纹位置重合，求这光波的波长。

答案：按课堂常用的半波带近似，约 $429\ \text{nm}$。用单缝衍射的精确极大条件，约 $425\ \text{nm}$。

【补充解答】

**思路。** 中央明纹两侧的第 $k$ 级明纹位于第 $k$、$k+1$ 级暗纹之间。"重合"意味着两束光在同一 $\theta$ 方向都取极大，即 $a\sin\theta$ 相同。

**近似解法（半波带法）。** 取 $a\sin\theta\approx\left(k+\tfrac12\right)\lambda$，也就是约 $2k+1$ 个半波带。于是

$$
\left(3+\frac{1}{2}\right)\lambda'=\left(2+\frac{1}{2}\right)\times600\ \text{nm}
$$

$$
\lambda'=\frac{2.5}{3.5}\times600=428.6\ \text{nm}\approx429\ \text{nm}
$$

**精确解法。** 令 $\alpha=\pi a\sin\theta/\lambda$，光强为 $I=I_0(\sin\alpha/\alpha)^2$。对 $\alpha$ 求导，非零的次级极大满足 $\tan\alpha=\alpha$。第 2、3 级次极大的根分别为

$$
\alpha_2\approx7.7253,\qquad \alpha_3\approx10.9041
$$

同一方向 $a\sin\theta$ 相同，而 $\alpha\propto1/\lambda$，故

$$
\lambda'=\frac{\alpha_2}{\alpha_3}\times600\ \text{nm}=\frac{7.7253}{10.9041}\times600\approx425.1\ \text{nm}
$$

**两个答案差在哪里。** 半波带法把"剩一个半波带"当成了亮纹中心，实际峰位略向中央偏移（$\alpha_2=7.7253$ 而近似值 $2.5\pi=7.854$），所以近似解偏大约 4 nm。$429\ \text{nm}$ 来自课件采用的半波带近似。

> 若把"明纹"误当成"暗纹"，用整数条件 $a\sin\theta=k\lambda$ 会得到 $3\lambda'=2\times600$，即 $\lambda'=400\ \text{nm}$——那是两条**暗纹**重合的波长，不是本题所问。

### 题目 13 · 计算题 3

<!-- homework-topic: 由第四级缺级求每厘米狭缝数与屏上全部谱线 -->

波长为 $680\ \text{nm}$ 的单色可见光垂直入射到缝宽为 $a=1.25\times10^{-4}\ \text{cm}$ 的透射光栅上，观察到第四级谱线缺级，透镜焦距 $f=1\ \text{m}$。求：

（1）此光栅每厘米有多少条狭缝；

（2）在屏上呈现的光谱线的全部级次和条纹数。

答案：（1）$2000$ 条/cm；（2）级次 $0,\pm1,\pm2,\pm3,\pm5,\pm6,\pm7$，共 13 条

【补充解答】

$a=1.25\times10^{-4}\ \text{cm}=1.25\times10^{-6}\ \text{m}$。

**（1）由缺级定 $d$。** 缺级条件 $k=\dfrac{d}{a}m$。第四级缺级，即 $4=\dfrac{d}{a}m$。若取 $m=1$ 得 $d=4a$；若取 $m=2$ 得 $d=2a=2.5\times10^{-6}\ \text{m}$，此时第 4 级要求 $\sin\theta=\dfrac{4\lambda}{d}=1.09>1$，该级根本不存在，谈不上"缺级"，故舍去。于是

$$
\frac{d}{a}=4\ \Longrightarrow\ d=4a=5.0\times10^{-6}\ \text{m}
$$

每厘米狭缝数

$$
N=\frac{1\times10^{-2}}{5.0\times10^{-6}}=2000\ \text{条/cm}
$$

**（2）级次上限。**

$$
k_{\max}=\frac{d}{\lambda}=\frac{5.0\times10^{-6}}{680\times10^{-9}}=7.35\ \Longrightarrow\ k=0,\pm1,\dots,\pm7
$$

第 $\pm4$ 级缺级（$d/a=4$，$k=4k'$），其余全部呈现：

$$
0,\ \pm1,\ \pm2,\ \pm3,\ \pm5,\ \pm6,\ \pm7
$$

共 $2\times6+1=13$ 条谱线。

> "第四级缺级"只说明 $d/a$ 是 4 的约数组合，必须再用 $\sin\theta<1$ 排除 $d=2a$ 这一支——这是本题唯一的陷阱。

### 题目 14 · 计算题 4

<!-- homework-topic: 第二级光谱的线宽度及第二、三级光谱的重叠宽度 -->

波长为 $400\ \text{nm}$–$760\ \text{nm}$ 范围的一束复色可见光垂直入射到光栅常数 $d=4.8\times10^{-4}\ \text{cm}$ 的透射光栅上，在屏上形成若干级彩色光谱。已知透镜焦距 $f=1.2\ \text{m}$。求：

（1）第二级光谱在屏上的线宽度；

（2）第二级与第三级光谱在屏上重叠的线宽度。

答案：（1）$0.20\ \text{m}$；（2）$9.1\ \text{cm}$

【补充解答】

$d=4.8\times10^{-6}\ \text{m}$。谱线位置 $x=f\tan\theta$，其中 $\sin\theta=\dfrac{k\lambda}{d}$（先由光栅方程定角，再投影到屏上——不能用 $\sin\theta\approx x/f$ 代替，因为这里角度不小）。

**（1）第二级（$k=2$）。**

$$
\sin\theta_{400}=\frac{800\times10^{-9}}{4.8\times10^{-6}}=0.1667,\quad \theta=9.59^\circ,\quad x=1.2\tan9.59^\circ=0.203\ \text{m}
$$

$$
\sin\theta_{760}=\frac{1520\times10^{-9}}{4.8\times10^{-6}}=0.3167,\quad \theta=18.46^\circ,\quad x=1.2\tan18.46^\circ=0.401\ \text{m}
$$

$$
\Delta x_2=0.401-0.203=0.198\ \text{m}\approx0.20\ \text{m}
$$

**（2）第三级（$k=3$）的两端。**

$$
\sin\theta_{400}'=\frac{1200\times10^{-9}}{4.8\times10^{-6}}=0.25,\quad \theta=14.48^\circ,\quad x=1.2\tan14.48^\circ=0.310\ \text{m}
$$

$$
\sin\theta_{760}'=\frac{2280\times10^{-9}}{4.8\times10^{-6}}=0.475,\quad \theta=28.36^\circ,\quad x=1.2\tan28.36^\circ=0.648\ \text{m}
$$

第二级占据 $[0.203,\ 0.401]\ \text{m}$，第三级占据 $[0.310,\ 0.648]\ \text{m}$，重叠区为

$$
[0.310,\ 0.401]\ \text{m},\qquad \Delta x=0.401-0.310=0.091\ \text{m}\approx9.1\ \text{cm}
$$

重叠区从第三级光谱的紫端延伸到第二级光谱的红端。

> 判重叠的方法：把两段区间画在 $x$ 轴上取交集。此处的交集端点分别是"第三级的紫端"与"第二级的红端"，长度由这两个位置决定。

### 题目 15 · 计算题 5

<!-- homework-topic: 分辨双星所需望远镜物镜的最小口径 -->

已知天空中两颗星相对于一望远镜的角距离为 $4.84\times10^{-6}\ \text{rad}$，它们发出的光波波长为 $550\ \text{nm}$。问望远镜物镜的口径至少要多大，才能分辨出这两颗星？

答案：$0.14\ \text{m}$

【补充解答】

望远镜物镜为圆孔，要能分辨，最小分辨角必须不大于两星的角距离：

$$
\theta_{\min}=1.22\frac{\lambda}{D}\le\theta
$$

"至少"即取等号：

$$
\begin{aligned}
D&=\frac{1.22\lambda}{\theta}
=\frac{1.22\times550\times10^{-9}}{4.84\times10^{-6}}\\
&=\frac{6.71\times10^{-7}}{4.84\times10^{-6}}
=0.139\ \text{m}
\end{aligned}
$$

即口径至少约 $14\ \text{cm}$。

---

> 本份习题原件（`9 光的衍射习题.pdf`，共 3 页）不含配图，解析中的装置与几何关系均按题干文字还原。
