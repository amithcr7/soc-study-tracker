/* End-to-end smoke test against an embedded Postgres (PGlite — real
   Postgres compiled to WASM), driving the exact fetch handler the Render
   service runs. Run: bun run test
   Covers: health, register (+recovery code), login, progress, per-user
   isolation, wrong password, forgot-password reset, old password/code
   rejection, static client serving. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { join } from "node:path";
import { createApp } from "../server/src/app";
import { migrate, type Db } from "../server/src/db";
import * as schema from "../server/src/schema";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ FAIL: ${name} ${extra}`); }
}

const client = new PGlite();
const db = drizzle(client, { schema }) as unknown as Db;
await migrate(db);
await migrate(db); // idempotent: second boot must not error
console.log("migrations ran twice (idempotent) ✓");

const app = createApp(db, join(import.meta.dir, "../client/dist"));
const call = async (action: string, args: unknown) => {
  const res = await app(new Request("http://test/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  }));
  return { status: res.status, body: (await res.json()) as Record<string, any> };
};

// Health + static
const health = await app(new Request("http://test/healthz"));
check("GET /healthz ok", health.status === 200 && (await health.json()).ok === true);
const home = await app(new Request("http://test/"));
const homeText = await home.text();
check("GET / serves built client", home.status === 200 && homeText.includes("SOCShield Academy"));
const spa = await app(new Request("http://test/some/deep/route"));
check("SPA fallback serves index.html", spa.status === 200 && (await spa.text()).includes("SOCShield Academy"));

// Register A
const regA = await call("register", { name: "Amith", email: "amith@example.com", password: "password-a1" });
check("register A succeeds", regA.status === 200 && typeof regA.body.token === "string", JSON.stringify(regA.body));
check("register A issues recovery code XXXX-XXXX-XXXX", /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(regA.body.recoveryCode ?? ""));
const tokenA: string = regA.body.token;
const codeA: string = regA.body.recoveryCode;

const dup = await call("register", { name: "Copy", email: "amith@example.com", password: "password-x1" });
check("duplicate email rejected", dup.status === 400 && /already registered/.test(dup.body.error ?? ""));

// Progress for A
const setDone = await call("setTopicDone", { token: tokenA, topicId: "w1t1", done: true });
check("setTopicDone ok", setDone.status === 200 && setDone.body.ok === true);
await call("awardXp", { token: tokenA, events: [{ eventKey: "lesson:w1t1", kind: "lesson" }] });
await call("logSession", { token: tokenA, date: "2026-12-23", minutes: 90, kind: "learn", topic: "OSI", note: "" });
const stateA = await call("getState", { token: tokenA });
check("getState A shows lesson done", stateA.body.doneTopicIds?.includes("w1t1"));
check("getState A shows 50 XP", stateA.body.xpTotal === 50, `xp=${stateA.body.xpTotal}`);
check("getState A shows 1 session", stateA.body.sessions?.length === 1);
check("getState A user is Amith", stateA.body.user?.name === "Amith");

// Register B — isolation
const regB = await call("register", { name: "Priya", email: "priya@example.com", password: "password-b1" });
check("register B succeeds", regB.status === 200);
const stateB = await call("getState", { token: regB.body.token });
check("getState B has zero progress", stateB.body.doneTopicIds?.length === 0 && stateB.body.xpTotal === 0 && stateB.body.sessions?.length === 0);
check("getState B user is Priya", stateB.body.user?.name === "Priya");

// Wrong password + validation
const wrong = await call("login", { email: "amith@example.com", password: "wrong-password" });
check("wrong password rejected", wrong.status === 400 && /Email or password is wrong/.test(wrong.body.error ?? ""));
const badEmail = await call("login", { email: "not-an-email", password: "whatever1" });
check("invalid email gives friendly zod error", badEmail.status === 400 && /correct email/.test(badEmail.body.error ?? ""));
const noAuth = await call("getState", { token: "x".repeat(30) });
check("bad token rejected", noAuth.status === 400 && /Please login again/.test(noAuth.body.error ?? ""));

// Login A again
const loginA = await call("login", { email: "amith@example.com", password: "password-a1" });
check("login A succeeds", loginA.status === 200 && typeof loginA.body.token === "string");

// Forgot password: wrong code, then correct code (lowercase, no hyphens)
const badReset = await call("resetPasswordWithRecoveryCode", { email: "amith@example.com", recoveryCode: "AAAA-AAAA-AAAA", newPassword: "new-password-a2" });
check("reset with wrong code rejected (generic)", badReset.status === 400 && /Email or recovery code is wrong/.test(badReset.body.error ?? ""));
const reset = await call("resetPasswordWithRecoveryCode", { email: "amith@example.com", recoveryCode: codeA.toLowerCase().replace(/-/g, ""), newPassword: "new-password-a2" });
check("reset with correct code succeeds + new code issued", reset.status === 200 && /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(reset.body.recoveryCode ?? "") && reset.body.recoveryCode !== codeA);
const oldPw = await call("login", { email: "amith@example.com", password: "password-a1" });
check("old password fails after reset", oldPw.status === 400);
const newPw = await call("login", { email: "amith@example.com", password: "new-password-a2" });
check("new password works after reset", newPw.status === 200);
const reuse = await call("resetPasswordWithRecoveryCode", { email: "amith@example.com", recoveryCode: codeA, newPassword: "another-pass-3" });
check("old recovery code cannot be reused", reuse.status === 400);
const stateAfter = await call("getState", { token: newPw.body.token });
check("progress survives password reset", stateAfter.body.doneTopicIds?.includes("w1t1") && stateAfter.body.xpTotal === 50);
const oldSession = await call("getState", { token: tokenA });
check("reset logged out old sessions", oldSession.status === 400);

// Boss result + quest + badges quick pass
const boss = await call("recordBossResult", { token: newPw.body.token, week: 1, score: 17 });
check("boss pass recorded with 150 XP", boss.body.passed === true && boss.body.xpAwarded === 150, JSON.stringify(boss.body));
const quest = await call("completeDailyQuest", { token: newPw.body.token, date: "2026-12-23", questId: "lesson-1" });
check("daily quest awards 75 XP", quest.body.completed === true && quest.body.xpAwarded === 75);
const badges = await call("awardBadges", { token: newPw.body.token, badgeIds: ["first-step"] });
check("badge awarded", badges.body.newlyAwarded?.includes("first-step"));

// Email password reset (Brevo mocked — no real key, no real email)
delete process.env.BREVO_API_KEY;
delete process.env.BREVO_SENDER_EMAIL;
const noBrevo = await call("requestEmailResetCode", { email: "amith@example.com" });
check("email reset without Brevo env gives friendly setup error", noBrevo.status === 400 && /not set up yet/.test(noBrevo.body.error ?? "") && /recovery code/.test(noBrevo.body.error ?? ""));

process.env.BREVO_API_KEY = "test-brevo-key-not-real";
process.env.BREVO_SENDER_EMAIL = "sender@example.com";
const sentEmails: { url: string; headers: Record<string, string>; body: any }[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: any, init: any) => {
  sentEmails.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
  return new Response(JSON.stringify({ messageId: "test" }), { status: 201 });
}) as typeof fetch;
const codeFromEmail = (i: number) => (sentEmails[i]?.body.textContent as string).match(/code is: (\d{6})/)?.[1] ?? "";

const reqA = await call("requestEmailResetCode", { email: "amith@example.com" });
check("email code request generic ok", reqA.status === 200 && /If this email has an account, we sent/.test(reqA.body.message ?? ""));
check("Brevo API called with api-key header + sender", sentEmails.length === 1
  && sentEmails[0]?.url === "https://api.brevo.com/v3/smtp/email"
  && sentEmails[0]?.headers["api-key"] === "test-brevo-key-not-real"
  && sentEmails[0]?.body.sender?.name === "SOCShield Academy"
  && sentEmails[0]?.body.sender?.email === "sender@example.com"
  && sentEmails[0]?.body.to?.[0]?.email === "amith@example.com");
const emailCodeA = codeFromEmail(0);
check("emailed code is 6 digits", /^\d{6}$/.test(emailCodeA));
const storedRows = (await client.query("SELECT code_hash, attempts, used_at FROM email_reset_codes ORDER BY id DESC LIMIT 1")).rows as Record<string, any>[];
check("only salted hash of email code stored", typeof storedRows[0]?.code_hash === "string"
  && storedRows[0].code_hash.startsWith("pbkdf2$") && !storedRows[0].code_hash.includes(emailCodeA));

const reqUnknown = await call("requestEmailResetCode", { email: "nobody@example.com" });
check("unknown email gets same generic reply, no email sent", reqUnknown.status === 200
  && reqUnknown.body.message === reqA.body.message && sentEmails.length === 1);

// Wrong tries lock the code (user B, so A's code stays usable)
await call("requestEmailResetCode", { email: "priya@example.com" });
const emailCodeB = codeFromEmail(1);
const wrongCodeB = emailCodeB === "000000" ? "111111" : "000000";
let lastWrong: any;
for (let i = 0; i < 5; i++) {
  lastWrong = await call("resetPasswordWithEmailCode", { email: "priya@example.com", code: wrongCodeB, newPassword: "hacked-pass-1" });
}
check("5 wrong email-code tries lock the code", lastWrong.status === 400 && /Too many wrong tries/.test(lastWrong.body.error ?? ""));
const lockedCorrect = await call("resetPasswordWithEmailCode", { email: "priya@example.com", code: emailCodeB, newPassword: "hacked-pass-1" });
check("correct code rejected after lock", lockedCorrect.status === 400);

// A: one wrong try, then correct code resets
const wrongCodeA = emailCodeA === "000000" ? "111111" : "000000";
const wrongA = await call("resetPasswordWithEmailCode", { email: "amith@example.com", code: wrongCodeA, newPassword: "email-password-a3" });
check("wrong email code rejected (generic)", wrongA.status === 400 && /wrong or expired/.test(wrongA.body.error ?? ""));
const emailReset = await call("resetPasswordWithEmailCode", { email: "amith@example.com", code: emailCodeA, newPassword: "email-password-a3" });
check("correct email code resets + new recovery code issued", emailReset.status === 200
  && /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(emailReset.body.recoveryCode ?? ""));
const oldPw2 = await call("login", { email: "amith@example.com", password: "new-password-a2" });
check("old password fails after email reset", oldPw2.status === 400);
const newPw2 = await call("login", { email: "amith@example.com", password: "email-password-a3" });
check("new password works after email reset", newPw2.status === 200);
const reuseEmail = await call("resetPasswordWithEmailCode", { email: "amith@example.com", code: emailCodeA, newPassword: "another-pass-4" });
check("email code cannot be reused", reuseEmail.status === 400);
const sessionBeforeEmailReset = await call("getState", { token: newPw.body.token });
check("email reset logged out old sessions", sessionBeforeEmailReset.status === 400);

// Expired code fails
await call("requestEmailResetCode", { email: "amith@example.com" });
const expiredCode = codeFromEmail(2);
await client.query("UPDATE email_reset_codes SET expires_at = now() - interval '1 minute' WHERE id = (SELECT max(id) FROM email_reset_codes)");
const expiredTry = await call("resetPasswordWithEmailCode", { email: "amith@example.com", code: expiredCode, newPassword: "another-pass-5" });
check("expired email code rejected", expiredTry.status === 400 && /wrong or expired/.test(expiredTry.body.error ?? ""));

// Rate limit: A has asked 2 times this hour; 3rd ok, 4th blocked
const reqA3 = await call("requestEmailResetCode", { email: "amith@example.com" });
check("3rd email code request in an hour ok", reqA3.status === 200);
const reqA4 = await call("requestEmailResetCode", { email: "amith@example.com" });
check("4th email code request in an hour rate-limited", reqA4.status === 400 && /Too many codes/.test(reqA4.body.error ?? ""));

globalThis.fetch = realFetch;
delete process.env.BREVO_API_KEY;
delete process.env.BREVO_SENDER_EMAIL;

await client.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
