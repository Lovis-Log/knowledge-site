"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import styles from "../interactive.module.css";

const RANGE = 3.2;
const EPS = 1e-6;

const C = {
  blue: "color-mix(in srgb, var(--ink) 25%, #2480c0)",
  green: "color-mix(in srgb, var(--ink) 25%, #2a9d6f)",
  purple: "color-mix(in srgb, var(--ink) 25%, #8a63cc)",
  amber: "color-mix(in srgb, var(--ink) 25%, #d4772e)",
};

interface Preset {
  id: string;
  zh: string;
  en: string;
  a: number;
  b: number;
  c: number;
}

const PRESETS: readonly Preset[] = [
  { id: "positive", zh: "正定椭圆", en: "Positive ellipse", a: 2.5, b: 1, c: 1.5 },
  { id: "indefinite", zh: "不定双曲线", en: "Indefinite hyperbola", a: 1.5, b: 2, c: -0.5 },
  { id: "semi", zh: "半正定退化", en: "Semidefinite lines", a: 2, b: 2, c: 2 },
  { id: "axis", zh: "标准椭圆（无交叉项）", en: "Axis ellipse (b = 0)", a: 3, b: 0, c: 1 },
];

type QuadKind = "positive" | "negative" | "semi-pos" | "semi-neg" | "indefinite" | "zero";

interface QuadAnalysis {
  l1: number;
  l2: number;
  theta: number;
  cosT: number;
  sinT: number;
  p: number;
  q: number;
  kind: QuadKind;
}

function analyzeQuad(a: number, b: number, c: number): QuadAnalysis {
  const trace = a + c;
  const disc = Math.max(0, (a - c) * (a - c) + 4 * b * b);
  const root = Math.sqrt(disc);
  let l1 = (trace + root) / 2;
  let l2 = (trace - root) / 2;
  if (Math.abs(l1) < EPS) l1 = 0;
  if (Math.abs(l2) < EPS) l2 = 0;

  let theta = Math.hypot(a - c, 2 * b) < 1e-9 ? 0 : 0.5 * Math.atan2(2 * b, a - c);
  while (theta <= -Math.PI / 2 + 1e-12) theta += Math.PI;
  while (theta > Math.PI / 2 + 1e-12) theta -= Math.PI;

  let p = 0;
  let q = 0;
  if (l1 > 0) p++;
  else if (l1 < 0) q++;
  if (l2 > 0) p++;
  else if (l2 < 0) q++;

  let kind: QuadKind;
  if (p === 2) kind = "positive";
  else if (q === 2) kind = "negative";
  else if (p === 1 && q === 0) kind = "semi-pos";
  else if (p === 0 && q === 1) kind = "semi-neg";
  else if (p === 1 && q === 1) kind = "indefinite";
  else kind = "zero";

  return { l1, l2, theta, cosT: Math.cos(theta), sinT: Math.sin(theta), p, q, kind };
}

function kindLabel(kind: QuadKind, lang: "zh" | "en"): string {
  const labels: Record<QuadKind, { zh: string; en: string }> = {
    positive: { zh: "正定", en: "Positive definite" },
    negative: { zh: "负定", en: "Negative definite" },
    "semi-pos": { zh: "半正定（退化）", en: "Positive semidefinite" },
    "semi-neg": { zh: "半负定（退化）", en: "Negative semidefinite" },
    indefinite: { zh: "不定", en: "Indefinite" },
    zero: { zh: "零型（退化）", en: "Zero form" },
  };
  return lang === "en" ? labels[kind].en : labels[kind].zh;
}

function formatSignedTerm(coef: number, varName: string): string {
  const abs = Math.abs(coef).toFixed(2);
  const sign = coef < 0 ? "−" : "+";
  return `${sign} ${abs}${varName}²`;
}

function standardForm(an: QuadAnalysis): string {
  const parts: string[] = [];
  if (an.l1 !== 0) {
    const first = an.l1 < 0 ? `−${Math.abs(an.l1).toFixed(2)} y₁²` : `${an.l1.toFixed(2)} y₁²`;
    parts.push(first);
  }
  if (an.l2 !== 0) {
    if (parts.length === 0) {
      parts.push(an.l2 < 0 ? `−${Math.abs(an.l2).toFixed(2)} y₂²` : `${an.l2.toFixed(2)} y₂²`);
    } else {
      parts.push(formatSignedTerm(an.l2, " y₂"));
    }
  }
  return `f = ${parts.length > 0 ? parts.join(" ") : "0"}`;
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

function polyPath(points: Array<[number, number]>, close = false): string {
  const body = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  return close ? `${body} Z` : body;
}

export function QuadraticPrincipalAxesScene({ sceneId, sceneContext }: SceneComponentProps) {
  const lang = useUiLang();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `${uid}-plot-clip`;
  const [wrapRef, size] = useStageSize(600, 320);

  const initial = sceneContext?.chapter === "6-2-positive-definite-quadratic-forms" ? PRESETS[3] : PRESETS[0];
  const [abc, setAbc] = useState({ a: initial.a, b: initial.b, c: initial.c });
  const [presetId, setPresetId] = useState<string | null>(initial.id);

  const an = analyzeQuad(abc.a, abc.b, abc.c);
  const { w, h } = size;

  const compact = w < 460;
  const padT = compact ? 48 : 32;
  const padB = 10;
  const padX = 10;
  const side = Math.max(120, Math.min(w - padX * 2, h - padT - padB));
  const cx = w / 2;
  const cy = padT + Math.max(0, (h - padT - padB - side) / 2) + side / 2;
  const plotX = cx - side / 2;
  const plotY = cy - side / 2;
  const scale = side / (RANGE * 2);

  const applyPreset = (p: Preset) => {
    setAbc({ a: p.a, b: p.b, c: p.c });
    setPresetId(p.id);
  };

  const updateCoefficient = (field: "a" | "b" | "c", raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    setAbc((prev) => ({ ...prev, [field]: value }));
    setPresetId(null);
  };

  const renderArrow = (
    key: string,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    width: number,
    head = 8,
  ): ReactNode => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 2) return null;
    const ux = dx / len;
    const uy = dy / len;
    const bx = x1 - ux * head;
    const by = y1 - uy * head;
    const px = -uy * head * 0.48;
    const py = ux * head * 0.48;
    return (
      <g key={key}>
        <line
          x1={x0}
          y1={y0}
          x2={bx}
          y2={by}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
        />
        <polygon
          points={`${x1.toFixed(1)},${y1.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`}
          fill={color}
        />
      </g>
    );
  };

  const renderContours = (): ReactNode[] => {
    if (an.kind === "zero") return [];
    const mapPoint = (y1: number, y2: number): [number, number] => {
      const x1 = an.cosT * y1 - an.sinT * y2;
      const x2 = an.sinT * y1 + an.cosT * y2;
      return [cx + x1 * scale, cy - x2 * scale];
    };
    const items: ReactNode[] = [];

    if (an.kind === "positive" || an.kind === "negative") {
      const level = an.kind === "positive" ? 1 : -1;
      const semia = Math.sqrt(level / an.l1);
      const semib = Math.sqrt(level / an.l2);
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= 160; i++) {
        const t = (i / 160) * Math.PI * 2;
        pts.push(mapPoint(semia * Math.cos(t), semib * Math.sin(t)));
      }
      items.push(
        <path
          key="ellipse"
          d={polyPath(pts, true)}
          fill={level === 1 ? "var(--accent-soft)" : "none"}
          stroke={level === 1 ? "var(--accent)" : C.purple}
          strokeWidth={level === 1 ? 2.4 : 1.9}
          strokeDasharray={level === -1 ? "6 5" : undefined}
        />,
      );
    } else if (an.kind === "indefinite") {
      const a1 = Math.sqrt(1 / an.l1);
      const b2 = Math.sqrt(-1 / an.l2);
      for (const sgn of [-1, 1]) {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= 90; i++) {
          const t = -3.2 + (6.4 * i) / 90;
          pts.push(mapPoint(sgn * a1 * Math.cosh(t), b2 * Math.sinh(t)));
        }
        items.push(
          <path
            key={`hyper1-${sgn}`}
            d={polyPath(pts)}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.3}
          />,
        );
      }
      for (const sgn of [-1, 1]) {
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= 90; i++) {
          const t = -3.2 + (6.4 * i) / 90;
          pts.push(mapPoint(a1 * Math.sinh(t), sgn * b2 * Math.cosh(t)));
        }
        items.push(
          <path
            key={`hyper2-${sgn}`}
            d={polyPath(pts)}
            fill="none"
            stroke={C.purple}
            strokeWidth={1.9}
            strokeDasharray="6 5"
          />,
        );
      }
    } else if (an.kind === "semi-pos") {
      const y0 = Math.sqrt(1 / an.l1);
      for (const sgn of [-1, 1]) {
        const p1 = mapPoint(sgn * y0, -RANGE * 1.5);
        const p2 = mapPoint(sgn * y0, RANGE * 1.5);
        items.push(
          <line
            key={`semi-pos-${sgn}`}
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke="var(--accent)"
            strokeWidth={2.3}
          />,
        );
      }
    } else if (an.kind === "semi-neg") {
      const y0 = Math.sqrt(-1 / an.l2);
      for (const sgn of [-1, 1]) {
        const p1 = mapPoint(-RANGE * 1.5, sgn * y0);
        const p2 = mapPoint(RANGE * 1.5, sgn * y0);
        items.push(
          <line
            key={`semi-neg-${sgn}`}
            x1={p1[0]}
            y1={p1[1]}
            x2={p2[0]}
            y2={p2[1]}
            stroke={C.purple}
            strokeWidth={1.9}
            strokeDasharray="6 5"
          />,
        );
      }
    }
    return items;
  };

  const thetaDeg = (an.theta * 180) / Math.PI;
  const eigLen = Math.max(32, 1.35 * scale);
  const u1x = an.cosT;
  const u1y = an.sinT;
  const u2x = -an.sinT;
  const u2y = an.cosT;
  const u1End: [number, number] = [cx + u1x * eigLen, cy - u1y * eigLen];
  const u2End: [number, number] = [cx + u2x * eigLen, cy - u2y * eigLen];
  const axisHalf = RANGE * scale * 1.06;
  const kindText = kindLabel(an.kind, lang);
  const stdForm = standardForm(an);
  const readoutText = `λ₁ = ${an.l1.toFixed(2)} · λ₂ = ${an.l2.toFixed(2)} · θ = ${thetaDeg.toFixed(1)}°`;
  const probeText =
    lang === "en"
      ? `${stdForm} · inertia (p, q) = (${an.p}, ${an.q}) · ${kindText}`
      : `${stdForm} · 惯性指数 (p, q) = (${an.p}, ${an.q}) · ${kindText}`;

  const ariaDesc =
    lang === "en"
      ? `Quadratic form contour plot of a=${abc.a.toFixed(1)}, b=${abc.b.toFixed(1)}, c=${abc.c.toFixed(1)}; eigenvalues ${an.l1.toFixed(2)} and ${an.l2.toFixed(2)}, rotation ${thetaDeg.toFixed(1)} degrees, ${kindText}.`
      : `二次型等高线图：a=${abc.a.toFixed(1)}，b=${abc.b.toFixed(1)}，c=${abc.c.toFixed(1)}；特征值 ${an.l1.toFixed(2)} 与 ${an.l2.toFixed(2)}，旋转角 ${thetaDeg.toFixed(1)} 度，${kindText}。`;

  const sliderRow = (field: "a" | "b" | "c", label: string, value: number) => {
    const pct = ((value + 3) / 6) * 100;
    return (
      <label className={styles.sliderLabel} key={field}>
        <span>{label}</span>
        <input
          type="range"
          className={styles.slider}
          style={{ "--pct": `${pct}%` } as CSSProperties}
          min={-3}
          max={3}
          step={0.1}
          value={value}
          onChange={(e) => updateCoefficient(field, e.target.value)}
          {...uiLabel(
            field === "a"
              ? "调节二次型系数 a"
              : field === "b"
                ? "调节交叉项系数 b"
                : "调节二次型系数 c",
            field === "a"
              ? "Adjust quadratic coefficient a"
              : field === "b"
                ? "Adjust cross-term coefficient b"
                : "Adjust quadratic coefficient c",
          )}
        />
        <span className={styles.sliderVal}>{value.toFixed(1)}</span>
      </label>
    );
  };

  const legendY1 = 15;
  const legendY2 = compact ? 32 : 15;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "二维实二次型等高线与主轴旋转",
        en: "2D Real Quadratic Form Contours & Principal Axes",
      }}
      stageHeight={320}
      mobileStageHeight={300}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          {sliderRow("a", "a", abc.a)}
          {sliderRow("b", "b", abc.b)}
          {sliderRow("c", "c", abc.c)}
        </div>
      }
      toolbar={
        <div className={styles.btnGroup} role="group" {...uiLabel("二次型预设", "Quadratic form presets")}>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={styles.btn}
              aria-pressed={presetId === p.id}
              onClick={() => applyPreset(p)}
            >
              <UiText zh={p.zh} en={p.en} />
            </button>
          ))}
          <button type="button" className={styles.btn} onClick={() => applyPreset(initial)}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      probe={probeText}
      readout={<>{readoutText}{Math.abs(an.l1 - an.l2) < 1e-9 &&
        <UiText zh=" · 重根，主轴方向不唯一" en=" · Repeated eigenvalue, axes are not unique" />}</>}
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
          <defs>
            <clipPath id={clipId}>
              <rect x={plotX} y={plotY} width={side} height={side} />
            </clipPath>
          </defs>

          <rect x={0} y={0} width={w} height={h} fill="var(--page-sheet)" />

          {/* Legend */}
          <g fontSize={10.5} fontWeight={600}>
            <text x={12} y={legendY1} fill="var(--accent)">
              — f = 1
            </text>
            <text x={compact ? 86 : 78} y={legendY1} fill={C.purple}>
              --- f = −1
            </text>
            <text x={compact ? 12 : 154} y={compact ? legendY2 : legendY1} fill="var(--accent)">
              → u₁ (λ₁)
            </text>
            <text x={compact ? 92 : 214} y={compact ? legendY2 : legendY1} fill={C.blue}>
              → u₂ (λ₂)
            </text>
            <text
              x={compact ? 174 : 274}
              y={compact ? legendY2 : legendY1}
              fill="var(--muted)"
              fontWeight={500}
            >
              θ = {thetaDeg.toFixed(1)}°
            </text>
          </g>

          {/* Background grid */}
          <g stroke="var(--rule)" strokeWidth={1}>
            {[-3, -2, -1, 1, 2, 3].map((i) => (
              <g key={`grid-${i}`}>
                <line x1={cx + i * scale} y1={plotY} x2={cx + i * scale} y2={plotY + side} />
                <line x1={plotX} y1={cy - i * scale} x2={plotX + side} y2={cy - i * scale} />
              </g>
            ))}
          </g>

          {/* Original x1, x2 axes */}
          <g>
            <line
              x1={plotX + 2}
              y1={cy}
              x2={plotX + side - 8}
              y2={cy}
              stroke="var(--line-strong)"
              strokeWidth={1.2}
            />
            <polygon
              points={`${plotX + side - 2},${cy} ${plotX + side - 10},${cy - 4} ${plotX + side - 10},${cy + 4}`}
              fill="var(--line-strong)"
            />
            <line
              x1={cx}
              y1={plotY + side - 2}
              x2={cx}
              y2={plotY + 10}
              stroke="var(--line-strong)"
              strokeWidth={1.2}
            />
            <polygon
              points={`${cx},${plotY + 2} ${cx - 4},${plotY + 10} ${cx + 4},${plotY + 10}`}
              fill="var(--line-strong)"
            />
            <text
              x={plotX + side - 8}
              y={cy - 8}
              textAnchor="end"
              fontSize={11}
              fontWeight={700}
              fill="var(--ink)"
              stroke="var(--page-sheet)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              x₁
            </text>
            <text
              x={cx + 8}
              y={plotY + 18}
              fontSize={11}
              fontWeight={700}
              fill="var(--ink)"
              stroke="var(--page-sheet)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              x₂
            </text>
            {[-2, -1, 1, 2].map((i) => (
              <g key={`tick-${i}`} fontSize={9} fontFamily="ui-monospace, monospace" fill="var(--muted)">
                <text
                  x={cx + i * scale}
                  y={cy + 13}
                  textAnchor="middle"
                  stroke="var(--page-sheet)"
                  strokeWidth={2.5}
                  paintOrder="stroke"
                >
                  {i}
                </text>
                <text
                  x={cx - 6}
                  y={cy - i * scale + 3.25}
                  textAnchor="end"
                  stroke="var(--page-sheet)"
                  strokeWidth={2.5}
                  paintOrder="stroke"
                >
                  {i}
                </text>
              </g>
            ))}
          </g>

          {/* Principal axes full lines (y1 along u1, y2 along u2) */}
          <g strokeDasharray="4 4" strokeWidth={1.2} opacity={0.62}>
            <line
              x1={cx - u1x * axisHalf}
              y1={cy + u1y * axisHalf}
              x2={cx + u1x * axisHalf}
              y2={cy - u1y * axisHalf}
              stroke="var(--accent)"
            />
            <line
              x1={cx - u2x * axisHalf}
              y1={cy + u2y * axisHalf}
              x2={cx + u2x * axisHalf}
              y2={cy - u2y * axisHalf}
              stroke={C.blue}
            />
          </g>

          {/* Contours and eigenvectors clipped to plot square */}
          <g clipPath={`url(#${clipId})`}>
            {an.kind === "zero" ? (
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fontSize={12}
                fill="var(--muted)"
              >
                {lang === "en" ? "f ≡ 0: no real level curves" : "f ≡ 0：无实等高线"}
              </text>
            ) : null}
            {renderContours()}
            {renderArrow("u1", cx, cy, u1End[0], u1End[1], "var(--accent)", 2.6)}
            {renderArrow("u2", cx, cy, u2End[0], u2End[1], C.blue, 2.6)}
          </g>

          {/* Eigenvector labels */}
          <g fontSize={11.5} fontWeight={700} fontFamily="ui-monospace, monospace">
            <text
              x={u1End[0] + u1x * 9}
              y={u1End[1] - u1y * 9 + 4}
              textAnchor={u1x >= 0 ? "start" : "end"}
              fill="var(--accent)"
              stroke="var(--page-sheet)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              u₁
            </text>
            <text
              x={u2End[0] + u2x * 9}
              y={u2End[1] - u2y * 9 + 4}
              textAnchor={u2x >= 0 ? "start" : "end"}
              fill={C.blue}
              stroke="var(--page-sheet)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              u₂
            </text>
          </g>

          {/* Rotation angle arc */}
          {Math.abs(an.theta) > 0.012 ? (
            <g>
              <path
                d={`M ${(cx + 24).toFixed(1)} ${cy.toFixed(1)} A 24 24 0 0 ${an.theta >= 0 ? 0 : 1} ${(cx + 24 * an.cosT).toFixed(1)} ${(cy - 24 * an.sinT).toFixed(1)}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={1.7}
              />
              <text
                x={cx + 38 * Math.cos(an.theta / 2)}
                y={cy - 38 * Math.sin(an.theta / 2) + 4}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="var(--accent-ink)"
                stroke="var(--page-sheet)"
                strokeWidth={3}
                paintOrder="stroke"
              >
                θ
              </text>
            </g>
          ) : null}
        </svg>
      </div>
    </InteractiveFrame>
  );
}
