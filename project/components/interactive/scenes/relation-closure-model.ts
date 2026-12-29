export type ClosureEdgePair = readonly [number, number];

export type ClosurePreset = {
  id: string;
  nodes: readonly string[];
  /** Original ordered pairs as zero-based [from, to] indices. */
  relation: readonly ClosureEdgePair[];
};

export type ClosureEdge = {
  from: number;
  to: number;
  kind: "original" | "derived";
  /** 0 for original edges; otherwise the composition round that first produced the edge. */
  round: number;
  /** Middle node witnessing a derived edge: (from, via) and (via, to) were already present. */
  via?: number;
};

export type ClosureStep = {
  /** 0 = original relation; k >= 1 = after the k-th composition round. */
  round: number;
  matrix: number[][];
  originalMatrix: number[][];
  edges: ClosureEdge[];
  newEdges: ClosureEdge[];
  fixed: boolean;
  /** Re-closing the current relation adds nothing. */
  idempotent: boolean;
};

export type ClosureTrace = {
  preset: ClosurePreset;
  steps: ClosureStep[];
  closureMatrix: number[][];
};

export const CLOSURE_PRESETS: readonly ClosurePreset[] = [
  {
    id: "textbook-4-5",
    nodes: ["1", "2", "3"],
    relation: [[0, 0], [0, 1], [1, 0], [2, 1]],
  },
  {
    id: "cycle-4-5",
    nodes: ["a", "b", "c"],
    relation: [[0, 1], [1, 2], [2, 0]],
  },
  {
    id: "matrix-4-5-1",
    nodes: ["1", "2", "3"],
    relation: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 1]],
  },
];

export const DEFAULT_CLOSURE_PRESET = CLOSURE_PRESETS[0].id;

export function getClosurePreset(id: string): ClosurePreset {
  return CLOSURE_PRESETS.find(preset => preset.id === id) ?? CLOSURE_PRESETS[0];
}

/** Shared preset group; relation-closure currently serves one campus chapter. */
export function closurePresetsFor(_context?: { book: string; chapter: string }): {
  presets: readonly ClosurePreset[];
  defaultId: string;
} {
  return { presets: CLOSURE_PRESETS, defaultId: DEFAULT_CLOSURE_PRESET };
}

function emptyMatrix(size: number): number[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
}

function cloneMatrix(matrix: readonly (readonly number[])[]): number[][] {
  return matrix.map(row => row.slice());
}

function cloneEdge(edge: ClosureEdge): ClosureEdge {
  return { ...edge };
}

export function relationMatrix(preset: ClosurePreset): number[][] {
  const size = preset.nodes.length;
  const matrix = emptyMatrix(size);
  for (const [from, to] of preset.relation) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= size || to >= size) {
      throw new RangeError("Relation pair out of range");
    }
    matrix[from][to] = 1;
  }
  return matrix;
}

export function booleanProduct(left: readonly (readonly number[])[], right: readonly (readonly number[])[]): number[][] {
  const size = left.length;
  const square = (matrix: readonly (readonly number[])[]) =>
    matrix.length === size && matrix.every(row => row.length === size);
  if (!square(left) || !square(right)) throw new RangeError("Boolean product expects square matrices of the same size");
  const out = emptyMatrix(size);
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < size; k++) {
      if (!left[i][k]) continue;
      for (let j = 0; j < size; j++) {
        if (right[k][j]) out[i][j] = 1;
      }
    }
  }
  return out;
}

export function sameMatrix(left: readonly (readonly number[])[], right: readonly (readonly number[])[]): boolean {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i++) {
    if (left[i].length !== right[i].length) return false;
    for (let j = 0; j < left[i].length; j++) {
      if (left[i][j] !== right[i][j]) return false;
    }
  }
  return true;
}

/** Least transitive relation containing the given matrix: C <- C union (C o C). */
export function transitiveClosureMatrix(matrix: readonly (readonly number[])[]): number[][] {
  const size = matrix.length;
  let current = cloneMatrix(matrix);
  for (let iteration = 0; iteration <= size + 1; iteration++) {
    const composed = booleanProduct(current, current);
    let changed = false;
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (composed[i][j] && !current[i][j]) {
          current[i][j] = 1;
          changed = true;
        }
      }
    }
    if (!changed) return current;
  }
  throw new Error("Transitive closure did not stabilize");
}

export function closureTrace(preset: ClosurePreset): ClosureTrace {
  const size = preset.nodes.length;
  const originalMatrix = relationMatrix(preset);
  let edges: ClosureEdge[] = [];
  for (let from = 0; from < size; from++) {
    for (let to = 0; to < size; to++) {
      if (originalMatrix[from][to]) {
        edges.push({ from, to, kind: "original", round: 0 });
      }
    }
  }
  let current = cloneMatrix(originalMatrix);
  const steps: ClosureStep[] = [{
    round: 0,
    matrix: cloneMatrix(current),
    originalMatrix,
    edges: edges.map(cloneEdge),
    newEdges: [],
    fixed: false,
    idempotent: sameMatrix(transitiveClosureMatrix(current), current),
  }];

  for (let round = 1; round <= size + 1; round++) {
    const composed = booleanProduct(current, current);
    const newEdges: ClosureEdge[] = [];
    for (let from = 0; from < size; from++) {
      for (let to = 0; to < size; to++) {
        if (!composed[from][to] || current[from][to]) continue;
        let via = -1;
        for (let middle = 0; middle < size; middle++) {
          if (current[from][middle] && current[middle][to]) {
            via = middle;
            break;
          }
        }
        if (via < 0) throw new Error("Composed edge has no witness");
        newEdges.push({ from, to, kind: "derived", round, via });
      }
    }
    if (newEdges.length) {
      for (const edge of newEdges) {
        edges = [...edges, edge];
        current[edge.from][edge.to] = 1;
      }
    }
    const fixed = newEdges.length === 0;
    steps.push({
      round,
      matrix: cloneMatrix(current),
      originalMatrix,
      edges: edges.map(cloneEdge),
      newEdges: newEdges.map(cloneEdge),
      fixed,
      idempotent: sameMatrix(transitiveClosureMatrix(current), current),
    });
    if (fixed) break;
  }

  const last = steps[steps.length - 1];
  if (!last.fixed) throw new Error("Closure trace did not reach a fixed point");
  return { preset, steps, closureMatrix: cloneMatrix(current) };
}

export function edgeText(edge: ClosureEdge, nodes: readonly string[]): string {
  return `(${nodes[edge.from]},${nodes[edge.to]})`;
}
