"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Button, IconButton } from "@/components/ui/Button";
import { Input } from "@/components/ui/fields";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { fetcher } from "@/lib/client/api";
import { formatDateKey } from "@/lib/time/zones";
import type { DaySummaryDTO } from "@/types/api";

export const dayHref = (date: string | null) => (date ? `/app?date=${date}` : "/app");

type Props = {
  /** The past day being viewed, or null on today's view. */
  viewing: string | null;
  /** The open day's date, which is "today" rather than a past day. */
  openDate: string | null;
  today: string;
};

/** Steps through recorded days (or jumps to any date) on the Today page. */
export function DayNav({ viewing, openDate, today }: Props) {
  const router = useRouter();
  const { data: days } = useSWR<DaySummaryDTO[]>("/api/days", fetcher);
  const go = (date: string | null) => router.push(dayHref(date === openDate ? null : date), { scroll: false });

  // Recorded days, newest first; the open day is "today", not a past day.
  const dates = (days ?? []).map((d) => d.date).filter((d) => d !== openDate);
  const prev = viewing ? dates.find((d) => d < viewing) : dates[0];
  const next = viewing ? dates.findLast((d) => d > viewing) : undefined;

  return (
    <div className="flex items-center gap-1">
      <IconButton
        label="Previous day"
        tooltip={prev ? `Open ${formatDateKey(prev)} as it was` : "No earlier days recorded"}
        tooltipSide="bottom"
        onClick={() => prev && go(prev)}
        disabled={!prev}
      >
        <ChevronLeftIcon />
      </IconButton>
      <Tooltip content="Open any day as it was" side="bottom">
        <Input
          type="date"
          aria-label="Open a day"
          value={viewing ?? ""}
          max={today}
          onChange={(e) => e.target.value && go(e.target.value)}
          className="hidden h-9 w-40 sm:block"
        />
      </Tooltip>
      {viewing && (
        <>
          <IconButton
            label="Next day"
            tooltip={next ? `Open ${formatDateKey(next)}` : "Back to today"}
            tooltipSide="bottom"
            onClick={() => go(next ?? null)}
          >
            <ChevronRightIcon />
          </IconButton>
          <Button variant="outline" onClick={() => go(null)} tooltip="Back to today's live view" tooltipSide="bottom">
            Today
          </Button>
        </>
      )}
    </div>
  );
}
