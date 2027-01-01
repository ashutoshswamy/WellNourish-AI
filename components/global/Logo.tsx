import Link from "next/link";

// Seven dots for seven days, in the macro colours. Keep in step with public/logo.svg.
const days = [
  [20.00, 20.00, "protein"],
  [20.00, 7.60, "protein"],
  [30.74, 13.80, "carbs"],
  [30.74, 26.20, "protein"],
  [20.00, 32.40, "fat"],
  [9.26, 26.20, "protein"],
  [9.26, 13.80, "carbs"],
] as const;

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex min-h-11 items-center gap-2 ${className}`} aria-label="WellNourish AI home">
      <svg aria-hidden viewBox="0 0 40 40" className="size-8 shrink-0">
        {days.map(([cx, cy, macro]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5.4" fill={`var(--${macro})`} />
        ))}
      </svg>
      <span className="whitespace-nowrap text-lg max-[20rem]:text-base font-semibold tracking-tight text-ink">WellNourish AI</span>
    </Link>
  );
}
