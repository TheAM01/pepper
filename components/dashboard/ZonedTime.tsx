import { cn } from "@/lib/client/cn";
import { formatTime, zoneLabel } from "@/lib/time/zones";
import type { SettingsDTO } from "@/types/api";

type Props = { date: Date; settings: SettingsDTO; className?: string };

/** "18:00 PKT · 07:00 CST" */
export function ZonedTime({ date, settings, className }: Props) {
  const { localTimeZone, workTimeZone, hourCycle } = settings;
  return (
    <span className={cn("font-mono tabular-nums", className)}>
      {formatTime(date, localTimeZone, hourCycle)} {zoneLabel(localTimeZone, settings.localLabel, date)}
      <span className="opacity-50"> · </span>
      {formatTime(date, workTimeZone, hourCycle)} {zoneLabel(workTimeZone, settings.workLabel, date)}
    </span>
  );
}
