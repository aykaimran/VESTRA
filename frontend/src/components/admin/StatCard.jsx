/**
 * The KPI tile at the top of an admin screen. Lifted out of AdminOrders once
 * the products screen wanted the same treatment, so the two read as one set.
 */

export default function StatCard({
  label,
  value,
  hint,
  accent,
  icon,
  highlight,
  title,
}) {
  return (
    <div
      className="rounded-2xl border bg-white/[0.02] px-5 py-4"
      style={{
        borderColor: highlight ? `${accent}66` : "rgba(255,255,255,0.1)",
      }}
    >
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${accent}24`, color: accent }}
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
          </svg>
        </span>

        <div className="min-w-0">
          <p
            title={title}
            className="truncate text-2xl font-light tabular-nums"
            style={{ color: highlight ? accent : "#f5f1e8" }}
          >
            {value}
          </p>
          <p className="mt-0.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60">
            {label}
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs font-light text-mist/50">{hint}</p>
    </div>
  );
}
