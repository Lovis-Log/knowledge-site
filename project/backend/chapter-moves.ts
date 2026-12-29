import {
  chapterMoves,
  chapterMoveStatements,
  chapterMoveTargets,
  type ChapterMove,
  type ChapterTarget,
} from "../lib/chapter-moves";

// Isolate-scoped cache of user accounts verified to have no legacy chapter-move
// rows left in D1. Writes always canonicalize via canonicalTarget(), so once an
// account is clean for the current chapterMoves set it stays clean.
const CLEAN_ACCOUNT_LIMIT = 2000;
const movesFingerprint = chapterMoves.map(
  (move) => `${move.from.book}/${move.from.chapter}->${move.to.book}/${move.to.chapter}`,
).join("|");
const cleanAccounts = new Set<string>();

export function resetChapterMoveCache() {
  cleanAccounts.clear();
}

function markClean(account: string) {
  const key = `${movesFingerprint}\u0000${account}`;
  if (cleanAccounts.has(key)) return;
  if (cleanAccounts.size >= CLEAN_ACCOUNT_LIMIT) {
    const oldest = cleanAccounts.values().next().value;
    if (oldest !== undefined) cleanAccounts.delete(oldest);
  }
  cleanAccounts.add(key);
}

function isClean(account: string) {
  return cleanAccounts.has(`${movesFingerprint}\u0000${account}`);
}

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
 * A single read-only EXISTS check plus per-isolate clean-account tracking avoids
 * issuing repeated 5-table D1 scans once no legacy rows exist for the reader.
 */
export async function migrateChapterMoves(
  db: D1DatabaseSession,
  account: string,
  target?: ChapterTarget,
) {
  const moves = chapterMoveTargets(target);
  if (!moves.length) return;
  if (isClean(account)) return;
  const checkingAll = !target;
  const { sql, pairParams, tableCount } = legacyExistsQuery(moves);
  const checkParams: (string | number)[] = [];
  for (let i = 0; i < tableCount; i++) {
    checkParams.push(account, ...pairParams);
  }
  const check = await db.prepare(sql).bind(...checkParams).first<{ has_legacy: number }>();
  if (!check?.has_legacy) {
    if (checkingAll) markClean(account);
    return;
  }
  await db.batch(
    moves.flatMap((move) =>
      chapterMoveStatements(move, account).map(({ sql, params }) =>
        db.prepare(sql).bind(...params),
      ),
    ),
  );
  if (checkingAll) markClean(account);
}
