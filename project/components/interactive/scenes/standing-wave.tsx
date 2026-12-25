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
import { evalStandingWave } from "./scene-math";
import styles from "../interactive.module.css";

const MAX_LAMBDA = 2.0; // Display 2 full wavelengths: 0 .. 2λ
const AMP = 1.0;

export function StandingWaveScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [tOverT, setTOverT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showComponents, setShowComponents] = useState(true);
  const [probeX, setProbeX] = useState<number | null>(null);

  const stateRef = useRef({
    targetT: 0,
    dispT: 0,
    playing: false,
    showComponents: true,
    probeX: null as number | null,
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

      if (st.playing) {
        const speed = reducedMotion ? 0.22 : 0.38;
        st.targetT = (st.targetT + rawDt * speed) % 1;
        st.dispT = st.targetT;
        moving = true;
        const now = performance.now();
        if (now - st.lastUiSync > 90) {
          st.lastUiSync = now;
          setTOverT(Number(st.targetT.toFixed(2)));
        }
      } else {
        if (expDecay(st, "dispT", st.targetT, dt, 18)) moving = true;
      }

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const padL = 40;
      const padR = 16;
      const padB = 30;

      // Measure and wrap legend so it never clips on 390px/560px screens
      const legendFont =
        w < 420
          ? "600 10.5px system-ui, -apple-system, sans-serif"
          : "600 11px system-ui, -apple-system, sans-serif";
      const legendItems: Array<{ text: string; color: string }> = [
        {
          text: curLang === "en" ? "— Standing y=y₁+y₂" : "— 驻波 y=y₁+y₂",
          color: P.accentInk,
        },
        ...(st.showComponents
          ? [
              {
                text: curLang === "en" ? "--- y₁ (+x)" : "--- y₁(+x)",
                color: P.blue,
              },
              {
                text: curLang === "en" ? "--- y₂ (−x)" : "--- y₂(−x)",
                color: P.purple,
              },
            ]
          : []),
        {
          text: curLang === "en" ? "● Node" : "● 波节",
          color: P.danger,
        },
      ];

      ctx.save();
      ctx.font = legendFont;
      const legendGap = w < 420 ? 10 : 14;
      const legendLeft = w < 440 ? 12 : padL + 4;
      const legendMaxX = w - 12;
      const legendRows: Array<Array<{ text: string; color: string; x: number }>> = [[]];
      let curLegendX = legendLeft;
      for (const item of legendItems) {
        const itemW = ctx.measureText(item.text).width;
        const row = legendRows[legendRows.length - 1];
        if (row.length > 0 && curLegendX + itemW > legendMaxX) {
          legendRows.push([{ text: item.text, color: item.color, x: legendLeft }]);
          curLegendX = legendLeft + itemW + legendGap;
        } else {
          row.push({ text: item.text, color: item.color, x: curLegendX });
          curLegendX += itemW + legendGap;
        }
      }
      ctx.restore();

      const padT = legendRows.length > 1 ? 42 : 28;
      const pw = Math.max(40, w - padL - padR);
      const ph = Math.max(40, h - padT - padB);
      const X = (xl: number) => padL + (xl / MAX_LAMBDA) * pw;
      const Y = (val: number) => padT + ((2.35 - val) / 4.7) * ph;

      // Axes & horizontal amplitude guides
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      for (const yv of [-2, -1, 1, 2]) {
        const py = Y(yv);
        ctx.beginPath();
        ctx.moveTo(padL, py);
        ctx.lineTo(padL + pw, py);
        ctx.stroke();
      }
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, Y(0));
      ctx.lineTo(padL + pw, Y(0));
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + ph);
      ctx.stroke();

      // Standing wave envelope ±2A |cos(2pi x / lambda)|
      ctx.strokeStyle = P.faint;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1.1;
      for (const sign of [1, -1]) {
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const xl = (MAX_LAMBDA * i) / 160;
          const env = sign * 2 * AMP * Math.abs(Math.cos(Math.PI * 2 * xl));
          const px = X(xl);
          const py = Y(env);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Component travelling waves y1 (+x) and y2 (-x)
      if (st.showComponents) {
        const drawComp = (which: "y1" | "y2", color: string) => {
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.72;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          for (let i = 0; i <= 160; i++) {
            const xl = (MAX_LAMBDA * i) / 160;
            const s = evalStandingWave(AMP, xl, st.dispT);
            const px = X(xl);
            const py = Y(which === "y1" ? s.y1 : s.y2);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        };
        drawComp("y1", P.blue);
        drawComp("y2", P.purple);
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // Resultant standing wave y = y1 + y2
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const xl = (MAX_LAMBDA * i) / 160;
        const s = evalStandingWave(AMP, xl, st.dispT);
        const px = X(xl);
        const py = Y(s.y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Mark Nodes (x/lambda = 0.25, 0.75, 1.25, 1.75) and Antinodes (0, 0.5, 1.0, 1.5, 2.0)
      for (const nPos of [0.25, 0.75, 1.25, 1.75]) {
        const px = X(nPos);
        const py = Y(0);
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = P.danger;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      for (const aPos of [0.5, 1.0, 1.5]) {
        const s = evalStandingWave(AMP, aPos, st.dispT);
        const px = X(aPos);
        const py = Y(s.y);
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = P.green;
        ctx.fill();
      }

      // Hover/tap probe
      if (st.probeX !== null) {
        const px = X(st.probeX);
        const s = evalStandingWave(AMP, st.probeX, st.dispT);
        ctx.strokeStyle = P.ink;
        ctx.globalAlpha = 0.35;
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, padT);
        ctx.lineTo(px, padT + ph);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(px, Y(s.y), 5.2, 0, Math.PI * 2);
        ctx.fillStyle = P.ink;
        ctx.fill();
      }

      // Legend & ticks
      ctx.font = legendFont;
      const legendStartY = legendRows.length > 1 ? 15 : 17;
      legendRows.forEach((row, rIdx) => {
        const ly = legendStartY + rIdx * 15;
        for (const item of row) {
          ctx.fillStyle = item.color;
          ctx.fillText(item.text, item.x, ly);
        }
      });

      ctx.font = "11px ui-monospace, monospace";
      ctx.fillStyle = P.muted;
      ctx.fillText("+2A", 6, Y(2) + 4);
      ctx.fillText("0", 18, Y(0) + 4);
      ctx.fillText("-2A", 6, Y(-2) + 4);
      for (const tick of [0, 0.5, 1, 1.5, 2]) {
        const label = tick === 0 ? "0" : tick === 1 ? "λ" : `${tick}λ`;
        ctx.textAlign = tick === 0 ? "left" : tick === 2 ? "right" : "center";
        ctx.fillText(label, X(tick), padT + ph + 17);
      }
      ctx.textAlign = "left";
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

  const updateT = (nextT: number) => {
    const clamped = clamp(Number(nextT.toFixed(2)), 0, 1);
    setTOverT(clamped);
    stateRef.current.targetT = clamped;
    loopRef.current?.kick();
  };

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    stateRef.current.playing = next;
    if (!next) {
      setTOverT(Number(stateRef.current.targetT.toFixed(2)));
    }
    loopRef.current?.kick();
  };

  const handlePointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const padL = 40;
    const padR = 16;
    const pw = Math.max(40, rect.width - padL - padR);
    const ratio = clamp((clientX - rect.left - padL) / pw, 0, 1);
    const xl = Number((ratio * MAX_LAMBDA).toFixed(2));
    stateRef.current.probeX = xl;
    setProbeX(xl);
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      updateT((tOverT - 0.05 + 1) % 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      updateT((tOverT + 0.05) % 1);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      setPlaying(false);
      stateRef.current.playing = false;
      updateT(0);
    }
  };

  const probeSample = probeX !== null ? evalStandingWave(AMP, probeX, tOverT) : null;
  const pct = tOverT * 100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "反向行波叠加与驻波（波节 / 波腹）",
        en: "Counter-Propagating Waves & Standing Wave",
      }}
      stageHeight={290}
      mobileStageHeight={260}
      headerControls={
        <label className={styles.sliderLabel}>
          <span>t / T</span>
          <input
            type="range"
            className={styles.slider}
            style={{ "--pct": `${pct}%` } as CSSProperties}
            min={0}
            max={1}
            step={0.01}
            value={tOverT}
            onChange={(e) => updateT(Number(e.target.value))}
            {...uiLabel("调节时间相位 t/T", "Adjust time fraction t/T")}
          />
          <span className={styles.sliderVal}>{tOverT.toFixed(2)}</span>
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
            {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放波动" en="Play" />}
          </button>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={showComponents}
            onClick={() => {
              const next = !showComponents;
              setShowComponents(next);
              stateRef.current.showComponents = next;
              loopRef.current?.kick();
            }}
          >
            <UiText zh="显示分量波 y₁, y₂" en="Show y₁, y₂" />
          </button>
          <button
            type="button"
            className={styles.btn}
            onClick={() => {
              setPlaying(false);
              stateRef.current.playing = false;
              updateT(0.25);
            }}
          >
            <UiText zh="t = T/4 (全平)" en="t = T/4 (Flat)" />
          </button>
        </div>
      }
      probe={
        probeX !== null && probeSample !== null
          ? lang === "en"
            ? `x = ${probeX.toFixed(2)}λ: local amplitude Aₓ = ${probeSample.envelope.toFixed(2)}A, y = ${probeSample.y.toFixed(2)}A`
            : `x = ${probeX.toFixed(2)}λ：该处振幅 Aₓ = ${probeSample.envelope.toFixed(2)}A，当前位移 y = ${probeSample.y.toFixed(2)}A`
          : lang === "en"
            ? "Hover/tap along x to inspect local amplitude Aₓ; red dots stay zero at all t."
            : "悬停或点按波形可查看各处振幅 Aₓ；红点波节始终不动，相邻波节间距 λ/2。"
      }
      readout={`cos(2πt/T) = ${Math.cos(Math.PI * 2 * tOverT).toFixed(2)}`}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasPanY}`}
        onPointerMove={(e) => handlePointer(e.clientX)}
        onPointerDown={(e) => handlePointer(e.clientX)}
        onPointerLeave={() => {
          stateRef.current.probeX = null;
          setProbeX(null);
          loopRef.current?.kick();
        }}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "驻波与反向行波叠加交互图，空格键启停播放，左右键调节时刻 t/T",
          "Interactive standing wave canvas; Space to play/pause, left/right arrows scrub t/T",
        )}
      />
    </InteractiveFrame>
  );
}
