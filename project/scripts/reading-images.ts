import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { getAllBooks } from "../content";
import type { ReadingImages } from "../components/zoom-image";

const output = ".backend-build/reading-previews";
await mkdir(output, { recursive: true });
const pages: Record<string, ReadingImages> = {};
const references = new Map<string, ReadingImages[]>();
for (const book of getAllBooks()) {
  for (const chapter of book.chapters) {
    const page: ReadingImages = {};
    for (const version of [...Object.values(chapter.versions), chapter.translation]) {
      // C++ array indices such as dp[3] can occur inside image descriptions.
      for (const [, src] of version?.body.matchAll(/!\[(?:[^\]\n]|\](?!\())*\]\((\/(?:images|course-materials)\/[\w./-]+\.(?:png|jpe?g|webp|svg))(?=[ )])/gi) ?? []) {
        if (src.includes("..")) continue;
        pages[book.slug + "/" + chapter.slug] = page;
        if (!references.has(src)) references.set(src, []);
        references.get(src)!.push(page);
      }
    }
  }
}

const pending = references.entries();
async function prepare() {
  for (const [src, pages] of pending) {
    const bytes = await readFile("public" + src);
    const image = sharp(bytes);
    const { width, height, pages: frames, orientation, format } = await image.metadata();
    if ((orientation && orientation !== 1) || (frames && frames > 1)) continue;
    const candidates: string[] = [];
    if (format !== "svg" && bytes.length > 24000) {
      for (const size of [640, 1024]) {
        if (width <= size && (size > 640 || format === "webp")) continue;
        const preview = await image.clone().resize({ width: size, withoutEnlargement: true })
          .webp({ quality: 84, smartSubsample: true }).toBuffer();
        if (preview.length >= bytes.length * 0.88) continue;
        const name = createHash("sha256").update(preview).digest("hex").slice(0, 24) + ".webp";
        await writeFile(output + "/" + name, preview);
        candidates.push("/images/reading-previews/" + name + " " + Math.min(width, size) + "w");
      }
    }
    if (candidates.length && width > 640) candidates.push(src + " " + width + "w");
    for (const page of pages) page[src] = { width, height, srcSet: candidates.join(", ") || undefined };
  }
}
await Promise.all(Array.from({ length: 4 }, prepare));
await writeFile(".backend-build/reading-images.json", JSON.stringify(pages));
console.log("Prepared reading images:", references.size);
