/**
 * Pure mathematical, physical, and algorithmic models shared by interactive scenes
 * and unit verification scripts (zero DOM dependency).
 */

/* ===================== 1. epsilon-n-compare ===================== */

export function ex1Sequence(n: number): number {
  return (n * n - n + 2) / (3 * n * n + 2 * n - 4);
}

/** Lecture 04 Ex.1 threshold: N = max(2, floor(5 / (9 * eps)) + 1). */
export function ex1ThresholdN(eps: number): number {
  const safeEps = Math.max(1e-12, eps);
  return Math.max(2, Math.floor(5 / (9 * safeEps) + 1e-12) + 1);
}

export function alternatingSign(n: number): number {
  return n % 2 === 0 ? 1 : -1;
}

/* ===================== 2. taylor-approx ===================== */

export type TaylorFnId = "sin" | "cos" | "exp" | "ln1p";

export function factorial(k: number): number {
  let acc = 1;
  for (let i = 2; i <= k; i++) acc *= i;
  return acc;
}

export function evalTaylorTarget(fn: TaylorFnId, x: number): number {
  switch (fn) {
    case "sin":
      return Math.sin(x);
    case "cos":
      return Math.cos(x);
    case "exp":
      return Math.exp(x);
    case "ln1p":
      return x > -1 ? Math.log(1 + x) : Number.NaN;
  }
}

export function evalMaclaurinPoly(fn: TaylorFnId, order: number, x: number): number {
  let sum = 0;
  switch (fn) {
    case "sin": {
      for (let k = 0; 2 * k + 1 <= order; k++) {
        const p = 2 * k + 1;
        sum += ((k % 2 === 0 ? 1 : -1) * Math.pow(x, p)) / factorial(p);
      }
      return sum;
    }
    case "cos": {
      for (let k = 0; 2 * k <= order; k++) {
        const p = 2 * k;
        sum += ((k % 2 === 0 ? 1 : -1) * Math.pow(x, p)) / factorial(p);
      }
      return sum;
    }
    case "exp": {
      for (let k = 0; k <= order; k++) {
        sum += Math.pow(x, k) / factorial(k);
      }
      return sum;
    }
    case "ln1p": {
      for (let k = 1; k <= order; k++) {
        sum += ((k % 2 === 1 ? 1 : -1) * Math.pow(x, k)) / k;
      }
      return sum;
    }
  }
}

/* ===================== 3. linear-transform ===================== */

/** Column-major 2x2 matrix: col1 = (a, c), col2 = (b, d). */
export interface Mat2 {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Eigen2Result {
  kind: "distinct" | "repeated-scalar" | "repeated-defective" | "complex";
  det: number;
  trace: number;
  discriminant: number;
  realPart?: number;
  imagPart?: number;
  eigenpairs: Array<{ value: number; dir: [number, number] }>;
}

export function det2(m: Mat2): number {
  return m.a * m.d - m.b * m.c;
}

export function trace2(m: Mat2): number {
  return m.a + m.d;
}

export function applyMat2(m: Mat2, x: number, y: number): [number, number] {
  return [m.a * x + m.b * y, m.c * x + m.d * y];
}

function unitVec(x: number, y: number): [number, number] {
  const len = Math.hypot(x, y) || 1;
  // Normalize sign so eigenline orientation stays stable while dragging.
  const sign = x < -1e-6 || (Math.abs(x) <= 1e-6 && y < 0) ? -1 : 1;
  return [(sign * x) / len, (sign * y) / len];
}

function nullspaceDir2(m: Mat2, lambda: number): [number, number] | null {
  const r1x = m.a - lambda;
  const r1y = m.b;
  const r2x = m.c;
  const r2y = m.d - lambda;
  const n1 = Math.hypot(r1x, r1y);
  const n2 = Math.hypot(r2x, r2y);
  if (n1 < 1e-6 && n2 < 1e-6) return null;
  return n1 >= n2 ? unitVec(-r1y, r1x) : unitVec(-r2y, r2x);
}

export function analyzeEigen2(m: Mat2): Eigen2Result {
  const tr = trace2(m);
  const dt = det2(m);
  const disc = tr * tr - 4 * dt;

  if (disc < -1e-5) {
    return {
      kind: "complex",
      det: dt,
      trace: tr,
      discriminant: disc,
      realPart: tr / 2,
      imagPart: Math.sqrt(-disc) / 2,
      eigenpairs: [],
    };
  }

  if (Math.abs(disc) <= 1e-5) {
    const lambda = tr / 2;
    const dir = nullspaceDir2(m, lambda);
    if (!dir) {
      return {
        kind: "repeated-scalar",
        det: dt,
        trace: tr,
        discriminant: 0,
        eigenpairs: [
          { value: lambda, dir: [1, 0] },
          { value: lambda, dir: [0, 1] },
        ],
      };
    }
    return {
      kind: "repeated-defective",
      det: dt,
      trace: tr,
      discriminant: 0,
      eigenpairs: [{ value: lambda, dir }],
    };
  }

  const root = Math.sqrt(disc);
  const l1 = (tr - root) / 2;
  const l2 = (tr + root) / 2;
  const v1 = nullspaceDir2(m, l1) ?? [1, 0];
  const v2 = nullspaceDir2(m, l2) ?? [0, 1];
  return {
    kind: "distinct",
    det: dt,
    trace: tr,
    discriminant: disc,
    eigenpairs: [
      { value: l1, dir: v1 },
      { value: l2, dir: v2 },
    ],
  };
}

/* ===================== 4. shm-phasor ===================== */

export interface ShmStateSnapshot {
  phaseRad: number;
  x: number;
  v: number;
  a: number;
  quadrant: 1 | 2 | 3 | 4;
  deltaToPosMaxRad: number;
  deltaToEquilibriumRad: number;
}

export function normalizeAngle(rad: number): number {
  let r = rad % (Math.PI * 2);
  if (r <= -Math.PI) r += Math.PI * 2;
  if (r > Math.PI) r -= Math.PI * 2;
  return r;
}

export function positiveMod2Pi(rad: number): number {
  const twoPi = Math.PI * 2;
  const r = ((rad % twoPi) + twoPi) % twoPi;
  return r;
}

export function evalShm(A: number, omega: number, phi0Rad: number, t: number): ShmStateSnapshot {
  const phaseRad = phi0Rad + omega * t;
  const x = A * Math.cos(phaseRad);
  const v = -A * omega * Math.sin(phaseRad);
  const a = -omega * omega * x;

  const norm = positiveMod2Pi(phaseRad);
  const quadrant: 1 | 2 | 3 | 4 =
    norm < Math.PI / 2 ? 1 : norm < Math.PI ? 2 : norm < (3 * Math.PI) / 2 ? 3 : 4;

  // Shortest positive CCW turn from initial phi0Rad to phase 0 (+A) and to pi/2 or 3pi/2 (x = 0)
  const initMod = positiveMod2Pi(phi0Rad);
  const rawPosMax = (Math.PI * 2 - initMod) % (Math.PI * 2);
  const deltaToPosMaxRad = rawPosMax < 1e-6 ? 0 : rawPosMax;

  const toHalfPi = (Math.PI / 2 - initMod + Math.PI * 2) % (Math.PI * 2);
  const toThreeHalfPi = ((3 * Math.PI) / 2 - initMod + Math.PI * 2) % (Math.PI * 2);
  const deltaToEquilibriumRad = Math.min(
    toHalfPi < 1e-6 ? Math.PI : toHalfPi,
    toThreeHalfPi < 1e-6 ? Math.PI : toThreeHalfPi,
  );

  return {
    phaseRad,
    x,
    v,
    a,
    quadrant,
    deltaToPosMaxRad,
    deltaToEquilibriumRad,
  };
}

/* ===================== 5. standing-wave ===================== */

export interface StandingWaveSample {
  y1: number;
  y2: number;
  y: number;
  envelope: number;
}

/**
 * Standing wave from Physics 7.7.6:
 * y1 = A cos(2pi (t/T - x/lambda)), y2 = A cos(2pi (t/T + x/lambda)),
 * y = y1 + y2 = 2A cos(2pi x/lambda) cos(2pi t/T).
 */
export function evalStandingWave(A: number, xOverLambda: number, tOverT: number): StandingWaveSample {
  const twoPi = Math.PI * 2;
  const y1 = A * Math.cos(twoPi * (tOverT - xOverLambda));
  const y2 = A * Math.cos(twoPi * (tOverT + xOverLambda));
  const y = 2 * A * Math.cos(twoPi * xOverLambda) * Math.cos(twoPi * tOverT);
  const envelope = Math.abs(2 * A * Math.cos(twoPi * xOverLambda));
  return { y1, y2, y, envelope };
}

/* ===================== 6. dijkstra-step ===================== */

export type DijkstraVertexId = "u" | "a" | "b" | "c" | "d" | "v";

export interface DijkstraEdge {
  from: DijkstraVertexId;
  to: DijkstraVertexId;
  weight: number;
}

export interface DijkstraStepSnapshot {
  stepIndex: number;
  settled: DijkstraVertexId[];
  current: DijkstraVertexId | null;
  dist: Record<DijkstraVertexId, number>;
  prev: Record<DijkstraVertexId, DijkstraVertexId | null>;
  relaxedEdges: Array<{ from: DijkstraVertexId; to: DijkstraVertexId; improved: boolean }>;
  noteZh: string;
  noteEn: string;
}

export const DIJKSTRA_VERTICES: readonly DijkstraVertexId[] = ["u", "a", "b", "c", "d", "v"];

export function buildDijkstraEdges(cdWeight: 3 | 1 = 3): DijkstraEdge[] {
  return [
    { from: "u", to: "a", weight: 2 },
    { from: "u", to: "c", weight: 1 },
    { from: "a", to: "d", weight: 1 },
    { from: "c", to: "d", weight: cdWeight },
    { from: "a", to: "b", weight: 3 },
    { from: "b", to: "v", weight: 2 },
    { from: "d", to: "v", weight: 2 },
  ];
}

export function computeDijkstraSteps(cdWeight: 3 | 1 = 3): DijkstraStepSnapshot[] {
  const edges = buildDijkstraEdges(cdWeight);
  const adj = new Map<DijkstraVertexId, Array<{ to: DijkstraVertexId; weight: number }>>();
  for (const v of DIJKSTRA_VERTICES) adj.set(v, []);
  for (const e of edges) {
    adj.get(e.from)!.push({ to: e.to, weight: e.weight });
    adj.get(e.to)!.push({ to: e.from, weight: e.weight });
  }

  const dist: Record<DijkstraVertexId, number> = {
    u: 0,
    a: Infinity,
    b: Infinity,
    c: Infinity,
    d: Infinity,
    v: Infinity,
  };
  const prev: Record<DijkstraVertexId, DijkstraVertexId | null> = {
    u: null,
    a: null,
    b: null,
    c: null,
    d: null,
    v: null,
  };
  const settled: DijkstraVertexId[] = ["u"];
  const steps: DijkstraStepSnapshot[] = [];

  const pushSnap = (
    current: DijkstraVertexId | null,
    relaxedEdges: Array<{ from: DijkstraVertexId; to: DijkstraVertexId; improved: boolean }>,
    noteZh: string,
    noteEn: string,
  ) => {
    steps.push({
      stepIndex: steps.length,
      settled: [...settled],
      current,
      dist: { ...dist },
      prev: { ...prev },
      relaxedEdges,
      noteZh,
      noteEn,
    });
  };

  pushSnap(
    "u",
    [],
    "步骤 (1)：初始化 L(u) = 0，其余结点标号为 +∞，S = {u}。",
    "Step (1): Initialize L(u) = 0, all other labels +∞, S = {u}.",
  );

  // Step (2): relax neighbors of u
  const initRelaxed: Array<{ from: DijkstraVertexId; to: DijkstraVertexId; improved: boolean }> = [];
  for (const { to, weight } of adj.get("u")!) {
    if (dist.u + weight < dist[to]) {
      dist[to] = dist.u + weight;
      prev[to] = "u";
      initRelaxed.push({ from: "u", to, improved: true });
    }
  }
  pushSnap(
    "u",
    initRelaxed,
    "步骤 (2)：松弛 u 的邻接点，更新 L(a) = 2，L(c) = 1。",
    "Step (2): Relax neighbors of u -> L(a) = 2, L(c) = 1.",
  );

  while (!settled.includes("v")) {
    let pick: DijkstraVertexId | null = null;
    let best = Infinity;
    for (const v of DIJKSTRA_VERTICES) {
      if (settled.includes(v)) continue;
      if (dist[v] < best || (dist[v] === best && v === "v")) {
        best = dist[v];
        pick = v;
      }
    }
    if (!pick) break;
    settled.push(pick);

    const relaxed: Array<{ from: DijkstraVertexId; to: DijkstraVertexId; improved: boolean }> = [];
    const updatesZh: string[] = [];
    const updatesEn: string[] = [];

    if (pick !== "v") {
      for (const { to, weight } of adj.get(pick)!) {
        if (settled.includes(to)) continue;
        const cand = dist[pick] + weight;
        if (cand < dist[to]) {
          const oldVal = Number.isFinite(dist[to]) ? String(dist[to]) : "+∞";
          dist[to] = cand;
          prev[to] = pick;
          relaxed.push({ from: pick, to, improved: true });
          updatesZh.push(`L(${to}): ${oldVal} → ${cand}`);
          updatesEn.push(`L(${to}): ${oldVal} → ${cand}`);
        } else {
          relaxed.push({ from: pick, to, improved: false });
        }
      }
    }

    const stepNum = steps.length + 1;
    if (pick === "v") {
      const path = reconstructDijkstraPath(prev, "v").join(" → ");
      pushSnap(
        pick,
        relaxed,
        `步骤 (${stepNum})：v 加入 S，算法结束；最短路径 ${path}，总长 ${dist.v}。`,
        `Step (${stepNum}): v enters S; done. Shortest path ${path}, length ${dist.v}.`,
      );
    } else if (updatesZh.length > 0) {
      pushSnap(
        pick,
        relaxed,
        `步骤 (${stepNum})：选未确定最小标号 ${pick} (L=${dist[pick]}) 加入 S，松弛更新 ${updatesZh.join("，")}。`,
        `Step (${stepNum}): Pick min unsettled ${pick} (L=${dist[pick]}), relax ${updatesEn.join(", ")}.`,
      );
    } else {
      pushSnap(
        pick,
        relaxed,
        `步骤 (${stepNum})：选未确定最小标号 ${pick} (L=${dist[pick]}) 加入 S，无更短路径可更新。`,
        `Step (${stepNum}): Pick min unsettled ${pick} (L=${dist[pick]}), no shorter label found.`,
      );
    }
  }

  return steps;
}

export function reconstructDijkstraPath(
  prev: Record<DijkstraVertexId, DijkstraVertexId | null>,
  target: DijkstraVertexId,
): DijkstraVertexId[] {
  const path: DijkstraVertexId[] = [];
  let cur: DijkstraVertexId | null = target;
  let guard = 0;
  while (cur && guard < 10) {
    path.unshift(cur);
    cur = prev[cur];
    guard++;
  }
  return path;
}

/* ===================== 7. recursion-stack ===================== */

export interface StackFrameInfo {
  n: number;
  addrHex: string;
  status: "waiting" | "base" | "returning";
  returnVal?: number;
}

export interface RecursionTraceStep {
  stepIndex: number;
  phase: "call" | "base" | "return";
  frames: StackFrameInfo[];
  activeLine: 1 | 2 | 3 | 4;
  returnedFrom?: { n: number; value: number };
  noteZh: string;
  noteEn: string;
}

export function buildFactorialTrace(inputN: number): RecursionTraceStep[] {
  const nClamped = Math.max(1, Math.min(5, Math.round(inputN)));
  const steps: RecursionTraceStep[] = [];
  const stack: StackFrameInfo[] = [];
  const addrOf = (depth: number) =>
    `0x${(0x0fffa00 - depth * 0x100).toString(16).toUpperCase()}`;

  // Push phase
  for (let cur = nClamped; cur >= 0; cur--) {
    const depth = nClamped - cur;
    const isBase = cur === 0;
    stack.push({
      n: cur,
      addrHex: addrOf(depth),
      status: isBase ? "base" : "waiting",
      returnVal: isBase ? 1 : undefined,
    });
    steps.push({
      stepIndex: steps.length,
      phase: isBase ? "base" : "call",
      frames: stack.map((f) => ({ ...f })),
      activeLine: isBase ? 2 : 3,
      noteZh: isBase
        ? `压入 F(0)（基例）：满足 n == 0，直接返回 1，不再向下调用。`
        : `压入 F(${cur})：停在 return ${cur} * F(${cur - 1})，等待下一层返回。`,
      noteEn: isBase
        ? `Push F(0) (base case): n == 0, return 1 immediately.`
        : `Push F(${cur}): pauses at return ${cur} * F(${cur - 1}), awaiting child frame.`,
    });
  }

  // Unwind / return phase
  let childVal = 1;
  stack.pop(); // pop F(0)
  for (let cur = 1; cur <= nClamped; cur++) {
    const result = cur * childVal;
    const top = stack[stack.length - 1];
    top.status = "returning";
    top.returnVal = result;
    steps.push({
      stepIndex: steps.length,
      phase: "return",
      frames: stack.map((f) => ({ ...f })),
      activeLine: 4,
      returnedFrom: { n: cur - 1, value: childVal },
      noteZh: `F(${cur - 1}) 返回 ${childVal} → F(${cur}) 完成 ${cur} × ${childVal} = ${result} 并出栈。`,
      noteEn: `F(${cur - 1}) returns ${childVal} → F(${cur}) computes ${cur} × ${childVal} = ${result}.`,
    });
    childVal = result;
    stack.pop();
  }

  return steps;
}

/* ===================== 8. linked-list-insert ===================== */

export type ListNodeId = "A" | "B" | "C" | "S";
export type InsertMode = "correct" | "wrong";

export interface LinkedListInsertState {
  mode: InsertMode;
  step: 0 | 1 | 2;
  nextOf: Record<ListNodeId, ListNodeId | null>;
  orphaned: ListNodeId[];
  hasSelfLoop: boolean;
  codeLineZh: string;
  codeLineEn: string;
  noteZh: string;
  noteEn: string;
}

export function getLinkedListInsertState(
  mode: InsertMode,
  step: 0 | 1 | 2,
): LinkedListInsertState {
  if (step === 0) {
    return {
      mode,
      step: 0,
      nextOf: { A: "B", B: "C", C: null, S: null },
      orphaned: [],
      hasSelfLoop: false,
      codeLineZh: "初始状态：p 指向 B，新结点 s 已创建",
      codeLineEn: "Initial: p points to B, new node s is allocated",
      noteZh: "目标：在 *p (B) 之后插入新结点 *s，使链表成为 A → B → S → C。",
      noteEn: "Goal: insert *s after *p (B) to form A → B → S → C.",
    };
  }

  if (mode === "correct") {
    if (step === 1) {
      return {
        mode,
        step: 1,
        nextOf: { A: "B", B: "C", C: null, S: "C" },
        orphaned: [],
        hasSelfLoop: false,
        codeLineZh: "第 1 步：s->next = p->next;",
        codeLineEn: "Step 1: s->next = p->next;",
        noteZh: "先接后断：让 s->next 接管 B 原来的后继 C，此时 C 有两处引用，绝不会丢失。",
        noteEn: "Link tail first: s->next takes over C before p->next changes, so C stays reachable.",
      };
    }
    return {
      mode,
      step: 2,
      nextOf: { A: "B", B: "S", C: null, S: "C" },
      orphaned: [],
      hasSelfLoop: false,
      codeLineZh: "第 2 步：p->next = s;",
      codeLineEn: "Step 2: p->next = s;",
      noteZh: "再改前驱：p->next 改指 s，链表变为 A → B → S → C，插入成功。",
      noteEn: "Relink predecessor: p->next now points to s. List becomes A → B → S → C.",
    };
  }

  // mode === "wrong"
  if (step === 1) {
    return {
      mode,
      step: 1,
      nextOf: { A: "B", B: "S", C: null, S: null },
      orphaned: ["C"],
      hasSelfLoop: false,
      codeLineZh: "错误第 1 步：p->next = s;",
      codeLineEn: "Wrong Step 1: p->next = s;",
      noteZh: "断链事故！提前覆盖了 p->next，原后继 C 失去唯一入口变成孤立结点（内存泄漏）。",
      noteEn: "Broken chain! Overwriting p->next early orphans C (memory leak).",
    };
  }
  return {
    mode,
    step: 2,
    nextOf: { A: "B", B: "S", C: null, S: "S" },
    orphaned: ["C"],
    hasSelfLoop: true,
    codeLineZh: "错误第 2 步：s->next = p->next; // 此时 p->next == s",
    codeLineEn: "Wrong Step 2: s->next = p->next; // p->next is already s!",
    noteZh: "自环死循环！由于 p->next 已经等于 s，此句等价于 s->next = s，遍历将无限循环且 C 永久丢失。",
    noteEn: "Self-loop! Because p->next is now s, s->next = s creates an infinite cycle and C is lost.",
  };
}

/* ===================== 9. ode-phase-field ===================== */

export interface PlaneBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export type OdePresetId = "damped-pendulum" | "harmonic" | "saddle" | "lotka-volterra";

export interface OdePresetMeta {
  id: OdePresetId;
  zh: string;
  en: string;
  xLabel: string;
  yLabel: string;
  bounds: PlaneBounds;
  paramMin: number;
  paramMax: number;
  paramStep: number;
  paramDefault: number;
  paramZh: string;
  paramEn: string;
  defaultState: [number, number];
  dt: number;
  maxSteps: number;
  backSteps: number;
}

export const ODE_PRESETS: readonly OdePresetMeta[] = [
  {
    id: "damped-pendulum",
    zh: "阻尼摆",
    en: "Damped pendulum",
    xLabel: "θ",
    yLabel: "ω",
    bounds: { xMin: -4.35, xMax: 4.35, yMin: -3.1, yMax: 3.1 },
    paramMin: 0,
    paramMax: 1.5,
    paramStep: 0.05,
    paramDefault: 0.35,
    paramZh: "阻尼 μ",
    paramEn: "Damping μ",
    defaultState: [2.3, 0],
    dt: 0.04,
    maxSteps: 520,
    backSteps: 180,
  },
  {
    id: "harmonic",
    zh: "谐振子",
    en: "Harmonic oscillator",
    xLabel: "x",
    yLabel: "v",
    bounds: { xMin: -3.3, xMax: 3.3, yMin: -3.1, yMax: 3.1 },
    paramMin: 0,
    paramMax: 1.5,
    paramStep: 0.05,
    paramDefault: 0.15,
    paramZh: "阻尼 μ",
    paramEn: "Damping μ",
    defaultState: [2.35, 0],
    dt: 0.05,
    maxSteps: 480,
    backSteps: 160,
  },
  {
    id: "saddle",
    zh: "鞍点",
    en: "Saddle point",
    xLabel: "x",
    yLabel: "y",
    bounds: { xMin: -3.3, xMax: 3.3, yMin: -3.1, yMax: 3.1 },
    paramMin: 0.25,
    paramMax: 2.5,
    paramStep: 0.05,
    paramDefault: 1,
    paramZh: "收缩率 a",
    paramEn: "Contraction a",
    defaultState: [1.45, 2.25],
    dt: 0.03,
    maxSteps: 200,
    backSteps: 140,
  },
  {
    id: "lotka-volterra",
    zh: "Lotka–Volterra",
    en: "Lotka–Volterra",
    xLabel: "x",
    yLabel: "y",
    bounds: { xMin: 0, xMax: 4.6, yMin: 0, yMax: 4.4 },
    paramMin: 0.5,
    paramMax: 2,
    paramStep: 0.05,
    paramDefault: 1.2,
    paramZh: "猎物增长率 α",
    paramEn: "Prey growth α",
    defaultState: [1.8, 0.9],
    dt: 0.03,
    maxSteps: 720,
    backSteps: 180,
  },
];

export function getOdePreset(id: OdePresetId): OdePresetMeta {
  return ODE_PRESETS.find((p) => p.id === id) ?? ODE_PRESETS[0];
}

/** Autonomous planar vector field (x', y') for each preset. */
export function odeField(
  id: OdePresetId,
  x: number,
  y: number,
  param: number,
): [number, number] {
  switch (id) {
    case "damped-pendulum":
      // θ'' = −μθ' − sin θ, state (θ, ω)
      return [y, -param * y - Math.sin(x)];
    case "harmonic":
      // x'' = −x − μx', state (x, v)
      return [y, -x - param * y];
    case "saddle":
      // x' = x, y' = −a y
      return [x, -param * y];
    case "lotka-volterra":
      // x' = αx − xy, y' = xy − y
      return [param * x - x * y, x * y - y];
  }
}

/** One Heun (RK2 / improved Euler) step. dt may be negative for backward tracing. */
export function heunStep(
  id: OdePresetId,
  param: number,
  x: number,
  y: number,
  dt: number,
): [number, number] {
  const [k1x, k1y] = odeField(id, x, y, param);
  const [k2x, k2y] = odeField(id, x + dt * k1x, y + dt * k1y, param);
  return [x + (dt / 2) * (k1x + k2x), y + (dt / 2) * (k1y + k2y)];
}

/**
 * Integrate a Heun trajectory from (x0, y0). Stops on divergence, leaving the
 * plot bounds (with a small margin), or settling near an equilibrium.
 */
export function odeTrajectory(
  id: OdePresetId,
  param: number,
  x0: number,
  y0: number,
  dt: number,
  steps: number,
  bounds?: PlaneBounds,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [[x0, y0]];
  let x = x0;
  let y = y0;
  let stillCount = 0;
  const marginX = bounds ? (bounds.xMax - bounds.xMin) * 0.08 : Infinity;
  const marginY = bounds ? (bounds.yMax - bounds.yMin) * 0.08 : Infinity;
  for (let i = 0; i < steps; i++) {
    const [nx, ny] = heunStep(id, param, x, y, dt);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) break;
    if (Math.abs(nx) > 1e5 || Math.abs(ny) > 1e5) break;
    x = nx;
    y = ny;
    pts.push([x, y]);
    if (
      bounds &&
      (x < bounds.xMin - marginX ||
        x > bounds.xMax + marginX ||
        y < bounds.yMin - marginY ||
        y > bounds.yMax + marginY)
    ) {
      break;
    }
    const [vx, vy] = odeField(id, x, y, param);
    if (Math.hypot(vx, vy) < 1e-3) {
      stillCount++;
      if (stillCount >= 8) break;
    } else {
      stillCount = 0;
    }
  }
  return pts;
}

export type OdeEquilibriumKind =
  | "center"
  | "spiral-sink"
  | "node-sink"
  | "saddle";

export interface OdeEquilibrium {
  x: number;
  y: number;
  kind: OdeEquilibriumKind;
}

export function odeEquilibriumLabel(kind: OdeEquilibriumKind, lang: "zh" | "en"): string {
  const labels: Record<OdeEquilibriumKind, { zh: string; en: string }> = {
    center: { zh: "中心", en: "center" },
    "spiral-sink": { zh: "稳定螺旋汇", en: "stable spiral" },
    "node-sink": { zh: "稳定结点", en: "stable node" },
    saddle: { zh: "鞍点", en: "saddle" },
  };
  return lang === "en" ? labels[kind].en : labels[kind].zh;
}

export function odeEquilibria(id: OdePresetId, param: number): OdeEquilibrium[] {
  switch (id) {
    case "damped-pendulum": {
      const kind: OdeEquilibriumKind =
        Math.abs(param) < 1e-6 ? "center" : param < 2 ? "spiral-sink" : "node-sink";
      return [
        { x: -Math.PI, y: 0, kind: "saddle" },
        { x: 0, y: 0, kind },
        { x: Math.PI, y: 0, kind: "saddle" },
      ];
    }
    case "harmonic": {
      const kind: OdeEquilibriumKind =
        Math.abs(param) < 1e-6 ? "center" : param < 2 ? "spiral-sink" : "node-sink";
      return [{ x: 0, y: 0, kind }];
    }
    case "saddle":
      return [{ x: 0, y: 0, kind: "saddle" }];
    case "lotka-volterra":
      return [
        { x: 0, y: 0, kind: "saddle" },
        { x: 1, y: param, kind: "center" },
      ];
  }
}

/** Energy / conserved quantity for presets that possess one. */
export function odeEnergy(
  id: OdePresetId,
  x: number,
  y: number,
  param: number,
): { value: number; labelZh: string; labelEn: string } | null {
  switch (id) {
    case "damped-pendulum":
      return {
        value: 0.5 * y * y + (1 - Math.cos(x)),
        labelZh: "能量 E = ½ω² + 1 − cos θ",
        labelEn: "Energy E = ½ω² + 1 − cos θ",
      };
    case "harmonic":
      return {
        value: 0.5 * (x * x + y * y),
        labelZh: "能量 E = ½(x² + v²)",
        labelEn: "Energy E = ½(x² + v²)",
      };
    case "lotka-volterra":
      if (x <= 0 || y <= 0) return null;
      return {
        value: x - Math.log(x) + y - param * Math.log(y),
        labelZh: "守恒量 H = x − ln x + y − α ln y",
        labelEn: "Invariant H = x − ln x + y − α ln y",
      };
    case "saddle":
      return null;
  }
}

export interface OdeAnalysis {
  kind: OdeEquilibriumKind;
  conserved: boolean;
  summaryZh: string;
  summaryEn: string;
}

/** Linearised stability & energy summary for the preset at the given parameter. */
export function analyzeOde(id: OdePresetId, param: number): OdeAnalysis {
  switch (id) {
    case "damped-pendulum": {
      if (Math.abs(param) < 1e-6) {
        return {
          kind: "center",
          conserved: true,
          summaryZh: "无阻尼保守摆：原点为稳定中心，±π 为鞍点，能量 E 守恒",
          summaryEn: "Undamped conservative pendulum: center at 0, saddles at ±π; energy E conserved",
        };
      }
      const critical = Math.abs(param - 2) < 1e-9;
      const kind: OdeEquilibriumKind = param < 2 ? "spiral-sink" : "node-sink";
      const regimeZh = critical ? "临界阻尼" : param < 2 ? "欠阻尼" : "过阻尼";
      const regimeEn = critical ? "Critically damped" : param < 2 ? "Underdamped" : "Overdamped";
      return {
        kind,
        conserved: false,
        summaryZh: `${regimeZh}：原点为${param < 2 ? "稳定螺旋汇" : "稳定结点"}，±π 为鞍点；dE/dt = −μω² < 0`,
        summaryEn: `${regimeEn}: ${param < 2 ? "stable spiral" : "stable node (non-rotating)"} at 0, saddles at ±π; dE/dt = −μω² < 0`,
      };
    }
    case "harmonic": {
      if (Math.abs(param) < 1e-6) {
        return {
          kind: "center",
          conserved: true,
          summaryZh: "无阻尼简谐：原点为中心，圆形闭合轨道，E = ½(x² + v²) 守恒",
          summaryEn: "Undamped SHM: center at origin with closed circular orbits; E = ½(x² + v²) conserved",
        };
      }
      const critical = Math.abs(param - 2) < 1e-9;
      const kind: OdeEquilibriumKind = param < 2 ? "spiral-sink" : "node-sink";
      const regimeZh = critical ? "临界阻尼" : param < 2 ? "欠阻尼" : "过阻尼";
      const regimeEn = critical ? "Critically damped" : param < 2 ? "Underdamped" : "Overdamped";
      return {
        kind,
        conserved: false,
        summaryZh: `${regimeZh}谐振：原点为${param < 2 ? "稳定螺旋汇" : "稳定结点"}，dE/dt = −μv² < 0`,
        summaryEn: `${regimeEn} oscillator: ${param < 2 ? "stable spiral" : "stable node (non-rotating)"} at origin; dE/dt = −μv² < 0`,
      };
    }
    case "saddle": {
      return {
        kind: "saddle",
        conserved: false,
        summaryZh: `线性鞍点：沿 x 按 e^t 增长、沿 y 按 e^(−${param.toFixed(2)}t) 收缩`,
        summaryEn: `Linear saddle: grows as e^t along x and contracts as e^(−${param.toFixed(2)}t) along y`,
      };
    }
    case "lotka-volterra": {
      return {
        kind: "center",
        conserved: true,
        summaryZh: `守恒系统：内点平衡 (1, α=${param.toFixed(2)}) 为中心，闭合轨道，H 守恒`,
        summaryEn: `Conservative system: interior equilibrium (1, α=${param.toFixed(2)}) is a center with closed orbits; H conserved`,
      };
    }
  }
}

export interface OdeNullclines {
  dxZero: Array<Array<[number, number]>>;
  dyZero: Array<Array<[number, number]>>;
}

/** Sampled nullclines within the plot bounds for subtle phase-portrait overlays. */
export function odeNullclines(
  id: OdePresetId,
  param: number,
  bounds: PlaneBounds,
): OdeNullclines {
  const dxZero: Array<Array<[number, number]>> = [];
  const dyZero: Array<Array<[number, number]>> = [];
  const { xMin, xMax, yMin, yMax } = bounds;
  const samples = 96;

  const sampleCurve = (f: (x: number) => number): void => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= samples; i++) {
      const x = xMin + ((xMax - xMin) * i) / samples;
      const y = f(x);
      if (!Number.isFinite(y)) {
        if (pts.length > 1) dyZero.push(pts.splice(0));
        else pts.length = 0;
        continue;
      }
      if (y < yMin - 1 || y > yMax + 1) {
        if (pts.length > 1) dyZero.push(pts.splice(0));
        else pts.length = 0;
        continue;
      }
      pts.push([x, y]);
    }
    if (pts.length > 1) dyZero.push(pts);
  };

  switch (id) {
    case "damped-pendulum":
      dxZero.push([
        [xMin, 0],
        [xMax, 0],
      ]);
      if (Math.abs(param) < 0.04) {
        for (let k = -2; k <= 2; k++) {
          const x = k * Math.PI;
          if (x >= xMin && x <= xMax) {
            dyZero.push([
              [x, yMin],
              [x, yMax],
            ]);
          }
        }
      } else {
        sampleCurve((x) => -Math.sin(x) / param);
      }
      break;
    case "harmonic":
      dxZero.push([
        [xMin, 0],
        [xMax, 0],
      ]);
      if (Math.abs(param) < 0.04) {
        dyZero.push([
          [0, yMin],
          [0, yMax],
        ]);
      } else {
        sampleCurve((x) => -x / param);
      }
      break;
    case "saddle":
      dxZero.push([
        [0, yMin],
        [0, yMax],
      ]);
      dyZero.push([
        [xMin, 0],
        [xMax, 0],
      ]);
      break;
    case "lotka-volterra":
      dxZero.push([
        [0, yMin],
        [0, yMax],
      ]);
      if (param >= yMin && param <= yMax) {
        dxZero.push([
          [xMin, param],
          [xMax, param],
        ]);
      }
      dyZero.push([
        [xMin, 0],
        [xMax, 0],
      ]);
      if (1 >= xMin && 1 <= xMax) {
        dyZero.push([
          [1, yMin],
          [1, yMax],
        ]);
      }
      break;
  }

  return { dxZero, dyZero };
}

/* ===================== 10. gradient-descent ===================== */

export type GdPresetId = "bowl" | "ravine" | "saddle" | "rosenbrock";

export interface GdPresetMeta {
  id: GdPresetId;
  zh: string;
  en: string;
  formulaZh: string;
  formulaEn: string;
  bounds: PlaneBounds;
  defaultEta: number;
  defaultBeta: number;
  defaultStart: [number, number];
  contourLevels: readonly number[];
  heatNorm: number;
}

export const GD_PRESETS: readonly GdPresetMeta[] = [
  {
    id: "bowl",
    zh: "各向同性碗",
    en: "Isotropic bowl",
    formulaZh: "f(x, y) = ½(x² + y²)",
    formulaEn: "f(x, y) = ½(x² + y²)",
    bounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    defaultEta: 0.15,
    defaultBeta: 0.5,
    defaultStart: [2.4, 2.1],
    contourLevels: [0.2, 0.6, 1.2, 2, 3, 4.2, 5.6, 7.2],
    heatNorm: 9,
  },
  {
    id: "ravine",
    zh: "病态峡谷",
    en: "Ill-conditioned ravine",
    formulaZh: "f(x, y) = 0.2x² + 3.5y²",
    formulaEn: "f(x, y) = 0.2x² + 3.5y²",
    bounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    defaultEta: 0.09,
    defaultBeta: 0.85,
    defaultStart: [-2.5, 2.2],
    contourLevels: [0.2, 0.6, 1.2, 2, 3, 4.5, 6.5, 9, 12, 16, 21, 27],
    heatNorm: 33.3,
  },
  {
    id: "saddle",
    zh: "鞍点",
    en: "Saddle point",
    formulaZh: "f(x, y) = ½(x² − y²)",
    formulaEn: "f(x, y) = ½(x² − y²)",
    bounds: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    defaultEta: 0.1,
    defaultBeta: 0.6,
    defaultStart: [2.0, 1.4],
    contourLevels: [-4, -3, -2, -1, -0.4, 0.4, 1, 2, 3, 4],
    heatNorm: 4.5,
  },
  {
    id: "rosenbrock",
    zh: "Rosenbrock 山谷",
    en: "Rosenbrock valley",
    formulaZh: "f(x, y) = (1 − x)² + 2(y − x²)²",
    formulaEn: "f(x, y) = (1 − x)² + 2(y − x²)²",
    bounds: { xMin: -2, xMax: 2, yMin: -1.5, yMax: 2.5 },
    defaultEta: 0.03,
    defaultBeta: 0.85,
    defaultStart: [-1.2, 1.8],
    contourLevels: [0.06, 0.2, 0.5, 1, 2, 3.5, 5.5, 8, 12, 18, 28],
    heatNorm: 14,
  },
];

export function getGdPreset(id: GdPresetId): GdPresetMeta {
  return GD_PRESETS.find((p) => p.id === id) ?? GD_PRESETS[0];
}

export function gdLoss(id: GdPresetId, x: number, y: number): number {
  switch (id) {
    case "bowl":
      return 0.5 * (x * x + y * y);
    case "ravine":
      return 0.2 * x * x + 3.5 * y * y;
    case "saddle":
      return 0.5 * (x * x - y * y);
    case "rosenbrock": {
      const d = y - x * x;
      return (1 - x) * (1 - x) + 2 * d * d;
    }
  }
}

export function gdGrad(id: GdPresetId, x: number, y: number): [number, number] {
  switch (id) {
    case "bowl":
      return [x, y];
    case "ravine":
      return [0.4 * x, 7 * y];
    case "saddle":
      return [x, -y];
    case "rosenbrock": {
      const d = y - x * x;
      return [2 * (x - 1) - 8 * x * d, 4 * d];
    }
  }
}

/** Largest |eigenvalue| of the Hessian at (x, y). */
export function gdHessianMaxEig(id: GdPresetId, x: number, y: number): number {
  let hxx = 0;
  let hxy = 0;
  let hyy = 0;
  switch (id) {
    case "bowl":
      hxx = 1;
      hxy = 0;
      hyy = 1;
      break;
    case "ravine":
      hxx = 0.4;
      hxy = 0;
      hyy = 7;
      break;
    case "saddle":
      hxx = 1;
      hxy = 0;
      hyy = -1;
      break;
    case "rosenbrock": {
      hxx = 2 - 8 * y + 24 * x * x;
      hxy = -8 * x;
      hyy = 4;
      break;
    }
  }
  const mid = (hxx + hyy) / 2;
  const rad = Math.hypot((hxx - hyy) / 2, hxy);
  return Math.max(Math.abs(mid + rad), Math.abs(mid - rad));
}

/** Gradient-descent stability threshold 2 / λ_max(H). */
export function gdCriticalEta(id: GdPresetId): number {
  const [x, y] = id === "rosenbrock" ? [1, 1] : [0, 0];
  return 2 / gdHessianMaxEig(id, x, y);
}

export type GdStatus = "converged" | "diverged" | "oscillating" | "running";

export interface GdTrace {
  points: Array<[number, number]>;
  losses: number[];
  gradNorms: number[];
  status: GdStatus;
  diverged: boolean;
  converged: boolean;
}

export const GD_CONVERGE_TOL = 1e-3;
export const GD_DIVERGE_LIMIT = 1e4;

/**
 * Vanilla (β = 0) or Polyak heavy-ball momentum (β > 0) gradient descent.
 * Momentum update: v ← βv + ∇f(x), x ← x − ηv.
 */
export function runGradientDescentTrace(
  id: GdPresetId,
  start: [number, number],
  eta: number,
  beta: number,
  maxSteps: number,
): GdTrace {
  const points: Array<[number, number]> = [[start[0], start[1]]];
  const losses: number[] = [gdLoss(id, start[0], start[1])];
  let x = start[0];
  let y = start[1];
  let vx = 0;
  let vy = 0;
  let diverged = false;
  let converged = false;

  for (let step = 0; step < maxSteps; step++) {
    const [gx, gy] = gdGrad(id, x, y);
    const gnorm = Math.hypot(gx, gy);
    if (!Number.isFinite(gnorm)) {
      diverged = true;
      break;
    }
    if (gnorm < GD_CONVERGE_TOL) {
      converged = true;
      break;
    }
    if (beta > 0) {
      vx = beta * vx + gx;
      vy = beta * vy + gy;
      x -= eta * vx;
      y -= eta * vy;
    } else {
      x -= eta * gx;
      y -= eta * gy;
    }
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      Math.abs(x) > GD_DIVERGE_LIMIT ||
      Math.abs(y) > GD_DIVERGE_LIMIT
    ) {
      diverged = true;
      break;
    }
    points.push([x, y]);
    losses.push(gdLoss(id, x, y));
  }

  const gradNorms = points.map(([px, py]) => {
    const [ax, ay] = gdGrad(id, px, py);
    return Math.hypot(ax, ay);
  });
  const lastNorm = gradNorms[gradNorms.length - 1] ?? 0;
  if (lastNorm < GD_CONVERGE_TOL) converged = true;

  let oscillating = false;
  if (!diverged && !converged && points.length >= 6) {
    const tail = points.slice(-15);
    let flipsX = 0;
    let flipsY = 0;
    let prevDx = 0;
    let prevDy = 0;
    for (let i = 1; i < tail.length; i++) {
      const dx = tail[i][0] - tail[i - 1][0];
      const dy = tail[i][1] - tail[i - 1][1];
      if (i > 1) {
        if (Math.abs(dx) > 1e-9 && Math.abs(prevDx) > 1e-9 && dx * prevDx < 0) flipsX++;
        if (Math.abs(dy) > 1e-9 && Math.abs(prevDy) > 1e-9 && dy * prevDy < 0) flipsY++;
      }
      prevDx = dx;
      prevDy = dy;
    }
    const pairs = tail.length - 2;
    if (Math.max(flipsX, flipsY) >= Math.ceil(pairs * 0.6)) oscillating = true;
  }

  const status: GdStatus = diverged
    ? "diverged"
    : converged
      ? "converged"
      : oscillating
        ? "oscillating"
        : "running";

  return { points, losses, gradNorms, status, diverged, converged };
}

export function runGradientDescent(
  id: GdPresetId,
  start: [number, number],
  eta: number,
  beta: number,
  maxSteps = 200,
): { vanilla: GdTrace; momentum: GdTrace } {
  return {
    vanilla: runGradientDescentTrace(id, start, eta, 0, maxSteps),
    momentum: runGradientDescentTrace(id, start, eta, beta, maxSteps),
  };
}

export interface ContourSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Marching-squares isoline extraction for f(x, y) = level inside bounds. */
export function gdContourSegments(
  id: GdPresetId,
  level: number,
  bounds: PlaneBounds,
  resolution = 56,
): ContourSegment[] {
  const cols = resolution;
  const rows = resolution;
  const dx = (bounds.xMax - bounds.xMin) / cols;
  const dy = (bounds.yMax - bounds.yMin) / rows;
  const vals: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    const y = bounds.yMin + j * dy;
    for (let i = 0; i <= cols; i++) {
      row.push(gdLoss(id, bounds.xMin + i * dx, y) - level);
    }
    vals.push(row);
  }
  const segs: ContourSegment[] = [];
  const interp = (a: number, b: number) => (Math.abs(b - a) < 1e-12 ? 0.5 : a / (a - b));
  const push = (ax: number, ay: number, bx: number, by: number) => {
    segs.push({ x1: ax, y1: ay, x2: bx, y2: by });
  };

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const v00 = vals[j][i];
      const v10 = vals[j][i + 1];
      const v11 = vals[j + 1][i + 1];
      const v01 = vals[j + 1][i];
      const x0 = bounds.xMin + i * dx;
      const x1 = x0 + dx;
      const y0 = bounds.yMin + j * dy;
      const y1 = y0 + dy;
      const idx =
        (v00 < 0 ? 1 : 0) | (v10 < 0 ? 2 : 0) | (v11 < 0 ? 4 : 0) | (v01 < 0 ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      const bottom = (): [number, number] => [x0 + dx * interp(v00, v10), y0];
      const right = (): [number, number] => [x1, y0 + dy * interp(v10, v11)];
      const top = (): [number, number] => [x0 + dx * interp(v01, v11), y1];
      const left = (): [number, number] => [x0, y0 + dy * interp(v00, v01)];
      switch (idx) {
        case 1:
        case 14:
          push(...left(), ...bottom());
          break;
        case 2:
        case 13:
          push(...bottom(), ...right());
          break;
        case 3:
        case 12:
          push(...left(), ...right());
          break;
        case 4:
        case 11:
          push(...right(), ...top());
          break;
        case 6:
        case 9:
          push(...bottom(), ...top());
          break;
        case 7:
        case 8:
          push(...left(), ...top());
          break;
        case 5:
        case 10: {
          const vc = gdLoss(id, x0 + dx / 2, y0 + dy / 2) - level;
          const connected = (vc < 0) === (idx === 5);
          if (connected) {
            push(...left(), ...top());
            push(...bottom(), ...right());
          } else {
            push(...left(), ...bottom());
            push(...right(), ...top());
          }
          break;
        }
      }
    }
  }
  return segs;
}

/* ===================== 11. nash-payoff-matrix ===================== */

export type NashPresetId =
  | "matching-pennies"
  | "battle-of-sexes"
  | "prisoners-dilemma"
  | "stag-hunt"
  | "hawk-dove";

/**
 * 2×2 bimatrix game. Indices follow [T,L], [T,R], [B,L], [B,R]:
 * `a` holds Player 1 (row) payoffs, `b` holds Player 2 (column) payoffs.
 */
export interface PayoffMatrix2x2 {
  a: [number, number, number, number];
  b: [number, number, number, number];
}

export interface BilingualLabel {
  zh: string;
  en: string;
}

export interface NashPresetMeta {
  id: NashPresetId;
  zh: string;
  en: string;
  rowTop: BilingualLabel;
  rowBottom: BilingualLabel;
  colLeft: BilingualLabel;
  colRight: BilingualLabel;
  payoffs: PayoffMatrix2x2;
  noteZh: string;
  noteEn: string;
}

export const NASH_PRESETS: readonly NashPresetMeta[] = [
  {
    id: "matching-pennies",
    zh: "猜硬币",
    en: "Matching Pennies",
    rowTop: { zh: "正面", en: "Heads" },
    rowBottom: { zh: "反面", en: "Tails" },
    colLeft: { zh: "正面", en: "Heads" },
    colRight: { zh: "反面", en: "Tails" },
    payoffs: { a: [1, -1, -1, 1], b: [-1, 1, 1, -1] },
    noteZh: "零和博弈：无纯策略纳什均衡，唯一均衡为双方各以 1/2 随机化。",
    noteEn: "Zero-sum: no pure Nash equilibrium; only the 50–50 mixed equilibrium exists.",
  },
  {
    id: "battle-of-sexes",
    zh: "性别战",
    en: "Battle of the Sexes",
    rowTop: { zh: "歌剧", en: "Opera" },
    rowBottom: { zh: "球赛", en: "Football" },
    colLeft: { zh: "歌剧", en: "Opera" },
    colRight: { zh: "球赛", en: "Football" },
    payoffs: { a: [2, 0, 0, 1], b: [1, 0, 0, 2] },
    noteZh: "协调博弈：两个纯策略均衡 (歌剧, 歌剧)、(球赛, 球赛)，外加混合均衡 (p=2/3, q=1/3)。",
    noteEn: "Coordination game: two pure equilibria (Opera, Opera), (Football, Football) plus mixed (p=2/3, q=1/3).",
  },
  {
    id: "prisoners-dilemma",
    zh: "囚徒困境",
    en: "Prisoner's Dilemma",
    rowTop: { zh: "合作", en: "Cooperate" },
    rowBottom: { zh: "背叛", en: "Defect" },
    colLeft: { zh: "合作", en: "Cooperate" },
    colRight: { zh: "背叛", en: "Defect" },
    payoffs: { a: [3, 0, 5, 1], b: [3, 5, 0, 1] },
    noteZh: "背叛是双方的严格占优策略：唯一纳什均衡为 (背叛, 背叛)，支付 (1, 1)。",
    noteEn: "Defect strictly dominates: the unique Nash equilibrium is (Defect, Defect) with payoffs (1, 1).",
  },
  {
    id: "stag-hunt",
    zh: "猎鹿博弈",
    en: "Stag Hunt",
    rowTop: { zh: "猎鹿", en: "Stag" },
    rowBottom: { zh: "猎兔", en: "Hare" },
    colLeft: { zh: "猎鹿", en: "Stag" },
    colRight: { zh: "猎兔", en: "Hare" },
    payoffs: { a: [4, 0, 3, 2], b: [4, 3, 0, 2] },
    noteZh: "信任与风险：两个纯均衡 (猎鹿, 猎鹿) 与 (猎兔, 猎兔)，混合均衡 (p=2/3, q=2/3)。",
    noteEn: "Trust vs. risk: pure equilibria (Stag, Stag), (Hare, Hare) plus mixed (p=2/3, q=2/3).",
  },
  {
    id: "hawk-dove",
    zh: "鹰鸽博弈",
    en: "Hawk–Dove",
    rowTop: { zh: "鹰", en: "Hawk" },
    rowBottom: { zh: "鸽", en: "Dove" },
    colLeft: { zh: "鹰", en: "Hawk" },
    colRight: { zh: "鸽", en: "Dove" },
    payoffs: { a: [-2, 6, 0, 3], b: [-2, 0, 6, 3] },
    noteZh: "反协调：两个非对称纯均衡 (鹰, 鸽)、(鸽, 鹰)，混合均衡 (p=3/5, q=3/5)，支付 1.2。",
    noteEn: "Anti-coordination: pure equilibria (Hawk, Dove), (Dove, Hawk) plus mixed (p=3/5, q=3/5), payoff 1.2.",
  },
];

export function getNashPreset(id: NashPresetId): NashPresetMeta {
  return NASH_PRESETS.find((p) => p.id === id) ?? NASH_PRESETS[0];
}

export function clonePayoffs(m: PayoffMatrix2x2): PayoffMatrix2x2 {
  return { a: [...m.a] as [number, number, number, number], b: [...m.b] as [number, number, number, number] };
}

export function payoffsEqual(x: PayoffMatrix2x2, y: PayoffMatrix2x2): boolean {
  return x.a.every((v, i) => v === y.a[i]) && x.b.every((v, i) => v === y.b[i]);
}

/** Expected payoffs [u₁(p, q), u₂(p, q)]; p = P(Top), q = P(Left). */
export function expectedPayoffs(m: PayoffMatrix2x2, p: number, q: number): [number, number] {
  const [a11, a12, a21, a22] = m.a;
  const [b11, b12, b21, b22] = m.b;
  const u1 =
    p * q * a11 + p * (1 - q) * a12 + (1 - p) * q * a21 + (1 - p) * (1 - q) * a22;
  const u2 =
    p * q * b11 + p * (1 - q) * b12 + (1 - p) * q * b21 + (1 - p) * (1 - q) * b22;
  return [u1, u2];
}

/** Player 1 payoff from choosing Top (row 1) when Player 2 mixes Left with prob q. */
export function payoffIfTop(m: PayoffMatrix2x2, q: number): number {
  return q * m.a[0] + (1 - q) * m.a[1];
}

/** Player 1 payoff from choosing Bottom (row 2) when Player 2 mixes Left with prob q. */
export function payoffIfBottom(m: PayoffMatrix2x2, q: number): number {
  return q * m.a[2] + (1 - q) * m.a[3];
}

/** Player 2 payoff from choosing Left (col 1) when Player 1 mixes Top with prob p. */
export function payoffIfLeft(m: PayoffMatrix2x2, p: number): number {
  return p * m.b[0] + (1 - p) * m.b[2];
}

/** Player 2 payoff from choosing Right (col 2) when Player 1 mixes Top with prob p. */
export function payoffIfRight(m: PayoffMatrix2x2, p: number): number {
  return p * m.b[1] + (1 - p) * m.b[3];
}

export type BestResponseChoice = "first" | "second" | "indifferent";

const BR_EPS = 1e-9;

/** Player 1's best response to q: "first" = Top, "second" = Bottom. */
export function bestResponse1(m: PayoffMatrix2x2, q: number): BestResponseChoice {
  const diff = payoffIfTop(m, q) - payoffIfBottom(m, q);
  if (diff > BR_EPS) return "first";
  if (diff < -BR_EPS) return "second";
  return "indifferent";
}

/** Player 2's best response to p: "first" = Left, "second" = Right. */
export function bestResponse2(m: PayoffMatrix2x2, p: number): BestResponseChoice {
  const diff = payoffIfLeft(m, p) - payoffIfRight(m, p);
  if (diff > BR_EPS) return "first";
  if (diff < -BR_EPS) return "second";
  return "indifferent";
}

/** q at which Player 1 is indifferent between Top and Bottom (null if never / always). */
export function br1SwitchQ(m: PayoffMatrix2x2): number | null {
  const k = m.a[0] - m.a[2] - m.a[1] + m.a[3];
  if (Math.abs(k) < BR_EPS) return null;
  return (m.a[3] - m.a[1]) / k;
}

/** p at which Player 2 is indifferent between Left and Right (null if never / always). */
export function br2SwitchP(m: PayoffMatrix2x2): number | null {
  const k = m.b[0] - m.b[1] - m.b[2] + m.b[3];
  if (Math.abs(k) < BR_EPS) return null;
  return (m.b[3] - m.b[2]) / k;
}

/** Best-response improvement available to each player at (p, q). */
export function nashRegrets(m: PayoffMatrix2x2, p: number, q: number): [number, number] {
  const [u1, u2] = expectedPayoffs(m, p, q);
  const best1 = Math.max(payoffIfTop(m, q), payoffIfBottom(m, q));
  const best2 = Math.max(payoffIfLeft(m, p), payoffIfRight(m, p));
  return [Math.max(0, best1 - u1), Math.max(0, best2 - u2)];
}

export function isNashEquilibrium(
  m: PayoffMatrix2x2,
  p: number,
  q: number,
  tol = 1e-6,
): boolean {
  const [r1, r2] = nashRegrets(m, p, q);
  return r1 <= tol && r2 <= tol;
}

export interface NashEquilibrium {
  p: number;
  q: number;
  kind: "pure" | "mixed";
  payoffs: [number, number];
}

/** Enumerate pure corners (including weak/tie equilibria) plus the interior mixed NE. */
export function findNashEquilibria(m: PayoffMatrix2x2): NashEquilibrium[] {
  const out: NashEquilibrium[] = [];
  const corners: Array<[number, number]> = [
    [1, 1],
    [1, 0],
    [0, 1],
    [0, 0],
  ];
  for (const [p, q] of corners) {
    if (isNashEquilibrium(m, p, q)) {
      out.push({ p, q, kind: "pure", payoffs: expectedPayoffs(m, p, q) });
    }
  }
  const qStar = br1SwitchQ(m);
  const pStar = br2SwitchP(m);
  if (
    pStar !== null &&
    qStar !== null &&
    pStar > 1e-9 &&
    pStar < 1 - 1e-9 &&
    qStar > 1e-9 &&
    qStar < 1 - 1e-9
  ) {
    const duplicate = out.some(
      (e) => Math.abs(e.p - pStar) < 1e-6 && Math.abs(e.q - qStar) < 1e-6,
    );
    if (!duplicate) {
      out.push({
        p: pStar,
        q: qStar,
        kind: "mixed",
        payoffs: expectedPayoffs(m, pStar, qStar),
      });
    }
  }
  return out;
}

/* ===================== 12. attention-weights ===================== */

export type AttentionLang = "zh" | "en";

export const ATTENTION_TOKENS: Record<AttentionLang, readonly string[]> = {
  zh: ["河", "岸", "边", "的", "银行"],
  en: ["The", "bank", "by", "the", "river"],
};

export const ATTENTION_TOKEN_COUNT = 5;
export const ATTENTION_BASE_DIM = 8;
export const ATTENTION_DK_MIN = 1;
export const ATTENTION_DK_MAX = 128;

/**
 * Target scaled attention logits at dₖ = 8, τ = 1 (i.e. QKᵀ / √8).
 * Rows are queries, columns are keys; entries are designed so scaled attention
 * yields interpretable, non-degenerate distributions.
 */
export const ATTENTION_TARGET_LOGITS: Record<AttentionLang, readonly (readonly number[])[]> = {
  en: [
    [0.6, 1.8, 0.2, 0.4, 0.8],
    [1.2, 0.5, 0.3, 0.6, 2.6],
    [0.8, 1.6, 0.3, 0.7, 1.0],
    [1.9, 0.4, 0.2, 0.5, 1.3],
    [0.7, 2.2, 0.3, 0.4, 0.6],
  ],
  zh: [
    [0.6, 1.9, 0.9, 0.2, 0.4],
    [1.9, 0.5, 1.4, 0.2, 0.9],
    [1.0, 1.7, 0.3, 0.5, 0.4],
    [0.3, 0.8, 1.4, 0.3, 1.9],
    [0.4, 1.5, 0.3, 1.7, 0.5],
  ],
};

/** Sylvester Hadamard matrix H₈ (rows mutually orthogonal, ‖row‖² = 8). */
const HADAMARD8: readonly (readonly number[])[] = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, -1, 1, -1, 1, -1, 1, -1],
  [1, 1, -1, -1, 1, 1, -1, -1],
  [1, -1, -1, 1, 1, -1, -1, 1],
  [1, 1, 1, 1, -1, -1, -1, -1],
  [1, -1, 1, -1, -1, 1, -1, 1],
  [1, 1, -1, -1, -1, -1, 1, 1],
  [1, -1, -1, 1, -1, 1, 1, -1],
];

/** Column order that moves the constant all-ones column last, keeping dₖ < 8 informative. */
const HADAMARD_COL_ORDER = [1, 2, 3, 4, 5, 6, 7, 0] as const;

function hashUnit(seed: number): number {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Deterministic extra-dimension components (unit variance, zero mean). */
function extraComponent(tokenIdx: number, dim: number, isQuery: boolean): number {
  const seed = (isQuery ? 9173 : 4111) * (tokenIdx + 1) + dim * 7919 + 104729;
  return (hashUnit(seed) * 2 - 1) * Math.sqrt(3);
}

function clampDk(dk: number): number {
  if (!Number.isFinite(dk)) return ATTENTION_DK_MIN;
  return Math.max(ATTENTION_DK_MIN, Math.min(ATTENTION_DK_MAX, Math.round(dk)));
}

/**
 * Construct Q and K (5 × dₖ) for the sentence. The first 8 dims are derived
 * from the Hadamard basis so that Q Kᵀ = √8 · ATTENTION_TARGET_LOGITS; dims
 * 8…dₖ−1 add deterministic unit-variance components, so unscaled dot products
 * grow like √dₖ while scaled ones stay O(1).
 */
export function buildAttentionEmbeddings(
  lang: AttentionLang,
  dk: number,
): { queries: number[][]; keys: number[][] } {
  const d = clampDk(dk);
  const base = ATTENTION_TARGET_LOGITS[lang];
  const invSqrt8 = 1 / Math.sqrt(8);
  const keys: number[][] = [];
  for (let j = 0; j < ATTENTION_TOKEN_COUNT; j++) {
    const row: number[] = [];
    for (let m = 0; m < d; m++) {
      row.push(
        m < ATTENTION_BASE_DIM
          ? HADAMARD8[j][HADAMARD_COL_ORDER[m]] * invSqrt8
          : extraComponent(j, m, false),
      );
    }
    keys.push(row);
  }
  const queries: number[][] = [];
  for (let i = 0; i < ATTENTION_TOKEN_COUNT; i++) {
    const row: number[] = [];
    for (let m = 0; m < d; m++) {
      if (m < ATTENTION_BASE_DIM) {
        let acc = 0;
        for (let j = 0; j < ATTENTION_TOKEN_COUNT; j++) {
          acc += base[i][j] * HADAMARD8[j][HADAMARD_COL_ORDER[m]];
        }
        row.push(acc);
      } else {
        row.push(extraComponent(i, m, true));
      }
    }
    queries.push(row);
  }
  return { queries, keys };
}

export function softmaxRow(logits: readonly number[]): number[] {
  let max = -Infinity;
  for (const v of logits) if (v > max) max = v;
  if (!Number.isFinite(max)) return logits.map(() => 0);
  const exps = logits.map((v) => (Number.isFinite(v) ? Math.exp(v - max) : 0));
  let sum = 0;
  for (const e of exps) sum += e;
  if (sum <= 0) {
    const valid = logits.filter((v) => Number.isFinite(v)).length || 1;
    return logits.map((v) => (Number.isFinite(v) ? 1 / valid : 0));
  }
  return exps.map((e) => e / sum);
}

export interface AttentionComputation {
  dk: number;
  scaled: boolean;
  tau: number;
  causalMask: boolean;
  logits: number[][];
  weights: number[][];
  /** Row entropy in nats. */
  entropies: number[];
  maxWeights: number[];
  /** max_j pⱼ(1 − pⱼ): largest diagonal entry of the Softmax Jacobian. */
  maxJacobians: number[];
}

export function computeAttention(
  lang: AttentionLang,
  dk: number,
  scaled: boolean,
  tau: number,
  causalMask: boolean,
): AttentionComputation {
  const d = clampDk(dk);
  const safeTau = Math.max(1e-3, tau);
  const scale = (scaled ? 1 / Math.sqrt(d) : 1) / safeTau;
  const { queries, keys } = buildAttentionEmbeddings(lang, d);
  const logits: number[][] = [];
  const weights: number[][] = [];
  const entropies: number[] = [];
  const maxWeights: number[] = [];
  const maxJacobians: number[] = [];

  for (let i = 0; i < ATTENTION_TOKEN_COUNT; i++) {
    const row: number[] = [];
    for (let j = 0; j < ATTENTION_TOKEN_COUNT; j++) {
      if (causalMask && j > i) {
        row.push(-Infinity);
        continue;
      }
      const q = queries[i];
      const k = keys[j];
      let dot = 0;
      for (let m = 0; m < d; m++) dot += q[m] * k[m];
      row.push(dot * scale);
    }
    logits.push(row);
    const w = softmaxRow(row);
    weights.push(w);
    let entropy = 0;
    let pMax = 0;
    for (const p of w) {
      if (p > 0) entropy -= p * Math.log(p);
      if (p > pMax) pMax = p;
    }
    entropies.push(Math.max(0, entropy));
    maxWeights.push(pMax);
    maxJacobians.push(pMax * (1 - pMax));
  }

  return {
    dk: d,
    scaled,
    tau: safeTau,
    causalMask,
    logits,
    weights,
    entropies,
    maxWeights,
    maxJacobians,
  };
}

/** Maximum possible row entropy (nats) under the current causal setting. */
export function attentionMaxRowEntropy(queryIndex: number, causalMask: boolean): number {
  const options = causalMask
    ? Math.min(ATTENTION_TOKEN_COUNT, queryIndex + 1)
    : ATTENTION_TOKEN_COUNT;
  return Math.log(Math.max(1, options));
}
