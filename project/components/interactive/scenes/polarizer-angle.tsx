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
import { POLARIZER, clampAlphaDeg, polarizerSummary, type PolarizerSummary } from "./polarizer-angle-model";

const VB_W = 400;
const VB_H = 250;
const CX = 100;
const CY = 124;
const DISC_R = 58;
const VECTOR_LEN = 50;
const KNOB_R = 74;
const ARCH_R = 34;
const PLOT_L = 222;
const PLOT_R = 378;
const PLOT_T = 48;
const PLOT_B = 184;
const PLOT_W = PLOT_R - PLOT_L;
const PLOT_H = PLOT_B - PLOT_T;
const ALPHA_TICKS = [0, 45, 90];

function ratioText(value: number, digits = 3): string {
  return (value < 5e-4 ? 0 : value).toFixed(digits);
}

function arrowHead(tipX: number, tipY: number, dirX: number, dirY: number, length = 10, half = 5.5): string {
  const baseX = tipX - dirX * length;
  const baseY = tipY - dirY * length;
  const offsetX = -dirY * half;
  const offsetY = dirX * half;
  return `${tipX},${tipY} ${baseX + offsetX},${baseY + offsetY} ${baseX - offsetX},${baseY - offsetY}`;
}

function plotX(alphaDeg: number): number {
  return PLOT_L + (alphaDeg / POLARIZER.alphaMaxDeg) * PLOT_W;
}

function plotY(intensityRatio: number): number {
  return PLOT_B - intensityRatio * PLOT_H;
}

function curvePath(): string {
  let d = "";
  const count = 60;
  for (let i = 0; i <= count; i += 1) {
    const alpha = (POLARIZER.alphaMaxDeg * i) / count;
    const rad = (alpha * Math.PI) / 180;
    const c = Math.cos(rad);
    const x = plotX(alpha);
    const y = plotY(c * c);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

function statusSentence(summary: PolarizerSummary): { zh: string; en: string } {
  const alpha = summary.alphaDeg;
  const amplitude = ratioText(summary.cosAlpha);
  const ratio = ratioText(summary.intensityRatio);
  if (summary.level === "full") {
    return {
      zh: "全强：透振轴与入射偏振方向平行（α = 0°），出射光强等于入射光强 I₀。",
      en: "Full transmission: the transmission axis is parallel to the incident polarization (α = 0°), so the output intensity equals I₀.",
    };
  }
  if (summary.level === "half") {
    return {
      zh: `半强：振幅投影为 ${amplitude} E₀，光强减为一半 ${ratio} I₀。`,
      en: `Half intensity: the projected amplitude is ${amplitude} E₀, so the intensity halves to ${ratio} I₀.`,
    };
  }
  if (summary.level === "zero") {
    return {
      zh: "全暗（消光）：透振轴与入射偏振方向垂直（α = 90°），出射光强为 0。",
      en: "Extinction: the transmission axis is perpendicular to the incident polarization (α = 90°), so the output intensity is 0.",
    };
  }
  return {
    zh: `部分透过：透过振幅为 ${amplitude} E₀，光强为 ${ratio} I₀；继续转到 45° 为半强、90° 全暗。`,
    en: `Partial transmission: the transmitted amplitude is ${amplitude} E₀ and the intensity is ${ratio} I₀; at 45° it halves and at 90° it is extinguished.`,
  };
}

function describePolarizer(summary: PolarizerSummary): { zh: string; en: string } {
  const alpha = summary.alphaDeg;
  const amplitude = ratioText(summary.cosAlpha);
  const ratio = ratioText(summary.intensityRatio);
  const status = statusSentence(summary);
  return {
    zh: `夹角 α = ${alpha}°：透过振幅 ${amplitude} E₀，出射光强 ${ratio} I₀。${status.zh}`,
    en: `Angle α = ${alpha}°: transmitted amplitude ${amplitude} E₀, output intensity ${ratio} I₀. ${status.en}`,
  };
}

export function PolarizerAngleScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const say = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const [alphaDeg, setAlphaDeg] = useState<number>(POLARIZER.defaultAlphaDeg);
  const alphaRef = useRef(alphaDeg);
  alphaRef.current = alphaDeg;
  const [announce, setAnnounce] = useState<{ zh: string; en: string }>({ zh: "", en: "" });
  const [focused, setFocused] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<SVGGElement>(null);
  const idPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const plotClipId = `polarizer-plot-${idPrefix}`;

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const applyAlpha = (raw: number) => {
    const next = clampAlphaDeg(raw);
    if (next !== alphaRef.current) {
      alphaRef.current = next;
      setAlphaDeg(next);
    }
    return next;
  };

  const commitAnnouncement = () => {
    setAnnounce(describePolarizer(polarizerSummary(alphaRef.current)));
  };

  const reset = () => {
    alphaRef.current = POLARIZER.defaultAlphaDeg;
    setAlphaDeg(POLARIZER.defaultAlphaDeg);
    const summary = polarizerSummary(POLARIZER.defaultAlphaDeg);
    setAnnounce({
      zh: `已复位到 α = ${summary.alphaDeg}°：出射光强 ${ratioText(summary.intensityRatio)} I₀（半强）。`,
      en: `Reset to α = ${summary.alphaDeg}°: output intensity ${ratioText(summary.intensityRatio)} I₀ (half).`,
    });
  };

  const drag = useSvgDrag<number>({
    svgRef,
    handleRef,
    snapshot: () => alphaRef.current,
    restore: (state) => {
      alphaRef.current = state;
      setAlphaDeg(state);
    },
    onMove: (clientX, clientY, rect) => {
      const svgX = ((clientX - rect.left) / rect.width) * VB_W;
      const svgY = ((clientY - rect.top) / rect.height) * VB_H;
      const dx = svgX - CX;
      const dy = svgY - CY;
      if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return;
      const raw = (Math.atan2(dx, -dy) * 180) / Math.PI;
      let deg = ((raw % 180) + 180) % 180;
      if (deg > 90) deg = 180 - deg;
      applyAlpha(deg);
    },
    onCommit: commitAnnouncement,
  });

  const onHandleKeyDown = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? 5 : POLARIZER.stepDeg;
    const current = alphaRef.current;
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
        target = current - 15;
        break;
      case "PageUp":
        target = current + 15;
        break;
      case "Home":
        target = POLARIZER.alphaMinDeg;
        break;
      case "End":
        target = POLARIZER.alphaMaxDeg;
        break;
      default:
        break;
    }
    if (target === null) return;
    event.preventDefault();
    applyAlpha(target);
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

  const summary = polarizerSummary(alphaDeg);
  const rad = (alphaDeg * Math.PI) / 180;
  const ux = Math.sin(rad);
  const uy = -Math.cos(rad);
  const wx = -Math.cos(rad);
  const wy = -Math.sin(rad);
  const knobX = CX + KNOB_R * ux;
  const knobY = CY + KNOB_R * uy;
  const axisPlusX = CX + DISC_R * ux;
  const axisPlusY = CY + DISC_R * uy;
  const axisMinusX = CX - DISC_R * ux;
  const axisMinusY = CY - DISC_R * uy;
  const parLen = VECTOR_LEN * summary.cosAlpha;
  const perLen = VECTOR_LEN * summary.sinAlpha;
  const parTipX = CX + parLen * ux;
  const parTipY = CY + parLen * uy;
  const perTipX = CX + perLen * wx;
  const perTipY = CY + perLen * wy;
  const parLabelX = CX + (parLen + 14) * ux + 13 * Math.cos(rad);
  const parLabelY = CY + (parLen + 14) * uy + 13 * Math.sin(rad) + 6;
  const perLabelX = CX + (perLen + 14) * wx - 12 * ux;
  const perLabelY = CY + (perLen + 14) * wy - 12 * uy + 6;
  const arcEndX = CX + ARCH_R * ux;
  const arcEndY = CY + ARCH_R * uy;
  const arcSweep = alphaDeg === 0 ? "" : `M${CX} ${CY - ARCH_R} A ${ARCH_R} ${ARCH_R} 0 0 1 ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`;
  const knobTrack = `M${CX} ${CY - KNOB_R} A ${KNOB_R} ${KNOB_R} 0 0 1 ${CX + KNOB_R} ${CY}`;
  const arcLabelX = CX + 46 * Math.sin(rad / 2) + 9;
  const arcLabelY = CY - 46 * Math.cos(rad / 2) + 7;
  const markerX = plotX(alphaDeg);
  const markerY = plotY(summary.intensityRatio);
  const percent = (alphaDeg / POLARIZER.alphaMaxDeg) * 100;
  const status = statusSentence(summary);
  const amplitude = ratioText(summary.cosAlpha);
  const absorbed = ratioText(summary.sinAlpha);
  const ratio = ratioText(summary.intensityRatio);
  const noteTone =
    summary.level === "zero" ? styles.noteNeg : summary.level === "full" ? styles.notePos : summary.level === "half" ? styles.noteWarm : styles.noteNavy;
  const parLabel = summary.cosAlpha < 0.02 ? "E∥ ≈ 0" : "E∥";
  const perLabel = summary.sinAlpha < 0.02 ? "E⊥ ≈ 0" : "E⊥";
  const curve = curvePath();

  const toolbar = (
    <div className={styles.toolbar}>
      <div className={styles.group}>
        {[0, 45, 90].map((preset) => (
          <button
            key={preset}
            type="button"
            className={frameStyles.btn}
            aria-pressed={summary.alphaDeg === preset}
            onClick={() => {
              applyAlpha(preset);
              commitAnnouncement();
            }}
          >
            {preset}°
          </button>
        ))}
        <button type="button" className={frameStyles.btn} onClick={reset}>
          <UiText zh="复位" en="Reset" />
        </button>
      </div>
      <label className={styles.sliderLabel}>
        <span className={styles.sliderText}>
          <UiText zh="夹角 α" en="Angle α" />
        </span>
        <input
          type="range"
          className={styles.slider}
          min={POLARIZER.alphaMinDeg}
          max={POLARIZER.alphaMaxDeg}
          step={POLARIZER.stepDeg}
          value={summary.alphaDeg}
          onChange={(event) => applyAlpha(Number(event.target.value))}
          onPointerUp={commitAnnouncement}
          onKeyUp={(event) => {
            if (event.key.startsWith("Arrow") || ["Home", "End", "PageUp", "PageDown"].includes(event.key)) commitAnnouncement();
          }}
          aria-label={say("检偏器透振轴与入射偏振方向的夹角 α（度）", "Angle α between the analyzer axis and the incident polarization (degrees)")}
          aria-valuetext={say(`α = ${summary.alphaDeg}°，出射光强 ${ratio} I₀`, `α = ${summary.alphaDeg}°, output intensity ${ratio} I₀`)}
          style={{ "--pct": `${percent}%` } as CSSProperties}
        />
        <span className={styles.sliderVal}>{summary.alphaDeg}°</span>
      </label>
    </div>
  );

  return (
    <div onKeyDown={onRootKeyDown}>
      <InteractiveFrame
        sceneId={sceneId}
        title={{ zh: "旋转检偏器：马吕斯定律", en: "Rotating the Analyzer: Malus's Law" }}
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
                  "左侧横截面：深蓝箭头是固定的入射线偏振光 E₀，金色双箭头是可旋转的检偏器透振轴，青绿色 E∥ 是透过振幅，陶砖色虚线 E⊥ 被吸收。右侧曲线给出出射光强随夹角 α 按 cos²α 变化。拖动圆环上的金色手柄或按方向键旋转检偏器。",
                  "Left cross-section: the navy arrow is the fixed incident linearly polarized light E₀, the gold double arrow is the rotating analyzer transmission axis, the teal E∥ arrow is the transmitted amplitude and the dashed clay E⊥ component is absorbed. The right curve shows the output intensity varying as cos²α. Drag the gold knob on the ring or use the arrow keys to rotate the analyzer.",
                )}
              >
                <defs>
                  <clipPath id={plotClipId}>
                    <rect x={PLOT_L} y={PLOT_T} width={PLOT_W} height={PLOT_H} />
                  </clipPath>
                </defs>
                <g aria-hidden="true">
                  <circle className={styles.disc} cx={CX} cy={CY} r={DISC_R} />
                  <path className={styles.gridDash} d={knobTrack} fill="none" />

                  <line className={styles.sNavy} x1={CX} x2={CX} y1={CY + VECTOR_LEN} y2={CY - VECTOR_LEN + 4} strokeWidth={3} strokeLinecap="round" />
                  <polygon className={styles.fNavy} points={arrowHead(CX, CY - VECTOR_LEN, 0, -1)} />
                  <text className={`${styles.label} ${styles.tNavy}`} x={CX} y={208} textAnchor="middle">
                    E₀
                  </text>

                  <line
                    className={styles.sWarm}
                    x1={axisMinusX}
                    x2={axisPlusX}
                    y1={axisMinusY}
                    y2={axisPlusY}
                    strokeWidth={2.8}
                    strokeLinecap="round"
                  />
                  <polygon className={styles.fWarm} points={arrowHead(axisPlusX, axisPlusY, ux, uy, 9, 5)} />
                  <polygon className={styles.fWarm} points={arrowHead(axisMinusX, axisMinusY, -ux, -uy, 9, 5)} />

                  {arcSweep && <path className={styles.sWarm} d={arcSweep} fill="none" strokeWidth={1.9} />}
                  <text className={`${styles.areaLabel} ${styles.tWarm} ${styles.haloText}`} x={arcLabelX} y={arcLabelY} textAnchor="middle">
                    α
                  </text>

                  {parLen > 1.5 && (
                    <g>
                      <line className={styles.sPos} x1={CX} x2={parTipX} y1={CY} y2={parTipY} strokeWidth={4.2} strokeLinecap="round" />
                      <polygon className={styles.fPos} points={arrowHead(parTipX, parTipY, ux, uy, 10, 5.5)} />
                    </g>
                  )}
                  <text className={`${styles.areaLabel} ${styles.tPos} ${styles.haloText}`} x={parLabelX} y={parLabelY} textAnchor="start">
                    {parLabel}
                  </text>

                  {perLen > 1.5 && (
                    <g>
                      <line
                        className={styles.sNeg}
                        x1={CX}
                        x2={perTipX}
                        y1={CY}
                        y2={perTipY}
                        strokeWidth={2.6}
                        strokeDasharray="5 4"
                        strokeLinecap="round"
                      />
                      <polygon className={styles.fNeg} points={arrowHead(perTipX, perTipY, wx, wy, 10, 5.5)} />
                    </g>
                  )}
                  <text className={`${styles.areaLabel} ${styles.tNeg} ${styles.haloText}`} x={perLabelX} y={perLabelY} textAnchor="end">
                    {perLabel}
                  </text>

                  <text className={styles.mutedLabel} x={PLOT_L} y={34}>
                    {say("相对光强 I", "Intensity I")}
                  </text>
                  {[0, 0.5, 1].map((level) => (
                    <g key={level}>
                      <line className={styles.grid} x1={PLOT_L} x2={PLOT_R} y1={plotY(level)} y2={plotY(level)} />
                      <text className={styles.tickText} x={PLOT_L - 7} y={plotY(level) + 6} textAnchor="end">
                        {level === 0 ? "0" : level.toFixed(1)}
                      </text>
                    </g>
                  ))}
                  <line className={styles.gridDash} x1={plotX(45)} x2={plotX(45)} y1={PLOT_T} y2={PLOT_B} />
                  <line className={styles.thinAxis} x1={PLOT_L} x2={PLOT_R} y1={PLOT_B} y2={PLOT_B} />
                  <line className={styles.thinAxis} x1={PLOT_L} x2={PLOT_L} y1={PLOT_B} y2={PLOT_T - 4} />
                  {ALPHA_TICKS.map((tick) => (
                    <g key={tick}>
                      <line className={styles.gridDash} x1={plotX(tick)} x2={plotX(tick)} y1={PLOT_B} y2={PLOT_B + 5} />
                      <text className={styles.tickText} x={plotX(tick)} y={204} textAnchor="middle">
                        {tick}°
                      </text>
                    </g>
                  ))}

                  <g clipPath={`url(#${plotClipId})`}>
                    <path className={styles.sPos} d={curve} fill="none" strokeWidth={2.6} strokeLinejoin="round" />
                    {ALPHA_TICKS.map((tick) => {
                      const value = Math.cos((tick * Math.PI) / 180) ** 2;
                      return <circle key={tick} className={styles.fPos} cx={plotX(tick)} cy={plotY(value)} r={2.6} />;
                    })}

                    <line className={styles.sWarm} x1={markerX} x2={markerX} y1={markerY} y2={PLOT_B} strokeWidth={1.8} strokeDasharray="4 4" />
                    <circle className={styles.ring} cx={markerX} cy={markerY} r={5.8} />
                    <circle className={styles.knob} cx={markerX} cy={markerY} r={4} />
                  </g>
                </g>

                <g
                  ref={handleRef}
                  {...drag.handlers}
                  className={styles.handle}
                  role="slider"
                  tabIndex={0}
                  aria-label={say("拖动或按方向键旋转检偏器透振轴", "Drag or use the arrow keys to rotate the analyzer transmission axis")}
                  aria-valuemin={POLARIZER.alphaMinDeg}
                  aria-valuemax={POLARIZER.alphaMaxDeg}
                  aria-valuenow={summary.alphaDeg}
                  aria-valuetext={say(
                    `α = ${summary.alphaDeg}°，出射光强 ${ratio} I₀`,
                    `α = ${summary.alphaDeg}°, output intensity ${ratio} I₀`,
                  )}
                  onKeyDown={onHandleKeyDown}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                >
                  <circle className={styles.halo} cx={knobX} cy={knobY} r={18} />
                  {focused && <circle className={styles.focusRing} cx={knobX} cy={knobY} r={11} />}
                  <circle className={styles.ring} cx={knobX} cy={knobY} r={6.6} />
                  <circle className={styles.knob} cx={knobX} cy={knobY} r={4.8} />
                  <circle className={styles.fInk} cx={knobX} cy={knobY} r={1.5} />
                  <circle className={styles.hit} cx={knobX} cy={knobY} r={34} />
                </g>
              </svg>
            </div>

            <div className={styles.panel}>
              <ul className={styles.legend}>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.noteNavy}`} aria-hidden="true" />
                  <UiText zh="入射偏振 E₀" en="Incident E₀" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.noteWarm}`} aria-hidden="true" />
                  <UiText zh="检偏器透振轴" en="Analyzer axis" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.notePos}`} aria-hidden="true" />
                  <UiText zh="透过振幅 E∥" en="Transmitted E∥" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.swatchDashed} ${styles.noteNeg}`} aria-hidden="true" />
                  <UiText zh="被吸收 E⊥" en="Absorbed E⊥" />
                </li>
              </ul>
              <dl className={styles.readout}>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="夹角 α" en="Angle α" />
                  </dt>
                  <dd>{summary.alphaDeg}°</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="透过振幅 E∥ = E₀|cos α|" en="Transmitted amplitude E∥ = E₀|cos α|" />
                  </dt>
                  <dd>{amplitude} E₀</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="被吸收振幅 E⊥ = E₀|sin α|" en="Absorbed amplitude E⊥ = E₀|sin α|" />
                  </dt>
                  <dd>{absorbed} E₀</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="出射光强 I = I₀ cos²α" en="Output intensity I = I₀ cos²α" />
                  </dt>
                  <dd>{ratio} I₀</dd>
                </div>
              </dl>
              <p className={`${styles.note} ${noteTone}`}>
                <UiText zh={status.zh} en={status.en} />
              </p>
            </div>
          </div>
        </div>
      </InteractiveFrame>
    </div>
  );
}
