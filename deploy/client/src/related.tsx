/* Related lessons binding UI (Amith: "if anything is similar bind it").
   Equivalent starter lessons are bound together: completing one counts
   as completing the others (server-side), XP once for the group.
   Related lessons are cross-links only. */
import { BOUND_GROUP_OF, boundEquivalents, relatedLessons, type CatalogLesson } from "./related-data";

function LessonLink(props: { lesson: CatalogLesson; done?: boolean; badge?: string }) {
  const l = props.lesson;
  return (
    <a href={l.path}
      aria-label={`Open related lesson: ${l.title} in ${l.courseLabel}`}
      className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-left ring-1 ring-transparent hover:ring-[var(--accent)]">
      <span className="min-w-0 text-sm">
        <strong>{props.done ? "✅ " : ""}{l.title}</strong>
        <span className="block text-xs font-semibold text-[var(--dim)]">{l.courseLabel} · {l.section}</span>
      </span>
      {props.badge && <span className="shrink-0 rounded-full bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-black">{props.badge}</span>}
    </a>
  );
}

export function RelatedLessons(props: { lessonId: string; doneSet?: Set<string> }) {
  const equivalents = boundEquivalents(props.lessonId);
  const related = relatedLessons(props.lessonId);
  const group = BOUND_GROUP_OF.get(props.lessonId);
  if (equivalents.length === 0 && related.length === 0) return null;
  const selfDone = props.doneSet?.has(props.lessonId);
  return (
    <section aria-label="Related lessons in other courses" className="related-lessons mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="font-bold">🔗 Similar lessons — bound together</h3>
      {equivalents.length > 0 && group && (
        <>
          <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
            <strong className="text-[var(--text)]">Also in other courses — same starter lesson.</strong>{" "}
            {selfDone
              ? "You already completed this one, so the bound lessons below also count as completed. No need to redo them, and XP is paid once for the group."
              : "Complete this lesson and the bound lessons below count as completed too — no redoing the same thing. XP is paid once for the group."}
          </p>
          <div className="mt-3 grid gap-2">
            {equivalents.map((l) => (
              <LessonLink key={l.id} lesson={l} done={props.doneSet?.has(l.id)} badge="Bound ✓" />
            ))}
          </div>
        </>
      )}
      {related.length > 0 && (
        <>
          <p className="mt-4 text-sm font-bold">Related lessons — same topic, different depth</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {related.map((l) => (
              <LessonLink key={l.id} lesson={l} done={props.doneSet?.has(l.id)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
