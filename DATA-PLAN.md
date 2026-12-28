# Data Plan

## Context provenance
- `can you build all my 3+hrs to be in one place like website` (verbatim build request; the whole 3+ hours/day SOC plan in one tracker)
- `Switch to 3+ hours a day` (prior user statement; daily split 1.5h learning + 1.5h labs + 30m revision, 10–12 week roadmap: Weeks 1–2 Networking, 3–4 Linux + Windows logs, 5–6 Security fundamentals + TryHackMe SOC Level 1, 7–8 SIEM + phishing/log labs, 9 Wazuh home lab, 10–12 Security+ + resume/applications/interview prep — accepted assistant proposal)
- `i need more core` (prior user statement; six core pillars added: Networking, Operating systems, Security, SOC operations, Detection & tools, Cloud & scripting, with interview priority order networking → Windows/AD logs → SIEM → phishing → MITRE/IR → Linux → cloud/scripting)
- `SOC Analyst (defensive, best for jobs)` (prior user statement; defensive SOC L1 focus)

## Tested sources
### Official resource links (browser.search, full URLs copied verbatim)
**Used by**: static resource list in client (outbound links only; runtime fetches nothing)
**Test command**: `browser.search` queries: "TryHackMe SOC Level 1 learning path official", "LetsDefend SOC analyst training official site", "Wazuh documentation getting started official", "CompTIA Security+ certification official exam objectives", "MITRE ATT&CK matrix official site", "Splunk free training courses official", "Microsoft Sentinel KQL documentation learn.microsoft.com"
**Sample output**: TryHackMe SOC Level 1 path page; LetsDefend training catalog; Wazuh getting-started docs (free/open-source XDR+SIEM); CompTIA Security+ V8 (SY0-801, launched Nov 17 2026 per search result); MITRE ATT&CK capability page; Splunk free training courses; Microsoft Sentinel KQL overview
**Processing**: link each resource to the week/pillar where it is used; URLs used byte-for-byte:
- https://tryhackme.com/path/outline/blueteam
- https://app.letsdefend.io/training?learning_type_filter=Course
- https://documentation.wazuh.com/5.0/getting-started/index.html
- https://www.comptia.org/en/certifications/security/v8/
- https://www.mitre.org/what-we-do/capability/cybersecurity/mitre-attck
- https://www.splunk.com/en_us/training/free-courses/overview.html
- https://learn.microsoft.com/en-us/azure/sentinel/datalake/kql-overview

## Long-term data behavior
- **Refresh policy**: none; no external data is fetched at runtime. Curriculum is static reference content from the accepted plan; only the user's own progress is stored.
- **Growth**: study sessions, topic completions, and notes accumulate in ctx.db; sessions listed newest first with delete.
- **Ordering**: roadmap weeks 1–12 in plan order; sessions by date desc.
- **Time semantics**: session dates are local calendar dates (YYYY-MM-DD) chosen by the user; streaks and today's totals computed client-side in the viewer's timezone. Daily target default 210 minutes (3.5h split), editable; start date editable to derive current week.

## Rejected approaches
- **Tried**: seeding fake study history to fill stats
  **Why rejected**: user has not logged any study yet; tracker starts empty with honest zero state, curriculum shown as the plan to complete.

## Update 2026-12-23 — real study material
- `there is no content in that` + `i want the study materila like simlimatr udemy are courseera` (verbatim user requests; tracker had plan/checklist but no lesson content — evidence capture showed the page rendered with zero-state stats and content buried behind tabs/collapsed sections)
- Fix: Course tab is now the home screen; all 85 topics open into full lessons (key concepts, worked examples/commands where relevant, hands-on lab task, quiz question with model answer), Week 1 networking in full depth, prev/next lesson navigation, continue-learning card.
- Lesson notes are original study material written for this plan (standard SOC L1 curriculum facts: ports, Event IDs, SPL/KQL syntax, MITRE techniques); no external text copied.
- Added curated course links via browser.search, URLs verbatim:
  - https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/ (free)
  - https://www.netacad.com/trainings/introduction-to-cybersecurity?courseLang=en-US (free)
  - https://learn.microsoft.com/en-us/training/paths/describe-concepts-of-security-compliance-identity (free)
  - https://grow.google/intl/en_in/cybersecurity-course (Coursera, paid — labelled)
  - https://www.udemy.com/course/practical-soc-analyst-course-beginner-guide/ (paid — labelled)
  - https://www.simplilearn.com/pgp-advanced-executive-program-in-cyber-security (paid — labelled, free-first advice)

## Update 2026-12-23 — full advanced
- `full advanced` (verbatim user request; upgrade every lesson to advanced depth, keep fresher-friendly order)
- Every one of the now-99 lessons has an advanced layer (`client/src/advanced.ts`): deep-dive points, real SOC scenario, detection logic/queries, analyst pitfall, harder interview question + model answer — on top of existing key concepts, examples/commands, lab, and quiz.
- Levels labelled Foundation (Weeks 1–5) → Core (6–12) → Advanced (13–14), with per-topic Advanced/Core overrides, level progress, search + level filter.
- New Advanced weeks: 13 Threat hunting / detection engineering / Sigma / YARA / malware analysis / MITRE in depth; 14 DFIR / AD attack detection (Kerberoasting, AS-REP, Pass-the-Hash, DCSync, Golden Ticket) / EDR investigation / cloud IR (AWS + Azure/Entra) / capstone. Existing topic ids unchanged, so progress data is preserved; total 85 → 99 lessons, 12 → 14 weeks.
- Advanced lesson notes are original study material (standard SOC curriculum facts); no external text copied.
- Added official resource links via browser.search, URLs verbatim:
  - https://github.com/SigmaHQ/sigma
  - https://github.com/VirusTotal/yara
  - https://docs.velocidex.com/

## Update 2026-12-23 — simple English questions & labs
- `questions are tough to understand and handson lab too` (verbatim user feedback; fresher, English not strongest language)
- Kept all advanced content/structure/progress. Added beginner layer for all 99 lessons (`client/src/simple.ts`): "Explain like I'm new" simple summary + real-life analogy at top of each lesson, hard-words glossary with simple meanings, step-by-step numbered lab instructions (what to open/click/type, exact commands, checkbox per step, "What you should see" expected output, "If you get stuck" troubleshooting).
- Quiz + advanced interview questions now show a "Simple meaning" line, a hint button before the answer, and model answers in simple words first, then the technical interview version.
- All new text is original study material written for this plan; no external sources added.

## Update 2026-12-23 — images & interactivity
- `Add some images and bit intracting website` (verbatim user request)
- Generated illustrations (media.image_gen, owned bytes in `client/src/assets/`): `hero-soc.webp` (Course home hero + Core level), `networking.webp` (Foundation level), `hunting.webp` (Advanced level). No baked-in text; checked visually.
- Drawn SVG week banners per module (14, distinct colour/glyph/caption + animated progress) on Course + Roadmap.
- Lesson diagrams (`client/src/interactive.tsx`): interactive OSI layer explorer (w1t1), TCP handshake, DNS flow, ports-as-doors, phishing anatomy with tappable red flags, MITRE ATT&CK tappable grid, SIEM alert flow, triage steps, kill chain, IR cycle, AD attack path, CIA triad — mapped to the matching lessons, simple-English labels.
- New Practice tab: log-triage simulator (8 alerts, True/False Positive verdicts with feedback), 10-question MCQ quiz with instant feedback + score, flip flashcards (ports / Event IDs / key words, known-card progress), match-the-port game, OSI explorer.
- Confetti + celebration notice on lesson/module completion; animated progress rings/bars; reduced-motion respected. All content/progress preserved; no schema change.

## Update 2026-12-23 — built-in terminals
- `can you add built in terminals` (verbatim user request)
- New Terminal tab (`client/src/terminals.tsx`): three simulated, safe in-app terminals with one shared practice story (2 AM brute-force from 185.220.14.9 → success → backdoor user support2 → miner/C2 on port 4444). All data is invented practice data; no real shell, network, or external source.
  - Linux: simulated filesystem (/home/amith, /var/log/auth.log + syslog + nginx log, /etc/passwd, /tmp/.x/miner), commands pwd/ls/cd/cat/head/tail/grep/wc/sort/uniq/awk/cut/ps/ss/netstat/chmod/find/journalctl/history/help/man + pipes, touch/mkdir/rm/sudo guards.
  - Windows PowerShell: Get-Process/Get-Service/Get-WinEvent (4624/4625/4672/4688/4720/4732)/Get-LocalUser/Get-LocalGroupMember/ipconfig/netstat -ano/whoami/dir + Select-Object/Where-Object pipes.
  - SIEM: Splunk SPL (index=, field filters, stats count/dc by, table, sort, head, dedup, where count>) and Sentinel KQL (SecurityEvent, where, summarize count()/dcount by, project, sort by, take) auto-detected over ~30 practice events; help/fields/show data helpers.
- 24 guided missions (8 per terminal) in simple English: goal, hint, auto-check on run or typed-answer check, plain-English explanation of what the command did. Mission progress persisted server-side in new `terminal_progress` table (migration 0003, `setMissionDone` action, `terminalDoneIds` in getState) — separate from lesson progress so roadmap % is unaffected.
- UX: command history (↑/↓), Tab completion, friendly not-found errors with did-you-mean, clear/cls, reset, on-screen command chips for phone typing, SPL/KQL mode toggle. Linked from Course hero, Practice tab card, and relevant lessons (Weeks 1–4, 7–9, 13–14) via `terminalForTopic`. Bottom nav now 7 tabs.

## Update 2026-12-23 — website navigation
- `Why it's not looking like a website options are in bottom difficult to find it` (verbatim user feedback)
- Removed bottom tab bar. Sticky top navbar like Udemy/Coursera: logo + "CyberShield Academy", menu links (Course, Today, Roadmap, Practice, Terminal, Core, History) with current page highlighted, lesson search, streak/course-% pill. Mobile: ☰ hamburger opens a menu panel with search, streak summary, and big rows (label + one-line simple-English description + "You are here"). Desktop (lg+): left sidebar with today's summary and all 14 course modules (progress bars, click scrolls to and opens that module). Home is a course landing page: hero "Become a SOC Analyst", Continue Learning, "What do you want to do?" quick-link cards, path levels, module cards grid. Footer with menu links. All content/progress unchanged; no schema change.

## Update 2026-12-23 — badges
- `Let's give some badges after the completion` (verbatim user request)
- 38 badges (`client/src/badges.tsx`): first lesson, lesson milestones (10/25/50/99), 14 week/module badges, Foundation/Core/Advanced level badges, full-course trophy, streaks (3/7/14/30 days, longest streak from logged sessions), study hours (10/50/100), terminal missions (first, all Linux/PowerShell/SIEM, all 24), practice (quiz 10/10, triage simulator complete, match-the-port complete). Bronze/silver/gold medal SVG visuals, simple-English name + how-to-earn, progress on locked badges.
- Earned badges persisted with dates in new `earned_badges` table (migration 0004, `awardBadges` action, `badges` in getState). Derived from existing saved progress (already-completed work counts, backfilled silently on first load); new unlocks after a completing action show a celebration popup + confetti. Practice-game badges awarded via callbacks from `interactive.tsx`.
- Badges page in top menu (+ footer, mobile menu), badge count pill in navbar, "My badges" strip on course home. No external sources.

## Update 2026-12-23 — sequential module locking
- `Modules should be locked only once the first is completed second should be unlocked` (verbatim user request)
- Week 1 open; each later week unlocks only when ALL lessons in the previous week are complete, through Week 14. Lock state derived from existing saved lesson progress (no schema change, no data loss); a week already started/finished before locking stays open for revision.
- Locked modules greyed with lock icon + "Complete Week X to unlock", lesson titles visible as preview but not openable; tapping shows the unlock message. Applied on home module grid, desktop sidebar, roadmap, search results, and lesson prev/next. Current module marked "▶ You are here / In progress · x/y lessons"; completed modules stay open with ✓ Completed. Continue Learning points at the current unlocked module. Finishing a module's last lesson: confetti + "🔓 Week X unlocked!" notice alongside the module badge. Practice/Terminal/Core/Badges stay open — only course modules lock.

## Update 2026-12-23 — XP, daily quest, boss quiz, animations
- `Add all — XP, daily quest, boss quiz, animations` + `Let's keep a knowledge check after every week's completion they need get 80%` (verbatim user requests; boss quiz labelled Knowledge Check — Boss Quiz, 80% pass mark)
- XP + levels: server-persisted `xp_events` (unique event key per achievement, fixed XP per kind server-side: lesson 50, mission 40, badge 25, boss 150, daily quest 75, practice quiz correct 10, practice game 30; no double-counting on re-complete; pre-existing progress backfilled silently once). 8 levels SOC Rookie → Log Reader → Alert Hunter → Threat Spotter → Incident Handler → SOC Analyst → Senior Analyst → SOC Master; XP bar + level in navbar, home hero, sidebar, mobile menu, Today, Badges page, widget caption; floating +XP popups; level-up celebration popup.
- Daily quest: one rotating quest per calendar day (Asia/Kolkata date), 7 quest types (lesson, terminal mission, 60m study, 8 quiz correct, practice game, 30m revise, 100 XP), progress from today's real activity (lesson/mission timestamps, logged sessions, XP events), +75 XP claimed once per date in `daily_quests`; quest card on home + Today, streak flame animation.
- Boss quiz: 100-question bank per week (50 theory + 50 practical; hand-written core in `client/src/boss.ts`/`boss-practical.ts` plus lesson-derived questions in `client/src/boss-bank.ts` from key concepts, simple explanations, labs, scenarios, detection logic and pitfalls, each topic-tagged). Each attempt draws 10 theory + 10 practical never attended before (seen ids persisted server-side in `boss_seen_questions`; first 5 attempts fully fresh, then new cycle from least-recently-seen with an on-screen note); order/options shuffled; bank progress (seen/100) on module cards; separate theory/practical scores, named boss per week with health bar, hearts, hints, instant feedback with simple why, pass mark 80% (16/20), unlimited retries with shuffled options; failed attempts list the exact lessons to revise with links; results persisted in `boss_results` (best/last/attempts/first-pass). Module locking updated: next week unlocks only when all lessons complete AND boss passed (already-started weeks stay open); module badge awarded on boss victory; boss status on module cards/sidebar/roadmap/lesson/continue-learning; unlock celebration popup.
- Animations: +XP floaters, shimmering XP bar, streak flame flicker, boss idle/hit/pulse, unlock pop, level-up bounce, page/card transitions; reduced-motion respected.
- No external sources; all quiz content original study material from the existing curriculum.

## Update 2026-12-23 — multi-user login/register
- `can we add login and register` + `Multi-user: anyone can register, each person has own progress` (verbatim user requests)
- Accounts: register (name/email/password+confirm, duplicate-email error), login (generic wrong-credentials error, 5 failed tries → 15-min lockout tracked by hashed email), logout, profile (member since, level/XP/badges/lessons/streak), change password (other sessions revoked), delete account + all progress with password confirm.
- Security: passwords stored only as PBKDF2-HMAC-SHA256 hashes (600k iterations, 16-byte random salt, WebCrypto); session tokens are 32 random bytes, stored server-side only as SHA-256 hashes with 30-day expiry, kept client-side in localStorage; every data action requires a valid token and scopes all reads/writes to that user. No email verification/password-reset email (stated on register page).
- Per-user data: migration 0007 adds `users`, `auth_sessions`, `login_attempts` and `user_id` to all progress tables (topic_progress, study_sessions, study_notes, tracker_settings, terminal_progress, earned_badges, xp_events, daily_quests, boss_results, boss_seen_questions) with composite primary keys. Pre-auth rows keep user_id=0 (ownerless legacy) and are never returned to any registered user — everyone starts fresh; stated in UI.
- Logged out: landing/course preview (hero + all 14 module previews) with Login/Register in navbar; lessons/practice/terminals/tracker tap → login with "Login to start learning". Logged in: navbar avatar/name, XP/level/streak/badges of that user, profile + logout in mobile menu/footer. Widget shows the logged-in user's stats or a login prompt.
- Verified in sandbox with two test users: A completed w1t1 (+50 XP), B saw zero progress/XP; wrong password and duplicate email rejected; logout→login kept A's progress.

## Update 2026-12-23 — forgot password (recovery code)
- `Ok can we add forgot password option` (verbatim user request; no email-sending service available to this app, so recovery-code based flow instead of reset email)
- Register now issues a one-time recovery code (XXXX-XXXX-XXXX, unambiguous alphabet, ~59 bits, rejection-sampled) shown once with Copy button + required "I saved my recovery code" tick before entering the course. Only a salted PBKDF2 hash is stored (`users.recovery_code_hash`, migration 0008).
- Login page "Forgot password?" (+ footer link) → email + recovery code + new password. Success consumes the code, invalidates all sessions, issues a new code to save, then login with the new password. Generic "Email or recovery code is wrong" error (same for unknown email; hashing time burned when no user), 5 failed tries → 15-min lockout tracked by hashed email (`password_reset_attempts`). Codes accepted with/without hyphens, any case.
- Profile "Recovery code" section: create/regenerate with current password (old code stops working, new shown once); pre-feature accounts (no code) see a prompt to create one while logged in (`hasRecoveryCode` in getState user).
- Register/login copy updated: no more "no password reset" wording; simple-English recovery-code explanation.
- Verified in sandbox end-to-end: register → code issued → logout → wrong code generic-fails → unknown email same error → correct code (lowercase, no hyphens) resets + new code issued → old password fails, new works → old code reuse fails → reset invalidates existing session → regenerate requires password and kills previous code → 5 wrong tries lock resets for 15 min even for the correct code. Test account deleted after.
