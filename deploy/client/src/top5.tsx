/* Top-5 upgrade UI (Amith, 2026-12-31): room-style lesson headers,
   flag-answer tasks, hint ladder, SOC Simulator, public learner profile,
   Cyber Security 101 (14 modules, 56 starter lessons) and Career Skills path pages.
   Original design/text. Flag answers and simulator answers are checked
   on the server only — they are not in this bundle. */
import { useEffect, useMemo, useRef, useState } from "react";
import careerIconsSheet from "./assets/career-icons.webp";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { loadToken } from "./auth";
import {
  FLAG_TASK_BY_LESSON, HINT2_COST, SIM_ALERTS, SIM_NEXT_STEPS, SIM_SECONDS,
  SIM_SEVERITIES, SIM_VERDICTS, roomMeta, type FlagCourse, type FlagTask,
} from "./top5-data";
import { CS101_ADVANCED, CS101_LESSONS, CS101_SAFETY_LINE, CS101_SECTIONS, CS101_TOTAL, cs101Unlocked, type Cs101Lesson } from "./cs101-data";
import { CAREER_COLUMNS, CAREER_PATHS, CAREER_PATH_MAP, type CareerLesson, type CareerPath } from "./career-data";
import { JR_PENTESTER_BADGE, JR_PENTESTER_SAFETY_LINE } from "./jr-pentester-data";
import { isMasterOpen, MASTER_OPEN_NOTE } from "./master-open";
import { RelatedLessons } from "./related";
import { DifficultyBadge, DifficultySignal } from "./difficulty";

function useInvalidate() {
  const qc = useQueryClient();
  return () => { void qc.invalidateQueries({ queryKey: ["state"] }); };
}

/* ---------------- Room-style lesson header ---------------- */
export function RoomHeader(props: {
  course: FlagCourse; lessonId: string; title: string; done?: boolean; flagDone?: boolean; levelHint?: string;
}) {
  const meta = roomMeta(props.course, props.lessonId, props.title, props.levelHint);
  const ticks = meta.tasks.map((t, i) => {
    if (props.done) return true;
    if (t.includes("flag")) return !!props.flagDone;
    return i === 0;
  });
  return (
    <section aria-label="Lesson room header" className="room-header mt-4 rounded-2xl bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <DifficultyBadge label={meta.difficulty} />
        <span className="rounded-full px-3 py-1 ring-1 ring-[var(--border)]">⏱ ~{meta.minutes} min</span>
        <span className="rounded-full px-3 py-1 ring-1 ring-[var(--border)]">{meta.type === "Guided" ? "🧭 Guided room" : "⚔️ Challenge room"}</span>
        {props.done && <span className="rounded-full px-3 py-1 text-[var(--green)] ring-1 ring-[var(--green)]">✅ Complete</span>}
      </div>
      <h4 className="mt-3 text-sm font-bold">Task checklist</h4>
      <ol className="mt-2 grid gap-1.5 text-sm">
        {meta.tasks.map((t, i) => (
          <li key={t} className="flex items-center gap-2">
            <span aria-hidden="true">{ticks[i] ? "✅" : "⬜"}</span>
            <span className={ticks[i] ? "text-[var(--dim)] line-through" : ""}>{t}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- Hint ladder ---------------- */
export function HintLadder(props: { questionKey: string; hint1?: string }) {
  const [hint1, setHint1] = useState("");
  const [hint2, setHint2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const invalidate = useInvalidate();
  const ask = async (level: 1 | 2) => {
    const token = loadToken();
    if (!token) { setError("Log in first to use hints."); return; }
    setBusy(true); setError("");
    try {
      const r = await api.useHint({ token, questionKey: props.questionKey, level });
      if (level === 1) setHint1(r.hint); else setHint2(r.hint);
      if (level === 2) invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hint failed. Try again.");
    } finally { setBusy(false); }
  };
  return (
    <div className="hint-ladder mt-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void (props.hint1 ? setHint1(props.hint1) : ask(1))}
          className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
          💡 Hint 1 (free)
        </button>
        <button type="button" disabled={busy} onClick={() => void ask(2)}
          className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
          🔍 Hint 2 (−{HINT2_COST} XP, once)
        </button>
      </div>
      {hint1 && <p className="mt-2 rounded-xl bg-[var(--surface)] p-3 text-sm"><strong>Hint 1:</strong> {hint1}</p>}
      {hint2 && <p className="mt-2 rounded-xl bg-[var(--surface)] p-3 text-sm"><strong>Hint 2:</strong> {hint2}</p>}
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--red,#f87171)]">{error}</p>}
    </div>
  );
}

/* ---------------- Flag task ---------------- */
export function FlagTaskCard(props: { task: FlagTask; done: boolean }) {
  const { task } = props;
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState(props.done ? "✅ Flag already captured. XP paid before." : "");
  const [ok, setOk] = useState(props.done);
  const [busy, setBusy] = useState(false);
  const invalidate = useInvalidate();
  const submit = async () => {
    const token = loadToken();
    if (!token) { setMsg("Log in first to submit a flag."); return; }
    setBusy(true);
    try {
      const r = await api.submitFlag({ token, taskId: task.id, flag: value });
      setOk(r.correct); setMsg(r.message);
      if (r.correct) invalidate();
    } catch (e) {
      setOk(false); setMsg(e instanceof Error ? e.message : "Submit failed. Try again.");
    } finally { setBusy(false); }
  };
  return (
    <section aria-label={`Flag task: ${task.title}`} className="flag-task mt-6 rounded-2xl bg-[var(--surface-2)] p-4 ring-1 ring-[var(--accent)]">
      <h4 className="font-bold">{task.glyph} Flag task — {task.title} <span className="text-sm text-[var(--accent)]">(+{task.xp} XP)</span></h4>
      <p className="mt-2 text-sm leading-6">{task.task}</p>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-black/60 p-3 font-mono text-xs leading-6 whitespace-pre-wrap text-green-200">
        {task.evidence.join("\n")}
      </pre>
      <p className="mt-2 text-sm">Flag format: <code className="font-mono font-bold">{task.format}</code></p>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor={`flag-${task.id}`}>Your flag answer</label>
        <input id={`flag-${task.id}`} value={value} onChange={(e) => setValue(e.target.value)}
          placeholder="CSA{...}" autoComplete="off"
          className="min-h-11 min-w-56 flex-1 rounded-xl bg-[var(--surface)] px-3 py-2 font-mono text-sm ring-1 ring-[var(--border)]" />
        <button type="button" disabled={busy || !value.trim()} onClick={() => void submit()}
          className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black disabled:opacity-50">
          Submit flag
        </button>
      </div>
      {msg && <p role="status" className={`mt-2 text-sm font-semibold ${ok ? "text-[var(--green)]" : "text-[var(--red,#f87171)]"}`}>{msg}</p>}
      <HintLadder questionKey={task.id} hint1={task.hint1} />
    </section>
  );
}

export function FlagForLesson(props: { lessonId: string; flagsDone: string[] }) {
  const task = FLAG_TASK_BY_LESSON.get(props.lessonId);
  if (!task) return null;
  return <FlagTaskCard task={task} done={props.flagsDone.includes(task.id)} />;
}

/* ---------------- Quick check with hints ---------------- */
function QuickCheck(props: {
  questionKey: string; q: string; options: string[]; hint: string; done: boolean;
  onSubmit: (answer: number) => Promise<string>;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (picked === null) return;
    setBusy(true); setMsg("");
    try { setMsg(await props.onSubmit(picked)); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Check failed. Try again."); }
    finally { setBusy(false); }
  };
  return (
    <fieldset className="mt-4 rounded-2xl bg-[var(--surface-2)] p-4">
      <legend className="px-1 text-sm font-bold">Quick check — {props.q}</legend>
      <div className="mt-2 grid gap-2">
        {props.options.map((opt, i) => (
          <button key={opt} type="button" aria-pressed={picked === i} onClick={() => setPicked(i)}
            className={`min-h-11 rounded-xl px-3 py-2 text-left text-sm ring-1 ${picked === i ? "bg-[var(--accent)] font-bold text-black ring-[var(--accent)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
            {opt}
          </button>
        ))}
      </div>
      <button type="button" disabled={busy || picked === null} onClick={() => void submit()}
        className="mt-3 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black disabled:opacity-50">
        {props.done ? "Submit again" : "Submit answer"}
      </button>
      {msg && <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>}
      <HintLadder questionKey={props.questionKey} hint1={props.hint} />
    </fieldset>
  );
}

/* ---------------- SOC Simulator ---------------- */
type SimAnswer = { verdict: number; severity: number; nextStep: number };
export function SocSimulatorPage(props: { bestScore: number; attempts: number }) {
  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, SimAnswer>>({});
  const [secondsLeft, setSecondsLeft] = useState(SIM_SECONDS);
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.submitSocShift>> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(0);
  const invalidate = useInvalidate();
  const alert = SIM_ALERTS[idx];
  const current: SimAnswer = (alert && answers[alert.id]) || { verdict: -1, severity: -1, nextStep: -1 };
  const answeredCount = SIM_ALERTS.filter((a) => {
    const x = answers[a.id];
    return x && x.verdict >= 0 && x.severity >= 0 && x.nextStep >= 0;
  }).length;

  useEffect(() => {
    if (!started || result) return;
    const t = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [started, result]);

  const finish = async () => {
    const token = loadToken();
    if (!token) { setError("Log in first to run a shift."); return; }
    setBusy(true); setError("");
    try {
      const r = await api.submitSocShift({
        token,
        answers: SIM_ALERTS.map((a) => {
          const x = answers[a.id] ?? { verdict: 0, severity: 0, nextStep: 0 };
          return { alertId: a.id, verdict: Math.max(0, x.verdict), severity: Math.max(0, x.severity), nextStep: Math.max(0, x.nextStep) };
        }),
        timeSeconds: Math.round((Date.now() - startedAt.current) / 1000),
      });
      setResult(r); invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Shift submit failed. Try again.");
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (started && !result && secondsLeft === 0) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const set = (patch: Partial<SimAnswer>) => {
    if (!alert) return;
    setAnswers((prev) => ({ ...prev, [alert.id]: { ...current, ...patch } }));
  };
  const choiceRow = (label: string, options: readonly string[], value: number, onPick: (i: number) => void) => (
    <fieldset className="mt-4">
      <legend className="text-sm font-bold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((opt, i) => (
          <button key={opt} type="button" aria-pressed={value === i} onClick={() => onPick(i)}
            className={`min-h-11 rounded-full px-4 py-2 text-sm ring-1 ${value === i ? "bg-[var(--accent)] font-bold text-black ring-[var(--accent)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
            {opt}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section className="soc-simulator mx-auto mt-6 max-w-3xl rounded-3xl bg-[var(--surface)] p-5 text-left">
      <h2 className="text-2xl font-bold">🛡️ SOC Simulator — Alert Triage Shift</h2>
      <p className="mt-2 text-sm leading-6">
        You are the SOC analyst. {SIM_ALERTS.length} fake alerts, 10 minutes. For each alert choose:
        true or false positive, severity, and next step. Server grades your shift. XP once per day,
        best score kept. Fake data only — no real systems.
      </p>
      <p className="mt-2 text-sm font-semibold">
        Best score: {props.bestScore}% · Shifts done: {props.attempts}
      </p>
      {!started && !result && (
        <button type="button" onClick={() => { setStarted(true); startedAt.current = Date.now(); }}
          className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-6 py-2 font-bold text-black">
          ▶ Start shift
        </button>
      )}
      {started && !result && alert && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <span>Alert {idx + 1} / {SIM_ALERTS.length} · Answered {answeredCount}</span>
            <span aria-label="Time left" className={secondsLeft < 60 ? "text-[var(--red,#f87171)]" : ""}>⏱ {mm}:{ss}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div className="h-full bg-[var(--accent)]" style={{ width: `${(answeredCount / SIM_ALERTS.length) * 100}%` }} />
          </div>
          <article className="mt-4 rounded-2xl bg-[var(--surface-2)] p-4">
            <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">{alert.time} · {alert.source}</p>
            <h3 className="mt-1 text-lg font-bold">{alert.title}</h3>
            <p className="mt-2 text-sm leading-6">{alert.detail}</p>
          </article>
          {choiceRow("1. Verdict — real attack or safe?", SIM_VERDICTS, current.verdict, (i) => set({ verdict: i }))}
          {choiceRow("2. Severity", SIM_SEVERITIES, current.severity, (i) => set({ severity: i }))}
          {choiceRow("3. Next step", SIM_NEXT_STEPS, current.nextStep, (i) => set({ nextStep: i }))}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={idx === 0} onClick={() => setIdx(idx - 1)}
              className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)] disabled:opacity-40">← Previous</button>
            {idx < SIM_ALERTS.length - 1 ? (
              <button type="button" onClick={() => setIdx(idx + 1)}
                className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black">Next alert →</button>
            ) : (
              <button type="button" disabled={busy} onClick={() => void finish()}
                className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black disabled:opacity-50">
                Finish shift &amp; get report
              </button>
            )}
          </div>
          {error && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--red,#f87171)]">{error}</p>}
        </div>
      )}
      {result && (
        <div className="mt-4">
          <h3 className="text-xl font-bold">Shift report — {result.percent}% · {result.grade}</h3>
          <p className="mt-1 text-sm">Score {result.score}/{result.maxScore} · Best {result.bestScore}% · Shifts {result.attempts}
            {result.xpAwarded > 0 ? ` · +${result.xpAwarded} XP` : " · XP already paid today"}</p>
          <p className="mt-2 rounded-2xl bg-[var(--surface-2)] p-3 text-sm leading-6">{result.report}</p>
          <ol className="mt-4 grid gap-2">
            {result.results.map((r, i) => (
              <li key={r.alertId} className="rounded-xl bg-[var(--surface-2)] p-3 text-sm">
                <strong>{i + 1}. {SIM_ALERTS[i]?.title}</strong> — {r.points}/10
                <span className="block text-[var(--dim)]">
                  Verdict {r.verdictOk ? "✅" : "❌"} · Severity {r.severityOk ? "✅" : "❌"} · Next step {r.nextStepOk ? "✅" : "❌"}
                </span>
                <span className="block">{r.why}</span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => { setResult(null); setStarted(false); setIdx(0); setAnswers({}); setSecondsLeft(SIM_SECONDS); }}
            className="mt-4 min-h-11 rounded-full px-5 py-2 font-bold ring-1 ring-[var(--border)]">
            Run another shift
          </button>
        </div>
      )}
    </section>
  );
}

/* ---------------- Public profile ---------------- */
export function ShareProfileCard(props: { enabled: boolean; shareId: string | null; isMaster: boolean }) {
  const [state, setState] = useState({ enabled: props.enabled, shareId: props.shareId });
  const [msg, setMsg] = useState("");
  const invalidate = useInvalidate();
  const link = state.shareId ? `${window.location.origin}/learner/${state.shareId}` : "";
  const act = async (enabled: boolean, regenerate = false) => {
    const token = loadToken();
    if (!token) return;
    try {
      const r = await api.setProfileSharing({ token, enabled, regenerate });
      setState(r); invalidate();
      setMsg(enabled ? "Public profile link is ON. Anyone with the link can see paths, badges, certificates and streak. Email is never shown." : "Public profile link is OFF.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Failed. Try again."); }
  };
  return (
    <section aria-label="Public profile sharing" className="share-profile mt-6 rounded-3xl bg-[var(--surface)] p-5 text-left">
      <h3 className="text-lg font-bold">🌐 Public learner profile {props.isMaster && <span>👑 Master ID</span>}</h3>
      <p className="mt-1 text-sm leading-6">
        Share-link based and opt-in: off by default. The page shows paths, progress %, badges,
        certificates and streak — never your email.
      </p>
      {state.enabled && link && (
        <p className="mt-2 break-all rounded-xl bg-[var(--surface-2)] p-3 font-mono text-xs">{link}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {!state.enabled ? (
          <button type="button" onClick={() => void act(true)} className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black">
            Turn on share link
          </button>
        ) : (
          <>
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(link); setMsg("Link copied."); }}
              className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black">Copy link</button>
            <button type="button" onClick={() => void act(true, true)} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">New link</button>
            <button type="button" onClick={() => void act(false)} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">Turn off</button>
          </>
        )}
      </div>
      {msg && <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>}
    </section>
  );
}

export function PublicProfilePage(props: { shareId: string }) {
  const q = useQuery({
    queryKey: ["public-profile", props.shareId],
    queryFn: () => api.getPublicProfile({ shareId: props.shareId }),
    retry: false,
  });
  if (q.isLoading) return <p className="mt-10 text-center">Loading profile…</p>;
  if (q.error || !q.data) {
    return (
      <section className="public-profile mx-auto mt-10 max-w-xl rounded-3xl bg-[var(--surface)] p-6 text-center">
        <h2 className="text-xl font-bold">Profile not available</h2>
        <p className="mt-2 text-sm">This share link is off or does not exist. The learner controls visibility.</p>
      </section>
    );
  }
  const p = q.data;
  return (
    <section className="public-profile mx-auto mt-6 max-w-3xl rounded-3xl bg-[var(--surface)] p-5 text-left">
      <p className="text-4xl" aria-hidden="true">🛡️</p>
      <h2 className="mt-2 text-2xl font-bold">{p.name} {p.isMaster && <span>👑 Master ID</span>}</h2>
      <p className="mt-1 text-sm font-semibold">
        Level {p.level} · {p.levelTitle} · {p.xpTotal} XP · 🔥 {p.streakDays} day streak ·
        🚩 {p.flagsDone} flags · SOC Simulator best {p.socSimulatorBest}%
      </p>
      <h3 className="mt-5 font-bold">Learning paths</h3>
      <ul className="mt-2 grid gap-2">
        {p.paths.filter((x) => x.done > 0 || ["SOC Analyst", "Bug Bounty", "Pre Security", "Cyber Security 101"].includes(x.label)).map((x) => (
          <li key={x.label} className="rounded-xl bg-[var(--surface-2)] p-3 text-sm">
            <span className="flex justify-between font-semibold"><span>{x.label}</span><span>{x.done}/{x.total} · {x.percent}%</span></span>
            <span className="mt-1 block h-2 overflow-hidden rounded-full bg-[var(--surface)]">
              <span className="block h-full bg-[var(--accent)]" style={{ width: `${x.percent}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 font-bold">Badges ({p.badges.length})</h3>
      <p className="mt-1 text-sm">{p.badges.length ? p.badges.join(" · ") : "No badges yet — keep learning."}</p>
      <h3 className="mt-5 font-bold">Certificates ({p.certificates.length})</h3>
      <p className="mt-1 text-sm">{p.certificates.length ? p.certificates.join(" · ") : "No certificates yet."}</p>
      <p className="mt-5 text-xs text-[var(--dim)]">Cyber Sec Academy learner profile. Email and account details are never shown.</p>
    </section>
  );
}

/* ---------------- Cyber Security 101 ---------------- */
/* CS101 file task: answer hidden until learner responds. */
function Cs101TaskCard(props: { lesson: Cs101Lesson }) {
  const [response, setResponse] = useState("");
  const [revealed, setRevealed] = useState(false);
  const t = props.lesson.fileTask;
  return (
    <section aria-label="Starter lesson task" className="mt-5 rounded-2xl bg-[var(--surface-2)] p-4">
      <h4 className="font-bold">🧪 Starter task — try first, answer after</h4>
      <p className="mt-1 text-sm leading-6"><strong>Idea:</strong> {t.idea}</p>
      <p className="mt-2 text-sm leading-6"><strong>Task:</strong> {t.task}</p>
      <p className="mt-1 text-xs font-semibold text-[var(--dim)]">⚠️ {CS101_SAFETY_LINE}</p>
      <label className="mt-3 block text-sm font-semibold" htmlFor={`cs101-response-${props.lesson.id}`}>Your answer</label>
      <textarea id={`cs101-response-${props.lesson.id}`} value={response}
        onChange={(e) => setResponse(e.target.value)} rows={2}
        placeholder="Write your answer here first…"
        className="mt-1 w-full rounded-xl bg-[var(--surface)] px-3 py-2 text-sm ring-1 ring-[var(--border)]" />
      <button type="button" disabled={!response.trim() || revealed} onClick={() => setRevealed(true)}
        aria-label="Reveal starter task answer"
        className="mt-2 min-h-11 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
        {revealed ? "Answer shown" : "Reveal answer"}
      </button>
      {!response.trim() && <p className="mt-1 text-xs text-[var(--dim)]">Write your answer first — then reveal.</p>}
      {revealed && <p className="mt-3 rounded-xl bg-[var(--surface)] p-3 text-sm leading-6"><strong>Answer:</strong> {t.answer}</p>}
    </section>
  );
}

function Cs101AdvancedChallenges(props: { section: number }) {
  const challenges = CS101_ADVANCED[props.section] ?? [];
  const [revealed, setRevealed] = useState<boolean[]>(challenges.map(() => false));
  if (!challenges.length) return null;
  return (
    <div className="mt-3 rounded-2xl bg-[var(--surface-2)] p-4">
      <h4 className="font-bold">🔥 Advanced challenges</h4>
      <div className="mt-2 grid gap-3">
        {challenges.map((c, i) => (
          <div key={c.q} className="rounded-xl bg-[var(--surface)] p-3">
            <p className="text-sm leading-6">{i + 1}. {c.q}</p>
            <button type="button" disabled={revealed[i]}
              onClick={() => setRevealed((prev) => prev.map((r, j) => (j === i ? true : r)))}
              aria-label={`Reveal advanced challenge ${i + 1} answer`}
              className="mt-2 min-h-11 rounded-full px-4 py-2 text-sm font-bold text-[var(--accent)] ring-1 ring-[var(--border)] disabled:opacity-40">
              {revealed[i] ? "Answer shown" : "Think first, then reveal"}
            </button>
            {revealed[i] && <p className="mt-2 text-sm leading-6"><strong>Answer:</strong> {c.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Cs101LessonView(props: { lesson: Cs101Lesson; done: boolean; doneSet: Set<string>; flagsDone: string[]; onBack: () => void }) {
  const { lesson } = props;
  const invalidate = useInvalidate();
  return (
    <article className="mx-auto mt-4 max-w-2xl rounded-3xl bg-[var(--surface)] p-5 text-left ring-2 ring-[var(--accent)]">
      <button type="button" onClick={props.onBack} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← Back to Cyber Security 101 sections
      </button>
      <p className="mt-4 text-4xl" aria-hidden="true">{lesson.glyph}</p>
      <p className="mt-2 font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
        Cyber Security 101 · Section {lesson.section} · {CS101_SECTIONS[lesson.section - 1]?.title}
      </p>
      <h3 className="mt-1 text-2xl font-bold">{lesson.title}</h3>
      {props.done && <p className="mt-1 font-semibold text-[var(--green)]">✅ Lesson complete</p>}
      <RoomHeader course="cs101" lessonId={lesson.id} title={lesson.title} done={props.done}
        flagDone={props.flagsDone.includes(FLAG_TASK_BY_LESSON.get(lesson.id)?.id ?? "")} />
      <h4 className="mt-5 font-bold">Explain like I&apos;m new</h4>
      <p className="mt-1 text-sm leading-6">{lesson.summary}</p>
      <p className="mt-3 rounded-2xl bg-[var(--surface-2)] p-3 text-sm leading-6"><strong>Real-life example:</strong> {lesson.example}</p>
      <h4 className="mt-5 font-bold">Key concepts</h4>
      <ul className="mt-2 grid gap-2">
        {lesson.concepts.map((c) => <li key={c} className="rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm leading-6">{c}</li>)}
      </ul>
      <h4 className="mt-5 font-bold">Hands-on — do it now</h4>
      <p className="mt-1 text-sm leading-6">{lesson.handsOn}</p>
      <p className="mt-2 rounded-2xl bg-[var(--surface-2)] p-3 text-sm"><strong>Expected output:</strong> {lesson.expected}</p>
      <Cs101TaskCard lesson={lesson} />
      <FlagForLesson lessonId={lesson.id} flagsDone={props.flagsDone} />
      <QuickCheck questionKey={lesson.id} q={lesson.check.q} options={lesson.check.options}
        hint={lesson.check.hint} done={props.done}
        onSubmit={async (answer) => {
          const token = loadToken();
          if (!token) throw new Error("Log in first.");
          const r = await api.completeCs101Lesson({ token, lessonId: lesson.id, answer });
          invalidate();
          return `✅ Correct! ${lesson.check.why}${r.xpAwarded ? ` +${r.xpAwarded} XP` : " (XP already paid)"} · ${r.lessonsDone}/${r.lessonsTotal} lessons`;
        }} />
      <RelatedLessons lessonId={lesson.id} doneSet={props.doneSet} />
    </article>
  );
}

export function Cs101Page(props: { done: Set<string>; flagsDone: string[]; initialLessonId?: string | null }) {
  const [openSection, setOpenSection] = useState<number | null>(1);
  const [lessonId, setLessonId] = useState<string | null>(null);
  useEffect(() => { if (props.initialLessonId) setLessonId(props.initialLessonId); }, [props.initialLessonId]);
  const doneCount = CS101_LESSONS.filter((l) => props.done.has(l.id)).length;
  const percent = Math.round((doneCount / CS101_TOTAL) * 100);
  const lesson = CS101_LESSONS.find((l) => l.id === lessonId);
  if (lesson) {
    return <Cs101LessonView lesson={lesson} done={props.done.has(lesson.id)} doneSet={props.done} flagsDone={props.flagsDone} onBack={() => setLessonId(null)} />;
  }
  return (
    <section className="cs101-page mx-auto mt-6 max-w-4xl text-left">
      <div className="rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="text-2xl font-bold">🧭 Cyber Security 101</h2>
        <p className="mt-1 text-sm leading-6">
          14 modules · {CS101_TOTAL} starter lessons · 14 flag labs · advanced challenges per module, very simple English. {isMasterOpen() ? MASTER_OPEN_NOTE : "Sections unlock one by one."}
          Server-graded checks, +30 XP per lesson once, flag tasks inside.
        </p>
        <p className="mt-2 text-sm font-bold">Progress: {doneCount}/{CS101_TOTAL} lessons · {percent}%</p>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full bg-[var(--accent)]" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="mt-4 grid auto-rows-fr gap-3">
        {CS101_SECTIONS.map((sec) => {
          const lessons = CS101_LESSONS.filter((l) => l.section === sec.num);
          const secDone = lessons.filter((l) => props.done.has(l.id)).length;
          const open = openSection === sec.num;
          return (
            <article key={sec.num} className="rounded-3xl bg-[var(--surface)] p-4">
              <button type="button" aria-expanded={open} onClick={() => setOpenSection(open ? null : sec.num)}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
                <span className="font-bold">{sec.glyph} Section {sec.num}: {sec.title}</span>
                <span className="text-sm font-semibold">{secDone}/{lessons.length} {open ? "▾" : "▸"}</span>
              </button>
              <p className="mt-1 text-sm text-[var(--dim)]">{sec.focus}</p>
              {open && (
                <ol className="mt-3 grid gap-2">
                  {lessons.map((l) => {
                    const unlocked = isMasterOpen() || cs101Unlocked(l.id, props.done);
                    const done = props.done.has(l.id);
                    return (
                      <li key={l.id}>
                        <button type="button" disabled={!unlocked} onClick={() => setLessonId(l.id)}
                          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left disabled:opacity-50">
                          <span className="text-sm"><strong>{done ? "✅" : unlocked ? "▶️" : "🔒"} {l.title}</strong>
                            <span className="block text-[var(--dim)]">{l.desc}</span></span>
                          <span className="text-xs font-bold whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5"><DifficultySignal label={roomMeta("cs101", l.id, l.title).difficulty} />{roomMeta("cs101", l.id, l.title).difficulty} · ~{roomMeta("cs101", l.id, l.title).minutes} min</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
              {open && <Cs101AdvancedChallenges section={sec.num} />}
            </article>
          );
        })}
      </div>
    </section>
  );
}


/* Certificate badge visual for certification-prep paths (Amith: add the
   certificate as shown in the image). Original CSS/SVG shield, per-cert
   color + code; honest preparation wording stays. */
export const CERT_BADGES: Record<string, { code: string; color: string }> = {
  "sal1-prep": { code: "SAL1", color: "#38BDF8" },
  "sal2-prep": { code: "SAL2", color: "#818CF8" },
  "pt1-prep": { code: "PT1", color: "#F87171" },
  "web1-prep": { code: "WEB1", color: "#FB923C" },
  "pt2-prep": { code: "PT2", color: "#E879F9" },
  "ai1-prep": { code: "AI1", color: "#A78BFA" },
};
export function CertBadge(props: { pathId: string; size?: number }) {
  const cert = CERT_BADGES[props.pathId];
  if (!cert) return null;
  const size = props.size ?? 54;
  return (
    <span className="cert-badge inline-flex items-center gap-2" role="img"
      aria-label={`${cert.code} Professional Certification preparation badge`}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"
        style={{ filter: `drop-shadow(0 0 8px ${cert.color})` }}>
        <path d="M32 3 54 10v18c0 15-9.5 26-22 33C19.5 54 10 43 10 28V10Z"
          fill="#121A2B" stroke={cert.color} strokeWidth="3" />
        <path d="M32 9 48 14v14c0 11.5-7 20-16 25.5C23 48 16 39.5 16 28V14Z"
          fill={cert.color} opacity="0.18" />
        <text x="32" y="31" textAnchor="middle" fontSize="11" fontWeight="800"
          fill={cert.color} fontFamily="JetBrains Mono, monospace">{cert.code}</text>
        <text x="32" y="44" textAnchor="middle" fontSize="6.5" fontWeight="700"
          fill="#E6EDF7" fontFamily="Inter, sans-serif">PREP</text>
      </svg>
      <span className="text-xs font-bold" style={{ color: cert.color }}>
        Professional Certification
        <span className="block font-semibold text-[var(--dim)]">preparation</span>
      </span>
    </span>
  );
}

/* ---------------- Career Skills ---------------- */
export function CareersPage(props: { done: Set<string>; onOpen: (pathId: string) => void; chosenPathId?: string | null; onChoose?: (pathId: string) => void }) {
  const colStyle: Record<string, { line: string; a: string; b: string; tagline: string }> = {
    "Security Analyst": { line: "rgba(56,189,248,0.5)", a: "#1d4ed8", b: "#38bdf8", tagline: "Blue team defence, step by step." },
    "Penetration Tester": { line: "rgba(248,113,113,0.5)", a: "#991b1b", b: "#f87171", tagline: "Test with permission, prove the flaw." },
    "Security Engineer": { line: "rgba(251,191,36,0.5)", a: "#92400e", b: "#fbbf24", tagline: "Build defences that hold." },
    "AI Security": { line: "rgba(167,139,250,0.65)", a: "#6d28d9", b: "#a78bfa", tagline: "Secure AI apps and agents." },
  };
  return (
    <section className="careers-page mx-auto mt-6 w-full max-w-[110rem] text-left">
      <div className="rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="text-2xl font-bold">💼 Career Skills — every path free</h2>
        {!props.chosenPathId && (
          <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-bold">
            👋 Welcome! Choose your career path first — tap “Choose path” on one card.
            You can change it later. After choosing, your dashboard opens.
          </p>
        )}
        {props.chosenPathId && (
          <p className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-bold">
            ✅ Your chosen path: {CAREER_PATHS.find((p) => p.id === props.chosenPathId)?.title ?? props.chosenPathId}.
            Tap “Choose path” on another card to change it.
          </p>
        )}
        <p className="mt-1 text-sm leading-6">
          20 career paths, each with its own sections, lessons, tasks and checks. Jr Penetration
          Tester is the full 18-section, 98-lesson path with 18 flag labs. Certification-prep
          paths prepare you for external exams — Cyber Sec Academy does not issue those external certificates.
        </p>
      </div>
      <div className="career-grid-bg mt-4" aria-label="Career columns with connecting lines">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {CAREER_COLUMNS.map((col) => { const cs = colStyle[col]!; return (
          <div key={col} className={`career-column ${col === "AI Security" ? "career-ai-beam" : ""}`}
            style={{ ["--col-line" as string]: cs.line }}>
            <h3 className="text-center font-bold">{col}</h3>
            <p className="mt-0.5 text-center text-xs text-[var(--dim)]">{cs.tagline}</p>
            <div className="mt-4 grid auto-rows-fr gap-3">
              {CAREER_PATHS.filter((p) => p.column === col).map((p) => {
                const lessons = p.sections.flatMap((s) => s.lessons);
                const done = lessons.filter((l) => props.done.has(l.id)).length;
                return (
                  <div key={p.id}
                    className={`career-card flex h-full min-h-[8.75rem] items-stretch gap-3 overflow-hidden rounded-2xl bg-[var(--surface)]/95 p-2 text-left ring-1 ${props.chosenPathId === p.id ? "ring-2 ring-[var(--accent)]" : "ring-[var(--border)]"}`}>
                    <span className="career-thumb career-canva-icon aspect-square w-24 shrink-0 self-center border-0 outline-none sm:w-28" aria-hidden="true"
                      style={{ backgroundImage: `url(${careerIconsSheet})`,
                        backgroundPosition: `${(CAREER_PATHS.indexOf(p) % 4) * (100 / 3)}% ${Math.floor(CAREER_PATHS.indexOf(p) / 4) * 25}%` }} />
                    <span className="flex min-w-0 flex-1 flex-col py-1 pr-1">
                      <span className="line-clamp-2 text-[15px] leading-snug font-bold">{p.title}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[var(--dim)]">
                        <DifficultySignal label={p.difficulty} />
                        <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 ring-1 ring-[var(--border)]">
                          {CERT_BADGES[p.id] ? "Professional Certification" : "Path"}
                        </span>
                      </span>
                      <span className="mt-1 text-xs text-[var(--dim)]">
                        {p.difficulty} · ~{p.hours}h · {p.sections.length} sections · {lessons.length} lessons
                      </span>
                      <span className="mt-0.5 text-xs font-bold text-[var(--accent)]">
                        {done > 0 ? `${done}/${lessons.length} done · ${Math.round((done / lessons.length) * 100)}%` : "Free — open course"}
                      </span>
                      <span className="career-card-actions mt-auto flex w-full min-w-0 gap-1.5 pt-2">
                        <button type="button" onClick={() => props.onOpen(p.id)}
                          aria-label={`${p.title} — open career path`}
                          className="min-h-9 min-w-0 flex-1 rounded-full bg-[var(--surface-2)] px-1 py-1.5 text-[11px] font-bold whitespace-nowrap ring-1 ring-[var(--border)]">
                          Open path →
                        </button>
                        {props.onChoose && (
                          <button type="button" onClick={() => props.onChoose!(p.id)}
                            aria-label={`Choose ${p.title} as my career path`}
                            aria-pressed={props.chosenPathId === p.id}
                            className={`min-h-9 min-w-0 flex-1 rounded-full px-1 py-1.5 text-[11px] font-bold whitespace-nowrap ${props.chosenPathId === p.id ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface-2)] ring-1 ring-[var(--accent)]"}`}>
                            {props.chosenPathId === p.id ? "✅ Chosen" : "Choose path"}
                          </button>
                        )}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ); })}
        </div>
      </div>
    </section>
  );
}


/* Career file task (Jr Pentester): answer hidden until learner responds. */
function CareerFileTaskCard(props: { lesson: CareerLesson }) {
  const [response, setResponse] = useState("");
  const [revealed, setRevealed] = useState(false);
  const t = props.lesson.fileTask!;
  return (
    <section aria-label="Starter lesson task" className="mt-5 rounded-2xl bg-[var(--surface-2)] p-4">
      <h4 className="font-bold">🧪 Starter task — try first, answer after</h4>
      <p className="mt-1 text-sm leading-6"><strong>Idea:</strong> {t.idea}</p>
      <p className="mt-2 text-sm leading-6"><strong>Task:</strong> {t.task}</p>
      <p className="mt-1 text-xs font-semibold text-[var(--dim)]">⚠️ {JR_PENTESTER_SAFETY_LINE}</p>
      <label className="mt-3 block text-sm font-semibold" htmlFor={`career-response-${props.lesson.id}`}>Your answer</label>
      <textarea id={`career-response-${props.lesson.id}`} value={response}
        onChange={(e) => setResponse(e.target.value)} rows={2}
        placeholder="Write your answer here first…"
        className="mt-1 w-full rounded-xl bg-[var(--surface)] px-3 py-2 text-sm ring-1 ring-[var(--border)]" />
      <button type="button" disabled={!response.trim() || revealed} onClick={() => setRevealed(true)}
        aria-label="Reveal starter task answer"
        className="mt-2 min-h-11 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
        {revealed ? "Answer shown" : "Reveal answer"}
      </button>
      {!response.trim() && <p className="mt-1 text-xs text-[var(--dim)]">Write your answer first — then reveal.</p>}
      {revealed && <p className="mt-3 rounded-xl bg-[var(--surface)] p-3 text-sm leading-6"><strong>Answer:</strong> {t.answer}</p>}
    </section>
  );
}

function CareerLessonView(props: { path: CareerPath; lesson: CareerLesson; done: boolean; doneSet: Set<string>; flagsDone: string[]; onBack: () => void }) {
  const invalidate = useInvalidate();
  const { path, lesson } = props;
  return (
    <article className="mx-auto mt-4 max-w-2xl rounded-3xl bg-[var(--surface)] p-5 text-left ring-2 ring-[var(--accent)]">
      <button type="button" onClick={props.onBack} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← Back to {path.title}
      </button>
      <p className="mt-4 text-4xl" aria-hidden="true">{path.glyph}</p>
      <p className="mt-2 font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">{path.column} · {path.title} · {path.kind}</p>
      <h3 className="mt-1 text-2xl font-bold">{lesson.title}</h3>
      {props.done && <p className="mt-1 font-semibold text-[var(--green)]">✅ Lesson complete</p>}
      <RoomHeader course="soc" lessonId={lesson.id} title={lesson.title} done={props.done} levelHint={path.difficulty} />
      <h4 className="mt-5 font-bold">Explain like I&apos;m new</h4>
      <p className="mt-1 text-sm leading-6">{lesson.summary}</p>
      <h4 className="mt-5 font-bold">Task — do it now</h4>
      <p className="mt-1 text-sm leading-6">{lesson.task}</p>
      <p className="mt-2 rounded-2xl bg-[var(--surface-2)] p-3 text-sm"><strong>Expected output:</strong> {lesson.expected}</p>
      {lesson.fileTask && <CareerFileTaskCard lesson={lesson} />}
      <FlagForLesson lessonId={lesson.id} flagsDone={props.flagsDone} />
      <QuickCheck questionKey={lesson.id} q={lesson.check.q} options={lesson.check.options}
        hint={lesson.check.hint} done={props.done}
        onSubmit={async (answer) => {
          const token = loadToken();
          if (!token) throw new Error("Log in first.");
          const r = await api.completeCareerLesson({ token, lessonId: lesson.id, answer });
          invalidate();
          return `✅ Correct!${r.xpAwarded ? ` +${r.xpAwarded} XP` : " (XP already paid)"} · Path progress ${r.lessonsDone}/${r.lessonsTotal}${r.badgeId ? ` · 🏅 ${JR_PENTESTER_BADGE.name} badge earned!` : ""}`;
        }} />
      <RelatedLessons lessonId={lesson.id} doneSet={props.doneSet} />
    </article>
  );
}

export function CareerPathPage(props: { pathId: string; done: Set<string>; flagsDone?: string[]; initialLessonId?: string | null; onBack: () => void }) {
  const path = CAREER_PATH_MAP.get(props.pathId);
  const [openSection, setOpenSection] = useState<number | null>(0);
  const [lessonId, setLessonId] = useState<string | null>(null);
  useEffect(() => { if (props.initialLessonId) setLessonId(props.initialLessonId); }, [props.initialLessonId]);
  const lessons = useMemo(() => path?.sections.flatMap((s) => s.lessons) ?? [], [path]);
  if (!path) {
    return (
      <section className="mx-auto mt-6 max-w-xl rounded-3xl bg-[var(--surface)] p-6 text-center">
        <h2 className="text-xl font-bold">Career path not found</h2>
        <button type="button" onClick={props.onBack} className="mt-3 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black">Back to Career Skills</button>
      </section>
    );
  }
  const lesson = lessons.find((l) => l.id === lessonId);
  if (lesson) return <CareerLessonView path={path} lesson={lesson} done={props.done.has(lesson.id)} doneSet={props.done} flagsDone={props.flagsDone ?? []} onBack={() => setLessonId(null)} />;
  const doneCount = lessons.filter((l) => props.done.has(l.id)).length;
  const percent = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;
  return (
    <section className="career-path-page mx-auto mt-6 max-w-4xl text-left">
      <button type="button" onClick={props.onBack} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← Back to Career Skills
      </button>
      <div className="mt-3 rounded-3xl bg-[var(--surface)] p-5">
        {CERT_BADGES[path.id] ? <CertBadge pathId={path.id} size={72} /> : <p className="text-4xl" aria-hidden="true">{path.glyph}</p>}
        <h2 className="mt-2 text-2xl font-bold">{path.title}</h2>
        <p className="mt-1 text-sm font-semibold">{path.column} · {path.kind} · <DifficultySignal label={path.difficulty} /> {path.difficulty} · ~{path.hours} hours · {path.sections.length} sections · {lessons.length} lessons · Free</p>
        <p className="mt-2 text-sm leading-6">{path.blurb}</p>
        {path.id === "jr-pentester" && (
          <p className="mt-2 rounded-2xl bg-[var(--surface-2)] p-3 text-sm">
            ⚠️ {JR_PENTESTER_SAFETY_LINE} Each section ends with a flag lab in its last lesson.
            Finish all 98 lessons to earn the 🏅 {JR_PENTESTER_BADGE.name} badge.
          </p>
        )}
        {path.kind === "Certification prep" && (
          <p className="mt-2 rounded-2xl bg-[var(--surface-2)] p-3 text-sm">
            Honest note: this is <strong>certification preparation</strong>. Cyber Sec Academy does not issue
            the external certificate; it prepares you to pass that exam.
          </p>
        )}
        <p className="mt-3 text-sm font-bold">Progress: {doneCount}/{lessons.length} lessons · {percent}%</p>
        {percent === 100 && CERT_BADGES[path.id] && (
          <p className="mt-2 flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] p-3 text-sm font-bold">
            <CertBadge pathId={path.id} /> Preparation complete — ready for the external exam. Cyber Sec Academy does not issue that certificate.
          </p>
        )}
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full bg-[var(--accent)]" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {path.links.map((l) => (
            <a key={l.path + l.label} href={l.path} className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
              {l.label} →
            </a>
          ))}
        </div>
      </div>
      <div className="mt-4 grid auto-rows-fr gap-3">
        {path.sections.map((sec, si) => {
          const secDone = sec.lessons.filter((l) => props.done.has(l.id)).length;
          const open = openSection === si;
          return (
            <article key={sec.title} className="rounded-3xl bg-[var(--surface)] p-4">
              <button type="button" aria-expanded={open} onClick={() => setOpenSection(open ? null : si)}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
                <span className="font-bold">Section {si + 1}: {sec.title}</span>
                <span className="text-sm font-semibold">{secDone}/{sec.lessons.length} {open ? "▾" : "▸"}</span>
              </button>
              <p className="mt-1 text-sm text-[var(--dim)]">{sec.focus}</p>
              {path.id === "jr-pentester" && (
                <p className="mt-1 text-xs font-bold text-[var(--accent)]">
                  🚩 Flag lab in the last lesson of this section
                  {(props.flagsDone ?? []).includes(`flag-jr-s${si + 1}`) ? " · ✅ captured" : ""}
                </p>
              )}
              {open && (
                <ol className="mt-3 grid gap-2">
                  {sec.lessons.map((l) => {
                    const idx = lessons.findIndex((x) => x.id === l.id);
                    const prev = lessons[idx - 1];
                    const unlocked = isMasterOpen() || idx === 0 || props.done.has(l.id) || (prev ? props.done.has(prev.id) : false);
                    const done = props.done.has(l.id);
                    return (
                      <li key={l.id}>
                        <button type="button" disabled={!unlocked} onClick={() => setLessonId(l.id)}
                          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left disabled:opacity-50">
                          <span className="text-sm"><strong>{done ? "✅" : unlocked ? "▶️" : "🔒"} {l.title}</strong>
                            <span className="block text-[var(--dim)]">{l.task}</span></span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"><DifficultySignal label={path.difficulty} />{path.difficulty} · ~{l.minutes} min</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
