import type { SettingsDTO } from "@/types/api";
import { formatTime, zoneLabel } from "@/lib/time/zones";

type Props = { date: Date; settings: SettingsDTO };

/** "18:00 PKT · 07:00 CST" */
export function ZonedTime({ date, settings }: Props) {
  const { localTimeZone, workTimeZone, hourCycle } = settings;
  return (
    <span className="font-mono tabular">
      {formatTime(date, localTimeZone, hourCycle)} {zoneLabel(localTimeZone, settings.localLabel, date)}
      <span className="text-faint"> · </span>
      {formatTime(date, workTimeZone, hourCycle)} {zoneLabel(workTimeZone, settings.workLabel, date)}
    </span>
  );
}
