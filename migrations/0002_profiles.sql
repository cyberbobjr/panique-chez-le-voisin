-- Additive so 1.2.1 can still read and insert profiles during rollout.
CREATE TABLE suspended_players (
  player_id TEXT PRIMARY KEY NOT NULL REFERENCES players(id) ON DELETE CASCADE
);
CREATE TABLE player_usage (
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  mode INTEGER NOT NULL,
  event TEXT NOT NULL,
  total INTEGER NOT NULL,
  PRIMARY KEY(player_id, day, mode, event)
) WITHOUT ROWID;
CREATE INDEX usage_expiration ON player_usage(day);
CREATE TABLE moderation (
  id INTEGER PRIMARY KEY,
  player_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('suspend','restore','delete')),
  updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
