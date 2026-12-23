CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE login_attempts (
  email_hash TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE study_sessions_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 0,
  date TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  kind TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO study_sessions_new (id, user_id, date, minutes, kind, topic, note, created_at)
  SELECT id, 0, date, minutes, kind, topic, note, created_at FROM study_sessions;
--> statement-breakpoint
DROP TABLE study_sessions;
--> statement-breakpoint
ALTER TABLE study_sessions_new RENAME TO study_sessions;
--> statement-breakpoint
CREATE TABLE topic_progress_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  topic_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, topic_id)
);
--> statement-breakpoint
INSERT INTO topic_progress_new (user_id, topic_id, done, updated_at)
  SELECT 0, topic_id, done, updated_at FROM topic_progress;
--> statement-breakpoint
DROP TABLE topic_progress;
--> statement-breakpoint
ALTER TABLE topic_progress_new RENAME TO topic_progress;
--> statement-breakpoint
CREATE TABLE study_notes_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO study_notes_new (id, user_id, text, created_at)
  SELECT id, 0, text, created_at FROM study_notes;
--> statement-breakpoint
DROP TABLE study_notes;
--> statement-breakpoint
ALTER TABLE study_notes_new RENAME TO study_notes;
--> statement-breakpoint
CREATE TABLE tracker_settings_new (
  user_id INTEGER PRIMARY KEY,
  daily_target_minutes INTEGER NOT NULL DEFAULT 210,
  start_date TEXT
);
--> statement-breakpoint
INSERT INTO tracker_settings_new (user_id, daily_target_minutes, start_date)
  SELECT 0, daily_target_minutes, start_date FROM tracker_settings;
--> statement-breakpoint
DROP TABLE tracker_settings;
--> statement-breakpoint
ALTER TABLE tracker_settings_new RENAME TO tracker_settings;
--> statement-breakpoint
CREATE TABLE terminal_progress_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  mission_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, mission_id)
);
--> statement-breakpoint
INSERT INTO terminal_progress_new (user_id, mission_id, done, updated_at)
  SELECT 0, mission_id, done, updated_at FROM terminal_progress;
--> statement-breakpoint
DROP TABLE terminal_progress;
--> statement-breakpoint
ALTER TABLE terminal_progress_new RENAME TO terminal_progress;
--> statement-breakpoint
CREATE TABLE earned_badges_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  badge_id TEXT NOT NULL,
  earned_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, badge_id)
);
--> statement-breakpoint
INSERT INTO earned_badges_new (user_id, badge_id, earned_at)
  SELECT 0, badge_id, earned_at FROM earned_badges;
--> statement-breakpoint
DROP TABLE earned_badges;
--> statement-breakpoint
ALTER TABLE earned_badges_new RENAME TO earned_badges;
--> statement-breakpoint
CREATE TABLE xp_events_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  event_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  xp INTEGER NOT NULL,
  backfilled INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, event_key)
);
--> statement-breakpoint
INSERT INTO xp_events_new (user_id, event_key, kind, xp, backfilled, created_at)
  SELECT 0, event_key, kind, xp, backfilled, created_at FROM xp_events;
--> statement-breakpoint
DROP TABLE xp_events;
--> statement-breakpoint
ALTER TABLE xp_events_new RENAME TO xp_events;
--> statement-breakpoint
CREATE TABLE boss_results_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  week INTEGER NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  last_score INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  passed_at INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, week)
);
--> statement-breakpoint
INSERT INTO boss_results_new (user_id, week, best_score, last_score, attempts, passed_at, updated_at)
  SELECT 0, week, best_score, last_score, attempts, passed_at, updated_at FROM boss_results;
--> statement-breakpoint
DROP TABLE boss_results;
--> statement-breakpoint
ALTER TABLE boss_results_new RENAME TO boss_results;
--> statement-breakpoint
CREATE TABLE daily_quests_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  quest_date TEXT NOT NULL,
  quest_id TEXT NOT NULL,
  completed_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, quest_date)
);
--> statement-breakpoint
INSERT INTO daily_quests_new (user_id, quest_date, quest_id, completed_at)
  SELECT 0, quest_date, quest_id, completed_at FROM daily_quests;
--> statement-breakpoint
DROP TABLE daily_quests;
--> statement-breakpoint
ALTER TABLE daily_quests_new RENAME TO daily_quests;
--> statement-breakpoint
CREATE TABLE boss_seen_questions_new (
  user_id INTEGER NOT NULL DEFAULT 0,
  question_id TEXT NOT NULL,
  week INTEGER NOT NULL,
  seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, question_id)
);
--> statement-breakpoint
INSERT INTO boss_seen_questions_new (user_id, question_id, week, seen_at)
  SELECT 0, question_id, week, seen_at FROM boss_seen_questions;
--> statement-breakpoint
DROP TABLE boss_seen_questions;
--> statement-breakpoint
ALTER TABLE boss_seen_questions_new RENAME TO boss_seen_questions;
