/* Cyber Security Learning Roadmap — original vertical path for Cyber Sec
   Academy (Amith, 2026-12-31, inspired by a roadmap screenshot he shared;
   all wording/design here is our own). Logged-in only: the logged-out
   page stays SOC Analyst + Bug Bounty + Login/Register. */

import { PageBreadcrumb } from "./presecurity";
import { isMasterOpen, MASTER_OPEN_NOTE } from "./master-open";
import { DifficultyLegend, DifficultySignal } from "./difficulty";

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
      className={`path-card flex h-full flex-col rounded-3xl bg-[var(--surface)] p-5 ring-2 ${props.green ? "ring-[var(--red)]" : "ring-[var(--accent)]"}`}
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
      <p className="mt-1 min-h-15 text-sm text-[var(--dim)]">{props.desc}</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className={`h-full rounded-full transition-all ${props.green ? "bg-[var(--red)]" : "bg-[var(--accent)]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 mb-4 font-mono text-xs text-[var(--dim)]">
        {props.progress.lessonsDone}/{props.progress.lessonsTotal} lessons done · {props.extra}
      </p>
      <button
        type="button"
        onClick={props.onAction}
        aria-label={props.actionLabel}
        className={`path-card-cta mt-auto min-h-11 w-full rounded-full py-2.5 font-semibold ${
          props.green ? "bg-[var(--green)] text-black" : "bg-[var(--accent)] text-[var(--on-accent)]"
        }`}
      >
        {props.progress.lessonsDone > 0 ? `Continue ${props.title} →` : `Start ${props.title} →`}
      </button>
    </article>
  );
}

const MAP_NODES: { glyph: string; label: string; target: "cs-basics" | "presecurity" | "foundations" | "cyber-101" | "careers" | "soc" }[] = [
  { glyph: "💻", label: "CS Basics", target: "cs-basics" },
  { glyph: "🌐", label: "Pre Security", target: "presecurity" },
  { glyph: "🧱", label: "Foundations", target: "foundations" },
  { glyph: "🎯", label: "Cyber Security 101", target: "cyber-101" },
  { glyph: "💼", label: "Career Skills", target: "careers" },
  { glyph: "🏆", label: "Job Ready", target: "soc" },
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
    glyph: "🔧", title: "Security Engineer", target: "security-engineer" as const,
    cards: [
      { title: "DevSecOps", desc: "Build security into pipelines: scanning, secrets, safe deploys. Learn after SOC/Bug Bounty basics." },
      { title: "Defending AWS", desc: "IAM least privilege, logging, guardrails in the cloud. Next-step direction after foundations." },
    ],
  },
  {
    glyph: "🤖", title: "AI Security", target: "ai-security" as const,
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
  onOpenStage: (stageId: StageId) => void;
  badgesEarned: number;
  badgesTotal: number;
  upNextLabel: string;
  onOpenBadges: () => void;
  onOpenMap?: () => void;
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
        {props.onOpenMap && (
          <button type="button" onClick={props.onOpenMap}
            aria-label="Open the Learning Map: complete this module, it links to so and so"
            className="mt-3 min-h-11 rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]">
            🧭 Learning Map — complete this → unlocks so and so
          </button>
        )}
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

        <div className="roadmap-bubbles relative rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)] md:col-span-2" aria-label="Roadmap map">
          <p className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">🫧 Your learning map</p>
          <div className="mt-2"><DifficultyLegend /></div>
          <ol className="relative mt-6 grid grid-cols-2 gap-x-2 gap-y-8 sm:grid-cols-3">
            {/* winding connecting path behind the bubbles */}
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block" viewBox="0 0 600 220" preserveAspectRatio="none">
              <path d="M100 55 C 220 5, 300 105, 400 55 S 540 80, 520 150 C 500 215, 260 190, 160 165" fill="none" stroke="var(--border)" strokeWidth="3" strokeDasharray="8 8" strokeLinecap="round" />
            </svg>
            {MAP_NODES.map((node, i) => {
              const colors = ["#34D399", "#38BDF8", "#FB923C", "#F472B6", "#A78BFA", "#FACC15"]; // CS green, PreSec blue, Foundations orange, CS101 pink, Career purple, JobReady yellow
              const color = colors[i % 6]!;
              const pct = node.target === "presecurity" ? Math.round((psDone / 37) * 100)
                : node.target === "soc" ? Math.round((props.soc.lessonsDone / Math.max(1, props.soc.lessonsTotal)) * 100)
                : null;
              const state = i === 0 || (node.target === "presecurity" && psDone >= 37) ? "completed"
                : isMasterOpen() || i <= 2 ? "current" : "locked";
              const difficulty = i <= 1 ? "Beginner" : i <= 3 ? "Intermediate" : "Advanced";
              return (
              <li key={node.label} className={`relative flex flex-col items-center text-center ${i % 3 === 1 ? "sm:translate-y-5" : ""} ${i % 2 === 1 ? "translate-y-3 sm:translate-y-5" : ""}`}>
                <button
                  type="button"
                  aria-label={`Open ${node.label} page. ${state}. Difficulty ${difficulty}.${pct !== null ? ` ${pct} percent done.` : ""}`}
                  onClick={() => node.target === "presecurity" ? props.onOpenPreSecurity()
                    : node.target === "careers" ? props.onOpenCareers()
                    : node.target === "soc" ? props.onOpenSoc()
                    : props.onOpenStage(node.target)}
                  className="map-bubble flex min-h-11 flex-col items-center rounded-full"
                  style={{ ["--bubble-glow" as string]: `${color}88` }}
                >
                  <span className="bubble-tooltip" aria-hidden="true">{node.label} — tap to open</span>
                  <span
                    aria-hidden="true"
                    data-node-state={state}
                    style={{ ["--bubble-color" as string]: color, ["--bubble-glow" as string]: `${color}99` }}
                    className={`glass-bubble relative grid place-items-center rounded-full h-24 w-24 shrink-0 ${
                      state === "locked" ? "opacity-60" : ""
                    } ${state === "current" ? "glow-current" : ""}`}
                  >
                    <span className="text-3xl">{node.glyph}</span>
                    <span className="absolute -top-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-[var(--surface)] text-sm ring-2" style={{ ["--tw-ring-color" as string]: color }}>
                      {state === "completed" ? "✅" : state === "current" ? "▶️" : "🔒"}
                    </span>
                    {pct !== null && (
                      <span className="absolute -bottom-2 rounded-full bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-bold ring-1 ring-[var(--border)]">{pct}%</span>
                    )}
                  </span>
                  <span className="mt-3.5 inline-flex min-h-10 items-start justify-center gap-1.5 text-center text-sm font-bold">
                    <DifficultySignal label={difficulty} />{node.label} →
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--dim)]">{difficulty} · {state}</span>
                </button>
              </li>
              );
            })}
          </ol>
          <p className="mt-7 text-center text-xs text-[var(--dim)]">
            {isMasterOpen() ? MASTER_OPEN_NOTE : "Follow the bubbles node by node. Each stage unlocks your next skill."}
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
          actionLabel="Open Computer Science Basics page"
          onAction={() => props.onOpenStage("cs-basics")}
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
          actionLabel="Open Cyber Security Foundations page"
          onAction={() => props.onOpenStage("foundations")}
          highlight
        />
        <Arrow />
        <StageCard
          glyph="🎯"
          tag="Step 4 · Path"
          title="Cyber Security 101"
          desc="Core security skills in one path: networking defence, Windows and Linux logs, SIEM thinking, phishing analysis and incident steps."
          points={["SIEM basics", "Phishing analysis", "Incident response", "MITRE thinking"]}
          actionLabel="Open Cyber Security 101 page"
          onAction={() => props.onOpenStage("cyber-101")}
        />
        <Arrow />

        <p className="text-center font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
          Step 5 · Cyber Security Career Skills — choose your direction
        </p>
        <div className="mt-3 grid items-stretch gap-4 sm:grid-cols-2">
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
  onOpenStage: (stageId: StageId) => void;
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
              {col.cards.map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={col.target === "soc" ? props.onOpenSoc
                    : col.target === "bugbounty" ? props.onOpenBugBounty
                    : () => props.onOpenStage(col.target)}
                  aria-label={`${card.title} — open ${col.title} content page`}
                  className="min-h-11 rounded-2xl bg-[var(--surface-2)] p-3 text-left ring-1 ring-[var(--border)]"
                >
                  <span className="block text-sm font-bold">{card.title} →</span>
                  <span className="mt-0.5 block text-xs leading-5 text-[var(--dim)]">{card.desc}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

/* Informational stage pages — every roadmap card opens real content
   (Amith, 2026-12-31: "same like that make for everything").
   Original simple-English advanced overview + links into courses. */
export type StageId = "cs-basics" | "foundations" | "cyber-101" | "security-engineer" | "ai-security";

export const STAGE_PAGES: Record<StageId, {
  glyph: string; title: string; intro: string;
  sections: { title: string; points: string[] }[];
  nextLabel: string; nextTarget: "soc" | "bugbounty" | "presecurity";
}> = {
  "cs-basics": {
    glyph: "💻", title: "Computer Science Basics",
    intro: "Before security, understand the machine. A SOC analyst who knows how computers, operating systems and networks really work can spot what does not belong.",
    sections: [
      { title: "Inside a computer", points: ["CPU does the thinking, RAM is short-term memory, disk is long-term storage.", "When RAM is full, the computer slows down — malware often shows here first.", "Firmware (BIOS/UEFI) starts the machine before the operating system loads."] },
      { title: "Operating systems", points: ["Windows and Linux manage users, files, processes and permissions.", "Every running program is a process with a parent — strange parent-child pairs are a red flag.", "Logs are the OS diary: logins, errors, new services, new users."] },
      { title: "How apps run", points: ["Client asks, server answers — browsers, APIs and databases follow this pattern.", "Ports are doors: 443 web, 53 DNS, 3389 remote desktop.", "Virtual machines and containers let you practise safely without breaking your laptop."] },
    ],
    nextLabel: "Start Pre Security lessons", nextTarget: "presecurity",
  },
  "foundations": {
    glyph: "🧱", title: "Cyber Security Foundations",
    intro: "Think like both sides. Attackers look for one weak door; defenders must watch every door and prove what happened with logs.",
    sections: [
      { title: "CIA triad", points: ["Confidentiality: only the right people see the data.", "Integrity: data is not changed secretly.", "Availability: systems stay up when users need them. Ransomware attacks availability first."] },
      { title: "Common attacks", points: ["Phishing tricks people, malware infects machines, brute force guesses passwords.", "Humans and systems are both attack vectors — patch both with training and updates.", "Attackers move in steps: entry, persistence, privilege, lateral movement, impact."] },
      { title: "Defender tools", points: ["SIEM collects logs, EDR watches endpoints, firewall controls traffic.", "Alerts are not proof — triage means checking evidence before escalating.", "MITRE ATT&CK gives every attacker technique a name and ID."] },
    ],
    nextLabel: "Open SOC Analyst course", nextTarget: "soc",
  },
  "cyber-101": {
    glyph: "🎯", title: "Cyber Security 101",
    intro: "Core skills in one path: read logs, search a SIEM, analyse phishing, and follow incident steps without panic.",
    sections: [
      { title: "SIEM thinking", points: ["Start with the alert, then pivot: user, host, IP, hash, time window.", "Splunk SPL and Sentinel KQL both filter, count and join events.", "A good query answers one question: who, what, where, when, how many."] },
      { title: "Phishing analysis", points: ["Check sender domain, reply-to, links, attachments and SPF/DKIM/DMARC.", "Never open attachments on your main machine — use a safe lab or sandbox report.", "Verdict needs evidence: headers, URL reputation, hash results."] },
      { title: "Incident steps", points: ["Prepare, detect, analyse, contain, eradicate, recover, learn.", "Contain first when damage is spreading — isolate the host, disable the account.", "Write the timeline as you go; memory fades, notes do not."] },
    ],
    nextLabel: "Open SOC Analyst course", nextTarget: "soc",
  },
  "security-engineer": {
    glyph: "🔧", title: "Security Engineer",
    intro: "Engineers build the defences analysts use. Learn this direction after SOC or Bug Bounty basics: secure pipelines, cloud guardrails and automation.",
    sections: [
      { title: "DevSecOps", points: ["Scan code and dependencies in the pipeline before release.", "Secrets never live in code — use a vault and rotate keys.", "Safe deploys: staging, approvals, rollback plan, audit logs."] },
      { title: "Defending AWS", points: ["IAM least privilege: give only the permission the job needs.", "Turn on CloudTrail logging everywhere; alert on root use and policy changes.", "Guardrails: block public storage, enforce MFA, encrypt by default."] },
      { title: "Automation", points: ["SOAR playbooks handle repeat steps: enrich, ticket, isolate, notify.", "Detection as code: version rules, test them, tune false positives.", "Measure: alert quality, time to detect, time to respond."] },
    ],
    nextLabel: "Open SOC Analyst course", nextTarget: "soc",
  },
  "ai-security": {
    glyph: "🤖", title: "AI Security",
    intro: "AI apps are new attack surface. Protect prompts, data and agents the same way you protect any system: least privilege, logging and approval for risky actions.",
    sections: [
      { title: "Prompt injection", points: ["Attackers hide instructions in web pages, files or user text to hijack the AI.", "Treat AI output as untrusted until checked — especially links, code and commands.", "Separate system instructions from user data; never paste secrets into prompts."] },
      { title: "Data leaks", points: ["AI tools can memorise or repeat sensitive data if connected carelessly.", "Classify data before connecting it; redact personal and secret values.", "Log AI requests and answers for investigation, like any other system."] },
      { title: "Agentic AI security", points: ["Agents that act with tools need permission limits and human approval for risky steps.", "Give agents their own identity, small scope, and full audit logs.", "Test agents with fake attacks in a lab before trusting them in production."] },
    ],
    nextLabel: "Open Bug Bounty course", nextTarget: "bugbounty",
  },
};

export function StagePage(props: {
  stageId: StageId;
  onOpenRoadmap: () => void;
  onOpenSoc: () => void;
  onOpenBugBounty: () => void;
  onOpenPreSecurity: () => void;
}) {
  const stage = STAGE_PAGES[props.stageId];
  const next = stage.nextTarget === "soc" ? props.onOpenSoc
    : stage.nextTarget === "bugbounty" ? props.onOpenBugBounty
    : props.onOpenPreSecurity;
  return (
    <section aria-label={`${stage.title} page`} className="mt-2">
      <PageBreadcrumb trail={[
        { label: "Roadmap", onClick: props.onOpenRoadmap },
        { label: stage.title },
      ]} />
      <button type="button" onClick={props.onOpenRoadmap} aria-label="Back to Roadmap"
        className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]">
        ← Back to Roadmap
      </button>
      <div className="mt-4 text-center">
        <p className="text-5xl" aria-hidden="true">{stage.glyph}</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{stage.title}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--dim)]">{stage.intro}</p>
      </div>
      <div className="mx-auto mt-6 grid max-w-2xl gap-3">
        {stage.sections.map((section) => (
          <article key={section.title} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
            <h3 className="text-lg font-bold">{section.title}</h3>
            <ul className="mt-2 grid gap-2">
              {section.points.map((point) => (
                <li key={point} className="rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm leading-6">{point}</li>
              ))}
            </ul>
          </article>
        ))}
        <button type="button" onClick={next} aria-label={stage.nextLabel}
          className="min-h-11 rounded-full bg-[var(--green)] py-3 font-bold text-black">
          ▶ {stage.nextLabel} →
        </button>
      </div>
    </section>
  );
}
