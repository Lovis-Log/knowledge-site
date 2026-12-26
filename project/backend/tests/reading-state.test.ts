import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { setImmediate } from "node:timers/promises";

import { ApiError } from "../../lib/api";
import {
  classifyReadingFailure,
  nextObservedAt,
  readingRetryDelay,
} from "../../lib/reading-queue-policy";
import { enqueueHighlight, replayHighlightWrites } from "../../lib/reading-highlight-queue";
import { queueReadingWrite } from "../../lib/reading-state-client";
import { clearOldHistory, previousMonth, getReadingHistory, getReadingState } from "../reading-state";
import type { ReadingProgressEntry } from "../../lib/reading-state-types";

test("highlight and progress failures separate auth, account, terminal and transient", () => {
  assert.equal(classifyReadingFailure(new ApiError(401, "UNAUTHENTICATED", "sign in")), "auth");
  assert.equal(classifyReadingFailure(new ApiError(403, "FORBIDDEN", "no")), "auth");
  assert.equal(classifyReadingFailure(new ApiError(409, "ACCOUNT_CHANGED", "switched")), "account");
  assert.equal(classifyReadingFailure(new ApiError(409, "HIGHLIGHT_LIMIT", "full")), "terminal");
  assert.equal(classifyReadingFailure(new ApiError(404, "NOT_FOUND", "gone")), "terminal");
  assert.equal(classifyReadingFailure(new ApiError(400, "INVALID_READING_STATE", "bad")), "terminal");
  assert.equal(classifyReadingFailure(new ApiError(429, "RESOURCE_LIMITED", "slow")), "transient");
  assert.equal(classifyReadingFailure(new ApiError(503, "SERVICE_UNAVAILABLE", "down")), "transient");
  assert.equal(classifyReadingFailure(new Error("offline")), "transient");
});

test("retry backoff grows and stays bounded", () => {
  const delays = [1, 2, 3, 4, 5, 6, 7].map(readingRetryDelay);
  assert.deepEqual(delays, [2000, 5000, 15000, 30000, 60000, 120000, 120000]);
  assert.equal(readingRetryDelay(0), 2000);
});

test("observed time stays monotonic when the device clock runs behind", () => {
  assert.equal(nextObservedAt(0, 1000), 1000);
  assert.equal(nextObservedAt(5000, 1000), 5001);
  assert.equal(nextObservedAt(5000, 9000), 9000);
});

function sqliteDb(sqlite: DatabaseSync) {
  return {
    prepare(sql: string) {
      return {
        bind(...parameters: SQLInputValue[]) {
          return { async all() { return { results: sqlite.prepare(sql).all(...parameters) }; } };
        },
      };
    },
  };
}

test("recent reading filters retired chapters before limiting the list", async () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    sqlite.exec(`CREATE TABLE reading_progress (
      user_id TEXT, book TEXT, chapter TEXT, resume REAL, furthest REAL, observed_at INTEGER, last_read_at INTEGER
    )`);
    const insert = sqlite.prepare("INSERT INTO reading_progress VALUES(?, 'book', ?, 10, 20, ?, ?)");
    for (let i = 0; i < 50; i++) insert.run("account", "retired-" + i, i + 100, i + 100);
    for (let i = 0; i < 10; i++) insert.run("account", "available-" + i, i, i);
    insert.run("other", "available-9", 500, 500);
    const db = sqliteDb(sqlite);
    const paths = JSON.stringify(Array.from({ length: 10 }, (_, i) => "book/available-" + i));
    const buckets = JSON.stringify(Object.fromEntries(
      Array.from({ length: 10 }, (_, i) => ["book/available-" + i, "book:group-" + i]),
    ));
    const state = await getReadingState(db as never, "account", null, paths, buckets);
    assert.equal(state.progress.length, 8);
    assert.equal(state.progress[0]?.chapter, "available-9");
    assert.equal(state.progress[0]?.lastReadAt, 9);
    assert.equal(state.progress.at(-1)?.chapter, "available-2");
  } finally {
    sqlite.close();
  }
});

test("recent reading deduplicates by book group while keeping course and homework apart", async () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    sqlite.exec(`CREATE TABLE reading_progress (
      user_id TEXT, book TEXT, chapter TEXT, resume REAL, furthest REAL, observed_at INTEGER, last_read_at INTEGER
    )`);
    const insert = sqlite.prepare("INSERT INTO reading_progress VALUES(?, ?, ?, 10, 20, ?, ?)");
    insert.run("account", "campus", "c1", 100, 100);
    insert.run("account", "campus", "c2", 90, 90);
    insert.run("account", "campus", "h1", 80, 80);
    insert.run("account", "campus", "h2", 70, 70);
    insert.run("account", "other", "o1", 50, 50);
    insert.run("account", "campus", "retired", 200, 200);
    const db = sqliteDb(sqlite);
    const paths = JSON.stringify(["campus/c1", "campus/c2", "campus/h1", "campus/h2", "other/o1"]);
    const buckets = JSON.stringify({
      "campus/c1": "campus:course",
      "campus/c2": "campus:course",
      "campus/h1": "campus:homework",
      "campus/h2": "campus:homework",
      "other/o1": "other:default",
    });
    // Retired chapter is filtered before bucket ranking even though it is newest.
    const state = await getReadingState(db as never, "account", null, paths, buckets);
    assert.deepEqual(state.progress.map((entry) => entry.chapter), ["c1", "h1", "o1"]);
    // Without explicit buckets, fallback partitions by book.
    const fallback = await getReadingState(db as never, "account", null, paths);
    assert.deepEqual(fallback.progress.map((entry) => entry.chapter), ["c1", "o1"]);
  } finally {
    sqlite.close();
  }
});

function historyFixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE reading_progress (
    user_id TEXT, book TEXT, chapter TEXT, resume REAL, furthest REAL, observed_at INTEGER, last_read_at INTEGER
  )`);
  sqlite.exec("CREATE TABLE reading_history_cutoffs (user_id TEXT PRIMARY KEY, visible_from INTEGER NOT NULL)");
  return sqlite;
}

function historyDb(sqlite: DatabaseSync) {
  return {
    prepare(sql: string) {
      const prepared = sqlite.prepare(sql);
      return {
        bind(...parameters: SQLInputValue[]) {
          return { async run() { return prepared.run(...parameters); }, async all() { return { results: prepared.all(...parameters) as Record<string, unknown>[] }; } };
        },
      };
    },
  };
}

const historyFail = (status: number, code: string, message: string): never => {
  throw new ApiError(status, code, message);
};

test("reading history paginates stably across identical timestamps", async () => {
  const sqlite = historyFixture();
  try {
    const insert = sqlite.prepare("INSERT INTO reading_progress VALUES(?, ?, ?, 10, 20, ?, ?)");
    // Identical timestamps across books and chapters plus older rows.
    insert.run("account", "alpha", "c0", 300, 300);
    insert.run("account", "alpha", "c1", 100, 100);
    insert.run("account", "alpha", "c2", 100, 100);
    insert.run("account", "beta", "c1", 100, 100);
    insert.run("account", "beta", "c2", 100, 100);
    insert.run("account", "gamma", "c1", 50, 50);
    insert.run("account", "alpha", "gone", 400, 400);
    insert.run("other", "alpha", "c1", 500, 500);
    const db = historyDb(sqlite);
    const available = JSON.stringify([
      "alpha/c0", "alpha/c1", "alpha/c2", "beta/c1", "beta/c2", "gamma/c1", "alpha/c0",
    ]);
    const seen: string[] = [];
    let before: string | null = null;
    let pages = 0;
    const expectedOrder = [
      "alpha/c0", "alpha/c1", "alpha/c2", "beta/c1", "beta/c2", "gamma/c1",
    ];
    while (true) {
      const page = await getReadingHistory(db as never, "account", available, { before, limit: 2 }, historyFail);
      if (!before) {
        assert.equal(page.total, 6);
        assert.deepEqual(page.books?.map(({ book, count }) => ({ book, count })), [
          { book: "alpha", count: 3 },
          { book: "beta", count: 2 },
          { book: "gamma", count: 1 },
        ]);
        assert.equal(page.books?.[0]?.latestAt, 300);
      } else {
        assert.equal(page.books, undefined);
        assert.equal(page.total, undefined);
      }
      seen.push(...page.items.map((entry) => `${entry.book}/${entry.chapter}`));
      pages++;
      if (!page.next) break;
      before = page.next;
      assert.ok(pages < 10);
    }
    assert.deepEqual(seen, expectedOrder);
    assert.equal(new Set(seen).size, seen.length);
  } finally {
    sqlite.close();
  }
});

test("reading history filters retired chapters, books and plain cursors", async () => {
  const sqlite = historyFixture();
  try {
    const insert = sqlite.prepare("INSERT INTO reading_progress VALUES(?, ?, ?, 10, 20, ?, ?)");
    insert.run("account", "alpha", "c1", 100, 100);
    insert.run("account", "alpha", "c2", 90, 90);
    insert.run("account", "beta", "c1", 80, 80);
    insert.run("account", "alpha", "retired", 200, 200);
    const db = historyDb(sqlite);
    const available = JSON.stringify(["alpha/c1", "alpha/c2", "beta/c1"]);
    const all = await getReadingHistory(db as never, "account", available, { limit: 20 }, historyFail);
    assert.deepEqual(all.items.map((entry) => `${entry.book}/${entry.chapter}`), ["alpha/c1", "alpha/c2", "beta/c1"]);
    assert.equal(all.next, null);
    assert.equal(all.total, 3);

    const filtered = await getReadingHistory(db as never, "account", available, { book: "alpha", limit: 20 }, historyFail);
    assert.deepEqual(filtered.items.map((entry) => `${entry.book}/${entry.chapter}`), ["alpha/c1", "alpha/c2"]);
    assert.equal(filtered.books, undefined);
    assert.equal(filtered.total, undefined);

    const plain = await getReadingHistory(db as never, "account", available, { before: "100", limit: 1 }, historyFail);
    assert.deepEqual(plain.items.map((entry) => `${entry.book}/${entry.chapter}`), ["alpha/c2"]);
    assert.equal(plain.next, "90:alpha/c2");
    assert.equal(plain.books, undefined);

    const page = await getReadingHistory(db as never, "account", available, { before: "90:alpha/c2", limit: 20 }, historyFail);
    assert.deepEqual(page.items.map((entry) => `${entry.book}/${entry.chapter}`), ["beta/c1"]);
    assert.equal(page.next, null);
  } finally {
    sqlite.close();
  }
});

test("reading history rejects invalid cursors and pagination limits", async () => {
  const sqlite = historyFixture();
  try {
    const db = historyDb(sqlite);
    const available = JSON.stringify(["alpha/c1"]);
    for (const before of ["abc", "1:alpha", "1:alpha/", "1:/c1", "1:alpha /c1", "-1", "1.5", "99999999999999999999"]) {
      await assert.rejects(
        () => getReadingHistory(db as never, "account", available, { before, limit: 20 }, historyFail),
        (error: unknown) => error instanceof ApiError && error.status === 400 && error.code === "INVALID_CURSOR",
        before,
      );
    }
    for (const limit of [0, 51, -1, 2.5, Number.NaN]) {
      await assert.rejects(
        () => getReadingHistory(db as never, "account", available, { limit }, historyFail),
        (error: unknown) => error instanceof ApiError && error.status === 400 && error.code === "INVALID_READING_STATE",
        String(limit),
      );
    }
  } finally {
    sqlite.close();
  }
});

test("in-memory bucket map and chapter set fast paths match SQL deduplication and pagination", async () => {
  const sqlite = historyFixture();
  try {
    const insert = sqlite.prepare("INSERT INTO reading_progress VALUES(?, ?, ?, 15, 30, ?, ?)");
    insert.run("account", "math", "ch-01", 10, 10);
    insert.run("account", "math", "ch-02", 40, 40);
    insert.run("account", "math", "hw-01", 30, 30);
    insert.run("account", "math", "retired", 99, 99);
    insert.run("account", "cs", "ch-01", 30, 30);
    const db = historyDb(sqlite);
    const buckets = {
      "math/ch-01": "math:course",
      "math/ch-02": "math:course",
      "math/hw-01": "math:homework",
      "cs/ch-01": "cs:default",
    };
    const recent = await getReadingState(db as never, "account", null, undefined, buckets);
    assert.deepEqual(
      recent.progress.map((entry) => `${entry.book}/${entry.chapter}`),
      ["math/ch-02", "cs/ch-01", "math/hw-01"],
    );

    const availableSet = new Set(Object.keys(buckets));
    const page1 = await getReadingHistory(db as never, "account", availableSet, { limit: 2 }, historyFail);
    assert.deepEqual(page1.items.map((entry) => `${entry.book}/${entry.chapter}`), ["math/ch-02", "cs/ch-01"]);
    assert.equal(page1.total, 4);
    assert.deepEqual(page1.books, [
      { book: "math", count: 3, latestAt: 40 },
      { book: "cs", count: 1, latestAt: 30 },
    ]);
    assert.equal(page1.next, "30:cs/ch-01");

    const page2 = await getReadingHistory(db as never, "account", availableSet, { before: page1.next, limit: 2 }, historyFail);
    assert.deepEqual(page2.items.map((entry) => `${entry.book}/${entry.chapter}`), ["math/hw-01", "math/ch-01"]);
    assert.equal(page2.next, null);
  } finally {
    sqlite.close();
  }
});

test("a chapter target is not replaced by recent fallback candidates", async () => {
  const rows: ReadingProgressEntry[] = [{
    book: "book", chapter: "open", resume: 40, furthest: 60, observedAt: 10, lastReadAt: 10,
  }];
  let sql = "";
  const db = {
    prepare(query: string) {
      sql = query;
      return {
        bind() {
          return {
            async all() { return { results: rows }; },
          };
        },
      };
    },
  };
  const state = await getReadingState(db as never, "account", { book: "book", chapter: "open" });
  assert.match(sql, /AND chapter=\?/);
  assert.deepEqual(state.progress, rows);
});

test("highlight writes survive failure and replay in order only for their owner", async () => {
  const originalFetch = globalThis.fetch;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map<string, string>();
  const target = { account: "reader", book: "notes", chapter: "one" };
  const mark = { id: "mark", view: "zh", start: 1, quote: "quoted", prefix: "", suffix: "" } as const;
  const applied: string[] = [];
  let session = "reader";
  let online = false;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      get length() { return values.size; },
      key: (index: number) => [...values.keys()][index] ?? null,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });
  globalThis.fetch = async (path, init) => {
    if (path === "/api/auth/csrf") return Response.json({ token: "1".repeat(64) });
    const write = JSON.parse(String(init?.body));
    if (!online) return Response.json({ code: "SERVICE_UNAVAILABLE" }, { status: 503 });
    if (write.account !== session) return Response.json({ code: "ACCOUNT_CHANGED" }, { status: 409 });
    applied.push(write.action);
    return Response.json({ ok: true });
  };
  try {
    assert.equal(enqueueHighlight(target, { action: "highlight", mark }), true);
    assert.equal(enqueueHighlight(target, { action: "remove-highlight", id: mark.id }), true);
    await setImmediate();
    assert.equal(values.size, 2);
    online = true;
    session = "different-reader";
    await replayHighlightWrites(target, true);
    assert.equal(values.size, 2);
    assert.deepEqual(applied, []);
    session = target.account;
    await replayHighlightWrites(target, true);
    assert.equal(values.size, 0);
    assert.deepEqual(applied, ["highlight", "remove-highlight"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("chapter opens survive a failed write and retry with the original time", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const records = new Map<string, string>();
  const window = new EventTarget();
  Object.defineProperty(globalThis, "window", { configurable: true, value: window });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => records.set(key, value),
    removeItem: (key: string) => records.delete(key),
  } });
  const requests: unknown[] = [];
  const saved: string[] = [];
  window.addEventListener("lovismind:reading-position-saved", (event) => saved.push((event as CustomEvent<string>).detail));
  t.mock.method(globalThis, "fetch", async (path, init) => {
    if (path === "/api/auth/csrf") return Response.json({ token: "1".repeat(64) });
    requests.push(JSON.parse(String(init?.body)));
    return requests.length === 1
      ? Response.json({ code: "SERVICE_UNAVAILABLE" }, { status: 503 })
      : Response.json({ ok: true });
  });
  try {
    const entry = { book: "notes", chapter: "one", openedAt: 1234 };
    queueReadingWrite("reader", entry);
    await setImmediate();
    assert.deepEqual([...records.values()].map((raw) => JSON.parse(raw)), [entry]);
    assert.deepEqual(saved, []);
    t.mock.timers.tick(readingRetryDelay(1));
    await setImmediate();
    const expected = { ...entry, account: "reader", action: "open" };
    assert.deepEqual(requests, [expected, expected]);
    assert.equal(records.size, 0);
    assert.deepEqual(saved, [entry.book]);
  } finally {
    if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("history cleanup keeps the calendar boundary, other readers and all progress", async () => {
  const sql = historyFixture();
  try {
    const now = Date.parse("2024-03-31T01:00:00+08:00");
    const cutoff = previousMonth(now);
    assert.equal(cutoff, Date.parse("2024-02-29T01:00:00+08:00"));
    const db = historyDb(sql) as never;
    const add = sql.prepare("INSERT INTO reading_progress VALUES(?, 'b', ?, 40, 70, 100, ?)");
    add.run("one", "old", cutoff - 1);
    add.run("one", "edge", cutoff);
    add.run("two", "old", cutoff - 1);
    await clearOldHistory(db, "one", now);
    for (const available of [new Set(["b/old", "b/edge"]), JSON.stringify(["b/old", "b/edge"])]) {
      const page = await getReadingHistory(db, "one", available, {}, historyFail);
      assert.equal(page.total, 1);
      assert.equal(page.books?.[0].count, 1);
      assert.equal(page.items[0].chapter, "edge");
      assert.equal((await getReadingHistory(db, "two", available, {}, historyFail)).total, 1);
      assert.equal((await getReadingHistory(db, "one", available, { book: "b", before: String(cutoff) }, historyFail)).items.length, 0);
    }
    const state = await getReadingState(db, "one", { book: "b", chapter: "" });
    assert.equal(state.progress.find(row => row.chapter === "old")?.resume, 40);
    assert.equal(state.progress.find(row => row.chapter === "old")?.furthest, 70);
    sql.prepare("UPDATE reading_progress SET last_read_at=? WHERE user_id='one'").run(now);
    assert.equal((await getReadingHistory(db, "one", new Set(["b/old", "b/edge"]), {}, historyFail)).total, 2);
  } finally { sql.close(); }
});
