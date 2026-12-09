import { PROGRESS_STORAGE_KEY, LAST_READ_STORAGE_KEY } from "@/lib/language";
import { chapterTarget } from "@/lib/chapter-moves";

export interface LastRead {
  book: string;
  chapter: string;
  updatedAt: string;
}

type ProgressMap = Record<string, number>;

function canonicalProgressKey(key: string) {
  const [book, ...rest] = key
    .replace(/^image-generation-workflows\//, "agent-engineering/")
    .split("/");
  const target = chapterTarget(book, rest.join("/"));
  return target.book + "/" + target.chapter;
}

export function readProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const map: ProgressMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "number" && Number.isFinite(value)) {
        const canonical = canonicalProgressKey(key);
        map[canonical] = Math.max(map[canonical] ?? 0, Math.min(100, Math.max(0, value)));
      }
    }
    return map;
  } catch {
    return {};
  }
}

export function readLastRead(): LastRead | null {
  try {
    const raw = localStorage.getItem(LAST_READ_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastRead>;
    if (typeof parsed.book !== "string" || typeof parsed.chapter !== "string") return null;
    const target = chapterTarget(
      parsed.book === 'image-generation-workflows' ? 'agent-engineering' : parsed.book,
      parsed.chapter,
    );
    return {
      book: target.book,
      chapter: target.chapter,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return null;
  }
}
