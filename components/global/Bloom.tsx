import { macroDots, seed, type Grams } from "@/lib/macros";

const MAX_DOTS = 500;

/**
 * A day or a meal drawn as food energy: one dot per 10 kcal, protein at the heart, then carbs, then fat.
 * `scale` is the dot count that fills the frame, so blooms sharing a scale can be compared by size.
 * Remount with a `key` to replay the opening.
 */
export function Bloom({ protein, carbs, fat, scale, className = "" }: Grams & { scale?: number; className?: string }) {
  const n = macroDots({ protein, carbs, fat });
  const total = Math.min(n.protein + n.carbs + n.fat, MAX_DOTS);
  if (!total) return null;
  const half = Math.sqrt(Math.max(scale ?? 0, total)) + 1;

  return (
    <svg aria-hidden viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`} className={className}>
      <g className="bloom-turn">
        {Array.from({ length: total }, (_, i) => {
          const [x, y] = seed(i);
          const fill = i < n.protein ? "var(--protein)" : i < n.protein + n.carbs ? "var(--carbs)" : "var(--fat)";
          return (
            <circle
              key={i}
              className="bloom-dot"
              style={{ "--i": i } as React.CSSProperties}
              cx={x.toFixed(2)}
              cy={y.toFixed(2)}
              r={0.66}
              fill={fill}
            />
          );
        })}
      </g>
    </svg>
  );
}

const rows = [
  { key: "protein", label: "Protein", color: "bg-protein" },
  { key: "carbs", label: "Carbs", color: "bg-carbs" },
  { key: "fat", label: "Fat", color: "bg-fat" },
] as const;

/** The bloom's key: each macro with its colour and grams. */
export function MacroKey({ className = "", ...grams }: Grams & { className?: string }) {
  return (
    <dl className={`grid grid-cols-3 gap-3 text-sm ${className}`}>
      {rows.map((r) => (
        <div key={r.key}>
          <dt className="flex items-center gap-1.5 text-ink-2">
            <span aria-hidden className={`size-2.5 rounded-full ${r.color}`} />
            {r.label}
          </dt>
          <dd key={grams[r.key]} className="tick mt-0.5 text-base font-semibold tabular-nums">
            {grams[r.key] ? `${grams[r.key]} g` : "-"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
