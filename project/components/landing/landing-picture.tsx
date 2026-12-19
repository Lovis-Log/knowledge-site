"use client";

import { Fragment, useSyncExternalStore } from "react";
import { hasMobile, screenshotUrl, variants, type Screenshot } from "@/lib/landing-assets";

const warmed = new Set<string>();

export function warmLandingVariants(intent = false) {
  if (typeof window === "undefined") return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!intent && (connection?.saveData || connection?.effectiveType?.includes("2g"))) return;
  const mobile = window.matchMedia?.("(max-width: 760px)").matches ?? false;
  const { uiLang, theme } = document.documentElement.dataset;
  // Preload the two possible next switches. Defer offscreen scenes until the reader approaches them.
  for (const variant of variants) {
    const [lang, color] = variant.split("-");
    if ((lang === uiLang) === (color === theme)) continue;
    for (const img of document.querySelectorAll<HTMLImageElement>("img[data-landing-picture]")) {
      if (!intent && img.loading === "lazy" && img.getBoundingClientRect().top > innerHeight) continue;
      const name = img.dataset.landingPicture as Screenshot;
      const url = screenshotUrl(name, variant, mobile && hasMobile(name));
      if (warmed.has(url)) continue;
      const preload = new Image();
      preload.decoding = "async";
      preload.fetchPriority = "low";
      preload.onerror = () => warmed.delete(url);
      warmed.add(url);
      preload.src = url;
    }
  }
}

function subscribe(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-ui-lang"] });
  return () => observer.disconnect();
}

function preference() {
  const { uiLang, theme } = document.documentElement.dataset;
  return `${uiLang}-${theme}`;
}

export function LandingPicture({ name, alt, width, height, priority, eager }: {
  name: Screenshot;
  alt?: { zh: string; en: string };
  width: number;
  height: number;
  priority?: boolean;
  eager?: boolean;
}) {
  const current = useSyncExternalStore(subscribe, preference, () => "en-light");
  return <picture>
    {variants.map(variant => {
      const active = variant === current;
      return <Fragment key={variant}>
        {hasMobile(name) && <source media={active ? "(max-width: 760px)" : "not all"} srcSet={screenshotUrl(name, variant, true)} />}
        {variant !== "en-light" && <source media={active ? "all" : "not all"} srcSet={screenshotUrl(name, variant)} />}
      </Fragment>;
    })}
    <img data-landing-picture={name} src={screenshotUrl(name, "en-light")} width={width} height={height}
      loading={priority || eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async"
      alt={alt?.en ?? ""} suppressHydrationWarning data-ui-alt-zh={alt?.zh} data-ui-alt-en={alt?.en} />
  </picture>;
}
