import {
  chapterMoveStatements,
  chapterMoveTargets,
  type ChapterMove,
  type ChapterTarget,
} from "../lib/chapter-moves";

function legacyExistsQuery(moves: readonly ChapterMove[]) {
  const pairClause = moves.map(() => "(book=? AND chapter=?)").join(" OR ");
  const pairParams = moves.flatMap((move) => [move.from.book, move.from.chapter]);
  const tables = [
    "favorites",
    "reading_progress",
    "reading_highlights",
    "reading_annotations",
    "reading_annotation_operations",
  ];
  const sql = `SELECT (${tables
    .map((table) => `EXISTS(SELECT 1 FROM ${table} WHERE user_id=? AND (${pairClause}))`)
    .join(" OR ")}) AS has_legacy`;
  return { sql, pairParams, tableCount: tables.length };
}

/**
 * Move a reader's rows for chapters that changed books. The statements are
 * exact to the moved chapter and idempotent, so this can run before serving a
 * matching chapter or book without a schema migration.
 *
 * A single read-only EXISTS check avoids issuing a multi-table write batch on
 * every request once no legacy rows exist for the reader.
 */
export async function migrateChapterMoves(
  db: D1DatabaseSession,
  account: string,
  target?: ChapterTarget,
) {
  const moves = chapterMoveTargets(target);
  if (!moves.length) return;
  const { sql, pairParams, tableCount } = legacyExistsQuery(moves);
  const checkParams: (string | number)[] = [];
  for (let i = 0; i < tableCount; i++) {
    checkParams.push(account, ...pairParams);
  }
  const check = await db.prepare(sql).bind(...checkParams).first<{ has_legacy: number }>();
  if (!check?.has_legacy) return;
  await db.batch(
    moves.flatMap((move) =>
      chapterMoveStatements(move, account).map(({ sql, params }) =>
        db.prepare(sql).bind(...params),
      ),
    ),
  );
}
