import type {
  ReadingHighlight,
  ReadingHistoryBookCount,
  ReadingHistoryPage,
  ReadingProgressEntry,
} from "../lib/reading-state-types";

type Target = { book: string; chapter: string };
type Fail = (status: number, code: string, message: string) => never;
const progressColumns = "book,chapter,resume,furthest,observed_at AS observedAt,last_read_at AS lastReadAt";
const highlightLimit = 250;
// Filter against the current catalog before limiting the results so any number
// of retired chapters can be skipped, including for clients that read only progress[0].
const recentLimit = 8;

export function chapterReadingQueries(
  db: D1DatabaseSession,
  account: string,
  target: Target,
) {
  return {
    progress: db.prepare(
      "SELECT " + progressColumns + " FROM reading_progress WHERE user_id=? AND book=? AND chapter=?",
    ).bind(account, target.book, target.chapter),
    highlights: db.prepare(
      "SELECT id,view,start,quote,prefix,suffix,anchor_format AS format FROM reading_highlights WHERE user_id=? AND book=? AND chapter=? ORDER BY start,id",
    ).bind(account, target.book, target.chapter),
  };
}

export function mapHighlightRows(rows: readonly ReadingHighlight[]): ReadingHighlight[] {
  return rows.map(({ format, ...mark }) => (format === 1 ? { ...mark, format } : mark));
}

export async function getReadingState(
  db: D1DatabaseSession,
  account: string,
  target: Target | null,
  availableChapters?: string,
  chapterBuckets?: string | Readonly<Record<string, string>>,
) {
  if (!target) {
    if (chapterBuckets && typeof chapterBuckets === "object") {
      // Fast Worker path: single indexed scan by user_id without sending a 30KB
      // JSON parameter over Worker<->D1 RPC or invoking json_each() in SQLite.
      const rows = await db.prepare(`
        SELECT ${progressColumns} FROM reading_progress
        WHERE user_id=?
        ORDER BY last_read_at DESC, observed_at DESC, book, chapter
      `).bind(account).all<ReadingProgressEntry>();
      const seen = new Set<string>();
      const progress: ReadingProgressEntry[] = [];
      for (const row of rows.results) {
        const bucket = chapterBuckets[`${row.book}/${row.chapter}`];
        if (!bucket || seen.has(bucket)) continue;
        seen.add(bucket);
        progress.push(row);
        if (progress.length >= recentLimit) break;
      }
      return { account, progress, highlights: [] };
    }
    const positions = chapterBuckets
      ? await db.prepare(`
        WITH avail AS (SELECT key, value FROM json_each(?)),
        ranked AS (
          SELECT book, chapter, resume, furthest, observed_at, last_read_at,
            ROW_NUMBER() OVER (PARTITION BY avail.value ORDER BY last_read_at DESC, observed_at DESC, book, chapter) AS rn
          FROM reading_progress
          JOIN avail ON reading_progress.book || '/' || reading_progress.chapter = avail.key
          WHERE user_id=?
        )
        SELECT ${progressColumns} FROM ranked WHERE rn=1
        ORDER BY last_read_at DESC, observed_at DESC, book, chapter LIMIT ${recentLimit}
      `).bind(chapterBuckets, account).all<ReadingProgressEntry>()
      : await db.prepare(`
        WITH ranked AS (
          SELECT book, chapter, resume, furthest, observed_at, last_read_at,
            ROW_NUMBER() OVER (PARTITION BY book ORDER BY last_read_at DESC, observed_at DESC, chapter) AS rn
          FROM reading_progress WHERE user_id=?
            AND book||'/'||chapter IN (SELECT value FROM json_each(?))
        )
        SELECT ${progressColumns} FROM ranked WHERE rn=1
        ORDER BY last_read_at DESC, observed_at DESC, book, chapter LIMIT ${recentLimit}
      `).bind(account, availableChapters ?? "[]").all<ReadingProgressEntry>();
    return { account, progress: positions.results, highlights: [] };
  }
  const progress = db.prepare(
    "SELECT " + progressColumns + " FROM reading_progress WHERE user_id=? AND book=?" + (target.chapter ? " AND chapter=?" : ""),
  ).bind(account, target.book, ...(target.chapter ? [target.chapter] : []));
  const highlights = target.chapter
    ? db.prepare("SELECT id,view,start,quote,prefix,suffix,anchor_format AS format FROM reading_highlights WHERE user_id=? AND book=? AND chapter=? ORDER BY start,id")
      .bind(account, target.book, target.chapter)
    : null;
  if (!highlights) return { account, progress: (await progress.all<ReadingProgressEntry>()).results, highlights: [] };
  const [positions, marks] = typeof db.batch === "function"
    ? await db.batch([progress, highlights])
    : await Promise.all([progress.all<ReadingProgressEntry>(), highlights.all<ReadingHighlight>()]);
  return {
    account,
    progress: (positions.results ?? []) as ReadingProgressEntry[],
    highlights: ((marks.results ?? []) as ReadingHighlight[]).map(({ format, ...mark }) =>
      format === 1 ? { ...mark, format } : mark,
    ),
  };
}

// The history dialog has its own visibility boundary. Progress, resume
// positions and the last chapter of each book remain intact.
const visibleHistory = "last_read_at >= COALESCE((SELECT visible_from FROM reading_history_cutoffs WHERE user_id=reading_progress.user_id), 0)";

export function previousMonth(now: number) {
  const shanghai = 8 * 60 * 60 * 1000;
  const date = new Date(now + shanghai);
  const day = date.getUTCDate();
  date.setUTCDate(0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.getTime() - shanghai;
}

export async function clearOldHistory(db: D1DatabaseSession, account: string, now = Date.now()) {
  await db.prepare(`
    INSERT INTO reading_history_cutoffs(user_id,visible_from) VALUES(?,?)
    ON CONFLICT(user_id) DO UPDATE SET visible_from=MAX(visible_from,excluded.visible_from)
  `).bind(account, previousMonth(now)).run();
}

export async function getReadingHistory(
  db: D1DatabaseSession,
  account: string,
  availableChapters: string | ReadonlySet<string>,
  options: { before?: string | null; book?: string | null; limit?: number },
  fail: Fail,
): Promise<ReadingHistoryPage> {
  const limit = options.limit ?? 20;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50)
    fail(400, "INVALID_READING_STATE", "分页参数无效 / Invalid pagination");
  const before = options.before ?? "";
  const parseCursor = (value: string): { ts: number; book?: string; chapter?: string } | null => {
    const composite = /^(\d+):([^\s/]+)\/([^\s/]+)$/.exec(value);
    if (composite) {
      const ts = Number(composite[1]);
      if (!Number.isSafeInteger(ts) || ts < 0) return null;
      return { ts, book: composite[2], chapter: composite[3] };
    }
    if (/^\d+$/.test(value)) {
      const ts = Number(value);
      if (!Number.isSafeInteger(ts) || ts < 0) return null;
      return { ts };
    }
    return null;
  };
  const cursor = before ? parseCursor(before) : null;
  if (before && !cursor) fail(400, "INVALID_CURSOR", "分页参数无效 / Invalid cursor");

  if (typeof availableChapters !== "string") {
    // Fast Worker path: one tiny indexed scan without 15KB JSON parameter or
    // second GROUP BY query on D1.
    const where = ["user_id=?", visibleHistory];
    const parameters: (string | number)[] = [account];
    if (options.book) {
      where.push("book=?");
      parameters.push(options.book);
    }
    if (cursor) {
      if (cursor.book !== undefined && cursor.chapter !== undefined) {
        where.push("(last_read_at < ? OR (last_read_at = ? AND (book > ? OR (book = ? AND chapter > ?))))");
        parameters.push(cursor.ts, cursor.ts, cursor.book, cursor.book, cursor.chapter);
      } else {
        where.push("last_read_at < ?");
        parameters.push(cursor.ts);
      }
    }
    const raw = await db.prepare(`
      SELECT ${progressColumns} FROM reading_progress
      WHERE ${where.join(" AND ")}
      ORDER BY last_read_at DESC, book ASC, chapter ASC
    `).bind(...parameters).all<ReadingProgressEntry>();

    const valid = raw.results.filter((entry) => availableChapters.has(`${entry.book}/${entry.chapter}`));
    const items = valid.slice(0, limit);
    const last = items.at(-1);
    const next = valid.length > limit && last ? `${last.lastReadAt}:${last.book}/${last.chapter}` : null;

    if (!before && !options.book) {
      const byBook = new Map<string, ReadingHistoryBookCount>();
      for (const entry of valid) {
        const current = byBook.get(entry.book);
        if (current) {
          current.count += 1;
          if (entry.lastReadAt > current.latestAt) current.latestAt = entry.lastReadAt;
        } else {
          byBook.set(entry.book, { book: entry.book, count: 1, latestAt: entry.lastReadAt });
        }
      }
      const books = [...byBook.values()].sort(
        (a, b) => b.latestAt - a.latestAt || (a.book < b.book ? -1 : a.book > b.book ? 1 : 0),
      );
      return { account, items, next, total: valid.length, books };
    }
    return { account, items, next };
  }

  const where = ["user_id=?", visibleHistory, "book||'/'||chapter IN (SELECT value FROM json_each(?))"];
  const parameters: (string | number)[] = [account, availableChapters];
  if (options.book) {
    where.push("book=?");
    parameters.push(options.book);
  }
  if (cursor) {
    if (cursor.book !== undefined && cursor.chapter !== undefined) {
      where.push("(last_read_at < ? OR (last_read_at = ? AND (book > ? OR (book = ? AND chapter > ?))))");
      parameters.push(cursor.ts, cursor.ts, cursor.book, cursor.book, cursor.chapter);
    } else {
      where.push("last_read_at < ?");
      parameters.push(cursor.ts);
    }
  }
  const rows = (await db.prepare(`
    SELECT ${progressColumns} FROM reading_progress
    WHERE ${where.join(" AND ")}
    ORDER BY last_read_at DESC, book ASC, chapter ASC LIMIT ?
  `).bind(...parameters, limit + 1).all<ReadingProgressEntry>()).results;
  const items = rows.slice(0, limit);
  const last = items[items.length - 1];
  const next = rows.length > limit && last ? `${last.lastReadAt}:${last.book}/${last.chapter}` : null;

  if (!before && !options.book) {
    const counts = (await db.prepare(`
      SELECT book, COUNT(*) AS count, MAX(last_read_at) AS latestAt FROM reading_progress
      WHERE user_id=? AND ${visibleHistory} AND book||'/'||chapter IN (SELECT value FROM json_each(?))
      GROUP BY book ORDER BY latestAt DESC, book ASC
    `).bind(account, availableChapters).all<ReadingHistoryBookCount>()).results;
    const books = counts.map((entry) => ({
      book: entry.book,
      count: Number(entry.count),
      latestAt: Number(entry.latestAt),
    }));
    const total = books.reduce((sum, entry) => sum + entry.count, 0);
    return { account, items, next, total, books };
  }
  return { account, items, next };
}

export async function importReadingProgress(
  db: D1DatabaseSession,
  account: string,
  entries: { book: string; chapter: string; percent: number; openedAt: number }[],
) {
  if (!entries.length) return;
  await db.batch(entries.map(({ book, chapter, percent, openedAt }) => db.prepare(`
    INSERT INTO reading_progress(user_id,book,chapter,resume,furthest,observed_at,last_read_at)
    VALUES(?,?,?,?,?,1,?)
    ON CONFLICT(user_id,book,chapter) DO UPDATE SET
      resume=CASE WHEN observed_at=0 THEN excluded.resume ELSE resume END,
      observed_at=MAX(observed_at,1),
      furthest=MAX(furthest,excluded.furthest),
      last_read_at=MAX(last_read_at,excluded.last_read_at)
  `).bind(account, book, chapter, percent, percent, openedAt)));
}

export async function saveReadingState(
  db: D1DatabaseSession,
  account: string,
  { book, chapter }: Target,
  data: Record<string, unknown>,
  fail: Fail,
) {
  if (data.account !== account)
    fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
  const invalid = () => fail(400, "INVALID_READING_STATE", "阅读记录无效 / Invalid reading state");
  if (data.action === "progress") {
    const { resume, furthest, observedAt } = data;
    const now = Date.now();
    if (typeof resume !== "number" || !Number.isFinite(resume) || resume < 0 || resume > 100 ||
      typeof furthest !== "number" || !Number.isFinite(furthest) || furthest < resume || furthest > 100 ||
      typeof observedAt !== "number" || !Number.isSafeInteger(observedAt) || observedAt < 0) return invalid();
    const time = Math.min(observedAt, now);
    await db.prepare(`
      INSERT INTO reading_progress(user_id,book,chapter,resume,furthest,observed_at,last_read_at)
      VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(user_id,book,chapter) DO UPDATE SET
        resume=CASE WHEN excluded.observed_at >= observed_at THEN excluded.resume ELSE resume END,
        observed_at=MAX(observed_at, excluded.observed_at),
        furthest=MAX(furthest, excluded.furthest),
        last_read_at=MAX(last_read_at, excluded.last_read_at)
    `).bind(account, book, chapter, resume, furthest, time, time).run();
  } else if (data.action === "open") {
    const now = Date.now();
    const openedAt = data.openedAt === undefined ? now : data.openedAt;
    if (typeof openedAt !== "number" || !Number.isSafeInteger(openedAt) || openedAt < 0) return invalid();
    await db.prepare(`
      INSERT INTO reading_progress(user_id,book,chapter,resume,furthest,observed_at,last_read_at)
      VALUES(?,?,?,0,0,0,?)
      ON CONFLICT(user_id,book,chapter) DO UPDATE SET last_read_at=MAX(last_read_at,excluded.last_read_at)
    `).bind(account, book, chapter, Math.min(openedAt, now)).run();
  } else {
    const mark = data.mark as Partial<ReadingHighlight> | undefined;
    const id = data.action === "highlight" ? mark?.id : data.id;
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id)) return invalid();
    if (data.action === "highlight") {
      if (!mark || (mark.format !== undefined && mark.format !== 0 && mark.format !== 1) || (mark.view !== "zh" && mark.view !== "en" && mark.view !== "translation") ||
        typeof mark.start !== "number" || !Number.isSafeInteger(mark.start) || mark.start < 0 || mark.start > 10_000_000 ||
        typeof mark.quote !== "string" || !mark.quote.trim() || mark.quote.length > 1200 ||
        typeof mark.prefix !== "string" || mark.prefix.length > 32 ||
        typeof mark.suffix !== "string" || mark.suffix.length > 32) return invalid();
      const inserted = await db.prepare(`
        INSERT INTO reading_highlights(user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format)
        SELECT ?,?,?,?,?,?,?,?,?,?
        WHERE (SELECT COUNT(*) FROM reading_highlights WHERE user_id=? AND book=? AND chapter=?) < ?
        ON CONFLICT DO NOTHING
      `).bind(account, book, chapter, id, mark.view, mark.start, mark.quote, mark.prefix, mark.suffix, mark.format ?? 0,
        account, book, chapter, highlightLimit).run();
      if (!inserted.meta.changes && !await db.prepare("SELECT 1 FROM reading_highlights WHERE user_id=? AND book=? AND chapter=? AND id=?")
        .bind(account, book, chapter, id).first())
        fail(409, "HIGHLIGHT_LIMIT", "本章高亮已达上限 / Chapter highlight limit reached");
    } else if (data.action === "remove-highlight") {
      await db.prepare("DELETE FROM reading_highlights WHERE user_id=? AND book=? AND chapter=? AND id=?")
        .bind(account, book, chapter, id).run();
    } else return invalid();
  }
  return { ok: true };
}
