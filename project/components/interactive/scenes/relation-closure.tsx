"use client";

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  closurePresetsFor,
  closureTrace,
  edgeText,
  getClosurePreset,
  transitiveClosureMatrix,
  type ClosureEdge,
  type ClosureStep,
  type ClosureTrace,
} from "./relation-closure-model";
import styles from "./visual-discrete.module.css";

const TITLE = {
  zh: "传递闭包：关系图与关系矩阵同步",
  en: "Transitive closure: graph and matrix in sync",
};

const PRESET_LABELS: Record<string, { zh: string; en: string }> = {
  "textbook-4-5": { zh: "4.5 主例", en: "Example 4.5" },
  "cycle-4-5": { zh: "三元环 a→b→c→a", en: "3-cycle a→b→c→a" },
  "matrix-4-5-1": { zh: "4.5.1 矩阵例", en: "Matrix example 4.5.1" },
};

type Point = { x: number; y: number };

const VIEW_WIDTH = 260;
const VIEW_HEIGHT = 240;
const NODE_RADIUS = 22;
const NODE_POSITIONS: readonly Point[] = [
  { x: 130, y: 62 },
  { x: 58, y: 172 },
  { x: 202, y: 172 },
];

function normalize(dx: number, dy: number): Point {
  const length = Math.hypot(dx, dy) || 1;
  return { x: dx / length, y: dy / length };
}

function arrowPoints(tip: Point, from: Point, size = 8, half = 4.2): string {
  const direction = normalize(tip.x - from.x, tip.y - from.y);
  const base = { x: tip.x - direction.x * size, y: tip.y - direction.y * size };
  const left = { x: base.x - direction.y * half, y: base.y + direction.x * half };
  const right = { x: base.x + direction.y * half, y: base.y - direction.x * half };
  return `${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`;
}

function edgePath(from: number, to: number): { path: string; arrow: string } {
  const a = NODE_POSITIONS[from];
  const b = NODE_POSITIONS[to];
  if (from === to) {
    const centroid = {
      x: NODE_POSITIONS.reduce((sum, point) => sum + point.x, 0) / NODE_POSITIONS.length,
      y: NODE_POSITIONS.reduce((sum, point) => sum + point.y, 0) / NODE_POSITIONS.length,
    };
    const outward = normalize(a.x - centroid.x, a.y - centroid.y);
    const baseAngle = Math.atan2(outward.y, outward.x);
    const spread = 0.72;
    const start = {
      x: a.x + NODE_RADIUS * Math.cos(baseAngle - spread),
      y: a.y + NODE_RADIUS * Math.sin(baseAngle - spread),
    };
    const end = {
      x: a.x + NODE_RADIUS * Math.cos(baseAngle + spread),
      y: a.y + NODE_RADIUS * Math.sin(baseAngle + spread),
    };
    const reach = NODE_RADIUS + 28;
    const c1 = {
      x: a.x + reach * Math.cos(baseAngle - 0.45),
      y: a.y + reach * Math.sin(baseAngle - 0.45),
    };
    const c2 = {
      x: a.x + reach * Math.cos(baseAngle + 0.45),
      y: a.y + reach * Math.sin(baseAngle + 0.45),
    };
    return {
      path: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
      arrow: arrowPoints(end, c2),
    };
  }
  const direction = normalize(b.x - a.x, b.y - a.y);
  const left = { x: -direction.y, y: direction.x };
  const start = { x: a.x + direction.x * NODE_RADIUS, y: a.y + direction.y * NODE_RADIUS };
  const end = {
    x: b.x - direction.x * (NODE_RADIUS + 1),
    y: b.y - direction.y * (NODE_RADIUS + 1),
  };
  const bend = 11;
  const control = {
    x: (start.x + end.x) / 2 + left.x * bend * 2,
    y: (start.y + end.y) / 2 + left.y * bend * 2,
  };
  return {
    path: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${control.x.toFixed(1)} ${control.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
    arrow: arrowPoints(end, control),
  };
}

export function RelationClosureScene({ sceneId, sceneContext, onFirstFrame }: SceneComponentProps) {
  const lang = useUiLang();
  const en = lang === "en";
  const t = (zh: string, enText: string) => (en ? enText : zh);
  const group = useMemo(() => closurePresetsFor(sceneContext), [sceneContext?.book, sceneContext?.chapter]);
  const [presetId, setPresetId] = useState(group.defaultId);
  const [stepIndex, setStepIndex] = useState(0);
  const [recheck, setRecheck] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);

  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const trace: ClosureTrace = useMemo(() => closureTrace(getClosurePreset(presetId)), [presetId]);
  const nodes = trace.preset.nodes;
  const lastIndex = trace.steps.length - 1;
  const safeIndex = Math.min(Math.max(stepIndex, 0), lastIndex);

  // "Previous" or "Next" may become disabled at a boundary; keep keyboard focus inside the scene.
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const root = rootRef.current;
    if (!root) return;
    const active = document.activeElement as HTMLElement | null;
    const usable = active && active !== document.body && root.contains(active) &&
      !(active as HTMLButtonElement).disabled;
    if (usable) return;
    root.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }, [safeIndex, presetId]);
  const step: ClosureStep = trace.steps[safeIndex];
  const originalCount = step.edges.filter(edge => edge.kind === "original").length;
  const derivedCount = step.edges.length - originalCount;
  const newKeys = new Set(step.newEdges.map(edge => `${edge.from}-${edge.to}`));
  const isNew = (edge: ClosureEdge) => newKeys.has(`${edge.from}-${edge.to}`);
  const orderedEdges = [...step.edges].sort((left, right) => {
    const rank = (edge: ClosureEdge) => (isNew(edge) ? 2 : edge.kind === "derived" ? 1 : 0);
    return rank(left) - rank(right);
  });

  const pickPreset = (id: string) => {
    setPresetId(id);
    setStepIndex(0);
    setRecheck(null);
  };
  const goTo = (index: number) => {
    pendingFocus.current = true;
    setStepIndex(Math.min(Math.max(index, 0), lastIndex));
    setRecheck(null);
  };
  const reset = () => {
    pendingFocus.current = true;
    setPresetId(group.defaultId);
    setStepIndex(0);
    setRecheck(null);
  };
  const handleRecheck = () => {
    const closed = transitiveClosureMatrix(step.matrix);
    let added = 0;
    for (let i = 0; i < closed.length; i++) {
      for (let j = 0; j < closed[i].length; j++) {
        if (closed[i][j] && !step.matrix[i][j]) added += 1;
      }
    }
    setRecheck(added);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (key === "r" || key === "R") {
      event.preventDefault();
      reset();
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      goTo(safeIndex - 1);
    } else if (key === "ArrowRight") {
      event.preventDefault();
      goTo(safeIndex + 1);
    } else if (key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (key === "End") {
      event.preventDefault();
      goTo(lastIndex);
    }
  };

  const edgeList = (edges: readonly ClosureEdge[]) => edges.map(edge => edgeText(edge, nodes)).join(" ");
  const stepTitle = step.round === 0
    ? t("原关系 R（第 0 轮）", "Original R (round 0)")
    : step.fixed
      ? t(`第 ${step.round} 轮：无新增，停止`, `Round ${step.round}: no new edges, stop`)
      : t(`第 ${step.round} 轮复合后`, `After round ${step.round}`);
  const matrixTitle = step.round === 0
    ? t("原关系矩阵 M_R", "Original matrix M_R")
    : step.fixed
      ? t(`传递闭包矩阵（第 ${step.round} 轮不变）`, `Closure matrix (unchanged in round ${step.round})`)
      : t(`第 ${step.round} 轮后的关系矩阵`, `Matrix after round ${step.round}`);

  const headline = step.round === 0
    ? t(
        `原关系 R 共 ${step.edges.length} 条边，全部是原边。`,
        `The original relation R has ${step.edges.length} edges, all original.`,
      )
    : step.fixed
      ? t(
          `第 ${step.round} 轮复合没有新边 → 已得到传递闭包 t(R)，共 ${step.edges.length} 条边。`,
          `Round ${step.round} composition adds no new edges → t(R) is reached with ${step.edges.length} edges.`,
        )
      : t(
          `第 ${step.round} 轮复合：新增 ${step.newEdges.length} 条推得的边。`,
          `Round ${step.round} composition: ${step.newEdges.length} derived edge${step.newEdges.length === 1 ? "" : "s"} added.`,
        );
  const witnessLines = step.newEdges.map(edge => {
    const via = edge.via ?? 0;
    const chain = `${nodes[edge.from]}→${nodes[via]}→${nodes[edge.to]}`;
    return t(
      `推得 ${edgeText(edge, nodes)}：由 ${edgeText({ from: edge.from, to: via, kind: "derived", round: 0 }, nodes)} 与 ${edgeText({ from: via, to: edge.to, kind: "derived", round: 0 }, nodes)} 接出（${chain}）。`,
      `${edgeText(edge, nodes)}: chained from ${edgeText({ from: edge.from, to: via, kind: "derived", round: 0 }, nodes)} and ${edgeText({ from: via, to: edge.to, kind: "derived", round: 0 }, nodes)} (${chain}).`,
    );
  });
  const balanceLine = t(
    `当前共 ${step.edges.length} 条边：原边 ${originalCount} 条（实线、实框），推得的边 ${derivedCount} 条（虚线、虚框）。`,
    `Now ${step.edges.length} edges: ${originalCount} original (solid lines and frames) and ${derivedCount} derived (dashed lines and frames).`,
  );
  const idempotentLine = step.fixed
    ? t(
        `幂等检查：对 t(R) 再取一次传递闭包，仍为 ${step.edges.length} 条，无新增 → t(t(R)) = t(R)。`,
        `Idempotence check: closing t(R) again still gives ${step.edges.length} edges and adds none → t(t(R)) = t(R).`,
      )
    : step.idempotent
      ? t(
          "当前关系已经传递：再取一次闭包不会新增边。",
          "The current relation is already transitive: re-taking the closure adds nothing.",
        )
      : null;
  const graphLabel = t(
    `关系图：A={${nodes.join(",")}}，原边 ${originalCount} 条，推得的边 ${derivedCount} 条${step.newEdges.length ? `，本轮新增 ${step.newEdges.length} 条` : ""}`,
    `Relation graph on A={${nodes.join(",")}}: ${originalCount} original edges, ${derivedCount} derived${step.newEdges.length ? `, ${step.newEdges.length} new this round` : ""}`,
  );
  const missingLoopNotes = step.fixed
    ? nodes.flatMap((node, index) => {
        if (step.matrix[index][index] === 1) return [];
        const noIncoming = step.matrix.every(row => row[index] === 0);
        return [
          t(
            `不补 (${node},${node})：${noIncoming ? `没有任何边指向 ${node}（第 ${index + 1} 列全为 0）` : "没有从它出发又回到它的非零长度通路"}。`,
            `(${node},${node}) stays out: ${noIncoming ? `no edge enters ${node} (column ${index + 1} is all zeros)` : "no positive-length path loops back to it"}.`,
          ),
        ];
      })
    : [];

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={TITLE}
      inline
      stageHeight="auto"
      announcement={headline}
      toolbar={
        <div
          className={styles.group}
          role="group"
          aria-label={t("选择关系", "Choose a relation")}
          onKeyDown={handleKeyDown}
        >
          {group.presets.map(item => (
            <button
              key={item.id}
              type="button"
              className={styles.btn}
              aria-pressed={item.id === presetId}
              onClick={() => pickPreset(item.id)}
            >
              {PRESET_LABELS[item.id]?.[lang] ?? item.id}
            </button>
          ))}
        </div>
      }
    >
      <div className={styles.root} ref={rootRef} onKeyDown={handleKeyDown}>
        <div className={styles.bar}>
          <div className={styles.group}>
            <button type="button" className={styles.btn} onClick={() => goTo(safeIndex - 1)} disabled={safeIndex === 0}>
              {t("上一步", "Previous")}
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={() => goTo(safeIndex + 1)}
              disabled={safeIndex === lastIndex}
            >
              {t("下一步：复合一轮", "Next: compose once")}
            </button>
            <button type="button" className={styles.btn} onClick={reset}>
              {t("重置", "Reset")}
            </button>
          </div>
          <p className={styles.stepLabel}>{stepTitle}</p>
        </div>

        <div className={`${styles.board} ${styles.boardWide}`} data-board="true">
          <div className={styles.panel}>
            <div className={styles.panelTitle}>{t("关系图", "Relation graph")}</div>
            <svg viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} role="img" aria-label={graphLabel}>
              {orderedEdges.map(edge => {
                const geometry = edgePath(edge.from, edge.to);
                const fresh = isNew(edge);
                const edgeClass = [
                  styles.graphEdge,
                  edge.kind === "original" ? styles.edgeOriginal : styles.edgeDerived,
                  fresh ? styles.edgeNew : "",
                ].filter(Boolean).join(" ");
                return (
                  <g key={`${edge.from}-${edge.to}`} data-edge={edgeText(edge, nodes)} data-kind={edge.kind} data-new={fresh || undefined}>
                    <path className={edgeClass} d={geometry.path} />
                    <polygon className={edge.kind === "original" ? styles.headOriginal : styles.headDerived} points={geometry.arrow} />
                  </g>
                );
              })}
              {NODE_POSITIONS.map((position, index) => (
                <g key={nodes[index]}>
                  <circle className={styles.graphNode} cx={position.x} cy={position.y} r={NODE_RADIUS} />
                  <text className={styles.graphNodeText} x={position.x} y={position.y}>{nodes[index]}</text>
                </g>
              ))}
            </svg>
            <div className={styles.legend}>
              <span className={styles.legendItem}>
                <span className={styles.swatch} aria-hidden="true" />
                {t("原边", "Original")}
              </span>
              <span className={styles.legendItem}>
                <span className={`${styles.swatch} ${styles.swatchDerived}`} aria-hidden="true" />
                {t("推得的边", "Derived")}
              </span>
              <span className={styles.legendItem}>
                <span className={`${styles.swatch} ${styles.swatchNew}`} aria-hidden="true" />
                {t("本轮新增", "New this round")}
              </span>
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelTitle}>{matrixTitle}</div>
            <table
              className={`${styles.table} ${styles.matrixTable}`}
              data-matrix="true"
              aria-label={t(
                "关系矩阵：行是起点，列是终点，1 表示有序对在关系中",
                "Relation matrix: rows are starts, columns are ends, 1 means the ordered pair is present",
              )}
            >
              <thead>
                <tr>
                  <th className={styles.corner} scope="col" aria-hidden="true"></th>
                  {nodes.map(node => (
                    <th key={node} scope="col">{node}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {step.matrix.map((line, rowIndex) => (
                  <tr key={nodes[rowIndex]}>
                    <th scope="row">{nodes[rowIndex]}</th>
                    {line.map((value, columnIndex) => {
                      if (!value) {
                        return <td key={columnIndex} className={styles.cellZero}>0</td>;
                      }
                      const original = step.originalMatrix[rowIndex][columnIndex] === 1;
                      const fresh = newKeys.has(`${rowIndex}-${columnIndex}`);
                      const cellClass = [
                        original ? styles.cellOrig : styles.cellDerived,
                        fresh ? styles.cellNew : "",
                      ].filter(Boolean).join(" ");
                      return (
                        <td
                          key={columnIndex}
                          className={cellClass}
                          data-kind={original ? "original" : "derived"}
                          data-new={fresh || undefined}
                        >
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={styles.legend}>
              <span className={styles.legendItem}>
                <span className={styles.swatch} aria-hidden="true" />
                {t("实框：原边", "Solid frame: original")}
              </span>
              <span className={styles.legendItem}>
                <span className={`${styles.swatch} ${styles.swatchDerived}`} aria-hidden="true" />
                {t("虚框：推得", "Dashed frame: derived")}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.readout} data-readout="true">
          <p className={`${styles.line} ${styles.verdict} ${step.newEdges.length ? styles.okText : ""}`}>{headline}</p>
          {witnessLines.map((line, index) => (
            <p key={index} className={`${styles.line} ${styles.okText}`}>{line}</p>
          ))}
          {missingLoopNotes.map((line, index) => (
            <p key={`loop-${index}`} className={`${styles.line} ${styles.mutedText}`}>{line}</p>
          ))}
          {step.round === 0 && (
            <p className={`${styles.line} ${styles.mutedText}`}>
              {t(
                `原边：${edgeList(step.edges)}。`,
                `Original edges: ${edgeList(step.edges)}.`,
              )}
            </p>
          )}
          <p className={`${styles.line} ${styles.mutedText}`}>{balanceLine}</p>
          {idempotentLine && (
            <p className={`${styles.line} ${styles.okText}`}>{idempotentLine}</p>
          )}
        </div>

        <div className={`${styles.bar} ${styles.recheck}`}>
          <button type="button" className={styles.btn} onClick={handleRecheck}>
            {t("再取一次闭包，检查幂等", "Re-take the closure (check idempotence)")}
          </button>
          {recheck !== null && (
            <p className={`${styles.line} ${recheck === 0 ? styles.okText : styles.amberText}`}>
              {recheck === 0
                ? t(
                    `再取一次闭包：新增 0 条 → t(t(R)) = t(R)，幂等。`,
                    "Closure taken again: 0 new edges → t(t(R)) = t(R), idempotent.",
                  )
                : t(
                    `再取一次闭包还需补 ${recheck} 条边：当前关系还不传递，继续点「下一步」。`,
                    `Taking the closure again would still add ${recheck} edge${recheck === 1 ? "" : "s"}: this relation is not transitive yet; keep stepping with Next.`,
                  )}
            </p>
          )}
        </div>
      </div>
    </InteractiveFrame>
  );
}
