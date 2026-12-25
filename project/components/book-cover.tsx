"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Book } from "@/content/types";

// Keep a local fallback even when both network and cache are unavailable.
function CoverArt({ slug }: { slug: string }) {
  const ink = "var(--cover-art-ink)";
  const accent = "var(--cover-art-accent)";
  const frame = (art: React.ReactNode) => (
    <svg className="book-cover__art" viewBox="0 0 300 400" aria-hidden="true" focusable="false">
      {art}
    </svg>
  );

  if (slug === "cmu-ai-agents")
    return frame(
      <>
        <path d="M85 84H215V188H85Z" stroke={ink} strokeWidth="1.4" fill="none" opacity=".7" />
        {[
          [85, 84],
          [215, 84],
          [215, 188],
          [85, 188],
        ].map(([cx, cy]) => (
          <g key={cx + "-" + cy} fill={accent}>
            <circle cx={cx} cy={cy} r="10" opacity=".28" />
            <circle cx={cx} cy={cy} r="5" />
          </g>
        ))}
        <path
          fill={ink}
          d="M146 78l10 6-10 6zM209 132l6 10 6-10zM154 182l-10 6 10 6zM79 142l6-10 6 10z"
        />
        <path stroke={ink} opacity=".25" strokeDasharray="3 6" d="M118 110h64M118 162h64" />
      </>,
    );

  if (slug === "mit-linear-algebra")
    return frame(
      <>
        {[55, 95, 135].map((x) =>
          [72, 112, 152].map((y) => (
            <circle key={x + "-" + y} cx={x} cy={y} r="3.6" fill={ink} opacity=".5" />
          )),
        )}
        <path
          d="M178 214L268 154L288 74L198 134Z"
          fill={accent}
          fillOpacity=".22"
          stroke={accent}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          stroke={accent}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity=".85"
          strokeDasharray="4 5"
          d="M178 214l110-80M178 214l10-140"
        />
        <path fill={accent} d="M178 214l10 6-2-12zM178 214l-8 8 12-1z" />
      </>,
    );

  if (slug === "vibe-coding")
    return frame(
      <>
        <rect
          x="52"
          y="58"
          width="196"
          height="142"
          rx="10"
          fill="none"
          stroke={ink}
          strokeWidth="1.6"
          opacity=".75"
        />
        {[68, 78, 88].map((x) => (
          <circle key={x} cx={x} cy="74" r="2.6" fill={ink} opacity=".55" />
        ))}
        <path
          d="M70 102h74M82 120h96M82 138h52"
          stroke={ink}
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".45"
        />
        <rect x="146" y="130" width="9" height="16" rx="2" fill={accent} />
        <path
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          opacity=".9"
          d="M110 246l12 10-12 10M136 246l12 10-12 10M162 246l12 10-12 10"
        />
      </>,
    );

  return frame(
    <>
      <g fill="none" stroke={ink} strokeWidth="1.6" opacity=".7">
        <path d="M78 96h64a20 20 0 0 1 20 20v120a16 16 0 0 0-16-16H78z" />
        <path d="M222 96h-64a20 20 0 0 0-20 20v120a16 16 0 0 1 16-16h68z" />
      </g>
      <circle cx="150" cy="150" r="6" fill={accent} />
    </>,
  );
}

const COVER_ART: Record<string, string> = {
  "english-news-reading": "/covers/editorial-news.webp",
  "cmu-ai-agents": "/covers/editorial-cmu-ai-agents-v2.webp",
  "mit-linear-algebra": "/covers/editorial-math.webp",
  "vibe-coding": "/covers/editorial-coding.webp",
  "llm-knowledge-base": "/covers/editorial-knowledge.webp",
};

const thumbSources = new Set([
  "/covers/editorial-3b1b-calculus-v1.webp",
  "/covers/editorial-3b1b-differential-equations-v1.webp",
  "/covers/editorial-3b1b-linear-algebra-v1.webp",
  "/covers/editorial-agent-engineering-v1.webp",
  "/covers/editorial-agents.webp",
  "/covers/editorial-cmu-ai-agents-v2.webp",
  "/covers/editorial-campus-basic-physics-v1.webp",
  "/covers/editorial-campus-cpp-programming-v1.webp",
  "/covers/editorial-campus-mathematical-analysis-v1.webp",
  "/covers/editorial-campus-discrete-mathematics-v1.webp",
  "/covers/editorial-campus-engineering-drawing-v1.webp",
  "/covers/editorial-campus-engineering-drawing-v2.webp",
  "/covers/editorial-campus-linear-algebra-analytic-geometry-v2.webp",
  "/covers/editorial-coding.webp",
  "/covers/editorial-cpp-programming-v2.webp",
  "/covers/editorial-finance-and-business-v1.webp",
  "/covers/editorial-harvard-python-v3.webp",
  "/covers/editorial-knowledge.webp",
  "/covers/editorial-llm-principles-v1.webp",
  "/covers/editorial-llm-principles-v2.webp",
  "/covers/editorial-math.webp",
  "/covers/editorial-mit-discrete-mathematics-v2.webp",
  "/covers/editorial-mit-game-theory-v1.webp",
  "/covers/editorial-mit-real-analysis-v1.webp",
  "/covers/editorial-news.webp",
  "/covers/editorial-personal-selection-v1.webp",
  "/covers/editorial-product-design-v1.webp",
  "/covers/editorial-python-ai-v3.webp",
  "/covers/editorial-python-ai-v4.webp",
  "/covers/editorial-python-math-modeling-v1.webp",
  "/covers/editorial-python-math-modeling-v2.webp",
  "/covers/editorial-society-and-reasoning-v1.webp",
]);

// Cache decoded cover URLs in memory so opening the 3D spread, switching views,
// or mounting small thumbnails reuses already-decoded covers with zero blank flash.
const loadedCoverCache = new Map<string, string>();
const warmingCoverUrls = new Set<string>();

function thumbnailUrl(src: string, width: 240 | 480) {
  return src.replace(/\.webp$/, `-${width}.webp`);
}

function preferredShelfUrl(src: string): string {
  if (!thumbSources.has(src)) return src;
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 2;
  const width: 240 | 480 = dpr > 1.15 ? 480 : 240;
  return thumbnailUrl(src, width);
}

/** Warm remaining book covers in gentle batches after initial paint so scrolling feels instant. */
export function warmBookCovers(books: readonly Book[]): () => void {
  if (typeof window === "undefined") return () => {};
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return () => {};

  const queue: Array<{ src: string; url: string }> = [];
  const seen = new Set<string>();
  for (const book of books) {
    const src = book.coverImage || COVER_ART[book.slug];
    if (!src || seen.has(src) || loadedCoverCache.has(src)) continue;
    seen.add(src);
    const url = preferredShelfUrl(src);
    if (warmingCoverUrls.has(url)) continue;
    queue.push({ src, url });
  }
  if (!queue.length) return () => {};

  let cancelled = false;
  let idleId: number | undefined;
  let timerId: number | undefined;
  let cursor = 0;
  let inflight = 0;
  const concurrency = 4;

  const pump = () => {
    while (!cancelled && inflight < concurrency && cursor < queue.length) {
      const item = queue[cursor++];
      if (loadedCoverCache.has(item.src) || warmingCoverUrls.has(item.url)) continue;
      warmingCoverUrls.add(item.url);
      inflight++;
      const img = new Image();
      img.decoding = "async";
      const done = (ok: boolean) => {
        warmingCoverUrls.delete(item.url);
        if (ok) loadedCoverCache.set(item.src, item.url);
        inflight--;
        if (!cancelled) pump();
      };
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = item.url;
    }
  };

  if (typeof window.requestIdleCallback === "function") {
    idleId = window.requestIdleCallback(pump, { timeout: 600 });
  } else {
    timerId = window.setTimeout(pump, 180);
  }

  return () => {
    cancelled = true;
    if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
      window.cancelIdleCallback(idleId);
    }
    if (timerId !== undefined) window.clearTimeout(timerId);
  };
}

type CoverPhase = "thumb" | "thumb-retry" | "full" | "failed";
type CoverLoad = { src: string; phase: CoverPhase };

const COVER_SIZES =
  "(max-width: 767px) calc((100vw - 48px) * 0.45), (max-width: 1023px) 22vw, 240px";

export function BookCover({
  book,
  size = "md",
  priority = false,
  eager = false,
}: {
  book: Book;
  size?: "sm" | "md";
  priority?: boolean;
  eager?: boolean;
}) {
  const src = book.coverImage || COVER_ART[book.slug];
  const thumbs = Boolean(src && thumbSources.has(src));
  const cachedUrl = src ? loadedCoverCache.get(src) : undefined;
  const [load, setLoad] = useState<CoverLoad | null>(null);
  const [readySrc, setReadySrc] = useState<string | null>(() => (cachedUrl && src ? src : null));
  const ready = Boolean(src && (readySrc === src || cachedUrl));
  const phase: CoverPhase = !src
    ? "failed"
    : load?.src === src
      ? load.phase
      : thumbs
        ? "thumb"
        : "full";
  const image = useRef<HTMLImageElement>(null);

  function advance(from: CoverPhase) {
    if (!src) return;
    loadedCoverCache.delete(src);
    setReadySrc((prev) => (prev === src ? null : prev));
    setLoad((current) => {
      const active = current?.src === src ? current.phase : thumbs ? "thumb" : "full";
      if (active !== from) return current;
      const next: CoverPhase =
        from === "thumb" ? "thumb-retry" : from === "thumb-retry" ? "full" : "failed";
      return { src, phase: next };
    });
  }

  useLayoutEffect(() => {
    const node = image.current;
    if (!src || !node || phase === "failed") return;
    if (node.complete && node.naturalWidth > 0) {
      loadedCoverCache.set(src, node.currentSrc || node.src);
      setReadySrc(src);
    }
  }, [src, phase, cachedUrl]);

  useEffect(() => {
    const node = image.current;
    if (!src || !node || phase === "failed") return;
    const onLoad = () => {
      loadedCoverCache.set(src, node.currentSrc || node.src);
      setReadySrc(src);
    };
    const onError = () => advance(phase);
    node.addEventListener("load", onLoad);
    node.addEventListener("error", onError);
    if (node.complete) {
      if (node.naturalWidth > 0) onLoad();
      else onError();
    }
    return () => {
      node.removeEventListener("load", onLoad);
      node.removeEventListener("error", onError);
    };
  }, [src, phase]);

  const showImage = Boolean(src && phase !== "failed");
  // When a book's cover is already decoded in memory (e.g. -480.webp from the shelf),
  // reuse that exact URL on small thumbnails or spread flaps to avoid duplicate network fetches.
  const useCachedDirect = Boolean(showImage && cachedUrl && phase === "thumb");
  const responsive = showImage && !useCachedDirect && (phase === "thumb" || phase === "thumb-retry");
  const sizes = responsive ? (size === "sm" ? "120px" : COVER_SIZES) : undefined;
  const imgSrc = useCachedDirect
    ? cachedUrl
    : responsive
      ? thumbnailUrl(src!, 480)
      : src;

  return (
    <div
      className={`book-cover book-cover--${size} book-cover--bleed${showImage ? "" : " book-cover--fallback"}${showImage && !ready ? " book-cover--loading" : ""}`}
      data-book={book.slug}
    >
      {showImage ? (
        <img
          key={`${src}:${phase}`}
          ref={image}
          className={`book-cover__img book-cover__img--bleed${ready ? " is-ready" : ""}`}
          src={imgSrc}
          srcSet={
            responsive
              ? `${thumbnailUrl(src!, 240)} 240w, ${thumbnailUrl(src!, 480)} 480w`
              : undefined
          }
          sizes={sizes}
          alt=""
          decoding={priority || useCachedDirect ? "sync" : "async"}
          loading={priority || eager || useCachedDirect ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
        />
      ) : (
        <CoverArt slug={book.slug} />
      )}
    </div>
  );
}
