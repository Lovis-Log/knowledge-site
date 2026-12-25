export type ChapterTarget = { book: string; chapter: string };

export interface ChapterMove {
  from: ChapterTarget;
  to: ChapterTarget;
}

/**
 * Chapters that moved to another book while keeping their slug. Storage keys
 * and links follow the new book; the old route remains a redirect.
 */
export const chapterMoves: readonly ChapterMove[] = [
  {
    from: { book: "society-and-reasoning", chapter: "01-cli-vs-gui" },
    to: { book: "personal-selection", chapter: "01-cli-vs-gui" },
  },
  {
    from: { book: "llm-knowledge-base", chapter: "01-karpathy-llm-wiki" },
    to: { book: "llm-principles", chapter: "01-karpathy-llm-wiki" },
  },
  {
    from: { book: "llm-knowledge-base", chapter: "03-ai-workflow-hacks" },
    to: { book: "agent-engineering", chapter: "03-ai-workflow-hacks" },
  },
];

export function chapterTarget(book: string, chapter: string): ChapterTarget {
  const move = chapterMoves.find(
    (item) => item.from.book === book && item.from.chapter === chapter,
  );
  return move ? { ...move.to } : { book, chapter };
}

/** Moves that should be migrated before serving a chapter or book target. */
export function chapterMoveTargets(target?: ChapterTarget): ChapterMove[] {
  if (!target) return [...chapterMoves];
  if (!target.chapter) {
    return chapterMoves.filter(
      (move) => move.to.book === target.book || move.from.book === target.book,
    );
  }
  return chapterMoves.filter(
    (move) =>
      (move.to.book === target.book && move.to.chapter === target.chapter) ||
      (move.from.book === target.book && move.from.chapter === target.chapter),
  );
}

/**
 * Map an old chapter URL to its new location, preserving export suffixes such
 * as index.html, index.txt and segment-prefetch payloads, plus the query.
 */
export function legacyChapterRedirect(pathname: string, search = ""): string | null {
  for (const move of chapterMoves) {
    const from = `/books/${move.from.book}/${move.from.chapter}`;
    if (pathname !== from && !pathname.startsWith(from + "/")) continue;
    const rest = pathname.slice(from.length).replace(/^\/+/, "");
    const base = `/books/${move.to.book}/${move.to.chapter}`;
    let target = rest ? `${base}/${rest}` : `${base}/`;
    if (rest && !/\.[a-z0-9]+$/i.test(rest)) target += "/";
    return target + search;
  }
  return null;
}

export interface MoveStatement {
  sql: string;
  params: (string | number)[];
}

/**
 * Exact, idempotent statements that move one user's chapter rows from the old
 * book key to the new one. They run in a single D1 batch, so a chapter move
 * never leaves a half-migrated reader record.
 */
export function chapterMoveStatements(move: ChapterMove, account: string): MoveStatement[] {
  const { from, to } = move;
  const legacy = [account, from.book, from.chapter];
  const current = [to.book, to.chapter];
  return [
    {
      sql: `INSERT OR IGNORE INTO favorites(user_id,book,chapter,created_at)
        SELECT user_id,?,?,created_at FROM favorites
        WHERE user_id=? AND book=? AND chapter=?`,
      params: [...current, ...legacy],
    },
    {
      sql: "DELETE FROM favorites WHERE user_id=? AND book=? AND chapter=?",
      params: legacy,
    },
    {
      sql: `INSERT INTO reading_progress(user_id,book,chapter,resume,furthest,observed_at,last_read_at)
        SELECT user_id,?,?,resume,furthest,observed_at,last_read_at FROM reading_progress
        WHERE user_id=? AND book=? AND chapter=?
        ON CONFLICT(user_id,book,chapter) DO UPDATE SET
          resume=CASE WHEN excluded.observed_at >= reading_progress.observed_at
            THEN excluded.resume ELSE reading_progress.resume END,
          observed_at=MAX(reading_progress.observed_at, excluded.observed_at),
          furthest=MAX(reading_progress.furthest, excluded.furthest),
          last_read_at=MAX(reading_progress.last_read_at, excluded.last_read_at)`,
      params: [...current, ...legacy],
    },
    {
      sql: "DELETE FROM reading_progress WHERE user_id=? AND book=? AND chapter=?",
      params: legacy,
    },
    {
      sql: `INSERT OR IGNORE INTO reading_highlights(
          user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format)
        SELECT user_id,?,?,id,view,start,quote,prefix,suffix,anchor_format FROM reading_highlights
        WHERE user_id=? AND book=? AND chapter=?`,
      params: [...current, ...legacy],
    },
    {
      sql: "DELETE FROM reading_highlights WHERE user_id=? AND book=? AND chapter=?",
      params: legacy,
    },
    {
      sql: `INSERT OR IGNORE INTO reading_annotations(
          user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format,heading,
          excerpt,source_version,markdown,revision,created_at,updated_at,deleted,last_operation_id)
        SELECT user_id,?,?,id,view,start,quote,prefix,suffix,anchor_format,heading,
          excerpt,source_version,markdown,revision,created_at,updated_at,deleted,last_operation_id
        FROM reading_annotations WHERE user_id=? AND book=? AND chapter=?`,
      params: [...current, ...legacy],
    },
    {
      sql: "DELETE FROM reading_annotations WHERE user_id=? AND book=? AND chapter=?",
      params: legacy,
    },
    {
      sql: `UPDATE reading_annotation_operations SET book=?,chapter=?
        WHERE user_id=? AND book=? AND chapter=?`,
      params: [...current, ...legacy],
    },
  ];
}
