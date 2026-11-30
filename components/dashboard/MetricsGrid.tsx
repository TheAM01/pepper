import { Progress } from "@/components/ui/Progress";
import type { DayMetrics } from "@/lib/metrics";
import { formatDuration } from "@/lib/time/duration";

type Tile = { label: string; value: string; detail?: string; progress?: number };

function tiles(m: DayMetrics): Tile[] {
  return [
    {
      label: "Worked",
      value: formatDuration(m.workMs),
      detail: `of ${formatDuration(m.optimalWorkMs)}`,
      progress: m.optimalWorkMs ? m.workMs / m.optimalWorkMs : 0,
    },
    {
      label: "Work left",
      value: formatDuration(m.workRemainingMs),
      detail: m.workRemainingMs === 0 ? "target met" : "to optimal",
    },
    {
      label: "Breaks",
      value: formatDuration(m.breakMs),
      detail: `of ${formatDuration(m.optimalBreakMs)}`,
      progress: m.optimalBreakMs ? m.breakMs / m.optimalBreakMs : 0,
    },
    {
      label: "Break left",
      value: formatDuration(m.breakRemainingMs),
      detail: m.breakMs > m.optimalBreakMs ? `${formatDuration(m.breakMs - m.optimalBreakMs)} over` : "available",
    },
    { label: "Day left", value: formatDuration(m.dayRemainingMs), detail: "until shift end" },
  ];
}

export function MetricsGrid({ metrics }: { metrics: DayMetrics }) {
  return (
    <dl className="grid grid-cols-2 border-l border-t border-line sm:grid-cols-5">
      {tiles(metrics).map((tile) => (
        <div key={tile.label} className="flex flex-col gap-2 border-b border-r border-line bg-surface p-4">
          <dt className="eyebrow">{tile.label}</dt>
          <dd className="font-mono text-xl tabular">{tile.value}</dd>
          {tile.progress !== undefined && <Progress value={tile.progress} />}
          {tile.detail && <dd className="text-xs text-muted">{tile.detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
