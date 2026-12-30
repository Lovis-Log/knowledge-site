"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  ATTENTION_DK_MAX,
  ATTENTION_DK_MIN,
  ATTENTION_TOKEN_COUNT,
  ATTENTION_TOKENS,
  attentionMaxRowEntropy,
  computeAttention,
  type AttentionLang,
} from "./scene-math";
import styles from "../interactive.module.css";

const DEFAULT_DK = 8;
const DEFAULT_TAU = 1;
const DEFAULT_QUERY = 1;

function dkToSlider(dk: number): number {
  return Math.log(clamp(dk, ATTENTION_DK_MIN, ATTENTION_DK_MAX)) / Math.log(ATTENTION_DK_MAX);
}

function sliderToDk(t: number): number {
  const raw = Math.pow(ATTENTION_DK_MAX, clamp(t, 0, 1));
  return clamp(Math.round(raw), ATTENTION_DK_MIN, ATTENTION_DK_MAX);
}

function computeAttentionLayout(w: number, h: number) {
  const rows = ATTENTION_TOKEN_COUNT;
  const stacked = w < 500;
  const padX = 12;
  const padT = 20;
  const padB = 10;
  const colLabelH = 16;
  if (!stacked) {
    const leftW = Math.floor(w * 0.5);
    const labelW = Math.min(46, Math.max(36, Math.floor(leftW * 0.16)));
    const availW = leftW - padX - labelW - 12;
    const availH = h - padT - padB - colLabelH - 8;
    const gridSize = Math.max(110, Math.min(availW, availH));
    const cell = gridSize / rows;
    const gx = padX + labelW + Math.max(0, (availW - gridSize) / 2);
    const gy = padT + colLabelH + Math.max(0, (availH - gridSize) / 2);
    const panelX = leftW + 4;
    const panelW = w - panelX - padX;
    const headerY = padT + 10;
    const entH = 58;
    const barAreaTop = headerY + 30;
    const barAreaBottom = h - padB - entH;
    return {
      stacked,
      rows,
      cell,
      gx,
      gy,
      gridSize,
      colLabelY: gy - 7,
      rowLabelX: gx - 7,
      headerY,
      subHeaderY: headerY + 13,
      barAreaTop,
      barAreaBottom,
      barLabelX: panelX,
      barX0: panelX + 44,
      barRight: panelX + panelW - 42,
      entY: h - padB - entH + 2,
      panelX,
      panelW,
    };
  }
  const labelW = 34;
  const totalH = h - padT - padB;
  const heatH = Math.floor(totalH * 0.52);
  const availW = w - padX * 2 - labelW - 8;
  const gridSize = Math.max(100, Math.min(availW, heatH - colLabelH));
  const cell = gridSize / rows;
  const gx = padX + labelW + Math.max(0, (w - padX * 2 - labelW - gridSize) / 2);
  const gy = padT + colLabelH;
  const headerY = gy + gridSize + 18;
  const entH = 46;
  const barAreaTop = headerY + 24;
  const barAreaBottom = h - padB - entH;
  return {
    stacked,
    rows,
    cell,
    gx,
    gy,
    gridSize,
    colLabelY: gy - 7,
    rowLabelX: gx - 7,
    headerY,
    subHeaderY: headerY + 13,
    barAreaTop,
    barAreaBottom,
    barLabelX: padX,
    barX0: padX + 40,
    barRight: w - padX - 42,
    entY: h - padB - entH + 2,
    panelX: padX,
    panelW: w - padX * 2,
  };
}

function mixRgb(a: readonly number[], b: readonly number[], t: number): [number, number, number] {
  const u = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * u),
    Math.round(a[1] + (b[1] - a[1]) * u),
    Math.round(a[2] + (b[2] - a[2]) * u),
  ];
}

/** Sequential warm heat palette used for attention weights (works in both themes). */
function attentionHeatRgb(t: number, isDark: boolean): [number, number, number] {
  const u = Math.pow(clamp(t, 0, 1), 0.85);
  if (!isDark) {
    return u < 0.55
      ? mixRgb([255, 253, 249], [231, 198, 141], u / 0.55)
      : mixRgb([231, 198, 141], [154, 99, 30], (u - 0.55) / 0.45);
  }
  return u < 0.55
    ? mixRgb([36, 37, 41], [143, 111, 62], u / 0.55)
    : mixRgb([143, 111, 62], [230, 199, 143], (u - 0.55) / 0.45);
}

function readableTextOn(rgb: readonly number[]): string {
  const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return lum > 150 ? "#1b1f27" : "#fffdf9";
}

function weightText(w: number): string {
  if (w <= 0) return "0%";
  if (w < 0.005) return "<1%";
  return `${Math.round(w * 100)}%`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, h / 2, w / 2);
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

interface AttentionState {
  dk: number;
  scaled: boolean;
  tau: number;
  causal: boolean;
  queryIdx: number;
}

export function AttentionWeightsScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [dk, setDk] = useState(DEFAULT_DK);
  const [scaled, setScaled] = useState(true);
  const [tau, setTau] = useState(DEFAULT_TAU);
  const [causal, setCausal] = useState(false);
  const [queryIdx, setQueryIdx] = useState(DEFAULT_QUERY);

  const stateRef = useRef<AttentionState>({
    dk: DEFAULT_DK,
    scaled: true,
    tau: DEFAULT_TAU,
    causal: false,
    queryIdx: DEFAULT_QUERY,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({
      ctx,
      width: w,
      height: h,
      palette: P,
      lang: curLang,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const tokens = ATTENTION_TOKENS[curLang as AttentionLang];
      const comp = computeAttention(curLang as AttentionLang, st.dk, st.scaled, st.tau, st.causal);
      const layout = computeAttentionLayout(w, h);
      const {
        stacked,
        cell,
        gx,
        gy,
        gridSize,
        colLabelY,
        rowLabelX,
        headerY,
        subHeaderY,
        barAreaTop,
        barAreaBottom,
        barLabelX,
        barX0,
        barRight,
        entY,
        panelX,
        panelW,
        rows,
      } = layout;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const gap = cell >= 42 ? 2 : 1.5;
      const cellFontSize = cell >= 44 ? 11 : cell >= 34 ? 9.5 : 8.5;

      // ---- Attention heatmap ----
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < rows; j++) {
          const masked = comp.causalMask && j > i;
          const weight = comp.weights[i][j];
          const x = gx + j * cell + gap / 2;
          const y = gy + i * cell + gap / 2;
          const cw = cell - gap;
          ctx.save();
          if (masked) {
            ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.035)" : "rgba(20,34,56,0.035)";
            roundRectPath(ctx, x, y, cw, cw, 4);
            ctx.fill();
            ctx.strokeStyle = P.rule;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x + 6, y + cw - 6);
            ctx.lineTo(x + cw - 6, y + 6);
            ctx.stroke();
            ctx.restore();
            continue;
          }
          const rgb = attentionHeatRgb(weight, P.isDark);
          const fill = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
          ctx.fillStyle = fill;
          roundRectPath(ctx, x, y, cw, cw, 4);
          ctx.fill();
          if (i === j && !st.causal) {
            ctx.strokeStyle = P.isDark ? "rgba(255,255,255,0.10)" : "rgba(20,34,56,0.07)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.fillStyle = readableTextOn(rgb);
          ctx.font = `700 ${cellFontSize}px ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(weightText(weight), x + cw / 2, y + cw / 2 + 0.5);
          ctx.restore();
        }
      }

      // Selected query row outline
      ctx.save();
      const rowY = gy + st.queryIdx * cell - 1.5;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2;
      roundRectPath(ctx, gx - 2, rowY, gridSize + 4, cell + 1, 5);
      ctx.stroke();
      ctx.restore();

      // Column labels (keys) above, row labels (queries) left
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
      for (let j = 0; j < rows; j++) {
        ctx.fillStyle = P.muted;
        ctx.textAlign = "center";
        ctx.fillText(tokens[j], gx + (j + 0.5) * cell, colLabelY);
      }
      for (let i = 0; i < rows; i++) {
        const selected = i === st.queryIdx;
        ctx.fillStyle = selected ? P.accentInk : P.muted;
        ctx.font = selected
          ? "700 11px system-ui, -apple-system, sans-serif"
          : "600 10.5px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(tokens[i], rowLabelX, gy + (i + 0.5) * cell + 0.5);
      }
      // Tiny Q\K corner caption
      ctx.font = "600 11px ui-monospace, monospace";
      ctx.fillStyle = P.faint;
      ctx.textAlign = "right";
      ctx.globalAlpha = 0.8;
      ctx.fillText("Q \\ K", rowLabelX, colLabelY);
      ctx.restore();

      // ---- Right / bottom panel: Softmax bars + entropy ----
      ctx.save();
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const formula = st.scaled ? "Softmax(QKᵀ / √dₖ)" : "Softmax(QKᵀ)";
      ctx.fillStyle = st.scaled ? P.muted : P.danger;
      ctx.fillText(formula, panelX, headerY + 2);
      ctx.textAlign = "right";
      ctx.fillStyle = P.ink;
      ctx.font = "600 11.5px ui-monospace, monospace";
      ctx.fillText(`dₖ = ${st.dk}`, panelX + panelW, headerY + 2);

      ctx.textAlign = "left";
      ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.accentInk;
      const qLabel = curLang === "en" ? `query = “${tokens[st.queryIdx]}”` : `查询 = 「${tokens[st.queryIdx]}」`;
      ctx.fillText(qLabel, panelX, subHeaderY + 2);
      ctx.textAlign = "right";
      ctx.fillStyle = P.muted;
      const subRight = `τ = ${st.tau.toFixed(2)}${st.causal ? (curLang === "en" ? " · causal" : " · 因果") : ""}`;
      ctx.fillText(subRight, panelX + panelW, subHeaderY + 2);
      ctx.restore();

      // Bars
      const rowW = comp.weights[st.queryIdx];
      const maxIdx = rowW.reduce((best, v, i) => (v > rowW[best] ? i : best), 0);
      const barAreaH = Math.max(20, barAreaBottom - barAreaTop);
      const rowH = barAreaH / rows;
      const barH = Math.min(18, Math.max(7, rowH * 0.5));
      for (let j = 0; j < rows; j++) {
        const masked = comp.causalMask && j > st.queryIdx;
        const weight = rowW[j];
        const cy = barAreaTop + (j + 0.5) * rowH;
        const by = cy - barH / 2;
        // Track
        ctx.save();
        ctx.fillStyle = P.rule;
        ctx.globalAlpha = 0.6;
        roundRectPath(ctx, barX0, by, barRight - barX0, barH, barH / 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        // Fill
        if (!masked && weight > 0) {
          const bw = Math.max(barH, (barRight - barX0) * clamp(weight, 0, 1));
          ctx.fillStyle = j === maxIdx ? P.accent : P.blue;
          ctx.globalAlpha = j === maxIdx ? 0.95 : 0.82;
          roundRectPath(ctx, barX0, by, bw, barH, barH / 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        // Token label
        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = j === st.queryIdx ? P.accentInk : masked ? P.faint : P.ink;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(tokens[j], barLabelX, cy + 0.5);
        // Value label
        ctx.font = "600 11px ui-monospace, monospace";
        ctx.fillStyle = masked ? P.faint : P.ink;
        ctx.textAlign = "left";
        ctx.fillText(masked ? "—" : `${(weight * 100).toFixed(1)}%`, barRight + 6, cy + 0.5);
        ctx.restore();
      }

      // Entropy + Jacobian readout block
      const H = comp.entropies[st.queryIdx];
      const maxH = attentionMaxRowEntropy(st.queryIdx, st.causal);
      const ratio = maxH > 0 ? clamp(H / maxH, 0, 1) : 0;
      const jac = comp.maxJacobians[st.queryIdx];
      const saturated = maxH > 0.01 && ratio < 0.12;
      const tone = saturated ? P.danger : ratio < 0.35 ? P.accent : P.green;
      const unmaskedCount = st.causal ? Math.min(rows, st.queryIdx + 1) : rows;

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = "700 11.5px ui-monospace, monospace";
      ctx.fillStyle = saturated ? P.danger : P.ink;
      const line1 = stacked
        ? `H(p) = ${H.toFixed(2)} / ln${unmaskedCount} (${Math.round(ratio * 100)}%)${saturated ? " ⚠" : ""}`
        : `H(p) = ${H.toFixed(2)} nats · ${Math.round(ratio * 100)}% of ln${unmaskedCount}${saturated ? " ⚠" : ""}`;
      ctx.fillText(line1, panelX, entY + 10);

      const trackX = panelX;
      const trackW = panelW;
      const trackY = entY + 16;
      const trackH = 5;
      ctx.fillStyle = P.rule;
      roundRectPath(ctx, trackX, trackY, trackW, trackH, trackH / 2);
      ctx.fill();
      if (ratio > 0) {
        ctx.fillStyle = tone;
        roundRectPath(ctx, trackX, trackY, Math.max(trackH, trackW * ratio), trackH, trackH / 2);
        ctx.fill();
      }

      ctx.font = "600 11px ui-monospace, monospace";
      ctx.fillStyle = P.muted;
      const line2 = `exp(H) = ${Math.exp(H).toFixed(2)} · max ∂p/∂z = ${jac.toFixed(3)}`;
      ctx.fillText(line2, panelX, entY + (stacked ? 35 : 36));
      ctx.restore();

      return false;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const updateDk = (t: number) => {
    const next = sliderToDk(t);
    stateRef.current.dk = next;
    setDk(next);
    loopRef.current?.kick();
  };

  const updateTau = (value: number) => {
    const next = clamp(Math.round(value * 100) / 100, 0.25, 3);
    stateRef.current.tau = next;
    setTau(next);
    loopRef.current?.kick();
  };

  const updateScaled = (next: boolean) => {
    stateRef.current.scaled = next;
    setScaled(next);
    loopRef.current?.kick();
  };

  const updateCausal = (next: boolean) => {
    stateRef.current.causal = next;
    setCausal(next);
    loopRef.current?.kick();
  };

  const updateQuery = (idx: number) => {
    const next = clamp(idx, 0, ATTENTION_TOKEN_COUNT - 1);
    stateRef.current.queryIdx = next;
    setQueryIdx(next);
    loopRef.current?.kick();
  };

  const resetAll = () => {
    const st = stateRef.current;
    st.dk = DEFAULT_DK;
    st.scaled = true;
    st.tau = DEFAULT_TAU;
    st.causal = false;
    st.queryIdx = DEFAULT_QUERY;
    setDk(DEFAULT_DK);
    setScaled(true);
    setTau(DEFAULT_TAU);
    setCausal(false);
    setQueryIdx(DEFAULT_QUERY);
    loopRef.current?.kick();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const layout = computeAttentionLayout(rect.width, rect.height);
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const inRowsX = px >= layout.gx - 40 && px <= layout.gx + layout.gridSize;
    const inRowsY = py >= layout.gy && py <= layout.gy + layout.gridSize;
    if (inRowsX && inRowsY) {
      const rowIdx = clamp(Math.floor((py - layout.gy) / layout.cell), 0, ATTENTION_TOKEN_COUNT - 1);
      updateQuery(rowIdx);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      updateQuery(queryIdx - 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      updateQuery(queryIdx + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      updateTau(tau - 0.05);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      updateTau(tau + 0.05);
    } else if (e.key === " ") {
      e.preventDefault();
      updateScaled(!scaled);
    } else if (e.key === "c" || e.key === "C") {
      e.preventDefault();
      updateCausal(!causal);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
    }
  };

  const tokens = ATTENTION_TOKENS[lang];
  const comp = computeAttention(lang, dk, scaled, tau, causal);
  const rowW = comp.weights[queryIdx];
  const H = comp.entropies[queryIdx];
  const maxH = attentionMaxRowEntropy(queryIdx, causal);
  const ratio = maxH > 0 ? clamp(H / maxH, 0, 1) : 0;
  const jac = comp.maxJacobians[queryIdx];
  const maxIdx = rowW.reduce((best, v, i) => (v > rowW[best] ? i : best), 0);
  const maxWeight = rowW[maxIdx];
  const unmaskedCount = causal ? Math.min(ATTENTION_TOKEN_COUNT, queryIdx + 1) : ATTENTION_TOKEN_COUNT;
  const saturated = maxH > 0.01 && ratio < 0.12;
  const queryToken = tokens[queryIdx];
  const topToken = tokens[maxIdx];

  let probeText = "";
  if (saturated) {
    probeText =
      lang === "en"
        ? `⚠ Softmax nearly one-hot (H = ${H.toFixed(2)} vs ln${unmaskedCount}, max ∂p/∂z = ${jac.toFixed(3)}): ${
            scaled
              ? "even with ÷√dₖ, a small temperature τ sharpens scores too much."
              : `unscaled QKᵀ grows like √dₖ (dₖ = ${dk}); enable ÷√dₖ to stabilize variance.`
          }`
        : `⚠ Softmax 接近 one-hot（H = ${H.toFixed(2)}，最大 ln${unmaskedCount}，最大梯度 ∂p/∂z = ${jac.toFixed(3)}）：${
            scaled
              ? "即使已 ÷√dₖ，过小的温度 τ 也会把分数拉得过尖。"
              : `未缩放 QKᵀ 随 √dₖ 增长（当前 dₖ = ${dk}），开启 ÷√dₖ 可稳定方差。`
          }`;
  } else if (lang === "en") {
    probeText = `${scaled ? "Scaled by 1/√dₖ" : "Unscaled"}${causal ? " · causal mask (j ≤ i)" : ""}: query “${queryToken}” attends most to “${topToken}” (${(maxWeight * 100).toFixed(1)}%), H = ${H.toFixed(2)} / ln${unmaskedCount}${!scaled && dk > 1 ? ` · logits ×√${dk} = ×${Math.sqrt(dk).toFixed(2)}` : ""}.`;
  } else {
    probeText = `${scaled ? "已除以 √dₖ" : "未缩放"}${causal ? " · 因果掩码 (j ≤ i)" : ""}：查询「${queryToken}」最关注「${topToken}」（${(maxWeight * 100).toFixed(1)}%），H = ${H.toFixed(2)} / ln${unmaskedCount}${!scaled && dk > 1 ? ` · logits 放大 ×√${dk} = ×${Math.sqrt(dk).toFixed(2)}` : ""}。`;
  }

  const readoutText = `H(p) = ${H.toFixed(3)} nats · max w = ${maxWeight.toFixed(3)} · max ∂p/∂z = ${jac.toFixed(3)} · dₖ = ${dk}`;

  const dkPct = dkToSlider(dk) * 100;
  const tauPct = ((tau - 0.25) / (3 - 0.25)) * 100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "缩放点积自注意力：QKᵀ/√dₖ 与权重分布",
        en: "Scaled Dot-Product Self-Attention: QKᵀ/√dₖ & Weight Matrix",
      }}
      stageHeight={340}
      mobileStageHeight={420}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("注意力选项", "Attention options")}>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={scaled}
              onClick={() => updateScaled(!scaled)}
            >
              <UiText zh="÷√dₖ 缩放" en="÷√dₖ scaling" />
            </button>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={causal}
              onClick={() => updateCausal(!causal)}
            >
              <UiText zh="因果掩码" en="Causal mask" />
            </button>
          </div>
          <label className={styles.sliderLabel}>
            <span>dₖ</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${dkPct}%` } as CSSProperties}
              min={0}
              max={1}
              step={0.004}
              value={dkToSlider(dk)}
              onChange={(e) => updateDk(Number(e.target.value))}
              {...uiLabel("调节键向量维度 dₖ（对数刻度 1 到 128）", "Adjust key dimension dₖ (log scale, 1 to 128)")}
            />
            <span className={styles.sliderVal}>{dk}</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>τ</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${tauPct}%` } as CSSProperties}
              min={0.25}
              max={3}
              step={0.05}
              value={tau}
              onChange={(e) => updateTau(Number(e.target.value))}
              {...uiLabel("调节 Softmax 温度 τ", "Adjust Softmax temperature τ")}
            />
            <span className={styles.sliderVal}>{tau.toFixed(2)}</span>
          </label>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("选择查询词元（点击热力图中的行也可切换）", "Select query token (or click a heatmap row)")}>
            {tokens.map((tok, idx) => (
              <button
                key={`${lang}-${idx}`}
                type="button"
                className={styles.btn}
                aria-pressed={queryIdx === idx}
                onClick={() => updateQuery(idx)}
              >
                {tok}
              </button>
            ))}
          </div>
          <div className={styles.btnGroup}>
            <button type="button" className={styles.btn} onClick={resetAll}>
              <UiText zh="重置" en="Reset" />
            </button>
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
          "缩放点积自注意力交互画布，点击热力图行或按上下方向键选择查询词元，左右方向键调节温度，空格键切换缩放，C 键切换因果掩码，R 键重置",
          "Scaled dot-product self-attention canvas; click a heatmap row or press up/down arrows to pick the query token, left/right arrows adjust temperature, Space toggles scaling, C toggles causal mask, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
