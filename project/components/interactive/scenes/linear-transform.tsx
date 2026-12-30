"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  drawCanvasHandle,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import { analyzeEigen2, applyMat2, type Mat2 } from "./scene-math";
import styles from "../interactive.module.css";

interface MatrixPreset {
  id: string;
  zh: string;
  en: string;
  m: Mat2;
}

const PRESETS: readonly MatrixPreset[] = [
  { id: "ex51", zh: "例题 [[3,1],[1,3]]", en: "Ex. [[3,1],[1,3]]", m: { a: 3, b: 1, c: 1, d: 3 } },
  { id: "rectangle", zh: "矩形", en: "Rectangle", m: { a: 2, b: 0, c: 0, d: 3 } },
  { id: "flat", zh: "压扁", en: "Flatten", m: { a: 2, b: 0, c: 0, d: 0 } },
  { id: "flip", zh: "翻转", en: "Flip", m: { a: 2, b: 0, c: 0, d: -3 } },
  { id: "rot90", zh: "旋转 90°", en: "Rotate 90°", m: { a: 0, b: -1, c: 1, d: 0 } },
  { id: "shear", zh: "剪切", en: "Shear", m: { a: 1, b: 1.5, c: 0, d: 1 } },
  { id: "singular", zh: "奇异 (det=0)", en: "Singular", m: { a: 2, b: 1, c: 2, d: 1 } },
  { id: "id", zh: "单位阵 E", en: "Identity E", m: { a: 1, b: 0, c: 0, d: 1 } },
];

const RANGE = 4.6;
export function LinearTransformScene({ sceneId, sceneContext }: SceneComponentProps) {
  const areaLesson = sceneContext?.book === "3b1b-essence-of-linear-algebra" && sceneContext.chapter === "06-determinant";
  const initial = PRESETS[areaLesson ? 1 : 0].m;
  const handles = useRef<Record<"i" | "j", HTMLSpanElement | null>>({ i: null, j: null });
  const drag = useRef<{ id: number; node: HTMLSpanElement; before: Mat2; x: number; y: number } | null>(null);
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [mat, setMat] = useState<Mat2>(initial);
  const [showEigen, setShowEigen] = useState(true);
  const [activeHandle, setActiveHandle] = useState<"i" | "j" | null>(null);

  const stateRef = useRef({
    target: { ...initial },
    pending: null as { x: number; y: number } | null,
    showEigen: true,
    dragHandle: null as "i" | "j" | null,
    selectedHandle: "i" as "i" | "j",
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawArrow = (
      ctx: CanvasRenderingContext2D,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color: string,
      width: number,
    ) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;
      const ux = dx / len;
      const uy = dy / len;
      const head = Math.min(11, len * 0.45);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - ux * head * 0.65, y1 - uy * head * 0.65);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - ux * head - uy * head * 0.48, y1 - uy * head + ux * head * 0.48);
      ctx.lineTo(x1 - ux * head + uy * head * 0.48, y1 - uy * head - ux * head * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      if (st.pending && st.dragHandle) {
        st.target = st.dragHandle === "i" ? { ...st.target, a: st.pending.x, c: st.pending.y }
          : { ...st.target, b: st.pending.x, d: st.pending.y };
        st.pending = null;
        setMat(st.target);
      }
      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) / (RANGE * 2);
      const toPx = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

      // 1. Original faint background grid
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      const maxUnitsX = Math.ceil(w / (2 * scale)) + 1;
      const maxUnitsY = Math.ceil(h / (2 * scale)) + 1;
      for (let gx = -maxUnitsX; gx <= maxUnitsX; gx++) {
        const [px] = toPx(gx, 0);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.stroke();
      }
      for (let gy = -maxUnitsY; gy <= maxUnitsY; gy++) {
        const [, py] = toPx(0, gy);
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Transformed grid lines
      const m = st.target;
      for (const key of ["i", "j"] as const) {
        const handle = handles.current[key];
        if (!handle) continue;
        const [x, y] = key === "i" ? toPx(m.a, m.c) : toPx(m.b, m.d);
        handle.style.left = x + "px";
        handle.style.top = y + "px";
      }
      ctx.save();
      const gridN = 6;
      for (let k = -gridN; k <= gridN; k++) {
        const isAxis = k === 0;
        ctx.strokeStyle = isAxis ? P.blue : P.gold;
        ctx.globalAlpha = isAxis ? 0.55 : P.isDark ? 0.24 : 0.34;
        ctx.lineWidth = isAxis ? 1.5 : 1;

        const [x1, y1] = applyMat2(m, k, -gridN);
        const [x2, y2] = applyMat2(m, k, gridN);
        const [p1x, p1y] = toPx(x1, y1);
        const [p2x, p2y] = toPx(x2, y2);
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.stroke();

        const [hx1, hy1] = applyMat2(m, -gridN, k);
        const [hx2, hy2] = applyMat2(m, gridN, k);
        const [hp1x, hp1y] = toPx(hx1, hy1);
        const [hp2x, hp2y] = toPx(hx2, hy2);
        ctx.beginPath();
        ctx.moveTo(hp1x, hp1y);
        ctx.lineTo(hp2x, hp2y);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Determinant area shading (transformed unit square)
      const detVal = m.a * m.d - m.b * m.c;
      const [ox, oy] = toPx(0, 0);
      const [ix, iy] = toPx(m.a, m.c);
      const [jx, jy] = toPx(m.b, m.d);
      const [sumx, sumy] = toPx(m.a + m.b, m.c + m.d);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ix, iy);
      ctx.lineTo(sumx, sumy);
      ctx.lineTo(jx, jy);
      ctx.closePath();
      ctx.fillStyle = Math.abs(detVal) < 0.02 ? P.muted : detVal > 0 ? P.gold : P.danger;
      ctx.globalAlpha = P.isDark ? 0.22 : 0.24;
      ctx.fill();
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = Math.abs(detVal) < 0.02 ? P.muted : detVal > 0 ? P.accent : P.danger;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      // 4. Real eigenlines (when enabled)
      if (st.showEigen) {
        const eig = analyzeEigen2(m);
        if (eig.kind === "distinct" || eig.kind === "repeated-defective") {
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.lineWidth = 1.5;
          eig.eigenpairs.forEach((ep, idx) => {
            const color = idx === 0 ? P.purple : P.green;
            const [dx, dy] = ep.dir;
            const [lx1, ly1] = toPx(-dx * 8, -dy * 8);
            const [lx2, ly2] = toPx(dx * 8, dy * 8);
            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.78;
            ctx.beginPath();
            ctx.moveTo(lx1, ly1);
            ctx.lineTo(lx2, ly2);
            ctx.stroke();

            // Show unit eigenvector scaled by lambda
            const [tx, ty] = toPx(dx * ep.value, dy * ep.value);
            ctx.setLineDash([]);
            ctx.globalAlpha = 0.9;
            ctx.beginPath();
            ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.setLineDash([6, 5]);
          });
          ctx.restore();
        }
      }

      // 5. Reference standard axes
      ctx.save();
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();
      ctx.restore();

      // 6. Basis vectors i-hat (col 1) & j-hat (col 2)
      drawArrow(ctx, ox, oy, ix, iy, P.green, 2.6);
      drawArrow(ctx, ox, oy, jx, jy, P.danger, 2.6);

      // Draggable handles (sleek LovisMind V2 ring-dot style)
      const drawHandle = (px: number, py: number, color: string, label: string, active: boolean) => {
        drawCanvasHandle(ctx, px, py, P, {
          active: active ? 1 : 0,
          color,
          stroke: P.isDark ? P.paper : P.ink,
          radius: 4.8,
        });
        ctx.save();
        ctx.font = "700 11.5px ui-monospace, monospace";
        ctx.lineWidth = 3;
        ctx.strokeStyle = P.pageSheet;
        ctx.lineJoin = "round";
        ctx.strokeText(label, px + 11, py - 8);
        ctx.fillStyle = color;
        ctx.fillText(label, px + 11, py - 8);
        ctx.restore();
      };

      drawHandle(ix, iy, P.green, "î'", st.dragHandle === "i" || st.selectedHandle === "i");
      drawHandle(jx, jy, P.danger, "ĵ'", st.dragHandle === "j" || st.selectedHandle === "j");

      // 7. Compact matrix overlay box (top-left)
      ctx.save();
      ctx.fillStyle = P.surface;
      ctx.globalAlpha = 0.92;
      ctx.fillRect(10, 10, 128, 52);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(10, 10, 128, 52);

      ctx.font = "600 12px ui-monospace, monospace";
      ctx.fillStyle = P.muted;
      ctx.fillText("A =", 18, 40);
      ctx.fillStyle = P.green;
      ctx.fillText(m.a.toFixed(1).padStart(4), 46, 30);
      ctx.fillText(m.c.toFixed(1).padStart(4), 46, 49);
      ctx.fillStyle = P.danger;
      ctx.fillText(m.b.toFixed(1).padStart(4), 92, 30);
      ctx.fillText(m.d.toFixed(1).padStart(4), 92, 49);

      // Legend bottom-left
      ctx.font = "11px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.muted;
      ctx.fillText(
        curLang === "en"
          ? "Drag î' / ĵ' handles · Shaded area = |det A|"
          : "拖动 î' / ĵ' 端点 · 阴影面积 = |det A|",
        12,
        h - 10,
      );
      ctx.restore();

      return false;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const applyPreset = (m: Mat2) => {
    setMat({ ...m });
    stateRef.current.target = { ...m };
    loopRef.current?.kick();
  };

  const move = (e: React.PointerEvent<HTMLSpanElement>) => {
    const entry = drag.current;
    if (!entry || entry.id !== e.pointerId) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height) / (RANGE * 2);
    if (!scale) return;
    stateRef.current.pending = {
      x: clamp((e.clientX - entry.x - rect.left - rect.width / 2) / scale, -4.2, 4.2),
      y: clamp((rect.top + rect.height / 2 - e.clientY + entry.y) / scale, -4.2, 4.2),
    };
    loopRef.current?.kick();
  };
  const end = (event?: React.PointerEvent<HTMLSpanElement>, commit = false) => {
    const entry = drag.current;
    if (!entry || (event && event.pointerId !== entry.id)) return;
    const st = stateRef.current;
    if (commit && event) move(event);
    const point = st.pending;
    const next = !commit || !point ? entry.before : st.dragHandle === "i"
      ? { ...st.target, a: point.x, c: point.y } : { ...st.target, b: point.x, d: point.y };
    drag.current = null;
    st.pending = st.dragHandle = null;
    setActiveHandle(null);
    applyPreset(next);
    if (entry.node.hasPointerCapture(entry.id)) entry.node.releasePointerCapture(entry.id);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "Escape") { end(); return; }
    if (drag.current || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "i" || e.key === "I" || e.key === "1") {
      stateRef.current.selectedHandle = "i";
      loopRef.current?.kick();
      return;
    }
    if (e.key === "j" || e.key === "J" || e.key === "2") {
      stateRef.current.selectedHandle = "j";
      loopRef.current?.kick();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      applyPreset(initial);
      return;
    }
    const step = 0.25;
    let dx = 0;
    let dy = 0;
    if (e.key === "ArrowLeft") dx = -step;
    else if (e.key === "ArrowRight") dx = step;
    else if (e.key === "ArrowUp") dy = step;
    else if (e.key === "ArrowDown") dy = -step;
    else return;

    e.preventDefault();
    const h = stateRef.current.selectedHandle;
    const next = { ...stateRef.current.target };
    if (h === "i") {
      next.a = clamp(Number((next.a + dx).toFixed(2)), -4.2, 4.2);
      next.c = clamp(Number((next.c + dy).toFixed(2)), -4.2, 4.2);
    } else {
      next.b = clamp(Number((next.b + dx).toFixed(2)), -4.2, 4.2);
      next.d = clamp(Number((next.d + dy).toFixed(2)), -4.2, 4.2);
    }
    stateRef.current.target = next;
    setMat(next);
    loopRef.current?.kick();
  };

  const eig = analyzeEigen2(mat);
  let eigenSummary = "";
  if (eig.kind === "complex") {
    eigenSummary =
      lang === "en"
        ? `Complex eigenvalues: ${eig.realPart?.toFixed(2)} ± ${eig.imagPart?.toFixed(2)}i (no real eigenline)`
        : `复特征值：${eig.realPart?.toFixed(2)} ± ${eig.imagPart?.toFixed(2)}i（无实特征方向）`;
  } else if (eig.kind === "repeated-scalar") {
    eigenSummary =
      lang === "en"
        ? `Scalar scaling λ = ${eig.eigenpairs[0].value.toFixed(2)} (every nonzero vector is an eigenvector)`
        : `纯伸缩 λ = ${eig.eigenpairs[0].value.toFixed(2)}（任意非零向量均为特征向量）`;
  } else if (eig.kind === "repeated-defective") {
    eigenSummary =
      lang === "en"
        ? `Repeated λ = ${eig.eigenpairs[0].value.toFixed(2)} (only 1 real eigenline — defective)`
        : `二重特征值 λ = ${eig.eigenpairs[0].value.toFixed(2)}（仅 1 条特征方向，不可对角化）`;
  } else {
    eigenSummary =
      lang === "en"
        ? `Real eigenvalues: λ₁ = ${eig.eigenpairs[0].value.toFixed(2)}, λ₂ = ${eig.eigenpairs[1].value.toFixed(2)}`
        : `实特征值：λ₁ = ${eig.eigenpairs[0].value.toFixed(2)}，λ₂ = ${eig.eigenpairs[1].value.toFixed(2)}`;
  }

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "二维线性变换、行列式面积与特征方向",
        en: "2D Linear Transform, Determinant Area & Eigendirections",
      }}
      stageHeight={340}
      mobileStageHeight={300}
      headerControls={
        <button
          type="button"
          className={styles.btn}
          aria-pressed={showEigen}
          onClick={() => {
            const next = !showEigen;
            setShowEigen(next);
            stateRef.current.showEigen = next;
            loopRef.current?.kick();
          }}
        >
          <UiText zh="特征方向线" en="Eigenlines" />
        </button>
      }
      toolbar={
        <div className={styles.btnGroup} role="group" {...uiLabel("矩阵预设", "Matrix presets")}>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={styles.btn}
              aria-pressed={p.m.a === mat.a && p.m.b === mat.b && p.m.c === mat.c && p.m.d === mat.d}
              onClick={() => applyPreset(p.m)}
            >
              <UiText zh={p.zh} en={p.en} />
            </button>
          ))}
        </div>
      }
      probe={
        activeHandle
          ? lang === "en"
            ? `Dragging ${activeHandle === "i" ? "î'" : "ĵ'"} · ${eigenSummary}`
            : `正在拖动 ${activeHandle === "i" ? "î'" : "ĵ'"} · ${eigenSummary}`
          : eigenSummary
      }
      readout={`det(A) = ${eig.det.toFixed(2)} · ${lang === "en" ? "Area" : "面积"} = ${Math.abs(eig.det).toFixed(2)} · tr(A) = ${eig.trace.toFixed(2)}`}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={styles.canvas}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "二维线性变换交互画布，拖动基向量 î' 和 ĵ'，或按 1/2 选基向量并用方向键微调",
          "Interactive 2D linear transformation canvas; drag î' and ĵ', or press 1/2 and arrow keys",
        )}
      />
      {(["i", "j"] as const).map(key => <span key={key} className={styles.basisHandle}
        aria-hidden="true" ref={el => { handles.current[key] = el; }}
        onPointerDown={e => {
          if (drag.current || e.button !== 0) return;
          const st = stateRef.current;
          const rect = e.currentTarget.getBoundingClientRect();
          const node = e.currentTarget;
          canvasRef.current?.focus({ preventScroll: true });
          node.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, before: st.target, node,
            x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2 };
          st.selectedHandle = st.dragHandle = key;
          setActiveHandle(key);
          loopRef.current?.kick();
        }}
        onPointerMove={move} onPointerUp={e => end(e, true)}
        onPointerCancel={e => end(e)} onLostPointerCapture={e => end(e)}
      />)}
    </InteractiveFrame>
  );
}
