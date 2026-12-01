"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { CheckIcon, CopyIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { formatSummary, totalsByTaskName } from "@/lib/punchclock/summary";
import { formatDuration } from "@/lib/time/duration";
import type { PunchEntryDTO } from "@/types/api";

/** Time spent per task in a day, same-named tasks summed, in the order they were worked on. */
export function TaskSummary({ entries, now }: { entries: PunchEntryDTO[]; now: Date }) {
  const [copied, setCopied] = useState(false);
  const totals = totalsByTaskName(entries, now);
  const grand = totals.reduce((sum, t) => sum + t.ms, 0);

  const copy = async () => {
    await navigator.clipboard.writeText(formatSummary(totalsByTaskName(entries, new Date())));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader
        title="Summary"
        description={totals.length ? `${formatDuration(grand)} across ${totals.length} task${totals.length === 1 ? "" : "s"}` : undefined}
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={copy}
            disabled={!totals.length}
            tooltip="Copy each task and its time, in the order you worked on them"
          >
            {copied ? <CheckIcon /> : <CopyIcon />} {copied ? "Copied" : "Copy"}
          </Button>
        }
      />
      <CardContent>
        {totals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tracked time yet. Totals per task show up here once you start a timer.</p>
        ) : (
          <ul className="space-y-3">
            {totals.map((t) => {
              const share = grand > 0 ? (t.ms / grand) * 100 : 0;
              return (
                <li key={t.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate" title={t.label}>{t.label}</span>
                      {t.running && <Badge variant="highlight">Running</Badge>}
                    </span>
                    <Tooltip content={`${t.sessions} session${t.sessions === 1 ? "" : "s"} · ${Math.round(share)}% of the day's work`}>
                      <span className="shrink-0 font-medium tabular-nums">{formatDuration(t.ms)}</span>
                    </Tooltip>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-chart-2 transition-all duration-700" style={{ width: `${share}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
