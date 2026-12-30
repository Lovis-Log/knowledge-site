"use client";

import { mathReadout } from "../scene-math-text";

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import frameStyles from "../interactive.module.css";
import styles from "./least-squares.module.css";
import {
  LS_PRESETS,
  getLsPreset,
  lsChecks,
  lsClampIndices,
  lsClosedForm,
  lsDragLevel,
  lsDragSlope,
  lsLine,
  lsOptimumIndices,
  lsPresetForContext,
  type LsPoint,
  type LsPreset,
  type LsPresetId,
} from "./least-squares-model";

const SVG_W = 360;
const SVG_H = 300;
const PAD = { left: 32, right: 10, top: 12, bottom: 26 };
const INNER_W = SVG_W - PAD.left - PAD.right;
const INNER_H = SVG_H - PAD.top - PAD.bottom;

function fmtNum(value: number, digits = 3): string {
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded).replace("-", "−");
}

function fraction(value: number, maxDenominator = 12): string {
  if (Math.abs(value) < 1e-9) return "0";
  const sign = value < 0 ? "−" : "";
  const magnitude = Math.abs(value);
  if (Math.abs(magnitude - Math.round(magnitude)) < 1e-9) {
    return `${sign}${Math.round(magnitude)}`;
  }
  for (let denominator = 2; denominator <= maxDenominator; denominator += 1) {
    const numerator = Math.round(magnitude * denominator);
    if (Math.abs(magnitude - numerator / denominator) < 1e-9) {
      if (numerator % denominator === 0) return `${sign}${numerator / denominator}`;
      return `${sign}${numerator}/${denominator}`;
    }
  }
  return `${sign}${fmtNum(magnitude, 3)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

interface LsState {
  i0: number;
  i1: number;
}

interface DragState {
  kind: "level" | "slope";
  pointerId: number;
  startI0: number;
  startI1: number;
  capture: Element | null;
}

function initialState(preset: LsPreset): LsState {
  return { i0: preset.defaultI0, i1: preset.defaultI1 };
}

export function LeastSquaresScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const presetId: LsPresetId = lsPresetForContext(sceneContext) ?? "modeling";
  const preset = getLsPreset(presetId);
  const lecture = presetId === "la16";
  const domain = preset.domain;
  const scaleX = INNER_W / (domain.xMax - domain.xMin);
  const scaleY = INNER_H / (domain.yMax - domain.yMin);
  const sx = (x: number) => PAD.left + (x - domain.xMin) * scaleX;
  const sy = (y: number) => PAD.top + (domain.yMax - y) * scaleY;
  const toWorldY = (py: number) => domain.yMax - (py - PAD.top) / scaleY;

  const [state, setState] = useState<LsState>(() => initialState(preset));
  const stateRef = useRef(state);
  stateRef.current = state;
  const [announcement, setAnnouncement] = useState("");
  const [dragKind, setDragKind] = useState<"level" | "slope" | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  useEffect(() => {
    const next = initialState(presetId === "la16" ? LS_PRESETS.la16 : LS_PRESETS.modeling);
    stateRef.current = next;
    setState(next);
  }, [presetId]);

  const { i0, i1 } = state;
  const line = lsLine(preset, i0, i1);
  const checks = lsChecks(preset.points, line.b0, line.b1);
  const optimum = lsClosedForm(preset.points);
  const optimumIndices = lsOptimumIndices(preset);
  const optimal = i0 === optimumIndices.i0 && i1 === optimumIndices.i1;
  const minSse = optimum.sse;
  const gap = Math.max(0, checks.sse - minSse);

  const b0Sym = lecture ? "C" : "b₀";
  const b1Sym = lecture ? "D" : "b₁";
  const xSym = lecture ? "t" : "x";
  const ySym = lecture ? "b" : "y";

  const b0Text = lecture ? fraction(line.b0) : fmtNum(line.b0, 2);
  const b1Text = lecture ? fraction(line.b1) : fmtNum(line.b1, 2);
  const b0ValueText = lecture ? fraction(line.b0) : fmtNum(line.b0, 2);
  const b1ValueText = lecture ? fraction(line.b1) : fmtNum(line.b1, 2);
  const slopeTerm = lecture
    ? (b1Text === "1/2" ? "t/2" : `${b1Text}t`)
    : `${b1Text}x`;
  const lineFormula = lecture
    ? `b = ${b0Text} + ${slopeTerm}`
    : `ŷ = ${b0Text} + ${b1Text}x`;

  const signed = (value: number, digits = 3): string => {
    const text = fmtNum(value, digits);
    if (text === "0") return "0";
    return text.startsWith("−") ? text : `+${text}`;
  };

  const residualVector = checks.residuals.map(value => (lecture ? fraction(value) : fmtNum(value, 3)));
  const dotText = (value: number) => (Math.abs(value) < 1e-9 ? "0" : fmtNum(value, 3));
  const ok0 = Math.abs(checks.sumResidual) < 1e-9;
  const ok1 = Math.abs(checks.sumXResidual) < 1e-9;

  const statusText = (): string => {
    if (lecture) {
      if (optimal) {
        return en
          ? `Residual is orthogonal to both columns of A: e·(1,1,1) = 0 and e·(1,2,3) = 0, so the normal equations hold.`
          : `残差与 A 的两列正交：e·(1,1,1) = 0，e·(1,2,3) = 0，正规方程成立。`;
      }
      return en
        ? `Not orthogonal yet: e·(1,1,1) = ${dotText(checks.sumResidual)}, e·(1,2,3) = ${dotText(checks.sumXResidual)}. Move to C = 2/3, D = 1/2.`
        : `尚未正交：e·(1,1,1) = ${dotText(checks.sumResidual)}，e·(1,2,3) = ${dotText(checks.sumXResidual)}；继续调到 C = 2/3、D = 1/2。`;
    }
    if (optimal) {
      return en
        ? `At the least-squares solution: ${lineFormula} with Σeᵢ² = ${fmtNum(checks.sse, 3)} (minimum).`
        : `已到最小二乘解：${lineFormula}，Σeᵢ² = ${fmtNum(checks.sse, 3)}（最小）。`;
    }
    return en
      ? `Current Σeᵢ² = ${fmtNum(checks.sse, 3)}, which is ${fmtNum(gap, 3)} above the minimum ${fmtNum(minSse, 3)} at the least-squares solution.`
      : `当前 Σeᵢ² = ${fmtNum(checks.sse, 3)}，比最小二乘解的 ${fmtNum(minSse, 3)} 大 ${fmtNum(gap, 3)}。`;
  };

  const describeState = (next: LsState): string => {
    const nextLine = lsLine(preset, next.i0, next.i1);
    const nextChecks = lsChecks(preset.points, nextLine.b0, nextLine.b1);
    if (lecture) {
      const isOpt = next.i0 === optimumIndices.i0 && next.i1 === optimumIndices.i1;
      return en
        ? `C = ${fraction(nextLine.b0)}, D = ${fraction(nextLine.b1)}. e·(1,1,1) = ${dotText(nextChecks.sumResidual)}, e·(1,2,3) = ${dotText(nextChecks.sumXResidual)}${isOpt ? "; orthogonal to both columns." : "."}`
        : `C = ${fraction(nextLine.b0)}，D = ${fraction(nextLine.b1)}。e·(1,1,1) = ${dotText(nextChecks.sumResidual)}，e·(1,2,3) = ${dotText(nextChecks.sumXResidual)}${isOpt ? "，与两列正交。" : "。"}`;
    }
    const isOpt = next.i0 === optimumIndices.i0 && next.i1 === optimumIndices.i1;
    return en
      ? `b₀ = ${fmtNum(nextLine.b0, 2)}, b₁ = ${fmtNum(nextLine.b1, 2)}, Σeᵢ² = ${fmtNum(nextChecks.sse, 3)}${isOpt ? " (minimum)." : "."}`
      : `b₀ = ${fmtNum(nextLine.b0, 2)}，b₁ = ${fmtNum(nextLine.b1, 2)}，Σeᵢ² = ${fmtNum(nextChecks.sse, 3)}${isOpt ? "（最小）。" : "。"}`;
  };

  const commit = (next: LsState) => {
    stateRef.current = next;
    setState(next);
    setAnnouncement(describeState(next));
  };

  const computeDrag = (
    kind: "level" | "slope",
    clientX: number,
    clientY: number,
    previous: LsState,
  ): LsState => {
    const svg = svgRef.current;
    if (!svg) return previous;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return previous;
    const py = ((clientY - rect.top) / rect.height) * SVG_H;
    const worldY = toWorldY(py);
    return kind === "level"
      ? lsDragLevel(preset, previous.i0, previous.i1, worldY, preset.handleXa)
      : lsDragSlope(preset, previous.i0, previous.i1, worldY, preset.handleXa, preset.handleXb);
  };

  const beginDrag = (kind: "level" | "slope", event: ReactPointerEvent<SVGCircleElement | SVGPolygonElement>) => {
    if (dragRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const capture = event.currentTarget;
    try {
      capture.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
    dragRef.current = {
      kind,
      pointerId: event.pointerId,
      startI0: stateRef.current.i0,
      startI1: stateRef.current.i1,
      capture,
    };
    setDragKind(kind);
  };

  const moveDrag = (event: ReactPointerEvent<SVGCircleElement | SVGPolygonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const next = computeDrag(drag.kind, event.clientX, event.clientY, stateRef.current);
    stateRef.current = next;
    setState(next);
  };

  const endDrag = (event: ReactPointerEvent<SVGCircleElement | SVGPolygonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const next = computeDrag(drag.kind, event.clientX, event.clientY, stateRef.current);
    dragRef.current = null;
    setDragKind(null);
    if (drag.capture?.hasPointerCapture?.(drag.pointerId)) {
      drag.capture.releasePointerCapture(drag.pointerId);
    }
    commit(next);
  };

  const cancelDrag = useCallback(() => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragKind(null);
    if (drag.capture?.hasPointerCapture?.(drag.pointerId)) {
      drag.capture.releasePointerCapture(drag.pointerId);
    }
    const restored = { i0: drag.startI0, i1: drag.startI1 };
    stateRef.current = restored;
    setState(restored);
    setAnnouncement(en ? "Drag cancelled." : "已取消拖动。");
  }, [en]);

  const handlePointerCancel = (event: ReactPointerEvent<SVGCircleElement | SVGPolygonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    cancelDrag();
  };

  const handleLostCapture = (event: ReactPointerEvent<SVGCircleElement | SVGPolygonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    cancelDrag();
  };

  useEffect(() => {
    if (!dragKind) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelDrag();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dragKind, cancelDrag]);

  const reset = () => commit(initialState(preset));
  const snapToOptimum = () => commit({ i0: optimumIndices.i0, i1: optimumIndices.i1 });

  const changeIndex = (which: "i0" | "i1", raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    setState(previous => {
      const next = which === "i0"
        ? lsClampIndices(preset, value, previous.i1)
        : lsClampIndices(preset, previous.i0, value);
      stateRef.current = next;
      return next;
    });
  };

  const handleY = (xValue: number): number => line.b0 + line.b1 * xValue;
  const topLimit = PAD.top + 9;
  const bottomLimit = PAD.top + INNER_H - 9;
  const handleScreen = (xValue: number, yValue: number) => ({
    x: sx(xValue),
    y: clamp(sy(yValue), topLimit, bottomLimit),
  });
  const levelHandle = handleScreen(preset.handleXa, handleY(preset.handleXa));
  const slopeHandle = handleScreen(preset.handleXb, handleY(preset.handleXb));

  const plotClipId = `${uid}-ls-clip`;
  const plotRect = (
    <defs>
      <clipPath id={plotClipId}>
        <rect x={sx(domain.xMin)} y={sy(domain.yMax)} width={sx(domain.xMax) - sx(domain.xMin)} height={sy(domain.yMin) - sy(domain.yMax)} />
      </clipPath>
    </defs>
  );

  const handleEventProps = (kind: "level" | "slope") => ({
    onPointerDown: (event: ReactPointerEvent<SVGCircleElement | SVGPolygonElement>) => beginDrag(kind, event),
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: handlePointerCancel,
    onLostPointerCapture: handleLostCapture,
  });

  const samplesText = (points: readonly LsPoint[], key: "x" | "y") => points.map(point => fmtNum(point[key], 2)).join(", ");

  const readoutRows: Array<{ label: string; value: ReactNode }> = [];
  if (lecture) {
    readoutRows.push(
      { label: en ? "Current line" : "当前直线", value: lineFormula },
      {
        label: en ? "Residual vector e" : "残差向量 e",
        value: (
          <>
            (
            {residualVector.map((value, index) => (
              <Fragment key={index}>
                {index > 0 ? ", " : ""}
                <span className={styles.nowrap}>{mathReadout(value)}</span>
              </Fragment>
            ))}
            )
          </>
        ),
      },
      {
        label: en ? "Sum of squares" : "残差平方和",
        value: (
          <>
            Q = {mathReadout(fraction(checks.sse))} ≈ {fmtNum(checks.sse, 3)}
            {en ? " · min " : " · 最小 "}
            {mathReadout(fraction(minSse))} ≈ {fmtNum(minSse, 3)}
          </>
        ),
      },
      {
        label: "e·(1,1,1)",
        value: (
          <>
            <strong data-off={ok0 ? undefined : true}>{dotText(checks.sumResidual)}</strong>
            {ok0
              ? (en ? " ✓ orthogonal to column 1 of A" : " ✓ 与 A 第 1 列 (1,1,1) 正交")
              : (en ? " ≠ 0 (column 1 of A)" : " ≠ 0（A 第 1 列 (1,1,1)）")}
          </>
        ),
      },
      {
        label: "e·(1,2,3)",
        value: (
          <>
            <strong data-off={ok1 ? undefined : true}>{dotText(checks.sumXResidual)}</strong>
            {ok1
              ? (en ? " ✓ orthogonal to column 2 of A" : " ✓ 与 A 第 2 列 (1,2,3) 正交")
              : (en ? " ≠ 0 (column 2 of A)" : " ≠ 0（A 第 2 列 (1,2,3)）")}
          </>
        ),
      },
      {
        label: en ? "Least-squares solution" : "最小二乘解",
        value: `C = ${fraction(optimum.b0)}，D = ${fraction(optimum.b1)}${en ? "; " : "；"}Q* = ${fraction(minSse)} ≈ ${fmtNum(minSse, 3)}`,
      },
    );
  } else {
    readoutRows.push(
      {
        label: en ? "Supplementary slice" : "补充单变量切片",
        value: `x = ${samplesText(preset.points, "x")}；y = ${samplesText(preset.points, "y")}${en ? " (not the textbook multivariate data)" : "（非原书多元数据）"}`,
      },
      { label: en ? "Current line" : "当前直线", value: lineFormula },
      { label: en ? "Current Σeᵢ²" : "当前平方和", value: `Σeᵢ² = ${fmtNum(checks.sse, 3)}` },
      {
        label: en ? "Least-squares solution" : "最小二乘解",
        value: `(b₀, b₁) = (${fmtNum(optimum.b0, 3)}, ${fmtNum(optimum.b1, 3)})，Σeᵢ² = ${fmtNum(minSse, 3)}`,
      },
      {
        label: en ? "Vertical residuals" : "竖直残差（非垂距）",
        value: (
          <>
            {checks.residuals.map((value, index) => (
              <Fragment key={index}>
                {index > 0 ? (en ? ", " : "、") : ""}
                <span className={styles.nowrap}>{signed(value, 2)}</span>
              </Fragment>
            ))}
          </>
        ),
      },
    );
  }

  const svgAria = en
    ? `Scatter plot with ${preset.points.length} samples and the fitted line ${lineFormula}. Vertical residuals: ${checks.residuals.map(value => fmtNum(value, 3)).join(", ")}. ${statusText()}`
    : `${preset.points.length} 个样本与拟合直线 ${lineFormula} 的散点图。竖直残差：${checks.residuals.map(value => fmtNum(value, 3)).join("、")}。${statusText()}`;

  const title = lecture
    ? {
        zh: "拖直线：最优解处残差与 A 的两列正交吗？",
        en: "Drag the line: is the optimal residual orthogonal to both columns of A?",
      }
    : {
        zh: "拖动直线：竖直残差平方和最小在哪里？",
        en: "Drag the line: where is the vertical residual sum of squares smallest?",
      };

  const xticks = preset.xticks;
  const yticks = preset.yticks;
  const yTickDigits = yticks.some(tick => !Number.isInteger(tick));

  const i0Fill = {
    "--pct": `${((i0 - preset.i0Min) / (preset.i0Max - preset.i0Min)) * 100}%`,
  } as CSSProperties;
  const i1Fill = {
    "--pct": `${((i1 - preset.i1Min) / (preset.i1Max - preset.i1Min)) * 100}%`,
  } as CSSProperties;

  const sliderValueText = (nextI0: number, nextI1: number): string => {
    const nextLine = lsLine(preset, nextI0, nextI1);
    const nextChecks = lsChecks(preset.points, nextLine.b0, nextLine.b1);
    if (lecture) {
      return en
        ? `C = ${fraction(nextLine.b0)}, D = ${fraction(nextLine.b1)}; e·(1,1,1) = ${dotText(nextChecks.sumResidual)}, e·(1,2,3) = ${dotText(nextChecks.sumXResidual)}`
        : `C = ${fraction(nextLine.b0)}，D = ${fraction(nextLine.b1)}；e·(1,1,1) = ${dotText(nextChecks.sumResidual)}，e·(1,2,3) = ${dotText(nextChecks.sumXResidual)}`;
    }
    return en
      ? `b₀ = ${fmtNum(nextLine.b0, 2)}, b₁ = ${fmtNum(nextLine.b1, 2)}; Σeᵢ² = ${fmtNum(nextChecks.sse, 3)}`
      : `b₀ = ${fmtNum(nextLine.b0, 2)}，b₁ = ${fmtNum(nextLine.b1, 2)}；Σeᵢ² = ${fmtNum(nextChecks.sse, 3)}`;
  };

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={title}
      inline
      stageHeight="auto"
      headerControls={
        <button type="button" className={frameStyles.btn} onClick={reset}>
          {en ? "Reset" : "重置"}
        </button>
      }
      toolbar={
        lecture ? (
          <button
            type="button"
            className={frameStyles.btn}
            aria-pressed={optimal}
            onClick={snapToOptimum}
          >
            {en ? "Use the least-squares solution" : "回到最小二乘解"}
          </button>
        ) : (
          <>
            <span className={styles.sliceNote}>{en ? "Supplementary univariate slice (not textbook data)" : "补充单变量切片（非原书数据）"}</span>
            <button
              type="button"
              className={frameStyles.btn}
              aria-pressed={optimal}
              onClick={snapToOptimum}
            >
              {en ? "Snap to least-squares solution" : "对齐最小二乘解"}
            </button>
          </>
        )
      }
      announcement={announcement}
    >
      <div className={styles.root} data-ls-preset={presetId}>
        <div className={styles.body}>
          <div className={styles.plotCol}>
            <svg
              ref={svgRef}
              className={styles.svg}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              role="img"
              aria-label={svgAria}
            >
              {plotRect}
              {xticks.map(tick => (
                <line key={`gx-${tick}`} x1={sx(tick)} y1={sy(domain.yMin)} x2={sx(tick)} y2={sy(domain.yMax)} stroke="var(--rule)" strokeWidth={0.9} />
              ))}
              {yticks.map(tick => (
                <line key={`gy-${tick}`} x1={sx(domain.xMin)} y1={sy(tick)} x2={sx(domain.xMax)} y2={sy(tick)} stroke="var(--rule)" strokeWidth={0.9} />
              ))}

              <line x1={sx(domain.xMin)} y1={sy(domain.yMin)} x2={sx(domain.xMax)} y2={sy(domain.yMin)} stroke="var(--muted)" strokeWidth={1.2} />
              <line x1={sx(domain.xMin)} y1={sy(domain.yMin)} x2={sx(domain.xMin)} y2={sy(domain.yMax)} stroke="var(--muted)" strokeWidth={1.2} />
              {xticks.map(tick => (
                <text key={`tx-${tick}`} className={styles.tickLabel} x={sx(tick)} y={sy(domain.yMin) + 15} textAnchor="middle">
                  {tick}
                </text>
              ))}
              {yticks.map(tick => (
                <text key={`ty-${tick}`} className={styles.tickLabel} x={sx(domain.xMin) - 7} y={sy(tick) + 4} textAnchor="end">
                  {yTickDigits ? fmtNum(tick, 1) : tick}
                </text>
              ))}
              <text className={styles.axisLabel} x={sx(domain.xMax)} y={sy(domain.yMin) + 16} textAnchor="end">{xSym}</text>
              <text className={styles.axisLabel} x={sx(domain.xMin) + 8} y={sy(domain.yMax) + 2} textAnchor="start">{ySym}</text>

              {/* fitted line */}
              <line
                x1={sx(domain.xMin)}
                y1={sy(handleY(domain.xMin))}
                x2={sx(domain.xMax)}
                y2={sy(handleY(domain.xMax))}
                stroke="var(--study-jade-ink)"
                strokeWidth={2.4}
                strokeLinecap="round"
                clipPath={`url(#${plotClipId})`}
              />

              {/* vertical residuals */}
              {preset.points.map((point, index) => {
                const fitted = handleY(point.x);
                const residual = point.y - fitted;
                if (Math.abs(residual) < 0.004) return null;
                return (
                  <g key={`res-${index}`}>
                    <line
                      x1={sx(point.x)}
                      y1={sy(point.y)}
                      x2={sx(point.x)}
                      y2={sy(fitted)}
                      stroke="var(--study-brick-ink)"
                      strokeWidth={2}
                      clipPath={`url(#${plotClipId})`}
                    />
                    <circle cx={sx(point.x)} cy={sy(fitted)} r={2} fill="var(--study-brick-ink)" />
                    {lecture ? (
                      <ResidualLabel text={fraction(residual)} x={sx(point.x) + 6} y={sy((point.y + fitted) / 2)} />
                    ) : null}
                  </g>
                );
              })}

              {/* sample points */}
              {preset.points.map((point, index) => (
                <circle
                  key={`pt-${index}`}
                  cx={sx(point.x)}
                  cy={sy(point.y)}
                  r={3.8}
                  fill="var(--ink)"
                  stroke="var(--page-sheet)"
                  strokeWidth={1.1}
                />
              ))}

              {/* level handle */}
              <g className={styles.handle}>
                <circle className={styles.halo} cx={levelHandle.x} cy={levelHandle.y} r={11} />
                <circle className={styles.ring} cx={levelHandle.x} cy={levelHandle.y} r={5.8} />
                <circle
                  cx={levelHandle.x}
                  cy={levelHandle.y}
                  r={4}
                  fill="var(--gold)"
                  stroke="var(--accent-ink)"
                  strokeWidth={1.4}
                />
                <circle cx={levelHandle.x} cy={levelHandle.y} r={1.3} fill="var(--accent-ink)" />
                <circle
                  className={styles.hit}
                  data-handle="level"
                  cx={levelHandle.x}
                  cy={levelHandle.y}
                  r={24}
                  style={{
                    touchAction: "none",
                    cursor: dragKind === "level"
                      ? 'url("/brand/cursor-grabbing.svg") 14 14, grabbing'
                      : 'url("/brand/cursor-grab.svg") 14 14, grab',
                  }}
                  {...handleEventProps("level")}
                />
              </g>

              {/* slope handle */}
              <g className={styles.handle}>
                <circle className={styles.halo} cx={slopeHandle.x} cy={slopeHandle.y} r={11} />
                <circle className={styles.ring} cx={slopeHandle.x} cy={slopeHandle.y} r={6.2} />
                <polygon
                  points={(() => {
                    const r = 4.4;
                    return `${slopeHandle.x},${slopeHandle.y - r} ${slopeHandle.x + r},${slopeHandle.y} ${slopeHandle.x},${slopeHandle.y + r} ${slopeHandle.x - r},${slopeHandle.y}`;
                  })()}
                  fill="var(--gold)"
                  stroke="var(--accent-ink)"
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                />
                <circle cx={slopeHandle.x} cy={slopeHandle.y} r={1.2} fill="var(--accent-ink)" />
                <circle
                  className={styles.hit}
                  data-handle="slope"
                  cx={slopeHandle.x}
                  cy={slopeHandle.y}
                  r={24}
                  style={{
                    touchAction: "none",
                    cursor: dragKind === "slope"
                      ? 'url("/brand/cursor-grabbing.svg") 14 14, grabbing'
                      : 'url("/brand/cursor-grab.svg") 14 14, grab',
                  }}
                  {...handleEventProps("slope")}
                />
              </g>
            </svg>

            <div className={styles.legend}>
              <span className={styles.legendItem}><span className={styles.swatchFit} />{en ? "Fitted line" : "拟合直线"}</span>
              <span className={styles.legendItem}><span className={styles.swatchResidual} />{en ? "Vertical residual" : "竖直残差"}</span>
              <span className={styles.legendItem}><span className={styles.swatchDot} />{en ? "Sample" : "样本点"}</span>
              <span className={styles.legendItem}><span className={styles.swatchGold} />{en ? "Shift" : "平移"}</span>
              <span className={styles.legendItem}><span className={styles.swatchGoldDiamond} />{en ? "Tilt" : "调斜率"}</span>
            </div>
          </div>

          <div className={styles.side}>
            <div className={styles.controls}>
              <div className={styles.control}>
                <div className={styles.controlHead}>
                  <label className={styles.controlLabel} htmlFor={`${uid}-i0`}>
                    {lecture
                      ? (en ? "Intercept C" : "截距 C")
                      : (en ? "Intercept b₀" : "截距 b₀")}
                  </label>
                  <span className={styles.controlValue}>{b0Sym} = {mathReadout(b0ValueText)}</span>
                </div>
                <input
                  id={`${uid}-i0`}
                  className={`${frameStyles.slider} ${styles.range}`}
                  type="range"
                  min={preset.i0Min}
                  max={preset.i0Max}
                  step={1}
                  value={i0}
                  style={i0Fill}
                  aria-valuetext={sliderValueText(i0, i1)}
                  onChange={event => changeIndex("i0", event.target.value)}
                />
              </div>
              <div className={styles.control}>
                <div className={styles.controlHead}>
                  <label className={styles.controlLabel} htmlFor={`${uid}-i1`}>
                    {lecture
                      ? (en ? "Slope D" : "斜率 D")
                      : (en ? "Slope b₁" : "斜率 b₁")}
                  </label>
                  <span className={styles.controlValue}>{b1Sym} = {mathReadout(b1ValueText)}</span>
                </div>
                <input
                  id={`${uid}-i1`}
                  className={`${frameStyles.slider} ${styles.range}`}
                  type="range"
                  min={preset.i1Min}
                  max={preset.i1Max}
                  step={1}
                  value={i1}
                  style={i1Fill}
                  aria-valuetext={sliderValueText(i0, i1)}
                  onChange={event => changeIndex("i1", event.target.value)}
                />
              </div>
            </div>

            <div className={styles.readout}>
              <p className={styles.status} data-ok={optimal || undefined}>{mathReadout(statusText())}</p>
              <dl className={styles.rows}>
                {readoutRows.map(row => (
                  <div className={styles.row} key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{typeof row.value === "string" ? mathReadout(row.value) : row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </InteractiveFrame>
  );
}

function ResidualLabel({ text, x, y }: { text: string; x: number; y: number }) {
  const match = /^(−?)(\d+)\/(\d+)$/.exec(text);
  const className = styles.residualLabel + " " + styles.haloText;
  if (!match) return <text className={className} x={x} y={y+4}>{text}</text>;
  const [, sign, top, bottom] = match;
  const w = Math.max(top.length, bottom.length) * 9 + 4;
  return <g className={className} transform={"translate(" + x + " " + y + ")"}>
    {sign && <text y={4}>{sign}</text>}
    <g transform={sign ? "translate(11 0)" : undefined} textAnchor="middle">
      <text x={w/2} y={-3}>{top}</text>
      <text x={w/2} y={14}>{bottom}</text>
      <path d={"M0 0H" + w} stroke="var(--study-brick-ink)" strokeWidth={1.4} />
    </g>
  </g>;
}
