import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";
import { FIELDS } from "./fields";
import {
  ALL_TOPICS,
  INTERVIEW_PRIORITY,
  PILLARS,
  RESOURCES,
  WEEKS,
  topicLevel,
  type Level,
  type Topic,
  type Week,
} from "./curriculum";
import { ANSWERS, EXAMPLES, LESSONS } from "./lessons";
import { ADVANCED } from "./advanced";
import {
  SIMPLE,
  SIMPLE_QUESTIONS,
  glossaryFor,
  hintFrom,
  simpleAnswer,
  simpleMeaning,
  stuckHelp,
  type SimpleGuide,
} from "./simple";
import { Confetti, LessonDiagram, PracticeTab, ProgressRing, WeekBanner } from "./interactive";
import { TerminalsTab, terminalForTopic, type TerminalKind } from "./terminals";
import { BadgePopup, BadgeStrip, BadgesTab, computeBadges } from "./badges";
import {
  BossQuiz,
  BossStatusCard,
  DailyQuestCard,
  LevelUpPopup,
  UnlockPopup,
  XpBar,
  XpFloaters,
  istDateKeyOfIso,
  istTodayKey,
  questForDate,
  questProgress,
  xpState,
  type XpFloat,
  type XpLevel,
} from "./game";
import { BOSS_NAMES } from "./boss";
import { AuthPage, ProfileTab, loadToken, saveToken, type AuthUser } from "./auth";
import { AvatarBadge, AvatarPicker, CertificatesTab, DailyChallenge, DailyChallengeTab, LeaderboardTab, VerifyCertificate } from "./rewards";
import { BrandLockup } from "./logo";
import { MasterBadge } from "./master-badge";
import { isMasterOpen, setMasterOpen } from "./master-open";
import { MissionHomeCard, MissionsTab } from "./missions";
import { HackathonTab } from "./hackathon";
import { AiTutor } from "./tutor";
import { BranchesHome, BugBountyTab } from "./bugbounty";
import { CyberRoadmap, StagePage, type StageId } from "./roadmap";
import { LearningMapPage } from "./learning-map";
import { CAREER_PATHS } from "./career-data";
import { CareerPathPage, CareersPage, Cs101Page, FlagForLesson, PublicProfilePage, RoomHeader, ShareProfileCard, SocSimulatorPage } from "./top5";
import { BurpSimulatorPage, WiresharkSimulatorPage } from "./simulators";
import { PageBreadcrumb, PreSecurityLessonPage, PreSecurityModulePage, PreSecurityPage } from "./presecurity";
import { BB_BADGES, BB_WEEK_OFFSET, bbEarnedBadgeIds } from "./bugbounty-data";
import { AdvancedLevelPage } from "./advanced-level";
import { RelatedLessons } from "./related";
import { DifficultySignal } from "./difficulty";
import { searchCatalog } from "./related-data";
import { ADV_MODULE_BADGES } from "./advanced-level-data";
import { JR_PENTESTER_BADGE } from "./jr-pentester-data";
import { LessonVideos, VideosHomeCard, VideosTab } from "./videos";
import heroSoc from "./assets/hero-soc.webp";
import networkingImg from "./assets/networking.webp";
import huntingImg from "./assets/hunting.webp";
import {
  KIND_LABEL,
  estimatedFinish,
  pacePlan,
  paceSplitText,
  type StudyPace,
  currentStreak,
  currentWeek,
  fmtHours,
  fmtMinutes,
  last7Days,
  minutesOn,
  todayKey,
  type Kind,
} from "./study";



type State = ApiResponse<typeof api, "getState">;
type Tab = "map" | "advanced" | "branches" | "bugbounty" | "course" | "practice" | "terminal" | "today" | "roadmap" | "presecurity" | "careers" | "careerpath" | "cs101" | "simulator" | "burp" | "wireshark" | "learner" | "stage" | "core" | "history" | "badges" | "profile" | "certificates" | "leaderboard" | "challenge" | "verify" | "missions" | "hackathon" | "videos";

const NAV: { key: Tab; label: string; desc: string; glyph: string }[] = [
  { key: "branches", label: "Home", desc: "Choose SOC Analyst or Bug Bounty", glyph: "🏠" },
  { key: "course", label: "SOC Analyst", desc: "All 99 lessons, week by week", glyph: "🛡️" },
  { key: "bugbounty", label: "Bug Bounty", desc: "70 lessons (40 core + 30 advanced), labs, certificates", glyph: "🐞" },
  { key: "today", label: "Today", desc: "Your daily study plan and timer", glyph: "🗓️" },
  { key: "roadmap", label: "Roadmap", desc: "Cyber Security Learning Roadmap — basics to job ready", glyph: "🗺️" },
  { key: "map", label: "Learning Map", desc: "Complete this module → it unlocks and binds to so and so", glyph: "🧭" },
  { key: "presecurity", label: "Pre Security", desc: "7 modules, 37 advanced lessons in simple English", glyph: "🌐" },
  { key: "careers", label: "Career Skills", desc: "20 free career paths — Analyst, Pentester, Engineer, AI Security", glyph: "💼" },
  { key: "cs101", label: "Cyber Security 101", desc: "14 modules, 56 starter lessons, advanced in simple English", glyph: "🧭" },
  { key: "simulator", label: "SOC Simulator", desc: "Timed alert triage shift with score report", glyph: "🛡️" },
  { key: "burp", label: "Burp Simulator", desc: "Intercept, edit and resend fake requests — no install", glyph: "🕷️" },
  { key: "wireshark", label: "Wireshark Simulator", desc: "Filter fake packets, find plaintext login and scans", glyph: "🦈" },
  { key: "advanced", label: "Advanced", desc: "Advanced SOC + Bug Bounty tracks — SOC Modules 1-2: SIEM + Detection rules", glyph: "🚀" },
  { key: "practice", label: "Practice", desc: "Games, quiz and flashcards", glyph: "🎮" },
  { key: "terminal", label: "Terminal", desc: "Linux, Windows and SIEM practice", glyph: "💻" },
  { key: "missions", label: "Missions", desc: "SOC Mission game — stop real attacks", glyph: "🚨" },
  { key: "hackathon", label: "Hackathon", desc: "Weekly timed challenge + leaderboard", glyph: "🏁" },
  { key: "videos", label: "Videos", desc: "Free YouTube references for every week", glyph: "🎬" },
  { key: "badges", label: "Badges", desc: "Medals, XP levels and boss victories", glyph: "🏅" },
  { key: "certificates", label: "Certificates", desc: "Your weekly and final certificates", glyph: "🎓" },
  { key: "verify", label: "Verify Certificate", desc: "Check a certificate ID is real", glyph: "✅" },
  { key: "leaderboard", label: "Leaderboard", desc: "Top learners by XP", glyph: "🏆" },
  { key: "challenge", label: "Daily", desc: "5 questions every day, keep your streak", glyph: "⚡" },
  { key: "core", label: "Core", desc: "Key topics and free resources", glyph: "🎯" },
  { key: "history", label: "History", desc: "Your study record and notes", glyph: "📈" },
];


/* Separate pages with clean URLs (Amith, 2026-12-31: "# remove maadi,
   clean URL maadi"). Old hash links (#/map) are converted on load. */
const TAB_PATH: Record<Tab, string> = {
  branches: "/", course: "/soc-analyst", bugbounty: "/bug-bounty",
  roadmap: "/roadmap", map: "/map", presecurity: "/pre-security", careers: "/career-skills", careerpath: "/careers", cs101: "/cyber-security-101", simulator: "/soc-simulator", burp: "/practice/burp-simulator", wireshark: "/practice/wireshark-simulator", advanced: "/advanced", learner: "/learner", stage: "/stage",
  today: "/today", practice: "/practice", terminal: "/terminal",
  missions: "/missions", hackathon: "/hackathon", videos: "/videos",
  badges: "/badges", certificates: "/certificates", verify: "/verify",
  leaderboard: "/leaderboard", challenge: "/daily", core: "/core",
  history: "/history", profile: "/profile",
};
type Route = { tab: Tab; psModule: number | null; psLessonId: string | null; stageId?: StageId | null; careerPathId?: string | null; shareId?: string | null; lessonId?: string | null };
function parseRoute(path: string): Route | null {
  const clean = path.replace(/^#/, "").replace(/^\/+/, "").replace(/\/$/, "").split("?")[0] ?? "";
  if (!clean || clean === "branches") return { tab: "branches", psModule: null, psLessonId: null };
  const parts = clean.split("/");
  if (parts[0] === "pre-security") {
    if (parts[1] === "module" && parts[2]) {
      const n = Number(parts[2]);
      return Number.isInteger(n) && n >= 1 && n <= 7
        ? { tab: "presecurity", psModule: n, psLessonId: null } : null;
    }
    if (parts[1] === "lesson" && parts[2]) {
      return { tab: "presecurity", psModule: null, psLessonId: parts[2] };
    }
    return { tab: "presecurity", psModule: null, psLessonId: null };
  }
  if ((parts[0] === "careers" || parts[0] === "career-skills") && parts[1]) {
    return { tab: "careerpath", psModule: null, psLessonId: null, careerPathId: parts[1],
      lessonId: parts[2] === "lesson" && parts[3] ? parts[3] : null };
  }
  /* Lesson deep links (related-lesson binding): click opens content. */
  const lessonTabs: Record<string, Tab> = {
    "soc-analyst": "course", "bug-bounty": "bugbounty",
    "cyber-security-101": "cs101", "advanced": "advanced",
  };
  if (parts[1] === "lesson" && parts[2] && lessonTabs[parts[0] ?? ""]) {
    return { tab: lessonTabs[parts[0] ?? ""]!, psModule: null, psLessonId: null, lessonId: parts[2] };
  }
  if (parts[0] === "learner" && parts[1]) {
    return { tab: "learner", psModule: null, psLessonId: null, shareId: parts[1] };
  }
  if (parts[0] === "stage" && parts[1]) {
    const ids = ["cs-basics", "foundations", "cyber-101", "security-engineer", "ai-security"];
    return ids.includes(parts[1])
      ? { tab: "stage", psModule: null, psLessonId: null, stageId: parts[1] as StageId } : null;
  }
  const entry = (Object.entries(TAB_PATH) as [Tab, string][])
    .find(([, h]) => h === `/${clean}`);
  return entry ? { tab: entry[0], psModule: null, psLessonId: null } : null;
}
function routePath(route: Route): string {
  if (route.tab === "presecurity" && route.psLessonId) return `/pre-security/lesson/${route.psLessonId}`;
  if (route.tab === "presecurity" && route.psModule) return `/pre-security/module/${route.psModule}`;
  if (route.tab === "stage" && route.stageId) return `/stage/${route.stageId}`;
  if (route.tab === "careerpath" && route.careerPathId) {
    return route.lessonId ? `/careers/${route.careerPathId}/lesson/${route.lessonId}` : `/careers/${route.careerPathId}`;
  }
  if (route.lessonId) {
    const base: Partial<Record<Tab, string>> = { course: "soc-analyst", bugbounty: "bug-bounty", cs101: "cyber-security-101", advanced: "advanced" };
    if (base[route.tab]) return `/${base[route.tab]}/lesson/${route.lessonId}`;
  }
  if (route.tab === "learner" && route.shareId) return `/learner/${route.shareId}`;
  return TAB_PATH[route.tab];
}

const KINDS: Kind[] = ["learn", "lab", "revise"];
const KIND_COLOR: Record<Kind, string> = {
  learn: "var(--accent)",
  lab: "var(--green)",
  revise: "var(--amber)",
};

/* Sequential module locking + boss gate: Week 1 is open; each later week
   unlocks only when every lesson in the previous week is complete AND that
   week's Knowledge Check — Boss Quiz is passed (80%, 16/20). Derived from saved progress — a week
   the learner already started before locking/boss existed stays open for
   revision (no progress is hidden). */
function weekDoneCount(w: Week, doneSet: Set<string>): number {
  return w.topics.filter((t) => doneSet.has(t.id)).length;
}
function isWeekComplete(w: Week, doneSet: Set<string>): boolean {
  return w.topics.every((t) => doneSet.has(t.id));
}
function isModuleComplete(w: Week, doneSet: Set<string>, bossPassed: Set<number>): boolean {
  return isWeekComplete(w, doneSet) && bossPassed.has(w.week);
}
function isWeekUnlocked(w: Week, doneSet: Set<string>, bossPassed: Set<number>): boolean {
  if (isMasterOpen()) return true; // Master ID: no course locks
  const idx = WEEKS.findIndex((x) => x.week === w.week);
  if (idx <= 0) return true;
  const prev = WEEKS[idx - 1];
  if (prev && isModuleComplete(prev, doneSet, bossPassed)) return true;
  return weekDoneCount(w, doneSet) > 0;
}
function weekOfTopic(topicId: string): Week | undefined {
  return WEEKS.find((w) => w.topics.some((t) => t.id === topicId));
}
function isTopicUnlocked(topicId: string, doneSet: Set<string>, bossPassed: Set<number>): boolean {
  const w = weekOfTopic(topicId);
  return !w || isWeekUnlocked(w, doneSet, bossPassed);
}
/** The current module: first week whose lessons + boss are not both done. */
function frontierWeek(doneSet: Set<string>, bossPassed: Set<number>): Week | undefined {
  return WEEKS.find((w) => !isModuleComplete(w, doneSet, bossPassed));
}
function lockedMessage(w: Week, doneSet?: Set<string>, bossPassed?: Set<number>): string {
  const prev = WEEKS.find((x) => x.week === w.week - 1);
  if (prev && doneSet && bossPassed && isWeekComplete(prev, doneSet) && !bossPassed.has(prev.week)) {
    const boss = BOSS_NAMES[prev.week];
    return `⚔️ Week ${w.week} is locked. All Week ${prev.week} lessons are done — now defeat the Week ${prev.week} boss${boss ? ` (${boss.name})` : ""} with 80% (16/20) or more to unlock Week ${w.week} and earn the module badge.`;
  }
  return `🔒 Week ${w.week} is locked. Complete all lessons in Week ${w.week - 1} and defeat the Week ${w.week - 1} Knowledge Check — Boss Quiz (need 80%, 16/20) — then Week ${w.week} will unlock automatically.`;
}
function unlockRequirement(w: Week, doneSet: Set<string>, bossPassed: Set<number>): string {
  const prev = WEEKS.find((x) => x.week === w.week - 1);
  if (prev && isWeekComplete(prev, doneSet) && !bossPassed.has(prev.week)) {
    return `Beat the Week ${prev.week} boss to unlock`;
  }
  return `Complete Week ${w.week - 1} + beat its boss to unlock`;
}

function LockIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      <circle cx="12" cy="16" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Greyed locked module: preview of lesson titles, tap shows how to unlock. */
function LockedModuleCard(props: {
  week: Week;
  compact?: boolean;
  id?: string;
  doneSet: Set<string>;
  bossPassedWeeks: Set<number>;
}) {
  const { week: w } = props;
  const [showMsg, setShowMsg] = useState(false);
  return (
    <article
      id={props.id}
      className="scroll-mt-24 rounded-2xl bg-[var(--surface)] opacity-75 ring-1 ring-[var(--border)]"
      aria-label={`Module week ${w.week}: ${w.title}, locked. ${unlockRequirement(w, props.doneSet, props.bossPassedWeeks)}.`}
    >
      <button
        type="button"
        aria-label={`Week ${w.week}: ${w.title} is locked. ${unlockRequirement(w, props.doneSet, props.bossPassedWeeks)}.`}
        aria-expanded={showMsg}
        onClick={() => setShowMsg((s) => !s)}
        className="block w-full px-4 py-3.5 text-left"
      >
        <span className="block grayscale">
          <WeekBanner week={w.week} title={w.title} pct={0} compact={props.compact} />
        </span>
        <span className="mt-3 flex items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--dim)]">
              WEEK {w.week} · {w.phase.toUpperCase()} <LevelPill level={w.level} />
            </span>
            <span className="block font-semibold text-[var(--dim)]">{w.title}</span>
            <span className="block text-sm text-[var(--dim)]">{w.focus}</span>
            <span className="mt-0.5 block text-sm text-[var(--dim)]">
              {BOSS_NAMES[w.week]?.glyph} Boss: {BOSS_NAMES[w.week]?.name} — not defeated yet
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--dim)] ring-1 ring-[var(--border)]">
            <LockIcon className="h-4 w-4" /> Locked
          </span>
        </span>
        <span className="mt-2.5 flex items-center gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold text-[var(--dim)]">
          <LockIcon className="h-4 w-4 shrink-0" />
          {unlockRequirement(w, props.doneSet, props.bossPassedWeeks)}
        </span>
      </button>
      {showMsg && (
        <p role="status" className="pop-in mx-4 mb-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-3 text-sm leading-relaxed">
          {lockedMessage(w, props.doneSet, props.bossPassedWeeks)} One module at a time — that is how the skills stick. 💪
        </p>
      )}
      <ul className="space-y-0.5 px-3 pb-3" aria-label={`Week ${w.week} lesson preview (locked)`}>
        {w.topics.map((t, i) => (
          <li
            key={t.id}
            className="flex items-start gap-3 rounded-xl px-2 py-2 text-[var(--dim)]"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs ring-1 ring-[var(--border)]"
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-medium">{t.title}</span>
              <span className="block text-sm">{t.detail}</span>
            </span>
            <LockIcon className="mt-1 h-4 w-4 shrink-0" />
          </li>
        ))}
      </ul>
    </article>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [authToken, setAuthToken] = useState<string | null>(() => loadToken());
  const [authView, setAuthView] = useState<"login" | "register" | "forgot" | null>(null);
  const [authMessage, setAuthMessage] = useState("");
  const token = authToken ?? "";
  const state = useQuery({
    queryKey: ["state", authToken],
    queryFn: () => api.getState({ token }),
    enabled: authToken !== null,
  });
  const [tab, setTab] = useState<Tab>("branches");
  const [psModule, setPsModule] = useState<number | null>(null);
  const [psLessonId, setPsLessonId] = useState<string | null>(null);
  const [stageId, setStageId] = useState<StageId | null>(null);
  const [careerPathId, setCareerPathId] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [deepLessonId, setDeepLessonId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuGroup, setMenuGroup] = useState<string | null>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; };
  }, [menuOpen]);
  const [courseQuery, setCourseQuery] = useState("");
  const [terminalKind, setTerminalKind] = useState<TerminalKind>("linux");
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [confettiKey, setConfettiKey] = useState(0);
  const [badgeQueue, setBadgeQueue] = useState<string[]>([]);
  const [bossWeek, setBossWeek] = useState<number | null>(null);
  const [xpFloats, setXpFloats] = useState<XpFloat[]>([]);
  const [levelUpQueue, setLevelUpQueue] = useState<XpLevel[]>([]);
  const [unlockWeek, setUnlockWeek] = useState<number | null>(null);
  const badgesInitialized = useRef(false);
  const awardingBadges = useRef(new Set<string>());
  const awardingXp = useRef(new Set<string>());
  const questClaiming = useRef(new Set<string>());
  const xpFloatId = useRef(0);
  const pushXpFloat = (xp: number, label: string) => {
    xpFloatId.current += 1;
    const id = xpFloatId.current;
    setXpFloats((f) => [...f.slice(-3), { id, xp, label }]);
    window.setTimeout(() => setXpFloats((f) => f.filter((x) => x.id !== id)), 2900);
  };
  const checkLevelUp = (oldTotal: number, newTotal: number) => {
    const before = xpState(oldTotal).current;
    const after = xpState(newTotal).current;
    if (after.level > before.level) {
      setLevelUpQueue((q) => (q.some((l) => l.level === after.level) ? q : [...q, after]));
      celebrate();
    }
  };
  const celebrate = () => setConfettiKey((k) => k + 1);
  const openLesson = (id: string) => {
    if (!isTopicUnlocked(id, doneSet, bossPassedWeeks)) {
      const w = weekOfTopic(id);
      if (w) setNotice(lockedMessage(w, doneSet, bossPassedWeeks));
      setTab("course");
      setLessonId(null);
      setBossWeek(null);
      window.scrollTo({ top: 0 });
      return;
    }
    setLessonId(id);
    setBossWeek(null);
    setTab("course");
    window.scrollTo({ top: 0 });
  };
  const openBoss = (weekNum: number) => {
    setBossWeek(weekNum);
    setLessonId(null);
    setTab("course");
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };
  const openTerminal = (kind: TerminalKind) => {
    setTerminalKind(kind);
    setTab("terminal");
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };
  const navigate = (route: Route) => {
    setTab(route.tab);
    setPsModule(route.psModule);
    setPsLessonId(route.psLessonId);
    setStageId(route.stageId ?? null);
    setCareerPathId(route.careerPathId ?? null);
    setShareId(route.shareId ?? null);
    setDeepLessonId(route.lessonId ?? null);
    if (route.tab === "course") {
      setLessonId(route.lessonId ?? null);
      setBossWeek(null);
    }
    setMenuOpen(false);
    const path = routePath(route);
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
    window.scrollTo({ top: 0 });
  };
  const goTab = (key: Tab) => navigate({ tab: key, psModule: null, psLessonId: null });
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest?.("a");
      const href = a?.getAttribute("href");
      if (!a || !href || !href.startsWith("/") || href.startsWith("//") || a.target === "_blank" || a.hasAttribute("download")) return;
      const route = parseRoute(href);
      if (!route) return;
      e.preventDefault();
      navigate(route);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openPsModule = (moduleNum: number) =>
    navigate({ tab: "presecurity", psModule: moduleNum, psLessonId: null });
  const openPsLesson = (lessonId: string) =>
    navigate({ tab: "presecurity", psModule: null, psLessonId: lessonId });
  const openStage = (id: StageId) =>
    navigate({ tab: "stage", psModule: null, psLessonId: null, stageId: id });
  /* Deep links: open the page named in the clean URL; old hash links
     (#/map) convert to clean URLs. Logged-out content deep links go
     to login first (content opens after login). */
  useEffect(() => {
    const apply = () => {
      if (window.location.hash.startsWith("#/")) {
        const legacy = window.location.hash.slice(1);
        const [legacyPath, legacyQuery] = legacy.split("?");
        const query = legacyQuery ? `?${legacyQuery}` : window.location.search;
        window.history.replaceState(null, "", `${legacyPath}${query}`);
      }
      const route = parseRoute(window.location.pathname);
      if (!route) return;
      if (!authToken) {
        if (route.tab === "learner") {
          setTab("learner");
          setShareId(route.shareId ?? null);
          return;
        }
        if (route.tab !== "branches" && route.tab !== "verify") {
          setAuthView("login");
          setAuthMessage("Login to open this page. Course content opens after login, so your progress is saved only for you.");
        }
        return;
      }
      setTab(route.tab);
      setPsModule(route.psModule);
      setPsLessonId(route.psLessonId);
      setStageId(route.stageId ?? null);
      setCareerPathId(route.careerPathId ?? null);
      setShareId(route.shareId ?? null);
      setDeepLessonId(route.lessonId ?? null);
      if (route.tab === "course") { setLessonId(route.lessonId ?? null); setBossWeek(null); }
      setMenuOpen(false);
      window.scrollTo({ top: 0 });
    };
    apply();
    window.addEventListener("popstate", apply);
    window.addEventListener("hashchange", apply);
    return () => {
      window.removeEventListener("popstate", apply);
      window.removeEventListener("hashchange", apply);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);
  const goWeek = (weekNum: number) => {
    const target = WEEKS.find((w) => w.week === weekNum);
    if (target && !isWeekUnlocked(target, doneSet, bossPassedWeeks)) {
      setNotice(lockedMessage(target, doneSet, bossPassedWeeks));
    }
    setTab("course");
    setLessonId(null);
    setBossWeek(null);
    setMenuOpen(false);
    window.setTimeout(() => {
      const el = document.getElementById(`module-week-${weekNum}`);
      if (el instanceof HTMLDetailsElement) el.open = true;
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };
  const onSearch = (value: string) => {
    setCourseQuery(value);
    if (value.trim()) {
      setTab("course");
      setLessonId(null);
      setBossWeek(null);
    }
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });
  const onError = (e: unknown) =>
    setNotice(e instanceof Error ? e.message : "Something went wrong. Try again.");

  const logSession = useMutation({
    mutationFn: (args: { date: string; minutes: number; kind: Kind; topic: string; note: string }) =>
      api.logSession({ ...args, token }),
    onSuccess: () => setNotice("Session logged. Keep going."),
    onError,
    onSettled: invalidate,
  });
  const deleteSession = useMutation({
    mutationFn: (id: number) => api.deleteSession({ token, id }),
    onSuccess: () => setNotice("Session deleted."),
    onError,
    onSettled: invalidate,
  });
  type XpEventInput = {
    eventKey: string;
    kind: "lesson" | "mission" | "badge" | "boss" | "quest" | "practice-quiz" | "practice-game";
    backfilled?: boolean;
    label?: string;
  };
  const awardXpMutation = useMutation({
    mutationFn: (events: XpEventInput[]) =>
      api.awardXp({
        token,
        events: events.map((e) => ({
          eventKey: e.eventKey,
          kind: e.kind,
          backfilled: e.backfilled ?? false,
        })),
      }),
    onError,
    onSettled: invalidate,
  });
  /** Award XP once per event key; floats + level-up only for live (non-backfill) awards. */
  const awardXp = (events: XpEventInput[]) => {
    const fresh = events.filter((e) => !awardingXp.current.has(e.eventKey));
    if (fresh.length === 0) return;
    fresh.forEach((e) => awardingXp.current.add(e.eventKey));
    const oldTotal = dataRef.current?.xpTotal ?? 0;
    const labels = new Map(fresh.map((e) => [e.eventKey, e.label ?? "XP earned"]));
    const backfillKeys = new Set(fresh.filter((e) => e.backfilled).map((e) => e.eventKey));
    awardXpMutation.mutate(fresh, {
      onSuccess: (res) => {
        let liveXp = 0;
        for (const a of res.newlyAwarded) {
          if (backfillKeys.has(a.eventKey)) continue;
          liveXp += a.xp;
          pushXpFloat(a.xp, labels.get(a.eventKey) ?? "XP earned");
        }
        if (liveXp > 0) checkLevelUp(oldTotal, res.xpTotal);
      },
    });
  };
  const onPracticeXp = (
    eventKey: string,
    kind: "practice-quiz" | "practice-game",
    label: string,
  ) => awardXp([{ eventKey, kind, label }]);

  const setTopicDone = useMutation({
    mutationFn: (args: { topicId: string; done: boolean }) => api.setTopicDone({ ...args, token }),
    onSuccess: (res, args) => {
      if (args.done) {
        celebrate();
        const topic = ALL_TOPICS.find((t) => t.id === args.topicId);
        if (args.topicId.startsWith("bb-")) {
          if (res.xpAwarded > 0) pushXpFloat(res.xpAwarded, "Bug Bounty lesson complete");
          setNotice("🎉 Bug Bounty lesson complete (+50 XP). Daily 45: 15 learn + 25 lab + 5 notes!");
          return;
        }
        if (res.xpAwarded > 0) pushXpFloat(res.xpAwarded, topic?.title ?? "Lesson complete");
        const wk = WEEKS.find((w) => w.topics.some((t) => t.id === args.topicId));
        const weekDone =
          wk && wk.topics.every((t) => t.id === args.topicId || doneSet.has(t.id));
        const boss = wk ? BOSS_NAMES[wk.week] : undefined;
        setNotice(
          weekDone && wk
            ? bossPassedWeeks.has(wk.week)
              ? `🎉 Week ${wk.week} lessons complete — ${wk.title}! Boss already defeated ✓`
              : `🎉 All Week ${wk.week} lessons done! 📝 Knowledge Check ready: defeat ${boss?.name ?? "the boss"} (need 80%, 16/20) to unlock Week ${wk.week + 1} and earn the module badge. Open the Week ${wk.week} module and tap “Start Knowledge Check”`
            : "🎉 Lesson complete (+50 XP). Great work — keep the streak alive!",
        );
      }
    },
    onError,
    onSettled: invalidate,
  });
  const completePreSecurity = useMutation({
    mutationFn: (args: { lessonId: string; answers: number[] }) =>
      api.completePreSecurityLesson({ ...args, token }),
    onSuccess: (res) => {
      celebrate();
      if (res.xpAwarded > 0) pushXpFloat(res.xpAwarded, "Pre Security lesson complete");
      setNotice(
        res.lessonsDone >= res.lessonsTotal
          ? "🏆 Pre Security complete! Next: Cyber Security Foundations."
          : `🎉 Pre Security lesson complete (${res.lessonsDone}/${res.lessonsTotal}). Next lesson unlocked!`,
      );
    },
    onError,
    onSettled: invalidate,
  });
  const setMissionDone = useMutation({
    mutationFn: (args: { missionId: string; command?: string; answer?: string }) =>
      api.setMissionDone({ token, missionId: args.missionId, done: true, command: args.command, answer: args.answer }),
    onSuccess: (res) => {
      celebrate();
      if (res.xpAwarded > 0) pushXpFloat(res.xpAwarded, "Terminal mission complete");
    },
    onError,
    onSettled: invalidate,
  });
  const awardBadges = useMutation({
    mutationFn: (badgeIds: string[]) => api.awardBadges({ token, badgeIds }),
    onSuccess: (res) => {
      if (res.xpAwarded > 0) pushXpFloat(res.xpAwarded, "Badge earned");
    },
    onError,
    onSettled: invalidate,
  });
  const addNote = useMutation({
    mutationFn: (text: string) => api.addNote({ token, text }),
    onSuccess: () => setNotice("Note saved."),
    onError,
    onSettled: invalidate,
  });
  const deleteNote = useMutation({
    mutationFn: (id: number) => api.deleteNote({ token, id }),
    onError,
    onSettled: invalidate,
  });
  const updateSettings = useMutation({
    mutationFn: (args: { dailyTargetMinutes: number; startDate: string | null }) =>
      api.updateSettings({ ...args, token }),
    onSuccess: () => setNotice("Plan settings saved."),
    onError,
    onSettled: invalidate,
  });

  const data = state.data;
  const chooseCareer = useMutation({
    mutationFn: (pathId: string) => api.chooseCareerPath({ token, pathId }),
    onSuccess: (_r, pathId) => {
      const title = CAREER_PATHS.find((p) => p.id === pathId)?.title ?? pathId;
      setNotice(`Career path chosen: ${title}. Your dashboard is ready.`);
      invalidate();
      goTab("branches");
    },
    onError,
  });
  /* Career-first onboarding (Amith): a new login with no chosen path
     lands on Career Skills first to choose; Master ID and users who
     already chose go to the dashboard. Only the initial landing is
     redirected — deep links and later navigation are respected. */
  const careerGateChecked = useRef<string | null>(null);
  const justAuthedRef = useRef(false);
  const pendingCareerRef = useRef(false);
  useEffect(() => {
    if (!data || !authToken) return;
    if (careerGateChecked.current === authToken && !justAuthedRef.current) return;
    careerGateChecked.current = authToken;
    const justAuthed = justAuthedRef.current;
    justAuthedRef.current = false;
    if (pendingCareerRef.current) {
      pendingCareerRef.current = false;
      navigate({ tab: "careers", psModule: null, psLessonId: null });
      return;
    }
    if (data.user.isMaster || data.chosenCareerPath) return;
    // Fresh register/login always lands on Career first to choose —
    // whatever path the login happened from. Saved-session landing
    // redirects only from the dashboard root, deep links respected.
    if (justAuthed || window.location.pathname === "/" || window.location.pathname === "/dashboard") {
      navigate({ tab: "careers", psModule: null, psLessonId: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, authToken]);
  setMasterOpen(!!data?.user.isMaster);
  const dataRef = useRef<State | undefined>(undefined);
  dataRef.current = data;
  /* Branch isolation: SOC progress keys are wXtY / weeks 1-14; Bug Bounty
     keys are bb-wXtY / weeks 101-108. Each branch reads only its own. */
  const doneSet = useMemo(
    () => new Set((data?.doneTopicIds ?? []).filter((id) => /^w\d+t\d+$/.test(id))),
    [data],
  );
  /* Full done set across every course (Pre Security / CS101 / Career /
     Advanced / Learning Map read their own lesson ids from it). */
  const allDoneSet = useMemo(() => new Set(data?.doneTopicIds ?? []), [data]);
  const bbDoneSet = useMemo(
    () => new Set((data?.doneTopicIds ?? []).filter((id) => id.startsWith("bb-"))),
    [data],
  );
  const bossPassedWeeks = useMemo(
    () =>
      new Set(
        (data?.bossResults ?? []).filter((b) => b.passedAt !== null && b.week <= 14).map((b) => b.week),
      ),
    [data],
  );
  const bossByWeek = useMemo(
    () => new Map((data?.bossResults ?? []).filter((b) => b.week <= 14).map((b) => [b.week, b])),
    [data],
  );
  const bbBossByWeek = useMemo(
    () => new Map((data?.bossResults ?? []).filter((b) => b.week > BB_WEEK_OFFSET).map((b) => [b.week - BB_WEEK_OFFSET, b])),
    [data],
  );
  const bbLabDoneIds = useMemo(
    () => new Set((data?.terminalDoneIds ?? []).filter((id) => id.startsWith("bb-lab-"))),
    [data],
  );
  const xp = useMemo(() => xpState(data?.xpTotal ?? 0), [data]);
  const bossSeenByWeek = useMemo(() => {
    const map = new Map<number, Map<string, string>>();
    for (const row of data?.bossSeen ?? []) {
      if (!map.has(row.week)) map.set(row.week, new Map());
      map.get(row.week)?.set(row.questionId, row.seenAt);
    }
    return map;
  }, [data]);
  const bossSeenCount = (weekNum: number) => bossSeenByWeek.get(weekNum)?.size ?? 0;
  const sessions = data?.sessions ?? [];
  const pace = pacePlan(data?.user.pace);
  const target = data?.settings.dailyTargetMinutes ?? pace.totalMinutes;
  const today = todayKey();
  const todayMinutes = minutesOn(sessions, today);
  const streak = currentStreak(sessions);
  const totalMinutes = sessions.reduce((s, x) => s + x.minutes, 0);
  const roadmapPct = Math.round((doneSet.size / ALL_TOPICS.length) * 100);
  const week = currentWeek(data?.settings.startDate ?? null);
  const frontier = frontierWeek(doneSet, bossPassedWeeks);
  const bossPendingWeek =
    frontier && isWeekComplete(frontier, doneSet) && !bossPassedWeeks.has(frontier.week)
      ? frontier
      : undefined;
  const nextTopic = ALL_TOPICS.find(
    (t) => !doneSet.has(t.id) && isTopicUnlocked(t.id, doneSet, bossPassedWeeks),
  );
  const nextWeek = nextTopic
    ? WEEKS.find((w) => w.topics.some((t) => t.id === nextTopic.id))
    : undefined;

  /* Daily quest (India time): one rotating mission, progress from today's
     real activity, +75 XP bonus claimed automatically on completion. */
  const questDate = istTodayKey();
  const quest = questForDate(questDate);
  const questActivity = useMemo(() => {
    const events = data?.xpEvents ?? [];
    const todayEvents = events.filter(
      (e) => !e.backfilled && istDateKeyOfIso(e.createdAt) === questDate,
    );
    return {
      lessonsToday: (data?.topicDoneAt ?? []).filter(
        (t) => istDateKeyOfIso(t.updatedAt) === questDate,
      ).length,
      missionsToday: (data?.missionDoneAt ?? []).filter(
        (m) => istDateKeyOfIso(m.updatedAt) === questDate,
      ).length,
      minutesToday: minutesOn(sessions, questDate),
      reviseMinutesToday: minutesOn(sessions, questDate, "revise"),
      quizCorrectToday: todayEvents.filter((e) => e.kind === "practice-quiz").length,
      gamesToday: todayEvents.filter((e) => e.kind === "practice-game").length,
      xpToday: todayEvents
        .filter((e) => e.kind !== "quest")
        .reduce((sum, e) => sum + e.xp, 0),
      courseComplete: doneSet.size >= ALL_TOPICS.length,
    };
  }, [data, sessions, questDate, doneSet]);
  const questProg = questProgress(quest, questActivity);
  const questCompleted = (data?.questCompletions ?? []).some((q) => q.date === questDate);

  /* Badges: derived from saved progress, persisted with earned dates.
     First load backfills silently; later unlocks pop up with confetti. */
  const persistedBadges = useMemo(
    () => new Map((data?.badges ?? []).map((b) => [b.badgeId, b.earnedAt])),
    [data],
  );
  const badges = useMemo(
    () =>
      computeBadges({
        doneSet,
        terminalDoneIds: new Set(data?.terminalDoneIds ?? []),
        sessions,
        bossPassedWeeks,
        socMissionsCompleted: data?.missionResults?.length ?? 0,
        hackathonWeeks: data?.hackathon?.weeksPlayed ?? 0,
        hackathonBest: data?.hackathon?.bestScore ?? 0,
        proHackathonAttempts: data?.proHackathon?.attempts ?? 0,
        proHackathonBest: data?.proHackathon?.bestScore ?? 0,
        persisted: persistedBadges,
      }),
    [doneSet, data, sessions, bossPassedWeeks, persistedBadges],
  );
  const bbEarnedBadges = bbEarnedBadgeIds(bbDoneSet, new Set([...bbBossByWeek.entries()].filter(([, b]) => b.passedAt).map(([w]) => w)), bbLabDoneIds);
  const earnedBadgeCount = badges.filter((b) => b.earned).length
    + BB_BADGES.filter((b) => bbEarnedBadges.includes(b.id) || persistedBadges.has(b.id)).length
    + Object.values(ADV_MODULE_BADGES).filter((b) => persistedBadges.has(b.id)).length
    + (persistedBadges.has(JR_PENTESTER_BADGE.id) ? 1 : 0);
  const totalBadgeCount = badges.length + BB_BADGES.length + Object.keys(ADV_MODULE_BADGES).length + 1;

  useEffect(() => {
    if (!data) return;
    const missing = badges
      .filter((b) => b.earned && !persistedBadges.has(b.id) && !awardingBadges.current.has(b.id))
      .map((b) => b.id);
    if (!badgesInitialized.current) {
      badgesInitialized.current = true;
      if (missing.length > 0) {
        missing.forEach((id) => awardingBadges.current.add(id));
        awardBadges.mutate(missing);
      }
      return;
    }
    if (missing.length > 0) {
      missing.forEach((id) => awardingBadges.current.add(id));
      awardBadges.mutate(missing);
      setBadgeQueue((q) => [...q, ...missing.filter((id) => !q.includes(id))]);
      celebrate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, badges, persistedBadges]);

  /* Bug Bounty badges: server derives eligibility from branch progress. */
  useEffect(() => {
    if (!data) return;
    const missing = bbEarnedBadges.filter((id) => !persistedBadges.has(id) && !awardingBadges.current.has(id));
    if (missing.length > 0) {
      missing.forEach((id) => awardingBadges.current.add(id));
      awardBadges.mutate(missing);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, bbEarnedBadges.join(","), persistedBadges]);

  /* Practice badges/XP are graded and paid by the server (submitPractice);
     this only shows the celebration. */
  const onPracticeBadge = (badgeId: string) => {
    if (persistedBadges.has(badgeId)) return;
    setBadgeQueue((q) => (q.includes(badgeId) ? q : [...q, badgeId]));
    celebrate();
  };
  const onPracticeSubmit = async (game: "quiz" | "triage" | "match", answers: (number | boolean)[]) => {
    const res = await api.submitPractice({ token, game, answers });
    if (res.xpAwarded > 0) pushXpFloat(res.xpAwarded, "Practice complete");
    if (res.badgeAwarded) onPracticeBadge(res.badgeAwarded);
    invalidate();
    return res;
  };
  /* XP backfill: progress earned before XP existed (or any missed award)
     is credited silently once — unique event keys prevent double-counting. */
  useEffect(() => {
    if (!data) return;
    const have = new Set(data.xpEvents.map((e) => e.eventKey));
    const expected: XpEventInput[] = [
      ...data.doneTopicIds.map((id) => ({
        eventKey: `lesson:${id}`,
        kind: "lesson" as const,
        backfilled: true,
      })),
      ...data.terminalDoneIds.map((id) => ({
        eventKey: `mission:${id}`,
        kind: "mission" as const,
        backfilled: true,
      })),
      ...data.badges.map((b) => ({
        eventKey: `badge:${b.badgeId}`,
        kind: "badge" as const,
        backfilled: true,
      })),
      ...data.bossResults
        .filter((b) => b.passedAt !== null)
        .map((b) => ({
          eventKey: b.week > BB_WEEK_OFFSET ? `boss:bb-week-${b.week - BB_WEEK_OFFSET}` : `boss:week-${b.week}`,
          kind: "boss" as const,
          backfilled: true,
        })),
    ];
    const missing = expected.filter((e) => !have.has(e.eventKey));
    if (missing.length > 0) awardXp(missing.slice(0, 200));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /* Claim the daily quest bonus the moment today's progress reaches target. */
  useEffect(() => {
    if (!data || questCompleted || questProg < quest.target) return;
    if (questClaiming.current.has(questDate)) return;
    questClaiming.current.add(questDate);
    const oldTotal = data.xpTotal;
    api
      .completeDailyQuest({ token, date: questDate, questId: quest.id })
      .then((res) => {
        if (res.completed && res.xpAwarded > 0) {
          pushXpFloat(res.xpAwarded, "Daily quest complete");
          checkLevelUp(oldTotal, oldTotal + res.xpAwarded);
          celebrate();
          setNotice(`🎯 Daily quest complete — “${quest.title}” +${res.xpAwarded} XP! New quest tomorrow.`);
        }
        invalidate();
      })
      .catch(onError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, questCompleted, questProg, quest, questDate]);

  const finishBoss = async (weekNum: number, answers: { questionId: string; choice: string }[]) => {
    const oldTotal = dataRef.current?.xpTotal ?? 0;
    const res = await api.recordBossResult({ token, week: weekNum, branch: "soc", answers });
    if (res.firstPass) {
      celebrate();
      if (res.xpAwarded > 0) {
        pushXpFloat(res.xpAwarded, `Boss defeated: Week ${weekNum}`);
        checkLevelUp(oldTotal, oldTotal + res.xpAwarded);
      }
      if (weekNum < 14) setUnlockWeek(weekNum + 1);
      setNotice(
        weekNum < 14
          ? `⚔️ Boss defeated! Week ${weekNum} module complete — 🔓 Week ${weekNum + 1} unlocked!`
          : "⚔️ Final boss defeated! 🏆 Whole course complete — SOC Master path done!",
      );
    } else if (res.passed) {
      celebrate();
    }
    invalidate();
    return {
      score: res.score,
      passed: res.passed,
      firstPass: res.firstPass,
      xpAwarded: res.xpAwarded,
      bestScore: res.bestScore,
    };
  };

  const finishBbKc = async (weekNum: number, answers: { questionId: string; choice: string }[]) => {
    const oldTotal = dataRef.current?.xpTotal ?? 0;
    const res = await api.recordBossResult({ token, week: weekNum, branch: "bugbounty", answers });
    if (res.firstPass) {
      celebrate();
      if (res.xpAwarded > 0) {
        pushXpFloat(res.xpAwarded, `Bug Bounty Week ${weekNum} Knowledge Check`);
        checkLevelUp(oldTotal, oldTotal + res.xpAwarded);
      }
      setNotice(weekNum < 8
        ? `📝 Bug Bounty Week ${weekNum} passed — 🔓 Week ${weekNum + 1} unlocked!`
        : "🏆 Bug Bounty final Knowledge Check passed — final certificate ready!");
    } else if (res.passed) celebrate();
    invalidate();
    return { score: res.score, passed: res.passed, firstPass: res.firstPass, xpAwarded: res.xpAwarded, bestScore: res.bestScore };
  };
  const submitBbLab = async (labId: string, answers: number[]) => {
    const oldTotal = dataRef.current?.xpTotal ?? 0;
    const res = await api.submitBugLab({ token, labId, answers });
    if (res.passed) {
      celebrate();
      if (res.xpAwarded > 0) {
        pushXpFloat(res.xpAwarded, "Bug Bounty lab complete");
        checkLevelUp(oldTotal, oldTotal + res.xpAwarded);
      }
    }
    invalidate();
    return res;
  };

  const resetUserUi = () => {
    badgesInitialized.current = false;
    awardingBadges.current.clear();
    awardingXp.current.clear();
    questClaiming.current.clear();
    setBadgeQueue([]);
    setLevelUpQueue([]);
    setUnlockWeek(null);
    setLessonId(null);
    setBossWeek(null);
    setTab("branches");
    setMenuOpen(false);
    setCourseQuery("");
  };
  const onAuthed = (newToken: string, user: AuthUser, isNew: boolean) => {
    saveToken(newToken);
    resetUserUi();
    // New login: career-first gate must fire for this login even if a
    // previous session was checked, and land from a clean root path.
    justAuthedRef.current = true;
    pendingCareerRef.current = window.sessionStorage.getItem("csa-pending-tab") === "careers";
    window.sessionStorage.removeItem("csa-pending-tab");
    careerGateChecked.current = null;
    window.history.replaceState(null, "", "/");
    setAuthToken(newToken);
    setAuthView(null);
    setAuthMessage("");
    setNotice(isNew
      ? `🎉 Welcome, ${user.name}! Your account is ready — first choose your career path, then your dashboard opens.`
      : `👋 Welcome back, ${user.name}! Your progress is exactly where you left it.`);
    window.scrollTo({ top: 0 });
  };
  const doLogout = () => {
    const old = authToken;
    saveToken(null);
    resetUserUi();
    setAuthToken(null);
    setAuthView(null);
    setAuthMessage("You are logged out. Your progress is saved — login anytime to continue.");
    window.history.pushState(null, "", "/");
    queryClient.removeQueries({ queryKey: ["state"] });
    if (old) api.logout({ token: old }).catch(() => undefined);
    window.scrollTo({ top: 0 });
  };
  const onAccountDeleted = () => {
    saveToken(null);
    resetUserUi();
    setAuthToken(null);
    setAuthView(null);
    setAuthMessage("Your account and all progress were deleted. You can register again anytime.");
    queryClient.removeQueries({ queryKey: ["state"] });
    window.scrollTo({ top: 0 });
  };
  /* Expired/invalid saved session: go back to login with a simple message. */
  useEffect(() => {
    if (!authToken || !state.error) return;
    const msg = state.error instanceof Error ? state.error.message : "";
    if (msg.toLowerCase().includes("login")) {
      saveToken(null);
      resetUserUi();
      setAuthToken(null);
      setAuthView("login");
      setAuthMessage("Your login expired. Please login again to continue.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.error, authToken]);

  const popupBadge = badgeQueue[0]
    ? badges.find((b) => b.id === badgeQueue[0])
    : undefined;

  if (!authToken && tab === "learner" && shareId) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <main className="mx-auto w-full max-w-5xl px-4 pb-14">
          <PublicProfilePage shareId={shareId} />
        </main>
      </div>
    );
  }
  if (!authToken) {
    return (
      <LoggedOutShell
        authView={authView}
        authMessage={authMessage}
        onAuthView={(mode, message) => { setAuthView(mode); setAuthMessage(message ?? ""); window.scrollTo({ top: 0 }); }}
        onAuthed={onAuthed}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Confetti burstKey={confettiKey} />
      <XpFloaters floats={xpFloats} />

      {/* Website top navbar — every section one tap away */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_12px_rgba(11,18,32,0.08)]">
        <div className="pt-safe">
          <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-2 px-4 sm:gap-3">
            <button
              type="button"
              aria-label="Cyber Sec Academy — go to home"
              onClick={() => goTab("branches")}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <BrandLockup subtitle="Cyber Security · SOC + Bug Bounty" nameClassName="text-[14px] min-[430px]:text-[17px]" subtitleClassName="hidden min-[430px]:block" />
            </button>

            <nav aria-label="Top menu" className="ml-2 hidden items-center gap-1 md:flex">
              {([
                { label: "Dashboard", glyph: "🏠", tab: "branches" as Tab, active: tab === "branches" },
                { label: "Learn", glyph: "📚", tab: "roadmap" as Tab, active: ["roadmap", "map", "presecurity", "course", "bugbounty", "careers", "careerpath", "cs101", "stage"].includes(tab) },
                { label: "Practice", glyph: "🧪", tab: "practice" as Tab, active: ["practice", "terminal", "missions", "simulator", "burp", "wireshark"].includes(tab) },
                { label: "Compete", glyph: "🏆", tab: "hackathon" as Tab, active: ["hackathon", "leaderboard", "challenge", "simulator"].includes(tab) },
              ]).map((item) => (
                <button key={item.label} type="button" aria-label={`Top menu: ${item.label}`}
                  aria-current={item.active ? "page" : undefined}
                  onClick={() => goTab(item.tab)}
                  className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold ${item.active ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)] hover:text-[var(--text)]"}`}>
                  <span aria-hidden="true">{item.glyph}</span> {item.label}
                </button>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <form
                className="hidden xl:block"
                onSubmit={(e) => {
                  e.preventDefault();
                  goTab("course");
                }}
              >
                <label>
                  <span className="sr-only">Search all lessons</span>
                  <input
                    type="search"
                    aria-label="Search all lessons"
                    value={courseQuery}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder="Search lessons…"
                    className="w-36 rounded-full bg-[var(--surface-2)] px-3.5 py-2 text-sm ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)] 2xl:w-44"
                  />
                </label>
              </form>
              <span aria-label={`${streak} day streak, ${xp.total} XP`} className="hidden shrink-0 items-center gap-2 rounded-full bg-[var(--surface-2)] px-3 py-2 font-mono text-xs font-bold ring-1 ring-[var(--border)] sm:flex">
                <span aria-hidden="true">🔥 {streak}</span>
                <span aria-hidden="true" className="text-[var(--amber)]">⭐ {xp.total.toLocaleString()} XP</span>
              </span>
              <button
                type="button"
                aria-label={`My profile: ${data?.user.name ?? "account"}${data?.user.isMaster ? ", Master ID" : ""}${data?.user.email ? `, ${data.user.email}` : ""}. Open profile and logout`}
                onClick={() => goTab("profile")}
                className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--surface-2)] py-1 pr-2 pl-1 ring-1 ring-[var(--border)] xl:pr-3"
              >
                <AvatarBadge avatarId={data?.user.avatarId} avatarFrame={data?.user.avatarFrame} size={32} name={data?.user.name} />
                <span className="hidden max-w-28 truncate text-sm font-semibold xl:block">{data?.user.name ?? "Profile"}</span>
                <MasterBadge show={data?.user.isMaster} className="hidden xl:inline-flex" />
              </button>
              <button
                type="button"
                aria-label={menuOpen ? "Close menu" : "Open menu — all sections"}
                aria-expanded={menuOpen}
                aria-haspopup="dialog"
                aria-controls="main-menu-panel"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-2xl ring-1 ring-[var(--border)] hover:ring-2 hover:ring-[var(--accent)]"
              >
                <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
              </button>
            </div>
          </div>

          <nav aria-label="Top menu mobile" className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
            {([
              { label: "Dashboard", glyph: "🏠", tab: "branches" as Tab, active: tab === "branches" },
              { label: "Learn", glyph: "📚", tab: "roadmap" as Tab, active: ["roadmap", "map", "presecurity", "course", "bugbounty", "careers", "careerpath", "cs101", "stage"].includes(tab) },
              { label: "Practice", glyph: "🧪", tab: "practice" as Tab, active: ["practice", "terminal", "missions", "simulator", "burp", "wireshark"].includes(tab) },
              { label: "Compete", glyph: "🏆", tab: "hackathon" as Tab, active: ["hackathon", "leaderboard", "challenge", "simulator"].includes(tab) },
            ]).map((item) => (
              <button key={item.label} type="button" aria-label={`Top menu: ${item.label}`}
                aria-current={item.active ? "page" : undefined}
                onClick={() => goTab(item.tab)}
                className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-bold ${item.active ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface-2)] text-[var(--dim)]"}`}>
                {item.label}
              </button>
            ))}
          </nav>
          {/* Hamburger menu — slide-in panel on every screen size */}
          {menuOpen && (
            <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Main menu">
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}
                className="menu-backdrop absolute inset-0 h-full w-full cursor-default bg-black/50" />
              <nav id="main-menu-panel" aria-label="Main menu"
                className="menu-drawer absolute top-0 right-0 flex h-full w-[min(24rem,92vw)] flex-col overflow-y-auto bg-[var(--surface)] shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
                <BrandLockup subtitle="Menu — pick a section" logoClassName="h-9 w-9" nameClassName="text-[15px]" />
                <button type="button" aria-label="Close menu" autoFocus onClick={() => setMenuOpen(false)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ring-1 ring-[var(--border)]">✕</button>
              </div>
              <div className="px-4 py-3 pb-safe">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    goTab("course");
                  }}
                >
                  <label>
                    <span className="sr-only">Search lessons from the menu</span>
                    <input
                      type="search"
                      aria-label="Search lessons from the menu"
                      value={courseQuery}
                      onChange={(e) => onSearch(e.target.value)}
                      placeholder="Search lessons — try Sigma, phishing, KQL…"
                      className="w-full rounded-xl bg-[var(--surface-2)] px-4 py-3 ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                  </label>
                </form>
                <div className="mt-3 rounded-2xl bg-[var(--surface-2)] px-3.5 py-3">
                  <XpBar xp={xp} compact />
                  <p className="mt-2 text-sm">
                    <span aria-hidden="true" className={streak > 0 ? "flame" : undefined}>🔥</span> {streak}-day streak · 🏅 {earnedBadgeCount}/{totalBadgeCount} badges · course {roadmapPct}% done
                  </p>
                  <p className="mt-1 text-sm text-[var(--dim)]">
                    🎯 Daily quest: {quest.title} — {questCompleted ? "✅ complete (+75 XP)" : `${questProg}/${quest.target} ${quest.unit}`}
                  </p>
                </div>
                {/* Simple grouped menu (Amith: hamburger options too many) */}
                <nav aria-label="Simple menu" className="mt-3 space-y-2">
                  {([
                    { label: "Dashboard", glyph: "🏠", tab: "branches" as Tab },
                    { label: "Today", glyph: "🗓️", tab: "today" as Tab },
                  ]).map((item) => (
                    <button key={item.label} type="button" aria-label={`Go to ${item.label}`} aria-current={tab === item.tab ? "page" : undefined}
                      onClick={() => goTab(item.tab)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-bold ring-1 ring-[var(--border)] ${tab === item.tab ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--surface-2)]"}`}>
                      <span aria-hidden="true" className="text-xl">{item.glyph}</span>{item.label}
                    </button>
                  ))}
                  {([
                    { label: "Learn", glyph: "📚", keys: ["roadmap", "map", "presecurity", "cs101", "course", "bugbounty", "advanced", "careers"] as Tab[] },
                    { label: "Practice", glyph: "🧪", keys: ["practice", "simulator", "burp", "wireshark", "terminal", "missions", "videos", "core"] as Tab[] },
                    { label: "Compete", glyph: "🏁", keys: ["hackathon", "leaderboard", "challenge"] as Tab[] },
                    { label: "Progress", glyph: "🏅", keys: ["badges", "certificates", "verify", "history"] as Tab[] },
                  ]).map((group) => {
                    const open = menuGroup === group.label || group.keys.includes(tab);
                    return (
                      <div key={group.label} className="overflow-hidden rounded-2xl bg-[var(--surface-2)] ring-1 ring-[var(--border)]">
                        <button type="button" aria-label={`${group.label} menu`} aria-expanded={open}
                          onClick={() => setMenuGroup(open && menuGroup === group.label ? null : group.label)}
                          className="flex w-full items-center gap-3 px-4 py-3.5 text-left font-bold">
                          <span aria-hidden="true" className="text-xl">{group.glyph}</span>
                          <span className="flex-1">{group.label}</span>
                          <span aria-hidden="true">{open ? "▾" : "›"}</span>
                        </button>
                        {open && (
                          <ul className="space-y-1 px-2 pb-2">
                            {NAV.filter((item) => group.keys.includes(item.key)).map((item) => (
                              <li key={item.key}>
                                <button type="button" aria-label={`Go to ${item.label}: ${item.desc}`} aria-current={tab === item.key ? "page" : undefined}
                                  onClick={() => goTab(item.key)}
                                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${tab === item.key ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]" : ""}`}>
                                  <span aria-hidden="true">{item.glyph}</span>
                                  <span className="flex-1">{item.label}</span>
                                  {tab === item.key && <span className="text-xs font-bold">You are here</span>}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </nav>
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-3.5 py-3">
                  <AvatarBadge avatarId={data?.user.avatarId} avatarFrame={data?.user.avatarFrame} size={40} name={data?.user.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-bold">{data?.user.name ?? "My account"}</span>
                      <MasterBadge show={data?.user.isMaster} />
                    </span>
                    <span className="block truncate text-sm text-[var(--dim)]">{data?.user.email ?? ""}</span>
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 pb-1">
                  <button type="button" aria-label="Go to my profile" aria-current={tab === "profile" ? "page" : undefined} onClick={() => goTab("profile")}
                    className={`rounded-full py-2.5 font-semibold ring-1 ring-[var(--border)] ${tab === "profile" ? "bg-[var(--accent)] text-[var(--on-accent)]" : ""}`}>👤 My profile</button>
                  <button type="button" aria-label="Logout of your account" onClick={doLogout}
                    className="rounded-full py-2.5 font-semibold text-[var(--red)] ring-1 ring-[var(--border)]">Logout</button>
                </div>
              </div>
              </nav>
            </div>
          )}
        </div>
      </header>

      <div className={`mx-auto grid w-full px-4 lg:items-start ${tab === "careers" || tab === "branches" ? "careers-fullwidth dashboard-fullwidth max-w-[92rem]" : "max-w-7xl lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8"}`}>
        {/* Desktop sidebar — course modules (hidden on Dashboard + Career Skills: full-width, Amith "left beda") */}
        {tab !== "careers" && tab !== "branches" && (
        <aside className="sidebar-scroll sticky top-24 hidden h-[calc(100dvh-7.5rem)] w-80 shrink-0 overflow-y-auto overscroll-contain px-2 pt-2 pb-8 lg:block">
          <div className="sidebar-stats rounded-2xl bg-[var(--surface)] p-3">
            <p className="font-mono text-[11px] tracking-widest text-[var(--dim)] uppercase">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              {week ? ` · Week ${week}` : ""}
            </p>
            <div className="mt-1">
              <XpBar xp={xp} compact />
            </div>
            <p className="mt-1.5 text-sm font-bold">
              <span aria-hidden="true" className={streak > 0 ? "flame" : undefined}>🔥</span> {streak}-day streak · 🏅 {earnedBadgeCount}/{totalBadgeCount} badges · {roadmapPct}% done
            </p>
            <p className="mt-0.5 truncate text-xs text-[var(--dim)]">
              🎯 Quest: {quest.title} — {questCompleted ? "✅ done" : `${questProg}/${quest.target}`}
            </p>
            <p className="mt-0.5 truncate text-xs text-[var(--dim)]">
              Today: {fmtMinutes(todayMinutes)} of {fmtMinutes(target)} ·{" "}
              {fmtHours(totalMinutes)} studied total
            </p>
            <button
              type="button"
              aria-label="Go to today's study plan"
              onClick={() => goTab("today")}
              className="mt-2 min-h-9 w-full rounded-full bg-[var(--accent)] py-1.5 text-xs font-bold text-[var(--on-accent)]"
            >
              Today&apos;s plan
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => goTab("course")} aria-label="Sidebar: SOC Analyst"
              className={`min-h-9 rounded-xl px-2 py-1.5 text-xs font-bold ring-1 ${tab === "course" || tab === "roadmap" ? "bg-[var(--accent)] text-[var(--on-accent)] ring-[var(--accent)]" : "bg-[var(--surface)] ring-transparent"}`}>🛡️ SOC Analyst</button>
            <button type="button" onClick={() => goTab("bugbounty")} aria-label="Sidebar: Bug Bounty"
              className={`min-h-9 rounded-xl px-2 py-1.5 text-xs font-bold ring-1 ${tab === "bugbounty" ? "bg-[var(--green)] text-black ring-[var(--green)]" : "bg-[var(--surface)] ring-transparent"}`}>🐞 Bug Bounty</button>
          </div>
          <h2 className="mt-4 text-xs font-bold tracking-wide uppercase">SOC modules</h2>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all"
              style={{ width: `${roadmapPct}%` }}
            />
          </div>
          <p className="mt-1 font-mono text-[11px] text-[var(--dim)]">
            {doneSet.size}/{ALL_TOPICS.length} lessons done
          </p>
          <ul className="mt-3 space-y-1">
            {WEEKS.map((w) => {
              const doneCount = w.topics.filter((t) => doneSet.has(t.id)).length;
              const pct = Math.round((doneCount / w.topics.length) * 100);
              const locked = !isWeekUnlocked(w, doneSet, bossPassedWeeks);
              const isCurrent = frontierWeek(doneSet, bossPassedWeeks)?.week === w.week;
              const bossReady = !locked && isWeekComplete(w, doneSet) && !bossPassedWeeks.has(w.week);
              const moduleDone = isModuleComplete(w, doneSet, bossPassedWeeks);
              return (
                <li key={w.week}>
                  <button
                    type="button"
                    aria-label={
                      locked
                        ? `Week ${w.week}: ${w.title} is locked. ${unlockRequirement(w, doneSet, bossPassedWeeks)}.`
                        : bossReady
                          ? `Week ${w.week}: ${w.title}, all lessons done, boss fight ready`
                          : `Open module week ${w.week}: ${w.title}, ${doneCount} of ${w.topics.length} lessons done`
                    }
                    onClick={() => goWeek(w.week)}
                    className={`w-full rounded-xl px-3 py-2.5 text-left ring-1 ${
                      locked
                        ? "opacity-60 ring-transparent hover:bg-[var(--surface)]"
                        : isCurrent
                          ? "glow-current bg-[var(--surface)] ring-[var(--accent)]"
                          : "ring-transparent hover:bg-[var(--surface)]"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[var(--dim)]">
                        WEEK {w.week} · {w.level.toUpperCase()}
                        {isCurrent && !locked ? " · YOU ARE HERE" : ""}
                      </span>
                      <span
                        className="flex items-center gap-1 font-mono text-[11px]"
                        style={{ color: pct === 100 ? "var(--green)" : "var(--dim)" }}
                      >
                        {locked ? (
                          <>
                            <LockIcon className="h-3.5 w-3.5" /> locked
                          </>
                        ) : moduleDone ? (
                          "✓ boss beaten"
                        ) : bossReady ? (
                          "⚔️ boss ready"
                        ) : (
                          `${doneCount}/${w.topics.length}`
                        )}
                      </span>
                    </span>
                    <span
                      className={`mt-0.5 block text-sm leading-snug font-semibold ${locked ? "text-[var(--dim)]" : ""}`}
                    >
                      {w.title}
                    </span>
                    {locked && (
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[var(--dim)]">
                        <LockIcon className="h-3.5 w-3.5 shrink-0" />
                        {unlockRequirement(w, doneSet, bossPassedWeeks)}
                      </span>
                    )}
                    {!locked && (
                      <span className="mt-0.5 block text-xs font-medium text-[var(--dim)]">
                        {BOSS_NAMES[w.week]?.glyph} Boss:{" "}
                        {bossPassedWeeks.has(w.week)
                          ? `defeated ✓ best ${bossByWeek.get(w.week)?.bestScore ?? ""}/20`
                          : bossReady
                            ? "not defeated yet — fight now!"
                            : "not defeated yet"}
                      </span>
                    )}
                    <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: pct === 100 ? "var(--green)" : "var(--accent)",
                        }}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
        )}

        <main
          className={`mx-auto w-full min-w-0 flex-1 pb-14 ${tab === "careers" || tab === "branches" ? "max-w-none" : tab === "terminal" ? "max-w-4xl" : "max-w-3xl"}`}
        >
          {notice && (
            <p
              role="status"
              className="mt-4 rounded-xl bg-[var(--surface)] px-4 py-3 text-sm ring-1 ring-[var(--border)]"
            >
              {notice}
            </p>
          )}
          {state.isPending && (
            <p className="py-10 text-center text-[var(--dim)]">Loading your course…</p>
          )}
          {state.error && (
            <p className="py-10 text-center text-[var(--red)]">
              Couldn&apos;t load your course. Pull to retry or reopen the page.
            </p>
          )}

        {data && tab === "branches" && (
          <BranchesHome
            soc={data.branches.soc}
            bugBounty={data.branches.bugBounty}
            userName={data.user.name}
            continueTitle={nextTopic ? `SOC Analyst · Week ${nextWeek?.week ?? ""} — ${nextTopic.title}` : "SOC Analyst — all lessons complete 🎉"}
            onContinue={() => { if (nextTopic) openLesson(nextTopic.id); else goTab("course"); }}
            stats={{ streak, level: xp.current.level, levelTitle: xp.current.title, xpTotal: xp.total, badges: earnedBadgeCount, badgesTotal: totalBadgeCount }}
            onOpenSoc={() => goTab("course")}
            onOpenBugBounty={() => goTab("bugbounty")}
            onOpenRoadmap={() => goTab("roadmap")}
            onOpenMap={() => goTab("map")}
            onOpenBadges={() => goTab("badges")}
            chosenCareerTitle={CAREER_PATHS.find((p) => p.id === data.chosenCareerPath)?.title ?? null}
            onOpenCareers={() => goTab("careers")}
            onNavigate={(t) => goTab(t as Tab)}
          />
        )}
        {data && tab === "bugbounty" && (
          <>
          <PageBreadcrumb trail={[
            { label: "Roadmap", onClick: () => goTab("roadmap") },
            { label: "Bug Bounty" },
          ]} />
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">🐞 Bug Bounty</h2>
          <BugBountyTab
            doneSet={bbDoneSet}
            flagsDone={data.flagsDone}
            bossByWeek={bbBossByWeek}
            bossSeenByWeek={bossSeenByWeek}
            labDoneIds={bbLabDoneIds}
            persistedBadges={persistedBadges}
            onToggleDone={(topicId, done) => setTopicDone.mutate({ topicId, done })}
            onFinishKc={finishBbKc}
            onSubmitLab={submitBbLab}
            initialLessonId={deepLessonId}
            onOpenCertificates={() => goTab("certificates")}
            onNotice={setNotice}
            onSaveNote={async (text) => { await addNote.mutateAsync(text); }}
          />
          </>
        )}

        {data && tab === "course" && bossWeek !== null && (
          <BossQuiz
            key={`boss-${bossWeek}`}
            week={bossWeek}
            weekTitle={WEEKS.find((w) => w.week === bossWeek)?.title ?? ""}
            topics={WEEKS.find((w) => w.week === bossWeek)?.topics ?? []}
            onOpenLesson={(id) => openLesson(id)}
            bestScore={bossByWeek.get(bossWeek)?.bestScore ?? null}
            alreadyPassed={bossPassedWeeks.has(bossWeek)}
            seenAt={bossSeenByWeek.get(bossWeek) ?? new Map()}
            onFinish={(answers) => finishBoss(bossWeek, answers)}
            onBack={() => {
              setBossWeek(null);
              window.scrollTo({ top: 0 });
            }}
            onNextWeek={() => goWeek(bossWeek + 1)}
          />
        )}

        {data && tab === "course" && bossWeek === null && lessonId === null && !courseQuery.trim() && (
          <div className="mt-6"><DailyChallenge token={token} onNotice={setNotice} compact /><MissionHomeCard token={token} onOpen={() => goTab("missions")} /><VideosHomeCard onOpen={() => goTab("videos")} /></div>
        )}
        {data && tab === "course" && bossWeek === null && lessonId === null && !courseQuery.trim() && (
          <SocOverview
            doneSet={doneSet}
            bossPassedWeeks={bossPassedWeeks}
            lessonsDone={data.branches.soc.lessonsDone}
            lessonsTotal={data.branches.soc.lessonsTotal}
            nextTopicTitle={nextTopic?.title}
            onStart={() => { if (nextTopic) openLesson(nextTopic.id); }}
            onOpenLesson={openLesson}
            onOpenRoadmap={() => goTab("roadmap")}
          />
        )}
        {data && tab === "course" && bossWeek === null && (
          <CourseTab
            pace={data.user.pace}
            doneSet={doneSet}
            flagsDone={data.flagsDone}
            bossPassedWeeks={bossPassedWeeks}
            bossByWeek={bossByWeek}
            bossSeenByWeek={bossSeenByWeek}
            bossPendingWeek={bossPendingWeek}
            xp={xp}
            streak={streak}
            quest={quest}
            questProg={questProg}
            questCompleted={questCompleted}
            onQuestGo={(key) => (key === "terminal" ? openTerminal("linux") : goTab(key))}
            onFightBoss={openBoss}
            nextTopic={nextTopic}
            lessonId={lessonId}
            onSelectLesson={(id) => {
              if (id === null) {
                setLessonId(null);
                window.scrollTo({ top: 0 });
              } else {
                openLesson(id);
              }
            }}
            onToggleDone={(topicId, done) => setTopicDone.mutate({ topicId, done })}
            query={courseQuery}
            onQueryChange={onSearch}
            onNavigate={goTab}
            onOpenTerminal={openTerminal}
            badges={badges}
          />
        )}

        {data && tab === "presecurity" && psLessonId !== null && (
          <PreSecurityLessonPage
            lessonId={psLessonId}
            doneSet={allDoneSet}
            flagsDone={data.flagsDone}
            busy={completePreSecurity.isPending}
            onComplete={async (lessonId, answers) => {
              await completePreSecurity.mutateAsync({ lessonId, answers });
            }}
            onOpenRoadmap={() => goTab("roadmap")}
            onOpenPreSecurity={() => goTab("presecurity")}
            onOpenModule={openPsModule}
            onOpenLesson={openPsLesson}
          />
        )}
        {data && tab === "presecurity" && psLessonId === null && psModule !== null && (
          <PreSecurityModulePage
            moduleNum={psModule}
            doneSet={allDoneSet}
            flagsDone={data.flagsDone}
            busy={completePreSecurity.isPending}
            onComplete={async (lessonId, answers) => {
              await completePreSecurity.mutateAsync({ lessonId, answers });
            }}
            onOpenRoadmap={() => goTab("roadmap")}
            onOpenPreSecurity={() => goTab("presecurity")}
            onOpenModule={openPsModule}
            onOpenLesson={openPsLesson}
          />
        )}
        {data && tab === "presecurity" && psLessonId === null && psModule === null && (
          <PreSecurityPage
            doneSet={allDoneSet}
            flagsDone={data.flagsDone}
            busy={completePreSecurity.isPending}
            onComplete={async (lessonId, answers) => {
              await completePreSecurity.mutateAsync({ lessonId, answers });
            }}
            onOpenRoadmap={() => goTab("roadmap")}
            onOpenPreSecurity={() => goTab("presecurity")}
            onOpenModule={openPsModule}
            onOpenLesson={openPsLesson}
          />
        )}
        {data && tab === "careers" && (
          <CareersPage done={allDoneSet} chosenPathId={data.chosenCareerPath} onChoose={(pathId) => chooseCareer.mutate(pathId)} onOpen={(pathId) => navigate({ tab: "careerpath", psModule: null, psLessonId: null, careerPathId: pathId })} />
        )}
        {data && tab === "careerpath" && careerPathId && (
          <CareerPathPage pathId={careerPathId} done={allDoneSet} flagsDone={data.flagsDone} initialLessonId={deepLessonId} onBack={() => goTab("careers")} />
        )}
        {data && tab === "cs101" && <Cs101Page done={allDoneSet} flagsDone={data.flagsDone} initialLessonId={deepLessonId} />}
        {data && tab === "advanced" && (
          <AdvancedLevelPage done={allDoneSet} flagsDone={data.flagsDone} advanced={data.advanced} initialLessonId={deepLessonId} />
        )}
        {data && tab === "simulator" && (
          <SocSimulatorPage bestScore={data.socSimulator.bestScore} attempts={data.socSimulator.attempts} />
        )}
        {data && tab === "burp" && <BurpSimulatorPage flagsDone={data.flagsDone} />}
        {data && tab === "wireshark" && <WiresharkSimulatorPage flagsDone={data.flagsDone} />}
        {tab === "learner" && shareId && <PublicProfilePage shareId={shareId} />}

        {data && tab === "stage" && stageId === "cyber-101" && (
          <Cs101Page done={allDoneSet} flagsDone={data.flagsDone} initialLessonId={deepLessonId} />
        )}
        {data && tab === "stage" && stageId !== null && stageId !== "cyber-101" && (
          <StagePage
            stageId={stageId}
            onOpenRoadmap={() => goTab("roadmap")}
            onOpenSoc={() => goTab("course")}
            onOpenBugBounty={() => goTab("bugbounty")}
            onOpenPreSecurity={() => goTab("presecurity")}
          />
        )}
        {data && tab === "practice" && (
          <PracticeTab onOpenTerminal={openTerminal} onBadge={onPracticeBadge} onXp={onPracticeXp} onPracticeSubmit={onPracticeSubmit} />
        )}

        {data && tab === "missions" && (
          <MissionsTab token={token} onNotice={setNotice} onChanged={invalidate} />
        )}

        {data && tab === "hackathon" && (
          <HackathonTab token={token} name={data.user.name} onNotice={setNotice} onChanged={invalidate} />
        )}

        {data && tab === "videos" && <VideosTab />}

        {data && tab === "badges" && (
          <>
            <div className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--amber)]">
              <XpBar xp={xp} />
              <p className="mt-2 text-sm text-[var(--dim)]">
                <span aria-hidden="true" className={streak > 0 ? "flame" : undefined}>🔥</span> {streak}-day streak · 🎯 Daily quest: {quest.title} —{" "}
                {questCompleted ? "✅ complete" : `${questProg}/${quest.target} ${quest.unit}`} · ⚔️ Bosses
                defeated: {bossPassedWeeks.size}/14
              </p>
            </div>
            <BadgesTab
            badges={badges}
              onNavigate={(key) => (key === "terminal" ? openTerminal("linux") : goTab(key))}
            />
          </>
        )}

        {data && tab === "terminal" && (
          <TerminalsTab
            userName={data.user.name}
            kind={terminalKind}
            onKindChange={setTerminalKind}
            doneIds={new Set(data.terminalDoneIds)}
            onMissionDone={(missionId, proof) => setMissionDone.mutate({ missionId, command: proof?.command, answer: proof?.answer })}
          />
        )}

        {data && tab === "today" && (
          <TodayTab
            questCard={
              <DailyQuestCard
                quest={quest}
                progress={questProg}
                completed={questCompleted}
                streak={streak}
                onGo={(key) => (key === "terminal" ? openTerminal("linux") : goTab(key))}
              />
            }
            xp={xp}
            data={data}
            pace={data.user.pace}
            target={target}
            todayMinutes={todayMinutes}
            nextTopicTitle={nextTopic?.title}
            nextTopicDetail={nextTopic?.detail}
            nextWeekLabel={nextWeek ? `Week ${nextWeek.week} · ${nextWeek.title}` : undefined}
            onLog={(args) => logSession.mutate(args)}
            logging={logSession.isPending}
            onMarkNextDone={
              nextTopic
                ? () => setTopicDone.mutate({ topicId: nextTopic.id, done: true })
                : undefined
            }
            onOpenRoadmap={() => setTab("roadmap")}
            onOpenLesson={nextTopic ? () => openLesson(nextTopic.id) : undefined}
            bossPendingWeek={bossPendingWeek}
            onFightBoss={openBoss}
            onSaveSettings={(args) => updateSettings.mutate(args)}
          />
        )}

        {data && tab === "map" && (
          <>
          <PageBreadcrumb trail={[
            { label: "Roadmap", onClick: () => goTab("roadmap") },
            { label: "Learning Map" },
          ]} />
          <LearningMapPage
            done={allDoneSet}
            socKcPassed={bossPassedWeeks}
            bbKcPassed={new Set([...bbBossByWeek.entries()].filter(([, b]) => b.passedAt).map(([w]) => w))}
            advancedUnlocked={data.advanced.unlocked}
            isMaster={data.user.isMaster}
          />
          </>
        )}
        {data && tab === "roadmap" && (
          <>
          <CyberRoadmap
            soc={data.branches.soc}
            bugBounty={data.branches.bugBounty}
            onOpenSoc={() => goTab("course")}
            onOpenBugBounty={() => goTab("bugbounty")}
            onOpenHackathon={() => goTab("hackathon")}
            onOpenCertificates={() => goTab("certificates")}
            badgesEarned={earnedBadgeCount}
            badgesTotal={totalBadgeCount}
            upNextLabel={nextTopic
              ? `SOC Analyst · Week ${nextWeek?.week ?? ""}: ${nextTopic.title}`
              : data.branches.bugBounty.lessonsDone < data.branches.bugBounty.lessonsTotal
                ? "Bug Bounty · your next lesson"
                : "Hackathon · timed challenge"}
            preSecurityDone={allDoneSet}
            onOpenPreSecurity={() => goTab("presecurity")}
            onOpenCareers={() => goTab("careers")}
            onOpenStage={openStage}
            onOpenMap={() => goTab("map")}
            onOpenBadges={() => goTab("badges")}
            onResume={() => goTab(
              data.branches.soc.lessonsDone < data.branches.soc.lessonsTotal
                ? "course"
                : data.branches.bugBounty.lessonsDone < data.branches.bugBounty.lessonsTotal
                  ? "bugbounty"
                  : "hackathon",
            )}
          />
          <section className="mt-10">
            <div className="flex items-end justify-between gap-3">
              <h2 className="text-xl font-bold">SOC Analyst · {WEEKS.length}-week roadmap</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Finish a week&apos;s lessons, then defeat its Knowledge Check — Boss Quiz (need 80%, 16/20) to unlock the next week
              and earn the module badge. ⭐ Lv {xp.current.level} {xp.current.title} · {xp.total.toLocaleString()} XP
            </p>
              <p className="font-mono text-sm text-[var(--dim)]">
                {doneSet.size}/{ALL_TOPICS.length} topics · {roadmapPct}%
              </p>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all"
                style={{ width: `${roadmapPct}%` }}
              />
            </div>
            <div className="mt-4 grid items-start gap-3 xl:grid-cols-2">
              {WEEKS.map((w) => {
                const doneCount = w.topics.filter((t) => doneSet.has(t.id)).length;
                const pct = Math.round((doneCount / w.topics.length) * 100);
                if (!isWeekUnlocked(w, doneSet, bossPassedWeeks)) {
                  return (
                    <LockedModuleCard
                      key={w.week}
                      week={w}
                      compact
                      doneSet={doneSet}
                      bossPassedWeeks={bossPassedWeeks}
                    />
                  );
                }
                const isCurrent = frontierWeek(doneSet, bossPassedWeeks)?.week === w.week;
                const moduleDone = isModuleComplete(w, doneSet, bossPassedWeeks);
                const bossReady = pct === 100 && !bossPassedWeeks.has(w.week);
                return (
                  <details
                    key={w.week}
                    open={isCurrent}
                    className={`rounded-2xl bg-[var(--surface)] ring-1 ${isCurrent ? "ring-2 ring-[var(--accent)]" : "ring-[var(--border)]"}`}
                  >
                    <summary
                      aria-label={`Week ${w.week}: ${w.title}, ${doneCount} of ${w.topics.length} topics done`}
                      className="cursor-pointer list-none px-4 py-3.5 [&::-webkit-details-marker]:hidden"
                    >
                      <WeekBanner week={w.week} title={w.title} pct={pct} compact />
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-xs text-[var(--dim)]">
                            WEEK {w.week} · {w.level.toUpperCase()} · {w.phase.toUpperCase()}
                            {isCurrent ? " · ▶ YOU ARE HERE · IN PROGRESS" : ""}
                            {moduleDone ? " · ✓ COMPLETED · BOSS DEFEATED" : bossReady ? " · ⚔️ BOSS FIGHT READY" : ""}
                          </p>
                          <p className="truncate font-semibold">{w.title}</p>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 font-mono text-xs ring-1 ring-[var(--border)]"
                          style={{ color: pct === 100 ? "var(--green)" : "var(--dim)" }}
                        >
                          {moduleDone ? "✓ done" : bossReady ? "⚔️ boss" : `${doneCount}/${w.topics.length}`}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            background: pct === 100 ? "var(--green)" : "var(--accent)",
                          }}
                        />
                      </div>
                    </summary>
                    <div className="px-4 pb-4">
                      <p className="text-sm text-[var(--dim)]">{w.focus}</p>
                      <ul className="mt-3 space-y-1">
                        {w.topics.map((t) => {
                          const done = doneSet.has(t.id);
                          return (
                            <li key={t.id} className="flex items-start gap-1">
                              <label className="flex flex-1 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-[var(--surface-2)]">
                                <input
                                  type="checkbox"
                                  checked={done}
                                  aria-label={`Mark done: ${t.title}`}
                                  onChange={(e) =>
                                    setTopicDone.mutate({ topicId: t.id, done: e.target.checked })
                                  }
                                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
                                />
                                <span>
                                  <span className={done ? "text-[var(--dim)] line-through" : "font-medium"}>
                                    {t.title}
                                  </span>
                                  <span className="block text-sm text-[var(--dim)]">{t.detail}</span>
                                </span>
                              </label>
                              <button
                                type="button"
                                aria-label={`Open lesson: ${t.title}`}
                                onClick={() => openLesson(t.id)}
                                className="mt-1.5 shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold text-[var(--accent)] ring-1 ring-[var(--border)]"
                              >
                                Lesson
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      <div className="mt-3">
                        <BossStatusCard
                          week={w.week}
                          lessonsDone={doneCount}
                          lessonsTotal={w.topics.length}
                          bestScore={bossByWeek.get(w.week)?.bestScore ?? null}
                          passed={bossPassedWeeks.has(w.week)}
                          attempts={bossByWeek.get(w.week)?.attempts ?? 0}
                          seenCount={bossSeenCount(w.week)}
                          onFight={() => openBoss(w.week)}
                        />
                      </div>
                      {w.resource && (
                        <a
                          href={w.resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 block rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm"
                        >
                          <span className="font-semibold text-[var(--accent)]">{w.resource.label} ↗</span>
                          <span className="block text-[var(--dim)]">{w.resource.note}</span>
                        </a>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
          </>
        )}

        {data && tab === "core" && (
          <section className="mt-6">
            <h2 className="text-xl font-bold">The core — {PILLARS.length} pillars</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Everything a SOC L1 interview tests, grouped. The roadmap walks these in order.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PILLARS.map((p) => (
                <article key={p.name} className="rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
                  <h3 className="font-bold">{p.name}</h3>
                  <p className="font-mono text-xs text-[var(--accent)]">{p.tagline}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {p.items.map((item) => (
                      <li
                        key={item}
                        className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-[13px]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <h3 className="mt-7 text-lg font-bold">Interview priority order</h3>
            <ol className="mt-2 space-y-1.5">
              {INTERVIEW_PRIORITY.map((item, i) => (
                <li
                  key={item}
                  className="flex items-center gap-3 rounded-xl bg-[var(--surface)] px-3.5 py-2.5 ring-1 ring-[var(--border)]"
                >
                  <span className="font-mono font-semibold text-[var(--accent)]">{i + 1}</span>
                  {item}
                </li>
              ))}
            </ol>

            <h3 className="mt-7 text-lg font-bold">Resources, one tap away</h3>
            <ul className="mt-2 space-y-2">
              {RESOURCES.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)]"
                  >
                    <span className="font-semibold text-[var(--accent)]">{r.label} ↗</span>
                    <span className="block text-sm text-[var(--dim)]">{r.note}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && tab === "certificates" && (
          <CertificatesTab token={token} onNotice={setNotice} />
        )}

        {data && tab === "verify" && (
          <VerifyCertificate />
        )}

        {data && tab === "leaderboard" && (
          <LeaderboardTab token={token} />
        )}

        {data && tab === "challenge" && (
          <DailyChallengeTab token={token} onNotice={setNotice} />
        )}

        {data && tab === "profile" && (
          <>
          <AvatarPicker token={token} xpTotal={xp.total} avatarId={data.user.avatarId} avatarFrame={data.user.avatarFrame} onNotice={setNotice} />
          <section aria-label="Chosen career path" className="mt-4 rounded-3xl bg-[var(--surface)] p-5">
            <h3 className="font-bold">💼 Chosen career path</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {data.chosenCareerPath
                ? CAREER_PATHS.find((p) => p.id === data.chosenCareerPath)?.title ?? data.chosenCareerPath
                : "No path chosen yet."}
            </p>
            <button type="button" onClick={() => goTab("careers")}
              className="mt-3 min-h-11 rounded-full bg-[var(--surface-2)] px-4 py-2 text-sm font-bold ring-1 ring-[var(--border)]">
              {data.chosenCareerPath ? "Change career path" : "Choose career path"}
            </button>
          </section>
          <ProfileTab
            token={token}
            user={data.user}
            xpTotal={xp.total}
            levelLabel={`Lv ${xp.current.level} ${xp.current.title}`}
            badgesEarned={earnedBadgeCount}
            badgesTotal={totalBadgeCount}
            lessonsDone={doneSet.size}
            lessonsTotal={ALL_TOPICS.length}
            streak={streak}
            onLogout={doLogout}
            onDeleted={onAccountDeleted}
            onNotice={setNotice}
            onPaceChange={invalidate}
          />
          <ShareProfileCard enabled={data.profileShare.enabled} shareId={data.profileShare.shareId} isMaster={data.user.isMaster} />
          </>
        )}

        {data && tab === "history" && (
          <HistoryTab
            data={data}
            target={target}
            onDeleteSession={(id) => deleteSession.mutate(id)}
            onAddNote={(text) => addNote.mutate(text)}
            onDeleteNote={(id) => deleteNote.mutate(id)}
          />
        )}
      </main>

      <footer className={`mt-4 w-full min-w-0 rounded-t-3xl border-t border-[var(--border)] bg-[var(--surface)] ${tab === "careers" || tab === "branches" ? "" : "lg:col-start-2"}`}>
        <div className="w-full px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <BrandLockup subtitle="Cyber Security · SOC + Bug Bounty" logoClassName="h-9 w-9" nameClassName="text-[15px]" />
              <p className="mt-2 max-w-sm text-sm text-[var(--dim)]">
                Cyber Security in simple English — SOC Analyst ({ALL_TOPICS.length} lessons) and Bug Bounty (70 lessons + labs).
              </p>
              {data && (
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--dim)]">
                  <span>Logged in as <span className="font-semibold text-[var(--text)]">{data.user.name}</span> — your progress is yours only.</span>
                  <MasterBadge show={data.user.isMaster} />
                </p>
              )}
            </div>
            {[
              { title: "Courses", keys: ["branches", "course", "bugbounty", "roadmap", "map", "presecurity", "cs101", "careers", "simulator", "advanced"] as Tab[] },
              { title: "Study", keys: ["today", "practice", "terminal", "missions", "hackathon", "videos", "challenge", "core"] as Tab[] },
              { title: "Progress", keys: ["badges", "certificates", "verify", "leaderboard", "history"] as Tab[] },
            ].map((group) => (
              <nav key={group.title} aria-label={`Footer ${group.title} menu`}>
                <p className="font-mono text-xs font-semibold tracking-widest text-[var(--dim)] uppercase">{group.title}</p>
                <ul className="mt-2 space-y-1">
                  {NAV.filter((item) => group.keys.includes(item.key)).map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        aria-label={`Footer: go to ${item.label}`}
                        aria-current={tab === item.key ? "page" : undefined}
                        onClick={() => goTab(item.key)}
                        className={`py-0.5 text-sm font-medium ${tab === item.key ? "text-[var(--accent)]" : "text-[var(--dim)] hover:text-[var(--text)]"}`}
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                  {group.title === "Progress" && (
                    <>
                      <li>
                        <button type="button" aria-label="Footer: go to my profile" onClick={() => goTab("profile")}
                          className={`py-0.5 text-sm font-medium ${tab === "profile" ? "text-[var(--accent)]" : "text-[var(--dim)] hover:text-[var(--text)]"}`}>Profile</button>
                      </li>
                      <li>
                        <button type="button" aria-label="Footer: logout" onClick={doLogout}
                          className="py-0.5 text-sm font-medium text-[var(--dim)] hover:text-[var(--text)]">Logout</button>
                      </li>
                    </>
                  )}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </footer>
      </div>

      {levelUpQueue[0] && (
        <LevelUpPopup
          level={levelUpQueue[0]}
          xpTotal={xp.total}
          onClose={() => setLevelUpQueue((q) => q.slice(1))}
        />
      )}
      {!levelUpQueue[0] && popupBadge && (
        <BadgePopup
          badge={popupBadge}
          remaining={badgeQueue.length - 1}
          onClose={() => setBadgeQueue((q) => q.slice(1))}
          onSeeAll={() => {
            setBadgeQueue([]);
            goTab("badges");
          }}
        />
      )}
      {!levelUpQueue[0] && !popupBadge && unlockWeek !== null && (
        <UnlockPopup
          week={unlockWeek}
          weekTitle={WEEKS.find((w) => w.week === unlockWeek)?.title ?? ""}
          onClose={() => setUnlockWeek(null)}
          onGo={() => {
            const target = unlockWeek;
            setUnlockWeek(null);
            goWeek(target);
          }}
        />
      )}


      <AiTutor token={token} userName={data?.user.name} />
    </div>
  );
}

interface LogArgs {
  date: string;
  minutes: number;
  kind: Kind;
  topic: string;
  note: string;
}

function TodayTab(props: {
  questCard: React.ReactNode;
  xp: ReturnType<typeof xpState>;
  bossPendingWeek?: Week;
  onFightBoss: (week: number) => void;
  data: State;
  pace: StudyPace;
  target: number;
  todayMinutes: number;
  nextTopicTitle?: string;
  nextTopicDetail?: string;
  nextWeekLabel?: string;
  onLog: (args: LogArgs) => void;
  logging: boolean;
  onMarkNextDone?: () => void;
  onOpenRoadmap: () => void;
  onOpenLesson?: () => void;
  onSaveSettings: (args: { dailyTargetMinutes: number; startDate: string | null }) => void;
}) {
  const { data, target, todayMinutes } = props;
  const plan = pacePlan(props.pace);
  const today = todayKey();
  const blockTargets: Record<Kind, number> = { ...plan.blocks };
  const pct = Math.min(100, Math.round((todayMinutes / target) * 100));
  const remaining = Math.max(0, target - todayMinutes);
  const week7 = last7Days(data.sessions);
  const maxDay = Math.max(target, ...week7.map((d) => d.minutes));

  // Focus timer
  const [timerKind, setTimerKind] = useState<Kind>("learn");
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const timerLabel = `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(
    Math.floor((seconds % 3600) / 60),
  ).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  const ringR = 52;
  const ringC = 2 * Math.PI * ringR;

  return (
    <section className="mt-6 space-y-4">
      {props.questCard}
      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--amber)]">
        <XpBar xp={props.xp} />
      </div>
      {props.bossPendingWeek && (
        <div className="rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[#7f1d1d]">
          <p className="font-mono text-xs font-bold tracking-widest text-[#f87171] uppercase">
            📝 Knowledge Check — Boss Quiz ready
          </p>
          <h3 className="mt-1 text-lg font-bold">
            {BOSS_NAMES[props.bossPendingWeek.week]?.glyph} Week {props.bossPendingWeek.week} boss:{" "}
            {BOSS_NAMES[props.bossPendingWeek.week]?.name}
          </h3>
          <p className="mt-1 text-sm text-[#c7d5ea]">
            All Week {props.bossPendingWeek.week} lessons are done. Score 80% (16/20) in the Knowledge Check to unlock Week{" "}
            {props.bossPendingWeek.week + 1}, earn the module badge and +150 XP.
          </p>
          <button
            type="button"
            aria-label={`Fight the week ${props.bossPendingWeek.week} boss now`}
            onClick={() => props.onFightBoss(props.bossPendingWeek!.week)}
            className="boss-cta mt-3 min-h-11 rounded-full bg-[var(--red)] px-6 py-3 font-bold text-white"
          >
            📝 Start Knowledge Check — Boss Quiz
          </button>
        </div>
      )}
      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <div className="flex items-center gap-5">
          <div className="relative h-[128px] w-[128px] shrink-0">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="64" cy="64" r={ringR} fill="none" stroke="var(--surface-2)" strokeWidth="11" />
              <circle
                cx="64"
                cy="64"
                r={ringR}
                fill="none"
                stroke={pct >= 100 ? "var(--green)" : "var(--accent)"}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringC - (ringC * pct) / 100}
                style={{ transition: "stroke-dashoffset 900ms ease" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold">{fmtMinutes(todayMinutes)}</span>
              <span className="text-xs text-[var(--dim)]">of {fmtMinutes(target)}</span>
            </div>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold">Today's mission · {plan.label}</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {pct >= 100
                ? "Target smashed. Anything more is bonus reps."
                : todayMinutes === 0
                  ? "Nothing logged yet. Start with the Learn block — Day 1 is OSI vs TCP/IP."
                  : `${fmtMinutes(remaining)} to go. ${pct}% of today's ${fmtMinutes(target)} done.`}
            </p>
            <p className="mt-2 font-mono text-xs text-[var(--dim)]">
              {paceSplitText(plan)} · daily goal {fmtMinutes(target)}
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-2.5">
          {KINDS.map((kind) => {
            const done = minutesOn(data.sessions, today, kind);
            const goal = blockTargets[kind];
            const blockPct = Math.min(100, Math.round((done / goal) * 100));
            const left = Math.max(0, goal - done);
            return (
              <li key={kind} className="rounded-2xl bg-[var(--surface-2)] px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold whitespace-nowrap">
                    <span
                      aria-hidden="true"
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: KIND_COLOR[kind] }}
                    />
                    {KIND_LABEL[kind]}
                    <span className="ml-2 font-mono text-[13px] font-normal text-[var(--dim)]">
                      {fmtMinutes(done)} / {fmtMinutes(goal)}
                    </span>
                  </p>
                  {left > 0 ? (
                    <button
                      type="button"
                      aria-label={`Log remaining ${left} minutes of ${KIND_LABEL[kind]}`}
                      disabled={props.logging}
                      onClick={() =>
                        props.onLog({ date: today, minutes: left, kind, topic: "", note: "" })
                      }
                      className="shrink-0 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-50"
                    >
                      Done +{fmtMinutes(left)}
                    </button>
                  ) : (
                    <span className="shrink-0 font-mono text-sm font-semibold text-[var(--green)]">
                      ✓ complete
                    </span>
                  )}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${blockPct}%`, background: KIND_COLOR[kind] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {props.nextTopicTitle && (
        <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
          <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
            Next up{props.nextWeekLabel ? ` · ${props.nextWeekLabel}` : ""}
          </p>
          <h3 className="mt-1 text-lg font-bold">{props.nextTopicTitle}</h3>
          <p className="mt-1 text-sm text-[var(--dim)]">{props.nextTopicDetail}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              aria-label={`Open lesson: ${props.nextTopicTitle}`}
              onClick={props.onOpenLesson}
              className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]"
            >
              Open lesson
            </button>
            <button
              type="button"
              aria-label={`Mark next topic done: ${props.nextTopicTitle}`}
              onClick={props.onMarkNextDone}
              className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
            >
              Mark done ✓
            </button>
            <button
              type="button"
              aria-label="Open the full roadmap"
              onClick={props.onOpenRoadmap}
              className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
            >
              Full roadmap
            </button>
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Focus timer</h3>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Timer block type">
          {KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-label={`Timer for ${KIND_LABEL[kind]}`}
              aria-pressed={timerKind === kind}
              onClick={() => setTimerKind(kind)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                timerKind === kind
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "ring-1 ring-[var(--border)] text-[var(--dim)]"
              }`}
            >
              {KIND_LABEL[kind]} · {fmtMinutes(blockTargets[kind])}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Timer preset for your pace: {KIND_LABEL[timerKind]} block goal is {fmtMinutes(blockTargets[timerKind])}
          {seconds > 0 ? ` · ${Math.min(100, Math.round((seconds / 60 / blockTargets[timerKind]) * 100))}% of the block done` : ""}.
        </p>
        <p className="mt-4 text-center font-mono text-5xl font-semibold tabular-nums" aria-label={`Elapsed ${timerLabel}`}>
          {timerLabel}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            aria-label={running ? "Pause timer" : seconds > 0 ? "Resume timer" : "Start timer"}
            onClick={() => setRunning((r) => !r)}
            className="rounded-full bg-[var(--accent)] px-6 py-2.5 font-semibold text-[var(--on-accent)]"
          >
            {running ? "Pause" : seconds > 0 ? "Resume" : "Start"}
          </button>
          <button
            type="button"
            aria-label="Finish timer and log the session"
            disabled={seconds < 30 || props.logging}
            onClick={() => {
              props.onLog({
                date: today,
                minutes: Math.max(1, Math.round(seconds / 60)),
                kind: timerKind,
                topic: props.nextTopicTitle ?? "",
                note: "",
              });
              setSeconds(0);
              setRunning(false);
            }}
            className="rounded-full px-5 py-2.5 font-semibold ring-1 ring-[var(--border)] disabled:opacity-40"
          >
            Finish &amp; log
          </button>
          <button
            type="button"
            aria-label="Reset timer"
            disabled={seconds === 0}
            onClick={() => {
              setSeconds(0);
              setRunning(false);
            }}
            className="rounded-full px-5 py-2.5 font-semibold text-[var(--dim)] ring-1 ring-[var(--border)] disabled:opacity-40"
          >
            Reset
          </button>
        </div>
      </div>

      <QuickLog key={plan.pace} defaultMinutes={plan.blocks.learn} onLog={props.onLog} logging={props.logging} />

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Last 7 days</h3>
        <div className="mt-4 flex h-28 items-end gap-2" role="img" aria-label={`Study minutes last 7 days: ${week7.map((d) => `${d.label} ${d.minutes}`).join(", ")}`}>
          {week7.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="font-mono text-[11px] text-[var(--dim)]">
                {d.minutes > 0 ? fmtMinutes(d.minutes) : ""}
              </span>
              <div
                className="w-full rounded-t-md"
                style={{
                  height: `${Math.max(3, (d.minutes / maxDay) * 72)}px`,
                  background:
                    d.minutes >= target
                      ? "var(--green)"
                      : d.key === today
                        ? "var(--accent)"
                        : "var(--surface-2)",
                }}
              />
              <span className="text-xs text-[var(--dim)]">{d.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--dim)]">Green = daily target hit.</p>
      </div>

      <SettingsForm
        key={`${plan.pace}-${data.settings.startDate ?? ""}`}
        pace={props.pace}
        initialTarget={target}
        initialStart={data.settings.startDate}
        onSave={props.onSaveSettings}
      />
    </section>
  );
}

function QuickLog(props: { defaultMinutes: number; onLog: (args: LogArgs) => void; logging: boolean }) {
  const [minutes, setMinutes] = useState(String(props.defaultMinutes));
  const [kind, setKind] = useState<Kind>("learn");
  const [date, setDate] = useState(todayKey());
  const [topic, setTopic] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 720) {
      setError("Enter minutes between 1 and 720.");
      return;
    }
    if (!date) {
      setError("Pick the date you studied.");
      return;
    }
    setError("");
    props.onLog({ date, minutes: Math.round(mins), kind, topic: topic.trim(), note: "" });
    setTopic("");
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="font-bold">Log a session</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Minutes</span>
          <input
            {...FIELDS.logSession.minutes}
            aria-label="Minutes studied"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5 font-mono"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Block</span>
          <select
            aria-label="Session block type"
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Date</span>
          <input
            type="date"
            aria-label="Session date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Topic (optional)</span>
          <input
            {...FIELDS.logSession.topic}
            aria-label="Session topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. DNS deep-dive"
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
      </div>
      {error && <p className="mt-2 text-sm text-[var(--red)]">{error}</p>}
      <button
        type="submit"
        aria-label="Save study session"
        disabled={props.logging}
        className="mt-4 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)] disabled:opacity-50"
      >
        Log session
      </button>
    </form>
  );
}

function SettingsForm(props: {
  pace: StudyPace;
  initialTarget: number;
  initialStart: string | null;
  onSave: (args: { dailyTargetMinutes: number; startDate: string | null }) => void;
}) {
  const [target, setTarget] = useState(String(props.initialTarget));
  const [start, setStart] = useState(props.initialStart ?? "");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mins = Number(target);
    if (!Number.isFinite(mins) || mins < 30 || mins > 600) {
      setError("Daily target must be 30–600 minutes.");
      return;
    }
    setError("");
    props.onSave({ dailyTargetMinutes: Math.round(mins), startDate: start || null });
  };

  return (
    <form onSubmit={submit} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="font-bold">Plan settings</h3>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Daily target (minutes)</span>
          <input
            {...FIELDS.updateSettings.dailyTargetMinutes}
            aria-label="Daily target in minutes"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5 font-mono"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--dim)]">Plan start date</span>
          <input
            type="date"
            aria-label="Plan start date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-[var(--dim)]">
        Your pace is {pacePlan(props.pace).label} ({paceSplitText(pacePlan(props.pace))} = {pacePlan(props.pace).totalMinutes} minutes).
        Change pace anytime in Profile. The start date sets which roadmap week you're in.
      </p>
      {error && <p className="mt-2 text-sm text-[var(--red)]">{error}</p>}
      <button
        type="submit"
        aria-label="Save plan settings"
        className="mt-3 rounded-full px-5 py-2.5 font-semibold ring-1 ring-[var(--border)]"
      >
        Save settings
      </button>
    </form>
  );
}

function HistoryTab(props: {
  data: State;
  target: number;
  onDeleteSession: (id: number) => void;
  onAddNote: (text: string) => void;
  onDeleteNote: (id: number) => void;
}) {
  const { data } = props;
  const total = data.sessions.reduce((s, x) => s + x.minutes, 0);
  const daysStudied = new Set(data.sessions.map((s) => s.date)).size;
  const targetDays = [...new Set(data.sessions.map((s) => s.date))].filter(
    (d) => minutesOn(data.sessions, d) >= props.target,
  ).length;
  const byKind = KINDS.map((k) => ({
    kind: k,
    minutes: data.sessions.filter((s) => s.kind === k).reduce((s, x) => s + x.minutes, 0),
  }));

  const [noteText, setNoteText] = useState("");
  const [noteError, setNoteError] = useState("");
  const submitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) {
      setNoteError("Write the note first — a command, an Event ID, an interview answer.");
      return;
    }
    setNoteError("");
    props.onAddNote(noteText.trim());
    setNoteText("");
  };

  return (
    <section className="mt-6 space-y-4">
      <div>
        <h2 className="text-xl font-bold">Your history</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Every session you logged, plus your revision notes.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          [fmtHours(total), "total studied"],
          [String(daysStudied), "days studied"],
          [String(targetDays), "target days hit"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-[var(--surface)] px-2 py-4 ring-1 ring-[var(--border)]">
            <p className="font-mono text-2xl font-semibold">{value}</p>
            <p className="mt-0.5 text-xs text-[var(--dim)]">{label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Where the hours went</h3>
        <ul className="mt-3 space-y-2.5">
          {byKind.map(({ kind, minutes }) => (
            <li key={kind}>
              <div className="flex justify-between text-sm">
                <span>{KIND_LABEL[kind]}</span>
                <span className="font-mono text-[var(--dim)]">{fmtMinutes(minutes)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${total > 0 ? (minutes / total) * 100 : 0}%`,
                    background: KIND_COLOR[kind],
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Sessions</h3>
        {data.sessions.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">
            No sessions yet. Your first log will land here — start today's Learn block.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {data.sessions.slice(0, 60).map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: KIND_COLOR[s.kind] }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {KIND_LABEL[s.kind]}
                    {s.topic ? ` · ${s.topic}` : ""}
                  </p>
                  <p className="font-mono text-xs text-[var(--dim)]">
                    {new Date(`${s.date}T00:00:00`).toLocaleDateString(undefined, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>
                <span className="font-mono text-sm">{fmtMinutes(s.minutes)}</span>
                <button
                  type="button"
                  aria-label={`Delete ${KIND_LABEL[s.kind]} session of ${s.minutes} minutes on ${s.date}`}
                  onClick={() => props.onDeleteSession(s.id)}
                  className="shrink-0 rounded-full px-2.5 py-1.5 text-sm text-[var(--red)] ring-1 ring-[var(--border)]"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={submitNote} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h3 className="font-bold">Revision notes</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Commands, Event IDs, answers you want word-perfect in interviews.
        </p>
        <label className="mt-3 block">
          <span className="sr-only">New revision note</span>
          <textarea
            {...FIELDS.addNote.text}
            aria-label="New revision note"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={3}
            placeholder="e.g. 4625 = failed logon · 4624 = successful logon · Type 10 = RDP"
            className="w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5"
          />
        </label>
        {noteError && <p className="mt-2 text-sm text-[var(--red)]">{noteError}</p>}
        <button
          type="submit"
          aria-label="Save revision note"
          className="mt-3 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]"
        >
          Save note
        </button>
        {data.notes.length > 0 && (
          <ul className="mt-4 space-y-2">
            {data.notes.map((n) => (
              <li
                key={n.id}
                className="flex items-start gap-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-3"
              >
                <p className="flex-1 text-sm whitespace-pre-wrap">{n.text}</p>
                <button
                  type="button"
                  aria-label={`Delete note: ${n.text.slice(0, 40)}`}
                  onClick={() => props.onDeleteNote(n.id)}
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs text-[var(--red)] ring-1 ring-[var(--border)]"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>
    </section>
  );
}

const LEVEL_COLOR: Record<Level, string> = {
  Foundation: "var(--accent)",
  Core: "var(--amber)",
  Advanced: "var(--red)",
};

function LevelPill({ level }: { level: Level }) {
  return (
    <span
      className="inline-block shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-[var(--border)]"
      style={{ color: LEVEL_COLOR[level] }}
    >
      <span className="inline-flex items-center gap-1"><DifficultySignal label={level} />{level}</span>
    </span>
  );
}

/* SOC Analyst page overview (Amith, 2026-12-31, SOC Level 1 path
   screenshot style; original text): intro card + what-you-learn +
   certificate progress + Start/Resume, lessons grouped into named
   sections. Groups existing weeks/topics only — progress keys and
   locking are untouched. */
const SOC_SECTIONS: { title: string; desc: string; weeks: number[] }[] = [
  { title: "Blue Team Introduction", desc: "How data travels, how attacks look in packets, and where defenders watch.", weeks: [1, 2] },
  { title: "SOC Team Internals", desc: "Linux and Windows logs, Active Directory, and the security words every alert uses.", weeks: [3, 4, 5] },
  { title: "Core SOC Solutions", desc: "SIEM, EDR thinking, phishing triage, Wazuh home lab and incident response — the daily SOC tools.", weeks: [6, 7, 8, 9, 10] },
  { title: "Job Ready", desc: "Security+ intensive, resume, applications and interview practice.", weeks: [11, 12] },
  { title: "Advanced SOC", desc: "Threat hunting, detection engineering, malware, DFIR, AD attacks, EDR and cloud IR.", weeks: [13, 14] },
];

function SocOverview(props: {
  doneSet: Set<string>;
  bossPassedWeeks: Set<number>;
  lessonsDone: number;
  lessonsTotal: number;
  nextTopicTitle?: string;
  onStart: () => void;
  onOpenLesson: (id: string) => void;
  onOpenRoadmap: () => void;
}) {
  const pct = Math.round((props.lessonsDone / Math.max(1, props.lessonsTotal)) * 100);
  return (
    <section aria-label="SOC Analyst page" className="mt-2">
      <PageBreadcrumb trail={[
        { label: "Roadmap", onClick: props.onOpenRoadmap },
        { label: "SOC Analyst" },
      ]} />
      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="grid gap-4">
          <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
            <p className="text-4xl" aria-hidden="true">🛡️</p>
            <h2 className="mt-2 text-2xl font-bold">SOC Analyst</h2>
            <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
              Learn the SOC Level 1 job step by step: watch alerts, check logs,
              decide what is real, and report with proof. Advanced topics,
              very simple English.
            </p>
            <h3 className="mt-4 font-bold">What you will learn</h3>
            <ul className="mt-2 grid gap-1.5 text-sm leading-6">
              <li>✅ Networking and packet analysis with Wireshark</li>
              <li>✅ Linux, Windows Event Logs and Active Directory</li>
              <li>✅ SIEM searching — Splunk SPL and Sentinel KQL</li>
              <li>✅ Phishing analysis and alert triage</li>
              <li>✅ MITRE ATT&amp;CK, incident response and EDR basics</li>
              <li>✅ Interview practice and job-ready proof</li>
            </ul>
            <button
              type="button"
              onClick={props.onStart}
              aria-label={props.lessonsDone > 0 ? "Resume learning SOC Analyst" : "Start learning SOC Analyst"}
              className="mt-4 min-h-11 w-full rounded-full bg-[var(--green)] py-2.5 font-bold text-black"
            >
              ▶ {props.lessonsDone > 0 ? "Resume learning" : "Start learning"}
            </button>
            {props.nextTopicTitle && (
              <p className="mt-1.5 text-center text-xs text-[var(--dim)]">Next: {props.nextTopicTitle}</p>
            )}
          </article>
          <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
            <p className="text-3xl" aria-hidden="true">🎓</p>
            <h3 className="mt-1 font-bold">Certificate of Completion</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Finish a week and pass its Knowledge Check (80%) to earn that week&apos;s
              certificate. Finish all 14 weeks for the final certificate.
            </p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div className="h-full rounded-full bg-[var(--green)] transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1.5 font-mono text-xs text-[var(--dim)]">
              {pct}% complete · {props.lessonsDone}/{props.lessonsTotal} lessons
            </p>
          </article>
        </div>

        <div>
          <h3 className="text-xl font-bold">Introduction</h3>
          <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
            A Security Operations Center (SOC) is the team that watches a company&apos;s
            systems day and night. Level 1 is the first seat: you receive alerts,
            check if they are real attacks or false alarms, collect proof from logs,
            and escalate real incidents to senior analysts. This path builds that
            skill in order — basics first, then tools, then real investigations.
          </p>
          <div className="mt-4 grid gap-3">
            {SOC_SECTIONS.map((section, si) => {
              const weeks = WEEKS.filter((w) => section.weeks.includes(w.week))
                .sort((a, b) => a.week - b.week);
              const topics = weeks.flatMap((w) => w.topics);
              const done = topics.filter((t) => props.doneSet.has(t.id)).length;
              return (
                <details
                  key={section.title}
                  open={si === 0}
                  className="rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]"
                >
                  <summary
                    aria-label={`Section ${si + 1}: ${section.title}, ${done} of ${topics.length} lessons done`}
                    className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                  >
                    <span className="font-mono text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
                      Section {si + 1} · {done}/{topics.length} done
                    </span>
                    <span className="mt-0.5 block text-lg font-bold">{section.title}</span>
                    <span className="mt-0.5 block text-sm text-[var(--dim)]">{section.desc}</span>
                  </summary>
                  <ol className="mt-3 grid gap-1.5">
                    {weeks.map((w) => (
                      <li key={w.week}>
                        <p className="mt-2 font-mono text-xs font-bold text-[var(--dim)] uppercase">
                          Week {w.week} · {w.title}
                        </p>
                        <ol className="mt-1 grid gap-1.5">
                          {w.topics.map((t) => {
                            const isDone = props.doneSet.has(t.id);
                            const unlocked = isTopicUnlocked(t.id, props.doneSet, props.bossPassedWeeks);
                            return (
                              <li key={t.id}>
                                <button
                                  type="button"
                                  onClick={() => props.onOpenLesson(t.id)}
                                  aria-label={unlocked ? `Open lesson ${t.title}` : `Locked lesson ${t.title}`}
                                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-left ring-1 ring-[var(--border)] ${unlocked ? "" : "opacity-55"}`}
                                >
                                  <span aria-hidden="true">{isDone ? "✅" : unlocked ? "▶️" : "🔒"}</span>
                                  <span>
                                    <span className="block text-sm font-bold">{t.title}</span>
                                    <span className="block text-xs text-[var(--dim)]">{t.detail}</span>
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      </li>
                    ))}
                  </ol>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function CourseTab(props: {
  pace: StudyPace;
  doneSet: Set<string>;
  flagsDone: string[];
  bossPassedWeeks: Set<number>;
  bossByWeek: Map<number, { bestScore: number; attempts: number; passedAt: string | null }>;
  bossSeenByWeek: Map<number, Map<string, string>>;
  bossPendingWeek?: Week;
  xp: ReturnType<typeof xpState>;
  streak: number;
  quest: ReturnType<typeof questForDate>;
  questProg: number;
  questCompleted: boolean;
  onQuestGo: (tab: "course" | "practice" | "terminal" | "today") => void;
  onFightBoss: (week: number) => void;
  nextTopic?: Topic;
  lessonId: string | null;
  onSelectLesson: (id: string | null) => void;
  onToggleDone: (topicId: string, done: boolean) => void;
  query: string;
  onQueryChange: (value: string) => void;
  onNavigate: (tab: Tab) => void;
  onOpenTerminal: (kind: TerminalKind) => void;
  badges: ReturnType<typeof computeBadges>;
}) {
  const { doneSet, nextTopic, query } = props;
  const [levelFilter, setLevelFilter] = useState<Level | "All">("All");
  const selected = props.lessonId
    ? ALL_TOPICS.find((t) => t.id === props.lessonId)
    : undefined;

  if (selected && !isTopicUnlocked(selected.id, doneSet, props.bossPassedWeeks)) {
    const lockedWeek = weekOfTopic(selected.id);
    return (
      <section className="mt-6 space-y-4">
        <button
          type="button"
          aria-label="Back to all lessons"
          onClick={() => props.onSelectLesson(null)}
          className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
        >
          ← All lessons
        </button>
        <div className="rounded-3xl bg-[var(--surface)] p-6 text-center ring-1 ring-[var(--border)]">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--dim)]">
            <LockIcon className="h-7 w-7" />
          </span>
          <h2 className="mt-3 text-xl font-bold">
            {lockedWeek ? `Week ${lockedWeek.week} is locked` : "This lesson is locked"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[var(--dim)]">
            {lockedWeek
              ? lockedMessage(lockedWeek, doneSet, props.bossPassedWeeks)
              : "Complete the previous module and defeat its boss first to unlock this lesson."}
          </p>
          {nextTopic && (
            <button
              type="button"
              aria-label={`Continue your current lesson: ${nextTopic.title}`}
              onClick={() => props.onSelectLesson(nextTopic.id)}
              className="mt-4 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]"
            >
              ▶ Continue: {nextTopic.title}
            </button>
          )}
        </div>
      </section>
    );
  }

  if (selected) {
    return (
      <LessonView
        key={selected.id}
        topic={selected}
        flagsDone={props.flagsDone}
        done={doneSet.has(selected.id)}
        doneSet={doneSet}
        bossPassedWeeks={props.bossPassedWeeks}
        onFightBoss={props.onFightBoss}
        onBack={() => props.onSelectLesson(null)}
        onSelectLesson={props.onSelectLesson}
        onToggleDone={props.onToggleDone}
        onOpenTerminal={props.onOpenTerminal}
      />
    );
  }

  const pct = Math.round((doneSet.size / ALL_TOPICS.length) * 100);
  const nextWeek = nextTopic
    ? WEEKS.find((w) => w.topics.some((t) => t.id === nextTopic.id))
    : undefined;

  return (
    <section className="mt-6 space-y-4">
      <div className="relative overflow-hidden rounded-3xl ring-1 ring-[var(--border)]">
        <img
          src={heroSoc}
          alt="Illustration of a SOC analyst watching security dashboards next to a glowing shield protecting connected devices"
          className="h-[22rem] w-full object-cover sm:h-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1220] via-[#0b1220]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-widest text-cyan-200 uppercase [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
              {ALL_TOPICS.length} lessons · {WEEKS.length} weeks · simple English
            </p>
            <h2 className="mt-1 text-[28px] leading-tight font-bold [text-shadow:0_1px_8px_rgba(0,0,0,0.9)] sm:text-4xl">
              Become a SOC Analyst
            </h2>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.9)]">
              {doneSet.size === 0
                ? `Day 1 starts now, analyst. Networking first, then logs, SIEM, hunting and DFIR — ${pacePlan(props.pace).label}.`
                : pct >= 100
                  ? "Course complete — SOC ready! 🏆"
                  : `${doneSet.size} lessons done. Keep going — one lesson, one lab, one day at a time.`}
            </p>
            <p className="mt-2 inline-block rounded-full bg-black/45 px-3 py-1.5 font-mono text-xs font-bold text-amber-200 ring-1 ring-amber-300/50">
              {props.xp.current.glyph} Lv {props.xp.current.level} {props.xp.current.title} · ⭐{" "}
              {props.xp.total.toLocaleString()} XP
              {props.xp.next ? ` · ${props.xp.toNext} XP to Lv ${props.xp.next.level}` : " · MAX LEVEL"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                aria-label="Open practice arena games"
                onClick={() => props.onNavigate("practice")}
                className="min-h-11 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/40 backdrop-blur"
              >
                🎮 Play &amp; practise (10 min)
              </button>
              <button
                type="button"
                aria-label="Open built-in practice terminals"
                onClick={() => props.onOpenTerminal("linux")}
                className="min-h-11 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold ring-1 ring-white/40 backdrop-blur"
              >
                ⌨️ Terminals
              </button>
            </div>
          </div>
          <ProgressRing pct={pct} label={`Course progress ${pct} percent`} sub="done" />
        </div>
      </div>

      <DailyQuestCard
        quest={props.quest}
        progress={props.questProg}
        completed={props.questCompleted}
        streak={props.streak}
        onGo={props.onQuestGo}
      />

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--amber)]">
        <XpBar xp={props.xp} />
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
          Continue learning
        </p>
        {props.bossPendingWeek ? (
          <>
            <h2 className="mt-1 text-xl font-bold">
              📝 Knowledge Check — Boss Quiz: {BOSS_NAMES[props.bossPendingWeek.week]?.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              All Week {props.bossPendingWeek.week} lessons are done — {props.bossPendingWeek.title}.
              Score 80% (16/20) in the Knowledge Check — Boss Quiz to unlock Week {props.bossPendingWeek.week + 1}, earn the
              module badge and +150 XP. Hints allowed, unlimited retries.
            </p>
            <button
              type="button"
              aria-label={`Fight the week ${props.bossPendingWeek.week} boss`}
              onClick={() => props.onFightBoss(props.bossPendingWeek!.week)}
              className="boss-cta mt-4 min-h-11 rounded-full bg-[var(--red)] px-6 py-3 font-bold text-white"
            >
              📝 Start Knowledge Check — Boss Quiz
            </button>
          </>
        ) : null}
        {!props.bossPendingWeek && nextTopic ? (
          <>
            <h2 className="mt-1 text-xl font-bold">{nextTopic.title}</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {nextWeek ? `Week ${nextWeek.week} · ${nextWeek.title} — ` : ""}
              {nextTopic.detail}
            </p>
            {nextWeek && (
              <p className="mt-2 inline-block rounded-full bg-[var(--surface-2)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
                ▶ You are here · Week {nextWeek.week} ·{" "}
                {weekDoneCount(nextWeek, doneSet)}/{nextWeek.topics.length} lessons done
              </p>
            )}
            <button
              type="button"
              aria-label={`Start lesson: ${nextTopic.title}`}
              onClick={() => props.onSelectLesson(nextTopic.id)}
              className="mt-4 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]"
            >
              {doneSet.size === 0 ? "Start Lesson 1" : "Continue lesson"}
            </button>
          </>
        ) : !props.bossPendingWeek ? (
          <>
            <h2 className="mt-1 text-xl font-bold">Course complete 🎉</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              All {ALL_TOPICS.length} lessons done. Revisit any lesson below for revision.
            </p>
          </>
        ) : null}
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-[var(--dim)]">
          {doneSet.size}/{ALL_TOPICS.length} lessons · {pct}% · ⏱️ {pacePlan(props.pace).label} · daily split: {paceSplitText(pacePlan(props.pace))}
        </p>
        <p className="mt-1.5 text-sm font-semibold text-[var(--accent)]">
          🎯 At this pace you can finish by {estimatedFinish(pacePlan(props.pace), doneSet.size, ALL_TOPICS.length).dateLabel}
          {doneSet.size < ALL_TOPICS.length ? ` (about ${estimatedFinish(pacePlan(props.pace), doneSet.size, ALL_TOPICS.length).daysLeft} days left, ${ALL_TOPICS.length - doneSet.size} lessons to go)` : ""}
        </p>
      </div>

      <BadgeStrip badges={props.badges} onOpen={() => props.onNavigate("badges")} />

      <div>
        <h2 className="text-xl font-bold">What do you want to do?</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["today", "Today's plan", `Your ${pacePlan(props.pace).label} day: ${paceSplitText(pacePlan(props.pace))} — with a focus timer.`],
              ["practice", "Practice games", "Triage simulator, quiz, flashcards and match-the-port."],
              ["terminal", "Practice terminals", "Linux, Windows and SIEM missions on a real attack story."],
              ["roadmap", "Learning Roadmap", "Basics to job ready — see the full path and tick topics off."],
            ] as [Tab, string, string][]
          ).map(([key, title, desc]) => (
            <button
              key={key}
              type="button"
              aria-label={`Go to ${title}: ${desc}`}
              onClick={() =>
                key === "terminal" ? props.onOpenTerminal("linux") : props.onNavigate(key)
              }
              className="rounded-2xl bg-[var(--surface)] p-4 text-left ring-1 ring-[var(--border)] hover:ring-[var(--accent)]"
            >
              <span className="flex items-center justify-between gap-2 font-bold">
                {title}
                <span aria-hidden="true" className="text-[var(--accent)]">
                  →
                </span>
              </span>
              <span className="mt-1 block text-sm text-[var(--dim)]">{desc}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h2 className="font-bold">Your path: Foundation → Core → Advanced</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Weeks 1–5 build the base, 6–12 are the SOC job itself, 13–14 go full advanced:
          threat hunting, Sigma &amp; YARA, malware triage, DFIR, AD attack detection, EDR and
          cloud IR. Every lesson starts in simple English with a real-life example, then the
          technical part, a step-by-step lab, and questions with hints.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {(
            [
              [networkingImg, "Foundation", "Illustration of routers, laptops and servers connected around a glowing globe"],
              [heroSoc, "Core", "Illustration of a SOC analyst at security dashboards"],
              [huntingImg, "Advanced", "Illustration of a threat hunter with a flashlight finding hidden malware"],
            ] as const
          ).map(([src, label, alt]) => (
            <figure key={label} className="relative overflow-hidden rounded-2xl">
              <img src={src} alt={alt} className="h-24 w-full object-cover sm:h-32" loading="lazy" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 pt-5 pb-1.5 text-xs font-bold text-white">
                {label}
              </figcaption>
            </figure>
          ))}
        </div>
        <ul className="mt-4 space-y-2">
          {(["Foundation", "Core", "Advanced"] as Level[]).map((level) => {
            const topics = ALL_TOPICS.filter((t) => topicLevel(t.id) === level);
            const done = topics.filter((t) => doneSet.has(t.id)).length;
            const levelPct = topics.length ? Math.round((done / topics.length) * 100) : 0;
            return (
              <li key={level}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <LevelPill level={level} />
                  <span className="font-mono text-xs text-[var(--dim)]">
                    {done}/{topics.length} lessons · {levelPct}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${levelPct}%`, background: LEVEL_COLOR[level] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <label className="mt-4 block">
          <span className="sr-only">Search lessons</span>
          <input
            type="search"
            aria-label="Search lessons"
            value={query}
            onChange={(e) => props.onQueryChange(e.target.value)}
            placeholder="Search lessons — try Sigma, Kerberoasting, KQL, DFIR…"
            className="w-full rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter lessons by level">
          {(["All", "Foundation", "Core", "Advanced"] as const).map((level) => (
            <button
              key={level}
              type="button"
              aria-label={`Show ${level} lessons`}
              aria-pressed={levelFilter === level}
              onClick={() => setLevelFilter(level)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                levelFilter === level
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "text-[var(--dim)] ring-1 ring-[var(--border)]"
              }`}
            >
              {level}
            </button>
          ))}
        </div>
        {(query.trim() || levelFilter !== "All") && (
          <SearchResults
            query={query}
            levelFilter={levelFilter}
            doneSet={doneSet}
            bossPassedWeeks={props.bossPassedWeeks}
            onSelectLesson={props.onSelectLesson}
          />
        )}
      </div>

      <h2 className="pt-1 text-xl font-bold">Course modules — {WEEKS.length} weeks</h2>
      <p className="-mt-2 flex items-center gap-2 text-sm text-[var(--dim)]">
        <LockIcon className="h-4 w-4 shrink-0" />
        Modules unlock one by one: finish every lesson in a week, then defeat its Knowledge Check — Boss Quiz (need 80%, 16/20)
        to unlock the next week and earn the module badge.
      </p>
      <div className="grid items-start gap-3 xl:grid-cols-2">
        {WEEKS.map((w) => {
          const doneCount = w.topics.filter((t) => doneSet.has(t.id)).length;
          if (!isWeekUnlocked(w, doneSet, props.bossPassedWeeks)) {
            return (
              <LockedModuleCard
                key={w.week}
                week={w}
                id={`module-week-${w.week}`}
                doneSet={doneSet}
                bossPassedWeeks={props.bossPassedWeeks}
              />
            );
          }
          const isCurrent = frontierWeek(doneSet, props.bossPassedWeeks)?.week === w.week;
          const lessonsComplete = doneCount === w.topics.length;
          const complete = isModuleComplete(w, doneSet, props.bossPassedWeeks);
          const bossReady = lessonsComplete && !props.bossPassedWeeks.has(w.week);
          return (
            <details
              key={w.week}
              id={`module-week-${w.week}`}
              open={isCurrent}
              className={`scroll-mt-24 rounded-2xl bg-[var(--surface)] ring-1 ${isCurrent ? "ring-2 ring-[var(--accent)]" : "ring-[var(--border)]"}`}
            >
              <summary
                aria-label={`Module week ${w.week}: ${w.title}, ${doneCount} of ${w.topics.length} lessons done`}
                className="cursor-pointer list-none px-4 py-3.5 [&::-webkit-details-marker]:hidden"
              >
                <WeekBanner
                  week={w.week}
                  title={w.title}
                  pct={Math.round((doneCount / w.topics.length) * 100)}
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--dim)]">
                      WEEK {w.week} · {w.phase.toUpperCase()} <LevelPill level={w.level} />
                      {isCurrent && (
                        <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 font-sans font-bold text-[var(--on-accent)]">
                          ▶ You are here
                        </span>
                      )}
                      {complete && (
                        <span className="rounded-full px-2 py-0.5 font-sans font-bold text-[var(--green)] ring-1 ring-[var(--border)]">
                          ✓ Completed · boss defeated
                        </span>
                      )}
                      {bossReady && (
                        <span className="rounded-full bg-[var(--red)] px-2 py-0.5 font-sans font-bold text-white">
                          📝 Knowledge Check — Boss Quiz ready
                        </span>
                      )}
                    </p>
                    <p className="font-semibold">{w.title}</p>
                    <p className="text-sm text-[var(--dim)]">{w.focus}</p>
                    {isCurrent && (
                      <p className="mt-1 font-mono text-xs font-semibold text-[var(--accent)]">
                        {bossReady
                          ? `Lessons done · beat the boss to unlock Week ${w.week + 1}`
                          : `In progress · ${doneCount}/${w.topics.length} lessons done`}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-[var(--dim)]">
                      {BOSS_NAMES[w.week]?.glyph} Boss: {BOSS_NAMES[w.week]?.name} —{" "}
                      {props.bossPassedWeeks.has(w.week)
                        ? `defeated ✓ best ${props.bossByWeek.get(w.week)?.bestScore ?? ""}/20`
                        : "not defeated yet"}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 font-mono text-xs ring-1 ring-[var(--border)]"
                    style={{ color: complete ? "var(--green)" : undefined }}
                  >
                    {complete ? "✓ " : ""}
                    {doneCount}/{w.topics.length}
                  </span>
                </div>
              </summary>
              <ul className="space-y-1 px-3 pb-3">
                {w.topics.map((t, i) => {
                  const done = doneSet.has(t.id);
                  const isNext = nextTopic?.id === t.id;
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-label={`Open lesson ${i + 1} of week ${w.week}: ${t.title}${done ? ", completed" : ""}`}
                        onClick={() => props.onSelectLesson(t.id)}
                        className="flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-[var(--surface-2)]"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs ring-1 ring-[var(--border)]"
                          style={{
                            color: done ? "var(--green)" : isNext ? "var(--accent)" : "var(--dim)",
                          }}
                        >
                          {done ? "✓" : i + 1}
                        </span>
                        <span className="min-w-0">
                          <span className={done ? "text-[var(--dim)]" : "font-medium"}>
                            {t.title}
                            {isNext ? (
                              <span className="ml-2 font-mono text-xs text-[var(--accent)]">
                                NEXT
                              </span>
                            ) : null}{" "}
                            {topicLevel(t.id) !== w.level ? (
                              <LevelPill level={topicLevel(t.id)} />
                            ) : null}
                          </span>
                          <span className="block text-sm text-[var(--dim)]">{t.detail}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="px-3 pb-3">
                <BossStatusCard
                  week={w.week}
                  lessonsDone={doneCount}
                  lessonsTotal={w.topics.length}
                  bestScore={props.bossByWeek.get(w.week)?.bestScore ?? null}
                  passed={props.bossPassedWeeks.has(w.week)}
                  attempts={props.bossByWeek.get(w.week)?.attempts ?? 0}
                  seenCount={props.bossSeenByWeek.get(w.week)?.size ?? 0}
                  onFight={() => props.onFightBoss(w.week)}
                />
              </div>
              {w.resource && (
                <div className="px-4 pb-4">
                  <a
                    href={w.resource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-[var(--surface-2)] px-3 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-[var(--accent)]">
                      {w.resource.label} ↗
                    </span>
                    <span className="block text-[var(--dim)]">{w.resource.note}</span>
                  </a>
                </div>
              )}
            </details>
          );
        })}
      </div>

      <h3 className="pt-2 text-lg font-bold">Free courses &amp; platforms</h3>
      <p className="-mt-2 text-sm text-[var(--dim)]">
        Use these alongside the lessons — free first, paid only if you still want more.
      </p>
      <ul className="space-y-2">
        {RESOURCES.map((r) => (
          <li key={r.url}>
            <a
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)]"
            >
              <span className="font-semibold text-[var(--accent)]">{r.label} ↗</span>
              <span className="block text-sm text-[var(--dim)]">{r.note}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SearchResults(props: {
  query: string;
  levelFilter: Level | "All";
  doneSet: Set<string>;
  bossPassedWeeks: Set<number>;
  onSelectLesson: (id: string | null) => void;
}) {
  const [lockedMsgId, setLockedMsgId] = useState<string | null>(null);
  const q = props.query.trim().toLowerCase();
  const matches = ALL_TOPICS.filter((t) => {
    if (props.levelFilter !== "All" && topicLevel(t.id) !== props.levelFilter) return false;
    if (!q) return true;
    const week = WEEKS.find((w) => w.topics.some((x) => x.id === t.id));
    return `${t.title} ${t.detail} ${week?.title ?? ""}`.toLowerCase().includes(q);
  });
  const crossCourse = q ? searchCatalog(q).filter((l) => l.course !== "soc") : [];
  if (matches.length === 0 && crossCourse.length === 0) {
    return (
      <p className="mt-3 text-sm text-[var(--dim)]">
        No lessons match. Try “Sigma”, “phishing”, “Kerberos”, or clear the level filter.
      </p>
    );
  }
  return (
    <>
    <ul className="mt-3 space-y-1" aria-label={`${matches.length} matching lessons`}>
      {matches.slice(0, 30).map((t) => {
        const week = WEEKS.find((w) => w.topics.some((x) => x.id === t.id));
        const done = props.doneSet.has(t.id);
        const locked = week ? !isWeekUnlocked(week, props.doneSet, props.bossPassedWeeks) : false;
        return (
          <li key={t.id}>
            <button
              type="button"
              aria-label={
                locked && week
                  ? `Lesson locked: ${t.title}. ${unlockRequirement(week, props.doneSet, props.bossPassedWeeks)}.`
                  : `Open lesson: ${t.title}${done ? ", completed" : ""}`
              }
              onClick={() =>
                locked ? setLockedMsgId((cur) => (cur === t.id ? null : t.id)) : props.onSelectLesson(t.id)
              }
              className={`flex w-full items-start justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-[var(--surface-2)] ${locked ? "opacity-60" : ""}`}
            >
              <span className="min-w-0">
                <span className={done || locked ? "text-[var(--dim)]" : "font-medium"}>
                  {done ? "✓ " : ""}
                  {t.title}
                </span>
                <span className="block text-sm text-[var(--dim)]">
                  {week ? `Week ${week.week} · ${week.title}` : ""}
                  {locked && week ? ` · 🔒 ${unlockRequirement(week, props.doneSet, props.bossPassedWeeks)}` : ""}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {locked && <LockIcon className="h-4 w-4 text-[var(--dim)]" />}
                <LevelPill level={topicLevel(t.id)} />
              </span>
            </button>
            {locked && week && lockedMsgId === t.id && (
              <p role="status" className="pop-in mx-2 mb-2 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm leading-relaxed">
                {lockedMessage(week, props.doneSet, props.bossPassedWeeks)}
              </p>
            )}
          </li>
        );
      })}
      {matches.length > 30 && (
        <li className="px-2 pt-1 text-sm text-[var(--dim)]">
          Showing first 30 of {matches.length} — refine your search.
        </li>
      )}
    </ul>
    {crossCourse.length > 0 && (
      <div className="mt-4">
        <h3 className="text-sm font-bold">🔗 Same topic in other courses — bound together</h3>
        <ul className="mt-2 space-y-1" aria-label="Matching lessons in other courses">
          {crossCourse.slice(0, 12).map((l) => (
            <li key={l.id}>
              <a href={l.path} aria-label={`Open lesson: ${l.title} in ${l.courseLabel}`}
                className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-[var(--surface-2)]">
                <span className="min-w-0">
                  <span className="font-medium">{l.title}</span>
                  <span className="block text-sm text-[var(--dim)]">{l.courseLabel} · {l.section}</span>
                </span>
                <span className="shrink-0 text-sm font-bold text-[var(--accent)]">Open →</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    )}
    </>
  );
}

function QuestionBlock(props: {
  title: string;
  question: string;
  originalQuestion?: string;
  answer?: string;
  hint: string;
  label: string;
}) {
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  return (
    <>
      <h3 className="mt-6 font-bold">{props.title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed font-medium">{props.question}</p>
      {props.originalQuestion && props.originalQuestion !== props.question && (
        <p className="mt-1 text-sm text-[var(--dim)]">
          <span className="font-semibold">How an interviewer may ask it: </span>
          {props.originalQuestion}
        </p>
      )}
      <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
        <span className="font-semibold text-[var(--accent)]">Simple meaning: </span>
        {simpleMeaning(props.question)}
      </p>
      <p className="mt-2 text-sm text-[var(--dim)]">
        First try to answer out loud in your own simple words. Use the hint if you get stuck.
        Then check the answer.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {!showHint && (
          <button
            type="button"
            aria-label={`Show hint for ${props.label}`}
            onClick={() => setShowHint(true)}
            className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
          >
            💡 Show hint
          </button>
        )}
        {props.answer && !showAnswer && (
          <button
            type="button"
            aria-label={`Show answer for ${props.label}`}
            onClick={() => setShowAnswer(true)}
            className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
          >
            Show answer
          </button>
        )}
      </div>
      {showHint && (
        <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
          <span className="font-semibold text-[var(--amber)]">Hint: </span>
          {props.hint}
        </p>
      )}
      {props.answer && showAnswer && (
        <div className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
          <p>
            <span className="font-semibold text-[var(--green)]">Simple answer: </span>
            {simpleAnswer(props.answer)}
          </p>
          <p className="mt-2">
            <span className="font-semibold">Technical answer (say this in the interview): </span>
            {props.answer}
          </p>
        </div>
      )}
    </>
  );
}

function LabSteps(props: { guide: SimpleGuide; goal: string; topicTitle: string }) {
  const { guide } = props;
  const [checked, setChecked] = useState<boolean[]>(() => guide.steps.map(() => false));
  const doneCount = checked.filter(Boolean).length;
  const stuck = stuckHelp(`${props.goal} ${guide.steps.join(" ")}`);
  return (
    <>
      <h3 className="mt-6 font-bold">Hands-on lab — step by step (90m block)</h3>
      <p className="mt-2 text-[15px] leading-relaxed">
        <span className="font-semibold">Your goal: </span>
        {props.goal}
      </p>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Do one step at a time. Tick the box when the step is done. {doneCount}/{guide.steps.length}{" "}
        steps done.
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div
          className="h-full rounded-full bg-[var(--green)] transition-all"
          style={{ width: `${guide.steps.length ? (doneCount / guide.steps.length) * 100 : 0}%` }}
        />
      </div>
      <ol className="mt-3 space-y-2">
        {guide.steps.map((step, i) => {
          const done = checked[i] ?? false;
          return (
            <li key={step}>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--surface-2)] px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={done}
                  aria-label={`Lab step ${i + 1} done: ${props.topicTitle}`}
                  onChange={(e) =>
                    setChecked((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--green)]"
                />
                <span className={`text-[15px] leading-relaxed ${done ? "text-[var(--dim)]" : ""}`}>
                  <span className="font-mono font-semibold text-[var(--accent)]">
                    Step {i + 1}.{" "}
                  </span>
                  {step}
                </span>
              </label>
            </li>
          );
        })}
      </ol>
      {doneCount === guide.steps.length && guide.steps.length > 0 && (
        <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] font-semibold text-[var(--green)]">
          🎉 Lab finished. Now answer the quiz below, then mark the lesson complete.
        </p>
      )}
      <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
        <span className="font-semibold text-[var(--green)]">✅ What you should see: </span>
        {guide.expect}
      </p>
      <details className="mt-3 rounded-xl ring-1 ring-[var(--border)]">
        <summary
          aria-label={`If you get stuck in lab: ${props.topicTitle}`}
          className="cursor-pointer list-none px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden"
        >
          🛟 If you get stuck — tap here
        </summary>
        <ul className="space-y-2 px-4 pb-4">
          {stuck.map((tip) => (
            <li key={tip} className="flex gap-2.5 text-[15px] leading-relaxed">
              <span aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--amber)]">
                ▸
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

function LessonView(props: {
  topic: Topic;
  flagsDone: string[];
  done: boolean;
  doneSet: Set<string>;
  bossPassedWeeks: Set<number>;
  onFightBoss: (week: number) => void;
  onBack: () => void;
  onSelectLesson: (id: string | null) => void;
  onToggleDone: (topicId: string, done: boolean) => void;
  onOpenTerminal: (kind: TerminalKind) => void;
}) {
  const { topic } = props;
  const [lockedNavMsg, setLockedNavMsg] = useState("");
  const lesson = LESSONS[topic.id];
  const example = EXAMPLES[topic.id];
  const answer = ANSWERS[topic.id];
  const advanced = ADVANCED[topic.id];
  const guide = SIMPLE[topic.id];
  const level = topicLevel(topic.id);
  const week = WEEKS.find((w) => w.topics.some((t) => t.id === topic.id));
  const index = ALL_TOPICS.findIndex((t) => t.id === topic.id);
  const prev = index > 0 ? ALL_TOPICS[index - 1] : undefined;
  const next = index >= 0 && index < ALL_TOPICS.length - 1 ? ALL_TOPICS[index + 1] : undefined;
  const glossary = glossaryFor(
    [
      topic.title,
      topic.detail,
      ...(lesson?.points ?? []),
      lesson?.lab ?? "",
      lesson?.check ?? "",
      ...(advanced?.deep ?? []),
    ].join(" "),
  );

  return (
    <section className="mt-6 space-y-4">
      <button
        type="button"
        aria-label="Back to all lessons"
        onClick={props.onBack}
        className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
      >
        ← All lessons
      </button>

      <article className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
          {week ? `Week ${week.week} · ${week.title} · ` : ""}Lesson {index + 1} of{" "}
          {ALL_TOPICS.length}
        </p>
        <h2 className="mt-1 text-2xl font-bold">{topic.title}</h2>
        <p className="mt-1 text-[var(--dim)]">{topic.detail}</p>
        <p className="mt-3 flex flex-wrap items-center gap-2">
          <LevelPill level={level} />
          <span className="font-mono text-xs text-[var(--dim)]">
            90m learn · 90m lab · 30m revise
          </span>
        </p>

        <RoomHeader course="soc" lessonId={topic.id} title={topic.title} done={props.done} levelHint={level} />
        <FlagForLesson lessonId={topic.id} flagsDone={props.flagsDone} />

        {guide && (
          <div className="mt-5 rounded-2xl bg-[var(--surface-2)] px-4 py-4">
            <h3 className="font-bold">🌱 Explain like I'm new — read this first</h3>
            <p className="mt-2 text-[15px] leading-relaxed">{guide.simple}</p>
            <p className="mt-2 text-[15px] leading-relaxed">
              <span className="font-semibold text-[var(--accent)]">Real-life example: </span>
              {guide.analogy}
            </p>
          </div>
        )}

        {week && <LessonVideos week={week.week} />}
        <LessonDiagram topicId={topic.id} />

        {glossary.length > 0 && (
          <div className="mt-4">
            <h3 className="font-bold">📖 Hard words in this lesson — simple meanings</h3>
            <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {glossary.map(({ term, meaning }) => (
                <div key={term} className="rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">
                  <dt className="inline font-semibold">{term}: </dt>
                  <dd className="inline text-[var(--dim)]">{meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {lesson ? (
          <>
            <h3 className="mt-6 font-bold">Now the technical part — key concepts (90m block)</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              You already know the simple idea above. These points add the exact technical words
              interviewers use.
            </p>
            <ul className="mt-2 space-y-2.5">
              {lesson.points.map((point) => (
                <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed">
                  <span aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]">
                    ▸
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            {example && (
              <>
                <h3 className="mt-6 font-bold">Example / commands — type these exactly</h3>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-[var(--surface-2)] px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
                  {example}
                </pre>
              </>
            )}

            {guide ? (
              <LabSteps guide={guide} goal={lesson.lab} topicTitle={topic.title} />
            ) : (
              <>
                <h3 className="mt-6 font-bold">Hands-on lab — do this (90m block)</h3>
                <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
                  {lesson.lab}
                </p>
              </>
            )}

            {(() => {
              const term = terminalForTopic(topic.id);
              if (!term) return null;
              return (
                <div className="mt-6 rounded-2xl bg-[#0b1220] px-4 py-4 text-white">
                  <h3 className="font-bold">⌨️ Practise in the built-in {term.label}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-[#c7d5ea]">{term.why}</p>
                  <button
                    type="button"
                    aria-label={`Open built-in ${term.label} for lesson: ${topic.title}`}
                    onClick={() => props.onOpenTerminal(term.kind)}
                    className="mt-3 min-h-11 rounded-full bg-[#22d3ee] px-5 py-2.5 font-bold text-[#06222b]"
                  >
                    Open terminal &amp; missions →
                  </button>
                </div>
              );
            })()}

            <QuestionBlock
              title="Quiz — check yourself (30m revise)"
              question={SIMPLE_QUESTIONS[topic.id]?.[0] ?? lesson.check}
              originalQuestion={lesson.check}
              answer={answer}
              hint={hintFrom(lesson.points[0], guide?.simple ?? topic.detail)}
              label={`quiz: ${topic.title}`}
            />
          </>
        ) : (
          <p className="mt-4 text-[var(--dim)]">Lesson notes for this topic are not added yet.</p>
        )}

        {advanced && (
          <>
            <h3 className="mt-7 font-bold">
              Advanced deep-dive{" "}
              <span className="font-mono text-xs font-normal" style={{ color: LEVEL_COLOR[level] }}>
                {level.toUpperCase()}
              </span>
            </h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Same topic, deeper level. Read slowly — use the hard-words box above when a word is
              new.
            </p>
            <ul className="mt-2 space-y-2.5">
              {advanced.deep.map((point) => (
                <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed">
                  <span aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: LEVEL_COLOR[level] }}>
                    ◆
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <h3 className="mt-6 font-bold">Real SOC scenario — story from the job</h3>
            <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
              {advanced.scenario}
            </p>

            <h3 className="mt-6 font-bold">Detection logic — how you would catch it</h3>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-[var(--surface-2)] px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">
              {advanced.detection}
            </pre>

            <h3 className="mt-6 font-bold">Analyst pitfall — common mistake</h3>
            <p className="mt-2 text-[15px] leading-relaxed">
              <span className="font-semibold text-[var(--amber)]">Watch out: </span>
              {advanced.pitfall}
            </p>

            <QuestionBlock
              title="Advanced interview question"
              question={SIMPLE_QUESTIONS[topic.id]?.[1] ?? advanced.interviewQ}
              originalQuestion={advanced.interviewQ}
              answer={advanced.interviewA}
              hint={hintFrom(advanced.deep[0], guide?.simple ?? topic.detail)}
              label={`advanced interview question: ${topic.title}`}
            />
          </>
        )}

        {props.done && week && week.topics.every((t) => props.doneSet.has(t.id)) && (
          <div className="pop-in mt-6 rounded-2xl bg-[var(--surface-2)] px-4 py-4 text-center">
            {props.bossPassedWeeks.has(week.week) ? (
              <p className="font-bold text-[var(--green)]">
                🏆 Week {week.week} module complete — boss defeated!
                {WEEKS.some((w) => w.week === week.week + 1)
                  ? ` 🔓 Week ${week.week + 1} is unlocked!`
                  : " 🎓 Whole course complete!"}
              </p>
            ) : (
              <>
                <p className="font-bold">
                  🎉 All Week {week.week} lessons done! One last step: defeat{" "}
                  {BOSS_NAMES[week.week]?.glyph} {BOSS_NAMES[week.week]?.name} (need 80%, 16/20) to unlock
                  Week {week.week + 1}, earn the module badge and +150 XP.
                </p>
                <button
                  type="button"
                  aria-label={`Fight the week ${week.week} boss now`}
                  onClick={() => props.onFightBoss(week.week)}
                  className="boss-cta mt-3 min-h-11 rounded-full bg-[var(--red)] px-6 py-3 font-bold text-white"
                >
                  📝 Start Knowledge Check — Boss Quiz
                </button>
              </>
            )}
          </div>
        )}
        <button
          type="button"
          aria-label={
            props.done ? `Mark lesson not done: ${topic.title}` : `Mark lesson done: ${topic.title}`
          }
          onClick={() => props.onToggleDone(topic.id, !props.done)}
          className={
            props.done
              ? "mt-6 w-full rounded-full py-3 font-semibold text-[var(--green)] ring-1 ring-[var(--border)]"
              : "mt-6 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)]"
          }
        >
          {props.done ? "✓ Completed (+50 XP earned) — tap to undo" : "Mark lesson complete ✓ (+50 XP)"}
        </button>
      </article>

      <RelatedLessons lessonId={topic.id} doneSet={props.doneSet} />
      {lockedNavMsg && (
        <p role="status" className="pop-in rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed ring-1 ring-[var(--border)]">
          {lockedNavMsg}
        </p>
      )}
      <div className="flex gap-2">
        {prev ? (
          isTopicUnlocked(prev.id, props.doneSet, props.bossPassedWeeks) ? (
            <button
              type="button"
              aria-label={`Previous lesson: ${prev.title}`}
              onClick={() => props.onSelectLesson(prev.id)}
              className="flex-1 rounded-full px-4 py-3 text-sm font-semibold ring-1 ring-[var(--border)]"
            >
              ← {prev.title}
            </button>
          ) : (
            <button
              type="button"
              aria-label={`Previous lesson locked: ${prev.title}. Complete the previous module to unlock.`}
              onClick={() => {
                const w = weekOfTopic(prev.id);
                if (w) setLockedNavMsg(lockedMessage(w, props.doneSet, props.bossPassedWeeks));
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-[var(--dim)] opacity-70 ring-1 ring-[var(--border)]"
            >
              <LockIcon className="h-4 w-4 shrink-0" /> {prev.title}
            </button>
          )
        ) : (
          <span className="flex-1" />
        )}
        {next &&
          (isTopicUnlocked(next.id, props.doneSet, props.bossPassedWeeks) ? (
            <button
              type="button"
              aria-label={`Next lesson: ${next.title}`}
              onClick={() => props.onSelectLesson(next.id)}
              className="flex-1 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--on-accent)]"
            >
              {next.title} →
            </button>
          ) : (
            <button
              type="button"
              aria-label={`Next lesson locked: ${next.title}. Finish Week ${week?.week ?? ""} lessons and defeat its boss to unlock the next module.`}
              onClick={() => {
                const w = weekOfTopic(next.id);
                if (w) setLockedNavMsg(lockedMessage(w, props.doneSet, props.bossPassedWeeks));
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 py-3 text-sm font-semibold text-[var(--dim)] ring-1 ring-[var(--border)]"
            >
              <LockIcon className="h-4 w-4 shrink-0" />
              {next.title} — finish Week {week?.week} + beat its boss to unlock
            </button>
          ))}
      </div>
    </section>
  );
}

/* ---------- Logged-out page: branches only, content after login ----------
   Amith's rule (2026-12-31): the login page shows ONLY three course cards
   (SOC Analyst + Bug Bounty + Career Skills) — no SOC/Bug Bounty course content, lesson
   or week lists. Tapping a branch goes to login/register. Public
   certificate verification (?verify=) still works without login. */
function LoggedOutShell(props: {
  authView: "login" | "register" | "forgot" | null;
  authMessage: string;
  onAuthView: (mode: "login" | "register" | "forgot" | null, message?: string) => void;
  onAuthed: (token: string, user: AuthUser, isNew: boolean) => void;
}) {
  const verifyId = new URLSearchParams(window.location.search).get("verify") ?? undefined;
  const [menuOpen, setMenuOpen] = useState(false);
  const [showVerify, setShowVerify] = useState(Boolean(verifyId) || window.location.pathname === "/verify");
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; };
  }, [menuOpen]);
  const requireLogin = (what: string, pendingTab?: string) => {
    if (pendingTab) window.sessionStorage.setItem("csa-pending-tab", pendingTab);
    setMenuOpen(false);
    setShowVerify(false);
    props.onAuthView("login", `🔒 Login to start learning — ${what} opens after login, so your progress is saved only for you.`);
  };
  const openVerify = () => {
    setMenuOpen(false);
    props.onAuthView(null);
    setShowVerify(true);
    setTimeout(() => document.getElementById("verify-certificate")?.scrollIntoView({ behavior: "smooth" }), 50);
  };
  const goHome = () => { setMenuOpen(false); setShowVerify(false); props.onAuthView(null); };
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_12px_rgba(11,18,32,0.08)]">
        <div className="pt-safe">
          <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center gap-2 px-4 sm:gap-3">
            <button type="button" aria-label="Cyber Sec Academy — home"
              onClick={goHome} className="flex min-w-0 items-center gap-2.5 text-left">
              <BrandLockup subtitle="Cyber Security · SOC + Bug Bounty" />
            </button>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <button type="button" aria-label="Login to your account" onClick={() => props.onAuthView("login")}
                className="min-h-11 rounded-full px-3 py-2 text-sm font-bold ring-1 ring-[var(--border)] sm:px-4 sm:text-base">Login</button>
              <button type="button" aria-label="Register a free account" onClick={() => props.onAuthView("register")}
                className="hidden min-h-11 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--on-accent)] min-[430px]:block sm:px-4 sm:text-base">Register</button>
              <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen} aria-haspopup="dialog" aria-controls="main-menu-panel"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] text-2xl ring-1 ring-[var(--border)] hover:ring-2 hover:ring-[var(--accent)]">
                <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
              </button>
            </div>
          </div>
          {menuOpen && (
            <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Main menu">
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}
                className="menu-backdrop absolute inset-0 h-full w-full cursor-default bg-black/50" />
              <nav id="main-menu-panel" aria-label="Main menu"
                className="menu-drawer absolute top-0 right-0 flex h-full w-[min(24rem,92vw)] flex-col overflow-y-auto bg-[var(--surface)] shadow-2xl">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
                  <BrandLockup subtitle="Cyber Security · SOC + Bug Bounty" logoClassName="h-9 w-9" nameClassName="text-[15px]" />
                  <button type="button" aria-label="Close menu" autoFocus onClick={() => setMenuOpen(false)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ring-1 ring-[var(--border)]">✕</button>
                </div>
                <div className="px-4 py-3 pb-safe">
                  <p className="rounded-2xl bg-[var(--surface-2)] px-3.5 py-3 text-sm">
                    🔒 Course content opens after login, so your progress is saved only for you.
                  </p>
                  <div className="mt-3 grid gap-2">
                    <button type="button" onClick={() => requireLogin("SOC Analyst")} aria-label="SOC Analyst. Login to open"
                      className="min-h-11 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-left font-semibold ring-1 ring-[var(--border)]">🛡️ SOC Analyst</button>
                    <button type="button" onClick={() => requireLogin("Bug Bounty")} aria-label="Bug Bounty. Login to open"
                      className="min-h-11 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-left font-semibold ring-1 ring-[var(--border)]">🐞 Bug Bounty</button>
                    <button type="button" onClick={() => requireLogin("Career Skills", "careers")} aria-label="Career Skills. Login to open"
                      className="min-h-11 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-left font-semibold ring-1 ring-[var(--border)]">💼 Career Skills</button>
                    <button type="button" onClick={openVerify} aria-label="Verify a certificate"
                      className="min-h-11 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-left font-semibold ring-1 ring-[var(--border)]">🏅 Verify certificate</button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" aria-label="Login to your account" aria-current={props.authView === "login" ? "page" : undefined}
                      onClick={() => { setMenuOpen(false); props.onAuthView("login"); }}
                      className={`rounded-full py-2.5 font-bold ring-1 ring-[var(--border)] ${props.authView === "login" ? "bg-[var(--accent)] text-[var(--on-accent)]" : ""}`}>Login</button>
                    <button type="button" aria-label="Register a free account" aria-current={props.authView === "register" ? "page" : undefined}
                      onClick={() => { setMenuOpen(false); props.onAuthView("register"); }}
                      className={`rounded-full py-2.5 font-bold ${props.authView === "register" ? "ring-2 ring-[var(--accent)]" : ""} bg-[var(--accent)] text-[var(--on-accent)]`}>Register free</button>
                  </div>
                  <button type="button" aria-label="Forgot password? Reset it with an email code or your recovery code"
                    onClick={() => { setMenuOpen(false); props.onAuthView("forgot"); }}
                    className="mt-2 w-full rounded-full py-2.5 font-semibold text-[var(--dim)] ring-1 ring-[var(--border)]">Forgot password?</button>
                </div>
              </nav>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4">
        {props.authView ? (
          <AuthPage
            mode={props.authView}
            message={props.authMessage || undefined}
            onModeChange={(mode, message) => props.onAuthView(mode, message)}
            onAuthed={props.onAuthed}
            onBack={goHome}
          />
        ) : (
          <section className="mt-10 space-y-5 pb-14">
            {props.authMessage && (
              <p role="status" className="rounded-xl bg-[var(--surface)] px-4 py-3 text-sm font-semibold ring-1 ring-[var(--border)]">{props.authMessage}</p>
            )}
            {showVerify && <div id="verify-certificate"><VerifyCertificate initialId={verifyId} /></div>}
            <div className="text-center">
              <h1 className="text-3xl font-bold sm:text-5xl">Cyber Sec Academy</h1>
              <p className="mt-2 text-[15px] text-[var(--dim)]">Cyber Security in simple English. Pick your course — content opens after login.</p>
            </div>
            <div className="grid items-stretch gap-3 sm:grid-cols-3">
              <button type="button" aria-label="SOC Analyst. Login to start" onClick={() => requireLogin("SOC Analyst")}
                className="rounded-3xl bg-[var(--surface)] p-6 text-left ring-2 ring-[var(--accent)]">
                <span className="text-4xl" aria-hidden="true">🛡️</span>
                <span className="mt-2 block text-xl font-bold">SOC Analyst</span>
                <span className="mt-1 block text-sm text-[var(--dim)]">Blue Team defence — login to open the course.</span>
                <span className="mt-4 inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]">Login to start ▶</span>
              </button>
              <button type="button" aria-label="Bug Bounty. Login to start" onClick={() => requireLogin("Bug Bounty")}
                className="rounded-3xl bg-[var(--surface)] p-6 text-left ring-2 ring-[var(--green)]">
                <span className="text-4xl" aria-hidden="true">🐞</span>
                <span className="mt-2 block text-xl font-bold">Bug Bounty</span>
                <span className="mt-1 block text-sm text-[var(--dim)]">Legal scope-only web security — login to open the course.</span>
                <span className="mt-4 inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]">Login to start ▶</span>
              </button>
              <button type="button" aria-label="Career Skills. Login to start" onClick={() => requireLogin("Career Skills", "careers")}
                className="logged-out-career-card h-full rounded-3xl bg-[var(--surface)] p-6 text-left ring-2 ring-violet-400">
                <span className="text-4xl" aria-hidden="true">💼</span>
                <span className="mt-2 block text-xl font-bold">Career Skills</span>
                <span className="mt-1 block text-sm text-[var(--dim)]">Choose your career path — login to open all paths.</span>
                <span className="mt-4 inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]">Login to start ▶</span>
              </button>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button type="button" aria-label="Register a free account" onClick={() => props.onAuthView("register")}
                className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">Register free 🚀</button>
              <button type="button" aria-label="Login and continue learning" onClick={() => props.onAuthView("login")}
                className="min-h-12 rounded-full px-6 py-3 font-bold ring-1 ring-[var(--border)]">Login — continue ▶</button>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
          <BrandLockup subtitle="Cyber Security · SOC + Bug Bounty" logoClassName="h-9 w-9" nameClassName="text-[15px]" />
          <nav aria-label="Footer menu" className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <button type="button" aria-label="Footer: login" onClick={() => props.onAuthView("login")} className="py-1 text-sm font-semibold text-[var(--dim)]">Login</button>
            <button type="button" aria-label="Footer: register" onClick={() => props.onAuthView("register")} className="py-1 text-sm font-semibold text-[var(--dim)]">Register</button>
            <button type="button" aria-label="Footer: forgot password" onClick={() => props.onAuthView("forgot")} className="py-1 text-sm font-semibold text-[var(--dim)]">Forgot password?</button>
            <button type="button" aria-label="Footer: verify certificate" onClick={openVerify} className="py-1 text-sm font-semibold text-[var(--dim)]">Verify certificate</button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
