---
slug: "homework-09"
title: "第 9 次作业（光的衍射）"
summary: "光的衍射原题与解答。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "09"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "9 光的衍射习题.pdf", "url": "https://drive.google.com/file/d/19BjVoz4TohoMjXjdXY72Zds9KT4StJvG/view?usp=drivesdk"}, {"kind": "article", "title": "9 光的衍射习题详解.pdf", "url": "https://drive.google.com/file/d/1kjICJaj_StInJX5izhrHQDL6Rz7kkyrW/view?usp=drivesdk"}]
---

各题保留原卷数据。详解中的数值差异和取近似的方法见对应题下的补充说明。

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 判断单缝衍射屏上某点是亮纹还是暗纹及半波带数 -->

在单缝衍射实验中，缝宽 $a=0.2\ \text{mm}$，透镜焦距 $f=0.4\ \text{m}$，入射光波长 $\lambda=500\ \text{nm}$，则在距离中央亮纹中心位置 $2\ \text{mm}$ 处是亮纹还是暗纹？从这个位置看上去可以把波阵面分为几个半波带？［ ］

（A）亮纹，3 个半波带；（B）亮纹，4 个半波带；

（C）暗纹，3 个半波带；（D）暗纹，4 个半波带。

**解答**　D

沿衍射方向 $\theta$，最大光程差为

$$
\delta=a\sin\theta\approx a\frac{x}{f}=0.2\times10^{-3}\cdot\frac{2\times10^{-3}}{0.4}=10^{-6}\ \text{m}=1000\ \text{nm}=2\lambda
$$

即 $\delta=2\times2\cdot\dfrac{\lambda}{2}=4\cdot\dfrac{\lambda}{2}$。因此，根据单缝衍射亮、暗纹条件，可判断出该处是暗纹，从该方向上可分为 4 个半波带。选 D。

![单缝衍射半波带几何图：缝宽 a=0.2 mm 竖直单缝被分成 4 条等宽半波带，相邻带颜色交替；经透镜焦距 f=0.4 m 会聚到屏上偏离中心 O 为 x=2 mm 的 P 点，衍射线与中心轴成 θ；右下说明 4 个半波带相邻两两相消，P 为暗纹](/images/basic-physics/hw09-single-slit-point.svg)

*图：沿衍射方向看，缝两端的光程差 $a\sin\theta\approx\dfrac{ax}{f}=2\lambda$。把缝分成四个半波带，相邻两带两两抵消，故 $P$ 点是暗纹。*

> **理解关键**　先用缝两端的光程差除以半个波长，得到半波带数。偶数个完整半波带可以两两抵消，奇数个则剩下一带。

### 题目 2 · 选择题 2

<!-- homework-topic: 单缝两侧第八级极小之间的距离 -->

波长为 $632.8\ \text{nm}$ 的单色光通过一狭缝发生衍射。已知缝宽为 $1.2\ \text{mm}$，缝与观察屏之间的距离为 $D=2.3\ \text{m}$。则屏上两侧的两个第八级极小之间的距离 $\Delta x$ 为［ ］

（A）$1.70\ \text{cm}$；（B）$1.94\ \text{cm}$；（C）$2.18\ \text{cm}$；（D）$0.97\ \text{cm}$。

**解答**　B

第 $k$ 级暗纹条件为 $a\sin\theta=k\lambda$。据题意有

$$
\Delta x=2D\tan\theta\approx2D\sin\theta=2D\frac{k\lambda}{a}
$$

代入数据得

$$
\Delta x=2\times2.3\times\frac{8\times632.8\times10^{-9}}{1.2\times10^{-3}}=1.94\times10^{-2}\ \text{m}=1.94\ \text{cm}
$$

选 B。

> **易错点**　同级暗纹分布在中央亮纹的两侧。两者的距离要把左右两段相加，不能只算一侧到中心的距离。

### 题目 3 · 选择题 3

<!-- homework-topic: 光栅刻痕与缝宽相等时呈现的全部级数 -->

波长为 $600\ \text{nm}$ 的单色光垂直入射到光栅常数为 $2.5\times10^{-3}\ \text{mm}$ 的光栅上，光栅的刻痕与缝宽相等，则光谱上呈现的全部级数为［ ］

（A）$0$、$\pm1$、$\pm2$、$\pm3$、$\pm4$；（B）$0$、$\pm1$、$\pm3$；

（C）$\pm1$、$\pm3$；（D）$0$、$\pm2$、$\pm4$。

**解答**　B

光栅公式 $d\sin\theta=k\lambda$，最高级次为

$$
k_{\max}=\frac{d}{\lambda}=\frac{2.5\times10^{-3}}{600\times10^{-6}}\approx4.17
$$

取整数得 $k_{\max}=4$。又由题意知缺级条件 $k=\dfrac{a+b}{a}k'=2k'$，所以呈现的全部光谱级数为 $0$、$\pm1$、$\pm3$（第 2 级缺，第 4 级接近 $90^\circ$ 衍射角，不能观看）。

> **补充说明**：$\dfrac{d}{\lambda}=4.17$，几何上 $k=0,\pm1,\pm2,\pm3,\pm4$ 都可能出现；其中 $\pm2$ 与 $\pm4$ 同时满足缺级条件 $k=2k'$（$\pm4$ 也是单缝衍射的缺级，且衍射角已接近 $90^\circ$），故只呈现 $0,\pm1,\pm3$，选 B。

> **理解关键**　先用光栅方程列出可能的主极大，再剔除恰好落在单缝暗纹上的级次。遗漏第二步会把缺级也算进去。

### 题目 4 · 选择题 4

<!-- homework-topic: 白光一级光谱的张角 -->

用白光（波长范围：$400\ \text{nm}$–$760\ \text{nm}$）垂直照射光栅常数为 $2.4\times10^{-4}\ \text{cm}$ 的光栅，则第一级光谱的张角为［ ］

（A）$9.5^\circ$；（B）$18.3^\circ$；（C）$8.8^\circ$；（D）$13.9^\circ$。

**解答**　C

光栅方程 $d\sin\theta=k\lambda$。$k=1$，$\theta_1=\sin^{-1}\dfrac{\lambda}{d}$。

$$
\lambda_v=400\ \text{nm},\quad \theta_{1v}=\sin^{-1}\frac{\lambda_v}{d}=\sin^{-1}\frac{400\times10^{-9}}{2.4\times10^{-6}}=\sin^{-1}0.17=9.5^\circ
$$

$$
\lambda_r=760\ \text{nm},\quad \theta_{1r}=\sin^{-1}\frac{\lambda_r}{d}=\sin^{-1}\frac{760\times10^{-9}}{2.4\times10^{-6}}=\sin^{-1}0.32=18.3^\circ
$$

第一级光谱张角：

$$
\Delta\theta_1=\theta_{1r}-\theta_{1v}=8.8^\circ
$$

选 C。

> **补充说明**：详解题干此处印作“$2.0\times10^{-4}\ \text{cm}$”，但解答代入的是 $d=2.4\times10^{-6}\ \text{m}$；原卷为 $2.4\times10^{-4}\ \text{cm}$，本页题面保留原卷数值。

### 题目 5 · 选择题 5

<!-- homework-topic: 使 X 射线能被晶体衍射所需的最小晶面间距 -->

欲使波长为 $\lambda$（设为已知）的 X 射线被晶体衍射，则该晶体的晶面间距最小应为［ ］。

（A）$\dfrac{\lambda}{4}$；（B）$2\lambda$；（C）$\lambda$；（D）$\dfrac{\lambda}{2}$。

**解答**　D

由布拉格公式 $2d\sin\theta=k\lambda$，得

$$
d=\frac{k\lambda}{2\sin\theta}
$$

由此可见，当 $k=1$、$\theta=\dfrac{\pi}{2}$ 时，$d=d_{\min}$。所以

$$
d_{\min}=\frac{\lambda}{2}
$$

选 D。

## 二、填空题

### 题目 6 · 填空题 1

<!-- homework-topic: 两种波长下单缝中央明纹宽度的换算 -->

在单缝夫琅和费衍射实验中，设第一级暗纹的衍射角很小。若以钠黄光（$\lambda_1=589\ \text{nm}$）为入射光，中央明纹宽度为 $4.0\ \text{mm}$；若以蓝紫光（$\lambda_2=442\ \text{nm}$）为入射光，则中央明纹宽度为 ______ mm。

**解答**　$3\ \text{mm}$。

单缝衍射中央明纹宽度为

$$
\Delta y=2y_1=2f\frac{\lambda}{a}\propto\lambda
$$

所以 $\dfrac{\Delta y_1}{\Delta y_2}=\dfrac{\lambda_1}{\lambda_2}$，由此得

$$
\Delta y_2=\frac{\lambda_2}{\lambda_1}\Delta y_1=\frac{442}{589}\times4.0=3.0\ \text{mm}
$$

### 题目 7 · 填空题 2

<!-- homework-topic: 光栅谱线多次重叠时求另一波长 -->

单色光 $\lambda_1=720\ \text{nm}$ 和另一单色光 $\lambda_2$ 经同一光栅衍射时，发生这两种谱线的多次重叠现象。设 $\lambda_1$ 的第 $k_1$ 级主极大与 $\lambda_2$ 的第 $k_2$ 级主极大重叠。现已知当 $k_1$ 分别为 2, 4, 6, … 时，对应的 $k_2$ 分别为 3, 6, 9, …，则波长 $\lambda_2=$ ______ nm。

**解答**　$480\ \text{nm}$。

在主极大重叠处，两谱线的衍射角相等，即

$$
(a+b)\sin\theta=k_1\lambda_1=k_2\lambda_2
$$

所以

$$
\lambda_2=\frac{k_1}{k_2}\lambda_1
$$

由题意知 $\dfrac{k_1}{k_2}=\dfrac{2}{3}$，由此求得

$$
\lambda_2=\frac{k_1}{k_2}\lambda_1=\frac{2}{3}\lambda_1=\frac{2}{3}\times720=480\ \text{nm}
$$

> **易错点**　谱线重叠只说明方向相同，满足的是两组级次与波长的乘积相等。用第二处重叠条件排除不相容的整数级次。

### 题目 8 · 填空题 3

<!-- homework-topic: 由第一级衍射角求光栅常数与第二级衍射角 -->

为测定一个光栅的光栅常数，用波长为 $632.8\ \text{nm}$ 的单色光垂直照射光栅，测得第一级主极大的衍射角为 $18^\circ$，则光栅常数 $d=$ ______；第二级主极大的衍射角 ______。

**解答**　$2047.8\ \text{nm}$；$38.3^\circ$。

光栅方程 $d\sin\theta=k\lambda$，$k=1$，

$$
d=\frac{\lambda}{\sin\theta_1}=\frac{632.8}{\sin18^\circ}=\frac{632.8}{0.309}=2047.8\ \text{nm}
$$

$$
\theta_2=\arcsin\frac{2\lambda}{d}=\arcsin\frac{2\times632.8}{2047.8}=\arcsin0.62\approx38.3^\circ
$$

> **补充说明**：$2047.8\ \text{nm}\approx2.05\times10^{-6}\ \text{m}$。若用未舍入的 $\dfrac{2\lambda}{d}=2\sin18^\circ=0.6180$，则 $\theta_2=\arcsin0.6180=38.17^\circ\approx38.2^\circ$；详解把中间值取为 $0.62$ 才得到 $38.3^\circ$。

### 题目 9 · 填空题 4

<!-- homework-topic: 宇航员恰好分辨地面两光源时两点间距 -->

一宇航员声称，他恰好能分辨他下方距他为 $H=160\ \text{km}$ 的地面上两个发射波长 $550\ \text{nm}$ 的点光源。假定宇航员的瞳孔直径 $D=5.0\ \text{mm}$，则此两点光源的间距为 $\Delta x=$ ______ m。

**解答**　$21.5\ \text{m}$。

最小分辨角为

$$
\theta_1=1.22\frac{\lambda}{D}
$$

又根据题意有

$$
\theta_1=\frac{\Delta x}{H}
$$

所以

$$
\Delta x=H\theta_1=1.22\frac{\lambda H}{D}=1.22\frac{550\times10^{-9}\times160\times10^{3}}{5\times10^{-3}}=21.5\ \text{m}
$$

### 题目 10 · 填空题 5

<!-- homework-topic: 由两组布拉格反射求 X 射线波长与晶面间距 -->

在比较两条单色 X 射线谱线波长时，注意到谱线 A 在与某种晶体的光滑表面成 $30^\circ$ 的掠射角时出现第 1 级反射极大。谱线 B（已知具有波长 $0.097\ \text{nm}$）则在与同一晶体的同一表面成 $60^\circ$ 的掠射角时出现第 3 级反射极大，则谱线 A 的波长为 $\lambda_A=$ ______ nm；晶面间距为 $d=$ ______ nm。

**解答**　$0.17\ \text{nm}$；$0.168\ \text{nm}$。

设谱线 A 的波长为 $\lambda_A$，谱线 B 的波长为 $\lambda_B$，按给定条件，由布拉格公式有

$$
2d\sin30^\circ=1\times\lambda_A,\qquad 2d\sin60^\circ=3\times\lambda_B
$$

将两式相除得

$$
\frac{\lambda_A}{3\lambda_B}=\frac{\sin30^\circ}{\sin60^\circ}=\frac{1}{\sqrt3}
$$

所以

$$
\lambda_A=\frac{3}{\sqrt3}\lambda_B=\sqrt3\,\lambda_B=\sqrt3\times0.097=0.168\ \text{nm}\approx0.17\ \text{nm}
$$

晶面间距

$$
d=\frac{k_B\lambda_B}{2\sin\theta_B}=\frac{k_A\lambda_A}{2\sin\theta_A}=\sqrt3\times0.097=0.168\ \text{nm}
$$

> **补充说明**：$\sqrt3\times0.097=0.1680\ \text{nm}$，详解波长栏写 $0.17\ \text{nm}$、晶面间距写 $0.168\ \text{nm}$，两处按有效数字不同分别填写即可。

> **理解关键**　布拉格条件中的角是光线与晶面的夹角。若给的是入射线与衍射线之间的偏转角，先取一半。

## 三、计算题

### 题目 11 · 计算题 1

<!-- homework-topic: 中央明纹宽度内可见的级数与光栅不透光部分宽度 -->

波长为 $600\ \text{nm}$ 的单色光垂直照射到一单缝宽度为 $0.05\ \text{mm}$ 的光栅上，在距光栅 $2\ \text{m}$ 的屏幕上，测得相邻两条纹间距 $\Delta x=0.4\ \text{cm}$。求：（1）在单缝衍射的中央明纹宽度内，最多可以看到几级，共几条光栅衍射明纹？（2）光栅不透光部分宽度 $b$ 为多少？

**解答**　（1）最多可以看到第 5 级，共 11 条明纹；（2）$0.25\ \text{mm}$。

（1）单缝衍射中央明纹的半角宽度

$$
\varphi_1\approx\sin\varphi_1=\frac{\lambda}{a}
$$

中央明纹在屏上的半宽度为

$$
\rho\approx f\varphi_1=f\frac{\lambda}{a}=\frac{2\times6\times10^{-7}}{5\times10^{-5}}=0.024\ \text{m}=2.4\ \text{cm}
$$

单缝衍射中央明纹宽度内干涉亮纹的最高级次

$$
k_m=\frac{\rho}{\Delta x}=6
$$

而该最高级次的衍射方向正好与单缝衍射第一级暗纹方向相重，为缺级，所以最多可以看到第 5 级明纹。即在单缝衍射中央明纹宽度内可观察到 $0,\pm1,\pm2,\pm3,\pm4,\pm5$ 共 11 条明纹。

（2）由缺级公式 $k=\dfrac{a+b}{a}k'$，据题意知：当 $k'=1$ 时，$k=k_m=6$，所以

$$
d=a+b=6a=6\times0.05=0.3\ \text{mm}
$$

$$
b=d-a=0.3-0.05=0.25\ \text{mm}
$$

> **易错点**　单缝中央亮纹的两端是暗纹。若某级光栅主极大正好落在端点，它是缺级，计数时必须用严格不等式。

### 题目 12 · 计算题 2

<!-- homework-topic: 单缝衍射中第 3 级与第 2 级明纹重合求波长 -->

在复色光照射下的单缝衍射图样中，某一波长单色光的第 3 级明纹位置恰与波长 $\lambda=600\ \text{nm}$ 的单色光的第 2 级明纹位置重合，求这光波的波长。

**解答**　$428.6\ \text{nm}$。

设所求波长为 $\lambda'$，则根据单缝衍射明纹条件得

$$
a\sin\theta=(2k'+1)\frac{\lambda'}{2}=(2k+1)\frac{\lambda}{2}
$$

第三级明纹与波长 $\lambda=600\ \text{nm}$ 的第二级明纹重合，代入 $(2\times3+1)\dfrac{\lambda'}{2}=(2\times2+1)\dfrac{\lambda}{2}$ 得

$$
7\lambda'=5\lambda
$$

$$
\lambda'=\frac{5}{7}\lambda=\frac{5}{7}\times600\ \text{nm}=428.6\ \text{nm}
$$

> **补充解答**：半波带条件 $a\sin\theta=(2k+1)\dfrac{\lambda}{2}$ 给出的是近似峰位。精确的次级明纹满足 $\tan\alpha=\alpha$，其中 $\alpha=\dfrac{\pi a\sin\theta}{\lambda}$；第 2、3 级次极大的根分别为 $\alpha_2\approx7.7253$、$\alpha_3\approx10.9041$。同一方向 $a\sin\theta$ 相同，且 $\alpha\propto\dfrac{1}{\lambda}$，故
>
> $$
> \lambda'=\frac{\alpha_2}{\alpha_3}\times600\ \text{nm}=\frac{7.7253}{10.9041}\times600\approx425.1\ \text{nm}
> $$
>
> 课堂按半波带近似作答取 $428.6\ \text{nm}$。

### 题目 13 · 计算题 3

<!-- homework-topic: 由第四级缺级求每厘米狭缝数与屏上全部谱线 -->

波长为 $680\ \text{nm}$ 的单色可见光垂直入射到缝宽为 $a=1.25\times10^{-4}\ \text{cm}$ 的透射光栅上，观察到第四级谱线缺级，透镜焦距 $f=1\ \text{m}$。求：

（1）此光栅每厘米有多少条狭缝；

（2）在屏上呈现的光谱线的全部级次和条纹数。

**解答**　（1）$2000$ 条；（2）屏上出现 $0,\pm1,\pm2,\pm3,\pm5,\pm6,\pm7$ 级，共 13 条明纹。

（1）缺级公式为 $k=\dfrac{a+b}{a}k'$，根据题意知，当 $k'=1$ 时，$k=4$。所以光栅常数

$$
a+b=4a=5\times10^{-4}\ \text{cm}
$$

狭缝数

$$
N=\frac{1}{a+b}=\frac{1}{5\times10^{-4}}=2000\ \text{（条/厘米）}
$$

（2）由光栅公式 $(a+b)\sin\theta=k\lambda$ 得 $k=\dfrac{a+b}{\lambda}\sin\theta$。$\theta=\dfrac{\pi}{2}$ 对应于最高衍射级次 $k_{\max}$。将 $\lambda=680\ \text{nm}$ 代入，得

$$
k_{\max}=\frac{a+b}{\lambda}=\frac{5\times10^{-6}}{6.8\times10^{-7}}=7.3=7\quad(\text{取整数})
$$

所以在屏上出现的光谱级数为 $0,\pm1,\pm2,\pm3,\pm5,\pm6,\pm7$，可看到共 13 条明纹。

> **补充说明**：若误取 $k'=2$ 会得 $a+b=2a=2.5\times10^{-6}\ \text{m}$，此时 $k_{\max}=\dfrac{d}{\lambda}=3.68$，第 4 级并不存在，谈不上缺级，故只能取 $k'=1$、$a+b=4a$。

![光栅缺级图：d=4a 时单缝衍射包络为金色虚线，在 k=±4 处降为零；多缝主极大为蓝色竖峰，k=0、1、2、3 与 5、6、7 处有峰，k=4 处用灰色虚线和红字标为缺级；右栏列出可见级次 0、±1、±2、±3、±5、±6、±7 共 13 条](/images/basic-physics/hw09-missing-orders.svg)

*图：先找单缝包络的第一个零点，它正好落在光栅的第 $4$ 级主极大处。由 $-7$ 到 $7$ 共 $15$ 级，去掉 $\pm4$ 两级，剩 $13$ 条明纹。*

### 题目 14 · 计算题 4

<!-- homework-topic: 第二级光谱的线宽度及第二、三级光谱的重叠宽度 -->

波长为 $400\ \text{nm}$–$760\ \text{nm}$ 范围的一束复色可见光垂直入射到光栅常数 $d=4.8\times10^{-4}\ \text{cm}$ 的透射光栅上，在屏上形成若干级彩色光谱。已知透镜焦距 $f=1.2\ \text{m}$。求：

（1）第二级光谱在屏上的线宽度；

（2）第二级与第三级光谱在屏上重叠的线宽度。

**解答**　（1）$19.7\ \text{cm}$；（2）$9\ \text{cm}$。

由光栅公式 $d\sin\theta=k\lambda$ 得第 $k$ 级衍射角

$$
\theta_k=\arcsin\frac{k\lambda}{d}
$$

可见光为连续光谱，其最短波长和最长波长分别为 $\lambda_{\min}=400\ \text{nm}$ 和 $\lambda_{\max}=760\ \text{nm}$，因此其第 $k$ 级光谱分布的角宽度为

$$
\Delta\theta_k=\theta_{k\max}-\theta_{k\min}
$$

第 $k$ 级光谱在焦平面上的线宽度为

$$
\Delta y_k=y_{k\max}-y_{k\min}=f\cdot\tan\theta_{k\max}-f\cdot\tan\theta_{k\min}
$$

式中，$\theta_{k\max}=\arcsin\dfrac{k\lambda_{\max}}{d}$，$\theta_{k\min}=\arcsin\dfrac{k\lambda_{\min}}{d}$ 分别为同一级光谱中最长和最短波长的衍射角。

（1）令 $k=2$，即可由上式算出第二级谱线宽度

$$
\Delta y_2=f(\tan\theta_{2\max}-\tan\theta_{2\min})=1.2\times(0.333-0.169)=0.197\ \text{m}=19.7\ \text{cm}
$$

（2）当第三级光谱最短波长的衍射角 $\theta_{3\min}$ 小于第二级光谱最长波长的衍射角 $\theta_{2\max}$ 时，将发生第二级与第三级光谱的重叠。其重叠的线宽度为

$$
\Delta L=f(\tan\theta_{2\max}-\tan\theta_{3\min})
$$

令 $k=3$，可解得 $\tan\theta_{3\min}=0.258$，所以

$$
\Delta L=f(\tan\theta_{2\max}-\tan\theta_{3\min})=1.2\times(0.333-0.258)=0.09\ \text{m}=9\ \text{cm}
$$

计算提示：令 $A=\dfrac{k\lambda_{\max}}{d}$，$B=\dfrac{k\lambda_{\min}}{d}$，则 $\theta_{k\max}=\arcsin A$，$\theta_{k\min}=\arcsin B$。再利用关系

$$
\arcsin x=\arctan\frac{x}{\sqrt{1-x^2}},\qquad \tan(\arctan x)=x
$$

可得

$$
\tan\theta_{k\max}=\frac{A}{\sqrt{1-A^2}}=\frac{1}{\sqrt{\frac{1}{A^2}-1}},\qquad \tan\theta_{k\min}=\frac{B}{\sqrt{1-B^2}}=\frac{1}{\sqrt{\frac{1}{B^2}-1}}
$$

![光栅光谱重叠图：屏幕位置 y 轴从 0 到 0.6 m，上方色带为第二级光谱，覆盖 y≈0.20–0.40 m，宽度标注 19.7 cm；下方色带为第三级光谱，覆盖 y≈0.31–0.65 m；两条色带在 0.31–0.40 m 交叠，金色虚线框标出重叠宽度 9.0 cm；颜色由紫端 400 nm 渐变到红端 760 nm](/images/basic-physics/hw09-spectral-overlap.svg)

*图：沿屏幕位置轴比较两条色带，第三级紫端先于第二级红端出现。虚线框内是两级的重叠部分，宽度约为 $9\,\mathrm{cm}$。*

### 题目 15 · 计算题 5

<!-- homework-topic: 分辨双星所需望远镜物镜的最小口径 -->

已知天空中两颗星相对于一望远镜的角距离为 $4.84\times10^{-6}\ \text{rad}$，它们发出的光波波长为 $550\ \text{nm}$。问望远镜物镜的口径至少要多大，才能分辨出这两颗星？

**解答**　$0.139\ \text{m}$。

由最小分辨角公式

$$
\theta_1=1.22\times\frac{\lambda}{D}
$$

得

$$
D=1.22\times\frac{\lambda}{\theta_1}=\frac{1.22\times550\times10^{-9}}{4.84\times10^{-6}}=0.139\ \text{m}
$$

> **理解关键**　先把双星间距和观测距离换成张角，再用圆孔的瑞利判据求最小口径。角度进入小角近似时要用弧度。

## 总结

1. 单缝决定衍射包络，光栅周期决定主极大的位置。两者在同一方向给出暗纹和主极大时会发生缺级。
2. 比较分辨能力时先统一成角尺度，再根据孔径形状选择判据。晶体衍射要另行确认掠射角和级次。
