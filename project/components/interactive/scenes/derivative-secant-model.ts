/**
 * Pure mathematical and pointer-interaction model for `derivative-secant`
 * (zero DOM / React dependencies).
 *
 * Preserves legacy `pro-math-models.ts` invariants untouched while explicitly
 * modeling coincident points (h = 0, secant undefined, division disabled),
 * domain boundaries (`sqrt`), and non-differentiable corners (`abs`).
 */

import {
  DERIVATIVE_MAX_ABS_H,
  DERIVATIVE_PRESETS,
  DERIVATIVE_ZOOM_LEVELS,
  evalDerivativeExact,
  evalDerivativeFn,
  type BilingualLabel,
  type DerivativeFnId,
  type DerivativeView,
} from "./pro-math-models";

export interface SecantSceneContext {
  book: string;
  chapter: string;
}

export type SecantFnId = DerivativeFnId | "abs" | "sqrt";

export interface SecantFnPreset extends BilingualLabel {
  id: SecantFnId;
  formula: string;
  derivativeFormula: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  /** Inclusive mathematical domain bounds; null means unbounded. */
  domainMin: number | null;
  domainMax: number | null;
  defaultX0: number;
  defaultH: number;
  hMin: number;
  hMax: number;
}

export interface DerivativeSecantSceneConfig {
  initialFnId: SecantFnId;
  initialX0: number;
  initialH: number;
  hMin: number;
  hMax: number;
  isCampusLecture11: boolean;
}

export const SECANT_COINCIDENT_EPS = 1e-9;
export const SECANT_STEP_H = 0.01;
export const SECANT_STEP_X0 = 0.05;
export const SECANT_DOMAIN_PAD = 0.06;
export const SECANT_ZOOM_LEVELS = DERIVATIVE_ZOOM_LEVELS;

const CAMPUS_MA_BOOK = "campus-mathematical-analysis";
const CAMPUS_MA_CH11 = "11-derivatives-and-differentiation-rules";

export const SECANT_PRESETS: readonly SecantFnPreset[] = [
  ...DERIVATIVE_PRESETS.map((p) => ({
    ...p,
    domainMin: null as number | null,
    domainMax: null as number | null,
  })),
  {
    id: "abs",
    zh: "绝对值 |x|",
    en: "Absolute |x|",
    formula: "f(x) = |x|",
    derivativeFormula: "x ≠ 0 时 f′(x) = sgn(x)；x = 0 不可导",
    xMin: -2.2,
    xMax: 2.2,
    yMin: -0.4,
    yMax: 2.6,
    domainMin: null,
    domainMax: null,
    defaultX0: 0.0,
    defaultH: 0.6,
    hMin: -DERIVATIVE_MAX_ABS_H,
    hMax: DERIVATIVE_MAX_ABS_H,
  },
  {
    id: "sqrt",
    zh: "根式 √x",
    en: "Square root √x",
    formula: "f(x) = √x (x ≥ 0)",
    derivativeFormula: "x > 0 时 f′(x) = 1/(2√x)；x = 0 不可导",
    xMin: -0.4,
    xMax: 3.2,
    yMin: -0.3,
    yMax: 2.1,
    domainMin: 0,
    domainMax: null,
    defaultX0: 1.0,
    defaultH: 0.6,
    hMin: -DERIVATIVE_MAX_ABS_H,
    hMax: DERIVATIVE_MAX_ABS_H,
  },
];

function clampNum(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundToStep(value: number, decimals = 2): number {
  const scale = Math.pow(10, decimals);
  const rounded = Math.round(value * scale) / scale;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function getSecantPreset(id: SecantFnId): SecantFnPreset {
  return SECANT_PRESETS.find((p) => p.id === id) ?? SECANT_PRESETS[0];
}

/**
 * Resolve chapter-specific initial configuration strictly from `sceneContext`.
 * Existing 4 chapters keep legacy default (x2, x0 = 1.0, h = 0.8, h ∈ [-2, 2]);
 * Campus Mathematical Analysis Ch. 11 uses P(1, 1) with Q(1 + h, (1 + h)²) and h = 0.7 in [-0.9, 0.9].
 */
export function resolveDerivativeSecantConfig(
  sceneContext?: SecantSceneContext,
): DerivativeSecantSceneConfig {
  const isCampusLecture11 =
    sceneContext?.book === CAMPUS_MA_BOOK && sceneContext?.chapter === CAMPUS_MA_CH11;
  if (isCampusLecture11) {
    return {
      initialFnId: "x2",
      initialX0: 1.0,
      initialH: 0.7,
      hMin: -0.9,
      hMax: 0.9,
      isCampusLecture11: true,
    };
  }
  const legacy = getSecantPreset("x2");
  return {
    initialFnId: legacy.id,
    initialX0: legacy.defaultX0,
    initialH: legacy.defaultH,
    hMin: legacy.hMin,
    hMax: legacy.hMax,
    isCampusLecture11: false,
  };
}

export function isSecantPointInDomain(id: SecantFnId, x: number): boolean {
  if (!Number.isFinite(x)) return false;
  const meta = getSecantPreset(id);
  if (meta.domainMin !== null && x < meta.domainMin - 1e-12) return false;
  if (meta.domainMax !== null && x > meta.domainMax + 1e-12) return false;
  return true;
}

export function secantX0Bounds(id: SecantFnId): { min: number; max: number } {
  const meta = getSecantPreset(id);
  const plotLo = meta.xMin + SECANT_DOMAIN_PAD;
  const plotHi = meta.xMax - SECANT_DOMAIN_PAD;
  const min = meta.domainMin !== null ? Math.max(plotLo, meta.domainMin) : plotLo;
  const max = meta.domainMax !== null ? Math.min(plotHi, meta.domainMax) : plotHi;
  return { min: roundToStep(min, 4), max: roundToStep(max, 4) };
}

export function evalSecantFn(id: SecantFnId, x: number): number {
  if (!isSecantPointInDomain(id, x)) return Number.NaN;
  switch (id) {
    case "abs":
      return Math.abs(x);
    case "sqrt":
      return Math.sqrt(Math.max(0, x));
    default:
      return evalDerivativeFn(id, x);
  }
}

export type TangentStatus =
  | "differentiable"
  | "corner"
  | "boundary-vertical"
  | "out-of-domain";

export interface TangentInfo {
  status: TangentStatus;
  exactDerivative: number | null;
  leftDerivative: number | null;
  rightDerivative: number | null;
}

export function evaluateSecantTangent(id: SecantFnId, x0: number): TangentInfo {
  if (!isSecantPointInDomain(id, x0)) {
    return {
      status: "out-of-domain",
      exactDerivative: null,
      leftDerivative: null,
      rightDerivative: null,
    };
  }
  if (id === "abs") {
    if (Math.abs(x0) < 1e-9) {
      return {
        status: "corner",
        exactDerivative: null,
        leftDerivative: -1,
        rightDerivative: 1,
      };
    }
    const d = x0 > 0 ? 1 : -1;
    return {
      status: "differentiable",
      exactDerivative: d,
      leftDerivative: d,
      rightDerivative: d,
    };
  }
  if (id === "sqrt") {
    if (x0 <= 1e-9) {
      return {
        status: "boundary-vertical",
        exactDerivative: null,
        leftDerivative: null,
        rightDerivative: Infinity,
      };
    }
    const d = 1 / (2 * Math.sqrt(x0));
    return {
      status: "differentiable",
      exactDerivative: d,
      leftDerivative: d,
      rightDerivative: d,
    };
  }
  const d = evalDerivativeExact(id, x0);
  return {
    status: "differentiable",
    exactDerivative: d,
    leftDerivative: d,
    rightDerivative: d,
  };
}

export interface NormalizedInteractiveSecant {
  x0: number;
  h: number;
  coincident: boolean;
}

export interface NormalizeSecantOptions {
  hMin?: number;
  hMax?: number;
  decimals?: number;
}

/**
 * Clamp (x0, h) into valid domain & plot window while explicitly supporting h = 0
 * (coincident state). Never invokes legacy `normalizeSecantParams` with h = 0.
 */
export function normalizeInteractiveSecantParams(
  id: SecantFnId,
  rawX0: number,
  rawH: number,
  options: NormalizeSecantOptions = {},
): NormalizedInteractiveSecant {
  const meta = getSecantPreset(id);
  const { min: lo, max: hi } = secantX0Bounds(id);
  const decimals = options.decimals ?? 2;
  const hMin = options.hMin ?? meta.hMin;
  const hMax = options.hMax ?? meta.hMax;

  const safeX0 = Number.isFinite(rawX0) ? rawX0 : meta.defaultX0;
  const safeH = Number.isFinite(rawH) ? rawH : meta.defaultH;

  const x0 = roundToStep(clampNum(safeX0, lo, hi), decimals);
  let h = clampNum(safeH, hMin, hMax);
  let x1 = clampNum(x0 + h, lo, hi);
  h = roundToStep(x1 - x0, decimals);
  x1 = x0 + h;
  if (x1 < lo - 1e-9) h = roundToStep(lo - x0, decimals);
  if (x1 > hi + 1e-9) h = roundToStep(hi - x0, decimals);

  const coincident = Math.abs(h) < SECANT_COINCIDENT_EPS;
  return {
    x0,
    h: coincident ? 0 : h,
    coincident,
  };
}

/**
 * Feasible x₀ range for a fixed step h: x₀ and x₀ + h must both stay inside
 * the padded plot/domain bounds. Moving P therefore keeps h fixed instead of
 * silently shrinking it at the edge.
 */
export function secantBaseX0Bounds(
  id: SecantFnId,
  h: number,
  options: NormalizeSecantOptions = {},
): { min: number; max: number } {
  const meta = getSecantPreset(id);
  const { min: lo, max: hi } = secantX0Bounds(id);
  const decimals = options.decimals ?? 2;
  const hMin = options.hMin ?? meta.hMin;
  const hMax = options.hMax ?? meta.hMax;
  const safeH = Number.isFinite(h) ? h : meta.defaultH;
  let nh = roundToStep(clampNum(safeH, hMin, hMax), decimals);
  if (Math.abs(nh) < SECANT_COINCIDENT_EPS) nh = 0;
  const min = roundToStep(Math.max(lo, lo - nh), decimals);
  const max = roundToStep(Math.min(hi, hi - nh), decimals);
  return { min, max };
}

/** Move the base point P while keeping the current step h (and therefore Q − P) fixed. */
export function moveInteractiveSecantBase(
  id: SecantFnId,
  rawX0: number,
  currentH: number,
  options: NormalizeSecantOptions = {},
): NormalizedInteractiveSecant {
  const meta = getSecantPreset(id);
  const decimals = options.decimals ?? 2;
  const hMin = options.hMin ?? meta.hMin;
  const hMax = options.hMax ?? meta.hMax;
  const safeH = Number.isFinite(currentH) ? currentH : meta.defaultH;
  let h = roundToStep(clampNum(safeH, hMin, hMax), decimals);
  const coincident = Math.abs(h) < SECANT_COINCIDENT_EPS;
  h = coincident ? 0 : h;
  const { min, max } = secantBaseX0Bounds(id, h, options);
  const safeX0 = Number.isFinite(rawX0) ? rawX0 : meta.defaultX0;
  const x0 = roundToStep(clampNum(safeX0, min, max), decimals);
  return { x0, h, coincident };
}

/**
 * Exact decimal-hundredth step for h so keyboard stepping (`±0.01`) enters
 * coincident `h = 0` cleanly without floating-point drift (e.g. -0.01 + 0.01 === 0).
 */
export function stepSecantH(
  id: SecantFnId,
  x0: number,
  currentH: number,
  delta: number,
  options: NormalizeSecantOptions = {},
): NormalizedInteractiveSecant {
  const currentCents = Math.round(currentH * 100);
  const deltaCents = Math.round(delta * 100);
  const nextH = (currentCents + deltaCents) / 100;
  return normalizeInteractiveSecantParams(id, x0, nextH, options);
}

export type SecantStatus = "defined" | "coincident" | "out-of-domain";

export interface SecantEvaluation {
  fnId: SecantFnId;
  x0: number;
  y0: number | null;
  h: number;
  x1: number;
  y1: number | null;
  deltaY: number | null;
  secantStatus: SecantStatus;
  /** Strictly null when coincident (h = 0) or out-of-domain — division is disabled. */
  secantSlope: number | null;
  secantError: number | null;
  tangent: TangentInfo;
}

/**
 * Evaluate secant and tangent state from a single (fnId, x0, h).
 * Explicitly disables division whenever |h| < SECANT_COINCIDENT_EPS or out-of-domain.
 */
export function evaluateSecantState(
  id: SecantFnId,
  x0: number,
  h: number,
): SecantEvaluation {
  const tangent = evaluateSecantTangent(id, x0);
  const x0In = isSecantPointInDomain(id, x0);
  const x1 = x0 + h;
  const x1In = isSecantPointInDomain(id, x1);
  const y0 = x0In ? evalSecantFn(id, x0) : null;
  const y1 = x1In ? evalSecantFn(id, x1) : null;

  if (!x0In || !x1In || y0 === null || y1 === null) {
    return {
      fnId: id,
      x0,
      y0,
      h,
      x1,
      y1,
      deltaY: null,
      secantStatus: "out-of-domain",
      secantSlope: null,
      secantError: null,
      tangent,
    };
  }

  if (Math.abs(h) < SECANT_COINCIDENT_EPS) {
    return {
      fnId: id,
      x0,
      y0,
      h: 0,
      x1: x0,
      y1: y0,
      deltaY: 0,
      secantStatus: "coincident",
      secantSlope: null,
      secantError: null,
      tangent,
    };
  }

  const deltaY = y1 - y0;
  const slope = deltaY / h;
  const err =
    tangent.exactDerivative !== null ? Math.abs(slope - tangent.exactDerivative) : null;

  return {
    fnId: id,
    x0,
    y0,
    h,
    x1,
    y1,
    deltaY,
    secantStatus: "defined",
    secantSlope: slope,
    secantError: err,
    tangent,
  };
}

export function secantZoomView(
  id: SecantFnId,
  x0: number,
  zoom: number,
): DerivativeView {
  const meta = getSecantPreset(id);
  const z = Number.isFinite(zoom) && zoom > 1 ? zoom : 1;
  if (z === 1) {
    return { xMin: meta.xMin, xMax: meta.xMax, yMin: meta.yMin, yMax: meta.yMax };
  }
  const cx = x0;
  const cy = isSecantPointInDomain(id, x0) ? evalSecantFn(id, x0) : 0;
  const halfW = (meta.xMax - meta.xMin) / (2 * z);
  const halfH = (meta.yMax - meta.yMin) / (2 * z);
  return {
    xMin: cx - halfW,
    xMax: cx + halfW,
    yMin: cy - halfH,
    yMax: cy + halfH,
  };
}

/* ===================== Pointer drag state machine ===================== */

export type SecantDragHandle = "p0" | "p1";

export interface SecantDragSession {
  pointerId: number;
  handle: SecantDragHandle;
  startX0: number;
  startH: number;
  grabOffsetWorldX: number;
  pendingWorldX: number | null;
  dirty: boolean;
}

export function beginSecantDrag(
  pointerId: number,
  handle: SecantDragHandle,
  currentX0: number,
  currentH: number,
  pointerWorldX: number,
): SecantDragSession {
  const anchorWorldX = handle === "p0" ? currentX0 : currentX0 + currentH;
  return {
    pointerId,
    handle,
    startX0: currentX0,
    startH: currentH,
    grabOffsetWorldX: pointerWorldX - anchorWorldX,
    pendingWorldX: null,
    dirty: false,
  };
}

export function recordSecantDragMove(
  session: SecantDragSession | null,
  pointerId: number,
  pointerWorldX: number,
): boolean {
  if (!session || session.pointerId !== pointerId) return false;
  session.pendingWorldX = pointerWorldX;
  session.dirty = true;
  return true;
}

export function consumeSecantDragMove(
  session: SecantDragSession | null,
  fnId: SecantFnId,
  currentX0: number,
  currentH: number,
  options: NormalizeSecantOptions = {},
): NormalizedInteractiveSecant | null {
  if (!session || !session.dirty || session.pendingWorldX === null) return null;
  const targetWorldX = session.pendingWorldX - session.grabOffsetWorldX;
  session.dirty = false;
  if (session.handle === "p0") {
    return moveInteractiveSecantBase(fnId, targetWorldX, currentH, options);
  }
  return normalizeInteractiveSecantParams(fnId, currentX0, targetWorldX - currentX0, options);
}

export interface SecantDragResolution {
  handled: boolean;
  committed: boolean;
  x0: number;
  h: number;
  coincident: boolean;
}

export function finishSecantDrag(
  session: SecantDragSession | null,
  pointerId: number,
  commit: boolean,
  fnId: SecantFnId,
  currentX0: number,
  currentH: number,
  finalWorldX?: number,
  options: NormalizeSecantOptions = {},
): SecantDragResolution {
  if (!session || session.pointerId !== pointerId) {
    return {
      handled: false,
      committed: false,
      x0: currentX0,
      h: currentH,
      coincident: Math.abs(currentH) < SECANT_COINCIDENT_EPS,
    };
  }
  if (!commit) {
    return {
      handled: true,
      committed: false,
      x0: session.startX0,
      h: session.startH,
      coincident: Math.abs(session.startH) < SECANT_COINCIDENT_EPS,
    };
  }
  if (finalWorldX !== undefined) {
    session.pendingWorldX = finalWorldX;
    session.dirty = true;
  }
  const applied = consumeSecantDragMove(session, fnId, currentX0, currentH, options);
  const nextX0 = applied ? applied.x0 : currentX0;
  const nextH = applied ? applied.h : currentH;
  return {
    handled: true,
    committed: true,
    x0: nextX0,
    h: nextH,
    coincident: Math.abs(nextH) < SECANT_COINCIDENT_EPS,
  };
}
