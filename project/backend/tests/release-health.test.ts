import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

test("release health requires the full schema, nonempty catalog, chapters and all expected valid rows", async () => {
  const { version, entries } = JSON.parse(await readFile(".backend-build/content-manifest.json", "utf8"));
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    scriptPath: "out/_worker.js",
    compatibilityDate: "2026-11-04",
    compatibilityFlags: ["nodejs_compat"],
    bindings: { AUTH_MODE: "email" },
    d1Databases: { DB: "incomplete-release" },
  }));
  try {
    const db = await mf.getD1Database("DB");
    async function migrate(file: string) {
      const schema = await readFile("backend/migrations/" + file, "utf8");
      for (const sql of schema.split(/;(?=\s*(?:CREATE|ALTER|PRAGMA|DROP|$))/)) {
        if (sql.trim()) await db.prepare(sql.trim()).run();
      }
    }
    async function check(ready: boolean, count?: number) {
      const response = await mf.dispatchFetch("https://lovismind.test/api/release");
      assert.equal(response.status, ready ? 200 : 503);
      const health = await response.json() as Record<string, unknown>;
      assert.equal(health.ready, ready);
      assert.equal(health.contentVersion, version);
      assert.equal(health.expectedEntries, entries);
      if (count !== undefined) assert.equal(health.entries, count);
    }
    await migrate("0002_content.sql");
    await db.batch([
      db.prepare("INSERT INTO content_versions VALUES(?,unixepoch())").bind(version),
      db.prepare(`INSERT INTO content_entries VALUES(?,'catalog','{"books":[]}')`).bind(version),
      db.prepare(`WITH RECURSIVE filler(n) AS (SELECT 2 UNION ALL SELECT n+1 FROM filler WHERE n<?)
        INSERT INTO content_entries SELECT ?, 'chapters/filler/'||n, '{}' FROM filler`).bind(entries, version),
    ]);
    await check(false); // Complete content alone cannot compensate for missing migrations.
    for (const file of (await readdir("backend/migrations")).sort()) {
      if (file.endsWith(".sql") && file !== "0002_content.sql") await migrate(file);
    }
    await check(true, entries);
    const catalog = (json: string) => db.prepare("UPDATE content_entries SET json=? WHERE key='catalog'").bind(json).run();
    for (const invalid of ["{}", " { } ", "[]", "null", "{"]) {
      await catalog(invalid);
      await check(false, entries);
    }
    await catalog("{}");
    await db.prepare("DELETE FROM content_entries WHERE key LIKE 'chapters/%'").run();
    await check(false, 1);
    await catalog('{"books":[]}');
    await db.prepare(`WITH RECURSIVE filler(n) AS (SELECT 2 UNION ALL SELECT n+1 FROM filler WHERE n<?)
      INSERT INTO content_entries SELECT ?, 'other/'||n, '{}' FROM filler`).bind(entries, version).run();
    await check(false, entries); // No chapters.
    await db.prepare("UPDATE content_entries SET key='chapters/book/test' WHERE key='other/2'").run();
    await db.prepare("DELETE FROM content_entries WHERE key='other/3'").run();
    await check(false, entries - 1);
    await db.prepare("INSERT INTO content_entries VALUES(?,'updates','{')").bind(version).run();
    await check(false, entries);
    await db.prepare("UPDATE content_entries SET json='{}' WHERE key='updates'").run();
    await check(true, entries);
    await db.prepare("DROP TABLE email_challenges").run();
    await check(false);
  } finally {
    await mf.dispose();
  }
});
