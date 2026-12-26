/**
 * Pure models for the CS / AI / numerical modeling interactive scenes:
 *   1. Huffman coding (min-heap greedy merge trace, prefix codes, entropy bounds)
 *   2. AI agent loop budget (128k context window, prompt-cache prefix stability, compaction)
 *   3. Monte Carlo integration (deterministic Mulberry32 PRNG, quarter circle & curve integral)
 *
 * Zero React / DOM dependencies so Node unit tests can verify every invariant directly.
 */

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* ============================================================================
 * 1. Huffman Tree Builder — MIT Discrete Applied Mathematics Ch. 17
 * ========================================================================== */

export type HuffmanPresetId = "skewed" | "uniform" | "dyadic";

export interface HuffmanSymbolInput {
  symbol: string;
  weight: number;
}

export interface HuffmanPreset {
  id: HuffmanPresetId;
  zh: string;
  en: string;
  noteZh: string;
  noteEn: string;
  symbols: readonly HuffmanSymbolInput[];
}

export const HUFFMAN_PRESETS: readonly HuffmanPreset[] = [
  {
    id: "skewed",
    zh: "偏斜英文分布",
    en: "Skewed English",
    noteZh: "高频字母 A 占 45%，贪心合并让树的左右两侧明显不等深",
    noteEn: "High-frequency A carries 45%, so greedy merging produces a lopsided tree",
    symbols: [
      { symbol: "A", weight: 45 },
      { symbol: "B", weight: 13 },
      { symbol: "C", weight: 12 },
      { symbol: "D", weight: 16 },
      { symbol: "E", weight: 9 },
      { symbol: "F", weight: 5 },
    ],
  },
  {
    id: "uniform",
    zh: "近似均匀分布",
    en: "Near-Uniform",
    noteZh: "六个符号接近均匀，码长在 2 与 3 之间，冗余很小但大于 0",
    noteEn: "Six nearly uniform symbols get lengths 2 and 3; redundancy is tiny but positive",
    symbols: [
      { symbol: "A", weight: 20 },
      { symbol: "B", weight: 18 },
      { symbol: "C", weight: 17 },
      { symbol: "D", weight: 16 },
      { symbol: "E", weight: 15 },
      { symbol: "F", weight: 14 },
    ],
  },
  {
    id: "dyadic",
    zh: "2 的幂分布（紧致）",
    en: "Power-of-Two Dyadic",
    noteZh: "每个概率都是 2 的负整数次幂，码长恰好等于 −log₂ pᵢ，因此 L = H(X) 精确成立",
    noteEn: "Every probability is a power of 2, so lengths equal −log₂ pᵢ and L = H(X) exactly",
    symbols: [
      { symbol: "A", weight: 50 },
      { symbol: "B", weight: 25 },
      { symbol: "C", weight: 12.5 },
      { symbol: "D", weight: 6.25 },
      { symbol: "E", weight: 6.25 },
    ],
  },
];

export function getHuffmanPreset(id: HuffmanPresetId): HuffmanPreset {
  return HUFFMAN_PRESETS.find((preset) => preset.id === id) ?? HUFFMAN_PRESETS[0];
}

export interface HuffmanNode {
  id: string;
  /** Leaf symbol; null for internal merge nodes. */
  symbol: string | null;
  /** Unnormalized weight as supplied (integer or dyadic decimals); used for greedy ordering. */
  rawWeight: number;
  /** Normalized probability mass (rawWeight / totalRawWeight). */
  weight: number;
  isLeaf: boolean;
  leftId: string | null;
  rightId: string | null;
  parentId: string | null;
  /** Distance from the root (root = 0). For leaves this equals the codeword length. */
  depth: number;
  /** 0 for original leaves; merge index (1..n-1) for internal nodes. */
  createdAtStep: number;
  /** Deterministic creation order used to break weight ties (FIFO, leaves first). */
  order: number;
  /** Symbols in the subtree, left-to-right. */
  leaves: string[];
  /** Short display label: leaf symbol, or "n1", "n2", ... for internal nodes. */
  label: string;
}

export interface HuffmanMergeStep {
  /** 1-based merge step (step 0 is the initial leaf forest). */
  step: number;
  /** Smaller popped node — receives edge bit 0 (left child). */
  leftId: string;
  /** Second popped node — receives edge bit 1 (right child). */
  rightId: string;
  leftLabel: string;
  rightLabel: string;
  newNodeId: string;
  newLabel: string;
  newWeight: number;
  newRawWeight: number;
  /** Heap contents after pushing the merged node, sorted by (weight, order). */
  activeIds: string[];
  remainingCount: number;
}

export interface HuffmanCodeword {
  symbol: string;
  code: string;
  length: number;
  probability: number;
  rawWeight: number;
}

export interface HuffmanResult {
  nodes: HuffmanNode[];
  rootId: string;
  steps: HuffmanMergeStep[];
  codewords: HuffmanCodeword[];
  totalRawWeight: number;
  entropy: number;
  avgLength: number;
  kraftSum: number;
  redundancy: number;
  maxDepth: number;
}

export function formatHuffmanWeight(weight: number): string {
  if (Math.abs(weight - Math.round(weight)) < 1e-9) return String(Math.round(weight));
  const fixed = weight.toFixed(2);
  return fixed.replace(/\.?0+$/, "");
}

function compareHuffmanNodes(a: HuffmanNode, b: HuffmanNode): number {
  if (a.rawWeight !== b.rawWeight) return a.rawWeight - b.rawWeight;
  return a.order - b.order;
}

/**
 * Binary min-heap keyed by (rawWeight, order). Ties pop the earlier-created
 * node first, which makes the merge trace canonical and reproducible.
 */
export class HuffmanMinHeap {
  private items: HuffmanNode[] = [];

  get size(): number {
    return this.items.length;
  }

  peek(): HuffmanNode | undefined {
    return this.items[0];
  }

  push(node: HuffmanNode): void {
    const items = this.items;
    items.push(node);
    let idx = items.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (compareHuffmanNodes(items[idx], items[parent]) >= 0) break;
      [items[idx], items[parent]] = [items[parent], items[idx]];
      idx = parent;
    }
  }

  pop(): HuffmanNode | undefined {
    const items = this.items;
    if (items.length === 0) return undefined;
    const top = items[0];
    const last = items.pop()!;
    if (items.length === 0) return top;
    items[0] = last;
    let idx = 0;
    for (;;) {
      const left = idx * 2 + 1;
      const right = left + 1;
      let smallest = idx;
      if (left < items.length && compareHuffmanNodes(items[left], items[smallest]) < 0) {
        smallest = left;
      }
      if (right < items.length && compareHuffmanNodes(items[right], items[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === idx) break;
      [items[idx], items[smallest]] = [items[smallest], items[idx]];
      idx = smallest;
    }
    return top;
  }

  /** Non-mutating snapshot sorted by the heap priority. */
  toSortedArray(): HuffmanNode[] {
    return [...this.items].sort(compareHuffmanNodes);
  }
}

/**
 * Build the optimal Huffman prefix code for the given symbol weights.
 * Non-positive weights are ignored; at least one positive weight is required.
 * Tie-breaking: smaller raw weight first, then earlier creation order (leaves before merges).
 */
export function buildHuffman(symbols: readonly HuffmanSymbolInput[]): HuffmanResult {
  const clean = symbols.filter((item) => Number.isFinite(item.weight) && item.weight > 0);
  if (clean.length === 0) {
    throw new Error("Huffman coding requires at least one positive weight");
  }

  const totalRawWeight = clean.reduce((acc, item) => acc + item.weight, 0);
  const nodes: HuffmanNode[] = [];
  const byId = new Map<string, HuffmanNode>();

  clean.forEach((item, index) => {
    const node: HuffmanNode = {
      id: `leaf-${index}`,
      symbol: item.symbol,
      rawWeight: item.weight,
      weight: item.weight / totalRawWeight,
      isLeaf: true,
      leftId: null,
      rightId: null,
      parentId: null,
      depth: 0,
      createdAtStep: 0,
      order: index,
      leaves: [item.symbol],
      label: item.symbol,
    };
    nodes.push(node);
    byId.set(node.id, node);
  });

  // Boundary case: a single symbol needs zero bits; an empty codeword has Kraft weight 2^0 = 1.
  if (nodes.length === 1) {
    const leaf = nodes[0];
    return {
      nodes,
      rootId: leaf.id,
      steps: [],
      codewords: [
        {
          symbol: leaf.symbol!,
          code: "",
          length: 0,
          probability: leaf.weight,
          rawWeight: leaf.rawWeight,
        },
      ],
      totalRawWeight,
      entropy: 0,
      avgLength: 0,
      kraftSum: 1,
      redundancy: 0,
      maxDepth: 0,
    };
  }

  const heap = new HuffmanMinHeap();
  for (const node of nodes) heap.push(node);

  const steps: HuffmanMergeStep[] = [];
  let mergeIndex = 0;

  while (heap.size > 1) {
    const left = heap.pop()!;
    const right = heap.pop()!;
    mergeIndex += 1;
    const merged: HuffmanNode = {
      id: `merge-${mergeIndex}`,
      symbol: null,
      rawWeight: left.rawWeight + right.rawWeight,
      weight: (left.rawWeight + right.rawWeight) / totalRawWeight,
      isLeaf: false,
      leftId: left.id,
      rightId: right.id,
      parentId: null,
      depth: 0,
      createdAtStep: mergeIndex,
      order: clean.length + mergeIndex - 1,
      leaves: [...left.leaves, ...right.leaves],
      label: `n${mergeIndex}`,
    };
    left.parentId = merged.id;
    right.parentId = merged.id;
    nodes.push(merged);
    byId.set(merged.id, merged);
    heap.push(merged);

    const active = heap.toSortedArray();
    steps.push({
      step: mergeIndex,
      leftId: left.id,
      rightId: right.id,
      leftLabel: `${left.label}(${formatHuffmanWeight(left.rawWeight)})`,
      rightLabel: `${right.label}(${formatHuffmanWeight(right.rawWeight)})`,
      newNodeId: merged.id,
      newLabel: `${merged.label}(${formatHuffmanWeight(merged.rawWeight)})`,
      newWeight: merged.weight,
      newRawWeight: merged.rawWeight,
      activeIds: active.map((node) => node.id),
      remainingCount: active.length,
    });
  }

  const root = heap.pop()!;

  // Assign depths from the root via iterative DFS.
  const depthStack: Array<{ id: string; depth: number }> = [{ id: root.id, depth: 0 }];
  let maxDepth = 0;
  while (depthStack.length > 0) {
    const { id, depth } = depthStack.pop()!;
    const node = byId.get(id)!;
    node.depth = depth;
    if (node.isLeaf) {
      if (depth > maxDepth) maxDepth = depth;
    } else {
      depthStack.push({ id: node.rightId!, depth: depth + 1 });
      depthStack.push({ id: node.leftId!, depth: depth + 1 });
    }
  }

  // Walk the tree left (0) / right (1) to collect codewords.
  const codeById = new Map<string, string>();
  const walkStack: Array<{ id: string; code: string }> = [{ id: root.id, code: "" }];
  while (walkStack.length > 0) {
    const { id, code } = walkStack.pop()!;
    const node = byId.get(id)!;
    if (node.isLeaf) {
      codeById.set(id, code);
    } else {
      walkStack.push({ id: node.rightId!, code: `${code}1` });
      walkStack.push({ id: node.leftId!, code: `${code}0` });
    }
  }

  const codewords: HuffmanCodeword[] = clean.map((item, index) => {
    const leaf = byId.get(`leaf-${index}`)!;
    const code = codeById.get(leaf.id)!;
    return {
      symbol: item.symbol,
      code,
      length: code.length,
      probability: item.weight / totalRawWeight,
      rawWeight: item.weight,
    };
  });

  let entropy = 0;
  for (const cw of codewords) {
    if (cw.probability > 0) entropy -= cw.probability * Math.log2(cw.probability);
  }
  const avgLength = codewords.reduce((acc, cw) => acc + cw.probability * cw.length, 0);
  const kraftSum = codewords.reduce((acc, cw) => acc + Math.pow(2, -cw.length), 0);
  const redundancy = avgLength - entropy;

  return {
    nodes,
    rootId: root.id,
    steps,
    codewords,
    totalRawWeight,
    entropy,
    avgLength,
    kraftSum,
    redundancy,
    maxDepth,
  };
}

/** True when no codeword is a prefix of another and all bits are 0/1. */
export function isPrefixFree(codes: readonly string[]): boolean {
  for (const code of codes) {
    if (!/^[01]*$/.test(code)) return false;
  }
  for (let i = 0; i < codes.length; i++) {
    for (let j = 0; j < codes.length; j++) {
      if (i === j) continue;
      if (codes[j].startsWith(codes[i])) return false;
    }
  }
  return true;
}

/* ============================================================================
 * 2. Agent Loop Budget — AI 工程与设计 Ch.02 / CMU AI Agents Ch.01 & Ch.03
 * ========================================================================== */

export const AGENT_CONTEXT_LIMIT = 128_000;
export const AGENT_PREFIX_TOKENS = 6_000;
export const AGENT_UNCACHED_PRICE_PER_MTOK = 3.0;
export const AGENT_CACHED_READ_PRICE_PER_MTOK = 0.3;
export const AGENT_THRESHOLD_MIN_PCT = 60;
export const AGENT_THRESHOLD_MAX_PCT = 90;
export const AGENT_THRESHOLD_DEFAULT_PCT = 80;
export const AGENT_SUMMARY_MIN_TOKENS = 2_000;
export const AGENT_SUMMARY_MAX_TOKENS = 4_000;
export const AGENT_SUMMARY_RATIO = 0.07;

export type AgentPrefixMode = "stable" | "unstable";
export type AgentTurnState = "cached-hit" | "cache-bust" | "compacted" | "overflow";

export interface AgentTurnDef {
  turn: number;
  tool: string;
  zh: string;
  en: string;
  /** Assistant reasoning + tool-call JSON tokens emitted during Think / Tool Call. */
  assistantTokens: number;
  toolCallTokens: number;
  /** Tokens returned by the tool and appended to history. */
  toolOutputTokens: number;
  /** assistantTokens + toolCallTokens + toolOutputTokens. */
  freshTokens: number;
}

/**
 * A realistic 10-turn coding-agent trace (fix a flaky auth test):
 * read → grep → read test → run tests → patch → regression tests → isolate race →
 * patch race → full verbose test log (large output) → final verify.
 * Without compaction the 6,000-token prefix + 124,500 fresh tokens reach 130,500
 * tokens at turn 10, overflowing the 128,000-token window.
 */
export const AGENT_TURNS: readonly AgentTurnDef[] = [
  {
    turn: 1,
    tool: "read_file",
    zh: "读取项目配置与认证入口",
    en: "Read package.json & src/auth.ts",
    assistantTokens: 900,
    toolCallTokens: 120,
    toolOutputTokens: 6_980,
    freshTokens: 8_000,
  },
  {
    turn: 2,
    tool: "grep",
    zh: "检索会话令牌校验相关代码",
    en: "Grep codebase for sessionToken",
    assistantTokens: 850,
    toolCallTokens: 100,
    toolOutputTokens: 10_050,
    freshTokens: 11_000,
  },
  {
    turn: 3,
    tool: "read_file",
    zh: "读取失败的测试与认证模块",
    en: "Read failing auth test & module",
    assistantTokens: 1_050,
    toolCallTokens: 150,
    toolOutputTokens: 12_800,
    freshTokens: 14_000,
  },
  {
    turn: 4,
    tool: "run_tests",
    zh: "运行认证单元测试复现问题",
    en: "Run auth unit tests",
    assistantTokens: 700,
    toolCallTokens: 80,
    toolOutputTokens: 8_720,
    freshTokens: 9_500,
  },
  {
    turn: 5,
    tool: "apply_patch",
    zh: "修改令牌过期判断并重跑",
    en: "Patch token expiry check",
    assistantTokens: 1_400,
    toolCallTokens: 160,
    toolOutputTokens: 10_440,
    freshTokens: 12_000,
  },
  {
    turn: 6,
    tool: "run_tests",
    zh: "运行回归测试套件",
    en: "Run regression test suite",
    assistantTokens: 950,
    toolCallTokens: 120,
    toolOutputTokens: 14_930,
    freshTokens: 16_000,
  },
  {
    turn: 7,
    tool: "read_file",
    zh: "定位竞态条件并再读两个文件",
    en: "Isolate race & read two files",
    assistantTokens: 1_300,
    toolCallTokens: 200,
    toolOutputTokens: 7_000,
    freshTokens: 8_500,
  },
  {
    turn: 8,
    tool: "apply_patch",
    zh: "修复竞态条件并验证",
    en: "Fix race condition & verify",
    assistantTokens: 1_250,
    toolCallTokens: 180,
    toolOutputTokens: 10_570,
    freshTokens: 12_000,
  },
  {
    turn: 9,
    tool: "run_tests",
    zh: "全量测试输出超长日志",
    en: "Full-suite verbose log (large output)",
    assistantTokens: 950,
    toolCallTokens: 110,
    toolOutputTokens: 22_940,
    freshTokens: 24_000,
  },
  {
    turn: 10,
    tool: "run_tests",
    zh: "最终验证并总结改动",
    en: "Final verify & summarize diff",
    assistantTokens: 1_150,
    toolCallTokens: 130,
    toolOutputTokens: 8_220,
    freshTokens: 9_500,
  },
];

export interface AgentBudgetSegments {
  prefix: number;
  cachedHistory: number;
  freshToolOutputs: number;
  compactedSummary: number;
  freeHeadroom: number;
}

export interface AgentTurnSnapshot {
  turn: number;
  tool: string;
  labelZh: string;
  labelEn: string;
  /** Tokens sent to the LLM at the start of this turn (prefix + summary + kept history). */
  inputTokens: number;
  cachedTokens: number;
  uncachedTokens: number;
  cacheHitRate: number;
  /** assistant + tool call + tool output generated/appended during this turn. */
  freshTokens: number;
  /** Context size at the end of this turn (after optional compaction). */
  contextTokens: number;
  usagePct: number;
  overflow: boolean;
  overflowTokens: number;
  compacted: boolean;
  /** Summary tokens after this turn's optional compaction. */
  summaryTokens: number;
  /** Verbatim history tokens kept at the end of this turn. */
  historyTokens: number;
  /** End-of-turn budget bar breakdown; used segments sum to contextTokens. */
  segments: AgentBudgetSegments;
  turnCostUsd: number;
  cumulativeInputTokens: number;
  cumulativeCachedTokens: number;
  cumulativeUncachedTokens: number;
  cumulativeCostUsd: number;
  state: AgentTurnState;
}

export interface AgentLoopOptions {
  mode: AgentPrefixMode;
  /** Compaction threshold as a percentage of the 128k window (clamped to 60–90). */
  thresholdPct: number;
  autoCompaction: boolean;
}

export interface AgentRunResult {
  mode: AgentPrefixMode;
  thresholdPct: number;
  thresholdTokens: number;
  autoCompaction: boolean;
  snapshots: AgentTurnSnapshot[];
  finalContextTokens: number;
  totalInputTokens: number;
  totalCachedTokens: number;
  totalUncachedTokens: number;
  totalCostUsd: number;
  compactionTurns: number[];
  overflowTurn: number | null;
}

export function agentThresholdTokens(thresholdPct: number): number {
  const pct = clampNumber(thresholdPct, AGENT_THRESHOLD_MIN_PCT, AGENT_THRESHOLD_MAX_PCT);
  return Math.round((AGENT_CONTEXT_LIMIT * pct) / 100);
}

/**
 * Simulate the 10-turn agent loop under prompt-cache accounting:
 *
 * - Stable prefix: the system prompt + tool schemas stay byte-identical across turns.
 *   On an append-only turn, everything sent in the previous LLM call is a cache hit
 *   (billed at the cached-read price) and only the tokens appended since then are
 *   uncached input. After a compaction the rewritten middle breaks the cache, so only
 *   the unchanged prefix remains a cache hit on the following turn.
 * - Unstable prefix: a dynamic timestamp / mutated tool schema changes the prefix every
 *   turn, so the KV cache misses completely (0 cached tokens, everything billed uncached).
 *
 * Compaction runs at the end of a turn whenever raw context >= threshold tokens.
 * It summarizes the summary + all older kept turns into 2k–4k tokens and keeps only the
 * newest turn's output verbatim. Without auto-compaction, turn 10 overflows 128k.
 */
export function runAgentLoop(options: AgentLoopOptions): AgentRunResult {
  const mode: AgentPrefixMode = options.mode === "unstable" ? "unstable" : "stable";
  const thresholdPct = clampNumber(
    options.thresholdPct,
    AGENT_THRESHOLD_MIN_PCT,
    AGENT_THRESHOLD_MAX_PCT,
  );
  const thresholdTokens = Math.round((AGENT_CONTEXT_LIMIT * thresholdPct) / 100);
  const autoCompaction = Boolean(options.autoCompaction);

  let summaryTokens = 0;
  let history: number[] = [];
  let prevInputTokens = 0;
  let prevCompacted = false;

  let cumulativeInput = 0;
  let cumulativeCached = 0;
  let cumulativeUncached = 0;
  let cumulativeCost = 0;

  const snapshots: AgentTurnSnapshot[] = [];
  const compactionTurns: number[] = [];
  let overflowTurn: number | null = null;

  for (const def of AGENT_TURNS) {
    const historyTokensBefore = history.reduce((acc, value) => acc + value, 0);
    const inputTokens = AGENT_PREFIX_TOKENS + summaryTokens + historyTokensBefore;

    let cachedTokens = 0;
    if (mode === "stable" && snapshots.length > 0) {
      cachedTokens = prevCompacted
        ? Math.min(inputTokens, AGENT_PREFIX_TOKENS)
        : Math.min(inputTokens, prevInputTokens);
    }
    const uncachedTokens = inputTokens - cachedTokens;
    const cacheHitRate = inputTokens > 0 ? cachedTokens / inputTokens : 0;
    const turnCostUsd =
      (uncachedTokens * AGENT_UNCACHED_PRICE_PER_MTOK +
        cachedTokens * AGENT_CACHED_READ_PRICE_PER_MTOK) /
      1_000_000;

    const rawEndTokens = inputTokens + def.freshTokens;
    let compacted = false;
    let summaryAfter = summaryTokens;
    let historyAfter: number[] = [...history, def.freshTokens];
    let contextTokens = rawEndTokens;

    if (autoCompaction && rawEndTokens >= thresholdTokens) {
      const summarizedTokens = summaryTokens + historyTokensBefore;
      const candidateSummary = clampNumber(
        Math.round(summarizedTokens * AGENT_SUMMARY_RATIO),
        AGENT_SUMMARY_MIN_TOKENS,
        AGENT_SUMMARY_MAX_TOKENS,
      );
      const candidateContext = AGENT_PREFIX_TOKENS + candidateSummary + def.freshTokens;
      if (candidateContext < rawEndTokens) {
        compacted = true;
        summaryAfter = candidateSummary;
        historyAfter = [def.freshTokens];
        contextTokens = candidateContext;
        compactionTurns.push(def.turn);
      }
    }

    const overflow = contextTokens > AGENT_CONTEXT_LIMIT;
    const overflowTokens = Math.max(0, contextTokens - AGENT_CONTEXT_LIMIT);
    const olderKeptHistory = compacted ? 0 : historyTokensBefore;
    const segments: AgentBudgetSegments = {
      prefix: AGENT_PREFIX_TOKENS,
      compactedSummary: summaryAfter,
      cachedHistory: olderKeptHistory,
      freshToolOutputs: def.freshTokens,
      freeHeadroom: Math.max(0, AGENT_CONTEXT_LIMIT - contextTokens),
    };

    cumulativeInput += inputTokens;
    cumulativeCached += cachedTokens;
    cumulativeUncached += uncachedTokens;
    cumulativeCost += turnCostUsd;

    let state: AgentTurnState;
    if (overflow) {
      state = "overflow";
    } else if (compacted) {
      state = "compacted";
    } else if (mode === "unstable") {
      state = "cache-bust";
    } else if (cachedTokens > 0 && !prevCompacted) {
      state = "cached-hit";
    } else {
      state = "cache-bust";
    }

    snapshots.push({
      turn: def.turn,
      tool: def.tool,
      labelZh: def.zh,
      labelEn: def.en,
      inputTokens,
      cachedTokens,
      uncachedTokens,
      cacheHitRate,
      freshTokens: def.freshTokens,
      contextTokens,
      usagePct: (contextTokens / AGENT_CONTEXT_LIMIT) * 100,
      overflow,
      overflowTokens,
      compacted,
      summaryTokens: summaryAfter,
      historyTokens: historyAfter.reduce((acc, value) => acc + value, 0),
      segments,
      turnCostUsd,
      cumulativeInputTokens: cumulativeInput,
      cumulativeCachedTokens: cumulativeCached,
      cumulativeUncachedTokens: cumulativeUncached,
      cumulativeCostUsd: cumulativeCost,
      state,
    });

    summaryTokens = summaryAfter;
    history = historyAfter;
    prevInputTokens = inputTokens;
    prevCompacted = compacted;

    if (overflow) {
      overflowTurn = def.turn;
      break;
    }
  }

  return {
    mode,
    thresholdPct,
    thresholdTokens,
    autoCompaction,
    snapshots,
    finalContextTokens: snapshots.at(-1)?.contextTokens ?? AGENT_PREFIX_TOKENS,
    totalInputTokens: cumulativeInput,
    totalCachedTokens: cumulativeCached,
    totalUncachedTokens: cumulativeUncached,
    totalCostUsd: cumulativeCost,
    compactionTurns,
    overflowTurn,
  };
}

/** Effective input-cost multiplier of `run` relative to the stable-prefix baseline. */
export function agentCostMultiplier(run: AgentRunResult, baseline: AgentRunResult): number {
  if (baseline.totalCostUsd <= 0) return 1;
  return run.totalCostUsd / baseline.totalCostUsd;
}

export function getAgentSnapshot(run: AgentRunResult, turn: number): AgentTurnSnapshot | undefined {
  return run.snapshots.find((snap) => snap.turn === turn);
}

/* ============================================================================
 * 3. Monte Carlo Integration — Python 数学实验与建模 Ch.16 / Python for AI Ch.05
 * ========================================================================== */

export type MonteCarloPresetId = "quarter-circle" | "curve-exp";

export interface MonteCarloPreset {
  id: MonteCarloPresetId;
  zh: string;
  en: string;
  /** Exact target value I_true. */
  trueValue: number;
  /** Estimator = scale * hits / n (4 for quarter circle, 1 for the [0,1] curve area). */
  scale: number;
  formulaZh: string;
  formulaEn: string;
}

export const MONTE_CARLO_PRESETS: readonly MonteCarloPreset[] = [
  {
    id: "quarter-circle",
    zh: "四分之一圆（估计 π）",
    en: "Quarter Circle (estimate π)",
    trueValue: Math.PI,
    scale: 4,
    formulaZh: "π ≈ 4 · N_in / N",
    formulaEn: "π ≈ 4 · N_in / N",
  },
  {
    id: "curve-exp",
    zh: "曲线积分 ∫₀¹ e^(−x²) dx",
    en: "Curve Integral ∫₀¹ e^(−x²) dx",
    // ∫₀¹ e^(−x²) dx = (√π / 2) · erf(1) = 0.746824132812427025...
    trueValue: 0.746824132812427,
    scale: 1,
    formulaZh: "I ≈ N_in / N",
    formulaEn: "I ≈ N_in / N",
  },
];

export const MONTE_CARLO_MAX_SAMPLES = 10_000;
export const MONTE_CARLO_DEFAULT_SEED = 42;
export const MONTE_CARLO_DEFAULT_SAMPLES = 1_000;

export function getMonteCarloPreset(id: MonteCarloPresetId): MonteCarloPreset {
  return MONTE_CARLO_PRESETS.find((preset) => preset.id === id) ?? MONTE_CARLO_PRESETS[0];
}

export interface MonteCarloPoint {
  x: number;
  y: number;
  inside: boolean;
}

export interface MonteCarloSummary {
  presetId: MonteCarloPresetId;
  n: number;
  hits: number;
  hitRate: number;
  scale: number;
  estimate: number;
  trueValue: number;
  absError: number;
  /** Empirical standard error σ̂ / √N, where σ̂ = scale · √(p̂(1 − p̂)). */
  stdError: number;
  /** Exact theoretical standard error σ / √N using the true hit probability p = I_true / scale. */
  theoreticalStdError: number;
}

export interface MonteCarloCheckpoint {
  n: number;
  hits: number;
  estimate: number;
  absError: number;
  stdError: number;
}

export interface MonteCarloRun {
  presetId: MonteCarloPresetId;
  seed: number;
  samples: MonteCarloPoint[];
  summary: MonteCarloSummary;
  checkpoints: MonteCarloCheckpoint[];
}

/** Coerce any numeric seed into a non-zero uint32. */
export function normalizeMonteCarloSeed(seed: number): number {
  const value = Math.floor(Number.isFinite(seed) ? seed : 0) >>> 0;
  return value === 0 ? 1 : value;
}

/** Deterministic LCG step to derive a fresh uint32 seed for the "New Seed" button. */
export function nextMonteCarloSeed(seed: number): number {
  const current = normalizeMonteCarloSeed(seed);
  return (Math.imul(current, 1664525) + 1013904223) >>> 0;
}

/**
 * One Mulberry32 step. Returns the uniform value in [0, 1) and the next uint32 state.
 * Advancing state explicitly lets the scene keep a resumable, reproducible stream.
 */
export function mulberry32Step(state: number): { value: number; state: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: next };
}

export interface MonteCarloStream {
  presetId: MonteCarloPresetId;
  seed: number;
  /** Current uint32 PRNG state. */
  state: number;
  /** Number of points already drawn from this stream. */
  count: number;
}

export function createMonteCarloStream(
  presetId: MonteCarloPresetId,
  seed: number,
): MonteCarloStream {
  const normalized = normalizeMonteCarloSeed(seed);
  return { presetId, seed: normalized, state: normalized, count: 0 };
}

function classifyMonteCarloPoint(presetId: MonteCarloPresetId, x: number, y: number): boolean {
  if (presetId === "curve-exp") {
    return y <= Math.exp(-x * x);
  }
  return x * x + y * y <= 1;
}

/**
 * Draw up to `batch` additional points from the stream (never exceeding `maxSamples`).
 * Each point consumes exactly two Mulberry32 outputs: x first, then y.
 */
export function drawMonteCarloBatch(
  stream: MonteCarloStream,
  batch: number,
  maxSamples = MONTE_CARLO_MAX_SAMPLES,
): MonteCarloPoint[] {
  const remaining = Math.max(0, Math.min(Math.floor(batch), maxSamples - stream.count));
  const points: MonteCarloPoint[] = [];
  for (let i = 0; i < remaining; i++) {
    const first = mulberry32Step(stream.state);
    const second = mulberry32Step(first.state);
    stream.state = second.state;
    const x = first.value;
    const y = second.value;
    points.push({ x, y, inside: classifyMonteCarloPoint(stream.presetId, x, y) });
  }
  stream.count += remaining;
  return points;
}

export function monteCarloSummary(
  presetId: MonteCarloPresetId,
  samples: readonly MonteCarloPoint[],
): MonteCarloSummary {
  const preset = getMonteCarloPreset(presetId);
  const n = samples.length;
  let hits = 0;
  for (const point of samples) if (point.inside) hits += 1;
  const hitRate = n > 0 ? hits / n : 0;
  const estimate = preset.scale * hitRate;
  const trueValue = preset.trueValue;
  const absError = Math.abs(estimate - trueValue);
  const variance = Math.max(0, hitRate * (1 - hitRate));
  const stdError = n > 0 ? preset.scale * Math.sqrt(variance / n) : Number.NaN;
  const trueP = clampNumber(trueValue / preset.scale, 0, 1);
  const theoreticalStdError = n > 0 ? preset.scale * Math.sqrt((trueP * (1 - trueP)) / n) : Number.NaN;
  return {
    presetId,
    n,
    hits,
    hitRate,
    scale: preset.scale,
    estimate,
    trueValue,
    absError,
    stdError,
    theoreticalStdError,
  };
}

/**
 * Absolute error ~ c / √N reference line. For an indicator estimator with true hit
 * probability p, the RMS error (standard error) is scale · √(p(1 − p) / N).
 */
export function monteCarloReferenceSigma(presetId: MonteCarloPresetId): number {
  const preset = getMonteCarloPreset(presetId);
  const p = clampNumber(preset.trueValue / preset.scale, 0, 1);
  return preset.scale * Math.sqrt(p * (1 - p));
}

export function monteCarloReferenceError(
  presetId: MonteCarloPresetId,
  n: number,
): number {
  if (n <= 0) return Number.NaN;
  return monteCarloReferenceSigma(presetId) / Math.sqrt(n);
}

/**
 * Log-spaced checkpoints for the convergence plot: every N up to 12, then roughly 5%
 * multiplicative steps, always ending with the final N.
 */
export function monteCarloCheckpoints(
  samples: readonly MonteCarloPoint[],
  presetId: MonteCarloPresetId,
): MonteCarloCheckpoint[] {
  const preset = getMonteCarloPreset(presetId);
  const checkpoints: MonteCarloCheckpoint[] = [];
  if (samples.length === 0) return checkpoints;

  let hits = 0;
  let lastPushed = 0;
  let nextThreshold = 13;

  const pushCheckpoint = (n: number) => {
    const hitRate = hits / n;
    const estimate = preset.scale * hitRate;
    checkpoints.push({
      n,
      hits,
      estimate,
      absError: Math.abs(estimate - preset.trueValue),
      stdError: preset.scale * Math.sqrt(Math.max(0, hitRate * (1 - hitRate)) / n),
    });
    lastPushed = n;
  };

  for (let i = 0; i < samples.length; i++) {
    if (samples[i].inside) hits += 1;
    const n = i + 1;
    if (n <= 12) {
      pushCheckpoint(n);
      nextThreshold = Math.max(nextThreshold, Math.ceil(n * 1.055) + 1);
    } else if (n >= nextThreshold) {
      pushCheckpoint(n);
      nextThreshold = Math.ceil(n * 1.055) + 1;
    }
  }
  if (lastPushed !== samples.length) pushCheckpoint(samples.length);
  return checkpoints;
}

/** Stateless convenience: generate `n` samples from `seed` and compute summary + checkpoints. */
export function monteCarloRun(
  presetId: MonteCarloPresetId,
  seed: number,
  n: number,
): MonteCarloRun {
  const stream = createMonteCarloStream(presetId, seed);
  const samples = drawMonteCarloBatch(stream, n);
  return {
    presetId,
    seed: stream.seed,
    samples,
    summary: monteCarloSummary(presetId, samples),
    checkpoints: monteCarloCheckpoints(samples, presetId),
  };
}
