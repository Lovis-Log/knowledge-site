"use client";

import { Fragment, useEffect, useSyncExternalStore } from "react";
import { hasMobile, screenshotUrl, variants, type Screenshot } from "@/lib/landing-assets";

const warmedImages = new Map<string, HTMLImageElement>();
const heroNames: readonly Screenshot[] = ["campus", "phone", "excerpt"];
const storyNames: readonly Screenshot[] = ["shelf", "read", "mark", "panel"];

function warmUrl(url: string) {
  if (typeof window === "undefined" || typeof Image === "undefined" || warmedImages.has(url)) return;
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  warmedImages.set(url, img);
  void img.decode?.().catch(() => {});
}

export function warmLandingVariants(mode: "opposite" | "all" = "opposite") {
  if (typeof window === "undefined") return;
  const mobile = window.matchMedia?.("(max-width: 760px)").matches ?? false;
  const { uiLang = "en", theme = "light" } = document.documentElement.dataset;
  const lang = uiLang === "zh" ? "zh" : "en";
  const color = theme === "dark" ? "dark" : "light";
  const otherLang = lang === "zh" ? "en" : "zh";
  const otherColor = color === "dark" ? "light" : "dark";
  const targets: (typeof variants)[number][] = mode === "all"
    ? [...variants]
    : [`${lang}-${otherColor}`, `${otherLang}-${color}`, `${otherLang}-${otherColor}`];
  const names = [...heroNames, ...storyNames];
  for (const variant of targets) {
    for (const name of names) {
      warmUrl(screenshotUrl(name, variant, mobile && hasMobile(name)));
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
  useEffect(() => {
    const mobile = window.matchMedia?.("(max-width: 760px)").matches ?? false;
    const activeVariant = (variants as readonly string[]).includes(current)
      ? (current as (typeof variants)[number])
      : "en-light";
    // Keep the currently visible asset warm in the decoded cache as well.
    warmUrl(screenshotUrl(name, activeVariant, mobile && hasMobile(name)));
  }, [current, name]);
  return <picture>
    {variants.map(variant => {
      const active = variant === current;
      return <Fragment key={variant}>
        {hasMobile(name) && <source media={active ? "(max-width: 760px)" : "not all"} srcSet={screenshotUrl(name, variant, true)} />}
        {variant !== "en-light" && <source media={active ? "all" : "not all"} srcSet={screenshotUrl(name, variant)} />}
      </Fragment>;
    })}
    <img src={screenshotUrl(name, "en-light")} width={width} height={height}
      loading={priority || eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async"
      alt={alt?.en ?? ""} suppressHydrationWarning data-ui-alt-zh={alt?.zh} data-ui-alt-en={alt?.en} />
  </picture>;
}
