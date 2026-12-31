/* Advanced level (Amith, 2026-12-31): two tracks, 6 modules each.
   SOC Module 1 "SIEM and log analysis" is fully built first; the other
   11 modules are syllabus outlines marked "Next after approval" until
   Amith approves building them. Original simple-English advanced
   content. Shared by client (display) and server (grading + unlocks).
   Golden rule in every lesson: test only systems you have permission
   to test; practice here uses sample logs and safe built-in labs. */

export interface AdvRef { label: string; url: string }
export interface AdvCheck { q: string; options: string[]; correct: number; hint: string; why: string }
export interface AdvLesson {
  id: string; glyph: string; title: string; difficulty: string; minutes: number; type: "Guided" | "Challenge";
  summary: string; scenario: string; concepts: string[];
  detect: string[]; fix: string[]; sampleLogs: string[];
  task: AdvCheck; quiz: AdvCheck; refs: AdvRef[];
}
export interface AdvModule {
  id: string; track: "soc" | "bugbounty"; num: number; glyph: string; title: string;
  focus: string; outline: string[]; built: boolean;
}

export const ADV_REFS: Record<"kql" | "spl" | "elastic" | "sigma", AdvRef> = {
  kql: { label: "Microsoft Learn — Kusto Query Language (KQL) overview", url: "https://learn.microsoft.com/bs-latn-ba/kusto/query/?view=microsoft-fabric" },
  spl: { label: "Splunk — About the search language (SPL)", url: "https://help.splunk.com/en/splunk-enterprise/search/search-manual/10.6/search-overview/about-the-search-language" },
  elastic: { label: "Elastic — detection-rules repository (official rules)", url: "https://github.com/elastic/detection-rules" },
  sigma: { label: "SigmaHQ — Sigma detection rules (official repo)", url: "https://github.com/SigmaHQ/sigma" },
};

export const ADV_MODULES: AdvModule[] = [
  { id: "adv-soc-m1", track: "soc", num: 1, glyph: "🖥️", title: "SIEM and log analysis", built: true,
    focus: "Collect logs, search them, correlate events and investigate like a SOC analyst.",
    outline: ["Log sources and fields", "Windows authentication logs", "KQL and SPL query basics", "Correlation, thresholds and tuning", "Timeline investigation and pivoting", "Capstone mini investigation"] },
  { id: "adv-soc-m2", track: "soc", num: 2, glyph: "📏", title: "Detection rules (Sigma, KQL, Splunk SPL)", built: false,
    focus: "Write, test and tune detection rules in three languages.",
    outline: ["Sigma rule structure", "KQL analytics rules", "SPL saved searches and alerts", "Testing rules with sample logs", "False-positive tuning", "Detection-as-code workflow"] },
  { id: "adv-soc-m3", track: "soc", num: 3, glyph: "🎯", title: "Threat hunting with MITRE ATT&CK", built: false,
    focus: "Hunt for attacker techniques before alerts fire.",
    outline: ["ATT&CK tactics and techniques", "Building a hunt hypothesis", "Hunting persistence", "Hunting lateral movement", "Hunting data exfiltration", "Turning hunts into detections"] },
  { id: "adv-soc-m4", track: "soc", num: 4, glyph: "🪟", title: "Windows incident response and digital forensics", built: false,
    focus: "Contain a Windows incident and collect evidence safely.",
    outline: ["IR phases and triage", "Volatile evidence order", "Registry and persistence artefacts", "Event log forensics", "Timeline building", "IR report writing"] },
  { id: "adv-soc-m5", track: "soc", num: 5, glyph: "☁️", title: "Cloud security monitoring", built: false,
    focus: "Watch Azure/AWS logs for identity and resource attacks.",
    outline: ["Cloud log sources", "Identity sign-in attacks", "Impossible travel and token theft", "Storage exposure detection", "Privilege escalation in cloud", "Cloud IR basics"] },
  { id: "adv-soc-m6", track: "soc", num: 6, glyph: "🎣", title: "Phishing and basic malware analysis", built: false,
    focus: "Analyse phishing mail and triage suspicious files safely.",
    outline: ["Email headers and authentication", "URL and attachment triage", "Sandbox report reading", "Hashes and IOC extraction", "Static analysis basics", "Phishing incident playbook"] },
  { id: "adv-bb-m1", track: "bugbounty", num: 1, glyph: "🔭", title: "Reconnaissance within a program's scope", built: false,
    focus: "Map the attack surface only where the program allows.",
    outline: ["Reading scope like a contract", "Subdomain discovery (in scope)", "Technology fingerprinting", "JS file and endpoint mining", "Building a target map", "Recon notes that pay off"] },
  { id: "adv-bb-m2", track: "bugbounty", num: 2, glyph: "🔑", title: "Access control and IDOR", built: false,
    focus: "Find broken object-level authorization with two accounts.",
    outline: ["Two-account method", "IDOR in APIs", "Horizontal vs vertical escalation", "UUID and encoded ID cases", "Detect and fix: server-side checks", "Writing the IDOR report"] },
  { id: "adv-bb-m3", track: "bugbounty", num: 3, glyph: "💉", title: "Injection flaws (SQL injection, XSS)", built: false,
    focus: "Detect injection safely and prove impact without harm.",
    outline: ["SQL injection detection", "Blind SQLi signals", "Reflected and stored XSS", "DOM XSS basics", "Detect and fix: parameterisation + encoding", "Safe proof-of-concept rules"] },
  { id: "adv-bb-m4", track: "bugbounty", num: 4, glyph: "🌐", title: "SSRF and API security", built: false,
    focus: "Server-side request forgery and API abuse cases.",
    outline: ["SSRF basics and cloud metadata risk", "Blind SSRF detection", "API auth and rate limits", "Mass assignment", "Detect and fix: allowlists + egress control", "API report writing"] },
  { id: "adv-bb-m5", track: "bugbounty", num: 5, glyph: "🧮", title: "Business logic flaws", built: false,
    focus: "Break the rules of the app, not just the code.",
    outline: ["Price and quantity tampering", "Coupon and referral abuse", "Race conditions", "Workflow skipping", "Detect and fix: server-side state checks", "Logic bug reports"] },
  { id: "adv-bb-m6", track: "bugbounty", num: 6, glyph: "📝", title: "Writing clear reports", built: false,
    focus: "Reports that triagers accept fast.",
    outline: ["Title and severity", "Steps to reproduce", "Impact in business words", "Evidence without oversharing", "Fix suggestion", "Handling duplicates and N/A"] },
];

export const ADV_SOC_M1_LESSONS: AdvLesson[] = [
  {
    id: "adv-soc-m1t1", glyph: "🗄️", title: "What a SIEM collects: log sources and fields",
    difficulty: "Advanced", minutes: 25, type: "Guided",
    summary: "A SIEM (Security Information and Event Management) collects logs from many systems into one place, normalises them into fields, and lets you search and alert. Good detection starts with knowing which source answers which question: identity logs for logons, endpoint logs for processes, network logs for connections, cloud logs for API actions.",
    scenario: "Your manager asks: 'Did anyone log in to the finance server last night?' Without central logs you must visit every machine. With a SIEM, one search over Windows Security events answers in seconds — if that source is actually being collected and parsed.",
    concepts: ["Log source = where events come from (Windows, firewall, EDR, cloud)", "Field = one named value in an event (user, src_ip, EventID)", "Normalisation = same field names across sources", "Ingestion gap = a source that silently stopped sending"],
    detect: ["Check last-event time per source every shift; a silent source is a blind spot", "Search for parse failures: events with empty user or src_ip fields"],
    fix: ["Fix the collector/agent, then backfill or note the gap in the incident record", "Add a heartbeat alert: no events from a critical source in 1 hour = alert"],
    sampleLogs: [
      "2026-12-31T02:14:05 host=FIN-SRV01 source=WinSecurity EventID=4624 user=priya src_ip=10.0.4.21 logon_type=3",
      "2026-12-31T02:14:40 host=FW-EDGE01 source=firewall action=allow src_ip=10.0.4.21 dst_ip=203.0.113.9 dst_port=443",
      "2026-12-31T02:15:02 host=WS-118 source=EDR process=powershell.exe parent=winword.exe user=arun",
    ],
    task: { q: "Hands-on: from the sample logs, which source proves who logged in to FIN-SRV01?",
      options: ["The firewall log, because it shows port 443", "WinSecurity EventID 4624, because it records the successful logon with user and source IP", "The EDR log, because PowerShell is suspicious", "None — logons are never logged"],
      correct: 1, hint: "4624 means successful logon. Match the question to the source that records logons.",
      why: "Windows Security 4624 records account, source IP and logon type — that is the logon proof. Firewall shows traffic, EDR shows processes." },
    quiz: { q: "A critical server stops sending logs for 6 hours. What is the correct SOC action?",
      options: ["Ignore it — no logs means no attacks", "Treat it as a blind spot: alert, check the collector, and record the gap", "Delete the source from the SIEM", "Wait one week to see if it returns"],
      correct: 1, hint: "Silence is not safety. Attackers also stop logging.",
      why: "An ingestion gap hides attacks. Alert on it, fix collection, and document the window you cannot see." },
    refs: [ADV_REFS.elastic, ADV_REFS.kql],
  },
  {
    id: "adv-soc-m1t2", glyph: "🔐", title: "Reading Windows authentication logs (4624/4625/4672)",
    difficulty: "Advanced", minutes: 30, type: "Guided",
    summary: "Three Event IDs tell most of the logon story: 4624 successful logon, 4625 failed logon, 4672 special privileges assigned (admin-level logon). Read them together: many 4625 then one 4624 from the same source is the classic password-guessing pattern. Always check logon type, source IP and account — a service account behaving like a human is a red flag.",
    scenario: "At 03:10 the SIEM shows 214 failed logons for svc_backup from one external IP, then a success, then 4672. The backup service should only log in from the backup server at 01:00. This is not a user typing a wrong password.",
    concepts: ["4624 = success, 4625 = failure, 4672 = admin privileges", "Logon type 3 = network, 10 = remote interactive (RDP), 2 = console", "Baseline = normal user, source, time and count for each account"],
    detect: ["Alert: 20+ failures for one account in 10 minutes, then a success", "Alert: 4672 for an account that is not normally an admin"],
    fix: ["Disable or lock the targeted account, force password reset, revoke sessions", "Block the source IP at the edge and enable MFA + account lockout policy"],
    sampleLogs: [
      "03:02–03:09 EventID=4625 user=svc_backup src_ip=198.51.100.44 count=214",
      "03:10 EventID=4624 user=svc_backup src_ip=198.51.100.44 logon_type=3",
      "03:10 EventID=4672 user=svc_backup privileges=SeDebugPrivilege",
      "01:00 EventID=4624 user=svc_backup src_ip=10.0.2.15 logon_type=3 (normal backup window)",
    ],
    task: { q: "Hands-on: which line is the normal baseline, and which pattern is the attack?",
      options: ["01:00 from 10.0.2.15 is normal; 214 failures then success + 4672 from 198.51.100.44 is the attack", "All lines are normal because one logon succeeded", "The 4672 line is normal for a backup account", "214 failures is normal password typing"],
      correct: 0, hint: "Compare source IP and time with the account's normal job.",
      why: "Baseline: internal backup server at 01:00. Attack: external IP, hundreds of failures, success, then admin privileges." },
    quiz: { q: "What does EventID 4672 add to your investigation?",
      options: ["It proves the password was strong", "It shows the logon received admin-level privileges, raising severity", "It means the account is disabled", "It is only a network event"],
      correct: 1, hint: "4672 = special privileges assigned.",
      why: "A guessed password plus admin privileges means the attacker can do much more damage — escalate severity and containment." },
    refs: [ADV_REFS.sigma, ADV_REFS.kql],
  },
  {
    id: "adv-soc-m1t3", glyph: "🔎", title: "Query basics: filter and count in KQL and SPL",
    difficulty: "Advanced", minutes: 30, type: "Guided",
    summary: "Every SIEM query is the same idea: start with a table/index, filter to the time and events you want, then count or list. KQL (Microsoft Sentinel) uses pipes with where/summarize. SPL (Splunk) uses search terms then stats. Learn the pattern once and both languages feel familiar.",
    scenario: "You must find which accounts had the most failed logons in the last 24 hours. Scrolling raw logs will take all shift; one grouped count query answers in seconds and shows the one account being attacked.",
    concepts: ["Filter first (time, EventID), aggregate second (count by user)", "KQL: SecurityEvent | where EventID == 4625 | summarize count() by Account", "SPL: index=windows EventCode=4625 | stats count by user", "Always bound the time range — unbounded searches are slow and noisy"],
    detect: ["Top failed-logon accounts and source IPs per day", "Rare EventIDs appearing for the first time on a host"],
    fix: ["Save good hunts as scheduled alerts with a threshold", "Tune out known scanner/service noise with an allowlist you review monthly"],
    sampleLogs: [
      "KQL: SecurityEvent | where TimeGenerated > ago(24h) | where EventID == 4625 | summarize Failures = count() by Account, IpAddress | sort by Failures desc",
      "SPL: index=windows EventCode=4625 earliest=-24h | stats count as Failures by user, src_ip | sort -Failures",
      "Result row: Account=svc_backup IpAddress=198.51.100.44 Failures=214",
    ],
    task: { q: "Hands-on: in the KQL sample, what does summarize count() by Account, IpAddress do?",
      options: ["Deletes duplicate logs", "Groups failures per account + source IP and counts each group", "Sends an email alert", "Sorts the raw logs by time"],
      correct: 1, hint: "summarize = group and count. 'by' names the grouping fields.",
      why: "Grouping turns 214 raw lines into one clear row: this account, from this IP, failed 214 times." },
    quiz: { q: "Why bound every query with a time range?",
      options: ["It looks professional only", "Faster results and you compare the right window with the baseline", "SIEMs cannot search old data", "It hides attacker activity"],
      correct: 1, hint: "Think speed + fair comparison.",
      why: "Time bounds keep searches fast and make counts comparable — 214 failures in 10 minutes is an attack; in a year it may be noise." },
    refs: [ADV_REFS.kql, ADV_REFS.spl],
  },
  {
    id: "adv-soc-m1t4", glyph: "🧩", title: "Correlation, thresholds and false-positive tuning",
    difficulty: "Advanced", minutes: 30, type: "Guided",
    summary: "One event is rarely an incident. Correlation joins related events — failures then success, logon then new admin user, download then execution — into one alert with a story. Thresholds decide when volume becomes suspicious. Tuning is the craft: every alert must be rare enough that an analyst trusts it.",
    scenario: "Your brute-force rule fires 40 times a day because a misconfigured service retries with an old password. Analysts start ignoring it — then the real attack hides inside the noise. The fix is not deleting the rule; it is tuning it with context.",
    concepts: ["Correlation = linking events by user, host, IP and time window", "Threshold = count + window (e.g. 20 failures / 10 min)", "False positive = alert on benign activity; tuning adds context, not silence"],
    detect: ["Correlate: 4625 burst → 4624 success → 4672 within 30 minutes, same account", "Track alert precision: what % of alerts were real this week?"],
    fix: ["Fix the noisy service account password instead of allowlisting forever", "Add context fields (asset criticality, known scanner) to raise/lower severity"],
    sampleLogs: [
      "Rule A (noisy): EventID=4625 count>5 in 1h → 40 alerts/day, all from PRINT-SRV service retry",
      "Rule B (correlated): 4625>=20 in 10m AND 4624 success AND same src_ip → 1 alert this month, real attack",
      "Tuning note: PRINT-SRV fixed by updating stored service password; rule kept, noise gone",
    ],
    task: { q: "Hands-on: what is the best fix for Rule A's 40 false alerts a day?",
      options: ["Delete the brute-force rule", "Raise threshold to 10,000 so it never fires", "Fix the misconfigured service password and keep the correlated rule", "Tell analysts to ignore all 4625 alerts"],
      correct: 2, hint: "Remove the cause, keep the detection.",
      why: "Tuning fixes the benign cause and keeps correlated detection for real attacks. Deleting or ignoring blinds you." },
    quiz: { q: "Why is Rule B better than a simple failure-count rule?",
      options: ["It uses more CPU", "It requires the attack story — burst, success, same source — so precision is high", "It alerts more often", "It needs no logs"],
      correct: 1, hint: "Story beats single-event volume.",
      why: "Correlation matches how attacks actually unfold, so analysts trust and act on the alert." },
    refs: [ADV_REFS.elastic, ADV_REFS.sigma],
  },
  {
    id: "adv-soc-m1t5", glyph: "🧭", title: "Investigation timeline and pivoting",
    difficulty: "Advanced", minutes: 35, type: "Challenge",
    summary: "Investigation is building a timeline and pivoting: from one alert, search the same user, host and IP across all sources, before and after. Each pivot answers a question — how did they get in, what did they touch, are they still here? Write times in one timezone and keep evidence links for every claim.",
    scenario: "Alert: svc_backup logged in from an external IP at 03:10. Pivoting shows: 03:12 new local admin created, 03:15 RDP to FIN-SRV01, 03:20 large outbound transfer. The incident is bigger than one logon — scope grows with each pivot.",
    concepts: ["Pivot = search one indicator (user/host/IP/hash) across all sources", "Timeline = ordered events with one timezone, gaps noted honestly", "Scope = every account, host and data the attacker touched"],
    detect: ["Pivot the source IP: which other accounts/hosts did it touch?", "Pivot the account: every host it logged in to after compromise"],
    fix: ["Contain in scope order: disable account, isolate hosts, block IP", "Reset passwords and revoke sessions for every touched account, not just the first"],
    sampleLogs: [
      "03:10 4624 svc_backup from 198.51.100.44 → WS-214",
      "03:12 4720 new user 'helpdesk2' created on WS-214; 4732 added to Administrators",
      "03:15 4624 logon_type=10 helpdesk2 → FIN-SRV01",
      "03:20 firewall allow FIN-SRV01 → 198.51.100.44 bytes_out=482,000,000",
    ],
    task: { q: "Hands-on: what is the correct containment scope from this timeline?",
      options: ["Only reset svc_backup password", "Disable svc_backup + helpdesk2, isolate WS-214 and FIN-SRV01, block 198.51.100.44", "Only block the firewall rule", "Wait and watch for a week"],
      correct: 1, hint: "Contain every account and host in the timeline.",
      why: "The attacker created persistence (helpdesk2), moved laterally (FIN-SRV01) and exfiltrated data. Containment must cover all of it." },
    quiz: { q: "What is a pivot in SIEM investigation?",
      options: ["Deleting old logs", "Taking one indicator and searching it across all log sources", "Restarting the SIEM", "Closing the alert quickly"],
      correct: 1, hint: "One clue → search everywhere.",
      why: "Pivoting connects isolated alerts into the full attack story and true scope." },
    refs: [ADV_REFS.kql, ADV_REFS.elastic],
  },
  {
    id: "adv-soc-m1t6", glyph: "🏁", title: "Capstone: mini SIEM investigation and report",
    difficulty: "Advanced", minutes: 40, type: "Challenge",
    summary: "Put it together: given sample logs, identify the attack, build the timeline, decide containment, and write a short report a manager can act on. A good SOC report states what happened, evidence, impact, actions taken and what to fix so it does not repeat. Practice only on sample logs here — in real work, test and investigate only systems you have permission to access.",
    scenario: "Night shift handover: 'Some failed logons, probably nothing.' Your job: prove or clear it with data. The logs below contain the full story — find the compromised account and host, capture the flag, and choose the right report conclusion.",
    concepts: ["Report structure: summary, timeline, evidence, impact, containment, fix", "Severity from impact + privilege + data touched, not alert count", "Permission rule: investigate only systems you are authorised for"],
    detect: ["Burst of 4625 → 4624 → 4672 → persistence → exfiltration pattern", "Service accounts acting outside baseline time/source"],
    fix: ["MFA + lockout + disable unused service accounts", "Heartbeat alerts for log gaps; correlated brute-force rule in production"],
    sampleLogs: [
      "02:58–03:09 EventID=4625 user=svc_backup src_ip=198.51.100.44 count=214 host=WS-214",
      "03:10 EventID=4624 user=svc_backup src_ip=198.51.100.44 host=WS-214",
      "03:10 EventID=4672 user=svc_backup host=WS-214",
      "03:12 EventID=4720 new user helpdesk2 host=WS-214",
      "03:20 firewall FIN-SRV01 → 198.51.100.44 bytes_out=482,000,000",
    ],
    task: { q: "Hands-on: which report conclusion matches the evidence?",
      options: ["Benign: user forgot password, no action", "Confirmed compromise: password guessing succeeded, admin persistence created, data left the network — contain now", "SIEM bug: delete the logs", "Unknown: close without notes"],
      correct: 1, hint: "Failures → success → admin → new user → data out. That is a story.",
      why: "Every stage of compromise is present in the logs. The report must say confirmed compromise with containment actions." },
    quiz: { q: "Before testing or investigating a real system, what must you have?",
      options: ["A fast laptop", "Written permission / authorised scope for that system", "A public IP address", "Admin rights everywhere"],
      correct: 1, hint: "The golden rule of this course.",
      why: "Only test systems you have permission to test. Sample logs and built-in labs are the safe practice space." },
    refs: [ADV_REFS.sigma, ADV_REFS.spl, ADV_REFS.kql],
  },
];

export const ADV_LESSON_IDS = new Set(ADV_SOC_M1_LESSONS.map((l) => l.id));
export const ADV_TOTAL_BUILT = ADV_SOC_M1_LESSONS.length;
export const ADV_BADGE_ID = "adv-soc-siem";
export const ADV_MODULE_XP = 100;
export const ADV_LESSON_XP = 40;

/** Sequential unlock inside SOC Module 1 (Master ID bypasses server-side). */
export function advLessonUnlocked(lessonId: string, done: Set<string>): boolean {
  const idx = ADV_SOC_M1_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return idx === 0;
  const prev = ADV_SOC_M1_LESSONS[idx - 1];
  return !!prev && (done.has(prev.id) || done.has(lessonId));
}
