ALTER TABLE donation_records ADD COLUMN submission_id INTEGER REFERENCES submissions(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX donation_message ON donation_records(submission_id) WHERE submission_id IS NOT NULL;
