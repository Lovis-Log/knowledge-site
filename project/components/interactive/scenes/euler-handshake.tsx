"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import { clamp } from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import styles from "../interactive.module.css";

const V_COUNT = 6;
const V_LABELS = ["v₁", "v₂", "v₃", "v₄", "v₅", "v₆"] as const;

const C = {
  blue: "color-mix(in srgb, var(--ink) 25%, #2480c0)",
  green: "color-mix(in srgb, var(--ink) 25%, #2a9d6f)",
  amber: "color-mix(in srgb, var(--ink) 25%, #d4772e)",
  danger: "color-mix(in srgb, var(--ink) 25%, #c9483a)",
};

type Edge = [number, number];

interface GraphPreset {
  id: string;
  zh: string;
  en: string;
  edges: readonly Edge[];
}

const PRESETS: readonly GraphPreset[] = [
  {
    id: "circuit",
    zh: "欧拉回路（全偶度）",
    en: "Euler circuit (all even)",
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  },
  {
    id: "trail",
    zh: "欧拉通路（2 奇度）",
    en: "Euler trail (2 odd)",
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [0, 3],
    ],
  },
  {
    id: "konigsberg",
    zh: "柯尼斯堡简化（4 奇度）",
    en: "Königsberg-style (4 odd)",
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [5, 0],
      [5, 2],
      [1, 4],
    ],
  },
  {
    id: "k4",
    zh: "K₄ 完全图",
    en: "Complete graph K₄",
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ],
  },
  {
    id: "clear",
    zh: "清空边",
    en: "Clear edges",
    edges: [],
  },
];

function edgeKey(u: number, v: number): string {
  return u < v ? `${u}-${v}` : `${v}-${u}`;
}

function normalizeEdges(list: readonly Edge[]): Edge[] {
  const map = new Map<string, Edge>();
  for (const [u0, v0] of list) {
    if (u0 === v0) continue;
    const u = Math.min(u0, v0);
    const v = Math.max(u0, v0);
    if (u < 0 || v >= V_COUNT) continue;
    map.set(`${u}-${v}`, [u, v]);
  }
  return [...map.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

interface TrailEdge {
  from: number;
  to: number;
}

interface Trail {
  edges: TrailEdge[];
  vertices: number[];
}

type VerdictKind = "empty" | "disconnected" | "odd" | "trail" | "circuit";

interface GraphAnalysis {
  degrees: number[];
  odd: number[];
  connected: boolean;
  trail: Trail | null;
  verdict: VerdictKind;
}

function buildEulerTrail(
  edges: readonly Edge[],
  degrees: number[],
  odd: number[],
): Trail | null {
  if (edges.length === 0) return null;
  const adj: Array<Array<{ to: number; idx: number }>> = Array.from(
    { length: V_COUNT },
    () => [],
  );
  edges.forEach(([u, v], idx) => {
    adj[u].push({ to: v, idx });
    adj[v].push({ to: u, idx });
  });
  for (let i = 0; i < V_COUNT; i++) {
    adj[i].sort((a, b) => a.to - b.to || a.idx - b.idx);
  }

  const start = odd.length === 2 ? odd[0] : degrees.findIndex((d) => d > 0);
  if (start < 0) return null;

  const used = new Array<boolean>(edges.length).fill(false);
  const ptr = new Array<number>(V_COUNT).fill(0);
  const vStack: number[] = [start];
  const eStack: TrailEdge[] = [];
  const revEdges: TrailEdge[] = [];
  let guard = 0;

  while (vStack.length > 0 && guard < 10000) {
    guard++;
    const u = vStack[vStack.length - 1];
    let advanced = false;
    while (ptr[u] < adj[u].length) {
      const cand = adj[u][ptr[u]++];
      if (used[cand.idx]) continue;
      used[cand.idx] = true;
      vStack.push(cand.to);
      eStack.push({ from: u, to: cand.to });
      advanced = true;
      break;
    }
    if (!advanced) {
      vStack.pop();
      if (eStack.length > 0) revEdges.push(eStack.pop()!);
    }
  }

  if (revEdges.length !== edges.length) return null;
  const ordered = revEdges.reverse();
  for (let i = 1; i < ordered.length; i++) {
    if (ordered[i].from !== ordered[i - 1].to) return null;
  }
  return {
    edges: ordered,
    vertices: [ordered[0].from, ...ordered.map((e) => e.to)],
  };
}

function analyzeGraph(edges: readonly Edge[]): GraphAnalysis {
  const degrees = new Array<number>(V_COUNT).fill(0);
  for (const [u, v] of edges) {
    degrees[u]++;
    degrees[v]++;
  }
  const odd: number[] = [];
  const nonIsolated: number[] = [];
  for (let i = 0; i < V_COUNT; i++) {
    if (degrees[i] % 2 === 1) odd.push(i);
    if (degrees[i] > 0) nonIsolated.push(i);
  }

  let connected = true;
  if (nonIsolated.length > 0) {
    const adj: number[][] = Array.from({ length: V_COUNT }, () => []);
    for (const [u, v] of edges) {
      adj[u].push(v);
      adj[v].push(u);
    }
    const seen = new Set<number>([nonIsolated[0]]);
    const stack = [nonIsolated[0]];
    while (stack.length > 0) {
      const u = stack.pop()!;
      for (const v of adj[u]) {
        if (!seen.has(v)) {
          seen.add(v);
          stack.push(v);
        }
      }
    }
    connected = nonIsolated.every((i) => seen.has(i));
  }

  if (edges.length === 0) {
    return { degrees, odd, connected: true, trail: null, verdict: "empty" };
  }
  if (!connected) {
    return { degrees, odd, connected: false, trail: null, verdict: "disconnected" };
  }
  if (odd.length !== 0 && odd.length !== 2) {
    return { degrees, odd, connected: true, trail: null, verdict: "odd" };
  }
  const trail = buildEulerTrail(edges, degrees, odd);
  if (!trail) {
    return { degrees, odd, connected: true, trail: null, verdict: "odd" };
  }
  return {
    degrees,
    odd,
    connected: true,
    trail,
    verdict: odd.length === 2 ? "trail" : "circuit",
  };
}

function useStageSize(fallbackW: number, fallbackH: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: fallbackW, h: fallbackH });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function EulerHandshakeScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const [wrapRef, size] = useStageSize(620, 350);

  const [edges, setEdges] = useState<Edge[]>(() => normalizeEdges(PRESETS[0].edges));
  const [presetId, setPresetId] = useState<string | null>(PRESETS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [hoverEdge, setHoverEdge] = useState<string | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const analysis = useMemo(() => analyzeGraph(edges), [edges]);
  const trail = analysis.trail;
  const totalSteps = trail ? trail.edges.length : 0;
  const safeStep = clamp(stepIdx, 0, totalSteps);
  const sumDeg = edges.length * 2;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (!playing || !trail) return;
    if (reducedMotion) {
      setStepIdx(trail.edges.length);
      setPlaying(false);
      return;
    }
    if (stepIdx >= trail.edges.length) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(trail.edges.length, prev + 1));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [playing, stepIdx, trail, reducedMotion]);

  const resetPlayback = () => {
    setStepIdx(0);
    setPlaying(false);
  };

  const applyPreset = (preset: GraphPreset) => {
    setEdges(normalizeEdges(preset.edges));
    setPresetId(preset.id);
    setSelected(null);
    setHoverEdge(null);
    resetPlayback();
  };

  const handleVertexClick = (index: number) => {
    if (selected === null) {
      setSelected(index);
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    const key = edgeKey(selected, index);
    const exists = edges.some(([u, v]) => edgeKey(u, v) === key);
    const next = exists
      ? edges.filter(([u, v]) => edgeKey(u, v) !== key)
      : normalizeEdges([...edges, [selected, index] as Edge]);
    setEdges(next);
    setPresetId(null);
    setSelected(null);
    resetPlayback();
  };

  const handleEdgeRemove = (key: string) => {
    if (!edges.some(([u, v]) => edgeKey(u, v) === key)) return;
    setEdges(edges.filter(([u, v]) => edgeKey(u, v) !== key));
    setPresetId(null);
    setSelected(null);
    setHoverEdge(null);
    resetPlayback();
  };

  const goStep = (next: number) => {
    setPlaying(false);
    setStepIdx(clamp(next, 0, totalSteps));
  };

  const togglePlay = () => {
    if (!trail || totalSteps === 0) return;
    if (reducedMotion) {
      setPlaying(false);
      setStepIdx(totalSteps);
      return;
    }
    if (!playing && safeStep >= totalSteps) setStepIdx(0);
    setPlaying(!playing);
  };

  const resetStep = () => {
    setPlaying(false);
    setStepIdx(0);
  };

  const { w, h } = size;
  const compact = w < 520;
  const topPad = compact ? 54 : 34;
  const bottomPad = 8;
  const cx = w / 2;
  const cy = topPad + (h - topPad - bottomPad) / 2;
  const rv = compact ? 16 : 18;
  const badgeOffset = 25;
  const R = Math.max(
    54,
    Math.min(
      w / 2 - badgeOffset - 20,
      cy - topPad - badgeOffset - 11,
      h - bottomPad - cy - badgeOffset - 11,
    ),
  );

  const vertexPos = (index: number): [number, number] => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / V_COUNT;
    return [cx + R * Math.cos(angle), cy + R * Math.sin(angle)];
  };

  const visibleEdges = new Map<string, { step: number; from: number; to: number }>();
  if (trail) {
    for (let i = 0; i < safeStep; i++) {
      const e = trail.edges[i];
      visibleEdges.set(edgeKey(e.from, e.to), {
        step: i + 1,
        from: e.from,
        to: e.to,
      });
    }
  }

  let verdictZh = "";
  let verdictEn = "";
  switch (analysis.verdict) {
    case "empty":
      verdictZh = "空图（无边可走）";
      verdictEn = "Empty graph (no edges)";
      break;
    case "disconnected":
      verdictZh = "非欧拉图（非连通）";
      verdictEn = "Not Eulerian (disconnected)";
      break;
    case "odd":
      verdictZh = `非欧拉图（${analysis.odd.length} 个奇度顶点）`;
      verdictEn = `Not Eulerian (${analysis.odd.length} odd vertices)`;
      break;
    case "trail":
      verdictZh = "半欧拉图（存在欧拉通路）";
      verdictEn = "Semi-Eulerian (open Euler trail)";
      break;
    case "circuit":
      verdictZh = "欧拉图（存在欧拉回路）";
      verdictEn = "Eulerian (Euler circuit)";
      break;
  }

  const pathLabels =
    trail && safeStep > 0
      ? trail.vertices
          .slice(0, safeStep + 1)
          .map((i) => V_LABELS[i])
          .join(" → ")
      : "";

  let probeText = lang === "en" ? verdictEn : verdictZh;
  if (analysis.verdict === "empty") {
    probeText += lang === "en" ? " — tap two vertices to add edges." : " — 点击两个顶点连边。";
  } else if (analysis.verdict === "disconnected") {
    probeText +=
      lang === "en"
        ? " — non-isolated vertices are not connected."
        : " — 非孤立顶点不连通，无法一笔画。";
  } else if (analysis.verdict === "odd") {
    const oddNames = analysis.odd.map((i) => V_LABELS[i]).join(lang === "en" ? ", " : "、");
    probeText += lang === "en" ? ` — odd: ${oddNames}.` : ` — 奇度顶点：${oddNames}。`;
  } else if (trail) {
    if (safeStep === 0) {
      probeText +=
        lang === "en"
          ? ` · ${totalSteps} edges can be drawn in one stroke. Press Next or Play.`
          : ` · 共 ${totalSteps} 条边可一笔画，点「下一步」或播放。`;
    } else {
      probeText +=
        lang === "en"
          ? ` · Step ${safeStep}/${totalSteps}: ${pathLabels}`
          : ` · 第 ${safeStep}/${totalSteps} 步：${pathLabels}`;
    }
  }

  const readoutText =
    lang === "en"
      ? `e = ${edges.length} · Σd(v) = ${sumDeg} = 2e · odd = ${analysis.odd.length}`
      : `e = ${edges.length} · Σd(v) = ${sumDeg} = 2e · 奇度顶点 = ${analysis.odd.length}`;

  const ariaDesc =
    lang === "en"
      ? `Graph on six vertices with ${edges.length} edges, degree sum ${sumDeg}, ${analysis.odd.length} odd-degree vertices; ${verdictEn}.`
      : `六个顶点的无向图，共 ${edges.length} 条边，度数和 ${sumDeg}，${analysis.odd.length} 个奇度顶点；${verdictZh}。`;

  const hintText =
    lang === "en" ? "Tap 2 vertices to toggle · tap edge to remove" : "点两顶点连边/删边 · 点边删除";

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "握手定理与欧拉回路交互实验",
        en: "Handshaking Lemma & Eulerian Trail Lab",
      }}
      stageHeight={350}
      mobileStageHeight={340}
      headerControls={
        <div className={styles.btnGroup}>
          <button
            type="button"
            className={styles.btn}
            disabled={!trail || safeStep <= 0}
            onClick={() => goStep(safeStep - 1)}
          >
            <UiText zh="← 上一步" en="← Prev" />
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={!trail || safeStep >= totalSteps}
            onClick={() => goStep(safeStep + 1)}
          >
            <UiText zh="下一步 →" en="Next →" />
          </button>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={playing}
            disabled={!trail || totalSteps === 0}
            onClick={togglePlay}
          >
            {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放" en="Play" />}
          </button>
          <button type="button" className={styles.btn} onClick={resetStep}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      toolbar={
        <div className={styles.btnGroup} role="group" {...uiLabel("图的预设", "Graph presets")}>
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={styles.btn}
              aria-pressed={presetId === preset.id}
              onClick={() => applyPreset(preset)}
            >
              <UiText zh={preset.zh} en={preset.en} />
            </button>
          ))}
        </div>
      }
      probe={probeText}
      readout={readoutText}
    >
      <div ref={wrapRef} style={{ width: "100%", height: "100%" }}>
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={ariaDesc}
          style={{ display: "block", fontFamily: "var(--sans)", touchAction: "manipulation" }}
        >
          <rect x={0} y={0} width={w} height={h} fill="var(--page-sheet)" />

          {/* Legend & interaction hint */}
          {compact ? (
            <g>
              <circle
                cx={15}
                cy={11}
                r={4}
                fill="var(--page-sheet)"
                stroke={C.green}
                strokeWidth={2.2}
              />
              <text x={24} y={15} fontSize={10.5} fontWeight={600} fill="var(--muted)">
                {lang === "en" ? "even d" : "偶度顶点"}
              </text>
              <circle
                cx={108}
                cy={11}
                r={4}
                fill="color-mix(in srgb, #d4772e 16%, var(--surface))"
                stroke={C.amber}
                strokeWidth={2.4}
              />
              <text x={117} y={15} fontSize={10.5} fontWeight={600} fill="var(--muted)">
                {lang === "en" ? "odd d" : "奇度顶点"}
              </text>
              <text x={12} y={36} fontSize={10.5} fill="var(--faint)">
                {hintText}
              </text>
            </g>
          ) : (
            <g>
              <circle
                cx={15}
                cy={14}
                r={4}
                fill="var(--page-sheet)"
                stroke={C.green}
                strokeWidth={2.2}
              />
              <text x={24} y={18} fontSize={10.5} fontWeight={600} fill="var(--muted)">
                {lang === "en" ? "even degree" : "偶度顶点"}
              </text>
              <circle
                cx={122}
                cy={14}
                r={4}
                fill="color-mix(in srgb, #d4772e 16%, var(--surface))"
                stroke={C.amber}
                strokeWidth={2.4}
              />
              <text x={131} y={18} fontSize={10.5} fontWeight={600} fill="var(--muted)">
                {lang === "en" ? "odd degree" : "奇度顶点"}
              </text>
              <text x={w - 12} y={18} textAnchor="end" fontSize={10.5} fill="var(--faint)">
                {hintText}
              </text>
            </g>
          )}

          {/* Graph edges with active Euler trail highlights */}
          {edges.map(([u, v]) => {
            const key = edgeKey(u, v);
            const [x1, y1] = vertexPos(u);
            const [x2, y2] = vertexPos(v);
            const active = visibleEdges.get(key);
            const hovered = hoverEdge === key;
            const isCurrent = active ? active.step === safeStep : false;

            let color: string = "var(--line-strong)";
            let width = 1.7;
            if (active) {
              color = isCurrent ? C.blue : "var(--accent)";
              width = isCurrent ? 3.6 : 3.1;
            } else if (hovered) {
              color = C.danger;
              width = 2.4;
            }

            let arrowPoints: string | null = null;
            let badge: [number, number] | null = null;
            if (active) {
              const from = vertexPos(active.from);
              const to = vertexPos(active.to);
              const dx = to[0] - from[0];
              const dy = to[1] - from[1];
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;

              const badgeDist = Math.min(len - rv - 14, rv + 15);
              badge = [from[0] + ux * badgeDist, from[1] + uy * badgeDist];

              const arrowDist = Math.max(len * 0.58, Math.min(len - rv - 8, rv + 42));
              const ax = from[0] + ux * arrowDist;
              const ay = from[1] + uy * arrowDist;
              const tri = 7;
              const px = -uy * tri * 0.55;
              const py = ux * tri * 0.55;
              arrowPoints = [
                `${(ax + ux * tri).toFixed(1)},${(ay + uy * tri).toFixed(1)}`,
                `${(ax - ux * tri * 0.4 + px).toFixed(1)},${(ay - uy * tri * 0.4 + py).toFixed(1)}`,
                `${(ax - ux * tri * 0.4 - px).toFixed(1)},${(ay - uy * tri * 0.4 - py).toFixed(1)}`,
              ].join(" ");
            }

            return (
              <g key={key}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth={width}
                  strokeLinecap="round"
                  opacity={active || hovered ? 0.96 : 0.88}
                />
                {arrowPoints ? <polygon points={arrowPoints} fill={color} /> : null}
                {badge && active ? (
                  <g>
                    <circle
                      cx={badge[0]}
                      cy={badge[1]}
                      r={9.5}
                      fill={color}
                      stroke="var(--page-sheet)"
                      strokeWidth={1.5}
                    />
                    <text
                      x={badge[0]}
                      y={badge[1] + 3.5}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={700}
                      fontFamily="ui-monospace, monospace"
                      fill="var(--page-sheet)"
                    >
                      {active.step}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Wide transparent hit lines for edge removal */}
          {edges.map(([u, v]) => {
            const key = edgeKey(u, v);
            const [x1, y1] = vertexPos(u);
            const [x2, y2] = vertexPos(v);
            return (
              <line
                key={`hit-${key}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="transparent"
                strokeWidth={18}
                style={{ cursor: 'url("/brand/cursor-ring.svg") 16 16, pointer' }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdgeRemove(key);
                }}
                onPointerEnter={() => setHoverEdge(key)}
                onPointerLeave={() => setHoverEdge((prev) => (prev === key ? null : prev))}
              />
            );
          })}

          {/* Vertices with degree badges */}
          {Array.from({ length: V_COUNT }, (_, i) => {
            const [vx, vy] = vertexPos(i);
            const angle = -Math.PI / 2 + (i * Math.PI * 2) / V_COUNT;
            const bx = vx + Math.cos(angle) * badgeOffset;
            const by = vy + Math.sin(angle) * badgeOffset;
            const deg = analysis.degrees[i];
            const odd = deg % 2 === 1;
            const parityColor = odd ? C.amber : C.green;
            const isSelected = selected === i;
            const isFocused = focused === i;
            const vertexAria =
              lang === "en"
                ? `Vertex v${i + 1}, degree ${deg}; ${isSelected ? "selected, click to deselect" : "click to toggle an edge"}`
                : `顶点 v${i + 1}，度数 ${deg}；${isSelected ? "已选中，再次点击取消" : "点击选择并连边"}`;
            return (
              <g
                key={`vertex-${i}`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={vertexAria}
                onClick={() => handleVertexClick(i)}
                onFocus={() => setFocused(i)}
                onBlur={() => setFocused((prev) => (prev === i ? null : prev))}
                onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleVertexClick(i);
                  }
                }}
                style={{ cursor: 'url("/brand/cursor-ring.svg") 16 16, pointer', outline: "none" }}
              >
                <circle cx={vx} cy={vy} r={rv + 12} fill="transparent" />
                {isFocused || isSelected ? (
                  <circle
                    cx={vx}
                    cy={vy}
                    r={rv + (isFocused ? 7 : 5.5)}
                    fill="none"
                    stroke={isFocused ? C.blue : "var(--accent)"}
                    strokeWidth={2.2}
                    strokeDasharray={isFocused ? "3 3" : undefined}
                    opacity={0.9}
                  />
                ) : null}
                <circle cx={vx} cy={vy} r={rv + 2.2} fill="var(--page-sheet)" />
                <circle
                  cx={vx}
                  cy={vy}
                  r={rv}
                  fill={
                    odd
                      ? "color-mix(in srgb, #d4772e 15%, var(--surface))"
                      : "var(--surface)"
                  }
                  stroke={isSelected ? "var(--accent)" : parityColor}
                  strokeWidth={odd ? 2.4 : 2}
                />
                <text
                  x={vx}
                  y={vy + 4}
                  textAnchor="middle"
                  fontSize={compact ? 11.5 : 12.5}
                  fontWeight={700}
                  fontFamily="ui-monospace, monospace"
                  fill="var(--ink)"
                >
                  {V_LABELS[i]}
                </text>
                <g>
                  <rect
                    x={bx - 17}
                    y={by - 8.5}
                    width={34}
                    height={17}
                    rx={8.5}
                    fill="var(--page-sheet)"
                    stroke={parityColor}
                    strokeWidth={1.1}
                  />
                  <text
                    x={bx}
                    y={by + 3.5}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={700}
                    fontFamily="ui-monospace, monospace"
                    fill={parityColor}
                  >
                    d={deg}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </InteractiveFrame>
  );
}
