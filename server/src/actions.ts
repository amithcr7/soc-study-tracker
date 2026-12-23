import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import * as schema from "./schema";

const kindSchema = z.enum(["learn", "lab", "revise"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date");
const tokenSchema = z.string().trim().min(20).max(200);
const emailSchema = z.string().trim().toLowerCase().max(120).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Write a correct email, like name@example.com");
const passwordSchema = z.string().min(8, "Password must be at least 8 characters.").max(128);
const sessionSchema = z.object({ id: z.number(), date: z.string(), minutes: z.number(), kind: kindSchema, topic: z.string(), note: z.string() });
const okResponse = z.object({ ok: z.literal(true) });
const userSchema = z.object({ id: z.number(), name: z.string(), email: z.string(), createdAt: z.string(), hasRecoveryCode: z.boolean() });
const authResponse = z.object({ token: z.string(), user: userSchema });
const registerResponse = z.object({ token: z.string(), user: userSchema, recoveryCode: z.string() });
const recoveryCodeSchema = z.string().trim().min(8).max(40);

export const XP_BY_KIND: Record<string, number> = { lesson: 50, mission: 40, badge: 25, boss: 150, quest: 75, "practice-quiz": 10, "practice-game": 30 };
const xpKindSchema = z.enum(["lesson", "mission", "badge", "boss", "quest", "practice-quiz", "practice-game"]);

/* ---------- auth helpers: PBKDF2 salted hashes + hashed session tokens ---------- */
const enc = new TextEncoder();
function toHex(buf: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(buf as ArrayBuffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
async function sha256Hex(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, key, 256);
  return `pbkdf2$600000$${toHex(salt)}$${toHex(bits)}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2] ?? "");
  const expected = parts[3] ?? "";
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  const actual = toHex(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
type Db = ReturnType<Ctx["db"]>;
async function createSession(db: Db, userId: number): Promise<string> {
  const token = newToken();
  await db.insert(schema.authSessions).values({
    tokenHash: await sha256Hex(token), userId,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), createdAt: new Date(),
  });
  return token;
}
function publicUser(u: typeof schema.users.$inferSelect) {
  return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt.toISOString(), hasRecoveryCode: u.recoveryCodeHash != null };
}

/* ---------- recovery codes: shown once, only a salted hash is stored ---------- */
/* Unambiguous alphabet (no 0/O, 1/I/L) so codes are easy to copy by hand. */
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newRecoveryCode(): string {
  const chars: string[] = [];
  while (chars.length < 12) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte >= 248) continue; // rejection sampling: 248 = 8 * 31, no modulo bias
      chars.push(RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length] ?? "A");
      if (chars.length === 12) break;
    }
  }
  const raw = chars.join("");
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}
/** Accept the code typed with/without hyphens or spaces, in any case. */
function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
/** Resolve a session token to its user, or throw a friendly login error. */
async function requireUser(ctx: Ctx, token: string) {
  const db = ctx.db<typeof schema>();
  const tokenHash = await sha256Hex(token);
  const rows = await db.select().from(schema.authSessions).where(eq(schema.authSessions.tokenHash, tokenHash));
  const session = rows[0];
  if (!session || session.expiresAt.getTime() < Date.now()) {
    if (session) await db.delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, tokenHash));
    throw new Error("Please login again to continue.");
  }
  const userRows = await db.select().from(schema.users).where(eq(schema.users.id, session.userId));
  const user = userRows[0];
  if (!user) throw new Error("Please login again to continue.");
  return { db, user, tokenHash };
}

export const Actions = {
  register: defineAction({
    description: "Creates a new account with name, email and password, logs the user in with their own empty progress, and returns a one-time recovery code to save for forgot-password resets.",
    request: z.object({ name: z.string().trim().min(2, "Write your name (at least 2 letters).").max(60), email: emailSchema, password: passwordSchema }),
    response: registerResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      if (existing.length > 0) throw new Error("This email is already registered. Please login instead.");
      const recoveryCode = newRecoveryCode();
      const inserted = await db.insert(schema.users).values({
        name: args.name, email: args.email, passwordHash: await hashPassword(args.password),
        recoveryCodeHash: await hashPassword(normalizeRecoveryCode(recoveryCode)),
        recoveryCodeCreatedAt: new Date(), createdAt: new Date(),
      }).returning().catch(() => { throw new Error("This email is already registered. Please login instead."); });
      const user = inserted[0];
      if (!user) throw new Error("Could not create your account. Try again.");
      const token = await createSession(db, user.id);
      ctx.invalidateQueries();
      return { token, user: publicUser(user), recoveryCode };
    },
  }),

  resetPasswordWithRecoveryCode: defineAction({
    description: "Forgot password: resets the password using the account email plus its one-time recovery code, consumes that code, logs out all sessions, and returns a new recovery code to save.",
    request: z.object({ email: emailSchema, recoveryCode: recoveryCodeSchema, newPassword: passwordSchema }),
    response: z.object({ recoveryCode: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const emailHash = await sha256Hex(args.email);
      const attemptRows = await db.select().from(schema.passwordResetAttempts).where(eq(schema.passwordResetAttempts.emailHash, emailHash));
      const attempt = attemptRows[0];
      if (attempt?.lockedUntil && attempt.lockedUntil.getTime() > Date.now()) {
        throw new Error("Too many wrong tries. Wait 15 minutes, then try again.");
      }
      const userRows = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      const user = userRows[0];
      const normalized = normalizeRecoveryCode(args.recoveryCode);
      /* Burn the same hashing time when there is no user/code, so the reply
         time does not reveal whether the email is registered. */
      const ok = user?.recoveryCodeHash
        ? await verifyPassword(normalized, user.recoveryCodeHash)
        : (await hashPassword(normalized), false);
      if (!user || !ok) {
        const fails = (attempt?.fails ?? 0) + 1;
        const lockedUntil = fails >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
        await db.insert(schema.passwordResetAttempts).values({ emailHash, fails: lockedUntil ? 0 : fails, lockedUntil, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.passwordResetAttempts.emailHash, set: { fails: lockedUntil ? 0 : fails, lockedUntil, updatedAt: new Date() } });
        throw new Error(lockedUntil ? "Too many wrong tries. Wait 15 minutes, then try again." : "Email or recovery code is wrong. Check and try again.");
      }
      const recoveryCode = newRecoveryCode();
      await db.update(schema.users).set({
        passwordHash: await hashPassword(args.newPassword),
        recoveryCodeHash: await hashPassword(normalizeRecoveryCode(recoveryCode)),
        recoveryCodeCreatedAt: new Date(),
      }).where(eq(schema.users.id, user.id));
      /* Old code is consumed (replaced above); every logged-in session ends. */
      await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, user.id));
      await db.delete(schema.passwordResetAttempts).where(eq(schema.passwordResetAttempts.emailHash, emailHash));
      await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.emailHash, emailHash));
      ctx.invalidateQueries();
      return { recoveryCode };
    },
  }),

  regenerateRecoveryCode: defineAction({
    description: "Creates a new recovery code for the logged-in user after checking their password; the old code stops working and the new code is shown once.",
    request: z.object({ token: tokenSchema, currentPassword: z.string().min(1).max(128) }),
    response: z.object({ recoveryCode: z.string() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      if (!(await verifyPassword(args.currentPassword, user.passwordHash))) throw new Error("Your password is wrong. Check and try again.");
      const recoveryCode = newRecoveryCode();
      await db.update(schema.users).set({
        recoveryCodeHash: await hashPassword(normalizeRecoveryCode(recoveryCode)),
        recoveryCodeCreatedAt: new Date(),
      }).where(eq(schema.users.id, user.id));
      ctx.invalidateQueries();
      return { recoveryCode };
    },
  }),

  login: defineAction({
    description: "Logs in with email and password; repeated wrong tries are locked for 15 minutes.",
    request: z.object({ email: emailSchema, password: z.string().min(1).max(128) }),
    response: authResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const emailHash = await sha256Hex(args.email);
      const attemptRows = await db.select().from(schema.loginAttempts).where(eq(schema.loginAttempts.emailHash, emailHash));
      const attempt = attemptRows[0];
      if (attempt?.lockedUntil && attempt.lockedUntil.getTime() > Date.now()) {
        throw new Error("Too many wrong tries. Wait 15 minutes, then try again.");
      }
      const userRows = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      const user = userRows[0];
      const ok = user ? await verifyPassword(args.password, user.passwordHash) : false;
      if (!user || !ok) {
        const fails = (attempt?.fails ?? 0) + 1;
        const lockedUntil = fails >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
        await db.insert(schema.loginAttempts).values({ emailHash, fails: lockedUntil ? 0 : fails, lockedUntil, updatedAt: new Date() })
          .onConflictDoUpdate({ target: schema.loginAttempts.emailHash, set: { fails: lockedUntil ? 0 : fails, lockedUntil, updatedAt: new Date() } });
        throw new Error(lockedUntil ? "Too many wrong tries. Wait 15 minutes, then try again." : "Email or password is wrong. Check and try again.");
      }
      await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.emailHash, emailHash));
      const token = await createSession(db, user.id);
      ctx.invalidateQueries();
      return { token, user: publicUser(user) };
    },
  }),

  logout: defineAction({
    description: "Logs out by deleting the current session token on the server.",
    request: z.object({ token: tokenSchema }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, await sha256Hex(args.token)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  changePassword: defineAction({
    description: "Changes the logged-in user's password after checking the current password; other sessions are logged out.",
    request: z.object({ token: tokenSchema, currentPassword: z.string().min(1).max(128), newPassword: passwordSchema }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user, tokenHash } = await requireUser(ctx, args.token);
      if (!(await verifyPassword(args.currentPassword, user.passwordHash))) throw new Error("Your current password is wrong. Check and try again.");
      await db.update(schema.users).set({ passwordHash: await hashPassword(args.newPassword) }).where(eq(schema.users.id, user.id));
      await db.delete(schema.authSessions).where(and(eq(schema.authSessions.userId, user.id), ne(schema.authSessions.tokenHash, tokenHash)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteAccount: defineAction({
    description: "Permanently deletes the logged-in user's account and all of their progress after checking their password.",
    request: z.object({ token: tokenSchema, password: z.string().min(1).max(128) }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user } = await requireUser(ctx, args.token);
      if (!(await verifyPassword(args.password, user.passwordHash))) throw new Error("Password is wrong. Account was not deleted.");
      const uid = user.id;
      await db.delete(schema.studySessions).where(eq(schema.studySessions.userId, uid));
      await db.delete(schema.topicProgress).where(eq(schema.topicProgress.userId, uid));
      await db.delete(schema.studyNotes).where(eq(schema.studyNotes.userId, uid));
      await db.delete(schema.trackerSettings).where(eq(schema.trackerSettings.userId, uid));
      await db.delete(schema.terminalProgress).where(eq(schema.terminalProgress.userId, uid));
      await db.delete(schema.earnedBadges).where(eq(schema.earnedBadges.userId, uid));
      await db.delete(schema.xpEvents).where(eq(schema.xpEvents.userId, uid));
      await db.delete(schema.bossResults).where(eq(schema.bossResults.userId, uid));
      await db.delete(schema.dailyQuests).where(eq(schema.dailyQuests.userId, uid));
      await db.delete(schema.bossSeenQuestions).where(eq(schema.bossSeenQuestions.userId, uid));
      await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, uid));
      const emailHash = await sha256Hex(user.email);
      await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.emailHash, emailHash));
      await db.delete(schema.passwordResetAttempts).where(eq(schema.passwordResetAttempts.emailHash, emailHash));
      await db.delete(schema.users).where(eq(schema.users.id, uid));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getState: defineAction({
    description: "Returns the logged-in user's own study sessions, progress, badges, XP, boss results, quests and settings.",
    request: z.object({ token: tokenSchema }),
    response: z.object({
      user: userSchema,
      sessions: z.array(sessionSchema),
      doneTopicIds: z.array(z.string()),
      terminalDoneIds: z.array(z.string()),
      badges: z.array(z.object({ badgeId: z.string(), earnedAt: z.string() })),
      notes: z.array(z.object({ id: z.number(), text: z.string(), created_at: z.string() })),
      settings: z.object({ dailyTargetMinutes: z.number(), startDate: z.string().nullable() }),
      xpTotal: z.number(),
      xpEvents: z.array(z.object({ eventKey: z.string(), kind: z.string(), xp: z.number(), backfilled: z.boolean(), createdAt: z.string() })),
      bossResults: z.array(z.object({ week: z.number(), bestScore: z.number(), lastScore: z.number(), attempts: z.number(), passedAt: z.string().nullable() })),
      questCompletions: z.array(z.object({ date: z.string(), questId: z.string(), completedAt: z.string() })),
      bossSeen: z.array(z.object({ questionId: z.string(), week: z.number(), seenAt: z.string() })),
      topicDoneAt: z.array(z.object({ topicId: z.string(), updatedAt: z.string() })),
      missionDoneAt: z.array(z.object({ missionId: z.string(), updatedAt: z.string() })),
    }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const uid = user.id;
      const sessions = await db.select().from(schema.studySessions).where(eq(schema.studySessions.userId, uid)).orderBy(desc(schema.studySessions.date), desc(schema.studySessions.id));
      const progress = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, uid));
      const terminalProgress = await db.select().from(schema.terminalProgress).where(eq(schema.terminalProgress.userId, uid));
      const badgeRows = await db.select().from(schema.earnedBadges).where(eq(schema.earnedBadges.userId, uid)).orderBy(asc(schema.earnedBadges.earnedAt));
      const notes = await db.select().from(schema.studyNotes).where(eq(schema.studyNotes.userId, uid)).orderBy(desc(schema.studyNotes.id));
      const settingsRows = await db.select().from(schema.trackerSettings).where(eq(schema.trackerSettings.userId, uid));
      const settings = settingsRows[0];
      const xpRows = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, uid)).orderBy(asc(schema.xpEvents.createdAt));
      const bossRows = await db.select().from(schema.bossResults).where(eq(schema.bossResults.userId, uid)).orderBy(asc(schema.bossResults.week));
      const questRows = await db.select().from(schema.dailyQuests).where(eq(schema.dailyQuests.userId, uid)).orderBy(desc(schema.dailyQuests.questDate));
      const seenRows = await db.select().from(schema.bossSeenQuestions).where(eq(schema.bossSeenQuestions.userId, uid)).orderBy(asc(schema.bossSeenQuestions.seenAt));
      return {
        user: publicUser(user),
        sessions: sessions.map((s) => ({ id: s.id, date: s.date, minutes: s.minutes, kind: s.kind, topic: s.topic, note: s.note })),
        doneTopicIds: progress.filter((p) => p.done === 1).map((p) => p.topicId),
        terminalDoneIds: terminalProgress.filter((p) => p.done === 1).map((p) => p.missionId),
        badges: badgeRows.map((b) => ({ badgeId: b.badgeId, earnedAt: b.earnedAt.toISOString() })),
        notes: notes.map((n) => ({ id: n.id, text: n.text, created_at: n.createdAt.toISOString() })),
        settings: { dailyTargetMinutes: settings?.dailyTargetMinutes ?? 210, startDate: settings?.startDate ?? null },
        xpTotal: xpRows.reduce((sum, r) => sum + r.xp, 0),
        xpEvents: xpRows.map((r) => ({ eventKey: r.eventKey, kind: r.kind, xp: r.xp, backfilled: r.backfilled === 1, createdAt: r.createdAt.toISOString() })),
        bossResults: bossRows.map((r) => ({ week: r.week, bestScore: r.bestScore, lastScore: r.lastScore, attempts: r.attempts, passedAt: r.passedAt ? r.passedAt.toISOString() : null })),
        questCompletions: questRows.map((r) => ({ date: r.questDate, questId: r.questId, completedAt: r.completedAt.toISOString() })),
        bossSeen: seenRows.map((r) => ({ questionId: r.questionId, week: r.week, seenAt: r.seenAt.toISOString() })),
        topicDoneAt: progress.filter((p) => p.done === 1).map((p) => ({ topicId: p.topicId, updatedAt: p.updatedAt.toISOString() })),
        missionDoneAt: terminalProgress.filter((p) => p.done === 1).map((p) => ({ missionId: p.missionId, updatedAt: p.updatedAt.toISOString() })),
      };
    },
  }),

  logSession: defineAction({
    description: "Logs one study session for the logged-in user.",
    request: z.object({ token: tokenSchema, date: dateSchema, minutes: z.number().int().min(1).max(720), kind: kindSchema, topic: z.string().trim().max(120).default(""), note: z.string().trim().max(500).default("") }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const [inserted] = await db.insert(schema.studySessions).values({ userId: user.id, date: args.date, minutes: args.minutes, kind: args.kind, topic: args.topic, note: args.note }).returning();
      if (!inserted) throw new Error("Could not log that session.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteSession: defineAction({
    description: "Deletes one of the logged-in user's own study sessions by id.",
    request: z.object({ token: tokenSchema, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user } = await requireUser(ctx, args.token);
      await db.delete(schema.studySessions).where(and(eq(schema.studySessions.id, args.id), eq(schema.studySessions.userId, user.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setTopicDone: defineAction({
    description: "Marks one roadmap topic done or not done for the logged-in user.",
    request: z.object({ token: tokenSchema, topicId: z.string().trim().min(1).max(40), done: z.boolean() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user } = await requireUser(ctx, args.token);
      await db.insert(schema.topicProgress).values({ userId: user.id, topicId: args.topicId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.topicProgress.userId, schema.topicProgress.topicId], set: { done: args.done ? 1 : 0, updatedAt: new Date() } });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setMissionDone: defineAction({
    description: "Marks one terminal mission done or not done for the logged-in user.",
    request: z.object({ token: tokenSchema, missionId: z.string().trim().min(1).max(40), done: z.boolean() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user } = await requireUser(ctx, args.token);
      await db.insert(schema.terminalProgress).values({ userId: user.id, missionId: args.missionId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.terminalProgress.userId, schema.terminalProgress.missionId], set: { done: args.done ? 1 : 0, updatedAt: new Date() } });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  awardBadges: defineAction({
    description: "Records badges as earned for the logged-in user; already-earned badges keep their date.",
    request: z.object({ token: tokenSchema, badgeIds: z.array(z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/)).min(1).max(60) }),
    response: z.object({ newlyAwarded: z.array(z.string()) }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const inserted = await db.insert(schema.earnedBadges).values(args.badgeIds.map((badgeId) => ({ userId: user.id, badgeId, earnedAt: new Date() }))).onConflictDoNothing().returning();
      ctx.invalidateQueries();
      return { newlyAwarded: inserted.map((r) => r.badgeId) };
    },
  }),

  addNote: defineAction({
    description: "Adds a study note for the logged-in user.",
    request: z.object({ token: tokenSchema, text: z.string().trim().min(1).max(1000) }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const [inserted] = await db.insert(schema.studyNotes).values({ userId: user.id, text: args.text }).returning();
      if (!inserted) throw new Error("Could not save that note.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteNote: defineAction({
    description: "Deletes one of the logged-in user's own notes by id.",
    request: z.object({ token: tokenSchema, id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user } = await requireUser(ctx, args.token);
      await db.delete(schema.studyNotes).where(and(eq(schema.studyNotes.id, args.id), eq(schema.studyNotes.userId, user.id)));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateSettings: defineAction({
    description: "Updates the logged-in user's daily target and plan start date.",
    request: z.object({ token: tokenSchema, dailyTargetMinutes: z.number().int().min(30).max(600), startDate: dateSchema.nullable() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { db, user } = await requireUser(ctx, args.token);
      await db.insert(schema.trackerSettings).values({ userId: user.id, dailyTargetMinutes: args.dailyTargetMinutes, startDate: args.startDate })
        .onConflictDoUpdate({ target: schema.trackerSettings.userId, set: { dailyTargetMinutes: args.dailyTargetMinutes, startDate: args.startDate } });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  awardXp: defineAction({
    description: "Awards XP to the logged-in user once per unique event key; repeats pay nothing.",
    request: z.object({ token: tokenSchema, events: z.array(z.object({ eventKey: z.string().trim().min(3).max(80).regex(/^[a-z0-9:._-]+$/), kind: xpKindSchema, backfilled: z.boolean().default(false) })).min(1).max(200) }),
    response: z.object({ newlyAwarded: z.array(z.object({ eventKey: z.string(), kind: z.string(), xp: z.number() })), xpTotal: z.number() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const inserted = await db.insert(schema.xpEvents).values(args.events.map((e) => ({ userId: user.id, eventKey: e.eventKey, kind: e.kind, xp: XP_BY_KIND[e.kind] ?? 0, backfilled: e.backfilled ? 1 : 0, createdAt: new Date() }))).onConflictDoNothing().returning();
      const all = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id));
      ctx.invalidateQueries();
      return { newlyAwarded: inserted.map((r) => ({ eventKey: r.eventKey, kind: r.kind, xp: r.xp })), xpTotal: all.reduce((sum, r) => sum + r.xp, 0) };
    },
  }),

  recordBossResult: defineAction({
    description: "Records the logged-in user's boss-quiz attempt for a week and awards boss XP once on first pass (16/20 or more).",
    request: z.object({ token: tokenSchema, week: z.number().int().min(1).max(14), score: z.number().int().min(0).max(20) }),
    response: z.object({ passed: z.boolean(), firstPass: z.boolean(), bestScore: z.number(), attempts: z.number(), xpAwarded: z.number() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const existingRows = await db.select().from(schema.bossResults).where(and(eq(schema.bossResults.userId, user.id), eq(schema.bossResults.week, args.week)));
      const existing = existingRows[0];
      const passed = args.score >= 16;
      const firstPass = passed && !existing?.passedAt;
      const bestScore = Math.max(existing?.bestScore ?? 0, args.score);
      const attempts = (existing?.attempts ?? 0) + 1;
      const passedAt = existing?.passedAt ?? (passed ? new Date() : null);
      await db.insert(schema.bossResults).values({ userId: user.id, week: args.week, bestScore, lastScore: args.score, attempts, passedAt, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.bossResults.userId, schema.bossResults.week], set: { bestScore, lastScore: args.score, attempts, passedAt, updatedAt: new Date() } });
      let xpAwarded = 0;
      if (firstPass) {
        const inserted = await db.insert(schema.xpEvents).values({ userId: user.id, eventKey: `boss:week-${args.week}`, kind: "boss", xp: XP_BY_KIND.boss ?? 150, backfilled: 0, createdAt: new Date() }).onConflictDoNothing().returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      ctx.invalidateQueries();
      return { passed, firstPass, bestScore, attempts, xpAwarded };
    },
  }),

  markBossQuestionsSeen: defineAction({
    description: "Records Knowledge Check questions the logged-in user attended, so their retries draw fresh questions.",
    request: z.object({ token: tokenSchema, week: z.number().int().min(1).max(14), questionIds: z.array(z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/)).min(1).max(20) }),
    response: z.object({ marked: z.number() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const now = new Date();
      for (const questionId of args.questionIds) {
        await db.insert(schema.bossSeenQuestions).values({ userId: user.id, questionId, week: args.week, seenAt: now })
          .onConflictDoUpdate({ target: [schema.bossSeenQuestions.userId, schema.bossSeenQuestions.questionId], set: { seenAt: now, week: args.week } });
      }
      ctx.invalidateQueries();
      return { marked: args.questionIds.length };
    },
  }),

  completeDailyQuest: defineAction({
    description: "Marks the logged-in user's daily quest complete once per date and awards the bonus XP once.",
    request: z.object({ token: tokenSchema, date: dateSchema, questId: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/) }),
    response: z.object({ completed: z.boolean(), xpAwarded: z.number() }),
    async handler(ctx, args) {
      const { db, user } = await requireUser(ctx, args.token);
      const insertedQuest = await db.insert(schema.dailyQuests).values({ userId: user.id, questDate: args.date, questId: args.questId, completedAt: new Date() }).onConflictDoNothing().returning();
      let xpAwarded = 0;
      if (insertedQuest.length > 0) {
        const inserted = await db.insert(schema.xpEvents).values({ userId: user.id, eventKey: `quest:${args.date}`, kind: "quest", xp: XP_BY_KIND.quest ?? 75, backfilled: 0, createdAt: new Date() }).onConflictDoNothing().returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      ctx.invalidateQueries();
      return { completed: insertedQuest.length > 0, xpAwarded };
    },
  }),
} satisfies ActionsModule;
