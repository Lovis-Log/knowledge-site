import type { SceneContext, SceneSnapshot } from "@/components/interactive/types";
import { ARRAY_OFFSET_TITLE, pointerAt, type ArraySample } from "@/components/interactive/scenes/array-offset-model";
import {
  LOOP_CONTROL_TITLE,
  loopOutput,
  traceLoop,
  type LoopSample,
  type LoopStep,
} from "@/components/interactive/scenes/loop-control-model";
import {
  MERGE_WINDOWS_TITLE,
  formatIntervals,
  mergeTrace,
  type Interval,
} from "@/components/interactive/scenes/merge-windows-model";

// Server-only snapshot builder for the C++ visual scenes (new 02-04).
// Chapter samples and worked answers stay here and reach the client only
// through the serialized SceneSnapshot passed by the chapter page.

type Lang = "zh" | "en";

function normalizeLang(lang: string): Lang {
  return lang === "en" ? "en" : "zh";
}

const ARRAY_OFFSET_SAMPLE: ArraySample = {
  values: [1, 3, 5, 7, 9],
  baseAddress: 0x0065fde4,
  elementSize: 4,
};

function arrayOffsetSnapshot(lang: Lang): SceneSnapshot {
  const sample = ARRAY_OFFSET_SAMPLE;
  const length = sample.values.length;
  const rows: string[][] = [];
  for (let index = 0; index <= length; index += 1) {
    const position = pointerAt(index, sample);
    const address = `${position.hex} (+${position.offsetBytes} B)`;
    if (position.state === "element") {
      rows.push([
        `a + ${index}`,
        lang === "zh"
          ? `a[${index}] = ${position.value}，示例地址 ${address}，可解引用`
          : `a[${index}] = ${position.value}, example address ${address}, dereferenceable`,
      ]);
    } else {
      rows.push([
        `a + ${index}`,
        lang === "zh"
          ? `一过尾（无对应元素），示例地址 ${address}：可形成、可比较，不能解引用`
          : `One past the end (no element), example address ${address}: can be formed and compared, not dereferenced`,
      ]);
    }
  }
  const lastValid = pointerAt(length, sample);
  rows.push([
    `a + ${length + 1}`,
    lang === "zh"
      ? `越界：超出 [a, a + ${length}]，不能形成，未定义行为`
      : `Out of range: beyond [a, a + ${length}], cannot be formed (undefined behavior)`,
  ]);
  const title = lang === "zh" ? ARRAY_OFFSET_TITLE.zh : ARRAY_OFFSET_TITLE.en;
  const takeaway =
    lang === "zh"
      ? `指针每加 1 前进一个 int（${sample.elementSize} B），示例地址每次加 ${sample.elementSize} B。a + ${length} 是一过尾位置（${lastValid.hex}）：可以形成、可以比较，但不能解引用；a + ${length + 1} 越界。`
      : `Each increment advances one int (${sample.elementSize} B), so the example address moves by ${sample.elementSize} bytes. a + ${length} is one past the end (${lastValid.hex}): it can be formed and compared, but not dereferenced; a + ${length + 1} is out of range.`;
  return { scene: "array-offset", title, takeaway, rows };
}

const LOOP_CONTROL_SAMPLE: LoopSample = { limit: 10, divisor: 3 };

function loopControlSnapshot(lang: Lang): SceneSnapshot {
  const sample = LOOP_CONTROL_SAMPLE;
  const continueTrace = traceLoop(sample, "continue");
  const continueOutput = loopOutput(sample, "continue");
  const breakOutput = loopOutput(sample, "break");
  const firstTrue = continueTrace.find(
    (step): step is Extract<LoopStep, { kind: "iteration" }> =>
      step.kind === "iteration" && step.conditionTrue,
  );
  const rows: string[][] = [
    [
      lang === "zh" ? "循环" : "Loop",
      `for (i = 0; i < ${sample.limit}; i++) { if (i % ${sample.divisor}) continue / break; n++; }`,
    ],
    [
      "i = 0",
      lang === "zh"
        ? `0 % ${sample.divisor} = 0（假）：continue 与 break 都执行 n++，n 由 0 变为 1，再执行 i++`
        : `0 % ${sample.divisor} = 0 (false): both run n++, n goes 0 → 1, then i++`,
    ],
    firstTrue
      ? [
          `i = ${firstTrue.i}`,
          lang === "zh"
            ? `${firstTrue.i} % ${sample.divisor} = ${firstTrue.remainder}（真）：continue 跳过 n++ 并执行 i++；break 立即退出循环，不执行 i++`
            : `${firstTrue.i} % ${sample.divisor} = ${firstTrue.remainder} (true): continue skips n++ and runs i++; break exits the loop at once without i++`,
        ]
      : [
          lang === "zh" ? `条件 i % ${sample.divisor} ≠ 0` : `Condition i % ${sample.divisor} ≠ 0`,
          lang === "zh"
            ? "始终为假：两种写法都不跳过、不退出"
            : "Never true: neither skips nor exits",
        ],
    [
      lang === "zh" ? "结束输出" : "End and output",
      lang === "zh"
        ? `continue：循环到 i = ${sample.limit}，输出 n = ${continueOutput}；break：提前结束，输出 n = ${breakOutput}`
        : `continue: loop ends at i = ${sample.limit}, prints n = ${continueOutput}; break: ends early, prints n = ${breakOutput}`,
    ],
  ];
  const title = lang === "zh" ? LOOP_CONTROL_TITLE.zh : LOOP_CONTROL_TITLE.en;
  const takeaway =
    lang === "zh"
      ? `同一个循环只换 continue / break：continue 跳过本轮剩余语句后仍执行 i++，输出 n = ${continueOutput}；break 立即退出循环、不执行 i++，输出 n = ${breakOutput}。`
      : `Only continue and break differ in the same loop: continue skips the rest of the pass and still runs i++, printing n = ${continueOutput}; break exits immediately without i++, printing n = ${breakOutput}.`;
  return { scene: "loop-control", title, takeaway, rows };
}

interface MergeGroupSample {
  id: string;
  labelZh: string;
  labelEn: string;
  intervals: Interval[];
}

const MERGE_WINDOW_SAMPLES: MergeGroupSample[] = [
  {
    id: "group1",
    labelZh: "第一组",
    labelEn: "Group 1",
    intervals: [
      { start: 1, end: 3 },
      { start: 2, end: 6 },
      { start: 8, end: 10 },
      { start: 15, end: 18 },
    ],
  },
  {
    id: "group2",
    labelZh: "第二组",
    labelEn: "Group 2",
    intervals: [
      { start: 1, end: 4 },
      { start: 4, end: 5 },
    ],
  },
  {
    id: "contained",
    labelZh: "包含反例",
    labelEn: "Containment",
    intervals: [
      { start: 1, end: 10 },
      { start: 2, end: 5 },
    ],
  },
];

function mergeWindowsSnapshot(lang: Lang): SceneSnapshot {
  const [group1, group2, contained] = MERGE_WINDOW_SAMPLES.map((group) => ({
    ...group,
    trace: mergeTrace(group.intervals),
  })) as Array<MergeGroupSample & { trace: ReturnType<typeof mergeTrace> }>;
  const g1Result = formatIntervals(group1.trace.result);
  const g2Result = formatIntervals(group2.trace.result);
  const containedResult = formatIntervals(contained.trace.result);
  const g2Step = group2.trace.steps[group2.trace.steps.length - 1];
  const containedStep = contained.trace.steps[contained.trace.steps.length - 1];
  const g2Reason =
    g2Step && g2Step.relation === "touch"
      ? lang === "zh"
        ? `在 ${g2Step.current.start} 处相接（${g2Step.current.start} ≤ ${g2Step.lastBefore!.end}）仍合并，得到 ${g2Result}`
        : `touch at ${g2Step.current.start} (${g2Step.current.start} ≤ ${g2Step.lastBefore!.end}) still merges into ${g2Result}`
      : lang === "zh"
        ? `合并为 ${group2.trace.result.length} 段：${g2Result}`
        : `merged into ${group2.trace.result.length} windows: ${g2Result}`;
  const containedReason =
    containedStep && containedStep.maxEnd !== null
      ? lang === "zh"
        ? `右端取 max(${containedStep.lastBefore!.end}, ${containedStep.current.end}) = ${containedStep.maxEnd}，保持 ${containedResult}`
        : `right end max(${containedStep.lastBefore!.end}, ${containedStep.current.end}) = ${containedStep.maxEnd}, keeps ${containedResult}`
      : lang === "zh"
        ? `保持 ${containedResult}`
        : `keeps ${containedResult}`;
  const rows: string[][] = [
    [
      lang === "zh" ? group1.labelZh : group1.labelEn,
      `${lang === "zh" ? "输入" : "Input"} ${formatIntervals(group1.intervals)} → ${
        lang === "zh"
          ? `合并为 ${group1.trace.result.length} 段：${g1Result}`
          : `${group1.trace.result.length} windows: ${g1Result}`
      }`,
    ],
    [
      lang === "zh" ? group2.labelZh : group2.labelEn,
      `${lang === "zh" ? "输入" : "Input"} ${formatIntervals(group2.intervals)} → ${g2Reason}`,
    ],
    [
      lang === "zh" ? contained.labelZh : contained.labelEn,
      `${lang === "zh" ? "输入" : "Input"} ${formatIntervals(contained.intervals)} → ${containedReason}`,
    ],
  ];
  const title = lang === "zh" ? MERGE_WINDOWS_TITLE.zh : MERGE_WINDOWS_TITLE.en;
  const takeaway =
    lang === "zh"
      ? `按 start 升序逐个合并：start ≤ 上一段 end 就取 max 合并，只有 start > end 才新开一段。第一组合并为 ${group1.trace.result.length} 段；第二组 [1,4] 与 [4,5] 在 4 处相接，合并为 ${g2Result}；[1,10] 包含 [2,5] 时右端保持 ${contained.trace.result[0]!.end}，结果为 ${containedResult}。`
      : `Merge sorted windows in order: if start ≤ the previous end, merge and take max; only start > end opens a new window. Group 1 yields ${group1.trace.result.length} windows; Group 2 touches at 4 and becomes ${g2Result}; [1,10] containing [2,5] keeps right end ${contained.trace.result[0]!.end}, giving ${containedResult}.`;
  return { scene: "merge-windows", title, takeaway, rows };
}

/**
 * Server-only pure snapshot entry used by the chapter page. Only the three
 * C++ E1 chapter/scene pairs receive private worked samples; every other
 * context or scene id returns undefined so the caller can fall back safely.
 */
export function cppSnapshot(scene: string, context: SceneContext, lang: string): SceneSnapshot | undefined {
  if (!context || context.book !== "campus-cpp-programming") return undefined;
  const normalized = normalizeLang(lang);
  if (scene === "array-offset" && context.chapter === "05-pointers") return arrayOffsetSnapshot(normalized);
  if (scene === "loop-control" && context.chapter === "03-control-flow") return loopControlSnapshot(normalized);
  if (scene === "merge-windows" && context.chapter === "24-oj-final-exam-02") return mergeWindowsSnapshot(normalized);
  return undefined;
}
