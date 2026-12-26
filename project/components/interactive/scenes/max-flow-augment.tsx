"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecayValue,
  prefersReducedMotion,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  MAX_FLOW_PRESETS,
  flowSnapshot,
  getMaxFlowPreset,
  maxFlowStepCount,
  solveMaxFlow,
  type MaxFlowTrace,
} from "./pro-math-models";
import styles from "../interactive.module.css";

const STEP_INTERVAL_S = 1.5;

type Pt = readonly [number, number];

interface CurveGeom {
  a: Pt;
  b: Pt;
  c: Pt;
  mid: Pt;
  endTan: Pt;
}

function curveGeometry(from: Pt, to: Pt, radius: number, bend: number): CurveGeom {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mid: Pt = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const c: Pt = [mid[0] + nx * bend, mid[1] + ny * bend];
  const sdX = c[0] - from[0];
  const sdY = c[1] - from[1];
  const sLen = Math.hypot(sdX, sdY) || 1;
  const a: Pt = [from[0] + (sdX / sLen) * (radius + 2), from[1] + (sdY / sLen) * (radius + 2)];
  const edX = c[0] - to[0];
  const edY = c[1] - to[1];
  const eLen = Math.hypot(edX, edY) || 1;
  const b: Pt = [to[0] + (edX / eLen) * (radius + 2), to[1] + (edY / eLen) * (radius + 2)];
  const tdX = to[0] - c[0];
  const tdY = to[1] - c[1];
  const tLen = Math.hypot(tdX, tdY) || 1;
  return { a, b, c, mid, endTan: [tdX / tLen, tdY / tLen] };
}

function qPoint(g: CurveGeom, t: number): Pt {
  const m = 1 - t;
  const w0 = m * m;
  const w1 = 2 * m * t;
  const w2 = t * t;
  return [
    w0 * g.a[0] + w1 * g.c[0] + w2 * g.b[0],
    w0 * g.a[1] + w1 * g.c[1] + w2 * g.b[1],
  ];
}

function strokeCurve(ctx: CanvasRenderingContext2D, g: CurveGeom) {
  ctx.beginPath();
  ctx.moveTo(g.a[0], g.a[1]);
  ctx.quadraticCurveTo(g.c[0], g.c[1], g.b[0], g.b[1]);
  ctx.stroke();
}

function fillArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ux: number,
  uy: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * size - uy * size * 0.52, y - uy * size + ux * size * 0.52);
  ctx.lineTo(x - ux * size + uy * size * 0.52, y - uy * size - ux * size * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function pillPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

interface FlowSceneState {
  presetId: string;
  trace: MaxFlowTrace;
  stepIndex: number;
  playing: boolean;
  showResidual: boolean;
  stepTimer: number;
  pulse: number;
}

const INITIAL_PRESET = getMaxFlowPreset("classic-6");
const INITIAL_TRACE = solveMaxFlow(INITIAL_PRESET.id);

export function MaxFlowAugmentScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [presetId, setPresetId] = useState(INITIAL_PRESET.id);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showResidual, setShowResidual] = useState(true);

  const trace = useMemo(() => solveMaxFlow(presetId), [presetId]);

  const stateRef = useRef<FlowSceneState>({
    presetId: INITIAL_PRESET.id,
    trace: INITIAL_TRACE,
    stepIndex: 0,
    playing: false,
    showResidual: true,
    stepTimer: 0,
    pulse: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({
      ctx,
      width: w,
      height: h,
      dt,
      rawDt,
      palette: P,
      lang: curLang,
      reducedMotion,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const net = getMaxFlowPreset(st.presetId);
      const tr = st.trace;
      const finalIndex = maxFlowStepCount(tr);
      let moving = false;

      if (st.pulse > 0.002) {
        const res = expDecayValue(st.pulse, 0, dt, 5, 2e-3);
        st.pulse = res.value;
        if (res.moving) moving = true;
      }

      if (st.playing && reducedMotion) {
        // Reduced motion was toggled mid-playback: stop cleanly.
        st.playing = false;
        setPlaying(false);
      }

      if (st.playing && !reducedMotion) {
        st.stepTimer += rawDt;
        if (st.stepTimer >= STEP_INTERVAL_S) {
          st.stepTimer = 0;
          if (st.stepIndex < finalIndex) {
            st.stepIndex += 1;
            st.pulse = 1;
            setStepIndex(st.stepIndex);
          }
          if (st.stepIndex >= finalIndex) {
            st.playing = false;
            setPlaying(false);
          }
        }
        if (st.playing) moving = true;
      }

      const snap = flowSnapshot(tr, st.stepIndex);
      const pulse = st.pulse;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      // ---------- Geometry ----------
      const narrow = w < 430;
      const padX = narrow ? 24 : 46;
      const padTop = narrow ? 34 : 38;
      const padBottom = narrow ? 14 : 18;
      const graphW = Math.max(80, w - padX * 2);
      const graphH = Math.max(80, h - padTop - padBottom);
      const radius = narrow ? 16 : 20;
      const bendScale = narrow ? 0.62 : 1;

      const pos = net.positions.map<Pt>((p) => [
        padX + p[0] * graphW,
        padTop + p[1] * graphH,
      ]);

      const activeStep = snap.step;
      const pathEdgeIds = new Map<number, { direction: 1 | -1; residual: number }>();
      if (activeStep) {
        for (const p of activeStep.path) {
          pathEdgeIds.set(p.edgeId, { direction: p.direction, residual: p.residual });
        }
      }
      const cutEdgeIds = new Set<number>();
      if (snap.isFinal) {
        for (const ce of tr.cutEdges) cutEdgeIds.add(ce.edgeId);
      }

      // ---------- Final min-cut halos behind nodes ----------
      if (snap.isFinal) {
        const sSet = new Set(tr.sourceSide);
        for (let i = 0; i < net.nodes.length; i++) {
          const [nx, ny] = pos[i];
          const inS = sSet.has(i);
          ctx.save();
          ctx.beginPath();
          ctx.arc(nx, ny, radius + 10, 0, Math.PI * 2);
          ctx.fillStyle = inS ? P.green : P.danger;
          ctx.globalAlpha = inS ? 0.16 : 0.13;
          ctx.fill();
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = inS ? P.green : P.danger;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ---------- Base edges + flow overlay ----------
      const geoms: CurveGeom[] = [];
      for (let ei = 0; ei < net.edges.length; ei++) {
        const e = net.edges[ei];
        const bend = (e.bend ?? 0) * bendScale;
        const g = curveGeometry(pos[e.from], pos[e.to], radius, bend);
        geoms.push(g);
        const flow = snap.flows[ei];
        const cap = e.capacity;
        const saturated = Math.abs(flow - cap) < 1e-9;
        const onPath = pathEdgeIds.get(ei);
        const isCut = cutEdgeIds.has(ei);

        // Base stroke
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = isCut ? P.accent : saturated ? P.accentInk : P.lineStrong;
        ctx.globalAlpha = isCut ? 0.95 : saturated ? 0.72 : 0.95;
        ctx.lineWidth = isCut ? 2.6 : 1.9;
        strokeCurve(ctx, g);
        ctx.restore();

        // Flow overlay
        if (flow > 1e-9) {
          ctx.save();
          ctx.lineCap = "round";
          const ratio = clamp(flow / cap, 0, 1);
          ctx.strokeStyle = onPath?.direction === 1 ? P.accent : P.blue;
          ctx.lineWidth = 2.2 + ratio * 2.1;
          ctx.globalAlpha = 0.92;
          strokeCurve(ctx, g);
          ctx.restore();
        }

        // Arrowhead at the head (target node side)
        const headColor = isCut
          ? P.accent
          : onPath?.direction === 1
            ? P.accent
            : flow > 1e-9
              ? P.blue
              : saturated
                ? P.accentInk
                : P.muted;
        fillArrowHead(
          ctx,
          g.b[0],
          g.b[1],
          g.endTan[0],
          g.endTan[1],
          isCut || onPath?.direction === 1 ? 9.5 : 7.5,
          headColor,
        );
      }

      // ---------- Residual graph overlay ----------
      if (st.showResidual) {
        for (let ei = 0; ei < net.edges.length; ei++) {
          const e = net.edges[ei];
          const flow = snap.flows[ei];
          const bend = (e.bend ?? 0) * bendScale;
          const fwdRes = e.capacity - flow;
          const onPath = pathEdgeIds.get(ei);

          // Forward residual edge (dashed, offset slightly to one side)
          if (fwdRes > 1e-9) {
            const isOnPathFwd = onPath?.direction === 1;
            const gr = curveGeometry(pos[e.from], pos[e.to], radius, bend + 11 * bendScale);
            ctx.save();
            ctx.lineCap = "round";
            ctx.strokeStyle = isOnPathFwd ? P.accent : P.green;
            ctx.globalAlpha = isOnPathFwd ? 0.95 : 0.55;
            ctx.lineWidth = isOnPathFwd ? 3.4 : 1.2;
            if (!isOnPathFwd) ctx.setLineDash([4, 3]);
            strokeCurve(ctx, gr);
            ctx.restore();
            fillArrowHead(
              ctx,
              gr.b[0],
              gr.b[1],
              gr.endTan[0],
              gr.endTan[1],
              isOnPathFwd ? 8.5 : 5.5,
              isOnPathFwd ? P.accent : P.green,
            );
          }

          // Backward residual edge (curved arc on the opposite side)
          if (flow > 1e-9) {
            const isOnPathBack = onPath?.direction === -1;
            const arcBend = narrow ? 20 : 26;
            const gb = curveGeometry(pos[e.to], pos[e.from], radius, arcBend);
            ctx.save();
            ctx.lineCap = "round";
            ctx.strokeStyle = P.purple;
            ctx.globalAlpha = isOnPathBack ? 0.98 : 0.48;
            ctx.lineWidth = isOnPathBack ? 3.6 : 1.2;
            if (!isOnPathBack) ctx.setLineDash([4, 3]);
            if (isOnPathBack) {
              ctx.shadowColor = P.purple;
              ctx.shadowBlur = 6 + pulse * 6;
            }
            strokeCurve(ctx, gb);
            ctx.restore();
            fillArrowHead(
              ctx,
              gb.b[0],
              gb.b[1],
              gb.endTan[0],
              gb.endTan[1],
              isOnPathBack ? 9.5 : 5.5,
              P.purple,
            );
            if (isOnPathBack) {
              const lp = qPoint(gb, 0.5);
              const label = `−${activeStep ? activeStep.bottleneck : 0}`;
              ctx.save();
              ctx.font = "700 11px ui-monospace, monospace";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              const tw = ctx.measureText(label).width;
              ctx.fillStyle = P.surface;
              ctx.globalAlpha = 0.94;
              pillPath(ctx, lp[0] - tw / 2 - 5, lp[1] - 8, tw + 10, 16, 5);
              ctx.fill();
              ctx.globalAlpha = 1;
              ctx.strokeStyle = P.purple;
              ctx.lineWidth = 1;
              ctx.stroke();
              ctx.fillStyle = P.purple;
              ctx.fillText(label, lp[0], lp[1] + 0.5);
              ctx.restore();
            }
          }
        }
      }

      // ---------- Edge flow labels (f / c) ----------
      ctx.save();
      ctx.font = narrow ? "700 9.5px ui-monospace, monospace" : "700 10.5px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let ei = 0; ei < net.edges.length; ei++) {
        const e = net.edges[ei];
        const flow = Math.round(snap.flows[ei]);
        const cap = e.capacity;
        const mid = qPoint(geoms[ei], 0.5);
        const text = `${flow}/${cap}`;
        const tw = ctx.measureText(text).width;
        const bw = tw + 9;
        const bh = narrow ? 14 : 15;
        const onPath = pathEdgeIds.has(ei);
        const saturated = flow === cap;
        ctx.save();
        ctx.fillStyle = P.pageSheet;
        ctx.globalAlpha = 0.94;
        pillPath(ctx, mid[0] - bw / 2, mid[1] - bh / 2, bw, bh, 5);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = onPath ? P.accent : saturated ? P.gold : P.rule;
        ctx.lineWidth = onPath ? 1.2 : 1;
        ctx.stroke();
        ctx.fillStyle = onPath
          ? P.accentInk
          : flow > 0
            ? P.blue
            : P.muted;
        ctx.fillText(text, mid[0], mid[1] + 0.5);
        ctx.restore();
      }
      ctx.restore();

      // ---------- Nodes ----------
      const onPathNodes = new Set<number>(activeStep ? activeStep.nodes : []);
      const sSetFinal = new Set<number>(tr.sourceSide);
      for (let i = 0; i < net.nodes.length; i++) {
        const [nx, ny] = pos[i];
        const isSource = i === net.source;
        const isSink = i === net.sink;
        const onPath = onPathNodes.has(i);
        const inFinal = snap.isFinal;
        const finalColor = inFinal ? (sSetFinal.has(i) ? P.green : P.danger) : null;
        const strokeColor = onPath
          ? P.accent
          : finalColor ?? (isSource ? P.accentInk : isSink ? P.danger : P.ink);
        ctx.save();
        if (onPath && pulse > 0.02) {
          ctx.beginPath();
          ctx.arc(nx, ny, radius + 6 + pulse * 4, 0, Math.PI * 2);
          ctx.fillStyle = P.accent;
          ctx.globalAlpha = 0.14 * pulse;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(nx, ny, radius, 0, Math.PI * 2);
        ctx.fillStyle = P.surface;
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = onPath || inFinal ? 2.6 : isSource || isSink ? 2.2 : 1.8;
        ctx.globalAlpha = onPath || inFinal ? 1 : 0.86;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.ink;
        ctx.font = narrow ? "700 12.5px system-ui, -apple-system, sans-serif" : "700 14px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(net.nodes[i], nx, ny + (i === 0 || isSink ? 0 : 1));
        ctx.restore();
      }

      // ---------- Status pill (top-left) ----------
      let pillText: string;
      if (snap.isFinal) {
        const sLabels = tr.sourceSide.map((i) => net.nodes[i]).join(",");
        const tLabels = tr.sinkSide.map((i) => net.nodes[i]).join(",");
        pillText =
          curLang === "en"
            ? `Min-cut · S={${sLabels}}, T={${tLabels}} · c(S,T) = ${tr.minCutCapacity} = |f|max ✓`
            : `最小割 · S={${sLabels}}，T={${tLabels}} · c(S,T) = ${tr.minCutCapacity} = |f|max ✓`;
      } else if (snap.step) {
        const stp = snap.step;
        pillText =
          curLang === "en"
            ? `Augment ${stp.index}/${tr.steps.length} · Δ = ${stp.bottleneck} · |f| = ${stp.flowAfter}${stp.usesBackward ? " · backward edge!" : ""}`
            : `第 ${stp.index}/${tr.steps.length} 步增广 · Δ = ${stp.bottleneck} · |f| = ${stp.flowAfter}${stp.usesBackward ? " · 含反向边!" : ""}`;
      } else {
        pillText = curLang === "en" ? "Initial network · f = 0 on all edges" : "初始网络 · 各边流量均为 0";
      }
      ctx.save();
      let pillFont = narrow ? 9.8 : 10.5;
      ctx.font = `700 ${pillFont}px system-ui, -apple-system, sans-serif`;
      let pillW = ctx.measureText(pillText).width + 16;
      if (pillW > w - 12) {
        pillFont = 8.8;
        ctx.font = `700 ${pillFont}px system-ui, -apple-system, sans-serif`;
        pillW = ctx.measureText(pillText).width + 14;
      }
      const pillH = narrow ? 19 : 21;
      const pillX = 8;
      const pillY = 7;
      ctx.fillStyle = snap.isFinal ? P.accentSoft : P.surface;
      ctx.globalAlpha = 0.94;
      pillPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = snap.isFinal ? P.gold : P.rule;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = snap.isFinal ? P.accentInk : P.muted;
      ctx.textBaseline = "middle";
      ctx.fillText(pillText, pillX + (pillW > w - 12 ? 7 : 8), pillY + pillH / 2 + 0.5);
      ctx.restore();

      return moving;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const finalIndex = maxFlowStepCount(trace);
  const snap = useMemo(() => flowSnapshot(trace, stepIndex), [trace, stepIndex]);
  const net = getMaxFlowPreset(presetId);

  const applyPreset = (id: string) => {
    const st = stateRef.current;
    const nextTrace = solveMaxFlow(id);
    st.presetId = id;
    st.trace = nextTrace;
    st.stepIndex = 0;
    st.playing = false;
    st.stepTimer = 0;
    st.pulse = 0;
    setPresetId(id);
    setStepIndex(0);
    setPlaying(false);
    loopRef.current?.kick();
  };

  const goToStep = (next: number, fromPlay = false) => {
    const st = stateRef.current;
    const last = maxFlowStepCount(st.trace);
    const clamped = clamp(Math.round(next), 0, last);
    if (clamped !== st.stepIndex) {
      st.pulse = 1;
      st.stepIndex = clamped;
      setStepIndex(clamped);
    }
    st.stepTimer = 0;
    if (!fromPlay) {
      st.playing = false;
      setPlaying(false);
    }
    loopRef.current?.kick();
  };

  const stepNext = () => {
    const st = stateRef.current;
    const last = maxFlowStepCount(st.trace);
    if (st.stepIndex >= last) {
      goToStep(0);
    } else {
      goToStep(st.stepIndex + 1);
    }
  };

  const stepPrev = () => {
    const st = stateRef.current;
    goToStep(st.stepIndex - 1);
  };

  const togglePlay = () => {
    const st = stateRef.current;
    const last = maxFlowStepCount(st.trace);
    if (prefersReducedMotion()) {
      st.playing = false;
      setPlaying(false);
      if (st.stepIndex >= last) goToStep(0);
      else goToStep(st.stepIndex + 1);
      return;
    }
    if (st.playing) {
      st.playing = false;
      setPlaying(false);
    } else {
      if (st.stepIndex >= last) {
        st.stepIndex = 0;
        setStepIndex(0);
      }
      st.stepTimer = 0;
      st.playing = true;
      setPlaying(true);
    }
    loopRef.current?.kick();
  };

  const toggleResidual = () => {
    const st = stateRef.current;
    const next = !st.showResidual;
    st.showResidual = next;
    setShowResidual(next);
    loopRef.current?.kick();
  };

  const resetCurrent = () => {
    applyPreset(stateRef.current.presetId);
  };

  const handleCanvasClick = () => {
    const st = stateRef.current;
    canvasRef.current?.focus({ preventScroll: true });
    if (st.playing) return;
    stepNext();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetCurrent();
      return;
    }
    if (e.key === "g" || e.key === "G") {
      e.preventDefault();
      toggleResidual();
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      stepNext();
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      stepPrev();
    }
  };

  const step = snap.step;
  const nodeLabels = (ids: readonly number[]) => ids.map((i) => net.nodes[i]).join(", ");
  const pathNodes = step ? step.nodes.map((i) => net.nodes[i]).join(" → ") : "";
  const backEdgeText = (() => {
    if (!step) return "";
    const backs = step.path.filter((p) => p.direction === -1);
    if (backs.length === 0) return "";
    return backs
      .map((p) => `${net.nodes[p.from]} → ${net.nodes[p.to]}`)
      .join("、");
  })();

  let probeText = "";
  if (snap.isFinal) {
    const cutTerms = trace.cutEdges.map((ce) => `${net.nodes[ce.from]}→${net.nodes[ce.to]}(${ce.capacity})`).join(" + ");
    probeText =
      lang === "en"
        ? `No s→t augmenting path remains in the residual graph. Max flow |f|max = ${trace.maxFlow} equals the min-cut capacity c(S,T) = ${cutTerms} = ${trace.minCutCapacity} (S = {${nodeLabels(trace.sourceSide)}}, T = {${nodeLabels(trace.sinkSide)}}). Max-flow min-cut theorem verified.`
        : `残差网络中已不存在 s→t 增广路径。最大流 |f|max = ${trace.maxFlow} 恰好等于最小割容量 c(S,T) = ${cutTerms} = ${trace.minCutCapacity}（S = {${nodeLabels(trace.sourceSide)}}，T = {${nodeLabels(trace.sinkSide)}}），最大流最小割定理验证通过。`;
  } else if (step) {
    if (lang === "en") {
      probeText = step.usesBackward
        ? `Augmentation ${step.index}: path ${pathNodes}. The backward residual edge ${backEdgeText} cancels earlier flow — that is why reverse edges matter! Bottleneck Δ = ${step.bottleneck}, total flow |f| = ${step.flowAfter}.`
        : `Augmentation ${step.index}: push Δ = ${step.bottleneck} along ${pathNodes}. Total flow |f| = ${step.flowAfter}.`;
    } else {
      probeText = step.usesBackward
        ? `第 ${step.index} 步增广：沿 ${pathNodes}。其中 ${backEdgeText} 是反向残差边，抵消先前流量——这就是残差反向边的作用！瓶颈 Δ = ${step.bottleneck}，累计流量 |f| = ${step.flowAfter}。`
        : `第 ${step.index} 步增广：沿 ${pathNodes} 推送流量 Δ = ${step.bottleneck}，累计流量 |f| = ${step.flowAfter}。`;
    }
  } else {
    probeText =
      lang === "en"
        ? "Initial network: every edge carries flow 0. Press Space or Next to run Edmonds–Karp BFS augmentations; toggle the residual graph to inspect forward and curved backward residual edges."
        : "初始网络：所有边流量为 0。按空格或「下一步」逐步执行 Edmonds–Karp 增广；可切换「残差网络」查看正向虚线残量边与弯曲的反向残量边。";
  }

  const readoutText = snap.isFinal
    ? `step ${finalIndex}/${finalIndex} · |f|max = ${trace.maxFlow} = c(S,T) = ${trace.minCutCapacity} ✓`
    : `step ${stepIndex}/${finalIndex} · Δ = ${step ? step.bottleneck : 0} · |f| = ${snap.totalFlow}`;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "最大流 Edmonds–Karp 增广与最小割验证",
        en: "Max Flow via Edmonds–Karp Augmentation & Min-Cut Verification",
      }}
      stageHeight={360}
      mobileStageHeight={340}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 12px" }}>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={showResidual}
            onClick={toggleResidual}
          >
            <UiText zh="残差网络" en="Residual graph" />
          </button>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("网络预设", "Network presets")}>
            {MAX_FLOW_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.btn}
                aria-pressed={presetId === p.id}
                onClick={() => applyPreset(p.id)}
              >
                <UiText zh={p.zh} en={p.en} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={styles.btn}
              disabled={stepIndex <= 0}
              onClick={stepPrev}
            >
              <UiText zh="上一步" en="Prev" />
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              aria-pressed={playing}
              onClick={togglePlay}
            >
              {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放" en="Play" />}
            </button>
            <button type="button" className={styles.btn} onClick={stepNext}>
              {stepIndex >= finalIndex ? (
                <UiText zh="重新开始" en="Restart" />
              ) : (
                <UiText zh="下一步" en="Next" />
              )}
            </button>
            <button type="button" className={styles.btn} onClick={resetCurrent}>
              <UiText zh="重置" en="Reset" />
            </button>
          </div>
        </div>
      }
      probe={probeText}
      readout={readoutText}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasPanY} ${styles.canvasClickable}`}
        onClick={handleCanvasClick}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "最大流增广交互画布。点击画布或按右方向键进入下一步，左方向键返回上一步，空格键播放或暂停，G 键切换残差网络，R 键重置",
          "Max flow augmentation canvas. Click the canvas or press Right/Down for the next step, Left/Up for the previous step, Space plays or pauses, G toggles the residual graph, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
