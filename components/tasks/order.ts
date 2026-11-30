import type { PunchEntryDTO, TaskDTO } from "@/types/api";

export type ListItem =
  /** The task's latest stretch: the full, interactive card (with all its sessions). */
  | { kind: "task"; task: TaskDTO; sessions: PunchEntryDTO[] }
  /** An earlier stretch of a task, shown where it happened. `task` is null if it's not in today's list. */
  | { kind: "segment"; key: string; task: TaskDTO | null; label: string; sessions: PunchEntryDTO[] }
  | { kind: "break"; entry: PunchEntryDTO };

type Run = { taskId: string | null; label: string; sessions: PunchEntryDTO[] };

const time = (iso: string) => new Date(iso).getTime();

/**
 * Mirrors the punchclock. Entries are walked chronologically and consecutive
 * sessions of the same task form a "stretch"; a break or another task ends
 * it. Each task's last stretch renders as its card, earlier stretches as
 * compact rows, breaks as their own rows. Tasks not worked on yet follow,
 * in the order they were created.
 */
export function chronologicalItems(tasks: TaskDTO[], entries: PunchEntryDTO[]): ListItem[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const sorted = [...entries].sort((a, b) => time(a.startedAt) - time(b.startedAt));

  const timeline: (Run | PunchEntryDTO)[] = [];
  for (const entry of sorted) {
    if (entry.kind === "break") {
      timeline.push(entry);
      continue;
    }
    const last = timeline.at(-1);
    if (last && "sessions" in last && last.taskId === entry.taskId && last.label === entry.label) {
      last.sessions.push(entry);
    } else {
      timeline.push({ taskId: entry.taskId, label: entry.label, sessions: [entry] });
    }
  }

  // Index of each task's final stretch.
  const lastRun = new Map<string, number>();
  timeline.forEach((item, i) => {
    if ("sessions" in item && item.taskId && byId.has(item.taskId)) lastRun.set(item.taskId, i);
  });
  const sessionsOf = (taskId: string) => sorted.filter((e) => e.kind === "task" && e.taskId === taskId);

  const items: ListItem[] = timeline.map((item, i) => {
    if (!("sessions" in item)) return { kind: "break", entry: item };
    const task = item.taskId ? (byId.get(item.taskId) ?? null) : null;
    if (task && lastRun.get(task.id) === i) return { kind: "task", task, sessions: sessionsOf(task.id) };
    return { kind: "segment", key: item.sessions[0].id, task, label: task?.title ?? item.label, sessions: item.sessions };
  });

  const untimed = tasks.filter((t) => !lastRun.has(t.id)).map((task): ListItem => ({ kind: "task", task, sessions: [] }));
  return [...items, ...untimed];
}
