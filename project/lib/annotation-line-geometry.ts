export type AnnotationFragment = {
  id: string;
  draft: boolean;
  left: number;
  right: number;
  top: number;
  bottom: number;
  baseline: number;
  size: number;
  math?: boolean;
};

export type AnnotationLine = {
  left: number;
  right: number;
  top: number;
  ids: string[];
  fragments: AnnotationFragment[];
};

/** Use one underline per contiguous run on a visual line, across all annotations. */
export function annotationLines(fragments: readonly AnnotationFragment[]): AnnotationLine[] {
  const rows: { baseline: number; size: number; fragments: AnnotationFragment[] }[] = [];
  for (const fragment of [...fragments].sort((a, b) => a.baseline - b.baseline)) {
    const row = rows.at(-1);
    if (row && fragment.baseline - row.baseline <= Math.max(row.size, fragment.size) * 0.43) {
      if (fragment.size > row.size) {
        row.baseline = fragment.baseline;
        row.size = fragment.size;
      }
      row.fragments.push(fragment);
    } else rows.push({ baseline: fragment.baseline, size: fragment.size, fragments: [fragment] });
  }

  return rows.flatMap(({ fragments, baseline, size }, index) => {
    const next = rows[index + 1];
    const bottom = Math.max(...fragments.map((fragment) => fragment.bottom));
    const top = next ? Math.min(bottom, (baseline + next.baseline) / 2 + size * 0.36) : bottom;
    const runs: AnnotationLine[] = [];
    for (const fragment of fragments.sort((a, b) => a.left - b.left)) {
      const run = runs.at(-1);
      const prev = run?.fragments.at(-1);
      const sharesAnnotation = Boolean(
        run &&
          ((fragment.draft && run.fragments.some((item) => item.draft && item.id === fragment.id)) ||
            (!fragment.draft && run.ids.includes(fragment.id))),
      );
      const bridge = sharesAnnotation && (fragment.math || prev?.math) ? 8 : 3;
      if (run && fragment.left <= run.right + bridge) {
        run.right = Math.max(run.right, fragment.right);
        run.fragments.push(fragment);
        if (!fragment.draft && !run.ids.includes(fragment.id)) run.ids.push(fragment.id);
      } else runs.push({
        left: fragment.left, right: fragment.right, top,
        ids: fragment.draft ? [] : [fragment.id], fragments: [fragment],
      });
    }
    return runs;
  });
}
