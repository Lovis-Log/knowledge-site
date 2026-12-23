---
slug: "homework-12"
title: "第 12 次作业（热力学第一定律）"
summary: "15 道热力学第一定律原题与补充解答，涵盖等容、等压、等温与绝热过程、卡诺循环、循环效率与制冷机。"
updatedAt: "2026-12-23"
content_type: "reference"
group: "homework"
displayNumber: "12"
tags: ["基础物理"]
sources: [{"kind": "article", "title": "12 热力学第一定律习题.pdf", "url": "https://drive.google.com/file/d/1BNRTzZJnP2x5rEZWrTGZsWM3kyivfOT5/view?usp=drivesdk"}]
---

原卷只在计算题第 1 题附有参考答案，以下各题另附补充解答。

---

## 一、选择题

### 题目 1 · 选择题 1

<!-- homework-topic: 双原子理想气体等压膨胀的功与吸热之比 -->

双原子理想气体，做等压膨胀，若气体膨胀过程从热源吸收热量 $700\ \mathrm{J}$，则该气体对外做功为［　］

（A）$350\ \mathrm{J}$；（B）$300\ \mathrm{J}$；（C）$250\ \mathrm{J}$；（D）$200\ \mathrm{J}$。

> **补充解答**　D。
>
> 刚性双原子理想气体自由度 $i=5$，定容摩尔热容 $C_{V,m}=\dfrac{5}{2}R$，定压摩尔热容 $C_{p,m}=\dfrac{7}{2}R$。等压过程中气体吸热
>
> $$
> Q=\nu C_{p,m}\Delta T=\frac{7}{2}\nu R\Delta T
> $$
>
> 对外做功
>
> $$
> A=p\Delta V=\nu R\Delta T
> $$
>
> 两式相比，$\nu R\Delta T$ 被约去：
>
> $$
> \frac{A}{Q}=\frac{\nu R\Delta T}{\frac{7}{2}\nu R\Delta T}=\frac{2}{7}
> $$
>
> 所以
>
> $$
> A=\frac{2}{7}Q=\frac{2}{7}\times700\ \mathrm{J}=200\ \mathrm{J}
> $$
>
> 也可直接用第一定律：等压过程中 $\Delta U=\nu C_{V,m}\Delta T=\dfrac{5}{2}A$，于是 $Q=\Delta U+A=\dfrac{5}{2}A+A=\dfrac{7}{2}A$，同样得 $A=\dfrac{2}{7}Q=200\ \mathrm{J}$。

> **易错点**　只有吸收的热量中有 $\dfrac{R}{C_{p,m}}=\dfrac{2}{7}$ 转化为对外做功，其余 $\dfrac{5}{7}$ 用于增加内能：$\Delta U=\dfrac{5}{2}A=500\ \mathrm{J}$。若误把双原子气体当作单原子气体（$C_{p,m}=\dfrac{5}{2}R$），会得到 $A=\dfrac{2}{5}Q=280\ \mathrm{J}$，不在选项中；若忘记等压过程 $\Delta U\neq0$ 而答 $A=Q$，也是常见错误。

### 题目 2 · 选择题 2

<!-- homework-topic: 同一初态等压、等温、绝热膨胀的吸热比较 -->

一定量理想气体，从同一初态出发，体积 $V_1$ 膨胀到 $V_2$，分别经历三种过程，（1）等压；（2）等温；（3）绝热。其中吸收热量最多的是［　］

（A）等压；（B）等温；（C）绝热；（D）无法判断。

![选择题 2 图：p–V 图中从同一点 (V₁, p₁) 出发到 V₂ 的三条过程线。最上方是水平等压线，中间是等温曲线，最陡、位于最下方的是绝热曲线。](/course-materials/campus-basic-physics/figures/thermo43-01.webp)

*图：同一初态膨胀到 $V_2$ 的三条路径：水平线为等压，中间曲线为等温，下方更陡的曲线为绝热。*

> **补充解答**　A。
>
> 记初态为 $(p_1,V_1)$，终态体积 $V_2=V_1x$（$x>1$）。三条路径的吸热分别计算。
>
> **等温过程**：理想气体温度不变，$\Delta U=0$，吸热全部用来对外做功。
>
> $$
> Q_T=A_T=\int_{V_1}^{V_2}p\,dV=\nu RT_1\ln\frac{V_2}{V_1}=p_1V_1\ln x
> $$
>
> **绝热过程**：与外界不交换热量，
>
> $$
> Q_{\text{绝}}=0
> $$
>
> **等压过程**：压强保持 $p_1$，终温 $T_2=\dfrac{p_1V_2}{\nu R}=xT_1>T_1$，内能增加；等压线下的面积 $p_1(V_2-V_1)$ 也大于等温曲线下的面积 $p_1V_1\ln x$（因为 $x-1>\ln x$）。用摩尔热容计算：
>
> $$
> Q_p=\nu C_{p,m}(T_2-T_1)=\frac{C_{p,m}}{R}p_1(V_2-V_1)=\frac{i+2}{2}p_1V_1(x-1)
> $$
>
> 其中 $\dfrac{C_{p,m}}{R}=\dfrac{i+2}{2}$（单原子为 $\dfrac{5}{2}$，双原子为 $\dfrac{7}{2}$，多原子为 $\dfrac{8}{2}$，都大于 $1$）。
>
> 比较三式：$x>1$ 时 $x-1>\ln x$，且 $\dfrac{i+2}{2}>1$，所以
>
> $$
> Q_p=\frac{i+2}{2}p_1V_1(x-1)>p_1V_1\ln x=Q_T>0=Q_{\text{绝}}
> $$
>
> 吸热最多的是等压过程，选 A。

![同一初态膨胀到 V₂ 的三条路径对比图：左图为 p–V 图，水平蓝线为等压、绿色曲线为等温、红色更陡曲线为绝热；右图列出三种过程吸热公式并用横向条形比较 x = 2、双原子气体时的数值 Q_p = 3.50 p₁V₁、Q_T = 0.69 p₁V₁、Q_绝 = 0，结论是等压吸热最多。](/images/basic-physics/thermo43-three-paths.svg)

*图：等压线既升到了更高的终温（$\Delta U>0$），线下面积又最大，所以等压过程吸热最多；等温吸热全部变成功，绝热不吸热。*

> **理解关键**　不要只盯“做功面积”：等压过程终温更高，内能也增加了，$\Delta U$ 与 $A$ 两项都大于等温过程对应的量；而绝热膨胀虽对外做功，却靠消耗自身内能，$Q=0$。

> **补充说明**（图中曲线为什么这样排列）　同一初态处，等温线斜率为 $\left(\dfrac{dp}{dV}\right)_T=-\dfrac{p}{V}$，绝热线斜率为 $\left(\dfrac{dp}{dV}\right)_Q=-\gamma\dfrac{p}{V}$。因 $\gamma>1$，绝热线更陡，膨胀时落在等温线下方，所以图中间是等温线、最下面是绝热线。

### 题目 3 · 选择题 3

<!-- homework-topic: 面积相等的两个卡诺循环比较效率与吸热 -->

某理想气体分别经历如图所示的两个卡诺循环，即 Ⅰ（$abcd$）和 Ⅱ（$a'b'c'd'$），且两条循环曲线所围面积相等。设循环 Ⅰ 的效率为 $\eta$，每次循环在高温热源处吸收的热量为 $Q$，循环 Ⅱ 的效率为 $\eta'$，每次循环在高温热源处吸收的热量为 $Q'$，则［　］

（A）$\eta<\eta'$，$Q<Q'$；（B）$\eta<\eta'$，$Q>Q'$；
（C）$\eta>\eta'$，$Q<Q'$；（D）$\eta>\eta'$，$Q>Q'$。

![选择题 3 图：P–V 图上的两个卡诺循环 Ⅰ（abcd）与 Ⅱ（a′b′c′d′）。循环 Ⅰ 较宽、较矮；循环 Ⅱ 较窄、较高，其高温等温线 a′b′ 位于 ab 上方，低温等温线 d′c′ 位于 dc 下方，两循环曲线互相交叠。](/course-materials/campus-basic-physics/figures/thermo43-02.webp)

*图：两个卡诺循环叠画在同一 $P$–$V$ 图上。浅而缓的曲线是等温线，较陡的是绝热线；循环 Ⅱ 的高温等温线在循环 Ⅰ 上方，低温等温线在循环 Ⅰ 下方。*

> **补充解答**　B。
>
> **（1）从图上读出高、低温热源的温度高低。** 卡诺循环由两条等温线和两条绝热线组成。在 $p$–$V$ 图上，理想气体的等温线为 $pV=\nu RT$，离原点越远（越靠右上）的等温线温度越高；绝热线 $pV^\gamma=\text{常量}$ 比等温线更陡。由题图：
>
> - 循环 Ⅱ 的高温等温线 $a'b'$ 在循环 Ⅰ 的高温等温线 $ab$ 的上方，所以 $T_1'>T_1$；
> - 循环 Ⅱ 的低温等温线 $d'c'$ 在循环 Ⅰ 的低温等温线 $dc$ 的下方，所以 $T_2'<T_2$。
>
> **（2）比较效率。** 卡诺循环的效率只由两个热源的温度决定：
>
> $$
> \eta=1-\frac{T_2}{T_1},\qquad \eta'=1-\frac{T_2'}{T_1'}
> $$
>
> 由于 $T_1'>T_1$ 且 $T_2'<T_2$，有 $\dfrac{T_2'}{T_1'}<\dfrac{T_2}{T_1}$，从而
>
> $$
> \eta'=1-\frac{T_2'}{T_1'}>1-\frac{T_2}{T_1}=\eta
> $$
>
> **（3）比较吸热量。** 两循环曲线所围面积相等，意味着每个循环对外做的净功（等于循环净吸热）$A$ 相等。对热机 $A=\eta Q$，所以
>
> $$
> A=\eta Q=\eta'Q'\quad\Longrightarrow\quad Q=\frac{A}{\eta},\quad Q'=\frac{A}{\eta'}
> $$
>
> 因为 $\eta'>\eta$，分母大的反而小：
>
> $$
> \eta'>\eta\quad\Longrightarrow\quad Q=\frac{A}{\eta}>\frac{A}{\eta'}=Q'
> $$
>
> 即 $\eta<\eta'$、$Q>Q'$，选 B。

![两个卡诺循环效率与吸热比较图：左图示意循环 Ⅰ（蓝色，较宽较矮）与循环 Ⅱ（红色，较高较窄），并标出高温等温线 T₁、T₁′ 与低温等温线 T₂、T₂′；右图温度轴显示 T₂′ < T₂ < T₁ < T₁′，推出 η′ > η，再由等面积 A = ηQ = η′Q′ 得 Q > Q′。](/images/basic-physics/thermo43-carnot-two-cycles.svg)

*图：循环 Ⅱ 高温更高、低温更低，所以效率更高；两循环净功（面积）相等时，效率高的循环从高温热源吸收的热量反而更少。*

> **理解关键**　把“面积相等”翻译成“净功 $A$ 相等”，把“效率”翻译成高、低温热源的温度比：卡诺效率只取决于 $\dfrac{T_2}{T_1}$，与工作物质和吸热量无关。循环 Ⅱ 的温差比更大，效率更高；要围出同样面积，它每次只需从高温热源取更少的热量。

> **易错点**　（1）图中两个循环互相交叠，不要凭“面积大小”或“形状”猜效率，要认准哪两条浅曲线是高温等温线、哪两条是低温等温线；（2）等面积给出 $A=\eta Q$ 相等，故 $Q$ 与 $\eta$ 成反比，而不是与 $\eta$ 成正比；（3）卡诺循环效率 $\eta=1-\dfrac{T_2}{T_1}$ 中是热力学温度之比。

### 题目 4 · 选择题 4

<!-- homework-topic: 共用绝热线时卡诺循环净功与温差成正比 -->

一个可逆卡诺循环，当高温热源温度为 $127\ ^\circ\mathrm{C}$，低温热源温度为 $27\ ^\circ\mathrm{C}$ 时，对外做净功 $8000\ \mathrm{J}$，今维持低温热源温度不变，使循环对外做功 $10000\ \mathrm{J}$，若两卡诺循环都在两个相同的绝热线间工作，则第二个循环的高温热源的温度为［　］

（A）$127\ \mathrm{K}$；（B）$300\ \mathrm{K}$；（C）$425\ \mathrm{K}$；（D）无法判断。

> **补充解答**　C。
>
> 先把摄氏温度换成热力学温度：
>
> $$
> T_1=127+273=400\ \mathrm{K},\qquad T_2=27+273=300\ \mathrm{K}
> $$
>
> 设卡诺循环的高温等温线温度为 $T_1$、低温等温线温度为 $T_2$，工作在两条固定绝热线之间。沿绝热线 $TV^{\gamma-1}=\text{常量}$，设绝热线 1 与两条等温线交点的体积为 $V_a$（对应 $T_1$）、$V_d$（对应 $T_2$），绝热线 2 与两条等温线交点的体积为 $V_b$（对应 $T_1$）、$V_c$（对应 $T_2$），则
>
> $$
> T_1V_a^{\gamma-1}=T_2V_d^{\gamma-1},\qquad T_1V_b^{\gamma-1}=T_2V_c^{\gamma-1}
> $$
>
> 两式相除得 $\dfrac{V_b}{V_a}=\dfrac{V_c}{V_d}=r$，即高温、低温等温过程对应的体积比相同。于是
>
> $$
> Q_1=\nu RT_1\ln r,\qquad Q_2=\nu RT_2\ln r
> $$
>
> $$
> W=Q_1-Q_2=\nu R(T_1-T_2)\ln r
> $$
>
> 两条绝热线相同、物质的量不变时，$\nu$ 与 $r$ 都不变，所以净功与高、低温热源的温度差成正比：
>
> $$
> W\propto(T_1-T_2)
> $$
>
> 对第一个循环，$W_1=8000\ \mathrm{J}$，$T_1-T_2=400-300=100\ \mathrm{K}$，得比例系数
>
> $$
> k=\frac{W_1}{T_1-T_2}=\frac{8000}{100}=80\ \mathrm{J/K}
> $$
>
> 第二个循环 $T_2=300\ \mathrm{K}$ 不变，$W_2=10000\ \mathrm{J}$：
>
> $$
> T_1'-T_2=\frac{W_2}{k}=\frac{10000}{80}=125\ \mathrm{K}
> $$
>
> $$
> T_1'=300+125=425\ \mathrm{K}
> $$
>
> 选 C。

![同一对绝热线之间两个卡诺循环的 p–V 图：两条灰色虚线为共用的绝热线，红色为 425 K 等温线，蓝色为 400 K 等温线，绿色为共用的 300 K 等温线；蓝色阴影为循环 1 的净功 W₁ = 8000 J，金色细带为把高温从 400 K 升到 425 K 多出的功 W₂ − W₁ = 2000 J，合计 W₂ = 10000 J。](/images/basic-physics/thermo43-carnot-adiabats.svg)

*图：共用两条绝热线和 300 K 低温等温线时，把高温等温线从 400 K 升到 425 K，循环面积（净功）与温差成正比地增加。*

> **理解关键**　“两个相同的绝热线”不是废话：它保证两循环沿绝热线膨胀、压缩的体积比 $r$ 相同，使 $W=\nu R(T_1-T_2)\ln r$ 中的 $\nu R\ln r$ 是常数，于是 $W$ 只随 $T_1-T_2$ 线性变化。

> **易错点**　（1）温度必须用开尔文：$127\ ^\circ\mathrm{C}=400\ \mathrm{K}$、$27\ ^\circ\mathrm{C}=300\ \mathrm{K}$；选项 A、B 是用摄氏温度数值或误把末温当低温设置的干扰；（2）不能假设“效率不变”或“$W\propto T_1$”；（3）第二个循环净功增到 $10000\ \mathrm{J}$，温差须按同一比例增到 $125\ \mathrm{K}$，高温为 $300+125=425\ \mathrm{K}$。

### 题目 5 · 选择题 5

<!-- homework-topic: 用卡诺定理判断热机循环能否实现 -->

一热机在两热源（$T_1=400\ \mathrm{K}$，$T_1=300\ \mathrm{K}$）之间工作，一循环过程吸热 $1800\ \mathrm{J}$，放热 $800\ \mathrm{J}$，做功 $1000\ \mathrm{J}$，此循环可能实现吗？［　］

（A）可能；（B）不可能；（C）无法判断。

> **补充说明**（原卷符号）　题面括号内第二个热源温度印作“$T_1=300\ \mathrm{K}$”，与第一个重复；由“高温热源 $400\ \mathrm{K}$、低温热源 $300\ \mathrm{K}$”的语境，第二个应为低温热源温度 $T_2=300\ \mathrm{K}$。以下按 $T_1=400\ \mathrm{K}$、$T_2=300\ \mathrm{K}$ 解答。

> **补充解答**　B。
>
> 先检验第一定律（能量守恒）：吸热 $Q_1=1800\ \mathrm{J}$，放热 $Q_2=800\ \mathrm{J}$，净吸热 $Q_1-Q_2=1800-800=1000\ \mathrm{J}$，恰好等于对外做功 $W=1000\ \mathrm{J}$，所以该循环不违反第一定律。
>
> 再检验第二定律：热机效率
>
> $$
> \eta=\frac{W}{Q_1}=\frac{1000}{1800}=\frac{5}{9}\approx55.6\%
> $$
>
> 工作在 $T_1=400\ \mathrm{K}$、$T_2=300\ \mathrm{K}$ 之间的卡诺热机效率为
>
> $$
> \eta_C=1-\frac{T_2}{T_1}=1-\frac{300}{400}=25\%
> $$
>
> 任何热机的效率都不能超过同温度范围内卡诺热机的效率，而 $\eta\approx55.6\%>25\%=\eta_C$，所以此循环不可能实现。选 B。
>
> 也可用克劳修斯不等式检验：一循环中
>
> $$
> \frac{Q_1}{T_1}-\frac{Q_2}{T_2}=\frac{1800}{400}-\frac{800}{300}=4.5-2.67=1.83\ \mathrm{J/K}>0
> $$
>
> 不满足 $\displaystyle\oint\dfrac{\delta Q}{T}\leq0$，同样说明不可能。

> **理解关键**　第一定律只检查“收支是否相等”，第二定律才限制“能量品质是否允许”。既守恒又不超卡诺效率才可能实现；本题守恒（$1800=800+1000$）但效率远超卡诺效率，故不可能。

> **易错点**　（1）看到“$1800-800=1000$”就选“可能”只验了第一定律；（2）效率用 $\eta=\dfrac{W}{Q_1}$，分母是吸热 $1800\ \mathrm{J}$ 而不是放热 $800\ \mathrm{J}$，更不是 $\dfrac{W}{Q_2}$；（3）卡诺效率中温度要用开尔文，这里已给出 $\mathrm{K}$。

---

## 二、填空题

### 题目 6 · 填空题 1

<!-- homework-topic: 绝热压缩体积减半后平均速率的倍数 -->

汽缸内有单原子理想气体，若绝热压缩使体积减半，问气体分子的平均速率变为原来速率的______倍？若为双原子理想气体则为______倍？

> **补充解答**　$2^{\frac{1}{3}}$（约 $1.26$）；$2^{\frac{1}{5}}$（约 $1.15$）。
>
> 准静态绝热过程满足 $TV^{\gamma-1}=\text{常量}$。设初态为 $V_1$、$T_1$，末态 $V_2=\dfrac{V_1}{2}$、$T_2$：
>
> $$
> T_1V_1^{\gamma-1}=T_2V_2^{\gamma-1}\quad\Longrightarrow\quad \frac{T_2}{T_1}=\left(\frac{V_1}{V_2}\right)^{\gamma-1}=2^{\gamma-1}
> $$
>
> 气体分子的平均速率
>
> $$
> \bar v=\sqrt{\frac{8RT}{\pi M}}\propto\sqrt{T}
> $$
>
> 所以
>
> $$
> \frac{\bar v_2}{\bar v_1}=\sqrt{\frac{T_2}{T_1}}=2^{\frac{\gamma-1}{2}}
> $$
>
> 单原子理想气体 $i=3$，$\gamma=\dfrac{i+2}{i}=\dfrac{5}{3}$，$\gamma-1=\dfrac{2}{3}$：
>
> $$
> \frac{\bar v_2}{\bar v_1}=2^{\frac{1}{3}}\approx1.26
> $$
>
> 双原子理想气体 $i=5$，$\gamma=\dfrac{7}{5}$，$\gamma-1=\dfrac{2}{5}$：
>
> $$
> \frac{\bar v_2}{\bar v_1}=2^{\frac{1}{5}}\approx1.15
> $$
>
> 所以两空分别填 $2^{\frac{1}{3}}$（或约 $1.26$）和 $2^{\frac{1}{5}}$（或约 $1.15$）。

> **理解关键**　绝热压缩外界对气体做功，内能增加、温度升高；体积减半使温度升高为 $2^{\gamma-1}$ 倍，平均速率与 $\sqrt{T}$ 成正比，所以倍数是 $2^{\frac{\gamma-1}{2}}$。$\gamma$ 越大，同样压缩比下升温越多。

> **易错点**　（1）不要把“体积减半”直接当成“平均速率变为 $\sqrt2$ 倍”或 $2$ 倍，必须先由绝热方程求温度比；（2）平均速率 $\bar v=\sqrt{\dfrac{8RT}{\pi M}}$、方均根速率 $\sqrt{\overline{v^2}}=\sqrt{\dfrac{3RT}{M}}$ 都与 $\sqrt T$ 成正比，所以本题两者的倍数相同，但别把公式里的系数混淆；（3）单原子与双原子的 $\gamma$ 不同，别都代 $\gamma=\dfrac{5}{3}$。

### 题目 7 · 填空题 2

<!-- homework-topic: 绝热自由膨胀到真空的压强与做功 -->

一绝热密闭的容器，用隔板分成相等的两部分，左边盛有一定量的理想气体，压强为 $p_0$，右边为真空，今突然抽去隔板，当气体达到平衡时，气体的压强是______；系统对外做功 $A=$______。

![填空题 2 图：一个矩形绝热容器被中央竖直隔板分成相等的左、右两半；左半布有代表气体分子的点，右半空白（真空）。](/course-materials/campus-basic-physics/figures/thermo43-03.webp)

*图：隔板左边为压强 $p_0$ 的理想气体，右边为真空，两侧容积相等。*

> **补充解答**　$\dfrac{p_0}{2}$；$0$。
>
> 抽去隔板后，气体向真空自由膨胀，充满整个容器，体积由 $V_0$ 变为 $2V_0$。
>
> - **吸热**：容器绝热，且过程很快，$Q=0$；
> - **做功**：右半为真空，气体膨胀时前面没有气体、外面没有阻力，系统不克服外力做功，$A=0$；
> - **内能**：由热力学第一定律 $\Delta U=Q-A=0$。理想气体的内能只由温度决定，所以温度不变，$T=T_0$。
>
> 初态 $p_0V_0=\nu RT_0$，末态体积为 $2V_0$、温度相同：
>
> $$
> p=\frac{\nu RT_0}{2V_0}=\frac{p_0V_0}{2V_0}=\frac{p_0}{2}
> $$
>
> 所以气体的压强是 $\dfrac{p_0}{2}$，系统对外做功 $A=0$。

![绝热自由膨胀示意图：左图抽板前容器左半有气体、右半为真空、中间是隔板；右图逐项列出 Q = 0、A = 0、ΔU = 0，并提醒不能用 pV^γ = 常量。](/images/basic-physics/thermo43-free-expansion.svg)

*图：绝热自由膨胀中 $Q=0$ 且 $A=0$，所以 $\Delta U=0$、温度不变；体积加倍使压强减半。*

> **理解关键**　这是“绝热自由膨胀”：$Q=0$、$A=0$、$\Delta U=0$，对理想气体有 $T$ 不变、$p$ 减半。它虽然是绝热的，却是不可逆的非准静态过程，中间不经过一系列平衡态。

> **易错点**　不要套用准静态绝热方程 $pV^\gamma=\text{常量}$！否则会算出 $p=p_0\cdot2^{-\gamma}\approx0.38p_0$（$\gamma=1.4$），这是把“绝热”误当成“准静态绝热”的典型错误。区别在于：准静态绝热膨胀要推动外界做功，内能减少、温度降低；向真空自由膨胀不做功，温度不变。

### 题目 8 · 填空题 3

<!-- homework-topic: 用绝热线判断路径吸热量的正负 -->

理想气体在图中的 1-2-3 过程中，吸收的热量 $Q$______$0$（“小于”、“大于”或“等于”）；1-2′-3 过程中，吸收的热量 $Q$______$0$（“小于”、“大于”或“等于”）。

![填空题 3 图：P–V 图中，状态 1 在左上，状态 3 在右下，1 与 3 之间有一条虚线标注的绝热线；下方一条路径 1→2→3 经过左下的点 2，上方一条路径 1→2′→3 经过右上方的点 2′，两条路径与绝热线围成叶形区域。](/course-materials/campus-basic-physics/figures/thermo43-04.webp)

*图：虚线为过 1 的绝热线，它正好通过末态 3；路径 1-2-3 在绝热线下方，路径 1-2′-3 在绝热线上方。*

> **补充解答**　小于；大于。
>
> 两条过程的初态都是 1、末态都是 3，而内能是状态量，所以两条过程的 $\Delta U=U_3-U_1$ 完全相同。
>
> 图中虚线是过状态 1 的绝热线，且它通过状态 3。沿这条绝热线从 1 到 3：$Q_{\text{绝}}=0$，由第一定律
>
> $$
> 0=\Delta U+A_{\text{绝}}\quad\Longrightarrow\quad \Delta U=-A_{\text{绝}}
> $$
>
> 其中 $A$ 是过程曲线下方的面积。对另外两条路径：
>
> $$
> Q=\Delta U+A=A-A_{\text{绝}}
> $$
>
> 因此，$Q$ 的正负取决于该路径下的面积比绝热线下的面积大还是小：
>
> - **1-2-3 过程**：路径整体在绝热线下方，$A_{123}<A_{\text{绝}}$，故
>
> $$
> Q_{123}=A_{123}-A_{\text{绝}}<0
> $$
>
> 即吸收的热量小于 0（净放热），填“小于”。
>
> - **1-2′-3 过程**：路径整体在绝热线上方，$A_{12'3}>A_{\text{绝}}$，故
>
> $$
> Q_{12'3}=A_{12'3}-A_{\text{绝}}>0
> $$
>
> 即吸收的热量大于 0（净吸热），填“大于”。

![绝热线判断吸放热示意图：左图路径 1-2-3（红线）位于虚线绝热线下方，阴影为 A绝 − A₁₂₃ > 0，结论 Q₁₂₃ < 0；右图路径 1-2′-3（蓝线）位于绝热线上方，阴影为 A₁₂′₃ − A绝 > 0，结论 Q₁₂′₃ > 0。](/images/basic-physics/thermo43-adiabat-sign.svg)

*图：以过 1、3 的绝热线为零线（$Q=0$）：路径在下方时做功比绝热过程少、净放热；路径在上方时做功比绝热过程多、净吸热。*

> **理解关键**　过起点和终点的绝热线是判断吸放热的“零线”：初末态相同的所有过程 $\Delta U$ 相同，只有功（曲线下面积）不同。路径在绝热线下方 → 做功比绝热过程少 → 总热量为负；路径在上方 → 做功比绝热过程多 → 总热量为正。

> **易错点**　（1）$Q_{123}<0$ 表示“吸收的热量为负”，即总共向外放热，并不是“不吸不放”；（2）比较的是曲线下方的面积，不是两条曲线之间的面积；两条路径之间的面积差恰好是 $Q_{12'3}-Q_{123}=A_{12'3}-A_{123}>0$；（3）绝热线是连接 1、3 的参考线，不能拿等温线当零线（等温线上 $Q=A\neq0$）。

### 题目 9 · 填空题 4

<!-- homework-topic: 半圆循环净吸热与等压吸热比较 -->

有 $\nu$ 摩尔理想气体，作如图所示的循环过程 $acba$，其中 $acb$ 为半圆弧，$ba$ 为等压过程，$p_c=2p_a$，在此循环过程中气体净吸收热量 $Q$______$\nu C_p(T_b-T_a)$。（填“小于”、“大于”或“等于”）。

![填空题 4 图：p–V 图中，a 在左下、b 在右下，二者位于同一条水平等压线 p = p_a 上；上半部分为半圆弧 acb，c 为最高点，对应 p_c = 2p_a，弧上带 a→c→b 方向的箭头，ba 段带 b→a 向左箭头。](/course-materials/campus-basic-physics/figures/thermo43-05.webp)

*图：循环 $acba$ 由半圆弧 $a\to c\to b$ 与等压线 $b\to a$ 组成，半圆最高的压强 $p_c=2p_a$。*

> **补充解答**　小于。
>
> **（1）净吸热等于循环面积。** 循环一周回到初态，$\Delta U=0$，由第一定律
>
> $$
> Q=Q_{\text{净}}=A_{\text{净}}
> $$
>
> $A_{\text{净}}$ 等于闭合循环 $acba$ 所围的面积，即半圆面积。半圆的直径 $ab$ 在 $p=p_a$ 上，最高点 $c$ 的压强为 $p_c=2p_a$，所以半圆半径为
>
> $$
> r=p_c-p_a=2p_a-p_a=p_a
> $$
>
> （$p$–$V$ 图中为半圆，横向半径与纵向半径相等，故 $\dfrac{V_b-V_a}{2}=r=p_a$，即 $V_b-V_a=2r$。）半圆面积为
>
> $$
> Q=A_{\text{净}}=\frac{1}{2}\pi r^2=\frac{\pi}{2}r^2\approx1.57r^2
> $$
>
> **（2）计算等压过程 a→b 的吸热。** 从 $a$ 到 $b$ 沿 $p=p_a$ 等压膨胀时温度从 $T_a$ 升到 $T_b$，吸热
>
> $$
> Q_p=\nu C_p(T_b-T_a)
> $$
>
> 对理想气体 $C_p=C_{V,m}+R=\dfrac{i+2}{2}R$，而 $p_a(V_b-V_a)=\nu R(T_b-T_a)$，所以
>
> $$
> \nu C_p(T_b-T_a)=\frac{C_p}{R}\cdot p_a(V_b-V_a)=\frac{i+2}{2}\cdot p_a\cdot2r=(i+2)p_a r
> $$
>
> 又 $p_a=r$，所以
>
> $$
> \nu C_p(T_b-T_a)=(i+2)r^2
> $$
>
> 单原子气体 $i=3$ 时此值为 $5r^2$，双原子 $i=5$ 时为 $7r^2$，多原子 $i=6$ 时为 $8r^2$。
>
> **（3）比较。** 对任何 $i\geq3$ 的理想气体，都有 $i+2\geq5$，而 $\dfrac{\pi}{2}\approx1.57<5$，所以
>
> $$
> Q=\frac{\pi}{2}r^2<(i+2)r^2=\nu C_p(T_b-T_a)
> $$
>
> 填“小于”。

![半圆循环与等压吸热对比图：左图为 p–V 图中的半圆循环 acba，阴影为半圆面积，下方虚线箭头表示比较用的等压过程 a→b；右图给出 Q = ½πr² ≈ 1.571 r² 与 νC_p(T_b − T_a) = (i+2)r²（i = 3、5、6 时分别为 5r²、7r²、8r²），条形对比显示 Q 更小。](/images/basic-physics/thermo43-semicircle-cycle.svg)

*图：循环净吸热 $Q$ 只等于半圆面积 $\dfrac{\pi}{2}r^2\approx1.57r^2$；而等压过程 $a\to b$ 的吸热 $\nu C_p(T_b-T_a)=(i+2)r^2$ 至少为 $5r^2$，所以填“小于”。*

> **理解关键**　循环净吸热要先用 $\Delta U=0$ 化为“净功 = 闭合面积”；而 $\nu C_p(T_b-T_a)$ 是假想沿等压线 $a\to b$ 膨胀时的吸热（既升温增加内能，又对外做功），它比循环围出的半圆面积大得多。

> **易错点**　（1）不要漏掉半圆半径的确定：$p_c=2p_a$ 恰给出 $r=p_a$，这与等压线 $ab$ 在 $p=p_a$ 上是一致的；（2）$\nu C_p(T_b-T_a)$ 不是循环过程中实际吸收的热量（循环中 $a\to c\to b$ 不是等压），而是用来比较的等压过程吸热；（3）即使先比较等压过程 a→b 的功 $p_a(V_b-V_a)=2r^2$ 与半圆面积 $\dfrac{\pi}{2}r^2\approx1.57r^2$，也已看出等压功更大，再乘 $\dfrac{C_p}{R}=\dfrac{i+2}{2}\geq\dfrac{5}{2}$ 只会更大。

### 题目 10 · 填空题 5

<!-- homework-topic: 卡诺热机的功与放热 -->

一卡诺机从 $373\ \mathrm{K}$ 的高温热源吸热，向 $273\ \mathrm{K}$ 的低温热源放热，若该热机从高温热源吸收 $1000\ \mathrm{J}$ 热量，则该热机所做的功 $A=$______；放出热量 $Q_2=$______。

> **补充解答**　约 $268\ \mathrm{J}$；约 $732\ \mathrm{J}$。
>
> 卡诺热机效率只与两个热源的温度有关：
>
> $$
> \eta=1-\frac{T_2}{T_1}=1-\frac{273}{373}=\frac{100}{373}\approx26.8\%
> $$
>
> 吸热 $Q_1=1000\ \mathrm{J}$，对外做功
>
> $$
> A=\eta Q_1=\frac{100}{373}\times1000\ \mathrm{J}\approx268\ \mathrm{J}
> $$
>
> 由第一定律 $Q_1=Q_2+A$，放出热量
>
> $$
> Q_2=Q_1-A\approx1000-268=732\ \mathrm{J}
> $$
>
> 也可直接用卡诺循环的比值关系 $\dfrac{Q_2}{Q_1}=\dfrac{T_2}{T_1}$：
>
> $$
> Q_2=Q_1\frac{T_2}{T_1}=1000\times\frac{273}{373}\ \mathrm{J}\approx732\ \mathrm{J}
> $$
>
> 两空分别填约 $268\ \mathrm{J}$ 和约 $732\ \mathrm{J}$。

> **易错点**　（1）公式 $\eta=1-\dfrac{T_2}{T_1}$ 中温度必须用热力学温度，题给已是 $373\ \mathrm{K}$、$273\ \mathrm{K}$，直接代入；（2）吸热 $Q_1$ 是高温热源给的热量，做功 $A=\eta Q_1$；（3）也可由 $\dfrac{Q_1}{T_1}=\dfrac{Q_2}{T_2}$ 求 $Q_2$，再用 $A=Q_1-Q_2$ 核对，不要漏掉“放热”取正号。

---

## 三、计算题

### 题目 11 · 计算题 1

<!-- homework-topic: 活塞汽缸等压加热过程的功、容积变化与内能增量 -->

一圆柱形汽缸的截面积为 $2.5\times10^{-2}\ \mathrm{m^2}$，内盛有 $0.01\ \mathrm{kg}$ 的氮气，活塞重 $10\ \mathrm{kg}$，外部大气压为 $1\times10^5\ \mathrm{Pa}$，当把气体从 $300\ \mathrm{K}$ 加热到 $800\ \mathrm{K}$ 时，设过程进行无热量损失，也不考虑摩擦，问（1）气体做功多少？（2）气体容积增大多少？（3）内能增加多少？

答案：（1）$A=1.48\times10^3\ \mathrm{J}$；（2）$\Delta V=1.42\times10^{-2}\ \mathrm{m^3}$；（3）$\Delta U=3.7\times10^3\ \mathrm{J}$。

> **补充解答**　（1）$A\approx1.48\times10^3\ \mathrm{J}$；（2）$\Delta V\approx1.43\times10^{-2}\ \mathrm{m^3}$（原卷答案 $1.42\times10^{-2}\ \mathrm{m^3}$，见下方取整说明）；（3）$\Delta U\approx3.7\times10^3\ \mathrm{J}$。
>
> **1. 判断过程并求气体压强。** 活塞缓慢移动、不考虑摩擦，每一时刻活塞都处于受力平衡。活塞受到向下的外部大气压力 $p_0S$、自身重力 $mg$ 和气体向上的压力 $pS$：
>
> $$
> pS=p_0S+mg\quad\Longrightarrow\quad p=p_0+\frac{mg}{S}
> $$
>
> 代入 $p_0=1\times10^5\ \mathrm{Pa}$、$m=10\ \mathrm{kg}$、$S=2.5\times10^{-2}\ \mathrm{m^2}$、$g=9.8\ \mathrm{m/s^2}$：
>
> $$
> p=1\times10^5+\frac{10\times9.8}{2.5\times10^{-2}}=1\times10^5+3.92\times10^3=1.0392\times10^5\ \mathrm{Pa}\approx1.04\times10^5\ \mathrm{Pa}
> $$
>
> 加热过程中 $p_0$、$m$、$S$ 均不变，气体做**等压过程**。
>
> **2. 物质的量。** 氮气 $\mathrm{N_2}$ 为刚性双原子分子，自由度 $i=5$，摩尔质量 $M=28\times10^{-3}\ \mathrm{kg/mol}$：
>
> $$
> \nu=\frac{m_{\text{氮}}}{M}=\frac{0.01}{28\times10^{-3}}\approx0.357\ \mathrm{mol}
> $$
>
> **（1）气体做功。** 等压过程 $A=p\Delta V=\nu R\Delta T$，其中 $\Delta T=800-300=500\ \mathrm{K}$：
>
> $$
> A=\nu R\Delta T=0.3571\times8.31\times500\approx1.48\times10^3\ \mathrm{J}
> $$
>
> **（2）容积增大。** 由 $A=p\Delta V$ 得
>
> $$
> \Delta V=\frac{A}{p}=\frac{1.484\times10^3}{1.0392\times10^5}\approx1.43\times10^{-2}\ \mathrm{m^3}
> $$
>
> 原卷参考答案为 $1.42\times10^{-2}\ \mathrm{m^3}$。差别来自中间取整：若先把 $A$ 取为 $1.48\times10^3\ \mathrm{J}$、$p$ 取为 $1.04\times10^5\ \mathrm{Pa}$，则 $\Delta V=\dfrac{1.48\times10^3}{1.04\times10^5}\approx1.42\times10^{-2}\ \mathrm{m^3}$。两种写法在有效数字内一致，本页保留原答案。
>
> **（3）内能增加。** 理想气体内能是状态量，$\Delta U=\nu C_{V,m}\Delta T=\dfrac{5}{2}\nu R\Delta T$（不论过程如何）：
>
> $$
> \Delta U=\frac{5}{2}\nu R\Delta T=\frac{5}{2}A=\frac{5}{2}\times1.484\times10^3\approx3.7\times10^3\ \mathrm{J}
> $$
>
> 本题气体吸收的热量 $Q=\Delta U+A\approx3.71\times10^3+1.48\times10^3=5.19\times10^3\ \mathrm{J}$（题中未问），与 $Q=\nu C_{p,m}\Delta T=\dfrac{7}{2}\nu R\Delta T$ 一致。

![活塞汽缸等压加热示意图：左侧画汽缸与活塞，标出向下的大气压力 p₀S、活塞重力 mg 与向上的气体压力 pS，并列出 p = p₀ + mg÷S = 1.039×10⁵ Pa；右侧画等压 p–V 图，阴影矩形面积为功 A = pΔV，并列出 A ≈ 1.48×10³ J、ΔV ≈ 1.43×10⁻² m³、ΔU = (5÷2)A ≈ 3.7×10³ J。](/images/basic-physics/thermo43-piston-isobaric.svg)

*图：活塞受力平衡给出气体压强 $p=p_0+\dfrac{mg}{S}$，是等压过程；$p$–$V$ 图线下矩形面积即功 $A=p\Delta V$，内能增量按双原子气体 $\Delta U=\dfrac{5}{2}\nu R\Delta T$ 计算。*

> **理解关键**　汽缸问题先看活塞受力：大气压和活塞重力一起向下压着气体，所以气体压强是 $p_0+\dfrac{mg}{S}$，不是大气压 $p_0$。只要活塞上负载不变、缓慢移动，气体就是等压过程；等压过程的功 $A=p\Delta V=\nu R\Delta T$ 与内能 $\Delta U=\nu C_{V,m}\Delta T$ 都能用，但氮气是双原子分子，$C_{V,m}=\dfrac{5}{2}R$。

> **易错点**　（1）$C_{V,m}$ 与 $C_{p,m}$ 不要混用：计算 $\Delta U$ 用 $C_{V,m}=\dfrac{5}{2}R$，计算 $Q$ 才用 $C_{p,m}=\dfrac{7}{2}R$，计算功 $A$ 直接用 $\nu R\Delta T$；（2）$p$ 要加上活塞重力贡献的 $\dfrac{mg}{S}$，且面积 $2.5\times10^{-2}\ \mathrm{m^2}$、质量 $10\ \mathrm{kg}$ 都要用 SI 单位；（3）原答案 $\Delta V=1.42\times10^{-2}\ \mathrm{m^3}$ 与精确值 $1.43\times10^{-2}\ \mathrm{m^3}$ 只差中间取整，答题时写出计算式即可。

### 题目 12 · 计算题 2

<!-- homework-topic: 由状态方程和内能求固体定容、定压摩尔热容 -->

设 $1\ \mathrm{mol}$ 的某种固体，其状态方程为 $V=V_a+\alpha T+\beta p$，其内能为 $U=\gamma T-\alpha pT$，其中 $\alpha$、$\beta$、$\gamma$ 和 $V_a$ 均为常数，试求定容摩尔热容和定压摩尔热容。

> **补充解答**　$C_V=\gamma-\alpha p+\dfrac{\alpha^2}{\beta}T$，$C_p=\gamma$。
>
> **1. 为什么不能直接套理想气体公式。** 本题不是理想气体：$V$ 同时依赖 $T$ 和 $p$，$U$ 也不是只随 $T$ 变化。热容要回到定义：定容摩尔热容与定压摩尔热容分别是 $1\ \mathrm{mol}$ 物质在等容、等压过程中升温 $\mathrm dT$ 吸收的热量除以 $\mathrm dT$：
>
> $$
> C_V=\left(\frac{\delta Q}{\mathrm dT}\right)_V,\qquad C_p=\left(\frac{\delta Q}{\mathrm dT}\right)_p
> $$
>
> 因此只需把 $\delta Q=\mathrm dU+p\,\mathrm dV$ 用状态方程和内能表达式展开。
>
> **2. 写出 $\mathrm dV$ 与 $\mathrm dU$。** 对 $V=V_a+\alpha T+\beta p$（$V_a,\alpha,\beta$ 为常量）取全微分：
>
> $$
> \mathrm dV=\alpha\,\mathrm dT+\beta\,\mathrm dp
> $$
>
> 对 $U=\gamma T-\alpha pT$ 取全微分（注意 $-\alpha pT$ 是 $p$、$T$ 的乘积，两项都要求导）：
>
> $$
> \mathrm dU=\gamma\,\mathrm dT-\alpha p\,\mathrm dT-\alpha T\,\mathrm dp=(\gamma-\alpha p)\,\mathrm dT-\alpha T\,\mathrm dp
> $$
>
> **3. 代入第一定律，合并 $\delta Q$。** 对 $1\ \mathrm{mol}$ 物质的可逆压缩或膨胀：
>
> $$
> \delta Q=\mathrm dU+p\,\mathrm dV
> $$
>
> $$
> =(\gamma-\alpha p)\,\mathrm dT-\alpha T\,\mathrm dp+p(\alpha\,\mathrm dT+\beta\,\mathrm dp)
> $$
>
> 展开后 $-\alpha p\,\mathrm dT$ 与 $+p\alpha\,\mathrm dT$ 恰好抵消：
>
> $$
> \delta Q=\gamma\,\mathrm dT+(\beta p-\alpha T)\,\mathrm dp
> $$
>
> **4. 等容过程求 $C_V$。** 等容时 $\mathrm dV=0$，由 $\mathrm dV=\alpha\,\mathrm dT+\beta\,\mathrm dp=0$ 得
>
> $$
> \mathrm dp=-\frac{\alpha}{\beta}\,\mathrm dT
> $$
>
> 代入 $\delta Q$：
>
> $$
> \delta Q_V=\left[\gamma+(\beta p-\alpha T)\left(-\frac{\alpha}{\beta}\right)\right]\mathrm dT
> =\left(\gamma-\alpha p+\frac{\alpha^2}{\beta}T\right)\mathrm dT
> $$
>
> 所以
>
> $$
> C_V=\frac{\delta Q_V}{\mathrm dT}=\gamma-\alpha p+\frac{\alpha^2}{\beta}T
> $$
>
> 可见固体定容热容一般与压强、温度都有关。
>
> **5. 等压过程求 $C_p$。** 等压时 $\mathrm dp=0$，于是
>
> $$
> \delta Q_p=\gamma\,\mathrm dT\quad\Longrightarrow\quad C_p=\gamma
> $$
>
> 本题中 $C_p$ 恰好是与 $T$、$p$ 无关的常数。

> **理解关键**　本题的关键是先用状态方程把 $\mathrm dV$ 表示成 $\mathrm dT$、$\mathrm dp$ 的组合，再用内能表达式写出 $\mathrm dU$，代入 $\delta Q=\mathrm dU+p\,\mathrm dV$ 后化简。等容条件 $\mathrm dV=0$ 不是 $\mathrm dp=0$：体积不变时，温度升高，压强必须按 $\mathrm dp=-\dfrac{\alpha}{\beta}\mathrm dT$ 改变，这也是 $C_V$ 中出现 $\dfrac{\alpha^2}{\beta}T$ 的原因。

> **易错点**　（1）对 $U=\gamma T-\alpha pT$ 求微分时漏掉 $-\alpha T\,\mathrm dp$ 项，会误得 $C_V=\gamma-\alpha p$；（2）等容时错误地令 $\mathrm dp=0$（把“定容”当成“压强不变”），也会漏掉 $\dfrac{\alpha^2T}{\beta}$；（3）负号与 $\beta$ 的位置要看清：$\mathrm dp=-\dfrac{\alpha}{\beta}\mathrm dT$，乘以 $(\beta p-\alpha T)$ 得 $-\alpha p+\dfrac{\alpha^2T}{\beta}$；（4）$C_V$、$C_p$ 是摩尔热容，题目已给 $1\ \mathrm{mol}$，不需要再乘或除 $\nu$。

### 题目 13 · 计算题 3

<!-- homework-topic: 绝热活塞两侧气体的末态与吸热 -->

容器被中间一可移动、无摩擦且绝热的活塞分成 Ⅰ、Ⅱ 两部分，活塞不漏气，容器左边封闭且导热，其它部分绝热，开始时，Ⅰ、Ⅱ 两部分各有温度为 $0\ ^\circ\mathrm{C}$，压强为 $1\ \mathrm{atm}$ 的刚性双原子分子理想气体，Ⅰ、Ⅱ 两部分的容积各为 $36$ 升，现从容器左端缓慢对 Ⅰ 中气体加热，使活塞缓慢向右移动，直到 Ⅱ 中气体的体积变为 $18$ 升为止。
求：（1）Ⅰ 中气体末态的压强与温度；
　　（2）外界传给 Ⅰ 中气体的热量

![计算题 3 图：一个矩形绝热容器被中间竖直活塞分成 Ⅰ、Ⅱ 两个腔室，左腔 Ⅰ 与右侧 Ⅱ 各占一半容积，活塞可左右移动，左端器壁可导热。](/course-materials/campus-basic-physics/figures/thermo43-06.webp)

*图：容器被绝热活塞分成 Ⅰ、Ⅱ 两部分，左端器壁导热（外界由此对 Ⅰ 传热），其余部分绝热。*

> **补充解答**　（1）末态压强 $p\approx2.64\ \mathrm{atm}\approx2.67\times10^5\ \mathrm{Pa}$，Ⅰ 中气体温度 $T_{\mathrm I}\approx1.08\times10^3\ \mathrm{K}$（约 $1081\ \mathrm{K}$）；（2）外界传给 Ⅰ 中气体的热量 $Q\approx2.99\times10^4\ \mathrm{J}$。
>
> **1. 明确各部分经历的过程。**
>
> - Ⅱ 被绝热活塞压缩，容器右部绝热，Ⅱ 经历**准静态绝热压缩**（活塞缓慢移动）；
> - 活塞无摩擦、可自由移动且缓慢，每一时刻两侧压强相等，$p_{\mathrm I}=p_{\mathrm {II}}$；
> - 容器总容积不变，$V_{\mathrm I}+V_{\mathrm {II}}=2V_0=72\ \mathrm{L}$；
> - 双原子刚性理想气体：$i=5$，$C_{V,m}=\dfrac{5}{2}R$，$\gamma=\dfrac{C_{p,m}}{C_{V,m}}=\dfrac{7}{5}=1.4$。
>
> 初态：$T_0=0\ ^\circ\mathrm{C}=273\ \mathrm{K}$，$p_0=1\ \mathrm{atm}=1.013\times10^5\ \mathrm{Pa}$，$V_0=36\ \mathrm{L}=3.6\times10^{-2}\ \mathrm{m^3}$，两侧物质的量相同：
>
> $$
> \nu=\frac{p_0V_0}{RT_0}=\frac{1.013\times10^5\times3.6\times10^{-2}}{8.31\times273}\approx1.61\ \mathrm{mol}
> $$
>
> **（1）末态压强与 Ⅰ 的温度。**
>
> 对 Ⅱ 用绝热过程方程 $pV^\gamma=\text{常量}$，末态 $V_{\mathrm {II}}'=18\ \mathrm{L}=\dfrac{V_0}{2}$：
>
> $$
> p=p_0\left(\frac{V_0}{V_{\mathrm {II}}'}\right)^\gamma=p_0\cdot 2^{1.4}\approx2.639\,p_0
> $$
>
> $$
> p\approx2.639\times1.013\times10^5\ \mathrm{Pa}\approx2.67\times10^5\ \mathrm{Pa}\quad(\approx2.64\ \mathrm{atm})
> $$
>
> Ⅱ 的末温（备用）：
>
> $$
> T_{\mathrm {II}}'=T_0\left(\frac{V_0}{V_{\mathrm {II}}'}\right)^{\gamma-1}=T_0\cdot2^{0.4}\approx273\times1.3195\approx360\ \mathrm{K}
> $$
>
> 活塞受力平衡，Ⅰ 的末压等于 Ⅱ 的末压：
>
> $$
> p_{\mathrm I}'=p\approx2.64\ \mathrm{atm}\approx2.67\times10^5\ \mathrm{Pa}
> $$
>
> Ⅰ 的末体积由总容积守恒：
>
> $$
> V_{\mathrm I}'=2V_0-V_{\mathrm {II}}'=72-18=54\ \mathrm{L}=5.4\times10^{-2}\ \mathrm{m^3}
> $$
>
> 对 Ⅰ 用理想气体状态方程：
>
> $$
> T_{\mathrm I}'=\frac{pV_{\mathrm I}'}{\nu R}
> =\frac{2.639\,p_0\times1.5V_0}{\dfrac{p_0V_0}{RT_0}\cdot R}
> =2.639\times1.5\,T_0\approx3.9585\times273\ \mathrm{K}\approx1081\ \mathrm{K}
> $$
>
> 即 Ⅰ 中气体末温约为 $1.08\times10^3\ \mathrm{K}$（约 $808\ ^\circ\mathrm{C}$）。
>
> **（2）外界传给 Ⅰ 的热量。**
>
> Ⅱ 绝热：$Q_{\mathrm {II}}=0$，由第一定律 $0=\Delta U_{\mathrm {II}}+A_{\mathrm {II}}$，即 Ⅱ 被外界（活塞）做的功全部转化为它的内能增量：
>
> $$
> -A_{\mathrm {II}}=\Delta U_{\mathrm {II}}
> $$
>
> 活塞绝热且无摩擦，Ⅰ 对活塞做的功全部用于压缩 Ⅱ，所以
>
> $$
> A_{\mathrm I}=-A_{\mathrm {II}}=\Delta U_{\mathrm {II}}
> $$
>
> 等价地，把 Ⅰ、Ⅱ 看成一个整体：容器刚性、总容积不变，整体对外做功为零，外界传入的热量全部变成两部分气体的内能。
>
> Ⅰ 吸热：
>
> $$
> Q=\Delta U_{\mathrm I}+A_{\mathrm I}=\Delta U_{\mathrm I}+\Delta U_{\mathrm {II}}
> $$
>
> 两部分气体均为 $i=5$ 的双原子刚性理想气体，且物质的量、初温相同：
>
> $$
> Q=\frac{5}{2}\nu R(T_{\mathrm I}'-T_0)+\frac{5}{2}\nu R(T_{\mathrm {II}}'-T_0)
> =\frac{5}{2}(\nu R)\left(T_{\mathrm I}'+T_{\mathrm {II}}'-2T_0\right)
> $$
>
> 利用 $\nu R=\dfrac{p_0V_0}{T_0}$：
>
> $$
> Q=\frac{5}{2}p_0V_0\left(\frac{T_{\mathrm I}'}{T_0}+\frac{T_{\mathrm {II}}'}{T_0}-2\right)
> $$
>
> 代入 $\dfrac{T_{\mathrm I}'}{T_0}=1.5\times2^{1.4}\approx3.959$、$\dfrac{T_{\mathrm {II}}'}{T_0}=2^{0.4}\approx1.320$、$p_0V_0=1.013\times10^5\times3.6\times10^{-2}\approx3.65\times10^3\ \mathrm{J}$：
>
> $$
> Q=\frac{5}{2}\times3.65\times10^3\times(3.959+1.320-2)
> \approx2.5\times3.65\times10^3\times3.279
> \approx2.99\times10^4\ \mathrm{J}
> $$
>
> 所以外界传给 Ⅰ 中气体的热量约为 $2.99\times10^4\ \mathrm{J}$。

![绝热活塞两侧气体计算示意图：左侧画出初态（Ⅰ、Ⅱ 各 36 L、273 K、1 atm）与末态（活塞右移，Ⅰ 占 54 L、T_Ⅰ ≈ 1081 K，Ⅱ 占 18 L、T_Ⅱ ≈ 360 K，两侧压强 p ≈ 2.64 atm）；右侧列出 Ⅱ 绝热压缩求公共压强、Ⅰ 由总容积与状态方程求温度，以及 Q = ΔU_Ⅰ + ΔU_Ⅱ ≈ 2.99×10⁴ J。](/images/basic-physics/thermo43-two-chambers.svg)

*图：Ⅱ 的绝热压缩定出公共压强 $p\approx2.64\ \mathrm{atm}$；总容积守恒给出 $V_{\mathrm I}=54\ \mathrm{L}$，进而求出 $T_{\mathrm I}\approx1081\ \mathrm{K}$；热量全部转化为两部分气体的内能增量。*

> **补充说明**（常数取法的影响）　若取 $1\ \mathrm{atm}=1.0\times10^5\ \mathrm{Pa}$，则 $p\approx2.64\times10^5\ \mathrm{Pa}$、$Q\approx2.95\times10^4\ \mathrm{J}$；若把 $0\ ^\circ\mathrm{C}$ 取为 $273.15\ \mathrm{K}$，则 $T_{\mathrm I}\approx1081\ \mathrm{K}$、$Q\approx2.99\times10^4\ \mathrm{J}$。取 $1\ \mathrm{atm}=1.013\times10^5\ \mathrm{Pa}$、$T_0=273\ \mathrm{K}$ 时，上面结果为 $p\approx2.67\times10^5\ \mathrm{Pa}$、$Q\approx2.99\times10^4\ \mathrm{J}$。

> **理解关键**　把两个腔室分开看再合起来算能量：Ⅱ 绝热压缩决定公共压强与 $T_{\mathrm{II}}'$；总容积守恒和活塞平衡决定 Ⅰ 的末态温度；能量上 Ⅰ 吸收的热等于 Ⅰ、Ⅱ 内能增量之和（因为整体刚性、不对外做功）。

> **易错点**　（1）Ⅱ 的末体积为 $18\ \mathrm{L}$，总容积 $72\ \mathrm{L}$ 不变，所以 Ⅰ 的末体积为 $54\ \mathrm{L}$，不是 $18\ \mathrm{L}$；（2）Ⅰ 经历的不是等压过程，压强从 $1\ \mathrm{atm}$ 升到约 $2.64\ \mathrm{atm}$，不能用等压公式直接算 Ⅰ 的功或热，要用第一定律与能量传递；（3）绝热方程 $TV^{\gamma-1}=\text{常量}$ 只对 Ⅱ 使用（准静态绝热压缩）；（4）双原子气体 $C_{V,m}=\dfrac{5}{2}R$、$\gamma=\dfrac{7}{5}$，不要用单原子的 $\dfrac{3}{2}R$、$\dfrac{5}{3}$；（5）热量是对 Ⅰ 传入的，整体能量变化等于 $Q$，中间通过活塞传递的功 $A_{\mathrm I}=\Delta U_{\mathrm {II}}$ 不要重复计入。

### 题目 14 · 计算题 4

<!-- homework-topic: 等容等压方形循环求 T_b 与效率 -->

$1\ \mathrm{mol}$ 单原子分子的理想气体，在 $P$—$V$ 图上完成由两条等容线和两条等压线构成的循环过程 $abcda$，如图所示。已知状态 $a$ 的温度为 $T_1$，状态 $c$ 的温度为 $T_3$，状态 $b$ 和状态 $d$ 位于同一等温线上，试求：
（1）状态 $b$ 的温度；
（2）循环过程的效率。

![计算题 4 图：P–V 图中的矩形循环 abcda。a 在左下、b 在左上、c 在右上、d 在右下；一条点划线（虚线）等温线从 b 穿过方形内部到 d，并略向两端延伸。](/course-materials/campus-basic-physics/figures/thermo43-07.webp)

*图：循环 $abcda$ 由两条等容线（$a\to b$、$c\to d$）和两条等压线（$b\to c$、$d\to a$）组成；$b$、$d$ 在同一等温线上。*

> **补充解答**　（1）$T_b=\sqrt{T_1T_3}$；（2）$\eta=\dfrac{2\left(\sqrt{\dfrac{T_3}{T_1}}-1\right)}{5\sqrt{\dfrac{T_3}{T_1}}+3}$，或令 $k=\sqrt{\dfrac{T_3}{T_1}}$ 写成 $\eta=\dfrac{2(k-1)}{5k+3}$。
>
> **1. 标出四个状态的坐标。** 设 $a$ 的状态为 $(V_a,p_a)$，$b$ 为 $(V_a,p_b)$，$c$ 为 $(V_c,p_b)$，$d$ 为 $(V_c,p_a)$（$a\to b$、$c\to d$ 等容；$b\to c$、$d\to a$ 等压），$b$、$d$ 同在温度为 $T'=T_b=T_d$ 的等温线上。对 $1\ \mathrm{mol}$ 理想气体，四个状态都满足 $pV=RT$：
>
> $$
> a:\ p_aV_a=RT_1,\qquad b:\ p_bV_a=RT'
> $$
>
> $$
> c:\ p_bV_c=RT_3,\qquad d:\ p_aV_c=RT'
> $$
>
> **（1）求 $T_b$。** 由 $a$、$b$ 两式相除：
>
> $$
> \frac{p_b}{p_a}=\frac{T'}{T_1}
> $$
>
> 由 $a$、$d$ 两式相除：
>
> $$
> \frac{V_c}{V_a}=\frac{T'}{T_1}
> $$
>
> 由 $b$、$c$ 两式相除：
>
> $$
> \frac{V_c}{V_a}=\frac{T_3}{T'}
> $$
>
> 后两式左边相同，故右边相等：
>
> $$
> \frac{T'}{T_1}=\frac{T_3}{T'}\quad\Longrightarrow\quad T'^2=T_1T_3
> $$
>
> $$
> T_b=T_d=T'=\sqrt{T_1T_3}
> $$
>
> 由于 $T_3>T_1$（$c$ 点 $p$、$V$ 都最大），$T'=\sqrt{T_1T_3}$ 介于 $T_1$ 与 $T_3$ 之间，符合 $b$、$d$ 分别处于吸热升温段和放热降温段之间。
>
> **（2）求效率。** 单原子理想气体 $C_{V,m}=\dfrac{3}{2}R$，$C_{p,m}=\dfrac{5}{2}R$。逐段判断热量符号：
>
> - $a\to b$ 等容升压：$T_1\to T'$，升温，$Q_{ab}=C_{V,m}(T'-T_1)>0$（吸热）；
> - $b\to c$ 等压膨胀：$T'\to T_3$，升温，$Q_{bc}=C_{p,m}(T_3-T')>0$（吸热）；
> - $c\to d$ 等容降压：$T_3\to T'$，降温，$Q_{cd}=C_{V,m}(T'-T_3)<0$（放热）；
> - $d\to a$ 等压压缩：$T'\to T_1$，降温，$Q_{da}=C_{p,m}(T_1-T')<0$（放热）。
>
> 循环总吸热
>
> $$
> Q_{\text{吸}}=Q_{ab}+Q_{bc}=C_{V,m}(T'-T_1)+C_{p,m}(T_3-T')
> $$
>
> $$
> =\frac{3}{2}R(T'-T_1)+\frac{5}{2}R(T_3-T')
> $$
>
> 循环净功（也等于矩形面积 $(p_b-p_a)(V_c-V_a)$，可自行核对一致）：
>
> $$
> A=Q_{\text{吸}}-|Q_{\text{放}}|
> =\left[\frac{3}{2}R(T'-T_1)+\frac{5}{2}R(T_3-T')\right]
> -\left[\frac{3}{2}R(T_3-T')+\frac{5}{2}R(T'-T_1)\right]
> $$
>
> 合并同类项，$C_{p,m}-C_{V,m}=R$：
>
> $$
> A=R\left[(T_3-T')-(T'-T_1)\right]=R(T_1+T_3-2T')
> $$
>
> 代入 $T'=\sqrt{T_1T_3}$，得
>
> $$
> A=R\left(\sqrt{T_3}-\sqrt{T_1}\right)^2
> $$
>
> 效率
>
> $$
> \eta=\frac{A}{Q_{\text{吸}}}
> =\frac{R(T_1+T_3-2\sqrt{T_1T_3})}{\frac{3}{2}R(\sqrt{T_1T_3}-T_1)+\frac{5}{2}R(T_3-\sqrt{T_1T_3})}
> $$
>
> 令 $k=\sqrt{\dfrac{T_3}{T_1}}>1$，则 $T'=kT_1$，$T_3=k^2T_1$。分子 $=RT_1(k-1)^2$；分母
>
> $$
> RT_1\left[\frac{3}{2}(k-1)+\frac{5}{2}(k^2-k)\right]
> =\frac{RT_1}{2}(k-1)(5k+3)
> $$
>
> 所以
>
> $$
> \eta=\frac{RT_1(k-1)^2}{\frac{RT_1}{2}(k-1)(5k+3)}
> =\frac{2(k-1)}{5k+3}
> =\frac{2\left(\sqrt{\dfrac{T_3}{T_1}}-1\right)}{5\sqrt{\dfrac{T_3}{T_1}}+3}
> $$
>
> **检验**：取 $T_1=300\ \mathrm{K}$、$T_3=1200\ \mathrm{K}$，则 $k=2$，$T'=600\ \mathrm{K}$，$Q_{\text{吸}}=\dfrac{3}{2}R(300)+\dfrac{5}{2}R(600)=1950R$，$Q_{\text{放}}=1650R$，$A=300R$，$\eta=\dfrac{300}{1950}=\dfrac{2}{13}$，与 $\dfrac{2(2-1)}{5\times2+3}=\dfrac{2}{13}$ 一致。

![方形循环求温度与效率示意图：左侧 p–V 图中 a→b→c→d→a 构成矩形，红色箭头 a→b、b→c 为吸热段，蓝色箭头 c→d、d→a 为放热段，金色虚线为过 b、d 的等温线；右侧由 pV = RT 推出 T_b = √(T₁T₃)，并给出 Q_吸、净功 A = R(√T₃ − √T₁)² 与 η = 2(k−1)÷(5k+3)。](/images/basic-physics/thermo43-square-cycle.svg)

*图：$a\to b$、$b\to c$ 吸热，$c\to d$、$d\to a$ 放热；$b$、$d$ 共等温线给出 $T_b=\sqrt{T_1T_3}$，效率只由温比 $k=\sqrt{\dfrac{T_3}{T_1}}$ 决定。*

> **理解关键**　（1）$b$、$d$ 在同一等温线上给出 $T_b=T_d$，配合四条边分别等容、等压，用 $pV=RT$ 把四个状态的压强、体积关系转化为温度关系，立即得到 $T_b^2=T_1T_3$；（2）求效率时先逐段判吸放热：等容、等压升温的两段吸热，降温的两段放热；总吸热只算吸热的两段。

> **易错点**　（1）不要误以为 $b$、$d$ 温度相等就“自动”有 $T_b=T_d=\sqrt{T_1T_3}$，它是由等容、等压的四个状态方程推出来的；（2）总吸热不是 $Q_{ab}+Q_{bc}+Q_{cd}+Q_{da}$，后者是循环净热量（等于净功），效率分母只算吸热部分；（3）单原子 $C_V=\dfrac{3}{2}R$、$C_p=\dfrac{5}{2}R$，不要用双原子的；（4）矩形的净功也可由面积 $(p_b-p_a)(V_c-V_a)$ 计算，结果应等于 $R(\sqrt{T_3}-\sqrt{T_1})^2$，可用来自检。

### 题目 15 · 计算题 5

<!-- homework-topic: 理想卡诺制冷机的功、电功率与制冷时间 -->

一台家用冰箱，放在气温为 $300\ \mathrm{K}$ 的房间内，做一盘 $-13\ ^\circ\mathrm{C}$ 的冰块需从冷冻室中取走 $2.09\times10^5\ \mathrm{J}$ 的热量，设冰箱为理想卡诺制冷机。试求：
（1）做一盘冰需要的功；（2）若此冰箱能以 $2.09\times10^2\ \mathrm{J/s}$ 的速率取出热量，所需要的电功率为多少瓦？（3）做冰块所需要的时间。

> **补充解答**　（1）$A\approx3.2\times10^4\ \mathrm{J}$；（2）$P\approx32.2\ \mathrm{W}$；（3）$t=1000\ \mathrm{s}\approx16.7\ \mathrm{min}$。
>
> **1. 明确温度与制冷系数。** 冰箱从低温热源（冷冻室）吸热 $Q_2$ 并向高温热源（房间）放热 $Q_1$，需要外界（电能）做功 $A$。卡诺制冷机的制冷系数（COP）为
>
> $$
> \omega=\frac{Q_2}{A}=\frac{T_2}{T_1-T_2}
> $$
>
> 其中高温热源是房间 $T_1=300\ \mathrm{K}$，低温热源是冷冻室
>
> $$
> T_2=-13\ ^\circ\mathrm{C}=(273-13)\ \mathrm{K}=260\ \mathrm{K}
> $$
>
> 所以
>
> $$
> \omega=\frac{260}{300-260}=\frac{260}{40}=6.5
> $$
>
> 这表示每消耗 $1\ \mathrm{J}$ 电能，可从冷冻室取走 $6.5\ \mathrm{J}$ 热量。
>
> **（1）做一盘冰需要的功。**
>
> $$
> A=\frac{Q_2}{\omega}=\frac{2.09\times10^5}{6.5}\ \mathrm{J}\approx3.215\times10^4\ \mathrm{J}\approx3.2\times10^4\ \mathrm{J}
> $$
>
> **（2）电功率。** 已知取热速率（单位时间从冷冻室取走的热量）$q_2=2.09\times10^2\ \mathrm{J/s}$。电功率是单位时间消耗的电功：
>
> $$
> P=\frac{A}{t}=\frac{Q_2}{\omega t}=\frac{q_2}{\omega}=\frac{2.09\times10^2}{6.5}\ \mathrm{W}\approx32.2\ \mathrm{W}
> $$
>
> **（3）做冰块所需时间。**
>
> $$
> t=\frac{Q_2}{q_2}=\frac{2.09\times10^5\ \mathrm{J}}{2.09\times10^2\ \mathrm{J/s}}=1.00\times10^3\ \mathrm{s}\approx16.7\ \mathrm{min}
> $$
>
> 校核：$A=P\cdot t=32.15\ \mathrm{W}\times1000\ \mathrm{s}\approx3.215\times10^4\ \mathrm{J}$，与（1）一致。

![卡诺制冷机能量流向与计算示意图：左图冷冻室（T₂ = 260 K）放出 Q₂ 进入制冷机，制冷机消耗电能 A，向房间（T₁ = 300 K）放出 Q₁ = Q₂ + A，圆框内标出制冷系数 ω = 6.5；右图给出三问结果：A ≈ 3.215×10⁴ J、P ≈ 32.2 W、t = 1000 s ≈ 16.7 min，并提醒 ω = T₂÷(T₁−T₂)。](/images/basic-physics/thermo43-refrigerator.svg)

*图：卡诺制冷机从 $260\ \mathrm{K}$ 冷冻室取热 $Q_2$，消耗电功 $A$，向 $300\ \mathrm{K}$ 房间放热 $Q_1=Q_2+A$；$\omega=\dfrac{T_2}{T_1-T_2}=6.5$ 把取热量与耗电联系起来。*

> **理解关键**　制冷机与热机方向相反：它从低温热源吸热 $Q_2$，消耗外功 $A$，向高温热源放出 $Q_1=Q_2+A$。理想卡诺制冷机的制冷系数是 $\omega=\dfrac{Q_2}{A}=\dfrac{T_2}{T_1-T_2}$（低温越低、室温与低温差越大，$\omega$ 越小，越费电）。

> **易错点**　（1）$\omega$ 不是 $\dfrac{T_2}{T_1}$，也不是热机效率的倒数 $\dfrac{T_1}{T_1-T_2}$；制冷机性能用 $\dfrac{Q_2}{A}$；（2）$-13\ ^\circ\mathrm{C}$ 要换算成 $260\ \mathrm{K}$（取 $0\ ^\circ\mathrm{C}=273\ \mathrm{K}$）；（3）第（2）问的 $2.09\times10^2\ \mathrm{J/s}$ 是每秒从冷冻室取走的热量，不是电功率；电功率 $P=\dfrac{q_2}{\omega}$ 是取热速率的 $\dfrac{1}{6.5}$；（4）由 $Q_1=Q_2+A\approx2.41\times10^5\ \mathrm{J}$ 可顺便核对向房间放出的热量，题目不要求。
