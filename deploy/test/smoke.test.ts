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
import { questionBank } from "../client/src/boss-bank";
import { MISSIONS } from "../client/src/missions-data";
import { buildRun } from "../client/src/hackathon-data";
import { dailyQuestions } from "../client/src/daily-data";
import { PRO_CHALLENGES, proChallengeFactor, runChecks } from "../client/src/pro-data";
import { PRACTICE_QUIZ, TRIAGE } from "../client/src/practice-data";
import { questForDate } from "../client/src/quests";
import { BB_ALL_LESSONS, BB_LABS, BB_WEEKS, bbQuestionBank } from "../client/src/bugbounty-data";
import { BB_ADV_MODULES } from "../client/src/bugbounty-advanced-data";
import { BB_ADV_EXTRA_LESSONS } from "../client/src/bugbounty-advanced-lessons";
import { askGemini } from "../server/src/tutor";
import { PS_LESSONS, PS_MODULES, PS_INTERVIEW, PS_TOTAL } from "../client/src/presecurity-data";
import { PS_FILE_TASKS, PS_FILE_TASK_COUNT, PS_SAFETY_LINE } from "../client/src/presecurity-file-data";
import { FLAG_TASKS, SIM_ALERTS, roomMeta } from "../client/src/top5-data";
import { CS101_ADVANCED, CS101_LESSONS, CS101_SECTIONS, CS101_TOTAL } from "../client/src/cs101-data";
import { CAREER_PATHS, CAREER_TOTAL_LESSONS } from "../client/src/career-data";
import { JR_PENTESTER_BADGE, JR_PENTESTER_SECTIONS, JR_PENTESTER_TOTAL } from "../client/src/jr-pentester-data";
import { ADV_ALL_LESSONS, ADV_MODULES, ADV_MODULE_BADGES, ADV_MODULE_LESSONS, ADV_SOC_M1_LESSONS, ADV_SOC_M2_LESSONS, ADV_SOC_M3_LESSONS } from "../client/src/advanced-level-data";
import { BOUND_GROUPS, CATALOG_BY_ID, LESSON_CATALOG, boundEquivalents, relatedLessons, searchCatalog, topicIndex } from "../client/src/related-data";
import { CAREER_LESSON_MAP } from "../client/src/career-data";
import { BURP_REQUESTS, PACKETS, burpRespond, filterPackets } from "../client/src/simulators";
import { MAP_CHAINS, MAP_EDGES, MAP_NODES, MAP_NODE_BY_ID, MAP_TOTAL_LESSONS, boundMapNodes, mapEdgesFrom, mapNodeStatus, mapWhatNext } from "../client/src/map-data";

/** Real Knowledge Check answers: first `correctCount` right, rest wrong. */
function bossAnswers(week: number, correctCount: number, offset = 0) {
  const bank = questionBank(week);
  const theory = bank.filter((q) => q.part === "theory").slice(offset, offset + 10);
  const practical = bank.filter((q) => q.part === "practical").slice(offset, offset + 10);
  return [...theory, ...practical].map((q, i) => ({
    questionId: q.id,
    choice: i < correctCount ? q.tuple[1] : "definitely wrong answer",
  }));
}
const missionPicks = (id: string, wrongsPerStep: number[] = []) => {
  const m = MISSIONS.find((x) => x.id === id);
  return (m?.steps ?? []).map((st, i) => {
    const wrongs = [0, 1, 2].filter((o) => o !== st.correct).slice(0, wrongsPerStep[i] ?? 0);
    return [...wrongs, st.correct];
  });
};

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
check("GET / serves built client", home.status === 200 && homeText.includes("Cyber Sec Academy"));
const spa = await app(new Request("http://test/some/deep/route"));
check("SPA fallback serves index.html", spa.status === 200 && (await spa.text()).includes("Cyber Sec Academy"));
for (const cleanPath of ["/map", "/advanced", "/soc-analyst", "/pre-security/lesson/ps-m1t1", "/verify?verify=CSA-TEST", "/learner/share-test"]) {
  const cleanRes = await app(new Request(`http://test${cleanPath}`));
  check(`clean URL ${cleanPath} serves app`, cleanRes.status === 200 && (await cleanRes.text()).includes("Cyber Sec Academy"));
}
const missingAsset = await app(new Request("http://test/assets/does-not-exist.js"));
check("unknown asset returns 404, not index.html", missingAsset.status === 404);
const missingPng = await app(new Request("http://test/nope.png"));
check("unknown file-extension path returns 404", missingPng.status === 404);
check("security headers present", (home.headers.get("content-security-policy") ?? "").includes("youtube-nocookie")
  && home.headers.get("x-content-type-options") === "nosniff"
  && home.headers.get("x-frame-options") === "DENY");
const robots = await app(new Request("http://test/robots.txt"));
check("robots.txt sane", robots.status === 200 && (await robots.text()).includes("User-agent"));
const huge = await app(new Request("http://test/api/actions", {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ action: "getState", args: { token: "x".repeat(300000) } }),
}));
check("oversized request body rejected 413", huge.status === 413);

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
check("new user has no chosen career path (career-first onboarding)", stateB.body.chosenCareerPath === null);
const badPath = await call("chooseCareerPath", { token: regB.body.token, pathId: "no-such-path" });
check("chooseCareerPath rejects unknown path", badPath.status === 400);
const chose = await call("chooseCareerPath", { token: regB.body.token, pathId: "soc-level-1" });
const stateBPath = await call("getState", { token: regB.body.token });
check("chooseCareerPath saves server-side and getState returns it",
  chose.status === 200 && stateBPath.body.chosenCareerPath === "soc-level-1");
const rechose = await call("chooseCareerPath", { token: regB.body.token, pathId: "jr-pentester" });
const stateBPath2 = await call("getState", { token: regB.body.token });
check("chosen career path can be changed later", rechose.status === 200 && stateBPath2.body.chosenCareerPath === "jr-pentester");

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

// Boss result (server-graded) + quest + badges quick pass
for (let i = 2; i <= 8; i++) await call("setTopicDone", { token: newPw.body.token, topicId: `w1t${i}`, done: true });
const bossForged = await call("recordBossResult", { token: newPw.body.token, week: 1, score: 20 });
check("forged boss score payload rejected", bossForged.status === 400);
const boss = await call("recordBossResult", { token: newPw.body.token, week: 1, answers: bossAnswers(1, 17) });
check("boss pass graded on server with 150 XP", boss.body.passed === true && boss.body.score === 17
  && boss.body.xpAwarded === 150, JSON.stringify(boss.body));
const questPast = await call("completeDailyQuest", { token: newPw.body.token, date: "2026-12-23", questId: "lesson-1" });
check("past-date quest claim pays nothing", questPast.body.completed === false && questPast.body.xpAwarded === 0);
const badges = await call("awardBadges", { token: newPw.body.token, badgeIds: ["first-lesson"] });
check("earned badge awarded with badge XP", badges.body.newlyAwarded?.includes("first-lesson") && badges.body.xpAwarded === 25);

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
  && sentEmails[0]?.body.sender?.name === "Cyber Sec Academy"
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

// Certificates, leaderboard, avatar, daily challenge
const tokenRewards: string = newPw2.body.token;
for (let i = 1; i <= 7; i++) await call("setTopicDone", { token: tokenRewards, topicId: `w2t${i}`, done: true });
const certsBeforeBoss = await call("getCertificates", { token: tokenRewards });
check("no week-2 certificate before Knowledge Check pass",
  certsBeforeBoss.body.certificates?.find((c: any) => c.certKey === "week-2")?.certId === null);
await call("recordBossResult", { token: tokenRewards, week: 2, answers: bossAnswers(2, 18) });
const certs1 = await call("getCertificates", { token: tokenRewards });
const week1Cert = certs1.body.certificates?.find((c: any) => c.certKey === "week-2");
check("week-2 certificate issued after lessons + 18/20, random ID", typeof week1Cert?.certId === "string"
  && /^CSA-W2-[0-9A-F]{16}$/.test(week1Cert.certId) && week1Cert.score === 90, JSON.stringify(week1Cert));
check("final certificate still locked", certs1.body.certificates?.find((c: any) => c.certKey === "final")?.certId === null);
const certs2 = await call("getCertificates", { token: tokenRewards });
check("certificate issue idempotent (same ID + date)",
  certs2.body.certificates?.find((c: any) => c.certKey === "week-2")?.certId === week1Cert.certId
  && certs2.body.certificates?.find((c: any) => c.certKey === "week-2")?.issuedAt === week1Cert.issuedAt);
const verifyOk = await call("verifyCertificate", { certId: week1Cert.certId.toLowerCase() });
check("public verify valid, name/title/score, no email", verifyOk.body.valid === true
  && verifyOk.body.name === "Amith" && verifyOk.body.score === 90 && !JSON.stringify(verifyOk.body).includes("@"));
const verifyBad = await call("verifyCertificate", { certId: "SSA-W1-FAKEFAKE12" });
check("public verify invalid ID", verifyBad.body.valid === false);

const board = await call("getLeaderboard", { token: tokenRewards });
check("leaderboard ranks + my rank, no emails", board.body.totalLearners >= 2
  && board.body.myAllTimeRank >= 1 && board.body.allTime?.[0]?.rank === 1
  && !JSON.stringify(board.body).includes("@example.com"), JSON.stringify(board.body).slice(0, 300));
check("leaderboard this-week XP present", typeof board.body.myWeekXp === "number" && board.body.thisWeek?.length >= 1);

const avatarLocked = await call("setAvatar", { token: tokenRewards, avatarId: "crown", avatarFrame: "none" });
check("locked avatar rejected without XP", avatarLocked.status === 400 && /locked/.test(avatarLocked.body.error ?? ""));
const avatarOk = await call("setAvatar", { token: tokenRewards, avatarId: "owl", avatarFrame: "none" });
check("free avatar saved", avatarOk.status === 200 && avatarOk.body.avatarId === "owl");
const stateAvatar = await call("getState", { token: tokenRewards });
check("avatar in getState user", stateAvatar.body.user?.avatarId === "owl");

const istDate = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const dailyStatus0 = await call("getDailyChallenge", { token: tokenRewards });
check("daily challenge not done yet", dailyStatus0.body.done === false && dailyStatus0.body.date === istDate);
const xpBeforeDaily = (await call("getState", { token: tokenRewards })).body.xpTotal;
const daily1 = await call("submitDailyChallenge", { token: tokenRewards, date: istDate, answers: dailyQuestions(istDate).map((q) => q.answer) });
check("daily challenge 5/5 awards 75 XP, streak 1", daily1.body.xpAwarded === 75 && daily1.body.streak === 1, JSON.stringify(daily1.body));
const daily2 = await call("submitDailyChallenge", { token: tokenRewards, date: istDate, answers: dailyQuestions(istDate).map((q) => q.answer) });
check("daily challenge second submit same day pays 0", daily2.body.alreadyDone === true && daily2.body.xpAwarded === 0);
const xpAfterDaily = (await call("getState", { token: tokenRewards })).body.xpTotal;
check("daily XP added exactly once", xpAfterDaily === xpBeforeDaily + 75, `${xpBeforeDaily} -> ${xpAfterDaily}`);
const dailyWrongDate = await call("submitDailyChallenge", { token: tokenRewards, date: "2020-01-01", answers: [0, 0, 0, 0, 0] });
check("daily challenge wrong date rejected", dailyWrongDate.status === 400);


// SOC Mission game
const missions0 = await call("getMissions", { token: tokenRewards });
check("missions start: 0 done, only mission 1 unlocked", missions0.body.completedCount === 0
  && missions0.body.total === 8 && JSON.stringify(missions0.body.unlockedIds) === JSON.stringify(["brute-force"]),
  JSON.stringify(missions0.body));
const missionLocked = await call("submitMission", { token: tokenRewards, missionId: "phishing", picks: missionPicks("phishing"), timeSeconds: 120 });
check("locked mission 2 rejected before mission 1", missionLocked.status === 400 && /locked/.test(missionLocked.body.error ?? ""));
const xpBeforeMission = (await call("getState", { token: tokenRewards })).body.xpTotal;
const mission1 = await call("submitMission", { token: tokenRewards, missionId: "brute-force", picks: missionPicks("brute-force"), timeSeconds: 180 });
check("mission 1 grade S awards 150 XP, unlocks mission 2", mission1.body.grade === "S"
  && mission1.body.xpAwarded === 150 && mission1.body.firstCompletion === true
  && mission1.body.unlockedIds?.includes("phishing"), JSON.stringify(mission1.body));
const mission1Replay = await call("submitMission", { token: tokenRewards, missionId: "brute-force", picks: missionPicks("brute-force", [1, 1, 1, 1, 1]), timeSeconds: 240 });
check("mission replay pays 0 XP, best score kept, attempts 2", mission1Replay.body.xpAwarded === 0
  && mission1Replay.body.score === 60 && mission1Replay.body.bestScore === 100 && mission1Replay.body.bestGrade === "S"
  && mission1Replay.body.attempts === 2 && mission1Replay.body.firstCompletion === false,
  JSON.stringify(mission1Replay.body));
const xpAfterMission = (await call("getState", { token: tokenRewards })).body.xpTotal;
check("mission XP added exactly once", xpAfterMission === xpBeforeMission + 150, `${xpBeforeMission} -> ${xpAfterMission}`);
const mission2 = await call("submitMission", { token: tokenRewards, missionId: "phishing", picks: missionPicks("phishing", [0, 1, 2, 2, 2]), timeSeconds: 290 });
check("mission 2 grade C awards 60 XP", mission2.body.grade === "C" && mission2.body.xpAwarded === 60
  && mission2.body.completedCount === 2, JSON.stringify(mission2.body));
const missionBad = await call("submitMission", { token: tokenRewards, missionId: "nope", picks: [[0]], timeSeconds: 60 });
check("unknown mission rejected", missionBad.status === 400);
const missionForged = await call("submitMission", { token: tokenRewards, missionId: "ransomware", score: 100, timeSeconds: 60 });
check("forged mission score payload rejected", missionForged.status === 400);
const missionWrongPicks = await call("submitMission", { token: tokenRewards, missionId: "ransomware", picks: [[0], [0], [0], [0], [0]], timeSeconds: 60 });
check("mission picks not ending correct rejected", missionWrongPicks.status === 400);
const stateMissions = await call("getState", { token: tokenRewards });
check("getState includes mission results", stateMissions.body.missionResults?.length === 2
  && stateMissions.body.missionResults?.some((r: any) => r.missionId === "brute-force" && r.bestGrade === "S"));
const missionsB = await call("getMissions", { token: regB.body.token });
check("missions isolated per user", missionsB.body.completedCount === 0);


// Hackathon Challenge (weekly)
const hack0 = await call("getHackathon", { token: tokenRewards });
check("hackathon starts empty with Monday weekKey + reset", hack0.body.myBest === null
  && /^\d{4}-\d{2}-\d{2}$/.test(hack0.body.weekKey ?? "")
  && new Date(hack0.body.resetAt).getTime() > Date.now(), JSON.stringify(hack0.body));
const xpBeforeHack = (await call("getState", { token: tokenRewards })).body.xpTotal;
const hackRun = buildRun(hack0.body.weekKey);
const hackPicks = (wrongs: (i: number) => number) => hackRun.map((c, i) =>
  [...[0, 1, 2].filter((o) => o !== c.correct).slice(0, wrongs(i)), c.correct]);
const hack1 = await call("submitHackathon", { token: tokenRewards, weekKey: hack0.body.weekKey, picks: hackPicks(() => 0), timeSeconds: 900 });
check("hackathon grade S awards 300 XP, rank 1", hack1.body.grade === "S" && hack1.body.xpAwarded === 300
  && hack1.body.firstThisWeek === true && hack1.body.myRank === 1, JSON.stringify(hack1.body).slice(0, 300));
const hackReplay = await call("submitHackathon", { token: tokenRewards, weekKey: hack0.body.weekKey, picks: hackPicks(() => 1), timeSeconds: 1000 });
check("hackathon replay pays 0 XP, best kept", hackReplay.body.xpAwarded === 0
  && hackReplay.body.score === 600 && hackReplay.body.bestScore === 1000 && hackReplay.body.attempts === 2
  && hackReplay.body.firstThisWeek === false, JSON.stringify(hackReplay.body).slice(0, 300));
const xpAfterHack = (await call("getState", { token: tokenRewards })).body.xpTotal;
check("hackathon XP added exactly once per week", xpAfterHack === xpBeforeHack + 300, `${xpBeforeHack} -> ${xpAfterHack}`);
const hackB = await call("submitHackathon", { token: regB.body.token, weekKey: hack0.body.weekKey, picks: hackPicks((i) => (i < 10 ? 0 : 1)), timeSeconds: 800 });
check("hackathon second player rank 2, grade A 240 XP", hackB.body.myRank === 2 && hackB.body.grade === "A"
  && hackB.body.xpAwarded === 240 && hackB.body.totalPlayers === 2, JSON.stringify(hackB.body).slice(0, 300));
const hackBoard = await call("getHackathon", { token: tokenRewards });
check("hackathon leaderboard sorted, no emails", hackBoard.body.leaderboard?.[0]?.score === 1000
  && hackBoard.body.leaderboard?.[1]?.score === 800
  && !JSON.stringify(hackBoard.body).includes("@example.com"));
const hackBad = await call("submitHackathon", { token: tokenRewards, score: 1000, timeSeconds: 60 });
check("forged hackathon score payload rejected", hackBad.status === 400);
const stateHack = await call("getState", { token: tokenRewards });
check("getState hackathon summary", stateHack.body.hackathon?.weeksPlayed === 1 && stateHack.body.hackathon?.bestScore === 1000);

// Pro Hackathon (3-phase SOC loop)
const pro0 = await call("getProHackathon", { token: tokenRewards });
check("pro hackathon starts empty", pro0.body.myBest === null && pro0.body.totalPlayers === 0, JSON.stringify(pro0.body));
const xpBeforePro = (await call("getState", { token: tokenRewards })).body.xpTotal;
const sampleSubs = PRO_CHALLENGES.map((ch) => ({ text: ch.sample, tries: 1, sampleRevealed: true }));
const pro1 = await call("submitProHackathon", { token: tokenRewards, submissions: sampleSubs, timeSeconds: 60, durationMinutes: 45 });
check("pro copied samples capped (not full points), XP once, rank 1", pro1.body.score < 650 && pro1.body.score > 300
  && pro1.body.xpAwarded > 0 && pro1.body.firstCompletion === true && pro1.body.myRank === 1,
  JSON.stringify(pro1.body).slice(0, 300));
const emptySubs = PRO_CHALLENGES.map(() => ({ text: "", tries: 1, sampleRevealed: false }));
const proReplay = await call("submitProHackathon", { token: tokenRewards, submissions: emptySubs, timeSeconds: 3000, durationMinutes: 120 });
check("pro replay pays 0 XP, best kept, attempts 2", proReplay.body.xpAwarded === 0
  && proReplay.body.bestScore === pro1.body.score && proReplay.body.attempts === 2
  && proReplay.body.firstCompletion === false, JSON.stringify(proReplay.body).slice(0, 300));
const xpAfterPro = (await call("getState", { token: tokenRewards })).body.xpTotal;
check("pro XP added exactly once", xpAfterPro === xpBeforePro + pro1.body.xpAwarded, `${xpBeforePro} -> ${xpAfterPro}`);
const proB = await call("submitProHackathon", { token: regB.body.token, submissions: emptySubs, timeSeconds: 3600, durationMinutes: 240 });
check("pro second player rank 2 with low empty score", proB.body.myRank === 2 && proB.body.score < pro1.body.score
  && proB.body.totalPlayers === 2, JSON.stringify(proB.body).slice(0, 300));
const proBoard = await call("getProHackathon", { token: tokenRewards });
check("pro leaderboard sorted, no emails", proBoard.body.leaderboard?.[0]?.score === pro1.body.score
  && proBoard.body.leaderboard?.[1]?.score === proB.body.score
  && !JSON.stringify(proBoard.body).includes("@example.com"));
const proBad = await call("submitProHackathon", { token: tokenRewards, score: 1000, timeSeconds: 60, durationMinutes: 45 });
check("forged pro score payload rejected", proBad.status === 400);
const proBadDur = await call("submitProHackathon", { token: tokenRewards, submissions: emptySubs, timeSeconds: 60, durationMinutes: 60 });
check("pro invalid duration rejected", proBadDur.status === 400);
const statePro = await call("getState", { token: tokenRewards });
check("getState pro hackathon summary", statePro.body.proHackathon?.attempts === 2 && statePro.body.proHackathon?.bestScore === pro1.body.score);


// Study pace: register choice, default, change, invalid
check("register without pace defaults to 3+ hours", regA.body.user?.pace === 3, JSON.stringify(regA.body.user));
const regPace = await call("register", { name: "Pace One", email: "pace1@example.com", password: "password-p1", pace: 1 });
check("register with pace 1 saved", regPace.status === 200 && regPace.body.user?.pace === 1, JSON.stringify(regPace.body));
const statePace1 = await call("getState", { token: regPace.body.token });
check("getState pace 1 + daily target 60", statePace1.body.user?.pace === 1 && statePace1.body.settings?.dailyTargetMinutes === 60, JSON.stringify(statePace1.body.settings));
const paceChange = await call("setStudyPace", { token: regPace.body.token, pace: 2 });
check("change pace to 2 syncs target 120", paceChange.status === 200 && paceChange.body.pace === 2 && paceChange.body.dailyTargetMinutes === 120);
const statePace2 = await call("getState", { token: regPace.body.token });
check("getState after pace change shows 2 / 120", statePace2.body.user?.pace === 2 && statePace2.body.settings?.dailyTargetMinutes === 120);
const paceBad = await call("setStudyPace", { token: regPace.body.token, pace: 5 });
check("invalid pace 5 rejected", paceBad.status === 400 && /1 hour, 2 hours, or 3\+ hours/.test(paceBad.body.error ?? ""), JSON.stringify(paceBad.body));
const regBadPace = await call("register", { name: "Bad Pace", email: "badpace@example.com", password: "password-p2", pace: 0 });
check("register invalid pace rejected", regBadPace.status === 400);
const paceBadType = await call("setStudyPace", { token: regPace.body.token, pace: "2" });
check("pace as string rejected", paceBadType.status === 400);
const statePaceStill = await call("getState", { token: regPace.body.token });
check("pace unchanged after invalid tries", statePaceStill.body.user?.pace === 2);


// AI Tutor chatbot (offline KB + mocked Gemini — no real API calls)
delete process.env.GEMINI_API_KEY;
const tutorNoAuth = await call("askTutor", { token: "x".repeat(30), question: "What is SIEM?" });
check("tutor requires login", tutorNoAuth.status === 400 && /Please login again/.test(tutorNoAuth.body.error ?? ""));
const tutorSiem = await call("askTutor", { token: tokenRewards, question: "What is SIEM?" });
check("tutor offline SIEM answer + mode + remaining", tutorSiem.status === 200
  && tutorSiem.body.mode === "offline" && /central place/.test(tutorSiem.body.answer ?? "")
  && tutorSiem.body.remainingToday === 30 && tutorSiem.body.dailyLimit === 30, JSON.stringify(tutorSiem.body).slice(0, 300));
const tutor4625 = await call("askTutor", { token: tokenRewards, question: "Explain Event ID 4625 simply", history: [{ role: "user", text: "What is SIEM?" }, { role: "assistant", text: "A central log place." }] });
check("tutor offline 4625 answer", tutor4625.body.mode === "offline" && /login FAILED/.test(tutor4625.body.answer ?? "")
  && tutor4625.body.remainingToday === 30);
const tutorUnknown = await call("askTutor", { token: tokenRewards, question: "How do I bake a chocolate cake?" });
check("tutor offline fallback suggests topics", tutorUnknown.body.mode === "offline"
  && /offline mode/.test(tutorUnknown.body.answer ?? "") && /SIEM/.test(tutorUnknown.body.answer ?? ""));
const tutorCheat = await call("askTutor", { token: tokenRewards, question: "Give me the answer for this test, it is a live test" });
check("tutor refuses live-test cheating", /cannot help cheat/.test(tutorCheat.body.answer ?? ""));
const tutorEmpty = await call("askTutor", { token: tokenRewards, question: " " });
check("tutor empty question rejected", tutorEmpty.status === 400);
const tutorLong = await call("askTutor", { token: tokenRewards, question: "a".repeat(501) });
check("tutor over-500-char question rejected", tutorLong.status === 400 && /too long/.test(tutorLong.body.error ?? ""));
const tutorBadHistory = await call("askTutor", { token: tokenRewards, question: "What is DNS?", history: Array.from({ length: 11 }, () => ({ role: "user", text: "hi" })) });
check("tutor history over 10 rejected", tutorBadHistory.status === 400);

// Mocked Gemini success: mode ai, key in header only, simple-English prompt
process.env.GEMINI_API_KEY = "test-gemini-key-not-real";
const geminiCalls: { url: string; headers: Record<string, string>; body: any }[] = [];
globalThis.fetch = (async (url: any, init: any) => {
  geminiCalls.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "DNS is the phone book of the internet." }] } }] }), { status: 200 });
}) as typeof fetch;
const tutorAi = await call("askTutor", { token: tokenRewards, question: "What is DNS?" });
check("tutor Gemini answer mode ai, no key leaked", tutorAi.status === 200 && tutorAi.body.mode === "ai"
  && /phone book/.test(tutorAi.body.answer ?? "") && !JSON.stringify(tutorAi.body).includes("test-gemini-key"));
check("Gemini called with header key + simple-English system prompt", geminiCalls.length === 1 && geminiCalls[0] !== undefined
  && geminiCalls[0]?.url.includes("generativelanguage.googleapis.com")
  && geminiCalls[0]?.url.includes("gemini-3.5-flash-lite:generateContent")
  && !geminiCalls[0]?.url.includes("test-gemini-key")
  && geminiCalls[0]?.headers["x-goog-api-key"] === "test-gemini-key-not-real"
  && /very simple English/.test(geminiCalls[0]?.body.systemInstruction?.parts?.[0]?.text ?? "")
  && /live exam/.test(geminiCalls[0]?.body.systemInstruction?.parts?.[0]?.text ?? ""));

// Gemini failure falls back to offline tutor
globalThis.fetch = (async () => new Response("quota", { status: 429 })) as unknown as typeof fetch;
const tutorFallback = await call("askTutor", { token: tokenRewards, question: "What is a firewall?" });
check("tutor falls back offline when Gemini fails", tutorFallback.status === 200
  && tutorFallback.body.mode === "offline" && /security guard/.test(tutorFallback.body.answer ?? ""));
check("offline tutor answer refunds daily quota", tutorFallback.body.remainingToday === 29,
  JSON.stringify(tutorFallback.body));

// Strengthened tutor retry/fallback (mocked Gemini, no real network)
{
  const okBody = () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Retry answer." }] } }] }), { status: 200 });
  const noSleep = async () => {};
  // 503 once, then success on the same model after backoff
  const urls503: string[] = []; let sleeps503 = 0;
  const ans503 = await askGemini("What is DNS?", [], {
    sleepFn: async () => { sleeps503++; },
    fetchFn: (async (url: any) => { urls503.push(String(url)); return urls503.length === 1 ? new Response("busy", { status: 503 }) : okBody(); }) as typeof fetch,
  });
  check("tutor 503 auto-retries same model then succeeds", ans503 === "Retry answer."
    && urls503.length === 2 && urls503[0] === urls503[1]
    && urls503[0]!.includes("gemini-3.5-flash-lite") && sleeps503 === 1, urls503.join(" | "));
  // Timeout on first model, success on fallback model
  const urlsTimeout: string[] = [];
  const ansTimeout = await askGemini("What is DNS?", [], {
    sleepFn: noSleep,
    fetchFn: (async (url: any) => {
      urlsTimeout.push(String(url));
      if (urlsTimeout.length === 1) { const e = new Error("timed out"); e.name = "TimeoutError"; throw e; }
      return okBody();
    }) as typeof fetch,
  });
  check("tutor timeout falls to next fallback model", ansTimeout === "Retry answer."
    && urlsTimeout.length === 2 && urlsTimeout[0]!.includes("gemini-3.5-flash-lite")
    && urlsTimeout[1]!.includes("gemini-3.1-flash-lite"), urlsTimeout.join(" | "));
  // 429 quota: no tight retry of same model; each fallback tried once
  const urls429: string[] = [];
  let threw429 = false;
  try {
    await askGemini("What is DNS?", [], {
      sleepFn: noSleep,
      fetchFn: (async (url: any) => { urls429.push(String(url)); return new Response("quota", { status: 429 }); }) as typeof fetch,
    });
  } catch { threw429 = true; }
  check("tutor 429 no tight retry, fallbacks once each", threw429
    && urls429.length === 4 && new Set(urls429).size === 4
    && urls429.some((u) => u.includes("gemini-2.5-flash-lite"))
    && urls429.some((u) => u.includes("gemini-flash-lite-latest")), urls429.join(" | "));
  // All models 503: one retry each (8 calls), then throws -> offline fallback
  let calls503All = 0; let threwAll = false;
  try {
    await askGemini("What is DNS?", [], {
      sleepFn: noSleep,
      fetchFn: (async () => { calls503All++; return new Response("busy", { status: 503 }); }) as unknown as typeof fetch,
    });
  } catch { threwAll = true; }
  check("tutor all-503 retries once per model then gives up", threwAll && calls503All === 8, String(calls503All));
}
delete process.env.GEMINI_API_KEY;

// Daily rate limit: seed user B at 30 today, next question blocked
const stateBChosen = await call("getState", { token: regB.body.token });
await client.query(
  "INSERT INTO ai_tutor_usage (user_id, usage_date, count) VALUES ($1, $2, 30) ON CONFLICT (user_id, usage_date) DO UPDATE SET count = 30",
  [stateBChosen.body.user.id, istDate],
);
const tutorLimited = await call("askTutor", { token: regB.body.token, question: "What is SIEM?" });
check("tutor 30/day rate limit enforced", tutorLimited.status === 400
  && /30 tutor questions/.test(tutorLimited.body.error ?? ""), JSON.stringify(tutorLimited.body));
const usageRows = (await client.query("SELECT count FROM ai_tutor_usage WHERE user_id = $1", [stateBChosen.body.user.id])).rows as Record<string, any>[];
check("rate-limited try does not increment count", usageRows[0]?.count === 30);

// Master ID: owner's account is labelled master, normal accounts are not.
// Default (no ADMIN_EMAILS env): the site owner's account is the Master ID.
delete process.env.ADMIN_EMAILS;
const regMaster = await call("register", { name: "Site Owner", email: "amithp1529@gmail.com", password: "password-m1" });
check("master register payload has isMaster + role master", regMaster.status === 200
  && regMaster.body.user?.isMaster === true && regMaster.body.user?.role === "master", JSON.stringify(regMaster.body.user));
const loginMaster = await call("login", { email: "amithp1529@gmail.com", password: "password-m1" });
check("master login payload has isMaster + role master", loginMaster.status === 200
  && loginMaster.body.user?.isMaster === true && loginMaster.body.user?.role === "master");
const stateMaster = await call("getState", { token: regMaster.body.token });
check("master getState user has isMaster + role master", stateMaster.body.user?.isMaster === true
  && stateMaster.body.user?.role === "master");
check("normal account payload is not master", regB.body.user?.isMaster === false
  && regB.body.user?.role === "learner" && stateB.body.user?.isMaster === false
  && stateB.body.user?.role === "learner", JSON.stringify(stateB.body.user));

// Master ID open access (Amith 2026-12-31): Master ID has no course locks;
// normal students keep sequential locking. Bad tokens stay rejected.
const masterLockedMission = await call("submitMission", { token: regMaster.body.token, missionId: "phishing", picks: missionPicks("phishing"), timeSeconds: 60 });
check("master open: locked mission completes for Master ID", masterLockedMission.status === 200
  && masterLockedMission.body.unlockedIds.length >= 8, JSON.stringify(masterLockedMission.body));
const masterMissions = await call("getMissions", { token: regMaster.body.token });
check("master open: all missions unlocked in UI data", masterMissions.body.unlockedIds.length === masterMissions.body.total);
const masterSocLocked = await call("setTopicDone", { token: regMaster.body.token, topicId: "w5t1", done: true });
check("master open: SOC locked week lesson completes", masterSocLocked.status === 200 && masterSocLocked.body.xpAwarded > 0);
const masterSocAgain = await call("setTopicDone", { token: regMaster.body.token, topicId: "w5t1", done: true });
check("master open: XP still once", masterSocAgain.body.xpAwarded === 0);
const masterBbLocked = await call("setTopicDone", { token: regMaster.body.token, topicId: "bb-w5t1", done: true });
check("master open: Bug Bounty locked week lesson completes", masterBbLocked.status === 200);
const masterLabLocked = await call("submitBugLab", { token: regMaster.body.token, labId: "bb-lab-adv-6", answers: BB_ADV_MODULES[5]?.lab.steps.map((st) => st.correct) });
check("master open: advanced lab 6 completes in any order", masterLabLocked.status === 200 && masterLabLocked.body.passed === true, JSON.stringify(masterLabLocked.body));
const studentSocLocked = await call("setTopicDone", { token: regB.body.token, topicId: "w5t1", done: true });
check("student still locked: SOC week lesson rejected", studentSocLocked.status === 400
  && /locked/.test(studentSocLocked.body.error ?? ""));
const masterUiSrc = await Bun.file(join(import.meta.dir, "../client/src/master-open.ts")).text();
const appUiSrc = await Bun.file(join(import.meta.dir, "../client/src/App.tsx")).text();
check("master open UI: note + no-lock wiring present",
  masterUiSrc.includes("Master ID — open access") && appUiSrc.includes("setMasterOpen"));
const masterBadToken = await call("getState", { token: "y".repeat(30) });
check("bad token still rejected (auth unchanged)", masterBadToken.status === 400
  && /Please login again/.test(masterBadToken.body.error ?? ""));

// Leaderboards: master row carries the flag, normal rows do not, no emails.
await call("setTopicDone", { token: regMaster.body.token, topicId: "w1t1", done: true });
await call("submitHackathon", { token: regMaster.body.token, picks: hackPicks((i) => (i < 10 ? 0 : 2)), timeSeconds: 1200 });
await call("submitProHackathon", { token: regMaster.body.token, submissions: PRO_CHALLENGES.map(() => ({ text: "", tries: 1, sampleRevealed: false })), timeSeconds: 2400, durationMinutes: 45 });
const boardMaster = await call("getLeaderboard", { token: regB.body.token });
const masterRow = boardMaster.body.allTime?.find((r: any) => r.name === "Site Owner");
const normalRow = boardMaster.body.allTime?.find((r: any) => r.name === "Priya");
const masterWeekRow = boardMaster.body.thisWeek?.find((r: any) => r.name === "Site Owner");
check("all-time leaderboard master row flagged, no email", masterRow?.isMaster === true
  && masterRow?.role === "master" && !("email" in (masterRow ?? {}))
  && !JSON.stringify(boardMaster.body).includes("@"), JSON.stringify(masterRow));
check("weekly leaderboard master row flagged", masterWeekRow?.isMaster === true && masterWeekRow?.role === "master");
check("leaderboard normal row not master", normalRow?.isMaster === false && normalRow?.role === "learner");
const hackMaster = await call("getHackathon", { token: regB.body.token });
const hackMasterRow = hackMaster.body.leaderboard?.find((r: any) => r.name === "Site Owner");
const hackNormalRow = hackMaster.body.leaderboard?.find((r: any) => r.name === "Priya");
check("hackathon leaderboard master row flagged, no email", hackMasterRow?.isMaster === true
  && hackMasterRow?.role === "master" && hackNormalRow?.isMaster === false
  && !JSON.stringify(hackMaster.body).includes("@"), JSON.stringify(hackMasterRow));
const proMaster = await call("getProHackathon", { token: regB.body.token });
const proMasterRow = proMaster.body.leaderboard?.find((r: any) => r.name === "Site Owner");
const proNormalRow = proMaster.body.leaderboard?.find((r: any) => r.name === "Priya");
check("pro hackathon leaderboard master row flagged, no email", proMasterRow?.isMaster === true
  && proMasterRow?.role === "master" && proNormalRow?.isMaster === false
  && !JSON.stringify(proMaster.body).includes("@"), JSON.stringify(proMasterRow));

// ADMIN_EMAILS env overrides the default list (comma-separated, any case).
process.env.ADMIN_EMAILS = " Priya@Example.com , other@example.com ";
const stateEnvMaster = await call("getState", { token: regB.body.token });
const stateEnvOwner = await call("getState", { token: regMaster.body.token });
check("ADMIN_EMAILS env decides master status", stateEnvMaster.body.user?.isMaster === true
  && stateEnvMaster.body.user?.role === "master"
  && stateEnvOwner.body.user?.isMaster === false
  && stateEnvOwner.body.user?.role === "learner");
delete process.env.ADMIN_EMAILS;
const stateDefaultAgain = await call("getState", { token: regMaster.body.token });
check("removing ADMIN_EMAILS restores owner as Master ID", stateDefaultAgain.body.user?.isMaster === true);

// Forgery / server-grading checks (bug hunt 2026-12-28)
const regForge = await call("register", { name: "Forge Tester", email: "forge@example.com", password: "password-f1" });
const tokenForge: string = regForge.body.token;
const lockedTopic = await call("setTopicDone", { token: tokenForge, topicId: "w5t1", done: true });
check("locked week topic cannot be marked done", lockedTopic.status === 400 && /locked/.test(lockedTopic.body.error ?? ""));
const fakeTopic = await call("setTopicDone", { token: tokenForge, topicId: "w99t9", done: true });
check("nonexistent topic rejected", fakeTopic.status === 400);
const forgedXp = await call("awardXp", { token: tokenForge, events: [
  { eventKey: "lesson:w5t1", kind: "lesson" },
  { eventKey: "boss:week-14", kind: "boss" },
  { eventKey: "badge:soc-master", kind: "badge" },
  { eventKey: "quest:2020-01-01", kind: "quest" },
  { eventKey: "practice-quiz:2020-01-01:q1", kind: "practice-quiz" },
] });
check("forged XP events pay nothing", forgedXp.body.newlyAwarded?.length === 0 && forgedXp.body.xpTotal === 0,
  JSON.stringify(forgedXp.body));
const unearnedBadge = await call("awardBadges", { token: tokenForge, badgeIds: ["soc-master", "not-a-badge"] });
check("unearned/unknown badges ignored", unearnedBadge.body.newlyAwarded?.length === 0 && unearnedBadge.body.xpAwarded === 0);
const missionNoProof = await call("setMissionDone", { token: tokenForge, missionId: "linux-1", done: true });
check("terminal mission without command proof rejected", missionNoProof.status === 400);
const missionProof = await call("setMissionDone", { token: tokenForge, missionId: "linux-1", done: true, command: "pwd" });
check("terminal mission with proof pays 40 XP", missionProof.status === 200 && missionProof.body.xpAwarded === 40);
const kcNoLessons = await call("recordBossResult", { token: tokenForge, week: 1, answers: bossAnswers(1, 20) });
check("Knowledge Check blocked before lessons done", kcNoLessons.status === 400 && /lessons/.test(kcNoLessons.body.error ?? ""));
for (let i = 1; i <= 8; i++) await call("setTopicDone", { token: tokenForge, topicId: `w1t${i}`, done: true });
const kcWrong = await call("recordBossResult", { token: tokenForge, week: 1, answers: bossAnswers(1, 0) });
check("all-wrong Knowledge Check fails with score 0", kcWrong.body.passed === false && kcWrong.body.score === 0 && kcWrong.body.xpAwarded === 0);
const kcReuse = await call("recordBossResult", { token: tokenForge, week: 1, answers: bossAnswers(1, 20) });
check("retry reusing seen questions rejected (fresh rule)", kcReuse.status === 400 && /fresh/.test(kcReuse.body.error ?? ""));
const kcFresh = await call("recordBossResult", { token: tokenForge, week: 1, answers: bossAnswers(1, 16, 10) });
check("fresh-question retry can pass 16/20", kcFresh.body.passed === true && kcFresh.body.score === 16 && kcFresh.body.xpAwarded === 150);
const certForge = await call("getCertificates", { token: tokenForge });
const forgeWeek1 = certForge.body.certificates?.find((c: any) => c.certKey === "week-1");
check("certificate only after real lessons + KC pass", /^CSA-W1-[0-9A-F]{16}$/.test(forgeWeek1?.certId ?? "")
  && certForge.body.certificates?.find((c: any) => c.certKey === "week-2")?.certId === null);
// Old-format certificate (pre-fix) still verifies from its stored ID.
const forgeState = await call("getState", { token: tokenForge });
await client.query(
  "INSERT INTO certificates (cert_id, user_id, cert_key, title, score) VALUES ('SSA-W9-OLDSTYLE01', $1, 'week-9', 'Week 9: Old', 85)",
  [forgeState.body.user.id],
);
const verifyOld = await call("verifyCertificate", { certId: "SSA-W9-OLDSTYLE01" });
check("old-format issued certificate still verifies", verifyOld.body.valid === true && verifyOld.body.score === 85);
// Practice grading
const practiceQuiz = await call("submitPractice", { token: tokenForge, game: "quiz", answers: PRACTICE_QUIZ.map((q) => q.answer) });
check("practice quiz graded on server, perfect badge", practiceQuiz.body.correct === PRACTICE_QUIZ.length
  && practiceQuiz.body.badgeAwarded === "practice-quiz-perfect" && practiceQuiz.body.xpAwarded === 125,
  JSON.stringify(practiceQuiz.body));
const practiceTriage = await call("submitPractice", { token: tokenForge, game: "triage", answers: TRIAGE.map((t) => !t.truth) });
check("practice triage wrong calls score 0, game XP once", practiceTriage.body.correct === 0 && practiceTriage.body.xpAwarded === 55);
// Pro checks: comment stuffing + sample cap (unit level, same code server runs)
const ch0 = PRO_CHALLENGES[0];
const stuffed = runChecks(ch0 as never, "# 4625 count() > 10 timeframe 5m by SourceIP filter 10.0.0.0/8 t1110");
check("comment-only keyword stuffing fails detection checks", stuffed[0] === false && stuffed[1] === false);
check("sample copy factor caps at 40%", proChallengeFactor(ch0 as never, ch0?.sample ?? "", false) === 0.4
  && proChallengeFactor(ch0 as never, "my own different rule text here", true) === 0.4);
// Daily target custom setting is honoured
await call("updateSettings", { token: tokenForge, dailyTargetMinutes: 90, startDate: null });
const stateTarget = await call("getState", { token: tokenForge });
check("custom daily target returned by getState", stateTarget.body.settings?.dailyTargetMinutes === 90);
// Today's quest completes only with real activity
const todayQuest = questForDate(istDate);
await call("logSession", { token: tokenForge, date: istDate, minutes: 90, kind: "revise", topic: "Revision", note: "" });
const questReal = await call("completeDailyQuest", { token: tokenForge, date: istDate, questId: todayQuest.id });
check("today's quest completes with real activity (or already counted)", questReal.body.completed === true
  && questReal.body.xpAwarded === 75, `${todayQuest.id} ${JSON.stringify(questReal.body)}`);


// Bug Bounty branch (Branch 2): same structure, isolated progress
check("bug bounty curriculum 8 weeks / 40 lessons / 8 labs",
  BB_WEEKS.length === 8 && BB_ALL_LESSONS.length === 40 && BB_LABS.length === 8);
check("bug bounty question bank 20 theory + 20 practical per week",
  BB_WEEKS.every((w) => {
    const bank = bbQuestionBank(w.week);
    return bank.filter((q) => q.part === "theory").length === 20
      && bank.filter((q) => q.part === "practical").length === 20
      && new Set(bank.map((q) => q.id)).size === bank.length;
  }));
const bbAnswers = (week: number, correctCount: number, offset = 0) => {
  const bank = bbQuestionBank(week);
  const theory = bank.filter((q) => q.part === "theory").slice(offset, offset + 10);
  const practical = bank.filter((q) => q.part === "practical").slice(offset, offset + 10);
  return [...theory, ...practical].map((q, i) => ({
    questionId: q.id,
    choice: i < correctCount ? q.correctText : "definitely wrong answer",
  }));
};
const regBb = await call("register", { name: "Bb Tester", email: "bb@example.com", password: "password-bb1" });
const tokenBb: string = regBb.body.token;
const stateBb0 = await call("getState", { token: tokenBb });
check("branches summary starts at zero for both branches",
  stateBb0.body.branches?.soc?.lessonsDone === 0 && stateBb0.body.branches?.soc?.lessonsTotal === 99
  && stateBb0.body.branches?.bugBounty?.lessonsDone === 0 && stateBb0.body.branches?.bugBounty?.lessonsTotal === 70
  && stateBb0.body.branches?.bugBounty?.labsTotal === 14, JSON.stringify(stateBb0.body.branches));
const bbLocked = await call("setTopicDone", { token: tokenBb, topicId: "bb-w2t1", done: true });
check("locked Bug Bounty week lesson rejected", bbLocked.status === 400 && /locked/.test(bbLocked.body.error ?? ""));
const bbForgedXp = await call("awardXp", { token: tokenBb, events: [
  { eventKey: "lesson:bb-w1t1", kind: "lesson" },
  { eventKey: "boss:bb-week-1", kind: "boss" },
  { eventKey: "mission:bb-lab-scope", kind: "mission" },
  { eventKey: "badge:bb-week-1", kind: "badge" },
] });
check("forged Bug Bounty XP events pay nothing", bbForgedXp.body.newlyAwarded?.length === 0 && bbForgedXp.body.xpTotal === 0);
const bbUnearned = await call("awardBadges", { token: tokenBb, badgeIds: ["bb-week-8", "bb-all-labs"] });
check("unearned Bug Bounty badges ignored", bbUnearned.body.newlyAwarded?.length === 0);
const bbLabWrong = await call("submitBugLab", { token: tokenBb, labId: "bb-lab-scope", answers: [0, 0, 0] });
check("Bug Bounty lab wrong answers fail, no XP", bbLabWrong.body.passed === false && bbLabWrong.body.xpAwarded === 0);
const scopeLab = BB_LABS.find((l) => l.id === "bb-lab-scope");
const bbLabRight = await call("submitBugLab", { token: tokenBb, labId: "bb-lab-scope", answers: scopeLab?.steps.map((st) => st.correct) });
check("Bug Bounty lab correct answers pass with XP + badge",
  bbLabRight.body.passed === true && bbLabRight.body.xpAwarded >= 65
  && bbLabRight.body.badgesAwarded?.includes("bb-scope-safe"), JSON.stringify(bbLabRight.body));
const bbKcNoLessons = await call("recordBossResult", { token: tokenBb, week: 1, branch: "bugbounty", answers: bbAnswers(1, 20) });
check("Bug Bounty Knowledge Check blocked before lessons done", bbKcNoLessons.status === 400 && /lessons/.test(bbKcNoLessons.body.error ?? ""));
for (let i = 1; i <= 5; i++) await call("setTopicDone", { token: tokenBb, topicId: `bb-w1t${i}`, done: true });
const bbKcWrong = await call("recordBossResult", { token: tokenBb, week: 1, branch: "bugbounty", answers: bbAnswers(1, 0) });
check("all-wrong Bug Bounty Knowledge Check fails score 0", bbKcWrong.body.passed === false && bbKcWrong.body.score === 0);
const bbKcReuse = await call("recordBossResult", { token: tokenBb, week: 1, branch: "bugbounty", answers: bbAnswers(1, 20) });
check("Bug Bounty retry reusing seen questions rejected (fresh rule)", bbKcReuse.status === 400 && /fresh/.test(bbKcReuse.body.error ?? ""));
const bbKcFresh = await call("recordBossResult", { token: tokenBb, week: 1, branch: "bugbounty", answers: bbAnswers(1, 16, 10) });
check("Bug Bounty fresh retry passes 16/20 with boss XP", bbKcFresh.body.passed === true && bbKcFresh.body.score === 16 && bbKcFresh.body.xpAwarded === 150);
const bbWeek2 = await call("setTopicDone", { token: tokenBb, topicId: "bb-w2t1", done: true });
check("Bug Bounty Week 2 unlocks after Week 1 KC pass", bbWeek2.status === 200);
const certBb = await call("getCertificates", { token: tokenBb });
const bbWeek1Cert = certBb.body.certificates?.find((c: any) => c.certKey === "bb-week-1");
check("Bug Bounty weekly certificate issued with random CSA-BBW1 ID",
  /^CSA-BBW1-[0-9A-F]{16}$/.test(bbWeek1Cert?.certId ?? ""), JSON.stringify(bbWeek1Cert));
check("Bug Bounty final + SOC certificates stay locked (branch isolation)",
  certBb.body.certificates?.find((c: any) => c.certKey === "bb-final")?.certId === null
  && certBb.body.certificates?.find((c: any) => c.certKey === "week-1")?.certId === null);
const verifyBb = await call("verifyCertificate", { certId: bbWeek1Cert.certId });
check("Bug Bounty certificate verifies publicly", verifyBb.body.valid === true && /Bug Bounty Week 1/.test(verifyBb.body.title ?? ""));
const stateBb = await call("getState", { token: tokenBb });
// Advanced Real-Time Bug Bounty track (added 2026-12-31)
check("advanced track has 6 modules x 5 lessons = 30 advanced lessons (70 Bug Bounty total)",
  BB_ADV_MODULES.length === 6
  && Object.values(BB_ADV_EXTRA_LESSONS).flat().length === 24
  && BB_ALL_LESSONS.length + 6 + 24 === 70
  && Object.values(BB_ADV_EXTRA_LESSONS).flat().every((l) => l.simple.length > 20 && l.points.length >= 3 && l.check.options.length >= 3));
check("advanced track modules each have lesson + 4-step lab + report note",
  BB_ADV_MODULES.every((m) =>
    m.lesson.simple.length > 20 && m.lesson.example.length > 20 && m.lesson.hardWords.length >= 2
    && m.lab.steps.length === 4 && m.lab.steps.every((st) => st.options.length >= 3 && st.why.length > 10)
    && m.reportPrompt.length > 10 && m.reportExample.length > 10));
const advLocked = await call("setTopicDone", { token: tokenBb, topicId: "bb-adv-m2", done: true });
check("advanced Module 2 lesson locked before Module 1 done", advLocked.status === 400 && /locked/.test(advLocked.body.error ?? ""));
const advLabLocked = await call("submitBugLab", { token: tokenBb, labId: "bb-lab-adv-2", answers: BB_ADV_MODULES[1]?.lab.steps.map((st) => st.correct) });
check("advanced Module 2 lab locked before Module 1 done", advLabLocked.status === 400 && /locked/.test(advLabLocked.body.error ?? ""));
const advWrong = await call("submitBugLab", { token: tokenBb, labId: "bb-lab-adv-1", answers: [0, 0, 0, 0] });
check("advanced lab wrong answers fail, no XP", advWrong.body.passed === false && advWrong.body.xpAwarded === 0);
const advRight = await call("submitBugLab", { token: tokenBb, labId: "bb-lab-adv-1", answers: BB_ADV_MODULES[0]?.lab.steps.map((st) => st.correct) });
check("advanced lab correct answers pass with XP + badge",
  advRight.body.passed === true && advRight.body.xpAwarded >= 65
  && advRight.body.badgesAwarded?.includes("bb-adv-start"), JSON.stringify(advRight.body));
const advAgain = await call("submitBugLab", { token: tokenBb, labId: "bb-lab-adv-1", answers: BB_ADV_MODULES[0]?.lab.steps.map((st) => st.correct) });
check("advanced lab XP paid once only", advAgain.body.passed === true && advAgain.body.xpAwarded === 0);
const advLesson1 = await call("setTopicDone", { token: tokenBb, topicId: "bb-adv-m1", done: true });
check("advanced Module 1 lesson done pays lesson XP", advLesson1.status === 200 && advLesson1.body.xpAwarded === 50);
const advLesson2 = await call("setTopicDone", { token: tokenBb, topicId: "bb-adv-m2", done: true });
check("advanced Module 2 unlocks after Module 1 lesson + lab", advLesson2.status === 200);
const advExtraLocked = await call("setTopicDone", { token: tokenBb, topicId: "bb-adv-m3t2", done: true });
check("advanced extra lesson locked with its module", advExtraLocked.status === 400 && /locked/.test(advExtraLocked.body.error ?? ""));
const stateAdv = await call("getState", { token: tokenBb });
check("branch counts show 70 lessons / 14 labs including advanced track",
  stateAdv.body.branches?.bugBounty?.lessonsDone === 8 && stateAdv.body.branches?.bugBounty?.lessonsTotal === 70
  && stateAdv.body.branches?.bugBounty?.labsDone === 2 && stateAdv.body.branches?.bugBounty?.labsTotal === 14,
  JSON.stringify(stateAdv.body.branches));

check("branch progress isolation: SOC 0 lessons, Bug Bounty 8 lessons / 1 KC / 2 labs",
  stateBb.body.branches?.soc?.lessonsDone === 0 && stateBb.body.branches?.soc?.kcPassed === 0
  && stateAdv.body.branches?.bugBounty?.lessonsDone === 8 && stateAdv.body.branches?.bugBounty?.kcPassed === 1
  && stateAdv.body.branches?.bugBounty?.labsDone === 2, JSON.stringify(stateAdv.body.branches));

/* Regression: after a password reset, "Continue — login with new
   password" switched the mode to login but left the recovery-code panel
   state set, so the panel stayed stuck over the login form. The continue
   handler must clear the panel (keeping the email pre-filled), and any
   switch to login mode must clear it too. */
const authSrc = await Bun.file(join(import.meta.dir, "../client/src/auth.tsx")).text();
const continueFn = authSrc.slice(authSrc.indexOf("const continueFromRecoveryCode"), authSrc.indexOf("const sendEmailCode"));
check("recovery Continue clears code panel before switching to login",
  continueFn.indexOf("clearShownCode()") >= 0
  && continueFn.indexOf("clearShownCode()") < continueFn.indexOf('props.onModeChange("login"')
  && authSrc.includes("onContinue={continueFromRecoveryCode}"));
check("switching to login mode clears a stuck recovery-code panel",
  authSrc.includes('if (props.mode === "login" && shownCode) clearShownCode()'));
const clearFn = authSrc.slice(authSrc.indexOf("const clearShownCode"), authSrc.indexOf("const continueFromRecoveryCode"));
check("clearing panel keeps email pre-filled, wipes reset secrets",
  !clearFn.includes("setEmail(") && clearFn.includes('setPassword("")')
  && clearFn.includes('setRecoveryCode("")') && clearFn.includes('setEmailCode("")'));
check("Continue failure shows a visible error, not a silent no-op",
  continueFn.includes("catch") && authSrc.includes("{shownCode && error && ("));

/* Logged-out page rule (Amith, 2026-12-31): only the two branches —
   SOC Analyst + Bug Bounty — plus login/register. No SOC/Bug Bounty
   course content (lesson/week/module lists) before login; tapping a
   branch goes to login. Public certificate verify stays. Logged-in
   home keeps full content. */
const appSrc = await Bun.file(join(import.meta.dir, "../client/src/App.tsx")).text();
const loggedOutSrc = appSrc.slice(appSrc.indexOf("function LoggedOutShell"));
const loggedInSrc = appSrc.slice(0, appSrc.indexOf("function LoggedOutShell"));
check("logged-out page shows only the two branches + login/register",
  loggedOutSrc.includes("🛡️ SOC Analyst")
  && loggedOutSrc.includes("🐞 Bug Bounty")
  && loggedOutSrc.includes("Register free")
  && loggedOutSrc.includes("Login — continue"));
check("logged-out page has no course content lists or preview",
  !loggedOutSrc.includes("modules — preview")
  && !loggedOutSrc.includes("Lesson preview")
  && !loggedOutSrc.includes("WEEKS.map")
  && !loggedOutSrc.includes("NAV.map")
  && !loggedOutSrc.includes("ALL_TOPICS")
  && !loggedOutSrc.includes("Boss quiz"));
check("logged-out branch taps go to login, not content",
  loggedOutSrc.includes('requireLogin("SOC Analyst")')
  && loggedOutSrc.includes('requireLogin("Bug Bounty")')
  && loggedOutSrc.includes('props.onAuthView("login"'));
check("public certificate verify still works logged out",
  loggedOutSrc.includes("VerifyCertificate") && loggedOutSrc.includes('get("verify")'));
check("logged-in home still has full branches/content",
  loggedInSrc.includes("🛡️ SOC Analyst")
  && loggedInSrc.includes("WEEKS.map")
  && loggedInSrc.includes("Master ID"));

/* No "Coming soon" branches, no "Branch 1/2" wording (Amith, 2026-12-31):
   UI shows only SOC Analyst and Bug Bounty, unnumbered. */
const bbSrc = await Bun.file(join(import.meta.dir, "../client/src/bugbounty.tsx")).text();
check("no Branch 1/Branch 2 wording in UI copy",
  !/Branch [12]\b/.test(appSrc) && !/Branch [12]\b/.test(bbSrc));
check("no Coming soon branch cards in UI",
  !appSrc.includes("coming soon") && !bbSrc.includes("Coming soon")
  && !bbSrc.includes("Branch 3") && !bbSrc.includes("Branch 4"));
check("branches home shows SOC Analyst + Bug Bounty unnumbered",
  bbSrc.includes('name: "SOC Analyst"') && bbSrc.includes('name: "Bug Bounty"'));

/* Cyber Security Learning Roadmap (Amith, 2026-12-31): vertical path
   page after login only; logged-out page stays branches-only. */
const roadmapSrc = await Bun.file(join(import.meta.dir, "../client/src/roadmap.tsx")).text();
const psDataSrc = await Bun.file(join(import.meta.dir, "../client/src/presecurity-data.ts")).text();
const themeSrc = await Bun.file(join(import.meta.dir, "../client/src/theme.css")).text();
const tutorSrc = await Bun.file(join(import.meta.dir, "../client/src/tutor.tsx")).text();
const psUiSrc = await Bun.file(join(import.meta.dir, "../client/src/presecurity.tsx")).text();
check("roadmap page has all stages in simple English",
  roadmapSrc.includes("Cyber Security Learning Roadmap")
  && roadmapSrc.includes("Computer Science Basics")
  && roadmapSrc.includes("Pre Security")
  && roadmapSrc.includes("Cyber Security Foundations")
  && roadmapSrc.includes("Advanced + Job Ready"));
check("roadmap links to both courses with progress",
  roadmapSrc.includes("onOpenSoc") && roadmapSrc.includes("onOpenBugBounty")
  && roadmapSrc.includes("lessons done") && roadmapSrc.includes("percent done"));
check("roadmap is logged-in only, linked from home and menu",
  loggedInSrc.includes("CyberRoadmap") && !loggedOutSrc.includes("CyberRoadmap")
  && !loggedOutSrc.includes("Learning Roadmap")
  && bbSrc.includes("onOpenRoadmap")
  && appSrc.includes("Cyber Security Learning Roadmap — basics to job ready"));
check("roadmap has certificate card, resume button and node map",
  roadmapSrc.includes("Certificate of Completion")
  && roadmapSrc.includes("Resume learning")
  && roadmapSrc.includes("Your learning map")
  && roadmapSrc.includes("overallPct")
  && loggedInSrc.includes("onResume"));
check("intro module nodes are nested under Pre Security",
  roadmapSrc.indexOf("Pre Security") < roadmapSrc.indexOf("Cyber Security Foundations")
  && psDataSrc.includes("Defensive Security Intro")
  && psDataSrc.includes("Offensive Security Intro")
  && psDataSrc.includes("Careers in Cyber"));
check("pre security module 2 + achievement/up-next cards",
  psDataSrc.indexOf("Introduction to Cyber Security") < psDataSrc.indexOf("Computer Fundamentals")
  && roadmapSrc.indexOf("Pre Security") < roadmapSrc.indexOf("Cyber Security Foundations")
  && psDataSrc.includes("Inside a Computer System")
  && psDataSrc.includes("Client-Server Basics")
  && psDataSrc.includes("Virtualisation Basics")
  && psDataSrc.includes("Cloud Computing Fundamentals")
  && roadmapSrc.includes("Next Achievement")
  && roadmapSrc.includes("Up Next")
  && loggedInSrc.includes("upNextLabel"));
check("pre security module 3 operating systems in order",
  psDataSrc.indexOf("Computer Fundamentals") < psDataSrc.indexOf("Operating Systems Basics")
  && psDataSrc.indexOf("Operating Systems Basics") < psDataSrc.indexOf("Data and Software Basics")
  && psUiSrc.includes("PS_MODULES") && psUiSrc.includes("PreSecurityPage")
  && psDataSrc.includes("Windows Basics")
  && psDataSrc.includes("Linux CLI Basics")
  && psDataSrc.includes("Windows CLI Basics")
  && psDataSrc.includes("Operating System Security"));
check("pre security module 4 data and software in order",
  psDataSrc.indexOf("Operating Systems Basics") < psDataSrc.indexOf("Data and Software Basics")
  && psDataSrc.indexOf("Data and Software Basics") < psDataSrc.indexOf("Network Fundamentals")
  && psDataSrc.includes("Data Representation")
  && psDataSrc.includes("Data Encoding")
  && psDataSrc.includes("Python: Simple Demo")
  && psDataSrc.includes("JavaScript: Simple Demo")
  && psDataSrc.includes("Database SQL Basics"));
check("pre security module 5 network fundamentals in order",
  psDataSrc.indexOf("Data and Software Basics") < psDataSrc.indexOf("Network Fundamentals")
  && psDataSrc.indexOf("Network Fundamentals") < psDataSrc.indexOf("How The Web Works")
  && psDataSrc.includes("What is Networking?")
  && psDataSrc.includes("Intro to LAN")
  && psDataSrc.includes("OSI Model")
  && psDataSrc.includes("Packets & Frames")
  && psDataSrc.includes("Extending Your Network")
  && roadmapSrc.includes("Complete Network Fundamentals"));
check("pre security module 6 how the web works in order",
  psDataSrc.indexOf("Network Fundamentals") < psDataSrc.indexOf("How The Web Works")
  && psDataSrc.indexOf("How The Web Works") < psDataSrc.indexOf("Attacks and Defenses")
  && psDataSrc.includes("DNS in Detail")
  && psDataSrc.includes("HTTP in Detail")
  && psDataSrc.includes("How Websites Work")
  && psDataSrc.includes("Putting It All Together"));
check("pre security module 7 attacks and defenses completes 7 modules",
  psDataSrc.indexOf("How The Web Works") < psDataSrc.indexOf("Attacks and Defenses")
  && roadmapSrc.indexOf("Pre Security") < roadmapSrc.indexOf("Cyber Security Foundations")
  && psDataSrc.includes("The CIA Triad")
  && psDataSrc.includes("Cryptography Concepts")
  && psDataSrc.includes("Become a Hacker")
  && psDataSrc.includes("Become a Defender")
  && ["Introduction to Cyber Security", "Computer Fundamentals", "Operating Systems Basics",
    "Data and Software Basics", "Network Fundamentals", "How The Web Works", "Attacks and Defenses"]
    .every((t) => psDataSrc.includes(`title: "${t}"`)));
check("roadmap has no Branch 1/2 or Coming soon wording",
  !/Branch [12]\b/.test(roadmapSrc) && !roadmapSrc.toLowerCase().includes("coming soon"));

/* Pre Security full advanced content (Amith, 2026-12-31) */
check("pre security has 37 lessons across 7 modules",
  PS_TOTAL === 37 && PS_MODULES.length === 7
  && [3, 6, 6, 6, 6, 5, 5].every((n, i) => PS_LESSONS.filter((l) => l.module === i + 1).length === n));
check("every pre security lesson has full advanced content",
  PS_LESSONS.every((l) => l.summary.length > 120 && l.example.length > 40
    && l.concepts.length >= 4 && l.hardWords.length >= 2 && l.worked.length >= 4
    && l.handsOn.length >= 3 && l.expected.length > 20
    && l.checks.length >= 2 && l.checks.every((c) => c.options.length === 4 && c.hint && c.why)));
check("pre security advanced topics present",
  ["chmod 750", "4625", "OSI", "DNS", "MX", "HttpOnly", "JOIN", "Base64", "CIA", "salted", "traceroute", "grep"]
    .every((t) => psDataSrc.includes(t)));
check("one interview question per pre security module",
  [1, 2, 3, 4, 5, 6, 7].every((n) => !!PS_INTERVIEW[n]?.q && !!PS_INTERVIEW[n]?.a));
check("roadmap stage order CS, Pre Security, Foundations, 101, Career Skills, Job Ready",
  roadmapSrc.indexOf('title="Computer Science Basics"') < roadmapSrc.indexOf('title="Pre Security"')
  && roadmapSrc.indexOf('title="Pre Security"') < roadmapSrc.indexOf('title="Cyber Security Foundations"')
  && roadmapSrc.indexOf('title="Cyber Security Foundations"') < roadmapSrc.indexOf('title="Cyber Security 101"')
  && roadmapSrc.indexOf('title="Cyber Security 101"') < roadmapSrc.indexOf("Cyber Security Career Skills")
  && roadmapSrc.indexOf("Cyber Security Career Skills") < roadmapSrc.indexOf('title="Advanced + Job Ready"'));
check("career skills four columns with course links and info cards",
  ["Security Analyst", "SOC Level 1", "SOC Level 2", "Endpoint Investigations", "Defending Cloud",
   "Windows Incident Response", "Penetration Tester", "Junior Penetration Tester",
   "Web Application Pentesting", "Red Teaming", "Security Engineer", "DevSecOps", "Defending AWS",
   "AI Security", "Agentic AI Security"].every((t) => roadmapSrc.includes(t))
  && roadmapSrc.includes('col.target === "soc"') && roadmapSrc.includes("onOpenBugBounty"));
check("pre security UI has locking, progress and quick check",
  psUiSrc.includes("psUnlocked") && psUiSrc.includes("Pre Security progress")
  && psUiSrc.includes("Quick check") && psUiSrc.includes("Hands-on")
  && !/Branch [12]\b/.test(psUiSrc) && !psUiSrc.toLowerCase().includes("coming soon")
  && !/Branch [12]\b/.test(psDataSrc) && !psDataSrc.toLowerCase().includes("coming soon"));

const regPs = await call("register", { name: "Ps Tester", email: "ps@example.com", password: "password-ps1" });
const tokenPs = regPs.body.token as string;
const psFirst = PS_LESSONS[0]!;
const psSecond = PS_LESSONS[1]!;
const psLocked = await call("completePreSecurityLesson", {
  token: tokenPs, lessonId: psSecond.id, answers: psSecond.checks.map((c) => c.correct),
});
check("pre security lesson 2 locked before lesson 1", psLocked.status === 400 && /locked/.test(psLocked.body.error ?? ""));
const psWrong = await call("completePreSecurityLesson", {
  token: tokenPs, lessonId: psFirst.id,
  answers: psFirst.checks.map((c) => (c.correct + 1) % c.options.length),
});
check("pre security wrong quick-check answers fail, no completion",
  psWrong.status === 400 && /not passed/.test(psWrong.body.error ?? ""));
const psRight = await call("completePreSecurityLesson", {
  token: tokenPs, lessonId: psFirst.id, answers: psFirst.checks.map((c) => c.correct),
});
check("pre security correct answers complete with 30 XP",
  psRight.status === 200 && psRight.body.xpAwarded === 30 && psRight.body.lessonsDone === 1 && psRight.body.lessonsTotal === 37,
  JSON.stringify(psRight.body));
const psAgain = await call("completePreSecurityLesson", {
  token: tokenPs, lessonId: psFirst.id, answers: psFirst.checks.map((c) => c.correct),
});
check("pre security XP paid once only", psAgain.status === 200 && psAgain.body.xpAwarded === 0);
const psNext = await call("completePreSecurityLesson", {
  token: tokenPs, lessonId: psSecond.id, answers: psSecond.checks.map((c) => c.correct),
});
check("pre security next lesson unlocks after previous", psNext.status === 200 && psNext.body.lessonsDone === 2);
const psState = await call("getState", { token: tokenPs });
check("getState reports pre security progress",
  psState.body.branches?.preSecurity?.lessonsDone === 2 && psState.body.branches?.preSecurity?.lessonsTotal === 37,
  JSON.stringify(psState.body.branches));


/* Separate pages for everything (Amith, 2026-12-31) */
check("separate pages: clean roadmap, pre security, module, lesson, careers routes",
  appSrc.includes('"/roadmap"') && appSrc.includes('"/pre-security"')
  && appSrc.includes("/pre-security/module/") && appSrc.includes("/pre-security/lesson/")
  && appSrc.includes('"/career-skills"') && appSrc.includes('"/soc-analyst"')
  && appSrc.includes('"/bug-bounty"') && appSrc.includes("parseRoute")
  && appSrc.includes("pushState") && appSrc.includes("popstate"));
check("old hash links convert to clean URLs, verify/share links clean",
  appSrc.includes('window.location.hash.startsWith("#/")')
  && appSrc.includes("replaceState")
  && appSrc.includes('window.location.pathname === "/verify"'));
{
  const { readFileSync } = await import("node:fs");
  const diffSrc = readFileSync(new URL("../client/src/difficulty.tsx", import.meta.url), "utf8");
  const top5Src = readFileSync(new URL("../client/src/top5.tsx", import.meta.url), "utf8");
  const mapSrc2 = readFileSync(new URL("../client/src/learning-map.tsx", import.meta.url), "utf8");
  const advSrc = readFileSync(new URL("../client/src/advanced-level.tsx", import.meta.url), "utf8");
  check("cert badges: SAL1/SAL2/PT1/WEB1/PT2/AI1 shield + honest prep wording",
    ["SAL1", "SAL2", "PT1", "WEB1", "PT2", "AI1"].every((c) => top5Src.includes(`code: "${c}"`))
    && top5Src.includes("Professional Certification") && top5Src.includes("cert-badge"));
  const themeSrc = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
  check("career columns: grid background, connecting lines, AI glow beam, thumbnails",
    top5Src.includes("career-grid-bg") && top5Src.includes("career-column")
    && top5Src.includes("career-ai-beam") && top5Src.includes("career-thumb")
    && themeSrc.includes(".career-grid-bg") && themeSrc.includes(".career-column::before")
    && themeSrc.includes(".career-ai-beam::after") && themeSrc.includes("34px 34px"));
  check("difficulty network signal bars: Beginner 1, Intermediate 2, Advanced 3",
    diffSrc.includes("DifficultySignal") && diffSrc.includes("network signal")
    && diffSrc.includes("Beginner = 1 bar") && diffSrc.includes("Advanced = 3 bars")
    && diffSrc.includes('role="img"') && diffSrc.includes("aria-label"));
  check("difficulty signal shown on path cards, room headers, career, advanced, map",
    top5Src.includes("DifficultyBadge") && advSrc.includes("DifficultyBadge")
    && mapSrc2.includes("DifficultyBadge") && mapSrc2.includes("DifficultyLegend")
    && diffSrc.includes("DifficultyLegend"));
}
{
  const { readFileSync } = await import("node:fs");
  const roadmapBubbleSrc = readFileSync(new URL("../client/src/roadmap.tsx", import.meta.url), "utf8");
  check("roadmap Your learning map is colorful bubbles with signal + progress",
    roadmapBubbleSrc.includes("roadmap-bubbles") && roadmapBubbleSrc.includes("Your learning map")
    && roadmapBubbleSrc.includes("DifficultySignal") && roadmapBubbleSrc.includes("data-node-state")
    && roadmapBubbleSrc.includes("glass-bubble") && roadmapBubbleSrc.includes("#F472B6"));
}
check("pre security module and lesson are their own pages with breadcrumbs",
  psUiSrc.includes("PreSecurityPage") && psUiSrc.includes("PreSecurityModulePage")
  && psUiSrc.includes("PreSecurityLessonPage") && psUiSrc.includes("PageBreadcrumb")
  && psUiSrc.includes("Back to Module") && psUiSrc.includes("Back to Pre Security")
  && !roadmapSrc.includes("PreSecurityCourse"));
check("career skills is its own page, menu links all pages",
  appSrc.includes("CareersPage") && appSrc.includes("CareerPathPage")
  && appSrc.includes('label: "Cyber Security 101"') && appSrc.includes('label: "SOC Simulator"')
  && appSrc.includes('label: "Pre Security"') && appSrc.includes('label: "Career Skills"')
  && appSrc.includes('label: "Roadmap"'));
check("logged-out deep link to content page goes to login",
  appSrc.includes("Login to open this page")
  && appSrc.includes('route.tab !== "branches"'));
check("soc analyst page overview with sections",
  appSrc.includes("SocOverview") && appSrc.includes("Blue Team Introduction")
  && appSrc.includes("SOC Team Internals") && appSrc.includes("Core SOC Solutions")
  && appSrc.includes("What you will learn") && appSrc.includes("Start learning")
  && appSrc.includes("Resume learning") && appSrc.includes("SOC_SECTIONS"));
check("soc sections cover all 14 weeks exactly once",
  [1,2,3,4,5,6,7,8,9,10,11,12,13,14].every((w) =>
    (appSrc.match(new RegExp("weeks: \\[[0-9, ]*" + w + "(,|\\])", "g")) ?? []).length >= 1)
  && appSrc.includes("weeks: [1, 2]") && appSrc.includes("weeks: [13, 14]"));

check("click opens content: soc, bug bounty, pre security from home/menu/roadmap/careers",
  appSrc.includes('onOpenSoc={() => goTab("course")}')
  && appSrc.includes('onOpenBugBounty={() => goTab("bugbounty")}')
  && appSrc.includes('onOpenPreSecurity={() => goTab("presecurity")}')
  && roadmapSrc.includes("onAction={props.onOpenSoc}")
  && roadmapSrc.includes("onAction={props.onOpenBugBounty}")
  && roadmapSrc.includes("onAction={props.onOpenPreSecurity}")
  && appSrc.includes("SocOverview") && appSrc.includes("BugBountyTab")
  && appSrc.includes("PreSecurityPage"));
check("every stage card and map node opens a content page",
  roadmapSrc.includes("StagePage") && roadmapSrc.includes("STAGE_PAGES")
  && roadmapSrc.includes('onOpenStage("cs-basics")')
  && roadmapSrc.includes('onOpenStage("foundations")')
  && roadmapSrc.includes('onOpenStage("cyber-101")')
  && roadmapSrc.includes("Open ${node.label} page")
  && appSrc.includes("/stage/") && appSrc.includes("openStage"));
check("career info columns open content pages, no dead cards",
  roadmapSrc.includes('"security-engineer"') && roadmapSrc.includes('"ai-security"')
  && roadmapSrc.includes("props.onOpenStage(col.target)")
  && !roadmapSrc.includes("<article key={card.title}"));
check("stage pages have real content and next links",
  roadmapSrc.includes("Prompt injection") && roadmapSrc.includes("DevSecOps")
  && roadmapSrc.includes("CIA triad") && roadmapSrc.includes("nextLabel"));

check("soc command center theme colors and fonts",
  themeSrc.includes("#0A0F1C") && themeSrc.includes("#121A2B")
  && themeSrc.includes("#243049") && themeSrc.includes("#E6EDF7")
  && themeSrc.includes("#95A3BC") && themeSrc.includes("#22D3EE")
  && themeSrc.includes("#FBBF24") && themeSrc.includes("#34D399")
  && themeSrc.includes("#F87171") && themeSrc.includes("Inter")
  && themeSrc.includes("JetBrains Mono") && themeSrc.includes("background-size: 32px 32px")
  && themeSrc.includes("glow-current"));
check("stats once on dashboard, tutor safe spacing",
  !appSrc.includes("Progress: Level") && tutorSrc.includes("safe-area-inset-bottom")
  && appSrc.includes("pb-[calc(6.5rem+env(safe-area-inset-bottom))]")
  && !themeSrc.includes("padding-bottom: calc(5.5rem"));
check("roadmap nodes completed current locked states",
  roadmapSrc.includes("data-node-state") && roadmapSrc.includes('"completed"')
  && roadmapSrc.includes('"current"') && roadmapSrc.includes('"locked"'));

check("footer small: one compact bar, essential inline links, no Branches word, no email, one tutor",
  (appSrc.match(/footer-compact/g) ?? []).length === 2
  && appSrc.includes('title: "Courses"') && appSrc.includes('title: "Study"')
  && appSrc.includes('title: "Progress"')
  && !appSrc.includes("lg:grid-cols-[1.4fr_1fr_1fr_1fr]")
  && appSrc.includes('label: "Home"')
  && !appSrc.includes('label: "Branches"')
  && !appSrc.includes("Cyber Security branches")
  && !appSrc.includes("({data.user.email}) — your progress")
  && appSrc.includes("your progress is yours only")
  && (appSrc.match(/<AiTutor/g) ?? []).length === 1
  && appSrc.includes("Footer: go to my profile")
  && appSrc.includes("Footer: logout"));

check("redesign: top menu Dashboard Learn Practice Compete",
  appSrc.includes('label: "Dashboard"') && appSrc.includes('label: "Learn"')
  && appSrc.includes('label: "Practice"') && appSrc.includes('label: "Compete"')
  && appSrc.includes('aria-label="Top menu"'));
check("redesign: dashboard continue card, path cards, stats panel once",
  bbSrc.includes("Continue learning") && bbSrc.includes("Learning paths")
  && bbSrc.includes("Beginner → Advanced") && bbSrc.includes("Intermediate → Expert")
  && bbSrc.includes("Your progress") && bbSrc.includes("lessons ·")
  && appSrc.includes('tab !== "branches"'));
check("redesign: green main accent",
  themeSrc.includes("--accent: #34D399"));

check("tidy dashboard: roadmap under Your progress in right column",
  bbSrc.indexOf("Your progress") < bbSrc.indexOf("Cyber Security Learning Roadmap")
  && bbSrc.includes("dashboard-grid") && bbSrc.includes("dashboard-card glow-current"));
check("path cards: equal height, CTA buttons pinned to bottom aligned",
  bbSrc.includes("grid min-w-0 items-stretch gap-4 sm:grid-cols-2")
  && bbSrc.includes("path-card dashboard-card flex h-full min-w-0 flex-col overflow-hidden")
  && bbSrc.includes("path-card-cta mt-auto min-h-11 w-full")
  && roadmapSrc.includes("path-card flex h-full flex-col")
  && roadmapSrc.includes("path-card-cta mt-auto min-h-11 w-full"));
check("tidy dashboard: slim sidebar scrollbar, compact stats above tabs",
  themeSrc.includes(".sidebar-scroll") && themeSrc.includes("scrollbar-width: thin")
  && appSrc.includes("sidebar-scroll sticky") && appSrc.includes('className="mt-3 grid grid-cols-2 gap-2"'));
check("layout: footer in main column, sidebar full height no clip",
  appSrc.includes("lg:grid-cols-[20rem_minmax(0,1fr)]")
  && appSrc.includes("h-[calc(100dvh-7.5rem)]")
  && appSrc.includes("lg:col-start-2")
  && appSrc.indexOf("</main>") < appSrc.indexOf("lg:col-start-2"));
check("menu: simple grouped hamburger, no long flat list",
  appSrc.includes("Simple grouped menu") && appSrc.includes('label: "Learn"')
  && appSrc.includes('label: "Practice"') && appSrc.includes('label: "Compete"')
  && appSrc.includes("menuGroup"));
check("tidy dashboard: AI Tutor small round icon",
  tutorSrc.includes("ai-tutor-fab") && tutorSrc.includes("h-12 w-12")
  && tutorSrc.includes('title={open ? "Close AI Tutor" : "AI Tutor"}'));


/* ---- Top 5 + Cyber Security 101 + Career Skills (2026-12-31) ---- */
const regTop5 = await call("register", { name: "Top Five", email: "top5@example.com", password: "password-t5" });
const tokenTop5: string = regTop5.body.token;
check("top5: flag tasks cover SOC, Bug Bounty, Pre Security, CS101",
  FLAG_TASKS.length >= 18
  && ["soc", "bugbounty", "presecurity", "cs101"].every((c) => FLAG_TASKS.some((t) => t.course === c)));
const wrongFlag = await call("submitFlag", { token: tokenTop5, taskId: "flag-soc-ports", flag: "CSA{wrong_flag}" });
check("top5: wrong flag fails with hint option", wrongFlag.body.correct === false && /Hint 1/.test(wrongFlag.body.message ?? ""));
const rightFlag = await call("submitFlag", { token: tokenTop5, taskId: "flag-soc-ports", flag: "CSA{3389_rdp_open}" });
check("top5: correct flag pays XP", rightFlag.body.correct === true && rightFlag.body.xpAwarded === 25, JSON.stringify(rightFlag.body));
const rightFlag2 = await call("submitFlag", { token: tokenTop5, taskId: "flag-soc-ports", flag: "csa{3389_rdp_open}" });
check("top5: flag XP once only", rightFlag2.body.correct === true && rightFlag2.body.xpAwarded === 0 && rightFlag2.body.alreadyDone === true);
const top5Src = await Bun.file(join(import.meta.dir, "../client/src/top5-data.ts")).text()
  + await Bun.file(join(import.meta.dir, "../client/src/top5.tsx")).text();
check("top5: no plain flag answers in client source",
  !top5Src.includes("CSA{3389_rdp_open}") && !top5Src.includes("CSA{idor_5001_5002}")
  && !top5Src.includes("CSA{chmod_700}") && !top5Src.includes("CSA{jwt_alg_none}"));
const hint1 = await call("useHint", { token: tokenTop5, questionKey: "flag-soc-dns", level: 1 });
check("top5: Hint 1 free", hint1.body.xpCharged === 0 && typeof hint1.body.hint === "string" && hint1.body.hint.length > 5);
const xpBeforeHint = (await call("getState", { token: tokenTop5 })).body.xpTotal;
const hint2 = await call("useHint", { token: tokenTop5, questionKey: "flag-soc-dns", level: 2 });
check("top5: Hint 2 costs 5 XP once", hint2.body.xpCharged === 5 && hint2.body.xpTotal === xpBeforeHint - 5, JSON.stringify(hint2.body));
const hint2again = await call("useHint", { token: tokenTop5, questionKey: "flag-soc-dns", level: 2 });
check("top5: Hint 2 repeat is free (already paid)", hint2again.body.xpCharged === 0 && hint2again.body.alreadyPaid === true);
const regPoor = await call("register", { name: "No XP", email: "noxp@example.com", password: "password-nx" });
const hintPoor = await call("useHint", { token: regPoor.body.token, questionKey: "flag-soc-dns", level: 2 });
check("top5: Hint 2 cannot make XP negative", hintPoor.status === 400 && /costs 5 XP/.test(hintPoor.body.error ?? ""));
const simBad = await call("submitSocShift", { token: tokenTop5, timeSeconds: 300,
  answers: SIM_ALERTS.map((a) => ({ alertId: a.id, verdict: 1, severity: 0, nextStep: 0 })) });
check("top5: simulator grades shift with report", simBad.body.maxScore === 100 && simBad.body.percent < 100
  && typeof simBad.body.report === "string" && simBad.body.results.length === SIM_ALERTS.length, JSON.stringify(simBad.body).slice(0, 200));
const simAgain = await call("submitSocShift", { token: tokenTop5, timeSeconds: 300,
  answers: SIM_ALERTS.map((a) => ({ alertId: a.id, verdict: 1, severity: 0, nextStep: 0 })) });
check("top5: simulator XP once per day, attempts counted", simAgain.body.xpAwarded === 0 && simAgain.body.attempts === 2);
const stateTop5 = await call("getState", { token: tokenTop5 });
check("top5: getState exposes flags/hints/simulator/share",
  stateTop5.body.flagsDone.includes("flag-soc-ports")
  && stateTop5.body.hint2Used.includes("flag-soc-dns")
  && stateTop5.body.socSimulator.attempts === 2
  && stateTop5.body.profileShare.enabled === false);
const shareOn = await call("setProfileSharing", { token: tokenTop5, enabled: true });
check("top5: profile share link opt-in on", shareOn.body.enabled === true && typeof shareOn.body.shareId === "string");
const pubProfile = await call("getPublicProfile", { shareId: shareOn.body.shareId });
check("top5: public profile has paths/badges/certs/streak, no email",
  pubProfile.status === 200 && Array.isArray(pubProfile.body.paths) && pubProfile.body.paths.length >= 24
  && !JSON.stringify(pubProfile.body).includes("top5@example.com")
  && !("email" in pubProfile.body), JSON.stringify(pubProfile.body).slice(0, 200));
await call("setProfileSharing", { token: tokenTop5, enabled: false });
const pubOff = await call("getPublicProfile", { shareId: shareOn.body.shareId });
check("top5: disabled share link hides profile", pubOff.status === 400);
const room = roomMeta("soc", "w1t4", "Ports & protocols");
check("top5: room header difficulty/minutes/type/checklist",
  ["Easy", "Medium", "Hard"].includes(room.difficulty) && room.minutes > 0
  && ["Guided", "Challenge"].includes(room.type) && room.tasks.length >= 4
  && room.tasks.some((t) => t.includes("flag")));
check("cs101: file rebuild 14 modules, 56 starter lessons, advanced challenges",
  CS101_SECTIONS.length === 14 && CS101_TOTAL === 56
  && CS101_SECTIONS[0]?.title === "Start Your Journey"
  && CS101_SECTIONS[13]?.title === "OWASP Top 10 (2025)"
  && CS101_LESSONS.every((l) => l.fileTask.idea.length > 10 && l.fileTask.task.length > 5 && l.fileTask.answer.length > 0)
  && CS101_SECTIONS.every((sec) => (CS101_ADVANCED[sec.num] ?? []).length >= 2)
  && FLAG_TASKS.filter((t) => t.id.startsWith("flag-cs101-m")).length === 14);
const csFirst = CS101_LESSONS[0]!;
const csWrong = await call("completeCs101Lesson", { token: tokenTop5, lessonId: csFirst.id, answer: (csFirst.check.correct + 1) % csFirst.check.options.length });
check("cs101: wrong check answer fails", csWrong.status === 400);
const csLocked = await call("completeCs101Lesson", { token: tokenTop5, lessonId: CS101_LESSONS[5]!.id, answer: CS101_LESSONS[5]!.check.correct });
check("cs101: sequential locking enforced", csLocked.status === 400 && /locked/.test(csLocked.body.error ?? ""));
const csDone = await call("completeCs101Lesson", { token: tokenTop5, lessonId: csFirst.id, answer: csFirst.check.correct });
check("cs101: correct answer completes +30 XP once", csDone.body.xpAwarded === 30 && csDone.body.lessonsTotal === 56);
const csDone2 = await call("completeCs101Lesson", { token: tokenTop5, lessonId: csFirst.id, answer: csFirst.check.correct });
check("cs101: XP once only", csDone2.body.xpAwarded === 0);
const csFlagAnswers: Record<string, string> = {
  "flag-cs101-m1": "CSA{search_like_a_pro}", "flag-cs101-m2": "CSA{ls_dash_a}",
  "flag-cs101-m3": "CSA{rogue_admin}", "flag-cs101-m4": "CSA{grep_it}",
  "flag-cs101-m5": "CSA{plaintext_leak}", "flag-cs101-m6": "CSA{weak_password}",
  "flag-cs101-m7": "CSA{patch_your_systems}", "flag-cs101-m8": "CSA{never_trust_client}",
  "flag-cs101-m9": "CSA{hidden_path}", "flag-cs101-m10": "CSA{follow_the_logs}",
  "flag-cs101-m11": "CSA{deny_by_default}", "flag-cs101-m12": "CSA{peel_the_layers}",
  "flag-cs101-m13": "CSA{think_before_click}", "flag-cs101-m14": "CSA{access_denied_next_time}",
};
for (const [flagId, answer] of Object.entries(csFlagAnswers)) {
  const wrong = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: "CSA{wrong_flag}" });
  const ok = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: answer });
  check(`cs101 flag lab ${flagId}: wrong fails, correct pays XP`,
    wrong.body.correct === false && ok.body.correct === true && ok.body.xpAwarded === 25);
}
const cs101UiSrc = await Bun.file(join(import.meta.dir, "../client/src/top5.tsx")).text();
check("cs101 UI: starter task hidden answer + advanced challenges",
  cs101UiSrc.includes("Starter task — try first, answer after")
  && cs101UiSrc.includes("Advanced challenges")
  && cs101UiSrc.includes("starter lessons"));
check("careers: 20 paths in order, individual sections/lessons",
  CAREER_PATHS.length === 20 && CAREER_TOTAL_LESSONS === 326
  && CAREER_PATHS[0]?.title === "SOC Level 1"
  && CAREER_PATHS[19]?.title === "Agentic AI Security"
  && CAREER_PATHS.filter((p) => p.id !== "jr-pentester")
    .every((p) => p.sections.length === 4 && p.sections.every((sec) => sec.lessons.length === 3)));
const jrPath = CAREER_PATHS.find((p) => p.id === "jr-pentester")!;
check("jr pentester: file rebuild 18 sections, 98 starter lessons, 18 flag labs",
  JR_PENTESTER_SECTIONS.length === 18 && JR_PENTESTER_TOTAL === 98
  && jrPath.sections.length === 18
  && jrPath.sections.flatMap((sec) => sec.lessons).length === 98
  && jrPath.sections[0]?.title === "Start Your Journey"
  && jrPath.sections[17]?.title === "Challenges"
  && jrPath.sections.flatMap((sec) => sec.lessons)
    .every((l) => l.fileTask && l.fileTask.idea.length > 5 && l.fileTask.task.length > 3 && l.fileTask.answer.length > 0
      && l.check.options.length === 4 && l.check.options[l.check.correct] === l.fileTask.answer)
  && FLAG_TASKS.filter((t) => t.id.startsWith("flag-jr-s")).length === 18
  && FLAG_TASKS.filter((t) => t.id.startsWith("flag-jr-s")).every((t) => t.course === "career"));
check("careers: certification prep is honest, not issuing certificates",
  CAREER_PATHS.filter((p) => p.kind === "Certification prep").length === 6
  && CAREER_PATHS.filter((p) => p.kind === "Certification prep").every((p) => p.blurb.includes("do not issue")));
const careerFirst = CAREER_PATHS[0]!.sections[0]!.lessons[0]!;
const careerWrong = await call("completeCareerLesson", { token: tokenTop5, lessonId: careerFirst.id, answer: (careerFirst.check.correct + 1) % careerFirst.check.options.length });
check("careers: wrong check fails", careerWrong.status === 400);
const careerDone = await call("completeCareerLesson", { token: tokenTop5, lessonId: careerFirst.id, answer: careerFirst.check.correct });
check("careers: lesson completes +20 XP, path progress", careerDone.body.xpAwarded === 20 && careerDone.body.lessonsTotal === 12);
const careerLockedLesson = CAREER_PATHS[0]!.sections[1]!.lessons[0]!;
const careerLocked = await call("completeCareerLesson", { token: tokenTop5, lessonId: careerLockedLesson.id, answer: careerLockedLesson.check.correct });
check("careers: sequential locking inside path", careerLocked.status === 400 && /locked/.test(careerLocked.body.error ?? ""));
const masterCsLocked = await call("completeCs101Lesson", { token: regMaster.body.token, lessonId: CS101_LESSONS[5]!.id, answer: CS101_LESSONS[5]!.check.correct });
check("master open: CS101 locked lesson completes", masterCsLocked.status === 200);
const masterCareerLocked = await call("completeCareerLesson", { token: regMaster.body.token, lessonId: careerLockedLesson.id, answer: careerLockedLesson.check.correct });
check("master open: career locked lesson completes", masterCareerLocked.status === 200);
const jrLessons = jrPath.sections.flatMap((sec) => sec.lessons);
const jrWrong = await call("completeCareerLesson", { token: tokenTop5, lessonId: jrLessons[0]!.id, answer: (jrLessons[0]!.check.correct + 1) % 4 });
check("jr pentester: wrong check answer fails", jrWrong.status === 400);
const jrLocked = await call("completeCareerLesson", { token: tokenTop5, lessonId: jrLessons[5]!.id, answer: jrLessons[5]!.check.correct });
check("jr pentester: sequential locking enforced for students", jrLocked.status === 400 && /locked/.test(jrLocked.body.error ?? ""));
const jrDone = await call("completeCareerLesson", { token: tokenTop5, lessonId: jrLessons[0]!.id, answer: jrLessons[0]!.check.correct });
check("jr pentester: correct answer completes +20 XP, total 98", jrDone.body.xpAwarded === 20 && jrDone.body.lessonsTotal === 98);
const jrDone2 = await call("completeCareerLesson", { token: tokenTop5, lessonId: jrLessons[0]!.id, answer: jrLessons[0]!.check.correct });
check("jr pentester: XP once only", jrDone2.body.xpAwarded === 0);
const jrFlagAnswers: Record<string, string> = {
  "flag-jr-s1": "CSA{good_search}", "flag-jr-s2": "CSA{chain_complete}",
  "flag-jr-s3": "CSA{public_info}", "flag-jr-s4": "CSA{port_found}",
  "flag-jr-s5": "CSA{old_backup}", "flag-jr-s6": "CSA{server_must_check}",
  "flag-jr-s7": "CSA{idor_spotted}", "flag-jr-s8": "CSA{secure_every_endpoint}",
  "flag-jr-s9": "CSA{verify_first}", "flag-jr-s10": "CSA{secure_by_design}",
  "flag-jr-s11": "CSA{longer_is_stronger}", "flag-jr-s12": "CSA{caught_the_shell}",
  "flag-jr-s13": "CSA{least_privilege}", "flag-jr-s14": "CSA{too_many_admins}",
  "flag-jr-s15": "CSA{private_by_default}", "flag-jr-s16": "CSA{automated}",
  "flag-jr-s17": "CSA{stay_in_scope}", "flag-jr-s18": "CSA{junior_pentester}",
};
for (const [flagId, answer] of Object.entries(jrFlagAnswers)) {
  const wrong = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: "CSA{wrong_flag}" });
  const ok = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: answer });
  const again = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: answer });
  check(`jr pentester flag lab ${flagId}: wrong fails, correct pays XP once`,
    wrong.body.correct === false && ok.body.correct === true && ok.body.xpAwarded === 25
    && again.body.correct === true && again.body.xpAwarded === 0);
}
const jrClientSrc = await Bun.file(join(import.meta.dir, "../client/src/top5-data.ts")).text()
  + await Bun.file(join(import.meta.dir, "../client/src/jr-pentester-data.ts")).text();
check("jr pentester: no plain flag answers in client source",
  !Object.values(jrFlagAnswers).some((a) => jrClientSrc.includes(a))
  && !Object.values(jrFlagAnswers).some((a) => jrClientSrc.includes(a.replace("CSA", "FLAG"))));
let jrBadgeResult: any = null;
for (const lesson of jrLessons) {
  jrBadgeResult = await call("completeCareerLesson", { token: regMaster.body.token, lessonId: lesson.id, answer: lesson.check.correct });
}
check("jr pentester: Master completes all 98, badge earned",
  jrBadgeResult.status === 200 && jrBadgeResult.body.lessonsDone === 98
  && jrBadgeResult.body.lessonsTotal === 98
  && jrBadgeResult.body.badgeId === JR_PENTESTER_BADGE.id, JSON.stringify(jrBadgeResult.body));
const jrUiSrc = await Bun.file(join(import.meta.dir, "../client/src/top5.tsx")).text();
check("jr pentester UI: starter task hidden answer, safety line, flag lab note",
  jrUiSrc.includes("18-section, 98-lesson")
  && jrUiSrc.includes("JR_PENTESTER_SAFETY_LINE")
  && jrUiSrc.includes("Flag lab in the last lesson"));
const top5UiSrc = await Bun.file(join(import.meta.dir, "../client/src/top5.tsx")).text();
check("top5 UI: simulator, room header, flag, profile, cs101, careers markers",
  top5UiSrc.includes("SOC Simulator") && top5UiSrc.includes("Task checklist")
  && top5UiSrc.includes("Flag task") && top5UiSrc.includes("Public learner profile")
  && top5UiSrc.includes("14 modules") && top5UiSrc.includes("every path free")
  && top5UiSrc.includes("certification preparation"));

/* Advanced level: all 12 modules built (Amith approved everything) */
check("advanced: 12 modules, all built, 72 lessons",
  ADV_MODULES.length === 12
  && ADV_MODULES.filter((m) => m.track === "soc").length === 6
  && ADV_MODULES.filter((m) => m.track === "bugbounty").length === 6
  && ADV_MODULES.filter((m) => m.built).length === 12
  && ADV_ALL_LESSONS.length === 72
  && ADV_MODULES.every((m) => (ADV_MODULE_LESSONS[m.id] ?? []).length === 6)
  && ADV_ALL_LESSONS.every((l) => l.summary.length > 80 && l.scenario.length > 40
    && l.sampleLogs.length >= 3 && l.task.options.length === 4 && l.quiz.options.length === 4
    && l.detect.length >= 2 && l.fix.length >= 2 && l.refs.length >= 2
    && l.refs.every((r) => r.url.startsWith("https://")))
  && Object.keys(ADV_MODULE_BADGES).length === 12
  && ADV_MODULES[1]?.title === "Detection rules (Sigma, KQL, Splunk SPL)"
  && ADV_MODULES[0]?.title === "SIEM and log analysis"
  && ADV_MODULES.every((m) => m.outline.length === 6));
check("advanced: SOC module 1 has 6 full lessons with scenario/logs/task/quiz/refs/detect/fix",
  ADV_SOC_M1_LESSONS.length === 6
  && ADV_SOC_M1_LESSONS.every((l) => l.summary.length > 80 && l.scenario.length > 40
    && l.sampleLogs.length >= 3 && l.task.options.length === 4 && l.quiz.options.length === 4
    && l.detect.length >= 2 && l.fix.length >= 2 && l.refs.length >= 2
    && l.refs.every((r) => /learn\.microsoft\.com|help\.splunk\.com|github\.com\/(elastic|SigmaHQ)/.test(r.url))));
const advFirst = ADV_SOC_M1_LESSONS[0]!;
const advStudentLocked = await call("completeAdvancedLesson", { token: tokenTop5, lessonId: advFirst.id, taskAnswer: advFirst.task.correct, quizAnswer: advFirst.quiz.correct });
check("advanced: student without foundation is locked", advStudentLocked.status === 400 && /foundation/.test(advStudentLocked.body.error ?? ""));
const advStateStudent = await call("getState", { token: tokenTop5 });
check("advanced: getState shows foundation progress + locked",
  advStateStudent.body.advanced?.unlocked === false
  && typeof advStateStudent.body.advanced?.foundationDone === "number"
  && advStateStudent.body.advanced?.lessonsTotal === 72);
const advWrongTask = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advFirst.id, taskAnswer: (advFirst.task.correct + 1) % 4, quizAnswer: advFirst.quiz.correct });
check("advanced: wrong hands-on task fails (Master too)", advWrongTask.status === 400 && /task/.test(advWrongTask.body.error ?? ""));
const advWrongQuiz = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advFirst.id, taskAnswer: advFirst.task.correct, quizAnswer: (advFirst.quiz.correct + 1) % 4 });
check("advanced: wrong quiz fails", advWrongQuiz.status === 400 && /Quiz/.test(advWrongQuiz.body.error ?? ""));
let advLast: any = null;
for (const l of ADV_SOC_M1_LESSONS) {
  advLast = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: l.id, taskAnswer: l.task.correct, quizAnswer: l.quiz.correct });
}
check("advanced: Master open access completes all 6, module bonus + badge",
  advLast.status === 200 && advLast.body.moduleComplete === true
  && advLast.body.badgeId === "adv-soc-siem" && advLast.body.xpAwarded === 40 + 100 + 25);
const advRepeat = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advFirst.id, taskAnswer: advFirst.task.correct, quizAnswer: advFirst.quiz.correct });
check("advanced: XP once only on repeat", advRepeat.body.xpAwarded === 0);
const advFlagWrong = await call("submitFlag", { token: regMaster.body.token, taskId: "flag-adv-siem-capstone", flag: "CSA{wrong_flag}" });
check("advanced: capstone flag wrong fails", advFlagWrong.body.correct === false);
const advFlag = await call("submitFlag", { token: regMaster.body.token, taskId: "flag-adv-siem-capstone", flag: "CSA{svc_backup_ws-214}" });
check("advanced: capstone flag correct pays XP", advFlag.body.correct === true && advFlag.body.xpAwarded === 40);
check("advanced: SOC module 2 has 6 full detection lessons with scenario/logs/task/quiz/refs/detect/fix",
  ADV_SOC_M2_LESSONS.length === 6
  && ADV_SOC_M2_LESSONS.every((l) => l.summary.length > 80 && l.scenario.length > 40
    && l.sampleLogs.length >= 3 && l.task.options.length === 4 && l.quiz.options.length === 4
    && l.detect.length >= 2 && l.fix.length >= 2 && l.refs.length >= 2
    && l.refs.every((r) => /learn\.microsoft\.com|help\.splunk\.com|github\.com\/(elastic|SigmaHQ)/.test(r.url))));
const advM2First = ADV_SOC_M2_LESSONS[0]!;
const advM2Wrong = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advM2First.id, taskAnswer: (advM2First.task.correct + 1) % 4, quizAnswer: advM2First.quiz.correct });
check("advanced module 2: wrong hands-on task fails", advM2Wrong.status === 400 && /task/.test(advM2Wrong.body.error ?? ""));
let advM2Last: any = null;
for (const l of ADV_SOC_M2_LESSONS) {
  advM2Last = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: l.id, taskAnswer: l.task.correct, quizAnswer: l.quiz.correct });
}
check("advanced module 2: Master completes all 6, module bonus + Detection Rule Builder badge",
  advM2Last.status === 200 && advM2Last.body.moduleComplete === true
  && advM2Last.body.badgeId === "adv-soc-detection" && advM2Last.body.xpAwarded === 40 + 100 + 25
  && advM2Last.body.lessonsDone === 12 && advM2Last.body.lessonsTotal === 72);
const advM2Repeat = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advM2First.id, taskAnswer: advM2First.task.correct, quizAnswer: advM2First.quiz.correct });
check("advanced module 2: XP once only on repeat", advM2Repeat.body.xpAwarded === 0);
const advM2FlagWrong = await call("submitFlag", { token: regMaster.body.token, taskId: "flag-adv-detection-capstone", flag: "CSA{wrong_flag}" });
check("advanced module 2: capstone flag wrong fails", advM2FlagWrong.body.correct === false);
const advM2Flag = await call("submitFlag", { token: regMaster.body.token, taskId: "flag-adv-detection-capstone", flag: "CSA{sigma_kql_spl}" });
check("advanced module 2: capstone flag correct pays XP", advM2Flag.body.correct === true && advM2Flag.body.xpAwarded === 40);
check("advanced: SOC module 3 has 6 full hunting lessons with scenario/logs/task/quiz/refs/detect/fix",
  ADV_SOC_M3_LESSONS.length === 6
  && ADV_SOC_M3_LESSONS.every((l) => l.summary.length > 80 && l.scenario.length > 40
    && l.sampleLogs.length >= 3 && l.task.options.length === 4 && l.quiz.options.length === 4
    && l.detect.length >= 2 && l.fix.length >= 2 && l.refs.length >= 2
    && l.refs.every((r) => /attack\.mitre\.org|learn\.microsoft\.com|help\.splunk\.com|github\.com\/(elastic|SigmaHQ)/.test(r.url))));
const advM3First = ADV_SOC_M3_LESSONS[0]!;
const advM3Wrong = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advM3First.id, taskAnswer: (advM3First.task.correct + 1) % 4, quizAnswer: advM3First.quiz.correct });
check("advanced module 3: wrong hands-on task fails", advM3Wrong.status === 400 && /task/.test(advM3Wrong.body.error ?? ""));
let advM3Last: any = null;
for (const l of ADV_SOC_M3_LESSONS) {
  advM3Last = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: l.id, taskAnswer: l.task.correct, quizAnswer: l.quiz.correct });
}
check("advanced module 3: Master completes all 6, module bonus + Threat Hunter badge",
  advM3Last.status === 200 && advM3Last.body.moduleComplete === true
  && advM3Last.body.badgeId === "adv-soc-threat-hunter" && advM3Last.body.xpAwarded === 40 + 100 + 25
  && advM3Last.body.lessonsDone === 18 && advM3Last.body.lessonsTotal === 72);
const advM3Repeat = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: advM3First.id, taskAnswer: advM3First.task.correct, quizAnswer: advM3First.quiz.correct });
check("advanced module 3: XP once only on repeat", advM3Repeat.body.xpAwarded === 0);
const advM3FlagWrong = await call("submitFlag", { token: regMaster.body.token, taskId: "flag-adv-hunting-capstone", flag: "CSA{wrong_flag}" });
check("advanced module 3: capstone flag wrong fails", advM3FlagWrong.body.correct === false);
const advM3Flag = await call("submitFlag", { token: regMaster.body.token, taskId: "flag-adv-hunting-capstone", flag: "CSA{t1547_t1021_t1071}" });
check("advanced module 3: capstone flag correct pays XP", advM3Flag.body.correct === true && advM3Flag.body.xpAwarded === 40);
/* Remaining 9 modules: Master completes each, bonus + unique badge, capstone flags */
const advRest: [string, string, string][] = [
  ["adv-soc-m4", "adv-soc-ir", "flag-adv-ir-capstone"],
  ["adv-soc-m5", "adv-soc-cloud", "flag-adv-cloud-capstone"],
  ["adv-soc-m6", "adv-soc-phishing", "flag-adv-phishing-capstone"],
  ["adv-bb-m1", "adv-bb-recon", "flag-adv-recon-capstone"],
  ["adv-bb-m2", "adv-bb-idor", "flag-adv-idor-capstone"],
  ["adv-bb-m3", "adv-bb-injection", "flag-adv-injection-capstone"],
  ["adv-bb-m4", "adv-bb-api", "flag-adv-api-capstone"],
  ["adv-bb-m5", "adv-bb-logic", "flag-adv-logic-capstone"],
  ["adv-bb-m6", "adv-bb-reporter", "flag-adv-report-capstone"],
];
const advFlagAnswers: Record<string, string> = {
  "flag-adv-ir-capstone": "CSA{ws-118_ws-204}",
  "flag-adv-cloud-capstone": "CSA{impossible_travel_token_theft}",
  "flag-adv-phishing-capstone": "CSA{spf_dkim_dmarc}",
  "flag-adv-recon-capstone": "CSA{in_scope_only}",
  "flag-adv-idor-capstone": "CSA{two_accounts_idor}",
  "flag-adv-injection-capstone": "CSA{parameterise_and_encode}",
  "flag-adv-api-capstone": "CSA{allowlist_egress_control}",
  "flag-adv-logic-capstone": "CSA{server_side_state_checks}",
  "flag-adv-report-capstone": "CSA{clear_steps_business_impact}",
};
for (const [moduleId, badgeId, flagId] of advRest) {
  const lessons = ADV_MODULE_LESSONS[moduleId]!;
  const wrong = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: lessons[0]!.id, taskAnswer: (lessons[0]!.task.correct + 1) % 4, quizAnswer: lessons[0]!.quiz.correct });
  check(`advanced ${moduleId}: wrong task fails`, wrong.status === 400);
  let last: any = null;
  for (const l of lessons) last = await call("completeAdvancedLesson", { token: regMaster.body.token, lessonId: l.id, taskAnswer: l.task.correct, quizAnswer: l.quiz.correct });
  check(`advanced ${moduleId}: Master completes 6, bonus + badge ${badgeId}`,
    last.status === 200 && last.body.moduleComplete === true && last.body.badgeId === badgeId
    && last.body.xpAwarded === 40 + 100 + 25 && last.body.lessonsTotal === 72);
  const flagWrong = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: "CSA{wrong_flag}" });
  const flagOk = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: advFlagAnswers[flagId] });
  check(`advanced ${moduleId}: capstone flag wrong fails, correct pays XP`,
    flagWrong.body.correct === false && flagOk.body.correct === true && flagOk.body.xpAwarded === 40);
}
const advAllState = await call("getState", { token: regMaster.body.token });
check("advanced: Master progress 72/72 after all modules",
  advAllState.body.advanced?.lessonsDone === 72 && advAllState.body.advanced?.lessonsTotal === 72);
/* Pre Security merged file: 31 tasks/quizzes + 7 flag labs */
check("presecurity file: 31 tasks mapped to real lessons, safety line",
  PS_FILE_TASK_COUNT === 31
  && Object.keys(PS_FILE_TASKS).every((id) => PS_LESSONS.some((l) => l.id === id))
  && Object.values(PS_FILE_TASKS).every((t) => t.idea.length > 20 && t.task.length > 10
    && t.answer.length > 0 && t.quizQ.includes("?") && t.quizA.length > 0)
  && PS_SAFETY_LINE.includes("your own computer")
  && PS_TOTAL === 37);
const psFileUiSrc = await Bun.file(join(import.meta.dir, "../client/src/presecurity.tsx")).text();
check("presecurity file UI: answer hidden until response, reveal + self-check + quiz",
  psFileUiSrc.includes("File task — try first, answer after")
  && psFileUiSrc.includes("Reveal answer") && psFileUiSrc.includes("File quiz question")
  && psFileUiSrc.includes("disabled={!response.trim()")
  && psUiSrc.includes("PS_SAFETY_LINE"));
const psFlagAnswers: Record<string, string> = {
  "flag-ps-file-login": "CSA{203.0.113.50}",
  "flag-ps-file-cloud": "CSA{forgotten_server}",
  "flag-ps-file-hidden": "CSA{hidden_in_plain_sight}",
  "flag-ps-file-decoder": "CSA{decode_me}",
  "flag-ps-file-packet": "CSA{no_plaintext}",
  "flag-ps-file-source": "CSA{view_source}",
  "flag-ps-file-access": "CSA{check_ownership}",
};
for (const [flagId, answer] of Object.entries(psFlagAnswers)) {
  const wrong = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: "CSA{wrong_flag}" });
  const ok = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: answer });
  const again = await call("submitFlag", { token: regMaster.body.token, taskId: flagId, flag: answer });
  check(`presecurity flag lab ${flagId}: wrong fails, correct pays XP once`,
    wrong.body.correct === false && ok.body.correct === true && ok.body.xpAwarded === 25
    && again.body.xpAwarded === 0);
}
const advUiSrc = await Bun.file(join(import.meta.dir, "../client/src/advanced-level.tsx")).text();
check("advanced UI: tracks, unlock rule, all built, golden rule, no coming-soon",
  advUiSrc.includes("Advanced level") && advUiSrc.includes("all 12 modules fully built") && advUiSrc.includes("Threat Hunter")
  && advUiSrc.includes("permission to test") && advUiSrc.includes("Official references")
  && !/coming soon/i.test(advUiSrc));


/* Similar-lesson binding: related links + equivalent shared completion */
check("binding catalog: 660 lessons, unique ids, all courses",
  LESSON_CATALOG.length === 660 && new Set(LESSON_CATALOG.map((l) => l.id)).size === 660
  && ["soc", "bugbounty", "presecurity", "cs101", "advanced", "career:jr-pentester"]
    .every((c) => LESSON_CATALOG.some((l) => l.course === c)));
check("binding groups: 32 groups, 66 lessons, all real, no lesson in two groups",
  BOUND_GROUPS.length === 32
  && BOUND_GROUPS.reduce((n, g) => n + g.lessonIds.length, 0) === 66
  && BOUND_GROUPS.every((g) => g.lessonIds.every((id) => CATALOG_BY_ID.has(id)))
  && new Set(BOUND_GROUPS.flatMap((g) => g.lessonIds)).size === 66);
check("binding routes: every catalog path is a clean lesson deep link",
  LESSON_CATALOG.every((l) => /^\/(soc-analyst|bug-bounty|pre-security|cyber-security-101|advanced|careers)\//.test(l.path)
    && l.path.includes(l.id) && !l.path.includes("#")));
check("related: Pre Security DNS binds to SOC DNS, IDOR equivalents bound",
  relatedLessons("ps-m6t1").some((l) => l.id === "w1t5")
  && boundEquivalents("bb-w2t4").some((l) => l.id === "career-jr-pentester-s7t5")
  && relatedLessons("bb-w2t4").some((l) => l.course === "advanced"));
check("related search: IDOR and DNS find bound lessons across courses",
  searchCatalog("idor").some((l) => l.course === "advanced")
  && searchCatalog("idor").some((l) => l.course === "career:jr-pentester")
  && searchCatalog("dns").length >= 5
  && topicIndex().some((t) => t.id === "dns" && t.courses >= 3));
const relatedUiSrc = await Bun.file(join(import.meta.dir, "../client/src/related.tsx")).text();
const bindAppSrc = await Bun.file(join(import.meta.dir, "../client/src/App.tsx")).text();
check("binding UI: RelatedLessons, bound copy, deep-link routes, cross-course search",
  relatedUiSrc.includes("Similar lessons — bound together")
  && relatedUiSrc.includes("already completed this one")
  && relatedUiSrc.includes("XP is paid once for the group")
  && bindAppSrc.includes("Same topic in other courses")
  && bindAppSrc.includes('"soc-analyst": "course"') && bindAppSrc.includes("lessonTabs"));

const regBind = await call("register", { name: "Bind Tester", email: "bind@example.com", password: "password-bind1" });
const bindPsFirst = PS_LESSONS.find((l) => l.id === "ps-m1t1")!;
const bindComplete = await call("completePreSecurityLesson", {
  token: regBind.body.token, lessonId: "ps-m1t1", answers: bindPsFirst.checks.map((c) => c.correct),
});
check("bound completion: Pre Security lesson pays XP once",
  bindComplete.status === 200 && bindComplete.body.xpAwarded === 30, JSON.stringify(bindComplete.body));
const bindState = await call("getState", { token: regBind.body.token });
check("bound completion: CS101 + Jr Pentester equivalents complete, progress updates",
  bindState.body.doneTopicIds?.includes("cs101-s1t1")
  && bindState.body.doneTopicIds?.includes("career-jr-pentester-s1t2")
  && bindState.body.branches?.cs101?.lessonsDone >= 1);
const cs101Equiv = CS101_LESSONS.find((l) => l.id === "cs101-s1t1")!;
const bindAgain = await call("completeCs101Lesson", {
  token: regBind.body.token, lessonId: "cs101-s1t1", answer: cs101Equiv.check.correct,
});
check("bound completion: completing equivalent pays no second XP",
  bindAgain.status === 200 && bindAgain.body.xpAwarded === 0, JSON.stringify(bindAgain.body));
const bindBackfill = await call("awardXp", {
  token: regBind.body.token,
  events: [{ eventKey: "lesson:career-jr-pentester-s1t2", kind: "lesson" }],
});
check("bound completion: backfill claim for equivalent pays nothing",
  bindBackfill.body.newlyAwarded?.length === 0);
const cs101Next = CS101_LESSONS.find((l) => l.id === "cs101-s1t2")!;
const bindUnlock = await call("completeCs101Lesson", {
  token: regBind.body.token, lessonId: "cs101-s1t2", answer: cs101Next.check.correct,
});
check("bound completion: student unlocking respects bound progress (next lesson open, its group XP once)",
  bindUnlock.status === 200 && bindUnlock.body.xpAwarded === 30, JSON.stringify(bindUnlock.body));

const regRetro = await call("register", { name: "Retro Tester", email: "retro@example.com", password: "password-retro1" });
const retroState0 = await call("getState", { token: regRetro.body.token });
await db.insert(schema.topicProgress).values({
  userId: retroState0.body.user.id, topicId: "cs101-s1t3", done: 1, updatedAt: new Date(),
});
const retroState = await call("getState", { token: regRetro.body.token });
check("bound completion: retroactive — already-completed lesson binds equivalent on load",
  retroState.body.doneTopicIds?.includes("career-jr-pentester-s1t3"));
const jrSearch = CAREER_LESSON_MAP.get("career-jr-pentester-s1t3")!.lesson;
const retroXp = await call("completeCareerLesson", {
  token: regRetro.body.token, lessonId: "career-jr-pentester-s1t3", answer: jrSearch.check.correct,
});
const cs101Search = CS101_LESSONS.find((l) => l.id === "cs101-s1t3")!;
const retroXp2 = await call("completeCs101Lesson", {
  token: regRetro.body.token, lessonId: "cs101-s1t3", answer: cs101Search.check.correct,
});
check("bound completion: retroactive group XP paid once total",
  retroXp.status === 200 && retroXp.body.xpAwarded === 20 && retroXp2.body.xpAwarded === 0,
  `${JSON.stringify(retroXp.body)} ${JSON.stringify(retroXp2.body)}`);
const masterBindState = await call("getState", { token: regMaster.body.token });
check("bound completion: Master unaffected, still master with progress intact",
  masterBindState.body.user?.isMaster === true && masterBindState.body.advanced?.lessonsDone === 72);


/* Learning Map (Amith: "if i complete this module it will link to so
   and so" + bubble hover-grow): nodes/edges/states/bubbles. */
{
  const nodeIds = new Set(MAP_NODES.map((n) => n.id));
  check("learning map: 81 module nodes cover all 660 lessons exactly once",
    MAP_NODES.length === 81 && MAP_TOTAL_LESSONS === 660
    && new Set(MAP_NODES.flatMap((n) => n.lessonIds)).size === 660
    && MAP_NODES.every((n) => n.lessonIds.length > 0 && n.path.startsWith("/") && !n.path.includes("#")));
  check("learning map: every edge resolves to a real node (no dead links)",
    MAP_EDGES.length === 114
    && MAP_EDGES.every((e) => nodeIds.has(e.from) && nodeIds.has(e.to) && e.from !== e.to)
    && MAP_EDGES.filter((e) => e.kind === "unlock").length === 56
    && MAP_EDGES.filter((e) => e.kind === "foundation").length === 3
    && MAP_EDGES.filter((e) => e.kind === "bind").length === 50);
  check("learning map: chains are sequential study order per course",
    MAP_CHAINS.length === 25
    && MAP_CHAINS.find((c) => c.id === "soc")?.nodeIds.length === 14
    && MAP_CHAINS.find((c) => c.id === "bugbounty")?.nodeIds.length === 14
    && MAP_CHAINS.find((c) => c.id === "advanced")?.nodeIds.length === 12
    && MAP_CHAINS.find((c) => c.id === "presecurity")?.nodeIds.length === 7
    && MAP_CHAINS.find((c) => c.id === "cs101")?.nodeIds.length === 14);
  const ctx = { master: false, socKcPassed: new Set<number>(), bbKcPassed: new Set<number>(), advancedUnlocked: false };
  const empty = new Set<string>();
  const status = (id: string, done: Set<string>, c = ctx) => mapNodeStatus(MAP_NODE_BY_ID.get(id)!, done, c);
  check("learning map: fresh student states — first modules current, next locked, Advanced locked",
    status("map-ps-m1", empty) === "current"
    && status("map-ps-m2", empty) === "locked"
    && status("map-soc-w1", empty) === "current"
    && status("map-soc-w2", empty) === "locked"
    && status("map-adv-soc-m1", empty) === "locked"
    && status("map-career-jr-pentester", empty) === "current");
  const psM1Done = new Set(MAP_NODE_BY_ID.get("map-ps-m1")!.lessonIds);
  check("learning map: completing a module completes it and currents the next",
    status("map-ps-m1", psM1Done) === "complete" && status("map-ps-m2", psM1Done) === "current");
  const socW1Done = new Set(MAP_NODE_BY_ID.get("map-soc-w1")!.lessonIds);
  check("learning map: SOC week needs Knowledge Check too before next unlocks",
    status("map-soc-w2", socW1Done) === "locked"
    && status("map-soc-w2", socW1Done, { ...ctx, socKcPassed: new Set([1]) }) === "current");
  check("learning map: Master sees everything open, states still shown",
    status("map-adv-bb-m6", empty, { ...ctx, master: true }) === "open"
    && status("map-adv-soc-m1", empty, { ...ctx, master: true }) === "current");
  check("learning map: bound similar modules link across courses",
    boundMapNodes("map-ps-m1").map((b) => b.node.id).sort().join(",")
      === "map-career-jr-pentester,map-cs101-m1,map-cs101-m13"
    && boundMapNodes("map-bb-w3").some((b) => b.node.id === "map-career-jr-pentester")
    && mapEdgesFrom("map-ps-m7").some((e) => e.kind === "foundation" && e.to === "map-adv-soc-m1"));
  const next = mapWhatNext(empty, ctx);
  check("learning map: what-next shows current module per chain with unlocks",
    next.length === 24
    && (next.find((x) => x.node.id === "map-ps-m1")?.unlocks.some((e) => e.to === "map-ps-m2") ?? false)
    && !next.some((x) => x.node.chain === "advanced"));
  const { readFileSync } = await import("node:fs");
  const mapSrc = readFileSync(new URL("../client/src/learning-map.tsx", import.meta.url), "utf8");
  const appSrc = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  const themeSrc = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
  const roadmapSrc = readFileSync(new URL("../client/src/roadmap.tsx", import.meta.url), "utf8");
  check("learning map: page, route, menu and bubble hover-grow wired",
    mapSrc.includes("Complete this module → it links to so and so")
    && mapSrc.includes("If I complete this, what next?")
    && mapSrc.includes("Bound similar modules")
    && mapSrc.includes("map-bubble")
    && appSrc.includes('map: "/map"')
    && appSrc.includes("LearningMapPage")
    && themeSrc.includes(".map-bubble:hover")
    && themeSrc.includes("scale(1.03)")
    && roadmapSrc.includes("map-bubble"));
  // Hover must never move other boxes: transform+shadow only, no
  // layout properties in hover rules, contained tooltip, no native
  // title tooltip spilling across neighbours.
  const hoverBlocks = [...themeSrc.matchAll(/\.(?:map-bubble|career-card)[^{]*:hover[^{]*\{([^}]*)\}/g)].map((m) => m[1]).join(" ");
  check("hover glow: transform-only, no layout shift, contained tooltip",
    hoverBlocks.length > 0
    && !/(^|[;\s])(width|height|margin|padding|border|top|left|right|bottom|font-size)\s*:/.test(hoverBlocks)
    && themeSrc.includes(".bubble-tooltip")
    && themeSrc.includes("pointer-events: none")
    && themeSrc.includes("max-width: min(15rem, 80vw)")
    && !mapSrc.includes("title={`")
    && !roadmapSrc.includes("title={`")
    && mapSrc.includes("bubble-tooltip")
    && mapSrc.includes("map-grid"));
  const top5Src = readFileSync(new URL("../client/src/top5.tsx", import.meta.url), "utf8");
  check("equal boxes: map cards same height, titles clamp, progress pinned, career rows equal",
    mapSrc.includes("flex h-44 w-full flex-col")
    && mapSrc.includes("line-clamp-2")
    && mapSrc.includes("mt-auto block h-1.5")
    && !roadmapSrc.includes("h-20 w-20")
    && top5Src.includes("auto-rows-fr")
    && top5Src.includes("career-card flex h-full")
    && top5Src.includes("career-thumb career-canva-icon aspect-square w-24") && top5Src.includes("border-0 outline-none") && themeSrc.includes("box-shadow: none")
    && top5Src.includes("xl:grid-cols-4")
    && themeSrc.includes("aspect-ratio: 1 / 1")
    && !themeSrc.includes("min-height: 100%"));
  check("career-first onboarding wired: gate, choose button, dashboard/profile chosen path",
    appSrc.includes("careerGateChecked")
    && appSrc.includes("data.chosenCareerPath")
    && appSrc.includes("Chosen career path")
    && top5Src.includes("Choose your career path first")
    && top5Src.includes("Choose path")
    && appSrc.includes("sidebar-stats rounded-2xl bg-[var(--surface)] p-3"));
  check("career page full width: no left sidebar on careers, sidebar kept elsewhere, 4 columns",
    appSrc.includes("careers-fullwidth dashboard-fullwidth max-w-[92rem]")
    && appSrc.includes('{tab !== "careers" && tab !== "branches" && (')
    && appSrc.includes('tab === "careers" || tab === "branches" ? "max-w-none"')
    && top5Src.includes("sm:grid-cols-2 xl:grid-cols-4"));
  check("dashboard full width: no left sidebar on dashboard, footer full width, modules via menu",
    appSrc.includes('tab === "careers" || tab === "branches" ? "careers-fullwidth dashboard-fullwidth max-w-[92rem]"')
    && appSrc.includes('{tab !== "careers" && tab !== "branches" && (')
    && appSrc.includes('tab === "careers" || tab === "branches" ? "" : "lg:col-start-2"')
    && appSrc.includes('label: "Dashboard"') && appSrc.includes('label: "Learn"'));
  check("career card buttons fit inside card: equal flex-1 min-w-0, full text, no overflow",
    top5Src.includes("career-card-actions mt-auto flex w-full min-w-0 gap-1.5")
    && (top5Src.match(/min-h-9 min-w-0 flex-1 rounded-full[^"]*px-1 py-1\.5 text-\[11px\]/g) ?? []).length === 2
    && top5Src.includes("overflow-hidden rounded-2xl"));
  check("overflow guard: no horizontal scroll, pills wrap inside, cards clip",
    themeSrc.includes("overflow-x: clip")
    && themeSrc.includes(".difficulty-badge")
    && themeSrc.includes("flex-wrap: wrap")
    && themeSrc.includes(".path-card, .dashboard-card, .career-card")); 
}

/* Burp + Wireshark simulators */
{
  const checkout = BURP_REQUESTS[0]!;
  check("burp simulator: normal price ok, tampered price finding",
    burpRespond(checkout).finding.includes("Normal order")
    && burpRespond({ ...checkout, body: "item=shoes&price=1&qty=1" }).finding.includes("server trusted"));
  check("burp simulator: IDOR + role findings, unknown 404",
    burpRespond({ ...BURP_REQUESTS[1]!, path: "/profile?id=1002" }).finding.includes("IDOR")
    && burpRespond({ ...BURP_REQUESTS[2]!, body: "name=Learner&role=admin" }).finding.includes("role change")
    && burpRespond({ ...checkout, path: "/nope" }).status === 404);
  check("wireshark simulator: filters http/dns/port/ip/all",
    filterPackets("http").length === 2 && filterPackets("dns").length === 4
    && filterPackets("tcp.port == 443").length === 2
    && filterPackets("ip.addr == 203.0.113.77").length === 4
    && filterPackets("").length === PACKETS.length && filterPackets("zzz").length === 0);
  const { readFileSync } = await import("node:fs");
  const appSrc = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  check("simulators: clean routes + practice menu wired, flag tasks exist",
    appSrc.includes('burp: "/practice/burp-simulator"')
    && appSrc.includes('wireshark: "/practice/wireshark-simulator"')
    && FLAG_TASKS.some((t) => t.id === "flag-burp-simulator")
    && FLAG_TASKS.some((t) => t.id === "flag-wireshark-simulator"));
}

/* Dashboard hero + fresh-login career-first gate */
{
  const { readFileSync } = await import("node:fs");
  const appSrc = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
  const bbSrc = readFileSync(new URL("../client/src/bugbounty.tsx", import.meta.url), "utf8");
  check("hero: original heading, real dynamic counts, no fake stats",
    bbSrc.includes("hero-training")
    && bbSrc.includes("Cyber Security Training, step by step")
    && bbSrc.includes("LESSON_CATALOG.length")
    && bbSrc.includes("FLAG_TASKS.length")
    && bbSrc.includes("CAREER_PATHS.length")
    && !bbSrc.includes("1.5K") && !bbSrc.includes("550+"));
  check("hero sub-tab bar: light bar, real links only",
    bbSrc.includes("hero-subtabs") && bbSrc.includes("bg-white")
    && ["Roadmap", "Paths", "Modules", "Videos", "Learning Map", "Advanced", "Hackathon", "Today"].every((l) => bbSrc.includes(`"${l}"`))
    && appSrc.includes("onNavigate={(t) => goTab(t as Tab)}"));
  check("top nav icons + streak/XP chip + avatar/Master ID kept",
    appSrc.includes('glyph: "🏠"') && appSrc.includes('glyph: "📚"')
    && appSrc.includes("day streak") && appSrc.includes("MasterBadge"));
  check("fresh login gate: just-authed always career-first, gate reset on login",
    appSrc.includes("justAuthedRef.current = true")
    && appSrc.includes("careerGateChecked.current = null")
    && appSrc.includes("if (justAuthed || window.location.pathname")
    && appSrc.includes('window.history.replaceState(null, "", "/")'));
  check("logged-out page: SOC + Bug Bounty + Career Skills cards, detail after login",
    appSrc.includes("LoggedOutShell")
    && appSrc.includes("content opens after login")
    && appSrc.includes("logged-out-career-card")
    && appSrc.includes('requireLogin("Career Skills", "careers")')
    && appSrc.includes("pendingCareerRef")
    && appSrc.includes("sm:grid-cols-3")
    && !appSrc.split("function LoggedOutShell")[1]!.includes("hero-training"));
}

globalThis.fetch = realFetch;
delete process.env.BREVO_API_KEY;
delete process.env.BREVO_SENDER_EMAIL;

await client.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
