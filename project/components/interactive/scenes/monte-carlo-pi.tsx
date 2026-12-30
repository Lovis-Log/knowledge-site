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
  MONTE_CARLO_DEFAULT_SAMPLES,
  MONTE_CARLO_DEFAULT_SEED,
  MONTE_CARLO_MAX_SAMPLES,
  MONTE_CARLO_PRESETS,
  createMonteCarloStream,
  drawMonteCarloBatch,
  getMonteCarloPreset,
  monteCarloCheckpoints,
  monteCarloReferenceSigma,
  monteCarloSummary,
  nextMonteCarloSeed,
  type MonteCarloCheckpoint,
  type MonteCarloPoint,
  type MonteCarloPresetId,
  type MonteCarloStream,
  type MonteCarloSummary,
} from "./pro-cs-models";
import styles from "../interactive.module.css";

const DEFAULT_PRESET: MonteCarloPresetId = "quarter-circle";
const PLAY_BATCH = 50;
const PLAY_INTERVAL_MS = 50;
const RENDERED_POINT_CAP = 4000;
const ERROR_LOG_MIN = -4;
const ERROR_LOG_MAX = 0.6;

interface MonteCarloLayout {
  stacked: boolean;
  scatter: { x: number; y: number; size: number; titleY: number };
  chart: {
    areaX: number;
    areaY: number;
    areaW: number;
    titleY: number;
    plotX: number;
    plotY: number;
    plotW: number;
    plotH: number;
  };
}

function computeMonteCarloLayout(w: number, h: number): MonteCarloLayout {
  const stacked = w < 620;
  const pad = stacked ? 8 : 12;
  const gap = 16;
  if (!stacked) {
    const leftW = (w - pad * 2 - gap) * 0.47;
    const size = Math.max(110, Math.min(leftW - 30, h - 58));
    const sx = pad + 22 + Math.max(0, (leftW - 22 - size) / 2);
    const sy = 30 + Math.max(0, (h - 30 - 10 - size) / 2);
    const chartX = pad + leftW + gap;
    const chartW = w - chartX - pad;
    return {
      stacked,
      scatter: { x: sx, y: sy, size, titleY: 15 },
      chart: {
        areaX: chartX,
        areaY: 0,
        areaW: chartW,
        titleY: 11,
        plotX: chartX + 34,
        plotY: 34,
        plotW: chartW - 34 - 8,
        plotH: h - 34 - 26,
      },
    };
  }
  const topH = Math.round(h * 0.505);
  const size = Math.max(110, Math.min(w - pad * 2 - 34, topH - 26));
  const sx = pad + 26 + Math.max(0, (w - pad * 2 - 26 - size) / 2);
  const sy = 22;
  const chartY = sy + size + 26;
  const plotX = pad + 34;
  const plotY = chartY + 32;
  return {
    stacked,
    scatter: { x: sx, y: sy, size, titleY: 13 },
    chart: {
      areaX: pad,
      areaY: chartY,
      areaW: w - pad * 2,
      titleY: chartY + 11,
      plotX,
      plotY,
      plotW: Math.max(80, w - pad - plotX - 8),
      plotH: Math.max(80, h - plotY - 24),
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

function formatInt(value: number): string {
  return value.toLocaleString("en-US");
}

function createInitialRun(): { stream: MonteCarloStream; samples: MonteCarloPoint[] } {
  const stream = createMonteCarloStream(DEFAULT_PRESET, MONTE_CARLO_DEFAULT_SEED);
  const samples = drawMonteCarloBatch(stream, MONTE_CARLO_DEFAULT_SAMPLES, MONTE_CARLO_MAX_SAMPLES);
  return { stream, samples };
}

interface MonteCarloSceneState {
  presetId: MonteCarloPresetId;
  samples: MonteCarloPoint[];
  summary: MonteCarloSummary;
  checkpoints: MonteCarloCheckpoint[];
  decadeMarks: Array<{ n: number; absError: number }>;
  /** Decaying 1 → 0 pulse highlighting the newest sampled point. */
  pulse: number;
}

export function MonteCarloPiScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const initialRef = useRef<{ stream: MonteCarloStream; samples: MonteCarloPoint[] } | null>(null);
  if (initialRef.current === null) initialRef.current = createInitialRun();
  const streamRef = useRef<MonteCarloStream>(initialRef.current.stream);

  const [presetId, setPresetId] = useState<MonteCarloPresetId>(DEFAULT_PRESET);
  const [seed, setSeed] = useState<number>(MONTE_CARLO_DEFAULT_SEED);
  const [samples, setSamples] = useState<MonteCarloPoint[]>(initialRef.current.samples);
  const [playing, setPlaying] = useState(false);

  const preset = getMonteCarloPreset(presetId);
  const summary = useMemo(() => monteCarloSummary(presetId, samples), [presetId, samples]);
  const checkpoints = useMemo(
    () => monteCarloCheckpoints(samples, presetId),
    [samples, presetId],
  );
  const decadeMarks = useMemo(() => {
    const targets = [10, 100, 1000, 10000];
    const marks: Array<{ n: number; absError: number }> = [];
    let hits = 0;
    let targetIdx = 0;
    for (let i = 0; i < samples.length; i++) {
      if (samples[i].inside) hits += 1;
      const n = i + 1;
      while (targetIdx < targets.length && n === targets[targetIdx]) {
        const estimate = preset.scale * (hits / n);
        marks.push({ n, absError: Math.abs(estimate - preset.trueValue) });
        targetIdx += 1;
      }
    }
    return marks;
  }, [samples, preset]);

  const stateRef = useRef<MonteCarloSceneState>({
    presetId,
    samples,
    summary,
    checkpoints,
    decadeMarks,
    pulse: 1,
  });
  stateRef.current.presetId = presetId;
  stateRef.current.samples = samples;
  stateRef.current.summary = summary;
  stateRef.current.checkpoints = checkpoints;
  stateRef.current.decadeMarks = decadeMarks;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const activeSummary = st.summary;
      const minVisibleError = Math.pow(10, ERROR_LOG_MIN);
      const moving = expDecay(st, "pulse", 0, dt, 5, 0.012);

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const layout = computeMonteCarloLayout(w, h);
      const stacked = layout.stacked;
      const sc = layout.scatter;
      const sx = sc.x;
      const sy = sc.y;
      const size = sc.size;

      // ================= Left / top: unit square scatter =================
      const scatterTitleX = stacked ? 10 : 16;
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.ink;
      ctx.fillText(
        curLang === "en" ? "Unit square [0,1]² · random points" : "单位正方形 [0,1]² · 随机投点",
        scatterTitleX,
        sc.titleY,
      );

      // Mini legend at the right edge of the scatter column
      const hitLabel = curLang === "en" ? "hit" : "命中";
      const missLabel = curLang === "en" ? "miss" : "未命中";
      const missColor = P.isDark ? "rgba(255,255,255,0.42)" : "rgba(20,34,56,0.42)";
      ctx.font = "600 11px system-ui, -apple-system, sans-serif";
      const wHit = 8 + ctx.measureText(hitLabel).width;
      const wMiss = 8 + ctx.measureText(missLabel).width;
      const miniLegendW = wHit + 9 + wMiss;
      const legendRight = stacked ? w - 10 : layout.chart.areaX - 10;
      let miniX = legendRight - miniLegendW;
      const drawMiniDot = (x: number, label: string, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + 3, sc.titleY, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = P.muted;
        ctx.textAlign = "left";
        ctx.fillText(label, x + 8, sc.titleY + 0.5);
      };
      drawMiniDot(miniX, hitLabel, P.accent);
      miniX += wHit + 9;
      drawMiniDot(miniX, missLabel, missColor);
      ctx.restore();

      // Square panel + quarter grid
      ctx.save();
      ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.025)" : "rgba(20,34,56,0.025)";
      roundRectPath(ctx, sx, sy, size, size, 4);
      ctx.fill();
      ctx.strokeStyle = P.rule;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1;
      for (const f of [0.25, 0.5, 0.75]) {
        ctx.beginPath();
        ctx.moveTo(sx + f * size, sy);
        ctx.lineTo(sx + f * size, sy + size);
        ctx.moveTo(sx, sy + f * size);
        ctx.lineTo(sx + size, sy + f * size);
        ctx.stroke();
      }
      ctx.restore();

      // Shaded target region
      ctx.save();
      if (st.presetId === "quarter-circle") {
        ctx.beginPath();
        ctx.moveTo(sx, sy + size);
        ctx.lineTo(sx, sy);
        ctx.arc(sx, sy + size, size, -Math.PI / 2, 0);
        ctx.closePath();
      } else {
        ctx.beginPath();
        ctx.moveTo(sx, sy + size);
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const xv = i / steps;
          ctx.lineTo(sx + xv * size, sy + (1 - Math.exp(-xv * xv)) * size);
        }
        ctx.closePath();
      }
      ctx.fillStyle = P.accentSoft;
      ctx.fill();
      ctx.restore();

      // Points (stride-capped so 10,000 samples stay smooth at 60fps)
      const activeSamples = st.samples;
      if (activeSamples.length > 0) {
        const stride = Math.max(1, Math.ceil(activeSamples.length / RENDERED_POINT_CAP));
        const dotSize = activeSamples.length > 3000 ? 1.3 : activeSamples.length > 1000 ? 1.7 : 2.2;
        const half = dotSize / 2;

        ctx.save();
        ctx.fillStyle = missColor;
        ctx.beginPath();
        for (let i = 0; i < activeSamples.length; i += stride) {
          const pt = activeSamples[i];
          if (pt.inside) continue;
          ctx.rect(sx + pt.x * size - half, sy + (1 - pt.y) * size - half, dotSize, dotSize);
        }
        ctx.fill();

        ctx.fillStyle = P.accent;
        ctx.globalAlpha = activeSamples.length > 2000 ? 0.82 : 0.96;
        ctx.beginPath();
        for (let i = 0; i < activeSamples.length; i += stride) {
          const pt = activeSamples[i];
          if (!pt.inside) continue;
          ctx.rect(sx + pt.x * size - half, sy + (1 - pt.y) * size - half, dotSize, dotSize);
        }
        ctx.fill();
        ctx.restore();
      }

      // Boundary arc / curve drawn above the dots
      ctx.save();
      ctx.beginPath();
      if (st.presetId === "quarter-circle") {
        ctx.arc(sx, sy + size, size, -Math.PI / 2, 0);
      } else {
        const steps = 96;
        for (let i = 0; i <= steps; i++) {
          const xv = i / steps;
          const px = sx + xv * size;
          const py = sy + (1 - Math.exp(-xv * xv)) * size;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.strokeStyle = P.accentInk;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();

      // Square border + 0/1 ticks
      ctx.save();
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, sx, sy, size, size, 2);
      ctx.stroke();
      ctx.font = "600 11px ui-monospace, monospace";
      ctx.fillStyle = P.faint;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("0", sx, sy + size + 11);
      ctx.fillText("1", sx + size, sy + size + 11);
      ctx.textAlign = "right";
      ctx.fillText("0", sx - 7, sy + size);
      ctx.fillText("1", sx - 7, sy);
      ctx.font = "600 11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText("x", sx + size / 2 + 4, sy + size + 11);
      ctx.textAlign = "right";
      ctx.fillText("y", sx - 8, sy + size / 2 - 8);
      ctx.restore();

      // Ring around the most recent point on each batch addition
      const lastIndex = activeSamples.length - 1;
      if (lastIndex >= 0 && st.pulse > 0.02) {
        const last = activeSamples[lastIndex];
        const lpx = sx + last.x * size;
        const lpy = sy + (1 - last.y) * size;
        ctx.save();
        ctx.globalAlpha = 0.8 * st.pulse;
        ctx.strokeStyle = last.inside ? P.accentInk : P.blue;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(lpx, lpy, 3 + (1 - st.pulse) * 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // ================= Right / bottom: log-log convergence plot =================
      const ch = layout.chart;
      const plotX = ch.plotX;
      const plotY = ch.plotY;
      const plotW = ch.plotW;
      const plotH = ch.plotH;
      const plotBottom = plotY + plotH;
      const logMaxN = Math.log10(MONTE_CARLO_MAX_SAMPLES);

      const xOfN = (n: number) =>
        plotX + (clamp(Math.log10(Math.max(1, n)), 0, logMaxN) / logMaxN) * plotW;
      const yOfError = (err: number) => {
        const logErr = Math.log10(Math.max(err, minVisibleError));
        const clamped = clamp(logErr, ERROR_LOG_MIN, ERROR_LOG_MAX);
        return plotY + ((ERROR_LOG_MAX - clamped) / (ERROR_LOG_MAX - ERROR_LOG_MIN)) * plotH;
      };

      // Chart title + legend (right aligned)
      ctx.save();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.ink;
      ctx.fillText(
        curLang === "en" ? "Error convergence (log-log)" : "误差收敛（双对数）",
        ch.areaX + 2,
        ch.titleY,
      );

      const dataLegend = "|Î − I|";
      const refLegend = curLang === "en" ? "σ/√N" : "理论 σ/√N";
      ctx.font = "600 11px system-ui, -apple-system, sans-serif";
      const dataLegendW = 18 + ctx.measureText(dataLegend).width;
      const refLegendW = 18 + ctx.measureText(refLegend).width;
      const chartLegendW = dataLegendW + 10 + refLegendW;
      let lgX = Math.max(ch.areaX + 4, ch.areaX + ch.areaW - chartLegendW);
      const legendY = ch.titleY;
      // data swatch (solid accent line + dot)
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lgX, legendY);
      ctx.lineTo(lgX + 14, legendY);
      ctx.stroke();
      ctx.fillStyle = P.accent;
      ctx.beginPath();
      ctx.arc(lgX + 7, legendY, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.muted;
      ctx.textAlign = "left";
      ctx.fillText(dataLegend, lgX + 18, legendY + 0.5);
      lgX += dataLegendW + 10;
      // reference swatch (dashed blue line)
      ctx.save();
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(lgX, legendY);
      ctx.lineTo(lgX + 14, legendY);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = P.muted;
      ctx.textAlign = "left";
      ctx.fillText(refLegend, lgX + 18, legendY + 0.5);
      ctx.restore();

      // Grid + y-axis log ticks
      const yTicks: Array<{ log: number; label: string }> = [
        { log: 0, label: "10⁰" },
        { log: -1, label: "10⁻¹" },
        { log: -2, label: "10⁻²" },
        { log: -3, label: "10⁻³" },
        { log: -4, label: "10⁻⁴" },
      ];
      ctx.save();
      ctx.font = "600 8.5px ui-monospace, monospace";
      ctx.textBaseline = "middle";
      for (const tick of yTicks) {
        const y = yOfError(Math.pow(10, tick.log));
        ctx.beginPath();
        ctx.moveTo(plotX, y);
        ctx.lineTo(plotX + plotW, y);
        ctx.strokeStyle = tick.log === -4 ? P.lineStrong : P.rule;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = P.faint;
        ctx.textAlign = "right";
        ctx.fillText(tick.label, plotX - 6, y + 0.5);
      }

      const xTicks: Array<{ n: number; label: string }> = [
        { n: 1, label: "1" },
        { n: 10, label: "10" },
        { n: 100, label: "100" },
        { n: 1000, label: "1k" },
        { n: 10000, label: "10k" },
      ];
      for (const tick of xTicks) {
        const x = xOfN(tick.n);
        ctx.beginPath();
        ctx.moveTo(x, plotY);
        ctx.lineTo(x, plotBottom);
        ctx.strokeStyle = tick.n === 1 ? P.lineStrong : P.rule;
        ctx.globalAlpha = tick.n === 1 ? 1 : 0.7;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.faint;
        ctx.textAlign = "center";
        ctx.fillText(tick.label, x, plotBottom + 11);
      }
      ctx.restore();

      // Theoretical O(1/√N) reference line: σ / √N
      const referenceSigma = monteCarloReferenceSigma(st.presetId);
      ctx.save();
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(xOfN(1), yOfError(referenceSigma));
      ctx.lineTo(xOfN(MONTE_CARLO_MAX_SAMPLES), yOfError(referenceSigma / 100));
      ctx.stroke();
      ctx.restore();

      // Convergence trace at log-spaced checkpoints
      const activeCheckpoints = st.checkpoints;
      if (activeCheckpoints.length > 0) {
        ctx.save();
        ctx.beginPath();
        activeCheckpoints.forEach((cp, index) => {
          const x = xOfN(cp.n);
          const y = yOfError(cp.absError);
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = P.accent;
        ctx.lineWidth = 1.9;
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.92;
        ctx.stroke();
        ctx.restore();

        // Decade markers (N = 10, 100, 1k, 10k)
        ctx.save();
        for (const mark of st.decadeMarks) {
          const x = xOfN(mark.n);
          const y = yOfError(mark.absError);
          ctx.beginPath();
          ctx.arc(x, y, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = P.accent;
          ctx.fill();
          ctx.strokeStyle = P.pageSheet;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Current N marker + label pill
      if (activeSummary.n > 0) {
        const cx = xOfN(activeSummary.n);
        const cy = yOfError(activeSummary.absError);
        ctx.save();
        ctx.strokeStyle = P.ink;
        ctx.globalAlpha = 0.14;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, plotY);
        ctx.lineTo(cx, plotBottom);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        if (st.pulse > 0.02) {
          ctx.globalAlpha = 0.55 * st.pulse;
          ctx.strokeStyle = P.accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 5 + (1 - st.pulse) * 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = P.accent;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();

        const label = `${curLang === "en" ? "err" : "误差"} ${activeSummary.absError.toFixed(4)}`;
        ctx.save();
        ctx.font = "700 11px ui-monospace, monospace";
        const lw = ctx.measureText(label).width + 10;
        const lh = 14;
        const lx = clamp(cx - lw / 2, plotX + 1, plotX + plotW - lw - 1);
        let ly = cy - lh - 7;
        if (ly < plotY + 2) ly = cy + 7;
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = P.pageSheet;
        roundRectPath(ctx, lx, ly, lw, lh, 4);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = P.accent;
        ctx.lineWidth = 1;
        roundRectPath(ctx, lx + 0.5, ly + 0.5, lw - 1, lh - 1, 4);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = P.accentInk;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, lx + lw / 2, ly + lh / 2 + 0.5);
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

  // Play animation: add a small batch every 50ms until the 10,000 cap.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const stream = streamRef.current;
      const added = drawMonteCarloBatch(stream, PLAY_BATCH, MONTE_CARLO_MAX_SAMPLES);
      if (added.length === 0) {
        setPlaying(false);
        return;
      }
      stateRef.current.pulse = 1;
      setSamples((prev) => prev.concat(added));
      loopRef.current?.kick();
      if (stream.count >= MONTE_CARLO_MAX_SAMPLES) setPlaying(false);
    }, PLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [playing]);

  const kickWithPulse = () => {
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const applyRun = (nextPreset: MonteCarloPresetId, nextSeed: number, count: number) => {
    const stream = createMonteCarloStream(nextPreset, nextSeed);
    const nextSamples = drawMonteCarloBatch(
      stream,
      clamp(count, 0, MONTE_CARLO_MAX_SAMPLES),
      MONTE_CARLO_MAX_SAMPLES,
    );
    streamRef.current = stream;
    setSamples(nextSamples);
    kickWithPulse();
  };

  const selectPreset = (nextPreset: MonteCarloPresetId) => {
    setPlaying(false);
    setPresetId(nextPreset);
    applyRun(nextPreset, seed, samples.length);
  };

  const addSamples = (batch: number) => {
    const stream = streamRef.current;
    const added = drawMonteCarloBatch(stream, batch, MONTE_CARLO_MAX_SAMPLES);
    if (added.length === 0) return;
    setSamples((prev) => prev.concat(added));
    kickWithPulse();
  };

  const resampleTo = (count: number) => {
    setPlaying(false);
    const stream = createMonteCarloStream(presetId, seed);
    const nextSamples = drawMonteCarloBatch(
      stream,
      clamp(count, 0, MONTE_CARLO_MAX_SAMPLES),
      MONTE_CARLO_MAX_SAMPLES,
    );
    streamRef.current = stream;
    setSamples(nextSamples);
    kickWithPulse();
  };

  const newSeed = () => {
    setPlaying(false);
    const next = nextMonteCarloSeed(seed);
    setSeed(next);
    applyRun(presetId, next, samples.length);
  };

  const resetSamples = () => {
    setPlaying(false);
    applyRun(presetId, seed, 0);
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (samples.length >= MONTE_CARLO_MAX_SAMPLES) {
      applyRun(presetId, seed, 0);
    }
    setPlaying(true);
  };

  const handlePointerDown = () => {
    setPlaying(false);
    addSamples(50);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setPlaying(false);
      addSamples(500);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      resampleTo(Math.max(0, samples.length - 500));
    } else if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      newSeed();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetSamples();
    }
  };

  // ---- Live probe & readout ----
  const estSymbol = presetId === "quarter-circle" ? "π̂" : "Î";
  const trueSymbol = presetId === "quarter-circle" ? "π" : "I";
  const sigmaStr = Number.isFinite(summary.stdError) ? summary.stdError.toFixed(4) : "—";

  let probeText = "";
  if (summary.n === 0) {
    probeText =
      lang === "en"
        ? `No samples yet. ${preset.formulaEn} works by drawing uniform (x, y) points in [0,1]² and counting hits; press +50 or Play to start.`
        : `尚未采样。${preset.formulaZh}：在 [0,1]² 内均匀投点并统计命中数；点击「+50」或播放开始采样。`;
  } else {
    const formula = lang === "en" ? preset.formulaEn : preset.formulaZh;
    const base =
      lang === "en"
        ? `${formula}: N = ${formatInt(summary.n)}, N_in = ${formatInt(summary.hits)} → ${estSymbol} = ${summary.estimate.toFixed(4)} (true ${trueSymbol} = ${summary.trueValue.toFixed(6)}), |error| = ${summary.absError.toFixed(4)}, theoretical σ̂/√N = ${sigmaStr}. Halving the error needs 4× samples (O(1/√N)).`
        : `${formula}：投点 N = ${formatInt(summary.n)}、命中 N_in = ${formatInt(summary.hits)} → ${estSymbol} = ${summary.estimate.toFixed(4)}（真值 ${trueSymbol} = ${summary.trueValue.toFixed(6)}），|误差| = ${summary.absError.toFixed(4)}，理论标准误 σ̂/√N = ${sigmaStr}。误差减半需要 4 倍样本（O(1/√N)）。`;
    const ratio = summary.stdError > 0 ? summary.absError / summary.stdError : 0;
    let note = "";
    if (summary.n >= 50 && Number.isFinite(ratio)) {
      if (ratio > 2.5) {
        note =
          lang === "en"
            ? ` This run sits ~${ratio.toFixed(1)}σ from its mean: normal random jitter — try New Seed.`
            : ` 本次偏离约 ${ratio.toFixed(1)}σ，属于正常随机波动，可点「新种子」多试几次。`;
      } else if (ratio < 0.8) {
        note =
          lang === "en"
            ? " This run lands within 1σ — lucky sampling, not a faster convergence rate."
            : " 本次误差落在 1σ 以内，是幸运抽样，并不代表收敛阶变快。";
      }
    }
    probeText = base + note;
  }

  const readoutText = `N=${summary.n} · N_in=${summary.hits} · ${estSymbol}=${summary.n > 0 ? summary.estimate.toFixed(4) : "—"} · ${trueSymbol}=${summary.trueValue.toFixed(6)} · |err|=${summary.n > 0 ? summary.absError.toFixed(4) : "—"} · σ̂/√N=${sigmaStr}`;
  const sliderPct = clamp((samples.length / MONTE_CARLO_MAX_SAMPLES) * 100, 0, 100);
  const atCap = samples.length >= MONTE_CARLO_MAX_SAMPLES;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "蒙特卡洛积分：随机投点估计 π 与误差收敛",
        en: "Monte Carlo Integration: Estimating π & Error Convergence",
      }}
      stageHeight={360}
      mobileStageHeight={560}
      headerControls={
        <div className={styles.btnGroup} role="group" {...uiLabel("选择积分目标", "Choose integration target")}>
          {MONTE_CARLO_PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.btn}
              aria-pressed={presetId === item.id}
              onClick={() => selectPreset(item.id)}
            >
              <UiText
                zh={item.id === "quarter-circle" ? "四分之一圆（π）" : "曲线积分 e^(−x²)"}
                en={item.id === "quarter-circle" ? "Quarter circle (π)" : "Curve ∫ e^(−x²)"}
              />
            </button>
          ))}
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
          <div className={styles.btnGroup} role="group" {...uiLabel("批量采样", "Batch sampling")}>
            <button
              type="button"
              className={styles.btn}
              disabled={atCap}
              onClick={() => addSamples(50)}
            >
              +50
            </button>
            <button
              type="button"
              className={styles.btn}
              disabled={atCap}
              onClick={() => addSamples(500)}
            >
              +500
            </button>
            <button
              type="button"
              className={styles.btn}
              disabled={atCap}
              onClick={() => addSamples(2000)}
            >
              +2000
            </button>
            <button type="button" className={styles.btn} onClick={resetSamples}>
              <UiText zh="重置" en="Reset" />
            </button>
            <button type="button" className={styles.btn} onClick={newSeed}>
              <UiText zh="新种子" en="New Seed" />
            </button>
          </div>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={playing}
            onClick={togglePlay}
          >
            {playing ? <UiText zh="⏸ 暂停" en="⏸ Pause" /> : <UiText zh="▶ 播放" en="▶ Play" />}
          </button>
          <label className={styles.sliderLabel}>
            <span>N</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${sliderPct}%` } as CSSProperties}
              min={0}
              max={MONTE_CARLO_MAX_SAMPLES}
              step={50}
              value={samples.length}
              onChange={(e) => resampleTo(Number(e.target.value))}
              {...uiLabel(
                "拖动调节样本总数 N（0 到 10,000）",
                "Drag to set total sample count N (0 to 10,000)",
              )}
            />
            <span className={styles.sliderVal}>{formatInt(samples.length)}</span>
          </label>
          <span
            style={{
              fontFamily: "var(--mono)",
              fontSize: "0.76rem",
              color: "var(--muted)",
              whiteSpace: "nowrap",
            }}
          >
            seed {seed}
          </span>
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
          "蒙特卡洛积分交互画布，点击投放 50 个新样本；空格键播放或暂停，右方向键增加 500 个样本，左方向键减少 500 个样本，N 键更换随机种子，R 键重置",
          "Monte Carlo integration canvas; click to add 50 samples, Space plays or pauses, Right arrow adds 500 samples, Left arrow removes 500, N picks a new seed, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
