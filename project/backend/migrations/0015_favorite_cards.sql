-- Knowledge card favorites for supported courses. Deleted accounts cascade
-- cleanly via users(id) foreign key, matching favorites and annotations.
CREATE TABLE IF NOT EXISTS favorite_cards (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book TEXT NOT NULL,
  chapter TEXT NOT NULL,
  card_key TEXT NOT NULL,
  card_title TEXT NOT NULL,
  card_kind TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, book, chapter, card_key)
);

CREATE INDEX IF NOT EXISTS idx_favorite_cards_user_time
  ON favorite_cards(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_favorite_cards_user_chapter
  ON favorite_cards(user_id, book, chapter);
