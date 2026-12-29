import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import {
  ODE_HIT_RADIUS_PX,
  ODE_MAX_DPR,
  ODE_OFFSCREEN_RELEASE_MS,
  ODE_PRESETS,
  ODE_TRACE_STEP,
  advanceOdeProgress,
  buildOdeBackgroundKey,
  buildOdeTrajectoryKey,
  cancelOdeDrag,
  clientToWorld,
  computeOdeLayout,
  createOdeSceneCache,
  createOdeTransform,
  finishOdeDrag,
  formatOdeNumber,
  formatOdeReadout,
  formatOdeReadoutWithEnergy,
  getOdePreset,
  isOdeDragPointer,
  moveOdeDrag,
  normalizeOdeState,
  odeDefaultState,
  odeFieldDensity,
  odeHandleHitTest,
  odeInitialUiState,
  odeKeyboardNudge,
  odeLegendItems,
  odeTapPoint,
  odeTopPad,
  refreshOdeDragTransform,
  shouldReleaseOdeCache,
  startOdeDrag,
  stepOdeProgress,
  takeOdeDragInput,
  toggleOdePlayback,
  type OdePresetId,
  type OdeState,
} from "../../components/interactive/scenes/ode-phase-model";
import {
  ODE_PRESETS as SCENE_ODE_PRESETS,
  analyzeOde,
  getOdePreset as getSceneOdePreset,
  heunStep,
  odeEnergy,
  odeEquilibria,
  odeField,
  odeTrajectory,
} from "../../components/interactive/scenes/scene-math";
import type { InteractivePalette } from "../../lib/motion";

function approx(actual: number, expected: number, tol = 1e-12, label = "") {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label} expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`,
  );
}

function testPalette(isDark = false): InteractivePalette {
  return {
    isDark,
    paper: isDark ? "#101112" : "#fbf9f5",
    surface: isDark ? "#161719" : "#fffefc",
    pageSheet: isDark ? "#1a1b1d" : "#fffdf9",
    ink: isDark ? "#f2f2ef" : "#142238",
    muted: isDark ? "#c4c4bf" : "#3f3b35",
    faint: isDark ? "#9a9a95" : "#565047",
    gold: isDark ? "#d9b878" : "#e0b878",
    accent: isDark ? "#d9b878" : "#6d4c14",
    accentInk: isDark ? "#e6c98f" : "#6b4a13",
    accentSoft: "rgba(224,184,120,0.2)",
    rule: isDark ? "#2c2d30" : "#e7e1d6",
    lineStrong: isDark ? "#404144" : "#d8d0c1",
    codeBg: isDark ? "#28292d" : "#f5efe3",
    blue: isDark ? "#7bb9dd" : "#2e658a",
    danger: isDark ? "#e57d6e" : "#b84434",
    green: isDark ? "#6cc79f" : "#2f7458",
    purple: isDark ? "#b89ee6" : "#6c4f99",
  };
}

/* ===================== 1. Reference values & equilibria ===================== */

test("ode reference steps: harmonic Heun forward/backward and pendulum field values", () => {
  // From (1, 0), step 0.1 on x' = v, v' = −x: (0.995, −0.1)
  const [fx, fy] = heunStep("harmonic", 0, 1, 0, 0.1);
  approx(fx, 0.995, 1e-12, "forward Heun x");
  approx(fy, -0.1, 1e-12, "forward Heun v");
  // Backward step −0.1: (0.995, 0.1)
  const [bx, by] = heunStep("harmonic", 0, 1, 0, -0.1);
  approx(bx, 0.995, 1e-12, "backward Heun x");
  approx(by, 0.1, 1e-12, "backward Heun v");

  // Damped pendulum: θ' = ω, ω' = −μω − sin θ
  const atOrigin = odeField("damped-pendulum", 0, 0, 0.5);
  approx(atOrigin[0], 0, 1e-12);
  approx(atOrigin[1], 0, 1e-12);
  const atQuarter = odeField("damped-pendulum", Math.PI / 2, 0, 0.35);
  approx(atQuarter[0], 0, 1e-12);
  approx(atQuarter[1], -1, 1e-12);
  assert.deepEqual(odeField("damped-pendulum", 0, 1, 0.5), [1, -0.5]);
});

test("slider parameter range stays 0–1.5 and reaches 0, 0.15 and 1.5", () => {
  for (const id of ["damped-pendulum", "harmonic"] as const) {
    const meta = getOdePreset(id);
    assert.equal(meta.paramMin, 0);
    assert.equal(meta.paramMax, 1.5);
    for (const v of [0, 0.15, 1.5]) {
      const state = normalizeOdeState({ presetId: id, param: v, x0: meta.defaultState[0], y0: 0 });
      assert.equal(state.param, v, `${id} should reach ${v}`);
      assert.ok(state.param >= meta.paramMin && state.param <= meta.paramMax);
    }
    // Slider step 0.05 generates 0 and 0.15 exactly on the grid.
    assert.ok(Math.abs(meta.paramStep - 0.05) < 1e-12);
    assert.ok(Math.abs(Math.round(0.15 / meta.paramStep) * meta.paramStep - 0.15) < 1e-12);
  }
  assert.deepEqual(ODE_PRESETS, SCENE_ODE_PRESETS);
});

test("equilibrium classification: μ = 2 critical and μ = 2.5 over-damped are nodes, never spirals", () => {
  for (const id of ["damped-pendulum", "harmonic"] as const) {
    const center = odeEquilibria(id, 0).find((eq) => Math.abs(eq.x) < 1e-9 && Math.abs(eq.y) < 1e-9)!;
    assert.equal(center.kind, "center");
    const weak = odeEquilibria(id, 0.35).find((eq) => Math.abs(eq.x) < 1e-9 && Math.abs(eq.y) < 1e-9)!;
    assert.equal(weak.kind, "spiral-sink");
    const critical = odeEquilibria(id, 2).find((eq) => Math.abs(eq.x) < 1e-9 && Math.abs(eq.y) < 1e-9)!;
    assert.equal(critical.kind, "node-sink");
    assert.notEqual(critical.kind, "spiral-sink");
    const strong = odeEquilibria(id, 2.5).find((eq) => Math.abs(eq.x) < 1e-9 && Math.abs(eq.y) < 1e-9)!;
    assert.equal(strong.kind, "node-sink");
    assert.notEqual(strong.kind, "spiral-sink");

    assert.match(analyzeOde(id, 2).summaryZh, /临界阻尼/);
    assert.match(analyzeOde(id, 2).summaryEn, /Critically damped/);
    assert.match(analyzeOde(id, 2.5).summaryZh, /过阻尼/);
    assert.match(analyzeOde(id, 2.5).summaryEn, /Overdamped/);
    assert.equal(analyzeOde(id, 2).kind, "node-sink");
  }
  // Diagram bounds keep both μ = 2 and μ = 2.5 testable in the pure model while
  // the on-screen slider stops at 1.5.
  for (const id of ["damped-pendulum", "harmonic"] as const) {
    assert.ok(getSceneOdePreset(id).paramMax <= 1.5);
  }
});

/* ===================== 2. Integration error vs analytic solution ===================== */

function harmonicExact(
  mu: number,
  x0: number,
  v0: number,
  t: number,
): [number, number] {
  if (Math.abs(mu) < 1e-12) {
    return [
      x0 * Math.cos(t) + v0 * Math.sin(t),
      -x0 * Math.sin(t) + v0 * Math.cos(t),
    ];
  }
  const lambda = -mu / 2;
  const wd = Math.sqrt(1 - (mu * mu) / 4);
  const a = x0;
  const b = (v0 - lambda * x0) / wd;
  const e = Math.exp(lambda * t);
  const x = e * (a * Math.cos(wd * t) + b * Math.sin(wd * t));
  const v = e * ((lambda * a + wd * b) * Math.cos(wd * t) + (lambda * b - wd * a) * Math.sin(wd * t));
  return [x, v];
}

function trajectoryError(
  mu: number,
  dt: number,
  steps: number,
  x0 = 1,
  v0 = 0,
): { maxError: number; finalError: number; steps: number } {
  const pts = odeTrajectory("harmonic", mu, x0, v0, dt, steps);
  let maxError = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ex, ev] = harmonicExact(mu, x0, v0, i * dt);
    const err = Math.hypot(pts[i][0] - ex, pts[i][1] - ev);
    if (err > maxError) maxError = err;
  }
  const [ex, ev] = harmonicExact(mu, x0, v0, (pts.length - 1) * dt);
  const last = pts[pts.length - 1];
  const finalError = Math.hypot(last[0] - ex, last[1] - ev);
  return { maxError, finalError, steps: pts.length };
}

test("harmonic Heun error against analytic solution and step-halving (recorded)", () => {
  // Undamped harmonic oscillator over t ∈ [0, 10].
  const coarse = trajectoryError(0, 0.1, 100);
  const half = trajectoryError(0, 0.05, 200);
  const quarter = trajectoryError(0, 0.025, 400);
  // Second-order method: halving the step should cut error ~4×.
  const ratio1 = coarse.maxError / half.maxError;
  const ratio2 = half.maxError / quarter.maxError;
  assert.ok(ratio1 > 3.6 && ratio1 < 4.4, `undamped ratio ${ratio1}`);
  assert.ok(ratio2 > 3.6 && ratio2 < 4.4, `undamped ratio2 ${ratio2}`);
  assert.ok(coarse.maxError < 0.05, `undamped coarse max error ${coarse.maxError}`);
  assert.ok(half.maxError < coarse.maxError / 3);

  // Damped harmonic oscillator μ = 0.35 from (1, 0) over decay time.
  const dampedCoarse = trajectoryError(0.35, 0.1, 80);
  const dampedHalf = trajectoryError(0.35, 0.05, 160);
  const dampedRatio = dampedCoarse.maxError / dampedHalf.maxError;
  assert.ok(dampedRatio > 3.5 && dampedRatio < 4.5, `damped ratio ${dampedRatio}`);
  assert.ok(dampedHalf.maxError < dampedCoarse.maxError / 3);

  // Record the measured numbers in the test output for the delivery report.
  console.log(
    "[ode-phase integration]",
    JSON.stringify({
      undamped: {
        dt0_1: coarse.maxError,
        dt0_05: half.maxError,
        dt0_025: quarter.maxError,
        ratio1,
        ratio2,
      },
      dampedMu0_35: {
        dt0_1: dampedCoarse.maxError,
        dt0_05: dampedHalf.maxError,
        ratio: dampedRatio,
      },
    }),
  );
});

test("damped pendulum energy decays forward and is conserved undamped", () => {
  const meta = getOdePreset("damped-pendulum");
  const e0 = odeEnergy("damped-pendulum", 2.3, 0, 0.35)!.value;
  const fwd = odeTrajectory("damped-pendulum", 0.35, 2.3, 0, meta.dt, meta.maxSteps, meta.bounds);
  const eEnd = odeEnergy("damped-pendulum", fwd.at(-1)![0], fwd.at(-1)![1], 0.35)!.value;
  assert.ok(eEnd < e0 * 0.25, `damped energy ${e0} → ${eEnd}`);
  const undamped = odeTrajectory("damped-pendulum", 0, 2.3, 0, meta.dt, meta.maxSteps, meta.bounds);
  const eUndamped = odeEnergy("damped-pendulum", undamped.at(-1)![0], undamped.at(-1)![1], 0)!.value;
  assert.ok(Math.abs(eUndamped - e0) < 0.02, `undamped energy drift ${eUndamped - e0}`);
});

/* ===================== 3. Replay & pointer input contract ===================== */

function runDragReplay(presetId: OdePresetId = "damped-pendulum") {
  const meta = getOdePreset(presetId);
  const cache = createOdeSceneCache();
  const width = 640;
  const height = 340;
  const rectLeft = 12;
  const rectTop = 24;
  const transform = createOdeTransform(rectLeft, rectTop, width, height, meta.bounds);
  let state: OdeState = odeDefaultState(presetId);
  const [hx, hy] = transform.layout.toPx(state.x0, state.y0);
  const startClient = { x: rectLeft + hx, y: rectTop + hy };
  const pointerWorld = clientToWorld(transform, startClient.x, startClient.y);
  const session = startOdeDrag(state, 11, pointerWorld, transform, false, 1);
  const frames: Array<{ x: number; y: number }> = [];
  // 18 frames of smooth pointer motion; two pushes per frame exercise overwrite.
  for (let i = 1; i <= 18; i++) {
    const t = i / 18;
    const cx = startClient.x - 120 * t + 25 * Math.sin(t * Math.PI * 2);
    const cy = startClient.y + 70 * t;
    assert.equal(moveOdeDrag(session, 11, cx - 2, cy - 1), true);
    assert.equal(moveOdeDrag(session, 11, cx, cy), true);
    const next = takeOdeDragInput(session, meta.bounds);
    assert.ok(next);
    state = { ...state, x0: next[0], y0: next[1] };
    const pair = cache.trajectories(state.presetId, state.param, state.x0, state.y0, meta);
    frames.push({ x: state.x0, y: state.y0 });
    assert.ok(pair.forward.length >= 1);
    // No extra input until the next move.
    assert.equal(takeOdeDragInput(session, meta.bounds), null);
  }
  const finalClient = { x: startClient.x - 133.37, y: startClient.y + 82.11 };
  const finalPoint = finishOdeDrag(session, 11, finalClient.x, finalClient.y, meta.bounds);
  assert.ok(finalPoint);
  state = { ...state, x0: finalPoint[0], y0: finalPoint[1] };
  const finalPair = cache.trajectories(state.presetId, state.param, state.x0, state.y0, meta);
  const readout = formatOdeReadoutWithEnergy(state.presetId, state.param, state.x0, state.y0);
  return { frames, finalPoint, finalPair, readout, state, session };
}

test("same pointer input replayed twice produces identical trajectories and readout", () => {
  const a = runDragReplay();
  const b = runDragReplay();
  assert.deepEqual(a.frames, b.frames);
  assert.deepEqual(a.finalPoint, b.finalPoint);
  assert.deepEqual(a.finalPair.forward, b.finalPair.forward);
  assert.deepEqual(a.finalPair.backward, b.finalPair.backward);
  assert.equal(a.readout, b.readout);

  // The replayed result matches a direct integration from the final state.
  const meta = getOdePreset("damped-pendulum");
  const directForward = odeTrajectory(
    "damped-pendulum",
    a.state.param,
    a.state.x0,
    a.state.y0,
    meta.dt,
    meta.maxSteps,
    meta.bounds,
  );
  const directBackward = odeTrajectory(
    "damped-pendulum",
    a.state.param,
    a.state.x0,
    a.state.y0,
    -meta.dt,
    meta.backSteps,
    meta.bounds,
  );
  assert.deepEqual(a.finalPair.forward, directForward);
  assert.deepEqual(a.finalPair.backward, directBackward);
  // Final coordinates are continuous (no hidden 0.05 snapping) and clamped.
  assert.ok(Math.abs(a.finalPoint[0] * 20 - Math.round(a.finalPoint[0] * 20)) > 1e-6);
  assert.ok(a.finalPoint[0] >= meta.bounds.xMin + 0.05 - 1e-12);
  assert.ok(a.finalPoint[0] <= meta.bounds.xMax - 0.05 + 1e-12);

  console.log(
    "[ode-phase replay]",
    JSON.stringify({
      frames: a.frames.length,
      finalPoint: a.finalPoint,
      readout: a.readout,
      forwardPoints: a.finalPair.forward.length,
      backwardPoints: a.finalPair.backward.length,
    }),
  );
});

test("pointermove overwrites latest input without committing; draw consumes once", () => {
  const meta = getOdePreset("harmonic");
  const transform = createOdeTransform(0, 0, 600, 340, meta.bounds);
  const state = odeDefaultState("harmonic");
  const [hx, hy] = transform.layout.toPx(state.x0, state.y0);
  const session = startOdeDrag(state, 3, [state.x0, state.y0], transform, false, 1);
  const startSnapshot = JSON.stringify(session.start);

  assert.equal(moveOdeDrag(session, 99, hx + 10, hy), false, "other pointer ignored");
  assert.equal(session.pendingClient, null);
  assert.equal(moveOdeDrag(session, 3, hx + 10, hy + 5), true);
  assert.equal(moveOdeDrag(session, 3, hx + 50, hy + 30), true);
  assert.equal(session.dirty, true);
  // The last of several moves between frames wins.
  assert.deepEqual(session.pendingClient, { x: hx + 50, y: hy + 30 });
  assert.equal(JSON.stringify(session.start), startSnapshot, "start snapshot immutable");

  const first = takeOdeDragInput(session, meta.bounds);
  assert.ok(first);
  assert.equal(session.pendingClient, null);
  assert.equal(session.dirty, false);
  assert.equal(takeOdeDragInput(session, meta.bounds), null);
  assert.equal(session.appliedCount, 1);

  // Finish consumes the pointerup coordinate even when a move is still pending.
  moveOdeDrag(session, 3, hx + 60, hy + 30);
  const finalClient = { x: hx + 30, y: hy - 20 };
  const point = finishOdeDrag(session, 3, finalClient.x, finalClient.y, meta.bounds);
  assert.ok(point);
  assert.equal(session.active, false);
  assert.equal(session.pendingClient, null);
  assert.equal(session.dirty, false);
  assert.equal(session.appliedCount, 2);
  assert.equal(finishOdeDrag(session, 3, hx, hy, meta.bounds), null, "finished session ignores extra pointerup");
  assert.equal(moveOdeDrag(session, 3, hx, hy), false, "finished session ignores pointermove");
});

test("cancel, lostcapture and Esc restore the pre-press semantic state", () => {
  const meta = getOdePreset("damped-pendulum");
  const transform = createOdeTransform(0, 0, 600, 340, meta.bounds);
  const state = odeDefaultState();
  const [hx, hy] = transform.layout.toPx(state.x0, state.y0);

  // Pointer cancel after pending moves restores start value and clears pending.
  const session = startOdeDrag(state, 5, [state.x0, state.y0], transform, true, 0.4);
  moveOdeDrag(session, 5, hx - 80, hy + 40);
  const restored = cancelOdeDrag(session);
  assert.deepEqual(restored, state);
  assert.equal(session.pendingClient, null);
  assert.equal(session.dirty, false);
  assert.equal(session.active, false);
  assert.equal(session.startPlaying, true);
  assert.equal(session.startProgress, 0.4);
  assert.equal(takeOdeDragInput(session, meta.bounds), null);

  // lostpointercapture is only handled while the same pointer is still active.
  const active = startOdeDrag(state, 8, [state.x0, state.y0], transform, false, 1);
  assert.equal(isOdeDragPointer(active, 8), true);
  assert.equal(isOdeDragPointer(active, 9), false);
  // Normal release clears the session before the browser fires lostcapture.
  const finished = startOdeDrag(state, 8, [state.x0, state.y0], transform, false, 1);
  assert.ok(finishOdeDrag(finished, 8, hx + 20, hy, meta.bounds));
  assert.equal(isOdeDragPointer(finished, 8), false, "no double cancel/commit after normal release");
  assert.equal(cancelOdeDrag(finished), null, "inactive session cannot be cancelled again");
});

test("scroll/resize transform refresh preserves grab offset; clamping stays in bounds", () => {
  const meta = getOdePreset("damped-pendulum");
  const transform = createOdeTransform(10, 20, 600, 340, meta.bounds);
  const state = odeDefaultState();
  const [hx, hy] = transform.layout.toPx(state.x0, state.y0);
  // Grab 6px right/below the ring centre.
  const pointerWorld = clientToWorld(transform, 10 + hx + 6, 20 + hy + 4);
  const session = startOdeDrag(state, 1, pointerWorld, transform, false, 1);
  approx(session.grabDx, 6 / transform.layout.scale, 1e-12);
  approx(session.grabDy, -4 / transform.layout.scale, 1e-12);

  const moved = createOdeTransform(-30, -15, 600, 340, meta.bounds);
  refreshOdeDragTransform(session, moved);
  moveOdeDrag(session, 1, -30 + hx + 6 + 100, -15 + hy + 4 + 50);
  const point = takeOdeDragInput(session, meta.bounds);
  assert.ok(point);
  const expectedWorld = moved.layout.fromPx(hx + 6 + 100, hy + 4 + 50);
  approx(point[0], Math.min(meta.bounds.xMax - 0.05, expectedWorld[0] - session.grabDx), 1e-12);
  approx(point[1], Math.min(meta.bounds.yMax - 0.05, expectedWorld[1] - session.grabDy), 1e-12);

  // Pointer far outside the plot clamps to the bounds, never NaN.
  moveOdeDrag(session, 1, -99999, 99999);
  const clamped = takeOdeDragInput(session, meta.bounds)!;
  assert.equal(clamped[0], meta.bounds.xMin + 0.05);
  assert.equal(clamped[1], meta.bounds.yMin + 0.05);
  moveOdeDrag(session, 1, 99999, -99999);
  const clamped2 = takeOdeDragInput(session, meta.bounds)!;
  assert.equal(clamped2[0], meta.bounds.xMax - 0.05);
  assert.equal(clamped2[1], meta.bounds.yMax - 0.05);
});

test("handle hit radius is 24px; tap inside plot maps continuously; keyboard precision kept", () => {
  const meta = getOdePreset("damped-pendulum");
  const layout = computeOdeLayout(640, 340, meta.bounds, odeTopPad(640));
  const [hx, hy] = layout.toPx(2.3, 0);
  assert.equal(odeHandleHitTest(layout, 2.3, 0, hx, hy), true);
  assert.equal(odeHandleHitTest(layout, 2.3, 0, hx + ODE_HIT_RADIUS_PX - 0.1, hy), true);
  assert.equal(odeHandleHitTest(layout, 2.3, 0, hx + ODE_HIT_RADIUS_PX + 0.1, hy), false);

  // Tap outside the plot does nothing; tap inside returns a continuous point.
  assert.equal(odeTapPoint(layout, 1, 1, meta.bounds), null);
  const tapPx = [layout.ox + layout.plotW * 0.37, layout.oy + layout.plotH * 0.61] as const;
  const tapped = odeTapPoint(layout, tapPx[0], tapPx[1], meta.bounds)!;
  approx(tapped[0], layout.fromPx(tapPx[0], tapPx[1])[0], 1e-12);
  approx(tapped[1], layout.fromPx(tapPx[0], tapPx[1])[1], 1e-12);

  // Keyboard: 0.15 step, 0.5 with Shift, Home/End to bounds.
  const state = odeDefaultState();
  const left = odeKeyboardNudge(state, "ArrowLeft", false)!;
  approx(left.x0, state.x0 - 0.15, 1e-12);
  approx(left.y0, state.y0, 1e-12);
  const upShift = odeKeyboardNudge(state, "ArrowUp", true)!;
  approx(upShift.y0, state.y0 + 0.5, 1e-12);
  assert.deepEqual(odeKeyboardNudge(state, "Home", false), {
    ...state,
    x0: meta.bounds.xMin + 0.05,
  });
  assert.deepEqual(odeKeyboardNudge(state, "End", false), {
    ...state,
    x0: meta.bounds.xMax - 0.05,
  });
  assert.equal(odeKeyboardNudge(state, "a", false), null);
});

/* ===================== 4. Caches, background key, playback ===================== */

test("nullclines, equilibria, trajectories and field cache keep only the latest entry", () => {
  const cache = createOdeSceneCache();
  const meta = getOdePreset("damped-pendulum");
  const b = meta.bounds;

  const n1 = cache.nullclines("damped-pendulum", 0.35, b);
  const n2 = cache.nullclines("damped-pendulum", 0.35, b);
  assert.equal(n1, n2);
  assert.equal(cache.stats.nullclines, 1);
  const n3 = cache.nullclines("damped-pendulum", 0.5, b);
  assert.notEqual(n3, n1);
  assert.equal(cache.stats.nullclines, 2);
  // Returning to the first key recomputes (single slot only).
  cache.nullclines("damped-pendulum", 0.35, b);
  assert.equal(cache.stats.nullclines, 3);

  const e1 = cache.equilibria("damped-pendulum", 0.35);
  assert.equal(cache.equilibria("damped-pendulum", 0.35), e1);
  assert.equal(cache.stats.equilibria, 1);
  cache.equilibria("harmonic", 0.35);
  assert.equal(cache.stats.equilibria, 2);

  const t1 = cache.trajectories("damped-pendulum", 0.35, 2.3, 0, meta);
  assert.equal(cache.trajectories("damped-pendulum", 0.35, 2.3, 0, meta), t1);
  assert.equal(cache.stats.trajectories, 1);
  // Same initial point, different param -> new pair.
  cache.trajectories("damped-pendulum", 0.4, 2.3, 0, meta);
  assert.equal(cache.stats.trajectories, 2);
  // New initial point -> new pair.
  cache.trajectories("damped-pendulum", 0.35, 2.1, 0.2, meta);
  assert.equal(cache.stats.trajectories, 3);
  // Trajectory key includes preset, param, initial value, dt, steps, bounds.
  const keyA = buildOdeTrajectoryKey("damped-pendulum", 0.35, 2.3, 0, meta);
  assert.notEqual(keyA, buildOdeTrajectoryKey("damped-pendulum", 0.35, 2.3, 0.01, meta));
  assert.notEqual(keyA, buildOdeTrajectoryKey("damped-pendulum", 0.35, 2.3, 0, { ...meta, dt: 0.02 }));
  assert.notEqual(keyA, buildOdeTrajectoryKey("damped-pendulum", 0.35, 2.3, 0, { ...meta, maxSteps: 10 }));
  assert.notEqual(keyA, buildOdeTrajectoryKey("damped-pendulum", 0.35, 2.3, 0, { ...meta, backSteps: 10 }));
  assert.notEqual(
    keyA,
    buildOdeTrajectoryKey("damped-pendulum", 0.35, 2.3, 0, { ...meta, bounds: { ...b, xMax: 5 } }),
  );
  assert.notEqual(keyA, buildOdeTrajectoryKey("harmonic", 0.35, 2.3, 0, meta));

  const layout = computeOdeLayout(640, 340, b, odeTopPad(640));
  const density = odeFieldDensity(layout.plotW, layout.plotH);
  const f1 = cache.field("damped-pendulum", 0.35, b, density.cols, density.rows);
  assert.equal(cache.field("damped-pendulum", 0.35, b, density.cols, density.rows), f1);
  assert.equal(cache.stats.field, 1);
  assert.equal(f1.samples.length, density.cols * density.rows);
  assert.ok(f1.maxSpeed > 0);
  for (const s of f1.samples) {
    assert.ok([s.x, s.y, s.dx, s.dy, s.sp].every(Number.isFinite));
  }
  cache.field("damped-pendulum", 0.35, b, density.cols + 1, density.rows);
  assert.equal(cache.stats.field, 2);

  cache.releaseLarge();
  const tAfter = cache.trajectories("damped-pendulum", 0.35, 2.3, 0, meta);
  assert.notEqual(tAfter, t1, "releaseLarge drops trajectory cache");
  assert.equal(cache.stats.trajectories, 4);
  assert.equal(cache.stats.field, 2, "field recomputed after releaseLarge");
  cache.field("damped-pendulum", 0.35, b, density.cols, density.rows);
  assert.equal(cache.stats.field, 3);
  // Nullclines/equilibria survive releaseLarge, clear() drops everything.
  const nBefore = cache.nullclines("damped-pendulum", 0.35, b);
  cache.releaseLarge();
  assert.equal(cache.nullclines("damped-pendulum", 0.35, b), nBefore);
  cache.clear();
  assert.notEqual(cache.nullclines("damped-pendulum", 0.35, b), nBefore);
});

test("drag frame rebuilds at most one trajectory pair; pure playback rebuilds none", () => {
  const meta = getOdePreset("damped-pendulum");
  const cache = createOdeSceneCache();
  const transform = createOdeTransform(0, 0, 640, 340, meta.bounds);
  const state = odeDefaultState();
  const [hx, hy] = transform.layout.toPx(state.x0, state.y0);
  const session = startOdeDrag(state, 2, [state.x0, state.y0], transform, false, 1);

  // 60 idle playback frames reuse one pair.
  for (let f = 0; f < 60; f++) {
    cache.trajectories("damped-pendulum", state.param, state.x0, state.y0, meta);
  }
  assert.equal(cache.stats.trajectories, 1, "pure playback must not rebuild trajectories");

  // 40 drag frames, each consuming one new input -> one pair per frame at most.
  let x = state.x0;
  let y = state.y0;
  for (let f = 1; f <= 40; f++) {
    moveOdeDrag(session, 2, hx - f * 2, hy + f);
    const next = takeOdeDragInput(session, meta.bounds);
    assert.ok(next);
    x = next[0];
    y = next[1];
    cache.trajectories("damped-pendulum", state.param, x, y, meta);
    // A second draw in the same frame with no new input is a cache hit.
    assert.equal(takeOdeDragInput(session, meta.bounds), null);
    cache.trajectories("damped-pendulum", state.param, x, y, meta);
  }
  assert.equal(cache.stats.trajectories, 41, "one rebuilt pair per drag frame");
});

test("background key ignores initial value but changes with theme, size, DPR, language and density", () => {
  const meta = getOdePreset("damped-pendulum");
  const base = {
    presetId: "damped-pendulum" as const,
    param: 0.35,
    bounds: meta.bounds,
    width: 640,
    height: 340,
    dpr: 1,
    lang: "zh" as const,
    palette: testPalette(false),
    cols: 17,
    rows: 10,
  };
  const key = buildOdeBackgroundKey(base);
  // Initial-value changes are not an input of the background layer.
  assert.equal(buildOdeBackgroundKey({ ...base }), key);
  assert.equal(key.includes("2.3"), false);

  assert.notEqual(buildOdeBackgroundKey({ ...base, dpr: 2 }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, width: 641 }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, height: 341 }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, lang: "en" }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, cols: 16 }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, param: 0.4 }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, presetId: "harmonic" }), key);
  assert.notEqual(buildOdeBackgroundKey({ ...base, palette: testPalette(true) }), key);
  assert.notEqual(
    buildOdeBackgroundKey({ ...base, palette: { ...testPalette(false), accent: "#000000" } }),
    key,
  );
  assert.equal(ODE_MAX_DPR, 2);
});

test("default is paused, playback uses raw dt, reduced motion snaps, step/pause/reset intents", () => {
  const initial = odeInitialUiState();
  assert.equal(initial.playing, false);
  assert.equal(initial.presetId, "damped-pendulum");
  assert.equal(initial.param, 0.35);
  assert.deepEqual([initial.x0, initial.y0], [2.3, 0]);

  // Play from finished restarts at 0; pausing keeps progress.
  assert.deepEqual(toggleOdePlayback(1, false), { playing: true, progress: 0 });
  assert.deepEqual(toggleOdePlayback(0.4, false), { playing: true, progress: 0.4 });
  assert.deepEqual(toggleOdePlayback(0.4, true), { playing: false, progress: 0.4 });

  // Progress advances by rawDt / 1.25 s and finishes at 1.
  const a = advanceOdeProgress(0, 0.05, false);
  approx(a.progress, 0.04, 1e-12);
  assert.equal(a.moving, true);
  assert.equal(a.finished, false);
  const end = advanceOdeProgress(0.99, 0.05, false);
  assert.equal(end.progress, 1);
  assert.equal(end.moving, false);
  assert.equal(end.finished, true);
  // Reduced motion goes straight to the final state.
  const reduced = advanceOdeProgress(0, 0.016, true);
  assert.deepEqual(reduced, { progress: 1, moving: false, finished: true });

  // Single step: 0.125 increments; at completed state it restarts from 0.125.
  approx(stepOdeProgress(0, false), ODE_TRACE_STEP, 1e-12);
  approx(stepOdeProgress(0.125, false), 0.25, 1e-12);
  approx(stepOdeProgress(1, false), ODE_TRACE_STEP, 1e-12);
  assert.equal(stepOdeProgress(0.2, true), 1);

  // Reset returns textbook preset parameters (both pendulum and harmonic).
  for (const preset of ODE_PRESETS) {
    const def = odeDefaultState(preset.id);
    assert.equal(def.param, preset.paramDefault);
    assert.deepEqual([def.x0, def.y0], [...preset.defaultState]);
  }
});

test("readout, legend and memory pressure policy", () => {
  assert.equal(
    formatOdeReadoutWithEnergy("damped-pendulum", 0.35, 2.3, 0),
    "(θ₀, ω₀) = (2.30, 0.00) · (θ′, ω′) = (0.00, −0.75) · E = 1.67",
  );
  assert.equal(
    formatOdeReadout("harmonic", 0.15, 2.35, 0),
    "(x₀, v₀) = (2.35, 0.00) · (x′, v′) = (0.00, −2.35)",
  );
  assert.equal(formatOdeReadout("saddle", 1, 1.45, 2.25).includes("H"), false);
  assert.equal(formatOdeNumber(-0.001), "0.00");
  assert.equal(formatOdeNumber(-0.75), "−0.75");
  assert.equal(formatOdeNumber(Number.NaN), "—");
  const energyLv = odeEnergy("lotka-volterra", 1.8, 0.9, 1.2)!.value;
  assert.match(
    formatOdeReadoutWithEnergy("lotka-volterra", 1.2, 1.8, 0.9),
    new RegExp(`H = ${formatOdeNumber(energyLv).replace("−", "−")}`),
  );

  const zhLegend = odeLegendItems("zh").map((item) => item.text).join(" ");
  const enLegend = odeLegendItems("en").map((item) => item.text).join(" ");
  assert.match(zhLegend, /反推近似/);
  assert.match(enLegend, /Retro approx/);
  assert.match(zhLegend, /正向 Heun/);
  assert.match(enLegend, /Forward Heun/);

  assert.equal(shouldReleaseOdeCache({ offscreenMs: ODE_OFFSCREEN_RELEASE_MS - 1, deviceMemory: 1 }), false);
  assert.equal(shouldReleaseOdeCache({ offscreenMs: ODE_OFFSCREEN_RELEASE_MS, deviceMemory: 1 }), true);
  assert.equal(shouldReleaseOdeCache({ offscreenMs: ODE_OFFSCREEN_RELEASE_MS, deviceMemory: 4 }), false);
  assert.equal(
    shouldReleaseOdeCache({ offscreenMs: ODE_OFFSCREEN_RELEASE_MS, deviceMemory: 8, heapUsedRatio: 0.85 }),
    true,
  );
  assert.equal(
    shouldReleaseOdeCache({ offscreenMs: ODE_OFFSCREEN_RELEASE_MS, deviceMemory: 8, heapUsedRatio: 0.5 }),
    false,
  );
});

/* ===================== 5. Markdown fallbacks & notes ===================== */

test("three phase-portrait chapters declare a valid bilingual fallback and reading note", () => {
  const repoRoot = resolve(process.cwd(), "..");
  const files = [
    "Knowledge Site/专业课程/数学/3B1B Differential Equations/01 - differential-equations-tour.zh.md",
    "Knowledge Site/专业课程/数学/3B1B Differential Equations/01 - differential-equations-tour.en.md",
    "Knowledge Site/专业课程/计算机科学/Python数学实验与建模/08 - 微分方程模型.zh.md",
  ] as const;
  for (const rel of files) {
    const full = resolve(repoRoot, rel);
    assert.ok(existsSync(full), rel);
    const text = readFileSync(full, "utf8");
    const fence = /```interactive\r?\n([\s\S]*?)\r?\n```/.exec(text);
    assert.ok(fence, `${rel} interactive fence`);
    const body = fence[1];
    assert.match(body, /^scene: ode-phase-field$/m, rel);
    const fallback = /^fallback: (\/images\/ode-phase\/[\w-]+\.svg)$/m.exec(body);
    assert.ok(fallback, `${rel} fallback declaration`);
    const publicFile = resolve(process.cwd(), "public", fallback[1].slice(1));
    assert.ok(existsSync(publicFile), `${rel} fallback file ${publicFile}`);
    const after = text.slice(fence.index + fence[0].length);
    assert.match(after, /^\r?\n(?:\r?\n)?\*[^*\n]+\*\r?\n/, `${rel} italic reading note`);
    assert.match(after, /读图说明|How to read/, `${rel} bilingual reading note label`);
  }
  // The English chapter points at the English fallback, Chinese chapters at the Chinese one.
  const [zh3b, en3b, pyZh] = files.map((rel) => readFileSync(resolve(repoRoot, rel), "utf8"));
  assert.match(zh3b, /fallback: \/images\/ode-phase\/ode-phase-pendulum-zh\.svg/);
  assert.match(pyZh, /fallback: \/images\/ode-phase\/ode-phase-pendulum-zh\.svg/);
  assert.match(en3b, /fallback: \/images\/ode-phase\/ode-phase-pendulum-en\.svg/);
});
