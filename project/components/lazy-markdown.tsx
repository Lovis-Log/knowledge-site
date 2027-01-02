"use client";

import { memo, useEffect, useState, type ComponentProps } from "react";

type MarkdownModule = typeof import("./markdown");

let cachedMod: MarkdownModule | null = null;
let modPromise: Promise<MarkdownModule> | null = null;

export function warmMarkdownModule(): Promise<MarkdownModule> {
  if (cachedMod) return Promise.resolve(cachedMod);
  if (!modPromise) {
    modPromise = import("./markdown").then((mod) => {
      cachedMod = mod;
      return mod;
    });
  }
  return modPromise;
}

function useMarkdownModule(enabled = true): MarkdownModule | null {
  const [mod, setMod] = useState<MarkdownModule | null>(() => cachedMod);
  useEffect(() => {
    if (!enabled || mod) return;
    let active = true;
    void warmMarkdownModule().then((loaded) => {
      if (active) setMod(loaded);
    });
    return () => {
      active = false;
    };
  }, [enabled, mod]);
  return mod;
}

const INLINE_SYNTAX = /[$*_`[\\~<]/;

export const LazyInlineMarkdown = memo(function LazyInlineMarkdown({ children }: { children: string }) {
  const needsMarkdown = INLINE_SYNTAX.test(children);
  const mod = useMarkdownModule(needsMarkdown);
  if (!needsMarkdown) return <span>{children}</span>;
  if (!mod) return <span>{children}</span>;
  const Inline = mod.InlineMarkdown;
  return <Inline>{children}</Inline>;
});

export const LazyMarkdown = memo(function LazyMarkdown(props: ComponentProps<MarkdownModule["Markdown"]>) {
  const mod = useMarkdownModule(true);
  if (!mod) return null;
  const Full = mod.Markdown;
  return <Full {...props} />;
});

export const LazyAnnotationMarkdown = memo(function LazyAnnotationMarkdown({
  markdown,
  highlightQuery,
}: {
  markdown: string;
  highlightQuery?: string;
}) {
  const mod = useMarkdownModule(true);
  if (!mod) return <p>{markdown}</p>;
  const Comp = mod.AnnotationMarkdown;
  return <Comp markdown={markdown} highlightQuery={highlightQuery} />;
});
