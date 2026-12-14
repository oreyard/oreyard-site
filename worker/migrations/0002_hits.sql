-- The site's own copy of each page view and event that goes to Umami, for the admin panel
-- (worker/hits.js). Never the internet address, the browser's full text, or anything after # in an
-- address. Kept 13 months; then only the daily totals in `days` are kept.
CREATE TABLE IF NOT EXISTS hits (
  -- Seconds since 1970.
  at INTEGER NOT NULL,
  -- A code for one browser on one internet address, from this month's salt: next month it's another.
  visitor TEXT NOT NULL,
  -- One sitting: a visitor's hits with less than 30 minutes between them.
  visit TEXT NOT NULL,
  -- The page, without anything after ? or #.
  path TEXT NOT NULL,
  -- The site the visitor came from (its name only), or NULL: typed in, or from this site.
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  -- From Cloudflare: two letters, then names.
  country TEXT,
  region TEXT,
  city TEXT,
  browser TEXT NOT NULL,
  os TEXT NOT NULL,
  -- phone, tablet or computer.
  device TEXT NOT NULL,
  -- What the browser says, like en-IN.
  language TEXT,
  -- NULL: a page view. Else the event's name (ANALYTICS.md), and its details as JSON.
  name TEXT,
  data TEXT
);
CREATE INDEX IF NOT EXISTS hits_at ON hits (at);
CREATE INDEX IF NOT EXISTS hits_visitor ON hits (visitor, at);

-- This month's salt for the visitor codes. A new month makes a new one, and the old one is deleted:
-- after that, nobody can tell which codes of two months are the same visitor.
CREATE TABLE IF NOT EXISTS salts (month TEXT PRIMARY KEY, salt TEXT NOT NULL) WITHOUT ROWID;

-- What stays of hits older than 13 months: totals per day (India's), each kind of thing on its own.
-- `field`: all, path, referrer, country, region, city, browser, os, device, language, utm_source,
-- utm_medium, utm_campaign, event or detail; `value`: the page, the site… ('' for all; for a detail, the
-- event, the detail and its value, like `download system=windows`).
CREATE TABLE IF NOT EXISTS days (
  day INTEGER NOT NULL,
  field TEXT NOT NULL,
  value TEXT NOT NULL,
  views INTEGER NOT NULL,
  visitors INTEGER NOT NULL,
  visits INTEGER NOT NULL,
  events INTEGER NOT NULL,
  PRIMARY KEY (day, field, value)
) WITHOUT ROWID;
