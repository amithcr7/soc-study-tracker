/* Weekly Hackathon run builder — pure logic shared by client and server grading. */
import { MISSIONS } from "./missions-data";
import { bossQuestions } from "./boss";

export interface HackathonChallenge {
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

const LOG_QUESTIONS: Omit<HackathonChallenge, "kind" | "glyph">[] = [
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
  { logs: ["$ last -5", "root  pts/0  91.240.118.5  Tue 03:14  still logged in", "learner pts/1  10.0.0.15     Mon 18:02 - 19:40"],
    q: "Most urgent thing in this output?",
    options: ["Learner worked late", "Root is logged in NOW from a foreign IP", "Nothing"], correct: 1,
    hint: "'still logged in' + foreign IP + root.",
    why: "Active root session from abroad = contain immediately." },
  { logs: ["DNS query: aGVsbG8gd29ybGQ.evil.example TXT", "214 queries/hour from PC-DEV-11, long random subdomains"],
    q: "Long random DNS subdomains, many per hour, suggests…",
    options: ["Normal browsing", "DNS tunnelling — data hidden inside DNS queries", "Slow internet"], correct: 1,
    hint: "Data can hide in subdomain names.",
    why: "Encoded-looking subdomains at volume = DNS exfiltration/tunnelling." },
];

export function buildRun(weekKey: string): HackathonChallenge[] {
  const rand = rng(seedFrom(`hackathon:${weekKey}`));
  const missionChallenges: HackathonChallenge[] = MISSIONS.map((m) => {
    const step = m.steps[Math.floor(rand() * m.steps.length)] ?? m.steps[0];
    return {
      kind: "SOC Mission", glyph: m.glyph,
      context: `${m.title} — ${m.story}`, logs: m.logs,
      q: step?.q ?? "", options: step?.options ?? [], correct: step?.correct ?? 0,
      hint: step?.hint ?? "", why: step?.why ?? "",
    };
  });
  const quizChallenges: HackathonChallenge[] = [];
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
  const logChallenges: HackathonChallenge[] = shuffle(LOG_QUESTIONS, rand).slice(0, 4)
    .map((l) => ({ ...l, kind: "Terminal / Logs", glyph: "💻" }));
  return shuffle([...missionChallenges, ...quizChallenges, ...logChallenges], rand);
}


