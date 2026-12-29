/**
 * Pure mathematical model for `epsilon-n-compare` (zero DOM / React dependencies).
 * Shared by the interactive canvas scene, tests, and static fallback parity checks.
 */

import { alternatingSign, ex1Sequence, ex1ThresholdN } from "./scene-math";

export interface EpsilonNSceneContext {
  book: string;
  chapter: string;
}

export interface EpsilonNSceneConfig {
  initialEpsilon: number;
  comparisonCenter: 0 | 1;
  isCampusLecture04: boolean;
}

export const EPSILON_N_MIN = 0.02;
export const EPSILON_N_MAX = 0.32;
export const EPSILON_N_STEP = 0.005;
export const EPSILON_N_DEFAULT = 0.08;
export const EPSILON_N_CH04_DEFAULT = 0.05;
export const EPSILON_N_MAX_TERMS = 30;
export const EPSILON_N_ALT_TERMS = 14;
export const EPSILON_N_LIMIT = 1 / 3;
export const EPSILON_N_PRESETS = [0.02, 0.05, 0.08] as const;

const CAMPUS_MA_BOOK = "campus-mathematical-analysis";
const CAMPUS_MA_CH04 = "04-sequences-and-limits";

function clampNum(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Resolve chapter-specific initial ε and right-panel comparison center from
 * explicit `sceneContext` only (never inferred from UI language or URL).
 */
export function resolveEpsilonNConfig(
  sceneContext?: EpsilonNSceneContext,
): EpsilonNSceneConfig {
  const isCampusLecture04 =
    sceneContext?.book === CAMPUS_MA_BOOK && sceneContext?.chapter === CAMPUS_MA_CH04;
  if (isCampusLecture04) {
    return {
      initialEpsilon: EPSILON_N_CH04_DEFAULT,
      comparisonCenter: 1,
      isCampusLecture04: true,
    };
  }
  return {
    initialEpsilon: EPSILON_N_DEFAULT,
    comparisonCenter: 0,
    isCampusLecture04: false,
  };
}

/** Clamp and quantize ε to 3 decimal places within [EPSILON_N_MIN, EPSILON_N_MAX]. */
export function normalizeEpsilon(raw: number, fallback = EPSILON_N_DEFAULT): number {
  const safe = Number.isFinite(raw) ? raw : fallback;
  return clampNum(Math.round(safe * 1000) / 1000, EPSILON_N_MIN, EPSILON_N_MAX);
}

/**
 * Sufficient threshold from the Lecture 04 Ex. 1 proof:
 * N = max(2, floor(5 / (9 * eps)) + 1).
 * Uses +1e-12 guard so exact integer ratios 5/(9*eps) = k never under-floor to k-1.
 */
export function ex1ProofThresholdN(eps: number): number {
  return ex1ThresholdN(eps);
}

/**
 * Tighter sufficient threshold using strict n > N:
 * N = max(2, floor(5 / (9 * eps))).
 * For ε = 0.05, this yields 11 while the proof formula yields 12; both are sufficient,
 * and neither is the smallest possible index for |x_n - 1/3| < ε.
 */
export function ex1TightSufficientN(eps: number): number {
  const safeEps = Math.max(1e-12, eps);
  return Math.max(2, Math.floor(5 / (9 * safeEps) + 1e-12));
}

export interface Ex1TermSample {
  n: number;
  value: number;
  error: number;
  inside: boolean;
  afterThreshold: boolean;
}

export interface AlternatingTermSample {
  n: number;
  value: 1 | -1;
  distance: number;
  inside: boolean;
  parity: "even" | "odd";
}

export interface AlternatingContrastSummary {
  center: 0 | 1;
  lower: number;
  upper: number;
  terms: AlternatingTermSample[];
  insideCount: number;
  outsideCount: number;
  evenSubsequenceValue: 1;
  oddSubsequenceValue: -1;
}

export interface EpsilonNSnapshot {
  eps: number;
  limit: number;
  lowerBound: number;
  upperBound: number;
  thresholdN: number;
  tightSufficientN: number;
  maxDisplayedN: number;
  ex1Terms: Ex1TermSample[];
  displayedAfterThresholdCount: number;
  displayedAfterThresholdAllInside: boolean;
  contrast: AlternatingContrastSummary;
}

export function evaluateEx1Terms(
  eps: number,
  maxN = EPSILON_N_MAX_TERMS,
): Ex1TermSample[] {
  const thresholdN = ex1ProofThresholdN(eps);
  const terms: Ex1TermSample[] = [];
  for (let n = 2; n <= maxN; n++) {
    const value = ex1Sequence(n);
    const error = Math.abs(value - EPSILON_N_LIMIT);
    terms.push({
      n,
      value,
      error,
      inside: error < eps,
      afterThreshold: n > thresholdN,
    });
  }
  return terms;
}

export function evaluateAlternatingContrast(
  eps: number,
  comparisonCenter: 0 | 1,
  maxN = EPSILON_N_ALT_TERMS,
): AlternatingContrastSummary {
  const terms: AlternatingTermSample[] = [];
  let insideCount = 0;
  for (let n = 1; n <= maxN; n++) {
    const value = alternatingSign(n) as 1 | -1;
    const distance = Math.abs(value - comparisonCenter);
    const inside = distance < eps;
    if (inside) insideCount += 1;
    terms.push({
      n,
      value,
      distance,
      inside,
      parity: n % 2 === 0 ? "even" : "odd",
    });
  }
  return {
    center: comparisonCenter,
    lower: comparisonCenter - eps,
    upper: comparisonCenter + eps,
    terms,
    insideCount,
    outsideCount: maxN - insideCount,
    evenSubsequenceValue: 1,
    oddSubsequenceValue: -1,
  };
}

/**
 * Single authoritative snapshot evaluated from one exact ε so both panels,
 * hover/tap probe, and footer readouts stay strictly synchronized.
 */
export function evaluateEpsilonNSnapshot(
  rawEps: number,
  comparisonCenter: 0 | 1,
  maxN = EPSILON_N_MAX_TERMS,
  altMaxN = EPSILON_N_ALT_TERMS,
): EpsilonNSnapshot {
  const eps = normalizeEpsilon(rawEps);
  const thresholdN = ex1ProofThresholdN(eps);
  const tightSufficientN = ex1TightSufficientN(eps);
  const ex1Terms = evaluateEx1Terms(eps, maxN);
  const afterTerms = ex1Terms.filter((t) => t.afterThreshold);
  const contrast = evaluateAlternatingContrast(eps, comparisonCenter, altMaxN);
  return {
    eps,
    limit: EPSILON_N_LIMIT,
    lowerBound: EPSILON_N_LIMIT - eps,
    upperBound: EPSILON_N_LIMIT + eps,
    thresholdN,
    tightSufficientN,
    maxDisplayedN: maxN,
    ex1Terms,
    displayedAfterThresholdCount: afterTerms.length,
    displayedAfterThresholdAllInside: afterTerms.every((t) => t.inside),
    contrast,
  };
}
