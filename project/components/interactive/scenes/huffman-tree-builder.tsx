"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecay,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  HUFFMAN_PRESETS,
  buildHuffman,
  formatHuffmanWeight,
  getHuffmanPreset,
  type HuffmanPresetId,
  type HuffmanResult,
  type HuffmanSymbolInput,
} from "./pro-cs-models";
import styles from "../interactive.module.css";

const DEFAULT_PRESET: HuffmanPresetId = "skewed";
const MIN_WEIGHT = 1;
const MAX_WEIGHT = 70;
const WEIGHT_STEP = 0.25;
const AUTOPLAY_MS = 900;

function presetInputs(id: HuffmanPresetId): HuffmanSymbolInput[] {
  return getHuffmanPreset(id).symbols.map((symbol) => ({ ...symbol }));
}

interface HuffmanLayout {
  stacked: boolean;
  tree: { x: number; y: number; w: number; h: number };
  table: { x: number; y: number; w: number; h: number };
}

function computeHuffmanLayout(w: number, h: number): HuffmanLayout {
  const stacked = w < 580;
  const pad = stacked ? 8 : 12;
  if (!stacked) {
    const treeW = Math.round((w - pad * 2) * 0.61);
    const tableX = pad + treeW + 10;
    const tableW = w - tableX - pad;
    return {
      stacked,
      tree: { x: pad, y: 30, w: treeW, h: h - 40 },
      table: { x: tableX, y: 26, w: tableW, h: h - 36 },
    };
  }
  const bodyH = h - 12;
  const treeTotalH = Math.round(bodyH * 0.585);
  return {
    stacked,
    tree: { x: pad, y: 28, w: w - pad * 2, h: treeTotalH - 28 },
    table: { x: pad + 2, y: treeTotalH + 8, w: w - pad * 2 - 4, h: bodyH - treeTotalH - 8 },
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.max(0, Math.min(r, h / 2, w / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

interface HuffmanSceneState {
  result: HuffmanResult;
  step: number;
  /** Decaying 1 → 0 pulse used to animate the highlight halo of the newest merge. */
  pulse: number;
}

export function HuffmanTreeBuilderScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [presetId, setPresetId] = useState<HuffmanPresetId>(DEFAULT_PRESET);
  const [weights, setWeights] = useState<HuffmanSymbolInput[]>(() => presetInputs(DEFAULT_PRESET));
  const [step, setStep] = useState(() => getHuffmanPreset(DEFAULT_PRESET).symbols.length - 1);
  const [autoPlay, setAutoPlay] = useState(false);

  const result = useMemo(() => buildHuffman(weights), [weights]);
  const safeStep = clamp(step, 0, result.steps.length);
  const preset = getHuffmanPreset(presetId);
  const modified =
    weights.length !== preset.symbols.length ||
    weights.some(
      (item, index) =>
        item.symbol !== preset.symbols[index]?.symbol || item.weight !== preset.symbols[index]?.weight,
    );

  const stateRef = useRef<HuffmanSceneState>({ result, step: safeStep, pulse: 1 });
  stateRef.current.result = result;
  stateRef.current.step = safeStep;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const res = st.result;
      const curStep = clamp(st.step, 0, res.steps.length);
      const moving = expDecay(st, "pulse", 0, dt, 4.5, 0.012);

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const layout = computeHuffmanLayout(w, h);
      const byId = new Map(res.nodes.map((node) => [node.id, node]));
      const merge = curStep >= 1 && curStep <= res.steps.length ? res.steps[curStep - 1] : null;
      const highlightedIds = new Set<string>();
      if (merge) {
        highlightedIds.add(merge.leftId);
        highlightedIds.add(merge.rightId);
        highlightedIds.add(merge.newNodeId);
      }
      const mergeLeaves = new Set<string>(
        merge ? (byId.get(merge.newNodeId)?.leaves ?? []) : [],
      );
      // At the final step the root merge spans every symbol; only highlight intermediate merges in the table.
      const highlightedLeaves = curStep >= 1 && curStep < res.steps.length ? mergeLeaves : null;

      // ---- Top status line ----
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = layout.stacked
        ? "600 10px system-ui, -apple-system, sans-serif"
        : "600 10.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = merge && curStep < res.steps.length ? P.accentInk : P.muted;
      let status: string;
      if (curStep === 0) {
        status =
          curLang === "en"
            ? `Step 0 · ${res.codewords.length} leaves in the min-heap (no merges yet)`
            : `第 0 步 · ${res.codewords.length} 个叶子进入最小堆（尚未合并）`;
      } else if (merge) {
        status =
          curLang === "en"
            ? `Step ${curStep}/${res.steps.length} · merge ${merge.leftLabel} + ${merge.rightLabel} → ${merge.newLabel} · ${merge.remainingCount} in heap`
            : `第 ${curStep}/${res.steps.length} 步 · 合并 ${merge.leftLabel} + ${merge.rightLabel} → ${merge.newLabel} · 堆中余 ${merge.remainingCount} 项`;
      } else {
        status = "";
      }
      ctx.fillText(status, 12, 15);
      ctx.restore();

      // ---- Tree geometry: leaves at in-order slots, internal nodes at child midpoints ----
      const area = layout.tree;
      const leafOrder: string[] = [];
      const collectLeaves = (id: string) => {
        const node = byId.get(id);
        if (!node) return;
        if (node.isLeaf) {
          leafOrder.push(id);
          return;
        }
        collectLeaves(node.leftId!);
        collectLeaves(node.rightId!);
      };
      collectLeaves(res.rootId);

      const slotX = new Map<string, number>();
      const slotCount = Math.max(1, leafOrder.length);
      leafOrder.forEach((id, index) => {
        slotX.set(id, area.x + ((index + 0.5) / slotCount) * area.w);
      });
      const xCache = new Map<string, number>();
      const xOf = (id: string): number => {
        const cached = xCache.get(id);
        if (cached !== undefined) return cached;
        const node = byId.get(id)!;
        const x = node.isLeaf
          ? slotX.get(id) ?? area.x + area.w / 2
          : (xOf(node.leftId!) + xOf(node.rightId!)) / 2;
        xCache.set(id, x);
        return x;
      };

      const maxDepth = Math.max(1, res.maxDepth);
      const depthGap = Math.min(68, (area.h - 36) / maxDepth);
      const topY = area.y + 18 + Math.max(0, (area.h - 36 - depthGap * maxDepth) / 2);
      const yOf = (depth: number) => topY + depth * depthGap;

      // ---- Edges (only those whose parent has been created yet) ----
      for (const node of res.nodes) {
        if (node.isLeaf || node.createdAtStep > curStep) continue;
        const px = xOf(node.id);
        const py = yOf(node.depth);
        const isMergeParent = merge !== null && merge.newNodeId === node.id;
        for (const side of [0, 1] as const) {
          const childId = side === 0 ? node.leftId! : node.rightId!;
          const child = byId.get(childId)!;
          const cx = xOf(childId);
          const cy = yOf(child.depth);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(cx, cy);
          if (isMergeParent) {
            ctx.strokeStyle = P.accent;
            ctx.lineWidth = 2.6 + st.pulse * 1.3;
            ctx.globalAlpha = 0.78 + st.pulse * 0.22;
          } else {
            ctx.strokeStyle = P.lineStrong;
            ctx.lineWidth = 1.5;
          }
          ctx.stroke();
          ctx.restore();

          // Edge bit ("0" = left / smaller weight, "1" = right)
          const t = 0.46;
          const lx = px + (cx - px) * t + (side === 0 ? -9 : 9);
          const ly = py + (cy - py) * t;
          ctx.save();
          ctx.fillStyle = isMergeParent ? P.accentInk : P.muted;
          ctx.font = "700 9.5px ui-monospace, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(side === 0 ? "0" : "1", lx, ly);
          ctx.restore();
        }
      }

      // ---- Nodes ----
      for (const node of res.nodes) {
        if (node.createdAtStep > curStep) continue;
        const x = xOf(node.id);
        const y = yOf(node.depth);
        const isHi = highlightedIds.has(node.id);

        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (node.isLeaf) {
          const bw = 36;
          const bh = 30;
          const r = 8;
          if (isHi) {
            ctx.strokeStyle = P.accent;
            ctx.globalAlpha = 0.22 + st.pulse * 0.48;
            ctx.lineWidth = 2;
            roundRectPath(ctx, x - bw / 2 - 4, y - bh / 2 - 4, bw + 8, bh + 8, r + 3);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = isHi ? P.accentSoft : P.surface;
          roundRectPath(ctx, x - bw / 2, y - bh / 2, bw, bh, r);
          ctx.fill();
          ctx.strokeStyle = isHi ? P.accent : P.lineStrong;
          ctx.lineWidth = isHi ? 2.2 : 1.4;
          ctx.stroke();

          ctx.font = "700 12px ui-monospace, monospace";
          ctx.fillStyle = P.ink;
          ctx.fillText(node.symbol ?? "", x, y - 5.5);
          ctx.font = "600 9px ui-monospace, monospace";
          ctx.fillStyle = isHi ? P.accentInk : P.muted;
          ctx.fillText(formatHuffmanWeight(node.rawWeight), x, y + 8);
        } else {
          const label = `${node.label}:${formatHuffmanWeight(node.rawWeight)}`;
          ctx.font = "700 10.5px ui-monospace, monospace";
          const bw = Math.max(30, ctx.measureText(label).width + 16);
          const bh = 22;
          if (isHi) {
            ctx.strokeStyle = P.accent;
            ctx.globalAlpha = 0.22 + st.pulse * 0.48;
            ctx.lineWidth = 2;
            roundRectPath(ctx, x - bw / 2 - 4, y - bh / 2 - 4, bw + 8, bh + 8, 14);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = isHi ? P.accentSoft : P.codeBg;
          roundRectPath(ctx, x - bw / 2, y - bh / 2, bw, bh, 11);
          ctx.fill();
          ctx.strokeStyle = isHi ? P.accent : P.lineStrong;
          ctx.lineWidth = isHi ? 2.2 : 1.4;
          ctx.stroke();

          ctx.font = "700 10.5px ui-monospace, monospace";
          ctx.fillStyle = isHi ? P.accentInk : P.ink;
          ctx.fillText(label, x, y + 0.5);
        }
        ctx.restore();
      }

      // ---- Codeword table ----
      const tb = layout.table;
      const colSym = Math.round(tb.w * 0.16);
      const colP = Math.round(tb.w * 0.22);
      const colCode = Math.round(tb.w * 0.42);
      const xSym = tb.x + 8;
      const xP = tb.x + colSym + colP / 2;
      const xCode = tb.x + colSym + colP + colCode / 2;
      const xLen = tb.x + tb.w - 8;
      const headH = 18;
      const rows = res.codewords;
      const rowH = clamp((tb.h - headH - 2) / Math.max(1, rows.length), 13, 26);

      ctx.save();
      ctx.font = "600 9.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.muted;
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(curLang === "en" ? "Sym" : "符号", xSym, tb.y + headH / 2);
      ctx.textAlign = "center";
      ctx.fillText("pᵢ", xP, tb.y + headH / 2);
      ctx.fillText(curLang === "en" ? "Code" : "码字", xCode, tb.y + headH / 2);
      ctx.textAlign = "right";
      ctx.fillText("ℓᵢ", xLen, tb.y + headH / 2);

      ctx.beginPath();
      ctx.moveTo(tb.x + 4, tb.y + headH);
      ctx.lineTo(tb.x + tb.w - 4, tb.y + headH);
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1;
      ctx.stroke();

      rows.forEach((row, index) => {
        const rowY = tb.y + headH + index * rowH;
        const isHi = highlightedLeaves !== null && highlightedLeaves.has(row.symbol);
        if (isHi) {
          ctx.fillStyle = P.accentSoft;
          roundRectPath(ctx, tb.x + 2, rowY + 1, tb.w - 4, rowH - 2, 5);
          ctx.fill();
        } else if (index % 2 === 1) {
          ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.028)" : "rgba(20,34,56,0.028)";
          ctx.fillRect(tb.x + 2, rowY + 1, tb.w - 4, rowH - 2);
        }
        const cy = rowY + rowH / 2 + 0.5;
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.fillStyle = P.ink;
        ctx.textAlign = "left";
        ctx.fillText(row.symbol, xSym, cy);
        ctx.font = "600 10.5px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.textAlign = "center";
        ctx.fillText(row.probability.toFixed(3), xP, cy);
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.fillStyle = P.accentInk;
        ctx.fillText(row.code.length > 0 ? row.code : "ε", xCode, cy);
        ctx.font = "600 10.5px ui-monospace, monospace";
        ctx.fillStyle = P.ink;
        ctx.textAlign = "right";
        ctx.fillText(String(row.length), xLen, cy);
      });
      ctx.restore();

      return moving;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  // Auto-play: schedule one merge per timeout while playing; stops at the final step.
  useEffect(() => {
    if (!autoPlay) return;
    const total = result.steps.length;
    if (total === 0 || step >= total) {
      setAutoPlay(false);
      return;
    }
    const id = window.setTimeout(() => {
      stateRef.current.pulse = 1;
      setStep((prev) => Math.min(prev + 1, total));
      loopRef.current?.kick();
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [autoPlay, step, result.steps.length]);

  const goStep = (next: number) => {
    const clamped = clamp(next, 0, result.steps.length);
    stateRef.current.pulse = 1;
    setStep(clamped);
    loopRef.current?.kick();
  };

  const selectPreset = (id: HuffmanPresetId) => {
    const chosen = getHuffmanPreset(id);
    setPresetId(id);
    setWeights(chosen.symbols.map((item) => ({ ...item })));
    setAutoPlay(false);
    const finalStep = chosen.symbols.length - 1;
    setStep(finalStep);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const adjustWeight = (index: number, value: number) => {
    const snapping = Math.round(value / WEIGHT_STEP) * WEIGHT_STEP;
    const nextWeight = clamp(snapping, MIN_WEIGHT, MAX_WEIGHT);
    setAutoPlay(false);
    setWeights((prev) =>
      prev.map((item, i) => (i === index ? { ...item, weight: nextWeight } : item)),
    );
    setStep(weights.length - 1);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const resetAll = () => {
    setAutoPlay(false);
    const base = getHuffmanPreset(presetId);
    setWeights(base.symbols.map((item) => ({ ...item })));
    setStep(base.symbols.length - 1);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const togglePlay = () => {
    if (autoPlay) {
      setAutoPlay(false);
      return;
    }
    if (result.steps.length === 0) return;
    if (safeStep >= result.steps.length) {
      stateRef.current.step = 0;
      setStep(0);
    }
    stateRef.current.pulse = 1;
    setAutoPlay(true);
    loopRef.current?.kick();
  };

  const handlePointerDown = () => {
    if (result.steps.length === 0) return;
    setAutoPlay(false);
    goStep(safeStep >= result.steps.length ? 0 : safeStep + 1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
      e.preventDefault();
      setAutoPlay(false);
      goStep(safeStep + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setAutoPlay(false);
      goStep(safeStep - 1);
    } else if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
    }
  };

  // ---- Live probe & readout text ----
  const currentMerge =
    safeStep >= 1 && safeStep <= result.steps.length ? result.steps[safeStep - 1] : null;
  const hStr = result.entropy.toFixed(3);
  const lStr = result.avgLength.toFixed(3);
  const kStr = result.kraftSum.toFixed(3);
  const redStr = result.redundancy.toFixed(3);
  const redStr4 = result.redundancy.toFixed(4);
  const exactBound = Math.abs(result.redundancy) < 1e-9;

  let probeText = "";
  if (safeStep === 0) {
    probeText =
      lang === "en"
        ? `Step 0: ${result.codewords.length} leaves enter the min-heap. Press Next (or → / Space) to merge the two smallest weights.`
        : `第 0 步：${result.codewords.length} 个叶子按权重进入最小堆；点击「下一步」（或 → / 空格）合并最小的两项。`;
  } else if (currentMerge && safeStep < result.steps.length) {
    probeText =
      lang === "en"
        ? `Step ${safeStep}/${result.steps.length}: pop the two smallest, ${currentMerge.leftLabel} and ${currentMerge.rightLabel}, merge into ${currentMerge.newLabel}; ${currentMerge.remainingCount} nodes remain in the heap.`
        : `第 ${safeStep}/${result.steps.length} 步：弹出最小的 ${currentMerge.leftLabel} 与 ${currentMerge.rightLabel}，合并为 ${currentMerge.newLabel}；堆中剩余 ${currentMerge.remainingCount} 项。`;
  } else if (exactBound) {
    probeText =
      lang === "en"
        ? `Complete: root ${currentMerge?.newLabel ?? ""} covers all symbols. Every pᵢ is a power of 2, so ℓᵢ = −log₂ pᵢ and L = H(X) = ${hStr} bit — zero redundancy, exactly on the Shannon bound.`
        : `合并完成：根结点 ${currentMerge?.newLabel ?? ""} 覆盖全部符号。每个 pᵢ 都是 2 的幂，ℓᵢ = −log₂ pᵢ，因此 L = H(X) = ${hStr} bit，冗余为 0，精确达到香农下界。`;
  } else {
    const extra = modified
      ? lang === "en"
        ? ` Weights edited (total ${formatHuffmanWeight(result.totalRawWeight)}).`
        : `已微调权重（当前总权重 ${formatHuffmanWeight(result.totalRawWeight)}）。`
      : "";
    probeText =
      lang === "en"
        ? `Complete: ${result.codewords.length} symbols, Kraft sum ${kStr} = 1. H(X) = ${hStr}, L = ${lStr}, redundancy L − H = ${redStr} bit — H(X) ≤ L < H(X) + 1.${extra}`
        : `合并完成：共 ${result.codewords.length} 个符号，Kraft 和 = ${kStr}。H(X) = ${hStr}，L = ${lStr}，冗余 L − H = ${redStr} bit，满足 H(X) ≤ L < H(X) + 1。${extra}`;
  }

  const readoutText = `H(X)=${result.entropy.toFixed(4)} · L=${result.avgLength.toFixed(4)} · Σ2^(-ℓ)=${kStr} · L−H=${redStr4} bit`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "Huffman 树构建：最小堆贪心合并与前缀码",
        en: "Huffman Tree Builder: Min-Heap Greedy Merges & Prefix Codes",
      }}
      stageHeight={380}
      mobileStageHeight={480}
      headerControls={
        <div className={styles.btnGroup} role="group" {...uiLabel("合并步骤控制", "Merge step controls")}>
          <button
            type="button"
            className={styles.btn}
            disabled={safeStep <= 0}
            onClick={() => {
              setAutoPlay(false);
              goStep(safeStep - 1);
            }}
            {...uiLabel("上一步合并", "Previous merge step")}
          >
            ← <UiText zh="上一步" en="Prev" />
          </button>
          <button
            type="button"
            className={styles.btn}
            disabled={safeStep >= result.steps.length}
            onClick={() => {
              setAutoPlay(false);
              goStep(safeStep + 1);
            }}
            {...uiLabel("下一步合并", "Next merge step")}
          >
            <UiText zh="下一步" en="Next" /> →
          </button>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={autoPlay}
            disabled={result.steps.length === 0}
            onClick={togglePlay}
          >
            {autoPlay ? <UiText zh="⏸ 暂停" en="⏸ Pause" /> : <UiText zh="▶ 自动播放" en="▶ Auto-play" />}
          </button>
          <button type="button" className={styles.btn} onClick={resetAll}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      toolbar={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "8px 14px",
            width: "100%",
          }}
        >
          <div
            className={styles.btnGroup}
            role="group"
            {...uiLabel("选择权重预设", "Choose weight preset")}
          >
            {HUFFMAN_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.btn}
                aria-pressed={presetId === item.id && !modified}
                onClick={() => selectPreset(item.id)}
              >
                <UiText zh={item.zh} en={item.en} />
              </button>
            ))}
          </div>
          <div
            role="group"
            {...uiLabel("调节各符号权重", "Adjust symbol weights")}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(128px, 1fr))",
              gap: "4px 12px",
              flex: "1 1 300px",
              alignItems: "center",
            }}
          >
            {weights.map((item, index) => {
              const pct = ((item.weight - MIN_WEIGHT) / (MAX_WEIGHT - MIN_WEIGHT)) * 100;
              return (
                <label key={item.symbol} className={styles.sliderLabel}>
                  <span style={{ fontWeight: 700, minWidth: "1.1em" }}>{item.symbol}</span>
                  <input
                    type="range"
                    className={styles.slider}
                    style={
                      {
                        "--pct": `${clamp(pct, 0, 100)}%`,
                        flex: "1 1 66px",
                        width: "auto",
                        minWidth: 60,
                      } as CSSProperties
                    }
                    min={MIN_WEIGHT}
                    max={MAX_WEIGHT}
                    step={WEIGHT_STEP}
                    value={item.weight}
                    onChange={(e) => adjustWeight(index, Number(e.target.value))}
                    {...uiLabel(
                      `调节符号 ${item.symbol} 的权重`,
                      `Adjust weight of symbol ${item.symbol}`,
                    )}
                  />
                  <span className={styles.sliderVal} style={{ minWidth: "2.6em" }}>
                    {formatHuffmanWeight(item.weight)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      }
      probe={probeText}
      readout={readoutText}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasClickable}`}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "Huffman 树贪心合并交互画布，点击画布或按右方向键、空格键前进一步，左方向键后退，P 键自动播放，R 键重置",
          "Huffman tree greedy-merge canvas; click or press Right / Space to advance one merge step, Left to go back, P to auto-play, R to reset",
        )}
      />
    </InteractiveFrame>
  );
}
