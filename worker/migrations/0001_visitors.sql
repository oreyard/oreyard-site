-- The footer's "You're visitor #N": one number, the count of browsers that have opened the site.
CREATE TABLE IF NOT EXISTS visitors (id INTEGER PRIMARY KEY CHECK (id = 1), total INTEGER NOT NULL);
INSERT OR IGNORE INTO visitors (id, total) VALUES (1, 0);
