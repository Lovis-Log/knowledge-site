// Pure 1-D walk model for the `motion-trace` scene.
// Positions are multiples of 0.25 m, so binary floating point stays exact.
export const MOTION_TRACK = {
  min: -2,
  max: 6,
  start: 0,
  step: 0.25,
  demoOut: 4,
} as const;

export type WalkState = {
  /** Current coordinate on the track (m). */
  x: number;
  /** Turning points including the start and the current position. */
  vertices: number[];
};

export type WalkDirection = "positive" | "negative" | "none";

export type WalkMove = {
  state: WalkState;
  target: number;
  /** True when the requested coordinate was outside the track and clamped. */
  clamped: boolean;
  atBoundary: "min" | "max" | null;
};

export type WalkSummary = {
  x: number;
  vertices: number[];
  distance: number;
  displacement: number;
  magnitude: number;
  atStart: boolean;
  direction: WalkDirection;
  /** Distance beyond |displacement|, which is what a return trip adds. */
  surplus: number;
  equalityHolds: boolean;
};

function snap(raw: number): number {
  const clamped = Math.min(MOTION_TRACK.max, Math.max(MOTION_TRACK.min, raw));
  const snapped = Math.round(clamped / MOTION_TRACK.step) * MOTION_TRACK.step;
  return Math.min(MOTION_TRACK.max, Math.max(MOTION_TRACK.min, snapped));
}

export function clampTrack(raw: number): number {
  if (!Number.isFinite(raw)) throw new RangeError("Expected a finite track position");
  return snap(raw);
}

export function walkDistance(vertices: readonly number[]): number {
  let total = 0;
  for (let i = 1; i < vertices.length; i += 1) total += Math.abs(vertices[i] - vertices[i - 1]);
  return total;
}

function extendTrace(vertices: readonly number[], next: number): number[] {
  const out = [...vertices];
  if (out.length === 0) return [next];
  const last = out[out.length - 1];
  if (next === last) return out;
  if (out.length === 1) {
    out.push(next);
    return out;
  }
  const previousDirection = Math.sign(last - out[out.length - 2]);
  const direction = Math.sign(next - last);
  if (direction === previousDirection) out[out.length - 1] = next;
  else out.push(next);
  return out;
}

export function moveWalk(state: WalkState, rawTarget: number): WalkMove {
  if (!Number.isFinite(rawTarget)) throw new RangeError("Expected a finite track position");
  const clamped = rawTarget < MOTION_TRACK.min || rawTarget > MOTION_TRACK.max;
  const target = snap(rawTarget);
  const atBoundary = target === MOTION_TRACK.min ? "min" : target === MOTION_TRACK.max ? "max" : null;
  if (target === state.x) return { state, target, clamped, atBoundary };
  const vertices = extendTrace(state.vertices, target);
  return { state: { x: target, vertices }, target, clamped, atBoundary };
}

export function initialWalk(): WalkState {
  let state: WalkState = { x: MOTION_TRACK.start, vertices: [MOTION_TRACK.start] };
  state = moveWalk(state, MOTION_TRACK.demoOut).state;
  state = moveWalk(state, MOTION_TRACK.start).state;
  return state;
}

export function walkSummary(state: WalkState): WalkSummary {
  const distance = walkDistance(state.vertices);
  const displacement = state.x - MOTION_TRACK.start;
  const magnitude = Math.abs(displacement);
  return {
    x: state.x,
    vertices: [...state.vertices],
    distance,
    displacement,
    magnitude,
    atStart: state.x === MOTION_TRACK.start,
    direction: displacement > 0 ? "positive" : displacement < 0 ? "negative" : "none",
    surplus: distance - magnitude,
    equalityHolds: distance === magnitude,
  };
}
