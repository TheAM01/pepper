import { addDaysToKey, dateKeyIn, parseDateKey, toDateKey } from "./zones";

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Date key of `dayOfMonth` in the given month, clamped to the month's length (e.g. 31 → 30 Nov). */
function clampedKey(year: number, month: number, dayOfMonth: number): string {
  return toDateKey({ year, month, day: Math.min(dayOfMonth, daysInMonth(year, month)) });
}

function daysBetween(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000,
  );
}

export type MonthlyDate = { dateKey: string; daysAway: number };

/** Next occurrence (today included) of a monthly day-of-month, in `timeZone`. */
export function nextMonthlyDate(now: Date, dayOfMonth: number, timeZone: string): MonthlyDate {
  const todayKey = dateKeyIn(now, timeZone);
  const { year, month } = parseDateKey(todayKey);

  let candidate = clampedKey(year, month, dayOfMonth);
  if (candidate < todayKey) {
    const next = parseDateKey(addDaysToKey(toDateKey({ year, month, day: 1 }), 32));
    candidate = clampedKey(next.year, next.month, dayOfMonth);
  }
  return { dateKey: candidate, daysAway: daysBetween(todayKey, candidate) };
}
