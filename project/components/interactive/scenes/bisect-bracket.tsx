"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import frameStyles from "../interactive.module.css";
import styles from "./visual-analysis.module.css";
import {
  BRACKET_PRESETS,
  applyBracketChoice,
  bracketPresetLabel,
  bracketStep,
  formatBracketNumber,
  formatInterval,
  initialBracketState,
  jumpLimitNote,
  type BracketChoice,
  type BracketInterval,
  type BracketPresetId,
} from "./bisect-bracket-model";

function useStageWidth(fallback = 620) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

type LastAction = {
  choice: BracketChoice;
  accepted: boolean;
  before: BracketInterval;
  mid: number;
  fa: number;
  fm: number;
  fb: number;
};

const PRESET_IDS: readonly BracketPresetId[] = ["continuous", "jump"];

export function BisectBracketScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const [presetId, setPresetId] = useState<BracketPresetId>("continuous");
  const [history, setHistory] = useState<BracketInterval[]>(() => initialBracketState("continuous").history);
  const [lastAction, setLastAction] = useState<LastAction | null>(null);
  const [wrapRef, width] = useStageWidth();
  const clipId = "bb-clip-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const preset = BRACKET_PRESETS[presetId];
  const current = history[history.length - 1];
  const steps = history.length - 1;
  const step = useMemo(() => bracketStep(preset, current), [preset, current]);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const switchPreset = (id: BracketPresetId) => {
    setPresetId(id);
    setHistory(initialBracketState(id).history);
    setLastAction(null);
  };
  const reset = () => {
    setHistory(initialBracketState(presetId).history);
    setLastAction(null);
  };
  const undo = () => {
    if (history.length <= 1) return;
    setHistory(history.slice(0, -1));
    setLastAction(null);
  };
  const choose = (choice: BracketChoice) => {
    if (step.atRoot) return;
    const before = current;
    const result = applyBracketChoice({ presetId, history }, choice);
    setLastAction({
      choice,
      accepted: result.step.accepted,
      before,
      mid: result.step.mid,
      fa: result.step.fa,
      fm: result.step.fm,
      fb: result.step.fb,
    });
    if (result.step.accepted && result.state.history !== history) {
      setHistory(result.state.history);
    }
  };

  const n = (value: number) => formatBracketNumber(value, 4);
  const trim = (value: number) => {
    const text = formatBracketNumber(value, 4);
    return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
  };
  const sign = (value: number) => {
    if (Math.abs(value) <= 1e-12) return "= 0";
    return value < 0 ? "< 0" : "> 0";
  };
  const signColor = (value: number) =>
    Math.abs(value) <= 1e-12 ? "var(--accent-ink)" : value < 0 ? "var(--study-brick-ink)" : "var(--study-jade-ink)";

  const halfName = (choice: BracketChoice) =>
    en ? (choice === "left" ? "left half" : "right half") : choice === "left" ? "左半段" : "右半段";
  const promptText = en
    ? `Step ${steps}: bracket ${formatInterval(current)} has length ${n(step.length)}; midpoint m = ${n(step.mid)}, f(m) = ${n(step.fm)}. Keep the half whose endpoints still have opposite signs.`
    : `第 ${steps} 步：区间 ${formatInterval(current)}，长度 ${n(step.length)}；中点 m = ${n(step.mid)}，f(m) = ${n(step.fm)}。只有端点仍异号的半段才能保留零点。`;
  const jumpNote = preset.zeroFree
    ? en
      ? `This step function is discontinuous at x = 0 and only takes −1 and 1, so it has no zero.${jumpLimitNote(presetId, steps) ? " The bracket shrinks towards x = 0, yet f(0) = 1 ≠ 0." : ""}`
      : `该阶跃函数在 x = 0 间断，只取 −1 和 1，没有零点。${jumpLimitNote(presetId, steps) ? "区间已缩向 x = 0，但 f(0) = 1 ≠ 0。" : ""}`
    : "";
  let feedbackText = "";
  let feedbackOk = false;
  if (lastAction) {
    const { choice, accepted, before, mid, fa, fm, fb } = lastAction;
    const info =
      choice === "left"
        ? { interval: { a: before.a, b: mid }, x1: before.a, v1: fa, x2: mid, v2: fm }
        : { interval: { a: mid, b: before.b }, x1: mid, v1: fm, x2: before.b, v2: fb };
    if (accepted) {
      feedbackOk = true;
      feedbackText = en
        ? `Kept the ${halfName(choice)} ${formatInterval(info.interval)}: f(${n(info.x1)}) = ${n(info.v1)} ${sign(info.v1)} and f(${n(info.x2)}) = ${n(info.v2)} ${sign(info.v2)} still have opposite signs; the length halves to ${n((before.b - before.a) / 2)}.`
        : `保留${halfName(choice)} ${formatInterval(info.interval)}：两端 f(${n(info.x1)}) = ${n(info.v1)} ${sign(info.v1)}、f(${n(info.x2)}) = ${n(info.v2)} ${sign(info.v2)} 仍异号，长度减半为 ${n((before.b - before.a) / 2)}。`;
    } else {
      const other: BracketChoice = choice === "left" ? "right" : "left";
      feedbackText = en
        ? `Cannot keep the ${halfName(choice)} ${formatInterval(info.interval)}: f(${n(info.x1)}) = ${n(info.v1)} ${sign(info.v1)} and f(${n(info.x2)}) = ${n(info.v2)} ${sign(info.v2)} have the same sign, so a zero is not guaranteed there. Choose the ${halfName(other)} instead.`
        : `不能保留${halfName(choice)} ${formatInterval(info.interval)}：两端 f(${n(info.x1)}) = ${n(info.v1)} ${sign(info.v1)}、f(${n(info.x2)}) = ${n(info.v2)} ${sign(info.v2)} 同号，零点未必在所选半段内。请改选${halfName(other)}。`;
    }
  }
  const probeText = feedbackText || `${promptText}${jumpNote ? ` ${jumpNote}` : ""}`;
  const root = preset.root;
  const rootInside = root !== null && current.a <= root && root <= current.b;
  const readoutText = en
    ? `bracket ${formatInterval(current)} · length = 2⁻${steps} = ${n(step.length)} · f(a) = ${n(step.fa)}, f(b) = ${n(step.fb)}${root !== null ? ` · √2 ${rootInside ? "inside" : "outside"} the bracket` : ""}`
    : `区间 ${formatInterval(current)} · 长度 = 2⁻${steps} = ${n(step.length)} · f(a) = ${n(step.fa)}，f(b) = ${n(step.fb)}${root !== null ? ` · √2 ${rootInside ? "在区间内" : "不在区间内"}` : ""}`;
  const announcement = feedbackText || promptText + (jumpNote ? " " + jumpNote : "");

  const compact = width < 440;
  const padL = compact ? 36 : 44;
  const padR = compact ? 12 : 16;
  const top = compact ? 26 : 28;
  const bottom = 30;
  const height = compact ? 280 : 300;
  const plotW = Math.max(140, width - padL - padR);
  const plotH = height - top - bottom;
  const v = preset.view;
  const X = (x: number) => padL + ((x - v.xMin) / (v.xMax - v.xMin)) * plotW;
  const Y = (y: number) => top + ((v.yMax - y) / (v.yMax - v.yMin)) * plotH;
  const inY = (y: number) => Math.max(top, Math.min(top + plotH, Y(y)));

  const xTicks = presetId === "continuous" ? [0, 0.5, 1, 1.5, 2] : [-1, -0.5, 0, 0.5, 1];
  const yTicks = presetId === "continuous" ? [-2, 0, 2, 4] : [-1, 0, 1, 2];
  const tickLabel = (value: number) => trim(Math.round(value * 100) / 100);

  // curve paths
  const sampleCount = 96;
  const fullCurvePath = (() => {
    if (preset.zeroFree) return "";
    const pts: string[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const x = v.sampleMin + ((v.sampleMax - v.sampleMin) * i) / sampleCount;
      const y = preset.f(x);
      pts.push(`${i === 0 ? "M" : "L"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`);
    }
    return pts.join(" ");
  })();
  const activeCurvePath = (() => {
    if (preset.zeroFree) return "";
    const pts: string[] = [];
    for (let i = 0; i <= sampleCount; i++) {
      const x = current.a + ((current.b - current.a) * i) / sampleCount;
      const y = preset.f(x);
      pts.push(`${i === 0 ? "M" : "L"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`);
    }
    return pts.join(" ");
  })();
  const jumpSegments = preset.zeroFree
    ? [
        { from: v.sampleMin, to: Math.min(v.sampleMax, 0), y: -1, openAtRight: v.sampleMin < 0 && v.sampleMax >= 0 },
        { from: Math.max(v.sampleMin, 0), to: v.sampleMax, y: 1, openAtRight: false },
      ]
    : [];
  const jumpActive = preset.zeroFree
    ? [
        current.a < 0 ? { from: current.a, to: Math.min(current.b, 0), y: -1 } : null,
        current.b > 0 ? { from: Math.max(current.a, 0), to: current.b, y: 1 } : null,
      ].filter((item): item is { from: number; to: number; y: number } => item !== null && item.to > item.from + 1e-12)
    : [];

  const rejectedHalf =
    lastAction && !lastAction.accepted
      ? lastAction.choice === "left"
        ? { a: lastAction.before.a, b: lastAction.mid }
        : { a: lastAction.mid, b: lastAction.before.b }
      : null;

  const halo = {
    stroke: "var(--page-sheet)",
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
  };

  const midLabelY = preset.zeroFree ? Y(step.fm) + 19 : Math.max(top + 16, Y(step.fm) - 10);
  const annY = top + plotH - 6;
  const annLabelX = Math.max(padL + 46, Math.min(padL + plotW - 46, (X(current.a) + X(current.b)) / 2));
  const aLetterX = X(current.a) > padL + plotW - 26 ? X(current.a) - 6 : X(current.a) + 6;
  const aLetterAnchor = X(current.a) > padL + plotW - 26 ? "end" : "start";

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (key === "ArrowLeft") {
      event.preventDefault();
      choose("left");
    } else if (key === "ArrowRight") {
      event.preventDefault();
      choose("right");
    } else if (key === "Backspace") {
      event.preventDefault();
      undo();
    } else if (key.toLowerCase() === "r") {
      event.preventDefault();
      reset();
    }
  };

  return (
    <div onKeyDown={handleKeyDown}>
    <InteractiveFrame
      sceneId={sceneId}
      title={{ zh: "手选保留哪一半，零点才留得住？", en: "Which half keeps the zero between opposite signs?" }}
      inline
      stageHeight="auto"
      headerControls={
        <>
          <button type="button" className={frameStyles.btn} disabled={step.atRoot} onClick={() => choose("left")}>
            <UiText zh="保留左半段" en="Keep left half" />
          </button>
          <button type="button" className={frameStyles.btn} disabled={step.atRoot} onClick={() => choose("right")}>
            <UiText zh="保留右半段" en="Keep right half" />
          </button>
          <button type="button" className={frameStyles.btn} disabled={history.length <= 1} onClick={undo}>
            <UiText zh="撤销" en="Undo" />
          </button>
          <button type="button" className={frameStyles.btn} onClick={reset}>
            <UiText zh="重置" en="Reset" />
          </button>
        </>
      }
      toolbar={
        <div className={frameStyles.btnGroup} role="group" {...uiLabel("选择函数", "Choose function")}>
          {PRESET_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={frameStyles.btn}
              aria-pressed={presetId === id}
              onClick={() => switchPreset(id)}
            >
              {en
                ? id === "continuous"
                  ? "Continuous f(x) = x² − 2"
                  : "Discontinuous step function"
                : bracketPresetLabel(id, "zh")}
            </button>
          ))}
        </div>
      }
      probe={<span className={styles.note}>{probeText}</span>}
      readout={<span className={styles.readoutText}>{readoutText}</span>}
      announcement={announcement}
    >
      <div className={styles.stageInner}>
        <div className={styles.legend} aria-hidden="true">
          <span className={styles.legendItem} style={{ color: "var(--ink)" }}>
            <span className={styles.swatch} />
            {preset.zeroFree ? (en ? "step function" : "阶跃函数") : en ? "f(x) = x² − 2" : "f(x) = x² − 2"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--accent-ink)" }}>
            <span className={styles.swatchDash} />
            {en ? "current bracket [a, b]" : "当前区间 [a, b]"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-brick-ink)" }}>
            <span className={styles.swatchDot} />
            {en ? "negative endpoint" : "负值端点"}
          </span>
          <span className={styles.legendItem} style={{ color: "var(--study-jade-ink)" }}>
            <span className={styles.swatchDot} />
            {en ? "positive endpoint" : "正值端点"}
          </span>
        </div>
        <div className={styles.chips} aria-hidden="true">
          <span className={styles.chip} style={{ color: signColor(step.fa) }}>
            {`f(a) = ${trim(step.fa)} ${sign(step.fa)}`}
          </span>
          <span className={styles.chip} style={{ color: "var(--accent-ink)" }}>
            {`f(m) = ${trim(step.fm)} ${sign(step.fm)}`}
          </span>
          <span className={styles.chip} style={{ color: signColor(step.fb) }}>
            {`f(b) = ${trim(step.fb)} ${sign(step.fb)}`}
          </span>
          <span className={styles.chip} style={{ color: "var(--muted)" }}>
            {en ? `b − a = ${trim(step.length)}` : `区间长度 = ${trim(step.length)}`}
          </span>
        </div>
        <div className={styles.svgWrap} ref={wrapRef}>
          <svg
            className={styles.svg}
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            role="img"
            aria-label={`${probeText} ${readoutText}`}
          >
            <defs>
              <clipPath id={clipId}>
                <rect x={padL} y={top} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* grid */}
            <g stroke="var(--rule)" strokeWidth={1}>
              {yTicks.map((value) => (
                <line key={`yg-${value}`} x1={padL} y1={Y(value)} x2={padL + plotW} y2={Y(value)} />
              ))}
              {xTicks.filter((value) => value !== 0).map((value) => (
                <line key={`xg-${value}`} x1={X(value)} y1={top} x2={X(value)} y2={top + plotH} />
              ))}
            </g>

            {/* rejected half tint */}
            {rejectedHalf ? (
              <rect
                x={X(rejectedHalf.a)}
                y={top}
                width={Math.max(1, X(rejectedHalf.b) - X(rejectedHalf.a))}
                height={plotH}
                fill="color-mix(in srgb, var(--study-brick-ink) 10%, transparent)"
              />
            ) : null}

            {/* current bracket */}
            <rect
              x={X(current.a)}
              y={top}
              width={Math.max(1, X(current.b) - X(current.a))}
              height={plotH}
              fill="color-mix(in srgb, var(--accent-ink) 8%, transparent)"
            />
            <g stroke="var(--accent-ink)" strokeWidth={1.5} strokeDasharray="5 4">
              <line x1={X(current.a)} y1={top} x2={X(current.a)} y2={top + plotH} />
              <line x1={X(current.b)} y1={top} x2={X(current.b)} y2={top + plotH} />
            </g>

            {/* axes */}
            <line x1={padL} y1={Y(0)} x2={padL + plotW} y2={Y(0)} stroke="var(--muted)" strokeWidth={1.3} />
            <line x1={padL} y1={top} x2={padL} y2={Y(0)} stroke="var(--muted)" strokeWidth={1.3} />

            {/* curve */}
            <g clipPath={`url(#${clipId})`}>
              {preset.zeroFree ? (
                <>
                  {jumpSegments.map((seg, index) => (
                    <line
                      key={`js-${index}`}
                      x1={X(seg.from)}
                      y1={Y(seg.y)}
                      x2={X(seg.to)}
                      y2={Y(seg.y)}
                      stroke="var(--muted)"
                      strokeWidth={2}
                      opacity={0.45}
                    />
                  ))}
                  {jumpActive.map((seg, index) => (
                    <line
                      key={`ja-${index}`}
                      x1={X(seg.from)}
                      y1={Y(seg.y)}
                      x2={X(seg.to)}
                      y2={Y(seg.y)}
                      stroke="var(--ink)"
                      strokeWidth={2.8}
                    />
                  ))}
                </>
              ) : (
                <>
                  <path d={fullCurvePath} fill="none" stroke="var(--muted)" strokeWidth={1.8} opacity={0.45} />
                  <path d={activeCurvePath} fill="none" stroke="var(--ink)" strokeWidth={2.6} strokeLinecap="round" />
                </>
              )}
            </g>

            {/* discontinuity of the step function */}
            {preset.zeroFree && preset.discontinuity !== null ? (
              <g>
                <line
                  x1={X(preset.discontinuity)}
                  y1={Y(-1)}
                  x2={X(preset.discontinuity)}
                  y2={Y(1)}
                  stroke="var(--study-brick-ink)"
                  strokeWidth={1.4}
                  strokeDasharray="3 3"
                />
                <circle cx={X(0)} cy={Y(-1)} r={4.5} fill="var(--page-sheet)" stroke="var(--ink)" strokeWidth={2} />
                <circle cx={X(0)} cy={Y(1)} r={4.5} fill="var(--ink)" stroke="var(--page-sheet)" strokeWidth={1.5} />
                <text x={padL + 6} y={top + 15} fontSize={14} fontWeight={600} fill="var(--study-brick-ink)" textAnchor="start" {...halo}>
                  {en ? "jump at x = 0, f(0) = 1" : "x = 0 间断，f(0) = 1"}
                </text>
              </g>
            ) : null}

            {/* reference root */}
            {root !== null ? (
              <g>
                <circle cx={X(root)} cy={Y(0)} r={3.6} fill="var(--study-jade-ink)" />
                <text x={padL + 6} y={top + 15} fontSize={14} fontWeight={600} fill="var(--study-jade-ink)" textAnchor="start" {...halo}>
                  {`√2 ≈ ${trim(Math.round(root * 100) / 100)}`}
                </text>
              </g>
            ) : null}

            {/* midpoint */}
            <g>
              <line
                x1={X(step.mid)}
                y1={Y(0)}
                x2={X(step.mid)}
                y2={Y(step.fm)}
                stroke="var(--accent-ink)"
                strokeWidth={1.4}
                strokeDasharray="3 3"
              />
              <circle cx={X(step.mid)} cy={Y(step.fm)} r={4.6} fill="var(--accent-ink)" stroke="var(--page-sheet)" strokeWidth={1.5} />
              <text x={X(step.mid)} y={midLabelY} fontSize={14} fontWeight={600} fill="var(--accent-ink)" textAnchor="middle" {...halo}>
                {en ? `m = ${trim(step.mid)}, f(m) = ${trim(step.fm)}` : `m = ${trim(step.mid)}，f(m) = ${trim(step.fm)}`}
              </text>
            </g>

            {/* endpoints */}
            <g clipPath={`url(#${clipId})`}>
              <circle cx={X(current.a)} cy={Y(step.fa)} r={5.2} fill={signColor(step.fa)} stroke="var(--page-sheet)" strokeWidth={2} />
              <circle cx={X(current.b)} cy={Y(step.fb)} r={5.2} fill={signColor(step.fb)} stroke="var(--page-sheet)" strokeWidth={2} />
            </g>
            <g fontSize={14} fontWeight={600} fill="var(--ink)" {...halo}>
              <text x={aLetterX} y={Math.max(top + 16, Math.min(top + plotH - 4, Y(step.fa) + 5))} textAnchor={aLetterAnchor}>
                a
              </text>
              <text x={X(current.b) - (X(current.b) < padL + 26 ? -6 : 6)} y={Math.max(top + 16, Math.min(top + plotH - 4, Y(step.fb) + 5))} textAnchor={X(current.b) < padL + 26 ? "start" : "end"}>
                b
              </text>
            </g>

            {/* bracket length */}
            <g>
              <line x1={X(current.a)} y1={annY} x2={X(current.b)} y2={annY} stroke="var(--muted)" strokeWidth={1.3} />
              <line x1={X(current.a)} y1={annY - 4} x2={X(current.a)} y2={annY + 4} stroke="var(--muted)" strokeWidth={1.3} />
              <line x1={X(current.b)} y1={annY - 4} x2={X(current.b)} y2={annY + 4} stroke="var(--muted)" strokeWidth={1.3} />
              <text x={annLabelX} y={annY - 6} fontSize={14} fontWeight={600} fill="var(--muted)" textAnchor="middle" {...halo}>
                {`b − a = ${trim(step.length)}`}
              </text>
            </g>

            {/* tick labels */}
            <g fontSize={14} fill="var(--muted)">
              {yTicks.map((value) => (
                <text key={`yt-${value}`} x={padL - 6} y={inY(value) + 5} textAnchor="end">
                  {tickLabel(value)}
                </text>
              ))}
              {xTicks.map((value) => (
                <text key={`xt-${value}`} x={X(value)} y={Y(0) + 16} textAnchor="middle">
                  {tickLabel(value)}
                </text>
              ))}
            </g>
          </svg>
        </div>
        <p className={`${styles.note} ${feedbackOk ? styles.statusOk : lastAction ? styles.statusBad : styles.hint}`} aria-live="off">
          {en ? "← / → keep a half · Backspace undo · R reset" : "← / → 保留半段 · Backspace 撤销 · R 重置"}
        </p>
      </div>
    </InteractiveFrame>
    </div>
  );
}
