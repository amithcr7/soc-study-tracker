export type Kind = "learn" | "lab" | "revise";

export interface SessionLike {
  date: string;
  minutes: number;
  kind: Kind;
}

export const KIND_LABEL: Record<Kind, string> = {
  learn: "Learn",
  lab: "Lab",
  revise: "Revise",
};

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function addDaysKey(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00`);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function minutesOn(sessions: SessionLike[], key: string, kind?: Kind): number {
  return sessions
    .filter((s) => s.date === key && (kind === undefined || s.kind === kind))
    .reduce((sum, s) => sum + s.minutes, 0);
}

/** Consecutive days with any study, counting today or yesterday as the anchor. */
export function currentStreak(sessions: SessionLike[]): number {
  const days = new Set(sessions.map((s) => s.date));
  let cursor = todayKey();
  if (!days.has(cursor)) cursor = addDaysKey(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysKey(cursor, -1);
  }
  return streak;
}

export function last7Days(sessions: SessionLike[]): { key: string; label: string; minutes: number }[] {
  const today = todayKey();
  const out: { key: string; label: string; minutes: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const key = addDaysKey(today, -i);
    const d = new Date(`${key}T00:00:00`);
    out.push({
      key,
      label: d.toLocaleDateString(undefined, { weekday: "narrow" }),
      minutes: minutesOn(sessions, key),
    });
  }
  return out;
}

export function fmtMinutes(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function fmtHours(min: number): string {
  const h = min / 60;
  return `${h % 1 === 0 ? h.toFixed(0) : h.toFixed(1)}h`;
}

/** Current roadmap week (1–12) from the plan start date, or null if unset/future. */
export function currentWeek(startDate: string | null): number | null {
  if (!startDate) return null;
  const start = new Date(`${startDate}T00:00:00`).getTime();
  const today = new Date(`${todayKey()}T00:00:00`).getTime();
  const diffDays = Math.floor((today - start) / 86_400_000);
  if (diffDays < 0) return null;
  return Math.min(12, Math.floor(diffDays / 7) + 1);
}

/* ---------- study pace: 1h / 2h / 3+ hours a day ---------- */
export type StudyPace = 1 | 2 | 3;

export interface PacePlan {
  pace: StudyPace;
  label: string;
  short: string;
  blocks: Record<Kind, number>;
  totalMinutes: number;
  finishEstimate: string;
  /** Days to finish the whole 99-lesson course at this pace (simple calc). */
  courseDays: number;
  blurb: string;
}

export const PACE_PLANS: Record<StudyPace, PacePlan> = {
  1: {
    pace: 1, label: "1 hour a day", short: "1h/day",
    blocks: { learn: 30, lab: 20, revise: 10 }, totalMinutes: 60,
    finishEstimate: "Finish in about 6 months", courseDays: 182,
    blurb: "Slow and steady. Good if you have a job or college.",
  },
  2: {
    pace: 2, label: "2 hours a day", short: "2h/day",
    blocks: { learn: 60, lab: 45, revise: 15 }, totalMinutes: 120,
    finishEstimate: "Finish in about 3.5 months", courseDays: 105,
    blurb: "Balanced pace. Learn, practise, revise every day.",
  },
  3: {
    pace: 3, label: "3+ hours a day", short: "3+h/day",
    blocks: { learn: 90, lab: 90, revise: 30 }, totalMinutes: 210,
    finishEstimate: "Finish in about 14 weeks", courseDays: 98,
    blurb: "Fast track. Best if SOC is your main goal now.",
  },
};

export const PACE_LIST: PacePlan[] = [PACE_PLANS[1], PACE_PLANS[2], PACE_PLANS[3]];

export function pacePlan(pace: number | undefined | null): PacePlan {
  return pace === 1 || pace === 2 ? PACE_PLANS[pace] : PACE_PLANS[3];
}

export function paceSplitText(plan: PacePlan): string {
  return `${plan.blocks.learn}m learn · ${plan.blocks.lab}m lab · ${plan.blocks.revise}m revise`;
}

/** Simple estimated finish date from remaining lessons at this pace. */
export function estimatedFinish(plan: PacePlan, lessonsDone: number, lessonsTotal: number): { dateLabel: string; daysLeft: number } {
  const remaining = Math.max(0, lessonsTotal - lessonsDone);
  if (remaining === 0) return { dateLabel: "Course complete 🎉", daysLeft: 0 };
  const daysLeft = Math.max(1, Math.ceil((remaining / lessonsTotal) * plan.courseDays));
  const d = new Date();
  d.setDate(d.getDate() + daysLeft);
  return {
    dateLabel: d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }),
    daysLeft,
  };
}
