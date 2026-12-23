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
check("GET / serves built client", home.status === 200 && homeText.includes("SOC Study Tracker"));
const spa = await app(new Request("http://test/some/deep/route"));
check("SPA fallback serves index.html", spa.status === 200 && (await spa.text()).includes("SOC Study Tracker"));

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

await client.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
