/* Similar-lesson binding (Amith, 2026-12-31: "if anything is similar
   bind it" + "has i have already completed").
   Two kinds of binding, kept strictly separate:
   1. EQUIVALENT groups — truly the same starter lesson taught in more
      than one course (mostly the file-derived Pre Security / Cyber
      Security 101 / Jr Penetration Tester starters, plus a few Bug
      Bounty foundation starters). Completing one completes the bound
      equivalents on the server, XP is paid once for the whole group,
      and existing progress is bound retroactively on load.
   2. RELATED lessons — same topic, different depth (e.g. SOC SIEM vs
      Advanced SIEM). These are cross-links only; they never share
      completion or XP.
   Pure data/logic: used by the client UI and by server actions. */
import { WEEKS } from "./curriculum";
import { BB_WEEKS } from "./bugbounty-data";
import { BB_ADV_MODULES } from "./bugbounty-advanced-data";
import { BB_ADV_EXTRA_LESSONS } from "./bugbounty-advanced-lessons";
import { PS_LESSONS, PS_MODULES } from "./presecurity-data";
import { CS101_LESSONS, CS101_SECTIONS } from "./cs101-data";
import { CAREER_PATHS } from "./career-data";
import { ADV_MODULES, ADV_MODULE_LESSONS } from "./advanced-level-data";

export interface CatalogLesson {
  id: string;
  course: string; // course key, e.g. "soc", "bugbounty", "presecurity"
  courseLabel: string;
  section: string;
  title: string;
  desc: string;
  hash: string; // deep link that opens this lesson's content
  topics: string[];
}

/* ---------- topic taxonomy (related links + topic search) ---------- */
export const TOPICS: { id: string; label: string; pattern: RegExp }[] = [
  { id: "dns", label: "DNS", pattern: /\bdns\b|domain name/i },
  { id: "http-web", label: "HTTP & how websites work", pattern: /\bhttp\b|websites? work|web apps?|requests? and responses?|client-server|walking an application|modern web/i },
  { id: "networking", label: "Networking basics", pattern: /networking|osi|tcp\/ip|subnet|packets?|lan\b|ip addressing|ports? (&|and) protocols|dhcp|arp\b|nat\b/i },
  { id: "wireshark", label: "Wireshark & packet capture", pattern: /wireshark|tcpdump|pcap|capture/i },
  { id: "nmap-recon", label: "Recon & scanning", pattern: /nmap|recon|scanning|enumeration|asset discovery|content discovery|gobuster|fingerprint/i },
  { id: "linux", label: "Linux", pattern: /linux|bash|grep|awk|shells?\b/i },
  { id: "windows", label: "Windows", pattern: /windows|powershell|event (ids?|logs?|viewer)|registry|sysmon/i },
  { id: "active-directory", label: "Active Directory", pattern: /active directory|\bad\b|kerberos|ntlm|domain controller|golden ticket|dcsync/i },
  { id: "siem-logs", label: "SIEM & log analysis", pattern: /siem|splunk|\bspl\b|sentinel|\bkql\b|log (analysis|sources|search)|wazuh|sigma/i },
  { id: "detection", label: "Detection rules & tuning", pattern: /detection (rules?|engineering)|false positives?|tuning|yara/i },
  { id: "mitre-hunting", label: "MITRE ATT&CK & threat hunting", pattern: /mitre|att&ck|threat hunting|hunt(ing)?\b|kill chain/i },
  { id: "phishing-email", label: "Phishing & email security", pattern: /phishing|email (header|security|analysis)|spf|dkim|dmarc/i },
  { id: "malware", label: "Malware analysis", pattern: /malware|sandbox|static analysis|remnux|flare|capa\b|yara/i },
  { id: "incident-response", label: "Incident response & forensics", pattern: /incident response|forensics|dfir|triage|timeline|evidence|volatility/i },
  { id: "cloud", label: "Cloud security", pattern: /cloud|azure|aws|entra|s3\b|storage (exposure|account|hardening)/i },
  { id: "crypto", label: "Cryptography & hashing", pattern: /cryptograph|hashing|hashes|encryption|public key|pki|certificates? &|tls\b/i },
  { id: "passwords", label: "Passwords & authentication", pattern: /password|hydra|wordlists?|cracking|john the ripper|mfa\b|authentication|otp\b/i },
  { id: "access-control", label: "Access control & IDOR", pattern: /idor|access control|authori[sz]ation|bola\b/i },
  { id: "injection", label: "Injection (SQLi, XSS, SSRF)", pattern: /sql injection|sqli|\bxss\b|ssrf|injection|sqlmap/i },
  { id: "api-security", label: "API security", pattern: /api (security|pentesting|mapping|abuse|authentication)|graphql|mass assignment/i },
  { id: "burp", label: "Burp Suite", pattern: /burp|repeater|intruder/i },
  { id: "scope-reports", label: "Scope, permission & reports", pattern: /scope|permission|report writing|writing (a |clear |great )?reports?|disclosure|severity|cvss/i },
  { id: "business-logic", label: "Business logic & race conditions", pattern: /business logic|race conditions?|price|coupon|workflow skipping/i },
  { id: "owasp", label: "OWASP Top 10", pattern: /owasp/i },
  { id: "exploitation", label: "Exploitation & Metasploit", pattern: /metasploit|exploitation|meterpreter|payload|reverse shell|privilege escalation|privesc/i },
  { id: "python-js-sql", label: "Python, JavaScript & SQL basics", pattern: /python|javascript|database sql|sql basics|scripting/i },
  { id: "careers", label: "Careers in cyber", pattern: /careers? in cyber|build your career|soc analyst|resume|interview/i },
  { id: "defensive-offensive", label: "Defensive vs offensive security", pattern: /defensive security(?! tooling)|offensive security(?! tooling)|become a (hacker|defender)/i },
  { id: "search-skills", label: "Search skills", pattern: /search skills/i },
  { id: "soc-operations", label: "SOC operations & triage", pattern: /\bsoc\b|alert (triage|anatomy)|true (vs|positive)|escalation|edr\b/i },
  { id: "vuln-management", label: "Vulnerabilities & scanning tools", pattern: /vulnerabilit|cve-|scanning tools|nessus|patch/i },
  { id: "ai-security", label: "AI security", pattern: /\bai\b|llm|prompt injection|agent/i },
  { id: "devsecops", label: "DevSecOps & secure engineering", pattern: /devsecops|secure (sdlc|architecture|defaults)|threat modell?ing|zero trust|sast|dast/i },
  { id: "data-encoding", label: "Data representation & encoding", pattern: /data (representation|encoding)|base64|binary|hex|cyberchef|decode/i },
  { id: "computer-fundamentals", label: "Computer & OS fundamentals", pattern: /computer (system|types|fundamentals)|operating systems?|virtualisation|hypervisor|inside a computer/i },
  { id: "cia-controls", label: "CIA triad & security controls", pattern: /cia triad|security (principles|controls|solutions)|firewalls?|ids\b|least privilege/i },
];

function topicsFor(text: string): string[] {
  return TOPICS.filter((t) => t.pattern.test(text)).map((t) => t.id);
}

/* ---------- catalog of every lesson in every course ---------- */
function entry(
  id: string, course: string, courseLabel: string, section: string,
  title: string, desc: string, hash: string,
): CatalogLesson {
  // Topics from section + title only: long summaries match everything.
  return { id, course, courseLabel, section, title, desc, hash, topics: topicsFor(`${section} ${title}`) };
}

export const LESSON_CATALOG: CatalogLesson[] = [
  ...WEEKS.flatMap((w) => w.topics.map((t) =>
    entry(t.id, "soc", "SOC Analyst", `Week ${w.week} · ${w.title}`, t.title, t.detail, `#/soc-analyst/lesson/${t.id}`))),
  ...BB_WEEKS.flatMap((w) => w.lessons.map((l) =>
    entry(l.id, "bugbounty", "Bug Bounty", `Week ${w.week} · ${w.title}`, l.title, l.simple, `#/bug-bounty/lesson/${l.id}`))),
  ...BB_ADV_MODULES.map((m) =>
    entry(m.lesson.id, "bugbounty", "Bug Bounty · Advanced Real-Time", `Module ${m.num} · ${m.title}`, m.lesson.title, m.lesson.simple, `#/bug-bounty/lesson/${m.lesson.id}`)),
  ...Object.entries(BB_ADV_EXTRA_LESSONS).flatMap(([num, lessons]) => lessons.map((l) =>
    entry(l.id, "bugbounty", "Bug Bounty · Advanced Real-Time", `Module ${num}`, l.title, l.simple, `#/bug-bounty/lesson/${l.id}`))),
  ...PS_LESSONS.map((l) =>
    entry(l.id, "presecurity", "Pre Security",
      `Module ${l.module} · ${PS_MODULES.find((m) => m.num === l.module)?.title ?? ""}`,
      l.title, l.summary, `#/pre-security/lesson/${l.id}`)),
  ...CS101_LESSONS.map((l) =>
    entry(l.id, "cs101", "Cyber Security 101",
      `Module ${l.section} · ${CS101_SECTIONS.find((s) => s.num === l.section)?.title ?? ""}`,
      l.title, l.desc, `#/cyber-security-101/lesson/${l.id}`)),
  ...ADV_MODULES.flatMap((m) => (ADV_MODULE_LESSONS[m.id] ?? []).map((l) =>
    entry(l.id, "advanced", `Advanced · ${m.track === "soc" ? "SOC" : "Bug Bounty"}`, m.title, l.title, l.summary, `#/advanced/lesson/${l.id}`))),
  ...CAREER_PATHS.flatMap((p) => p.sections.flatMap((s) => s.lessons.map((l) =>
    entry(l.id, `career:${p.id}`, p.title, s.title, l.title, l.summary, `#/careers/${p.id}/lesson/${l.id}`)))),
];

export const CATALOG_BY_ID = new Map(LESSON_CATALOG.map((l) => [l.id, l]));

/* ---------- equivalent groups: same starter lesson, shared completion ----------
   Only truly equivalent starter lessons are bound here. Advanced/deeper
   lessons on the same topic stay related-links only. */
export interface BoundGroup { id: string; label: string; lessonIds: string[] }
export const BOUND_GROUPS: BoundGroup[] = [
  { id: "defensive-intro", label: "Defensive Security Intro", lessonIds: ["ps-m1t1", "cs101-s1t1", "career-jr-pentester-s1t2"] },
  { id: "offensive-intro", label: "Offensive Security Intro", lessonIds: ["ps-m1t2", "cs101-s1t2", "career-jr-pentester-s1t1"] },
  { id: "search-skills", label: "Search Skills", lessonIds: ["cs101-s1t3", "career-jr-pentester-s1t3"] },
  { id: "careers-intro", label: "Careers in Cyber", lessonIds: ["ps-m1t3", "cs101-s13t2"] },
  { id: "linux-cli-basics", label: "Linux CLI Basics", lessonIds: ["ps-m3t3", "cs101-s2t1"] },
  { id: "windows-basics", label: "Windows Basics", lessonIds: ["ps-m3t2", "cs101-s3t1"] },
  { id: "windows-cli", label: "Windows Command Line Basics", lessonIds: ["ps-m3t4", "cs101-s4t1"] },
  { id: "osi-model", label: "OSI Model Basics", lessonIds: ["ps-m5t3", "cs101-s5t1"] },
  { id: "crypto-basics", label: "Cryptography Basics", lessonIds: ["ps-m7t2", "cs101-s6t1"] },
  { id: "python-demo", label: "Python: Simple Demo", lessonIds: ["ps-m4t3", "career-jr-pentester-s16t1"] },
  { id: "javascript-demo", label: "JavaScript Basics", lessonIds: ["ps-m4t4", "cs101-s8t2"] },
  { id: "sql-basics", label: "SQL Basics", lessonIds: ["ps-m4t5", "cs101-s8t3"] },
  { id: "cloud-fundamentals", label: "Cloud Computing Fundamentals", lessonIds: ["ps-m2t5", "career-jr-pentester-s15t3"] },
  { id: "owasp-identity", label: "OWASP: Identity & Access Failures", lessonIds: ["cs101-s14t1", "career-jr-pentester-s10t1"] },
  { id: "owasp-design", label: "OWASP: Application Design Flaws", lessonIds: ["cs101-s14t2", "career-jr-pentester-s10t2"] },
  { id: "owasp-data", label: "OWASP: Insecure Data Handling", lessonIds: ["cs101-s14t3", "career-jr-pentester-s10t3"] },
  { id: "burp-basics", label: "Burp Suite Basics", lessonIds: ["cs101-s8t4", "career-jr-pentester-s6t1"] },
  { id: "metasploit-intro", label: "Metasploit Intro", lessonIds: ["cs101-s7t2", "career-jr-pentester-s12t1"] },
  { id: "hydra-basics", label: "Hydra Basics", lessonIds: ["cs101-s9t1", "career-jr-pentester-s11t2"] },
  { id: "content-discovery", label: "Content Discovery Basics", lessonIds: ["cs101-s9t2", "career-jr-pentester-s5t2"] },
  { id: "shells-basics", label: "Shells Basics", lessonIds: ["cs101-s9t3", "career-jr-pentester-s12t6"] },
  { id: "password-cracking", label: "Password Cracking Basics", lessonIds: ["cs101-s6t4", "career-jr-pentester-s11t4"] },
  { id: "nmap-basics", label: "Nmap Basics", lessonIds: ["cs101-s5t7", "career-jr-pentester-s4t2"] },
  { id: "ad-basics", label: "Active Directory Basics", lessonIds: ["cs101-s3t4", "career-jr-pentester-s14t1"] },
  { id: "idor-starter", label: "Access Control & IDOR Starter", lessonIds: ["bb-w2t4", "career-jr-pentester-s7t5"] },
  { id: "sqli-starter", label: "SQL Injection Starter", lessonIds: ["bb-w3t2", "career-jr-pentester-s7t1"] },
  { id: "xss-starter", label: "XSS Starter", lessonIds: ["bb-w3t1", "career-jr-pentester-s7t3"] },
  { id: "ssrf-starter", label: "SSRF Starter", lessonIds: ["bb-w3t4", "career-jr-pentester-s7t4"] },
  { id: "session-starter", label: "Session Management Starter", lessonIds: ["bb-w4t5", "career-jr-pentester-s8t1"] },
  { id: "scope-starter", label: "Scope & Permission Starter", lessonIds: ["bb-w1t2", "career-jr-pentester-s17t2"] },
  { id: "http-starter", label: "HTTP Request & Response Starter", lessonIds: ["ps-m6t2", "bb-w1t3"] },
  { id: "defender-role", label: "Defender / Blue Team Role", lessonIds: ["ps-m7t4", "career-jr-pentester-s15t5"] },
];

export const BOUND_GROUP_OF = new Map<string, BoundGroup>();
for (const g of BOUND_GROUPS) for (const id of g.lessonIds) BOUND_GROUP_OF.set(id, g);

/** Equivalent lessons bound to this one (shared completion). */
export function boundEquivalents(lessonId: string): CatalogLesson[] {
  const g = BOUND_GROUP_OF.get(lessonId);
  if (!g) return [];
  return g.lessonIds.filter((id) => id !== lessonId)
    .map((id) => CATALOG_BY_ID.get(id)).filter((l): l is CatalogLesson => !!l);
}

/** Related lessons in other courses (links only, no shared completion).
    Ranked by shared topics; equivalents excluded (shown separately);
    at most 2 per course so the list stays varied. */
export function relatedLessons(lessonId: string, limit = 6): CatalogLesson[] {
  const self = CATALOG_BY_ID.get(lessonId);
  if (!self || self.topics.length === 0) return [];
  const equivalents = new Set(boundEquivalents(lessonId).map((l) => l.id));
  const scored = LESSON_CATALOG
    .filter((l) => l.id !== lessonId && l.course !== self.course && !equivalents.has(l.id))
    .map((l) => ({ l, score: l.topics.filter((t) => self.topics.includes(t)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.l.title.localeCompare(b.l.title));
  const perCourse = new Map<string, number>();
  const out: CatalogLesson[] = [];
  for (const { l } of scored) {
    const n = perCourse.get(l.course) ?? 0;
    if (n >= 2) continue;
    perCourse.set(l.course, n + 1);
    out.push(l);
    if (out.length >= limit) break;
  }
  return out;
}

/** Cross-course search over titles, descriptions, sections and bound
    topic labels — searching "IDOR" or "DNS" finds every bound lesson. */
export function searchCatalog(query: string, limit = 24): CatalogLesson[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const topicLabels = new Map(TOPICS.map((t) => [t.id, t.label.toLowerCase()]));
  return LESSON_CATALOG
    .map((l) => {
      const hay = `${l.title} ${l.desc} ${l.section} ${l.courseLabel} ${l.topics.map((t) => topicLabels.get(t) ?? "").join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return null;
      const score = (l.title.toLowerCase().includes(q) ? 3 : 0)
        + (l.topics.some((t) => (topicLabels.get(t) ?? "").includes(q)) ? 2 : 0) + 1;
      return { l, score };
    })
    .filter((x): x is { l: CatalogLesson; score: number } => !!x)
    .sort((a, b) => b.score - a.score || a.l.title.localeCompare(b.l.title))
    .slice(0, limit)
    .map((x) => x.l);
}

/** Topic index: every topic with its bound lesson count across courses. */
export function topicIndex(): { id: string; label: string; count: number; courses: number }[] {
  return TOPICS.map((t) => {
    const lessons = LESSON_CATALOG.filter((l) => l.topics.includes(t.id));
    return { id: t.id, label: t.label, count: lessons.length, courses: new Set(lessons.map((l) => l.course)).size };
  }).filter((t) => t.count > 0).sort((a, b) => b.count - a.count);
}
