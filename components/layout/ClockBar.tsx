"use client";

import { useRef, useState } from "react";
import { ClockIcon } from "@/components/ui/icons";
import { useNow } from "@/hooks/useNow";
import { useSettings } from "@/hooks/useSettings";
import { upcomingHours } from "@/lib/time/schedule";
import { formatTime, zoneLabel } from "@/lib/time/zones";

const CLOSE_DELAY_MS = 150;

/**
 * "18:30 PKT | 07:30 CST" — hover or focus to see upcoming hours in both zones.
 * The popover shows `clockEntries` rows and can be expanded by the same amount.
 */
export function ClockBar() {
  const now = useNow();
  const { data: settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [pages, setPages] = useState(1);
  const closeTimer = useRef<number | null>(null);

  if (!now || !settings) return <div className="h-9 w-40 rounded-lg bg-muted" aria-hidden />;

  const { localTimeZone, workTimeZone, hourCycle, clockEntries } = settings;
  const localLabel = zoneLabel(localTimeZone, settings.localLabel, now);
  const workLabel = zoneLabel(workTimeZone, settings.workLabel, now);
  const hours = upcomingHours(now, localTimeZone, clockEntries * pages);

  const show = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setPages(1);
    }, CLOSE_DELAY_MS);
  };

  return (
    <div className="relative" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      <button
        type="button"
        aria-expanded={open}
        aria-label="Local and work time. Hover to see upcoming hours"
        className="flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-3 text-xs shadow-xs transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ClockIcon className="hidden size-4 text-primary sm:block" />
        <span className="font-mono tabular-nums">
          {formatTime(now, localTimeZone, hourCycle)} <span className="text-muted-foreground">{localLabel}</span>
        </span>
        <span className="h-4 w-px bg-border" aria-hidden />
        <span className="font-mono tabular-nums">
          {formatTime(now, workTimeZone, hourCycle)} <span className="text-muted-foreground">{workLabel}</span>
        </span>
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute right-0 top-full z-40 mt-2 w-72 animate-scale-in rounded-xl border border-border bg-popover p-2 text-xs shadow-popover"
        >
          <div className="flex items-center justify-between px-2 pb-2 pt-1">
            <span className="micro-label">Upcoming hours · local | work</span>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {hours.map((hour) => (
              <li key={hour.getTime()} className="grid grid-cols-2 rounded-md px-2 py-1.5 font-mono tabular-nums hover:bg-muted/60">
                <span>
                  {formatTime(hour, localTimeZone, hourCycle)}{" "}
                  <span className="text-muted-foreground">{zoneLabel(localTimeZone, settings.localLabel, hour)}</span>
                </span>
                <span className="text-right">
                  {formatTime(hour, workTimeZone, hourCycle)}{" "}
                  <span className="text-muted-foreground">{zoneLabel(workTimeZone, settings.workLabel, hour)}</span>
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setPages((p) => p + 1)}
            className="mt-1 w-full rounded-md px-2 py-1.5 text-left font-medium text-primary hover:bg-accent"
          >
            Show {clockEntries} more
          </button>
        </div>
      )}
    </div>
  );
}
