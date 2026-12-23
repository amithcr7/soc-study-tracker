import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

/* SOC Mission game: play like a real SOC analyst. One alert story, log
   evidence, 5 decisions, timer, attacker health, incident report at the end.
   Missions unlock one by one; best score + XP are saved on the server. */

interface Step {
  q: string;
  options: string[];
  correct: number;
  hint: string;
  why: string;
  consequence: string;
}
export interface Mission {
  id: string;
  glyph: string;
  title: string;
  difficulty: string;
  story: string;
  alert: string;
  logs: string[];
  mitre: string;
  summary: string;
  steps: Step[];
}

const st = (q: string, options: string[], correct: number, hint: string, why: string, consequence: string): Step =>
  ({ q, options, correct, hint, why, consequence });

export const MISSIONS: Mission[] = [
  {
    id: "brute-force", glyph: "🔐", title: "2 AM Brute-Force Attack", difficulty: "Easy",
    story: "It is 2 AM. An alert wakes you: somebody is trying many passwords on the admin account — and one just worked.",
    alert: "🚨 Many failed logins, then one success, for user admin.",
    logs: [
      "02:13:44  Event 4625  Failed login  user=admin  ip=185.220.14.9",
      "02:13:47  Event 4625  Failed login  user=admin  ip=185.220.14.9",
      "02:14:02  Event 4625  × 48 more failed logins, same IP",
      "02:15:10  Event 4624  SUCCESS login  user=admin  ip=185.220.14.9",
    ],
    mitre: "T1110 Brute Force",
    summary: "Attacker guessed the admin password after many tries and logged in at 2 AM from an unknown IP.",
    steps: [
      st("What is happening here?",
        ["Normal user forgot password", "Brute-force attack, and it worked", "A printer problem"], 1,
        "Look at the last line: after many failures, one SUCCESS.",
        "Many 4625 (failed) then 4624 (success) = the attacker is inside. This is not a normal user at 2 AM.",
        "⚠️ While you wait, the attacker is already logged in as admin."),
      st("What is your FIRST action?",
        ["Wait till morning", "Disable the admin account and block the attacker IP", "Restart the printer"], 1,
        "Contain first. Stop the attacker before you investigate.",
        "Disable the account + block the IP = containment. The attacker loses access now.",
        "⚠️ Attacker creates a backdoor user while you wait."),
      st("Next, what do you check?",
        ["What the attacker did after login: new users, processes, files", "Delete all the logs", "Nothing, it is finished"], 0,
        "Check Event 4720 (new user) and running processes.",
        "After a bad login, always check: new users, new services, strange processes, files taken.",
        "⚠️ A hidden backdoor stays and the attacker returns tomorrow."),
      st("You find a new user 'support2' created at 02:16. What now?",
        ["Leave it, maybe IT made it", "Disable/delete it and check where else it logged in", "Give it admin rights"], 1,
        "Nobody in IT creates users at 2:16 AM during an attack.",
        "It is a backdoor account. Remove it and hunt for its logins on other machines.",
        "⚠️ Attacker logs in again with support2 tonight."),
      st("How do you stop this next time?",
        ["Turn on MFA + account lockout after failed tries", "Make passwords shorter", "Remove all passwords"], 0,
        "Two simple controls stop password guessing.",
        "MFA means a guessed password is not enough. Lockout slows guessing to a stop.",
        "⚠️ Next week, the same attack works again."),
    ],
  },
  {
    id: "phishing", glyph: "🎣", title: "The Fake Invoice Email", difficulty: "Easy",
    story: "Finance got an email: 'Invoice overdue — pay now!' with an attachment. One user already opened it.",
    alert: "🚨 User opened a suspicious attachment from an outside email.",
    logs: [
      "From: billing@micros0ft-invoices.com  (note the zero!)",
      "Subject: URGENT invoice overdue — open attachment",
      "Attachment: Invoice.docm  (macro document)",
      "09:41  Word started PowerShell on PC-FINANCE-03",
    ],
    mitre: "T1566 Phishing",
    summary: "A fake invoice email tricked a user; the macro document ran PowerShell on the finance PC.",
    steps: [
      st("What is the biggest red flag in this email?",
        ["It says URGENT", "Sender is micros0ft with a zero, not microsoft", "It has a subject"], 1,
        "Read the sender domain letter by letter.",
        "micros0ft-invoices.com is a look-alike domain. Real Microsoft never sends from that.",
        "⚠️ More users open the same email."),
      st("Word started PowerShell. What does that mean?",
        ["Normal Word behaviour", "The macro is running code — likely malware", "The PC is updating"], 1,
        "Word should never start PowerShell by itself.",
        "Office starting PowerShell is a classic macro-malware sign. Treat the PC as infected.",
        "⚠️ Malware downloads more tools in the background."),
      st("First action for PC-FINANCE-03?",
        ["Isolate it from the network", "Let the user keep working", "Only delete the email"], 0,
        "Stop it talking to other PCs and the internet.",
        "Isolation (EDR isolate / unplug network) stops spread and data theft while you investigate.",
        "⚠️ Malware spreads to the file server."),
      st("What about the same email in other inboxes?",
        ["Nothing", "Search all mailboxes and delete/quarantine every copy", "Forward it to everyone as a warning with attachment"], 1,
        "One user opened it. Others may open it too.",
        "Purge the email everywhere and block the sender domain + attachment hash.",
        "⚠️ Two more users open it after lunch."),
      st("Best long-term fix?",
        ["Block macros from internet files + email filtering + user training", "Ban email in the office", "Tell users to be careful, nothing else"], 0,
        "Technology + training together.",
        "Block internet macros, filter look-alike domains, and teach users to report suspicious mail.",
        "⚠️ The same trick works again next month."),
    ],
  },
  {
    id: "ransomware", glyph: "🔒", title: "Files Are Being Encrypted", difficulty: "Medium",
    story: "Users report files renamed to .locked and a ransom note on screens. It is spreading PC to PC.",
    alert: "🚨 Mass file rename + ransom note on 3 PCs and rising.",
    logs: [
      "10:02  FILESERVER: 4,000 files renamed *.locked in 2 minutes",
      "10:03  Note found: README_PAY.txt — 'Pay 2 BTC in 48 hours'",
      "10:04  PC-SALES-07, PC-HR-02 also encrypting",
      "10:05  Shadow copies deleted: vssadmin delete shadows",
    ],
    mitre: "T1486 Data Encrypted for Impact",
    summary: "Ransomware is encrypting files and deleting shadow copies so recovery is hard.",
    steps: [
      st("What is your FIRST action?",
        ["Pay the ransom quickly", "Isolate infected PCs and the file server from the network", "Restart everything"], 1,
        "Stop the spread first. Every minute = more files lost.",
        "Isolation stops encryption spreading. Paying does not guarantee files back and funds crime.",
        "⚠️ 10 more PCs start encrypting."),
      st("Why did the attacker delete shadow copies?",
        ["To make the PC faster", "So you cannot easily restore files from snapshots", "By mistake"], 1,
        "Shadow copies are Windows' built-in restore points.",
        "Deleting them removes easy recovery. That is why offline backups matter.",
        "⚠️ Recovery options keep shrinking."),
      st("How do you recover the files?",
        ["Restore from clean offline/immutable backups after removing malware", "Pay and hope", "Rename .locked files back"], 0,
        "Renaming does not decrypt. Only clean backups or keys work.",
        "Clean, tested, offline backups are the real cure. Restore only after the network is clean.",
        "⚠️ Restoring onto infected PCs encrypts the backups too."),
      st("Before restoring, what must you find?",
        ["How the attacker got in (entry point) and close it", "The attacker's home address", "Nothing"], 0,
        "If the door stays open, they return.",
        "Find entry: phishing, exposed RDP, weak VPN password… then close it and reset passwords.",
        "⚠️ Attacker returns during restore."),
      st("Who do you inform, and when?",
        ["Management + incident team now; legal/insurance as per policy", "Nobody, hide it", "Only the users, next week"], 0,
        "Ransomware is a business crisis, not only IT.",
        "Early escalation brings decisions, legal duties, and help. Hiding it makes it worse.",
        "⚠️ Leadership hears it from customers first."),
    ],
  },
  {
    id: "malware-c2", glyph: "🦠", title: "The PC That Calls Home", difficulty: "Medium",
    story: "One PC sends a small message to the same strange server every 60 seconds, day and night.",
    alert: "🚨 Regular beaconing to an unknown external IP.",
    logs: [
      "PC-DEV-11 → 45.155.204.17:4444  every 60s, 512 bytes",
      "Process: C:\\Users\\Public\\update.exe (not signed)",
      "DNS: update-check.xyz — domain registered 2 days ago",
      "No user activity at night, traffic continues",
    ],
    mitre: "T1071 Application Layer Protocol (C2)",
    summary: "Malware on the PC is beaconing to a command-and-control (C2) server for instructions.",
    steps: [
      st("Why is 'every 60 seconds' suspicious?",
        ["PCs love routine", "Regular beaconing is how malware asks its boss for orders", "It is Windows Update"], 1,
        "Humans are irregular. Malware timers are regular.",
        "Fixed-interval small traffic to a new domain = C2 beaconing until proven otherwise.",
        "⚠️ Malware receives new instructions."),
      st("First action?",
        ["Isolate PC-DEV-11 and block the IP/domain at the firewall", "Delete update.exe only", "Ignore, traffic is small"], 0,
        "Cut the phone line and quarantine the PC.",
        "Isolate + block C2 everywhere, so no other PC can use it either.",
        "⚠️ Attacker orders data theft tonight."),
      st("What do you hunt for next?",
        ["Other PCs talking to the same IP/domain or running update.exe", "Who sits near PC-DEV-11", "The office Wi-Fi password"], 0,
        "One infected PC often means more.",
        "Search proxy/DNS/EDR logs for the same indicators across all machines.",
        "⚠️ A second infected PC stays hidden."),
      st("The file is in C:\\Users\\Public and unsigned. Why does that matter?",
        ["Public folder is pretty", "Real software installs in Program Files and is signed; Public is a malware hiding spot", "It does not matter"], 1,
        "Location + no signature = red flags together.",
        "Unsigned binaries in user-writable folders are a top malware sign.",
        "⚠️ You whitelist the malware by mistake."),
      st("After cleaning, how do you confirm it is gone?",
        ["Watch for beaconing to stop and no new strange processes; reimage if unsure", "The user says it feels fine", "Delete the alert"], 0,
        "Trust logs, not feelings.",
        "Monitor traffic/processes. For serious malware, reimaging the PC is safest.",
        "⚠️ Malware restarts after reboot."),
    ],
  },
  {
    id: "insider-theft", glyph: "🕵️", title: "The Leaving Employee", difficulty: "Medium",
    story: "An employee who resigned yesterday uploaded 2 GB of customer data to a personal drive at midnight.",
    alert: "🚨 Large upload to personal cloud storage by a leaving employee.",
    logs: [
      "23:58  user=ravi.k  upload 2.1 GB → drive.personal-cloud.example",
      "Files: customers_2026.xlsx, price_list.xlsx, source_backup.zip",
      "HR note: ravi.k last working day was yesterday",
      "Normal uploads for this user: < 50 MB/day",
    ],
    mitre: "T1567 Exfiltration Over Web Service",
    summary: "A leaving employee copied company data to personal storage outside working hours.",
    steps: [
      st("What makes this alert serious?",
        ["Uploads are always bad", "Leaving employee + midnight + 2 GB company data to personal drive", "Excel files are dangerous"], 1,
        "Combine who, when, how much, and where.",
        "Context is everything: resignation + huge upload + personal destination = likely data theft.",
        "⚠️ More data leaves before morning."),
      st("First action?",
        ["Disable the account and block the upload destination", "Call and warn him first", "Wait for HR next week"], 0,
        "Stop more loss first, talk later.",
        "Disable access and block the destination, then involve HR/legal with evidence preserved.",
        "⚠️ He deletes the evidence and uploads more."),
      st("What must you protect carefully?",
        ["Evidence: logs, file list, timestamps — do not delete or edit", "His feelings only", "The office printer"], 0,
        "This may become an HR/legal case.",
        "Preserve logs and a timeline exactly as found. Chain of evidence matters.",
        "⚠️ Without evidence, the company cannot act."),
      st("Who should be involved?",
        ["HR + legal + management, quietly", "Whole office on group chat", "Nobody"], 0,
        "Insider cases need HR/legal, not gossip.",
        "Quiet escalation protects the investigation and the company legally.",
        "⚠️ Rumours spread and evidence is lost."),
      st("Best prevention for next time?",
        ["DLP rules, block personal uploads, remove access on last day, alert on big uploads", "Ban all Excel files", "Trust everyone fully"], 0,
        "Process + technology.",
        "Offboarding checklist + DLP + upload alerts catch this early next time.",
        "⚠️ The next leaving employee does the same."),
    ],
  },
  {
    id: "suspicious-powershell", glyph: "💻", title: "Encoded PowerShell", difficulty: "Hard",
    story: "EDR alert: PowerShell ran a long encoded command and downloaded a file from the internet.",
    alert: "🚨 powershell -enc <long base64> with download behaviour.",
    logs: [
      "powershell.exe -nop -w hidden -enc aQBmACgA...",
      "Parent process: WINWORD.EXE",
      "Download: hxxp://185.220.14.9/payload.ps1",
      "Then: new scheduled task 'UpdateCheck' created",
    ],
    mitre: "T1059.001 PowerShell",
    summary: "A Word macro launched hidden encoded PowerShell, downloaded a payload, and made a scheduled task to survive reboot.",
    steps: [
      st("Why is -enc (encoded) + hidden window suspicious?",
        ["Admins always hide windows", "Encoding hides the real command from eyes and simple filters", "It makes PowerShell faster"], 1,
        "Attackers hide. Admins usually do not need to.",
        "Encoded + hidden + Word parent = attack pattern, not normal admin work.",
        "⚠️ Payload runs unseen."),
      st("First action?",
        ["Isolate the PC and kill the PowerShell process", "Run the command again to see", "Ignore, PowerShell is a Microsoft tool"], 0,
        "Contain, then analyse the decoded command safely.",
        "Isolate + kill process. Decode the base64 offline for investigation — never re-run it.",
        "⚠️ Scheduled task restarts the malware."),
      st("What is the scheduled task 'UpdateCheck' for?",
        ["Real Windows updates", "Persistence — malware restarts after reboot/login", "Backup"], 1,
        "Attackers want to survive a restart.",
        "That is persistence. Remove the task and hunt for other persistence (Run keys, services).",
        "⚠️ Cleaning today, infected again tomorrow."),
      st("What else do you check on this PC?",
        ["Downloaded files, new users, network connections, other persistence", "Wallpaper settings", "Nothing else"], 0,
        "One alert is rarely the whole story.",
        "Full triage: files, connections, accounts, persistence, and similar alerts on other PCs.",
        "⚠️ A second backdoor remains."),
      st("Good detection idea for next time?",
        ["Alert when Office apps start PowerShell/cmd", "Ban PowerShell for everyone including admins", "Delete EDR"], 0,
        "Parent-child process rules are powerful.",
        "Word → PowerShell should almost never happen. Alert/block that chain.",
        "⚠️ Same macro works on the next user."),
    ],
  },
  {
    id: "cloud-iam", glyph: "☁️", title: "Cloud Keys in the Wild", difficulty: "Hard",
    story: "AWS alert: a developer's access key, leaked in a public GitHub repo, is creating new admin users.",
    alert: "🚨 CloudTrail: CreateUser + AttachUserPolicy (AdministratorAccess) from a strange country.",
    logs: [
      "03:12  CloudTrail CreateUser 'backup-admin' ip=91.240.118.5 (foreign)",
      "03:13  AttachUserPolicy AdministratorAccess → backup-admin",
      "03:14  CreateAccessKey for backup-admin",
      "Key used: AKIA...DEV7 — found in public GitHub yesterday",
    ],
    mitre: "T1078.004 Cloud Accounts",
    summary: "A leaked AWS access key was used from abroad to create a new admin user with its own key.",
    steps: [
      st("First action?",
        ["Disable/delete the leaked key and the new admin user + its key", "Email the developer and wait", "Watch for a few days"], 0,
        "Kill the attacker's access first — both doors.",
        "Disable leaked key, delete backup-admin and its access key. Then investigate.",
        "⚠️ Attacker launches crypto miners on your bill."),
      st("Why is creating a NEW admin user a classic attacker move?",
        ["They like new names", "Persistence: even if you kill the leaked key, their user stays", "AWS requires it"], 1,
        "Think: what survives your cleanup?",
        "A new admin identity is cloud persistence. Hunt for all new users/keys/policies.",
        "⚠️ You celebrate, attacker logs in again."),
      st("What do you check in CloudTrail next?",
        ["Everything that key/user did: instances, S3 reads, policy changes", "Only login times", "Nothing"], 0,
        "Assume the worst until logs prove otherwise.",
        "Full activity review: data access, new resources, regions, and cost spikes.",
        "⚠️ Stolen S3 data goes unnoticed."),
      st("How did this start, and the fix?",
        ["Key leaked in GitHub → remove secret, rotate keys, use short-lived credentials + MFA", "AWS is unsafe, leave cloud", "Make keys longer"], 0,
        "Secrets in code are public secrets.",
        "Never commit keys. Use IAM roles/short-lived tokens, secret scanning, and MFA.",
        "⚠️ Next repo leaks the next key."),
      st("How do you detect this faster next time?",
        ["Alerts on CreateUser/admin policy + impossible-travel + GuardDuty", "Check bill once a year", "Ask developers to be careful only"], 0,
        "CloudTrail alerts are your SOC eyes in cloud.",
        "Alert on identity changes and strange locations; GuardDuty finds leaked-key use.",
        "⚠️ Attacker enjoys a full quiet weekend."),
    ],
  },
  {
    id: "web-sqli", glyph: "🌐", title: "Attack on the Website", difficulty: "Hard",
    story: "The company website login page is receiving strange requests with SQL code inside them.",
    alert: "🚨 WAF: SQL injection attempts on /login, then one success response.",
    logs: [
      "GET /login?user=' OR '1'='1 --   → 403 blocked",
      "GET /login?user=admin'--          → 403 blocked",
      "POST /search q=' UNION SELECT password FROM users -- → 200 OK, 48 KB",
      "Then: admin login from same IP 103.75.201.4",
    ],
    mitre: "T1190 Exploit Public-Facing Application",
    summary: "SQL injection on the search page returned user data, followed by an admin login from the attacker IP.",
    steps: [
      st("What is SQL injection?",
        ["A faster database", "Attacker puts SQL code in input so the database obeys them", "A type of backup"], 1,
        "Input becomes a command.",
        "Unsanitised input lets attackers read/change the database — here, user passwords.",
        "⚠️ Whole user table is downloaded."),
      st("First actions?",
        ["Block attacker IP, force admin password reset, take vulnerable page offline/fix", "Ignore, WAF blocked some", "Delete the website"], 0,
        "Contain + protect accounts + close the hole.",
        "Block IP, reset exposed passwords, and fix/disable the vulnerable search until patched.",
        "⚠️ Attacker logs in as admin again."),
      st("The UNION SELECT returned 48 KB. What do you assume?",
        ["Nothing leaked", "User data/passwords may be stolen — treat as breach", "It was a big search result"], 1,
        "48 KB from a password query is not normal.",
        "Assume breach: check DB logs, force password resets, inform management/legal as needed.",
        "⚠️ Stolen passwords are tried on other sites."),
      st("Real fix in code?",
        ["Parameterized queries / prepared statements + input validation", "Hide the search box", "Longer passwords only"], 0,
        "Never build SQL by joining user input.",
        "Prepared statements make input data, never code. WAF is a seatbelt, not the fix.",
        "⚠️ Next attacker uses a new payload."),
      st("What else do you hunt?",
        ["Other injection tries, web shells, new admin accounts, data downloads", "Website colour scheme", "Nothing"], 0,
        "Attackers rarely stop at one step.",
        "Check for web shells, persistence, and exfiltration across web + DB logs.",
        "⚠️ A web shell gives full server control."),
    ],
  },
];

const gradeOf = (score: number) => (score >= 90 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : "C");
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function MissionHomeCard(props: { token: string; onOpen: () => void }) {
  const q = useQuery({ queryKey: ["missions", props.token], queryFn: () => api.getMissions({ token: props.token }) });
  const done = q.data?.completedCount ?? 0;
  const total = q.data?.total ?? MISSIONS.length;
  const next = MISSIONS.find((m) => !(q.data?.results ?? []).some((r) => r.missionId === m.id));
  return (
    <button type="button" onClick={props.onOpen} aria-label="Open SOC Mission game"
      className="mt-4 block w-full rounded-3xl bg-gradient-to-br from-[#0b1e3a] via-[#1e1b4b] to-[#6d28d9] p-5 text-left text-white ring-1 ring-[var(--border)]">
      <span className="flex items-center justify-between gap-3">
        <span className="text-lg font-bold">🚨 SOC Missions</span>
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{done}/{total} done</span>
      </span>
      <span className="mt-1 block text-sm text-white/85">
        Play like a real SOC analyst: alert, logs, 5 decisions, timer, incident report.
        {next ? ` Next: ${next.glyph} ${next.title}.` : " All missions complete — replay for grade S!"}
      </span>
      <span className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-sm font-bold text-[#1e1b4b]">
        {done === 0 ? "Start Mission 1 ▶" : "Continue missions ▶"}
      </span>
    </button>
  );
}

export function MissionsTab(props: { token: string; onNotice: (m: string) => void; onChanged: () => void }) {
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["missions", props.token], queryFn: () => api.getMissions({ token: props.token }) });
  const [mission, setMission] = useState<Mission | null>(null);
  const [phase, setPhase] = useState<"list" | "brief" | "play" | "report">("list");
  const [stepIdx, setStepIdx] = useState(0);
  const [wrongs, setWrongs] = useState(0); // wrongs on current step
  const [totalWrongs, setTotalWrongs] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [disabledOpts, setDisabledOpts] = useState<Set<number>>(new Set());
  const [showHint, setShowHint] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [report, setReport] = useState<{ grade: string; xpAwarded: number; firstCompletion: boolean; bestScore: number } | null>(null);
  const submittedRef = useRef(false);

  const results = new Map((q.data?.results ?? []).map((r) => [r.missionId, r]));
  const unlocked = new Set(q.data?.unlockedIds ?? [MISSIONS[0]?.id ?? ""]);
  const completedCount = q.data?.completedCount ?? 0;

  /* Pause-safe timer: counts ticks, not wall clock, so pausing or a sleeping
     tab never jumps the clock. */
  useEffect(() => {
    if (phase !== "play" || paused) return;
    const t = window.setInterval(() => {
      setElapsed((e) => e + 1);
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, paused]);

  const start = (m: Mission) => {
    setMission(m); setPhase("brief");
    setStepIdx(0); setWrongs(0); setTotalWrongs(0); setScore(0);
    setFeedback(null); setDisabledOpts(new Set()); setShowHint(false);
    setSecondsLeft(300); setElapsed(0); setPaused(false); setReport(null);
    submittedRef.current = false;
    window.scrollTo({ top: 0 });
  };

  const finish = async (finalScore: number) => {
    if (!mission || submittedRef.current) return;
    submittedRef.current = true;
    setPhase("report");
    try {
      const res = await api.submitMission({
        token: props.token, missionId: mission.id as never,
        score: finalScore, timeSeconds: elapsed,
      });
      setReport(res);
      if (res.xpAwarded > 0) props.onNotice(`🚨 Mission complete! Grade ${res.grade} · +${res.xpAwarded} XP`);
      await queryClient.invalidateQueries({ queryKey: ["missions"] });
      props.onChanged();
    } catch (e) {
      props.onNotice(e instanceof Error ? e.message : "Could not save mission result.");
    }
  };

  const pick = (idx: number) => {
    if (!mission || feedback?.ok || paused) return;
    const step = mission.steps[stepIdx];
    if (!step) return;
    if (idx === step.correct) {
      const pts = wrongs === 0 ? 20 : wrongs === 1 ? 12 : 6;
      setScore((s) => s + pts);
      setFeedback({ ok: true, text: `✅ Correct! +${pts} points. ${step.why}` });
    } else {
      setWrongs((w) => w + 1);
      setTotalWrongs((w) => w + 1);
      setDisabledOpts((d) => new Set(d).add(idx));
      setFeedback({ ok: false, text: `❌ Not that one. ${step.consequence} Try again — hint is below if you need it.` });
    }
  };

  const nextStep = () => {
    if (!mission) return;
    if (stepIdx + 1 >= mission.steps.length) { void finish(score); return; }
    setStepIdx(stepIdx + 1); setWrongs(0); setFeedback(null);
    setDisabledOpts(new Set()); setShowHint(false);
  };

  if (phase === "list" || !mission) {
    return (
      <section className="mt-6">
        <h2 className="text-2xl font-bold">🚨 SOC Missions</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Play like a real SOC analyst. Read the alert and logs, make 5 decisions, beat the timer,
          get an incident report. Missions unlock one by one. <b>{completedCount}/{MISSIONS.length} completed.</b>
        </p>
        {q.isPending && <p className="py-8 text-center text-[var(--dim)]">Loading missions…</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {MISSIONS.map((m, i) => {
            const r = results.get(m.id);
            const open = unlocked.has(m.id);
            return (
              <button key={m.id} type="button" disabled={!open}
                aria-label={open ? `Start mission ${i + 1}: ${m.title}` : `Mission ${i + 1} locked: finish the mission before it`}
                onClick={() => start(m)}
                className={`rounded-3xl p-4 text-left ring-1 ring-[var(--border)] ${open ? "bg-[var(--surface)] hover:ring-[var(--accent)]" : "bg-[var(--surface)] opacity-50"}`}>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-2xl" aria-hidden="true">{open ? m.glyph : "🔒"}</span>
                  <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold">
                    {r ? `Grade ${r.bestGrade} · ${r.bestScore}/100` : open ? m.difficulty : "Locked"}
                  </span>
                </span>
                <span className="mt-2 block font-bold">Mission {i + 1}: {m.title}</span>
                <span className="mt-1 block text-sm text-[var(--dim)]">
                  {open ? m.story : "Finish the mission before this one to unlock."}
                </span>
                {r && <span className="mt-2 block text-xs font-semibold text-[var(--green)]">✅ Completed · {r.attempts} attempt{r.attempts === 1 ? "" : "s"} · replay for a better grade</span>}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const attackerHealth = Math.max(0, 100 - stepIdx * 20 - (feedback?.ok ? 20 : 0));
  const attackerProgress = Math.min(100, totalWrongs * 12 + Math.max(0, Math.floor(elapsed / 60)) * 5);

  if (phase === "brief") {
    return (
      <section className="mt-6 rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[var(--border)]">
        <p className="font-mono text-xs tracking-widest text-cyan-300">SOC MISSION · {mission.difficulty.toUpperCase()} · 5 MINUTES</p>
        <h2 className="mt-2 text-2xl font-bold">{mission.glyph} {mission.title}</h2>
        <p className="mt-2 text-white/90">{mission.story}</p>
        <p className="mt-3 rounded-xl bg-red-500/15 px-3 py-2 font-semibold text-red-200">{mission.alert}</p>
        <div className="mt-3 overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-xs leading-6 text-emerald-200">
          {mission.logs.map((l) => <div key={l} className="whitespace-nowrap">{l}</div>)}
        </div>
        <p className="mt-3 text-sm text-white/80">5 decisions. Correct first try = 20 points. Wrong choice: attacker moves forward, but you can retry the step. Grade S needs 90+.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setPhase("play")}
            className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">▶ Start mission</button>
          <button type="button" onClick={() => setPhase("list")}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">← All missions</button>
        </div>
      </section>
    );
  }

  if (phase === "report") {
    const grade = report?.grade ?? gradeOf(score);
    const nextMission = MISSIONS[MISSIONS.findIndex((m) => m.id === mission.id) + 1];
    return (
      <section className="mt-6 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]" aria-label="Incident report">
        <p className="font-mono text-xs tracking-widest text-[var(--accent)]">📋 INCIDENT REPORT</p>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <span className={`flex h-20 w-20 items-center justify-center rounded-full text-4xl font-black ring-4 ${grade === "S" ? "text-amber-500 ring-amber-400" : "text-[var(--accent)] ring-[var(--accent)]"}`}>{grade}</span>
          <div>
            <h2 className="text-xl font-bold">{mission.glyph} {mission.title} — complete!</h2>
            <p className="text-sm text-[var(--dim)]">Score <b>{score}/100</b> · Time <b>{fmtTime(elapsed)}</b> · Wrong choices <b>{totalWrongs}</b>
              {report && <> · Best <b>{report.bestScore}/100</b></>}
              {report && report.xpAwarded > 0 && <> · <b className="text-[var(--green)]">+{report.xpAwarded} XP</b></>}
              {report && !report.firstCompletion && <> · replay, XP already earned</>}
            </p>
          </div>
        </div>
        <h3 className="mt-4 font-bold">What happened</h3>
        <p className="text-sm text-[var(--dim)]">{mission.summary}</p>
        <p className="mt-2 text-sm"><b>MITRE ATT&CK:</b> {mission.mitre}</p>
        <h3 className="mt-4 font-bold">Correct analyst actions</h3>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-[var(--dim)]">
          {mission.steps.map((s) => <li key={s.q}>{s.options[s.correct]}</li>)}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          {nextMission && (
            <button type="button" onClick={() => start(nextMission)}
              className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
              Next mission: {nextMission.title} ▶
            </button>
          )}
          <button type="button" onClick={() => start(mission)}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-[var(--border)]">↻ Replay for grade S</button>
          <button type="button" onClick={() => setPhase("list")}
            className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-[var(--border)]">All missions</button>
        </div>
      </section>
    );
  }

  const step = mission.steps[stepIdx];
  return (
    <section className="mt-6 rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[var(--border)]" aria-label={`Mission: ${mission.title}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>🚨 {mission.title}</b>
        <span className={`font-mono font-bold ${secondsLeft < 60 ? "text-red-300" : "text-cyan-200"}`}>
          ⏱ {secondsLeft >= 0 ? fmtTime(secondsLeft) : `+${fmtTime(-secondsLeft)} overtime`}
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-xs font-semibold sm:grid-cols-2">
        <div>
          <span>🛡️ Attacker health {attackerHealth}%</span>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-gradient-to-r from-red-500 to-orange-400 transition-all" style={{ width: `${attackerHealth}%` }} />
          </div>
        </div>
        <div>
          <span>⚠️ Attacker progress {attackerProgress}%</span>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-gradient-to-r from-amber-400 to-red-500 transition-all" style={{ width: `${attackerProgress}%` }} />
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-white/70">Step {stepIdx + 1}/5 · Score {score} points · Wrong choices {totalWrongs}</p>
      <div className="mt-3 overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-xs leading-6 text-emerald-200">
        {mission.logs.map((l) => <div key={l} className="whitespace-nowrap">{l}</div>)}
      </div>
      {paused ? (
        <div className="mt-5 text-center">
          <p className="text-lg font-bold">⏸ Paused</p>
          <p className="text-sm text-white/70">Timer is stopped. Take a breath, analyst.</p>
          <button type="button" onClick={() => setPaused(false)}
            className="mt-3 min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">▶ Resume</button>
        </div>
      ) : step && (
        <>
          <h3 className="mt-4 text-lg font-bold">{step.q}</h3>
          <div className="mt-3 grid gap-2">
            {step.options.map((opt, i) => (
              <button key={opt} type="button" disabled={disabledOpts.has(i) || feedback?.ok}
                onClick={() => pick(i)}
                className={`min-h-12 rounded-xl px-4 py-3 text-left font-semibold ring-1 ring-white/25 ${disabledOpts.has(i) ? "bg-red-500/20 opacity-50 line-through" : feedback?.ok && i === step.correct ? "bg-emerald-500/30" : "bg-white/10 hover:bg-white/20"}`}>
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-semibold ${feedback.ok ? "bg-emerald-500/20 text-emerald-200" : "bg-red-500/20 text-red-200"}`}>
              {feedback.text}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {feedback?.ok ? (
              <button type="button" onClick={nextStep}
                className="min-h-12 rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
                {stepIdx + 1 >= mission.steps.length ? "Finish — incident report 📋" : "Next step ▶"}
              </button>
            ) : (
              <button type="button" onClick={() => setShowHint(true)}
                className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">💡 Hint</button>
            )}
            <button type="button" onClick={() => setPaused(true)}
              className="min-h-12 rounded-full px-5 py-3 font-semibold ring-1 ring-white/40">⏸ Pause</button>
            <button type="button" onClick={() => setPhase("list")}
              className="min-h-12 rounded-full px-5 py-3 font-semibold text-white/70">Quit mission</button>
          </div>
          {showHint && !feedback?.ok && <p className="mt-2 text-sm text-cyan-200">💡 {step.hint}</p>}
        </>
      )}
    </section>
  );
}
