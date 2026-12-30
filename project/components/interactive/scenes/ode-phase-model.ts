/**
 * Pure phase-portrait model: cached field data, per-frame pointer input,
 * playback helpers, layout and readout formatting (zero DOM dependency).
 *
 * Shared by `ode-phase-field.tsx`, the SVG fallback generator and Node tests.
 */

import type { InteractivePalette } from "../../../lib/motion";
import {
  ODE_PRESETS,
  getOdePreset,
  odeEnergy,
  odeEquilibria,
  odeField,
  odeNullclines,
  odeTrajectory,
  type OdeEquilibrium,
  type OdeNullclines,
  type OdePresetId,
  type OdePresetMeta,
  type PlaneBounds,
} from "./scene-math";

export const ODE_MAX_DPR = 2;
export const ODE_TRACE_SECONDS = 1.25;
export const ODE_TRACE_STEP = 0.125;
export const ODE_HIT_RADIUS_PX = 24;
export const ODE_HANDLE_SIZE_PX = 2 * ODE_HIT_RADIUS_PX;
export const ODE_BOUND_MARGIN = 0.05;
export const ODE_KEYBOARD_STEP = 0.15;
export const ODE_KEYBOARD_SHIFT_STEP = 0.5;
export const ODE_OFFSCREEN_RELEASE_MS = 60_000;
export const ODE_BACKGROUND_VERSION = 3;
export const ODE_LEGEND_FONT_STACK = "system-ui, -apple-system, sans-serif";

export type OdePoint = [number, number];

export interface OdeState {
  presetId: OdePresetId;
  param: number;
  x0: number;
  y0: number;
}

export interface OdeUiState extends OdeState {
  playing: boolean;
}

export interface OdeLayout {
  ox: number;
  oy: number;
  plotW: number;
  plotH: number;
  scale: number;
  toPx: (x: number, y: number) => [number, number];
  fromPx: (px: number, py: number) => [number, number];
}

/* ===================== Layout & coordinates ===================== */

export function odeTopPad(w: number): number {
  if (w < 340) return 60;
  if (w < 520) return 46;
  return 32;
}

export function computeOdeLayout(
  w: number,
  h: number,
  bounds: PlaneBounds,
  topPad: number,
): OdeLayout {
  const padL = 34;
  const padR = 14;
  const padB = 24;
  const availW = Math.max(60, w - padL - padR);
  const availH = Math.max(60, h - topPad - padB);
  const worldW = bounds.xMax - bounds.xMin;
  const worldH = bounds.yMax - bounds.yMin;
  const scale = Math.min(availW / worldW, availH / worldH);
  const plotW = worldW * scale;
  const plotH = worldH * scale;
  const ox = padL + (availW - plotW) / 2;
  const oy = topPad + (availH - plotH) / 2;
  return {
    ox,
    oy,
    plotW,
    plotH,
    scale,
    toPx: (x: number, y: number): [number, number] => [
      ox + (x - bounds.xMin) * scale,
      oy + (bounds.yMax - y) * scale,
    ],
    fromPx: (px: number, py: number): [number, number] => [
      bounds.xMin + (px - ox) / scale,
      bounds.yMax - (py - oy) / scale,
    ],
  };
}

/** Continuous clamping inside the plot bounds; no grid snapping on pointer input. */
export function clampOdePoint(x: number, y: number, bounds: PlaneBounds): OdePoint {
  const clampValue = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
  return [
    clampValue(x, bounds.xMin + ODE_BOUND_MARGIN, bounds.xMax - ODE_BOUND_MARGIN),
    clampValue(y, bounds.yMin + ODE_BOUND_MARGIN, bounds.yMax - ODE_BOUND_MARGIN),
  ];
}

export function odeDefaultState(presetId: OdePresetId = "damped-pendulum"): OdeState {
  const meta = getOdePreset(presetId);
  return {
    presetId: meta.id,
    param: meta.paramDefault,
    x0: meta.defaultState[0],
    y0: meta.defaultState[1],
  };
}

export function odeInitialUiState(): OdeUiState {
  return { ...odeDefaultState(), playing: false };
}

export function normalizeOdeState(input: OdeState): OdeState {
  const meta = getOdePreset(input.presetId);
  const rawParam = Number.isFinite(input.param) ? input.param : meta.paramDefault;
  const param = Math.min(meta.paramMax, Math.max(meta.paramMin, rawParam));
  const rawX = Number.isFinite(input.x0) ? input.x0 : meta.defaultState[0];
  const rawY = Number.isFinite(input.y0) ? input.y0 : meta.defaultState[1];
  const [x0, y0] = clampOdePoint(rawX, rawY, meta.bounds);
  return { presetId: meta.id, param, x0, y0 };
}

export function odeHandleHitTest(
  layout: OdeLayout,
  x0: number,
  y0: number,
  px: number,
  py: number,
  radius = ODE_HIT_RADIUS_PX,
): boolean {
  const [hx, hy] = layout.toPx(x0, y0);
  return Math.hypot(px - hx, py - hy) <= radius;
}

export function odeTapPoint(
  layout: OdeLayout,
  px: number,
  py: number,
  bounds: PlaneBounds,
): OdePoint | null {
  const insidePlot =
    px >= layout.ox &&
    px <= layout.ox + layout.plotW &&
    py >= layout.oy &&
    py <= layout.oy + layout.plotH;
  if (!insidePlot) return null;
  const [wx, wy] = layout.fromPx(px, py);
  return clampOdePoint(wx, wy, bounds);
}

export function odeKeyboardNudge(
  state: OdeState,
  key: string,
  shift = false,
): OdeState | null {
  const meta = getOdePreset(state.presetId);
  const step = shift ? ODE_KEYBOARD_SHIFT_STEP : ODE_KEYBOARD_STEP;
  const bounds = meta.bounds;
  let x = state.x0;
  let y = state.y0;
  let handled = true;
  switch (key) {
    case "ArrowLeft":
      x -= step;
      break;
    case "ArrowRight":
      x += step;
      break;
    case "ArrowUp":
      y += step;
      break;
    case "ArrowDown":
      y -= step;
      break;
    case "Home":
      x = bounds.xMin + ODE_BOUND_MARGIN;
      break;
    case "End":
      x = bounds.xMax - ODE_BOUND_MARGIN;
      break;
    default:
      handled = false;
  }
  if (!handled) return null;
  const [cx, cy] = clampOdePoint(x, y, bounds);
  return { ...state, x0: cx, y0: cy };
}

/* ===================== Readout & legend strings ===================== */

export function formatOdeNumber(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (Math.abs(v) >= 1000) return v.toExponential(2).replace("-", "−");
  const s = v.toFixed(2);
  if (s === "-0.00" || s === "0.00") return "0.00";
  return s.replace("-", "−");
}

export function odeEnergyShortLabel(
  presetId: OdePresetId,
): string {
  return presetId === "lotka-volterra" ? "H" : presetId === "saddle" ? "" : "E";
}

export function formatOdeReadout(
  presetId: OdePresetId,
  param: number,
  x0: number,
  y0: number,
): string {
  const meta = getOdePreset(presetId);
  const [vx, vy] = odeField(presetId, x0, y0, param);
  const xLabel = meta.xLabel;
  const yLabel = meta.yLabel;
  return (
    `(${xLabel}₀, ${yLabel}₀) = (${formatOdeNumber(x0)}, ${formatOdeNumber(y0)})` +
    ` · (${xLabel}′, ${yLabel}′) = (${formatOdeNumber(vx)}, ${formatOdeNumber(vy)})`
  );
}

export function formatOdeReadoutWithEnergy(
  presetId: OdePresetId,
  param: number,
  x0: number,
  y0: number,
): string {
  const base = formatOdeReadout(presetId, param, x0, y0);
  const short = odeEnergyShortLabel(presetId);
  if (!short) return base;
  // Energy / invariant is computed from the same state snapshot as the vector.
  const energyValue = odeEnergy(presetId, x0, y0, param)?.value ?? null;
  return energyValue === null ? base : `${base} · ${short} = ${formatOdeNumber(energyValue)}`;
}

export interface OdeLegendItem {
  text: string;
  color: "accent" | "blue" | "green" | "danger" | "muted";
}

export function odeLegendItems(lang: "zh" | "en"): OdeLegendItem[] {
  return lang === "en"
    ? [
        { text: "— Forward Heun", color: "accent" },
        { text: "┄ Retro approx.", color: "blue" },
        { text: "○ Center", color: "accent" },
        { text: "● Sink", color: "green" },
        { text: "◆ Saddle", color: "danger" },
      ]
    : [
        { text: "— 正向 Heun", color: "accent" },
        { text: "┄ 反推近似", color: "blue" },
        { text: "○ 中心", color: "accent" },
        { text: "● 汇", color: "green" },
        { text: "◆ 鞍点", color: "danger" },
      ];
}

export function odeProbeStatus(playing: boolean, lang: "zh" | "en"): string {
  if (lang === "en") return playing ? "playing" : "paused";
  return playing ? "播放中" : "已暂停";
}

/* ===================== Pointer drag session ===================== */

export interface OdeTransform {
  rectLeft: number;
  rectTop: number;
  width: number;
  height: number;
  layout: OdeLayout;
}

export interface OdeDragSession {
  pointerId: number;
  active: boolean;
  start: OdeState;
  startPlaying: boolean;
  startProgress: number;
  grabDx: number;
  grabDy: number;
  transform: OdeTransform;
  transformDirty: boolean;
  pendingClient: { x: number; y: number } | null;
  dirty: boolean;
  appliedCount: number;
}

export function createOdeTransform(
  rectLeft: number,
  rectTop: number,
  width: number,
  height: number,
  bounds: PlaneBounds,
): OdeTransform {
  return {
    rectLeft,
    rectTop,
    width,
    height,
    layout: computeOdeLayout(width, height, bounds, odeTopPad(width)),
  };
}

export function clientToWorld(
  transform: OdeTransform,
  clientX: number,
  clientY: number,
): OdePoint {
  return transform.layout.fromPx(clientX - transform.rectLeft, clientY - transform.rectTop);
}

export function startOdeDrag(
  state: OdeState,
  pointerId: number,
  pointerWorld: OdePoint,
  transform: OdeTransform,
  startPlaying: boolean,
  startProgress: number,
): OdeDragSession {
  return {
    pointerId,
    active: true,
    start: { ...state },
    startPlaying,
    startProgress,
    grabDx: pointerWorld[0] - state.x0,
    grabDy: pointerWorld[1] - state.y0,
    transform,
    transformDirty: false,
    pendingClient: null,
    dirty: false,
    appliedCount: 0,
  };
}

/** Overwrite the latest pending input; never solves or commits here. */
export function moveOdeDrag(
  session: OdeDragSession | null,
  pointerId: number,
  clientX: number,
  clientY: number,
): boolean {
  if (!session || !session.active || session.pointerId !== pointerId) return false;
  session.pendingClient = { x: clientX, y: clientY };
  session.dirty = true;
  return true;
}

export function refreshOdeDragTransform(
  session: OdeDragSession,
  transform: OdeTransform,
): void {
  if (!session.active) return;
  session.transform = transform;
  session.transformDirty = false;
}

/** Consume the last pending pointer position once (clamped, continuous). */
export function takeOdeDragInput(
  session: OdeDragSession | null,
  bounds: PlaneBounds,
): OdePoint | null {
  if (!session || !session.active || !session.pendingClient) return null;
  const pending = session.pendingClient;
  session.pendingClient = null;
  session.dirty = false;
  const [wx, wy] = clientToWorld(session.transform, pending.x, pending.y);
  const point = clampOdePoint(wx - session.grabDx, wy - session.grabDy, bounds);
  session.appliedCount++;
  return point;
}

/** Consume the final pointerup coordinate before committing; ends the session. */
export function finishOdeDrag(
  session: OdeDragSession | null,
  pointerId: number,
  clientX: number,
  clientY: number,
  bounds: PlaneBounds,
): OdePoint | null {
  if (!session || !session.active || session.pointerId !== pointerId) return null;
  session.pendingClient = null;
  session.dirty = false;
  session.active = false;
  const [wx, wy] = clientToWorld(session.transform, clientX, clientY);
  const point = clampOdePoint(wx - session.grabDx, wy - session.grabDy, bounds);
  session.appliedCount++;
  return point;
}

/** Esc / pointercancel: restore the semantic value from before pointerdown. */
export function cancelOdeDrag(session: OdeDragSession | null): OdeState | null {
  if (!session) return null;
  session.pendingClient = null;
  session.dirty = false;
  const restored = session.active ? { ...session.start } : null;
  session.active = false;
  return restored;
}

/** lostpointercapture only acts when the same pointer is still active. */
export function isOdeDragPointer(session: OdeDragSession | null, pointerId: number): boolean {
  return Boolean(session && session.active && session.pointerId === pointerId);
}

/* ===================== Playback helpers ===================== */

export function advanceOdeProgress(
  progress: number,
  rawDt: number,
  reducedMotion: boolean,
): { progress: number; moving: boolean; finished: boolean } {
  if (reducedMotion) return { progress: 1, moving: false, finished: true };
  const next = Math.min(1, progress + rawDt / ODE_TRACE_SECONDS);
  if (next >= 1) return { progress: 1, moving: false, finished: true };
  return { progress: next, moving: true, finished: false };
}

export function toggleOdePlayback(
  progress: number,
  playing: boolean,
): { playing: boolean; progress: number } {
  if (playing) return { playing: false, progress };
  return { playing: true, progress: progress >= 1 ? 0 : progress };
}

export function stepOdeProgress(progress: number, reducedMotion: boolean): number {
  if (reducedMotion) return 1;
  if (progress >= 1) return ODE_TRACE_STEP;
  return Math.min(1, progress + ODE_TRACE_STEP);
}

/* ===================== Per-instance caches ===================== */

export interface OdeFieldSample {
  x: number;
  y: number;
  dx: number;
  dy: number;
  sp: number;
}

export interface OdeFieldSamples {
  cols: number;
  rows: number;
  samples: OdeFieldSample[];
  maxSpeed: number;
}

export interface OdeTrajectoryPair {
  key: string;
  forward: OdePoint[];
  backward: OdePoint[];
}

export interface OdeCacheStats {
  nullclines: number;
  equilibria: number;
  trajectories: number;
  field: number;
}

export interface OdeSceneCache {
  readonly stats: OdeCacheStats;
  nullclines(id: OdePresetId, param: number, bounds: PlaneBounds): OdeNullclines;
  equilibria(id: OdePresetId, param: number): OdeEquilibrium[];
  trajectories(
    id: OdePresetId,
    param: number,
    x0: number,
    y0: number,
    meta: OdePresetMeta,
  ): OdeTrajectoryPair;
  field(
    id: OdePresetId,
    param: number,
    bounds: PlaneBounds,
    cols: number,
    rows: number,
  ): OdeFieldSamples;
  /** Drop large layers under memory pressure (trajectories + field samples). */
  releaseLarge(): void;
  clear(): void;
}

function boundsKey(bounds: PlaneBounds): string {
  return `${bounds.xMin},${bounds.xMax},${bounds.yMin},${bounds.yMax}`;
}

export function buildOdeTrajectoryKey(
  id: OdePresetId,
  param: number,
  x0: number,
  y0: number,
  meta: Pick<OdePresetMeta, "dt" | "maxSteps" | "backSteps" | "bounds">,
): string {
  return [
    id,
    param,
    x0,
    y0,
    meta.dt,
    meta.maxSteps,
    meta.backSteps,
    boundsKey(meta.bounds),
  ].join("|");
}

export function sampleOdeField(
  id: OdePresetId,
  param: number,
  bounds: PlaneBounds,
  cols: number,
  rows: number,
): OdeFieldSamples {
  const worldW = bounds.xMax - bounds.xMin;
  const worldH = bounds.yMax - bounds.yMin;
  const samples: OdeFieldSample[] = [];
  let maxSpeed = 1e-6;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const wx = bounds.xMin + ((i + 0.5) / cols) * worldW;
      const wy = bounds.yMin + ((j + 0.5) / rows) * worldH;
      const [dx, dy] = odeField(id, wx, wy, param);
      const sp = Math.hypot(dx, dy);
      if (Number.isFinite(sp) && sp > maxSpeed) maxSpeed = sp;
      if (Number.isFinite(sp)) samples.push({ x: wx, y: wy, dx, dy, sp });
    }
  }
  return { cols, rows, samples, maxSpeed };
}

export function odeFieldDensity(plotW: number, plotH: number): { cols: number; rows: number } {
  return {
    cols: Math.max(7, Math.floor(plotW / 30)),
    rows: Math.max(5, Math.floor(plotH / 28)),
  };
}

/** One-slot cache: each instance keeps only the most recent entry per layer. */
export function createOdeSceneCache(): OdeSceneCache {
  const stats: OdeCacheStats = { nullclines: 0, equilibria: 0, trajectories: 0, field: 0 };
  let nullKey = "";
  let nullValue: OdeNullclines | null = null;
  let eqKey = "";
  let eqValue: OdeEquilibrium[] | null = null;
  let trajKey = "";
  let trajValue: OdeTrajectoryPair | null = null;
  let fieldKey = "";
  let fieldValue: OdeFieldSamples | null = null;

  return {
    stats,
    nullclines(id, param, bounds) {
      const key = `${id}|${param}|${boundsKey(bounds)}`;
      if (nullValue && key === nullKey) return nullValue;
      stats.nullclines++;
      nullKey = key;
      nullValue = odeNullclines(id, param, bounds);
      return nullValue;
    },
    equilibria(id, param) {
      const key = `${id}|${param}`;
      if (eqValue && key === eqKey) return eqValue;
      stats.equilibria++;
      eqKey = key;
      eqValue = odeEquilibria(id, param);
      return eqValue;
    },
    trajectories(id, param, x0, y0, meta) {
      const key = buildOdeTrajectoryKey(id, param, x0, y0, meta);
      if (trajValue && key === trajKey) return trajValue;
      stats.trajectories++;
      trajKey = key;
      // Forward and backward share one immutable initial-value snapshot.
      const snapshotX = x0;
      const snapshotY = y0;
      trajValue = {
        key,
        forward: odeTrajectory(id, param, snapshotX, snapshotY, meta.dt, meta.maxSteps, meta.bounds),
        backward: odeTrajectory(
          id,
          param,
          snapshotX,
          snapshotY,
          -meta.dt,
          meta.backSteps,
          meta.bounds,
        ),
      };
      return trajValue;
    },
    field(id, param, bounds, cols, rows) {
      const key = `${id}|${param}|${boundsKey(bounds)}|${cols}x${rows}`;
      if (fieldValue && key === fieldKey) return fieldValue;
      stats.field++;
      fieldKey = key;
      fieldValue = sampleOdeField(id, param, bounds, cols, rows);
      return fieldValue;
    },
    releaseLarge() {
      trajKey = "";
      trajValue = null;
      fieldKey = "";
      fieldValue = null;
    },
    clear() {
      nullKey = "";
      nullValue = null;
      eqKey = "";
      eqValue = null;
      trajKey = "";
      trajValue = null;
      fieldKey = "";
      fieldValue = null;
    },
  };
}

/* ===================== Background layer key ===================== */

export interface OdeBackgroundKeyInput {
  presetId: OdePresetId;
  param: number;
  bounds: PlaneBounds;
  width: number;
  height: number;
  dpr: number;
  lang: "zh" | "en";
  palette: InteractivePalette;
  cols: number;
  rows: number;
}

/**
 * Background (grid, axes, nullclines, direction field, equilibria, legend)
 * does not depend on the initial point, so dragging never invalidates it.
 */
export function buildOdeBackgroundKey(input: OdeBackgroundKeyInput): string {
  const P = input.palette;
  return [
    `v${ODE_BACKGROUND_VERSION}`,
    input.presetId,
    input.param,
    boundsKey(input.bounds),
    input.width,
    input.height,
    input.dpr.toFixed(3),
    input.lang,
    input.cols,
    input.rows,
    P.isDark ? "d" : "l",
    P.pageSheet,
    P.rule,
    P.lineStrong,
    P.muted,
    P.ink,
    P.accent,
    P.accentSoft,
    P.blue,
    P.purple,
    P.green,
    P.danger,
    ODE_LEGEND_FONT_STACK,
  ].join("|");
}

/** Pure memory-pressure decision for releasing large offscreen caches. */
export function shouldReleaseOdeCache(input: {
  offscreenMs: number;
  deviceMemory?: number;
  heapUsedRatio?: number;
  thresholdMs?: number;
}): boolean {
  const threshold = input.thresholdMs ?? ODE_OFFSCREEN_RELEASE_MS;
  if (input.offscreenMs < threshold) return false;
  const deviceMemory = input.deviceMemory ?? 8;
  const heap = input.heapUsedRatio ?? 0;
  return deviceMemory <= 2 || heap >= 0.8;
}

export { ODE_PRESETS, getOdePreset };
export type { OdePresetId, OdePresetMeta, PlaneBounds };
