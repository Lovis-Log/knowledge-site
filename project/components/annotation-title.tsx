"use client";

import { memo, useEffect, useState } from "react";
import type { AnnotationExcerptPart } from "@/lib/reading-annotation-anchor";

type MathFormulaComponent = typeof import("./markdown").MathFormula;

let cachedMathFormula: MathFormulaComponent | null = null;
let mathFormulaPromise: Promise<MathFormulaComponent> | null = null;

export function registerMathFormula(component: MathFormulaComponent) {
  cachedMathFormula = component;
}

function loadMathFormula(): Promise<MathFormulaComponent> {
  if (cachedMathFormula) return Promise.resolve(cachedMathFormula);
  if (!mathFormulaPromise) {
    mathFormulaPromise = import("./markdown").then((mod) => {
      cachedMathFormula = mod.MathFormula;
      return mod.MathFormula;
    });
  }
  return mathFormulaPromise;
}

function LazyMathSpan({ tex }: { tex: string }) {
  const [Comp, setComp] = useState<MathFormulaComponent | null>(() => cachedMathFormula);
  useEffect(() => {
    if (Comp) return;
    let active = true;
    void loadMathFormula().then((loaded) => {
      if (active) setComp(() => loaded);
    });
    return () => {
      active = false;
    };
  }, [Comp]);
  if (Comp) return <Comp tex={tex} />;
  return <span className="katex-fallback">{tex}</span>;
}

export type AnnotationTitleItem = {
  title?: string;
  excerpt: string;
  original?: readonly AnnotationExcerptPart[];
};

const MATH_PATTERN = /(?<!\\)(\${1,2})(.+?)\1|\\\((.+?)\\\)|\\\[(.+?)\\\]/g;

export const AnnotationTitle = memo(function AnnotationTitle({ item }: { item: AnnotationTitleItem }) {
  if (!item.title && item.original?.length) {
    return item.original.map((part, i) =>
      part.kind === "math" ? <LazyMathSpan key={i} tex={part.text} /> : part.text,
    );
  }
  const title = item.title || item.excerpt.trim() || "…";
  if (!title.includes("$") && !title.includes("\\(") && !title.includes("\\[")) {
    return title;
  }
  const parts = [];
  let at = 0;
  for (const match of title.matchAll(MATH_PATTERN)) {
    parts.push(title.slice(at, match.index), <LazyMathSpan key={match.index} tex={match[2] ?? match[3] ?? match[4]} />);
    at = match.index + match[0].length;
  }
  return [...parts, title.slice(at)];
});
