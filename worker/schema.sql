-- Push subscriptions for the daily dzikir reminders (D1 database dzikir-push).
-- Apply with: npm run worker:schema
CREATE TABLE IF NOT EXISTS subscriptions (
  -- SHA-256 of the endpoint, base64url.
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  -- Reminder times as minutes after midnight UTC (0–1439), NULL when off.
  pagi INTEGER,
  petang INTEGER,
  -- No reminder before this moment (ms since epoch): the session was already read that day.
  pagi_done_until INTEGER,
  petang_done_until INTEGER,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS subscriptions_pagi ON subscriptions (pagi);
CREATE INDEX IF NOT EXISTS subscriptions_petang ON subscriptions (petang);
