"use client";

import { useLayoutEffect, useState, type KeyboardEvent } from "react";
import { UiText } from "@/components/ui-text";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import type { SceneComponentProps } from "../types";
import styles from "./visual-cpp.module.css";
import {
  MERGE_WINDOWS_TITLE,
  formatInterval,
  formatIntervals,
  mergePresetsFromRows,
  mergeTrace,
  type MergeStep,
} from "./merge-windows-model";

const pair = (zh: string, en: string) => <UiText zh={zh} en={en} />;
const cx = (...values: Array<string | false | null | undefined>) => values.filter(Boolean).join(" ");

interface Feedback {
  zh: string;
  en: string;
  warn?: boolean;
}

function describeStep(step: MergeStep): Feedback {
  const cur = formatInterval(step.current);
  const last = step.lastBefore;
  const ansIndex = step.countAfter - 1;
  if (step.relation === "first" || !last) {
    return {
      zh: `a[${step.index}] = ${cur}：count == 0，新开第一段 ans[0] = ${cur}。`,
      en: `a[${step.index}] = ${cur}: count == 0, so start the first window ans[0] = ${cur}.`,
    };
  }
  if (step.relation === "disjoint") {
    return {
      zh: `a[${step.index}] = ${cur}：start ${step.current.start} > 上一段终点 ${last.end} → 不合并，新开 ans[${ansIndex}]，共 ${step.countAfter} 段。`,
      en: `a[${step.index}] = ${cur}: start ${step.current.start} > previous end ${last.end} → no merge; new window ans[${ansIndex}], ${step.countAfter} total.`,
    };
  }
  const merged = `[${last.start},${step.maxEnd}]`;
  if (step.relation === "touch") {
    return {
      zh: `a[${step.index}] = ${cur}：start ${step.current.start} = 上一段终点 ${last.end}，按 c ≤ b 仍要合并；取 max(${last.end}, ${step.current.end}) = ${step.maxEnd} → ans[${ansIndex}] = ${merged}。`,
      en: `a[${step.index}] = ${cur}: start ${step.current.start} = previous end ${last.end}; c ≤ b still merges. max(${last.end}, ${step.current.end}) = ${step.maxEnd} → ans[${ansIndex}] = ${merged}.`,
    };
  }
  if (step.relation === "contained") {
    const shrinks = last.end > step.current.end;
    return {
      zh: `a[${step.index}] = ${cur}：start ${step.current.start} ≤ 上一段终点 ${last.end} → 合并；取 max(${last.end}, ${step.current.end}) = ${step.maxEnd}，右端保持 ${step.maxEnd}${shrinks ? `，不会缩回 ${step.current.end}` : ""}。`,
      en: `a[${step.index}] = ${cur}: start ${step.current.start} ≤ previous end ${last.end} → merge; max(${last.end}, ${step.current.end}) = ${step.maxEnd}. The right end stays ${step.maxEnd}${shrinks ? ` and never shrinks to ${step.current.end}` : ""}.`,
    };
  }
  return {
    zh: `a[${step.index}] = ${cur}：start ${step.current.start} ≤ 上一段终点 ${last.end} → 合并；取 max(${last.end}, ${step.current.end}) = ${step.maxEnd} → ans[${ansIndex}] = ${merged}。`,
    en: `a[${step.index}] = ${cur}: start ${step.current.start} ≤ previous end ${last.end} → merge; max(${last.end}, ${step.current.end}) = ${step.maxEnd} → ans[${ansIndex}] = ${merged}.`,
  };
}

function compareLabel(step: MergeStep) {
  const last = step.lastBefore;
  if (step.relation === "first" || !last) return pair("count == 0 → 新开", "count == 0 → new");
  if (step.relation === "disjoint") {
    return pair(`${step.current.start} > ${last.end} → 新开`, `${step.current.start} > ${last.end} → new`);
  }
  if (step.relation === "touch") {
    return pair(`${step.current.start} = ${last.end} → 相接合并`, `${step.current.start} = ${last.end} → touch merge`);
  }
  if (step.relation === "contained") {
    return pair(
      `${step.current.start} ≤ ${last.end}，保留 ${step.maxEnd}`,
      `${step.current.start} ≤ ${last.end}, keep ${step.maxEnd}`,
    );
  }
  return pair(`${step.current.start} ≤ ${last.end} → 合并`, `${step.current.start} ≤ ${last.end} → merge`);
}

export function MergeWindowsScene({ snapshot, onFirstFrame }: SceneComponentProps) {
  useLayoutEffect(() => {
    onFirstFrame?.();
  }, [onFirstFrame]);

  const presets = mergePresetsFromRows(snapshot?.rows);
  const [rawGroup, setRawGroup] = useState(0);
  const groupIndex = Math.min(presets.length - 1, Math.max(0, rawGroup));
  const preset = presets[groupIndex]!;
  const trace = mergeTrace(preset.input);
  const lastStep = Math.max(0, trace.steps.length - 1);
  const [rawStep, setRawStep] = useState(0);
  const stepIndex = Math.min(lastStep, Math.max(0, rawStep));
  const step = trace.steps[stepIndex]!;
  const [notice, setNotice] = useState<Feedback | null>(null);
  const probe = notice ?? describeStep(step);

  const chooseGroup = (index: number) => {
    const target = presets[Math.min(presets.length - 1, Math.max(0, index))]!;
    setRawGroup(presets.indexOf(target));
    setRawStep(0);
    setNotice({
      zh: `已切换到${target.labelZh}：共 ${target.input.length} 个窗口，从 a[0] 开始。`,
      en: `Switched to ${target.labelEn}: ${target.input.length} windows, starting at a[0].`,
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
        zh: "已到最后一步，全部窗口已并入，不能再前进。",
        en: "Already at the last step; all windows are merged and cannot advance.",
      });
      return;
    }
    setRawStep(stepIndex + 1);
    setNotice(null);
  };

  const reset = () => {
    setRawStep(0);
    setNotice({
      zh: "已复位到第 1 步。",
      en: "Reset to step 1.",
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
        zh: `已跳到最后一步：${formatIntervals(trace.steps[lastStep]!.ansAfter)}。`,
        en: `Jumped to the last step: ${formatIntervals(trace.steps[lastStep]!.ansAfter)}.`,
      });
    } else if (key === "r" || key === "R") {
      event.preventDefault();
      reset();
    }
  };

  const codeLines = [
    "if (count == 0 ||",
    "    a[i].start >",
    "        ans[count - 1].end)",
    "  ans[count++] = a[i];",
    "else",
    "  ans[count - 1].end =",
    "    max(ans[count - 1].end,",
    "        a[i].end);",
  ];
  const activeLines = step.action === "new" ? [0, 1, 2, 3] : [0, 1, 2, 4, 5, 6, 7];

  const toolbar = (
    <div className={styles.controls} onKeyDown={onKeyDown}>
      <div className={styles.group} role="group" {...uiLabel("选择窗口样例", "Choose a window sample")}>
        {presets.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={styles.btn}
            aria-pressed={index === groupIndex}
            onClick={() => chooseGroup(index)}
          >
            <UiText zh={item.labelZh} en={item.labelEn} />
          </button>
        ))}
      </div>
      <div className={styles.group} role="group" {...uiLabel("步进合并过程", "Step through the merge")}>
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
      sceneId="merge-windows"
      title={MERGE_WINDOWS_TITLE}
      inline
      stageHeight="auto"
      toolbar={toolbar}
      probe={<span className={cx(styles.probeText, probe.warn && styles.warn)}>{pair(probe.zh, probe.en)}</span>}
      readout={
        <span className={styles.footerReadout}>
          <UiText
            zh={`ans = ${formatIntervals(step.ansAfter)}（${step.countAfter} 段）`}
            en={`ans = ${formatIntervals(step.ansAfter)} (${step.countAfter} ${step.countAfter === 1 ? "window" : "windows"})`}
          />
        </span>
      }
      announcement={pair(probe.zh, probe.en)}
    >
      <div className={styles.root} data-cpp-scene="merge-windows" onKeyDown={onKeyDown}>
        <pre className={styles.code} {...uiLabel("区间合并程序片段", "Interval merge code snippet")}>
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
        <div>
          <p className={styles.caption}>{pair("按 start 升序排列的窗口", "Windows sorted by start")}</p>
          <div className={styles.windowList} role="group" {...uiLabel("输入窗口 a[i]", "Input windows a[i]")}>
            {trace.sorted.map((interval, index) => {
              const active = index === step.index;
              const done = index < step.index;
              return (
                <span
                  key={index}
                  className={cx(
                    styles.windowChip,
                    active && styles.windowChipActive,
                    done && styles.windowChipDone,
                    !active && !done && styles.windowChipPending,
                  )}
                  aria-current={active ? "true" : undefined}
                >
                  <span className={styles.chipTag}>{`a[${index}]`}</span>
                  <span className={styles.mono}>{formatInterval(interval)}</span>
                </span>
              );
            })}
          </div>
        </div>
        <div>
          <p className={styles.caption}>{pair("当前合并结果 ans", "Current merged windows ans")}</p>
          <div className={styles.windowList} role="group" {...uiLabel("合并结果 ans", "Merged windows ans")}>
            {step.ansAfter.map((interval, index) => {
              const changed = index === step.ansAfter.length - 1;
              return (
                <span
                  key={index}
                  className={cx(styles.windowChip, changed && styles.windowChipActive)}
                >
                  <span className={styles.chipTag}>{`ans[${index}]`}</span>
                  <span className={styles.mono}>{formatInterval(interval)}</span>
                  {changed && (
                    <span className={styles.chipNote}>
                      {step.action === "new" ? pair("新增", "new") : pair("合并", "merged")}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
        <table className={cx(styles.table, styles.mergeTable)} {...uiLabel("区间合并逐窗追踪", "Merge trace by window")}>
          <colgroup>
            <col className={styles.colStep} />
            <col className={styles.colCmp} />
            <col className={styles.colAns} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">{pair("步骤 a[i]", "Step a[i]")}</th>
              <th scope="col">{pair("比较", "Compare")}</th>
              <th scope="col">{pair("ans（本步后）", "ans (after)")}</th>
            </tr>
          </thead>
          <tbody>
            {trace.steps.slice(0, stepIndex + 1).map((item) => (
              <tr key={item.step} data-current={item.step === stepIndex ? "true" : undefined}>
                <td className={styles.cellMono}>{`a[${item.index}] ${formatInterval(item.current)}`}</td>
                <td>{compareLabel(item)}</td>
                <td className={styles.cellMono}>{formatIntervals(item.ansAfter)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </InteractiveFrame>
  );
}
