import { useMemo, useState } from "react";

/* Curated free YouTube references. Every URL below was verified via web
   search results on 2026-12-24 — never guess video IDs. Playlists have
   no single thumbnail, so they show a 🎬 tile instead. */

export interface VideoRef {
  title: string;
  channel: string;
  week: number;
  topic: string;
  url: string;
  watchFor: string;
}

const v = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export const VIDEOS: VideoRef[] = [
  { week: 1, topic: "Networking", title: "Understanding the OSI Model - CompTIA Network+ N10-009 - 1.1", channel: "Professor Messer", url: v("AYgXr1dynKU"), watchFor: "Watch for: the 7 layers, in simple order. This is Week 1's base." },
  { week: 1, topic: "Networking", title: "How a DNS Server (Domain Name System) works", channel: "PowerCert Animated Videos", url: v("mpQZVYPuDGU"), watchFor: "Watch for: how a name becomes an IP address, step by step." },
  { week: 1, topic: "Networking", title: "CompTIA N10-009 Network+ Training Course (playlist)", channel: "Professor Messer", url: "https://www.youtube.com/playlist?list=PLG49S3nxzAnl_tQe3kvnmeMid0mjF8Le8", watchFor: "Watch for: full free Network+ course. Pick the topic you are studying." },
  { week: 2, topic: "Traffic analysis", title: "Wireshark Tutorial for Beginners | Network Scanning Made Easy", channel: "YouTube", url: v("qTaOZrDnMzQ"), watchFor: "Watch for: capture, filters, and following one conversation." },
  { week: 2, topic: "Traffic analysis", title: "10 Wireshark Filters for Beginners (And When to Use Them)", channel: "YouTube", url: v("dow-IV78Yhk"), watchFor: "Watch for: display filters that find DNS and bad traffic fast." },
  { week: 3, topic: "Linux", title: "Linux for Hackers // EP 1 (FREE Linux course for beginners)", channel: "NetworkChuck", url: v("VbEx7B_PTOE"), watchFor: "Watch for: pwd, ls, cd — your first terminal commands." },
  { week: 3, topic: "Linux", title: "60 Linux Commands you NEED to know (in 10 minutes)", channel: "NetworkChuck", url: v("gd7BXuUQ91w"), watchFor: "Watch for: grep, ps, ss, tail — commands analysts use daily." },
  { week: 3, topic: "Linux", title: "the Linux File System explained // Linux for Hackers // EP 2", channel: "NetworkChuck", url: v("A3G-3hp88mo"), watchFor: "Watch for: where logs live — /var, /etc, /home." },
  { week: 4, topic: "Windows / AD", title: "Windows Logging for SOC | TryHackMe Walkthrough Guide", channel: "YouTube", url: v("hHJXO5imKuI"), watchFor: "Watch for: Event IDs 4624 and 4625 — success and failed login." },
  { week: 4, topic: "Windows / AD", title: "Master Microsoft Active Directory Part 1: Step-by-Step Homelab Setup for Beginners", channel: "YouTube", url: v("787TX-3Ew34"), watchFor: "Watch for: domain controller, users, groups, and GPO basics." },
  { week: 4, topic: "Windows / AD", title: "Active Directory vs Entra ID: Why Does Every Company Have Both?", channel: "YouTube", url: v("HTuXrhkXViw"), watchFor: "Watch for: ticket vs token — AD in office, Entra ID in cloud." },
  { week: 5, topic: "Security fundamentals", title: "Security Operations Center (SOC) Explained", channel: "IBM Technology", url: v("OHkWXFheSKM"), watchFor: "Watch for: people, process, and tools inside a real SOC." },
  { week: 5, topic: "Security fundamentals", title: "CompTIA SY0-701 Security+ Training Course (playlist)", channel: "Professor Messer", url: "https://www.youtube.com/playlist?list=PLG49S3nxzAnl4QDVqK-hOnoqcSKEIDDuv", watchFor: "Watch for: CIA triad and security controls, in exam order." },
  { week: 6, topic: "SOC / MITRE", title: "MITRE ATT&CK Framework Explained in 18 Minutes", channel: "YouTube", url: v("T8IyN-wdkoI"), watchFor: "Watch for: tactic = why, technique = how. Great for interviews." },
  { week: 6, topic: "SOC / MITRE", title: "Cyber Kill Chain vs MITRE ATT&CK: 14 Tactics, 200+ Techniques", channel: "YouTube", url: v("B9Ruo2eCpj8"), watchFor: "Watch for: how ATT&CK maps one full attack, start to end." },
  { week: 7, topic: "Splunk / SPL", title: "The First Splunk Investigation Every Cybersecurity Beginner Should Try", channel: "YouTube", url: v("80R15kZuZPc"), watchFor: "Watch for: searching Event ID 4625 to catch brute force." },
  { week: 7, topic: "Splunk / SPL", title: "5 Splunk Queries Every SOC Analyst Must Know", channel: "YouTube", url: v("e7QkaTyBbYk"), watchFor: "Watch for: stats, table, sort — and 5 daily analyst queries." },
  { week: 8, topic: "Sentinel / KQL", title: "Learn Live - Introduction to Kusto Query Language", channel: "Microsoft", url: v("9NZDQDcdNVI"), watchFor: "Watch for: where, summarize, and join — KQL building blocks." },
  { week: 8, topic: "Phishing", title: "TryHackMe SAL1 | Phishing Email Analysis – The Greenholt Phish (SOC Level 1)", channel: "YouTube", url: v("1nt7CFYr-l8"), watchFor: "Watch for: headers, reply-to mismatch, SPF and DMARC checks." },
  { week: 8, topic: "Phishing", title: "SOC Analyst Phishing Email Investigation Lab | SPF, DKIM, DMARC & Header Analysis", channel: "YouTube", url: v("kWdwMbwG3Ao"), watchFor: "Watch for: full phishing triage, step by step." },
  { week: 9, topic: "Wazuh lab", title: "Setup Your Own FREE SIEM at Home! - Wazuh", channel: "YouTube", url: v("bltbJ2TUQWU"), watchFor: "Watch for: Wazuh server + Linux and Windows agents." },
  { week: 9, topic: "Wazuh lab", title: "This is a FREE Cybersecurity SIEM Lab in UNDER 15 minutes | SOC ANALYST", channel: "YouTube", url: v("QT81wcuoRFY"), watchFor: "Watch for: file integrity monitoring alert, live." },
  { week: 10, topic: "Incident response", title: "Incident Response Explained: 7 Steps and NIST SP 800-61 Rev. 3", channel: "YouTube", url: v("u_5swJ1C27k"), watchFor: "Watch for: event vs alert vs incident, and the 7 steps." },
  { week: 10, topic: "Incident response", title: "Incident Response Explained | Your First Breach, Step by Step", channel: "YouTube", url: v("YhKw_Dzwg1A"), watchFor: "Watch for: contain first — do not just power off the PC." },
  { week: 11, topic: "Security+", title: "CompTIA SY0-701 Security+ Training Course (playlist)", channel: "Professor Messer", url: "https://www.youtube.com/playlist?list=PLG49S3nxzAnl4QDVqK-hOnoqcSKEIDDuv", watchFor: "Watch for: one video per exam objective. Revise weak topics." },
  { week: 11, topic: "Security+", title: "Professor Messer's Security+ SY0-701 Study Group - February 2026", channel: "Professor Messer", url: v("Z4he44a3tMs"), watchFor: "Watch for: practice questions explained slowly." },
  { week: 12, topic: "Interview", title: "Top 20 SOC Analyst Interview Questions 2026 | Intellipaat", channel: "Intellipaat", url: v("ukaZwBPJZFs"), watchFor: "Watch for: fresher questions first — SIEM, CIA, IDS vs IPS." },
  { week: 12, topic: "Interview", title: "The 3 Questions Every Cybersecurity Interview Will Ask (And How to Answer Them)", channel: "Simply Cyber", url: v("uA8Mm4PVGzc"), watchFor: "Watch for: 'Tell me about yourself' without rambling." },
  { week: 13, topic: "Sigma / YARA", title: "Sigma vs YARA: one reads logs, one reads files. YARA rule anatomy explained", channel: "YouTube", url: v("cLemAiIfa1M"), watchFor: "Watch for: Sigma = logs, YARA = files. Simple and clear." },
  { week: 13, topic: "Malware", title: "Malware & Computer Viruses Full Course: Beginner to Advanced | Ransomware & Analysis", channel: "YouTube", url: v("x_lxAs3QIYI"), watchFor: "Watch for: safe lab, static vs dynamic analysis, IOCs." },
  { week: 14, topic: "DFIR / Cloud", title: "DFIR 101: Digital Forensics Essentials | Kathryn Hedley", channel: "SANS DFIR", url: v("eftOgRsHK4A"), watchFor: "Watch for: what digital evidence is, and where to find it." },
  { week: 14, topic: "DFIR / Cloud", title: "Memory Forensics and Live Analysis: Fileless Malware, WinPmem and FTK", channel: "YouTube", url: v("eulq05EXlbI"), watchFor: "Watch for: RAM first — volatile data is lost on shutdown." },
  { week: 14, topic: "DFIR / Cloud", title: "I Interview SOC Analysts. Here's What I Look For", channel: "YouTube", url: v("yy7U1_lZaGo"), watchFor: "Watch for: leaked AWS key — CloudTrail, IAM, containment." },
];

export function videosForWeek(week: number): VideoRef[] {
  return VIDEOS.filter((x) => x.week === week);
}

function thumb(url: string): string | null {
  const m = url.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : null;
}

function embedUrl(url: string): string | null {
  const list = url.match(/[?&]list=([A-Za-z0-9_-]+)/);
  if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list[1]}&autoplay=1&rel=0`;
  const m = url.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` : null;
}

export function VideoCard({ video }: { video: VideoRef }) {
  const t = thumb(video.url);
  const embed = embedUrl(video.url);
  const [playing, setPlaying] = useState(false);
  return (
    <article className="overflow-hidden rounded-2xl bg-[var(--surface)] ring-1 ring-[var(--border)]">
      {playing && embed ? (
        <div className="aspect-video w-full bg-black">
          <iframe
            src={embed}
            title={video.title}
            className="h-full w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => embed && setPlaying(true)}
          aria-label={`Play here: ${video.title}`}
          className="relative block aspect-video w-full"
        >
          {t ? (
            <img src={t} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-[var(--surface-2)] text-5xl">🎬</span>
          )}
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/70 text-2xl text-white ring-2 ring-white/70">▶</span>
          </span>
        </button>
      )}
      <div className="p-4">
        <p className="font-mono text-xs text-[var(--dim)]">Week {video.week} · {video.topic}</p>
        <h3 className="mt-1 font-bold leading-snug">{video.title}</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{video.channel} · free · plays here</p>
        <p className="mt-2 text-sm">{video.watchFor}</p>
        {!playing && <p className="mt-3 font-semibold text-[var(--accent)]">▶ Play here</p>}
      </div>
    </article>
  );
}

export function VideosTab() {
  const [query, setQuery] = useState("");
  const [week, setWeek] = useState(0);
  const topics = useMemo(() => [...new Set(VIDEOS.map((x) => x.topic))], []);
  const [topic, setTopic] = useState("");
  const list = VIDEOS.filter(
    (x) =>
      (week === 0 || x.week === week) &&
      (!topic || x.topic === topic) &&
      (!query.trim() ||
        `${x.title} ${x.channel} ${x.topic} week ${x.week}`.toLowerCase().includes(query.trim().toLowerCase())),
  );
  return (
    <section className="mt-6 space-y-4">
      <div className="rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--border)]">
        <h2 className="text-2xl font-bold">🎬 Video references</h2>
        <p className="mt-1 text-[var(--dim)]">
          {VIDEOS.length} free YouTube videos, matched to your 14 weeks. Watch one, then do the lesson lab.
          Tap a video — it plays here, on this same screen.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos… e.g. Splunk"
            aria-label="Search videos"
            className="min-h-11 flex-1 rounded-full bg-[var(--surface-2)] px-4 ring-1 ring-[var(--border)]"
          />
          <select value={week} onChange={(e) => setWeek(Number(e.target.value))} aria-label="Filter by week" className="min-h-11 rounded-full bg-[var(--surface-2)] px-3 ring-1 ring-[var(--border)]">
            <option value={0}>All weeks</option>
            {Array.from({ length: 14 }, (_, i) => (
              <option key={i + 1} value={i + 1}>Week {i + 1}</option>
            ))}
          </select>
          <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filter by topic" className="min-h-11 rounded-full bg-[var(--surface-2)] px-3 ring-1 ring-[var(--border)]">
            <option value="">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="rounded-2xl bg-[var(--surface)] p-5 text-[var(--dim)] ring-1 ring-[var(--border)]">No video matches. Try another word, or clear the filters.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((x) => (
            <VideoCard key={`${x.week}-${x.url}-${x.title}`} video={x} />
          ))}
        </div>
      )}
    </section>
  );
}

export function VideosHomeCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="mt-4 block w-full rounded-3xl bg-[var(--surface)] p-5 text-left ring-1 ring-[var(--border)]"
    >
      <span className="text-lg font-bold">🎬 Video references</span>
      <span className="mt-1 block text-sm text-[var(--dim)]">
        {VIDEOS.length} free YouTube videos matched to your 14 weeks — Professor Messer, NetworkChuck, IBM, SANS and more.
      </span>
      <span className="mt-2 block font-semibold text-[var(--accent)]">Watch videos →</span>
    </button>
  );
}

export function LessonVideos({ week }: { week: number }) {
  const list = videosForWeek(week);
  if (!list.length) return null;
  return (
    <div className="mt-6">
      <h3 className="font-bold">🎬 Watch reference — Week {week} videos (free)</h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {list.map((x) => (
          <VideoCard key={`${x.url}-${x.title}`} video={x} />
        ))}
      </div>
    </div>
  );
}
