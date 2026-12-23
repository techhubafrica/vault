const TONE: Record<string, string> = {
  healthy: "bg-success vx-live-jade",
  degraded: "bg-warning vx-live",
  draining: "bg-cyan vx-live",
};

const LABEL: Record<string, string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  draining: "Draining",
};

export function ConsoleStage({
  regions,
  className = "",
}: {
  regions: { status: string; name?: string; city?: string; latency?: string }[];
  className?: string;
}) {
  return (
    <div className={`stage-frame relative overflow-hidden rounded-3xl border border-line bg-navy/75 p-4 backdrop-blur-md ${className}`}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Live regions</p>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success vx-live-jade" />
          Telemetry
        </span>
      </div>
      <ul className="vx-stagger mt-3 space-y-2">
        {regions.map((region, index) => (
          <li
            key={`${region.city ?? region.status}-${index}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.04] bg-midnight/60 px-3 py-2 transition duration-200 hover:border-cyan/25 hover:bg-midnight/80"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${TONE[region.status] ?? "bg-muted"}`} />
              <span className="truncate text-sm">{region.city ?? region.name ?? "Region"}</span>
            </span>
            <span className="shrink-0 font-mono text-xs text-muted">{region.latency ?? LABEL[region.status] ?? region.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
