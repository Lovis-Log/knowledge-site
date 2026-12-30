const requiredTables = [
  "content_versions", "content_current", "users", "sessions", "invites", "reset_tokens",
  "review_logs", "rate_limits", "favorites", "favorite_cards", "guestbook_entries", "submissions",
  "reading_history_cutoffs", "reading_progress", "reading_highlights", "reading_annotations", "reading_annotation_operations",
  "donation_records", "password_change_challenges",
];
// SQLite resolves every referenced table and column when preparing this statement.
// WHERE 0 lets readiness check the schema without scanning personal data.
const verifySchema = `
  SELECT guestbook_entries.placeholder, submissions.version, reading_highlights.anchor_format,
    reading_annotations.last_operation_id, reading_annotations.title, reading_annotation_operations.action,
    donation_records.amount_fen, donation_records.submission_id, password_change_challenges.expires_at,
    reading_history_cutoffs.visible_from, favorite_cards.card_key, favorite_cards.card_kind
  FROM ${requiredTables.join(" CROSS JOIN ")} WHERE 0
`;

export async function releaseReady(db: D1DatabaseSession, version: string, emailAuth = false, expectedEntries = 0) {
  try {
    const [catalog, counts] = await db.batch<{ ready: number; total: number; chapters: number; valid: number }>([
      db.prepare(`SELECT CASE WHEN json_valid(json) THEN json_type(json)='object' AND json(json)<>'{}' ELSE 0 END AS ready
        FROM content_entries WHERE version_id=? AND key='catalog'`).bind(version),
      db.prepare(`SELECT count(*) AS total, sum(CASE WHEN key LIKE 'chapters/%' THEN 1 ELSE 0 END) AS chapters,
        sum(json_valid(json)) AS valid FROM content_entries WHERE version_id=?`).bind(version),
      db.prepare(verifySchema),
      ...(emailAuth ? [db.prepare("SELECT users.email, email_challenges.code_hash FROM users CROSS JOIN email_challenges WHERE 0")] : []),
    ]);
    const { total, chapters, valid } = counts.results[0];
    const ready = catalog.results[0]?.ready === 1 && chapters >= 1 && total >= 1
      && valid === total && total >= expectedEntries;
    return { ready, entries: total, expectedEntries };
  } catch {
    return { ready: false, entries: 0, expectedEntries };
  }
}
