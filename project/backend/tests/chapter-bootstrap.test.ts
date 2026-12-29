import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { hashPassword } from "../password";
import { migrateChapterMoves, resetChapterMoveCache } from "../chapter-moves";

async function fixture() {
  const manifest = JSON.parse(await readFile(".backend-build/content-manifest.json", "utf8")) as { version: string };
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      scriptPath: "out/_worker.js",
      compatibilityDate: "2026-11-04",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: { DB: "bootstrap" },
      serviceBindings: { ASSETS: () => new Response("PAGE") },
    }),
  );
  const db = await mf.getD1Database("DB");
  const migrations = [
    "0001_auth.sql",
    "0002_content.sql",
    "0003_reader_interactions.sql",
    "0004_recoverable_invites.sql",
    "0005_submissions.sql",
    "0006_community_replies.sql",
    "0007_reading_state.sql",
    "0008_account_thread_and_review_safety.sql",
    "0009_highlight_anchors_and_donation_records.sql",
    "0010_password_change_challenges.sql",
    "0011_reading_annotations.sql",
    "0012_reading_annotation_titles.sql",
    "0014_donation_message.sql",
    "0015_favorite_cards.sql",
    "0016_reading_history_cutoffs.sql",
  ];
  for (const file of migrations) {
    const sql = await readFile("backend/migrations/" + file, "utf8");
    for (const stmt of sql.split(/;(?=\s*(?:CREATE|ALTER|PRAGMA|DROP|$))/)) {
      if (stmt.trim()) await db.prepare(stmt).run();
    }
  }
  await db.prepare("INSERT INTO content_versions(id,created_at) VALUES(?,unixepoch())").bind(manifest.version).run();
  await db
    .prepare("INSERT INTO content_entries(version_id,key,json) VALUES(?,?,?)")
    .bind(
      manifest.version,
      "updates",
      JSON.stringify({ entries: [{ date: "2026-12-30", version: "1.30.0", features: [{ zh: "更新", en: "Update" }], content: [] }] }),
    )
    .run();
  await db.prepare("INSERT INTO content_current(id,version_id) VALUES(1,?)").bind(manifest.version).run();

  for (const id of ["reader", "other"]) {
    await db
      .prepare("INSERT INTO users(id,username,password_hash,nickname,reason,role,status,created_at) VALUES(?,?,?,?,?,?,'approved',unixepoch())")
      .bind(id, id, await hashPassword("test123"), id, "test", "user")
      .run();
  }

  function client() {
    let sessionCookie = "";
    let csrfCookie = "";
    return {
      async call(path: string, data?: unknown, method = data ? "POST" : "GET", explicitCsrf?: string) {
        const cookies = [sessionCookie, csrfCookie].filter(Boolean).join("; ");
        let headers: Record<string, string> = cookies ? { Cookie: cookies } : {};
        if (data !== undefined) {
          let token = explicitCsrf ?? "";
          if (!token) {
            const csrf = await mf.dispatchFetch("https://bootstrap.test/api/auth/csrf");
            token = ((await csrf.json()) as { token: string }).token;
            const sc = csrf.headers.get("set-cookie");
            if (sc) csrfCookie = sc.split(";")[0];
          }
          headers = {
            Cookie: [sessionCookie, csrfCookie].filter(Boolean).join("; "),
            Origin: "https://bootstrap.test",
            "X-CSRF-Token": token,
            "Content-Type": "application/json",
          };
        }
        const res = await mf.dispatchFetch("https://bootstrap.test" + path, {
          method,
          headers,
          body: data !== undefined ? JSON.stringify(data) : undefined,
        });
        const setCookie = res.headers.get("set-cookie");
        if (setCookie) {
          for (const part of setCookie.split(/,\s*(?=__Host-)/)) {
            const kv = part.split(";")[0];
            if (kv.startsWith("__Host-lovismind-session=")) sessionCookie = kv;
            if (kv.startsWith("__Host-lovismind-csrf=")) csrfCookie = kv;
          }
        }
        return res;
      },
    };
  }

  const r = client();
  const o = client();
  assert.equal((await r.call("/api/auth/login", { username: "reader", password: "test123" })).status, 200);
  assert.equal((await o.call("/api/auth/login", { username: "other", password: "test123" })).status, 200);
  return { mf, db, r, o, anon: client() };
}

test("GET /api/chapter-bootstrap bundles user, state, favorites, cards, annotations, and usable CSRF token in one call", async () => {
  const f = await fixture();
  try {
    const unauth = await f.anon.call("/api/chapter-bootstrap?book=campus-mathematical-analysis&chapter=00-course-introduction");
    assert.equal(unauth.status, 401);

    const bad = await f.r.call("/api/chapter-bootstrap?book=bad");
    assert.equal(bad.status, 400);

    // Seed reader-owned state and another user's state for the same chapter.
    await f.db
      .prepare("INSERT INTO favorites(user_id,book,chapter,created_at) VALUES('reader','campus-mathematical-analysis','00-course-introduction',100)")
      .run();
    await f.db
      .prepare("INSERT INTO reading_progress(user_id,book,chapter,resume,furthest,observed_at,last_read_at) VALUES('reader','campus-mathematical-analysis','00-course-introduction',42,68,200,200)")
      .run();
    await f.db
      .prepare("INSERT INTO reading_progress(user_id,book,chapter,resume,furthest,observed_at,last_read_at) VALUES('other','campus-mathematical-analysis','00-course-introduction',99,99,300,300)")
      .run();
    await f.db
      .prepare("INSERT INTO favorite_cards(user_id,book,chapter,card_key,card_kind,card_title,excerpt,created_at) VALUES('reader','campus-mathematical-analysis','00-course-introduction','k1','key','关键结论','摘要',150)")
      .run();

    const res = await f.r.call("/api/chapter-bootstrap?book=campus-mathematical-analysis&chapter=00-course-introduction");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "private, no-store");
    const payload = (await res.json()) as {
      user: { id: string; username: string };
      csrfToken: string;
      readingState: { account: string; progress: { resume: number; furthest: number }[]; highlights: unknown[] };
      favoriteSaved: boolean;
      favoriteCards: { account: string; items: { cardKey: string }[] };
      annotations: { account: string; annotations: unknown[] };
    };
    assert.equal(payload.user.id, "reader");
    assert.match(payload.csrfToken, /^[a-f0-9]{64}$/);
    assert.equal(payload.favoriteSaved, true);
    assert.equal(payload.readingState.account, "reader");
    assert.equal(payload.readingState.progress.length, 1);
    assert.equal(payload.readingState.progress[0].resume, 42);
    assert.equal(payload.favoriteCards.items.length, 1);
    assert.equal(payload.favoriteCards.items[0].cardKey, "k1");
    assert.equal(payload.annotations.account, "reader");

    // The CSRF token issued by chapter-bootstrap must work directly for a state mutation.
    const mutate = await f.r.call(
      "/api/favorites",
      { book: "campus-mathematical-analysis", chapter: "00-course-introduction", saved: false },
      "POST",
      payload.csrfToken,
    );
    assert.equal(mutate.status, 200);

    // Account isolation: other account sees its own state, not reader's.
    const otherRes = await f.o.call("/api/chapter-bootstrap?book=campus-mathematical-analysis&chapter=00-course-introduction");
    assert.equal(otherRes.status, 200);
    const otherPayload = (await otherRes.json()) as typeof payload;
    assert.equal(otherPayload.user.id, "other");
    assert.equal(otherPayload.favoriteSaved, false);
    assert.equal(otherPayload.readingState.progress[0].resume, 99);
    assert.equal(otherPayload.favoriteCards.items.length, 0);
  } finally {
    await f.mf.dispose();
  }
});

test("GET /api/content/updates requires auth and serves private no-store entries", async () => {
  const f = await fixture();
  try {
    const anon = await f.anon.call("/api/content/updates");
    assert.equal(anon.status, 401);

    const res = await f.r.call("/api/content/updates");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "private, no-store");
    const data = (await res.json()) as { entries: { version: string }[] };
    assert.equal(Array.isArray(data.entries), true);
    assert.equal(data.entries[0]?.version, "1.30.0");
  } finally {
    await f.mf.dispose();
  }
});

test("migrateChapterMoves caches clean accounts to skip repeated D1 checks", async () => {
  resetChapterMoveCache();
  let queries = 0;
  const fakeDb = {
    prepare() {
      return {
        bind() {
          return {
            async first() {
              queries++;
              return null;
            },
          };
        },
      };
    },
    async batch() {
      return [];
    },
  };
  await migrateChapterMoves(fakeDb as never, "clean-user-1");
  const firstRunQueries = queries;
  assert.ok(firstRunQueries > 0, "first check should query D1");

  await migrateChapterMoves(fakeDb as never, "clean-user-1");
  assert.equal(queries, firstRunQueries, "second check for clean account should hit isolate cache");

  resetChapterMoveCache();
  await migrateChapterMoves(fakeDb as never, "clean-user-1");
  assert.equal(queries, firstRunQueries * 2, "resetChapterMoveCache clears cached clean accounts");
});
