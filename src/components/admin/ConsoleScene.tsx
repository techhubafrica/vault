const TONE: Record<string, string> = {
  healthy: "bg-success",
  degraded: "bg-warning",
  draining: "bg-cyan",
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
    <div className={`relative overflow-hidden rounded-3xl border border-line bg-navy/70 p-4 ${className}`}>
      <p className="text-xs text-muted">Regions</p>
      <ul className="mt-3 space-y-2">
        {regions.map((region, index) => (
          <li key={`${region.city ?? region.status}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-midnight/50 px-3 py-2">
            <span className="flex min-w-0 items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${TONE[region.status] ?? "bg-muted"}`} />
              <span className="truncate text-sm">{region.city ?? region.name ?? "Region"}</span>
            </span>
            <span className="shrink-0 text-xs text-muted">{region.latency ?? LABEL[region.status] ?? region.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
