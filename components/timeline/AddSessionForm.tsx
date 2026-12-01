"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/fields";
import type { EntryCreate } from "@/hooks/useTimeline";
import { HOUR } from "@/lib/time/duration";
import { formatHHmm, wallTimeAfter } from "@/lib/time/zones";
import type { DayDTO, PunchKind, SettingsDTO, TaskOptionDTO } from "@/types/api";
import { TimeField } from "./TimeField";

type Props = {
  day: DayDTO;
  settings: SettingsDTO;
  /** Lock the form to one task or to breaks — or omit and pass `tasks` to pick. */
  fixed?: { kind: "task"; taskId: string } | { kind: "break" };
  tasks?: TaskOptionDTO[];
  onSubmit: (input: EntryCreate) => Promise<boolean>;
  onCancel: () => void;
};

/** Sessions may start up to this long before the day's recorded start. */
const LEAD_MS = 6 * HOUR;

/**
 * Adds a missed session (or break). Local "HH:mm" times are resolved against
 * the day: start is the first matching time after (day start − 6h), end the
 * first after start — so shifts that cross midnight just work.
 */
export function AddSessionForm({ day, settings, fixed, tasks, onSubmit, onCancel }: Props) {
  const tz = settings.localTimeZone;
  const suggested = formatHHmm(new Date(), tz);
  const [pickedKind, setKind] = useState<PunchKind>("task");
  const kind = fixed?.kind ?? pickedKind;
  const taskId = fixed?.kind === "task" ? fixed.taskId : undefined;
  const [pickedTask, setPickedTask] = useState(tasks?.[0]?.id ?? "");
  const [start, setStart] = useState(suggested);
  const [end, setEnd] = useState(suggested);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const startedAt = wallTimeAfter(new Date(new Date(day.startedAt).getTime() - LEAD_MS), start, tz);
    const endedAt = wallTimeAfter(startedAt, end, tz);
    setPending(true);
    const chosen = taskId ?? pickedTask;
    const ok = await onSubmit({
      label: kind === "task" ? tasks?.find((t) => t.id === chosen)?.title : undefined,
      kind,
      date: day.date,
      taskId: kind === "task" ? (taskId ?? pickedTask) : undefined,
      startedAt,
      endedAt,
    });
    setPending(false);
    if (ok) onCancel();
  };

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="flex animate-fade-in flex-wrap items-center gap-2 rounded-lg border border-dashed border-ring/50 bg-accent/30 p-2"
    >
      {!fixed && (
        <>
          <Select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value as PunchKind)} className="h-8 w-auto text-sm">
            <option value="task">Task</option>
            <option value="break">Break</option>
          </Select>
          {kind === "task" && (
            <Select aria-label="Task" value={pickedTask} onChange={(e) => setPickedTask(e.target.value)} className="h-8 min-w-40 flex-1 text-sm" required>
              {!tasks?.length && <option value="">No tasks</option>}
              {tasks?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                  {t.status === "done" ? " (done)" : ""}
                </option>
              ))}
            </Select>
          )}
        </>
      )}
      <TimeField label="Start (local)" value={start} onChange={setStart} autoFocus={Boolean(fixed)} />
      <span className="text-muted-foreground">–</span>
      <TimeField label="End (local)" value={end} onChange={setEnd} />
      <div className="ml-auto flex gap-1.5">
        <Button size="sm" variant="ghost" onClick={onCancel} tooltip="Discard (Esc)">
          Cancel
        </Button>
        <Button
          size="sm"
          type="submit"
          loading={pending}
          disabled={kind === "task" && !taskId && !pickedTask}
          tooltip="Save this session. Anything it overlaps is trimmed to make room."
        >
          {kind === "break" ? "Add break" : "Add session"}
        </Button>
      </div>
    </form>
  );
}
