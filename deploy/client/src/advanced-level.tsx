/* Advanced level page (Amith, 2026-12-31): SOC + Bug Bounty tracks,
   6 modules each. SOC Modules 1-2 fully built; other modules show their
   syllabus outline as "Next after approval". Unlocks after foundation
   modules for students; Master ID open access. Current design kept. */
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { loadToken } from "./auth";
import { FlagForLesson, HintLadder } from "./top5";
import { RelatedLessons } from "./related";
import { DifficultyBadge, DifficultySignal } from "./difficulty";
import { isMasterOpen, MASTER_OPEN_NOTE } from "./master-open";
import {
  ADV_MODULES, ADV_ALL_LESSONS, ADV_MODULE_LESSONS, ADV_MODULE_BADGES,
  ADV_LESSON_XP, ADV_MODULE_XP, advLessonUnlocked, advModuleOfLesson,
  type AdvCheck, type AdvLesson,
} from "./advanced-level-data";

export interface AdvancedState {
  unlocked: boolean; foundationDone: number; foundationTotal: number;
  foundationLabel: string; lessonsDone: number; lessonsTotal: number;
}

function CheckBlock(props: {
  title: string; check: AdvCheck; questionKey: string;
  picked: number | null; onPick: (n: number) => void;
}) {
  return (
    <fieldset className="mt-4 rounded-2xl bg-[var(--surface-2)] p-4">
      <legend className="px-1 text-sm font-bold">{props.title} — {props.check.q}</legend>
      <div className="mt-2 grid gap-2">
        {props.check.options.map((opt, i) => (
          <button key={opt} type="button" aria-pressed={props.picked === i} onClick={() => props.onPick(i)}
            className={`min-h-11 rounded-xl px-3 py-2 text-left text-sm ring-1 ${props.picked === i ? "bg-[var(--accent)] font-bold text-black ring-[var(--accent)]" : "bg-[var(--surface)] ring-[var(--border)]"}`}>
            {opt}
          </button>
        ))}
      </div>
      <HintLadder questionKey={props.questionKey} hint1={props.check.hint} />
    </fieldset>
  );
}

function AdvLessonView(props: { lesson: AdvLesson; done: boolean; doneSet: Set<string>; flagsDone: string[]; onBack: () => void }) {
  const { lesson } = props;
  const [taskPick, setTaskPick] = useState<number | null>(null);
  const [quizPick, setQuizPick] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const submit = async () => {
    const token = loadToken();
    if (!token) { setMsg("Log in first."); return; }
    if (taskPick === null || quizPick === null) { setMsg("Answer the hands-on task and the quiz first."); return; }
    setBusy(true); setMsg("");
    try {
      const r = await api.completeAdvancedLesson({ token, lessonId: lesson.id, taskAnswer: taskPick, quizAnswer: quizPick });
      setMsg(r.moduleComplete
        ? `🏅 Module complete! Badge earned: ${ADV_MODULE_BADGES[advModuleOfLesson(lesson.id) ?? ""]?.name ?? "Advanced"}. +${r.xpAwarded} XP total for this submit.`
        : `✅ Correct. +${r.xpAwarded} XP. ${lesson.task.why} ${lesson.quiz.why}`);
      void qc.invalidateQueries({ queryKey: ["state"] });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Check failed. Try again.");
    } finally { setBusy(false); }
  };
  const tasks = ["Read the simple explanation", "Read the realistic scenario", "Study the sample logs", "Do the hands-on task", "Pass the quiz"];
  return (
    <section className="advanced-lesson mx-auto mt-6 max-w-4xl text-left">
      <button type="button" onClick={props.onBack} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
        ← Advanced level
      </button>
      <article className="mt-4 rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="text-2xl font-bold">{lesson.glyph} {lesson.title}</h2>
        <section aria-label="Lesson room header" className="room-header mt-4 rounded-2xl bg-[var(--surface-2)] p-4">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <DifficultyBadge label={lesson.difficulty} />
            <span className="rounded-full px-3 py-1 ring-1 ring-[var(--border)]">⏱ ~{lesson.minutes} min</span>
            <span className="rounded-full px-3 py-1 ring-1 ring-[var(--border)]">{lesson.type === "Guided" ? "🧭 Guided room" : "⚔️ Challenge room"}</span>
            {props.done && <span className="rounded-full px-3 py-1 text-[var(--green)] ring-1 ring-[var(--green)]">✅ Complete</span>}
          </div>
          <h4 className="mt-3 text-sm font-bold">Task checklist</h4>
          <ol className="mt-2 grid gap-1.5 text-sm">
            {tasks.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden="true">{props.done ? "✅" : "⬜"}</span>
                <span className={props.done ? "text-[var(--dim)] line-through" : ""}>{t}</span>
              </li>
            ))}
          </ol>
        </section>

        <h3 className="mt-5 font-bold">Simple explanation</h3>
        <p className="mt-1 text-sm leading-6">{lesson.summary}</p>
        <h3 className="mt-5 font-bold">Realistic scenario</h3>
        <p className="mt-1 text-sm leading-6">{lesson.scenario}</p>
        <h3 className="mt-5 font-bold">Key concepts</h3>
        <ul className="mt-1 grid gap-1 text-sm leading-6">
          {lesson.concepts.map((c) => <li key={c}>• {c}</li>)}
        </ul>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[var(--surface-2)] p-4">
            <h3 className="font-bold">🛡️ How to detect</h3>
            <ul className="mt-1 grid gap-1 text-sm leading-6">{lesson.detect.map((d) => <li key={d}>• {d}</li>)}</ul>
          </div>
          <div className="rounded-2xl bg-[var(--surface-2)] p-4">
            <h3 className="font-bold">🔧 How to fix</h3>
            <ul className="mt-1 grid gap-1 text-sm leading-6">{lesson.fix.map((f) => <li key={f}>• {f}</li>)}</ul>
          </div>
        </div>

        <h3 className="mt-5 font-bold">Sample logs (safe practice data)</h3>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-black/60 p-3 font-mono text-xs leading-6 whitespace-pre-wrap text-green-200">
          {lesson.sampleLogs.join("\n")}
        </pre>
        <p className="mt-3 rounded-xl bg-[var(--surface-2)] p-3 text-sm">
          ⚠️ Golden rule: test and investigate only systems you have permission to test.
          Here you practise on sample logs and safe built-in labs only.
        </p>

        <CheckBlock title="Hands-on task" check={lesson.task} questionKey={`${lesson.id}-task`} picked={taskPick} onPick={setTaskPick} />
        <CheckBlock title="Quiz" check={lesson.quiz} questionKey={`${lesson.id}-quiz`} picked={quizPick} onPick={setQuizPick} />

        <button type="button" disabled={busy} onClick={() => void submit()}
          className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2 font-bold text-black disabled:opacity-50">
          {props.done ? "Submit again" : `Submit task + quiz (+${ADV_LESSON_XP} XP)`}
        </button>
        {msg && <p role="status" className="mt-2 text-sm font-semibold">{msg}</p>}

        <FlagForLesson lessonId={lesson.id} flagsDone={props.flagsDone} />

        <RelatedLessons lessonId={lesson.id} doneSet={props.doneSet} />
        <h3 className="mt-6 font-bold">Official references</h3>
        <ul className="mt-1 grid gap-1 text-sm">
          {lesson.refs.map((r) => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] underline">{r.label}</a>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}

export function AdvancedLevelPage(props: { done: Set<string>; flagsDone: string[]; advanced: AdvancedState; initialLessonId?: string | null }) {
  const [lessonId, setLessonId] = useState<string | null>(null);
  useEffect(() => { if (props.initialLessonId) setLessonId(props.initialLessonId); }, [props.initialLessonId]);
  const [openModule, setOpenModule] = useState<string | null>("adv-soc-m1");
  const master = isMasterOpen();
  const unlocked = master || props.advanced.unlocked;
  const lesson = ADV_ALL_LESSONS.find((l) => l.id === lessonId);
  if (lesson && unlocked) {
    return <AdvLessonView lesson={lesson} done={props.done.has(lesson.id)} doneSet={props.done} flagsDone={props.flagsDone} onBack={() => setLessonId(null)} />;
  }
  const doneCount = ADV_ALL_LESSONS.filter((l) => props.done.has(l.id)).length;
  const fPct = props.advanced.foundationTotal
    ? Math.round((props.advanced.foundationDone / props.advanced.foundationTotal) * 100) : 0;
  const trackBlock = (track: "soc" | "bugbounty", title: string, glyph: string) => (
    <div className="mt-6">
      <h3 className="text-lg font-bold">{glyph} {title} track</h3>
      <div className="mt-3 grid gap-3">
        {ADV_MODULES.filter((m) => m.track === track).map((m) => {
          const open = openModule === m.id;
          const moduleLessons = ADV_MODULE_LESSONS[m.id] ?? [];
          const moduleDone = moduleLessons.filter((l) => props.done.has(l.id)).length;
          return (
            <article key={m.id} className="rounded-3xl bg-[var(--surface)] p-4">
              <button type="button" aria-expanded={open} onClick={() => setOpenModule(open ? null : m.id)}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
                <span className="font-bold">{m.glyph} Module {m.num}: {m.title}</span>
                <span className="text-xs font-bold whitespace-nowrap">
                  {m.built ? (unlocked ? `${moduleDone}/${moduleLessons.length} lessons` : "🔒 Locked") : "Next after approval"} {open ? "▾" : "▸"}
                </span>
              </button>
              <p className="mt-1 text-sm text-[var(--dim)]">{m.focus}</p>
              {open && m.built && (
                unlocked ? (
                  <ol className="mt-3 grid gap-2">
                    {moduleLessons.map((l, i) => {
                      const canOpen = master || advLessonUnlocked(l.id, props.done);
                      const done = props.done.has(l.id);
                      return (
                        <li key={l.id}>
                          <button type="button" disabled={!canOpen} onClick={() => setLessonId(l.id)}
                            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left disabled:opacity-50">
                            <span className="text-sm"><strong>{done ? "✅" : canOpen ? "▶️" : "🔒"} {i + 1}. {l.title}</strong></span>
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"><DifficultySignal label={l.difficulty} />{l.difficulty} · ~{l.minutes} min · {l.type}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <p className="mt-3 rounded-2xl bg-[var(--surface-2)] p-3 text-sm">
                    🔒 Finish the foundation first: {props.advanced.foundationLabel} — {props.advanced.foundationDone}/{props.advanced.foundationTotal} done.
                  </p>
                )
              )}
              {open && !m.built && (
                <div className="mt-3 rounded-2xl bg-[var(--surface-2)] p-3">
                  <p className="text-sm font-semibold">Syllabus outline — full lessons build next after approval.</p>
                  <ol className="mt-2 grid gap-1 text-sm">
                    {m.outline.map((o, i) => <li key={o}>{i + 1}. {o}</li>)}
                  </ol>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
  return (
    <section className="advanced-level-page mx-auto mt-6 max-w-4xl text-left">
      <div className="rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="text-2xl font-bold">🚀 Advanced level</h2>
        <p className="mt-1 text-sm leading-6">
          Two tracks, 6 modules each — all 12 modules fully built, 72 lessons.
          Every lesson: simple
          explanation, realistic scenario, hands-on sample-log task, quiz, official references,
          detect + fix. Golden rule: test only systems you have permission to test.
        </p>
        {master ? (
          <p className="mt-2 text-sm font-bold">{MASTER_OPEN_NOTE}</p>
        ) : unlocked ? (
          <p className="mt-2 text-sm font-bold text-[var(--green)]">✅ Advanced unlocked — foundation complete ({props.advanced.foundationLabel}).</p>
        ) : (
          <>
            <p className="mt-2 text-sm font-bold">
              🔒 Unlocks after foundation modules: finish {props.advanced.foundationLabel} — {props.advanced.foundationDone}/{props.advanced.foundationTotal} ({fPct}%)
            </p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div className="h-full bg-[var(--accent)]" style={{ width: `${fPct}%` }} />
            </div>
          </>
        )}
        <p className="mt-2 text-sm">
          Progress: {doneCount}/{ADV_ALL_LESSONS.length} lessons · +{ADV_LESSON_XP} XP per lesson ·
          module bonus +{ADV_MODULE_XP} XP and a 🏅 badge per module (SIEM Log Analyst, Threat Hunter,
          Windows IR Responder, Cloud Watcher, Phishing Analyst, IDOR Hunter, Clear Report Writer and more)
          {doneCount === ADV_ALL_LESSONS.length ? " — earned ✅" : ""}
        </p>
      </div>
      {trackBlock("soc", "SOC Analyst", "🛡️")}
      {trackBlock("bugbounty", "Bug Bounty", "🐞")}
    </section>
  );
}
