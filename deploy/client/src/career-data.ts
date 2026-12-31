/* Career Skills paths (Amith, 2026-12-31): every card opens a free full
   content page here — original simple-English advanced syllabus, own
   sections/lessons/tasks per path, built one by one in order.
   Certification-prep paths prepare learners for external exams; Cyber
   Sec Academy does not issue those external certificates.
   Shared by client (display) and server (grading + unlocking). */

export interface CareerCheck { q: string; options: string[]; correct: number; hint: string }
export interface CareerLesson {
  id: string; title: string; minutes: number; summary: string;
  task: string; expected: string; check: CareerCheck;
}
export interface CareerSection { title: string; focus: string; lessons: CareerLesson[] }
export interface CareerPath {
  id: string; column: string; title: string; glyph: string;
  difficulty: "Easy" | "Medium" | "Hard"; hours: number;
  kind: "Course" | "Certification prep"; blurb: string;
  links: { label: string; hash: string }[];
  sections: CareerSection[];
}

type Row = [string, string, string, string, string[], number, string];
/* [title, summary, task, checkQ, options, correct, hint] */
function sec(pathId: string, n: number, title: string, focus: string, rows: Row[]): CareerSection {
  return {
    title, focus,
    lessons: rows.map((r, i) => ({
      id: `career-${pathId}-s${n}t${i + 1}`, title: r[0], minutes: 25,
      summary: r[1], task: r[2],
      expected: "You can explain it simply, do the task step, and answer the check without guessing.",
      check: { q: r[3], options: r[4], correct: r[5], hint: r[6] },
    })),
  };
}

export const CAREER_COLUMNS = ["Security Analyst", "Penetration Tester", "Security Engineer", "AI Security"] as const;

export const CAREER_PATHS: CareerPath[] = [
  {
    id: "soc-level-1", column: "Security Analyst", title: "SOC Level 1", glyph: "🛡️",
    difficulty: "Easy", hours: 18, kind: "Course",
    blurb: "Start as a SOC L1 analyst: read alerts, triage with context, escalate with clean notes. Free full course with tasks and checks.",
    links: [{ label: "SOC Analyst course (99 lessons)", hash: "#/soc" }, { label: "SOC Simulator shift", hash: "#/soc-simulator" }, { label: "Pre Security", hash: "#/pre-security" }],
    sections: [
      sec("soc-level-1", 1, "SOC Foundations", "What a SOC does and where L1 fits.", [
        ["What a SOC Really Does", "A Security Operations Centre watches logs and alerts day and night. L1 analysts are the first eyes: they confirm if an alert is real, add context, and escalate fast when it is.", "Write the 4 L1 duties in your notebook: monitor, triage, document, escalate.", "What is the main L1 job?", ["Write exploits", "Triage alerts and escalate real incidents", "Buy firewalls", "Design networks"], 1, "L1 is first response, not attack or design."],
        ["True Positive vs False Positive", "A true positive is a real attack. A false positive is safe activity that looks scary, like an approved vulnerability scan. Context decides: asset, user, time, ticket.", "Take the SOC Simulator and label each alert TP or FP before submitting.", "Approved scanner in its scheduled window is usually?", ["True positive", "False positive", "Ransomware", "Insider threat"], 1, "Approved + scheduled + ticket = expected."],
        ["Alert Anatomy", "Every alert should answer: what happened, on which host, which user, from where, when, and how sure are we. Missing fields mean go read the raw log.", "Open one practice alert and write the six fields in a table.", "Which field tells you where the attack came from?", ["Severity", "Source IP", "Rule name", "Ticket number"], 1, "Source means origin."],
      ]),
      sec("soc-level-1", 2, "Logs You Will Live In", "Windows, Linux, proxy and email logs.", [
        ["Windows Event IDs for L1", "4624 success logon, 4625 failed, 4672 admin logon, 4720 new user, 7045 new service. These five codes explain most Windows alerts.", "Open Event Viewer Security log and find one 4624 and read its fields.", "Event 4720 means?", ["Failed logon", "New user created", "Service installed", "Log cleared"], 1, "4720 creates an account."],
        ["Linux Auth Logs", "SSH failures and successes live in auth.log. Many failures then one success from one IP is brute force that worked.", "In a lab terminal run grep Failed auth.log | tail and count sources.", "Failed x200 then success from one IP suggests?", ["Normal admin", "Brute force success", "Backup", "Patching"], 1, "Pattern: many tries, then in."],
        ["Proxy, DNS and Email Logs", "Proxy logs show web visits and uploads. DNS logs show lookups, including tunnelling. Email gateway logs show sender, links and attachments before delivery.", "List one question each log type can answer during triage.", "800 MB upload to a rare country appears first in which log?", ["Proxy log", "Print log", "DHCP only", "BIOS log"], 0, "Web traffic goes through the proxy."],
      ]),
      sec("soc-level-1", 3, "Triage Workflow", "From alert to decision in minutes.", [
        ["The 10-Minute Triage", "Read alert, identify asset owner and user, search related events, check threat intel, decide verdict, act or escalate, write notes. Same order every time builds speed.", "Time yourself triaging 3 simulator alerts with this order.", "First triage step after reading the alert?", ["Reimage PC", "Add context: asset, user, related events", "Close ticket", "Call CEO"], 1, "Context before action."],
        ["Severity Without Panic", "Severity mixes impact and confidence. Ransomware encrypting now is critical. A single failed logon is low. Over-calling severity burns the team; under-calling burns the company.", "Rank 5 simulator alerts by severity and justify each in one line.", "Which is critical?", ["Password expiry mail", "Ransomware encrypting file server now", "One failed logon", "Backup warning"], 1, "Active damage = critical."],
        ["Escalation Notes That Help L2", "Good notes: timeline, evidence, what you checked, what you ruled out, what you need. L2 should never re-ask what L1 already saw.", "Write a 6-line escalation note for a brute-force success alert.", "Best escalation note includes?", ["Only 'please check'", "Timeline, evidence, checks done, ask", "Screenshots only", "User blame"], 1, "Evidence plus clear ask."],
      ]),
      sec("soc-level-1", 4, "L1 Tools and First Shift", "SIEM, EDR, ticketing, and your practice shift.", [
        ["SIEM Search Basics", "Filter by event type, time, user and source, then count and group. A good query answers one question: who, from where, how many, did any succeed.", "Write a pseudo-query for 4625 count by source IP in 1 hour.", "Grouping failed logons by source IP helps find?", ["Printer issues", "Brute-force attacker", "Slow Wi-Fi", "Expired certs"], 1, "One source, many failures."],
        ["EDR Console Basics", "EDR shows process trees, file actions and network connections on endpoints. Parent process tells the story: Word spawning PowerShell is a red flag.", "Sketch a process tree for a phishing attachment case.", "Word document launching PowerShell is?", ["Normal", "Suspicious — investigate", "Backup", "Update"], 1, "Office should not spawn shells."],
        ["Your First Practice Shift", "Run the 10-alert SOC Simulator shift, read every why-line, and note two mistakes to fix. Repeat tomorrow; best score is kept and XP pays once per day.", "Complete one full SOC Simulator shift and record your percent.", "After a shift, the best next step is?", ["Forget mistakes", "Review why-lines and note fixes", "Only chase XP", "Skip notes"], 1, "Review turns practice into skill."],
      ]),
    ],
  },
  {
    id: "sal1-prep", column: "Security Analyst", title: "Security Analyst Level 1 (SAL1) Prep", glyph: "🎓",
    difficulty: "Medium", hours: 14, kind: "Certification prep",
    blurb: "Preparation for an external SAL1-style analyst exam: triage speed, log reading, phishing and incident basics. We prepare you; we do not issue that certificate.",
    links: [{ label: "SOC Level 1 path", hash: "#/careers/soc-level-1" }, { label: "SOC Simulator shift", hash: "#/soc-simulator" }],
    sections: [
      sec("sal1-prep", 1, "Exam Skills Map", "What L1 exams test and how to study.", [
        ["What SAL1-Style Exams Test", "Practical exams test doing, not memorising: triage alerts, read logs, judge phishing, write findings under time. Train with timed practice, not only reading.", "Do one timed simulator shift and note where time went.", "Best exam preparation is?", ["Only videos", "Timed hands-on triage practice", "Memorise definitions", "Skip logs"], 1, "Practical exam, practical training."],
        ["Reading Logs Under Time", "Scan for user, host, source, time and result first. Ignore noise fields until the story is clear. Pattern pairs matter: failures then success, creation then group add.", "Read 5 sample log lines and underline the five key fields.", "First fields to scan in a log line?", ["Colour and font", "User, host, source, time, result", "Only message length", "Vendor name"], 1, "Five fields tell the story."],
        ["Answering With Evidence", "Exam answers need evidence: event IDs, IPs, timestamps. 'It looks bad' scores zero; '4625 x412 then 4624 from 185.220.14.9' scores.", "Rewrite one weak finding into an evidence sentence.", "Strongest finding sentence includes?", ["Feeling", "Event IDs, counts, IP, time", "Long story", "Tool name only"], 1, "Evidence wins marks."],
      ]),
      sec("sal1-prep", 2, "Phishing and Email Analysis", "Headers, domains, attachments.", [
        ["Email Header Forensics", "Received chain, SPF, DKIM and DMARC results show if mail is forged. Display name lies; authenticated domain tells truth.", "Open a spam mail's headers and find SPF/DKIM results.", "Which proves sender domain authenticity best?", ["Display name", "SPF/DKIM/DMARC pass", "Logo", "Subject urgency"], 1, "Authentication results, not looks."],
        ["Link and Attachment Triage", "Hover links, check real domain, detonate attachments only in sandboxes. Never open suspect files on your own machine.", "Take a phishing sample and list link domain vs claimed brand.", "Safe place to open a suspect attachment?", ["Your laptop", "Sandbox / isolated lab", "File server", "CEO PC"], 1, "Isolation protects you."],
        ["User Clicked — Now What", "Reset password, revoke sessions, check mailbox rules, hunt logons, search other recipients. Speed limits damage.", "Write the 5 actions in order for a clicked phishing case.", "First action after credential entry on fake page?", ["Wait", "Reset password + revoke sessions", "Delete mail only", "Blame user"], 1, "Identity first."],
      ]),
      sec("sal1-prep", 3, "Network and Endpoint Cases", "Scans, beaconing, process trees.", [
        ["Scan vs Beacon vs Exfiltration", "Scans touch many ports fast. Beaconing is regular small check-ins to C2. Exfiltration is large outbound data. Each pattern has a different response.", "Classify 3 traffic patterns from the lesson examples.", "Regular 60-second small check-ins to one rare domain is?", ["Backup", "Beaconing", "Port scan", "DHCP"], 1, "Regular timing = beacon."],
        ["Process Tree Investigations", "Follow parent to child: browser downloads file, file runs script, script connects out. Break the chain to find patient zero.", "Draw a 4-step process tree for a drive-by download.", "Patient zero means?", ["First infected host", "Fastest PC", "Admin PC", "Backup server"], 0, "Where it started."],
        ["Hash and IOC Lookups", "File hashes, domains and IPs can be checked in threat intel. One IOC is a lead; matching behaviour confirms.", "Take one alert and list its IOCs with type each.", "A file hash identifies?", ["User mood", "Exact file content", "Network speed", "Password"], 1, "Hash = file fingerprint."],
      ]),
      sec("sal1-prep", 4, "Mock Exam Practice", "Timed cases and review.", [
        ["Mock Case 1: Brute Force", "Case: 412 failures, success, new admin user. Answer verdict, severity, containment, evidence. Then compare with the model reasoning.", "Write your 6-line case answer before reading the check.", "Containment for compromised admin is?", ["Watch only", "Disable/reset account, isolate host, escalate", "Close ticket", "Email user"], 1, "Stop access first."],
        ["Mock Case 2: False Positive", "Case: approved scanner, ticket, scheduled window. Prove it is safe with three evidence points and close cleanly.", "Write the closure note with ticket and window evidence.", "Closing a false positive needs?", ["No note", "Evidence note: approval, window, source", "Escalation", "Reimage"], 1, "Prove safe, then close."],
        ["Exam Day Checklist", "Sleep, time plan, evidence sentences, skip-and-return for hard cases, review verdicts before submit. Calm beats fast-and-wrong.", "Write your personal exam time plan per case.", "Stuck on one case, best move?", ["Panic", "Skip, return later", "Guess all", "Quit"], 1, "Protect total score."],
      ]),
    ],
  },

  {
    id: "soc-level-2", column: "Security Analyst", title: "SOC Level 2", glyph: "🔭",
    difficulty: "Medium", hours: 24, kind: "Course",
    blurb: "Go deeper than L1: threat hunting, detection tuning, AD and cloud investigations, incident ownership.",
    links: [{ label: "SOC Analyst course", hash: "#/soc" }, { label: "Cyber Security 101", hash: "#/cyber-security-101" }],
    sections: [
      sec("soc-level-2", 1, "From Triage to Investigation", "Owning cases end to end.", [
        ["Investigation Mindset", "L2 asks: how did they get in, what did they touch, are they still here, who else is affected. Hypotheses guide hunting; evidence kills wrong ones.", "Write 3 hypotheses for a new-admin-user alert.", "L2 investigation must answer?", ["Only verdict", "Entry, scope, persistence, impact", "Ticket colour", "Vendor price"], 1, "Scope the whole incident."],
        ["Timeline Building", "Merge logs from identity, endpoint, network and email into one UTC timeline. Gaps in the timeline are hunting targets.", "Build a 6-event timeline for the capstone case.", "Why UTC for timelines?", ["Looks pro", "All sources align without timezone errors", "Faster typing", "Required by law everywhere"], 1, "One clock, no confusion."],
        ["Scoping an Incident", "Find every host, account and mailbox the attacker touched. Under-scoping leaves them inside; over-scoping shuts the business.", "List scope questions for a phishing-credential case.", "Under-scoping risk is?", ["Extra work", "Attacker remains inside", "Better sleep", "Cleaner report"], 1, "Missed foothold = return."],
      ]),
      sec("soc-level-2", 2, "Threat Hunting", "Find what alerts missed.", [
        ["Hunt Hypotheses", "Good hunts start from attacker behaviour: rare parent processes, new services, unusual logon hours, dormant accounts waking up.", "Write one hunt hypothesis with data source and query idea.", "Best hunt start is?", ["Random logs", "Behaviour hypothesis + data source", "Tool default", "Old tickets"], 1, "Hypothesis first."],
        ["Rare and First-Seen Analysis", "First-seen domains, rare processes and new external IPs surface attacks that signatures miss. Baseline normal to spot abnormal.", "List 5 first-seen signals worth hunting weekly.", "First-seen external IP for admin logon is?", ["Ignore", "Investigate", "Normal always", "Backup"], 1, "New + privileged = check."],
        ["MITRE Coverage Gaps", "Map detections to ATT&CK tactics. Empty tactic columns show where attackers walk free. Prioritise gaps by real threat to your company.", "Map 5 of your alerts to MITRE tactics.", "Empty MITRE column means?", ["Perfect security", "Detection gap", "No attackers", "Tool bug only"], 1, "No detection there."],
      ]),
      sec("soc-level-2", 3, "Detection Engineering Basics", "Write and tune rules.", [
        ["Writing a Detection Rule", "Rule = data source + logic + threshold + severity + response notes. Test with true and false examples before production.", "Draft a rule: 4625 count >50 in 10 min by source, then success.", "A detection rule needs?", ["Only a name", "Logic, threshold, severity, response", "Vendor logo", "Daily email"], 1, "Complete rule parts."],
        ["Tuning False Positives", "Tune by adding context: approved scanners, service accounts, maintenance windows. Never just raise thresholds blindly.", "Tune a scan rule using approved-source context.", "Best tuning adds?", ["Blind threshold raise", "Context allow-list with expiry", "Delete rule", "Ignore alerts"], 1, "Context, reviewed."],
        ["Detection Testing", "Purple-team style tests prove rules fire: simulate brute force in a lab, watch alert, measure time to detect.", "Plan one safe lab test for a logon rule.", "Detection testing proves?", ["Tool price", "Rule actually fires in time", "User happiness", "Compliance only"], 1, "Fire or it is fiction."],
      ]),
      sec("soc-level-2", 4, "AD and Cloud Investigations", "Identity is the new perimeter.", [
        ["Kerberoasting and Ticket Theft", "Attackers request service tickets and crack them offline. Weak service passwords fall first. Hunt unusual TGS requests and rotate service passwords.", "List signs of Kerberoasting in AD logs.", "Kerberoasting cracks what offline?", ["Wi-Fi", "Service account passwords from tickets", "BIOS", "Printer PIN"], 1, "Tickets carry crackable material."],
        ["Cloud Log Investigations", "CloudTrail and Azure activity logs show API actions: new keys, policy changes, odd regions. Identity + API is the cloud battlefield.", "Write hunt ideas for new access key creation.", "New cloud key from odd region at 3 AM is?", ["Normal", "Investigate now", "Backup", "Marketing"], 1, "Identity anomaly."],
        ["Incident Report Writing", "Executive summary, timeline, impact, root cause, fixes with owners and dates. Blameless, evidence-based, decision-ready.", "Write a 5-line executive summary for a mock incident.", "Root cause section must name?", ["A person to blame", "Control failure that allowed entry", "Tool vendor", "Weather"], 1, "Fix the control."],
      ]),
    ],
  },
  {
    id: "sal2-prep", column: "Security Analyst", title: "Security Analyst Level 2 (SAL2) Prep", glyph: "🏅",
    difficulty: "Hard", hours: 18, kind: "Certification prep",
    blurb: "Preparation for an external SAL2-style advanced analyst exam: hunting, AD/cloud cases, detection logic. We prepare you; we do not issue that certificate.",
    links: [{ label: "SOC Level 2 path", hash: "#/careers/soc-level-2" }, { label: "Advanced Endpoint Investigations", hash: "#/careers/advanced-endpoint" }],
    sections: [
      sec("sal2-prep", 1, "Advanced Case Method", "Multi-host, multi-source cases.", [
        ["Case Decomposition", "Split big cases into entry, execution, persistence, movement, impact. Solve each with its own evidence set.", "Decompose a ransomware case into 5 stages with evidence.", "First stage to prove is?", ["Impact only", "Initial access", "Report cover", "Budget"], 1, "Entry explains the rest."],
        ["Correlating Weak Signals", "Single weak signals are noise; correlated across identity, endpoint and network they become a case. Time-window joins find them.", "Join 3 weak signals into one case narrative.", "Correlation mainly uses?", ["Guessing", "Shared user/host/time/IP", "Tool colour", "Ticket age"], 1, "Shared keys join data."],
        ["Confidence and Uncertainty", "State confidence honestly: confirmed, likely, possible. Exams reward calibrated answers over false certainty.", "Label 3 findings with confidence and reason.", "Best practice is?", ["Always certain", "State confidence with evidence", "Hide doubts", "Copy L1"], 1, "Calibrated honesty."],
      ]),
      sec("sal2-prep", 2, "Identity Attack Cases", "AD, Kerberos, MFA bypass.", [
        ["Golden Ticket Indicators", "Forged Kerberos tickets give domain-wide access. Hunt impossible ticket lifetimes and encryption anomalies; reset KRBTGT twice in real incidents.", "List 3 Golden Ticket hunt signals.", "Golden Ticket abuse needs?", ["Printer", "KRBTGT hash theft", "Wi-Fi password", "USB only"], 1, "KRBTGT is the master."],
        ["MFA Bypass Patterns", "Fatigue pushes, session token theft and adversary-in-the-middle phishing bypass MFA. Hunt impossible travel and token reuse.", "Write detection ideas for MFA fatigue.", "Impossible travel means?", ["Fast flight", "Logons from distant places too quickly", "VPN use", "Night shift"], 1, "Physics says no."],
        ["Privilege Escalation Paths", "Group nesting, ACL abuse and service accounts create paths to Domain Admin. Map paths before attackers walk them.", "Sketch one escalation path in a lab AD.", "BloodHound-style mapping shows?", ["Network cables", "Paths to privileged groups", "Email flow", "Backup jobs"], 1, "Graph of privilege."],
      ]),
      sec("sal2-prep", 3, "Detection Logic Under Exam", "Write queries that work.", [
        ["Query Design Patterns", "Filter early, aggregate by entity, threshold with baseline, join success-after-failure. Readable queries score and maintain better.", "Write a success-after-failures query in pseudo-code.", "Joining failures to later success finds?", ["Backups", "Brute force that worked", "Updates", "Printing"], 1, "The dangerous pair."],
        ["Baseline and Anomaly Rules", "Anomaly rules compare entity to its own history: first-seen country, volume spike, odd hour. Tune per entity, not globally.", "Design one anomaly rule with baseline window.", "Anomaly rule compares against?", ["Global average only", "Entity's own history", "Vendor data", "Ticket count"], 1, "Own history baseline."],
        ["Rule Validation Cases", "Every rule needs true-positive and false-positive test cases. Exam answers that include validation show engineering maturity.", "Write TP and FP test cases for a scan rule.", "Validation needs?", ["Only TP case", "TP and FP cases", "No cases", "Vendor promise"], 1, "Both sides tested."],
      ]),
      sec("sal2-prep", 4, "Mock Advanced Cases", "Timed multi-stage practice.", [
        ["Mock: Cloud Key Compromise", "Leaked key, odd region, new admin user, storage listing. Contain identity first, scope API actions, rotate everything touched.", "Write containment order for this case.", "First containment step?", ["Watch", "Deactivate leaked key", "Rename bucket", "Email team"], 1, "Kill the key."],
        ["Mock: Lateral Movement", "Workstation to server via SMB admin shares with stolen hash. Hunt 4624 type 3, service creation, hash reuse patterns.", "List evidence for pass-the-hash movement.", "Pass-the-hash uses?", ["Plain password", "Stolen NTLM hash", "MFA push", "Smart card"], 1, "Hash as password."],
        ["Mock: Data Exfiltration", "Staging folder, archive creation, large upload to rare domain. Quantify data, preserve evidence, legal notification path.", "Write impact quantification steps.", "Exfiltration impact needs?", ["Guess", "What data, how much, where to", "Tool name", "User blame"], 1, "Scope the loss."],
      ]),
    ],
  },
  {
    id: "advanced-endpoint", column: "Security Analyst", title: "Advanced Endpoint Investigations", glyph: "💻",
    difficulty: "Hard", hours: 20, kind: "Course",
    blurb: "Deep endpoint forensics: process trees, memory clues, persistence hunting, malware behaviour without running malware.",
    links: [{ label: "Windows IR & Forensics", hash: "#/careers/windows-ir-forensics" }, { label: "SOC Analyst course", hash: "#/soc" }],
    sections: [
      sec("advanced-endpoint", 1, "Process and Memory Clues", "What ran, from what, with what command.", [
        ["Command-Line Analysis", "Encoded PowerShell, rundll32 with odd DLLs, mshta remote URLs — command lines confess. Decode Base64 only in safe tools, never execute.", "Decode a sample encoded string in a safe decoder and explain it.", "Encoded command lines mainly help attackers?", ["Speed", "Hide intent from casual view", "Save disk", "Update Windows"], 1, "Obfuscation."],
        ["Parent-Child Anomalies", "svchost with wrong parent, Office spawning shells, explorer injecting — lineage anomalies beat file names.", "List 5 parent-child pairs that should never happen.", "svchost.exe parent should be?", ["Word", "services.exe", "Browser", "User shell"], 1, "System lineage."],
        ["Memory-Only Malware Signs", "Fileless malware lives in memory and registry. Hunt WMI subscriptions, Run keys and script hosts with network connections.", "List 4 fileless persistence spots.", "Fileless means?", ["No impact", "Little/no file on disk", "No process", "No network"], 1, "Memory and registry."],
      ]),
      sec("advanced-endpoint", 2, "Persistence Hunting", "Every way back in.", [
        ["Run Keys, Tasks, Services", "Check Run/RunOnce, scheduled tasks, services, startup folders, WMI event subscriptions. New entries near incident time are suspects.", "In a lab VM list startup entries and tasks.", "New scheduled task at incident time is?", ["Ignore", "Suspect persistence", "Backup", "Update"], 1, "Time correlation."],
        ["DLL Sideloading", "Legit signed program loads attacker DLL from its folder. Hunt unsigned DLLs loaded by signed binaries in user-writable paths.", "Explain sideloading in 3 lines with example paths.", "Sideloading abuses?", ["Trust in signed program", "Wi-Fi", "BIOS", "Printer"], 0, "Signed host, bad library."],
        ["Browser Persistence", "Malicious extensions, changed search engines and notification permissions persist in browsers. Audit extensions in investigations.", "List your browser extensions and justify each.", "Unknown extension with full site access is?", ["Fine", "Remove and investigate", "Update", "Theme"], 1, "Extension = code in browser."],
      ]),
      sec("advanced-endpoint", 3, "Malware Behaviour Analysis", "Safe analysis habits.", [
        ["Static Triage Without Running", "Hashes, strings, imports and signer info triage files safely. Never run suspect samples outside isolated labs.", "Write static triage steps for a suspect file hash.", "Safest first step with suspect file?", ["Run it", "Hash lookup + static checks", "Email to team", "Rename and run"], 1, "Do not execute."],
        ["Behaviour Indicators", "Process injection, credential dumping, shadow-copy deletion and defence disabling are high-signal behaviours EDR should catch.", "Map 4 behaviours to MITRE tactics.", "Deleting shadow copies suggests?", ["Backup health", "Ransomware preparation", "Update", "Cleanup"], 1, "Remove recovery first."],
        ["Credential Dumping Signs", "LSASS access by non-system processes is credential theft in progress. Isolate, reset exposed credentials, hunt reuse.", "List response steps for LSASS access alert.", "LSASS holds?", ["Wallpapers", "Credential material in memory", "Print queue", "DNS cache only"], 1, "Keys to the kingdom."],
      ]),
      sec("advanced-endpoint", 4, "Endpoint Case Studies", "Full investigations.", [
        ["Case: Malicious Macro", "Invoice macro spawns PowerShell, downloads payload, creates task. Reconstruct chain and containment points.", "Write chain with 5 steps and stop points.", "Earliest stop point was?", ["After encryption", "Block macros / mark-of-web", "After report", "Never"], 1, "Prevent execution."],
        ["Case: Living off the Land", "certutil download, rundll32 execution, bitsadmin persistence. Trusted tools, malicious intent — command lines prove it.", "List LOLBin evidence in this case.", "LOLBin abuse detection relies on?", ["File name only", "Command line + context", "Icon", "Size"], 1, "Context convicts."],
        ["Case: Ransomware Endpoint", "Pre-encryption: discovery, shadow deletion, mass file rename. Isolate, preserve, identify entry, restore clean.", "Write first-hour endpoint actions.", "Preserve before wipe because?", ["Speed", "Evidence for scope/root cause", "Storage", "Habit"], 1, "Evidence first."],
      ]),
    ],
  },

  {
    id: "defending-azure", column: "Security Analyst", title: "Defending Azure", glyph: "☁️",
    difficulty: "Medium", hours: 20, kind: "Course",
    blurb: "Defend Microsoft Azure: Entra ID, Defender, Sentinel, storage and network controls, cloud investigations.",
    links: [{ label: "Cyber Security 101 cloud section", hash: "#/cyber-security-101" }, { label: "SOC Level 2", hash: "#/careers/soc-level-2" }],
    sections: [
      sec("defending-azure", 1, "Azure Identity Defence", "Entra ID is the control plane.", [
        ["Entra ID and Conditional Access", "Conditional Access policies enforce MFA, device compliance and location rules. Report-only mode tests policies before enforcing.", "Design a CA policy: MFA for admins, block legacy auth.", "Legacy auth protocols are risky because they?", ["Are slow", "Bypass MFA", "Use colour", "Need licences only"], 1, "No MFA support."],
        ["Privileged Identity Management", "PIM gives just-in-time admin elevation with approval and time limits. Standing Global Admin is an accident waiting.", "List roles that should be PIM-eligible, not permanent.", "PIM mainly reduces?", ["Cost", "Standing privilege window", "Users", "Logs"], 1, "Just-in-time admin."],
        ["Sign-In Risk and Identity Protection", "Risky sign-ins, impossible travel and leaked credentials trigger step-up MFA or block. Hunt token theft patterns.", "Write response for high-risk sign-in alert.", "Leaked credential detection means password found?", ["In your vault", "In breach data", "On paper", "In email signature"], 1, "Breach corpora."],
      ]),
      sec("defending-azure", 2, "Defender and Sentinel", "Detect and investigate in Azure.", [
        ["Microsoft Defender for Cloud", "Defender for Cloud scores posture, finds misconfigurations and protects workloads. Secure Score trends show progress.", "List 5 posture findings to fix first.", "Secure Score measures?", ["Speed", "Security posture", "Cost", "Users"], 1, "Posture health."],
        ["Sentinel SIEM Basics", "Sentinel collects logs, runs KQL analytics rules, groups incidents. KQL filter-aggregate-join is the core skill.", "Write KQL pseudo-query for failed sign-ins by user.", "KQL is used to?", ["Deploy VMs", "Query logs in Sentinel", "Buy licences", "Design UI"], 1, "Log query language."],
        ["Incident Investigation in Sentinel", "Incident graph links users, hosts, IPs. Timeline and entity pages scope cloud incidents fast.", "Scope a mock Sentinel incident in 5 steps.", "Entity graph helps find?", ["Related users/hosts/IPs", "Office layout", "Prices", "Cables"], 0, "Connected entities."],
      ]),
      sec("defending-azure", 3, "Storage, Network, Workloads", "Lock the data plane.", [
        ["Storage Account Hardening", "Disable public blob access, enforce HTTPS and TLS, use private endpoints and customer keys where needed. Public containers leak.", "Audit checklist for one storage account.", "Public blob access risk is?", ["Slow reads", "Anyone can read data", "Extra cost only", "None"], 1, "Internet-readable data."],
        ["NSG and Azure Firewall", "Network Security Groups filter subnet/NIC traffic; Azure Firewall adds central inspection. Deny internet RDP/SSH always.", "Write NSG rules for a web tier.", "RDP open to internet leads to?", ["Faster admin", "Brute force entry", "Better logs", "Compliance"], 1, "Attackers scan 3389."],
        ["VM and Container Defence", "Patch, EDR, disk encryption, managed identities instead of stored secrets. Containers need image scanning and runtime alerts.", "Replace stored secrets with managed identity: explain how.", "Managed identity removes?", ["Users", "Stored credentials in code", "VMs", "Logs"], 1, "No secret to leak."],
      ]),
      sec("defending-azure", 4, "Azure Incident Cases", "Realistic cloud cases.", [
        ["Case: Token Theft", "Stolen refresh token replays from new country. Revoke sessions, reset, check CA gaps, hunt mailbox rules.", "Write containment order for token theft.", "Revoking sessions does what?", ["Deletes user", "Invalidates stolen tokens", "Stops email forever", "Patches VM"], 1, "Kill token value."],
        ["Case: Public Storage Leak", "Container made public, data listed by scanner. Close access, check access logs, notify per policy.", "Write leak response checklist.", "First step on public container?", ["Wait", "Remove public access", "Rename files", "Email all"], 1, "Close the door."],
        ["Case: Crypto Mining VM", "Compromised VM mines crypto, costs spike. Isolate, snapshot, find entry (open SSH), rebuild clean.", "List entry-point checks for mining VM.", "Mining VM first sign often?", ["Cost/CPU spike", "New wallpaper", "Faster network", "Fewer logs"], 0, "Resource abuse shows."],
      ]),
    ],
  },
  {
    id: "windows-ir-forensics", column: "Security Analyst", title: "Windows Incident Response & Forensics", glyph: "🪟",
    difficulty: "Hard", hours: 22, kind: "Course",
    blurb: "Windows IR: volatile evidence, artefacts, timeline forensics, malware persistence, reporting.",
    links: [{ label: "Advanced Endpoint Investigations", hash: "#/careers/advanced-endpoint" }, { label: "SOC Analyst course", hash: "#/soc" }],
    sections: [
      sec("windows-ir-forensics", 1, "IR Process on Windows", "Contain without destroying evidence.", [
        ["Order of Volatility", "Capture RAM and network connections before disk, disk before logs expire. Pulling power destroys memory evidence.", "Order evidence capture for a live compromised host.", "Pulling power first loses?", ["Disk files", "RAM evidence", "Backups", "Tickets"], 1, "Memory vanishes."],
        ["Live Response Triage", "Logged-on users, processes, connections, autoruns, recent files — collect with trusted tools from clean media.", "Write live triage command list (whoami, netstat, tasklist...).", "Trusted tools run from?", ["Infected disk only", "Clean external media", "Email", "Browser"], 1, "Avoid trojaned tools."],
        ["Isolation Choices", "Network isolate via EDR, keep power for memory, disable accounts centrally. Full shutdown is last resort.", "Choose isolation for ransomware vs stealth APT: explain difference.", "EDR network isolation keeps?", ["Attacker access", "Host powered for evidence", "Internet", "Shares open"], 1, "Contain + preserve."],
      ]),
      sec("windows-ir-forensics", 2, "Windows Artefacts", "Where Windows remembers.", [
        ["Registry Artefacts", "Run keys, UserAssist, RecentDocs, Shimcache and Amcache prove execution and persistence. Registry is a diary.", "List 4 registry artefacts and what each proves.", "Amcache proves?", ["Wallpaper", "Program execution history", "Wi-Fi speed", "Print jobs"], 1, "Execution evidence."],
        ["Prefetch, LNK, Jump Lists", "Prefetch shows program runs, LNK files show opened documents, jump lists show recent app files. Timeline gold.", "Explain how LNK files help phishing cases.", "Prefetch helps prove?", ["Program ran and when", "Password strength", "Network route", "User mood"], 0, "Run evidence."],
        ["Event Log Forensics", "Security, System, PowerShell and Sysmon logs reconstruct logons, services, scripts. Watch for log clearing (1102).", "Hunt list: 1102, 7045, 4720, 4625 patterns.", "Event 1102 means?", ["Logon success", "Audit log cleared", "Service start", "User created"], 1, "Evidence destruction."],
      ]),
      sec("windows-ir-forensics", 3, "Disk and Timeline Forensics", "Build the story.", [
        ["File System Timeline", "Created/modified/accessed times plus MFT records place files in the incident story. Timestomping fakes times — cross-check sources.", "Build mini timeline from 5 file artefacts.", "Timestomping is?", ["Backup", "Faking file timestamps", "Patching", "Encryption"], 1, "Anti-forensics."],
        ["Browser Forensics", "History, downloads, cache and extensions show phishing visits and payload sources.", "List browser artefacts for a download case.", "Download history proves?", ["File source URL and time", "Password", "RAM size", "Printer"], 0, "Source trail."],
        ["Deleted File Recovery Basics", "Deleted files linger in unallocated space and shadow copies. Forensic images preserve everything bit-for-bit with hashes.", "Explain imaging + hash verification in 3 lines.", "Forensic image hash proves?", ["Speed", "Copy unchanged since capture", "Guilt", "Ownership"], 1, "Integrity proof."],
      ]),
      sec("windows-ir-forensics", 4, "Reporting and Recovery", "Close the case properly.", [
        ["Forensic Report Structure", "Summary, scope, timeline, findings with artefacts, impact, recommendations. Every claim tied to evidence.", "Draft report outline for mock case.", "Findings must tie to?", ["Opinions", "Artefacts/evidence", "Rumours", "Tool ads"], 1, "Evidence-backed."],
        ["Eradication Checklist", "Remove persistence, reset credentials, patch entry, rebuild when trust is gone. Partial cleanup invites return.", "Write eradication checklist for AD compromise.", "Rebuild is needed when?", ["Always", "Trust in host/domain is lost", "Never", "User asks"], 1, "Trust decision."],
        ["Lessons Into Detections", "Each case leaves new detections: rule for the persistence used, alert for the entry vector, hunt for siblings.", "Turn one case finding into a detection rule.", "Best case output besides report?", ["New detections", "Blame", "Silence", "Tool purchase only"], 0, "Prevent repeat."],
      ]),
    ],
  },

  {
    id: "jr-pentester", column: "Penetration Tester", title: "Jr Penetration Tester", glyph: "🧪",
    difficulty: "Easy", hours: 22, kind: "Course",
    blurb: "Ethical hacking foundations in legal labs only: recon, scanning, web basics, privilege escalation concepts, reporting.",
    links: [{ label: "Bug Bounty course (70 lessons)", hash: "#/bug-bounty" }, { label: "Pre Security", hash: "#/pre-security" }],
    sections: [
      sec("jr-pentester", 1, "Ethics, Scope, Method", "Permission first, always.", [
        ["Legal Scope Rules", "Test only systems you own or have written permission for: labs, CTFs, bug bounty scope. Out-of-scope testing is a crime, not a skill.", "Write scope rules for a practice engagement.", "No permission means?", ["Test carefully", "Do not test", "Test at night", "Test small"], 1, "Permission or stop."],
        ["Pentest Phases", "Recon, scanning, enumeration, exploitation, privilege escalation, reporting. Most time is enumeration, not exploitation.", "Map phases to one lab machine walkthrough.", "Most pentest time goes to?", ["Exploits", "Enumeration", "Reporting cover", "Waiting"], 1, "Know the target."],
        ["Lab Setup Safety", "Isolated VM network, snapshots, no real credentials. Break labs, not your main machine or network.", "Sketch your isolated lab network.", "Snapshots help you?", ["Hide crime", "Reset lab safely", "Speed internet", "Skip learning"], 1, "Safe reset."],
      ]),
      sec("jr-pentester", 2, "Recon and Scanning", "Map the attack surface.", [
        ["Passive Recon", "DNS records, certificate transparency, public docs reveal subdomains and tech without touching the target.", "List passive sources for a practice domain you own.", "Passive recon means?", ["No direct target contact", "Fast scanning", "Password guessing", "Exploiting"], 0, "Observe publicly."],
        ["Nmap Essentials", "Host discovery, port scan, service/version detection, scripts. Read output like a map: open ports are doors with name plates.", "In your lab scan your own VM and explain each open port.", "Service version detection helps find?", ["Known vulnerable versions", "User passwords", "Wi-Fi name", "Backups"], 0, "Version = vuln clues."],
        ["Enumeration Depth", "SMB shares, web directories, users, versions — enumeration turns ports into paths. Document everything.", "Enumerate one lab service fully and note findings.", "Enumeration answers?", ["What exactly is here and weak?", "Who is CEO", "Office address", "Budget"], 0, "Detail before attack."],
      ]),
      sec("jr-pentester", 3, "Exploitation Basics (Lab Only)", "Known vulns, weak creds, misconfig.", [
        ["Vulnerability Research", "Match service versions to CVEs, check exploit reliability, understand impact before running anything in lab.", "Research one lab service CVE and summarise impact.", "CVE ID identifies?", ["A known vulnerability", "A user", "A port", "A company"], 0, "Vuln catalogue."],
        ["Weak Credentials and Misconfig", "Default passwords, open shares and writable services are common lab wins. In real life they are critical findings.", "Audit your lab VM for default/weak settings.", "Default admin password is?", ["Fine", "Critical finding", "Feature", "Backup"], 1, "Known keys."],
        ["Privilege Escalation Concepts", "Sudo rights, SUID binaries, writable services, unquoted paths — privesc turns small access into admin in labs.", "In lab, check sudo -l and explain each right.", "SUID binary runs with?", ["Your rights", "Owner's rights (often root)", "No rights", "Guest rights"], 1, "Owner privileges."],
      ]),
      sec("jr-pentester", 4, "Reporting Like a Pro", "Findings that get fixed.", [
        ["Finding Structure", "Title, severity, affected asset, evidence, impact, reproduction, fix. Developers fix what they understand.", "Write one lab finding in full structure.", "Impact section explains?", ["Tool used", "Business harm if exploited", "Your CV", "Scan time"], 1, "Why it matters."],
        ["CVSS in Reports", "Score severity with CVSS, then adjust for real exposure. Critical in lab may be medium behind controls — say why.", "Score one finding and justify vector choices.", "CVSS range is?", ["0-5", "0-10", "1-100", "A-F only"], 1, "Ten-point scale."],
        ["Retest and Closure", "After fixes, retest the exact steps, confirm closure, note residual risk. Pentest value is risk removed.", "Write retest plan for one finding.", "Retest proves?", ["Fix works", "Report pretty", "Tool updated", "Scope grew"], 0, "Verified closure."],
      ]),
    ],
  },
  {
    id: "pt1-prep", column: "Penetration Tester", title: "Jr Penetration Tester (PT1) Prep", glyph: "🎯",
    difficulty: "Medium", hours: 16, kind: "Certification prep",
    blurb: "Preparation for an external PT1-style junior pentest exam: lab method, enumeration speed, reporting. We prepare you; we do not issue that certificate.",
    links: [{ label: "Jr Penetration Tester path", hash: "#/careers/jr-pentester" }, { label: "Bug Bounty course", hash: "#/bug-bounty" }],
    sections: [
      sec("pt1-prep", 1, "Exam Method", "How practical pentest exams work.", [
        ["Time-Boxed Enumeration", "Exams reward systematic enumeration over random exploits. Checklist per service, notes per host, flags as proof.", "Build your per-host enumeration checklist.", "Random exploit spraying mainly wastes?", ["Time and stability", "Nothing", "Marks only", "Disk"], 0, "Method beats luck."],
        ["Note-Taking System", "Hosts, ports, creds, paths, screenshots with timestamps. Good notes turn partial access into full chains.", "Set up notes template for exam labs.", "Creds found should be?", ["Memorised", "Recorded securely in notes", "Shared publicly", "Ignored"], 1, "Record everything."],
        ["Flag and Proof Discipline", "Capture flags, whoami, hostname and proof files exactly as instructed. Wrong proof format loses earned marks.", "Write proof checklist per compromised host.", "Proof usually includes?", ["Flag + identity evidence", "Opinion", "Tool version", "Mood"], 0, "Evidence format."],
      ]),
      sec("pt1-prep", 2, "Core Lab Skills", "Web, SMB, SSH, databases.", [
        ["Web Enumeration Speed", "Directories, parameters, tech stack, default pages. Gobuster-style wordlists in labs reveal hidden admin paths.", "Enumerate a lab web app and map routes.", "Hidden admin page found by?", ["Directory brute force in lab", "Guessing CEO name", "Ping", "DNS only"], 0, "Wordlist discovery."],
        ["SMB and Share Hunting", "Null sessions, readable shares, sensitive files in labs teach credential hunting. Real environments must lock shares down.", "In lab list shares and permissions.", "Readable share with passwords is?", ["Normal", "Critical exposure", "Backup", "Feature"], 1, "Secrets in shares."],
        ["Password Attacks in Labs", "Hydra-style guessing only against lab targets with provided wordlists. Lockouts and MFA stop this in real life.", "Explain why lockout policy matters in report.", "Account lockout defends against?", ["Phishing", "Online password guessing", "Malware", "DDoS"], 1, "Limits guesses."],
      ]),
      sec("pt1-prep", 3, "Privilege Escalation Drills", "Linux and Windows lab privesc.", [
        ["Linux Privesc Checklist", "sudo -l, SUID, cron jobs, writable PATH, kernel version, stored creds. Check in order, document each.", "Run checklist on lab VM and note results.", "Writable cron script run by root gives?", ["Nothing", "Root code execution path", "Faster boot", "Backup"], 1, "Root runs your code."],
        ["Windows Privesc Checklist", "Service permissions, unquoted paths, AlwaysInstallElevated, stored credentials, token privileges in labs.", "Run checklist on lab Windows VM.", "Unquoted service path risk is?", ["Slow start", "Plant executable in path", "Print error", "None"], 1, "Path hijack."],
        ["Credential Reuse Chains", "One password reused across hosts turns single compromise into domain-wide. Labs teach spray carefully, report reuse as finding.", "Map cred reuse in your lab notes.", "Password reuse impact is?", ["Convenience only", "One leak, many systems", "Faster logon", "Compliance"], 1, "Chain effect."],
      ]),
      sec("pt1-prep", 4, "Mock Exam and Report", "Full practice run.", [
        ["Mock Lab Run", "Timed lab: enumerate, exploit, escalate, capture proof, note times per phase. Review where minutes leaked.", "Do one timed lab and log phase times.", "Reviewing phase times helps?", ["Improve method speed", "Nothing", "Hide mistakes", "Skip report"], 0, "Measure to improve."],
        ["Report Under Time", "Write findings as you go, screenshots named, severity justified. Last-minute reports lose detail and marks.", "Draft report skeleton before mock lab.", "Best report habit is?", ["Write at end from memory", "Write findings during testing", "Skip evidence", "Only flags"], 1, "Contemporaneous notes."],
        ["Exam Day Plan", "Checklist, notes template, time boxes, skip-stuck rule, proof capture. Calm method beats heroics.", "Write your exam day plan.", "Stuck 30 minutes on one host?", ["Keep brute forcing", "Move on, return later", "Quit", "Random exploits"], 1, "Protect total score."],
      ]),
    ],
  },
  {
    id: "web-app-pentesting", column: "Penetration Tester", title: "Web Application Pentesting", glyph: "🕸️",
    difficulty: "Medium", hours: 26, kind: "Course",
    blurb: "Deep web pentesting in legal labs: auth, access control, injection, XSS, SSRF, business logic, Burp workflow.",
    links: [{ label: "Bug Bounty Advanced Track", hash: "#/bug-bounty" }, { label: "Cyber Security 101 web section", hash: "#/cyber-security-101" }],
    sections: [
      sec("web-app-pentesting", 1, "Burp Workflow Mastery", "Proxy, repeater, intruder discipline.", [
        ["Proxy and Scope Setup", "Route browser through Burp, set scope to lab target, filter noise. Clean history makes analysis possible.", "Set up Burp scope for a legal lab app.", "Scope in Burp mainly prevents?", ["Testing out-of-scope hosts", "Slow browser", "Cookies", "TLS"], 0, "Stay in bounds."],
        ["Repeater Method", "Change one variable at a time, compare responses: status, length, timing, content. Science, not spraying.", "Test one parameter with 5 controlled changes in lab.", "Changing one variable at a time gives?", ["Confusion", "Clear cause-effect evidence", "Speed only", "Noise"], 1, "Controlled tests."],
        ["Intruder With Care", "Fuzzing finds hidden params and values, but rate and scope matter. In labs only, with wordlists you understand.", "Fuzz one lab parameter and analyse length differences.", "Response length differences often indicate?", ["Different app behaviour worth checking", "Nothing", "Network speed", "Font size"], 0, "Behaviour signal."],
      ]),
      sec("web-app-pentesting", 2, "Auth and Access Control", "Sessions, IDOR, privilege boundaries.", [
        ["Session Management Flaws", "Weak tokens, no expiry, fixation and missing logout invalidation break auth. Test token entropy and lifecycle in labs.", "Check lab session cookie flags and expiry.", "HttpOnly cookie flag prevents?", ["XSS reading cookie via script", "All attacks", "CSRF fully", "SQLi"], 0, "Script access blocked."],
        ["IDOR Deep Dive", "Horizontal and vertical IDOR: same-role other user, lower-role admin function. Two-account method proves safely.", "Test lab IDOR with your two accounts.", "Vertical IDOR means?", ["Taller screen", "Low user reaching admin function", "Same user data", "Slow API"], 1, "Privilege boundary."],
        ["JWT Attacks in Labs", "alg none, weak secrets, kid injection, claim tampering. Server must verify signature and algorithm allow-list.", "Decode a lab JWT and list claims to test.", "JWT security depends on?", ["Pretty format", "Signature verification", "Long token", "Base64"], 1, "Verify signature."],
      ]),
      sec("web-app-pentesting", 3, "Injection and XSS", "Classic bugs, modern context.", [
        ["SQL Injection Method", "Error, boolean, time and union techniques in labs. Parameterised queries are the fix; WAF is only a layer.", "In legal lab confirm boolean-based behaviour safely.", "Real SQLi fix is?", ["Hide errors only", "Parameterised queries", "Longer passwords", "HTTPS"], 1, "Separate code/data."],
        ["XSS Contexts", "Reflected, stored, DOM — context decides payload and impact. Output encoding per context is the fix.", "Find reflection context in a lab page.", "Stored XSS impact is higher because?", ["It persists for victims", "It is colourful", "It needs no browser", "It is faster"], 0, "Persistent victims."],
        ["SSRF and XXE Concepts", "SSRF makes server fetch attacker URLs, reaching internal metadata. XXE abuses XML parsers to read files. Allow-lists and parser hardening fix.", "Explain cloud metadata SSRF risk in 3 lines.", "SSRF danger in cloud is reaching?", ["Metadata service credentials", "Wallpaper", "Print queue", "DNS cache"], 0, "Internal credentials."],
      ]),
      sec("web-app-pentesting", 4, "Business Logic and APIs", "Bugs scanners miss.", [
        ["Business Logic Flaws", "Price tampering, coupon reuse, race conditions, workflow skipping. Think like a dishonest customer with a proxy.", "Map checkout flow and list trust points.", "Race condition bug needs?", ["Fast repeated requests", "Slow network", "Big monitor", "Admin rights"], 0, "Timing window."],
        ["API Security Testing", "BOLA/IDOR, mass assignment, excessive data exposure, rate limits. APIs need object-level auth on every endpoint.", "Test lab API object access with two accounts.", "BOLA is API version of?", ["XSS", "IDOR", "CSRF", "SSRF"], 1, "Object auth failure."],
        ["Report Web Findings", "Request/response evidence, affected users, business impact, fix guidance. Reproducible steps get bugs fixed and paid.", "Write one web finding with full evidence.", "Best evidence includes?", ["Raw request/response", "Opinion", "Tool screenshot only", "CVSS only"], 0, "Reproducible proof."],
      ]),
    ],
  },

  {
    id: "web1-prep", column: "Penetration Tester", title: "Web App Pentester Level 1 (WEB1) Prep", glyph: "🏆",
    difficulty: "Medium", hours: 18, kind: "Certification prep",
    blurb: "Preparation for an external WEB1-style web pentest exam: methodical web testing and reporting. We prepare you; we do not issue that certificate.",
    links: [{ label: "Web Application Pentesting", hash: "#/careers/web-app-pentesting" }, { label: "Bug Bounty course", hash: "#/bug-bounty" }],
    sections: [
      sec("web1-prep", 1, "Exam Web Method", "Coverage without chaos.", [
        ["Attack Surface Mapping", "Crawl, list routes, params, roles, file uploads, APIs. Coverage map prevents missing whole features in exams.", "Map a lab app surface in a table.", "Mapping first prevents?", ["Missing features", "Slow start only", "Cookies", "TLS errors"], 0, "Coverage discipline."],
        ["Role Matrix Testing", "Test each function as anonymous, user, admin. Access matrix reveals broken authorisation quickly.", "Build role matrix for lab app.", "Role matrix compares?", ["Access per role", "Page colours", "Load times", "Fonts"], 0, "Who can do what."],
        ["Evidence Capture", "Save request/response pairs, screenshots, timestamps per finding during testing. Exam reports need proof.", "Set evidence folder structure for mock.", "Evidence saved during testing avoids?", ["Reproducing from memory later", "All work", "Scope", "Fixes"], 0, "Capture live."],
      ]),
      sec("web1-prep", 2, "High-Value Bug Classes", "What exams plant.", [
        ["Access Control Cases", "IDOR, forced browsing, privilege escalation via parameter tampering. Two accounts, systematic ID swaps in labs.", "Run IDOR checklist on lab app.", "Forced browsing means?", ["Guessing admin URL directly", "Fast clicking", "Bookmarks", "Cache"], 0, "Direct URL access."],
        ["Injection Cases", "SQLi, command injection, SSTI patterns in labs. Confirm with safe proofs, never destructive payloads.", "List safe proof methods per injection type.", "Safe SQLi proof uses?", ["Drop table", "Boolean/time difference", "Delete users", "Dump all data"], 1, "Non-destructive proof."],
        ["Upload and File Cases", "Extension bypass, path traversal, unrestricted upload in labs. Server must validate type, store safely, never execute uploads.", "Test lab upload validation checklist.", "Upload fix includes?", ["Trust extension", "Validate content + store outside webroot", "Bigger limit", "Rename only"], 1, "Defence layers."],
      ]),
      sec("web1-prep", 3, "Auth and Session Cases", "Login, reset, tokens.", [
        ["Password Reset Flaws", "Predictable tokens, host-header poisoning, token reuse, no expiry. Reset flow is auth's back door.", "Audit lab reset flow step by step.", "Reset token must be?", ["Predictable", "Random, single-use, expiring", "Username-based", "Permanent"], 1, "Token hygiene."],
        ["Brute Force Protections", "Rate limiting, lockout, MFA, breached-password checks. Test protections exist in labs, report absence.", "Check lab login protections list.", "Credential stuffing uses?", ["Breached password lists", "Random typing", "Phishing only", "Malware"], 0, "Reuse at scale."],
        ["CSRF and SameSite", "State-changing requests need anti-CSRF tokens and SameSite cookies. Test token presence and validation in labs.", "Check lab forms for CSRF tokens.", "CSRF tricks browser into?", ["Sending authenticated request", "Mining crypto", "Deleting logs", "Patching"], 0, "Forged request."],
      ]),
      sec("web1-prep", 4, "Mock Web Exam", "Timed full run.", [
        ["Mock App Run", "Timed lab app: map, test roles, find planted bugs, capture evidence. Log time per bug class.", "Do timed mock and review coverage map.", "Coverage map review shows?", ["Untested features", "Score only", "Tool version", "Nothing"], 0, "Gaps visible."],
        ["Severity Justification", "Impact x exploitability x affected users. Exam marks for reasoning, not just bug count.", "Justify severity for 3 mock findings.", "Stored XSS on admin page severity is?", ["Low always", "High — admin session risk", "Info", "None"], 1, "Victim privilege."],
        ["Final Report Polish", "Executive summary, findings table, detailed evidence, fix roadmap. Clear reports are professional proof.", "Write summary for mock exam.", "Fix roadmap orders by?", ["Alphabet", "Risk and effort", "Tool name", "Page order"], 1, "Risk-first fixes."],
      ]),
    ],
  },
  {
    id: "web-red-teaming", column: "Penetration Tester", title: "Web Application Red Teaming", glyph: "🔴",
    difficulty: "Hard", hours: 24, kind: "Course",
    blurb: "Adversary-style web operations in authorised labs: chaining bugs, evading detection, objective-based testing.",
    links: [{ label: "Web Application Pentesting", hash: "#/careers/web-app-pentesting" }, { label: "Red Teaming", hash: "#/careers/red-teaming" }],
    sections: [
      sec("web-red-teaming", 1, "Red Team Web Mindset", "Objectives, not bug counts.", [
        ["Objective-Based Testing", "Red teams chase objectives: data access, admin control, persistence — chaining small bugs into big impact within rules of engagement.", "Define objective and rules for a lab exercise.", "Rules of engagement define?", ["Allowed targets/actions", "Tool colours", "Report font", "Lunch"], 0, "Boundaries first."],
        ["Bug Chaining", "SSRF to metadata to cloud keys; XSS to admin session to RCE via plugin. Chains multiply severity.", "Design a 3-bug chain on paper for lab app.", "Chaining mainly increases?", ["Impact", "Noise only", "Cost", "Time always"], 0, "Combined impact."],
        ["Detection Awareness", "Know what WAF/SIEM sees: request patterns, user agents, timing. Red team success includes testing blue detection.", "List logs your lab attacks generate.", "Purple teaming means?", ["Red+blue collaboration", "New tool", "Solo hacking", "Report style"], 0, "Learn together."],
      ]),
      sec("web-red-teaming", 2, "Advanced Web Attacks (Lab)", "Deserialization, smuggling, cache.", [
        ["Request Smuggling Concepts", "Front-end/back-end length disagreement desyncs requests. Labs teach detection safely; real testing needs explicit permission.", "Explain CL.TE vs TE.CL in simple words.", "Smuggling abuses?", ["Parser disagreement", "Passwords", "DNS", "TLS version"], 0, "Two parsers differ."],
        ["Cache Poisoning Concepts", "Unkeyed headers poison shared cache for victims. Defence: cache key discipline and header stripping.", "List unkeyed input risks in lab app.", "Cache poisoning affects?", ["Only attacker", "Other users via cached response", "Database only", "Printers"], 1, "Shared cache victims."],
        ["Deserialization Risks", "Untrusted serialized objects can trigger gadget chains to RCE. Never deserialize untrusted data; sign or avoid.", "Explain gadget chain simply.", "Safest deserialization policy is?", ["Trust input", "Avoid/sign untrusted data", "Bigger objects", "XML only"], 1, "Untrusted = danger."],
      ]),
      sec("web-red-teaming", 3, "Auth Bypass Chains", "OAuth, SAML, MFA edges.", [
        ["OAuth Flow Flaws", "Redirect URI validation, state parameter, token leakage. Misconfigured OAuth hands accounts to attackers in labs.", "Audit lab OAuth flow checklist.", "State parameter prevents?", ["CSRF in OAuth flow", "SQLi", "XSS fully", "DDoS"], 0, "Flow integrity."],
        ["SAML and SSO Risks", "Signature wrapping and assertion tampering break SSO trust. Libraries must validate strictly.", "Explain SAML trust in 3 lines.", "SAML security core is?", ["XML signature validation", "Pretty XML", "Long URLs", "Cookies"], 0, "Verify assertions."],
        ["MFA Edge Cases", "Backup codes, remember-device, recovery flows are weaker than main MFA. Test edges in authorised labs.", "List MFA recovery weaknesses to check.", "Weakest MFA link often is?", ["Recovery flow", "App prompt", "Hardware key", "Biometric"], 0, "Edges break."],
      ]),
      sec("web-red-teaming", 4, "Operations and Reporting", "Stealth, safety, value.", [
        ["Operational Safety", "No destructive actions, data minimisation, stop conditions, emergency contacts. Red team trust is earned by restraint.", "Write stop conditions for lab exercise.", "Data minimisation means?", ["Touch only proof data", "Copy everything", "Delete logs", "Hide report"], 0, "Proof, not plunder."],
        ["Detection Gap Report", "Map actions to detections fired/missed with timestamps. Blue team gets a fix list, not just attacker bragging.", "Build detection gap table for mock run.", "Gap report helps blue team?", ["Tune detections", "Feel bad", "Buy tools blindly", "Ignore"], 0, "Improve defence."],
        ["Executive Storytelling", "Tell objective story: entry, chain, impact, what stops it. Boards fund fixes they understand.", "Write 5-line objective story.", "Board cares most about?", ["Payload details", "Business impact and fix", "Tool names", "Flag count"], 1, "Impact language."],
      ]),
    ],
  },
  {
    id: "pt2-prep", column: "Penetration Tester", title: "Penetration Tester Level 2 (PT2) Prep", glyph: "⚔️",
    difficulty: "Hard", hours: 22, kind: "Certification prep",
    blurb: "Preparation for an external PT2-style advanced pentest exam: AD, pivoting, privesc chains. We prepare you; we do not issue that certificate.",
    links: [{ label: "Jr Penetration Tester", hash: "#/careers/jr-pentester" }, { label: "Red Teaming", hash: "#/careers/red-teaming" }],
    sections: [
      sec("pt2-prep", 1, "Advanced Enumeration", "Internal network mapping in labs.", [
        ["Internal Recon Method", "From foothold: users, shares, trusts, routes, services. Map before moving; noise attracts detection.", "Map lab internal network from foothold notes.", "Trust relationships matter because?", ["Access can cross domains", "Speed", "Printing", "Backup"], 0, "Trust = path."],
        ["AD Enumeration", "Users, groups, SPNs, ACLs, GPOs in lab AD. BloodHound-style graphs reveal shortest path to admin.", "List AD objects to enumerate first.", "SPN enumeration finds?", ["Kerberoastable accounts", "Printers", "Wi-Fi", "Backups"], 0, "Service tickets."],
        ["Credential Hunting", "Shares, scripts, config files, memory in labs. Every cred is a key; record source and validity.", "Hunt lab share for config creds safely.", "Hardcoded creds in scripts are?", ["Convenient", "Critical finding", "Normal", "Encrypted"], 1, "Secrets in code."],
      ]),
      sec("pt2-prep", 2, "Pivoting and Movement", "Through footholds, carefully.", [
        ["Pivoting Concepts", "Route traffic through compromised host to reach internal segments in labs. Document paths for report and cleanup.", "Diagram pivot path in lab network.", "Pivoting reaches?", ["Segmented internal hosts", "Internet faster", "Printers only", "Cloud billing"], 0, "Through foothold."],
        ["Pass-the-Hash in Labs", "NTLM hash reuse moves laterally where hashes repeat. Defence: unique local admin passwords (LAPS), credential guard.", "Explain LAPS defence in 3 lines.", "LAPS prevents?", ["Same local admin hash everywhere", "Phishing", "SQLi", "DDoS"], 0, "Unique passwords."],
        ["Kerberos Attacks Lab", "Kerberoasting, AS-REP roasting, ticket forgery concepts in isolated AD labs with strong reporting.", "Compare Kerberoast vs AS-REP roast.", "AS-REP roasting targets accounts with?", ["Pre-auth disabled", "MFA", "Smart cards", "Long passwords"], 0, "No pre-auth."],
      ]),
      sec("pt2-prep", 3, "Privilege Escalation Chains", "From user to domain admin in labs.", [
        ["ACL Abuse Paths", "WriteDacl, GenericAll, ForceChangePassword edges chain to admin. Graph analysis finds shortest abuse path.", "Trace one ACL path on paper.", "GenericAll over user allows?", ["Reset their password", "Print", "Backup", "Nothing"], 0, "Full control edge."],
        ["Delegation Abuse", "Unconstrained/constrained delegation misconfigurations let attackers impersonate users in lab AD.", "Explain delegation risk simply.", "Unconstrained delegation stores?", ["User TGTs on server", "Wallpapers", "Logs only", "DNS"], 0, "Ticket cache danger."],
        ["Domain Dominance Proof", "DCSync rights replicate password hashes. Proof in labs only, report as critical with detection guidance.", "Write DCSync finding with detection notes.", "DCSync mimics?", ["Domain controller replication", "Backup job", "Print spooler", "DHCP"], 0, "Replication abuse."],
      ]),
      sec("pt2-prep", 4, "Mock Advanced Exam", "Multi-host timed run.", [
        ["Mock Network Run", "Timed multi-host lab: foothold, pivot, escalate, objective, proof. Phase timing review after.", "Run mock and log phase times.", "Objective proof needs?", ["Flag/evidence per instructions", "Opinion", "Tool list", "Speed only"], 0, "Exact proof."],
        ["Cleanup and Restoration", "Remove tools, accounts, changes; list every modification. Professional testers leave systems as found.", "Write cleanup checklist.", "Cleanup list proves?", ["Professionalism and safety", "Speed", "Skill only", "Nothing"], 0, "Leave no trace."],
        ["Advanced Report", "Attack narrative, path diagram, per-finding evidence, detection opportunities, fix priority.", "Draft attack narrative outline.", "Path diagram shows?", ["How compromise spread", "Office map", "Budget", "Org chart only"], 0, "Spread story."],
      ]),
    ],
  },
  {
    id: "red-teaming", column: "Penetration Tester", title: "Red Teaming", glyph: "🎭",
    difficulty: "Hard", hours: 30, kind: "Course",
    blurb: "Full red team operations in authorised exercises: planning, initial access, C2 concepts, evasion awareness, purple team value.",
    links: [{ label: "PT2 Prep", hash: "#/careers/pt2-prep" }, { label: "Web Application Red Teaming", hash: "#/careers/web-red-teaming" }],
    sections: [
      sec("red-teaming", 1, "Red Team Planning", "Threat-led, objective-driven.", [
        ["Threat Modelling the Exercise", "Pick realistic adversary TTPs from MITRE, define objectives, rules, deconfliction with blue leadership.", "Write exercise plan with TTP list.", "Deconfliction prevents?", ["Real incident confusion", "All detection", "Reporting", "Learning"], 0, "Safety coordination."],
        ["Rules and Safety", "No destructive actions, data handling rules, stop conditions, get-out-of-jail letter for authorised work.", "Draft rules of engagement checklist.", "Get-out-of-jail letter proves?", ["Authorisation", "Skill", "Speed", "Insurance"], 0, "Written permission."],
        ["Infrastructure Concepts", "Redirectors, domains, C2 separation protect operations and scope. Concepts only; build only in authorised labs.", "Diagram lab C2 infrastructure conceptually.", "Redirector purpose is?", ["Hide/protect C2 endpoint", "Faster Wi-Fi", "Backup", "Printing"], 0, "Layered infra."],
      ]),
      sec("red-teaming", 2, "Initial Access", "Phishing, external, physical concepts.", [
        ["Phishing Campaign Design", "Authorised simulations test people and controls: lure, landing, credential handling ethics, immediate user education.", "Design simulation with education page.", "Simulation ethics require?", ["No shaming, teach users", "Public blame", "Real password storage", "Surprise firing"], 0, "Teach, not trap."],
        ["External Attack Surface", "VPN, mail, web, cloud edges are entry points. Asset inventory accuracy decides exposure.", "List external assets for mock company.", "Unknown shadow IT asset risk is?", ["Unpatched entry point", "Extra cost", "Slow mail", "None"], 0, "Unmanaged door."],
        ["Physical Security Concepts", "Tailgating, badge cloning, lock basics — awareness for defenders. Test only with explicit written authorisation.", "Write physical defence checklist.", "Tailgating defence is?", ["Challenge unknown followers politely", "Open doors", "Share badges", "Ignore"], 0, "Culture + controls."],
      ]),
      sec("red-teaming", 3, "Post-Exploitation Concepts", "Persistence, movement, objectives.", [
        ["Persistence Trade-offs", "Noisy vs stealthy persistence, detection risk, cleanup duty. Every implant needs removal plan.", "Compare persistence options by noise.", "Persistence without cleanup plan is?", ["Professional", "Irresponsible", "Required", "Invisible"], 1, "Always clean up."],
        ["Lateral Movement Awareness", "SMB, WinRM, RDP, WMI movement patterns defenders hunt. Red team maps detection coverage per technique.", "Map movement techniques to log sources.", "WinRM movement logs appear in?", ["PowerShell/WinRM logs", "Print logs", "BIOS", "DHCP only"], 0, "Remote shell trail."],
        ["Objective Actions", "Reach crown-jewel data proof without harming: canary files, screenshot proof, minimal access.", "Define canary objective proof.", "Canary file proves access with?", ["Minimal data risk", "Full exfiltration", "Deletion", "Encryption"], 0, "Safe proof."],
      ]),
      sec("red-teaming", 4, "Purple Team and Reporting", "Turn attacks into defence.", [
        ["Detection Replay", "Replay each TTP with blue team watching telemetry. Tune rules live, retest immediately.", "Plan replay session agenda.", "Replay value is?", ["Verified detection improvement", "Blame", "Tool sales", "Speed"], 0, "Close gaps live."],
        ["ATT&CK Coverage Report", "Techniques attempted vs detected vs prevented. Coverage heatmap guides detection roadmap.", "Build coverage table for mock exercise.", "Prevented vs detected difference is?", ["Blocked vs alerted", "Same", "Cost", "Colour"], 0, "Control outcome."],
        ["Executive Debrief", "Story, impact, systemic fixes: identity, segmentation, detection, training. Fund root causes, not symptoms.", "Write debrief outline.", "Systemic fix example is?", ["MFA everywhere", "One password reset", "New logo", "Bigger monitor"], 0, "Root cause fix."],
      ]),
    ],
  },

  {
    id: "security-engineer", column: "Security Engineer", title: "Security Engineer", glyph: "🏗️",
    difficulty: "Medium", hours: 26, kind: "Course",
    blurb: "Build secure systems: architecture, identity, network segmentation, hardening, logging, automation.",
    links: [{ label: "Cyber Security 101", hash: "#/cyber-security-101" }, { label: "DevSecOps", hash: "#/careers/devsecops" }],
    sections: [
      sec("security-engineer", 1, "Secure Architecture", "Design defence in from day one.", [
        ["Threat Modelling (STRIDE)", "Spoofing, tampering, repudiation, disclosure, DoS, elevation — walk data flows and name threats per component.", "STRIDE one login flow.", "STRIDE helps find?", ["Threats per component", "Prices", "Users", "Cables"], 0, "Structured threats."],
        ["Zero Trust Design", "Never trust network location; verify identity, device, context per request. Segment crown jewels, assume breach.", "Redesign flat network with segments.", "Zero trust core rule is?", ["Trust inside network", "Verify every request", "Bigger firewall", "VPN only"], 1, "Verify explicitly."],
        ["Secure Defaults", "Deny by default, encryption on, logging on, public access off. Defaults decide real-world security.", "List secure defaults for new cloud account.", "Secure default for storage is?", ["Public", "Private", "Anonymous write", "No logging"], 1, "Private first."],
      ]),
      sec("security-engineer", 2, "Identity Engineering", "SSO, MFA, lifecycle.", [
        ["SSO and Federation", "SAML/OIDC single sign-on centralises auth, MFA and deprovisioning. One strong door beats fifty weak ones.", "Map SSO flow for one app.", "SSO main benefit is?", ["Central auth + fast deprovision", "No passwords ever anywhere", "Faster pages", "Free licences"], 0, "Central control."],
        ["MFA Rollout Engineering", "Phishing-resistant MFA for admins, number matching for all, recovery flow hardening, exception tracking.", "Plan MFA rollout phases.", "Strongest MFA is?", ["SMS", "Hardware key / passkey", "Email code", "Security question"], 1, "Phishing-resistant."],
        ["Joiner-Mover-Leaver Automation", "HR-triggered provisioning and deprovisioning, access reviews, orphan account alerts. Automation removes human delay.", "Design leaver process with SLA.", "Leaver access must end?", ["Next month", "Immediately on exit", "After audit", "Never"], 1, "Same-day cutoff."],
      ]),
      sec("security-engineer", 3, "Hardening and Logging", "Systems that resist and report.", [
        ["CIS Benchmark Hardening", "CIS baselines disable weak protocols, enforce password/lockout, audit policy. Measure compliance continuously.", "Apply 5 CIS settings in lab VM.", "CIS benchmarks provide?", ["Hardening baselines", "Attack tools", "Prices", "Users"], 0, "Known-good config."],
        ["Logging Architecture", "Central SIEM, time sync, log retention, tamper protection. No logs, no investigation.", "Design log pipeline for 3 sources.", "Time sync matters for?", ["Timeline correlation", "Speed", "Colour", "Storage"], 0, "Aligned clocks."],
        ["Vulnerability Management", "Scan, prioritise by exploitability/exposure, patch SLA, exception expiry, metrics that drive action.", "Write patch SLA table by severity.", "Patch priority uses?", ["CVSS + exposure + exploitation", "Alphabet", "Age only", "Vendor"], 0, "Risk-based order."],
      ]),
      sec("security-engineer", 4, "Automation and Metrics", "Scale security with code.", [
        ["Security Automation", "Auto-disable leaked keys, isolate infected hosts, ticket creation from alerts. Automate response, keep human approval for destructive steps.", "Design one safe automation with approval gate.", "Destructive automation needs?", ["Human approval gate", "No logs", "Speed only", "Blind trust"], 0, "Guardrails."],
        ["Policy as Code", "Guardrails in code: block public buckets, require encryption, tag owners. Prevent beats detect.", "Write pseudo-policy blocking public storage.", "Policy as code mainly?", ["Prevents misconfiguration", "Writes reports", "Buys tools", "Trains users"], 0, "Preventive control."],
        ["Security Metrics That Matter", "MTTD, MTTR, patch SLA compliance, MFA coverage, phishing report rate. Metrics drive budgets and behaviour.", "Pick 5 metrics with targets.", "MTTR measures?", ["Response time", "Revenue", "Users", "Uptime only"], 0, "Mean time to respond."],
      ]),
    ],
  },
  {
    id: "devsecops", column: "Security Engineer", title: "DevSecOps", glyph: "🔁",
    difficulty: "Medium", hours: 22, kind: "Course",
    blurb: "Security inside CI/CD: SAST, SCA, secrets scanning, container and IaC security, supply chain defence.",
    links: [{ label: "Security Engineer", hash: "#/careers/security-engineer" }, { label: "Bug Bounty course", hash: "#/bug-bounty" }],
    sections: [
      sec("devsecops", 1, "Shift Left Foundations", "Find bugs where they are born.", [
        ["Secure SDLC", "Threat model, secure coding, review, test, deploy, monitor. Security gates per phase, not one final audit.", "Map gates for one feature lifecycle.", "Shift left means?", ["Test earlier in development", "Move servers", "Hire later", "Skip testing"], 0, "Earlier = cheaper."],
        ["SAST in Pipeline", "Static analysis finds injection, XSS patterns in code. Tune rules, fail builds only on high confidence.", "Add SAST step plan to sample pipeline.", "SAST analyses?", ["Source code", "Running traffic only", "Users", "Network"], 0, "Code scanning."],
        ["DAST and IAST Basics", "Dynamic testing attacks running app in staging. Complement SAST: runtime behaviour vs code patterns.", "Plan DAST scan for staging app.", "DAST needs?", ["Running application", "Only code", "Users", "Printers"], 0, "Live app testing."],
      ]),
      sec("devsecops", 2, "Dependencies and Secrets", "Supply chain defence.", [
        ["SCA and SBOM", "Software composition analysis finds vulnerable libraries; SBOM lists ingredients. Log4Shell taught everyone why.", "Generate SBOM concept list for sample app.", "SBOM is?", ["Ingredient list of software", "Backup", "Firewall rule", "User list"], 0, "Software ingredients."],
        ["Secrets Scanning", "Pre-commit and CI scanning blocks keys in Git. Leaked secret = rotate first, clean history second.", "Add secrets scan gate plan.", "Leaked key first action?", ["Rotate/revoke", "Delete commit only", "Ignore", "Rename repo"], 0, "Kill key value."],
        ["Dependency Pinning and Updates", "Pin versions, verify hashes, automated update PRs with tests. Unpinned deps invite supply-chain surprises.", "Write dependency update policy.", "Hash verification prevents?", ["Tampered package use", "Slow builds", "Bugs", "Users"], 0, "Integrity check."],
      ]),
      sec("devsecops", 3, "Container and IaC Security", "Images and infrastructure as code.", [
        ["Container Image Scanning", "Scan base images, minimal images, non-root user, read-only filesystem. Smaller image, smaller attack surface.", "Harden sample Dockerfile checklist.", "Running container as root risks?", ["Container escape impact", "Speed", "Colour", "Logs"], 0, "Privilege blast."],
        ["IaC Scanning", "Terraform/CloudFormation scans catch public buckets and open security groups before deploy.", "List 5 IaC checks for cloud deploy.", "IaC scan happens?", ["Before deployment", "After breach", "Yearly", "Never"], 0, "Prevent misconfig."],
        ["Kubernetes Security Basics", "RBAC least privilege, network policies, pod security standards, secrets management, audit logs.", "Design namespace isolation plan.", "Network policy controls?", ["Pod-to-pod traffic", "User passwords", "DNS names", "Backups"], 0, "Segment workloads."],
      ]),
      sec("devsecops", 4, "Pipeline Hardening", "Protect the factory.", [
        ["CI/CD Attack Surface", "Compromised runners, poisoned dependencies, stolen tokens build malicious releases. Isolate runners, short-lived tokens.", "Threat model sample pipeline.", "Short-lived CI tokens limit?", ["Stolen token window", "Build speed", "Users", "Logs"], 0, "Expiry defence."],
        ["Artifact Signing", "Sign builds, verify before deploy, provenance attestations. Know who built what from which code.", "Design sign-and-verify flow.", "Provenance proves?", ["Build origin and process", "Price", "User count", "Speed"], 0, "Origin proof."],
        ["Security Gates and Exceptions", "Fail on critical, warn on medium, exception with expiry and owner. Gates without exceptions get bypassed.", "Write gate policy with exception process.", "Exception needs?", ["Owner + expiry", "Forever pass", "Silence", "Tool off"], 0, "Time-boxed risk."],
      ]),
    ],
  },
  {
    id: "defending-aws", column: "Security Engineer", title: "Defending AWS", glyph: "🌩️",
    difficulty: "Medium", hours: 20, kind: "Course",
    blurb: "Defend AWS: IAM, GuardDuty, CloudTrail, S3, VPC, incident response in the cloud.",
    links: [{ label: "Defending Azure", hash: "#/careers/defending-azure" }, { label: "Security Engineer", hash: "#/careers/security-engineer" }],
    sections: [
      sec("defending-aws", 1, "AWS IAM Defence", "Identity is the perimeter.", [
        ["IAM Users, Roles, Policies", "Roles for workloads, MFA for humans, least-privilege policies, no root daily use. Policy simulator tests before deploy.", "Write least-privilege policy for S3 read one bucket.", "Root account should be?", ["Daily admin", "Locked with MFA, rarely used", "Shared", "No MFA"], 1, "Protect root."],
        ["Permission Boundaries and SCPs", "Service control policies guard whole org: deny leaving org, deny disabling CloudTrail. Guardrails beat reminders.", "Draft 3 SCP guardrails.", "SCP denying CloudTrail stop prevents?", ["Attacker blinding logs", "Backups", "Users", "Billing"], 0, "Protect audit trail."],
        ["Access Analyzer", "Find external access, unused permissions, policy risks. Remove unused access continuously.", "Plan quarterly access cleanup.", "Unused permissions should be?", ["Kept forever", "Removed", "Shared", "Hidden"], 1, "Shrink surface."],
      ]),
      sec("defending-aws", 2, "Detection in AWS", "GuardDuty, CloudTrail, Security Hub.", [
        ["CloudTrail Everywhere", "Management and data events, multi-region, log file validation, separate log account. Attackers first target logs.", "Design CloudTrail org trail.", "Separate log account prevents?", ["Attacker deleting evidence", "Slow queries", "Cost", "Users"], 0, "Evidence isolation."],
        ["GuardDuty Findings", "Threat intel, anomaly and malware findings prioritised by severity. Automate response for critical types.", "Triage 3 sample GuardDuty findings.", "GuardDuty mainly provides?", ["Threat detection findings", "Backups", "DNS", "Billing"], 0, "Managed detection."],
        ["Security Hub and Config", "Config rules check compliance continuously; Security Hub aggregates findings and scores.", "List 5 Config rules to enable.", "Config rule example is?", ["S3 public access blocked", "User mood", "Page speed", "Font"], 0, "Compliance checks."],
      ]),
      sec("defending-aws", 3, "Data and Network Defence", "S3, VPC, encryption.", [
        ["S3 Hardening", "Block public access account-wide, bucket policies, encryption, versioning, access logging, Macie for sensitive data.", "Audit checklist for S3 bucket.", "Versioning helps against?", ["Accidental/malicious deletion", "Slow reads", "DNS", "Users"], 0, "Recover objects."],
        ["VPC Design", "Private subnets, NAT, security groups, NACLs, VPC endpoints, flow logs. No direct internet for databases ever.", "Design 3-tier VPC.", "Database subnet should have?", ["Internet gateway route", "No direct internet route", "Public IP", "Open SG"], 1, "Private data tier."],
        ["KMS and Secrets Manager", "Envelope encryption, key policies, automatic rotation, audit key usage. Secrets never in code or env files in Git.", "Design secret rotation plan.", "KMS key policy controls?", ["Who can use/decrypt with key", "Page colour", "Users", "Backups only"], 0, "Key access control."],
      ]),
      sec("defending-aws", 4, "AWS Incident Cases", "Cloud IR playbooks.", [
        ["Case: Leaked Access Key", "Deactivate key, check CloudTrail for usage, rotate related secrets, hunt persistence (new users/roles).", "Write leaked-key playbook steps.", "First step leaked key?", ["Deactivate", "Watch", "Rename user", "Email"], 0, "Kill access."],
        ["Case: Public S3 Exposure", "Close public access, analyse access logs, identify data, notify per policy, add preventive SCP/Config.", "Write exposure response checklist.", "Preventive control after leak is?", ["Block public access + Config rule", "Hope", "Rename bucket", "Delete logs"], 0, "Prevent repeat."],
        ["Case: EC2 Compromise", "Isolate security group, snapshot volumes, capture metadata/logs, rebuild from clean AMI, patch entry.", "Write EC2 isolation steps.", "Snapshot before rebuild preserves?", ["Evidence", "Speed", "Cost", "Users"], 0, "Forensic copy."],
      ]),
    ],
  },

  {
    id: "ai-security", column: "AI Security", title: "AI Security", glyph: "🤖",
    difficulty: "Medium", hours: 20, kind: "Course",
    blurb: "Secure AI systems: prompt injection, data leakage, model risks, guardrails, AI governance basics.",
    links: [{ label: "Cyber Security 101", hash: "#/cyber-security-101" }, { label: "Agentic AI Security", hash: "#/careers/agentic-ai-security" }],
    sections: [
      sec("ai-security", 1, "AI Threat Landscape", "New surface, old principles.", [
        ["Prompt Injection", "Untrusted text instructs the model to ignore rules: direct in chat, indirect in webpages/docs. Treat model input as untrusted data.", "Write 3 injection examples and defences.", "Indirect prompt injection hides instructions in?", ["External content model reads", "User password", "BIOS", "Printer"], 0, "Poisoned content."],
        ["Data Leakage via AI", "Models can reveal training data, system prompts, other users' context if isolation fails. Minimise data, isolate tenants.", "List data never to put in prompts.", "Tenant isolation prevents?", ["Cross-user data leakage", "Slow answers", "Typos", "Cost"], 0, "Separate contexts."],
        ["Model Theft and Abuse", "API extraction, jailbreaks, spam/fraud generation. Rate limits, monitoring, abuse detection protect service.", "Design abuse monitoring signals.", "Rate limiting helps against?", ["Extraction/abuse volume", "Typos", "Colour", "Backups"], 0, "Volume control."],
      ]),
      sec("ai-security", 2, "LLM App Defence", "Guardrails that actually help.", [
        ["Input and Output Filtering", "Validate inputs, filter outputs for secrets/PII, encode for downstream systems. Model output is untrusted input to next system.", "Design filter rules for support chatbot.", "Model output to database must be?", ["Trusted SQL", "Validated/parameterised", "Raw executed", "Ignored"], 1, "Untrusted output."],
        ["Least Privilege for AI Tools", "AI agents get scoped tools, read-only by default, approval for destructive actions. Prompt injection plus admin tools equals breach.", "Scope tools for email assistant agent.", "Destructive AI action needs?", ["Human approval", "Faster model", "Bigger prompt", "No logs"], 0, "Approval gate."],
        ["RAG Security", "Retrieval corpora can be poisoned; access control must filter documents per user before retrieval, not after generation.", "Design per-user RAG filtering.", "RAG access control applies?", ["Before retrieval", "After answer only", "Never", "Weekly"], 0, "Filter documents first."],
      ]),
      sec("ai-security", 3, "ML Model Risks", "Training and supply chain.", [
        ["Data Poisoning", "Poisoned training data teaches wrong behaviour or backdoors. Vet sources, monitor drift, validate datasets.", "List dataset vetting checks.", "Backdoor trigger causes?", ["Specific input -> attacker behaviour", "Slow training", "Bigger model", "Better accuracy"], 0, "Hidden trigger."],
        ["Adversarial Examples", "Tiny input changes fool classifiers: spam filters, malware detectors, image systems. Adversarial training and ensembles help.", "Explain adversarial example simply.", "Adversarial example fools?", ["Model classification", "Users only", "Printers", "DNS"], 0, "Model perception."],
        ["AI Supply Chain", "Pretrained models, datasets, plugins carry risk. Verify provenance, scan model files, pin versions.", "Write model intake checklist.", "Untrusted model file risk includes?", ["Malicious code in pickle formats", "Colour", "Speed", "Size only"], 0, "Unsafe deserialization."],
      ]),
      sec("ai-security", 4, "Governance and Testing", "Prove AI is safe enough.", [
        ["AI Red Teaming", "Test jailbreaks, leakage, bias, unsafe outputs with structured cases before launch and after changes.", "Write 10 red-team test cases.", "AI red team tests?", ["Abuse and failure modes", "Marketing", "Speed only", "Logo"], 0, "Adversarial testing."],
        ["Privacy and Compliance", "PII in prompts, retention, consent, regional law. Data minimisation and deletion paths are engineering requirements.", "Map PII flow in AI feature.", "Prompt logs containing PII need?", ["Retention limits + protection", "Public sharing", "Forever keep", "No access control"], 0, "Protect stored prompts."],
        ["Incident Response for AI", "Leakage, harmful output, agent misaction playbooks: disable feature, preserve prompts/logs, notify, fix guardrails.", "Write AI incident playbook outline.", "First step agent deleting data?", ["Disable agent/tool access", "Watch", "Bigger model", "Ignore"], 0, "Stop the agent."],
      ]),
    ],
  },
  {
    id: "ai1-prep", column: "AI Security", title: "AI Security Level 1 (AI1) Prep", glyph: "🧠",
    difficulty: "Medium", hours: 14, kind: "Certification prep",
    blurb: "Preparation for an external AI1-style AI security exam: LLM risks, guardrails, testing. We prepare you; we do not issue that certificate.",
    links: [{ label: "AI Security path", hash: "#/careers/ai-security" }, { label: "Agentic AI Security", hash: "#/careers/agentic-ai-security" }],
    sections: [
      sec("ai1-prep", 1, "Exam Knowledge Map", "OWASP LLM risks in simple words.", [
        ["OWASP LLM Top Risks", "Prompt injection, insecure output, training data poisoning, DoS, supply chain, sensitive disclosure, insecure plugins, excessive agency, overreliance, model theft.", "Memorise list with one example each.", "Excessive agency means AI has?", ["Too much permission/autonomy", "Too little data", "Slow model", "No users"], 0, "Over-powered agent."],
        ["Threat Modelling AI Features", "Data flows: user, prompt, retrieval, tools, output. Mark trust boundaries where untrusted text enters.", "Threat model a chatbot feature.", "Trust boundary example is?", ["User text entering prompt", "Logo", "Footer", "Colour"], 0, "Untrusted input point."],
        ["Security vs Safety vs Privacy", "Security stops attackers, safety stops harmful outputs, privacy protects personal data. Exams test all three separately.", "Classify 6 AI issues into three buckets.", "Model revealing another user's data is?", ["Privacy/security failure", "Only safety", "Marketing", "Speed"], 0, "Data protection."],
      ]),
      sec("ai1-prep", 2, "Hands-On Testing", "Test like an attacker, safely.", [
        ["Injection Test Cases", "Direct, indirect, encoded, multi-turn injections against your own test app. Record success rate and guardrail response.", "Run injection cases on a demo chatbot you control.", "Multi-turn injection builds?", ["Context gradually to bypass rules", "Speed", "Users", "Logs"], 0, "Slow persuasion."],
        ["Leakage Test Cases", "System prompt extraction, PII regurgitation, cross-tenant probes in test environment with fake data.", "Write leakage tests with fake secrets.", "Use fake secrets in tests because?", ["Real secrets must never be risked", "Faster", "Cheaper", "Required colour"], 0, "Safe testing."],
        ["Tool Abuse Cases", "Make agent call tools wrongly in sandbox: excessive queries, unauthorised actions, loop costs. Approval gates must hold.", "Test agent tool limits in sandbox.", "Tool loop risk is?", ["Cost/DoS runaway", "Better answers", "Fewer logs", "Speed"], 0, "Runaway actions."],
      ]),
      sec("ai1-prep", 3, "Defence Design Cases", "Choose controls per risk.", [
        ["Guardrail Architecture", "Input filters, system prompt hardening, output validation, tool scoping, monitoring. Layers, because single filter fails.", "Design layered guardrails for support bot.", "Single keyword filter fails because?", ["Attackers rephrase/encode", "It is fast", "Users like it", "Cost"], 0, "Bypass by wording."],
        ["Human-in-the-Loop Design", "Approval for payments, deletions, external sends. Show exact action and data before approval to prevent rubber-stamping.", "Design approval UI text for agent payment.", "Approval screen must show?", ["Exact action + data", "Only OK button", "Model confidence only", "Logo"], 0, "Informed approval."],
        ["Monitoring and Evals", "Log prompts/outputs safely, eval suites for regression, alert on abuse patterns. Measure guardrail bypass rate.", "Define 5 AI security metrics.", "Eval regression suite catches?", ["Guardrail breakage after changes", "Typos", "Sales", "Uptime only"], 0, "Change safety."],
      ]),
      sec("ai1-prep", 4, "Mock Exam Cases", "Scenario answers with evidence.", [
        ["Mock: Support Bot Leak", "Bot reveals other customer order via prompt trick. Root cause: missing per-user data filtering. Fix and test plan.", "Write case answer: cause, fix, test.", "Root fix is?", ["Server-side per-user authorisation", "Longer prompt", "Hide bot", "Bigger model"], 0, "Authorisation in code."],
        ["Mock: Agent Overspend", "Agent loops API calls, bill explodes. Limits, budgets, circuit breakers, approval thresholds.", "Write controls list for agent costs.", "Circuit breaker does?", ["Stops runaway actions", "Speeds model", "Adds users", "Logs only"], 0, "Automatic stop."],
        ["Mock: Poisoned Document", "RAG doc contains hidden instructions. Sanitise ingestion, provenance, instruction hierarchy, output checks.", "Write RAG poisoning defence plan.", "Document instructions should be treated as?", ["Data, not commands", "System rules", "Admin orders", "Trusted"], 0, "Data vs instruction."],
      ]),
    ],
  },
  {
    id: "agentic-ai-security", column: "AI Security", title: "Agentic AI Security", glyph: "🦾",
    difficulty: "Hard", hours: 20, kind: "Course",
    blurb: "Secure AI agents that act: tool permissions, memory, multi-agent risks, sandboxing, audit and kill switches.",
    links: [{ label: "AI Security", hash: "#/careers/ai-security" }, { label: "AI1 Prep", hash: "#/careers/ai1-prep" }],
    sections: [
      sec("agentic-ai-security", 1, "Agent Architecture Risks", "Autonomy multiplies impact.", [
        ["Agent Loop and Tools", "Plan-act-observe loops with tools turn text bugs into real actions. Every tool is an attack surface with permissions.", "Map agent loop for email assistant.", "Agent risk grows mainly with?", ["Tool permissions + autonomy", "Model size only", "Colour", "Prompt length"], 0, "Power to act."],
        ["Memory Poisoning", "Long-term memory stores false facts/instructions that affect future sessions. Validate memory writes, expire, audit.", "Design memory write rules.", "Poisoned memory affects?", ["Future agent behaviour", "Only past", "Hardware", "Network"], 0, "Persistent influence."],
        ["Multi-Agent Trust", "Agents trusting other agents' output spreads injection. Verify claims, scope each agent, log handoffs.", "Design trust rules between agents.", "Agent-to-agent output should be?", ["Untrusted until verified", "Always true", "Admin command", "Ignored"], 0, "Verify handoffs."],
      ]),
      sec("agentic-ai-security", 2, "Permission Engineering", "Least privilege for agents.", [
        ["Scoped Tool Tokens", "Short-lived, single-purpose tokens per task: read calendar today, not full mailbox forever. Revoke on completion.", "Scope tokens for travel-booking agent.", "Scoped token limits?", ["Blast radius if abused", "Answer quality only", "Users", "Logs"], 0, "Contain damage."],
        ["Action Allow-Lists", "Agents may only call approved actions with validated parameters. Deny shell, arbitrary URLs, raw SQL by default.", "Write allow-list for support agent.", "Arbitrary shell tool for agent is?", ["Critical risk", "Convenient safe", "Required", "Normal"], 0, "Full machine access."],
        ["Approval Thresholds", "Money, deletion, external communication need human approval with exact preview. Low-risk reads flow automatically.", "Set approval thresholds table.", "External email send by agent needs?", ["Approval with preview", "Auto-send always", "No log", "Bigger model"], 0, "Human gate."],
      ]),
      sec("agentic-ai-security", 3, "Sandboxing and Monitoring", "Contain and observe agents.", [
        ["Execution Sandboxes", "Code-running agents need isolated containers, no network by default, resource limits, ephemeral filesystems.", "Design sandbox for code agent.", "Sandbox network default should be?", ["Off / allow-list only", "Full internet", "Internal network", "Admin VPN"], 0, "Isolate execution."],
        ["Agent Audit Logs", "Log plans, tool calls, parameters, approvals, results. Without audit, agent incidents are unsolvable.", "Define audit log fields.", "Audit log must capture?", ["Tool calls + parameters + approvals", "Only final answer", "User mood", "Model name"], 0, "Action trail."],
        ["Kill Switch and Budgets", "Instant disable, cost budgets, rate limits, loop detection. Every production agent needs an off switch tested regularly.", "Test kill switch plan for mock agent.", "Kill switch must be?", ["Fast, tested, independent of agent", "Inside agent prompt", "Weekly", "Hidden"], 0, "External control."],
      ]),
      sec("agentic-ai-security", 4, "Agent Incident Cases", "When agents go wrong.", [
        ["Case: Injected Webpage Agent", "Browsing agent reads poisoned page, tries to email secrets. Tool scoping and approval stop exfiltration.", "Write defence chain for this case.", "Email tool approval would?", ["Block silent exfiltration", "Speed attack", "Hide logs", "Nothing"], 0, "Human gate stops."],
        ["Case: Runaway Loop", "Agent retries failing API thousands of times. Loop detection, budgets, circuit breaker, alerting.", "Write loop protection design.", "Loop detection signals include?", ["Repeated identical tool calls", "Good answers", "New users", "Low cost"], 0, "Repetition pattern."],
        ["Case: Memory Backdoor", "Attacker plants memory instruction via support chat. Memory validation, provenance, periodic review, reset path.", "Write memory incident response.", "Memory reset path is needed to?", ["Remove poisoned instructions", "Speed agent", "Add users", "Save cost"], 0, "Clean state."],
      ]),
    ],
  },
];

export const CAREER_PATH_MAP = new Map(CAREER_PATHS.map((p) => [p.id, p]));
export const CAREER_LESSON_MAP = new Map<string, { path: CareerPath; lesson: CareerLesson; pathLessons: CareerLesson[] }>();
for (const path of CAREER_PATHS) {
  const pathLessons = path.sections.flatMap((sec) => sec.lessons);
  for (const lesson of pathLessons) CAREER_LESSON_MAP.set(lesson.id, { path, lesson, pathLessons });
}
export const CAREER_TOTAL_LESSONS = CAREER_LESSON_MAP.size;
