import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const studySessions = sqliteTable("study_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  minutes: integer("minutes").notNull(),
  kind: text("kind", { enum: ["learn", "lab", "revise"] }).notNull(),
  topic: text("topic").notNull().default(""),
  note: text("note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const topicProgress = sqliteTable("topic_progress", {
  topicId: text("topic_id").primaryKey(),
  done: integer("done").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const studyNotes = sqliteTable("study_notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const terminalProgress = sqliteTable("terminal_progress", {
  missionId: text("mission_id").primaryKey(),
  done: integer("done").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const earnedBadges = sqliteTable("earned_badges", {
  badgeId: text("badge_id").primaryKey(),
  earnedAt: integer("earned_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const trackerSettings = sqliteTable("tracker_settings", {
  id: integer("id").primaryKey(),
  dailyTargetMinutes: integer("daily_target_minutes").notNull().default(210),
  startDate: text("start_date"),
});

export const xpEvents = sqliteTable("xp_events", {
  eventKey: text("event_key").primaryKey(),
  kind: text("kind").notNull(),
  xp: integer("xp").notNull(),
  backfilled: integer("backfilled").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const bossResults = sqliteTable("boss_results", {
  week: integer("week").primaryKey(),
  bestScore: integer("best_score").notNull().default(0),
  lastScore: integer("last_score").notNull().default(0),
  attempts: integer("attempts").notNull().default(0),
  passedAt: integer("passed_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const dailyQuests = sqliteTable("daily_quests", {
  questDate: text("quest_date").primaryKey(),
  questId: text("quest_id").notNull(),
  completedAt: integer("completed_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const bossSeenQuestions = sqliteTable("boss_seen_questions", {
  questionId: text("question_id").primaryKey(),
  week: integer("week").notNull(),
  seenAt: integer("seen_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
