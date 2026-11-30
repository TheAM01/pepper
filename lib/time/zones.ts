import { TZDate } from "@date-fns/tz";
import type { HourCycle } from "@/types/api";

/**
 * Time-zone helpers built on Intl + @date-fns/tz. Isomorphic (server + client).
 *
 * Convention: a "date key" is a "YYYY-MM-DD" calendar date in some zone and a
 * "wall time" is "HH:mm" on a clock in some zone.
 */

export type WallParts = { year: number; month: number; day: number; hour: number; minute: number };

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(timeZone: string) {
  let formatter = partsFormatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    partsFormatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Wall-clock components of an instant as seen in `timeZone`. */
export function getWallParts(date: Date, timeZone: string): WallParts {
  const parts = Object.fromEntries(
    partsFormatter(timeZone)
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function toDateKey(parts: Pick<WallParts, "year" | "month" | "day">): string {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

/** Calendar date ("YYYY-MM-DD") of an instant in `timeZone`. */
export function dateKeyIn(date: Date, timeZone: string): string {
  return toDateKey(getWallParts(date, timeZone));
}

export function parseDateKey(key: string): { year: number; month: number; day: number } {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function addDaysToKey(key: string, days: number): string {
  const { year, month, day } = parseDateKey(key);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return toDateKey({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
}

/** "dd-mm-yyyy" form of a date key (used for export filenames). */
export function dateKeyToDMY(key: string): string {
  const { year, month, day } = parseDateKey(key);
  return `${pad(day)}-${pad(month)}-${year}`;
}

export function parseWallTime(hhmm: string): { hour: number; minute: number } {
  const [hour, minute] = hhmm.split(":").map(Number);
  return { hour, minute };
}

/** The instant at which the clock in `timeZone` reads `hhmm` on `dateKey`. */
export function wallTimeToDate(dateKey: string, hhmm: string, timeZone: string): Date {
  const { year, month, day } = parseDateKey(dateKey);
  const { hour, minute } = parseWallTime(hhmm);
  return new Date(new TZDate(year, month - 1, day, hour, minute, timeZone).getTime());
}

/** "HH:mm" (24h) — the canonical, locale-independent format used in punchclock text. */
export function formatHHmm(date: Date, timeZone: string): string {
  const { hour, minute } = getWallParts(date, timeZone);
  return `${pad(hour)}:${pad(minute)}`;
}

/** Display time respecting the user's hour-cycle preference. */
export function formatTime(date: Date, timeZone: string, hourCycle: HourCycle = "24"): string {
  if (hourCycle === "24") return formatHHmm(date, timeZone);
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** Short zone label: user override, else Intl's short name (e.g. "CST", "GMT+5"). */
export function zoneLabel(timeZone: string, override: string | undefined, at: Date = new Date()): string {
  if (override?.trim()) return override.trim();
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}

/** Human date like "Thu, 27 Nov 2026" for a date key. */
export function formatDateKey(key: string): string {
  const { year, month, day } = parseDateKey(key);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** The occurrence of wall time `hhmm` (in `timeZone`) closest to `reference`. */
export function nearestWallTime(reference: Date, hhmm: string, timeZone: string): Date {
  const key = dateKeyIn(reference, timeZone);
  return [-1, 0, 1]
    .map((offset) => wallTimeToDate(addDaysToKey(key, offset), hhmm, timeZone))
    .reduce((best, d) =>
      Math.abs(d.getTime() - reference.getTime()) < Math.abs(best.getTime() - reference.getTime()) ? d : best,
    );
}

/** First occurrence of local "HH:mm" strictly after `after` (within the next 24h). */
export function wallTimeAfter(after: Date, hhmm: string, timeZone: string): Date {
  const key = dateKeyIn(after, timeZone);
  for (const offset of [0, 1, 2]) {
    const candidate = wallTimeToDate(addDaysToKey(key, offset), hhmm, timeZone);
    if (candidate.getTime() > after.getTime()) return candidate;
  }
  return wallTimeToDate(addDaysToKey(key, 1), hhmm, timeZone);
}
