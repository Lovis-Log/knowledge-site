import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { getAllBooks } from "../../content/index";
import {
  chapterMoveStatements,
  chapterMoves,
  chapterTarget,
  legacyChapterRedirect,
} from "../../lib/chapter-moves";

test("cli-vs-gui moves to the third personal-selection chapter without changing slugs", () => {
  const books = getAllBooks();
  const personal = books.find((book) => book.slug === "personal-selection");
  const society = books.find((book) => book.slug === "society-and-reasoning");
  assert.ok(personal);
  assert.ok(society);

  assert.deepEqual(
    personal.chapters.slice(0, 10).map((chapter) => chapter.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  assert.deepEqual(
    personal.chapters.slice(0, 4).map((chapter) => chapter.slug),
    [
      "01-articulate-frameworks",
      "02-jensen-huang-mindset",
      "01-cli-vs-gui",
      "03-jensen-huang-cmu-commencement",
    ],
  );
  assert.equal(
    society.chapters.some((chapter) => chapter.slug === "01-cli-vs-gui"),
    false,
  );
  assert.equal(
    society.chapters.some((chapter) => chapter.slug === "02-build-it-logic-trap"),
    true,
  );
});

test("llm-knowledge-base chapters relocate into llm-principles and agent-engineering without changing slugs", () => {
  const books = getAllBooks();
  const llm = books.find((book) => book.slug === "llm-principles");
  const agent = books.find((book) => book.slug === "agent-engineering");
  assert.ok(llm);
  assert.ok(agent);
  assert.equal(books.some((book) => book.slug === "llm-knowledge-base"), false);
  assert.equal(books.some((book) => book.slug === "cpp-programming-course"), false);
  assert.equal(llm.chapters.some((chapter) => chapter.slug === "01-karpathy-llm-wiki"), true);
  assert.equal(agent.chapters.some((chapter) => chapter.slug === "03-ai-workflow-hacks"), true);

  assert.deepEqual(chapterTarget("llm-knowledge-base", "01-karpathy-llm-wiki"), {
    book: "llm-principles",
    chapter: "01-karpathy-llm-wiki",
  });
  assert.deepEqual(chapterTarget("llm-knowledge-base", "03-ai-workflow-hacks"), {
    book: "agent-engineering",
    chapter: "03-ai-workflow-hacks",
  });
  assert.equal(
    legacyChapterRedirect("/books/llm-knowledge-base/01-karpathy-llm-wiki/"),
    "/books/llm-principles/01-karpathy-llm-wiki/",
  );
  assert.equal(
    legacyChapterRedirect("/books/llm-knowledge-base/03-ai-workflow-hacks/index.html"),
    "/books/agent-engineering/03-ai-workflow-hacks/index.html",
  );
});

test("chapter aliases only match the moved chapter", () => {
  assert.deepEqual(chapterTarget("society-and-reasoning", "01-cli-vs-gui"), {
    book: "personal-selection",
    chapter: "01-cli-vs-gui",
  });
  assert.deepEqual(chapterTarget("personal-selection", "01-cli-vs-gui"), {
    book: "personal-selection",
    chapter: "01-cli-vs-gui",
  });
  assert.deepEqual(chapterTarget("society-and-reasoning", "02-build-it-logic-trap"), {
    book: "society-and-reasoning",
    chapter: "02-build-it-logic-trap",
  });
});

test("old chapter routes keep directory, file suffixes and query", () => {
  const from = "/books/society-and-reasoning/01-cli-vs-gui";
  const to = "/books/personal-selection/01-cli-vs-gui";
  assert.equal(legacyChapterRedirect(from), `${to}/`);
  assert.equal(legacyChapterRedirect(`${from}/`), `${to}/`);
  assert.equal(legacyChapterRedirect(`${from}/index.html`), `${to}/index.html`);
  assert.equal(legacyChapterRedirect(`${from}/index.txt`, "?_rsc=qa"), `${to}/index.txt?_rsc=qa`);
  assert.equal(
    legacyChapterRedirect(`${from}/__next.books.__d$book.__d$chapter.__PAGE__.txt`, "?_rsc=qa"),
    `${to}/__next.books.__d$book.__d$chapter.__PAGE__.txt?_rsc=qa`,
  );
  assert.equal(legacyChapterRedirect("/books/society-and-reasoning/01-cli-vs-gui-other/"), null);
  assert.equal(legacyChapterRedirect("/books/society-and-reasoning/02-build-it-logic-trap/"), null);
});

test("chapter move statements relocate reader rows and keep the newest progress", () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    sqlite.exec(`
      CREATE TABLE favorites (
        user_id TEXT, book TEXT, chapter TEXT, created_at INTEGER,
        PRIMARY KEY(user_id, book, chapter)
      );
      CREATE TABLE reading_progress (
        user_id TEXT, book TEXT, chapter TEXT, resume REAL, furthest REAL,
        observed_at INTEGER, last_read_at INTEGER,
        PRIMARY KEY(user_id, book, chapter)
      );
      CREATE TABLE reading_highlights (
        user_id TEXT, book TEXT, chapter TEXT, id TEXT, view TEXT, start INTEGER,
        quote TEXT, prefix TEXT, suffix TEXT, anchor_format INTEGER,
        PRIMARY KEY(user_id, book, chapter, id)
      );
      CREATE TABLE reading_annotations (
        user_id TEXT, book TEXT, chapter TEXT, id TEXT, view TEXT, start INTEGER,
        quote TEXT, prefix TEXT, suffix TEXT, anchor_format INTEGER, heading TEXT,
        excerpt TEXT, source_version TEXT, markdown TEXT, revision INTEGER,
        created_at INTEGER, updated_at INTEGER, deleted INTEGER, last_operation_id TEXT,
        PRIMARY KEY(user_id, book, chapter, id)
      );
      CREATE TABLE reading_annotation_operations (
        user_id TEXT, operation_id TEXT, annotation_id TEXT, action TEXT,
        book TEXT, chapter TEXT, created_at INTEGER,
        PRIMARY KEY(user_id, operation_id)
      );
    `);

    const oldBook = "society-and-reasoning";
    const newBook = "personal-selection";
    const chapter = "01-cli-vs-gui";
    sqlite.prepare("INSERT INTO favorites VALUES(?,?,?,?)").run("reader", oldBook, chapter, 10);
    sqlite.prepare("INSERT INTO reading_progress VALUES(?,?,?,?,?,?,?)")
      .run("reader", oldBook, chapter, 40, 60, 10, 10);
    sqlite.prepare("INSERT INTO reading_progress VALUES(?,?,?,?,?,?,?)")
      .run("reader", newBook, chapter, 20, 80, 5, 5);
    sqlite.prepare("INSERT INTO reading_highlights VALUES(?,?,?,?,?,?,?,?,?,?)")
      .run("reader", oldBook, chapter, "highlight", "zh", 1, "q", "", "", 1);
    sqlite.prepare("INSERT INTO reading_annotations VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .run("reader", oldBook, chapter, "annotation", "zh", 1, "q", "", "", 1, null,
        "excerpt", "source", "note", 2, 1, 2, 0, "operation");
    sqlite.prepare("INSERT INTO reading_annotation_operations VALUES(?,?,?,?,?,?,?)")
      .run("reader", "operation", "annotation", "create", oldBook, chapter, 1);

    for (const { sql, params } of chapterMoveStatements(chapterMoves[0], "reader"))
      sqlite.prepare(sql).run(...params);

    assert.equal(
      sqlite.prepare("SELECT count(*) AS n FROM favorites WHERE book=?").get(oldBook)?.n,
      0,
    );
    assert.equal(
      sqlite.prepare("SELECT count(*) AS n FROM favorites WHERE book=? AND chapter=?").get(newBook, chapter)?.n,
      1,
    );
    assert.deepEqual(
      { ...sqlite.prepare("SELECT * FROM reading_progress").get() },
      {
        user_id: "reader", book: newBook, chapter, resume: 40, furthest: 80,
        observed_at: 10, last_read_at: 10,
      },
    );
    assert.equal(
      sqlite.prepare("SELECT count(*) AS n FROM reading_highlights WHERE book=?").get(newBook)?.n,
      1,
    );
    assert.equal(
      sqlite.prepare("SELECT count(*) AS n FROM reading_annotations WHERE book=?").get(newBook)?.n,
      1,
    );
    assert.deepEqual(
      { ...sqlite.prepare("SELECT book,chapter FROM reading_annotation_operations").get() },
      { book: newBook, chapter },
    );
  } finally {
    sqlite.close();
  }
});
