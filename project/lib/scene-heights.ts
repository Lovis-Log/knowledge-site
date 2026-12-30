// Minimum grid heights from the production reader in both UI languages.
// Width bands: <310, <400, <560, tablet, broad column. Let zoomed text grow.
export const sceneHeights: Record<string, readonly number[]> = {
  "agent-loop-budget": [1104, 1024, 944, 720, 752],
  "area-rate": [992, 864, 800, 752, 672],
  "array-offset": [752, 656, 608, 576, 576],
  "attention-weights": [928, 848, 800, 640, 560],
  "backward-choice": [752, 560, 560, 528, 576],
  "basis-coordinates": [1296, 1200, 1088, 1040, 800],
  "bisect-bracket": [1168, 1024, 816, 720, 736],
  "derivative-secant": [976, 880, 784, 768, 688],
  "dijkstra-step": [624, 576, 544, 512, 480],
  "dot-projection": [1408, 1264, 1248, 1088, 864],
  "epsilon-delta": [976, 880, 800, 720, 624],
  "epsilon-n-compare": [864, 800, 736, 560, 608],
  "euler-handshake": [848, 736, 640, 608, 528],
  "fit-vs-interpolate": [1248, 1216, 1200, 1120, 624],
  "fourier-epicycles": [880, 736, 720, 608, 624],
  "gradient-descent": [896, 768, 752, 640, 592],
  "heat-stencil": [752, 688, 624, 544, 576],
  "huffman-tree-builder": [1120, 992, 848, 720, 688],
  "least-squares": [1296, 1280, 1248, 1136, 672],
  "linear-transform": [704, 688, 624, 592, 512],
  "linked-list-insert": [592, 544, 512, 464, 432],
  "logic-counterexample": [1248, 1120, 944, 960, 880],
  "loop-control": [688, 608, 608, 576, 592],
  "lp-support": [1200, 1104, 1088, 1072, 640],
  "max-flow-augment": [832, 752, 704, 656, 560],
  "mean-value": [944, 816, 768, 672, 656],
  "merge-windows": [992, 848, 784, 736, 752],
  "monte-carlo-pi": [1216, 1088, 992, 672, 688],
  "motion-trace": [736, 752, 704, 528, 528],
  "nash-payoff-matrix": [1040, 976, 864, 768, 736],
  "newton-steps": [960, 832, 736, 672, 608],
  "ode-phase-field": [816, 736, 688, 656, 560],
  "polarizer-angle": [896, 800, 752, 608, 496],
  "quadratic-principal-axes": [800, 736, 656, 608, 528],
  "quadric-slices": [1504, 1424, 1424, 864, 816],
  "recursion-stack": [704, 704, 624, 496, 464],
  "relation-closure": [1312, 1264, 1200, 1312, 864],
  "riemann-sum-integral": [784, 752, 672, 592, 544],
  "row-reduction": [1424, 1232, 1056, 864, 704],
  "shm-phasor": [720, 720, 656, 512, 480],
  "slit-width": [1008, 912, 896, 768, 624],
  "standing-wave": [608, 560, 528, 512, 464],
  "svd-geometry": [928, 864, 784, 656, 640],
  "taylor-approx": [592, 576, 544, 528, 528],
  "work-area": [784, 800, 720, 512, 544],
  "young-interference": [928, 896, 848, 656, 576],
};

// These reused lessons add a constraint table, a residual check or a
// change-of-basis identity. Their narrow controls wrap to more rows.
export function exampleHeight(scene: string, book: string) {
  const base = sceneHeights[scene];
  if (book === "3b1b-essence-of-linear-algebra" && scene === "basis-coordinates") {
    return [1392, 1296, 1168, 1040, 896];
  }
  if (!book.startsWith("mit-") || !base) return base;
  switch (scene) {
    case "lp-support": return [1280, 1216, ...base.slice(2)];
    case "least-squares": return [1424, 1344, ...base.slice(2)];
    case "basis-coordinates": return [1440, 1344, 1216, 1040, 912];
    default: return base;
  }
}
