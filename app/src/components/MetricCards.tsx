interface MetricCardsProps {
  metrics?: Record<string, string>;
}

export function MetricCards({ metrics }: MetricCardsProps) {
  if (!metrics || Object.keys(metrics).length === 0) return null;
  const entries = Object.entries(metrics);

  return (
    <div className="flex flex-wrap gap-2.5">
      {entries.map(([label, value]) => (
        <div
          key={label}
          className="min-w-[148px] flex-1 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2"
        >
          <div className="text-[11px] font-mono-ui uppercase tracking-wide text-[var(--ink-muted)] whitespace-nowrap">
            {label}
          </div>
          <div className="mt-0.5 text-sm font-mono-ui font-bold text-[var(--ink-primary)] break-words">
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}
