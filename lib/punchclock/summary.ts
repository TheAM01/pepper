import type { PunchEntryDTO } from "@/types/api";

export type TaskTotal = {
  /** Display name: the first spelling seen for this task name. */
  label: string;
  ms: number;
  sessions: number;
  running: boolean;
};

/** Task names match ignoring case and surrounding/repeated whitespace. */
const nameKey = (label: string) => label.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Total time per task name across a day's punchclock. Sessions of tasks
 * sharing a name are summed together; breaks are left out. The running
 * session counts up to `now`. Sorted by most time first.
 */
export function totalsByTaskName(entries: PunchEntryDTO[], now: Date): TaskTotal[] {
  const totals = new Map<string, TaskTotal>();
  for (const entry of entries) {
    if (entry.kind !== "task") continue;
    const end = entry.endedAt ? new Date(entry.endedAt) : now;
    const ms = Math.max(0, end.getTime() - new Date(entry.startedAt).getTime());
    const key = nameKey(entry.label);
    const total = totals.get(key) ?? { label: entry.label.trim(), ms: 0, sessions: 0, running: false };
    total.ms += ms;
    total.sessions += 1;
    total.running ||= entry.endedAt === null;
    totals.set(key, total);
  }
  return [...totals.values()].sort((a, b) => b.ms - a.ms);
}
