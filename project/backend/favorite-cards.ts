import {
  CARD_EXCERPT_MAX,
  CARD_TITLE_MAX,
  isCardFavoriteBook,
  isValidCardKey,
  isValidCardKind,
  normalizeCardText,
  type FavoriteCardItem,
  type FavoriteCardKind,
} from "../lib/favorite-cards";

type DB = D1DatabaseSession;
type Fail = (status: number, code: string, message: string) => never;
type ChapterTitle = { zh: string; en: string };

export type CardTargetResolver = {
  canonicalTarget: (book: string, chapter: string) => { book: string; chapter: string };
  bookKeys: (book: string) => string[];
  chapterPath: (book: string, chapter: string) => string;
  chapterTitle: (path: string) => ChapterTitle | undefined;
};

export type FavoriteCardRow = {
  book: string;
  chapter: string;
  cardKey: string;
  cardTitle: string;
  cardKind: string;
  excerpt: string;
  createdAt: number;
};

const cardColumns =
  "book,chapter,card_key AS cardKey,card_title AS cardTitle,card_kind AS cardKind,excerpt,created_at AS createdAt";

export function chapterFavoriteCardsQuery(
  db: DB,
  account: string,
  target: { book: string; chapter: string },
  resolver: CardTargetResolver,
) {
  const keys = resolver.bookKeys(target.book);
  return db
    .prepare(
      `SELECT ${cardColumns} FROM favorite_cards WHERE user_id=? AND book IN (${keys.map(() => "?").join(",")}) AND chapter=? ORDER BY created_at DESC, rowid DESC`,
    )
    .bind(account, ...keys, target.chapter);
}

export function mapFavoriteCardRows(
  rows: readonly FavoriteCardRow[],
  resolver: CardTargetResolver,
): FavoriteCardItem[] {
  const seen = new Set<string>();
  const items: FavoriteCardItem[] = [];
  for (const row of rows) {
    const item = toItem(row, resolver);
    const dedupKey = `${item.book}\u0000${item.chapter}\u0000${item.cardKey}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    items.push(item);
  }
  return items;
}

function toItem(row: FavoriteCardRow, resolver: CardTargetResolver): FavoriteCardItem {
  const target = resolver.canonicalTarget(row.book, row.chapter);
  const canonicalPath = resolver.chapterPath(target.book, target.chapter);
  const legacyPath = resolver.chapterPath(row.book, row.chapter);
  const canonicalTitle = resolver.chapterTitle(canonicalPath);
  const legacyTitle = canonicalTitle ? undefined : resolver.chapterTitle(legacyPath);
  const chapterPath = canonicalTitle ? canonicalPath : legacyTitle ? legacyPath : null;
  const chapterTitle = canonicalTitle ?? legacyTitle ?? null;
  const kind: FavoriteCardKind = isValidCardKind(row.cardKind) ? row.cardKind : "card";

  return {
    book: target.book,
    chapter: target.chapter,
    cardKey: row.cardKey,
    cardTitle: row.cardTitle,
    cardKind: kind,
    excerpt: row.excerpt,
    createdAt: row.createdAt,
    href: chapterPath ? `${chapterPath}#${row.cardKey}` : null,
    chapterTitle,
    available: Boolean(chapterPath) && isCardFavoriteBook(target.book),
  };
}

export async function listFavoriteCards(
  db: DB,
  account: string,
  filters: { book?: string | null; chapter?: string | null; kind?: string | null },
  resolver: CardTargetResolver,
  fail: Fail,
) {
  const clauses = ["user_id=?"];
  const params: (string | number)[] = [account];

  if (filters.chapter && !filters.book) {
    fail(400, "INVALID_TARGET", "按章节筛选时必须指定书籍 / Book is required when filtering by chapter");
  }
  if (filters.book) {
    const target = resolver.canonicalTarget(filters.book, filters.chapter ?? "");
    const keys = resolver.bookKeys(target.book);
    clauses.push(`book IN (${keys.map(() => "?").join(",")})`);
    params.push(...keys);
    if (filters.chapter) {
      clauses.push("chapter=?");
      params.push(target.chapter);
    }
  }
  if (filters.kind) {
    if (!isValidCardKind(filters.kind)) {
      fail(400, "INVALID_CARD_KIND", "卡片类型无效 / Invalid card kind");
    }
    clauses.push("card_kind=?");
    params.push(filters.kind);
  }

  const { results } = await db
    .prepare(
      `SELECT ${cardColumns} FROM favorite_cards WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC, rowid DESC`,
    )
    .bind(...params)
    .all<FavoriteCardRow>();

  const seen = new Set<string>();
  const items: FavoriteCardItem[] = [];
  for (const row of results) {
    const item = toItem(row, resolver);
    const dedupKey = `${item.book}\u0000${item.chapter}\u0000${item.cardKey}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    items.push(item);
  }
  return { account, items };
}

export async function upsertFavoriteCard(
  db: DB,
  account: string,
  target: { book: string; chapter: string },
  data: Record<string, unknown>,
  resolver: CardTargetResolver,
  fail: Fail,
) {
  if (!target.chapter) {
    fail(400, "INVALID_TARGET", "请指定章节 / Chapter required");
  }
  if (!isCardFavoriteBook(target.book)) {
    fail(
      400,
      "UNSUPPORTED_BOOK",
      "当前书籍暂不支持知识卡片收藏 / Knowledge card favorites are not enabled for this book",
    );
  }
  const path = resolver.chapterPath(target.book, target.chapter);
  if (!resolver.chapterTitle(path)) {
    fail(404, "NOT_FOUND", "内容已下架 / Content unavailable");
  }

  const cardKey = data.cardKey;
  if (!isValidCardKey(cardKey)) {
    fail(400, "INVALID_CARD_KEY", "知识卡片标识无效 / Invalid card key");
  }

  const cardKind = data.cardKind;
  if (!isValidCardKind(cardKind)) {
    fail(400, "INVALID_CARD_KIND", "知识卡片类型无效 / Invalid card kind");
  }

  if (typeof data.cardTitle !== "string") {
    fail(400, "INVALID_CARD_TITLE", "知识卡片标题无效 / Invalid card title");
  }
  const cardTitle = normalizeCardText(data.cardTitle, CARD_TITLE_MAX);
  if (!cardTitle) {
    fail(400, "INVALID_CARD_TITLE", "知识卡片标题不能为空 / Card title is required");
  }

  if (data.excerpt !== undefined && typeof data.excerpt !== "string") {
    fail(400, "INVALID_CARD_EXCERPT", "知识卡片摘要无效 / Invalid card excerpt");
  }
  const excerpt = normalizeCardText(typeof data.excerpt === "string" ? data.excerpt : "", CARD_EXCERPT_MAX);

  const createdAt = Date.now();
  const row = await db
    .prepare(
      `INSERT INTO favorite_cards(user_id,book,chapter,card_key,card_title,card_kind,excerpt,created_at)
       VALUES(?,?,?,?,?,?,?,?)
       ON CONFLICT(user_id,book,chapter,card_key) DO UPDATE SET
         card_title=excluded.card_title,
         card_kind=excluded.card_kind,
         excerpt=excluded.excerpt
       RETURNING ${cardColumns}`,
    )
    .bind(account, target.book, target.chapter, cardKey, cardTitle, cardKind, excerpt, createdAt)
    .first<FavoriteCardRow>();

  if (!row) {
    fail(500, "SAVE_FAILED", "收藏保存失败 / Could not save favorite card");
  }
  return { ok: true, saved: true, account, item: toItem(row, resolver) };
}

export async function deleteFavoriteCard(
  db: DB,
  account: string,
  target: { book: string; chapter: string },
  cardKey: unknown,
  resolver: CardTargetResolver,
  fail: Fail,
) {
  if (!target.chapter) {
    fail(400, "INVALID_TARGET", "请指定章节 / Chapter required");
  }
  if (!isValidCardKey(cardKey)) {
    fail(400, "INVALID_CARD_KEY", "知识卡片标识无效 / Invalid card key");
  }
  const keys = resolver.bookKeys(target.book);
  const result = await db
    .prepare(
      `DELETE FROM favorite_cards WHERE user_id=? AND book IN (${keys.map(() => "?").join(",")}) AND chapter=? AND card_key=?`,
    )
    .bind(account, ...keys, target.chapter, cardKey)
    .run();

  return { ok: true, saved: false, account, removed: Boolean(result.meta.changes) };
}
