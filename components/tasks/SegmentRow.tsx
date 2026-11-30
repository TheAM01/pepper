"use client";

import { useState } from "react";
import { SessionRow } from "@/components/timeline/SessionRow";
import { IconButton } from "@/components/ui/Button";
import { ChevronDownIcon, PlayIcon } from "@/components/ui/icons";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { TimelineActions } from "@/hooks/useTimeline";
import { cn } from "@/lib/client/cn";
import { formatClock } from "@/lib/time/duration";
import { formatHHmm } from "@/lib/time/zones";
import type { PunchEntryDTO, SettingsDTO, TaskDTO } from "@/types/api";

type Props = {
  task: TaskDTO | null;
  label: string;
  sessions: PunchEntryDTO[];
  settings: SettingsDTO;
  now: Date | null;
  canTrack: boolean;
  actions: DashboardActions;
  timeline: TimelineActions;
};

const ms = (e: PunchEntryDTO, now: Date | null) =>
  Math.max(0, (e.endedAt ? new Date(e.endedAt).getTime() : (now?.getTime() ?? 0)) - new Date(e.startedAt).getTime());

/** An earlier stretch of work on a task, shown at the time it happened. */
export function SegmentRow({ task, label, sessions, settings, now, canTrack, actions, timeline }: Props) {
  const [expanded, setExpanded] = useState(false);
  const first = sessions[0];
  const last = sessions[sessions.length - 1];
  const totalMs = sessions.reduce((sum, e) => sum + ms(e, now), 0);
  const range = (tz: string) =>
    `${formatHHmm(new Date(first.startedAt), tz)} – ${last.endedAt ? formatHHmm(new Date(last.endedAt), tz) : "now"}`;

  return (
    <li className="rounded-xl border border-border bg-card/60 transition-colors hover:border-primary/40">
      <div className="flex items-center gap-3 px-4 py-2.5">
        <IconButton
          label={`Resume ${label}`}
          tooltip={!task ? "This task isn't in today's list" : canTrack ? "Resume this task (starts its timer again)" : "Start your day first"}
          disabled={!task || !canTrack}
          onClick={() => task && actions.startTask(task.id)}
          variant="outline"
          size="icon"
          className="rounded-full"
        >
          <PlayIcon />
        </IconButton>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={`${label}: ${expanded ? "hide" : "show"} sessions`}
          className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left"
        >
          <span className="w-full truncate text-sm text-muted-foreground">{label}</span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {range(settings.localTimeZone)} ({range(settings.workTimeZone)})
          </span>
        </button>
        <span className="font-mono text-sm tabular-nums text-muted-foreground">{formatClock(totalMs)}</span>
        <IconButton
          label={expanded ? "Hide sessions" : "Show sessions"}
          tooltip={expanded ? "Hide sessions" : "Edit or delete the sessions in this stretch"}
          onClick={() => setExpanded((v) => !v)}
        >
          <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
        </IconButton>
      </div>
      {expanded && (
        <ul className="animate-fade-in space-y-0.5 border-t border-border px-1 py-2 sm:pl-14">
          {sessions.map((entry) => (
            <SessionRow
              key={entry.id}
              entry={entry}
              settings={settings}
              now={now}
              onSave={(patch) => timeline.updateEntry("task", entry.id, patch)}
              onDelete={() => window.confirm("Delete this session?") && timeline.deleteEntry("task", entry.id)}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
