/* Pre Security course UI — full lessons inside the Roadmap Pre Security
   card (Amith, 2026-12-31). Sequential unlocking; completion is graded
   on the server (completePreSecurityLesson), XP paid once there. */
import { useMemo, useState } from "react";
import { PS_INTERVIEW, PS_LESSONS, PS_MODULES, PS_TOTAL, psUnlocked, type PsLesson } from "./presecurity-data";

function LessonView(props: {
  lesson: PsLesson;
  done: boolean;
  busy: boolean;
  onBack: () => void;
  onComplete: (lessonId: string, answers: number[]) => Promise<void>;
}) {
  const { lesson } = props;
  const [answers, setAnswers] = useState<(number | null)[]>(lesson.checks.map(() => null));
  const [showHint, setShowHint] = useState<boolean[]>(lesson.checks.map(() => false));
  const [error, setError] = useState("");
  const allAnswered = answers.every((a) => a !== null);

  const submit = async () => {
    setError("");
    try {
      await props.onComplete(lesson.id, answers.map((a) => a ?? -1));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    }
  };

  return (
    <article className="mx-auto mt-4 max-w-2xl rounded-3xl bg-[var(--surface)] p-5 text-left ring-2 ring-[var(--accent)]">
      <button type="button" onClick={props.onBack} aria-label="Back to Pre Security modules"
        className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← All Pre Security lessons
      </button>
      <p className="mt-4 text-4xl" aria-hidden="true">{lesson.glyph}</p>
      <p className="mt-2 font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
        Pre Security · Module {lesson.module} · {PS_MODULES[lesson.module - 1]?.title}
      </p>
      <h3 className="mt-1 text-2xl font-bold">{lesson.title}</h3>
      {props.done && <p className="mt-1 font-semibold text-[var(--green)]">✅ Lesson complete</p>}

      <h4 className="mt-5 font-bold">Explain like I&apos;m new</h4>
      <p className="mt-1 text-sm leading-6">{lesson.summary}</p>
      <p className="mt-3 rounded-2xl bg-[var(--surface-2)] p-3 text-sm leading-6">
        <strong>Real-life example:</strong> {lesson.example}
      </p>

      <h4 className="mt-5 font-bold">Key concepts</h4>
      <ul className="mt-2 grid gap-2">
        {lesson.concepts.map((c) => (
          <li key={c} className="rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm leading-6">{c}</li>
        ))}
      </ul>

      <h4 className="mt-5 font-bold">Hard words, simple meanings</h4>
      <ul className="mt-2 grid gap-1.5 text-sm">
        {lesson.hardWords.map((h) => (
          <li key={h.word}><strong>{h.word}</strong> — {h.meaning}</li>
        ))}
      </ul>

      <h4 className="mt-5 font-bold">{lesson.workedTitle}</h4>
      <pre className="mt-2 overflow-x-auto rounded-2xl bg-black/60 p-4 font-mono text-xs leading-6 whitespace-pre-wrap text-green-200">
        {lesson.worked.join("\n")}
      </pre>

      <h4 className="mt-5 font-bold">Hands-on — do it now</h4>
      <ol className="mt-2 grid list-decimal gap-2 pl-5 text-sm leading-6">
        {lesson.handsOn.map((s) => <li key={s}>{s}</li>)}
      </ol>
      <p className="mt-2 rounded-2xl bg-[var(--surface-2)] p-3 text-sm">
        <strong>Expected output:</strong> {lesson.expected}
      </p>

      <h4 className="mt-6 font-bold">Quick check — answer to complete</h4>
      <div className="mt-3 grid gap-4">
        {lesson.checks.map((check, qi) => (
          <fieldset key={check.q} className="rounded-2xl bg-[var(--surface-2)] p-4">
            <legend className="px-1 text-sm font-bold">{qi + 1}. {check.q}</legend>
            <div className="mt-2 grid gap-2">
              {check.options.map((opt, oi) => {
                const picked = answers[qi] === oi;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => setAnswers((prev) => prev.map((a, i) => (i === qi ? oi : a)))}
                    className={`min-h-11 rounded-xl px-3 py-2.5 text-left text-sm ring-1 ${
                      picked
                        ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)] ring-[var(--accent)]"
                        : "bg-[var(--surface)] ring-[var(--border)]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            <button type="button" aria-label={`Show hint for question ${qi + 1}`}
              onClick={() => setShowHint((prev) => prev.map((s, i) => (i === qi ? true : s)))}
              className="mt-2 min-h-11 px-2 py-1 text-sm font-semibold text-[var(--accent)]">
              💡 Hint
            </button>
            {showHint[qi] && <p className="text-sm text-[var(--dim)]">{check.hint}</p>}
            {answers[qi] !== null && (
              <p className={`mt-2 text-sm font-semibold ${answers[qi] === check.correct ? "text-[var(--green)]" : "text-red-400"}`}>
                {answers[qi] === check.correct ? `✅ Correct. ${check.why}` : "❌ Not yet — use the hint and try again."}
              </p>
            )}
          </fieldset>
        ))}
      </div>

      {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/15 p-3 text-sm font-semibold text-red-300">{error}</p>}
      <button
        type="button"
        disabled={!allAnswered || props.busy}
        onClick={submit}
        aria-label={props.done ? "Submit answers again" : "Complete lesson and earn XP"}
        className="mt-5 min-h-11 w-full rounded-full bg-[var(--green)] py-3 font-bold text-black disabled:opacity-40"
      >
        {props.busy ? "Checking…" : props.done ? "Submit again (XP already earned)" : "Complete lesson (+30 XP)"}
      </button>
      {!allAnswered && <p className="mt-2 text-center text-xs text-[var(--dim)]">Answer every quick-check question to complete.</p>}
    </article>
  );
}

export function PreSecurityCourse(props: {
  doneSet: Set<string>;
  busy: boolean;
  onComplete: (lessonId: string, answers: number[]) => Promise<void>;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const doneCount = useMemo(
    () => PS_LESSONS.filter((l) => props.doneSet.has(l.id)).length,
    [props.doneSet],
  );
  const pct = Math.round((doneCount / PS_TOTAL) * 100);
  const open = PS_LESSONS.find((l) => l.id === openId) ?? null;
  const nextLesson = PS_LESSONS.find((l) => !props.doneSet.has(l.id)) ?? null;

  if (open) {
    return (
      <LessonView
        key={open.id}
        lesson={open}
        done={props.doneSet.has(open.id)}
        busy={props.busy}
        onBack={() => setOpenId(null)}
        onComplete={async (id, answers) => {
          await props.onComplete(id, answers);
          setOpenId(null);
        }}
      />
    );
  }

  return (
    <div className="mx-auto mt-4 max-w-2xl text-left">
      <div className="rounded-2xl bg-[var(--surface-2)] p-4">
        <p className="font-bold">Pre Security progress: {doneCount}/{PS_TOTAL} lessons · {pct}%</p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface)]">
          <div className="h-full rounded-full bg-[var(--green)] transition-all" style={{ width: `${pct}%` }} />
        </div>
        {nextLesson ? (
          <button type="button" onClick={() => setOpenId(nextLesson.id)}
            aria-label={`Continue Pre Security: ${nextLesson.title}`}
            className="mt-3 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-bold text-black">
            ▶ {doneCount > 0 ? "Continue" : "Start"}: {nextLesson.title}
          </button>
        ) : (
          <p className="mt-3 font-bold text-[var(--green)]">🏆 Pre Security complete. Next: Cyber Security Foundations.</p>
        )}
        <p className="mt-2 text-xs text-[var(--dim)]">
          Lessons unlock one by one. Finish a lesson&apos;s quick check to open the next. +30 XP per lesson, once.
        </p>
      </div>

      {PS_MODULES.map((mod) => {
        const lessons = PS_LESSONS.filter((l) => l.module === mod.num);
        const modDone = lessons.filter((l) => props.doneSet.has(l.id)).length;
        const interview = PS_INTERVIEW[mod.num];
        return (
          <div key={mod.num} className="mt-4 rounded-2xl bg-[var(--surface-2)] p-4">
            <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
              Module {mod.num} · {mod.title} · {modDone}/{lessons.length} done
            </p>
            <ol className="mt-3 grid gap-2">
              {lessons.map((lesson) => {
                const done = props.doneSet.has(lesson.id);
                const unlocked = psUnlocked(lesson.id, props.doneSet);
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setOpenId(lesson.id)}
                      aria-label={unlocked ? `Open lesson ${lesson.title}` : `Locked lesson ${lesson.title}`}
                      className={`relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 ring-[var(--border)] ${
                        unlocked ? "bg-[var(--surface)]" : "bg-[var(--surface)] opacity-50"
                      }`}
                    >
                      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 rotate-45 place-items-center rounded-lg bg-[var(--surface-2)] ring-1 ring-[var(--accent)]">
                        <span className="-rotate-45 text-base">{done ? "✅" : unlocked ? lesson.glyph : "🔒"}</span>
                      </span>
                      <span>
                        <span className="block text-sm font-bold">{lesson.title}</span>
                        <span className="block text-xs text-[var(--dim)]">
                          {done ? "Complete — tap to revise" : unlocked ? lesson.desc : "Locked — finish the previous lesson first"}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {interview && (
              <details className="mt-3 rounded-xl bg-[var(--surface)] p-3 ring-1 ring-[var(--border)]">
                <summary className="cursor-pointer text-sm font-bold">🎤 {interview.q}</summary>
                <p className="mt-2 text-sm leading-6 text-[var(--dim)]">{interview.a}</p>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}
