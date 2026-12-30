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
  GD_CONVERGE_TOL,
  GD_PRESETS,
  gdContourSegments,
  gdCriticalEta,
  gdLoss,
  getGdPreset,
  runGradientDescent,
  type ContourSegment,
  type GdPresetId,
  type GdStatus,
  type GdTrace,
  type PlaneBounds,
} from "./scene-math";
import styles from "../interactive.module.css";

const MAX_STEPS = 200;
const HIT_RADIUS_PX = 24;
const ETA_MIN = 0.002;

type GdDisplayMode = "both" | "vanilla" | "momentum";

function gdTopPad(w: number): number {
  return w < 540 ? 46 : 32;
}

function computeGdLayout(w: number, h: number, bounds: PlaneBounds, topPad: number) {
  const padX = 14;
  const padB = 12;
  const availW = Math.max(60, w - padX * 2);
  const availH = Math.max(60, h - topPad - padB);
  const worldW = bounds.xMax - bounds.xMin;
  const worldH = bounds.yMax - bounds.yMin;
  const scale = Math.min(availW / worldW, availH / worldH);
  const plotW = worldW * scale;
  const plotH = worldH * scale;
  const ox = padX + (availW - plotW) / 2;
  const oy = topPad + (availH - plotH) / 2;
  return {
    ox,
    oy,
    plotW,
    plotH,
    scale,
    toPx: (x: number, y: number): [number, number] => [
      ox + (x - bounds.xMin) * scale,
      oy + (bounds.yMax - y) * scale,
    ],
    fromPx: (px: number, py: number): [number, number] => [
      bounds.xMin + (px - ox) / scale,
      bounds.yMax - (py - oy) / scale,
    ],
  };
}

function etaMaxFor(id: GdPresetId): number {
  return Math.max(0.45, gdCriticalEta(id) * 1.3);
}

function etaToSlider(eta: number, etaMax: number): number {
  const t = Math.log(Math.max(ETA_MIN, eta) / ETA_MIN) / Math.log(etaMax / ETA_MIN);
  return clamp(t, 0, 1);
}

function sliderToEta(t: number, etaMax: number): number {
  const raw = ETA_MIN * Math.pow(etaMax / ETA_MIN, clamp(t, 0, 1));
  return Number(raw.toPrecision(3));
}

function formatEta(v: number): string {
  if (v < 0.01) return v.toFixed(4);
  if (v < 1) return v.toFixed(3);
  return v.toFixed(2);
}

function formatLoss(v: number): string {
  if (!Number.isFinite(v)) return "∞";
  const a = Math.abs(v);
  if (a !== 0 && (a < 1e-3 || a >= 1e4)) return v.toExponential(2);
  return v.toFixed(4);
}

function clampToBounds(x: number, y: number, bounds: PlaneBounds): [number, number] {
  const snap = (v: number) => Math.round(v * 20) / 20;
  return [
    clamp(snap(x), bounds.xMin + 0.05, bounds.xMax - 0.05),
    clamp(snap(y), bounds.yMin + 0.05, bounds.yMax - 0.05),
  ];
}

function optimumOf(id: GdPresetId): [number, number] {
  return id === "rosenbrock" ? [1, 1] : [0, 0];
}

function statusLabel(status: GdStatus, lang: "zh" | "en"): string {
  const labels: Record<GdStatus, { zh: string; en: string }> = {
    converged: { zh: "已收敛", en: "Converged" },
    diverged: { zh: "发散", en: "Diverged" },
    oscillating: { zh: "振荡不收敛", en: "Oscillating" },
    running: { zh: "迭代中", en: "In progress" },
  };
  return lang === "en" ? labels[status].en : labels[status].zh;
}

function statusAt(trace: GdTrace, step: number): GdStatus {
  const last = trace.points.length - 1;
  if (step >= last) return trace.status;
  const g = trace.gradNorms[step] ?? 0;
  if (g < GD_CONVERGE_TOL) return "converged";
  return "running";
}

interface TracePointInfo {
  x: number;
  y: number;
  loss: number;
  gradNorm: number;
}

function traceInfoAt(trace: GdTrace, step: number): TracePointInfo {
  const idx = clamp(step, 0, trace.points.length - 1);
  return {
    x: trace.points[idx][0],
    y: trace.points[idx][1],
    loss: trace.losses[idx],
    gradNorm: trace.gradNorms[idx] ?? 0,
  };
}

interface GdState {
  presetId: GdPresetId;
  eta: number;
  beta: number;
  x0: number;
  y0: number;
  traces: { vanilla: GdTrace; momentum: GdTrace };
  maxIndex: number;
  mode: GdDisplayMode;
  step: number;
  stepFloat: number;
  playing: boolean;
  dragging: boolean;
}

const INITIAL_PRESET = GD_PRESETS[0];
const INITIAL_TRACES = runGradientDescent(
  INITIAL_PRESET.id,
  INITIAL_PRESET.defaultStart,
  INITIAL_PRESET.defaultEta,
  INITIAL_PRESET.defaultBeta,
  MAX_STEPS,
);
const INITIAL_MAX_INDEX = Math.max(
  INITIAL_TRACES.vanilla.points.length,
  INITIAL_TRACES.momentum.points.length,
) - 1;

export function GradientDescentScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [presetId, setPresetId] = useState<GdPresetId>(INITIAL_PRESET.id);
  const [eta, setEta] = useState(INITIAL_PRESET.defaultEta);
  const [beta, setBeta] = useState(INITIAL_PRESET.defaultBeta);
  const [, setStart] = useState<[number, number]>([...INITIAL_PRESET.defaultStart]);
  const [mode, setMode] = useState<GdDisplayMode>("both");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const stateRef = useRef<GdState>({
    presetId: INITIAL_PRESET.id,
    eta: INITIAL_PRESET.defaultEta,
    beta: INITIAL_PRESET.defaultBeta,
    x0: INITIAL_PRESET.defaultStart[0],
    y0: INITIAL_PRESET.defaultStart[1],
    traces: INITIAL_TRACES,
    maxIndex: INITIAL_MAX_INDEX,
    mode: "both",
    step: 0,
    stepFloat: 0,
    playing: false,
    dragging: false,
  });

  const rebuildTraces = () => {
    const st = stateRef.current;
    const traces = runGradientDescent(
      st.presetId,
      [st.x0, st.y0],
      st.eta,
      st.beta,
      MAX_STEPS,
    );
    st.traces = traces;
    st.maxIndex = Math.max(traces.vanilla.points.length, traces.momentum.points.length) - 1;
    st.step = clamp(st.step, 0, st.maxIndex);
    st.stepFloat = st.step;
    setStep(st.step);
  };

  const restartPlay = () => {
    const st = stateRef.current;
    st.step = 0;
    st.stepFloat = 0;
    st.playing = true;
    setStep(0);
    setPlaying(true);
    loopRef.current?.kick();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let heatCache: HTMLCanvasElement | null = null;
    let heatKey = "";
    const contourCache = new Map<string, ContourSegment[][]>();

    const buildHeat = (
      preset: GdPresetId,
      bounds: PlaneBounds,
      isDark: boolean,
    ): HTMLCanvasElement => {
      const N = 72;
      const off = document.createElement("canvas");
      off.width = N;
      off.height = N;
      const octx = off.getContext("2d");
      if (!octx) return off;
      const img = octx.createImageData(N, N);
      const meta = getGdPreset(preset);
      const worldW = bounds.xMax - bounds.xMin;
      const worldH = bounds.yMax - bounds.yMin;
      const logNorm = Math.log1p(meta.heatNorm);
      const warm = isDark ? [206, 160, 92] : [212, 156, 70];
      const cool = isDark ? [112, 162, 208] : [64, 126, 178];
      for (let j = 0; j < N; j++) {
        const wy = bounds.yMax - ((j + 0.5) / N) * worldH;
        for (let i = 0; i < N; i++) {
          const wx = bounds.xMin + ((i + 0.5) / N) * worldW;
          const f = gdLoss(preset, wx, wy);
          const idx = (j * N + i) * 4;
          let rgb = warm;
          let alpha: number;
          if (preset === "saddle") {
            const t = Math.tanh(f / 2);
            rgb = t >= 0 ? warm : cool;
            alpha = 0.035 + 0.24 * Math.abs(t);
          } else {
            const t = clamp(Math.log1p(Math.max(0, f)) / logNorm, 0, 1);
            alpha = 0.035 + 0.27 * Math.pow(t, 1.15);
          }
          img.data[idx] = rgb[0];
          img.data[idx + 1] = rgb[1];
          img.data[idx + 2] = rgb[2];
          img.data[idx + 3] = Math.round(alpha * 255);
        }
      }
      octx.putImageData(img, 0, 0);
      return off;
    };

    const getContours = (preset: GdPresetId): ContourSegment[][] => {
      const cached = contourCache.get(preset);
      if (cached) return cached;
      const meta = getGdPreset(preset);
      const levels = meta.contourLevels.map((level) =>
        gdContourSegments(preset, level, meta.bounds, 56),
      );
      contourCache.set(preset, levels);
      return levels;
    };

    const drawStar = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      rOuter: number,
      rInner: number,
      color: string,
      halo: string,
    ) => {
      ctx.save();
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? rOuter : rInner;
        const ang = -Math.PI / 2 + (k * Math.PI) / 5;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = halo;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    };

    const fillPill = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      fill: string,
      stroke: string,
    ) => {
      const rr = Math.min(r, h / 2, w / 2);
      ctx.save();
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
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = ({
      ctx,
      width: w,
      height: h,
      rawDt,
      palette: P,
      lang: curLang,
      reducedMotion,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const meta = getGdPreset(st.presetId);
      const bounds = meta.bounds;
      let moving = false;

      if (st.playing && !st.dragging) {
        if (reducedMotion) {
          st.stepFloat = st.maxIndex;
        } else if (st.maxIndex > 0) {
          const rate = Math.max(14, st.maxIndex / 6);
          st.stepFloat = Math.min(st.maxIndex, st.stepFloat + rawDt * rate);
        } else {
          st.stepFloat = 0;
        }
        const nextInt = Math.min(st.maxIndex, Math.floor(st.stepFloat));
        if (nextInt !== st.step) {
          st.step = nextInt;
          setStep(nextInt);
        }
        if (st.stepFloat >= st.maxIndex) {
          st.stepFloat = st.maxIndex;
          st.step = st.maxIndex;
          setStep(st.maxIndex);
          st.playing = false;
          setPlaying(false);
        } else {
          moving = true;
        }
      }

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const topPad = gdTopPad(w);
      const layout = computeGdLayout(w, h, bounds, topPad);
      const { ox, oy, plotW, plotH, toPx } = layout;

      // ---- Legend ----
      const legendFont =
        w < 420
          ? "600 10.5px system-ui, -apple-system, sans-serif"
          : "600 11px system-ui, -apple-system, sans-serif";
      const legendItems: Array<{ text: string; color: string }> = [];
      if (st.mode !== "momentum") {
        legendItems.push({
          text: curLang === "en" ? "— Vanilla GD" : "— 标准 GD",
          color: P.blue,
        });
      }
      if (st.mode !== "vanilla") {
        legendItems.push({
          text: curLang === "en" ? "— Momentum GD" : "— 动量 GD",
          color: P.purple,
        });
      }
      legendItems.push(
        { text: curLang === "en" ? "★ Optimum" : "★ 最优点", color: P.green },
        { text: curLang === "en" ? "● Start" : "● 起点", color: P.accent },
      );
      ctx.save();
      ctx.font = legendFont;
      const legendGap = w < 420 ? 10 : 14;
      const legendLeft = 12;
      const legendMaxX = w - 12;
      const legendRows: Array<Array<{ text: string; color: string; x: number }>> = [[]];
      let cursorX = legendLeft;
      for (const item of legendItems) {
        const itemW = ctx.measureText(item.text).width;
        const row = legendRows[legendRows.length - 1];
        if (row.length > 0 && cursorX + itemW > legendMaxX) {
          legendRows.push([{ text: item.text, color: item.color, x: legendLeft }]);
          cursorX = legendLeft + itemW + legendGap;
        } else {
          row.push({ text: item.text, color: item.color, x: cursorX });
          cursorX += itemW + legendGap;
        }
      }
      legendRows.forEach((row, rIdx) => {
        const ly = 16 + rIdx * 15;
        for (const item of row) {
          ctx.fillStyle = item.color;
          ctx.fillText(item.text, item.x, ly);
        }
      });
      ctx.restore();

      // ---- Heatmap background (offscreen, cached per preset/size/theme) ----
      const key = `${st.presetId}|${Math.round(plotW)}x${Math.round(plotH)}|${P.isDark ? "d" : "l"}`;
      if (!heatCache || heatKey !== key) {
        heatCache = buildHeat(st.presetId, bounds, P.isDark);
        heatKey = key;
      }
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(heatCache, ox, oy, plotW, plotH);
      ctx.restore();

      // Plot border
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 0.5, oy + 0.5, plotW - 1, plotH - 1);
      ctx.restore();

      // ---- Clipped: contours, trajectories, optimum ----
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, plotW, plotH);
      ctx.clip();

      // Contour lines
      const contours = getContours(st.presetId);
      contours.forEach((segs, levelIdx) => {
        const level = meta.contourLevels[levelIdx];
        if (segs.length === 0) return;
        ctx.save();
        if (st.presetId === "saddle" && level < 0) {
          ctx.strokeStyle = P.blue;
          ctx.globalAlpha = 0.4;
        } else {
          ctx.strokeStyle = P.accent;
          ctx.globalAlpha = 0.34;
        }
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        for (const s of segs) {
          const [x1, y1] = toPx(s.x1, s.y1);
          const [x2, y2] = toPx(s.x2, s.y2);
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
        ctx.restore();
      });

      const clampPx = (px: number, py: number): [number, number] => [
        clamp(px, ox - 240, ox + plotW + 240),
        clamp(py, oy - 240, oy + plotH + 240),
      ];

      const drawTrace = (trace: GdTrace, color: string, width: number) => {
        const lastIdx = trace.points.length - 1;
        const end = Math.min(st.step, lastIdx);
        // Path
        if (end >= 1) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          ctx.beginPath();
          for (let i = 0; i <= end; i++) {
            const raw = toPx(trace.points[i][0], trace.points[i][1]);
            const [px, py] = clampPx(raw[0], raw[1]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          // Iterate dots
          const stride = end > 48 ? Math.ceil(end / 32) : 1;
          ctx.save();
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.85;
          for (let i = 1; i < end; i++) {
            if (i % stride !== 0) continue;
            const raw = toPx(trace.points[i][0], trace.points[i][1]);
            const [px, py] = clampPx(raw[0], raw[1]);
            ctx.beginPath();
            ctx.arc(px, py, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        // Current iterate marker
        const rawEnd = toPx(trace.points[end][0], trace.points[end][1]);
        const [ex, ey] = clampPx(rawEnd[0], rawEnd[1]);
        ctx.save();
        ctx.beginPath();
        ctx.arc(ex, ey, 4.9, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      };

      if (st.mode !== "momentum") drawTrace(st.traces.vanilla, P.blue, 2.1);
      if (st.mode !== "vanilla") drawTrace(st.traces.momentum, P.purple, 2.5);

      // Optimum star
      const [optX, optY] = optimumOf(st.presetId);
      if (
        optX >= bounds.xMin &&
        optX <= bounds.xMax &&
        optY >= bounds.yMin &&
        optY <= bounds.yMax
      ) {
        const [px, py] = toPx(optX, optY);
        drawStar(ctx, px, py, 8.5, 3.6, P.green, P.pageSheet);
      }

      ctx.restore(); // end clip

      // ---- Start handle (drawn above traces) ----
      const [sx, sy] = toPx(st.x0, st.y0);
      ctx.save();
      if (st.dragging) {
        ctx.beginPath();
        ctx.arc(sx, sy, 15, 0, Math.PI * 2);
        ctx.fillStyle = P.accentSoft;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(sx, sy, 7.8, 0, Math.PI * 2);
      ctx.fillStyle = P.pageSheet;
      ctx.fill();
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = P.accent;
      ctx.fill();
      ctx.strokeStyle = P.accent;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 13, sy);
      ctx.lineTo(sx - 10, sy);
      ctx.moveTo(sx + 10, sy);
      ctx.lineTo(sx + 13, sy);
      ctx.moveTo(sx, sy - 13);
      ctx.lineTo(sx, sy - 10);
      ctx.moveTo(sx, sy + 10);
      ctx.lineTo(sx, sy + 13);
      ctx.stroke();
      ctx.restore();

      // ---- Divergence warning badge ----
      const etaCrit = gdCriticalEta(st.presetId);
      const isUnstable = st.eta > etaCrit * (1 + 1e-9);
      if (isUnstable) {
        const badgeText =
          curLang === "en" ? "⚠ η > 2/λmax · unstable" : "⚠ η > 2/λmax · 步长失稳";
        ctx.save();
        ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
        const tw = ctx.measureText(badgeText).width;
        const bw = tw + 18;
        const bh = 21;
        const bx = ox + 8;
        const by = oy + 8;
        ctx.globalAlpha = 0.94;
        fillPill(ctx, bx, by, bw, bh, 10.5, P.pageSheet, P.danger);
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.danger;
        ctx.textBaseline = "middle";
        ctx.fillText(badgeText, bx + 9, by + bh / 2 + 0.5);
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

  const applyPreset = (id: GdPresetId) => {
    const meta = getGdPreset(id);
    const st = stateRef.current;
    st.presetId = id;
    st.eta = meta.defaultEta;
    st.beta = meta.defaultBeta;
    st.x0 = meta.defaultStart[0];
    st.y0 = meta.defaultStart[1];
    setPresetId(id);
    setEta(meta.defaultEta);
    setBeta(meta.defaultBeta);
    setStart([meta.defaultStart[0], meta.defaultStart[1]]);
    rebuildTraces();
    restartPlay();
  };

  const updateEta = (raw: string | number) => {
    const st = stateRef.current;
    const etaMax = etaMaxFor(st.presetId);
    const value = sliderToEta(Number(raw), etaMax);
    if (!Number.isFinite(value)) return;
    st.eta = value;
    setEta(value);
    rebuildTraces();
    restartPlay();
  };

  const updateBeta = (raw: string | number) => {
    const value = clamp(Number(raw), 0, 0.95);
    if (!Number.isFinite(value)) return;
    stateRef.current.beta = value;
    setBeta(value);
    rebuildTraces();
    restartPlay();
  };

  const setStartingPoint = (x: number, y: number, restart: boolean) => {
    const st = stateRef.current;
    const bounds = getGdPreset(st.presetId).bounds;
    const [cx, cy] = clampToBounds(x, y, bounds);
    st.x0 = cx;
    st.y0 = cy;
    setStart([cx, cy]);
    st.stepFloat = restart ? 0 : st.maxIndex;
    st.step = restart ? 0 : st.maxIndex;
    setStep(st.step);
    const traces = runGradientDescent(
      st.presetId,
      [cx, cy],
      st.eta,
      st.beta,
      MAX_STEPS,
    );
    st.traces = traces;
    st.maxIndex = Math.max(traces.vanilla.points.length, traces.momentum.points.length) - 1;
    if (!restart) {
      st.step = st.maxIndex;
      st.stepFloat = st.maxIndex;
      setStep(st.maxIndex);
      loopRef.current?.kick();
    } else {
      restartPlay();
    }
  };

  const togglePlay = () => {
    const st = stateRef.current;
    if (st.playing) {
      st.playing = false;
      setPlaying(false);
    } else {
      if (st.step >= st.maxIndex) {
        st.step = 0;
        st.stepFloat = 0;
        setStep(0);
      } else {
        st.stepFloat = st.step;
      }
      st.playing = true;
      setPlaying(true);
    }
    loopRef.current?.kick();
  };

  const stepOnce = () => {
    const st = stateRef.current;
    st.playing = false;
    setPlaying(false);
    const next = Math.min(st.maxIndex, st.step + 1);
    st.step = next;
    st.stepFloat = next;
    setStep(next);
    loopRef.current?.kick();
  };

  const changeMode = (next: GdDisplayMode) => {
    stateRef.current.mode = next;
    setMode(next);
    loopRef.current?.kick();
  };

  const canvasPointInfo = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const bounds = getGdPreset(stateRef.current.presetId).bounds;
    const layout = computeGdLayout(rect.width, rect.height, bounds, gdTopPad(rect.width));
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const handlePx = layout.toPx(stateRef.current.x0, stateRef.current.y0);
    const distToHandle = Math.hypot(px - handlePx[0], py - handlePx[1]);
    const insidePlot =
      px >= layout.ox &&
      px <= layout.ox + layout.plotW &&
      py >= layout.oy &&
      py <= layout.oy + layout.plotH;
    const [wx, wy] = layout.fromPx(px, py);
    return { distToHandle, insidePlot, wx, wy };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = canvasPointInfo(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.distToHandle <= HIT_RADIUS_PX || hit.insidePlot) {
      const st = stateRef.current;
      st.dragging = true;
      st.playing = false;
      setPlaying(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      if (hit.insidePlot) {
        setStartingPoint(hit.wx, hit.wy, false);
      } else {
        loopRef.current?.kick();
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!stateRef.current.dragging) return;
    const hit = canvasPointInfo(e.clientX, e.clientY);
    if (!hit) return;
    setStartingPoint(hit.wx, hit.wy, false);
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    restartPlay();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      applyPreset(stateRef.current.presetId);
      return;
    }
    const delta = e.shiftKey ? 0.4 : 0.1;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -delta;
    else if (e.key === "ArrowRight") dx = delta;
    else if (e.key === "ArrowUp") dy = delta;
    else if (e.key === "ArrowDown") dy = -delta;
    else return;
    e.preventDefault();
    setStartingPoint(stateRef.current.x0 + dx, stateRef.current.y0 + dy, true);
  };

  const meta = getGdPreset(presetId);
  const etaCrit = gdCriticalEta(presetId);
  const etaMax = etaMaxFor(presetId);
  const etaPct = etaToSlider(eta, etaMax) * 100;
  const betaPct = (beta / 0.95) * 100;

  const traces = stateRef.current.traces;
  const vanillaStatus = statusAt(traces.vanilla, step);
  const momentumStatus = statusAt(traces.momentum, step);
  const primaryTrace = mode === "momentum" ? traces.momentum : traces.vanilla;
  const primaryStatus = mode === "momentum" ? momentumStatus : vanillaStatus;
  const primaryInfo = traceInfoAt(primaryTrace, step);
  const momentumInfo = traceInfoAt(traces.momentum, step);
  const unstable = eta > etaCrit * (1 + 1e-9);

  const warningText =
    lang === "en"
      ? `⚠ η = ${formatEta(eta)} > 2/λmax = ${formatEta(etaCrit)}: step exceeds the stability threshold, iterates oscillate or diverge`
      : `⚠ η = ${formatEta(eta)} > 2/λmax = ${formatEta(etaCrit)}：步长超过稳定阈值，迭代将振荡或发散`;

  let probeCore = "";
  if (lang === "en") {
    if (mode === "both") {
      probeCore = `Vanilla GD: ${statusLabel(vanillaStatus, lang)} · Momentum GD: ${statusLabel(momentumStatus, lang)} (f = ${formatLoss(momentumInfo.loss)})`;
    } else {
      probeCore = `${mode === "momentum" ? "Momentum GD" : "Vanilla GD"} status: ${statusLabel(primaryStatus, lang)} · β = ${beta.toFixed(2)} · λmax = ${(2 / etaCrit).toFixed(2)}`;
    }
  } else {
    if (mode === "both") {
      probeCore = `标准 GD：${statusLabel(vanillaStatus, lang)} · 动量 GD：${statusLabel(momentumStatus, lang)}（f = ${formatLoss(momentumInfo.loss)}）`;
    } else {
      probeCore = `${mode === "momentum" ? "动量 GD" : "标准 GD"}状态：${statusLabel(primaryStatus, lang)} · β = ${beta.toFixed(2)} · λmax = ${(2 / etaCrit).toFixed(2)}`;
    }
  }
  const probeText = unstable ? `${warningText} · ${probeCore}` : probeCore;

  const readoutText = `k = ${step} · f = ${formatLoss(primaryInfo.loss)} · ‖∇f‖ = ${formatLoss(primaryInfo.gradNorm)} · ${statusLabel(primaryStatus, lang)} · η_crit = ${formatEta(etaCrit)}`;

  const modes: Array<{ id: GdDisplayMode; zh: string; en: string }> = [
    { id: "both", zh: "对比", en: "Compare" },
    { id: "vanilla", zh: "标准 GD", en: "Vanilla" },
    { id: "momentum", zh: "动量 GD", en: "Momentum" },
  ];

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "二维等高线梯度下降：学习率、动量与病态曲率",
        en: "2D Contour Gradient Descent: Learning Rate, Momentum & Curvature",
      }}
      stageHeight={340}
      mobileStageHeight={300}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="学习率 η" en="Rate η" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${etaPct}%` } as CSSProperties}
              min={0}
              max={1}
              step={0.002}
              value={etaToSlider(eta, etaMax)}
              onChange={(e) => updateEta(e.target.value)}
              {...uiLabel("调节学习率 η（对数刻度）", "Adjust learning rate η (log scale)")}
            />
            <span className={styles.sliderVal}>{formatEta(eta)}</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="动量 β" en="Momentum β" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${betaPct}%` } as CSSProperties}
              min={0}
              max={0.95}
              step={0.01}
              value={beta}
              onChange={(e) => updateBeta(e.target.value)}
              {...uiLabel("调节动量系数 β", "Adjust momentum coefficient β")}
            />
            <span className={styles.sliderVal}>{beta.toFixed(2)}</span>
          </label>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("损失函数预设", "Loss presets")}>
            {GD_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.btn}
                aria-pressed={presetId === p.id}
                onClick={() => applyPreset(p.id)}
              >
                <UiText zh={p.zh} en={p.en} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup} role="group" {...uiLabel("显示轨迹", "Display traces")}>
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                className={styles.btn}
                aria-pressed={mode === m.id}
                onClick={() => changeMode(m.id)}
              >
                <UiText zh={m.zh} en={m.en} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              aria-pressed={playing}
              onClick={togglePlay}
            >
              {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放" en="Play" />}
            </button>
            <button type="button" className={styles.btn} onClick={stepOnce}>
              <UiText zh="单步 +1" en="Step +1" />
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={() => applyPreset(presetId)}
            >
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
        className={`${styles.canvas} ${styles.canvasInteractive}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => endDrag()}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "梯度下降等高线交互画布，点击或拖动改变起点，方向键微调，空格键播放或暂停，R 键重置",
          "Gradient descent contour canvas; click or drag to move the start point, arrow keys nudge, Space plays or pauses, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
