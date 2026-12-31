import { useEffect, useMemo, useRef, useState } from "react";
import {
  BB_ALL_LESSONS, BB_BADGES, BB_GOLDEN_RULES, BB_KC_PASS, BB_LABS, BB_WEEKS,
  BB_WEEK_OFFSET, bbDrawQuestions, bbEarnedBadgeIds,
  type BbLab, type BbLesson, type BbWeek,
} from "./bugbounty-data";
import { BB_ADV_DAILY_SHAPE, BB_ADV_MODULES, type BbAdvModule } from "./bugbounty-advanced-data";
import { BB_ADV_EXTRA_LESSONS } from "./bugbounty-advanced-lessons";
import { FlagForLesson, HintLadder, RoomHeader } from "./top5";
import { isMasterOpen, MASTER_OPEN_NOTE } from "./master-open";
import { RelatedLessons } from "./related";
import { DifficultyBadge, DifficultyLegend } from "./difficulty";
import { LESSON_CATALOG } from "./related-data";
import { FLAG_TASKS } from "./top5-data";
import { CAREER_PATHS } from "./career-data";
import heroSoc from "./assets/hero-soc.webp";

export interface BbBossRow { week: number; bestScore: number; attempts: number; passedAt: string | null }

export function bbWeekUnlockedClient(week: BbWeek, done: Set<string>, kcPassed: Set<number>): boolean {
  if (isMasterOpen()) return true; // Master ID: no course locks
  if (week.week <= 1) return true;
  const prev = BB_WEEKS.find((w) => w.week === week.week - 1);
  if (prev && prev.lessons.every((l) => done.has(l.id)) && kcPassed.has(week.week - 1)) return true;
  return week.lessons.some((l) => done.has(l.id));
}

function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
      <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Dashboard: Continue learning card, learning path cards, and a
    right-side stats panel shown only once. Original design. */
export function BranchesHome(props: {
  soc: { lessonsDone: number; lessonsTotal: number; kcPassed: number; kcTotal: number };
  bugBounty: { lessonsDone: number; lessonsTotal: number; kcPassed: number; kcTotal: number; labsDone: number; labsTotal: number };
  userName?: string;
  continueTitle: string;
  onContinue: () => void;
  stats: { streak: number; level: number; levelTitle: string; xpTotal: number; badges: number; badgesTotal: number };
  onOpenSoc: () => void;
  onOpenBugBounty: () => void;
  onOpenRoadmap: () => void;
  onOpenMap?: () => void;
  onOpenBadges: () => void;
  chosenCareerTitle?: string | null;
  onOpenCareers?: () => void;
  onNavigate?: (tab: string) => void;
}) {
  const socPct = Math.round((props.soc.lessonsDone / Math.max(1, props.soc.lessonsTotal)) * 100);
  const bbPct = Math.round((props.bugBounty.lessonsDone / Math.max(1, props.bugBounty.lessonsTotal)) * 100);
  const paths = [
    {
      icon: "🛡️", name: "SOC Analyst", difficulty: "Beginner → Advanced",
      desc: "Blue Team defence — logs, SIEM, phishing, incident response.",
      done: props.soc.lessonsDone, total: props.soc.lessonsTotal, pct: socPct,
      meta: `Knowledge Checks ${props.soc.kcPassed}/${props.soc.kcTotal} passed`,
      onOpen: props.onOpenSoc, cta: props.soc.lessonsDone > 0 ? "Continue path →" : "Start path →",
    },
    {
      icon: "🐞", name: "Bug Bounty", difficulty: "Intermediate → Expert",
      desc: "Legal, scope-only web security — 40 core + 30 Advanced Real-Time lessons and simulator labs.",
      done: props.bugBounty.lessonsDone, total: props.bugBounty.lessonsTotal, pct: bbPct,
      meta: `Knowledge Checks ${props.bugBounty.kcPassed}/${props.bugBounty.kcTotal} passed · labs ${props.bugBounty.labsDone}/${props.bugBounty.labsTotal}`,
      onOpen: props.onOpenBugBounty, cta: props.bugBounty.lessonsDone > 0 ? "Continue path →" : "Start path →",
    },
  ];
  return (
    <section className="dashboard-grid mt-2">
      <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Dashboard</p>
      {isMasterOpen() && <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold">{MASTER_OPEN_NOTE}</p>}
      {props.chosenCareerTitle && (
        <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold">
          💼 Your chosen career path: {props.chosenCareerTitle}{" "}
          {props.onOpenCareers && (
            <button type="button" onClick={props.onOpenCareers} className="font-bold text-[var(--accent)] underline-offset-2 hover:underline">
              Change path
            </button>
          )}
        </p>
      )}
      <h2 className="mt-1 text-2xl font-bold">Welcome back{props.userName ? `, ${props.userName.split(" ")[0]}` : ""} 👋</h2>
      {/* Hero (original design/text/image): big training heading, real
          counts from site data, light sub-tab bar with real links. */}
      <article className="hero-training mt-4 grid min-w-0 overflow-hidden rounded-t-3xl bg-gradient-to-br from-[#0d1b33] via-[#10233f] to-[#0a2e2a] text-white ring-1 ring-[var(--border)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="min-w-0 p-6 sm:p-8">
          <h3 className="text-3xl leading-tight font-extrabold sm:text-5xl">Cyber Security Training, step by step</h3>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
            Learn by doing, in simple English — free, interactive and browser-based.
            Investigate alerts, practise in safe labs, and build real job skills at your pace.
          </p>
          <dl className="mt-6 grid max-w-lg grid-cols-3 gap-3">
            {([
              [LESSON_CATALOG.length, "Lessons"],
              [FLAG_TASKS.length, "Flag labs"],
              [CAREER_PATHS.length, "Career paths"],
            ] as const).map(([num, label]) => (
              <div key={label} className="min-w-0">
                <dd className="text-2xl font-extrabold sm:text-3xl">{num}</dd>
                <dt className="text-xs font-semibold text-white/75 sm:text-sm">{label}</dt>
              </div>
            ))}
          </dl>
          <button type="button" onClick={props.onContinue} aria-label={`Continue learning: ${props.continueTitle}`}
            className="mt-6 min-h-12 w-full rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)] sm:w-auto">
            ▶ Continue learning
          </button>
        </div>
        <div className="relative min-h-48 min-w-0 lg:min-h-full">
          <img src={heroSoc} alt="Original illustration of a security analyst watching dashboards beside a glowing shield"
            className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#10233f] via-transparent to-transparent" aria-hidden="true" />
        </div>
      </article>
      <nav aria-label="Learn sections" className="hero-subtabs mt-0 flex gap-1 overflow-x-auto rounded-b-3xl bg-white px-3 py-2 text-slate-900 shadow-sm">
        {([
          ["🗺️", "Roadmap", "roadmap"], ["💼", "Paths", "careers"], ["🧩", "Modules", "map"],
          ["🎬", "Videos", "videos"], ["🧭", "Learning Map", "map"], ["🚀", "Advanced", "advanced"],
          ["🏆", "Hackathon", "hackathon"], ["🗓️", "Today", "today"],
        ] as const).map(([glyph, label, tabKey]) => (
          <button key={label} type="button" aria-label={`Open ${label}`}
            onClick={() => props.onNavigate?.(tabKey)}
            className="min-h-11 shrink-0 rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap hover:bg-emerald-50 hover:text-emerald-700">
            <span aria-hidden="true">{glyph}</span> {label}
          </button>
        ))}
      </nav>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-4">
          <article className="dashboard-card glow-current rounded-3xl bg-[var(--surface)] p-5 ring-2 ring-[var(--accent)] sm:p-6">
            <p className="font-mono text-xs tracking-widest text-[var(--accent)] uppercase">Continue learning</p>
            <h3 className="mt-2 text-xl font-bold sm:text-2xl">{props.continueTitle}</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">Pick up right where you left off — simple English, hands-on steps, quick check.</p>
            <button type="button" onClick={props.onContinue} aria-label={`Continue learning: ${props.continueTitle}`}
              className="glow-current mt-4 min-h-12 w-full rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)] sm:w-auto">
              ▶ Continue learning
            </button>
          </article>

          <h3 className="text-lg font-bold">Learning paths</h3>
          <DifficultyLegend />
          <div className="grid min-w-0 items-stretch gap-4 sm:grid-cols-2">
            {paths.map((path) => (
              <article key={path.name} className="path-card dashboard-card flex h-full min-w-0 flex-col overflow-hidden rounded-3xl bg-[var(--surface)] p-5">
                <div className="flex min-h-14 min-w-0 flex-wrap items-start justify-between gap-2">
                  <p className="text-4xl" aria-hidden="true">{path.icon}</p>
                  <DifficultyBadge label={path.difficulty} />
                </div>
                <h4 className="mt-2 text-xl font-bold">{path.name}</h4>
                <p className="mt-1 min-h-15 text-sm text-[var(--dim)]">{path.desc}</p>
                <p className="mt-3 font-mono text-xs text-[var(--dim)]">{path.total} lessons · {path.done} done · {path.pct}%</p>
                <ProgressBar pct={path.pct} />
                <p className="mt-1.5 mb-4 min-h-8 font-mono text-xs text-[var(--dim)]">{path.meta}</p>
                <button type="button" onClick={path.onOpen} aria-label={`Open ${path.name} learning path`}
                  className="path-card-cta mt-auto min-h-11 w-full rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)]">
                  {path.cta}
                </button>
              </article>
            ))}
          </div>

        </div>

        <div className="grid gap-4">
        <aside aria-label="Your progress" className="dashboard-card rounded-3xl bg-[var(--surface)] p-5">
          <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Your progress</p>
          <dl className="mt-3 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--dim)]">🔥 Streak</dt>
              <dd className="font-mono font-bold">{props.stats.streak} day{props.stats.streak === 1 ? "" : "s"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--dim)]">⭐ Level</dt>
              <dd className="font-mono font-bold">Lv {props.stats.level} · {props.stats.levelTitle}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--dim)]">✨ XP</dt>
              <dd className="font-mono font-bold text-[var(--amber)]">{props.stats.xpTotal.toLocaleString()} XP</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--dim)]">🏅 Badges</dt>
              <dd className="font-mono font-bold">{props.stats.badges}/{props.stats.badgesTotal}</dd>
            </div>
          </dl>
          <button type="button" onClick={props.onOpenBadges} aria-label="Open badges and XP page"
            className="mt-4 min-h-11 w-full rounded-full bg-[var(--surface-2)] py-2.5 font-semibold">
            View badges →
          </button>
        </aside>

        <button type="button" onClick={props.onOpenRoadmap} aria-label="Open the Cyber Security Learning Roadmap"
          className="dashboard-card min-h-11 w-full rounded-3xl bg-[var(--surface)] px-5 py-4 text-left">
          <span className="font-bold">🗺️ Cyber Security Learning Roadmap</span>
          <span className="mt-0.5 block text-sm text-[var(--dim)]">Computer basics → Pre Security → Foundations → SOC Analyst / Bug Bounty → Job Ready. See the full path.</span>
        </button>
        {props.onOpenMap && (
          <button type="button" onClick={props.onOpenMap} aria-label="Open the Learning Map: complete this module, it links to so and so"
            className="dashboard-card min-h-11 w-full rounded-3xl bg-[var(--surface)] px-5 py-4 text-left">
            <span className="font-bold">🧭 Learning Map</span>
            <span className="mt-0.5 block text-sm text-[var(--dim)]">Complete this module → it unlocks and binds to so and so. See every link.</span>
          </button>
        )}
        </div>
      </div>
    </section>
  );
}

type BbView = { kind: "home" } | { kind: "lesson"; lesson: BbLesson } | { kind: "lab"; lab: BbLab } | { kind: "kc"; week: BbWeek } | { kind: "adv"; module: BbAdvModule };

export function BugBountyTab(props: {
  doneSet: Set<string>;
  flagsDone?: string[];
  bossByWeek: Map<number, BbBossRow>;
  bossSeenByWeek: Map<number, Map<string, string>>;
  labDoneIds: Set<string>;
  persistedBadges: Map<string, string>;
  onToggleDone: (topicId: string, done: boolean) => void;
  onFinishKc: (week: number, answers: { questionId: string; choice: string }[]) => Promise<{ score: number; passed: boolean; firstPass: boolean; xpAwarded: number; bestScore: number }>;
  onSubmitLab: (labId: string, answers: number[]) => Promise<{ passed: boolean; correct: number; total: number; xpAwarded: number; badgesAwarded: string[] }>;
  initialLessonId?: string | null;
  onOpenCertificates: () => void;
  onNotice: (msg: string) => void;
  onSaveNote: (text: string) => Promise<void>;
}) {
  const [view, setView] = useState<BbView>({ kind: "home" });
  useEffect(() => {
    const id = props.initialLessonId;
    if (!id) return;
    const core = BB_ALL_LESSONS.find((l) => l.id === id);
    if (core) { setView({ kind: "lesson", lesson: core }); return; }
    const advModule = BB_ADV_MODULES.find((m) => m.lesson.id === id
      || (BB_ADV_EXTRA_LESSONS[m.num] ?? []).some((l) => l.id === id));
    if (advModule) setView({ kind: "adv", module: advModule });
  }, [props.initialLessonId]);
  const kcPassed = useMemo(
    () => new Set([...props.bossByWeek.entries()].filter(([, b]) => b.passedAt).map(([w]) => w)),
    [props.bossByWeek],
  );
  const doneCount = BB_ALL_LESSONS.filter((l) => props.doneSet.has(l.id)).length;
  const earnedBadges = bbEarnedBadgeIds(props.doneSet, kcPassed, props.labDoneIds);
  const nextLesson = BB_ALL_LESSONS.find((l) => !props.doneSet.has(l.id)
    && bbWeekUnlockedClient(BB_WEEKS.find((w) => w.lessons.some((x) => x.id === l.id)) as BbWeek, props.doneSet, kcPassed));

  if (view.kind === "lesson") {
    return <BbLessonView lesson={view.lesson} done={props.doneSet.has(view.lesson.id)} doneSet={props.doneSet} flagsDone={props.flagsDone ?? []}
      onBack={() => setView({ kind: "home" })}
      onToggle={(done) => props.onToggleDone(view.lesson.id, done)} />;
  }
  if (view.kind === "lab") {
    return <BbLabView lab={view.lab} alreadyDone={props.labDoneIds.has(view.lab.id)}
      onBack={() => setView({ kind: "home" })} onSubmit={props.onSubmitLab} onNotice={props.onNotice} />;
  }
  if (view.kind === "adv") {
    const m = view.module;
    return <BbAdvModuleView module={m} lessonDone={props.doneSet.has(m.lesson.id)} extraDone={props.doneSet} flagsDone={props.flagsDone ?? []}
      onToggleExtra={(id, done) => props.onToggleDone(id, done)}
      labDone={props.labDoneIds.has(m.lab.id)}
      onBack={() => setView({ kind: "home" })}
      onToggleLesson={(done) => props.onToggleDone(m.lesson.id, done)}
      onOpenLab={() => setView({ kind: "lab", lab: m.lab })}
      onSaveNote={props.onSaveNote} onNotice={props.onNotice} />;
  }
  if (view.kind === "kc") {
    const w = view.week;
    return <BbKcView week={w} seenAt={props.bossSeenByWeek.get(BB_WEEK_OFFSET + w.week) ?? new Map()}
      bestScore={props.bossByWeek.get(w.week)?.bestScore ?? null} alreadyPassed={kcPassed.has(w.week)}
      onBack={() => setView({ kind: "home" })}
      onOpenLesson={(lesson) => setView({ kind: "lesson", lesson })}
      onFinish={(answers) => props.onFinishKc(w.week, answers)} />;
  }

  return (
    <section className="mt-6">
      <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Bug Bounty · Apprentice → Practitioner → Expert</p>
      <h2 className="mt-1 text-2xl font-bold">🐞 Bug Bounty</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">{BB_ALL_LESSONS.length + 30} lessons total (40 core + 30 advanced) · {BB_WEEKS.length} weeks · {BB_LABS.length + BB_ADV_MODULES.length} simulator labs · 🔥 {BB_ADV_MODULES.length} Advanced Real-Time modules (5 lessons each) · Knowledge Check every week (need 80%, 16/20) · weekly + final certificates.</p>
      {isMasterOpen() && <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold">{MASTER_OPEN_NOTE}</p>}
      <ProgressBar pct={Math.round((doneCount / BB_ALL_LESSONS.length) * 100)} />
      <p className="mt-1.5 font-mono text-xs text-[var(--dim)]">{doneCount}/{BB_ALL_LESSONS.length} lessons done · Knowledge Checks {kcPassed.size}/{BB_WEEKS.length} passed · labs {props.labDoneIds.size}/{BB_LABS.length}</p>

      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5 ring-2 ring-[var(--amber)]">
        <h3 className="font-bold">⚖️ Golden rules — read first, every time</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {BB_GOLDEN_RULES.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">
          🗓️ <b>Daily 45 minutes:</b> 15 min learn + 25 min lab + 5 min notes. Practice on PortSwigger Academy labs with Burp Suite Community (free). SOC study stays first.
        </p>
        {nextLesson && (
          <button type="button" onClick={() => setView({ kind: "lesson", lesson: nextLesson })}
            aria-label={`Continue Bug Bounty: ${nextLesson.title}`}
            className="mt-3 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-semibold text-black">
            ▶ Next lesson: {nextLesson.title}
          </button>
        )}
      </div>


      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5 ring-2 ring-[var(--red)]">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">New · Advanced level · Real-time experience</p>
        <h3 className="mt-1 text-xl font-bold">🔥 Advanced Real-Time Track</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">Work like a real hunter: scope → map → hypothesis → two-account test → minimum proof → report. Fake targets (shop.example) and legal labs only — never test a real site without a program's written permission.</p>
        <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">🗓️ {BB_ADV_DAILY_SHAPE}</p>
        <p className="mt-2 font-mono text-xs text-[var(--dim)]">{BB_ADV_MODULES.filter((m) => props.labDoneIds.has(m.lab.id)).length}/{BB_ADV_MODULES.length} advanced labs passed · modules unlock one by one</p>
        <div className="mt-3 grid gap-2">
          {BB_ADV_MODULES.map((m) => {
            const prev = BB_ADV_MODULES.find((x) => x.num === m.num - 1);
            const unlocked = isMasterOpen() || m.num <= 1 || props.doneSet.has(m.lesson.id) || props.labDoneIds.has(m.lab.id)
              || (!!prev && props.doneSet.has(prev.lesson.id) && props.labDoneIds.has(prev.lab.id));
            const done = props.doneSet.has(m.lesson.id) && props.labDoneIds.has(m.lab.id);
            return (
              <button key={m.num} type="button" disabled={!unlocked}
                onClick={() => setView({ kind: "adv", module: m })}
                aria-label={unlocked ? `Open Advanced Real-Time Module ${m.num}: ${m.title}` : `Advanced Real-Time Module ${m.num} locked`}
                className="min-h-11 rounded-2xl px-4 py-3 text-left ring-1 ring-[var(--border)] disabled:opacity-55">
                <span className="font-bold">{m.glyph} Module {m.num} · {m.title} {done ? "✓ done" : unlocked ? "" : "🔒"}</span>
                <span className="block text-sm text-[var(--dim)]">{unlocked ? m.focus : `Finish Module ${m.num - 1} lesson + lab to unlock.`}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {BB_WEEKS.map((w) => {
          const unlocked = bbWeekUnlockedClient(w, props.doneSet, kcPassed);
          const lessonsDone = w.lessons.filter((l) => props.doneSet.has(l.id)).length;
          const lab = BB_LABS.find((l) => l.week === w.week);
          const kcReady = unlocked && lessonsDone === w.lessons.length && !kcPassed.has(w.week);
          if (!unlocked) {
            return (
              <article key={w.week} className="rounded-3xl bg-[var(--surface)] p-5 opacity-70 ring-1 ring-[var(--border)]">
                <p className="font-mono text-xs text-[var(--dim)]">WEEK {w.week} · {w.level.toUpperCase()} · 🔒 LOCKED</p>
                <h3 className="mt-1 font-bold">{w.title}</h3>
                <p className="mt-1 text-sm text-[var(--dim)]">Finish Week {w.week - 1} lessons and pass its Knowledge Check (16/20) to unlock.</p>
              </article>
            );
          }
          return (
            <details key={w.week} open={kcReady || lessonsDone < w.lessons.length} className="rounded-3xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
              <summary className="cursor-pointer list-none px-5 py-4 [&::-webkit-details-marker]:hidden"
                aria-label={`Bug Bounty Week ${w.week}: ${w.title}, ${lessonsDone} of ${w.lessons.length} lessons done`}>
                <p className="font-mono text-xs text-[var(--dim)]">WEEK {w.week} · {w.level.toUpperCase()}{kcPassed.has(w.week) ? " · ✓ KNOWLEDGE CHECK PASSED" : kcReady ? " · 📝 KNOWLEDGE CHECK READY" : ""}</p>
                <h3 className="mt-1 font-bold">{w.title}</h3>
                <p className="mt-1 text-sm text-[var(--dim)]">{w.focus}</p>
                <ProgressBar pct={Math.round((lessonsDone / w.lessons.length) * 100)} />
                <p className="mt-1 font-mono text-xs text-[var(--dim)]">{lessonsDone}/{w.lessons.length} lessons</p>
              </summary>
              <div className="px-5 pb-5">
                <ul className="space-y-1">
                  {w.lessons.map((l) => {
                    const done = props.doneSet.has(l.id);
                    return (
                      <li key={l.id} className="flex items-start gap-1">
                        <label className="flex flex-1 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-[var(--surface-2)]">
                          <input type="checkbox" checked={done} aria-label={`Mark done: ${l.title}`}
                            onChange={(e) => props.onToggleDone(l.id, e.target.checked)}
                            className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
                          <span>
                            <span className={done ? "text-[var(--dim)] line-through" : "font-medium"}>{done ? <span aria-hidden="true" className="font-bold text-[var(--green)] no-underline">✓ </span> : null}{l.title}</span>
                            <span className="block text-sm text-[var(--dim)]">{l.simple}</span>
                          </span>
                        </label>
                        <button type="button" aria-label={`Open lesson: ${l.title}`}
                          onClick={() => setView({ kind: "lesson", lesson: l })}
                          className="mt-1.5 shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
                          Lesson
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {lab && (
                  <button type="button" onClick={() => setView({ kind: "lab", lab })}
                    aria-label={`Open simulator lab: ${lab.title}`}
                    className="mt-3 min-h-11 w-full rounded-full py-2.5 font-semibold ring-1 ring-[var(--green)]">
                    {lab.glyph} Simulator lab: {lab.title} {props.labDoneIds.has(lab.id) ? "✓ done" : "(+40 XP)"}
                  </button>
                )}
                <button type="button" disabled={!isMasterOpen() && lessonsDone < w.lessons.length}
                  onClick={() => setView({ kind: "kc", week: w })}
                  aria-label={!isMasterOpen() && lessonsDone < w.lessons.length
                    ? `Knowledge Check Week ${w.week} locked until all lessons done`
                    : `Start Bug Bounty Week ${w.week} Knowledge Check`}
                  className="mt-2 min-h-11 w-full rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-40">
                  📝 {kcPassed.has(w.week) ? `Knowledge Check passed ✓ best ${props.bossByWeek.get(w.week)?.bestScore ?? ""}/20 — retry` : !isMasterOpen() && lessonsDone < w.lessons.length ? `Knowledge Check — finish ${w.lessons.length - lessonsDone} more lesson(s) first` : "Start Knowledge Check (20 questions, need 16/20)"}
                </button>
              </div>
            </details>
          );
        })}
      </div>

      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">🏅 Bug Bounty badges ({earnedBadges.length}/{BB_BADGES.length})</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {BB_BADGES.map((b) => {
            const earned = earnedBadges.includes(b.id) || props.persistedBadges.has(b.id);
            return (
              <li key={b.id} className={`rounded-2xl px-3.5 py-3 ring-1 ring-[var(--border)] ${earned ? "" : "opacity-55"}`}>
                <p className="font-semibold">{b.glyph} {b.title} {earned ? "✓" : ""}</p>
                <p className="text-sm text-[var(--dim)]">{b.desc}</p>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={props.onOpenCertificates} aria-label="Open my certificates"
          className="mt-4 min-h-11 w-full rounded-full py-2.5 font-semibold ring-1 ring-[var(--amber)]">
          🎓 Bug Bounty weekly + final certificates
        </button>
        <p className="mt-2 text-sm text-[var(--dim)]">Free practice: PortSwigger Academy (Apprentice → Practitioner → Expert labs) + Burp Suite Community. Legal labs and invited programs only.</p>
      </div>
    </section>
  );
}

function BbLessonView(props: { lesson: BbLesson; done: boolean; doneSet: Set<string>; flagsDone: string[]; onBack: () => void; onToggle: (done: boolean) => void }) {
  const l = props.lesson;
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <button type="button" onClick={props.onBack} aria-label="Back to Bug Bounty branch" className="text-sm font-semibold text-[var(--accent)]">← Bug Bounty branch</button>
      <h2 className="mt-2 text-2xl font-bold">{l.title}</h2>
      <RoomHeader course="bugbounty" lessonId={l.id} title={l.title} done={props.done} />
      <FlagForLesson lessonId={l.id} flagsDone={props.flagsDone} />
      <h3 className="mt-4 font-bold">Explain like I&apos;m new</h3>
      <p className="mt-1 leading-relaxed">{l.simple}</p>
      <h3 className="mt-4 font-bold">Real-life example</h3>
      <p className="mt-1 leading-relaxed">{l.example}</p>
      <h3 className="mt-4 font-bold">Key points</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">{l.points.map((p) => <li key={p}>{p}</li>)}</ul>
      <h3 className="mt-4 font-bold">Hard words, simple meanings</h3>
      <ul className="mt-1 space-y-1">{l.hardWords.map(([w, m]) => <li key={w}><b>{w}</b> — {m}</li>)}</ul>
      <h3 className="mt-4 font-bold">Practical steps (safe lab only)</h3>
      <ol className="mt-1 list-decimal space-y-1 pl-5">{l.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">✅ <b>Expected output:</b> {l.expected}</p>
      <h3 className="mt-5 font-bold">Quick check</h3>
      <p className="mt-1">{l.check.q}</p>
      <div className="mt-2 grid gap-2">
        {l.check.options.map((opt, i) => (
          <button key={opt} type="button" onClick={() => setPicked(i)} aria-label={`Answer: ${opt}`}
            className={`min-h-11 rounded-xl px-4 py-2.5 text-left ring-1 ${picked === i ? (i === l.check.answer ? "ring-2 ring-[var(--green)]" : "ring-2 ring-[var(--red)]") : "ring-[var(--border)]"}`}>
            {opt}{picked === i ? (i === l.check.answer ? " ✓" : " ✗") : ""}
          </button>
        ))}
      </div>
      {picked !== null && <p className="mt-2 text-sm" role="status">{picked === l.check.answer ? "🎉 Correct! " : "Not quite. "}{l.check.why}</p>}
      <HintLadder questionKey={l.id} />
      <button type="button" onClick={() => props.onToggle(!props.done)}
        aria-label={props.done ? `Mark lesson not done: ${l.title}` : `Mark lesson done: ${l.title}`}
        className="mt-5 min-h-11 w-full rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)]">
        {props.done ? "✓ Lesson done — tap to undo" : "Mark lesson done (+50 XP)"}
      </button>
      <RelatedLessons lessonId={l.id} doneSet={props.doneSet} />
    </section>
  );
}

function BbLabView(props: {
  lab: BbLab; alreadyDone: boolean; onBack: () => void;
  onSubmit: (labId: string, answers: number[]) => Promise<{ passed: boolean; correct: number; total: number; xpAwarded: number; badgesAwarded: string[] }>;
  onNotice: (msg: string) => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(props.lab.steps.map(() => null));
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const finish = async () => {
    if (answers.some((a) => a === null)) { setResult("Answer every step first."); return; }
    setBusy(true);
    try {
      const res = await props.onSubmit(props.lab.id, answers as number[]);
      setResult(res.passed
        ? `🎉 Lab passed! ${props.lab.success}${res.xpAwarded > 0 ? ` +${res.xpAwarded} XP` : ""}`
        : `Score ${res.correct}/${res.total}. Wrong answers do not pass — read the hints and try again.`);
      if (res.passed) props.onNotice(`🧪 ${props.lab.title} complete!`);
    } catch (e) {
      setResult(e instanceof Error ? e.message : "Could not save the lab. Try again.");
    } finally { setBusy(false); }
  };
  return (
    <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <button type="button" onClick={props.onBack} aria-label="Back to Bug Bounty branch" className="text-sm font-semibold text-[var(--accent)]">← Bug Bounty branch</button>
      <h2 className="mt-2 text-2xl font-bold">{props.lab.glyph} {props.lab.title}</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">Safe simulator — fake accounts and fake sites only. {props.alreadyDone ? "Already completed ✓ (XP paid once)." : "+40 XP on pass."}</p>
      <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-3 py-2">{props.lab.scenario}</p>
      {props.lab.steps.map((step, si) => (
        <div key={step.prompt} className="mt-5">
          <h3 className="font-bold">Step {si + 1}. {step.prompt}</h3>
          <div className="mt-2 grid gap-2">
            {step.options.map((opt, oi) => (
              <button key={opt} type="button" aria-label={`Step ${si + 1} answer: ${opt}`}
                onClick={() => setAnswers((a) => a.map((v, i) => (i === si ? oi : v)))}
                className={`min-h-11 rounded-xl px-4 py-2.5 text-left ring-1 ${answers[si] === oi ? "ring-2 ring-[var(--accent)]" : "ring-[var(--border)]"}`}>
                {opt}
              </button>
            ))}
          </div>
          {answers[si] !== null && (
            <p className="mt-1.5 text-sm" role="status">
              {answers[si] === step.correct ? "✓ Correct. " : "✗ Not safe/correct. "}{step.why}
            </p>
          )}
        </div>
      ))}
      {result && <p className="mt-4 rounded-xl bg-[var(--surface-2)] px-3 py-2 font-semibold" role="status">{result}</p>}
      <button type="button" disabled={busy} onClick={finish} aria-label={`Finish lab: ${props.lab.title}`}
        className="mt-5 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-semibold text-black disabled:opacity-50">
        {busy ? "Checking…" : "Finish lab — server checks my answers"}
      </button>
    </section>
  );
}

function BbKcView(props: {
  week: BbWeek; seenAt: Map<string, string>; bestScore: number | null; alreadyPassed: boolean;
  onBack: () => void; onOpenLesson: (lesson: BbLesson) => void;
  onFinish: (answers: { questionId: string; choice: string }[]) => Promise<{ score: number; passed: boolean; firstPass: boolean; xpAwarded: number; bestScore: number }>;
}) {
  const [attempt, setAttempt] = useState(1);
  const initialSeen = useRef(props.seenAt);
  const [sessionSeen, setSessionSeen] = useState<Map<string, string>>(new Map());
  const questions = useMemo(() => {
    const seen = new Map(initialSeen.current);
    for (const [id, at] of sessionSeen) seen.set(id, at);
    return bbDrawQuestions(props.week.week, seen, attempt * 131 + props.week.week * 17);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.week.week, attempt]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<{ questionId: string; choice: string }[]>([]);
  const [wrongTopics, setWrongTopics] = useState<number[]>([]);
  const [phase, setPhase] = useState<"fight" | "saving" | "done">("fight");
  const [result, setResult] = useState<{ score: number; passed: boolean; firstPass: boolean; xpAwarded: number; bestScore: number } | null>(null);
  const [error, setError] = useState("");
  const item = questions[index];
  const total = questions.length;

  const pick = (i: number) => {
    if (picked !== null || !item) return;
    setPicked(i);
    setAnswers((a) => [...a, { questionId: item.id, choice: item.options[i] ?? "" }]);
    if (i !== item.answer) setWrongTopics((w) => [...w, item.topicIndex]);
  };
  const next = async () => {
    if (index + 1 < total) { setIndex(index + 1); setPicked(null); return; }
    setPhase("saving"); setError("");
    try {
      const r = await props.onFinish(answers);
      setResult(r); setPhase("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Try again.");
      setPhase("fight");
    }
  };
  const retry = () => {
    setSessionSeen((prev) => {
      const m = new Map(prev);
      const now = new Date().toISOString();
      for (const q of questions) m.set(q.id, now);
      return m;
    });
    setAttempt((a) => a + 1); setIndex(0); setPicked(null); setAnswers([]);
    setWrongTopics([]); setResult(null); setPhase("fight");
  };

  if (phase === "done" && result) {
    return (
      <section className="mt-6 rounded-3xl bg-[var(--surface)] p-6 text-center ring-2 ring-[var(--border)]" role="status">
        <p className="text-6xl" aria-hidden="true">{result.passed ? "🏆" : "🐞"}</p>
        <h2 className="mt-2 text-2xl font-bold">{result.passed ? "✅ Knowledge Check passed!" : `Knowledge Check: ${result.score * 5}% — you need 80%`}</h2>
        <p className="mt-1 font-mono">Score {result.score}/{total} ({result.score * 5}%) · pass mark {BB_KC_PASS}/{total} · best {result.bestScore}/{total}</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--dim)]">
          {result.passed
            ? result.firstPass
              ? `Bug Bounty Week ${props.week.week} complete${result.xpAwarded > 0 ? ` +${result.xpAwarded} XP` : ""}! ${props.week.week < BB_WEEKS.length ? `Week ${props.week.week + 1} unlocked.` : "Final week done — claim your Bug Bounty final certificate!"}`
              : "Passed again. Sharp as ever."
            : "Revise the lessons below, then retry — every retry draws fresh questions."}
        </p>
        {!result.passed && wrongTopics.length > 0 && (
          <div className="mx-auto mt-4 max-w-md text-left">
            <h3 className="font-bold">📚 Revise these lessons:</h3>
            {[...new Set(wrongTopics)].map((ti) => props.week.lessons[ti]).filter((l): l is BbLesson => Boolean(l)).map((l) => (
              <button key={l.id} type="button" onClick={() => props.onOpenLesson(l)}
                aria-label={`Revise lesson: ${l.title}`}
                className="mt-2 min-h-11 w-full rounded-xl bg-[var(--surface-2)] px-4 py-2.5 text-left font-semibold ring-1 ring-[var(--border)]">
                📖 {l.title} →
              </button>
            ))}
          </div>
        )}
        <div className="mx-auto mt-5 grid max-w-md gap-2">
          {!result.passed && (
            <button type="button" onClick={retry} aria-label="Retry Knowledge Check with fresh questions"
              className="min-h-11 rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)]">Retry — fresh questions</button>
          )}
          <button type="button" onClick={props.onBack} aria-label="Back to Bug Bounty branch"
            className="min-h-11 rounded-full py-2.5 font-semibold ring-1 ring-[var(--border)]">Back to Bug Bounty branch</button>
        </div>
      </section>
    );
  }
  if (!item) return null;
  return (
    <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <button type="button" onClick={props.onBack} aria-label="Back to Bug Bounty branch" className="text-sm font-semibold text-[var(--accent)]">← Bug Bounty branch</button>
      <h2 className="mt-2 text-xl font-bold">📝 Bug Bounty Week {props.week.week} Knowledge Check</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">{props.week.title} · 10 theory + 10 practical · need {BB_KC_PASS}/{total} (80%){props.bestScore !== null ? ` · best ${props.bestScore}/${total}` : ""}{props.alreadyPassed ? " · already passed ✓" : ""}</p>
      <ProgressBar pct={Math.round(((index + (picked !== null ? 1 : 0)) / total) * 100)} />
      <p className="mt-3 font-mono text-xs text-[var(--dim)]">QUESTION {index + 1}/{total} · {item.part.toUpperCase()}</p>
      <h3 className="mt-1 text-lg font-bold">{item.q}</h3>
      <div className="mt-3 grid gap-2">
        {item.options.map((opt, i) => (
          <button key={`${item.id}-${i}`} type="button" disabled={picked !== null} onClick={() => pick(i)}
            aria-label={`Answer option: ${opt}`}
            className={`min-h-11 rounded-xl px-4 py-2.5 text-left ring-1 ${picked === i ? (i === item.answer ? "ring-2 ring-[var(--green)]" : "ring-2 ring-[var(--red)]") : "ring-[var(--border)]"}`}>
            {opt}{picked !== null && i === item.answer ? " ✓" : picked === i ? " ✗" : ""}
          </button>
        ))}
      </div>
      {picked !== null && <p className="mt-2 text-sm" role="status">{picked === item.answer ? "🎉 Correct! " : "Not quite. "}{item.why}</p>}
      {error && <p className="mt-2 text-sm text-[var(--red)]" role="alert">{error}</p>}
      <button type="button" disabled={picked === null || phase === "saving"} onClick={next}
        aria-label={index + 1 < total ? "Next question" : "Finish Knowledge Check"}
        className="mt-5 min-h-11 w-full rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-40">
        {phase === "saving" ? "Saving…" : index + 1 < total ? "Next question →" : "Finish — server grades my answers"}
      </button>
    </section>
  );
}

function BbAdvModuleView(props: {
  module: BbAdvModule; lessonDone: boolean; labDone: boolean; flagsDone: string[];
  extraDone: Set<string>; onToggleExtra: (id: string, done: boolean) => void;
  onBack: () => void; onToggleLesson: (done: boolean) => void;
  onOpenLab: () => void; onSaveNote: (text: string) => Promise<void>;
  onNotice: (msg: string) => void;
}) {
  const m = props.module;
  const l = m.lesson;
  const [picked, setPicked] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [noteStatus, setNoteStatus] = useState("");
  const saveNote = async () => {
    const text = note.trim();
    if (text.length < 10) { setNoteStatus("Write at least 10 characters — bug, proof, fix."); return; }
    try {
      await props.onSaveNote(`[Advanced Bug Bounty Module ${m.num} report note] ${text}`.slice(0, 1000));
      setNoteStatus("✅ Report note saved to your notes.");
      props.onNotice("📝 Report note saved.");
    } catch (e) {
      setNoteStatus(e instanceof Error ? e.message : "Could not save note. Try again.");
    }
  };
  return (
    <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-2 ring-[var(--red)]">
      <button type="button" onClick={props.onBack} aria-label="Back to Bug Bounty branch" className="text-sm font-semibold text-[var(--accent)]">← Bug Bounty branch</button>
      <p className="mt-2 font-mono text-xs tracking-widest text-[var(--dim)] uppercase">🔥 Advanced Real-Time · Module {m.num}/{BB_ADV_MODULES.length}</p>
      <h2 className="mt-1 text-2xl font-bold">{m.glyph} {m.title}</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">{m.focus}</p>
      <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">🗓️ {BB_ADV_DAILY_SHAPE} Fake targets and legal labs only.</p>
      <RoomHeader course="bugbounty" lessonId={l.id} title={m.title} done={props.lessonDone} levelHint="advanced" />
      <FlagForLesson lessonId={l.id} flagsDone={props.flagsDone} />
      <h3 className="mt-4 font-bold">Explain like I'm new (advanced topic, simple words)</h3>
      <p className="mt-1 leading-relaxed">{l.simple}</p>
      <h3 className="mt-4 font-bold">Real-life example</h3>
      <p className="mt-1 leading-relaxed">{l.example}</p>
      <h3 className="mt-4 font-bold">Key concepts</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5">{l.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
      <h3 className="mt-4 font-bold">Hard words, simple meanings</h3>
      <ul className="mt-1 space-y-1">{l.hardWords.map(([w, meaning]) => <li key={w}><b>{w}</b> — {meaning}</li>)}</ul>
      <h3 className="mt-4 font-bold">Real-time practice steps (legal lab / fake target only)</h3>
      <ol className="mt-1 list-decimal space-y-1 pl-5">{l.steps.map((st) => <li key={st}>{st}</li>)}</ol>
      <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">✅ <b>Expected output:</b> {l.expected}</p>
      <h3 className="mt-5 font-bold">Quick check</h3>
      <p className="mt-1">{l.check.q}</p>
      <div className="mt-2 grid gap-2">
        {l.check.options.map((opt, i) => (
          <button key={opt} type="button" onClick={() => setPicked(i)} aria-label={`Answer: ${opt}`}
            className={`min-h-11 rounded-xl px-4 py-2.5 text-left ring-1 ${picked === i ? (i === l.check.answer ? "ring-2 ring-[var(--green)]" : "ring-2 ring-[var(--red)]") : "ring-[var(--border)]"}`}>
            {opt}{picked === i ? (i === l.check.answer ? " ✓" : " ✗") : ""}
          </button>
        ))}
      </div>
      {picked !== null && <p className="mt-2 text-sm" role="status">{picked === l.check.answer ? "🎉 Correct! " : "Not quite. "}{l.check.why}</p>}
      <button type="button" onClick={() => props.onToggleLesson(!props.lessonDone)}
        aria-label={props.lessonDone ? `Mark advanced lesson not done: ${m.title}` : `Mark advanced lesson done: ${m.title}`}
        className="mt-5 min-h-11 w-full rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)]">
        {props.lessonDone ? "✓ Lesson done — tap to undo" : "Mark lesson done (+50 XP)"}
      </button>
      <button type="button" onClick={props.onOpenLab}
        aria-label={`Open real-time simulator lab: ${m.lab.title}`}
        className="mt-2 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-semibold text-black">
        {m.lab.glyph} Real-time lab: {m.lab.title} {props.labDone ? "✓ done" : "(+40 XP, server-graded)"}
      </button>
      <h3 className="mt-6 font-bold">📚 Module lessons 2–5 (advanced, simple English)</h3>
      <div className="mt-2 grid gap-2">
        {(BB_ADV_EXTRA_LESSONS[m.num] ?? []).map((extra, idx) => (
          <details key={extra.id} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3 ring-1 ring-[var(--border)]">
            <summary className="cursor-pointer font-semibold" aria-label={`Advanced lesson ${idx + 2}: ${extra.title}`}>
              Lesson {idx + 2} · {extra.title} {props.extraDone.has(extra.id) ? "✓" : ""}
            </summary>
            <p className="mt-2 leading-relaxed">{extra.simple}</p>
            <p className="mt-1 text-sm"><b>Example:</b> {extra.example}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{extra.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
            <p className="mt-2 text-sm">{extra.hardWords.map(([w, meaning]) => `${w} = ${meaning}`).join(" · ")}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{extra.steps.map((st) => <li key={st}>{st}</li>)}</ol>
            <p className="mt-2 text-sm">✅ <b>Expected:</b> {extra.expected}</p>
            <p className="mt-2 text-sm"><b>Quick check:</b> {extra.check.q} <span className="text-[var(--dim)]">Answer: {extra.check.options[extra.check.answer]} — {extra.check.why}</span></p>
            <button type="button" onClick={() => props.onToggleExtra(extra.id, !props.extraDone.has(extra.id))}
              aria-label={props.extraDone.has(extra.id) ? `Mark lesson not done: ${extra.title}` : `Mark lesson done: ${extra.title}`}
              className="mt-3 min-h-11 w-full rounded-full bg-[var(--accent)] py-2.5 font-semibold text-[var(--on-accent)]">
              {props.extraDone.has(extra.id) ? "✓ Lesson done — tap to undo" : "Mark lesson done (+50 XP)"}
            </button>
          </details>
        ))}
      </div>
      <h3 className="mt-6 font-bold">📝 Report-note step (5 minutes)</h3>
      <p className="mt-1 text-sm">{m.reportPrompt}</p>
      <p className="mt-1 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--dim)]">Example: {m.reportExample}</p>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={900}
        aria-label={`Report note for Advanced Module ${m.num}`}
        placeholder="Write your report note here — bug, proof with your test accounts, impact, fix."
        className="mt-2 w-full rounded-xl bg-[var(--surface-2)] px-3 py-2 ring-1 ring-[var(--border)]" />
      {noteStatus && <p className="mt-1 text-sm" role="status">{noteStatus}</p>}
      <button type="button" onClick={saveNote} aria-label={`Save report note for Advanced Module ${m.num}`}
        className="mt-2 min-h-11 w-full rounded-full py-2.5 font-semibold ring-1 ring-[var(--amber)]">
        Save report note
      </button>
      <RelatedLessons lessonId={l.id} doneSet={props.extraDone} />
    </section>
  );
}
