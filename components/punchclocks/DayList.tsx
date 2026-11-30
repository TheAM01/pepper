"use client";

import { Badge } from "@/components/ui/Badge";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/client/cn";
import { formatDuration } from "@/lib/time/duration";
import { formatDateKey } from "@/lib/time/zones";
import type { DaySummaryDTO } from "@/types/api";

type Props = { days: DaySummaryDTO[]; selected: string | null; onSelect: (date: string) => void };

/** Day picker: each row shows worked time with a bar relative to the longest day. */
export function DayList({ days, selected, onSelect }: Props) {
  const longest = Math.max(1, ...days.map((d) => d.workMs));

  return (
    <ul className="space-y-0.5">
      {days.map((day) => {
        const active = day.date === selected;
        return (
          <li key={day.id}>
            <button
              type="button"
              onClick={() => onSelect(day.date)}
              aria-current={active}
              className={cn(
                "w-full space-y-1.5 rounded-lg px-3 py-2.5 text-left transition-colors",
                active ? "bg-accent text-accent-foreground" : "hover:bg-muted/60",
              )}
            >
              <span className="flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className={cn("size-2 shrink-0 rounded-full", active ? "bg-primary" : "bg-chart-2")} aria-hidden />
                  <span className="truncate font-medium">{formatDateKey(day.date)}</span>
                  {!day.endedAt && (
                    <Tooltip content="This day is still running">
                      <Badge variant="highlight" className="px-2 py-0 text-[10px]">Open</Badge>
                    </Tooltip>
                  )}
                </span>
                <Tooltip content={`Worked ${formatDuration(day.workMs)} · breaks ${formatDuration(day.breakMs)} · ${day.entryCount} entries`}>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{formatDuration(day.workMs)}</span>
                </Tooltip>
              </span>
              <span className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-chart-1 transition-all duration-700"
                  style={{ width: `${(day.workMs / longest) * 100}%` }}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
