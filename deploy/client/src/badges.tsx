import { computeBadges, TOTAL_BADGES, type BadgeDef, type BadgeState, type Tier } from "./badge-logic";
export { computeBadges, TOTAL_BADGES };
export type { BadgeDef, BadgeState, BadgeInput, Tier } from "./badge-logic";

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
