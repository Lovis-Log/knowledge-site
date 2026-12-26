import type { Chapter } from "../content/types";

export type StudyBlockProfile =
  | "campus-stem"
  | "pro-stem"
  | "ai-engineering"
  | "english-news"
  | "curated-notes";

export const CAMPUS_STUDY_BOOKS = [
  "campus-mathematical-analysis",
  "campus-linear-algebra-analytic-geometry",
  "campus-basic-physics",
  "campus-discrete-mathematics",
  "campus-cpp-programming",
] as const;

export const PRO_COURSE_STUDY_BOOKS = [
  "3b1b-differential-equations",
  "3b1b-essence-of-calculus",
  "3b1b-essence-of-linear-algebra",
  "mit-discrete-applied-mathematics",
  "mit-game-theory",
  "mit-linear-algebra",
  "mit-real-analysis",
  "cmu-ai-agents",
  "cs50-python",
  "python-for-ai",
  "python-math-modeling",
] as const;

export const AI_ERA_STUDY_BOOKS = [
  "agent-engineering",
  "llm-principles",
  "vibe-coding",
] as const;

export const ENGLISH_NEWS_STUDY_BOOKS = [
  "english-news-reading",
] as const;

export const CURATED_NOTE_STUDY_BOOKS = [
  "personal-selection",
  "society-and-reasoning",
  "finance-and-business",
] as const;

export const STUDY_BOOKS = [
  ...CAMPUS_STUDY_BOOKS,
  ...PRO_COURSE_STUDY_BOOKS,
  ...AI_ERA_STUDY_BOOKS,
  ...ENGLISH_NEWS_STUDY_BOOKS,
  ...CURATED_NOTE_STUDY_BOOKS,
] as const;

const PROFILE_BY_BOOK = new Map<string, StudyBlockProfile>([
  ...CAMPUS_STUDY_BOOKS.map((slug): [string, StudyBlockProfile] => [slug, "campus-stem"]),
  ...PRO_COURSE_STUDY_BOOKS.map((slug): [string, StudyBlockProfile] => [slug, "pro-stem"]),
  ...AI_ERA_STUDY_BOOKS.map((slug): [string, StudyBlockProfile] => [slug, "ai-engineering"]),
  ...ENGLISH_NEWS_STUDY_BOOKS.map((slug): [string, StudyBlockProfile] => [slug, "english-news"]),
  ...CURATED_NOTE_STUDY_BOOKS.map((slug): [string, StudyBlockProfile] => [slug, "curated-notes"]),
]);

export function studyBlockProfile(
  slug: string,
  options?: { isOriginal?: boolean },
): StudyBlockProfile | null {
  if (options?.isOriginal) return null;
  return PROFILE_BY_BOOK.get(slug) ?? null;
}

export function supportsStudyBlocks(slug: string) {
  return PROFILE_BY_BOOK.has(slug);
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
