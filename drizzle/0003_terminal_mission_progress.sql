CREATE TABLE terminal_progress (
  mission_id TEXT PRIMARY KEY,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
