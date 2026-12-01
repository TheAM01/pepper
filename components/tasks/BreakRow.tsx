"use client";

import { useState } from "react";
import { SessionEditor } from "@/components/timeline/SessionRow";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { BreakIcon, EditIcon, TrashIcon } from "@/components/ui/icons";
import type { TimelineActions } from "@/hooks/useTimeline";
import { cn } from "@/lib/client/cn";
import { isOptimistic, optimisticRowClass } from "@/lib/client/optimistic";
import { formatClock } from "@/lib/time/duration";
import { formatHHmm } from "@/lib/time/zones";
import type { PunchEntryDTO, SettingsDTO } from "@/types/api";

type Props = { entry: PunchEntryDTO; settings: SettingsDTO; now: Date | null; timeline: TimelineActions };

const range = (entry: PunchEntryDTO, tz: string) =>
  `${formatHHmm(new Date(entry.startedAt), tz)} – ${entry.endedAt ? formatHHmm(new Date(entry.endedAt), tz) : "now"}`;

/** One break, placed in the task list at the time it happened. */
export function BreakRow({ entry, settings, now, timeline }: Props) {
  const [editing, setEditing] = useState(false);
  const running = !entry.endedAt;
  const end = entry.endedAt ? new Date(entry.endedAt).getTime() : (now?.getTime() ?? 0);
  const durationMs = Math.max(0, end - new Date(entry.startedAt).getTime());

  return (
    <li className="rounded-xl border border-dashed border-chart-3/60 bg-highlight/15 transition-colors hover:border-chart-3">
      {editing ? (
        <div className="p-2">
          <SessionEditor
            asDiv
            entry={entry}
            settings={settings}
            onCancel={() => setEditing(false)}
            onSave={(patch) => {
              setEditing(false);
              return timeline.updateEntry("break", entry.id, patch);
            }}
          />
        </div>
      ) : (
        <div className={cn("group flex items-center gap-3 px-4 py-2.5", isOptimistic(entry.id) && optimisticRowClass)}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-highlight text-highlight-foreground [&_svg]:size-4">
            <BreakIcon />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-medium">Break</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {range(entry, settings.localTimeZone)} ({range(entry, settings.workTimeZone)})
            </span>
            {running && <Badge variant="highlight">On break</Badge>}
          </div>
          <span className={cn("font-mono text-sm tabular-nums text-muted-foreground", running && "font-semibold text-foreground")}>
            {formatClock(durationMs)}
          </span>
          <span className="flex gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
            <IconButton label="Edit break" tooltip={running ? "Change when this break started" : "Edit start and end times"} onClick={() => setEditing(true)}>
              <EditIcon />
            </IconButton>
            {!running && (
              <IconButton
                label="Delete break"
                tooltip="Delete this break from the punchclock"
                onClick={() => window.confirm("Delete this break?") && timeline.deleteEntry("break", entry.id)}
                className="hover:bg-destructive/10 hover:text-destructive"
              >
                <TrashIcon />
              </IconButton>
            )}
          </span>
        </div>
      )}
    </li>
  );
}
