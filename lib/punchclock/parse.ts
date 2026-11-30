import type { PunchKind } from "@/types/api";
import { addDaysToKey, wallTimeToDate } from "@/lib/time/zones";
import { BREAK_LABEL } from "./format";

/**
 * Parses punchclock text. Accepts both formats:
 *   old: 17:58 - 18:12 Dev Team Scrum
 *   new: 17:58 - 18:12 (06:58 - 07:12) Dev Team Scrum
 *
 * An end of "NOW" (or "--:--") marks the entry as still running; only the
 * last line may be running.
 *
 * Times are local wall times. The text has no dates, so the caller supplies
 * the local date of the first line; any time earlier than the previous one
 * rolls over to the next calendar day (shifts crossing midnight).
 */

export type ParsedPunch = {
  line: number;
  kind: PunchKind;
  label: string;
  startedAt: Date;
  /** `null` = still running ("NOW"). */
  endedAt: Date | null;
};

export type ParseError = { line: number; text: string; message: string };

export type ParseResult = { entries: ParsedPunch[]; errors: ParseError[] };

/** End-of-range tokens meaning "still running". */
const OPEN = String.raw`now|--:--`;
const TIME = String.raw`\d{1,2}:\d{2}`;
const DASH = String.raw`\s*[-–—]\s*`;

const LINE_PATTERN = new RegExp(
  String.raw`^(\d{1,2}):(\d{2})${DASH}(?:(\d{1,2}):(\d{2})|(${OPEN}))\s*` +
    String.raw`(?:\(\s*${TIME}${DASH}(?:${TIME}|${OPEN})\s*\)\s*)?(.+)$`,
  "i",
);

export function isBreakLabel(label: string): boolean {
  return label.trim().toLowerCase() === BREAK_LABEL.toLowerCase();
}

function toMinutes(h: string, m: string): number | null {
  const hour = Number(h);
  const minute = Number(m);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function parsePunchclockText(text: string, startDateKey: string, timeZone: string): ParseResult {
  const entries: ParsedPunch[] = [];
  const errors: ParseError[] = [];

  let dateKey = startDateKey;
  let previousMinutes: number | null = null;

  text.split(/\r?\n/).forEach((raw, index) => {
    const lineNo = index + 1;
    const line = raw.trim();
    if (!line) return;

    const match = line.match(LINE_PATTERN);
    if (!match) {
      errors.push({ line: lineNo, text: raw, message: "Expected “HH:mm - HH:mm Task”" });
      return;
    }

    if (entries.at(-1)?.endedAt === null) {
      errors.push({ line: lineNo, text: raw, message: "Only the last entry can end in NOW" });
      return;
    }

    const running = Boolean(match[5]);
    const start = toMinutes(match[1], match[2]);
    const end = running ? null : toMinutes(match[3], match[4]);
    const label = match[6].trim();
    if (start === null || (!running && end === null)) {
      errors.push({ line: lineNo, text: raw, message: "Invalid time" });
      return;
    }

    if (previousMinutes !== null && start < previousMinutes) dateKey = addDaysToKey(dateKey, 1);
    const startedAt = wallTimeToDate(dateKey, hhmm(start), timeZone);

    let endedAt: Date | null = null;
    if (end !== null) {
      if (end < start) dateKey = addDaysToKey(dateKey, 1);
      endedAt = wallTimeToDate(dateKey, hhmm(end), timeZone);
      previousMinutes = end;
    }

    entries.push({
      line: lineNo,
      kind: isBreakLabel(label) ? "break" : "task",
      label: isBreakLabel(label) ? BREAK_LABEL : label,
      startedAt,
      endedAt,
    });
  });

  return { entries, errors };
}
