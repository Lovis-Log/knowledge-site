export interface ArraySample {
  values: number[];
  baseAddress: number;
  elementSize: number;
}

export const ARRAY_OFFSET_TITLE = {
  zh: "指针移动：下标与地址",
  en: "Moving a pointer: index and address",
} as const;

// Generic sample used when a scene is mounted without a chapter snapshot.
// Chapter-specific samples arrive through snapshot.rows (see lib/visual-cpp.ts).
export const FALLBACK_ARRAY_SAMPLE: ArraySample = {
  values: [2, 4, 6, 8],
  baseAddress: 0x00001000,
  elementSize: 4,
};

function cloneSample(sample: ArraySample): ArraySample {
  return { values: [...sample.values], baseAddress: sample.baseAddress, elementSize: sample.elementSize };
}

export function sanitizeArraySample(sample: ArraySample): ArraySample {
  const values = sample.values;
  const valid =
    Array.isArray(values) &&
    values.length >= 1 &&
    values.length <= 32 &&
    values.every((value) => Number.isSafeInteger(value)) &&
    Number.isSafeInteger(sample.baseAddress) &&
    sample.baseAddress >= 0 &&
    Number.isSafeInteger(sample.elementSize) &&
    sample.elementSize >= 1 &&
    sample.elementSize <= 64;
  return valid ? cloneSample(sample) : cloneSample(FALLBACK_ARRAY_SAMPLE);
}

export function formatPointerAddress(address: number): string {
  return "0x" + Math.max(0, Math.trunc(address)).toString(16).toUpperCase().padStart(8, "0");
}

export interface PointerPosition {
  index: number;
  length: number;
  maxIndex: number;
  address: number;
  offsetBytes: number;
  hex: string;
  state: "element" | "one-past-end";
  dereferenceable: boolean;
  value: number | null;
  expression: string;
}

export function pointerAt(index: number, raw: ArraySample): PointerPosition {
  const sample = sanitizeArraySample(raw);
  const length = sample.values.length;
  const i = Number.isFinite(index) ? Math.min(length, Math.max(0, Math.trunc(index))) : 0;
  const onePast = i === length;
  const offsetBytes = i * sample.elementSize;
  const address = sample.baseAddress + offsetBytes;
  return {
    index: i,
    length,
    maxIndex: length,
    address,
    offsetBytes,
    hex: formatPointerAddress(address),
    state: onePast ? "one-past-end" : "element",
    dereferenceable: !onePast,
    value: onePast ? null : sample.values[i]!,
    expression: `a + ${i}`,
  };
}

export type DereferenceResult =
  | { allowed: true; value: number; index: number }
  | { allowed: false; reason: "one-past-end" | "out-of-range"; index: number };

export function dereferenceAt(index: number, raw: ArraySample): DereferenceResult {
  const sample = sanitizeArraySample(raw);
  const length = sample.values.length;
  if (!Number.isInteger(index) || index < 0 || index > length) {
    return { allowed: false, reason: "out-of-range", index };
  }
  if (index === length) return { allowed: false, reason: "one-past-end", index };
  return { allowed: true, value: sample.values[index]!, index };
}

export type MoveBoundary = "before-start" | "past-one-past-end";

export interface MoveResult {
  ok: boolean;
  index: number;
  boundary?: MoveBoundary;
}

export function movePointer(current: number, delta: number, raw: ArraySample): MoveResult {
  const sample = sanitizeArraySample(raw);
  const length = sample.values.length;
  const from = Number.isFinite(current) ? Math.min(length, Math.max(0, Math.trunc(current))) : 0;
  const step = Number.isFinite(delta) ? Math.trunc(delta) : 0;
  const target = from + step;
  if (target < 0) return { ok: false, index: from, boundary: "before-start" };
  if (target > length) return { ok: false, index: from, boundary: "past-one-past-end" };
  return { ok: true, index: target };
}

/**
 * Rebuilds the array sample from the snapshot.table rows emitted by
 * lib/visual-cpp.ts. Missing or malformed rows fall back to the generic sample.
 */
export function parseArraySample(rows: readonly (readonly string[])[] | undefined): ArraySample {
  if (!rows?.length) return cloneSample(FALLBACK_ARRAY_SAMPLE);
  const parsedValues = new Map<number, number>();
  const seenRows = new Set<number>();
  let baseAddress: number | undefined;
  let stride: number | undefined;
  for (const row of rows) {
    if (!Array.isArray(row) || !row.length) continue;
    const label = String(row[0] ?? "").trim();
    const match = /^a\s*\+\s*(\d+)$/.exec(label);
    if (!match) continue;
    const index = Number(match[1]);
    if (!Number.isSafeInteger(index) || index < 0 || seenRows.has(index)) continue;
    seenRows.add(index);
    const text = row.map((cell) => String(cell ?? "")).join(" ");
    const address = /0x([0-9a-fA-F]+)/.exec(text);
    if (address && index === 0) baseAddress = parseInt(address[1], 16);
    if (address && index === 1 && baseAddress !== undefined) {
      const next = parseInt(address[1], 16);
      if (next > baseAddress) stride = next - baseAddress;
    }
    const value = new RegExp(`a\\[${index}\\]\\s*=\\s*(-?\\d+)`).exec(text);
    if (value) parsedValues.set(index, Number(value[1]));
  }
  const count = parsedValues.size;
  if (count < 1) return cloneSample(FALLBACK_ARRAY_SAMPLE);
  const values: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const value = parsedValues.get(i);
    if (value === undefined) return cloneSample(FALLBACK_ARRAY_SAMPLE);
    values.push(value);
  }
  if (baseAddress === undefined || !Number.isSafeInteger(baseAddress) || baseAddress < 0) {
    return cloneSample(FALLBACK_ARRAY_SAMPLE);
  }
  const elementSize = stride && Number.isSafeInteger(stride) && stride > 0 && stride <= 64 ? stride : 4;
  return { values, baseAddress, elementSize };
}
