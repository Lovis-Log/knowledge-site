"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { UiText } from "@/components/ui-text";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import frameStyles from "../interactive.module.css";
import styles from "./physics-scenes.module.css";
import { useSvgDrag } from "./physics-drag";
import {
  SLIT,
  clampSlitUm,
  domainHalfWidthMm,
  intensityAtSlit,
  slitRatio,
  slitSummary,
  type SlitSummary,
} from "./slit-width-model";

const MINUS = "\u2212";
const VB_W = 400;
const VB_H = 248;
const SLIT_CX = 200;
const JAW_Y = 32;
const JAW_H = 26;
const JAW_LEFT = 96;
const JAW_RIGHT = 304;
const GAP_MIN = 6;
const GAP_MAX = 100;
const KNOB_OFFSET = 12;
const PLOT_L = 46;
const PLOT_R = 372;
const PLOT_T = 118;
const PLOT_B = 214;
const PLOT_CX = (PLOT_L + PLOT_R) / 2;
const HALF_PX = (PLOT_R - PLOT_L) / 2;
const DOMAIN_RAD = (SLIT.domainDeg * Math.PI) / 180;
const DEG_TICKS = [-5, -2.5, 0, 2.5, 5];

function xOfTheta(thetaRad: number): number {
  return PLOT_CX + (thetaRad / DOMAIN_RAD) * HALF_PX;
}

function yOfIntensity(intensity: number): number {
  return PLOT_B - intensity * (PLOT_B - PLOT_T);
}

function gapPx(aUm: number): number {
  return GAP_MIN + ((aUm - SLIT.aMinUm) / (SLIT.aMaxUm - SLIT.aMinUm)) * (GAP_MAX - GAP_MIN);
}

function degreeLabel(value: number): string {
  return (value < 0 ? MINUS + Math.abs(value) : String(value)) + "°";
}

function curvePath(aUm: number): string {
  const fringes = Math.floor(Math.sin(DOMAIN_RAD) / slitRatio(aUm));
  const count = Math.min(1200, Math.max(160, Math.ceil(Math.max(1, fringes) * 14)));
  let d = "";
  for (let i = 0; i <= count; i += 1) {
    const theta = -DOMAIN_RAD + (2 * DOMAIN_RAD * i) / count;
    const x = xOfTheta(theta);
    const y = yOfIntensity(intensityAtSlit(theta, aUm));
    d += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

function describeSlit(summary: SlitSummary): { zh: string; en: string } {
  const a = summary.aMm.toFixed(3);
  const theta = summary.thetaDarkDeg.toFixed(3);
  const width = summary.centralWidthMm.toFixed(2);
  const core = {
    zh: `缝宽 a = ${a} mm：一级暗纹 θ₁ = ${theta}°，中央亮纹线宽 Δy = ${width} mm。`,
    en: `Slit width a = ${a} mm: first dark fringe θ₁ = ${theta}°, central maximum width Δy = ${width} mm. `,
  };
  if (summary.insideDomain) {
    return {
      zh: `${core.zh}一级暗纹在 ±${SLIT.domainDeg}° 有效角域内。`,
      en: `${core.en}The first dark fringe lies inside the ±${SLIT.domainDeg}° valid angular domain.`,
    };
  }
  return {
    zh: `${core.zh}一级暗纹超出 ±${SLIT.domainDeg}° 有效角域，屏上看不到暗纹。`,
    en: `${core.en}The first dark fringe lies outside the ±${SLIT.domainDeg}° valid angular domain and is not visible on the screen.`,
  };
}

export function SlitWidthScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const say = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const [aUm, setAUm] = useState<number>(SLIT.defaultAUm);
  const aRef = useRef(aUm);
  aRef.current = aUm;
  const [announce, setAnnounce] = useState<{ zh: string; en: string }>({ zh: "", en: "" });
  const [focused, setFocused] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<SVGGElement>(null);
  const idPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const plotClipId = `slit-plot-${idPrefix}`;

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const applyA = (raw: number) => {
    const next = clampSlitUm(raw);
    if (next !== aRef.current) {
      aRef.current = next;
      setAUm(next);
    }
    return next;
  };

  const commitAnnouncement = () => {
    setAnnounce(describeSlit(slitSummary(aRef.current)));
  };

  const reset = () => {
    aRef.current = SLIT.defaultAUm;
    setAUm(SLIT.defaultAUm);
    const summary = slitSummary(SLIT.defaultAUm);
    setAnnounce({
      zh: `已复位到 a = ${summary.aMm.toFixed(3)} mm：一级暗纹 θ₁ = ${summary.thetaDarkDeg.toFixed(3)}°，中央亮纹线宽 ${summary.centralWidthMm.toFixed(2)} mm。`,
      en: `Reset to a = ${summary.aMm.toFixed(3)} mm: first dark fringe θ₁ = ${summary.thetaDarkDeg.toFixed(3)}°, central maximum width ${summary.centralWidthMm.toFixed(2)} mm.`,
    });
  };

  const drag = useSvgDrag<number>({
    svgRef,
    handleRef,
    snapshot: () => aRef.current,
    restore: (state) => {
      aRef.current = state;
      setAUm(state);
    },
    onMove: (clientX, _clientY, rect) => {
      const svgX = ((clientX - rect.left) / rect.width) * VB_W;
      const gap = 2 * (svgX - KNOB_OFFSET - SLIT_CX);
      const raw = SLIT.aMinUm + ((gap - GAP_MIN) / (GAP_MAX - GAP_MIN)) * (SLIT.aMaxUm - SLIT.aMinUm);
      applyA(raw);
    },
    onCommit: commitAnnouncement,
  });

  const onHandleKeyDown = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? 50 : SLIT.aStepUm;
    const current = aRef.current;
    let target: number | null = null;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        target = current - step;
        break;
      case "ArrowRight":
      case "ArrowUp":
        target = current + step;
        break;
      case "PageDown":
        target = current - 50;
        break;
      case "PageUp":
        target = current + 50;
        break;
      case "Home":
        target = SLIT.aMinUm;
        break;
      case "End":
        target = SLIT.aMaxUm;
        break;
      default:
        break;
    }
    if (target === null) return;
    event.preventDefault();
    applyA(target);
    commitAnnouncement();
  };

  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.key !== "r" && event.key !== "R") || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === "TEXTAREA" || (target.tagName === "INPUT" && (target as HTMLInputElement).type !== "range"))) {
      return;
    }
    event.preventDefault();
    reset();
  };

  const summary = slitSummary(aUm);
  const gap = gapPx(aUm);
  const innerLeft = SLIT_CX - gap / 2;
  const innerRight = SLIT_CX + gap / 2;
  const knobX = innerRight + KNOB_OFFSET;
  const knobY = JAW_Y + JAW_H / 2;
  const percent = ((aUm - SLIT.aMinUm) / (SLIT.aMaxUm - SLIT.aMinUm)) * 100;
  const thetaExact = (summary.thetaDarkDeg * Math.PI) / 180;
  const darkXR = xOfTheta(thetaExact);
  const darkXL = xOfTheta(-thetaExact);
  const rightLabelAnchoredEnd = darkXR > PLOT_R - 40;
  const halfMm = domainHalfWidthMm();
  const path = curvePath(aUm);
  const errorPct = summary.nearAxisErrorPct.toFixed(3);
  const aValue = `${summary.aMm.toFixed(3)} mm`;

  const toolbar = (
    <div className={styles.toolbar}>
      <div className={styles.group}>
        {SLIT.presetsUm.map((preset) => (
          <button
            key={preset}
            type="button"
            className={frameStyles.btn}
            aria-pressed={aUm === preset}
            onClick={() => {
              applyA(preset);
              commitAnnouncement();
            }}
          >
            {(preset / 1000).toFixed(3)} mm
          </button>
        ))}
        <button type="button" className={frameStyles.btn} onClick={reset}>
          <UiText zh="复位" en="Reset" />
        </button>
      </div>
      <label className={styles.sliderLabel}>
        <span className={styles.sliderText}>
          <UiText zh="缝宽 a" en="Slit width a" />
        </span>
        <input
          type="range"
          className={styles.slider}
          min={SLIT.aMinUm}
          max={SLIT.aMaxUm}
          step={SLIT.aStepUm}
          value={aUm}
          onChange={(event) => applyA(Number(event.target.value))}
          onPointerUp={commitAnnouncement}
          onKeyUp={(event) => {
            if (event.key.startsWith("Arrow") || ["Home", "End", "PageUp", "PageDown"].includes(event.key)) commitAnnouncement();
          }}
          aria-label={say("缝宽 a（微米）", "Slit width a (micrometres)")}
          aria-valuetext={say(`a = ${aValue}`, `a = ${aValue}`)}
          style={{ "--pct": `${percent}%` } as CSSProperties}
        />
        <span className={styles.sliderVal}>{aValue}</span>
      </label>
    </div>
  );

  return (
    <div onKeyDown={onRootKeyDown}>
      <InteractiveFrame
        sceneId={sceneId}
        title={{ zh: "缩小缝宽：一级暗纹与中央亮纹", en: "Narrowing the Slit: First Dark Fringe and Central Maximum" }}
        inline
        stageHeight="auto"
        toolbar={toolbar}
        announcement={<UiText zh={announce.zh} en={announce.en} />}
      >
        <div className={styles.root}>
          <div className={styles.stage}>
            <div className={styles.figure}>
              <svg
                ref={svgRef}
                className={styles.svg}
                viewBox={`0 0 ${VB_W} ${VB_H}`}
                role="group"
                aria-label={say(
                  "单缝衍射：上方单缝示意可拖动右边缘改变缝宽；下方光强曲线在 ±5° 有效角域内，青绿色带为中央亮纹，陶砖色虚线为一级暗纹。",
                  "Single-slit diffraction: drag the right edge of the slit diagram above to change the width; below, the intensity curve sits inside the ±5° valid angular domain, the teal band marks the central maximum and the clay dashed lines mark the first dark fringes.",
                )}
              >
                <defs>
                  <clipPath id={plotClipId}>
                    <rect x={PLOT_L} y={PLOT_T} width={PLOT_R - PLOT_L} height={PLOT_B - PLOT_T} />
                  </clipPath>
                </defs>
                <g aria-hidden="true">
                  <text className={styles.mutedLabel} x={14} y={18}>
                    {say("缝宽 a（示意）", "Slit width a")}
                  </text>
                  <text className={`${styles.label} ${styles.haloText}`} x={386} y={20} textAnchor="end">
                    a = {aValue}
                  </text>

                  <line className={styles.gridDash} x1={SLIT_CX} x2={SLIT_CX} y1={JAW_Y - 6} y2={JAW_Y + JAW_H + 8} />
                  <rect className={styles.jaw} x={JAW_LEFT} y={JAW_Y} width={Math.max(0, innerLeft - JAW_LEFT)} height={JAW_H} rx={2} />
                  <rect className={styles.jaw} x={innerRight} y={JAW_Y} width={Math.max(0, JAW_RIGHT - innerRight)} height={JAW_H} rx={2} />

                  <text className={styles.mutedLabel} x={14} y={88} textAnchor="start">
                    {say(`有效角域 |θ| ≤ ${SLIT.domainDeg}°`, `Valid domain |θ| ≤ ${SLIT.domainDeg}°`)}
                  </text>
                  <text className={styles.mutedLabel} x={14} y={108} textAnchor="start">
                    {say("近轴：sinθ ≈ tanθ ≈ θ", "paraxial: sinθ ≈ tanθ ≈ θ")}
                  </text>

                  <rect
                    className={styles.fPosBand}
                    x={summary.insideDomain ? darkXL : PLOT_L}
                    y={PLOT_T}
                    width={summary.insideDomain ? darkXR - darkXL : PLOT_R - PLOT_L}
                    height={PLOT_B - PLOT_T}
                  />
                  {[0, 0.5, 1].map((level) => (
                    <g key={level}>
                      <line className={styles.grid} x1={PLOT_L} x2={PLOT_R} y1={yOfIntensity(level)} y2={yOfIntensity(level)} />
                      <text className={styles.tickText} x={PLOT_L - 7} y={yOfIntensity(level) + 6} textAnchor="end">
                        {level === 0 ? "0" : level.toFixed(1)}
                      </text>
                    </g>
                  ))}
                  <text className={styles.mutedLabel} x={PLOT_L - 7} y={146} textAnchor="end">
                    I
                  </text>

                  <line className={styles.thinAxis} x1={PLOT_L} x2={PLOT_R} y1={PLOT_B} y2={PLOT_B} />
                  <line className={styles.thinAxis} x1={PLOT_L} x2={PLOT_L} y1={PLOT_B} y2={PLOT_T - 4} />
                  {DEG_TICKS.map((deg) => {
                    const x = PLOT_CX + (deg / SLIT.domainDeg) * HALF_PX;
                    return (
                      <g key={deg}>
                        <line className={styles.gridDash} x1={x} x2={x} y1={PLOT_B} y2={PLOT_B + 5} />
                        <text className={styles.tickText} x={x} y={236} textAnchor="middle">
                          {degreeLabel(deg)}
                        </text>
                      </g>
                    );
                  })}

                  <g clipPath={`url(#${plotClipId})`}>
                    <path className={styles.sPos} d={path} fill="none" strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
                  </g>

                  {summary.insideDomain ? (
                    <g>
                      <line className={styles.sNeg} x1={darkXL} x2={darkXL} y1={PLOT_T} y2={PLOT_B + 4} strokeWidth={2} strokeDasharray="5 4" />
                      <line className={styles.sNeg} x1={darkXR} x2={darkXR} y1={PLOT_T} y2={PLOT_B + 4} strokeWidth={2} strokeDasharray="5 4" />
                      <text
                        className={`${styles.areaLabel} ${styles.tNeg} ${styles.haloText}`}
                        x={darkXL - PLOT_L > 40 ? darkXL - 5 : darkXL + 5}
                        y={PLOT_T + 20}
                        textAnchor={darkXL - PLOT_L > 40 ? "end" : "start"}
                      >
                        {MINUS}θ₁
                      </text>
                      <text
                        className={`${styles.areaLabel} ${styles.tNeg} ${styles.haloText}`}
                        x={rightLabelAnchoredEnd ? darkXR - 5 : darkXR + 5}
                        y={PLOT_T + 20}
                        textAnchor={rightLabelAnchoredEnd ? "end" : "start"}
                      >
                        +θ₁
                      </text>
                    </g>
                  ) : (
                    <g>
                      <polygon className={styles.fNeg} points={`${PLOT_L - 8},${PLOT_T + 10} ${PLOT_L + 4},${PLOT_T + 4} ${PLOT_L + 4},${PLOT_T + 16}`} />
                      <polygon className={styles.fNeg} points={`${PLOT_R + 8},${PLOT_T + 10} ${PLOT_R - 4},${PLOT_T + 4} ${PLOT_R - 4},${PLOT_T + 16}`} />
                    </g>
                  )}
                </g>

                <g
                  ref={handleRef}
                  {...drag.handlers}
                  className={styles.handle}
                  role="slider"
                  tabIndex={0}
                  aria-orientation="horizontal"
                  aria-label={say("拖动右缝边缘或按方向键改变缝宽 a", "Drag the right slit edge or use the arrow keys to change the slit width a")}
                  aria-valuemin={SLIT.aMinUm}
                  aria-valuemax={SLIT.aMaxUm}
                  aria-valuenow={aUm}
                  aria-valuetext={say(
                    `a = ${aValue}，一级暗纹 ${summary.thetaDarkDeg.toFixed(3)}°${summary.insideDomain ? "" : "（超出有效角域）"}`,
                    `a = ${aValue}, first dark fringe ${summary.thetaDarkDeg.toFixed(3)}°${summary.insideDomain ? "" : " (outside the valid angular domain)"}`,
                  )}
                  onKeyDown={onHandleKeyDown}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                >
                  <circle className={styles.halo} cx={knobX} cy={knobY} r={18} />
                  {focused && <circle className={styles.focusRing} cx={knobX} cy={knobY} r={11} />}
                  <circle className={styles.ring} cx={knobX} cy={knobY} r={6.6} />
                  <circle className={styles.knob} cx={knobX} cy={knobY} r={4.8} />
                  <g transform={`translate(${knobX} ${knobY})`}>
                    <path
                      className={styles.knobMark}
                      d="M-3 0 H3 M-3 0 L-1.6 -1.3 M-3 0 L-1.6 1.3 M3 0 L1.6 -1.3 M3 0 L1.6 1.3"
                    />
                  </g>
                  <circle className={styles.hit} cx={knobX} cy={knobY} r={34} />
                </g>
              </svg>
            </div>

            <div className={styles.panel}>
              <ul className={styles.legend}>
                <li className={styles.legendItem}>
                  <span className={styles.swatchBand} aria-hidden="true" />
                  <UiText zh="中央亮纹（±y₁ 之间）" en="Central maximum (within ±y₁)" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.swatchDashed} ${styles.noteNeg}`} aria-hidden="true" />
                  <UiText zh="一级暗纹" en="First dark fringe" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.notePos}`} aria-hidden="true" />
                  <UiText zh="光强曲线" en="Intensity curve" />
                </li>
              </ul>
              <dl className={styles.readout}>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="缝宽 a" en="Slit width a" />
                  </dt>
                  <dd>
                    {aValue}（{aUm} µm）
                  </dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="一级暗纹 θ₁" en="First dark θ₁" />
                  </dt>
                  <dd>
                    {summary.thetaDarkDeg.toFixed(3)}°
                    {summary.insideDomain ? (
                      <UiText zh="（角域内）" en=" (inside domain)" />
                    ) : (
                      <UiText zh="（角域外）" en=" (outside domain)" />
                    )}
                  </dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="屏上位置 y₁ = f·tanθ₁" en="Screen position y₁ = f·tanθ₁" />
                  </dt>
                  <dd>{summary.yFirstDarkMm.toFixed(2)} mm</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="中央亮纹线宽 Δy" en="Central width Δy" />
                  </dt>
                  <dd>{summary.centralWidthMm.toFixed(2)} mm</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="有效角域" en="Valid domain" />
                  </dt>
                  <dd>
                    |θ| ≤ {SLIT.domainDeg}°（±{halfMm.toFixed(1)} mm）
                  </dd>
                </div>
              </dl>
              <p className={`${styles.note} ${summary.insideDomain ? "" : styles.noteNeg}`}>
                {summary.insideDomain ? (
                  <UiText
                    zh={`一级暗纹由 a sinθ₁ = ±λ 决定，现在位于有效角域内；近轴近似算得 ${summary.yNearApproxMm.toFixed(2)} mm，与精确值相差 ${errorPct}%。|θ| ≤ ${SLIT.domainDeg}° 时 tanθ 与 sinθ 相差不到 0.4%。`}
                    en={`The first dark fringe satisfies a sinθ₁ = ±λ and lies inside the valid domain; the paraxial estimate ${summary.yNearApproxMm.toFixed(2)} mm differs from the exact value by ${errorPct}%. For |θ| ≤ ${SLIT.domainDeg}°, tanθ and sinθ differ by less than 0.4%.`}
                  />
                ) : (
                  <UiText
                    zh={`θ₁ ≈ ${summary.thetaDarkDeg.toFixed(2)}° > ${SLIT.domainDeg}°：一级暗纹超出有效角域，屏上 ±${SLIT.domainDeg}° 内看不到暗纹，此时不能再用近轴公式读数。`}
                    en={`θ₁ ≈ ${summary.thetaDarkDeg.toFixed(2)}° > ${SLIT.domainDeg}°: the first dark fringe lies outside the valid angular domain, so no dark fringe appears within ±${SLIT.domainDeg}° on screen and the paraxial formula no longer applies.`}
                  />
                )}
              </p>
              {(summary.atMin || summary.atMax) && (
                <p className={`${styles.note} ${styles.noteWarm}`}>
                  {summary.atMin ? (
                    <UiText zh="已达最小缝宽 0.005 mm。" en="At the minimum slit width, 0.005 mm." />
                  ) : (
                    <UiText zh="已达最大缝宽 0.400 mm。" en="At the maximum slit width, 0.400 mm." />
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      </InteractiveFrame>
    </div>
  );
}
