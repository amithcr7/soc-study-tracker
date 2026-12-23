// Gamification layer: XP + levels, daily quest, boss quiz, celebrations.
// All words simple English first. XP/quest/boss results persist server-side.
import { useEffect, useMemo, useRef, useState } from "react";
import { BOSS_NAMES, BOSS_PASS_SCORE } from "./boss";
import { BANK_TOTAL, drawBossQuestions } from "./boss-bank";

/* ------------------------------- XP levels ------------------------------- */

export interface XpLevel {
  level: number;
  title: string;
  glyph: string;
  minXp: number;
}

export const XP_LEVELS: XpLevel[] = [
  { level: 1, title: "SOC Rookie", glyph: "🌱", minXp: 0 },
  { level: 2, title: "Log Reader", glyph: "📜", minXp: 300 },
  { level: 3, title: "Alert Hunter", glyph: "🎯", minXp: 800 },
  { level: 4, title: "Threat Spotter", glyph: "🔍", minXp: 1500 },
  { level: 5, title: "Incident Handler", glyph: "🚨", minXp: 2500 },
  { level: 6, title: "SOC Analyst", glyph: "🛡️", minXp: 4000 },
  { level: 7, title: "Senior Analyst", glyph: "⭐", minXp: 6000 },
  { level: 8, title: "SOC Master", glyph: "👑", minXp: 8500 },
];

export interface XpState {
  total: number;
  current: XpLevel;
  next: XpLevel | null;
  intoLevel: number;
  levelSpan: number;
  pct: number;
  toNext: number;
}

export function xpState(total: number): XpState {
  let current = XP_LEVELS[0] as XpLevel;
  for (const l of XP_LEVELS) if (total >= l.minXp) current = l;
  const next = XP_LEVELS.find((l) => l.minXp > total) ?? null;
  const intoLevel = total - current.minXp;
  const levelSpan = next ? next.minXp - current.minXp : Math.max(1, intoLevel);
  return {
    total,
    current,
    next,
    intoLevel,
    levelSpan,
    pct: next ? Math.min(100, Math.round((intoLevel / levelSpan) * 100)) : 100,
    toNext: next ? next.minXp - total : 0,
  };
}

export const XP_VALUES: Record<string, number> = {
  lesson: 50,
  mission: 40,
  badge: 25,
  boss: 150,
  quest: 75,
  "practice-quiz": 10,
  "practice-game": 30,
};

/* --------------------------------- dates --------------------------------- */

/** Today's date key in India time (Asia/Kolkata), whatever the device zone. */
export function istTodayKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function istDateKeyOfIso(iso: string): string {
  return istTodayKey(new Date(iso));
}

/* ------------------------------- daily quest ------------------------------ */

export interface QuestDef {
  id: string;
  title: string;
  simple: string;
  glyph: string;
  target: number;
  unit: string;
  goLabel: string;
  goTab: "course" | "practice" | "terminal" | "today";
}

export const QUESTS: QuestDef[] = [
  { id: "lesson-1", title: "Finish 1 lesson", simple: "Open your current lesson, learn it, do the lab, mark it complete.", glyph: "📚", target: 1, unit: "lesson", goLabel: "Go to lessons", goTab: "course" },
  { id: "mission-1", title: "Complete 1 terminal mission", simple: "Type real commands in the built-in terminal and finish one mission.", glyph: "⌨️", target: 1, unit: "mission", goLabel: "Open terminals", goTab: "terminal" },
  { id: "study-60", title: "Study 60 minutes today", simple: "Log 60 minutes of study today — learn, lab or revise, any mix.", glyph: "⏱️", target: 60, unit: "minutes", goLabel: "Open today's plan", goTab: "today" },
  { id: "quiz-8", title: "Answer 8 quiz questions correctly", simple: "Play Quiz mode in Practice. Each correct answer counts.", glyph: "❓", target: 8, unit: "correct answers", goLabel: "Play the quiz", goTab: "practice" },
  { id: "game-1", title: "Finish 1 practice game", simple: "Triage simulator, Match the Port, or know a full flashcard deck.", glyph: "🎮", target: 1, unit: "game", goLabel: "Open practice", goTab: "practice" },
  { id: "revise-30", title: "Revise for 30 minutes", simple: "Log a 30-minute Revise block today. Old lessons, strong memory.", glyph: "🔁", target: 30, unit: "revise minutes", goLabel: "Open today's plan", goTab: "today" },
  { id: "xp-100", title: "Earn 100 XP today", simple: "Lessons, missions, quiz answers, games — any XP counts.", glyph: "⭐", target: 100, unit: "XP", goLabel: "Go to lessons", goTab: "course" },
];

export function questForDate(dateKey: string): QuestDef {
  const [y = 2026, m = 1, d = 1] = dateKey.split("-").map(Number);
  const dayNumber = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  return QUESTS[((dayNumber % QUESTS.length) + QUESTS.length) % QUESTS.length] as QuestDef;
}

export interface QuestActivity {
  lessonsToday: number;
  missionsToday: number;
  minutesToday: number;
  reviseMinutesToday: number;
  quizCorrectToday: number;
  gamesToday: number;
  xpToday: number;
  courseComplete: boolean;
}

export function questProgress(quest: QuestDef, a: QuestActivity): number {
  switch (quest.id) {
    case "lesson-1":
      return a.courseComplete ? quest.target : Math.min(a.lessonsToday, quest.target);
    case "mission-1":
      return Math.min(a.missionsToday, quest.target);
    case "study-60":
      return Math.min(a.minutesToday, quest.target);
    case "quiz-8":
      return Math.min(a.quizCorrectToday, quest.target);
    case "game-1":
      return Math.min(a.gamesToday, quest.target);
    case "revise-30":
      return Math.min(a.reviseMinutesToday, quest.target);
    case "xp-100":
      return Math.min(a.xpToday, quest.target);
    default:
      return 0;
  }
}

/* ------------------------------ XP bar / pill ----------------------------- */

export function XpBar(props: { xp: XpState; compact?: boolean }) {
  const { xp } = props;
  return (
    <div
      role="img"
      aria-label={`Level ${xp.current.level} ${xp.current.title}, ${xp.total} XP${xp.next ? `, ${xp.toNext} XP to ${xp.next.title}` : ", highest level"}`}
    >
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-bold">
          <span aria-hidden="true">{xp.current.glyph} </span>
          Lv {xp.current.level} · {xp.current.title}
        </span>
        <span className="font-mono text-xs text-[var(--dim)]">
          ⭐ {xp.total.toLocaleString()} XP
          {xp.next ? ` · ${xp.toNext} to Lv ${xp.next.level}` : " · MAX"}
        </span>
      </div>
      <div className={`mt-1.5 overflow-hidden rounded-full bg-[var(--surface-2)] ${props.compact ? "h-2" : "h-3"}`}>
        <div
          className="xp-bar-fill h-full rounded-full"
          style={{ width: `${xp.pct}%` }}
        />
      </div>
      {!props.compact && xp.next && (
        <p className="mt-1 text-xs text-[var(--dim)]">
          Next level: {xp.next.glyph} {xp.next.title} at {xp.next.minXp.toLocaleString()} XP.
          Lessons +50 · missions +40 · boss +150 · daily quest +75.
        </p>
      )}
    </div>
  );
}

export function StreakFlame(props: { streak: number }) {
  return (
    <span
      className="inline-flex items-center gap-1"
      role="img"
      aria-label={`${props.streak} day study streak`}
    >
      <span aria-hidden="true" className={props.streak > 0 ? "flame" : undefined}>
        🔥
      </span>
      <span className="font-mono">{props.streak}</span>
    </span>
  );
}

/* ----------------------------- daily quest card ---------------------------- */

export function DailyQuestCard(props: {
  quest: QuestDef;
  progress: number;
  completed: boolean;
  streak: number;
  onGo: (tab: QuestDef["goTab"]) => void;
}) {
  const { quest, progress, completed } = props;
  const pct = Math.min(100, Math.round((progress / quest.target) * 100));
  return (
    <div
      className={`quest-card rounded-3xl p-5 ring-1 ${completed ? "ring-[var(--green)]" : "ring-[var(--amber)]"}`}
      style={{ background: "var(--surface)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs font-bold tracking-widest text-[var(--amber)] uppercase">
            🎯 Daily quest · bonus +75 XP
          </p>
          <h2 className="mt-1 text-lg leading-snug font-bold">
            <span aria-hidden="true">{quest.glyph} </span>
            {quest.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{quest.simple}</p>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-3 py-1.5 text-sm font-semibold whitespace-nowrap ring-1 ring-[var(--border)]">
          <StreakFlame streak={props.streak} />
          <span className="sr-only">day streak</span>
        </span>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: completed ? "var(--green)" : "var(--amber)" }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-[var(--dim)]" aria-live="polite">
          {completed
            ? "✅ Quest complete — +75 XP earned. New quest tomorrow!"
            : `${progress}/${quest.target} ${quest.unit} · new quest every day`}
        </p>
        {!completed && (
          <button
            type="button"
            aria-label={`Daily quest: ${quest.goLabel}`}
            onClick={() => props.onGo(quest.goTab)}
            className="min-h-11 rounded-full bg-[var(--amber)] px-4 py-2 text-sm font-bold text-white"
          >
            {quest.goLabel} →
          </button>
        )}
      </div>
    </div>
  );
}

/* --------------------------- floating +XP popups --------------------------- */

export interface XpFloat {
  id: number;
  xp: number;
  label: string;
}

export function XpFloaters(props: { floats: XpFloat[] }) {
  if (props.floats.length === 0) return null;
  return (
    <div className="xp-float-layer bottom-safe-offset-5" aria-live="polite" aria-label={props.floats.map((f) => `Plus ${f.xp} XP, ${f.label}`).join(". ")}>
      {props.floats.map((f, i) => (
        <span key={f.id} className="xp-float" style={{ animationDelay: `${i * 160}ms` }}>
          +{f.xp} XP <span className="xp-float-label">{f.label}</span>
        </span>
      ))}
    </div>
  );
}

/* ------------------------------ level-up popup ----------------------------- */

export function LevelUpPopup(props: { level: XpLevel; xpTotal: number; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Level up! You are now level ${props.level.level}, ${props.level.title}`}
    >
      <div className="pop-in w-full max-w-sm rounded-3xl bg-[var(--surface)] p-6 text-center shadow-2xl ring-2 ring-[var(--amber)]">
        <p className="font-mono text-xs font-bold tracking-widest text-[var(--amber)] uppercase">
          ⭐ Level up! ⭐
        </p>
        <p className="level-bounce mt-3 text-7xl" aria-hidden="true">
          {props.level.glyph}
        </p>
        <h2 className="mt-2 text-2xl font-bold">
          Level {props.level.level} — {props.level.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
          You crossed {props.level.minXp.toLocaleString()} XP (now {props.xpTotal.toLocaleString()} XP).
          Real SOC skills, real progress. Keep hunting, analyst!
        </p>
        <button
          type="button"
          aria-label="Close level up celebration"
          onClick={props.onClose}
          className="mt-5 min-h-11 w-full rounded-full bg-[var(--accent)] px-4 py-3 font-semibold text-[var(--on-accent)]"
        >
          Keep going 🚀
        </button>
      </div>
    </div>
  );
}

/* ---------------------------- unlock celebration --------------------------- */

export function UnlockPopup(props: {
  week: number;
  weekTitle: string;
  onClose: () => void;
  onGo: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Week ${props.week} unlocked: ${props.weekTitle}`}
    >
      <div className="pop-in w-full max-w-sm rounded-3xl bg-[var(--surface)] p-6 text-center shadow-2xl ring-2 ring-[var(--accent)]">
        <p className="unlock-shackle text-7xl" aria-hidden="true">
          🔓
        </p>
        <h2 className="mt-2 text-2xl font-bold">Week {props.week} unlocked!</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
          Boss defeated, module complete. New lessons are open:{" "}
          <strong className="text-[var(--text)]">{props.weekTitle}</strong>
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            aria-label={`Start week ${props.week} now`}
            onClick={props.onGo}
            className="min-h-11 flex-1 rounded-full bg-[var(--accent)] px-4 py-3 font-semibold text-[var(--on-accent)]"
          >
            Start Week {props.week} →
          </button>
          <button
            type="button"
            aria-label="Close unlock celebration"
            onClick={props.onClose}
            className="min-h-11 flex-1 rounded-full px-4 py-3 font-semibold ring-1 ring-[var(--border)]"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- boss quiz -------------------------------- */

export interface BossFinishResult {
  score: number;
  passed: boolean;
  firstPass: boolean;
  xpAwarded: number;
  bestScore: number;
}

export function BossQuiz(props: {
  week: number;
  weekTitle: string;
  topics: { id: string; title: string }[];
  onOpenLesson: (id: string) => void;
  bestScore: number | null;
  alreadyPassed: boolean;
  /** question id -> ISO time attended (server-persisted, this week) */
  seenAt: Map<string, string>;
  onMarkSeen: (questionIds: string[]) => void;
  onFinish: (score: number) => Promise<BossFinishResult>;
  onBack: () => void;
  onNextWeek?: () => void;
}) {
  const boss = BOSS_NAMES[props.week] ?? { name: "The Boss", glyph: "👹", taunt: "Answer well, analyst." };
  const [attempt, setAttempt] = useState(1);
  // Snapshot seen questions at mount; retries add this session's questions
  // locally, so every attempt draws only never-attended questions.
  const initialSeen = useRef(props.seenAt);
  const [sessionSeen, setSessionSeen] = useState<Map<string, string>>(new Map());
  const draw = useMemo(() => {
    const seen = new Map(initialSeen.current);
    for (const [id, at] of sessionSeen) seen.set(id, at);
    return drawBossQuestions(props.week, seen, attempt * 131 + props.week * 17);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.week, attempt]);
  const questions = draw.questions;
  const markedAttempt = useRef(0);
  useEffect(() => {
    if (markedAttempt.current === attempt || questions.length === 0) return;
    markedAttempt.current = attempt;
    props.onMarkSeen(questions.map((q) => q.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, questions]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [wrongTopicIndices, setWrongTopicIndices] = useState<number[]>([]);
  const [theoryScore, setTheoryScore] = useState(0);
  const [practicalScore, setPracticalScore] = useState(0);
  const [phase, setPhase] = useState<"fight" | "saving" | "done">("fight");
  const [result, setResult] = useState<BossFinishResult | null>(null);
  const [saveError, setSaveError] = useState("");

  const item = questions[index];
  const total = questions.length;
  const answered = index + (picked !== null ? 1 : 0);
  const bossHp = Math.max(0, total - score);
  const bossHpPct = Math.round((bossHp / total) * 100);
  const wrongSoFar = answered - score;
  const hearts = Math.max(0, total - BOSS_PASS_SCORE + 1 - wrongSoFar);

  const pick = (i: number) => {
    if (picked !== null || !item) return;
    setPicked(i);
    if (i === item.answer) {
      setScore((s) => s + 1);
      if (item.part === "theory") setTheoryScore((s) => s + 1);
      else setPracticalScore((s) => s + 1);
    } else {
      setWrongTopicIndices((w) => [...w, item.topicIndex]);
    }
  };

  const next = async () => {
    if (index + 1 < total) {
      setIndex(index + 1);
      setPicked(null);
      setShowHint(false);
      return;
    }
    setPhase("saving");
    setSaveError("");
    try {
      const r = await props.onFinish(score);
      setResult(r);
      setPhase("done");
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Could not save the boss result. Try again.");
      setPhase("fight");
    }
  };

  const retry = () => {
    // Everything attended this attempt becomes seen for the next draw.
    setSessionSeen((prev) => {
      const nextSeen = new Map(prev);
      const now = new Date().toISOString();
      for (const q of questions) nextSeen.set(q.id, now);
      return nextSeen;
    });
    setAttempt((a) => a + 1);
    setIndex(0);
    setPicked(null);
    setShowHint(false);
    setScore(0);
    setTheoryScore(0);
    setPracticalScore(0);
    setWrongTopicIndices([]);
    setResult(null);
    setPhase("fight");
  };

  if (phase === "done" && result) {
    const won = result.passed;
    return (
      <section className="mt-6 space-y-4">
        <div
          className={`pop-in rounded-3xl p-6 text-center ring-2 ${won ? "ring-[var(--green)]" : "ring-[var(--red)]"}`}
          style={{ background: "var(--surface)" }}
          role="status"
          aria-label={won ? `Knowledge Check passed. Score ${result.score} of ${total}, ${result.score * 5} percent` : `Knowledge Check not passed yet. Score ${result.score} of ${total}, ${result.score * 5} percent. You need 80 percent, ${BOSS_PASS_SCORE} of ${total}, to pass.`}
        >
          <p className={won ? "level-bounce text-7xl" : "text-7xl"} aria-hidden="true">
            {won ? "🏆" : boss.glyph}
          </p>
          <h2 className="mt-2 text-2xl font-bold">
            {won
              ? `✅ Knowledge Check passed — boss defeated!`
              : `Knowledge Check: ${result.score * 5}% — you need 80%`}
          </h2>
          <p className="mt-1 font-mono text-lg">
            Score {result.score}/{total} ({result.score * 5}%) · pass mark 80% ({BOSS_PASS_SCORE}/{total}) · best {result.bestScore}/{total}
          </p>
          <p className="mt-1 font-mono text-sm text-[var(--dim)]">
            📖 Theory {theoryScore}/10 · 🛠️ Practical {practicalScore}/10 · Questions seen:{" "}
            {Math.min(BANK_TOTAL, draw.seenInBank + total)}/{BANK_TOTAL} in this week&apos;s bank
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--dim)]">
            {won
              ? result.firstPass
                ? `Week ${props.week} module complete — badge earned${result.xpAwarded > 0 ? ` and +${result.xpAwarded} XP` : ""}! ${props.week < 14 ? `Week ${props.week + 1} is now unlocked.` : "That was the final boss — course complete!"}`
                : "Boss beaten again. Sharp as ever, analyst. (XP and badge were earned on your first victory.)"
              : `So close! You need ${BOSS_PASS_SCORE - result.score} more correct answer${BOSS_PASS_SCORE - result.score === 1 ? "" : "s"} to reach 80%. Revise the lessons below, then fight again — retries are unlimited and every retry draws fresh questions you have not attended before.`}
          </p>
          <div className="mx-auto mt-4 max-w-md">
            <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${(result.score / total) * 100}%`, background: won ? "var(--green)" : "var(--red)" }}
              />
            </div>
          </div>
          {!won && wrongTopicIndices.length > 0 && (
            <div className="mx-auto mt-4 max-w-md text-left">
              <h3 className="font-bold">📚 Revise these lessons, then retry:</h3>
              <ul className="mt-2 space-y-1.5">
                {[...new Set(wrongTopicIndices)]
                  .map((ti) => props.topics[ti])
                  .filter((t): t is { id: string; title: string } => Boolean(t))
                  .map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-label={`Revise lesson: ${t.title}`}
                        onClick={() => props.onOpenLesson(t.id)}
                        className="min-h-11 w-full rounded-xl bg-[var(--surface-2)] px-4 py-2.5 text-left font-semibold ring-1 ring-[var(--border)]"
                      >
                        📖 {t.title} <span aria-hidden="true" className="text-[var(--accent)]">→</span>
                      </button>
                    </li>
                  ))}
              </ul>
              <p className="mt-2 text-sm text-[var(--dim)]">
                Tip: in each lesson, read “Explain like I&apos;m new”, then answer its quiz out loud.
              </p>
            </div>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {won && props.onNextWeek && props.week < 14 && (
              <button
                type="button"
                aria-label={`Go to week ${props.week + 1} lessons`}
                onClick={props.onNextWeek}
                className="min-h-11 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]"
              >
                🔓 Start Week {props.week + 1} →
              </button>
            )}
            <button
              type="button"
              aria-label={won ? "Fight this boss again for practice" : "Retry the boss quiz"}
              onClick={retry}
              className={`min-h-11 rounded-full px-6 py-3 font-semibold ${won ? "ring-1 ring-[var(--border)]" : "bg-[var(--accent)] text-[var(--on-accent)]"}`}
            >
              {won ? "Fight again (practice)" : "⚔️ Fight again"}
            </button>
            <button
              type="button"
              aria-label="Back to course modules"
              onClick={props.onBack}
              className="min-h-11 rounded-full px-6 py-3 font-semibold ring-1 ring-[var(--border)]"
            >
              ← Back to modules
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!item) return null;
  const correct = picked !== null && picked === item.answer;

  return (
    <section className="mt-6 space-y-4">
      <button
        type="button"
        aria-label="Leave boss quiz and go back to modules"
        onClick={props.onBack}
        className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
      >
        ← Modules (boss waits for you)
      </button>

      <div className="overflow-hidden rounded-3xl bg-[#0b1220] text-white ring-1 ring-[#26344f]">
        <div className="p-5">
          <p className="font-mono text-xs font-bold tracking-widest text-[#f87171] uppercase">
            📝 Knowledge Check — Boss Quiz · Week {props.week} · {props.weekTitle}
          </p>
          <div className="mt-3 flex items-center gap-4">
            <span
              aria-hidden="true"
              className={`boss-idle flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/10 text-5xl ${picked !== null && correct ? "boss-hit" : ""}`}
            >
              {boss.glyph}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl leading-tight font-bold">{boss.name}</h2>
              <p className="mt-0.5 text-sm text-[#c7d5ea]">“{boss.taunt}”</p>
              <p className="mt-1 text-xs text-[#93a3bd]">
                20 questions (10 theory + 10 practical) · <strong className="text-amber-300">you need 80% ({BOSS_PASS_SCORE}/20) to pass</strong> · hints allowed · unlimited retries, fresh questions every time
                {props.bestScore !== null ? ` · your best: ${props.bestScore}/20` : ""}
                {props.alreadyPassed ? " · already defeated ✓ (practice fight)" : ""}
                {` · Questions seen: ${Math.min(draw.bankTotal, draw.seenInBank + total)}/${draw.bankTotal}`}
              </p>
            </div>
          </div>
          {draw.newCycle && (
            <p className="mt-3 rounded-xl bg-amber-400/15 px-3.5 py-2.5 text-sm text-amber-200 ring-1 ring-amber-300/40" role="status">
              🎉 You finished all 100 questions in this week&apos;s bank — starting a new round with
              the oldest questions.
            </p>
          )}
          <div className="mt-4">
            <div className="flex items-center justify-between font-mono text-xs">
              <span>BOSS HP {bossHp}/{total}</span>
              <span aria-label={`Your shield: ${hearts} hearts left`}>
                {"❤️".repeat(Math.max(0, hearts))}
                {"🖤".repeat(Math.max(0, total - BOSS_PASS_SCORE + 1 - hearts))}
              </span>
            </div>
            <div
              className="mt-1.5 h-4 overflow-hidden rounded-full bg-white/15"
              role="img"
              aria-label={`Boss health ${bossHp} of ${total}. Question ${index + 1} of ${total}. Score ${score}.`}
            >
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${bossHpPct}%`,
                  background: bossHpPct > 50 ? "#dc2626" : bossHpPct > 25 ? "#f59e0b" : "#4ade80",
                }}
              />
            </div>
            <p className="mt-1.5 font-mono text-xs text-[#93a3bd]">
              {item.part === "theory"
                ? `Part 1 · Theory ${Math.min(index + 1, 10)}/10`
                : `Part 2 · Practical ${index - 9}/10`}{" "}
              · Question {index + 1}/{total} · score {score} ⭐ (Theory {theoryScore} · Practical{" "}
              {practicalScore})
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <p className="mb-2">
          <span
            className={`inline-block rounded-full px-3 py-1 font-mono text-xs font-bold ${
              item.part === "theory"
                ? "bg-[var(--surface-2)] text-[var(--accent)] ring-1 ring-[var(--border)]"
                : "bg-[var(--amber)] text-white"
            }`}
          >
            {item.part === "theory" ? "📖 Part 1 · Theory" : "🛠️ Part 2 · Practical"} ·{" "}
            {item.part === "theory" ? `${index + 1}/10` : `${index - 9}/10`}
          </span>
        </p>
        <p className="text-[17px] leading-relaxed font-semibold">{item.q}</p>
        <div className="mt-3 space-y-2" role="group" aria-label="Boss question answer choices">
          {item.options.map((opt, i) => {
            const isAnswer = i === item.answer;
            const isPicked = i === picked;
            return (
              <button
                key={`${attempt}-${index}-${opt}`}
                type="button"
                aria-label={`Boss answer choice: ${opt}`}
                disabled={picked !== null}
                onClick={() => pick(i)}
                className={`min-h-11 w-full rounded-xl px-4 py-3 text-left font-medium ring-1 ring-[var(--border)] ${isPicked && !isAnswer ? "shake" : ""} ${picked !== null && isAnswer ? "pop-in" : ""}`}
                style={{
                  background:
                    picked === null
                      ? "var(--surface-2)"
                      : isAnswer
                        ? "var(--green)"
                        : isPicked
                          ? "var(--red)"
                          : "var(--surface-2)",
                  color: picked !== null && (isAnswer || isPicked) ? "#fff" : undefined,
                  opacity: picked !== null && !isAnswer && !isPicked ? 0.55 : 1,
                }}
              >
                {picked !== null && isAnswer ? "✓ " : isPicked ? "✗ " : ""}
                {opt}
              </button>
            );
          })}
        </div>

        {picked === null && !showHint && (
          <button
            type="button"
            aria-label="Show hint for this boss question"
            onClick={() => setShowHint(true)}
            className="mt-3 min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
          >
            💡 Hint (free, no penalty)
          </button>
        )}
        {showHint && picked === null && (
          <p className="pop-in mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
            <span className="font-semibold text-[var(--amber)]">Hint: </span>
            {item.hint}
          </p>
        )}

        {picked !== null && (
          <div className="pop-in mt-3" aria-live="polite">
            <p className="rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
              <strong>{correct ? "💥 Direct hit! Correct. " : "🛡️ Boss blocks it. Not quite. "}</strong>
              {item.why}
            </p>
            {saveError && <p className="mt-2 text-sm text-[var(--red)]">{saveError}</p>}
            <button
              type="button"
              aria-label={index + 1 >= total ? "Finish boss fight and see result" : "Next boss question"}
              disabled={phase === "saving"}
              onClick={() => void next()}
              className="mt-3 min-h-11 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)] disabled:opacity-50"
            >
              {phase === "saving"
                ? "Saving result…"
                : index + 1 >= total
                  ? "🏁 Finish the fight"
                  : "Next question →"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------ boss status card ----------------------------- */

export function BossStatusCard(props: {
  week: number;
  lessonsDone: number;
  lessonsTotal: number;
  bestScore: number | null;
  passed: boolean;
  attempts: number;
  seenCount: number;
  onFight: () => void;
}) {
  const boss = BOSS_NAMES[props.week] ?? { name: "The Boss", glyph: "👹", taunt: "" };
  const lessonsComplete = props.lessonsDone >= props.lessonsTotal;
  return (
    <div
      className={`rounded-2xl px-4 py-3.5 ring-1 ${props.passed ? "ring-[var(--green)]" : lessonsComplete ? "ring-[var(--red)]" : "ring-[var(--border)]"}`}
      style={{ background: "var(--surface-2)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">
            <span aria-hidden="true">{boss.glyph} </span>
            Knowledge Check — Boss: {boss.name}
          </p>
          <p className="mt-0.5 text-sm text-[var(--dim)]" aria-live="polite">
            {props.passed
              ? `✅ Knowledge Check passed — boss defeated, best score ${props.bestScore ?? BOSS_PASS_SCORE}/20 (${(props.bestScore ?? BOSS_PASS_SCORE) * 5}%)${props.attempts > 1 ? ` · ${props.attempts} attempts` : ""}. Module badge earned!`
              : lessonsComplete
                ? `📝 Knowledge Check ready — 20 questions (10 theory + 10 practical), boss not defeated yet${props.bestScore !== null ? ` (best ${props.bestScore}/20 = ${props.bestScore * 5}%, need 80%)` : ""}. Score 80% (16/20) to unlock Week ${props.week + 1} and earn the module badge.`
                : `🔒 Knowledge Check locked — finish all ${props.lessonsTotal} lessons first (${props.lessonsDone}/${props.lessonsTotal} done). Then score 80% (16/20) on the 20-question boss quiz (10 theory + 10 practical) to unlock the next week.`}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--dim)]">
            Questions seen: {props.seenCount}/{BANK_TOTAL} · retries always draw fresh questions
          </p>
        </div>
        <button
          type="button"
          aria-label={
            props.passed
              ? `Fight week ${props.week} boss again for practice`
              : lessonsComplete
                ? `Fight the week ${props.week} boss: ${boss.name}`
                : `Boss locked: finish week ${props.week} lessons first`
          }
          disabled={!lessonsComplete && !props.passed}
          onClick={props.onFight}
          className={`min-h-11 shrink-0 rounded-full px-5 py-2.5 font-bold disabled:opacity-45 ${
            lessonsComplete && !props.passed
              ? "boss-cta bg-[var(--red)] text-white"
              : "ring-1 ring-[var(--border)]"
          }`}
        >
          {props.passed ? "⚔️ Fight again" : lessonsComplete ? "📝 Start Knowledge Check" : "🔒 Locked"}
        </button>
      </div>
    </div>
  );
}
