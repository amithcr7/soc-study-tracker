import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import {
  ALL_TOPICS,
  INTERVIEW_PRIORITY,
  PILLARS,
  RESOURCES,
  WEEKS,
  topicLevel,
  type Level,
  type Topic,
} from "./curriculum";
import { ANSWERS, EXAMPLES, LESSONS } from "./lessons";
import { ADVANCED } from "./advanced";
import {
  SIMPLE,
  SIMPLE_QUESTIONS,
  glossaryFor,
  hintFrom,
  simpleAnswer,
  simpleMeaning,
  stuckHelp,
  type SimpleGuide,
} from "./simple";
import { Confetti, LessonDiagram, PracticeTab, ProgressRing, WeekBanner } from "./interactive";
import { TerminalsTab, terminalForTopic, type TerminalKind } from "./terminals";
import heroSoc from "./assets/hero-soc.webp";
import networkingImg from "./assets/networking.webp";
import huntingImg from "./assets/hunting.webp";
import {
  KIND_LABEL,
  currentStreak,
  currentWeek,
  fmtHours,
  fmtMinutes,
  last7Days,
  minutesOn,
  todayKey,
  type Kind,
} from "./study";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Tab = "course" | "practice" | "terminal" | "today" | "roadmap" | "core" | "history";

const KINDS: Kind[] = ["learn", "lab", "revise"];
const KIND_COLOR: Record<Kind, string> = {
  learn: "var(--accent)",
  lab: "var(--green)",
  revise: "var(--amber)",
};

export function App() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const [tab, setTab] = useState<Tab>("course");
  const [terminalKind, setTerminalKind] = useState<TerminalKind>("linux");
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [confettiKey, setConfettiKey] = useState(0);
  const celebrate = () => setConfettiKey((k) => k + 1);
  const openLesson = (id: string) => {
    setLessonId(id);
    setTab("course");
    window.scrollTo({ top: 0 });
  };
  const openTerminal = (kind: TerminalKind) => {
    setTerminalKind(kind);
    setTab("terminal");
    window.scrollTo({ top: 0 });
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });
  const onError = (e: unknown) =>
    setNotice(e instanceof Error ? e.message : "Something went wrong. Try again.");

  const logSession = useMutation({
    mutationFn: (args: { date: string; minutes: number; kind: Kind; topic: string; note: string }) =>
      api.logSession(args),
    onSuccess: () => setNotice("Session logged. Keep going."),
    onError,
    onSettled: invalidate,
  });
  const deleteSession = useMutation({
    mutationFn: (id: number) => api.deleteSession({ id }),
    onSuccess: () => setNotice("Session deleted."),
    onError,
    onSettled: invalidate,
  });
  const setTopicDone = useMutation({
    mutationFn: (args: { topicId: string; done: boolean }) => api.setTopicDone(args),
    onSuccess: (_data, args) => {
      if (args.done) {
        celebrate();
        const wk = WEEKS.find((w) => w.topics.some((t) => t.id === args.topicId));
        const weekDone =
          wk && wk.topics.every((t) => t.id === args.topicId || doneSet.has(t.id));
        setNotice(
          weekDone && wk
            ? `🎉 Week ${wk.week} complete — ${wk.title}! Module done.`
            : "🎉 Lesson complete. Great work — keep the streak alive!",
        );
      }
    },
    onError,
    onSettled: invalidate,
  });
  const setMissionDone = useMutation({
    mutationFn: (missionId: string) => api.setMissionDone({ missionId, done: true }),
    onSuccess: () => celebrate(),
    onError,
    onSettled: invalidate,
  });
  const addNote = useMutation({
    mutationFn: (text: string) => api.addNote({ text }),
    onSuccess: () => setNotice("Note saved."),
    onError,
    onSettled: invalidate,
  });
  const deleteNote = useMutation({
    mutationFn: (id: number) => api.deleteNote({ id }),
    onError,
    onSettled: invalidate,
  });
  const updateSettings = useMutation({
    mutationFn: (args: { dailyTargetMinutes: number; startDate: string | null }) =>
      api.updateSettings(args),
    onSuccess: () => setNotice("Plan settings saved."),
    onError,
    onSettled: invalidate,
  });

  const data = state.data;
  const doneSet = useMemo(() => new Set(data?.doneTopicIds ?? []), [data]);
  const sessions = data?.sessions ?? [];
  const target = data?.settings.dailyTargetMinutes ?? 210;
  const today = todayKey();
  const todayMinutes = minutesOn(sessions, today);
  const streak = currentStreak(sessions);
  const totalMinutes = sessions.reduce((s, x) => s + x.minutes, 0);
  const roadmapPct = Math.round((doneSet.size / ALL_TOPICS.length) * 100);
  const week = currentWeek(data?.settings.startDate ?? null);
  const nextTopic = ALL_TOPICS.find((t) => !doneSet.has(t.id));
  const nextWeek = nextTopic
    ? WEEKS.find((w) => w.topics.some((t) => t.id === nextTopic.id))
    : undefined;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <Confetti burstKey={confettiKey} />
      <main className="mx-auto w-full max-w-3xl px-4 pb-28">
        <header className="pt-5">
          <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
            SOC Analyst course · {ALL_TOPICS.length} lessons · Foundation → Core → Advanced ·{" "}
            {WEEKS.length} weeks · 3+ hrs/day
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
            {week ? <span className="text-[var(--accent)]"> · Week {week}</span> : null}
          </h1>
          <div className="mt-3 flex flex-wrap gap-2 font-mono text-sm">
            <span className="rounded-full bg-[var(--surface)] px-3 py-1 ring-1 ring-[var(--border)]">
              🔥 {streak}-day streak
            </span>
            <span className="rounded-full bg-[var(--surface)] px-3 py-1 ring-1 ring-[var(--border)]">
              {fmtHours(totalMinutes)} studied total
            </span>
            <span className="rounded-full bg-[var(--surface)] px-3 py-1 ring-1 ring-[var(--border)]">
              Roadmap {roadmapPct}%
            </span>
          </div>
        </header>

        {notice && (
          <p role="status" className="mt-4 rounded-xl bg-[var(--surface)] px-4 py-3 text-sm ring-1 ring-[var(--border)]">
            {notice}
          </p>
        )}
        {state.isPending && <p className="py-10 text-center text-[var(--dim)]">Loading your tracker…</p>}
        {state.error && (
          <p className="py-10 text-center text-[var(--red)]">
            Couldn't load your tracker. Pull to retry or reopen the page.
          </p>
        )}

        {data && tab === "course" && (
          <CourseTab
            doneSet={doneSet}
            nextTopic={nextTopic}
            lessonId={lessonId}
            onSelectLesson={(id) => {
              setLessonId(id);
              window.scrollTo({ top: 0 });
            }}
            onToggleDone={(topicId, done) => setTopicDone.mutate({ topicId, done })}
            onOpenPractice={() => setTab("practice")}
            onOpenTerminal={openTerminal}
          />
        )}

        {data && tab === "practice" && <PracticeTab onOpenTerminal={openTerminal} />}

        {data && tab === "terminal" && (
          <TerminalsTab
            kind={terminalKind}
            onKindChange={setTerminalKind}
            doneIds={new Set(data.terminalDoneIds)}
            onMissionDone={(missionId) => setMissionDone.mutate(missionId)}
          />
        )}

        {data && tab === "today" && (
          <TodayTab
            data={data}
            target={target}
            todayMinutes={todayMinutes}
            nextTopicTitle={nextTopic?.title}
            nextTopicDetail={nextTopic?.detail}
            nextWeekLabel={nextWeek ? `Week ${nextWeek.week} · ${nextWeek.title}` : undefined}
            onLog={(args) => logSession.mutate(args)}
            logging={logSession.isPending}
            onMarkNextDone={
              nextTopic
                ? () => setTopicDone.mutate({ topicId: nextTopic.id, done: true })
                : undefined
            }
            onOpenRoadmap={() => setTab("roadmap")}
            onOpenLesson={nextTopic ? () => openLesson(nextTopic.id) : undefined}
            onSaveSettings={(args) => updateSettings.mutate(args)}
          />
        )}

        {data && tab === "roadmap" && (
          <section className="mt-6">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-xl font-bold">{WEEKS.length}-week roadmap</h2>
              <p className="font-mono text-sm text-[var(--dim)]">
                {doneSet.size}/{ALL_TOPICS.length} topics · {roadmapPct}%
              </p>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all"
                style={{ width: `${roadmapPct}%` }}
              />
            </div>
            <div className="mt-4 space-y-3">
              {WEEKS.map((w) => {
                const doneCount = w.topics.filter((t) => doneSet.has(t.id)).length;
                const pct = Math.round((doneCount / w.topics.length) * 100);
                return (
                  <details
                    key={w.week}
                    open={week === w.week || (week === null && w.week === 1)}
                    className="rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]"
                  >
                    <summary
                      aria-label={`Week ${w.week}: ${w.title}, ${doneCount} of ${w.topics.length} topics done`}
                      className="cursor-pointer list-none px-4 py-3.5 [&::-webkit-details-marker]:hidden"
                    >
                      <WeekBanner week={w.week} title={w.title} pct={pct} compact />
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-xs text-[var(--dim)]">
                            WEEK {w.week} · {w.level.toUpperCase()} · {w.phase.toUpperCase()}
                            {week === w.week ? " · YOU ARE HERE" : ""}
                          </p>
                          <p className="truncate font-semibold">{w.title}</p>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 font-mono text-xs ring-1 ring-[var(--border)]"
                          style={{ color: pct === 100 ? "var(--green)" : "var(--dim)" }}
                        >
                          {pct === 100 ? "✓ done" : `${doneCount}/${w.topics.length}`}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            background: pct === 100 ? "var(--green)" : "var(--accent)",
                          }}
                        />
                      </div>
                    </summary>
                    <div className="px-4 pb-4">
                      <p className="text-sm text-[var(--dim)]">{w.focus}</p>
                      <ul className="mt-3 space-y-1">
                        {w.topics.map((t) => {
                          const done = doneSet.has(t.id);
                          return (
                            <li key={t.id} className="flex items-start gap-1">
                              <label className="flex flex-1 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-[var(--surface-2)]">
                                <input
                                  type="checkbox"
                                  checked={done}
                                  aria-label={`Mark done: ${t.title}`}
                                  onChange={(e) =>
                                    setTopicDone.mutate({ topicId: t.id, done: e.target.checked })
                                  }
                                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
                                />
                                <span>
                                  <span className={done ? "text-[var(--dim)] line-through" : "font-medium"}>
                                    {t.title}
                                  </span>
                                  <span className="block text-sm text-[var(--dim)]">{t.detail}</span>
                                </span>
                              </label>
                              <button
                                type="button"
                                aria-label={`Open lesson: ${t.title}`}
                                onClick={() => openLesson(t.id)}
                                className="mt-1.5 shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]"
                              >
                                Lesson
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {w.resource && (
                        <a
                          href={w.resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 block rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm"
                        >
                          <span className="font-semibold text-[var(--accent)]">{w.resource.label} ↗</span>
                          <span className="block text-[var(--dim)]">{w.resource.note}</span>
                        </a>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        )}

        {data && tab === "core" && (
          <section className="mt-6">
            <h2 className="text-xl font-bold">The core — {PILLARS.length} pillars</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Everything a SOC L1 interview tests, grouped. The roadmap walks these in order.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PILLARS.map((p) => (
                <article key={p.name} className="rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
                  <h3 className="font-bold">{p.name}</h3>
                  <p className="font-mono text-xs text-[var(--accent)]">{p.tagline}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {p.items.map((item) => (
                      <li
                        key={item}
                        className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[13px]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <h3 className="mt-7 text-lg font-bold">Interview priority order</h3>
            <ol className="mt-2 space-y-1.5">
              {INTERVIEW_PRIORITY.map((item, i) => (
                <li
                  key={item}
                  className="flex items-center gap-3 rounded-xl bg-[var(--surface)] px-3.5 py-2.5 ring-1 ring-[var(--border)]"
                >
                  <span className="font-mono font-semibold text-[var(--accent)]">{i + 1}</span>
                  {item}
                </li>
              ))}
            </ol>

            <h3 className="mt-7 text-lg font-bold">Resources, one tap away</h3>
            <ul className="mt-2 space-y-2">
              {RESOURCES.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)]"
                  >
                    <span className="font-semibold text-[var(--accent)]">{r.label} ↗</span>
                    <span className="block text-sm text-[var(--dim)]">{r.note}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && tab === "history" && (
          <HistoryTab
            data={data}
            target={target}
            onDeleteSession={(id) => deleteSession.mutate(id)}
            onAddNote={(text) => addNote.mutate(text)}
            onDeleteNote={(id) => deleteNote.mutate(id)}
          />
        )}
      </main>

      <nav
        aria-label="Tracker sections"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--border)] bg-[var(--surface)] pb-safe"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-7">
          {(
            [
              ["course", "Course"],
              ["practice", "Practice"],
              ["terminal", "Terminal"],
              ["today", "Today"],
              ["roadmap", "Roadmap"],
              ["core", "Core"],
              ["history", "History"],
            ] as [Tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-label={`Show ${label}`}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => setTab(key)}
              className={`min-h-11 px-0.5 py-3.5 text-[11px] font-semibold sm:text-sm ${
                tab === key ? "text-[var(--accent)]" : "text-[var(--dim)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

interface LogArgs {
  date: string;
  minutes: number;
  kind: Kind;
  topic: string;
  note: string;
}

function TodayTab(props: {
  data: State;
  target: number;
  todayMinutes: number;
  nextTopicTitle?: string;
  nextTopicDetail?: string;
  nextWeekLabel?: string;
  onLog: (args: LogArgs) => void;
  logging: boolean;
  onMarkNextDone?: () => void;
  onOpenRoadmap: () => void;
  onOpenLesson?: () => void;
  onSaveSettings: (args: { dailyTargetMinutes: number; startDate: string | null }) => void;
}) {
  const { data, target, todayMinutes } = props;
  const today = todayKey();
  const blockTargets: Record<Kind, number> = {
    learn: Math.round((target * 3) / 7),
    lab: Math.round((target * 3) / 7),
    revise: target - 2 * Math.round((target * 3) / 7),
  };
  const pct = Math.min(100, Math.round((todayMinutes / target) * 100));
  const remaining = Math.max(0, target - todayMinutes);
  const week7 = last7Days(data.sessions);
  const maxDay = Math.max(target, ...week7.map((d) => d.minutes));

  // Focus timer
  const [timerKind, setTimerKind] = useState<Kind>("learn");
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const timerLabel = `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(
    Math.floor((seconds % 3600) / 60),
  ).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  const ringR = 52;
  const ringC = 2 * Math.PI * ringR;

  return (
    <section className="mt-6 space-y-4">
      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <div className="flex items-center gap-5">
          <div className="relative h-[128px] w-[128px] shrink-0">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="64" cy="64" r={ringR} fill="none" stroke="var(--surface-2)" strokeWidth="11" />
              <circle
                cx="64"
                cy="64"
                r={ringR}
                fill="none"
                stroke={pct >= 100 ? "var(--green)" : "var(--accent)"}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringC - (ringC * pct) / 100}
                style={{ transition: "stroke-dashoffset 900ms ease" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold">{fmtMinutes(todayMinutes)}</span>
              <span className="text-xs text-[var(--dim)]">of {fmtMinutes(target)}</span>
            </div>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold">Today's mission</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {pct >= 100
                ? "Target smashed. Anything more is bonus reps."
                : todayMinutes === 0
                  ? "Nothing logged yet. Start with the Learn block — Day 1 is OSI vs TCP/IP."
                  : `${fmtMinutes(remaining)} to go. ${pct}% of today's ${fmtMinutes(target)} done.`}
            </p>
            <p className="mt-2 font-mono text-xs text-[var(--dim)]">
              {fmtMinutes(blockTargets.learn)} learn · {fmtMinutes(blockTargets.lab)} lab ·{" "}
              {fmtMinutes(blockTargets.revise)} revise
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-2.5">
          {KINDS.map((kind) => {
            const done = minutesOn(data.sessions, today, kind);
            const goal = blockTargets[kind];
            const blockPct = Math.min(100, Math.round((done / goal) * 100));
            const left = Math.max(0, goal - done);
            return (
              <li key={kind} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold whitespace-nowrap">
                    <span
                      aria-hidden="true"
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: KIND_COLOR[kind] }}
                    />
                    {KIND_LABEL[kind]}
                    <span className="ml-2 font-mono text-[13px] font-normal text-[var(--dim)]">
                      {fmtMinutes(done)} / {fmtMinutes(goal)}
                    </span>
                  </p>
                  {left > 0 ? (
                    <button
                      type="button"
                      aria-label={`Log remaining ${left} minutes of ${KIND_LABEL[kind]}`}
                      disabled={props.logging}
                      onClick={() =>
                        props.onLog({ date: today, minutes: left, kind, topic: "", note: "" })
                      }
                      className="shrink-0 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
                    >
                      Done +{fmtMinutes(left)}
                    </button>
                  ) : (
                    <span className="shrink-0 font-mono text-sm font-semibold text-[var(--green)]">
                      ✓ complete
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${blockPct}%`, background: KIND_COLOR[kind] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {props.nextTopicTitle && (
        <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
          <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
            Next up{props.nextWeekLabel ? ` · ${props.nextWeekLabel}` : ""}
          </p>
          <h3 className="mt-1 text-lg font-bold">{props.nextTopicTitle}</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">{props.nextTopicDetail}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              aria-label={`Open lesson: ${props.nextTopicTitle}`}
              onClick={props.onOpenLesson}
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]"
            >
              Open lesson
            </button>
            <button
              type="button"
              aria-label={`Mark next topic done: ${props.nextTopicTitle}`}
              onClick={props.onMarkNextDone}
              className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
            >
              Mark done ✓
            </button>
            <button
              type="button"
              aria-label="Open the full roadmap"
              onClick={props.onOpenRoadmap}
              className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
            >
              Full roadmap
            </button>
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Focus timer</h3>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Timer block type">
          {KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-label={`Timer for ${KIND_LABEL[kind]}`}
              aria-pressed={timerKind === kind}
              onClick={() => setTimerKind(kind)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                timerKind === kind
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "ring-1 ring-[var(--border)] text-[var(--dim)]"
              }`}
            >
              {KIND_LABEL[kind]}
            </button>
          ))}
        </div>
        <p className="mt-4 text-center font-mono text-5xl font-semibold tabular-nums" aria-label={`Elapsed ${timerLabel}`}>
          {timerLabel}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            aria-label={running ? "Pause timer" : seconds > 0 ? "Resume timer" : "Start timer"}
            onClick={() => setRunning((r) => !r)}
            className="rounded-full bg-[var(--accent)] px-6 py-2.5 font-semibold text-[var(--on-accent)]"
          >
            {running ? "Pause" : seconds > 0 ? "Resume" : "Start"}
          </button>
          <button
            type="button"
            aria-label="Finish timer and log the session"
            disabled={seconds < 30 || props.logging}
            onClick={() => {
              props.onLog({
                date: today,
                minutes: Math.max(1, Math.round(seconds / 60)),
                kind: timerKind,
                topic: props.nextTopicTitle ?? "",
                note: "",
              });
              setSeconds(0);
              setRunning(false);
            }}
            className="rounded-full px-5 py-2.5 font-semibold ring-1 ring-[var(--border)] disabled:opacity-40"
          >
            Finish &amp; log
          </button>
          <button
            type="button"
            aria-label="Reset timer"
            disabled={seconds === 0}
            onClick={() => {
              setSeconds(0);
              setRunning(false);
            }}
            className="rounded-full px-5 py-2.5 font-semibold text-[var(--dim)] ring-1 ring-[var(--border)] disabled:opacity-40"
          >
            Reset
          </button>
        </div>
      </div>

      <QuickLog onLog={props.onLog} logging={props.logging} />

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Last 7 days</h3>
        <div className="mt-4 flex h-28 items-end gap-2" role="img" aria-label={`Study minutes last 7 days: ${week7.map((d) => `${d.label} ${d.minutes}`).join(", ")}`}>
          {week7.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="font-mono text-[11px] text-[var(--dim)]">
                {d.minutes > 0 ? fmtMinutes(d.minutes) : ""}
              </span>
              <div
                className="w-full rounded-t-md"
                style={{
                  height: `${Math.max(3, (d.minutes / maxDay) * 72)}px`,
                  background:
                    d.minutes >= target
                      ? "var(--green)"
                      : d.key === today
                        ? "var(--accent)"
                        : "var(--surface-2)",
                }}
              />
              <span className="text-xs text-[var(--dim)]">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--dim)]">Green = daily target hit.</p>
      </div>

      <SettingsForm
        key={`${data.settings.dailyTargetMinutes}-${data.settings.startDate ?? ""}`}
        initialTarget={data.settings.dailyTargetMinutes}
        initialStart={data.settings.startDate}
        onSave={props.onSaveSettings}
      />
    </section>
  );
}

function QuickLog(props: { onLog: (args: LogArgs) => void; logging: boolean }) {
  const [minutes, setMinutes] = useState("90");
  const [kind, setKind] = useState<Kind>("learn");
  const [date, setDate] = useState(todayKey());
  const [topic, setTopic] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 720) {
      setError("Enter minutes between 1 and 720.");
      return;
    }
    if (!date) {
      setError("Pick the date you studied.");
      return;
    }
    setError("");
    props.onLog({ date, minutes: Math.round(mins), kind, topic: topic.trim(), note: "" });
    setTopic("");
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="font-bold">Log a session</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Minutes</span>
          <input
            {...FIELDS.logSession.minutes}
            aria-label="Minutes studied"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5 font-mono"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Block</span>
          <select
            aria-label="Session block type"
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Date</span>
          <input
            type="date"
            aria-label="Session date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Topic (optional)</span>
          <input
            {...FIELDS.logSession.topic}
            aria-label="Session topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. DNS deep-dive"
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
      </div>
      {error && <p className="mt-2 text-sm text-[var(--red)]">{error}</p>}
      <button
        type="submit"
        aria-label="Save study session"
        disabled={props.logging}
        className="mt-4 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)] disabled:opacity-50"
      >
        Log session
      </button>
    </form>
  );
}

function SettingsForm(props: {
  initialTarget: number;
  initialStart: string | null;
  onSave: (args: { dailyTargetMinutes: number; startDate: string | null }) => void;
}) {
  const [target, setTarget] = useState(String(props.initialTarget));
  const [start, setStart] = useState(props.initialStart ?? "");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mins = Number(target);
    if (!Number.isFinite(mins) || mins < 30 || mins > 600) {
      setError("Daily target must be 30–600 minutes.");
      return;
    }
    setError("");
    props.onSave({ dailyTargetMinutes: Math.round(mins), startDate: start || null });
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="font-bold">Plan settings</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Daily target (minutes)</span>
          <input
            {...FIELDS.updateSettings.dailyTargetMinutes}
            aria-label="Daily target in minutes"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5 font-mono"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Plan start date</span>
          <input
            type="date"
            aria-label="Plan start date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]">
        210 minutes = your 3.5h split (90 learn + 90 lab + 30 revise). The start date sets which
        roadmap week you're in.
      </p>
      {error && <p className="mt-2 text-sm text-[var(--red)]">{error}</p>}
      <button
        type="submit"
        aria-label="Save plan settings"
        className="mt-3 rounded-full px-5 py-2.5 font-semibold ring-1 ring-[var(--border)]"
      >
        Save settings
      </button>
    </form>
  );
}

function HistoryTab(props: {
  data: State;
  target: number;
  onDeleteSession: (id: number) => void;
  onAddNote: (text: string) => void;
  onDeleteNote: (id: number) => void;
}) {
  const { data } = props;
  const total = data.sessions.reduce((s, x) => s + x.minutes, 0);
  const daysStudied = new Set(data.sessions.map((s) => s.date)).size;
  const targetDays = [...new Set(data.sessions.map((s) => s.date))].filter(
    (d) => minutesOn(data.sessions, d) >= props.target,
  ).length;
  const byKind = KINDS.map((k) => ({
    kind: k,
    minutes: data.sessions.filter((s) => s.kind === k).reduce((s, x) => s + x.minutes, 0),
  }));

  const [noteText, setNoteText] = useState("");
  const [noteError, setNoteError] = useState("");
  const submitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) {
      setNoteError("Write the note first — a command, an Event ID, an interview answer.");
      return;
    }
    setNoteError("");
    props.onAddNote(noteText.trim());
    setNoteText("");
  };

  return (
    <section className="mt-6 space-y-4">
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          [fmtHours(total), "total studied"],
          [String(daysStudied), "days studied"],
          [String(targetDays), "target days hit"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-[var(--surface)] px-2 py-4 ring-1 ring-[var(--border)]">
            <p className="font-mono text-2xl font-semibold">{value}</p>
            <p className="mt-0.5 text-xs text-[var(--dim)]">{label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Where the hours went</h3>
        <ul className="mt-3 space-y-2.5">
          {byKind.map(({ kind, minutes }) => (
            <li key={kind}>
              <div className="flex justify-between text-sm">
                <span>{KIND_LABEL[kind]}</span>
                <span className="font-mono text-[var(--dim)]">{fmtMinutes(minutes)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${total > 0 ? (minutes / total) * 100 : 0}%`,
                    background: KIND_COLOR[kind],
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Sessions</h3>
        {data.sessions.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            No sessions yet. Your first log will land here — start today's Learn block.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {data.sessions.slice(0, 60).map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: KIND_COLOR[s.kind] }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {KIND_LABEL[s.kind]}
                    {s.topic ? ` · ${s.topic}` : ""}
                  </p>
                  <p className="font-mono text-xs text-[var(--dim)]">
                    {new Date(`${s.date}T00:00:00`).toLocaleDateString(undefined, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>
                <span className="font-mono text-sm">{fmtMinutes(s.minutes)}</span>
                <button
                  type="button"
                  aria-label={`Delete ${KIND_LABEL[s.kind]} session of ${s.minutes} minutes on ${s.date}`}
                  onClick={() => props.onDeleteSession(s.id)}
                  className="shrink-0 rounded-full px-2.5 py-1.5 text-sm text-[var(--red)] ring-1 ring-[var(--border)]"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={submitNote} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Revision notes</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Commands, Event IDs, answers you want word-perfect in interviews.
        </p>
        <label className="mt-3 block">
          <span className="sr-only">New revision note</span>
          <textarea
            {...FIELDS.addNote.text}
            aria-label="New revision note"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={3}
            placeholder="e.g. 4625 = failed logon · 4624 = successful logon · Type 10 = RDP"
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
        {noteError && <p className="mt-2 text-sm text-[var(--red)]">{noteError}</p>}
        <button
          type="submit"
          aria-label="Save revision note"
          className="mt-3 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]"
        >
          Save note
        </button>
        {data.notes.length > 0 && (
          <ul className="mt-4 space-y-2">
            {data.notes.map((n) => (
              <li
                key={n.id}
                className="flex items-start gap-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-3"
              >
                <p className="flex-1 text-sm whitespace-pre-wrap">{n.text}</p>
                <button
                  type="button"
                  aria-label={`Delete note: ${n.text.slice(0, 40)}`}
                  onClick={() => props.onDeleteNote(n.id)}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs text-[var(--red)] ring-1 ring-[var(--border)]"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>
    </section>
  );
}

const LEVEL_COLOR: Record<Level, string> = {
  Foundation: "var(--accent)",
  Core: "var(--amber)",
  Advanced: "var(--red)",
};

function LevelPill({ level }: { level: Level }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-[var(--border)]"
      style={{ color: LEVEL_COLOR[level] }}
    >
      {level}
    </span>
  );
}

function CourseTab(props: {
  doneSet: Set<string>;
  nextTopic?: Topic;
  lessonId: string | null;
  onSelectLesson: (id: string | null) => void;
  onToggleDone: (topicId: string, done: boolean) => void;
  onOpenPractice: () => void;
  onOpenTerminal: (kind: TerminalKind) => void;
}) {
  const { doneSet, nextTopic } = props;
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<Level | "All">("All");
  const selected = props.lessonId
    ? ALL_TOPICS.find((t) => t.id === props.lessonId)
    : undefined;

  if (selected) {
    return (
      <LessonView
        key={selected.id}
        topic={selected}
        done={doneSet.has(selected.id)}
        doneSet={doneSet}
        onBack={() => props.onSelectLesson(null)}
        onSelectLesson={props.onSelectLesson}
        onToggleDone={props.onToggleDone}
        onOpenTerminal={props.onOpenTerminal}
      />
    );
  }

  const pct = Math.round((doneSet.size / ALL_TOPICS.length) * 100);
  const nextWeek = nextTopic
    ? WEEKS.find((w) => w.topics.some((t) => t.id === nextTopic.id))
    : undefined;

  return (
    <section className="mt-6 space-y-4">
      <div className="relative overflow-hidden rounded-3xl ring-1 ring-[var(--border)]">
        <img
          src={heroSoc}
          alt="Illustration of a SOC analyst watching security dashboards next to a glowing shield protecting connected devices"
          className="h-52 w-full object-cover sm:h-64"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1220] via-[#0b1220]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-widest text-cyan-200 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
              Your SOC journey
            </p>
            <p className="mt-0.5 text-lg leading-snug font-bold [text-shadow:0_1px_8px_rgba(0,0,0,0.9)]">
              {doneSet.size === 0
                ? "Day 1 starts now, analyst 🛡️"
                : pct >= 100
                  ? "Course complete — SOC ready! 🏆"
                  : `${doneSet.size} lessons done. Keep going!`}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-label="Open practice arena games"
                onClick={props.onOpenPractice}
                className="min-h-11 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/40 backdrop-blur"
              >
                🎮 Play &amp; practise (10 min)
              </button>
              <button
                type="button"
                aria-label="Open built-in practice terminals"
                onClick={() => props.onOpenTerminal("linux")}
                className="min-h-11 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/40 backdrop-blur"
              >
                ⌨️ Terminals
              </button>
            </div>
          </div>
          <ProgressRing pct={pct} label={`Course progress ${pct} percent`} sub="done" />
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
          Continue learning
        </p>
        {nextTopic ? (
          <>
            <h2 className="mt-1 text-xl font-bold">{nextTopic.title}</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {nextWeek ? `Week ${nextWeek.week} · ${nextWeek.title} — ` : ""}
              {nextTopic.detail}
            </p>
            <button
              type="button"
              aria-label={`Start lesson: ${nextTopic.title}`}
              onClick={() => props.onSelectLesson(nextTopic.id)}
              className="mt-4 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]"
            >
              {doneSet.size === 0 ? "Start Lesson 1" : "Continue lesson"}
            </button>
          </>
        ) : (
          <>
            <h2 className="mt-1 text-xl font-bold">Course complete 🎉</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              All {ALL_TOPICS.length} lessons done. Revisit any lesson below for revision.
            </p>
          </>
        )}
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-[var(--dim)]">
          {doneSet.size}/{ALL_TOPICS.length} lessons · {pct}% · daily split: 90m learn · 90m lab ·
          30m revise
        </p>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h2 className="font-bold">Your path: Foundation → Core → Advanced</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Weeks 1–5 build the base, 6–12 are the SOC job itself, 13–14 go full advanced:
          threat hunting, Sigma &amp; YARA, malware triage, DFIR, AD attack detection, EDR and
          cloud IR. Every lesson starts in simple English with a real-life example, then the
          technical part, a step-by-step lab, and questions with hints.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {(
            [
              [networkingImg, "Foundation", "Illustration of routers, laptops and servers connected around a glowing globe"],
              [heroSoc, "Core", "Illustration of a SOC analyst at security dashboards"],
              [huntingImg, "Advanced", "Illustration of a threat hunter with a flashlight finding hidden malware"],
            ] as const
          ).map(([src, label, alt]) => (
            <figure key={label} className="relative overflow-hidden rounded-2xl">
              <img src={src} alt={alt} className="h-24 w-full object-cover sm:h-32" loading="lazy" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 pt-5 pb-1.5 text-xs font-bold text-white">
                {label}
              </figcaption>
            </figure>
          ))}
        </div>
        <ul className="mt-4 space-y-2">
          {(["Foundation", "Core", "Advanced"] as Level[]).map((level) => {
            const topics = ALL_TOPICS.filter((t) => topicLevel(t.id) === level);
            const done = topics.filter((t) => doneSet.has(t.id)).length;
            const levelPct = topics.length ? Math.round((done / topics.length) * 100) : 0;
            return (
              <li key={level}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <LevelPill level={level} />
                  <span className="font-mono text-xs text-[var(--dim)]">
                    {done}/{topics.length} lessons · {levelPct}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${levelPct}%`, background: LEVEL_COLOR[level] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <label className="mt-4 block">
          <span className="sr-only">Search lessons</span>
          <input
            type="search"
            aria-label="Search lessons"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons — try Sigma, Kerberoasting, KQL, DFIR…"
            className="w-full rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter lessons by level">
          {(["All", "Foundation", "Core", "Advanced"] as const).map((level) => (
            <button
              key={level}
              type="button"
              aria-label={`Show ${level} lessons`}
              aria-pressed={levelFilter === level}
              onClick={() => setLevelFilter(level)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                levelFilter === level
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "text-[var(--dim)] ring-1 ring-[var(--border)]"
              }`}
            >
              {level}
            </button>
          ))}
        </div>
        {(query.trim() || levelFilter !== "All") && (
          <SearchResults
            query={query}
            levelFilter={levelFilter}
            doneSet={doneSet}
            onSelectLesson={props.onSelectLesson}
          />
        )}
      </div>

      <h2 className="pt-1 text-xl font-bold">Course modules — {WEEKS.length} weeks</h2>
      <div className="space-y-3">
        {WEEKS.map((w) => {
          const doneCount = w.topics.filter((t) => doneSet.has(t.id)).length;
          return (
            <details
              key={w.week}
              open={nextWeek?.week === w.week}
              className="rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]"
            >
              <summary
                aria-label={`Module week ${w.week}: ${w.title}, ${doneCount} of ${w.topics.length} lessons done`}
                className="cursor-pointer list-none px-4 py-3.5 [&::-webkit-details-marker]:hidden"
              >
                <WeekBanner
                  week={w.week}
                  title={w.title}
                  pct={Math.round((doneCount / w.topics.length) * 100)}
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--dim)]">
                      WEEK {w.week} · {w.phase.toUpperCase()} <LevelPill level={w.level} />
                    </p>
                    <p className="font-semibold">{w.title}</p>
                    <p className="text-sm text-[var(--dim)]">{w.focus}</p>
                  </div>
                  <span className="shrink-0 rounded-full px-2.5 py-1 font-mono text-xs ring-1 ring-[var(--border)]">
                    {doneCount}/{w.topics.length}
                  </span>
                </div>
              </summary>
              <ul className="space-y-1 px-3 pb-3">
                {w.topics.map((t, i) => {
                  const done = doneSet.has(t.id);
                  const isNext = nextTopic?.id === t.id;
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-label={`Open lesson ${i + 1} of week ${w.week}: ${t.title}${done ? ", completed" : ""}`}
                        onClick={() => props.onSelectLesson(t.id)}
                        className="flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-[var(--surface-2)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs ring-1 ring-[var(--border)]"
                          style={{
                            color: done ? "var(--green)" : isNext ? "var(--accent)" : "var(--dim)",
                          }}
                        >
                          {done ? "✓" : i + 1}
                        </span>
                        <span className="min-w-0">
                          <span className={done ? "text-[var(--dim)]" : "font-medium"}>
                            {t.title}
                            {isNext ? (
                              <span className="ml-2 font-mono text-xs text-[var(--accent)]">
                                NEXT
                              </span>
                            ) : null}{" "}
                            {topicLevel(t.id) !== w.level ? (
                              <LevelPill level={topicLevel(t.id)} />
                            ) : null}
                          </span>
                          <span className="block text-sm text-[var(--dim)]">{t.detail}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {w.resource && (
                <div className="px-4 pb-4">
                  <a
                    href={w.resource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-[var(--accent)]">
                      {w.resource.label} ↗
                    </span>
                    <span className="block text-[var(--dim)]">{w.resource.note}</span>
                  </a>
                </div>
              )}
            </details>
          );
        })}
      </div>

      <h3 className="pt-2 text-lg font-bold">Free courses &amp; platforms</h3>
      <p className="-mt-2 text-sm text-[var(--dim)]">
        Use these alongside the lessons — free first, paid only if you still want more.
      </p>
      <ul className="space-y-2">
        {RESOURCES.map((r) => (
          <li key={r.url}>
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)]"
            >
              <span className="font-semibold text-[var(--accent)]">{r.label} ↗</span>
              <span className="block text-sm text-[var(--dim)]">{r.note}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SearchResults(props: {
  query: string;
  levelFilter: Level | "All";
  doneSet: Set<string>;
  onSelectLesson: (id: string | null) => void;
}) {
  const q = props.query.trim().toLowerCase();
  const matches = ALL_TOPICS.filter((t) => {
    if (props.levelFilter !== "All" && topicLevel(t.id) !== props.levelFilter) return false;
    if (!q) return true;
    const week = WEEKS.find((w) => w.topics.some((x) => x.id === t.id));
    return `${t.title} ${t.detail} ${week?.title ?? ""}`.toLowerCase().includes(q);
  });
  if (matches.length === 0) {
    return (
      <p className="mt-3 text-sm text-[var(--dim)]">
        No lessons match. Try “Sigma”, “phishing”, “Kerberos”, or clear the level filter.
      </p>
    );
  }
  return (
    <ul className="mt-3 space-y-1" aria-label={`${matches.length} matching lessons`}>
      {matches.slice(0, 30).map((t) => {
        const week = WEEKS.find((w) => w.topics.some((x) => x.id === t.id));
        const done = props.doneSet.has(t.id);
        return (
          <li key={t.id}>
            <button
              type="button"
              aria-label={`Open lesson: ${t.title}${done ? ", completed" : ""}`}
              onClick={() => props.onSelectLesson(t.id)}
              className="flex w-full items-start justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-[var(--surface-2)]"
            >
              <span className="min-w-0">
                <span className={done ? "text-[var(--dim)]" : "font-medium"}>
                  {done ? "✓ " : ""}
                  {t.title}
                </span>
                <span className="block text-sm text-[var(--dim)]">
                  {week ? `Week ${week.week} · ${week.title}` : ""}
                </span>
              </span>
              <LevelPill level={topicLevel(t.id)} />
            </button>
          </li>
        );
      })}
      {matches.length > 30 && (
        <li className="px-2 pt-1 text-sm text-[var(--dim)]">
          Showing first 30 of {matches.length} — refine your search.
        </li>
      )}
    </ul>
  );
}

function QuestionBlock(props: {
  title: string;
  question: string;
  originalQuestion?: string;
  answer?: string;
  hint: string;
  label: string;
}) {
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  return (
    <>
      <h3 className="mt-6 font-bold">{props.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed font-medium">{props.question}</p>
      {props.originalQuestion && props.originalQuestion !== props.question && (
        <p className="mt-1 text-sm text-[var(--dim)]">
          <span className="font-semibold">How an interviewer may ask it: </span>
          {props.originalQuestion}
        </p>
      )}
      <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
        <span className="font-semibold text-[var(--accent)]">Simple meaning: </span>
        {simpleMeaning(props.question)}
      </p>
      <p className="mt-2 text-sm text-[var(--dim)]">
        First try to answer out loud in your own simple words. Use the hint if you get stuck.
        Then check the answer.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {!showHint && (
          <button
            type="button"
            aria-label={`Show hint for ${props.label}`}
            onClick={() => setShowHint(true)}
            className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
          >
            💡 Show hint
          </button>
        )}
        {props.answer && !showAnswer && (
          <button
            type="button"
            aria-label={`Show answer for ${props.label}`}
            onClick={() => setShowAnswer(true)}
            className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
          >
            Show answer
          </button>
        )}
      </div>
      {showHint && (
        <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
          <span className="font-semibold text-[var(--amber)]">Hint: </span>
          {props.hint}
        </p>
      )}
      {props.answer && showAnswer && (
        <div className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
          <p>
            <span className="font-semibold text-[var(--green)]">Simple answer: </span>
            {simpleAnswer(props.answer)}
          </p>
          <p className="mt-2">
            <span className="font-semibold">Technical answer (say this in the interview): </span>
            {props.answer}
          </p>
        </div>
      )}
    </>
  );
}

function LabSteps(props: { guide: SimpleGuide; goal: string; topicTitle: string }) {
  const { guide } = props;
  const [checked, setChecked] = useState<boolean[]>(() => guide.steps.map(() => false));
  const doneCount = checked.filter(Boolean).length;
  const stuck = stuckHelp(`${props.goal} ${guide.steps.join(" ")}`);
  return (
    <>
      <h3 className="mt-6 font-bold">Hands-on lab — step by step (90m block)</h3>
      <p className="mt-2 text-[15px] leading-relaxed">
        <span className="font-semibold">Your goal: </span>
        {props.goal}
      </p>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Do one step at a time. Tick the box when the step is done. {doneCount}/{guide.steps.length}{" "}
        steps done.
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className="h-full rounded-full bg-[var(--green)] transition-all"
          style={{ width: `${guide.steps.length ? (doneCount / guide.steps.length) * 100 : 0}%` }}
        />
      </div>
      <ol className="mt-3 space-y-2">
        {guide.steps.map((step, i) => {
          const done = checked[i] ?? false;
          return (
            <li key={step}>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={done}
                  aria-label={`Lab step ${i + 1} done: ${props.topicTitle}`}
                  onChange={(e) =>
                    setChecked((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--green)]"
                />
                <span className={`text-[15px] leading-relaxed ${done ? "text-[var(--dim)]" : ""}`}>
                  <span className="font-mono font-semibold text-[var(--accent)]">
                    Step {i + 1}.{" "}
                  </span>
                  {step}
                </span>
              </label>
            </li>
          );
        })}
      </ol>
      {doneCount === guide.steps.length && guide.steps.length > 0 && (
        <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] font-semibold text-[var(--green)]">
          🎉 Lab finished. Now answer the quiz below, then mark the lesson complete.
        </p>
      )}
      <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
        <span className="font-semibold text-[var(--green)]">✅ What you should see: </span>
        {guide.expect}
      </p>
      <details className="mt-3 rounded-xl ring-1 ring-[var(--border)]">
        <summary
          aria-label={`If you get stuck in lab: ${props.topicTitle}`}
          className="cursor-pointer list-none px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden"
        >
          🛟 If you get stuck — tap here
        </summary>
        <ul className="space-y-2 px-4 pb-4">
          {stuck.map((tip) => (
            <li key={tip} className="flex gap-2.5 text-[15px] leading-relaxed">
              <span aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--amber)]">
                ▸
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

function LessonView(props: {
  topic: Topic;
  done: boolean;
  doneSet: Set<string>;
  onBack: () => void;
  onSelectLesson: (id: string | null) => void;
  onToggleDone: (topicId: string, done: boolean) => void;
  onOpenTerminal: (kind: TerminalKind) => void;
}) {
  const { topic } = props;
  const lesson = LESSONS[topic.id];
  const example = EXAMPLES[topic.id];
  const answer = ANSWERS[topic.id];
  const advanced = ADVANCED[topic.id];
  const guide = SIMPLE[topic.id];
  const level = topicLevel(topic.id);
  const week = WEEKS.find((w) => w.topics.some((t) => t.id === topic.id));
  const index = ALL_TOPICS.findIndex((t) => t.id === topic.id);
  const prev = index > 0 ? ALL_TOPICS[index - 1] : undefined;
  const next = index >= 0 && index < ALL_TOPICS.length - 1 ? ALL_TOPICS[index + 1] : undefined;
  const glossary = glossaryFor(
    [
      topic.title,
      topic.detail,
      ...(lesson?.points ?? []),
      lesson?.lab ?? "",
      lesson?.check ?? "",
      ...(advanced?.deep ?? []),
    ].join(" "),
  );

  return (
    <section className="mt-6 space-y-4">
      <button
        type="button"
        aria-label="Back to all lessons"
        onClick={props.onBack}
        className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
      >
        ← All lessons
      </button>

      <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
          {week ? `Week ${week.week} · ${week.title} · ` : ""}Lesson {index + 1} of{" "}
          {ALL_TOPICS.length}
        </p>
        <h2 className="mt-1 text-2xl font-bold">{topic.title}</h2>
        <p className="mt-1 text-[var(--dim)]">{topic.detail}</p>
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <LevelPill level={level} />
          <span className="font-mono text-xs text-[var(--dim)]">
            90m learn · 90m lab · 30m revise
          </span>
        </p>

        {guide && (
          <div className="mt-5 rounded-2xl bg-[var(--surface-2)] px-4 py-4">
            <h3 className="font-bold">🌱 Explain like I'm new — read this first</h3>
            <p className="mt-2 text-[15px] leading-relaxed">{guide.simple}</p>
            <p className="mt-2 text-[15px] leading-relaxed">
              <span className="font-semibold text-[var(--accent)]">Real-life example: </span>
              {guide.analogy}
            </p>
          </div>
        )}

        <LessonDiagram topicId={topic.id} />

        {glossary.length > 0 && (
          <div className="mt-4">
            <h3 className="font-bold">📖 Hard words in this lesson — simple meanings</h3>
            <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {glossary.map(({ term, meaning }) => (
                <div key={term} className="rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">
                  <dt className="inline font-semibold">{term}: </dt>
                  <dd className="inline text-[var(--dim)]">{meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {lesson ? (
          <>
            <h3 className="mt-6 font-bold">Now the technical part — key concepts (90m block)</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              You already know the simple idea above. These points add the exact technical words
              interviewers use.
            </p>
            <ul className="mt-2 space-y-2.5">
              {lesson.points.map((point) => (
                <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed">
                  <span aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]">
                    ▸
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            {example && (
              <>
                <h3 className="mt-6 font-bold">Example / commands — type these exactly</h3>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-[var(--surface-2)] px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
                  {example}
                </pre>
              </>
            )}

            {guide ? (
              <LabSteps guide={guide} goal={lesson.lab} topicTitle={topic.title} />
            ) : (
              <>
                <h3 className="mt-6 font-bold">Hands-on lab — do this (90m block)</h3>
                <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
                  {lesson.lab}
                </p>
              </>
            )}

            {(() => {
              const term = terminalForTopic(topic.id);
              if (!term) return null;
              return (
                <div className="mt-6 rounded-2xl bg-[#0b1220] px-4 py-4 text-white">
                  <h3 className="font-bold">⌨️ Practise in the built-in {term.label}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#c7d5ea]">{term.why}</p>
                  <button
                    type="button"
                    aria-label={`Open built-in ${term.label} for lesson: ${topic.title}`}
                    onClick={() => props.onOpenTerminal(term.kind)}
                    className="mt-3 min-h-11 rounded-full bg-[#22d3ee] px-5 py-2.5 font-bold text-[#06222b]"
                  >
                    Open terminal &amp; missions →
                  </button>
                </div>
              );
            })()}

            <QuestionBlock
              title="Quiz — check yourself (30m revise)"
              question={SIMPLE_QUESTIONS[topic.id]?.[0] ?? lesson.check}
              originalQuestion={lesson.check}
              answer={answer}
              hint={hintFrom(lesson.points[0], guide?.simple ?? topic.detail)}
              label={`quiz: ${topic.title}`}
            />
          </>
        ) : (
          <p className="mt-4 text-[var(--dim)]">Lesson notes for this topic are coming soon.</p>
        )}

        {advanced && (
          <>
            <h3 className="mt-7 font-bold">
              Advanced deep-dive{" "}
              <span className="font-mono text-xs font-normal" style={{ color: LEVEL_COLOR[level] }}>
                {level.toUpperCase()}
              </span>
            </h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Same topic, deeper level. Read slowly — use the hard-words box above when a word is
              new.
            </p>
            <ul className="mt-2 space-y-2.5">
              {advanced.deep.map((point) => (
                <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed">
                  <span aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: LEVEL_COLOR[level] }}>
                    ◆
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <h3 className="mt-6 font-bold">Real SOC scenario — story from the job</h3>
            <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
              {advanced.scenario}
            </p>

            <h3 className="mt-6 font-bold">Detection logic — how you would catch it</h3>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-[var(--surface-2)] px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
              {advanced.detection}
            </pre>

            <h3 className="mt-6 font-bold">Analyst pitfall — common mistake</h3>
            <p className="mt-2 text-[15px] leading-relaxed">
              <span className="font-semibold text-[var(--amber)]">Watch out: </span>
              {advanced.pitfall}
            </p>

            <QuestionBlock
              title="Advanced interview question"
              question={SIMPLE_QUESTIONS[topic.id]?.[1] ?? advanced.interviewQ}
              originalQuestion={advanced.interviewQ}
              answer={advanced.interviewA}
              hint={hintFrom(advanced.deep[0], guide?.simple ?? topic.detail)}
              label={`advanced interview question: ${topic.title}`}
            />
          </>
        )}

        {props.done && week && week.topics.every((t) => props.doneSet.has(t.id)) && (
          <p className="pop-in mt-6 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-center font-bold text-[var(--green)]">
            🏆 Week {week.week} module complete — {week.title}!
          </p>
        )}
        <button
          type="button"
          aria-label={
            props.done ? `Mark lesson not done: ${topic.title}` : `Mark lesson done: ${topic.title}`
          }
          onClick={() => props.onToggleDone(topic.id, !props.done)}
          className={
            props.done
              ? "mt-6 w-full rounded-full py-3 font-semibold text-[var(--green)] ring-1 ring-[var(--border)]"
              : "mt-6 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)]"
          }
        >
          {props.done ? "✓ Completed — tap to undo" : "Mark lesson complete ✓"}
        </button>
      </article>

      <div className="flex gap-2">
        {prev ? (
          <button
            type="button"
            aria-label={`Previous lesson: ${prev.title}`}
            onClick={() => props.onSelectLesson(prev.id)}
            className="flex-1 rounded-full px-4 py-3 text-sm font-semibold ring-1 ring-[var(--border)]"
          >
            ← {prev.title}
          </button>
        ) : (
          <span className="flex-1" />
        )}
        {next && (
          <button
            type="button"
            aria-label={`Next lesson: ${next.title}`}
            onClick={() => props.onSelectLesson(next.id)}
            className="flex-1 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--on-accent)]"
          >
            {next.title} →
          </button>
        )}
      </div>
    </section>
  );
}
