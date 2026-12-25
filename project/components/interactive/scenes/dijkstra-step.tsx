"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecay,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  buildDijkstraEdges,
  computeDijkstraSteps,
  DIJKSTRA_VERTICES,
  reconstructDijkstraPath,
  type DijkstraVertexId,
} from "./scene-math";
import styles from "../interactive.module.css";

// Normalized vertex coordinates matching lecture Fig. 8.2.2 (u on left, v on right)
const NODE_POS: Record<DijkstraVertexId, [number, number]> = {
  u: [0.11, 0.5],
  a: [0.37, 0.24],
  c: [0.37, 0.76],
  b: [0.65, 0.24],
  d: [0.65, 0.76],
  v: [0.89, 0.5],
};

export function DijkstraStepScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [cdWeight, setCdWeight] = useState<3 | 1>(3);
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedVertex, setSelectedVertex] = useState<DijkstraVertexId | null>(null);

  const steps = useMemo(() => computeDijkstraSteps(cdWeight), [cdWeight]);
  const safeStepIdx = clamp(stepIdx, 0, steps.length - 1);
  const currentSnap = steps[safeStepIdx];

  const stateRef = useRef({
    cdWeight: 3 as 3 | 1,
    snap: currentSnap,
    pulse: 1,
    selectedVertex: null as DijkstraVertexId | null,
    graphH: 248,
  });

  stateRef.current.cdWeight = cdWeight;
  stateRef.current.snap = currentSnap;
  stateRef.current.selectedVertex = selectedVertex;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const snap = st.snap;
      const edges = buildDijkstraEdges(st.cdWeight);
      let moving = false;
      if (expDecay(st, "pulse", 0, dt, 6, 1e-3)) moving = true;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const padX = w < 440 ? 28 : 44;
      const sFont = "600 11.5px ui-monospace, monospace";
      const hintFont = "11px system-ui, -apple-system, sans-serif";
      const sText = `S = { ${snap.settled.join(", ")} }`;
      const hintText =
        curLang === "en" ? "Click node to inspect · ←/→ step" : "点击结点查详情 · 方向键步进";

      ctx.save();
      ctx.font = sFont;
      const sTextW = ctx.measureText(sText).width;
      ctx.font = hintFont;
      const hintTextW = ctx.measureText(hintText).width;
      ctx.restore();

      const stackFooter = 16 + sTextW + 16 + hintTextW > w - 16;
      const footerH = stackFooter ? 56 : 44;
      const graphH = h - footerH;
      st.graphH = graphH;

      const posOf = (id: DijkstraVertexId): [number, number] => {
        const [nx, ny] = NODE_POS[id];
        return [padX + nx * (w - padX * 2), 20 + ny * (graphH - 30)];
      };

      const finalPath = snap.settled.includes("v")
        ? reconstructDijkstraPath(snap.prev, "v")
        : [];
      const isEdgeOnPath = (x: DijkstraVertexId, y: DijkstraVertexId) => {
        for (let i = 0; i < finalPath.length - 1; i++) {
          const p = finalPath[i];
          const q = finalPath[i + 1];
          if ((p === x && q === y) || (p === y && q === x)) return true;
        }
        return false;
      };

      // 1. Edges
      for (const e of edges) {
        const [x1, y1] = posOf(e.from);
        const [x2, y2] = posOf(e.to);
        const relaxed = snap.relaxedEdges.find(
          (r) =>
            (r.from === e.from && r.to === e.to) ||
            (r.from === e.to && r.to === e.from),
        );
        const isTreeEdge =
          snap.prev[e.to] === e.from || snap.prev[e.from] === e.to;
        const onFinal = isEdgeOnPath(e.from, e.to);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        if (onFinal) {
          ctx.strokeStyle = P.danger;
          ctx.lineWidth = 3.2;
        } else if (relaxed?.improved) {
          ctx.strokeStyle = P.accent;
          ctx.lineWidth = 2.8 + st.pulse * 1.4;
        } else if (isTreeEdge) {
          ctx.strokeStyle = P.blue;
          ctx.lineWidth = 2.1;
        } else {
          ctx.strokeStyle = P.lineStrong;
          ctx.lineWidth = 1.5;
        }
        ctx.stroke();

        // Edge weight badge
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const isCD = (e.from === "c" && e.to === "d") || (e.from === "d" && e.to === "c");
        ctx.fillStyle = P.pageSheet;
        ctx.beginPath();
        ctx.arc(mx, my, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isCD && st.cdWeight === 1 ? P.danger : P.rule;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = "700 11.5px ui-monospace, monospace";
        ctx.fillStyle = onFinal || (isCD && st.cdWeight === 1) ? P.danger : P.ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(e.weight), mx, my + 0.5);
        ctx.restore();
      }

      // 2. Vertices
      const radius = w < 440 ? 18 : 21;
      for (const id of DIJKSTRA_VERTICES) {
        const [px, py] = posOf(id);
        const isSettled = snap.settled.includes(id);
        const isCurrent = snap.current === id;
        const isSelected = st.selectedVertex === id;
        const dVal = snap.dist[id];
        const dStr = Number.isFinite(dVal) ? String(dVal) : "∞";

        ctx.save();
        // Outer halo for current / selected vertex
        if (isCurrent || isSelected) {
          ctx.beginPath();
          ctx.arc(px, py, radius + 5 + (isCurrent ? st.pulse * 3 : 0), 0, Math.PI * 2);
          ctx.strokeStyle = isCurrent ? P.accent : P.blue;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = isSettled ? P.accentSoft : P.surface;
        ctx.fill();
        ctx.strokeStyle = isCurrent ? P.danger : isSettled ? P.accent : P.lineStrong;
        ctx.lineWidth = isSettled ? 2.4 : 1.6;
        ctx.stroke();

        // Vertex name
        ctx.font = "700 13px ui-monospace, monospace";
        ctx.fillStyle = P.ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(id, px, py);

        // Distance label pill above/below node
        const labelOffset = id === "c" || id === "d" ? radius + 14 : -(radius + 13);
        ctx.font = "600 11px ui-monospace, monospace";
        ctx.fillStyle = isSettled ? P.accentInk : P.muted;
        const pred = snap.prev[id];
        const labelText = pred ? `L=${dStr}(${pred})` : `L=${dStr}`;
        ctx.fillText(labelText, px, py + labelOffset);
        ctx.restore();
      }

      // 3. Compact status strip at bottom of canvas (S set + interaction hint)
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.beginPath();
      ctx.moveTo(14, graphH + 4);
      ctx.lineTo(w - 14, graphH + 4);
      ctx.stroke();

      ctx.textBaseline = "middle";
      if (stackFooter) {
        ctx.font = sFont;
        ctx.fillStyle = P.muted;
        ctx.textAlign = "left";
        ctx.fillText(sText, 16, graphH + 21);

        ctx.font = hintFont;
        ctx.fillStyle = P.faint;
        ctx.fillText(hintText, 16, graphH + 40);
      } else {
        ctx.font = sFont;
        ctx.fillStyle = P.muted;
        ctx.textAlign = "left";
        ctx.fillText(sText, 16, graphH + 24);

        ctx.textAlign = "right";
        ctx.fillStyle = P.faint;
        ctx.font = hintFont;
        ctx.fillText(hintText, w - 16, graphH + 24);
      }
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

  const goStep = (next: number) => {
    const clamped = clamp(next, 0, steps.length - 1);
    setStepIdx(clamped);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const toggleCdWeight = () => {
    const next: 3 | 1 = cdWeight === 3 ? 1 : 3;
    setCdWeight(next);
    setStepIdx(0);
    stateRef.current.pulse = 1;
    loopRef.current?.kick();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const padX = rect.width < 440 ? 28 : 44;
    const graphH = stateRef.current.graphH;

    let hit: DijkstraVertexId | null = null;
    for (const id of DIJKSTRA_VERTICES) {
      const [nx, ny] = NODE_POS[id];
      const cx = padX + nx * (rect.width - padX * 2);
      const cy = 20 + ny * (graphH - 30);
      if (Math.hypot(px - cx, py - cy) <= 26) {
        hit = id;
        break;
      }
    }
    setSelectedVertex(hit);
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      goStep(safeStepIdx + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goStep(safeStepIdx - 1);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      goStep(0);
    }
  };

  const inspectedText = (() => {
    if (!selectedVertex) return lang === "en" ? currentSnap.noteEn : currentSnap.noteZh;
    const d = currentSnap.dist[selectedVertex];
    const settled = currentSnap.settled.includes(selectedVertex);
    const path = Number.isFinite(d)
      ? reconstructDijkstraPath(currentSnap.prev, selectedVertex).join(" → ")
      : "—";
    return lang === "en"
      ? `Node ${selectedVertex}: L = ${Number.isFinite(d) ? d : "+∞"} (${settled ? "permanent in S" : "tentative"}), path ${path}`
      : `结点 ${selectedVertex}：标号 L = ${Number.isFinite(d) ? d : "+∞"}（${settled ? "永久标号 ∈ S" : "临时标号"}），当前路径 ${path}`;
  })();

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "Dijkstra 最短路径六步松弛演示",
        en: "Dijkstra Shortest Path Step-by-Step Relaxation",
      }}
      stageHeight={300}
      mobileStageHeight={270}
      headerControls={
        <div className={styles.btnGroup}>
          <button
            type="button"
            className={styles.btn}
            disabled={safeStepIdx <= 0}
            onClick={() => goStep(safeStepIdx - 1)}
          >
            <UiText zh="← 上一步" en="← Prev" />
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={safeStepIdx >= steps.length - 1}
            onClick={() => goStep(safeStepIdx + 1)}
          >
            <UiText zh="下一步 →" en="Next →" />
          </button>
          <button type="button" className={styles.btn} onClick={() => goStep(0)}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      toolbar={
        <div className={styles.btnGroup}>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={cdWeight === 3}
            onClick={() => {
              if (cdWeight !== 3) toggleCdWeight();
            }}
          >
            <UiText zh="原图权值 c–d = 3" en="Original c–d = 3" />
          </button>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={cdWeight === 1}
            onClick={() => {
              if (cdWeight !== 1) toggleCdWeight();
            }}
          >
            <UiText zh="若按误印 c–d = 1" en="If misprint c–d = 1" />
          </button>
        </div>
      }
      probe={inspectedText}
      readout={
        lang === "en"
          ? `Step ${safeStepIdx + 1}/${steps.length} · L(v)=${Number.isFinite(currentSnap.dist.v) ? currentSnap.dist.v : "∞"}`
          : `第 ${safeStepIdx + 1}/${steps.length} 步 · L(v)=${Number.isFinite(currentSnap.dist.v) ? currentSnap.dist.v : "∞"}`
      }
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasClickable} ${styles.canvasPanY}`}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "Dijkstra 最短路径分步交互图，左右方向键推进或回退，点击顶点查看标号",
          "Interactive Dijkstra step-by-step graph; arrow keys step forward/back, click nodes to inspect",
        )}
      />
    </InteractiveFrame>
  );
}
