"use client";

import { useEffect, useRef, useState } from "react";
import type { Book } from "@/content/types";
import { bookTitle } from "@/lib/book-titles";

// Keep a local fallback even when both network and cache are unavailable.
function CoverArt({ slug }: { slug: string }) {
  const ink = "var(--cover-art-ink)", accent = "var(--cover-art-accent)";
  const frame = (art: React.ReactNode) =>
    <svg className="book-cover__art" viewBox="0 0 300 400" aria-hidden="true" focusable="false">{art}</svg>;

  if (slug === "cmu-ai-agents") return frame(<>
    <path d="M85 84H215V188H85Z" stroke={ink} strokeWidth="1.4" fill="none" opacity=".7" />
    {[[85, 84], [215, 84], [215, 188], [85, 188]].map(([cx, cy]) => (
      <g key={cx + "-" + cy} fill={accent}>
        <circle cx={cx} cy={cy} r="10" opacity=".28" />
        <circle cx={cx} cy={cy} r="5" />
      </g>
    ))}
    <path fill={ink} d="M146 78l10 6-10 6zM209 132l6 10 6-10zM154 182l-10 6 10 6zM79 142l6-10 6 10z" />
    <path stroke={ink} opacity=".25" strokeDasharray="3 6" d="M118 110h64M118 162h64" />
  </>);

  if (slug === "mit-linear-algebra") return frame(<>
    {[55, 95, 135].map(x => [72, 112, 152].map(y =>
      <circle key={x + "-" + y} cx={x} cy={y} r="3.6" fill={ink} opacity=".5" />))}
    <path d="M178 214L268 154L288 74L198 134Z" fill={accent} fillOpacity=".22"
      stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
    <path stroke={accent} strokeWidth="1.4" strokeLinecap="round" opacity=".85"
      strokeDasharray="4 5" d="M178 214l110-80M178 214l10-140" />
    <path fill={accent} d="M178 214l10 6-2-12zM178 214l-8 8 12-1z" />
  </>);

  if (slug === "vibe-coding") return frame(<>
    <rect x="52" y="58" width="196" height="142" rx="10" fill="none" stroke={ink} strokeWidth="1.6" opacity=".75" />
    {[68, 78, 88].map(x => <circle key={x} cx={x} cy="74" r="2.6" fill={ink} opacity=".55" />)}
    <path d="M70 102h74M82 120h96M82 138h52" stroke={ink} strokeWidth="3" strokeLinecap="round" opacity=".45" />
    <rect x="146" y="130" width="9" height="16" rx="2" fill={accent} />
    <path stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      fill="none" opacity=".9" d="M110 246l12 10-12 10M136 246l12 10-12 10M162 246l12 10-12 10" />
  </>);

  return frame(<>
    <g fill="none" stroke={ink} strokeWidth="1.6" opacity=".7">
      <path d="M78 96h64a20 20 0 0 1 20 20v120a16 16 0 0 0-16-16H78z" />
      <path d="M222 96h-64a20 20 0 0 0-20 20v120a16 16 0 0 1 16-16h68z" />
    </g>
    <circle cx="150" cy="150" r="6" fill={accent} />
  </>);
}

const COVER_ART: Record<string, string> = {
  "english-news-reading": "/covers/editorial-news.webp",
  "cmu-ai-agents": "/covers/editorial-agents.webp",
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
  "/covers/editorial-campus-basic-physics-v1.webp",
  "/covers/editorial-campus-mathematical-analysis-v1.webp",
  "/covers/editorial-campus-discrete-mathematics-v1.webp",
  "/covers/editorial-campus-engineering-drawing-v1.webp",
  "/covers/editorial-campus-linear-algebra-analytic-geometry-v2.webp",
  "/covers/editorial-coding.webp",
  "/covers/editorial-cpp-programming-v2.webp",
  "/covers/editorial-finance-and-business-v1.webp",
  "/covers/editorial-harvard-python-v3.webp",
  "/covers/editorial-knowledge.webp",
  "/covers/editorial-llm-principles-v1.webp",
  "/covers/editorial-math.webp",
  "/covers/editorial-mit-discrete-mathematics-v2.webp",
  "/covers/editorial-mit-game-theory-v1.webp",
  "/covers/editorial-mit-real-analysis-v1.webp",
  "/covers/editorial-news.webp",
  "/covers/editorial-personal-selection-v1.webp",
  "/covers/editorial-product-design-v1.webp",
  "/covers/editorial-python-ai-v3.webp",
  "/covers/editorial-python-math-modeling-v1.webp",
  "/covers/editorial-society-and-reasoning-v1.webp"
]);

type CoverPhase = "thumb" | "thumb-retry" | "full" | "failed";
type CoverLoad = { src: string; phase: CoverPhase };

// The illustration fills its paper plate at its intrinsic ratio, so its layout
// width follows the cover column (not the old fixed 92% image box). Keep the
// source sizes explicit instead of `auto`, which cannot resolve against a
// width derived from the image itself and would stretch the label.
const COVER_SIZES = "(max-width: 767px) calc((100vw - 56px) * 0.34), (max-width: 1023px) calc(19vw - 27px), 195px";

export function BookCover({
  book,
  size = "md",
  priority = false,
}: {
  book: Book;
  size?: "sm" | "md";
  priority?: boolean;
}) {
  const english = bookTitle(book).en;
  const long = english.length > 24;
  const src = book.coverImage || COVER_ART[book.slug];
  const thumbs = Boolean(src && thumbSources.has(src));
  const [load, setLoad] = useState<CoverLoad | null>(null);
  const phase: CoverPhase = !src ? "failed" : load?.src === src ? load.phase : thumbs ? "thumb" : "full";
  const image = useRef<HTMLImageElement>(null);
  const thumbnail = (width: number) => src.replace(/\.webp$/, `-${width}.webp`);

  function advance(from: CoverPhase) {
    if (!src) return;
    setLoad((current) => {
      const active = current?.src === src ? current.phase : thumbs ? "thumb" : "full";
      if (active !== from) return current;
      // Responsive thumbnails get one fresh retry before the original illustration is requested.
      const next: CoverPhase =
        from === "thumb" ? "thumb-retry" :
        from === "thumb-retry" ? "full" : "failed";
      return { src, phase: next };
    });
  }

  useEffect(() => {
    const node = image.current;
    if (!node || phase === "failed") return;
    const onError = () => advance(phase);
    node.addEventListener("error", onError);
    // A failed request may finish before hydration attaches the listener.
    if (node.complete && node.naturalWidth === 0) onError();
    return () => node.removeEventListener("error", onError);
  }, [src, phase]);

  const showImage = Boolean(src && phase !== "failed");
  const responsive = showImage && (phase === "thumb" || phase === "thumb-retry");
  const sizes = responsive ? (size === "sm" ? "120px" : COVER_SIZES) : undefined;

  return (
    <div className={`book-cover book-cover--${size}`} data-book={book.slug}>
      <span className="book-cover__type">
        <span
          className={`book-cover__title${long ? " book-cover__title--long" : ""}`}
          lang="en"
        >
          {english}
        </span>
      </span>
      <span className={`book-cover__plate${showImage ? "" : " book-cover__plate--fallback"}`}>
        {showImage ? (
          <img
            key={`${src}:${phase}`}
            ref={image}
            className="book-cover__img"
            src={responsive ? thumbnail(240) : src}
            srcSet={responsive ? `${thumbnail(240)} 240w, ${thumbnail(480)} 480w` : undefined}
            sizes={sizes}
            alt=""
            decoding="async"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
          />
        ) : (
          <CoverArt slug={book.slug} />
        )}
      </span>
      <span className="book-cover__imprint">
        <span className="book-cover__imprint-full" lang="en">
          Lovismind · Press
        </span>
        <span className="book-cover__imprint-short" lang="en">
          Lovismind
        </span>
      </span>
    </div>
  );
}
