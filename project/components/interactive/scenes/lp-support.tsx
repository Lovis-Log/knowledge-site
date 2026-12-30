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
import styles from "./lp-support.module.css";
import {
  LP_PRESETS,
  getLpPreset,
  lpChangeDirection,
  lpClipLine,
  lpHandlePoint,
  lpLineStatus,
  lpNormal,
  lpOptimum,
  lpPresetForContext,
  lpRotateFromPointer,
  lpSlacks,
  lpSnapLine,
  lpSliderMaxZ,
  lpSupport,
  lpVertices,
  lpZ,
  type LpConstraint,
  type LpPoint,
  type LpPresetId,
} from "./lp-support-model";

const SVG_W = 360;
const SVG_H = 300;
const WORLD = { xMin: -0.5, xMax: 5.0, yMin: -0.45, yMax: 3.8 };
const PAD = { left: 26, right: 10, top: 10, bottom: 26 };
const SPAN_X = WORLD.xMax - WORLD.xMin;
const SPAN_Y = WORLD.yMax - WORLD.yMin;
const INNER_W = SVG_W - PAD.left - PAD.right;
const INNER_H = SVG_H - PAD.top - PAD.bottom;
const SCALE = Math.min(INNER_W / SPAN_X, INNER_H / SPAN_Y);
const OFFSET_X = PAD.left + (INNER_W - SPAN_X * SCALE) / 2;
const OFFSET_Y = PAD.top + (INNER_H - SPAN_Y * SCALE) / 2;
const LINE_BOX = { xMin: -0.4, xMax: 4.92, yMin: -0.35, yMax: 3.68 };
const COMPASS: LpPoint = { x: 4.34, y: 2.96 };
const COMPASS_RADIUS = 26;

function sx(x: number): number {
  return OFFSET_X + (x - WORLD.xMin) * SCALE;
}
function sy(y: number): number {
  return OFFSET_Y + (WORLD.yMax - y) * SCALE;
}
function toWorld(px: number, py: number): LpPoint {
  return {
    x: WORLD.xMin + (px - OFFSET_X) / SCALE,
    y: WORLD.yMax - (py - OFFSET_Y) / SCALE,
  };
}

function fmtNum(value: number, digits = 2): string {
  const rounded = Number(value.toFixed(digits));
  return String(Object.is(rounded, -0) ? 0 : rounded).replace("-", "−");
}

function fmtT(t10: number): string {
  const t = t10 / 10;
  return t10 % 10 === 0 ? String(t) : t.toFixed(1);
}

function constraintText(constraint: LpConstraint): string {
  const parts: Array<{ coef: number; name: string }> = [];
  if (constraint.a !== 0) parts.push({ coef: constraint.a, name: "x₁" });
  if (constraint.b !== 0) parts.push({ coef: constraint.b, name: "x₂" });
  let text = "";
  parts.forEach((part, index) => {
    const magnitude = Math.abs(part.coef);
    const number = magnitude === 1 ? "" : String(magnitude);
    if (index === 0) {
      text += `${part.coef < 0 ? "−" : ""}${number}${part.name}`;
    } else {
      text += `${part.coef < 0 ? " − " : " + "}${number}${part.name}`;
    }
  });
  return `${text} ≤ ${constraint.rhs}`;
}

function polygonPath(points: readonly LpPoint[]): string {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"}${sx(point.x).toFixed(1)} ${sy(point.y).toFixed(1)}`)
    .join(" ") + " Z";
}

function arrow(x0: number, y0: number, x1: number, y1: number, color: string, width: number, head = 7): ReactNode {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  if (length < 1.5) return null;
  const ux = dx / length;
  const uy = dy / length;
  const bx = x1 - ux * head;
  const by = y1 - uy * head;
  const px = -uy * head * 0.48;
  const py = ux * head * 0.48;
  return (
    <g>
      <line x1={x0} y1={y0} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon
        points={`${x1.toFixed(1)},${y1.toFixed(1)} ${(bx + px).toFixed(1)},${(by + py).toFixed(1)} ${(bx - px).toFixed(1)},${(by - py).toFixed(1)}`}
        fill={color}
      />
    </g>
  );
}

interface LpState {
  t10: number;
  c: number;
}

function initialState(presetId: LpPresetId): LpState {
  const preset = LP_PRESETS[presetId];
  return { t10: preset.tDefault10, c: lpSupport(presetId, preset.tDefault10) };
}

interface DragState {
  kind: "line" | "rotate";
  pointerId: number;
  startT10: number;
  startC: number;
  capture: Element | null;
}

const BAKERY_UNITS: Record<string, { zh: string; en: string; unitZh: string; unitEn: string }> = {
  eggs: { zh: "蛋", en: "eggs", unitZh: " 个", unitEn: "" },
  sugar: { zh: "糖", en: "sugar", unitZh: " 杯", unitEn: " cups" },
  flour: { zh: "面粉", en: "flour", unitZh: " 杯", unitEn: " cups" },
};

export function LpSupportScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const presetId: LpPresetId = lpPresetForContext(sceneContext) ?? "modeling";
  const preset = getLpPreset(presetId);
  const bakery = presetId === "bakery";
  const vertices = lpVertices(presetId);

  const [state, setState] = useState<LpState>(() => initialState(presetId));
  const stateRef = useRef(state);
  stateRef.current = state;
  const [announcement, setAnnouncement] = useState("");
  const [dragKind, setDragKind] = useState<"line" | "rotate" | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  useEffect(() => {
    const next = initialState(presetId);
    stateRef.current = next;
    setState(next);
  }, [presetId]);

  const { t10, c } = state;
  const support = lpSupport(presetId, t10);
  const optimum = lpOptimum(presetId, t10);
  const status = lpLineStatus(presetId, t10, c);
  const zNow = lpZ(presetId, c);
  const zOpt = optimum.z;
  const zSliderMax = lpSliderMaxZ(presetId, t10);
  const tText = fmtT(t10);
  const zText = (value: number): string =>
    bakery ? (en ? `$${fmtNum(value)}` : `${fmtNum(value)} 美元`) : fmtNum(value);

  const objectiveLabel = bakery
    ? en ? "z = 20x₁ + 20x₂" : "z = 20x₁ + 20x₂"
    : t10 === 10 ? "z = x₁ + x₂" : `z = x₁ + ${tText}x₂`;

  const vertexGoal = (point: LpPoint): number => {
    const value = (preset.scale * (100 * point.x + 10 * t10 * point.y)) / 100;
    return value;
  };

  const slackOfPoint = (point: LpPoint, withNames: boolean): string => {
    const slacks = lpSlacks(presetId, point);
    return slacks
      .map((item, index) => {
        const constraint = constraintText(preset.constraints[index]);
        if (!withNames) return `${constraint} 松弛 ${fmtNum(item.value)}`;
        const meta = BAKERY_UNITS[item.id];
        const name = meta ? (en ? meta.en : meta.zh) : item.id;
        const unit = meta ? (en ? meta.unitEn : meta.unitZh) : "";
        const tag = item.value === 0
          ? (en ? "tight" : "紧")
          : item.id === "flour"
            ? (en ? "redundant, off the chart" : "多余约束，图中未画")
            : "";
        return `${name}（${constraint}）：${fmtNum(item.value)}${item.value === 0 ? "" : unit}${tag ? `（${tag}）` : ""}`;
      })
      .join(en ? "; " : "；");
  };

  const optimumDescription = (): string => {
    if (optimum.kind === "vertex") {
      const point = optimum.points[0];
      return en
        ? `corner (${fmtNum(point.x)}, ${fmtNum(point.y)}), z* = ${zText(zOpt)}`
        : `角点 (${fmtNum(point.x)}, ${fmtNum(point.y)})，z* = ${zText(zOpt)}`;
    }
    const [a, b] = optimum.points;
    return en
      ? `whole edge (${fmtNum(a.x)}, ${fmtNum(a.y)})–(${fmtNum(b.x)}, ${fmtNum(b.y)}), z* = ${zText(zOpt)}`
      : `整条边 (${fmtNum(a.x)}, ${fmtNum(a.y)})–(${fmtNum(b.x)}, ${fmtNum(b.y)})，z* = ${zText(zOpt)}`;
  };

  const statusText = (current: LpState): string => {
    const currentOptimum = lpOptimum(presetId, current.t10);
    const currentStatus = lpLineStatus(presetId, current.t10, current.c);
    const currentZ = lpZ(presetId, current.c);
    const zOptHere = currentOptimum.z;
    const optPoint = currentOptimum.points[0];
    if (currentStatus === "support") {
      if (bakery) {
        return en
          ? `Supporting line: corner (${fmtNum(optPoint.x)}, ${fmtNum(optPoint.y)}) attains z* = ${zText(zOptHere)}, equal to the dual bound ${zText(preset.dual!.bound)}.`
          : `支撑线：角点 (${fmtNum(optPoint.x)}, ${fmtNum(optPoint.y)}) 达到最优值 ${zText(zOptHere)}，与对偶上界 ${zText(preset.dual!.bound)} 相等。`;
      }
      if (currentOptimum.kind === "vertex") {
        return en
          ? `Supporting line: unique optimum at (${fmtNum(optPoint.x)}, ${fmtNum(optPoint.y)}), z* = ${zText(zOptHere)}.`
          : `支撑线：唯一最优解 (${fmtNum(optPoint.x)}, ${fmtNum(optPoint.y)})，z* = ${zText(zOptHere)}。`;
      }
      const [a, b] = currentOptimum.points;
      return en
        ? `Supporting line: the whole edge (${fmtNum(a.x)}, ${fmtNum(a.y)})–(${fmtNum(b.x)}, ${fmtNum(b.y)}) is optimal, z* = ${zText(zOptHere)}.`
        : `支撑线：整条最优边 (${fmtNum(a.x)}, ${fmtNum(a.y)})–(${fmtNum(b.x)}, ${fmtNum(b.y)})，z* = ${zText(zOptHere)}。`;
    }
    if (currentStatus === "below") {
      return en
        ? `The line still cuts the feasible region: slide it along c and z can grow to ${zText(zOptHere)}.`
        : `直线还在可行域内：继续沿目标方向平移，z 还能增大到 ${zText(zOptHere)}。`;
    }
    return en
      ? `No common point with the feasible region: z = ${zText(currentZ)} is beyond the optimum ${zText(zOptHere)}.`
      : `直线与可行域无公共点：z = ${zText(currentZ)} 已超过最优值 ${zText(zOptHere)}。`;
  };

  const describeState = (next: LpState): string => {
    const nextOptimum = lpOptimum(presetId, next.t10);
    const point = nextOptimum.points[0];
    const kind = nextOptimum.kind === "edge"
      ? en ? "whole edge optimal" : "整条边最优"
      : en ? "corner optimal" : "角点最优";
    const base = en
      ? `${statusText(next)} Current line z = ${zText(lpZ(presetId, next.c))}, ${kind} near (${fmtNum(point.x)}, ${fmtNum(point.y)}).`
      : `${statusText(next)} 当前直线 z = ${zText(lpZ(presetId, next.c))}，${kind}在 (${fmtNum(point.x)}, ${fmtNum(point.y)})。`;
    return base;
  };

  const commit = (next: LpState) => {
    stateRef.current = next;
    setState(next);
    setAnnouncement(describeState(next));
  };

  const pointerToWorld = (clientX: number, clientY: number): LpPoint | undefined => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return undefined;
    const px = ((clientX - rect.left) / rect.width) * SVG_W;
    const py = ((clientY - rect.top) / rect.height) * SVG_H;
    return toWorld(px, py);
  };

  const computeDrag = (kind: "line" | "rotate", clientX: number, clientY: number, previous: LpState): LpState => {
    const point = pointerToWorld(clientX, clientY);
    if (!point) return previous;
    if (kind === "line") {
      return {
        t10: previous.t10,
        c: lpSnapLine(presetId, previous.t10, 100 * point.x + 10 * previous.t10 * point.y),
      };
    }
    const nextT = lpRotateFromPointer(presetId, COMPASS, point);
    return lpChangeDirection(presetId, previous.t10, previous.c, nextT);
  };

  const beginDrag = (kind: "line" | "rotate", event: ReactPointerEvent<SVGCircleElement>) => {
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
      startT10: stateRef.current.t10,
      startC: stateRef.current.c,
      capture,
    };
    setDragKind(kind);
  };

  const moveDrag = (event: ReactPointerEvent<SVGCircleElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const next = computeDrag(drag.kind, event.clientX, event.clientY, stateRef.current);
    stateRef.current = next;
    setState(next);
  };

  const endDrag = (event: ReactPointerEvent<SVGCircleElement>) => {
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
    if (!drag) return false;
    dragRef.current = null;
    setDragKind(null);
    if (drag.capture?.hasPointerCapture?.(drag.pointerId)) {
      drag.capture.releasePointerCapture(drag.pointerId);
    }
    const restored = { t10: drag.startT10, c: drag.startC };
    stateRef.current = restored;
    setState(restored);
    setAnnouncement(en ? "Drag cancelled." : "已取消拖动。");
    return true;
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

  const reset = () => commit(initialState(presetId));

  const setDirection = (nextT10: number) => {
    commit({ t10: nextT10, c: lpSupport(presetId, nextT10) });
  };

  const changeT = (raw: string) => {
    const nextT = Math.round(Number(raw) * 10);
    setState(previous => {
      const next = lpChangeDirection(presetId, previous.t10, previous.c, nextT);
      stateRef.current = next;
      return next;
    });
  };

  const changeZ = (raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    setState(previous => {
      const next = {
        t10: previous.t10,
        c: lpSnapLine(presetId, previous.t10, (value * 100) / preset.scale),
      };
      stateRef.current = next;
      return next;
    });
  };

  const centroid: LpPoint = {
    x: vertices.reduce((sum, point) => sum + point.x, 0) / vertices.length,
    y: vertices.reduce((sum, point) => sum + point.y, 0) / vertices.length,
  };
  const centroidScreen = { x: sx(centroid.x), y: sy(centroid.y) };
  const handleWorld = lpHandlePoint(t10, c, centroid);
  const handleScreen = { x: sx(handleWorld.x), y: sy(handleWorld.y) };
  const normal = lpNormal(t10);
  const normalScreen = { x: normal.x, y: -normal.y };

  const handlePoint = (point: LpPoint): { x: number; y: number } => ({ x: sx(point.x), y: sy(point.y) });

  const lineSegment = lpClipLine(t10, c, LINE_BOX);
  const supportSegment = status === "support" ? undefined : lpClipLine(t10, support, LINE_BOX);

  const polygonScreen = vertices.map(handlePoint);
  const supportPoints = optimum.points.map(handlePoint);

  type Anchor = "start" | "end" | "middle";
  const optimalVertexKey = optimum.kind === "vertex"
    ? `${optimum.points[0].x},${optimum.points[0].y}`
    : undefined;
  const vertexLabels = vertices.map((point, index) => {
    if (optimalVertexKey === `${point.x},${point.y}`) return undefined;
    const screen = polygonScreen[index];
    const dx = screen.x - centroidScreen.x;
    const dy = screen.y - centroidScreen.y;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const labelX = screen.x + ux * 16;
    const labelY = screen.y + uy * 16 + 1;
    const anchor: Anchor = ux > 0.35 ? "start" : ux < -0.35 ? "end" : "middle";
    const isOrigin = point.x === 0 && point.y === 0;
    const text = isOrigin ? "O" : `(${fmtNum(point.x)}, ${fmtNum(point.y)})`;
    return { text, x: labelX, y: labelY, anchor };
  });

  const optimalLabel: { text: string; x: number; y: number; anchor: Anchor } = (() => {
    if (optimum.kind === "vertex") {
      const vertex = optimum.points[0];
      const screen = supportPoints[0];
      const dx = screen.x - centroidScreen.x;
      const dy = screen.y - centroidScreen.y;
      const length = Math.hypot(dx, dy) || 1;
      const ux = dx / length;
      const uy = dy / length;
      const text = en
        ? `optimal (${fmtNum(vertex.x)}, ${fmtNum(vertex.y)})`
        : `最优 (${fmtNum(vertex.x)}, ${fmtNum(vertex.y)})`;
      if (screen.x < 110) {
        return { text, x: screen.x - 4, y: screen.y - 20, anchor: "start" };
      }
      if (screen.x > 300) {
        return { text, x: screen.x + 4, y: screen.y - 20, anchor: "end" };
      }
      if (screen.y > 212) {
        return {
          text,
          x: screen.x + (ux >= 0 ? 10 : -10),
          y: screen.y - 15,
          anchor: ux >= 0 ? "start" : "end",
        };
      }
      return {
        text,
        x: screen.x + ux * 17 + (ux > 0 ? 2 : -2),
        y: screen.y + uy * 17 + (uy > 0 ? 14 : -4),
        anchor: ux > 0.2 ? "start" : ux < -0.2 ? "end" : "middle",
      };
    }
    const a = supportPoints[0];
    const b = supportPoints[1];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const dx = mx - centroidScreen.x;
    const dy = my - centroidScreen.y;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    return {
      text: en ? "whole optimal edge" : "整条最优边",
      x: mx + ux * 16,
      y: my + uy * 16 + 4,
      anchor: ux > 0.25 ? "start" : ux < -0.25 ? "end" : "middle",
    };
  })();

  const lineLabel = (() => {
    if (!lineSegment) return undefined;
    const [a, b] = lineSegment;
    const pa = { x: sx(a.x), y: sy(a.y) };
    const pb = { x: sx(b.x), y: sy(b.y) };
    const top = pa.y <= pb.y ? pa : pb;
    return { x: top.x + 6, y: top.y + 14, text: `z = ${zText(zNow)}` };
  })();

  const compassScreen = { x: sx(COMPASS.x), y: sy(COMPASS.y) };
  const compassKnob = {
    x: compassScreen.x + normalScreen.x * COMPASS_RADIUS,
    y: compassScreen.y + normalScreen.y * COMPASS_RADIUS,
  };

  const arrowColor = "var(--study-amber-ink)";
  const jade = "var(--study-jade-ink)";
  const ink = "var(--ink)";

  const gridTicksX = [1, 2, 3, 4];
  const gridTicksY = [1, 2, 3];

  const svgAria = en
    ? `Linear programming in two variables. Feasible polygon with vertices ${vertices.map(point => `(${fmtNum(point.x)}, ${fmtNum(point.y)})`).join(", ")}. Objective ${objectiveLabel}, current line z = ${zText(zNow)}. ${statusText(state)}`
    : `二元线性规划可行域，顶点 ${vertices.map(point => `(${fmtNum(point.x)}, ${fmtNum(point.y)})`).join("、")}。目标函数 ${objectiveLabel}，当前直线 z = ${zText(zNow)}。${statusText(state)}`;

  const title = {
    zh: "目标直线移到最后，碰到的是角点还是整条边？",
    en: "At the last contact, does the objective line hit a corner or a whole edge?",
  };

  const vertexList = (
    <>
      {vertices.map((point, index) => (
        <Fragment key={`${point.x}-${point.y}`}>
          {index > 0 ? " · " : ""}
          <span className={styles.nowrap}>{`(${fmtNum(point.x)}, ${fmtNum(point.y)}) ${zText(vertexGoal(point))}`}</span>
        </Fragment>
      ))}
    </>
  );

  const readoutRows: Array<{ label: string; value: ReactNode }> = [];
  if (bakery) {
    const corner = lpOptimum("bakery", preset.tDefault10).points[0];
    const dual = preset.dual!;
    readoutRows.push(
      { label: en ? "Objective" : "目标函数", value: `${objectiveLabel}（${en ? "dollars" : "美元"}）；${en ? "current line" : "当前直线"} z = ${zText(zNow)}` },
      { label: en ? "Optimum" : "最优角点", value: <><strong>{`(${fmtNum(corner.x)}, ${fmtNum(corner.y)})`}</strong>{`，z* = ${zText(zOpt)}`}</> },
      {
        label: en ? "Vertex values" : "顶点目标值",
        value: vertexList,
      },
      { label: en ? "Slack at optimum" : "最优角点松弛量", value: slackOfPoint(corner, true) },
      {
        label: en ? "Dual bound" : "对偶上界",
        value: `${`y = (${dual.weights.join(", ")})`}，${en ? "Aᵀy" : "Aᵀy"} = (${dual.coverage.join(", ")}) ≥ (${dual.objective.join(", ")})；4×9 + 8×8 + 0×15 = ${zText(dual.bound)}${en ? ", equal to the optimum." : "，与最优值相等。"}`,
      },
    );
  } else {
    const slackText = optimum.points
      .map(point => `(${fmtNum(point.x)}, ${fmtNum(point.y)})：${slackOfPoint(point, false)}`)
      .join(en ? " | " : "；");
    readoutRows.push(
      { label: en ? "Objective" : "目标函数", value: `${objectiveLabel}，${en ? "current line" : "当前直线"} z = ${zText(zNow)}（t = ${tText}）` },
      { label: en ? "Optimum" : "最优解", value: <><strong>{optimumDescription()}</strong></> },
      {
        label: en ? "Vertex values" : "顶点目标值",
        value: vertexList,
      },
      { label: en ? "Slack at optimum" : "最优处松弛量", value: slackText },
    );
  }

  const objectiveSliderStep = preset.scale / 100;
  const zValue = Math.min(zSliderMax, Math.max(0, zNow));
  const zFill: CSSProperties = {
    "--pct": `${Math.min(100, Math.max(0, (zValue / (zSliderMax || 1)) * 100))}%`,
  } as CSSProperties;
  const tFill: CSSProperties = {
    "--pct": `${((t10 - preset.tMin10) / Math.max(1, preset.tMax10 - preset.tMin10)) * 100}%`,
  } as CSSProperties;

  const presetChips = preset.allowRotate
    ? [
        { t10: 5, label: en ? "t = 0.5 · edge" : "t = 0.5 · 最优边" },
        { t10: 10, label: en ? "t = 1 · corner" : "t = 1 · 角点" },
        { t10: 20, label: en ? "t = 2 · edge" : "t = 2 · 最优边" },
      ]
    : [];

  const handleDragHandlers = (kind: "line" | "rotate") => ({
    onPointerDown: (event: ReactPointerEvent<SVGCircleElement>) => beginDrag(kind, event),
    onPointerMove: moveDrag,
    onPointerUp: endDrag,
    onPointerCancel: handlePointerCancel,
    onLostPointerCapture: handleLostCapture,
  });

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
        preset.allowRotate ? (
          <div className={styles.toolbarChips} role="group" aria-label={en ? "Normal presets" : "法向量预设"}>
            {presetChips.map(chip => (
              <button
                key={chip.t10}
                type="button"
                className={frameStyles.btn}
                aria-pressed={t10 === chip.t10 && c === lpSupport(presetId, chip.t10)}
                onClick={() => setDirection(chip.t10)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        ) : (
          <span className={styles.toolbarNote}>{en ? "Direction fixed at c = (20, 20)" : "法向量固定为 c = (20, 20)"}</span>
        )
      }
      announcement={announcement}
    >
      <div className={styles.root} data-lp-preset={presetId}>
        <div className={styles.body}>
          <div className={styles.plotCol}>
            <svg
              ref={svgRef}
              className={styles.svg}
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              role="img"
              aria-label={svgAria}
            >
              <defs>
                <clipPath id={`${uid}-plot-clip`}>
                  <rect x={sx(LINE_BOX.xMin)} y={sy(LINE_BOX.yMax)} width={sx(LINE_BOX.xMax) - sx(LINE_BOX.xMin)} height={sy(LINE_BOX.yMin) - sy(LINE_BOX.yMax)} />
                </clipPath>
              </defs>

              {/* grid */}
              {gridTicksX.map(tick => (
                <line key={`gx-${tick}`} x1={sx(tick)} y1={sy(0)} x2={sx(tick)} y2={sy(3.7)} stroke="var(--rule)" strokeWidth={0.9} />
              ))}
              {gridTicksY.map(tick => (
                <line key={`gy-${tick}`} x1={sx(0)} y1={sy(tick)} x2={sx(4.6)} y2={sy(tick)} stroke="var(--rule)" strokeWidth={0.9} />
              ))}

              {/* axes */}
              <line x1={sx(0)} y1={sy(0)} x2={sx(4.8)} y2={sy(0)} stroke="var(--muted)" strokeWidth={1.2} />
              <polygon
                points={`${sx(4.9).toFixed(1)},${sy(0).toFixed(1)} ${(sx(4.8)).toFixed(1)},${(sy(0) - 4).toFixed(1)} ${(sx(4.8)).toFixed(1)},${(sy(0) + 4).toFixed(1)}`}
                fill="var(--muted)"
              />
              <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(WORLD.yMax - 0.14)} stroke="var(--muted)" strokeWidth={1.2} />
              <polygon
                points={`${sx(0).toFixed(1)},${sy(WORLD.yMax - 0.04).toFixed(1)} ${(sx(0) - 4).toFixed(1)},${(sy(WORLD.yMax - 0.14)).toFixed(1)} ${(sx(0) + 4).toFixed(1)},${(sy(WORLD.yMax - 0.14)).toFixed(1)}`}
                fill="var(--muted)"
              />
              {gridTicksX.map(tick => (
                <text key={`tx-${tick}`} className={styles.tickLabel} x={sx(tick)} y={sy(0) + 15} textAnchor="middle">
                  {tick}
                </text>
              ))}
              {gridTicksY.map(tick => (
                <text key={`ty-${tick}`} className={styles.tickLabel} x={sx(0) - 7} y={sy(tick) + 4} textAnchor="end">
                  {tick}
                </text>
              ))}
              <text className={styles.axisLabel} x={sx(4.55)} y={sy(0) + 16} textAnchor="middle">x₁</text>
              <text className={styles.axisLabel} x={sx(0) - 4} y={sy(WORLD.yMax - 0.14) + 5} textAnchor="end">x₂</text>

              {/* feasible polygon */}
              <path
                d={polygonPath(vertices)}
                fill="color-mix(in srgb, var(--study-navy-ink) 12%, transparent)"
                stroke={ink}
                strokeWidth={1.8}
                strokeLinejoin="round"
              />

              {/* optimal supporting line */}
              {supportSegment ? (() => {
                const [a, b] = supportSegment.map(handlePoint);
                return (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={jade}
                    strokeWidth={1.4}
                    strokeDasharray="5 4"
                    clipPath={`url(#${uid}-plot-clip)`}
                  />
                );
              })() : null}

              {/* vertices */}
              {polygonScreen.map((point, index) => (
                <g key={`vertex-${index}`}>
                  <circle cx={point.x} cy={point.y} r={2.4} fill={ink} />
                  {vertexLabels[index] ? (
                    <text
                      className={`${styles.vertexLabel} ${styles.haloText}`}
                      x={vertexLabels[index]!.x}
                      y={vertexLabels[index]!.y}
                      textAnchor={vertexLabels[index]!.anchor}
                      dominantBaseline="middle"
                    >
                      {vertexLabels[index]!.text}
                    </text>
                  ) : null}
                </g>
              ))}

              {/* optimal set */}
              {optimum.kind === "edge" ? (
                <g>
                  <line
                    x1={supportPoints[0].x}
                    y1={supportPoints[0].y}
                    x2={supportPoints[1].x}
                    y2={supportPoints[1].y}
                    stroke={jade}
                    strokeWidth={4.4}
                    strokeLinecap="round"
                  />
                  <circle cx={supportPoints[0].x} cy={supportPoints[0].y} r={4.2} fill={jade} stroke="var(--page-sheet)" strokeWidth={1.4} />
                  <circle cx={supportPoints[1].x} cy={supportPoints[1].y} r={4.2} fill={jade} stroke="var(--page-sheet)" strokeWidth={1.4} />
                </g>
              ) : (
                <circle
                  cx={supportPoints[0].x}
                  cy={supportPoints[0].y}
                  r={5.6}
                  fill={jade}
                  stroke="var(--page-sheet)"
                  strokeWidth={1.6}
                />
              )}

              {/* objective line */}
              {lineSegment ? (() => {
                const [a, b] = lineSegment.map(handlePoint);
                return (
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={arrowColor}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    clipPath={`url(#${uid}-plot-clip)`}
                  />
                );
              })() : null}
              {lineLabel ? (
                <text className={`${styles.coverLabel} ${styles.haloText}`} x={lineLabel.x} y={lineLabel.y} textAnchor="start">
                  {lineLabel.text}
                </text>
              ) : null}

              {/* optimal label */}
              <text
                className={`${styles.optLabel} ${styles.haloText}`}
                x={optimalLabel.x}
                y={optimalLabel.y}
                textAnchor={optimalLabel.anchor}
                dominantBaseline="middle"
              >
                {optimalLabel.text}
              </text>

              {/* objective direction arrow + translate handle */}
              <g>
                {arrow(
                  handleScreen.x,
                  handleScreen.y,
                  handleScreen.x + normalScreen.x * 34,
                  handleScreen.y + normalScreen.y * 34,
                  arrowColor,
                  2,
                  7,
                )}
                <g className={styles.handle}>
                  <circle className={styles.halo} cx={handleScreen.x} cy={handleScreen.y} r={11} />
                  <circle className={styles.ring} cx={handleScreen.x} cy={handleScreen.y} r={5.8} />
                  <circle
                    cx={handleScreen.x}
                    cy={handleScreen.y}
                    r={4}
                    fill="var(--gold)"
                    stroke="var(--accent-ink)"
                    strokeWidth={1.4}
                  />
                  <circle cx={handleScreen.x} cy={handleScreen.y} r={1.3} fill="var(--accent-ink)" />
                  <circle
                    className={styles.hit}
                    data-handle="line"
                    cx={handleScreen.x}
                    cy={handleScreen.y}
                    r={24}
                    style={{
                      touchAction: "none",
                      cursor: dragKind === "line"
                        ? 'url("/brand/cursor-grabbing.svg") 14 14, grabbing'
                        : 'url("/brand/cursor-grab.svg") 14 14, grab',
                    }}
                    {...handleDragHandlers("line")}
                  />
                </g>
              </g>

              {/* compass: rotate normal (or fixed direction) */}
              <g>
                <circle cx={compassScreen.x} cy={compassScreen.y} r={COMPASS_RADIUS + 2} fill="var(--page-sheet)" stroke="var(--rule)" strokeWidth={1} />
                <line x1={compassScreen.x - 6} y1={compassScreen.y} x2={compassScreen.x + 6} y2={compassScreen.y} stroke="var(--rule)" strokeWidth={1} />
                <line x1={compassScreen.x} y1={compassScreen.y - 6} x2={compassScreen.x} y2={compassScreen.y + 6} stroke="var(--rule)" strokeWidth={1} />
                {arrow(
                  compassScreen.x,
                  compassScreen.y,
                  compassKnob.x,
                  compassKnob.y,
                  arrowColor,
                  1.8,
                  6,
                )}
                {preset.allowRotate ? (
                  <g className={styles.handle}>
                    <circle className={styles.halo} cx={compassKnob.x} cy={compassKnob.y} r={10} />
                    <circle className={styles.ring} cx={compassKnob.x} cy={compassKnob.y} r={5.6} />
                    <circle
                      cx={compassKnob.x}
                      cy={compassKnob.y}
                      r={3.8}
                      fill="var(--gold)"
                      stroke="var(--accent-ink)"
                      strokeWidth={1.4}
                    />
                    <circle cx={compassKnob.x} cy={compassKnob.y} r={1.2} fill="var(--accent-ink)" />
                    <circle
                      className={styles.hit}
                      data-handle="rotate"
                      cx={compassKnob.x}
                      cy={compassKnob.y}
                      r={22}
                      style={{
                        touchAction: "none",
                        cursor: dragKind === "rotate"
                          ? 'url("/brand/cursor-grabbing.svg") 14 14, grabbing'
                          : 'url("/brand/cursor-grab.svg") 14 14, grab',
                      }}
                      {...handleDragHandlers("rotate")}
                    />
                  </g>
                ) : null}
                <text
                  className={`${styles.compassLabel} ${styles.haloText}`}
                  x={compassScreen.x}
                  y={compassScreen.y - COMPASS_RADIUS - 5}
                  textAnchor="middle"
                >
                  {preset.allowRotate ? "c" : en ? "c fixed" : "c 固定"}
                </text>
              </g>
            </svg>

            <div className={styles.legend}>
              <span className={styles.legendItem}><span className={styles.swatchPoly} />{en ? "Feasible region" : "可行域"}</span>
              <span className={styles.legendItem}><span className={styles.swatchLine} />{en ? "Objective line" : "目标直线"}</span>
              <span className={styles.legendItem}><span className={styles.swatchDash} />{en ? "Optimal support" : "最优支撑线"}</span>
              <span className={styles.legendItem}><span className={styles.swatchGold} />{en ? "Drag" : "拖动"}</span>
            </div>
          </div>

          <div className={styles.side}>
            <div className={styles.controls}>
              {preset.allowRotate ? (
                <div className={styles.control}>
                  <div className={styles.controlHead}>
                    <label className={styles.controlLabel} htmlFor={`${uid}-t`}>
                      {en ? "Rotate normal: t = c₂ / c₁" : "转动法向量：t = c₂ / c₁"}
                    </label>
                    <span className={styles.controlValue}>t = {tText}</span>
                  </div>
                  <input
                    id={`${uid}-t`}
                    className={`${frameStyles.slider} ${styles.range}`}
                    type="range"
                    min={preset.tMin10 / 10}
                    max={preset.tMax10 / 10}
                    step={0.1}
                    value={t10 / 10}
                    style={tFill}
                    aria-valuetext={en ? `t = ${tText}, c = (1, ${tText})` : `t = ${tText}，c = (1, ${tText})`}
                    onChange={event => changeT(event.target.value)}
                  />
                </div>
              ) : null}
              <div className={styles.control}>
                <div className={styles.controlHead}>
                  <label className={styles.controlLabel} htmlFor={`${uid}-z`}>
                    {en ? "Slide objective line" : "平移目标直线"}
                  </label>
                  <span className={styles.controlValue}>z = {zText(zNow)}</span>
                </div>
                <input
                  id={`${uid}-z`}
                  className={`${frameStyles.slider} ${styles.range}`}
                  type="range"
                  min={0}
                  max={zSliderMax}
                  step={objectiveSliderStep}
                  value={zValue}
                  style={zFill}
                  aria-valuetext={`z = ${zText(zNow)}`}
                  onChange={event => changeZ(event.target.value)}
                />
              </div>
            </div>

            <div className={styles.readout}>
              <p className={styles.status}>{statusText(state)}</p>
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
