import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

import { hashPassword } from "../password";
import type { ReadingAnnotation } from "../../lib/reading-annotation-types";

const origin = "https://annotations.test";
const book = "agent-engineering";
const chapter = "01-image-prompting";
const path = `/api/reading-annotations?book=${book}&chapter=${chapter}`;
const migrationFiles = [
  "0001_auth.sql", "0002_content.sql", "0003_reader_interactions.sql",
  "0004_recoverable_invites.sql", "0005_submissions.sql", "0006_community_replies.sql",
  "0007_reading_state.sql", "0008_account_thread_and_review_safety.sql",
  "0009_highlight_anchors_and_donation_records.sql", "0010_password_change_challenges.sql",
  "0011_reading_annotations.sql", "0012_reading_annotation_titles.sql", "0014_donation_message.sql",
  "0015_favorite_cards.sql",
];

type Client = { call(path: string, data?: unknown): Promise<Response> };

async function fixture() {
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    scriptPath: "out/_worker.js",
    compatibilityDate: "2026-11-04",
    compatibilityFlags: ["nodejs_compat"],
    d1Databases: { DB: "reading-annotations" },
    serviceBindings: { ASSETS: () => new Response("PAGE") },
  }));
  const db = await mf.getD1Database("DB");
  for (const file of migrationFiles) {
    const sql = await readFile("backend/migrations/" + file, "utf8");
    for (const statement of sql.split(/;(?=\s*(?:CREATE|ALTER|PRAGMA|DROP|$))/))
      if (statement.trim()) await db.prepare(statement.trim()).run();
  }
  const passwordHash = await hashPassword("test123");
  for (const id of ["reader", "other"])
    await db.prepare(
      "INSERT INTO users(id,username,password_hash,nickname,reason,role,status,created_at) VALUES(?,?,?,'name','test','user','approved',unixepoch())",
    ).bind(id, id, passwordHash).run();
  function client(name: string): Client {
    let cookie = "";
    return {
      async call(path: string, data?: unknown) {
        const method = data === undefined ? "GET" : "POST";
        const headers: Record<string, string> = { Cookie: cookie };
        if (data !== undefined) {
          const csrf = await mf.dispatchFetch(origin + "/api/auth/csrf");
          const token = (await csrf.json() as { token: string }).token;
          headers.Cookie = [cookie, csrf.headers.get("set-cookie")!.split(";")[0]].join("; ");
          headers.Origin = origin;
          headers["X-CSRF-Token"] = token;
          headers["Content-Type"] = "application/json";
        }
        const response = await mf.dispatchFetch(origin + path, {
          method,
          headers,
          body: data === undefined ? undefined : JSON.stringify(data),
        });
        const set = response.headers.get("set-cookie");
        if (set?.startsWith("__Host-lovismind-session=")) cookie = set.split(";")[0];
        return response;
      },
    };
  }
  const reader = client("reader"), other = client("other");
  for (const [instance, name] of [[reader, "reader"], [other, "other"]] as const)
    assert.equal((await instance.call("/api/auth/login", { username: name, password: "test123" })).status, 200);
  return { mf, db, reader, other };
}

function anchor(overrides: Record<string, unknown> = {}) {
  return {
    view: "zh",
    start: 12,
    quote: "原文摘录",
    prefix: "前文",
    suffix: "后文",
    format: 1,
    ...overrides,
  };
}

function createPayload(options: {
  id?: string;
  operationId?: string;
  account?: string;
  anchor?: Record<string, unknown>;
  excerpt?: string;
  sourceVersion?: string;
  markdown?: string;
  title?: string;
} = {}) {
  return {
    account: options.account ?? "reader",
    book,
    chapter,
    operationId: options.operationId ?? crypto.randomUUID(),
    action: "create",
    annotation: {
      id: options.id ?? crypto.randomUUID(),
      anchor: anchor(options.anchor),
      excerpt: options.excerpt ?? "摘录",
      sourceVersion: options.sourceVersion ?? "v1",
      markdown: options.markdown ?? "我的批注",
      title: options.title,
    },
  };
}

function updatePayload(id: string, revision: number, options: {
  operationId?: string; account?: string; markdown?: string; title?: string;
} = {}) {
  return {
    account: options.account ?? "reader",
    book,
    chapter,
    operationId: options.operationId ?? crypto.randomUUID(),
    action: "update",
    id,
    revision,
    markdown: options.markdown ?? "更新后的批注",
    title: options.title,
  };
}

function deletePayload(id: string, revision: number, options: {
  operationId?: string; account?: string;
} = {}) {
  return {
    account: options.account ?? "reader",
    book,
    chapter,
    operationId: options.operationId ?? crypto.randomUUID(),
    action: "delete",
    id,
    revision,
  };
}

test("annotations are private to their owner and follow the reading-state auth conventions", async () => {
  const f = await fixture();
  try {
    assert.equal((await f.mf.dispatchFetch(origin + path)).status, 401);
    const noCsrf = await f.mf.dispatchFetch(origin + "/api/reading-annotations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(createPayload()),
    });
    assert.equal(noCsrf.status, 403);

    const id = crypto.randomUUID();
    const created = await f.reader.call("/api/reading-annotations", createPayload({ id }));
    assert.equal(created.status, 200);
    const annotation = (await created.json() as { annotation: ReadingAnnotation }).annotation;
    assert.deepEqual(annotation, {
      id,
      anchor: { view: "zh", start: 12, quote: "原文摘录", prefix: "前文", suffix: "后文", format: 1 },
      excerpt: "摘录",
      sourceVersion: "v1",
      markdown: "我的批注",
      revision: 1,
      createdAt: annotation.createdAt,
      updatedAt: annotation.updatedAt,
    });
    assert.equal(typeof annotation.createdAt, "number");
    assert.equal(typeof annotation.updatedAt, "number");

    const mine = await f.reader.call(path);
    assert.equal(mine.status, 200);
    assert.equal(mine.headers.get("Cache-Control"), "private, no-store");
    assert.deepEqual(await mine.json(), { account: "reader", annotations: [annotation] });

    const theirs = await f.other.call(path);
    assert.deepEqual(await theirs.json(), { account: "other", annotations: [] });
    assert.equal((await f.other.call("/api/reading-annotations", updatePayload(id, 1, { account: "other" }))).status, 404);
    assert.equal((await f.other.call("/api/reading-annotations", deletePayload(id, 1, { account: "other" }))).status, 404);

    // Note ids and operation ids are scoped per owner: another reader may use
    // the same values without reading or changing this note.
    assert.equal((await f.other.call("/api/reading-annotations", createPayload({ id, account: "other" }))).status, 200);
    const operationId = crypto.randomUUID();
    assert.equal((await f.reader.call("/api/reading-annotations", createPayload({ operationId }))).status, 200);
    assert.equal((await f.other.call(
      "/api/reading-annotations",
      createPayload({ id: crypto.randomUUID(), account: "other", operationId }),
    )).status, 200);
    const readerNote = (await (await f.reader.call(path)).json() as { annotations: ReadingAnnotation[] }).annotations
      .find((item) => item.id === id)!;
    assert.equal(readerNote.markdown, "我的批注");

    const rename = await f.reader.call("/api/reading-annotations", updatePayload(id, 1, { title: "  线性变换  " }));
    assert.equal((await rename.json() as { annotation: ReadingAnnotation }).annotation.title, "线性变换");
    const unmodified = await f.reader.call("/api/reading-annotations", updatePayload(id, 2));
    assert.equal((await unmodified.json() as { annotation: ReadingAnnotation }).annotation.title, "线性变换");
    const cleared = await f.reader.call("/api/reading-annotations", updatePayload(id, 3, { title: "" }));
    assert.equal((await cleared.json() as { annotation: ReadingAnnotation }).annotation.title, undefined);

    assert.equal((await f.reader.call(`/api/reading-annotations?book=${book}&chapter=removed-chapter`)).status, 404);
    assert.equal((await f.reader.call(`/api/reading-annotations?book=${book}`)).status, 400);
    assert.equal((await f.reader.call("/api/reading-annotations", createPayload({ account: "other" }))).status, 409);
    assert.equal((await f.reader.call("/api/reading-annotations", createPayload({ anchor: { view: "de" } }))).status, 400);
    const rows = await f.db.prepare(
      "SELECT user_id, count(*) AS n FROM reading_annotations GROUP BY user_id ORDER BY user_id",
    ).all<{ user_id: string; n: number }>();
    assert.deepEqual(rows.results, [{ user_id: "other", n: 2 }, { user_id: "reader", n: 2 }]);
  } finally {
    await f.mf.dispose();
  }
});

test("writes are idempotent, stale revisions conflict, and deletion leaves a hidden tombstone", async () => {
  const f = await fixture();
  try {
    const id = crypto.randomUUID();
    const createOp = crypto.randomUUID();
    assert.equal((await f.reader.call("/api/reading-annotations", createPayload({ id, operationId: createOp }))).status, 200);

    const updateOp = crypto.randomUUID();
    const updated = await f.reader.call(
      "/api/reading-annotations",
      updatePayload(id, 1, { operationId: updateOp, markdown: "第二版" }),
    );
    assert.equal(updated.status, 200);
    const second = (await updated.json() as { annotation: ReadingAnnotation }).annotation;
    assert.equal(second.revision, 2);
    assert.equal(second.markdown, "第二版");

    const replay = await f.reader.call(
      "/api/reading-annotations",
      updatePayload(id, 1, { operationId: updateOp, markdown: "第二版" }),
    );
    assert.equal(replay.status, 200);
    const replayed = (await replay.json() as { annotation: ReadingAnnotation }).annotation;
    assert.equal(replayed.revision, 2);
    assert.equal(replayed.updatedAt, second.updatedAt);
    assert.equal(
      (await f.db.prepare("SELECT revision FROM reading_annotations WHERE user_id='reader' AND id=?")
        .bind(id).first<{ revision: number }>())!.revision,
      2,
    );

    const staleOp = crypto.randomUUID();
    const stale = await f.reader.call("/api/reading-annotations", updatePayload(id, 1, { operationId: staleOp }));
    assert.equal(stale.status, 409);
    assert.equal((await stale.json() as { code: string }).code, "ANNOTATION_CONFLICT");
    // A rejected revision does not claim its operation id; the client may
    // retry the same operation after refreshing the note.
    assert.equal(
      (await f.db.prepare("SELECT count(*) AS n FROM reading_annotation_operations WHERE operation_id=?")
        .bind(staleOp).first<{ n: number }>())!.n,
      0,
    );
    assert.equal(
      (await f.reader.call("/api/reading-annotations", updatePayload(id, 1, { operationId: staleOp }))).status,
      409,
    );

    const deleteOp = crypto.randomUUID();
    const removed = await f.reader.call(
      "/api/reading-annotations",
      deletePayload(id, 2, { operationId: deleteOp }),
    );
    assert.equal(removed.status, 200);
    assert.deepEqual(await removed.json(), { annotation: null });
    assert.deepEqual((await (await f.reader.call(path)).json() as { annotations: unknown[] }).annotations, []);

    // A create retry after a delete returns the tombstone state instead of
    // restoring the cleared note, even when the client uses a fresh operation.
    for (const operationId of [createOp, crypto.randomUUID()]) {
      const retry = await f.reader.call("/api/reading-annotations", createPayload({ id, operationId }));
      assert.equal(retry.status, 200);
      assert.deepEqual(await retry.json(), { annotation: null });
    }
    assert.deepEqual((await (await f.reader.call(path)).json() as { annotations: unknown[] }).annotations, []);
    const tombstone = await f.db.prepare(
      "SELECT deleted,revision,markdown,quote,excerpt FROM reading_annotations WHERE user_id='reader' AND id=?",
    ).bind(id).first<{ deleted: number; revision: number; markdown: string; quote: string; excerpt: string }>();
    assert.deepEqual(tombstone, { deleted: 1, revision: 3, markdown: "", quote: "", excerpt: "" });

    assert.equal((await f.reader.call("/api/reading-annotations", updatePayload(id, 3))).status, 409);
    const repeatedDelete = await f.reader.call("/api/reading-annotations", deletePayload(id, 3));
    assert.equal(repeatedDelete.status, 200);
    assert.deepEqual(await repeatedDelete.json(), { annotation: null });

    const mismatched = await f.reader.call(
      "/api/reading-annotations",
      createPayload({ operationId: createOp }),
    );
    assert.equal(mismatched.status, 400);
    assert.equal((await mismatched.json() as { code: string }).code, "INVALID_ANNOTATION");

    const concurrentOp = crypto.randomUUID();
    const concurrent = await Promise.all([1, 2].map(() => f.reader.call(
      "/api/reading-annotations", createPayload({ operationId: concurrentOp }),
    )));
    assert.deepEqual(concurrent.map(({ status }) => status).sort(), [200, 400]);
    assert.equal((await (await f.reader.call(path)).json() as { annotations: unknown[] }).annotations.length, 1);
  } finally {
    await f.mf.dispose();
  }
});

test("annotation fields enforce byte, character and request-size limits", async () => {
  const f = await fixture();
  try {
    const accepted = await f.reader.call("/api/reading-annotations", createPayload({
      markdown: "注".repeat(2000),
      excerpt: "摘".repeat(1000),
      sourceVersion: "v".repeat(128),
      anchor: {
        quote: "引".repeat(1000),
        prefix: "前".repeat(32),
        suffix: "后".repeat(32),
        heading: "标".repeat(250),
      },
    }));
    assert.equal(accepted.status, 200);
    const kept = (await accepted.json() as { annotation: ReadingAnnotation }).annotation;
    assert.equal(kept.markdown.length, 2000);
    assert.equal(kept.anchor.heading?.length, 250);

    const invalid = [
      createPayload({ markdown: "注".repeat(2001) }),
      createPayload({ markdown: "😀".repeat(1501) }),
      createPayload({ anchor: { quote: "引".repeat(1001) } }),
      createPayload({ excerpt: "摘".repeat(1001) }),
      createPayload({ sourceVersion: "v".repeat(129) }),
      createPayload({ anchor: { prefix: "前".repeat(33) } }),
      createPayload({ anchor: { suffix: "后".repeat(33) } }),
      createPayload({ anchor: { heading: "标".repeat(251) } }),
      createPayload({ anchor: { quote: "   " } }),
      createPayload({ anchor: { start: -1 } }),
      createPayload({ anchor: { start: 10_000_001 } }),
      createPayload({ anchor: { format: 0 } }),
    ];
    for (const payload of invalid) {
      const response = await f.reader.call("/api/reading-annotations", payload);
      assert.equal(response.status, 400, JSON.stringify(payload).slice(0, 120));
      assert.equal((await response.json() as { code: string }).code, "INVALID_ANNOTATION");
    }

    const oversized = await f.reader.call("/api/reading-annotations", {
      ...createPayload(),
      pad: "x".repeat(17_000),
    });
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json() as { code: string }).code, "BODY_TOO_LARGE");
  } finally {
    await f.mf.dispose();
  }
});

test("the library follows chapter moves, keeps unavailable notes readable and supports owner removal", async () => {
  const f = await fixture();
  try {
    const oldId = crypto.randomUUID();
    const removedId = crypto.randomUUID();
    for (const [slug, id] of [["image-generation-workflows", oldId], ["retired-course", removedId]]) {
      await f.db.prepare(`
        INSERT INTO reading_annotations(user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format,
          excerpt,source_version,markdown,revision,created_at,updated_at,deleted,last_operation_id)
        VALUES('reader',?,?,?,'zh',0,'original','','',1,'quote','v1','saved',1,1,1,0,?)
      `).bind(slug, chapter, id, crypto.randomUUID()).run();
    }
    const response = await f.reader.call("/api/reading-annotations/all");
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    const { items } = await response.json() as { items: { id: string; href: string | null; markdown: string }[] };
    assert.equal(items.length, 2);
    assert.equal(items.find(item => item.id === oldId)?.href, `/books/${book}/${chapter}/`);
    assert.equal(items.find(item => item.id === removedId)?.href, null);
    assert.equal(items.find(item => item.id === removedId)?.markdown, "saved");
    const remove = { ...deletePayload(removedId, 1), book: "retired-course" };
    assert.equal((await f.other.call("/api/reading-annotations", { ...remove, account: "other" })).status, 404);
    assert.equal((await f.reader.call("/api/reading-annotations", remove)).status, 200);
    const after = await (await f.reader.call("/api/reading-annotations/all")).json() as { items: { id: string }[] };
    assert.deepEqual(after.items.map(item => item.id), [oldId]);
  } finally { await f.mf.dispose(); }
});

test("active annotations are bounded per chapter and deletion frees capacity", async () => {
  const f = await fixture();
  try {
    const createdAt = Date.now();
    await f.db.batch(Array.from({ length: 99 }, (_, index) => f.db.prepare(`
      INSERT INTO reading_annotations(
        user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format,heading,excerpt,
        source_version,markdown,revision,created_at,updated_at,deleted,last_operation_id)
      VALUES('reader',?,?,?,'zh',?,'q','','',1,NULL,'e','v1','m',1,?,?,0,?)
    `).bind(book, chapter, crypto.randomUUID(), index, createdAt, createdAt, crypto.randomUUID())));

    assert.equal((await f.reader.call("/api/reading-annotations", createPayload())).status, 200);
    const full = await f.reader.call("/api/reading-annotations", createPayload());
    assert.equal(full.status, 409);
    assert.equal((await full.json() as { code: string }).code, "ANNOTATION_LIMIT");

    const seeded = (await f.db.prepare(
      "SELECT id FROM reading_annotations WHERE user_id='reader' AND book=? AND chapter=? LIMIT 1",
    ).bind(book, chapter).first<{ id: string }>())!;
    assert.equal((await f.reader.call("/api/reading-annotations", deletePayload(seeded.id, 1))).status, 200);
    assert.equal((await f.reader.call("/api/reading-annotations", createPayload())).status, 200);
    assert.equal((await f.other.call("/api/reading-annotations", createPayload({ account: "other" }))).status, 200);

    const all = "/api/reading-annotations/all";
    type Page = { account: string; items: { id: string; href: string }[]; next: number | null };
    const first = await (await f.reader.call(all)).json() as Page;
    assert.equal(first.account, "reader");
    assert.ok(first.next);
    const second = await (await f.reader.call(all + "?before=" + first.next)).json() as Page;
    assert.equal(second.next, null);
    const notes = [...first.items, ...second.items];
    assert.equal(new Set(notes.map(note => note.id)).size, 100);
    assert.equal(notes.length, 100);
    assert.ok(notes.every(note => note.id !== seeded.id && note.href === `/books/${book}/${chapter}/`));
    assert.equal(((await (await f.other.call(all + "?account=reader")).json()) as Page).items.length, 1);
    assert.equal((await f.reader.call(all + "?before=-1")).status, 400);
    assert.equal((await f.mf.dispatchFetch(origin + all)).status, 401);
    const active = await f.db.prepare(
      "SELECT count(*) AS n FROM reading_annotations WHERE user_id='reader' AND book=? AND chapter=? AND deleted=0",
    ).bind(book, chapter).first<{ n: number }>();
    assert.equal(active!.n, 100);
  } finally {
    await f.mf.dispose();
  }
});
