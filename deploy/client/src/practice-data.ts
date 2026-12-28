/* Practice game data — shared by client UI and server grading. */

export const FLASHCARDS: Record<string, { front: string; back: string; simple: string }[]> = {
  Ports: [
    { front: "Port 22", back: "SSH", simple: "Safe remote login to Linux." },
    { front: "Port 53", back: "DNS", simple: "Phone book: name → IP number." },
    { front: "Port 80", back: "HTTP", simple: "Websites, not locked." },
    { front: "Port 443", back: "HTTPS", simple: "Websites, locked with TLS." },
    { front: "Port 445", back: "SMB", simple: "Windows file sharing. Ransomware loves it." },
    { front: "Port 3389", back: "RDP", simple: "Remote Desktop. Attackers brute-force it." },
    { front: "Port 389 / 636", back: "LDAP / LDAPS", simple: "Active Directory phone book." },
    { front: "Port 25", back: "SMTP", simple: "Sending email." },
    { front: "Port 21", back: "FTP", simple: "Old file transfer, no lock." },
    { front: "Port 3306", back: "MySQL", simple: "Database door." },
  ],
  "Event IDs": [
    { front: "Event 4624", back: "Successful logon", simple: "Someone logged in OK." },
    { front: "Event 4625", back: "Failed logon", simple: "Wrong password. Many = brute-force." },
    { front: "Event 4688", back: "Process created", simple: "A program started. Check its parent." },
    { front: "Event 4672", back: "Special logon", simple: "Admin-power login." },
    { front: "Event 4720", back: "User created", simple: "New account. Who made it? Why?" },
    { front: "Event 4769", back: "Kerberos service ticket", simple: "Many + RC4 = Kerberoasting sign." },
    { front: "Event 1102", back: "Audit log cleared", simple: "Someone deleted evidence. Big red flag." },
    { front: "Logon Type 10", back: "RemoteInteractive (RDP)", simple: "Logged in from far away, full desktop." },
    { front: "Logon Type 3", back: "Network logon", simple: "Came over the network, no desktop." },
    { front: "Logon Type 2", back: "Interactive", simple: "Sat at the PC and logged in." },
  ],
  "Key words": [
    { front: "SIEM", back: "Security Information & Event Management", simple: "One place collects all logs and raises alerts." },
    { front: "IOC", back: "Indicator of Compromise", simple: "A clue: bad IP, bad hash, bad domain." },
    { front: "True Positive", back: "Real attack alert", simple: "Alert is correct. Act now." },
    { front: "False Positive", back: "False alarm", simple: "Alert fired, but activity was normal." },
    { front: "EDR", back: "Endpoint Detection & Response", simple: "Smart guard software on each PC." },
    { front: "C2", back: "Command & Control", simple: "Malware phoning home to the attacker." },
    { front: "MFA", back: "Multi-Factor Authentication", simple: "Password + phone code. Two locks." },
    { front: "Phishing", back: "Fake message trick", simple: "Fake email steals password or drops malware." },
    { front: "Lateral movement", back: "Moving PC to PC", simple: "Attacker jumps to the next computer." },
    { front: "Hash", back: "File fingerprint", simple: "Same file = same hash. Changed file = new hash." },
  ],
};

export const MATCH_PAIRS = [
  { port: "22", service: "SSH" },
  { port: "53", service: "DNS" },
  { port: "443", service: "HTTPS" },
  { port: "445", service: "SMB" },
  { port: "3389", service: "RDP" },
  { port: "25", service: "SMTP" },
];

export const PRACTICE_QUIZ = [
  { q: "Which port is HTTPS (safe websites)?", options: ["80", "443", "22", "53"], answer: 1, why: "443 = HTTPS, locked with TLS. 80 = HTTP, not locked." },
  { q: "Event ID 4625 means…", options: ["Successful login", "Failed login", "PC restarted", "File deleted"], answer: 1, why: "4625 = failed logon. Many 4625s = brute-force attack." },
  { q: "A user gets 50 failed logins, then 1 success, from another country. What do you do?", options: ["Close as false positive", "Ignore, it succeeded", "Escalate — possible account takeover", "Delete the logs"], answer: 2, why: "Failures then success from far away = attacker may be inside. Escalate fast." },
  { q: "DNS does what?", options: ["Locks websites", "Name → IP number (phone book)", "Blocks viruses", "Sends email"], answer: 1, why: "DNS turns example.com into an IP number your PC can connect to." },
  { q: "Which is a phishing red flag?", options: ["Email from your manager's real address", "“Act in 2 hours or account closes!”", "A meeting invite", "A newsletter you subscribed to"], answer: 1, why: "Fear + hurry is the classic trick. Slow down and check the sender." },
  { q: "TCP handshake order is…", options: ["ACK, SYN, SYN-ACK", "SYN, SYN-ACK, ACK", "SYN, ACK, SYN", "Hello, Hello, Bye"], answer: 1, why: "SYN → SYN-ACK → ACK. Say it like a phone call greeting." },
  { q: "RDP (Remote Desktop) uses which port?", options: ["445", "3389", "389", "25"], answer: 1, why: "3389 = RDP. Attackers scan the internet for open 3389." },
  { q: "A SIEM alert fired but the activity was normal admin work. This is…", options: ["True positive", "False positive", "Incident", "Breach"], answer: 1, why: "False positive = false alarm. Note why, suggest tuning, close." },
  { q: "MITRE ATT&CK “Lateral Movement” means…", options: ["Attacker deletes logs", "Attacker moves to another PC", "Attacker sends phishing", "Attacker encrypts files"], answer: 1, why: "Lateral = sideways. PC to PC inside the network." },
  { q: "First step when ransomware is spreading on a PC?", options: ["Pay the ransom", "Restart the PC", "Isolate the PC from the network", "Email the attacker"], answer: 2, why: "Contain first: isolate so it cannot spread. Then escalate." },
];

export const TRIAGE = [
  {
    title: "Alert: 120 failed logins (4625) for user “admin” in 5 minutes, from 185.220.x.x (another country). Then 1 success (4624).",
    log: "4625 ×120  user=admin  src=185.220.14.9\n4624 ×1    user=admin  src=185.220.14.9  Type=3",
    truth: true,
    why: "TRUE POSITIVE. Brute-force that finally worked = attacker is likely inside. Escalate now, disable/reset the account, check what it touched.",
  },
  {
    title: "Alert: Antivirus quarantined “EICAR test file” on a lab PC. The IT team was testing AV today.",
    log: "AV: quarantine  file=eicar.com  host=LAB-PC-04\nnote: scheduled AV test, ticket #4412",
    truth: false,
    why: "FALSE POSITIVE. EICAR is a harmless test file and the test was planned. Close with the ticket number as evidence.",
  },
  {
    title: "Alert: PowerShell ran with “-enc” (encoded command) from a Word document on a finance PC.",
    log: "4688  WINWORD.EXE → powershell.exe -enc aQBmACgA...\nuser=priya.finance  host=FIN-PC-12",
    truth: true,
    why: "TRUE POSITIVE. Word spawning encoded PowerShell is classic malware. Isolate the PC, escalate, hunt for the same hash everywhere.",
  },
  {
    title: "Alert: User “rahul” logged in at 9:02 AM from his office PC, Type 2, first try success. Same as every weekday.",
    log: "4624  user=rahul  host=RAHUL-PC  Type=2  time=09:02",
    truth: false,
    why: "FALSE POSITIVE. Normal person, normal PC, normal time, first-try success. Baseline behaviour — close it.",
  },
  {
    title: "Alert: One PC sent 4,000 DNS queries in 1 hour to names like “a8f3k2.evil-domain.xyz”.",
    log: "DNS ×4000  host=WS-221  qname=*.evil-domain.xyz\navg query length: 48 chars (normal: 12)",
    truth: true,
    why: "TRUE POSITIVE. Long random DNS names = DNS tunnelling / data theft. Isolate, block the domain, escalate.",
  },
  {
    title: "Alert: Backup server copied 200 GB to the backup storage at 2:00 AM, like every night.",
    log: "SMB copy  BACKUP-SRV → NAS-01  200GB  time=02:00\nschedule: nightly backup job",
    truth: false,
    why: "FALSE POSITIVE. Big copy, but it is the known backup job at its known time. Check schedule first — then close.",
  },
  {
    title: "Alert: New user “support2” created (4720) at 3:14 AM by a normal user account, then added to Domain Admins.",
    log: "4720  new user=support2  by=guest.temp  time=03:14\n4732  support2 → Domain Admins",
    truth: true,
    why: "TRUE POSITIVE. Night-time admin creation by a temp account = attacker making a backdoor. Disable it, escalate immediately.",
  },
  {
    title: "Alert: Firewall blocked 3 port scans from the company's own vulnerability scanner (known IP, weekly scan window).",
    log: "FW deny ×3  src=10.0.5.50 (vuln-scanner)  dst=servers\nwindow: Sat 01:00–03:00 weekly scan",
    truth: false,
    why: "FALSE POSITIVE. It is your own scanner, known IP, planned window. Close — and note it so the rule can be tuned.",
  },
];

