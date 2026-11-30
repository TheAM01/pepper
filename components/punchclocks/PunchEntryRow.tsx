"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/client/cn";
import { formatDuration } from "@/lib/time/duration";
import { formatHHmm } from "@/lib/time/zones";
import type { PunchEntryDTO, SettingsDTO } from "@/types/api";

export type EntryPatch = { label?: string; start?: string; end?: string };

type Props = {
  entry: PunchEntryDTO;
  settings: SettingsDTO;
  now: Date | null;
  onSave: (patch: EntryPatch) => Promise<boolean>;
  onDelete: () => void;
};

const range = (entry: PunchEntryDTO, tz: string) =>
  `${formatHHmm(new Date(entry.startedAt), tz)} – ${entry.endedAt ? formatHHmm(new Date(entry.endedAt), tz) : "now"}`;

export function PunchEntryRow({ entry, settings, now, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const isBreak = entry.kind === "break";
  const end = entry.endedAt ? new Date(entry.endedAt) : now;
  const durationMs = end ? end.getTime() - new Date(entry.startedAt).getTime() : 0;

  if (editing) {
    return <EditRow entry={entry} settings={settings} onCancel={() => setEditing(false)} onSave={async (patch) => {
      if (await onSave(patch)) setEditing(false);
    }} />;
  }

  return (
    <li className={cn("group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 gap-y-1 border-b border-line px-3 py-2.5 sm:grid-cols-[7.5rem_7.5rem_1fr_4.5rem_auto]", isBreak && "bg-sunken/50")}>
      <span className="font-mono text-sm tabular">{range(entry, settings.localTimeZone)}</span>
      <span className="order-last col-span-3 font-mono text-xs text-muted tabular sm:order-none sm:col-span-1 sm:text-sm">
        ({range(entry, settings.workTimeZone)})
      </span>
      <span className={cn("min-w-0 truncate text-sm", isBreak && "font-mono text-xs uppercase tracking-wide text-muted")}>
        {entry.label}
      </span>
      <span className="text-right font-mono text-xs text-muted tabular">{formatDuration(durationMs)}</span>
      <span className="hidden gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:flex">
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
        <Button size="sm" variant="ghost" onClick={onDelete}>Delete</Button>
      </span>
      <span className="col-span-3 flex gap-1 sm:hidden">
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
        <Button size="sm" variant="ghost" onClick={onDelete}>Delete</Button>
      </span>
    </li>
  );
}

function EditRow({ entry, settings, onSave, onCancel }: {
  entry: PunchEntryDTO;
  settings: SettingsDTO;
  onSave: (patch: EntryPatch) => void;
  onCancel: () => void;
}) {
  const tz = settings.localTimeZone;
  const [start, setStart] = useState(formatHHmm(new Date(entry.startedAt), tz));
  const [end, setEnd] = useState(entry.endedAt ? formatHHmm(new Date(entry.endedAt), tz) : "");
  const [label, setLabel] = useState(entry.label);

  const save = () => {
    const patch: EntryPatch = { start };
    if (end) patch.end = end;
    if (entry.kind === "task" && label.trim() && label !== entry.label) patch.label = label.trim();
    onSave(patch);
  };

  const timeInput = "field h-8 border border-line bg-surface px-2 font-mono text-sm";

  return (
    <li className="flex flex-wrap items-center gap-2 border-b border-line-strong bg-sunken px-3 py-2.5">
      <input type="time" aria-label="Start (local)" value={start} onChange={(e) => setStart(e.target.value)} className={timeInput} />
      <span className="text-muted">–</span>
      <input type="time" aria-label="End (local)" value={end} onChange={(e) => setEnd(e.target.value)} className={timeInput} />
      {entry.kind === "task" && (
        <input aria-label="Label" value={label} onChange={(e) => setLabel(e.target.value)} className={cn(timeInput, "min-w-40 flex-1 font-sans")} />
      )}
      <Button size="sm" variant="solid" onClick={save}>Save</Button>
      <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
    </li>
  );
}
