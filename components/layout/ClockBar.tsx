"use client";

import { useRef, useState } from "react";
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

  if (!now || !settings) return <div className="h-8 w-48" aria-hidden />;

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
        aria-label="Local and work time"
        className="flex h-8 items-center gap-2 border border-line px-2.5 font-mono text-xs tabular hover:border-line-strong"
      >
        <span>
          {formatTime(now, localTimeZone, hourCycle)} <span className="text-muted">{localLabel}</span>
        </span>
        <span className="text-faint">|</span>
        <span>
          {formatTime(now, workTimeZone, hourCycle)} <span className="text-muted">{workLabel}</span>
        </span>
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute right-0 top-full z-40 mt-1 w-64 border border-line-strong bg-surface p-1 font-mono text-xs shadow-[4px_4px_0_0_var(--line)]"
        >
          <ul className="max-h-80 overflow-y-auto">
            {hours.map((hour) => (
              <li
                key={hour.getTime()}
                className="flex items-center justify-between px-2 py-1.5 tabular odd:bg-sunken/60"
              >
                <span>
                  <span className="text-muted">{zoneLabel(localTimeZone, settings.localLabel, hour)}</span>{" "}
                  {formatTime(hour, localTimeZone, hourCycle)}
                </span>
                <span className="text-faint">|</span>
                <span>
                  <span className="text-muted">{zoneLabel(workTimeZone, settings.workLabel, hour)}</span>{" "}
                  {formatTime(hour, workTimeZone, hourCycle)}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setPages((p) => p + 1)}
            className="mt-1 w-full border-t border-line px-2 py-1.5 text-left text-muted hover:text-fg"
          >
            Show {clockEntries} more
          </button>
        </div>
      )}
    </div>
  );
}
