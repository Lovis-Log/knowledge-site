"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  expDecayArray,
  prefersReducedMotion,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  SVD_PRESETS,
  getSvdPreset,
  mat2Det,
  svd2,
  svdStageInfo,
  svdStageMatrix,
  type Mat2x2,
  type Svd2Result,
  type SvdPresetId,
  type Vec2,
} from "./pro-math-models";
import styles from "../interactive.module.css";

const WORLD_R = 3.5;
const HANDLE_MAX_R = 3.0;
const PAD = 12;
const HIT_RADIUS_PX = 24;
const STAGE_NAMES: ReadonlyArray<{ zh: string; en: string }> = [
  { zh: "单位圆", en: "Identity circle" },
  { zh: "Vᵀ 旋转", en: "Vᵀ rotate" },
  { zh: "Σ 沿轴伸缩", en: "Σ stretch" },
  { zh: "U 旋转 → Ax", en: "U rotate → Ax" },
];

interface SvdLayout {
  cx: number;
  cy: number;
  scale: number;
}

function computeSvdLayout(w: number, h: number): SvdLayout {
  const side = Math.max(40, Math.min(w, h) - PAD * 2);
  return { cx: w / 2, cy: h / 2, scale: side / (2 * WORLD_R) };
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function snapGrid(v: number): number {
  return Math.round(v * 20) / 20;
}

function matEntries(m: Mat2x2): [number, number, number, number] {
  return [m.a, m.b, m.c, m.d];
}

export function SvdGeometryScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const initial = getSvdPreset("elliptic");
  const [presetId, setPresetId] = useState<SvdPresetId | "custom">(initial.id);
  const [matrix, setMatrix] = useState<Mat2x2>({ ...initial.matrix });
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dragHandle, setDragHandle] = useState<null | "e1" | "e2">(null);
  const [drafts, setDrafts] = useState<[string, string, string, string] | null>(null);

  const stateRef = useRef({
    matrixTarget: { ...initial.matrix } as Mat2x2,
    matrixDisp: [initial.matrix.a, initial.matrix.b, initial.matrix.c, initial.matrix.d],
    dispReady: true,
    t: 0,
    playing: false,
    drag: null as null | "e1" | "e2",
    lastUiSync: 0,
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
      head = 11,
    ) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      if (len < 2) return;
      const ux = dx / len;
      const uy = dy / len;
      const hd = Math.min(head, len * 0.5);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - ux * hd * 0.7, y1 - uy * hd * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - ux * hd - uy * hd * 0.46, y1 - uy * hd + ux * hd * 0.46);
      ctx.lineTo(x1 - ux * hd + uy * hd * 0.46, y1 - uy * hd - ux * hd * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const draw = ({
      ctx,
      width: w,
      height: h,
      rawDt,
      palette: P,
      lang: curLang,
      reducedMotion,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      let moving = false;

      // Smoothly animate displayed matrix toward the target A.
      const targetArr = matEntries(st.matrixTarget);
      if (!st.dispReady) {
        st.matrixDisp = [...targetArr];
        st.dispReady = true;
      } else if (expDecayArray(st.matrixDisp, targetArr, rawDt, 14, 1.5e-4)) {
        moving = true;
      }
      const disp: Mat2x2 = {
        a: st.matrixDisp[0],
        b: st.matrixDisp[1],
        c: st.matrixDisp[2],
        d: st.matrixDisp[3],
      };

      // Advance the 3-stage scrubber while playing (reduced motion handled in togglePlay).
      if (st.playing) {
        st.t = Math.min(3, st.t + rawDt * (3 / 4.6));
        moving = true;
        if (st.t >= 3) {
          st.t = 3;
          st.playing = false;
          setT(3);
          setPlaying(false);
        } else {
          const now = performance.now();
          if (now - st.lastUiSync > 80) {
            st.lastUiSync = now;
            setT(st.t);
          }
        }
      }

      const svd = svd2(disp);
      const stageT = st.t;
      const stage = svdStageInfo(stageT);
      const M = svdStageMatrix(svd, stageT);
      const plotSide = Math.max(40, Math.min(w, h) - PAD * 2);
      const layout = computeSvdLayout(w, h);
      const { cx, cy, scale } = layout;
      const toPx = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const plotX = cx - plotSide / 2;
      const plotY = cy - plotSide / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotX, plotY, plotSide, plotSide);
      ctx.clip();

      // Faint static grid
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      const gMax = Math.ceil(WORLD_R);
      for (let k = -gMax; k <= gMax; k++) {
        const [gx] = toPx(k, 0);
        ctx.moveTo(gx, plotY);
        ctx.lineTo(gx, plotY + plotSide);
        const [, gy] = toPx(0, k);
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotSide, gy);
      }
      ctx.stroke();
      ctx.restore();

      // Static axes
      ctx.save();
      ctx.strokeStyle = P.lineStrong;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      const [ax0, ay0] = toPx(-WORLD_R, 0);
      const [ax1] = toPx(WORLD_R, 0);
      ctx.moveTo(ax0, ay0);
      ctx.lineTo(ax1, ay0);
      const [, ayTop] = toPx(0, WORLD_R);
      const [, ayBot] = toPx(0, -WORLD_R);
      ctx.moveTo(cx, ayTop);
      ctx.lineTo(cx, ayBot);
      ctx.stroke();
      ctx.restore();

      // Fixed domain singular directions v₁, v₂ (dashed reference rays)
      ctx.save();
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      const drawDomainLine = (vec: Vec2, color: string) => {
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        const [p1x, p1y] = toPx(-vec.x * WORLD_R, -vec.y * WORLD_R);
        const [p2x, p2y] = toPx(vec.x * WORLD_R, vec.y * WORLD_R);
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.stroke();
      };
      drawDomainLine(svd.v[0], P.purple);
      drawDomainLine(svd.v[1], P.green);
      ctx.restore();

      // Transformed integer grid under M(t)
      ctx.save();
      ctx.strokeStyle = P.gold;
      ctx.globalAlpha = P.isDark ? 0.3 : 0.38;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gridHalf = 3;
      for (let k = -gridHalf; k <= gridHalf; k++) {
        // Vertical line x = k in the domain → M(k, y)
        const pA = { x: M.a * k + M.b * -gridHalf, y: M.c * k + M.d * -gridHalf };
        const pB = { x: M.a * k + M.b * gridHalf, y: M.c * k + M.d * gridHalf };
        const [x1, y1] = toPx(pA.x, pA.y);
        const [x2, y2] = toPx(pB.x, pB.y);
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        // Horizontal line y = k → M(x, k)
        const qA = { x: M.a * -gridHalf + M.b * k, y: M.c * -gridHalf + M.d * k };
        const qB = { x: M.a * gridHalf + M.b * k, y: M.c * gridHalf + M.d * k };
        const [x3, y3] = toPx(qA.x, qA.y);
        const [x4, y4] = toPx(qB.x, qB.y);
        ctx.moveTo(x3, y3);
        ctx.lineTo(x4, y4);
      }
      ctx.stroke();
      ctx.restore();

      // Transformed unit circle → ellipse
      ctx.save();
      ctx.beginPath();
      const circleSamples = 120;
      for (let i = 0; i <= circleSamples; i++) {
        const ang = (i / circleSamples) * Math.PI * 2;
        const dx = Math.cos(ang);
        const dy = Math.sin(ang);
        const px = M.a * dx + M.b * dy;
        const py = M.c * dx + M.d * dy;
        const [sx, sy] = toPx(px, py);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = P.blue;
      ctx.globalAlpha = P.isDark ? 0.18 : 0.13;
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2.3;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();

      ctx.restore(); // end plot clip

      // Singular-basis image arrows: M(t) v₁ (purple) and M(t) v₂ (green)
      const mv1 = { x: M.a * svd.v[0].x + M.b * svd.v[0].y, y: M.c * svd.v[0].x + M.d * svd.v[0].y };
      const mv2 = { x: M.a * svd.v[1].x + M.b * svd.v[1].y, y: M.c * svd.v[1].x + M.d * svd.v[1].y };
      const [oPx, oPy] = toPx(0, 0);
      const [t1x, t1y] = toPx(mv1.x, mv1.y);
      const [t2x, t2y] = toPx(mv2.x, mv2.y);

      drawArrow(ctx, oPx, oPy, t1x, t1y, P.purple, 2.8);
      drawArrow(ctx, oPx, oPy, t2x, t2y, P.green, 2.8);

      // Arrow labels
      ctx.save();
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textBaseline = "middle";
      const labelArrow = (
        tx: number,
        ty: number,
        text: string,
        color: string,
        preferRight: boolean,
      ) => {
        const tw = ctx.measureText(text).width;
        const lx = clamp(tx + (preferRight ? 9 : -9 - tw), 6, Math.max(6, w - tw - 6));
        const ly = clamp(ty - 9, 32, h - 14);
        ctx.lineWidth = 3;
        ctx.strokeStyle = P.pageSheet;
        ctx.strokeText(text, lx, ly);
        ctx.fillStyle = color;
        ctx.fillText(text, lx, ly);
      };
      const v1Label =
        stageT < 0.5 ? "v₁" : stageT < 2.5 ? "σ₁·v₁" : "σ₁u₁";
      const v2Label =
        stageT < 0.5 ? "v₂" : stageT < 2.5 ? "σ₂·v₂" : "σ₂u₂";
      labelArrow(t1x, t1y, `${v1Label} = ${Math.hypot(mv1.x, mv1.y).toFixed(2)}`, P.purple, mv1.x >= 0);
      labelArrow(t2x, t2y, `${v2Label} = ${Math.hypot(mv2.x, mv2.y).toFixed(2)}`, P.green, mv2.x >= 0);
      ctx.restore();

      // Origin dot
      ctx.save();
      ctx.beginPath();
      ctx.arc(oPx, oPy, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = P.ink;
      ctx.fill();
      ctx.restore();

      // Draggable handles at A e₁ and A e₂ (columns of the target matrix)
      const target = st.matrixTarget;
      const [h1x, h1y] = toPx(target.a, target.c);
      const [h2x, h2y] = toPx(target.b, target.d);
      const drawHandle = (
        px: number,
        py: number,
        color: string,
        label: string,
        active: boolean,
      ) => {
        // Dashed guide from origin to handle
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(oPx, oPy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        if (active) {
          ctx.beginPath();
          ctx.arc(px, py, 15, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.18;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(px, py, active ? 7.6 : 6.4, 0, Math.PI * 2);
        ctx.fillStyle = P.pageSheet;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 2.8 : 2.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        const lx = clamp(px + 10, 8, w - 38);
        const ly = clamp(py - 9, 14, h - 14);
        ctx.lineWidth = 3;
        ctx.strokeStyle = P.pageSheet;
        ctx.strokeText(label, lx, ly);
        ctx.fillStyle = color;
        ctx.fillText(label, lx, ly);
        ctx.restore();
      };
      drawHandle(h1x, h1y, P.accent, "Ae₁", st.drag === "e1");
      drawHandle(h2x, h2y, P.danger, "Ae₂", st.drag === "e2");

      // Stage pill (top-left)
      ctx.save();
      ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
      const stageName = curLang === "en" ? STAGE_NAMES[stage.stage].en : STAGE_NAMES[stage.stage].zh;
      const pillText = `t = ${stageT.toFixed(2)} · ${
        curLang === "en" ? `Stage ${stage.stage + 1}/3 · ${stageName}` : `阶段 ${stage.stage + 1}/3 · ${stageName}`
      }`;
      const tw = ctx.measureText(pillText).width;
      const pw = tw + 16;
      const ph = 20;
      ctx.fillStyle = P.surface;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(9 + 10, 7);
      ctx.lineTo(9 + pw - 10, 7);
      ctx.arcTo(9 + pw, 7, 9 + pw, 17, 10);
      ctx.lineTo(9 + pw, 7 + ph - 10);
      ctx.arcTo(9 + pw, 7 + ph, 9 + pw - 10, 7 + ph, 10);
      ctx.lineTo(19, 7 + ph);
      ctx.arcTo(9, 7 + ph, 9, 7 + ph - 10, 10);
      ctx.lineTo(9, 17);
      ctx.arcTo(9, 7, 19, 7, 10);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = P.accentInk;
      ctx.textBaseline = "middle";
      ctx.fillText(pillText, 17, 7 + ph / 2 + 0.5);
      ctx.restore();

      // Compact canvas hint (bottom-right), desktop only
      if (w >= 560 && !reducedMotion) {
        ctx.save();
        ctx.font = "500 10.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.faint;
        ctx.globalAlpha = 0.85;
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(
          curLang === "en"
            ? "Drag Ae₁ / Ae₂ handles · Space plays stages"
            : "拖动 Ae₁ / Ae₂ 端点 · 空格逐步播放",
          w - 10,
          h - 6,
        );
        ctx.restore();
      }

      return moving;
    };

    const loop = createCanvasLoop(canvas, draw);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const svdTarget = useMemo(() => svd2(matrix), [matrix]);

  const syncMatrix = (next: Mat2x2, nextPreset: SvdPresetId | "custom") => {
    const st = stateRef.current;
    const cleaned: Mat2x2 = {
      a: round2(clamp(next.a, -3, 3)),
      b: round2(clamp(next.b, -3, 3)),
      c: round2(clamp(next.c, -3, 3)),
      d: round2(clamp(next.d, -3, 3)),
    };
    st.matrixTarget = cleaned;
    setMatrix(cleaned);
    setPresetId(nextPreset);
    loopRef.current?.kick();
  };

  const applyPreset = (id: SvdPresetId) => {
    const meta = getSvdPreset(id);
    const st = stateRef.current;
    st.matrixTarget = { ...meta.matrix };
    st.t = 0;
    st.playing = false;
    st.lastUiSync = 0;
    setMatrix({ ...meta.matrix });
    setPresetId(id);
    setT(0);
    setPlaying(false);
    setDrafts(null);
    loopRef.current?.kick();
  };

  const setStageT = (next: number, pause = true) => {
    const st = stateRef.current;
    const clamped = clamp(next, 0, 3);
    st.t = clamped;
    if (pause) {
      st.playing = false;
      setPlaying(false);
    }
    setT(clamped);
    loopRef.current?.kick();
  };

  const togglePlay = () => {
    const st = stateRef.current;
    if (prefersReducedMotion()) {
      // Reduced motion: jump to the next integer stage instead of animating.
      st.playing = false;
      setPlaying(false);
      const next = st.t >= 2.999 ? 0 : Math.min(3, Math.floor(st.t + 1e-6) + 1);
      setStageT(next, true);
      return;
    }
    if (st.playing) {
      st.playing = false;
      setPlaying(false);
    } else {
      if (st.t >= 2.999) st.t = 0;
      st.playing = true;
      st.lastUiSync = 0;
      setT(st.t);
      setPlaying(true);
    }
    loopRef.current?.kick();
  };

  const resetAll = () => {
    applyPreset("elliptic");
  };

  const updateEntry = (index: number, value: number) => {
    if (!Number.isFinite(value)) return;
    const cur = stateRef.current.matrixTarget;
    const next: Mat2x2 = { ...cur };
    const v = clamp(value, -3, 3);
    if (index === 0) next.a = v;
    else if (index === 1) next.b = v;
    else if (index === 2) next.c = v;
    else next.d = v;
    syncMatrix(next, "custom");
  };

  const handleDraftChange = (index: number, text: string) => {
    const base = drafts ?? matEntries(matrix).map((v) => String(round2(v)));
    const nextDrafts = [...base] as [string, string, string, string];
    nextDrafts[index] = text;
    setDrafts(nextDrafts);
    const parsed = Number(text);
    if (text.trim() !== "" && Number.isFinite(parsed)) {
      updateEntry(index, parsed);
    }
  };

  const clientToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const layout = computeSvdLayout(rect.width, rect.height);
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const wx = (px - layout.cx) / layout.scale;
    const wy = -(py - layout.cy) / layout.scale;
    const toPx = (x: number, y: number): [number, number] => [
      layout.cx + x * layout.scale,
      layout.cy - y * layout.scale,
    ];
    const target = stateRef.current.matrixTarget;
    const h1 = toPx(target.a, target.c);
    const h2 = toPx(target.b, target.d);
    return {
      px,
      py,
      wx,
      wy,
      distE1: Math.hypot(px - h1[0], py - h1[1]),
      distE2: Math.hypot(px - h2[0], py - h2[1]),
    };
  };

  const snapToRadius = (wx: number, wy: number): [number, number] => {
    let x = snapGrid(wx);
    let y = snapGrid(wy);
    const r = Math.hypot(x, y);
    if (r > HANDLE_MAX_R) {
      x = snapGrid((x / r) * HANDLE_MAX_R);
      y = snapGrid((y / r) * HANDLE_MAX_R);
    }
    return [x, y];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = clientToWorld(e.clientX, e.clientY);
    if (!hit) return;
    let picked: null | "e1" | "e2" = null;
    if (hit.distE1 <= HIT_RADIUS_PX || hit.distE2 <= HIT_RADIUS_PX) {
      picked =
        hit.distE1 <= hit.distE2 && hit.distE1 <= HIT_RADIUS_PX ? "e1" : "e2";
    }
    if (!picked) return;
    const st = stateRef.current;
    st.drag = picked;
    setDragHandle(picked);
    e.currentTarget.setPointerCapture(e.pointerId);
    loopRef.current?.kick();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.drag) return;
    const hit = clientToWorld(e.clientX, e.clientY);
    if (!hit) return;
    const [wx, wy] = snapToRadius(hit.wx, hit.wy);
    const cur = st.matrixTarget;
    if (st.drag === "e1") {
      syncMatrix({ ...cur, a: wx, c: wy }, "custom");
    } else {
      syncMatrix({ ...cur, b: wx, d: wy }, "custom");
    }
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.drag) return;
    st.drag = null;
    setDragHandle(null);
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      resetAll();
      return;
    }
    if (e.key >= "0" && e.key <= "3") {
      e.preventDefault();
      setStageT(Number(e.key), true);
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const step = e.shiftKey ? 0.5 : 0.1;
      const dir = e.key === "ArrowLeft" ? -1 : 1;
      setStageT(st.t + dir * step, true);
    }
  };

  const stageInfo = svdStageInfo(t);
  const stageName = lang === "en" ? STAGE_NAMES[stageInfo.stage].en : STAGE_NAMES[stageInfo.stage].zh;

  const sigma1 = svdTarget.sigma[0];
  const sigma2 = svdTarget.sigma[1];
  const cond = svdTarget.conditionNumber;
  const det = svdTarget.det;
  const detText = Math.abs(det) < 0.005 ? "0.00" : det.toFixed(2);
  const condText = Number.isFinite(cond) ? cond.toFixed(2) : "∞";

  let probeText = "";
  if (lang === "en") {
    if (stageInfo.stage === 0) {
      probeText = `Stage 1/3: the unit circle and grid are the domain. Press Play or drag the t scrubber to apply Vᵀ, Σ, then U.`;
    } else if (stageInfo.stage === 1) {
      probeText = `Stage 2/3: right-multiply by Vᵀ — rotate the plane so the unit circle aligns with the right singular directions v₁, v₂.`;
    } else if (stageInfo.stage === 2) {
      probeText = `Stage 3/3: left-multiply by Σ — stretch along v₁ by σ₁ = ${sigma1.toFixed(2)} and along v₂ by σ₂ = ${sigma2.toFixed(2)}; the circle becomes an ellipse.`;
    } else if (svdTarget.uIsRotation) {
      probeText = `Final stage: left-multiply by the rotation U — the ellipse's axes turn into u₁, u₂ and its image is exactly Ax.`;
    } else {
      probeText = `Final stage: det(A) < 0, so U is a reflection (det U = −1); the plane momentarily collapses to a line, flips, and lands on Ax.`;
    }
  } else {
    if (stageInfo.stage === 0) {
      probeText = "第 1/3 步：单位圆与标准网格是定义域。点击播放或拖动 t 进度条，依次施加 Vᵀ、Σ、U。";
    } else if (stageInfo.stage === 1) {
      probeText = "第 2/3 步：右乘 Vᵀ——旋转平面，把单位圆转到右奇异方向 v₁、v₂ 上。";
    } else if (stageInfo.stage === 2) {
      probeText = `第 3/3 步：左乘 Σ——沿 v₁ 拉伸 σ₁ = ${sigma1.toFixed(2)} 倍、沿 v₂ 拉伸 σ₂ = ${sigma2.toFixed(2)} 倍，圆变成椭圆。`;
    } else if (svdTarget.uIsRotation) {
      probeText = "最后一步：左乘旋转 U——椭圆的长短轴转到 u₁、u₂，得到 Ax。";
    } else {
      probeText = "最后一步：det(A) < 0，U 是反射（det U = −1）；平面先坍缩为直线再镜像翻转，最终得到 Ax。";
    }
  }

  const readoutText = `σ₁ = ${sigma1.toFixed(3)} · σ₂ = ${sigma2.toFixed(3)} · κ = ${condText} · det(A) = ${detText} · rank = ${svdTarget.rank}`;

  const tPct = (t / 3) * 100;
  const entryLabels: Array<{ key: keyof Mat2x2; zh: string; en: string }> = [
    { key: "a", zh: "矩阵元素 a（Ae₁ 的横坐标）", en: "Matrix entry a (x-coordinate of Ae₁)" },
    { key: "b", zh: "矩阵元素 b（Ae₂ 的横坐标）", en: "Matrix entry b (x-coordinate of Ae₂)" },
    { key: "c", zh: "矩阵元素 c（Ae₁ 的纵坐标）", en: "Matrix entry c (y-coordinate of Ae₁)" },
    { key: "d", zh: "矩阵元素 d（Ae₂ 的纵坐标）", en: "Matrix entry d (y-coordinate of Ae₂)" },
  ];

  const inputStyle: CSSProperties = {
    width: 48,
    height: 28,
    padding: "0 3px",
    borderRadius: 6,
    border: "1px solid var(--rule)",
    background: "var(--code-bg)",
    color: "var(--ink)",
    fontFamily: "var(--mono)",
    fontSize: "0.76rem",
    textAlign: "center",
    fontVariantNumeric: "tabular-nums",
  };

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "二维矩阵的奇异值分解：Vᵀ 旋转 → Σ 伸缩 → U 旋转",
        en: "2×2 SVD Geometry: Vᵀ Rotate → Σ Stretch → U Rotate",
      }}
      stageHeight={360}
      mobileStageHeight={330}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          <label className={styles.sliderLabel}>
            <span>
              <UiText zh="流程进度 t" en="Pipeline t" />
            </span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${tPct}%` } as CSSProperties}
              min={0}
              max={3}
              step={0.01}
              value={t}
              onChange={(e) => setStageT(Number(e.target.value), true)}
              {...uiLabel("拖动 SVD 三步流程进度 t（0 到 3）", "Scrub the 3-stage SVD pipeline t (0 to 3)")}
            />
            <span className={styles.sliderVal}>{t.toFixed(2)}</span>
          </label>
          <div
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            role="group"
            {...uiLabel("矩阵 A 的四个元素，按行排列 a b c d", "Four entries of matrix A, row-major a b c d")}
          >
            <span style={{ fontFamily: "var(--mono)", fontWeight: 700, fontSize: "0.8rem", color: "var(--ink)" }}>
              A =
            </span>
            {entryLabels.map((entry, idx) => (
              <input
                key={entry.key}
                type="number"
                inputMode="decimal"
                step={0.1}
                min={-3}
                max={3}
                style={inputStyle}
                value={drafts ? drafts[idx] : String(round2(matrix[entry.key]))}
                onFocus={() => {
                  if (!drafts) {
                    setDrafts(
                      matEntries(matrix).map((v) => String(round2(v))) as [string, string, string, string],
                    );
                  }
                }}
                onChange={(e) => handleDraftChange(idx, e.target.value)}
                onBlur={() => setDrafts(null)}
                {...uiLabel(entry.zh, entry.en)}
              />
            ))}
          </div>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("矩阵预设", "Matrix presets")}>
            {SVD_PRESETS.map((p) => (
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
          <div className={styles.btnGroup} role="group" {...uiLabel("三个阶段快捷跳转", "Jump to a pipeline stage")}>
            {STAGE_NAMES.map((name, idx) => (
              <button
                key={name.en}
                type="button"
                className={styles.btn}
                aria-pressed={stageInfo.stage === idx && Math.abs(t - idx) < 0.011}
                onClick={() => setStageT(idx, true)}
              >
                <UiText zh={`${idx} ${name.zh}`} en={`${idx} ${name.en}`} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              aria-pressed={playing}
              onClick={togglePlay}
            >
              {playing ? <UiText zh="暂停" en="Pause" /> : <UiText zh="播放" en="Play" />}
            </button>
            <button type="button" className={styles.btn} onClick={resetAll}>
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
        className={`${styles.canvas} ${styles.canvasInteractive}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => endDrag()}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "二维奇异值分解交互画布。拖动 Ae₁ 和 Ae₂ 端点修改矩阵；空格键播放或暂停，左右方向键调节流程进度 t，数字键 0 到 3 跳到对应阶段，R 键重置",
          "2D SVD geometry canvas. Drag the Ae₁ and Ae₂ endpoints to edit the matrix; Space plays or pauses, Left/Right scrub pipeline t, keys 0–3 jump to a stage, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
