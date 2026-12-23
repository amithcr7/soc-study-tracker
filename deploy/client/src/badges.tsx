import { ALL_TOPICS, WEEKS, topicLevel, type Level } from "./curriculum";
import { addDaysKey, type SessionLike } from "./study";

/* ------------------------------------------------------------------ */
/* Badge definitions — earned from real saved progress                 */
/* ------------------------------------------------------------------ */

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

/* ------------------------------------------------------------------ */
/* Medal visual                                                        */
/* ------------------------------------------------------------------ */

const TIER_COLORS: Record<Tier, [string, string, string]> = {
  bronze: ["#e0a266", "#b0793f", "#7c4f21"],
  silver: ["#e8eef6", "#aebfd4", "#64748b"],
  gold: ["#ffe08a", "#f5c542", "#b45309"],
  trophy: ["#fff3c4", "#fbbf24", "#92400e"],
};

export function Medal(props: { badge: BadgeDef; earned: boolean; size?: number }) {
  const size = props.size ?? 72;
  const [light, mid, dark] = TIER_COLORS[props.badge.tier];
  const gid = `medal-${props.badge.id}-${size}`;
  return (
    <span
      aria-hidden="true"
      className="relative inline-block shrink-0"
      style={{
        width: size,
        height: size,
        filter: props.earned ? undefined : "grayscale(1)",
        opacity: props.earned ? 1 : 0.45,
      }}
    >
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <defs>
          <radialGradient id={gid} cx="38%" cy="32%" r="80%">
            <stop offset="0%" stopColor={light} />
            <stop offset="60%" stopColor={mid} />
            <stop offset="100%" stopColor={dark} />
          </radialGradient>
        </defs>
        {/* ribbons */}
        <path d="M36 52 L26 92 L40 84 L46 96 L50 58 Z" fill={dark} opacity="0.85" />
        <path d="M64 52 L74 92 L60 84 L54 96 L50 58 Z" fill={mid} opacity="0.9" />
        {/* medal disc */}
        <circle cx="50" cy="40" r="34" fill={`url(#${gid})`} stroke={dark} strokeWidth="2" />
        <circle cx="50" cy="40" r="27" fill="none" stroke={dark} strokeWidth="1.4" strokeDasharray="3 3" opacity="0.7" />
        {props.badge.tier === "trophy" && (
          <circle cx="50" cy="40" r="37" fill="none" stroke={mid} strokeWidth="2" strokeDasharray="2 5" />
        )}
      </svg>
      <span
        className="absolute inset-x-0 flex items-center justify-center"
        style={{ top: size * 0.13, height: size * 0.54, fontSize: size * 0.34, lineHeight: 1 }}
      >
        {props.badge.glyph}
      </span>
      {!props.earned && (
        <span
          className="absolute flex items-center justify-center rounded-full bg-[var(--surface)] ring-1 ring-[var(--border)]"
          style={{
            right: 0, bottom: size * 0.08, width: size * 0.3, height: size * 0.3,
            fontSize: size * 0.17, lineHeight: 1,
          }}
        >
          🔒
        </span>
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Badges page                                                         */
/* ------------------------------------------------------------------ */

export function BadgesTab(props: { badges: BadgeState[]; onNavigate: (tab: "course" | "practice" | "terminal") => void }) {
  const earned = props.badges.filter((b) => b.earned);
  const groups = [...new Set(props.badges.map((b) => b.group))];
  const next = props.badges
    .filter((b) => !b.earned && b.total > 1)
    .sort((a, b) => b.current / b.total - a.current / a.total)[0];
  return (
    <section className="mt-6 space-y-6">
      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h2 className="text-2xl font-bold">🏅 My badges</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Finish lessons, weeks, missions and games — earn a medal for each one. Bronze first,
          then silver, then gold. Locked badges show how close you are.
        </p>
        <div className="mt-4 flex items-center gap-4">
          <p className="font-mono text-3xl font-bold">
            {earned.length}
            <span className="text-lg text-[var(--dim)]">/{props.badges.length}</span>
          </p>
          <div className="min-w-0 flex-1">
            <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.round((earned.length / props.badges.length) * 100)}%`,
                  background: "linear-gradient(90deg,#b0793f,#f5c542)",
                }}
              />
            </div>
            <p className="mt-1.5 text-sm text-[var(--dim)]">
              {earned.length === 0
                ? "No badges yet — finish Lesson 1 to earn your first medal 🌱"
                : next
                  ? `Closest next badge: ${next.name} — ${next.progressLabel}. You can do it!`
                  : "Almost everything earned. Amazing work!"}
            </p>
          </div>
        </div>
        {earned.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1" aria-label="Your earned badges">
            {earned.map((b) => (
              <span key={b.id} title={`${b.name} — ${b.progressLabel}`}>
                <Medal badge={b} earned size={44} />
              </span>
            ))}
          </div>
        )}
      </div>

      {groups.map((group) => (
        <div key={group}>
          <h3 className="text-lg font-bold">{group}</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {props.badges
              .filter((b) => b.group === group)
              .map((b) => (
                <article
                  key={b.id}
                  aria-label={`${b.name} badge, ${b.earned ? b.progressLabel : `locked, ${b.progressLabel}`}. ${b.how}`}
                  className={`rounded-3xl p-4 text-center ring-1 ${
                    b.earned
                      ? "bg-[var(--surface)] ring-[var(--amber)]"
                      : "bg-[var(--surface)] ring-[var(--border)]"
                  } ${b.tier === "trophy" ? "col-span-2 sm:col-span-3" : ""}`}
                >
                  <Medal badge={b} earned={b.earned} size={b.tier === "trophy" ? 120 : 76} />
                  <h4 className="mt-1 leading-snug font-bold">{b.name}</h4>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{b.how}</p>
                  {b.earned ? (
                    <p className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-3 py-1 font-mono text-xs font-semibold text-[var(--amber)]">
                      ✓ {b.progressLabel}
                    </p>
                  ) : (
                    <div className="mt-2.5">
                      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-all"
                          style={{ width: `${Math.round((b.current / b.total) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-xs text-[var(--dim)]">{b.progressLabel}</p>
                    </div>
                  )}
                </article>
              ))}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2 pb-2">
        <button
          type="button"
          aria-label="Go to the course to earn more badges"
          onClick={() => props.onNavigate("course")}
          className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]"
        >
          📚 Earn more — go to lessons
        </button>
        <button
          type="button"
          aria-label="Go to practice games to earn badges"
          onClick={() => props.onNavigate("practice")}
          className="min-h-11 rounded-full px-5 py-2.5 font-semibold ring-1 ring-[var(--border)]"
        >
          🎮 Practice games
        </button>
        <button
          type="button"
          aria-label="Go to terminals to earn mission badges"
          onClick={() => props.onNavigate("terminal")}
          className="min-h-11 rounded-full px-5 py-2.5 font-semibold ring-1 ring-[var(--border)]"
        >
          ⌨️ Terminal missions
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Home page strip                                                     */
/* ------------------------------------------------------------------ */

export function BadgeStrip(props: { badges: BadgeState[]; onOpen: () => void }) {
  const earned = props.badges.filter((b) => b.earned);
  const recent = [...earned]
    .sort((a, b) => (b.earnedAt ?? "").localeCompare(a.earnedAt ?? ""))
    .slice(0, 6);
  const upcoming = props.badges
    .filter((b) => !b.earned && b.total > 1)
    .sort((a, b) => b.current / b.total - a.current / a.total)
    .slice(0, 3);
  return (
    <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold">
          🏅 My badges{" "}
          <span className="font-mono text-sm text-[var(--dim)]">
            {earned.length}/{props.badges.length}
          </span>
        </h2>
        <button
          type="button"
          aria-label="See all badges"
          onClick={props.onOpen}
          className="min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]"
        >
          See all badges →
        </button>
      </div>
      {earned.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
          Finish your first lesson to earn the <strong>First Step 🌱</strong> medal. There are{" "}
          {props.badges.length} badges to collect — one for every week, streaks, terminal
          missions, games, and a big trophy for finishing the course.
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-end gap-1" aria-label="Recently earned badges">
          {recent.map((b) => (
            <span key={b.id} title={`${b.name} — ${b.progressLabel}`} className="text-center">
              <Medal badge={b} earned size={56} />
            </span>
          ))}
        </div>
      )}
      {upcoming.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm text-[var(--dim)]">
          {upcoming.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate">
                Next: <strong className="text-[var(--text)]">{b.name}</strong>
              </span>
              <span className="shrink-0 font-mono text-xs">{b.progressLabel}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Unlock celebration popup                                            */
/* ------------------------------------------------------------------ */

export function BadgePopup(props: {
  badge: BadgeState;
  remaining: number;
  onClose: () => void;
  onSeeAll: () => void;
}) {
  const b = props.badge;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Badge unlocked: ${b.name}. ${b.how}`}
    >
      <div className="pop-in w-full max-w-sm rounded-3xl bg-[var(--surface)] p-6 text-center shadow-2xl ring-1 ring-[var(--amber)]">
        <p className="font-mono text-xs font-bold tracking-widest text-[var(--amber)] uppercase">
          {b.tier === "trophy" ? "🏆 Course complete!" : "🎉 Badge unlocked!"}
        </p>
        <div className="mt-2 flex justify-center">
          <Medal badge={b} earned size={b.tier === "trophy" ? 150 : 120} />
        </div>
        <h2 className="mt-1 text-2xl font-bold">{b.name}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{b.how}</p>
        <p className="mt-2 font-mono text-xs text-[var(--dim)]">
          {b.tier === "trophy" ? "Gold trophy" : `${b.tier[0]?.toUpperCase()}${b.tier.slice(1)} medal`}
          {props.remaining > 0 ? ` · ${props.remaining} more badge${props.remaining > 1 ? "s" : ""} unlocked too!` : ""}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            aria-label={props.remaining > 0 ? "See next unlocked badge" : "Close badge celebration"}
            onClick={props.onClose}
            className="min-h-11 flex-1 rounded-full bg-[var(--accent)] px-4 py-3 font-semibold text-[var(--on-accent)]"
          >
            {props.remaining > 0 ? "Next badge →" : "Great! 🎉"}
          </button>
          <button
            type="button"
            aria-label="See all my badges"
            onClick={props.onSeeAll}
            className="min-h-11 flex-1 rounded-full px-4 py-3 font-semibold ring-1 ring-[var(--border)]"
          >
            🏅 My badges
          </button>
        </div>
      </div>
    </div>
  );
}
