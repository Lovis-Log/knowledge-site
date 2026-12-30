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
import { WORK_AREA, clampB, forceAt, workSummary, type WorkSplit } from "./work-area-model";

const MINUS = "\u2212";
const VB_W = 400;
const VB_H = 230;
const LEFT = 46;
const RIGHT = 374;
const TOP = 22;
const BOTTOM = 178;
const F_MIN = -8;
const F_MAX = 8;
const X_TICKS = [0, 1, 2, 3, 4, 5, 6];

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace("-", MINUS);
}

function signedNum(value: number): string {
  if (Math.abs(value) < 1e-9) return "0";
  return (value > 0 ? "+" : MINUS) + fmt(Math.abs(value));
}

function px(x: number): number {
  return LEFT + ((x - WORK_AREA.xMin) / (WORK_AREA.xMax - WORK_AREA.xMin)) * (RIGHT - LEFT);
}

function py(force: number): number {
  return TOP + ((F_MAX - force) / (F_MAX - F_MIN)) * (BOTTOM - TOP);
}

type Announcement = { zh: string; en: string };

function regimeWords(summary: WorkSplit): Announcement {
  if (summary.regime === "zero") {
    return { zh: "终点在起点 0 m，尚未积累面积。", en: "The end sits at the start, 0 m, so no area has accumulated." };
  }
  if (summary.regime === "negative") {
    return {
      zh: "F ≤ 0，轴下面积全是负功；3 m 处 F 恰好为零。",
      en: "F ≤ 0 throughout: the area below the axis is all negative work; F reaches zero at 3 m.",
    };
  }
  if (summary.regime === "cancels") {
    return {
      zh: "正功面积与负功面积等量相消，总功为 0 J；同时已到 x 轴上限 6 m。",
      en: "The positive and negative areas cancel exactly to zero; the end is at the x-axis limit of 6 m.",
    };
  }
  return {
    zh: `正功面积与负功面积部分相抵，总功仍为负；拖到 6 m 时两段面积恰好相消。`,
    en: "Positive and negative areas partly cancel and the total work is still negative; at 6 m they cancel exactly.",
  };
}

function describeWork(summary: WorkSplit): Announcement {
  const b = fmt(summary.b);
  const pos = signedNum(summary.positive);
  const neg = signedNum(summary.negative);
  const total = signedNum(summary.total);
  const words = regimeWords(summary);
  return {
    zh: `终点 b = ${b} m：正功面积 ${pos} J，负功面积 ${neg} J，总功 ${total} J。${words.zh}`,
    en: `End b = ${b} m: positive area ${pos} J, negative area ${neg} J, total work ${total} J. ${words.en}`,
  };
}

export function WorkAreaScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const say = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const [b, setB] = useState<number>(WORK_AREA.defaultB);
  const bRef = useRef(b);
  bRef.current = b;
  const [announce, setAnnounce] = useState<Announcement>({ zh: "", en: "" });
  const [focused, setFocused] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<SVGGElement>(null);
  const idPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const plotClipId = `work-plot-${idPrefix}`;

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const applyB = (raw: number) => {
    const next = clampB(raw);
    if (next !== bRef.current) {
      bRef.current = next;
      setB(next);
    }
    return next;
  };

  const commitAnnouncement = () => {
    setAnnounce(describeWork(workSummary(bRef.current)));
  };

  const reset = () => {
    bRef.current = WORK_AREA.defaultB;
    setB(WORK_AREA.defaultB);
    const summary = workSummary(WORK_AREA.defaultB);
    setAnnounce({
      zh: `已复位到终点 b = ${fmt(summary.b)} m：总功 ${signedNum(summary.total)} J，正负面积等量相消。`,
      en: `Reset to end b = ${fmt(summary.b)} m: total work ${signedNum(summary.total)} J, the areas cancel exactly.`,
    });
  };

  const drag = useSvgDrag<number>({
    svgRef,
    handleRef,
    snapshot: () => bRef.current,
    restore: (state) => {
      bRef.current = state;
      setB(state);
    },
    onMove: (clientX, _clientY, rect) => {
      const svgX = ((clientX - rect.left) / rect.width) * VB_W;
      const raw = WORK_AREA.xMin + ((svgX - LEFT) / (RIGHT - LEFT)) * (WORK_AREA.xMax - WORK_AREA.xMin);
      applyB(raw);
    },
    onCommit: commitAnnouncement,
  });

  const onHandleKeyDown = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? 1 : WORK_AREA.step;
    const current = bRef.current;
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
        target = current - 1;
        break;
      case "PageUp":
        target = current + 1;
        break;
      case "Home":
        target = WORK_AREA.xMin;
        break;
      case "End":
        target = WORK_AREA.xMax;
        break;
      default:
        break;
    }
    if (target === null) return;
    event.preventDefault();
    applyB(target);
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

  const summary = workSummary(b);
  const yZero = py(0);
  const handleX = px(b);
  const curveStartY = py(forceAt(WORK_AREA.xMin));
  const curveZeroY = py(forceAt(WORK_AREA.zeroAt));
  const curveEndY = py(forceAt(WORK_AREA.xMax));
  const negativeEnd = Math.min(b, WORK_AREA.zeroAt);
  const negativePoints =
    b > WORK_AREA.xMin
      ? `${px(WORK_AREA.xMin)},${yZero} ${px(WORK_AREA.xMin)},${curveStartY} ${px(negativeEnd)},${py(forceAt(negativeEnd))} ${px(negativeEnd)},${yZero}`
      : "";
  const positivePoints =
    b > WORK_AREA.zeroAt ? `${px(WORK_AREA.zeroAt)},${yZero} ${px(b)},${yZero} ${px(b)},${py(forceAt(b))}` : "";
  const negativeLabelVisible = negativeEnd >= 1.25;
  const positiveLabelVisible = b - WORK_AREA.zeroAt >= 1.25;
  const negativeLabelX = Math.max(LEFT + 44, px(negativeEnd / 3));
  const negativeLabelY = py((forceAt(0) + forceAt(negativeEnd)) / 3);
  const positiveCenterX = (WORK_AREA.zeroAt + 2 * b) / 3;
  const positiveLabelX = Math.min(RIGHT - 44, px(positiveCenterX));
  const positiveLabelY = py(forceAt(b) / 3);
  const percent = ((b - WORK_AREA.xMin) / (WORK_AREA.xMax - WORK_AREA.xMin)) * 100;
  const words = regimeWords(summary);
  const noteTone =
    summary.regime === "cancels" || summary.regime === "zero"
      ? styles.notePos
      : summary.regime === "mixed"
        ? styles.noteWarm
        : styles.noteNeg;

  const toolbar = (
    <div className={styles.toolbar}>
      <div className={styles.group}>
        <button type="button" className={frameStyles.btn} onClick={() => { applyB(WORK_AREA.zeroAt); commitAnnouncement(); }}>
          <UiText zh="终点 3 m" en="End 3 m" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={() => { applyB(WORK_AREA.xMax); commitAnnouncement(); }}>
          <UiText zh="终点 6 m" en="End 6 m" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={() => { applyB(WORK_AREA.xMin); commitAnnouncement(); }}>
          <UiText zh="回到 0 m" en="Back to 0 m" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={reset}>
          <UiText zh="复位" en="Reset" />
        </button>
      </div>
      <label className={styles.sliderLabel}>
        <span className={styles.sliderText}>
          <UiText zh="运动终点 b" en="End point b" />
        </span>
        <input
          type="range"
          className={styles.slider}
          min={WORK_AREA.xMin}
          max={WORK_AREA.xMax}
          step={WORK_AREA.step}
          value={b}
          onChange={(event) => applyB(Number(event.target.value))}
          onPointerUp={commitAnnouncement}
          onKeyUp={(event) => {
            if (event.key.startsWith("Arrow") || ["Home", "End", "PageUp", "PageDown"].includes(event.key)) commitAnnouncement();
          }}
          aria-label={say("运动终点 b（米）", "Motion end point b (m)")}
          aria-valuetext={say(`b = ${fmt(b)} m`, `b = ${fmt(b)} m`)}
          style={{ "--pct": `${percent}%` } as CSSProperties}
        />
        <span className={styles.sliderVal}>{fmt(b)} m</span>
      </label>
    </div>
  );

  return (
    <div onKeyDown={onRootKeyDown}>
      <InteractiveFrame
        sceneId={sceneId}
        title={{ zh: "力—位置图下的有向面积", en: "Signed Area Under the Force–Position Graph" }}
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
                  "力—位置图：直线 F(x) = 2x − 6 N 与 x 轴之间的面积，轴上青绿色为正功，轴下陶砖色为负功。拖动 x 轴上的金色终点手柄改变积分上限。",
                  "Force–position graph: the area between F(x) = 2x − 6 N and the x-axis, teal above the axis for positive work and clay below for negative work. Drag the gold end-point knob on the x-axis.",
                )}
              >
                <defs>
                  <clipPath id={plotClipId}>
                    <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={BOTTOM - TOP} />
                  </clipPath>
                </defs>
                <g aria-hidden="true">
                  <line className={styles.gridDash} x1={LEFT} x2={RIGHT} y1={curveZeroY} y2={curveZeroY} />
                  <line className={styles.grid} x1={LEFT} x2={RIGHT} y1={py(0.5 * (F_MIN + F_MAX))} y2={py(0.5 * (F_MIN + F_MAX))} />

                  {X_TICKS.map((tick) => (
                    <g key={tick}>
                      <line className={styles.gridDash} x1={px(tick)} x2={px(tick)} y1={yZero - 4} y2={yZero + 4} />
                      <text className={styles.tickText} x={px(tick)} y={198} textAnchor="middle">
                        {tick}
                      </text>
                    </g>
                  ))}
                  {[-6, 0, 6].map((tick) => (
                    <g key={tick}>
                      <line className={styles.gridDash} x1={LEFT - 4} x2={LEFT + 4} y1={py(tick)} y2={py(tick)} />
                      <text className={styles.tickText} x={LEFT - 9} y={py(tick) + 6} textAnchor="end">
                        {tick < 0 ? MINUS + Math.abs(tick) : tick}
                      </text>
                    </g>
                  ))}

                  <line className={styles.thinAxis} x1={LEFT} x2={LEFT} y1={BOTTOM} y2={TOP - 2} />
                  <polygon className={styles.fInk} points={`${LEFT},${TOP - 8} ${LEFT - 5},${TOP + 2} ${LEFT + 5},${TOP + 2}`} />
                  <line className={styles.thinAxis} x1={LEFT} x2={RIGHT + 4} y1={yZero} y2={yZero} />
                  <polygon className={styles.fInk} points={`${RIGHT + 10},${yZero} ${RIGHT},${yZero - 5} ${RIGHT},${yZero + 5}`} />
                  <text className={styles.mutedLabel} x={LEFT + 10} y={18}>
                    F (N)
                  </text>
                  <text className={styles.mutedLabel} x={RIGHT} y={222} textAnchor="end">
                    x (m)
                  </text>

                  <g clipPath={`url(#${plotClipId})`}>
                    {negativePoints && <polygon className={styles.fNegSoft} points={negativePoints} />}
                    {positivePoints && <polygon className={styles.fPosSoft} points={positivePoints} />}

                    <line
                      className={styles.sInk}
                      x1={px(WORK_AREA.xMin)}
                      x2={px(WORK_AREA.xMax)}
                      y1={curveStartY}
                      y2={curveEndY}
                      strokeWidth={2.6}
                      strokeLinecap="round"
                    />
                  </g>
                  <circle className={styles.fInk} cx={px(WORK_AREA.zeroAt)} cy={yZero} r={2.8} />
                  <text className={styles.tickText} x={px(WORK_AREA.zeroAt) + 8} y={yZero + 22} textAnchor="start">
                    F = 0
                  </text>

                  {negativeLabelVisible && (
                    <text
                      className={`${styles.areaLabel} ${styles.tNeg} ${styles.haloText}`}
                      x={negativeLabelX}
                      y={negativeLabelY + 6}
                      textAnchor="middle"
                    >
                      {say(`负功 ${signedNum(summary.negative)} J`, `negative ${signedNum(summary.negative)} J`)}
                    </text>
                  )}
                  {positiveLabelVisible && (
                    <text
                      className={`${styles.areaLabel} ${styles.tPos} ${styles.haloText}`}
                      x={positiveLabelX}
                      y={positiveLabelY + 6}
                      textAnchor="middle"
                    >
                      {say(`正功 ${signedNum(summary.positive)} J`, `positive ${signedNum(summary.positive)} J`)}
                    </text>
                  )}

                  {b > WORK_AREA.xMin && (
                    <g>
                      <line
                        className={styles.sWarm}
                        x1={handleX}
                        x2={handleX}
                        y1={yZero}
                        y2={py(forceAt(b))}
                        strokeWidth={1.8}
                        strokeDasharray="4 4"
                      />
                      <circle className={styles.fWarm} cx={handleX} cy={py(forceAt(b))} r={4} />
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
                  aria-label={say("拖动或按方向键改变运动终点 b", "Drag or use the arrow keys to move the end point b")}
                  aria-valuemin={WORK_AREA.xMin}
                  aria-valuemax={WORK_AREA.xMax}
                  aria-valuenow={b}
                  aria-valuetext={say(
                    `b = ${fmt(b)} m，总功 ${signedNum(summary.total)} J`,
                    `b = ${fmt(b)} m, total work ${signedNum(summary.total)} J`,
                  )}
                  onKeyDown={onHandleKeyDown}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                >
                  <circle className={styles.halo} cx={handleX} cy={yZero} r={18} />
                  {focused && <circle className={styles.focusRing} cx={handleX} cy={yZero} r={11} />}
                  <circle className={styles.ring} cx={handleX} cy={yZero} r={6.6} />
                  <circle className={styles.knob} cx={handleX} cy={yZero} r={4.8} />
                  <circle className={styles.hit} cx={handleX} cy={yZero} r={34} />
                </g>
              </svg>
            </div>

            <div className={styles.panel}>
              <ul className={styles.legend}>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.noteNeg}`} aria-hidden="true" />
                  <UiText zh="负功面积（F < 0）" en="Negative work (F < 0)" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.notePos}`} aria-hidden="true" />
                  <UiText zh="正功面积（F > 0）" en="Positive work (F > 0)" />
                </li>
              </ul>
              <dl className={styles.readout}>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="运动终点 b" en="End point b" />
                  </dt>
                  <dd>{fmt(b)} m</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="该处力 F(b)" en="Force F(b)" />
                  </dt>
                  <dd>{signedNum(summary.force)} N</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="正功面积 W⁺" en="Positive area W⁺" />
                  </dt>
                  <dd>{signedNum(summary.positive)} J</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="负功面积 W⁻" en="Negative area W⁻" />
                  </dt>
                  <dd>{signedNum(summary.negative)} J</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="总功 W = W⁺ + W⁻" en="Total work W = W⁺ + W⁻" />
                  </dt>
                  <dd>{signedNum(summary.total)} J</dd>
                </div>
              </dl>
              <p className={`${styles.note} ${noteTone}`}>
                <UiText zh={words.zh} en={words.en} />
              </p>
              {b === WORK_AREA.xMin && (
                <p className={styles.note}>
                  <UiText zh="已停在起点 0 m（x 轴左端）。" en="At the start 0 m (left end of the x-axis)." />
                </p>
              )}
            </div>
          </div>
        </div>
      </InteractiveFrame>
    </div>
  );
}
