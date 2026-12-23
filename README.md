# SOC Study Tracker

A personal SOC Analyst learning platform built for a 3+ hours/day study plan.

## What's inside

- **99 lessons across 14 weeks** — Foundation (Weeks 1-5) → Core (6-12) → Advanced (13-14)
- Every lesson in **simple English**: "Explain like I'm new" summary, real-life example, hard-words glossary, key concepts, worked examples/commands, step-by-step hands-on lab, quiz + interview question with hint and model answer
- **Advanced topics**: threat hunting, detection engineering, Sigma rules, YARA, malware analysis, DFIR, AD attack detection (Kerberoasting, Pass-the-Hash, DCSync, Golden Ticket), EDR investigation, cloud IR (AWS/Azure)
- **Practice tab**: log-triage simulator, MCQ quiz, flashcards, match-the-port game, OSI layer explorer
- **Built-in terminals**: simulated Linux, Windows PowerShell, and SIEM (Splunk SPL + Sentinel KQL) terminals with 24 guided missions following one attack story (brute-force → backdoor user → crypto miner)
- **Tracker**: daily 3.5-hour mission (90m Learn + 90m Lab + 30m Revise), focus timer, streaks, session log, revision notes

## Tech

TypeScript + React client, TypeScript server actions, SQLite (Drizzle migrations in `drizzle/`).

Note: banner images (`client/src/assets/*.webp`) are not included in this repo snapshot.
