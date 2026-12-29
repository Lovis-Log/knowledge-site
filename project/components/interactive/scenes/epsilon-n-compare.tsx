"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
  type CanvasLoopOptions,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  EPSILON_N_ALT_TERMS,
  EPSILON_N_LIMIT,
  EPSILON_N_MAX,
  EPSILON_N_MAX_TERMS,
  EPSILON_N_MIN,
  EPSILON_N_PRESETS,
  EPSILON_N_STEP,
  evaluateEpsilonNSnapshot,
  normalizeEpsilon,
  resolveEpsilonNConfig,
} from "./epsilon-n-compare-model";
import styles from "../interactive.module.css";
import localStyles from "./epsilon-n-compare.module.css";

interface HoverTarget {
  panel: "left" | "right";
  n: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface EpsilonLayout {
  stacked: boolean;
  gap: number;
  leftBox: Box;
  rightBox: Box;
  leftPlot: Box;
  rightPlot: Box;
}

/** Stacked layout matches the narrow-stage breakpoint; pointer mapping reuses the exact same boxes. */
const STACKED_BELOW = 480;
const LEFT_PAD = { l: 44, r: 14, t: 28, b: 28 };
const RIGHT_PAD = { l: 42, r: 14, t: 42, b: 24 };
/** Inner x padding so markers at n = 2/30 and n = 1/14 are never clipped by the plot rect. */
const LEFT_X_INSET = 8;
const RIGHT_X_INSET = 10;

function computeLayout(width: number, height: number): EpsilonLayout {
  const w = Math.max(120, Math.round(width));
  const h = Math.max(120, Math.round(height));
  const stacked = w < STACKED_BELOW;
  const gap = stacked ? 14 : 22;
  const leftBox = stacked
    ? { x: 0, y: 0, w, h: Math.floor(h * 0.54) }
    : { x: 0, y: 0, w: Math.floor(w * 0.6) - gap / 2, h };
  const rightBox = stacked
    ? { x: 0, y: leftBox.h + gap, w, h: h - leftBox.h - gap }
    : { x: leftBox.w + gap, y: 0, w: w - leftBox.w - gap, h };
  const leftPlot = {
    x: leftBox.x + LEFT_PAD.l,
    y: leftBox.y + LEFT_PAD.t,
    w: Math.max(40, leftBox.w - LEFT_PAD.l - LEFT_PAD.r),
    h: Math.max(40, leftBox.h - LEFT_PAD.t - LEFT_PAD.b),
  };
  const rightPlot = {
    x: rightBox.x + RIGHT_PAD.l,
    y: rightBox.y + RIGHT_PAD.t,
    w: Math.max(40, rightBox.w - RIGHT_PAD.l - RIGHT_PAD.r),
    h: Math.max(40, rightBox.h - RIGHT_PAD.t - RIGHT_PAD.b),
  };
  return { stacked, gap, leftBox, rightBox, leftPlot, rightPlot };
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius, cy);
  ctx.closePath();
}

export function EpsilonNCompareScene(props: SceneComponentProps) {
  const { sceneId, sceneContext, onFirstFrame, onError } = props;
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);
  const onFirstFrameRef = useRef(onFirstFrame);
  const onErrorRef = useRef(onError);
  onFirstFrameRef.current = onFirstFrame;
  onErrorRef.current = onError;

  const config = resolveEpsilonNConfig(sceneContext);
  const [eps, setEps] = useState<number>(config.initialEpsilon);
  const [hover, setHover] = useState<HoverTarget | null>(null);

  const stateRef = useRef({
    eps: config.initialEpsilon,
    comparisonCenter: config.comparisonCenter,
    hover: null as HoverTarget | null,
  });

  useEffect(() => {
    const nextConfig = resolveEpsilonNConfig(sceneContext);
    stateRef.current.eps = nextConfig.initialEpsilon;
    stateRef.current.comparisonCenter = nextConfig.comparisonCenter;
    stateRef.current.hover = null;
    setEps(nextConfig.initialEpsilon);
    setHover(null);
    loopRef.current?.kick();
  }, [sceneContext?.book, sceneContext?.chapter]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      // Single authoritative snapshot: both panels, threshold line, and point classes
      // share the exact same ε and integer threshold N (no lagging animation desync).
      const snap = evaluateEpsilonNSnapshot(
        st.eps,
        st.comparisonCenter,
        EPSILON_N_MAX_TERMS,
        EPSILON_N_ALT_TERMS,
      );
      const N = snap.thresholdN;
      const layout = computeLayout(w, h);

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      // ---- Panel 1: Convergent Ex. 1 sequence ----
      {
        const { leftBox, leftPlot } = layout;
        const pw = leftPlot.w;
        const ph = leftPlot.h;
        const x0 = leftPlot.x;
        const y0 = leftPlot.y;
        const ymin = 0.0;
        const ymax = 0.7;
        const X = (n: number) => x0 + LEFT_X_INSET + (n / EPSILON_N_MAX_TERMS) * (pw - 2 * LEFT_X_INSET);
        const Y = (v: number) => y0 + ((ymax - v) / (ymax - ymin)) * ph;

        const yTop = Y(snap.upperBound);
        const yBot = Y(snap.lowerBound);
        const yMid = Y(EPSILON_N_LIMIT);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, pw, ph);
        ctx.clip();

        // Open ε-band (1/3 − ε, 1/3 + ε)
        ctx.fillStyle = P.gold;
        ctx.globalAlpha = P.isDark ? 0.19 : 0.23;
        ctx.fillRect(x0, yTop, pw, yBot - yTop);

        ctx.globalAlpha = 0.88;
        ctx.strokeStyle = P.accent;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x0, yTop);
        ctx.lineTo(x0 + pw, yTop);
        ctx.moveTo(x0, yBot);
        ctx.lineTo(x0 + pw, yBot);
        ctx.stroke();
        ctx.setLineDash([]);

        // Limit line y = 1/3
        ctx.strokeStyle = P.blue;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x0, yMid);
        ctx.lineTo(x0 + pw, yMid);
        ctx.stroke();

        // Exact integer threshold line x = N (never interpolated between integers)
        const gateN = Math.min(EPSILON_N_MAX_TERMS, N);
        const xGate = X(gateN);
        ctx.strokeStyle = P.danger;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1.65;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(xGate, y0);
        ctx.lineTo(xGate, y0 + ph);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sequence terms n = 2..30 with shape + color differentiation
        for (const term of snap.ex1Terms) {
          const px = X(term.n);
          const py = Y(term.value);
          const isHover = st.hover?.panel === "left" && st.hover.n === term.n;

          if (isHover) {
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(px, yMid);
            ctx.lineTo(px, py);
            ctx.stroke();
          }

          ctx.globalAlpha = isHover ? 1 : 0.94;
          if (!term.inside) {
            // Outside open band: diamond
            drawDiamond(ctx, px, py, isHover ? 6.4 : 4.7);
            ctx.fillStyle = P.danger;
            ctx.fill();
            ctx.strokeStyle = P.pageSheet;
            ctx.lineWidth = 1.3;
            ctx.stroke();
          } else if (term.afterThreshold) {
            // After threshold N and inside band: solid circle
            ctx.beginPath();
            ctx.arc(px, py, isHover ? 5.8 : 4.0, 0, Math.PI * 2);
            ctx.fillStyle = P.blue;
            ctx.fill();
            ctx.strokeStyle = P.pageSheet;
            ctx.lineWidth = 1.3;
            ctx.stroke();
          } else {
            // Inside band before threshold N: ring circle
            ctx.beginPath();
            ctx.arc(px, py, isHover ? 5.6 : 4.1, 0, Math.PI * 2);
            ctx.fillStyle = P.pageSheet;
            ctx.fill();
            ctx.strokeStyle = P.green;
            ctx.lineWidth = isHover ? 2.4 : 1.9;
            ctx.stroke();
          }
        }
        ctx.restore();

        // Axes & labels
        ctx.save();
        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + ph);
        ctx.lineTo(x0 + pw, y0 + ph);
        ctx.stroke();

        const titleSpace = leftBox.w - LEFT_PAD.l - 8;
        ctx.textAlign = "left";
        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        const titleLong =
          curLang === "en"
            ? "Ex.1: xₙ = (n²−n+2)/(3n²+2n−4) → 1/3"
            : "例 1：xₙ = (n²−n+2)/(3n²+2n−4) → 1/3";
        const titleShort = curLang === "en" ? "Ex.1: xₙ → 1/3" : "例 1：xₙ → 1/3";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          ctx.measureText(titleLong).width <= titleSpace ? titleLong : titleShort,
          x0,
          leftBox.y + 17,
        );

        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.textAlign = "right";
        ctx.fillText("1/3", x0 - 6, yMid + 4);
        ctx.textAlign = "center";
        ctx.fillText("n", x0 - 12, y0 + ph + 16);
        for (const tick of [5, 10, 15, 20, 25, 30]) {
          ctx.fillText(String(tick), X(tick), y0 + ph + 16);
        }

        // Threshold tag (exact integer)
        ctx.fillStyle = P.danger;
        ctx.font = "600 11px ui-monospace, monospace";
        const gateText = N > EPSILON_N_MAX_TERMS ? `N=${N}→` : `N=${N}`;
        const tagW = ctx.measureText(gateText).width;
        const onRight = xGate + 6 + tagW <= x0 + pw - 2;
        ctx.textAlign = onRight ? "left" : "right";
        ctx.fillText(gateText, onRight ? xGate + 6 : xGate - 6, y0 + 14);

        // Finite-sample scope cue
        ctx.textAlign = "right";
        ctx.font = "10.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.faint;
        ctx.fillText(
          curLang === "en" ? "First 30 terms (tail by proof)" : "仅画前 30 项（尾部由证明保证）",
          x0 + pw - 2,
          y0 + ph - 6,
        );
        ctx.restore();
      }

      // Panel divider
      ctx.save();
      ctx.strokeStyle = P.rule;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      if (layout.stacked) {
        const dy = layout.leftBox.h + layout.gap / 2;
        ctx.moveTo(14, dy);
        ctx.lineTo(w - 14, dy);
      } else {
        const dx = layout.leftBox.w + layout.gap / 2;
        ctx.moveTo(dx, 14);
        ctx.lineTo(dx, h - 14);
      }
      ctx.stroke();
      ctx.restore();

      // ---- Panel 2: (−1)ⁿ diverging contrast ----
      {
        const { rightBox, rightPlot } = layout;
        const pw = rightPlot.w;
        const ph = rightPlot.h;
        const x0 = rightPlot.x;
        const y0 = rightPlot.y;
        const ymax = 1.52;
        const ymin = -1.48;
        const X = (n: number) => x0 + RIGHT_X_INSET + (n / EPSILON_N_ALT_TERMS) * (pw - 2 * RIGHT_X_INSET);
        const Y = (v: number) => y0 + ((ymax - v) / (ymax - ymin)) * ph;

        const center = snap.contrast.center;
        const yTop = Y(snap.contrast.upper);
        const yBot = Y(snap.contrast.lower);
        const yCenter = Y(center);
        const bandLabel =
          center === 1 ? "(1−ε, 1+ε)" : "(−ε, +ε)";

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0, pw, ph);
        ctx.clip();

        // Open band around candidate center (1 ± ε for Ch04, 0 ± ε for legacy chapters)
        ctx.fillStyle = P.gold;
        ctx.globalAlpha = P.isDark ? 0.2 : 0.24;
        ctx.fillRect(x0, yTop, pw, yBot - yTop);

        ctx.globalAlpha = 0.88;
        ctx.strokeStyle = P.accent;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x0, yTop);
        ctx.lineTo(x0 + pw, yTop);
        ctx.moveTo(x0, yBot);
        ctx.lineTo(x0 + pw, yBot);
        ctx.stroke();
        ctx.setLineDash([]);

        // Candidate center line (+1 or 0)
        if (center === 1) {
          ctx.strokeStyle = P.blue;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(x0, yCenter);
          ctx.lineTo(x0 + pw, yCenter);
          ctx.stroke();
        }

        // Reference axis y = 0 (always kept as reference)
        ctx.globalAlpha = 1;
        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x0, Y(0));
        ctx.lineTo(x0 + pw, Y(0));
        ctx.stroke();

        // Terms n = 1..14: solid circle for inside, diamond for outside (shape + text, never color alone)
        for (const term of snap.contrast.terms) {
          const px = X(term.n);
          const py = Y(term.value);
          const isHover = st.hover?.panel === "right" && st.hover.n === term.n;
          ctx.globalAlpha = isHover ? 1 : 0.95;

          if (term.inside) {
            ctx.beginPath();
            ctx.arc(px, py, isHover ? 5.8 : 4.2, 0, Math.PI * 2);
            ctx.fillStyle = P.blue;
            ctx.fill();
            ctx.strokeStyle = P.pageSheet;
            ctx.lineWidth = 1.3;
            ctx.stroke();
          } else {
            drawDiamond(ctx, px, py, isHover ? 6.4 : 4.8);
            ctx.fillStyle = P.danger;
            ctx.fill();
            ctx.strokeStyle = P.pageSheet;
            ctx.lineWidth = 1.3;
            ctx.stroke();
          }
        }
        ctx.restore();

        // Vertical axis, ticks, header and callouts
        ctx.save();
        ctx.strokeStyle = P.lineStrong;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y0 + ph);
        ctx.stroke();

        const headerSpace = rightBox.w - RIGHT_PAD.l - 8;
        ctx.textAlign = "left";
        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        const titleLong =
          center === 1
            ? curLang === "en"
              ? "Contrast (−1)ⁿ: test candidate +1"
              : "发散对照 (−1)ⁿ：检验候选极限 +1"
            : curLang === "en"
              ? "Contrast (−1)ⁿ: band about 0"
              : "发散对照 (−1)ⁿ：中心 0 邻域";
        const titleShort =
          center === 1
            ? curLang === "en"
              ? "Contrast (−1)ⁿ → +1"
              : "发散对照 (−1)ⁿ → +1"
            : curLang === "en"
              ? "Contrast (−1)ⁿ → 0"
              : "发散对照 (−1)ⁿ → 0";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          ctx.measureText(titleLong).width <= headerSpace ? titleLong : titleShort,
          x0,
          rightBox.y + 16,
        );

        ctx.font = "10.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.muted;
        const subLong =
          center === 1
            ? curLang === "en"
              ? `Open band (1−ε, 1+ε), centre +1`
              : "开带 (1−ε, 1+ε) · 中心线 +1"
            : curLang === "en"
              ? "Open band (−ε, +ε), centre 0"
              : "开带 (−ε, +ε) · 中心线 0";
        const subShort =
          center === 1
            ? curLang === "en"
              ? "Open (1−ε, 1+ε), +1"
              : "开带 (1−ε, 1+ε) 中心 +1"
            : curLang === "en"
              ? "Open (−ε, +ε), 0"
              : "开带 (−ε, +ε) 中心 0";
        ctx.fillText(
          ctx.measureText(subLong).width <= headerSpace ? subLong : subShort,
          x0,
          rightBox.y + 32,
        );

        ctx.font = "11px ui-monospace, monospace";
        ctx.fillStyle = center === 1 ? P.blue : P.muted;
        ctx.textAlign = "right";
        ctx.fillText("+1", x0 - 6, Y(1) + 4);
        ctx.fillStyle = P.muted;
        ctx.fillText("0", x0 - 6, Y(0) + 4);
        ctx.fillText("−1", x0 - 6, Y(-1) + 4);

        ctx.textAlign = "center";
        for (const tick of [2, 6, 10, 14]) {
          ctx.fillText(String(tick), X(tick), y0 + ph + 15);
        }

        // Open-interval & membership callouts (shape + text)
        const calloutSpace = pw - 6;
        const fit = (longText: string, shortText: string) =>
          ctx.measureText(longText).width <= calloutSpace ? longText : shortText;
        ctx.font = "600 10.5px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "right";
        if (center === 1) {
          ctx.fillStyle = P.blue;
          const evenText =
            curLang === "en"
              ? fit(`● Even +1 in band ${snap.contrast.insideCount}/14`, `● Even in ${snap.contrast.insideCount}/14`)
              : fit(`● 偶项恒 +1 入带 ${snap.contrast.insideCount}/14`, `● 偶项入带 ${snap.contrast.insideCount}/14`);
          ctx.fillText(evenText, x0 + pw - 2, Math.max(y0 + 14, yBot + 14));
          ctx.fillStyle = P.danger;
          const oddText =
            curLang === "en"
              ? fit(`◆ Odd −1 outside ${snap.contrast.outsideCount}/14`, `◆ Odd out ${snap.contrast.outsideCount}/14`)
              : fit(`◆ 奇项恒 −1 出带 ${snap.contrast.outsideCount}/14`, `◆ 奇项出带 ${snap.contrast.outsideCount}/14`);
          ctx.fillText(oddText, x0 + pw - 2, Y(-1) - 10);
          ctx.fillStyle = P.danger;
          const subseqText =
            curLang === "en"
              ? fit("Odd/even → −1, +1: no limit exists", "Subseq. −1, +1: no limit")
              : fit("奇偶子列恒 −1、+1 ⇒ 排除所有极限", "子列 −1、+1 ⇒ 无极限");
          ctx.fillText(subseqText, x0 + pw - 2, y0 + ph - 4);
        } else {
          ctx.fillStyle = P.danger;
          const outsideText =
            curLang === "en"
              ? fit(`◆ Outside ${bandLabel}: ${snap.contrast.outsideCount}/14`, `◆ All ${snap.contrast.outsideCount}/14 outside`)
              : fit(`◆ 全部在带外 ${snap.contrast.outsideCount}/14`, `◆ 全在带外 ${snap.contrast.outsideCount}/14`);
          ctx.fillText(outsideText, x0 + pw - 2, Y(-1) - 10);
        }
        ctx.restore();
      }

      return false;
    };

    const loopOptions: CanvasLoopOptions = {
      onFirstFrame: () => onFirstFrameRef.current?.(),
    };
    // Legacy mounts have no error handler: keep createCanvasLoop's visible error path.
    if (onErrorRef.current) {
      loopOptions.onError = (err: unknown) => onErrorRef.current?.(err);
    }
    const loop = createCanvasLoop(canvas, draw, loopOptions);
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  const updateEps = (next: number) => {
    const clamped = normalizeEpsilon(next, config.initialEpsilon);
    stateRef.current.eps = clamped;
    setEps(clamped);
    loopRef.current?.kick();
  };

  const clearHover = () => {
    if (stateRef.current.hover !== null) {
      stateRef.current.hover = null;
      setHover(null);
      loopRef.current?.kick();
    }
  };

  const handlePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const layout = computeLayout(rect.width, rect.height);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { leftBox, rightBox, leftPlot, rightPlot } = layout;

    if (
      x >= leftPlot.x - 8 &&
      x <= leftPlot.x + leftPlot.w + 8 &&
      y >= leftBox.y &&
      y <= leftBox.y + leftBox.h
    ) {
      const n = clamp(
        Math.round(
          ((x - (leftPlot.x + LEFT_X_INSET)) / (leftPlot.w - 2 * LEFT_X_INSET)) * EPSILON_N_MAX_TERMS,
        ),
        2,
        EPSILON_N_MAX_TERMS,
      );
      if (stateRef.current.hover?.panel !== "left" || stateRef.current.hover.n !== n) {
        const nextHover: HoverTarget = { panel: "left", n };
        stateRef.current.hover = nextHover;
        setHover(nextHover);
        loopRef.current?.kick();
      }
      return;
    }

    if (
      x >= rightPlot.x - 8 &&
      x <= rightPlot.x + rightPlot.w + 8 &&
      y >= rightBox.y &&
      y <= rightBox.y + rightBox.h
    ) {
      const n = clamp(
        Math.round(
          ((x - (rightPlot.x + RIGHT_X_INSET)) / (rightPlot.w - 2 * RIGHT_X_INSET)) * EPSILON_N_ALT_TERMS,
        ),
        1,
        EPSILON_N_ALT_TERMS,
      );
      if (stateRef.current.hover?.panel !== "right" || stateRef.current.hover.n !== n) {
        const nextHover: HoverTarget = { panel: "right", n };
        stateRef.current.hover = nextHover;
        setHover(nextHover);
        loopRef.current?.kick();
      }
      return;
    }

    clearHover();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const step = e.shiftKey ? EPSILON_N_STEP * 4 : EPSILON_N_STEP;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      updateEps(eps - step);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      updateEps(eps + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      updateEps(EPSILON_N_MIN);
    } else if (e.key === "End") {
      e.preventDefault();
      updateEps(EPSILON_N_MAX);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      updateEps(config.initialEpsilon);
    }
  };

  const snap = evaluateEpsilonNSnapshot(
    eps,
    config.comparisonCenter,
    EPSILON_N_MAX_TERMS,
    EPSILON_N_ALT_TERMS,
  );
  const pct = ((snap.eps - EPSILON_N_MIN) / (EPSILON_N_MAX - EPSILON_N_MIN)) * 100;
  const gateN = snap.thresholdN;
  const tightN = snap.tightSufficientN;
  const isCh04 = config.comparisonCenter === 1;

  let probeText: string;
  if (hover?.panel === "left") {
    const sample = snap.ex1Terms.find((t) => t.n === hover.n);
    if (sample) {
      probeText =
        lang === "en"
          ? `Ex. 1, n = ${sample.n}: xₙ = ${sample.value.toFixed(4)}, |xₙ − 1/3| = ${sample.error.toFixed(4)} ${sample.inside ? "< ε (in band)" : "≥ ε (outside)"} · ${sample.afterThreshold ? `n > N (${gateN})` : `n ≤ N (${gateN})`}`
          : `例 1，n = ${sample.n}：xₙ = ${sample.value.toFixed(4)}，|xₙ − 1/3| = ${sample.error.toFixed(4)} ${sample.inside ? "< ε（带内）" : "≥ ε（带外）"}，${sample.afterThreshold ? `满足 n > N=${gateN}` : `尚未超过 N=${gateN}`}`;
    } else {
      probeText = "";
    }
  } else if (hover?.panel === "right") {
    const sample = snap.contrast.terms.find((t) => t.n === hover.n);
    if (sample) {
      const centerStr = snap.contrast.center === 1 ? "+1" : "0";
      const valStr = sample.value > 0 ? "+1" : "−1";
      probeText =
        lang === "en"
          ? `Contrast, n = ${sample.n} (${sample.parity}): (−1)ⁿ = ${valStr}, |aₙ − ${centerStr}| = ${sample.distance.toFixed(2)} ${sample.inside ? "< ε (in band)" : "≥ ε (outside)"}`
          : `发散对照，n = ${sample.n}（${sample.parity === "even" ? "偶项" : "奇项"}）：(−1)ⁿ = ${valStr}，与 ${centerStr} 距离 ${sample.distance.toFixed(2)} ${sample.inside ? "< ε（带内）" : "≥ ε（带外）"}`;
    } else {
      probeText = "";
    }
  } else if (isCh04) {
    probeText =
      lang === "en"
        ? `Proof sufficient threshold N = ${gateN} (N = ${tightN} also suffices; threshold is not unique). Right panel tests candidate +1 with the open band (1−ε, 1+ε): even terms stay inside (${snap.contrast.insideCount}/14), odd terms stay outside (${snap.contrast.outsideCount}/14). Odd and even subsequences are constantly −1 and +1, ruling out every candidate limit.`
        : `沿用证明的充分门限 N = ${gateN}（取 ${tightN} 也足够，门限不唯一）。右图以开带 (1−ε, 1+ε) 检验候选极限 +1：偶项恒为 +1 入带 ${snap.contrast.insideCount}/14，奇项恒为 −1 出带 ${snap.contrast.outsideCount}/14；奇、偶子列分别恒为 −1 与 +1，排除一切候选极限。`;
  } else {
    probeText =
      lang === "en"
        ? `Proof sufficient threshold N = ${gateN} (N = ${tightN} also suffices). Right panel tests centre 0 (${snap.contrast.insideCount}/14 in band). Hover or tap points to inspect errors; arrow keys adjust ε.`
        : `沿用证明的充分门限 N = ${gateN}（取 ${tightN} 也足够，门限不唯一）。右图以 0 为中心（前 14 项入带 ${snap.contrast.insideCount}/14）。悬停或点按点列查看误差，方向键调节 ε。`;
  }

  const readoutText =
    lang === "en"
      ? `ε = ${snap.eps.toFixed(3)} · Sufficient N = ${gateN} (n > ${gateN}) · ${isCh04 ? "candidate +1" : "centre 0"} band ${snap.contrast.insideCount}/14`
      : `ε = ${snap.eps.toFixed(3)} · 充分门限 N = ${gateN}（n > ${gateN}）· ${isCh04 ? "候选 +1" : "中心 0"} 带内 ${snap.contrast.insideCount}/14`;

  const sliderValueText =
    lang === "en"
      ? `epsilon ${snap.eps.toFixed(3)}, proof sufficient threshold N equals ${gateN}, ${isCh04 ? "candidate +1" : "centre 0"} band contains ${snap.contrast.insideCount} of 14 terms`
      : `ε 等于 ${snap.eps.toFixed(3)}，沿用证明的充分门限 N 等于 ${gateN}，${isCh04 ? "候选 +1" : "中心 0"} 带内前 14 项中 ${snap.contrast.insideCount} 项`;

  const canvasLabel = isCh04
    ? "例 1 数列收敛带与 (−1)ⁿ 候选极限 +1 对照交互图，方向键可调节 ε，Home/End 到边界，R 键重置"
    : "例 1 数列收敛带与 (−1)ⁿ 发散数列对照交互图，方向键可调节 ε，Home/End 到边界，R 键重置";
  const canvasLabelEn = isCh04
    ? "Interactive ε-N convergence band and (−1)ⁿ contrast testing candidate +1; arrow keys adjust ε, Home/End for bounds, R resets"
    : "Interactive ε-N convergence band vs diverging sequence; arrow keys adjust ε, Home/End for bounds, R resets";

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "例 1 收敛带 vs (−1)ⁿ 发散对照",
        en: "Ex. 1 ε–N Band vs (−1)ⁿ Divergence",
      }}
      stageHeight={320}
      mobileStageHeight={420}
      headerControls={
        <>
          <label className={styles.sliderLabel}>
            <span>ε</span>
            <input
              type="range"
              className={styles.slider}
              style={{ "--pct": `${pct}%` } as CSSProperties}
              min={EPSILON_N_MIN}
              max={EPSILON_N_MAX}
              step={EPSILON_N_STEP}
              value={snap.eps}
              aria-valuetext={sliderValueText}
              onChange={(e) => updateEps(Number(e.target.value))}
              {...uiLabel("调节误差半径 ε", "Adjust tolerance ε")}
            />
            <span className={styles.sliderVal}>{snap.eps.toFixed(3)}</span>
          </label>
          <div
            className={localStyles.presetRow}
            role="group"
            {...uiLabel("常用精度 ε", "Preset ε values")}
          >
            {EPSILON_N_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={styles.btn}
                aria-pressed={Math.abs(snap.eps - preset) < 1e-6}
                onClick={() => updateEps(preset)}
              >
                {preset.toFixed(2)}
              </button>
            ))}
            <button
              type="button"
              className={styles.btn}
              onClick={() => updateEps(config.initialEpsilon)}
            >
              <UiText zh="重置" en="Reset" />
            </button>
          </div>
        </>
      }
      probe={probeText}
      readout={<span className={localStyles.readoutTabular}>{readoutText}</span>}
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${localStyles.canvasTouch}`}
        onPointerMove={(e) => handlePointer(e.clientX, e.clientY)}
        onPointerDown={(e) => handlePointer(e.clientX, e.clientY)}
        onPointerCancel={clearHover}
        onPointerLeave={clearHover}
        onKeyDown={handleKeyDown}
        {...uiLabel(canvasLabel, canvasLabelEn)}
      />
    </InteractiveFrame>
  );
}
