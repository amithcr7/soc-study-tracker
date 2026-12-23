// Interactive layer: illustrated banners, lesson diagrams, and practice games.
// All words are simple English first, technical words second.
import { useMemo, useState } from "react";
import { istTodayKey } from "./game";

export type XpAwardFn = (eventKey: string, kind: "practice-quiz" | "practice-game", label: string) => void;

/* ---------------------------------- shared --------------------------------- */

export function ProgressRing(props: { pct: number; size?: number; label: string; sub?: string }) {
  const size = props.size ?? 92;
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, props.pct));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={props.label}>
      <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="9" />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke={pct >= 100 ? "#4ade80" : "#22d3ee"}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: "stroke-dashoffset 900ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="font-mono text-xl font-bold">{pct}%</span>
        {props.sub && <span className="text-[10px] opacity-80">{props.sub}</span>}
      </div>
    </div>
  );
}

const CONFETTI_COLORS = ["#22d3ee", "#4ade80", "#f59e0b", "#f87171", "#a78bfa", "#facc15"];

export function Confetti(props: { burstKey: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        left: (i * 37 + props.burstKey * 13) % 100,
        delay: ((i * 29) % 40) / 100,
        duration: 2.2 + ((i * 17) % 10) / 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? "#22d3ee",
        round: i % 3 === 0,
        size: 6 + (i % 4) * 2,
      })),
    [props.burstKey],
  );
  if (props.burstKey === 0) return null;
  return (
    <div key={props.burstKey} className="confetti-layer" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.45,
            background: p.color,
            borderRadius: p.round ? "50%" : "2px",
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------- week banners ------------------------------ */

const WEEK_ART: Record<number, { hue: string; glyph: string; caption: string }> = {
  1: { hue: "#0891b2", glyph: "≋", caption: "How data travels" },
  2: { hue: "#0e7490", glyph: "◎", caption: "Read the traffic" },
  3: { hue: "#15803d", glyph: ">_", caption: "Linux command line" },
  4: { hue: "#2563eb", glyph: "▦", caption: "Windows logs & AD" },
  5: { hue: "#7c3aed", glyph: "⛨", caption: "Security basics" },
  6: { hue: "#b45309", glyph: "⌖", caption: "How a SOC runs" },
  7: { hue: "#db2777", glyph: "▥", caption: "Splunk & SPL" },
  8: { hue: "#0284c7", glyph: "✉", caption: "Sentinel, KQL & phishing" },
  9: { hue: "#059669", glyph: "⚗", caption: "Your Wazuh home lab" },
  10: { hue: "#dc2626", glyph: "↻", caption: "Incident response" },
  11: { hue: "#9333ea", glyph: "★", caption: "Security+ exam" },
  12: { hue: "#ca8a04", glyph: "✎", caption: "Resume & interviews" },
  13: { hue: "#e11d48", glyph: "⌕", caption: "Hunt & detect" },
  14: { hue: "#991b1b", glyph: "⚠", caption: "DFIR & AD attacks" },
};

export function WeekBanner(props: { week: number; title: string; pct: number; compact?: boolean }) {
  const art = WEEK_ART[props.week] ?? { hue: "#0891b2", glyph: "◆", caption: "" };
  const nodes = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: (i * 73 + props.week * 31) % 400,
        y: (i * 41 + props.week * 17) % 90,
        r: 1.5 + (i % 3),
      })),
    [props.week],
  );
  return (
    <div
      className={`relative overflow-hidden rounded-xl ${props.compact ? "h-14" : "h-20"}`}
      style={{ background: `linear-gradient(115deg, #0b1220 20%, ${art.hue} 130%)` }}
      role="img"
      aria-label={`Week ${props.week} illustration: ${art.caption}`}
    >
      <svg viewBox="0 0 400 90" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {nodes.map((n, i) => {
          const next = nodes[(i + 3) % nodes.length];
          return next ? (
            <line key={`l${i}`} x1={n.x} y1={n.y} x2={next.x} y2={next.y} stroke="rgba(125,211,252,0.35)" strokeWidth="1" />
          ) : null;
        })}
        {nodes.map((n, i) => (
          <circle key={`c${i}`} cx={n.x} cy={n.y} r={n.r} fill="rgba(165,243,252,0.8)" />
        ))}
      </svg>
      <div className="relative flex h-full items-center gap-3 px-4 text-white">
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-mono text-xl font-bold"
          style={{ background: "rgba(255,255,255,0.14)", boxShadow: `0 0 18px ${art.hue}` }}
        >
          {art.glyph}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-tight font-semibold">{props.title}</p>
          <p className="text-xs opacity-80">{art.caption}</p>
        </div>
        <span className="shrink-0 rounded-full bg-black/30 px-2.5 py-1 font-mono text-xs">
          {props.pct}%
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-black/30">
        <div
          className="h-full bg-[#4ade80]"
          style={{ width: `${props.pct}%`, transition: "width 800ms ease" }}
        />
      </div>
    </div>
  );
}

/* --------------------------------- diagrams -------------------------------- */

function DiagramShell(props: { title: string; caption: string; children: React.ReactNode }) {
  return (
    <figure className="mt-4 rounded-2xl bg-[var(--surface-2)] px-4 py-4">
      <figcaption className="font-bold">🖼️ {props.title}</figcaption>
      <div className="mt-3">{props.children}</div>
      <p className="mt-3 text-sm text-[var(--dim)]">{props.caption}</p>
    </figure>
  );
}

function FlowSteps(props: { steps: { icon: string; label: string; sub: string }[]; loop?: boolean }) {
  return (
    <ol className="flex flex-wrap items-stretch gap-1.5" aria-label="Diagram steps in order">
      {props.steps.map((s, i) => (
        <li key={s.label} className="flex items-stretch gap-1.5">
          <div className="pop-in w-[104px] rounded-xl bg-[var(--surface)] px-2.5 py-2.5 text-center ring-1 ring-[var(--border)]" style={{ animationDelay: `${i * 90}ms` }}>
            <span aria-hidden="true" className="text-xl">{s.icon}</span>
            <p className="mt-1 text-[13px] leading-tight font-semibold">{s.label}</p>
            <p className="mt-0.5 text-[11px] leading-tight text-[var(--dim)]">{s.sub}</p>
          </div>
          {(i < props.steps.length - 1 || props.loop) && (
            <span aria-hidden="true" className="self-center font-bold text-[var(--accent)]">
              {i < props.steps.length - 1 ? "→" : "↩"}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

const OSI_LAYERS = [
  { n: 7, name: "Application", simple: "The app you see and tap.", example: "Browser, email app. HTTP, DNS, SMTP live here.", color: "#e11d48" },
  { n: 6, name: "Presentation", simple: "Translates and locks the data.", example: "Encryption (TLS) and formats like JPEG.", color: "#db2777" },
  { n: 5, name: "Session", simple: "Opens and closes the talk.", example: "Keeps your login session alive.", color: "#9333ea" },
  { n: 4, name: "Transport", simple: "Delivery with a receipt — or fast, no receipt.", example: "TCP = receipt. UDP = fast. Ports live here.", color: "#7c3aed" },
  { n: 3, name: "Network", simple: "Finds the right house (IP address).", example: "IP addresses and routers. Ping (ICMP) here.", color: "#2563eb" },
  { n: 2, name: "Data Link", simple: "Delivers inside your street (local network).", example: "MAC addresses and switches. ARP here.", color: "#0891b2" },
  { n: 1, name: "Physical", simple: "The real wires and radio waves.", example: "Cables, Wi-Fi signals, bits (0 and 1).", color: "#059669" },
];

export function OsiExplorer(props: { compact?: boolean }) {
  const [active, setActive] = useState(7);
  const layer = OSI_LAYERS.find((l) => l.n === active) ?? OSI_LAYERS[0];
  return (
    <div>
      <p className="text-sm text-[var(--dim)]">
        Tap a layer. Think of it like sending a parcel: top layers write the letter, bottom layers
        move the box.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5" role="group" aria-label="OSI layers, tap one">
          {OSI_LAYERS.map((l) => (
            <button
              key={l.n}
              type="button"
              aria-label={`OSI layer ${l.n}: ${l.name}`}
              aria-pressed={active === l.n}
              onClick={() => setActive(l.n)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-white transition-transform"
              style={{
                background: l.color,
                opacity: active === l.n ? 1 : 0.55,
                transform: active === l.n ? "scale(1.02)" : undefined,
                marginLeft: `${(7 - l.n) * 6}px`,
                width: `calc(100% - ${(7 - l.n) * 6}px)`,
              }}
            >
              <span className="font-mono font-bold">{l.n}</span>
              <span className="font-semibold">{l.name}</span>
              {active === l.n && <span aria-hidden="true" className="ml-auto">◀</span>}
            </button>
          ))}
        </div>
        {layer && (
          <div key={layer.n} className="pop-in self-start rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]" aria-live="polite">
            <p className="font-mono text-xs text-[var(--dim)]">LAYER {layer.n} OF 7</p>
            <h4 className="mt-1 text-lg font-bold" style={{ color: layer.color }}>{layer.name}</h4>
            <p className="mt-2 text-[15px] leading-relaxed">
              <span className="font-semibold">Simple: </span>
              {layer.simple}
            </p>
            <p className="mt-2 text-[15px] leading-relaxed">
              <span className="font-semibold">Example: </span>
              {layer.example}
            </p>
            {!props.compact && (
              <p className="mt-3 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm">
                💡 Memory trick (top → bottom): <strong>All People Seem To Need Data Processing</strong>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function MitreGrid() {
  const tactics = [
    ["Initial Access", "Phishing email"],
    ["Execution", "PowerShell runs"],
    ["Persistence", "Run key added"],
    ["Privilege Escalation", "Admin rights stolen"],
    ["Defense Evasion", "Logs deleted"],
    ["Credential Access", "Password dumping"],
    ["Discovery", "Network scan"],
    ["Lateral Movement", "RDP to next PC"],
    ["Collection", "Files gathered"],
    ["C2", "Beacon to attacker"],
    ["Exfiltration", "Data sent out"],
    ["Impact", "Ransomware"],
  ];
  const [active, setActive] = useState(0);
  const current = tactics[active];
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4" role="group" aria-label="MITRE ATT&CK tactics, tap one">
        {tactics.map(([name], i) => (
          <button
            key={name}
            type="button"
            aria-label={`MITRE tactic: ${name}`}
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            className="rounded-lg px-2 py-2.5 text-[12px] leading-tight font-semibold text-white"
            style={{
              background: `hsl(${190 + i * 12} 75% ${active === i ? 38 : 55}%)`,
              outline: active === i ? "3px solid var(--text)" : undefined,
            }}
          >
            {i + 1}. {name}
          </button>
        ))}
      </div>
      {current && (
        <p className="pop-in mt-3 rounded-xl bg-[var(--surface)] px-4 py-3 text-[15px] ring-1 ring-[var(--border)]" aria-live="polite">
          <strong>{current[0]}</strong> — the attacker's goal at this step. Example you may see in
          logs: <strong>{current[1]}</strong>. Attackers usually move left → right, top-left first.
        </p>
      )}
    </div>
  );
}

function PhishingAnatomy() {
  const flags = [
    { id: "from", label: "1 · Sender", text: "From: IT-Support@micros0ft-secure.com — look: “micros0ft” with a zero. Real company? No." },
    { id: "urgent", label: "2 · Fear + hurry", text: "“Your account closes in 2 hours!” Attackers make you panic so you do not think." },
    { id: "link", label: "3 · Link", text: "Button says “Verify now” but the real link goes to a strange site. Hover / long-press to check — never tap first." },
    { id: "attach", label: "4 · Attachment", text: "Invoice.docm — a Word file with macros. Macros can run bad code. Unexpected attachment = danger." },
  ];
  const [active, setActive] = useState("from");
  const current = flags.find((f) => f.id === active);
  return (
    <div>
      <div className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
        <button type="button" aria-label="Red flag 1: sender address" onClick={() => setActive("from")} className={`block w-full px-4 py-3 text-left ${active === "from" ? "bg-red-500/10" : ""}`}>
          <span className="font-mono text-[13px]">From: IT-Support@<strong className="text-[var(--red)]">micros0ft-secure.com</strong></span>
          <span aria-hidden="true" className="float-right">🚩1</span>
        </button>
        <button type="button" aria-label="Red flag 2: urgent subject" onClick={() => setActive("urgent")} className={`block w-full border-t border-[var(--border)] px-4 py-3 text-left ${active === "urgent" ? "bg-red-500/10" : ""}`}>
          <span className="font-semibold">⚠ URGENT: Your account closes in 2 hours!</span>
          <span aria-hidden="true" className="float-right">🚩2</span>
        </button>
        <div className="border-t border-[var(--border)] px-4 py-3 text-[15px]">
          Dear user, click below and sign in to keep your account.
          <button type="button" aria-label="Red flag 3: the link" onClick={() => setActive("link")} className={`mt-2 block rounded-full px-4 py-2 font-semibold text-white ${active === "link" ? "bg-[var(--red)]" : "bg-[var(--accent)]"}`}>
            Verify now 🚩3
          </button>
          <button type="button" aria-label="Red flag 4: the attachment" onClick={() => setActive("attach")} className={`mt-2 block rounded-xl px-3 py-2 font-mono text-[13px] ring-1 ring-[var(--border)] ${active === "attach" ? "bg-red-500/10" : "bg-[var(--surface-2)]"}`}>
            📎 Invoice.docm 🚩4
          </button>
        </div>
      </div>
      {current && (
        <p key={current.id} className="pop-in mt-3 rounded-xl bg-[var(--surface)] px-4 py-3 text-[15px] leading-relaxed ring-1 ring-[var(--border)]" aria-live="polite">
          <strong className="text-[var(--red)]">{current.label}: </strong>
          {current.text}
        </p>
      )}
    </div>
  );
}

const DIAGRAMS: Record<string, { title: string; caption: string; body: () => React.ReactNode }> = {
  w1t1: {
    title: "Picture: the 7 OSI layers — tap each layer",
    caption: "TCP/IP is the short version with 4 layers. In interviews, name the layer and one example — that is enough.",
    body: () => <OsiExplorer compact />,
  },
  w1t3: {
    title: "Picture: TCP 3-way handshake (saying hello)",
    caption: "No SYN-ACK back = port closed or filtered. Many SYNs to many ports = someone is scanning.",
    body: () => (
      <FlowSteps
        steps={[
          { icon: "💻", label: "1 · SYN", sub: "“Hello, can we talk?”" },
          { icon: "🖥️", label: "2 · SYN-ACK", sub: "“Yes! I hear you.”" },
          { icon: "💻", label: "3 · ACK", sub: "“Great, starting now.”" },
          { icon: "📦", label: "Data flows", sub: "Every packet checked" },
        ]}
      />
    ),
  },
  w1t5: {
    title: "Picture: how DNS finds a website (phone book)",
    caption: "Your PC asks, DNS answers with an IP number, then your PC connects. Strange DNS names = possible attacker tunnel.",
    body: () => (
      <FlowSteps
        steps={[
          { icon: "💻", label: "You type a name", sub: "example.com" },
          { icon: "📖", label: "DNS server", sub: "The phone book" },
          { icon: "🔢", label: "IP answer", sub: "93.184.216.34" },
          { icon: "🌐", label: "PC connects", sub: "To that IP number" },
        ]}
      />
    ),
  },
  w1t4: {
    title: "Picture: ports are doors on a building",
    caption: "One IP = one building. Each port = one door for one service. Open door nobody uses = close it.",
    body: () => (
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {[
          ["22", "SSH"], ["53", "DNS"], ["80", "HTTP"], ["443", "HTTPS"],
          ["445", "SMB"], ["3389", "RDP"], ["389", "LDAP"], ["25", "SMTP"],
          ["21", "FTP"], ["3306", "MySQL"], ["8080", "Web alt"], ["123", "NTP"],
        ].map(([port, name]) => (
          <div key={port} className="rounded-xl bg-[var(--surface)] px-2 py-2.5 text-center ring-1 ring-[var(--border)]">
            <p aria-hidden="true">🚪</p>
            <p className="font-mono font-bold text-[var(--accent)]">{port}</p>
            <p className="text-[11px] text-[var(--dim)]">{name}</p>
          </div>
        ))}
      </div>
    ),
  },
  w5t4: {
    title: "Picture: anatomy of a phishing email — tap the red flags",
    caption: "Check sender, hurry words, link, attachment — in this order, every time.",
    body: () => <PhishingAnatomy />,
  },
  w8t4: { title: "Picture: anatomy of a phishing email — tap the red flags", caption: "Headers tell the true sender story. The display name can lie; the path cannot.", body: () => <PhishingAnatomy /> },
  w8t7: { title: "Picture: anatomy of a phishing email — tap the red flags", caption: "Verdict, evidence, action — write all three for every phish you practise on.", body: () => <PhishingAnatomy /> },
  w6t2: {
    title: "Picture: MITRE ATT&CK — the attacker's road map (tap a box)",
    caption: "Tactic = attacker's goal. Technique = how they do it. Map every alert to one box.",
    body: () => <MitreGrid />,
  },
  w10t7: { title: "Picture: MITRE ATT&CK — tap a tactic", caption: "Practise: name the tactic for each case before you look.", body: () => <MitreGrid /> },
  w13t6: { title: "Picture: MITRE ATT&CK — tap a tactic", caption: "Coverage gaps = tactics where you have no detection. Hunt there first.", body: () => <MitreGrid /> },
  w7t1: {
    title: "Picture: how a SIEM alert is born",
    caption: "Logs come in, a rule matches, an alert fires, you triage. That loop is the SOC job.",
    body: () => (
      <FlowSteps
        steps={[
          { icon: "💻", label: "Devices", sub: "PCs, firewall, servers" },
          { icon: "🧾", label: "Logs", sub: "Every event written" },
          { icon: "🗄️", label: "SIEM", sub: "Collects + searches" },
          { icon: "📏", label: "Rule matches", sub: "“10 failed logins”" },
          { icon: "🚨", label: "Alert", sub: "You investigate" },
        ]}
      />
    ),
  },
  w8t1: { title: "Picture: how a SIEM alert is born", caption: "Sentinel is Microsoft's SIEM. Same loop: logs → rule → alert → you.", body: () => DIAGRAMS.w7t1?.body() },
  w7t5: { title: "Picture: how a SIEM alert is born", caption: "Good rules = few, true alerts. Bad rules = noise and tired analysts.", body: () => DIAGRAMS.w7t1?.body() },
  w6t4: {
    title: "Picture: alert triage — your 5 steps",
    caption: "Same steps for every alert. Slow and in order beats fast and guessing.",
    body: () => (
      <FlowSteps
        steps={[
          { icon: "👀", label: "1 · Read", sub: "What fired? Who? When?" },
          { icon: "✅", label: "2 · Validate", sub: "Real or false alarm?" },
          { icon: "🔍", label: "3 · Scope", sub: "How many PCs/users?" },
          { icon: "🎚️", label: "4 · Severity", sub: "How bad is it?" },
          { icon: "📤", label: "5 · Act", sub: "Close or escalate" },
        ]}
      />
    ),
  },
  w6t3: {
    title: "Picture: Cyber Kill Chain — stop it early",
    caption: "Break any one link and the attack fails. Earlier break = less damage.",
    body: () => (
      <FlowSteps
        steps={[
          { icon: "🔭", label: "Recon", sub: "Attacker looks" },
          { icon: "🛠️", label: "Weaponise", sub: "Builds malware" },
          { icon: "✉️", label: "Delivery", sub: "Phishing email" },
          { icon: "💥", label: "Exploit", sub: "Runs on PC" },
          { icon: "🚪", label: "Install", sub: "Backdoor stays" },
          { icon: "📡", label: "C2", sub: "Talks to attacker" },
          { icon: "🎯", label: "Actions", sub: "Steal / encrypt" },
        ]}
      />
    ),
  },
  w10t1: {
    title: "Picture: incident response cycle",
    caption: "It is a circle: lessons learned make preparation stronger next time.",
    body: () => (
      <FlowSteps
        loop
        steps={[
          { icon: "🧰", label: "Prepare", sub: "Plans + tools ready" },
          { icon: "🚨", label: "Detect", sub: "Alert fires" },
          { icon: "🔍", label: "Analyse", sub: "What happened?" },
          { icon: "🧯", label: "Contain", sub: "Stop the spread" },
          { icon: "🧹", label: "Eradicate", sub: "Remove attacker" },
          { icon: "♻️", label: "Recover", sub: "Back to normal" },
          { icon: "📝", label: "Lessons", sub: "Learn + improve" },
        ]}
      />
    ),
  },
  w14t2: {
    title: "Picture: AD attack path — normal user to Domain Admin",
    caption: "Each step leaves logs. Your job: catch step 1 or 2, not step 5.",
    body: () => (
      <FlowSteps
        steps={[
          { icon: "👤", label: "Normal user", sub: "One PC infected" },
          { icon: "🎟️", label: "Kerberoasting", sub: "Steal service ticket" },
          { icon: "🔓", label: "Crack password", sub: "Offline, no logs" },
          { icon: "🖥️", label: "Service account", sub: "More power" },
          { icon: "👑", label: "Domain Admin", sub: "Owns everything" },
        ]}
      />
    ),
  },
  w14t3: { title: "Picture: AD attack path — normal user to Domain Admin", caption: "Pass-the-Hash and DCSync skip passwords entirely. Watch 4624 Type 3 and 4662.", body: () => DIAGRAMS.w14t2?.body() },
  w4t6: { title: "Picture: AD attack path — why tickets matter", caption: "Kerberos tickets are like entry passes. Stolen pass = attacker walks in.", body: () => DIAGRAMS.w14t2?.body() },
  w4t5: { title: "Picture: AD attack path — what attackers want", caption: "Domain Admin is the crown. Every AD attack is a road to this box.", body: () => DIAGRAMS.w14t2?.body() },
  w5t1: {
    title: "Picture: the CIA triad — 3 things we protect",
    caption: "Every security control protects at least one of these three.",
    body: () => (
      <div className="grid grid-cols-3 gap-1.5">
        {[
          ["🤫", "Confidentiality", "Only right people see it"],
          ["✔️", "Integrity", "Data is not changed secretly"],
          ["🟢", "Availability", "It works when needed"],
        ].map(([icon, name, sub]) => (
          <div key={name} className="rounded-xl bg-[var(--surface)] px-2 py-3 text-center ring-1 ring-[var(--border)]">
            <p aria-hidden="true" className="text-2xl">{icon}</p>
            <p className="mt-1 text-[13px] font-bold">{name}</p>
            <p className="text-[11px] text-[var(--dim)]">{sub}</p>
          </div>
        ))}
      </div>
    ),
  },
};

export function LessonDiagram(props: { topicId: string }) {
  const diagram = DIAGRAMS[props.topicId];
  if (!diagram) return null;
  return (
    <DiagramShell title={diagram.title} caption={diagram.caption}>
      {diagram.body()}
    </DiagramShell>
  );
}

/* ------------------------------- practice games ---------------------------- */

function GameShell(props: { icon: string; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="text-lg font-bold">
        <span aria-hidden="true">{props.icon} </span>
        {props.title}
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">{props.sub}</p>
      <div className="mt-4">{props.children}</div>
    </section>
  );
}

/* Flashcards */

const FLASHCARDS: Record<string, { front: string; back: string; simple: string }[]> = {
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

function Flashcards(props: { onXp?: XpAwardFn }) {
  const decks = Object.keys(FLASHCARDS);
  const [deck, setDeck] = useState(decks[0] ?? "Ports");
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const cards = FLASHCARDS[deck] ?? [];
  const card = cards[index % Math.max(1, cards.length)];
  const knownInDeck = cards.filter((c) => known.has(`${deck}:${c.front}`)).length;

  const move = (dir: number) => {
    setFlipped(false);
    setIndex((i) => (i + dir + cards.length) % cards.length);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose flashcard deck">
        {decks.map((d) => (
          <button
            key={d}
            type="button"
            aria-label={`Flashcards: ${d}`}
            aria-pressed={deck === d}
            onClick={() => { setDeck(d); setIndex(0); setFlipped(false); }}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${deck === d ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)] ring-1 ring-[var(--border)]"}`}
          >
            {d}
          </button>
        ))}
      </div>
      {card && (
        <>
          <button
            type="button"
            aria-label={flipped ? `Answer: ${card.back}. Tap to flip back` : `Flashcard: ${card.front}. Tap to see answer`}
            onClick={() => setFlipped((f) => !f)}
            className="flip-scene mt-4 block w-full"
          >
            <span className={`flip-inner ${flipped ? "flipped" : ""}`}>
              <span className="flip-face bg-gradient-to-br from-[#0b1220] to-[#155e75] text-white">
                <span className="font-mono text-xs tracking-widest opacity-70">{deck.toUpperCase()} · TAP TO FLIP</span>
                <span className="mt-2 text-3xl font-bold">{card.front}</span>
                <span className="mt-2 text-sm opacity-80">Say the answer out loud first!</span>
              </span>
              <span className="flip-face flip-back bg-[var(--surface-2)]">
                <span className="text-2xl font-bold text-[var(--accent)]">{card.back}</span>
                <span className="mt-2 px-4 text-[15px]">{card.simple}</span>
              </span>
            </span>
          </button>
          <p className="mt-3 text-center font-mono text-xs text-[var(--dim)]" aria-live="polite">
            Card {(index % cards.length) + 1}/{cards.length} · known {knownInDeck}/{cards.length}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div className="h-full rounded-full bg-[var(--green)]" style={{ width: `${(knownInDeck / cards.length) * 100}%`, transition: "width 600ms ease" }} />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" aria-label="Previous flashcard" onClick={() => move(-1)} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">← Prev</button>
            <button
              type="button"
              aria-label="I know this card"
              onClick={() => {
                const nextKnown = new Set(known).add(`${deck}:${card.front}`);
                setKnown(nextKnown);
                if (cards.every((c) => nextKnown.has(`${deck}:${c.front}`))) {
                  props.onXp?.(`practice-game:flashcards-${deck.toLowerCase().replace(/[^a-z]+/g, "-")}:${istTodayKey()}`, "practice-game", "Flashcard deck known");
                }
                move(1);
              }}
              className="rounded-full bg-[var(--green)] px-4 py-2 text-sm font-semibold text-white"
            >
              ✓ I know this
            </button>
            <button type="button" aria-label="Next flashcard" onClick={() => move(1)} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">Next →</button>
          </div>
        </>
      )}
    </div>
  );
}

/* Match the port */

const MATCH_PAIRS = [
  { port: "22", service: "SSH" },
  { port: "53", service: "DNS" },
  { port: "443", service: "HTTPS" },
  { port: "445", service: "SMB" },
  { port: "3389", service: "RDP" },
  { port: "25", service: "SMTP" },
];

function shuffled<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed * 9301 + 49297;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    const tmp = arr[i];
    if (tmp !== undefined && arr[j] !== undefined) {
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }
  return arr;
}

function MatchPort(props: { onBadge?: (id: string) => void; onXp?: XpAwardFn }) {
  const [round, setRound] = useState(1);
  const [pickedPort, setPickedPort] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const services = useMemo(() => shuffled(MATCH_PAIRS, round), [round]);
  const ports = useMemo(() => shuffled(MATCH_PAIRS, round + 50), [round]);
  const done = matched.size === MATCH_PAIRS.length;

  const pickService = (service: string) => {
    if (!pickedPort || matched.has(service)) return;
    setTries((t) => t + 1);
    const pair = MATCH_PAIRS.find((p) => p.port === pickedPort);
    if (pair?.service === service) {
      if (matched.size + 1 === MATCH_PAIRS.length) {
        props.onBadge?.("practice-match");
        props.onXp?.(`practice-game:match:${istTodayKey()}`, "practice-game", "Match the Port complete");
      }
      setMatched((m) => new Set(m).add(service));
      setPickedPort(null);
      setWrong(null);
    } else {
      setWrong(service);
    }
  };

  return (
    <div>
      <p className="text-sm text-[var(--dim)]">Tap a port number, then tap its service. Match all 6!</p>
      <div className="mt-3 grid grid-cols-2 gap-4">
        <div className="space-y-2" role="group" aria-label="Port numbers">
          {ports.map((p) => {
            const isMatched = matched.has(p.service);
            return (
              <button
                key={p.port}
                type="button"
                aria-label={`Port ${p.port}${isMatched ? ", matched" : ""}`}
                aria-pressed={pickedPort === p.port}
                disabled={isMatched}
                onClick={() => { setPickedPort(p.port); setWrong(null); }}
                className="w-full rounded-xl px-3 py-3 font-mono font-bold ring-1 ring-[var(--border)]"
                style={{
                  background: isMatched ? "var(--green)" : pickedPort === p.port ? "var(--accent)" : "var(--surface-2)",
                  color: isMatched || pickedPort === p.port ? "#fff" : undefined,
                  opacity: isMatched ? 0.75 : 1,
                }}
              >
                {isMatched ? "✓ " : ""}Port {p.port}
              </button>
            );
          })}
        </div>
        <div className="space-y-2" role="group" aria-label="Services">
          {services.map((p) => {
            const isMatched = matched.has(p.service);
            return (
              <button
                key={p.service}
                type="button"
                aria-label={`Service ${p.service}${isMatched ? ", matched" : ""}`}
                disabled={isMatched}
                onClick={() => pickService(p.service)}
                className={`w-full rounded-xl px-3 py-3 font-bold ring-1 ring-[var(--border)] ${wrong === p.service ? "shake" : ""}`}
                style={{
                  background: isMatched ? "var(--green)" : wrong === p.service ? "var(--red)" : "var(--surface-2)",
                  color: isMatched || wrong === p.service ? "#fff" : undefined,
                  opacity: isMatched ? 0.75 : 1,
                }}
              >
                {isMatched ? "✓ " : ""}{p.service}
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-center text-sm" aria-live="polite">
        {done
          ? `🎉 All matched in ${tries} tries! ${tries <= 7 ? "Interview-ready speed!" : "Play again to get faster."}`
          : wrong
            ? "❌ Not that one. Think… which door is it?"
            : pickedPort
              ? `Port ${pickedPort} picked. Now tap its service →`
              : `${matched.size}/6 matched · ${tries} tries`}
      </p>
      <div className="mt-2 text-center">
        <button
          type="button"
          aria-label="Play match the port again"
          onClick={() => { setRound((r) => r + 1); setMatched(new Set()); setPickedPort(null); setWrong(null); setTries(0); }}
          className="rounded-full px-5 py-2 text-sm font-semibold ring-1 ring-[var(--border)]"
        >
          ↻ Shuffle &amp; play again
        </button>
      </div>
    </div>
  );
}

/* MCQ quiz */

const QUIZ = [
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

function McqQuiz(props: { onBadge?: (id: string) => void; onXp?: XpAwardFn }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const item = QUIZ[index];

  const pick = (i: number) => {
    if (picked !== null || !item) return;
    setPicked(i);
    if (i === item.answer) {
      setScore((s) => s + 1);
      props.onXp?.(`practice-quiz:${istTodayKey()}:q${index + 1}`, "practice-quiz", "Quiz correct");
    }
  };
  const next = () => {
    if (index + 1 >= QUIZ.length) {
      setFinished(true);
      if (score === QUIZ.length) props.onBadge?.("practice-quiz-perfect");
    }
    else { setIndex(index + 1); setPicked(null); }
  };
  const restart = () => { setIndex(0); setPicked(null); setScore(0); setFinished(false); };

  if (finished) {
    return (
      <div className="text-center">
        <p className="text-5xl" aria-hidden="true">{score >= 8 ? "🏆" : score >= 5 ? "💪" : "🌱"}</p>
        <p className="mt-2 text-xl font-bold">You scored {score}/{QUIZ.length}</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {score >= 8 ? "Excellent — interview level! Try the triage simulator next." : score >= 5 ? "Good base. Re-read the “why” lines and play again." : "Every expert started here. Flip the flashcards, then retry."}
        </p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full rounded-full bg-[var(--green)]" style={{ width: `${(score / QUIZ.length) * 100}%`, transition: "width 800ms ease" }} />
        </div>
        <button type="button" aria-label="Play quiz again" onClick={restart} className="mt-4 rounded-full bg-[var(--accent)] px-6 py-2.5 font-semibold text-[var(--on-accent)]">
          Play again
        </button>
      </div>
    );
  }
  if (!item) return null;
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-xs text-[var(--dim)]">
        <span>Question {index + 1}/{QUIZ.length}</span>
        <span>Score {score} ⭐</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${((index + (picked !== null ? 1 : 0)) / QUIZ.length) * 100}%`, transition: "width 500ms ease" }} />
      </div>
      <p className="mt-4 text-[17px] leading-relaxed font-semibold">{item.q}</p>
      <div className="mt-3 space-y-2" role="group" aria-label="Answer choices">
        {item.options.map((opt, i) => {
          const isAnswer = i === item.answer;
          const isPicked = i === picked;
          return (
            <button
              key={opt}
              type="button"
              aria-label={`Answer choice: ${opt}`}
              disabled={picked !== null}
              onClick={() => pick(i)}
              className={`w-full rounded-xl px-4 py-3 text-left font-medium ring-1 ring-[var(--border)] ${isPicked && !isAnswer ? "shake" : ""}`}
              style={{
                background:
                  picked === null ? "var(--surface-2)" : isAnswer ? "var(--green)" : isPicked ? "var(--red)" : "var(--surface-2)",
                color: picked !== null && (isAnswer || isPicked) ? "#fff" : undefined,
                opacity: picked !== null && !isAnswer && !isPicked ? 0.55 : 1,
              }}
            >
              {picked !== null && isAnswer ? "✓ " : isPicked ? "✗ " : ""}
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="pop-in mt-3" aria-live="polite">
          <p className="rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
            <strong>{picked === item.answer ? "🎉 Correct! " : "Not quite. "}</strong>
            {item.why}
          </p>
          <button type="button" aria-label={index + 1 >= QUIZ.length ? "See quiz result" : "Next question"} onClick={next} className="mt-3 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)]">
            {index + 1 >= QUIZ.length ? "See my score 🏁" : "Next question →"}
          </button>
        </div>
      )}
    </div>
  );
}

/* Log triage simulator */

const TRIAGE = [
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

function TriageSim(props: { onBadge?: (id: string) => void; onXp?: XpAwardFn }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const item = TRIAGE[index];

  const pick = (value: boolean) => {
    if (picked !== null || !item) return;
    setPicked(value);
    if (value === item.truth) setScore((s) => s + 1);
  };
  const next = () => {
    if (index + 1 >= TRIAGE.length) {
      setFinished(true);
      props.onBadge?.("practice-triage");
      props.onXp?.(`practice-game:triage:${istTodayKey()}`, "practice-game", "Triage simulator complete");
    }
    else { setIndex(index + 1); setPicked(null); }
  };
  const restart = () => { setIndex(0); setPicked(null); setScore(0); setFinished(false); };

  if (finished) {
    return (
      <div className="text-center">
        <p className="text-5xl" aria-hidden="true">{score >= 7 ? "🛡️" : score >= 5 ? "💪" : "🌱"}</p>
        <p className="mt-2 text-xl font-bold">Triage score: {score}/{TRIAGE.length}</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {score >= 7 ? "SOC-ready judgement! Real alerts will feel familiar now." : "Good practice. Rule: strange time + strange place + strange action = true positive."}
        </p>
        <button type="button" aria-label="Play triage simulator again" onClick={restart} className="mt-4 rounded-full bg-[var(--accent)] px-6 py-2.5 font-semibold text-[var(--on-accent)]">
          Play again
        </button>
      </div>
    );
  }
  if (!item) return null;
  const correct = picked !== null && picked === item.truth;
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-xs text-[var(--dim)]">
        <span>Alert {index + 1}/{TRIAGE.length}</span>
        <span>Score {score} ⭐</span>
      </div>
      <div className="mt-3 rounded-2xl bg-[#0b1220] p-4 text-[#dbeafe]">
        <p className="flex items-center gap-2 font-mono text-xs tracking-widest text-[#f59e0b]">
          <span aria-hidden="true" className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
          INCOMING ALERT
        </p>
        <p className="mt-2 text-[15px] leading-relaxed font-medium">{item.title}</p>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-black/40 px-3 py-2.5 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">{item.log}</pre>
      </div>
      <p className="mt-3 text-sm text-[var(--dim)]">
        True Positive = real danger, act now. False Positive = false alarm, safe to close. Your call, analyst:
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-label="Verdict: True Positive, real danger"
          disabled={picked !== null}
          onClick={() => pick(true)}
          className="rounded-2xl bg-[var(--red)] px-3 py-3.5 font-bold text-white disabled:opacity-50"
        >
          🚨 True Positive
          <span className="block text-xs font-normal opacity-90">Real danger — act</span>
        </button>
        <button
          type="button"
          aria-label="Verdict: False Positive, false alarm"
          disabled={picked !== null}
          onClick={() => pick(false)}
          className="rounded-2xl bg-[var(--green)] px-3 py-3.5 font-bold text-white disabled:opacity-50"
        >
          ✅ False Positive
          <span className="block text-xs font-normal opacity-90">False alarm — close</span>
        </button>
      </div>
      {picked !== null && (
        <div className="pop-in mt-3" aria-live="polite">
          <p className="rounded-xl bg-[var(--surface-2)] px-4 py-3 text-[15px] leading-relaxed">
            <strong>{correct ? "🎉 Correct call! " : "❌ Wrong call. "}</strong>
            {item.why}
          </p>
          <button type="button" aria-label={index + 1 >= TRIAGE.length ? "See triage score" : "Next alert"} onClick={next} className="mt-3 w-full rounded-full bg-[var(--accent)] py-3 font-semibold text-[var(--on-accent)]">
            {index + 1 >= TRIAGE.length ? "See my score 🏁" : "Next alert →"}
          </button>
        </div>
      )}
    </div>
  );
}

export function PracticeTab(props: {
  onOpenTerminal?: (kind: "linux" | "windows" | "siem") => void;
  onBadge?: (id: string) => void;
  onXp?: XpAwardFn;
}) {
  return (
    <section className="mt-6 space-y-4">
      <div>
        <h2 className="text-xl font-bold">🎮 Practice arena</h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Learn by tapping, not just reading. Correct quiz answers earn +10 XP, finishing a game +30 XP. 10 minutes here = perfect revision block. Simple
          words, instant answers, no marks lost for mistakes.
        </p>
      </div>
      {props.onOpenTerminal && (
        <section className="rounded-3xl bg-[#0b1220] p-5 text-white ring-1 ring-[#26344f]">
          <h3 className="text-lg font-bold">⌨️ Built-in terminals</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#c7d5ea]">
            Type real commands in safe practice terminals — Linux, Windows PowerShell, and SIEM
            queries (Splunk SPL + Sentinel KQL). 24 guided missions, one attack story to solve.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ["linux", "🐧 Linux"],
                ["windows", "🪟 PowerShell"],
                ["siem", "🔎 SIEM queries"],
              ] as const
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                aria-label={`Open built-in ${label} terminal`}
                onClick={() => props.onOpenTerminal?.(kind)}
                className="min-h-11 rounded-full bg-[#22d3ee] px-4 py-2.5 text-sm font-bold text-[#06222b]"
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}
      <GameShell icon="🚨" title="Log triage simulator" sub="You are the SOC analyst on shift. Real alert or false alarm? Make the call.">
        <TriageSim onBadge={props.onBadge} onXp={props.onXp} />
      </GameShell>
      <GameShell icon="❓" title="Quiz mode" sub="10 questions, instant right/wrong, and a simple “why” after every answer.">
        <McqQuiz onBadge={props.onBadge} onXp={props.onXp} />
      </GameShell>
      <GameShell icon="🃏" title="Flashcards" sub="Ports, Event IDs, key words. Say the answer out loud, then tap to flip.">
        <Flashcards onXp={props.onXp} />
      </GameShell>
      <GameShell icon="🚪" title="Match the port" sub="The interview favourite. Match each port door to its service.">
        <MatchPort onBadge={props.onBadge} onXp={props.onXp} />
      </GameShell>
      <GameShell icon="🧅" title="OSI layer explorer" sub="Tap each layer of the parcel. Top writes the letter, bottom moves the box.">
        <OsiExplorer />
      </GameShell>
    </section>
  );
}
