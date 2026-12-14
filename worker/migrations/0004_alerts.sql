-- The admin panel's alerts (worker/rules.js, worker/alerts.js): where messages go, the rules that send
-- them, and every message sent (or not). Made and changed in the panel; this file only starts them off.

-- An ntfy topic to send to. The topic works like a password: the panel only ever shows it masked.
CREATE TABLE IF NOT EXISTS destinations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  server TEXT NOT NULL,
  topic TEXT NOT NULL,
  created INTEGER NOT NULL
);

-- A rule: what to watch, when to send, the message, and where to (JSON, checked by worker/rules.js;
-- `destinations` [] is every destination). `state`: what the 5-minute check remembers between checks.
CREATE TABLE IF NOT EXISTS rules (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  watch TEXT NOT NULL,
  send TEXT NOT NULL,
  message TEXT NOT NULL,
  destinations TEXT NOT NULL DEFAULT '[]',
  state TEXT NOT NULL DEFAULT '{}',
  created INTEGER NOT NULL
);

-- Every message: sent, failed (with the error; tried again once), or held back (and why). `numbers`:
-- what the rule saw, so "why did I get this?" always has an answer. `payload`: what went to ntfy.
CREATE TABLE IF NOT EXISTS sent (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  rule INTEGER,
  rule_name TEXT NOT NULL,
  destination INTEGER,
  destination_name TEXT,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  status TEXT NOT NULL,
  error TEXT,
  numbers TEXT,
  test INTEGER NOT NULL DEFAULT 0,
  tries INTEGER NOT NULL DEFAULT 1,
  payload TEXT
);
CREATE INDEX IF NOT EXISTS sent_at ON sent (at);

-- The ready-made rules (admin-v1.md). They send to every destination once there is one.
INSERT INTO rules (id, name, watch, send, message, created) VALUES
  (1, 'Goal: 20 PCs this week',
   '{"metric":"app.active","window":"7d","filters":[],"match":"all"}',
   '{"when":"reaches","target":20,"step":5,"again":false}',
   '{"title":"{value} PCs this week","text":"{value} of {target} PCs opened Oreyard {period}.","priority":4,"tags":["tada"],"click":"","buttons":[]}',
   1797186600),
  (2, 'Daily summary',
   '{"metric":"app.active","window":"today","filters":[],"match":"all"}',
   '{"when":"schedule","every":"day","time":"21:00","weekday":1,"monthday":1,"metrics":["app.active","app.new","app.downloads","site.visitors","site.event.download"]}',
   '{"title":"Today in Oreyard","text":"{list}","priority":2,"tags":["bar_chart"],"click":"","buttons":[]}',
   1797186600),
  (3, 'Visitor spike',
   '{"metric":"site.visitors","window":"1h","filters":[],"match":"all"}',
   '{"when":"usual","direction":"above","percent":200,"least":5,"days":7}',
   '{"title":"{value} visitors in the last hour","text":"Usually {usual}. Most came from {top_source}.","priority":3,"tags":["chart_with_upwards_trend"],"click":"","buttons":[]}',
   1797186600),
  (4, 'Something looks broken',
   '{"metric":"app.silent","window":"now","filters":[],"match":"all"}',
   '{"when":"above","value":24}',
   '{"title":"No PC has reported for {value} hours","text":"PCs were active this week, but none has reported since. Check the counter.","priority":4,"tags":["warning"],"click":"","buttons":[]}',
   1797186600)
ON CONFLICT DO NOTHING;
