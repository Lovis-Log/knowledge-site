"use client";

import { dismissDialog } from "@/lib/ui-motion";

import { uiLabel } from "@/lib/ui-language";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ZoomImageProps {
  src?: string;
  alt?: string;
  title?: string;
  href?: string;
}

export type ReadingImages = Record<string, { width: number; height: number; srcSet?: string }>;
const ReadingImageContext = createContext<ReadingImages>({});

export function ReadingImageProvider({ images, children }: { images: ReadingImages; children: React.ReactNode }) {
  return <ReadingImageContext value={images}>{children}</ReadingImageContext>;
}

export type ImageView = { scale: number; x: number; y: number };
export type PinchPoint = { x: number; y: number; distance: number };

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 5;
export const DRAG_THRESHOLD = 6;

export function clampZoom(scale: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
}

/** Zoom around a viewport point; `center` is the image's untransformed layout center. */
export function zoomAround(
  view: ImageView,
  factor: number,
  focalX: number,
  focalY: number,
  centerX: number,
  centerY: number,
): ImageView {
  const scale = clampZoom(view.scale * factor);
  const applied = scale / view.scale;
  return {
    scale,
    x: applied * view.x + (1 - applied) * (focalX - centerX),
    y: applied * view.y + (1 - applied) * (focalY - centerY),
  };
}

/** One pinch frame: pan with the midpoint and scale by the change in spread. */
export function pinchAround(
  view: ImageView,
  previous: PinchPoint,
  current: PinchPoint,
  centerX: number,
  centerY: number,
): ImageView {
  const panned = {
    ...view,
    x: view.x + current.x - previous.x,
    y: view.y + current.y - previous.y,
  };
  const factor = previous.distance > 0 && current.distance > 0 ? current.distance / previous.distance : 1;
  return zoomAround(panned, factor, current.x, current.y, centerX, centerY);
}

export function pointInImage(
  clientX: number,
  clientY: number,
  rect: { left: number; right: number; top: number; bottom: number },
) {
  return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
}

function pinchMetrics(points: readonly { x: number; y: number }[]): PinchPoint | null {
  const [first, second] = points;
  if (!first || !second) return null;
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    distance: Math.hypot(first.x - second.x, first.y - second.y),
  };
}

export function ZoomImage({ src, alt, title, href }: ZoomImageProps) {
  const preview = useContext(ReadingImageContext)[src ?? ""];
  const [displayed, setDisplayed] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const view = useRef<ImageView>({ scale: 1, x: 0, y: 0 });

  function dismiss() { dismissDialog(dialog.current, () => setDisplayed(undefined)); }
  function paint() {
    const { scale, x, y } = view.current;
    if (image.current) image.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }
  function zoom(factor: number) {
    view.current = { ...view.current, scale: clampZoom(view.current.scale * factor) };
    paint();
  }
  function reset() { view.current = { scale: 1, x: 0, y: 0 }; paint(); }

  useEffect(() => {
    if (!displayed) return;
    const panel = dialog.current;
    const canvas = stage.current;
    if (!panel || !canvas) return;
    panel.showModal();
    reset();

    const imageRect = () => image.current?.getBoundingClientRect() ?? null;
    const layoutCenter = () => {
      const rect = imageRect();
      const current = view.current;
      if (rect && (rect.width || rect.height)) {
        // Transform-origin is the image center, so scaling never moves the
        // layout center; removing the current translation gives viewport space.
        return {
          x: (rect.left + rect.right) / 2 - current.x,
          y: (rect.top + rect.bottom) / 2 - current.y,
        };
      }
      const fallback = canvas.getBoundingClientRect();
      return { x: (fallback.left + fallback.right) / 2, y: (fallback.top + fallback.bottom) / 2 };
    };
    const zoomAt = (factor: number, clientX: number, clientY: number) => {
      const center = layoutCenter();
      view.current = zoomAround(view.current, factor, clientX, clientY, center.x, center.y);
      paint();
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
      const delta = Math.max(-100, Math.min(100, event.deltaY * unit));
      zoomAt(Math.exp(-delta * 0.002), event.clientX, event.clientY);
    };

    const pointers = new Map<number, { x: number; y: number }>();
    let pinch: PinchPoint | null = null;
    let tap: { id: number; x: number; y: number; moved: boolean; multi: boolean } | null = null;
    const currentPinch = () => pinchMetrics([...pointers.values()]);

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      try { canvas.setPointerCapture(event.pointerId); } catch { /* Capture is optional. */ }
      canvas.dataset.dragging = "true";
      if (pointers.size === 1) {
        tap = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, multi: false };
        pinch = null;
      } else {
        if (tap) tap.multi = true;
        pinch = currentPinch();
      }
    };

    const onMove = (event: PointerEvent) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      const previousX = pointer.x;
      const previousY = pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (pointers.size >= 2) {
        const next = currentPinch();
        if (!next) return;
        if (pinch) {
          const center = layoutCenter();
          view.current = pinchAround(view.current, pinch, next, center.x, center.y);
          paint();
        }
        pinch = next;
        return;
      }
      const dx = event.clientX - previousX;
      const dy = event.clientY - previousY;
      if (dx || dy) {
        view.current.x += dx;
        view.current.y += dy;
        paint();
      }
      if (tap && tap.id === event.pointerId &&
          Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > DRAG_THRESHOLD) {
        tap.moved = true;
      }
    };

    const onUp = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.delete(event.pointerId);
      pinch = currentPinch();
      if (pointers.size === 0) {
        delete canvas.dataset.dragging;
        if (event.type === "pointerup" && tap && tap.id === event.pointerId && !tap.moved && !tap.multi) {
          const rect = imageRect();
          if (!rect || !pointInImage(event.clientX, event.clientY, rect)) dismiss();
        }
        tap = null;
      } else if (tap) {
        tap.multi = true;
      }
    };

    const onDoubleClick = (event: MouseEvent) => {
      const rect = imageRect();
      if (!rect || !pointInImage(event.clientX, event.clientY, rect)) return;
      if (view.current.scale >= 1.75) reset();
      else zoomAt(2 / view.current.scale, event.clientX, event.clientY);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "+" || event.key === "=") { event.preventDefault(); zoom(1.2); }
      if (event.key === "-") { event.preventDefault(); zoom(1 / 1.2); }
      if (event.key === "0") { event.preventDefault(); reset(); }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const listeners = new AbortController();
    const { signal } = listeners;
    panel.addEventListener("wheel", onWheel, { passive: false, signal });
    panel.addEventListener("keydown", onKey, { signal });
    canvas.addEventListener("pointerdown", onDown, { signal });
    canvas.addEventListener("pointermove", onMove, { signal });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const)
      canvas.addEventListener(type, onUp, { signal });
    canvas.addEventListener("dblclick", onDoubleClick, { signal });
    return () => {
      listeners.abort();
      panel.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [displayed]);

  if (!src) return null;
  // The exam diagrams have a smaller composition. The lightbox keeps the full original.
  const mobileDiagram = /^\/images\/campus-cpp-programming\/oj24-[acdef]-[\w-]+-zh\.svg$/.test(src)
    ? src.replace(/\.svg$/, ".mobile.svg")
    : undefined;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="zoomable"
        style={preview ? { width: `min(${preview.width}px, ${62 * preview.width / preview.height}svh)` } : undefined}
        onClick={event => {
          event.preventDefault();
          const thumbnail = event.currentTarget.querySelector("img");
          setDisplayed(thumbnail?.naturalWidth && thumbnail.srcset ? thumbnail.currentSrc : src);
        }}
        aria-haspopup="dialog"
        {...uiLabel(alt ? `放大图片：${alt}` : "放大图片", alt ? `Enlarge image: ${alt}` : "Enlarge image")}
      >
        {mobileDiagram ? (
          <picture>
            <source media="(max-width: 767px)" srcSet={mobileDiagram} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt ?? ""} title={title} loading="lazy" decoding="async"
              onError={event => event.currentTarget.previousElementSibling?.removeAttribute("srcset")} />
          </picture>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt ?? ""} title={title} loading="lazy" decoding="async"
            {...preview} sizes={preview?.srcSet ? "auto, (max-width: 767px) 90vw, 850px" : undefined}
            onError={event => { event.currentTarget.removeAttribute("srcset"); }} />
        )}
        <span className="zoomable__icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5M7.5 10.5h6m-3-3v6" /></svg>
        </span>
      </button>
      {displayed
        ? createPortal(
            <dialog
              ref={dialog}
              className="lightbox"
              {...uiLabel(alt || "图片预览", alt || "Image preview")}
              onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
              onCancel={event => { event.preventDefault(); dismiss(); }}
            >
              <div ref={stage} className="lightbox__stage">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={image} src={displayed} alt={alt ?? ""} draggable={false} style={{ willChange: "transform" }}
                  onError={event => {
                    if (displayed !== src && event.currentTarget.getAttribute("src") === src)
                      event.currentTarget.src = displayed;
                  }}
                  onLoad={event => {
                    // Keep the decoded thumbnail visible until the original is ready.
                    const img = event.currentTarget;
                    if (img.getAttribute("src") !== src && !img.dataset.requested) {
                      img.dataset.requested = "true";
                      img.src = src;
                    }
                  }} />
              </div>
              <div className="lightbox__controls">
                <button type="button" onClick={() => zoom(1 / 1.2)} {...uiLabel("缩小", "Zoom out")}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 12h14" /></svg>
                </button>
                <button type="button" onClick={reset} {...uiLabel("还原大小", "Reset zoom")}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10a9 9 0 1 1 2.7 8M3 4v6h6" /></svg>
                </button>
                <button type="button" onClick={() => zoom(1.2)} {...uiLabel("放大", "Zoom in")}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 12h14M12 5v14" /></svg>
                </button>
                {href && <a href={href} target="_blank" rel="noopener noreferrer" {...uiLabel("打开图片来源", "Open image source")}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M14 4h6v6M20 4 9 15M10 5H4v15h15v-6" /></svg>
                </a>}
                <button type="button" autoFocus onClick={() => dismiss()} {...uiLabel("关闭图片", "Close image")}>
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
                </button>
              </div>
            </dialog>,
            document.body,
          )
        : null}
    </>
  );
}