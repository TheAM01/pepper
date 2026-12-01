"use client";

import Link from "next/link";
import { useState } from "react";
import { dayHref } from "@/components/dashboard/DayNav";
import useSWR, { mutate } from "swr";
import { ZonedTime } from "@/components/dashboard/ZonedTime";
import { AddSessionForm } from "@/components/timeline/AddSessionForm";
import { InlineTimeEdit } from "@/components/timeline/InlineTimeEdit";
import { SessionRow } from "@/components/timeline/SessionRow";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { ClockIcon, CopyIcon, DownloadIcon, PlusIcon, TodayIcon, TrashIcon } from "@/components/ui/icons";
import { EmptyState, ErrorNote, Loading } from "@/components/ui/states";
import { Tooltip } from "@/components/ui/Tooltip";
import { DASHBOARD_KEY } from "@/hooks/useDashboard";
import { useNow } from "@/hooks/useNow";
import { useTimeline } from "@/hooks/useTimeline";
import { api, fetcher } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import { formatPunchclock } from "@/lib/punchclock/format";
import { formatDuration } from "@/lib/time/duration";
import { dateKeyToDMY, formatDateKey } from "@/lib/time/zones";
import type { DaySummaryDTO, PunchclockDTO, SettingsDTO, TaskOptionDTO } from "@/types/api";

export const DAYS_KEY = "/api/days";

type Props = { date: string; settings: SettingsDTO; onDeleted: () => void; onDeleteFailed: (message: string) => void };

export function DayPunchclock({ date, settings, onDeleted, onDeleteFailed }: Props) {
  const { data, error } = useSWR<PunchclockDTO>(`/api/punchclocks/${date}`, fetcher);
  const timeline = useTimeline();
  const now = useNow();
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState(false);
  const { data: tasks } = useSWR<TaskOptionDTO[]>(adding ? "/api/tasks" : null, fetcher);

  if (error) return <ErrorNote>Could not load punchclock: {error.message}</ErrorNote>;
  if (!data) return <Card><Loading /></Card>;

  const { day } = data;

  const deleteDay = async () => {
    if (!window.confirm(`Delete ${formatDateKey(date)} and all its entries? Tasks are kept.`)) return;
    // Drop it from the list right away; the revalidation below brings it back if deleting fails.
    await mutate<DaySummaryDTO[]>(DAYS_KEY, (days) => days?.filter((d) => d.date !== date), { revalidate: false });
    onDeleted();
    try {
      await api.delete(`/api/days/${date}`);
    } catch (e) {
      onDeleteFailed(e instanceof Error ? e.message : "Could not delete the day");
    } finally {
      await Promise.all([mutate(DAYS_KEY), mutate(DASHBOARD_KEY)]);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(formatPunchclock(data.entries, settings));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const stats = [
    { label: "Worked", value: formatDuration(data.totals.workMs), dot: "bg-chart-1" },
    { label: "Breaks", value: formatDuration(data.totals.breakMs), dot: "bg-chart-3" },
    { label: "Entries", value: String(data.entries.length), dot: "bg-chart-5" },
  ];

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-semibold tracking-tight">{formatDateKey(date)}</h2>
          <div className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
            <InlineTimeEdit
              value={new Date(day.startedAt)}
              timeZone={settings.localTimeZone}
              label="Day start"
              onSave={(startedAt) => timeline.updateDay(date, { startedAt })}
            >
              <span>Started <ZonedTime date={new Date(day.startedAt)} settings={settings} /></span>
            </InlineTimeEdit>
            <span>·</span>
            {day.endedAt ? (
              <InlineTimeEdit
                value={new Date(day.endedAt)}
                timeZone={settings.localTimeZone}
                label="Day end"
                onSave={(endedAt) => timeline.updateDay(date, { endedAt })}
              >
                <span>ended <ZonedTime date={new Date(day.endedAt)} settings={settings} /></span>
              </InlineTimeEdit>
            ) : (
              <span>still open</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Tooltip content="Open this day on the Today page: tasks, breaks and summary as they were">
            <Link href={dayHref(date)} className={cn(buttonVariants({ size: "sm", variant: "outline" }))}>
              <TodayIcon /> Open day
            </Link>
          </Tooltip>
          <Button size="sm" variant="outline" onClick={copy} disabled={!data.entries.length} tooltip="Copy this punchclock as text, in the local (work) format">
            <CopyIcon /> {copied ? "Copied" : "Copy"}
          </Button>
          <Tooltip content={`Download as ${dateKeyToDMY(date)}.txt`}>
            <a href={`/api/punchclocks/${date}/export`} download={`${dateKeyToDMY(date)}.txt`} className={cn(buttonVariants({ size: "sm" }))}>
              <DownloadIcon /> Export .txt
            </a>
          </Tooltip>
          <Button size="sm" variant="ghost" onClick={deleteDay} tooltip="Delete this day and all its entries. Tasks are kept." className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            <TrashIcon /> Delete day
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
        {stats.map((s) => (
          <div key={s.label} className="px-5 py-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className={cn("size-2 rounded-full", s.dot)} aria-hidden />
              {s.label}
            </div>
            <div className="mt-1 font-heading text-xl font-semibold tabular-nums">{s.value}</div>
          </div>
        ))}
      </div>

      <CardContent className="space-y-2">
        {timeline.error && <ErrorNote>{timeline.error}</ErrorNote>}
        <div className="flex items-center justify-between">
          <span className="micro-label">Sessions</span>
          {!adding && (
            <Button size="sm" variant="ghost" className="h-7 px-2 text-primary" onClick={() => setAdding(true)} tooltip="Add a task session or break you forgot to track">
              <PlusIcon /> Add session or break
            </Button>
          )}
        </div>
        {adding &&
          (tasks ? (
            <AddSessionForm day={day} settings={settings} tasks={tasks} onSubmit={timeline.createEntry} onCancel={() => setAdding(false)} />
          ) : (
            <div className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        {data.entries.length ? (
          <ul className="-mx-3 space-y-0.5">
            {data.entries.map((entry) => (
              <SessionRow
                key={`${entry.kind}-${entry.id}`}
                entry={entry}
                settings={settings}
                now={now}
                showLabel
                onSave={(patch) => timeline.updateEntry(entry.kind, entry.id, patch)}
                onDelete={() => window.confirm(`Delete “${entry.label}”?`) && timeline.deleteEntry(entry.kind, entry.id)}
              />
            ))}
          </ul>
        ) : (
          !adding && <EmptyState icon={<ClockIcon />} title="No entries for this day" className="py-10" />
        )}
      </CardContent>
    </Card>
  );
}
