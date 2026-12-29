// Pure geometry for the `lp-support` scene: two-variable linear programs.
// Shared by the interactive component (client) and the server-only snapshot builder.
// Coordinates use x₁ = x, x₂ = y. All presets below have integer vertices and
// normals restricted to the half-plane c = (1, t) with t = t10 / 10.

export interface LpPoint {
  x: number;
  y: number;
}

export interface LpConstraint {
  id: string;
  /** Coefficient of x₁. */
  a: number;
  /** Coefficient of x₂. */
  b: number;
  /** Right hand side: a·x₁ + b·x₂ ≤ rhs. */
  rhs: number;
}

export interface LpDualCertificate {
  /** Dual weights y for [constraint 0, constraint 1, constraint 2]. */
  weights: [number, number, number];
  /** Objective coefficients of the fixed lecture objective. */
  objective: [number, number];
  /** Aᵀy, which must be ≥ objective componentwise. */
  coverage: [number, number];
  /** b·y, the certified upper bound in objective units. */
  bound: number;
}

export interface LpPreset {
  id: "modeling" | "bakery";
  constraints: readonly LpConstraint[];
  /** z = scale · (x₁ + t·x₂). */
  scale: number;
  tDefault10: number;
  tMin10: number;
  tMax10: number;
  allowRotate: boolean;
  /** Optional dual certificate when the objective direction is fixed. */
  dual?: LpDualCertificate;
}

export type LpPresetId = LpPreset["id"];

export const LP_PRESETS: Record<LpPresetId, LpPreset> = {
  // Supplementary two-variable production model for the modelling chapter.
  // max z = x₁ + t x₂, t = 1 by default.
  // 2x₁ + x₂ ≤ 6, x₁ + 2x₂ ≤ 6, x₁, x₂ ≥ 0.
  // Vertices (0,0), (3,0), (2,2), (0,3). Edges have normals (2,1) ↔ t = 0.5
  // and (1,2) ↔ t = 2, so rotating the normal switches between a vertex and a
  // whole optimal edge.
  modeling: {
    id: "modeling",
    constraints: [
      { id: "c1", a: 2, b: 1, rhs: 6 },
      { id: "c2", a: 1, b: 2, rhs: 6 },
    ],
    scale: 1,
    tDefault10: 10,
    tMin10: 1,
    tMax10: 30,
    allowRotate: true,
  },
  // Lecture 12 bake sale: max 20x₁ + 20x₂ with 9 eggs, 8 cups sugar, 15 cups flour.
  // The direction stays at the lecture objective c = (20, 20) so the dual
  // certificate y = (4, 8, 0) and the bound $100 share the same dollar units.
  bakery: {
    id: "bakery",
    constraints: [
      { id: "eggs", a: 1, b: 3, rhs: 9 },
      { id: "sugar", a: 2, b: 1, rhs: 8 },
      { id: "flour", a: 1.5, b: 0, rhs: 15 },
    ],
    scale: 20,
    tDefault10: 10,
    tMin10: 10,
    tMax10: 10,
    allowRotate: false,
    dual: {
      weights: [4, 8, 0],
      objective: [20, 20],
      coverage: [20, 20],
      bound: 100,
    },
  },
};

export function lpPresetForContext(
  context?: { book: string; chapter: string },
): LpPresetId | undefined {
  if (!context) return undefined;
  if (context.book === "mit-discrete-applied-mathematics" && context.chapter === "12-linear-programming") {
    return "bakery";
  }
  if (context.book === "python-math-modeling" && context.chapter === "05-linear-programming") {
    return "modeling";
  }
  return undefined;
}

export function getLpPreset(id: LpPresetId): LpPreset {
  return LP_PRESETS[id];
}

function clean(value: number): number {
  if (Math.abs(value) < 1e-12) return 0;
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) < 1e-9) return rounded;
  return Math.round(value * 1e9) / 1e9;
}

interface HalfPlane {
  a: number;
  b: number;
  rhs: number;
}

function halfPlanes(preset: LpPreset): HalfPlane[] {
  return [
    ...preset.constraints.map(({ a, b, rhs }) => ({ a, b, rhs })),
    { a: -1, b: 0, rhs: 0 },
    { a: 0, b: -1, rhs: 0 },
  ];
}

function intersect(p: HalfPlane, q: HalfPlane): LpPoint | undefined {
  const det = p.a * q.b - p.b * q.a;
  if (Math.abs(det) < 1e-12) return undefined;
  return {
    x: clean((p.rhs * q.b - p.b * q.rhs) / det),
    y: clean((p.a * q.rhs - p.rhs * q.a) / det),
  };
}

/** Convex feasible polygon, counter-clockwise. Includes the non-negative quadrant. */
export function lpPolygon(preset: LpPreset): LpPoint[] {
  const planes = halfPlanes(preset);
  const points: LpPoint[] = [];
  for (let i = 0; i < planes.length; i += 1) {
    for (let j = i + 1; j < planes.length; j += 1) {
      const point = intersect(planes[i], planes[j]);
      if (!point) continue;
      if (!planes.every(h => h.a * point.x + h.b * point.y <= h.rhs + 1e-9)) continue;
      if (!points.some(other => Math.hypot(other.x - point.x, other.y - point.y) < 1e-9)) {
        points.push(point);
      }
    }
  }
  const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  return points.sort(
    (p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx),
  );
}

const polygonCache = new Map<LpPresetId, LpPoint[]>();

export function lpVertices(presetId: LpPresetId): LpPoint[] {
  let cached = polygonCache.get(presetId);
  if (!cached) {
    cached = lpPolygon(LP_PRESETS[presetId]);
    polygonCache.set(presetId, cached);
  }
  return cached;
}

export function isLpFeasible(presetId: LpPresetId, point: LpPoint, eps = 1e-9): boolean {
  const preset = LP_PRESETS[presetId];
  if (point.x < -eps || point.y < -eps) return false;
  return preset.constraints.every(c => c.a * point.x + c.b * point.y <= c.rhs + eps);
}

/**
 * Scaled linear form with integer coefficients:
 * L(x, y) = 100·(x + t·y) = 100x + 10·t10·y.
 * The objective line is L(x, y) = c; the support value is max over the polygon.
 */
export function lpLinear(t10: number, point: LpPoint): number {
  return 100 * point.x + 10 * t10 * point.y;
}

/** Support constant of the line L = c that touches the polygon last, in L units. */
export function lpSupport(presetId: LpPresetId, t10: number): number {
  let best = -Infinity;
  for (const point of lpVertices(presetId)) {
    const value = lpLinear(t10, point);
    if (value > best) best = value;
  }
  return best;
}

export interface LpOptimum {
  kind: "vertex" | "edge";
  points: LpPoint[];
  /** Support constant c* in L units (100 · k*). */
  constant: number;
  /** k* = x₁ + t·x₂ at the optimum. */
  k: number;
  /** Objective value z* = scale · k*. */
  z: number;
}

export function lpOptimum(presetId: LpPresetId, t10: number): LpOptimum {
  const preset = LP_PRESETS[presetId];
  const vertices = lpVertices(presetId);
  const values = vertices.map(point => lpLinear(t10, point));
  const best = Math.max(...values);
  const points = vertices.filter((_, index) => values[index] === best);
  const kind = points.length > 1 ? "edge" : "vertex";
  return { kind, points, constant: best, k: best / 100, z: (preset.scale * best) / 100 };
}

/** Highest allowed line constant for the slider: one k-unit past the optimum. */
export function lpLineLimit(presetId: LpPresetId, t10: number): number {
  return lpSupport(presetId, t10) + 100;
}

/** Clamp a dragged line constant and snap onto the supporting line when close. */
export function lpSnapLine(presetId: LpPresetId, t10: number, rawC: number): number {
  const support = lpSupport(presetId, t10);
  const limit = support + 100;
  let c = Math.round(Number.isFinite(rawC) ? rawC : 0);
  if (c < 0) c = 0;
  if (c > limit) c = limit;
  if (Math.abs(c - support) <= 2) c = support;
  return c;
}

export function lpSliderMaxZ(presetId: LpPresetId, t10: number): number {
  const preset = LP_PRESETS[presetId];
  return (preset.scale * lpLineLimit(presetId, t10)) / 100;
}

export function lpZ(presetId: LpPresetId, c: number): number {
  return (LP_PRESETS[presetId].scale * c) / 100;
}

export type LpLineStatus = "below" | "support" | "outside";

export function lpLineStatus(presetId: LpPresetId, t10: number, c: number): LpLineStatus {
  const support = lpSupport(presetId, t10);
  if (c === support) return "support";
  return c < support ? "below" : "outside";
}

export interface LpSlack {
  id: string;
  value: number;
}

export function lpSlacks(presetId: LpPresetId, point: LpPoint): LpSlack[] {
  return LP_PRESETS[presetId].constraints.map(constraint => ({
    id: constraint.id,
    value: clean(constraint.rhs - (constraint.a * point.x + constraint.b * point.y)),
  }));
}

/** Change the direction while keeping a tangent line tangent; otherwise keep c clamped. */
export function lpChangeDirection(
  presetId: LpPresetId,
  oldT10: number,
  c: number,
  newT10: number,
): { t10: number; c: number } {
  const preset = LP_PRESETS[presetId];
  const t10 = Math.min(preset.tMax10, Math.max(preset.tMin10, Math.round(newT10)));
  const wasTangent = c === lpSupport(presetId, oldT10);
  if (wasTangent) return { t10, c: lpSupport(presetId, t10) };
  return { t10, c: lpSnapLine(presetId, t10, c) };
}

/** Unit direction of the objective normal (1, t) in mathematical coordinates. */
export function lpNormal(t10: number): LpPoint {
  const length = Math.hypot(10, t10);
  return { x: 10 / length, y: t10 / length };
}

/** Angle bounds (radians) correspond to t ∈ [tMin, tMax]. */
export function lpAngleBounds(presetId: LpPresetId): { min: number; max: number } {
  const preset = LP_PRESETS[presetId];
  return {
    min: Math.atan(preset.tMin10 / 10),
    max: Math.atan(preset.tMax10 / 10),
  };
}

/** Map a pointer position around a compass centre to the snapped ratio t10. */
export function lpRotateFromPointer(
  presetId: LpPresetId,
  centre: LpPoint,
  pointer: LpPoint,
): number {
  const preset = LP_PRESETS[presetId];
  const bounds = lpAngleBounds(presetId);
  let angle = Math.atan2(pointer.y - centre.y, pointer.x - centre.x);
  if (angle < bounds.min) angle = bounds.min;
  if (angle > bounds.max) angle = bounds.max;
  const t10 = Math.round(10 * Math.tan(angle));
  return Math.min(preset.tMax10, Math.max(preset.tMin10, t10));
}

/** Point on the objective line closest to the anchor (used for the drag handle). */
export function lpHandlePoint(t10: number, c: number, anchor: LpPoint): LpPoint {
  const t = t10 / 10;
  const k = c / 100;
  const norm2 = 1 + t * t;
  const delta = (k - (anchor.x + t * anchor.y)) / norm2;
  return { x: anchor.x + delta, y: anchor.y + delta * t };
}

export interface LpBox {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/** Clip the objective line 100x + 10·t10·y = c to a drawing box. */
export function lpClipLine(t10: number, c: number, box: LpBox): [LpPoint, LpPoint] | undefined {
  const a = 100;
  const b = 10 * t10;
  const candidates: LpPoint[] = [];
  const add = (x: number, y: number) => {
    if (x < box.xMin - 1e-9 || x > box.xMax + 1e-9) return;
    if (y < box.yMin - 1e-9 || y > box.yMax + 1e-9) return;
    if (!candidates.some(p => Math.hypot(p.x - x, p.y - y) < 1e-9)) candidates.push({ x, y });
  };
  for (const x of [box.xMin, box.xMax]) add(x, (c - a * x) / b);
  for (const y of [box.yMin, box.yMax]) add((c - b * y) / a, y);
  if (candidates.length < 2) return undefined;
  let best: [LpPoint, LpPoint] = [candidates[0], candidates[1]];
  let bestDistance = -1;
  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const distance = Math.hypot(candidates[i].x - candidates[j].x, candidates[i].y - candidates[j].y);
      if (distance > bestDistance) {
        bestDistance = distance;
        best = [candidates[i], candidates[j]];
      }
    }
  }
  return best;
}

/** Indicator whether the given line touches the feasible polygon (used by tests). */
export function lpLineTouchesPolygon(presetId: LpPresetId, t10: number, c: number): boolean {
  const support = lpSupport(presetId, t10);
  return c >= 0 && c <= support;
}
