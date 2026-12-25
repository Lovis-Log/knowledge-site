import type { Chapter } from "../content/types";

export const STUDY_BOOKS = [
  "campus-mathematical-analysis",
  "campus-linear-algebra-analytic-geometry",
  "campus-basic-physics",
  "campus-discrete-mathematics",
  "campus-cpp-programming",
] as const;

const courses = new Set<string>(STUDY_BOOKS);
export function supportsStudyBlocks(slug: string) {
  return courses.has(slug);
}

export function readPrereqs(value: unknown, source: string): Chapter["prereqs"] {
  if (value == null) return;
  if (!Array.isArray(value)) throw new Error(`Invalid prereqs in ${source}`);
  const seen = new Set<string>();
  return value.map(item => {
    const { target, label } = item ?? {};
    if (typeof target !== "string" || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(target) ||
        typeof label !== "string" || !label.trim() || seen.has(target)) {
      throw new Error(`Invalid or duplicate prerequisite in ${source}: ${target}`);
    }
    seen.add(target);
    return { target, label: label.trim() };
  });
}

export function validatePrereqs(edges: ReadonlyMap<string, readonly string[]>) {
  const done = new Set<string>();
  const visiting = new Set<string>();
  function visit(source: string) {
    if (done.has(source)) return;
    if (visiting.has(source)) throw new Error(`Circular prerequisite: ${source}`);
    visiting.add(source);
    for (const target of edges.get(source) ?? []) {
      if (!edges.has(target)) throw new Error(`Invalid prerequisite: ${source} → ${target}`);
      visit(target);
    }
    visiting.delete(source);
    done.add(source);
  }
  for (const source of edges.keys()) visit(source);
}

export function parseScene(text: string) {
  const fields = new Map<string, string>();
  for (const line of text.trim().split(/\r?\n/)) {
    const match = /^(scene|fallback):\s*(.+)$/.exec(line.trim());
    if (!match || fields.has(match[1])) return;
    fields.set(match[1], match[2].trim());
  }
  const scene = fields.get("scene");
  const fallback = fields.get("fallback");
  if (!scene || !/^[a-z][a-z0-9-]*$/.test(scene)) return;
  if (fallback && (!/^\/(?:images|course-materials)\/[\w./-]+\.(svg|png|webp|jpe?g)$/i.test(fallback) || fallback.includes(".."))) return;
  return { scene, fallback };
}
