import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { emailKey, importEmailKey, issueEmailChallenge, type EmailPurpose } from "../email-challenges";
import { digest, hashPassword } from "../password";

const origin = "https://lovismind.test";
const secret = randomBytes(32).toString("hex");
const password = "My original test password";
const newPassword = "My updated test password";
const mf = new Miniflare(convertV4MiniflareOptions({
  modules: true,
  scriptPath: "out/_worker.js",
  compatibilityDate: "2026-11-04",
  compatibilityFlags: ["nodejs_compat"],
  bindings: { AUTH_MODE: "email", EMAIL_OTP_KEY: secret },
  d1Databases: { DB: "email-auth-tests" },
  serviceBindings: { ASSETS: () => new Response("Asset") },
}));
let db: D1Database;
let serial = 1;

function client() {
  let session = "";
  const ip = `192.0.2.${serial++}`;
  return {
    ip,
    async get(path: string, accept = "application/json") {
      return mf.dispatchFetch(origin + path, { headers: { Accept: accept, Cookie: session }, redirect: "manual" });
    },
    async post(path: string, data: unknown) {
      const response = await mf.dispatchFetch(origin + "/api/auth/csrf");
      const { token } = await response.json() as { token: string };
      const csrf = response.headers.get("set-cookie")!.split(";")[0];
      const updated = await mf.dispatchFetch(origin + path, {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json", "X-CSRF-Token": token,
          "CF-Connecting-IP": ip, Cookie: [session, csrf].filter(Boolean).join("; ") },
        body: JSON.stringify(data),
      });
      const cookie = updated.headers.get("set-cookie");
      if (cookie) session = cookie.split(";")[0];
      return updated;
    },
  };
}

async function codeFor(purpose: EmailPurpose, email: string, userId?: string) {
  const key = await importEmailKey(secret);
  let code = "";
  await issueEmailChallenge(db.withSession("first-primary"), key, purpose, await emailKey(key, email),
    purpose === "bind" ? userId! : "", userId ?? null, Math.floor(Date.now() / 1000), async value => { code = value; });
  return code;
}

before(async () => {
  db = await mf.getD1Database("DB") as unknown as D1Database;
  for (const file of (await readdir("backend/migrations")).filter(file => file.endsWith(".sql")).sort()) {
    const sql = await readFile(`backend/migrations/${file}`, "utf8");
    for (const statement of sql.split(/;(?=\s*(?:CREATE|ALTER|PRAGMA|DROP|$))/)) {
      if (statement.trim()) await db.prepare(statement.trim()).run();
    }
  }
  await db.prepare(`INSERT INTO users(id,username,nickname,password_hash,reason,status,created_at)
    VALUES('old-id','old_reader','old_reader',?,'previous application','approved',unixepoch())`)
    .bind(await hashPassword(password)).run();
});
after(() => mf.dispose());

test("successful sign-ins release only their own account and shared network reservations", async () => {
  const reader = client();
  const email = "shared@example.com";
  const code = await codeFor("register", email);
  assert.equal((await reader.post("/api/auth/register", {
    email, username: "shared_reader", code, password, confirmPassword: password,
  })).status, 201);
  const ipKey = await digest(`login-ip:${reader.ip}`), emailKey = await digest(`login-email:${email}`);
  await db.prepare("INSERT INTO rate_limits VALUES (?,19,unixepoch()+900),(?,9,unixepoch()+900)")
    .bind(ipKey, emailKey).run();
  for (let i = 0; i < 2; i++)
    assert.equal((await reader.post("/api/auth/login", { email, password })).status, 200);
  const count = (key: string) => db.prepare("SELECT count FROM rate_limits WHERE key=?").bind(key).first("count");
  assert.equal(await count(ipKey), 19);
  assert.equal(await count(emailKey), 9);
  assert.equal((await reader.post("/api/auth/login", { email, password: "wrong" })).status, 401);
  for (const browser of [reader, client()]) {
    const response = await browser.post("/api/auth/login", { email, password });
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers.get("Retry-After")) > 0);
  }
});

test("email signup and reset require valid purpose-bound codes, and reset revokes sessions", async () => {
  const reader = client();
  assert.equal((await reader.get("/library/", "text/html")).status, 303);
  assert.equal((await reader.get("/api/content/catalog")).status, 401);
  const email = "reader@example.com";
  const code = await codeFor("register", email);
  const credentials = { email, username: "mail_reader", code, password, confirmPassword: password };
  assert.equal((await reader.post("/api/auth/reset-password", credentials)).status, 400);
  const other = client();
  const signups = await Promise.all([
    reader.post("/api/auth/register", { ...credentials, email: " Reader@Example.COM " }),
    other.post("/api/auth/register", credentials),
  ]);
  assert.deepEqual(signups.map(response => response.status).sort(), [201, 400]);
  assert.equal((await reader.post("/api/auth/login", { email, password })).status, 200);
  const me = await (await reader.get("/api/auth/me")).json() as { user: { id: string; email?: string } };
  assert.equal(me.user.email, undefined);
  assert.equal((await reader.get("/library/", "text/html")).status, 200);
  assert.equal((await reader.get("/api/admin/users")).status, 403);
  assert.equal((await other.post("/api/auth/login", { username: "mail_reader", password })).status, 401);

  const reset = { email, code: await codeFor("reset", email, me.user.id), password: newPassword, confirmPassword: newPassword };
  const resetters = await Promise.all([other.post("/api/auth/reset-password", reset), client().post("/api/auth/reset-password", reset)]);
  assert.deepEqual(resetters.map(response => response.status).sort(), [200, 400]);
  assert.equal((await reader.get("/library/", "text/html")).status, 303);
  assert.equal((await reader.post("/api/auth/login", { email, password })).status, 401);
  assert.equal((await reader.post("/api/auth/login", { email, password: newPassword })).status, 200);
  await codeFor("reset", email, me.user.id);
  await db.prepare("UPDATE users SET status='disabled' WHERE id=?").bind(me.user.id).run();
  assert.equal((await reader.get("/library/", "text/html")).status, 303);
  assert.equal((await reader.post("/api/auth/login", { email, password: newPassword })).status, 403);
  assert.equal(await db.prepare("SELECT id FROM email_challenges WHERE user_id=?").bind(me.user.id).first(), null);
});

test("unbound legacy accounts must bind before accessing private routes and retain their ID after email sign-in", async () => {
  const reader = client();
  assert.equal((await reader.post("/api/auth/login", { username: "old_reader", password })).status, 200);
  const library = await reader.get("/library/", "text/html");
  assert.equal(library.status, 303);
  assert.equal(library.headers.get("Location"), "/settings/");
  for (const path of [
    "/api/favorites", "/api/favorites/status", "/api/favorite-cards", "/api/reading-state",
    "/api/reading-annotations/all", "/api/reading-annotations", "/api/guestbook", "/api/submissions",
    "/api/admin/submissions", "/api/admin/guestbook", "/api/content/catalog", "/api/chapter-bootstrap", "/api/question",
  ]) {
    const response = await reader.get(path);
    assert.equal(response.status, 403, path);
    assert.equal((await response.json() as { code: string }).code, "EMAIL_REQUIRED", path);
  }
  assert.equal((await reader.get("/api/auth/me")).status, 200);
  assert.equal((await reader.get("/api/account/settings")).status, 200);
  assert.equal((await reader.get("/settings/", "text/html")).status, 200);
  const email = "existing@example.com";
  const code = await codeFor("bind", email, "old-id");
  assert.equal((await reader.post("/api/account/email", { email, code, currentPassword: "someone else" })).status, 400);
  assert.equal((await reader.post("/api/account/email", { email, code, currentPassword: password })).status, 200);
  assert.equal((await reader.get("/library/", "text/html")).status, 303);
  assert.equal((await reader.post("/api/auth/login", { username: "old_reader", password })).status, 401);
  assert.equal((await reader.post("/api/auth/login", { email, password })).status, 200);
  const me = await (await reader.get("/api/auth/me")).json() as { user: { id: string } };
  assert.equal(me.user.id, "old-id");
  const admin = client();
  await db.prepare(`INSERT INTO users(id,username,nickname,password_hash,reason,status,created_at,role,email)
    VALUES('manager','manager','manager',?,'','approved',unixepoch(),'admin','manager@example.com')`)
    .bind(await hashPassword(password)).run();
  assert.equal((await admin.post("/api/auth/login", { email: "manager@example.com", password })).status, 200);
  const { users } = await (await admin.get("/api/admin/users")).json() as { users: {id: string; email: string; viaInvite: number}[] };
  const existing = users.find(user => user.id === "old-id");
  assert.equal(existing?.email, email);
  assert.equal(existing?.viaInvite, 0);
  assert.equal((await reader.get("/library/", "text/html")).status, 200);
});

test("expired and exhausted codes do not create an account", async () => {
  const reader = client();
  const email = "attempts@example.com";
  const code = await codeFor("register", email);
  const credentials = { email, username: "attempt_reader", password, confirmPassword: password };
  for (let attempt = 0; attempt < 5; attempt++)
    assert.equal((await reader.post("/api/auth/register", { ...credentials, code: code === "000000" ? "000001" : "000000" })).status, 400);
  assert.equal((await reader.post("/api/auth/register", { ...credentials, code })).status, 400);
  const expired = await codeFor("register", email);
  await db.prepare("UPDATE email_challenges SET expires_at=unixepoch()-1 WHERE attempts=0").run();
  assert.equal((await reader.post("/api/auth/register", { ...credentials, code: expired })).status, 400);
  assert.equal(await db.prepare("SELECT id FROM users WHERE email=?").bind(email).first(), null);
});
