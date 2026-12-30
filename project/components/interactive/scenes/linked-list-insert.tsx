"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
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
  getLinkedListInsertState,
  type InsertMode,
  type ListNodeId,
} from "./scene-math";
import styles from "../interactive.module.css";

export function LinkedListInsertScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [mode, setMode] = useState<InsertMode>("correct");
  const [step, setStep] = useState<0 | 1 | 2>(0);

  const snap = getLinkedListInsertState(mode, step);

  // Smoothly interpolate pointer arrow states independently so wrong mode never crosses S->C
  const stateRef = useRef({
    snap,
    bToS: 0, // 0 = B->C, 1 = B->S
    sToC: 0, // 0..1 (only used in correct mode)
    sToSelf: 0, // 0..1 (only used in wrong mode)
  });

  stateRef.current.snap = snap;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawArrowHead = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      angle: number,
      color: string,
    ) => {
      const size = 8;
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - size * Math.cos(angle - 0.45), y - size * Math.sin(angle - 0.45));
      ctx.lineTo(x - size * Math.cos(angle + 0.45), y - size * Math.sin(angle + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const wrapBannerText = (
      ctx: CanvasRenderingContext2D,
      text: string,
      maxWidth: number,
    ): string[] => {
      if (ctx.measureText(text).width <= maxWidth) return [text];

      const commentIdx = text.indexOf(" //");
      if (commentIdx > 0) {
        const first = text.slice(0, commentIdx).trimEnd();
        const second = text.slice(commentIdx).trimStart();
        if (
          ctx.measureText(first).width <= maxWidth &&
          ctx.measureText(second).width <= maxWidth
        ) {
          return [first, second];
        }
      }

      const lines: string[] = [];
      let rest = text.trim();
      while (rest.length > 0 && lines.length < 3) {
        if (ctx.measureText(rest).width <= maxWidth) {
          lines.push(rest);
          break;
        }
        let splitAt = -1;
        for (let i = 1; i <= rest.length; i++) {
          if (ctx.measureText(rest.slice(0, i)).width > maxWidth) break;
          const ch = rest[i - 1];
          if (ch === " " || ch === "，" || ch === "," || ch === "：" || ch === ";" || ch === "；") {
            splitAt = i;
          }
        }
        if (splitAt <= 0) {
          let fit = 1;
          while (fit < rest.length && ctx.measureText(rest.slice(0, fit + 1)).width <= maxWidth) {
            fit++;
          }
          splitAt = fit;
        }
        lines.push(rest.slice(0, splitAt).trimEnd());
        rest = rest.slice(splitAt).trimStart();
      }
      return lines;
    };

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const cur = st.snap;
      const targetBToS = cur.nextOf.B === "S" ? 1 : 0;
      const targetSToC = cur.mode === "correct" && cur.nextOf.S === "C" ? 1 : 0;
      const targetSToSelf = cur.mode === "wrong" && cur.nextOf.S === "S" ? 1 : 0;

      let moving = false;
      if (expDecay(st, "bToS", targetBToS, dt, 14)) moving = true;
      if (expDecay(st, "sToC", targetSToC, dt, 14)) moving = true;
      if (expDecay(st, "sToSelf", targetSToSelf, dt, 14)) moving = true;

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const nodeW = w < 440 ? 68 : 88;
      const nodeH = 38;
      const margin = w < 440 ? 14 : 30;
      const bannerFont =
        w < 440 ? "600 11px ui-monospace, monospace" : "600 12px ui-monospace, monospace";
      const bannerText = curLang === "en" ? cur.codeLineEn : cur.codeLineZh;

      ctx.save();
      ctx.font = bannerFont;
      const bannerLines = wrapBannerText(ctx, bannerText, Math.max(120, w - margin * 2));
      const bannerLineH = w < 440 ? 15 : 16;
      const bannerFirstY = bannerLines.length > 1 ? 18 : 22;
      const bannerBottom = bannerFirstY + (bannerLines.length - 1) * bannerLineH + 4;
      ctx.fillStyle = cur.mode === "wrong" && cur.step > 0 ? P.danger : P.accentInk;
      bannerLines.forEach((line, i) => {
        ctx.fillText(line, margin, bannerFirstY + i * bannerLineH);
      });
      ctx.restore();

      const rowTop = Math.max(Math.round(h * 0.31), bannerBottom + 42);
      const rowBot = Math.min(h - 38, Math.max(Math.round(h * 0.74), rowTop + 88));
      const span = Math.max(180, w - margin * 2 - nodeW);

      const pos: Record<ListNodeId, { x: number; y: number }> = {
        A: { x: margin, y: rowTop },
        B: { x: margin + span * 0.44, y: rowTop },
        C: { x: margin + span * 0.92, y: rowTop },
        S: { x: margin + span * 0.68, y: rowBot },
      };

      const drawNode = (
        id: ListNodeId,
        dataText: string,
        ptrTag: string | null,
        orphaned: boolean,
        highlight: boolean,
      ) => {
        const { x, y } = pos[id];
        ctx.save();
        ctx.globalAlpha = orphaned ? 0.52 : 1;
        ctx.fillStyle = highlight ? P.accentSoft : P.surface;
        ctx.strokeStyle = orphaned ? P.danger : highlight ? P.accent : P.lineStrong;
        ctx.lineWidth = highlight ? 2.2 : 1.5;
        if (orphaned) ctx.setLineDash([4, 3]);

        ctx.beginPath();
        ctx.roundRect(x, y - nodeH / 2, nodeW, nodeH, 7);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        // Data | next divider
        const splitX = x + nodeW * 0.58;
        ctx.strokeStyle = P.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(splitX, y - nodeH / 2);
        ctx.lineTo(splitX, y + nodeH / 2);
        ctx.stroke();

        ctx.font = "700 13px ui-monospace, monospace";
        ctx.fillStyle = P.ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(dataText, x + nodeW * 0.29, y);

        ctx.font = "11.5px ui-monospace, monospace";
        ctx.fillStyle = P.muted;
        ctx.fillText("next", splitX + (nodeW * 0.42) / 2, y);

        if (ptrTag) {
          ctx.font = "700 11px ui-monospace, monospace";
          ctx.fillStyle = id === "S" ? P.blue : P.accentInk;
          const tagY = id === "S" ? y + nodeH / 2 + 15 : y - nodeH / 2 - 13;
          ctx.fillText(ptrTag, x + nodeW / 2, tagY);
        }

        if (orphaned) {
          ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
          ctx.fillStyle = P.danger;
          ctx.fillText(
            curLang === "en" ? "Leaked!" : "孤立断链!",
            x + nodeW / 2,
            y - nodeH / 2 - 13,
          );
        }
        ctx.restore();
      };

      // Draw nodes
      drawNode("A", "A", "head", false, false);
      drawNode("B", "B", "p", false, true);
      drawNode("C", "C", null, cur.orphaned.includes("C"), false);
      drawNode("S", "S", "s (new)", false, cur.step > 0);

      // 1. Static A -> B arrow
      {
        const x1 = pos.A.x + nodeW;
        const y1 = pos.A.y;
        const x2 = pos.B.x - 2;
        const y2 = pos.B.y;
        ctx.save();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        drawArrowHead(ctx, x2, y2, 0, P.ink);
        ctx.restore();
      }

      // 2. Dynamic B->next arrow (interpolates from C left-edge to S top-edge)
      {
        const sx = pos.B.x + nodeW;
        const sy = pos.B.y;
        const t = st.bToS;
        const cxEnd = pos.C.x - 2;
        const cyEnd = pos.C.y;
        const sxEnd = pos.S.x + nodeW * 0.25;
        const syEnd = pos.S.y - nodeH / 2 - 2;

        const ex = cxEnd + (sxEnd - cxEnd) * t;
        const ey = cyEnd + (syEnd - cyEnd) * t;
        const cpx = sx + (ex - sx) * 0.55;
        const cpy = sy + (ey - sy) * 0.15;

        const color =
          cur.mode === "wrong" && cur.step > 0 ? P.danger : t > 0.5 ? P.green : P.ink;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, ex, ey);
        ctx.stroke();
        const angle = Math.atan2(ey - cpy, ex - cpx);
        drawArrowHead(ctx, ex, ey, angle, color);
        ctx.restore();
      }

      // 3. Dynamic S->next arrow (nullptr vs S->C in correct mode vs S->S self-loop in wrong mode)
      {
        const sx = pos.S.x + nodeW;
        const sy = pos.S.y;
        ctx.save();
        if (cur.mode === "correct" && (cur.nextOf.S === "C" || st.sToC > 0.25)) {
          const ex = pos.C.x + nodeW * 0.35;
          const ey = pos.C.y + nodeH / 2 + 2;
          const cpx = sx + 22;
          const cpy = sy;
          ctx.globalAlpha = clamp(st.sToC, 0.2, 1);
          ctx.strokeStyle = P.blue;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cpx, cpy, ex, ey);
          ctx.stroke();
          drawArrowHead(ctx, ex, ey, Math.atan2(ey - cpy, ex - cpx), P.blue);
        } else if (cur.mode === "wrong" && (cur.nextOf.S === "S" || st.sToSelf > 0.25)) {
          // Self-loop S -> S!
          const ex = pos.S.x + nodeW * 0.5;
          const ey = pos.S.y - nodeH / 2 - 2;
          ctx.globalAlpha = clamp(st.sToSelf, 0.2, 1);
          ctx.strokeStyle = P.danger;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.bezierCurveTo(
            sx + 38,
            sy - 10,
            ex + 32,
            ey - 34,
            ex,
            ey,
          );
          ctx.stroke();
          drawArrowHead(ctx, ex, ey, Math.PI * 0.65, P.danger);
          ctx.font = "700 11px system-ui, -apple-system, sans-serif";
          ctx.fillStyle = P.danger;
          ctx.fillText(
            curLang === "en" ? "Self-loop!" : "自环死循环!",
            sx + 10,
            sy - 26,
          );
        } else {
          ctx.font = "11px ui-monospace, monospace";
          ctx.fillStyle = P.faint;
          ctx.fillText("→ nullptr", sx + 6, sy + 4);
        }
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

  const setSafeStep = (next: number) => {
    setStep(clamp(next, 0, 2) as 0 | 1 | 2);
    loopRef.current?.kick();
  };

  const switchMode = (nextMode: InsertMode) => {
    setMode(nextMode);
    setStep(0);
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      setSafeStep(step + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSafeStep(step - 1);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      setSafeStep(0);
    }
  };

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "单链表在 *p 后插入 *s：先接后断 vs 自环陷阱",
        en: "Singly Linked List Insert After *p: Safe vs Self-Loop",
      }}
      stageHeight={260}
      mobileStageHeight={250}
      headerControls={
        <div className={styles.btnGroup}>
          <button
            type="button"
            className={styles.btn}
            disabled={step <= 0}
            onClick={() => setSafeStep(step - 1)}
          >
            <UiText zh="← 上一步" en="← Prev" />
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={step >= 2}
            onClick={() => setSafeStep(step + 1)}
          >
            <UiText zh="下一步 →" en="Next →" />
          </button>
          <button type="button" className={styles.btn} onClick={() => setSafeStep(0)}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      toolbar={
        <div className={styles.btnGroup} role="group" {...uiLabel("选择指针赋值顺序", "Choose assignment order")}>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={mode === "correct"}
            onClick={() => switchMode("correct")}
          >
            <UiText zh="正确顺序（先接后断）" en="Correct (Link tail first)" />
          </button>
          <button
            type="button"
            className={styles.btn}
            aria-pressed={mode === "wrong"}
            onClick={() => switchMode("wrong")}
          >
            <UiText zh="错误顺序（先断后接）" en="Wrong (Break first)" />
          </button>
        </div>
      }
      probe={lang === "en" ? snap.noteEn : snap.noteZh}
      readout={
        snap.hasSelfLoop
          ? lang === "en"
            ? "BUG: s->next == s"
            : "故障：s->next == s 自环"
          : snap.orphaned.length > 0
            ? lang === "en"
              ? "BUG: C orphaned"
              : "故障：C 断链丢失"
            : lang === "en"
              ? `Step ${step}/2 · Safe`
              : `步骤 ${step}/2 · 链完整`
      }
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasPanY}`}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "单链表插入指针重连交互图，左右方向键切换步骤，对比正确与错误赋值顺序",
          "Interactive linked list insertion canvas; arrow keys step through safe vs buggy pointer order",
        )}
      />
    </InteractiveFrame>
  );
}
