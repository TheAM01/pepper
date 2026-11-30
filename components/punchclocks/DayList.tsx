"use client";

import { cn } from "@/lib/client/cn";
import { formatDuration } from "@/lib/time/duration";
import { formatDateKey } from "@/lib/time/zones";
import type { DaySummaryDTO } from "@/types/api";

type Props = { days: DaySummaryDTO[]; selected: string | null; onSelect: (date: string) => void };

export function DayList({ days, selected, onSelect }: Props) {
  if (!days.length) return <p className="text-sm text-muted">No days recorded yet.</p>;

  return (
    <ul className="flex flex-col border-t border-line">
      {days.map((day) => (
        <li key={day.id}>
          <button
            type="button"
            onClick={() => onSelect(day.date)}
            aria-current={day.date === selected}
            className={cn(
              "flex w-full items-baseline justify-between gap-3 border-b border-line px-3 py-2.5 text-left transition-colors",
              day.date === selected ? "bg-fg text-bg" : "hover:bg-sunken",
            )}
          >
            <span className="text-sm">
              {formatDateKey(day.date)}
              {!day.endedAt && <span className="ml-2 font-mono text-[10px] uppercase">· open</span>}
            </span>
            <span className={cn("font-mono text-xs tabular", day.date !== selected && "text-muted")}>
              {formatDuration(day.workMs)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
