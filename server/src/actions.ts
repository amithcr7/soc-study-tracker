import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const kindSchema = z.enum(["learn", "lab", "revise"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date");

const sessionSchema = z.object({
  id: z.number(),
  date: z.string(),
  minutes: z.number(),
  kind: kindSchema,
  topic: z.string(),
  note: z.string(),
});

const okResponse = z.object({ ok: z.literal(true) });

/* Gamification: XP amounts are fixed server-side per event kind, and every
   XP event has a unique key, so the same achievement can never pay twice. */
export const XP_BY_KIND: Record<string, number> = {
  lesson: 50,
  mission: 40,
  badge: 25,
  boss: 150,
  quest: 75,
  "practice-quiz": 10,
  "practice-game": 30,
};
const xpKindSchema = z.enum([
  "lesson", "mission", "badge", "boss", "quest", "practice-quiz", "practice-game",
]);

export const Actions = {
  getState: defineAction({
    description:
      "Returns all study sessions, completed roadmap topic ids, notes, and tracker settings (daily target and start date).",
    request: z.object({}),
    response: z.object({
      sessions: z.array(sessionSchema),
      doneTopicIds: z.array(z.string()),
      terminalDoneIds: z.array(z.string()),
      badges: z.array(z.object({ badgeId: z.string(), earnedAt: z.string() })),
      notes: z.array(
        z.object({ id: z.number(), text: z.string(), created_at: z.string() }),
      ),
      settings: z.object({
        dailyTargetMinutes: z.number(),
        startDate: z.string().nullable(),
      }),
      xpTotal: z.number(),
      xpEvents: z.array(
        z.object({
          eventKey: z.string(),
          kind: z.string(),
          xp: z.number(),
          backfilled: z.boolean(),
          createdAt: z.string(),
        }),
      ),
      bossResults: z.array(
        z.object({
          week: z.number(),
          bestScore: z.number(),
          lastScore: z.number(),
          attempts: z.number(),
          passedAt: z.string().nullable(),
        }),
      ),
      questCompletions: z.array(
        z.object({ date: z.string(), questId: z.string(), completedAt: z.string() }),
      ),
      bossSeen: z.array(
        z.object({ questionId: z.string(), week: z.number(), seenAt: z.string() }),
      ),
      topicDoneAt: z.array(z.object({ topicId: z.string(), updatedAt: z.string() })),
      missionDoneAt: z.array(z.object({ missionId: z.string(), updatedAt: z.string() })),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const sessions = await db
        .select()
        .from(schema.studySessions)
        .orderBy(desc(schema.studySessions.date), desc(schema.studySessions.id));
      const progress = await db.select().from(schema.topicProgress);
      const terminalProgress = await db.select().from(schema.terminalProgress);
      const badgeRows = await db
        .select()
        .from(schema.earnedBadges)
        .orderBy(asc(schema.earnedBadges.earnedAt));
      const notes = await db
        .select()
        .from(schema.studyNotes)
        .orderBy(desc(schema.studyNotes.id));
      const settingsRows = await db
        .select()
        .from(schema.trackerSettings)
        .orderBy(asc(schema.trackerSettings.id));
      const settings = settingsRows[0];
      const xpRows = await db
        .select()
        .from(schema.xpEvents)
        .orderBy(asc(schema.xpEvents.createdAt));
      const bossRows = await db.select().from(schema.bossResults).orderBy(asc(schema.bossResults.week));
      const questRows = await db.select().from(schema.dailyQuests).orderBy(desc(schema.dailyQuests.questDate));
      const seenRows = await db.select().from(schema.bossSeenQuestions).orderBy(asc(schema.bossSeenQuestions.seenAt));
      return {
        sessions: sessions.map((s) => ({
          id: s.id,
          date: s.date,
          minutes: s.minutes,
          kind: s.kind,
          topic: s.topic,
          note: s.note,
        })),
        doneTopicIds: progress.filter((p) => p.done === 1).map((p) => p.topicId),
        terminalDoneIds: terminalProgress.filter((p) => p.done === 1).map((p) => p.missionId),
        badges: badgeRows.map((b) => ({
          badgeId: b.badgeId,
          earnedAt: b.earnedAt.toISOString(),
        })),
        notes: notes.map((n) => ({
          id: n.id,
          text: n.text,
          created_at: n.createdAt.toISOString(),
        })),
        settings: {
          dailyTargetMinutes: settings?.dailyTargetMinutes ?? 210,
          startDate: settings?.startDate ?? null,
        },
        xpTotal: xpRows.reduce((sum, r) => sum + r.xp, 0),
        xpEvents: xpRows.map((r) => ({
          eventKey: r.eventKey,
          kind: r.kind,
          xp: r.xp,
          backfilled: r.backfilled === 1,
          createdAt: r.createdAt.toISOString(),
        })),
        bossResults: bossRows.map((r) => ({
          week: r.week,
          bestScore: r.bestScore,
          lastScore: r.lastScore,
          attempts: r.attempts,
          passedAt: r.passedAt ? r.passedAt.toISOString() : null,
        })),
        questCompletions: questRows.map((r) => ({
          date: r.questDate,
          questId: r.questId,
          completedAt: r.completedAt.toISOString(),
        })),
        bossSeen: seenRows.map((r) => ({
          questionId: r.questionId,
          week: r.week,
          seenAt: r.seenAt.toISOString(),
        })),
        topicDoneAt: progress
          .filter((p) => p.done === 1)
          .map((p) => ({ topicId: p.topicId, updatedAt: p.updatedAt.toISOString() })),
        missionDoneAt: terminalProgress
          .filter((p) => p.done === 1)
          .map((p) => ({ missionId: p.missionId, updatedAt: p.updatedAt.toISOString() })),
      };
    },
  }),

  logSession: defineAction({
    description:
      "Logs one study session with a date, minutes studied, kind (learn, lab, or revise), and optional topic and note.",
    request: z.object({
      date: dateSchema,
      minutes: z.number().int().min(1).max(720),
      kind: kindSchema,
      topic: z.string().trim().max(120).default(""),
      note: z.string().trim().max(500).default(""),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [inserted] = await db
        .insert(schema.studySessions)
        .values({
          date: args.date,
          minutes: args.minutes,
          kind: args.kind,
          topic: args.topic,
          note: args.note,
        })
        .returning();
      if (!inserted) throw new Error("Could not log that session.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteSession: defineAction({
    description: "Deletes one logged study session by id.",
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.studySessions)
        .where(eq(schema.studySessions.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setTopicDone: defineAction({
    description: "Marks one roadmap topic as done or not done by its topic id.",
    request: z.object({
      topicId: z.string().trim().min(1).max(40),
      done: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.topicProgress)
        .values({ topicId: args.topicId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.topicProgress.topicId,
          set: { done: args.done ? 1 : 0, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setMissionDone: defineAction({
    description: "Marks one built-in terminal practice mission as done or not done by its mission id.",
    request: z.object({
      missionId: z.string().trim().min(1).max(40),
      done: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.terminalProgress)
        .values({ missionId: args.missionId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: schema.terminalProgress.missionId,
          set: { done: args.done ? 1 : 0, updatedAt: new Date() },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  awardBadges: defineAction({
    description:
      "Records achievement badges as earned (with today's date); badges already earned keep their original date.",
    request: z.object({
      badgeIds: z
        .array(z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/))
        .min(1)
        .max(60),
    }),
    response: z.object({ newlyAwarded: z.array(z.string()) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.earnedBadges)
        .values(args.badgeIds.map((badgeId) => ({ badgeId, earnedAt: new Date() })))
        .onConflictDoNothing()
        .returning();
      ctx.invalidateQueries();
      return { newlyAwarded: inserted.map((r) => r.badgeId) };
    },
  }),

  addNote: defineAction({
    description: "Adds a free-form study note (a revision point, command, or interview answer to remember).",
    request: z.object({ text: z.string().trim().min(1).max(1000) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [inserted] = await db
        .insert(schema.studyNotes)
        .values({ text: args.text })
        .returning();
      if (!inserted) throw new Error("Could not save that note.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteNote: defineAction({
    description: "Deletes one study note by id.",
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.studyNotes).where(eq(schema.studyNotes.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateSettings: defineAction({
    description:
      "Updates the daily study target in minutes and the plan start date used to derive the current roadmap week.",
    request: z.object({
      dailyTargetMinutes: z.number().int().min(30).max(600),
      startDate: dateSchema.nullable(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.trackerSettings)
        .values({
          id: 1,
          dailyTargetMinutes: args.dailyTargetMinutes,
          startDate: args.startDate,
        })
        .onConflictDoUpdate({
          target: schema.trackerSettings.id,
          set: {
            dailyTargetMinutes: args.dailyTargetMinutes,
            startDate: args.startDate,
          },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  awardXp: defineAction({
    description:
      "Awards XP for achievements (lesson, mission, badge, practice) exactly once per unique event key; already-awarded keys pay nothing.",
    request: z.object({
      events: z
        .array(
          z.object({
            eventKey: z.string().trim().min(3).max(80).regex(/^[a-z0-9:._-]+$/),
            kind: xpKindSchema,
            backfilled: z.boolean().default(false),
          }),
        )
        .min(1)
        .max(200),
    }),
    response: z.object({
      newlyAwarded: z.array(z.object({ eventKey: z.string(), kind: z.string(), xp: z.number() })),
      xpTotal: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.xpEvents)
        .values(
          args.events.map((e) => ({
            eventKey: e.eventKey,
            kind: e.kind,
            xp: XP_BY_KIND[e.kind] ?? 0,
            backfilled: e.backfilled ? 1 : 0,
            createdAt: new Date(),
          })),
        )
        .onConflictDoNothing()
        .returning();
      const all = await db.select().from(schema.xpEvents);
      ctx.invalidateQueries();
      return {
        newlyAwarded: inserted.map((r) => ({ eventKey: r.eventKey, kind: r.kind, xp: r.xp })),
        xpTotal: all.reduce((sum, r) => sum + r.xp, 0),
      };
    },
  }),

  recordBossResult: defineAction({
    description:
      "Records one boss-quiz attempt for a week (best score, attempts, first pass date) and awards boss XP once on the first pass (80% — 16/20 or more).",
    request: z.object({
      week: z.number().int().min(1).max(14),
      score: z.number().int().min(0).max(20),
    }),
    response: z.object({
      passed: z.boolean(),
      firstPass: z.boolean(),
      bestScore: z.number(),
      attempts: z.number(),
      xpAwarded: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existingRows = await db
        .select()
        .from(schema.bossResults)
        .where(eq(schema.bossResults.week, args.week));
      const existing = existingRows[0];
      const passed = args.score >= 16;
      const firstPass = passed && !existing?.passedAt;
      const bestScore = Math.max(existing?.bestScore ?? 0, args.score);
      const attempts = (existing?.attempts ?? 0) + 1;
      await db
        .insert(schema.bossResults)
        .values({
          week: args.week,
          bestScore,
          lastScore: args.score,
          attempts,
          passedAt: existing?.passedAt ?? (passed ? new Date() : null),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.bossResults.week,
          set: {
            bestScore,
            lastScore: args.score,
            attempts,
            passedAt: existing?.passedAt ?? (passed ? new Date() : null),
            updatedAt: new Date(),
          },
        });
      let xpAwarded = 0;
      if (firstPass) {
        const inserted = await db
          .insert(schema.xpEvents)
          .values({
            eventKey: `boss:week-${args.week}`,
            kind: "boss",
            xp: XP_BY_KIND.boss ?? 150,
            backfilled: 0,
            createdAt: new Date(),
          })
          .onConflictDoNothing()
          .returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      ctx.invalidateQueries();
      return { passed, firstPass, bestScore, attempts, xpAwarded };
    },
  }),

  markBossQuestionsSeen: defineAction({
    description:
      "Records Knowledge Check question ids the learner has attended for a week, so retries draw fresh questions; re-attending in a new cycle refreshes the seen time.",
    request: z.object({
      week: z.number().int().min(1).max(14),
      questionIds: z
        .array(z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/))
        .min(1)
        .max(20),
    }),
    response: z.object({ marked: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      for (const questionId of args.questionIds) {
        await db
          .insert(schema.bossSeenQuestions)
          .values({ questionId, week: args.week, seenAt: now })
          .onConflictDoUpdate({
            target: schema.bossSeenQuestions.questionId,
            set: { seenAt: now },
          });
      }
      ctx.invalidateQueries();
      return { marked: args.questionIds.length };
    },
  }),

  completeDailyQuest: defineAction({
    description:
      "Marks today's daily quest complete (once per date) and awards the quest bonus XP exactly once.",
    request: z.object({
      date: dateSchema,
      questId: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/),
    }),
    response: z.object({ completed: z.boolean(), xpAwarded: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const insertedQuest = await db
        .insert(schema.dailyQuests)
        .values({ questDate: args.date, questId: args.questId, completedAt: new Date() })
        .onConflictDoNothing()
        .returning();
      let xpAwarded = 0;
      if (insertedQuest.length > 0) {
        const inserted = await db
          .insert(schema.xpEvents)
          .values({
            eventKey: `quest:${args.date}`,
            kind: "quest",
            xp: XP_BY_KIND.quest ?? 75,
            backfilled: 0,
            createdAt: new Date(),
          })
          .onConflictDoNothing()
          .returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      ctx.invalidateQueries();
      return { completed: insertedQuest.length > 0, xpAwarded };
    },
  }),
} satisfies ActionsModule;
