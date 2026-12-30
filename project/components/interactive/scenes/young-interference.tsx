"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { UiText } from "@/components/ui-text";
import { clamp } from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import styles from "../interactive.module.css";

// The visible screen width grows sub-linearly with Δx, so changing λ, d or D
// visibly widens/narrows the fringes while keeping 2–6 orders in view.
const SPAN_SCALE = 4.0;
const SPAN_EXP = 0.7;

function halfSpanForDx(dxMm: number): number {
  return SPAN_SCALE * Math.pow(dxMm, SPAN_EXP);
}

const C = {
  blue: "color-mix(in srgb, var(--ink) 25%, #2480c0)",
  purple: "color-mix(in srgb, var(--ink) 25%, #8a63cc)",
  amber: "color-mix(in srgb, var(--ink) 25%, #d4772e)",
};

const LAMBDA_PRESETS = [
  { nm: 430, zh: "紫 430nm", en: "Violet 430nm" },
  { nm: 532, zh: "绿 532nm", en: "Green 532nm" },
  { nm: 589, zh: "黄 589nm", en: "Yellow 589nm" },
  { nm: 650, zh: "红 650nm", en: "Red 650nm" },
] as const;

function wavelengthToRgb(nm: number): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1;
  } else if (nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm < 510) {
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm < 580) {
    r = Math.pow((nm - 510) / (580 - 510), 1.5);
    g = 1;
  } else if (nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
  } else if (nm <= 780) {
    r = 1;
  }

  let factor = 1;
  if (nm >= 380 && nm < 420) factor = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm > 700 && nm <= 780) factor = 0.3 + (0.7 * (780 - nm)) / 80;

  const adj = (c: number) => Math.round(255 * Math.pow(c * factor, 0.8));
  return [adj(r), adj(g), adj(b)];
}

function formatSigned(v: number, digits = 2): string {
  const eps = 0.5 * Math.pow(10, -digits);
  if (Math.abs(v) < eps) return (0).toFixed(digits);
  return `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(digits)}`;
}

function formatOrder(k: number): string {
  if (k === 0) return "0";
  return k > 0 ? `+${k}` : `−${Math.abs(k)}`;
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

interface YoungLayout {
  stacked: boolean;
  geoX: number;
  geoY: number;
  geoW: number;
  geoH: number;
  plotX: number;
  plotY: number;
  plotW: number;
  plotH: number;
  curveX0: number;
  curveX1: number;
  stripY: number;
  stripH: number;
  curveTop: number;
  axisY: number;
}

function computeLayout(w: number, h: number): YoungLayout {
  const stacked = w < 540;
  const geoX = 0;
  const geoY = 0;
  const geoW = stacked ? w : Math.round(w * 0.39);
  const geoH = stacked ? Math.round(h * 0.4) : h;
  const plotX = stacked ? 0 : geoW + 4;
  const plotY = stacked ? geoH + 4 : 0;
  const plotW = stacked ? w : w - geoW - 4;
  const plotH = stacked ? h - geoH - 4 : h;
  const curveX0 = plotX + 38;
  const curveX1 = Math.max(curveX0 + 80, plotX + plotW - 14);
  const stripY = plotY + 28;
  const stripH = stacked ? 24 : 30;
  const curveTop = stripY + stripH + 14;
  const axisY = Math.max(curveTop + 50, plotY + plotH - 42);
  return {
    stacked,
    geoX,
    geoY,
    geoW,
    geoH,
    plotX,
    plotY,
    plotW,
    plotH,
    curveX0,
    curveX1,
    stripY,
    stripH,
    curveTop,
    axisY,
  };
}

export function YoungInterferenceScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `${uid}-fringe-grad`;
  const glowId = `${uid}-fringe-glow`;
  const curveClipId = `${uid}-curve-clip`;

  const [wrapRef, size] = useStageSize(640, 350);
  const svgRef = useRef<SVGSVGElement>(null);
  const probeDragging = useRef(false);

  const [lambdaNm, setLambdaNm] = useState(532);
  const [slitD, setSlitD] = useState(0.4); // mm
  const [screenD, setScreenD] = useState(1.5); // m
  const [probeXMm, setProbeXMm] = useState(0);

  // Fringe spacing Δx = Dλ/d (all lengths reduced to mm).
  const dx = (screenD * lambdaNm * 1e-3) / slitD; // mm
  const halfSpan = halfSpanForDx(dx); // mm
  const halfCount = halfSpan / dx;
  const xSafe = clamp(probeXMm, -halfSpan, halfSpan);
  const deltaOverLambda = xSafe / dx;
  const phase = 2 * Math.PI * deltaOverLambda;
  const intensityNorm = clamp(Math.cos(Math.PI * deltaOverLambda) ** 2, 0, 1);
  const intensityRel = 4 * intensityNorm;

  const updateParams = (nextLambda: number, nextD: number, nextScreenD: number) => {
    const nextDx = (nextScreenD * nextLambda * 1e-3) / nextD;
    const nextHalf = halfSpanForDx(nextDx);
    setLambdaNm(nextLambda);
    setSlitD(nextD);
    setScreenD(nextScreenD);
    setProbeXMm((prev) => clamp(prev, -nextHalf, nextHalf));
  };

  const updateLambda = (raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    updateParams(clamp(value, 400, 700), slitD, screenD);
  };

  const updateSlitD = (raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    updateParams(lambdaNm, clamp(value, 0.2, 1.2), screenD);
  };

  const updateScreenD = (raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    updateParams(lambdaNm, slitD, clamp(value, 0.8, 2.4));
  };

  const resetAll = () => {
    setLambdaNm(532);
    setSlitD(0.4);
    setScreenD(1.5);
    setProbeXMm(0);
  };

  const { w, h } = size;
  const layout = computeLayout(w, h);

  const mapX = (x: number) =>
    layout.curveX0 +
    ((x + halfSpan) / (2 * halfSpan)) * (layout.curveX1 - layout.curveX0);
  const mapIntensityY = (val: number) =>
    layout.axisY - clamp(val, 0, 1) * (layout.axisY - layout.curveTop);

  const updateProbeFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const localX = (clientX - rect.left) * (w / rect.width);
    const ratio = clamp(
      (localX - layout.curveX0) / (layout.curveX1 - layout.curveX0),
      0,
      1,
    );
    const next = -halfSpan + ratio * 2 * halfSpan;
    setProbeXMm(Number(next.toFixed(4)));
  };

  const rgb = wavelengthToRgb(lambdaNm);
  const gradientStops: ReactNode[] = [];
  for (let i = 0; i <= 160; i++) {
    const u = i / 160;
    const order = -halfCount + 2 * halfCount * u;
    const k = Math.cos(Math.PI * order) ** 2;
    const scale = 0.03 + 0.97 * Math.pow(k, 1.25);
    gradientStops.push(
      <stop
        key={i}
        offset={`${(u * 100).toFixed(2)}%`}
        stopColor={`rgb(${Math.round(rgb[0] * scale)},${Math.round(rgb[1] * scale)},${Math.round(rgb[2] * scale)})`}
      />,
    );
  }

  // Intensity curve and shaded area, aligned to the fringe strip above it.
  const curvePts: Array<[number, number]> = [];
  for (let i = 0; i <= 260; i++) {
    const xv = -halfSpan + (2 * halfSpan * i) / 260;
    const norm = Math.cos(Math.PI * xv / dx) ** 2;
    curvePts.push([mapX(xv), mapIntensityY(norm)]);
  }
  const curvePath = curvePts
    .map(([px, py], i) => `${i === 0 ? "M" : "L"}${px.toFixed(1)} ${py.toFixed(1)}`)
    .join(" ");
  const areaPath = `${curvePath} L ${layout.curveX1.toFixed(1)} ${layout.axisY.toFixed(1)} L ${layout.curveX0.toFixed(1)} ${layout.axisY.toFixed(1)} Z`;

  const probeScreenX = mapX(xSafe);
  const probeCurveY = mapIntensityY(intensityNorm);

  // Geometry panel
  const geoX = layout.geoX;
  const geoY = layout.geoY;
  const geoW = layout.geoW;
  const geoH = layout.geoH;
  const titleYGeo = geoY + 14;
  const slitX = geoX + Math.max(46, geoW * 0.25);
  const screenX = geoX + geoW - 26;
  const cy = geoY + geoH * 0.54;
  const slitGap = clamp(geoH * 0.22, 26, 46);
  const pMax = Math.min(geoH * 0.26, 46);
  const halfBarrier = Math.max(slitGap / 2 + 26, pMax + 12);
  const barrierTop = cy - halfBarrier;
  const barrierBottom = cy + halfBarrier;
  const screenTop = cy - pMax - 10;
  const screenBottom = cy + pMax + 10;
  const s1y = cy - slitGap / 2;
  const s2y = cy + slitGap / 2;
  const py = clamp(cy - (xSafe / halfSpan) * pMax, screenTop + 6, screenBottom - 6);

  const rayDx = screenX - slitX;
  const rayDy = py - s2y;
  const rayLen2 = rayDx * rayDx + rayDy * rayDy;
  const footT = rayLen2 > 1 ? ((s1y - s2y) * rayDy) / rayLen2 : -1;
  const ray1Dy = py - s1y;
  const ray1Len2 = rayDx * rayDx + ray1Dy * ray1Dy;
  const foot1T = ray1Len2 > 1 ? ((s2y - s1y) * ray1Dy) / ray1Len2 : -1;
  const showFoot = footT > 0.002 && footT < 0.95;
  const showFoot1 = !showFoot && foot1T > 0.002 && foot1T < 0.95;
  const footX = showFoot ? slitX + footT * rayDx : slitX + foot1T * rayDx;
  const footY = showFoot ? s2y + footT * rayDy : s1y + foot1T * ray1Dy;
  const yDim = geoY + geoH - 14;

  const signedM = formatSigned(deltaOverLambda, 2);
  const xDigits = dx < 1 ? 3 : 2;
  const xClean = Math.abs(xSafe) < 0.5 * Math.pow(10, -xDigits) ? 0 : xSafe;

  const brightK = Math.round(deltaOverLambda);
  let fringeZh: string;
  let fringeEn: string;
  if (intensityNorm > 0.9975) {
    fringeZh = `明纹 k = ${formatOrder(brightK)}`;
    fringeEn = `bright k = ${formatOrder(brightK)}`;
  } else if (intensityNorm < 0.0025) {
    fringeZh = "暗纹";
    fringeEn = "dark fringe";
  } else {
    fringeZh = "明暗过渡";
    fringeEn = "intermediate";
  }

  const readoutText = `Δx = ${dx.toFixed(3)} mm · x = ${formatSigned(xSafe, xDigits)} mm · δ = ${signedM}λ · I/I₀ = ${intensityRel.toFixed(2)}`;
  const probeText =
    lang === "en"
      ? `Δφ = ${formatSigned(phase, 2)} rad · order x/Δx = ${signedM} (${fringeEn}) · Drag the fringe strip or curve to move probe P`
      : `Δφ = ${formatSigned(phase, 2)} rad · 序次 x/Δx = ${signedM}（${fringeZh}）· 拖动条纹或光强曲线移动探测点 P`;

  const ariaDesc =
    lang === "en"
      ? `Young's double-slit interference: wavelength ${Math.round(lambdaNm)} nm, slit spacing ${slitD.toFixed(2)} mm, screen distance ${screenD.toFixed(2)} m; fringe spacing ${dx.toFixed(3)} mm, probe at ${xClean.toFixed(xDigits)} mm, relative intensity ${intensityRel.toFixed(2)}.`
      : `杨氏双缝干涉：波长 ${Math.round(lambdaNm)} 纳米，缝距 ${slitD.toFixed(2)} 毫米，屏距 ${screenD.toFixed(1)} 米；条纹间距 ${dx.toFixed(3)} 毫米，探测点 ${xClean.toFixed(xDigits)} 毫米，相对光强 ${intensityRel.toFixed(2)}。`;

  const pctLambda = ((lambdaNm - 400) / 300) * 100;
  const pctD = ((slitD - 0.2) / 1.0) * 100;
  const pctScreenD = ((screenD - 0.8) / 1.6) * 100;
  const pctProbe = ((xSafe + halfSpan) / (2 * halfSpan)) * 100;
  const xStep = halfSpan > 10 ? 0.05 : halfSpan > 4 ? 0.02 : 0.01;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "杨氏双缝干涉条纹与光强分布",
        en: "Young's Double-Slit Interference Fringes & Intensity",
      }}
      stageHeight={350}
      mobileStageHeight={400}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          <label className={styles.sliderLabel}>
            <span>λ</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pctLambda}%` } as CSSProperties}
              min={400}
              max={700}
              step={1}
              value={lambdaNm}
              onChange={(e) => updateLambda(e.target.value)}
              {...uiLabel("调节波长 λ", "Adjust wavelength λ")}
            />
            <span className={styles.sliderVal}>{Math.round(lambdaNm)} nm</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>d</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pctD}%` } as CSSProperties}
              min={0.2}
              max={1.2}
              step={0.01}
              value={slitD}
              onChange={(e) => updateSlitD(e.target.value)}
              {...uiLabel("调节双缝间距 d", "Adjust slit spacing d")}
            />
            <span className={styles.sliderVal}>{slitD.toFixed(2)} mm</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>D</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pctScreenD}%` } as CSSProperties}
              min={0.8}
              max={2.4}
              step={0.02}
              value={screenD}
              onChange={(e) => updateScreenD(e.target.value)}
              {...uiLabel("调节双缝到屏的距离 D", "Adjust screen distance D")}
            />
            <span className={styles.sliderVal}>{screenD.toFixed(2)} m</span>
          </label>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("波长预设", "Wavelength presets")}>
            {LAMBDA_PRESETS.map((preset) => (
              <button
                key={preset.nm}
                type="button"
                className={styles.btn}
                aria-pressed={Math.round(lambdaNm) === preset.nm}
                onClick={() => updateParams(preset.nm, slitD, screenD)}
              >
                <UiText zh={preset.zh} en={preset.en} />
              </button>
            ))}
          </div>
          <label className={styles.sliderLabel}>
            <span>P: x</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pctProbe}%` } as CSSProperties}
              min={-halfSpan}
              max={halfSpan}
              step={xStep}
              value={xSafe}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (Number.isFinite(value)) setProbeXMm(clamp(value, -halfSpan, halfSpan));
              }}
              {...uiLabel("移动屏上探测点 P 的位置 x", "Move probe position x on the screen")}
            />
            <span className={styles.sliderVal}>{formatSigned(xSafe, xDigits)} mm</span>
          </label>
          <button type="button" className={styles.btn} onClick={resetAll}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      probe={probeText}
      readout={readoutText}
    >
      <div ref={wrapRef} style={{ width: "100%", height: "100%" }}>
        <svg
          ref={svgRef}
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={ariaDesc}
          style={{ display: "block", fontFamily: "var(--sans)" }}
        >
          <defs>
            <clipPath id={curveClipId}>
              <rect
                x={layout.curveX0}
                y={layout.curveTop}
                width={layout.curveX1 - layout.curveX0}
                height={Math.max(1, layout.axisY - layout.curveTop)}
              />
            </clipPath>
            <linearGradient
              id={gradId}
              x1={layout.curveX0}
              y1="0"
              x2={layout.curveX1}
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              {gradientStops}
            </linearGradient>
            <filter
              id={glowId}
              x="-6%"
              y="-40%"
              width="112%"
              height="180%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x={0} y={0} width={w} height={h} fill="var(--page-sheet)" />

          {/* ---------- Geometry schematic ---------- */}
          <g>
            <text x={geoX + 10} y={titleYGeo} fontSize={10.5} fontWeight={600} fill="var(--muted)">
              {lang === "en" ? "Double-slit geometry" : "双缝干涉光路"}
            </text>
            <text
              x={geoX + geoW - 10}
              y={titleYGeo}
              textAnchor="end"
              fontSize={10.5}
              fontWeight={700}
              fontFamily="ui-monospace, monospace"
              fill="var(--accent-ink)"
            >
              δ = r₂ − r₁ ≈ {signedM}λ
            </text>

            {/* Incoming coherent light arrow */}
            <g>
              <line
                x1={geoX + 12}
                y1={cy}
                x2={slitX - 24}
                y2={cy}
                stroke={C.amber}
                strokeWidth={1.5}
              />
              <polygon
                points={`${slitX - 20},${cy} ${slitX - 28},${cy - 3.6} ${slitX - 28},${cy + 3.6}`}
                fill={C.amber}
              />
            </g>

            {/* Barrier with two slits */}
            <g stroke="var(--ink)" strokeWidth={2.2} opacity={0.78}>
              <line x1={slitX} y1={barrierTop} x2={slitX} y2={s1y - 5} />
              <line x1={slitX} y1={s1y + 5} x2={slitX} y2={s2y - 5} />
              <line x1={slitX} y1={s2y + 5} x2={slitX} y2={barrierBottom} />
            </g>
            <circle cx={slitX} cy={s1y} r={3.4} fill={C.blue} />
            <circle cx={slitX} cy={s2y} r={3.4} fill={C.purple} />
            <text
              x={slitX - 10}
              y={s1y - 3}
              textAnchor="end"
              fontSize={10.5}
              fontWeight={700}
              fontFamily="ui-monospace, monospace"
              fill={C.blue}
            >
              S₁
            </text>
            <text
              x={slitX - 10}
              y={s2y + 11}
              textAnchor="end"
              fontSize={10.5}
              fontWeight={700}
              fontFamily="ui-monospace, monospace"
              fill={C.purple}
            >
              S₂
            </text>

            {/* Screen, optical axis and probe P */}
            <line
              x1={screenX}
              y1={screenTop}
              x2={screenX}
              y2={screenBottom}
              stroke="var(--ink)"
              strokeWidth={2.2}
            />
            <line
              x1={slitX}
              y1={cy}
              x2={screenX}
              y2={cy}
              stroke="var(--rule)"
              strokeWidth={1.2}
              strokeDasharray="4 4"
            />
            <line
              x1={slitX}
              y1={s1y}
              x2={screenX}
              y2={py}
              stroke={C.blue}
              strokeWidth={1.5}
              opacity={0.88}
            />
            <line
              x1={slitX}
              y1={s2y}
              x2={screenX}
              y2={py}
              stroke={C.purple}
              strokeWidth={1.5}
              opacity={0.88}
            />

            {/* Path-difference construction: perpendicular foot on the longer ray */}
            {showFoot ? (
              <g>
                <line
                  x1={slitX}
                  y1={s1y}
                  x2={footX}
                  y2={footY}
                  stroke="var(--faint)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <line
                  x1={slitX}
                  y1={s2y}
                  x2={footX}
                  y2={footY}
                  stroke={C.amber}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </g>
            ) : showFoot1 ? (
              <g>
                <line
                  x1={slitX}
                  y1={s2y}
                  x2={footX}
                  y2={footY}
                  stroke="var(--faint)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <line
                  x1={slitX}
                  y1={s1y}
                  x2={footX}
                  y2={footY}
                  stroke={C.amber}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </g>
            ) : null}

            <circle
              cx={screenX}
              cy={py}
              r={4.6}
              fill={C.blue}
              stroke="var(--page-sheet)"
              strokeWidth={1.5}
            />
            <text
              x={screenX + 6}
              y={py + 4}
              fontSize={10.5}
              fontWeight={700}
              fontFamily="ui-monospace, monospace"
              fill="var(--ink)"
              stroke="var(--page-sheet)"
              strokeWidth={2.5}
              paintOrder="stroke"
            >
              P
            </text>
            <text
              x={screenX + 6}
              y={Math.min(geoY + geoH - 6, screenBottom + 13)}
              fontSize={10}
              fontFamily="ui-monospace, monospace"
              fill="var(--muted)"
            >
              O
            </text>

            {/* Screen distance dimension line */}
            <g>
              <line
                x1={slitX}
                y1={yDim}
                x2={screenX}
                y2={yDim}
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
              <line x1={slitX} y1={yDim - 4} x2={slitX} y2={yDim + 4} stroke="var(--line-strong)" strokeWidth={1} />
              <line
                x1={screenX}
                y1={yDim - 4}
                x2={screenX}
                y2={yDim + 4}
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
              <text
                x={(slitX + screenX) / 2}
                y={yDim - 5}
                textAnchor="middle"
                fontSize={9.5}
                fontFamily="ui-monospace, monospace"
                fill="var(--muted)"
              >
                D = {screenD.toFixed(2)} m
              </text>
            </g>
          </g>

          {/* ---------- Fringe strip + intensity curve ---------- */}
          <g>
            <text
              x={layout.plotX + 12}
              y={layout.plotY + 14}
              fontSize={10.5}
              fontWeight={600}
              fill="var(--muted)"
            >
              {lang === "en"
                ? "Screen fringes & intensity I(x)/4I₀"
                : "屏上干涉条纹与光强 I(x)/4I₀"}
            </text>

            <rect
              x={layout.curveX0}
              y={layout.stripY}
              width={layout.curveX1 - layout.curveX0}
              height={layout.stripH}
              rx={6}
              fill={`url(#${gradId})`}
              filter={`url(#${glowId})`}
            />
            <rect
              x={layout.curveX0}
              y={layout.stripY}
              width={layout.curveX1 - layout.curveX0}
              height={layout.stripH}
              rx={6}
              fill="none"
              stroke="var(--line-strong)"
              strokeWidth={1}
            />

            {/* Intensity grid and axis */}
            <g>
              <line
                x1={layout.curveX0}
                y1={mapIntensityY(1)}
                x2={layout.curveX1}
                y2={mapIntensityY(1)}
                stroke="var(--rule)"
                strokeWidth={1}
              />
              <line
                x1={layout.curveX0}
                y1={mapIntensityY(0.5)}
                x2={layout.curveX1}
                y2={mapIntensityY(0.5)}
                stroke="var(--rule)"
                strokeWidth={1}
              />
              <line
                x1={layout.curveX0}
                y1={layout.axisY}
                x2={layout.curveX1}
                y2={layout.axisY}
                stroke="var(--line-strong)"
                strokeWidth={1.2}
              />
              {[
                [1, "1"],
                [0.5, "½"],
                [0, "0"],
              ].map(([val, label]) => (
                <text
                  key={String(label)}
                  x={layout.curveX0 - 7}
                  y={mapIntensityY(Number(val)) + 3.5}
                  textAnchor="end"
                  fontSize={9.5}
                  fontFamily="ui-monospace, monospace"
                  fill="var(--muted)"
                >
                  {label}
                </text>
              ))}
            </g>

            {/* Bright-fringe order guides and labels */}
            {Array.from(
              { length: 2 * Math.floor(halfCount + 1e-9) + 1 },
              (_, i) => i - Math.floor(halfCount + 1e-9),
            ).map((k) => {
              const xk = k * dx;
              if (Math.abs(xk) > halfSpan * 1.001) return null;
              const sx = mapX(xk);
              return (
                <g key={`order-${k}`}>
                  <line
                    x1={sx}
                    y1={layout.curveTop}
                    x2={sx}
                    y2={layout.axisY}
                    stroke="var(--rule)"
                    strokeWidth={1}
                    strokeDasharray={k === 0 ? undefined : "2 4"}
                    opacity={k === 0 ? 0.7 : 0.85}
                  />
                  <line
                    x1={sx}
                    y1={layout.axisY}
                    x2={sx}
                    y2={layout.axisY + 4}
                    stroke="var(--line-strong)"
                    strokeWidth={1}
                  />
                  <text
                    x={sx}
                    y={layout.axisY + 16}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="ui-monospace, monospace"
                    fill={k === 0 ? "var(--accent-ink)" : "var(--muted)"}
                    fontWeight={k === 0 ? 700 : 500}
                  >
                    {formatOrder(k)}
                  </text>
                </g>
              );
            })}

            {/* Δx bracket between k = 0 and k = 1 */}
            <g>
              <line
                x1={mapX(0)}
                y1={layout.axisY + 24}
                x2={mapX(dx)}
                y2={layout.axisY + 24}
                stroke="var(--accent)"
                strokeWidth={1.2}
              />
              <line
                x1={mapX(0)}
                y1={layout.axisY + 20}
                x2={mapX(0)}
                y2={layout.axisY + 28}
                stroke="var(--accent)"
                strokeWidth={1.2}
              />
              <line
                x1={mapX(dx)}
                y1={layout.axisY + 20}
                x2={mapX(dx)}
                y2={layout.axisY + 28}
                stroke="var(--accent)"
                strokeWidth={1.2}
              />
              <text
                x={(mapX(0) + mapX(dx)) / 2}
                y={layout.axisY + 37}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fontFamily="ui-monospace, monospace"
                fill="var(--accent-ink)"
              >
                Δx = {dx.toFixed(dx < 1 ? 3 : 2)} mm
              </text>
            </g>

            {/* Intensity area + curve */}
            <g clipPath={`url(#${curveClipId})`}>
              <path d={areaPath} fill="color-mix(in srgb, var(--accent) 12%, transparent)" />
              <path
                d={curvePath}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2.4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>

            {/* Probe marker line and dot */}
            <line
              x1={probeScreenX}
              y1={layout.stripY - 3}
              x2={probeScreenX}
              y2={layout.axisY}
              stroke={C.blue}
              strokeWidth={1.2}
              strokeDasharray="4 3"
              opacity={0.78}
            />
            <polygon
              points={`${(probeScreenX - 4).toFixed(1)},${layout.stripY - 6} ${(probeScreenX + 4).toFixed(1)},${layout.stripY - 6} ${probeScreenX.toFixed(1)},${layout.stripY + 1}`}
              fill={C.blue}
            />
            <circle
              cx={probeScreenX}
              cy={probeCurveY}
              r={5}
              fill={C.blue}
              stroke="var(--page-sheet)"
              strokeWidth={1.8}
            />

            {/* Drag surface for probe x */}
            <rect
              x={layout.curveX0}
              y={layout.stripY - 8}
              width={layout.curveX1 - layout.curveX0}
              height={layout.axisY - layout.stripY + 12}
              fill="transparent"
              pointerEvents="all"
              style={{ cursor: 'url("/brand/cursor-resize-ew.svg") 14 14, ew-resize', touchAction: "pan-y" }}
              onPointerDown={(e) => {
                probeDragging.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateProbeFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (probeDragging.current) updateProbeFromClientX(e.clientX);
              }}
              onPointerUp={(e) => {
                probeDragging.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onPointerCancel={(e) => {
                probeDragging.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onLostPointerCapture={() => {
                probeDragging.current = false;
              }}
            />
          </g>
        </svg>
      </div>
    </InteractiveFrame>
  );
}
