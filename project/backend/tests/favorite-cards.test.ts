import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { hashPassword } from "../password";
import { CARD_FAVORITE_BOOKS } from "../../lib/favorite-cards";

const origin = "https://cards.test";
const testContentVersion = "test-cards-v1";
const testCommit = "0123456789abcdef0123456789abcdef01234567";

const fixtureTitles: Record<string, { zh: string; en: string }> = {
  "/books/campus-mathematical-analysis/04-sequences/": {
    zh: "04 数列与数列极限",
    en: "04 Sequences and Limits",
  },
  "/books/campus-linear-algebra-analytic-geometry/01-vectors/": {
    zh: "01 向量与空间解析几何",
    en: "01 Vectors and Analytic Geometry",
  },
  "/books/campus-basic-physics/01-kinematics/": {
    zh: "01 质点运动学",
    en: "01 Kinematics",
  },
  "/books/campus-discrete-mathematics/01-logic/": {
    zh: "01 命题逻辑",
    en: "01 Propositional Logic",
  },
  "/books/campus-cpp-programming/01-basics/": {
    zh: "01 C++ 基础语法",
    en: "01 C++ Basics",
  },
  "/books/campus-engineering-drawing/01-projection/": {
    zh: "01 投影基础",
    en: "01 Projection Basics",
  },
  "/books/llm-principles/01-transformer/": {
    zh: "01 Transformer 架构",
    en: "01 Transformer Architecture",
  },
};

const { entries } = JSON.parse(await readFile(".backend-build/content-manifest.json", "utf8"));
let workerCode = "";

before(async () => {
  const bundled = await build({
    entryPoints: ["backend/index.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    external: ["node:*", "cloudflare:*"],
    define: {
      FAVORITE_TITLES: JSON.stringify(fixtureTitles),
      READING_CHAPTER_BUCKETS: JSON.stringify({}),
      RSC_PATHS: JSON.stringify({}),
      CONTENT_VERSION: JSON.stringify(testContentVersion),
      EXPECTED_CONTENT_ENTRIES: JSON.stringify(entries),
      RELEASE_COMMIT: JSON.stringify(testCommit),
    },
  });
  workerCode = bundled.outputFiles[0].text;
});

async function fixture(bindings: Record<string, string> = {}) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: workerCode,
      compatibilityDate: "2026-11-04",
      compatibilityFlags: ["nodejs_compat"],
      d1Databases: { DB: "favorite-cards-" + crypto.randomUUID() },
      bindings: {
        ACCOUNT_DELETE_ENABLED: "1",
        ...bindings,
      },
      serviceBindings: { ASSETS: () => new Response("PAGE") },
    }),
  );
  const db = await mf.getD1Database("DB");
  const files = (await readdir("backend/migrations"))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const sql = await readFile("backend/migrations/" + file, "utf8");
    for (const stmt of sql.split(/;(?=\s*(?:CREATE|ALTER|PRAGMA|DROP|$))/)) {
      if (stmt.trim()) await db.prepare(stmt.trim()).run();
    }
  }

  const hash = await hashPassword("test123");
  for (const id of ["reader", "other", "legacy"]) {
    await db
      .prepare(
        "INSERT INTO users(id,username,password_hash,nickname,reason,role,status,created_at) VALUES(?,?,?,?,?,'user','approved',unixepoch())",
      )
      .bind(id, id, hash, id, "test")
      .run();
  }
  await db.batch([
    db.prepare("INSERT INTO content_versions VALUES(?,unixepoch())").bind(testContentVersion),
    db.prepare(`INSERT INTO content_entries VALUES(?,'catalog','{"books":[]}')`).bind(testContentVersion),
    db.prepare(`WITH RECURSIVE filler(n) AS (SELECT 2 UNION ALL SELECT n+1 FROM filler WHERE n<?)
      INSERT INTO content_entries SELECT ?, 'chapters/filler/'||n, '{}' FROM filler`).bind(entries, testContentVersion),
    db.prepare("INSERT INTO content_current VALUES(1,?)").bind(testContentVersion),
  ]);

  function client() {
    let cookie = "";
    return {
      async call(
        path: string,
        method = "GET",
        data?: unknown,
        options: { skipCsrf?: boolean } = {},
      ) {
        const headers: Record<string, string> = {};
        const cookies: string[] = [];
        if (cookie) cookies.push(cookie);
        if (method !== "GET" && method !== "HEAD" && !options.skipCsrf) {
          const csrfRes = await mf.dispatchFetch(origin + "/api/auth/csrf");
          const { token } = (await csrfRes.json()) as { token: string };
          cookies.push(csrfRes.headers.get("set-cookie")!.split(";")[0]);
          headers.Origin = origin;
          headers["X-CSRF-Token"] = token;
        }
        if (cookies.length) headers.Cookie = cookies.join("; ");
        if (data !== undefined) headers["Content-Type"] = "application/json";
        const res = await mf.dispatchFetch(origin + path, {
          method,
          headers,
          body: data === undefined ? undefined : JSON.stringify(data),
        });
        const set = res.headers.get("set-cookie");
        if (set?.startsWith("__Host-lovismind-session=")) {
          cookie = set.split(";")[0];
        }
        return res;
      },
    };
  }

  const reader = client();
  const other = client();
  const legacy = client();
  const anon = client();
  for (const [c, username] of [
    [reader, "reader"],
    [other, "other"],
    [legacy, "legacy"],
  ] as const) {
    const login = await c.call("/api/auth/login", "POST", { username, password: "test123" });
    assert.equal(login.status, 200);
  }
  return { mf, db, reader, other, legacy, anon };
}

test("favorite-cards enforces auth, CSRF, and the 5-campus-course scope (excluding engineering drawing)", async () => {
  const f = await fixture();
  try {
    // Release readiness verifies favorite_cards table exists.
    const health = await f.mf.dispatchFetch(origin + "/api/release");
    assert.equal(health.status, 200);
    assert.equal(((await health.json()) as { ready: boolean }).ready, true);

    // Fail-closed without auth.
    assert.equal((await f.anon.call("/api/favorite-cards", "GET")).status, 401);
    assert.equal(
      (
        await f.anon.call("/api/favorite-cards", "PUT", {
          book: "campus-mathematical-analysis",
          chapter: "04-sequences",
          cardKey: "card-ex-1",
          cardTitle: "例 1",
          cardKind: "example",
          excerpt: "证明收敛",
        })
      ).status,
      401,
    );

    // CSRF required for PUT and DELETE.
    const noCsrf = await f.reader.call(
      "/api/favorite-cards",
      "PUT",
      {
        book: "campus-mathematical-analysis",
        chapter: "04-sequences",
        cardKey: "card-ex-1",
        cardTitle: "例 1",
        cardKind: "example",
        excerpt: "证明收敛",
      },
      { skipCsrf: true },
    );
    assert.equal(noCsrf.status, 403);

    // Excluded campus course (计算机工程制图) and unknown books are rejected.
    for (const [book, chapter] of [
      ["campus-engineering-drawing", "01-projection"],
      ["unknown-book", "01-intro"],
    ] as const) {
      const rejected = await f.reader.call("/api/favorite-cards", "PUT", {
        book,
        chapter,
        cardKey: "card-key-1",
        cardTitle: "关键结论",
        cardKind: "key",
        excerpt: "测试摘要",
      });
      assert.equal(rejected.status, 400);
      assert.equal(((await rejected.json()) as { code: string }).code, "UNSUPPORTED_BOOK");
    }

    // Enabled books across campus, professional courses, AI Era, and curated sections succeed.
    const samples: Record<string, string> = {
      "campus-mathematical-analysis": "04-sequences",
      "campus-linear-algebra-analytic-geometry": "01-vectors",
      "campus-basic-physics": "01-kinematics",
      "campus-discrete-mathematics": "01-logic",
      "campus-cpp-programming": "01-basics",
      "llm-principles": "01-transformer",
    };
    assert.equal(CARD_FAVORITE_BOOKS.length, 23);
    for (const [book, chapter] of Object.entries(samples)) {
      const saved = await f.reader.call("/api/favorite-cards", "PUT", {
        book,
        chapter,
        cardKey: "card-key-1",
        cardTitle: "关键结论",
        cardKind: "key",
        excerpt: "内容摘要",
      });
      assert.equal(saved.status, 200, `Expected ${book} to succeed`);
    }

    // Missing/retired chapter returns 404.
    const missingChapter = await f.reader.call("/api/favorite-cards", "PUT", {
      book: "campus-mathematical-analysis",
      chapter: "99-removed-chapter",
      cardKey: "card-ex-1",
      cardTitle: "例 1",
      cardKind: "example",
      excerpt: "摘要",
    });
    assert.equal(missingChapter.status, 404);
  } finally {
    await f.mf.dispose();
  }
});

test("favorite-cards supports idempotent PUT, filtering, account isolation, unavailable cleanup, and DELETE via body or query", async () => {
  const f = await fixture();
  try {
    const first = await f.reader.call("/api/favorite-cards", "PUT", {
      account: "reader",
      book: "campus-mathematical-analysis",
      chapter: "04-sequences",
      cardKey: "card-s1a2b3-ex-1",
      cardTitle: "例 1 · 有理分式放大",
      cardKind: "example",
      excerpt: "设 $x_n = \\dfrac{n^2-n+2}{3n^2+2n-4}$",
    });
    assert.equal(first.status, 200);
    const firstBody = (await first.json()) as {
      ok: boolean;
      saved: boolean;
      account: string;
      item: { createdAt: number; href: string | null; available: boolean; cardTitle: string };
    };
    assert.equal(firstBody.ok, true);
    assert.equal(firstBody.saved, true);
    assert.equal(firstBody.account, "reader");
    assert.equal(firstBody.item.href, "/books/campus-mathematical-analysis/04-sequences/#card-s1a2b3-ex-1");
    assert.equal(firstBody.item.available, true);

    // Idempotent PUT updates metadata without changing original createdAt.
    const updated = await f.reader.call("/api/favorite-cards", "PUT", {
      account: "reader",
      book: "campus-mathematical-analysis",
      chapter: "04-sequences",
      cardKey: "card-s1a2b3-ex-1",
      cardTitle: "例 1 · 有理分式放大（修订）",
      cardKind: "example",
      excerpt: "修订摘要",
    });
    assert.equal(updated.status, 200);
    const updatedBody = (await updated.json()) as { item: { createdAt: number; cardTitle: string } };
    assert.equal(updatedBody.item.createdAt, firstBody.item.createdAt);
    assert.equal(updatedBody.item.cardTitle, "例 1 · 有理分式放大（修订）");

    // Second card in another course.
    const second = await f.reader.call("/api/favorite-cards", "PUT", {
      book: "campus-discrete-mathematics",
      chapter: "01-logic",
      cardKey: "card-top-pit-1",
      cardTitle: "易错点 · 蕴含真值表",
      cardKind: "pitfall",
      excerpt: "前件为假时蕴含恒为真",
    });
    assert.equal(second.status, 200);

    // Filter by book/chapter/kind.
    const byChapter = await (
      await f.reader.call("/api/favorite-cards?book=campus-mathematical-analysis&chapter=04-sequences")
    ).json() as { account: string; items: { cardKey: string }[] };
    assert.equal(byChapter.account, "reader");
    assert.deepEqual(byChapter.items.map((item) => item.cardKey), ["card-s1a2b3-ex-1"]);

    const byKind = await (
      await f.reader.call("/api/favorite-cards?kind=pitfall")
    ).json() as { items: { cardKey: string }[] };
    assert.deepEqual(byKind.items.map((item) => item.cardKey), ["card-top-pit-1"]);

    // Account mismatch returns 409 ACCOUNT_CHANGED.
    assert.equal((await f.other.call("/api/favorite-cards?account=reader")).status, 409);
    assert.equal(
      (
        await f.other.call("/api/favorite-cards", "PUT", {
          account: "reader",
          book: "campus-mathematical-analysis",
          chapter: "04-sequences",
          cardKey: "card-s1a2b3-ex-1",
          cardTitle: "test",
          cardKind: "example",
          excerpt: "",
        })
      ).status,
      409,
    );

    // Account isolation: other user sees empty list and cannot delete reader's card.
    const otherList = await (await f.other.call("/api/favorite-cards")).json() as { items: unknown[] };
    assert.deepEqual(otherList.items, []);
    const otherDel = await f.other.call("/api/favorite-cards", "DELETE", {
      book: "campus-mathematical-analysis",
      chapter: "04-sequences",
      cardKey: "card-s1a2b3-ex-1",
    });
    assert.equal(otherDel.status, 200);
    assert.equal(((await otherDel.json()) as { removed: boolean }).removed, false);

    // Retired chapter row stored in D1 surfaces as unavailable (`href: null`) and can still be deleted.
    await f.db
      .prepare(
        "INSERT INTO favorite_cards(user_id,book,chapter,card_key,card_title,card_kind,excerpt,created_at) VALUES(?,?,?,?,?,?,?,?)",
      )
      .bind(
        "reader",
        "campus-basic-physics",
        "99-retired-chapter",
        "card-old-1",
        "旧定理",
        "theorem",
        "旧摘要",
        Date.now(),
      )
      .run();

    const allReader = await (await f.reader.call("/api/favorite-cards")).json() as {
      items: { cardKey: string; href: string | null; available: boolean }[];
    };
    const retired = allReader.items.find((item) => item.cardKey === "card-old-1");
    assert.ok(retired);
    assert.equal(retired.href, null);
    assert.equal(retired.available, false);

    // Delete retired card via query params.
    const delRetired = await f.reader.call(
      "/api/favorite-cards?book=campus-basic-physics&chapter=99-retired-chapter&cardKey=card-old-1",
      "DELETE",
    );
    assert.equal(delRetired.status, 200);
    assert.equal(((await delRetired.json()) as { removed: boolean }).removed, true);

    // Delete active card via JSON body, then idempotent repeat delete.
    const delActive = await f.reader.call("/api/favorite-cards", "DELETE", {
      book: "campus-mathematical-analysis",
      chapter: "04-sequences",
      cardKey: "card-s1a2b3-ex-1",
    });
    assert.equal(delActive.status, 200);
    assert.equal(((await delActive.json()) as { removed: boolean }).removed, true);

    const delRepeat = await f.reader.call("/api/favorite-cards", "DELETE", {
      book: "campus-mathematical-analysis",
      chapter: "04-sequences",
      cardKey: "card-s1a2b3-ex-1",
    });
    assert.equal(delRepeat.status, 200);
    assert.equal(((await delRepeat.json()) as { removed: boolean }).removed, false);
  } finally {
    await f.mf.dispose();
  }
});

test("favorite-cards works for legacy accounts and cascades cleanly when an account is deleted", async () => {
  const f = await fixture();
  try {
    // Both legacy and other save a knowledge card.
    for (const client of [f.legacy, f.other]) {
      const res = await client.call("/api/favorite-cards", "PUT", {
        book: "campus-cpp-programming",
        chapter: "01-basics",
        cardKey: "card-cpp-1",
        cardTitle: "易错点 · 整数溢出",
        cardKind: "pitfall",
        excerpt: "有符号整数溢出属于未定义行为",
      });
      assert.equal(res.status, 200);
    }

    // Legacy user deletes their account.
    const deleted = await f.legacy.call("/api/account/delete", "POST", { currentPassword: "test123" });
    assert.equal(deleted.status, 200);

    // Legacy user's favorite_cards rows are gone; other user's row remains untouched.
    const legacyRows = await f.db
      .prepare("SELECT count(*) AS n FROM favorite_cards WHERE user_id='legacy'")
      .first<{ n: number }>();
    const otherRows = await f.db
      .prepare("SELECT count(*) AS n FROM favorite_cards WHERE user_id='other'")
      .first<{ n: number }>();
    assert.equal(legacyRows?.n, 0);
    assert.equal(otherRows?.n, 1);

    // Deleted session is immediately rejected.
    assert.equal((await f.legacy.call("/api/favorite-cards", "GET")).status, 401);
  } finally {
    await f.mf.dispose();
  }
});

test("question review is private, account scoped and returns only the requested slice", async () => {
  const f = await fixture();
  try {
    const path = "/api/question?book=campus-mathematical-analysis&chapter=04-sequences&key=card-q-1&account=reader";
    await f.db.prepare("INSERT INTO content_entries VALUES(?,?,?)").bind(testContentVersion,
      "chapters/campus-mathematical-analysis/04-sequences",
      JSON.stringify({versions:{zh:{body:"共享甲乙解略",questions:[
        {key:"card-q-1",common:[0,2],start:3,answer:4,end:5},
      ]}}})).run();
    assert.equal((await f.anon.call(path)).status,401);
    assert.equal((await f.other.call(path)).status,409);
    const res = await f.reader.call(path);
    assert.equal(res.status,200);
    assert.match(res.headers.get("Cache-Control") ?? "",/private, no-store/);
    assert.deepEqual(await res.json(),{lang:"zh",prompt:"共享\n\n乙",answer:"解"});
    assert.equal((await f.reader.call(path.replace("card-q-1","card-missing"))).status,404);
  } finally { await f.mf.dispose(); }
});
