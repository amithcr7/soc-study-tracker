// The accepted 3+ hours/day SOC Analyst plan: 10–12 week roadmap + six core
// pillars. Static reference content; completion state lives in the database.

export interface Topic {
  id: string;
  title: string;
  detail: string;
}

export type Level = "Foundation" | "Core" | "Advanced";

export interface Week {
  week: number;
  level: Level;
  phase: string;
  title: string;
  focus: string;
  topics: Topic[];
  resource?: { label: string; url: string; note: string };
}

function t(week: number, n: number, title: string, detail: string): Topic {
  return { id: `w${week}t${n}`, title, detail };
}

export const WEEKS: Week[] = [
  {
    week: 1,
    level: "Foundation",
    phase: "Foundations",
    title: "Networking I — how data travels",
    focus: "The base every SOC investigation stands on.",
    topics: [
      t(1, 1, "OSI vs TCP/IP model", "What each layer does; where attacks and logs appear at each layer."),
      t(1, 2, "IP addressing & subnetting", "CIDR, private vs public ranges, subnet drills until they're automatic."),
      t(1, 3, "TCP vs UDP + the 3-way handshake", "SYN/SYN-ACK/ACK, flags, and what scanning looks like in packets."),
      t(1, 4, "Ports & protocols map", "22 SSH, 53 DNS, 80/443 HTTP/S, 445 SMB, 3389 RDP, 389/636 LDAP and friends."),
      t(1, 5, "DNS deep-dive", "Record types, resolution flow, DNS tunneling and DGA red flags."),
      t(1, 6, "DHCP, ARP & NAT", "How devices get addresses; ARP spoofing basics."),
      t(1, 7, "HTTP/HTTPS & TLS", "Requests, status codes, certificates, what TLS hides from the SOC."),
      t(1, 8, "Wireshark first captures", "Capture your own traffic; follow a TCP stream; display filters."),
    ],
  },
  {
    week: 2,
    level: "Foundation",
    phase: "Foundations",
    title: "Networking II — traffic analysis",
    focus: "Read packets like an analyst, not a student.",
    topics: [
      t(2, 1, "Firewall, proxy & VPN", "What each logs, what each blocks, where blind spots are."),
      t(2, 2, "Wireshark filters & statistics", "Endpoints, conversations, protocol hierarchy, IO graphs."),
      t(2, 3, "Spot the scan", "Port scans, OS fingerprinting and enumeration in a PCAP."),
      t(2, 4, "Common network attacks", "MITM, DNS spoofing, DDoS, C2 beaconing patterns."),
      t(2, 5, "Network logs", "Firewall, proxy and NetFlow logs: fields that matter in triage."),
      t(2, 6, "Subnetting speed drills", "Timed practice — interviewers love asking this live."),
      t(2, 7, "Week 1–2 revision quiz", "Explain every Week 1 topic out loud without notes."),
    ],
  },
  {
    week: 3,
    level: "Foundation",
    phase: "Operating systems",
    title: "Linux for defenders",
    focus: "Command line fluency and where Linux keeps its evidence.",
    topics: [
      t(3, 1, "Linux CLI essentials", "Navigation, files, pipes, redirection — daily-driver commands."),
      t(3, 2, "Permissions & users", "rwx, chmod/chown, sudo, /etc/passwd and /etc/shadow."),
      t(3, 3, "Processes & services", "ps, top, systemctl; spotting a process that shouldn't exist."),
      t(3, 4, "Linux logs", "/var/log/auth.log, syslog, journalctl — failed logins and sudo abuse."),
      t(3, 5, "grep, awk & sed for logs", "Pull signal out of raw log files fast."),
      t(3, 6, "SSH hardening & keys", "Key auth, config risks, brute-force patterns in auth logs."),
      t(3, 7, "Bash basics", "Variables, loops, small scripts to parse logs."),
    ],
  },
  {
    week: 4,
    level: "Foundation",
    phase: "Operating systems",
    title: "Windows, Event Logs & Active Directory",
    focus: "Your IT-support base, turned into detection knowledge.",
    topics: [
      t(4, 1, "Windows processes, services & registry", "Parent-child process trees; Run keys and common persistence spots."),
      t(4, 2, "Key Event IDs", "4624 logon, 4625 failed logon, 4688 process creation, 4672 special logon, 4720 user created."),
      t(4, 3, "Logon types", "Type 2, 3, 10 — what each means during an investigation."),
      t(4, 4, "Sysmon", "Process, network and file events Windows doesn't log by default."),
      t(4, 5, "Active Directory core", "Domain controllers, OUs, GPO, users/groups that matter (Domain Admins)."),
      t(4, 6, "Kerberos & NTLM", "Ticket flow, and the shape of Kerberoasting / pass-the-hash."),
      t(4, 7, "PowerShell for defenders", "Get-EventLog / Get-WinEvent, suspicious encoded commands."),
    ],
  },
  {
    week: 5,
    level: "Foundation",
    phase: "Security core",
    title: "Security fundamentals",
    focus: "The vocabulary every interview and alert uses.",
    topics: [
      t(5, 1, "CIA triad & security controls", "Preventive, detective, corrective — with real examples."),
      t(5, 2, "IAM & MFA", "Authentication vs authorization, least privilege, MFA fatigue attacks."),
      t(5, 3, "Malware types", "Ransomware, RATs, stealers, loaders — behaviour, not just names."),
      t(5, 4, "Phishing anatomy", "Spoofing, lookalike domains, malicious attachments and links."),
      t(5, 5, "Hashing vs encryption", "MD5/SHA-256, symmetric vs asymmetric, where each is used."),
      t(5, 6, "Certificates & PKI", "How TLS trust works; expired/self-signed red flags."),
      t(5, 7, "Vulnerability, threat, risk & CVSS", "Scoring severity and talking about risk like an analyst."),
    ],
  },
  {
    week: 8,
    level: "Core",
    phase: "SOC operations",
    title: "SIEM II — Sentinel, KQL & phishing",
    focus: "Second SIEM, plus the alert type you'll see most: phishing.",
    topics: [
      t(8, 1, "Microsoft Sentinel basics", "Workspaces, tables, analytics rules, incidents."),
      t(8, 2, "KQL core operators", "where, project, summarize, join, ago() — write queries daily."),
      t(8, 3, "KQL hunting queries", "Failed-logon spikes, impossible travel, rare processes."),
      t(8, 4, "Email header analysis", "Received chain, Return-Path, Message-ID, sender spoofing checks."),
      t(8, 5, "SPF, DKIM & DMARC", "What pass/fail/alignment actually proves."),
      t(8, 6, "IOC checks with VirusTotal", "Hashes, URLs, domains — verdicts and their limits."),
      t(8, 7, "Phishing lab every day", "One reported phish, full write-up: verdict, evidence, action."),
    ],
    resource: {
      label: "Microsoft Sentinel KQL overview",
      url: "https://learn.microsoft.com/en-us/azure/sentinel/datalake/kql-overview",
      note: "Official KQL reference for Sentinel querying.",
    },
  },
  {
    week: 6,
    level: "Core",
    phase: "SOC operations",
    title: "SOC operations & MITRE ATT&CK",
    focus: "How a SOC actually runs, shift to shift.",
    topics: [
      t(6, 1, "TryHackMe SOC Level 1 — start", "Work the path daily in your lab block from here on."),
      t(6, 2, "MITRE ATT&CK tactics", "Initial Access → Impact: name the tactic for any technique."),
      t(6, 3, "Cyber Kill Chain", "Where detection breaks the chain earliest."),
      t(6, 4, "Alert triage workflow", "Validate → scope → severity → escalate or close, with evidence."),
      t(6, 5, "True vs false positives", "Tuning thinking: why good alerts still fire on good activity."),
      t(6, 6, "Escalation, SLA & ticketing", "What L2 needs from your ticket to act without re-asking."),
      t(6, 7, "Writing an incident note", "Who/what/when/evidence/action in five tight lines."),
    ],
    resource: {
      label: "TryHackMe — SOC Level 1 path",
      url: "https://tryhackme.com/path/outline/blueteam",
      note: "The hands-on path for your daily lab block.",
    },
  },
  {
    week: 7,
    level: "Core",
    phase: "SOC operations",
    title: "SIEM I — Splunk & SPL",
    focus: "The SIEM is the SOC's home screen. Live in it.",
    topics: [
      t(7, 1, "Splunk basics", "Indexes, sourcetypes, fields, time ranges."),
      t(7, 2, "SPL search commands", "stats, table, sort, dedup, eval, where — the daily set."),
      t(7, 3, "Log sources in a SIEM", "Windows, firewall, proxy, DNS, EDR — what each answers."),
      t(7, 4, "Dashboards & reports", "Build one panel you'd actually watch on shift."),
      t(7, 5, "Detection rules & alerts", "Threshold vs correlation; alert fatigue and tuning."),
      t(7, 6, "Investigate a brute-force", "4625 spike → source → success or not → verdict, in SPL."),
      t(7, 7, "Splunk free training", "Intro to Splunk + Using Fields from Splunk's free courses."),
    ],
    resource: {
      label: "Splunk free training courses",
      url: "https://www.splunk.com/en_us/training/free-courses/overview.html",
      note: "Official free eLearning: Intro to Splunk, Using Fields and more.",
    },
  },
  {
    week: 9,
    level: "Core",
    phase: "Hands-on proof",
    title: "Home lab — Wazuh",
    focus: "Build the lab you'll talk about in every interview.",
    topics: [
      t(9, 1, "Install Wazuh (all-in-one)", "Server, indexer, dashboard on a VM or spare machine."),
      t(9, 2, "Enroll agents", "Windows + Linux agents reporting into your dashboard."),
      t(9, 3, "Rules & decoders", "How Wazuh turns raw logs into alerts; write one custom rule."),
      t(9, 4, "Simulate attacks safely", "Failed logons, new user, suspicious PowerShell — watch alerts fire."),
      t(9, 5, "File integrity monitoring", "Alert on changes to a watched folder."),
      t(9, 6, "Document the lab", "Architecture diagram, screenshots, 3 detection write-ups."),
      t(9, 7, "Lab on your resume", "Two bullet points with tools, detections and outcomes."),
    ],
    resource: {
      label: "Wazuh documentation — getting started",
      url: "https://documentation.wazuh.com/5.0/getting-started/index.html",
      note: "Official docs for the free, open-source SIEM/XDR home lab.",
    },
  },
  {
    week: 10,
    level: "Core",
    phase: "Hands-on proof",
    title: "Incident response & detection tools",
    focus: "From alert to contained incident, end to end.",
    topics: [
      t(10, 1, "IR lifecycle", "Preparation, detection, analysis, containment, eradication, recovery, lessons."),
      t(10, 2, "EDR concepts", "Endpoint telemetry, isolation, process kill — what L1 can do."),
      t(10, 3, "IDS/IPS & network detection", "Signatures vs anomaly; Suricata/Snort alert reading."),
      t(10, 4, "Threat intel & IOCs", "Feeds, indicators, and when intel changes a verdict."),
      t(10, 5, "Case write-ups", "Two full investigations written like real SOC tickets."),
      t(10, 6, "LetsDefend alert practice", "Simulated SOC alerts: triage against the clock."),
      t(10, 7, "MITRE mapping drill", "Map each case to ATT&CK techniques without looking."),
    ],
    resource: {
      label: "LetsDefend training",
      url: "https://app.letsdefend.io/training?learning_type_filter=Course",
      note: "Simulated SOC environment for alert-triage practice.",
    },
  },
  {
    week: 11,
    level: "Core",
    phase: "Job-ready",
    title: "Security+ intensive",
    focus: "Certification prep on top of skills you already built.",
    topics: [
      t(11, 1, "Security+ domains map", "General concepts, threats, architecture, operations, program management."),
      t(11, 2, "Weak-area list", "First practice test → rank gaps → study only the gaps."),
      t(11, 3, "Practice test 1 + review", "Timed, exam conditions; review every wrong answer."),
      t(11, 4, "Practice test 2 + review", "Track score trend, not single scores."),
      t(11, 5, "Performance-based questions", "Log-reading and scenario questions, SOC-style."),
      t(11, 6, "Cloud & scripting sweep", "AWS IAM/CloudTrail, Entra ID/Defender, Python + regex basics."),
      t(11, 7, "Final revision pass", "Flashcards from your notes; explain weak topics aloud."),
    ],
    resource: {
      label: "CompTIA Security+ (official)",
      url: "https://www.comptia.org/en/certifications/security/v8/",
      note: "Current exam version and objectives summary from CompTIA.",
    },
  },
  {
    week: 12,
    level: "Core",
    phase: "Job-ready",
    title: "Resume, applications & interviews",
    focus: "Turn 11 weeks of work into offers.",
    topics: [
      t(12, 1, "SOC resume rewrite", "Lab, SIEM, triage and IT-support base — quantified bullets."),
      t(12, 2, "Portfolio page", "Lab write-ups and case studies, linked from the resume."),
      t(12, 3, "Interview core drills", "Ports, Event IDs, triage steps, phishing checks — rapid fire."),
      t(12, 4, "Mock interview 1", "Record answers; fix the two weakest."),
      t(12, 5, "Apply daily", "SOC L1 / security analyst roles, Bengaluru + remote."),
      t(12, 6, "Scenario practice", "\"4625 spike from one IP — walk me through it.\" Out loud."),
      t(12, 7, "Keep the streak", "Daily lab continues while applications run."),
    ],
    resource: {
      label: "MITRE ATT&CK (official)",
      url: "https://www.mitre.org/what-we-do/capability/cybersecurity/mitre-attck",
      note: "The framework behind most SOC interview scenario questions.",
    },
  },
  {
    week: 13,
    level: "Advanced",
    phase: "Advanced SOC",
    title: "Threat hunting, detection engineering & malware",
    focus: "Stop waiting for alerts: hunt, build detections, and read malware safely.",
    topics: [
      t(13, 1, "Threat hunting methodology", "Hypothesis → data → hunt → findings → new detection. Stack counting, baselining, rare-value analysis."),
      t(13, 2, "Detection engineering lifecycle", "From ATT&CK technique to tested, tuned, documented detection with a runbook."),
      t(13, 3, "Sigma rules in depth", "Vendor-neutral YAML detections: logsource, selections, conditions, modifiers, conversion to SPL/KQL."),
      t(13, 4, "YARA basics for SOC analysts", "Pattern-match files and memory: strings, hex, conditions, PE module, scanning endpoints."),
      t(13, 5, "Malware analysis fundamentals", "Static vs dynamic analysis, sandboxing, strings, imports, packing, safe handling — without reverse engineering."),
      t(13, 6, "MITRE ATT&CK mapping in depth", "Techniques vs sub-techniques, procedure examples, Navigator layers, coverage gaps that matter."),
      t(13, 7, "Hunt & detection capstone I", "Pick one technique, hunt it in your lab/SIEM, ship a Sigma rule + write-up."),
    ],
    resource: {
      label: "SigmaHQ — Sigma rule repository",
      url: "https://github.com/SigmaHQ/sigma",
      note: "3,000+ peer-reviewed detection rules; read them, convert them, write your own.",
    },
  },
  {
    week: 14,
    level: "Advanced",
    phase: "Advanced SOC",
    title: "DFIR, AD attacks, EDR & cloud IR",
    focus: "The investigations senior analysts get paged for — practised step by step.",
    topics: [
      t(14, 1, "DFIR & forensics basics", "Order of volatility, triage collection, timeline building, chain of custody for L1/L2."),
      t(14, 2, "AD attack detection I — Kerberoasting & AS-REP roasting", "4769/4768 patterns, RC4 downgrade, honey SPNs, cracking-resistant service accounts."),
      t(14, 3, "AD attack detection II — Pass-the-Hash, DCSync, Golden Ticket", "4624 Type 3 + NTLM anomalies, 4662 replication rights, forged TGT tells, krbtgt rotation."),
      t(14, 4, "EDR investigation deep-dive", "Process trees, memory, network, file and registry telemetry; isolate, kill, quarantine, hunt fleet-wide."),
      t(14, 5, "Cloud IR — AWS", "CloudTrail/VPC Flow/GuardDuty investigation: leaked keys, console login anomalies, S3 exposure, containment."),
      t(14, 6, "Cloud IR — Azure & Entra ID", "Sign-in risk, token theft, mailbox rules, conditional access, Defender XDR incident graph."),
      t(14, 7, "Full incident capstone", "One end-to-end case: phish → execution → persistence → AD attack → containment, written like a real IR report."),
    ],
    resource: {
      label: "Velociraptor DFIR documentation",
      url: "https://docs.velocidex.com/",
      note: "Free open-source DFIR platform: endpoint collection, hunts, and YARA scanning at scale.",
    },
  },
];

// Roadmap order is week order; the array above keeps phases readable in code.
WEEKS.sort((a, b) => a.week - b.week);

export const ALL_TOPICS: Topic[] = WEEKS.flatMap((w) => w.topics);

/** Lessons that go deeper than their week's level. */
const ADVANCED_TOPICS = new Set([
  "w2t4", "w4t4", "w4t6", "w6t2", "w7t5", "w7t6", "w8t3", "w9t3",
  "w10t2", "w10t4", "w11t6",
]);
const CORE_TOPICS = new Set(["w3t5", "w4t2", "w5t4", "w5t7"]);

export function topicLevel(topicId: string): Level {
  if (ADVANCED_TOPICS.has(topicId)) return "Advanced";
  if (CORE_TOPICS.has(topicId)) return "Core";
  const week = WEEKS.find((w) => w.topics.some((t) => t.id === topicId));
  return week?.level ?? "Core";
}

export function weekOf(topicId: string): Week | undefined {
  return WEEKS.find((w) => w.topics.some((t) => t.id === topicId));
}

export interface Pillar {
  name: string;
  tagline: string;
  items: string[];
}

export const PILLARS: Pillar[] = [
  {
    name: "1 · Networking core",
    tagline: "Weeks 1–2 · interview priority #1",
    items: ["OSI/TCP-IP", "Subnetting", "TCP vs UDP", "Ports & protocols", "DNS", "DHCP", "HTTP/S & TLS", "NAT", "VPN", "Firewall/proxy", "Wireshark"],
  },
  {
    name: "2 · Operating systems core",
    tagline: "Weeks 3–4 · interview priority #2",
    items: ["Windows processes/services/registry", "Event IDs 4624 · 4625 · 4688", "Sysmon", "Linux CLI & permissions", "Linux logs", "Active Directory", "Kerberos", "GPO"],
  },
  {
    name: "3 · Security core",
    tagline: "Week 5",
    items: ["CIA triad", "MFA / IAM", "Malware types", "Phishing", "Hashing vs encryption", "Certificates / PKI", "Vulnerability vs threat vs risk", "CVSS"],
  },
  {
    name: "4 · SOC operations core",
    tagline: "Weeks 6–8 · the job itself",
    items: ["Splunk SPL", "Sentinel KQL", "Log analysis", "Alert triage", "True vs false positives", "Escalation & SLA", "Ticketing", "IR lifecycle", "MITRE ATT&CK"],
  },
  {
    name: "5 · Detection & tools core",
    tagline: "Weeks 8–10",
    items: ["EDR", "IDS/IPS", "Email security SPF/DKIM/DMARC", "Header analysis", "Threat intel / IOCs", "VirusTotal", "Wazuh home lab"],
  },
  {
    name: "6 · Cloud & scripting core",
    tagline: "Week 11 sweep",
    items: ["AWS IAM / CloudTrail", "Azure Entra ID / Defender", "Python basics", "PowerShell basics", "Regex"],
  },
  {
    name: "7 · Advanced SOC",
    tagline: "Weeks 13–14 · after the core, this is your edge",
    items: ["Threat hunting", "Detection engineering", "Sigma rules", "YARA", "Malware analysis basics", "DFIR / forensics", "Kerberoasting", "Pass-the-Hash", "DCSync", "Golden Ticket", "EDR investigation", "Cloud IR (AWS/Azure)", "ATT&CK Navigator coverage"],
  },
];

export const INTERVIEW_PRIORITY = [
  "Networking",
  "Windows / AD logs",
  "SIEM queries (SPL + KQL)",
  "Phishing analysis",
  "MITRE ATT&CK + IR",
  "Linux",
  "Cloud & scripting",
];

export const RESOURCES = [
  {
    label: "Professor Messer — Security+ course (free)",
    url: "https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/",
    note: "Free video course: 121 short videos covering every Security+ objective — your Week 11 backbone",
  },
  {
    label: "Cisco NetAcad — Introduction to Cybersecurity (free)",
    url: "https://www.netacad.com/trainings/introduction-to-cybersecurity?courseLang=en-US",
    note: "Free Cisco course with labs and a digital badge; leads into the Junior Cybersecurity Analyst path",
  },
  {
    label: "Microsoft Learn — Security & identity concepts (free)",
    url: "https://learn.microsoft.com/en-us/training/paths/describe-concepts-of-security-compliance-identity",
    note: "Free SC-900 learning path: Zero Trust, identity, Entra ID — pairs with Weeks 5 and 8",
  },
  {
    label: "TryHackMe — SOC Level 1",
    url: "https://tryhackme.com/path/outline/blueteam",
    note: "Daily lab path from Week 6",
  },
  {
    label: "LetsDefend training",
    url: "https://app.letsdefend.io/training?learning_type_filter=Course",
    note: "Simulated SOC alert practice",
  },
  {
    label: "Splunk free courses",
    url: "https://www.splunk.com/en_us/training/free-courses/overview.html",
    note: "Intro to Splunk, Using Fields",
  },
  {
    label: "Sentinel KQL overview",
    url: "https://learn.microsoft.com/en-us/azure/sentinel/datalake/kql-overview",
    note: "Official KQL reference",
  },
  {
    label: "Wazuh docs",
    url: "https://documentation.wazuh.com/5.0/getting-started/index.html",
    note: "Home-lab SIEM, free & open source",
  },
  {
    label: "MITRE ATT&CK",
    url: "https://www.mitre.org/what-we-do/capability/cybersecurity/mitre-attck",
    note: "Tactics & techniques reference",
  },
  {
    label: "CompTIA Security+",
    url: "https://www.comptia.org/en/certifications/security/v8/",
    note: "Current exam & objectives",
  },
  {
    label: "SigmaHQ — Sigma rules (free)",
    url: "https://github.com/SigmaHQ/sigma",
    note: "Week 13: read and convert real detection rules for Splunk/Sentinel",
  },
  {
    label: "YARA — pattern matching for malware (free)",
    url: "https://github.com/VirusTotal/yara",
    note: "Week 13: official YARA project — rules that match files and memory",
  },
  {
    label: "Velociraptor — DFIR platform (free)",
    url: "https://docs.velocidex.com/",
    note: "Week 14: endpoint forensics, fleet hunts, triage collection",
  },
  {
    label: "Google Cybersecurity Certificate — Coursera (paid)",
    url: "https://grow.google/intl/en_in/cybersecurity-course",
    note: "Paid monthly certificate; good structure, but the free resources above cover the same ground first",
  },
  {
    label: "Udemy — SOC Analyst L1 Practical Guide (paid)",
    url: "https://www.udemy.com/course/practical-soc-analyst-course-beginner-guide/",
    note: "Paid video course with Splunk labs; buy only on sale, after the free path",
  },
  {
    label: "Simplilearn — Advanced Executive Program in Cybersecurity (paid)",
    url: "https://www.simplilearn.com/pgp-advanced-executive-program-in-cyber-security",
    note: "Expensive live program with IIIT Bangalore; not needed to start — free resources first",
  },
];
