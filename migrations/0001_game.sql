CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK(id=1),
  revision INTEGER NOT NULL,
  rules TEXT,
  actor TEXT,
  updated TEXT
);
INSERT INTO settings (id, revision) VALUES (1, 0);
CREATE TABLE changes (
  revision INTEGER PRIMARY KEY,
  actor TEXT NOT NULL,
  updated TEXT NOT NULL,
  rules TEXT NOT NULL
);
CREATE TRIGGER record_change AFTER UPDATE ON settings
BEGIN
  INSERT INTO changes VALUES (NEW.revision, NEW.actor, NEW.updated, NEW.rules);
END;
CREATE TABLE players (
  id TEXT PRIMARY KEY NOT NULL,
  proof TEXT UNIQUE NOT NULL,
  alias TEXT UNIQUE NOT NULL,
  avatar INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX expiration ON players(expires);
CREATE TABLE usage_daily (
  day TEXT NOT NULL,
  mode INTEGER NOT NULL,
  event TEXT NOT NULL,
  total INTEGER NOT NULL,
  PRIMARY KEY(day,mode,event)
) WITHOUT ROWID;
