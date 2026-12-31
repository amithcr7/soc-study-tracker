# Cyber Sec Academy

Live: https://cyber-sec-academy.onrender.com (Render + Neon Postgres; free tier sleeps after idle, first load can take about a minute).
Source: GitHub repo `amithcr7/soc-study-tracker` (deployable app under `deploy/`).

A gamified cyber security study platform in simple English with advanced
content: lessons, labs, quizzes, badges, XP, daily quests, practice games,
built-in terminals, and an AI Tutor.

## Courses and pages

Logged-out visitors see only SOC Analyst + Bug Bounty + Login/Register;
all course content opens after login. Top menu: Dashboard, Learn,
Practice, Compete. Every card opens its own content page.

- **SOC Analyst** — 99 lessons / 14 weeks (Foundation, Core, Advanced),
  terminals, missions, hackathons, Knowledge Checks (80% pass, fresh
  retry, server-graded), certificates.
- **Bug Bounty** — 70 lessons (40 core + 30 Advanced Real-Time) / 14
  simulator labs, daily 45 minutes, legal scope-only practice with fake
  targets and legal labs only.
- **Pre Security** — 37 advanced lessons / 7 modules (Introduction,
  Computer Fundamentals, Operating Systems, Data & Software, Network
  Fundamentals, How The Web Works, Attacks and Defenses), enriched
  with Amith's uploaded file: 31 hands-on file tasks + quiz questions
  (answer hidden until the learner responds, reveal + self-check,
  own-computer/practice-lab safety line) and 7 flag labs
  (server hash-checked, XP once).
- **Cyber Security Learning Roadmap** — Computer Science Basics →
  Pre Security → Foundations → Cyber Security 101 → Career Skills →
  Advanced + Job Ready, with certificate progress and Resume learning.
- **Cyber Security 101** — 14 modules / 56 starter lessons
  (Start Your Journey, Linux Fundamentals, Windows and AD, Command
  Line, Networking, Cryptography, Exploitation Basics, Web Hacking,
  Offensive Security Tooling, Defensive Security, Security Solutions,
  Defensive Security Tooling, Build Your Career, OWASP Top 10 2025),
  from Amith's uploaded file: idea + task + hidden answer per lesson,
  advanced challenges per module, 14 flag labs (CSA format, server
  hash-checked, XP once), simulated/permitted labs only,
  sequential unlocking, server-graded checks.
- **Career Skills** — 20 free career paths (326 lessons): 19 paths
  with 4 sections / 12 lessons each, plus **Jr Penetration Tester**
  expanded from Amith's uploaded file to **18 sections / 98 starter
  lessons** (Start Your Journey, Pentesting Foundations, Recon, Nmap,
  Web Fundamentals, Burp Suite, Web Vulnerabilities I/II, Vulnerability
  Knowledge, OWASP Top 10 2025, Password Attacks, Metasploit,
  Privilege Escalation, AD Testing, Specialised Domains, Python,
  Methodology/Reporting, Challenges), each lesson idea + task +
  hidden answer, **18 flag labs** (CSA format, server hash-checked,
  XP once), sequential unlocking (Master ID open access), simulated
  labs / written-permission-only safety rule, and a Junior Pentester
  badge for finishing all 98. Security Analyst (SOC L1, SAL1 prep,
  SOC L2, SAL2 prep, Advanced Endpoint, Defending Azure, Windows IR),
  Penetration Tester (Jr Pentester, PT1 prep, Web Pentesting, WEB1
  prep, Web Red Teaming, PT2 prep, Red Teaming), Security Engineer
  (Security Engineer, DevSecOps, Defending AWS), AI Security (AI
  Security, AI1 prep, Agentic AI Security). Certification-prep paths
  prepare for external exams; this site does not issue those certificates.
- **Flag tasks + hints** — CSA{...} flag-answer tasks inside lessons
  (server hash-checked, answers never in the client bundle, XP once),
  Hint 1 free / Hint 2 costs 5 XP once per question, room-style lesson
  headers (difficulty, minutes, Guided/Challenge, task checklist).
- **Similar lessons bound together** — every lesson page shows
  "Similar lessons — bound together": related lessons on the same
  topic in other courses (660-lesson catalog, 36 topics, deep links
  that open the lesson), and search finds bound topics across all
  courses. Truly equivalent starter lessons (32 groups, 66 lessons —
  e.g. Defensive/Offensive Intro, OWASP Top 10, Burp/SQLi/XSS/SSRF/
  IDOR starters) share completion: finishing one counts the bound
  equivalents as completed in their courses (progress % updates,
  unlocking respects it, existing progress binds retroactively on
  load), with XP paid once total for the group. Deeper related
  lessons are links only and never share completion.
- **Learning Map** (`#/map`, menu + dashboard + roadmap links) —
  colorful connected bubbles for all 81 modules / 660 lessons in
  4 stages (Foundation → Core → Advanced → Career). Arrows show
  "complete this module → it unlocks so and so" (56 sequential unlock
  links, Knowledge Check gate for SOC/Bug Bounty weeks, Advanced
  foundation gate, roadmap next-step links), and 🔗 bound similar
  modules (50 module-level binding links from the 32 bound groups).
  Bubbles grow bigger with a glow on cursor hover / keyboard focus /
  tap; tap a module for its detail panel (what it unlocks, bound
  similar modules and lessons, open-module link). "If I complete
  this, what next?" strip shows the current module per course.
  States (complete/current/open/locked) come from real progress;
  Master ID sees everything open.
- **SOC Simulator** — timed 10-alert triage shift (verdict, severity,
  next step), server-graded score/report, best score kept, XP once/day.
- **Advanced level** (`#/advanced`) — SOC Analyst + Bug Bounty tracks,
  6 modules each, **all 12 modules fully built (72 lessons)**,
  unlocks after a foundation path (Pre Security, Cyber Security 101,
  or SOC Foundation Weeks 1-5; Master ID open access).
  SOC: 1 SIEM and log analysis, 2 Detection rules (Sigma, KQL, Splunk
  SPL), 3 Threat hunting with MITRE ATT&CK, 4 Windows incident
  response and digital forensics, 5 Cloud security monitoring,
  6 Phishing and basic malware analysis.
  Bug Bounty: 1 Reconnaissance within a program's scope, 2 Access
  control and IDOR, 3 Injection flaws (SQL injection, XSS),
  4 SSRF and API security, 5 Business logic flaws, 6 Writing clear
  reports. Each module: 6 lessons with simple explanation, realistic
  scenario, sample-log / safe practice task, quiz, official references
  (Microsoft, MITRE, OWASP, PortSwigger Academy, AWS, CISA, NIST),
  detect + fix, capstone flag task (server hash-checked), +40 XP per
  lesson once, +100 XP module bonus once, and a unique badge per
  module (SIEM Log Analyst, Detection Rule Builder, Threat Hunter,
  Windows IR Responder, Cloud Watcher, Phishing Analyst, Scope Recon
  Scout, IDOR Hunter, Injection Defender, API Guardian, Logic
  Breaker, Clear Report Writer). Sequential unlocking for students.
  Golden rule: test only systems you have permission to test.
- **Public learner profile** — opt-in share link (off by default) with
  paths/%, badges, certificates, streak; email never shown; owner is
  shown as Master ID.

### Page routes

`#/roadmap`, `#/pre-security`, `#/pre-security/module/N`,
`#/pre-security/lesson/ID`, `#/soc-analyst`, `#/bug-bounty`,
`#/career-skills`, `#/careers/<path-id>`, `#/cyber-security-101`,
`#/soc-simulator`, `#/advanced`, `#/learner/<share-id>` (public profile, opt-in),
`#/stage/<id>` — each page has breadcrumbs/back; logged-out deep links
go to login first (except verify + enabled learner share links).

### Code layout

- `deploy/client/src/` — page/component files (`App.tsx` shell +
  dashboard, `roadmap.tsx`, `presecurity.tsx`, `bugbounty.tsx`,
  `hackathon.tsx`, `missions.tsx`, `tutor.tsx`, `theme.css`, data files)
- `deploy/server/src/` — Bun server, actions, server-side grading
- `deploy/test/smoke.test.ts` — test suite (`bun run test` in `deploy/`)

---

## What is inside (content)

### SOC Analyst — 99 lessons, 14 weeks, 3 levels

| Level | Weeks | Topics |
|---|---|---|
| Foundation | 1 | Networking I — how data travels (OSI/TCP-IP, ports, DNS, DHCP) |
| Foundation | 2 | Networking II — traffic analysis (Wireshark, protocols) |
| Foundation | 3 | Linux for defenders (CLI, permissions, logs) |
| Foundation | 4 | Windows, Event Logs & Active Directory |
| Foundation | 5 | Security fundamentals (malware, phishing, CIA triad) |
| Core | 6 | SOC operations & MITRE ATT&CK |
| Core | 7 | SIEM I — Splunk & SPL |
| Core | 8 | SIEM II — Microsoft Sentinel, KQL & phishing analysis |
| Core | 9 | Home lab — Wazuh |
| Core | 10 | Incident response & detection tools |
| Core | 11 | Security+ intensive |
| Core | 12 | Resume, applications & interviews |
| Advanced | 13 | Threat hunting, detection engineering (Sigma, YARA) & malware analysis |
| Advanced | 14 | DFIR, AD attack detection, EDR & cloud IR (AWS/Azure) |

Advanced topics include Kerberoasting, AS-REP roasting, Pass-the-Hash, DCSync,
Golden Ticket, EDR investigation, and cloud incident response.

### Every lesson contains

- **"Explain like I'm new"** — simple summary with a real-life example/analogy
- **Hard-words glossary** — difficult words explained in simple English
- **Key concepts** and worked examples with real commands/queries
- **Advanced deep-dive** — real SOC scenario, detection logic, analyst pitfalls
- **Hands-on lab** — numbered step-by-step instructions, checkbox per step,
  "What you should see" expected output, and "If you get stuck" help
- **Quiz + interview question** — simple English, hint button, simple answer
  first, then the technical answer

### Practice and games

- Log-triage simulator (8 alerts: True Positive / False Positive)
- 10-question MCQ quiz with instant feedback
- Flip flashcards (ports, Event IDs, key words)
- Match-the-port game and OSI layer explorer
- Tappable diagrams: OSI layers, TCP handshake, DNS flow, ports-as-doors,
  phishing red flags, MITRE ATT&CK grid, SIEM alert flow, kill chain, IR cycle

### Built-in terminals (simulated, safe — nothing real runs)

- **Linux terminal** — `grep`, `ps`, `ss`, `chmod`, `find`, `journalctl`, pipes
- **Windows PowerShell terminal** — `Get-WinEvent` (Event IDs 4624/4625/4720),
  `Get-Process`, `netstat`
- **SIEM terminal** — Splunk SPL + Microsoft Sentinel KQL on practice logs
- **24 guided missions** following one attack story: 2 AM brute-force →
  success → backdoor user → crypto miner on port 4444
- Command history, Tab completion, hints, check-my-answer, tap-to-run chips

### Study tracker

- Daily 3.5-hour mission: **90 min Learn + 90 min Lab + 30 min Revise**
- Focus timer, streaks, session log, revision notes, history
- Home-screen widget: today's minutes, streak, next topic
- Curated external courses (free first): Professor Messer Security+, Cisco
  NetAcad, Microsoft Learn SC-900, TryHackMe, LetsDefend, Splunk;
  Coursera/Udemy/Simplilearn labelled paid

---

## Changes Amith asked for (changelog, 23 Dec 2026)

1. **"Build all my 3+ hrs in one place like website"** — first version: Today
   mission, focus timer, 12-week roadmap, 6 core pillars, history, widget.
2. **"There is no content / study material like Simplilearn, Udemy, Coursera"**
   — real in-app course: 85 full lessons with concepts, examples, labs,
   quizzes, and curated external course links.
3. **"Full advanced"** — expanded to **99 lessons / 14 weeks**
   (Foundation → Core → Advanced) with advanced deep-dives, SOC scenarios,
   detection queries, and harder interview questions.
4. **"Questions are tough to understand and hands-on lab too"** — simple
   English rewrite of everything: simple summaries, glossaries, step-by-step
   labs with expected output, hints, simple answers before technical ones.
5. **"Add some images and a bit interacting website"** — illustrated banners,
   tappable diagrams, Practice page with games, completion celebrations.
6. **"Can you add built-in terminals"** — Linux, PowerShell, and SIEM
   practice terminals with 24 missions.
7. **"I need to push this GitHub"** — source pushed to the repo
   `amithcr7/soc-study-tracker` (initial commit `b52b7d1`).
8. **"Access from any network"** — Amith chose a public link (anyone with the
   link can open it; its progress data is a separate copy). Publishing is
   done by Amith from the Space's Share link screen.
9. **"Why it's not looking like a website, options are in bottom"** — bottom
   tab bar removed; sticky **top navbar** (Course, Today, Roadmap, Practice,
   Terminal, Core, History), search, streak; mobile ☰ hamburger menu with
   big labelled rows; desktop sidebar with all 14 modules; course landing
   home page with Continue Learning and module cards.
10. **"Let's give some badges after the completion"** — **38 badges**:
    first lesson, lesson milestones (10/25/50/99), one per week (14),
    Foundation/Core/Advanced levels, full-course trophy, streaks
    (3/7/14/30 days), study hours (10/50/100), terminal missions, practice
    games. Bronze/silver/gold medals, locked progress, earned dates,
    celebration popup on unlock.
11. **"Modules should be locked, only once the first is completed second
    should be unlocked"** — sequential locking: Week 1 open, each next week
    unlocks only after the previous week is fully completed. Locked modules
    show a lock + "Complete Week X to unlock"; completed modules stay open
    for revision.
12. **"Let's make more interesting" → "Add all"** — XP + 8 levels
    (SOC Rookie → Log Reader → Alert Hunter → Threat Spotter → Incident
    Handler → SOC Analyst → Senior Analyst → SOC Master), rotating
    **Daily Quest** (+75 XP), and animations (+XP popups, unlock and
    level-up celebrations, streak flame).
13. **"Knowledge check after every week's completion, they need get 80%"** —
    weekly **Knowledge Check (Boss Quiz)** after finishing a week's lessons;
    **80% to pass**, only then the week badge is earned and the next week
    unlocks. Below 80%: score, topics to revise with lesson links, retry.
14. **"Add 10 theory questions and 10 practical knowledge questions"** —
    each Knowledge Check = **20 questions**: Part 1 Theory (10 concept
    questions) + Part 2 Practical (10 real-work questions: read a log,
    choose the command/query, first action on an alert, spot phishing).
    Pass mark 80% = **16/20**. Separate theory/practical scores.
15. **"When user retries, questions should not be same which he attended
    earlier"** — **100-question bank per week** (50 theory + 50 practical,
    1,400 total). Attended questions are remembered; every retry draws only
    fresh, never-attended questions (first 5 attempts are 100% new). After
    all 100 are seen, a new round starts with the oldest questions.
    Module cards show best score and "Questions seen: X/100".

Latest pushed commit: `e9b0e09` (43 files).

---

## Languages and technology used to create it

| Part | Technology |
|---|---|
| Main language | **TypeScript** (JavaScript with types) |
| Frontend (website UI) | **React 19** + React DOM, **Tailwind CSS 4** for styling |
| Data fetching | TanStack React Query |
| Charts | Recharts |
| Backend | TypeScript server actions (Muse Space runtime, Bun) |
| Database | **SQLite** with **Drizzle ORM**; SQL migrations in `drizzle/` |
| Validation | Zod |
| Package manager / runtime | **Bun** 1.3 |
| Content | Lessons, question banks, and terminal missions written as TypeScript data files |
| Images | Generated banner illustrations (`.webp`, not included in the GitHub snapshot) |

### Project structure

```
client/src/
  App.tsx          main website UI (navbar, pages, routing)
  curriculum.ts    14 weeks, topics, 6 core pillars, external courses
  lessons.ts       lesson content (concepts, examples, labs, quizzes)
  advanced.ts      advanced deep-dives, scenarios, detection logic
  simple.ts        simple-English summaries, glossaries, lab steps
  interactive.tsx  diagrams and practice games
  terminals.tsx    Linux / PowerShell / SIEM practice terminals
  badges.tsx       38 badges and unlock celebrations
  game.tsx         XP, levels, daily quest, animations
  boss.ts          Knowledge Check (Boss Quiz) logic
  boss-bank.ts     theory question bank (50 per week)
  boss-practical.ts practical question bank (50 per week)
  study.ts         tracker helpers (streaks, progress)
  Widget.tsx       home-screen widget
server/src/
  actions.ts       server actions (save/load progress, XP, badges, quests)
  schema.ts        database tables
drizzle/           SQL migrations (0001–0006)
```

### Database tables

`topic_progress` (lesson completion), `study_sessions`, `study_notes`,
`tracker_settings`, `terminal_progress`, `earned_badges`, `xp_events`,
`daily_quests`, `boss_results` (Knowledge Check scores),
`boss_seen_questions` (questions already attended — for no-repeat retries),
`certificates` (issued weekly/level/final certificates), `daily_challenges`
+ `daily_challenge_state` (daily 5-question challenge, streak, freezes),
`mission_results` (SOC Mission game best score/grade per mission),
`hackathon_results` (weekly Hackathon best score per week, Monday IST reset),
`pro_hackathon_results` (Pro Hackathon all-time best score/grade/time),
`ai_tutor_usage` (AI Tutor daily question count per user — questions/answers are never stored).
Avatar + frame live on the `users` row.

---

## How to use it

1. Open **Course** → start Week 1, Lesson 1 (OSI vs TCP/IP).
2. Study with the **Today** mission: 90 min Learn + 90 min Lab + 30 min Revise.
3. Finish all lessons in a week → take the **Knowledge Check** → score
   **80% (16/20)** to earn the badge and unlock the next week.
4. Do the **Daily Quest**, earn **XP**, level up, and collect all **45 badges**.
5. Practise anytime in **Practice** and **Terminal** (always open).
6. Earn **certificates** (weekly, level, final — printable PDF + public
   verify ID), climb the **Leaderboard**, pick a defender **avatar** in
   Profile, play the **Daily Challenge** (5 questions, streak + freeze),
   and stop attacks in **SOC Missions** (8 incident missions, one-by-one
   unlock, timer, attacker health, incident report, grade S/A/B/C), and
   race the weekly **Hackathon Challenge** (30-min mixed run, /1000,
   weekly leaderboard, Monday reset, XP once per week), and play the
   **Pro Hackathon** (Hackathon page → Pro tab): a 3-phase SOC loop —
   Phase 1 detection engineering (write Sigma/SPL/KQL/YARA/Python from
   noisy logs), Phase 2 broken-playbook debugging (noisy SIEM, hanging
   regex, crashing threat-intel script, broad rule), Phase 3 live attack
   injection/IR (brute force→lateral movement, DNS tunnelling, ransomware
   C2). Duration 45 min / 2 h / 4 h, pause-safe timer, forgiving pattern
   validators with partial credit (user code is never executed), scoring
   matrix True Positives 35% + False Positive Reduction 25% + Speed
   MTTD/MTTR 25% + MITRE/Remediation 15% = /1000, all-time leaderboard,
   XP once on first finish, +2 badges.
7. Tap the floating **🤖 AI Tutor** button anytime and ask SOC doubts in
   simple English (suggested-question chips, typing indicator, clear chat).
   Login required, 30 questions/user/day. With a free `GEMINI_API_KEY`
   set on the server it answers with Google Gemini AI; without a key (or
   if the API fails) a built-in offline tutor answers common SOC topics
   (SIEM, MITRE, 4624/4625, ports, DNS, Sigma/YARA, SPL/KQL, interviews…)
   and the chat shows an "AI live" / "Offline tutor" badge. It refuses to
   help cheat in live exams/assessments. See DEPLOY.md for the free key.
8. **🎬 Videos** — 34 free YouTube references matched to the 14 weeks
   (Professor Messer, NetworkChuck, PowerCert, IBM Technology, Microsoft,
   SANS DFIR, Intellipaat, Simply Cyber and others), with search + week/
   topic filters, thumbnails, simple "watch for" notes, a home card, and
   week videos inside every lesson. All URLs verified via web search;
   videos open on YouTube in a new tab.

*Built with Muse for Amith's SOC Analyst journey. Simple English, advanced
content, real practice — one week at a time.*
16. **"Can we add login and register" → multi-user** — anyone can register
    (name/email/password); each person has completely separate progress,
    XP, badges, streak, module locks, Knowledge Check history, terminal
    missions and notes. Passwords stored as salted PBKDF2 hashes, sessions
    as hashed tokens, 15-minute lockout after repeated wrong logins,
    Profile page with stats/change password/delete account. Course preview
    for logged-out visitors; lessons open after login. No password-reset
    email yet (stated on the register page).
17. **"Can we add forgot password option"** — recovery-code based reset
    (no email service available): registration shows a one-time recovery
    code (XXXX-XXXX-XXXX) to save; "Forgot password?" on the login page
    resets with email + code + new password, consumes the code, logs out
    all devices, and issues a new code. Profile page can create/regenerate
    a code with the current password. Codes stored only as salted hashes;
    repeated wrong tries lock resets for 15 minutes.

---

## Deployable version (Render + Neon)

This copy is the standalone full-stack build: React client + Bun server +
Postgres, deployable free on Render + Neon. See **[DEPLOY.md](DEPLOY.md)**
for step-by-step instructions. Local: `bun install && bun run build &&
DATABASE_URL=... bun run start`. Smoke test: `bun run test`.
