import { and, asc, desc, eq, gt, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "./db";
import * as schema from "./schema";
import { askGemini, offlineTutorAnswer, TUTOR_DAILY_LIMIT } from "./tutor";

/* Plain-HTTP port of the original Muse Space actions: same zod request
   schemas, same handler logic, same friendly error messages. Each action is
   { request, response, handler(db, args) }; server/src/app.ts validates the
   request with zod, calls the handler, and returns JSON (or { error }). */

const kindSchema = z.enum(["learn", "lab", "revise"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date");
const tokenSchema = z.string().trim().min(20).max(200);
const emailSchema = z.string().trim().toLowerCase().max(120).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Write a correct email, like name@example.com");
const passwordSchema = z.string().min(8, "Password must be at least 8 characters.").max(128);
const sessionSchema = z.object({ id: z.number(), date: z.string(), minutes: z.number(), kind: kindSchema, topic: z.string(), note: z.string() });
const okResponse = z.object({ ok: z.literal(true) });
export const paceSchema = z.union([z.literal(1), z.literal(2), z.literal(3)], { error: "Choose 1 hour, 2 hours, or 3+ hours a day." });
export type StudyPace = z.infer<typeof paceSchema>;
/* Daily target minutes for each pace: 1h, 2h, 3+ (90+90+30). */
export const PACE_TARGET_MINUTES: Record<StudyPace, number> = { 1: 60, 2: 120, 3: 210 };
const roleSchema = z.enum(["master", "learner"]);
const userSchema = z.object({ id: z.number(), name: z.string(), email: z.string(), createdAt: z.string(), hasRecoveryCode: z.boolean(), avatarId: z.string(), avatarFrame: z.string(), pace: paceSchema, isMaster: z.boolean(), role: roleSchema });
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
async function createSession(db: Db, userId: number): Promise<string> {
  const token = newToken();
  await db.insert(schema.authSessions).values({
    tokenHash: await sha256Hex(token), userId,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), createdAt: new Date(),
  });
  return token;
}
/* ---------- Master ID (site owner) ----------
   The owner's account is labelled "👑 Master ID" everywhere its identity
   is shown (profile, menu/header, leaderboards) instead of looking like a
   normal learner account. Master status is decided on the server only,
   from the ADMIN_EMAILS env var (comma-separated; set in Render's
   Environment tab, never a secret value in Git). When ADMIN_EMAILS is not
   set, the site owner's account below is the Master ID. The client only
   renders the badge from the server-provided isMaster/role flag — it never
   checks an email itself. This flag is for display; there are no admin
   endpoints on this site, and no existing authorization is changed. */
const DEFAULT_MASTER_EMAIL = "amithp1529@gmail.com";
export function masterEmails(): string[] {
  const fromEnv = (process.env.ADMIN_EMAILS ?? "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return fromEnv.length > 0 ? fromEnv : [DEFAULT_MASTER_EMAIL];
}
export function isMasterEmail(email: string | null | undefined): boolean {
  return !!email && masterEmails().includes(email.trim().toLowerCase());
}
function masterFields(email: string | null | undefined) {
  const isMaster = isMasterEmail(email);
  return { isMaster, role: (isMaster ? "master" : "learner") as "master" | "learner" };
}
function publicUser(u: typeof schema.users.$inferSelect) {
  const pace: StudyPace = u.studyPaceHours === 1 || u.studyPaceHours === 2 ? u.studyPaceHours : 3;
  return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt.toISOString(), hasRecoveryCode: u.recoveryCodeHash != null, avatarId: u.avatarId ?? "shield", avatarFrame: u.avatarFrame ?? "none", pace, ...masterFields(u.email) };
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
/* ---------- email reset codes via Brevo (env-configured, optional) ---------- */
/* BREVO_API_KEY + BREVO_SENDER_EMAIL are set in Render's Environment tab,
   never in Git. Without them, email reset reports "not set up yet" and the
   recovery-code method remains the way in. */
function brevoConfig(): { apiKey: string; senderEmail: string } | null {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  return apiKey && senderEmail ? { apiKey, senderEmail } : null;
}
function newEmailCode(): string {
  // Rejection sampling so every 6-digit code (000000-999999) is equally likely.
  for (;;) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    if (n < 4294000000) return String(n % 1000000).padStart(6, "0");
  }
}
async function sendResetEmail(toEmail: string, code: string): Promise<void> {
  const cfg = brevoConfig();
  if (!cfg) throw new Error("Email reset is not set up yet. Use your recovery code below instead.");
  let res: Response;
  try {
    res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": cfg.apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: "SOCShield Academy", email: cfg.senderEmail },
        to: [{ email: toEmail }],
        subject: "Your SOCShield Academy password reset code",
        textContent:
          `Hello,\n\nYour SOCShield Academy password reset code is: ${code}\n\n` +
          "Type this code on the Forgot password page to make a new password. " +
          "The code works for 15 minutes and only one time.\n\n" +
          "If you did not ask for this code, ignore this email. Your password stays the same.\n\n— SOCShield Academy",
        htmlContent:
          `<p>Hello,</p><p>Your SOCShield Academy password reset code is:</p>` +
          `<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>` +
          `<p>Type this code on the Forgot password page to make a new password. ` +
          `The code works for 15 minutes and only one time.</p>` +
          `<p>If you did not ask for this code, ignore this email. Your password stays the same.</p>` +
          `<p>— SOCShield Academy</p>`,
      }),
    });
  } catch {
    throw new Error("We could not send the email right now. Try again in a few minutes, or use your recovery code below.");
  }
  console.log("Brevo send response status", res.status);
  if (!res.ok) {
    console.error("Brevo send failed with status", res.status);
    throw new Error("We could not send the email right now. Try again in a few minutes, or use your recovery code below.");
  }
}

/** Resolve a session token to its user, or throw a friendly login error. */
async function requireUser(db: Db, token: string) {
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


/** Typed action definition (same shape as the original Space SDK helper). */
function defineAction<Req extends z.ZodType, Res>(def: {
  description: string;
  request: Req;
  response: z.ZodType<Res>;
  handler: (db: Db, args: z.infer<Req>) => Promise<Res>;
}) {
  return def;
}

/* ---------- certificates, leaderboard, avatar, daily challenge ---------- */
export const WEEK_INFO: { week: number; level: string; title: string; topics: number }[] = [
  { week: 1, level: "Foundation", title: "Networking I — how data travels", topics: 8 },
  { week: 2, level: "Foundation", title: "Networking II — traffic analysis", topics: 7 },
  { week: 3, level: "Foundation", title: "Linux for defenders", topics: 7 },
  { week: 4, level: "Foundation", title: "Windows, Event Logs & Active Directory", topics: 7 },
  { week: 5, level: "Foundation", title: "Security fundamentals", topics: 7 },
  { week: 6, level: "Core", title: "SOC operations & MITRE ATT&CK", topics: 7 },
  { week: 7, level: "Core", title: "SIEM I — Splunk & SPL", topics: 7 },
  { week: 8, level: "Core", title: "SIEM II — Sentinel, KQL & phishing", topics: 7 },
  { week: 9, level: "Core", title: "Home lab — Wazuh", topics: 7 },
  { week: 10, level: "Core", title: "Incident response & detection tools", topics: 7 },
  { week: 11, level: "Core", title: "Security+ intensive", topics: 7 },
  { week: 12, level: "Core", title: "Resume, applications & interviews", topics: 7 },
  { week: 13, level: "Advanced", title: "Threat hunting, detection engineering & malware", topics: 7 },
  { week: 14, level: "Advanced", title: "DFIR, AD attacks, EDR & cloud IR", topics: 7 },
];
export const AVATAR_MIN_XP: Record<string, number> = {
  shield: 0, owl: 0, fox: 0, robot: 0, cat: 0, wolf: 300,
  dragon: 800, ninja: 1500, wizard: 2500, knight: 4000, phoenix: 6000, crown: 8500,
};
export const FRAME_MIN_XP: Record<string, number> = {
  none: 0, bronze: 300, silver: 1500, gold: 4000, rainbow: 6000, royal: 8500,
};
const XP_LEVELS_MIN = [0, 300, 800, 1500, 2500, 4000, 6000, 8500];
const XP_LEVEL_TITLES = ["SOC Rookie", "Log Reader", "Alert Hunter", "Threat Spotter", "Incident Handler", "SOC Analyst", "Senior Analyst", "SOC Master"];
function levelOf(xp: number) {
  let idx = 0;
  XP_LEVELS_MIN.forEach((min, i) => { if (xp >= min) idx = i; });
  return { level: idx + 1, title: XP_LEVEL_TITLES[idx] ?? "SOC Rookie" };
}
async function xpTotalOf(db: Db, userId: number): Promise<number> {
  const rows = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, userId));
  return rows.reduce((sum, r) => sum + r.xp, 0);
}
interface CertDef { certKey: string; kind: "week" | "level" | "final"; title: string; subtitle: string; eligible: boolean; score: number; progress: string }
async function certDefsFor(db: Db, userId: number): Promise<CertDef[]> {
  const progress = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  const done = new Set(progress.filter((r) => r.done === 1).map((r) => r.topicId));
  const boss = await db.select().from(schema.bossResults).where(eq(schema.bossResults.userId, userId));
  const bossByWeek = new Map(boss.map((b) => [b.week, b]));
  const weekPassed = (w: (typeof WEEK_INFO)[number]) => {
    const lessonsDone = Array.from({ length: w.topics }, (_, i) => `w${w.week}t${i + 1}`).every((id) => done.has(id));
    const b = bossByWeek.get(w.week);
    return lessonsDone && !!b?.passedAt && b.bestScore >= 16;
  };
  const defs: CertDef[] = WEEK_INFO.map((w) => {
    const lessonsDone = Array.from({ length: w.topics }, (_, i) => `w${w.week}t${i + 1}`).filter((id) => done.has(id)).length;
    const b = bossByWeek.get(w.week);
    return {
      certKey: `week-${w.week}`, kind: "week" as const,
      title: `Week ${w.week}: ${w.title}`, subtitle: `${w.level} level · Knowledge Check passed`,
      eligible: weekPassed(w), score: Math.round(((b?.bestScore ?? 0) / 20) * 100),
      progress: `${lessonsDone}/${w.topics} lessons · Knowledge Check best ${b?.bestScore ?? 0}/20 (need 16/20)`,
    };
  });
  for (const level of ["Foundation", "Core", "Advanced"]) {
    const weeks = WEEK_INFO.filter((w) => w.level === level);
    const passed = weeks.filter(weekPassed);
    defs.push({
      certKey: `level-${level.toLowerCase()}`, kind: "level",
      title: `${level} Level Certificate`, subtitle: `Weeks ${weeks[0]?.week}–${weeks[weeks.length - 1]?.week} complete`,
      eligible: passed.length === weeks.length,
      score: Math.round(weeks.reduce((s, w) => s + ((bossByWeek.get(w.week)?.bestScore ?? 0) / 20) * 100, 0) / weeks.length),
      progress: `${passed.length}/${weeks.length} weeks passed`,
    });
  }
  const allPassed = WEEK_INFO.filter(weekPassed);
  defs.push({
    certKey: "final", kind: "final",
    title: "SOC Analyst Course — Final Certificate", subtitle: "All 14 weeks · 99 lessons · Foundation to Advanced",
    eligible: allPassed.length === 14,
    score: Math.round(WEEK_INFO.reduce((s, w) => s + ((bossByWeek.get(w.week)?.bestScore ?? 0) / 20) * 100, 0) / 14),
    progress: `${allPassed.length}/14 weeks passed`,
  });
  return defs;
}
async function certIdFor(userId: number, certKey: string): Promise<string> {
  const hash = (await sha256Hex(`socshield-cert:${userId}:${certKey}`)).slice(0, 10).toUpperCase();
  const tag = certKey === "final" ? "FINAL" : certKey.replace("week-", "W").replace("level-", "LV-").toUpperCase();
  return `SSA-${tag}-${hash}`;
}
function istToday(): string {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
const certOut = z.object({
  certKey: z.string(), kind: z.string(), title: z.string(), subtitle: z.string(),
  eligible: z.boolean(), score: z.number(), progress: z.string(),
  certId: z.string().nullable(), issuedAt: z.string().nullable(),
});

/* ---------- SOC Mission game ---------- */
/* Order matters: missions unlock one by one. IDs must match client missions.tsx. */
export const SOC_MISSION_IDS = [
  "brute-force", "phishing", "ransomware", "malware-c2",
  "insider-theft", "suspicious-powershell", "cloud-iam", "web-sqli",
] as const;
export function missionGrade(score: number): "S" | "A" | "B" | "C" {
  return score >= 90 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : "C";
}
export const MISSION_XP_BY_GRADE: Record<string, number> = { S: 150, A: 120, B: 90, C: 60 };
const missionResultOut = z.object({
  missionId: z.string(), bestScore: z.number(), bestGrade: z.string(),
  attempts: z.number(), bestTimeSeconds: z.number().nullable(), completedAt: z.string(),
});


/* ---------- Hackathon Challenge (weekly, resets Monday IST) ---------- */
export function hackathonWeekKey(now = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const dow = (ist.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - dow));
  return monday.toISOString().slice(0, 10);
}
export function hackathonResetAt(now = new Date()): Date {
  const monday = hackathonWeekKey(now);
  // Next Monday 00:00 IST = Sunday 18:30 UTC.
  return new Date(new Date(`${monday}T00:00:00Z`).getTime() + 7 * 24 * 3600 * 1000 - 5.5 * 3600 * 1000);
}
export function hackathonGrade(score: number): "S" | "A" | "B" | "C" {
  return score >= 900 ? "S" : score >= 750 ? "A" : score >= 600 ? "B" : "C";
}
export const HACKATHON_XP_BY_GRADE: Record<string, number> = { S: 300, A: 240, B: 180, C: 120 };
const hackathonBoardOut = z.array(z.object({
  rank: z.number(), name: z.string(), avatarId: z.string(), avatarFrame: z.string(),
  score: z.number(), grade: z.string(), timeSeconds: z.number().nullable(), isMe: z.boolean(),
  isMaster: z.boolean(), role: roleSchema,
}));
async function hackathonBoard(db: Db, weekKey: string, myId: number) {
  const rows = await db.select().from(schema.hackathonResults).where(eq(schema.hackathonResults.weekKey, weekKey));
  const users = await db.select().from(schema.users);
  const byId = new Map(users.map((u) => [u.id, u]));
  const ranked = [...rows]
    .sort((a, b) => b.bestScore - a.bestScore || (a.bestTimeSeconds ?? 99999) - (b.bestTimeSeconds ?? 99999))
    .map((r, i) => ({
      rank: i + 1, name: byId.get(r.userId)?.name ?? "Learner",
      avatarId: byId.get(r.userId)?.avatarId ?? "shield",
      avatarFrame: byId.get(r.userId)?.avatarFrame ?? "none",
      score: r.bestScore, grade: r.bestGrade, timeSeconds: r.bestTimeSeconds,
      isMe: r.userId === myId, ...masterFields(byId.get(r.userId)?.email),
    }));
  return { ranked, board: ranked.slice(0, 20), myRank: ranked.find((r) => r.isMe)?.rank ?? 0, totalPlayers: rows.length };
}

/* ---------- Pro Hackathon (3-phase SOC loop, all-time best) ---------- */
export const PRO_HACKATHON_XP_BY_GRADE: Record<string, number> = { S: 500, A: 400, B: 300, C: 200 };
async function proHackathonBoard(db: Db, myId: number) {
  const rows = await db.select().from(schema.proHackathonResults);
  const users = await db.select().from(schema.users);
  const byId = new Map(users.map((u) => [u.id, u]));
  const ranked = [...rows]
    .sort((a, b) => b.bestScore - a.bestScore || (a.bestTimeSeconds ?? 999999) - (b.bestTimeSeconds ?? 999999))
    .map((r, i) => ({
      rank: i + 1, name: byId.get(r.userId)?.name ?? "Learner",
      avatarId: byId.get(r.userId)?.avatarId ?? "shield",
      avatarFrame: byId.get(r.userId)?.avatarFrame ?? "none",
      score: r.bestScore, grade: r.bestGrade, timeSeconds: r.bestTimeSeconds,
      isMe: r.userId === myId, ...masterFields(byId.get(r.userId)?.email),
    }));
  return { ranked, board: ranked.slice(0, 20), myRank: ranked.find((r) => r.isMe)?.rank ?? 0, totalPlayers: rows.length };
}

export const Actions = {
  register: defineAction({
    description: "Creates a new account with name, email, password and study pace (1, 2 or 3+ hours a day; default 3), logs the user in with their own empty progress, and returns a one-time recovery code to save for forgot-password resets.",
    request: z.object({ name: z.string().trim().min(2, "Write your name (at least 2 letters).").max(60), email: emailSchema, password: passwordSchema, pace: paceSchema.default(3) }),
    response: registerResponse,
    async handler(db: Db, args) {
      const existing = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      if (existing.length > 0) throw new Error("This email is already registered. Please login instead.");
      const recoveryCode = newRecoveryCode();
      const inserted = await db.insert(schema.users).values({
        name: args.name, email: args.email, passwordHash: await hashPassword(args.password),
        recoveryCodeHash: await hashPassword(normalizeRecoveryCode(recoveryCode)),
        recoveryCodeCreatedAt: new Date(), createdAt: new Date(), studyPaceHours: args.pace,
      }).returning().catch(() => { throw new Error("This email is already registered. Please login instead."); });
      const user = inserted[0];
      if (!user) throw new Error("Could not create your account. Try again.");
      await db.insert(schema.trackerSettings).values({ userId: user.id, dailyTargetMinutes: PACE_TARGET_MINUTES[args.pace], startDate: null })
        .onConflictDoUpdate({ target: schema.trackerSettings.userId, set: { dailyTargetMinutes: PACE_TARGET_MINUTES[args.pace] } });
      const token = await createSession(db, user.id);
      return { token, user: publicUser(user), recoveryCode };
    },
  }),

  resetPasswordWithRecoveryCode: defineAction({
    description: "Forgot password: resets the password using the account email plus its one-time recovery code, consumes that code, logs out all sessions, and returns a new recovery code to save.",
    request: z.object({ email: emailSchema, recoveryCode: recoveryCodeSchema, newPassword: passwordSchema }),
    response: z.object({ recoveryCode: z.string() }),
    async handler(db: Db, args) {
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
      return { recoveryCode };
    },
  }),

  requestEmailResetCode: defineAction({
    description: "Forgot password by email: sends a 6-digit reset code (15 minutes, one use) via Brevo if the email has an account. The reply is the same either way, so it never reveals whether an account exists. Max 3 codes per email per hour.",
    request: z.object({ email: emailSchema }),
    response: z.object({ ok: z.literal(true), message: z.string() }),
    async handler(db: Db, args) {
      if (!brevoConfig()) {
        throw new Error("Email reset is not set up yet. Use your recovery code below instead.");
      }
      const emailHash = await sha256Hex(args.email);
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recent = await db.select().from(schema.emailResetCodes)
        .where(and(eq(schema.emailResetCodes.emailHash, emailHash), gt(schema.emailResetCodes.createdAt, hourAgo)));
      if (recent.length >= 3) {
        throw new Error("Too many codes asked for this email. Wait 1 hour, or use your recovery code below.");
      }
      const userRows = await db.select().from(schema.users).where(eq(schema.users.email, args.email));
      const user = userRows[0];
      const code = newEmailCode();
      /* A row is written even for unknown emails (user_id null, nothing sent)
         so the hourly limit and the reply are identical either way. Only the
         salted hash of the code is stored. */
      const inserted = await db.insert(schema.emailResetCodes).values({
        userId: user?.id ?? null, emailHash,
        codeHash: await hashPassword(code),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        attempts: 0, usedAt: null, createdAt: new Date(),
      }).returning();
      if (user) {
        try {
          await sendResetEmail(args.email, code);
        } catch (err) {
          /* The email did not go out: kill this code so it cannot be used. */
          const row = inserted[0];
          if (row) await db.update(schema.emailResetCodes).set({ usedAt: new Date() }).where(eq(schema.emailResetCodes.id, row.id));
          throw err;
        }
      }
      return { ok: true as const, message: "If this email has an account, we sent a 6-digit code. Check your inbox (and spam folder)." };
    },
  }),

  resetPasswordWithEmailCode: defineAction({
    description: "Forgot password by email, step 2: checks the 6-digit code sent to the email (max 5 wrong tries, 15-minute expiry, one use), resets the password, logs out all sessions, and returns a new recovery code to save.",
    request: z.object({ email: emailSchema, code: z.string().trim().regex(/^\d{6}$/, "Type the 6-digit code from your email."), newPassword: passwordSchema }),
    response: z.object({ recoveryCode: z.string() }),
    async handler(db: Db, args) {
      const emailHash = await sha256Hex(args.email);
      const rows = await db.select().from(schema.emailResetCodes)
        .where(and(eq(schema.emailResetCodes.emailHash, emailHash), isNull(schema.emailResetCodes.usedAt)))
        .orderBy(desc(schema.emailResetCodes.id));
      const row = rows[0];
      const genericError = "Code is wrong or expired. Check the code, or ask for a new one.";
      if (!row || row.userId == null || row.expiresAt.getTime() < Date.now() || row.attempts >= 5) {
        if (row && (row.expiresAt.getTime() < Date.now() || row.attempts >= 5)) {
          await db.update(schema.emailResetCodes).set({ usedAt: new Date() }).where(eq(schema.emailResetCodes.id, row.id));
        }
        /* Burn hashing time so reply speed does not reveal account existence. */
        await hashPassword(args.code);
        throw new Error(genericError);
      }
      const ok = await verifyPassword(args.code, row.codeHash);
      if (!ok) {
        const attempts = row.attempts + 1;
        await db.update(schema.emailResetCodes)
          .set({ attempts, usedAt: attempts >= 5 ? new Date() : null })
          .where(eq(schema.emailResetCodes.id, row.id));
        throw new Error(attempts >= 5 ? "Too many wrong tries. This code is finished — ask for a new code." : genericError);
      }
      const userRows = await db.select().from(schema.users).where(eq(schema.users.id, row.userId));
      const user = userRows[0];
      if (!user) throw new Error(genericError);
      const recoveryCode = newRecoveryCode();
      await db.update(schema.users).set({
        passwordHash: await hashPassword(args.newPassword),
        recoveryCodeHash: await hashPassword(normalizeRecoveryCode(recoveryCode)),
        recoveryCodeCreatedAt: new Date(),
      }).where(eq(schema.users.id, user.id));
      /* Code is single-use; kill every other open code for this user too,
         and log out all sessions like the recovery-code reset does. */
      await db.update(schema.emailResetCodes).set({ usedAt: new Date() })
        .where(and(eq(schema.emailResetCodes.userId, user.id), isNull(schema.emailResetCodes.usedAt)));
      await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, user.id));
      await db.delete(schema.passwordResetAttempts).where(eq(schema.passwordResetAttempts.emailHash, emailHash));
      await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.emailHash, emailHash));
      return { recoveryCode };
    },
  }),

  regenerateRecoveryCode: defineAction({
    description: "Creates a new recovery code for the logged-in user after checking their password; the old code stops working and the new code is shown once.",
    request: z.object({ token: tokenSchema, currentPassword: z.string().min(1).max(128) }),
    response: z.object({ recoveryCode: z.string() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      if (!(await verifyPassword(args.currentPassword, user.passwordHash))) throw new Error("Your password is wrong. Check and try again.");
      const recoveryCode = newRecoveryCode();
      await db.update(schema.users).set({
        recoveryCodeHash: await hashPassword(normalizeRecoveryCode(recoveryCode)),
        recoveryCodeCreatedAt: new Date(),
      }).where(eq(schema.users.id, user.id));
      return { recoveryCode };
    },
  }),

  login: defineAction({
    description: "Logs in with email and password; repeated wrong tries are locked for 15 minutes.",
    request: z.object({ email: emailSchema, password: z.string().min(1).max(128) }),
    response: authResponse,
    async handler(db: Db, args) {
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
      return { token, user: publicUser(user) };
    },
  }),

  logout: defineAction({
    description: "Logs out by deleting the current session token on the server.",
    request: z.object({ token: tokenSchema }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      await db.delete(schema.authSessions).where(eq(schema.authSessions.tokenHash, await sha256Hex(args.token)));
      return { ok: true };
    },
  }),

  changePassword: defineAction({
    description: "Changes the logged-in user's password after checking the current password; other sessions are logged out.",
    request: z.object({ token: tokenSchema, currentPassword: z.string().min(1).max(128), newPassword: passwordSchema }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user, tokenHash } = await requireUser(db, args.token);
      if (!(await verifyPassword(args.currentPassword, user.passwordHash))) throw new Error("Your current password is wrong. Check and try again.");
      await db.update(schema.users).set({ passwordHash: await hashPassword(args.newPassword) }).where(eq(schema.users.id, user.id));
      await db.delete(schema.authSessions).where(and(eq(schema.authSessions.userId, user.id), ne(schema.authSessions.tokenHash, tokenHash)));
      return { ok: true };
    },
  }),

  deleteAccount: defineAction({
    description: "Permanently deletes the logged-in user's account and all of their progress after checking their password.",
    request: z.object({ token: tokenSchema, password: z.string().min(1).max(128) }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user } = await requireUser(db, args.token);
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
      await db.delete(schema.certificates).where(eq(schema.certificates.userId, uid));
      await db.delete(schema.dailyChallenges).where(eq(schema.dailyChallenges.userId, uid));
      await db.delete(schema.dailyChallengeState).where(eq(schema.dailyChallengeState.userId, uid));
      await db.delete(schema.missionResults).where(eq(schema.missionResults.userId, uid));
      await db.delete(schema.hackathonResults).where(eq(schema.hackathonResults.userId, uid));
      await db.delete(schema.proHackathonResults).where(eq(schema.proHackathonResults.userId, uid));
      await db.delete(schema.aiTutorUsage).where(eq(schema.aiTutorUsage.userId, uid));
      await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, uid));
      const emailHash = await sha256Hex(user.email);
      await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.emailHash, emailHash));
      await db.delete(schema.passwordResetAttempts).where(eq(schema.passwordResetAttempts.emailHash, emailHash));
      await db.delete(schema.emailResetCodes).where(eq(schema.emailResetCodes.emailHash, emailHash));
      await db.delete(schema.users).where(eq(schema.users.id, uid));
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
      missionResults: z.array(missionResultOut),
      hackathon: z.object({ weeksPlayed: z.number(), bestScore: z.number() }),
      proHackathon: z.object({ attempts: z.number(), bestScore: z.number() }),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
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
      const missionRows = await db.select().from(schema.missionResults).where(eq(schema.missionResults.userId, uid));
      const hackRows = await db.select().from(schema.hackathonResults).where(eq(schema.hackathonResults.userId, uid));
      const proRows = await db.select().from(schema.proHackathonResults).where(eq(schema.proHackathonResults.userId, uid));
      const seenRows = await db.select().from(schema.bossSeenQuestions).where(eq(schema.bossSeenQuestions.userId, uid)).orderBy(asc(schema.bossSeenQuestions.seenAt));
      return {
        user: publicUser(user),
        sessions: sessions.map((s) => ({ id: s.id, date: s.date, minutes: s.minutes, kind: s.kind, topic: s.topic, note: s.note })),
        doneTopicIds: progress.filter((p) => p.done === 1).map((p) => p.topicId),
        terminalDoneIds: terminalProgress.filter((p) => p.done === 1).map((p) => p.missionId),
        badges: badgeRows.map((b) => ({ badgeId: b.badgeId, earnedAt: b.earnedAt.toISOString() })),
        notes: notes.map((n) => ({ id: n.id, text: n.text, created_at: n.createdAt.toISOString() })),
        settings: { dailyTargetMinutes: PACE_TARGET_MINUTES[publicUser(user).pace], startDate: settings?.startDate ?? null },
        xpTotal: xpRows.reduce((sum, r) => sum + r.xp, 0),
        xpEvents: xpRows.map((r) => ({ eventKey: r.eventKey, kind: r.kind, xp: r.xp, backfilled: r.backfilled === 1, createdAt: r.createdAt.toISOString() })),
        bossResults: bossRows.map((r) => ({ week: r.week, bestScore: r.bestScore, lastScore: r.lastScore, attempts: r.attempts, passedAt: r.passedAt ? r.passedAt.toISOString() : null })),
        questCompletions: questRows.map((r) => ({ date: r.questDate, questId: r.questId, completedAt: r.completedAt.toISOString() })),
        bossSeen: seenRows.map((r) => ({ questionId: r.questionId, week: r.week, seenAt: r.seenAt.toISOString() })),
        topicDoneAt: progress.filter((p) => p.done === 1).map((p) => ({ topicId: p.topicId, updatedAt: p.updatedAt.toISOString() })),
        missionDoneAt: terminalProgress.filter((p) => p.done === 1).map((p) => ({ missionId: p.missionId, updatedAt: p.updatedAt.toISOString() })),
        missionResults: missionRows.map((r) => ({ missionId: r.missionId, bestScore: r.bestScore, bestGrade: r.bestGrade, attempts: r.attempts, bestTimeSeconds: r.bestTimeSeconds, completedAt: r.completedAt.toISOString() })),
        hackathon: { weeksPlayed: hackRows.length, bestScore: hackRows.reduce((m, r) => Math.max(m, r.bestScore), 0) },
        proHackathon: { attempts: proRows[0]?.attempts ?? 0, bestScore: proRows[0]?.bestScore ?? 0 },
      };
    },
  }),

  logSession: defineAction({
    description: "Logs one study session for the logged-in user.",
    request: z.object({ token: tokenSchema, date: dateSchema, minutes: z.number().int().min(1).max(720), kind: kindSchema, topic: z.string().trim().max(120).default(""), note: z.string().trim().max(500).default("") }),
    response: z.object({ id: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const [inserted] = await db.insert(schema.studySessions).values({ userId: user.id, date: args.date, minutes: args.minutes, kind: args.kind, topic: args.topic, note: args.note }).returning();
      if (!inserted) throw new Error("Could not log that session.");
      return { id: inserted.id };
    },
  }),

  deleteSession: defineAction({
    description: "Deletes one of the logged-in user's own study sessions by id.",
    request: z.object({ token: tokenSchema, id: z.number().int().positive() }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user } = await requireUser(db, args.token);
      await db.delete(schema.studySessions).where(and(eq(schema.studySessions.id, args.id), eq(schema.studySessions.userId, user.id)));
      return { ok: true };
    },
  }),

  setTopicDone: defineAction({
    description: "Marks one roadmap topic done or not done for the logged-in user.",
    request: z.object({ token: tokenSchema, topicId: z.string().trim().min(1).max(40), done: z.boolean() }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user } = await requireUser(db, args.token);
      await db.insert(schema.topicProgress).values({ userId: user.id, topicId: args.topicId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.topicProgress.userId, schema.topicProgress.topicId], set: { done: args.done ? 1 : 0, updatedAt: new Date() } });
      return { ok: true };
    },
  }),

  setMissionDone: defineAction({
    description: "Marks one terminal mission done or not done for the logged-in user.",
    request: z.object({ token: tokenSchema, missionId: z.string().trim().min(1).max(40), done: z.boolean() }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user } = await requireUser(db, args.token);
      await db.insert(schema.terminalProgress).values({ userId: user.id, missionId: args.missionId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.terminalProgress.userId, schema.terminalProgress.missionId], set: { done: args.done ? 1 : 0, updatedAt: new Date() } });
      return { ok: true };
    },
  }),

  awardBadges: defineAction({
    description: "Records badges as earned for the logged-in user; already-earned badges keep their date.",
    request: z.object({ token: tokenSchema, badgeIds: z.array(z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/)).min(1).max(60) }),
    response: z.object({ newlyAwarded: z.array(z.string()) }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const inserted = await db.insert(schema.earnedBadges).values(args.badgeIds.map((badgeId) => ({ userId: user.id, badgeId, earnedAt: new Date() }))).onConflictDoNothing().returning();
      return { newlyAwarded: inserted.map((r) => r.badgeId) };
    },
  }),

  addNote: defineAction({
    description: "Adds a study note for the logged-in user.",
    request: z.object({ token: tokenSchema, text: z.string().trim().min(1).max(1000) }),
    response: z.object({ id: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const [inserted] = await db.insert(schema.studyNotes).values({ userId: user.id, text: args.text }).returning();
      if (!inserted) throw new Error("Could not save that note.");
      return { id: inserted.id };
    },
  }),

  deleteNote: defineAction({
    description: "Deletes one of the logged-in user's own notes by id.",
    request: z.object({ token: tokenSchema, id: z.number().int().positive() }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user } = await requireUser(db, args.token);
      await db.delete(schema.studyNotes).where(and(eq(schema.studyNotes.id, args.id), eq(schema.studyNotes.userId, user.id)));
      return { ok: true };
    },
  }),

  updateSettings: defineAction({
    description: "Updates the logged-in user's daily target and plan start date.",
    request: z.object({ token: tokenSchema, dailyTargetMinutes: z.number().int().min(30).max(600), startDate: dateSchema.nullable() }),
    response: okResponse,
    async handler(db: Db, args): Promise<z.infer<typeof okResponse>> {
      const { user } = await requireUser(db, args.token);
      await db.insert(schema.trackerSettings).values({ userId: user.id, dailyTargetMinutes: args.dailyTargetMinutes, startDate: args.startDate })
        .onConflictDoUpdate({ target: schema.trackerSettings.userId, set: { dailyTargetMinutes: args.dailyTargetMinutes, startDate: args.startDate } });
      return { ok: true };
    },
  }),

  setStudyPace: defineAction({
    description: "Changes the logged-in user's study pace (1, 2 or 3+ hours a day) and syncs the daily target minutes to match.",
    request: z.object({ token: tokenSchema, pace: paceSchema }),
    response: z.object({ ok: z.literal(true), pace: paceSchema, dailyTargetMinutes: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      await db.update(schema.users).set({ studyPaceHours: args.pace }).where(eq(schema.users.id, user.id));
      const dailyTargetMinutes = PACE_TARGET_MINUTES[args.pace];
      await db.insert(schema.trackerSettings).values({ userId: user.id, dailyTargetMinutes, startDate: null })
        .onConflictDoUpdate({ target: schema.trackerSettings.userId, set: { dailyTargetMinutes } });
      return { ok: true as const, pace: args.pace, dailyTargetMinutes };
    },
  }),

  awardXp: defineAction({
    description: "Awards XP to the logged-in user once per unique event key; repeats pay nothing.",
    request: z.object({ token: tokenSchema, events: z.array(z.object({ eventKey: z.string().trim().min(3).max(80).regex(/^[a-z0-9:._-]+$/), kind: xpKindSchema, backfilled: z.boolean().default(false) })).min(1).max(200) }),
    response: z.object({ newlyAwarded: z.array(z.object({ eventKey: z.string(), kind: z.string(), xp: z.number() })), xpTotal: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const inserted = await db.insert(schema.xpEvents).values(args.events.map((e) => ({ userId: user.id, eventKey: e.eventKey, kind: e.kind, xp: XP_BY_KIND[e.kind] ?? 0, backfilled: e.backfilled ? 1 : 0, createdAt: new Date() }))).onConflictDoNothing().returning();
      const all = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id));
      return { newlyAwarded: inserted.map((r) => ({ eventKey: r.eventKey, kind: r.kind, xp: r.xp })), xpTotal: all.reduce((sum, r) => sum + r.xp, 0) };
    },
  }),

  recordBossResult: defineAction({
    description: "Records the logged-in user's boss-quiz attempt for a week and awards boss XP once on first pass (16/20 or more).",
    request: z.object({ token: tokenSchema, week: z.number().int().min(1).max(14), score: z.number().int().min(0).max(20) }),
    response: z.object({ passed: z.boolean(), firstPass: z.boolean(), bestScore: z.number(), attempts: z.number(), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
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
      return { passed, firstPass, bestScore, attempts, xpAwarded };
    },
  }),

  markBossQuestionsSeen: defineAction({
    description: "Records Knowledge Check questions the logged-in user attended, so their retries draw fresh questions.",
    request: z.object({ token: tokenSchema, week: z.number().int().min(1).max(14), questionIds: z.array(z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/)).min(1).max(20) }),
    response: z.object({ marked: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const now = new Date();
      for (const questionId of args.questionIds) {
        await db.insert(schema.bossSeenQuestions).values({ userId: user.id, questionId, week: args.week, seenAt: now })
          .onConflictDoUpdate({ target: [schema.bossSeenQuestions.userId, schema.bossSeenQuestions.questionId], set: { seenAt: now, week: args.week } });
      }
      return { marked: args.questionIds.length };
    },
  }),

  completeDailyQuest: defineAction({
    description: "Marks the logged-in user's daily quest complete once per date and awards the bonus XP once.",
    request: z.object({ token: tokenSchema, date: dateSchema, questId: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/) }),
    response: z.object({ completed: z.boolean(), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const insertedQuest = await db.insert(schema.dailyQuests).values({ userId: user.id, questDate: args.date, questId: args.questId, completedAt: new Date() }).onConflictDoNothing().returning();
      let xpAwarded = 0;
      if (insertedQuest.length > 0) {
        const inserted = await db.insert(schema.xpEvents).values({ userId: user.id, eventKey: `quest:${args.date}`, kind: "quest", xp: XP_BY_KIND.quest ?? 75, backfilled: 0, createdAt: new Date() }).onConflictDoNothing().returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      return { completed: insertedQuest.length > 0, xpAwarded };
    },
  }),
  getCertificates: defineAction({
    description: "Lists the logged-in user's certificates; eligible ones are issued once (idempotent) with a stable certificate ID.",
    request: z.object({ token: tokenSchema }),
    response: z.object({ name: z.string(), avatarId: z.string(), avatarFrame: z.string(), certificates: z.array(certOut) }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const defs = await certDefsFor(db, user.id);
      for (const def of defs) {
        if (!def.eligible) continue;
        await db.insert(schema.certificates).values({
          certId: await certIdFor(user.id, def.certKey), userId: user.id,
          certKey: def.certKey, title: def.title, score: def.score, issuedAt: new Date(),
        }).onConflictDoNothing();
      }
      const issued = await db.select().from(schema.certificates).where(eq(schema.certificates.userId, user.id));
      const byKey = new Map(issued.map((c) => [c.certKey, c]));
      return {
        name: user.name, avatarId: user.avatarId ?? "shield", avatarFrame: user.avatarFrame ?? "none",
        certificates: defs.map((d) => {
          const c = byKey.get(d.certKey);
          return { ...d, score: c?.score ?? d.score, certId: c?.certId ?? null, issuedAt: c ? c.issuedAt.toISOString() : null };
        }),
      };
    },
  }),

  verifyCertificate: defineAction({
    description: "Public certificate check by ID. Shows name, title, date and score only — never email or private data.",
    request: z.object({ certId: z.string().trim().min(6).max(60) }),
    response: z.object({
      valid: z.boolean(), name: z.string().nullable(), title: z.string().nullable(),
      score: z.number().nullable(), issuedAt: z.string().nullable(), certId: z.string(),
    }),
    async handler(db: Db, args) {
      const id = args.certId.trim().toUpperCase();
      const rows = await db.select().from(schema.certificates).where(eq(schema.certificates.certId, id));
      const cert = rows[0];
      if (!cert) return { valid: false, name: null, title: null, score: null, issuedAt: null, certId: id };
      const owners = await db.select().from(schema.users).where(eq(schema.users.id, cert.userId));
      return {
        valid: true, name: owners[0]?.name ?? "Learner", title: cert.title,
        score: cert.score, issuedAt: cert.issuedAt.toISOString(), certId: cert.certId,
      };
    },
  }),

  getLeaderboard: defineAction({
    description: "Top learners by all-time XP and this-week XP (Mon-Sun, India time), plus the logged-in user's own rank. Names only, no emails; the site owner's row carries the Master ID flag.",
    request: z.object({ token: tokenSchema }),
    response: z.object({
      allTime: z.array(z.object({ rank: z.number(), name: z.string(), avatarId: z.string(), avatarFrame: z.string(), xp: z.number(), level: z.number(), levelTitle: z.string(), badges: z.number(), lessons: z.number(), isMe: z.boolean(), isMaster: z.boolean(), role: roleSchema })),
      thisWeek: z.array(z.object({ rank: z.number(), name: z.string(), avatarId: z.string(), avatarFrame: z.string(), xp: z.number(), level: z.number(), levelTitle: z.string(), badges: z.number(), lessons: z.number(), isMe: z.boolean(), isMaster: z.boolean(), role: roleSchema })),
      myAllTimeRank: z.number(), myWeekRank: z.number(), myXp: z.number(), myWeekXp: z.number(), totalLearners: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const users = await db.select().from(schema.users);
      const xpRows = await db.select().from(schema.xpEvents);
      const badgeRows = await db.select().from(schema.earnedBadges);
      const topicRows = await db.select().from(schema.topicProgress);
      const istNow = new Date(Date.now() + 5.5 * 3600 * 1000);
      const dow = (istNow.getUTCDay() + 6) % 7;
      const mondayIst = new Date(Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() - dow));
      const weekStartUtc = new Date(mondayIst.getTime() - 5.5 * 3600 * 1000);
      const stats = users.map((u) => {
        const mine = xpRows.filter((r) => r.userId === u.id);
        const xp = mine.reduce((s, r) => s + r.xp, 0);
        const weekXp = mine.filter((r) => r.createdAt >= weekStartUtc).reduce((s, r) => s + r.xp, 0);
        const lv = levelOf(xp);
        return {
          userId: u.id, name: u.name, avatarId: u.avatarId ?? "shield", avatarFrame: u.avatarFrame ?? "none",
          xp, weekXp, level: lv.level, levelTitle: lv.title,
          badges: badgeRows.filter((b) => b.userId === u.id).length,
          lessons: topicRows.filter((t) => t.userId === u.id && t.done === 1).length,
          isMe: u.id === user.id, ...masterFields(u.email),
        };
      });
      const rankList = (key: "xp" | "weekXp") =>
        [...stats].sort((a, b) => b[key] - a[key] || b.xp - a.xp || a.name.localeCompare(b.name))
          .map((s, i) => ({ ...s, rank: i + 1 }));
      const allRanked = rankList("xp");
      const weekRanked = rankList("weekXp");
      const strip = (rows: typeof allRanked) => rows.slice(0, 20).map(({ userId: _u, weekXp: _w, ...rest }) => rest);
      const stripWeek = (rows: typeof weekRanked) => rows.slice(0, 20).map(({ userId: _u, weekXp, xp: _x, ...rest }) => ({ ...rest, xp: weekXp }));
      const me = stats.find((s) => s.isMe);
      return {
        allTime: strip(allRanked), thisWeek: stripWeek(weekRanked),
        myAllTimeRank: allRanked.find((r) => r.isMe)?.rank ?? 0,
        myWeekRank: weekRanked.find((r) => r.isMe)?.rank ?? 0,
        myXp: me?.xp ?? 0, myWeekXp: me?.weekXp ?? 0, totalLearners: users.length,
      };
    },
  }),

  setAvatar: defineAction({
    description: "Saves the logged-in user's avatar and frame; locked items need enough XP.",
    request: z.object({ token: tokenSchema, avatarId: z.string().trim().min(1).max(30), avatarFrame: z.string().trim().min(1).max(30) }),
    response: z.object({ ok: z.literal(true), avatarId: z.string(), avatarFrame: z.string() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const avatarMin = AVATAR_MIN_XP[args.avatarId];
      const frameMin = FRAME_MIN_XP[args.avatarFrame];
      if (avatarMin === undefined || frameMin === undefined) throw new Error("That avatar does not exist. Pick another one.");
      const xp = await xpTotalOf(db, user.id);
      if (xp < avatarMin) throw new Error(`This avatar is locked. You need ${avatarMin} XP. You have ${xp} XP.`);
      if (xp < frameMin) throw new Error(`This frame is locked. You need ${frameMin} XP. You have ${xp} XP.`);
      await db.update(schema.users).set({ avatarId: args.avatarId, avatarFrame: args.avatarFrame }).where(eq(schema.users.id, user.id));
      return { ok: true as const, avatarId: args.avatarId, avatarFrame: args.avatarFrame };
    },
  }),

  getDailyChallenge: defineAction({
    description: "Today's daily challenge status for the logged-in user: done or not, score, streak and freezes.",
    request: z.object({ token: tokenSchema }),
    response: z.object({
      date: z.string(), done: z.boolean(), correct: z.number().nullable(), xpAwarded: z.number(),
      streak: z.number(), freezes: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const date = istToday();
      const rows = await db.select().from(schema.dailyChallenges)
        .where(and(eq(schema.dailyChallenges.userId, user.id), eq(schema.dailyChallenges.challengeDate, date)));
      const stateRows = await db.select().from(schema.dailyChallengeState).where(eq(schema.dailyChallengeState.userId, user.id));
      const st = stateRows[0];
      return {
        date, done: rows.length > 0, correct: rows[0]?.correct ?? null,
        xpAwarded: rows[0]?.xpAwarded ?? 0, streak: st?.streak ?? 0, freezes: st?.freezes ?? 1,
      };
    },
  }),

  submitDailyChallenge: defineAction({
    description: "Submits today's 5-question daily challenge once per day; awards +10 XP per correct answer and +25 bonus for 5/5, once.",
    request: z.object({ token: tokenSchema, date: dateSchema, correct: z.number().int().min(0).max(5) }),
    response: z.object({
      correct: z.number(), xpAwarded: z.number(), streak: z.number(), freezes: z.number(),
      freezeUsed: z.boolean(), freezeEarned: z.boolean(), alreadyDone: z.boolean(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      if (args.date !== istToday()) throw new Error("This challenge is for today only. Refresh the page.");
      const existing = await db.select().from(schema.dailyChallenges)
        .where(and(eq(schema.dailyChallenges.userId, user.id), eq(schema.dailyChallenges.challengeDate, args.date)));
      const stateRows = await db.select().from(schema.dailyChallengeState).where(eq(schema.dailyChallengeState.userId, user.id));
      const st = stateRows[0];
      if (existing[0]) {
        return { correct: existing[0].correct, xpAwarded: 0, streak: st?.streak ?? 0, freezes: st?.freezes ?? 1, freezeUsed: false, freezeEarned: false, alreadyDone: true };
      }
      const xp = args.correct * 10 + (args.correct === 5 ? 25 : 0);
      const inserted = await db.insert(schema.dailyChallenges).values({
        userId: user.id, challengeDate: args.date, correct: args.correct, total: 5, xpAwarded: xp, completedAt: new Date(),
      }).onConflictDoNothing().returning();
      if (inserted.length === 0) {
        return { correct: args.correct, xpAwarded: 0, streak: st?.streak ?? 0, freezes: st?.freezes ?? 1, freezeUsed: false, freezeEarned: false, alreadyDone: true };
      }
      let xpAwarded = 0;
      if (xp > 0) {
        const xpRows = await db.insert(schema.xpEvents).values({
          userId: user.id, eventKey: `daily:${args.date}`, kind: "daily-challenge", xp, backfilled: 0, createdAt: new Date(),
        }).onConflictDoNothing().returning();
        xpAwarded = xpRows[0]?.xp ?? 0;
      }
      let streak = 1;
      let freezes = st?.freezes ?? 1;
      let freezeUsed = false;
      if (st?.lastDate === addDays(args.date, -1)) streak = (st.streak ?? 0) + 1;
      else if (st?.lastDate === addDays(args.date, -2) && freezes > 0 && (st.streak ?? 0) > 0) {
        streak = (st.streak ?? 0) + 1; freezes -= 1; freezeUsed = true;
      }
      let freezeEarned = false;
      if (streak % 7 === 0 && freezes < 3) { freezes += 1; freezeEarned = true; }
      await db.insert(schema.dailyChallengeState).values({
        userId: user.id, streak, freezes, lastDate: args.date, updatedAt: new Date(),
      }).onConflictDoUpdate({ target: schema.dailyChallengeState.userId, set: { streak, freezes, lastDate: args.date, updatedAt: new Date() } });
      return { correct: args.correct, xpAwarded, streak, freezes, freezeUsed, freezeEarned, alreadyDone: false };
    },
  }),
  getMissions: defineAction({
    description: "SOC Mission game progress for the logged-in user: completed missions with best score/grade, how many are done, and which mission is unlocked next (missions unlock one by one).",
    request: z.object({ token: tokenSchema }),
    response: z.object({
      results: z.array(missionResultOut), completedCount: z.number(), total: z.number(),
      unlockedIds: z.array(z.string()),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const rows = await db.select().from(schema.missionResults).where(eq(schema.missionResults.userId, user.id));
      const done = new Set(rows.map((r) => r.missionId));
      const unlockedIds = SOC_MISSION_IDS.filter((_id, i) => i === 0 || done.has(SOC_MISSION_IDS[i - 1] ?? ""));
      return {
        results: rows.map((r) => ({ missionId: r.missionId, bestScore: r.bestScore, bestGrade: r.bestGrade, attempts: r.attempts, bestTimeSeconds: r.bestTimeSeconds, completedAt: r.completedAt.toISOString() })),
        completedCount: rows.length, total: SOC_MISSION_IDS.length, unlockedIds: [...unlockedIds],
      };
    },
  }),

  submitMission: defineAction({
    description: "Finishes one SOC Mission: saves best score/grade/time and attempts, enforces one-by-one unlocking, and awards XP once on first completion (by grade, capped). Replays improve the best score but pay no extra XP.",
    request: z.object({
      token: tokenSchema,
      missionId: z.enum(SOC_MISSION_IDS, { error: "That mission does not exist." }),
      score: z.number().int().min(0).max(100),
      timeSeconds: z.number().int().min(0).max(3600),
    }),
    response: z.object({
      missionId: z.string(), score: z.number(), grade: z.string(), bestScore: z.number(),
      bestGrade: z.string(), attempts: z.number(), firstCompletion: z.boolean(),
      xpAwarded: z.number(), completedCount: z.number(), unlockedIds: z.array(z.string()),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const idx = SOC_MISSION_IDS.indexOf(args.missionId);
      const rows = await db.select().from(schema.missionResults).where(eq(schema.missionResults.userId, user.id));
      const done = new Set(rows.map((r) => r.missionId));
      if (idx > 0 && !done.has(SOC_MISSION_IDS[idx - 1] ?? "")) {
        throw new Error("This mission is locked. Finish the mission before it first.");
      }
      const existing = rows.find((r) => r.missionId === args.missionId);
      const grade = missionGrade(args.score);
      const bestScore = Math.max(existing?.bestScore ?? 0, args.score);
      const bestGrade = missionGrade(bestScore);
      const attempts = (existing?.attempts ?? 0) + 1;
      const bestTimeSeconds = existing?.bestTimeSeconds == null
        ? args.timeSeconds : Math.min(existing.bestTimeSeconds, args.timeSeconds);
      const now = new Date();
      await db.insert(schema.missionResults).values({
        userId: user.id, missionId: args.missionId, bestScore, bestGrade, attempts,
        bestTimeSeconds, completedAt: existing?.completedAt ?? now, updatedAt: now,
      }).onConflictDoUpdate({
        target: [schema.missionResults.userId, schema.missionResults.missionId],
        set: { bestScore, bestGrade, attempts, bestTimeSeconds, updatedAt: now },
      });
      let xpAwarded = 0;
      if (!existing) {
        const xp = Math.min(MISSION_XP_BY_GRADE[grade] ?? 60, 150);
        const inserted = await db.insert(schema.xpEvents).values({
          userId: user.id, eventKey: `soc-mission:${args.missionId}`, kind: "soc-mission",
          xp, backfilled: 0, createdAt: now,
        }).onConflictDoNothing().returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      const after = new Set([...done, args.missionId]);
      return {
        missionId: args.missionId, score: args.score, grade, bestScore, bestGrade, attempts,
        firstCompletion: !existing, xpAwarded, completedCount: after.size,
        unlockedIds: SOC_MISSION_IDS.filter((_id, i) => i === 0 || after.has(SOC_MISSION_IDS[i - 1] ?? "")),
      };
    },
  }),
  getHackathon: defineAction({
    description: "This week's Hackathon Challenge (resets Monday, India time): your best score, countdown reset time, and the weekly leaderboard (names only).",
    request: z.object({ token: tokenSchema }),
    response: z.object({
      weekKey: z.string(), resetAt: z.string(),
      myBest: z.object({ score: z.number(), grade: z.string(), attempts: z.number(), timeSeconds: z.number().nullable() }).nullable(),
      leaderboard: hackathonBoardOut, myRank: z.number(), totalPlayers: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const weekKey = hackathonWeekKey();
      const mine = await db.select().from(schema.hackathonResults)
        .where(and(eq(schema.hackathonResults.userId, user.id), eq(schema.hackathonResults.weekKey, weekKey)));
      const { board, myRank, totalPlayers } = await hackathonBoard(db, weekKey, user.id);
      const m = mine[0];
      return {
        weekKey, resetAt: hackathonResetAt().toISOString(),
        myBest: m ? { score: m.bestScore, grade: m.bestGrade, attempts: m.attempts, timeSeconds: m.bestTimeSeconds } : null,
        leaderboard: board, myRank, totalPlayers,
      };
    },
  }),

  submitHackathon: defineAction({
    description: "Finishes a Hackathon Challenge run (score out of 1000): saves this week's best score/grade/time, awards XP once per week by grade, and returns your weekly rank. Replays can improve score/rank but pay no extra XP that week.",
    request: z.object({
      token: tokenSchema,
      score: z.number().int().min(0).max(1000),
      timeSeconds: z.number().int().min(0).max(7200),
    }),
    response: z.object({
      weekKey: z.string(), resetAt: z.string(), score: z.number(), grade: z.string(),
      bestScore: z.number(), bestGrade: z.string(), attempts: z.number(),
      firstThisWeek: z.boolean(), xpAwarded: z.number(),
      leaderboard: hackathonBoardOut, myRank: z.number(), totalPlayers: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const weekKey = hackathonWeekKey();
      const existingRows = await db.select().from(schema.hackathonResults)
        .where(and(eq(schema.hackathonResults.userId, user.id), eq(schema.hackathonResults.weekKey, weekKey)));
      const existing = existingRows[0];
      const grade = hackathonGrade(args.score);
      const bestScore = Math.max(existing?.bestScore ?? 0, args.score);
      const bestGrade = hackathonGrade(bestScore);
      const attempts = (existing?.attempts ?? 0) + 1;
      const bestTimeSeconds = existing?.bestTimeSeconds == null
        ? args.timeSeconds : Math.min(existing.bestTimeSeconds, args.timeSeconds);
      const now = new Date();
      await db.insert(schema.hackathonResults).values({
        userId: user.id, weekKey, bestScore, bestGrade, attempts, bestTimeSeconds,
        completedAt: existing?.completedAt ?? now, updatedAt: now,
      }).onConflictDoUpdate({
        target: [schema.hackathonResults.userId, schema.hackathonResults.weekKey],
        set: { bestScore, bestGrade, attempts, bestTimeSeconds, updatedAt: now },
      });
      let xpAwarded = 0;
      if (!existing) {
        const xp = Math.min(HACKATHON_XP_BY_GRADE[grade] ?? 120, 300);
        const inserted = await db.insert(schema.xpEvents).values({
          userId: user.id, eventKey: `hackathon:${weekKey}`, kind: "hackathon",
          xp, backfilled: 0, createdAt: now,
        }).onConflictDoNothing().returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      const { board, myRank, totalPlayers } = await hackathonBoard(db, weekKey, user.id);
      return {
        weekKey, resetAt: hackathonResetAt().toISOString(), score: args.score, grade,
        bestScore, bestGrade, attempts, firstThisWeek: !existing, xpAwarded,
        leaderboard: board, myRank, totalPlayers,
      };
    },
  }),

  getProHackathon: defineAction({
    description: "Pro Hackathon (3-phase SOC loop): your all-time best score/grade/time/attempts and the all-time leaderboard (names/avatars only).",
    request: z.object({ token: tokenSchema }),
    response: z.object({
      myBest: z.object({ score: z.number(), grade: z.string(), attempts: z.number(), timeSeconds: z.number().nullable() }).nullable(),
      leaderboard: hackathonBoardOut, myRank: z.number(), totalPlayers: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const mine = await db.select().from(schema.proHackathonResults)
        .where(eq(schema.proHackathonResults.userId, user.id));
      const { board, myRank, totalPlayers } = await proHackathonBoard(db, user.id);
      const m = mine[0];
      return {
        myBest: m ? { score: m.bestScore, grade: m.bestGrade, attempts: m.attempts, timeSeconds: m.bestTimeSeconds } : null,
        leaderboard: board, myRank, totalPlayers,
      };
    },
  }),

  submitProHackathon: defineAction({
    description: "Finishes a Pro Hackathon run (score out of 1000): saves all-time best score/grade/time, awards XP once on first completion by grade, returns rank. Replays improve best/rank, pay no extra XP.",
    request: z.object({
      token: tokenSchema,
      score: z.number().int().min(0).max(1000),
      timeSeconds: z.number().int().min(0).max(28800),
      durationMinutes: z.union([z.literal(45), z.literal(120), z.literal(240)]),
    }),
    response: z.object({
      score: z.number(), grade: z.string(), bestScore: z.number(), bestGrade: z.string(),
      attempts: z.number(), firstCompletion: z.boolean(), xpAwarded: z.number(),
      leaderboard: hackathonBoardOut, myRank: z.number(), totalPlayers: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const existingRows = await db.select().from(schema.proHackathonResults)
        .where(eq(schema.proHackathonResults.userId, user.id));
      const existing = existingRows[0];
      const grade = hackathonGrade(args.score);
      const bestScore = Math.max(existing?.bestScore ?? 0, args.score);
      const bestGrade = hackathonGrade(bestScore);
      const attempts = (existing?.attempts ?? 0) + 1;
      const bestTimeSeconds = existing?.bestTimeSeconds == null
        ? args.timeSeconds : Math.min(existing.bestTimeSeconds, args.timeSeconds);
      const now = new Date();
      await db.insert(schema.proHackathonResults).values({
        userId: user.id, bestScore, bestGrade, attempts, bestTimeSeconds,
        completedAt: existing?.completedAt ?? now, updatedAt: now,
      }).onConflictDoUpdate({
        target: schema.proHackathonResults.userId,
        set: { bestScore, bestGrade, attempts, bestTimeSeconds, updatedAt: now },
      });
      let xpAwarded = 0;
      if (!existing) {
        const xp = Math.min(PRO_HACKATHON_XP_BY_GRADE[grade] ?? 200, 500);
        const inserted = await db.insert(schema.xpEvents).values({
          userId: user.id, eventKey: "pro-hackathon:first", kind: "pro-hackathon",
          xp, backfilled: 0, createdAt: now,
        }).onConflictDoNothing().returning();
        xpAwarded = inserted[0]?.xp ?? 0;
      }
      const { board, myRank, totalPlayers } = await proHackathonBoard(db, user.id);
      return {
        score: args.score, grade, bestScore, bestGrade, attempts,
        firstCompletion: !existing, xpAwarded, leaderboard: board, myRank, totalPlayers,
      };
    },
  }),
  askTutor: defineAction({
    description: "AI Tutor chatbot: answers SOC/cyber doubts in very simple English. Uses Google Gemini when GEMINI_API_KEY is set on the server; otherwise (or if the API fails) answers from a built-in offline knowledge base. Login required, max 30 questions per user per day (IST), question max 500 characters. Questions/answers are not stored.",
    request: z.object({
      token: tokenSchema,
      question: z.string().trim().min(2, "Write your question first.").max(500, "Question is too long. Keep it under 500 characters."),
      history: z.array(z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().trim().min(1).max(1000),
      })).max(10).default([]),
    }),
    response: z.object({
      answer: z.string(), mode: z.enum(["ai", "offline"]),
      remainingToday: z.number(), dailyLimit: z.number(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const today = istToday();
      // Atomic daily counter: insert 1, or increment only while under the
      // limit. No row back = limit already reached.
      const counted = await db.insert(schema.aiTutorUsage).values({
        userId: user.id, usageDate: today, count: 1, updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: [schema.aiTutorUsage.userId, schema.aiTutorUsage.usageDate],
        set: { count: sql`${schema.aiTutorUsage.count} + 1`, updatedAt: new Date() },
        where: sql`${schema.aiTutorUsage.count} < ${TUTOR_DAILY_LIMIT}`,
      }).returning();
      const used = counted[0]?.count;
      if (used == null) {
        throw new Error(`You used all ${TUTOR_DAILY_LIMIT} tutor questions for today. Come back tomorrow, or revise today's lesson in the Course tab.`);
      }
      let answer: string;
      let mode: "ai" | "offline";
      try {
        answer = await askGemini(args.question, args.history);
        mode = "ai";
      } catch {
        // No key, API down, timeout, blocked reply: offline tutor answers.
        answer = offlineTutorAnswer(args.question);
        mode = "offline";
      }
      return { answer, mode, remainingToday: Math.max(0, TUTOR_DAILY_LIMIT - used), dailyLimit: TUTOR_DAILY_LIMIT };
    },
  }),
};

export type ActionName = keyof typeof Actions;
