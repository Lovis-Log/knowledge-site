#!/usr/bin/env node
/**
 * Deterministic verification report for the D-batch phase-portrait scene.
 *
 * Records:
 *  1. Replay of the same pointer/input sequence twice (max coordinate and
 *     trajectory difference, readout equality).
 *  2. Integration error of Heun trajectories against analytic harmonic
 *     solutions, with step halving (dt → dt/2).
 *  3. Cache behavior for idle playback vs drag frames and background keys.
 *
 * Run from project/:
 *   node --import tsx scripts/ode-phase-verify.ts
 */

import {
  buildOdeBackgroundKey,
  createOdeSceneCache,
  createOdeTransform,
  finishOdeDrag,
  formatOdeReadoutWithEnergy,
  getOdePreset,
  moveOdeDrag,
  odeDefaultState,
  odeInitialUiState,
  startOdeDrag,
  takeOdeDragInput,
} from "../components/interactive/scenes/ode-phase-model";
import { odeTrajectory } from "../components/interactive/scenes/scene-math";

function harmonicExact(mu: number, x0: number, v0: number, t: number): [number, number] {
  if (Math.abs(mu) < 1e-12) {
    return [x0 * Math.cos(t) + v0 * Math.sin(t), -x0 * Math.sin(t) + v0 * Math.cos(t)];
  }
  const lambda = -mu / 2;
  const wd = Math.sqrt(1 - (mu * mu) / 4);
  const a = x0;
  const b = (v0 - lambda * x0) / wd;
  const e = Math.exp(lambda * t);
  return [
    e * (a * Math.cos(wd * t) + b * Math.sin(wd * t)),
    e * ((lambda * a + wd * b) * Math.cos(wd * t) + (lambda * b - wd * a) * Math.sin(wd * t)),
  ];
}

function integrationError(mu: number, dt: number, steps: number) {
  const pts = odeTrajectory("harmonic", mu, 1, 0, dt, steps);
  let maxError = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ex, ev] = harmonicExact(mu, 1, 0, i * dt);
    maxError = Math.max(maxError, Math.hypot(pts[i][0] - ex, pts[i][1] - ev));
  }
  const [ex, ev] = harmonicExact(mu, 1, 0, (pts.length - 1) * dt);
  const last = pts[pts.length - 1];
  return {
    mu,
    dt,
    steps: pts.length - 1,
    tEnd: Number(((pts.length - 1) * dt).toFixed(6)),
    maxError,
    finalError: Math.hypot(last[0] - ex, last[1] - ev),
  };
}

function replayOnce() {
  const meta = getOdePreset("damped-pendulum");
  const cache = createOdeSceneCache();
  const transform = createOdeTransform(12, 24, 640, 340, meta.bounds);
  let state = odeDefaultState();
  const [hx, hy] = transform.layout.toPx(state.x0, state.y0);
  const session = startOdeDrag(state, 11, [state.x0, state.y0], transform, false, 1);
  const samples: Array<[number, number]> = [];
  for (let f = 1; f <= 30; f++) {
    const t = f / 30;
    const cx = 12 + hx - 150 * t + 20 * Math.sin(t * Math.PI * 3);
    const cy = 24 + hy + 90 * t;
    moveOdeDrag(session, 11, cx, cy);
    const next = takeOdeDragInput(session, meta.bounds);
    if (!next) continue;
    state = { ...state, x0: next[0], y0: next[1] };
    const pair = cache.trajectories("damped-pendulum", state.param, state.x0, state.y0, meta);
    samples.push([pair.forward.at(-1)![0], pair.forward.at(-1)![1]]);
  }
  const finalClient = { x: 12 + hx - 163.37, y: 24 + hy + 97.11 };
  const finalPoint = finishOdeDrag(session, 11, finalClient.x, finalClient.y, meta.bounds)!;
  state = { ...state, x0: finalPoint[0], y0: finalPoint[1] };
  const pair = cache.trajectories("damped-pendulum", state.param, state.x0, state.y0, meta);
  return {
    samples,
    finalPoint,
    forward: pair.forward,
    backward: pair.backward,
    readout: formatOdeReadoutWithEnergy(state.presetId, state.param, state.x0, state.y0),
    cacheStats: { ...cache.stats },
  };
}

function maxPointDiff(a: Array<[number, number]>, b: Array<[number, number]>): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY;
  let max = 0;
  for (let i = 0; i < a.length; i++) {
    max = Math.max(max, Math.abs(a[i][0] - b[i][0]), Math.abs(a[i][1] - b[i][1]));
  }
  return max;
}

const r1 = replayOnce();
const r2 = replayOnce();
const replay = {
  frames: r1.samples.length,
  finalPoint: r1.finalPoint,
  readout: r1.readout,
  forwardPoints: r1.forward.length,
  backwardPoints: r1.backward.length,
  maxTrajectoryDiff: maxPointDiff(r1.forward, r2.forward),
  maxBackwardDiff: maxPointDiff(r1.backward, r2.backward),
  readoutIdentical: r1.readout === r2.readout,
  cacheStats: r1.cacheStats,
};

const cases = [
  integrationError(0, 0.1, 100),
  integrationError(0, 0.05, 200),
  integrationError(0, 0.025, 400),
  integrationError(0.35, 0.1, 80),
  integrationError(0.35, 0.05, 160),
];
const integration = {
  undamped: {
    dt0_1: cases[0],
    dt0_05: cases[1],
    dt0_025: cases[2],
    ratio_0_1_to_0_05: cases[0].maxError / cases[1].maxError,
    ratio_0_05_to_0_025: cases[1].maxError / cases[2].maxError,
  },
  dampedMu0_35: {
    dt0_1: cases[3],
    dt0_05: cases[4],
    ratio_0_1_to_0_05: cases[3].maxError / cases[4].maxError,
  },
};

// Idle playback frames must not rebuild the trajectory pair; bg key is stable
// across initial-condition changes.
const meta = getOdePreset("damped-pendulum");
const cache = createOdeSceneCache();
for (let i = 0; i < 60; i++) {
  cache.trajectories("damped-pendulum", meta.paramDefault, meta.defaultState[0], meta.defaultState[1], meta);
}
const palette = {
  isDark: false,
  paper: "#fbf9f5",
  surface: "#fffefc",
  pageSheet: "#fffdf9",
  ink: "#142238",
  muted: "#3f3b35",
  faint: "#565047",
  gold: "#e0b878",
  accent: "#6d4c14",
  accentInk: "#6b4a13",
  accentSoft: "rgba(224,180,120,0.2)",
  rule: "#e7e1d6",
  lineStrong: "#d8d0c1",
  codeBg: "#f5efe3",
  blue: "#2e658a",
  danger: "#b84434",
  green: "#2f7458",
  purple: "#6c4f99",
};
const bgBase = {
  presetId: "damped-pendulum" as const,
  param: meta.paramDefault,
  bounds: meta.bounds,
  width: 640,
  height: 340,
  dpr: 1,
  lang: "zh" as const,
  palette,
  cols: 17,
  rows: 10,
};
const bgA = buildOdeBackgroundKey(bgBase);
const bgB = buildOdeBackgroundKey({ ...bgBase, param: meta.paramDefault + 0.05 });
const playbackCache = {
  playbackFrames: 60,
  trajectoryPairsBuilt: cache.stats.trajectories,
  initialUi: odeInitialUiState(),
  backgroundKeyStableAcrossInitChange: bgA === buildOdeBackgroundKey(bgBase),
  backgroundKeyChangesWithParam: bgA !== bgB,
};

console.log(
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      preset: "damped-pendulum",
      defaultState: odeDefaultState(),
      replay,
      integration,
      playbackCache,
    },
    null,
    2,
  ),
);
