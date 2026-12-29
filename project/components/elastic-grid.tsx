"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Ripple = { x: number; y: number; t0: number };

const CELL = 44;
const WARP_RADIUS = 380;
const WARP_SIGMA_SQ_2 = 2 * 145 * 145;
const DOT_RADIUS = 250;
const DOT_SIGMA_SQ_2 = 2 * 118 * 118;
const STEP = 24;
const RIPPLE_LIFETIME = 1600;
const MAX_RIPPLES = 3;
const CLICK_IGNORE_SELECTOR =
  'button, a, input, textarea, select, label, summary, dialog, [role="button"], [contenteditable="true"]';

export function ElasticGrid({
  tone = "auto",
  contained = false,
}: {
  tone?: "auto" | "dark";
  contained?: boolean;
}) {
  const pathname = usePathname();
  const suspended = !contained && pathname === "/";
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (suspended) {
      setActive(false);
      return;
    }
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      setActive(hoverQuery.matches && !motionQuery.matches);
    };

    sync();
    hoverQuery.addEventListener("change", sync);
    motionQuery.addEventListener("change", sync);

    return () => {
      hoverQuery.removeEventListener("change", sync);
      motionQuery.removeEventListener("change", sync);
    };
  }, [suspended]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    const host = contained ? hostRef.current : null;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let lastScrollY = -1;
    let inView = !contained;
    let dark = tone === "dark" || document.documentElement.dataset.theme === "dark";
    const ptr = { x: -9999, y: -9999, sx: -9999, sy: -9999, k: 0, inside: false };
    const ripples: Ripple[] = [];

    const resize = () => {
      // Cap DPR at 1.5 for crisp hairlines at ~2x lower GPU fill cost on HiDPI screens.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (contained && host) {
        const rect = host.getBoundingClientRect();
        w = Math.max(1, Math.round(rect.width));
        h = Math.max(1, Math.round(rect.height));
      } else {
        w = window.innerWidth;
        h = window.innerHeight;
      }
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
        const d2 = dx * dx + dy * dy;
        if (d2 < WARP_RADIUS * WARP_RADIUS) {
          const f = 0.22 * ptr.k * Math.exp(-d2 / WARP_SIGMA_SQ_2);
          ox += dx * f;
          oy += dy * f;
        }
      }
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const t = (now - rp.t0) / 1000;
        const dx = x - rp.x;
        const dy = y - rp.y;
        const dist = Math.hypot(dx, dy) || 1;
        const u = dist - 520 * t;
        const env = Math.exp(-(u * u) / 5200) * Math.exp(-t * 1.9);
        if (env < 0.004) continue;
        const f = 8.5 * env * Math.sin(u / 12);
        ox += (dx / dist) * f;
        oy += (dy / dist) * f;
      }
      return [x + ox, y + oy];
    };

    const drawVerticalLine = (x: number, now: number, hasField: boolean) => {
      if (!hasField) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        return;
      }
      // Spatial culling: only subdivide vertical lines near pointer or ripples.
      let near = ptr.k > 0.005 && Math.abs(x - ptr.sx) < WARP_RADIUS;
      if (!near && ripples.length > 0) near = true;
      if (!near) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        return;
      }

      if (ripples.length === 0) {
        const y0 = Math.max(0, Math.floor((ptr.sy - WARP_RADIUS) / STEP) * STEP);
        const y1 = Math.min(h, Math.ceil((ptr.sy + WARP_RADIUS) / STEP) * STEP);
        ctx.moveTo(x, 0);
        if (y0 > 0) ctx.lineTo(x, y0);
        for (let y = y0; y <= y1; y += STEP) {
          const [wx, wy] = warp(x, y, now);
          ctx.lineTo(wx, wy);
        }
        if (y1 < h) ctx.lineTo(x, h);
        return;
      }

      for (let y = 0; y <= h + STEP; y += STEP) {
        const [wx, wy] = warp(x, y, now);
        if (y === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
    };

    const drawHorizontalLine = (y: number, now: number, hasField: boolean) => {
      if (!hasField) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        return;
      }
      let near = ptr.k > 0.005 && Math.abs(y - ptr.sy) < WARP_RADIUS;
      if (!near && ripples.length > 0) near = true;
      if (!near) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        return;
      }

      if (ripples.length === 0) {
        const x0 = Math.max(0, Math.floor((ptr.sx - WARP_RADIUS) / STEP) * STEP);
        const x1 = Math.min(w, Math.ceil((ptr.sx + WARP_RADIUS) / STEP) * STEP);
        ctx.moveTo(0, y);
        if (x0 > 0) ctx.lineTo(x0, y);
        for (let x = x0; x <= x1; x += STEP) {
          const [wx, wy] = warp(x, y, now);
          ctx.lineTo(wx, wy);
        }
        if (x1 < w) ctx.lineTo(w, y);
        return;
      }

      for (let x = 0; x <= w + STEP; x += STEP) {
        const [wx, wy] = warp(x, y, now);
        if (x === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (document.hidden || !inView) return;
      if (!last) last = now - 1000 / 60;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      ctx.clearRect(0, 0, w, h);
      const scrollOff = contained ? 0 : (window.scrollY * 0.28) % (CELL * 4);
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].t0 > RIPPLE_LIFETIME) ripples.splice(i, 1);
      }

      const follow = 1 - Math.exp(-12 * dt);
      const fade = 1 - Math.exp(-9 * dt);
      ptr.sx += (ptr.x - ptr.sx) * follow;
      ptr.sy += (ptr.y - ptr.sy) * follow;
      ptr.k += ((ptr.inside ? 1 : 0) - ptr.k) * fade;

      const hasField = ptr.k > 0.005 || ripples.length > 0;
      const cols = Math.ceil(w / CELL) + 1;
      const rows = Math.ceil((h + CELL * 4) / CELL) + 1;

      for (const isMajor of [false, true]) {
        ctx.strokeStyle =
          tone === "dark"
            ? isMajor
              ? "rgba(223, 189, 133, 0.13)"
              : "rgba(248, 245, 239, 0.045)"
            : dark
              ? isMajor
                ? "rgba(217, 184, 120, 0.13)"
                : "rgba(242, 242, 239, 0.055)"
              : isMajor
                ? "rgba(115, 84, 30, 0.11)"
                : "rgba(140, 122, 96, 0.062)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          if ((c % 4 === 0) !== isMajor) continue;
          drawVerticalLine(c * CELL + 0.5, now, hasField);
        }
        for (let r = 0; r <= rows; r++) {
          if ((r % 4 === 0) !== isMajor) continue;
          const y = r * CELL - scrollOff + 0.5;
          if (y < -CELL || y > h + CELL) continue;
          drawHorizontalLine(y, now, hasField);
        }
        ctx.stroke();
      }

      // Subtle grid-intersection dots near the mouse pointer, batched into 4
      // opacity buckets per tone (at most 8 fill() calls instead of 100+ per frame).
      if (ptr.k > 0.015) {
        const minC = Math.max(0, Math.floor((ptr.sx - DOT_RADIUS) / CELL));
        const maxC = Math.min(cols, Math.ceil((ptr.sx + DOT_RADIUS) / CELL));
        const minR = Math.max(0, Math.floor((ptr.sy + scrollOff - DOT_RADIUS) / CELL));
        const maxR = Math.min(rows, Math.ceil((ptr.sy + scrollOff + DOT_RADIUS) / CELL));
        const majorBuckets: [number, number][][] = [[], [], [], []];
        const minorBuckets: [number, number][][] = [[], [], [], []];

        for (let c = minC; c <= maxC; c++) {
          const x = c * CELL + 0.5;
          const dx = x - ptr.sx;
          const dx2 = dx * dx;
          if (dx2 > DOT_RADIUS * DOT_RADIUS) continue;
          const majorC = c % 4 === 0;
          for (let r = minR; r <= maxR; r++) {
            const y = r * CELL - scrollOff + 0.5;
            if (y < 0 || y > h) continue;
            const dy = y - ptr.sy;
            const d2 = dx2 + dy * dy;
            if (d2 > DOT_RADIUS * DOT_RADIUS) continue;
            const falloff = Math.exp(-d2 / DOT_SIGMA_SQ_2) * ptr.k;
            if (falloff < 0.05) continue;
            const bucket = Math.min(3, Math.floor(falloff * 4));
            const pt = warp(x, y, now);
            if (majorC && r % 4 === 0) majorBuckets[bucket].push(pt);
            else minorBuckets[bucket].push(pt);
          }
        }

        const bucketScale = [0.16, 0.38, 0.65, 0.92];
        const majorBase = dark ? "217, 184, 120" : "20, 34, 56";
        const minorBase = dark ? "242, 242, 239" : "74, 64, 50";
        const majorMax = dark ? 0.42 : 0.34;
        const minorMax = dark ? 0.24 : 0.2;

        for (let b = 0; b < 4; b++) {
          const majorPts = majorBuckets[b];
          if (majorPts.length) {
            ctx.fillStyle = `rgba(${majorBase}, ${(majorMax * bucketScale[b]).toFixed(3)})`;
            ctx.beginPath();
            for (let i = 0; i < majorPts.length; i++) {
              const [wx, wy] = majorPts[i];
              ctx.moveTo(wx + 2.05, wy);
              ctx.arc(wx, wy, 2.05, 0, Math.PI * 2);
            }
            ctx.fill();
          }
          const minorPts = minorBuckets[b];
          if (minorPts.length) {
            ctx.fillStyle = `rgba(${minorBase}, ${(minorMax * bucketScale[b]).toFixed(3)})`;
            ctx.beginPath();
            for (let i = 0; i < minorPts.length; i++) {
              const [wx, wy] = minorPts[i];
              ctx.moveTo(wx + 1.3, wy);
              ctx.arc(wx, wy, 1.3, 0, Math.PI * 2);
            }
            ctx.fill();
          }
        }
      }

      const moving =
        ripples.length > 0 ||
        Math.abs(ptr.x - ptr.sx) > 0.4 ||
        Math.abs(ptr.y - ptr.sy) > 0.4 ||
        Math.abs((ptr.inside ? 1 : 0) - ptr.k) > 0.01;
      if (moving && !document.hidden && inView) {
        raf = requestAnimationFrame(draw);
      } else {
        last = 0;
      }
    };

    const kick = () => {
      if (raf || document.hidden || !inView) return;
      raf = requestAnimationFrame(draw);
    };

    const toLocal = (clientX: number, clientY: number): [number, number, boolean] => {
      if (!contained || !host) return [clientX, clientY, true];
      const rect = host.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      const inside = lx >= -WARP_RADIUS && lx <= rect.width + WARP_RADIUS && ly >= -WARP_RADIUS && ly <= rect.height + WARP_RADIUS;
      return [lx, ly, inside];
    };

    const onResize = () => {
      resize();
      kick();
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!inView) return;
      const [lx, ly, inside] = toLocal(event.clientX, event.clientY);
      if (!inside) {
        if (ptr.inside) {
          ptr.inside = false;
          kick();
        }
        return;
      }
      ptr.x = lx;
      ptr.y = ly;
      if (!ptr.inside) {
        ptr.sx = ptr.x;
        ptr.sy = ptr.y;
      }
      ptr.inside = true;
      kick();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!inView) return;
      const target = event.target;
      if (target instanceof Element && target.closest(CLICK_IGNORE_SELECTOR)) return;
      const [lx, ly] = toLocal(event.clientX, event.clientY);
      if (contained && (lx < 0 || lx > w || ly < 0 || ly > h)) return;
      ripples.push({ x: lx, y: ly, t0: performance.now() });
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

    const themeObserver = new MutationObserver(() => {
      dark = tone === "dark" || document.documentElement.dataset.theme === "dark";
      kick();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    let resizeObserver: ResizeObserver | undefined;
    let intersectionObserver: IntersectionObserver | undefined;
    if (contained && host) {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(host);
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
          if (inView) {
            resize();
            last = 0;
            kick();
          } else if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        },
        { rootMargin: "120px 0px" },
      );
      intersectionObserver.observe(host);
    }

    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastScrollY) < 1) return;
      lastScrollY = y;
      kick();
    };
    window.addEventListener("resize", onResize);
    if (!contained) window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    resize();
    kick();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      themeObserver.disconnect();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("resize", onResize);
      if (!contained) window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [active, contained, tone]);

  const inner = (
    <>
      <div
        className={`atmosphere__grid${tone === "dark" ? " atmosphere__grid--dark" : ""}`}
        data-elastic-active={active ? "1" : "0"}
      />
      {active && <canvas ref={canvasRef} className="atmosphere__canvas" aria-hidden="true" />}
    </>
  );

  if (contained) {
    return (
      <div ref={hostRef} className="elastic-grid-layer" aria-hidden="true">
        {inner}
      </div>
    );
  }
  return inner;
}
