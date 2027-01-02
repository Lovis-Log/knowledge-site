import type { ReactNode } from "react";
import { findSearchMatches } from "@/lib/search-highlight";

/** Render `text` with contiguous query matches wrapped in `<mark>`. */
export function HighlightText({
  text,
  query,
  className,
}: {
  text: string;
  query: string;
  className?: string;
}) {
  if (!query.trim()) return text;
  const matches = findSearchMatches(text, query);
  if (!matches.length) return text;

  const parts: ReactNode[] = [];
  let cursor = 0;
  for (let i = 0; i < matches.length; i++) {
    const { start, end } = matches[i];
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <mark key={i} className={className ?? "search-match"}>
        {text.slice(start, end)}
      </mark>,
    );
    cursor = end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}
