export type LoopMode = "continue" | "break";

export interface LoopSample {
  limit: number;
  divisor: number;
}

export const LOOP_CONTROL_TITLE = {
  zh: "同一个循环：continue 与 break",
  en: "One loop: continue vs break",
} as const;

// Generic sample used when a scene is mounted without a chapter snapshot.
// Chapter-specific bounds arrive through snapshot.rows (see lib/visual-cpp.ts).
export const FALLBACK_LOOP_SAMPLE: LoopSample = { limit: 8, divisor: 4 };

export function sanitizeLoopSample(sample: LoopSample): LoopSample {
  const { limit, divisor } = sample;
  const valid =
    Number.isSafeInteger(limit) &&
    limit >= 1 &&
    limit <= 200 &&
    Number.isSafeInteger(divisor) &&
    divisor >= 1 &&
    divisor <= 200;
  return valid ? { limit, divisor } : { ...FALLBACK_LOOP_SAMPLE };
}

export interface LoopIterationStep {
  kind: "iteration";
  step: number;
  i: number;
  nBefore: number;
  nAfter: number;
  iAfter: number;
  remainder: number;
  conditionTrue: boolean;
  skipped: boolean;
  exited: boolean;
}

export interface LoopOutputStep {
  kind: "output";
  step: number;
  i: number;
  n: number;
  output: number;
  reason: "break" | "condition";
}

export type LoopStep = LoopIterationStep | LoopOutputStep;

export function traceLoop(raw: LoopSample, mode: LoopMode): LoopStep[] {
  const { limit, divisor } = sanitizeLoopSample(raw);
  const safeMode: LoopMode = mode === "break" ? "break" : "continue";
  const steps: LoopStep[] = [];
  let i = 0;
  let n = 0;
  let reason: "break" | "condition" = "condition";
  while (i < limit) {
    const remainder = i % divisor;
    const conditionTrue = remainder !== 0;
    const nBefore = n;
    if (conditionTrue && safeMode === "break") {
      reason = "break";
      steps.push({
        kind: "iteration",
        step: steps.length,
        i,
        nBefore,
        nAfter: n,
        iAfter: i,
        remainder,
        conditionTrue,
        skipped: false,
        exited: true,
      });
      break;
    }
    let skipped = false;
    if (conditionTrue) {
      skipped = true;
    } else {
      n += 1;
    }
    const iterationI = i;
    i += 1;
    steps.push({
      kind: "iteration",
      step: steps.length,
      i: iterationI,
      nBefore,
      nAfter: n,
      iAfter: i,
      remainder,
      conditionTrue,
      skipped,
      exited: false,
    });
  }
  steps.push({
    kind: "output",
    step: steps.length,
    i,
    n,
    output: n,
    reason,
  });
  return steps;
}

export function loopOutput(raw: LoopSample, mode: LoopMode): number {
  const steps = traceLoop(raw, mode);
  const last = steps[steps.length - 1];
  return last?.kind === "output" ? last.output : 0;
}

/**
 * Reads the loop bounds from the snapshot rows emitted by lib/visual-cpp.ts
 * (for (i = 0; i < limit; i++) with if (i % divisor)).
 */
export function parseLoopSample(rows: readonly (readonly string[])[] | undefined): LoopSample {
  if (!rows?.length) return { ...FALLBACK_LOOP_SAMPLE };
  const text = rows.map((row) => row.map((cell) => String(cell ?? "")).join(" ")).join(" ");
  const limitMatch = /i\s*<\s*(\d+)/.exec(text);
  const divisorMatch = /i\s*%\s*(\d+)/.exec(text);
  if (!limitMatch || !divisorMatch) return { ...FALLBACK_LOOP_SAMPLE };
  const candidate = { limit: Number(limitMatch[1]), divisor: Number(divisorMatch[1]) };
  const valid =
    Number.isSafeInteger(candidate.limit) &&
    candidate.limit >= 1 &&
    candidate.limit <= 200 &&
    Number.isSafeInteger(candidate.divisor) &&
    candidate.divisor >= 1 &&
    candidate.divisor <= 200;
  return valid ? candidate : { ...FALLBACK_LOOP_SAMPLE };
}
