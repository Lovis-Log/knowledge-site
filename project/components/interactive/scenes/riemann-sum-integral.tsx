"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { UiText } from "@/components/ui-text";
import { clamp } from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import styles from "../interactive.module.css";

const C = {
  blue: "color-mix(in srgb, var(--ink) 25%, #2480c0)",
  barFill: "color-mix(in srgb, var(--accent) 16%, transparent)",
};

type FnId = "x2" | "sin" | "exp" | "inv";
type RuleId = "left" | "right" | "mid" | "trap";

interface FnDef {
  id: FnId;
  label: string;
  button: string;
  a: number;
  b: number;
  exact: number;
  f: (x: number) => number;
  xTicks: ReadonlyArray<[number, string]>;
  yMax: number;
  yTicks: ReadonlyArray<[number, string]>;
}

const FN_DEFS: Record<FnId, FnDef> = {
  x2: {
    id: "x2",
    label: "x²",
    button: "x² [0, 1]",
    a: 0,
    b: 1,
    exact: 1 / 3,
    f: (x) => x * x,
    xTicks: [
      [0, "0"],
      [0.5, "0.5"],
      [1, "1"],
    ],
    yMax: 1.15,
    yTicks: [
      [0, "0"],
      [0.5, "0.5"],
      [1, "1"],
    ],
  },
  sin: {
    id: "sin",
    label: "sin x",
    button: "sin x [0, π]",
    a: 0,
    b: Math.PI,
    exact: 2,
    f: (x) => Math.sin(x),
    xTicks: [
      [0, "0"],
      [Math.PI / 2, "π/2"],
      [Math.PI, "π"],
    ],
    yMax: 1.18,
    yTicks: [
      [0, "0"],
      [0.5, "0.5"],
      [1, "1"],
    ],
  },
  exp: {
    id: "exp",
    label: "eˣ",
    button: "eˣ [0, 1]",
    a: 0,
    b: 1,
    exact: Math.E - 1,
    f: (x) => Math.exp(x),
    xTicks: [
      [0, "0"],
      [0.5, "0.5"],
      [1, "1"],
    ],
    yMax: 3.05,
    yTicks: [
      [0, "0"],
      [1, "1"],
      [2, "2"],
      [3, "3"],
    ],
  },
  inv: {
    id: "inv",
    label: "1/(1+x²)",
    button: "1/(1+x²) [0, 1]",
    a: 0,
    b: 1,
    exact: Math.PI / 4,
    f: (x) => 1 / (1 + x * x),
    xTicks: [
      [0, "0"],
      [0.5, "0.5"],
      [1, "1"],
    ],
    yMax: 1.15,
    yTicks: [
      [0, "0"],
      [0.5, "0.5"],
      [1, "1"],
    ],
  },
};

const FN_IDS: readonly FnId[] = ["x2", "sin", "exp", "inv"];

interface RuleDef {
  id: RuleId;
  zh: string;
  en: string;
  shortZh: string;
  shortEn: string;
}

const RULES: readonly RuleDef[] = [
  { id: "left", zh: "左端点", en: "Left", shortZh: "左端点矩形", shortEn: "Left sum" },
  { id: "right", zh: "右端点", en: "Right", shortZh: "右端点矩形", shortEn: "Right sum" },
  { id: "mid", zh: "中点", en: "Midpoint", shortZh: "中点矩形", shortEn: "Midpoint sum" },
  { id: "trap", zh: "梯形", en: "Trapezoid", shortZh: "梯形", shortEn: "Trapezoid sum" },
];

interface BarInfo {
  x0: number;
  x1: number;
  leftVal: number;
  rightVal: number;
  topVal: number;
  sampleX: number;
}

function sampleRiemann(fn: FnDef, rule: RuleId, n: number) {
  const dx = (fn.b - fn.a) / n;
  const bars: BarInfo[] = [];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const x0 = fn.a + i * dx;
    const x1 = fn.a + (i + 1) * dx;
    const leftVal = fn.f(x0);
    const rightVal = fn.f(x1);
    let sampleX: number;
    let topVal: number;
    if (rule === "left") {
      sampleX = x0;
      topVal = leftVal;
    } else if (rule === "right") {
      sampleX = x1;
      topVal = rightVal;
    } else if (rule === "mid") {
      sampleX = (x0 + x1) / 2;
      topVal = fn.f(sampleX);
    } else {
      sampleX = (x0 + x1) / 2;
      topVal = 0.5 * (leftVal + rightVal);
    }
    sum += topVal * dx;
    bars.push({ x0, x1, leftVal, rightVal, topVal, sampleX });
  }
  return { dx, bars, sum };
}

function formatError(v: number): string {
  if (v === 0) return "0";
  if (v < 1e-4) return v.toExponential(2);
  return v.toFixed(5);
}

function formatRelative(v: number): string {
  if (v === 0) return "0";
  if (v < 0.001) return v.toExponential(2);
  if (v < 1) return v.toFixed(3);
  return v.toFixed(2);
}

function useStageSize(fallbackW: number, fallbackH: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: fallbackW, h: fallbackH });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function RiemannSumIntegralScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const [wrapRef, size] = useStageSize(620, 330);

  const [fnId, setFnId] = useState<FnId>("x2");
  const [rule, setRule] = useState<RuleId>("left");
  const [n, setN] = useState(8);

  const fn = FN_DEFS[fnId];
  const ruleDef = RULES.find((r) => r.id === rule) ?? RULES[0];
  const { dx, bars, sum } = sampleRiemann(fn, rule, n);
  const absErr = Math.abs(sum - fn.exact);
  const relErr = (absErr / Math.abs(fn.exact)) * 100;

  const updateN = (raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    setN(clamp(Math.round(value), 2, 48));
  };

  const reset = () => {
    setFnId("x2");
    setRule("left");
    setN(8);
  };

  const { w, h } = size;
  const compact = w < 470;
  const topPad = compact ? 48 : 34;
  const padLeft = 40;
  const padRight = 16;
  const padBottom = 30;
  const plotX0 = padLeft;
  const plotX1 = Math.max(plotX0 + 60, w - padRight);
  const plotTop = topPad;
  const plotBottom = Math.max(plotTop + 50, h - padBottom);
  const plotW = plotX1 - plotX0;
  const plotH = plotBottom - plotTop;

  const X = (x: number) => plotX0 + ((x - fn.a) / (fn.b - fn.a)) * plotW;
  const Y = (y: number) => plotBottom - (y / fn.yMax) * plotH;

  const curvePts: Array<[number, number]> = [];
  for (let i = 0; i <= 200; i++) {
    const x = fn.a + ((fn.b - fn.a) * i) / 200;
    curvePts.push([X(x), Y(fn.f(x))]);
  }
  const curvePath = curvePts
    .map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`)
    .join(" ");

  const dotR = n <= 12 ? 3.2 : n <= 24 ? 2.5 : n <= 36 ? 2 : 1.5;
  const barStroke = n > 32 ? 0.6 : n > 16 ? 0.85 : 1.15;

  const readoutText = `Δx = ${dx.toFixed(4)} · Sₙ = ${sum.toFixed(5)} · I = ${fn.exact.toFixed(6)}`;
  const probeText =
    lang === "en"
      ? `|Sₙ − I| = ${formatError(absErr)} · relative error = ${formatRelative(relErr)}% · ${fn.label} on [${fn.a === 0 && fn.b === Math.PI ? "0, π" : `${fn.a}, ${fn.b}`}], ${ruleDef.en.toLowerCase()} rule`
      : `绝对误差 |Sₙ − I| = ${formatError(absErr)} · 相对误差 = ${formatRelative(relErr)}% · ${fn.label} 在 [${fn.a === 0 && fn.b === Math.PI ? "0, π" : `${fn.a}, ${fn.b}`}] 上，${ruleDef.zh}法`;

  const ariaDesc =
    lang === "en"
      ? `Riemann sum visualization: ${fn.label} on [${fn.a}, ${fn.b}], ${ruleDef.en.toLowerCase()} rule with n=${n} subintervals; approximate sum ${sum.toFixed(5)}, exact integral ${fn.exact.toFixed(5)}.`
      : `定积分黎曼和可视化：${fn.label} 在 [${fn.a}, ${fn.b}] 上，${ruleDef.zh}法，${n} 个小区间；近似和 ${sum.toFixed(5)}，精确积分 ${fn.exact.toFixed(5)}。`;

  const pct = ((n - 2) / (48 - 2)) * 100;

  const legendNode: ReactNode = compact ? (
    <g fontSize={10.5} fontWeight={600}>
      <line x1={12} y1={14} x2={26} y2={14} stroke={C.blue} strokeWidth={2.4} />
      <text x={31} y={18} fill={C.blue}>
        f(x) = {fn.label}
      </text>
      <rect
        x={12}
        y={27}
        width={13}
        height={9}
        fill={C.barFill}
        stroke="var(--accent)"
        strokeWidth={1}
      />
      <text x={31} y={36} fill="var(--accent-ink)">
        {lang === "en" ? `${ruleDef.shortEn} Sₙ` : `${ruleDef.shortZh} Sₙ`}
      </text>
    </g>
  ) : (
    <g fontSize={10.5} fontWeight={600}>
      <line x1={14} y1={16} x2={28} y2={16} stroke={C.blue} strokeWidth={2.4} />
      <text x={34} y={20} fill={C.blue}>
        f(x) = {fn.label}
      </text>
      <rect
        x={160}
        y={11}
        width={13}
        height={9}
        fill={C.barFill}
        stroke="var(--accent)"
        strokeWidth={1}
      />
      <text x={179} y={20} fill="var(--accent-ink)">
        {lang === "en" ? `${ruleDef.shortEn} sum Sₙ` : `${ruleDef.shortZh} Riemann 和 Sₙ`}
      </text>
    </g>
  );

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "定积分黎曼和与分割逼近",
        en: "Definite Integral Riemann Sum & Partition Convergence",
      }}
      stageHeight={330}
      mobileStageHeight={310}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px" }}>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="分割数 n" en="Partitions n" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pct}%` } as CSSProperties}
              min={2}
              max={48}
              step={1}
              value={n}
              onChange={(e) => updateN(e.target.value)}
              {...uiLabel("调节小区间个数 n", "Adjust number of subintervals n")}
            />
            <span className={styles.sliderVal}>n = {n}</span>
          </label>
          <button type="button" className={styles.btn} onClick={reset}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      toolbar={
        <div
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px" }}
        >
          <div
            className={styles.btnGroup}
            role="group"
            {...uiLabel("选择被积函数", "Choose integrand")}
          >
            {FN_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={styles.btn}
                aria-pressed={fnId === id}
                onClick={() => setFnId(id)}
              >
                {FN_DEFS[id].button}
              </button>
            ))}
          </div>
          <div
            className={styles.btnGroup}
            role="group"
            {...uiLabel("选择取点或梯形方式", "Choose sampling rule")}
          >
            {RULES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.btn}
                aria-pressed={rule === item.id}
                onClick={() => setRule(item.id)}
              >
                <UiText zh={item.zh} en={item.en} />
              </button>
            ))}
          </div>
        </div>
      }
      probe={probeText}
      readout={readoutText}
    >
      <div ref={wrapRef} style={{ width: "100%", height: "100%" }}>
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={ariaDesc}
          style={{ display: "block", fontFamily: "var(--sans)" }}
        >
          <rect x={0} y={0} width={w} height={h} fill="var(--page-sheet)" />

          {/* Grid */}
          <g stroke="var(--rule)" strokeWidth={1}>
            {fn.xTicks.map(([xv]) => (
              <line
                key={`vg-${xv}`}
                x1={X(xv)}
                y1={plotTop}
                x2={X(xv)}
                y2={plotBottom}
              />
            ))}
            {fn.yTicks.map(([yv]) => (
              <line
                key={`hg-${yv}`}
                x1={plotX0}
                y1={Y(yv)}
                x2={plotX1}
                y2={Y(yv)}
              />
            ))}
          </g>

          {/* Rectangles / trapezoids */}
          {bars.map((bar, i) => {
            const xL = X(bar.x0);
            const xR = X(bar.x1);
            if (rule === "trap") {
              const points = `${xL.toFixed(1)},${plotBottom.toFixed(1)} ${xR.toFixed(1)},${plotBottom.toFixed(1)} ${xR.toFixed(1)},${Y(bar.rightVal).toFixed(1)} ${xL.toFixed(1)},${Y(bar.leftVal).toFixed(1)}`;
              return (
                <polygon
                  key={`bar-${i}`}
                  points={points}
                  fill={C.barFill}
                  stroke="var(--accent)"
                  strokeWidth={barStroke}
                  strokeOpacity={0.68}
                  strokeLinejoin="round"
                />
              );
            }
            const topY = Y(bar.topVal);
            const hBar = Math.max(0, plotBottom - topY);
            return (
              <rect
                key={`bar-${i}`}
                x={xL.toFixed(2)}
                y={topY.toFixed(2)}
                width={Math.max(0, xR - xL).toFixed(2)}
                height={hBar.toFixed(2)}
                fill={C.barFill}
                stroke="var(--accent)"
                strokeWidth={barStroke}
                strokeOpacity={0.68}
              />
            );
          })}

          {/* Axes with arrows */}
          <g>
            <line
              x1={plotX0}
              y1={plotBottom}
              x2={plotX1 + 4}
              y2={plotBottom}
              stroke="var(--line-strong)"
              strokeWidth={1.2}
            />
            <polygon
              points={`${plotX1 + 8},${plotBottom} ${plotX1},${plotBottom - 4} ${plotX1},${plotBottom + 4}`}
              fill="var(--line-strong)"
            />
            <line
              x1={plotX0}
              y1={plotBottom}
              x2={plotX0}
              y2={plotTop - 4}
              stroke="var(--line-strong)"
              strokeWidth={1.2}
            />
            <polygon
              points={`${plotX0},${plotTop - 8} ${plotX0 - 4},${plotTop} ${plotX0 + 4},${plotTop}`}
              fill="var(--line-strong)"
            />
          </g>

          {/* True function curve */}
          <path
            d={curvePath}
            fill="none"
            stroke={C.blue}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Sample-point dots on the curve */}
          {(rule === "trap"
            ? Array.from({ length: n + 1 }, (_, i) => {
                const xv = fn.a + i * dx;
                return { x: xv, y: fn.f(xv) };
              })
            : bars.map((bar) => ({ x: bar.sampleX, y: bar.topVal }))
          ).map((pt, i) => (
            <circle
              key={`dot-${i}`}
              cx={X(pt.x).toFixed(2)}
              cy={Y(pt.y).toFixed(2)}
              r={dotR}
              fill={C.blue}
              stroke="var(--page-sheet)"
              strokeWidth={dotR > 2.4 ? 1.1 : 0.7}
            />
          ))}

          {/* Tick labels */}
          <g fontSize={10} fontFamily="ui-monospace, monospace" fill="var(--muted)">
            {fn.xTicks.map(([xv, label]) => (
              <g key={`xt-${xv}`}>
                <line
                  x1={X(xv)}
                  y1={plotBottom}
                  x2={X(xv)}
                  y2={plotBottom + 4}
                  stroke="var(--line-strong)"
                  strokeWidth={1}
                />
                <text x={X(xv)} y={plotBottom + 17} textAnchor="middle">
                  {label}
                </text>
              </g>
            ))}
            {fn.yTicks.map(([yv, label]) => (
              <g key={`yt-${yv}`}>
                <line
                  x1={plotX0 - 4}
                  y1={Y(yv)}
                  x2={plotX0}
                  y2={Y(yv)}
                  stroke="var(--line-strong)"
                  strokeWidth={1}
                />
                <text x={plotX0 - 8} y={Y(yv) + 3.5} textAnchor="end">
                  {label}
                </text>
              </g>
            ))}
          </g>

          {legendNode}
        </svg>
      </div>
    </InteractiveFrame>
  );
}
