import { integer, pgTable, primaryKey, serial, text, timestamp } from "drizzle-orm/pg-core";

/* Multi-user accounts (Postgres port of the original SQLite schema).
   Every progress table carries user_id; real users always have id >= 1.
   Timestamps are timestamptz; the app always writes explicit Date values. */

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /* Salted PBKDF2 hash of the one-time recovery code; null for accounts
     created before recovery codes existed (they create one from Profile). */
  recoveryCodeHash: text("recovery_code_hash"),
  recoveryCodeCreatedAt: ts("recovery_code_created_at"),
  /* Study pace chosen at register: 1, 2, or 3 (3 = 3+ hours/day).
     Existing users default to 3, their original plan. */
  studyPaceHours: integer("study_pace_hours").notNull().default(3),
  avatarId: text("avatar_id").notNull().default("shield"),
  avatarFrame: text("avatar_frame").notNull().default("none"),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
});

export const authSessions = pgTable("auth_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
});

export const loginAttempts = pgTable("login_attempts", {
  emailHash: text("email_hash").primaryKey(),
  fails: integer("fails").notNull().default(0),
  lockedUntil: ts("locked_until"),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
});

/* Failed forgot-password tries, tracked by hashed email like loginAttempts. */
export const passwordResetAttempts = pgTable("password_reset_attempts", {
  emailHash: text("email_hash").primaryKey(),
  fails: integer("fails").notNull().default(0),
  lockedUntil: ts("locked_until"),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
});

/* Email forgot-password codes: only a salted PBKDF2 hash of the 6-digit
   code is stored, never the code itself. Rows are also written for unknown
   emails (user_id null, dummy hash, nothing sent) so rate limiting and
   responses do not reveal whether an account exists. */
export const emailResetCodes = pgTable("email_reset_codes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  emailHash: text("email_hash").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: ts("expires_at").notNull(),
  attempts: integer("attempts").notNull().default(0),
  usedAt: ts("used_at"),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
});

export const studySessions = pgTable("study_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  date: text("date").notNull(),
  minutes: integer("minutes").notNull(),
  kind: text("kind", { enum: ["learn", "lab", "revise"] }).notNull(),
  topic: text("topic").notNull().default(""),
  note: text("note").notNull().default(""),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
});

export const topicProgress = pgTable("topic_progress", {
  userId: integer("user_id").notNull().default(0),
  topicId: text("topic_id").notNull(),
  done: integer("done").notNull().default(0),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.topicId] })]);

export const studyNotes = pgTable("study_notes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().default(0),
  text: text("text").notNull(),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
});

export const trackerSettings = pgTable("tracker_settings", {
  userId: integer("user_id").primaryKey(),
  dailyTargetMinutes: integer("daily_target_minutes").notNull().default(210),
  startDate: text("start_date"),
  chosenCareerPath: text("chosen_career_path"),
});

export const terminalProgress = pgTable("terminal_progress", {
  userId: integer("user_id").notNull().default(0),
  missionId: text("mission_id").notNull(),
  done: integer("done").notNull().default(0),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.missionId] })]);

export const earnedBadges = pgTable("earned_badges", {
  userId: integer("user_id").notNull().default(0),
  badgeId: text("badge_id").notNull(),
  earnedAt: ts("earned_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.badgeId] })]);

export const xpEvents = pgTable("xp_events", {
  userId: integer("user_id").notNull().default(0),
  eventKey: text("event_key").notNull(),
  kind: text("kind").notNull(),
  xp: integer("xp").notNull(),
  backfilled: integer("backfilled").notNull().default(0),
  createdAt: ts("created_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.eventKey] })]);

export const bossResults = pgTable("boss_results", {
  userId: integer("user_id").notNull().default(0),
  week: integer("week").notNull(),
  bestScore: integer("best_score").notNull().default(0),
  lastScore: integer("last_score").notNull().default(0),
  attempts: integer("attempts").notNull().default(0),
  passedAt: ts("passed_at"),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.week] })]);

export const dailyQuests = pgTable("daily_quests", {
  userId: integer("user_id").notNull().default(0),
  questDate: text("quest_date").notNull(),
  questId: text("quest_id").notNull(),
  completedAt: ts("completed_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.questDate] })]);

export const bossSeenQuestions = pgTable("boss_seen_questions", {
  userId: integer("user_id").notNull().default(0),
  questionId: text("question_id").notNull(),
  week: integer("week").notNull(),
  seenAt: ts("seen_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.questionId] })]);

export const certificates = pgTable("certificates", {
  certId: text("cert_id").primaryKey(),
  userId: integer("user_id").notNull(),
  certKey: text("cert_key").notNull(),
  title: text("title").notNull(),
  score: integer("score").notNull(),
  issuedAt: ts("issued_at").notNull().$defaultFn(() => new Date()),
});

export const dailyChallenges = pgTable("daily_challenges", {
  userId: integer("user_id").notNull(),
  challengeDate: text("challenge_date").notNull(),
  correct: integer("correct").notNull(),
  total: integer("total").notNull().default(5),
  xpAwarded: integer("xp_awarded").notNull().default(0),
  completedAt: ts("completed_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.challengeDate] })]);

export const dailyChallengeState = pgTable("daily_challenge_state", {
  userId: integer("user_id").primaryKey(),
  streak: integer("streak").notNull().default(0),
  freezes: integer("freezes").notNull().default(1),
  lastDate: text("last_date"),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
});

/* SOC Mission game: best result per user per mission. XP is paid once on
   first completion via xp_events key soc-mission:<missionId>. */
export const missionResults = pgTable("mission_results", {
  userId: integer("user_id").notNull(),
  missionId: text("mission_id").notNull(),
  bestScore: integer("best_score").notNull().default(0),
  bestGrade: text("best_grade").notNull().default("C"),
  attempts: integer("attempts").notNull().default(0),
  bestTimeSeconds: integer("best_time_seconds"),
  completedAt: ts("completed_at").notNull().$defaultFn(() => new Date()),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.missionId] })]);

/* Hackathon Challenge: best score per user per week (week_key = Monday, IST).
   XP paid once per week via xp_events key hackathon:<week_key>. */
export const hackathonResults = pgTable("hackathon_results", {
  userId: integer("user_id").notNull(),
  weekKey: text("week_key").notNull(),
  bestScore: integer("best_score").notNull().default(0),
  bestGrade: text("best_grade").notNull().default("C"),
  attempts: integer("attempts").notNull().default(0),
  bestTimeSeconds: integer("best_time_seconds"),
  completedAt: ts("completed_at").notNull().$defaultFn(() => new Date()),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.weekKey] })]);

/* Pro Hackathon (3-phase SOC loop): all-time best per user.
   XP paid once on first completion via xp_events key pro-hackathon:first. */
export const proHackathonResults = pgTable("pro_hackathon_results", {
  userId: integer("user_id").primaryKey(),
  bestScore: integer("best_score").notNull().default(0),
  bestGrade: text("best_grade").notNull().default("C"),
  attempts: integer("attempts").notNull().default(0),
  bestTimeSeconds: integer("best_time_seconds"),
  completedAt: ts("completed_at").notNull().$defaultFn(() => new Date()),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
});

/* AI Tutor daily rate limit: one row per user per day (IST date key).
   Only the count is stored — questions and answers are never saved. */
export const aiTutorUsage = pgTable("ai_tutor_usage", {
  userId: integer("user_id").notNull(),
  usageDate: text("usage_date").notNull(),
  count: integer("count").notNull().default(0),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
}, (t) => [primaryKey({ columns: [t.userId, t.usageDate] })]);

/* Public learner profile share link (opt-in): random share_id, enabled
   flag. The public page never shows the email. */
export const profileShares = pgTable("profile_shares", {
  userId: integer("user_id").primaryKey(),
  shareId: text("share_id").notNull().unique(),
  enabled: integer("enabled").notNull().default(0),
  updatedAt: ts("updated_at").notNull().$defaultFn(() => new Date()),
});
