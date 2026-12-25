"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecay,
  expDecayArray,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  evalMaclaurinPoly,
  evalTaylorTarget,
  type TaylorFnId,
} from "./scene-math";
import styles from "../interactive.module.css";

interface FnPreset {
  id: TaylorFnId;
  label: string;
  domain: [number, number];
  yRange: [number, number];
  defaultOrder: number;
  defaultProbeX: number;
}

const FN_PRESETS: readonly FnPreset[] = [
  { id: "sin", label: "sin x", domain: [-4.8, 4.8], yRange: [-2.4, 2.4], defaultOrder: 3, defaultProbeX: 1.5 },
  { id: "cos", label: "cos x", domain: [-4.8, 4.8], yRange: [-2.4, 2.4], defaultOrder: 4, defaultProbeX: 1.5 },
  { id: "exp", label: "eˣ", domain: [-2.8, 2.6], yRange: [-1.5, 8.5], defaultOrder: 3, defaultProbeX: 1.2 },
  { id: "ln1p", label: "ln(1+x)", domain: [-0.92, 2.1], yRange: [-2.6, 1.8], defaultOrder: 3, defaultProbeX: 0.7 },
];

const SAMPLES = 160;

function samplePolyCurve(preset: FnPreset, order: number): number[] {
  const [xmin, xmax] = preset.domain;
  const out = new Array<number>(SAMPLES + 1);
  for (let i = 0; i <= SAMPLES; i++) {
    const x = xmin + ((xmax - xmin) * i) / SAMPLES;
    out[i] = evalMaclaurinPoly(preset.id, order, x);
  }
  return out;
}

export function TaylorApproxScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [fnId, setFnId] = useState<TaylorFnId>("sin");
  const [order, setOrder] = useState(3);
  const [probeX, setProbeX] = useState(1.5);

  const preset = FN_PRESETS.find((p) => p.id === fnId) ?? FN_PRESETS[0];

  const stateRef = useRef({
    preset: FN_PRESETS[0] as FnPreset,
    order: 3,
    targetCurve: samplePolyCurve(FN_PRESETS[0], 3),
    dispCurve: samplePolyCurve(FN_PRESETS[0], 3),
    probeTargetX: 1.5,
    probeDispX: 1.5,
    dragging: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      let moving = false;
      if (expDecayArray(st.dispCurve, st.targetCurve, dt, 16, 2e-4)) moving = true;
      if (expDecay(st, "probeDispX", st.probeTargetX, dt, 22)) moving = true;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const padL = 42;
      const padR = 18;
      const padT = 26;
      const padB = 30;
      const pw = Math.max(40, w - padL - padR);
      const ph = Math.max(40, h - padT - padB);

      const [xmin, xmax] = st.preset.domain;
      const [ymin, ymax] = st.preset.yRange;
      const X = (x: number) => padL + ((x - xmin) / (xmax - xmin)) * pw;
      const Y = (y: number) => padT + ((ymax - y) / (ymax - ymin)) * ph;

      // Subtle grid
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      for (let gx = Math.ceil(xmin); gx <= Math.floor(xmax); gx++) {
        const px = X(gx);
        ctx.beginPath();
        ctx.moveTo(px, padT);
        ctx.lineTo(px, padT + ph);
        ctx.stroke();
      }
      for (let gy = Math.ceil(ymin); gy <= Math.floor(ymax); gy++) {
        const py = Y(gy);
        ctx.beginPath();
        ctx.moveTo(padL, py);
        ctx.lineTo(padL + pw, py);
        ctx.stroke();
      }

      // Convergence zone shading for ln(1+x): |x| <= 1
      if (st.preset.id === "ln1p") {
        ctx.fillStyle = P.gold;
        ctx.globalAlpha = P.isDark ? 0.1 : 0.14;
        const x1 = X(-0.92);
        const x2 = X(1);
        ctx.fillRect(x1, padT, x2 - x1, ph);
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = P.accent;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x2, padT);
        ctx.lineTo(x2, padT + ph);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = P.accentInk;
        ctx.fillText("x=1", x2 + 4, padT + 14);
      }

      // Axes
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.25;
      const axisY = clamp(Y(0), padT, padT + ph);
      const axisX = clamp(X(0), padL, padL + pw);
      ctx.beginPath();
      ctx.moveTo(padL, axisY);
      ctx.lineTo(padL + pw, axisY);
      ctx.moveTo(axisX, padT);
      ctx.lineTo(axisX, padT + ph);
      ctx.stroke();
      ctx.restore();

      // Clipped curves
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, pw, ph);
      ctx.clip();

      // True function f(x)
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i++) {
        const x = xmin + ((xmax - xmin) * i) / SAMPLES;
        const y = evalTaylorTarget(st.preset.id, x);
        const px = X(x);
        const py = Y(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Taylor polynomial T_n(x)
      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i++) {
        const x = xmin + ((xmax - xmin) * i) / SAMPLES;
        const y = st.dispCurve[i];
        const px = X(x);
        const py = Y(clamp(y, ymin - 4, ymax + 4));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Remainder segment at probe x
      const px = X(st.probeDispX);
      const trueY = evalTaylorTarget(st.preset.id, st.probeDispX);
      const polyY = evalMaclaurinPoly(st.preset.id, st.order, st.probeDispX);
      const pyTrue = Y(trueY);
      const pyPoly = Y(clamp(polyY, ymin - 2, ymax + 2));

      ctx.strokeStyle = P.danger;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, pyTrue);
      ctx.lineTo(px, pyPoly);
      ctx.stroke();

      // Probe guide line
      ctx.strokeStyle = P.muted;
      ctx.globalAlpha = 0.4;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, padT + ph);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Points on f(x) and T_n(x)
      ctx.beginPath();
      ctx.arc(px, pyTrue, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = P.blue;
      ctx.fill();
      ctx.strokeStyle = P.pageSheet;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, pyPoly, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = P.accent;
      ctx.fill();
      ctx.strokeStyle = P.pageSheet;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Origin anchor (0, f(0))
      ctx.beginPath();
      ctx.arc(X(0), Y(evalTaylorTarget(st.preset.id, 0)), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = P.ink;
      ctx.fill();
      ctx.restore();

      // Legend & ticks
      ctx.save();
      ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.blue;
      const compact = w < 430;
      ctx.fillText(`— f(x) = ${st.preset.label}`, compact ? 10 : padL + 4, 17, w * 0.39);
      ctx.fillStyle = P.accentInk;
      ctx.fillText(
        `--- T_${st.order}(x)`,
        compact ? w * 0.44 : padL + 132,
        17,
        w * 0.25,
      );
      ctx.fillStyle = P.danger;
      ctx.textAlign = "right";
      ctx.fillText(
        compact || curLang === "en" ? "|Rₙ(x)|" : "红段 = 余项 |Rₙ(x)|",
        w - 12,
        17,
        w * 0.25,
      );

      ctx.textAlign = "left";
      ctx.font = "11px ui-monospace, monospace";
      ctx.fillStyle = P.muted;
      for (let gx = Math.ceil(xmin); gx <= Math.floor(xmax); gx++) {
        ctx.fillText(String(gx), X(gx) - 4, padT + ph + 17);
      }
      ctx.fillText(String(ymax), 6, padT + 8);
      ctx.fillText(String(ymin), 6, padT + ph);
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

  const selectFn = (nextId: TaylorFnId) => {
    const nextPreset = FN_PRESETS.find((p) => p.id === nextId) ?? FN_PRESETS[0];
    setFnId(nextPreset.id);
    setOrder(nextPreset.defaultOrder);
    setProbeX(nextPreset.defaultProbeX);
    const nextCurve = samplePolyCurve(nextPreset, nextPreset.defaultOrder);
    stateRef.current.preset = nextPreset;
    stateRef.current.order = nextPreset.defaultOrder;
    stateRef.current.targetCurve = nextCurve;
    stateRef.current.dispCurve = [...nextCurve];
    stateRef.current.probeTargetX = nextPreset.defaultProbeX;
    stateRef.current.probeDispX = nextPreset.defaultProbeX;
    loopRef.current?.kick();
  };

  const updateOrder = (nextOrder: number) => {
    const clamped = clamp(Math.round(nextOrder), 1, 9);
    setOrder(clamped);
    stateRef.current.order = clamped;
    stateRef.current.targetCurve = samplePolyCurve(stateRef.current.preset, clamped);
    loopRef.current?.kick();
  };

  const updateProbeFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const padL = 42;
    const padR = 18;
    const pw = Math.max(40, rect.width - padL - padR);
    const ratio = clamp((clientX - rect.left - padL) / pw, 0, 1);
    const [xmin, xmax] = stateRef.current.preset.domain;
    const x = Number((xmin + ratio * (xmax - xmin)).toFixed(2));
    setProbeX(x);
    stateRef.current.probeTargetX = x;
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const [xmin, xmax] = stateRef.current.preset.domain;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = clamp(Number((probeX - 0.15).toFixed(2)), xmin, xmax);
      setProbeX(next);
      stateRef.current.probeTargetX = next;
      loopRef.current?.kick();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = clamp(Number((probeX + 0.15).toFixed(2)), xmin, xmax);
      setProbeX(next);
      stateRef.current.probeTargetX = next;
      loopRef.current?.kick();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      updateOrder(order + 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      updateOrder(order - 1);
    }
  };

  const fVal = evalTaylorTarget(fnId, probeX);
  const tVal = evalMaclaurinPoly(fnId, order, probeX);
  const rem = Math.abs(fVal - tVal);
  const orderPct = ((order - 1) / (9 - 1)) * 100;

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "Maclaurin 泰勒多项式逐阶逼近与余项",
        en: "Maclaurin Polynomial Approximation & Remainder",
      }}
      stageHeight={310}
      mobileStageHeight={275}
      headerControls={
        <label className={styles.sliderLabel}>
          <span>
            <UiText zh="阶数 n" en="Order n" />
          </span>
          <input
            type="range"
            className={styles.slider}
            style={{ "--pct": `${orderPct}%` } as CSSProperties}
            min={1}
            max={9}
            step={1}
            value={order}
            onChange={(e) => updateOrder(Number(e.target.value))}
            {...uiLabel("调节泰勒展开阶数 n", "Adjust Taylor polynomial order n")}
          />
          <span className={styles.sliderVal}>n = {order}</span>
        </label>
      }
      toolbar={
        <div className={styles.btnGroup} role="group" {...uiLabel("选择函数", "Choose function")}>
          {FN_PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={styles.btn}
              aria-pressed={fnId === item.id}
              onClick={() => selectFn(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
      probe={
        lang === "en"
          ? `At x = ${probeX.toFixed(2)}: f(x) = ${fVal.toFixed(4)}, T_${order}(x) = ${tVal.toFixed(4)} (drag on canvas or use arrow keys)`
          : `在 x = ${probeX.toFixed(2)} 处：f(x) = ${fVal.toFixed(4)}，T_${order}(x) = ${tVal.toFixed(4)}（拖动画布或用方向键探查）`
      }
      readout={`|R_${order}(${probeX.toFixed(2)})| = ${rem < 1e-4 ? rem.toExponential(2) : rem.toFixed(4)}`}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasInteractive}`}
        onPointerDown={(e) => {
          stateRef.current.dragging = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateProbeFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (stateRef.current.dragging) updateProbeFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          stateRef.current.dragging = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={(e) => {
          stateRef.current.dragging = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onLostPointerCapture={() => {
          stateRef.current.dragging = false;
        }}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "泰勒多项式逐阶逼近交互画布，左右键移动探测点 x，上下键调整阶数 n",
          "Interactive Taylor polynomial canvas; left/right arrows move x, up/down arrows change order n",
        )}
      />
    </InteractiveFrame>
  );
}
