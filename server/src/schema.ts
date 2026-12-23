import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/* Multi-user accounts. Every progress table carries user_id; rows from
   before accounts existed keep user_id = 0 (ownerless legacy) and are never
   returned to any registered user. Real users always have id >= 1. */

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /* Salted PBKDF2 hash of the one-time recovery code; null for accounts
     created before recovery codes existed (they create one from Profile). */
  recoveryCodeHash: text("recovery_code_hash"),
  recoveryCodeCreatedAt: integer("recovery_code_created_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const authSessions = sqliteTable("auth_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const loginAttempts = sqliteTable("login_attempts", {
  emailHash: text("email_hash").primaryKey(),
  fails: integer("fails").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

/* Failed forgot-password tries, tracked by hashed email like loginAttempts. */
export const passwordResetAttempts = sqliteTable("password_reset_attempts", {
  emailHash: text("email_hash").primaryKey(),
  fails: integer("fails").notNull().default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const studySessions = sqliteTable("study_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  date: text("date").notNull(),
  minutes: integer("minutes").notNull(),
  kind: text("kind", { enum: ["learn", "lab", "revise"] }).notNull(),
  topic: text("topic").notNull().default(""),
  note: text("note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const topicProgress = sqliteTable("topic_progress", {
  userId: integer("user_id").notNull().default(0),
  topicId: text("topic_id").notNull(),
  done: integer("done").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.topicId] })]);

export const studyNotes = sqliteTable("study_notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().default(0),
  text: text("text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const trackerSettings = sqliteTable("tracker_settings", {
  userId: integer("user_id").primaryKey(),
  dailyTargetMinutes: integer("daily_target_minutes").notNull().default(210),
  startDate: text("start_date"),
});

export const terminalProgress = sqliteTable("terminal_progress", {
  userId: integer("user_id").notNull().default(0),
  missionId: text("mission_id").notNull(),
  done: integer("done").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.missionId] })]);

export const earnedBadges = sqliteTable("earned_badges", {
  userId: integer("user_id").notNull().default(0),
  badgeId: text("badge_id").notNull(),
  earnedAt: integer("earned_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.badgeId] })]);

export const xpEvents = sqliteTable("xp_events", {
  userId: integer("user_id").notNull().default(0),
  eventKey: text("event_key").notNull(),
  kind: text("kind").notNull(),
  xp: integer("xp").notNull(),
  backfilled: integer("backfilled").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.eventKey] })]);

export const bossResults = sqliteTable("boss_results", {
  userId: integer("user_id").notNull().default(0),
  week: integer("week").notNull(),
  bestScore: integer("best_score").notNull().default(0),
  lastScore: integer("last_score").notNull().default(0),
  attempts: integer("attempts").notNull().default(0),
  passedAt: integer("passed_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.week] })]);

export const dailyQuests = sqliteTable("daily_quests", {
  userId: integer("user_id").notNull().default(0),
  questDate: text("quest_date").notNull(),
  questId: text("quest_id").notNull(),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.questDate] })]);

export const bossSeenQuestions = sqliteTable("boss_seen_questions", {
  userId: integer("user_id").notNull().default(0),
  questionId: text("question_id").notNull(),
  week: integer("week").notNull(),
  seenAt: integer("seen_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.questionId] })]);
