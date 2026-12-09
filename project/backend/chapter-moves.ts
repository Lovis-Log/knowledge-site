import {
  chapterMoveStatements,
  chapterMoveTargets,
  type ChapterTarget,
} from "../lib/chapter-moves";

/**
 * Move a reader's rows for chapters that changed books. The statements are
 * exact to the moved chapter and idempotent, so this can run before serving a
 * matching chapter or book without a schema migration.
 */
export async function migrateChapterMoves(
  db: D1DatabaseSession,
  account: string,
  target?: ChapterTarget,
) {
  const moves = chapterMoveTargets(target);
  if (!moves.length) return;
  await db.batch(
    moves.flatMap((move) =>
      chapterMoveStatements(move, account).map(({ sql, params }) =>
        db.prepare(sql).bind(...params),
      ),
    ),
  );
}
