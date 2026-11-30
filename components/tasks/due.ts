import { formatCountdown } from "@/lib/time/duration";

export type DueState = { label: string; overdue: boolean } | null;

/** "due in 42m" / "overdue 5m" for a task deadline. */
export function describeDue(dueAt: string | null, now: Date | null, done: boolean): DueState {
  if (!dueAt || !now || done) return null;
  const diff = new Date(dueAt).getTime() - now.getTime();
  return diff >= 0
    ? { label: `due in ${formatCountdown(diff)}`, overdue: false }
    : { label: `overdue ${formatCountdown(-diff)}`, overdue: true };
}
