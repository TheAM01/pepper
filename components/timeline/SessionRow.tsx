"use client";

import { useState, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { fieldClass } from "@/components/ui/fields";
import { EditIcon, TrashIcon } from "@/components/ui/icons";
import type { EntryPatch } from "@/hooks/useTimeline";
import { cn } from "@/lib/client/cn";
import { isOptimistic, optimisticRowClass } from "@/lib/client/optimistic";
import { formatDuration } from "@/lib/time/duration";
import { formatHHmm, nearestWallTime } from "@/lib/time/zones";
import type { PunchEntryDTO, SettingsDTO } from "@/types/api";
import { TimeField } from "./TimeField";

type Props = {
  entry: PunchEntryDTO;
  settings: SettingsDTO;
  now: Date | null;
  /** Show the label column and allow renaming (punchclock page). */
  showLabel?: boolean;
  onSave: (patch: EntryPatch) => Promise<boolean>;
  onDelete: () => void;
};

const range = (entry: PunchEntryDTO, tz: string) =>
  `${formatHHmm(new Date(entry.startedAt), tz)} – ${entry.endedAt ? formatHHmm(new Date(entry.endedAt), tz) : "now"}`;

/** One punchclock line: local range, work range, label, duration — with inline editing. */
export function SessionRow({ entry, settings, now, showLabel, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const isBreak = entry.kind === "break";
  const running = !entry.endedAt;
  const end = entry.endedAt ? new Date(entry.endedAt) : now;
  const durationMs = end ? Math.max(0, end.getTime() - new Date(entry.startedAt).getTime()) : 0;

  if (editing) {
    return (
      <SessionEditor
        entry={entry}
        settings={settings}
        showLabel={showLabel}
        onCancel={() => setEditing(false)}
        onSave={(patch) => {
          // The row shows the new times at once; a failed save rolls back and shows a toast.
          setEditing(false);
          return onSave(patch);
        }}
      />
    );
  }

  return (
    <li className={cn("group flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted/60", isOptimistic(entry.id) && optimisticRowClass)}>
      <span
        className={cn("size-2 shrink-0 rounded-full", isBreak ? "bg-chart-3" : "bg-chart-1", running && "animate-pulse")}
        aria-hidden
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
        <span className="font-mono text-sm tabular-nums">{range(entry, settings.localTimeZone)}</span>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">({range(entry, settings.workTimeZone)})</span>
        {showLabel && (
          <span className={cn("min-w-0 truncate text-sm", isBreak ? "text-muted-foreground" : "font-medium")}>{entry.label}</span>
        )}
      </div>
      <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{formatDuration(durationMs)}</span>
      <span className="flex shrink-0 gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        <IconButton label="Edit times" tooltip={running ? "Change when this running timer started" : "Edit start and end times"} onClick={() => setEditing(true)}>
          <EditIcon />
        </IconButton>
        {!running && (
          <IconButton label="Delete session" tooltip="Delete this entry from the punchclock" onClick={onDelete} className="hover:bg-destructive/10 hover:text-destructive">
            <TrashIcon />
          </IconButton>
        )}
      </span>
    </li>
  );
}

/** Inline start/end (and optional label) editor for one entry. */
export function SessionEditor({ entry, settings, showLabel, onSave, onCancel, asDiv }: {
  entry: PunchEntryDTO;
  settings: SettingsDTO;
  showLabel?: boolean;
  onSave: (patch: EntryPatch) => void;
  onCancel: () => void;
  /** Render as a plain <div> (inside an existing list item). */
  asDiv?: boolean;
}) {
  const tz = settings.localTimeZone;
  const originalStart = new Date(entry.startedAt);
  const originalEnd = entry.endedAt ? new Date(entry.endedAt) : null;
  const [start, setStart] = useState(formatHHmm(originalStart, tz));
  const [end, setEnd] = useState(originalEnd ? formatHHmm(originalEnd, tz) : "");
  const [label, setLabel] = useState(entry.label);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Times resolve to the occurrence nearest the original, so shifts across midnight work.
    const patch: EntryPatch = { startedAt: nearestWallTime(originalStart, start, tz) };
    if (originalEnd && end) {
      let endedAt = nearestWallTime(originalEnd, end, tz);
      if (endedAt <= patch.startedAt!) endedAt = new Date(endedAt.getTime() + 24 * 3_600_000);
      patch.endedAt = endedAt;
    }
    if (showLabel && entry.kind === "task" && label.trim() && label.trim() !== entry.label) patch.label = label.trim();
    onSave(patch);
  };

  const Root = asDiv ? "div" : "li";
  return (
    <Root className="animate-fade-in rounded-lg border border-ring/40 bg-accent/40 p-2">
      <form onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onCancel()} className="flex flex-wrap items-center gap-2">
        <TimeField label="Start (local)" value={start} onChange={setStart} autoFocus />
        <span className="text-muted-foreground">–</span>
        {originalEnd ? (
          <TimeField label="End (local)" value={end} onChange={setEnd} />
        ) : (
          <span className="px-2 text-sm text-muted-foreground">running</span>
        )}
        {showLabel && entry.kind === "task" && (
          <input
            aria-label="Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className={cn(fieldClass, "h-8 min-w-40 flex-1")}
          />
        )}
        <div className="ml-auto flex gap-1.5">
          <Button size="sm" variant="ghost" onClick={onCancel} tooltip="Discard changes (Esc)">
            Cancel
          </Button>
          <Button size="sm" type="submit" tooltip="Save. Overlapping entries are trimmed to make room.">
            Save
          </Button>
        </div>
      </form>
    </Root>
  );
}
