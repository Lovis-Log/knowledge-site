"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import {
  clamp,
  createCanvasLoop,
  stepSpring,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
  type SpringState,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import { buildFactorialTrace } from "./scene-math";
import styles from "../interactive.module.css";

const CODE_LINES = [
  "long long factorial(int n) {",
  "    if (n == 0) return 1;",
  "    return n * factorial(n - 1);",
  "}",
] as const;

export function RecursionStackScene({ sceneId }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);

  const [inputN, setInputN] = useState(3);
  const [stepIdx, setStepIdx] = useState(0);

  const trace = useMemo(() => buildFactorialTrace(inputN), [inputN]);
  const safeIdx = clamp(stepIdx, 0, trace.length - 1);
  const curStep = trace[safeIdx];

  const stateRef = useRef({
    step: curStep,
    inputN: 3,
    depthSpring: { value: 1, velocity: 0 } as SpringState,
  });

  stateRef.current.step = curStep;
  stateRef.current.inputN = inputN;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({ ctx, width: w, height: h, dt, palette: P, lang: curLang }: CanvasDrawFrame) => {
      const st = stateRef.current;
      const step = st.step;
      const moving = stepSpring(st.depthSpring, step.frames.length, dt, {
        stiffness: 230,
        dampingRatio: 0.8,
      });

      ctx.fillStyle = P.pageSheet;
      ctx.fillRect(0, 0, w, h);

      const stacked = w < 520;
      const leftRatio = w < 640 ? 0.45 : 0.52;
      const leftW = stacked ? w : Math.floor(w * leftRatio);
      const rightX = stacked ? 0 : leftW + 6;
      const rightW = stacked ? w : w - rightX;
      const stackAreaH = stacked ? Math.floor(h * 0.59) : h;

      // ---- Left: Call Stack Frames (growing upward visually from bottom) ----
      {
        const padL = stacked ? 14 : 14;
        const padR = stacked ? 14 : 8;
        const boxW = Math.max(120, leftW - padL - padR);
        const maxFrames = st.inputN + 1;
        const containerTop = 28;
        const containerBottom = stackAreaH - 8;
        const containerH = Math.max(60, containerBottom - containerTop);
        const innerPad = stacked ? 5 : 6;
        const gap = stacked && maxFrames >= 6 ? 4 : 5;
        const innerH = Math.max(40, containerH - innerPad * 2);
        const slotH = Math.min(
          44,
          Math.max(16, Math.floor((innerH - (maxFrames - 1) * gap) / Math.max(4, maxFrames))),
        );
        const baseBottom = containerBottom - innerPad;

        ctx.save();
        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          curLang === "en"
            ? `Call Stack (depth = ${step.frames.length})`
            : `函数调用栈（当前深度 = ${step.frames.length}）`,
          padL,
          20,
        );

        // Faint stack container outline
        ctx.strokeStyle = P.rule;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(padL, containerTop, boxW, containerH);
        ctx.setLineDash([]);

        // Clip inside container so spring overshoot never escapes y = containerTop
        ctx.beginPath();
        ctx.rect(padL + 1, containerTop + 1, boxW - 2, containerH - 2);
        ctx.clip();

        step.frames.forEach((frame, idx) => {
          const isTop = idx === step.frames.length - 1;
          const animOffset = isTop
            ? (step.frames.length - st.depthSpring.value) * (slotH + gap)
            : 0;
          const y = baseBottom - (idx + 1) * slotH - idx * gap + animOffset;
          const midY = y + slotH / 2;

          ctx.fillStyle =
            frame.status === "base"
              ? P.accentSoft
              : frame.status === "returning"
                ? P.isDark
                  ? "rgba(108, 199, 159, 0.18)"
                  : "rgba(47, 116, 88, 0.14)"
                : P.surface;
          ctx.strokeStyle =
            frame.status === "base"
              ? P.accent
              : frame.status === "returning"
                ? P.green
                : isTop
                  ? P.blue
                  : P.lineStrong;
          ctx.lineWidth = isTop ? 2 : 1.2;

          ctx.beginPath();
          ctx.roundRect(padL + 6, y, boxW - 12, slotH, 6);
          ctx.fill();
          ctx.stroke();

          ctx.textBaseline = "middle";
          ctx.font = `700 ${slotH < 26 ? 11 : 12}px ui-monospace, monospace`;
          ctx.fillStyle = P.ink;
          ctx.fillText(`F(${frame.n})`, padL + 14, midY);

          ctx.font = `${slotH < 26 ? 10 : 11}px ui-monospace, monospace`;
          ctx.fillStyle = P.faint;
          if (boxW >= 245) {
            ctx.fillText(frame.addrHex, padL + 60, midY);
          }

          ctx.textAlign = "right";
          ctx.fillStyle =
            frame.status === "base"
              ? P.accentInk
              : frame.status === "returning"
                ? P.green
                : P.muted;
          const statusStr =
            frame.status === "base"
              ? "return 1"
              : frame.status === "returning" && frame.returnVal !== undefined
                ? `= ${frame.returnVal}`
                : `${frame.n} * F(${frame.n - 1})`;
          ctx.fillText(statusStr, padL + boxW - 14, midY);
          ctx.textAlign = "left";
        });
        ctx.restore();
      }

      // ---- Right / Bottom: Code Trace & Return Arrow ----
      {
        const topY = stacked ? stackAreaH + 12 : 20;
        const padL = stacked ? 14 : rightX + 4;
        const padR = 14;
        const boxW = Math.max(120, rightW - (stacked ? padL + padR : 4 + padR));

        ctx.save();
        ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = P.ink;
        ctx.fillText(
          curLang === "en" ? "Execution Trace" : "当前执行位置",
          padL,
          topY,
        );

        const codeTop = topY + 10;
        const lineH = stacked ? 22 : 26;
        const codePadX = 9;
        const availCodeW = Math.max(80, boxW - codePadX * 2);

        // Auto-fit monospace font size so code never overflows boxW at 520-620px
        let codeFontSize = 11.5;
        ctx.font = `700 ${codeFontSize}px ui-monospace, monospace`;
        const maxLineW = Math.max(...CODE_LINES.map((l) => ctx.measureText(l).width));
        if (maxLineW > availCodeW) {
          codeFontSize = Math.max(
            9,
            Math.floor(((availCodeW / maxLineW) * codeFontSize) * 2) / 2,
          );
        }

        ctx.fillStyle = P.codeBg;
        ctx.strokeStyle = P.rule;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(padL, codeTop, boxW, CODE_LINES.length * lineH + 14, 8);
        ctx.fill();
        ctx.stroke();

        ctx.textBaseline = "middle";
        CODE_LINES.forEach((line, i) => {
          const lineNum = (i + 1) as 1 | 2 | 3 | 4;
          const isActive = step.activeLine === lineNum;
          const ly = codeTop + 7 + i * lineH;
          if (isActive) {
            ctx.fillStyle = P.accentSoft;
            ctx.fillRect(padL + 4, ly, boxW - 8, lineH);
          }
          ctx.font = `${isActive ? "700" : "400"} ${codeFontSize}px ui-monospace, monospace`;
          ctx.fillStyle = isActive ? P.accentInk : P.ink;
          ctx.fillText(line, padL + codePadX, ly + lineH / 2, availCodeW);
        });
        ctx.textBaseline = "alphabetic";

        // Phase pill below code (desktop)
        if (!stacked) {
          const badgeY = codeTop + CODE_LINES.length * lineH + 34;
          ctx.font = "600 11.5px system-ui, -apple-system, sans-serif";
          ctx.fillStyle =
            step.phase === "call"
              ? P.blue
              : step.phase === "base"
                ? P.accentInk
                : P.green;
          const phaseLabel =
            step.phase === "call"
              ? curLang === "en"
                ? "▼ Recursing down (pushing frames)"
                : "▼ 递推展开（逐层压栈）"
              : step.phase === "base"
                ? curLang === "en"
                  ? "◆ Reached base case F(0) = 1"
                  : "◆ 到达基例 F(0) = 1"
                : curLang === "en"
                  ? "▲ Returning up (popping frames)"
                  : "▲ 逐层回代（乘积出栈）";
          ctx.fillText(phaseLabel, padL, badgeY, boxW);

          if (step.returnedFrom) {
            ctx.font = "11.5px ui-monospace, monospace";
            ctx.fillStyle = P.muted;
            ctx.fillText(
              `F(${step.returnedFrom.n}) → ${step.returnedFrom.value}`,
              padL,
              badgeY + 22,
              boxW,
            );
          }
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

  const goStep = (next: number) => {
    setStepIdx(clamp(next, 0, trace.length - 1));
    loopRef.current?.kick();
  };

  const changeN = (nextN: number) => {
    setInputN(nextN);
    setStepIdx(0);
    stateRef.current.depthSpring = { value: 1, velocity: 0 };
    loopRef.current?.kick();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      goStep(safeIdx + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goStep(safeIdx - 1);
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      goStep(0);
    }
  };

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "递归调用栈：factorial(n) 展开与回代",
        en: "Recursion Call Stack: factorial(n) Push & Unwind",
      }}
      stageHeight={290}
      mobileStageHeight={350}
      headerControls={
        <div className={styles.btnGroup}>
          <button
            type="button"
            className={styles.btn}
            disabled={safeIdx <= 0}
            onClick={() => goStep(safeIdx - 1)}
          >
            <UiText zh="← 上一步" en="← Prev" />
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={safeIdx >= trace.length - 1}
            onClick={() => goStep(safeIdx + 1)}
          >
            <UiText zh="下一步 →" en="Next →" />
          </button>
          <button type="button" className={styles.btn} onClick={() => goStep(0)}>
            <UiText zh="重置" en="Reset" />
          </button>
        </div>
      }
      toolbar={
        <div className={styles.btnGroup} role="group" {...uiLabel("选择输入 n", "Choose input n")}>
          {[2, 3, 4, 5].map((nVal) => (
            <button
              key={nVal}
              type="button"
              className={styles.btn}
              aria-pressed={inputN === nVal}
              onClick={() => changeN(nVal)}
            >
              factorial({nVal})
            </button>
          ))}
        </div>
      }
      probe={lang === "en" ? curStep.noteEn : curStep.noteZh}
      readout={
        lang === "en"
          ? `Step ${safeIdx + 1}/${trace.length} · Depth ${curStep.frames.length}`
          : `第 ${safeIdx + 1}/${trace.length} 步 · 栈深 ${curStep.frames.length}`
      }
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${styles.canvasPanY}`}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "递归调用栈帧交互图，左右方向键或空格键逐步跟踪压栈与返回",
          "Interactive recursion call stack; arrow keys or Space step through push and return",
        )}
      />
    </InteractiveFrame>
  );
}
