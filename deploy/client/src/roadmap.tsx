/* Cyber Security Learning Roadmap — original vertical path for Cyber Sec
   Academy (Amith, 2026-12-31, inspired by a roadmap screenshot he shared;
   all wording/design here is our own). Logged-in only: the logged-out
   page stays SOC Analyst + Bug Bounty + Login/Register. */

import { PageBreadcrumb } from "./presecurity";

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
  wide?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <article
      className={`mx-auto w-full ${props.wide ? "max-w-3xl" : "max-w-xl"} rounded-3xl bg-[var(--surface)] p-5 text-center ring-1 ${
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
      {props.children}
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
  { glyph: "💻", label: "CS Basics" },
  { glyph: "🌐", label: "Pre Security" },
  { glyph: "🧱", label: "Foundations" },
  { glyph: "🎯", label: "Cyber Security 101" },
  { glyph: "💼", label: "Career Skills" },
  { glyph: "🏆", label: "Job Ready" },
];

const CAREER_COLUMNS = [
  {
    glyph: "🛡️", title: "Security Analyst", target: "soc" as const,
    cards: [
      { title: "SOC Level 1", desc: "Watch alerts, triage, escalate with proof." },
      { title: "SOC Level 2", desc: "Deep investigation, threat hunting, tuning rules." },
      { title: "Endpoint Investigations", desc: "Read device logs and process trees like a detective." },
      { title: "Defending Cloud", desc: "Guard cloud accounts, identities and storage." },
      { title: "Windows Incident Response", desc: "Event IDs, persistence hunts, containment." },
    ],
  },
  {
    glyph: "⚔️", title: "Penetration Tester", target: "bugbounty" as const,
    cards: [
      { title: "Junior Penetration Tester", desc: "Legal testing basics: scope, recon, reporting." },
      { title: "Web Application Pentesting", desc: "IDOR, XSS, SQLi, auth flaws — our Bug Bounty course." },
      { title: "Red Teaming", desc: "Full attack simulation against a defence team." },
    ],
  },
  {
    glyph: "🔧", title: "Security Engineer", target: null,
    cards: [
      { title: "DevSecOps", desc: "Build security into pipelines: scanning, secrets, safe deploys. Learn after SOC/Bug Bounty basics." },
      { title: "Defending AWS", desc: "IAM least privilege, logging, guardrails in the cloud. Next-step direction after foundations." },
    ],
  },
  {
    glyph: "🤖", title: "AI Security", target: null,
    cards: [
      { title: "AI Security", desc: "Protect AI apps: prompt injection, data leaks, model abuse. A growing direction to learn next." },
      { title: "Agentic AI Security", desc: "Guard AI agents that act with tools: permissions, approval, audit logs." },
    ],
  },
];

export function CyberRoadmap(props: {
  soc: CourseProgress;
  bugBounty: CourseProgress & { labsDone: number; labsTotal: number };
  onOpenSoc: () => void;
  onOpenBugBounty: () => void;
  onOpenHackathon: () => void;
  onOpenCertificates: () => void;
  onResume: () => void;
  preSecurityDone: Set<string>;
  onOpenPreSecurity: () => void;
  onOpenCareers: () => void;
  badgesEarned: number;
  badgesTotal: number;
  upNextLabel: string;
  onOpenBadges: () => void;
}) {
  const psDone = [...props.preSecurityDone].filter((id) => id.startsWith("ps-")).length;
  const totalDone = props.soc.lessonsDone + props.bugBounty.lessonsDone + psDone;
  const totalLessons = props.soc.lessonsTotal + props.bugBounty.lessonsTotal + 37;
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

        <div className="grid content-start gap-4">
          <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
            <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">Next Achievement</p>
            <div className="mt-2 flex items-center gap-3">
              <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-2xl ring-2 ring-[var(--amber)]">🏅</span>
              <div>
                <p className="font-bold">{props.badgesEarned}/{props.badgesTotal} badges earned</p>
                <p className="text-sm text-[var(--dim)]">Complete Network Fundamentals in Pre Security to earn its badge — then finish your next week and pass its Knowledge Check for more.</p>
              </div>
            </div>
            <button type="button" onClick={props.onOpenBadges} aria-label="See all badges"
              className="mt-3 min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
              See all badges →
            </button>
          </article>
          <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
            <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">Up Next</p>
            <p className="mt-2 font-bold">{props.upNextLabel}</p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${overallPct}%` }} />
            </div>
            <p className="mt-1.5 font-mono text-xs text-[var(--dim)]">{overallPct}% of your full path done</p>
            <button type="button" onClick={props.onResume} aria-label="Continue with up next lesson"
              className="mt-3 min-h-11 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
              Continue →
            </button>
          </article>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)] md:col-span-2" aria-label="Roadmap map">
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
          tag="Step 2 · Path"
          title="Pre Security"
          desc="Full course: 7 modules, 37 advanced lessons in simple English. Tap a lesson, do the hands-on, pass the quick check."
          points={["37 lessons", "7 modules", "Hands-on steps", "Interview questions"]}
          actionLabel="Open Pre Security page"
          onAction={props.onOpenPreSecurity}
          wide
        >
          <p className="mx-auto mt-3 max-w-md font-mono text-xs text-[var(--dim)]">
            Pre Security progress: {psDone}/37 lessons · {Math.round((psDone / 37) * 100)}%
          </p>
        </StageCard>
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
        <StageCard
          glyph="🎯"
          tag="Step 4 · Path"
          title="Cyber Security 101"
          desc="Core security skills in one path: networking defence, Windows and Linux logs, SIEM thinking, phishing analysis and incident steps."
          points={["SIEM basics", "Phishing analysis", "Incident response", "MITRE thinking"]}
          actionLabel="Start Cyber Security 101 in SOC Analyst"
          onAction={props.onOpenSoc}
        />
        <Arrow />

        <p className="text-center font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
          Step 5 · Cyber Security Career Skills — choose your direction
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

        <p className="mt-4 text-center">
          <button
            type="button"
            onClick={props.onOpenCareers}
            aria-label="Open Career Skills page"
            className="min-h-11 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]"
          >
            💼 Open Career Skills page →
          </button>
        </p>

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

/* Career Skills page — 4 career columns (own page). */
export function CareerSkillsPage(props: {
  onOpenSoc: () => void;
  onOpenBugBounty: () => void;
  onOpenRoadmap: () => void;
}) {
  return (
    <section aria-label="Career Skills page" className="mt-2">
      <PageBreadcrumb trail={[
        { label: "Roadmap", onClick: props.onOpenRoadmap },
        { label: "Career Skills" },
      ]} />
      <div className="text-center">
        <p className="text-4xl" aria-hidden="true">💼</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Cyber Security Career Skills</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--dim)]">
          Four career directions. Security Analyst and Penetration Tester open our courses.
          Security Engineer and AI Security show skills to learn next.
        </p>
      </div>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Cyber Security Career Skills">
        {CAREER_COLUMNS.map((col) => (
          <section key={col.title} className="rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
            <p className="text-3xl" aria-hidden="true">{col.glyph}</p>
            <h3 className="mt-1 text-lg font-bold">{col.title}</h3>
            <div className="mt-3 grid gap-2">
              {col.cards.map((card) =>
                col.target ? (
                  <button
                    key={card.title}
                    type="button"
                    onClick={col.target === "soc" ? props.onOpenSoc : props.onOpenBugBounty}
                    aria-label={`${card.title} — open ${col.target === "soc" ? "SOC Analyst" : "Bug Bounty"} course`}
                    className="min-h-11 rounded-2xl bg-[var(--surface-2)] p-3 text-left ring-1 ring-[var(--border)]"
                  >
                    <span className="block text-sm font-bold">{card.title} →</span>
                    <span className="mt-0.5 block text-xs leading-5 text-[var(--dim)]">{card.desc}</span>
                  </button>
                ) : (
                  <article key={card.title} className="rounded-2xl bg-[var(--surface-2)] p-3 ring-1 ring-[var(--border)]">
                    <span className="block text-sm font-bold">{card.title}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-[var(--dim)]">{card.desc}</span>
                  </article>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
