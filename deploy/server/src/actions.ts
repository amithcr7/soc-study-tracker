import { createHash, randomBytes } from "node:crypto";
import { and, asc, desc, eq, gt, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "./db";
import * as schema from "./schema";
import { askGemini, offlineTutorAnswer, TUTOR_DAILY_LIMIT } from "./tutor";
/* Shared pure data/logic: the server grades answers against the same banks
   the client displays, instead of trusting client-reported scores. */
import { ALL_TOPICS, WEEKS } from "../../client/src/curriculum";
import { questionBank } from "../../client/src/boss-bank";
import { MISSIONS } from "../../client/src/missions-data";
import { buildRun } from "../../client/src/hackathon-data";
import { PRO_CHALLENGES, PRO_CHECK_POINTS, PRO_MAX, PRO_SPEED_MAX, proChallengeFactor, runChecks } from "../../client/src/pro-data";
import { dailyQuestions } from "../../client/src/daily-data";
import { computeBadges } from "../../client/src/badge-logic";
import { questForDate, questProgress } from "../../client/src/quests";
import { FLASHCARDS, MATCH_PAIRS, PRACTICE_QUIZ, TRIAGE } from "../../client/src/practice-data";
import { BB_ALL_LESSONS, BB_LABS, BB_WEEKS, BB_WEEK_OFFSET, bbEarnedBadgeIds, bbQuestionBank } from "../../client/src/bugbounty-data";
import { BB_ADV_LABS, BB_ADV_MODULES } from "../../client/src/bugbounty-advanced-data";
import { BB_ADV_EXTRA_LESSONS } from "../../client/src/bugbounty-advanced-lessons";
import { PS_LESSONS, PS_LESSON_IDS, PS_TOTAL, psUnlocked } from "../../client/src/presecurity-data";
import { FLAG_TASKS, HINT2_COST, SIM_ALERTS } from "../../client/src/top5-data";
import { CS101_LESSONS, CS101_LESSON_IDS, CS101_TOTAL, cs101Unlocked } from "../../client/src/cs101-data";
import { CAREER_LESSON_MAP, CAREER_PATHS } from "../../client/src/career-data";
import { JR_PENTESTER_BADGE } from "../../client/src/jr-pentester-data";
import { FLAG_HASHES, FLAG_HINT2, SIM_ANSWERS } from "./top5-secrets";
import { ADV_ALL_LESSONS, ADV_LESSON_XP, ADV_MODULE_BADGES, ADV_MODULE_LESSONS, ADV_MODULE_XP, ADV_TOTAL_BUILT, advLessonUnlocked, advModuleOfLesson } from "../../client/src/advanced-level-data";
import { BOUND_GROUPS, BOUND_GROUP_OF } from "../../client/src/related-data";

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
/* Fixed-format hash used only to equalize login timing for unknown emails. */
const DUMMY_PASSWORD_HASH = `pbkdf2$600000$${"00".repeat(16)}$${"00".repeat(32)}`;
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
   checks an email itself. Master ID open access (Amith 2026-12-31: "for
   master id dont [lock] any course"): the Master ID account bypasses
   course sequential locking only (lessons, labs, Knowledge Checks,
   missions). Normal students keep sequential locking, server-enforced.
   XP/progress/certificates stay server-graded, XP once. No other
   authorization changes; ADMIN_EMAILS never leaves the server. */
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
        sender: { name: "Cyber Sec Academy", email: cfg.senderEmail },
        to: [{ email: toEmail }],
        subject: "Your Cyber Sec Academy password reset code",
        textContent:
          `Hello,\n\nYour Cyber Sec Academy password reset code is: ${code}\n\n` +
          "Type this code on the Forgot password page to make a new password. " +
          "The code works for 15 minutes and only one time.\n\n" +
          "If you did not ask for this code, ignore this email. Your password stays the same.\n\n— Cyber Sec Academy",
        htmlContent:
          `<p>Hello,</p><p>Your Cyber Sec Academy password reset code is:</p>` +
          `<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>` +
          `<p>Type this code on the Forgot password page to make a new password. ` +
          `The code works for 15 minutes and only one time.</p>` +
          `<p>If you did not ask for this code, ignore this email. Your password stays the same.</p>` +
          `<p>— Cyber Sec Academy</p>`,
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

/* ---------- server-side grading helpers ----------
   Scores, XP and badges are derived here from answers/progress stored on
   the server. Client-reported scores are never trusted. */
const VALID_TOPIC_IDS = new Set(ALL_TOPICS.map((t) => t.id));
const TOPIC_WEEK = new Map(ALL_TOPICS.map((t) => [t.id, Number(t.id.match(/^w(\d+)t/)?.[1] ?? 0)]));
/* Terminal missions: the command (or typed answer) that proves completion.
   Patterns mirror the client mission checks in terminals.tsx. */
const TERMINAL_MISSION_PROOF: Record<string, { cmd?: RegExp; answer?: string }> = {
  "linux-1": { cmd: /^pwd\b/ },
  "linux-2": { cmd: /^ls\b.*\/var\/log/ },
  "linux-3": { cmd: /grep.*failed/i },
  "linux-4": { answer: "185.220.14.9" },
  "linux-5": { cmd: /grep.*failed.*(-c|wc)/i },
  "linux-6": { cmd: /^ps\b/ },
  "linux-7": { cmd: /^(ss|netstat)\b/ },
  "linux-8": { cmd: /^chmod\b.*(\+x|7\d\d).*check_logs/ },
  "windows-1": { cmd: /get-localuser/ },
  "windows-2": { cmd: /(get-winevent|get-eventlog).*4625/ },
  "windows-3": { cmd: /(get-winevent|get-eventlog).*4624/ },
  "windows-4": { cmd: /get-localgroupmember/ },
  "windows-5": { cmd: /get-process/ },
  "windows-6": { cmd: /netstat|get-nettcpconnection/ },
  "windows-7": { cmd: /^ipconfig\b/ },
  "windows-8": { cmd: /(get-winevent|get-eventlog).*4720/ },
  "siem-1": { cmd: /eventcode\s*=\s*4625/ },
  "siem-2": { cmd: /stats\s+count\s+by\s+user/ },
  "siem-3": { cmd: /where\s+eventid\s*==\s*4625/ },
  "siem-4": { cmd: /summarize\s+count\(\)\s+by\s+account/ },
  "siem-5": { answer: "185.220.14.9" },
  "siem-6": { cmd: /src_ip=185\.220\.14\.9/ },
  "siem-7": { cmd: /project.*4624|4624.*project/ },
  "siem-8": { cmd: /where\s+count\s*>/ },
};
const VALID_TERMINAL_IDS = new Set(Object.keys(TERMINAL_MISSION_PROOF));
const PRACTICE_DECKS = new Set(Object.keys(FLASHCARDS).map((d) => d.toLowerCase().replace(/[^a-z]+/g, "-")));

function istDateKeyOf(date: Date): string {
  return new Date(date.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
async function awardXpOnce(db: Db, userId: number, eventKey: string, kind: string, xp: number, backfilled = false): Promise<number> {
  if (xp <= 0) return 0;
  const inserted = await db.insert(schema.xpEvents).values({
    userId, eventKey, kind, xp, backfilled: backfilled ? 1 : 0, createdAt: new Date(),
  }).onConflictDoNothing().returning();
  return inserted[0]?.xp ?? 0;
}
/* ---------- bound equivalent lessons (Amith: "if anything is similar
   bind it" + "has i have already completed") ----------
   Truly equivalent starter lessons (BOUND_GROUPS) share completion:
   completing one marks its equivalents done in their courses, XP is
   paid once total for the group, and syncBoundCompletions binds
   existing progress retroactively on load. Related-but-deeper lessons
   are links only and never share completion. */
async function markLessonDone(db: Db, userId: number, lessonId: string): Promise<void> {
  await db.insert(schema.topicProgress).values({ userId, topicId: lessonId, done: 1, updatedAt: new Date() })
    .onConflictDoUpdate({ target: [schema.topicProgress.userId, schema.topicProgress.topicId], set: { done: 1, updatedAt: new Date() } });
}
async function markBoundComplete(db: Db, userId: number, lessonId: string): Promise<string[]> {
  const group = BOUND_GROUP_OF.get(lessonId);
  if (!group) return [];
  const added: string[] = [];
  for (const id of group.lessonIds) {
    if (id === lessonId) continue;
    await markLessonDone(db, userId, id);
    added.push(id);
  }
  return added;
}
/** Retroactive binding: any completed lesson binds its equivalents. */
export async function syncBoundCompletions(db: Db, userId: number): Promise<number> {
  const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  const done = new Set(rows.filter((r) => r.done === 1).map((r) => r.topicId));
  let added = 0;
  for (const group of BOUND_GROUPS) {
    if (!group.lessonIds.some((id) => done.has(id))) continue;
    for (const id of group.lessonIds) {
      if (!done.has(id)) { await markLessonDone(db, userId, id); done.add(id); added += 1; }
    }
  }
  return added;
}
/** Lesson XP, paid once total for a bound group (no duplicate farming). */
async function awardLessonXp(db: Db, userId: number, lessonId: string, xp: number): Promise<number> {
  const group = BOUND_GROUP_OF.get(lessonId);
  if (group) {
    const rows = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, userId));
    const paidKeys = new Set(rows.map((r) => r.eventKey));
    if (group.lessonIds.some((id) => paidKeys.has(`lesson:${id}`))) return 0;
  }
  return awardXpOnce(db, userId, `lesson:${lessonId}`, "lesson", xp);
}
/** Grade retry-style picks: each step lists option indices tried in order;
    the last must be correct, earlier ones wrong and distinct. */
function gradePicks(correct: number[], picks: number[][], points: [number, number, number]): number | null {
  if (picks.length !== correct.length) return null;
  let score = 0;
  for (let i = 0; i < correct.length; i++) {
    const step = picks[i] ?? [];
    if (step.length === 0 || step.length > 6) return null;
    if (new Set(step).size !== step.length) return null;
    if (step[step.length - 1] !== correct[i]) return null;
    if (step.slice(0, -1).some((p) => p === correct[i])) return null;
    const wrongs = step.length - 1;
    score += wrongs === 0 ? points[0] : wrongs === 1 ? points[1] : points[2];
  }
  return score;
}
async function doneTopicIdsOf(db: Db, userId: number): Promise<Set<string>> {
  const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  return new Set(rows.filter((r) => r.done === 1 && VALID_TOPIC_IDS.has(r.topicId)).map((r) => r.topicId));
}
async function bossPassedWeeksOf(db: Db, userId: number): Promise<Set<number>> {
  const rows = await db.select().from(schema.bossResults).where(eq(schema.bossResults.userId, userId));
  return new Set(rows.filter((r) => r.passedAt && r.bestScore >= 16).map((r) => r.week));
}
/** Sequential locking, server-side: week 1 open; week N opens when week N-1
    lessons are all done AND its Knowledge Check passed. Grandfather rule:
    a week the learner already has progress in stays open (pre-locking data). */
function weekUnlocked(week: number, done: Set<string>, bossPassed: Set<number>): boolean {
  if (week <= 1) return true;
  const prev = WEEKS.find((w) => w.week === week - 1);
  if (prev && prev.topics.every((t) => done.has(t.id)) && bossPassed.has(week - 1)) return true;
  const thisWeek = WEEKS.find((w) => w.week === week);
  return !!thisWeek && thisWeek.topics.some((t) => done.has(t.id));
}
/* ---------- Bug Bounty branch (Branch 2) ----------
   Same tables, namespaced keys: lessons bb-wXtY in topic_progress,
   Knowledge Checks in boss_results with week = 100 + week, labs
   bb-lab-* in terminal_progress, certificates bb-week-N / bb-final.
   SOC rows (wXtY, weeks 1-14) are never touched by branch code. */
const BB_TOPIC_IDS = new Set(BB_ALL_LESSONS.map((l) => l.id));
const BB_TOPIC_WEEK = new Map(BB_ALL_LESSONS.map((l) => [l.id, Number(l.id.match(/bb-w(\d+)t/)?.[1] ?? 0)]));
const BB_LAB_IDS = new Set([...BB_LABS, ...BB_ADV_LABS].map((l) => l.id));
const BB_ADV_TOPIC_NUM = new Map<string, number>([
  ...BB_ADV_MODULES.map((m) => [m.lesson.id, m.num] as [string, number]),
  ...Object.entries(BB_ADV_EXTRA_LESSONS).flatMap(([num, lessons]) => lessons.map((l) => [l.id, Number(num)] as [string, number])),
]);
export const BB_ADV_LESSON_TOTAL = BB_ADV_TOPIC_NUM.size;
function bbAdvUnlocked(num: number, done: Set<string>, labs: Set<string>): boolean {
  if (num <= 1) return true;
  const prev = BB_ADV_MODULES.find((m) => m.num === num - 1);
  const self = BB_ADV_MODULES.find((m) => m.num === num);
  if (self && (done.has(self.lesson.id) || labs.has(self.lab.id))) return true;
  return !!prev && done.has(prev.lesson.id) && labs.has(prev.lab.id);
}
async function bbDoneTopicIdsOf(db: Db, userId: number): Promise<Set<string>> {
  const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  return new Set(rows.filter((r) => r.done === 1 && (BB_TOPIC_IDS.has(r.topicId) || BB_ADV_TOPIC_NUM.has(r.topicId))).map((r) => r.topicId));
}
async function bbBossPassedWeeksOf(db: Db, userId: number): Promise<Set<number>> {
  const rows = await db.select().from(schema.bossResults).where(eq(schema.bossResults.userId, userId));
  return new Set(rows.filter((r) => r.week > BB_WEEK_OFFSET && r.passedAt && r.bestScore >= 16).map((r) => r.week - BB_WEEK_OFFSET));
}
async function bbLabsDoneOf(db: Db, userId: number): Promise<Set<string>> {
  const rows = await db.select().from(schema.terminalProgress).where(eq(schema.terminalProgress.userId, userId));
  return new Set(rows.filter((r) => r.done === 1 && BB_LAB_IDS.has(r.missionId)).map((r) => r.missionId));
}
async function psDoneIdsOf(db: Db, userId: number): Promise<Set<string>> {
  const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  return new Set(rows.filter((r) => r.done === 1 && PS_LESSON_IDS.has(r.topicId)).map((r) => r.topicId));
}
/* Advanced level unlock (Amith 2026-12-31): unlocks after foundation
   modules. Any one foundation path complete unlocks it: Pre Security
   (37), Cyber Security 101 (56), or SOC Foundation Weeks 1-5 lessons.
   Master ID bypasses (open access). Progress shows the closest path. */
const SOC_FOUNDATION_IDS = WEEKS.filter((w) => w.week <= 5).flatMap((w) => w.topics.map((t) => t.id));
function advancedFoundation(done: Set<string>) {
  const paths = [
    { label: "Pre Security (37 lessons)", ids: [...PS_LESSON_IDS] },
    { label: "Cyber Security 101 (56 lessons)", ids: [...CS101_LESSON_IDS] },
    { label: "SOC Foundation Weeks 1-5", ids: SOC_FOUNDATION_IDS },
  ].map((p) => ({ label: p.label, done: p.ids.filter((id) => done.has(id)).length, total: p.ids.length }));
  const complete = paths.find((p) => p.done >= p.total);
  const best = complete ?? [...paths].sort((a, b) => b.done / b.total - a.done / a.total)[0]!;
  return { unlocked: !!complete, foundationDone: best.done, foundationTotal: best.total, foundationLabel: best.label };
}
async function allDoneIdsOf(db: Db, userId: number): Promise<Set<string>> {
  const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, userId));
  return new Set(rows.filter((r) => r.done === 1).map((r) => r.topicId));
}
function bbWeekUnlocked(week: number, done: Set<string>, kcPassed: Set<number>): boolean {
  if (week <= 1) return true;
  const prev = BB_WEEKS.find((w) => w.week === week - 1);
  if (prev && prev.lessons.every((l) => done.has(l.id)) && kcPassed.has(week - 1)) return true;
  const thisWeek = BB_WEEKS.find((w) => w.week === week);
  return !!thisWeek && thisWeek.lessons.some((l) => done.has(l.id));
}

/** Badge IDs the user has actually earned, derived from server progress.
    Practice (eventOnly) badges are awarded only by submitPractice grading. */
async function derivedBadgeIds(db: Db, userId: number): Promise<Set<string>> {
  const [done, bossPassed, terminalRows, sessionRows, missionRows, hackRows, proRows] = await Promise.all([
    doneTopicIdsOf(db, userId),
    bossPassedWeeksOf(db, userId),
    db.select().from(schema.terminalProgress).where(eq(schema.terminalProgress.userId, userId)),
    db.select().from(schema.studySessions).where(eq(schema.studySessions.userId, userId)),
    db.select().from(schema.missionResults).where(eq(schema.missionResults.userId, userId)),
    db.select().from(schema.hackathonResults).where(eq(schema.hackathonResults.userId, userId)),
    db.select().from(schema.proHackathonResults).where(eq(schema.proHackathonResults.userId, userId)),
  ]);
  const badges = computeBadges({
    doneSet: done,
    terminalDoneIds: new Set(terminalRows.filter((r) => r.done === 1 && VALID_TERMINAL_IDS.has(r.missionId)).map((r) => r.missionId)),
    sessions: sessionRows.map((s) => ({ date: s.date, minutes: s.minutes, kind: s.kind })),
    bossPassedWeeks: bossPassed,
    socMissionsCompleted: missionRows.length,
    hackathonWeeks: hackRows.length,
    hackathonBest: hackRows.reduce((m, r) => Math.max(m, r.bestScore), 0),
    proHackathonAttempts: proRows[0]?.attempts ?? 0,
    proHackathonBest: proRows[0]?.bestScore ?? 0,
    persisted: new Map(),
  });
  const earned = new Set(badges.filter((b) => b.earned).map((b) => b.id));
  const [bbDone, bbKc, bbLabs] = await Promise.all([
    bbDoneTopicIdsOf(db, userId), bbBossPassedWeeksOf(db, userId), bbLabsDoneOf(db, userId),
  ]);
  for (const id of bbEarnedBadgeIds(bbDone, bbKc, bbLabs)) earned.add(id);
  const allDone = await allDoneIdsOf(db, userId);
  for (const [moduleId, badge] of Object.entries(ADV_MODULE_BADGES)) {
    if ((ADV_MODULE_LESSONS[moduleId] ?? []).every((l) => allDone.has(l.id))) earned.add(badge.id);
  }
  const jrPath = CAREER_PATHS.find((cp) => cp.id === "jr-pentester");
  if (jrPath && jrPath.sections.flatMap((sec) => sec.lessons).every((l) => allDone.has(l.id))) {
    earned.add(JR_PENTESTER_BADGE.id);
  }
  return earned;
}
/** Validate one client-claimed XP event against server progress.
    Returns true only when the underlying achievement exists on the server
    (or is a capped, dated practice event). */
async function xpEventIsReal(db: Db, userId: number, eventKey: string, kind: string): Promise<boolean> {
  const today = istToday();
  const yesterday = addDays(today, -1);
  if (kind === "lesson") {
    const topicId = eventKey.replace(/^lesson:/, "");
    if (BB_TOPIC_IDS.has(topicId) || BB_ADV_TOPIC_NUM.has(topicId)) return (await bbDoneTopicIdsOf(db, userId)).has(topicId);
    if (PS_LESSON_IDS.has(topicId)) return (await psDoneIdsOf(db, userId)).has(topicId);
    return VALID_TOPIC_IDS.has(topicId) && (await doneTopicIdsOf(db, userId)).has(topicId);
  }
  if (kind === "mission") {
    const missionId = eventKey.replace(/^mission:/, "");
    if (!VALID_TERMINAL_IDS.has(missionId) && !BB_LAB_IDS.has(missionId)) return false;
    const rows = await db.select().from(schema.terminalProgress)
      .where(and(eq(schema.terminalProgress.userId, userId), eq(schema.terminalProgress.missionId, missionId)));
    return rows[0]?.done === 1;
  }
  if (kind === "badge") {
    const badgeId = eventKey.replace(/^badge:/, "");
    const rows = await db.select().from(schema.earnedBadges)
      .where(and(eq(schema.earnedBadges.userId, userId), eq(schema.earnedBadges.badgeId, badgeId)));
    return rows.length > 0;
  }
  if (kind === "boss") {
    const bb = eventKey.match(/^boss:bb-week-(\d+)$/);
    if (bb) return (await bbBossPassedWeeksOf(db, userId)).has(Number(bb[1]));
    const week = Number(eventKey.replace(/^boss:week-/, ""));
    return Number.isInteger(week) && (await bossPassedWeeksOf(db, userId)).has(week);
  }
  if (kind === "quest") {
    const date = eventKey.replace(/^quest:/, "");
    const rows = await db.select().from(schema.dailyQuests)
      .where(and(eq(schema.dailyQuests.userId, userId), eq(schema.dailyQuests.questDate, date)));
    return rows.length > 0;
  }
  if (kind === "practice-quiz") {
    // Graded by submitPractice; direct claims only accepted for today/yesterday
    // question slots that do not exist yet is still a claim — reject direct.
    return false;
  }
  if (kind === "practice-game") {
    // Flashcards are self-known (cannot be graded); accept only a real deck
    // for today/yesterday. Match/triage are graded by submitPractice.
    const m = eventKey.match(/^practice-game:flashcards-([a-z0-9-]+):(\d{4}-\d{2}-\d{2})$/);
    return !!m && PRACTICE_DECKS.has(m[1] ?? "") && (m[2] === today || m[2] === yesterday);
  }
  return false;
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
  /* Bug Bounty branch certificates: weekly + final, same rules. */
  const bbBossByWeek = new Map(boss.filter((b) => b.week > BB_WEEK_OFFSET).map((b) => [b.week - BB_WEEK_OFFSET, b]));
  const bbWeekPassed = (w: (typeof BB_WEEKS)[number]) => {
    const lessonsDone = w.lessons.every((l) => done.has(l.id));
    const b = bbBossByWeek.get(w.week);
    return lessonsDone && !!b?.passedAt && b.bestScore >= 16;
  };
  for (const w of BB_WEEKS) {
    const lessonsDone = w.lessons.filter((l) => done.has(l.id)).length;
    const b = bbBossByWeek.get(w.week);
    defs.push({
      certKey: `bb-week-${w.week}`, kind: "week",
      title: `Bug Bounty Week ${w.week}: ${w.title}`, subtitle: `${w.level} level · Knowledge Check passed`,
      eligible: bbWeekPassed(w), score: Math.round(((b?.bestScore ?? 0) / 20) * 100),
      progress: `${lessonsDone}/${w.lessons.length} lessons · Knowledge Check best ${b?.bestScore ?? 0}/20 (need 16/20)`,
    });
  }
  const bbPassed = BB_WEEKS.filter(bbWeekPassed);
  defs.push({
    certKey: "bb-final", kind: "final",
    title: "Bug Bounty Course — Final Certificate", subtitle: `All ${BB_WEEKS.length} weeks · ${BB_ALL_LESSONS.length} lessons · Apprentice to Expert`,
    eligible: bbPassed.length === BB_WEEKS.length,
    score: Math.round(BB_WEEKS.reduce((s, w) => s + ((bbBossByWeek.get(w.week)?.bestScore ?? 0) / 20) * 100, 0) / BB_WEEKS.length),
    progress: `${bbPassed.length}/${BB_WEEKS.length} weeks passed`,
  });
  return defs;
}
/* Certificate IDs are random (64 bits) and stored in the DB, so they cannot
   be computed from the public repo + a sequential user ID. Certificates
   issued before this change keep their old stored ID and still verify. */
function newCertId(certKey: string): string {
  const tag = certKey === "final" ? "FINAL"
    : certKey === "bb-final" ? "BB-FINAL"
    : certKey.replace("bb-week-", "BBW").replace("week-", "W").replace("level-", "LV-").toUpperCase();
  return `CSA-${tag}-${toHex(crypto.getRandomValues(new Uint8Array(8))).toUpperCase()}`;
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
      // Unknown email still pays the PBKDF2 cost, so response timing does
      // not reveal whether an account exists.
      const ok = await verifyPassword(args.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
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
      chosenCareerPath: z.string().nullable(),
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
      branches: z.object({
        soc: z.object({ lessonsDone: z.number(), lessonsTotal: z.number(), kcPassed: z.number(), kcTotal: z.number() }),
        bugBounty: z.object({ lessonsDone: z.number(), lessonsTotal: z.number(), kcPassed: z.number(), kcTotal: z.number(), labsDone: z.number(), labsTotal: z.number() }),
        preSecurity: z.object({ lessonsDone: z.number(), lessonsTotal: z.number() }),
        cs101: z.object({ lessonsDone: z.number(), lessonsTotal: z.number() }),
      }),
      flagsDone: z.array(z.string()),
      hint2Used: z.array(z.string()),
      socSimulator: z.object({ bestScore: z.number(), attempts: z.number() }),
      profileShare: z.object({ enabled: z.boolean(), shareId: z.string().nullable() }),
      advanced: z.object({ unlocked: z.boolean(), foundationDone: z.number(), foundationTotal: z.number(), foundationLabel: z.string(), lessonsDone: z.number(), lessonsTotal: z.number() }),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const uid = user.id;
      await syncBoundCompletions(db, uid); // already-completed lessons bind equivalents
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
      const shareRows = await db.select().from(schema.profileShares).where(eq(schema.profileShares.userId, uid));
      const seenRows = await db.select().from(schema.bossSeenQuestions).where(eq(schema.bossSeenQuestions.userId, uid)).orderBy(asc(schema.bossSeenQuestions.seenAt));
      return {
        user: publicUser(user),
        sessions: sessions.map((s) => ({ id: s.id, date: s.date, minutes: s.minutes, kind: s.kind, topic: s.topic, note: s.note })),
        doneTopicIds: progress.filter((p) => p.done === 1).map((p) => p.topicId),
        terminalDoneIds: terminalProgress.filter((p) => p.done === 1).map((p) => p.missionId),
        badges: badgeRows.map((b) => ({ badgeId: b.badgeId, earnedAt: b.earnedAt.toISOString() })),
        notes: notes.map((n) => ({ id: n.id, text: n.text, created_at: n.createdAt.toISOString() })),
        settings: { dailyTargetMinutes: settings?.dailyTargetMinutes ?? PACE_TARGET_MINUTES[publicUser(user).pace], startDate: settings?.startDate ?? null },
        chosenCareerPath: settings?.chosenCareerPath ?? null,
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
        branches: {
          soc: {
            lessonsDone: progress.filter((r) => r.done === 1 && VALID_TOPIC_IDS.has(r.topicId)).length,
            lessonsTotal: ALL_TOPICS.length,
            kcPassed: bossRows.filter((r) => r.week <= 14 && r.passedAt && r.bestScore >= 16).length,
            kcTotal: 14,
          },
          bugBounty: {
            lessonsDone: progress.filter((r) => r.done === 1 && (BB_TOPIC_IDS.has(r.topicId) || BB_ADV_TOPIC_NUM.has(r.topicId))).length,
            lessonsTotal: BB_ALL_LESSONS.length + BB_ADV_TOPIC_NUM.size,
            kcPassed: bossRows.filter((r) => r.week > BB_WEEK_OFFSET && r.passedAt && r.bestScore >= 16).length,
            kcTotal: BB_WEEKS.length,
            labsDone: terminalProgress.filter((r) => r.done === 1 && BB_LAB_IDS.has(r.missionId)).length,
            labsTotal: BB_LABS.length + BB_ADV_LABS.length,
          },
          preSecurity: {
            lessonsDone: progress.filter((r) => r.done === 1 && PS_LESSON_IDS.has(r.topicId)).length,
            lessonsTotal: PS_TOTAL,
          },
          cs101: {
            lessonsDone: progress.filter((r) => r.done === 1 && CS101_LESSON_IDS.has(r.topicId)).length,
            lessonsTotal: CS101_TOTAL,
          },
        },
        flagsDone: xpRows.filter((r) => r.kind === "flag").map((r) => r.eventKey.replace(/^flag:/, "")),
        hint2Used: xpRows.filter((r) => r.kind === "hint").map((r) => r.eventKey.replace(/^hint2:/, "")),
        socSimulator: (() => { const r = missionRows.find((m) => m.missionId === "soc-simulator"); return { bestScore: r?.bestScore ?? 0, attempts: r?.attempts ?? 0 }; })(),
        profileShare: { enabled: shareRows[0]?.enabled === 1, shareId: shareRows[0]?.shareId ?? null },
        advanced: (() => {
          const done = new Set(progress.filter((r) => r.done === 1).map((r) => r.topicId));
          return { ...advancedFoundation(done), lessonsDone: ADV_ALL_LESSONS.filter((l) => done.has(l.id)).length, lessonsTotal: ADV_TOTAL_BUILT };
        })(),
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
    description: "Marks one roadmap topic done or not done. Topic must exist and its week must be unlocked (sequential locking is enforced on the server); lesson XP is paid here once.",
    request: z.object({ token: tokenSchema, topicId: z.string().trim().min(1).max(40), done: z.boolean() }),
    response: z.object({ ok: z.literal(true), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const masterOpen = isMasterEmail(user.email);
      const isBb = BB_TOPIC_IDS.has(args.topicId);
      const advNum = BB_ADV_TOPIC_NUM.get(args.topicId);
      if (!VALID_TOPIC_IDS.has(args.topicId) && !isBb && advNum === undefined) throw new Error("That lesson does not exist.");
      if (args.done && advNum !== undefined && !masterOpen) {
        const [done, labs] = await Promise.all([bbDoneTopicIdsOf(db, user.id), bbLabsDoneOf(db, user.id)]);
        if (!done.has(args.topicId) && !bbAdvUnlocked(advNum, done, labs)) {
          throw new Error(`Advanced Real-Time Module ${advNum} is locked. Finish Module ${advNum - 1} lesson and lab first.`);
        }
      } else if (args.done && isBb && !masterOpen) {
        const [done, kcPassed] = await Promise.all([bbDoneTopicIdsOf(db, user.id), bbBossPassedWeeksOf(db, user.id)]);
        const week = BB_TOPIC_WEEK.get(args.topicId) ?? 1;
        if (!done.has(args.topicId) && !bbWeekUnlocked(week, done, kcPassed)) {
          throw new Error(`Bug Bounty Week ${week} is locked. Finish Week ${week - 1} lessons and pass its Knowledge Check first.`);
        }
      } else if (args.done && !masterOpen) {
        const [done, bossPassed] = await Promise.all([doneTopicIdsOf(db, user.id), bossPassedWeeksOf(db, user.id)]);
        const week = TOPIC_WEEK.get(args.topicId) ?? 1;
        if (!done.has(args.topicId) && !weekUnlocked(week, done, bossPassed)) {
          throw new Error(`Week ${week} is locked. Finish Week ${week - 1} lessons and pass its Knowledge Check first.`);
        }
      }
      await db.insert(schema.topicProgress).values({ userId: user.id, topicId: args.topicId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.topicProgress.userId, schema.topicProgress.topicId], set: { done: args.done ? 1 : 0, updatedAt: new Date() } });
      if (args.done) {
        await markBoundComplete(db, user.id, args.topicId);
      } else {
        // Undo unmarks the whole bound group, else retroactive sync re-marks it.
        const group = BOUND_GROUP_OF.get(args.topicId);
        if (group) {
          for (const id of group.lessonIds) {
            if (id === args.topicId) continue;
            await db.insert(schema.topicProgress).values({ userId: user.id, topicId: id, done: 0, updatedAt: new Date() })
              .onConflictDoUpdate({ target: [schema.topicProgress.userId, schema.topicProgress.topicId], set: { done: 0, updatedAt: new Date() } });
          }
        }
      }
      const xpAwarded = args.done ? await awardLessonXp(db, user.id, args.topicId, XP_BY_KIND.lesson ?? 50) : 0;
      return { ok: true as const, xpAwarded };
    },
  }),

  completePreSecurityLesson: defineAction({
    description: "Grades a Pre Security lesson quick check on the server, enforces sequential unlocking, marks it done and pays 30 XP once.",
    request: z.object({ token: tokenSchema, lessonId: z.string().trim().min(1).max(40), answers: z.array(z.number().int().min(-1).max(10)).min(1).max(6) }),
    response: z.object({ ok: z.literal(true), xpAwarded: z.number(), lessonsDone: z.number(), lessonsTotal: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const lesson = PS_LESSONS.find((l) => l.id === args.lessonId);
      if (!lesson) throw new Error("That Pre Security lesson does not exist.");
      const done = await psDoneIdsOf(db, user.id);
      if (!isMasterEmail(user.email) && !psUnlocked(lesson.id, done)) {
        throw new Error("This lesson is locked. Finish the previous Pre Security lesson first.");
      }
      if (args.answers.length !== lesson.checks.length || lesson.checks.some((c, i) => args.answers[i] !== c.correct)) {
        throw new Error("Quick check not passed yet. Read the hint, fix the wrong answer, and try again.");
      }
      await markLessonDone(db, user.id, lesson.id);
      await markBoundComplete(db, user.id, lesson.id);
      const xpAwarded = await awardLessonXp(db, user.id, lesson.id, 30);
      const after = await psDoneIdsOf(db, user.id);
      return { ok: true as const, xpAwarded, lessonsDone: after.size, lessonsTotal: PS_TOTAL };
    },
  }),

  setMissionDone: defineAction({
    description: "Marks one terminal mission done after checking the command/answer proof on the server; mission XP is paid here once.",
    request: z.object({ token: tokenSchema, missionId: z.string().trim().min(1).max(40), done: z.boolean(), command: z.string().trim().max(300).optional(), answer: z.string().trim().max(120).optional() }),
    response: z.object({ ok: z.literal(true), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const proof = TERMINAL_MISSION_PROOF[args.missionId];
      if (!proof) throw new Error("That mission does not exist.");
      if (args.done) {
        const cmdOk = proof.cmd ? proof.cmd.test((args.command ?? "").trim().toLowerCase()) : false;
        const ansOk = proof.answer ? (args.answer ?? "").trim() === proof.answer : false;
        if (!cmdOk && !ansOk) throw new Error("Run the mission command in the terminal first — then it counts.");
      }
      await db.insert(schema.terminalProgress).values({ userId: user.id, missionId: args.missionId, done: args.done ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.terminalProgress.userId, schema.terminalProgress.missionId], set: { done: args.done ? 1 : 0, updatedAt: new Date() } });
      const xpAwarded = args.done ? await awardXpOnce(db, user.id, `mission:${args.missionId}`, "mission", XP_BY_KIND.mission ?? 40) : 0;
      return { ok: true as const, xpAwarded };
    },
  }),

  awardBadges: defineAction({
    description: "Records badges the server can derive from the user's real progress; unearned or unknown badge IDs are ignored. Badge XP is paid here once per badge.",
    request: z.object({ token: tokenSchema, badgeIds: z.array(z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/)).min(1).max(60) }),
    response: z.object({ newlyAwarded: z.array(z.string()), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const eligible = await derivedBadgeIds(db, user.id);
      const wanted = [...new Set(args.badgeIds)].filter((id) => eligible.has(id));
      if (wanted.length === 0) return { newlyAwarded: [], xpAwarded: 0 };
      const inserted = await db.insert(schema.earnedBadges).values(wanted.map((badgeId) => ({ userId: user.id, badgeId, earnedAt: new Date() }))).onConflictDoNothing().returning();
      let xpAwarded = 0;
      for (const row of inserted) xpAwarded += await awardXpOnce(db, user.id, `badge:${row.badgeId}`, "badge", XP_BY_KIND.badge ?? 25);
      return { newlyAwarded: inserted.map((r) => r.badgeId), xpAwarded };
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


  chooseCareerPath: defineAction({
    description: "Saves the logged-in learner's chosen career path (onboarding: new users pick a path first; can change later from Career Skills).",
    request: z.object({ token: tokenSchema, pathId: z.string().trim().min(2).max(60) }),
    response: z.object({ ok: z.literal(true), chosenCareerPath: z.string() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      if (!CAREER_PATHS.some((p) => p.id === args.pathId)) throw new Error("That career path does not exist.");
      await db.insert(schema.trackerSettings)
        .values({ userId: user.id, dailyTargetMinutes: PACE_TARGET_MINUTES[publicUser(user).pace], startDate: null, chosenCareerPath: args.pathId })
        .onConflictDoUpdate({ target: schema.trackerSettings.userId, set: { chosenCareerPath: args.pathId } });
      return { ok: true as const, chosenCareerPath: args.pathId };
    },
  }),

  awardXp: defineAction({
    description: "Awards XP once per unique event key, only when the achievement exists on the server (lesson done, boss passed, badge earned, quest completed, dated flashcard deck). Forged events pay nothing.",
    request: z.object({ token: tokenSchema, events: z.array(z.object({ eventKey: z.string().trim().min(3).max(80).regex(/^[a-z0-9:._-]+$/), kind: xpKindSchema, backfilled: z.boolean().default(false) })).min(1).max(200) }),
    response: z.object({ newlyAwarded: z.array(z.object({ eventKey: z.string(), kind: z.string(), xp: z.number() })), xpTotal: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const newlyAwarded: { eventKey: string; kind: string; xp: number }[] = [];
      for (const e of args.events) {
        if (!(await xpEventIsReal(db, user.id, e.eventKey, e.kind))) continue;
        if (e.kind === "lesson") {
          // Bound group XP is paid once total, even via backfill claims.
          const topicId = e.eventKey.replace(/^lesson:/, "");
          const group = BOUND_GROUP_OF.get(topicId);
          if (group) {
            const rows = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id));
            const paidKeys = new Set(rows.map((r) => r.eventKey));
            if (group.lessonIds.some((id) => id !== topicId && paidKeys.has(`lesson:${id}`))) continue;
          }
        }
        const xp = await awardXpOnce(db, user.id, e.eventKey, e.kind, XP_BY_KIND[e.kind] ?? 0, e.backfilled);
        if (xp > 0) newlyAwarded.push({ eventKey: e.eventKey, kind: e.kind, xp });
      }
      const all = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id));
      return { newlyAwarded, xpTotal: all.reduce((sum, r) => sum + r.xp, 0) };
    },
  }),

  recordBossResult: defineAction({
    description: "Grades a Knowledge Check attempt on the server from the submitted answers (20 fresh questions, 10 theory + 10 practical) for the SOC branch (default) or Bug Bounty branch, and awards boss XP once on first pass (16/20 or more). Client-reported scores are not accepted.",
    request: z.object({
      token: tokenSchema, week: z.number().int().min(1).max(14),
      branch: z.enum(["soc", "bugbounty"]).default("soc"),
      answers: z.array(z.object({ questionId: z.string().trim().min(3).max(80), choice: z.string().max(500) })).min(1).max(20),
    }),
    response: z.object({ passed: z.boolean(), firstPass: z.boolean(), score: z.number(), bestScore: z.number(), attempts: z.number(), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const isBb = args.branch === "bugbounty";
      const storedWeek = isBb ? BB_WEEK_OFFSET + args.week : args.week;
      const label = isBb ? `Bug Bounty Week ${args.week}` : `Week ${args.week}`;
      const lessonIds = isBb
        ? (BB_WEEKS.find((w) => w.week === args.week)?.lessons.map((l) => l.id) ?? null)
        : (WEEKS.find((w) => w.week === args.week)?.topics.map((t) => t.id) ?? null);
      if (!lessonIds) throw new Error("That week does not exist.");
      const [done, bossPassed, existingRows] = await Promise.all([
        isBb ? bbDoneTopicIdsOf(db, user.id) : doneTopicIdsOf(db, user.id),
        isBb ? bbBossPassedWeeksOf(db, user.id) : bossPassedWeeksOf(db, user.id),
        db.select().from(schema.bossResults).where(and(eq(schema.bossResults.userId, user.id), eq(schema.bossResults.week, storedWeek))),
      ]);
      const existing = existingRows[0];
      const alreadyPassed = !!existing?.passedAt;
      if (!alreadyPassed && !isMasterEmail(user.email)) {
        const unlocked = isBb ? bbWeekUnlocked(args.week, done, bossPassed) : weekUnlocked(args.week, done, bossPassed);
        if (!unlocked) throw new Error(`${label} is locked. Finish the previous week first.`);
        if (!lessonIds.every((id) => done.has(id))) throw new Error(`Finish all ${label} lessons before the Knowledge Check.`);
      }
      const bank = new Map<string, { part: string; correct: string }>(
        isBb
          ? bbQuestionBank(args.week).map((q) => [q.id, { part: q.part, correct: q.correctText }])
          : questionBank(args.week).map((q) => [q.id, { part: q.part, correct: q.tuple[1] }]),
      );
      const seenRows = await db.select().from(schema.bossSeenQuestions)
        .where(and(eq(schema.bossSeenQuestions.userId, user.id), eq(schema.bossSeenQuestions.week, storedWeek)));
      const seen = new Set(seenRows.map((r) => r.questionId));
      const freshLeft = [...bank.keys()].filter((id) => !seen.has(id)).length;
      const ids = args.answers.map((a) => a.questionId);
      if (new Set(ids).size !== ids.length) throw new Error("Each question can be answered only once in an attempt.");
      let score = 0;
      for (const a of args.answers) {
        const q = bank.get(a.questionId);
        if (!q) throw new Error("One of those questions is not from this week's bank. Start the check again.");
        if (a.choice === q.correct) score++;
      }
      const theory = args.answers.filter((a) => bank.get(a.questionId)?.part === "theory").length;
      const practical = args.answers.length - theory;
      if (args.answers.length !== 20 || theory !== 10 || practical !== 10) {
        throw new Error("A Knowledge Check attempt needs 20 answers: 10 theory + 10 practical. Start the check again.");
      }
      if (freshLeft >= 20 && ids.some((id) => seen.has(id))) {
        throw new Error("Those questions were already attended. Start the check again for fresh questions.");
      }
      const now = new Date();
      for (const questionId of ids) {
        await db.insert(schema.bossSeenQuestions).values({ userId: user.id, questionId, week: storedWeek, seenAt: now })
          .onConflictDoUpdate({ target: [schema.bossSeenQuestions.userId, schema.bossSeenQuestions.questionId], set: { seenAt: now, week: storedWeek } });
      }
      const passed = score >= 16;
      const firstPass = passed && !alreadyPassed;
      const bestScore = Math.max(existing?.bestScore ?? 0, score);
      const attempts = (existing?.attempts ?? 0) + 1;
      const passedAt = existing?.passedAt ?? (passed ? now : null);
      await db.insert(schema.bossResults).values({ userId: user.id, week: storedWeek, bestScore, lastScore: score, attempts, passedAt, updatedAt: now })
        .onConflictDoUpdate({ target: [schema.bossResults.userId, schema.bossResults.week], set: { bestScore, lastScore: score, attempts, passedAt, updatedAt: now } });
      const xpKey = isBb ? `boss:bb-week-${args.week}` : `boss:week-${args.week}`;
      const xpAwarded = firstPass ? await awardXpOnce(db, user.id, xpKey, "boss", XP_BY_KIND.boss ?? 150) : 0;
      return { passed, firstPass, score, bestScore, attempts, xpAwarded };
    },
  }),

  markBossQuestionsSeen: defineAction({
    description: "Records Knowledge Check questions the logged-in user attended, so their retries draw fresh questions. IDs must belong to that week's bank (SOC or Bug Bounty branch).",
    request: z.object({ token: tokenSchema, week: z.number().int().min(1).max(14), branch: z.enum(["soc", "bugbounty"]).default("soc"), questionIds: z.array(z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/)).min(1).max(20) }),
    response: z.object({ marked: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const isBb = args.branch === "bugbounty";
      const storedWeek = isBb ? BB_WEEK_OFFSET + args.week : args.week;
      const bankIds = new Set(isBb ? bbQuestionBank(args.week).map((q) => q.id) : questionBank(args.week).map((q) => q.id));
      const valid = [...new Set(args.questionIds)].filter((id) => bankIds.has(id));
      const now = new Date();
      for (const questionId of valid) {
        await db.insert(schema.bossSeenQuestions).values({ userId: user.id, questionId, week: storedWeek, seenAt: now })
          .onConflictDoUpdate({ target: [schema.bossSeenQuestions.userId, schema.bossSeenQuestions.questionId], set: { seenAt: now, week: storedWeek } });
      }
      return { marked: valid.length };
    },
  }),

  submitBugLab: defineAction({
    description: "Grades a Bug Bounty simulator lab on the server from the chosen answers; all steps must be correct. Lab XP and any earned Bug Bounty badges are paid here once. Client-reported scores are not accepted.",
    request: z.object({ token: tokenSchema, labId: z.string().trim().min(3).max(40), answers: z.array(z.number().int().min(0).max(9)).min(1).max(10) }),
    response: z.object({ passed: z.boolean(), correct: z.number(), total: z.number(), xpAwarded: z.number(), badgesAwarded: z.array(z.string()) }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const lab = [...BB_LABS, ...BB_ADV_LABS].find((l) => l.id === args.labId);
      if (!lab) throw new Error("That lab does not exist.");
      const advModule = BB_ADV_MODULES.find((m) => m.lab.id === lab.id);
      if (isMasterEmail(user.email)) {
        // Master ID open access: no course lock on labs.
      } else if (advModule) {
        const [done, labs] = await Promise.all([bbDoneTopicIdsOf(db, user.id), bbLabsDoneOf(db, user.id)]);
        if (!bbAdvUnlocked(advModule.num, done, labs)) {
          throw new Error(`Advanced Real-Time Module ${advModule.num} is locked. Finish Module ${advModule.num - 1} lesson and lab first.`);
        }
      } else {
        const [done, kcPassed] = await Promise.all([bbDoneTopicIdsOf(db, user.id), bbBossPassedWeeksOf(db, user.id)]);
        if (!bbWeekUnlocked(lab.week, done, kcPassed)) {
          throw new Error(`Bug Bounty Week ${lab.week} is locked. Finish the previous week first.`);
        }
      }
      if (args.answers.length !== lab.steps.length) throw new Error("Answer every lab step, then finish.");
      const correct = lab.steps.filter((st, i) => args.answers[i] === st.correct).length;
      const passed = correct === lab.steps.length;
      if (!passed) return { passed, correct, total: lab.steps.length, xpAwarded: 0, badgesAwarded: [] };
      await db.insert(schema.terminalProgress).values({ userId: user.id, missionId: lab.id, done: 1, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [schema.terminalProgress.userId, schema.terminalProgress.missionId], set: { done: 1, updatedAt: new Date() } });
      let xpAwarded = await awardXpOnce(db, user.id, `mission:${lab.id}`, "mission", XP_BY_KIND.mission ?? 40);
      const eligible = await derivedBadgeIds(db, user.id);
      const bbEligible = [...eligible].filter((id) => id.startsWith("bb-"));
      const inserted = bbEligible.length
        ? await db.insert(schema.earnedBadges).values(bbEligible.map((badgeId) => ({ userId: user.id, badgeId, earnedAt: new Date() }))).onConflictDoNothing().returning()
        : [];
      for (const row of inserted) xpAwarded += await awardXpOnce(db, user.id, `badge:${row.badgeId}`, "badge", XP_BY_KIND.badge ?? 25);
      return { passed, correct, total: lab.steps.length, xpAwarded, badgesAwarded: inserted.map((r) => r.badgeId) };
    },
  }),

  completeDailyQuest: defineAction({
    description: "Completes today's daily quest only when the quest matches today's date (IST) and the server-recorded activity reaches its target; awards bonus XP once.",
    request: z.object({ token: tokenSchema, date: dateSchema, questId: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/) }),
    response: z.object({ completed: z.boolean(), xpAwarded: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const today = istToday();
      if (args.date !== today) return { completed: false, xpAwarded: 0 };
      const quest = questForDate(today);
      if (args.questId !== quest.id) return { completed: false, xpAwarded: 0 };
      const [sessions, topics, terminals, xp] = await Promise.all([
        db.select().from(schema.studySessions).where(eq(schema.studySessions.userId, user.id)),
        db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, user.id)),
        db.select().from(schema.terminalProgress).where(eq(schema.terminalProgress.userId, user.id)),
        db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id)),
      ]);
      const xpTodayRows = xp.filter((e) => !e.backfilled && istDateKeyOf(e.createdAt) === today);
      const progress = questProgress(quest, {
        lessonsToday: topics.filter((t) => t.done === 1 && istDateKeyOf(t.updatedAt) === today).length,
        missionsToday: terminals.filter((t) => t.done === 1 && istDateKeyOf(t.updatedAt) === today).length,
        minutesToday: sessions.filter((s) => s.date === today).reduce((n, s) => n + s.minutes, 0),
        reviseMinutesToday: sessions.filter((s) => s.date === today && s.kind === "revise").reduce((n, s) => n + s.minutes, 0),
        quizCorrectToday: xpTodayRows.filter((e) => e.kind === "practice-quiz").length,
        gamesToday: xpTodayRows.filter((e) => e.kind === "practice-game").length,
        xpToday: xpTodayRows.reduce((n, e) => n + e.xp, 0),
        courseComplete: topics.filter((t) => t.done === 1 && VALID_TOPIC_IDS.has(t.topicId)).length >= ALL_TOPICS.length,
      });
      if (progress < quest.target) return { completed: false, xpAwarded: 0 };
      const insertedQuest = await db.insert(schema.dailyQuests).values({ userId: user.id, questDate: today, questId: quest.id, completedAt: new Date() }).onConflictDoNothing().returning();
      const xpAwarded = insertedQuest.length > 0 ? await awardXpOnce(db, user.id, `quest:${today}`, "quest", XP_BY_KIND.quest ?? 75) : 0;
      return { completed: insertedQuest.length > 0, xpAwarded };
    },
  }),

  submitPractice: defineAction({
    description: "Grades a practice game on the server (quiz answers, triage calls, or port matches) and pays its XP/badge once per day. Client-reported scores are not accepted.",
    request: z.object({
      token: tokenSchema,
      game: z.enum(["quiz", "triage", "match"]),
      answers: z.array(z.union([z.number().int().min(0).max(65535), z.boolean()])).min(1).max(20),
    }),
    response: z.object({ correct: z.number(), total: z.number(), xpAwarded: z.number(), badgeAwarded: z.string().nullable() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const today = istToday();
      let correct = 0;
      let total = 0;
      let badgeId: string | null = null;
      if (args.game === "quiz") {
        total = PRACTICE_QUIZ.length;
        if (args.answers.length !== total) throw new Error("Answer all quiz questions, then finish.");
        PRACTICE_QUIZ.forEach((q, i) => { if (args.answers[i] === q.answer) correct++; });
        if (correct === total) badgeId = "practice-quiz-perfect";
      } else if (args.game === "triage") {
        total = TRIAGE.length;
        if (args.answers.length !== total) throw new Error("Call every alert, then finish.");
        TRIAGE.forEach((t, i) => { if (args.answers[i] === t.truth) correct++; });
        badgeId = "practice-triage";
      } else {
        total = MATCH_PAIRS.length;
        if (args.answers.length !== total) throw new Error("Match every port, then finish.");
        MATCH_PAIRS.forEach((pair, i) => { if (String(args.answers[i]) === pair.port) correct++; });
        if (correct < total) throw new Error("Some matches are wrong — fix them and finish again.");
        badgeId = "practice-match";
      }
      let xpAwarded = 0;
      if (args.game === "quiz") {
        for (let i = 0; i < correct; i++) {
          xpAwarded += await awardXpOnce(db, user.id, `practice-quiz:${today}:${i + 1}`, "practice-quiz", XP_BY_KIND["practice-quiz"] ?? 10);
        }
      } else {
        xpAwarded += await awardXpOnce(db, user.id, `practice-game:${args.game}:${today}`, "practice-game", XP_BY_KIND["practice-game"] ?? 30);
      }
      let badgeAwarded: string | null = null;
      if (badgeId) {
        const inserted = await db.insert(schema.earnedBadges).values({ userId: user.id, badgeId, earnedAt: new Date() }).onConflictDoNothing().returning();
        if (inserted.length > 0) {
          badgeAwarded = badgeId;
          xpAwarded += await awardXpOnce(db, user.id, `badge:${badgeId}`, "badge", XP_BY_KIND.badge ?? 25);
        }
      }
      return { correct, total, xpAwarded, badgeAwarded };
    },
  }),

    getCertificates: defineAction({
    description: "Lists the logged-in user's certificates; eligible ones are issued once (idempotent) with a stable certificate ID.",
    request: z.object({ token: tokenSchema }),
    response: z.object({ name: z.string(), avatarId: z.string(), avatarFrame: z.string(), certificates: z.array(certOut) }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const defs = await certDefsFor(db, user.id);
      const existing = await db.select().from(schema.certificates).where(eq(schema.certificates.userId, user.id));
      const existingByKey = new Map(existing.map((c) => [c.certKey, c]));
      for (const def of defs) {
        if (!def.eligible) continue;
        const already = existingByKey.get(def.certKey);
        if (already) {
          // Keep the original ID/issue date; refresh the score if improved.
          if (def.score > already.score) {
            await db.update(schema.certificates).set({ score: def.score }).where(eq(schema.certificates.certId, already.certId));
          }
          continue;
        }
        for (let attempt = 0; attempt < 5; attempt++) {
          const inserted = await db.insert(schema.certificates).values({
            certId: newCertId(def.certKey), userId: user.id,
            certKey: def.certKey, title: def.title, score: def.score, issuedAt: new Date(),
          }).onConflictDoNothing().returning();
          if (inserted.length > 0) break;
        }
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
    description: "Submits today's 5 daily-challenge answers once per day; the server grades them and awards +10 XP per correct answer and +25 bonus for 5/5, once.",
    request: z.object({ token: tokenSchema, date: dateSchema, answers: z.array(z.number().int().min(0).max(10)).length(5) }),
    response: z.object({
      correct: z.number(), xpAwarded: z.number(), streak: z.number(), freezes: z.number(),
      freezeUsed: z.boolean(), freezeEarned: z.boolean(), alreadyDone: z.boolean(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      if (args.date !== istToday()) throw new Error("This challenge is for today only. Refresh the page.");
      const questions = dailyQuestions(args.date);
      const correct = questions.reduce((n, q, i) => n + (args.answers[i] === q.answer ? 1 : 0), 0);
      const existing = await db.select().from(schema.dailyChallenges)
        .where(and(eq(schema.dailyChallenges.userId, user.id), eq(schema.dailyChallenges.challengeDate, args.date)));
      const stateRows = await db.select().from(schema.dailyChallengeState).where(eq(schema.dailyChallengeState.userId, user.id));
      const st = stateRows[0];
      if (existing[0]) {
        return { correct: existing[0].correct, xpAwarded: 0, streak: st?.streak ?? 0, freezes: st?.freezes ?? 1, freezeUsed: false, freezeEarned: false, alreadyDone: true };
      }
      const xp = correct * 10 + (correct === 5 ? 25 : 0);
      const inserted = await db.insert(schema.dailyChallenges).values({
        userId: user.id, challengeDate: args.date, correct: correct, total: 5, xpAwarded: xp, completedAt: new Date(),
      }).onConflictDoNothing().returning();
      if (inserted.length === 0) {
        return { correct: correct, xpAwarded: 0, streak: st?.streak ?? 0, freezes: st?.freezes ?? 1, freezeUsed: false, freezeEarned: false, alreadyDone: true };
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
      return { correct: correct, xpAwarded, streak, freezes, freezeUsed, freezeEarned, alreadyDone: false };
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
      const unlockedIds = isMasterEmail(user.email) ? [...SOC_MISSION_IDS] : SOC_MISSION_IDS.filter((_id, i) => i === 0 || done.has(SOC_MISSION_IDS[i - 1] ?? ""));
      return {
        results: rows.map((r) => ({ missionId: r.missionId, bestScore: r.bestScore, bestGrade: r.bestGrade, attempts: r.attempts, bestTimeSeconds: r.bestTimeSeconds, completedAt: r.completedAt.toISOString() })),
        completedCount: rows.length, total: SOC_MISSION_IDS.length, unlockedIds: [...unlockedIds],
      };
    },
  }),


  submitMission: defineAction({
    description: "Finishes one SOC Mission: the server grades the submitted decision picks (20/12/6 points per step by retries), saves best score/grade/time, enforces one-by-one unlocking, and awards XP once on first completion. Client-reported scores are not accepted.",
    request: z.object({
      token: tokenSchema,
      missionId: z.enum(SOC_MISSION_IDS, { error: "That mission does not exist." }),
      picks: z.array(z.array(z.number().int().min(0).max(10)).min(1).max(6)).min(1).max(10),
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
      const mission = MISSIONS.find((m) => m.id === args.missionId);
      if (!mission) throw new Error("That mission does not exist.");
      const rows = await db.select().from(schema.missionResults).where(eq(schema.missionResults.userId, user.id));
      const done = new Set(rows.map((r) => r.missionId));
      if (!isMasterEmail(user.email) && idx > 0 && !done.has(SOC_MISSION_IDS[idx - 1] ?? "")) {
        throw new Error("This mission is locked. Finish the mission before it first.");
      }
      const graded = gradePicks(mission.steps.map((st) => st.correct), args.picks, [20, 12, 6]);
      if (graded == null) throw new Error("Finish every decision in the mission, then submit.");
      const score = graded;
      const existing = rows.find((r) => r.missionId === args.missionId);
      const grade = missionGrade(score);
      const bestScore = Math.max(existing?.bestScore ?? 0, score);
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
      const xpAwarded = !existing
        ? await awardXpOnce(db, user.id, `soc-mission:${args.missionId}`, "soc-mission", Math.min(MISSION_XP_BY_GRADE[grade] ?? 60, 150))
        : 0;
      const after = new Set([...done, args.missionId]);
      return {
        missionId: args.missionId, score, grade, bestScore, bestGrade, attempts,
        firstCompletion: !existing, xpAwarded, completedCount: after.size,
        unlockedIds: isMasterEmail(user.email) ? [...SOC_MISSION_IDS] : SOC_MISSION_IDS.filter((_id, i) => i === 0 || after.has(SOC_MISSION_IDS[i - 1] ?? "")),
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
    description: "Finishes a Hackathon Challenge run: the server rebuilds that week's run and grades the submitted picks (50/30/15 per challenge by retries, max 1000), saves the week's best, awards XP once per week. Client-reported scores are not accepted; elapsed time is only a leaderboard tiebreak.",
    request: z.object({
      token: tokenSchema,
      weekKey: dateSchema.optional(),
      picks: z.array(z.array(z.number().int().min(0).max(10)).min(1).max(6)).length(20),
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
      const currentWeek = hackathonWeekKey();
      const weekKey = args.weekKey ?? currentWeek;
      // A run started just before Monday reset may finish in the new week.
      if (weekKey !== currentWeek && weekKey !== addDays(currentWeek, -7)) {
        throw new Error("That hackathon week is over. Start this week's run.");
      }
      const run = buildRun(weekKey);
      const graded = gradePicks(run.map((c) => c.correct), args.picks, [50, 30, 15]);
      if (graded == null) throw new Error("Finish all 20 challenges, then submit.");
      const score = graded;
      const existingRows = await db.select().from(schema.hackathonResults)
        .where(and(eq(schema.hackathonResults.userId, user.id), eq(schema.hackathonResults.weekKey, weekKey)));
      const existing = existingRows[0];
      const grade = hackathonGrade(score);
      const bestScore = Math.max(existing?.bestScore ?? 0, score);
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
      const xpAwarded = !existing
        ? await awardXpOnce(db, user.id, `hackathon:${weekKey}`, "hackathon", Math.min(HACKATHON_XP_BY_GRADE[grade] ?? 120, 300))
        : 0;
      const { board, myRank, totalPlayers } = await hackathonBoard(db, weekKey, user.id);
      return {
        weekKey, resetAt: hackathonResetAt().toISOString(), score, grade,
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
    description: "Finishes a Pro Hackathon run: the server re-runs every challenge check on the submitted texts (comment-only keywords do not pass detection checks; revealing/copying the sample caps that challenge at 40%), saves all-time best, awards XP once. Client-reported scores are not accepted; elapsed time only sets the speed portion within the chosen duration.",
    request: z.object({
      token: tokenSchema,
      submissions: z.array(z.object({
        text: z.string().max(8000),
        tries: z.number().int().min(1).max(50),
        sampleRevealed: z.boolean(),
      })).length(12),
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
      const earned: Record<"tp" | "fp" | "mitre", number> = { tp: 0, fp: 0, mitre: 0 };
      PRO_CHALLENGES.forEach((ch, i) => {
        const sub = args.submissions[i];
        if (!sub) return;
        const passed = runChecks(ch, sub.text);
        const factor = proChallengeFactor(ch, sub.text, sub.sampleRevealed);
        ch.checks.forEach((k, j) => {
          if (passed[j]) earned[k.cat] += (PRO_CHECK_POINTS[i]?.[j] ?? 0) * factor;
        });
      });
      const capped = (cat: "tp" | "fp" | "mitre") => Math.min(PRO_MAX[cat], Math.round(earned[cat]));
      const extraTries = args.submissions.reduce((n, sub) => n + Math.max(0, sub.tries - 1), 0);
      const ratio = args.timeSeconds / Math.max(1, args.durationMinutes * 60);
      const speedBase = ratio <= 1 ? 1 - 0.5 * ratio : Math.max(0, 0.5 - (ratio - 1));
      const speedScore = Math.round(PRO_SPEED_MAX * speedBase * Math.max(0.7, 1 - extraTries * 0.02));
      const score = Math.min(1000, capped("tp") + capped("fp") + capped("mitre") + speedScore);
      const existingRows = await db.select().from(schema.proHackathonResults)
        .where(eq(schema.proHackathonResults.userId, user.id));
      const existing = existingRows[0];
      const grade = hackathonGrade(score);
      const bestScore = Math.max(existing?.bestScore ?? 0, score);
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
      const xpAwarded = !existing
        ? await awardXpOnce(db, user.id, "pro-hackathon:first", "pro-hackathon", Math.min(PRO_HACKATHON_XP_BY_GRADE[grade] ?? 200, 500))
        : 0;
      const { board, myRank, totalPlayers } = await proHackathonBoard(db, user.id);
      return {
        score, grade, bestScore, bestGrade, attempts,
        firstCompletion: !existing, xpAwarded, leaderboard: board, myRank, totalPlayers,
      };
    },
  }),

  submitFlag: defineAction({
    description: "Checks a CSA{...} flag answer on the server against a stored SHA-256 hash (flag answers never ship in the client bundle). Correct flag pays XP once; wrong flag fails with a hint option.",
    request: z.object({ token: tokenSchema, taskId: z.string().trim().min(1).max(60), flag: z.string().trim().min(1).max(120) }),
    response: z.object({ correct: z.boolean(), xpAwarded: z.number(), alreadyDone: z.boolean(), message: z.string() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const task = FLAG_TASKS.find((t) => t.id === args.taskId);
      const hash = FLAG_HASHES[args.taskId];
      if (!task || !hash) throw new Error("That flag task does not exist.");
      const given = createHash("sha256").update(args.flag.trim().toLowerCase()).digest("hex");
      if (given !== hash) {
        return { correct: false, xpAwarded: 0, alreadyDone: false, message: "Wrong flag. Check the evidence again — Hint 1 is free below." };
      }
      const xpAwarded = await awardXpOnce(db, user.id, `flag:${task.id}`, "flag", task.xp);
      return { correct: true, xpAwarded, alreadyDone: xpAwarded === 0, message: xpAwarded > 0 ? `Correct flag! +${xpAwarded} XP` : "Correct flag — already counted, XP paid before." };
    },
  }),

  useHint: defineAction({
    description: "Hint ladder: Hint 1 is free (client text). Hint 2 costs 5 XP, deducted server-side once per question, never below zero; Hint 2 text is server-only.",
    request: z.object({ token: tokenSchema, questionKey: z.string().trim().min(1).max(80), level: z.union([z.literal(1), z.literal(2)]) }),
    response: z.object({ hint: z.string(), xpCharged: z.number(), xpTotal: z.number(), alreadyPaid: z.boolean() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      if (args.level === 1) {
        const task = FLAG_TASKS.find((t) => t.id === args.questionKey);
        const lesson = [...PS_LESSONS, ...CS101_LESSONS].find((l) => l.id === args.questionKey);
        const advLesson = ADV_ALL_LESSONS.find((l) => args.questionKey.startsWith(l.id));
        const advHint = advLesson ? (args.questionKey.endsWith("-quiz") ? advLesson.quiz.hint : advLesson.task.hint) : undefined;
        const careerHint = CAREER_LESSON_MAP.get(args.questionKey)?.lesson.check.hint;
        const hint = task?.hint1 ?? advHint ?? careerHint ?? (lesson && "checks" in lesson ? lesson.checks[0]?.hint : lesson?.check.hint) ?? "Read the lesson summary once more, then look at the evidence line by line.";
        return { hint, xpCharged: 0, xpTotal: await xpTotalOf(db, user.id), alreadyPaid: false };
      }
      const eventKey = `hint2:${args.questionKey}`;
      const existing = await db.select().from(schema.xpEvents)
        .where(and(eq(schema.xpEvents.userId, user.id), eq(schema.xpEvents.eventKey, eventKey)));
      const hint2 = FLAG_HINT2[args.questionKey]
        ?? "Remove the clearly wrong options first. Then match the remaining option to the exact words in the lesson summary — the correct answer repeats the lesson's key term.";
      if (existing[0]) {
        return { hint: hint2, xpCharged: 0, xpTotal: await xpTotalOf(db, user.id), alreadyPaid: true };
      }
      const total = await xpTotalOf(db, user.id);
      if (total < HINT2_COST) {
        throw new Error(`Hint 2 costs ${HINT2_COST} XP and you have ${total} XP. Finish a lesson first, then come back.`);
      }
      await db.insert(schema.xpEvents).values({
        userId: user.id, eventKey, kind: "hint", xp: -HINT2_COST, backfilled: 0, createdAt: new Date(),
      }).onConflictDoNothing();
      return { hint: hint2, xpCharged: HINT2_COST, xpTotal: total - HINT2_COST, alreadyPaid: false };
    },
  }),

  completeCs101Lesson: defineAction({
    description: "Grades a Cyber Security 101 lesson check on the server, enforces sequential unlocking across the 14 sections, marks done, pays 30 XP once.",
    request: z.object({ token: tokenSchema, lessonId: z.string().trim().min(1).max(40), answer: z.number().int().min(0).max(10) }),
    response: z.object({ ok: z.literal(true), xpAwarded: z.number(), lessonsDone: z.number(), lessonsTotal: z.number() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const lesson = CS101_LESSONS.find((l) => l.id === args.lessonId);
      if (!lesson) throw new Error("That Cyber Security 101 lesson does not exist.");
      const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, user.id));
      const done = new Set(rows.filter((r) => r.done === 1 && CS101_LESSON_IDS.has(r.topicId)).map((r) => r.topicId));
      if (!isMasterEmail(user.email) && !cs101Unlocked(lesson.id, done)) throw new Error("This lesson is locked. Finish the previous Cyber Security 101 lesson first.");
      if (args.answer !== lesson.check.correct) throw new Error("Quick check not passed yet. Use a hint, fix the answer, try again.");
      await markLessonDone(db, user.id, lesson.id);
      await markBoundComplete(db, user.id, lesson.id);
      const xpAwarded = await awardLessonXp(db, user.id, lesson.id, 30);
      const after = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, user.id));
      return { ok: true as const, xpAwarded, lessonsDone: after.filter((r) => r.done === 1 && CS101_LESSON_IDS.has(r.topicId)).length, lessonsTotal: CS101_TOTAL };
    },
  }),

  completeCareerLesson: defineAction({
    description: "Grades a Career Skills path lesson check on the server, enforces sequential unlocking inside the path (Master ID bypass), marks done, pays 20 XP once; finishing all 98 Jr Penetration Tester lessons earns the Junior Pentester badge. Certification-prep paths prepare for external exams; this site does not issue those certificates.",
    request: z.object({ token: tokenSchema, lessonId: z.string().trim().min(1).max(60), answer: z.number().int().min(0).max(10) }),
    response: z.object({ ok: z.literal(true), xpAwarded: z.number(), lessonsDone: z.number(), lessonsTotal: z.number(), badgeId: z.string().nullable() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const entry = CAREER_LESSON_MAP.get(args.lessonId);
      if (!entry) throw new Error("That career lesson does not exist.");
      const rows = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, user.id));
      const done = new Set(rows.filter((r) => r.done === 1).map((r) => r.topicId));
      const idx = entry.pathLessons.findIndex((l) => l.id === args.lessonId);
      const prev = entry.pathLessons[idx - 1];
      if (!isMasterEmail(user.email) && idx > 0 && prev && !done.has(prev.id) && !done.has(args.lessonId)) {
        throw new Error("This lesson is locked. Finish the previous lesson in this path first.");
      }
      if (args.answer !== entry.lesson.check.correct) throw new Error("Quick check not passed yet. Use a hint, fix the answer, try again.");
      await markLessonDone(db, user.id, args.lessonId);
      await markBoundComplete(db, user.id, args.lessonId);
      let xpAwarded = await awardLessonXp(db, user.id, args.lessonId, 20);
      const after = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, user.id));
      const doneAfter = new Set(after.filter((r) => r.done === 1).map((r) => r.topicId));
      const lessonsDone = entry.pathLessons.filter((l) => doneAfter.has(l.id)).length;
      let badgeId: string | null = null;
      if (entry.path.id === "jr-pentester" && lessonsDone === entry.pathLessons.length) {
        const inserted = await db.insert(schema.earnedBadges)
          .values({ userId: user.id, badgeId: JR_PENTESTER_BADGE.id, earnedAt: new Date() })
          .onConflictDoNothing().returning();
        if (inserted[0]) {
          xpAwarded += await awardXpOnce(db, user.id, `badge:${JR_PENTESTER_BADGE.id}`, "badge", XP_BY_KIND.badge ?? 25);
          badgeId = JR_PENTESTER_BADGE.id;
        }
      }
      return { ok: true as const, xpAwarded, lessonsDone, lessonsTotal: entry.pathLessons.length, badgeId };
    },
  }),

  completeAdvancedLesson: defineAction({
    description: "Advanced level, all 12 modules (SOC 1-6 + Bug Bounty 1-6): server grades hands-on task + quiz, enforces foundation unlock (Master ID bypass) and sequential lessons, pays lesson XP once; finishing a module pays bonus XP once and earns its badge.",
    request: z.object({ token: tokenSchema, lessonId: z.string().trim().min(1).max(40), taskAnswer: z.number().int().min(0).max(10), quizAnswer: z.number().int().min(0).max(10) }),
    response: z.object({ ok: z.literal(true), xpAwarded: z.number(), lessonsDone: z.number(), lessonsTotal: z.number(), moduleComplete: z.boolean(), badgeId: z.string().nullable() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const lesson = ADV_ALL_LESSONS.find((l) => l.id === args.lessonId);
      if (!lesson) throw new Error("That Advanced lesson does not exist.");
      const done = await allDoneIdsOf(db, user.id);
      const master = isMasterEmail(user.email);
      if (!master && !advancedFoundation(done).unlocked) {
        throw new Error("Advanced level is locked. Finish a foundation path first: Pre Security, Cyber Security 101, or SOC Foundation Weeks 1-5.");
      }
      if (!master && !advLessonUnlocked(lesson.id, done)) {
        throw new Error("This lesson is locked. Finish the previous Advanced lesson first.");
      }
      if (args.taskAnswer !== lesson.task.correct) throw new Error("Hands-on task not correct yet. Read the sample logs again, use Hint 1 (free), and retry.");
      if (args.quizAnswer !== lesson.quiz.correct) throw new Error("Quiz not passed yet. Use a hint, fix the answer, try again.");
      await markLessonDone(db, user.id, lesson.id);
      await markBoundComplete(db, user.id, lesson.id);
      let xpAwarded = await awardLessonXp(db, user.id, lesson.id, ADV_LESSON_XP);
      const after = await allDoneIdsOf(db, user.id);
      const moduleId = advModuleOfLesson(lesson.id) ?? "adv-soc-m1";
      const moduleLessons = ADV_MODULE_LESSONS[moduleId] ?? [];
      const moduleComplete = moduleLessons.length > 0 && moduleLessons.every((l) => after.has(l.id));
      let badgeId: string | null = null;
      if (moduleComplete) {
        const badge = ADV_MODULE_BADGES[moduleId];
        xpAwarded += await awardXpOnce(db, user.id, `module:${moduleId}`, "advanced-module", ADV_MODULE_XP);
        if (badge) {
          const inserted = await db.insert(schema.earnedBadges)
            .values({ userId: user.id, badgeId: badge.id, earnedAt: new Date() })
            .onConflictDoNothing().returning();
          if (inserted[0]) xpAwarded += await awardXpOnce(db, user.id, `badge:${badge.id}`, "badge", XP_BY_KIND.badge ?? 25);
          badgeId = badge.id;
        }
      }
      return { ok: true as const, xpAwarded, lessonsDone: ADV_ALL_LESSONS.filter((l) => after.has(l.id)).length, lessonsTotal: ADV_TOTAL_BUILT, moduleComplete, badgeId };
    },
  }),

  submitSocShift: defineAction({
    description: "SOC Simulator: server grades a timed alert-triage shift (verdict + severity + next step per fake alert), keeps best score, pays XP once per IST day scaled by score so it cannot be farmed.",
    request: z.object({
      token: tokenSchema,
      answers: z.array(z.object({ alertId: z.string().trim().min(1).max(30), verdict: z.number().int().min(0).max(1), severity: z.number().int().min(0).max(3), nextStep: z.number().int().min(0).max(3) })).min(1).max(30),
      timeSeconds: z.number().int().min(0).max(3600),
    }),
    response: z.object({
      score: z.number(), maxScore: z.number(), percent: z.number(), grade: z.string(),
      bestScore: z.number(), attempts: z.number(), xpAwarded: z.number(),
      results: z.array(z.object({ alertId: z.string(), verdictOk: z.boolean(), severityOk: z.boolean(), nextStepOk: z.boolean(), points: z.number(), why: z.string() })),
      report: z.string(),
    }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      let score = 0;
      const results = SIM_ALERTS.map((alert) => {
        const a = args.answers.find((x) => x.alertId === alert.id);
        const key = SIM_ANSWERS[alert.id];
        const verdictOk = !!a && !!key && a.verdict === key.verdict;
        const severityOk = !!a && !!key && Math.abs(a.severity - key.severity) <= 1;
        const nextStepOk = !!a && !!key && a.nextStep === key.nextStep;
        const points = (verdictOk ? 5 : 0) + (severityOk ? 2 : 0) + (nextStepOk ? 3 : 0);
        score += points;
        return { alertId: alert.id, verdictOk, severityOk, nextStepOk, points, why: key?.why ?? "" };
      });
      const maxScore = SIM_ALERTS.length * 10;
      const percent = Math.round((score / maxScore) * 100);
      const grade = percent >= 90 ? "Shift Star" : percent >= 75 ? "Strong Analyst" : percent >= 55 ? "Getting Ready" : "Keep Practising";
      const existingRows = await db.select().from(schema.missionResults)
        .where(and(eq(schema.missionResults.userId, user.id), eq(schema.missionResults.missionId, "soc-simulator")));
      const existing = existingRows[0];
      const bestScore = Math.max(existing?.bestScore ?? 0, percent);
      const attempts = (existing?.attempts ?? 0) + 1;
      const now = new Date();
      await db.insert(schema.missionResults).values({
        userId: user.id, missionId: "soc-simulator", bestScore, bestGrade: grade, attempts,
        bestTimeSeconds: existing?.bestTimeSeconds == null ? args.timeSeconds : Math.min(existing.bestTimeSeconds, args.timeSeconds),
        completedAt: existing?.completedAt ?? now, updatedAt: now,
      }).onConflictDoUpdate({
        target: [schema.missionResults.userId, schema.missionResults.missionId],
        set: { bestScore, bestGrade: grade, attempts, updatedAt: now },
      });
      const xpAwarded = await awardXpOnce(db, user.id, `soc-sim:${istToday()}`, "soc-simulator", Math.max(10, Math.round(percent / 2)));
      const verdictHits = results.filter((r) => r.verdictOk).length;
      const report = percent >= 75
        ? `Strong shift. You called ${verdictHits}/${SIM_ALERTS.length} verdicts right. Next: try SOC Level 2 career lessons and harder triage.`
        : percent >= 55
          ? `Good start. You called ${verdictHits}/${SIM_ALERTS.length} verdicts right. Read each 'why' line, then run the shift again tomorrow for XP.`
          : `Keep practising. You called ${verdictHits}/${SIM_ALERTS.length} verdicts right. Revise Pre Security Attacks & Defenses, then try again.`;
      return { score, maxScore, percent, grade, bestScore, attempts, xpAwarded, results, report };
    },
  }),

  setProfileSharing: defineAction({
    description: "Owner control for the public learner profile: enable/disable the share link, optionally regenerate it. Public page shows paths, badges, certificates and streak — never the email.",
    request: z.object({ token: tokenSchema, enabled: z.boolean(), regenerate: z.boolean().default(false) }),
    response: z.object({ enabled: z.boolean(), shareId: z.string() }),
    async handler(db: Db, args) {
      const { user } = await requireUser(db, args.token);
      const rows = await db.select().from(schema.profileShares).where(eq(schema.profileShares.userId, user.id));
      const shareId = !rows[0] || args.regenerate ? randomBytes(9).toString("base64url") : rows[0].shareId;
      await db.insert(schema.profileShares).values({ userId: user.id, shareId, enabled: args.enabled ? 1 : 0, updatedAt: new Date() })
        .onConflictDoUpdate({ target: schema.profileShares.userId, set: { shareId, enabled: args.enabled ? 1 : 0, updatedAt: new Date() } });
      return { enabled: args.enabled, shareId };
    },
  }),

  getPublicProfile: defineAction({
    description: "Public learner profile by share link (opt-in only). Returns name, Master ID flag, level/XP, streak, path progress, badges and certificates. Never returns email or account data.",
    request: z.object({ shareId: z.string().trim().min(6).max(60) }),
    response: z.object({
      name: z.string(), isMaster: z.boolean(), avatarId: z.string(),
      level: z.number(), levelTitle: z.string(), xpTotal: z.number(), streakDays: z.number(),
      paths: z.array(z.object({ label: z.string(), done: z.number(), total: z.number(), percent: z.number() })),
      badges: z.array(z.string()), certificates: z.array(z.string()), flagsDone: z.number(),
      socSimulatorBest: z.number(),
    }),
    async handler(db: Db, args) {
      const shareRows = await db.select().from(schema.profileShares)
        .where(and(eq(schema.profileShares.shareId, args.shareId), eq(schema.profileShares.enabled, 1)));
      const share = shareRows[0];
      if (!share) throw new Error("This profile link is off or does not exist.");
      const userRows = await db.select().from(schema.users).where(eq(schema.users.id, share.userId));
      const owner = userRows[0];
      if (!owner) throw new Error("This profile link is off or does not exist.");
      await syncBoundCompletions(db, owner.id);
      const progress = await db.select().from(schema.topicProgress).where(eq(schema.topicProgress.userId, owner.id));
      const done = new Set(progress.filter((r) => r.done === 1).map((r) => r.topicId));
      const xp = await xpTotalOf(db, owner.id);
      const lvl = levelOf(xp);
      const sessions = await db.select().from(schema.studySessions).where(eq(schema.studySessions.userId, owner.id));
      const days = new Set(sessions.map((s) => s.date));
      let streak = 0;
      const cursor = new Date(`${istToday()}T00:00:00Z`);
      if (!days.has(istToday())) cursor.setUTCDate(cursor.getUTCDate() - 1);
      while (days.has(cursor.toISOString().slice(0, 10))) { streak += 1; cursor.setUTCDate(cursor.getUTCDate() - 1); }
      const badgeRows = await db.select().from(schema.earnedBadges).where(eq(schema.earnedBadges.userId, owner.id));
      const certs = (await certDefsFor(db, owner.id)).filter((c) => c.eligible).map((c) => c.title);
      const xpRows = await db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, owner.id));
      const missionRows = await db.select().from(schema.missionResults)
        .where(and(eq(schema.missionResults.userId, owner.id), eq(schema.missionResults.missionId, "soc-simulator")));
      const pathOf = (label: string, ids: string[]) => {
        const d = ids.filter((id) => done.has(id)).length;
        return { label, done: d, total: ids.length, percent: ids.length ? Math.round((d / ids.length) * 100) : 0 };
      };
      return {
        name: owner.name, isMaster: isMasterEmail(owner.email), avatarId: owner.avatarId,
        level: lvl.level, levelTitle: lvl.title, xpTotal: xp, streakDays: streak,
        paths: [
          pathOf("SOC Analyst", ALL_TOPICS.map((t) => t.id)),
          pathOf("Bug Bounty", [...BB_ALL_LESSONS.map((l) => l.id), ...BB_ADV_TOPIC_NUM.keys()]),
          pathOf("Pre Security", PS_LESSONS.map((l) => l.id)),
          pathOf("Cyber Security 101", CS101_LESSONS.map((l) => l.id)),
          ...CAREER_PATHS.map((cp) => pathOf(cp.title, cp.sections.flatMap((sec) => sec.lessons.map((l) => l.id)))),
        ],
        badges: badgeRows.map((b) => b.badgeId),
        certificates: certs,
        flagsDone: xpRows.filter((r) => r.kind === "flag").length,
        socSimulatorBest: missionRows[0]?.bestScore ?? 0,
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
      } catch (err) {
        // No key, API down, timeout, blocked reply: offline tutor answers.
        // Log the reason (never the key or the question) for diagnosis.
        console.error("tutor fallback:", err instanceof Error ? err.message : "unknown error");
        answer = offlineTutorAnswer(args.question);
        mode = "offline";
      }
      // Offline answers are free: refund the reserved slot so only real AI
      // answers count toward the daily limit.
      let usedFinal = used;
      if (mode === "offline") {
        const refunded = await db.update(schema.aiTutorUsage)
          .set({ count: sql`GREATEST(${schema.aiTutorUsage.count} - 1, 0)`, updatedAt: new Date() })
          .where(and(eq(schema.aiTutorUsage.userId, user.id), eq(schema.aiTutorUsage.usageDate, today)))
          .returning();
        usedFinal = refunded[0]?.count ?? Math.max(0, used - 1);
      }
      return { answer, mode, remainingToday: Math.max(0, TUTOR_DAILY_LIMIT - usedFinal), dailyLimit: TUTOR_DAILY_LIMIT };
    },
  }),
};

export type ActionName = keyof typeof Actions;
