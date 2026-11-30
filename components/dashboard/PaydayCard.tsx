import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { IconChip } from "@/components/ui/IconChip";
import { WalletIcon } from "@/components/ui/icons";
import { nextMonthlyDate } from "@/lib/time/payday";
import { formatDateKey } from "@/lib/time/zones";
import type { SettingsDTO } from "@/types/api";

function daysLabel(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function PaydayCard({ settings, now }: { settings: SettingsDTO; now: Date }) {
  const rows = [
    { label: "Payday", color: "bg-chart-1", ...nextMonthlyDate(now, settings.payday, settings.localTimeZone) },
    { label: "Payment arrives", color: "bg-chart-3", ...nextMonthlyDate(now, settings.paymentDay, settings.localTimeZone) },
  ];

  return (
    <Card>
      <CardHeader title="Pay" action={<IconChip tone="highlight"><WalletIcon /></IconChip>} />
      <CardContent className="space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2">
              <span className={`size-2 rounded-full ${row.color}`} aria-hidden />
              <span className="text-muted-foreground">{row.label}</span>
            </span>
            <span className="text-right">
              <span className="font-medium tabular-nums">{daysLabel(row.daysAway)}</span>
              <span className="ml-2 text-xs text-muted-foreground">{formatDateKey(row.dateKey)}</span>
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
