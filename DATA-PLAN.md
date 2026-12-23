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
