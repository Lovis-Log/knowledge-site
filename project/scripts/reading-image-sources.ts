import { studyFences } from "../lib/study-fences";

export function readingImageSources(markdown: string) {
  const sources = new Set<string>();
  const lines = markdown.split(/\r?\n/);
  for (const { start, end, spec } of studyFences(lines)) {
    if (spec?.fallback) sources.add(spec.fallback);
    lines.fill("", start, end);
  }
  // C++ array indices such as dp[3] can occur inside image descriptions.
  for (const [, src] of lines.join("\n").matchAll(/!\[(?:[^\]\n]|\](?!\())*\]\((\/(?:images|course-materials)\/[\w./-]+\.(?:png|jpe?g|webp|svg))(?=[ )])/gi)) {
    if (!src.includes("..")) sources.add(src);
  }
  return sources;
}
