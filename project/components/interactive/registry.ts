"use client";

import { lazy } from "react";
import type { SceneDefinition } from "./types";
const EpsilonNCompareScene = lazy(() => import("./scenes/epsilon-n-compare").then(module => ({ default: module.EpsilonNCompareScene })));
const TaylorApproxScene = lazy(() => import("./scenes/taylor-approx").then(module => ({ default: module.TaylorApproxScene })));
const LinearTransformScene = lazy(() => import("./scenes/linear-transform").then(module => ({ default: module.LinearTransformScene })));
const ShmPhasorScene = lazy(() => import("./scenes/shm-phasor").then(module => ({ default: module.ShmPhasorScene })));
const StandingWaveScene = lazy(() => import("./scenes/standing-wave").then(module => ({ default: module.StandingWaveScene })));
const DijkstraStepScene = lazy(() => import("./scenes/dijkstra-step").then(module => ({ default: module.DijkstraStepScene })));
const RecursionStackScene = lazy(() => import("./scenes/recursion-stack").then(module => ({ default: module.RecursionStackScene })));
const LinkedListInsertScene = lazy(() => import("./scenes/linked-list-insert").then(module => ({ default: module.LinkedListInsertScene })));
const QuadraticPrincipalAxesScene = lazy(() => import("./scenes/quadratic-principal-axes").then(module => ({ default: module.QuadraticPrincipalAxesScene })));
const EulerHandshakeScene = lazy(() => import("./scenes/euler-handshake").then(module => ({ default: module.EulerHandshakeScene })));
const RiemannSumIntegralScene = lazy(() => import("./scenes/riemann-sum-integral").then(module => ({ default: module.RiemannSumIntegralScene })));
const YoungInterferenceScene = lazy(() => import("./scenes/young-interference").then(module => ({ default: module.YoungInterferenceScene })));

const BUILTIN_SCENES: readonly SceneDefinition[] = [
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
