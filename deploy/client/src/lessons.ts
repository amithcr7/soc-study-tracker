// Study notes for every roadmap topic: what to learn, the hands-on lab task,
// and a self-check question. Keyed by topic id from curriculum.ts.

export interface Lesson {
  points: string[];
  lab: string;
  check: string;
}

export const LESSONS: Record<string, Lesson> = {
  // Week 1 — Networking I
  w1t1: {
    points: [
      "OSI has 7 layers (Physical → Application); TCP/IP collapses them into 4 (Link, Internet, Transport, Application).",
      "SOC mapping: Layer 2 = MAC/ARP attacks, Layer 3 = IP/routing, Layer 4 = ports/scans, Layer 7 = HTTP/DNS/phishing.",
      "Encapsulation: data → segment (TCP) → packet (IP) → frame (Ethernet). Each layer adds its own header.",
    ],
    lab: "Draw both models side by side from memory, then label where a firewall, Wireshark, and a phishing email each operate.",
    check: "An attacker spoofs ARP replies — which layer, and what log or capture would show it?",
  },
  w1t2: {
    points: [
      "An IPv4 address is 32 bits; CIDR /24 means 24 network bits, 8 host bits → 254 usable hosts.",
      "Private ranges: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. Anything else on the internet is public.",
      "Network address = first address, broadcast = last; usable hosts sit between them.",
    ],
    lab: "Subnet 192.168.10.0/24 into 4 subnets on paper; write network, range, and broadcast for each. Repeat with /26 and /27 until fast.",
    check: "How many usable hosts in a /27, and is 172.20.5.4 private or public?",
  },
  w1t3: {
    points: [
      "TCP is connection-oriented and reliable; UDP is connectionless and fast (DNS, DHCP, streaming, VoIP).",
      "3-way handshake: SYN → SYN-ACK → ACK. Teardown uses FIN/ACK. RST means abrupt reset — common in scans.",
      "A SYN scan sends SYN and never completes the handshake; half-open connections in a capture = scanning.",
    ],
    lab: "In Wireshark, capture opening a website and find the SYN, SYN-ACK, ACK sequence. Note source/destination ports and flags.",
    check: "Why does DNS mostly use UDP, and what does a flood of SYN with no ACK suggest?",
  },
  w1t4: {
    points: [
      "Memorise the core map: 22 SSH, 25 SMTP, 53 DNS, 80 HTTP, 443 HTTPS, 445 SMB, 3389 RDP, 389/636 LDAP(S), 88 Kerberos.",
      "Well-known ports 0–1023, registered 1024–49151, ephemeral 49152+ (client side of connections).",
      "Unusual ports are clues: 4444, 1337, or high ports beaconing out often mean C2 or reverse shells.",
    ],
    lab: "Make flashcards for 20 ports. Then run netstat -ano (Windows) or ss -tulpn (Linux) and identify every listening service.",
    check: "You see outbound traffic to port 3389 from a workstation — why is that worth investigating?",
  },
  w1t5: {
    points: [
      "Record types: A/AAAA (address), CNAME (alias), MX (mail), TXT (verification — also abused for data exfiltration), NS, PTR.",
      "Resolution flow: stub resolver → recursive resolver → root → TLD → authoritative server; answers are cached by TTL.",
      "Red flags: very long subdomains, high query volume to one domain, TXT queries, newly registered domains (DGA/tunneling).",
    ],
    lab: "Run nslookup/dig for A, MX, and TXT records of a few domains. Capture DNS in Wireshark and read the query/response pair.",
    check: "What does a workstation sending hundreds of long, random-looking DNS queries likely indicate?",
  },
  w1t6: {
    points: [
      "DHCP (DORA: Discover, Offer, Request, Acknowledge) gives IP, gateway, and DNS automatically — UDP 67/68.",
      "ARP maps IP → MAC on the local network; it has no authentication, so ARP spoofing enables man-in-the-middle.",
      "NAT lets many private IPs share one public IP; the NAT table is key evidence when tracing who connected out.",
    ],
    lab: "Check your own ipconfig/ifconfig, gateway, and ARP table (arp -a). Identify each device on your home network.",
    check: "Two different IPs suddenly share one MAC address in the ARP table — what might be happening?",
  },
  w1t7: {
    points: [
      "HTTP methods: GET, POST, PUT, DELETE. Status codes: 2xx OK, 3xx redirect, 4xx client error, 5xx server error.",
      "HTTPS = HTTP inside TLS. TLS handshake negotiates keys and verifies the server certificate (CA chain, expiry, hostname).",
      "TLS hides payload from the SOC — you rely on metadata: SNI, certificate, JA3, byte counts, timing.",
    ],
    lab: "Open browser dev tools → Network tab, load a site, and read the request/response headers and status codes.",
    check: "A user got a certificate warning and clicked through — what attack does that enable?",
  },
  w1t8: {
    points: [
      "Display filters: ip.addr == x, tcp.port == 443, dns, http.request, tcp.flags.syn == 1.",
      "Follow TCP Stream reconstructs a whole conversation; Statistics → Conversations shows who talked most.",
      "Always capture on the right interface, and stop the capture before analysing.",
    ],
    lab: "Capture 2 minutes of your own browsing. Filter dns, then http, then follow one TCP stream end to end.",
    check: "Which filter shows only DNS queries from one specific IP?",
  },
  // Week 2 — Networking II
  w2t1: {
    points: [
      "Firewall filters by IP/port/protocol (stateful = tracks connections); next-gen adds app/user awareness.",
      "Proxy sits between user and internet — its logs show every URL visited; a goldmine for investigations.",
      "VPN encrypts traffic to a gateway; remote-access VPN logs show who connected, from where, and when.",
    ],
    lab: "List what each control would log during a phishing click: firewall, proxy, DNS, endpoint. Note the blind spots.",
    check: "Traffic is HTTPS through a proxy — what can the SOC still see, and what is hidden?",
  },
  w2t2: {
    points: [
      "Protocol Hierarchy shows traffic mix; Endpoints/Conversations rank talkers; IO Graph shows spikes over time.",
      "Expert Information flags retransmissions, resets, and errors automatically.",
      "Filter examples: tcp.analysis.retransmission, http.response.code >= 400, !(arp).",
    ],
    lab: "Reopen your Week 1 capture and answer: top talker, top protocol, any resets or retransmissions?",
    check: "One internal IP suddenly dominates outbound bytes at 3 AM — what are your first three checks?",
  },
  w2t3: {
    points: [
      "Port scan signatures: many SYN to many ports, RST replies, tiny packets, one source → many destinations.",
      "Scan types: SYN (half-open), connect, UDP, FIN/Xmas/Null (flag tricks), OS fingerprinting via TTL/window size.",
      "Enumeration follows scanning: banner grabbing, SMB/LDAP queries, share listing.",
    ],
    lab: "Find a sample PCAP of an Nmap scan (or scan your own VM) and identify the scan type from the flags.",
    check: "How do you tell a vulnerability scanner (expected) from an attacker's scan in the logs?",
  },
  w2t4: {
    points: [
      "MITM: ARP/DNS spoofing to sit between victim and gateway. DDoS: volumetric, protocol, or application-layer floods.",
      "C2 beaconing: small, regular-interval outbound connections to the same host — jitter is used to hide it.",
      "DNS spoofing/tunneling and domain fronting abuse trusted protocols to bypass controls.",
    ],
    lab: "Sketch the packet flow of ARP spoofing and of C2 beaconing. Write what each looks like in firewall/proxy logs.",
    check: "A host contacts the same external IP every 60 seconds, 200 bytes each time. Verdict and next step?",
  },
  w2t5: {
    points: [
      "Firewall log fields that matter: src/dst IP+port, action (allow/deny), bytes, rule hit, timestamp.",
      "Proxy logs add URL, user-agent, category, and authenticated user — who, not just which machine.",
      "NetFlow summarises conversations (who/when/how much) without payload — great for beaconing and exfiltration hunts.",
    ],
    lab: "Write 5 triage questions you can answer from firewall logs alone, and 5 you cannot.",
    check: "Denied connections from one host to 50 different IPs on port 445 — what is it probably doing?",
  },
  w2t6: {
    points: [
      "Speed method: block size = 256 − mask octet. /26 → mask 192 → block 64 → subnets at .0, .64, .128, .192.",
      "Usable hosts = 2^(32−prefix) − 2. /24=254, /25=126, /26=62, /27=30, /28=14, /30=2.",
      "Interviewers ask this live — aim to answer any /24–/30 question in under 30 seconds.",
    ],
    lab: "Time yourself on 20 random subnet questions. Log your score; repeat daily this week.",
    check: "Is 192.168.1.70 in the same /26 subnet as 192.168.1.100?",
  },
  w2t7: {
    points: [
      "Teach-back test: explain OSI, handshake, DNS flow, DHCP, ARP, NAT, and TLS out loud, no notes.",
      "Any topic you stumble on goes back into tomorrow's Learn block.",
      "Write your weak list into Revision notes in the History tab.",
    ],
    lab: "Record yourself explaining Week 1–2 in 10 minutes. Listen back and note every gap.",
    check: "Can you explain, start to finish, what happens when you type a URL and press Enter?",
  },
  // Week 3 — Linux
  w3t1: {
    points: [
      "Daily commands: ls -la, cd, pwd, cat, less, cp, mv, rm, mkdir, touch, find, which, man.",
      "Pipes chain commands (cat log | grep error); > overwrites, >> appends, 2> redirects errors.",
      "Paths: /etc config, /var/log logs, /home users, /tmp world-writable (attackers love it).",
    ],
    lab: "In a Linux VM/WSL: create folders/files, move and copy them, then find all .log files under /var.",
    check: "What is the difference between > and >>, and why does it matter with log files?",
  },
  w3t2: {
    points: [
      "Permissions rwx for owner/group/others; chmod 755, chown user:group. SUID binaries run as owner — privilege-escalation risk.",
      "/etc/passwd lists users (world-readable); /etc/shadow holds password hashes (root only).",
      "sudo grants temporary root; sudoers file controls who. Unexpected sudoers entries = persistence.",
    ],
    lab: "Create a user, set file permissions three ways (symbolic + numeric), and find SUID files with find / -perm -4000.",
    check: "A script in /tmp is owned by root with SUID set — why is that a red flag?",
  },
  w3t3: {
    points: [
      "ps aux, top/htop, systemctl status/start/stop/enable. Every process has a PID and a parent (PPID).",
      "Suspicious: processes running from /tmp, deleted binaries still running, odd parent-child pairs (web server spawning shell).",
      "Cron jobs (/etc/crontab, crontab -l) are a classic persistence mechanism — always check them.",
    ],
    lab: "List running processes, pick 5, and identify each one's parent and binary path (/proc/<pid>/exe).",
    check: "Apache (www-data) has spawned a bash process. What likely happened?",
  },
  w3t4: {
    points: [
      "/var/log/auth.log (Debian/Ubuntu) or /var/log/secure (RHEL): logins, sudo, SSH failures.",
      "journalctl -u ssh, journalctl --since today. syslog/messages hold general system events.",
      "Failed password + invalid user patterns = brute force; Accepted after many failures = possible compromise.",
    ],
    lab: "Fail an SSH/local login on purpose, then find the exact log lines it generated.",
    check: "Which log and which message tell you a sudo command was run, and by whom?",
  },
  w3t5: {
    points: [
      "grep -i 'failed' auth.log; grep -c counts; grep -v excludes; -E enables regex patterns.",
      "awk '{print $1, $11}' extracts fields; sort | uniq -c | sort -nr builds top-offender lists.",
      "The classic one-liner: grep Failed auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -nr → top attacking IPs.",
    ],
    lab: "Take any log file and produce: total lines, unique source IPs, top 5 most frequent messages.",
    check: "Write the command to count failed logins per user from auth.log.",
  },
  w3t6: {
    points: [
      "SSH keys beat passwords: generate with ssh-keygen, public key goes in ~/.ssh/authorized_keys.",
      "Hardening: disable password auth, disable root login, change default port, fail2ban for brute force.",
      "Attack pattern: thousands of Failed password lines across many usernames from one IP.",
    ],
    lab: "Set up key-based SSH login to your VM, then disable password authentication and verify it still works.",
    check: "Why is an unexpected key in authorized_keys treated as persistence?",
  },
  w3t7: {
    points: [
      "Variables, $1 arguments, if/then, for loops, and $(command) substitution cover 90% of defender scripts.",
      "A log-parsing script: loop over files, grep a pattern, count, print a summary.",
      "Make it executable with chmod +x; start scripts with #!/bin/bash.",
    ],
    lab: "Write a script that takes a log file as input and prints the top 5 IPs with failed logins.",
    check: "How do you make a script run every hour automatically?",
  },
  // Week 4 — Windows, Event Logs & AD
  w4t1: {
    points: [
      "Know normal parents: explorer.exe → user apps; svchost.exe hosts services; lsass.exe handles authentication (prime attacker target).",
      "Persistence spots: Run/RunOnce registry keys, Startup folder, scheduled tasks, services, WMI subscriptions.",
      "Red flags: Office spawning PowerShell/cmd, rundll32/regsvr32 with odd DLLs, processes from AppData/Temp.",
    ],
    lab: "Open Task Manager → Details, add the Command line column, and trace 5 process parent-child chains.",
    check: "WINWORD.EXE spawned powershell.exe with an encoded command. What is your verdict?",
  },
  w4t2: {
    points: [
      "4624 successful logon, 4625 failed logon, 4634/4647 logoff, 4672 special (admin) logon.",
      "4688 process creation (needs auditing enabled; command line logging makes it gold).",
      "4720 user created, 4732 added to group, 1102 audit log cleared — the last one is almost never innocent.",
    ],
    lab: "Open Event Viewer → Security. Find your own 4624s and any 4625s; note logon type and source IP fields.",
    check: "Which Event ID proves an account was added to Domain Admins, and where do you look?",
  },
  w4t3: {
    points: [
      "Type 2 = interactive (keyboard), Type 3 = network (SMB/share), Type 10 = RemoteInteractive (RDP).",
      "Type 5 = service, Type 7 = unlock, Type 8 = network cleartext, Type 9 = new credentials (runas).",
      "A Type 10 from an unusual source at 2 AM is a classic RDP brute-force success pattern.",
    ],
    lab: "Filter Event Viewer for 4624 and list every logon type you find with its meaning.",
    check: "4625s with Logon Type 10 followed by a 4624 Type 10 — walk through what happened.",
  },
  w4t4: {
    points: [
      "Sysmon adds what Windows misses: Event 1 process create (with hashes + parent), 3 network connection, 11 file create, 12/13 registry.",
      "Event 8 CreateRemoteThread and 10 ProcessAccess catch injection and LSASS credential dumping.",
      "Config matters: SwiftOnSecurity / Olaf Hartong configs are the community starting points.",
    ],
    lab: "Install Sysmon in a VM with a community config, run a few programs, and read the events it generates.",
    check: "Which Sysmon event would catch Mimikatz touching LSASS?",
  },
  w4t5: {
    points: [
      "Domain Controller holds AD database (NTDS.dit) and authenticates everyone — crown jewel of the network.",
      "OUs organise objects; GPOs push policy (password rules, audit settings, restrictions) to users/computers.",
      "Groups that matter: Domain Admins, Enterprise Admins, Schema Admins, Backup Operators. Membership changes = high-severity alerts.",
    ],
    lab: "In a lab or on paper: map users, groups, OUs, and 3 GPOs you would enforce for security.",
    check: "Why is a new member in Domain Admins paged immediately, even at 3 AM?",
  },
  w4t6: {
    points: [
      "Kerberos: user → AS-REQ/AS-REP (TGT) → TGS-REQ/TGS-REP (service ticket) → access. Tickets, not passwords, travel.",
      "Kerberoasting: request service tickets for SPN accounts, crack the hash offline — weak service passwords fall.",
      "Pass-the-hash abuses NTLM: stolen hash = login without knowing the password. Golden ticket = forged TGT, total domain compromise.",
    ],
    lab: "Draw the Kerberos flow with the 4 messages labelled; annotate where Kerberoasting and golden tickets attack it.",
    check: "Why does disabling NTLM and using long service-account passwords help, and against which attacks?",
  },
  w4t7: {
    points: [
      "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} pulls events fast; Get-EventLog is the older cmdlet.",
      "Suspicious PowerShell: -EncodedCommand, -WindowStyle Hidden, IEX, DownloadString, bypass flags.",
      "Defender logging: Script Block Logging (Event 4104) records the actual code that ran, even if encoded.",
    ],
    lab: "Use Get-WinEvent to count today's 4624/4625 events and export them to CSV.",
    check: "You see powershell -enc <base64>. How do you decode it and what do you look for?",
  },
  // Week 5 — Security fundamentals
  w5t1: {
    points: [
      "CIA: Confidentiality (only authorised see it), Integrity (unchanged), Availability (there when needed).",
      "Controls: preventive (firewall, MFA), detective (SIEM, IDS), corrective (backups, IR), deterrent, compensating.",
      "Every SOC alert maps to a CIA impact — state it in your ticket to justify severity.",
    ],
    lab: "Take 6 real controls (MFA, backups, SIEM, firewall, EDR, training) and classify each by type + CIA leg.",
    check: "Ransomware encrypts file shares — which CIA legs are hit, in what order?",
  },
  w5t2: {
    points: [
      "Authentication = who you are; authorisation = what you may do. Least privilege = minimum access needed.",
      "MFA factors: know (password), have (phone/token), are (biometric). Push fatigue = spamming approve prompts until user taps yes.",
      "SSO/IdP (Entra ID, Okta) centralises logins — its sign-in logs are a top SOC data source.",
    ],
    lab: "Enable MFA on your own key accounts; then list every account you own that still lacks it.",
    check: "A user approved an MFA push they didn't initiate. Immediate actions?",
  },
  w5t3: {
    points: [
      "Ransomware encrypts for payment; RATs give remote control; stealers harvest browser passwords/cookies; loaders deliver the final payload.",
      "Behaviour beats names: persistence, C2, credential access, defense evasion — MITRE techniques describe all of it.",
      "Delivery is usually phishing or malicious downloads; execution often via Office macros, scripts, or LOLBins.",
    ],
    lab: "Pick one family (e.g. Emotet or LockBit) and write its kill chain: delivery → execution → persistence → impact.",
    check: "How does a stealer differ from a RAT in what the SOC should do next?",
  },
  w5t4: {
    points: [
      "Anatomy: spoofed/lookalike sender, urgency, malicious link or attachment (ISO, HTML smuggling, macro docs).",
      "Check: sender domain vs display name, Reply-To mismatch, link destination vs text, attachment type.",
      "Spear phishing targets a person; whaling targets executives; BEC has no malware — just fraudulent payment requests.",
    ],
    lab: "Find a phishing email in your spam folder and dissect it: headers, links, sender — without clicking anything.",
    check: "An email from ceo@yourcompany-secure.com asks Finance to wire money urgently. Your steps?",
  },
  w5t5: {
    points: [
      "Hashing is one-way (SHA-256) for integrity/password storage; encryption is two-way with a key for confidentiality.",
      "MD5/SHA-1 are broken for security; SHA-256+ for files, bcrypt/Argon2 for passwords (slow + salted).",
      "File hash = fingerprint: look it up on VirusTotal to see if the world has seen this exact file.",
    ],
    lab: "Hash a file with certutil -hashfile (Windows) or sha256sum (Linux); change one byte and hash again.",
    check: "Why can't a website 'decrypt' your stored password hash to email it to you?",
  },
  w5t6: {
    points: [
      "PKI: Certificate Authority signs certificates binding a public key to an identity; browsers trust root CAs.",
      "TLS validates: chain to trusted root, hostname match, expiry, revocation (CRL/OCSP).",
      "SOC red flags: self-signed certs on external traffic, expired certs, certs for lookalike domains, very new certs.",
    ],
    lab: "Click the padlock on 3 sites and inspect issuer, validity dates, and subject alternative names.",
    check: "Malware often uses self-signed certs for C2 — how does that help detection?",
  },
  w5t7: {
    points: [
      "Vulnerability = weakness; threat = actor/event that exploits it; risk = likelihood × impact.",
      "CVSS scores severity 0–10 (attack vector, complexity, privileges, impact). 9–10 critical, 7–8.9 high.",
      "A critical CVSS on an internet-facing, unpatched system with public exploit = patch/escalate now.",
    ],
    lab: "Score a sample vulnerability with the CVSS calculator and justify each metric choice.",
    check: "CVSS 9.8 but the system is isolated with no network access — how does real risk change?",
  },
  // Week 6 — SOC operations & MITRE
  w6t1: {
    points: [
      "TryHackMe SOC Level 1 path: SOC intro, networking, Windows/Linux fundamentals, SIEM, phishing, triage rooms.",
      "Rule: lab block = rooms, Learn block = concepts behind them, Revise = write up what you did.",
      "Take notes per room — they become your interview stories and revision material.",
    ],
    lab: "Create the account, open the SOC Level 1 path, and complete the first room today.",
    check: "Which room are you on, and what did the last one teach you to detect?",
  },
  w6t2: {
    points: [
      "14 tactics from Reconnaissance to Impact; techniques (T1059 Command Execution) sit under tactics.",
      "Analyst habit: for every alert, name tactic + technique — it standardises tickets and hunts.",
      "Common L1 techniques: T1566 Phishing, T1078 Valid Accounts, T1059.001 PowerShell, T1486 Data Encrypted (ransomware).",
    ],
    lab: "Open the ATT&CK matrix and map 5 scenarios (phishing, brute force, ransomware…) to tactics/techniques.",
    check: "An attacker dumps LSASS memory — tactic and technique?",
  },
  w6t3: {
    points: [
      "Kill Chain: Recon → Weaponisation → Delivery → Exploitation → Installation → C2 → Actions on Objectives.",
      "Earlier detection = cheaper incident. Stopping delivery (email filter) beats cleaning ransomware.",
      "MITRE ATT&CK is more detailed and behaviour-based; Kill Chain is the simple story for management.",
    ],
    lab: "Map a phishing-to-ransomware story onto both Kill Chain stages and ATT&CK tactics.",
    check: "Where in the chain does MFA break the attack, and where does it not?",
  },
  w6t4: {
    points: [
      "Triage flow: validate the alert → check asset/user context → scope (who else, since when) → severity → escalate or close with evidence.",
      "Always check: is this expected behaviour? (patching, vuln scanner, admin task, change window)",
      "Never close on gut feeling — close on evidence you can paste into the ticket.",
    ],
    lab: "Write a triage checklist you will reuse for every alert type this month.",
    check: "An alert fires on a domain controller at 2 AM — what context do you gather before escalating?",
  },
  w6t5: {
    points: [
      "True positive = real malicious/suspicious activity; false positive = benign activity triggered the rule; true negative = correctly quiet.",
      "False negatives (missed attacks) are the dangerous ones — tuning must not create blind spots.",
      "Good tuning: whitelist known scanners/admins narrowly, add context conditions, never just disable the rule.",
    ],
    lab: "List 5 benign activities that look malicious (vuln scans, backups, admin PowerShell…) and how you'd prove each benign.",
    check: "A rule fires 500 times a day, all benign. Options besides disabling it?",
  },
  w6t6: {
    points: [
      "SLA = agreed response/resolution times by severity; L1 owns acknowledgement, triage, and clean escalation.",
      "Escalate with: what fired, asset/user, timeline, evidence, scope, business impact, what you already checked.",
      "Ticket hygiene: clear title, timestamps in one timezone, screenshots/queries attached, status updated.",
    ],
    lab: "Draft a mock escalation ticket for a brute-force success using the structure above.",
    check: "What 5 things does L2 need so they never have to re-ask you?",
  },
  w6t7: {
    points: [
      "Five lines: What happened · Who/which asset · When (first/last seen) · Evidence · Action taken/recommended.",
      "Facts only — separate observation ('4625 × 300 from 1.2.3.4') from conclusion ('likely brute force').",
      "Write for the next shift and for management: no jargon without explanation.",
    ],
    lab: "Write an incident note for a simulated phishing click in exactly five lines.",
    check: "Rewrite 'hacker attacked the server badly' as an analyst-grade observation.",
  },
  // Week 7 — SIEM I: Splunk
  w7t1: {
    points: [
      "Splunk indexes machine data; you search with SPL over a time range. Key fields: _time, host, source, sourcetype, index.",
      "Start broad (index=main), then narrow with fields. Time picker mistakes cause most 'no results' confusion.",
      "Free tier / Splunk Cloud trial + BOTS datasets give realistic practice data.",
    ],
    lab: "Install Splunk Free or start a trial; ingest a sample log file and search it three ways.",
    check: "What is the difference between source and sourcetype?",
  },
  w7t2: {
    points: [
      "Core SPL: search terms | stats count by field | table | sort -count | dedup | eval | where.",
      "Example: index=wineventlog EventCode=4625 | stats count by src_ip | sort -count → top brute-force sources.",
      "timechart count span=1h shows trends; rare field finds the unusual values analysts hunt for.",
    ],
    lab: "Write 5 SPL queries: failed logons by user, top destination ports, rare processes, logons by hour, bytes by host.",
    check: "Write SPL to find users with more than 20 failed logons in an hour.",
  },
  w7t3: {
    points: [
      "Windows events answer who logged in/ran what; firewall/proxy answer who connected where; DNS answers what names were resolved.",
      "EDR answers process behaviour on endpoints; email gateway answers who received the phish; IdP answers cloud sign-ins.",
      "Correlate on user, host, IP, and time — one source rarely tells the whole story.",
    ],
    lab: "For a phishing-click scenario, list which log source proves each step of the story.",
    check: "Which two sources together prove a user both received and clicked a phishing link?",
  },
  w7t4: {
    points: [
      "Panels = saved searches visualised: single value, bar/line chart, table. Dashboards group panels by purpose.",
      "A shift dashboard: alert volume, failed logons, top talkers, new external destinations, SLA timers.",
      "Drilldowns turn a panel into an investigation starting point.",
    ],
    lab: "Build one dashboard with 4 panels from your practice data.",
    check: "Which 4 panels would you watch on a night shift, and why?",
  },
  w7t5: {
    points: [
      "Threshold rules (count > X in Y minutes) vs correlation rules (A followed by B — e.g. 4625 burst then 4624).",
      "Alert fatigue kills SOCs: tune with allowlists, risk scoring, and suppression windows — carefully.",
      "Every rule needs a runbook: what it means, how to triage, when to escalate.",
    ],
    lab: "Design one detection rule on paper: logic, threshold, severity, triage steps, false-positive sources.",
    check: "Why is 'many 4625 then one 4624, same user+IP' stronger than either alone?",
  },
  w7t6: {
    points: [
      "Investigation arc: find the 4625 spike → identify source IP/usernames → check for any 4624 success → check what that account did next.",
      "Scope: same source against other hosts/users? Same user from other sources?",
      "Verdict options: blocked/no success (close with evidence) vs success (escalate, reset password, isolate if needed).",
    ],
    lab: "Using sample data or BOTS, run the full brute-force investigation and write the ticket.",
    check: "The brute force succeeded once, then nothing. Still escalate? Why?",
  },
  w7t7: {
    points: [
      "Splunk free courses: Intro to Splunk, Using Fields, Intro to Knowledge Objects — official and interview-recognised.",
      "Fields are extracted at search time; field extractions and lookups enrich raw events.",
      "Finish certificates and add them to your resume/LinkedIn as you go.",
    ],
    lab: "Complete 'Intro to Splunk' today; note every SPL command it teaches.",
    check: "What does the fields command do, and when do you use it?",
  },
  // Week 8 — SIEM II: Sentinel, KQL & phishing
  w8t1: {
    points: [
      "Sentinel sits on Log Analytics workspaces; data lands in tables (SecurityEvent, SigninLogs, CommonSecurityLog).",
      "Analytics rules create incidents; workbooks visualise; playbooks (Logic Apps) automate response.",
      "Entities (account, host, IP) link incidents together for investigation graphs.",
    ],
    lab: "Explore a Sentinel demo workspace or Microsoft's training labs; find the SecurityEvent table schema.",
    check: "Where do Windows Security events land in Sentinel, and how do you query them?",
  },
  w8t2: {
    points: [
      "KQL core: Table | where TimeGenerated > ago(1h) | where EventID == 4625 | summarize count() by Account | sort by count_ desc.",
      "project picks columns; extend creates calculated fields; join merges tables; bin() buckets time.",
      "KQL reads top-to-bottom like a pipeline — each | refines the previous result.",
    ],
    lab: "Write 5 KQL queries mirroring your Week 7 SPL ones. Same questions, new language.",
    check: "Write KQL for failed logons per account in the last 24 hours.",
  },
  w8t3: {
    points: [
      "Impossible travel: same user, two distant locations, short time gap (SigninLogs + Location).",
      "Rare process: summarize count by process, filter count == 1 — first-seen binaries deserve a look.",
      "Password spray: many users, few failures each, one source — the inverse pattern of brute force.",
    ],
    lab: "Write hunting queries for: failed-logon spike, impossible travel, rare process, password spray.",
    check: "How does password spraying evade account-lockout thresholds?",
  },
  w8t4: {
    points: [
      "Headers to read: From, Reply-To, Return-Path, Message-ID, Received chain (bottom = origin), Authentication-Results.",
      "Spoofing tells: display name matches CEO but domain doesn't; Reply-To points elsewhere; Received chain starts at odd hosts.",
      "Extract IOCs: sender IP/domain, URLs, attachment hashes — then search who else got the same email.",
    ],
    lab: "Open full headers of a real email (yours) and trace the Received chain hop by hop.",
    check: "From says bank.com but Return-Path says random-domain.ru — what do you conclude?",
  },
  w8t5: {
    points: [
      "SPF: which servers may send for the domain. DKIM: cryptographic signature on the message. DMARC: policy + alignment check tying them to the From domain.",
      "Pass means the sending infrastructure is authorised — it does NOT mean the email is safe (compromised accounts pass all three).",
      "DMARC fail + lookalike domain + urgency = treat as phishing until proven otherwise.",
    ],
    lab: "Check SPF/DKIM/DMARC results in Authentication-Results for 3 emails: legit, marketing, spam.",
    check: "An email passes SPF, DKIM, and DMARC but is still phishing. How?",
  },
  w8t6: {
    points: [
      "VirusTotal: hash/URL/domain/IP reputation from 70+ engines. A few detections can be false positives; many = malicious.",
      "Check first-seen date, community comments, and behaviour tab — not just the score.",
      "Never upload sensitive company files to public VT; use hashes instead.",
    ],
    lab: "Look up a known test hash (EICAR) and a benign file hash; compare the reports.",
    check: "2 of 72 engines flag a file. Malicious or not — what else do you check?",
  },
  w8t7: {
    points: [
      "Daily phish drill: headers → authentication → URLs/attachments → VT checks → scope (who else received/clicked) → verdict + action.",
      "Actions: purge from mailboxes, block sender/domain/URL, reset credentials if clicked and entered, hunt for downloads.",
      "Write it like a ticket every time — repetition builds interview-ready fluency.",
    ],
    lab: "Do one full phishing write-up today using a sample from your spam folder or a training site.",
    check: "User clicked and entered credentials on a fake login page. Your first 4 actions, in order?",
  },
  // Week 9 — Home lab: Wazuh
  w9t1: {
    points: [
      "Wazuh = free open-source SIEM/XDR: manager + indexer (OpenSearch) + dashboard, all-in-one install for labs.",
      "Needs a VM with ~4 GB+ RAM; VirtualBox/VMware on your machine is fine.",
      "This lab becomes your portfolio centrepiece — document as you build, not after.",
    ],
    lab: "Install Wazuh all-in-one in a VM and log into the dashboard.",
    check: "What are the three Wazuh components and what does each do?",
  },
  w9t2: {
    points: [
      "Agents on Windows + Linux forward events to the manager; enrolment uses the dashboard's deploy command.",
      "Windows agent collects Security/System/Application channels; Linux agent tails auth/syslog.",
      "Verify in dashboard: agent active, events flowing, FIM and vulnerability modules reporting.",
    ],
    lab: "Enrol your Windows host (or VM) and a Linux VM as agents; confirm events arrive.",
    check: "Agent shows 'never connected' — your troubleshooting steps?",
  },
  w9t3: {
    points: [
      "Decoders parse raw logs into fields; rules match fields and assign severity levels (0–15).",
      "Built-in rules cover brute force, malware, policy violations; custom rules extend them (local_rules.xml).",
      "Rule level ≥ 7 typically deserves analyst attention; tune noise down with exceptions.",
    ],
    lab: "Write one custom rule (e.g. alert on a specific username login) and trigger it.",
    check: "What is the difference between a decoder and a rule?",
  },
  w9t4: {
    points: [
      "Safe simulations: repeated failed logons, create a user, run encoded PowerShell, download EICAR test file.",
      "Watch each alert fire; note rule ID, level, and the raw event behind it.",
      "Screenshot everything — these become your detection write-ups.",
    ],
    lab: "Run 4 simulations and capture the alert + raw log for each.",
    check: "Which simulation produced no alert, and what rule would you add?",
  },
  w9t5: {
    points: [
      "FIM (syscheck) monitors files/folders for create/modify/delete — detects tampering and dropped malware.",
      "Watch sensitive paths: startup folders, web roots, config directories, /etc on Linux.",
      "Real-time FIM on Windows uses whodata to show which user/process changed the file.",
    ],
    lab: "Enable FIM on a test folder, modify files, and read the alerts with user/process details.",
    check: "Why is FIM on a web server's upload folder a high-value detection?",
  },
  w9t6: {
    points: [
      "Document: architecture diagram, install steps, agent list, 3 detection write-ups (attack → alert → analysis).",
      "Publish on GitHub/portfolio: README with screenshots reads as real experience to recruiters.",
      "Write for a hiring manager: problem, what you built, what it detects, what you learned.",
    ],
    lab: "Draft the lab README today while the build is fresh.",
    check: "Can you explain your lab architecture in 60 seconds, out loud?",
  },
  w9t7: {
    points: [
      "Resume bullets: 'Built Wazuh SIEM lab monitoring Windows/Linux endpoints; created custom detection rules for brute-force and persistence.'",
      "Quantify: agents enrolled, rules written, simulations run, MTTD you observed.",
      "Link the portfolio; be ready to demo or deep-dive in interviews.",
    ],
    lab: "Write 2 resume bullets for the lab and add them to your resume draft.",
    check: "What will you say when asked 'tell me about your home lab'?",
  },
  // Week 10 — IR & detection tools
  w10t1: {
    points: [
      "IR lifecycle (NIST): Preparation → Detection & Analysis → Containment, Eradication & Recovery → Lessons Learned.",
      "Containment before eradication: isolate the host/account first so damage stops spreading.",
      "L1 role: detect, triage, preserve evidence, escalate fast — speed beats perfection early.",
    ],
    lab: "Write a one-page IR playbook for ransomware: first hour, step by step.",
    check: "Why isolate a host from the network instead of powering it off immediately?",
  },
  w10t2: {
    points: [
      "EDR records process, file, registry, and network telemetry on endpoints; XDR extends across email/cloud/identity.",
      "L1 actions: isolate host, kill process, quarantine file, collect triage package — often one click.",
      "EDR vs antivirus: AV blocks known bad; EDR shows behaviour and lets you hunt across all endpoints.",
    ],
    lab: "Compare 3 EDRs (CrowdStrike, Defender for Endpoint, SentinelOne) on features a SOC L1 uses daily.",
    check: "An EDR alert shows a document spawning a script that beacons out. Your actions in order?",
  },
  w10t3: {
    points: [
      "IDS detects and alerts; IPS sits inline and blocks. Signature-based = known patterns; anomaly-based = deviation from baseline.",
      "Suricata/Snort rules: alert tcp any any -> $HOME_NET 445 (msg:\"SMB scan\"; sid:1000001;) — read them fluently.",
      "Encrypted traffic limits payload inspection; metadata and TLS fingerprints still help.",
    ],
    lab: "Read 5 public Suricata rules and explain in plain words what each catches.",
    check: "When would you run IDS instead of IPS, despite IPS blocking more?",
  },
  w10t4: {
    points: [
      "IOCs: hashes, IPs, domains, URLs, email senders. Pyramid of Pain: hashes are easy for attackers to change; TTPs are hardest.",
      "Feeds enrich alerts: known-bad IP + internal host contacting it = severity jumps.",
      "Intel must be timely and relevant — stale IOCs create false positives.",
    ],
    lab: "Take one IOC from a public feed and write how you'd hunt it across firewall, proxy, DNS, and EDR logs.",
    check: "Why is blocking a hash weaker than detecting the technique behind it?",
  },
  w10t5: {
    points: [
      "Case write-up structure: summary, timeline, evidence, MITRE mapping, impact, actions, lessons.",
      "Two polished cases (phishing + brute force) become portfolio and interview material.",
      "Include queries you ran (SPL/KQL) — proof of hands-on skill.",
    ],
    lab: "Write case #1 today from your Week 8 phishing drill.",
    check: "What separates a case write-up from a ticket note?",
  },
  w10t6: {
    points: [
      "LetsDefend simulates a real SOC: alert queue, log sources, investigation tools, verdict submission.",
      "Practise speed with accuracy: triage, gather evidence, decide true/false positive, document.",
      "Track your verdict accuracy; review every miss like an exam answer.",
    ],
    lab: "Complete 3 LetsDefend alerts today, timed, with written justifications.",
    check: "Which alert type took longest, and what knowledge gap caused it?",
  },
  w10t7: {
    points: [
      "Drill: read a scenario, name tactic + technique + one detection idea, in under a minute.",
      "Focus on high-frequency techniques: phishing, valid accounts, PowerShell, LSASS dumping, ransomware encryption.",
      "ATT&CK Navigator visualises coverage — screenshot yours for the portfolio.",
    ],
    lab: "Map both your case write-ups to ATT&CK and build a Navigator layer.",
    check: "Name 5 techniques you can detect in your Wazuh lab today.",
  },
  // Week 11 — Security+ intensive
  w11t1: {
    points: [
      "Security+ domains: General Security Concepts, Threats/Vulnerabilities/Mitigations, Security Architecture, Security Operations, Program Management.",
      "Your 10 weeks map onto most domains — the exam adds governance, risk, and compliance vocabulary.",
      "Download the official objectives PDF and tick off what you already know.",
    ],
    lab: "Go through the objectives line by line; mark known / shaky / unknown.",
    check: "Which domain is your weakest, and what is the plan for it?",
  },
  w11t2: {
    points: [
      "Take a full practice test cold; the score matters less than the gap list it produces.",
      "Rank gaps by exam weight × weakness; study only gaps, not everything again.",
      "Convert every wrong answer into a revision note in your own words.",
    ],
    lab: "Sit practice test 0, build the ranked weak-area list.",
    check: "What are your top 3 weak areas by marks at stake?",
  },
  w11t3: {
    points: [
      "Timed, no pauses, flag-and-move on hard questions — exam technique is a skill.",
      "Review every wrong AND every guessed-right answer; both hide gaps.",
      "Target: consistently 80%+ on practice before booking the real exam.",
    ],
    lab: "Practice test 1 under exam conditions + full review session.",
    check: "Which question types cost you most time?",
  },
  w11t4: {
    points: [
      "Trend over single scores: rising line = ready; flat line = change study method, not just volume.",
      "Rotate question banks so you learn concepts, not memorised answers.",
      "Revisit Week 1–10 notes for any topic the tests keep exposing.",
    ],
    lab: "Practice test 2 + compare domain scores with test 1.",
    check: "Are you improving in your weakest domain? Evidence?",
  },
  w11t5: {
    points: [
      "PBQs (performance-based questions) come first in the exam — flag them, do MCQs, return with remaining time.",
      "Common PBQs: read logs and identify attack, configure firewall rules, match controls, order IR steps.",
      "Your SOC lab experience is direct PBQ preparation — log reading is your edge.",
    ],
    lab: "Do 5 PBQ-style exercises: log analysis, firewall rule set, control matching.",
    check: "A PBQ shows 4625s then a 4624 — what is it testing, and what is the answer pattern?",
  },
  w11t6: {
    points: [
      "AWS: IAM users/roles/policies, CloudTrail logs API activity, GuardDuty threat detection, S3 bucket exposure.",
      "Azure/Entra ID: conditional access, MFA, Defender suite, sign-in risk policies.",
      "Scripting: Python for log parsing (open, regex, counters), PowerShell for Windows admin, regex for extraction.",
    ],
    lab: "Write a Python script that parses a log file and counts events by IP using regex.",
    check: "CloudTrail vs VPC Flow Logs — what does each prove in an investigation?",
  },
  w11t7: {
    points: [
      "Flashcards from your revision notes; teach weak topics aloud (Feynman technique).",
      "Light day before the exam: no new material, sleep properly.",
      "Book the exam when practice scores are consistently 80%+ — a date creates focus.",
    ],
    lab: "Final pass: 50 flashcards, weak-topic teach-backs, exam logistics check.",
    check: "Explain your 3 weakest topics out loud without notes.",
  },
  // Week 12 — Resume, applications & interviews
  w12t1: {
    points: [
      "Lead with SOC-relevant proof: Wazuh lab, SIEM queries, triage practice, Security+ (or in progress), IT-support base.",
      "Bullets = action + tool + outcome: 'Detected simulated brute-force in Wazuh within 2 minutes using custom rule.'",
      "Skills section mirrors job ads: Splunk SPL, Sentinel KQL, MITRE ATT&CK, Wireshark, Windows/Linux logs, AD.",
    ],
    lab: "Rewrite the resume top-to-bottom for SOC L1; get one peer/mentor review.",
    check: "Does your resume prove hands-on skill in the first 10 seconds of reading?",
  },
  w12t2: {
    points: [
      "Portfolio = lab README, 2 case write-ups, detection rules, dashboard screenshots — GitHub is enough.",
      "Each project: problem, build, detections, lessons. Recruiters skim; make headings do the work.",
      "Link it on resume and LinkedIn; keep it updated as you learn.",
    ],
    lab: "Publish the portfolio and link it everywhere.",
    check: "If an interviewer opens your portfolio, what do they see first?",
  },
  w12t3: {
    points: [
      "Rapid-fire core: ports, Event IDs, logon types, triage steps, phishing checks, SPL/KQL basics, MITRE tactics.",
      "Answer structure: definition → example → SOC relevance. 30–60 seconds each.",
      "Drill daily with flashcards until answers are automatic.",
    ],
    lab: "50 rapid-fire questions, timed, out loud. Log every miss.",
    check: "4625 spike from one IP — walk me through it. (Say it out loud now.)",
  },
  w12t4: {
    points: [
      "Record a mock interview (friend, mentor, or Muse); watch it back for filler, gaps, and rambling.",
      "Fix the two weakest answers; re-record just those.",
      "Prepare your stories: home lab, a case write-up, why SOC, why this company.",
    ],
    lab: "Run mock interview 1 and write the fix list.",
    check: "What is your 60-second 'tell me about yourself' for a SOC role?",
  },
  w12t5: {
    points: [
      "Apply daily: SOC L1, security analyst, IT security associate — Bengaluru + remote; tailor keywords per posting.",
      "Track applications: company, date, status, follow-up date. Volume + tailoring beats spray-and-pray.",
      "Referrals and LinkedIn outreach to SOC team members multiply response rates.",
    ],
    lab: "Apply to 5 roles today with tailored resumes; log them in a tracker.",
    check: "Which 5 companies did you apply to this week, and what is the follow-up plan?",
  },
  w12t6: {
    points: [
      "Scenario format: 'You see X — what do you do?' Answer: validate → scope → severity → contain/escalate → document.",
      "Scenarios to rehearse: brute-force success, phishing click, ransomware note, impossible travel, beaconing host.",
      "Think aloud in interviews — they grade your process, not just the final answer.",
    ],
    lab: "Rehearse 5 scenarios out loud, 3 minutes each, using the triage structure.",
    check: "A user reports their files are renamed with a ransom note. First 10 minutes?",
  },
  w12t7: {
    points: [
      "Applications take weeks — keep the daily lab habit so skills stay sharp for interviews.",
      "Weekly rhythm: 3 lab sessions, 2 application blocks, 1 mock/drill, 1 review.",
      "Every rejection is data: ask what skill was missing, add it to the plan.",
    ],
    lab: "Set next week's schedule now, before motivation dips.",
    check: "What does your study week look like while applications run?",
  },  // Week 13 — Advanced: hunting, detection engineering, malware
  w13t1: {
    points: [
      "Hunting is hypothesis-driven: 'Attackers who phished us may have added mailbox forwarding rules' beats 'look at logs randomly'.",
      "Core techniques: stack counting (rarest values first), baselining (what is normal for this host/user/hour), and known-bad matching (IOCs/TTPs).",
      "Every hunt ends one of three ways: incident found, new detection written, or hypothesis disproven with evidence — all three are wins.",
      "Document data sources and gaps: a hunt that found nothing because logging was missing is a finding about visibility, not safety.",
    ],
    lab: "Run one hunt in Splunk/Wazuh/Sentinel practice data: rare process names, first-seen external destinations, or logons outside business hours. Write the hypothesis first, then the query, then the verdict.",
    check: "Your hunt found zero hits. What must you check before concluding 'we are clean'?",
  },
  w13t2: {
    points: [
      "Lifecycle: pick a technique (ATT&CK) → check telemetry exists → write logic → test with simulated/atomic activity → tune false positives → document runbook → review on a schedule.",
      "A detection without a runbook is just noise with good intentions: severity, triage steps, escalation criteria, and known benign causes ship with the rule.",
      "Measure: true/false positive rate, time-to-detect in simulation, and coverage per tactic — not just 'number of rules'.",
      "Prefer behaviour over indicators: 'Office spawns script interpreter that connects out' survives hash/domain changes; a hash blocklist does not.",
    ],
    lab: "Take one alert you have seen in LetsDefend/Wazuh and write its full detection package: logic, data source, severity, 5 triage steps, 3 false-positive causes, tuning idea.",
    check: "A rule has 98% false positives but catches a critical technique. Keep, tune, or retire — and how do you decide?",
  },
  w13t3: {
    points: [
      "Sigma is YAML for logs — what YARA is for files and Snort is for packets. Write once, convert to SPL/KQL/Elastic with sigma-cli/pySigma.",
      "Anatomy: title/id/status, logsource (product/category), detection (named selections + condition), falsepositives, level, tags (attack.t1059.001).",
      "Modifiers do the heavy lifting: contains, endswith, re, base64offset; filters exclude known-good (condition: selection and not filter).",
      "Reading SigmaHQ rules is a masterclass: 3,000+ peer-reviewed rules showing what real detections look like per log source.",
    ],
    lab: "Write a Sigma rule for 'PowerShell with -EncodedCommand', convert it for Splunk or Sentinel, and test it against your lab logs. Then read 3 SigmaHQ rules for the same technique and compare.",
    check: "Why write Sigma instead of only SPL if your SOC uses Splunk today?",
  },
  w13t4: {
    points: [
      "YARA matches patterns in files/memory: text strings, hex byte sequences with wildcards/jumps, regex, plus a boolean condition.",
      "SOC uses: sweep endpoints for a known malware family, find dropped payloads during IR, retro-hunt after new intel arrives.",
      "Good rules use several specific strings (unique URLs, mutex names, code bytes) plus filesize/PE checks — one common string = false-positive flood.",
      "PE module conditions (imports, sections, imphash) separate 'a document mentioning mimikatz' from 'an executable importing credential-dumping APIs'.",
    ],
    lab: "Write a YARA rule that matches the EICAR test file (and only it), scan a folder of mixed files, then tighten the rule until clean files stop matching.",
    check: "Your YARA rule matches 4,000 files across the fleet. What went wrong and how do you fix the rule?",
  },
  w13t5: {
    points: [
      "Static analysis (no execution): hashes, strings, imports, PE sections, signer, entropy (packed/encrypted payloads run hot), VirusTotal behaviour.",
      "Dynamic analysis (sandbox/VM): process tree, files dropped, registry/persistence, DNS/HTTP C2 — in an isolated VM with snapshots, never on your daily machine.",
      "SOC goal is triage, not reverse engineering: family, capability, IOCs, and 'what else to hunt' in 30–60 minutes.",
      "Safety rules: isolated network, no shared folders/clipboard, snapshot before, treat every sample as live, hash before and after.",
    ],
    lab: "In a disposable VM, statically analyse a benign-but-unknown executable: hash, strings, imports, signer. Write a 10-line triage report with a verdict and 3 IOCs you would hunt.",
    check: "A sample has high entropy, no imports, and a random name. What does that suggest, and what is your next step?",
  },
  w13t6: {
    points: [
      "Tactics = why (Credential Access), techniques = how (T1003 OS Credential Dumping), sub-techniques = specific how (.001 LSASS), procedures = exact actor/tool steps.",
      "Map detections and incidents at sub-technique level; 'we detect Credential Access' is meaningless, 'we detect LSASS access via Sysmon 10' is coverage.",
      "Navigator layers visualise coverage, threat-actor techniques, and gaps; overlay actor layer vs detection layer to prioritise what to build next.",
      "ATT&CK also lists data sources and mitigations per technique — use them as your telemetry shopping list.",
    ],
    lab: "Build a Navigator layer of everything your Wazuh lab + SIEM rules detect today. Screenshot it for your portfolio and list your top 5 gaps.",
    check: "Management asks 'are we covered for ransomware?' Answer using ATT&CK properly.",
  },
  w13t7: {
    points: [
      "Capstone: choose one technique end-to-end — research, hunt, detect, test, document, present.",
      "Deliverables: hunt report, Sigma rule (converted + tested), ATT&CK mapping, portfolio write-up with screenshots.",
      "This single artefact answers interview questions on hunting, detection engineering, SIEM, and MITRE at once.",
    ],
    lab: "Ship it: one technique, one hunt, one tested Sigma rule, one write-up. Add it to your portfolio and resume bullets.",
    check: "Walk me through a detection you built — from idea to tested rule. (Practise out loud, 3 minutes.)",
  },
  // Week 14 — Advanced: DFIR, AD attacks, EDR, cloud IR
  w14t1: {
    points: [
      "Order of volatility: CPU/cache → RAM → network connections → running processes → disk → logs/backups. Collect most-volatile first.",
      "Triage collection: memory image, process list with command lines, network connections, autoruns/persistence, recent files, event logs — Velociraptor/KAPE-style, one pass.",
      "Timeline building merges file system, registry, event logs, browser, and network into one story; gaps in the timeline are themselves evidence.",
      "Chain of custody: hash everything, note who/when/how, work on copies — even internal IR may end up in court or insurance claims.",
    ],
    lab: "Build a triage checklist for a suspected compromised Windows host and run it on your lab VM. Time yourself; target under 30 minutes.",
    check: "A manager wants the infected laptop wiped and reimaged immediately. What do you do first, and how do you explain it?",
  },
  w14t2: {
    points: [
      "Kerberoasting: any domain user can request service tickets (4769) for SPN accounts; tickets encrypted with the service account's password hash are cracked offline.",
      "Detection: 4769 volume spikes, RC4 encryption type (0x17) where AES is normal, one user requesting many SPNs, honey-SPN accounts that should never be touched.",
      "AS-REP roasting targets accounts with Kerberos pre-auth disabled (4768, no pre-auth) — same offline-cracking idea.",
      "Defence: long random gMSA passwords, AES-only, remove stale SPNs, alert on honey accounts.",
    ],
    lab: "In your lab or on paper with sample logs: write the SPL/KQL for 'one user, many 4769s, RC4' and list the fields you would pivot on.",
    check: "Why does Kerberoasting not need any admin rights, and why is it so hard to see without 4769 logging?",
  },
  w14t3: {
    points: [
      "Pass-the-Hash: stolen NTLM hash used directly — look for 4624 Type 3 with NTLM, unusual source→destination pairs, admin shares (C$/ADMIN$) access.",
      "DCSync: attacker with replication rights pulls password hashes from a DC — Event 4662 with DS-Replication-Get-Changes GUIDs from a non-DC account is the tell.",
      "Golden Ticket: forged TGT using stolen krbtgt hash — tickets with abnormal lifetimes, accounts that do not exist, encryption anomalies; fix is resetting krbtgt twice.",
      "Silver Ticket forges a service ticket instead — narrower, quieter, same root cause: stolen keys and over-privileged accounts.",
    ],
    lab: "Write detection logic (fields + thresholds) for DCSync and Pass-the-Hash, and a response checklist for each. Add both to your portfolio.",
    check: "You confirm DCSync from a workstation. What is compromised, what do you reset, and in what order?",
  },
  w14t4: {
    points: [
      "EDR investigation order: process tree (parent/child, command line, signer, hash) → network (destinations, beaconing) → files/registry (persistence) → other hosts (fleet hunt).",
      "Key verdict questions: how did it start, what did it touch, is it still running, where else is it, what persistence survives a reboot?",
      "Response actions: isolate host, kill process tree, quarantine file, collect triage/memory, block hash/domain fleet-wide — then eradicate persistence.",
      "LOLBins (rundll32, regsvr32, mshta, certutil, bitsadmin) are legitimate binaries doing malicious work — command line and parent decide the verdict.",
    ],
    lab: "Take one LetsDefend/EDR-style alert and write the full investigation: tree, network, persistence, scope, actions — as if handing to L2.",
    check: "EDR shows certutil downloading a file from a paste site, spawned by Word. Verdict, MITRE mapping, first 4 actions?",
  },
  w14t5: {
    points: [
      "AWS evidence: CloudTrail (API who/what/where), VPC Flow Logs (network), GuardDuty (threat findings), S3 access logs, IAM credential reports.",
      "Classic incidents: leaked access keys in GitHub (crypto-mining, data theft), public S3 buckets, console login from new geography without MFA, IAM privilege escalation (CreatePolicyVersion, AttachUserPolicy).",
      "Containment: disable (not delete) keys, revoke sessions, snapshot before changes, scope by CloudTrail across regions — attackers love unused regions.",
      "CloudTrail Lake / Athena queries replace SPL/KQL here; same analyst brain, new syntax.",
    ],
    lab: "Write an AWS leaked-key playbook: detection signals, first 5 CloudTrail queries, containment steps, eradication, and how you prove scope.",
    check: "GuardDuty reports credential exfiltration from an EC2 instance. Your first hour, step by step?",
  },
  w14t6: {
    points: [
      "Entra ID evidence: SigninLogs (risk, location, device, auth method), AuditLogs (role/rule changes), Defender XDR incident graph across identity/email/endpoint.",
      "Token theft (AiTM phishing) bypasses MFA: session replay from new IP/device, impossible travel, then mailbox rules and SharePoint downloads.",
      "Mailbox rules are the BEC fingerprint: auto-forward/delete rules created right after a suspicious sign-in (AuditLogs + mailbox audit).",
      "Containment: revoke refresh tokens/sessions, reset password, re-register MFA, remove rules, conditional-access review.",
    ],
    lab: "Write KQL for: risky sign-ins, new inbox rules, and role assignments in 24h. Chain them into one investigation narrative.",
    check: "MFA was satisfied yet the account was taken over. Explain how, and what telemetry proves it.",
  },
  w14t7: {
    points: [
      "Capstone case: phishing delivery → execution → persistence → credential access → lateral movement/AD attack → containment & eradication.",
      "Report like a real IR: executive summary, timeline, evidence per stage, ATT&CK map, impact, actions, lessons, detection improvements shipped.",
      "This becomes your flagship portfolio piece and your answer to 'tell me about an incident you handled'.",
    ],
    lab: "Write the full capstone report from your lab simulations and case write-ups. Publish it (sanitised) in your portfolio.",
    check: "Present your capstone in 5 minutes: what happened, how you found it, what you did, what changed after.",
  },
};

/** Worked examples / commands for lessons where they matter most. */
export const EXAMPLES: Record<string, string> = {
  w1t1: "OSI → TCP/IP:  L7 Application, L6 Presentation, L5 Session → Application · L4 Transport → Transport · L3 Network → Internet · L2 Data Link, L1 Physical → Link.\nExample: opening a website = HTTP (L7) inside TCP (L4) inside IP (L3) inside Ethernet/Wi-Fi frames (L2).",
  w1t2: "192.168.1.0/26 → mask 255.255.255.192, block size 64.\nSubnets: .0–.63, .64–.127, .128–.191, .192–.255. Each: 62 usable hosts (first = network, last = broadcast).",
  w1t3: "Handshake: Client → SYN (seq=x) → Server → SYN-ACK (seq=y, ack=x+1) → Client → ACK (ack=y+1). Data flows. Close: FIN → ACK → FIN → ACK.",
  w1t4: "22 SSH · 25 SMTP · 53 DNS · 80 HTTP · 88 Kerberos · 389 LDAP · 443 HTTPS · 445 SMB · 636 LDAPS · 3389 RDP · 5985 WinRM · 8080 HTTP-alt",
  w1t5: "dig example.com A      → IP address\ndig example.com MX     → mail servers\ndig example.com TXT    → SPF/verification text\nnslookup example.com   → quick lookup (Windows/Linux)",
  w1t6: "Windows: ipconfig /all · arp -a · ipconfig /release, /renew\nLinux: ip a · ip route · ip neigh",
  w1t7: "GET /index.html HTTP/1.1\nHost: example.com\n→ HTTP/1.1 200 OK   (404 = not found, 500 = server error, 301 = redirect)",
  w1t8: "Wireshark filters:  dns · http.request · tcp.port == 443 · ip.addr == 192.168.1.10 · tcp.flags.syn == 1 && tcp.flags.ack == 0  (SYNs = possible scans)",
  w2t3: "Nmap basics (your own lab only):  nmap -sS 192.168.1.10  (SYN scan) · nmap -sV  (service versions) · nmap -O  (OS guess)",
  w2t6: "/24=254 hosts · /25=126 · /26=62 · /27=30 · /28=14 · /29=6 · /30=2. Block size = 256 − last mask octet.",
  w3t1: "ls -la · cd /var/log · cat auth.log | grep -i failed · find /var -name '*.log' · tail -f /var/log/syslog",
  w3t2: "chmod 755 script.sh  (rwxr-xr-x) · chmod 600 key.pem  (rw-------) · chown learner:learner file · ls -l shows permissions",
  w3t3: "ps aux | grep ssh · top · systemctl status ssh · crontab -l · ls -la /proc/<pid>/exe",
  w3t4: "grep 'Failed password' /var/log/auth.log · journalctl -u ssh --since today · last · lastb  (failed logins)",
  w3t5: "grep 'Failed password' /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -nr | head",
  w3t6: "ssh-keygen -t ed25519 · ssh-copy-id user@host · sshd_config: PasswordAuthentication no, PermitRootLogin no",
  w3t7: "#!/bin/bash\nfor f in /var/log/*.log; do echo \"$f: $(wc -l < $f) lines\"; done",
  w4t2: "4624 logon OK · 4625 logon failed · 4634 logoff · 4672 admin logon · 4688 process created · 4720 user created · 4732 added to group · 1102 log cleared",
  w4t3: "Logon types: 2 = console/keyboard · 3 = network (SMB) · 5 = service · 7 = unlock · 10 = RDP",
  w4t4: "Sysmon: 1 = process create · 3 = network connection · 7 = image loaded · 8 = remote thread · 10 = process access (LSASS!) · 11 = file create · 12/13 = registry",
  w4t7: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625} -MaxEvents 50\n[System.Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('<encoded>'))  # decode -enc",
  w5t5: "Windows: certutil -hashfile file.exe SHA256\nLinux: sha256sum file.exe",
  w6t2: "T1566 Phishing (Initial Access) · T1078 Valid Accounts · T1059.001 PowerShell (Execution) · T1003.001 LSASS Dumping (Credential Access) · T1486 Ransomware Encryption (Impact)",
  w7t2: "index=wineventlog EventCode=4625 | stats count by src_ip, user | sort -count\nindex=proxy | timechart span=1h count by action",
  w7t6: "index=wineventlog (EventCode=4625 OR EventCode=4624) user=* src_ip=*\n| stats count(eval(EventCode=4625)) AS failures, count(eval(EventCode=4624)) AS successes BY src_ip, user",
  w8t2: "SecurityEvent\n| where TimeGenerated > ago(24h)\n| where EventID == 4625\n| summarize Failures = count() by Account, IpAddress\n| sort by Failures desc",
  w8t3: "SigninLogs\n| where TimeGenerated > ago(1d)\n| summarize Locations = dcount(Location) by UserPrincipalName\n| where Locations > 1   // possible impossible travel — refine with time gaps",
  w9t3: "<rule id=\"100001\" level=\"10\">\n  <if_sid>5716</if_sid>  <!-- SSH auth failure -->\n  <description>Repeated SSH failures — possible brute force</description>\n</rule>",
  w10t3: "alert tcp $EXTERNAL_NET any -> $HOME_NET 445 (msg:\"SMB scan attempt\"; flags:S; threshold:type both, track by_src, count 20, seconds 60; sid:1000002;)",
  w13t1: "Hunt query shape (SPL): index=endpoint process_name=* | stats count by process_name | sort count | head 50   ← rarest first (stack counting)",
  w13t3: "title: PowerShell Encoded Command\nlogsource: {product: windows, category: process_creation}\ndetection:\n  selection:\n    Image|endswith: '\\powershell.exe'\n    CommandLine|contains: ['-enc', '-EncodedCommand']\n  condition: selection\nlevel: high\ntags: [attack.execution, attack.t1059.001]",
  w13t4: "rule EICAR_Test {\n  strings: $eicar = \"X5O!P%@AP[4\\\\PZX54(P^)7CC)7}$EICAR\"\n  condition: $eicar\n}\nRun: yara rule.yar -r /path/to/scan",
  w13t5: "Triage kit: sha256sum · strings sample.exe | head -100 · file sample.exe · VirusTotal hash lookup · sandbox detonation (isolated VM only)",
  w14t2: "Splunk: index=wineventlog EventCode=4769 Ticket_Encryption_Type=0x17 | stats dc(Service_Name) AS spns by Account_Name | where spns > 5   ← possible Kerberoasting",
  w14t3: "DCSync tell: Event 4662 on a DC, ObjectType = domainDNS, Properties contain 1131f6aa-9c07-11d1-f79f-00c04fc2dcd2 (DS-Replication-Get-Changes), subject is NOT a DC computer account.",
  w14t5: "CloudTrail hunt: eventName in (CreateAccessKey, AttachUserPolicy, PutBucketPolicy, ConsoleLogin) grouped by userIdentity.arn + sourceIPAddress — first-seen IP = investigate.",
  w14t6: "SigninLogs | where RiskLevelDuringSignIn in ('high','medium') | project TimeGenerated, UserPrincipalName, IPAddress, Location, RiskDetail\nAuditLogs | where OperationName has 'inbox rule'",
  w11t6: "import re\nfrom collections import Counter\nips = re.findall(r'\\d+\\.\\d+\\.\\d+\\.\\d+', open('auth.log').read())\nprint(Counter(ips).most_common(5))",
};

/** Model answers for each lesson's self-check question. */
export const ANSWERS: Record<string, string> = {
  w1t1: "Layer 2 (Data Link). A capture would show one MAC claiming many IPs; switches/ARP tables show the poisoned mapping.",
  w1t2: "30 usable hosts. 172.20.5.4 is private (172.16.0.0/12 covers 172.16–172.31).",
  w1t3: "DNS queries are small and speed matters; TCP is used for large responses/zone transfers. SYN flood = possible DoS or scanning.",
  w1t4: "Workstations rarely initiate RDP outward — could be lateral movement, data staging, or an attacker using RDP for access/exfiltration.",
  w1t5: "Likely DNS tunneling or DGA malware C2/exfiltration. Isolate, capture queries, check the domain's age/reputation.",
  w1t6: "Possible ARP spoofing / MITM — one device impersonating others. Verify the legitimate owner of that MAC.",
  w1t7: "Man-in-the-middle: the certificate could not be verified, so traffic may be intercepted/decrypted by an attacker.",
  w1t8: "dns && ip.src == <the IP> (add && dns.flags.response == 0 for queries only).",
  w2t1: "Visible: destination domain (SNI/proxy log), IP, timing, bytes, user. Hidden: full URL path, page content, credentials entered.",
  w2t2: "What process/user, destination reputation, and whether it matches backup/update schedules — then isolate if unexplained.",
  w2t3: "Scanners are known assets on a schedule with predictable patterns; attacker scans come from unknown hosts, odd hours, followed by exploitation attempts.",
  w2t4: "Classic C2 beaconing. Isolate host, identify process, block destination, hunt for the same pattern elsewhere.",
  w2t5: "SMB worm-like spread or lateral-movement scanning (e.g. WannaCry-style). Isolate and investigate immediately.",
  w2t6: "Yes. /26 block size is 64, so .64–.127 is one subnet — both .70 and .100 sit inside it.",
  w2t7: "DNS lookup → TCP handshake → TLS handshake → HTTP GET → response → rendering. If you can narrate that with layers/ports, Week 1–2 is solid.",
  w3t1: "> overwrites the file; >> appends. Using > on a log destroys evidence.",
  w3t2: "Anyone running it executes with root's privileges — a planted SUID binary is a privilege-escalation backdoor.",
  w3t3: "Likely web-shell / RCE exploitation of the web app. Isolate, preserve logs, escalate.",
  w3t4: "/var/log/auth.log (or secure), lines with 'sudo:' showing user, TTY, and COMMAND=.",
  w3t5: "grep 'Failed password' /var/log/auth.log | awk '{print $(NF-5)}' | sort | uniq -c | sort -nr (field position varies by format — verify with one line first).",
  w3t6: "It grants passwordless SSH access that survives password resets — attackers add their key to keep access.",
  w3t7: "Add it to crontab: crontab -e, then '0 * * * * /path/script.sh'.",
  w4t1: "Malicious document executing a payload (macro/script). Isolate host, capture the document hash, hunt for the same hash elsewhere.",
  w4t2: "4732 (member added to security-enabled local group) / 4728 (global group, on DCs). Check Security log on the DC.",
  w4t3: "RDP brute force that eventually succeeded. Treat account/host as compromised: reset password, review session activity, check source IP.",
  w4t4: "Event 10 ProcessAccess with GrantedAccess masks like 0x1010 targeting lsass.exe.",
  w4t5: "Domain Admin = keys to the whole domain. Unauthorised addition is often the final step before ransomware deployment.",
  w4t6: "Long/random service passwords resist offline cracking (Kerberoasting); disabling NTLM kills pass-the-hash. Neither stops golden tickets — protect krbtgt and rotate it twice if compromised.",
  w4t7: "Decode the Base64 (UTF-16LE) and look for download cradles (IEX, DownloadString), URLs/IPs, and obfuscation.",
  w5t1: "Availability first (files unusable), then integrity (files altered), and confidentiality if data was also stolen (double extortion).",
  w5t2: "Revoke sessions, reset password, review sign-in logs for the attacker's session, check mailbox rules/forwarding, re-enrol MFA.",
  w5t3: "Stealer = smash-and-grab credential theft; response centres on password/session resets. RAT = persistent control; response needs full host investigation and eradication.",
  w5t4: "Do not pay; verify via a known channel, report as phishing/BEC, hunt for similar emails, block the lookalike domain.",
  w5t5: "Hashes are one-way by design; the site compares hashes at login instead of storing your actual password.",
  w5t6: "Legit services use CA-signed certs; self-signed on external traffic is a strong malware/C2 indicator to alert on.",
  w5t7: "Real risk drops sharply — CVSS is severity, not risk. Context (exposure, exploit availability, asset value) decides priority.",
  w6t1: "If you cannot answer, your notes are too thin — write a 5-line summary after every room.",
  w6t2: "Credential Access, T1003.001 OS Credential Dumping: LSASS Memory.",
  w6t3: "MFA breaks use of stolen passwords at login; it does not stop malware already running or session-token theft.",
  w6t4: "Asset criticality/role, user, change tickets, recent similar alerts, whether behaviour matches admin activity — then escalate with that context.",
  w6t5: "Add context conditions, narrow allowlists (specific scanner IPs), risk-based alerting, or convert to a hunt query instead of an alert.",
  w6t6: "What fired, asset/user, timeline, evidence, scope/impact, and what you already ruled out.",
  w6t7: "Example: 'At 02:14 IST, host WS-104 generated 300× Event 4625 from 203.0.113.9 in 5 minutes, followed by one 4624 success for user a.sharma.'",
  w7t1: "Source = where data came from (file/host); sourcetype = its format (e.g. wineventlog, access_combined) which drives field extraction.",
  w7t2: "index=wineventlog EventCode=4625 earliest=-1h | stats count by user | where count > 20",
  w7t3: "Email gateway logs (delivered) + proxy/DNS logs (clicked/resolved) — EDR confirms anything executed.",
  w7t4: "Any reasonable set with reasoning: alert volume by severity, failed logons, top external destinations, hosts with first-seen processes.",
  w7t5: "The sequence shows success after attack — far fewer false positives and much higher severity than failures alone.",
  w7t6: "Yes — a success means valid credentials in attacker hands. Reset, review activity, hunt the source elsewhere.",
  w7t7: "fields keeps/removes fields from results to speed searches and clean tables: | fields _time, user, src_ip.",
  w8t1: "SecurityEvent table; query with KQL, e.g. SecurityEvent | where EventID == 4625.",
  w8t2: "SecurityEvent | where TimeGenerated > ago(24h) | where EventID == 4625 | summarize count() by Account",
  w8t3: "Few attempts per account stay under lockout thresholds while still testing common passwords across many users.",
  w8t4: "Sender is spoofed or using a lookalike/compromised path — treat as phishing, check Authentication-Results (SPF/DKIM/DMARC).",
  w8t5: "Compromised legitimate account, or attacker-registered domain with its own valid SPF/DKIM/DMARC. Authentication ≠ trustworthiness.",
  w8t6: "Check which engines, first-seen date, file behaviour, signer, and prevalence. New + unsigned + rare = suspicious even at 2/72.",
  w8t7: "Reset password + revoke sessions, check mailbox rules, hunt for downloads/execution on the host, purge the email org-wide and block IOCs.",
  w9t1: "Manager (rules/alerts), indexer (stores/searches data), dashboard (UI). Agents forward events to the manager.",
  w9t2: "Check agent service running, manager IP/port 1514 reachable, enrolment key, and ossec.log on the agent.",
  w9t3: "Decoder extracts fields from raw logs; rule matches those fields and decides severity/alerting.",
  w9t4: "Note the gap and write/tune a rule for it — that loop is real detection engineering.",
  w9t5: "Attackers drop web shells there; FIM alerts on new/modified files immediately, with the responsible process via whodata.",
  w9t6: "If not, simplify: problem → architecture → 3 detections → skills proven.",
  w9t7: "A 60-second story: why you built it, architecture, agents, 2–3 detections you created, what you learned.",
  w10t1: "Powering off destroys volatile evidence (memory, connections, encryption keys). Network isolation stops spread while preserving evidence.",
  w10t2: "Isolate host, kill/quarantine process, collect triage, check for persistence and other hosts with same hash/behaviour, escalate.",
  w10t3: "When blocking false positives would break business traffic, or for visibility on encrypted/internal segments — detect first, tune, then block.",
  w10t4: "Hashes change with one byte; techniques (behaviour) are expensive for attackers to change — detect behaviour.",
  w10t5: "A case is a complete investigation narrative with timeline/evidence/lessons for portfolio and review; a ticket note is an operational update.",
  w10t6: "That gap goes into tomorrow's Learn block — that is the system working.",
  w10t7: "Any five you have actually triggered and seen alert in your lab.",
  w11t1: "The one with most objectives marked unknown — schedule it first this week.",
  w11t2: "Your ranked list from the cold test; if you cannot name them, review the test again.",
  w11t3: "Usually long scenario questions — practise flagging and returning instead of stalling.",
  w11t4: "Compare domain percentages across tests; flat = change method (teach-back, labs, different bank).",
  w11t5: "It tests log analysis/triage: brute-force success → isolate, reset credentials, investigate — in the right order.",
  w11t6: "CloudTrail = API/control-plane activity (who did what in AWS); VPC Flow Logs = network traffic metadata between resources.",
  w11t7: "If you stumble, that topic gets one more focused session before exam day.",
  w12t1: "Skills + lab + certs visible immediately; experience bullets with tools and outcomes.",
  w12t2: "Lab overview with architecture and detection screenshots — proof before prose.",
  w12t3: "Validate (source/user/context) → scope (other hosts/users) → check success → severity → escalate/contain → document.",
  w12t4: "Past (IT support base) → present (SOC lab, SIEM, Security+) → why this role/company. Under 60 seconds.",
  w12t5: "Named companies + dates + follow-ups in your tracker; vague answers mean the system slipped.",
  w12t6: "Isolate host (don't power off), preserve evidence, identify scope/patient zero, escalate to IR, check backups, communicate — in that order.",
  w12t7: "A written weekly schedule balancing labs, applications, drills, and rest.",
  w13t1: "Logging coverage and retention for the period, correct data sources/fields, and whether the query actually matches how the activity would appear. No telemetry = no conclusion.",
  w13t2: "Tune first: add context/allowlist narrowly, raise threshold, or convert to risk-based/hunt. Retire only if the technique is covered another way — document the decision.",
  w13t3: "Portability and community: one rule converts to any SIEM, SigmaHQ gives peer-reviewed starting points, and your detection survives a SIEM migration.",
  w13t4: "Strings too generic (common words/short patterns). Add specific strings, filesize and PE conditions, require multiple strings (e.g. 3 of them), test against known-good files.",
  w13t5: "Likely packed/encrypted payload that unpacks at runtime. Detonate in an isolated sandbox/VM and analyse behaviour; do not run it on a real machine.",
  w13t6: "Break ransomware into techniques (phishing, execution, credential access, lateral movement, T1486 encryption, T1490 inhibit recovery) and state detection/prevention per technique with gaps.",
  w13t7: "Technique chosen and why, telemetry used, hunt findings, rule logic, test evidence, false positives handled, runbook — in that order.",
  w14t1: "Collect volatile evidence and isolate first (memory, connections, logs, image), explain that wiping destroys the ability to scope the incident, then reimage after preservation.",
  w14t2: "Requesting a service ticket is normal Kerberos behaviour for any authenticated user; the abuse is offline cracking. Without 4769 auditing on DCs, the requests are invisible.",
  w14t3: "Assume all domain hashes are stolen. Contain the source, reset exposed privileged accounts, reset krbtgt twice, hunt for persistence, and treat it as full domain compromise.",
  w14t4: "Malicious: T1566/T1204 delivery+execution, T1105 ingress tool transfer via certutil LOLBin. Isolate host, kill tree, quarantine, hunt hash/URL fleet-wide, check persistence and credentials entered.",
  w14t5: "Confirm finding, identify instance/role and credentials, isolate instance (security group), snapshot volumes, query CloudTrail for API activity by those credentials across regions, revoke/rotate, scope data access.",
  w14t6: "Adversary-in-the-middle proxy stole the session token after MFA; replay shows new IP/device/ASN with valid token, impossible travel, then mailbox-rule creation in AuditLogs.",
  w14t7: "Summary first, then timeline with evidence, ATT&CK stages, containment decisions, impact, and the detections you shipped so it is caught earlier next time.",
};
