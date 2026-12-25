"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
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
import { evalShm, normalizeAngle } from "./scene-math";
import styles from "../interactive.module.css";

const DEFAULT_PHI_DEG = -45; // Matches Ex 6.5 (x0 > 0, v0 > 0 -> Quadrant IV)
const OMEGA = 2.0; // rad/s (T = pi s)
const AMP = 1.0;

export function ShmPhasorScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [phiDeg, setPhiDeg] = useState(DEFAULT_PHI_DEG);
  const [timeT, setTimeT] = useState(0);
  const [playing, setPlaying] = useState(false);

  const stateRef = useRef({
    phiTargetRad: (DEFAULT_PHI_DEG * Math.PI) / 180,
    phiDispRad: (DEFAULT_PHI_DEG * Math.PI) / 180,
    timeT: 0,
    playing: false,
    dragging: false,
    lastUiSync: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({
      ctx,
      width: w,
      height: h,
      dt,
      rawDt,
      palette: P,
      lang: curLang,
      reducedMotion,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      let moving = false;

      if (expDecay(st, "phiDispRad", st.phiTargetRad, dt, 18)) moving = true;

      if (st.playing) {
        const speed = reducedMotion ? 0.55 : 0.9;
        st.timeT = (st.timeT + rawDt * speed) % (Math.PI * 2);
        moving = true;
        const now = performance.now();
        if (now - st.lastUiSync > 90) {
          st.lastUiSync = now;
          setTimeT(st.timeT);
        }
      }

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const stacked = w < 520;
      const leftW = stacked ? w : Math.floor(w * 0.44);
      const leftH = stacked ? Math.floor(h * 0.52) : h;
      const rightX = stacked ? 0 : leftW + 10;
      const rightY = stacked ? leftH + 8 : 0;
      const rightW = stacked ? w : w - rightX;
      const rightH = stacked ? h - rightY : h;

      const phase = st.phiDispRad + OMEGA * st.timeT;
      const cosP = Math.cos(phase);
      const sinP = Math.sin(phase);

      // ---- Left panel: Rotating phasor circle (matches lecture Fig. 06-rotating-vector-basic) ----
      {
        const cx = leftW / 2;
        const cy = leftH / 2 + 6;
        const R = Math.max(46, Math.min(leftW * 0.36, leftH * 0.35));

        // Axes
        ctx.save();
        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - R - 20, cy);
        ctx.lineTo(cx + R + 22, cy);
        ctx.moveTo(cx, cy - R - 16);
        ctx.lineTo(cx, cy + R + 16);
        ctx.stroke();

        // Circle
        ctx.strokeStyle = P.rule;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();

        // Initial phase ghost ray
        const ix = cx + R * Math.cos(st.phiDispRad);
        const iy = cy - R * Math.sin(st.phiDispRad);
        ctx.strokeStyle = P.faint;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ix, iy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Active phasor tip (CCW angle from +x)
        const tipX = cx + R * cosP;
        const tipY = cy - R * sinP;

        // Angle arc (normalized to (-pi, pi] so multi-period rotation never draws a full circle)
        const arcPhase = normalizeAngle(phase);
        if (Math.abs(arcPhase) > 1e-4) {
          ctx.strokeStyle = P.gold;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.min(26, R * 0.35), 0, -arcPhase, arcPhase > 0);
          ctx.stroke();
        }

        // Projection drop line to x-axis
        ctx.strokeStyle = P.blue;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Highlighted x displacement on x-axis
        ctx.strokeStyle = P.accent;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tipX, cy);
        ctx.stroke();

        // Phasor arrow
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Tip handle
        ctx.beginPath();
        ctx.arc(tipX, tipY, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = P.accent;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Projection dot on x-axis
        ctx.beginPath();
        ctx.arc(tipX, cy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = P.blue;
        ctx.fill();

        // Labels
        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          curLang === "en" ? "Rotating Phasor (CCW ω)" : "旋转矢量（逆时针 ω）",
          14,
          19,
        );
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.fillText("+x", cx + R + 6, cy - 5);
        ctx.fillText("+A", cx + R - 6, cy + 14);
        ctx.fillText("-A", cx - R - 12, cy + 14);
        ctx.restore();
      }

      // ---- Right panel: x(t) = A cos(ωt + φ₀) curve ----
      {
        const padL = 36;
        const padR = 16;
        const padT = 28;
        const padB = 26;
        const pw = Math.max(40, rightW - padL - padR);
        const ph = Math.max(40, rightH - padT - padB);
        const x0 = rightX + padL;
        const y0 = rightY + padT;
        const tMax = Math.PI * 2; // 2 full periods (T = pi)
        const X = (t: number) => x0 + (t / tMax) * pw;
        const Y = (val: number) => y0 + ((1.28 - val) / 2.56) * ph;

        ctx.save();
        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x0, Y(0));
        ctx.lineTo(x0 + pw, Y(0));
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + ph);
        ctx.stroke();

        // Period ticks T, 2T
        ctx.strokeStyle = P.rule;
        ctx.setLineDash([3, 3]);
        for (const mult of [0.5, 1, 1.5, 2]) {
          const tx = X(mult * Math.PI);
          ctx.beginPath();
          ctx.moveTo(tx, y0);
          ctx.lineTo(tx, y0 + ph);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Cosine wave x(t)
        ctx.strokeStyle = P.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const t = (tMax * i) / 140;
          const xv = AMP * Math.cos(OMEGA * t + st.phiDispRad);
          const px = X(t);
          const py = Y(xv);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Current time marker
        const curX = X(st.timeT);
        const curVal = AMP * Math.cos(OMEGA * st.timeT + st.phiDispRad);
        const curY = Y(curVal);

        ctx.strokeStyle = P.accent;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(curX, Y(0));
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(curX, curY, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = P.accent;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.ink;
        ctx.fillText("x(t) = A cos(ωt + φ₀)", x0, rightY + 19);
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.fillText("+A", x0 - 24, Y(1) + 4);
        ctx.fillText("-A", x0 - 24, Y(-1) + 4);
        ctx.fillText("T", X(Math.PI) - 4, y0 + ph + 15);
        ctx.fillText("2T", X(Math.PI * 2) - 8, y0 + ph + 15);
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

  const updatePhiDeg = (deg: number) => {
    const clamped = clamp(Math.round(deg), -180, 180);
    setPhiDeg(clamped);
    stateRef.current.phiTargetRad = (clamped * Math.PI) / 180;
    loopRef.current?.kick();
  };

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    stateRef.current.playing = next;
    if (!next) {
      setTimeT(stateRef.current.timeT);
    }
    loopRef.current?.kick();
  };

  const resetAll = () => {
    setPlaying(false);
    setTimeT(0);
    setPhiDeg(DEFAULT_PHI_DEG);
    stateRef.current.playing = false;
    stateRef.current.timeT = 0;
    stateRef.current.phiTargetRad = (DEFAULT_PHI_DEG * Math.PI) / 180;
    loopRef.current?.kick();
  };

  const getPhasorCircleMetrics = (rect: DOMRect) => {
    const stacked = rect.width < 520;
    const leftW = stacked ? rect.width : Math.floor(rect.width * 0.44);
    const leftH = stacked ? Math.floor(rect.height * 0.52) : rect.height;
    const cx = leftW / 2;
    const cy = leftH / 2 + 6;
    const R = Math.max(46, Math.min(leftW * 0.36, leftH * 0.35));
    return { leftW, leftH, cx, cy, R };
  };

  const isInsidePhasorHotZone = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    const { leftW, leftH, cx, cy, R } = getPhasorCircleMetrics(rect);
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    if (px < 0 || px > leftW || py < 0 || py > leftH) return false;
    return Math.hypot(px - cx, py - cy) <= R + 24;
  };

  const dragToPhasorAngle = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { cx, cy } = getPhasorCircleMetrics(rect);
    const dx = clientX - rect.left - cx;
    const dy = -(clientY - rect.top - cy);
    if (Math.hypot(dx, dy) < 8) return;
    const angle = Math.atan2(dy, dx);
    const newPhiRad = angle - OMEGA * stateRef.current.timeT;
    let deg = Math.round((newPhiRad * 180) / Math.PI);
    while (deg > 180) deg -= 360;
    while (deg <= -180) deg += 360;
    updatePhiDeg(deg);
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    stateRef.current.dragging = false;
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      updatePhiDeg(phiDeg - 15);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      updatePhiDeg(phiDeg + 15);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
    }
  };

  const snap = evalShm(AMP, OMEGA, (phiDeg * Math.PI) / 180, timeT);
  const quadNames = ["I", "II", "III", "IV"] as const;
  const pct = ((phiDeg + 180) / 360) * 100;
  const xNormRaw = snap.x / AMP;
  const vNormRaw = -Math.sin(snap.phaseRad);
  const xDisp = Math.abs(xNormRaw) < 0.005 ? 0 : xNormRaw;
  const vDisp = Math.abs(vNormRaw) < 0.005 ? 0 : vNormRaw;
  const vSign = vDisp > 0 ? "+" : "";

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "简谐振动与旋转矢量法",
        en: "Simple Harmonic Motion & Rotating Phasor",
      }}
      stageHeight={300}
      mobileStageHeight={380}
      headerControls={
        <label className={styles.sliderLabel}>
          <span>φ₀</span>
          <input
            type="range"
            className={styles.slider}
            style={{ "--pct": `${pct}%` } as CSSProperties}
            min={-180}
            max={180}
            step={5}
            value={phiDeg}
            onChange={(e) => updatePhiDeg(Number(e.target.value))}
            {...uiLabel("调节初相位 φ₀", "Adjust initial phase φ₀")}
          />
          <span className={styles.sliderVal}>{phiDeg}°</span>
        </label>
      }
      toolbar={
        <div className={styles.btnGroup}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            aria-pressed={playing}
            onClick={togglePlay}
          >
            {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放旋转" en="Play" />}
          </button>
          <button
            type="button"
            className={styles.btn}
            onClick={() => {
              const twoPi = Math.PI * 2;
              const rawNext = (stateRef.current.timeT + Math.PI / 8) % twoPi;
              const nextT = Math.abs(rawNext - twoPi) < 1e-9 || rawNext < 1e-9 ? 0 : rawNext;
              stateRef.current.timeT = nextT;
              setTimeT(nextT);
              loopRef.current?.kick();
            }}
          >
            <UiText zh="步进 +T/8" en="Step +T/8" />
          </button>
          <button
            type="button"
            className={styles.btn}
            onClick={() => {
              setTimeT(0);
              stateRef.current.timeT = 0;
              updatePhiDeg(-45);
            }}
          >
            <UiText zh="例 6.5 (φ₀=−45°)" en="Ex 6.5 (φ₀=−45°)" />
          </button>
          <button type="button" className={styles.btn} onClick={resetAll}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      probe={
        lang === "en"
          ? `Quadrant ${quadNames[snap.quadrant - 1]} · x = ${xDisp.toFixed(2)}A, v = ${vSign}${vDisp.toFixed(2)}Aω (drag phasor tip or Space to play)`
          : `第 ${quadNames[snap.quadrant - 1]} 象限 · x = ${xDisp.toFixed(2)}A，v = ${vSign}${vDisp.toFixed(2)}Aω（可拖矢量端点，空格键启停）`
      }
      readout={`φ₀ = ${phiDeg}° · t/T = ${(timeT / Math.PI).toFixed(2)}`}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasInteractive}`}
        onPointerDown={(e) => {
          if (!isInsidePhasorHotZone(e.clientX, e.clientY)) return;
          stateRef.current.dragging = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragToPhasorAngle(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (stateRef.current.dragging) dragToPhasorAngle(e.clientX, e.clientY);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => {
          stateRef.current.dragging = false;
        }}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "简谐振动与旋转矢量交互图，拖动矢量端点可改变初相，空格键播放或暂停",
          "Interactive SHM rotating phasor; drag tip to adjust phase, Space to play/pause",
        )}
      />
    </InteractiveFrame>
  );
}
