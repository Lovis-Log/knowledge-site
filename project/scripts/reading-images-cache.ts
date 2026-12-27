import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, rename, rm, rmdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import type { ReadingImages } from "../components/zoom-image";

export const PREVIEW_OUTPUT_DIR = ".backend-build/reading-previews";
export const PREVIEW_INDEX_PATH = ".backend-build/reading-previews-cache.json";
export const PREVIEW_MANIFEST_PATH = ".backend-build/reading-images.json";
export const PREVIEW_URL_PREFIX = "/images/reading-previews/";
export const PREVIEW_CONCURRENCY = 4;
export const PREVIEW_INDEX_VERSION = 1;
export const PREVIEW_FILE_PATTERN = /^[a-f0-9]{24}\.webp$/;
const HASH_PATTERN = /^[a-f0-9]{64}$/;

export type PreviewRules = {
  ruleVersion: number;
  sizes: readonly number[];
  minSourceBytes: number;
  maxBytesRatio: number;
  webp: { quality: number; smartSubsample: boolean };
  withoutEnlargement: boolean;
};

// Bump ruleVersion whenever eligibility, preview naming or srcSet formatting rules change.
export const DEFAULT_PREVIEW_RULES: PreviewRules = {
  ruleVersion: 1,
  sizes: [640, 1024],
  minSourceBytes: 24000,
  maxBytesRatio: 0.88,
  webp: { quality: 84, smartSubsample: true },
  withoutEnlargement: true,
};

export type PreviewCacheEntry = {
  source: string;
  recipe: string;
  width: number;
  height: number;
  format: string;
  orientation: number | null;
  frames: number | null;
  previews: Record<string, { name: string } | null>;
};

type PreviewMetadata = {
  width: number;
  height: number;
  format: string;
  orientation?: number;
  pages?: number;
};

export type SharpImage = {
  metadata(): Promise<PreviewMetadata>;
  clone(): SharpImage;
  resize(options: { width: number; withoutEnlargement: boolean }): SharpImage;
  webp(options: { quality: number; smartSubsample: boolean }): SharpImage;
  toBuffer(): Promise<Buffer>;
};

export type SharpFactory = (input: Buffer) => SharpImage;

export type PrepareReadingImagesOptions = {
  pages: Record<string, ReadingImages>;
  references: Map<string, ReadingImages[]>;
  sharp: SharpFactory;
  versions: Record<string, string | undefined>;
  rules?: PreviewRules;
  readSource?: (src: string) => Promise<Buffer>;
  outputDir?: string;
  indexPath?: string;
  manifestPath?: string;
};

export type PrepareReadingImagesStats = {
  sources: number;
  reused: number;
  encoded: number;
  rejectedCached: number;
  skippedMetadata: number;
};

function sha256(data: string | Buffer) {
  return createHash("sha256").update(data).digest("hex");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableInteger(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isSafeInteger(value));
}

export function previewName(bytes: Buffer) {
  return sha256(bytes).slice(0, 24) + ".webp";
}

/** Fingerprint every input that can change encoded preview bytes or their srcSet rules. */
export function previewRecipe(
  versions: Record<string, string | undefined>,
  rules: PreviewRules = DEFAULT_PREVIEW_RULES,
) {
  const dependencyVersions = Object.entries(versions)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  return sha256(JSON.stringify({
    ruleVersion: rules.ruleVersion,
    sizes: rules.sizes,
    minSourceBytes: rules.minSourceBytes,
    maxBytesRatio: rules.maxBytesRatio,
    withoutEnlargement: rules.withoutEnlargement,
    webp: { quality: rules.webp.quality, smartSubsample: rules.webp.smartSubsample },
    eligibility: "format!=svg;generate=size:!(width<=size&&(size>sizes[0]||format=='webp'));fallback=width>sizes[0]",
    previewName: "sha256(bytes)[0..24].webp",
    urlPrefix: PREVIEW_URL_PREFIX,
    versions: dependencyVersions,
  }));
}

export function previewCacheKey(recipe: string, sourceHash: string) {
  return sha256(`${recipe}\0${sourceHash}`);
}

function parsePreviewCacheEntry(
  key: string,
  value: unknown,
  recipe: string,
  allowedSizes: Set<string>,
): PreviewCacheEntry | null {
  if (!HASH_PATTERN.test(key) || !isRecord(value)) return null;
  const { source, recipe: entryRecipe, width, height, format, orientation, frames, previews } = value;
  if (typeof source !== "string" || !HASH_PATTERN.test(source)) return null;
  if (entryRecipe !== recipe || previewCacheKey(recipe, source) !== key) return null;
  if (typeof width !== "number" || !Number.isSafeInteger(width) || width <= 0) return null;
  if (typeof height !== "number" || !Number.isSafeInteger(height) || height <= 0) return null;
  if (typeof format !== "string" || !format) return null;
  if (!isNullableInteger(orientation) || !isNullableInteger(frames)) return null;
  if (!isRecord(previews)) return null;
  const cleanPreviews: Record<string, { name: string } | null> = {};
  for (const [size, slot] of Object.entries(previews)) {
    if (!allowedSizes.has(size)) return null;
    if (slot === null) {
      cleanPreviews[size] = null;
      continue;
    }
    if (!isRecord(slot) || typeof slot.name !== "string" || !PREVIEW_FILE_PATTERN.test(slot.name)) return null;
    cleanPreviews[size] = { name: slot.name };
  }
  return { source, recipe, width, height, format, orientation, frames, previews: cleanPreviews };
}

/** Parse defensively: any malformed entry is treated as a miss, never as a path to trust. */
export function parsePreviewIndex(
  text: string | null | undefined,
  recipe: string,
  rules: PreviewRules = DEFAULT_PREVIEW_RULES,
): Map<string, PreviewCacheEntry> {
  const entries = new Map<string, PreviewCacheEntry>();
  if (!text) return entries;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return entries;
  }
  if (!isRecord(parsed) || parsed.version !== PREVIEW_INDEX_VERSION || !isRecord(parsed.entries)) return entries;
  const allowedSizes = new Set(rules.sizes.map(String));
  for (const [key, value] of Object.entries(parsed.entries)) {
    const entry = parsePreviewCacheEntry(key, value, recipe, allowedSizes);
    if (entry) entries.set(key, entry);
  }
  return entries;
}

export function serializePreviewIndex(entries: ReadonlyMap<string, PreviewCacheEntry>) {
  const record: Record<string, PreviewCacheEntry> = {};
  const sorted = [...entries.entries()].sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  for (const [key, entry] of sorted) {
    const previews: Record<string, { name: string } | null> = {};
    for (const size of Object.keys(entry.previews).sort((left, right) => Number(left) - Number(right))) {
      previews[size] = entry.previews[size];
    }
    record[key] = {
      source: entry.source,
      recipe: entry.recipe,
      width: entry.width,
      height: entry.height,
      format: entry.format,
      orientation: entry.orientation,
      frames: entry.frames,
      previews,
    };
  }
  return JSON.stringify({ version: PREVIEW_INDEX_VERSION, entries: record });
}

function previewFilePath(outputDir: string, name: string) {
  if (!PREVIEW_FILE_PATTERN.test(name)) return null;
  const directory = resolve(outputDir);
  const path = resolve(directory, name);
  return dirname(path) === directory ? path : null;
}

async function readValidPreview(outputDir: string, name: string) {
  const path = previewFilePath(outputDir, name);
  if (!path) return null;
  let stat;
  try {
    stat = await lstat(path);
  } catch {
    return null;
  }
  if (!stat.isFile() || stat.isSymbolicLink()) return null;
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch {
    return null;
  }
  return previewName(bytes) === name ? bytes : null;
}

/** Write through a fresh sibling file so a stale symlink or partial file is never trusted. */
async function writeFileAtomic(path: string, data: string | Buffer) {
  const directory = dirname(resolve(path));
  const target = join(directory, basename(path));
  await mkdir(directory, { recursive: true });
  const temporary = join(directory, `.${basename(path)}.${process.pid}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, data);
    const existing = await lstat(target).catch(() => null);
    if (existing?.isDirectory()) await rmdir(target); // Never remove an unexpected non-empty directory.
    else if (existing?.isSymbolicLink()) await rm(target);
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

function entryMatches(
  entry: PreviewCacheEntry,
  sourceHash: string,
  recipe: string,
  live: Pick<PreviewCacheEntry, "width" | "height" | "format" | "orientation" | "frames">,
) {
  return entry.source === sourceHash && entry.recipe === recipe
    && entry.width === live.width && entry.height === live.height && entry.format === live.format
    && entry.orientation === live.orientation && entry.frames === live.frames;
}

export async function prepareReadingImages({
  pages,
  references,
  sharp,
  versions,
  rules = DEFAULT_PREVIEW_RULES,
  readSource = (src) => readFile("public" + src),
  outputDir = PREVIEW_OUTPUT_DIR,
  indexPath = PREVIEW_INDEX_PATH,
  manifestPath = PREVIEW_MANIFEST_PATH,
}: PrepareReadingImagesOptions): Promise<PrepareReadingImagesStats> {
  await mkdir(outputDir, { recursive: true });
  const recipe = previewRecipe(versions, rules);
  const indexText = await readFile(indexPath, "utf8").catch(() => null);
  const entries = parsePreviewIndex(indexText, recipe, rules);
  const stats: PrepareReadingImagesStats = { sources: references.size, reused: 0, encoded: 0, rejectedCached: 0, skippedMetadata: 0 };
  const pending = references.entries();

  async function prepare() {
    for (const [src, sourcePages] of pending) {
      const bytes = await readSource(src);
      const image = sharp(bytes);
      const { width, height, pages: frames, orientation, format } = await image.metadata();
      if ((orientation && orientation !== 1) || (frames && frames > 1)) {
        stats.skippedMetadata++;
        continue;
      }
      const sourceHash = sha256(bytes);
      const key = previewCacheKey(recipe, sourceHash);
      const live = { width, height, format, orientation: orientation ?? null, frames: frames ?? null };
      const loaded = entries.get(key);
      const cached = loaded && entryMatches(loaded, sourceHash, recipe, live) ? loaded : null;
      const candidates: string[] = [];
      const eligible = format !== "svg" && bytes.length > rules.minSourceBytes
        ? rules.sizes.filter((size) => !(width <= size && (size > rules.sizes[0] || format === "webp")))
        : [];
      if (eligible.length) {
        const previews: Record<string, { name: string } | null> = {};
        for (const size of eligible) {
          const slot = String(size);
          const cachedSlot = cached?.previews[slot];
          if (cachedSlot === null) {
            previews[slot] = null;
            stats.rejectedCached++;
            continue;
          }
          let name: string | null = null;
          if (cachedSlot) {
            const preview = await readValidPreview(outputDir, cachedSlot.name);
            if (preview && preview.length < bytes.length * rules.maxBytesRatio) {
              name = cachedSlot.name;
              stats.reused++;
            }
          }
          if (!name) {
            stats.encoded++;
            const preview = await image.clone().resize({ width: size, withoutEnlargement: rules.withoutEnlargement })
              .webp({ quality: rules.webp.quality, smartSubsample: rules.webp.smartSubsample }).toBuffer();
            if (preview.length >= bytes.length * rules.maxBytesRatio) {
              previews[slot] = null;
              continue;
            }
            name = previewName(preview);
            const path = previewFilePath(outputDir, name);
            if (!path) throw new Error("Invalid reading preview name");
            await writeFileAtomic(path, preview);
          }
          previews[slot] = { name };
          candidates.push(PREVIEW_URL_PREFIX + name + " " + Math.min(width, size) + "w");
        }
        entries.set(key, { source: sourceHash, recipe, ...live, previews });
      }
      if (candidates.length && width > rules.sizes[0]) candidates.push(src + " " + width + "w");
      for (const page of sourcePages) page[src] = { width, height, srcSet: candidates.join(", ") || undefined };
    }
  }

  await Promise.all(Array.from({ length: PREVIEW_CONCURRENCY }, prepare));
  await writeFileAtomic(manifestPath, JSON.stringify(pages));
  await writeFileAtomic(indexPath, serializePreviewIndex(entries));
  return stats;
}
