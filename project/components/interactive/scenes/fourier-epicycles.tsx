"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecayValue,
  prefersReducedMotion,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
  type InteractivePalette,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  FOURIER_MAX_HARMONICS,
  FOURIER_MIN_HARMONICS,
  FOURIER_PRESETS,
  fourierEpicycleChain,
  fourierPartialSum,
  fourierStats,
  fourierTarget,
  getFourierPreset,
  wrapFourierAngle,
  type FourierWaveformId,
} from "./pro-math-models";
import styles from "../interactive.module.css";

const TWO_PI = Math.PI * 2;
const WAVE_Y_MAX = 1.5;
const LEGEND_H = 28;
const X_LABEL_H = 20;
const PHASE_SPEED = 0.85; // rad / s
const STEP_SMALL = Math.PI / 12;
const STEP_LARGE = Math.PI / 4;

interface WaveRect {
  x: number;
  y: number;
  w: number;
  h: number;
  cy: number;
  scale: number;
}

interface FourierLayout {
  stacked: boolean;
  cy: number;
  epi: { cx: number; cy: number; scale: number; fitRadius: number };
  wave: WaveRect;
  guideTargetX: number;
}

function computeFourierLayout(
  w: number,
  h: number,
  maxExtent: number,
  scaleOverride?: number,
): FourierLayout {
  const stacked = w < 600;
  const contentY = LEGEND_H;
  const contentH = Math.max(80, h - contentY - X_LABEL_H);
  const cy = contentY + contentH / 2;

  if (!stacked) {
    const leftW = Math.round(w * 0.42);
    const rightX = leftW + 10;
    const fitRadius = Math.max(24, Math.min(leftW - 12, contentH) * 0.43);
    const epiFit = fitRadius / Math.max(0.5, maxExtent);
    const waveMaxScale = (contentH * 0.47) / WAVE_Y_MAX;
    const scale = Math.max(8, scaleOverride ?? Math.min(epiFit, waveMaxScale));
    const plotLeft = rightX + 32;
    const plotRight = w - 12;
    const wave: WaveRect = {
      x: plotLeft,
      y: cy - WAVE_Y_MAX * scale,
      w: Math.max(60, plotRight - plotLeft),
      h: 2 * WAVE_Y_MAX * scale,
      cy,
      scale,
    };
    return {
      stacked: false,
      cy,
      epi: { cx: leftW / 2, cy, scale, fitRadius },
      wave,
      guideTargetX: wave.x + wave.w,
    };
  }

  const topH = Math.round(contentH * 0.45);
  const waveH = contentH - topH;
  const epiCy = contentY + topH / 2;
  const fitRadius = Math.max(24, Math.min(w / 2 - 18, topH / 2 - 6) * 0.92);
  const epiScale = Math.max(8, scaleOverride ?? fitRadius / Math.max(0.5, maxExtent));
  const waveCy = contentY + topH + waveH / 2;
  const waveScale = Math.max(8, (waveH / 2 - 6) / WAVE_Y_MAX);
  const plotLeft = 38;
  const plotRight = w - 12;
  const wave: WaveRect = {
    x: plotLeft,
    y: waveCy - WAVE_Y_MAX * waveScale,
    w: Math.max(60, plotRight - plotLeft),
    h: 2 * WAVE_Y_MAX * waveScale,
    cy: waveCy,
    scale: waveScale,
  };
  return {
    stacked: true,
    cy: epiCy,
    epi: { cx: w / 2, cy: epiCy, scale: epiScale, fitRadius },
    wave,
    guideTargetX: w - 10,
  };
}

/** Largest distance from the origin reached by any epicycle joint over one full turn. */
function chainMaxExtent(id: FourierWaveformId, harmonics: number): number {
  let ext = Math.abs(fourierEpicycleChain(id, harmonics, 0).dc);
  const samples = 72;
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * TWO_PI;
    const chain = fourierEpicycleChain(id, harmonics, t);
    for (const epi of chain.epicycles) {
      ext = Math.max(ext, Math.hypot(epi.x, epi.y));
    }
    ext = Math.max(ext, Math.hypot(chain.tipX, chain.tipY));
  }
  return Math.max(0.5, ext);
}

function wrapPhase(theta: number): number {
  const wrapped = theta % TWO_PI;
  return wrapped < 0 ? wrapped + TWO_PI : wrapped;
}

function formatSigned(v: number, digits = 3): string {
  if (Math.abs(v) < 0.5 * Math.pow(10, -digits)) return (0).toFixed(digits);
  return v.toFixed(digits);
}

function waveXToTheta(x: number): number {
  // θ ∈ [0, 2π) displayed on x ∈ [−π, π); negative x maps to θ = x + 2π.
  return x < 0 ? x + TWO_PI : x;
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ux: number,
  uy: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * size - uy * size * 0.5, y - uy * size + ux * size * 0.5);
  ctx.lineTo(x - ux * size + uy * size * 0.5, y - uy * size - ux * size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function FourierEpicyclesScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const initialPreset = getFourierPreset("square");
  const [presetId, setPresetId] = useState<FourierWaveformId>(initialPreset.id);
  const [harmonics, setHarmonics] = useState(initialPreset.defaultHarmonics);
  const [theta, setTheta] = useState(initialPreset.defaultPhase);
  const [playing, setPlaying] = useState(false);

  const stateRef = useRef({
    presetId: initialPreset.id as FourierWaveformId,
    harmonics: initialPreset.defaultHarmonics,
    theta: initialPreset.defaultPhase,
    playing: false,
    dragging: null as null | "wave" | "epi",
    dragLastX: 0,
    lastUiSync: 0,
    scaleDisp: 0,
    hasScale: false,
    maxExtent: chainMaxExtent(initialPreset.id, initialPreset.defaultHarmonics),
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
      let moving = false;

      if (st.playing && !st.dragging && !reducedMotion) {
        st.theta = wrapPhase(st.theta + rawDt * PHASE_SPEED);
        moving = true;
        const now = performance.now();
        if (now - st.lastUiSync > 80) {
          st.lastUiSync = now;
          setTheta(st.theta);
        }
      }

      const waveId = st.presetId;
      const n = st.harmonics;
      const thetaNow = st.theta;
      const chain = fourierEpicycleChain(waveId, n, thetaNow);

      // Scale smoothly follows the largest epicycle reach for the current N.
      const targetScale = computeFourierLayout(w, h, st.maxExtent, undefined);
      const targetEpiScale = targetScale.epi.scale;
      if (!st.hasScale) {
        st.scaleDisp = targetEpiScale;
        st.hasScale = true;
      } else {
        const res = expDecayValue(st.scaleDisp, targetEpiScale, rawDt, 12, 2e-3);
        st.scaleDisp = res.value;
        if (res.moving) moving = true;
      }
      const layout = computeFourierLayout(w, h, st.maxExtent, st.scaleDisp);
      const { epi, wave } = layout;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const smallFont = "600 11.5px system-ui, -apple-system, sans-serif";
      const axisFont = "11.5px system-ui, -apple-system, sans-serif";

      // ---------- Legend ----------
      ctx.save();
      ctx.font = smallFont;
      ctx.textBaseline = "middle";
      const legendY = 15;
      let lx = 12;
      // Target (dashed)
      ctx.strokeStyle = P.muted;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(lx, legendY);
      ctx.lineTo(lx + 20, legendY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = P.muted;
      const targetLabel = curLang === "en" ? "Target f(x)" : "目标 f(x)";
      ctx.fillText(targetLabel, lx + 25, legendY + 0.5);
      lx += 25 + ctx.measureText(targetLabel).width + 14;
      // Partial sum (solid)
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(lx, legendY);
      ctx.lineTo(lx + 20, legendY);
      ctx.stroke();
      ctx.fillStyle = P.accentInk;
      const sumLabel = curLang === "en" ? `S_N(x), N = ${n}` : `部分和 S_N(x)，N = ${n}`;
      ctx.fillText(sumLabel, lx + 25, legendY + 0.5);
      lx += 25 + ctx.measureText(sumLabel).width + 14;
      // Remaining space: harmonic hint
      if (lx + 96 < w) {
        ctx.fillStyle = P.faint;
        ctx.fillText(curLang === "en" ? "circle radius = |c_k|" : "圆半径 = |c_k|", lx, legendY + 0.5);
      }
      ctx.restore();

      // ---------- Epicycle panel ----------
      const toEpi = (re: number, im: number): [number, number] => [
        epi.cx - im * epi.scale,
        epi.cy - re * epi.scale,
      ];

      // Axes (real vertical, imaginary horizontal)
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(epi.cx - Math.min(epi.cx - 8, epi.fitRadius + 8), epi.cy);
      ctx.lineTo(epi.cx + Math.min(w - epi.cx - 8, epi.fitRadius + 8), epi.cy);
      ctx.moveTo(epi.cx, epi.cy - Math.min(epi.cy - LEGEND_H - 2, epi.fitRadius + 4));
      ctx.lineTo(epi.cx, epi.cy + Math.min(h - epi.cy - 6, epi.fitRadius + 4));
      ctx.stroke();

      // Real-axis tick marks at ±1
      ctx.strokeStyle = P.lineStrong;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (const tick of [-1, 1]) {
        const [, ty] = toEpi(tick, 0);
        if (ty > LEGEND_H + 4 && ty < h - 4) {
          ctx.moveTo(epi.cx - 4, ty);
          ctx.lineTo(epi.cx + 4, ty);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = axisFont;
      ctx.fillStyle = P.faint;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      if (!layout.stacked) {
        ctx.fillText("+" + (curLang === "en" ? "amp" : "幅值"), epi.cx + 6, epi.cy - epi.scale);
        const [ticksY] = [epi.cy + epi.scale];
        if (ticksY < h - 10) ctx.fillText("−1", epi.cx + 6, ticksY);
      }
      ctx.restore();

      // Epicycle circles
      ctx.save();
      let prevPx = epi.cx;
      let prevPy = epi.cy;
      chain.epicycles.forEach((ep, idx) => {
        const r = ep.radius * epi.scale;
        if (r >= 0.45) {
          ctx.beginPath();
          ctx.arc(prevPx, prevPy, r, 0, TWO_PI);
          if (idx === 0) {
            ctx.fillStyle = P.accentSoft;
            ctx.globalAlpha = 0.42;
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = P.gold;
            ctx.lineWidth = 1.25;
          } else {
            ctx.strokeStyle = P.lineStrong;
            ctx.lineWidth = 1;
            ctx.globalAlpha = idx < 4 ? 0.9 : 0.6;
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const [nx, ny] = toEpi(ep.x, ep.y);
        // Spoke inside the circle
        ctx.strokeStyle = idx === 0 ? P.blue : P.ink;
        ctx.globalAlpha = idx === 0 ? 0.85 : idx < 6 ? 0.55 : 0.32;
        ctx.lineWidth = idx === 0 ? 1.5 : 1.05;
        ctx.beginPath();
        ctx.moveTo(prevPx, prevPy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.globalAlpha = 1;
        prevPx = nx;
        prevPy = ny;
      });
      // Joint dots
      chain.epicycles.forEach((ep, idx) => {
        if (idx === chain.epicycles.length - 1) return;
        const [jx, jy] = toEpi(ep.x, ep.y);
        ctx.beginPath();
        ctx.arc(jx, jy, 1.7, 0, TWO_PI);
        ctx.fillStyle = P.muted;
        ctx.globalAlpha = 0.75;
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      ctx.restore();

      // Origin marker
      ctx.save();
      ctx.beginPath();
      ctx.arc(epi.cx, epi.cy, 2.4, 0, TWO_PI);
      ctx.fillStyle = P.muted;
      ctx.fill();
      ctx.restore();

      // Tip vector: origin → tip (thin) and tip marker
      const [tipPx, tipPy] = toEpi(chain.tipX, chain.tipY);
      ctx.save();
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(epi.cx, epi.cy);
      ctx.lineTo(tipPx, tipPy);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(tipPx, tipPy, 5.2, 0, TWO_PI);
      ctx.fillStyle = P.accent;
      ctx.fill();
      ctx.strokeStyle = P.pageSheet;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // ---------- Waveform panel ----------
      const sx = (x: number): number => wave.x + ((x + Math.PI) / TWO_PI) * wave.w;
      const sy = (y: number): number => wave.cy - y * wave.scale;

      // Plot frame + grid
      ctx.save();
      ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.022)" : "rgba(20,34,56,0.025)";
      ctx.fillRect(wave.x - 28, wave.y, wave.w + 28, wave.h);
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const gx of [-Math.PI / 2, 0, Math.PI / 2]) {
        const px = sx(gx);
        ctx.moveTo(px, wave.y);
        ctx.lineTo(px, wave.y + wave.h);
      }
      for (const gy of [-1, 1]) {
        if (Math.abs(gy) <= WAVE_Y_MAX) {
          const py = sy(gy);
          ctx.moveTo(wave.x, py);
          ctx.lineTo(wave.x + wave.w, py);
        }
      }
      ctx.stroke();
      // Zero axis
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(wave.x, wave.cy);
      ctx.lineTo(wave.x + wave.w, wave.cy);
      ctx.stroke();
      ctx.restore();

      // Axis labels
      ctx.save();
      ctx.font = axisFont;
      ctx.fillStyle = P.faint;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const showHalf = wave.w >= 300;
      const xLabels: Array<{ x: number; text: string }> = showHalf
        ? [
            { x: -Math.PI, text: "−π" },
            { x: -Math.PI / 2, text: "−π/2" },
            { x: 0, text: "0" },
            { x: Math.PI / 2, text: "π/2" },
            { x: Math.PI, text: "π" },
          ]
        : [
            { x: -Math.PI, text: "−π" },
            { x: 0, text: "0" },
            { x: Math.PI, text: "π" },
          ];
      for (const item of xLabels) {
        const px = clamp(sx(item.x), wave.x + 8, wave.x + wave.w - 8);
        ctx.fillText(item.text, px, wave.y + wave.h + 4);
      }
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const gy of [-1, 0, 1]) {
        const py = sy(gy);
        if (py > wave.y - 2 && py < wave.y + wave.h + 2) {
          ctx.fillText(gy === 0 ? "0" : gy > 0 ? "+1" : "−1", wave.x - 5, py);
        }
      }
      ctx.restore();

      // Clip to plot horizontally for the curves
      ctx.save();
      ctx.beginPath();
      ctx.rect(wave.x - 0.5, wave.y - 6, wave.w + 1, wave.h + 12);
      ctx.clip();

      // Target waveform (dashed, breaking across jump discontinuities)
      const stepPx = 2;
      ctx.save();
      ctx.strokeStyle = P.muted;
      ctx.globalAlpha = 0.68;
      ctx.lineWidth = 1.45;
      ctx.setLineDash([5, 4]);
      ctx.lineJoin = "round";
      ctx.beginPath();
      let prevY = 0;
      let hasPrev = false;
      const samples = Math.max(80, Math.ceil(wave.w / stepPx));
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = -Math.PI + u * Math.PI * 2;
        const y = fourierTarget(waveId, x);
        const px = sx(x);
        const py = sy(y);
        const isJump = hasPrev && Math.abs(y - prevY) > 0.55;
        if (!hasPrev || isJump) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
        prevY = y;
        hasPrev = true;
      }
      ctx.stroke();
      ctx.restore();

      // Partial sum S_N(x)
      ctx.save();
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      const sumSamples = Math.max(160, Math.ceil(wave.w / 1.5));
      for (let i = 0; i <= sumSamples; i++) {
        const u = i / sumSamples;
        const x = -Math.PI + u * Math.PI * 2;
        const y = fourierPartialSum(waveId, n, x);
        const px = sx(x);
        const py = sy(clamp(y, -WAVE_Y_MAX - 0.2, WAVE_Y_MAX + 0.2));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Current sample marker on the waveform
      const thetaX = wrapFourierAngle(thetaNow);
      const thetaY = chain.tipX;
      const markX = sx(thetaX);
      const markY = sy(clamp(thetaY, -WAVE_Y_MAX, WAVE_Y_MAX));
      ctx.save();
      ctx.strokeStyle = P.gold;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(markX, wave.y);
      ctx.lineTo(markX, wave.y + wave.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // Horizontal guide inside stacked waveform (from y-axis to the sample dot)
      if (layout.stacked) {
        ctx.strokeStyle = P.accent;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(wave.x, markY);
        ctx.lineTo(markX, markY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(markX, markY, 4.8, 0, TWO_PI);
      ctx.fillStyle = P.accent;
      ctx.fill();
      ctx.strokeStyle = P.pageSheet;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();

      ctx.restore(); // end clip

      // ---------- Horizontal guide: epicycle tip → waveform sample ----------
      ctx.save();
      ctx.strokeStyle = P.accent;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.15;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tipPx, tipPy);
      if (layout.stacked) {
        ctx.lineTo(layout.guideTargetX - 3, tipPy);
      } else {
        // Same vertical scale & center as the waveform: connect straight to the sample dot.
        ctx.lineTo(markX - 5, tipPy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.9;
      if (layout.stacked) {
        drawArrowHead(ctx, layout.guideTargetX, tipPy, 1, 0, 6, P.accent);
      }
      ctx.restore();

      // Value tag next to the epicycle tip (e.g. S_N(θ) = +0.948)
      ctx.save();
      ctx.font = smallFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const tagText = `S_N(θ) = ${formatSigned(thetaY)}`;
      const tagW = ctx.measureText(tagText).width;
      const tagOnTop = tipPy - epi.cy < 0;
      const tagY = clamp(tipPy + (tagOnTop ? -9 : 9), LEGEND_H + 12, h - 14);
      const tagX = clamp(tipPx, tagW / 2 + 8, w - tagW / 2 - 8);
      if (!layout.stacked || tagOnTop) {
        ctx.fillStyle = P.surface;
        ctx.globalAlpha = 0.86;
        ctx.fillRect(tagX - tagW / 2 - 4, tagY - 11, tagW + 8, 14);
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.accentInk;
        ctx.fillText(tagText, tagX, tagY - 0.5 + 0.7);
      }
      ctx.restore();

      // Stacked divider hint between epicycle and waveform panels
      if (layout.stacked) {
        ctx.save();
        ctx.strokeStyle = P.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(12, wave.y - 4);
        ctx.lineTo(w - 12, wave.y - 4);
        ctx.stroke();
        ctx.restore();
      }

      // Paused hint when idle at initial state (desktop only)
      if (!layout.stacked && !st.playing && !reducedMotion) {
        drawPlayHint(ctx, P, w, h, curLang);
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

  const stats = useMemo(() => fourierStats(presetId, harmonics), [presetId, harmonics]);

  const applyPreset = (id: FourierWaveformId) => {
    const meta = getFourierPreset(id);
    const st = stateRef.current;
    st.presetId = id;
    st.harmonics = meta.defaultHarmonics;
    st.theta = meta.defaultPhase;
    st.playing = false;
    st.maxExtent = chainMaxExtent(id, meta.defaultHarmonics);
    st.lastUiSync = 0;
    setPresetId(id);
    setHarmonics(meta.defaultHarmonics);
    setTheta(meta.defaultPhase);
    setPlaying(false);
    loopRef.current?.kick();
  };

  const updateHarmonics = (value: number) => {
    const next = clamp(Math.round(value), FOURIER_MIN_HARMONICS, FOURIER_MAX_HARMONICS);
    const st = stateRef.current;
    st.harmonics = next;
    st.maxExtent = chainMaxExtent(st.presetId, next);
    setHarmonics(next);
    loopRef.current?.kick();
  };

  const setPhase = (next: number, fromLoop = false) => {
    const st = stateRef.current;
    // Clamp (not wrap) so the phase scrubber can be dragged all the way to 2π.
    const clamped = clamp(next, 0, TWO_PI);
    st.theta = clamped;
    if (!fromLoop) {
      setTheta(clamped);
      loopRef.current?.kick();
    }
  };

  const togglePlay = () => {
    const st = stateRef.current;
    if (prefersReducedMotion()) {
      // Reduced motion: step one phase increment instead of animating continuously.
      st.playing = false;
      setPlaying(false);
      setPhase(st.theta + STEP_SMALL);
      return;
    }
    if (st.playing) {
      st.playing = false;
      setPlaying(false);
      st.theta = wrapPhase(st.theta);
      setTheta(st.theta);
    } else {
      st.playing = true;
      st.lastUiSync = 0;
      setPlaying(true);
    }
    loopRef.current?.kick();
  };

  const nudgePhase = (delta: number) => {
    const st = stateRef.current;
    st.playing = false;
    setPlaying(false);
    setPhase(st.theta + delta);
  };

  const resetCurrent = () => {
    const meta = getFourierPreset(stateRef.current.presetId);
    const st = stateRef.current;
    st.harmonics = meta.defaultHarmonics;
    st.theta = meta.defaultPhase;
    st.playing = false;
    st.maxExtent = chainMaxExtent(meta.id, meta.defaultHarmonics);
    st.lastUiSync = 0;
    setHarmonics(meta.defaultHarmonics);
    setTheta(meta.defaultPhase);
    setPlaying(false);
    loopRef.current?.kick();
  };

  const clientToCanvas = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { px: clientX - rect.left, py: clientY - rect.top, w: rect.width, h: rect.height };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = clientToCanvas(e.clientX, e.clientY);
    if (!pt) return;
    const st = stateRef.current;
    const layout = computeFourierLayout(pt.w, pt.h, st.maxExtent, st.scaleDisp || undefined);
    const inWave =
      pt.px >= layout.wave.x - 4 &&
      pt.px <= layout.wave.x + layout.wave.w + 4 &&
      pt.py >= layout.wave.y - 6 &&
      pt.py <= layout.wave.y + layout.wave.h + 10;
    st.playing = false;
    setPlaying(false);
    st.dragging = inWave ? "wave" : "epi";
    st.dragLastX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (inWave) {
      const x = -Math.PI + clamp((pt.px - layout.wave.x) / layout.wave.w, 0, 1) * TWO_PI;
      setPhase(waveXToTheta(x));
    } else {
      loopRef.current?.kick();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    if (st.dragging === "wave") {
      const pt = clientToCanvas(e.clientX, e.clientY);
      if (!pt) return;
      const layout = computeFourierLayout(pt.w, pt.h, st.maxExtent, st.scaleDisp || undefined);
      const x = -Math.PI + clamp((pt.px - layout.wave.x) / layout.wave.w, 0, 1) * TWO_PI;
      setPhase(waveXToTheta(x));
    } else {
      const dx = e.clientX - st.dragLastX;
      st.dragLastX = e.clientX;
      setPhase(st.theta + dx * 0.012);
    }
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = null;
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetCurrent();
      return;
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      nudgePhase(-(e.shiftKey ? STEP_LARGE : STEP_SMALL));
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      nudgePhase(e.shiftKey ? STEP_LARGE : STEP_SMALL);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      updateHarmonics(stateRef.current.harmonics + 1);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      updateHarmonics(stateRef.current.harmonics - 1);
    }
  };

  const presetMeta = getFourierPreset(presetId);
  const phasePct = (theta / TWO_PI) * 100;
  const nPct = ((harmonics - FOURIER_MIN_HARMONICS) / (FOURIER_MAX_HARMONICS - FOURIER_MIN_HARMONICS)) * 100;

  const probeText =
    lang === "en"
      ? presetMeta.hasJump
        ? `Gibbs phenomenon: the partial sum peaks at ${stats.peak.toFixed(3)} (${(stats.gibbsFractionOfJump * 100).toFixed(1)}% of the jump height), and the overshoot persists as N grows.`
        : "Triangle wave has 1/k² coefficients: the partial sum converges uniformly with no Gibbs overshoot (peak never exceeds 1)."
      : presetMeta.hasJump
        ? `Gibbs 现象：部分和峰值冲到 ${stats.peak.toFixed(3)}（约为跳变高度的 ${(stats.gibbsFractionOfJump * 100).toFixed(1)}%），N 增大时过冲不会消失。`
        : "三角波系数按 1/k² 衰减：部分和一致收敛，不出现 Gibbs 过冲（峰值不超过 1）。";

  const readoutText = `N = ${harmonics} · θ = ${theta.toFixed(2)} rad · S_N(θ) = ${formatSigned(fourierPartialSum(presetId, harmonics, theta))} · L2 = ${stats.l2Error.toFixed(3)} · ${lang === "en" ? "overshoot" : "过冲"} +${stats.gibbsOvershoot.toFixed(3)}`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "傅里叶级数与旋转圆（本轮）逼近：谐波数与 Gibbs 过冲",
        en: "Fourier Series & Epicycles: Harmonics and Gibbs Overshoot",
      }}
      stageHeight={360}
      mobileStageHeight={340}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="谐波数 N" en="Harmonics N" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${nPct}%` } as CSSProperties}
              min={FOURIER_MIN_HARMONICS}
              max={FOURIER_MAX_HARMONICS}
              step={1}
              value={harmonics}
              onChange={(e) => updateHarmonics(Number(e.target.value))}
              {...uiLabel("调节傅里叶级数的谐波项数 N", "Adjust the number of Fourier harmonics N")}
            />
            <span className={styles.sliderVal}>{harmonics}</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="相位 θ" en="Phase θ" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${phasePct}%` } as CSSProperties}
              min={0}
              max={TWO_PI}
              step={0.005}
              value={theta}
              onChange={(e) => {
                stateRef.current.playing = false;
                setPlaying(false);
                setPhase(Number(e.target.value));
              }}
              {...uiLabel("拖动相位 θ（0 到 2π）", "Scrub phase θ (0 to 2π)")}
            />
            <span className={styles.sliderVal}>{theta.toFixed(2)}</span>
          </label>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("目标波形预设", "Waveform presets")}>
            {FOURIER_PRESETS.map((p) => (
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
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              aria-pressed={playing}
              onClick={togglePlay}
            >
              {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放" en="Play" />}
            </button>
            <button
              type="button"
              className={styles.btn}
              disabled={theta <= 1e-9}
              onClick={() => nudgePhase(-STEP_SMALL)}
              {...uiLabel("相位后退 π/12", "Step phase back by π/12")}
            >
              <UiText zh="−π/12" en="−π/12" />
            </button>
            <button
              type="button"
              className={styles.btn}
              onClick={() => nudgePhase(STEP_SMALL)}
              {...uiLabel("相位前进 π/12", "Step phase forward by π/12")}
            >
              <UiText zh="+π/12" en="+π/12" />
            </button>
            <button type="button" className={styles.btn} onClick={resetCurrent}>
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
          "傅里叶级数旋转圆交互画布。在右侧波形上点击或拖动可定位相位，在左侧旋转圆区域左右拖动可旋转相位；方向键微调相位，上下方向键调节谐波数 N，空格键播放或暂停，R 键重置",
          "Fourier epicycles canvas. Click or drag on the waveform to scrub phase, drag horizontally on the epicycle area to rotate phase; arrow keys nudge phase, Up/Down change harmonic count N, Space plays or pauses, R resets",
        )}
      />
    </InteractiveFrame>
  );
}

function drawPlayHint(
  ctx: CanvasRenderingContext2D,
  P: InteractivePalette,
  w: number,
  h: number,
  lang: "zh" | "en",
) {
  const text = lang === "en" ? "Space: play / pause · ←/→: phase" : "空格：播放/暂停 · ←/→：相位";
  ctx.save();
  ctx.font = "500 11.5px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillStyle = P.faint;
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, w - 12, h - 5);
  ctx.restore();
}
