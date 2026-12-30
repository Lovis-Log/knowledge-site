import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { brotliCompressSync } from "node:zlib";
import { importOptions } from "../import-content";
import { assertAbandonedDeployment, readArchive, writeArchive } from "../content-retention";
import { fastForwardLocalMain, releaseId, releaseLockPath } from "../release";
import { DatabaseSync } from "node:sqlite";
import { contentJson } from "../content-json";
import { assertContentFitsD1 } from "../export-content";
import { catalogResponseBody } from "../../content/catalog-storage";
import { getPageCatalog } from "../../content/catalog";

test("Windows and Linux payloads share a version despite line endings and object key order", () => {
  assert.equal(contentJson({ zh: { body: "甲\r\n乙", title: "中文" }, en: "a\nb" }),
    contentJson({ en: "a\nb", zh: { title: "中文", body: "甲\n乙" } }));
});

test("content import resumes partial chunks and is safe to repeat after activation", async () => {
  const sql = await readFile(".backend-build/content.sql", "utf8");
  const { version, entries } = JSON.parse(await readFile(".backend-build/content-manifest.json", "utf8"));
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(await readFile("backend/migrations/0002_content.sql", "utf8"));
    // Stop between statements, then replay the whole file (including multi-chunk chapters).
    db.exec(sql.split("\n").slice(0, 15).join("\n"));
    db.exec(sql);
    const rows = db.prepare("SELECT key,json FROM content_entries WHERE version_id=? ORDER BY key").all(version);
    assert.equal(rows.length, entries);
    for (const row of rows) assert.doesNotThrow(() => JSON.parse(String(row.json)));
    const catalog = String(rows.find((row) => row.key === "catalog")?.json);
    const expanded = catalogResponseBody(catalog);
    assert.deepEqual(JSON.parse(expanded), JSON.parse(contentJson(getPageCatalog())));
    assert.ok(Buffer.byteLength(catalog) < Buffer.byteLength(expanded) / 2);
    db.exec(await readFile(".backend-build/activate.sql", "utf8"));
    db.exec(sql);
    assert.deepEqual(db.prepare("SELECT key,json FROM content_entries WHERE version_id=? ORDER BY key").all(version), rows);
    assert.equal(db.prepare("SELECT version_id FROM content_current WHERE id=1").get()?.version_id, version);
  } finally { db.close(); }
});

test("catalog API preserves previously stored JSON and the D1 limit counts UTF-8 bytes", () => {
  const previous = '{"books":[],"sections":[]}';
  assert.equal(catalogResponseBody(previous), previous);
  assert.doesNotThrow(() => assertContentFitsD1("catalog", "数".repeat(100), "1".repeat(32)));
  assert.throws(() => assertContentFitsD1("catalog", "数".repeat(666_667), "1".repeat(32)), /catalog.*2000000/);
});

test("remote production imports stage by default and never accept a content directory override", () => {
  const production = ["--remote", "--env=production"];
  assert.equal(importOptions(production).stageOnly, true);
  assert.equal(importOptions([...production, "--allow-production-activate"]).stageOnly, false);
  assert.equal(importOptions([...production, "--allow-production-activate", "--stage"]).stageOnly, true);
  assert.throws(() => importOptions([...production, "--allow-production-activate"], "override"), /KNOWLEDGE_SITE_DIR/);
  assert.throws(() => importOptions(["--remote"]), /--env/);
  for (const args of [[], ["--remote", "--env=preview"]]) {
    assert.equal(importOptions(args, "override").stageOnly, false);
    assert.equal(importOptions([...args, "--stage"], "override").stageOnly, true);
  }
});

test("format 1 archives validate row JSON, key uniqueness and optional canonical per-version hashes", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "content-release-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "test.jsonl.br");
  const id = "c".repeat(32);
  const rows = [[id, "catalog", '{"a":1}'], [id, "chapters/b/c", '"\u6d4b\u8bd5"']];
  const bytes = rows.reduce((n, row) => n + Buffer.byteLength(row[2]), 0);
  const header = {
    format: 1 as const,
    live: { commit: "a".repeat(40), contentVersion: "a".repeat(32), ready: true },
    previous: { commit: "b".repeat(40), contentVersion: "b".repeat(32), ready: true },
  };
  const version = { id, created_at: 1, entries: rows.length, bytes };
  await writeArchive(path, { ...header, versions: [{ ...version }] }, () => rows.map(([, key, json]) => ({ key, json })));
  const digest = (await readArchive(path)).versions[0].sha256!;
  assert.match(digest, /^[0-9a-f]{64}$/);
  async function archive(data: string[][], sha256?: string) {
    const plan = { ...header, versions: [{ ...version, sha256 }] };
    await writeFile(path, brotliCompressSync([plan, ...data].map(row => JSON.stringify(row)).join("\n")));
    return readArchive(path);
  }
  assert.equal((await archive(rows)).versions[0].sha256, undefined);
  assert.equal((await archive([...rows].reverse(), digest)).versions[0].sha256, digest);
  await assert.rejects(archive([[id, "catalog", '{"a":x}'], rows[1]]), /row JSON/);
  await assert.rejects(archive([[id, "catalog", '{"a":2}'], rows[1]], digest), /digest mismatch/);
  await assert.rejects(archive([rows[0], rows[0]]), /duplicate/);
  await assert.rejects(archive(rows, "invalid"), /Invalid version digest/);
});

test("release and retention resolve one common lock across registered Git worktrees", () => {
  const common = execFileSync("git", ["rev-parse", "--git-common-dir"], { encoding: "utf8" }).trim();
  const expected = resolve(common, "lovismind-release.lock");
  assert.equal(releaseLockPath(), expected);
  const worktrees = execFileSync("git", ["worktree", "list", "--porcelain", "-z"], { encoding: "utf8" });
  for (const field of worktrees.split("\0")) {
    if (!field.startsWith("worktree ")) continue;
    const cwd = field.slice("worktree ".length);
    // CI and other hosts can have stale, unavailable worktree registrations.
    try { execFileSync("git", ["rev-parse", "--git-dir"], { cwd, stdio: "pipe" }); } catch { continue; }
    assert.equal(releaseLockPath(cwd), expected);
  }
  assert.equal(releaseLockPath(tmpdir()), resolve(tmpdir(), ".backend-build/release.lock"));
});

test("local main updates require an existing unchecked-out ancestor and compare the old SHA", () => {
  const old = "1".repeat(40), commit = "2".repeat(40);
  for (const state of ["missing", "checked-out", "diverged", "safe"]) {
    const calls: string[][] = [];
    fastForwardLocalMain(commit, (...args) => {
      calls.push(args);
      if (args[0] === "rev-parse") return state === "missing" ? "" : old;
      if (args[0] === "worktree") return "worktree /somewhere\r\nbranch refs/heads/" + (state === "checked-out" ? "main" : "main-other") + "\r\n";
      if (args[0] === "merge-base" && state === "diverged") throw new Error("not ancestor");
      return "";
    });
    assert.deepEqual(calls.filter(([cmd]) => cmd === "update-ref"),
      state === "safe" ? [["update-ref", "refs/heads/main", commit, old]] : []);
    if (state === "safe") assert.deepEqual(calls.at(-2), ["merge-base", "--is-ancestor", old, commit]);
  }
});

test("abandoned recovery requires terminal failures ahead of a verified live deployment", () => {
  const live = { commit: "a".repeat(40), contentVersion: "a".repeat(32), ready: true };
  const remote = "b".repeat(40);
  const failed = { Source: remote, Status: "Failure", Deployment: "unused" };
  const active = { Source: live.commit, Status: "Success", Deployment: "unused" };
  assert.doesNotThrow(() => assertAbandonedDeployment([failed, active], live, remote));
  for (const history of [[failed], [active], [{ ...failed, Status: "Active" }, active],
    [{ ...failed, Status: "Success" }, active], [{ ...failed, Source: "c".repeat(40) }, active]]) {
    assert.throws(() => assertAbandonedDeployment(history, live, remote), /Cannot recover/);
  }
  assert.ok(releaseId.test("a".repeat(32)));
  assert.ok(releaseId.test("1234567890abcdef-00000000"));
  assert.ok(!releaseId.test("x".repeat(32)));
});
