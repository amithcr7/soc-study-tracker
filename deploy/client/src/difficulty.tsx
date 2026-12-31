/* Difficulty network-signal symbols (Amith, 2026-12-31: "add tower
   symbol such as Beginner Intermediate and Advanced", corrected:
   "no network symbol" = network signal bars like a mobile phone).
   Original inline SVG: 4 signal bars, filled by level —
   Beginner = 1 bar, Intermediate = 2 bars, Advanced = 3 bars.
   Easy/Foundation map to Beginner, Medium/Core to Intermediate,
   Hard/Expert to Advanced. Ranges fill between the two ends. */

export type DifficultyLevel = 1 | 2 | 3;

const LEVEL_META: Record<DifficultyLevel, { name: string; bars: number; color: string }> = {
  1: { name: "Beginner", bars: 1, color: "#34D399" },
  2: { name: "Intermediate", bars: 2, color: "#FBBF24" },
  3: { name: "Advanced", bars: 3, color: "#F87171" },
};

function levelOf(word: string): DifficultyLevel | null {
  const w = word.toLowerCase();
  if (/beginner|easy|foundation|starter|intro/.test(w)) return 1;
  if (/intermediate|medium|core/.test(w)) return 2;
  if (/advanced|hard|expert/.test(w)) return 3;
  return null;
}

/** Signal range for a difficulty label, e.g. "Beginner → Advanced" = 1..3. */
export function difficultyRange(label: string): { from: DifficultyLevel; to: DifficultyLevel } {
  const found = label.split(/→|->|–|-/).map(levelOf).filter((x): x is DifficultyLevel => x !== null);
  if (found.length === 0) return { from: 2, to: 2 };
  return { from: Math.min(...found) as DifficultyLevel, to: Math.max(...found) as DifficultyLevel };
}

export function DifficultySignal(props: { label: string; className?: string }) {
  const { from, to } = difficultyRange(props.label);
  const filledBars = LEVEL_META[to].bars;
  const color = LEVEL_META[to].color;
  const aria = from === to
    ? `Difficulty: ${props.label}, network signal ${filledBars} of 3 bars`
    : `Difficulty: ${props.label}, network signal up to ${filledBars} of 3 bars`;
  const heights = [7, 11, 15];
  return (
    <span role="img" aria-label={aria} title={aria}
      className={`difficulty-signal inline-flex shrink-0 items-end ${props.className ?? ""}`}>
      <svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true" focusable="false">
        {heights.map((h, i) => (
          <rect key={h} x={1 + i * 7} y={15 - h} width="5" height={h} rx="2.5"
            fill={i < filledBars ? color : "none"} stroke={color} strokeWidth="1.6" />
        ))}
      </svg>
    </span>
  );
}

/** Pill with network signal symbol + text label, wherever difficulty shows. */
export function DifficultyBadge(props: { label: string; className?: string }) {
  return (
    <span className={`difficulty-badge inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl text-center bg-[var(--surface-2)] px-2.5 py-1 font-mono text-xs font-semibold ring-1 ring-[var(--border)] ${props.className ?? ""}`}>
      <DifficultySignal label={props.label} />
      {props.label}
    </span>
  );
}

/** Legend: Beginner / Intermediate / Advanced signal meanings. */
export function DifficultyLegend() {
  return (
    <p className="difficulty-legend flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[var(--dim)]">
      <span className="inline-flex items-center gap-1.5"><DifficultySignal label="Beginner" /> Beginner = 1 bar</span>
      <span className="inline-flex items-center gap-1.5"><DifficultySignal label="Intermediate" /> Intermediate = 2 bars</span>
      <span className="inline-flex items-center gap-1.5"><DifficultySignal label="Advanced" /> Advanced = 3 bars</span>
    </p>
  );
}
