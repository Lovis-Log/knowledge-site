import { chapterReadingQueries, clearOldHistory, getReadingHistory, getReadingState, importReadingProgress, mapHighlightRows, saveReadingState } from "./reading-state";
import { annotationPage, annotationPageExcerpts, getReadingAnnotations, mapReadingAnnotationRows, readingAnnotationsChapterQuery, recoverChapterAnnotationExcerpts, saveReadingAnnotation } from "./reading-annotations";
import { questionText } from "../lib/questions";
import type { Chapter } from "../content/types";
import type { ReadingHighlight, ReadingProgressEntry } from "../lib/reading-state-types";
import { isValidCardKey } from "../lib/favorite-cards";
import { chapterFavoriteCardsQuery, deleteFavoriteCard, listFavoriteCards, mapFavoriteCardRows, upsertFavoriteCard, type CardTargetResolver, type FavoriteCardRow } from "./favorite-cards";
import { migrateChapterMoves } from "./chapter-moves";
import { chapterTarget, legacyChapterRedirect } from "../lib/chapter-moves";
import {
  digest,
  equal,
  hashPassword,
  randomToken,
  verifyPassword,
  needsPasswordUpgrade,
} from "./password";
import { isValidPassword } from "../lib/password-policy";
import { publicLandingAssets } from "../lib/landing-assets";
import { catalogResponseBody } from "../content/catalog-storage";
import { releaseReady } from "./release-health";
import { decryptInvite, importInviteKey, importInviteKeys, importInviteKeysIfConfigured, InviteStorageError, inviteCodeHashes, isShortInviteCode, storeInvite } from "./invites";
import { checkEmailChallenge, emailKey, importEmailKey, issueEmailChallenge, normalizeEmail, type EmailPurpose } from "./email-challenges";
import { sendVerificationMail, SmtpDeliveryError } from "./smtp";

// Secrets are provisioned separately from Wrangler's generated resource bindings.
type AppEnv = Env & {
  INVITE_CODE_ENCRYPTION_KEY?: string;
  ACCOUNT_CHANGE_PASSWORD_ENABLED?: string;
  ACCOUNT_DELETE_ENABLED?: string;
  AUTH_MODE?: string;
  SMTP_163_USER?: string;
  SMTP_163_AUTH_CODE?: string;
  EMAIL_OTP_KEY?: string;
};
declare const RSC_PATHS: Record<string, string>;
declare const CONTENT_VERSION: string;
declare const EXPECTED_CONTENT_ENTRIES: number;
declare const RELEASE_COMMIT: string;

function publicAssetCacheControl(path: string) {
  if (path.startsWith("/_next/static/")) return "public, max-age=31536000, immutable";
  if (
    path.startsWith("/brand/") ||
    path.startsWith("/images/") ||
    path === "/favicon.ico" ||
    path === "/icon.png"
  ) {
    return "public, max-age=604800, stale-while-revalidate=86400";
  }
  return null;
}

async function fetchPublicAsset(request: Request, env: { ASSETS: Fetcher }, path: string) {
  const response = await fetchAsset(request, env, path);
  const cacheControl = publicAssetCacheControl(path);
  if (!cacheControl || !response.ok) return response;
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", cacheControl);
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(response.body, { status: response.status, headers });
}

function fetchAsset(request: Request, env: { ASSETS: Fetcher }, path: string) {
  // Resolve only build-recorded aliases, after the caller's normal access check.
  const asset = Object.hasOwn(RSC_PATHS, path) ? RSC_PATHS[path] : undefined;
  if (!asset) return env.ASSETS.fetch(request);
  const url = new URL(request.url);
  url.pathname = asset;
  return env.ASSETS.fetch(new Request(url, request));
}

type DB = D1DatabaseSession;
type User = {
  id: string;
  username: string;
  nickname: string;
  reason: string;
  role: "user" | "admin";
  status: "pending" | "approved" | "rejected" | "disabled";
  created_at: number;
  version: number;
  password_hash: string;
  email?: string | null;
};
type SessionUser = Pick<
  User,
  "id" | "username" | "nickname" | "role" | "status"
>;
class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public headers: Record<string, string> = {},
  ) {
    super(message);
  }
}
const now = () => Math.floor(Date.now() / 1000);
const SESSION = "__Host-lovismind-session";
const CSRF = "__Host-lovismind-csrf";
// A reserved, non-login account owns guestbook roots left behind when the
// author deletes their account but other readers still replied in the thread.
// Its username contains a hyphen, which registration and login reject.
const DELETED_AUTHOR_ID = "deleted-reader";
const DELETED_AUTHOR_USERNAME = "deleted-reader";
const DELETED_AUTHOR_NICKNAME = "已注销读者";
const DELETED_AUTHOR_MESSAGE = "该留言的作者已注销，原内容已移除。 / The author deleted their account; the original content was removed.";
function cookie(request: Request, name: string) {
  return (
    request.headers
      .get("Cookie")
      ?.split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1) ?? ""
  );
}
function setCookie(name: string, value: string, age: number) {
  return `${name}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${age}`;
}
function json(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}
function fail(status: number, code: string, message: string): never {
  throw new HttpError(status, code, message);
}
function text(
  data: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
  trim = true,
) {
  if (typeof data[key] !== "string")
    fail(400, "INVALID_INPUT", `${key} 格式不正确 / Invalid ${key}`);
  const value = trim ? (data[key] as string).trim() : (data[key] as string);
  if (value.length < min || value.length > max)
    fail(
      400,
      "INVALID_INPUT",
      `${key} 长度须为 ${min}–${max} / Invalid length`,
    );
  return value;
}
async function body(request: Request) {
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    fail(415, "JSON_REQUIRED", "请发送 JSON / JSON required");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "INVALID_INPUT", "请求为空 / Empty request");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) {
      await reader.cancel();
      fail(413, "BODY_TOO_LARGE", "请求过大 / Request too large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new Error();
    return parsed as Record<string, unknown>;
  } catch {
    return fail(400, "INVALID_JSON", "JSON 格式错误 / Invalid JSON");
  }
}
function newPassword(data: Record<string, unknown>) {
  if (typeof data.password !== "string" || !isValidPassword(data.password))
    fail(
      400,
      "INVALID_PASSWORD",
      "密码长度须为 6–128 个字符 / Password must contain 6–128 characters",
    );
  if (data.password !== data.confirmPassword)
    fail(400, "PASSWORD_MISMATCH", "两次密码不一致 / Passwords do not match");
  return data.password;
}
function csrf(request: Request) {
  const origin = new URL(request.url).origin;
  const token = cookie(request, CSRF);
  if (
    request.headers.get("Origin") !== origin ||
    !/^[a-f0-9]{64}$/.test(token) ||
    !equal(token, request.headers.get("X-CSRF-Token") ?? "")
  )
    fail(403, "CSRF_FAILED", "页面已过期，请刷新 / Refresh the page");
}
type RateLimitRow = { count: number; expires_at: number };
const rateLimitError = { code: "RATE_LIMITED", message: "尝试过多，请稍后再试 / Too many attempts" };

function rateLimitQuery(
  db: DB, key: string, time: number, seconds: number, userLimit?: { key: string; max: number },
) {
  const source = userLimit
    ? "SELECT ?,1,? WHERE EXISTS(SELECT 1 FROM rate_limits WHERE key=? AND count<=?)"
    : "VALUES(?,1,?)";
  const gate = userLimit ? [userLimit.key, userLimit.max] : [];
  return db.prepare(`
    INSERT INTO rate_limits(key,count,expires_at) ${source}
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,
      expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
    RETURNING count,expires_at
  `).bind(key, time + seconds, ...gate, time, time);
}

function enforceLimit(row: RateLimitRow | null | undefined, max: number, time: number, seconds: number, error = rateLimitError) {
  if (!row || row.count > max) {
    throw new HttpError(429, error.code, error.message, {
      "Retry-After": String(Math.max(1, (row?.expires_at ?? time + seconds) - time)),
    });
  }
}

async function limit(db: DB, key: string, max: number, seconds: number, error = rateLimitError) {
  const time = now();
  const hash = await digest(key);
  const row = await rateLimitQuery(db, hash, time, seconds).first<RateLimitRow>();
  enforceLimit(row, max, time, seconds, error);
  return { hash, expires: row!.expires_at };
}

async function limitPasswordVerification(db: DB, userId: string, ip: string) {
  const time = now();
  const [userKey, ipKey] = await Promise.all([digest(`account:${userId}`), digest(`account-ip:${ip}`)]);
  const [user, address] = await db.batch<RateLimitRow>([
    rateLimitQuery(db, userKey, time, 3600),
    // A blocked account only consumes its own allowance, as with separate calls.
    rateLimitQuery(db, ipKey, time, 3600, { key: userKey, max: 5 }),
  ]);
  enforceLimit(user.results[0], 5, time, 3600);
  enforceLimit(address.results[0], 20, time, 3600);
}

async function session(request: Request, db: DB, includePassword = false, includeSessionHash = false, includeEmail = false) {
  const token = cookie(request, SESSION);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const passwordColumn = includePassword ? ",u.password_hash" : "";
  const sessionColumn = includeSessionHash ? ",s.token_hash AS session_hash" : "";
  const emailColumn = includeEmail ? ",u.email" : "";
  return db
    .prepare(
      `SELECT u.id,u.username,u.username AS nickname,u.role,u.status${passwordColumn}${sessionColumn}${emailColumn}
       FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>? AND u.status='approved'`,
    )
    .bind(await digest(token), now())
    .first<SessionUser & { password_hash?: string; session_hash?: string; email?: string | null }>();
}
function publicUser(u: SessionUser) {
  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    role: u.role,
    status: u.status,
  };
}
async function requireUser(request: Request, db: DB, admin = false, emailOnly = false) {
  const user = await session(request, db, false, false, emailOnly);
  if (!user) fail(401, "UNAUTHENTICATED", "请先登录 / Please sign in");
  if (emailOnly && !user.email) fail(403, "EMAIL_REQUIRED", "请先绑定邮箱并登录 / Link your email and sign in first");
  if (admin && user.role !== "admin")
    fail(403, "FORBIDDEN", "无管理员权限 / Admin access required");
  return user;
}

function emailFrom(data: Record<string, unknown>) {
  const email = normalizeEmail(text(data, "email", 3, 254));
  if (!email) fail(400, "INVALID_EMAIL", "请输入有效的邮箱地址 / Enter a valid email address");
  return email;
}

function invalidEmailCode(): never {
  return fail(400, "INVALID_EMAIL_CODE", "验证码无效、已过期或已用完尝试次数 / The code is invalid, expired, or out of attempts");
}

function emailSecret(env: AppEnv) {
  if (!env.EMAIL_OTP_KEY || !/^[a-f0-9]{64}$/.test(env.EMAIL_OTP_KEY))
    fail(503, "EMAIL_UNAVAILABLE", "邮箱验证暂时不可用 / Email verification is temporarily unavailable");
  return env.EMAIL_OTP_KEY;
}

async function sendEmailCode(request: Request, db: DB, env: AppEnv, ctx: ExecutionContext, data: Record<string, unknown>) {
  const email = emailFrom(data);
  const { purpose } = data;
  if (purpose !== "register" && purpose !== "reset" && purpose !== "bind")
    fail(400, "INVALID_INPUT", "验证码用途无效 / Invalid verification purpose");
  const user = purpose === "bind" ? await requireUser(request, db) : null;
  const sender = normalizeEmail(env.SMTP_163_USER ?? "");
  const authorizationCode = env.SMTP_163_AUTH_CODE?.trim();
  if (!sender?.endsWith("@163.com") || !authorizationCode)
    fail(503, "EMAIL_UNAVAILABLE", "邮件服务暂时不可用 / Email service is temporarily unavailable");
  const key = await importEmailKey(emailSecret(env));
  const addressKey = await emailKey(key, email);
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  await limit(db, `email-send-ip:${ip}`, 12, 3600);
  await limit(db, `email-send-cooldown:${addressKey}`, 1, 60);
  await limit(db, `email-send-address:${addressKey}`, 5, 3600);
  await limit(db, "email-send-global", 120, 3600);
  ctx.waitUntil((async () => {
    const owner = await db.prepare("SELECT id,status FROM users WHERE email=?").bind(email)
      .first<{ id: string; status: string }>();
    if (purpose === "reset" ? owner?.status !== "approved" : Boolean(owner)) return;
    if (user && !await db.prepare("SELECT 1 FROM users WHERE id=? AND email IS NULL AND status='approved'")
      .bind(user.id).first()) return;
    await issueEmailChallenge(db, key, purpose, addressKey, user?.id ?? "", user?.id ?? owner?.id ?? null, now(),
      code => sendVerificationMail(sender, authorizationCode, email, purpose, code));
    console.info(JSON.stringify({ event: "email_verification_accepted", purpose }));
  })().catch((error: unknown) => console.error(JSON.stringify({
    event: "email_verification_delivery_failed", purpose,
    stage: error instanceof SmtpDeliveryError ? error.stage : "prepare",
    status: error instanceof SmtpDeliveryError ? error.status : undefined,
  }))));
  return json({ ok: true }, 202);
}

async function verifyEmailCode(
  request: Request, db: DB, env: AppEnv, purpose: EmailPurpose, email: string, subject: string,
  data: Record<string, unknown>,
) {
  const code = text(data, "code", 6, 6);
  if (!/^\d{6}$/.test(code)) invalidEmailCode();
  const key = await importEmailKey(emailSecret(env));
  const addressKey = await emailKey(key, email);
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  await limit(db, `email-verify-ip:${ip}`, 45, 900);
  await limit(db, `email-verify-address:${addressKey}`, 15, 900);
  const challenge = await checkEmailChallenge(db, key, purpose, email, subject, code, now());
  if (!challenge) invalidEmailCode();
  return challenge;
}

async function registerWithEmail(request: Request, db: DB, env: AppEnv, data: Record<string, unknown>) {
  const email = emailFrom(data);
  const username = text(data, "username", 3, 32);
  if (!/^[a-z0-9_]+$/i.test(username))
    fail(400, "INVALID_USERNAME", "用户名仅限字母、数字和下划线 / Use letters, digits and underscores only");
  const password = newPassword(data);
  const challenge = await verifyEmailCode(request, db, env, "register", email, "", data);
  const hash = await hashPassword(password);
  try {
    const [created] = await db.batch([
      db.prepare(`INSERT INTO users(id,username,password_hash,nickname,reason,status,created_at,email)
        SELECT ?,?,?,?,'','approved',?,? FROM email_challenges WHERE id=? AND expires_at>?`)
        .bind(crypto.randomUUID(), username, hash, username, now(), email, challenge.id, now()),
      db.prepare("DELETE FROM email_challenges WHERE id=? AND changes()=1").bind(challenge.id),
    ]);
    if (!created.meta.changes) invalidEmailCode();
  } catch (error) {
    if (error instanceof Error && error.message.includes("users.username"))
      fail(409, "USERNAME_TAKEN", "用户名已被使用 / Username already taken");
    if (error instanceof Error && error.message.includes("users.email")) invalidEmailCode();
    throw error;
  }
  return json({ status: "approved" }, 201);
}

async function resetWithEmail(request: Request, db: DB, env: AppEnv, data: Record<string, unknown>) {
  const email = emailFrom(data);
  const password = newPassword(data);
  const challenge = await verifyEmailCode(request, db, env, "reset", email, "", data);
  const hash = await hashPassword(password);
  const result = await db.prepare(`UPDATE users SET password_hash=?,version=version+1
    WHERE id=? AND email=? AND status='approved' AND EXISTS(SELECT 1 FROM email_challenges WHERE id=? AND expires_at>?)`)
    .bind(hash, challenge.user_id, email, challenge.id, now()).run();
  if (!result.meta.changes) invalidEmailCode();
  return json({ ok: true });
}

async function bindAccountEmail(request: Request, db: DB, env: AppEnv) {
  const user = await session(request, db, true, true);
  if (!user?.password_hash || !user.session_hash)
    fail(401, "UNAUTHENTICATED", "请先登录 / Please sign in");
  const data = await body(request);
  const email = emailFrom(data);
  await limitPasswordVerification(db, user.id, request.headers.get("CF-Connecting-IP") ?? "local");
  if (!await verifyPassword(text(data, "currentPassword", 1, 128, false), user.password_hash))
    fail(400, "INVALID_PASSWORD", "当前密码不正确 / Incorrect current password");
  const challenge = await verifyEmailCode(request, db, env, "bind", email, user.id, data);
  try {
    const [updated] = await db.batch([
      db.prepare(`UPDATE users SET email=?,version=version+1
        WHERE id=? AND email IS NULL AND status='approved' AND password_hash=?
          AND EXISTS(SELECT 1 FROM sessions WHERE user_id=users.id AND token_hash=? AND expires_at>?)
          AND EXISTS(SELECT 1 FROM email_challenges WHERE id=? AND expires_at>?)`)
        .bind(email, user.id, user.password_hash, user.session_hash, now(), challenge.id, now()),
      db.prepare("DELETE FROM reset_tokens WHERE user_id=? AND changes()=1").bind(user.id),
    ]);
    if (!updated.meta.changes) invalidEmailCode();
  } catch (error) {
    if (error instanceof Error && error.message.includes("users.email"))
      fail(409, "EMAIL_TAKEN", "此邮箱已绑定账号 / This email is already linked to an account");
    throw error;
  }
  return json({ ok: true }, 200, { "Set-Cookie": setCookie(SESSION, "", 0) });
}
// Immutable build-hashed content entries cached per Worker isolate after auth (LRU).
const contentEntryCache = new Map<string, string>();
const parsedChapterCache = new Map<string, Chapter>();
const CONTENT_CACHE_LIMIT = 64;
const PARSED_CHAPTER_CACHE_LIMIT = 32;

async function contentPayload(db: DB, key: string): Promise<string> {
  const cacheKey = `${CONTENT_VERSION}:${key}`;
  let payload = contentEntryCache.get(cacheKey);
  if (payload !== undefined) {
    // Promote hot entries to most-recently-used.
    contentEntryCache.delete(cacheKey);
    contentEntryCache.set(cacheKey, payload);
    return payload;
  }
  const entry = await db
    .prepare(
      "SELECT json FROM content_entries WHERE version_id=? AND key=?",
    )
    .bind(CONTENT_VERSION, key)
    .first<{ json: string }>();
  if (!entry)
    fail(404, "NOT_FOUND", "内容不存在或尚未导入 / Content not found");
  payload = key === "catalog" ? catalogResponseBody(entry.json) : entry.json;
  if (contentEntryCache.size >= CONTENT_CACHE_LIMIT) {
    const oldest = contentEntryCache.keys().next().value;
    if (oldest !== undefined) contentEntryCache.delete(oldest);
  }
  contentEntryCache.set(cacheKey, payload);
  return payload;
}

async function parsedChapter(db: DB, book: string, chapter: string): Promise<Chapter> {
  const key = `chapters/${book}/${chapter}`;
  const cacheKey = `${CONTENT_VERSION}:${key}`;
  const cached = parsedChapterCache.get(cacheKey);
  if (cached) {
    parsedChapterCache.delete(cacheKey);
    parsedChapterCache.set(cacheKey, cached);
    return cached;
  }
  const parsed = JSON.parse(await contentPayload(db, key)) as Chapter;
  if (parsedChapterCache.size >= PARSED_CHAPTER_CACHE_LIMIT) {
    const oldest = parsedChapterCache.keys().next().value;
    if (oldest !== undefined) parsedChapterCache.delete(oldest);
  }
  parsedChapterCache.set(cacheKey, parsed);
  return parsed;
}

async function content(db: DB, key: string) {
  const payload = await contentPayload(db, key);
  return new Response(payload, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}
type FavoriteTitle = { zh: string; en: string };
declare const FAVORITE_TITLES: Record<string, FavoriteTitle>;
declare const READING_CHAPTER_BUCKETS: Record<string, string>;
const readingChapterBucketMap: Readonly<Record<string, string>> =
  typeof READING_CHAPTER_BUCKETS === "object" && READING_CHAPTER_BUCKETS ? READING_CHAPTER_BUCKETS : {};
const availableReadingChapterSet = new Set(
  Object.keys(FAVORITE_TITLES)
    .filter((path) => /^\/books\/[^/]+\/[^/]+\/$/.test(path))
    .map((path) => path.slice("/books/".length, -1)),
);

const BOOK_ALIASES: Record<string, string> = {
  "image-generation-workflows": "agent-engineering",
};

function canonicalBook(book: string) {
  return BOOK_ALIASES[book] ?? book;
}

/** Resolve a book merge and a single-chapter move to one storage target. */
function canonicalTarget(book: string, chapter: string) {
  return chapterTarget(canonicalBook(book), chapter);
}

/** Every stored book key that should be read or cleared for a canonical book. */
function favoriteBookKeys(book: string) {
  const canonical = canonicalBook(book);
  return [canonical, ...Object.keys(BOOK_ALIASES).filter((legacy) => BOOK_ALIASES[legacy] === canonical)];
}

function favoritePath(book: string, chapter: string) {
  return `/books/${book}/${chapter ? chapter + "/" : ""}`;
}

function legacyBookRedirect(path: string) {
  const from = "/books/image-generation-workflows";
  if (path === from || path.startsWith(from + "/")) {
    const rest = path.slice(from.length).replace(/^\/+/, "");
    if (!rest) return "/books/agent-engineering/";
    const target = "/books/agent-engineering/" + rest;
    // Directory routes keep the export's trailing slash; file-like suffixes
    // (index.html, index.txt, prefetch payloads) stay untouched.
    return /\.[a-z0-9]+$/i.test(rest) ? target : target + "/";
  }
  if (path === "/books/llm-knowledge-base" || path === "/books/llm-knowledge-base/index.html") {
    return "/categories/ai-era/";
  }
  return null;
}

function favoriteTarget(book: unknown, chapter: unknown) {
  const slug = /^[a-z0-9][a-z0-9-]{0,159}$/;
  if (
    typeof book !== "string" || !slug.test(book) ||
    typeof chapter !== "string" || (chapter !== "" && !slug.test(chapter))
  ) fail(400, "INVALID_TARGET", "收藏目标无效 / Invalid favorite target");
  return { book, chapter };
}

async function favoritesApi(request: Request, db: DB, path: string, emailAuth: boolean) {
  const user = await requireUser(request, db, false, emailAuth);
  await migrateChapterMoves(db, user.id);
  const method = request.method;
  const query = new URL(request.url).searchParams;
  if (method === "GET" && path === "/api/favorites") {
    const { results } = await db.prepare(
      "SELECT book,chapter FROM favorites WHERE user_id=? ORDER BY created_at DESC,rowid DESC",
    ).bind(user.id).all<{ book: string; chapter: string }>();
    const seen = new Set<string>();
    const items: { book: string; chapter: string; href: string | null; title: FavoriteTitle | null }[] = [];
    for (const item of results) {
      const target = canonicalTarget(item.book, item.chapter);
      const key = target.book + "\u0000" + target.chapter;
      if (seen.has(key)) continue;
      seen.add(key);
      // Prefer the canonical route; fall back to the legacy route so a
      // favorite whose chapter was not carried over stays reachable.
      const canonicalHref = favoritePath(target.book, target.chapter);
      const legacyHref = favoritePath(item.book, item.chapter);
      const href = FAVORITE_TITLES[canonicalHref]
        ? canonicalHref
        : FAVORITE_TITLES[legacyHref] ? legacyHref : null;
      items.push({ book: target.book, chapter: target.chapter, href, title: href ? FAVORITE_TITLES[href] : null });
    }
    return json({ items });
  }
  if (method === "GET" && path === "/api/favorites/status") {
    const requested = favoriteTarget(query.get("book"), query.get("chapter") ?? "");
    const target = canonicalTarget(requested.book, requested.chapter);
    const books = favoriteBookKeys(target.book);
    const found = await db.prepare(
      `SELECT 1 FROM favorites WHERE user_id=? AND book IN (${books.map(() => "?").join(",")}) AND chapter=?`,
    ).bind(user.id, ...books, target.chapter).first();
    return json({ saved: Boolean(found) });
  }
  if (method === "POST" && path === "/api/favorites") {
    const data = await body(request);
    const requested = favoriteTarget(data.book, data.chapter ?? "");
    const target = canonicalTarget(requested.book, requested.chapter);
    if (typeof data.saved !== "boolean")
      fail(400, "INVALID_STATE", "收藏状态无效 / Invalid favorite state");
    if (data.saved) {
      if (!FAVORITE_TITLES[favoritePath(target.book, target.chapter)])
        fail(404, "NOT_FOUND", "内容已下架 / Content unavailable");
      await db.prepare(
        "INSERT INTO favorites(user_id,book,chapter) VALUES(?,?,?) ON CONFLICT DO NOTHING",
      ).bind(user.id, target.book, target.chapter).run();
    } else {
      // Removing a favorite also clears the pre-merge row when present.
      const books = favoriteBookKeys(target.book);
      await db.prepare(
        `DELETE FROM favorites WHERE user_id=? AND book IN (${books.map(() => "?").join(",")}) AND chapter=?`,
      ).bind(user.id, ...books, target.chapter).run();
    }
    return json({ saved: data.saved });
  }
  return fail(404, "NOT_FOUND", "接口不存在 / Endpoint not found");
}

const favoriteCardResolver: CardTargetResolver = {
  canonicalTarget,
  bookKeys: favoriteBookKeys,
  chapterPath: favoritePath,
  chapterTitle: (path) => (Object.hasOwn(FAVORITE_TITLES, path) ? FAVORITE_TITLES[path] : undefined),
};

async function questionApi(request: Request, db: DB, emailAuth: boolean) {
  const user = await requireUser(request, db, false, emailAuth);
  const query = new URL(request.url).searchParams;
  if (query.get("account") !== user.id) fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
  const { book, chapter } = favoriteTarget(query.get("book") ?? "", query.get("chapter") ?? "");
  const key = query.get("key");
  if (!chapter || !isValidCardKey(key)) return fail(400, "INVALID_TARGET", "题目标识无效 / Invalid question");
  const data = await parsedChapter(db, book, chapter);
  for (const [lang, version] of Object.entries(data.versions)) {
    const q = version?.questions?.find(item => item.key === key);
    if (q && version) return json({ lang, ...questionText(version.body, q) });
  }
  return fail(404, "NOT_FOUND", "原题已调整 / Question unavailable");
}

async function chapterBootstrapApi(request: Request, db: DB, emailAuth: boolean) {
  const user = await requireUser(request, db, false, emailAuth);
  const query = new URL(request.url).searchParams;
  const requested = favoriteTarget(query.get("book"), query.get("chapter") ?? "");
  if (!requested.chapter) fail(400, "INVALID_TARGET", "请指定章节 / Chapter required");
  const target = canonicalTarget(requested.book, requested.chapter);
  if (!Object.hasOwn(FAVORITE_TITLES, favoritePath(target.book, target.chapter)))
    fail(404, "NOT_FOUND", "内容已下架 / Content unavailable");
  await migrateChapterMoves(db, user.id, target);
  const { progress, highlights } = chapterReadingQueries(db, user.id, target);
  const books = favoriteBookKeys(target.book);
  const favStatus = db.prepare(
    `SELECT 1 AS found FROM favorites WHERE user_id=? AND book IN (${books.map(() => "?").join(",")}) AND chapter=?`,
  ).bind(user.id, ...books, target.chapter);
  const favCards = chapterFavoriteCardsQuery(db, user.id, target, favoriteCardResolver);
  const annotations = readingAnnotationsChapterQuery(db, user.id, target);
  const [progressRes, highlightsRes, favStatusRes, favCardsRes, annotationsRes] = await db.batch([
    progress,
    highlights,
    favStatus,
    favCards,
    annotations,
  ]);
  const existingCsrf = cookie(request, CSRF);
  const hasCsrf = /^[a-f0-9]{64}$/.test(existingCsrf);
  const csrfToken = hasCsrf ? existingCsrf : randomToken();
  const headers: Record<string, string> = hasCsrf ? {} : { "Set-Cookie": setCookie(CSRF, csrfToken, 3600) };
  return json(
    {
      user: publicUser(user),
      csrfToken,
      readingState: {
        account: user.id,
        progress: (progressRes.results ?? []) as ReadingProgressEntry[],
        highlights: mapHighlightRows((highlightsRes.results ?? []) as ReadingHighlight[]),
      },
      favoriteSaved: Boolean((favStatusRes.results ?? []).length),
      favoriteCards: {
        account: user.id,
        items: mapFavoriteCardRows((favCardsRes.results ?? []) as FavoriteCardRow[], favoriteCardResolver),
      },
      annotations: {
        account: user.id,
        annotations: await recoverChapterAnnotationExcerpts(
          db,
          CONTENT_VERSION,
          target,
          mapReadingAnnotationRows((annotationsRes.results ?? []) as Parameters<typeof mapReadingAnnotationRows>[0]),
        ),
      },
    },
    200,
    headers,
  );
}

async function favoriteCardsApi(request: Request, db: DB, emailAuth: boolean) {
  const user = await requireUser(request, db, false, emailAuth);
  const method = request.method;
  const query = new URL(request.url).searchParams;

  if (method === "GET") {
    if (query.has("account") && query.get("account") !== user.id)
      fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
    const rawBook = query.get("book");
    const rawChapter = query.get("chapter");
    let book: string | null = null;
    let chapter: string | null = null;
    if (rawBook !== null && rawBook !== "") {
      const requested = favoriteTarget(rawBook, rawChapter ?? "");
      book = requested.book;
      chapter = requested.chapter || null;
    } else if (rawChapter !== null && rawChapter !== "") {
      fail(400, "INVALID_TARGET", "按章节筛选时必须指定书籍 / Book is required when filtering by chapter");
    }
    return json(
      await listFavoriteCards(
        db,
        user.id,
        { book, chapter, kind: query.get("kind") || null },
        favoriteCardResolver,
        fail,
      ),
    );
  }

  if (method === "PUT") {
    const data = await body(request);
    if (data.account !== undefined && data.account !== user.id)
      fail(409, "ACCOUNT_CHANGED", "账号已切换，请刷新页面 / Account changed; refresh the page");
    const requested = favoriteTarget(data.book, data.chapter);
    const target = canonicalTarget(requested.book, requested.chapter);
    await limit(db, `favorite-cards:${user.id}`, 180, 60, {
      code: "FAVORITE_CARDS_RATE_LIMITED",
      message: "操作较频繁，请稍后再试 / Too many requests; please try again shortly",
    });
    return json(await upsertFavoriteCard(db, user.id, target, data, favoriteCardResolver, fail));
  }

  if (method === "DELETE") {
    const isJson = request.headers.get("Content-Type")?.startsWith("application/json");
    const data = isJson ? await body(request) : null;
    const account = data ? data.account : query.get("account") ?? undefined;
    if (account !== undefined && account !== user.id)
      fail(409, "ACCOUNT_CHANGED", "账号已切换，请刷新页面 / Account changed; refresh the page");
    const requested = favoriteTarget(
      data ? data.book : query.get("book"),
      data ? data.chapter : query.get("chapter"),
    );
    const target = canonicalTarget(requested.book, requested.chapter);
    const cardKey = data ? data.cardKey : query.get("cardKey");
    await limit(db, `favorite-cards:${user.id}`, 180, 60, {
      code: "FAVORITE_CARDS_RATE_LIMITED",
      message: "操作较频繁，请稍后再试 / Too many requests; please try again shortly",
    });
    return json(await deleteFavoriteCard(db, user.id, target, cardKey, favoriteCardResolver, fail));
  }

  return fail(405, "METHOD_NOT_ALLOWED", "不支持此操作 / Method not allowed");
}

type GuestbookRow = {
  id: number; user_id: string; message: string; created_at: number; nickname: string;
  parent_id: number | null; reply_to_nickname: string; placeholder: number;
};
type GuestbookItem = {
  id: number; message: string; created_at: number; nickname: string; own: boolean;
  parentId: number | null; replyTo: string; placeholder: boolean; replies: GuestbookItem[];
};
function guestbookItem(row: GuestbookRow, viewerId: string): GuestbookItem {
  const placeholder = row.placeholder === 1;
  return {
    id: row.id,
    // The stored marker keeps an older Worker readable; the current API never
    // returns it as the author's original text.
    message: placeholder ? "" : row.message,
    created_at: row.created_at,
    nickname: placeholder ? "" : row.nickname,
    own: !placeholder && row.user_id === viewerId,
    parentId: row.parent_id,
    // Mentions of the reserved account can remain if an older Worker handled a
    // reply during deployment; never show them as the deleted member.
    replyTo: row.reply_to_nickname === DELETED_AUTHOR_USERNAME ? "" : row.reply_to_nickname,
    placeholder,
    replies: [],
  };
}
async function guestbookApi(request: Request, db: DB, path: string, emailAuth: boolean) {
  const moderation = path === "/api/admin/guestbook";
  const user = await requireUser(request, db, moderation, emailAuth);
  const method = request.method;
  if (method === "GET") {
    const before = Number(new URL(request.url).searchParams.get("before") ?? Number.MAX_SAFE_INTEGER);
    if (!Number.isSafeInteger(before) || before < 1)
      fail(400, "INVALID_CURSOR", "分页参数无效 / Invalid page cursor");
    // Public pages list roots newest-first; hidden-site moderation lists every
    // hidden entry flat, so a hidden reply stays actionable on its own.
    const { results } = await db.prepare(
      moderation
        ? "SELECT g.id,g.user_id,g.message,g.created_at,g.parent_id,g.reply_to_nickname,g.placeholder,u.username AS nickname FROM guestbook_entries g JOIN users u ON u.id=g.user_id WHERE g.hidden=1 AND g.id<? ORDER BY g.id DESC LIMIT 21"
        : "SELECT g.id,g.user_id,g.message,g.created_at,g.parent_id,g.reply_to_nickname,g.placeholder,u.username AS nickname FROM guestbook_entries g JOIN users u ON u.id=g.user_id WHERE g.parent_id IS NULL AND g.hidden=0 AND g.id<? ORDER BY g.id DESC LIMIT 21",
    ).bind(before).all<GuestbookRow>();
    const items = results.slice(0, 20).map((row) => guestbookItem(row, user.id));
    if (!moderation && items.length) {
      const placeholders = items.map(() => "?").join(",");
      const { results: replies } = await db.prepare(
        `SELECT g.id,g.user_id,g.message,g.created_at,g.parent_id,g.reply_to_nickname,g.placeholder,u.username AS nickname FROM guestbook_entries g JOIN users u ON u.id=g.user_id WHERE g.parent_id IN (${placeholders}) AND g.hidden=0 ORDER BY g.id ASC`,
      ).bind(...items.map((item) => item.id)).all<GuestbookRow>();
      const threads = new Map(items.map((item) => [item.id, item]));
      for (const row of replies)
        threads.get(row.parent_id!)?.replies.push(guestbookItem(row, user.id));
    }
    return json({ items, next: results.length > 20 ? items[19].id : null, canModerate: user.role === "admin" });
  }
  if (method === "POST") {
    const data = await body(request);
    if (path === "/api/guestbook" && data.action === "publish") {
      const message = text(data, "message", 1, 1000);
      // Replies always attach to the thread root. Replying to a reply records
      // that reply's author as the visible target, keeping one level of depth.
      let parentId: number | null = null, replyTo = "";
      if (data.parentId !== undefined && data.parentId !== null) {
        const targetId = data.parentId;
        if (typeof targetId !== "number" || !Number.isSafeInteger(targetId) || targetId < 1)
          fail(400, "INVALID_PARENT", "回复目标无效 / Invalid reply target");
        const target = await db.prepare(
          "SELECT g.id,g.parent_id,g.hidden,g.placeholder,u.username AS nickname FROM guestbook_entries g JOIN users u ON u.id=g.user_id WHERE g.id=?",
        ).bind(targetId).first<{
          id: number; parent_id: number | null; hidden: number; placeholder: number; nickname: string;
        }>();
        if (!target || target.hidden)
          fail(404, "NOT_FOUND", "留言不存在或已隐藏 / Message unavailable");
        const rootId = target.parent_id ?? target.id;
        if (rootId !== target.id) {
          const root = await db.prepare("SELECT hidden FROM guestbook_entries WHERE id=?")
            .bind(rootId).first<{ hidden: number }>();
          if (!root || root.hidden)
            fail(404, "NOT_FOUND", "留言不存在或已隐藏 / Message unavailable");
        }
        parentId = rootId;
        replyTo = target.placeholder === 1 ? "" : target.nickname;
      }
      await limit(db, `guestbook:v2:${user.id}`, 20, 60, {
        code: "GUESTBOOK_RATE_LIMITED",
        message: "留言发送较频繁，请稍后再试 / Posting too frequently; please try again shortly",
      });
      const createdAt = now();
      const entry = await db.prepare(
        "INSERT INTO guestbook_entries(user_id,message,parent_id,reply_to_nickname,created_at) VALUES(?,?,?,?,?) RETURNING id",
      ).bind(user.id, message, parentId, replyTo, createdAt).first<{ id: number }>();
      if (!entry) fail(500, "SAVE_FAILED", "留言保存失败 / Could not save message");
      return json({
        item: {
          id: entry.id, message, created_at: createdAt, nickname: user.nickname, own: true,
          parentId, replyTo, placeholder: false, replies: [],
        } satisfies GuestbookItem,
      }, 201);
    }
    const id = data.id;
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1)
      fail(400, "INVALID_ID", "留言编号无效 / Invalid message ID");
    if (moderation && (data.action === "hide" || data.action === "restore")) {
      const result = await db.prepare("UPDATE guestbook_entries SET hidden=? WHERE id=?")
        .bind(data.action === "hide" ? 1 : 0, id).run();
      if (!result.meta.changes) fail(404, "NOT_FOUND", "留言不存在 / Message not found");
      return json({ ok: true });
    }
    if (!moderation && data.action === "delete") {
      const result = await db.prepare("DELETE FROM guestbook_entries WHERE id=? AND user_id=?")
        .bind(id, user.id).run();
      if (!result.meta.changes) fail(404, "NOT_FOUND", "留言不存在 / Message not found");
      return json({ ok: true });
    }
  }
  return fail(404, "NOT_FOUND", "接口不存在 / Endpoint not found");
}


function submissionTitle(message: string, url: string, source: string) {
    let base = message.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? '';
    if (!base && url) {
        try {
            const path = decodeURIComponent(new URL(url).pathname).replace(/\/+$/, '');
            base = new URL(url).hostname + (path && path !== '/' ? path : '');
        }
        catch {
            base = url;
        }
    }
    base = (base || '投稿 / Submission').slice(0, 100);
    if (source === 'donation') {
        const prefix = '打赏捎信 · ';
        base = (base.startsWith(prefix) ? base : prefix + base).slice(0, 100);
    }
    return base;
}

async function submissionsApi(request: Request, db: DB, path: string, emailAuth: boolean) {
    const admin = path === '/api/admin/submissions', user = await requireUser(request, db, admin, emailAuth);
    if (request.method === 'GET') {
        const params = new URL(request.url).searchParams;
        if (!admin && params.has('account') && params.get('account') !== user.id)
            fail(409, 'ACCOUNT_CHANGED', '账号已切换 / Account changed');
        const before = Number(params.get('before') ?? Number.MAX_SAFE_INTEGER);
        const status = params.get('status') ?? '';
        const source = params.get('source') ?? '';
        if (!Number.isSafeInteger(before) || before < 1 || !['', 'pending', 'adopted', 'declined'].includes(status) ||
            (admin && !['', 'submission', 'donation'].includes(source)))
            fail(400, 'INVALID_FILTER', '筛选无效 / Invalid filter');
        const columns = 's.id,s.title,s.summary,s.message,s.url,s.status,s.source,s.version,s.created_at';
        const clientQuery = () => db.prepare(`SELECT ${columns},CASE WHEN s.source='donation' THEN '' ELSE s.note END AS note FROM submissions s
            WHERE s.user_id=? AND s.id<? ORDER BY s.id DESC LIMIT 21`).bind(user.id, before);
        const adminQuery = () => {
            const filter = source ? " AND s.source=?" : "";
            return db.prepare(`SELECT ${columns},s.note,u.username AS author FROM submissions s
                JOIN users u ON s.user_id=u.id WHERE s.id<? AND (?='' OR s.status=?)${filter}
                ORDER BY s.id DESC LIMIT 21`).bind(before, status, status, ...(source ? [source === 'donation' ? 'donation' : ''] : []));
        };
        const { results } = await (admin ? adminQuery() : clientQuery()).all();
        const items = results.slice(0, 20);
        return json({ items, next: results.length > 20 ? items[19].id : null, canModerate: user.role === 'admin' });
    }
    if (request.method !== 'POST')
        fail(405, 'METHOD_NOT_ALLOWED', '不支持此操作 / Method not allowed');
    const data: Record<string, unknown> = { summary: '', message: '', url: '', note: '', ...await body(request) };
    if (admin) {
        // Moderation is compare-and-swap: the panel sends the version it read,
        // and a reader withdrawal or another administrator wins cleanly.
        const donationNote = data.action === 'donation-note';
        const status = String(data.status);
        if (!Number.isSafeInteger(data.id) || !Number.isSafeInteger(data.version) || (data.version as number) < 0
            || (!donationNote && !['pending', 'adopted', 'declined'].includes(status)))
            fail(400, 'INVALID_STATUS', '状态或版本无效 / Invalid status or version');
        const source = donationNote ? 'donation' : '';
        const updated = await db.prepare(`UPDATE submissions SET ${donationNote ? '' : 'status=?,'}note=?,version=version+1 WHERE id=? AND version=? AND source=? RETURNING version`)
            .bind(...(donationNote ? [] : [status]), text(data, 'note', 0, 300), data.id, data.version, source)
            .first<{ version: number }>();
        if (!updated) {
            const exists = await db.prepare('SELECT 1 AS found FROM submissions WHERE id=? AND source=?').bind(data.id, source).first();
            if (!exists)
                fail(404, 'NOT_FOUND', '投稿不存在 / Submission not found');
            fail(409, 'STALE_SUBMISSION', '投稿已更新，请刷新后重试 / Submission changed; refresh and try again');
        }
        return json({ ok: true, version: updated.version, ...(donationNote ? {} : { status }) });
    }
    if (data.account !== user.id)
        fail(409, 'ACCOUNT_CHANGED', '账号已切换，请刷新页面 / Account changed; refresh the page');
    if (data.action === 'withdraw') {
        if (!Number.isSafeInteger(data.id))
            fail(400, 'INVALID_ID', '编号无效 / Invalid ID');
        const result = await db.prepare("DELETE FROM submissions WHERE id=? AND user_id=? AND status!='adopted'").bind(data.id, user.id).run();
        if (!result.meta.changes)
            fail(404, 'NOT_FOUND', '投稿不存在或不能撤回 / Cannot withdraw');
        return json({ ok: true });
    }
    const requestId = text(data, 'requestId', 36, 36);
    if (!/^[a-f0-9-]{36}$/i.test(requestId))
        fail(400, 'INVALID_ID', '请求编号无效 / Invalid request ID');
    const old = await db.prepare('SELECT id FROM submissions WHERE user_id=? AND request_id=?').bind(user.id, requestId).first();
    if (old)
        return json({ ok: true, id: old.id });
    const summary = text(data, 'summary', 0, 300), message = text(data, 'message', 0, 2000), url = text(data, 'url', 0, 2048);
    // `source` is a server-side marker only. No payment state is checked or
    // stored; the donation dialog merely chooses the note's provenance label.
    const source = data.source === undefined || data.source === '' ? '' : data.source;
    if (source !== '' && source !== 'donation')
        fail(400, 'INVALID_SOURCE', '来源无效 / Invalid source');
    if (!message && !url)
        fail(400, 'EMPTY_SUBMISSION', '请填写正文或链接 / Add text or a link');
    if (url) {
        try {
            if (!['http:', 'https:'].includes(new URL(url).protocol))
                throw new Error();
        }
        catch {
            fail(400, 'INVALID_URL', '仅支持 HTTP/HTTPS 链接 / HTTP(S) links only');
        }
    }
    // Titles are derived here so callers cannot inject a misleading label.
    const title = submissionTitle(message, url, source);
    await limit(db, `submission-user:${user.id}`, 3, 86400);
    await limit(db, `submission-ip:${request.headers.get('CF-Connecting-IP') ?? 'local'}`, 20, 86400);
    const row = await db.prepare(`INSERT OR IGNORE INTO submissions(user_id,request_id,title,summary,message,url,source)
        SELECT ?,?,?,?,?,?,? WHERE ?='donation' OR
        (SELECT count(*) FROM submissions WHERE user_id=? AND status='pending' AND source='')<5 RETURNING id`)
        .bind(user.id, requestId, title, summary, message, url, source, source, user.id).first();
    if (!row) {
        const prior = await db.prepare('SELECT id FROM submissions WHERE user_id=? AND request_id=?').bind(user.id, requestId).first();
        if (prior)
            return json({ ok: true, id: prior.id });
        fail(429, 'PENDING_LIMIT', '最多保留五条待处理投稿 / Five pending submissions maximum');
    }
    return json({ ok: true, id: row.id }, 201);
}
async function donationRecordsApi(request: Request, db: DB) {
    if (request.method === 'GET') {
        const before = Number(new URL(request.url).searchParams.get('before') ?? Number.MAX_SAFE_INTEGER);
        if (!Number.isSafeInteger(before) || before < 1)
            fail(400, 'INVALID_FILTER', '筛选无效 / Invalid filter');
        const unlinked = new URL(request.url).searchParams.get('unlinked') === '1';
        const fields = 's.message,s.note,s.version,s.created_at AS sentAt,u.username AS author';
        const query = unlinked
            ? `SELECT s.id,${fields} FROM submissions s JOIN users u ON u.id=s.user_id
               WHERE s.source='donation' AND s.id<? AND NOT EXISTS
                 (SELECT 1 FROM donation_records d WHERE d.submission_id=s.id)
               ORDER BY s.id DESC LIMIT 21`
            : `SELECT d.id,d.donor,d.amount_fen AS amountFen,d.created_at AS createdAt,s.id AS submissionId,${fields}
               FROM donation_records d LEFT JOIN submissions s ON s.id=d.submission_id AND s.source='donation'
               LEFT JOIN users u ON u.id=s.user_id WHERE d.id<? ORDER BY d.id DESC LIMIT 21`;
        const { results } = await db.prepare(query).bind(before).all<{ id: number }>();
        return json({ items: results.slice(0, 20), next: results.length > 20 ? results[19].id : null });
    }
    if (request.method !== 'POST' && request.method !== 'PATCH')
        fail(405, 'METHOD_NOT_ALLOWED', '不支持此操作 / Method not allowed');
    const data = await body(request);
    const validId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
    const messageId = request.method === 'POST' ? data.submissionId ?? null : data.submissionId;
    if (messageId !== null && !validId(messageId))
        fail(400, 'INVALID_ID', '捎信编号无效 / Invalid message ID');
    // Validate availability in the write itself so two open tabs cannot claim the same message.
    const available = `(? IS NULL OR (EXISTS (SELECT 1 FROM submissions WHERE id=? AND source='donation')
        AND NOT EXISTS (SELECT 1 FROM donation_records WHERE submission_id=?)))`;
    const conflict = () => fail(409, 'DONATION_CHANGED', '记录或捎信已变更，请刷新后重试 / Record or message changed. Refresh and try again.');
    if (request.method === 'PATCH') {
        if (!validId(data.id) || (messageId === null ? !validId(data.previousId) : data.previousId !== null))
            fail(400, 'INVALID_ID', '关联参数无效 / Invalid link request');
        const result = await db.prepare(`UPDATE donation_records SET submission_id=?
            WHERE id=? AND submission_id IS ? AND ${available}`)
            .bind(messageId, data.id, data.previousId, messageId, messageId, messageId).run();
        if (!result.meta.changes) conflict();
        return json({ ok: true });
    }
    const donor = text(data, 'donor', 1, 100);
    const requestId = text(data, 'requestId', 36, 36);
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(requestId))
        fail(400, 'INVALID_ID', '请求编号无效 / Invalid request ID');
    const amount = text(data, 'amount', 1, 10);
    const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(amount);
    const amountFen = match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : 0;
    if (amountFen <= 0) fail(400, 'INVALID_AMOUNT', '请输入有效的打赏金额 / Enter a valid donation amount');
    const result = await db.prepare(
        `INSERT INTO donation_records(request_id,donor,amount_fen,submission_id)
         SELECT ?,?,?,? WHERE ${available} ON CONFLICT(request_id) DO NOTHING`,
    ).bind(requestId, donor, amountFen, messageId, messageId, messageId, messageId).run();
    if (result.meta.changes) return json({ ok: true }, 201);
    if (!await db.prepare('SELECT 1 FROM donation_records WHERE request_id=?').bind(requestId).first()) conflict();
    return json({ ok: true });
}

async function issuePasswordChallenge(db: DB, sessionHash: string, passwordHash: string) {
    const challenge = randomToken();
    const challengeHash = await digest(challenge);
    const inserted = await db.prepare(`
        INSERT INTO password_change_challenges(session_hash, challenge_hash, expires_at)
        SELECT s.token_hash, ?, unixepoch()+120
        FROM sessions s JOIN users u ON u.id=s.user_id
        WHERE s.token_hash=? AND s.expires_at>unixepoch() AND u.password_hash=? AND u.status='approved'
        ON CONFLICT(session_hash) DO UPDATE SET challenge_hash=excluded.challenge_hash, expires_at=excluded.expires_at
    `).bind(challengeHash, sessionHash, passwordHash).run();
    if (!inserted.meta.changes)
        fail(409, 'STALE_ACCOUNT', '账号已变化，请重新登录 / Account changed; sign in again');
    return json({ challenge });
}

async function finishPasswordChange(
    db: DB, request: Request, user: SessionUser, passwordHash: string, data: Record<string, unknown>,
) {
    const password = newPassword(data);
    const challenge = text(data, 'challenge', 64, 64);
    if (!/^[a-f0-9]{64}$/.test(challenge))
        fail(400, 'INVALID_INPUT', '验证凭据格式无效 / Invalid verification challenge');
    const [sessionHash, challengeHash] = await Promise.all([
        digest(cookie(request, SESSION)), digest(challenge),
    ]);
    // Claim before hashing so parallel replays can perform at most one hash.
    // A failed save can start over with a fresh current-password verification.
    const claimed = await db.prepare(`
        DELETE FROM password_change_challenges
        WHERE session_hash=? AND challenge_hash=? AND expires_at>unixepoch()
    `).bind(sessionHash, challengeHash).run();
    if (!claimed.meta.changes)
        fail(409, 'INVALID_PASSWORD_CHALLENGE', '请重新验证当前密码 / Verify your current password again');
    const hash = await hashPassword(password);
    const results = await db.batch([
        db.prepare(`UPDATE users SET password_hash=?,version=version+1
            WHERE id=? AND password_hash=? AND status='approved'
            AND EXISTS(SELECT 1 FROM sessions WHERE token_hash=? AND user_id=users.id AND expires_at>unixepoch())`)
            .bind(hash, user.id, passwordHash, sessionHash),
        db.prepare('DELETE FROM reset_tokens WHERE user_id=? AND changes()=1').bind(user.id),
    ]);
    if (!results[0].meta.changes)
        fail(409, 'STALE_ACCOUNT', '账号已变化，请重新登录 / Account changed; sign in again');
    return json({ ok: true }, 200, { 'Set-Cookie': setCookie(SESSION, '', 0) });
}

async function accountApi(request: Request, db: DB, path: string, env: AppEnv) {
    const features = { changePassword: env.ACCOUNT_CHANGE_PASSWORD_ENABLED === '1', deleteAccount: env.ACCOUNT_DELETE_ENABLED === '1' };
    const settings = request.method === 'GET' && path === '/api/account/settings';
    const verifying = path === '/api/account/password/verify';
    const user = await session(request, db, !settings, verifying);
    if (!user) fail(401, "UNAUTHENTICATED", "请先登录 / Please sign in");
    if (settings) {
        const email = env.AUTH_MODE === 'email'
            ? (await db.prepare('SELECT email FROM users WHERE id=?').bind(user.id).first<{ email: string | null }>())?.email ?? null
            : undefined;
        return json({ features, username: user.username, nickname: user.nickname, role: user.role, email });
    }
    if (request.method === 'POST' && path === '/api/account/email' && env.AUTH_MODE === 'email')
        return bindAccountEmail(request, db, env);
    const profile = path === '/api/account/profile';
    const deleting = path === '/api/account/delete';
    const savingPassword = path === '/api/account/password';
    if (request.method !== 'POST' || !(profile || deleting || verifying || savingPassword))
        fail(404, 'NOT_FOUND', '接口不存在 / Not found');
    if (!profile && !(deleting ? features.deleteAccount : features.changePassword))
        fail(503, 'FEATURE_UNAVAILABLE', '此功能暂时不可用，请稍后重试 / Feature temporarily unavailable; please try again later');
    if (deleting && user.role === 'admin')
        fail(403, 'ADMIN_DELETE_FORBIDDEN', '管理员不能自助注销 / Administrators cannot delete themselves');
    const passwordHash = user.password_hash;
    if (savingPassword) {
        if (!passwordHash || needsPasswordUpgrade(passwordHash))
            fail(409, 'MIGRATION_REQUIRED', '请先联系管理员迁移密码 / Password migration required');
        return finishPasswordChange(db, request, user, passwordHash, await body(request));
    }
    const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (verifying) {
        await limitPasswordVerification(db, user.id, ip);
    } else {
        await limit(db, `account:${user.id}`, 5, 3600);
        await limit(db, `account-ip:${ip}`, 20, 3600);
    }
    const data = await body(request);
    if (!passwordHash || needsPasswordUpgrade(passwordHash))
        fail(409, 'MIGRATION_REQUIRED', '请先联系管理员迁移密码 / Password migration required');
    if (!await verifyPassword(text(data, 'currentPassword', 1, 128, false), passwordHash))
        fail(400, 'INVALID_PASSWORD', '当前密码不正确 / Incorrect current password');
    if (verifying) {
        if (!user.session_hash) fail(401, 'UNAUTHENTICATED', '请先登录 / Please sign in');
        return issuePasswordChallenge(db, user.session_hash, passwordHash);
    }
    if (profile) {
        const username = text(data, 'username', 3, 32);
        if (!/^[a-z0-9_]+$/i.test(username))
            fail(400, 'INVALID_USERNAME', '用户名仅限字母、数字和下划线 / Use letters, digits and underscores only');
        // One public name: keep the legacy nickname column in sync for messages.
        const nickname = username;
        try {
            const results = await db.batch([
                db.prepare("UPDATE users SET username=?,nickname=?,version=version+1 WHERE id=? AND password_hash=? AND username=? COLLATE BINARY AND status='approved'")
                    .bind(username, nickname, user.id, passwordHash, user.username),
                // Reply targets store the public name at reply time. Keep old
                // mentions pointing at the same person after a rename; only run
                // this when the account update above actually applied.
                db.prepare("UPDATE guestbook_entries SET reply_to_nickname=? WHERE reply_to_nickname=? AND changes()=1")
                    .bind(username, user.username),
            ]);
            if (!results[0].meta.changes)
                fail(409, 'STALE_ACCOUNT', '账号已变化，请刷新后重试 / Account changed; refresh and try again');
        } catch (error) {
            if (error instanceof Error && error.message.includes('users.username'))
                fail(409, 'USERNAME_TAKEN', '用户名已被使用 / Username already taken');
            throw error;
        }
        return json({ ok: true, username, nickname });
    }
    const guard = "EXISTS(SELECT 1 FROM users WHERE id=? AND password_hash=? AND status='approved' AND role='user')";
    const statement = (sql: string, ...values: unknown[]) => db.prepare(sql).bind(...values);
    const results = await db.batch([
        // Keep a visible thread when other readers replied to this member's
        // root. The placeholder removes the original name and text but
        // preserves the row id, hidden state and reply target.
        statement(
            `INSERT INTO users(id,username,password_hash,nickname,reason,role,status,created_at)
             SELECT ?,?,?,?,?,?,?,?
             WHERE EXISTS(SELECT 1 FROM guestbook_entries g
               WHERE g.user_id=? AND g.parent_id IS NULL
                 AND EXISTS(SELECT 1 FROM guestbook_entries r WHERE r.parent_id=g.id AND r.user_id<>g.user_id))
               AND ${guard}
             ON CONFLICT(id) DO NOTHING`,
            DELETED_AUTHOR_ID, DELETED_AUTHOR_USERNAME, '', DELETED_AUTHOR_NICKNAME, '', 'user', 'disabled', 0, user.id, user.id, passwordHash,
        ),
        statement(
            `UPDATE guestbook_entries SET user_id=?,message=?,placeholder=1,reply_to_nickname=''
             WHERE user_id=? AND parent_id IS NULL
               AND EXISTS(SELECT 1 FROM guestbook_entries r WHERE r.parent_id=guestbook_entries.id AND r.user_id<>?)
               AND EXISTS(SELECT 1 FROM users WHERE id=?)
               AND ${guard}`,
            DELETED_AUTHOR_ID, DELETED_AUTHOR_MESSAGE, user.id, user.id, DELETED_AUTHOR_ID, user.id, passwordHash,
        ),
        // Own replies and roots without other readers' replies disappear as
        // before; the cascade above no longer reaches preserved threads.
        statement(`DELETE FROM guestbook_entries WHERE user_id=? AND ${guard}`, user.id, user.id, passwordHash),
        // Old reply targets anywhere in the board pointed at this member's public
        // name; clear them so the deleted identity is not left behind.
        statement(
            `UPDATE guestbook_entries SET reply_to_nickname=''
             WHERE reply_to_nickname=? AND placeholder=0
               AND ${guard}`,
            user.username, user.id, passwordHash,
        ),
        statement(`DELETE FROM reset_tokens WHERE user_id=? AND ${guard}`, user.id, user.id, passwordHash),
        statement(`DELETE FROM review_logs WHERE (user_id=? OR admin_id=?) AND ${guard}`, user.id, user.id, user.id, passwordHash),
        statement("DELETE FROM users WHERE id=? AND password_hash=? AND status='approved' AND role='user'", user.id, passwordHash),
    ]);
    if (!results.at(-1)?.meta.changes)
        fail(409, 'STALE_ACCOUNT', '账号已变化，请重新登录 / Account changed; sign in again');
    return json({ ok: true }, 200, { 'Set-Cookie': setCookie(SESSION, '', 0) });
}

async function api(request: Request, db: DB, path: string, env: AppEnv, ctx: ExecutionContext) {
  const method = request.method;
  const emailAuth = env.AUTH_MODE === "email";
  if (method === "GET" && path === "/api/auth/csrf") {
    const token = randomToken();
    return json({ token }, 200, { "Set-Cookie": setCookie(CSRF, token, 3600) });
  }
  if (!["GET", "HEAD"].includes(method)) csrf(request);
  if (method === "POST" && emailAuth && path === "/api/auth/email-code")
    return sendEmailCode(request, db, env, ctx, await body(request));
  if (path === "/api/submissions" || path === "/api/admin/submissions") return submissionsApi(request, db, path, emailAuth);
  if (path === "/api/reading-state") {
    const user = await requireUser(request, db, false, emailAuth);
    const query = new URL(request.url).searchParams;
    if (method === "GET") {
      if (query.get("history") === "1") {
        await migrateChapterMoves(db, user.id);
        const before = query.get("before");
        const rawBook = query.get("book");
        let book: string | null = null;
        if (rawBook) {
          const requested = favoriteTarget(rawBook, "");
          book = canonicalTarget(requested.book, "").book;
        }
        const rawLimit = query.get("limit");
        const limit = rawLimit === null || rawLimit === "" ? undefined : Number(rawLimit);
        return json(await getReadingHistory(db, user.id, availableReadingChapterSet, { before, book, limit }, fail));
      }
      if (!query.has("book") && !query.has("chapter")) {
        await migrateChapterMoves(db, user.id);
        return json(await getReadingState(db, user.id, null, undefined, readingChapterBucketMap));
      }
      const requested = favoriteTarget(query.get("book"), query.get("chapter") ?? "");
      const target = canonicalTarget(requested.book, requested.chapter);
      await migrateChapterMoves(db, user.id, target);
      return json(await getReadingState(db, user.id, target));
    }
    if (method === "POST") {
      const data = await body(request);
      if (data.action === "clear-old-history") {
        if (data.account !== user.id) fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
        await clearOldHistory(db, user.id);
        return json({ ok: true });
      }
      if (data.action === "import") {
        if (data.account !== user.id) fail(409, "ACCOUNT_CHANGED", "账号已切换 / Account changed");
        if (!Array.isArray(data.entries) || data.entries.length > 32)
          fail(400, "INVALID_READING_STATE", "阅读记录无效 / Invalid reading state");
        const entries = data.entries.flatMap((item: unknown) => {
          if (!item || typeof item !== "object") return [];
          const entry = item as Record<string, unknown>;
          const { book: key, chapter, percent, openedAt } = entry;
          if (typeof key !== "string" || typeof chapter !== "string" || !chapter ||
            typeof percent !== "number" || !Number.isFinite(percent) || percent < 0 || percent > 100 ||
            typeof openedAt !== "number" || !Number.isSafeInteger(openedAt) || openedAt < 0) return [];
          const target = canonicalTarget(key, chapter);
          if (!Object.hasOwn(FAVORITE_TITLES, favoritePath(target.book, target.chapter))) return [];
          return [{ book: target.book, chapter: target.chapter, percent, openedAt: Math.min(openedAt, Date.now()) }];
        });
        await migrateChapterMoves(db, user.id);
        await importReadingProgress(db, user.id, entries);
        return json({ ok: true });
      }
      const requested = favoriteTarget(data.book, data.chapter);
      const target = canonicalTarget(requested.book, requested.chapter);
      if (!target.chapter || !Object.hasOwn(FAVORITE_TITLES, favoritePath(target.book, target.chapter)))
        fail(404, "NOT_FOUND", "内容已下架 / Content unavailable");
      await migrateChapterMoves(db, user.id, target);
      return json(await saveReadingState(db, user.id, target, data, fail));
    }
    fail(405, "METHOD_NOT_ALLOWED", "不支持此操作 / Method not allowed");
  }
  if (path === "/api/reading-annotations/all" && method === "GET") {
    const user = await requireUser(request, db, false, emailAuth);
    const before = Number(new URL(request.url).searchParams.get("before") ?? Number.MAX_SAFE_INTEGER);
    if (!Number.isSafeInteger(before) || before <= 0)
      fail(400, "INVALID_CURSOR", "分页参数无效 / Invalid cursor");
    const { next, rows } = await annotationPage(db, user.id, before);
    const excerpts = await annotationPageExcerpts(db, CONTENT_VERSION, rows, canonicalTarget);
    const items = rows.map(({ cursor, book, chapter, quote: _quote, ...note }, index) => {
      const target = canonicalTarget(book, chapter);
      const path = favoritePath(target.book, target.chapter);
      const article = FAVORITE_TITLES[path] ?? null;
      return { ...target, ...note, excerpt: excerpts[index], article, href: article ? path : null };
    });
    return json({ account: user.id, next, items });
  }
  if (path === "/api/reading-annotations") {
    const user = await requireUser(request, db, false, emailAuth);
    const query = new URL(request.url).searchParams;
    if (method === "GET") {
      const requested = favoriteTarget(query.get("book"), query.get("chapter") ?? "");
      if (!requested.chapter)
        fail(400, "INVALID_TARGET", "请指定章节 / Chapter required");
      const target = canonicalTarget(requested.book, requested.chapter);
      if (!Object.hasOwn(FAVORITE_TITLES, favoritePath(target.book, target.chapter)))
        fail(404, "NOT_FOUND", "内容已下架 / Content unavailable");
      await migrateChapterMoves(db, user.id, target);
      return json(await getReadingAnnotations(db, user.id, target, CONTENT_VERSION));
    }
    if (method === "POST") {
      const data = await body(request);
      const requested = favoriteTarget(data.book, data.chapter);
      const target = canonicalTarget(requested.book, requested.chapter);
      if (!target.chapter || (data.action !== "delete" && !Object.hasOwn(FAVORITE_TITLES, favoritePath(target.book, target.chapter))))
        fail(404, "NOT_FOUND", "内容已下架 / Content unavailable");
      await migrateChapterMoves(db, user.id, target);
      await limit(db, `annotations:${user.id}`, 240, 60, {
        code: "ANNOTATION_RATE_LIMITED",
        message: "批注保存较频繁，请稍后再试 / Saving annotations too frequently; please try again shortly",
      });
      return json(await saveReadingAnnotation(db, user.id, target, data, fail));
    }
    fail(405, "METHOD_NOT_ALLOWED", "不支持此操作 / Method not allowed");
  }
  if (path.startsWith("/api/account/")) return accountApi(request,db,path,env);
  if (path === "/api/guestbook" || path === "/api/admin/guestbook")
    return guestbookApi(request, db, path, emailAuth);
  if (path === "/api/chapter-bootstrap" && method === "GET")
    return chapterBootstrapApi(request, db, emailAuth);
  if (path === "/api/favorites" || path === "/api/favorites/status")
    return favoritesApi(request, db, path, emailAuth);
  if (path === "/api/question" && request.method === "GET") return questionApi(request, db, emailAuth);
  if (path === "/api/favorite-cards")
    return favoriteCardsApi(request, db, emailAuth);
  const ip = request.headers.get("CF-Connecting-IP") ?? "local";
  if (method === "POST" && path === "/api/auth/register") {
    if (emailAuth) return registerWithEmail(request, db, env, await body(request));
    await limit(db, `register:${ip}`, 5, 3600);
    const data = await body(request);
    const username = text(data, "username", 3, 32);
    if (!/^[a-z0-9_]+$/i.test(username))
      fail(
        400,
        "INVALID_USERNAME",
        "用户名仅可用字母、数字和下划线 / Letters, digits and underscores only",
      );
    const password = newPassword(data);
    const nickname = username,
      code =
        data.inviteCode === undefined ? "" : text(data, "inviteCode", 0, 128),
      reason = data.reason === undefined ? "" : text(data, "reason", 0, 2000);
    // The form offers two explicit paths. A blank invite is only an application
    // when it carries a reason; neither value must not pass as either path.
    if (!code && !reason)
      fail(
        400,
        "REASON_REQUIRED",
        "没有邀请码时请填写申请理由 / Describe why you are applying when you have no invite",
      );
    // Skip the expensive KDF for a name that is already taken. The UNIQUE
    // constraint below remains authoritative for concurrent registrations.
    const taken = await db
      .prepare("SELECT 1 AS found FROM users WHERE username=?")
      .bind(username)
      .first<{ found: number }>();
    if (taken)
      fail(409, "USERNAME_TAKEN", "用户名已存在 / Username already exists");
    let inviteId: string | null = null;
    if (code) {
      await limit(db, `invite:${ip}`, 10, 3600);
      // Short codes may already carry the keyed HMAC hash; without a usable
      // key only the historical SHA-256 hash is looked up, which fails closed
      // for keyed rows but keeps un-backfilled codes working.
      const keys = isShortInviteCode(code)
        ? await importInviteKeysIfConfigured(env.INVITE_CODE_ENCRYPTION_KEY)
        : null;
      const hashes = await inviteCodeHashes(code, keys);
      const invite = await db
        .prepare(
          `SELECT id FROM invites WHERE code_hash IN (${hashes.map(() => "?").join(",")}) AND revoked=0 AND expires_at>? AND uses<max_uses`,
        )
        .bind(...hashes, now())
        .first<{ id: string }>();
      if (!invite)
        fail(
          400,
          "INVITE_UNAVAILABLE",
          "邀请码无效、过期或已用尽；可移除后申请人工审核 / Remove the unavailable invite to apply for review",
        );
      inviteId = invite.id;
    }
    const hash = await hashPassword(password);
    try {
      await db
        .prepare(
          "INSERT INTO users(id,username,password_hash,nickname,reason,status,invite_id,created_at) VALUES(?,?,?,?,?,?,?,?)",
        )
        .bind(
          crypto.randomUUID(),
          username,
          hash,
          nickname,
          reason,
          inviteId ? "approved" : "pending",
          inviteId,
          now(),
        )
        .run();
    } catch (error) {
      const message = String(error);
      if (message.includes("users.username"))
        fail(409, "USERNAME_TAKEN", "用户名已存在 / Username already exists");
      if (message.includes("INVITE_UNAVAILABLE"))
        fail(
          400,
          "INVITE_UNAVAILABLE",
          "邀请码已不可用，可移除后申请人工审核 / Invite no longer available",
        );
      throw error;
    }
    return json({ status: inviteId ? "approved" : "pending" }, 201);
  }
  if (method === "POST" && path === "/api/auth/login") {
    const network = await limit(db, `login-ip:${ip}`, 20, 900);
    const data = await body(request);
    const byEmail = emailAuth && typeof data.email === "string";
    const identifier = byEmail ? normalizeEmail(text(data, "email", 3, 254)) : text(data, "username", 3, 32).toLowerCase();
    const password = text(data, "password", 1, 128, false);
    if (!identifier || (!byEmail && !/^[a-z0-9_]+$/.test(identifier)))
      fail(
        401,
        "INVALID_CREDENTIALS",
        "登录信息或密码错误 / Incorrect login details or password",
      );
    const account = await limit(db, `login-${byEmail ? "email" : "user"}:${identifier}`, 10, 900);
    const identity = byEmail ? "email=?" : emailAuth ? "username=? AND email IS NULL" : "username=?";
    const user = await db
      .prepare(`SELECT * FROM users WHERE ${identity}`)
      .bind(identifier)
      .first<User>();
    if (!(await verifyPassword(password, user?.password_hash)))
      fail(
        401,
        "INVALID_CREDENTIALS",
        "登录信息或密码错误 / Incorrect login details or password",
      );
    if (!user || user.status !== "approved")
      return json(
        {
          code: "ACCOUNT_STATUS",
          status: user?.status,
          message: "账号尚未获准登录 / Account not approved",
        },
        403,
      );
    if (needsPasswordUpgrade(user.password_hash)) {
      const replacement = await hashPassword(password);
      const updated = await db
        .prepare(
          `UPDATE users SET password_hash=?,version=version+1 WHERE id=? AND password_hash=? AND status='approved' AND ${identity}`,
        )
        .bind(replacement, user.id, user.password_hash, identifier)
        .run();
      if (updated.meta.changes) user.password_hash = replacement;
      else {
        const current = await db
          .prepare("SELECT password_hash,status FROM users WHERE id=?")
          .bind(user.id)
          .first<{ password_hash: string; status: string }>();
        if (
          !current ||
          current.status !== "approved" ||
          !(await verifyPassword(password, current.password_hash))
        )
          fail(
            409,
            "ACCOUNT_CHANGED",
            "账号已更新，请重试 / Account changed; retry",
          );
        user.password_hash = current.password_hash;
      }
    }
    const token = randomToken(),
      tokenHash = await digest(token);
    // Recheck password and status atomically: a concurrent disable/reset cannot create a surviving session.
    const [result] = await db.batch([
      db.prepare(
        `INSERT INTO sessions(token_hash,user_id,expires_at,created_at) SELECT ?,id,?,? FROM users WHERE id=? AND password_hash=? AND status='approved' AND ${identity}`,
      ).bind(tokenHash, now() + 604800, now(), user.id, user.password_hash, identifier),
      // Release only this successful request's reservations. Never reset concurrent
      // failures or decrement a new window that started during password verification.
      db.prepare(`UPDATE rate_limits SET count=count-1
        WHERE ((key=? AND expires_at=?) OR (key=? AND expires_at=?))
          AND count>0 AND EXISTS (SELECT 1 FROM sessions WHERE token_hash=?)`)
        .bind(network.hash, network.expires, account.hash, account.expires, tokenHash),
    ]);
    if (!result.meta.changes)
      fail(
        409,
        "ACCOUNT_CHANGED",
        "账号已更新，请重试 / Account changed; retry",
      );
    return json({ user: publicUser(user) }, 200, {
      "Set-Cookie": setCookie(SESSION, token, 604800),
    });
  }
  if (method === "GET" && path === "/api/auth/me") {
    const user = await session(request, db);
    return json({ user: user ? publicUser(user) : null });
  }
  if (method === "POST" && path === "/api/auth/logout") {
    await db
      .prepare("DELETE FROM sessions WHERE token_hash=?")
      .bind(await digest(cookie(request, SESSION)))
      .run();
    return json({ ok: true }, 200, { "Set-Cookie": setCookie(SESSION, "", 0) });
  }
  if (method === "POST" && path === "/api/auth/reset-password") {
    const data = await body(request);
    if (emailAuth && typeof data.email === "string") return resetWithEmail(request, db, env, data);
    await limit(db, `reset:${ip}`, 5, 3600);
    const legacyOnly = emailAuth ? " AND email IS NULL" : "";
    const token = text(data, "token", 64, 64),
      password = newPassword(data);
    const tokenHash = await digest(token);
    const valid = await db
      .prepare(
        `SELECT t.user_id FROM reset_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? AND t.used_at IS NULL AND t.expires_at>? AND u.status!='disabled'${legacyOnly}`,
      )
      .bind(tokenHash, now())
      .first();
    if (!valid)
      fail(
        400,
        "INVALID_RESET",
        "重置凭据无效或已过期 / Invalid or expired reset credential",
      );
    const hash = await hashPassword(password),
      time = now();
    const results = await db.batch([
      db
        .prepare(
          `UPDATE users SET password_hash=?,version=version+1 WHERE status!='disabled'${legacyOnly} AND id=(SELECT user_id FROM reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>?)`,
        )
        .bind(hash, tokenHash, time),
      db
        .prepare(
          "UPDATE reset_tokens SET used_at=? WHERE token_hash=? AND changes()=1",
        )
        .bind(time, tokenHash),
    ]);
    if (!results[0].meta.changes)
      fail(
        400,
        "INVALID_RESET",
        "重置凭据无效或已过期 / Invalid or expired reset credential",
      );
    return json({ ok: true });
  }
  if (path.startsWith("/api/content/")) {
    await requireUser(request, db, false, emailAuth);
    if (method !== "GET") fail(405, "METHOD_NOT_ALLOWED", "Method not allowed");
    const key = path.slice("/api/content/".length);
    return content(db, key);
  }
  if (path.startsWith("/api/admin/")) {
    const admin = await requireUser(request, db, true, emailAuth);
    if (emailAuth && (path === "/api/admin/invites" || path.startsWith("/api/admin/invites/")))
      fail(404, "NOT_FOUND", "邀请码入口已关闭 / Invitations are closed");
    if (path === "/api/admin/donations") return donationRecordsApi(request, db);
    if (method === "GET" && path === "/api/admin/users") {
      const url = new URL(request.url),
        status = url.searchParams.get("status") ?? "",
        page = Math.max(
          1,
          Math.min(100000, Number(url.searchParams.get("page")) || 1),
        );
      if (
        status &&
        !["pending", "approved", "rejected", "disabled"].includes(status)
      )
        fail(400, "INVALID_STATUS", "Invalid status");
      const [users, counts] = await Promise.all([
        db
          .prepare(
            `SELECT id,username,nickname,reason,role,status,created_at,invite_id IS NOT NULL AS viaInvite,version${emailAuth ? ",email" : ""} FROM users WHERE id<>? AND (?='' OR status=?) ORDER BY created_at DESC,id LIMIT 30 OFFSET ?`,
          )
          .bind(DELETED_AUTHOR_ID, status, status, (Math.floor(page) - 1) * 30)
          .all(),
        db
          .prepare("SELECT status,count(*) AS count FROM users WHERE id<>? GROUP BY status")
          .bind(DELETED_AUTHOR_ID)
          .all<{ status: User["status"]; count: number }>(),
      ]);
      const statusCounts = { pending: 0, approved: 0, rejected: 0, disabled: 0 };
      for (const row of counts.results) statusCounts[row.status] = row.count;
      const accountCount = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
      return json({
        users: users.results,
        pendingCount: statusCounts.pending,
        total: status ? statusCounts[status as User["status"]] : accountCount,
        accountCount,
        statusCounts,
        page: Math.floor(page),
      });
    }
    const review = path.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (method === "PATCH" && review) {
      const data = await body(request),
        action = text(data, "action", 1, 20),
        note = text(data, "note", 0, 2000);
      const user = await db
        .prepare("SELECT * FROM users WHERE id=?")
        .bind(review[1])
        .first<User>();
      if (!user) fail(404, "NOT_FOUND", "账号不存在 / User not found");
      if (user.id === DELETED_AUTHOR_ID)
        fail(
          403,
          "SYSTEM_ACCOUNT",
          "系统占位账号不可修改 / System placeholder cannot be changed",
        );
      if (user.role === "admin")
        fail(
          403,
          "ADMIN_PROTECTED",
          "此入口不可修改管理员 / Administrator protected",
        );
      if (data.version !== user.version)
        fail(
          409,
          "STALE_REVIEW",
          "申请已被更新，请刷新 / Refresh this application",
        );
      const transitions: Record<string, { from: string[]; to: string }> = {
        note: { from: ["pending", "approved", "rejected", "disabled"], to: user.status },
        approve: { from: ["pending", "rejected"], to: "approved" },
        reject: { from: ["pending"], to: "rejected" },
        disable: { from: ["approved"], to: "disabled" },
        enable: { from: ["disabled"], to: "approved" },
      };
      if (action === "note" && !note.trim()) fail(400, "INVALID_NOTE", "请填写备注 / Note is required");
      const transition = transitions[action];
      if (!transition || !transition.from.includes(user.status))
        fail(
          409,
          "INVALID_TRANSITION",
          "当前状态不支持此操作 / Invalid status transition",
        );
      const statements = [
        db
          .prepare(
            "UPDATE users SET status=?,version=version+1 WHERE id=? AND version=? AND status=?",
          )
          .bind(transition.to, user.id, user.version, user.status),
        db
          .prepare(
            "INSERT INTO review_logs(id,user_id,admin_id,action,note,created_at) SELECT ?,?,?,?,?,? WHERE changes()=1",
          )
          .bind(crypto.randomUUID(), user.id, admin.id, action, note, now()),
      ];
      if (action === "disable")
        // Retire outstanding reset credentials in the same transaction as the
        // status change, so a concurrent redemption cannot outlive a disable.
        statements.push(
          db
            .prepare(
              "DELETE FROM reset_tokens WHERE user_id=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND status='disabled' AND version=?)",
            )
            .bind(user.id, user.id, user.version + 1),
        );
      const result = await db.batch(statements);
      if (!result[0].meta.changes)
        fail(
          409,
          "STALE_REVIEW",
          "申请已被更新，请刷新 / Refresh this application",
        );
      return json({ ok: true, version: user.version + 1, status: transition.to });
    }
    const logs = path.match(/^\/api\/admin\/users\/([^/]+)\/reviews$/);
    if (method === "GET" && logs) {
      const result = await db
        .prepare(
          "SELECT l.*,u.username AS admin_username FROM review_logs l JOIN users u ON u.id=l.admin_id WHERE l.user_id=? ORDER BY l.created_at DESC,l.id DESC LIMIT 100",
        )
        .bind(logs[1])
        .all();
      return json({ logs: result.results });
    }
    const reset = path.match(
      /^\/api\/admin\/users\/([^/]+)\/reset-credential$/,
    );
    if (method === "POST" && reset) {
      await limit(db, `admin-reset:${admin.id}`, 20, 3600);
      if (reset[1] === DELETED_AUTHOR_ID)
        fail(
          403,
          "SYSTEM_ACCOUNT",
          "系统占位账号不可修改 / System placeholder cannot be changed",
        );
      const data = await body(request),
        note = text(data, "note", 1, 2000);
      const target = await db
        .prepare(`SELECT role,status${emailAuth ? ",email" : ""} FROM users WHERE id=?`)
        .bind(reset[1])
        .first<{ role: string; status: string; email?: string | null }>();
      if (!target) fail(404, "NOT_FOUND", "User not found");
      if (target.role === "admin")
        fail(
          403,
          "ADMIN_PROTECTED",
          "此入口不可重置管理员 / Administrator protected",
        );
      if (emailAuth && (target.email || target.status === "disabled"))
        fail(409, "LEGACY_RESET_UNAVAILABLE", "该账号不适用人工重置凭据 / Manual reset is unavailable for this account");
      const token = randomToken();
      const tokenHash = await digest(token);
      const eligible = emailAuth ? " AND email IS NULL AND status!='disabled'" : "";
      const result = await db.batch([
        db.prepare(`DELETE FROM reset_tokens WHERE user_id=? AND EXISTS(SELECT 1 FROM users WHERE id=?${eligible})`)
          .bind(reset[1], reset[1]),
        db.prepare(`INSERT INTO reset_tokens(token_hash,user_id,expires_at) SELECT ?,id,? FROM users WHERE id=?${eligible}`)
          .bind(tokenHash, now() + 900, reset[1]),
        db.prepare("DELETE FROM sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM reset_tokens WHERE token_hash=?)")
          .bind(reset[1], tokenHash),
        db
          .prepare(
            "INSERT INTO review_logs(id,user_id,admin_id,action,note,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM reset_tokens WHERE token_hash=?)",
          )
          .bind(
            crypto.randomUUID(),
            reset[1],
            admin.id,
            "issue_reset",
            note,
            now(),
            tokenHash,
          ),
      ]);
      if (!result[1].meta.changes)
        fail(409, "LEGACY_RESET_UNAVAILABLE", "账号已变化，无法签发重置凭据 / Account changed; reset credential unavailable");
      return json({ token, expiresAt: now() + 900 }, 201);
    }
    if (method === "GET" && path === "/api/admin/invites") {
      const page = Math.floor(
        Math.max(
          1,
          Math.min(
            100000,
            Number(new URL(request.url).searchParams.get("page")) || 1,
          ),
        ),
      );
      const rows = await db
        .prepare(
          "SELECT id,code_ciphertext,expires_at,max_uses,uses,revoked,created_at FROM invites ORDER BY created_at DESC,id LIMIT 30 OFFSET ?",
        )
        .bind((page - 1) * 30)
        .all<{ id: string; code_ciphertext: string | null; expires_at: number; max_uses: number; uses: number; revoked: number; created_at: number }>();
      const key = rows.results.some((row) => row.code_ciphertext)
        ? await importInviteKey(env.INVITE_CODE_ENCRYPTION_KEY) : null;
      const invites = await Promise.all(rows.results.map(async ({ code_ciphertext, ...row }) => ({
        ...row,
        code: code_ciphertext && key ? await decryptInvite(code_ciphertext, row.id, key) : null,
      })));
      const total = await db
        .prepare("SELECT count(*) AS count FROM invites")
        .first<{ count: number }>();
      return json({ invites, total: total?.count ?? 0, page });
    }
    if (method === "POST" && path === "/api/admin/invites") {
      const data = await body(request),
        maxUses = data.maxUses,
        expiresAt = data.expiresAt;
      if (
        typeof maxUses !== "number" ||
        !Number.isInteger(maxUses) ||
        maxUses < 1 ||
        maxUses > 1000 ||
        typeof expiresAt !== "number" ||
        !Number.isInteger(expiresAt) ||
        expiresAt <= now() ||
        expiresAt > now() + 31536000
      )
        fail(
          400,
          "INVALID_INPUT",
          "次数须为 1–1000，有效期不超过一年 / Invalid invite limits",
        );
      const keys = await importInviteKeys(env.INVITE_CODE_ENCRYPTION_KEY);
      return json(await storeInvite(db, { maxUses, expiresAt, adminId: admin.id, createdAt: now() }, keys), 201);
    }
    const invite = path.match(/^\/api\/admin\/invites\/([^/]+)$/);
    if (method === "PATCH" && invite) {
      const data = await body(request);
      if (data.action !== "revoke")
        fail(400, "INVALID_INPUT", "Only revoke is supported");
      const result = await db
        .prepare("UPDATE invites SET revoked=1 WHERE id=?")
        .bind(invite[1])
        .run();
      if (!result.meta.changes) fail(404, "NOT_FOUND", "Invite not found");
      return json({ ok: true });
    }
  }
  return fail(404, "NOT_FOUND", "接口不存在 / Endpoint not found");
}

export default {
  async fetch(
    request: Request,
    env: AppEnv & { ASSETS: Fetcher },
    ctx: ExecutionContext,
  ): Promise<Response> {
    try {
      const url = new URL(request.url);
      if (url.hostname === "lovismind.pages.dev") {
        const target = new URL(url.href);
        target.protocol = "https:";
        target.hostname = "lovismind.top";
        target.port = "";
        return Response.redirect(target.href, 301);
      }
      let path: string;
      try {
        path = decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/";
      } catch {
        return json({ code: "INVALID_PATH" }, 400);
      }
      if (
        path.includes("\\") ||
        path
          .split("/")
          .some((segment) => segment === "." || segment === "..") ||
        /[\x00-\x1f]/.test(path)
      )
        return json({ code: "INVALID_PATH" }, 400);
      // The allowlist contains only data-free shells, framework code and decorative assets.
      const publicPath = (
        [
          "/",
          "/index.html",
          "/login",
          "/login/index.html",
          "/register",
          "/register/index.html",
          "/reset-password",
          "/reset-password/index.html",
          "/favicon.ico",
          "/icon.png",
        ].includes(path) ||
        (path.startsWith("/_next/static/") && !path.endsWith(".map")) ||
        path.startsWith("/brand/") ||
        publicLandingAssets.includes(path) ||
        [
          "/images/hero-scene.webp",
          "/images/landing-hero.webp",
          "/images/lovismind-cover.png",
          "/images/lovismind-cover.webp",
          "/images/preface-warm-light.png",
          "/images/preface-warm-light.webp",
          "/images/preface-book-cutout-v1.webp",
          "/images/vault-preview/agent.png",
          "/images/vault-preview/agent.webp",
          "/images/vault-preview/ai-shelf.png",
          "/images/vault-preview/ai-shelf.webp",
          "/images/vault-preview/linear-algebra.png",
          "/images/vault-preview/linear-algebra.webp",
          "/images/vault-preview/mobile.jpg",
          "/images/vault-preview/mobile.webp",
          "/images/wechat-pay.png",
          "/images/alipay.jpg",
        ].includes(path) ||
        path === "/index.txt" ||
        path.startsWith("/__next.") ||
        path.startsWith("/__next/") ||
        /^\/(login|register|reset-password)\/(index\.txt|__next[./].*\.txt)$/.test(
          path,
        )
      );
      if (!env.DB) {
        if (publicPath) return fetchPublicAsset(request, env, path);
        return json(
          {
            code: "BACKEND_UNAVAILABLE",
            message: "后端尚未配置 / Backend unavailable",
          },
          503,
        );
      }
      if ((path === "/account" || path === "/account/index.html") && ["GET", "HEAD"].includes(request.method)) {
        return new Response(null, { status: 308, headers: { Location: "/library/", "Cache-Control": "no-store" } });
      }
      const protectedMedia =
        /^\/(?:covers|images|course-materials)\/.*\.(?:webp|png|jpe?g|svg|gif|avif)$/i.test(path);
      const db = env.DB.withSession(protectedMedia ? "first-unconstrained" : "first-primary");
      if (path === "/api/release" && ["GET", "HEAD"].includes(request.method)) {
        const health = await releaseReady(db, CONTENT_VERSION, env.AUTH_MODE === "email", EXPECTED_CONTENT_ENTRIES);
        return json({ commit: RELEASE_COMMIT, contentVersion: CONTENT_VERSION, ...health }, health.ready ? 200 : 503);
      }
      if (path.startsWith("/api/")) return await api(request, db, path, env, ctx);
      if (!["GET", "HEAD"].includes(request.method))
        return json({ code: "METHOD_NOT_ALLOWED" }, 405);
      if (publicPath) return fetchPublicAsset(request, env, path);
      const emailAuth = env.AUTH_MODE === "email";
      let user = await session(request, db, false, false, emailAuth);
      // If a read replica lags right after login, re-check primary once before rejecting media.
      if (!user && protectedMedia && /^[a-f0-9]{64}$/.test(cookie(request, SESSION))) {
        user = await session(request, env.DB.withSession("first-primary"), false, false, emailAuth);
      }
      if (!user) {
        if (request.headers.get("Accept")?.includes("text/html"))
          return new Response(null, {
            status: 303,
            headers: {
              Location: "/login/?next=" + encodeURIComponent(url.pathname + url.search),
              "Cache-Control": "no-store",
            },
          });
        return json({ code: "UNAUTHENTICATED" }, 401);
      }
      if (emailAuth && !user.email && !/^\/settings(?:\/|$)/.test(path)) {
        if (request.headers.get("Accept")?.includes("text/html"))
          return new Response(null, { status: 303, headers: { Location: "/settings/", "Cache-Control": "no-store" } });
        return json({ code: "EMAIL_REQUIRED" }, 403);
      }
      if (path === "/submissions" || path === "/submissions/index.html")
        return new Response(null, { status: 308, headers: { Location: "/library/?submit=1", "Cache-Control": "no-store" } });
      // A single chapter moved to personal-selection; keep old chapter links,
      // static suffixes and query strings working after authentication.
      const movedChapter = legacyChapterRedirect(url.pathname, url.search);
      if (movedChapter)
        return new Response(null, { status: 308, headers: { Location: movedChapter, "Cache-Control": "no-store" } });
      // The image-generation-workflows book was merged into agent-engineering.
      // Authenticated readers keep stable links while old bookmarks resolve.
      const movedBook = legacyBookRedirect(path);
      if (movedBook)
        return new Response(null, { status: 308, headers: { Location: movedBook, "Cache-Control": "no-store" } });
      if (path.startsWith("/admin") && user.role !== "admin")
        return json({ code: "FORBIDDEN" }, 403);
      if (env.AUTH_MODE === "email" && /^\/admin\/invites(?:\/|$)/.test(path))
        return new Response(null, { status: 308, headers: { Location: "/admin/users/", "Cache-Control": "no-store" } });
      const response = await fetchAsset(request, env, path);
      const headers = new Headers(response.headers);
      if (protectedMedia && response.ok) {
        // Browser-only private cache eliminates repeat D1/network latency across
        // chapter reads while keeping shared/CDN caches off and anonymous access blocked.
        headers.set("Cache-Control", "private, max-age=86400, stale-while-revalidate=604800");
        headers.set("Vary", "Cookie");
      } else {
        headers.set("Cache-Control", "private, no-store");
      }
      headers.set("X-Content-Type-Options", "nosniff");
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      if (error instanceof InviteStorageError) {
        return json({
          code: error.message,
          message: error.message === "INVITE_GENERATION_BUSY"
            ? "邀请码生成繁忙，请重试 / Invite generation busy; please retry"
            : "邀请码加密配置不可用，请联系管理员检查密钥 / Invite encryption unavailable; check the configured key",
        }, 503);
      }
      if (error instanceof HttpError)
        return json({ code: error.code, message: error.message }, error.status, error.headers);
      // Do not log request bodies, hashes, credentials or database error text.
      console.error(
        JSON.stringify({
          event: "request_failed",
          requestId: crypto.randomUUID(),
        }),
      );
      return json(
        {
          code: "INTERNAL_ERROR",
          message: "服务暂时不可用，请稍后再试 / Service unavailable",
        },
        500,
      );
    }
  },
};
