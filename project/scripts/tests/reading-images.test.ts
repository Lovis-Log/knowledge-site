import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import sharp from "sharp";
import type { ReadingImages } from "../../components/zoom-image";
import {
  DEFAULT_PREVIEW_RULES,
  PREVIEW_CONCURRENCY,
  PREVIEW_FILE_PATTERN,
  PREVIEW_INDEX_PATH,
  PREVIEW_MANIFEST_PATH,
  PREVIEW_OUTPUT_DIR,
  PREVIEW_URL_PREFIX,
  parsePreviewIndex,
  prepareReadingImages,
  previewCacheKey,
  previewName,
  previewRecipe,
  serializePreviewIndex,
  type PreviewCacheEntry,
  type PreviewRules,
  type SharpFactory,
  type SharpImage,
} from "../reading-images-cache";

type Harness = {
  dir: string;
  outputDir: string;
  indexPath: string;
  manifestPath: string;
};

type FakeSource = {
  width: number;
  height: number;
  format: string;
  orientation?: number;
  pages?: number;
  preview?: (size: number, input: Buffer) => Buffer;
};

type FakeLog = {
  encodes: {
    source: string;
    size: number;
    resize: { width: number; withoutEnlargement: boolean } | null;
    webp: { quality: number; smartSubsample: boolean } | null;
  }[];
  metadataCalls: number;
  active: number;
  peakActive: number;
};

const VERSIONS = { sharp: "0.35.5", vips: "8.18.7", webp: "1.6.0" };

function newLog(): FakeLog {
  return { encodes: [], metadataCalls: 0, active: 0, peakActive: 0 };
}

async function createHarness(t: TestContext): Promise<Harness> {
  const dir = await mkdtemp(join(tmpdir(), "lovismind-reading-images-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return {
    dir,
    outputDir: join(dir, "reading-previews"),
    indexPath: join(dir, "reading-previews-cache.json"),
    manifestPath: join(dir, "reading-images.json"),
  };
}

function sourceBytes(src: string, length = 30000, marker = "x") {
  const prefix = `${src}:${marker}:`;
  return Buffer.from(prefix + "x".repeat(Math.max(0, length - prefix.length)));
}

function defaultPreview(input: Buffer, size: number) {
  return Buffer.from("webp-preview:" + size + ":" + input.subarray(0, 64).toString("utf8"));
}

function previewUrl(input: Buffer, size: number, width: number) {
  return `${PREVIEW_URL_PREFIX}${previewName(defaultPreview(input, size))} ${Math.min(width, size)}w`;
}

function fakeSharpFactory(specs: Record<string, FakeSource>, log: FakeLog): SharpFactory {
  const create = (input: Buffer): SharpImage => {
    const key = input.toString("utf8").split(":")[0];
    const spec = specs[key];
    if (!spec) throw new Error(`Unexpected fake source: ${key}`);
    const state: {
      size: number | null;
      resize: { width: number; withoutEnlargement: boolean } | null;
      webp: { quality: number; smartSubsample: boolean } | null;
    } = { size: null, resize: null, webp: null };
    const image: SharpImage = {
      async metadata() {
        log.metadataCalls++;
        log.active++;
        log.peakActive = Math.max(log.peakActive, log.active);
        try {
          await new Promise((resolve) => setTimeout(resolve, 2));
          return {
            width: spec.width,
            height: spec.height,
            format: spec.format,
            orientation: spec.orientation,
            pages: spec.pages,
          };
        } finally {
          log.active--;
        }
      },
      clone() {
        return create(input);
      },
      resize(options) {
        state.resize = options;
        state.size = options.width;
        return image;
      },
      webp(options) {
        state.webp = options;
        return image;
      },
      async toBuffer() {
        if (state.size === null) throw new Error("Fake encoder called without resize size");
        log.encodes.push({ source: key, size: state.size, resize: state.resize, webp: state.webp });
        return spec.preview ? spec.preview(state.size, input) : defaultPreview(input, state.size);
      },
    };
    return image;
  };
  return create;
}

function pagesFor(pageSources: Record<string, string[]>) {
  const pages: Record<string, ReadingImages> = {};
  const references = new Map<string, ReadingImages[]>();
  for (const [pageKey, sources] of Object.entries(pageSources)) {
    const page: ReadingImages = {};
    pages[pageKey] = page;
    for (const src of sources) {
      if (!references.has(src)) references.set(src, []);
      references.get(src)!.push(page);
    }
  }
  return { pages, references };
}

async function runFake(
  harness: Harness,
  pageSources: Record<string, string[]>,
  specs: Record<string, FakeSource>,
  options: {
    log?: FakeLog;
    versions?: Record<string, string>;
    rules?: PreviewRules;
    readSource?: (src: string) => Promise<Buffer>;
  } = {},
) {
  const log = options.log ?? newLog();
  const { pages, references } = pagesFor(pageSources);
  const stats = await prepareReadingImages({
    pages,
    references,
    sharp: fakeSharpFactory(specs, log),
    versions: options.versions ?? VERSIONS,
    rules: options.rules,
    readSource: options.readSource ?? (async (src) => sourceBytes(src)),
    outputDir: harness.outputDir,
    indexPath: harness.indexPath,
    manifestPath: harness.manifestPath,
  });
  return { log, stats, pages };
}

async function readManifest(harness: Harness): Promise<Record<string, ReadingImages>> {
  return JSON.parse(await readFile(harness.manifestPath, "utf8"));
}

async function readPreviewFiles(harness: Harness) {
  const names = (await readdir(harness.outputDir)).sort();
  return new Map(await Promise.all(names.map(async (name) => [name, await readFile(join(harness.outputDir, name))] as const)));
}

test("preview cache lives in backend-build and fingerprints parameters, rules and Sharp dependencies", () => {
  assert.equal(PREVIEW_OUTPUT_DIR, ".backend-build/reading-previews");
  assert.equal(PREVIEW_INDEX_PATH, ".backend-build/reading-previews-cache.json");
  assert.equal(PREVIEW_MANIFEST_PATH, ".backend-build/reading-images.json");
  assert.equal(PREVIEW_URL_PREFIX, "/images/reading-previews/");
  assert.equal(PREVIEW_CONCURRENCY, 4);
  const base = previewRecipe({ sharp: "0.35.5", vips: "8.18.7" });
  assert.match(base, /^[a-f0-9]{64}$/);
  assert.equal(base, previewRecipe({ vips: "8.18.7", sharp: "0.35.5", aom: undefined }));
  assert.notEqual(base, previewRecipe({ sharp: "0.35.6", vips: "8.18.7" }));
  assert.notEqual(base, previewRecipe({ sharp: "0.35.5", vips: "8.18.8" }));
  const changed: PreviewRules[] = [
    { ...DEFAULT_PREVIEW_RULES, ruleVersion: 2 },
    { ...DEFAULT_PREVIEW_RULES, sizes: [640, 960] },
    { ...DEFAULT_PREVIEW_RULES, minSourceBytes: 24001 },
    { ...DEFAULT_PREVIEW_RULES, maxBytesRatio: 0.89 },
    { ...DEFAULT_PREVIEW_RULES, withoutEnlargement: false },
    { ...DEFAULT_PREVIEW_RULES, webp: { quality: 83, smartSubsample: true } },
    { ...DEFAULT_PREVIEW_RULES, webp: { quality: 84, smartSubsample: false } },
  ];
  for (const rules of changed) assert.notEqual(base, previewRecipe({ sharp: "0.35.5", vips: "8.18.7" }, rules));
  assert.notEqual(previewCacheKey(base, "a".repeat(64)), previewCacheKey(base, "b".repeat(64)));
});

test("warm runs reuse verified previews without changing srcSet or preview bytes", async (t) => {
  const harness = await createHarness(t);
  const wide = "/images/wide.png";
  const photo = "/images/photo.webp";
  const small = "/images/small.png";
  const specs: Record<string, FakeSource> = {
    [wide]: { width: 1200, height: 800, format: "png" },
    [photo]: { width: 900, height: 600, format: "webp" },
    [small]: { width: 500, height: 300, format: "png" },
  };
  const pageSources = { "book/chapter": [wide, photo, small] };
  const wideBytes = sourceBytes(wide);
  const photoBytes = sourceBytes(photo);
  const smallBytes = sourceBytes(small);
  const expected = {
    "book/chapter": {
      [wide]: {
        width: 1200,
        height: 800,
        srcSet: `${previewUrl(wideBytes, 640, 1200)}, ${previewUrl(wideBytes, 1024, 1200)}, ${wide} 1200w`,
      },
      [photo]: {
        width: 900,
        height: 600,
        srcSet: `${previewUrl(photoBytes, 640, 900)}, ${photo} 900w`,
      },
      [small]: {
        width: 500,
        height: 300,
        srcSet: previewUrl(smallBytes, 640, 500),
      },
    },
  };

  const cold = await runFake(harness, pageSources, specs);
  assert.deepEqual(cold.stats, { sources: 3, reused: 0, encoded: 4, rejectedCached: 0, skippedMetadata: 0 });
  assert.equal(cold.log.metadataCalls, 3);
  assert.equal(cold.log.encodes.length, 4);
  assert.deepEqual(cold.log.encodes.filter((item) => item.source === wide).map((item) => item.size), [640, 1024]);
  for (const encode of cold.log.encodes) {
    assert.deepEqual(encode.resize, { width: encode.size, withoutEnlargement: true });
    assert.deepEqual(encode.webp, { quality: 84, smartSubsample: true });
  }
  assert.deepEqual(await readManifest(harness), expected);
  assert.deepEqual(cold.pages, expected);

  const expectedNames = [
    [wideBytes, 640], [wideBytes, 1024], [photoBytes, 640], [smallBytes, 640],
  ].map(([bytes, size]) => previewName(defaultPreview(bytes as Buffer, size as number))).sort();
  const coldFiles = await readPreviewFiles(harness);
  assert.deepEqual([...coldFiles.keys()], expectedNames);
  for (const name of expectedNames) assert.match(name, PREVIEW_FILE_PATTERN);
  for (const [bytes, size] of [[wideBytes, 640], [wideBytes, 1024], [photoBytes, 640], [smallBytes, 640]] as const) {
    assert.deepEqual(coldFiles.get(previewName(defaultPreview(bytes, size))), defaultPreview(bytes, size));
  }

  const indexText = await readFile(harness.indexPath, "utf8");
  assert.doesNotMatch(indexText, /\/images\/|course-materials|webp-preview/);
  const parsedIndex = parsePreviewIndex(indexText, previewRecipe(VERSIONS));
  assert.equal(parsedIndex.size, 3);

  const warm = await runFake(harness, pageSources, specs);
  assert.deepEqual(warm.stats, { sources: 3, reused: 4, encoded: 0, rejectedCached: 0, skippedMetadata: 0 });
  assert.equal(warm.log.metadataCalls, 3);
  assert.equal(warm.log.encodes.length, 0);
  assert.deepEqual(await readManifest(harness), expected);
  assert.deepEqual(await readPreviewFiles(harness), coldFiles);
});

test("corrupt, missing or non-regular cached previews are rebuilt byte for byte", async (t) => {
  const harness = await createHarness(t);
  const src = "/images/wide.png";
  const specs: Record<string, FakeSource> = { [src]: { width: 1200, height: 800, format: "png" } };
  const pageSources = { "book/chapter": [src] };
  const bytes = sourceBytes(src);
  const expected640 = defaultPreview(bytes, 640);
  const expected1024 = defaultPreview(bytes, 1024);
  const name640 = previewName(expected640);
  const name1024 = previewName(expected1024);
  const path640 = join(harness.outputDir, name640);
  const path1024 = join(harness.outputDir, name1024);

  const cold = await runFake(harness, pageSources, specs);
  const coldManifest = await readManifest(harness);
  assert.equal(cold.stats.encoded, 2);

  await writeFile(path640, Buffer.alloc(expected640.length, 0));
  await rm(path1024);
  const damaged = await runFake(harness, pageSources, specs);
  assert.deepEqual(damaged.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
  assert.deepEqual(await readFile(path640), expected640);
  assert.deepEqual(await readFile(path1024), expected1024);

  await rm(path640);
  await mkdir(path640);
  const unrelated = join(path640, "keep.txt");
  await writeFile(unrelated, "keep");
  await assert.rejects(runFake(harness, pageSources, specs), /ENOTEMPTY|EEXIST|EPERM/);
  assert.equal(await readFile(unrelated, "utf8"), "keep");
  await rm(unrelated);
  const directory = await runFake(harness, pageSources, specs);
  assert.deepEqual(directory.stats, { sources: 1, reused: 1, encoded: 1, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
  assert.equal((await lstat(path640)).isFile(), true);
  assert.deepEqual(await readFile(path640), expected640);

  // A cached path that was replaced by a symlink must not be followed or trusted.
  const sentinel = join(harness.dir, "private-source.png");
  await writeFile(sentinel, "PRIVATE-SOURCE");
  await rm(path640);
  let symlinked = false;
  try {
    await symlink(sentinel, path640, "file");
    symlinked = true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "EPERM" && code !== "EACCES" && code !== "ENOSYS") throw error;
  }
  if (symlinked) {
    const linked = await runFake(harness, pageSources, specs);
    assert.deepEqual(linked.stats, { sources: 1, reused: 1, encoded: 1, rejectedCached: 0, skippedMetadata: 0 });
    assert.deepEqual(await readManifest(harness), coldManifest);
    assert.equal((await lstat(path640)).isFile(), true);
    assert.deepEqual(await readFile(path640), expected640);
    assert.equal(await readFile(sentinel, "utf8"), "PRIVATE-SOURCE");
  }

  const index = JSON.parse(await readFile(harness.indexPath, "utf8"));
  const [key] = Object.keys(index.entries);
  index.entries[key].width = 9999;
  await writeFile(harness.indexPath, JSON.stringify(index));
  const tamperedMetadata = await runFake(harness, pageSources, specs);
  assert.deepEqual(tamperedMetadata.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
  assert.equal(JSON.parse(await readFile(harness.indexPath, "utf8")).entries[key].width, 1200);

  const sentinelOutside = join(harness.dir, "outside.webp");
  await writeFile(sentinelOutside, "OUTSIDE");
  index.entries[key].previews = { "640": { name: "../outside.webp" }, "1024": null };
  await writeFile(harness.indexPath, JSON.stringify(index));
  const traversal = await runFake(harness, pageSources, specs);
  assert.deepEqual(traversal.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
  assert.equal(await readFile(sentinelOutside, "utf8"), "OUTSIDE");
  assert.deepEqual(await readFile(path640), expected640);
  assert.deepEqual(await readFile(path1024), expected1024);

  await writeFile(harness.indexPath, "{ broken json");
  const corruptedIndex = await runFake(harness, pageSources, specs);
  assert.deepEqual(corruptedIndex.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
  assert.equal(parsePreviewIndex(await readFile(harness.indexPath, "utf8"), previewRecipe(VERSIONS)).size, 1);
});

test("source content changes invalidate reuse while unchanged content remains reusable at the same path", async (t) => {
  const harness = await createHarness(t);
  const src = "/images/wide.png";
  const specs: Record<string, FakeSource> = { [src]: { width: 1200, height: 800, format: "png" } };
  const pageSources = { "book/chapter": [src] };
  const v1 = sourceBytes(src, 30000, "v1");
  const v2 = sourceBytes(src, 30000, "v2");
  const readV1 = async () => v1;
  const readV2 = async () => v2;

  const cold = await runFake(harness, pageSources, specs, { readSource: readV1 });
  assert.equal(cold.stats.encoded, 2);
  const coldManifest = await readManifest(harness);

  const changed = await runFake(harness, pageSources, specs, { readSource: readV2 });
  assert.deepEqual(changed.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  const changedManifest = await readManifest(harness);
  assert.notEqual(changedManifest["book/chapter"][src].srcSet, coldManifest["book/chapter"][src].srcSet);
  assert.equal(changedManifest["book/chapter"][src].srcSet,
    `${previewUrl(v2, 640, 1200)}, ${previewUrl(v2, 1024, 1200)}, ${src} 1200w`);

  const reverted = await runFake(harness, pageSources, specs, { readSource: readV1 });
  assert.deepEqual(reverted.stats, { sources: 1, reused: 2, encoded: 0, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
});

test("Sharp versions, processing parameters and rules invalidate reuse", async (t) => {
  const harness = await createHarness(t);
  const src = "/images/wide.png";
  const specs: Record<string, FakeSource> = { [src]: { width: 1200, height: 800, format: "png" } };
  const pageSources = { "book/chapter": [src] };

  const cold = await runFake(harness, pageSources, specs, { versions: VERSIONS });
  assert.equal(cold.stats.encoded, 2);
  const warm = await runFake(harness, pageSources, specs, { versions: VERSIONS });
  assert.equal(warm.stats.reused, 2);
  assert.equal(warm.stats.encoded, 0);

  const upgraded = await runFake(harness, pageSources, specs, { versions: { ...VERSIONS, webp: "1.6.1" } });
  assert.deepEqual(upgraded.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  const upgradedWarm = await runFake(harness, pageSources, specs, { versions: { ...VERSIONS, webp: "1.6.1" } });
  assert.equal(upgradedWarm.stats.reused, 2);
  assert.equal(upgradedWarm.stats.encoded, 0);

  const quality80: PreviewRules = { ...DEFAULT_PREVIEW_RULES, webp: { quality: 80, smartSubsample: true } };
  const rulesHarness = await createHarness(t);
  await runFake(rulesHarness, pageSources, specs, { rules: DEFAULT_PREVIEW_RULES });
  const changed = await runFake(rulesHarness, pageSources, specs, { rules: quality80 });
  assert.deepEqual(changed.stats, { sources: 1, reused: 0, encoded: 2, rejectedCached: 0, skippedMetadata: 0 });
  for (const encode of changed.log.encodes) {
    assert.deepEqual(encode.webp, { quality: 80, smartSubsample: true });
  }
  const changedWarm = await runFake(rulesHarness, pageSources, specs, { rules: quality80 });
  assert.equal(changedWarm.stats.reused, 2);
  assert.equal(changedWarm.stats.encoded, 0);
});

test("orientation, frame count, format and source thresholds are checked on every run", async (t) => {
  const harness = await createHarness(t);
  const src = "/images/orient.png";
  const specs: Record<string, FakeSource> = { [src]: { width: 1200, height: 800, format: "png" } };
  const pageSources = { "book/chapter": [src] };
  const cold = await runFake(harness, pageSources, specs);
  const coldManifest = await readManifest(harness);
  assert.equal(cold.stats.encoded, 2);

  specs[src].orientation = 6;
  const rotated = await runFake(harness, pageSources, specs);
  assert.deepEqual(rotated.stats, { sources: 1, reused: 0, encoded: 0, rejectedCached: 0, skippedMetadata: 1 });
  assert.equal(rotated.log.metadataCalls, 1);
  assert.equal(src in rotated.pages["book/chapter"], false);
  assert.deepEqual(await readManifest(harness), { "book/chapter": {} });

  specs[src].orientation = 1;
  specs[src].pages = 3;
  const animated = await runFake(harness, pageSources, specs);
  assert.deepEqual(animated.stats, { sources: 1, reused: 0, encoded: 0, rejectedCached: 0, skippedMetadata: 1 });
  assert.equal(await readManifest(harness).then((manifest) => manifest["book/chapter"][src]), undefined);

  delete specs[src].orientation;
  delete specs[src].pages;
  const restored = await runFake(harness, pageSources, specs);
  assert.deepEqual(restored.stats, { sources: 1, reused: 2, encoded: 0, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);

  const svgHarness = await createHarness(t);
  const svgSpecs: Record<string, FakeSource> = { "/images/diagram.svg": { width: 800, height: 600, format: "svg" } };
  const svg = await runFake(svgHarness, { "book/chapter": ["/images/diagram.svg"] }, svgSpecs);
  assert.deepEqual(svg.stats, { sources: 1, reused: 0, encoded: 0, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(svgHarness), { "book/chapter": { "/images/diagram.svg": { width: 800, height: 600 } } });
  assert.equal(parsePreviewIndex(await readFile(svgHarness.indexPath, "utf8"), previewRecipe(VERSIONS)).size, 0);
  const svgWarm = await runFake(svgHarness, { "book/chapter": ["/images/diagram.svg"] }, svgSpecs);
  assert.equal(svgWarm.log.metadataCalls, 1);
  assert.equal(svgWarm.log.encodes.length, 0);

  const thresholdHarness = await createHarness(t);
  const below = "/images/below.png";
  const at = "/images/at.png";
  const thresholdSpecs: Record<string, FakeSource> = {
    [below]: { width: 1200, height: 800, format: "png" },
    [at]: { width: 1200, height: 800, format: "png" },
  };
  const thresholdRead = async (path: string) => sourceBytes(path, path === below ? 24000 : 24001);
  const thresholds = await runFake(thresholdHarness, { "book/chapter": [below, at] }, thresholdSpecs, { readSource: thresholdRead });
  assert.deepEqual(thresholds.log.encodes.map((item) => item.source).sort(), [at, at]);
  assert.equal(below in thresholds.pages["book/chapter"], true);
  assert.equal(thresholds.pages["book/chapter"][below].srcSet, undefined);
  assert.match(thresholds.pages["book/chapter"][at].srcSet ?? "", /^\/images\/reading-previews\/[a-f0-9]{24}\.webp 640w, /);
});

test("size eligibility, ratio rejection and negative cache keep srcSet and bytes unchanged", async (t) => {
  const harness = await createHarness(t);
  const compressible = "/images/compressible.png";
  const rejected = "/images/rejected.png";
  const borderline = "/images/borderline.png";
  const tinyWebp = "/images/tiny.webp";
  const tinyPng = "/images/tiny.png";
  const specs: Record<string, FakeSource> = {
    [compressible]: { width: 1200, height: 800, format: "png" },
    [rejected]: {
      width: 1200, height: 800, format: "png",
      preview: (size) => Buffer.alloc(size === 640 ? 22001 : 22002, 1),
    },
    [borderline]: {
      width: 1200, height: 800, format: "png",
      preview: (size) => Buffer.alloc(size === 640 ? 21999 : 22000, 2),
    },
    [tinyWebp]: { width: 500, height: 300, format: "webp" },
    [tinyPng]: { width: 500, height: 300, format: "png" },
  };
  const pageSources = { "book/chapter": [compressible, rejected, borderline, tinyWebp, tinyPng] };
  const readSource = async (src: string) => sourceBytes(src, src === rejected || src === borderline ? 25000 : 30000);

  const cold = await runFake(harness, pageSources, specs, { readSource });
  assert.equal(cold.log.encodes.filter((item) => item.source === compressible).length, 2);
  assert.equal(cold.log.encodes.filter((item) => item.source === rejected).length, 2);
  assert.equal(cold.log.encodes.filter((item) => item.source === borderline).length, 2);
  assert.equal(cold.log.encodes.filter((item) => item.source === tinyWebp).length, 0);
  assert.equal(cold.log.encodes.filter((item) => item.source === tinyPng).length, 1);
  assert.equal(cold.pages["book/chapter"][rejected].srcSet, undefined);
  assert.equal(
    cold.pages["book/chapter"][borderline].srcSet,
    `${PREVIEW_URL_PREFIX}${previewName(Buffer.alloc(21999, 2))} 640w, ${borderline} 1200w`,
  );
  assert.equal(cold.pages["book/chapter"][tinyWebp].srcSet, undefined);
  const tinyPngBytes = sourceBytes(tinyPng);
  assert.equal(
    cold.pages["book/chapter"][tinyPng].srcSet,
    `${PREVIEW_URL_PREFIX}${previewName(defaultPreview(tinyPngBytes, 640))} 500w`,
  );
  const coldManifest = await readManifest(harness);

  const warm = await runFake(harness, pageSources, specs, { readSource });
  assert.equal(warm.log.encodes.length, 0);
  assert.deepEqual(warm.stats, { sources: 5, reused: 4, encoded: 0, rejectedCached: 3, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), coldManifest);
  const files = await readPreviewFiles(harness);
  assert.equal(files.size, 4);
  for (const name of files.keys()) assert.match(name, PREVIEW_FILE_PATTERN);
});

test("preview index parsing drops malformed entries and never trusts paths", () => {
  const recipe = previewRecipe({ sharp: "1", vips: "2" });
  const otherRecipe = previewRecipe({ sharp: "2", vips: "2" });
  const source = "a".repeat(64);
  const key = previewCacheKey(recipe, source);
  const previewFile = "b".repeat(24) + ".webp";
  const entry: PreviewCacheEntry = {
    source,
    recipe,
    width: 1200,
    height: 800,
    format: "png",
    orientation: null,
    frames: null,
    previews: { "640": { name: previewFile }, "1024": null },
  };
  const serialized = serializePreviewIndex(new Map([[key, entry]]));
  assert.deepEqual(parsePreviewIndex(serialized, recipe), new Map([[key, entry]]));
  assert.equal(parsePreviewIndex(serialized, otherRecipe).size, 0);

  const secondSource = "c".repeat(64);
  const secondKey = previewCacheKey(recipe, secondSource);
  const secondEntry: PreviewCacheEntry = { ...entry, source: secondSource, previews: { "640": null } };
  const forward = serializePreviewIndex(new Map([[key, entry], [secondKey, secondEntry]]));
  const backward = serializePreviewIndex(new Map([[secondKey, secondEntry], [key, entry]]));
  assert.equal(forward, backward);

  const envelope = (entries: Record<string, unknown>) => JSON.stringify({ version: 1, entries });
  const malformed: Record<string, unknown>[] = [
    { ...entry, source: "not-hex" },
    { ...entry, recipe: otherRecipe },
    { ...entry, width: 0 },
    { ...entry, width: 1200.5 },
    { ...entry, height: -1 },
    { ...entry, format: "" },
    { ...entry, orientation: "6" },
    { ...entry, frames: 1.5 },
    { ...entry, previews: null },
    { ...entry, previews: [] },
    { ...entry, previews: { "1280": null } },
    { ...entry, previews: { "640": "../public/images/private.webp" } },
    { ...entry, previews: { "640": { name: "../public/images/private.webp" } } },
    { ...entry, previews: { "640": { name: "/absolute/private.webp" } } },
    { ...entry, previews: { "640": { name: "A".repeat(24) + ".webp" } } },
    { ...entry, previews: { "640": { name: "b".repeat(23) + ".webp" } } },
    { ...entry, previews: { "640": { name: "b".repeat(24) + ".png" } } },
    { ...entry, previews: { "640": { name: 123 } } },
    { ...entry, previews: { "640": "b".repeat(24) + ".webp" } },
  ];
  for (const bad of malformed) {
    assert.equal(parsePreviewIndex(envelope({ [key]: bad }), recipe, DEFAULT_PREVIEW_RULES).size, 0, JSON.stringify(bad));
  }
  assert.equal(parsePreviewIndex("not json", recipe).size, 0);
  assert.equal(parsePreviewIndex(JSON.stringify({ version: 2, entries: { [key]: entry } }), recipe).size, 0);
  assert.equal(parsePreviewIndex(JSON.stringify({ version: 1, entries: [] }), recipe).size, 0);
  assert.equal(parsePreviewIndex(envelope({ "not-a-key": entry }), recipe).size, 0);
  assert.equal(parsePreviewIndex(envelope({ ["d".repeat(64)]: entry }), recipe).size, 0);

  const mixed = parsePreviewIndex(
    envelope({ [key]: { ...entry, extra: true, previews: { "640": { name: previewFile, bytes: 10 }, "1024": null } }, ["d".repeat(64)]: entry }),
    recipe,
  );
  assert.deepEqual(mixed, new Map([[key, entry]]));
});

test("only current references enter the manifest while cached sources stay reusable", async (t) => {
  const harness = await createHarness(t);
  const first = "/images/first.png";
  const second = "/images/second.png";
  const specs: Record<string, FakeSource> = {
    [first]: { width: 1200, height: 800, format: "png" },
    [second]: { width: 1200, height: 800, format: "png" },
  };
  const both = await runFake(harness, { "book/chapter": [first, second] }, specs);
  assert.equal(both.stats.encoded, 4);
  const bothManifest = await readManifest(harness);
  const secondPreviewNames = [second].flatMap((src) => [640, 1024].map((size) => previewName(defaultPreview(sourceBytes(src), size))));

  const onlyFirst = await runFake(harness, { "book/chapter": [first] }, specs);
  assert.equal(onlyFirst.stats.encoded, 0);
  assert.equal(onlyFirst.stats.reused, 2);
  const manifestText = await readFile(harness.manifestPath, "utf8");
  assert.deepEqual(JSON.parse(manifestText), { "book/chapter": { [first]: bothManifest["book/chapter"][first] } });
  assert.equal(manifestText.includes(second), false);
  for (const name of secondPreviewNames) assert.equal(manifestText.includes(name), false);
  assert.equal(parsePreviewIndex(await readFile(harness.indexPath, "utf8"), previewRecipe(VERSIONS)).size, 2);

  const back = await runFake(harness, { "book/chapter": [first, second] }, specs);
  assert.equal(back.stats.encoded, 0);
  assert.equal(back.stats.reused, 4);
  assert.deepEqual(await readManifest(harness), bothManifest);
});

test("preview preparation keeps four concurrent workers", async (t) => {
  const harness = await createHarness(t);
  const sources = Array.from({ length: 10 }, (_, index) => `/images/parallel-${index}.png`);
  const specs: Record<string, FakeSource> = Object.fromEntries(
    sources.map((src) => [src, { width: 1200, height: 800, format: "png" }]),
  );
  const run = await runFake(harness, { "book/chapter": sources }, specs);
  assert.equal(run.log.metadataCalls, 10);
  assert.equal(run.log.peakActive, 4);
  assert.equal(run.stats.sources, 10);
});

type RealEncode = {
  resize: { width: number; withoutEnlargement: boolean } | null;
  webp: { quality: number; smartSubsample: boolean } | null;
};

function realSharpSpy(calls: RealEncode[]): SharpFactory {
  type Instance = ReturnType<typeof sharp>;
  const wrap = (instance: Instance, state: RealEncode): SharpImage => ({
    metadata: () => instance.metadata(),
    clone: () => wrap(instance.clone(), { resize: null, webp: null }),
    resize(options) {
      state.resize = options;
      return wrap(instance.resize(options), state);
    },
    webp(options) {
      state.webp = { quality: options.quality, smartSubsample: options.smartSubsample };
      return wrap(instance.webp(options), state);
    },
    async toBuffer() {
      calls.push({ resize: state.resize, webp: state.webp });
      return instance.toBuffer();
    },
  });
  return (input) => wrap(sharp(input), { resize: null, webp: null });
}

async function noisePng(variant: number, width = 1100, height = 240) {
  const raw = Buffer.alloc(width * height * 3);
  let seed = (0x9e3779b9 ^ variant) >>> 0;
  for (let index = 0; index < raw.length; index++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    raw[index] = seed >>> 24;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

async function originalPreviewOracle(src: string, input: Buffer) {
  const meta = await sharp(input).metadata();
  const candidates: string[] = [];
  const files = new Map<string, Buffer>();
  let encoded = 0;
  if (meta.format !== "svg" && input.length > 24000) {
    for (const size of [640, 1024]) {
      if (meta.width <= size && (size > 640 || meta.format === "webp")) continue;
      encoded++;
      const preview = await sharp(input).clone().resize({ width: size, withoutEnlargement: true })
        .webp({ quality: 84, smartSubsample: true }).toBuffer();
      if (preview.length >= input.length * 0.88) continue;
      const name = createHash("sha256").update(preview).digest("hex").slice(0, 24) + ".webp";
      files.set(name, preview);
      candidates.push(PREVIEW_URL_PREFIX + name + " " + Math.min(meta.width, size) + "w");
    }
  }
  if (candidates.length && meta.width > 640) candidates.push(src + " " + meta.width + "w");
  return {
    entry: { width: meta.width, height: meta.height, srcSet: candidates.join(", ") || undefined },
    files,
    encoded,
  };
}

test("real Sharp previews match the original pipeline byte for byte and are reused without re-encoding", async (t) => {
  const harness = await createHarness(t);
  const src = "/images/noise.png";
  const firstPng = await noisePng(1);
  const secondPng = await noisePng(2);
  const firstOracle = await originalPreviewOracle(src, firstPng);
  const secondOracle = await originalPreviewOracle(src, secondPng);
  assert.equal(firstOracle.files.size, 2);
  assert.equal(secondOracle.files.size, 2);
  assert.notEqual(firstOracle.entry.srcSet, secondOracle.entry.srcSet);

  const calls: RealEncode[] = [];
  const run = async (input: Buffer) => {
    calls.length = 0;
    const { pages, references } = pagesFor({ "book/chapter": [src] });
    const stats = await prepareReadingImages({
      pages,
      references,
      sharp: realSharpSpy(calls),
      versions: sharp.versions,
      readSource: async () => input,
      outputDir: harness.outputDir,
      indexPath: harness.indexPath,
      manifestPath: harness.manifestPath,
    });
    return { stats, encodes: calls.map((call) => ({ resize: call.resize, webp: call.webp })) };
  };

  const cold = await run(firstPng);
  assert.deepEqual(cold.stats, { sources: 1, reused: 0, encoded: firstOracle.encoded, rejectedCached: 0, skippedMetadata: 0 });
  assert.equal(cold.encodes.length, firstOracle.encoded);
  assert.deepEqual(cold.encodes.map((call) => call.resize), [
    { width: 640, withoutEnlargement: true },
    { width: 1024, withoutEnlargement: true },
  ]);
  for (const call of cold.encodes) assert.deepEqual(call.webp, { quality: 84, smartSubsample: true });
  assert.deepEqual(await readManifest(harness), { "book/chapter": { [src]: firstOracle.entry } });
  assert.deepEqual(await readPreviewFiles(harness), firstOracle.files);

  const warm = await run(firstPng);
  assert.deepEqual(warm.stats, { sources: 1, reused: 2, encoded: 0, rejectedCached: 0, skippedMetadata: 0 });
  assert.equal(warm.encodes.length, 0);
  assert.deepEqual(await readManifest(harness), { "book/chapter": { [src]: firstOracle.entry } });
  assert.deepEqual(await readPreviewFiles(harness), firstOracle.files);

  const [firstName, firstBytes] = [...firstOracle.files.entries()][0];
  const firstPath = join(harness.outputDir, firstName);
  await writeFile(firstPath, Buffer.alloc(firstBytes.length, 0));
  const repaired = await run(firstPng);
  assert.deepEqual(repaired.stats, { sources: 1, reused: 1, encoded: 1, rejectedCached: 0, skippedMetadata: 0 });
  assert.equal(repaired.encodes.length, 1);
  assert.deepEqual(await readPreviewFiles(harness), firstOracle.files);
  assert.deepEqual(await readManifest(harness), { "book/chapter": { [src]: firstOracle.entry } });

  const changed = await run(secondPng);
  assert.deepEqual(changed.stats, { sources: 1, reused: 0, encoded: secondOracle.encoded, rejectedCached: 0, skippedMetadata: 0 });
  assert.deepEqual(await readManifest(harness), { "book/chapter": { [src]: secondOracle.entry } });
  for (const [name, bytes] of secondOracle.files) {
    assert.deepEqual(await readFile(join(harness.outputDir, name)), bytes);
  }

  const reverted = await run(firstPng);
  assert.deepEqual(reverted.stats, { sources: 1, reused: 2, encoded: 0, rejectedCached: 0, skippedMetadata: 0 });
  assert.equal(reverted.encodes.length, 0);
  assert.deepEqual(await readManifest(harness), { "book/chapter": { [src]: firstOracle.entry } });
  for (const [name, bytes] of firstOracle.files) {
    assert.deepEqual(await readFile(join(harness.outputDir, name)), bytes);
  }
});

test("reading images include fence-only fallbacks but ignore code samples", async () => {
  const { readingImageSources } = await import("../reading-image-sources");
  const lab = "~~~interactive\nscene: demo\nfallback: /images/only.svg\n~~~";
  const input = ["![dp[3]](/images/dp.svg)", lab, lab,
    "~~~~text\n" + lab.replace("only", "literal") + "\n~~~~", lab.replace("demo", "bad/path").replace("only", "bad")];
  assert.deepEqual([...readingImageSources(input.join("\n\n"))].sort(), ["/images/dp.svg", "/images/only.svg"]);
});
