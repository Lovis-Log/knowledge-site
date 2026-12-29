"use client";

import { useLayoutEffect, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import type { SceneComponentProps } from "../types";
import styles from "./visual-cpp.module.css";
import {
  LOOP_CONTROL_TITLE,
  loopOutput,
  parseLoopSample,
  traceLoop,
  type LoopMode,
  type LoopSample,
  type LoopStep,
} from "./loop-control-model";

const pair = (zh: string, en: string) => <UiText zh={zh} en={en} />;
const cx = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(" ");

interface Feedback {
  zh: string;
  en: string;
  warn?: boolean;
}

function describeStep(step: LoopStep, sample: LoopSample): Feedback {
  const { divisor, limit } = sample;
  if (step.kind === "output") {
    return step.reason === "break"
      ? {
          zh: `循环在 i = ${step.i} 被 break 提前结束；输出 n = ${step.output}。`,
          en: `The loop ended early by break at i = ${step.i}; prints n = ${step.output}.`,
        }
      : {
          zh: `i = ${step.i} 时 i < ${limit} 不成立，循环结束；输出 n = ${step.output}。`,
          en: `At i = ${step.i}, i < ${limit} is false, so the loop ends; prints n = ${step.output}.`,
        };
  }
  if (!step.conditionTrue) {
    return {
      zh: `i = ${step.i}：${step.i} % ${divisor} = ${step.remainder}（假）→ 执行 n++，n 由 ${step.nBefore} 变为 ${step.nAfter}；再执行 i++ 得 i = ${step.iAfter}。`,
      en: `i = ${step.i}: ${step.i} % ${divisor} = ${step.remainder} (false) → run n++, n goes from ${step.nBefore} to ${step.nAfter}; then i++ gives i = ${step.iAfter}.`,
    };
  }
  if (step.exited) {
    return {
      zh: `i = ${step.i}：${step.i} % ${divisor} = ${step.remainder}（真）→ break 立即退出循环，不执行 n++ 和 i++；n 保持 ${step.nAfter}。`,
      en: `i = ${step.i}: ${step.i} % ${divisor} = ${step.remainder} (true) → break exits the loop at once; n++ and i++ are skipped, n stays ${step.nAfter}.`,
    };
  }
  return {
    zh: `i = ${step.i}：${step.i} % ${divisor} = ${step.remainder}（真）→ continue 跳过 n++，n 保持 ${step.nAfter}；再执行 i++ 得 i = ${step.iAfter}。`,
    en: `i = ${step.i}: ${step.i} % ${divisor} = ${step.remainder} (true) → continue skips n++, n stays ${step.nAfter}; then i++ gives i = ${step.iAfter}.`,
  };
}

export function LoopControlScene({ snapshot, onFirstFrame }: SceneComponentProps) {
  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const sample = parseLoopSample(snapshot?.rows);
  const [mode, setMode] = useState<LoopMode>("continue");
  const [rawStep, setRawStep] = useState(0);
  const [notice, setNotice] = useState<Feedback | null>(null);
  const trace = traceLoop(sample, mode);
  const lastStep = trace.length - 1;
  const stepIndex = Math.min(lastStep, Math.max(0, rawStep));
  const step = trace[stepIndex]!;
  const finalOutput = loopOutput(sample, mode);
  const probe = notice ?? describeStep(step, sample);

  const chooseMode = (nextMode: LoopMode) => {
    setMode(nextMode);
    setRawStep(0);
    setNotice({
      zh: `已切换到 ${nextMode}：仍从 i = 0 重新追踪。`,
      en: `Switched to ${nextMode}: tracing restarts at i = 0.`,
    });
  };

  const prev = () => {
    if (stepIndex === 0) {
      setNotice({
        warn: true,
        zh: "已在第 1 步，不能再后退。",
        en: "Already at step 1; cannot step back.",
      });
      return;
    }
    setRawStep(stepIndex - 1);
    setNotice(null);
  };

  const next = () => {
    if (stepIndex >= lastStep) {
      setNotice({
        warn: true,
        zh: `追踪已结束：输出 n = ${finalOutput}。`,
        en: `Tracing finished: prints n = ${finalOutput}.`,
      });
      return;
    }
    setRawStep(stepIndex + 1);
    setNotice(null);
  };

  const reset = () => {
    setRawStep(0);
    setNotice({
      zh: `已复位到第 1 步（${mode}）。`,
      en: `Reset to step 1 (${mode}).`,
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const key = event.key;
    if (key === "ArrowLeft") {
      event.preventDefault();
      prev();
    } else if (key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (key === "Home") {
      event.preventDefault();
      setRawStep(0);
      setNotice({ zh: "已回到第 1 步。", en: "Back to step 1." });
    } else if (key === "End") {
      event.preventDefault();
      setRawStep(lastStep);
      setNotice({
        zh: `已跳到末尾：输出 n = ${finalOutput}。`,
        en: `Jumped to the end: prints n = ${finalOutput}.`,
      });
    } else if (key === "r" || key === "R") {
      event.preventDefault();
      reset();
    }
  };

  const codeLines = [
    "int i, n = 0;",
    `for (i = 0; i < ${sample.limit}; i++) {`,
    `    if (i % ${sample.divisor})`,
    `        ${mode};`,
    "    n++;",
    "}",
    "cout << n << endl;",
  ];
  const activeLines =
    step.kind === "output" ? [6] : !step.conditionTrue ? [1, 2, 4] : [1, 2, 3];

  const traceRows = trace.slice(0, stepIndex + 1).map((item) => {
    const current = item.step === stepIndex;
    if (item.kind === "output") {
      return (
        <tr key={item.step} data-current={current ? "true" : undefined}>
          <td className={styles.cellMono}>{item.i}</td>
          <td className={styles.cellMono}>—</td>
          <td className={styles.cellMono}>{item.n}</td>
          <td>{pair(`循环结束，输出 n = ${item.output}`, `Loop ends; print n = ${item.output}`)}</td>
        </tr>
      );
    }
    return (
      <tr key={item.step} data-current={current ? "true" : undefined}>
        <td className={styles.cellMono}>{item.i}</td>
        <td className={styles.cellMono}>
          {item.remainder} {pair(item.conditionTrue ? "真" : "假", item.conditionTrue ? "true" : "false")}
        </td>
        <td className={styles.cellMono}>
          {item.nAfter === item.nBefore ? String(item.nAfter) : `${item.nBefore}→${item.nAfter}`}
        </td>
        <td>
          {item.exited
            ? pair("break 退出，不执行 i++", "break exits; no i++")
            : item.skipped
              ? pair(`continue 跳过 n++，i++ → ${item.iAfter}`, `continue skips n++, i++ → ${item.iAfter}`)
              : pair(`n++ 后 i++ → ${item.iAfter}`, `n++, then i++ → ${item.iAfter}`)}
        </td>
      </tr>
    );
  });

  const toolbar = (
    <div className={styles.controls} onKeyDown={onKeyDown}>
      <div className={styles.group} role="group" {...uiLabel("切换 continue 或 break", "Switch continue or break")}>
        {(["continue", "break"] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={styles.btn}
            aria-pressed={item === mode}
            onClick={() => chooseMode(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className={styles.group} role="group" {...uiLabel("步进追踪", "Step through the trace")}>
        <button type="button" className={styles.btn} onClick={prev}>
          ← {pair("上一步", "Prev")}
        </button>
        <button type="button" className={styles.btn} onClick={next}>
          {pair("下一步", "Next")} →
        </button>
        <button type="button" className={styles.btn} onClick={reset}>
          {pair("复位", "Reset")}
        </button>
      </div>
    </div>
  );

  return (
    <InteractiveFrame
      sceneId="loop-control"
      title={LOOP_CONTROL_TITLE}
      inline
      stageHeight="auto"
      toolbar={toolbar}
      probe={<span className={cx(styles.probeText, probe.warn && styles.warn)}>{pair(probe.zh, probe.en)}</span>}
      readout={
        <span className={styles.footerReadout}>
          <UiText
            zh={`${mode} · 第 ${stepIndex + 1} / ${trace.length} 步`}
            en={`${mode} · step ${stepIndex + 1} / ${trace.length}`}
          />
        </span>
      }
      announcement={pair(probe.zh, probe.en)}
    >
      <div className={styles.root} data-cpp-scene="loop-control" onKeyDown={onKeyDown}>
        <pre className={styles.code} {...uiLabel("循环程序片段", "Loop code snippet")}>
          <code>
            {codeLines.map((line, index) => (
              <span
                key={index}
                className={cx(styles.codeLine, activeLines.includes(index) && styles.codeLineActive)}
              >
                {line}
              </span>
            ))}
          </code>
        </pre>
        <div className={styles.windowList} role="group" {...uiLabel("当前状态", "Current state")}>
          <span className={styles.windowChip}>
            <span className={styles.chipTag}>i</span>
            <strong>{step.i}</strong>
          </span>
          <span className={styles.windowChip}>
            <span className={styles.chipTag}>n</span>
            <strong>{step.kind === "output" ? step.n : step.nAfter}</strong>
          </span>
          <span className={styles.windowChip}>
            <span className={styles.chipTag}>{pair("分支", "Branch")}</span>
            <strong>{mode}</strong>
          </span>
        </div>
        <table className={cx(styles.table, styles.loopTable)} {...uiLabel("循环逐轮追踪", "Loop trace by iteration")}>
          <colgroup>
            <col className={styles.colI} />
            <col className={styles.colCond} />
            <col className={styles.colN} />
            <col className={styles.colAct} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">i</th>
              <th scope="col">{`i % ${sample.divisor}`}</th>
              <th scope="col">n</th>
              <th scope="col">{pair("经过 / 更新 / 输出", "Step action")}</th>
            </tr>
          </thead>
          <tbody>{traceRows}</tbody>
        </table>
      </div>
    </InteractiveFrame>
  );
}
