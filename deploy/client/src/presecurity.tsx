/* Pre Security course UI — separate pages (Amith, 2026-12-31:
   "give seperate pages for everything"): Pre Security page → module
   page → lesson page, each with breadcrumb + back. Sequential
   unlocking; completion is graded on the server
   (completePreSecurityLesson), XP paid once there. */
import { useMemo, useState } from "react";
import { PS_INTERVIEW, PS_LESSONS, PS_MODULES, PS_TOTAL, psUnlocked, type PsLesson } from "./presecurity-data";
import { FlagForLesson, RoomHeader } from "./top5";
import { isMasterOpen, MASTER_OPEN_NOTE } from "./master-open";
import { PS_FILE_TASKS, PS_SAFETY_LINE } from "./presecurity-file-data";
import { RelatedLessons } from "./related";

export function PageBreadcrumb(props: {
  trail: { label: string; onClick?: () => void }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="mt-6 flex flex-wrap items-center gap-1.5 text-sm text-[var(--dim)]">
      {props.trail.map((crumb, i) => (
        <span key={`${crumb.label}-${i}`} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden="true">›</span>}
          {crumb.onClick ? (
            <button type="button" onClick={crumb.onClick} aria-label={`Go to ${crumb.label}`}
              className="min-h-11 rounded-full px-2 py-1 font-semibold text-[var(--accent)]">
              {crumb.label}
            </button>
          ) : (
            <span aria-current="page" className="px-2 py-1 font-bold text-[var(--text)]">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/* Merged file task + quiz (Amith's uploaded Pre Security file):
   answer hidden until the learner writes a response, then reveal
   + self-check. Existing advanced lesson content stays untouched. */
function FileTaskCard(props: { lessonId: string }) {
  const fileTask = PS_FILE_TASKS[props.lessonId];
  const [response, setResponse] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [quizResponse, setQuizResponse] = useState("");
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [selfCheck, setSelfCheck] = useState<"" | "got" | "retry">("");
  if (!fileTask) return null;
  return (
    <section aria-label="Hands-on file task" className="mt-5 rounded-2xl bg-[var(--surface-2)] p-4">
      <h4 className="font-bold">🧪 File task — try first, answer after</h4>
      <p className="mt-1 text-sm leading-6"><strong>Idea:</strong> {fileTask.idea}</p>
      <p className="mt-2 text-sm leading-6"><strong>Task:</strong> {fileTask.task}</p>
      <p className="mt-1 text-xs font-semibold text-[var(--dim)]">⚠️ {PS_SAFETY_LINE}</p>
      <label className="mt-3 block text-sm font-semibold" htmlFor={`ps-file-response-${props.lessonId}`}>
        Your answer
      </label>
      <textarea
        id={`ps-file-response-${props.lessonId}`}
        value={response}
        onChange={(e) => setResponse(e.target.value)}
        rows={3}
        placeholder="Write your answer here first…"
        className="mt-1 w-full rounded-xl bg-[var(--surface)] px-3 py-2 text-sm ring-1 ring-[var(--border)]"
      />
      <button type="button" disabled={!response.trim() || revealed}
        onClick={() => setRevealed(true)}
        aria-label="Reveal file task answer"
        className="mt-2 min-h-11 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
        {revealed ? "Answer shown" : "Reveal answer"}
      </button>
      {!response.trim() && <p className="mt-1 text-xs text-[var(--dim)]">Write your answer first — then reveal.</p>}
      {revealed && (
        <>
          <p className="mt-3 rounded-xl bg-[var(--surface)] p-3 text-sm leading-6">
            <strong>Answer:</strong> {fileTask.answer}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => setSelfCheck("got")} aria-pressed={selfCheck === "got"}
              className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
              ✅ I got it
            </button>
            <button type="button" onClick={() => setSelfCheck("retry")} aria-pressed={selfCheck === "retry"}
              className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
              🔁 Not yet — read again
            </button>
          </div>
          {selfCheck === "got" && <p className="mt-1 text-sm font-semibold text-[var(--green)]">Good. Now the quiz question below.</p>}
          {selfCheck === "retry" && <p className="mt-1 text-sm font-semibold">No problem — read the lesson again, then retry the task in your own words.</p>}
        </>
      )}
      <h5 className="mt-5 font-bold">File quiz question</h5>
      <p className="mt-1 text-sm leading-6">{fileTask.quizQ}</p>
      <label className="mt-2 block text-sm font-semibold" htmlFor={`ps-file-quiz-${props.lessonId}`}>
        Your quiz answer
      </label>
      <input
        id={`ps-file-quiz-${props.lessonId}`}
        value={quizResponse}
        onChange={(e) => setQuizResponse(e.target.value)}
        placeholder="Write your quiz answer first…"
        className="mt-1 w-full rounded-xl bg-[var(--surface)] px-3 py-2 text-sm ring-1 ring-[var(--border)]"
      />
      <button type="button" disabled={!quizResponse.trim() || quizRevealed}
        onClick={() => setQuizRevealed(true)}
        aria-label="Reveal file quiz answer"
        className="mt-2 min-h-11 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
        {quizRevealed ? "Quiz answer shown" : "Reveal quiz answer"}
      </button>
      {quizRevealed && (
        <p className="mt-3 rounded-xl bg-[var(--surface)] p-3 text-sm leading-6">
          <strong>Quiz answer:</strong> {fileTask.quizA}
        </p>
      )}
    </section>
  );
}

function LessonView(props: {
  lesson: PsLesson;
  done: boolean;
  flagsDone?: string[];
  busy: boolean;
  onBack: () => void;
  onOpenPreSecurity: () => void;
  onOpenRoadmap: () => void;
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
      <PageBreadcrumb trail={[
        { label: "Roadmap", onClick: props.onOpenRoadmap },
        { label: "Pre Security", onClick: props.onOpenPreSecurity },
        { label: `Module ${lesson.module}`, onClick: props.onBack },
        { label: lesson.title },
      ]} />
      <button type="button" onClick={props.onBack} aria-label="Back to module lessons"
        className="mt-2 min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← Back to Module {lesson.module} lessons
      </button>
      <p className="mt-4 text-4xl" aria-hidden="true">{lesson.glyph}</p>
      <p className="mt-2 font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
        Pre Security · Module {lesson.module} · {PS_MODULES[lesson.module - 1]?.title}
      </p>
      <h3 className="mt-1 text-2xl font-bold">{lesson.title}</h3>
      {props.done && <p className="mt-1 font-semibold text-[var(--green)]">✅ Lesson complete</p>}
      <RoomHeader course="presecurity" lessonId={lesson.id} title={lesson.title} done={props.done} />
      <FlagForLesson lessonId={lesson.id} flagsDone={props.flagsDone ?? []} />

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

      <FileTaskCard lessonId={lesson.id} />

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

type PsPageProps = {
  doneSet: Set<string>;
  flagsDone?: string[];
  busy: boolean;
  onComplete: (lessonId: string, answers: number[]) => Promise<void>;
  onOpenRoadmap: () => void;
  onOpenPreSecurity: () => void;
  onOpenModule: (moduleNum: number) => void;
  onOpenLesson: (lessonId: string) => void;
};

function usePsProgress(doneSet: Set<string>) {
  const doneCount = useMemo(
    () => PS_LESSONS.filter((l) => doneSet.has(l.id)).length,
    [doneSet],
  );
  return { doneCount, pct: Math.round((doneCount / PS_TOTAL) * 100) };
}

function ProgressCard(props: PsPageProps) {
  const { doneCount, pct } = usePsProgress(props.doneSet);
  const nextLesson = PS_LESSONS.find((l) => !props.doneSet.has(l.id)) ?? null;
  return (
    <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <p className="font-bold">Pre Security progress: {doneCount}/{PS_TOTAL} lessons · {pct}%</p>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div className="h-full rounded-full bg-[var(--green)] transition-all" style={{ width: `${pct}%` }} />
      </div>
      {nextLesson ? (
        <button type="button" onClick={() => props.onOpenLesson(nextLesson.id)}
          aria-label={`Continue Pre Security: ${nextLesson.title}`}
          className="mt-3 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-bold text-black">
          ▶ {doneCount > 0 ? "Continue" : "Start"}: {nextLesson.title}
        </button>
      ) : (
        <p className="mt-3 font-bold text-[var(--green)]">🏆 Pre Security complete. Next: Cyber Security Foundations.</p>
      )}
      <p className="mt-2 text-xs text-[var(--dim)]">
        {isMasterOpen() ? MASTER_OPEN_NOTE : "Lessons unlock one by one. Finish a lesson's quick check to open the next."} +30 XP per lesson, once.
      </p>
    </div>
  );
}

/* Pre Security page — 7 modules list + progress (own page). */
export function PreSecurityPage(props: PsPageProps) {
  return (
    <section aria-label="Pre Security page" className="mt-2">
      <PageBreadcrumb trail={[
        { label: "Roadmap", onClick: props.onOpenRoadmap },
        { label: "Pre Security" },
      ]} />
      <div className="text-center">
        <p className="text-4xl" aria-hidden="true">🌐</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Pre Security</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--dim)]">
          7 modules · {PS_TOTAL} advanced lessons in simple English.
          Open a module, then a lesson. Hands-on steps and a quick check in every lesson.
        </p>
      </div>
      <div className="mx-auto mt-6 max-w-2xl">
        <ProgressCard {...props} />
        <div className="mt-4 grid gap-3">
          {PS_MODULES.map((mod) => {
            const lessons = PS_LESSONS.filter((l) => l.module === mod.num);
            const modDone = lessons.filter((l) => props.doneSet.has(l.id)).length;
            const first = lessons[0];
            const unlocked = first ? (isMasterOpen() || psUnlocked(first.id, props.doneSet)) : false;
            return (
              <button
                key={mod.num}
                type="button"
                onClick={() => props.onOpenModule(mod.num)}
                aria-label={`Open Module ${mod.num}: ${mod.title} page`}
                className="min-h-11 rounded-3xl bg-[var(--surface)] p-5 text-left ring-1 ring-[var(--border)]"
              >
                <span className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
                      Module {mod.num} {unlocked ? "" : "· 🔒 locked"}
                    </span>
                    <span className="mt-1 block text-lg font-bold">{mod.title} →</span>
                    <span className="mt-0.5 block text-sm text-[var(--dim)]">
                      {lessons.map((l) => l.title).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[var(--surface-2)] px-3 py-1 font-mono text-xs font-bold">
                    {modDone}/{lessons.length} done
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* One Pre Security module page — its lessons list (own page). */
export function PreSecurityModulePage(props: PsPageProps & { moduleNum: number }) {
  const mod = PS_MODULES.find((m) => m.num === props.moduleNum) ?? PS_MODULES[0];
  const lessons = PS_LESSONS.filter((l) => l.module === mod.num);
  const modDone = lessons.filter((l) => props.doneSet.has(l.id)).length;
  const interview = PS_INTERVIEW[mod.num];
  return (
    <section aria-label={`Pre Security Module ${mod.num} page`} className="mt-2">
      <PageBreadcrumb trail={[
        { label: "Roadmap", onClick: props.onOpenRoadmap },
        { label: "Pre Security", onClick: props.onOpenPreSecurity },
        { label: `Module ${mod.num}` },
      ]} />
      <button type="button" onClick={props.onOpenPreSecurity} aria-label="Back to Pre Security modules"
        className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← Back to Pre Security
      </button>
      <div className="mt-4 text-center">
        <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
          Pre Security · Module {mod.num} of {PS_MODULES.length} · {modDone}/{lessons.length} done
        </p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{mod.title}</h2>
      </div>
      <div className="mx-auto mt-6 max-w-2xl">
        <ol className="grid gap-2">
          {lessons.map((lesson) => {
            const done = props.doneSet.has(lesson.id);
            const unlocked = isMasterOpen() || psUnlocked(lesson.id, props.doneSet);
            return (
              <li key={lesson.id}>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => props.onOpenLesson(lesson.id)}
                  aria-label={unlocked ? `Open lesson page ${lesson.title}` : `Locked lesson ${lesson.title}`}
                  className={`relative flex min-h-11 w-full items-center gap-3 rounded-2xl bg-[var(--surface)] px-4 py-3 text-left ring-1 ring-[var(--border)] ${
                    unlocked ? "" : "opacity-50"
                  }`}
                >
                  <span aria-hidden="true" className="grid h-10 w-10 shrink-0 rotate-45 place-items-center rounded-lg bg-[var(--surface-2)] ring-1 ring-[var(--accent)]">
                    <span className="-rotate-45 text-base">{done ? "✅" : unlocked ? lesson.glyph : "🔒"}</span>
                  </span>
                  <span>
                    <span className="block font-bold">{lesson.title}</span>
                    <span className="block text-sm text-[var(--dim)]">
                      {done ? "Complete — tap to revise" : unlocked ? lesson.desc : "Locked — finish the previous lesson first"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {interview && (
          <details className="mt-4 rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
            <summary className="cursor-pointer font-bold">🎤 {interview.q}</summary>
            <p className="mt-2 text-sm leading-6 text-[var(--dim)]">{interview.a}</p>
          </details>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {mod.num > 1 && (
            <button type="button" onClick={() => props.onOpenModule(mod.num - 1)}
              aria-label={`Previous module ${mod.num - 1}`}
              className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
              ← Module {mod.num - 1}
            </button>
          )}
          {mod.num < PS_MODULES.length && (
            <button type="button" onClick={() => props.onOpenModule(mod.num + 1)}
              aria-label={`Next module ${mod.num + 1}`}
              className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
              Module {mod.num + 1} →
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* One Pre Security lesson page — full content (own page). */
export function PreSecurityLessonPage(props: PsPageProps & { lessonId: string }) {
  const lesson = PS_LESSONS.find((l) => l.id === props.lessonId) ?? null;
  if (!lesson) {
    return (
      <section aria-label="Pre Security lesson not found" className="mt-6 text-center">
        <h2 className="text-xl font-bold">Lesson not found</h2>
        <button type="button" onClick={props.onOpenPreSecurity} aria-label="Back to Pre Security"
          className="mt-3 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]">
          ← Back to Pre Security
        </button>
      </section>
    );
  }
  if (!isMasterOpen() && !psUnlocked(lesson.id, props.doneSet)) {
    return (
      <section aria-label="Pre Security lesson locked" className="mx-auto mt-6 max-w-2xl text-center">
        <PageBreadcrumb trail={[
          { label: "Roadmap", onClick: props.onOpenRoadmap },
          { label: "Pre Security", onClick: props.onOpenPreSecurity },
          { label: `Module ${lesson.module}`, onClick: () => props.onOpenModule(lesson.module) },
          { label: lesson.title },
        ]} />
        <p className="mt-6 text-5xl" aria-hidden="true">🔒</p>
        <h2 className="mt-2 text-2xl font-bold">{lesson.title}</h2>
        <p className="mt-2 text-sm text-[var(--dim)]">
          This lesson is locked. Finish the previous lesson first — lessons unlock one by one.
        </p>
        <button type="button" onClick={() => props.onOpenModule(lesson.module)}
          aria-label="Back to module lessons"
          className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]">
          ← Back to Module {lesson.module} lessons
        </button>
      </section>
    );
  }
  return (
    <section aria-label={`Pre Security lesson page ${lesson.title}`}>
      <LessonView flagsDone={props.flagsDone}
        key={lesson.id}
        lesson={lesson}
        done={props.doneSet.has(lesson.id)}
        busy={props.busy}
        onBack={() => props.onOpenModule(lesson.module)}
        onOpenPreSecurity={props.onOpenPreSecurity}
        onOpenRoadmap={props.onOpenRoadmap}
        onComplete={async (id, answers) => {
          await props.onComplete(id, answers);
          props.onOpenModule(lesson.module);
        }}
      />
      <RelatedLessons lessonId={lesson.id} doneSet={props.doneSet} />
    </section>
  );
}
