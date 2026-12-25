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
  return Math.max(2, Math.floor(5 / (9 * eps)) + 1);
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
