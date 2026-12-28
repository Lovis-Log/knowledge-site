---
slug: "homework-08"
title: "第 8 次作业（光的干涉）"
summary: "光的干涉原题与解答。"
updatedAt: "2026-12-28"
content_type: "reference"
group: "homework"
displayNumber: "08"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "8 光的干涉习题 (1).pdf", "url": "https://drive.google.com/file/d/1MJ0crkX-0Bg9CF2JmqUedipp5-SWaP_E/view?usp=drivesdk"}, {"kind": "article", "title": "8 光的干涉习题详解.pdf", "url": "https://drive.google.com/file/d/1JtDMjiA3EbHC2KqUbMlyBapIgM1N-hga/view?usp=drivesdk"}]
---

原卷选择题第 5 题是肥皂膜题。详解中同号的空气劈尖题另列在篇末，填空题第 4 题的图 b 也已据详解补齐。

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 双缝间距匀速增大时屏上某点每秒扫过的亮纹数 -->

如图所示，在杨氏双缝干涉实验中，设屏到双缝的距离 $D=2.0\ \text{m}$，用波长 $\lambda=500\ \text{nm}$ 的单色光垂直入射，若双缝间距 $d$ 以 $0.2\ \text{mm}\cdot\text{s}^{-1}$ 的速率对称地增大（但仍满足 $d\ll D$），则在屏上距中心点 $x=5\ \text{cm}$ 处，每秒钟扫过的干涉亮纹的条数为［ ］

![双缝、屏与 x 的几何关系](/course-materials/campus-basic-physics/figures/38-01.webp)

（A）1 条；（B）2 条；（C）5 条；（D）10 条。

**解答**　D

缝间距为 $d$ 时，双缝至屏上 $x$ 处的光程差为 $\delta=\dfrac{d}{D}x$。所以当 $d$ 增大时，光程差改变，引起干涉条纹移动。若干涉条纹移动 $N$ 条，则对应的光程差改变为 $\Delta\delta=\delta'-\delta=N\lambda$。依题意，经 $1\ \text{s}$，光程差的改变量为

$$
\Delta\delta=\frac{(d+0.2\times10^{-3})x-xd}{D}=\frac{0.2\times10^{-3}\times0.05}{2.0}\ \text{m}=5\times10^{-6}\ \text{m}=N\lambda
$$

由此可解出 $N=10$。选 D。

> **补充说明**：“对称增大”表示每条缝各移动 $0.1\ \text{mm/s}$，公式中代入的是两缝间距的变化率 $0.2\ \text{mm/s}$。

> **易错点**　两条缝对称分开时，缝距的变化率是两条缝各自移动速率之和。先算缝距变化，再算固定位置每秒跨过的级次。

### 题目 2 · 选择题 2

<!-- homework-topic: 光源下移后中央明纹的移动方向与条纹间距 -->

在双缝干涉实验中，若单色光源 $S$ 到两缝 $S_1$、$S_2$ 距离相等，则观察屏上中央明纹中心位于图中 $O$ 处，现将光源 $S$ 向下移动到示意图中的 $S'$ 位置，则［ ］

![光源 S 下移至 S'，S1、S2 与屏上 O](/course-materials/campus-basic-physics/figures/38-02.webp)

（A）中央明条纹向下移动，且条纹间距不变；

（B）中央明条纹向上移动，且条纹间距增大；

（C）中央明条纹向下移动，且条纹间距增大；

（D）中央明条纹向上移动，且条纹间距不变。

**解答**　D

条纹间距与参数 $d$、$D$ 和 $\lambda$ 有关，而与光源的竖直位置无关。但光源下移时，在原 $O$ 点处两光程差不再为 $0$，而且光程差为 $0$ 处必在 $O$ 点上方，即中央明纹向上移动。选 D。

> **补充说明**：中央明纹是总光程 $\overline{SS_1}+\overline{S_1P}=\overline{SS_2}+\overline{S_2P}$ 相等的点。$S$ 下移到 $S'$ 后离下缝 $S_2$ 更近（$\overline{S'S_2}<\overline{S'S_1}$），要维持总光程相等就需 $\overline{S_2P}>\overline{S_1P}$，即 $P$ 在中心上方；条纹间距 $\Delta x=\dfrac{D\lambda}{d}$ 不变。

> **理解关键**　中央明纹处两条完整光路的光程相等。移动光源会改变到双缝之前的光程差，因此整组条纹平移。

### 题目 3 · 选择题 3

<!-- homework-topic: $n_1>n_2>n_3$ 时薄膜两束反射光的相位差 -->

如图所示，波长为 $\lambda$ 的平行单色光垂直入射在折射率为 $n_2$ 的薄膜上，经上下两个表面反射的两束光发生干涉。若薄膜厚度为 $e$，而且 $n_1>n_2>n_3$，则两束反射光在相遇点的相位差为［ ］

![三层介质 n1 / n2 / n3，膜厚 e](/course-materials/campus-basic-physics/figures/38-03.png)

（A）$\dfrac{4\pi n_2e}{\lambda}$；（B）$\dfrac{2\pi n_2e}{\lambda}$；（C）$\pi+\dfrac{4\pi n_2e}{\lambda}$；（D）$-\pi+\dfrac{4\pi n_2e}{\lambda}$。

**解答**　A

两束光均从折射率较高的介质向折射率较低的介质反射，均无半波损失。垂直入射时，反射光的光程差为

$$
\delta=2n_2e,\qquad \Delta\varphi=\frac{2\pi}{\lambda}\delta=\frac{4\pi n_2e}{\lambda}
$$

选 A。

> **补充说明**：$n_1>n_2>n_3$，上下两个界面都是由光密介质射向光疏介质，两次反射均无半波损失，故无附加相位差。

> **易错点**　逐个界面比较入射侧和透射侧的折射率。两次反射若都没有半波损失，就不能额外加半个波长。

### 题目 4 · 选择题 4

<!-- homework-topic: 增透膜的最小厚度 -->

借助于玻璃表面上所涂的折射率为 $n=1.38$ 的 MgF$_2$ 透明薄膜，可以减少折射率为 $1.60$ 的玻璃表面的反射。若波长为 $500\ \text{nm}$ 的单色光垂直入射时，为了实现最小的反射，试问此透明薄膜的厚度至少为多少 nm？［ ］

（A）5；（B）30；（C）90.6；（D）250；（E）1050。

**解答**　C

两个界面都是从折射率较低的介质向折射率较高的介质反射，两次半波损失相互抵消。垂直入射时，反射光的光程差为

$$
\delta=2ne
$$

反射相消条件：$\delta=2ne=(2k+1)\dfrac{\lambda}{2}$，$k=0,1,2,\cdots$，由此得

$$
e=(2k+1)\frac{\lambda}{4n}
$$

令 $k=0$，得所求薄膜的最小厚度为

$$
e=\frac{\lambda}{4n}=\frac{500}{4\times1.38}=90.6\ \text{nm}
$$

选 C。

> **补充说明**：空气 $n_0=1$、膜 $n=1.38$、玻璃 $n_g=1.60$，两次反射都是光疏到光密，各产生 $\pi$ 的相移并相互抵消，净附加光程差为零。

### 题目 5 · 选择题 5

<!-- homework-topic: 竖直肥皂膜彩色干涉条纹的移动与间距变化 -->

用白光照射由竖直放置的铅丝围成的薄肥皂水膜时，将观察到彩色干涉条纹，其干涉条纹的特点是

（A）具有一定间距的稳定条纹；

（B）条纹下移，其间距越来越大；

（C）条纹下移，其间距不变；

（D）条纹上移，其间距越来越大；

（E）条纹上移，其间距不变。

**解答**　B

排液使皂膜上薄下厚。两束反射光只有一束发生半波损失。对给定波长，亮纹满足 $2nd+\dfrac{\lambda}{2}=k\lambda$，故 $d_k=(2k-1)\dfrac{\lambda}{4n}$，其中 $k=1,2,\ldots$。同一级亮纹对应的厚度固定。膜逐渐变薄，原来的厚度要到更低的位置才能找到，所以条纹下移。

在劈尖近似下，相邻亮纹的厚度差为 $\dfrac{\lambda}{2n}$。排液使楔角 $\theta$ 变小，相邻条纹的间距为

$$
l\approx\frac{\lambda}{2n\theta}\propto\frac{1}{\theta}
$$

因此，随着 $\theta$ 减小条纹间距越来越大。选 B。

![竖直肥皂膜条纹变化图：左侧剖面显示薄膜上端薄、下端厚，楔角 θ，绿色箭头表示重力排液使膜变薄；右侧上下两幅条纹正视：早期条纹间距小，后期条纹间距变大，红色标记的同一条纹在后期向下移动](/images/basic-physics/hw08-soap-film-drainage.svg)

*图：沿膜向下找同一级条纹。排液使膜变薄，楔角 $\theta$ 减小，同一级条纹下移。相邻条纹的厚度差仍是 $\dfrac{\lambda}{2n}$，间距增大。*

> **理解关键**　先找同一干涉级次对应的膜厚，再沿膜面追踪这个厚度的位置。条纹是否变密取决于膜厚沿竖直方向的变化率。

## 二、填空题

### 题目 6 · 填空题 1

<!-- homework-topic: 双缝间距改变后的比值及插入薄片后中心处的条纹级次 -->

双缝干涉实验中，若双缝间距由 $d$ 变为 $d'$，使屏上原第十级明纹中心变为第五级明纹中心，则 $d':d=$ ______；若在其中一缝后加一透明媒质薄片，使原光线的光程增加 $2.5\lambda$，则此时屏中心处为第 ______ 级 ______ 纹。

**解答**　$1:2$；第 2 级暗纹。

（1）双缝干涉亮纹位置 $x=\pm k\dfrac{D}{d}\lambda$，$x'=\pm k'\dfrac{D}{d'}\lambda$，据题意，$k=2k'$，$x=x'$。由此得出：

$$
d':d=1:2
$$

（2）依题意，此时整个条纹平移，屏中心处光程不再为零，而为 $2.5\lambda$，即中心处满足 $\delta=5\cdot\dfrac{\lambda}{2}=(2\times2+1)\dfrac{\lambda}{2}$，干涉相消。与暗纹公式对照知，$k=2$，即中心处为第 2 级暗纹。

### 题目 7 · 填空题 2

<!-- homework-topic: 牛顿环第 4 级暗纹对应的空气膜厚度 -->

用 $\lambda=600\ \text{nm}$ 的单色光垂直照射牛顿环装置时，第 4 级暗纹对应的空气膜厚度为 ______ $\mu\text{m}$。

**解答**　$1.2\ \mu\text{m}$。

牛顿环暗纹对应厚度为 $2d=k\lambda$。代入上述数据得出，$d=2\lambda=1200\ \text{nm}=1.2\ \mu\text{m}$。

> **补充说明**：空气膜下表面反射有半波损失，暗环条件 $2d+\dfrac{\lambda}{2}=\left(k+\dfrac12\right)\lambda$ 化为 $2d=k\lambda$；中心暗斑对应 $k=0$，第 4 级暗纹取 $k=4$，故 $d=\dfrac{4\lambda}{2}=2\lambda$。

### 题目 8 · 填空题 3

<!-- homework-topic: 充液后第十个亮环直径变化求液体折射率 -->

当牛顿环干涉装置中的透镜与玻璃之间的空间充以某种液体时，第十个亮纹的直径由 $1.4\times10^{-2}\ \text{m}$ 变为 $1.27\times10^{-2}\ \text{m}$，则这种液体的折射率 $n=$ ______。

**解答**　$1.22$。

当牛顿环干涉装置中的透镜与玻璃之间为空气时，其第 $k$ 级亮纹的直径为

$$
d_k=2\sqrt{\left(k-\frac12\right)R\lambda}
$$

而当透镜和玻璃间充以折射率为 $n$ 的液体时，其第 $k$ 级亮纹的直径为

$$
d_{kn}=2\sqrt{\left(k-\frac12\right)R\lambda_n}=2\sqrt{\left(k-\frac12\right)R\frac{\lambda}{n}}
$$

两式联立解得

$$
n=\left(\frac{d_k}{d_{kn}}\right)^2=\left(\frac{1.4}{1.27}\right)^2=1.22
$$

> **理解关键**　同一级牛顿环的半径平方与膜内波长成正比。充液后比较直径时要取平方比。

### 题目 9 · 填空题 4

<!-- homework-topic: 三滚珠检验工件时等厚条纹的判读与直径差 -->

利用光的干涉可以检验工件质量。将三个直径相近的滚珠放在两块平玻璃之间，用单色平行光垂直照射，观察到等厚干涉条纹如图 a 所示。问：

（1）滚珠 ______（A，B，C）的直径介于三者中的最大与最小之间。

（2）若用手轻压 A 侧（如图 b 所示），发现条纹变密，则可以判断 A 球直径 ______（最大，最小）。

（3）若用单色光波长 $\lambda$ 表示三个滚珠的直径之差，则 $\lvert d_A-d_B\rvert=$ ______；$\lvert d_B-d_C\rvert=$ ______；$\lvert d_A-d_C\rvert=$ ______。

![图 a：三滚珠 C、A、B 支撑下的竖直等厚条纹](/course-materials/campus-basic-physics/figures/38-04.webp)

![图 b：三个滚珠 C、B、A 置于两平板间，箭头向下压在 A 球上方的板上](/course-materials/campus-basic-physics/figures/answer08-01.webp)

**解答**　（1）B；（2）最小；（3）$\lambda$；$\dfrac{\lambda}{2}$；$\dfrac{3\lambda}{2}$。

（1）由于三个滚珠直径不等，使上、下两平板玻璃间形成一空气劈尖，因而可观察到等厚干涉条纹。从图 a 中干涉条纹的方向及三个滚珠的相对位置可知滚珠 B 的直径介于最大与最小之间。

（2）条纹间距

$$
l=\frac{\lambda}{2\sin\theta}\approx\frac{\lambda}{2\theta}
$$

所以，当劈尖角 $\theta$ 减小时，条纹变疏，反之，条纹变密。因用手轻压 A 侧时，观察到条纹变密，说明此时 $\theta$ 角增大，因此劈尖角应在 A 侧，即 A 球直径最小。

（3）由于相邻两干涉条纹对应的空气膜厚度差为 $d_{k+1}-d_k=\dfrac{\lambda}{2}$，由图 a 可知：

$$
d_A-d_B=2\times\frac{\lambda}{2}=\lambda,\qquad d_B-d_C=1\times\frac{\lambda}{2}=\frac{\lambda}{2},\qquad d_A-d_C=3\times\frac{\lambda}{2}=\frac{3}{2}\lambda
$$

### 题目 10 · 填空题 5

<!-- homework-topic: 迈克尔逊干涉仪的条纹数、镜移距离与玻璃片厚度 -->

迈克尔逊干涉仪放在空气中，入射单色光波长 $\lambda=0.5\ \mu\text{m}$。

（1）若虚平板间距 $d=1.0\ \text{mm}$，则视场中观察到的干涉明纹有 ______ 条；

（2）若虚平板间距增加 $\Delta d$（即可动镜移动距离 $\Delta d$），在视场中观察到有 2000 条条纹移动，则 $\Delta d=$ ______（mm）；

（3）若在一光路插入折射率为 $1.5$ 的玻璃片，在视场中观察到有 100 条条纹移动，则玻璃片的厚度 $e=$ ______（m）。

**解答**　（1）$4000$ 条；（2）$0.5\ \text{mm}$；（3）$5\times10^{-5}\ \text{m}$。

（1）两相干光的光程差为 $\delta=2nd=2d$。根据明纹条件 $\delta=k\lambda$ 有

$$
k=\frac{2d}{\lambda}=\frac{2\times1.0\ \text{mm}}{0.5\times10^{-3}\ \text{mm}}=4000\ \text{条}
$$

（2）根据迈克尔逊干涉仪的工作原理，视场中每移过一条明纹，则可动镜平移了 $\dfrac{\lambda}{2}$ 的距离，现视场中移过 2000 条明纹，则有

$$
\Delta d=2000\times\frac{\lambda}{2}=0.5\ \text{mm}
$$

（3）在某一光路插入玻璃片后，两相干光的光程差变为 $2(n-1)e$，视场中有 $N=100$ 条明纹移过，则有

$$
2(n-1)e=N\lambda
$$

所以

$$
e=\frac{N\lambda}{2(n-1)}=\frac{100\times5\times10^{-7}}{2(1.5-1)}=5\times10^{-5}\ \text{m}
$$

> **易错点**　迈克尔逊干涉仪的光要往返一次，镜面移动一段距离，对应光程改变两倍距离。

## 三、计算题

### 题目 11 · 计算题 1

<!-- homework-topic: 云母片盖住一缝后零级明纹移至第七级处求片厚 -->

用很薄的云母片（$n=1.58$）覆盖在双缝实验中的一条缝上，这时屏幕上的零级明条纹移到原来的第七级明条纹的位置上。如果入射光波长为 $550\ \text{nm}$，试问此云母片的厚度为多少？

![双缝 S1、S2 与屏上 P、O](/course-materials/campus-basic-physics/figures/38-05.png)

**解答**　$6.64\times10^{-6}\ \text{m}$（$6.64\ \mu\text{m}$）。

设云母片的厚度为 $l$。有云母时，两光的光程差为

$$
\delta=\frac{xd}{D}-(n-1)l
$$

$x=0$ 处的光程差为 $\delta=(n-1)l$。$x=0$ 处为 $k=7$ 级明纹时

$$
\delta=(n-1)l=k\lambda,\qquad l=k\frac{\lambda}{n-1}=7\times\frac{550\times10^{-9}}{1.58-1}=6.64\times10^{-6}\ \text{m}
$$

### 题目 12 · 计算题 2

<!-- homework-topic: 双缝条纹角距离与波长、介质折射率的关系 -->

在双缝干涉实验装置中，屏幕到双缝的距离 $D$ 远大于双缝之间的距离 $d$，对于钠黄光（$\lambda=589.3\ \text{nm}$），产生的干涉条纹，相邻两明条纹的角距离（即相邻两明条纹对双缝处的张角）为 $0.20^\circ$。

（1）对于什么波长的光，这个双缝装置所得相邻两条纹的角距离比用钠黄光测得的角距离大 10%？

（2）假想将此装置浸入水中（水的折射率 $n=1.33$），用钠黄光垂直照射时，相邻两明条纹的角距离有多大？

**解答**　（1）$648.2\ \text{nm}$；（2）$0.15^\circ$。

（1）

$$
\Delta\theta=\frac{\Delta x}{D}=\frac{\frac{D\lambda}{d}}{D}=\frac{\lambda}{d}
$$

$$
\frac{\Delta\theta'}{\Delta\theta}=\frac{\lambda'}{\lambda}=1+10\%,\qquad \lambda'=(1+10\%)\lambda=589.3\times1.1=648.2\ \text{nm}
$$

（2）

$$
\frac{\Delta\theta'}{\Delta\theta}=\frac{\lambda'}{\lambda}=\frac{1}{n},\qquad \Delta\theta'=\frac{\Delta\theta}{n}=\frac{0.20^\circ}{1.33}\approx0.15^\circ
$$

### 题目 13 · 计算题 3

<!-- homework-topic: 白光照射薄膜时反射光中加强的可见光波长 -->

如图所示，用白光垂直照射折射率 $n_2=1.4$ 的薄膜。（1）若薄膜的厚度为 $350\ \text{nm}$，且 $n_1>n_2$，$n_2<n_3$，问在反射光中哪些波长的可见光得到加强？（2）若薄膜厚度为 $400\ \text{nm}$，且 $n_1>n_2>n_3$，则在反射光中又有哪些波长的可见光得到加强？

![薄膜 n2，厚 d，上下介质 n1、n3](/course-materials/campus-basic-physics/figures/38-06.webp)

**解答**　（1）$653.3\ \text{nm}$；（2）$560\ \text{nm}$。

（1）依题意，此时在第一个界面的反射光无半波损失，而在第二个界面的反射光存在半波损失。所以，从薄膜上下表面反射的两光之间的光程差为

$$
\delta=2nd+\frac{\lambda}{2}
$$

若某波长的光在反射中加强，该波长应满足

$$
2nd+\frac{\lambda}{2}=k\lambda,\qquad k=1,2,3,\cdots
$$

解得

$$
\lambda=\frac{4nd}{2k-1}=\frac{4\times1.4\times350}{2k-1}=\frac{1960}{2k-1}\ \text{nm}
$$

在可见光范围内，只有 $k=2$ 符合，相应波长为

$$
\lambda=\frac{1960}{2\times2-1}=653.3\ \text{nm}
$$

为红光。

（2）此时光在第一和第二个界面反射时均无半波损失。所以，从薄膜上下表面反射的两光之间的光程差为

$$
\delta=2nd
$$

干涉相长的条件为

$$
2nd=k\lambda,\qquad k=1,2,3,\cdots
$$

即 $\lambda=\dfrac{2nd}{k}=\dfrac{1120}{k}\ \text{nm}$。在可见光范围内，可取 $k=2$，相应波长为

$$
\lambda=\frac{1120}{2}=560\ \text{nm}
$$

### 题目 14 · 计算题 4

<!-- homework-topic: 由相消与加强波长求液膜厚度 -->

玻璃表面附有一层厚度均匀的液体薄膜，垂直入射的连续光谱（波长范围在可见光及其附近）从薄膜反射。观察到可见光区波长为 $600\ \text{nm}$ 的红光有一干涉相消，而波长为 $375\ \text{nm}$ 的近紫外光有一干涉极大。设薄膜的折射率为 $1.33$，玻璃的折射率为 $1.50$，求薄膜的厚度。

**解答**　$d\approx564\ \mathrm{nm}$。

由于光在液体薄膜上下界面反射时都有半波损失，所以从薄膜上下两表面反射的两光间的光程差为

$$
\delta=2nd
$$

当 $\lambda_1=600\ \text{nm}$，干涉相消，所以

$$
2nd=(2k+1)\frac{\lambda_1}{2}
$$

当 $\lambda_2=375\ \text{nm}$，干涉极大，所以

$$
2nd=k'\lambda_2
$$

式中，$n$ 为液体膜的折射率。联立以上两式得

$$
(2k+1)\frac{\lambda_1}{2}=k'\lambda_2
$$

即

$$
\frac{2k+1}{2}\times600=k'\times375
$$

$$
k'=\frac{4}{5}(2k+1)
$$

$k$、$k'$ 必须为整数。令 $k=2,7,12,\cdots$，得 $k'=4,12,20,\cdots$。取 $k=2$ 得

$$
d=\frac{k'\lambda_2}{2n}=\frac{4\times375}{2\times1.33}\ \mathrm{nm}\approx564\ \mathrm{nm}.
$$

而当 $k=7,12,\cdots$ 时，薄膜厚度太大，干涉现象消失。

> **补充说明**：详解上式 $d=\dfrac{4\times375}{2\times1.33}$ 的正确数值为 $563.9\ \text{nm}\approx564\ \text{nm}$（即 $5.64\times10^{-7}\ \text{m}$），“546 nm”系算术笔误（与下一题答案相同）。按题设计算，满足条件的最小厚度为 $5.64\times10^{-7}\ \text{m}$；由 $k=2+5q$、$k'=4+8q$（$q=0,1,2,\cdots$）可知厚度不唯一，$e=(2q+1)\times5.64\times10^{-7}\ \text{m}$，更高阶条纹能否观察到还取决于光源的相干长度。

### 题目 15 · 计算题 5

<!-- homework-topic: 用牛顿环第一、四暗环间距测未知波长 -->

在利用牛顿环测未知单色光波长的实验中，当用已知波长为 $589.3\ \text{nm}$ 的钠黄光垂直照射时，测得第一和第四暗环的距离为 $4\times10^{-3}\ \text{m}$；而当用未知单色光垂直照射时，测得第一和第四暗环的距离为 $3.85\times10^{-3}\ \text{m}$，求未知单色光的波长。

**解答**　$546\ \text{nm}$。

由牛顿环干涉条纹的暗环半径公式 $r=\sqrt{kR\lambda}$，可知第一暗环半径和第四暗环半径分别为

$$
r_1=\sqrt{R\lambda},\qquad r_4=\sqrt{4R\lambda}=2\sqrt{R\lambda}
$$

其间距

$$
\Delta=r_4-r_1=\sqrt{R\lambda}
$$

所以

$$
\frac{\lambda_2}{\lambda_1}=\left(\frac{\Delta_2}{\Delta_1}\right)^2
$$

已知 $\lambda_1=589.3\ \text{nm}$ 时，$\Delta_1=4\times10^{-3}\ \text{m}$，$\Delta_2=3.85\times10^{-3}\ \text{m}$，则未知波长

$$
\lambda_2=\left(\frac{\Delta_2}{\Delta_1}\right)^2\lambda_1=\left(\frac{3.85\times10^{-3}}{4\times10^{-3}}\right)^2\times589.3=546\ \text{nm}
$$

> **易错点**　用两个暗环的半径平方作差，可以消去接触处残留的共同膜厚。若用直径代替半径，平方后还要计入因子 $4$。

## 四、详解附题

### 题目 16 · 详解选择题 5

<!-- homework-topic: 用空气劈尖的等厚条纹判断工件表面缺陷 -->

如图 a 所示，光学平板玻璃 $A$ 与待测工件 $B$ 之间形成空气劈尖。用波长 $\lambda=500\,\mathrm{nm}$（$1\,\mathrm{nm}=10^{-9}\,\mathrm m$）的单色光垂直照射，看到的反射光干涉条纹如图 b 所示。有些条纹弯曲部分的顶点恰好与其右边条纹的直线部分的连线相切，则工件的上表面缺陷是［　］

![空气劈尖向右变厚，干涉条纹局部向右弯曲一个条纹间距](/course-materials/campus-basic-physics/figures/answer08-02.webp)

（A）凸起，最大高度为 $500\,\mathrm{nm}$。

（B）凸起，最大高度为 $250\,\mathrm{nm}$。

（C）凹槽，最大深度为 $500\,\mathrm{nm}$。

（D）凹槽，最大深度为 $250\,\mathrm{nm}$。

**解答**　B

> **补充解答**
>
> 同一条纹对应同一空气层厚度。劈尖向右变厚，条纹却要向右移才能恢复原来的厚度，说明工件局部凸起，使空气层变薄。最大偏移恰为一个条纹间距，对应往返光程差改变一个波长，故 $2h=\lambda$，即 $h=250\,\mathrm{nm}$。

## 总结

1. 计算干涉先列各段光程，再单独比较反射相变。只有相对相位影响明暗。
2. 条纹移动看固定点的级次变化，条纹间距看光程差随位置的变化率。用牛顿环反推参数时优先取同类条纹的平方差。
