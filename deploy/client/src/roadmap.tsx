/* Cyber Security Learning Roadmap — original vertical path for Cyber Sec
   Academy (Amith, 2026-12-31, inspired by a roadmap screenshot he shared;
   all wording/design here is our own). Logged-in only: the logged-out
   page stays SOC Analyst + Bug Bounty + Login/Register. */

type CourseProgress = { lessonsDone: number; lessonsTotal: number };

function pctOf(p: CourseProgress): number {
  return Math.round((p.lessonsDone / Math.max(1, p.lessonsTotal)) * 100);
}

function Arrow() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center py-1 text-[var(--dim)]">
      <span className="block h-6 w-0.5 bg-[var(--border)]" />
      <span className="text-base leading-none">▼</span>
    </div>
  );
}

function StageCard(props: {
  glyph: string;
  title: string;
  desc: string;
  points: string[];
  tag: string;
  actionLabel: string;
  onAction: () => void;
  highlight?: boolean;
  module?: { title: string; nodes: { glyph: string; label: string; desc: string }[] };
}) {
  return (
    <article
      className={`mx-auto w-full max-w-xl rounded-3xl bg-[var(--surface)] p-5 text-center ring-1 ${
        props.highlight ? "ring-2 ring-[var(--accent)]" : "ring-[var(--border)]"
      }`}
    >
      <p className="text-4xl" aria-hidden="true">{props.glyph}</p>
      <p className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-3 py-1 font-mono text-xs font-bold tracking-wide text-[var(--dim)] uppercase">
        {props.tag}
      </p>
      <h3 className="mt-2 text-xl font-bold">{props.title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--dim)]">{props.desc}</p>
      <ul className="mx-auto mt-3 flex max-w-md flex-wrap justify-center gap-1.5">
        {props.points.map((p) => (
          <li key={p} className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold">
            {p}
          </li>
        ))}
      </ul>
      {props.module && (
        <div className="mx-auto mt-4 max-w-md rounded-2xl bg-[var(--surface-2)] p-4">
          <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
            Module · {props.module.title}
          </p>
          <ol className="mt-3 grid gap-2 text-left">
            {props.module.nodes.map((node, i) => (
              <li key={node.label} className="relative flex items-center gap-3 rounded-xl bg-[var(--surface)] px-3 py-2.5 ring-1 ring-[var(--border)]">
                {i < (props.module?.nodes.length ?? 0) - 1 && (
                  <span aria-hidden="true" className="absolute top-full left-7 h-2 border-l-2 border-dashed border-[var(--border)]" />
                )}
                <span aria-hidden="true" className="grid h-9 w-9 shrink-0 rotate-45 place-items-center rounded-lg bg-[var(--surface-2)] ring-1 ring-[var(--accent)]">
                  <span className="-rotate-45 text-base">{node.glyph}</span>
                </span>
                <span>
                  <span className="block text-sm font-bold">{node.label}</span>
                  <span className="block text-xs text-[var(--dim)]">{node.desc}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
      <button
        type="button"
        onClick={props.onAction}
        aria-label={props.actionLabel}
        className="mt-4 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--on-accent)]"
      >
        {props.actionLabel} →
      </button>
    </article>
  );
}

function CourseCard(props: {
  glyph: string;
  title: string;
  desc: string;
  progress: CourseProgress;
  extra: string;
  actionLabel: string;
  onAction: () => void;
  green?: boolean;
}) {
  const pct = pctOf(props.progress);
  return (
    <article
      className={`rounded-3xl bg-[var(--surface)] p-5 ring-2 ${props.green ? "ring-[var(--green)]" : "ring-[var(--accent)]"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-4xl" aria-hidden="true">{props.glyph}</p>
        <p
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full font-mono text-sm font-bold ring-2 ring-[var(--border)]"
          aria-label={`${props.title} ${pct} percent done`}
        >
          {pct}%
        </p>
      </div>
      <h3 className="mt-2 text-xl font-bold">{props.title}</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">{props.desc}</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className={`h-full rounded-full transition-all ${props.green ? "bg-[var(--green)]" : "bg-[var(--accent)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 font-mono text-xs text-[var(--dim)]">
        {props.progress.lessonsDone}/{props.progress.lessonsTotal} lessons done · {props.extra}
      </p>
      <button
        type="button"
        onClick={props.onAction}
        aria-label={props.actionLabel}
        className={`mt-4 min-h-11 w-full rounded-full py-2.5 font-semibold ${
          props.green ? "bg-[var(--green)] text-black" : "bg-[var(--accent)] text-[var(--on-accent)]"
        }`}
      >
        {props.progress.lessonsDone > 0 ? `Continue ${props.title} →` : `Start ${props.title} →`}
      </button>
    </article>
  );
}

const MAP_NODES = [
  { glyph: "💻", label: "Computer Basics" },
  { glyph: "🌐", label: "Pre Security" },
  { glyph: "🧱", label: "Foundations" },
  { glyph: "🛡️", label: "SOC Analyst" },
  { glyph: "⚔️", label: "Bug Bounty" },
  { glyph: "🏆", label: "Job Ready" },
];

export function CyberRoadmap(props: {
  soc: CourseProgress;
  bugBounty: CourseProgress & { labsDone: number; labsTotal: number };
  onOpenSoc: () => void;
  onOpenBugBounty: () => void;
  onOpenHackathon: () => void;
  onOpenCertificates: () => void;
  onResume: () => void;
}) {
  const totalDone = props.soc.lessonsDone + props.bugBounty.lessonsDone;
  const totalLessons = props.soc.lessonsTotal + props.bugBounty.lessonsTotal;
  const overallPct = Math.round((totalDone / Math.max(1, totalLessons)) * 100);
  const resumeLabel = props.soc.lessonsDone < props.soc.lessonsTotal
    ? "Resume learning — SOC Analyst"
    : props.bugBounty.lessonsDone < props.bugBounty.lessonsTotal
      ? "Resume learning — Bug Bounty"
      : "Resume learning — Hackathon";
  return (
    <section aria-label="Cyber Security Learning Roadmap" className="mt-6">
      <div className="text-center">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Cyber Sec Academy</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Cyber Security Learning Roadmap</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--dim)]">
          Start from computer basics. Learn step by step in simple English.
          Then choose your path — defend systems, or find bugs legally.
        </p>
      </div>

      {/* Certificate progress card + gamified node map (original design) */}
      <div className="mt-6 grid items-stretch gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
          <p className="text-4xl" aria-hidden="true">🎓</p>
          <h3 className="mt-2 text-lg font-bold">Certificate of Completion</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Finish lessons in SOC Analyst and Bug Bounty. Earn a certificate for every
            finished week, and the final certificate at the end.
          </p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div className="h-full rounded-full bg-[var(--green)] transition-all" style={{ width: `${overallPct}%` }} />
          </div>
          <p className="mt-1.5 font-mono text-xs text-[var(--dim)]">
            {overallPct}% complete · {totalDone}/{totalLessons} lessons
          </p>
          <button
            type="button"
            onClick={props.onResume}
            aria-label={resumeLabel}
            className="mt-4 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-bold text-black"
          >
            ▶ Resume learning
          </button>
          <p className="mt-1.5 text-center text-xs text-[var(--dim)]">{resumeLabel.replace("Resume learning — ", "Next: ")}</p>
        </article>

        <div className="relative overflow-hidden rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]" aria-label="Roadmap map">
          <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">Your learning map</p>
          <ol className="relative mt-4 grid grid-cols-3 gap-x-2 gap-y-6">
            {MAP_NODES.map((node, i) => (
              <li key={node.label} className={`relative flex flex-col items-center text-center ${i % 3 === 1 ? "translate-y-3" : ""}`}>
                {i < MAP_NODES.length - 1 && (
                  <span aria-hidden="true" className="absolute top-7 left-[calc(50%+2rem)] hidden w-[calc(100%-3rem)] border-t-2 border-dashed border-[var(--border)] sm:block" />
                )}
                <span
                  aria-hidden="true"
                  className="grid h-14 w-14 rotate-45 place-items-center rounded-2xl bg-[var(--surface-2)] ring-2 ring-[var(--accent)]"
                >
                  <span className="-rotate-45 text-2xl">{node.glyph}</span>
                </span>
                <span className="mt-2.5 text-xs font-bold">{node.label}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-center text-xs text-[var(--dim)]">
            Follow the path node by node. Each stage unlocks your next skill.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <StageCard
          glyph="💻"
          tag="Start here"
          title="Computer Science Basics"
          desc="First, understand the machine. How a computer, operating system and files work — in very simple words."
          points={["Computer parts", "Windows + Linux OS", "Files & folders", "How apps run"]}
          actionLabel="Start with the basics"
          onAction={props.onOpenSoc}
        />
        <Arrow />
        <StageCard
          glyph="🌐"
          tag="Step 2"
          title="Pre Security"
          desc="The base every security job needs. How networks, websites and Linux really work."
          points={["Networking", "IP, DNS, ports", "How the web works", "Linux basics"]}
          actionLabel="Learn Pre Security"
          onAction={props.onOpenSoc}
          module={{
            title: "Introduction to Cyber Security",
            nodes: [
              { glyph: "🛡️", label: "Defensive Security Intro", desc: "How defenders watch, detect and stop attacks." },
              { glyph: "⚔️", label: "Offensive Security Intro", desc: "How attackers think — learned legally, in labs only." },
              { glyph: "💼", label: "Careers in Cyber", desc: "SOC, bug bounty and other roles. Pick your direction." },
            ],
          }}
        />
        <Arrow />
        <StageCard
          glyph="🧱"
          tag="Step 3"
          title="Cyber Security Foundations"
          desc="Now think like security. What attackers do, what defenders watch, and the tools both sides use."
          points={["Threats & attacks", "CIA triad", "Logs & alerts", "Security tools intro"]}
          actionLabel="Build foundations"
          onAction={props.onOpenSoc}
          highlight
        />
        <Arrow />

        <p className="text-center font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
          Choose your path — or learn both
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <CourseCard
            glyph="🛡️"
            title="SOC Analyst"
            desc="Blue Team defence. Watch logs, catch attacks, respond fast. 99 lessons, 14 weeks, terminals, missions and hackathons."
            progress={props.soc}
            extra="14 weeks"
            actionLabel="Open SOC Analyst course"
            onAction={props.onOpenSoc}
          />
          <CourseCard
            glyph="🐞"
            title="Bug Bounty"
            desc="Legal, scope-only web security. 70 lessons with the Advanced Real-Time Track and simulator labs. Daily 45 minutes."
            progress={props.bugBounty}
            extra={`labs ${props.bugBounty.labsDone}/${props.bugBounty.labsTotal}`}
            actionLabel="Open Bug Bounty course"
            onAction={props.onOpenBugBounty}
            green
          />
        </div>

        <Arrow />
        <StageCard
          glyph="🏆"
          tag="Final step"
          title="Advanced + Job Ready"
          desc="Prove your skill. Timed hackathons, certificates for every finished week, and interview practice."
          points={["Hackathons", "Certificates", "Interview prep", "Real reports"]}
          actionLabel="Open Hackathon"
          onAction={props.onOpenHackathon}
        />
        <p className="mt-3 text-center">
          <button
            type="button"
            onClick={props.onOpenCertificates}
            aria-label="See my certificates"
            className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]"
          >
            🎓 See my certificates
          </button>
        </p>
      </div>
    </section>
  );
}
