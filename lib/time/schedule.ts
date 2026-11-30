import type { SettingsDTO } from "@/types/api";
import { HOUR } from "./duration";
import { addDaysToKey, dateKeyIn, getWallParts, wallTimeToDate } from "./zones";

/**
 * Works out the scheduled shift window from the user's settings.
 * `dayStart` / `dayEnd` are wall times in `scheduleZone`; an end earlier than
 * the start means the shift crosses midnight.
 */

type ScheduleSettings = Pick<
  SettingsDTO,
  "dayStart" | "dayEnd" | "scheduleZone" | "localTimeZone" | "workTimeZone"
>;

export type ShiftWindow = { start: Date; end: Date };

export function scheduleTimeZone(settings: ScheduleSettings): string {
  return settings.scheduleZone === "work" ? settings.workTimeZone : settings.localTimeZone;
}

/** Occurrences of `hhmm` on the calendar days around `reference` (yesterday, today, tomorrow). */
function occurrencesAround(reference: Date, hhmm: string, timeZone: string): Date[] {
  const key = dateKeyIn(reference, timeZone);
  return [-1, 0, 1, 2].map((offset) => wallTimeToDate(addDaysToKey(key, offset), hhmm, timeZone));
}

function latestAtOrBefore(reference: Date, hhmm: string, timeZone: string): Date {
  const candidates = occurrencesAround(reference, hhmm, timeZone).filter((d) => d <= reference);
  return candidates[candidates.length - 1];
}

function firstAfter(reference: Date, hhmm: string, timeZone: string): Date {
  return occurrencesAround(reference, hhmm, timeZone).find((d) => d > reference)!;
}

function nearest(reference: Date, hhmm: string, timeZone: string): Date {
  return occurrencesAround(reference, hhmm, timeZone).reduce((best, d) =>
    Math.abs(d.getTime() - reference.getTime()) < Math.abs(best.getTime() - reference.getTime()) ? d : best,
  );
}

function windowFrom(start: Date, settings: ScheduleSettings): ShiftWindow {
  return { start, end: firstAfter(start, settings.dayEnd, scheduleTimeZone(settings)) };
}

export type ScheduleState =
  | { phase: "during"; window: ShiftWindow }
  | { phase: "before"; window: ShiftWindow };

/** Whether `now` falls inside a scheduled shift, or which shift comes next. */
export function scheduleState(now: Date, settings: ScheduleSettings): ScheduleState {
  const tz = scheduleTimeZone(settings);
  const current = windowFrom(latestAtOrBefore(now, settings.dayStart, tz), settings);
  if (now < current.end) return { phase: "during", window: current };
  return { phase: "before", window: windowFrom(firstAfter(now, settings.dayStart, tz), settings) };
}

/** The scheduled shift a manually-started day belongs to. */
export function shiftForDay(startedAt: Date, settings: ScheduleSettings): ShiftWindow {
  return windowFrom(nearest(startedAt, settings.dayStart, scheduleTimeZone(settings)), settings);
}

/** The next `count` full hours (on the clock in `timeZone`) after `now`. */
export function upcomingHours(now: Date, timeZone: string, count: number): Date[] {
  const { minute } = getWallParts(now, timeZone);
  const floored = new Date(now.getTime() - minute * 60_000);
  floored.setSeconds(0, 0);
  return Array.from({ length: count }, (_, i) => new Date(floored.getTime() + (i + 1) * HOUR));
}
