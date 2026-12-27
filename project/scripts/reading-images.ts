import sharp from "sharp";
import { getAllBooks } from "../content";
import type { ReadingImages } from "../components/zoom-image";
import { prepareReadingImages } from "./reading-images-cache";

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

const stats = await prepareReadingImages({ pages, references, sharp, versions: sharp.versions });
console.log("Prepared reading images:", references.size, { reused: stats.reused, encoded: stats.encoded });
