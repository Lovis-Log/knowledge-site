export type UiLang = "zh" | "en";

export interface InteractivePalette {
  isDark: boolean;
  paper: string;
  surface: string;
  pageSheet: string;
  ink: string;
  muted: string;
  faint: string;
  gold: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  rule: string;
  lineStrong: string;
  codeBg: string;
  blue: string;
  danger: string;
  green: string;
  purple: string;
}

export interface SpringState {
  value: number;
  velocity: number;
}

export interface SpringConfig {
  /** Spring stiffness k (default 210). */
  stiffness?: number;
  /** Damping ratio zeta in (0, 1.5] (default 0.80, lightly underdamped). */
  dampingRatio?: number;
  /** Snap tolerance for position (default 5e-4). */
  precision?: number;
  /** Maximum integration substep in seconds (default 0.008 = 8ms). */
  maxSubstep?: number;
}

export interface CanvasDrawFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Transition dt: snaps to 1 under prefers-reduced-motion so springs/decays settle immediately. */
  dt: number;
  /** Real elapsed frame time in seconds (clamped to [0.001, 0.05]), unaffected by reducedMotion. */
  rawDt: number;
  palette: InteractivePalette;
  lang: UiLang;
  reducedMotion: boolean;
}

export interface CanvasLoopOptions {
  maxDpr?: number;
  onFirstFrame?: () => void;
  onError?: (error: unknown) => void;
  onActiveChange?: (active: boolean) => void;
}

export interface CanvasLoopHandle {
  kick: () => void;
  resize: () => void;
  destroy: () => void;
  isRunning: () => boolean;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Draw a refined jewel-like draggable handle matching LovisMind Interactive V2:
 * soft translucent hover/active halo + crisp paper cutout ring + compact core dot.
 */
export function drawCanvasHandle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: InteractivePalette,
  options: {
    hover?: number;
    active?: number;
    color?: string;
    stroke?: string;
    radius?: number;
  } = {},
): void {
  const emphasis = clamp(Math.max(options.hover ?? 0, options.active ?? 0), 0, 1);
  const coreR = lerp(options.radius ?? 4.8, (options.radius ?? 4.8) + 1.1, emphasis);
  const haloR = lerp(10.5, 15.5, emphasis);
  const fill = options.color ?? palette.gold;
  const stroke = options.stroke ?? (palette.isDark ? palette.paper : palette.accentInk);

  ctx.save();
  // Translucent focus/hover halo
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.globalAlpha = lerp(0.14, 0.3, emphasis);
  ctx.fill();

  // Crisp paper separation ring so handles never blur into arrow tips or curves
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, coreR + 2.1, 0, Math.PI * 2);
  ctx.fillStyle = palette.pageSheet;
  ctx.fill();

  // Compact core dot
  ctx.beginPath();
  ctx.arc(x, y, coreR, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

export function readUiLang(): UiLang {
  if (typeof document === "undefined") return "en";
  return document.documentElement.dataset.uiLang === "en" ? "en" : "zh";
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function readInteractivePalette(): InteractivePalette {
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
    return {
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
      accentSoft: "rgba(224, 184, 120, 0.2)",
      rule: "#e7e1d6",
      lineStrong: "#d8d0c1",
      codeBg: "#f5efe3",
      blue: "#2e658a",
      danger: "#b84434",
      green: "#2f7458",
      purple: "#6c4f99",
    };
  }

  const root = document.documentElement;
  const isDark = root.dataset.theme === "dark";
  const style = getComputedStyle(root);
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;

  return {
    isDark,
    paper: read("--paper", isDark ? "#101112" : "#fbf9f5"),
    surface: read("--surface", isDark ? "#161719" : "#fffefc"),
    pageSheet: read("--page-sheet", isDark ? "#1a1b1d" : "#fffdf9"),
    ink: read("--ink", isDark ? "#f2f2ef" : "#142238"),
    muted: read("--muted", isDark ? "#c4c4bf" : "#3f3b35"),
    faint: read("--faint", isDark ? "#9a9a95" : "#565047"),
    gold: read("--gold", isDark ? "#d9b878" : "#e0b878"),
    accent: read("--accent", isDark ? "#d9b878" : "#6d4c14"),
    accentInk: read("--accent-ink", isDark ? "#e6c98f" : "#6b4a13"),
    accentSoft: read(
      "--accent-soft",
      isDark ? "rgba(216, 184, 120, 0.14)" : "rgba(224, 184, 120, 0.2)",
    ),
    rule: read("--rule", isDark ? "#2c2d30" : "#e7e1d6"),
    lineStrong: read("--line-strong", isDark ? "#404144" : "#d8d0c1"),
    codeBg: read("--code-bg", isDark ? "#28292d" : "#f5efe3"),
    blue: isDark ? "#7bb9dd" : "#2e658a",
    danger: isDark ? "#e57d6e" : "#b84434",
    green: isDark ? "#6cc79f" : "#2f7458",
    purple: isDark ? "#b89ee6" : "#6c4f99",
  };
}

/**
 * Frame-rate independent exponential smoothing: alpha = 1 - exp(-rate * dt).
 * Returns the next value and whether it is still converging.
 */
export function expDecayValue(
  current: number,
  target: number,
  dt: number,
  rate = 15,
  eps = 1e-4,
): { value: number; moving: boolean } {
  const diff = target - current;
  const threshold = eps * (1 + Math.abs(target));
  if (Math.abs(diff) <= threshold || dt >= 1) {
    return { value: target, moving: false };
  }
  const safeDt = Math.max(0, dt);
  const alpha = 1 - Math.exp(-rate * safeDt);
  const next = current + diff * alpha;
  if (Math.abs(target - next) <= threshold) {
    return { value: target, moving: false };
  }
  return { value: next, moving: true };
}

/**
 * Mutate a numeric field toward `target` with exponential decay.
 * Returns true while still converging, false once settled.
 */
export function expDecay<T extends object, K extends keyof T>(
  obj: T,
  key: K,
  target: number,
  dt: number,
  rate = 15,
  eps = 1e-4,
): boolean {
  const current = Number(obj[key]);
  const { value, moving } = expDecayValue(current, target, dt, rate, eps);
  (obj as Record<K, number>)[key] = value;
  return moving;
}

/**
 * Smoothly converge an array of numbers in-place toward `target`.
 * Returns true if any element is still moving.
 */
export function expDecayArray(
  current: number[],
  target: readonly number[],
  dt: number,
  rate = 15,
  eps = 1e-4,
): boolean {
  let moving = false;
  if (current.length !== target.length) {
    current.length = target.length;
    for (let i = 0; i < target.length; i++) current[i] = target[i];
    return false;
  }
  for (let i = 0; i < target.length; i++) {
    const res = expDecayValue(current[i], target[i], dt, rate, eps);
    current[i] = res.value;
    if (res.moving) moving = true;
  }
  return moving;
}

/**
 * Second-order damped spring integrated with <= 8ms substeps so frame drops
 * never cause numerical divergence.
 */
export function stepSpring(
  state: SpringState,
  target: number,
  dt: number,
  config: SpringConfig = {},
): boolean {
  const stiffness = config.stiffness ?? 210;
  const dampingRatio = config.dampingRatio ?? 0.8;
  const precision = config.precision ?? 5e-4;
  const maxSubstep = config.maxSubstep ?? 0.008;

  if (dt >= 1) {
    state.value = target;
    state.velocity = 0;
    return false;
  }

  const damping = 2 * dampingRatio * Math.sqrt(stiffness);
  let remaining = clamp(dt, 0, 0.1);

  while (remaining > 1e-6) {
    const step = Math.min(remaining, maxSubstep);
    const accel = stiffness * (target - state.value) - damping * state.velocity;
    state.velocity += accel * step;
    state.value += state.velocity * step;
    remaining -= step;
  }

  const tol = precision * (1 + Math.abs(target));
  if (
    Math.abs(target - state.value) <= tol &&
    Math.abs(state.velocity) <= tol * 12
  ) {
    state.value = target;
    state.velocity = 0;
    return false;
  }
  return true;
}

/**
 * On-demand requestAnimationFrame canvas loop with 4-layer sleep:
 * 1) stops scheduling rAF as soon as draw() returns false (0% idle CPU)
 * 2) pauses when off-screen via IntersectionObserver
 * 3) pauses when tab is hidden via visibilitychange
 * 4) observes ResizeObserver, prefers-reduced-motion, data-theme & data-ui-lang
 */
export function createCanvasLoop(
  canvas: HTMLCanvasElement,
  draw: (frame: CanvasDrawFrame) => boolean,
  options: CanvasLoopOptions = {},
): CanvasLoopHandle {
  let destroyed = false;
  let rafId = 0;
  let lastTs = 0;
  let width = 0, height = 0;
  let painted = false;
  let visible = typeof IntersectionObserver === "undefined";
  const cleanups: (() => void)[] = [];
  const stop = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = lastTs = 0;
    options.onActiveChange?.(false);
  };
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    for (const dispose of cleanups.splice(0)) dispose();
    stop();
  };
  const fail = (error: unknown) => {
    if (destroyed) return;
    destroy();
    let cancelled = false;
    const owner = canvas.closest?.("[data-study-scene]");
    queueMicrotask(() => {
      if (cancelled) return;
      if (options.onError) options.onError(error);
      else if (owner) owner.dispatchEvent(new Event("study-failed"));
      else throw error;
    });
    return () => { cancelled = true; };
  };
  let cancelFailure: (() => void) | undefined;
  const handle: CanvasLoopHandle = {
    kick: () => {}, resize: () => {}, isRunning: () => Boolean(rafId),
    destroy: () => { cancelFailure?.(); destroy(); },
  };
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    const maxDpr = options.maxDpr ?? 2;
    let palette = readInteractivePalette();
    let lang = readUiLang();
    let reducedMotion = prefersReducedMotion();
    const guard = <Args extends unknown[]>(fn: (...args: Args) => void) => (...args: Args) => {
      if (destroyed) return;
      try { fn(...args); } catch (error) { cancelFailure = fail(error); }
    };
    const resize = guard(() => {
      const rect = canvas.getBoundingClientRect();
      width = Math.round(rect.width || canvas.clientWidth);
      height = Math.round(rect.height || canvas.clientHeight);
      if (!(width > 0 && height > 0)) return;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const pixelW = Math.round(width * dpr), pixelH = Math.round(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    const step = guard((ts: number) => {
      rafId = 0;
      if (!visible || document.hidden) return stop();
      if (!width || !height) resize();
      if (destroyed || !width || !height) return stop();
      const rawDt = lastTs ? clamp((ts - lastTs) / 1000, 0.001, 0.05) : 0.016;
      lastTs = ts;
      const moving = draw({ ctx, width, height, dt: reducedMotion ? 1 : rawDt,
        rawDt, palette, lang, reducedMotion });
      if (!painted && !destroyed) {
        painted = true;
        if (options.onFirstFrame) options.onFirstFrame();
        else canvas.dispatchEvent(new Event("study-drawn", { bubbles: true }));
      }
      if (moving && visible && !document.hidden && !destroyed && !rafId) rafId = requestAnimationFrame(step);
      if (!rafId) stop();
    });
    const kick = guard(() => {
      if (visible && !document.hidden && !rafId) {
        options.onActiveChange?.(true);
        rafId = requestAnimationFrame(step);
      }
    });
    handle.resize = resize;
    handle.kick = kick;
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => { resize(); kick(); });
      cleanups.push(() => ro.disconnect());
      ro.observe(canvas);
    }
    if (typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(guard((entries: IntersectionObserverEntry[]) => {
        visible = Boolean(entries.at(-1)?.isIntersecting);
        if (visible) kick(); else stop();
      }));
      cleanups.push(() => io.disconnect());
      io.observe(canvas);
    }
    if (typeof MutationObserver !== "undefined") {
      const mo = new MutationObserver(guard(() => {
        palette = readInteractivePalette();
        lang = readUiLang();
        kick();
      }));
      cleanups.push(() => mo.disconnect());
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-ui-lang"] });
    }
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const change = () => { reducedMotion = motion?.matches ?? false; kick(); };
    motion?.addEventListener?.("change", change);
    cleanups.push(() => motion?.removeEventListener?.("change", change));
    const visibility = () => { if (document.hidden) stop(); else kick(); };
    document.addEventListener("visibilitychange", visibility);
    cleanups.push(() => document.removeEventListener("visibilitychange", visibility));
    resize();
    kick();
  } catch (error) { cancelFailure = fail(error); }
  return handle;
}
