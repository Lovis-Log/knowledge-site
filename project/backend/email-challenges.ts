import { equal } from "./password";

export type EmailPurpose = "register" | "reset" | "bind";
type DB = D1DatabaseSession;
type Challenge = { id: string; code_hash: string; user_id: string | null };

const encoder = new TextEncoder();
const localPart = /^[a-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/;
const domainPart = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeEmail(value: string) {
  const email = value.trim().toLowerCase();
  const [local, domain, extra] = email.split("@");
  return email.length <= 254 && local.length <= 64 && localPart.test(local) && domain &&
    extra === undefined && domainPart.test(domain) ? email : null;
}

export async function importEmailKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

async function mac(key: CryptoKey, value: string) {
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
  return Array.from(signature, byte => byte.toString(16).padStart(2, "0")).join("");
}

export function emailKey(key: CryptoKey, email: string) {
  return mac(key, `email:${email}`);
}

async function codeHash(key: CryptoKey, id: string, code: string) {
  return mac(key, `code:${id}:${code}`);
}

export async function issueEmailChallenge(
  db: DB, key: CryptoKey, purpose: EmailPurpose, addressKey: string, subject: string,
  userId: string | null, time: number, send: (code: string) => Promise<void>,
) {
  const id = crypto.randomUUID();
  const random = new Uint32Array(1);
  do { crypto.getRandomValues(random); } while (random[0] >= 4_294_000_000);
  const code = String(random[0] % 1_000_000).padStart(6, "0");
  await db.batch([
    db.prepare("DELETE FROM email_challenges WHERE expires_at<=?").bind(time),
    db.prepare(`INSERT INTO email_challenges(id,purpose,email_key,subject,user_id,code_hash,expires_at)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(purpose,email_key,subject) DO UPDATE SET
      id=excluded.id,user_id=excluded.user_id,code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0`)
      .bind(id, purpose, addressKey, subject, userId, await codeHash(key, id, code), time + 600),
  ]);
  try {
    await send(code);
  } catch (error) {
    await db.prepare("DELETE FROM email_challenges WHERE id=?").bind(id).run();
    throw error;
  }
}

export async function checkEmailChallenge(
  db: DB, key: CryptoKey, purpose: EmailPurpose, email: string, subject: string, code: string, time: number,
) {
  const addressKey = await emailKey(key, email);
  const row = await db.prepare(`UPDATE email_challenges SET attempts=attempts+1
    WHERE purpose=? AND email_key=? AND subject=? AND expires_at>? AND attempts<5
    RETURNING id,code_hash,user_id`).bind(purpose, addressKey, subject, time).first<Challenge>();
  return row && equal(row.code_hash, await codeHash(key, row.id, code)) ? row : null;
}
