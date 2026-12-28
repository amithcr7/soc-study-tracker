// Built-in practice terminals: Linux, Windows PowerShell, and a SIEM
// (Splunk SPL + Microsoft Sentinel KQL) query terminal. Everything is
// simulated in the browser with practice data — no real shell ever runs.
// Simple English first, technical words second, like the rest of the course.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

export type TerminalKind = "linux" | "windows" | "siem";

interface OutLine {
  text: string;
  tone?: "cmd" | "out" | "err" | "ok" | "dim" | "head";
}

interface Mission {
  id: string;
  kind: TerminalKind;
  title: string;
  goal: string;
  hint: string;
  explain: string;
  /** Command missions: true when a typed command + its output solve it. */
  check?: (cmd: string, output: string) => boolean;
  /** Answer missions: acceptable typed answers (compared loosely). */
  answer?: string[];
  answerLabel?: string;
  /** For SIEM missions, which query language the mission teaches. */
  mode?: "spl" | "kql";
}

/** Which terminal fits a lesson, for the "practise here" card in lessons. */
export function terminalForTopic(topicId: string): { kind: TerminalKind; label: string; why: string } | null {
  const m = /^w(\d+)t(\d+)$/.exec(topicId);
  if (!m) return null;
  const week = Number(m[1]);
  if (week === 3) return { kind: "linux", label: "Linux terminal", why: "Type the Linux commands from this lesson in a safe practice terminal — same commands, practice data, nothing can break." };
  if (week === 4) return { kind: "windows", label: "PowerShell terminal", why: "Practise the Windows commands and Event IDs from this lesson in a safe practice terminal with sample logs." };
  if (week === 7) return { kind: "siem", label: "SIEM query terminal (Splunk SPL)", why: "Write real SPL searches on practice log data and see result rows instantly — no Splunk install needed." };
  if (week === 8) return { kind: "siem", label: "SIEM query terminal (Sentinel KQL)", why: "Write real KQL queries on practice log data and see result rows instantly — no Azure account needed." };
  if (week === 1 || week === 2) return { kind: "linux", label: "Linux terminal", why: "See ports and connections with ss and netstat in a safe practice terminal." };
  if (week === 9) return { kind: "linux", label: "Linux terminal", why: "Warm up the Linux log commands you will use in your Wazuh home lab." };
  if (week === 13) return { kind: "siem", label: "SIEM query terminal", why: "Turn the detection ideas from this lesson into SPL and KQL queries on practice data." };
  if (week === 14) return { kind: "windows", label: "PowerShell terminal", why: "Practise hunting Windows Event IDs (4624, 4625, 4720) in a safe practice terminal." };
  return null;
}

/* ------------------------------- helpers -------------------------------- */

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Split a command into words, keeping "quoted text" and 'quoted text' together. */
function tokenize(input: string): string[] {
  const tokens: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input)) !== null) {
    tokens.push(m[1] ?? m[2] ?? m[3] ?? "");
  }
  return tokens;
}

function suggest(word: string, known: string[]): string | null {
  const w = word.toLowerCase();
  const near = known.find((k) => k.toLowerCase().startsWith(w.slice(0, 3)) && w.length >= 3);
  if (near) return near;
  let best: string | null = null;
  let bestScore = 3;
  for (const k of known) {
    const a = w;
    const b = k.toLowerCase();
    const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = dp[0] ?? 0;
      dp[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cur = dp[j] ?? 0;
        dp[j] = Math.min(cur + 1, (dp[j - 1] ?? 0) + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
      }
    }
    const score = dp[b.length] ?? 99;
    if (score < bestScore) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

const out = (text: string): OutLine => ({ text, tone: "out" });
const dim = (text: string): OutLine => ({ text, tone: "dim" });
const err = (text: string): OutLine => ({ text, tone: "err" });
const okLine = (text: string): OutLine => ({ text, tone: "ok" });
const head = (text: string): OutLine => ({ text, tone: "head" });
const lines = (text: string): OutLine[] => text.split("\n").map(out);

/** Pad rows into a simple aligned text table. */
function table(headers: string[], rows: string[][]): OutLine[] {
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => (r[i] ?? "").length)),
  );
  const fmt = (cells: string[]) =>
    cells.map((c, i) => c.padEnd(widths[i] ?? c.length)).join("  ").trimEnd();
  return [head(fmt(headers)), dim(widths.map((w) => "-".repeat(w)).join("  ")), ...rows.map((r) => out(fmt(r)))];
}

/* ----------------------------- Linux terminal ---------------------------- */

const ATTACKER_IP = "185.220.14.9";

function buildAuthLog(): string {
  const rows: string[] = [
    "Dec 23 08:02:11 soc-lab sshd[812]: Accepted password for amith from 192.168.1.10 port 51022 ssh2",
    "Dec 23 08:02:12 soc-lab sshd[812]: pam_unix(sshd:session): session opened for user amith by (uid=0)",
    "Dec 23 08:15:40 soc-lab sudo:    amith : TTY=pts/0 ; PWD=/home/amith ; USER=root ; COMMAND=/usr/bin/apt update",
    "Dec 23 08:15:41 soc-lab sudo: pam_unix(sudo:session): session opened for user root by amith(uid=1000)",
  ];
  const failed: [string, string, string][] = [
    ["02:11:03", "admin", ATTACKER_IP],
    ["02:11:19", "admin", ATTACKER_IP],
    ["02:11:35", "root", ATTACKER_IP],
    ["02:11:52", "admin", ATTACKER_IP],
    ["02:12:08", "admin", ATTACKER_IP],
    ["02:12:24", "support2", ATTACKER_IP],
    ["02:12:41", "admin", ATTACKER_IP],
    ["02:12:57", "root", ATTACKER_IP],
    ["02:13:14", "admin", ATTACKER_IP],
    ["02:13:31", "admin", ATTACKER_IP],
    ["02:13:47", "root", ATTACKER_IP],
    ["02:14:04", "admin", ATTACKER_IP],
    ["02:14:21", "admin", ATTACKER_IP],
    ["03:40:10", "amith", "45.155.204.17"],
    ["03:40:26", "amith", "45.155.204.17"],
  ];
  // Night-time attack lines come first in time order in a real file; keep the
  // morning lines after them so tail shows the newest activity.
  const attack = failed.map(
    ([time, user, ip], i) =>
      `Dec 23 ${time} soc-lab sshd[${900 + i}]: Failed password for ${user} from ${ip} port ${51200 + i * 7} ssh2`,
  );
  attack.push(
    `Dec 23 02:14:39 soc-lab sshd[940]: Accepted password for admin from ${ATTACKER_IP} port 51310 ssh2`,
    "Dec 23 02:14:40 soc-lab sshd[940]: pam_unix(sshd:session): session opened for user admin by (uid=0)",
    "Dec 23 02:16:02 soc-lab useradd[955]: new user: name=support2, UID=1001, GID=1001, home=/home/support2",
    "Dec 23 02:16:20 soc-lab usermod[960]: add 'support2' to group 'sudo'",
  );
  return [...attack, ...rows].join("\n");
}

const AUTH_LOG = buildAuthLog();
const FAILED_COUNT = AUTH_LOG.split("\n").filter((l) => l.includes("Failed password")).length;

interface FsNode {
  dir: boolean;
  content?: string;
  mode: string;
  owner: string;
}

type Fs = Record<string, FsNode>;

function initialFs(): Fs {
  const d = (mode = "drwxr-xr-x", owner = "root"): FsNode => ({ dir: true, mode, owner });
  const f = (content: string, mode = "-rw-r--r--", owner = "amith"): FsNode => ({ dir: false, content, mode, owner });
  return {
    "/": d(),
    "/home": d(),
    "/home/amith": d("drwxr-x---", "amith"),
    "/home/amith/.bashrc": f("# practice bashrc\nexport EDITOR=nano\nalias ll='ls -la'\n"),
    "/home/amith/notes.txt": f(
      "SOC study notes\n- Ports: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 3389 RDP\n- Event IDs: 4624 success logon, 4625 failed logon, 4720 user created\n- Rule: strange time + strange place + strange action = investigate\n",
    ),
    "/home/amith/scripts": d("drwxr-xr-x", "amith"),
    "/home/amith/scripts/check_logs.sh": f(
      "#!/bin/bash\n# Count failed logins in the auth log\ngrep -c \"Failed password\" /var/log/auth.log\n",
      "-rw-r--r--",
    ),
    "/etc": d(),
    "/etc/passwd": f(
      "root:x:0:0:root:/root:/bin/bash\namith:x:1000:1000:Amith:/home/amith:/bin/bash\nsupport2:x:1001:1001::/home/support2:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\n",
      "-rw-r--r--",
      "root",
    ),
    "/etc/hosts": f("127.0.0.1 localhost\n192.168.1.10 soc-lab\n192.168.1.1 router\n", "-rw-r--r--", "root"),
    "/etc/shadow": f("root:!:19900:0:99999:7:::\namith:$6$practicehashonly:19900:0:99999:7:::\n", "-rw-r-----", "root"),
    "/var": d(),
    "/var/log": d("drwxrwxr-x", "root"),
    "/var/log/auth.log": f(AUTH_LOG + "\n", "-rw-r-----", "root"),
    "/var/log/syslog": f(
      "Dec 23 02:10:01 soc-lab CRON[700]: (root) CMD (run-parts /etc/cron.hourly)\nDec 23 02:15:44 soc-lab kernel: [UFW BLOCK] IN=eth0 SRC=185.220.14.9 DST=192.168.1.10 DPT=23\nDec 23 08:00:01 soc-lab systemd[1]: Started Daily apt download activities.\nDec 23 08:05:12 soc-lab nginx: 192.168.1.10 - - \"GET / HTTP/1.1\" 200 612\n",
      "-rw-r-----",
      "root",
    ),
    "/var/log/nginx": d("drwxr-xr-x", "root"),
    "/var/log/nginx/access.log": f(
      '192.168.1.10 - - [23/Dec:08:05:12 +0530] "GET / HTTP/1.1" 200 612\n185.220.14.9 - - [23/Dec:02:17:03 +0530] "GET /wp-admin HTTP/1.1" 404 153\n185.220.14.9 - - [23/Dec:02:17:09 +0530] "POST /login HTTP/1.1" 401 128\n',
      "-rw-r-----",
      "root",
    ),
    "/tmp": d("drwxrwxrwt", "root"),
    "/tmp/.x": d("drwxr-xr-x", "www-data"),
    "/tmp/.x/miner": f("(binary file — a crypto miner someone hid here)\n", "-rwxr-xr-x", "www-data"),
    "/var/www": d(),
    "/var/www/html": d(),
    "/var/www/html/index.html": f("<h1>SOC practice server</h1>\n", "-rw-r--r--", "root"),
  };
}

interface LinuxState {
  cwd: string;
  fs: Fs;
}

const LINUX_COMMANDS = [
  "help", "pwd", "ls", "cd", "cat", "head", "tail", "grep", "wc", "sort", "uniq",
  "awk", "cut", "echo", "whoami", "id", "hostname", "date", "ps", "ss", "netstat",
  "chmod", "find", "journalctl", "history", "clear", "man", "which", "uname",
  "df", "free", "ip", "ping", "curl", "touch", "mkdir", "rm", "sudo", "exit",
];

const LINUX_HELP: [string, string][] = [
  ["pwd", "Show which folder you are in now"],
  ["ls / ls -la", "List files here (-la also shows hidden files + permissions)"],
  ["cd <folder>", "Move into a folder. cd .. goes up, cd ~ goes home"],
  ["cat <file>", "Show the whole file"],
  ["head / tail <file>", "Show first / last 10 lines. tail -n 5 = last 5"],
  ["grep \"word\" <file>", "Show only lines with that word. grep -c counts them"],
  ["ps aux", "List running programs (processes)"],
  ["ss -tulpn", "Show open network ports and which program uses them"],
  ["whoami / id", "Who am I logged in as?"],
  ["chmod +x <file>", "Make a file runnable (executable)"],
  ["find /var -name \"*.log\"", "Search for files by name"],
  ["journalctl -u ssh", "Show system journal logs for a service"],
  ["history", "Commands you typed before (up arrow also works)"],
  ["clear", "Clean the screen"],
  ["cmd1 | cmd2", "Pipe: send output of cmd1 into cmd2. Try: grep Failed /var/log/auth.log | wc -l"],
];

function resolvePath(cwd: string, arg: string): string {
  let p = arg === "~" ? "/home/amith" : arg.startsWith("~/") ? `/home/amith/${arg.slice(2)}` : arg;
  if (!p.startsWith("/")) p = `${cwd === "/" ? "" : cwd}/${p}`;
  const parts: string[] = [];
  for (const part of p.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

function childrenOf(fs: Fs, dir: string): string[] {
  const prefix = dir === "/" ? "/" : `${dir}/`;
  const names = new Set<string>();
  for (const path of Object.keys(fs)) {
    if (path === dir || !path.startsWith(prefix)) continue;
    const rest = path.slice(prefix.length);
    const first = rest.split("/")[0];
    if (first) names.add(first);
  }
  return [...names].sort();
}

const PS_OUTPUT = [
  "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND",
  "root           1  0.0  0.4 167892 11240 ?        Ss   Dec22   0:03 /sbin/init",
  "root         812  0.0  0.2  15432  8210 ?        Ss   Dec22   0:01 sshd: /usr/sbin/sshd -D",
  "www-data    1044  0.1  0.6  55210 12400 ?        S    Dec22   0:12 nginx: worker process",
  "mysql       1180  0.4  3.1 980120 64200 ?        Ssl  Dec22   1:44 /usr/sbin/mysqld",
  "www-data    2214 87.3  1.2  44120 24800 ?        Rl   02:15  96:12 /tmp/.x/miner --pool pool.example:3333",
  "amith       3102  0.0  0.1  10240  5120 pts/0    Ss   08:02   0:00 -bash",
  "amith       3115  0.0  0.1  11820  3400 pts/0    R+   08:20   0:00 ps aux",
].join("\n");

const SS_OUTPUT = [
  "Netid State   Recv-Q Send-Q Local Address:Port  Peer Address:Port Process",
  'tcp   LISTEN  0      128          0.0.0.0:22        0.0.0.0:*     users:(("sshd",pid=812,fd=3))',
  'tcp   LISTEN  0      511          0.0.0.0:80        0.0.0.0:*     users:(("nginx",pid=1044,fd=6))',
  'tcp   LISTEN  0      511          0.0.0.0:443       0.0.0.0:*     users:(("nginx",pid=1044,fd=7))',
  'tcp   LISTEN  0      151        127.0.0.1:3306      0.0.0.0:*     users:(("mysqld",pid=1180,fd=21))',
  'tcp   ESTAB   0      0       192.168.1.10:51120  185.220.14.9:4444 users:(("miner",pid=2214,fd=9))',
  'udp   UNCONN  0      0          127.0.0.53:53        0.0.0.0:*     users:(("systemd-resolve",pid=640,fd=13))',
].join("\n");

interface StageResult {
  text: string[];
  state: LinuxState;
  error?: boolean;
}

function linuxStage(state: LinuxState, tokens: string[], stdin: string[] | null, history: string[]): StageResult {
  const [rawCmd = "", ...args] = tokens;
  const cmd = rawCmd.toLowerCase();
  const fs = state.fs;
  const done = (text: string[], next: LinuxState = state): StageResult => ({ text, state: next });
  const fail = (text: string): StageResult => ({ text: [text], state, error: true });
  const flags = args.filter((a) => a.startsWith("-")).join("");
  const positional = args.filter((a) => !a.startsWith("-"));

  const readFile = (arg: string | undefined): { content: string } | { error: string } => {
    if (!arg) return { error: "Which file? Example: cat notes.txt" };
    const path = resolvePath(state.cwd, arg);
    const node = fs[path];
    if (!node) return { error: `${cmd}: ${arg}: No such file or folder. Type ls to see what is here.` };
    if (node.dir) return { error: `${cmd}: ${arg}: That is a folder, not a file. Try: ls ${arg}` };
    return { content: node.content ?? "" };
  };
  const inputLines = (arg: string | undefined): { list: string[] } | { error: string } => {
    if (stdin) return { list: stdin };
    const r = readFile(arg);
    if ("error" in r) return r;
    return { list: r.content.replace(/\n$/, "").split("\n") };
  };

  switch (cmd) {
    case "help":
      return done([
        "Commands you can use here (simple meaning on the right):",
        ...LINUX_HELP.map(([c, d]) => `  ${c.padEnd(28)} ${d}`),
        "Tip: press Tab to auto-complete, up arrow for old commands.",
      ]);
    case "man": {
      const topic = (positional[0] ?? "").toLowerCase();
      const found = LINUX_HELP.find(([c]) => c.toLowerCase().startsWith(topic));
      return done(found ? [`${found[0]} — ${found[1]}`] : [`No manual page for ${topic || "?"}. Type help to see all commands.`]);
    }
    case "pwd":
      return done([state.cwd]);
    case "whoami":
      return done(["amith"]);
    case "id":
      return done(["uid=1000(amith) gid=1000(amith) groups=1000(amith),27(sudo)"]);
    case "hostname":
      return done([flags.includes("I") ? "192.168.1.10" : "soc-lab"]);
    case "date":
      return done([new Date().toString()]);
    case "uname":
      return done(["Linux soc-lab 6.8.0-45-generic x86_64 GNU/Linux (practice)"]);
    case "echo":
      return done([args.join(" ").replace(/\$USER/g, "amith").replace(/\$HOME/g, "/home/amith")]);
    case "history":
      return done(history.map((h, i) => `  ${i + 1}  ${h}`));
    case "exit":
    case "logout":
      return done(["This is a practice terminal, so it stays open 🙂 Type clear for a clean screen, or help for commands."]);
    case "ls": {
      const target = positional[0] ? resolvePath(state.cwd, positional[0]) : state.cwd;
      const node = fs[target];
      if (!node) return fail(`ls: cannot access '${positional[0]}': No such file or folder.`);
      if (!node.dir) return done([positional[0] ?? target]);
      let names = childrenOf(fs, target);
      if (!flags.includes("a")) names = names.filter((n) => !n.startsWith("."));
      if (flags.includes("a")) names = [".", "..", ...names];
      if (flags.includes("l")) {
        return done(
          names.map((n) => {
            const childPath = n === "." ? target : n === ".." ? resolvePath(target, "..") : `${target === "/" ? "" : target}/${n}`;
            const child = fs[childPath];
            const size = child?.dir ? 4096 : (child?.content?.length ?? 0);
            return `${child?.mode ?? "-rw-r--r--"} 1 ${(child?.owner ?? "amith").padEnd(8)} ${String(size).padStart(6)} Dec 23 08:02 ${n}${child?.dir && n !== "." && n !== ".." ? "/" : ""}`;
          }),
        );
      }
      return done([
        names
          .map((n) => {
            const child = fs[`${target === "/" ? "" : target}/${n}`];
            return child?.dir ? `${n}/` : n;
          })
          .join("   ") || "(empty folder)",
      ]);
    }
    case "cd": {
      const target = positional[0] ? resolvePath(state.cwd, positional[0]) : "/home/amith";
      const node = fs[target];
      if (!node) return fail(`cd: ${positional[0]}: No such folder. Type ls to see folders here.`);
      if (!node.dir) return fail(`cd: ${positional[0]}: That is a file, not a folder.`);
      return done([], { ...state, cwd: target });
    }
    case "cat": {
      const r = readFile(positional[0]);
      if ("error" in r) return fail(r.error);
      return done(r.content.replace(/\n$/, "").split("\n"));
    }
    case "head":
    case "tail": {
      const nFlag = args.find((a) => /^-\d+$/.test(a));
      const nIdx = args.indexOf("-n");
      const count = nFlag ? Number(nFlag.slice(1)) : nIdx >= 0 ? Number(args[nIdx + 1] ?? 10) : 10;
      const fileArg = positional.find((p) => Number.isNaN(Number(p)) || p.includes(".") || p.includes("/"));
      const r = inputLines(fileArg);
      if ("error" in r) return fail(r.error);
      return done(cmd === "head" ? r.list.slice(0, count) : r.list.slice(-count));
    }
    case "grep": {
      const pattern = positional[0];
      if (!pattern) return fail('grep needs a word to search. Example: grep "Failed" /var/log/auth.log');
      const r = inputLines(positional[1]);
      if ("error" in r) return fail(r.error);
      const needle = flags.includes("i") ? pattern.toLowerCase() : pattern;
      let matched = r.list.filter((l) => {
        const hay = flags.includes("i") ? l.toLowerCase() : l;
        const hit = hay.includes(needle);
        return flags.includes("v") ? !hit : hit;
      });
      if (flags.includes("c")) return done([String(matched.length)]);
      if (flags.includes("n")) matched = matched.map((l) => `${r.list.indexOf(l) + 1}:${l}`);
      return done(matched.length ? matched : [`(no lines contain "${pattern}")`]);
    }
    case "wc": {
      const r = inputLines(positional[0]);
      if ("error" in r) return fail(r.error);
      return done([flags.includes("l") || stdin ? String(r.list.length) : `${r.list.length} ${r.list.join(" ").split(/\s+/).length} ${r.list.join("\n").length}`]);
    }
    case "sort": {
      const r = inputLines(positional[0]);
      if ("error" in r) return fail(r.error);
      const sorted = [...r.list].sort((a, b) =>
        flags.includes("n") ? (parseFloat(a) || 0) - (parseFloat(b) || 0) : a.localeCompare(b),
      );
      return done(flags.includes("r") ? sorted.reverse() : sorted);
    }
    case "uniq": {
      const r = inputLines(positional[0]);
      if ("error" in r) return fail(r.error);
      const counts: [string, number][] = [];
      for (const l of r.list) {
        const last = counts[counts.length - 1];
        if (last && last[0] === l) last[1]++;
        else counts.push([l, 1]);
      }
      return done(counts.map(([l, c]) => (flags.includes("c") ? `${String(c).padStart(6)} ${l}` : l)));
    }
    case "awk": {
      const program = positional[0] ?? "";
      const fieldMatch = /\$(\d+)/.exec(program);
      const r = inputLines(positional[1]);
      if ("error" in r) return fail(r.error);
      if (!fieldMatch) return fail("This practice awk understands: awk '{print $11}' — print field number 11 of each line.");
      const idx = Number(fieldMatch[1]) - 1;
      return done(r.list.map((l) => l.trim().split(/\s+/)[idx] ?? ""));
    }
    case "cut": {
      const fIdx = args.findIndex((a) => a.startsWith("-f"));
      const field = fIdx >= 0 ? Number((args[fIdx] ?? "-f1").slice(2) || args[fIdx + 1] || 1) : 1;
      const r = inputLines(positional[0]);
      if ("error" in r) return fail(r.error);
      return done(r.list.map((l) => l.trim().split(/\s+/)[field - 1] ?? ""));
    }
    case "ps":
      return done(PS_OUTPUT.split("\n"));
    case "ss":
    case "netstat":
      return done(SS_OUTPUT.split("\n"));
    case "chmod": {
      const [modeArg, fileArg] = positional;
      if (!modeArg || !fileArg) return fail("chmod needs a mode and a file. Example: chmod +x scripts/check_logs.sh");
      const path = resolvePath(state.cwd, fileArg);
      const node = fs[path];
      if (!node) return fail(`chmod: cannot access '${fileArg}': No such file.`);
      let mode = node.mode;
      if (modeArg === "+x" || modeArg === "u+x" || modeArg === "a+x") {
        mode = mode.split("").map((c, i) => (i === 3 || i === 6 || i === 9 ? "x" : c)).join("");
      } else if (/^[0-7]{3}$/.test(modeArg)) {
        const map = ["---", "--x", "-w-", "-wx", "r--", "r-x", "rw-", "rwx"];
        mode = (node.dir ? "d" : "-") + modeArg.split("").map((dgt) => map[Number(dgt)] ?? "---").join("");
      } else if (modeArg === "-x") {
        mode = mode.split("").map((c, i) => (i === 3 || i === 6 || i === 9 ? "-" : c)).join("");
      } else {
        return fail(`chmod: practice terminal understands +x, -x, or numbers like 600 / 755. You typed: ${modeArg}`);
      }
      const nextFs = { ...fs, [path]: { ...node, mode } };
      return done([`Permissions of ${fileArg} are now ${mode}. Check with: ls -l ${fileArg}`], { ...state, fs: nextFs });
    }
    case "find": {
      const startArg = positional.find((p) => p.startsWith("/") || p.startsWith(".") || p.startsWith("~")) ?? ".";
      const start = resolvePath(state.cwd, startArg);
      const nameIdx = args.indexOf("-name");
      const pattern = nameIdx >= 0 ? (args[nameIdx + 1] ?? "*") : "*";
      const typeIdx = args.indexOf("-type");
      const type = typeIdx >= 0 ? args[typeIdx + 1] : undefined;
      const regex = new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
      const hits = Object.keys(fs)
        .filter((p) => p === start || p.startsWith(start === "/" ? "/" : `${start}/`))
        .filter((p) => regex.test(p.split("/").pop() ?? ""))
        .filter((p) => !type || (type === "d" ? fs[p]?.dir : !fs[p]?.dir))
        .sort();
      return done(hits.length ? hits : ["(nothing found with that name)"]);
    }
    case "journalctl": {
      const unitIdx = args.indexOf("-u");
      const unit = unitIdx >= 0 ? (args[unitIdx + 1] ?? "") : "";
      let list = AUTH_LOG.split("\n");
      if (unit && !/ssh/i.test(unit)) {
        list = (fs["/var/log/syslog"]?.content ?? "").split("\n").filter(Boolean);
      }
      const nIdx = args.indexOf("-n");
      if (nIdx >= 0) list = list.slice(-Number(args[nIdx + 1] ?? 10));
      return done(["-- Journal begins (practice data) --", ...list]);
    }
    case "df":
      return done(["Filesystem      Size  Used Avail Use% Mounted on", "/dev/sda1        40G   18G   20G  48% /"]);
    case "free":
      return done(["               total        used        free", "Mem:           7.8Gi       3.1Gi       2.9Gi"]);
    case "ip":
      return done([
        "2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500",
        "    inet 192.168.1.10/24 brd 192.168.1.255 scope global eth0",
        "    link/ether 08:00:27:aa:bb:cc",
      ]);
    case "ping": {
      const host = positional[0] ?? "8.8.8.8";
      return done([
        `PING ${host} (${host}) 56(84) bytes of data. (practice — no real packets)`,
        `64 bytes from ${host}: icmp_seq=1 ttl=117 time=12.4 ms`,
        `64 bytes from ${host}: icmp_seq=2 ttl=117 time=11.8 ms`,
        `64 bytes from ${host}: icmp_seq=3 ttl=117 time=12.1 ms`,
        `--- ${host} ping statistics: 3 transmitted, 3 received, 0% packet loss ---`,
      ]);
    }
    case "curl":
      return done(["HTTP/2 200", "content-type: text/html", "(practice response — no real request was sent)"]);
    case "touch": {
      const arg = positional[0];
      if (!arg) return fail("touch needs a file name. Example: touch my-notes.txt");
      const path = resolvePath(state.cwd, arg);
      if (fs[path]) return done([`${arg} already exists — nothing changed.`]);
      const nextFs = { ...fs, [path]: { dir: false, content: "", mode: "-rw-r--r--", owner: "amith" } };
      return done([`Created empty file ${arg}. See it with ls.`], { ...state, fs: nextFs });
    }
    case "mkdir": {
      const arg = positional[0];
      if (!arg) return fail("mkdir needs a folder name. Example: mkdir labs");
      const path = resolvePath(state.cwd, arg);
      if (fs[path]) return fail(`mkdir: ${arg} already exists.`);
      const nextFs = { ...fs, [path]: { dir: true, mode: "drwxr-xr-x", owner: "amith" } };
      return done([`Created folder ${arg}. Move in with: cd ${arg}`], { ...state, fs: nextFs });
    }
    case "rm": {
      const arg = positional[0];
      if (!arg) return fail("rm needs a file name.");
      if (arg === "/" || arg === "/*" || flags.includes("rf")) {
        return done(["Nice try 😄 This practice terminal will not delete everything. In a real job, rm -rf is how accidents happen — always check the path first."]);
      }
      const path = resolvePath(state.cwd, arg);
      if (!fs[path]) return fail(`rm: ${arg}: No such file.`);
      if (fs[path]?.dir) return fail(`rm: ${arg} is a folder. This practice terminal only deletes files.`);
      const nextFs = { ...fs };
      delete nextFs[path];
      return done([`Deleted ${arg} (practice file only).`], { ...state, fs: nextFs });
    }
    case "sudo": {
      if (args.length === 0) return fail("sudo runs a command as admin. Example: sudo cat /etc/shadow");
      const inner = linuxStage(state, args, stdin, history);
      return { ...inner, text: ["[sudo] practice mode — no password needed here", ...inner.text] };
    }
    default: {
      const guess = suggest(cmd, LINUX_COMMANDS);
      return fail(
        `bash: ${rawCmd}: command not found — no problem, nothing broke 🙂 Type help to see commands you can use.${guess ? ` Did you mean "${guess}"?` : ""}`,
      );
    }
  }
}

function runLinux(state: LinuxState, raw: string, history: string[]): { lines: OutLine[]; state: LinuxState; clear: boolean } {
  const trimmed = raw.trim();
  if (trimmed === "clear" || trimmed === "cls") return { lines: [], state, clear: true };
  const stages = trimmed.split("|").map((s) => s.trim()).filter(Boolean);
  let current = state;
  let stdin: string[] | null = null;
  let text: string[] = [];
  let error = false;
  for (const stage of stages) {
    const result = linuxStage(current, tokenize(stage), stdin, history);
    current = result.state;
    text = result.text;
    error = Boolean(result.error);
    stdin = text;
    if (error) break;
  }
  return { lines: text.map((t) => (error ? err(t) : out(t))), state: current, clear: false };
}

const LINUX_WELCOME: OutLine[] = [
  head("🐧 Linux practice terminal — soc-lab (practice data, safe to explore)"),
  dim("You are user amith. Someone attacked this server last night at 2 AM. Find the evidence!"),
  dim("Type help for commands, or tap a mission below. Nothing here can break."),
];

/* --------------------------- Windows terminal ---------------------------- */

interface WinEvent {
  time: string;
  id: number;
  user: string;
  ip: string;
  message: string;
}

const WIN_EVENTS: WinEvent[] = [
  ...Array.from({ length: 6 }, (_, i) => ({
    time: `23/12 02:1${i}:0${i}`,
    id: 4625,
    user: "admin",
    ip: ATTACKER_IP,
    message: "Failed logon (Type 3) — wrong password",
  })),
  { time: "23/12 02:16:40", id: 4624, user: "admin", ip: ATTACKER_IP, message: "Successful logon (Type 3) — after 6 failures!" },
  { time: "23/12 02:17:05", id: 4672, user: "admin", ip: ATTACKER_IP, message: "Special logon — admin rights assigned" },
  { time: "23/12 02:18:22", id: 4720, user: "support2", ip: "-", message: "New user account created by admin" },
  { time: "23/12 02:18:40", id: 4732, user: "support2", ip: "-", message: "support2 added to Administrators group" },
  { time: "23/12 09:02:11", id: 4624, user: "amith", ip: "192.168.1.10", message: "Successful logon (Type 2, at the keyboard)" },
  { time: "23/12 09:05:31", id: 4625, user: "amith", ip: "192.168.1.10", message: "Failed logon (Type 2) — typo, then success" },
  { time: "23/12 09:31:47", id: 4688, user: "priya", ip: "-", message: "WINWORD.EXE started powershell.exe -enc aQBmACgA..." },
  { time: "23/12 10:14:02", id: 4624, user: "priya", ip: "192.168.1.25", message: "Successful logon (Type 2, at the keyboard)" },
];

const WIN_COMMANDS = [
  "help", "Get-Process", "Get-Service", "Get-WinEvent", "Get-EventLog", "Get-LocalUser",
  "Get-LocalGroupMember", "Get-ChildItem", "Get-Location", "Get-Content", "Get-NetTCPConnection",
  "ipconfig", "netstat", "hostname", "whoami", "systeminfo", "ping", "Test-NetConnection",
  "dir", "ls", "cd", "pwd", "cls", "clear", "history",
];

const WIN_HELP: [string, string][] = [
  ["Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}", "Failed logons (4625). Change Id: 4624 success, 4720 new user"],
  ["Get-Process", "Running programs — look for strange names/paths"],
  ["Get-Service", "Windows services and if they are running"],
  ["Get-LocalUser", "User accounts on this PC"],
  ["Get-LocalGroupMember Administrators", "Who has admin rights?"],
  ["ipconfig", "This PC's IP address"],
  ["netstat -ano", "Open ports + connections (+ process ID)"],
  ["whoami / hostname", "Who am I / which PC is this?"],
  ["dir", "List files in this folder"],
  ["cls", "Clean the screen"],
];

function runWindows(raw: string, history: string[]): { lines: OutLine[]; clear: boolean } {
  const trimmed = raw.trim();
  const lower = norm(trimmed);
  if (lower === "cls" || lower === "clear") return { lines: [], clear: true };
  const [mainPart = "", ...pipeParts] = trimmed.split("|").map((s) => s.trim());
  const tokens = tokenize(mainPart);
  const cmd = (tokens[0] ?? "").toLowerCase();
  const args = tokens.slice(1);
  let result: OutLine[];

  const eventRows = (events: WinEvent[]) =>
    table(
      ["TimeCreated", "Id", "User", "IpAddress", "Message"],
      events.map((e) => [e.time, String(e.id), e.user, e.ip, e.message]),
    );

  switch (cmd) {
    case "help":
    case "get-help":
      result = [
        head("Commands you can use here (simple meaning on the right):"),
        ...WIN_HELP.map(([c]) => out(`  ${c}`)),
        ...WIN_HELP.map(([, d], i) => dim(`      ${i + 1}. ${d}`)),
        dim("Tip: up arrow brings back old commands. Tab completes cmdlet names."),
      ];
      break;
    case "whoami":
      result = lines("win-soc-01\\amith");
      break;
    case "hostname":
      result = lines("WIN-SOC-01");
      break;
    case "pwd":
    case "get-location":
      result = lines("Path\n----\nC:\\Users\\Amith");
      break;
    case "dir":
    case "ls":
    case "get-childitem":
      result = table(
        ["Mode", "LastWriteTime", "Length", "Name"],
        [
          ["d-----", "23/12 08:00", "", "Desktop"],
          ["d-----", "23/12 08:00", "", "Documents"],
          ["-a----", "23/12 08:12", "1,204", "soc-notes.txt"],
          ["-a----", "23/12 02:19", "88,064", "update.exe"],
        ],
      );
      break;
    case "cd":
      result = [dim("Practice terminal stays in C:\\Users\\Amith — dir shows the files here.")];
      break;
    case "get-content":
    case "cat":
    case "type":
      result = /notes/i.test(args.join(" "))
        ? lines("SOC notes: 4624 = logon success, 4625 = logon failed, 4720 = user created.\nStrange time + strange place + strange action = investigate.")
        : [err(`Get-Content: cannot find '${args.join(" ") || "?"}'. Try: Get-Content soc-notes.txt`)];
      break;
    case "get-process":
      result = table(
        ["Id", "ProcessName", "CPU", "Path"],
        [
          ["1024", "explorer", "12.4", "C:\\Windows\\explorer.exe"],
          ["2210", "chrome", "88.1", "C:\\Program Files\\Google\\Chrome\\chrome.exe"],
          ["3408", "WINWORD", "4.2", "C:\\Program Files\\Microsoft Office\\WINWORD.EXE"],
          ["3912", "powershell", "1.8", "C:\\Windows\\System32\\powershell.exe  (-enc hidden command!)"],
          ["4104", "update", "61.7", "C:\\Users\\Amith\\AppData\\Local\\Temp\\update.exe"],
          ["880", "MsMpEng", "22.0", "C:\\ProgramData\\Microsoft\\Windows Defender\\MsMpEng.exe"],
          ["640", "svchost", "9.3", "C:\\Windows\\System32\\svchost.exe"],
        ],
      );
      break;
    case "get-service":
      result = table(
        ["Status", "Name", "DisplayName"],
        [
          ["Running", "WinDefend", "Microsoft Defender Antivirus"],
          ["Running", "EventLog", "Windows Event Log"],
          ["Running", "Spooler", "Print Spooler"],
          ["Stopped", "WSearch", "Windows Search"],
          ["Stopped", "RemoteRegistry", "Remote Registry"],
          ["Running", "wazuh", "Wazuh Agent (your home lab)"],
        ],
      );
      break;
    case "get-localuser":
      result = table(
        ["Name", "Enabled", "Description"],
        [
          ["Administrator", "False", "Built-in admin (disabled — good)"],
          ["amith", "True", "Your account"],
          ["priya", "True", "Finance team"],
          ["support2", "True", "Created 23/12 02:18 — who made this?!"],
        ],
      );
      break;
    case "get-localgroupmember":
      result = /admin/i.test(args.join(" "))
        ? table(["Name", "ObjectClass"], [["WIN-SOC-01\\amith", "User"], ["WIN-SOC-01\\support2", "User"]])
        : [err("Try: Get-LocalGroupMember Administrators — shows who has admin rights.")];
      break;
    case "get-winevent":
    case "get-eventlog": {
      const idMatch = /id\s*[=:]\s*(\d{4})/i.exec(mainPart) ?? /-instanceid\s+(\d{4})/i.exec(mainPart) ?? /\b(4624|4625|4672|4688|4720|4732)\b/.exec(mainPart);
      const maxMatch = /-maxevents\s+(\d+)/i.exec(mainPart);
      let events = WIN_EVENTS;
      if (idMatch) events = events.filter((e) => e.id === Number(idMatch[1]));
      if (maxMatch) events = events.slice(0, Number(maxMatch[1]));
      result = events.length
        ? eventRows(events)
        : [dim("No events with that ID in the practice data. IDs here: 4624, 4625, 4672, 4688, 4720, 4732.")];
      break;
    }
    case "ipconfig":
      result = lines(
        "Windows IP Configuration\n\nEthernet adapter Ethernet:\n   IPv4 Address. . . . . . . . . . . : 192.168.1.10\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.1.1",
      );
      break;
    case "netstat":
    case "get-nettcpconnection":
      result = table(
        ["Proto", "Local Address", "Foreign Address", "State", "PID"],
        [
          ["TCP", "0.0.0.0:135", "0.0.0.0:0", "LISTENING", "980"],
          ["TCP", "0.0.0.0:445", "0.0.0.0:0", "LISTENING", "4"],
          ["TCP", "0.0.0.0:3389", "0.0.0.0:0", "LISTENING", "1240"],
          ["TCP", "192.168.1.10:52144", "142.250.72.14:443", "ESTABLISHED", "2210"],
          ["TCP", "192.168.1.10:52190", `${ATTACKER_IP}:4444`, "ESTABLISHED", "4104"],
        ],
      );
      break;
    case "systeminfo":
      result = lines("Host Name: WIN-SOC-01\nOS Name: Microsoft Windows 11 Pro (practice)\nDomain: WORKGROUP\nHotfix(s): 12 installed");
      break;
    case "ping": {
      const host = args.find((a) => !a.startsWith("-")) ?? "8.8.8.8";
      result = lines(`Pinging ${host} with 32 bytes of data: (practice)\nReply from ${host}: bytes=32 time=13ms TTL=117\nReply from ${host}: bytes=32 time=12ms TTL=117\nPackets: Sent = 2, Received = 2, Lost = 0 (0% loss)`);
      break;
    }
    case "test-netconnection": {
      const host = args.find((a) => !a.startsWith("-")) ?? "8.8.8.8";
      result = lines(`ComputerName : ${host}\nRemotePort   : 443\nTcpTestSucceeded : True  (practice)`);
      break;
    }
    case "history":
    case "get-history":
      result = history.map((h, i) => out(`  ${i + 1}  ${h}`));
      break;
    case "exit":
      result = [dim("This is a practice terminal, so it stays open 🙂 Type cls for a clean screen, or help for commands.")];
      break;
    default: {
      const guess = suggest(tokens[0] ?? "", WIN_COMMANDS);
      result = [
        err(
          `'${tokens[0] ?? ""}' is not recognized here — no problem, nothing broke 🙂 Type help to see commands you can use.${guess ? ` Did you mean "${guess}"?` : ""}`,
        ),
      ];
    }
  }

  for (const pipe of pipeParts) {
    const firstMatch = /select-object\s+-first\s+(\d+)/i.exec(pipe);
    if (firstMatch) {
      const n = Number(firstMatch[1]);
      result = [...result.slice(0, 2), ...result.slice(2, 2 + n)];
    } else if (/format-(table|list)/i.test(pipe)) {
      // already formatted as a table
    } else if (/where-object/i.test(pipe)) {
      const idMatch = /-eq\s+(\d{4})/.exec(pipe);
      if (idMatch && (cmd === "get-winevent" || cmd === "get-eventlog")) {
        result = eventRows(WIN_EVENTS.filter((e) => e.id === Number(idMatch[1])));
      }
    } else if (pipe) {
      result = [...result, dim(`(Practice note: "| ${pipe}" is not simulated yet — the main command above still ran.)`)];
    }
  }
  return { lines: result, clear: false };
}

const WINDOWS_WELCOME: OutLine[] = [
  head("🪟 Windows PowerShell practice terminal — WIN-SOC-01 (practice data)"),
  dim("Last night someone attacked this PC at 2 AM. The Event Logs remember everything."),
  dim("Type help for commands, or tap a mission below. Nothing here can break."),
];

/* ---------------------------- SIEM terminal ------------------------------ */

interface SiemEvent {
  time: string;
  host: string;
  user: string;
  src_ip: string;
  code: number;
  action: string;
}

function buildSiemEvents(): SiemEvent[] {
  const ev: SiemEvent[] = [];
  const push = (time: string, host: string, user: string, src_ip: string, code: number, action: string) =>
    ev.push({ time, host, user, src_ip, code, action });
  for (let i = 0; i < 12; i++) {
    push(`02:${11 + Math.floor(i / 4)}:${String(3 + (i % 4) * 16).padStart(2, "0")}`, "WIN-SOC-01", "admin", ATTACKER_IP, 4625, "failed_logon");
  }
  push("02:14:39", "WIN-SOC-01", "admin", ATTACKER_IP, 4624, "success_logon");
  push("02:17:05", "WIN-SOC-01", "admin", ATTACKER_IP, 4672, "special_logon");
  push("02:18:22", "WIN-SOC-01", "support2", "-", 4720, "user_created");
  push("02:18:40", "WIN-SOC-01", "support2", "-", 4732, "added_to_admins");
  for (let i = 0; i < 3; i++) push(`03:40:${10 + i * 16}`, "soc-lab", "amith", "45.155.204.17", 4625, "failed_logon");
  push("08:02:11", "soc-lab", "amith", "192.168.1.10", 4624, "success_logon");
  push("09:02:11", "WIN-SOC-01", "amith", "192.168.1.10", 4624, "success_logon");
  push("09:05:31", "WIN-SOC-01", "amith", "192.168.1.10", 4625, "failed_logon");
  push("09:05:48", "WIN-SOC-01", "amith", "192.168.1.10", 4624, "success_logon");
  push("09:31:47", "FIN-PC-12", "priya", "-", 4688, "powershell_encoded");
  push("10:14:02", "FIN-PC-12", "priya", "192.168.1.25", 4624, "success_logon");
  push("10:20:15", "FIN-PC-12", "priya", "192.168.1.25", 4625, "failed_logon");
  push("10:20:40", "FIN-PC-12", "priya", "192.168.1.25", 4624, "success_logon");
  push("11:01:00", "WIN-SOC-01", "amith", "192.168.1.10", 4624, "success_logon");
  return ev.sort((a, b) => a.time.localeCompare(b.time));
}

const SIEM_EVENTS = buildSiemEvents();

type SiemField = "time" | "host" | "user" | "src_ip" | "code" | "action" | "count";

const FIELD_ALIASES: Record<string, SiemField> = {
  _time: "time", timegenerated: "time", time: "time",
  host: "host", computer: "host",
  user: "user", account: "user", account_name: "user",
  src_ip: "src_ip", ipaddress: "src_ip", src: "src_ip", source_ip: "src_ip",
  eventcode: "code", eventid: "code", code: "code",
  action: "action",
  count: "count", count_: "count",
};

const SPL_LABEL: Record<SiemField, string> = {
  time: "_time", host: "host", user: "user", src_ip: "src_ip", code: "EventCode", action: "action", count: "count",
};
const KQL_LABEL: Record<SiemField, string> = {
  time: "TimeGenerated", host: "Computer", user: "Account", src_ip: "IpAddress", code: "EventID", action: "action", count: "count_",
};

type SiemRow = Partial<Record<SiemField, string>>;

function eventToRow(e: SiemEvent): SiemRow {
  return { time: e.time, host: e.host, user: e.user, src_ip: e.src_ip, code: String(e.code), action: e.action };
}

function renderRows(rows: SiemRow[], fields: SiemField[], mode: "spl" | "kql", note?: string): OutLine[] {
  const labels = mode === "spl" ? SPL_LABEL : KQL_LABEL;
  const shown = rows.slice(0, 20);
  const result = table(
    fields.map((f) => labels[f]),
    shown.map((r) => fields.map((f) => r[f] ?? "")),
  );
  result.push(dim(`${rows.length} result${rows.length === 1 ? "" : "s"}${rows.length > 20 ? " (showing first 20)" : ""}${note ? ` — ${note}` : ""}`));
  return result;
}

function statsBy(rows: SiemRow[], groupField: SiemField, distinctField?: SiemField): SiemRow[] {
  const groups = new Map<string, { count: number; distinct: Set<string> }>();
  for (const r of rows) {
    const key = r[groupField] ?? "";
    const g = groups.get(key) ?? { count: 0, distinct: new Set<string>() };
    g.count++;
    if (distinctField) g.distinct.add(r[distinctField] ?? "");
    groups.set(key, g);
  }
  return [...groups.entries()].map(([key, g]) => ({
    [groupField]: key,
    count: String(distinctField ? g.distinct.size : g.count),
  }));
}

function runSpl(raw: string): OutLine[] {
  const parts = raw.split("|").map((s) => s.trim());
  const search = parts[0] ?? "";
  let rows = SIEM_EVENTS.map(eventToRow);
  // field=value filters in the search part
  const filterRe = /(\w+)\s*=\s*"?([\w.@-]+)"?/g;
  let fm: RegExpExecArray | null;
  let sawFilter = false;
  while ((fm = filterRe.exec(search)) !== null) {
    const fieldName = (fm[1] ?? "").toLowerCase();
    const value = fm[2] ?? "";
    if (fieldName === "index" || fieldName === "sourcetype") continue;
    const field = FIELD_ALIASES[fieldName];
    if (!field) {
      return [err(`Unknown field "${fm[1]}". Fields here: EventCode, user, src_ip, host, action. Example: index=wineventlog EventCode=4625`)];
    }
    sawFilter = true;
    rows = rows.filter((r) => (r[field] ?? "").toLowerCase() === value.toLowerCase());
  }
  if (!sawFilter && !/index\s*=/.test(search) && search && search !== "*") {
    const word = search.split(/\s+/)[0] ?? "";
    if (!/^\d{4}$/.test(word)) {
      return [err(`SPL searches start like: index=wineventlog EventCode=4625 — then add | stats count by user. Type help for examples.`)];
    }
    rows = rows.filter((r) => r.code === word);
  }
  let fields: SiemField[] = ["time", "host", "user", "src_ip", "code", "action"];
  for (const part of parts.slice(1)) {
    const lower = part.toLowerCase();
    const statsMatch = /^stats\s+(count|dc\((\w+)\)|dcount\((\w+)\))\s+by\s+(\w+)/.exec(lower);
    const tableMatch = /^table\s+(.+)$/.exec(lower);
    const sortMatch = /^sort\s+(-|\+)?\s*(\w+)/.exec(lower);
    const headMatch = /^head\s+(\d+)/.exec(lower);
    const dedupMatch = /^dedup\s+(\w+)/.exec(lower);
    const whereMatch = /^where\s+(\w+)\s*(>=|<=|>|<|=)\s*(\d+)/.exec(lower);
    if (statsMatch) {
      const group = FIELD_ALIASES[statsMatch[4] ?? ""];
      const distinctName = statsMatch[2] ?? statsMatch[3];
      const distinct = distinctName ? FIELD_ALIASES[distinctName] : undefined;
      if (!group) return [err(`stats by which field? Try: | stats count by user`)];
      rows = statsBy(rows, group, distinct);
      fields = [group, "count"];
    } else if (tableMatch) {
      const wanted = (tableMatch[1] ?? "").split(/[,\s]+/).filter(Boolean)
        .map((f) => FIELD_ALIASES[f]).filter((f): f is SiemField => Boolean(f));
      if (wanted.length) fields = wanted;
    } else if (sortMatch) {
      const field = FIELD_ALIASES[sortMatch[2] ?? ""] ?? "count";
      const desc = sortMatch[1] === "-";
      rows = [...rows].sort((a, b) => {
        const av = a[field] ?? "";
        const bv = b[field] ?? "";
        const cmp = Number.isNaN(Number(av)) || Number.isNaN(Number(bv)) ? av.localeCompare(bv) : Number(av) - Number(bv);
        return desc ? -cmp : cmp;
      });
    } else if (headMatch) {
      rows = rows.slice(0, Number(headMatch[1]));
    } else if (dedupMatch) {
      const field = FIELD_ALIASES[dedupMatch[1] ?? ""];
      if (field) {
        const seen = new Set<string>();
        rows = rows.filter((r) => {
          const k = r[field] ?? "";
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      }
    } else if (whereMatch) {
      const field = FIELD_ALIASES[whereMatch[1] ?? ""] ?? "count";
      const op = whereMatch[2] ?? ">";
      const num = Number(whereMatch[3]);
      rows = rows.filter((r) => {
        const v = Number(r[field] ?? 0);
        return op === ">" ? v > num : op === ">=" ? v >= num : op === "<" ? v < num : op === "<=" ? v <= num : v === num;
      });
    } else if (part) {
      return [err(`Practice SPL does not know "| ${part}" yet. Commands here: stats count by, table, sort, head, dedup, where. Type help.`)];
    }
  }
  if (rows.length === 0) return [dim("0 results. Check the EventCode / user spelling — or type: index=wineventlog to see all practice events.")];
  return renderRows(rows, fields, "spl");
}

function runKql(raw: string): OutLine[] {
  const parts = raw.split("|").map((s) => s.trim()).filter(Boolean);
  const tableName = (parts[0] ?? "").toLowerCase();
  if (!["securityevent", "signinlogs", "security"].includes(tableName)) {
    return [err(`KQL starts with a table name. Here the table is SecurityEvent. Example: SecurityEvent | where EventID == 4625`)];
  }
  let rows = SIEM_EVENTS.map(eventToRow);
  let fields: SiemField[] = ["time", "host", "user", "src_ip", "code", "action"];
  for (const part of parts.slice(1)) {
    const lower = part.toLowerCase();
    const whereMatch = /^where\s+(\w+)\s*(==|!=|contains|>=|<=|>|<)\s*"?([\w.@-]+)"?/.exec(lower);
    const summarizeMatch = /^summarize\s+(count\(\)|dcount\((\w+)\))\s+by\s+(\w+)/.exec(lower);
    const projectMatch = /^project\s+(.+)$/.exec(lower);
    const sortMatch = /^(?:sort|order)\s+by\s+(\w+)(?:\s+(desc|asc))?/.exec(lower);
    const takeMatch = /^(?:take|limit)\s+(\d+)/.exec(lower);
    if (whereMatch) {
      const field = FIELD_ALIASES[whereMatch[1] ?? ""];
      if (!field) return [err(`Unknown field "${whereMatch[1]}". Fields here: EventID, Account, IpAddress, Computer, action.`)];
      const op = whereMatch[2] ?? "==";
      const value = whereMatch[3] ?? "";
      rows = rows.filter((r) => {
        const v = (r[field] ?? "").toLowerCase();
        const target = value.toLowerCase();
        if (op === "==") return v === target;
        if (op === "!=") return v !== target;
        if (op === "contains") return v.includes(target);
        const nv = Number(v);
        const nt = Number(target);
        return op === ">" ? nv > nt : op === ">=" ? nv >= nt : op === "<" ? nv < nt : nv <= nt;
      });
    } else if (summarizeMatch) {
      const group = FIELD_ALIASES[summarizeMatch[3] ?? ""];
      const distinct = summarizeMatch[2] ? FIELD_ALIASES[summarizeMatch[2]] : undefined;
      if (!group) return [err("summarize by which field? Try: | summarize count() by Account")];
      rows = statsBy(rows, group, distinct);
      fields = [group, "count"];
    } else if (projectMatch) {
      const wanted = (projectMatch[1] ?? "").split(/[,\s]+/).filter(Boolean)
        .map((f) => FIELD_ALIASES[f]).filter((f): f is SiemField => Boolean(f));
      if (wanted.length) fields = wanted;
    } else if (sortMatch) {
      const field = FIELD_ALIASES[sortMatch[1] ?? ""] ?? "count";
      const desc = sortMatch[2] !== "asc";
      rows = [...rows].sort((a, b) => {
        const av = a[field] ?? "";
        const bv = b[field] ?? "";
        const cmp = Number.isNaN(Number(av)) || Number.isNaN(Number(bv)) ? av.localeCompare(bv) : Number(av) - Number(bv);
        return desc ? -cmp : cmp;
      });
    } else if (takeMatch) {
      rows = rows.slice(0, Number(takeMatch[1]));
    } else if (lower === "count") {
      return [head("Count"), out(String(rows.length)), dim("1 result")];
    } else if (part) {
      return [err(`Practice KQL does not know "| ${part}" yet. Operators here: where, summarize count() by, project, sort by, take. Type help.`)];
    }
  }
  if (rows.length === 0) return [dim("0 results. Check the EventID / Account spelling — or type: SecurityEvent | take 10 to see practice rows.")];
  return renderRows(rows, fields, "kql");
}

function runSiem(raw: string): { lines: OutLine[]; clear: boolean; mode: "spl" | "kql" } {
  const trimmed = raw.trim();
  const lower = norm(trimmed);
  if (lower === "clear" || lower === "cls") return { lines: [], clear: true, mode: "spl" };
  if (lower === "help") {
    return {
      clear: false,
      mode: "spl",
      lines: [
        head("SIEM practice terminal — two query languages, one practice dataset"),
        out("Splunk SPL (starts with index=):"),
        out("  index=wineventlog EventCode=4625"),
        out("  index=wineventlog EventCode=4625 | stats count by user | sort -count"),
        out("  index=wineventlog src_ip=185.220.14.9 | table _time user EventCode"),
        out("Sentinel KQL (starts with the table name):"),
        out("  SecurityEvent | where EventID == 4625"),
        out("  SecurityEvent | where EventID == 4625 | summarize count() by Account | sort by count_ desc"),
        out("  SecurityEvent | where Account == \"admin\" | project TimeGenerated, EventID, IpAddress"),
        dim("Fields: time, host/Computer, user/Account, src_ip/IpAddress, EventCode/EventID, action."),
        dim("Helpers: type fields, show data, or clear. Event IDs: 4624 success, 4625 failed, 4720 user created, 4688 process."),
      ],
    };
  }
  if (lower === "fields" || lower === "show fields") {
    return {
      clear: false,
      mode: "spl",
      lines: [
        head("Fields in the practice data"),
        out("SPL:  _time  host  user  src_ip  EventCode  action"),
        out("KQL:  TimeGenerated  Computer  Account  IpAddress  EventID  action"),
        dim(`${SIEM_EVENTS.length} events from last night + this morning. One IP attacked at 2 AM — find it.`),
      ],
    };
  }
  if (lower === "show data" || lower === "data" || lower === "tables") {
    return { clear: false, mode: "spl", lines: renderRows(SIEM_EVENTS.map(eventToRow), ["time", "host", "user", "src_ip", "code", "action"], "spl", "all practice events") };
  }
  const isKql = /^(securityevent|signinlogs)\b/i.test(trimmed) || /\|\s*(where|summarize|project)\b/i.test(trimmed);
  return { lines: isKql ? runKql(trimmed) : runSpl(trimmed), clear: false, mode: isKql ? "kql" : "spl" };
}

const SIEM_WELCOME: OutLine[] = [
  head("🔎 SIEM query terminal — Splunk SPL + Sentinel KQL (practice data)"),
  dim(`${SIEM_EVENTS.length} log events loaded: last night's 2 AM attack + this morning's normal logons.`),
  dim("Type help for example queries, or tap a mission below. Results appear as rows, like a real SIEM."),
];

/* -------------------------------- missions ------------------------------- */

const MISSIONS: Mission[] = [
  // Linux
  {
    id: "linux-1", kind: "linux", title: "Where am I?",
    goal: "Show which folder you are in right now.",
    hint: "The command is 3 letters: p-w-d. It means “print working directory”.",
    explain: "pwd prints your current folder. Analysts check this first so they know which files ls and cat will see. You start in /home/amith, your home folder.",
    check: (cmd) => /^pwd\b/.test(norm(cmd)),
  },
  {
    id: "linux-2", kind: "linux", title: "Look inside the logs folder",
    goal: "List the files inside /var/log — where Linux keeps its evidence.",
    hint: "ls lists files. Give it the folder: ls /var/log",
    explain: "ls /var/log shows auth.log (logins), syslog (system), and the nginx folder. In a real investigation, /var/log is one of the first places you look.",
    check: (cmd, output) => /^ls\b/.test(norm(cmd)) && output.includes("auth.log"),
  },
  {
    id: "linux-3", kind: "linux", title: "Find the failed logins",
    goal: "Show only the failed-login lines from /var/log/auth.log.",
    hint: "grep searches inside a file: grep \"Failed\" /var/log/auth.log",
    explain: "grep \"Failed\" kept only lines with the word Failed. Notice the time: 2:11 AM, again and again, mostly for user admin. That pattern is a brute-force attack — many password guesses.",
    check: (cmd, output) => norm(cmd).includes("grep") && /failed/i.test(cmd) && output.includes("Failed password"),
  },
  {
    id: "linux-4", kind: "linux", title: "Which IP attacked?",
    goal: "One IP address tried to log in many times. Find it and type it as your answer.",
    hint: "Run grep \"Failed\" /var/log/auth.log and look at the IP after the word “from”. Pro move: grep \"Failed\" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr",
    explain: `The attacker IP is ${ATTACKER_IP} — it appears again and again at 2 AM, and one login finally succeeded. In a real SOC you would now block this IP, reset the admin password, and check what the attacker touched.`,
    answer: [ATTACKER_IP],
    answerLabel: "Type the attacker IP address",
  },
  {
    id: "linux-5", kind: "linux", title: "Count the failed logins",
    goal: `Count exactly how many failed-login lines are in auth.log. (Answer should be ${FAILED_COUNT}.)`,
    hint: "grep -c counts matching lines: grep -c \"Failed\" /var/log/auth.log — or pipe to wc -l.",
    explain: `grep -c counted ${FAILED_COUNT} failed logins. Counting is how analysts turn “many” into evidence: “${FAILED_COUNT} failures in 3 minutes, then a success” is a story a manager understands.`,
    check: (cmd, output) =>
      norm(cmd).includes("grep") && /failed/i.test(cmd) &&
      (norm(cmd).includes("-c") || norm(cmd).includes("wc")) &&
      output.trim().split("\n").some((l) => l.trim() === String(FAILED_COUNT)),
  },
  {
    id: "linux-6", kind: "linux", title: "Spot the bad process",
    goal: "List running programs and find the one that should not be there.",
    hint: "ps aux lists all processes. Look at CPU % and strange file paths like /tmp.",
    explain: "ps aux showed /tmp/.x/miner using 87% CPU, running as www-data. A hidden folder in /tmp + high CPU = crypto miner. The web server account (www-data) should never run programs from /tmp.",
    check: (cmd, output) => /^ps\b/.test(norm(cmd)) && output.includes("miner"),
  },
  {
    id: "linux-7", kind: "linux", title: "Check open ports",
    goal: "Show which network ports are open and which programs use them.",
    hint: "ss -tulpn shows listening ports. netstat works too.",
    explain: "ss -tulpn showed normal doors (22 SSH, 80/443 web) plus one bad connection: the miner talking to 185.220.14.9:4444. Port 4444 is a favourite attacker port — a connection like this is called command-and-control (C2).",
    check: (cmd, output) => /^(ss|netstat)\b/.test(norm(cmd)) && output.includes("4444"),
  },
  {
    id: "linux-8", kind: "linux", title: "Make the script runnable",
    goal: "Your log-check script cannot run yet. Give it execute permission.",
    hint: "chmod +x adds execute permission: chmod +x scripts/check_logs.sh — then ls -l scripts to verify.",
    explain: "chmod +x added the x (execute) permission. Permissions are r=read, w=write, x=execute for owner/group/others. Interviewers love asking what -rwxr-xr-x means — now you have done it yourself.",
    check: (cmd) => /^chmod\b/.test(norm(cmd)) && /(\+x|7\d\d)/.test(norm(cmd)) && norm(cmd).includes("check_logs"),
  },
  // Windows
  {
    id: "windows-1", kind: "windows", title: "Who has an account here?",
    goal: "List the user accounts on this PC. One of them should not exist.",
    hint: "The cmdlet is Get-LocalUser.",
    explain: "Get-LocalUser showed support2, created at 2:18 AM — right after the attack. Attackers create accounts like this as a backdoor so they can return later. This is called persistence.",
    check: (cmd, output) => norm(cmd).includes("get-localuser") && output.includes("support2"),
  },
  {
    id: "windows-2", kind: "windows", title: "Find failed logons (4625)",
    goal: "Show the failed-logon events. Event ID 4625 means “logon failed”.",
    hint: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}",
    explain: "Event 4625 = failed logon. Six failures for admin from 185.220.14.9 at 2 AM is a brute-force. One failure for amith at 9:05 AM from the office IP is just a typo — same event, different story. Context is everything.",
    check: (cmd, output) => /get-winevent|get-eventlog/.test(norm(cmd)) && cmd.includes("4625") && output.includes("4625"),
  },
  {
    id: "windows-3", kind: "windows", title: "Did the attacker get in? (4624)",
    goal: "Show successful logons (Event ID 4624) and check if the attacker succeeded.",
    hint: "Same command, Id=4624.",
    explain: "Yes — 4624 shows admin logged in successfully from the attacker IP at 02:16, after the failures. Failures + then success from the same strange IP = treat as a real incident, not a false alarm.",
    check: (cmd, output) => /get-winevent|get-eventlog/.test(norm(cmd)) && cmd.includes("4624") && output.includes("4624"),
  },
  {
    id: "windows-4", kind: "windows", title: "Who has admin rights?",
    goal: "List the members of the Administrators group.",
    hint: "Get-LocalGroupMember Administrators",
    explain: "support2 is in Administrators — the backdoor account has full power. Event 4732 recorded the moment it was added. In a real SOC: disable support2, reset admin, escalate.",
    check: (cmd, output) => norm(cmd).includes("get-localgroupmember") && output.includes("support2"),
  },
  {
    id: "windows-5", kind: "windows", title: "Spot the bad process",
    goal: "List running programs. Find the one running from a Temp folder.",
    hint: "Get-Process — then read the Path column carefully.",
    explain: "update.exe runs from AppData\\Local\\Temp and uses lots of CPU — real updates do not live in Temp. Also notice powershell with a hidden (-enc) command started by Word: classic malware behaviour.",
    check: (cmd, output) => norm(cmd).includes("get-process") && output.includes("update"),
  },
  {
    id: "windows-6", kind: "windows", title: "Check network connections",
    goal: "Show open ports and connections. Find the connection to the attacker.",
    hint: "netstat -ano — the -o part shows which process ID owns each connection.",
    explain: "netstat -ano showed a connection to 185.220.14.9:4444 owned by PID 4104 — that is update.exe from the last mission. Process + connection + strange IP = strong evidence of malware talking to its controller.",
    check: (cmd, output) => /netstat|get-nettcpconnection/.test(norm(cmd)) && output.includes("4444"),
  },
  {
    id: "windows-7", kind: "windows", title: "What is this PC's IP?",
    goal: "Show this PC's IP address, gateway, and network settings.",
    hint: "ipconfig — the command every IT support engineer knows.",
    explain: "ipconfig showed 192.168.1.10 — a private office IP. The attacker IP 185.220.14.9 is a public internet IP. Knowing private vs public ranges (192.168.x, 10.x, 172.16–31.x are private) helps you spot outside attackers fast.",
    check: (cmd, output) => norm(cmd).startsWith("ipconfig") && output.includes("192.168.1.10"),
  },
  {
    id: "windows-8", kind: "windows", title: "New user created (4720)",
    goal: "Show the “user account created” events. Event ID 4720.",
    hint: "Get-WinEvent with Id=4720.",
    explain: "Event 4720 proves support2 was created at 02:18 by the compromised admin account. Your evidence chain is now complete: 4625 failures → 4624 success → 4672 admin rights → 4720 backdoor user → 4732 added to Administrators.",
    check: (cmd, output) => /get-winevent|get-eventlog/.test(norm(cmd)) && cmd.includes("4720") && output.includes("4720"),
  },
  // SIEM
  {
    id: "siem-1", kind: "siem", mode: "spl", title: "SPL: failed logins",
    goal: "Splunk search: show all failed logons (EventCode 4625).",
    hint: "SPL starts with the index: index=wineventlog EventCode=4625",
    explain: "index=wineventlog picks the Windows logs, EventCode=4625 filters to failed logons. Every SPL search is: where to look + what to match, then | commands to shape the result.",
    check: (cmd, output) => /eventcode\s*=\s*4625/.test(norm(cmd)) && output.includes("4625"),
  },
  {
    id: "siem-2", kind: "siem", mode: "spl", title: "SPL: count by user",
    goal: "Count failed logons per user, biggest first. Who was attacked most?",
    hint: "Add a pipe: index=wineventlog EventCode=4625 | stats count by user | sort -count",
    explain: "stats count by user grouped the failures: admin was attacked most (12), then amith. Grouping + sorting is the core SIEM skill — it turns thousands of rows into a short suspect list.",
    check: (cmd, output) => /stats\s+count\s+by\s+user/.test(norm(cmd)) && output.includes("admin"),
  },
  {
    id: "siem-3", kind: "siem", mode: "kql", title: "KQL: failed logins",
    goal: "Sentinel query: show failed logons (EventID 4625) from the SecurityEvent table.",
    hint: "KQL starts with the table: SecurityEvent | where EventID == 4625",
    explain: "KQL reads top to bottom like a pipeline: start with the table, then each | where keeps only matching rows. Same question as SPL, different language — SOC jobs often use one or the other.",
    check: (cmd, output) => /where\s+eventid\s*==\s*4625/.test(norm(cmd)) && output.includes("4625"),
  },
  {
    id: "siem-4", kind: "siem", mode: "kql", title: "KQL: count by account",
    goal: "Count failed logons per account, biggest first.",
    hint: "SecurityEvent | where EventID == 4625 | summarize count() by Account | sort by count_ desc",
    explain: "summarize count() by Account is KQL's version of SPL stats. The result column is called count_. admin on top again — the attack target is clear in both languages.",
    check: (cmd, output) => /summarize\s+count\(\)\s+by\s+account/.test(norm(cmd)) && output.includes("admin"),
  },
  {
    id: "siem-5", kind: "siem", mode: "spl", title: "Find the attacker IP",
    goal: "Count failed logons by source IP. Then type the top IP as your answer.",
    hint: "index=wineventlog EventCode=4625 | stats count by src_ip | sort -count",
    explain: `The top source is ${ATTACKER_IP} with 12 failures — far above normal typos. “Count by src_ip, sort descending” is the classic brute-force hunt in every SOC.`,
    answer: [ATTACKER_IP],
    answerLabel: "Type the attacker IP address",
  },
  {
    id: "siem-6", kind: "siem", mode: "spl", title: "What did the attacker do?",
    goal: "Show every event from the attacker IP, in time order — the full story.",
    hint: `index=wineventlog src_ip=${ATTACKER_IP} | table _time user EventCode action`,
    explain: "Filtering by src_ip tells the whole story: 12 failures, then success (4624), admin rights (4672). Pivoting on one field — IP, user, host, hash — is how investigations move forward.",
    check: (cmd, output) => norm(cmd).includes(`src_ip=${ATTACKER_IP}`) && output.includes("4624"),
  },
  {
    id: "siem-7", kind: "siem", mode: "kql", title: "KQL: pick your columns",
    goal: "Show successful logons with only Time, Account, and IpAddress columns.",
    hint: "SecurityEvent | where EventID == 4624 | project TimeGenerated, Account, IpAddress",
    explain: "project chooses columns, like table in SPL. Fewer columns = faster reading on shift. Notice admin's 02:14 success from the attacker IP hiding among normal morning logons.",
    check: (cmd, output) => /project/.test(norm(cmd)) && /4624/.test(cmd) && output.includes("4624"),
  },
  {
    id: "siem-8", kind: "siem", mode: "spl", title: "Hunt: many failures, one user",
    goal: "Detection rule idea: show only users with more than 5 failed logons.",
    hint: "index=wineventlog EventCode=4625 | stats count by user | where count > 5",
    explain: "Adding | where count > 5 turns a search into a detection rule: alert only when failures pass a threshold. That is exactly how SIEM alerts are born — and tuning the number 5 is how you fight false alarms.",
    check: (cmd, output) => /where\s+count\s*>/.test(norm(cmd)) && output.includes("admin") && !output.includes("priya"),
  },
];

const TOTAL_MISSIONS = MISSIONS.length;

interface Chip {
  label: string;
  cmd: string;
  /** true = run immediately on tap; false = fill the input for editing */
  run: boolean;
}

const CHIPS: Record<TerminalKind, Chip[]> = {
  linux: [
    { label: "help", cmd: "help", run: true },
    { label: "pwd", cmd: "pwd", run: true },
    { label: "ls -la", cmd: "ls -la", run: true },
    { label: "ls /var/log", cmd: "ls /var/log", run: true },
    { label: "grep Failed auth.log", cmd: 'grep "Failed" /var/log/auth.log', run: true },
    { label: "count failures", cmd: 'grep -c "Failed" /var/log/auth.log', run: true },
    { label: "top attacker IP", cmd: `grep "Failed" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr`, run: true },
    { label: "ps aux", cmd: "ps aux", run: true },
    { label: "ss -tulpn", cmd: "ss -tulpn", run: true },
    { label: "cat notes.txt", cmd: "cat notes.txt", run: true },
    { label: "clear", cmd: "clear", run: true },
  ],
  windows: [
    { label: "help", cmd: "help", run: true },
    { label: "failed logons 4625", cmd: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4625}", run: true },
    { label: "success logons 4624", cmd: "Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4624}", run: true },
    { label: "Get-LocalUser", cmd: "Get-LocalUser", run: true },
    { label: "admins group", cmd: "Get-LocalGroupMember Administrators", run: true },
    { label: "Get-Process", cmd: "Get-Process", run: true },
    { label: "Get-Service", cmd: "Get-Service", run: true },
    { label: "netstat -ano", cmd: "netstat -ano", run: true },
    { label: "ipconfig", cmd: "ipconfig", run: true },
    { label: "cls", cmd: "cls", run: true },
  ],
  siem: [
    { label: "help", cmd: "help", run: true },
    { label: "SPL failed logins", cmd: "index=wineventlog EventCode=4625", run: true },
    { label: "SPL count by user", cmd: "index=wineventlog EventCode=4625 | stats count by user | sort -count", run: true },
    { label: "SPL count by src_ip", cmd: "index=wineventlog EventCode=4625 | stats count by src_ip | sort -count", run: true },
    { label: "KQL failed logins", cmd: "SecurityEvent | where EventID == 4625", run: true },
    { label: "KQL count by Account", cmd: "SecurityEvent | where EventID == 4625 | summarize count() by Account | sort by count_ desc", run: true },
    { label: "show fields", cmd: "fields", run: true },
    { label: "clear", cmd: "clear", run: true },
  ],
};

const KIND_META: Record<TerminalKind, { icon: string; label: string; sub: string }> = {
  linux: { icon: "🐧", label: "Linux", sub: "bash · auth.log · grep · ps · ss" },
  windows: { icon: "🪟", label: "PowerShell", sub: "Event IDs 4624/4625 · Get-Process" },
  siem: { icon: "🔎", label: "SIEM queries", sub: "Splunk SPL + Sentinel KQL" },
};

/* ---------------------------------- UI ----------------------------------- */

const WELCOME: Record<TerminalKind, OutLine[]> = {
  linux: LINUX_WELCOME,
  windows: WINDOWS_WELCOME,
  siem: SIEM_WELCOME,
};

export function TerminalsTab(props: {
  userName?: string;
  kind: TerminalKind;
  onKindChange: (kind: TerminalKind) => void;
  doneIds: Set<string>;
  onMissionDone: (missionId: string, proof?: { command?: string; answer?: string }) => void;
}) {
  const { kind } = props;
  const [localDone, setLocalDone] = useState<Set<string>>(new Set());
  const done = useMemo(
    () => new Set([...props.doneIds, ...localDone]),
    [props.doneIds, localDone],
  );
  const [screen, setScreen] = useState<Record<TerminalKind, OutLine[]>>({
    linux: LINUX_WELCOME,
    windows: WINDOWS_WELCOME,
    siem: SIEM_WELCOME,
  });
  const [history, setHistory] = useState<Record<TerminalKind, string[]>>({
    linux: [], windows: [], siem: [],
  });
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [linuxState, setLinuxState] = useState<LinuxState>(() => ({ cwd: "/home/amith", fs: initialFs() }));
  const [siemMode, setSiemMode] = useState<"spl" | "kql">("spl");
  const [selectedId, setSelectedId] = useState<Record<TerminalKind, string>>({
    linux: "linux-1", windows: "windows-1", siem: "siem-1",
  });
  const [showHint, setShowHint] = useState(false);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [lastDone, setLastDone] = useState<Mission | null>(null);
  const [lastRun, setLastRun] = useState<Record<TerminalKind, { cmd: string; output: string } | null>>({
    linux: null, windows: null, siem: null,
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const missions = MISSIONS.filter((m) => m.kind === kind);
  const selected = missions.find((m) => m.id === selectedId[kind]) ?? missions[0];
  const doneCount = MISSIONS.filter((m) => done.has(m.id)).length;

  const loginUser = (props.userName ?? "learner").trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9_-]/g, "") || "learner";
  const displayUser = loginUser.charAt(0).toUpperCase() + loginUser.slice(1);
  /* The simulated machines use a canonical internal user; every visible
     string is templated to the logged-in learner, so nobody else sees the
     site owner's name in their terminal, logs, or missions. */
  const personalize = (text: string) =>
    text.replace(/\bAmith\b/g, displayUser).replace(/\bamith\b/g, loginUser);
  const personalizeLines = (lines: OutLine[]) => lines.map((l) => ({ ...l, text: personalize(l.text) }));
  const prompt =
    kind === "linux"
      ? `${loginUser}@soc-lab:${linuxState.cwd === "/home/amith" ? "~" : personalize(linuxState.cwd)}$`
      : kind === "windows"
        ? `PS C:\\Users\\${displayUser}>`
        : siemMode === "spl"
          ? "splunk>"
          : "sentinel-kql>";

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [screen, kind]);

  const completeMission = (mission: Mission, proof?: { command?: string; answer?: string }) => {
    if (done.has(mission.id)) return;
    setLocalDone((prev) => new Set(prev).add(mission.id));
    props.onMissionDone(mission.id, proof);
    setLastDone(mission);
    setFeedback("");
  };

  const runCommand = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const hist = [...history[kind], cmd];
    setHistory((prev) => ({ ...prev, [kind]: hist }));
    setHistoryIdx(null);
    setInput("");

    // Accept the learner's own home path as the canonical internal one.
    const canonicalCmd = cmd
      .replace(new RegExp(`/home/${loginUser}(?=/|\\s|$)`, "g"), "/home/amith")
      .replace(new RegExp(`C:\\\\Users\\\\${displayUser}`, "gi"), "C:\\Users\\Amith");
    let resultLines: OutLine[];
    let clear = false;
    if (kind === "linux") {
      const r = runLinux(linuxState, canonicalCmd, hist);
      resultLines = r.lines;
      clear = r.clear;
      setLinuxState(r.state);
    } else if (kind === "windows") {
      const r = runWindows(canonicalCmd, hist);
      resultLines = r.lines;
      clear = r.clear;
    } else {
      const r = runSiem(canonicalCmd);
      resultLines = r.lines;
      clear = r.clear;
      if (!clear && norm(cmd) !== "help" && norm(cmd) !== "fields") setSiemMode(r.mode);
    }

    resultLines = personalizeLines(resultLines);
    const outputText = resultLines.map((l) => l.text).join("\n");
    setLastRun((prev) => ({ ...prev, [kind]: { cmd, output: outputText } }));
    setScreen((prev) => ({
      ...prev,
      [kind]: clear
        ? personalizeLines(WELCOME[kind])
        : [...prev[kind], { text: `${prompt} ${cmd}`, tone: "cmd" as const }, ...resultLines],
    }));

    // Auto-check missions for this terminal.
    const solved = missions.filter((m) => !done.has(m.id) && m.check?.(cmd, outputText));
    if (solved.length > 0) {
      const first = solved[0];
      solved.forEach((m) => completeMission(m, { command: canonicalCmd }));
      if (first) {
        setScreen((prev) => ({
          ...prev,
          [kind]: [
            ...prev[kind],
            okLine(`🎉 Mission complete: ${solved.map((m) => m.title).join(" + ")} — read the explanation below the terminal.`),
          ],
        }));
      }
    }
  };

  const selectMission = (mission: Mission) => {
    setSelectedId((prev) => ({ ...prev, [kind]: mission.id }));
    setShowHint(false);
    setAnswer("");
    setFeedback("");
    if (mission.mode) setSiemMode(mission.mode);
  };

  const checkAnswer = () => {
    if (!selected) return;
    if (done.has(selected.id)) {
      setFeedback("Already complete ✓ Pick the next mission above.");
      return;
    }
    if (selected.answer) {
      const given = norm(answer).replace(/\s/g, "");
      const correct = selected.answer.some((a) => norm(a).replace(/\s/g, "") === given);
      if (correct) {
        completeMission(selected, { answer: answer.trim() });
        setScreen((prev) => ({
          ...prev,
          [kind]: [...prev[kind], okLine(`🎉 Correct answer — mission complete: ${selected.title}`)],
        }));
      } else {
        setFeedback("Not quite — run the commands in the hint and look at the output again. You are close!");
      }
      return;
    }
    const last = lastRun[kind];
    if (last && selected.check?.(last.cmd, last.output)) {
      completeMission(selected, { command: last.cmd });
    } else {
      setFeedback("Not yet — type the command in the terminal below and press Run. Use the hint if you get stuck, mistakes are free here 🙂");
    }
  };

  const nextMission = () => {
    const idx = missions.findIndex((m) => m.id === selected?.id);
    const next = missions.slice(idx + 1).find((m) => !done.has(m.id)) ?? missions.find((m) => !done.has(m.id));
    if (next) selectMission(next);
    setLastDone(null);
    inputRef.current?.focus();
  };

  const resetTerminal = () => {
    setScreen((prev) => ({ ...prev, [kind]: personalizeLines(WELCOME[kind]) }));
    if (kind === "linux") setLinuxState({ cwd: "/home/amith", fs: initialFs() });
    setFeedback("");
  };

  const completions = (): string[] => {
    if (kind === "linux") {
      const here = childrenOf(linuxState.fs, linuxState.cwd);
      return [...LINUX_COMMANDS, ...here, "/var/log/auth.log", "/var/log/syslog", "scripts/check_logs.sh"];
    }
    if (kind === "windows") return WIN_COMMANDS;
    return [
      "index=wineventlog", "EventCode=4625", "EventCode=4624", "stats count by user",
      "stats count by src_ip", "SecurityEvent", "where EventID == 4625",
      "summarize count() by Account", "project", "help", "fields",
    ];
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      runCommand(input);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const hist = history[kind];
      if (hist.length === 0) return;
      const idx = historyIdx === null ? hist.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(idx);
      setInput(hist[idx] ?? "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const hist = history[kind];
      if (historyIdx === null) return;
      const idx = historyIdx + 1;
      if (idx >= hist.length) {
        setHistoryIdx(null);
        setInput("");
      } else {
        setHistoryIdx(idx);
        setInput(hist[idx] ?? "");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const parts = input.split(/\s+/);
      const last = parts[parts.length - 1] ?? "";
      if (!last) return;
      const matches = completions().filter((c) => c.toLowerCase().startsWith(last.toLowerCase()));
      const first = matches[0];
      if (matches.length === 1 && first) {
        parts[parts.length - 1] = first;
        setInput(parts.join(" ") + " ");
      } else if (matches.length > 1) {
        setScreen((prev) => ({
          ...prev,
          [kind]: [...prev[kind], dim(`Completions: ${matches.slice(0, 8).join("   ")}`)],
        }));
      }
    }
  };

  const toneClass = (tone: OutLine["tone"]) =>
    tone === "cmd"
      ? "text-[#7dd3fc] font-semibold"
      : tone === "err"
        ? "text-[#fca5a5]"
        : tone === "ok"
          ? "text-[#4ade80] font-semibold"
          : tone === "dim"
            ? "text-[#8fa3bf]"
            : tone === "head"
              ? "text-[#fbbf24] font-semibold"
              : "text-[#dbeafe]";

  return (
    <section className="mt-6 space-y-4">
      <div>
        <h2 className="text-xl font-bold">⌨️ Built-in terminals</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Real commands, practice data, zero risk — like TryHackMe, inside your course. One story
          runs through all three: last night at 2 AM, someone attacked the lab. Find the evidence.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full bg-[var(--green)] transition-all"
              style={{ width: `${Math.round((doneCount / TOTAL_MISSIONS) * 100)}%` }}
            />
          </div>
          <span className="font-mono text-xs text-[var(--dim)]">
            {doneCount}/{TOTAL_MISSIONS} missions
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Choose a terminal">
        {(Object.keys(KIND_META) as TerminalKind[]).map((k) => {
          const meta = KIND_META[k];
          const kMissions = MISSIONS.filter((m) => m.kind === k);
          const kDone = kMissions.filter((m) => done.has(m.id)).length;
          return (
            <button
              key={k}
              type="button"
              aria-label={`Open ${meta.label} terminal, ${kDone} of ${kMissions.length} missions done`}
              aria-pressed={kind === k}
              onClick={() => {
                props.onKindChange(k);
                setFeedback("");
                setShowHint(false);
              }}
              className={`rounded-2xl px-3 py-3 text-left ring-1 ${
                kind === k
                  ? "bg-[var(--accent)] text-[var(--on-accent)] ring-[var(--accent)]"
                  : "bg-[var(--surface)] ring-[var(--border)]"
              }`}
            >
              <span className="block text-lg" aria-hidden="true">{meta.icon}</span>
              <span className="block font-bold">{meta.label}</span>
              <span className={`mt-0.5 block text-[11px] leading-snug ${kind === k ? "opacity-90" : "text-[var(--dim)]"}`}>
                {meta.sub}
              </span>
              <span className="mt-1 block font-mono text-[11px]">
                {kDone}/{kMissions.length} missions {kDone === kMissions.length ? "🏆" : ""}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-3xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${KIND_META[kind].label} missions`}>
          {missions.map((m, i) => {
            const isDone = done.has(m.id);
            const isSelected = selected?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-label={`Mission ${i + 1}: ${m.title}${isDone ? ", completed" : ""}`}
                aria-pressed={isSelected}
                onClick={() => selectMission(m)}
                className={`min-h-11 rounded-full px-3 py-2 text-[13px] font-semibold ${
                  isSelected
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : isDone
                      ? "text-[var(--green)] ring-1 ring-[var(--border)]"
                      : "text-[var(--dim)] ring-1 ring-[var(--border)]"
                }`}
              >
                {isDone ? "✓ " : `${i + 1}. `}
                {m.title}
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="mt-4">
            <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">
              Mission {missions.findIndex((m) => m.id === selected.id) + 1} of {missions.length}
              {done.has(selected.id) ? " · ✓ completed" : ""}
            </p>
            <h3 className="mt-1 text-lg font-bold">{personalize(selected.title)}</h3>
            <p className="mt-1 text-[15px] leading-relaxed">{personalize(selected.goal)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!showHint && (
                <button
                  type="button"
                  aria-label={`Show hint for mission: ${selected.title}`}
                  onClick={() => setShowHint(true)}
                  className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
                >
                  💡 Hint
                </button>
              )}
              <button
                type="button"
                aria-label={`Check my answer for mission: ${selected.title}`}
                onClick={checkAnswer}
                className="min-h-11 rounded-full bg-[var(--green)] px-4 py-2 text-sm font-bold text-white"
              >
                ✓ Check my answer
              </button>
            </div>
            {showHint && (
              <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
                <span className="font-semibold text-[var(--amber)]">Hint: </span>
                {personalize(selected.hint)}
              </p>
            )}
            {selected.answer && !done.has(selected.id) && (
              <label className="mt-3 block">
                <span className="text-sm font-semibold">{selected.answerLabel ?? "Your answer"}</span>
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") checkAnswer();
                  }}
                  aria-label={selected.answerLabel ?? "Your answer"}
                  placeholder="Type it here, then tap Check my answer"
                  className="mt-1.5 w-full rounded-xl bg-[var(--surface-2)] px-3.5 py-3 font-mono"
                />
              </label>
            )}
            {feedback && (
              <p role="status" className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
                {feedback}
              </p>
            )}
            {done.has(selected.id) && (
              <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
                <span className="font-semibold text-[var(--green)]">What you learned: </span>
                {personalize(selected.explain)}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-3xl bg-[#0b1220] ring-1 ring-[#26344f]">
        <div className="flex items-center gap-2 border-b border-[#26344f] px-4 py-2.5">
          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#f87171]" />
          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#fbbf24]" />
          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#4ade80]" />
          <span className="ml-1 min-w-0 truncate font-mono text-xs whitespace-nowrap text-[#8fa3bf]">
            {KIND_META[kind].icon} {KIND_META[kind].label}
            <span className="hidden sm:inline"> — practice, safe</span>
          </span>
          {kind === "siem" && (
            <span className="ml-auto flex gap-1" role="group" aria-label="SIEM query language">
              {(["spl", "kql"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-label={`Use ${mode === "spl" ? "Splunk SPL" : "Sentinel KQL"} mode`}
                  aria-pressed={siemMode === mode}
                  onClick={() => setSiemMode(mode)}
                  className={`min-h-9 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                    siemMode === mode ? "bg-[#22d3ee] text-[#06222b]" : "text-[#8fa3bf] ring-1 ring-[#26344f]"
                  }`}
                >
                  {mode.toUpperCase()}
                </button>
              ))}
            </span>
          )}
          <button
            type="button"
            aria-label={`Reset ${KIND_META[kind].label} terminal`}
            onClick={resetTerminal}
            className={`${kind === "siem" ? "" : "ml-auto"} min-h-9 shrink-0 rounded-full px-3 py-1 font-mono text-xs whitespace-nowrap text-[#8fa3bf] ring-1 ring-[#26344f]`}
          >
            ↺ reset
          </button>
        </div>
        <div
          ref={scrollRef}
          className="h-[340px] overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed sm:h-[400px] sm:text-[13px]"
          aria-label={`${KIND_META[kind].label} terminal output`}
        >
          {screen[kind].map((line, i) => (
            <p key={i} className={`whitespace-pre-wrap break-words ${toneClass(line.tone)}`}>
              {personalize(line.text) || " "}
            </p>
          ))}
        </div>
        <form
          className="flex items-center gap-2 border-t border-[#26344f] px-3 py-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
          }}
        >
          <span aria-hidden="true" className="shrink-0 font-mono text-[12.5px] font-semibold text-[#4ade80]">
            {prompt}
          </span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={`Type a ${KIND_META[kind].label} command`}
            placeholder={kind === "siem" ? "Type a query… (help for examples)" : "Type a command… (help for list)"}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-[13px] text-white outline-none placeholder:text-[#5b6b84]"
          />
          <button
            type="submit"
            aria-label="Run command"
            className="min-h-11 shrink-0 rounded-full bg-[#22d3ee] px-5 py-2.5 font-bold text-[#06222b]"
          >
            Run ▶
          </button>
        </form>
      </div>

      <div>
        <p className="text-sm font-semibold">Tap a command — no typing needed:</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CHIPS[kind].map((chip) => (
            <button
              key={chip.label}
              type="button"
              aria-label={`Run command: ${chip.cmd}`}
              onClick={() => {
                if (chip.run) runCommand(chip.cmd);
                else {
                  setInput(chip.cmd);
                  inputRef.current?.focus();
                }
              }}
              className="min-h-11 rounded-full bg-[var(--surface)] px-3.5 py-2 font-mono text-[13px] font-semibold ring-1 ring-[var(--border)]"
            >
              {chip.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--dim)]">
          Keyboard: Enter = run · ↑ ↓ = old commands · Tab = auto-complete. Wrong commands are
          fine — the terminal explains and nothing breaks.
        </p>
      </div>

      {lastDone && (
        <div className="pop-in rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--green)]" aria-live="polite">
          <p className="text-lg font-bold">🎉 Mission complete: {lastDone.title}</p>
          <p className="mt-2 text-[15px] leading-relaxed">
            <span className="font-semibold text-[var(--green)]">What the command did: </span>
            {personalize(lastDone.explain)}
          </p>
          <button
            type="button"
            aria-label="Go to next mission"
            onClick={nextMission}
            className="mt-4 min-h-11 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)]"
          >
            Next mission →
          </button>
        </div>
      )}
    </section>
  );
}
