"use client";

import "@/app/knowledge-graph.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookCover } from "@/components/book-cover";
import { useBookSpread } from "@/components/book-spread-dialog";
import { UiText } from "@/components/ui-text";
import type { Book, CourseRelation, CourseRelationKind, GraphNodeConfig } from "@/content/types";
import {
  buildGraphLayout,
  type GraphDomain,
  type GraphRoutedEdge,
} from "@/lib/knowledge-graph";
import { uiLabel } from "@/lib/ui-language";

const SVG_NS = "http://www.w3.org/2000/svg";

const DOMAIN_TABS: ReadonlyArray<{ id: GraphDomain; zh: string; en: string }> = [
  { id: "all", zh: "全部脉络", en: "All tracks" },
  { id: "math", zh: "数学与物理脉络", en: "Math & Physics" },
  { id: "csai", zh: "CS 与 AI 脉络", en: "CS & AI" },
  { id: "other", zh: "其他", en: "Other" },
];

function edgeColorVar(kind: CourseRelationKind): string {
  if (kind === "companion") return "var(--c-comp)";
  if (kind === "bridge") return "var(--c-bridge)";
  if (kind === "prereq") return "var(--c-prior)";
  return "var(--c-next)";
}

function edgeKey(edge: Pick<GraphRoutedEdge, "from" | "to" | "kind">): string {
  return `${edge.from}->${edge.to}:${edge.kind}`;
}

export function KnowledgeGraph({
  books,
  relations,
  graphNodes,
  domain,
  onDomainChange,
  searchQuery,
  matchedSlugs,
  onBackToShelf,
}: {
  books: readonly Book[];
  relations: readonly CourseRelation[];
  graphNodes: readonly GraphNodeConfig[];
  domain: GraphDomain;
  onDomainChange: (domain: GraphDomain) => void;
  searchQuery: string;
  matchedSlugs: ReadonlySet<string> | null;
  onBackToShelf: () => void;
}) {
  const spread = useBookSpread();
  const [activeId, setActiveId] = useState<string | null>(null);
  const touchSelection = useRef<string | null>(null);
  const touchPointer = useRef(false);
  const blankTap = useRef<{ id: number; x: number; y: number } | null>(null);
  const [manualNight, setManualNight] = useState(false);
  const [pageDark, setPageDark] = useState(false);

  const pulseLayerRef = useRef<SVGGElement>(null);
  const pathRefs = useRef(new Map<string, SVGPathElement>());

  const { spec, nodes, edges } = useMemo(
    () => buildGraphLayout(books, relations, graphNodes, domain),
    [books, relations, graphNodes, domain],
  );

  // Sync with html[data-theme="dark"] immediately when toggled.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setPageDark(root.dataset.theme === "dark");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  // Clear hover selection if domain changes and active node is no longer visible.
  useEffect(() => {
    if (!nodes.some(node => node.id === touchSelection.current)) touchSelection.current = null;
    setActiveId((current) =>
      current && nodes.some((node) => node.id === current) ? current : null,
    );
  }, [nodes]);

  const activeRelations = useMemo(() => {
    if (!activeId) return null;
    const prior = new Set<string>();
    const next = new Set<string>();
    const comp = new Set<string>();
    const bridge = new Set<string>();

    for (const edge of edges) {
      if (edge.kind === "companion") {
        if (edge.from === activeId) comp.add(edge.to);
        if (edge.to === activeId) comp.add(edge.from);
      } else if (edge.kind === "bridge") {
        if (edge.from === activeId) bridge.add(edge.to);
        if (edge.to === activeId) bridge.add(edge.from);
      } else {
        if (edge.to === activeId) prior.add(edge.from);
        if (edge.from === activeId) next.add(edge.to);
      }
    }

    return { prior, next, comp, bridge };
  }, [activeId, edges]);

  // First-frame instant rAF + getPointAtLength() pulse animation on hover/focus.
  useEffect(() => {
    const layer = pulseLayerRef.current;
    if (!layer) return;
    layer.replaceChildren();
    if (!activeId) return;
    if (typeof window === "undefined") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    type ActivePulse = {
      dot: SVGCircleElement;
      path: SVGPathElement;
      totalLen: number;
      reverse: boolean;
      dur: number;
    };

    const pulses: ActivePulse[] = [];
    for (const edge of edges) {
      if (edge.from !== activeId && edge.to !== activeId) continue;
      const path = pathRefs.current.get(edgeKey(edge));
      if (!path) continue;
      const totalLen = path.getTotalLength();
      if (!totalLen) continue;

      const reverse = (edge.kind === "companion" || edge.kind === "bridge") && edge.to === activeId;
      const color = edgeColorVar(edge.kind);
      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("r", "3.8");
      dot.setAttribute("fill", color);
      dot.setAttribute("class", "atlas-pulse");
      dot.style.color = color;
      layer.appendChild(dot);

      pulses.push({
        dot,
        path,
        totalLen,
        reverse,
        dur: Math.max(1500, Math.min(2500, totalLen * 3.8)),
      });
    }

    if (!pulses.length) return;

    let rafId = 0;
    let visible = true;
    const t0 = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (document.hidden || !visible || motion.matches) return;
      const elapsed = now - t0;
      for (const p of pulses) {
        const frac = (elapsed % p.dur) / p.dur;
        const eased = frac < 0.5 ? 2 * frac * frac : 1 - Math.pow(-2 * frac + 2, 2) / 2;
        const dist = (p.reverse ? 1 - eased : eased) * p.totalLen;
        const pt = p.path.getPointAtLength(dist);
        p.dot.setAttribute("cx", pt.x.toFixed(1));
        p.dot.setAttribute("cy", pt.y.toFixed(1));
        const fade = Math.min(1, frac * 6, (1 - frac) * 6);
        p.dot.setAttribute("opacity", fade.toFixed(2));
      }
      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      layer.style.visibility = motion.matches ? "hidden" : "";
      if (document.hidden || !visible || motion.matches) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Synchronously paint frame 0 so the pulse begins moving at 0ms.
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      onVisibility();
    });
    if (layer.ownerSVGElement) observer?.observe(layer.ownerSVGElement);
    motion.addEventListener("change", onVisibility);
    if (motion.matches) onVisibility();
    else tick(t0);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
      motion.removeEventListener("change", onVisibility);
      document.removeEventListener("visibilitychange", onVisibility);
      layer.style.visibility = "";
      layer.replaceChildren();
    };
  }, [activeId, edges]);

  const stardust = useMemo(() => {
    const count = Math.round((spec.height / 560) * 110);
    const dots: Array<{ cx: number; cy: number; r: number }> = [];
    for (let i = 0; i < count; i++) {
      dots.push({
        cx: (i * 239 + i * i * 31) % spec.width,
        cy: (i * 107 + i * i * 17) % spec.height,
        r: i % 7 === 0 ? 1.2 : 0.68,
      });
    }
    const crosses: Array<[number, number]> = [
      [75, Math.round(spec.height * 0.14)],
      [320, Math.round(spec.height * 0.24)],
      [560, Math.round(spec.height * 0.08)],
      [760, Math.round(spec.height * 0.34)],
      [1080, Math.round(spec.height * 0.22)],
      [690, Math.round(spec.height * 0.68)],
      [290, Math.round(spec.height * 0.78)],
      [990, Math.round(spec.height * 0.86)],
    ];
    return { dots, crosses };
  }, [spec.width, spec.height]);

  const hasSearch = searchQuery.trim().length > 0 && matchedSlugs !== null;
  const activeNode = activeId ? nodes.find((n) => n.id === activeId) ?? null : null;

  const hintText = useMemo(() => {
    if (!activeNode) {
      if (domain === "other") {
        return {
          zh: "独立阅读与专项书目，无强制先修连线；点击翻开目录",
          en: "Standalone & curated books with no forced edges; click to open contents",
        };
      }
      return {
        zh: "悬停课程节点查看关联，点击翻开目录",
        en: "Hover a course node to inspect links; click to open contents",
      };
    }

    if (activeNode.domain === "other") {
      return {
        zh: `${activeNode.labelZh} · 独立书目（无先修连线）`,
        en: `${activeNode.labelEn} · Standalone book`,
      };
    }

    const zhParts: string[] = [];
    const enParts: string[] = [];
    if (activeRelations?.prior.size) {
      zhParts.push(`先修 ${activeRelations.prior.size} 门`);
      enParts.push(`${activeRelations.prior.size} prereq`);
    }
    if (activeRelations?.comp.size) {
      zhParts.push(`直觉对照 ${activeRelations.comp.size} 门`);
      enParts.push(`${activeRelations.comp.size} companion`);
    }
    if (activeRelations?.next.size) {
      zhParts.push(`进阶 ${activeRelations.next.size} 门`);
      enParts.push(`${activeRelations.next.size} next`);
    }
    if (activeRelations?.bridge.size) {
      zhParts.push(`跨界关联 ${activeRelations.bridge.size} 门`);
      enParts.push(`${activeRelations.bridge.size} bridge`);
    }
    return {
      zh: `${activeNode.labelZh} · ${zhParts.join(" / ") || "独立课程"}`,
      en: `${activeNode.labelEn} · ${enParts.join(" / ") || "Standalone"}`,
    };
  }, [activeNode, activeRelations, domain]);

  const isNight = pageDark || manualNight;

  return (
    <section
      className={`atlas-shell${manualNight && !pageDark ? " is-night" : ""}`}
      {...uiLabel("知识图谱", "Knowledge Graph")}
    >
      <div className="atlas-topbar">
        <div
          className="atlas-domain-filters"
          role="group"
          {...uiLabel("知识图谱学科筛选", "Knowledge graph tracks")}
        >
          {DOMAIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="atlas-btn"
              aria-pressed={domain === tab.id}
              onClick={() => onDomainChange(tab.id)}
            >
              <UiText zh={tab.zh} en={tab.en} />
            </button>
          ))}
        </div>

        <div className="atlas-topbar__actions">
          <button
            type="button"
            className="atlas-btn"
            aria-pressed={isNight}
            disabled={pageDark}
            onClick={() => setManualNight((prev) => !prev)}
            title={
              pageDark
                ? "深色主题下默认呈现夜空图谱 / Night sky is active in dark mode"
                : undefined
            }
          >
            {pageDark ? (
              <UiText zh="夜空模式中" en="Night mode" />
            ) : manualNight ? (
              <UiText zh="切回纸面" en="Paper mode" />
            ) : (
              <UiText zh="切换夜空" en="Night sky" />
            )}
          </button>
          <button type="button" className="atlas-btn" onClick={onBackToShelf}>
            <UiText zh="返回书架" en="Back to shelf" />
          </button>
        </div>
      </div>

      {spec.showStageColumns ? (
        <div className="atlas-stages">
          {spec.stages.map((stage) => (
            <div key={stage.en} className="atlas-stage-label">
              <UiText zh={stage.zh} en={stage.en} />
            </div>
          ))}
        </div>
      ) : (
        <div className="atlas-stages atlas-stages--single">
          <div className="atlas-stage-label">
            <UiText
              zh="独立阅读与专项书目 · 无先修连线"
              en="Standalone & Curated Books · No Prerequisite Edges"
            />
          </div>
        </div>
      )}

      <div
        className="atlas-scroll"
        onPointerDown={event => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          if ((event.target as Element).closest(".course-orb")) {
            blankTap.current = null;
            return;
          }
          blankTap.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }}
        onPointerMove={event => {
          const tap = blankTap.current;
          if (!tap || tap.id !== event.pointerId) return;
          if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8) blankTap.current = null;
        }}
        onPointerUp={event => {
          const tap = blankTap.current;
          if (!tap || tap.id !== event.pointerId) return;
          blankTap.current = null;
          if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8) return;
          touchSelection.current = null;
          setActiveId(null);
        }}
        onPointerCancel={() => { blankTap.current = null; }}
      >
        <div
          className={`atlas-canvas${spec.showStageColumns ? "" : " atlas-canvas--plain"}`}
          style={{ height: `${spec.height}px` }}
        >
          <svg
            className="atlas-sky"
            viewBox={`0 0 ${spec.width} ${spec.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Celestial graticule arcs & rays */}
            <g className="atlas-graticule">
              {[250, 440, 650, 880].map((r) => (
                <circle
                  key={r}
                  cx={450}
                  cy={Math.round(spec.height * 1.15)}
                  r={r}
                />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <path
                  key={i}
                  d={`M450 ${Math.round(spec.height * 1.15)} L${i * 210 - 300} -120`}
                />
              ))}
            </g>

            {/* Horizontal dashed band dividers */}
            {spec.dividers.map((div) => {
              const y = Math.round((div.yPct / 100) * spec.height);
              return (
                <line
                  key={div.yPct}
                  x1={18}
                  x2={spec.width - 18}
                  y1={y}
                  y2={y}
                  className="atlas-band-divider"
                />
              );
            })}

            {/* Stardust & 4-point stars */}
            <g className="atlas-stardust">
              {stardust.dots.map((dot, idx) => (
                <circle key={idx} cx={dot.cx} cy={dot.cy} r={dot.r} />
              ))}
              {stardust.crosses.map(([cx, cy], idx) => (
                <path
                  key={`s-${idx}`}
                  transform={`translate(${cx} ${cy})`}
                  d="M0-5 1-1 5 0 1 1 0 5-1 1-5 0-1-1Z"
                />
              ))}
            </g>

            {/* Obstacle-avoiding course relation curves */}
            {edges.map((edge) => {
              const key = edgeKey(edge);
              const classes = ["atlas-route"];
              if (edge.kind === "companion") classes.push("is-companion");
              if (edge.kind === "bridge") classes.push("is-bridge");

              if (activeId) {
                if (edge.kind === "companion" && (edge.from === activeId || edge.to === activeId)) {
                  classes.push("is-comp-hi");
                } else if (edge.kind === "bridge" && (edge.from === activeId || edge.to === activeId)) {
                  classes.push("is-bridge-hi");
                } else if (edge.to === activeId) {
                  classes.push("is-prior");
                } else if (edge.from === activeId) {
                  classes.push("is-next");
                } else {
                  classes.push("is-dim");
                }
              } else if (hasSearch) {
                if (matchedSlugs.has(edge.from) || matchedSlugs.has(edge.to)) {
                  if (edge.distant) classes.push("is-distant");
                } else {
                  classes.push("is-dim");
                }
              } else if (edge.distant) {
                classes.push("is-distant");
              }

              return (
                <g key={key} className={classes.join(" ")}>
                  <path
                    ref={(el) => {
                      if (el) pathRefs.current.set(key, el);
                      else pathRefs.current.delete(key);
                    }}
                    d={edge.d}
                    stroke={edgeColorVar(edge.kind)}
                  />
                </g>
              );
            })}

            {/* rAF-driven pulse dots */}
            <g ref={pulseLayerRef} />
          </svg>

          {/* Band labels */}
          {spec.bandTags.map((tag) => (
            <span
              key={tag.en}
              className="atlas-band-tag"
              style={{ top: `${tag.topPct}%` }}
              aria-hidden="true"
            >
              <UiText zh={tag.zh} en={tag.en} />
            </span>
          ))}

          {/* Course orbs */}
          {nodes.map((node) => {
            const classes = ["course-orb", `track-${node.track}`];
            if (node.hub) classes.push("is-hub");

            if (activeId && activeRelations) {
              if (node.id === activeId) classes.push("is-active");
              else if (activeRelations.prior.has(node.id)) classes.push("is-prior");
              else if (activeRelations.next.has(node.id)) classes.push("is-next");
              else if (activeRelations.comp.has(node.id)) classes.push("is-comp");
              else if (activeRelations.bridge.has(node.id)) classes.push("is-bridge");
              else classes.push("is-dim");
            } else if (hasSearch) {
              classes.push(matchedSlugs.has(node.id) ? "is-match" : "is-dim");
            }

            return (
              <button
                key={node.id}
                type="button"
                className={classes.join(" ")}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                onPointerDown={event => { touchPointer.current = event.pointerType === "touch"; }}
                onPointerEnter={event => {
                  if (event.pointerType !== "touch") {
                    touchSelection.current = null;
                    setActiveId(node.id);
                  }
                }}
                onPointerLeave={event => { if (event.pointerType !== "touch") setActiveId(null); }}
                onFocus={() => setActiveId(node.id)}
                onBlur={() => {
                  // Touch selection survives horizontal scrolling; a blank tap clears it.
                  if (touchSelection.current) return;
                  setActiveId(null);
                }}
                onClick={event => {
                  if (event.detail && touchPointer.current && touchSelection.current !== node.id) {
                    touchSelection.current = node.id;
                    setActiveId(node.id);
                    return;
                  }
                  touchSelection.current = null;
                  spread?.openBook(node.book, null);
                }}
                {...uiLabel(node.labelZh, node.labelEn)}
              >
                <span className="orb-ring" aria-hidden="true" />
                <span className="orb-planet">
                  <BookCover book={node.book} size="sm" />
                </span>
                <span className="orb-label">
                  <UiText zh={node.labelZh} en={node.labelEn} />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="atlas-foot">
        {domain !== "other" ? (
          <div className="atlas-legend">
            <span>
              <i style={{ background: "var(--c-prior)" }} aria-hidden="true" />
              <UiText zh="先修" en="Prerequisite" />
            </span>
            <span>
              <i
                style={{ borderTop: "2px dashed var(--c-comp)", height: 0 }}
                aria-hidden="true"
              />
              <UiText zh="直觉对照" en="Companion" />
            </span>
            <span>
              <i style={{ background: "var(--c-next)" }} aria-hidden="true" />
              <UiText zh="进阶深化" en="Progression" />
            </span>
            <span>
              <i
                style={{ borderTop: "2px dotted var(--c-bridge)", height: 0 }}
                aria-hidden="true"
              />
              <UiText zh="跨界桥接" en="Cross-domain" />
            </span>
          </div>
        ) : (
          <div className="atlas-legend">
            <span>
              <i style={{ background: "var(--c-other)" }} aria-hidden="true" />
              <UiText zh="独立书目（无连线）" en="Standalone (no edges)" />
            </span>
          </div>
        )}
        <span className="atlas-hint">
          <span className="atlas-pointer-hint"><UiText zh={hintText.zh} en={hintText.en} /></span>
          <span className="atlas-touch-hint">{activeNode
            ? <><UiText zh={activeNode.labelZh} en={activeNode.labelEn} /> · <UiText zh="再点一次打开目录" en="Tap again for contents" /></>
            : <UiText zh="点亮节点，再点一次打开目录" en="Tap a node to highlight it, then tap again for contents" />}</span>
        </span>
      </div>
    </section>
  );
}
