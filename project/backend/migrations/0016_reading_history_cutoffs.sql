CREATE TABLE IF NOT EXISTS reading_history_cutoffs (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  visible_from INTEGER NOT NULL
);
