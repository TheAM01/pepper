"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { PageBody, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { CalendarIcon, UploadIcon } from "@/components/ui/icons";
import { EmptyState, Loading } from "@/components/ui/states";
import { Toast } from "@/components/ui/Toast";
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
  const [error, setError] = useState<string | null>(null);

  const selected = searchParams.get("date") ?? days?.[0]?.date ?? null;
  const select = (date: string | null) => router.replace(date ? `${pathname}?date=${date}` : pathname, { scroll: false });

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Punchclocks" description="Every day you've worked — edit, export or import.">
        <Button
          variant="outline"
          onClick={() => setImporting(true)}
          disabled={!settings}
          tooltip="Paste punchclock text to create or replace a day"
          tooltipSide="bottom"
        >
          <UploadIcon /> <span className="hidden sm:inline">Import</span>
        </Button>
      </PageHeader>
      <PageBody width="wide">
        {!days || !settings ? (
          <Loading />
        ) : days.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon />}
            title="No days recorded yet"
            description="Start a day on the Today page, or import an old punchclock."
            action={<Button onClick={() => setImporting(true)}><UploadIcon /> Import punchclock</Button>}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            <Card className="self-start">
              <CardHeader title="Days" description={`${days.length} recorded`} />
              <CardContent className="max-h-[70vh] overflow-y-auto px-2 py-2">
                <DayList days={days} selected={selected} onSelect={select} />
              </CardContent>
            </Card>
            {selected && (
              <DayPunchclock
                key={selected}
                date={selected}
                settings={settings}
                onDeleted={() => select(null)}
                onDeleteFailed={setError}
              />
            )}
          </div>
        )}
      </PageBody>

      {error && <Toast message={error} onDismiss={() => setError(null)} />}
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
