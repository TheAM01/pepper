"use client";

import { useState } from "react";
import { AddSessionForm } from "@/components/timeline/AddSessionForm";
import { SessionRow } from "@/components/timeline/SessionRow";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { BreakIcon, ChevronDownIcon, PlusIcon } from "@/components/ui/icons";
import type { TimelineActions } from "@/hooks/useTimeline";
import { cn } from "@/lib/client/cn";
import { formatClock, formatDuration } from "@/lib/time/duration";
import type { DayDTO, PunchEntryDTO, SettingsDTO } from "@/types/api";

type Props = {
  day: DayDTO;
  breaks: PunchEntryDTO[];
  settings: SettingsDTO;
  now: Date | null;
  /** True while a day is open (breaks can be started). */
  canStart: boolean;
  onStartBreak: () => void;
  timeline: TimelineActions;
};

const elapsed = (entry: PunchEntryDTO, now: Date | null) => {
  const end = entry.endedAt ? new Date(entry.endedAt).getTime() : (now?.getTime() ?? 0);
  return Math.max(0, end - new Date(entry.startedAt).getTime());
};

/** Breaks shown as a row in the task list: total vs. optimal, and editable break sessions. */
export function BreakCard({ day, breaks, settings, now, canStart, onStartBreak, timeline }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const totalMs = breaks.reduce((sum, b) => sum + elapsed(b, now), 0);
  const optimalMs = settings.optimalBreakMinutes * 60_000;
  const over = totalMs > optimalMs;

  return (
    <li className="group/card rounded-xl border border-dashed border-chart-3/60 bg-highlight/20 transition-all hover:border-chart-3 hover:shadow-card">
      <div className="flex items-center gap-3 px-4 py-3">
        <Button
          size="icon"
          variant="highlight"
          aria-label="Take a break"
          tooltip={canStart ? "Take a break: pauses the running task and covers the screen with a break timer" : "Start your day to take breaks"}
          disabled={!canStart}
          onClick={onStartBreak}
          className="rounded-full"
        >
          <BreakIcon />
        </Button>

        <button type="button" onClick={() => setExpanded((v) => !v)} className="flex min-w-0 flex-1 flex-col items-start gap-1 text-left">
          <span className="text-sm font-medium">Breaks</span>
          <span className="flex flex-wrap gap-1.5">
            <Badge variant="outline">{breaks.length} {breaks.length === 1 ? "break" : "breaks"}</Badge>
            <Badge variant={over ? "warning" : "outline"}>
              {over ? `${formatDuration(totalMs - optimalMs)} over` : `${formatDuration(optimalMs - totalMs)} left`} of {formatDuration(optimalMs)}
            </Badge>
          </span>
        </button>

        <span className="font-mono text-sm tabular-nums text-muted-foreground">{formatClock(totalMs)}</span>
        <IconButton label={expanded ? "Collapse" : "Expand"} tooltip={expanded ? "Hide break sessions" : "Show and edit break sessions"} onClick={() => setExpanded((v) => !v)}>
          <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
        </IconButton>
      </div>

      {expanded && (
        <div className="animate-fade-in space-y-2 border-t border-dashed border-chart-3/60 px-4 py-4 sm:pl-16">
          <div className="flex items-center justify-between">
            <span className="micro-label">Break sessions {day.endedAt ? "· last day" : "· today"}</span>
            {!adding && (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-primary" onClick={() => setAdding(true)} tooltip="Record a break you forgot to start">
                <PlusIcon /> Add break
              </Button>
            )}
          </div>
          {adding && (
            <AddSessionForm day={day} settings={settings} fixed={{ kind: "break" }} onSubmit={timeline.createEntry} onCancel={() => setAdding(false)} />
          )}
          {breaks.length ? (
            <ul className="-mx-3 space-y-0.5">
              {breaks.map((entry) => (
                <SessionRow
                  key={entry.id}
                  entry={entry}
                  settings={settings}
                  now={now}
                  onSave={(patch) => timeline.updateEntry("break", entry.id, patch)}
                  onDelete={() => window.confirm("Delete this break?") && timeline.deleteEntry("break", entry.id)}
                />
              ))}
            </ul>
          ) : (
            !adding && <p className="text-sm text-muted-foreground">No breaks yet.</p>
          )}
        </div>
      )}
    </li>
  );
}
