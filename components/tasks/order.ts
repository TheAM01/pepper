import type { PunchEntryDTO, TaskDTO } from "@/types/api";

export type ListItem =
  | { kind: "task"; task: TaskDTO; sessions: PunchEntryDTO[] }
  | { kind: "break"; entry: PunchEntryDTO };

const time = (iso: string) => new Date(iso).getTime();

/**
 * Orders the day like the punchclock: tasks by their first session of the
 * day, with each break placed at its start time. Tasks not worked on yet
 * follow, in the order they were created.
 */
export function chronologicalItems(tasks: TaskDTO[], entries: PunchEntryDTO[]): ListItem[] {
  const sessionsByTask = new Map<string, PunchEntryDTO[]>();
  for (const entry of entries) {
    if (entry.kind !== "task" || !entry.taskId) continue;
    sessionsByTask.set(entry.taskId, [...(sessionsByTask.get(entry.taskId) ?? []), entry]);
  }

  const timed: { at: number; item: ListItem }[] = [];
  const untimed: ListItem[] = [];

  for (const task of tasks) {
    const sessions = sessionsByTask.get(task.id) ?? [];
    const item: ListItem = { kind: "task", task, sessions };
    if (sessions.length) timed.push({ at: Math.min(...sessions.map((s) => time(s.startedAt))), item });
    else untimed.push(item);
  }
  for (const entry of entries) {
    if (entry.kind === "break") timed.push({ at: time(entry.startedAt), item: { kind: "break", entry } });
  }

  timed.sort((a, b) => a.at - b.at);
  return [...timed.map((t) => t.item), ...untimed];
}
