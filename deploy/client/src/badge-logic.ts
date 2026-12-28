/* Badge definitions + derivation — pure logic shared by client and server. */
import { ALL_TOPICS, WEEKS, topicLevel, type Level } from "./curriculum";
import { addDaysKey, type SessionLike } from "./study";

export type Tier = "bronze" | "silver" | "gold" | "trophy";

export interface BadgeDef {
  id: string;
  name: string;
  how: string;
  glyph: string;
  tier: Tier;
  group: string;
}

export interface BadgeState extends BadgeDef {
  earned: boolean;
  earnedAt: string | null;
  current: number;
  total: number;
  progressLabel: string;
}

export interface BadgeInput {
  doneSet: Set<string>;
  terminalDoneIds: Set<string>;
  sessions: SessionLike[];
  /** weeks whose boss quiz has been passed (module badge needs the boss too) */
  bossPassedWeeks?: Set<number>;
  /** SOC Mission game missions completed */
  socMissionsCompleted?: number;
  hackathonWeeks?: number;
  hackathonBest?: number;
  proHackathonAttempts?: number;
  proHackathonBest?: number;
  /** badgeId -> ISO date, from the server */
  persisted: Map<string, string>;
}

const WEEK_GLYPH: Record<number, string> = {
  1: "🌐", 2: "🔍", 3: "🐧", 4: "🪟", 5: "🛡️", 6: "🎯", 7: "📊",
  8: "🎣", 9: "🏠", 10: "🚨", 11: "📜", 12: "💼", 13: "🕵️", 14: "🔬",
};

function longestStreak(sessions: SessionLike[]): number {
  const days = [...new Set(sessions.map((s) => s.date))].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of days) {
    run = prev !== null && addDaysKey(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}

interface RawBadge extends BadgeDef {
  current: number;
  total: number;
  unit: string;
  /** practice badges have no saved progress to derive from */
  eventOnly?: boolean;
  /** extra condition beyond current>=total (e.g. boss defeated) */
  alsoRequired?: boolean;
  blockedLabel?: string;
}

function rawBadges(input: BadgeInput): RawBadge[] {
  const lessons = input.doneSet.size;
  const totalLessons = ALL_TOPICS.length;
  const hours = Math.floor(input.sessions.reduce((s, x) => s + x.minutes, 0) / 60);
  const streak = longestStreak(input.sessions);
  const missions = input.terminalDoneIds;
  const missionCount = (prefix: string) =>
    [...missions].filter((id) => id.startsWith(prefix)).length;
  const levelCount = (level: Level) => {
    const topics = ALL_TOPICS.filter((t) => topicLevel(t.id) === level);
    return { done: topics.filter((t) => input.doneSet.has(t.id)).length, total: topics.length };
  };

  const list: RawBadge[] = [
    {
      id: "first-lesson", name: "First Step", glyph: "🌱", tier: "bronze",
      group: "Course milestones", current: Math.min(lessons, 1), total: 1, unit: "lesson",
      how: "Finish your first lesson. Every SOC analyst started with lesson one.",
    },
    ...([10, 25, 50] as const).map((n): RawBadge => ({
      id: `lessons-${n}`,
      name: n === 10 ? "Getting Serious" : n === 25 ? "Quarter Way There" : "Halfway Hero",
      glyph: n === 10 ? "📚" : n === 25 ? "🧭" : "⭐",
      tier: n === 10 ? "bronze" : n === 25 ? "silver" : "gold",
      group: "Course milestones", current: Math.min(lessons, n), total: n, unit: "lessons",
      how: `Finish ${n} lessons in total.`,
    })),
    {
      id: "lessons-all", name: `All ${totalLessons} Lessons`, glyph: "🎓", tier: "gold",
      group: "Course milestones", current: lessons, total: totalLessons, unit: "lessons",
      how: `Finish every one of the ${totalLessons} lessons in the course.`,
    },
    ...WEEKS.map((w): RawBadge => ({
      id: `week-${w.week}`,
      name: `Week ${w.week}: ${w.title.split(" — ")[0] ?? w.title}`,
      glyph: WEEK_GLYPH[w.week] ?? "🏅",
      tier: w.level === "Foundation" ? "bronze" : w.level === "Core" ? "silver" : "gold",
      group: "Module badges — one per week",
      current: w.topics.filter((t) => input.doneSet.has(t.id)).length,
      total: w.topics.length, unit: "lessons",
      alsoRequired: input.bossPassedWeeks ? input.bossPassedWeeks.has(w.week) : undefined,
      blockedLabel: "⚔️ Lessons done — beat the boss!",
      how: `Finish all ${w.topics.length} lessons in Week ${w.week} and defeat the Week ${w.week} boss Knowledge Check (need 80%, 16/20) — ${w.title}.`,
    })),
    ...(["Foundation", "Core", "Advanced"] as Level[]).map((level): RawBadge => {
      const c = levelCount(level);
      return {
        id: `level-${level.toLowerCase()}`,
        name: `${level} Complete`,
        glyph: level === "Foundation" ? "🧱" : level === "Core" ? "⚔️" : "👑",
        tier: level === "Foundation" ? "silver" : "gold",
        group: "Levels & the big trophy",
        current: c.done, total: c.total, unit: "lessons",
        how: `Finish every ${level} lesson (${c.total} lessons).`,
      };
    }),
    {
      id: "course-complete", name: "SOC Analyst Ready", glyph: "🏆", tier: "trophy",
      group: "Levels & the big trophy", current: lessons, total: totalLessons, unit: "lessons",
      how: "Finish the whole course — all 14 weeks, Foundation to Advanced. The big one!",
    },
    ...([3, 7, 14, 30] as const).map((n): RawBadge => ({
      id: `streak-${n}`,
      name: n === 3 ? "3-Day Streak" : n === 7 ? "One Full Week" : n === 14 ? "Two Weeks Strong" : "30-Day Machine",
      glyph: "🔥",
      tier: n === 3 ? "bronze" : n === 7 ? "silver" : "gold",
      group: "Streaks & study hours",
      current: Math.min(streak, n), total: n, unit: "days in a row",
      how: `Study ${n} days in a row. Log a session every day to keep the fire alive.`,
    })),
    ...([10, 50, 100] as const).map((n): RawBadge => ({
      id: `hours-${n}`,
      name: n === 10 ? "10 Hours In" : n === 50 ? "50-Hour Analyst" : "100-Hour Pro",
      glyph: "⏱️",
      tier: n === 10 ? "bronze" : n === 50 ? "silver" : "gold",
      group: "Streaks & study hours",
      current: Math.min(hours, n), total: n, unit: "hours studied",
      how: `Study ${n} hours in total (logged sessions).`,
    })),
    {
      id: "terminal-first", name: "First Mission", glyph: "⌨️", tier: "bronze",
      group: "Terminal missions", current: Math.min(missions.size, 1), total: 1, unit: "mission",
      how: "Finish your first built-in terminal mission.",
    },
    ...(
      [
        ["linux", "Linux Hunter", "🐧"],
        ["windows", "Windows Watcher", "🪟"],
        ["siem", "SIEM Searcher", "🔎"],
      ] as const
    ).map(([kind, name, glyph]): RawBadge => ({
      id: `terminal-${kind}`, name, glyph, tier: "silver",
      group: "Terminal missions",
      current: missionCount(`${kind}-`), total: 8, unit: "missions",
      how: `Finish all 8 ${kind === "siem" ? "SIEM (SPL + KQL)" : kind === "linux" ? "Linux" : "Windows PowerShell"} terminal missions.`,
    })),
    {
      id: "terminal-all", name: "Terminal Master", glyph: "💻", tier: "gold",
      group: "Terminal missions", current: missions.size, total: 24, unit: "missions",
      how: "Finish all 24 terminal missions and solve the full attack story.",
    },
    {
      id: "practice-quiz-perfect", name: "Perfect Quiz", glyph: "💯", tier: "gold",
      group: "Practice games", current: 0, total: 1, unit: "perfect score", eventOnly: true,
      how: "Score 10/10 in the Practice quiz.",
    },
    {
      id: "practice-triage", name: "Alert Triage Pro", glyph: "🚨", tier: "silver",
      group: "Practice games", current: 0, total: 1, unit: "simulator run", eventOnly: true,
      how: "Finish the log triage simulator in Practice (all 8 alerts).",
    },
    {
      id: "practice-match", name: "Port Master", glyph: "🚪", tier: "bronze",
      group: "Practice games", current: 0, total: 1, unit: "game", eventOnly: true,
      how: "Match all 6 ports correctly in Match the Port.",
    },
    {
      id: "soc-mission-first", name: "First Incident", glyph: "🚨", tier: "bronze",
      group: "SOC Missions", current: Math.min(input.socMissionsCompleted ?? 0, 1), total: 1, unit: "mission",
      how: "Complete your first SOC Mission game mission.",
    },
    {
      id: "soc-mission-half", name: "Incident Handler", glyph: "🛡️", tier: "silver",
      group: "SOC Missions", current: Math.min(input.socMissionsCompleted ?? 0, 4), total: 4, unit: "missions",
      how: "Complete 4 SOC Missions.",
    },
    {
      id: "soc-mission-all", name: "SOC Mission Master", glyph: "🏆", tier: "gold",
      group: "SOC Missions", current: input.socMissionsCompleted ?? 0, total: 8, unit: "missions",
      how: "Complete all 8 SOC Missions — brute force to SQL injection.",
    },
    {
      id: "hackathon-first", name: "Hackathon Runner", glyph: "🏁", tier: "bronze",
      group: "Hackathon", current: Math.min(input.hackathonWeeks ?? 0, 1), total: 1, unit: "hackathon week",
      how: "Finish your first weekly Hackathon Challenge run.",
    },
    {
      id: "hackathon-s", name: "Hackathon Champion", glyph: "👑", tier: "gold",
      group: "Hackathon", current: Math.min(input.hackathonBest ?? 0, 900), total: 900, unit: "best score",
      how: "Score 900/1000 (Grade S) in a Hackathon Challenge.",
    },
    {
      id: "pro-hackathon-first", name: "Pro Hackathon Finisher", glyph: "🏆", tier: "silver",
      group: "Hackathon", current: Math.min(input.proHackathonAttempts ?? 0, 1), total: 1, unit: "pro run",
      how: "Finish the Pro Hackathon 3-phase SOC loop (detection, debugging, live IR).",
    },
    {
      id: "pro-hackathon-s", name: "Pro Hackathon Champion", glyph: "👑", tier: "gold",
      group: "Hackathon", current: Math.min(input.proHackathonBest ?? 0, 900), total: 900, unit: "best score",
      how: "Score 900/1000 (Grade S) in the Pro Hackathon.",
    },
  ];
  return list;
}

export function computeBadges(input: BadgeInput): BadgeState[] {
  return rawBadges(input).map((b) => {
    const earnedAt = input.persisted.get(b.id) ?? null;
    const derived = !b.eventOnly && b.current >= b.total && b.alsoRequired !== false;
    const earned = derived || earnedAt !== null;
    return {
      ...b,
      earned,
      earnedAt,
      current: earned ? b.total : b.current,
      progressLabel: earned
        ? earnedAt
          ? `Earned ${new Date(earnedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`
          : "Earned!"
        : b.eventOnly
          ? "Not done yet"
          : b.current >= b.total && b.alsoRequired === false && b.blockedLabel
            ? b.blockedLabel
            : `${b.current}/${b.total} ${b.unit}`,
    };
  });
}

export const TOTAL_BADGES = 43;

