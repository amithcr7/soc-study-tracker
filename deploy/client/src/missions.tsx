import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/* SOC Mission game: play like a real SOC analyst. One alert story, log
   evidence, 5 decisions, timer, attacker health, incident report at the end.
   Missions unlock one by one; best score + XP are saved on the server. */

import { MISSIONS, type Mission } from "./missions-data";
import { isMasterOpen, MASTER_OPEN_NOTE } from "./master-open";
import { DifficultySignal } from "./difficulty";
export { MISSIONS };
export type { Mission };

const gradeOf = (score: number) => (score >= 90 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : "C");
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function MissionHomeCard(props: { token: string; onOpen: () => void }) {
  const q = useQuery({ queryKey: ["missions", props.token], queryFn: () => api.getMissions({ token: props.token }) });
  const done = q.data?.completedCount ?? 0;
  const total = q.data?.total ?? MISSIONS.length;
  const next = MISSIONS.find((m) => !(q.data?.results ?? []).some((r) => r.missionId === m.id));
  return (
    <button type="button" onClick={props.onOpen} aria-label="Open SOC Mission game"
      className="mt-4 block w-full rounded-3xl bg-gradient-to-br from-[#0b1e3a] via-[#1e1b4b] to-[#6d28d9] p-5 text-left text-white ring-1 ring-[var(--border)]">
      <span className="flex items-center justify-between gap-3">
        <span className="text-lg font-bold">🚨 SOC Missions</span>
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{done}/{total} done</span>
      </span>
      <span className="mt-1 block text-sm text-white/85">
        Play like a real SOC analyst: alert, logs, 5 decisions, timer, incident report.
        {next ? ` Next: ${next.glyph} ${next.title}.` : " All missions complete — replay for grade S!"}
      </span>
      <span className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-sm font-bold text-[#1e1b4b]">
        {done === 0 ? "Start Mission 1 ▶" : "Continue missions ▶"}
      </span>
    </button>
  );
}

export function MissionsTab(props: { token: string; onNotice: (m: string) => void; onChanged: () => void }) {
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["missions", props.token], queryFn: () => api.getMissions({ token: props.token }) });
  const [mission, setMission] = useState<Mission | null>(null);
  const [phase, setPhase] = useState<"list" | "brief" | "play" | "report">("list");
  const [stepIdx, setStepIdx] = useState(0);
  const [wrongs, setWrongs] = useState(0); // wrongs on current step
  const [totalWrongs, setTotalWrongs] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [disabledOpts, setDisabledOpts] = useState<Set<number>>(new Set());
  const [showHint, setShowHint] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [report, setReport] = useState<{ grade: string; xpAwarded: number; firstCompletion: boolean; bestScore: number } | null>(null);
  const submittedRef = useRef(false);
  const picksRef = useRef<number[][]>([]);

  const results = new Map((q.data?.results ?? []).map((r) => [r.missionId, r]));
  const unlocked = new Set(q.data?.unlockedIds ?? [MISSIONS[0]?.id ?? ""]);
  const completedCount = q.data?.completedCount ?? 0;

  /* Pause-safe timer: counts ticks, not wall clock, so pausing or a sleeping
     tab never jumps the clock. */
  useEffect(() => {
    if (phase !== "play" || paused) return;
    const t = window.setInterval(() => {
      setElapsed((e) => e + 1);
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, paused]);

  const start = (m: Mission) => {
    setMission(m); setPhase("brief");
    setStepIdx(0); setWrongs(0); setTotalWrongs(0); setScore(0);
    setFeedback(null); setDisabledOpts(new Set()); setShowHint(false);
    setSecondsLeft(300); setElapsed(0); setPaused(false); setReport(null);
    submittedRef.current = false;
    picksRef.current = [];
    window.scrollTo({ top: 0 });
  };

  const finish = async () => {
    if (!mission || submittedRef.current) return;
    submittedRef.current = true;
    setPhase("report");
    try {
      // Server grades the picks; the local score is only a display estimate.
      const res = await api.submitMission({
        token: props.token, missionId: mission.id as never,
        picks: picksRef.current, timeSeconds: elapsed,
      });
      setScore(res.score);
      setReport(res);
      if (res.xpAwarded > 0) props.onNotice(`🚨 Mission complete! Grade ${res.grade} · +${res.xpAwarded} XP`);
      await queryClient.invalidateQueries({ queryKey: ["missions"] });
      props.onChanged();
    } catch (e) {
      props.onNotice(e instanceof Error ? e.message : "Could not save mission result.");
    }
  };

  const pick = (idx: number) => {
    if (!mission || feedback?.ok || paused) return;
    const step = mission.steps[stepIdx];
    if (!step) return;
    (picksRef.current[stepIdx] ??= []).push(idx);
    if (idx === step.correct) {
      const pts = wrongs === 0 ? 20 : wrongs === 1 ? 12 : 6;
      setScore((s) => s + pts);
      setFeedback({ ok: true, text: `✅ Correct! +${pts} points. ${step.why}` });
    } else {
      setWrongs((w) => w + 1);
      setTotalWrongs((w) => w + 1);
      setDisabledOpts((d) => new Set(d).add(idx));
      setFeedback({ ok: false, text: `❌ Not that one. ${step.consequence} Try again — hint is below if you need it.` });
    }
  };

  const nextStep = () => {
    if (!mission) return;
    if (stepIdx + 1 >= mission.steps.length) { void finish(); return; }
    setStepIdx(stepIdx + 1); setWrongs(0); setFeedback(null);
    setDisabledOpts(new Set()); setShowHint(false);
  };

  if (phase === "list" || !mission) {
    return (
      <section className="mt-6">
        <h2 className="text-2xl font-bold">🚨 SOC Missions</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Play like a real SOC analyst. Read the alert and logs, make 5 decisions, beat the timer,
          get an incident report. {isMasterOpen() ? MASTER_OPEN_NOTE : "Missions unlock one by one."} <b>{completedCount}/{MISSIONS.length} completed.</b>
        </p>
        {q.isPending && <p className="py-8 text-center text-[var(--dim)]">Loading missions…</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {MISSIONS.map((m, i) => {
            const r = results.get(m.id);
            const open = unlocked.has(m.id);
            return (
              <button key={m.id} type="button" disabled={!open}
                aria-label={open ? `Start mission ${i + 1}: ${m.title}` : `Mission ${i + 1} locked: finish the mission before it`}
                onClick={() => start(m)}
                className={`rounded-3xl p-4 text-left ring-1 ring-[var(--border)] ${open ? "bg-[var(--surface)] hover:ring-[var(--accent)]" : "bg-[var(--surface)] opacity-50"}`}>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-2xl" aria-hidden="true">{open ? m.glyph : "🔒"}</span>
                  <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold">
                    {r ? `Grade ${r.bestGrade} · ${r.bestScore}/100` : open ? <span className="inline-flex items-center gap-1.5"><DifficultySignal label={m.difficulty} />{m.difficulty}</span> : "Locked"}
                  </span>
                </span>
                <span className="mt-2 block font-bold">Mission {i + 1}: {m.title}</span>
                <span className="mt-1 block text-sm text-[var(--dim)]">
                  {open ? m.story : "Finish the mission before this one to unlock."}
                </span>
                {r && <span className="mt-2 block text-xs font-semibold text-[var(--green)]">✅ Completed · {r.attempts} attempt{r.attempts === 1 ? "" : "s"} · replay for a better grade</span>}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const attackerHealth = Math.max(0, 100 - stepIdx * 20 - (feedback?.ok ? 20 : 0));
  const attackerProgress = Math.min(100, totalWrongs * 12 + Math.max(0, Math.floor(elapsed / 60)) * 5);

  if (phase === "brief") {
    return (
      <section className="mt-6 rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[var(--border)]">
        <p className="font-mono text-xs tracking-widest text-cyan-300">SOC MISSION · {mission.difficulty.toUpperCase()} · 5 MINUTES</p>
        <h2 className="mt-2 text-2xl font-bold">{mission.glyph} {mission.title}</h2>
        <p className="mt-2 text-white/90">{mission.story}</p>
        <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 font-semibold text-red-200">{mission.alert}</p>
        <div className="mt-3 overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-xs leading-6 text-emerald-200">
          {mission.logs.map((l) => <div key={l} className="whitespace-nowrap">{l}</div>)}
        </div>
        <p className="mt-3 text-sm text-white/80">5 decisions. Correct first try = 20 points. Wrong choice: attacker moves forward, but you can retry the step. Grade S needs 90+.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setPhase("play")}
            className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">▶ Start mission</button>
          <button type="button" onClick={() => setPhase("list")}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">← All missions</button>
        </div>
      </section>
    );
  }

  if (phase === "report") {
    const grade = report?.grade ?? gradeOf(score);
    const nextMission = MISSIONS[MISSIONS.findIndex((m) => m.id === mission.id) + 1];
    return (
      <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]" aria-label="Incident report">
        <p className="font-mono text-xs tracking-widest text-[var(--accent)]">📋 INCIDENT REPORT</p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <span className={`flex h-20 w-20 items-center justify-center rounded-full text-4xl font-black ring-4 ${grade === "S" ? "text-amber-500 ring-amber-400" : "text-[var(--accent)] ring-[var(--accent)]"}`}>{grade}</span>
          <div>
            <h2 className="text-xl font-bold">{mission.glyph} {mission.title} — complete!</h2>
            <p className="text-sm text-[var(--dim)]">Score <b>{score}/100</b> · Time <b>{fmtTime(elapsed)}</b> · Wrong choices <b>{totalWrongs}</b>
              {report && <> · Best <b>{report.bestScore}/100</b></>}
              {report && report.xpAwarded > 0 && <> · <b className="text-[var(--green)]">+{report.xpAwarded} XP</b></>}
              {report && !report.firstCompletion && <> · replay, XP already earned</>}
            </p>
          </div>
        </div>
        <h3 className="mt-4 font-bold">What happened</h3>
        <p className="text-sm text-[var(--dim)]">{mission.summary}</p>
        <p className="mt-2 text-sm"><b>MITRE ATT&CK:</b> {mission.mitre}</p>
        <h3 className="mt-4 font-bold">Correct analyst actions</h3>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-[var(--dim)]">
          {mission.steps.map((s) => <li key={s.q}>{s.options[s.correct]}</li>)}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          {nextMission && (
            <button type="button" onClick={() => start(nextMission)}
              className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
              Next mission: {nextMission.title} ▶
            </button>
          )}
          <button type="button" onClick={() => start(mission)}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-[var(--border)]">↻ Replay for grade S</button>
          <button type="button" onClick={() => setPhase("list")}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-[var(--border)]">All missions</button>
        </div>
      </section>
    );
  }

  const step = mission.steps[stepIdx];
  return (
    <section className="mt-6 rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[var(--border)]" aria-label={`Mission: ${mission.title}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>🚨 {mission.title}</b>
        <span className={`font-mono font-bold ${secondsLeft < 60 ? "text-red-300" : "text-cyan-200"}`}>
          ⏱ {secondsLeft >= 0 ? fmtTime(secondsLeft) : `+${fmtTime(-secondsLeft)} overtime`}
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-xs font-semibold sm:grid-cols-2">
        <div>
          <span>🛡️ Attacker health {attackerHealth}%</span>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-gradient-to-r from-red-500 to-orange-400 transition-all" style={{ width: `${attackerHealth}%` }} />
          </div>
        </div>
        <div>
          <span>⚠️ Attacker progress {attackerProgress}%</span>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-gradient-to-r from-amber-400 to-red-500 transition-all" style={{ width: `${attackerProgress}%` }} />
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-white/70">Step {stepIdx + 1}/5 · Score {score} points · Wrong choices {totalWrongs}</p>
      <div className="mt-3 overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-xs leading-6 text-emerald-200">
        {mission.logs.map((l) => <div key={l} className="whitespace-nowrap">{l}</div>)}
      </div>
      {paused ? (
        <div className="mt-5 text-center">
          <p className="text-lg font-bold">⏸ Paused</p>
          <p className="text-sm text-white/70">Timer is stopped. Take a breath, analyst.</p>
          <button type="button" onClick={() => setPaused(false)}
            className="mt-3 min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">▶ Resume</button>
        </div>
      ) : step && (
        <>
          <h3 className="mt-4 text-lg font-bold">{step.q}</h3>
          <div className="mt-3 grid gap-2">
            {step.options.map((opt, i) => (
              <button key={opt} type="button" disabled={disabledOpts.has(i) || feedback?.ok}
                onClick={() => pick(i)}
                className={`min-h-12 rounded-xl px-4 py-3 text-left font-semibold ring-1 ring-white/25 ${disabledOpts.has(i) ? "bg-red-500/20 opacity-50 line-through" : feedback?.ok && i === step.correct ? "bg-emerald-500/30" : "bg-white/10 hover:bg-white/20"}`}>
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${feedback.ok ? "bg-emerald-500/20 text-emerald-200" : "bg-red-500/20 text-red-200"}`}>
              {feedback.text}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {feedback?.ok ? (
              <button type="button" onClick={nextStep}
                className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
                {stepIdx + 1 >= mission.steps.length ? "Finish — incident report 📋" : "Next step ▶"}
              </button>
            ) : (
              <button type="button" onClick={() => setShowHint(true)}
                className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">💡 Hint</button>
            )}
            <button type="button" onClick={() => setPaused(true)}
              className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">⏸ Pause</button>
            <button type="button" onClick={() => setPhase("list")}
              className="min-h-12 rounded-full px-5 py-3 font-semibold text-white/70">Quit mission</button>
          </div>
          {showHint && !feedback?.ok && <p className="mt-2 text-sm text-cyan-200">💡 {step.hint}</p>}
        </>
      )}
    </section>
  );
}
