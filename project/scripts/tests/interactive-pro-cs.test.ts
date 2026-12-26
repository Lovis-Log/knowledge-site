import { test } from "node:test";
import assert from "node:assert/strict";
import * as model from "../../components/interactive/scenes/pro-cs-models";

function assertClose(actual: number, expected: number, eps = 1e-9, label = "value") {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label}: expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`,
  );
}

/* ===================== Huffman Tree Builder ===================== */

interface ExpectedHuffman {
  id: model.HuffmanPresetId;
  entropy: number;
  avgLength: number;
  redundancy: number;
  codes: Record<string, string>;
}

const HUFFMAN_REFERENCES: readonly ExpectedHuffman[] = [
  {
    id: "skewed",
    entropy: 2.219880,
    avgLength: 2.24,
    redundancy: 0.02012,
    codes: { A: "0", B: "101", C: "100", D: "111", E: "1101", F: "1100" },
  },
  {
    id: "uniform",
    entropy: 2.574952,
    avgLength: 2.62,
    redundancy: 0.045048,
    codes: { A: "01", B: "00", C: "111", D: "110", E: "101", F: "100" },
  },
  {
    id: "dyadic",
    entropy: 1.875,
    avgLength: 1.875,
    redundancy: 0,
    codes: { A: "0", B: "10", C: "110", D: "1110", E: "1111" },
  },
];

test("huffman: presets match canonical greedy solutions with Kraft sum 1 and H ≤ L < H+1", () => {
  for (const ref of HUFFMAN_REFERENCES) {
    const preset = model.getHuffmanPreset(ref.id);
    const result = model.buildHuffman(preset.symbols);
    const symbolCount = preset.symbols.length;

    // -- Codewords, lengths, Kraft sum and entropy bounds --
    assert.equal(result.codewords.length, symbolCount, ref.id);
    assert.deepEqual(
      result.codewords.map((cw) => cw.symbol),
      preset.symbols.map((s) => s.symbol),
      `${ref.id}: table keeps input order`,
    );
    for (const cw of result.codewords) {
      assert.equal(cw.code, ref.codes[cw.symbol], `${ref.id} code for ${cw.symbol}`);
      assert.equal(cw.length, ref.codes[cw.symbol].length, `${ref.id} length for ${cw.symbol}`);
      assert.equal(cw.code.length, cw.length);
    }
    assert.equal(model.isPrefixFree(result.codewords.map((cw) => cw.code)), true, ref.id);
    assertClose(result.kraftSum, 1, 1e-12, `${ref.id} Kraft sum`);
    assertClose(result.entropy, ref.entropy, 1e-5, `${ref.id} entropy`);
    assertClose(result.avgLength, ref.avgLength, 1e-12, `${ref.id} average length`);
    assertClose(result.redundancy, ref.redundancy, 1e-5, `${ref.id} redundancy`);
    assertClose(result.redundancy, result.avgLength - result.entropy, 1e-12);
    assert.ok(result.avgLength >= result.entropy - 1e-12, `${ref.id}: L ≥ H`);
    assert.ok(result.avgLength < result.entropy + 1, `${ref.id}: L < H + 1`);
    assert.equal(result.totalRawWeight, 100);

    // -- Tree structure is consistent: parent links, depths, leaves reachable from root --
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
    let maxLeafDepth = 0;
    for (const node of result.nodes) {
      if (node.isLeaf) {
        assert.equal(node.createdAtStep, 0, `${node.id} is created at step 0`);
        assert.equal(node.leftId, null);
        assert.equal(node.rightId, null);
        assert.ok(node.symbol !== null);
        maxLeafDepth = Math.max(maxLeafDepth, node.depth);
      } else {
        assert.ok(node.leftId !== null && node.rightId !== null);
        const left = nodeById.get(node.leftId)!;
        const right = nodeById.get(node.rightId)!;
        assert.equal(left.parentId, node.id, `${node.id} left parent link`);
        assert.equal(right.parentId, node.id, `${node.id} right parent link`);
        assertClose(node.rawWeight, left.rawWeight + right.rawWeight, 1e-12, `${node.id} weight`);
        assert.ok(left.rawWeight <= right.rawWeight + 1e-12, `${node.id}: left weight ≤ right weight`);
      }
    }
    assert.equal(maxLeafDepth, result.maxDepth);
    assert.equal(nodeById.get(result.rootId)!.parentId, null);
    assertClose(nodeById.get(result.rootId)!.rawWeight, 100, 1e-12);

    const codeBySymbol = new Map(result.codewords.map((cw) => [cw.symbol, cw.code]));
    const walk = (id: string, code: string): string[] => {
      const node = nodeById.get(id)!;
      if (node.isLeaf) {
        assert.equal(codeBySymbol.get(node.symbol!), code, `${node.symbol} walk code`);
        assert.equal(node.depth, code.length, `${node.symbol} depth equals code length`);
        return [node.symbol!];
      }
      return [...walk(node.leftId!, `${code}0`), ...walk(node.rightId!, `${code}1`)];
    };
    const leafOrder = walk(result.rootId, "");
    assert.deepEqual(
      [...leafOrder].sort(),
      preset.symbols.map((s) => s.symbol).sort(),
      `${ref.id}: every leaf reachable from root`,
    );

    // -- Merge trace: each step pops the two smallest active nodes (deterministic tie-break) --
    assert.equal(result.steps.length, symbolCount - 1, ref.id);
    let available = preset.symbols.map((_, index) => `leaf-${index}`);
    result.steps.forEach((step, index) => {
      assert.equal(step.step, index + 1);
      const sorted = [...available]
        .map((id) => nodeById.get(id)!)
        .sort((a, b) =>
          a.rawWeight !== b.rawWeight ? a.rawWeight - b.rawWeight : a.order - b.order,
        );
      assert.equal(step.leftId, sorted[0].id, `${ref.id} step ${step.step} left pop`);
      assert.equal(step.rightId, sorted[1].id, `${ref.id} step ${step.step} right pop`);
      assertClose(
        step.newRawWeight,
        sorted[0].rawWeight + sorted[1].rawWeight,
        1e-12,
        `${ref.id} step ${step.step} merged weight`,
      );
      available = available.filter((id) => id !== step.leftId && id !== step.rightId);
      available.push(step.newNodeId);
      assert.deepEqual(
        [...available].sort(),
        [...step.activeIds].sort(),
        `${ref.id} step ${step.step} active heap`,
      );
      assert.equal(step.remainingCount, available.length);
      assert.equal(step.remainingCount, symbolCount - step.step);
      assert.ok(step.activeIds.includes(step.newNodeId));
      assert.ok(!step.activeIds.includes(step.leftId));
      assert.ok(!step.activeIds.includes(step.rightId));
    });
    assert.deepEqual(available, [result.rootId]);
    assert.equal(result.steps.at(-1)!.remainingCount, 1);
  }
});

test("huffman: skewed trace, dyadic exact equality and Shannon lower bound", () => {
  const skewed = model.buildHuffman(model.getHuffmanPreset("skewed").symbols);
  assert.deepEqual(
    skewed.steps.map((s) => `${s.leftLabel}+${s.rightLabel}->${s.newLabel}`),
    [
      "F(5)+E(9)->n1(14)",
      "C(12)+B(13)->n2(25)",
      "n1(14)+D(16)->n3(30)",
      "n2(25)+n3(30)->n4(55)",
      "A(45)+n4(55)->n5(100)",
    ],
  );
  assert.equal(skewed.rootId, "merge-5");
  assert.ok(skewed.avgLength > skewed.entropy);
  assert.ok(skewed.avgLength - skewed.entropy < 0.05);

  const dyadic = model.buildHuffman(model.getHuffmanPreset("dyadic").symbols);
  assertClose(dyadic.entropy, 1.875, 1e-12, "dyadic H(X)");
  assertClose(dyadic.avgLength, 1.875, 1e-12, "dyadic L");
  assertClose(dyadic.redundancy, 0, 1e-12, "dyadic redundancy");
  assert.ok(Math.abs(dyadic.redundancy) < 1e-12, "dyadic hits the Shannon bound exactly");
  // Every dyadic length equals −log2 p_i
  for (const cw of dyadic.codewords) {
    assertClose(cw.length, -Math.log2(cw.probability), 1e-12, `${cw.symbol} length = -log2 p`);
  }

  // Uniform: all codeword lengths are 2 or 3 and total average is 2.62
  const uniform = model.buildHuffman(model.getHuffmanPreset("uniform").symbols);
  const lengths = uniform.codewords.map((cw) => cw.length).sort();
  assert.deepEqual(lengths, [2, 2, 3, 3, 3, 3]);
});

test("huffman: tie-breaking, input order independence and boundary cases", () => {
  // Equal weights merge leaves in FIFO order (leaves before internal nodes)
  const equal = model.buildHuffman([
    { symbol: "A", weight: 1 },
    { symbol: "B", weight: 1 },
    { symbol: "C", weight: 1 },
    { symbol: "D", weight: 1 },
  ]);
  assert.deepEqual(
    equal.codewords.map((cw) => [cw.symbol, cw.code, cw.length]),
    [
      ["A", "00", 2],
      ["B", "01", 2],
      ["C", "10", 2],
      ["D", "11", 2],
    ],
  );
  assertClose(equal.entropy, 2, 1e-12);
  assertClose(equal.avgLength, 2, 1e-12);
  assertClose(equal.kraftSum, 1, 1e-12);

  // Reordering the input symbols cannot change the optimal average length
  const skewedPreset = model.getHuffmanPreset("skewed");
  const reversed = [...skewedPreset.symbols].reverse();
  const reordered = model.buildHuffman(reversed);
  assertClose(reordered.avgLength, model.buildHuffman(skewedPreset.symbols).avgLength, 1e-12);
  assert.equal(model.isPrefixFree(reordered.codewords.map((cw) => cw.code)), true);
  assertClose(reordered.kraftSum, 1, 1e-12);

  // Single-symbol boundary: empty codeword of length 0, Kraft sum 2^0 = 1
  const single = model.buildHuffman([{ symbol: "Z", weight: 7 }]);
  assert.equal(single.steps.length, 0);
  assert.equal(single.rootId, "leaf-0");
  assert.deepEqual(single.codewords, [
    { symbol: "Z", code: "", length: 0, probability: 1, rawWeight: 7 },
  ]);
  assert.equal(single.entropy, 0);
  assert.equal(single.avgLength, 0);
  assert.equal(single.kraftSum, 1);
  assert.equal(single.redundancy, 0);
  assert.equal(single.maxDepth, 0);

  // Zero / negative weights are ignored (prefix code stays complete over positive symbols)
  const filtered = model.buildHuffman([
    { symbol: "A", weight: 0 },
    { symbol: "B", weight: 5 },
    { symbol: "C", weight: -3 },
    { symbol: "D", weight: 5 },
  ]);
  assert.deepEqual(
    filtered.codewords.map((cw) => cw.symbol),
    ["B", "D"],
  );
  assert.deepEqual(
    filtered.codewords.map((cw) => cw.code).sort(),
    ["0", "1"],
  );
  assertClose(filtered.kraftSum, 1, 1e-12);
  assertClose(filtered.totalRawWeight, 10, 1e-12);

  // Invalid input: no positive weights
  assert.throws(() => model.buildHuffman([]), /at least one positive weight/);
  assert.throws(
    () => model.buildHuffman([{ symbol: "A", weight: 0 }, { symbol: "B", weight: -1 }]),
    /at least one positive weight/,
  );

  // Dyadic decimals are ordered exactly (no floating tie noise)
  const dyadic = model.buildHuffman(model.getHuffmanPreset("dyadic").symbols);
  assert.equal(dyadic.steps[0].leftLabel, "D(6.25)");
  assert.equal(dyadic.steps[0].rightLabel, "E(6.25)");
  assert.equal(dyadic.steps[0].newLabel, "n1(12.5)");
  assert.equal(dyadic.steps[1].leftLabel, "C(12.5)");
  assert.equal(dyadic.steps[1].rightLabel, "n1(12.5)");
});

test("huffman: randomized weight sets always satisfy Kraft = 1 and H ≤ L < H+1", () => {
  // Deterministic LCG so the test is reproducible without external RNGs.
  let state = 0x12345678;
  const nextWeight = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state % 50) + 1;
  };
  const symbols = ["A", "B", "C", "D", "E", "F", "G"];

  for (let trial = 0; trial < 30; trial++) {
    const count = 2 + (trial % 6);
    const input = symbols.slice(0, count).map((symbol) => ({ symbol, weight: nextWeight() }));
    const result = model.buildHuffman(input);
    assert.equal(result.codewords.length, count);
    assert.equal(model.isPrefixFree(result.codewords.map((cw) => cw.code)), true, `trial ${trial}`);
    assertClose(result.kraftSum, 1, 1e-12, `trial ${trial} Kraft`);
    assert.ok(result.avgLength >= result.entropy - 1e-12, `trial ${trial} L ≥ H`);
    assert.ok(result.avgLength < result.entropy + 1, `trial ${trial} L < H+1`);
    assert.equal(result.steps.length, count - 1);
    assert.equal(result.steps.at(-1)!.remainingCount, 1);
    // Every merge substitutes a weight equal to the sum of its two children.
    const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
    for (const step of result.steps) {
      const merged = nodeById.get(step.newNodeId)!;
      assertClose(
        merged.rawWeight,
        nodeById.get(step.leftId)!.rawWeight + nodeById.get(step.rightId)!.rawWeight,
        1e-12,
      );
    }
  }
});

test("huffman: isPrefixFree helper boundary cases", () => {
  assert.equal(model.isPrefixFree([]), true);
  assert.equal(model.isPrefixFree(["0", "10", "11"]), true);
  assert.equal(model.isPrefixFree(["", "0"]), false);
  assert.equal(model.isPrefixFree(["0", "01"]), false);
  assert.equal(model.isPrefixFree(["01", "0"]), false);
  assert.equal(model.isPrefixFree(["0", "2"]), false);
  assert.equal(model.isPrefixFree(["0", "1", "10"]), false);
});

/* ===================== Agent Loop Budget ===================== */

test("agent loop trace: 10 turns of fresh tokens sum to 124.5k and overflow 128k without compaction", () => {
  assert.equal(model.AGENT_TURNS.length, 10);
  assert.equal(model.AGENT_CONTEXT_LIMIT, 128_000);
  assert.equal(model.AGENT_PREFIX_TOKENS, 6_000);
  assert.equal(model.AGENT_THRESHOLD_MIN_PCT, 60);
  assert.equal(model.AGENT_THRESHOLD_MAX_PCT, 90);
  assert.equal(model.AGENT_THRESHOLD_DEFAULT_PCT, 80);

  let freshSum = 0;
  model.AGENT_TURNS.forEach((def, index) => {
    assert.equal(def.turn, index + 1);
    assert.equal(
      def.freshTokens,
      def.assistantTokens + def.toolCallTokens + def.toolOutputTokens,
      `turn ${def.turn} fresh token breakdown`,
    );
    freshSum += def.freshTokens;
  });
  assert.equal(freshSum, 124_500);
  assert.equal(model.AGENT_PREFIX_TOKENS + freshSum, 130_500);
  assert.equal(model.AGENT_PREFIX_TOKENS + freshSum - model.AGENT_CONTEXT_LIMIT, 2_500);
  // The large verbose test log arrives at turn 9
  assert.equal(model.AGENT_TURNS[8].tool, "run_tests");
  assert.equal(model.AGENT_TURNS[8].freshTokens, 24_000);
});

test("agent loop: stable prefix hits cache on append turns and compacts at 80% threshold", () => {
  const stable = model.runAgentLoop({ mode: "stable", thresholdPct: 80, autoCompaction: true });
  assert.equal(stable.mode, "stable");
  assert.equal(stable.thresholdPct, 80);
  assert.equal(stable.thresholdTokens, 102_400);
  assert.equal(stable.autoCompaction, true);
  assert.equal(stable.snapshots.length, 10);
  assert.deepEqual(stable.compactionTurns, [9]);
  assert.equal(stable.overflowTurn, null);

  const s1 = stable.snapshots[0];
  assert.equal(s1.inputTokens, 6_000);
  assert.equal(s1.cachedTokens, 0);
  assert.equal(s1.uncachedTokens, 6_000);
  assert.equal(s1.cacheHitRate, 0);
  assert.equal(s1.state, "cache-bust"); // cold cache on turn 1
  assert.equal(s1.contextTokens, 14_000);

  const s2 = stable.snapshots[1];
  assert.equal(s2.inputTokens, 14_000);
  assert.equal(s2.cachedTokens, 6_000);
  assert.equal(s2.uncachedTokens, 8_000);
  assertClose(s2.cacheHitRate, 6 / 14, 1e-12);
  assert.equal(s2.state, "cached-hit");

  const s8 = stable.snapshots[7];
  assert.equal(s8.inputTokens, 85_000);
  assert.equal(s8.cachedTokens, 76_500);
  assert.equal(s8.uncachedTokens, 8_500);
  assert.equal(s8.cacheHitRate, 0.9);
  assert.equal(s8.contextTokens, 97_000);
  assert.equal(s8.usagePct, (97_000 / 128_000) * 100);
  assertClose(s8.usagePct, 75.78125, 1e-9);
  assert.equal(s8.compacted, false);
  assert.equal(s8.state, "cached-hit");
  assertClose(s8.cumulativeCostUsd, 0.33585, 1e-12);

  // Turn 9: raw context hits 121,000 ≥ 102,400 → summarized into 4,000 + latest 24,000
  const s9 = stable.snapshots[8];
  assert.equal(s9.inputTokens, 97_000);
  assert.equal(s9.cachedTokens, 85_000);
  assert.equal(s9.uncachedTokens, 12_000);
  assert.equal(s9.compacted, true);
  assert.equal(s9.summaryTokens, 4_000);
  assert.equal(s9.historyTokens, 24_000);
  assert.equal(s9.contextTokens, 34_000);
  assert.equal(s9.state, "compacted");
  assert.deepEqual(s9.segments, {
    prefix: 6_000,
    compactedSummary: 4_000,
    cachedHistory: 0,
    freshToolOutputs: 24_000,
    freeHeadroom: 94_000,
  });

  // Turn 10: compaction rewrote the middle, so only the 6k stable prefix stays cached
  const s10 = stable.snapshots[9];
  assert.equal(s10.inputTokens, 34_000);
  assert.equal(s10.cachedTokens, 6_000);
  assert.equal(s10.uncachedTokens, 28_000);
  assertClose(s10.cacheHitRate, 6 / 34, 1e-12);
  assert.equal(s10.state, "cache-bust");
  assert.equal(s10.contextTokens, 43_500);
  assert.deepEqual(s10.segments, {
    prefix: 6_000,
    compactedSummary: 4_000,
    cachedHistory: 24_000,
    freshToolOutputs: 9_500,
    freeHeadroom: 84_500,
  });

  // Cache accounting rule: cached = previous input unless the previous turn compacted
  for (let i = 1; i < stable.snapshots.length; i++) {
    const prev = stable.snapshots[i - 1];
    const cur = stable.snapshots[i];
    const expectedCached = prev.compacted ? model.AGENT_PREFIX_TOKENS : prev.inputTokens;
    assert.equal(cur.cachedTokens, expectedCached, `turn ${cur.turn} cached tokens`);
    assert.equal(cur.uncachedTokens, cur.inputTokens - cur.cachedTokens);
  }

  // Totals
  assert.equal(stable.totalInputTokens, 485_500);
  assert.equal(stable.totalCachedTokens, 360_500);
  assert.equal(stable.totalUncachedTokens, 125_000);
  assert.equal(stable.totalCachedTokens + stable.totalUncachedTokens, stable.totalInputTokens);
  assertClose(stable.totalCostUsd, 0.48315, 1e-12);
  assertClose(
    stable.snapshots.reduce((acc, snap) => acc + snap.turnCostUsd, 0),
    stable.totalCostUsd,
    1e-12,
  );
  assert.equal(stable.finalContextTokens, 43_500);
  assert.equal(stable.snapshots.at(-1)!.cumulativeCostUsd, stable.totalCostUsd);
});

test("agent loop: unstable prefix invalidates the KV cache and costs ~3× stable prefix", () => {
  const stable = model.runAgentLoop({ mode: "stable", thresholdPct: 80, autoCompaction: true });
  const unstable = model.runAgentLoop({ mode: "unstable", thresholdPct: 80, autoCompaction: true });

  assert.equal(unstable.snapshots.length, 10);
  assert.deepEqual(unstable.compactionTurns, [9]);
  assert.equal(unstable.overflowTurn, null);

  for (const snap of unstable.snapshots) {
    assert.equal(snap.cachedTokens, 0, `turn ${snap.turn} cached`);
    assert.equal(snap.uncachedTokens, snap.inputTokens, `turn ${snap.turn} uncached`);
    assert.equal(snap.cacheHitRate, 0, `turn ${snap.turn} hit rate`);
    assert.equal(snap.cumulativeUncachedTokens, snap.cumulativeInputTokens);
    assert.equal(
      snap.state,
      snap.compacted ? "compacted" : "cache-bust",
      `turn ${snap.turn} state`,
    );
    assertClose(snap.turnCostUsd, (snap.inputTokens * 3) / 1_000_000, 1e-12);
  }
  // Token/context evolution is identical in both modes (same trace, same compaction)
  assert.deepEqual(
    unstable.snapshots.map((s) => [s.inputTokens, s.contextTokens, s.compacted, s.overflow]),
    stable.snapshots.map((s) => [s.inputTokens, s.contextTokens, s.compacted, s.overflow]),
  );
  assert.equal(unstable.totalInputTokens, 485_500);
  assert.equal(unstable.totalCachedTokens, 0);
  assert.equal(unstable.totalUncachedTokens, 485_500);
  assertClose(unstable.totalCostUsd, 1.4565, 1e-12);

  const multiplier = unstable.totalCostUsd / stable.totalCostUsd;
  assertClose(multiplier, 1.4565 / 0.48315, 1e-9);
  assert.ok(multiplier > 3 && multiplier < 3.1, `multiplier = ${multiplier}`);
  assertClose(model.agentCostMultiplier(unstable, stable), multiplier, 1e-12);
  assert.equal(model.agentCostMultiplier(stable, stable), 1);
  assert.ok(unstable.snapshots[1].cumulativeCostUsd > stable.snapshots[1].cumulativeCostUsd);
});

test("agent loop: without auto-compaction turn 10 overflows the 128k window", () => {
  const off = model.runAgentLoop({ mode: "stable", thresholdPct: 80, autoCompaction: false });
  assert.equal(off.snapshots.length, 10);
  assert.deepEqual(off.compactionTurns, []);
  assert.equal(off.overflowTurn, 10);

  const last = off.snapshots.at(-1)!;
  assert.equal(last.turn, 10);
  assert.equal(last.inputTokens, 121_000);
  assert.equal(last.cachedTokens, 97_000);
  assert.equal(last.uncachedTokens, 24_000);
  assert.equal(last.contextTokens, 130_500);
  assert.equal(last.overflow, true);
  assert.equal(last.overflowTokens, 2_500);
  assert.equal(last.state, "overflow");
  assert.equal(last.compacted, false);
  assert.ok(last.usagePct > 100);
  assert.equal(last.segments.freeHeadroom, 0);
  assert.equal(
    last.segments.prefix +
      last.segments.compactedSummary +
      last.segments.cachedHistory +
      last.segments.freshToolOutputs,
    130_500,
  );

  // Turns 1–9 do not overflow and keep free headroom = limit − context
  for (const snap of off.snapshots.slice(0, 9)) {
    assert.equal(snap.overflow, false);
    assert.equal(snap.segments.freeHeadroom, model.AGENT_CONTEXT_LIMIT - snap.contextTokens);
  }

  assert.equal(off.totalInputTokens, 572_500);
  assert.equal(off.totalCachedTokens, 451_500);
  assert.equal(off.totalUncachedTokens, 121_000);
  assertClose(off.totalCostUsd, 0.49845, 1e-12);

  // Unstable prefix without compaction is even more expensive
  const offUnstable = model.runAgentLoop({
    mode: "unstable",
    thresholdPct: 80,
    autoCompaction: false,
  });
  assert.equal(offUnstable.overflowTurn, 10);
  assertClose(offUnstable.totalCostUsd, 1.7175, 1e-12);
  assert.ok(offUnstable.totalCostUsd > off.totalCostUsd * 3.4);

  // Compaction saves both tokens and dollars compared with the un-compacted run
  const on = model.runAgentLoop({ mode: "stable", thresholdPct: 80, autoCompaction: true });
  assert.ok(on.totalInputTokens < off.totalInputTokens);
  assert.ok(on.totalCostUsd < off.totalCostUsd);
  const onUnstable = model.runAgentLoop({
    mode: "unstable",
    thresholdPct: 80,
    autoCompaction: true,
  });
  assert.ok(onUnstable.totalCostUsd < offUnstable.totalCostUsd);
});

test("agent loop: compaction thresholds across 60%–90% trigger at exact turns and never overflow", () => {
  const matrix: Array<[number, number[], number]> = [
    [60, [7], 64_000],
    [65, [7], 64_000],
    [70, [8], 55_500],
    [75, [8], 55_500],
    [80, [9], 43_500],
    [85, [9], 43_500],
    [90, [9], 43_500],
  ];
  for (const [pct, turns, finalContext] of matrix) {
    for (const mode of ["stable", "unstable"] as const) {
      const run = model.runAgentLoop({ mode, thresholdPct: pct, autoCompaction: true });
      assert.deepEqual(run.compactionTurns, turns, `${mode} ${pct}% compaction turns`);
      assert.equal(run.overflowTurn, null, `${mode} ${pct}% overflow`);
      assert.equal(run.snapshots.length, 10);
      assert.equal(run.finalContextTokens, finalContext, `${mode} ${pct}% final context`);
      assert.equal(run.thresholdTokens, Math.round((model.AGENT_CONTEXT_LIMIT * pct) / 100));
    }
  }

  // Boundary: at 60% (76,800 tokens) turn 6 ends at 76,500 — just below the threshold
  const low = model.runAgentLoop({ mode: "stable", thresholdPct: 60, autoCompaction: true });
  assert.equal(low.snapshots[5].contextTokens, 76_500);
  assert.equal(low.snapshots[5].compacted, false);
  assert.equal(low.snapshots[6].compacted, true);
  assert.equal(low.snapshots[6].contextTokens, 18_500); // 6,000 prefix + 4,000 summary + 8,500 fresh
  // Boundary: at 80% (102,400) turn 8 ends at 97,000 < threshold
  const mid = model.runAgentLoop({ mode: "stable", thresholdPct: 80, autoCompaction: true });
  assert.equal(mid.snapshots[7].contextTokens, 97_000);
  assert.equal(mid.snapshots[7].compacted, false);
  assert.equal(mid.snapshots[8].compacted, true);

  // Threshold slider is clamped to [60, 90]
  assert.equal(model.agentThresholdTokens(10), 76_800);
  assert.equal(model.agentThresholdTokens(200), 115_200);
  const clampedLow = model.runAgentLoop({ mode: "stable", thresholdPct: 10, autoCompaction: true });
  assert.equal(clampedLow.thresholdPct, 60);
  assert.equal(clampedLow.thresholdTokens, 76_800);
  assert.deepEqual(clampedLow.compactionTurns, [7]);
  const clampedHigh = model.runAgentLoop({ mode: "stable", thresholdPct: 200, autoCompaction: true });
  assert.equal(clampedHigh.thresholdPct, 90);
  assert.equal(clampedHigh.thresholdTokens, 115_200);
  assert.deepEqual(clampedHigh.compactionTurns, [9]);

  // Segment sums and usage percentages stay consistent for every snapshot at every setting
  for (const pct of [60, 70, 80, 90]) {
    for (const autoCompaction of [true, false]) {
      for (const mode of ["stable", "unstable"] as const) {
        const run = model.runAgentLoop({ mode, thresholdPct: pct, autoCompaction });
        for (const snap of run.snapshots) {
          const seg = snap.segments;
          const used =
            seg.prefix + seg.compactedSummary + seg.cachedHistory + seg.freshToolOutputs;
          assert.equal(used, snap.contextTokens);
          assert.equal(snap.usagePct, (snap.contextTokens / model.AGENT_CONTEXT_LIMIT) * 100);
          if (snap.overflow) {
            assert.equal(seg.freeHeadroom, 0);
            assert.ok(snap.overflowTokens > 0);
          } else {
            assert.equal(seg.freeHeadroom, model.AGENT_CONTEXT_LIMIT - snap.contextTokens);
            assert.equal(used + seg.freeHeadroom, model.AGENT_CONTEXT_LIMIT);
            assert.equal(snap.overflowTokens, 0);
          }
          assert.equal(seg.prefix, model.AGENT_PREFIX_TOKENS);
          assert.equal(snap.freshTokens, model.AGENT_TURNS[snap.turn - 1].freshTokens);
        }
      }
    }
  }

  const stable = model.runAgentLoop({ mode: "stable", thresholdPct: 80, autoCompaction: true });
  assert.equal(model.getAgentSnapshot(stable, 9)?.state, "compacted");
  assert.equal(model.getAgentSnapshot(stable, 0), undefined);
  assert.equal(model.getAgentSnapshot(stable, 99), undefined);
});

/* ===================== Monte Carlo Integration ===================== */

test("monte-carlo: Mulberry32 PRNG is deterministic, resumable, range-bounded and capped at 10,000", () => {
  const first = model.mulberry32Step(42);
  assert.equal(first.value, 0.6011037519201636);
  assert.equal(first.state, 1831565855);
  assert.equal(first.state, (42 + 0x6d2b79f5) >>> 0);
  const second = model.mulberry32Step(first.state);
  assert.equal(second.value, 0.44829055899754167);
  assert.equal(second.state, 3663131668);

  // Values always lie in [0, 1)
  let state = model.normalizeMonteCarloSeed(7);
  for (let i = 0; i < 2000; i++) {
    const step = model.mulberry32Step(state);
    assert.ok(step.value >= 0 && step.value < 1, `out of range value ${step.value}`);
    state = step.state;
  }

  // Seed normalization and deterministic "New Seed"
  assert.equal(model.normalizeMonteCarloSeed(0), 1);
  assert.equal(model.normalizeMonteCarloSeed(-1), 0xffffffff);
  assert.equal(model.normalizeMonteCarloSeed(Number.NaN), 1);
  assert.equal(model.nextMonteCarloSeed(42), 1083814273);
  assert.notEqual(model.nextMonteCarloSeed(42), 42);
  assert.equal(model.createMonteCarloStream("quarter-circle", 42).seed, 42);

  // Same seed ⇒ identical samples; resumed batches equal one big batch
  const full = model.monteCarloRun("quarter-circle", 42, 500);
  const again = model.monteCarloRun("quarter-circle", 42, 500);
  assert.deepEqual(again.samples, full.samples);
  assert.deepEqual(again.summary, full.summary);
  assert.deepEqual(again.checkpoints, full.checkpoints);
  assert.notDeepEqual(model.monteCarloRun("quarter-circle", 43, 500).samples, full.samples);

  const stream = model.createMonteCarloStream("quarter-circle", 42);
  const partA = model.drawMonteCarloBatch(stream, 200);
  const partB = model.drawMonteCarloBatch(stream, 300);
  assert.equal(stream.count, 500);
  assert.deepEqual([...partA, ...partB], full.samples);

  // Rendering/sampling cap at 10,000 samples
  const capped = model.createMonteCarloStream("quarter-circle", 42);
  assert.equal(model.MONTE_CARLO_MAX_SAMPLES, 10000);
  assert.equal(model.drawMonteCarloBatch(capped, 20000).length, 10000);
  assert.equal(capped.count, 10000);
  assert.equal(model.drawMonteCarloBatch(capped, 50).length, 0);
  assert.equal(capped.count, 10000);
  assert.equal(model.monteCarloRun("quarter-circle", 42, 99999).samples.length, 10000);

  // Helper outputs for defaults & presets
  assert.equal(model.MONTE_CARLO_DEFAULT_SEED, 42);
  assert.equal(model.MONTE_CARLO_DEFAULT_SAMPLES, 1000);
  assert.equal(model.MONTE_CARLO_PRESETS.length, 2);
  assert.equal(model.getMonteCarloPreset("quarter-circle").scale, 4);
  assert.equal(model.getMonteCarloPreset("curve-exp").scale, 1);
  assert.equal(model.getMonteCarloPreset("curve-exp").trueValue, 0.746824132812427);
});

test("monte-carlo: quarter circle reproduces seed-42 reference values, hits and standard errors", () => {
  const run1000 = model.monteCarloRun("quarter-circle", 42, 1000);
  assert.equal(run1000.samples.length, 1000);
  assert.equal(run1000.summary.n, 1000);
  assert.equal(run1000.summary.hits, 784);
  assert.equal(run1000.summary.estimate, 3.136);
  assertClose(run1000.summary.absError, Math.abs(3.136 - Math.PI), 1e-12, "1000 abs error");
  assert.ok(run1000.summary.absError < 0.01);
  const expectedStd = 4 * Math.sqrt((784 / 1000) * (1 - 784 / 1000) / 1000);
  assertClose(run1000.summary.stdError, expectedStd, 1e-12, "1000 empirical SE");
  assertClose(run1000.summary.stdError, 0.052052896173027684, 1e-12);
  const pTrue = Math.PI / 4;
  assertClose(
    run1000.summary.theoreticalStdError,
    4 * Math.sqrt((pTrue * (1 - pTrue)) / 1000),
    1e-12,
    "1000 theoretical SE",
  );

  // Every point lies in [0,1)² and is classified by x² + y² ≤ 1
  for (const pt of run1000.samples) {
    assert.ok(pt.x >= 0 && pt.x < 1 && pt.y >= 0 && pt.y < 1);
    assert.equal(pt.inside, pt.x * pt.x + pt.y * pt.y <= 1);
  }
  assert.equal(run1000.samples.filter((pt) => pt.inside).length, 784);

  const run10000 = model.monteCarloRun("quarter-circle", 42, 10000);
  assert.equal(run10000.summary.hits, 7894);
  assert.equal(run10000.summary.estimate, 3.1576);
  assertClose(run10000.summary.absError, Math.abs(3.1576 - Math.PI), 1e-12);
  assertClose(run10000.summary.stdError, 0.016309390669181974, 1e-12);
  // The 10k run shares the exact prefix of the 1k run
  assert.deepEqual(run10000.samples.slice(0, 1000), run1000.samples);

  // Accuracy across several fixed seeds at N = 10,000 (within ~4.5σ)
  for (const seed of [42, 1337, 20250314, 314159, 271828]) {
    const summary = model.monteCarloRun("quarter-circle", seed, 10000).summary;
    assert.ok(summary.absError < 0.08, `seed ${seed} error ${summary.absError}`);
  }
  // Monte Carlo error scales like 1/√N: the mean |error| over 40 seeds stays near σ/√N
  let sumAbs = 0;
  for (let s = 1; s <= 40; s++) {
    sumAbs += model.monteCarloRun("quarter-circle", s * 7919, 10000).summary.absError;
  }
  const meanAbs = sumAbs / 40;
  assert.ok(meanAbs > 0.006 && meanAbs < 0.03, `mean |error| over 40 seeds = ${meanAbs}`);
});

test("monte-carlo: curve integral e^(−x²) matches high-precision quadrature and classification", () => {
  const preset = model.getMonteCarloPreset("curve-exp");
  assertClose(preset.trueValue, 0.746824132812427, 1e-14);

  // Composite Simpson quadrature independently confirms ∫₀¹ e^(−x²) dx
  const n = 2000;
  const h = 1 / n;
  let simpson = Math.exp(0) + Math.exp(-1);
  for (let i = 1; i < n; i++) {
    const x = i * h;
    simpson += (i % 2 === 0 ? 2 : 4) * Math.exp(-x * x);
  }
  const integral = (simpson * h) / 3;
  assertClose(integral, preset.trueValue, 1e-10, "Simpson integral vs trueValue");

  const run = model.monteCarloRun("curve-exp", 42, 1000);
  assert.equal(run.summary.hits, 746);
  assert.equal(run.summary.estimate, 0.746);
  assertClose(run.summary.absError, 0.746824132812427 - 0.746, 1e-12);
  assertClose(run.summary.stdError, Math.sqrt((0.746 * 0.254) / 1000), 1e-12);
  assertClose(run.summary.stdError, 0.013765318739498916, 1e-12);
  for (const pt of run.samples) {
    assert.ok(pt.x >= 0 && pt.x < 1 && pt.y >= 0 && pt.y < 1);
    assert.equal(pt.inside, pt.y <= Math.exp(-pt.x * pt.x));
  }
  assert.equal(run.samples.filter((pt) => pt.inside).length, 746);

  const run10000 = model.monteCarloRun("curve-exp", 42, 10000);
  assert.equal(run10000.summary.estimate, 0.7488);
  assert.ok(run10000.summary.absError < 0.005);
  assert.deepEqual(run10000.samples.slice(0, 1000), run.samples);
  for (const seed of [42, 1337, 20250314, 314159, 271828]) {
    const summary = model.monteCarloRun("curve-exp", seed, 10000).summary;
    assert.ok(summary.absError < 0.03, `curve seed ${seed} error ${summary.absError}`);
  }
});

test("monte-carlo: empty, all-hit and hand-crafted samples follow estimator & SE formulas", () => {
  const empty = model.monteCarloSummary("quarter-circle", []);
  assert.equal(empty.n, 0);
  assert.equal(empty.hits, 0);
  assert.equal(empty.hitRate, 0);
  assert.equal(empty.estimate, 0);
  assert.equal(empty.absError, Math.PI);
  assert.ok(Number.isNaN(empty.stdError));
  assert.ok(Number.isNaN(empty.theoreticalStdError));
  assert.deepEqual(model.monteCarloCheckpoints([], "quarter-circle"), []);
  assert.deepEqual(model.monteCarloCheckpoints([], "curve-exp"), []);
  const zeroRun = model.monteCarloRun("quarter-circle", 42, 0);
  assert.equal(zeroRun.samples.length, 0);
  assert.deepEqual(zeroRun.checkpoints, []);

  const crafted = model.monteCarloSummary("quarter-circle", [
    { x: 0, y: 0, inside: true },
    { x: 0.9, y: 0.9, inside: false },
  ]);
  assert.equal(crafted.hits, 1);
  assert.equal(crafted.hitRate, 0.5);
  assert.equal(crafted.estimate, 2);
  assertClose(crafted.absError, Math.abs(2 - Math.PI), 1e-12);
  assertClose(crafted.stdError, 4 * Math.sqrt((0.5 * 0.5) / 2), 1e-12);
  assertClose(crafted.stdError, Math.SQRT2, 1e-12);
  const craftedTrueP = Math.PI / 4;
  assertClose(
    crafted.theoreticalStdError,
    4 * Math.sqrt((craftedTrueP * (1 - craftedTrueP)) / 2),
    1e-12,
  );

  const allHit = model.monteCarloSummary("curve-exp", [
    { x: 0.1, y: 0.1, inside: true },
    { x: 0.2, y: 0.2, inside: true },
  ]);
  assert.equal(allHit.estimate, 1);
  assert.equal(allHit.stdError, 0);
  assertClose(allHit.absError, 1 - 0.746824132812427, 1e-12);
});

test("monte-carlo: log-log checkpoints and O(1/√N) reference line verify the 4× samples rule", () => {
  const run = model.monteCarloRun("quarter-circle", 42, 1000);
  const cps = run.checkpoints;
  assert.ok(cps.length > 40 && cps.length < 160, `checkpoint count ${cps.length}`);
  assert.equal(cps[0].n, 1);
  assert.equal(cps.at(-1)!.n, 1000);
  // The first 12 samples are recorded at every N
  for (let i = 0; i < 12; i++) assert.equal(cps[i].n, i + 1);
  for (let i = 1; i < cps.length; i++) {
    assert.ok(cps[i].n > cps[i - 1].n, "checkpoint N strictly increases");
    if (cps[i - 1].n > 13) {
      assert.ok(cps[i].n / cps[i - 1].n <= 1.18, `log-spaced step at n=${cps[i].n}`);
    }
  }
  // Each checkpoint equals the prefix summary at its N
  for (const cp of cps) {
    const summary = model.monteCarloSummary("quarter-circle", run.samples.slice(0, cp.n));
    assert.equal(cp.hits, summary.hits, `checkpoint n=${cp.n} hits`);
    assertClose(cp.estimate, summary.estimate, 1e-12);
    assertClose(cp.absError, summary.absError, 1e-12);
    assertClose(cp.stdError, summary.stdError, 1e-12);
  }
  // Odd final N is still recorded as the last checkpoint
  const oddRun = model.monteCarloRun("curve-exp", 7, 777);
  assert.equal(oddRun.summary.n, 777);
  assert.equal(oddRun.checkpoints.at(-1)!.n, 777);
  assertClose(oddRun.checkpoints.at(-1)!.absError, oddRun.summary.absError, 1e-12);

  // Reference line: σ/√N with σ = scale·√(p(1−p)), p = trueValue / scale
  const pCircle = Math.PI / 4;
  const sigmaCircle = 4 * Math.sqrt(pCircle * (1 - pCircle));
  assertClose(sigmaCircle, 1.642183367736324, 1e-12);
  assertClose(model.monteCarloReferenceSigma("quarter-circle"), sigmaCircle, 1e-12);
  assertClose(model.monteCarloReferenceError("quarter-circle", 10000), sigmaCircle / 100, 1e-12);
  const pCurve = 0.746824132812427;
  assertClose(
    model.monteCarloReferenceSigma("curve-exp"),
    Math.sqrt(pCurve * (1 - pCurve)),
    1e-12,
  );
  assert.ok(Number.isNaN(model.monteCarloReferenceError("curve-exp", 0)));
  assert.ok(Number.isNaN(model.monteCarloReferenceError("quarter-circle", -5)));

  // O(1/√N): 4× the samples halves the theoretical error for both presets
  for (const id of ["quarter-circle", "curve-exp"] as const) {
    for (const n of [100, 400, 2500]) {
      const ratio =
        model.monteCarloReferenceError(id, n) / model.monteCarloReferenceError(id, n * 4);
      assertClose(ratio, 2, 1e-12, `${id} N=${n} → 4N`);
    }
  }

  // The 10k run ends exactly at N = 10,000 and matches its summary
  const run10k = model.monteCarloRun("quarter-circle", 42, 10000);
  assert.equal(run10k.checkpoints.at(-1)!.n, 10000);
  assertClose(run10k.checkpoints.at(-1)!.absError, run10k.summary.absError, 1e-12);
  assertClose(run10k.checkpoints.at(-1)!.stdError, run10k.summary.stdError, 1e-12);
});
