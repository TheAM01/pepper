import type { DashboardDTO, TaskDTO } from "@/types/api";
import { MINUTE } from "@/lib/time/duration";
import { shiftForDay, type ShiftWindow } from "@/lib/time/schedule";

/**
 * Live day metrics derived from the dashboard payload and the current time.
 * Pure — the server sends closed totals plus "running since", the client
 * adds elapsed time on every tick.
 */
export type DayMetrics = {
  elapsedMs: number;
  workMs: number;
  breakMs: number;
  optimalWorkMs: number;
  optimalBreakMs: number;
  workRemainingMs: number;
  breakRemainingMs: number;
  dayRemainingMs: number;
  shift: ShiftWindow;
};

const since = (iso: string | null | undefined, now: Date) =>
  iso ? Math.max(0, now.getTime() - new Date(iso).getTime()) : 0;

export function computeDayMetrics(data: DashboardDTO, now: Date): DayMetrics | null {
  const { openDay, settings, totals } = data;
  if (!openDay) return null;

  const workMs = totals.workMs + since(data.activeEntryStartedAt, now);
  const breakMs = totals.breakMs + since(data.activeBreak?.startedAt, now);
  const optimalWorkMs = settings.optimalWorkMinutes * MINUTE;
  const optimalBreakMs = settings.optimalBreakMinutes * MINUTE;
  const shift = shiftForDay(new Date(openDay.startedAt), settings);

  return {
    elapsedMs: since(openDay.startedAt, now),
    workMs,
    breakMs,
    optimalWorkMs,
    optimalBreakMs,
    workRemainingMs: Math.max(0, optimalWorkMs - workMs),
    breakRemainingMs: Math.max(0, optimalBreakMs - breakMs),
    dayRemainingMs: Math.max(0, shift.end.getTime() - now.getTime()),
    shift,
  };
}

/** Total time on a task including the live running segment. */
export function taskTrackedMs(task: TaskDTO, now: Date | null): number {
  return task.trackedMs + (now ? since(task.runningSince, now) : 0);
}
