"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { UiText } from "@/components/ui-text";
import {
  createCanvasLoop,
  prefersReducedMotion,
  type CanvasDrawFrame,
  type CanvasLoopHandle,
} from "@/lib/motion";
import { uiLabel } from "@/lib/ui-language";
import { InteractiveFrame } from "../interactive-frame";
import { useUiLang } from "../use-ui-lang";
import type { SceneComponentProps } from "../types";
import {
  ODE_MAX_DPR,
  ODE_OFFSCREEN_RELEASE_MS,
  ODE_PRESETS,
  advanceOdeProgress,
  buildOdeBackgroundKey,
  cancelOdeDrag,
  clientToWorld,
  computeOdeLayout,
  createOdeSceneCache,
  createOdeTransform,
  finishOdeDrag,
  formatOdeNumber,
  formatOdeReadoutWithEnergy,
  getOdePreset,
  isOdeDragPointer,
  moveOdeDrag,
  odeDefaultState,
  odeEnergyShortLabel,
  odeFieldDensity,
  odeHandleHitTest,
  odeKeyboardNudge,
  odeProbeStatus,
  odeTapPoint,
  odeTopPad,
  refreshOdeDragTransform,
  shouldReleaseOdeCache,
  startOdeDrag,
  stepOdeProgress,
  takeOdeDragInput,
  toggleOdePlayback,
  type OdeDragSession,
  type OdePresetId,
  type OdeSceneCache,
  type OdeState,
  type OdeUiState,
} from "./ode-phase-model";
import { drawOdeForeground, renderOdeBackground } from "./ode-phase-render";
import { analyzeOde, odeEnergy, odeField } from "./scene-math";
import styles from "../interactive.module.css";
import sceneStyles from "./ode-phase-field.module.css";

interface RuntimeState extends OdeState {
  playing: boolean;
  progress: number;
  dragging: boolean;
}

interface BackgroundLayer {
  key: string;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

const INITIAL_STATE: OdeState = odeDefaultState();
const INITIAL_READOUT = formatOdeReadoutWithEnergy(
  INITIAL_STATE.presetId,
  INITIAL_STATE.param,
  INITIAL_STATE.x0,
  INITIAL_STATE.y0,
);

export function OdePhaseFieldScene({ sceneId, onFirstFrame, onError }: SceneComponentProps) {
  const lang = useUiLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const loopRef = useRef<CanvasLoopHandle | null>(null);
  const bgRef = useRef<BackgroundLayer | null>(null);
  const dragRef = useRef<OdeDragSession | null>(null);
  const hoverRef = useRef(false);
  const detachDragListenersRef = useRef<(() => void) | null>(null);

  const cacheRef = useRef<OdeSceneCache | null>(null);
  if (!cacheRef.current) cacheRef.current = createOdeSceneCache();
  const cache = cacheRef.current;

  const stateRef = useRef<RuntimeState>({
    presetId: INITIAL_STATE.presetId,
    param: INITIAL_STATE.param,
    x0: INITIAL_STATE.x0,
    y0: INITIAL_STATE.y0,
    playing: false,
    progress: 1,
    dragging: false,
  });

  const [ui, setUi] = useState<OdeUiState>(() => ({
    presetId: INITIAL_STATE.presetId,
    param: INITIAL_STATE.param,
    x0: INITIAL_STATE.x0,
    y0: INITIAL_STATE.y0,
    playing: false,
  }));

  const callbacksRef = useRef({ onFirstFrame, onError });
  callbacksRef.current = { onFirstFrame, onError };
  const emitFirstFrame = useCallback(() => {
    callbacksRef.current.onFirstFrame?.();
  }, []);
  const emitError = useCallback((error: unknown) => {
    callbacksRef.current.onError?.(error);
  }, []);

  const syncUi = useCallback(() => {
    const st = stateRef.current;
    setUi({
      presetId: st.presetId,
      param: st.param,
      x0: st.x0,
      y0: st.y0,
      playing: st.playing,
    });
  }, []);

  const syncPlaying = useCallback((playing: boolean) => {
    setUi((prev) => (prev.playing === playing ? prev : { ...prev, playing }));
  }, []);

  const refreshDragTransform = useCallback((session: OdeDragSession) => {
    const canvas = canvasRef.current;
    if (!canvas || !session.active) return;
    const rect = canvas.getBoundingClientRect();
    const bounds = getOdePreset(stateRef.current.presetId).bounds;
    refreshOdeDragTransform(
      session,
      createOdeTransform(rect.left, rect.top, rect.width, rect.height, bounds),
    );
  }, []);

  const detachDragListeners = () => {
    detachDragListenersRef.current?.();
    detachDragListenersRef.current = null;
  };

  const releaseDragCapture = (pointerId: number) => {
    const handle = handleRef.current;
    if (!handle) return;
    handle.removeAttribute("data-dragging");
    try {
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    } catch {
      // Pointer capture may already be gone after cancel/unmount.
    }
  };

  const cancelActiveDrag = (announce = true) => {
    const session = dragRef.current;
    if (!session) return;
    const restored = cancelOdeDrag(session);
    dragRef.current = null;
    detachDragListeners();
    releaseDragCapture(session.pointerId);
    const st = stateRef.current;
    if (restored) {
      st.presetId = restored.presetId;
      st.param = restored.param;
      st.x0 = restored.x0;
      st.y0 = restored.y0;
      st.playing = session.startPlaying;
      st.progress = session.startProgress;
    }
    st.dragging = false;
    hoverRef.current = false;
    if (announce) syncUi();
    loopRef.current?.kick();
  };

  const attachDragListeners = () => {
    detachDragListeners();
    const onViewportChange = () => {
      const session = dragRef.current;
      if (!session || !session.active) return;
      session.transformDirty = true;
      loopRef.current?.kick();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const session = dragRef.current;
      if (!session || !isOdeDragPointer(session, session.pointerId)) return;
      e.preventDefault();
      cancelActiveDrag();
    };
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("keydown", onKey);
    detachDragListenersRef.current = () => {
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("keydown", onKey);
    };
  };

  // ---- Canvas loop: background cache, batched field, on-demand sleep ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = ({
      ctx,
      width: w,
      height: h,
      rawDt,
      palette: P,
      lang: curLang,
      reducedMotion,
    }: CanvasDrawFrame): boolean => {
      const st = stateRef.current;
      const meta = getOdePreset(st.presetId);
      const bounds = meta.bounds;

      // 1. Consume the latest pointer input once per frame.
      const session = dragRef.current;
      if (session && session.active) {
        if (
          session.transformDirty ||
          Math.round(session.transform.width) !== Math.round(w) ||
          Math.round(session.transform.height) !== Math.round(h)
        ) {
          refreshDragTransform(session);
        }
        const next = takeOdeDragInput(session, bounds);
        if (next) {
          st.x0 = next[0];
          st.y0 = next[1];
        }
      }

      // 2. Same-frame trajectory pair (at most one rebuild per frame; playback reuses it).
      const pair = cache.trajectories(st.presetId, st.param, st.x0, st.y0, meta);

      // 3. Advance playback only while playing and not dragging.
      let moving = false;
      if (st.playing && !st.dragging) {
        const step = advanceOdeProgress(st.progress, rawDt, reducedMotion);
        st.progress = step.progress;
        if (step.finished) {
          st.playing = false;
          syncPlaying(false);
        } else {
          moving = step.moving;
        }
      }

      // 4. Layout and cached static background layer.
      const layout = computeOdeLayout(w, h, bounds, odeTopPad(w));
      const dpr = Math.min(
        typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
        ODE_MAX_DPR,
      );
      const density = odeFieldDensity(layout.plotW, layout.plotH);
      const bgKey = buildOdeBackgroundKey({
        presetId: st.presetId,
        param: st.param,
        bounds,
        width: Math.round(w),
        height: Math.round(h),
        dpr,
        lang: curLang,
        palette: P,
        cols: density.cols,
        rows: density.rows,
      });
      let bg = bgRef.current;
      if (!bg || bg.key !== bgKey) {
        const pixelW = Math.max(1, Math.round(w * dpr));
        const pixelH = Math.max(1, Math.round(h * dpr));
        if (!bg) {
          const bgCanvas = document.createElement("canvas");
          const bgCtx = bgCanvas.getContext("2d");
          if (!bgCtx) {
            throw new Error("2D canvas context unavailable for ODE phase background");
          }
          bg = { key: "", canvas: bgCanvas, ctx: bgCtx };
          bgRef.current = bg;
        }
        if (bg.canvas.width !== pixelW || bg.canvas.height !== pixelH) {
          bg.canvas.width = pixelW;
          bg.canvas.height = pixelH;
        }
        bg.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bg.ctx.clearRect(0, 0, w, h);
        renderOdeBackground(bg.ctx, {
          width: w,
          height: h,
          presetId: st.presetId,
          param: st.param,
          bounds,
          layout,
          palette: P,
          lang: curLang,
          cache,
        });
        bg.key = bgKey;
      }

      // 5. Blit background, then paint trajectories and the movable handle.
      ctx.save();
      ctx.drawImage(bg.canvas, 0, 0, w, h);
      ctx.restore();

      drawOdeForeground(ctx, {
        width: w,
        height: h,
        layout,
        bounds,
        presetId: st.presetId,
        param: st.param,
        x0: st.x0,
        y0: st.y0,
        pair,
        progress: st.progress,
        dragging: st.dragging,
        hovered: hoverRef.current,
        playing: st.playing && !st.dragging,
        reducedMotion,
        palette: P,
      });

      // 6. Move the DOM handle and write the readout leaf in the same frame.
      const handle = handleRef.current;
      if (handle) {
        const [hx, hy] = layout.toPx(st.x0, st.y0);
        handle.style.transform = `translate3d(${hx.toFixed(2)}px, ${hy.toFixed(2)}px, 0)`;
      }
      const readout = readoutRef.current;
      if (readout) {
        readout.textContent = formatOdeReadoutWithEnergy(st.presetId, st.param, st.x0, st.y0);
      }

      return moving;
    };

    const loop = createCanvasLoop(canvas, draw, {
      onFirstFrame: emitFirstFrame,
      onError: emitError,
    });
    loopRef.current = loop;
    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, [cache, emitError, emitFirstFrame, refreshDragTransform, syncPlaying]);

  // ---- Release large caches after long offscreen/hidden periods under pressure ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let offscreen = false;
    let timer = 0;
    const schedule = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      if (!(offscreen || document.hidden)) return;
      timer = window.setTimeout(() => {
        timer = 0;
        if (!(offscreen || document.hidden)) return;
        const perf = performance as Performance & {
          memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
        };
        const heapUsedRatio =
          perf.memory && perf.memory.jsHeapSizeLimit > 0
            ? perf.memory.usedJSHeapSize / perf.memory.jsHeapSizeLimit
            : undefined;
        const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
        if (
          shouldReleaseOdeCache({
            offscreenMs: ODE_OFFSCREEN_RELEASE_MS,
            deviceMemory,
            heapUsedRatio,
          })
        ) {
          cache.releaseLarge();
          const bg = bgRef.current;
          if (bg) {
            bg.canvas.width = 0;
            bg.canvas.height = 0;
          }
          bgRef.current = null;
        }
      }, ODE_OFFSCREEN_RELEASE_MS);
    };
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              offscreen = !entry.isIntersecting;
              schedule();
            },
            { threshold: 0.01 },
          )
        : null;
    io?.observe(canvas);
    const onVisibility = () => schedule();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer) window.clearTimeout(timer);
    };
  }, [cache]);

  // ---- Unmount: detach listeners, stop loop, drop caches ----
  useEffect(() => {
    return () => {
      detachDragListenersRef.current?.();
      detachDragListenersRef.current = null;
      dragRef.current = null;
      hoverRef.current = false;
      cache.clear();
      const bg = bgRef.current;
      if (bg) {
        bg.canvas.width = 0;
        bg.canvas.height = 0;
      }
      bgRef.current = null;
    };
  }, [cache]);

  // ---- Discrete commits (React state mirrors the semantic state) ----
  const applyPreset = (id: OdePresetId) => {
    if (dragRef.current) cancelActiveDrag(false);
    const def = odeDefaultState(id);
    const st = stateRef.current;
    st.presetId = def.presetId;
    st.param = def.param;
    st.x0 = def.x0;
    st.y0 = def.y0;
    st.playing = false;
    st.progress = 1;
    st.dragging = false;
    syncUi();
    loopRef.current?.kick();
  };

  const updateParam = (raw: string | number) => {
    const st = stateRef.current;
    const meta = getOdePreset(st.presetId);
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    st.param = Math.min(meta.paramMax, Math.max(meta.paramMin, value));
    if (st.playing) {
      st.progress = 0;
    } else {
      st.progress = 1;
    }
    syncUi();
    loopRef.current?.kick();
  };

  const togglePlay = () => {
    const st = stateRef.current;
    const next = toggleOdePlayback(st.progress, st.playing);
    st.playing = next.playing;
    st.progress = next.progress;
    syncUi();
    loopRef.current?.kick();
  };

  const stepTrace = () => {
    const st = stateRef.current;
    st.playing = false;
    st.progress = stepOdeProgress(st.progress, prefersReducedMotion());
    syncUi();
    loopRef.current?.kick();
  };

  // ---- Pointer / keyboard input ----
  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    try {
      if (dragRef.current) return; // ignore additional pointers while active
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const canvas = canvasRef.current;
      const handle = handleRef.current;
      if (!canvas || !handle) return;
      const st = stateRef.current;
      const meta = getOdePreset(st.presetId);
      const rect = canvas.getBoundingClientRect();
      const transform = createOdeTransform(
        rect.left,
        rect.top,
        rect.width,
        rect.height,
        meta.bounds,
      );
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (!odeHandleHitTest(transform.layout, st.x0, st.y0, px, py)) return;
      const [wx, wy] = clientToWorld(transform, e.clientX, e.clientY);
      const session = startOdeDrag(
        { presetId: st.presetId, param: st.param, x0: st.x0, y0: st.y0 },
        e.pointerId,
        [wx, wy],
        transform,
        st.playing,
        st.progress,
      );
      dragRef.current = session;
      st.dragging = true;
      st.playing = false;
      st.progress = 1;
      handle.setAttribute("data-dragging", "true");
      try {
        handle.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic or already-released pointers cannot be captured.
      }
      canvas.focus({ preventScroll: true });
      attachDragListeners();
      e.preventDefault();
      loopRef.current?.kick();
    } catch (error) {
      emitError(error);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    try {
      const session = dragRef.current;
      if (!session) return;
      // No solving, no setState, no layout read here: overwrite latest input and kick.
      if (moveOdeDrag(session, e.pointerId, e.clientX, e.clientY)) {
        loopRef.current?.kick();
      }
    } catch (error) {
      emitError(error);
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    try {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return;
      const st = stateRef.current;
      const meta = getOdePreset(st.presetId);
      if (session.transformDirty) refreshDragTransform(session);
      // Consume the final coordinate first, then commit once and release capture.
      const point = finishOdeDrag(session, e.pointerId, e.clientX, e.clientY, meta.bounds);
      dragRef.current = null;
      detachDragListeners();
      releaseDragCapture(e.pointerId);
      if (point) {
        st.x0 = point[0];
        st.y0 = point[1];
      }
      st.dragging = false;
      if (session.startPlaying) {
        st.playing = true;
        st.progress = 0;
      } else {
        st.playing = false;
        st.progress = 1;
      }
      syncUi();
      loopRef.current?.kick();
    } catch (error) {
      emitError(error);
    }
  };

  const handlePointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    try {
      const session = dragRef.current;
      if (!session || session.pointerId !== e.pointerId) return;
      cancelActiveDrag();
    } catch (error) {
      emitError(error);
    }
  };

  const handleLostPointerCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    try {
      const session = dragRef.current;
      if (!isOdeDragPointer(session, e.pointerId)) return;
      cancelActiveDrag();
    } catch (error) {
      emitError(error);
    }
  };

  const handlePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function" ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    hoverRef.current = true;
    loopRef.current?.kick();
  };

  const handlePointerLeave = () => {
    if (!hoverRef.current) return;
    hoverRef.current = false;
    loopRef.current?.kick();
  };

  const handleCanvasClick = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    try {
      if (dragRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const st = stateRef.current;
      const meta = getOdePreset(st.presetId);
      const rect = canvas.getBoundingClientRect();
      const layout = computeOdeLayout(
        rect.width,
        rect.height,
        meta.bounds,
        odeTopPad(rect.width),
      );
      const point = odeTapPoint(
        layout,
        e.clientX - rect.left,
        e.clientY - rect.top,
        meta.bounds,
      );
      if (!point) return;
      st.x0 = point[0];
      st.y0 = point[1];
      st.progress = st.playing ? 0 : 1;
      syncUi();
      loopRef.current?.kick();
    } catch (error) {
      emitError(error);
    }
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLCanvasElement>) => {
    try {
      if (dragRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const st = stateRef.current;
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        togglePlay();
        return;
      }
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        applyPreset(st.presetId);
        return;
      }
      const next = odeKeyboardNudge(
        { presetId: st.presetId, param: st.param, x0: st.x0, y0: st.y0 },
        e.key,
        e.shiftKey,
      );
      if (!next) return;
      e.preventDefault();
      st.x0 = next.x0;
      st.y0 = next.y0;
      st.progress = st.playing ? 0 : 1;
      syncUi();
      loopRef.current?.kick();
    } catch (error) {
      emitError(error);
    }
  };

  // ---- Render (committed UI state) ----
  const meta = getOdePreset(ui.presetId);
  const analysis = analyzeOde(ui.presetId, ui.param);
  const energy = odeEnergy(ui.presetId, ui.x0, ui.y0, ui.param);
  const energyShort = odeEnergyShortLabel(ui.presetId);
  const pct = ((ui.param - meta.paramMin) / (meta.paramMax - meta.paramMin)) * 100;
  const valueText =
    lang === "en" ? `${meta.paramEn} ${ui.param.toFixed(2)}` : `${meta.paramZh} ${ui.param.toFixed(2)}`;
  const probeText = [
    lang === "en" ? analysis.summaryEn : analysis.summaryZh,
    energy && energyShort ? `${energyShort} = ${formatOdeNumber(energy.value)}` : "",
    odeProbeStatus(ui.playing, lang),
    lang === "en"
      ? "drag the point or tap the plot to set the initial state"
      : "拖动起点或点按图内设置初值",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <InteractiveFrame
      sceneId={sceneId}
      title={{
        zh: "二维微分方程相图与 Heun 轨迹流场",
        en: "2D ODE Phase Portrait & Heun Trajectory Field",
      }}
      stageHeight={340}
      mobileStageHeight={310}
      headerControls={
        <label className={styles.sliderLabel}>
          <span>
            <UiText zh={meta.paramZh} en={meta.paramEn} />
          </span>
          <input
            type="range"
            className={styles.slider}
            style={{ "--pct": `${pct}%` } as CSSProperties}
            min={meta.paramMin}
            max={meta.paramMax}
            step={meta.paramStep}
            value={ui.param}
            aria-valuetext={valueText}
            onChange={(e) => updateParam(e.target.value)}
            {...uiLabel(`调节${meta.paramZh}`, `Adjust ${meta.paramEn}`)}
          />
          <span className={styles.sliderVal}>{ui.param.toFixed(2)}</span>
        </label>
      }
      toolbar={
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
          <div className={styles.btnGroup} role="group" {...uiLabel("微分方程预设", "ODE presets")}>
            {ODE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={styles.btn}
                aria-pressed={ui.presetId === p.id}
                onClick={() => applyPreset(p.id)}
              >
                <UiText zh={p.zh} en={p.en} />
              </button>
            ))}
          </div>
          <div className={styles.btnGroup}>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnPrimary}`}
              aria-pressed={ui.playing}
              onClick={togglePlay}
            >
              {ui.playing ? (
                <UiText zh="暂停" en="Pause" />
              ) : (
                <UiText zh="播放轨迹" en="Play trace" />
              )}
            </button>
            <button type="button" className={styles.btn} onClick={stepTrace}>
              <UiText zh="单步" en="Step" />
            </button>
            <button type="button" className={styles.btn} onClick={() => applyPreset(ui.presetId)}>
              <UiText zh="重置" en="Reset" />
            </button>
          </div>
        </div>
      }
      probe={probeText}
      readout={
        <span ref={readoutRef} className={sceneStyles.readoutText}>
          {INITIAL_READOUT}
        </span>
      }
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className={`${styles.canvas} ${sceneStyles.canvas}`}
        onClick={handleCanvasClick}
        onKeyDown={handleKeyDown}
        {...uiLabel(
          "二维微分方程相图交互画布；拖动暖金起点或点按图内改变初值，方向键微调，Home/End 到左右边界，空格键播放或暂停，R 键重置",
          "Interactive 2D ODE phase portrait; drag the gold starting point or tap the plot to change the initial condition, arrow keys nudge, Home/End jump to the left/right boundary, Space plays or pauses, R resets",
        )}
      />
      <div
        ref={handleRef}
        className={sceneStyles.handle}
        data-ode-handle="true"
        aria-hidden="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handleLostPointerCapture}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      />
    </InteractiveFrame>
  );
}
