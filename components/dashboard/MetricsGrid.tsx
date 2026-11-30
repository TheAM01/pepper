import { BreakIcon, HourglassIcon, TargetIcon, TimerIcon } from "@/components/ui/icons";
import type { DayMetrics } from "@/lib/metrics";
import { formatDuration } from "@/lib/time/duration";
import { MetricCard } from "./MetricCard";

/** The canonical 4-up KPI row. */
export function MetricsGrid({ metrics: m }: { metrics: DayMetrics }) {
  const breakOver = m.breakMs - m.optimalBreakMs;
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <MetricCard
        label="Worked"
        value={formatDuration(m.workMs)}
        caption={`of ${formatDuration(m.optimalWorkMs)} optimal`}
        icon={<TimerIcon />}
        progress={m.optimalWorkMs ? m.workMs / m.optimalWorkMs : 0}
      />
      <MetricCard
        label="Work to optimal"
        value={formatDuration(m.workRemainingMs)}
        caption={m.workRemainingMs === 0 ? "Target met" : "left to reach target"}
        icon={<TargetIcon />}
        tone={m.workRemainingMs === 0 ? "success" : "info"}
      />
      <MetricCard
        label="Breaks"
        value={formatDuration(m.breakMs)}
        caption={
          breakOver > 0
            ? `${formatDuration(breakOver)} over ${formatDuration(m.optimalBreakMs)}`
            : `of ${formatDuration(m.optimalBreakMs)} · ${formatDuration(m.breakRemainingMs)} left`
        }
        icon={<BreakIcon />}
        tone={breakOver > 0 ? "warning" : "highlight"}
        progress={m.optimalBreakMs ? m.breakMs / m.optimalBreakMs : 0}
        progressTone={breakOver > 0 ? "warning" : "primary"}
      />
      <MetricCard
        label="Day left"
        value={formatDuration(m.dayRemainingMs)}
        caption="until shift end"
        icon={<HourglassIcon />}
        tone="muted"
      />
    </div>
  );
}
