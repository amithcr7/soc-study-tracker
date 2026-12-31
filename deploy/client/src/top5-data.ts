/* Top-5 upgrade data (Amith, 2026-12-31): flag tasks, hint ladder,
   SOC Simulator alerts, room headers. Original content only.
   Flag ANSWERS are never in this file — the server stores only SHA-256
   hashes (server/src/top5-secrets.ts) and checks submissions there.
   Evidence below shows the pieces; the learner builds the flag. */

export type FlagCourse = "soc" | "bugbounty" | "presecurity" | "cs101" | "career";

export interface FlagTask {
  id: string;
  course: FlagCourse;
  lessonId: string;
  title: string;
  glyph: string;
  xp: number;
  /** What to do, in simple English. */
  task: string;
  /** Fake evidence lines the learner reads to find the pieces. */
  evidence: string[];
  /** Flag shape with placeholders, never the answer. */
  format: string;
  hint1: string;
}

export const FLAG_TASKS: FlagTask[] = [
  /* ---------------- SOC Analyst ---------------- */
  {
    id: "flag-soc-ports", course: "soc", lessonId: "w1t4", glyph: "🚪", xp: 25,
    title: "Find the risky open door",
    task: "Read the fake netstat output. One remote-desktop service is open to the internet. Build the flag from its port and service name.",
    evidence: [
      "TCP  0.0.0.0:22    LISTENING   (SSH, office network only)",
      "TCP  0.0.0.0:443   LISTENING   (HTTPS website)",
      "TCP  0.0.0.0:3389  LISTENING   (RDP remote desktop, internet-facing!)",
      "TCP  127.0.0.1:5432 LISTENING  (database, local only)",
    ],
    format: "CSA{<port>_<service>_open}",
    hint1: "Remote desktop on Windows uses one famous port. Look for the line marked internet-facing.",
  },
  {
    id: "flag-soc-dns", course: "soc", lessonId: "w1t5", glyph: "🕳️", xp: 25,
    title: "Name the DNS trick",
    task: "A laptop sends hundreds of long, random-looking DNS questions with big text answers. Name the attack and the record type it abuses.",
    evidence: [
      "09:01  TXT  aGVsbG8td29ybGQtdGhpcw.evil-example.net",
      "09:01  TXT  c2VjcmV0LWRhdGEtaGVyZQ.evil-example.net",
      "09:02  TXT  bW9yZS1zdG9sZW4tZGF0YQ.evil-example.net",
      "…412 more TXT queries in 10 minutes, all long random subdomains.",
    ],
    format: "CSA{<attack>_<record>}",
    hint1: "Data is hiding inside DNS questions. The attack name has the word for a secret passage.",
  },
  {
    id: "flag-soc-scan", course: "soc", lessonId: "w2t3", glyph: "📡", xp: 25,
    title: "Count the scan",
    task: "One outside IP touched many ports in one minute. Count how the alert describes it and build the flag.",
    evidence: [
      "Firewall alert: src 203.0.113.77 → server-01",
      "Ports touched: 21,22,23,25,53,80,110,135,139,143,443,445,993,995,1723,3306,3389,5900,8080,8443 + 5 more",
      "Time window: 60 seconds. Normal users touch 1–2 ports.",
    ],
    format: "CSA{port_scan_<count>_ports}",
    hint1: "Count the listed ports, then add the '5 more'.",
  },
  {
    id: "flag-soc-event", course: "soc", lessonId: "w4t2", glyph: "🪟", xp: 25,
    title: "Failed logon event",
    task: "Windows logged many failed logons for the admin account. Build the flag from the Event ID and what happened.",
    evidence: [
      "Event ID: 4625  Account: administrator  Logon type: 3 (network)",
      "Event ID: 4625  Account: administrator  Source: 198.51.100.9",
      "Event ID: 4624  Account: priya          Logon type: 2 (console) — normal",
      "Total 4625 events in 5 minutes: 87",
    ],
    format: "CSA{event_<id>_<what>_logon}",
    hint1: "4624 is success. The other ID is failure — one English word for 'did not work'.",
  },
  {
    id: "flag-soc-phish", course: "soc", lessonId: "w5t4", glyph: "🎣", xp: 25,
    title: "Spot the fake sender",
    task: "An email says it is from the bank, but the real sending domain is different. Build the flag from the trick name.",
    evidence: [
      "From shown: \"HDFC Bank\" <alerts@hdfc-secure-login.example>",
      "Reply-To: help@quick-mail.example",
      "Link text: hdfcbank.com   Real link: hdfc-secure-login.example/verify",
      "Subject: URGENT account blocked in 2 hours!!!",
    ],
    format: "CSA{<trick>_domain}",
    hint1: "The sender name looks real but the domain is fake. The trick word starts with 'spoof'.",
  },
  {
    id: "flag-soc-siem", course: "soc", lessonId: "w7t6", glyph: "🔎", xp: 30,
    title: "Brute-force source",
    task: "The SIEM table shows failed logons by source IP. Find the attacker IP and build the flag from its last part.",
    evidence: [
      "src_ip            failed_count",
      "10.0.0.15         3",
      "185.220.14.9      412",
      "10.0.0.22         1",
      "Success after failures from 185.220.14.9: YES, 09:14",
    ],
    format: "CSA{brute_force_<last-octet>}",
    hint1: "One IP has hundreds of failures and then a success. Take only the last number of that IP.",
  },
  /* ---------------- Bug Bounty ---------------- */
  {
    id: "flag-bb-scope", course: "bugbounty", lessonId: "bb-w1t2", glyph: "🧭", xp: 25,
    title: "Scope check flag",
    task: "Program scope lists only app.example.com. A teammate wants to test admin.example.com. Build the flag from the correct decision.",
    evidence: [
      "In scope: app.example.com",
      "Out of scope: everything else, including subdomains not listed",
      "Teammate: \"admin looks juicy, same company, let us test it.\"",
    ],
    format: "CSA{<decision>_of_scope}",
    hint1: "Not listed means not allowed. The flag starts with the word for 'outside'.",
  },
  {
    id: "flag-bb-http", course: "bugbounty", lessonId: "bb-w1t3", glyph: "✉️", xp: 25,
    title: "Status code flag",
    task: "You open /admin on the practice app and the server refuses. Build the flag from the status code and its meaning.",
    evidence: [
      "GET /admin HTTP/1.1",
      "Host: practice.example",
      "HTTP/1.1 403 Forbidden",
      "Body: You do not have permission to view this page.",
    ],
    format: "CSA{<code>_<meaning>}",
    hint1: "403 has a one-word meaning in the response line itself.",
  },
  {
    id: "flag-bb-idor", course: "bugbounty", lessonId: "bb-w2t3", glyph: "🔁", xp: 30,
    title: "IDOR proof flag",
    task: "With your own two test accounts, account A opens account B's invoice by changing the ID. Build the flag from the bug name and the two IDs.",
    evidence: [
      "Logged in as test A (userId 1001). GET /api/invoices/5001 → 200, owner 1001.",
      "Same session: GET /api/invoices/5002 → 200, owner 1002 (your test B).",
      "Server never checked the owner. Fake practice app only.",
    ],
    format: "CSA{<bug>_<first-id>_<second-id>}",
    hint1: "Changing an ID to see another user's data has a 4-letter name from this course.",
  },
  {
    id: "flag-bb-price", course: "bugbounty", lessonId: "bb-adv-m1", glyph: "🛒", xp: 30,
    title: "Price tamper flag",
    task: "In the fake shop lab, the checkout request carries the price from the browser. Build the flag from what the server must never do.",
    evidence: [
      "POST /api/checkout  {\"itemId\": 55, \"price\": 499, \"qty\": 1}",
      "Changed in Burp (own account, fake lab): {\"itemId\": 55, \"price\": 1, \"qty\": 1}",
      "Server reply: 200 OK, order total ₹1. The server trusted the browser price.",
    ],
    format: "CSA{never_trust_<who>}",
    hint1: "The lesson name: trust boundary. Who sent the fake price?",
  },
  {
    id: "flag-bb-jwt", course: "bugbounty", lessonId: "bb-adv-m3", glyph: "🎫", xp: 30,
    title: "JWT flag",
    task: "A practice token's header says the signature check is off. Build the flag from the dangerous alg value.",
    evidence: [
      "Header decoded: {\"alg\": \"none\", \"typ\": \"JWT\"}",
      "Payload decoded: {\"user\": \"test1\", \"role\": \"admin\"}",
      "Signature part: empty. The practice server accepted it.",
    ],
    format: "CSA{jwt_alg_<value>}",
    hint1: "Read the alg value in the header. It is a short English word.",
  },
  {
    id: "flag-bb-report", course: "bugbounty", lessonId: "bb-w8t1", glyph: "📝", xp: 25,
    title: "Report flag",
    task: "A good report has 4 parts. Build the flag from the part that explains why the bug matters.",
    evidence: [
      "Report parts: Title · Steps to reproduce · Impact · Fix suggestion",
      "Title says what. Steps prove it. One part says who is hurt and how badly.",
      "Fix suggestion helps the company repair it.",
    ],
    format: "CSA{report_<part>}",
    hint1: "The part that answers 'so what?' — triage teams read it first.",
  },
  /* ---------------- Pre Security ---------------- */
  {
    id: "flag-ps-defense", course: "presecurity", lessonId: "ps-m1t1", glyph: "🛡️", xp: 20,
    title: "Defender flag",
    task: "The SOC watches logs all day and night. Build the flag from the three defender steps in order: detect, investigate, and one more.",
    evidence: [
      "Alert fires at 2 AM. Analyst checks logs: real attack.",
      "Analyst isolates the laptop, blocks the bad IP, resets the password.",
      "Steps used: detect → investigate → respond",
    ],
    format: "CSA{detect_investigate_<step3>}",
    hint1: "After finding and checking, the team acts. That action word is in the evidence.",
  },
  {
    id: "flag-ps-linux", course: "presecurity", lessonId: "ps-m3t3", glyph: "🐧", xp: 20,
    title: "chmod flag",
    task: "A script must be runnable by the owner only, nobody else. Build the flag from the chmod number.",
    evidence: [
      "Owner needs read + write + execute = 4 + 2 + 1",
      "Group needs nothing = 0",
      "Others need nothing = 0",
      "Command shape: chmod <number> check_logs.sh",
    ],
    format: "CSA{chmod_<number>}",
    hint1: "Add the owner numbers. Group and others are zero.",
  },
  {
    id: "flag-ps-encoding", course: "presecurity", lessonId: "ps-m4t2", glyph: "🔤", xp: 20,
    title: "Encoding flag",
    task: "Text was changed to another form with no key, and anyone can change it back. Build the flag from the method name.",
    evidence: [
      "Original: hello",
      "Changed: aGVsbG8=",
      "No key was used. Decoding needs no password.",
      "This is encoding, not encryption. The method name has letters + a number.",
    ],
    format: "CSA{<method>_is_not_encryption}",
    hint1: "It ends with 64. The lesson interview question names it.",
  },
  {
    id: "flag-ps-osi", course: "presecurity", lessonId: "ps-m5t3", glyph: "🧅", xp: 20,
    title: "OSI flag",
    task: "IP addresses live on one OSI layer. Build the flag from that layer number and name.",
    evidence: [
      "Layer 2 uses MAC addresses (local delivery).",
      "Routers read IP addresses to forward packets between networks.",
      "TCP/UDP ports live one layer above the IP layer.",
    ],
    format: "CSA{layer<no>_<name>}",
    hint1: "IP is the Network layer. Count: Physical 1, Data Link 2, then…",
  },
  {
    id: "flag-ps-dns", course: "presecurity", lessonId: "ps-m6t1", glyph: "📖", xp: 20,
    title: "DNS record flag",
    task: "A domain's mail servers are listed in one record type. Build the flag from that record type.",
    evidence: [
      "A record → IPv4 address of the website",
      "CNAME → alias to another name",
      "One record type lists mail servers with priority numbers.",
      "TXT → text notes, used for SPF/DKIM checks",
    ],
    format: "CSA{dns_<record>_record}",
    hint1: "Mail eXchange. Two letters.",
  },
  {
    id: "flag-ps-cia", course: "presecurity", lessonId: "ps-m7t1", glyph: "🔺", xp: 20,
    title: "CIA flag",
    task: "A DDoS flood makes a website unreachable for real users. Build the flag from the CIA part that is hurt.",
    evidence: [
      "Confidentiality = secrets stay secret.",
      "Integrity = data stays correct.",
      "One part = the service stays up and usable.",
      "DDoS does not steal or change data. Users just cannot reach the site.",
    ],
    format: "CSA{cia_<part>}",
    hint1: "The A in CIA. The service must be available.",
  },
  /* ---------------- Cyber Security 101 ---------------- */
  {
    id: "flag-cs101-phish", course: "cs101", lessonId: "cs101-s8t1", glyph: "🎣", xp: 25,
    title: "Phishing flag",
    task: "An email pressures you to act in 10 minutes and the link domain is wrong. Build the flag from the two red flags.",
    evidence: [
      "Subject: Account closes in 10 minutes — verify NOW",
      "Link: secure-verify.example (not the real bank domain)",
      "Attachment: invoice.zip.exe",
    ],
    format: "CSA{<pressure>_<wrong-domain>}",
    hint1: "First word: the feeling the email creates. Second: what is wrong with the link.",
  },
  {
    id: "flag-cs101-capstone", course: "cs101", lessonId: "cs101-s14t3", glyph: "🏁", xp: 40,
    title: "Capstone flag",
    task: "Final case: failed logons, then a success, then a new admin user. Build the flag from the attack story in three words.",
    evidence: [
      "09:00–09:10  412 failed logons (4625) for admin from one outside IP",
      "09:11  Success logon (4624) for admin from the same IP",
      "09:13  New user 'support2' created (4720) and added to Administrators",
    ],
    format: "CSA{<attack>_<result>_<persistence>}",
    hint1: "Guess many passwords → get in → make a new admin account to stay in.",
  },
  {
    id: "flag-adv-siem-capstone", course: "soc", lessonId: "adv-soc-m1t6", glyph: "🖥️", xp: 40,
    title: "Advanced SIEM capstone flag",
    task: "From the capstone sample logs, build the flag from the compromised account and the first host it logged in to.",
    evidence: [
      "03:10 EventID=4624 user=svc_backup src_ip=198.51.100.44 host=WS-214",
      "03:10 EventID=4672 user=svc_backup host=WS-214",
      "03:12 EventID=4720 new user helpdesk2 host=WS-214",
    ],
    format: "CSA{<compromised_account>_<first_host>}",
    hint1: "Account first, then host, joined by an underscore. Host keeps its hyphen, lower-case.",
  },
  {
    id: "flag-adv-detection-capstone", course: "soc", lessonId: "adv-soc-m2t6", glyph: "📏", xp: 40,
    title: "Advanced detection capstone flag",
    task: "One detection, three languages. Build the flag from the three rule languages in the capstone, in lesson order.",
    evidence: [
      "Portable YAML rule format converted for any SIEM",
      "Microsoft Sentinel query language with summarize",
      "Splunk search language with stats",
    ],
    format: "CSA{<portable>_<sentinel>_<splunk>}",
    hint1: "Sigma first, then the Sentinel language, then the Splunk language — lower-case, joined by underscores.",
  },
  {
    id: "flag-adv-hunting-capstone", course: "soc", lessonId: "adv-soc-m3t6", glyph: "🎯", xp: 40,
    title: "Advanced threat hunting capstone flag",
    task: "From the capstone hunt logs, build the flag from the three MITRE technique IDs in timeline order: persistence, lateral movement, command and control. Use the main technique ID only, lower-case.",
    evidence: [
      "Run key persistence on WS-214 (T1547.001)",
      "SMB admin-share movement to FIN-SRV01 (T1021.002)",
      "HTTPS beaconing to a new domain (T1071.001)",
    ],
    format: "CSA{<persistence>_<lateral>_<c2>}",
    hint1: "Three technique IDs, lower-case t plus numbers, joined by underscores. Drop the sub-technique part after the dot.",
  },
  {
    id: "flag-adv-ir-capstone", course: "soc", lessonId: "adv-soc-m4t6", glyph: "🪟", xp: 40,
    title: "Advanced Windows IR capstone flag",
    task: "From the capstone evidence, build the flag from the two compromised hosts in scope order.",
    evidence: [
      "analyst_note scope=WS-118,WS-204 evidence_preserved=yes",
      "Run key persistence on WS-118; helpdesk2 admin on WS-204",
    ],
    format: "CSA{<first_host>_<second_host>}",
    hint1: "Both hosts lower-case with hyphens, joined by underscore.",
  },
  {
    id: "flag-adv-cloud-capstone", course: "soc", lessonId: "adv-soc-m5t6", glyph: "☁️", xp: 40,
    title: "Advanced cloud capstone flag",
    task: "Build the flag from the two cloud identity attack signs in this module: travel that cannot be real, and a stolen session token.",
    evidence: [
      "Sign-in Bengaluru 09:00, sign-in Frankfurt 09:20, same user",
      "Session token replayed from a new device and IP",
    ],
    format: "CSA{<travel_sign>_<token_attack>}",
    hint1: "First part is two words joined by underscore; second part also two words.",
  },
  {
    id: "flag-adv-phishing-capstone", course: "soc", lessonId: "adv-soc-m6t6", glyph: "🎣", xp: 40,
    title: "Advanced phishing capstone flag",
    task: "Build the flag from the three email authentication checks in lesson order.",
    evidence: [
      "SPF checks the sending server",
      "DKIM checks the message signature",
      "DMARC sets the policy when checks fail",
    ],
    format: "CSA{<sender_ip_check>_<signature_check>_<policy_check>}",
    hint1: "Three short abbreviations, lower-case, joined by underscores.",
  },
  {
    id: "flag-adv-recon-capstone", course: "bugbounty", lessonId: "adv-bb-m1t6", glyph: "🔭", xp: 40,
    title: "Advanced recon capstone flag",
    task: "Build the flag from the golden recon rule: only targets the program allows.",
    evidence: [
      "Program scope lists app.example.test only",
      "admin.example.test is explicitly out of scope",
      "Golden rule: test only systems you have permission to test",
    ],
    format: "CSA{<allowed>_<boundary>_<only>}",
    hint1: "Three words: in, scope, only.",
  },
  {
    id: "flag-adv-idor-capstone", course: "bugbounty", lessonId: "adv-bb-m2t6", glyph: "🔑", xp: 40,
    title: "Advanced IDOR capstone flag",
    task: "Build the flag from the IDOR method and bug name: how many test accounts, then the bug.",
    evidence: [
      "Account A owns invoice 5001, account B owns invoice 5002",
      "Account A session reads invoice 5002: broken object-level authorization",
    ],
    format: "CSA{<accounts>_<bug>}",
    hint1: "Number word first: two. Then idor.",
  },
  {
    id: "flag-adv-injection-capstone", course: "bugbounty", lessonId: "adv-bb-m3t6", glyph: "💉", xp: 40,
    title: "Advanced injection capstone flag",
    task: "Build the flag from the two fixes: SQL fix, joining word, XSS fix.",
    evidence: [
      "SQL injection fix: parameterised queries",
      "XSS fix: output encoding",
    ],
    format: "CSA{<sql_fix>_and_<xss_fix>}",
    hint1: "SQL fix is parameterise; XSS fix is encode.",
  },
  {
    id: "flag-adv-api-capstone", course: "bugbounty", lessonId: "adv-bb-m4t6", glyph: "🌐", xp: 40,
    title: "Advanced SSRF/API capstone flag",
    task: "Build the flag from the two SSRF defences in lesson order.",
    evidence: [
      "Server fetches only allowlisted hosts",
      "Outbound traffic blocked by egress control",
    ],
    format: "CSA{<allowed_list>_<outbound_control>}",
    hint1: "First word allowlist; second part egress control.",
  },
  {
    id: "flag-adv-logic-capstone", course: "bugbounty", lessonId: "adv-bb-m5t6", glyph: "🧮", xp: 40,
    title: "Advanced business logic capstone flag",
    task: "Build the flag from where state checks must live, and what they check.",
    evidence: [
      "Browser sends price=1; server must recalculate",
      "Workflow step skipped; server must verify state",
    ],
    format: "CSA{<where>_<what>_checks}",
    hint1: "Server-side first (two words), then state.",
  },
  {
    id: "flag-adv-report-capstone", course: "bugbounty", lessonId: "adv-bb-m6t6", glyph: "📝", xp: 40,
    title: "Advanced report writing capstone flag",
    task: "Build the flag from the two things a triager needs most: clear steps, business impact.",
    evidence: [
      "Steps to reproduce with two test accounts",
      "Impact written in business words, not only technical words",
    ],
    format: "CSA{<steps>_<impact>}",
    hint1: "First part clear_steps; second part business_impact.",
  },
  {
    id: "flag-ps-file-login", course: "presecurity", lessonId: "ps-m1t3", glyph: "🎣", xp: 25,
    title: "Flag lab: suspicious login",
    task: "Sample log: find the IP that failed many times, then succeeded. Build the flag from that IP.",
    evidence: [
      "02:01-02:09 login failed user=priya src=203.0.113.50 count=48",
      "02:10 login success user=priya src=203.0.113.50",
      "Normal logins: priya from 10.0.4.21 office network",
    ],
    format: "CSA{<attacker_ip>}",
    hint1: "The IP that appears in failures and then the success.",
  },
  {
    id: "flag-ps-file-cloud", course: "presecurity", lessonId: "ps-m2t6", glyph: "☁️", xp: 25,
    title: "Flag lab: cloud inventory",
    task: "Mock cloud console: find the forgotten server and read its label. Build the flag from the label.",
    evidence: [
      "web-01 owner=team-a label=production",
      "db-01 owner=team-a label=production",
      "old-test-07 owner=none label=forgotten_server last_used=2025-01-15",
    ],
    format: "CSA{<label>}",
    hint1: "One server has no owner and an old label.",
  },
  {
    id: "flag-ps-file-hidden", course: "presecurity", lessonId: "ps-m3t6", glyph: "🐧", xp: 25,
    title: "Flag lab: hidden file",
    task: "Simulated Linux terminal: list hidden files and read .secret. Build the flag from its message in snake_case.",
    evidence: [
      "$ ls -a",
      ".  ..  notes.txt  .secret",
      "$ cat .secret",
      "hidden in plain sight",
    ],
    format: "CSA{<message>}",
    hint1: "Hidden files start with a dot: ls -a, then cat .secret.",
  },
  {
    id: "flag-ps-file-decoder", course: "presecurity", lessonId: "ps-m4t6", glyph: "🔤", xp: 25,
    title: "Flag lab: decoder",
    task: "Decode the Base64 text. Build the flag from the decoded words.",
    evidence: [
      "Encoded text: RkxBR3tkZWNvZGVfbWV9",
      "Hint: it decodes to a FLAG{...} shape; use the words inside",
    ],
    format: "CSA{<decoded_words>}",
    hint1: "Base64 is encoding, not encryption — decode RkxBR3tkZWNvZGVfbWV9.",
  },
  {
    id: "flag-ps-file-packet", course: "presecurity", lessonId: "ps-m5t6", glyph: "📦", xp: 25,
    title: "Flag lab: packet hunt",
    task: "Sample capture: a password was sent without encryption. Build the flag from the lesson: never send passwords in plain text.",
    evidence: [
      "GET /login?user=priya&password=Sunrise123 HTTP/1.1 (no encryption)",
      "HTTPS traffic: encrypted, password not readable",
    ],
    format: "CSA{<no>_<plain_text>}",
    hint1: "Look for HTTP (not HTTPS) with a password field.",
  },
  {
    id: "flag-ps-file-source", course: "presecurity", lessonId: "ps-m6t5", glyph: "🌍", xp: 25,
    title: "Flag lab: page source",
    task: "Practice page HTML: find the developer comment. Build the flag from what the comment tells you to do.",
    evidence: [
      "<!-- TODO: remove test login before launch -->",
      "<!-- note: anyone can view_source, never hide secrets here -->",
    ],
    format: "CSA{<action>_<source>}",
    hint1: "Comments look like <!-- ... --> in HTML.",
  },
  {
    id: "flag-ps-file-access", course: "presecurity", lessonId: "ps-m7t5", glyph: "🔑", xp: 25,
    title: "Flag lab: broken access",
    task: "Practice shop: your test account opens another test user's order by changing the order number. Build the flag from the server fix.",
    evidence: [
      "Your order: /orders/5001 (yours)",
      "Changed to /orders/5002 — another test user's order opened",
      "Fix: server checks ownership on every request",
    ],
    format: "CSA{<check>_<what>}",
    hint1: "The server must check who owns the order.",
  },
  {
    id: "flag-cs101-m1", course: "cs101", lessonId: "cs101-s1t3", glyph: "🚩", xp: 25,
    title: "Flag lab: Start Your Journey",
    task: "search a mock company wiki for the retired server\u2019s name. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 search a mock company wiki for the retired server\u2019s name",
      "Lab result label reads: search like a pro.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m2", course: "cs101", lessonId: "cs101-s2t3", glyph: "🚩", xp: 25,
    title: "Flag lab: Linux Fundamentals",
    task: "find a hidden file in a simulated terminal. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find a hidden file in a simulated terminal",
      "Lab result label reads: ls dash a.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m3", course: "cs101", lessonId: "cs101-s3t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Windows and AD",
    task: "find the extra admin account in a mock directory. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find the extra admin account in a mock directory",
      "Lab result label reads: rogue admin.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m4", course: "cs101", lessonId: "cs101-s4t3", glyph: "🚩", xp: 25,
    title: "Flag lab: Command Line",
    task: "filter a text file for one unusual line. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 filter a text file for one unusual line",
      "Lab result label reads: grep it.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m5", course: "cs101", lessonId: "cs101-s5t7", glyph: "🚩", xp: 25,
    title: "Flag lab: Networking",
    task: "find an unencrypted login in a sample capture. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find an unencrypted login in a sample capture",
      "Lab result label reads: plaintext leak.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m6", course: "cs101", lessonId: "cs101-s6t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Cryptography",
    task: "crack a lab-made weak hash with a given wordlist. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 crack a lab-made weak hash with a given wordlist",
      "Lab result label reads: weak password.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m7", course: "cs101", lessonId: "cs101-s7t5", glyph: "🚩", xp: 25,
    title: "Flag lab: Exploitation Basics",
    task: "read the flag on a simulated compromised host. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 read the flag on a simulated compromised host",
      "Lab result label reads: patch your systems.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m8", course: "cs101", lessonId: "cs101-s8t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Web Hacking",
    task: "change a price check that only runs in the browser on a practice shop. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 change a price check that only runs in the browser on a practice shop",
      "Lab result label reads: never trust client.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m9", course: "cs101", lessonId: "cs101-s9t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Offensive Security Tooling",
    task: "find a hidden folder on a practice site. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find a hidden folder on a practice site",
      "Lab result label reads: hidden path.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m10", course: "cs101", lessonId: "cs101-s10t5", glyph: "🚩", xp: 25,
    title: "Flag lab: Defensive Security",
    task: "find the attacker\u2019s account in sample logs. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find the attacker\u2019s account in sample logs",
      "Lab result label reads: follow the logs.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m11", course: "cs101", lessonId: "cs101-s11t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Security Solutions",
    task: "fix a mock firewall rule that exposes remote desktop. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 fix a mock firewall rule that exposes remote desktop",
      "Lab result label reads: deny by default.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m12", course: "cs101", lessonId: "cs101-s12t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Defensive Security Tooling",
    task: "decode a two-layer encoded string. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 decode a two-layer encoded string",
      "Lab result label reads: peel the layers.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m13", course: "cs101", lessonId: "cs101-s13t3", glyph: "🚩", xp: 25,
    title: "Flag lab: Build Your Career",
    task: "spot the phishing email in a mock inbox. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 spot the phishing email in a mock inbox",
      "Lab result label reads: think before click.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-cs101-m14", course: "cs101", lessonId: "cs101-s14t2", glyph: "🚩", xp: 25,
    title: "Flag lab: OWASP Top 10 (2025)",
    task: "open another test user\u2019s invoice in a practice app. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 open another test user\u2019s invoice in a practice app",
      "Lab result label reads: access denied next time.",
      "Use the module lessons: search, list, decode or check ownership as the lab asks.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s1", course: "career", lessonId: "career-jr-pentester-s1t3", glyph: "🚩", xp: 25,
    title: "Flag lab: Start Your Journey",
    task: "Find a clue in a mock company wiki. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find a clue in a mock company wiki",
      "Lab result label reads: good search.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s2", course: "career", lessonId: "career-jr-pentester-s2t5", glyph: "🚩", xp: 25,
    title: "Flag lab: Pentesting Foundations",
    task: "Put kill chain stages in order. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 put kill chain stages in order",
      "Lab result label reads: chain complete.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s3", course: "career", lessonId: "career-jr-pentester-s3t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Network Reconnaissance",
    task: "Read a mock DNS TXT record. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 read a mock DNS TXT record",
      "Lab result label reads: public info.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s4", course: "career", lessonId: "career-jr-pentester-s4t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Nmap",
    task: "Read sample scan output and open the odd service. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 read sample scan output and open the odd service",
      "Lab result label reads: port found.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s5", course: "career", lessonId: "career-jr-pentester-s5t5", glyph: "🚩", xp: 25,
    title: "Flag lab: Web Security Fundamentals",
    task: "Find a forgotten backup file on a practice site. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find a forgotten backup file on a practice site",
      "Lab result label reads: old backup.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s6", course: "career", lessonId: "career-jr-pentester-s6t5", glyph: "🚩", xp: 25,
    title: "Flag lab: Burp Suite",
    task: "Change a role value in a practice request. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 change a role value in a practice request",
      "Lab result label reads: server must check.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s7", course: "career", lessonId: "career-jr-pentester-s7t6", glyph: "🚩", xp: 25,
    title: "Flag lab: Web Vulnerabilities I",
    task: "Open another test applicant\u2019s record. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 open another test applicant\u2019s record",
      "Lab result label reads: idor spotted.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s8", course: "career", lessonId: "career-jr-pentester-s8t6", glyph: "🚩", xp: 25,
    title: "Flag lab: Web Vulnerabilities II",
    task: "Find an unprotected admin endpoint in a mock API. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find an unprotected admin endpoint in a mock API",
      "Lab result label reads: secure every endpoint.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s9", course: "career", lessonId: "career-jr-pentester-s9t8", glyph: "🚩", xp: 25,
    title: "Flag lab: Vulnerability Knowledge",
    task: "Match mock software versions to an advisory. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 match mock software versions to an advisory",
      "Lab result label reads: verify first.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s10", course: "career", lessonId: "career-jr-pentester-s10t3", glyph: "🚩", xp: 25,
    title: "Flag lab: OWASP Top 10 (2025)",
    task: "Find the missing permission check. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find the missing permission check",
      "Lab result label reads: secure by design.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s11", course: "career", lessonId: "career-jr-pentester-s11t5", glyph: "🚩", xp: 25,
    title: "Flag lab: Password Attacks",
    task: "Crack a lab-made weak hash. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 crack a lab-made weak hash",
      "Lab result label reads: longer is stronger.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s12", course: "career", lessonId: "career-jr-pentester-s12t7", glyph: "🚩", xp: 25,
    title: "Flag lab: Metasploit and Exploitation",
    task: "Identify a reverse shell in mock network logs. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 identify a reverse shell in mock network logs",
      "Lab result label reads: caught the shell.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s13", course: "career", lessonId: "career-jr-pentester-s13t7", glyph: "🚩", xp: 25,
    title: "Flag lab: Privilege Escalation",
    task: "Spot the unsafe sudo rule in a mock file. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 spot the unsafe sudo rule in a mock file",
      "Lab result label reads: least privilege.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s14", course: "career", lessonId: "career-jr-pentester-s14t9", glyph: "🚩", xp: 25,
    title: "Flag lab: Active Directory Testing",
    task: "Find an over-privileged user in a mock directory. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find an over-privileged user in a mock directory",
      "Lab result label reads: too many admins.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s15", course: "career", lessonId: "career-jr-pentester-s15t6", glyph: "🚩", xp: 25,
    title: "Flag lab: Specialised Domains",
    task: "Find a public bucket in a mock cloud. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 find a public bucket in a mock cloud",
      "Lab result label reads: private by default.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s16", course: "career", lessonId: "career-jr-pentester-s16t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Python Scripting",
    task: "Write a script that counts failed logins. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 write a script that counts failed logins",
      "Lab result label reads: automated.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s17", course: "career", lessonId: "career-jr-pentester-s17t4", glyph: "🚩", xp: 25,
    title: "Flag lab: Methodology and Reporting",
    task: "Pick the out-of-scope host from a scope document. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 pick the out-of-scope host from a scope document",
      "Lab result label reads: stay in scope.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-jr-s18", course: "career", lessonId: "career-jr-pentester-s18t7", glyph: "🚩", xp: 25,
    title: "Flag lab: Challenges",
    task: "Combine clues from the challenges into a final report. Build the flag in CSA format from what you find in the simulated lab evidence.",
    evidence: [
      "Simulated lab only \u2014 combine clues from the challenges into a final report",
      "Lab result label reads: junior pentester.",
      "Use the section lessons: check scope, evidence and the fix before you submit.",
      "Flag shape is CSA{...} with words joined by underscores.",
    ],
    format: "CSA{<found_words>}",
    hint1: "Do the lab step in the evidence, then write the found words in snake_case.",
  },
  {
    id: "flag-burp-simulator", course: "bugbounty", lessonId: "simulator-burp", glyph: "🕷️", xp: 40,
    title: "Burp Simulator: price tampering",
    task: "In the Burp Simulator, change checkout price=499 to price=1 and send. Read the finding and build the flag from its pieces.",
    evidence: ["POST /checkout  item=shoes&price=1&qty=1", "Response: total 1 — server trusted the browser price."],
    format: "CSA{server_must_check_<what>}",
    hint1: "The finding line gives four pieces. The last piece is what the server must check itself.",
  },
  {
    id: "flag-wireshark-simulator", course: "soc", lessonId: "simulator-wireshark", glyph: "🦈", xp: 40,
    title: "Wireshark Simulator: plaintext login",
    task: "In the Wireshark Simulator, filter http and open the POST /login packet. Build the flag from what you found.",
    evidence: ["POST /login  username=learner&password=labpass123", "Sent over plain HTTP, readable by anyone on the network."],
    format: "CSA{<kind>_login_found}",
    hint1: "Not encrypted = plain____. One word, then login_found.",
  },
];

export const FLAG_TASK_BY_LESSON = new Map(FLAG_TASKS.map((t) => [t.lessonId, t]));
export const FLAG_TASK_IDS = new Set(FLAG_TASKS.map((t) => t.id));

/* ---------------- SOC Simulator alerts (fake data) ----------------
   Correct answers live server-side only (top5-secrets.ts). */
export interface SimAlert {
  id: string;
  time: string;
  title: string;
  source: string;
  detail: string;
}

export const SIM_SECONDS = 600; // 10-minute shift
export const SIM_ALERTS: SimAlert[] = [
  { id: "sim-1", time: "09:02", title: "412 failed logons for admin, then success", source: "Windows Security log", detail: "Event 4625 x412 from 185.220.14.9 in 10 min, then Event 4624 success for administrator from the same IP. Admin never works from outside India." },
  { id: "sim-2", time: "09:05", title: "Antivirus quarantined a test file", source: "EDR console", detail: "File eicar-test.txt on a training laptop was quarantined. The IT trainer confirms it is the standard antivirus test file used in class." },
  { id: "sim-3", time: "09:09", title: "User clicked a password-reset link", source: "Email gateway", detail: "Mail from alerts@bank-secure-verify.example, link domain does not match the bank. User entered their office password on the fake page 4 minutes ago." },
  { id: "sim-4", time: "09:14", title: "Backup job finished with warnings", source: "Backup server", detail: "Nightly backup completed 98%. Two temp files were skipped because they were open. Same warning every night for a month." },
  { id: "sim-5", time: "09:18", title: "New admin user created at 2 AM", source: "Active Directory", detail: "Event 4720: user 'support2' created and added to Domain Admins at 02:13. No change ticket. Creator account was compromised in sim-1 style logons." },
  { id: "sim-6", time: "09:22", title: "Port scan from the vulnerability scanner", source: "Firewall", detail: "Weekly scan from the approved scanner IP 10.0.0.50, scheduled window, ticket CHG-1042 approved by IT manager." },
  { id: "sim-7", time: "09:27", title: "Laptop sending data to a rare country", source: "Proxy log", detail: "Finance laptop uploaded 800 MB to a file-share site in a country the company never uses, at 11 PM, user on leave." },
  { id: "sim-8", time: "09:31", title: "Password expired reminders sent", source: "Identity system", detail: "System emailed 40 users that passwords expire in 7 days. Normal monthly job, links point to the real company portal." },
  { id: "sim-9", time: "09:36", title: "Ransomware note on a file server", source: "EDR console", detail: "Files renamed with .locked extension on the shared drive, README_DECRYPT.txt in every folder, encryption still running." },
  { id: "sim-10", time: "09:40", title: "CEO asks for gift cards by email", source: "User report", detail: "Email from ceo@company-mail.example (real domain is company.com) asking finance to buy gift cards urgently and keep it secret." },
];

export const SIM_VERDICTS = ["True positive — real attack", "False positive — safe / expected"] as const;
export const SIM_SEVERITIES = ["Low", "Medium", "High", "Critical"] as const;
export const SIM_NEXT_STEPS = [
  "Close as safe, note why",
  "Watch and gather more logs",
  "Escalate to L2 / incident team now",
  "Isolate the machine and reset passwords now",
] as const;

/* ---------------- Room-style lesson headers ---------------- */
export interface RoomMeta {
  difficulty: "Easy" | "Medium" | "Hard";
  minutes: number;
  type: "Guided" | "Challenge";
  tasks: string[];
}

export function roomMeta(course: FlagCourse, lessonId: string, title: string, levelHint?: string): RoomMeta {
  const num = Number(lessonId.match(/(\d+)(?:t\d+)?$/)?.[1] ?? 1);
  const hard = /advanced|capstone|hunt|dfir|red team|expert/i.test(`${title} ${levelHint ?? ""}`);
  const medium = /core|practitioner|intermediate|module [4-9]|week [6-9]|week 1[0-4]/i.test(`${title} ${levelHint ?? ""}`);
  const difficulty = hard ? "Hard" : medium ? "Medium" : "Easy";
  const minutes = course === "soc" ? 45 : course === "bugbounty" ? 30 : 25;
  const type = /capstone|challenge|lab|simulator|hunt/i.test(title) ? "Challenge" : "Guided";
  const tasks = [
    "Read the simple summary",
    "Learn the key concepts",
    "Do the hands-on step",
    FLAG_TASK_BY_LESSON.has(lessonId) ? "Find and submit the flag" : "Answer the quick check",
    "Mark the lesson complete",
  ];
  void num;
  return { difficulty, minutes, type, tasks };
}

export const HINT2_COST = 5;
