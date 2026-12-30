import { createElement, type ReactNode } from "react";

// For generated algebra readouts only. Keep signs outside the fraction and
// leave code, units, dates and progress counters to their respective views.
export function mathReadout(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let next = 0;
  for (const match of text.matchAll(/(?<![\w.])(\d+|t)\/([1-9]\d*)(?!\d|\.\d)/g)) {
    const [, top, bottom] = match;
    parts.push(text.slice(next, match.index));
    parts.push(createElement("math", { key: match.index, className: "scene-fraction" },
      createElement("mfrac", null,
        createElement(top === "t" ? "mi" : "mn", null, top),
        createElement("mn", null, bottom))));
    next = match.index + match[0].length;
  }
  if (!next) return text;
  parts.push(text.slice(next));
  return parts;
}
