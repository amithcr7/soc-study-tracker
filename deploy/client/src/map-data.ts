/* Learning Map (Amith, 2026-12-31: "bro i need map if i complete
   this module it will link to so and so").
   One node per module across every course, with three kinds of link:
   1. unlock — finishing this module opens the next one (sequential
      locking, Knowledge Check gate for SOC / Bug Bounty weeks,
      foundation gate for the Advanced level).
   2. bind — similar starter lessons in these modules share completion
      (BOUND_GROUPS from related-data.ts): complete one, the bound
      lesson in the other module counts done too, XP once.
   3. recommended — the roadmap order between courses (not a lock).
   Pure data/logic so tests can verify every node and link. */
import { WEEKS } from "./curriculum";
import { BB_WEEKS } from "./bugbounty-data";
import { BB_ADV_MODULES } from "./bugbounty-advanced-data";
import { BB_ADV_EXTRA_LESSONS } from "./bugbounty-advanced-lessons";
import { PS_LESSONS, PS_MODULES } from "./presecurity-data";
import { CS101_LESSONS, CS101_SECTIONS } from "./cs101-data";
import { CAREER_PATHS } from "./career-data";
import { ADV_MODULES, ADV_MODULE_LESSONS } from "./advanced-level-data";
import { BOUND_GROUPS, CATALOG_BY_ID } from "./related-data";

export type MapStage = "foundation" | "core" | "advanced" | "career";
export const MAP_STAGES: { id: MapStage; label: string; hint: string }[] = [
  { id: "foundation", label: "1 · Foundation", hint: "Start here — basics first" },
  { id: "core", label: "2 · Core courses", hint: "SOC Analyst + Bug Bounty" },
  { id: "advanced", label: "3 · Advanced", hint: "Opens after any one foundation path" },
  { id: "career", label: "4 · Career paths", hint: "Pick your job direction" },
];

export interface MapNode {
  id: string;
  course: string;
  courseLabel: string;
  stage: MapStage;
  chain: string; // sequential chain this node belongs to
  glyph: string;
  title: string;
  subtitle: string;
  lessonIds: string[];
  hash: string; // opens this module's content
}

export type MapEdgeKind = "unlock" | "foundation" | "recommended" | "bind";
export interface MapEdge {
  from: string;
  to: string;
  kind: MapEdgeKind;
  label: string;
}

function node(
  id: string, course: string, courseLabel: string, stage: MapStage, chain: string,
  glyph: string, title: string, subtitle: string, lessonIds: string[], hash: string,
): MapNode {
  return { id, course, courseLabel, stage, chain, glyph, title, subtitle, lessonIds, hash };
}

export const MAP_NODES: MapNode[] = [
  ...PS_MODULES.map((m) => node(
    `map-ps-m${m.num}`, "presecurity", "Pre Security", "foundation", "presecurity",
    "🌐", `Module ${m.num} · ${m.title}`, "Pre Security",
    PS_LESSONS.filter((l) => l.module === m.num).map((l) => l.id),
    `#/pre-security/module/${m.num}`,
  )),
  ...CS101_SECTIONS.map((s) => node(
    `map-cs101-m${s.num}`, "cs101", "Cyber Security 101", "foundation", "cs101",
    s.glyph, `Module ${s.num} · ${s.title}`, "Cyber Security 101",
    CS101_LESSONS.filter((l) => l.section === s.num).map((l) => l.id),
    `#/cyber-security-101/lesson/${CS101_LESSONS.find((l) => l.section === s.num)?.id ?? ""}`,
  )),
  ...WEEKS.map((w) => node(
    `map-soc-w${w.week}`, "soc", "SOC Analyst", "core", "soc",
    "🛡️", `Week ${w.week} · ${w.title}`, `SOC Analyst · ${w.phase}`,
    w.topics.map((t) => t.id),
    `#/soc-analyst/lesson/${w.topics[0]?.id ?? ""}`,
  )),
  ...BB_WEEKS.map((w) => node(
    `map-bb-w${w.week}`, "bugbounty", "Bug Bounty", "core", "bugbounty",
    "🐞", `Week ${w.week} · ${w.title}`, "Bug Bounty",
    w.lessons.map((l) => l.id),
    `#/bug-bounty/lesson/${w.lessons[0]?.id ?? ""}`,
  )),
  ...BB_ADV_MODULES.map((m) => node(
    `map-bb-adv-m${m.num}`, "bugbounty", "Bug Bounty · Advanced Real-Time", "core", "bugbounty",
    m.glyph, `Advanced Module ${m.num} · ${m.title}`, "Bug Bounty · Advanced Real-Time",
    [m.lesson.id, ...(BB_ADV_EXTRA_LESSONS[m.num] ?? []).map((l) => l.id)],
    `#/bug-bounty/lesson/${m.lesson.id}`,
  )),
  ...ADV_MODULES.map((m) => node(
    `map-${m.id}`, "advanced", `Advanced · ${m.track === "soc" ? "SOC" : "Bug Bounty"}`,
    "advanced", "advanced",
    m.glyph, `${m.track === "soc" ? "SOC" : "Bug Bounty"} Module ${m.num} · ${m.title}`,
    `Advanced · ${m.track === "soc" ? "SOC" : "Bug Bounty"} track`,
    (ADV_MODULE_LESSONS[m.id] ?? []).map((l) => l.id),
    `#/advanced/lesson/${(ADV_MODULE_LESSONS[m.id] ?? [])[0]?.id ?? ""}`,
  )),
  ...CAREER_PATHS.map((p) => node(
    `map-career-${p.id}`, `career:${p.id}`, p.title, "career", `career:${p.id}`,
    p.glyph, p.title, `${p.column} · ${p.sections.length} sections`,
    p.sections.flatMap((s) => s.lessons.map((l) => l.id)),
    `#/careers/${p.id}`,
  )),
];

export const MAP_NODE_BY_ID = new Map(MAP_NODES.map((n) => [n.id, n]));
export const MAP_NODE_OF_LESSON = new Map<string, MapNode>();
for (const n of MAP_NODES) for (const id of n.lessonIds) MAP_NODE_OF_LESSON.set(id, n);

/* Sequential chains in study order (career paths are single-node chains:
   lessons inside a path unlock one by one, paths themselves are open). */
export const MAP_CHAINS: { id: string; label: string; nodeIds: string[] }[] = (() => {
  const chains = new Map<string, { id: string; label: string; nodeIds: string[] }>();
  for (const n of MAP_NODES) {
    const chain = chains.get(n.chain) ?? { id: n.chain, label: n.courseLabel, nodeIds: [] };
    chain.nodeIds.push(n.id);
    chains.set(n.chain, chain);
  }
  return [...chains.values()];
})();

const sequentialEdges: MapEdge[] = MAP_CHAINS.flatMap((chain) =>
  chain.nodeIds.slice(1).map((to, i) => ({
    from: chain.nodeIds[i]!,
    to,
    kind: "unlock" as const,
    label: chain.id === "soc" || chain.id === "bugbounty"
      ? "Finish this module + pass its Knowledge Check (80%) → next module unlocks"
      : "Finish this module → next module unlocks",
  })),
);

/* Advanced foundation gate: any ONE of Pre Security, Cyber Security 101,
   or SOC Foundation Weeks 1-5 complete unlocks the Advanced level. */
const foundationEdges: MapEdge[] = [
  { from: "map-ps-m7", to: "map-adv-soc-m1", kind: "foundation",
    label: "Finish Pre Security (or CS101, or SOC Weeks 1-5) → Advanced level unlocks" },
  { from: "map-cs101-m14", to: "map-adv-soc-m1", kind: "foundation",
    label: "Finish Cyber Security 101 (or Pre Security, or SOC Weeks 1-5) → Advanced level unlocks" },
  { from: "map-soc-w5", to: "map-adv-soc-m1", kind: "foundation",
    label: "Finish SOC Foundation Weeks 1-5 (or Pre Security, or CS101) → Advanced level unlocks" },
];

/* Roadmap order between courses — guidance, not a lock. */
const recommendedEdges: MapEdge[] = [
  { from: "map-ps-m7", to: "map-cs101-m1", kind: "recommended", label: "Next step on the roadmap: Cyber Security 101" },
  { from: "map-cs101-m14", to: "map-soc-w1", kind: "recommended", label: "Next step: SOC Analyst course" },
  { from: "map-cs101-m14", to: "map-bb-w1", kind: "recommended", label: "Next step: Bug Bounty course" },
  { from: "map-soc-w14", to: "map-career-soc-level-1", kind: "recommended", label: "Job direction: SOC Level 1 career path" },
  { from: "map-bb-adv-m6", to: "map-career-jr-pentester", kind: "recommended", label: "Job direction: Jr Penetration Tester career path" },
];

/* Binding links at module level, aggregated from the 32 bound
   starter-lesson groups: completing the bound lesson in one module
   counts the same lesson done in the other module. */
const bindEdgeMap = new Map<string, MapEdge & { groups: string[] }>();
for (const group of BOUND_GROUPS) {
  const nodes = [...new Set(group.lessonIds
    .map((id) => MAP_NODE_OF_LESSON.get(id)?.id).filter((id): id is string => !!id))];
  for (const from of nodes) for (const to of nodes) {
    if (from === to) continue;
    const key = `${from}->${to}`;
    const existing = bindEdgeMap.get(key);
    if (existing) existing.groups.push(group.label);
    else bindEdgeMap.set(key, {
      from, to, kind: "bind", groups: [group.label],
      label: `Bound similar lessons: ${group.label} — complete it here, it counts done there too`,
    });
  }
}
for (const edge of bindEdgeMap.values()) {
  if (edge.groups.length > 1) {
    edge.label = `Bound similar lessons (${edge.groups.length}): ${edge.groups.join(", ")} — complete here, counts done there too`;
  }
}
const bindEdges: MapEdge[] = [...bindEdgeMap.values()].map(({ groups: _groups, ...edge }) => edge);

export const MAP_EDGES: MapEdge[] = [
  ...sequentialEdges, ...foundationEdges, ...recommendedEdges, ...bindEdges,
];

export function mapEdgesFrom(nodeId: string): MapEdge[] {
  return MAP_EDGES.filter((e) => e.from === nodeId);
}
export function mapEdgesTo(nodeId: string): MapEdge[] {
  return MAP_EDGES.filter((e) => e.to === nodeId);
}
/** Bound similar modules: completing a bound lesson here counts there. */
export function boundMapNodes(nodeId: string): { node: MapNode; label: string }[] {
  return mapEdgesFrom(nodeId).filter((e) => e.kind === "bind")
    .map((e) => ({ node: MAP_NODE_BY_ID.get(e.to)!, label: e.label }))
    .filter((x) => !!x.node);
}
/** Bound starter lessons inside this module and their equivalents. */
export function boundLessonsInNode(nodeId: string) {
  const n = MAP_NODE_BY_ID.get(nodeId);
  if (!n) return [];
  const own = new Set(n.lessonIds);
  return BOUND_GROUPS
    .filter((g) => g.lessonIds.some((id) => own.has(id)))
    .map((g) => ({
      label: g.label,
      here: g.lessonIds.filter((id) => own.has(id)).map((id) => CATALOG_BY_ID.get(id)!).filter(Boolean),
      elsewhere: g.lessonIds.filter((id) => !own.has(id)).map((id) => CATALOG_BY_ID.get(id)!).filter(Boolean),
    }));
}

export type MapNodeStatus = "complete" | "current" | "open" | "locked";
export interface MapContext {
  master: boolean;
  /** SOC Knowledge Check weeks passed (1-14). */
  socKcPassed: Set<number>;
  /** Bug Bounty Knowledge Check weeks passed (1-8). */
  bbKcPassed: Set<number>;
  /** Advanced foundation gate passed (server-computed). */
  advancedUnlocked: boolean;
}

export function mapNodeProgress(n: MapNode, done: Set<string>): { done: number; total: number; pct: number } {
  const doneCount = n.lessonIds.filter((id) => done.has(id)).length;
  const total = n.lessonIds.length;
  return { done: doneCount, total, pct: total ? Math.round((doneCount / total) * 100) : 0 };
}

function chainIndex(n: MapNode): { chain: { id: string; label: string; nodeIds: string[] }; idx: number } {
  const chain = MAP_CHAINS.find((c) => c.id === n.chain)!;
  return { chain, idx: chain.nodeIds.indexOf(n.id) };
}

export function mapNodeUnlocked(n: MapNode, done: Set<string>, ctx: MapContext): boolean {
  if (ctx.master) return true; // Master ID: no course locks, states still shown
  if (n.lessonIds.some((id) => done.has(id))) return true; // started stays open
  if (n.chain.startsWith("career:")) return true; // paths open, lessons sequential inside
  const { chain, idx } = chainIndex(n);
  if (n.chain === "advanced" && !ctx.advancedUnlocked) return false;
  if (idx <= 0) return true;
  const prev = MAP_NODE_BY_ID.get(chain.nodeIds[idx - 1]!)!;
  if (!prev.lessonIds.every((id) => done.has(id))) return false;
  // SOC / Bug Bounty weeks also need the Knowledge Check (80%).
  if (n.chain === "soc") {
    const prevWeek = Number(prev.id.replace("map-soc-w", ""));
    if (!ctx.socKcPassed.has(prevWeek)) return false;
  }
  if (n.chain === "bugbounty" && prev.id.startsWith("map-bb-w")) {
    const prevWeek = Number(prev.id.replace("map-bb-w", ""));
    if (!ctx.bbKcPassed.has(prevWeek)) return false;
  }
  return true;
}

export function mapNodeStatus(n: MapNode, done: Set<string>, ctx: MapContext): MapNodeStatus {
  const progress = mapNodeProgress(n, done);
  if (progress.total > 0 && progress.done >= progress.total) return "complete";
  if (!mapNodeUnlocked(n, done, ctx)) return "locked";
  // Current = the frontier module of its chain (first incomplete,
  // unlocked module in study order). Other unlocked modules are open.
  const { chain } = chainIndex(n);
  const frontier = chain.nodeIds
    .map((id) => MAP_NODE_BY_ID.get(id)!)
    .find((x) => mapNodeProgress(x, done).done < x.lessonIds.length && mapNodeUnlocked(x, done, ctx));
  return frontier?.id === n.id ? "current" : "open";
}

/** "If I complete this, what next" — every chain's current module with
    what finishing it unlocks and which similar modules it binds to. */
export function mapWhatNext(done: Set<string>, ctx: MapContext) {
  return MAP_CHAINS
    .map((chain) => {
      const current = chain.nodeIds
        .map((id) => MAP_NODE_BY_ID.get(id)!)
        .find((n) => mapNodeStatus(n, done, ctx) === "current");
      if (!current) return null;
      return {
        chainLabel: chain.label,
        node: current,
        unlocks: mapEdgesFrom(current.id).filter((e) => e.kind !== "bind"),
        binds: boundMapNodes(current.id),
      };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
}

export const MAP_TOTAL_LESSONS = MAP_NODES.reduce((sum, n) => sum + n.lessonIds.length, 0);
