export interface Interval {
  start: number;
  end: number;
}

export type MergeRelation = "first" | "disjoint" | "touch" | "overlap" | "contained";

export interface MergeStep {
  step: number;
  index: number;
  current: Interval;
  ansBefore: Interval[];
  ansAfter: Interval[];
  countBefore: number;
  countAfter: number;
  lastBefore: Interval | null;
  action: "new" | "merge";
  relation: MergeRelation;
  maxEnd: number | null;
  looseRuleWouldSplit: boolean;
}

export interface MergeTrace {
  sorted: Interval[];
  steps: MergeStep[];
  result: Interval[];
  wasSorted: boolean;
}

export interface MergePreset {
  id: "group1" | "group2" | "contained";
  labelZh: string;
  labelEn: string;
  input: Interval[];
  statedOutput?: Interval[];
}

export const MERGE_WINDOWS_TITLE = {
  zh: "区间合并：逐个并入有序窗口",
  en: "Merging intervals: fold sorted windows one by one",
} as const;

// Generic samples used when a scene is mounted without a chapter snapshot.
// Chapter-specific samples arrive through snapshot.rows (see lib/visual-cpp.ts).
export const FALLBACK_MERGE_PRESETS: readonly MergePreset[] = [
  {
    id: "group1",
    labelZh: "第一组",
    labelEn: "Group 1",
    input: [
      { start: 2, end: 4 },
      { start: 3, end: 7 },
      { start: 9, end: 11 },
    ],
  },
  {
    id: "group2",
    labelZh: "第二组",
    labelEn: "Group 2",
    input: [
      { start: 2, end: 5 },
      { start: 5, end: 7 },
    ],
  },
  {
    id: "contained",
    labelZh: "包含反例",
    labelEn: "Containment",
    input: [
      { start: 2, end: 9 },
      { start: 3, end: 6 },
    ],
  },
];

function copyInterval(interval: Interval): Interval {
  return { start: interval.start, end: interval.end };
}

function copyIntervals(intervals: readonly Interval[]): Interval[] {
  return intervals.map(copyInterval);
}

function validateIntervals(input: readonly Interval[]): Interval[] {
  if (!Array.isArray(input) || input.length > 2000) {
    throw new RangeError("Expected a list of intervals");
  }
  return input.map((interval) => {
    if (
      !interval ||
      !Number.isSafeInteger(interval.start) ||
      !Number.isSafeInteger(interval.end) ||
      interval.start > interval.end
    ) {
      throw new RangeError("Invalid interval");
    }
    return copyInterval(interval);
  });
}

export function mergeTrace(input: readonly Interval[]): MergeTrace {
  const validated = validateIntervals(input);
  const wasSorted = validated.every((interval, index) => index === 0 || validated[index - 1]!.start <= interval.start);
  const sorted = [...validated].sort((a, b) => a.start - b.start);
  const ans: Interval[] = [];
  const steps: MergeStep[] = [];
  for (let index = 0; index < sorted.length; index += 1) {
    const current = copyInterval(sorted[index]!);
    const ansBefore = copyIntervals(ans);
    const countBefore = ans.length;
    const lastBefore = ans.length ? copyInterval(ans[ans.length - 1]!) : null;
    let action: "new" | "merge";
    let relation: MergeRelation;
    let maxEnd: number | null = null;
    if (countBefore === 0) {
      action = "new";
      relation = "first";
      ans.push(copyInterval(current));
    } else if (current.start > lastBefore!.end) {
      action = "new";
      relation = "disjoint";
      ans.push(copyInterval(current));
    } else {
      action = "merge";
      maxEnd = Math.max(lastBefore!.end, current.end);
      if (current.start === lastBefore!.end) relation = "touch";
      else if (current.end <= lastBefore!.end) relation = "contained";
      else relation = "overlap";
      ans[ans.length - 1] = { start: lastBefore!.start, end: maxEnd };
    }
    steps.push({
      step: index,
      index,
      current,
      ansBefore,
      ansAfter: copyIntervals(ans),
      countBefore,
      countAfter: ans.length,
      lastBefore,
      action,
      relation,
      maxEnd,
      looseRuleWouldSplit: lastBefore !== null && current.start === lastBefore.end,
    });
  }
  return { sorted: copyIntervals(sorted), steps, result: copyIntervals(ans), wasSorted };
}

export function parseIntervalList(text: string): Interval[] {
  const intervals: Interval[] = [];
  for (const match of text.matchAll(/\[\s*(-?\d+)\s*,\s*(-?\d+)\s*\]/g)) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end) {
      intervals.push({ start, end });
    }
  }
  return intervals;
}

export function formatInterval(interval: Interval): string {
  return `[${interval.start},${interval.end}]`;
}

export function formatIntervals(intervals: readonly Interval[]): string {
  return intervals.map(formatInterval).join(" ");
}

function sameIntervals(a: readonly Interval[], b: readonly Interval[]): boolean {
  return a.length === b.length && a.every((item, index) => item.start === b[index]!.start && item.end === b[index]!.end);
}

function fallbackPresets(): MergePreset[] {
  return FALLBACK_MERGE_PRESETS.map((preset) => ({ ...preset, input: copyIntervals(preset.input) }));
}

/**
 * Reads the three comparison rows emitted by lib/visual-cpp.ts: each row is
 * "label + input intervals → merged result and reason". Row order and
 * interval notation are shared by both languages; only the prose is localized.
 */
export function mergePresetsFromRows(rows: readonly (readonly string[])[] | undefined): MergePreset[] {
  if (!rows || rows.length < 3) return fallbackPresets();
  const ids: MergePreset["id"][] = ["group1", "group2", "contained"];
  const labels: Array<[string, string]> = [
    ["第一组", "Group 1"],
    ["第二组", "Group 2"],
    ["包含反例", "Containment"],
  ];
  const presets: MergePreset[] = [];
  for (let i = 0; i < 3; i += 1) {
    const row = rows[i];
    if (!row?.length) return fallbackPresets();
    const text = row.map((cell) => String(cell ?? "")).join(" ");
    const arrow = text.indexOf("→");
    if (arrow < 0) return fallbackPresets();
    const input = parseIntervalList(text.slice(0, arrow));
    const statedOutput = parseIntervalList(text.slice(arrow + 1));
    let trace: MergeTrace;
    try {
      trace = mergeTrace(input);
    } catch {
      return fallbackPresets();
    }
    if (!input.length || !statedOutput.length || !sameIntervals(statedOutput, trace.result)) {
      return fallbackPresets();
    }
    presets.push({
      id: ids[i]!,
      labelZh: labels[i]![0],
      labelEn: labels[i]![1],
      input: copyIntervals(input),
      statedOutput: copyIntervals(statedOutput),
    });
  }
  return presets;
}
