import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

/* Idempotent schema creation — safe to run on every boot, works on a fresh
   Neon database. Mirrors server/src/schema.ts exactly. */
const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  recovery_code_hash TEXT,
  recovery_code_created_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS login_attempts (
  email_hash TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS password_reset_attempts (
  email_hash TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS email_reset_codes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER,
  email_hash TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS study_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL DEFAULT 0,
  date TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  kind TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS topic_progress (
  user_id INTEGER NOT NULL DEFAULT 0,
  topic_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, topic_id)
);
CREATE TABLE IF NOT EXISTS study_notes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tracker_settings (
  user_id INTEGER PRIMARY KEY,
  daily_target_minutes INTEGER NOT NULL DEFAULT 210,
  start_date TEXT,
  chosen_career_path TEXT
);
ALTER TABLE tracker_settings ADD COLUMN IF NOT EXISTS chosen_career_path TEXT;
CREATE TABLE IF NOT EXISTS terminal_progress (
  user_id INTEGER NOT NULL DEFAULT 0,
  mission_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mission_id)
);
CREATE TABLE IF NOT EXISTS earned_badges (
  user_id INTEGER NOT NULL DEFAULT 0,
  badge_id TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)
);
CREATE TABLE IF NOT EXISTS xp_events (
  user_id INTEGER NOT NULL DEFAULT 0,
  event_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  xp INTEGER NOT NULL,
  backfilled INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_key)
);
CREATE TABLE IF NOT EXISTS boss_results (
  user_id INTEGER NOT NULL DEFAULT 0,
  week INTEGER NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  last_score INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  passed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, week)
);
CREATE TABLE IF NOT EXISTS daily_quests (
  user_id INTEGER NOT NULL DEFAULT 0,
  quest_date TEXT NOT NULL,
  quest_id TEXT NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, quest_date)
);
CREATE TABLE IF NOT EXISTS boss_seen_questions (
  user_id INTEGER NOT NULL DEFAULT 0,
  question_id TEXT NOT NULL,
  week INTEGER NOT NULL,
  seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, question_id)
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS study_pace_hours INTEGER NOT NULL DEFAULT 3;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_id TEXT NOT NULL DEFAULT 'shield';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_frame TEXT NOT NULL DEFAULT 'none';
CREATE TABLE IF NOT EXISTS certificates (
  cert_id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  cert_key TEXT NOT NULL,
  title TEXT NOT NULL,
  score INTEGER NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, cert_key)
);
CREATE TABLE IF NOT EXISTS daily_challenges (
  user_id INTEGER NOT NULL,
  challenge_date TEXT NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL DEFAULT 5,
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, challenge_date)
);
CREATE TABLE IF NOT EXISTS daily_challenge_state (
  user_id INTEGER PRIMARY KEY,
  streak INTEGER NOT NULL DEFAULT 0,
  freezes INTEGER NOT NULL DEFAULT 1,
  last_date TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mission_results (
  user_id INTEGER NOT NULL,
  mission_id TEXT NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  best_grade TEXT NOT NULL DEFAULT 'C',
  attempts INTEGER NOT NULL DEFAULT 0,
  best_time_seconds INTEGER,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mission_id)
);
CREATE TABLE IF NOT EXISTS hackathon_results (
  user_id INTEGER NOT NULL,
  week_key TEXT NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  best_grade TEXT NOT NULL DEFAULT 'C',
  attempts INTEGER NOT NULL DEFAULT 0,
  best_time_seconds INTEGER,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, week_key)
);
CREATE INDEX IF NOT EXISTS idx_hackathon_week ON hackathon_results (week_key, best_score);
CREATE TABLE IF NOT EXISTS pro_hackathon_results (
  user_id INTEGER PRIMARY KEY,
  best_score INTEGER NOT NULL DEFAULT 0,
  best_grade TEXT NOT NULL DEFAULT 'C',
  attempts INTEGER NOT NULL DEFAULT 0,
  best_time_seconds INTEGER,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pro_hackathon_score ON pro_hackathon_results (best_score);
CREATE TABLE IF NOT EXISTS ai_tutor_usage (
  user_id INTEGER NOT NULL,
  usage_date TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
CREATE TABLE IF NOT EXISTS profile_shares (
  user_id INTEGER PRIMARY KEY,
  share_id TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_email_reset_codes_email ON email_reset_codes (email_hash, created_at);
`;

export async function migrate(db: Db): Promise<void> {
  // One statement at a time: Postgres prepared statements (used by pg and
  // PGlite) reject multi-command strings.
  for (const statement of MIGRATION_SQL.split(/;\s*\n/)) {
    const trimmed = statement.trim();
    if (trimmed) await db.execute(sql.raw(trimmed));
  }
}

/** Connect to Neon (or any Postgres) using DATABASE_URL. */
export function connectDb(databaseUrl: string): { db: Db; pool: pg.Pool } {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    // Neon requires TLS; local Postgres usually does not. Only relax
    // verification for hosted providers that present chained certs.
    ssl: /neon\.tech|render\.com|amazonaws\.com|supabase\.co/.test(databaseUrl)
      ? { rejectUnauthorized: false }
      : undefined,
    max: 5,
  });
  return { db: drizzle(pool, { schema }), pool };
}
