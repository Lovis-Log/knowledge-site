"use client";

import { useEffect, useRef, useState } from "react";

export const ELASTIC_GRID_STORAGE_KEY = "shufang:elastic-grid";
export const ELASTIC_GRID_EVENT = "lovismind:elastic-grid-change";

export function readElasticGridEnabled(): boolean {
  try {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(ELASTIC_GRID_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function writeElasticGridEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(ELASTIC_GRID_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Storage can be blocked; the in-page event still applies the preference.
  }
  window.dispatchEvent(new CustomEvent<boolean>(ELASTIC_GRID_EVENT, { detail: enabled }));
}

type Ripple = { x: number; y: number; t0: number };

const CELL = 44;
const RIPPLE_LIFETIME = 1800;
const MAX_RIPPLES = 4;
const CLICK_IGNORE_SELECTOR =
  'button, a, input, textarea, select, label, summary, dialog, [role="button"], [contenteditable="true"]';

export function ElasticGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let enabled = readElasticGridEnabled();

    const sync = () => {
      setActive(hoverQuery.matches && !motionQuery.matches && enabled);
    };

    const onToggle = (event: Event) => {
      const detail = (event as CustomEvent<boolean>).detail;
      enabled = typeof detail === "boolean" ? detail : readElasticGridEnabled();
      sync();
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== ELASTIC_GRID_STORAGE_KEY) return;
      enabled = readElasticGridEnabled();
      sync();
    };

    sync();
    window.addEventListener(ELASTIC_GRID_EVENT, onToggle);
    window.addEventListener("storage", onStorage);
    hoverQuery.addEventListener("change", sync);
    motionQuery.addEventListener("change", sync);

    return () => {
      window.removeEventListener(ELASTIC_GRID_EVENT, onToggle);
      window.removeEventListener("storage", onStorage);
      hoverQuery.removeEventListener("change", sync);
      motionQuery.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    const ptr = { x: -999, y: -999, sx: -999, sy: -999, k: 0, inside: false };
    const ripples: Ripple[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const warp = (x: number, y: number, now: number): [number, number] => {
      let ox = 0;
      let oy = 0;
      if (ptr.k > 0.005) {
        const dx = x - ptr.sx;
        const dy = y - ptr.sy;
        const f = 0.24 * ptr.k * Math.exp(-(dx * dx + dy * dy) / (2 * 145 * 145));
        ox += dx * f;
        oy += dy * f;
      }
      for (const rp of ripples) {
        const t = (now - rp.t0) / 1000;
        const dx = x - rp.x;
        const dy = y - rp.y;
        const dist = Math.hypot(dx, dy) || 1;
        const u = dist - 520 * t;
        const env = Math.exp(-(u * u) / 5600) * Math.exp(-t * 1.7);
        if (env < 0.003) continue;
        const f = 9 * env * Math.sin(u / 12);
        ox += (dx / dist) * f;
        oy += (dy / dist) * f;
      }
      return [x + ox, y + oy];
    };

    const draw = (now: number) => {
      raf = 0;
      if (document.hidden) return;
      if (!last) last = now - 1000 / 60;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      ctx.clearRect(0, 0, w, h);
      const dark = document.documentElement.dataset.theme === "dark";
      const scrollOff = (window.scrollY * 0.28) % (CELL * 4);
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].t0 > RIPPLE_LIFETIME) ripples.splice(i, 1);
      }

      const follow = 1 - Math.exp(-10 * dt);
      const fade = 1 - Math.exp(-8 * dt);
      ptr.sx += (ptr.x - ptr.sx) * follow;
      ptr.sy += (ptr.y - ptr.sy) * follow;
      ptr.k += ((ptr.inside ? 1 : 0) - ptr.k) * fade;

      for (const isMajor of [false, true]) {
        ctx.strokeStyle = dark
          ? isMajor
            ? "rgba(217, 184, 120, 0.13)"
            : "rgba(242, 242, 239, 0.055)"
          : isMajor
            ? "rgba(125, 90, 30, 0.11)"
            : "rgba(152, 132, 105, 0.06)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const cols = Math.ceil(w / CELL) + 2;
        const rows = Math.ceil((h + CELL * 4) / CELL) + 2;
        for (let c = 0; c <= cols; c++) {
          if ((c % 4 === 0) !== isMajor) continue;
          const x = c * CELL + 0.5;
          for (let y = -CELL; y <= h + CELL; y += 22) {
            const [wx, wy] = warp(x, y, now);
            if (y === -CELL) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
        }
        for (let r = 0; r <= rows; r++) {
          if ((r % 4 === 0) !== isMajor) continue;
          const y = r * CELL - scrollOff + 0.5;
          if (y < -CELL || y > h + CELL) continue;
          for (let x = 0; x <= w + CELL; x += 22) {
            const [wx, wy] = warp(x, y, now);
            if (x === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
        }
        ctx.stroke();
      }

      const moving =
        ripples.length > 0 ||
        Math.abs(ptr.x - ptr.sx) > 0.35 ||
        Math.abs(ptr.y - ptr.sy) > 0.35 ||
        Math.abs((ptr.inside ? 1 : 0) - ptr.k) > 0.008;
      if (moving && !document.hidden) raf = requestAnimationFrame(draw);
      else last = 0;
    };

    const kick = () => {
      if (raf || document.hidden) return;
      raf = requestAnimationFrame(draw);
    };

    const onResize = () => {
      resize();
      kick();
    };
    const onPointerMove = (event: PointerEvent) => {
      ptr.x = event.clientX;
      ptr.y = event.clientY;
      if (!ptr.inside) {
        ptr.sx = ptr.x;
        ptr.sy = ptr.y;
      }
      ptr.inside = true;
      kick();
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(CLICK_IGNORE_SELECTOR)) return;
      ripples.push({ x: event.clientX, y: event.clientY, t0: performance.now() });
      while (ripples.length > MAX_RIPPLES) ripples.shift();
      kick();
    };
    const onPointerLeave = () => {
      ptr.inside = false;
      kick();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else {
        last = 0;
        kick();
      }
    };

    const themeObserver = new MutationObserver(kick);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    resize();
    kick();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [active]);

  return (
    <>
      <div className="atmosphere__grid" data-elastic-active={active ? "1" : "0"} />
      {active && <canvas ref={canvasRef} className="atmosphere__canvas" aria-hidden="true" />}
    </>
  );
}
