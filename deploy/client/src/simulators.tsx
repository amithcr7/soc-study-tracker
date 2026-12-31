/* Burp + Wireshark simulators (Amith: "Website alli Burp + Wireshark
   simulator add maadi"). No install needed, fake/safe data only —
   practice targets inside this page, never real systems. */
import { useMemo, useState } from "react";
import { FLAG_TASKS } from "./top5-data";
import { FlagTaskCard } from "./top5";

/* ---------------- Burp Simulator ---------------- */
export interface BurpRequest { id: string; label: string; method: string; path: string; headers: string; body: string; }
export const BURP_REQUESTS: BurpRequest[] = [
  { id: "checkout", label: "POST /checkout — buy shoes", method: "POST", path: "/checkout", headers: "Host: shop.lab.test\nCookie: session=learner1", body: "item=shoes&price=499&qty=1" },
  { id: "profile", label: "GET /profile?id=1001 — my profile", method: "GET", path: "/profile?id=1001", headers: "Host: shop.lab.test\nCookie: session=learner1", body: "" },
  { id: "role", label: "POST /settings — my role", method: "POST", path: "/settings", headers: "Host: shop.lab.test\nCookie: session=learner1", body: "name=Learner&role=user" },
];
export function burpRespond(req: BurpRequest): { status: number; text: string; finding: string } {
  const body = new URLSearchParams(req.body);
  if (req.path.startsWith("/checkout")) {
    const price = Number(body.get("price") ?? 499);
    if (price < 499) return { status: 200, text: `{"order":"confirmed","item":"shoes","total":${price}}`, finding: "🚨 Finding: server trusted the price from your browser. Fix: server must take price from its own database. Flag pieces: server + must + check + price." };
    return { status: 200, text: `{"order":"confirmed","item":"shoes","total":${price}}`, finding: "Normal order. Try changing price=499 to price=1 and send again." };
  }
  if (req.path.startsWith("/profile")) {
    const id = new URLSearchParams(req.path.split("?")[1] ?? "").get("id");
    if (id && id !== "1001") return { status: 200, text: `{"id":${id},"name":"Other Learner","email":"other@lab.test"}`, finding: "🚨 IDOR finding: you saw another user's profile by changing the id. Fix: server must check ownership on every request." };
    return { status: 200, text: `{"id":1001,"name":"Learner One","email":"me@lab.test"}`, finding: "Your own profile. Try id=1002." };
  }
  if (req.path.startsWith("/settings")) {
    if (body.get("role") === "admin") return { status: 200, text: `{"saved":true,"role":"admin","adminPanel":true}`, finding: "🚨 Finding: role change accepted from browser. Fix: server must never accept role from the client." };
    return { status: 200, text: `{"saved":true,"role":"user"}`, finding: "Saved as user. Try role=admin." };
  }
  return { status: 404, text: `{"error":"not found"}`, finding: "Unknown path on the fake target. Use /checkout, /profile or /settings." };
}

export function BurpSimulatorPage(props: { flagsDone: string[] }) {
  const [req, setReq] = useState<BurpRequest>(BURP_REQUESTS[0]!);
  const [resp, setResp] = useState<{ status: number; text: string; finding: string } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const task = FLAG_TASKS.find((t) => t.id === "flag-burp-simulator")!;
  const send = () => {
    const r = burpRespond(req);
    setResp(r);
    setHistory((h) => [`${req.method} ${req.path} → ${r.status}`, ...h].slice(0, 8));
  };
  const field = "w-full rounded-xl bg-[var(--surface)] px-3 py-2 font-mono text-sm ring-1 ring-[var(--border)]";
  return (
    <section className="burp-simulator mx-auto mt-6 max-w-4xl text-left" aria-label="Burp Simulator page">
      <div className="rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="text-2xl font-bold">🕷️ Burp Simulator — no install needed</h2>
        <p className="mt-1 text-sm leading-6">Fake practice shop <code className="font-mono">shop.lab.test</code> only. Steps: 1) pick a request, 2) change one value, 3) Send, 4) read the response and finding. Real Burp works the same way on systems you have permission to test.</p>
        <ol className="mt-2 list-decimal pl-5 text-sm leading-6">
          <li>Checkout: change <code className="font-mono">price=499</code> to <code className="font-mono">price=1</code>.</li>
          <li>Profile: change <code className="font-mono">id=1001</code> to <code className="font-mono">id=1002</code> (IDOR).</li>
          <li>Settings: change <code className="font-mono">role=user</code> to <code className="font-mono">role=admin</code>.</li>
        </ol>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded-3xl bg-[var(--surface)] p-4">
          <h3 className="font-bold">Intercepted requests</h3>
          <div className="mt-2 grid gap-2">
            {BURP_REQUESTS.map((r) => (
              <button key={r.id} type="button" onClick={() => { setReq(r); setResp(null); }}
                aria-label={`Load request ${r.label}`}
                className={`min-h-11 rounded-xl px-3 py-2 text-left font-mono text-xs ring-1 ${req.id === r.id ? "bg-[var(--accent)] font-bold text-black ring-transparent" : "bg-[var(--surface-2)] ring-[var(--border)]"}`}>
                {r.label}
              </button>
            ))}
          </div>
          {history.length > 0 && <>
            <h4 className="mt-4 font-bold">History</h4>
            <ul className="mt-1 font-mono text-xs leading-6">{history.map((h, i) => <li key={i}>{h}</li>)}</ul>
          </>}
        </div>
        <div className="rounded-3xl bg-[var(--surface)] p-4">
          <h3 className="font-bold">Repeater — edit and send</h3>
          <div className="mt-2 grid grid-cols-[7rem_1fr] gap-2">
            <label className="text-sm font-semibold">Method
              <select aria-label="HTTP method" value={req.method} onChange={(e) => setReq({ ...req, method: e.target.value })} className={field}>
                <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
              </select></label>
            <label className="text-sm font-semibold">Path
              <input aria-label="Request path" value={req.path} onChange={(e) => setReq({ ...req, path: e.target.value })} className={field} /></label>
          </div>
          <label className="mt-2 block text-sm font-semibold">Headers
            <textarea aria-label="Request headers" rows={2} value={req.headers} onChange={(e) => setReq({ ...req, headers: e.target.value })} className={field} /></label>
          <label className="mt-2 block text-sm font-semibold">Body
            <textarea aria-label="Request body" rows={2} value={req.body} onChange={(e) => setReq({ ...req, body: e.target.value })} className={field} /></label>
          <button type="button" onClick={send} className="mt-3 min-h-11 rounded-full bg-[var(--accent)] px-6 py-2 font-bold text-black">▶ Send to fake target</button>
          {resp && (
            <div className="mt-3" role="status">
              <p className="font-mono text-sm font-bold">HTTP {resp.status}</p>
              <pre className="mt-1 overflow-x-auto rounded-xl bg-black/60 p-3 font-mono text-xs text-green-200">{resp.text}</pre>
              <p className="mt-2 rounded-xl bg-[var(--surface-2)] p-3 text-sm leading-6">{resp.finding}</p>
            </div>
          )}
        </div>
      </div>
      <FlagTaskCard task={task} done={props.flagsDone.includes(task.id)} />
    </section>
  );
}

/* ---------------- Wireshark Simulator ---------------- */
export interface Packet { no: number; time: string; src: string; dst: string; proto: string; port: number; info: string; detail: string; }
export const PACKETS: Packet[] = [
  { no: 1, time: "0.000", src: "10.0.0.5", dst: "8.8.8.8", proto: "DNS", port: 53, info: "Standard query A academy.lab.test", detail: "DNS query: academy.lab.test → ?" },
  { no: 2, time: "0.041", src: "8.8.8.8", dst: "10.0.0.5", proto: "DNS", port: 53, info: "Standard query response A 93.184.216.34", detail: "DNS answer: 93.184.216.34" },
  { no: 3, time: "0.120", src: "10.0.0.5", dst: "93.184.216.34", proto: "TCP", port: 443, info: "SYN → 443 [HTTPS]", detail: "TCP handshake start, TLS next. Content will be encrypted." },
  { no: 4, time: "0.210", src: "10.0.0.5", dst: "93.184.216.34", proto: "TLS", port: 443, info: "Client Hello (SNI academy.lab.test)", detail: "TLS 1.3 Client Hello. You can see the site name, not the page content." },
  { no: 5, time: "1.002", src: "10.0.0.5", dst: "192.168.1.20", proto: "HTTP", port: 80, info: "POST /login HTTP/1.1 (old intranet)", detail: "POST /login  username=learner&password=labpass123  ← plaintext! Anyone on the network can read this." },
  { no: 6, time: "1.050", src: "192.168.1.20", dst: "10.0.0.5", proto: "HTTP", port: 80, info: "HTTP/1.1 200 OK", detail: "Login accepted over plain HTTP. Fix: HTTPS everywhere." },
  { no: 7, time: "2.000", src: "203.0.113.77", dst: "10.0.0.5", proto: "TCP", port: 21, info: "SYN → 21", detail: "Scan probe 1 of many from one outside IP." },
  { no: 8, time: "2.010", src: "203.0.113.77", dst: "10.0.0.5", proto: "TCP", port: 22, info: "SYN → 22", detail: "Scan probe: SSH." },
  { no: 9, time: "2.020", src: "203.0.113.77", dst: "10.0.0.5", proto: "TCP", port: 23, info: "SYN → 23", detail: "Scan probe: Telnet." },
  { no: 10, time: "2.030", src: "203.0.113.77", dst: "10.0.0.5", proto: "TCP", port: 3389, info: "SYN → 3389", detail: "Scan probe: RDP. Same IP, many ports, 1 second = port scan." },
  { no: 11, time: "3.100", src: "10.0.0.9", dst: "8.8.8.8", proto: "DNS", port: 53, info: "TXT query aGVsbG8td29ybGQ.evil-lab.test", detail: "Long random subdomain + TXT = possible DNS exfiltration (data hiding in DNS)." },
  { no: 12, time: "3.200", src: "10.0.0.9", dst: "8.8.8.8", proto: "DNS", port: 53, info: "TXT query c2VjcmV0LWRhdGE.evil-lab.test", detail: "Second long TXT query. Many like this = investigate the host." },
  { no: 13, time: "4.000", src: "10.0.0.5", dst: "10.0.0.1", proto: "ICMP", port: 0, info: "Echo request (ping)", detail: "Normal ping to the gateway." },
  { no: 14, time: "4.010", src: "10.0.0.1", dst: "10.0.0.5", proto: "ICMP", port: 0, info: "Echo reply", detail: "Gateway answered." },
];
export function filterPackets(filter: string): Packet[] {
  const f = filter.trim().toLowerCase();
  if (!f) return PACKETS;
  const portMatch = f.match(/^(?:tcp|udp)\.port\s*==\s*(\d+)$/);
  if (portMatch) return PACKETS.filter((p) => p.port === Number(portMatch[1]));
  const ipMatch = f.match(/^ip\.addr\s*==\s*([\d.]+)$/);
  if (ipMatch) return PACKETS.filter((p) => p.src === ipMatch[1] || p.dst === ipMatch[1]);
  if (["http", "dns", "tcp", "udp", "tls", "icmp"].includes(f)) {
    return PACKETS.filter((p) => p.proto.toLowerCase() === f);
  }
  return PACKETS.filter((p) =>
    p.info.toLowerCase().includes(f) || p.detail.toLowerCase().includes(f));
}

export function WiresharkSimulatorPage(props: { flagsDone: string[] }) {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<Packet>(PACKETS[4]!);
  const shown = useMemo(() => filterPackets(filter), [filter]);
  const task = FLAG_TASKS.find((t) => t.id === "flag-wireshark-simulator")!;
  return (
    <section className="wireshark-simulator mx-auto mt-6 max-w-5xl text-left" aria-label="Wireshark Simulator page">
      <div className="rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="text-2xl font-bold">🦈 Wireshark Simulator — no install needed</h2>
        <p className="mt-1 text-sm leading-6">Fake capture from a lab network. Tasks: 1) filter <code className="font-mono">http</code> and find the plaintext login, 2) filter <code className="font-mono">ip.addr == 203.0.113.77</code> and see the port scan, 3) filter <code className="font-mono">dns</code> and spot TXT exfiltration. Click any packet for details.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["http", "dns", "tcp.port == 443", "ip.addr == 203.0.113.77", ""].map((f) => (
            <button key={f || "all"} type="button" onClick={() => setFilter(f)}
              className="min-h-11 rounded-full px-4 py-2 font-mono text-sm font-semibold ring-1 ring-[var(--border)]">
              {f || "all packets"}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-sm font-semibold">Display filter
          <input aria-label="Display filter" value={filter} onChange={(e) => setFilter(e.target.value)}
            placeholder="http · dns · tcp.port == 443 · ip.addr == 203.0.113.77"
            className="mt-1 w-full rounded-xl bg-[var(--surface-2)] px-3 py-2.5 font-mono text-sm ring-1 ring-[var(--border)]" />
        </label>
        <p className="mt-1 text-xs font-semibold text-[var(--dim)]" role="status">{shown.length} of {PACKETS.length} packets shown</p>
      </div>
      <div className="mt-4 overflow-x-auto rounded-3xl bg-[var(--surface)] p-3">
        <table className="w-full min-w-[640px] text-left font-mono text-xs">
          <thead><tr className="text-[var(--dim)]">
            <th className="p-2">No.</th><th className="p-2">Time</th><th className="p-2">Source</th>
            <th className="p-2">Destination</th><th className="p-2">Protocol</th><th className="p-2">Info</th>
          </tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.no} onClick={() => setSelected(p)} tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter") setSelected(p); }}
                aria-label={`Packet ${p.no} ${p.proto} ${p.info}`}
                className={`cursor-pointer ${selected.no === p.no ? "bg-[var(--accent)] font-bold text-black" : p.proto === "HTTP" ? "bg-red-500/10" : ""}`}>
                <td className="p-2">{p.no}</td><td className="p-2">{p.time}</td><td className="p-2">{p.src}</td>
                <td className="p-2">{p.dst}</td><td className="p-2">{p.proto}</td><td className="p-2">{p.info}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan={6} className="p-3">No packets match. Try http, dns, or clear the filter.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5" role="status" aria-label="Packet details">
        <h3 className="font-bold">Packet {selected.no} details — {selected.proto} port {selected.port || "—"}</h3>
        <p className="mt-1 font-mono text-sm">{selected.src} → {selected.dst}</p>
        <p className="mt-2 rounded-xl bg-[var(--surface-2)] p-3 text-sm leading-6">{selected.detail}</p>
      </div>
      <FlagTaskCard task={task} done={props.flagsDone.includes(task.id)} />
    </section>
  );
}
