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
