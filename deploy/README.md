# Cyber Sec Academy

Formerly SOCShield Academy, briefly CyberShield Academy (renamed 2026-12-28). Live URL is https://cyber-sec-academy.onrender.com (new Render service `cyber-sec-academy`, same Neon database, so accounts/progress/certificates carry over; cybersec-academy.onrender.com was already taken by another app). The GitHub repo name is unchanged for now. The former socshield-academy.onrender.com service is kept only until the new URL is fully checked.

A personal, gamified SOC Analyst learning platform built for **Amith H A** and his
1, 2 or 3+ hours/day study pace (chosen at register, changeable in Profile) study plan to become a SOC (Security Operations Center) Analyst.
It works like a course website (Udemy/Coursera style): lessons, labs, quizzes,
badges, XP levels, daily quests, practice games, and built-in terminals —
all in **simple English**, with advanced content.

- **Live app:** Muse Space `soc-study-tracker`
- **Source code:** private GitHub repo `amithcr7/soc-study-tracker`
- **Created:** 23 December 2026, improved step by step from Amith's feedback

## Cyber Security branches (2026-12-28)

Home screen is branches first. Each branch has its own lessons, locking,
Knowledge Checks (20 questions, 80% pass, fresh retry, server-graded),
badges and weekly + final certificates; XP is shared.

- **Branch 1 · SOC Analyst** — all existing content in one branch:
  99 lessons / 14 weeks, terminals, missions, hackathons, certificates.
  Existing progress, Master ID and old certificate IDs are unchanged.
- **Branch 2 · Bug Bounty** — same structure, real course: 40 lessons /
  8 weeks (Apprentice → Practitioner → Expert), 8 safe simulator labs
  (scope, HTTP/IDOR, XSS/SQLi concepts, auth, logic, recon, Burp, reports),
  daily 45 minutes (15 learn + 25 lab + 5 notes), legal scope-only golden
  rules, PortSwigger/Burp Community references. Fake accounts/sites only.
- **Branches 3-4 · Coming soon** — slots ready; branch data is namespaced
  (`bb-*` keys, boss week offset +100) so future branches slot in cleanly.

---

## What is inside (content)

### Branch 1 · SOC Analyst — 99 lessons, 14 weeks, 3 levels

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
7. **"I need to push this GitHub"** — source pushed to the private repo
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
