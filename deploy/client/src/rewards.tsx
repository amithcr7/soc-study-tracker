// Certificates, leaderboard, avatars and the daily challenge.
// Simple English everywhere. All data comes from server actions in
// server/src/actions.ts (getCertificates, verifyCertificate,
// getLeaderboard, setAvatar, getDailyChallenge, submitDailyChallenge).
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { questionBank } from "./boss-bank";
import { istTodayKey } from "./game";
import { ShieldLogo } from "./logo";
import { MasterBadge } from "./master-badge";

/* ------------------------------- avatars ------------------------------- */

export interface AvatarDef { id: string; glyph: string; label: string; minXp: number; bg: string }
export const AVATARS: AvatarDef[] = [
  { id: "shield", glyph: "🛡️", label: "Shield", minXp: 0, bg: "#0891b2" },
  { id: "owl", glyph: "🦉", label: "Night Owl", minXp: 0, bg: "#7c3aed" },
  { id: "fox", glyph: "🦊", label: "Fox", minXp: 0, bg: "#ea580c" },
  { id: "robot", glyph: "🤖", label: "Robot", minXp: 0, bg: "#475569" },
  { id: "cat", glyph: "🐱", label: "Cat", minXp: 0, bg: "#db2777" },
  { id: "wolf", glyph: "🐺", label: "Wolf", minXp: 300, bg: "#334155" },
  { id: "dragon", glyph: "🐉", label: "Dragon", minXp: 800, bg: "#15803d" },
  { id: "ninja", glyph: "🥷", label: "Ninja", minXp: 1500, bg: "#111827" },
  { id: "wizard", glyph: "🧙", label: "Wizard", minXp: 2500, bg: "#6d28d9" },
  { id: "knight", glyph: "⚔️", label: "Knight", minXp: 4000, bg: "#b45309" },
  { id: "phoenix", glyph: "🔥", label: "Phoenix", minXp: 6000, bg: "#dc2626" },
  { id: "crown", glyph: "👑", label: "SOC Master", minXp: 8500, bg: "#ca8a04" },
];
export interface FrameDef { id: string; label: string; minXp: number; style: string }
export const FRAMES: FrameDef[] = [
  { id: "none", label: "No frame", minXp: 0, style: "transparent" },
  { id: "bronze", label: "Bronze frame", minXp: 300, style: "#b45309" },
  { id: "silver", label: "Silver frame", minXp: 1500, style: "#94a3b8" },
  { id: "gold", label: "Gold frame", minXp: 4000, style: "#eab308" },
  { id: "rainbow", label: "Rainbow frame", minXp: 6000, style: "linear-gradient(45deg,#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7)" },
  { id: "royal", label: "Royal frame", minXp: 8500, style: "linear-gradient(45deg,#ca8a04,#fde68a,#ca8a04)" },
];

export function AvatarBadge(props: { avatarId?: string; avatarFrame?: string; size?: number; name?: string }) {
  const def = AVATARS.find((a) => a.id === props.avatarId) ?? AVATARS[0]!;
  const frame = FRAMES.find((f) => f.id === props.avatarFrame) ?? FRAMES[0]!;
  const size = props.size ?? 36;
  return (
    <span
      aria-label={props.name ? `${props.name} avatar: ${def.label}` : `Avatar: ${def.label}`}
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size, height: size, fontSize: size * 0.52, background: def.bg,
        boxShadow: frame.id === "none" ? "none" : `0 0 0 3px ${frame.style.startsWith("linear") ? "#eab308" : frame.style}`,
        border: frame.style.startsWith("linear") ? `3px solid transparent` : undefined,
        backgroundImage: frame.style.startsWith("linear") ? `${frame.style}` : undefined,
        backgroundClip: frame.style.startsWith("linear") ? "border-box" : undefined,
      }}
    >
      <span aria-hidden="true" className="flex items-center justify-center rounded-full" style={{ width: size - 6, height: size - 6, background: def.bg }}>
        {def.glyph}
      </span>
    </span>
  );
}

export function AvatarPicker(props: { token: string; xpTotal: number; avatarId: string; avatarFrame: string; onNotice: (m: string) => void }) {
  const queryClient = useQueryClient();
  const [avatarId, setAvatarId] = useState(props.avatarId);
  const [frameId, setFrameId] = useState(props.avatarFrame);
  useEffect(() => { setAvatarId(props.avatarId); setFrameId(props.avatarFrame); }, [props.avatarId, props.avatarFrame]);
  const save = useMutation({
    mutationFn: (args: { avatarId: string; avatarFrame: string }) => api.setAvatar({ token: props.token, ...args }),
    onSuccess: () => {
      props.onNotice("Avatar saved. It shows in the top bar, leaderboard and certificates.");
      queryClient.invalidateQueries({ queryKey: ["state"] });
      queryClient.invalidateQueries({ queryKey: ["certificates"] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: (e) => props.onNotice(e instanceof Error ? e.message : "Could not save avatar."),
  });
  const pick = (nextAvatar: string, nextFrame: string) => {
    setAvatarId(nextAvatar); setFrameId(nextFrame);
    save.mutate({ avatarId: nextAvatar, avatarFrame: nextFrame });
  };
  return (
    <section aria-label="Choose your avatar" className="mt-4 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <div className="flex items-center gap-3">
        <AvatarBadge avatarId={avatarId} avatarFrame={frameId} size={52} />
        <div>
          <h3 className="text-lg font-bold">Your defender avatar</h3>
          <p className="text-sm text-[var(--dim)]">Pick a face. Earn XP to unlock special avatars and frames. You have {props.xpTotal.toLocaleString()} XP.</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
        {AVATARS.map((a) => {
          const locked = props.xpTotal < a.minXp;
          return (
            <button key={a.id} type="button" disabled={locked || save.isPending}
              aria-label={locked ? `${a.label} avatar, locked, need ${a.minXp} XP` : `Choose ${a.label} avatar`}
              aria-pressed={avatarId === a.id}
              onClick={() => pick(a.id, frameId)}
              className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 ring-2 ${avatarId === a.id ? "ring-[var(--accent)] bg-[var(--surface-2)]" : "ring-[var(--border)]"} ${locked ? "opacity-45" : ""}`}>
              <AvatarBadge avatarId={a.id} avatarFrame="none" size={40} />
              <span className="text-[11px] leading-tight font-semibold">{a.label}</span>
              <span className="text-[10px] leading-tight text-[var(--dim)]">{locked ? `🔒 ${a.minXp} XP` : avatarId === a.id ? "✓ chosen" : "open"}</span>
            </button>
          );
        })}
      </div>
      <h4 className="mt-4 font-bold">Frame</h4>
      <div className="mt-2 flex flex-wrap gap-2">
        {FRAMES.map((f) => {
          const locked = props.xpTotal < f.minXp;
          return (
            <button key={f.id} type="button" disabled={locked || save.isPending}
              aria-label={locked ? `${f.label}, locked, need ${f.minXp} XP` : `Choose ${f.label}`}
              aria-pressed={frameId === f.id}
              onClick={() => pick(avatarId, f.id)}
              className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ring-2 ${frameId === f.id ? "ring-[var(--accent)] bg-[var(--surface-2)]" : "ring-[var(--border)]"} ${locked ? "opacity-45" : ""}`}>
              <AvatarBadge avatarId={avatarId} avatarFrame={f.id} size={26} />
              {f.label}{locked ? ` 🔒 ${f.minXp} XP` : ""}
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ----------------------------- certificates ----------------------------- */

type Cert = {
  certKey: string; kind: string; title: string; subtitle: string;
  eligible: boolean; score: number; progress: string;
  certId: string | null; issuedAt: string | null;
};

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
}

/** Glowing wireframe hexagon shield (original inline SVG, inspired by
 *  futuristic cyber-security artwork — no external image used). */
function WireframeShield({ gold }: { gold: boolean }) {
  const uid = gold ? "gold" : "violet";
  const edge = gold ? "#fbbf24" : "#c084fc";
  const edge2 = gold ? "#f59e0b" : "#818cf8";
  const glow = gold ? "#f59e0b" : "#a855f7";
  const shieldPath = "M100 8 L172 34 V104 C172 160 142 202 100 228 C58 202 28 160 28 104 V34 Z";
  return (
    <svg viewBox="0 0 200 240" aria-hidden="true" className="h-full w-full"
      style={{ filter: `drop-shadow(0 0 18px ${glow}cc) drop-shadow(0 0 46px ${glow}66)` }}>
      <defs>
        <linearGradient id={`cert-shield-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={gold ? "#fde68a" : "#e9d5ff"} />
          <stop offset="45%" stopColor={edge} />
          <stop offset="100%" stopColor={gold ? "#b45309" : "#22d3ee"} />
        </linearGradient>
        <pattern id={`cert-hex-${uid}`} width="28" height="48" patternUnits="userSpaceOnUse">
          <path d="M14 0 L28 8 V24 L14 32 L0 24 V8 Z M14 32 L28 40 V56 M14 32 L0 40 V56"
            fill="none" stroke={edge} strokeOpacity="0.55" strokeWidth="1.1" />
        </pattern>
        <clipPath id={`cert-clip-${uid}`}><path d={shieldPath} /></clipPath>
        <radialGradient id={`cert-core-${uid}`} cx="0.5" cy="0.42" r="0.65">
          <stop offset="0%" stopColor={glow} stopOpacity="0.5" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* extruded wireframe layers, like a 3D hologram */}
      {[16, 11, 6].map((off) => (
        <path key={off} d={shieldPath} transform={`translate(${off} ${off * 0.55})`}
          fill="none" stroke={edge2} strokeOpacity={0.28 + (16 - off) * 0.03} strokeWidth="1.4" strokeLinejoin="round" />
      ))}
      <g clipPath={`url(#cert-clip-${uid})`}>
        <rect x="0" y="0" width="200" height="240" fill={`url(#cert-core-${uid})`} />
        <rect x="0" y="0" width="200" height="240" fill={`url(#cert-hex-${uid})`} />
        {/* circuit traces + nodes */}
        <g stroke={gold ? "#fde68a" : "#67e8f9"} strokeOpacity="0.8" strokeWidth="1.3" fill="none">
          <path d="M100 52 V86 L78 108" /><path d="M100 86 L126 108 V140" />
          <path d="M62 76 H84" /><path d="M116 66 H140" />
        </g>
        {[[100,52],[78,108],[126,140],[62,76],[140,66],[100,168]].map(([cx,cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.2" fill="#fff" />
        ))}
      </g>
      <path d={shieldPath} fill="none" stroke={`url(#cert-shield-${uid})`} strokeWidth="3" strokeLinejoin="round" />
      <path d="M100 24 L156 45 V103 C156 149 132 185 100 207 C68 185 44 149 44 103 V45 Z"
        fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.4" strokeLinejoin="round" />
      {/* bold check at the core */}
      <path d="M72 112 L92 132 L132 84" fill="none" stroke="#ffffff" strokeWidth="9"
        strokeLinecap="round" strokeLinejoin="round"
        style={{ filter: `drop-shadow(0 0 8px ${glow})` }} />
    </svg>
  );
}


/** Interactive water droplets over the certificate: translucent droplets
 *  float/rise with highlights, move away from the pointer, and clicks/taps
 *  make ripple rings. Lightweight canvas, no libraries. Static when the
 *  user prefers reduced motion; hidden in print. */
function DropletLayer({ gold, pointerRef, ripplesRef }: {
  gold: boolean;
  pointerRef: React.RefObject<{ x: number; y: number; active: boolean }>;
  ripplesRef: React.RefObject<{ x: number; y: number; r: number; a: number }[]>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tint = gold ? "251,191,36" : "125,211,252";
    const rim = gold ? "253,224,171" : "196,181,253";
    let w = 0, h = 0, raf = 0, visible = true, tick = 0;
    type Drop = { x: number; y: number; r: number; speed: number; phase: number; ox: number; oy: number };
    let drops: Drop[] = [];
    const seed = () => {
      const n = Math.max(14, Math.min(30, Math.round(w / 26)));
      drops = Array.from({ length: n }, (_, i) => ({
        x: ((i * 37.7) % 100) / 100 * w,
        y: ((i * 53.3) % 100) / 100 * h,
        r: 3 + ((i * 7) % 9),
        speed: 0.12 + ((i * 13) % 10) / 45,
        phase: i * 1.37, ox: 0, oy: 0,
      }));
    };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = rect.width; h = rect.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!drops.length) seed();
      if (reduced) draw();
    };
    const drawDrop = (d: Drop) => {
      const x = d.x + d.ox + Math.sin(tick / 55 + d.phase) * 3;
      const y = d.y + d.oy;
      const scale = 1 + Math.min(0.55, Math.hypot(d.ox, d.oy) / 60);
      const r = d.r * scale;
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.75)");
      g.addColorStop(0.35, `rgba(${tint},0.28)`);
      g.addColorStop(1, `rgba(${tint},0.05)`);
      ctx.beginPath();
      // teardrop: pointed top, round bottom
      ctx.moveTo(x, y - r * 1.35);
      ctx.bezierCurveTo(x + r * 0.85, y - r * 0.25, x + r, y + r * 0.35, x + r * 0.72, y + r * 0.8);
      ctx.bezierCurveTo(x + r * 0.35, y + r * 1.15, x - r * 0.35, y + r * 1.15, x - r * 0.72, y + r * 0.8);
      ctx.bezierCurveTo(x - r, y + r * 0.35, x - r * 0.85, y - r * 0.25, x, y - r * 1.35);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = `rgba(${rim},0.65)`; ctx.lineWidth = 1; ctx.stroke();
      // bright highlight
      ctx.beginPath();
      ctx.ellipse(x - r * 0.34, y - r * 0.28, r * 0.2, r * 0.34, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill();
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      // ripple rings
      const ripples = ripplesRef.current ?? [];
      for (const rp of ripples) {
        for (let k = 0; k < 3; k++) {
          const rr = rp.r - k * 9;
          if (rr <= 0) continue;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rr, rr * 0.42, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${tint},${Math.max(0, rp.a - k * 0.14)})`;
          ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
      for (const d of drops) drawDrop(d);
    };
    const step = () => {
      tick++;
      const ptr = pointerRef.current;
      for (const d of drops) {
        d.y -= d.speed;
        if (d.y < -18) { d.y = h + 18; d.x = Math.random() * w; }
        let tx = 0, ty = 0;
        if (ptr?.active) {
          const dx = d.x - ptr.x, dy = d.y - ptr.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist < 95) {
            const force = (95 - dist) / 95 * 34;
            tx = dx / dist * force; ty = dy / dist * force;
          }
        }
        d.ox += (tx - d.ox) * 0.08;
        d.oy += (ty - d.oy) * 0.08;
      }
      const ripples = ripplesRef.current;
      if (ripples) {
        for (const rp of ripples) { rp.r += 1.9; rp.a -= 0.012; }
        ripplesRef.current = ripples.filter((rp) => rp.a > 0 && rp.r < 130);
        // gentle ambient ripple now and then
        if (tick % 260 === 0 && w > 0) {
          ripplesRef.current.push({ x: Math.random() * w, y: h * (0.55 + Math.random() * 0.4), r: 4, a: 0.4 });
        }
      }
      draw();
      if (visible) raf = requestAnimationFrame(step);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver((entries) => {
      const nowVisible = entries[0]?.isIntersecting ?? true;
      if (nowVisible && !visible && !reduced) { visible = true; raf = requestAnimationFrame(step); }
      visible = nowVisible;
      if (!visible) cancelAnimationFrame(raf);
    });
    io.observe(canvas);
    if (!reduced) raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [gold, pointerRef, ripplesRef]);
  return <canvas ref={canvasRef} aria-hidden="true" className="cert-droplets pointer-events-none absolute inset-0 h-full w-full" />;
}

function CertificateCard(props: { cert: Cert; name: string; avatarId: string; avatarFrame: string; printing: boolean; onPrint: () => void; onNotice: (m: string) => void }) {
  const { cert } = props;
  const verifyUrl = cert.certId ? `${window.location.origin}${window.location.pathname}?verify=${encodeURIComponent(cert.certId)}` : "";
  const linkedIn = cert.certId
    ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl)}`
    : "";
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); props.onNotice(`${label} copied.`); }
    catch { props.onNotice(`Copy this ${label}: ${text}`); }
  };
  const gold = cert.kind === "final";
  const accent = gold ? "text-amber-300" : "text-cyan-300";
  const surfaceRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: -999, y: -999, active: false });
  const ripplesRef = useRef<{ x: number; y: number; r: number; a: number }[]>([]);
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const onPointerMove = (e: React.PointerEvent) => {
    const el = surfaceRef.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
    // subtle parallax tilt, mouse only
    if (e.pointerType === "mouse" && !reducedMotion()) {
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `perspective(1100px) rotateY(${(px * 5).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg)`;
    }
  };
  const onPointerDown = (e: React.PointerEvent) => {
    const el = surfaceRef.current; if (!el || reducedMotion()) return;
    const rect = el.getBoundingClientRect();
    ripplesRef.current.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 5, a: 0.75 });
  };
  const onPointerLeave = () => {
    pointerRef.current.active = false;
    if (surfaceRef.current) surfaceRef.current.style.transform = "";
  };
  const particles = [
    [6,18,3],[12,72,2],[22,34,2],[34,86,3],[46,14,2],[58,64,2],[70,26,3],[82,80,2],[92,42,3],[16,52,2],[88,12,2],[64,90,2],
  ] as const;
  return (
    <article className={`cert-card ${props.printing ? "cert-printing" : ""} overflow-hidden rounded-3xl ring-1 ${gold ? "ring-amber-400/70" : "ring-violet-400/50"}`}
      style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
      <div ref={surfaceRef} onPointerMove={onPointerMove} onPointerDown={onPointerDown} onPointerLeave={onPointerLeave}
        title="Move or tap — the water droplets react 💧"
        className="cert-tilt relative overflow-hidden text-white"
        style={{ background: gold
          ? "radial-gradient(720px 420px at 88% 30%, rgba(245,158,11,0.38), transparent 62%), radial-gradient(560px 380px at 8% 90%, rgba(124,58,237,0.35), transparent 60%), linear-gradient(125deg,#070512 0%,#150a2e 48%,#2a1454 78%,#0b0620 100%)"
          : "radial-gradient(720px 420px at 88% 30%, rgba(168,85,247,0.42), transparent 62%), radial-gradient(560px 380px at 8% 90%, rgba(34,211,238,0.28), transparent 60%), linear-gradient(125deg,#04061a 0%,#0d0a33 48%,#241055 78%,#070418 100%)" }}>
        {/* particle dots */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {particles.map(([left, top, size], i) => (
            <span key={i} className="absolute rounded-full bg-white"
              style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, opacity: 0.35 + (i % 4) * 0.15,
                boxShadow: `0 0 ${size * 4}px ${gold ? "#fbbf24" : "#c084fc"}` }} />
          ))}
          <div className="absolute inset-2 rounded-2xl border border-white/25" />
          <div className={`absolute inset-3.5 rounded-xl border ${gold ? "border-amber-300/30" : "border-violet-300/30"}`} />
        </div>
        <DropletLayer gold={gold} pointerRef={pointerRef} ripplesRef={ripplesRef} />
        {/* glowing shield, right side; smaller + faded behind text on mobile */}
        <div aria-hidden="true" className="cert-shield-pulse pointer-events-none absolute top-1/2 right-1 w-36 -translate-y-1/2 opacity-40 min-[480px]:w-44 min-[480px]:opacity-70 sm:right-6 sm:w-56 sm:opacity-100 lg:w-64">
          <WireframeShield gold={gold} />
        </div>
        <div className="relative px-6 py-7 text-left [text-shadow:0_1px_10px_rgba(0,0,0,0.65)] sm:max-w-[66%] sm:px-9 sm:py-9">
          <div className="flex items-center gap-2.5">
            <ShieldLogo className="h-9 w-9 shrink-0 drop-shadow-[0_0_10px_rgba(168,85,247,0.8)]" />
            <p className={`font-mono text-[11px] font-bold tracking-[0.35em] uppercase ${accent}`}>SOCShield Academy</p>
          </div>
          <p aria-hidden="true" className="mt-5 text-2xl">{gold ? "🏆" : cert.kind === "level" ? "🎓" : "🛡️"}</p>
          <h3 className="mt-1 text-[26px] leading-tight font-extrabold tracking-[0.08em] uppercase sm:text-4xl">
            Course Completion<br />Certificate
          </h3>
          <p className={`mt-2 font-mono text-[10px] tracking-[0.4em] uppercase ${accent}`}>· Digital Certificate ·</p>
          <p className="mt-5 text-sm text-white/85">This is to certify that</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <AvatarBadge avatarId={props.avatarId} avatarFrame={props.avatarFrame} size={36} name={props.name} />
            <p className={`text-3xl font-extrabold tracking-wide underline decoration-2 underline-offset-[6px] ${gold ? "decoration-amber-300" : "decoration-violet-300"}`}>{props.name}</p>
          </div>
          <p className="mt-4 text-sm text-white/85">has completed</p>
          <p className="mt-1 text-lg leading-snug font-bold sm:text-xl">{cert.title}</p>
          <p className="mt-0.5 text-sm text-white/80">{cert.subtitle}</p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/20 pt-4 font-mono text-[13px]">
            <span><span className={`tracking-[0.2em] uppercase ${accent}`}>Score</span><br /><strong className="text-base">{cert.score}%</strong></span>
            <span><span className={`tracking-[0.2em] uppercase ${accent}`}>Date</span><br /><strong className="text-base">{fmtDate(cert.issuedAt)}</strong></span>
          </div>
          <p className="mt-4 font-mono text-xs break-all text-white/90">Certificate ID: {cert.certId}</p>
          <p className="mt-1 text-[11px] text-white/70">Course completion certificate from SOCShield Academy. Verify this ID on the website.</p>
        </div>
      </div>
      <div className="no-print flex flex-wrap gap-2 bg-[var(--surface)] px-4 py-3">
        <button type="button" onClick={props.onPrint} className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]">
          ⬇️ Download / Print PDF
        </button>
        <button type="button" onClick={() => copy(verifyUrl, "Verify link")} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
          🔗 Copy verify link
        </button>
        <button type="button" onClick={() => copy(cert.certId ?? "", "Certificate ID")} className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
          Copy ID
        </button>
        <a href={linkedIn} target="_blank" rel="noreferrer" className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-[var(--border)]">
          Share on LinkedIn
        </a>
        <span className="cert-hint ml-auto self-center text-xs text-[var(--dim)]">💧 Move or tap the certificate — droplets react</span>
      </div>
    </article>
  );
}

export function VerifyCertificate(props: { initialId?: string }) {
  const [certId, setCertId] = useState(props.initialId ?? "");
  const [result, setResult] = useState<{ valid: boolean; name: string | null; title: string | null; score: number | null; issuedAt: string | null; certId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const check = async (id: string) => {
    if (!id.trim()) { setError("Type the certificate ID first."); return; }
    setBusy(true); setError("");
    try { setResult(await api.verifyCertificate({ certId: id.trim() })); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not check. Try again."); }
    finally { setBusy(false); }
  };
  useEffect(() => { if (props.initialId) void check(props.initialId); }, [props.initialId]);
  return (
    <section aria-label="Verify a certificate" className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="text-lg font-bold">🔎 Verify a certificate</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">Anyone can check a certificate. Type the ID, for example SSA-W1-ABC1234567. No login needed.</p>
      <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void check(certId); }}>
        <label className="flex-1">
          <span className="sr-only">Certificate ID</span>
          <input value={certId} onChange={(e) => setCertId(e.target.value)} placeholder="Certificate ID"
            className="w-full rounded-xl bg-[var(--surface-2)] px-4 py-3 font-mono text-sm ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)]" />
        </label>
        <button type="submit" disabled={busy} className="rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)] disabled:opacity-60">
          {busy ? "Checking…" : "Verify"}
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--red)]">{error}</p>}
      {result && (result.valid ? (
        <div role="status" className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
          <p className="font-bold text-[var(--green)]">✅ Valid certificate</p>
          <p className="mt-1"><strong>{result.name}</strong> — {result.title}</p>
          <p className="text-sm text-[var(--dim)]">Score {result.score}% · Issued {fmtDate(result.issuedAt)} · ID {result.certId}</p>
        </div>
      ) : (
        <p role="status" className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 font-semibold text-[var(--red)]">
          ❌ Not valid. No certificate with ID {result.certId}. Check the ID and try again.
        </p>
      ))}
    </section>
  );
}

export function CertificatesTab(props: { token: string; onNotice: (m: string) => void }) {
  const query = useQuery({ queryKey: ["certificates", props.token], queryFn: () => api.getCertificates({ token: props.token }) });
  const [printKey, setPrintKey] = useState<string | null>(null);
  useEffect(() => {
    if (!printKey) return;
    const t = window.setTimeout(() => { window.print(); setPrintKey(null); }, 60);
    return () => window.clearTimeout(t);
  }, [printKey]);
  if (query.isPending) return <p className="py-10 text-center text-[var(--dim)]">Loading your certificates…</p>;
  if (query.error || !query.data) return <p className="py-10 text-center text-[var(--red)]">Could not load certificates. Try again.</p>;
  const earned = query.data.certificates.filter((c) => c.certId);
  const locked = query.data.certificates.filter((c) => !c.certId);
  return (
    <div className="mt-6 space-y-4">
      <div className="no-print">
        <h2 className="text-2xl font-bold">🎓 My certificates</h2>
        <p className="mt-1 text-[var(--dim)]">
          Finish all lessons in a week and pass its Knowledge Check with 80% or more to earn that week&apos;s certificate.
          You have <strong>{earned.length}</strong> of {query.data.certificates.length} certificates.
        </p>
      </div>
      {earned.length === 0 && (
        <p className="no-print rounded-2xl bg-[var(--surface)] px-4 py-4 ring-1 ring-[var(--border)]">
          No certificate yet. Complete Week 1 lessons, pass the Knowledge Check, and your first certificate will appear here. 💪
        </p>
      )}
      {earned.map((cert) => (
        <CertificateCard key={cert.certKey} cert={cert} name={query.data.name}
          avatarId={query.data.avatarId} avatarFrame={query.data.avatarFrame}
          printing={printKey === cert.certKey} onPrint={() => setPrintKey(cert.certKey)} onNotice={props.onNotice} />
      ))}
      <div className="no-print space-y-4">
        <VerifyCertificate />
        <section aria-label="Locked certificates" className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
          <h3 className="text-lg font-bold">🔒 Still to earn</h3>
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {locked.map((c) => (
              <li key={c.certKey} className="flex items-center gap-3 py-2.5">
                <span aria-hidden="true">{c.kind === "final" ? "🏆" : c.kind === "level" ? "🎓" : "🛡️"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{c.title}</span>
                  <span className="block text-sm text-[var(--dim)]">{c.progress}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------ leaderboard ------------------------------ */

type BoardRow = { rank: number; name: string; avatarId: string; avatarFrame: string; xp: number; level: number; levelTitle: string; badges: number; lessons: number; isMe: boolean; isMaster: boolean; role: "master" | "learner" };

function BoardTable(props: { title: string; rows: BoardRow[]; xpLabel: string }) {
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <section aria-label={props.title} className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
      <h3 className="text-lg font-bold">{props.title}</h3>
      {props.rows.length === 0 ? <p className="mt-2 text-sm text-[var(--dim)]">No learners yet.</p> : (
        <ol className="mt-3 divide-y divide-[var(--border)]">
          {props.rows.map((r) => (
            <li key={`${r.rank}-${r.name}`} className={`flex items-center gap-3 rounded-xl px-2 py-2.5 ${r.isMe ? "bg-[var(--surface-2)] ring-1 ring-[var(--accent)]" : ""}`}>
              <span className="w-9 shrink-0 text-center font-mono font-bold">{medals[r.rank - 1] ?? `#${r.rank}`}</span>
              <AvatarBadge avatarId={r.avatarId} avatarFrame={r.avatarFrame} size={38} name={r.name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-bold">{r.name}{r.isMe ? " (you)" : ""}</span>
                  <MasterBadge show={r.isMaster} />
                </span>
                <span className="block text-xs text-[var(--dim)]">Lv {r.level} {r.levelTitle} · 🏅 {r.badges} badges · {r.lessons} lessons</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-mono font-bold">⭐ {r.xp.toLocaleString()}</span>
                <span className="block text-[11px] text-[var(--dim)]">{props.xpLabel}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function LeaderboardTab(props: { token: string }) {
  const query = useQuery({ queryKey: ["leaderboard", props.token], queryFn: () => api.getLeaderboard({ token: props.token }) });
  if (query.isPending) return <p className="py-10 text-center text-[var(--dim)]">Loading leaderboard…</p>;
  if (query.error || !query.data) return <p className="py-10 text-center text-[var(--red)]">Could not load leaderboard. Try again.</p>;
  const d = query.data;
  return (
    <div className="mt-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold">🏆 Leaderboard</h2>
        <p className="mt-1 text-[var(--dim)]">Top learners by XP. Earn XP from lessons, labs, quizzes, bosses and daily challenges.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-[var(--surface)] p-4 text-center ring-1 ring-[var(--accent)]">
          <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Your all-time rank</p>
          <p className="mt-1 text-3xl font-bold">#{d.myAllTimeRank}</p>
          <p className="text-sm text-[var(--dim)]">of {d.totalLearners} learners · ⭐ {d.myXp.toLocaleString()} XP</p>
        </div>
        <div className="rounded-3xl bg-[var(--surface)] p-4 text-center ring-1 ring-[var(--border)]">
          <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Your rank this week</p>
          <p className="mt-1 text-3xl font-bold">#{d.myWeekRank}</p>
          <p className="text-sm text-[var(--dim)]">⭐ {d.myWeekXp.toLocaleString()} XP this week (Mon–Sun)</p>
        </div>
      </div>
      <BoardTable title="⭐ All-time top learners" rows={d.allTime} xpLabel="total XP" />
      <BoardTable title="⚡ This week top learners" rows={d.thisWeek} xpLabel="XP this week" />
    </div>
  );
}

/* ---------------------------- daily challenge ---------------------------- */

interface DailyQuestion { id: string; week: number; part: string; q: string; options: string[]; answer: number; hint: string; why: string }

function hashSeed(text: string): number {
  let h = 2166136261;
  for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  const rand = () => { s = (Math.imul(s, 1103515245) + 12345) % 2147483648; return Math.abs(s) / 2147483648; };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Same 5 questions for everyone on a date: deterministic from the date. */
export function dailyQuestions(dateKey: string): DailyQuestion[] {
  const seed = hashSeed(`daily:${dateKey}`);
  const weeks = seededShuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], seed).slice(0, 5);
  return weeks.map((week, i) => {
    const bank = questionBank(week).filter((q) => q.part === (i % 2 === 0 ? "theory" : "practical"));
    const picked = bank[(seed + i * 7919) % bank.length]!;
    const [q, correct, w1, w2, w3, hint, why] = picked.tuple;
    const options = seededShuffle([correct, w1, w2, w3], seed + i * 131);
    return { id: picked.id, week, part: picked.part, q, options, answer: options.indexOf(correct), hint, why };
  });
}

function tomorrowCountdown(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const midnight = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1);
  const ms = midnight - ist.getTime();
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${m}m`;
}

export function DailyChallenge(props: { token: string; onNotice: (m: string) => void; compact?: boolean }) {
  const queryClient = useQueryClient();
  const date = istTodayKey();
  const status = useQuery({ queryKey: ["daily-challenge", props.token, date], queryFn: () => api.getDailyChallenge({ token: props.token }) });
  const questions = useMemo(() => dailyQuestions(date), [date]);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<{ correct: number; xpAwarded: number; streak: number; freezes: number; freezeUsed: boolean; freezeEarned: boolean } | null>(null);
  const submit = useMutation({
    mutationFn: (correct: number) => api.submitDailyChallenge({ token: props.token, date, correct }),
    onSuccess: (res) => {
      setResult(res);
      queryClient.invalidateQueries({ queryKey: ["state"] });
      queryClient.invalidateQueries({ queryKey: ["daily-challenge"] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    },
    onError: (e) => props.onNotice(e instanceof Error ? e.message : "Could not save challenge."),
  });
  const done = status.data?.done || result !== null;
  const correctShown = result?.correct ?? status.data?.correct ?? null;
  const streak = result?.streak ?? status.data?.streak ?? 0;
  const freezes = result?.freezes ?? status.data?.freezes ?? 1;
  const current = questions[index];

  const choose = (option: number) => {
    if (picked !== null || !current) return;
    setPicked(option);
    setAnswers((a) => [...a, option === current.answer]);
  };
  const next = () => {
    if (index + 1 < questions.length) { setIndex(index + 1); setPicked(null); setShowHint(false); }
    else submit.mutate(answers.filter(Boolean).length);
  };

  return (
    <section aria-label="Daily challenge" className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--amber)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">⚡ Daily Challenge</h3>
        <span className="text-sm font-semibold">🔥 {streak}-day streak · 🧊 {freezes} freeze{freezes === 1 ? "" : "s"}</span>
      </div>
      <p className="mt-1 text-sm text-[var(--dim)]">
        5 questions every day. +10 XP for each correct answer, +25 bonus for 5/5. One try per day.
        Miss one day? A freeze saves your streak. Earn a freeze every 7-day streak.
      </p>
      {status.isPending ? <p className="mt-3 text-sm text-[var(--dim)]">Loading today&apos;s challenge…</p>
      : done && !started ? (
        <div className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
          <p className="font-bold">✅ Done for today{correctShown !== null ? ` — ${correctShown}/5 correct` : ""}{result ? ` · +${result.xpAwarded} XP` : ""}</p>
          {result?.freezeUsed && <p className="text-sm">🧊 A freeze saved your streak.</p>}
          {result?.freezeEarned && <p className="text-sm">🎉 7-day streak — you earned a freeze!</p>}
          <p className="text-sm text-[var(--dim)]">Next challenge in about {tomorrowCountdown()} (midnight India time).</p>
        </div>
      ) : !started ? (
        <button type="button" onClick={() => setStarted(true)} className="mt-3 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)]">
          Start today&apos;s 5 questions
        </button>
      ) : result ? (
        <div className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
          <p className="text-lg font-bold">{result.correct === 5 ? "🏆 Perfect!" : result.correct >= 3 ? "🎉 Great work!" : "💪 Good try!"} {result.correct}/5 correct · +{result.xpAwarded} XP</p>
          <p className="text-sm">🔥 {result.streak}-day streak · 🧊 {result.freezes} freeze{result.freezes === 1 ? "" : "s"}</p>
          {result.freezeUsed && <p className="text-sm">🧊 A freeze saved your streak.</p>}
          {result.freezeEarned && <p className="text-sm">🎉 7-day streak — you earned a freeze!</p>}
          <p className="text-sm text-[var(--dim)]">Next challenge in about {tomorrowCountdown()}.</p>
        </div>
      ) : current ? (
        <div className="mt-3">
          <p className="font-mono text-xs text-[var(--dim)]">QUESTION {index + 1}/5 · WEEK {current.week} · {current.part.toUpperCase()}</p>
          <p className="mt-1.5 font-semibold">{current.q}</p>
          <div className="mt-3 grid gap-2">
            {current.options.map((option, i) => {
              const isAnswer = i === current.answer;
              const isPicked = picked === i;
              return (
                <button key={i} type="button" disabled={picked !== null} onClick={() => choose(i)}
                  aria-label={`Answer option ${i + 1}: ${option}`}
                  className={`rounded-2xl px-4 py-3 text-left text-sm ring-1 ${
                    picked === null ? "ring-[var(--border)] hover:bg-[var(--surface-2)]"
                    : isAnswer ? "bg-[var(--surface-2)] font-bold ring-[var(--green)]"
                    : isPicked ? "bg-[var(--surface-2)] ring-[var(--red)]" : "opacity-60 ring-[var(--border)]"
                  }`}>
                  {picked !== null && isAnswer ? "✅ " : picked !== null && isPicked ? "❌ " : ""}{option}
                </button>
              );
            })}
          </div>
          {picked === null && (
            <button type="button" onClick={() => setShowHint(true)} className="mt-2 text-sm font-semibold text-[var(--accent)]">💡 Show hint</button>
          )}
          {showHint && picked === null && <p className="mt-1 text-sm text-[var(--dim)]">Hint: {current.hint}</p>}
          {picked !== null && (
            <div className="mt-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3">
              <p className="font-bold">{picked === current.answer ? "✅ Correct!" : "❌ Not correct."}</p>
              <p className="mt-1 text-sm">{current.why}</p>
              <button type="button" onClick={next} disabled={submit.isPending}
                className="mt-3 rounded-full bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--on-accent)] disabled:opacity-60">
                {index + 1 < questions.length ? "Next question" : submit.isPending ? "Saving…" : "See my result"}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

export function DailyChallengeTab(props: { token: string; onNotice: (m: string) => void }) {
  return (
    <div className="mt-6 space-y-4">
      <div>
        <h2 className="text-2xl font-bold">⚡ Daily Challenge</h2>
        <p className="mt-1 text-[var(--dim)]">Five fresh questions every day, from all 14 weeks. Keep your streak alive!</p>
      </div>
      <DailyChallenge token={props.token} onNotice={props.onNotice} />
    </div>
  );
}
