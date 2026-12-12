ALTER TABLE users ADD COLUMN email TEXT COLLATE NOCASE;
CREATE UNIQUE INDEX users_email ON users(email) WHERE email IS NOT NULL;

CREATE TABLE email_challenges (
  id TEXT PRIMARY KEY,
  purpose TEXT NOT NULL CHECK(purpose IN ('register','reset','bind')),
  email_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  UNIQUE (purpose,email_key,subject)
);
CREATE INDEX email_challenges_expiry ON email_challenges(expires_at);
CREATE INDEX email_challenges_user ON email_challenges(user_id);

CREATE TRIGGER revoke_sessions_on_email_link AFTER UPDATE OF email ON users
WHEN NEW.email IS NOT OLD.email
BEGIN
  DELETE FROM sessions WHERE user_id=NEW.id;
END;

CREATE TRIGGER revoke_email_challenges AFTER UPDATE OF status,password_hash,email ON users
WHEN NEW.status IS NOT OLD.status OR NEW.password_hash IS NOT OLD.password_hash OR NEW.email IS NOT OLD.email
BEGIN
  DELETE FROM email_challenges WHERE user_id=NEW.id;
END;
