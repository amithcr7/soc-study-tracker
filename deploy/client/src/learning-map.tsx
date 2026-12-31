import { useMemo, useState } from "react";
import {
  MAP_CHAINS, MAP_NODES, MAP_NODE_BY_ID, MAP_STAGES, MAP_TOTAL_LESSONS,
  boundLessonsInNode, boundMapNodes, mapEdgesFrom, mapEdgesTo,
  mapNodeProgress, mapNodeStatus, mapWhatNext,
  type MapContext, type MapNode, type MapNodeStatus,
} from "./map-data";
import { MASTER_OPEN_NOTE } from "./master-open";
import { DifficultyBadge, DifficultyLegend, DifficultySignal } from "./difficulty";

/* Learning Map (Amith, 2026-12-31: "bro i need map if i complete
   this module it will link to so and so").
   Visual node map: complete this module -> it unlocks / binds to
   those modules. Columns = roadmap stages, nodes connected top to
   bottom in study order, click a node for its detail panel. */

/* Colorful bubble tint per course (original palette). */
const COURSE_COLORS: Record<string, string> = {
  presecurity: "#22D3EE", cs101: "#818CF8", soc: "#34D399",
  bugbounty: "#F87171", advanced: "#FBBF24",
};
function bubbleColor(course: string): string {
  if (course.startsWith("career:")) return "#E879F9";
  return COURSE_COLORS[course] ?? "#34D399";
}

const STATUS_META: Record<MapNodeStatus, { icon: string; label: string; cls: string }> = {
  complete: { icon: "✅", label: "Complete", cls: "text-[var(--green)] ring-[var(--green)]" },
  current: { icon: "▶️", label: "Current — do this now", cls: "text-[var(--accent)] ring-[var(--accent)]" },
  open: { icon: "🔓", label: "Open", cls: "text-[var(--dim)] ring-[var(--border)]" },
  locked: { icon: "🔒", label: "Locked", cls: "text-[var(--dim)] ring-[var(--border)]" },
};

function NodeCard(props: {
  node: MapNode;
  status: MapNodeStatus;
  done: Set<string>;
  selected: boolean;
  highlighted: boolean;
  onSelect: (id: string) => void;
}) {
  const { node, status } = props;
  const progress = mapNodeProgress(node, props.done);
  const binds = boundMapNodes(node.id).length;
  const meta = STATUS_META[status];
  return (
    <button
      type="button"
      onClick={() => props.onSelect(node.id)}
      aria-pressed={props.selected}
      aria-label={`${node.courseLabel}: ${node.title}. ${meta.label}. ${progress.done} of ${progress.total} lessons done.${binds ? ` Bound to ${binds} similar modules.` : ""} Tap for links.`}
      style={{
        ["--bubble-glow" as string]: `${bubbleColor(node.course)}99`,
        ["--bubble-color" as string]: bubbleColor(node.course),
      }}
      className={`map-bubble glass-bubble flex h-44 w-full flex-col rounded-[2rem] p-4 text-left ring-2 ${
        props.selected
          ? "map-bubble-selected ring-[var(--accent)]"
          : props.highlighted
            ? "ring-[var(--amber)]"
            : status === "current"
              ? "glow-current ring-[var(--accent)]"
              : status === "complete"
                ? "ring-[var(--green)]"
                : "ring-[var(--border)]"
      } ${status === "locked" ? "opacity-60" : ""}`}
    >
      <span className="bubble-tooltip" aria-hidden="true">{meta.label} — tap to see what it unlocks and binds to.</span>
      <span className="flex items-start justify-between gap-2">
        <span className="text-lg leading-none" aria-hidden="true">{node.glyph}</span>
        <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ring-1 ${meta.cls}`}>
          {meta.icon} {status === "current" ? "Current" : meta.label}
        </span>
      </span>
      <span className="mt-1.5 line-clamp-2 block min-h-10 text-sm leading-snug font-bold">{node.title}</span>
      <span className="mt-0.5 line-clamp-1 block min-h-4 text-xs text-[var(--dim)]">{node.subtitle}</span>
      <span className="mt-auto block h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <span
          className={`block h-full rounded-full ${status === "complete" ? "bg-[var(--green)]" : "bg-[var(--accent)]"}`}
          style={{ width: `${progress.pct}%` }}
        />
      </span>
      <span className="mt-1 flex items-center justify-between font-mono text-[11px] text-[var(--dim)]">
        <span className="inline-flex items-center gap-1.5"><DifficultySignal label={node.stage === "foundation" ? "Beginner" : node.stage === "advanced" ? "Advanced" : "Intermediate"} />{progress.done}/{progress.total} lessons · {progress.pct}%</span>
        {binds > 0 && <span aria-label="Bound similar modules">🔗 {binds}</span>}
      </span>
    </button>
  );
}

function Connector(props: { label?: string }) {
  return (
    <div className="flex flex-col items-center py-0.5" aria-hidden="true">
      <span className="h-3 w-0.5 bg-[var(--border)]" />
      <span className="text-[10px] leading-none text-[var(--accent)]">▼</span>
      {props.label && <span className="mt-0.5 text-center font-mono text-[10px] text-[var(--dim)]">{props.label}</span>}
    </div>
  );
}

export function LearningMapPage(props: {
  done: Set<string>;
  socKcPassed: Set<number>;
  bbKcPassed: Set<number>;
  advancedUnlocked: boolean;
  isMaster?: boolean;
}) {
  const ctx: MapContext = useMemo(() => ({
    master: !!props.isMaster,
    socKcPassed: props.socKcPassed,
    bbKcPassed: props.bbKcPassed,
    advancedUnlocked: props.advancedUnlocked,
  }), [props.isMaster, props.socKcPassed, props.bbKcPassed, props.advancedUnlocked]);

  const statusOf = useMemo(() => {
    const map = new Map<string, MapNodeStatus>();
    for (const n of MAP_NODES) map.set(n.id, mapNodeStatus(n, props.done, ctx));
    return map;
  }, [props.done, ctx]);

  const whatNext = useMemo(() => mapWhatNext(props.done, ctx), [props.done, ctx]);
  // Main chains first; career paths only once started (20 open paths
  // would flood the "what next" strip).
  const whatNextShown = whatNext.filter(
    (x) => !x.node.chain.startsWith("career:") || mapNodeProgress(x.node, props.done).done > 0,
  );

  const [selectedId, setSelectedId] = useState<string>(
    () => whatNextShown[0]?.node.id ?? "map-ps-m1",
  );
  const selected = MAP_NODE_BY_ID.get(selectedId) ?? MAP_NODES[0]!;
  const selectedStatus = statusOf.get(selected.id) ?? "open";
  const selectedProgress = mapNodeProgress(selected, props.done);
  const unlocks = mapEdgesFrom(selected.id).filter((e) => e.kind !== "bind");
  const binds = boundMapNodes(selected.id);
  const boundLessons = boundLessonsInNode(selected.id);
  const comesFrom = mapEdgesTo(selected.id).filter((e) => e.kind !== "bind");
  const highlighted = new Set<string>([
    ...unlocks.map((e) => e.to),
    ...binds.map((b) => b.node.id),
  ]);

  const totalDone = MAP_NODES.reduce((sum, n) => sum + mapNodeProgress(n, props.done).done, 0);
  const completeCount = MAP_NODES.filter((n) => statusOf.get(n.id) === "complete").length;

  const selectAndScroll = (id: string) => {
    setSelectedId(id);
    document.getElementById("map-detail")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <section className="learning-map-page mx-auto mt-6 max-w-6xl text-left">
      <div className="rounded-3xl bg-[var(--surface)] p-5">
        <p className="font-mono text-xs tracking-widest text-[var(--dim)] uppercase">Learning Map</p>
        <h2 className="mt-1 text-2xl font-bold">🗺️ Complete this module → it links to so and so</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--dim)]">
          Every module in every course on one map. Follow the arrows down: finishing a module
          unlocks the next one. 🔗 means similar lessons are bound together — complete the
          lesson in one module and it counts done in the bound module too. Tap any module to
          see exactly what it unlocks and what it binds to.
        </p>
        {props.isMaster && (
          <p className="mt-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold">{MASTER_OPEN_NOTE}</p>
        )}
        <p className="mt-3 font-mono text-xs text-[var(--dim)]">
          {MAP_NODES.length} modules · {MAP_TOTAL_LESSONS} lessons · {completeCount} modules complete · {totalDone}/{MAP_TOTAL_LESSONS} lessons done
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          {(Object.keys(STATUS_META) as MapNodeStatus[]).map((s) => (
            <span key={s} className={`rounded-full px-2.5 py-1 ring-1 ${STATUS_META[s].cls}`}>
              {STATUS_META[s].icon} {STATUS_META[s].label}
            </span>
          ))}
          <span className="rounded-full px-2.5 py-1 text-[var(--amber)] ring-1 ring-[var(--amber)]">
            🔗 Bound similar module
          </span>
          <span className="rounded-full px-2.5 py-1 text-[var(--dim)] ring-1 ring-[var(--border)]">
            ▼ Unlocks next
          </span>
        </div>
      </div>

      {/* If I complete this, what next */}
      <div className="mt-4 rounded-3xl bg-[var(--surface)] p-5">
        <h3 className="text-lg font-bold">▶️ If I complete this, what next?</h3>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Your current module in each course, and what finishing it opens.
        </p>
        {whatNextShown.length === 0 ? (
          <p className="mt-3 text-sm font-semibold text-[var(--green)]">
            🎉 Every started course is complete. Pick a career path on the map to keep going.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {whatNextShown.map((x) => (
              <article key={x.node.id} className="rounded-2xl bg-[var(--surface-2)] p-4">
                <p className="font-mono text-[11px] tracking-widest text-[var(--dim)] uppercase">{x.chainLabel}</p>
                <button type="button" onClick={() => selectAndScroll(x.node.id)}
                  className="mt-1 text-left font-bold text-[var(--accent)] underline-offset-2 hover:underline"
                  aria-label={`Show links for current module ${x.node.title}`}>
                  {x.node.glyph} {x.node.title}
                </button>
                <ul className="mt-2 space-y-1 text-sm">
                  {x.unlocks.map((e) => (
                    <li key={`${e.kind}-${e.to}`}>
                      {e.kind === "recommended" ? "🧭" : "🔓"} Completing this{" "}
                      {e.kind === "recommended" ? "leads to" : "unlocks"}{" "}
                      <button type="button" onClick={() => selectAndScroll(e.to)}
                        className="font-semibold underline-offset-2 hover:underline">
                        {MAP_NODE_BY_ID.get(e.to)?.title}
                      </button>
                    </li>
                  ))}
                  {x.binds.length > 0 && (
                    <li>
                      🔗 Bound similar: {x.binds.map((b, i) => (
                        <span key={b.node.id}>
                          {i > 0 && ", "}
                          <button type="button" onClick={() => selectAndScroll(b.node.id)}
                            className="font-semibold underline-offset-2 hover:underline">
                            {b.node.courseLabel} · {b.node.title}
                          </button>
                        </span>
                      ))}
                    </li>
                  )}
                  {x.unlocks.length === 0 && x.binds.length === 0 && (
                    <li>🏁 Last module in this course — finishing it completes the course.</li>
                  )}
                </ul>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Detail panel for the tapped module */}
      <div id="map-detail" className="mt-4 scroll-mt-24 rounded-3xl bg-[var(--surface)] p-5 ring-1 ring-[var(--accent)]">
        <p className="font-mono text-[11px] tracking-widest text-[var(--dim)] uppercase">
          {selected.courseLabel} · {STATUS_META[selectedStatus].icon} {STATUS_META[selectedStatus].label}
        </p>
        <h3 className="mt-1 text-xl font-bold">{selected.glyph} {selected.title}</h3>
        <p className="mt-1 font-mono text-xs text-[var(--dim)]">
          {selectedProgress.done}/{selectedProgress.total} lessons done · {selectedProgress.pct}%
        </p>
        <p className="mt-2"><DifficultyBadge label={selected.stage === "foundation" ? "Beginner" : selected.stage === "advanced" ? "Advanced" : "Intermediate"} /></p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${selectedProgress.pct}%` }} />
        </div>
        <a href={selected.path}
          className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]"
          aria-label={`Open module content: ${selected.title}`}>
          Open this module →
        </a>

        {comesFrom.length > 0 && (
          <div className="mt-4">
            <h4 className="font-bold">⬅️ Comes after</h4>
            <ul className="mt-1 space-y-1 text-sm">
              {comesFrom.map((e) => (
                <li key={`${e.kind}-${e.from}`}>
                  <button type="button" onClick={() => selectAndScroll(e.from)}
                    className="font-semibold underline-offset-2 hover:underline">
                    {MAP_NODE_BY_ID.get(e.from)?.courseLabel} · {MAP_NODE_BY_ID.get(e.from)?.title}
                  </button>{" "}
                  <span className="text-[var(--dim)]">— {e.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4">
          <h4 className="font-bold">🔓 Completing this module unlocks / leads to</h4>
          {unlocks.length === 0 ? (
            <p className="mt-1 text-sm text-[var(--dim)]">
              🏁 This is the last module in its course — finishing it completes the course.
            </p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {unlocks.map((e) => (
                <li key={`${e.kind}-${e.to}`}>
                  {e.kind === "foundation" ? "🚀" : e.kind === "recommended" ? "🧭" : "🔓"}{" "}
                  <button type="button" onClick={() => selectAndScroll(e.to)}
                    className="font-semibold underline-offset-2 hover:underline">
                    {MAP_NODE_BY_ID.get(e.to)?.courseLabel} · {MAP_NODE_BY_ID.get(e.to)?.title}
                  </button>{" "}
                  <span className="text-[var(--dim)]">— {e.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-4">
          <h4 className="font-bold">🔗 Bound similar modules — already completed counts there</h4>
          {binds.length === 0 ? (
            <p className="mt-1 text-sm text-[var(--dim)]">
              No bound starter lessons in this module. Similar topics still cross-link inside each lesson.
            </p>
          ) : (
            <>
              <ul className="mt-1 space-y-1 text-sm">
                {binds.map((b) => (
                  <li key={b.node.id}>
                    🔗{" "}
                    <button type="button" onClick={() => selectAndScroll(b.node.id)}
                      className="font-semibold underline-offset-2 hover:underline">
                      {b.node.courseLabel} · {b.node.title}
                    </button>{" "}
                    <span className="text-[var(--dim)]">— {b.label}</span>
                  </li>
                ))}
              </ul>
              <ul className="mt-2 space-y-1 text-sm text-[var(--dim)]">
                {boundLessons.map((g) => (
                  <li key={g.label}>
                    ✅ <span className="font-semibold text-[var(--text)]">{g.label}</span>:{" "}
                    {g.here.map((l) => l.title).join(", ")} here ={" "}
                    {g.elsewhere.map((l) => `${l.courseLabel}: ${l.title}`).join(", ")}.
                    Complete it once, XP once, done in both.
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="mt-4"><DifficultyLegend /></div>
      {/* The map: stage columns, chains connected top to bottom.
          Stacks into one column on mobile. */}
      <div className="map-grid mt-4 grid items-start gap-6 lg:grid-cols-4">
        {MAP_STAGES.map((stage, stageIdx) => (
          <div key={stage.id} className="min-w-0">
            <div className="map-bubble map-bubble-big flex min-h-28 flex-col items-center justify-center rounded-full bg-[var(--surface)] px-4 py-4 text-center ring-2 ring-[var(--accent)]">
              <p className="font-bold">{stage.label}</p>
              <p className="text-xs text-[var(--dim)]">{stage.hint}</p>
              {stageIdx < MAP_STAGES.length - 1 && (
                <p className="mt-1 font-mono text-xs text-[var(--accent)]" aria-hidden="true">
                  <span className="lg:hidden">▼ next stage</span>
                  <span className="hidden lg:inline">next stage ▶</span>
                </p>
              )}
            </div>
            {MAP_CHAINS
              .filter((chain) => MAP_NODE_BY_ID.get(chain.nodeIds[0]!)?.stage === stage.id)
              .map((chain) => (
                <div key={chain.id} className="mt-4">
                  <p
                    className="map-bubble map-bubble-big mb-2 flex min-h-14 items-center justify-center rounded-full px-4 py-2.5 text-center text-sm font-extrabold text-[var(--text)] ring-2"
                    style={{
                      ["--bubble-glow" as string]: `${bubbleColor(MAP_NODE_BY_ID.get(chain.nodeIds[0]!)?.course ?? "")}66`,
                      background: `radial-gradient(circle at 25% 20%, ${bubbleColor(MAP_NODE_BY_ID.get(chain.nodeIds[0]!)?.course ?? "")}45, var(--surface-2) 70%)`,
                      ["--tw-ring-color" as string]: bubbleColor(MAP_NODE_BY_ID.get(chain.nodeIds[0]!)?.course ?? ""),
                    }}
                  >
                    {chain.label}
                  </p>
                  <div>
                    {chain.nodeIds.map((nodeId, i) => {
                      const n = MAP_NODE_BY_ID.get(nodeId)!;
                      return (
                        <div key={nodeId}>
                          {i > 0 && <Connector label="unlocks" />}
                          <NodeCard
                            node={n}
                            status={statusOf.get(nodeId) ?? "open"}
                            done={props.done}
                            selected={selectedId === nodeId}
                            highlighted={highlighted.has(nodeId)}
                            onSelect={setSelectedId}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>

      <p className="mt-4 rounded-2xl bg-[var(--surface)] px-4 py-3 text-sm text-[var(--dim)]">
        How to read this map: start at <strong className="text-[var(--text)]">Foundation</strong>, follow the
        arrows down each course, then move right. SOC and Bug Bounty weeks also need their
        Knowledge Check at 80% to unlock the next week. The Advanced level opens after any one
        foundation path is complete. Career paths are open — lessons inside a path unlock one by one.
      </p>
    </section>
  );
}
