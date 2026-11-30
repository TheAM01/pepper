import { Card, SectionHeader } from "@/components/ui/Card";
import { nextMonthlyDate } from "@/lib/time/payday";
import { formatDateKey } from "@/lib/time/zones";
import type { SettingsDTO } from "@/types/api";

function daysLabel(days: number) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

export function PaydayCard({ settings, now }: { settings: SettingsDTO; now: Date }) {
  const rows = [
    { label: "Payday", ...nextMonthlyDate(now, settings.payday, settings.localTimeZone) },
    { label: "Payment arrives", ...nextMonthlyDate(now, settings.paymentDay, settings.localTimeZone) },
  ];

  return (
    <Card className="p-4">
      <SectionHeader title="Pay" />
      <dl className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="text-muted">{row.label}</dt>
            <dd className="text-right">
              <span className="font-mono">{daysLabel(row.daysAway)}</span>
              <span className="ml-2 text-xs text-muted">{formatDateKey(row.dateKey)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
