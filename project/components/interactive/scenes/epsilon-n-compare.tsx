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
import { alternatingSign, ex1Sequence, ex1ThresholdN } from "./scene-math";
import styles from "../interactive.module.css";

const MIN_EPS = 0.02;
const MAX_EPS = 0.32;
const DEFAULT_EPS = 0.08;
const MAX_N = 30;
const LIMIT = 1 / 3;

export function EpsilonNCompareScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [eps, setEps] = useState(DEFAULT_EPS);
  const [hoverN, setHoverN] = useState<number | null>(null);

  const stateRef = useRef({
    targetEps: DEFAULT_EPS,
    dispEps: DEFAULT_EPS,
    gateDisp: ex1ThresholdN(DEFAULT_EPS),
    hoverN: null as number | null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const N = ex1ThresholdN(st.targetEps);
      let moving = false;
      if (expDecay(st, "dispEps", st.targetEps, dt, 16)) moving = true;
      if (expDecay(st, "gateDisp", Math.min(MAX_N, N), dt, 12)) moving = true;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const stacked = w < 520;
      const gap = stacked ? 14 : 22;

      const leftBox = stacked
        ? { x: 0, y: 0, w, h: Math.floor(h * 0.58) }
        : { x: 0, y: 0, w: Math.floor(w * 0.62) - gap / 2, h };
      const rightBox = stacked
        ? { x: 0, y: leftBox.h + gap, w, h: h - leftBox.h - gap }
        : { x: leftBox.w + gap, y: 0, w: w - leftBox.w - gap, h };

      // ---- Left / Top panel: Ex. 1 converging sequence ----
      {
        const padL = 42;
        const padR = 14;
        const padT = 28;
        const padB = 28;
        const pw = Math.max(40, leftBox.w - padL - padR);
        const ph = Math.max(40, leftBox.h - padT - padB);
        const x0 = leftBox.x + padL;
        const y0 = leftBox.y + padT;
        const ymin = 0.04;
        const ymax = 0.72;
        const X = (n: number) => x0 + (n / MAX_N) * pw;
        const Y = (v: number) => y0 + ((ymax - v) / (ymax - ymin)) * ph;

        const yTop = Y(LIMIT + st.dispEps);
        const yBot = Y(LIMIT - st.dispEps);
        const yMid = Y(LIMIT);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, pw, ph);
        ctx.clip();

        // Epsilon band
        ctx.fillStyle = P.gold;
        ctx.globalAlpha = P.isDark ? 0.19 : 0.23;
        ctx.fillRect(x0, yTop, pw, yBot - yTop);

        // Band boundaries
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = P.accent;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x0, yTop);
        ctx.lineTo(x0 + pw, yTop);
        ctx.moveTo(x0, yBot);
        ctx.lineTo(x0 + pw, yBot);
        ctx.stroke();
        ctx.setLineDash([]);

        // Limit line y = 1/3
        ctx.strokeStyle = P.blue;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x0, yMid);
        ctx.lineTo(x0 + pw, yMid);
        ctx.stroke();

        // Threshold vertical line x = N
        const xGate = X(st.gateDisp);
        ctx.strokeStyle = P.danger;
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xGate, y0);
        ctx.lineTo(xGate, y0 + ph);
        ctx.stroke();

        // Sequence dots
        for (let n = 2; n <= MAX_N; n++) {
          const val = ex1Sequence(n);
          const px = X(n);
          const py = Y(val);
          const inside = Math.abs(val - LIMIT) < st.targetEps;
          const afterN = n > N;
          const isHover = st.hoverN === n;

          if (isHover) {
            ctx.globalAlpha = 0.35;
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, yMid);
            ctx.lineTo(px, py);
            ctx.stroke();
          }

          ctx.globalAlpha = isHover ? 1 : 0.92;
          ctx.beginPath();
          ctx.arc(px, py, isHover ? 5.8 : afterN ? 3.7 : 4.1, 0, Math.PI * 2);
          ctx.fillStyle = afterN ? P.accent : inside ? P.blue : P.danger;
          ctx.fill();
          ctx.strokeStyle = P.pageSheet;
          ctx.lineWidth = 1.35;
          ctx.stroke();
        }
        ctx.restore();

        // Axes & labels
        ctx.save();
        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + ph);
        ctx.lineTo(x0 + pw, y0 + ph);
        ctx.stroke();

        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          curLang === "en"
            ? "Ex.1: xₙ = (n²−n+2)/(3n²+2n−4) → 1/3"
            : "例 1：xₙ = (n²−n+2)/(3n²+2n−4) → 1/3",
          x0,
          leftBox.y + 17,
        );

        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.fillText("1/3", leftBox.x + 12, yMid + 4);
        ctx.fillText("n", x0 - 16, y0 + ph + 16);
        for (const tick of [5, 10, 15, 20, 25, 30]) {
          const tx = X(tick);
          ctx.fillText(String(tick), tx - 6, y0 + ph + 16);
        }

        ctx.fillStyle = P.danger;
        ctx.font = "600 11px ui-monospace, monospace";
        const gateText = N > MAX_N ? `N=${N}→` : `N=${N}`;
        const labelX = Math.min(x0 + pw - 48, X(st.gateDisp) + 5);
        ctx.fillText(gateText, labelX, y0 + 14);
        ctx.restore();
      }

      // Divider
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      if (stacked) {
        const dy = leftBox.h + gap / 2;
        ctx.moveTo(14, dy);
        ctx.lineTo(w - 14, dy);
      } else {
        const dx = leftBox.w + gap / 2;
        ctx.moveTo(dx, 14);
        ctx.lineTo(dx, h - 14);
      }
      ctx.stroke();
      ctx.restore();

      // ---- Right / Bottom panel: (-1)^n diverging contrast ----
      {
        const padL = 38;
        const padR = 14;
        const padT = 26;
        const padB = 22;
        const pw = Math.max(40, rightBox.w - padL - padR);
        const ph = Math.max(40, rightBox.h - padT - padB);
        const x0 = rightBox.x + padL;
        const y0 = rightBox.y + padT;
        const maxOsc = 14;
        const X = (n: number) => x0 + (n / maxOsc) * pw;
        const Y = (v: number) => y0 + ((1.35 - v) / 2.7) * ph;

        const yTop = Y(st.dispEps);
        const yBot = Y(-st.dispEps);

        ctx.save();
        ctx.fillStyle = P.gold;
        ctx.globalAlpha = P.isDark ? 0.18 : 0.22;
        ctx.fillRect(x0, yTop, pw, yBot - yTop);

        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = P.accent;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x0, yTop);
        ctx.lineTo(x0 + pw, yTop);
        ctx.moveTo(x0, yBot);
        ctx.lineTo(x0 + pw, yBot);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x0, Y(0));
        ctx.lineTo(x0 + pw, Y(0));
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + ph);
        ctx.stroke();

        for (let n = 1; n <= maxOsc; n++) {
          const val = alternatingSign(n);
          ctx.beginPath();
          ctx.arc(X(n), Y(val), 3.9, 0, Math.PI * 2);
          ctx.fillStyle = P.danger;
          ctx.fill();
          ctx.strokeStyle = P.pageSheet;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }

        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          curLang === "en" ? "Divergent contrast: (−1)ⁿ" : "发散对照：(−1)ⁿ（带外恒有无穷多项）",
          x0,
          rightBox.y + 17,
        );
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.fillText("+1", x0 - 24, Y(1) + 4);
        ctx.fillText("0", x0 - 18, Y(0) + 4);
        ctx.fillText("-1", x0 - 24, Y(-1) + 4);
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

  const updateEps = (next: number) => {
    const clamped = clamp(Number(next.toFixed(3)), MIN_EPS, MAX_EPS);
    setEps(clamped);
    stateRef.current.targetEps = clamped;
    loopRef.current?.kick();
  };

  const handlePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const stacked = rect.width < 520;
    const leftW = stacked ? rect.width : Math.floor(rect.width * 0.62) - 11;
    const leftH = stacked ? Math.floor(rect.height * 0.58) : rect.height;
    const padL = 42;
    const padR = 14;
    const pw = Math.max(40, leftW - padL - padR);

    if (x >= padL - 8 && x <= padL + pw + 8 && y >= 0 && y <= leftH) {
      const n = clamp(Math.round(((x - padL) / pw) * MAX_N), 2, MAX_N);
      if (stateRef.current.hoverN !== n) {
        stateRef.current.hoverN = n;
        setHoverN(n);
        loopRef.current?.kick();
      }
    } else if (stateRef.current.hoverN !== null) {
      stateRef.current.hoverN = null;
      setHoverN(null);
      loopRef.current?.kick();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      updateEps(eps - 0.01);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      updateEps(eps + 0.01);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      updateEps(DEFAULT_EPS);
    }
  };

  const pct = ((eps - MIN_EPS) / (MAX_EPS - MIN_EPS)) * 100;
  const gateN = ex1ThresholdN(eps);
  const probeVal = hoverN !== null ? ex1Sequence(hoverN) : null;
  const probeErr = probeVal !== null ? Math.abs(probeVal - LIMIT) : null;

  const probeText =
    hoverN !== null && probeVal !== null && probeErr !== null
      ? lang === "en"
        ? `n = ${hoverN}: xₙ = ${probeVal.toFixed(4)}, |xₙ − 1/3| = ${probeErr.toFixed(4)} ${probeErr < eps ? "< ε ✓" : "≥ ε"}`
        : `n = ${hoverN}：xₙ = ${probeVal.toFixed(4)}，|xₙ − 1/3| = ${probeErr.toFixed(4)} ${probeErr < eps ? "< ε ✓" : "≥ ε"}`
      : lang === "en"
        ? "Hover or tap a point in the first plot to inspect |xₙ − 1/3|. Arrow keys adjust ε."
        : "悬停或点按第一幅图中的点，查看误差 |xₙ − 1/3|。用方向键微调 ε。";

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "例 1 收敛带 vs (−1)ⁿ 发散对照",
        en: "Ex. 1 ε–N Band vs (−1)ⁿ Divergence",
      }}
      stageHeight={310}
      mobileStageHeight={360}
      headerControls={
        <>
          <label className={styles.sliderLabel}>
            <span>ε</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pct}%` } as CSSProperties}
              min={MIN_EPS}
              max={MAX_EPS}
              step={0.005}
              value={eps}
              onChange={(e) => updateEps(Number(e.target.value))}
              {...uiLabel("调节误差半径 ε", "Adjust tolerance ε")}
            />
            <span className={styles.sliderVal}>{eps.toFixed(3)}</span>
          </label>
          <button
            type="button"
            className={styles.btn}
            onClick={() => updateEps(DEFAULT_EPS)}
          >
            <UiText zh="重置" en="Reset" />
          </button>
        </>
      }
      probe={probeText}
      readout={`ε = ${eps.toFixed(3)} · N = ${gateN}`}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasPanY}`}
        onPointerMove={(e) => handlePointer(e.clientX, e.clientY)}
        onPointerDown={(e) => handlePointer(e.clientX, e.clientY)}
        onPointerLeave={() => {
          if (stateRef.current.hoverN !== null) {
            stateRef.current.hoverN = null;
            setHoverN(null);
            loopRef.current?.kick();
          }
        }}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "例 1 数列收敛带与发散数列对照交互图，方向键可调节 ε",
          "Interactive ε-N convergence band vs diverging sequence; use arrow keys to adjust ε",
        )}
      />
    </InteractiveFrame>
  );
}
