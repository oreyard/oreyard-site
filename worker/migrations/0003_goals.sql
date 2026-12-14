-- The admin panel's goals and funnels (worker/goals.js, worker/funnels.js). Made and changed in the
-- panel; this file only starts them off.

-- A number to reach: `metric` counted over the last `days` days (NULL: everything so far), up to
-- `target`, by `deadline` (YYYY-MM-DD, India's; NULL: no date). `reached`: when it first got there.
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  metric TEXT NOT NULL,
  days INTEGER,
  target INTEGER NOT NULL,
  deadline TEXT,
  created INTEGER NOT NULL,
  reached INTEGER
);

-- Steps a visit takes in order: a JSON list of {"type": "page" | "event", "value": "..."}; a page that
-- ends in * is every page that starts so.
CREATE TABLE IF NOT EXISTS funnels (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  steps TEXT NOT NULL,
  created INTEGER NOT NULL
);

-- The first goal (admin-v1.md): 20 PCs that opened Oreyard in the last 7 days, by 31 January 2027.
INSERT INTO goals (id, name, metric, days, target, deadline, created)
VALUES (1, '20 PCs this week', 'app.active', 7, 20, '2027-01-31', 1797186600)
ON CONFLICT DO NOTHING;

-- The funnels already set up in Umami (ANALYTICS.md).
INSERT INTO funnels (id, name, steps, created) VALUES
  (1, 'Home page to download', '[{"type":"page","value":"/"},{"type":"event","value":"download"}]', 1797186600),
  (2, 'Guides to download', '[{"type":"page","value":"/learn*"},{"type":"event","value":"download"}]', 1797186600),
  (3, 'Download page to download', '[{"type":"page","value":"/download"},{"type":"event","value":"download"}]', 1797186600)
ON CONFLICT DO NOTHING;
