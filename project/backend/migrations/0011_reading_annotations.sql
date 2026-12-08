-- Annotations are chapter-scoped and private to their owner. Deleted rows stay
-- as tombstones (with reader text cleared) so a retried create cannot restore
-- removed content, while listing filters them out.
-- Operation ids are also remembered so any accepted create, update or delete
-- can be replayed without applying twice.
CREATE TABLE reading_annotations (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book TEXT NOT NULL,
  chapter TEXT NOT NULL,
  id TEXT NOT NULL,
  view TEXT NOT NULL CHECK(view IN ('zh','en','translation')),
  start INTEGER NOT NULL CHECK(start >= 0),
  quote TEXT NOT NULL,
  prefix TEXT NOT NULL,
  suffix TEXT NOT NULL,
  anchor_format INTEGER NOT NULL DEFAULT 1 CHECK(anchor_format IN (0, 1)),
  heading TEXT,
  excerpt TEXT NOT NULL,
  source_version TEXT NOT NULL,
  markdown TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0 CHECK(deleted IN (0, 1)),
  last_operation_id TEXT NOT NULL,
  PRIMARY KEY (user_id, book, chapter, id)
);

CREATE INDEX reading_annotations_list ON reading_annotations(user_id, book, chapter, deleted, start);

CREATE TABLE reading_annotation_operations (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  operation_id TEXT NOT NULL,
  annotation_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('create', 'update', 'delete')),
  book TEXT NOT NULL,
  chapter TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, operation_id)
);