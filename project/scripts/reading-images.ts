import { readingImageSources } from "./reading-image-sources";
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
      for (const src of readingImageSources(version?.body ?? "")) {
        pages[book.slug + "/" + chapter.slug] = page;
        if (!references.has(src)) references.set(src, []);
        references.get(src)!.push(page);
      }
    }
  }
}

const stats = await prepareReadingImages({ pages, references, sharp, versions: sharp.versions });
console.log("Prepared reading images:", references.size, { reused: stats.reused, encoded: stats.encoded });
