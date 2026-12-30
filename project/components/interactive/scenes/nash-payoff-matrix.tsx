"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  NASH_PRESETS,
  br1SwitchQ,
  br2SwitchP,
  clonePayoffs,
  expectedPayoffs,
  findNashEquilibria,
  getNashPreset,
  isNashEquilibrium,
  nashRegrets,
  payoffsEqual,
  type NashPresetId,
  type PayoffMatrix2x2,
} from "./scene-math";
import styles from "../interactive.module.css";

const HIT_RADIUS_PX = 24;
const NE_SNAP_RADIUS = 0.035;

const C_BLUE = "color-mix(in srgb, var(--ink) 25%, #2480c0)";
const C_GREEN = "color-mix(in srgb, var(--ink) 25%, #2a9d6f)";

function computeNashLayout(w: number, h: number) {
  const padL = 40;
  const padR = 18;
  const padT = 28;
  const padB = 34;
  const size = Math.max(120, Math.min(w - padL - padR, h - padT - padB));
  const ox = padL + (w - padL - padR - size) / 2;
  const oy = padT + (h - padT - padB - size) / 2;
  const inset = 12;
  const inner = Math.max(20, size - inset * 2);
  return {
    ox,
    oy,
    size,
    inset,
    toPx: (p: number, q: number): [number, number] => [
      ox + inset + p * inner,
      oy + inset + (1 - q) * inner,
    ],
    fromPx: (px: number, py: number): [number, number] => [
      (px - ox - inset) / inner,
      1 - (py - oy - inset) / inner,
    ],
  };
}

function formatProb(v: number): string {
  const r = Math.round(v * 1000) / 1000;
  if (Math.abs(r - Math.round(r * 100) / 100) < 1e-9) return r.toFixed(2);
  return r.toFixed(3);
}

interface NashState {
  presetId: NashPresetId;
  payoffs: PayoffMatrix2x2;
  p: number;
  q: number;
  dragging: boolean;
}

const INITIAL_PRESET = getNashPreset("matching-pennies");

export function NashPayoffMatrixScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [presetId, setPresetId] = useState<NashPresetId>(INITIAL_PRESET.id);
  const [payoffs, setPayoffs] = useState<PayoffMatrix2x2>(() =>
    clonePayoffs(INITIAL_PRESET.payoffs),
  );
  const [p, setP] = useState(0.5);
  const [q, setQ] = useState(0.5);
  const [editing, setEditing] = useState(false);

  const stateRef = useRef<NashState>({
    presetId: INITIAL_PRESET.id,
    payoffs: clonePayoffs(INITIAL_PRESET.payoffs),
    p: 0.5,
    q: 0.5,
    dragging: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({
      ctx,
      width: w,
      height: h,
      palette: P,
      lang: curLang,
    }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const meta = getNashPreset(st.presetId);
      const m = st.payoffs;
      const layout = computeNashLayout(w, h);
      const { ox, oy, size, toPx } = layout;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const drawSeg = (x1: number, y1: number, x2: number, y2: number) => {
        const [ax, ay] = toPx(x1, y1);
        const [bx, by] = toPx(x2, y2);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      };

      // Frame and subtle plot background
      ctx.save();
      ctx.fillStyle = P.isDark ? "rgba(255,255,255,0.02)" : "rgba(20,34,56,0.022)";
      ctx.fillRect(ox, oy, size, size);
      ctx.strokeStyle = P.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(ox + 0.5, oy + 0.5, size - 1, size - 1);

      // Quarter grid
      ctx.strokeStyle = P.rule;
      ctx.globalAlpha = 0.8;
      for (const t of [0.25, 0.5, 0.75]) {
        const [gx] = toPx(t, 0);
        const [, gy] = toPx(0, t);
        ctx.beginPath();
        ctx.moveTo(gx, oy + 6);
        ctx.lineTo(gx, oy + size - 6);
        ctx.moveTo(ox + 6, gy);
        ctx.lineTo(ox + size - 6, gy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Inner 0..1 boundary guide
      const [c00x, c00y] = toPx(0, 0);
      const [c11x, c11y] = toPx(1, 1);
      ctx.strokeStyle = P.rule;
      ctx.setLineDash([2, 3]);
      ctx.strokeRect(c11x, c11y, c00x - c11x, c00y - c11y);
      ctx.setLineDash([]);
      ctx.restore();

      // Tick labels + axis titles
      ctx.save();
      ctx.font = "11.5px ui-monospace, monospace";
      ctx.fillStyle = P.muted;
      ctx.textAlign = "center";
      for (const t of [0, 0.5, 1]) {
        const [px] = toPx(t, 0);
        ctx.fillText(t === 0 ? "0" : t === 1 ? "1" : "0.5", px, oy + size + 15);
      }
      ctx.textAlign = "right";
      for (const t of [0, 0.5, 1]) {
        const [, py] = toPx(0, t);
        ctx.fillText(t === 0 ? "0" : t === 1 ? "1" : "0.5", ox - 8, py + 3.5);
      }
      ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = P.muted;
      ctx.textAlign = "center";
      const xTitle =
        curLang === "en"
          ? `p = P(P1 plays ${meta.rowTop.en})`
          : `p = P1 选「${meta.rowTop.zh}」的概率`;
      ctx.fillText(xTitle, ox + size / 2, oy + size + 30);
      const yTitle =
        curLang === "en"
          ? `q = P(P2 plays ${meta.colLeft.en})`
          : `q = P2 选「${meta.colLeft.zh}」的概率`;
      ctx.save();
      ctx.translate(ox - 34, oy + size / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(yTitle, 0, 0);
      ctx.restore();
      ctx.restore();

      // ---- Player 1 best response BR₁(q) ----
      const k1 = m.a[0] - m.a[2] - m.a[1] + m.a[3];
      const c1 = m.a[1] - m.a[3];
      const qStar = br1SwitchQ(m);
      let br1Label: { x: number; y: number; anchor: "center" | "start" | "end"; dy: number } = {
        x: 0.5,
        y: 0.5,
        anchor: "center",
        dy: 0,
      };
      ctx.save();
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (Math.abs(k1) < 1e-9) {
        if (Math.abs(c1) < 1e-9) {
          ctx.setLineDash([5, 5]);
          drawSeg(0.5, 0, 0.5, 1);
          ctx.setLineDash([]);
          br1Label = { x: 0.5, y: 0.8, anchor: "start", dy: 0 };
        } else {
          const pVal = c1 > 0 ? 1 : 0;
          drawSeg(pVal, 0, pVal, 1);
          br1Label = {
            x: pVal,
            y: 0.7,
            anchor: pVal === 1 ? "end" : "start",
            dy: 0,
          };
        }
      } else if (qStar === null || qStar <= 1e-9 || qStar >= 1 - 1e-9) {
        const sign = k1 * 0.5 + c1;
        const pVal = sign > 0 ? 1 : sign < 0 ? 0 : 0.5;
        drawSeg(pVal, 0, pVal, 1);
        br1Label = {
          x: pVal,
          y: 0.7,
          anchor: pVal === 1 ? "end" : pVal === 0 ? "start" : "center",
          dy: 0,
        };
      } else {
        const leftSign = k1 * (qStar / 2) + c1;
        const rightSign = k1 * ((qStar + 1) / 2) + c1;
        const pLeft = leftSign > 0 ? 1 : 0;
        const pRight = rightSign > 0 ? 1 : 0;
        drawSeg(pLeft, 0, pLeft, qStar);
        drawSeg(pRight, qStar, pRight, 1);
        drawSeg(0, qStar, 1, qStar);
        br1Label = {
          x: 0.5,
          y: qStar,
          anchor: "center",
          dy: qStar > 0.86 ? 15 : -8,
        };
      }
      ctx.restore();

      // ---- Player 2 best response BR₂(p) ----
      const k2 = m.b[0] - m.b[1] - m.b[2] + m.b[3];
      const c2 = m.b[2] - m.b[3];
      const pStar = br2SwitchP(m);
      let br2Label: { x: number; y: number; anchor: "center" | "start" | "end"; dx: number; dy: number } = {
        x: 0.5,
        y: 0.5,
        anchor: "center",
        dx: 0,
        dy: 0,
      };
      ctx.save();
      ctx.strokeStyle = P.green;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (Math.abs(k2) < 1e-9) {
        if (Math.abs(c2) < 1e-9) {
          ctx.setLineDash([5, 5]);
          drawSeg(0, 0.5, 1, 0.5);
          ctx.setLineDash([]);
          br2Label = { x: 0.85, y: 0.5, anchor: "center", dx: 0, dy: -8 };
        } else {
          const qVal = c2 > 0 ? 1 : 0;
          drawSeg(0, qVal, 1, qVal);
          br2Label = {
            x: 0.72,
            y: qVal,
            anchor: "center",
            dx: 0,
            dy: qVal === 1 ? 15 : -8,
          };
        }
      } else if (pStar === null || pStar <= 1e-9 || pStar >= 1 - 1e-9) {
        const sign = k2 * 0.5 + c2;
        const qVal = sign > 0 ? 1 : sign < 0 ? 0 : 0.5;
        drawSeg(0, qVal, 1, qVal);
        const [, ly] = toPx(0.72, qVal);
        const insideBelow = ly < oy + size - 20;
        br2Label = {
          x: 0.72,
          y: qVal,
          anchor: "center",
          dx: 0,
          dy: insideBelow ? 15 : -8,
        };
      } else {
        const leftSign = k2 * (pStar / 2) + c2;
        const rightSign = k2 * ((pStar + 1) / 2) + c2;
        const qLeft = leftSign > 0 ? 1 : 0;
        const qRight = rightSign > 0 ? 1 : 0;
        drawSeg(0, qLeft, pStar, qLeft);
        drawSeg(pStar, qRight, 1, qRight);
        drawSeg(pStar, 0, pStar, 1);
        br2Label = {
          x: pStar,
          y: 0.5,
          anchor: pStar > 0.82 ? "end" : "start",
          dx: pStar > 0.82 ? -8 : 8,
          dy: 0,
        };
      }
      ctx.restore();

      // ---- Curve labels ----
      ctx.save();
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.textBaseline = "middle";
      const labelAt = (
        text: string,
        x: number,
        y: number,
        color: string,
        anchor: CanvasTextAlign,
        dx: number,
        dy: number,
      ) => {
        const [px, py] = toPx(x, y);
        ctx.textAlign = anchor;
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = P.pageSheet;
        ctx.lineJoin = "round";
        ctx.strokeText(text, px + dx, py + dy);
        ctx.fillStyle = color;
        ctx.fillText(text, px + dx, py + dy);
      };
      labelAt("BR₁(q)", br1Label.x, br1Label.y, P.blue, br1Label.anchor, 0, br1Label.dy);
      labelAt(
        "BR₂(p)",
        br2Label.x,
        br2Label.y,
        P.green,
        br2Label.anchor,
        br2Label.dx,
        br2Label.dy,
      );
      ctx.restore();

      // ---- Nash equilibria ----
      const equilibria = findNashEquilibria(m);
      ctx.save();
      for (const eq of equilibria) {
        const [px, py] = toPx(eq.p, eq.q);
        const outer = eq.kind === "mixed" ? 11.5 : 9.8;
        const inner = eq.kind === "mixed" ? 6.4 : 5.6;
        ctx.beginPath();
        ctx.arc(px, py, outer, 0, Math.PI * 2);
        ctx.strokeStyle = P.accent;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(px, py, inner, 0, Math.PI * 2);
        ctx.fillStyle = P.accent;
        ctx.fill();
        ctx.strokeStyle = P.pageSheet;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();

      // ---- Current mixed strategy (p, q) with guides ----
      const [hx, hy] = toPx(st.p, st.q);
      ctx.save();
      ctx.strokeStyle = P.purple;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.1;
      const [axisPx, axisPy] = toPx(st.p, 0);
      const [axisQx, axisQy] = toPx(0, st.q);
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(axisPx, axisPy);
      ctx.moveTo(hx, hy);
      ctx.lineTo(axisQx, axisQy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      // Axis read-out markers
      ctx.fillStyle = P.purple;
      ctx.beginPath();
      ctx.arc(axisPx, axisPy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(axisQx, axisQy, 3, 0, Math.PI * 2);
      ctx.fill();

      if (st.dragging) {
        ctx.beginPath();
        ctx.arc(hx, hy, 15, 0, Math.PI * 2);
        ctx.fillStyle = P.accentSoft;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(hx, hy, 9, 0, Math.PI * 2);
      ctx.strokeStyle = P.purple;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = P.purple;
      ctx.fill();
      ctx.restore();

      // ---- Equilibrium status badge (above the frame, clear of corner NE dots) ----
      const nash = isNashEquilibrium(m, st.p, st.q);
      const badgeText = nash
        ? curLang === "en"
          ? "Nash equilibrium"
          : "纳什均衡"
        : curLang === "en"
          ? "Not an equilibrium"
          : "非均衡";
      ctx.save();
      ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
      const tw = ctx.measureText(badgeText).width;
      const bw = tw + 18;
      const bh = 21;
      const bx = ox;
      const by = 4;
      const tone = nash ? P.green : P.faint;
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = P.pageSheet;
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1;
      const rr = 10.5;
      ctx.beginPath();
      ctx.moveTo(bx + rr, by);
      ctx.lineTo(bx + bw - rr, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + rr, rr);
      ctx.lineTo(bx + bw, by + bh - rr);
      ctx.arcTo(bx + bw, by + bh, bx + bw - rr, by + bh, rr);
      ctx.lineTo(bx + rr, by + bh);
      ctx.arcTo(bx, by + bh, bx, by + bh - rr, rr);
      ctx.lineTo(bx, by + rr);
      ctx.arcTo(bx, by, bx + rr, by, rr);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = tone;
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + 9, by + bh / 2 + 0.5);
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

  const applyPreset = (id: NashPresetId) => {
    const meta = getNashPreset(id);
    const st = stateRef.current;
    st.presetId = id;
    st.payoffs = clonePayoffs(meta.payoffs);
    st.p = 0.5;
    st.q = 0.5;
    setPresetId(id);
    setPayoffs(clonePayoffs(meta.payoffs));
    setP(0.5);
    setQ(0.5);
    loopRef.current?.kick();
  };

  const setMixing = (nextP: number, nextQ: number, snap: boolean) => {
    const st = stateRef.current;
    let np = clamp(nextP, 0, 1);
    let nq = clamp(nextQ, 0, 1);
    if (snap) {
      const eqs = findNashEquilibria(st.payoffs);
      let best: { p: number; q: number; d: number } | null = null;
      for (const eq of eqs) {
        const d = Math.hypot(eq.p - np, eq.q - nq);
        if (d <= NE_SNAP_RADIUS && (!best || d < best.d)) {
          best = { p: eq.p, q: eq.q, d };
        }
      }
      if (best) {
        np = best.p;
        nq = best.q;
      } else {
        np = Math.round(np * 1000) / 1000;
        nq = Math.round(nq * 1000) / 1000;
      }
    } else {
      np = Math.round(np * 1000) / 1000;
      nq = Math.round(nq * 1000) / 1000;
    }
    st.p = np;
    st.q = nq;
    setP(np);
    setQ(nq);
    loopRef.current?.kick();
  };

  const updatePayoff = (who: "a" | "b", index: 0 | 1 | 2 | 3, delta: number) => {
    const st = stateRef.current;
    const next = clonePayoffs(st.payoffs);
    next[who][index] = clamp(next[who][index] + delta, -9, 9);
    st.payoffs = next;
    setPayoffs(next);
    loopRef.current?.kick();
  };

  const pointerInfo = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const layout = computeNashLayout(rect.width, rect.height);
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const handlePx = layout.toPx(stateRef.current.p, stateRef.current.q);
    const distToHandle = Math.hypot(px - handlePx[0], py - handlePx[1]);
    const insideFrame =
      px >= layout.ox &&
      px <= layout.ox + layout.size &&
      py >= layout.oy &&
      py <= layout.oy + layout.size;
    const [wp, wq] = layout.fromPx(px, py);
    return { distToHandle, insideFrame, wp, wq };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = pointerInfo(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.distToHandle <= HIT_RADIUS_PX || hit.insideFrame) {
      stateRef.current.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (hit.insideFrame) setMixing(hit.wp, hit.wq, true);
      else loopRef.current?.kick();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!stateRef.current.dragging) return;
    const hit = pointerInfo(e.clientX, e.clientY);
    if (!hit) return;
    setMixing(hit.wp, hit.wq, true);
  };

  const endDrag = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      applyPreset(stateRef.current.presetId);
      return;
    }
    const delta = e.shiftKey ? 0.1 : 0.05;
    let dp = 0;
    let dq = 0;
    if (e.key === "ArrowLeft") dp = -delta;
    else if (e.key === "ArrowRight") dp = delta;
    else if (e.key === "ArrowUp") dq = delta;
    else if (e.key === "ArrowDown") dq = -delta;
    else return;
    e.preventDefault();
    setMixing(stateRef.current.p + dp, stateRef.current.q + dq, false);
  };

  const meta = getNashPreset(presetId);
  const [u1, u2] = expectedPayoffs(payoffs, p, q);
  const [r1, r2] = nashRegrets(payoffs, p, q);
  const nash = isNashEquilibrium(payoffs, p, q);
  const equilibria = findNashEquilibria(payoffs);
  const pureEqs = equilibria.filter((eq) => eq.kind === "pure");
  const mixedEqs = equilibria.filter((eq) => eq.kind === "mixed");

  const eqSummary =
    lang === "en"
      ? [
          pureEqs.length > 0 ? `${pureEqs.length} pure` : "no pure NE",
          ...mixedEqs.map((eq) => `mixed (p=${formatProb(eq.p)}, q=${formatProb(eq.q)})`),
        ].join(" · ")
      : [
          pureEqs.length > 0 ? `${pureEqs.length} 个纯策略均衡` : "无纯策略均衡",
          ...mixedEqs.map((eq) => `混合均衡 (p=${formatProb(eq.p)}, q=${formatProb(eq.q)})`),
        ].join(" · ");

  const probeText =
    lang === "en"
      ? `${nash ? "Nash equilibrium: neither player can gain by deviating alone" : `Best-response gains: P1 ${r1.toFixed(3)}, P2 ${r2.toFixed(3)}`} · Equilibria: ${eqSummary}`
      : `${nash ? "纳什均衡：双方均无单方面偏离收益" : `最佳反应偏离收益：P1 ${r1.toFixed(3)}，P2 ${r2.toFixed(3)}`} · 均衡：${eqSummary}`;

  const readoutText = `u₁(p, q) = ${u1.toFixed(3)} · u₂(p, q) = ${u2.toFixed(3)} · p = ${p.toFixed(2)} · q = ${q.toFixed(2)}`;

  const presetsMatch = payoffsEqual(payoffs, meta.payoffs);
  const noteZh = presetsMatch
    ? meta.noteZh
    : `自定义支付：拖动 (p, q) 或微调支付值，观察最佳反应曲线与均衡如何变化。`;
  const noteEn = presetsMatch
    ? meta.noteEn
    : "Custom payoffs: drag (p, q) or tweak the entries to watch best responses and equilibria shift.";

  const cellStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    minHeight: "30px",
    padding: "3px 8px",
    borderRadius: "8px",
    border: "1px solid var(--rule)",
    background: "var(--page-sheet)",
    fontFamily: "var(--mono)",
    fontSize: "0.8rem",
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  };

  const stepBtnStyle: CSSProperties = {
    minWidth: "28px",
    minHeight: "30px",
    padding: "0 7px",
    borderRadius: "7px",
    fontFamily: "var(--mono)",
    fontSize: "0.85rem",
    fontWeight: 700,
  };

  const renderCell = (index: 0 | 1 | 2 | 3) => {
    const aVal = payoffs.a[index];
    const bVal = payoffs.b[index];
    if (!editing) {
      return (
        <div style={cellStyle} key={`cell-${index}`}>
          <span style={{ color: C_BLUE, fontWeight: 700 }}>{aVal}</span>
          <span style={{ opacity: 0.45 }}>/</span>
          <span style={{ color: C_GREEN, fontWeight: 700 }}>{bVal}</span>
        </div>
      );
    }
    const stepper = (
      who: "a" | "b",
      val: number,
      color: string,
      zh: string,
      en: string,
    ) => (
      <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
        <button
          type="button"
          className={styles.btn}
          style={stepBtnStyle}
          onClick={() => updatePayoff(who, index, -1)}
          {...uiLabel(`减小${zh}`, `Decrease ${en}`)}
        >
          −
        </button>
        <span
          style={{
            color,
            fontWeight: 700,
            minWidth: "1.6em",
            textAlign: "center",
            fontSize: "0.82rem",
          }}
        >
          {val}
        </span>
        <button
          type="button"
          className={styles.btn}
          style={stepBtnStyle}
          onClick={() => updatePayoff(who, index, 1)}
          {...uiLabel(`增大${zh}`, `Increase ${en}`)}
        >
          +
        </button>
      </div>
    );
    return (
      <div
        style={{ ...cellStyle, flexDirection: "column", alignItems: "stretch", gap: "3px", padding: "4px 6px" }}
        key={`cell-${index}`}
      >
        {stepper("a", aVal, C_BLUE, `玩家 1 在格 ${index + 1} 的支付`, `Player 1 payoff in cell ${index + 1}`)}
        {stepper("b", bVal, C_GREEN, `玩家 2 在格 ${index + 1} 的支付`, `Player 2 payoff in cell ${index + 1}`)}
      </div>
    );
  };

  const labelStyle: CSSProperties = {
    fontSize: "0.74rem",
    color: "var(--muted)",
    whiteSpace: "nowrap",
    lineHeight: 1.2,
  };

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "2×2 博弈支付矩阵与混合策略最佳反应曲线",
        en: "2×2 Payoff Matrix & Mixed-Strategy Best-Response Curves",
      }}
      stageHeight={350}
      mobileStageHeight={350}
      headerControls={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
          <label className={styles.sliderLabel}>
            <span>p</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${p * 100}%` } as CSSProperties}
              min={0}
              max={1}
              step={0.01}
              value={p}
              onChange={(e) => setMixing(Number(e.target.value), stateRef.current.q, false)}
              {...uiLabel("调节玩家 1 选择上行的概率 p", "Adjust Player 1's probability p of choosing the top row")}
            />
            <span className={styles.sliderVal}>{p.toFixed(2)}</span>
          </label>
          <label className={styles.sliderLabel}>
            <span>q</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${q * 100}%` } as CSSProperties}
              min={0}
              max={1}
              step={0.01}
              value={q}
              onChange={(e) => setMixing(stateRef.current.p, Number(e.target.value), false)}
              {...uiLabel("调节玩家 2 选择左列的概率 q", "Adjust Player 2's probability q of choosing the left column")}
            />
            <span className={styles.sliderVal}>{q.toFixed(2)}</span>
          </label>
        </div>
      }
      toolbar={
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
            <div className={styles.btnGroup} role="group" {...uiLabel("博弈预设", "Game presets")}>
              {NASH_PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.btn}
                  aria-pressed={presetId === item.id && presetsMatch}
                  onClick={() => applyPreset(item.id)}
                >
                  <UiText zh={item.zh} en={item.en} />
                </button>
              ))}
            </div>
            <div className={styles.btnGroup}>
              <button
                type="button"
                className={styles.btn}
                aria-pressed={editing}
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? (
                  <UiText zh="完成调整" en="Done" />
                ) : (
                  <UiText zh="调整支付" en="Edit payoffs" />
                )}
              </button>
              <button
                type="button"
                className={styles.btn}
                onClick={() => applyPreset(presetId)}
              >
                <UiText zh="重置" en="Reset" />
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 14px" }}>
            <div
              role="group"
              {...uiLabel("支付矩阵：每格为玩家 1 支付 / 玩家 2 支付", "Payoff matrix: each cell shows Player 1 payoff / Player 2 payoff")}
              style={{
                display: "grid",
                gridTemplateColumns: "auto auto auto",
                gap: "4px 6px",
                alignItems: "center",
              }}
            >
              <span style={{ ...labelStyle, fontSize: "0.68rem", opacity: 0.85 }}>P1 / P2</span>
              <span style={{ ...labelStyle, textAlign: "center", fontWeight: 700 }}>
                <UiText zh={meta.colLeft.zh} en={meta.colLeft.en} />
              </span>
              <span style={{ ...labelStyle, textAlign: "center", fontWeight: 700 }}>
                <UiText zh={meta.colRight.zh} en={meta.colRight.en} />
              </span>
              <span style={{ ...labelStyle, fontWeight: 700, paddingRight: "4px" }}>
                <UiText zh={meta.rowTop.zh} en={meta.rowTop.en} />
              </span>
              {renderCell(0)}
              {renderCell(1)}
              <span style={{ ...labelStyle, fontWeight: 700, paddingRight: "4px" }}>
                <UiText zh={meta.rowBottom.zh} en={meta.rowBottom.en} />
              </span>
              {renderCell(2)}
              {renderCell(3)}
            </div>
            <p style={{ margin: 0, fontSize: "0.77rem", lineHeight: 1.55, color: "var(--muted)", flex: "1 1 220px", minWidth: 0 }}>
              <UiText zh={noteZh} en={noteEn} />
            </p>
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
          "2×2 博弈最佳反应曲线交互画布，拖动或点击设置混合策略概率 (p, q)，方向键微调，R 键重置",
          "Interactive 2×2 game best-response canvas; drag or click to set mixed-strategy probabilities (p, q), arrow keys nudge, R resets",
        )}
      />
    </InteractiveFrame>
  );
}
