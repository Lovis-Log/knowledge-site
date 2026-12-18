"use client";

import { Fragment, useSyncExternalStore } from "react";
import { hasMobile, screenshotUrl, variants, type Screenshot } from "@/lib/landing-assets";

function subscribe(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-ui-lang"] });
  return () => observer.disconnect();
}

function preference() {
  const { uiLang, theme } = document.documentElement.dataset;
  return `${uiLang}-${theme}`;
}

export function LandingPicture({ name, alt, width, height, priority }: {
  name: Screenshot;
  alt?: { zh: string; en: string };
  width: number;
  height: number;
  priority?: boolean;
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
    <img src={screenshotUrl(name, "en-light")} width={width} height={height}
      loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async"
      alt={alt?.en ?? ""} suppressHydrationWarning data-ui-alt-zh={alt?.zh} data-ui-alt-en={alt?.en} />
  </picture>;
}
