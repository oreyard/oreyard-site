-- The alerts' second half (worker/alerts.js): quiet hours, limits, snooze and pause, and news from
-- outside (worker/hook.js).

-- Per rule: { hour, day, cooldown (hours), quiet: "default" | "never" | { from, to } }, and snoozed until.
ALTER TABLE rules ADD COLUMN limits TEXT NOT NULL DEFAULT '{}';
ALTER TABLE rules ADD COLUMN snoozed INTEGER;

-- A message held for quiet hours is `queued` until `release`; then it goes out with the others held for
-- the same destination, as one message, and points `via` to it (status `grouped`).
ALTER TABLE sent ADD COLUMN release INTEGER;
ALTER TABLE sent ADD COLUMN via INTEGER;
CREATE INDEX IF NOT EXISTS sent_rule ON sent (rule, at);

-- For every rule: quiet hours (null: none), whether urgent breaks through them, the daily cap, the time zone
-- of quiet hours and schedules, and a pause (null, true until resumed, or until a time).
CREATE TABLE IF NOT EXISTS alert_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value TEXT NOT NULL
);
INSERT INTO alert_settings (id, value) VALUES
  (1, '{"quiet":{"from":"23:00","to":"08:00"},"urgent":true,"cap":50,"tz":"Asia/Kolkata","paused":null}')
ON CONFLICT DO NOTHING;

-- News from outside, signed (worker/hook.js). `sig`: the signature, so the same message is kept once.
CREATE TABLE IF NOT EXISTS outside (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  kind TEXT NOT NULL,
  repo TEXT NOT NULL,
  title TEXT NOT NULL,
  branch TEXT,
  url TEXT NOT NULL,
  sig TEXT NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS outside_at ON outside (at);

-- Two more ready-made rules, for the GitHub news: added by name, since ids 5 and 6 may already be rules made in
-- the panel.
INSERT INTO rules (name, watch, send, message, limits, created)
SELECT 'A GitHub run failed',
  '{"metric":"hook.run-failed","window":"today","filters":[],"match":"all"}',
  '{"when":"each"}',
  '{"title":"Failed: {list}","text":"Open it to see why.","priority":4,"tags":["x"],"click":"{url}","buttons":[{"label":"Open the run","url":"{url}"}]}',
  '{"hour":null,"day":null,"cooldown":null,"quiet":"default"}',
  1797186600
WHERE NOT EXISTS (SELECT 1 FROM rules WHERE name = 'A GitHub run failed');
INSERT INTO rules (name, watch, send, message, limits, created)
SELECT 'New release',
  '{"metric":"hook.released","window":"today","filters":[],"match":"all"}',
  '{"when":"each"}',
  '{"title":"Released: {list}","text":"It''s out on GitHub.","priority":3,"tags":["rocket"],"click":"{url}","buttons":[]}',
  '{"hour":null,"day":null,"cooldown":null,"quiet":"default"}',
  1797186600
WHERE NOT EXISTS (SELECT 1 FROM rules WHERE name = 'New release');
UPDATE rules SET limits = '{"hour":null,"day":null,"cooldown":null,"quiet":"default"}' WHERE limits = '{}';
