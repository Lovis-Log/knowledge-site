"use client";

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
import styles from "./fit-vs-interpolate.module.css";
import {
  FIT_SAMPLE_CONFIG,
  fitClampSample,
  fitCurve,
  fitSummary,
  fitWithSample,
  type FitSample,
} from "./fit-vs-interpolate-model";

const SVG_W = 360;
const SVG_H = 288;
const PAD = { left: 24, right: 10, top: 12, bottom: 24 };
const DOMAIN = FIT_SAMPLE_CONFIG.domain;
const INNER_W = SVG_W - PAD.left - PAD.right;
const INNER_H = SVG_H - PAD.top - PAD.bottom;
const SPAN_X = DOMAIN.xMax - DOMAIN.xMin;
const SPAN_Y = DOMAIN.yMax - DOMAIN.yMin;
const SCALE = Math.min(INNER_W / SPAN_X, INNER_H / SPAN_Y);
const OFFSET_X = PAD.left + (INNER_W - SPAN_X * SCALE) / 2;
const OFFSET_Y = PAD.top + (INNER_H - SPAN_Y * SCALE) / 2;

function sx(x: number): number {
  return OFFSET_X + (x - DOMAIN.xMin) * SCALE;
}
function sy(y: number): number {
  return OFFSET_Y + (DOMAIN.yMax - y) * SCALE;
}
function toWorld(px: number, py: number): FitSample {
  return {
    x: DOMAIN.xMin + (px - OFFSET_X) / SCALE,
    y: DOMAIN.yMax - (py - OFFSET_Y) / SCALE,
  };
}

function fmtNum(value: number, digits = 2): string {
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded).replace("-", "−");
}

function signed(value: number, digits = 2): string {
  const text = fmtNum(value, digits);
  if (text === "0") return "0";
  return text.startsWith("−") ? text : `+${text}`;
}

interface DragState {
  pointerId: number;
  start: FitSample;
  capture: Element | null;
}

const INITIAL_SAMPLE = FIT_SAMPLE_CONFIG.initial[FIT_SAMPLE_CONFIG.dragIndex];

export function FitVsInterpolateScene({ sceneId, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [sample, setSample] = useState<FitSample>(() => ({ ...INITIAL_SAMPLE }));
  const sampleRef = useRef(sample);
  sampleRef.current = sample;
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const points = fitWithSample(FIT_SAMPLE_CONFIG, FIT_SAMPLE_CONFIG.initial, sample);
  const summary = fitSummary(points);
  const fit = summary.fit;
  const duplicate = summary.duplicate;
  const duplicateX = duplicate.duplicate ? duplicate.values[0] : undefined;
  const duplicatePoints = duplicateX === undefined
    ? []
    : points.filter(point => Math.abs(point.x - duplicateX) < 1e-9);

  const duplicateMessage = (() => {
    if (!duplicate.duplicate || duplicateX === undefined) return "";
    const sameY = duplicatePoints.length >= 2
      && Math.abs(duplicatePoints[0].y - duplicatePoints[1].y) < 1e-9;
    if (en) {
      return sameY
        ? `Repeated x: two samples coincide at (${fmtNum(duplicateX)}, ${fmtNum(duplicatePoints[0].y)}). Interpolation needs distinct x coordinates, so no interpolating curve exists; the least-squares line can still be computed.`
        : `Repeated x: two samples share x = ${fmtNum(duplicateX)} (y = ${duplicatePoints.map(point => fmtNum(point.y)).join(" and ")}). Interpolation needs distinct x coordinates, so no interpolating curve exists; the least-squares line can still be computed.`;
    }
    return sameY
      ? `横坐标重复：两个样本在 (${fmtNum(duplicateX)}, ${fmtNum(duplicatePoints[0].y)}) 重合。插值要求节点横坐标互不相同，插值曲线不存在；最小二乘直线仍可计算。`
      : `横坐标重复：x = ${fmtNum(duplicateX)} 处有两个样本（y = ${duplicatePoints.map(point => fmtNum(point.y)).join(" 与 ")}）。插值要求节点横坐标互不相同，插值曲线不存在；最小二乘直线仍可计算。`;
  })();

  const statusText = duplicate.duplicate
    ? (en
        ? "Repeated x: no interpolating curve exists; the least-squares line is still defined."
        : "横坐标重复：插值曲线不存在；最小二乘直线仍可计算。")
    : en
      ? `Interpolation passes through every sample (node residuals are zero); the least-squares line has vertical residual sum of squares ${fmtNum(fit.sse, 3)}.`
      : `插值多项式逐点通过全部样本（节点残差为 0）；最小二乘直线的竖直残差平方和为 ${fmtNum(fit.sse, 3)}。`;

  const commit = (next: FitSample, message?: string) => {
    const clamped = fitClampSample(FIT_SAMPLE_CONFIG, next.x, next.y);
    sampleRef.current = clamped;
    setSample(clamped);
    const nextPoints = fitWithSample(FIT_SAMPLE_CONFIG, FIT_SAMPLE_CONFIG.initial, clamped);
    const nextSummary = fitSummary(nextPoints);
    const text = message ?? (nextSummary.duplicate.duplicate
      ? (en
          ? `Repeated x at ${fmtNum(nextSummary.duplicate.values[0])}: the interpolating curve disappears; the least-squares line remains.`
          : `横坐标 ${fmtNum(nextSummary.duplicate.values[0])} 重复：插值曲线消失，最小二乘直线保留。`)
      : (en
          ? `Middle sample at (${fmtNum(clamped.x)}, ${fmtNum(clamped.y)}). Interpolation passes through all nodes; least-squares SSE is ${fmtNum(nextSummary.fit.sse, 3)}.`
          : `中间样本位于 (${fmtNum(clamped.x)}, ${fmtNum(clamped.y)})。插值逐点通过；最小二乘平方和为 ${fmtNum(nextSummary.fit.sse, 3)}。`));
    setAnnouncement(text);
  };

  const pointerToWorld = (clientX: number, clientY: number): FitSample | undefined => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return undefined;
    const px = ((clientX - rect.left) / rect.width) * SVG_W;
    const py = ((clientY - rect.top) / rect.height) * SVG_H;
    return toWorld(px, py);
  };

  const beginDrag = (event: ReactPointerEvent<SVGCircleElement>) => {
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
    dragRef.current = { pointerId: event.pointerId, start: { ...sampleRef.current }, capture };
    setDragging(true);
  };

  const moveDrag = (event: ReactPointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const world = pointerToWorld(event.clientX, event.clientY);
    if (!world) return;
    const next = fitClampSample(FIT_SAMPLE_CONFIG, world.x, world.y);
    sampleRef.current = next;
    setSample(next);
  };

  const endDrag = (event: ReactPointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const world = pointerToWorld(event.clientX, event.clientY);
    const next = world
      ? fitClampSample(FIT_SAMPLE_CONFIG, world.x, world.y)
      : sampleRef.current;
    dragRef.current = null;
    setDragging(false);
    if (drag.capture?.hasPointerCapture?.(drag.pointerId)) {
      drag.capture.releasePointerCapture(drag.pointerId);
    }
    commit(next);
  };

  const cancelDrag = useCallback(() => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setDragging(false);
    if (drag.capture?.hasPointerCapture?.(drag.pointerId)) {
      drag.capture.releasePointerCapture(drag.pointerId);
    }
    sampleRef.current = drag.start;
    setSample(drag.start);
    setAnnouncement(en ? "Drag cancelled." : "已取消拖动。");
  }, [en]);

  const handlePointerCancel = (event: ReactPointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    cancelDrag();
  };

  const handleLostCapture = (event: ReactPointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    cancelDrag();
  };

  useEffect(() => {
    if (!dragging) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelDrag();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dragging, cancelDrag]);

  const changeCoordinate = (axis: "x" | "y", raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const previousDuplicate = duplicate.duplicate;
    const next = fitClampSample(
      FIT_SAMPLE_CONFIG,
      axis === "x" ? value : sampleRef.current.x,
      axis === "y" ? value : sampleRef.current.y,
    );
    sampleRef.current = next;
    setSample(next);
    const nextPoints = fitWithSample(FIT_SAMPLE_CONFIG, FIT_SAMPLE_CONFIG.initial, next);
    const nextSummary = fitSummary(nextPoints);
    if (!previousDuplicate && nextSummary.duplicate.duplicate) {
      setAnnouncement(en
        ? `Repeated x at ${fmtNum(nextSummary.duplicate.values[0])}: no interpolating curve.`
        : `横坐标 ${fmtNum(nextSummary.duplicate.values[0])} 重复：插值曲线不存在。`);
    } else if (previousDuplicate && !nextSummary.duplicate.duplicate) {
      setAnnouncement(en ? "x coordinates are distinct again; the interpolating curve is back." : "横坐标恢复互不相同，插值曲线重新出现。");
    }
  };

  const reset = () => {
    commit({ ...INITIAL_SAMPLE }, en ? "Reset to the initial five samples." : "已重置为初始 5 个样本。");
  };

  const jumpDuplicate = () => {
    commit(
      { x: 2, y: sampleRef.current.y },
      en ? "Middle sample moved to x = 2, repeating the second sample's x coordinate." : "中间样本已移到 x = 2，与第二个样本横坐标重复。",
    );
  };

  const curve = summary.interpolation ? fitCurve(points, DOMAIN.xMin, DOMAIN.xMax, 200) : undefined;
  const curvePath = curve
    ? curve
        .filter(([, y]) => Number.isFinite(y))
        .map(([x, y], index) => {
          const clampedY = Math.max(-2, Math.min(DOMAIN.yMax + 2, y));
          return `${index === 0 ? "M" : "L"}${sx(x).toFixed(1)} ${sy(clampedY).toFixed(1)}`;
        })
        .join(" ")
    : undefined;

  const fitAtMin = fit.b0 + fit.b1 * DOMAIN.xMin;
  const fitAtMax = fit.b0 + fit.b1 * DOMAIN.xMax;

  const plotClip = (
    <defs>
      <clipPath id={`${uid}-fit-clip`}>
        <rect
          x={sx(DOMAIN.xMin)}
          y={sy(DOMAIN.yMax)}
          width={sx(DOMAIN.xMax) - sx(DOMAIN.xMin)}
          height={sy(DOMAIN.yMin) - sy(DOMAIN.yMax)}
        />
      </clipPath>
    </defs>
  );

  const xticks = [1, 2, 3, 4, 5];
  const yticks = [1, 2, 3, 4];
  const dragPoint = { x: sx(sample.x), y: sy(sample.y) };

  const svgAria = en
    ? `Shared coordinate plot with five samples. ${statusText} The fitted line is y = ${fmtNum(fit.b0, 3)} + ${fmtNum(fit.b1, 3)}x with residual sum of squares ${fmtNum(fit.sse, 3)}.`
    : `共用坐标图上有 5 个样本。${statusText} 最小二乘直线为 y = ${fmtNum(fit.b0, 3)} + ${fmtNum(fit.b1, 3)}x，残差平方和 ${fmtNum(fit.sse, 3)}。`;

  const readoutRows: Array<{ label: string; value: ReactNode }> = [
    {
      label: en ? "Interpolating polynomial" : "插值多项式",
      value: summary.interpolation
        ? (en
            ? `Degree ${summary.interpolation.order} through all ${points.length} samples; max node |residual| = ${fmtNum(summary.interpolation.maxNodeResidual, 3)}`
            : `${summary.interpolation.order} 次多项式，${points.length} 个样本全部通过；节点最大 |残差| = ${fmtNum(summary.interpolation.maxNodeResidual, 3)}`)
        : <strong>{en ? "Does not exist (repeated x)" : "不存在（横坐标重复）"}</strong>,
    },
    {
      label: en ? "Least-squares line" : "最小二乘直线",
      value: `y = ${fmtNum(fit.b0, 3)} + ${fmtNum(fit.b1, 3)}x`,
    },
    {
      label: en ? "Vertical residuals" : "竖直残差（拟合）",
      value: (
        <>
          {fit.residuals.map((value, index) => (
            <Fragment key={index}>
              {index > 0 ? (en ? ", " : "、") : ""}
              <span className={styles.nowrap}>{signed(value, 2)}</span>
            </Fragment>
          ))}
        </>
      ),
    },
    {
      label: en ? "Sum of squares" : "残差平方和",
      value: `Σeᵢ² = ${fmtNum(fit.sse, 3)}${en ? " · max |e| = " : " · 最大 |e| = "}${fmtNum(fit.maxAbsResidual, 3)}`,
    },
    {
      label: en ? "Middle sample" : "中间样本",
      value: `(${fmtNum(sample.x, 2)}, ${fmtNum(sample.y, 2)})`,
    },
  ];

  const sliderStep = FIT_SAMPLE_CONFIG.snap;
  const xFill = {
    "--pct": `${((sample.x - FIT_SAMPLE_CONFIG.xMin) / (FIT_SAMPLE_CONFIG.xMax - FIT_SAMPLE_CONFIG.xMin)) * 100}%`,
  } as CSSProperties;
  const yFill = {
    "--pct": `${((sample.y - FIT_SAMPLE_CONFIG.yMin) / (FIT_SAMPLE_CONFIG.yMax - FIT_SAMPLE_CONFIG.yMin)) * 100}%`,
  } as CSSProperties;

  const title = {
    zh: "拖动中间样本：插值逐点穿过，拟合整体最近？",
    en: "Drag the middle sample: interpolation hits every point, fitting stays close overall?",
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
        <button
          type="button"
          className={frameStyles.btn}
          aria-pressed={Math.abs(sample.x - 2) < 1e-9}
          onClick={jumpDuplicate}
        >
          {en ? "Move sample to x = 2 (repeat x)" : "把中间样本移到 x = 2（重复横坐标）"}
        </button>
      }
      announcement={announcement}
    >
      <div className={styles.root}>
        <div className={styles.body}>
          <div className={styles.plotCol}>
            <svg
              ref={svgRef}
              className={styles.svg}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              role="img"
              aria-label={svgAria}
            >
              {plotClip}
              {xticks.map(tick => (
                <line key={`gx-${tick}`} x1={sx(tick)} y1={sy(0)} x2={sx(tick)} y2={sy(DOMAIN.yMax)} stroke="var(--rule)" strokeWidth={0.9} />
              ))}
              {yticks.map(tick => (
                <line key={`gy-${tick}`} x1={sx(DOMAIN.xMin)} y1={sy(tick)} x2={sx(DOMAIN.xMax)} y2={sy(tick)} stroke="var(--rule)" strokeWidth={0.9} />
              ))}

              <line x1={sx(DOMAIN.xMin)} y1={sy(0)} x2={sx(DOMAIN.xMax)} y2={sy(0)} stroke="var(--muted)" strokeWidth={1.2} />
              <polygon
                points={`${(sx(DOMAIN.xMax) + 7).toFixed(1)},${sy(0).toFixed(1)} ${(sx(DOMAIN.xMax) + 1).toFixed(1)},${(sy(0) - 4).toFixed(1)} ${(sx(DOMAIN.xMax) + 1).toFixed(1)},${(sy(0) + 4).toFixed(1)}`}
                fill="var(--muted)"
              />
              <line x1={sx(DOMAIN.xMin)} y1={sy(0)} x2={sx(DOMAIN.xMin)} y2={sy(DOMAIN.yMax) - 6} stroke="var(--muted)" strokeWidth={1.2} />
              <polygon
                points={`${sx(DOMAIN.xMin).toFixed(1)},${(sy(DOMAIN.yMax) - 11).toFixed(1)} ${(sx(DOMAIN.xMin) - 4).toFixed(1)},${(sy(DOMAIN.yMax) - 5).toFixed(1)} ${(sx(DOMAIN.xMin) + 4).toFixed(1)},${(sy(DOMAIN.yMax) - 5).toFixed(1)}`}
                fill="var(--muted)"
              />
              {xticks.map(tick => (
                <text key={`tx-${tick}`} className={styles.tickLabel} x={sx(tick)} y={sy(0) + 15} textAnchor="middle">
                  {tick}
                </text>
              ))}
              {yticks.map(tick => (
                <text key={`ty-${tick}`} className={styles.tickLabel} x={sx(DOMAIN.xMin) - 7} y={sy(tick) + 4} textAnchor="end">
                  {tick}
                </text>
              ))}
              <text className={styles.axisLabel} x={sx(DOMAIN.xMax) + 4} y={sy(0) + 16} textAnchor="end">x</text>
              <text className={styles.axisLabel} x={sx(DOMAIN.xMin) + 9} y={sy(DOMAIN.yMax) + 2} textAnchor="start">y</text>

              {/* interpolation curve: ink, passes through every point */}
              {curvePath ? (
                <path
                  d={curvePath}
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  clipPath={`url(#${uid}-fit-clip)`}
                />
              ) : null}

              {/* residual segments of the fitted line */}
              {points.map((point, index) => {
                const fitted = fit.b0 + fit.b1 * point.x;
                if (Math.abs(point.y - fitted) < 0.004) return null;
                return (
                  <line
                    key={`res-${index}`}
                    x1={sx(point.x)}
                    y1={sy(point.y)}
                    x2={sx(point.x)}
                    y2={sy(fitted)}
                    stroke="var(--study-brick-ink)"
                    strokeWidth={1.9}
                    clipPath={`url(#${uid}-fit-clip)`}
                  />
                );
              })}

              {/* least-squares line: jade dashed */}
              <line
                x1={sx(DOMAIN.xMin)}
                y1={sy(fitAtMin)}
                x2={sx(DOMAIN.xMax)}
                y2={sy(fitAtMax)}
                stroke="var(--study-jade-ink)"
                strokeWidth={2.2}
                strokeDasharray="7 4"
                clipPath={`url(#${uid}-fit-clip)`}
              />

              {/* repeated x guide */}
              {duplicateX !== undefined ? (
                <g>
                  <line
                    x1={sx(duplicateX)}
                    y1={sy(0)}
                    x2={sx(duplicateX)}
                    y2={sy(DOMAIN.yMax)}
                    stroke="var(--study-brick-ink)"
                    strokeWidth={1.3}
                    strokeDasharray="4 4"
                  />
                  <text
                    className={`${styles.duplicateLabel} ${styles.haloText}`}
                    x={sx(duplicateX) + (duplicateX > 3.6 ? -6 : 6)}
                    y={sy(DOMAIN.yMax) + 12}
                    textAnchor={duplicateX > 3.6 ? "end" : "start"}
                  >
                    {en ? `x = ${fmtNum(duplicateX)} repeated` : `x = ${fmtNum(duplicateX)} 重复`}
                  </text>
                </g>
              ) : null}

              {/* sample points */}
              {points.map((point, index) => {
                if (index === FIT_SAMPLE_CONFIG.dragIndex) return null;
                return (
                  <circle
                    key={`pt-${index}`}
                    cx={sx(point.x)}
                    cy={sy(point.y)}
                    r={3.6}
                    fill="var(--ink)"
                    stroke="var(--page-sheet)"
                    strokeWidth={1}
                  />
                );
              })}

              {/* draggable middle sample */}
              <g className={styles.handle}>
                <circle className={styles.halo} cx={dragPoint.x} cy={dragPoint.y} r={11} />
                <circle className={styles.ring} cx={dragPoint.x} cy={dragPoint.y} r={5.8} />
                <circle
                  cx={dragPoint.x}
                  cy={dragPoint.y}
                  r={4}
                  fill="var(--gold)"
                  stroke="var(--accent-ink)"
                  strokeWidth={1.4}
                />
                <circle cx={dragPoint.x} cy={dragPoint.y} r={1.3} fill="var(--accent-ink)" />
                <circle
                  className={styles.hit}
                  data-handle="sample"
                  cx={dragPoint.x}
                  cy={dragPoint.y}
                  r={24}
                  style={{
                    touchAction: "none",
                    cursor: dragging
                      ? 'url("/brand/cursor-grabbing.svg") 14 14, grabbing'
                      : 'url("/brand/cursor-grab.svg") 14 14, grab',
                  }}
                  onPointerDown={beginDrag}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={handlePointerCancel}
                  onLostPointerCapture={handleLostCapture}
                />
              </g>
            </svg>

            <div className={styles.legend}>
              <span className={styles.legendItem}><span className={styles.swatchInk} />{en ? "Interpolating polynomial" : "插值多项式"}</span>
              <span className={styles.legendItem}><span className={styles.swatchFit} />{en ? "Least-squares line" : "最小二乘直线"}</span>
              <span className={styles.legendItem}><span className={styles.swatchResidual} />{en ? "Vertical residual" : "竖直残差"}</span>
              <span className={styles.legendItem}><span className={styles.swatchGold} />{en ? "Drag sample" : "拖动样本"}</span>
            </div>
          </div>

          <div className={styles.side}>
            <div className={styles.controls}>
              <div className={styles.control}>
                <div className={styles.controlHead}>
                  <label className={styles.controlLabel} htmlFor={`${uid}-sx`}>
                    {en ? "Middle sample x" : "中间样本 x"}
                  </label>
                  <span className={styles.controlValue}>x = {fmtNum(sample.x, 2)}</span>
                </div>
                <input
                  id={`${uid}-sx`}
                  className={`${frameStyles.slider} ${styles.range}`}
                  type="range"
                  min={FIT_SAMPLE_CONFIG.xMin}
                  max={FIT_SAMPLE_CONFIG.xMax}
                  step={sliderStep}
                  value={sample.x}
                  style={xFill}
                  aria-valuetext={en ? `x = ${fmtNum(sample.x, 2)}, y = ${fmtNum(sample.y, 2)}` : `x = ${fmtNum(sample.x, 2)}，y = ${fmtNum(sample.y, 2)}`}
                  onChange={event => changeCoordinate("x", event.target.value)}
                />
              </div>
              <div className={styles.control}>
                <div className={styles.controlHead}>
                  <label className={styles.controlLabel} htmlFor={`${uid}-sy`}>
                    {en ? "Middle sample y" : "中间样本 y"}
                  </label>
                  <span className={styles.controlValue}>y = {fmtNum(sample.y, 2)}</span>
                </div>
                <input
                  id={`${uid}-sy`}
                  className={`${frameStyles.slider} ${styles.range}`}
                  type="range"
                  min={FIT_SAMPLE_CONFIG.yMin}
                  max={FIT_SAMPLE_CONFIG.yMax}
                  step={sliderStep}
                  value={sample.y}
                  style={yFill}
                  aria-valuetext={en ? `x = ${fmtNum(sample.x, 2)}, y = ${fmtNum(sample.y, 2)}` : `x = ${fmtNum(sample.x, 2)}，y = ${fmtNum(sample.y, 2)}`}
                  onChange={event => changeCoordinate("y", event.target.value)}
                />
              </div>
            </div>

            <div className={styles.readout} data-duplicate={duplicate.duplicate || undefined}>
              {duplicate.duplicate ? (
                <p className={styles.alert}>{duplicateMessage}</p>
              ) : (
                <p className={styles.status}>{statusText}</p>
              )}
              <dl className={styles.rows}>
                {readoutRows.map(row => (
                  <div className={styles.row} key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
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
