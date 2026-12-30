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
  MOTION_TRACK,
  initialWalk,
  moveWalk,
  walkSummary,
  type WalkState,
  type WalkSummary,
} from "./motion-trace-model";

const MINUS = "\u2212";
const VB_W = 400;
const VB_H = 200;
const X0 = 36;
const X1 = 364;
const AXIS_Y = 72;
const BAR_Y = 158;
const BAR_H = 16;
const BAR_CAP = 16;
const PX_PER_M = (X1 - X0) / (MOTION_TRACK.max - MOTION_TRACK.min);
const TICKS = [-2, -1, 0, 1, 2, 3, 4, 5, 6];

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace("-", MINUS);
}

function signedNum(value: number): string {
  if (value === 0) return "0";
  return (value > 0 ? "+" : MINUS) + fmt(Math.abs(value));
}

function tickLabel(value: number): string {
  return value < 0 ? MINUS + Math.abs(value) : String(value);
}

function px(value: number): number {
  return X0 + (value - MOTION_TRACK.min) * PX_PER_M;
}

function arrowPoints(tipX: number, y: number, direction: number): string {
  return `${tipX},${y} ${tipX - direction * 11},${y - 6} ${tipX - direction * 11},${y + 6}`;
}

type Announcement = { zh: string; en: string };

function describeWalk(summary: WalkSummary, boundary: "min" | "max" | null): Announcement {
  const distance = fmt(summary.distance);
  const displacement = signedNum(summary.displacement);
  const magnitude = fmt(summary.magnitude);
  const path = summary.vertices.map(signedNum).join(" → ");
  if (summary.atStart) {
    return {
      zh: `回到起点：位移 0 m，累计路程 ${distance} m（路径 ${path}）。`,
      en: `Back at the start: displacement 0 m, distance ${distance} m (path ${path}).`,
    };
  }
  if (boundary === "min") {
    return {
      zh: `已到轨道左端 −2 m：位移 ${displacement} m（大小 ${magnitude} m），路程 ${distance} m。`,
      en: `At the left end −2 m: displacement ${displacement} m (magnitude ${magnitude} m), distance ${distance} m.`,
    };
  }
  if (boundary === "max") {
    return {
      zh: `已到轨道右端 +6 m：位移 ${displacement} m（大小 ${magnitude} m），路程 ${distance} m。`,
      en: `At the right end +6 m: displacement ${displacement} m (magnitude ${magnitude} m), distance ${distance} m.`,
    };
  }
  return {
    zh: `当前位置 x = ${signedNum(summary.x)} m：位移 ${displacement} m（大小 ${magnitude} m），累计路程 ${distance} m。`,
    en: `At x = ${signedNum(summary.x)} m: displacement ${displacement} m (magnitude ${magnitude} m), distance ${distance} m.`,
  };
}

export function MotionTraceScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const say = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const [walk, setWalk] = useState<WalkState>(() => initialWalk());
  const walkRef = useRef(walk);
  walkRef.current = walk;
  const [announce, setAnnounce] = useState<Announcement>({ zh: "", en: "" });
  const [focused, setFocused] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<SVGGElement>(null);
  const idPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const barClipId = `motion-bar-${idPrefix}`;

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const applyTarget = (rawTarget: number) => {
    const result = moveWalk(walkRef.current, rawTarget);
    if (result.state !== walkRef.current) {
      walkRef.current = result.state;
      setWalk(result.state);
    }
    return result;
  };

  const commitAnnouncement = () => {
    const current = walkRef.current;
    const boundary = current.x === MOTION_TRACK.min ? "min" : current.x === MOTION_TRACK.max ? "max" : null;
    setAnnounce(describeWalk(walkSummary(current), boundary));
  };

  const resetDemo = () => {
    const state = initialWalk();
    walkRef.current = state;
    setWalk(state);
    const summary = walkSummary(state);
    setAnnounce({
      zh: `已复位：从 0 走到 +4 m 再返回 0，位移 0 m，路程 ${fmt(summary.distance)} m。`,
      en: `Reset: walk 0 → +4 m → 0. Displacement 0 m, distance ${fmt(summary.distance)} m.`,
    });
  };

  const clearWalk = () => {
    const state: WalkState = { x: MOTION_TRACK.start, vertices: [MOTION_TRACK.start] };
    walkRef.current = state;
    setWalk(state);
    setAnnounce({
      zh: "已清零：回到起点，路程从 0 开始重新累计。",
      en: "Cleared: back at the start with distance 0.",
    });
  };

  const drag = useSvgDrag<WalkState>({
    svgRef,
    handleRef,
    snapshot: () => walkRef.current,
    restore: (state) => {
      walkRef.current = state;
      setWalk(state);
    },
    onMove: (clientX, _clientY, rect) => {
      const svgX = ((clientX - rect.left) / rect.width) * VB_W;
      const raw = MOTION_TRACK.min + ((svgX - X0) / (X1 - X0)) * (MOTION_TRACK.max - MOTION_TRACK.min);
      applyTarget(raw);
    },
    onCommit: commitAnnouncement,
  });

  const onHandleKeyDown = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.shiftKey ? 1 : MOTION_TRACK.step;
    const current = walkRef.current.x;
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
        target = MOTION_TRACK.min;
        break;
      case "End":
        target = MOTION_TRACK.max;
        break;
      default:
        break;
    }
    if (target === null) return;
    event.preventDefault();
    applyTarget(target);
    commitAnnouncement();
  };

  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.key !== "r" && event.key !== "R") || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === "TEXTAREA" || (target.tagName === "INPUT" && (target as HTMLInputElement).type !== "range"))) {
      return;
    }
    event.preventDefault();
    resetDemo();
  };

  const summary = walkSummary(walk);
  const knobX = px(walk.x);
  const boundary = walk.x === MOTION_TRACK.min ? "min" : walk.x === MOTION_TRACK.max ? "max" : null;
  const pathText = summary.vertices.map(signedNum).join(" → ");
  const percent = ((walk.x - MOTION_TRACK.min) / (MOTION_TRACK.max - MOTION_TRACK.min)) * 100;
  const barSpan = X1 - X0;
  const barScale = barSpan / Math.max(summary.distance, BAR_CAP);
  const legs: { x: number; width: number; index: number }[] = [];
  let cursor = X0;
  for (let i = 1; i < summary.vertices.length; i += 1) {
    const width = Math.abs(summary.vertices[i] - summary.vertices[i - 1]) * barScale;
    legs.push({ x: cursor, width, index: i - 1 });
    cursor += width;
  }
  const compressed = summary.distance > BAR_CAP;

  const noteTone = boundary ? styles.noteWarm : summary.atStart ? styles.notePos : summary.equalityHolds ? styles.notePos : styles.noteWarm;

  const toolbar = (
    <div className={styles.toolbar}>
      <div className={styles.group}>
        <button type="button" className={frameStyles.btn} onClick={() => { applyTarget(MOTION_TRACK.demoOut); commitAnnouncement(); }}>
          <UiText zh="走到 +4 m" en="Walk to +4 m" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={() => { applyTarget(MOTION_TRACK.start); commitAnnouncement(); }}>
          <UiText zh="回到 0" en="Return to 0" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={() => { applyTarget(MOTION_TRACK.min); commitAnnouncement(); }}>
          <UiText zh="走到 −2 m" en="Walk to −2 m" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={clearWalk}>
          <UiText zh="清零" en="Clear" />
        </button>
        <button type="button" className={frameStyles.btn} onClick={resetDemo}>
          <UiText zh="复位" en="Reset" />
        </button>
      </div>
      <label className={styles.sliderLabel}>
        <span className={styles.sliderText}>
          <UiText zh="位置 x" en="Position x" />
        </span>
        <input
          type="range"
          className={styles.slider}
          min={MOTION_TRACK.min}
          max={MOTION_TRACK.max}
          step={MOTION_TRACK.step}
          value={walk.x}
          onChange={(event) => applyTarget(Number(event.target.value))}
          onPointerUp={commitAnnouncement}
          onKeyUp={(event) => {
            if (event.key.startsWith("Arrow") || ["Home", "End", "PageUp", "PageDown"].includes(event.key)) commitAnnouncement();
          }}
          aria-label={say("当前位置 x（米）", "Current position x (m)")}
          aria-valuetext={say(`x = ${signedNum(walk.x)} m`, `x = ${signedNum(walk.x)} m`)}
          style={{ "--pct": `${percent}%` } as CSSProperties}
        />
        <span className={styles.sliderVal}>{signedNum(walk.x)} m</span>
      </label>
    </div>
  );

  return (
    <div onKeyDown={onRootKeyDown}>
      <InteractiveFrame
        sceneId={sceneId}
        title={{ zh: "走出再返回：位移与路程", en: "Out and Back: Displacement vs Distance" }}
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
                  "一维直线轨道：上方青绿色箭头表示位移，下方金色条表示累计路程。拖动圆点或按方向键移动。",
                  "One-dimensional track: the teal arrow above shows displacement and the gold bar below shows accumulated distance. Drag the knob or use the arrow keys.",
                )}
              >
                <defs>
                  <clipPath id={barClipId}>
                    <rect x={X0} y={BAR_Y} width={barSpan} height={BAR_H} rx={8} />
                  </clipPath>
                </defs>
                <g aria-hidden="true">
                  {TICKS.map((tick) => (
                    <g key={tick}>
                      <line className={styles.grid} x1={px(tick)} x2={px(tick)} y1={AXIS_Y - 7} y2={AXIS_Y + 7} />
                      <text className={styles.tickText} x={px(tick)} y={102} textAnchor="middle">
                        {tickLabel(tick)}
                      </text>
                    </g>
                  ))}
                  <line className={styles.axis} x1={X0} x2={X1} y1={AXIS_Y} y2={AXIS_Y} />
                  <line className={styles.startTick} x1={px(MOTION_TRACK.start)} x2={px(MOTION_TRACK.start)} y1={AXIS_Y - 11} y2={AXIS_Y + 11} />
                  <text className={styles.mutedLabel} x={X1} y={124} textAnchor="end">
                    x (m)
                  </text>
                  <text className={styles.mutedLabel} x={px(MOTION_TRACK.start)} y={124} textAnchor="middle">
                    {say("起点", "Start")}
                  </text>

                  {summary.displacement === 0 ? (
                    <text className={`${styles.label} ${styles.tPos} ${styles.haloText}`} x={px(MOTION_TRACK.start)} y={26} textAnchor="middle">
                      Δx = 0
                    </text>
                  ) : (
                    <g>
                      <line
                        className={styles.sPos}
                        x1={px(MOTION_TRACK.start)}
                        x2={knobX}
                        y1={38}
                        y2={38}
                        strokeWidth={2.8}
                        strokeLinecap="round"
                      />
                      <polygon className={styles.fPos} points={arrowPoints(knobX, 38, Math.sign(summary.displacement))} />
                      <circle className={styles.fPos} cx={px(MOTION_TRACK.start)} cy={38} r={3} />
                      <text
                        className={`${styles.label} ${styles.tPos} ${styles.haloText}`}
                        x={(px(MOTION_TRACK.start) + knobX) / 2}
                        y={24}
                        textAnchor="middle"
                      >
                        Δx = {signedNum(summary.displacement)} m
                      </text>
                    </g>
                  )}

                  <text className={styles.mutedLabel} x={X0} y={148}>
                    {say("累计路程 s", "Distance s")}
                  </text>
                  <text className={`${styles.label} ${styles.tWarm}`} x={X1} y={148} textAnchor="end">
                    s = {fmt(summary.distance)} m
                  </text>
                  <g clipPath={`url(#${barClipId})`}>
                    <rect x={X0} y={BAR_Y} width={barSpan} height={BAR_H} fill="var(--rule)" />
                    {legs.map((leg) => (
                      <rect
                        key={leg.index}
                        className={leg.index % 2 === 0 ? styles.segA : styles.segB}
                        x={leg.x}
                        y={BAR_Y}
                        width={Math.max(leg.width, 0)}
                        height={BAR_H}
                      />
                    ))}
                    {legs.slice(1).map((leg) => (
                      <line key={`gap-${leg.index}`} className={styles.segGap} x1={leg.x} x2={leg.x} y1={BAR_Y} y2={BAR_Y + BAR_H} />
                    ))}
                  </g>
                </g>

                <g
                  ref={handleRef}
                  {...drag.handlers}
                  className={styles.handle}
                  role="slider"
                  tabIndex={0}
                  aria-orientation="horizontal"
                  aria-label={say("拖动或按方向键移动小人", "Drag or use the arrow keys to move the walker")}
                  aria-valuemin={MOTION_TRACK.min}
                  aria-valuemax={MOTION_TRACK.max}
                  aria-valuenow={walk.x}
                  aria-valuetext={say(
                    `x = ${signedNum(walk.x)} m，位移 ${signedNum(summary.displacement)} m，路程 ${fmt(summary.distance)} m`,
                    `x = ${signedNum(walk.x)} m, displacement ${signedNum(summary.displacement)} m, distance ${fmt(summary.distance)} m`,
                  )}
                  onKeyDown={onHandleKeyDown}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                >
                  <circle className={styles.halo} cx={knobX} cy={AXIS_Y} r={18} />
                  {focused && <circle className={styles.focusRing} cx={knobX} cy={AXIS_Y} r={11} />}
                  <circle className={styles.ring} cx={knobX} cy={AXIS_Y} r={6.6} />
                  <circle className={styles.knob} cx={knobX} cy={AXIS_Y} r={4.8} />
                  <circle className={styles.fInk} cx={knobX} cy={AXIS_Y} r={1.5} />
                  <circle className={styles.hit} cx={knobX} cy={AXIS_Y} r={34} />
                </g>
              </svg>
            </div>

            <div className={styles.panel}>
              <ul className={styles.legend}>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.notePos}`} aria-hidden="true" />
                  <UiText zh="位移 Δx（矢量）" en="Displacement Δx (vector)" />
                </li>
                <li className={styles.legendItem}>
                  <span className={`${styles.swatch} ${styles.noteWarm}`} aria-hidden="true" />
                  <UiText zh="累计路程 s（标量）" en="Distance s (scalar)" />
                </li>
              </ul>
              <dl className={styles.readout}>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="当前位置 x" en="Position x" />
                  </dt>
                  <dd>{signedNum(summary.x)} m</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="位移 Δx = x − x₀" en="Displacement Δx = x − x₀" />
                  </dt>
                  <dd>
                    {summary.atStart ? (
                      <UiText zh="0 m（回到起点）" en="0 m (back at the start)" />
                    ) : (
                      <>
                        {signedNum(summary.displacement)} m
                        <UiText
                          zh={summary.displacement > 0 ? "（方向 +x）" : "（方向 −x）"}
                          en={summary.displacement > 0 ? " (direction +x)" : " (direction −x)"}
                        />
                      </>
                    )}
                  </dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="累计路程 s" en="Distance s" />
                  </dt>
                  <dd>{fmt(summary.distance)} m</dd>
                </div>
                <div className={styles.row}>
                  <dt>
                    <UiText zh="比较 s 与 |Δx|" en="Compare s and |Δx|" />
                  </dt>
                  <dd>
                    {fmt(summary.distance)} m ≥ {fmt(summary.magnitude)} m
                  </dd>
                </div>
              </dl>
              <p className={`${styles.note} ${noteTone}`}>
                <UiText
                  zh={`路径 ${pathText}。`}
                  en={`Path ${pathText}. `}
                />{" "}
                {boundary === "min" ? (
                  <UiText zh="已到轨道左端 −2 m，继续向左拖会被挡在端点。" en="At the left end −2 m; dragging further left is clamped." />
                ) : boundary === "max" ? (
                  <UiText zh="已到轨道右端 +6 m，继续向右拖会被挡在端点。" en="At the right end +6 m; dragging further right is clamped." />
                ) : summary.atStart ? (
                  <UiText
                    zh={`回到起点：位移为零，累计路程仍为 ${fmt(summary.distance)} m。`}
                    en={`Back at the start: displacement is zero while distance is still ${fmt(summary.distance)} m.`}
                  />
                ) : summary.equalityHolds ? (
                  <UiText
                    zh="单向直线运动：s = |Δx|，路程与位移大小相等。"
                    en="One-way straight motion: s = |Δx|, so distance equals the magnitude of displacement."
                  />
                ) : (
                  <UiText
                    zh={`往返使路程比位移大小多出 ${fmt(summary.surplus)} m。`}
                    en={`The return trip makes distance exceed |Δx| by ${fmt(summary.surplus)} m.`}
                  />
                )}
              </p>
              {compressed && (
                <p className={styles.note}>
                  <UiText zh="路程条按 0～16 m 压缩显示。" en="The distance bar is compressed to the 0–16 m scale." />
                </p>
              )}
            </div>
          </div>
        </div>
      </InteractiveFrame>
    </div>
  );
}
