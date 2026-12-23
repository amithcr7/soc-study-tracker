CREATE TABLE xp_events (
  event_key TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  xp INTEGER NOT NULL,
  backfilled INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE boss_results (
  week INTEGER PRIMARY KEY,
  best_score INTEGER NOT NULL DEFAULT 0,
  last_score INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  passed_at INTEGER,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE daily_quests (
  quest_date TEXT PRIMARY KEY,
  quest_id TEXT NOT NULL,
  completed_at INTEGER NOT NULL
);
