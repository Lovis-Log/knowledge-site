export type Job = { id: string; weight: number; value: number };
type Choice = { value: number; ids: string[] };
type Order = "descending" | "ascending";

export function pack(capacity: number, jobs: readonly Job[], lastOrder: Order = "descending") {
  if (!Number.isSafeInteger(capacity) || capacity < 0 || capacity > 100 ||
      jobs.length > 16 || jobs.some(j => !Number.isSafeInteger(j.weight) || j.weight < 1 || !Number.isFinite(j.value))) {
    throw new RangeError("Expected a small, integral-capacity example");
  }
  const row: Choice[] = Array.from({ length: capacity + 1 }, () => ({ value: 0, ids: [] }));
  const rounds = jobs.map(({ id, weight, value }, index) => {
    const order = index === jobs.length - 1 ? lastOrder : "descending";
    const written = new Set<number>();
    const targets = Array.from({ length: Math.max(0, row.length - weight) }, (_, i) => i + weight);
    if (order === "descending") targets.reverse();
    return targets.map(j => {
      const from = j - weight;
      const { value: before } = row[j];
      const { value: read, ids } = row[from];
      const readRound = written.has(from) ? "current" : "previous";
      const candidate = read + value;
      if (candidate > before) row[j] = { value: candidate, ids: [...ids, id] };
      written.add(j);
      return { itemId: id, order, j, from, before, read, readRound, candidate,
        after: row[j].value, selectedIds: row[j].ids, rowAfter: row.map(c => c.value),
        cellItems: row.map(c => [...c.ids]), written: [...written] };
    });
  });
  return { rounds, values: row.map(c => c.value), selected: row.map(c => c.ids) };
}

export function previousRoundRow(capacity: number, jobs: readonly Job[]) {
  const prior = jobs.slice(0, -1);
  const result = pack(capacity, prior, "descending");
  return { values: result.values, items: result.selected };
}

export function comparePasses(j: number, jobs: readonly Job[]) {
  return (["descending", "ascending"] as const).map(order => {
    const step = pack(8, jobs, order).rounds.at(-1)?.find(step => step.j === j);
    if (!step) throw new RangeError("No write at this capacity");
    return step;
  });
}

export type Comparison = ReturnType<typeof comparePasses>;
