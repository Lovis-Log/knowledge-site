import { build } from "esbuild";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pickVersion } from "../lib/language";
import { execFileSync } from "node:child_process";
import { exportContent } from "./export-content";
import { bookTitle } from "../lib/book-titles";
import { preloadChapterFonts } from "./chapter-fonts";
import type { ReadingImages } from "../components/zoom-image";
import { PREVIEW_FILE_PATTERN, PREVIEW_MANIFEST_PATH, PREVIEW_OUTPUT_DIR, PREVIEW_URL_PREFIX } from "./reading-images-cache";

const { version, books, entriesCount } = await exportContent();
const previews = await readFile(PREVIEW_MANIFEST_PATH, "utf8");
const pages = JSON.parse(previews) as Record<string, ReadingImages>;
const names = new Set<string>();
for (const page of Object.values(pages)) {
  for (const { srcSet } of Object.values(page)) {
    for (const candidate of srcSet?.split(",") ?? []) {
      const [url] = candidate.trim().split(/\s+/);
      if (!url.startsWith(PREVIEW_URL_PREFIX)) continue; // Original image candidate.
      const name = url.slice(PREVIEW_URL_PREFIX.length);
      if (!PREVIEW_FILE_PATTERN.test(name)) throw new Error("Invalid reading preview path");
      names.add(name);
    }
  }
}
await mkdir("out/images/reading-previews", { recursive: true });
await Promise.all([...names].map(name =>
  copyFile(join(PREVIEW_OUTPUT_DIR, name), "out/images/reading-previews/" + name)));
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const titles: Record<string, { zh: string; en: string }> = {};
// Next's segment-prefetch URLs flatten segment paths with dots, while the
// static exporter writes those segments into nested __next.* directories.
const rscPaths: Record<string, string> = {};
async function collectRscPaths(directory: string, relative = "") {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      await collectRscPaths(join(directory, entry.name), file);
    } else if (file.endsWith(".txt")) {
      const parts = file.split("/");
      const start = parts.findIndex((part) => part.startsWith("__next."));
      if (start >= 0 && start < parts.length - 1) {
        const alias = [...parts.slice(0, start), parts.slice(start).join(".")].join("/");
        rscPaths[`/${alias}`] = `/${file}`;
      }
    }
  }
}
await collectRscPaths("out");
const mediaFiles = (await readdir("out/_next/static/media")).sort();
const chapterBuckets: Record<string, string> = {};
for (const book of books) {
  const href = `/books/${book.slug}/`;
  titles[href] = bookTitle(book);
  for (const chapter of book.chapters) {
    chapterBuckets[`${book.slug}/${chapter.slug}`] = `${book.slug}:${chapter.group ?? "default"}`;
    const zh = pickVersion(chapter.versions).title;
    titles[href + chapter.slug + "/"] = { zh, en: chapter.versions.en?.title ?? chapter.translation?.title ?? zh };
    const file = join("out", "books", book.slug, chapter.slug, "index.html");
    const html = await readFile(file, "utf8");
    const preloaded = preloadChapterFonts(html, mediaFiles);
    if (html !== preloaded) await writeFile(file, preloaded);
  }
}
// Keep older saved favorites readable after the two books were merged.
for (const [href, title] of Object.entries(titles)) {
  if (href.startsWith('/books/agent-engineering/'))
    titles[href.replace('/books/agent-engineering/', '/books/image-generation-workflows/')] = title;
}
await build({
  define: { FAVORITE_TITLES: JSON.stringify(titles), READING_CHAPTER_BUCKETS: JSON.stringify(chapterBuckets), RSC_PATHS: JSON.stringify(rscPaths), CONTENT_VERSION: JSON.stringify(version), EXPECTED_CONTENT_ENTRIES: JSON.stringify(entriesCount), RELEASE_COMMIT: JSON.stringify(commit) },
  entryPoints: ["backend/index.ts"],
  outfile: "out/_worker.js",
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  external: ["node:*", "cloudflare:*"],
  minify: true,
});
// Every request enters the Worker; attachments must never bypass access checks.
await writeFile(
  "out/_routes.json",
  JSON.stringify({ version: 1, include: ["/*"], exclude: [] }),
);
await writeFile(
  "out/_headers",
  "/_next/static/*\n  X-Content-Type-Options: nosniff\n  Cache-Control: public, max-age=31536000, immutable\n",
);
console.log("Pages Worker built; all routes pass through the Worker.");
