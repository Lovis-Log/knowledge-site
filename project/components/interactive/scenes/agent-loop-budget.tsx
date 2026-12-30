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
  AGENT_CONTEXT_LIMIT,
  AGENT_PREFIX_TOKENS,
  AGENT_THRESHOLD_DEFAULT_PCT,
  AGENT_THRESHOLD_MAX_PCT,
  AGENT_THRESHOLD_MIN_PCT,
  AGENT_TURNS,
  runAgentLoop,
  type AgentRunResult,
  type AgentTurnState,
} from "./pro-cs-models";
import styles from "../interactive.module.css";

const MAX_TURNS = AGENT_TURNS.length;
const DEFAULT_TURN = 8;
const THRESHOLD_STEP = 5;
const AUTORUN_MS = 1150;
const TOP_AREA_H = 86;
const PLOT_LEFT_INSET = 30;
const PLOT_BOTTOM_INSET = 24;

type ChartMetric = "tokens" | "cost";
type DisplayState = AgentTurnState | "idle";

interface AgentLayout {
  stacked: boolean;
  padX: number;
  barX: number;
  barY: number;
  barW: number;
  barH: number;
  plot: { x: number; y: number; w: number; h: number };
}

function computeAgentLayout(w: number, h: number): AgentLayout {
  const stacked = w < 640;
  const padX = stacked ? 10 : 14;
  const barX = padX;
  const barW = w - padX * 2;
  const barY = 24;
  const barH = stacked ? 20 : 22;
  const plotY = TOP_AREA_H + (stacked ? 36 : 24);
  return {
    stacked,
    padX,
    barX,
    barY,
    barW,
    barH,
    plot: {
      x: padX + PLOT_LEFT_INSET,
      y: plotY,
      w: Math.max(60, w - padX * 2 - PLOT_LEFT_INSET),
      h: Math.max(60, h - plotY - PLOT_BOTTOM_INSET),
    },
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

function niceCeil(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const fraction = value / base;
  const step = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return step * base;
}

function formatTokensK(tokens: number): string {
  const k = tokens / 1000;
  if (k >= 1000) {
    const millions = k / 1000;
    if (Math.abs(millions - Math.round(millions)) < 0.05) return `${Math.round(millions)}M`;
    return `${millions.toFixed(1)}M`;
  }
  if (Math.abs(k - Math.round(k)) < 0.05) return `${Math.round(k)}k`;
  return `${k.toFixed(1)}k`;
}

function agentStateLabel(state: DisplayState, lang: string): string {
  switch (state) {
    case "cached-hit":
      return lang === "en" ? "Cached Hit" : "缓存命中";
    case "cache-bust":
      return lang === "en" ? "Cache Bust" : "缓存失效";
    case "compacted":
      return lang === "en" ? "Compacted" : "已压缩";
    case "overflow":
      return lang === "en" ? "Overflow" : "上下文溢出";
    default:
      return lang === "en" ? "Ready" : "就绪";
  }
}

interface AgentAnimState {
  prefix: number;
  summary: number;
  cached: number;
  fresh: number;
}

interface AgentSceneState {
  stableRun: AgentRunResult;
  unstableRun: AgentRunResult;
  activeRun: AgentRunResult;
  turn: number;
  prefixStable: boolean;
  thresholdPct: number;
  autoCompaction: boolean;
  metric: ChartMetric;
  /** Decaying 1 → 0 pulse used for the active dot halo. */
  pulse: number;
  /** Animated token widths of the budget bar segments. */
  anim: AgentAnimState;
}

export function AgentLoopBudgetScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [turn, setTurn] = useState(DEFAULT_TURN);
  const [prefixStable, setPrefixStable] = useState(true);
  const [thresholdPct, setThresholdPct] = useState(AGENT_THRESHOLD_DEFAULT_PCT);
  const [autoCompaction, setAutoCompaction] = useState(true);
  const [chartMetric, setChartMetric] = useState<ChartMetric>("tokens");
  const [autoRun, setAutoRun] = useState(false);

  const stableRun = useMemo(
    () => runAgentLoop({ mode: "stable", thresholdPct, autoCompaction }),
    [thresholdPct, autoCompaction],
  );
  const unstableRun = useMemo(
    () => runAgentLoop({ mode: "unstable", thresholdPct, autoCompaction }),
    [thresholdPct, autoCompaction],
  );
  const activeRun = prefixStable ? stableRun : unstableRun;
  const maxTurn = Math.max(stableRun.snapshots.length, unstableRun.snapshots.length);
  const safeTurn = clamp(turn, 0, maxTurn);
  const snapshot = safeTurn > 0 ? activeRun.snapshots[safeTurn - 1] ?? null : null;
  const stableSnapshot = safeTurn > 0 ? stableRun.snapshots[safeTurn - 1] ?? null : null;
  const unstableSnapshot = safeTurn > 0 ? unstableRun.snapshots[safeTurn - 1] ?? null : null;

  const stateRef = useRef<AgentSceneState>({
    stableRun,
    unstableRun,
    activeRun,
    turn: safeTurn,
    prefixStable,
    thresholdPct,
    autoCompaction,
    metric: chartMetric,
    pulse: 1,
    anim: { prefix: 0, summary: 0, cached: 0, fresh: 0 },
  });
  stateRef.current.stableRun = stableRun;
  stateRef.current.unstableRun = unstableRun;
  stateRef.current.activeRun = activeRun;
  stateRef.current.turn = safeTurn;
  stateRef.current.prefixStable = prefixStable;
  stateRef.current.thresholdPct = thresholdPct;
  stateRef.current.autoCompaction = autoCompaction;
  stateRef.current.metric = chartMetric;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const layout = computeAgentLayout(w, h);
      const snap = st.turn > 0 ? st.activeRun.snapshots[st.turn - 1] ?? null : null;
      const targetSegments = snap?.segments ?? {
        prefix: AGENT_PREFIX_TOKENS,
        compactedSummary: 0,
        cachedHistory: 0,
        freshToolOutputs: 0,
        freeHeadroom: AGENT_CONTEXT_LIMIT - AGENT_PREFIX_TOKENS,
      };

      let moving = false;
      if (expDecay(st.anim, "prefix", targetSegments.prefix, dt, 9, 0.002)) moving = true;
      if (expDecay(st.anim, "summary", targetSegments.compactedSummary, dt, 9, 0.002)) moving = true;
      if (expDecay(st.anim, "cached", targetSegments.cachedHistory, dt, 9, 0.002)) moving = true;
      if (expDecay(st.anim, "fresh", targetSegments.freshToolOutputs, dt, 9, 0.002)) moving = true;
      if (expDecay(st, "pulse", 0, dt, 4, 0.015)) moving = true;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const stacked = layout.stacked;
      const padX = layout.padX;
      const { barX, barY, barW, barH } = layout;
      const limit = AGENT_CONTEXT_LIMIT;

      // ---- Header row: title + live usage + state pill ----
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const titleText = curLang === "en" ? "Context · 128k" : "上下文 · 128k";
      ctx.font = "600 10px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.muted;
      ctx.fillText(titleText, padX, 12);
      const titleW = ctx.measureText(titleText).width;
      const usageNow = snap ? snap.usagePct : (AGENT_PREFIX_TOKENS / limit) * 100;
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.fillStyle = P.ink;
      ctx.fillText(`T${st.turn} ${usageNow.toFixed(1)}%`, padX + titleW + 8, 12);

      const stateKey: DisplayState = snap ? snap.state : "idle";
      const stateLabel = agentStateLabel(stateKey, curLang);
      const stateCol =
        stateKey === "cached-hit"
          ? P.green
          : stateKey === "compacted"
            ? P.purple
            : stateKey === "overflow" || stateKey === "cache-bust"
              ? P.danger
              : P.muted;
      ctx.font = "700 9.5px system-ui, -apple-system, sans-serif";
      const pillW = ctx.measureText(stateLabel).width + 16;
      const pillH = 17;
      const pillX = w - padX - pillW;
      const pillY = 3;
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = stateCol;
      roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.strokeStyle = stateCol;
      ctx.lineWidth = 1;
      roundRectPath(ctx, pillX + 0.5, pillY + 0.5, pillW - 1, pillH - 1, pillH / 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = stateCol;
      ctx.textAlign = "center";
      ctx.font = "700 9.5px system-ui, -apple-system, sans-serif";
      ctx.fillText(stateLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
      ctx.restore();

      // ---- Stacked context budget bar ----
      const trackFill = P.isDark ? "rgba(255,255,255,0.06)" : "rgba(20,34,56,0.06)";
      ctx.save();
      ctx.fillStyle = trackFill;
      roundRectPath(ctx, barX, barY, barW, barH, 6);
      ctx.fill();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      roundRectPath(ctx, barX + 0.5, barY + 0.5, barW - 1, barH - 1, 6);
      ctx.stroke();

      const segInk = P.isDark ? "#161410" : "#fffdf9";
      const segments: Array<{ value: number; color: string }> = [
        { value: st.anim.prefix, color: P.blue },
        { value: st.anim.summary, color: P.purple },
        { value: st.anim.cached, color: P.green },
        { value: st.anim.fresh, color: P.accent },
      ];
      ctx.save();
      roundRectPath(ctx, barX, barY, barW, barH, 6);
      ctx.clip();
      let cursorX = barX;
      for (const seg of segments) {
        if (seg.value <= 1 || cursorX >= barX + barW - 0.5) continue;
        const rawWidth = (seg.value / limit) * barW;
        const segW = Math.max(1.5, Math.min(rawWidth, barX + barW - cursorX));
        ctx.fillStyle = seg.color;
        ctx.fillRect(cursorX, barY, segW, barH);
        if (cursorX > barX + 0.5 && cursorX + segW < barX + barW - 0.5) {
          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = P.pageSheet;
          ctx.fillRect(cursorX, barY, 1, barH);
          ctx.restore();
        }
        if (segW >= 28) {
          ctx.font = "700 9.5px ui-monospace, monospace";
          ctx.fillStyle = segInk;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(formatTokensK(seg.value), cursorX + segW / 2, barY + barH / 2 + 0.5);
        }
        cursorX += segW;
      }

      // Overflow hatch: the context broke past the 128k window.
      if (snap?.overflow) {
        const stripeW = Math.min(barW * 0.38, 96);
        const sx = barX + barW - stripeW;
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, barY, stripeW, barH);
        ctx.clip();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = P.danger;
        ctx.fillRect(sx, barY, stripeW, barH);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = P.danger;
        ctx.lineWidth = 1.5;
        for (let x = sx - barH; x < barX + barW + barH; x += 7) {
          ctx.beginPath();
          ctx.moveTo(x, barY + barH);
          ctx.lineTo(x + barH, barY);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();

      // Dashed compaction threshold line + label
      const thresholdX = barX + barW * (st.thresholdPct / 100);
      ctx.save();
      ctx.strokeStyle = P.danger;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(thresholdX, barY - 4);
      ctx.lineTo(thresholdX, barY + barH + 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "700 9px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.danger;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const thresholdLabel =
        curLang === "en" ? `threshold ${st.thresholdPct}%` : `阈值 ${st.thresholdPct}%`;
      const thresholdW = ctx.measureText(thresholdLabel).width;
      const thresholdCx = clamp(
        thresholdX,
        barX + thresholdW / 2 + 2,
        barX + barW - thresholdW / 2 - 2,
      );
      ctx.fillText(thresholdLabel, thresholdCx, barY + barH + 10);
      ctx.restore();

      // Legend row (measured adaptively so narrow stages stay inside)
      ctx.save();
      ctx.font = stacked
        ? "600 9px system-ui, -apple-system, sans-serif"
        : "600 9.5px system-ui, -apple-system, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const legendY = 74;
      const legendItems = stacked
        ? [
            { color: P.blue, label: curLang === "en" ? "System" : "系统前缀" },
            { color: P.purple, label: curLang === "en" ? "Summary" : "压缩总结" },
            { color: P.green, label: curLang === "en" ? "Cached" : "缓存历史" },
            { color: P.accent, label: curLang === "en" ? "Fresh" : "本轮新输出" },
            { color: trackFill, label: curLang === "en" ? "Free" : "剩余空间" },
          ]
        : [
            { color: P.blue, label: curLang === "en" ? "System & Tools Prefix" : "系统与工具前缀" },
            { color: P.purple, label: curLang === "en" ? "Compacted Summary" : "压缩总结" },
            { color: P.green, label: curLang === "en" ? "Cached History" : "缓存历史" },
            { color: P.accent, label: curLang === "en" ? "Fresh Tool Outputs" : "本轮新输出" },
            { color: trackFill, label: curLang === "en" ? "Free Headroom" : "剩余空间" },
          ];
      const legendWidths = legendItems.map((item) => 11 + ctx.measureText(item.label).width);
      const legendSum = legendWidths.reduce((acc, value) => acc + value, 0);
      const legendGap = Math.max(
        4,
        Math.min(stacked ? 9 : 14, (w - padX * 2 - legendSum) / Math.max(1, legendItems.length - 1)),
      );
      let legendX = padX;
      legendItems.forEach((item, index) => {
        ctx.fillStyle = item.color;
        roundRectPath(ctx, legendX, legendY - 3.5, 7, 7, 2);
        ctx.fill();
        ctx.fillStyle = P.muted;
        ctx.fillText(item.label, legendX + 11, legendY + 0.5);
        legendX += legendWidths[index] + legendGap;
      });
      ctx.restore();

      // ---- Bottom multi-turn step chart ----
      const plot = layout.plot;
      const plotBottom = plot.y + plot.h;
      const metric = st.metric;
      const axisMaxRaw =
        metric === "tokens"
          ? Math.max(st.stableRun.totalUncachedTokens, st.unstableRun.totalUncachedTokens, 1000)
          : Math.max(st.stableRun.totalCostUsd, st.unstableRun.totalCostUsd, 0.001);
      const axisMax = niceCeil(axisMaxRaw);
      const yOfValue = (value: number) => plotBottom - clamp(value / axisMax, 0, 1) * plot.h;
      const xOfTurn = (t: number) => plot.x + ((t - 0.5) / MAX_TURNS) * plot.w;
      const fmtAxis = (value: number) =>
        metric === "tokens" ? (value === 0 ? "0" : formatTokensK(value)) : `$${value.toFixed(2)}`;
      const fmtValue = (value: number) =>
        metric === "tokens" ? formatTokensK(value) : `$${value.toFixed(3)}`;
      const valueOfTurn = (run: AgentRunResult, t: number): number => {
        const s = run.snapshots[t - 1];
        if (!s) return 0;
        return metric === "tokens" ? s.cumulativeUncachedTokens : s.cumulativeCostUsd;
      };

      // Chart title + series legend
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.ink;
      const chartTitle =
        metric === "tokens"
          ? curLang === "en"
            ? "Cumulative Uncached Input (k tokens)"
            : "累计未缓存输入（k tokens）"
          : curLang === "en"
            ? "Cumulative Input Cost ($)"
            : "累计输入 API 成本（$）";
      const titleY = TOP_AREA_H + 10;
      ctx.fillText(chartTitle, padX, titleY);

      const drawLegendEntry = (
        x: number,
        y: number,
        color: string,
        label: string,
        square: boolean,
      ): number => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 14, y);
        ctx.stroke();
        ctx.fillStyle = color;
        if (square) {
          ctx.fillRect(x + 7 - 3, y - 3, 6, 6);
        } else {
          ctx.beginPath();
          ctx.arc(x + 7, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.font = "600 9.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.muted;
        ctx.textAlign = "left";
        ctx.fillText(label, x + 18, y + 0.5);
        return 18 + ctx.measureText(label).width;
      };
      const stableLegend = curLang === "en" ? "Stable · Hit" : "稳定 · 命中";
      const unstableLegend = curLang === "en" ? "Dynamic · Miss" : "动态 · 失效";
      ctx.font = "600 9.5px system-ui, -apple-system, sans-serif";
      const legendRowW =
        18 +
        ctx.measureText(stableLegend).width +
        12 +
        18 +
        ctx.measureText(unstableLegend).width;
      ctx.restore();

      ctx.save();
      if (stacked) {
        let gx = padX;
        gx += drawLegendEntry(gx, TOP_AREA_H + 24, P.green, stableLegend, false) + 12;
        drawLegendEntry(gx, TOP_AREA_H + 24, P.danger, unstableLegend, true);
      } else {
        let gx = Math.max(padX, w - padX - legendRowW);
        gx += drawLegendEntry(gx, titleY, P.green, stableLegend, false) + 12;
        drawLegendEntry(gx, titleY, P.danger, unstableLegend, true);
      }
      ctx.restore();

      // Grid + axes
      ctx.save();
      ctx.font = "600 9px ui-monospace, monospace";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= 4; i++) {
        const value = (axisMax * i) / 4;
        const y = yOfValue(value);
        ctx.beginPath();
        ctx.moveTo(plot.x, y);
        ctx.lineTo(plot.x + plot.w, y);
        ctx.strokeStyle = i === 0 ? P.lineStrong : P.rule;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = P.faint;
        ctx.textAlign = "right";
        ctx.fillText(fmtAxis(value), plot.x - 6, y + 0.5);
      }
      for (let t = 1; t <= MAX_TURNS; t++) {
        const x = xOfTurn(t);
        const isCurrent = t === st.turn;
        ctx.fillStyle = isCurrent ? P.ink : P.faint;
        ctx.font = isCurrent
          ? "700 9px ui-monospace, monospace"
          : "600 9px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(t), x, plotBottom + 12);
      }
      ctx.restore();

      // Current-turn cursor
      if (st.turn >= 1) {
        ctx.save();
        ctx.strokeStyle = P.ink;
        ctx.globalAlpha = 0.12;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xOfTurn(st.turn), plot.y);
        ctx.lineTo(xOfTurn(st.turn), plotBottom);
        ctx.stroke();
        ctx.restore();
      }

      // Compaction event lines (stable and unstable share the same token trace)
      const compactionTurns = st.stableRun.compactionTurns.filter((t) => t <= st.turn);
      if (compactionTurns.length > 0) {
        ctx.save();
        ctx.strokeStyle = P.purple;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 3]);
        for (const t of compactionTurns) {
          const x = xOfTurn(t);
          ctx.beginPath();
          ctx.moveTo(x, plot.y);
          ctx.lineTo(x, plotBottom);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      const drawSeries = (
        run: AgentRunResult,
        color: string,
        active: boolean,
        squareMarker: boolean,
      ) => {
        const count = Math.min(st.turn, run.snapshots.length);
        if (count <= 0) return;
        ctx.save();
        ctx.beginPath();
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        for (let t = 1; t <= count; t++) {
          const value = valueOfTurn(run, t);
          const x = xOfTurn(t);
          const y = yOfValue(value);
          if (t === 1) {
            ctx.moveTo(x, yOfValue(0));
          } else {
            ctx.lineTo(x, yOfValue(valueOfTurn(run, t - 1)));
          }
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 2.8 : 1.9;
        ctx.globalAlpha = active ? 1 : 0.68;
        ctx.stroke();
        ctx.restore();

        // Current dot (halo pulses when the turn or mode changes)
        const curValue = valueOfTurn(run, count);
        const dx = xOfTurn(count);
        const dy = yOfValue(curValue);
        ctx.save();
        if (active && st.pulse > 0.02) {
          ctx.globalAlpha = 0.5 * st.pulse;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(dx, dy, 5 + (1 - st.pulse) * 8, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 2;
        if (squareMarker) {
          ctx.beginPath();
          ctx.rect(dx - 4.5, dy - 4.5, 9, 9);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };

      if (st.turn <= 0) {
        ctx.save();
        ctx.font = "600 10.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.faint;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          curLang === "en"
            ? 'Press "+1 Turn" to run the agent loop'
            : "点击「下一回合」开始执行代理循环",
          plot.x + plot.w / 2,
          plot.y + plot.h / 2,
        );
        ctx.restore();
      } else {
        if (st.prefixStable) {
          drawSeries(st.unstableRun, P.danger, false, true);
          drawSeries(st.stableRun, P.green, true, false);
        } else {
          drawSeries(st.stableRun, P.green, false, false);
          drawSeries(st.unstableRun, P.danger, true, true);
        }

        // Current values for both series
        const stableCur = valueOfTurn(st.stableRun, st.turn);
        const unstableCur = valueOfTurn(st.unstableRun, st.turn);
        const curX = xOfTurn(st.turn);
        const labelBaseX = curX > plot.x + plot.w * 0.82 ? curX + 4 : curX < plot.x + plot.w * 0.12 ? curX - 4 : curX;
        const labelAlign: CanvasTextAlign =
          curX > plot.x + plot.w * 0.82
            ? "right"
            : curX < plot.x + plot.w * 0.12
              ? "left"
              : "center";
        ctx.save();
        ctx.font = "700 9.5px ui-monospace, monospace";
        ctx.textAlign = labelAlign;
        const same =
          Math.abs(unstableCur - stableCur) <= Math.max(1, axisMax * 0.0015);
        if (same) {
          const y = yOfValue(unstableCur);
          ctx.fillStyle = P.ink;
          ctx.textBaseline = "bottom";
          ctx.fillText(fmtValue(unstableCur), labelBaseX, Math.max(plot.y + 11, y - 8));
        } else {
          const yU = yOfValue(unstableCur);
          const placeUnstableBelow = yU - 18 < plot.y;
          ctx.fillStyle = P.danger;
          ctx.textBaseline = placeUnstableBelow ? "top" : "bottom";
          ctx.fillText(fmtValue(unstableCur), labelBaseX, placeUnstableBelow ? yU + 8 : yU - 8);

          const yS = yOfValue(stableCur);
          ctx.fillStyle = P.green;
          if (yS + 19 <= plotBottom) {
            ctx.textBaseline = "top";
            ctx.fillText(fmtValue(stableCur), labelBaseX, yS + 8);
          } else {
            ctx.textBaseline = "middle";
            ctx.textAlign = "right";
            ctx.fillText(fmtValue(stableCur), Math.max(plot.x + 2, curX - 7), Math.max(plot.y + 8, yS - 1));
          }
        }
        ctx.restore();
      }

      // Compaction pills at the bottom of the plot so they never collide with
      // the high cumulative "cache miss" value near the top of the chart.
      for (const t of compactionTurns) {
        const x = xOfTurn(t);
        const label = curLang === "en" ? "Compaction" : "压缩";
        ctx.save();
        ctx.font = "700 8.5px system-ui, -apple-system, sans-serif";
        const tw = ctx.measureText(label).width;
        const pw = tw + 12;
        const ph = 15;
        const px = clamp(x - pw / 2, plot.x + 2, plot.x + plot.w - pw - 2);
        const py = plotBottom - ph - 4;
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = P.purple;
        roundRectPath(ctx, px, py, pw, ph, 7);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = P.purple;
        ctx.lineWidth = 1;
        roundRectPath(ctx, px + 0.5, py + 0.5, pw - 1, ph - 1, 7);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = P.purple;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, px + pw / 2, py + ph / 2 + 0.5);
        ctx.restore();
      }

      return moving;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  // Auto-run: advance one turn per timeout until the trace finishes or stalls.
  useEffect(() => {
    if (!autoRun) return;
    if (turn >= maxTurn) {
      setAutoRun(false);
      return;
    }
    const id = window.setTimeout(() => {
      stateRef.current.pulse = 1;
      setTurn((prev) => Math.min(prev + 1, maxTurn));
      loopRef.current?.kick();
    }, AUTORUN_MS);
    return () => window.clearTimeout(id);
  }, [autoRun, turn, maxTurn]);

  const setTurnAndPulse = (next: number) => {
    stateRef.current.pulse = 1;
    setTurn(clamp(next, 0, maxTurn));
    loopRef.current?.kick();
  };

  const stepTurn = (delta: number) => {
    setAutoRun(false);
    setTurnAndPulse(safeTurn + delta);
  };

  const jumpTurn = (target: number) => {
    setAutoRun(false);
    setTurnAndPulse(target);
  };

  const resetAll = () => {
    setAutoRun(false);
    setTurnAndPulse(0);
  };

  const updateThreshold = (value: number) => {
    const snapped = clamp(
      Math.round(value / THRESHOLD_STEP) * THRESHOLD_STEP,
      AGENT_THRESHOLD_MIN_PCT,
      AGENT_THRESHOLD_MAX_PCT,
    );
    setAutoRun(false);
    setThresholdPct(snapped);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const toggleAutoCompaction = () => {
    setAutoRun(false);
    setAutoCompaction((prev) => !prev);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const updatePrefixStable = (stable: boolean) => {
    setAutoRun(false);
    setPrefixStable(stable);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const updateMetric = (metric: ChartMetric) => {
    setChartMetric(metric);
    loopRef.current?.kick();
  };

  const toggleAutoRun = () => {
    if (autoRun) {
      setAutoRun(false);
      return;
    }
    if (safeTurn >= maxTurn) setTurnAndPulse(0);
    stateRef.current.pulse = 1;
    setAutoRun(true);
    loopRef.current?.kick();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const layout = computeAgentLayout(rect.width, rect.height);
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const inChart =
      px >= layout.plot.x - 4 &&
      px <= layout.plot.x + layout.plot.w + 4 &&
      py >= layout.plot.y - 4 &&
      py <= layout.plot.y + layout.plot.h + 8;
    if (inChart) {
      const target = Math.round(((px - layout.plot.x) / layout.plot.w) * MAX_TURNS + 0.5);
      jumpTurn(clamp(target, 1, maxTurn));
    } else {
      setAutoRun(false);
      setTurnAndPulse(safeTurn >= maxTurn ? 0 : safeTurn + 1);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
      e.preventDefault();
      stepTurn(1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      stepTurn(-1);
    } else if (e.key === "c" || e.key === "C") {
      e.preventDefault();
      updatePrefixStable(!prefixStable);
    } else if (e.key === "a" || e.key === "A") {
      e.preventDefault();
      toggleAutoCompaction();
    } else if (e.key === "m" || e.key === "M") {
      e.preventDefault();
      updateMetric(chartMetric === "tokens" ? "cost" : "tokens");
    } else if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      toggleAutoRun();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
    }
  };

  // ---- Live probe & readout text ----
  const thresholdTokens = Math.round((AGENT_CONTEXT_LIMIT * thresholdPct) / 100);
  const stableCost = stableSnapshot?.cumulativeCostUsd ?? 0;
  const unstableCost = unstableSnapshot?.cumulativeCostUsd ?? 0;
  const costMultiplier = stableCost > 0 ? unstableCost / stableCost : 1;
  const activeCost = snapshot?.cumulativeCostUsd ?? 0;
  const activeMultiplier = prefixStable ? 1 : costMultiplier;
  const usagePct = snapshot ? snapshot.usagePct : (AGENT_PREFIX_TOKENS / AGENT_CONTEXT_LIMIT) * 100;
  const hitPct = snapshot ? snapshot.cacheHitRate * 100 : 0;
  const activeState: DisplayState = snapshot ? snapshot.state : "idle";
  const cmpSuffix =
    stableCost > 0
      ? lang === "en"
        ? ` Cumulative cost: $${stableCost.toFixed(3)} vs $${unstableCost.toFixed(3)} (${costMultiplier.toFixed(2)}×).`
        : `累计成本 $${stableCost.toFixed(3)} 对比 $${unstableCost.toFixed(3)}（${costMultiplier.toFixed(2)}×）。`
      : "";

  let probeText = "";
  if (!snapshot) {
    probeText =
      lang === "en"
        ? `Loop not started: exactly ${formatTokensK(AGENT_PREFIX_TOKENS)} (4.7%) is reserved for the stable system & tool prefix. Press "+1 Turn" to step through the 10-turn coding-agent trace.`
        : `循环尚未开始：系统与工具前缀固定占用 ${formatTokensK(AGENT_PREFIX_TOKENS)}（4.7%）。点击「下一回合」逐步执行 10 轮编程代理轨迹。`;
  } else if (snapshot.overflow) {
    const raw = snapshot.inputTokens + snapshot.freshTokens;
    probeText =
      lang === "en"
        ? `T${snapshot.turn} ${snapshot.labelEn}: raw context ${formatTokensK(raw)} exceeds the 128k window by +${formatTokensK(snapshot.overflowTokens)} tokens — the loop halted. Enable auto-compaction or lower the threshold to avoid overflow.`
        : `T${snapshot.turn} ${snapshot.labelZh}：原始上下文 ${formatTokensK(raw)} 超过 128k 窗口（溢出 +${formatTokensK(snapshot.overflowTokens)}），循环被迫中止。打开「自动压缩」或降低阈值即可避免。`;
  } else if (snapshot.compacted) {
    const raw = snapshot.inputTokens + snapshot.freshTokens;
    const summarizedTokens = snapshot.inputTokens - AGENT_PREFIX_TOKENS;
    probeText =
      lang === "en"
        ? `T${snapshot.turn} ${snapshot.labelEn}: context reached ${formatTokensK(raw)} ≥ ${thresholdPct}% threshold (${formatTokensK(thresholdTokens)}); auto-compaction summarized ${formatTokensK(summarizedTokens)} of older history into ${formatTokensK(snapshot.summaryTokens)} and kept the latest ${formatTokensK(snapshot.freshTokens)} → ${formatTokensK(snapshot.contextTokens)}.${cmpSuffix}`
        : `T${snapshot.turn} ${snapshot.labelZh}：上下文达 ${formatTokensK(raw)} ≥ ${thresholdPct}% 阈值（${formatTokensK(thresholdTokens)}），自动压缩把旧历史 ${formatTokensK(summarizedTokens)} 压成总结 ${formatTokensK(snapshot.summaryTokens)}，仅保留本轮输出 ${formatTokensK(snapshot.freshTokens)} → ${formatTokensK(snapshot.contextTokens)}。${cmpSuffix}`;
  } else if (prefixStable && snapshot.state === "cache-bust" && snapshot.turn > 1) {
    probeText =
      lang === "en"
        ? `T${snapshot.turn} ${snapshot.labelEn}: the previous compaction rewrote the middle of the prompt, so only the unchanged ${formatTokensK(AGENT_PREFIX_TOKENS)} prefix still hits the cache (${hitPct.toFixed(1)}%); context ${formatTokensK(snapshot.contextTokens)} (${snapshot.usagePct.toFixed(1)}%) stays below the ${thresholdPct}% threshold.${cmpSuffix}`
        : `T${snapshot.turn} ${snapshot.labelZh}：上一轮压缩重写了提示中部，只有未变的 ${formatTokensK(AGENT_PREFIX_TOKENS)} 稳定前缀仍命中缓存（${hitPct.toFixed(1)}%）；上下文 ${formatTokensK(snapshot.contextTokens)}（${snapshot.usagePct.toFixed(1)}%）低于 ${thresholdPct}% 阈值。${cmpSuffix}`;
  } else if (prefixStable && snapshot.state === "cache-bust") {
    probeText =
      lang === "en"
        ? `T${snapshot.turn} ${snapshot.labelEn}: cold start — no KV cache exists yet, so the ${formatTokensK(snapshot.inputTokens)} prefix is billed as uncached input. Context after tool output: ${formatTokensK(snapshot.contextTokens)} (${snapshot.usagePct.toFixed(1)}%) < ${thresholdPct}% threshold.${cmpSuffix}`
        : `T${snapshot.turn} ${snapshot.labelZh}：冷启动暂无 KV 缓存，${formatTokensK(snapshot.inputTokens)} 前缀按未缓存输入计费。工具输出后上下文 ${formatTokensK(snapshot.contextTokens)}（${snapshot.usagePct.toFixed(1)}%），低于 ${thresholdPct}% 阈值。${cmpSuffix}`;
  } else if (prefixStable) {
    probeText =
      lang === "en"
        ? `T${snapshot.turn} ${snapshot.labelEn}: ${formatTokensK(snapshot.cachedTokens)} of ${formatTokensK(snapshot.inputTokens)} input tokens hit the KV cache (${hitPct.toFixed(1)}%); only ${formatTokensK(snapshot.uncachedTokens)} newly appended tokens bill uncached. Context ${formatTokensK(snapshot.contextTokens)} (${snapshot.usagePct.toFixed(1)}%) < ${thresholdPct}% threshold.${cmpSuffix}`
        : `T${snapshot.turn} ${snapshot.labelZh}：输入 ${formatTokensK(snapshot.inputTokens)} 中有 ${formatTokensK(snapshot.cachedTokens)} 命中 KV 缓存（${hitPct.toFixed(1)}%），仅新追加的 ${formatTokensK(snapshot.uncachedTokens)} 按未缓存计费。上下文 ${formatTokensK(snapshot.contextTokens)}（${snapshot.usagePct.toFixed(1)}%）低于 ${thresholdPct}% 阈值。${cmpSuffix}`;
  } else {
    probeText =
      lang === "en"
        ? `T${snapshot.turn} ${snapshot.labelEn}: dynamic timestamp / tool mutation changes the prefix every turn, so all ${formatTokensK(snapshot.inputTokens)} input tokens miss the KV cache (0%). Context ${formatTokensK(snapshot.contextTokens)} (${snapshot.usagePct.toFixed(1)}%) < ${thresholdPct}% threshold.${cmpSuffix}`
        : `T${snapshot.turn} ${snapshot.labelZh}：动态时间戳/工具变更让前缀每轮不同，${formatTokensK(snapshot.inputTokens)} 输入全部未命中 KV 缓存（0%）。上下文 ${formatTokensK(snapshot.contextTokens)}（${snapshot.usagePct.toFixed(1)}%）低于 ${thresholdPct}% 阈值。${cmpSuffix}`;
  }

  const readoutText = `T${safeTurn}/${maxTurn} · Ctx ${usagePct.toFixed(1)}% · Hit ${hitPct.toFixed(1)}% · ${lang === "en" ? "Simulated cost" : "模拟费用"} $${activeCost.toFixed(3)} (×${activeMultiplier.toFixed(2)}) · ${agentStateLabel(activeState, lang)}`;
  const thresholdSliderPct =
    ((thresholdPct - AGENT_THRESHOLD_MIN_PCT) /
      (AGENT_THRESHOLD_MAX_PCT - AGENT_THRESHOLD_MIN_PCT)) *
    100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "AI 编程代理循环：上下文预算、提示缓存与自动压缩",
        en: "AI Coding Agent Loop: Context Budget, Prompt Cache & Compaction",
      }}
      stageHeight={380}
      mobileStageHeight={470}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div
            className={styles.btnGroup}
            role="group"
            {...uiLabel("前缀稳定性（提示缓存）", "Prefix stability (prompt cache)")}
          >
            <button
              type="button"
              className={styles.btn}
              aria-pressed={prefixStable}
              onClick={() => updatePrefixStable(true)}
            >
              <UiText zh="稳定前缀 · 命中" en="Stable Prefix · Hit" />
            </button>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={!prefixStable}
              onClick={() => updatePrefixStable(false)}
            >
              <UiText zh="动态前缀 · 失效" en="Dynamic Prefix · Miss" />
            </button>
          </div>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={autoCompaction}
            onClick={toggleAutoCompaction}
          >
            <UiText zh="自动压缩" en="Auto-compaction" />
          </button>
        </div>
      }
      toolbar={
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "8px 12px",
            width: "100%",
          }}
        >
          <div className={styles.btnGroup} role="group" {...uiLabel("回合步进控制", "Turn controls")}>
            <button
              type="button"
              className={styles.btn}
              disabled={safeTurn <= 0}
              onClick={() => stepTurn(-1)}
            >
              ← <UiText zh="上一回合" en="Prev" />
            </button>
            <span className={styles.sliderVal} style={{ minWidth: "3.4em" }}>
              T{safeTurn}/{maxTurn}
            </span>
            <button
              type="button"
              className={styles.btn}
              disabled={safeTurn >= maxTurn}
              onClick={() => stepTurn(1)}
            >
              <UiText zh="下一回合" en="+1 Turn" /> →
            </button>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={autoRun}
              onClick={toggleAutoRun}
            >
              {autoRun ? <UiText zh="⏸ 暂停" en="⏸ Pause" /> : <UiText zh="▶ 自动运行" en="▶ Auto-run" />}
            </button>
            <button type="button" className={styles.btn} onClick={resetAll}>
              <UiText zh="重置" en="Reset" />
            </button>
          </div>
          <label className={styles.sliderLabel}>
            <UiText zh="压缩阈值" en="Compaction" />
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${thresholdSliderPct}%` } as CSSProperties}
              min={AGENT_THRESHOLD_MIN_PCT}
              max={AGENT_THRESHOLD_MAX_PCT}
              step={THRESHOLD_STEP}
              value={thresholdPct}
              onChange={(e) => updateThreshold(Number(e.target.value))}
              {...uiLabel(
                "调节自动压缩阈值（60% 到 90% 的上下文窗口）",
                "Adjust auto-compaction threshold (60% to 90% of the context window)",
              )}
            />
            <span className={styles.sliderVal}>{thresholdPct}%</span>
          </label>
          <div className={styles.btnGroup} role="group" {...uiLabel("下方图表指标", "Chart metric")}>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={chartMetric === "tokens"}
              onClick={() => updateMetric("tokens")}
            >
              <UiText zh="未缓存 Token" en="Tokens" />
            </button>
            <button
              type="button"
              className={styles.btn}
              aria-pressed={chartMetric === "cost"}
              onClick={() => updateMetric("cost")}
            >
              <UiText zh="成本 ($)" en="Cost ($)" />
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
          "AI 代理循环上下文与缓存预算交互画布，点击图表选择回合或点击上方推进一回合；方向键步进，C 切换前缀稳定，A 切换自动压缩，M 切换图表指标，P 自动运行，R 重置",
          "Agent loop context & cache budget canvas; click the chart to jump to a turn or click above to step, arrow keys step, C toggles prefix stability, A toggles auto-compaction, M switches chart metric, P auto-runs, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
