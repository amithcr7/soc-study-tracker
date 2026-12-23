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

export const trackerSettings = sqliteTable("tracker_settings", {
  id: integer("id").primaryKey(),
  dailyTargetMinutes: integer("daily_target_minutes").notNull().default(210),
  startDate: text("start_date"),
});
