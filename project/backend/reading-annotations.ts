import { annotationMarkdownLimit, annotationTitleLimit, type AnnotationAnchor, type ReadingAnnotation } from "../lib/reading-annotation-types";

type Target = { book: string; chapter: string };
type Fail = (status: number, code: string, message: string) => never;

type AnnotationRow = {
  id: string;
  view: AnnotationAnchor["view"];
  start: number;
  quote: string;
  prefix: string;
  suffix: string;
  format: number;
  heading: string | null;
  excerpt: string;
  sourceVersion: string;
  markdown: string;
  title: string | null;
  revision: number;
  createdAt: number;
  updatedAt: number;
};

type OperationRow = {
  annotationId: string;
  action: string;
  book: string;
  chapter: string;
};

const activeLimit = 100;
const quoteLimit = 3000;
const excerptLimit = 1000;
const contextLimit = 32;
const headingLimit = 250;
const sourceVersionLimit = 128;
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const encoder = new TextEncoder();
const annotationColumns =
  "id,view,start,quote,prefix,suffix,anchor_format AS format,heading,excerpt," +
  "source_version AS sourceVersion,markdown,title,revision,created_at AS createdAt,updated_at AS updatedAt";

function invalid(fail: Fail): never {
  return fail(400, "INVALID_ANNOTATION", "批注无效 / Invalid annotation");
}

function utf8Length(value: string) {
  return encoder.encode(value).length;
}

function toAnnotation(row: AnnotationRow): ReadingAnnotation {
  const anchor: AnnotationAnchor = {
    view: row.view,
    start: row.start,
    quote: row.quote,
    prefix: row.prefix,
    suffix: row.suffix,
    format: 1,
  };
  return {
    id: row.id,
    anchor: row.heading ? { ...anchor, heading: row.heading } : anchor,
    excerpt: row.excerpt,
    sourceVersion: row.sourceVersion,
    markdown: row.markdown,
    ...(row.title ? { title: row.title } : {}),
    revision: row.revision,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function readAnnotation(
  db: D1DatabaseSession,
  account: string,
  { book, chapter }: Target,
  id: string,
) {
  const row = await db.prepare(
    `SELECT ${annotationColumns} FROM reading_annotations
     WHERE user_id=? AND book=? AND chapter=? AND id=? AND deleted=0`,
  ).bind(account, book, chapter, id).first<AnnotationRow>();
  return row ? toAnnotation(row) : null;
}

function findOperation(db: D1DatabaseSession, account: string, operationId: string) {
  return db.prepare(
    "SELECT annotation_id AS annotationId,action,book,chapter FROM reading_annotation_operations WHERE user_id=? AND operation_id=?",
  ).bind(account, operationId).first<OperationRow>();
}

function recordOperation(
  db: D1DatabaseSession,
  account: string,
  operationId: string,
  annotationId: string,
  action: "create" | "update" | "delete",
  { book, chapter }: Target,
  createdAt: number,
) {
  // Only an operation that actually changed the annotation is remembered. A
  // rejected stale revision must leave its operation id available for a retry
  // after the client refreshes, while accepted replays stay idempotent.
  return db.prepare(`
    INSERT INTO reading_annotation_operations(user_id,operation_id,annotation_id,action,book,chapter,created_at)
    SELECT ?,?,?,?,?,?,?
    WHERE EXISTS(
      SELECT 1 FROM reading_annotations
      WHERE user_id=? AND book=? AND chapter=? AND id=? AND last_operation_id=?
    )
    ON CONFLICT(user_id,operation_id) DO NOTHING
  `).bind(
    account, operationId, annotationId, action, book, chapter, createdAt,
    account, book, chapter, annotationId, operationId,
  );
}

async function replay(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  action: "create" | "update" | "delete",
  operation: OperationRow,
  fail: Fail,
) {
  if (operation.action !== action || operation.annotationId !== id ||
    operation.book !== target.book || operation.chapter !== target.chapter)
    return invalid(fail);
  // Replies describe the current state, including a tombstone reached by a
  // later delete, so a retry can never resurrect removed content.
  return { annotation: await readAnnotation(db, account, target, id) };
}

function parseCreate(data: Record<string, unknown>, fail: Fail) {
  const raw = data.annotation;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return invalid(fail);
  const annotation = raw as Record<string, unknown>;
  const id = annotation.id;
  if (typeof id !== "string" || !uuidPattern.test(id)) return invalid(fail);
  const rawAnchor = annotation.anchor;
  if (!rawAnchor || typeof rawAnchor !== "object" || Array.isArray(rawAnchor))
    return invalid(fail);
  const anchor = rawAnchor as Record<string, unknown>;
  const view = anchor.view;
  if (view !== "zh" && view !== "en" && view !== "translation") return invalid(fail);
  const start = anchor.start;
  if (typeof start !== "number" || !Number.isSafeInteger(start) || start < 0 || start > 10_000_000)
    return invalid(fail);
  const quote = anchor.quote;
  if (typeof quote !== "string" || !quote.trim() || utf8Length(quote) > quoteLimit)
    return invalid(fail);
  const { prefix, suffix } = anchor;
  if (typeof prefix !== "string" || prefix.length > contextLimit ||
    typeof suffix !== "string" || suffix.length > contextLimit)
    return invalid(fail);
  if (anchor.format !== undefined && anchor.format !== 1) return invalid(fail);
  let heading: string | null = null;
  if (anchor.heading !== undefined && anchor.heading !== null) {
    if (typeof anchor.heading !== "string" || anchor.heading.length > headingLimit)
      return invalid(fail);
    heading = anchor.heading.trim() || null;
  }
  const excerpt = annotation.excerpt;
  if (typeof excerpt !== "string" || excerpt.length > excerptLimit) return invalid(fail);
  const sourceVersion = annotation.sourceVersion;
  if (typeof sourceVersion !== "string" || sourceVersion.length > sourceVersionLimit)
    return invalid(fail);
  const markdown = annotation.markdown;
  if (typeof markdown !== "string" || utf8Length(markdown) > annotationMarkdownLimit)
    return invalid(fail);
  const title = readTitle(annotation.title, fail) || null;
  return { id, view, start, quote, prefix, suffix, heading, excerpt, sourceVersion, markdown, title };
}

function readTitle(value: unknown, fail: Fail): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length > annotationTitleLimit || /[\r\n]/.test(value)) return invalid(fail);
  return value.trim();
}

async function create(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  data: Record<string, unknown>,
  fail: Fail,
) {
  const operationId = data.operationId as string;
  const note = parseCreate(data, fail);
  const { book, chapter } = target;
  const existing = await findOperation(db, account, operationId);
  if (existing) return replay(db, account, target, note.id, "create", existing, fail);
  const createdAt = Date.now();
  const [inserted] = await db.batch([
    // The count and duplicate checks run inside the write statement so a
    // chapter cannot exceed the active-note bound under concurrent creates.
    db.prepare(`
      INSERT INTO reading_annotations(
        user_id,book,chapter,id,view,start,quote,prefix,suffix,anchor_format,heading,excerpt,
        source_version,markdown,title,revision,created_at,updated_at,deleted,last_operation_id)
      SELECT ?,?,?,?,?,?,?,?,?,1,?,?,?,?,?,1,?,?,0,?
      WHERE NOT EXISTS(
        SELECT 1 FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND id=?
      )
        AND (SELECT COUNT(*) FROM reading_annotations
          WHERE user_id=? AND book=? AND chapter=? AND deleted=0) < ?
        AND NOT EXISTS(
          SELECT 1 FROM reading_annotation_operations WHERE user_id=? AND operation_id=?
        )
      ON CONFLICT DO NOTHING
      RETURNING ${annotationColumns}
    `).bind(
      account, book, chapter, note.id, note.view, note.start, note.quote, note.prefix, note.suffix,
      note.heading, note.excerpt, note.sourceVersion, note.markdown, note.title, createdAt, createdAt, operationId,
      account, book, chapter, note.id,
      account, book, chapter, activeLimit,
      account, operationId,
    ),
    recordOperation(db, account, operationId, note.id, "create", target, createdAt),
  ]);
  const row = inserted.results?.[0] as AnnotationRow | undefined;
  if (row) return { annotation: toAnnotation(row) };
  const operation = await findOperation(db, account, operationId);
  if (operation) return replay(db, account, target, note.id, "create", operation, fail);
  const current = await readAnnotation(db, account, target, note.id);
  if (current) return { annotation: current };
  // A tombstone is terminal for its id: retrying the create must not restore
  // content that was already removed, but it stays a successful no-op.
  const tombstone = await db.prepare(
    "SELECT 1 AS found FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND id=?",
  ).bind(account, book, chapter, note.id).first();
  if (tombstone) return { annotation: null };
  const count = await db.prepare(
    "SELECT COUNT(*) AS n FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND deleted=0",
  ).bind(account, book, chapter).first<{ n: number }>();
  if ((count?.n ?? 0) >= activeLimit)
    fail(409, "ANNOTATION_LIMIT", "本章批注已达上限 / Chapter annotation limit reached");
  fail(409, "ANNOTATION_CONFLICT", "批注已更新，请刷新后重试 / Annotation changed; refresh and try again");
}

async function writeFailure(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  action: "update" | "delete",
  operationId: string,
  fail: Fail,
) {
  const operation = await findOperation(db, account, operationId);
  if (operation) return replay(db, account, target, id, action, operation, fail);
  const row = await db.prepare(
    "SELECT revision,deleted FROM reading_annotations WHERE user_id=? AND book=? AND chapter=? AND id=?",
  ).bind(account, target.book, target.chapter, id).first<{ revision: number; deleted: number }>();
  if (!row) fail(404, "NOT_FOUND", "批注不存在 / Annotation not found");
  // Deleting an already deleted note is a harmless replay even from a client
  // that refreshed and received a fresh operation id.
  if (action === "delete" && row.deleted) return { annotation: null };
  fail(409, "ANNOTATION_CONFLICT", "批注已更新，请刷新后重试 / Annotation changed; refresh and try again");
}

async function update(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  revision: number,
  markdown: string,
  title: string | undefined,
  operationId: string,
  fail: Fail,
) {
  const { book, chapter } = target;
  const updatedAt = Date.now();
  const [updated] = await db.batch([
    db.prepare(`
      UPDATE reading_annotations
      SET markdown=?,title=CASE WHEN ? THEN ? ELSE title END,revision=revision+1,updated_at=?,last_operation_id=?
      WHERE user_id=? AND book=? AND chapter=? AND id=? AND revision=? AND deleted=0
        AND NOT EXISTS(
          SELECT 1 FROM reading_annotation_operations WHERE user_id=? AND operation_id=?
        )
      RETURNING ${annotationColumns}
    `).bind(
      markdown, Number(title !== undefined), title || null, updatedAt, operationId,
      account, book, chapter, id, revision,
      account, operationId,
    ),
    recordOperation(db, account, operationId, id, "update", target, updatedAt),
  ]);
  const row = updated.results?.[0] as AnnotationRow | undefined;
  if (row) return { annotation: toAnnotation(row) };
  return writeFailure(db, account, target, id, "update", operationId, fail);
}

async function remove(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  id: string,
  revision: number,
  operationId: string,
  fail: Fail,
) {
  const { book, chapter } = target;
  const updatedAt = Date.now();
  const [removed] = await db.batch([
    // The tombstone keeps the id and revision but clears reader text.
    db.prepare(`
      UPDATE reading_annotations
      SET deleted=1,revision=revision+1,updated_at=?,last_operation_id=?,
        markdown='',title=NULL,excerpt='',quote='',prefix='',suffix='',heading=NULL
      WHERE user_id=? AND book=? AND chapter=? AND id=? AND revision=? AND deleted=0
        AND NOT EXISTS(
          SELECT 1 FROM reading_annotation_operations WHERE user_id=? AND operation_id=?
        )
    `).bind(
      updatedAt, operationId,
      account, book, chapter, id, revision,
      account, operationId,
    ),
    recordOperation(db, account, operationId, id, "delete", target, updatedAt),
  ]);
  if (removed.meta.changes) return { annotation: null };
  return writeFailure(db, account, target, id, "delete", operationId, fail);
}

// Stable cursor even when an edit changes the sort order while the library loads.
export async function annotationPage(db: D1DatabaseSession, account: string, before: number) {
  const limit = 64;
  const { results } = await db.prepare(
    `SELECT rowid AS cursor, book, chapter, id, title, excerpt, markdown, updated_at AS updatedAt,
            revision, start, view FROM reading_annotations
     WHERE user_id=? AND deleted=0 AND rowid < ? ORDER BY rowid DESC LIMIT ?`,
  ).bind(account, before, limit + 1).all<Pick<AnnotationRow,
    "id" | "title" | "excerpt" | "markdown" | "updatedAt" | "revision" | "start" | "view"> & Target & { cursor: number }>();
  const next = results.length > limit ? results[limit - 1].cursor : null;
  return { next, rows: results.slice(0, limit) };
}

export async function getReadingAnnotations(
  db: D1DatabaseSession,
  account: string,
  { book, chapter }: Target,
) {
  const { results } = await db.prepare(
    `SELECT ${annotationColumns} FROM reading_annotations
     WHERE user_id=? AND book=? AND chapter=? AND deleted=0
     ORDER BY start,id`,
  ).bind(account, book, chapter).all<AnnotationRow>();
  return { account, annotations: results.map(toAnnotation) };
}

export async function saveReadingAnnotation(
  db: D1DatabaseSession,
  account: string,
  target: Target,
  data: Record<string, unknown>,
  fail: Fail,
) {
  if (data.account !== account)
    fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
  const operationId = data.operationId;
  if (typeof operationId !== "string" || !uuidPattern.test(operationId)) invalid(fail);
  if (data.action === "create") return create(db, account, target, data, fail);
  if (data.action !== "update" && data.action !== "delete") return invalid(fail);
  const id = data.id;
  if (typeof id !== "string" || !uuidPattern.test(id)) return invalid(fail);
  const revision = data.revision;
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 1)
    return invalid(fail);
  if (data.action === "delete")
    return remove(db, account, target, id, revision, operationId, fail);
  const markdown = data.markdown;
  if (typeof markdown !== "string" || utf8Length(markdown) > annotationMarkdownLimit)
    return invalid(fail);
  return update(db, account, target, id, revision, markdown, readTitle(data.title, fail), operationId, fail);
}
