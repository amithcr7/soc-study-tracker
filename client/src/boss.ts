// Knowledge Check — Boss Quiz: 20 questions per week (10 theory + 10 practical),
// simple English, from that week's lessons and labs. Pass mark 80% = 16/20.
import { PRACTICAL, PRACTICAL_QUESTION_TOPIC } from "./boss-practical";
// Tuple: [question, correct answer, wrong 1, wrong 2, wrong 3, hint, simple why]
// Options are shuffled on screen, so the correct answer is not always first.

export type BossQuestionTuple = [string, string, string, string, string, string, string];

export interface BossQuestion {
  /** stable bank question id (seen-tracking, no repeats across retries) */
  id: string;
  /** original question index within its part (for revise-lesson mapping) */
  origIndex: number;
  part: "theory" | "practical";
  /** lesson topic index this question tests */
  topicIndex: number;
  q: string;
  options: string[];
  answer: number;
  hint: string;
  why: string;
}

export const BOSS_NAMES: Record<number, { name: string; glyph: string; taunt: string }> = {
  1: { name: "The Packet Phantom", glyph: "👻", taunt: "I hide inside your packets. Name my layers, ports and protocols — if you can!" },
  2: { name: "The Silent Scanner", glyph: "🛰️", taunt: "I scanned every door you own. Prove you can read the traffic and spot me." },
  3: { name: "Rootkit the Penguin", glyph: "🐧", taunt: "I live in your Linux logs. Grep me out — if your commands are sharp enough." },
  4: { name: "The Domain Impostor", glyph: "🎭", taunt: "I wear a fake admin badge. Event IDs will betray me — do you know them?" },
  5: { name: "Madame Phish", glyph: "🎣", taunt: "My emails look perfect, darling. Show me you know every trick I use." },
  6: { name: "The Alert Hydra", glyph: "🐲", taunt: "Cut one alert, two more appear! Triage me with MITRE and a cool head." },
  7: { name: "Splunkula", glyph: "🧛", taunt: "I drink your logs by the index. Write SPL and drain my power!" },
  8: { name: "The KQL Kraken", glyph: "🦑", taunt: "Eight tentacles, a thousand phishing emails. Query your way out!" },
  9: { name: "Wazuh the Watcher", glyph: "👁️", taunt: "Your own lab guardian tests you now. Rules, decoders, agents — speak!" },
  10: { name: "The Ransomware Reaper", glyph: "💀", taunt: "Your files are ticking. IR steps, EDR, containment — move fast, analyst!" },
  11: { name: "The Examiner", glyph: "📜", taunt: "Security+ stands between you and the certificate. No guessing survives me." },
  12: { name: "The Interviewer", glyph: "💼", taunt: "Tell me about yourself… and that 4625 spike. Sixty seconds. Go." },
  13: { name: "The Shadow Hunter", glyph: "🕵️", taunt: "No alerts point at me. Hunt me with Sigma, YARA and pure method." },
  14: { name: "The Golden Ticket King", glyph: "👑", taunt: "I own the domain and forge any ticket. DFIR me — if you dare. Final boss!" },
};

export const THEORY_QUESTIONS: Record<number, BossQuestionTuple[]> = {
  1: [
    ["How many layers does the OSI model have?", "7 layers", "4 layers", "5 layers", "10 layers", "Think: Please Do Not Throw Sausage Pizza Away.", "OSI = 7 layers (Physical to Application). TCP/IP squeezes them into 4."],
    ["ARP spoofing (fake MAC replies) happens at which layer?", "Layer 2 (Data Link)", "Layer 7 (Application)", "Layer 4 (Transport)", "Layer 1 (Physical)", "ARP maps IP to MAC — that is the local street level.", "ARP lives at Layer 2, where MAC addresses live. A capture or ARP table shows it."],
    ["A /24 network has how many usable host addresses?", "254", "256", "128", "30", "256 total addresses, minus network and broadcast.", "/24 = 256 addresses. Remove network + broadcast = 254 usable hosts."],
    ["Is 172.20.5.4 a private IP or a public IP?", "Private", "Public", "Broadcast", "Loopback", "Private ranges: 10.x, 172.16–31.x, 192.168.x.", "172.16.0.0/12 is private, and 172.20.5.4 sits inside it."],
    ["What is the correct TCP 3-way handshake order?", "SYN → SYN-ACK → ACK", "ACK → SYN → SYN-ACK", "SYN → ACK → SYN", "FIN → SYN → ACK", "Client knocks, server answers, client confirms.", "SYN, SYN-ACK, ACK — like a phone greeting before talking."],
    ["Many SYN packets arrive but no ACK ever comes back. This suggests…", "A port scan or SYN flood", "Normal web browsing", "DNS working fine", "A printer printing", "Half-open connections = someone is knocking on doors.", "SYN with no ACK = scanning (half-open) or a SYN flood denial-of-service."],
    ["Which port does RDP (Remote Desktop) use?", "3389", "445", "22", "389", "Attackers scan the whole internet for this door.", "3389 = RDP. Open to the internet, it gets brute-forced non-stop."],
    ["Port 53 is used by…", "DNS", "SSH", "SMTP", "HTTPS", "The phone book of the internet.", "53 = DNS, turning names into IP numbers."],
    ["Hundreds of very long, random-looking DNS names from one PC likely means…", "DNS tunnelling / data theft", "The PC is updating Windows", "Normal YouTube watching", "The printer is busy", "Long random names can hide stolen data inside the question.", "Long random subdomains at high volume = classic DNS tunnelling or DGA malware."],
    ["A user clicked through a certificate warning. Which attack becomes easy?", "Man-in-the-middle", "Port scanning", "Password spraying", "ARP flooding", "The warning means: this may not be the real website.", "Ignoring a bad certificate lets an attacker sit in the middle and read everything."],
  ],
  2: [
    ["HTTPS traffic goes through a proxy. What can the SOC still see?", "Destination, timing and size — not the page content", "The full page content", "User passwords", "Nothing at all", "TLS locks the letter; the envelope is still visible.", "With TLS the payload is hidden, but metadata (host, bytes, timing) still tells a story."],
    ["In Wireshark, which view shows who talked to whom the most?", "Statistics → Conversations", "File → Export", "View → Zoom", "Capture → Options", "Conversations = pairs of talkers, sorted by bytes.", "Conversations shows talker pairs and byte counts — perfect for spotting exfiltration."],
    ["A SYN scan is different from a full connect scan because…", "It never completes the handshake", "It uses UDP only", "It is always slower", "It needs a password", "Half-open = knock, listen, walk away.", "SYN scan sends SYN, reads SYN-ACK, then resets — the connection never completes."],
    ["One PC contacts the same external IP every 60 seconds, 200 bytes each time. This looks like…", "C2 beaconing", "Windows Update", "Video streaming", "Email sync", "Perfectly regular timing is a machine, not a human.", "Regular small check-ins = malware beaconing to command-and-control."],
    ["NetFlow logs are best for proving…", "Who talked to whom, when, and how much", "The exact file contents sent", "User passwords", "Email body text", "NetFlow is metadata, not the full packet.", "NetFlow records flows (IPs, ports, bytes, time) — great for scope, no payload."],
    ["Is 192.168.1.70 in the same /26 subnet as 192.168.1.100?", "Yes — both are in the .64–.127 block", "No — different /26 blocks", "Only on weekends", "Cannot say without MAC", "/26 blocks: 0–63, 64–127, 128–191, 192–255.", "Both .70 and .100 fall in the 64–127 block, so yes — same /26 subnet."],
    ["How many /27 subnets fit inside one /24?", "8", "4", "16", "2", "Each extra bit doubles the count: 27−24 = 3 bits.", "3 extra bits → 2³ = 8 subnets of /27 inside a /24."],
    ["DHCP DORA order is…", "Discover, Offer, Request, Acknowledge", "Request, Discover, Offer, Acknowledge", "Offer, Discover, Acknowledge, Request", "Discover, Request, Offer, Acknowledge", "Client shouts, server offers, client asks, server confirms.", "DORA: Discover → Offer → Request → Acknowledge."],
    ["A firewall denies one PC trying port 445 on 50 different IPs. It is probably…", "Scanning / spreading sideways (SMB worm behaviour)", "Printing a document", "Watching a video", "Doing a backup", "445 = SMB file sharing. 50 targets = hunting.", "One-to-many 445 attempts = lateral-movement scanning, like ransomware spreading."],
    ["Your own vulnerability scanner vs an attacker scan — how do you tell?", "Known scanner IP + planned scan window + ticket", "Attacker scans are always faster", "Scanner uses only UDP", "You cannot tell, ever", "Check the asset list and the calendar first.", "Known IP, scheduled window and a change ticket = your scanner. Anything else, investigate."],
  ],
  3: [
    ["In Linux, what is the difference between > and >> ?", "> overwrites the file, >> adds to the end", "> reads, >> writes", "Both do the same thing", "> is for folders only", "One arrow replaces, two arrows append.", "> truncates and writes fresh; >> appends. For logs, >> is the safe one."],
    ["A root-owned script in /tmp has SUID set. Why is it dangerous?", "Anyone running it gets root power", "It uses too much disk", "It is just a text file", "SUID makes it invisible", "SUID = run as the owner. Owner is root.", "SUID + root owner = privilege escalation for whoever runs it. Big red flag."],
    ["Which file lists user accounts on Linux?", "/etc/passwd", "/etc/shadow only", "/var/log/auth.log", "/home/users.txt", "passwd = who exists; shadow = password hashes.", "/etc/passwd lists accounts; /etc/shadow holds the hashes (root only)."],
    ["Apache (web server) suddenly started a bash shell. This suggests…", "Web shell / remote code execution", "Normal website traffic", "A backup job", "User logged in", "Web servers should never spawn shells.", "Web server → shell is classic exploitation. Isolate and investigate."],
    ["Which log file shows sudo commands and SSH logins on Ubuntu/Debian?", "/var/log/auth.log", "/var/log/nginx/access.log", "/etc/sudoers", "/tmp/auth.txt", "auth = authentication evidence.", "auth.log records SSH logins, sudo use and authentication failures."],
    ["Which command counts failed logins per user from auth.log?", "grep \"Failed password\" auth.log | awk '{print $9}' | sort | uniq -c", "ls -la /var/log", "chmod 777 auth.log", "ping auth.log", "grep finds, awk picks the field, sort+uniq counts.", "grep → awk (username field) → sort → uniq -c gives counts per user."],
    ["chmod 777 on a web folder is risky because…", "Everyone can read, write and execute — attackers can drop files", "It makes the folder invisible", "It deletes the folder", "Only root can use it", "777 = all permissions for all people.", "World-writable web folders let attackers upload shells and deface sites."],
    ["A new SSH key appears in authorized_keys and nobody knows who added it. Treat it as…", "Attacker persistence until proven otherwise", "A gift", "Normal Windows behaviour", "A DNS problem", "That key = passwordless login forever.", "Unknown authorized_keys entry = backdoor persistence. Remove, investigate, rotate."],
    ["Which command shows listening ports and the programs using them?", "ss -tulpn", "cat /etc/passwd", "history", "df -h", "ss = socket statistics.", "ss -tulpn lists TCP/UDP listening sockets with process names."],
    ["How do you make a script run automatically every hour?", "Add it to cron (crontab)", "Rename it to .exe", "chmod 000 the script", "Email it to yourself", "cron is Linux's alarm clock.", "cron schedules jobs; an hourly entry runs your script every hour."],
  ],
  4: [
    ["Event ID 4625 means…", "Failed logon", "Successful logon", "User created", "Log cleared", "4624 = success, 4625 = failure. One number apart!", "4625 = failed logon. Many in a row = brute-force or password spraying."],
    ["Which Event ID shows a new user account was created?", "4720", "4624", "4688", "4672", "4720 created, 4732 added to a group.", "4720 = user created. Pair it with 4732 (added to group) for backdoor admins."],
    ["Logon Type 10 means…", "RemoteInteractive — RDP full desktop", "Sat at the PC", "Network share access", "Service account", "Type 10 = remote desktop from far away.", "Type 10 is RDP. Type 2 = local keyboard, Type 3 = network logon."],
    ["Many 4625 Type 10, then one 4624 Type 10. What happened?", "RDP brute-force finally succeeded", "Normal morning login", "Printer error", "Windows Update", "Failures then success on RDP = attacker got in.", "Repeated RDP failures followed by success = likely account takeover. Escalate."],
    ["Word (WINWORD.EXE) started PowerShell with a hidden encoded command. Verdict?", "Malicious — classic macro malware", "Normal document editing", "Antivirus scan", "Backup job", "Documents should not launch encoded shells.", "Office → encoded PowerShell is a top malware pattern. Isolate the host."],
    ["What does Sysmon add that Windows Security logs miss?", "Process trees, network connections, file creation detail", "User passwords", "Email content", "Wi-Fi passwords", "Sysmon = deep endpoint telemetry.", "Sysmon logs process creation with hashes, network connects, registry and more."],
    ["A new member joins Domain Admins at 3 AM. Why wake the team?", "Domain Admin = keys to the whole kingdom", "It is just a group", "Admins work at 3 AM always", "No reason", "Whoever owns Domain Admins owns the domain.", "Unexpected Domain Admin change is a critical alert — possible full compromise."],
    ["Kerberoasting targets…", "Service accounts with SPNs — crack their ticket offline", "Printer queues", "Wi-Fi passwords", "DNS records", "Any domain user can request a service ticket.", "Attackers request Kerberos service tickets (4769) and crack weak service passwords offline."],
    ["powershell -enc with long base64 text — your first move?", "Decode it and read what it really does", "Run it to see", "Delete the log", "Ignore it", "-enc hides the real command. Decode safely, never run.", "Decode the base64 (UTF-16LE) offline and document URLs, IPs and actions for the ticket."],
    ["Event 4688 tells you…", "A process was created (check parent + command line)", "A user logged off", "Disk is full", "Group policy updated", "4688 = program started.", "4688 records process creation — parent process and command line expose malware chains."],
  ],
  5: [
    ["Ransomware encrypts shared files. Which CIA parts are hurt first?", "Availability (and integrity)", "Only confidentiality", "None — it is a backup", "Only the CIA agency", "Files locked = you cannot use them.", "Encryption destroys availability first; integrity is also broken. Confidentiality if data was stolen too."],
    ["Authentication vs authorization — correct pair?", "Authentication = who you are; authorization = what you may do", "Both mean password", "Authentication = permissions; authorization = login", "Neither matters with MFA", "ID card first, then door access list.", "Prove identity (authentication), then check permissions (authorization)."],
    ["A user approved an MFA push they did not start. Immediate action?", "Treat as compromise: reset password, revoke sessions, investigate", "Thank the user", "Disable MFA forever", "Ignore — MFA passed", "MFA fatigue: attacker spams pushes until one is approved.", "Unexpected MFA approval = likely attacker login. Contain the account at once."],
    ["Stealer malware vs RAT — key difference?", "Stealer grabs data and leaves; RAT stays and remote-controls the PC", "They are identical", "RAT only steals passwords", "Stealer encrypts files", "Grab-and-go vs live-in guest.", "Stealers exfiltrate credentials fast; RATs give persistent remote control. Response differs."],
    ["ceo@yourcompany-secure.com urgently asks Finance to send money. First steps?", "Do not pay; verify via a known channel, check headers, report phish", "Pay quickly — CEO is waiting", "Reply asking for bank details", "Forward to everyone", "Lookalike domain + urgency + money = BEC phishing.", "Verify out-of-band, preserve headers, alert SOC. Never pay on email instruction alone."],
    ["Why can't a website email you your original password?", "It stores only a one-way hash, not the password", "Email is too slow", "Passwords are stored in DNS", "It can, it just won't", "Hash = fingerprint; you cannot un-fingerprint.", "Good sites store salted slow hashes. Hashing is one-way, so resets replace passwords."],
    ["Hashing vs encryption — correct statement?", "Hashing is one-way; encryption is two-way with a key", "Both are two-way", "Hashing needs a key to reverse", "Encryption is only for passwords", "Fingerprint vs locked box.", "Hashes verify integrity/passwords; encryption protects data you need back."],
    ["Malware using self-signed certificates for C2 helps the SOC because…", "Rare/self-signed certs are a detectable anomaly", "It makes malware faster", "Certificates block the SOC", "It is invisible", "Normal big sites use CA-signed certs.", "Self-signed certs on external traffic stand out in TLS metadata and can be hunted."],
    ["CVSS 9.8 but the system is fully isolated with no network. Real risk?", "Much lower — no attacker can reach it", "Still maximum emergency", "CVSS already includes isolation", "Risk becomes zero forever", "Severity × exposure = real risk.", "CVSS is severity; exposure and exploitability decide priority. Isolated = patch calmly."],
    ["SPF, DKIM and DMARC all pass, yet the email is phishing. How?", "Attacker used a lookalike domain they fully control, or a compromised real account", "Impossible — pass means safe", "DMARC was off", "The user imagined it", "Pass proves the domain is real — not that it is YOUR domain.", "Attackers authenticate their own lookalike domains, or hijack real mailboxes. Content still matters."],
  ],
  6: [
    ["MITRE ATT&CK: dumping LSASS memory to steal credentials is which tactic?", "Credential Access", "Initial Access", "Impact", "Reconnaissance", "LSASS holds credential material.", "LSASS dumping = Credential Access (T1003 OS Credential Dumping)."],
    ["In the Cyber Kill Chain, MFA mainly breaks which step?", "Exploitation / Actions on Objectives — stolen password alone fails", "Reconnaissance", "Weaponization", "Delivery of the email", "MFA stops the stolen password being enough.", "MFA does not stop phishing delivery, but blocks using the stolen password."],
    ["Alert fires on a domain controller at 2 AM. Before escalating, collect…", "Who/what/when, source IP, success or failure, change tickets, scope", "Nothing — escalate empty", "Only a screenshot", "The user's home address", "L2 needs evidence, not vibes.", "Validate, scope and gather evidence so L2 can act without re-asking."],
    ["A rule fires 500 times a day, all benign. Best options besides disabling?", "Tune thresholds, allowlist known-good, add context/suppression", "Delete the SIEM", "Ignore all alerts", "Fire the analyst", "Tuning keeps the detection, kills the noise.", "Thresholds, allowlists and correlation reduce false positives without blinding you."],
    ["True positive means…", "The alert is real malicious activity", "The alert is a false alarm", "The tool is broken", "The user is happy", "True = really bad.", "True positive = genuine attack activity needing action."],
    ["What 5 things does L2 need in your escalation?", "Who, what, when, evidence, actions taken (+ severity/scope)", "Your opinion only", "A meme", "Just the alert name", "Who/what/when/evidence/action.", "A complete escalation lets L2 continue instantly: identity, timeline, evidence, scope, containment done."],
    ["SOC L1's main job is…", "Monitor, triage alerts, escalate real incidents with evidence", "Write all detection rules alone", "Manage the company budget", "Fix printers", "L1 = first eyes on every alert.", "L1 monitors and triages; L2 investigates deeper; L3 hunts and engineers detections."],
    ["Phishing email → PowerShell → LSASS dump → RDP to server → ransomware. Last step tactic?", "Impact", "Initial Access", "Discovery", "Persistence", "Ransomware = final damage.", "Encryption for impact is the Impact tactic — the end of the chain."],
    ["SLA in a SOC means…", "Maximum agreed time to respond to alerts by severity", "A type of malware", "A Linux command", "Salary level agreement", "SLA = service level agreement.", "SLAs define response-time targets; critical alerts get minutes, not hours."],
    ["Best incident note style?", "Facts: who/what/when/evidence/action in tight lines", "“Hacker attacked badly”", "Long story with feelings", "Copy-paste the alert title only", "Facts beat adjectives.", "Analyst notes state observable facts and evidence so anyone can continue the case."],
  ],
  7: [
    ["In Splunk, an index is…", "Where events are stored/searched (like a database table)", "A type of chart", "A user account", "A network cable", "index=windows is where you start searching.", "Indexes hold the data; sourcetype describes its format."],
    ["Source vs sourcetype in Splunk?", "Source = where data came from; sourcetype = its format/type", "They are identical", "Source = chart; sourcetype = user", "Sourcetype = IP address", "File path vs file format.", "source=/var/log/auth.log, sourcetype=linux_secure — origin vs format."],
    ["Which SPL command counts events grouped by user?", "stats count by user", "table user", "sort user", "dedup user", "stats = statistics and grouping.", "stats count by user is the daily-driver grouping command."],
    ["Write the idea: users with more than 20 failed logons in an hour. Correct SPL shape?", "index=windows EventCode=4625 | stats count by user | where count>20", "index=windows | table user", "search 4625 delete", "stats user by count", "Filter first, count, then threshold.", "Filter 4625, stats count by user, where count>20 — threshold after aggregation."],
    ["Which two log sources prove a user got a phish AND clicked?", "Email gateway logs + proxy/DNS logs", "Printer logs + DHCP", "Backup logs + AV only", "Firewall deny logs only", "Delivery proof + click proof.", "Mail logs prove receipt; proxy/DNS proves the click and destination."],
    ["“Many 4625 then one 4624, same user and IP” is a strong alert because…", "It shows brute-force that succeeded — not just noise", "4624 is always bad", "It has big numbers", "SIEM likes pairs", "Failure pattern + success = compromise signal.", "Correlation of failures with a following success separates attacks from typos."],
    ["In Splunk, the fields command does what?", "Keeps/removes fields to speed up and clean results", "Deletes events", "Creates users", "Encrypts the index", "fields = choose your columns early.", "fields limits returned fields, improving performance and readability."],
    ["table vs stats in SPL?", "table shows rows; stats aggregates numbers", "Both aggregate", "table deletes data", "stats shows raw events only", "Rows vs maths.", "table = display columns; stats = count/sum/avg grouped results."],
    ["A brute-force succeeded once, then silence. Escalate or close?", "Escalate — one success can mean full compromise", "Close — silence means safe", "Wait a week", "Delete the account silently", "Attackers go quiet after getting in.", "A single success after brute-force demands investigation: what did the account touch?"],
    ["dedup in SPL is used to…", "Remove duplicate rows, keeping the first per field value", "Double the results", "Encrypt fields", "Sort by time", "dedup = de-duplicate.", "dedup user keeps one row per user — handy for unique lists."],
  ],
  8: [
    ["In Microsoft Sentinel, Windows Security events land in which table?", "SecurityEvent", "SigninLogs", "AzureActivity", "CommonSecurityLog", "SecurityEvent = Windows event channel.", "SecurityEvent holds Windows Security log; SigninLogs holds Entra ID sign-ins."],
    ["KQL: count failed logons per account, last 24 hours. Correct shape?", "SecurityEvent | where EventID==4625 and TimeGenerated>ago(24h) | summarize count() by Account", "SecurityEvent | project Account", "where 4625 | take 10", "summarize Account by count", "where filters, summarize groups.", "Filter with where + ago(24h), then summarize count() by Account."],
    ["Password spraying avoids lockout by…", "Trying few common passwords across many users, slowly", "Trying millions on one user fast", "Using no passwords", "Turning off MFA", "Wide and slow, not narrow and fast.", "Spraying spreads attempts across accounts so no single account locks."],
    ["From says bank.com but Return-Path says random-domain.ru. Conclusion?", "Spoofed/forged sender — treat as phishing", "Normal bank email", "DNS error only", "Safe if it looks pretty", "Return-Path shows where bounces really go.", "Mismatch between displayed From and Return-Path is a spoofing red flag."],
    ["SPF, DKIM, DMARC in one line each — SPF checks…", "Whether the sending server is allowed for that domain", "Email spelling", "Attachment safety", "User password strength", "SPF = approved sender list in DNS.", "SPF authorises servers; DKIM signs content; DMARC sets policy/alignment."],
    ["Only 2 of 72 engines flag a file on VirusTotal. Verdict?", "Suspicious — check behaviour, signer, prevalence, context before deciding", "Definitely safe", "Definitely ransomware", "Delete VirusTotal", "Low detection ≠ clean, especially new files.", "Few detections can mean new/targeted malware. Context decides: source, signer, behaviour."],
    ["User entered credentials on a fake login page 20 minutes ago. First actions?", "Reset password, revoke sessions/tokens, check sign-ins, hunt for mailbox rules", "Wait and watch", "Tell user to be careful, close ticket", "Reimage first, ask later", "Credentials are live ammunition — kill them first.", "Contain identity first (reset + revoke), then investigate usage and persistence."],
    ["KQL operator to pick only some columns?", "project", "where", "summarize", "join", "project = choose columns, like SELECT.", "project selects/renames columns; where filters rows."],
    ["Impossible travel alert means…", "Same account signed in from two far places too quickly to be real travel", "User took a flight", "VPN is broken", "Password expired", "Bangalore then Berlin in 10 minutes?", "Geographically impossible sign-ins suggest stolen credentials/tokens."],
    ["In Sentinel, an analytics rule creates…", "Alerts/incidents when its KQL query matches", "New users", "Firewall rules", "Backups", "Rules watch; incidents are the cases.", "Scheduled analytics rules run KQL and raise incidents for analysts."],
  ],
  9: [
    ["Wazuh's three main components are…", "Manager/server, indexer, dashboard (plus agents on endpoints)", "Word, Excel, PowerPoint", "Firewall, proxy, VPN", "SIEM, SOAR, EDR only", "Agents report; manager analyses; indexer stores; dashboard shows.", "Wazuh: agents collect, manager analyses with rules, indexer stores, dashboard visualises."],
    ["A Wazuh agent shows “never connected”. First checks?", "Agent service running, manager IP/port 1514 reachable, key enrolled", "Reinstall Windows", "Change DNS to 8.8.8.8 only", "Ignore it", "Service → network → enrolment key.", "Check agent service, connectivity to manager (1514/1515) and enrolment."],
    ["Decoder vs rule in Wazuh?", "Decoder extracts fields from raw log; rule decides alert + severity", "Both delete logs", "Rule extracts, decoder alerts", "They are the same file", "Parse first, judge second.", "Decoders parse; rules match decoded fields and raise alerts with levels."],
    ["File integrity monitoring (FIM) on a web upload folder catches…", "New/changed files — e.g. a dropped web shell", "Email phishing", "Password guessing", "DNS tunnelling", "Upload folder + new .php file = shell.", "FIM alerts on file changes; web-shell drops in upload folders are high value."],
    ["How do you prove your detections actually work?", "Simulate the attack safely and watch the alert fire", "Trust the vendor brochure", "Read the rule once", "Wait for a real attacker", "Test like an attacker, verify like an analyst.", "Safe simulation (failed logons, new user, encoded PowerShell) validates the whole pipeline."],
    ["Agent shows active but no Windows Security events arrive. Check…", "Agent ossec.conf eventchannel config + Windows auditing enabled", "Monitor brightness", "User's password", "Browser history", "Collection config + audit policy.", "Verify the agent collects the Security channel and Windows audit policy generates events."],
    ["Active response in Wazuh means…", "Automatic action on alert, e.g. block IP or disable account", "Analyst replies to email", "Dashboard refresh", "Agent update", "Detect → automatically react.", "Active response runs scripts (firewall-drop, disable-account) when rules fire."],
    ["Why document your home lab with screenshots and write-ups?", "Interview proof: you can explain design, detections and outcomes", "Decoration only", "Wazuh requires it", "To fill disk space", "Show, don't just claim.", "Documented lab = portfolio evidence recruiters and interviewers can verify."],
    ["A custom rule you wrote never fires. Likely causes?", "Decoder fields don't match, rule level/logic wrong, or log not arriving", "Too much RAM", "Dashboard theme", "User error only", "Check data arrival → decoded fields → rule logic.", "Debug in order: is the log arriving, decoded correctly, then matching rule conditions?"],
    ["Best resume bullet for your Wazuh lab?", "“Built Wazuh SIEM lab; created detections for brute-force, new admin, encoded PowerShell”", "“Know computers”", "“Used Wazuh once”", "“Security expert, trust me”", "Tools + detections + outcome.", "Quantified, tool-specific bullets with detection outcomes beat vague claims."],
  ],
  10: [
    ["Why isolate an infected PC instead of switching it off immediately?", "Isolation stops spread but preserves evidence in memory", "Power-off is faster for the attacker", "Isolation fixes malware", "Switching off deletes the SIEM", "Contain the fire, keep the evidence.", "Network isolation contains spread; power-off destroys volatile forensic evidence."],
    ["IR lifecycle correct order (simplified)?", "Preparation → Detection/Analysis → Containment → Eradication → Recovery → Lessons learned", "Recovery first, then detection", "Eradication → Preparation → Containment", "Lessons → Containment → Detection", "Prepare, detect, contain, clean, recover, learn.", "NIST IR: preparation, detection & analysis, containment/eradication/recovery, post-incident."],
    ["EDR vs antivirus — key difference?", "EDR records behaviour/telemetry and enables response; AV mainly blocks known malware", "EDR is only for servers", "AV hunts threats", "They are identical", "Guard with a camera and memory vs guard with a photo list.", "EDR gives process/network telemetry, isolation and hunting — far beyond signature AV."],
    ["IDS vs IPS?", "IDS alerts; IPS can block inline", "IDS blocks; IPS alerts", "Both only log", "IPS is for email", "Detection vs prevention.", "IDS detects and alerts; IPS sits inline and can drop malicious traffic."],
    ["Why is blocking one file hash weaker than detecting the technique?", "Attacker changes hash in seconds; technique/behaviour is harder to change", "Hashes are illegal", "Techniques are secret", "Blocking hashes breaks the SIEM", "Pyramid of Pain: hashes are cheap to change.", "IOCs are easy to rotate; TTP-based detection forces real attacker rework."],
    ["Ransomware note appears, files renaming. First 10 minutes?", "Isolate host, escalate, preserve evidence, check scope/backups — do not pay/reboot blindly", "Pay quickly", "Restart and hope", "Delete the note", "Contain, escalate, scope.", "Isolate, notify IR, identify patient zero/scope, protect backups, preserve evidence."],
    ["Threat intel IOC feed is most useful when…", "It changes a verdict or hunt — matched against your own telemetry", "You block everything blindly", "It is printed and framed", "It replaces log analysis", "Intel + your data = decisions.", "IOCs gain value when correlated with internal logs and context."],
    ["A strong case write-up contains…", "Timeline, evidence, scope, actions, root cause, lessons", "Only “fixed now”", "Screenshots with no words", "Blame for the user", "Another analyst could re-run your case from it.", "Write-ups document what happened, proof, impact, response and improvements."],
    ["EDR alert: document → script → beaconing out. Order of actions?", "Isolate host, kill process/quarantine, collect evidence, hunt fleet-wide, escalate", "Email the user and close", "Reimage instantly with no evidence", "Ignore — documents are safe", "Contain, collect, hunt, escalate.", "Contain first, preserve telemetry, then hunt for the same indicators everywhere."],
    ["MITRE mapping drill: encoded PowerShell from Word is mainly…", "Execution (PowerShell) via Initial Access phishing", "Impact", "Reconnaissance", "Exfiltration only", "Phish delivers; PowerShell executes.", "Initial Access (phishing) then Execution (T1059.001 PowerShell)."],
  ],
  11: [
    ["Security+ domains include…", "General concepts, threats/vulns, architecture, operations, program management", "Only hacking tools", "Only cloud pricing", "Programming in C", "Five domains, operations is the biggest SOC overlap.", "SY0-701 domains span concepts, threats, architecture, operations and governance."],
    ["Best use of a first practice test?", "Find weak areas, then study only the gaps", "Memorise the answers", "Book the exam immediately", "Ignore wrong answers", "Diagnose before prescribing.", "Practice tests are diagnostics: rank gaps, fix them, retest."],
    ["Performance question: many 4625 then one 4624. It tests…", "Log analysis + incident response judgement", "Typing speed", "Subnetting only", "Cable types", "Same pattern as real SOC triage.", "PBQs simulate job tasks: read logs, choose correct response order."],
    ["CloudTrail vs VPC Flow Logs in AWS?", "CloudTrail = API/account activity; VPC Flow = network traffic metadata", "Both are billing reports", "Flow logs show passwords", "CloudTrail is only for S3", "Who did what vs who talked to whom.", "CloudTrail audits API calls; VPC Flow records network flows."],
    ["How do you know you are ready to book Security+?", "Consistent passing practice scores + weak domains fixed + PBQ confidence", "One lucky 90%", "You watched all videos once", "Exam is tomorrow anyway", "Trend and evidence, not hope.", "Stable scores across fresh tests and closed gaps signal readiness."],
    ["Zero Trust means…", "Never trust by location; verify identity/device every time", "Trust everyone inside the office", "No passwords needed", "Only firewalls matter", "Verify explicitly, least privilege, assume breach.", "Zero Trust verifies every request regardless of network location."],
    ["Regex in SOC work is used to…", "Match patterns in logs (IPs, hashes, encoded strings)", "Encrypt disks", "Replace the SIEM", "Speed up Wi-Fi", "Pattern matching for hunting/parsing.", "Regex extracts and matches indicators inside messy log text."],
    ["A control that detects but does not prevent is…", "Detective (e.g. SIEM alerting)", "Preventive", "Corrective", "Physical only", "MFA prevents; SIEM detects; backups correct.", "Detective controls find events; preventive stop them; corrective recover."],
    ["Weakest domain score is not improving. Change what?", "Method: hands-on labs, teach-back, targeted questions — not just re-reading", "Study less", "Skip the domain", "Only watch videos faster", "Active practice beats passive review.", "Change the learning method: labs, flashcards, explaining aloud, error logs."],
    ["Python basics help a SOC analyst mainly to…", "Automate log parsing, enrichment and repetitive checks", "Build games", "Replace analysts", "Hack back legally", "Small scripts, big time saved.", "Python automates parsing/enrichment so analysts focus on judgement."],
  ],
  12: [
    ["Recruiter reads your resume for 10 seconds. They must see…", "Hands-on proof: lab, SIEM, triage skills with tools named", "Only your degree", "A long life story", "Hobbies first", "Proof beats adjectives.", "Quantified lab/SIEM bullets near the top survive the 10-second scan."],
    ["“Tell me about yourself” for SOC L1 — best structure?", "Past (IT support) → skills built → lab proof → why SOC, 60 seconds", "Childhood to today", "Only salary expectations", "Read the resume aloud", "Past, skills, proof, goal.", "Structured 60-second pitch links support experience to SOC readiness."],
    ["“Many 4625 from one IP — walk me through it.” First checks?", "Scope: users targeted, any 4624 success, source reputation, timeline, then contain/escalate", "Block and close instantly with no checks", "Ask the IP owner politely", "Ignore if one user", "Success or not changes everything.", "Check for success, scope, source, then password resets/blocking/escalation with evidence."],
    ["IT-support background as SOC preparation — strongest angle?", "Users, Windows, AD, tickets, troubleshooting under pressure = SOC foundations", "It is unrelated, hide it", "Only printer fixing", "No angle exists", "Support = endpoints + identity + users daily.", "Desktop support builds Windows/AD/user context SOC L1 uses every shift."],
    ["Organising job search like an analyst means…", "Track applications, evidence, follow-ups with dates — like tickets", "Apply randomly, forget", "One application per month", "Only wait for calls", "Pipeline with status and next action.", "A tracker with status/follow-up dates turns searching into a managed process."],
    ["User: “Files renamed, ransom note on screen.” First 10 minutes?", "Isolate PC, escalate IR, preserve note/evidence, check shared drives scope", "Pay the ransom", "Restart PC", "Delete renamed files", "Contain before anything spreads.", "Isolate, escalate, preserve evidence, scope shared-drive impact."],
    ["Portfolio page should show first…", "Strongest lab write-up with detections and screenshots", "Your photo album", "Certificates only", "Empty template", "Lead with proof of work.", "Interviewers click the first case study — make it your best detection story."],
    ["Mock interview answers recorded — fix what first?", "The two weakest answers, then re-record", "Your accent", "Background wall", "Everything at once", "Iterate on weakest links.", "Targeted fixes and re-recording show measurable improvement."],
    ["While applications run, study week should…", "Continue daily labs/revision so skills stay sharp for interviews", "Stop studying completely", "Only apply, never practise", "Learn a new field", "Interviews test current sharpness.", "Keep the streak: labs and revision maintain interview readiness."],
    ["Scenario: impossible travel + mailbox forwarding rule created. Likely…", "Account compromise with persistence — contain identity, remove rule, hunt", "User on holiday", "Normal Outlook sync", "Printer issue", "Forwarding rules = silent data theft persistence.", "Token/credential theft plus inbox rules is classic BEC persistence."],
  ],
  13: [
    ["Threat hunting starts with…", "A hypothesis based on threat/technique, then data to test it", "Waiting for an alert", "Blocking all IPs", "Reading news only", "Hypothesis → data → hunt → detection.", "Hunts are hypothesis-driven searches for evil that alerts missed."],
    ["A hunt finds zero hits. Before saying “clean”, check…", "Data coverage/quality: are the right logs even arriving and parsed?", "Nothing — zero means clean", "Your chair", "Only the dashboard colour", "No logs = no visibility, not no evil.", "Validate telemetry coverage first; absence of evidence needs evidence of coverage."],
    ["Stack counting helps find…", "Rare values (unusual processes/parents) hiding in huge data", "Common Windows files", "Password strength", "Disk space", "Count, sort ascending, inspect the rare tail.", "Rare-value analysis surfaces anomalies baselines hide."],
    ["Sigma rules are valuable because…", "Vendor-neutral YAML detections convertible to SPL/KQL/etc.", "They only work in Splunk", "They replace logs", "They are secret", "Write once, convert anywhere.", "Sigma decouples detection logic from SIEM query language."],
    ["YARA matches…", "Patterns in files/memory (strings, hex, conditions)", "Network flows only", "Email headers only", "User behaviour scores", "YARA = pattern matching for malware artefacts.", "YARA rules match file/memory content to identify malware families."],
    ["YARA rule matches 4,000 files company-wide. Problem?", "Rule too generic — strings match common/benign content; tighten conditions", "Company is fully infected, panic", "YARA is broken", "Need more RAM", "Specificity is everything.", "Over-broad strings cause mass false positives; add context/conditions and test."],
    ["Static vs dynamic malware analysis?", "Static = examine without running; dynamic = run in sandbox and observe", "Static = run it; dynamic = read it", "Both need production PC", "Dynamic is always safe anywhere", "Read first, detonate in sandbox only.", "Never run suspect malware outside an isolated sandbox."],
    ["High entropy + no imports + random name suggests…", "Packed/encrypted malware hiding its real code", "Normal signed software", "A text file", "Windows Update", "Entropy = randomness; packing hides strings/imports.", "Packed files need sandbox/dynamic analysis or unpacking to reveal behaviour."],
    ["Detection engineering lifecycle ends with…", "Tested, tuned, documented detection + runbook, then continuous review", "Writing the query once", "Emailing the team", "Deleting the rule", "Ship, measure, tune, document.", "Detections are products: test, tune false positives, document response."],
    ["“Are we covered for ransomware?” Honest ATT&CK answer needs…", "Technique-by-technique coverage with telemetry + tested detections, gaps named", "“Yes, we have antivirus”", "A colourful Navigator picture only", "Vendor promises", "Coverage = data + detection + test evidence.", "Navigator layers must reflect real telemetry and validated detections, not wishes."],
  ],
  14: [
    ["Order of volatility: collect first…", "RAM / live memory and network connections before disk", "Disk image first always", "Paper notes", "Browser bookmarks", "Most fragile evidence first.", "Memory and live state vanish on shutdown — capture them before disk."],
    ["Manager wants infected laptop wiped immediately. You…", "Preserve evidence first (memory/disk/triage), explain why in simple words", "Wipe instantly, no questions", "Hide the laptop", "Email the attacker", "Evidence first, rebuild second.", "Reimaging destroys the investigation. Triage-collect, then rebuild."],
    ["Kerberoasting needs what from the attacker?", "Any valid domain account — request service tickets, crack offline", "Domain Admin already", "Physical access", "The CEO password", "Low privilege in, service password out (if weak).", "4769 ticket requests + RC4 + weak service passwords = Kerberoasting."],
    ["AS-REP roasting targets accounts with…", "Kerberos pre-authentication disabled", "MFA enabled", "Long passwords", "Smart cards", "No pre-auth = crackable reply for anyone.", "Accounts without pre-auth leak AS-REP material crackable offline."],
    ["DCSync from a workstation confirmed. What is compromised?", "Effectively the domain — all password hashes; reset krbtgt twice + privileged accounts", "One printer", "Only that workstation", "Nothing serious", "DCSync = impersonate a domain controller.", "Replication rights abused = full domain credential theft. Incident of highest severity."],
    ["Golden Ticket is forged…", "Kerberos TGT signed with stolen krbtgt hash — god-mode persistence", "A concert ticket", "An email header", "A DNS record", "krbtgt hash = forge any user.", "Golden Tickets survive password resets until krbtgt is rotated twice."],
    ["Pass-the-Hash abuses…", "NTLM hash replay without knowing the plaintext password", "TLS certificates", "DNS cache", "Browser cookies only", "Hash itself becomes the credential.", "NTLM accepts the hash, so stolen hashes authenticate directly."],
    ["EDR: certutil downloading from paste site, parent = Word. Verdict + first actions?", "Malicious LOLBin download — isolate, kill/quarantine, collect, hunt, escalate", "Normal update", "Close as false positive", "Thank certutil", "certutil download + Office parent = malware chain.", "Map to Execution/Defense Evasion, contain host, hunt hash/URL fleet-wide."],
    ["AWS access key leaked on GitHub. First hour?", "Disable/rotate key, check CloudTrail for use, scope resources touched, hunt persistence", "Wait a day", "Delete the GitHub repo only", "Change your wallpaper", "Kill the key, then audit its use.", "Deactivate leaked keys immediately, then CloudTrail investigation for abuse."],
    ["MFA completed yet account taken over — how?", "Token/session theft (AiTM phishing) replays the authenticated session", "MFA is useless always", "User imagined it", "Password was too long", "Attacker steals the session cookie after MFA.", "Adversary-in-the-middle kits steal session tokens; revoke sessions and enforce phishing-resistant MFA."],
  ],
};

function shuffledOptions(
  q: BossQuestionTuple,
  seed: number,
  origIndex: number,
  part: "theory" | "practical",
): BossQuestion {
  const options = [q[1], q[2], q[3], q[4]];
  let s = seed * 9301 + 49297;
  for (let i = options.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    const tmp = options[i];
    if (tmp !== undefined && options[j] !== undefined) {
      options[i] = options[j];
      options[j] = tmp;
    }
  }
  return { id: `legacy-${part}-${origIndex}`, origIndex, part, topicIndex: 0, q: q[0], options, answer: options.indexOf(q[1]), hint: q[5], why: q[6] };
}

function shuffleInPlace<T>(arr: T[], seed: number): T[] {
  let s = seed * 7919 + 12345;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    const tmp = arr[i];
    if (tmp !== undefined && arr[j] !== undefined) {
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }
  return arr;
}

/** 20 Knowledge Check questions: Part 1 Theory (10), Part 2 Practical (10).
 *  Order and options shuffle per attempt seed. */
export function bossQuestions(week: number, seed: number): BossQuestion[] {
  const theory = (THEORY_QUESTIONS[week] ?? []).map((q, i) =>
    shuffledOptions(q, seed + week * 100 + i * 7, i, "theory"),
  );
  const practical = (PRACTICAL[week] ?? []).map((q, i) =>
    shuffledOptions(q, seed + week * 300 + i * 11, i, "practical"),
  );
  return [
    ...shuffleInPlace(theory, seed + week * 104729),
    ...shuffleInPlace(practical, seed + week * 99991 + 17),
  ];
}

/** Lesson topic index a question tests (for revise links after a fail). */
export function bossQuestionTopic(
  week: number,
  part: "theory" | "practical",
  origIndex: number,
): number {
  const map = part === "theory" ? BOSS_QUESTION_TOPIC[week] : PRACTICAL_QUESTION_TOPIC[week];
  return map?.[origIndex] ?? 0;
}

export const BOSS_PASS_SCORE = 16;
export const BOSS_TOTAL_QUESTIONS = 20;

/** Which lesson (0-based topic index in that week) each boss question tests,
 *  so a failed Knowledge Check can point back to the exact lessons to revise. */
export const BOSS_QUESTION_TOPIC: Record<number, number[]> = {
  1: [0, 0, 1, 1, 2, 2, 3, 3, 4, 6],
  2: [0, 1, 2, 3, 4, 5, 5, 6, 4, 2],
  3: [0, 1, 1, 2, 3, 4, 1, 5, 2, 6],
  4: [1, 1, 2, 2, 0, 3, 4, 5, 6, 1],
  5: [0, 1, 1, 2, 3, 4, 4, 5, 6, 3],
  6: [1, 2, 3, 4, 4, 5, 0, 1, 5, 6],
  7: [0, 0, 1, 1, 2, 4, 6, 1, 5, 1],
  8: [0, 1, 2, 3, 4, 5, 6, 1, 2, 0],
  9: [0, 1, 2, 4, 3, 1, 2, 5, 2, 6],
  10: [0, 0, 1, 2, 3, 0, 3, 4, 1, 6],
  11: [0, 1, 4, 5, 1, 0, 5, 0, 1, 5],
  12: [0, 3, 2, 0, 4, 5, 1, 3, 6, 5],
  13: [0, 0, 0, 2, 3, 3, 4, 4, 1, 5],
  14: [0, 0, 1, 1, 2, 2, 2, 3, 4, 5],
};
