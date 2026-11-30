"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { fetcher } from "@/lib/client/api";
import type { DaySummaryDTO } from "@/types/api";
import { DayList } from "./DayList";
import { DayPunchclock } from "./DayPunchclock";
import { ImportDialog } from "./ImportDialog";

/** History of all days; the selected day is kept in `?date=`. */
export function PunchclocksView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: days, mutate } = useSWR<DaySummaryDTO[]>("/api/days", fetcher);
  const { data: settings } = useSettings();
  const [importing, setImporting] = useState(false);

  const selected = searchParams.get("date") ?? days?.[0]?.date ?? null;
  const select = (date: string | null) =>
    router.replace(date ? `${pathname}?date=${date}` : pathname, { scroll: false });

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside>
        <SectionHeader title="Days">
          <Button size="sm" onClick={() => setImporting(true)} disabled={!settings}>
            Import
          </Button>
        </SectionHeader>
        {days ? <DayList days={days} selected={selected} onSelect={select} /> : <div className="h-40 animate-pulse bg-surface" />}
      </aside>

      <section className="min-w-0">
        {selected && settings ? (
          <DayPunchclock
            key={selected}
            date={selected}
            settings={settings}
            onChanged={() => mutate()}
            onDeleted={async () => {
              await mutate();
              select(null);
            }}
          />
        ) : (
          days && <p className="text-sm text-muted">Start a day or import a punchclock to see it here.</p>
        )}
      </section>

      {settings && (
        <ImportDialog
          open={importing}
          settings={settings}
          existingDates={new Set(days?.map((d) => d.date))}
          onClose={() => setImporting(false)}
          onImported={async (date) => {
            setImporting(false);
            await mutate();
            select(date);
          }}
        />
      )}
    </div>
  );
}
