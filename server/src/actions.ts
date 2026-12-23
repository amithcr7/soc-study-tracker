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

export const Actions = {
  getState: defineAction({
    description:
      "Returns all study sessions, completed roadmap topic ids, notes, and tracker settings (daily target and start date).",
    request: z.object({}),
    response: z.object({
      sessions: z.array(sessionSchema),
      doneTopicIds: z.array(z.string()),
      terminalDoneIds: z.array(z.string()),
      notes: z.array(
        z.object({ id: z.number(), text: z.string(), created_at: z.string() }),
      ),
      settings: z.object({
        dailyTargetMinutes: z.number(),
        startDate: z.string().nullable(),
      }),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const sessions = await db
        .select()
        .from(schema.studySessions)
        .orderBy(desc(schema.studySessions.date), desc(schema.studySessions.id));
      const progress = await db.select().from(schema.topicProgress);
      const terminalProgress = await db.select().from(schema.terminalProgress);
      const notes = await db
        .select()
        .from(schema.studyNotes)
        .orderBy(desc(schema.studyNotes.id));
      const settingsRows = await db
        .select()
        .from(schema.trackerSettings)
        .orderBy(asc(schema.trackerSettings.id));
      const settings = settingsRows[0];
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
        notes: notes.map((n) => ({
          id: n.id,
          text: n.text,
          created_at: n.createdAt.toISOString(),
        })),
        settings: {
          dailyTargetMinutes: settings?.dailyTargetMinutes ?? 210,
          startDate: settings?.startDate ?? null,
        },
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
} satisfies ActionsModule;
