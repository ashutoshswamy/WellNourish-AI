import Link from "next/link";

const W = 320;
const H = 150;
const PAD = { left: 30, right: 8, top: 26, bottom: 22 };
const DAY_MS = 86_400_000;

const kg = (n: number) => `${Math.round(n * 10) / 10} kg`;
const shortDate = (d: string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = (d: string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Logged weight over time. `logs` is oldest first, one per day. */
export function WeightTrend({ logs, goal }: { logs: { date: string; weight: number }[]; goal: number | null }) {
  const first = logs[0];
  const last = logs.at(-1);
  const change = first && last ? Math.round((last.weight - first.weight) * 10) / 10 : 0;

  return (
    <section className="panel p-6 md:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Weight</h2>
        <Link href="/profile#weight_kg" className="-my-3 py-3 text-sm font-semibold">
          Log weight
        </Link>
      </div>

      {logs.length > 1 ? (
        <>
          <div className="md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:gap-6">
            <div>
              <p className="display mt-3 text-4xl">
                {Math.round(last!.weight * 10) / 10}
                <span className="ml-1.5 text-sm font-normal tracking-normal text-ink-2">kg</span>
              </p>
              <p className="mt-1 text-sm text-ink-2">
                {change === 0 ? "No change" : `${change < 0 ? "Down" : "Up"} ${kg(Math.abs(change))}`} since {longDate(first.date)}
              </p>
            </div>
            <Chart logs={logs} goal={goal} />
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer py-2 font-semibold">All entries</summary>
            <div className="max-h-56 overflow-y-auto" tabIndex={0} role="region" aria-label="Weight entries">
              <table className="w-full">
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {logs.toReversed().map((l) => (
                    <tr key={l.date}>
                      <td className="py-2 text-ink-2">{longDate(l.date)}</td>
                      <td className="py-2 text-right font-medium tabular-nums">{kg(l.weight)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <p className="mt-3 text-sm text-ink-2">
          {last ? `${kg(last.weight)} on ${longDate(last.date)}. ` : ""}
          Save a new weight in your profile on another day and your trend appears here.
        </p>
      )}
    </section>
  );
}

function Chart({ logs, goal }: { logs: { date: string; weight: number }[]; goal: number | null }) {
  const values = [...logs.map((l) => l.weight), ...(goal ? [goal] : [])];
  const lo = Math.floor(Math.min(...values) - 0.5);
  const hi = Math.ceil(Math.max(...values) + 0.5);
  const day = (d: string) => Date.parse(d) / DAY_MS;
  const start = day(logs[0].date);
  const span = day(logs.at(-1)!.date) - start;

  const x = (d: string) => PAD.left + ((day(d) - start) / span) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((hi - v) / (hi - lo)) * (H - PAD.top - PAD.bottom);
  const points = logs.map((l) => ({ ...l, x: x(l.date), y: y(l.weight) }));
  const end = points.at(-1)!;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-4 w-full max-w-md md:ml-auto md:mt-0 text-[11px] tabular-nums"
      role="img"
      aria-label={`Weight from ${kg(logs[0].weight)} on ${longDate(logs[0].date)} to ${kg(end.weight)} on ${longDate(end.date)}${goal ? `, goal ${kg(goal)}` : ""}`}
    >
      {[hi, lo].map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--line)" />
          <text x={PAD.left - 8} y={y(v)} dy="0.35em" textAnchor="end" fill="var(--ink-2)">
            {v}
          </text>
        </g>
      ))}
      <text x={PAD.left} y={H - 5} fill="var(--ink-2)">
        {shortDate(logs[0].date)}
      </text>
      <text x={W - PAD.right} y={H - 5} textAnchor="end" fill="var(--ink-2)">
        {shortDate(end.date)}
      </text>

      {goal && (
        <>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} stroke="var(--ink-2)" strokeWidth="1.5" strokeDasharray="6 4" />
          {/* On the side the weight starts from, clear of the gridline behind the goal */}
          <text x={PAD.left + 4} y={y(goal) + (goal > logs[0].weight ? 13 : -6)} fill="var(--ink-2)">
            Goal {kg(goal)}
          </text>
        </>
      )}

      <polyline
        points={points.map((p) => `${p.x},${p.y}`).join(" ")}
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={end.x} cy={end.y} r="4" fill="var(--ink)" stroke="var(--surface)" strokeWidth="2" />

      {/* Hover: each entry owns the strip nearest to it; the table carries the same values for touch and keyboard */}
      {points.map((p, i) => {
        const left = i ? (points[i - 1].x + p.x) / 2 : 0;
        const right = i < points.length - 1 ? (p.x + points[i + 1].x) / 2 : W;
        return (
          <g key={p.date} className="group">
            <rect x={left} y="0" width={right - left} height={H} fill="transparent" />
            <g className="pointer-events-none opacity-0 group-hover:opacity-100">
              <line x1={p.x} x2={p.x} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--ink-3)" />
              <circle cx={p.x} cy={p.y} r="4" fill="var(--ink)" stroke="var(--surface)" strokeWidth="2" />
              <text x={Math.min(Math.max(p.x, 50), W - 50)} y="11" textAnchor="middle" fill="var(--ink)" fontWeight="600">
                {shortDate(p.date)}, {kg(p.weight)}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
