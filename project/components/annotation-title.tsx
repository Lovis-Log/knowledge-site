"use client";

import { memo, useEffect, useState } from "react";
import type { AnnotationExcerptPart } from "@/lib/reading-annotation-anchor";
import { HighlightText } from "./search-highlight-text";
import { matchesSearchQuery, normalizeSearchQuery } from "@/lib/search-highlight";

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

function LazyMathSpan({ tex, highlightQuery }: { tex: string; highlightQuery?: string }) {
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
  const normalized = highlightQuery ? normalizeSearchQuery(highlightQuery) : "";
  const matched = Boolean(normalized && matchesSearchQuery(tex, normalized));
  if (Comp) {
    return matched
      ? <span className="katex-search-wrap" data-search-match=""><Comp tex={tex} /></span>
      : <Comp tex={tex} />;
  }
  return <span className="katex-fallback" data-search-match={matched ? "" : undefined}>
    {highlightQuery ? <HighlightText text={tex} query={highlightQuery} /> : tex}
  </span>;
}

export type AnnotationTitleItem = {
  title?: string;
  excerpt: string;
  original?: readonly AnnotationExcerptPart[];
};

const MATH_PATTERN = /(?<!\\)(\${1,2})(.+?)\1|\\\((.+?)\\\)|\\\[(.+?)\\\]/g;

export const AnnotationTitle = memo(function AnnotationTitle({
  item,
  highlightQuery = "",
}: {
  item: AnnotationTitleItem;
  highlightQuery?: string;
}) {
  if (!item.title && item.original?.length) {
    return item.original.map((part, i) =>
      part.kind === "math"
        ? <LazyMathSpan key={i} tex={part.text} highlightQuery={highlightQuery} />
        : <HighlightText key={i} text={part.text} query={highlightQuery} />,
    );
  }
  const title = item.title || item.excerpt.trim() || "…";
  if (!title.includes("$") && !title.includes("\\(") && !title.includes("\\[")) {
    return <HighlightText text={title} query={highlightQuery} />;
  }
  const parts = [];
  let at = 0;
  for (const match of title.matchAll(MATH_PATTERN)) {
    const lead = title.slice(at, match.index);
    if (lead) parts.push(<HighlightText key={`t-${at}`} text={lead} query={highlightQuery} />);
    parts.push(<LazyMathSpan key={`m-${match.index}`} tex={match[2] ?? match[3] ?? match[4]} highlightQuery={highlightQuery} />);
    at = match.index + match[0].length;
  }
  const tail = title.slice(at);
  if (tail) parts.push(<HighlightText key={`t-${at}`} text={tail} query={highlightQuery} />);
  return parts;
});
