"use client";

import { useState, type CSSProperties } from "react";
import { InteractiveFrame } from "../interactive-frame";
import type { SceneComponentProps } from "../types";
import { useUiLang } from "../use-ui-lang";
import { conduct, rod, temperature } from "./local-steps";
import styles from "../interactive.module.css";
import s from "./local-steps.module.css";

function heatFill(t: number): string {
  const pct = Math.max(0, Math.min(100, t));
  return `color-mix(in srgb, var(--heat-hot) ${Math.round(pct * 0.72)}%, var(--surface))`;
}

export function HeatStencilScene({ sceneId }: SceneComponentProps) {
  const en = useUiLang() === "en";
  const [middle, setMiddle] = useState(rod[2] as number);
  const [ratio, setRatio] = useState(0.25);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");

  let row: number[] = rod.map((t, i) => (i === 2 ? middle : t));
  for (let i = 0; i < step; i++) row = conduct(row, ratio);
  const next = conduct(row, ratio);

  const reset = () => {
    setStep(0);
    setMiddle(80);
    setRatio(0.25);
    setStatus("");
  };
  const move = (by: number) => {
    const target = Math.max(0, Math.min(30, step + by));
    setStep(target);
    setStatus((en ? "Step " : "第 ") + target + (en ? "" : " 步"));
  };

  const colX = (i: number) => 68 + i * 116;
  const topY = 78;
  const botY = 202;
  const middlePct = middle;
  const ratioPct = (ratio / 0.5) * 100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      inline
      stageHeight="auto"
      title={{ zh: "热杆同步更新（显式差分）", en: "Heat Diffusion Stencil" }}
      headerControls={
        <div className={styles.btnGroup}>
          <button type="button" className={styles.btn} disabled={!step} onClick={() => move(-1)}>
            {en ? "Back" : "上一步"}
          </button>
          <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} disabled={step >= 30} onClick={() => move(1)}>
            {en ? "Step" : "下一步"}
          </button>
          <button type="button" className={styles.btn} onClick={reset}>
            {en ? "Reset" : "重置"}
          </button>
        </div>
      }
      toolbar={
        <div className={s.toolbar}>
          <label className={styles.sliderLabel}>
            <span>{en ? "Centre T₂" : "中心初温"}</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${middlePct}%` } as CSSProperties}
              min={0}
              max={100}
              step={5}
              value={middle}
              aria-valuetext={`${middle} °C`}
              onChange={(e) => {
                setMiddle(e.currentTarget.valueAsNumber);
                setStep(0);
              }}
            />
            <span className={styles.sliderVal}>{middle}°C</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>r</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${ratioPct}%` } as CSSProperties}
              min={0}
              max={0.5}
              step={0.05}
              value={ratio}
              aria-valuetext={ratio.toFixed(2)}
              onChange={(e) => {
                setRatio(e.currentTarget.valueAsNumber);
                setStep(0);
              }}
            />
            <span className={styles.sliderVal}>{ratio.toFixed(2)}</span>
          </label>
        </div>
      }
      probe={
        en
          ? `Ends fixed at 0 °C · Step ${step} → ${step + 1} (0 ≤ r ≤ 0.5)`
          : `两端固定 0 °C · 第 ${step} 步 → 第 ${step + 1} 步（三内点同读上排）`
      }
      readout={
        <span>
          T₂&apos; = {temperature(row[2])} + {ratio.toFixed(2)}·({temperature(row[1])}−2·{temperature(row[2])}+{temperature(row[3])}) = {temperature(next[2])} °C
        </span>
      }
      announcement={status}
    >
      <div
        className={s.stage}
        onKeyDown={(e) => {
          if (e.key === "r" && !e.ctrlKey && !e.metaKey) reset();
        }}
      >
        <svg className={s.svg} viewBox="0 0 600 256" role="img" aria-label={en ? "Five-node heat rod diffusion stencil" : "五节点热杆显式差分示意图"}>
          <defs>
            <marker id="heat-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 1 1 L 9 5 L 1 9 z" fill="var(--accent-ink)" />
            </marker>
          </defs>

          {/* Row labels */}
          <text x="14" y="20" className={s.svgSection}>
            {en ? `Step ${step} (read frozen row)` : `第 ${step} 步（冻结读取）`}
          </text>
          <text x="14" y="160" className={s.svgSection}>
            {en ? `Step ${step + 1} (simultaneous write)` : `第 ${step + 1} 步（同步写入）`}
          </text>

          {/* Stencil arrows: center node reads x1, x2, x3 */}
          {[1, 2, 3].map((src) => (
            <path
              key={`c-${src}`}
              d={`M ${colX(src)} ${topY + 26} C ${colX(src)} 136, ${colX(2)} 142, ${colX(2)} ${botY - 29}`}
              fill="none"
              stroke="var(--accent-ink)"
              strokeWidth={src === 2 ? "2.4" : "1.8"}
              strokeDasharray={src === 2 ? undefined : "5 4"}
              opacity={src === 2 ? 0.92 : 0.65}
              markerEnd="url(#heat-arrow)"
            />
          ))}

          {/* Subtle neighbor arrows to x1 and x3 */}
          <path
            d={`M ${colX(2) - 18} ${topY + 26} C ${colX(2) - 34} 134, ${colX(1) + 18} 144, ${colX(1) + 8} ${botY - 29}`}
            fill="none"
            stroke="var(--study-jade-ink)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.55"
            markerEnd="url(#heat-arrow)"
          />
          <path
            d={`M ${colX(2) + 18} ${topY + 26} C ${colX(2) + 34} 134, ${colX(3) - 18} 144, ${colX(3) - 8} ${botY - 29}`}
            fill="none"
            stroke="var(--study-jade-ink)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.55"
            markerEnd="url(#heat-arrow)"
          />

          {/* Top & bottom rod bars */}
          <line x1={colX(0)} y1={topY} x2={colX(4)} y2={topY} stroke="var(--line-strong)" strokeWidth="6" strokeLinecap="round" />
          <line x1={colX(0)} y1={botY} x2={colX(4)} y2={botY} stroke="var(--line-strong)" strokeWidth="6" strokeLinecap="round" />

          {/* Top row nodes */}
          {row.map((t, i) => {
            const fixed = i === 0 || i === 4;
            const x = colX(i);
            return (
              <g key={`t-${i}`}>
                <rect
                  x={x - 42}
                  y={topY - 24}
                  width="84"
                  height="48"
                  rx="11"
                  fill={fixed ? "var(--surface)" : heatFill(t)}
                  stroke={fixed ? "var(--muted)" : i === 2 ? "var(--accent-ink)" : "var(--line-strong)"}
                  strokeWidth={fixed || i === 2 ? "2" : "1.4"}
                  strokeDasharray={fixed ? "4 3" : undefined}
                />
                <text x={x} y={topY + 5} textAnchor="middle" className={s.svgVal}>
                  {temperature(t)}°
                </text>
                <text x={x} y={topY - 30} textAnchor="middle" className={s.svgSub}>
                  {fixed ? (en ? "Fixed" : "固定") : `x${i}`}
                </text>
              </g>
            );
          })}

          {/* Bottom row nodes with deltas */}
          {next.map((t, i) => {
            const fixed = i === 0 || i === 4;
            const x = colX(i);
            const diff = t - row[i];
            const diffLabel = Math.abs(diff) < 0.005 ? "0" : `${diff > 0 ? "+" : "−"}${temperature(Math.abs(diff))}`;
            return (
              <g key={`b-${i}`}>
                <rect
                  x={x - 42}
                  y={botY - 24}
                  width="84"
                  height="48"
                  rx="11"
                  fill={fixed ? "var(--surface)" : heatFill(t)}
                  stroke={fixed ? "var(--muted)" : i === 2 ? "var(--accent-ink)" : "var(--study-jade-ink)"}
                  strokeWidth={fixed || i === 2 ? "2" : "1.6"}
                  strokeDasharray={fixed ? "4 3" : undefined}
                />
                <text x={x} y={botY + 5} textAnchor="middle" className={s.svgVal}>
                  {temperature(t)}°
                </text>
                {!fixed && (
                  <text
                    x={x}
                    y={botY + 41}
                    textAnchor="middle"
                    className={diff < -0.005 ? s.svgDeltaNeg : diff > 0.005 ? s.svgDeltaPos : s.svgSub}
                  >
                    {diffLabel}°
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </InteractiveFrame>
  );
}
