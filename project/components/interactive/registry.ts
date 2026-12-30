"use client";

import { sceneLoaders } from "./scene-loaders";
import { lazy } from "react";
import type { SceneDefinition } from "./types";
const EpsilonNCompareScene = lazy(sceneLoaders["epsilon-n-compare"]);
const TaylorApproxScene = lazy(sceneLoaders["taylor-approx"]);
const LinearTransformScene = lazy(sceneLoaders["linear-transform"]);
const ShmPhasorScene = lazy(sceneLoaders["shm-phasor"]);
const StandingWaveScene = lazy(sceneLoaders["standing-wave"]);
const DijkstraStepScene = lazy(sceneLoaders["dijkstra-step"]);
const RecursionStackScene = lazy(sceneLoaders["recursion-stack"]);
const LinkedListInsertScene = lazy(sceneLoaders["linked-list-insert"]);
const QuadraticPrincipalAxesScene = lazy(sceneLoaders["quadratic-principal-axes"]);
const EulerHandshakeScene = lazy(sceneLoaders["euler-handshake"]);
const RiemannSumIntegralScene = lazy(sceneLoaders["riemann-sum-integral"]);
const YoungInterferenceScene = lazy(sceneLoaders["young-interference"]);
const OdePhaseFieldScene = lazy(sceneLoaders["ode-phase-field"]);
const GradientDescentScene = lazy(sceneLoaders["gradient-descent"]);
const NashPayoffMatrixScene = lazy(sceneLoaders["nash-payoff-matrix"]);
const AttentionWeightsScene = lazy(sceneLoaders["attention-weights"]);
const FourierEpicyclesScene = lazy(sceneLoaders["fourier-epicycles"]);
const DerivativeSecantScene = lazy(sceneLoaders["derivative-secant"]);
const SvdGeometryScene = lazy(sceneLoaders["svd-geometry"]);
const MaxFlowAugmentScene = lazy(sceneLoaders["max-flow-augment"]);
const HuffmanTreeBuilderScene = lazy(sceneLoaders["huffman-tree-builder"]);
const AgentLoopBudgetScene = lazy(sceneLoaders["agent-loop-budget"]);
const MonteCarloPiScene = lazy(sceneLoaders["monte-carlo-pi"]);

const BUILTIN_SCENES: readonly SceneDefinition[] = [
  {
    id: "array-offset", course: "campus-cpp-programming",
    title: { zh: "数组与地址", en: "Array offsets" },
    summary: { zh: "移动指针，辨认末后位置。", en: "Move a pointer up to one past the array." },
    Component: lazy(sceneLoaders["array-offset"]),
  },
  {
    id: "loop-control", course: "campus-cpp-programming",
    title: { zh: "循环中的两种跳转", en: "Loop control" },
    summary: { zh: "对照跳过一轮和退出循环。", en: "Compare skipping an iteration with leaving the loop." },
    Component: lazy(sceneLoaders["loop-control"]),
  },
  {
    id: "merge-windows", course: "campus-cpp-programming",
    title: { zh: "相接的窗口", en: "Merging intervals" },
    summary: { zh: "逐个并入排好序的区间。", en: "Merge sorted intervals in order." },
    Component: lazy(sceneLoaders["merge-windows"]),
  },
  {
    id: "motion-trace", course: "campus-basic-physics",
    title: { zh: "位移与路程", en: "Displacement and distance" },
    summary: { zh: "对照往返运动的两个量。", en: "Trace a round trip." },
    Component: lazy(sceneLoaders["motion-trace"]),
  },
  {
    id: "work-area", course: "campus-basic-physics",
    title: { zh: "变力做功", en: "Work under a varying force" },
    summary: { zh: "比较正功与负功。", en: "Compare positive and negative work." },
    Component: lazy(sceneLoaders["work-area"]),
  },
  {
    id: "slit-width", course: "campus-basic-physics",
    title: { zh: "单缝衍射", en: "Single-slit diffraction" },
    summary: { zh: "改变缝宽，跟踪一级暗纹。", en: "Change slit width and follow the first minimum." },
    Component: lazy(sceneLoaders["slit-width"]),
  },
  {
    id: "polarizer-angle", course: "campus-basic-physics",
    title: { zh: "检偏器的角度", en: "Analyser angle" },
    summary: { zh: "转动检偏器并比较透射光强。", en: "Rotate the analyser and compare intensities." },
    Component: lazy(sceneLoaders["polarizer-angle"]),
  },
  {
    id: "epsilon-delta", course: "campus-mathematical-analysis",
    title: { zh: "函数极限的邻域", en: "Limit neighbourhoods" },
    summary: { zh: "排除中心点后寻找反例。", en: "Look for a counterexample away from the centre." },
    Component: lazy(sceneLoaders["epsilon-delta"]),
  },
  {
    id: "bisect-bracket", course: "campus-mathematical-analysis",
    title: { zh: "二分法与连续性", en: "Bisection and continuity" },
    summary: { zh: "保留端点异号的区间。", en: "Keep a bracket with opposite endpoint signs." },
    Component: lazy(sceneLoaders["bisect-bracket"]),
  },
  {
    id: "mean-value", course: "campus-mathematical-analysis",
    courses: ["campus-mathematical-analysis", "3b1b-essence-of-calculus", "mit-real-analysis"],
    title: { zh: "平行切线与中值定理", en: "Parallel tangents" },
    summary: { zh: "用切线对照区间平均斜率。", en: "Match a tangent to an average slope." },
    Component: lazy(sceneLoaders["mean-value"]),
  },
  {
    id: "newton-steps", course: "campus-mathematical-analysis",
    title: { zh: "牛顿迭代", en: "Newton iteration" },
    summary: { zh: "沿切线追踪下一次近似。", en: "Follow the tangent to the next iterate." },
    Component: lazy(sceneLoaders["newton-steps"]),
  },
  {
    id: "area-rate", course: "campus-mathematical-analysis",
    courses: ["campus-mathematical-analysis", "mit-real-analysis"],
    title: { zh: "累积量与变化率", en: "Accumulation and rate" },
    summary: { zh: "移动上限，比较面积与斜率。", en: "Compare signed area with its rate of change." },
    Component: lazy(sceneLoaders["area-rate"]),
  },
  {
    id: "logic-counterexample", course: "campus-discrete-mathematics",
    title: { zh: "蕴含式的反例", en: "Implication and its converse" },
    summary: { zh: "逐行比较命题真值。", en: "Compare truth values row by row." },
    Component: lazy(sceneLoaders["logic-counterexample"]),
  },
  {
    id: "relation-closure", course: "campus-discrete-mathematics",
    title: { zh: "传递闭包", en: "Transitive closure" },
    summary: { zh: "同步追踪关系图和矩阵。", en: "Follow new edges in the graph and matrix." },
    Component: lazy(sceneLoaders["relation-closure"]),
  },
  {
    id: "row-reduction", course: "campus-linear-algebra-analytic-geometry",
    courses: ["campus-linear-algebra-analytic-geometry", "mit-linear-algebra"],
    title: { zh: "主元与行变换", en: "Pivots and elimination" },
    summary: { zh: "逐步核对消元与换行。", en: "Check each elimination and row swap." },
    Component: lazy(sceneLoaders["row-reduction"]),
  },
  {
    id: "basis-coordinates", course: "campus-linear-algebra-analytic-geometry",
    courses: ["campus-linear-algebra-analytic-geometry", "3b1b-essence-of-linear-algebra", "mit-linear-algebra"],
    title: { zh: "基与坐标", en: "Bases and coordinates" },
    summary: { zh: "换一组基，重建原向量。", en: "Recover a vector in a different basis." },
    Component: lazy(sceneLoaders["basis-coordinates"]),
  },
  {
    id: "dot-projection", course: "campus-linear-algebra-analytic-geometry",
    courses: ["campus-linear-algebra-analytic-geometry", "3b1b-essence-of-linear-algebra"],
    title: { zh: "数量积与投影", en: "Dot product and projection" },
    summary: { zh: "比较投影的长度与符号。", en: "Compare projection length and sign." },
    Component: lazy(sceneLoaders["dot-projection"]),
  },
  {
    id: "quadric-slices", course: "campus-linear-algebra-analytic-geometry",
    title: { zh: "双曲面的截线", en: "Hyperboloid sections" },
    summary: { zh: "移动截平面，检查截线的变化。", en: "Move the cutting plane and inspect each section." },
    Component: lazy(sceneLoaders["quadric-slices"]),
  },
  {
    id: "lp-support", course: "python-math-modeling",
    courses: ["python-math-modeling", "mit-discrete-applied-mathematics"],
    title: { zh: "目标直线与最优解", en: "Supporting lines" },
    summary: { zh: "沿目标方向寻找可行域的支撑线。", en: "Move an objective line over a feasible region." },
    Component: lazy(sceneLoaders["lp-support"]),
  },
  {
    id: "fit-vs-interpolate", course: "python-math-modeling",
    title: { zh: "插值与拟合", en: "Interpolation and fitting" },
    summary: { zh: "改变样本后比较曲线。", en: "Change a sample and compare the curves." },
    Component: lazy(sceneLoaders["fit-vs-interpolate"]),
  },
  {
    id: "least-squares", course: "python-math-modeling",
    courses: ["python-math-modeling", "mit-linear-algebra"],
    title: { zh: "最小二乘与残差", en: "Least squares and residuals" },
    summary: { zh: "比较竖直残差的平方和。", en: "Compare sums of squared vertical residuals." },
    Component: lazy(sceneLoaders["least-squares"]),
  },
  {
    id: "backward-choice", course: "mit-game-theory",
    title: { zh: "从回应倒推报价", en: "Work back to the offer" },
    summary: { zh: "在零报价处切换回应，倒推最优报价。", en: "Resolve indifference at zero and derive the optimal offer." },
    Component: lazy(sceneLoaders["backward-choice"]),
  },
  {
    id: "heat-stencil", course: "3b1b-differential-equations",
    title: { zh: "热杆的同步更新", en: "Heat diffusion on a rod" },
    summary: { zh: "观察相邻点同步升温，检查边界与稳定步长。", en: "Compare neighbouring nodes with fixed boundaries and a stable step." },
    Component: lazy(sceneLoaders["heat-stencil"]),
  },
  {
    id: "knapsack-order", course: "campus-cpp-programming",
    title: { zh: "背包的更新顺序", en: "Knapsack update order" },
    summary: { zh: "对齐写入容量，追溯读格的轮次。", en: "Match writes by capacity and trace each source cell." },
    Component: lazy(sceneLoaders["knapsack-order"]),
  },
  {
    id: "epsilon-n-compare",
    course: "campus-mathematical-analysis",
    courses: ["campus-mathematical-analysis", "3b1b-essence-of-calculus", "mit-real-analysis"],
    title: {
      zh: "例 1 收敛带 vs (−1)ⁿ 发散对照",
      en: "Ex. 1 ε–N Band vs (−1)ⁿ Divergence",
    },
    summary: {
      zh: "调节 ε 观察门限 N(ε) 与数列进入邻域带的过程，并与 (−1)ⁿ 发散情形对照。",
      en: "Adjust ε to see threshold N(ε) and contrast convergence with (−1)ⁿ divergence.",
    },
    Component: EpsilonNCompareScene,
  },
  {
    id: "taylor-approx",
    course: "campus-mathematical-analysis",
    courses: ["campus-mathematical-analysis", "3b1b-essence-of-calculus", "mit-real-analysis"],
    title: {
      zh: "Maclaurin 泰勒多项式逐阶逼近与余项",
      en: "Maclaurin Polynomial Approximation & Remainder",
    },
    summary: {
      zh: "切换常见初等函数并调节展开阶数 n，拖动探测点读取局部误差 |Rₙ(x)|。",
      en: "Switch elementary functions, tune order n, and drag x to inspect remainder |Rₙ(x)|.",
    },
    Component: TaylorApproxScene,
  },
  {
    id: "linear-transform",
    course: "campus-linear-algebra-analytic-geometry",
    courses: [
      "campus-linear-algebra-analytic-geometry",
      "3b1b-essence-of-linear-algebra",
      "mit-linear-algebra",
    ],
    title: {
      zh: "二维线性变换、行列式面积与特征方向",
      en: "2D Linear Transform, Determinant Area & Eigendirections",
    },
    summary: {
      zh: "拖动变换后的基向量 î'、ĵ'，实时观察网格变形、有向面积 det(A) 与实特征方向。",
      en: "Drag transformed basis vectors î' and ĵ' to inspect grid deformation, det(A), and eigenlines.",
    },
    Component: LinearTransformScene,
  },
  {
    id: "shm-phasor",
    course: "campus-basic-physics",
    courses: ["campus-basic-physics", "3b1b-differential-equations"],
    title: {
      zh: "简谐振动与旋转矢量法",
      en: "Simple Harmonic Motion & Rotating Phasor",
    },
    summary: {
      zh: "联动旋转矢量圆与 x(t) 余弦曲线，直观验证初相位象限与投影关系。",
      en: "Link the rotating phasor circle with x(t) to inspect initial phase quadrant and projection.",
    },
    Component: ShmPhasorScene,
  },
  {
    id: "standing-wave",
    course: "campus-basic-physics",
    courses: ["campus-basic-physics", "3b1b-differential-equations"],
    title: {
      zh: "反向行波叠加与驻波（波节 / 波腹）",
      en: "Counter-Propagating Waves & Standing Wave",
    },
    summary: {
      zh: "观察两列反向行波叠加形成驻波的过程，核对波节不动与分段反相特征。",
      en: "Inspect two counter-propagating waves forming a standing wave with fixed nodes and antinodes.",
    },
    Component: StandingWaveScene,
  },
  {
    id: "dijkstra-step",
    course: "campus-discrete-mathematics",
    courses: ["campus-discrete-mathematics", "mit-discrete-applied-mathematics", "python-math-modeling"],
    title: {
      zh: "Dijkstra 最短路径六步松弛演示",
      en: "Dijkstra Shortest Path Step-by-Step Relaxation",
    },
    summary: {
      zh: "逐步追踪带权图集合 S 扩张与标号松弛，并可切换 c–d 边权对照原图误印影响。",
      en: "Step through S expansion and edge relaxation, with a toggle comparing c–d weight 3 vs 1.",
    },
    Component: DijkstraStepScene,
  },
  {
    id: "recursion-stack",
    course: "campus-cpp-programming",
    courses: ["campus-cpp-programming", "cs50-python"],
    title: {
      zh: "递归调用栈：factorial(n) 展开与回代",
      en: "Recursion Call Stack: factorial(n) Push & Unwind",
    },
    summary: {
      zh: "分步跟踪阶乘递归的栈帧压入、基例返回与逐层乘积回代过程。",
      en: "Step through call-stack pushes, base-case return, and multiplicative unwinding.",
    },
    Component: RecursionStackScene,
  },
  {
    id: "linked-list-insert",
    course: "campus-cpp-programming",
    courses: ["campus-cpp-programming"],
    title: {
      zh: "单链表在 *p 后插入 *s：先接后断 vs 自环陷阱",
      en: "Singly Linked List Insert After *p: Safe vs Self-Loop",
    },
    summary: {
      zh: "对比两条指针赋值语句的正反顺序，直观看到断链内存泄漏与 s->next = s 自环。",
      en: "Compare safe vs reversed pointer assignment order to see node leak and self-loop bugs.",
    },
    Component: LinkedListInsertScene,
  },
  {
    id: "quadratic-principal-axes",
    course: "campus-linear-algebra-analytic-geometry",
    courses: ["campus-linear-algebra-analytic-geometry", "mit-linear-algebra"],
    title: {
      zh: "二维实二次型等高线与主轴旋转",
      en: "2D Real Quadratic Form Contours & Principal Axes",
    },
    summary: {
      zh: "调节对称矩阵 a、b、c 或切换预设，观察等高线形态、特征值、主轴旋转角与惯性指数。",
      en: "Tune a, b, c or pick presets to inspect level curves, eigenvalues, principal-axis rotation, and inertia.",
    },
    Component: QuadraticPrincipalAxesScene,
  },
  {
    id: "euler-handshake",
    course: "campus-discrete-mathematics",
    courses: ["campus-discrete-mathematics", "mit-discrete-applied-mathematics", "python-math-modeling"],
    title: {
      zh: "握手定理与欧拉回路交互实验",
      en: "Handshaking Lemma & Eulerian Trail Lab",
    },
    summary: {
      zh: "点选顶点增删边，实时核对度数和 2e 与奇度顶点个数，并按 Hierholzer 逐步回放欧拉迹。",
      en: "Toggle edges by tapping vertices, verify Σd(v)=2e and odd counts, and step through Hierholzer's Euler trail.",
    },
    Component: EulerHandshakeScene,
  },
  {
    id: "riemann-sum-integral",
    course: "campus-mathematical-analysis",
    courses: ["campus-mathematical-analysis", "3b1b-essence-of-calculus", "mit-real-analysis"],
    title: {
      zh: "定积分黎曼和与分割逼近",
      en: "Definite Integral Riemann Sum & Partition Convergence",
    },
    summary: {
      zh: "切换函数与左端点、右端点、中点或梯形取法，调节分割数 n 观察矩形与误差收敛。",
      en: "Switch functions and left, right, midpoint or trapezoid rules; tune n to watch sums and errors converge.",
    },
    Component: RiemannSumIntegralScene,
  },
  {
    id: "young-interference",
    course: "campus-basic-physics",
    courses: ["campus-basic-physics"],
    title: {
      zh: "杨氏双缝干涉条纹与光强分布",
      en: "Young's Double-Slit Interference Fringes & Intensity",
    },
    summary: {
      zh: "联动波长、缝距与屏距，拖动探测点 P 核对光程差、相位差、真实颜色条纹与光强曲线。",
      en: "Link wavelength, slit spacing and screen distance; drag probe P to inspect path/phase difference, true-color fringes and intensity.",
    },
    Component: YoungInterferenceScene,
  },
  {
    id: "ode-phase-field",
    course: "3b1b-differential-equations",
    courses: ["3b1b-differential-equations", "python-math-modeling"],
    title: {
      zh: "二维微分方程相图与 Heun 轨迹流场",
      en: "2D ODE Phase Portrait & Heun Trajectory Field",
    },
    summary: {
      zh: "切换阻尼摆、谐振子、鞍点与 Lotka–Volterra 预设，拖动初值观察方向场、零斜线、平衡点类型与 Heun 正反向轨迹。",
      en: "Switch pendulum, oscillator, saddle and Lotka–Volterra presets; drag the initial condition to inspect the direction field, nullclines, equilibria and Heun trajectories.",
    },
    Component: OdePhaseFieldScene,
  },
  {
    id: "gradient-descent",
    course: "llm-principles",
    courses: ["llm-principles", "python-math-modeling", "cmu-ai-agents"],
    title: {
      zh: "二维等高线梯度下降：学习率、动量与病态曲率",
      en: "2D Contour Gradient Descent: Learning Rate, Momentum & Curvature",
    },
    summary: {
      zh: "在等高线地形上对比标准梯度下降与动量法，调节学习率 η 与动量 β，观察病态曲率下的振荡、发散与收敛。",
      en: "Compare vanilla GD and momentum on contour landscapes; tune learning rate η and momentum β to see oscillation, divergence and convergence under ill-conditioned curvature.",
    },
    Component: GradientDescentScene,
  },
  {
    id: "nash-payoff-matrix",
    course: "mit-game-theory",
    courses: ["mit-game-theory", "mit-discrete-applied-mathematics"],
    title: {
      zh: "2×2 博弈支付矩阵与混合策略最佳反应曲线",
      en: "2×2 Payoff Matrix & Mixed-Strategy Best-Response Curves",
    },
    summary: {
      zh: "选择经典 2×2 博弈并微调支付矩阵，拖动混合策略 (p, q) 观察双方最佳反应曲线、所有纯策略与混合纳什均衡及期望支付。",
      en: "Pick classic 2×2 games or tweak payoff entries; drag (p, q) to inspect best-response curves, all pure and mixed Nash equilibria, and expected payoffs.",
    },
    Component: NashPayoffMatrixScene,
  },
  {
    id: "attention-weights",
    course: "llm-principles",
    courses: ["llm-principles", "cmu-ai-agents"],
    title: {
      zh: "缩放点积自注意力：QKᵀ/√dₖ 与权重分布",
      en: "Scaled Dot-Product Self-Attention: QKᵀ/√dₖ & Weight Matrix",
    },
    summary: {
      zh: "切换 ÷√dₖ 缩放、维度 dₖ、温度 τ 与因果掩码，对比注意力热力图、Softmax 权重分布与熵，观察不缩放时 softmax 饱和与梯度消失。",
      en: "Toggle ÷√dₖ scaling, dimension dₖ, temperature τ and causal mask; compare the attention heatmap, Softmax bars and entropy to see how omitting scaling saturates attention.",
    },
    Component: AttentionWeightsScene,
  },
  {
    id: "fourier-epicycles",
    course: "3b1b-differential-equations",
    courses: ["3b1b-differential-equations", "mit-linear-algebra"],
    title: {
      zh: "傅里叶级数与旋转圆（Epicycles）合成",
      en: "Fourier Series & Rotating Epicycles Synthesis",
    },
    summary: {
      zh: "切换方波、锯齿波、三角波与脉冲波，调节谐波阶数 N 与相位 θ，直观观察旋转圆合成波形与 Gibbs 过冲。",
      en: "Switch square, sawtooth, triangle and pulse waves; tune harmonic count N and phase θ to inspect epicycle synthesis and Gibbs overshoot.",
    },
    Component: FourierEpicyclesScene,
  },
  {
    id: "derivative-secant",
    course: "3b1b-essence-of-calculus",
    courses: ["3b1b-essence-of-calculus", "mit-real-analysis", "campus-mathematical-analysis"],
    title: {
      zh: "割线逼近切线与局部线性化放大",
      en: "Secant-to-Tangent Limit & Local Linearity Zoom",
    },
    summary: {
      zh: "拖动基准点 x₀ 与增量 h，切换 1×/4×/12× 局部放大，对比差商斜率 Δy/h 与精确导数 f′(x₀) 的收敛误差。",
      en: "Drag base point x₀ and step h, toggle 1×/4×/12× local zoom, and compare difference quotient Δy/h against exact derivative f′(x₀).",
    },
    Component: DerivativeSecantScene,
  },
  {
    id: "svd-geometry",
    course: "mit-linear-algebra",
    courses: ["mit-linear-algebra", "3b1b-essence-of-linear-algebra", "campus-linear-algebra-analytic-geometry"],
    title: {
      zh: "二维奇异值分解 A = UΣVᵀ 三步几何流水线",
      en: "2D Singular Value Decomposition A = UΣVᵀ Pipeline",
    },
    summary: {
      zh: "切换椭圆拉伸、剪切、秩 1 坍缩与反射预设或拖动列向量，沿 Vᵀ 旋转 → Σ 沿轴伸缩 → U 旋转观察单位圆化为椭圆与条件数。",
      en: "Pick stretch, shear, rank-1 collapse or reflection presets (or drag columns) and scrub Vᵀ → Σ → U to trace the unit circle into an ellipse.",
    },
    Component: SvdGeometryScene,
  },
  {
    id: "max-flow-augment",
    course: "mit-discrete-applied-mathematics",
    courses: ["mit-discrete-applied-mathematics", "python-math-modeling", "campus-discrete-mathematics"],
    title: {
      zh: "Edmonds–Karp 最大流增广路与最小割对偶",
      en: "Edmonds–Karp Max-Flow Augmentation & Min-Cut Duality",
    },
    summary: {
      zh: "逐步追踪 BFS 增广路径与残差反向边回退，实时核对瓶颈流量 Δ 更新，并在终止时高亮饱和最小割 (S, T)。",
      en: "Step through BFS augmenting paths and backward residual edges, track bottleneck Δ updates, and verify the saturated min-cut (S, T).",
    },
    Component: MaxFlowAugmentScene,
  },
  {
    id: "huffman-tree-builder",
    course: "mit-discrete-applied-mathematics",
    courses: ["mit-discrete-applied-mathematics", "campus-discrete-mathematics"],
    title: {
      zh: "Huffman 前缀码贪心建树与香农熵边界",
      en: "Huffman Prefix Tree Builder & Shannon Entropy Bound",
    },
    summary: {
      zh: "调节符号频率或切换偏态、均匀与二进分布预设，单步演示最小堆合并建树，实时比对平均码长 L、香农熵 H(X) 与 Kraft 和。",
      en: "Tune symbol weights or load skewed, uniform and dyadic presets; step through min-heap merges and compare average length L against entropy H(X).",
    },
    Component: HuffmanTreeBuilderScene,
  },
  {
    id: "agent-loop-budget",
    course: "agent-engineering",
    courses: ["agent-engineering", "cmu-ai-agents", "llm-principles"],
    title: {
      zh: "Agent 多轮循环：Prompt Cache 命中与上下文压缩预算",
      en: "Agent Loop Simulator: Prompt Cache & Context Compaction",
    },
    summary: {
      zh: "单步推演编码 Agent 的多轮工具调用，对比稳定前缀与破坏前缀下的 KV Cache 命中率与成本倍率，观察压缩阈值如何防止窗口溢出。",
      en: "Step through multi-turn coding-agent calls, compare stable vs mutated prefix KV-cache hit rates and cost, and see compaction prevent overflow.",
    },
    Component: AgentLoopBudgetScene,
  },
  {
    id: "monte-carlo-pi",
    course: "python-math-modeling",
    courses: ["python-math-modeling", "python-for-ai", "cs50-python"],
    title: {
      zh: "蒙特卡洛随机采样与 O(1/√N) 收敛率实验",
      en: "Monte Carlo Sampling & O(1/√N) Convergence Lab",
    },
    summary: {
      zh: "在单位正方形内批量投点估计 π 或 ∫₀¹ e⁻ˣ² dx，联动双对数误差曲线验证误差减半需 4 倍样本量的 √N 律。",
      en: "Sample points to estimate π or ∫₀¹ e⁻ˣ² dx and watch the log-log error plot confirm the O(1/√N) convergence law.",
    },
    Component: MonteCarloPiScene,
  },
];

const sceneRegistry = new Map<string, SceneDefinition>(
  BUILTIN_SCENES.map((scene) => [scene.id, scene]),
);

/**
 * Register a new interactive scene at runtime or module load.
 * Use unique kebab-case ids matching ```interactive\nscene: <id>\n```.
 */
export function registerInteractiveScene(definition: SceneDefinition): void {
  const key = definition.id.trim();
  if (!/^[a-z][a-z0-9-]*$/.test(key) || sceneRegistry.has(key)) {
    throw new Error(`Invalid or duplicate interactive scene id: ${key}`);
  }
  sceneRegistry.set(key, { ...definition, id: key });
}

export function getInteractiveScene(id: string): SceneDefinition | undefined {
  return sceneRegistry.get(id.trim());
}

export function hasInteractiveScene(id: string): boolean {
  return sceneRegistry.has(id.trim());
}

export function listInteractiveScenes(): SceneDefinition[] {
  return [...sceneRegistry.values()];
}
