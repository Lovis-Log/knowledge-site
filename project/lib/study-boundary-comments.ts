import type { Root, RootContent } from "hast";

// Keep the signal off the serialized tree. A card boundary also ends any
// open fold. An implicit example solution must respect either boundary.
const boundaries = new WeakMap<object, "fold" | "card">();

export function studyBoundaryBefore(node: RootContent) {
  return boundaries.get(node);
}

export function consumeStudyBoundaries(tree: Root) {
  if (!tree.children.some(node => node.type === "raw")) return;
  const out: RootContent[] = [];
  let pending: "fold" | "card" | undefined;
  for (const node of tree.children) {
    const match = node.type === "raw" && /^\s*<!--\s*(fold|card):end\s*-->\s*$/.exec(node.value);
    if (match) {
      if (pending !== "card") pending = match[1] === "card" ? "card" : "fold";
      continue;
    }
    if (pending) {
      // remark-rehype inserts one separator on EACH side of a block comment.
      // Keep the one before it, unless the marker is at a document edge.
      if (node.type === "text" && node.value === "\n") continue;
      boundaries.set(node, pending);
      pending = undefined;
    }
    out.push(node);
  }
  const last = out.at(-1);
  if (pending && last?.type === "text" && last.value === "\n") out.pop();
  tree.children = out;
}
