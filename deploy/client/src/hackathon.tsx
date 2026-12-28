import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { MISSIONS } from "./missions";
import { bossQuestions } from "./boss";
import { AvatarBadge } from "./rewards";
import { MasterBadge } from "./master-badge";
import { ProHackathonTab } from "./pro-hackathon";

/* Hackathon Challenge: one timed run every week (resets Monday, India time).
   20 challenges = 8 SOC mission decisions + 8 quiz questions (Knowledge
   Check banks) + 4 terminal/log questions. Score /1000, grade S/A/B/C,
   weekly leaderboard, XP once per week. Same run for everyone each week
   (seeded by the week), so the leaderboard is fair. */

interface Challenge {
  kind: string;
  glyph: string;
  context?: string;
  logs?: string[];
  q: string;
  options: string[];
  correct: number;
  hint: string;
  why: string;
}

function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: number) {
  let s = seed || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

const LOG_QUESTIONS: Omit<Challenge, "kind" | "glyph">[] = [
  { logs: ["$ grep 'Failed password' auth.log | wc -l", "1843", "$ grep 'Accepted password' auth.log | tail -1", "Accepted password for root from 91.240.118.5"],
    q: "What does this terminal output tell you?",
    options: ["Normal day", "Brute force worked — root login from strange IP", "Disk is full"], correct: 1,
    hint: "Many failures, then root success from outside.",
    why: "1,843 failures + root accepted from a foreign IP = successful brute force." },
  { logs: ["PS> Get-WinEvent -FilterHashtable @{Id=4720} | Select TimeCreated,Message", "03:12  A user account was created: backup-admin"],
    q: "Event 4720 at 3 AM creating 'backup-admin' means?",
    options: ["Windows update", "Possible backdoor account — investigate now", "Printer added"], correct: 1,
    hint: "4720 = new user created.",
    why: "New admin-like user at 3 AM is classic persistence." },
  { logs: ["index=main sourcetype=firewall action=blocked", "| stats count by src_ip | sort -count | head 3", "185.220.14.9   5210", "10.0.0.15        42"],
    q: "In this Splunk result, what stands out?",
    options: ["Internal PC is the attacker", "One external IP blocked 5,210 times — scanning/attacking", "Nothing"], correct: 1,
    hint: "Compare the counts.",
    why: "One outside IP with thousands of blocks is probing your firewall." },
  { logs: ["$ ss -tulpn | grep 4444", "tcp LISTEN 0 128 0.0.0.0:4444 users:((\"update.exe\",pid=3312))"],
    q: "A strange program listening on port 4444 is…",
    options: ["Normal web server", "Possible reverse shell / malware listener", "DNS server"], correct: 1,
    hint: "4444 is a famous hacker-tool port.",
    why: "Unknown binary listening on 4444 = investigate as malware/C2." },
  { logs: ["SecurityEvent | where EventID == 4625 | summarize count() by Account", "admin  912", "priya     3", "guest     1"],
    q: "This KQL result shows…",
    options: ["Priya is the target", "Admin account under brute-force attack", "All normal"], correct: 1,
    hint: "4625 = failed login. Who has 912?",
    why: "912 failed logins for admin vs single digits for others = targeted attack." },
  { logs: ["$ ps aux | grep -i miner", "www-data  2214  98% CPU  ./xmrig -o pool.mining.example"],
    q: "What is running here?",
    options: ["Backup job", "Crypto miner malware eating CPU", "Web server"], correct: 1,
    hint: "xmrig + mining pool + 98% CPU.",
    why: "xmrig is a crypto miner. Someone is mining on your server." },
  { logs: ["$ last -5", "root  pts/0  91.240.118.5  Tue 03:14  still logged in", "amith pts/1  10.0.0.15     Mon 18:02 - 19:40"],
    q: "Most urgent thing in this output?",
    options: ["Amith worked late", "Root is logged in NOW from a foreign IP", "Nothing"], correct: 1,
    hint: "'still logged in' + foreign IP + root.",
    why: "Active root session from abroad = contain immediately." },
  { logs: ["DNS query: aGVsbG8gd29ybGQ.evil.example TXT", "214 queries/hour from PC-DEV-11, long random subdomains"],
    q: "Long random DNS subdomains, many per hour, suggests…",
    options: ["Normal browsing", "DNS tunnelling — data hidden inside DNS queries", "Slow internet"], correct: 1,
    hint: "Data can hide in subdomain names.",
    why: "Encoded-looking subdomains at volume = DNS exfiltration/tunnelling." },
];

export function buildRun(weekKey: string): Challenge[] {
  const rand = rng(seedFrom(`hackathon:${weekKey}`));
  const missionChallenges: Challenge[] = MISSIONS.map((m) => {
    const step = m.steps[Math.floor(rand() * m.steps.length)] ?? m.steps[0];
    return {
      kind: "SOC Mission", glyph: m.glyph,
      context: `${m.title} — ${m.story}`, logs: m.logs,
      q: step?.q ?? "", options: step?.options ?? [], correct: step?.correct ?? 0,
      hint: step?.hint ?? "", why: step?.why ?? "",
    };
  });
  const quizChallenges: Challenge[] = [];
  const usedWeeks = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], rand).slice(0, 8);
  for (const week of usedWeeks) {
    const qs = bossQuestions(week, seedFrom(weekKey) + week);
    const q = qs[Math.floor(rand() * qs.length)];
    if (q) quizChallenges.push({
      kind: q.part === "theory" ? "Quiz · Theory" : "Quiz · Practical",
      glyph: q.part === "theory" ? "❓" : "🧪",
      context: `Week ${week} Knowledge Check question`,
      q: q.q, options: q.options, correct: q.answer, hint: q.hint, why: q.why,
    });
  }
  const logChallenges: Challenge[] = shuffle(LOG_QUESTIONS, rand).slice(0, 4)
    .map((l) => ({ ...l, kind: "Terminal / Logs", glyph: "💻" }));
  return shuffle([...missionChallenges, ...quizChallenges, ...logChallenges], rand);
}

const gradeOf = (score: number) => (score >= 900 ? "S" : score >= 750 ? "A" : score >= 600 ? "B" : "C");
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.abs(s) % 60).padStart(2, "0")}`;

function useCountdown(resetAt: string | undefined): string {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!resetAt) return "";
  const diff = Math.max(0, new Date(resetAt).getTime() - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${d}d ${h}h ${m}m ${s}s`;
}

function WeeklyHackathonTab(props: { token: string; name: string; onNotice: (m: string) => void; onChanged: () => void }) {
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["hackathon", props.token], queryFn: () => api.getHackathon({ token: props.token }) });
  const countdown = useCountdown(q.data?.resetAt);
  const [phase, setPhase] = useState<"home" | "play" | "result">("home");
  const [run, setRun] = useState<Challenge[]>([]);
  const [idx, setIdx] = useState(0);
  const [wrongs, setWrongs] = useState(0);
  const [totalWrongs, setTotalWrongs] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [disabledOpts, setDisabledOpts] = useState<Set<number>>(new Set());
  const [showHint, setShowHint] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(1800);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<{ grade: string; xpAwarded: number; myRank: number; totalPlayers: number; bestScore: number; firstThisWeek: boolean } | null>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (phase !== "play" || paused) return;
    const t = window.setInterval(() => { setElapsed((e) => e + 1); setSecondsLeft((s) => s - 1); }, 1000);
    return () => window.clearInterval(t);
  }, [phase, paused]);

  const board = useMemo(() => q.data?.leaderboard ?? [], [q.data]);

  const start = () => {
    setRun(buildRun(q.data?.weekKey ?? "week"));
    setIdx(0); setWrongs(0); setTotalWrongs(0); setScore(0);
    setFeedback(null); setDisabledOpts(new Set()); setShowHint(false);
    setSecondsLeft(1800); setElapsed(0); setPaused(false); setResult(null);
    submittedRef.current = false;
    setPhase("play");
    window.scrollTo({ top: 0 });
  };

  const finish = async (finalScore: number) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setPhase("result");
    try {
      const res = await api.submitHackathon({ token: props.token, score: finalScore, timeSeconds: elapsed });
      setResult(res);
      if (res.xpAwarded > 0) props.onNotice(`🏁 Hackathon finished! Grade ${res.grade} · +${res.xpAwarded} XP · Rank #${res.myRank} this week`);
      await queryClient.invalidateQueries({ queryKey: ["hackathon"] });
      props.onChanged();
    } catch (e) {
      props.onNotice(e instanceof Error ? e.message : "Could not save hackathon result.");
    }
  };

  const pick = (i: number) => {
    const c = run[idx];
    if (!c || feedback?.ok || paused) return;
    if (i === c.correct) {
      const pts = wrongs === 0 ? 50 : wrongs === 1 ? 30 : 15;
      setScore((s) => s + pts);
      setFeedback({ ok: true, text: `✅ Correct! +${pts} points. ${c.why}` });
    } else {
      setWrongs((w) => w + 1); setTotalWrongs((w) => w + 1);
      setDisabledOpts((d) => new Set(d).add(i));
      setFeedback({ ok: false, text: "❌ Not that one. Try again — hint below if you need it." });
    }
  };

  const next = () => {
    if (idx + 1 >= run.length) { void finish(score); return; }
    setIdx(idx + 1); setWrongs(0); setFeedback(null); setDisabledOpts(new Set()); setShowHint(false);
  };

  const boardList = (
    <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="font-bold">🏆 This week's leaderboard</h3>
      {board.length === 0
        ? <p className="mt-2 text-sm text-[var(--dim)]">No scores yet this week. Be the first — finish a run and take rank #1!</p>
        : (
          <ol className="mt-3 space-y-2">
            {board.map((r) => (
              <li key={r.rank} className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${r.isMe ? "bg-[var(--surface-2)] ring-1 ring-[var(--accent)]" : ""}`}>
                <span className="w-8 font-black">{r.rank === 1 ? "🥇" : r.rank === 2 ? "🥈" : r.rank === 3 ? "🥉" : `#${r.rank}`}</span>
                <AvatarBadge avatarId={r.avatarId} avatarFrame={r.avatarFrame} size={32} name={r.name} />
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="truncate font-semibold">{r.name}{r.isMe ? " (you)" : ""}</span>
                  <MasterBadge show={r.isMaster} />
                </span>
                <span className="text-sm text-[var(--dim)]">Grade {r.grade}{r.timeSeconds != null ? ` · ${fmtTime(r.timeSeconds)}` : ""}</span>
                <b>{r.score}</b>
              </li>
            ))}
          </ol>
        )}
    </div>
  );

  if (phase === "home") {
    return (
      <section className="mt-6">
        <div className="rounded-3xl bg-gradient-to-br from-[#0b1e3a] via-[#1e1b4b] to-[#b45309] p-5 text-white ring-1 ring-[var(--border)]">
          <p className="font-mono text-xs tracking-widest text-amber-200">WEEKLY EVENT · RESETS MONDAY (INDIA TIME)</p>
          <h2 className="mt-2 text-2xl font-bold">🏁 Hackathon Challenge</h2>
          <p className="mt-2 text-white/90">
            One timed run, 30 minutes, 20 challenges: 8 SOC mission decisions + 8 quiz questions +
            4 terminal/log questions. Score out of 1000. Same run for everyone this week — fair leaderboard.
          </p>
          <p className="mt-2 text-sm text-white/85">
            ⏳ New hackathon in <b className="font-mono">{countdown}</b>
            {q.data?.myBest
              ? <> · Your best this week: <b>{q.data.myBest.score}/1000 (Grade {q.data.myBest.grade})</b> · Rank <b>#{q.data.myRank}</b> of {q.data.totalPlayers}</>
              : <> · You have not played this week yet.</>}
          </p>
          <p className="mt-1 text-xs text-white/70">XP is paid once per week on your first finish (Grade S = 300 XP). Replays can improve your score and rank.</p>
          <button type="button" onClick={start} disabled={q.isPending}
            className="mt-4 min-h-12 rounded-full bg-white px-6 py-3 font-bold text-[#1e1b4b]">
            {q.data?.myBest ? "↻ Play again — beat your score" : "▶ Start hackathon run"}
          </button>
        </div>
        {boardList}
      </section>
    );
  }

  if (phase === "result") {
    const grade = result?.grade ?? gradeOf(score);
    const winner = result?.myRank === 1;
    return (
      <section className="mt-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1e3a] via-[#1e1b4b] to-[#b45309] p-6 text-center text-white ring-1 ring-amber-400/60">
          <div aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-2xl border-2 border-amber-300/50" />
          <p className="text-4xl" aria-hidden="true">{winner ? "🏆" : "🏁"}</p>
          <p className="mt-1 font-mono text-[11px] tracking-[0.25em] text-amber-200 uppercase">SOCShield Academy · Hackathon</p>
          <h2 className="mt-2 text-2xl font-bold">{winner ? "Weekly Winner!" : "Hackathon Complete"}</h2>
          <p className="mt-2 text-sm text-white/85">This is to certify that</p>
          <p className="text-2xl font-bold underline decoration-amber-300 decoration-2 underline-offset-4">{props.name}</p>
          <p className="mt-3 text-white/90">finished this week's Hackathon Challenge</p>
          <p className="mt-2 text-lg">Score <b>{score}/1000</b> · Grade <b>{grade}</b> · Time <b>{fmtTime(elapsed)}</b></p>
          {result && <p className="mt-1 text-sm text-white/85">Rank <b>#{result.myRank}</b> of {result.totalPlayers} this week · Best <b>{result.bestScore}/1000</b>
            {result.xpAwarded > 0 ? <> · <b className="text-emerald-300">+{result.xpAwarded} XP</b></> : <> · XP already earned this week</>}</p>}
          <p className="mt-2 text-xs text-white/70">Wrong choices: {totalWrongs} · New hackathon in {countdown} (Monday reset)</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={start}
            className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">↻ Play again</button>
          <button type="button" onClick={() => {
              const text = `🏁 SOCShield Academy Hackathon: I scored ${score}/1000 (Grade ${grade})${result ? `, rank #${result.myRank} this week` : ""}!`;
              void navigator.clipboard?.writeText(text).then(
                () => props.onNotice("Result copied — paste it anywhere to share."),
                () => props.onNotice(text));
            }}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-[var(--border)]">📋 Copy result</button>
          <button type="button" onClick={() => setPhase("home")}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-[var(--border)]">Leaderboard</button>
        </div>
        {boardList}
      </section>
    );
  }

  const c = run[idx];
  return (
    <section className="mt-6 rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[var(--border)]" aria-label="Hackathon run">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>🏁 Hackathon · {idx + 1}/{run.length}</b>
        <span className={`font-mono font-bold ${secondsLeft < 300 ? "text-red-300" : "text-cyan-200"}`}>
          ⏱ {secondsLeft >= 0 ? fmtTime(secondsLeft) : `+${fmtTime(-secondsLeft)} overtime`}
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all" style={{ width: `${(idx / Math.max(1, run.length)) * 100}%` }} />
      </div>
      <p className="mt-2 text-xs text-white/70">Score {score}/1000 · Wrong choices {totalWrongs} · First try = 50 pts</p>
      {paused ? (
        <div className="mt-6 text-center">
          <p className="text-lg font-bold">⏸ Paused</p>
          <button type="button" onClick={() => setPaused(false)}
            className="mt-3 min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">▶ Resume</button>
        </div>
      ) : c && (
        <>
          <p className="mt-4 font-mono text-xs tracking-widest text-amber-200">{c.glyph} {c.kind.toUpperCase()}</p>
          {c.context && <p className="mt-1 text-sm text-white/85">{c.context}</p>}
          {c.logs && (
            <div className="mt-3 overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-xs leading-6 text-emerald-200">
              {c.logs.map((l) => <div key={l} className="whitespace-nowrap">{l}</div>)}
            </div>
          )}
          <h3 className="mt-4 text-lg font-bold">{c.q}</h3>
          <div className="mt-3 grid gap-2">
            {c.options.map((opt, i) => (
              <button key={opt} type="button" disabled={disabledOpts.has(i) || feedback?.ok}
                onClick={() => pick(i)}
                className={`min-h-12 rounded-xl px-4 py-3 text-left font-semibold ring-1 ring-white/25 ${disabledOpts.has(i) ? "bg-red-500/20 opacity-50 line-through" : feedback?.ok && i === c.correct ? "bg-emerald-500/30" : "bg-white/10 hover:bg-white/20"}`}>
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${feedback.ok ? "bg-emerald-500/20 text-emerald-200" : "bg-red-500/20 text-red-200"}`}>{feedback.text}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {feedback?.ok ? (
              <button type="button" onClick={next}
                className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
                {idx + 1 >= run.length ? "Finish hackathon 🏁" : "Next challenge ▶"}
              </button>
            ) : (
              <button type="button" onClick={() => setShowHint(true)}
                className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">💡 Hint</button>
            )}
            <button type="button" onClick={() => setPaused(true)}
              className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">⏸ Pause</button>
            <button type="button" onClick={() => setPhase("home")}
              className="min-h-12 rounded-full px-5 py-3 font-semibold text-white/70">Quit run</button>
          </div>
          {showHint && !feedback?.ok && <p className="mt-2 text-sm text-cyan-200">💡 {c.hint}</p>}
        </>
      )}
    </section>
  );
}

export function HackathonTab(props: { token: string; name: string; onNotice: (m: string) => void; onChanged: () => void }) {
  const [mode, setMode] = useState<"weekly" | "pro">("weekly");
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Hackathon mode">
        <button type="button" role="tab" aria-selected={mode === "weekly"} onClick={() => setMode("weekly")}
          className={`min-h-12 rounded-full px-5 py-3 font-bold ring-1 ${mode === "weekly" ? "bg-[var(--accent)] text-[var(--on-accent)] ring-transparent" : "ring-[var(--border)]"}`}>
          🏁 Weekly Hackathon
        </button>
        <button type="button" role="tab" aria-selected={mode === "pro"} onClick={() => setMode("pro")}
          className={`min-h-12 rounded-full px-5 py-3 font-bold ring-1 ${mode === "pro" ? "bg-[var(--accent)] text-[var(--on-accent)] ring-transparent" : "ring-[var(--border)]"}`}>
          🏆 Pro Hackathon · 3-Phase SOC Loop
        </button>
      </div>
      {mode === "weekly" ? <WeeklyHackathonTab {...props} /> : <ProHackathonTab {...props} />}
    </div>
  );
}
