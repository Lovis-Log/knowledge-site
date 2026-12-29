// Pure data and curves for the `fit-vs-interpolate` scene.
// One draggable middle sample shares the same coordinates with a degree-4
// Lagrange interpolating polynomial and a least-squares straight line.

export interface FitSample {
  x: number;
  y: number;
}

export interface FitSampleConfig {
  /** Fixed samples plus one draggable middle sample. */
  initial: readonly FitSample[];
  dragIndex: number;
  /** Dragging domain for the middle sample (snapped to `snap`). */
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  snap: number;
  /** Fixed drawing domain shared by both curves. */
  domain: { xMin: number; xMax: number; yMin: number; yMax: number };
}

const snap = 0.25;

export const FIT_SAMPLE_CONFIG: FitSampleConfig = {
  initial: [
    { x: 1, y: 2.25 },
    { x: 2, y: 2.75 },
    { x: 3, y: 2.5 },
    { x: 4, y: 3.25 },
    { x: 5, y: 3 },
  ],
  dragIndex: 2,
  xMin: 0.75,
  xMax: 5.25,
  yMin: 0.25,
  yMax: 4.5,
  snap,
  domain: { xMin: 0.5, xMax: 5.5, yMin: 0, yMax: 4.5 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function snapTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

/** Clamp and snap a dragged sample position into the allowed drawing reach. */
export function fitClampSample(
  config: FitSampleConfig,
  x: number,
  y: number,
): FitSample {
  return {
    x: snapTo(clamp(x, config.xMin, config.xMax), config.snap),
    y: snapTo(clamp(y, config.yMin, config.yMax), config.snap),
  };
}

export function fitWithSample(
  config: FitSampleConfig,
  base: readonly FitSample[],
  sample: FitSample,
): FitSample[] {
  return base.map((point, index) => (index === config.dragIndex ? sample : point));
}

export interface DuplicateX {
  duplicate: boolean;
  /** Repeated x values, sorted ascending. */
  values: number[];
}

export function fitDuplicateX(points: readonly FitSample[], eps = 1e-9): DuplicateX {
  const values: number[] = [];
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      if (Math.abs(points[i].x - points[j].x) < eps) {
        if (!values.includes(points[i].x)) values.push(points[i].x);
      }
    }
  }
  return { duplicate: values.length > 0, values: values.sort((a, b) => a - b) };
}

/**
 * Degree-(n−1) Lagrange interpolant evaluated at x.
 * Returns undefined when two samples share an x coordinate: no function can
 * pass through both points when their y values disagree, and the chapter
 * requires strictly increasing nodes.
 */
export function fitLagrangeValue(points: readonly FitSample[], x: number): number | undefined {
  if (fitDuplicateX(points).duplicate) return undefined;
  let total = 0;
  for (let i = 0; i < points.length; i += 1) {
    let basis = 1;
    for (let j = 0; j < points.length; j += 1) {
      if (i === j) continue;
      basis *= (x - points[j].x) / (points[i].x - points[j].x);
    }
    total += points[i].y * basis;
  }
  return total;
}

/** Sampled polyline of the interpolant; undefined when x coordinates repeat. */
export function fitCurve(
  points: readonly FitSample[],
  xMin: number,
  xMax: number,
  samples = 220,
): Array<[number, number]> | undefined {
  if (fitDuplicateX(points).duplicate) return undefined;
  const curve: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    const y = fitLagrangeValue(points, x);
    if (y === undefined || !Number.isFinite(y)) continue;
    curve.push([x, y]);
  }
  return curve;
}

export interface LinearFit {
  /** Intercept b₀. */
  b0: number;
  /** Slope b₁. */
  b1: number;
  /** Residual sum of squares Σ (yᵢ − (b₀ + b₁xᵢ))². */
  sse: number;
  /** Vertical residuals yᵢ − (b₀ + b₁xᵢ). */
  residuals: number[];
  maxAbsResidual: number;
}

export function fitLine(points: readonly FitSample[]): LinearFit {
  const n = points.length;
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / n;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const point of points) {
    sxx += (point.x - meanX) ** 2;
    sxy += (point.x - meanX) * (point.y - meanY);
  }
  const b1 = sxy / sxx;
  const b0 = meanY - b1 * meanX;
  const residuals = points.map(point => point.y - (b0 + b1 * point.x));
  const sse = residuals.reduce((sum, value) => sum + value * value, 0);
  return {
    b0,
    b1,
    sse,
    residuals,
    maxAbsResidual: Math.max(...residuals.map(Math.abs)),
  };
}

export interface InterpolationFitSummary {
  duplicate: DuplicateX;
  interpolation?: {
    /** Maximum |P(xᵢ) − yᵢ| over all nodes. Zero when interpolation succeeds. */
    maxNodeResidual: number;
    order: number;
  };
  fit: LinearFit;
}

export function fitSummary(points: readonly FitSample[]): InterpolationFitSummary {
  const duplicate = fitDuplicateX(points);
  let interpolation: InterpolationFitSummary["interpolation"];
  if (!duplicate.duplicate) {
    const nodeResiduals = points.map(point => Math.abs((fitLagrangeValue(points, point.x) ?? Infinity) - point.y));
    interpolation = {
      maxNodeResidual: Math.max(...nodeResiduals),
      order: points.length - 1,
    };
  }
  return { duplicate, interpolation, fit: fitLine(points) };
}
