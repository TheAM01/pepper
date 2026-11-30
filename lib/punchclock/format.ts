import type { PunchEntryDTO, SettingsDTO } from "@/types/api";
import { formatHHmm } from "@/lib/time/zones";

export const BREAK_LABEL = "Break";
const OPEN_END = "--:--";

type ZoneSettings = Pick<SettingsDTO, "localTimeZone" | "workTimeZone">;

/**
 * New punchclock format:
 *   [local start] - [local end] ([work start] - [work end]) [label]
 */
export function formatPunchLine(entry: PunchEntryDTO, settings: ZoneSettings): string {
  const start = new Date(entry.startedAt);
  const end = entry.endedAt ? new Date(entry.endedAt) : null;
  const local = `${formatHHmm(start, settings.localTimeZone)} - ${end ? formatHHmm(end, settings.localTimeZone) : OPEN_END}`;
  const work = `${formatHHmm(start, settings.workTimeZone)} - ${end ? formatHHmm(end, settings.workTimeZone) : OPEN_END}`;
  return `${local} (${work}) ${entry.label}`;
}

export function formatPunchclock(entries: PunchEntryDTO[], settings: ZoneSettings): string {
  return entries.map((entry) => formatPunchLine(entry, settings)).join("\n") + "\n";
}
