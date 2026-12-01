"use client";

import useSWR from "swr";
import { TaskList } from "@/components/tasks/TaskList";
import { Card } from "@/components/ui/Card";
import { CalendarIcon } from "@/components/ui/icons";
import { EmptyState, ErrorNote, Loading } from "@/components/ui/states";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { TimelineActions } from "@/hooks/useTimeline";
import { ApiError, fetcher } from "@/lib/client/api";
import { formatDuration } from "@/lib/time/duration";
import { formatDateKey } from "@/lib/time/zones";
import type { DashboardDTO, DayViewDTO } from "@/types/api";
import { TaskSummary } from "./TaskSummary";
import { TimelineCard } from "./TimelineCard";
import { ZonedTime } from "./ZonedTime";

type Props = { date: string; data: DashboardDTO; now: Date; actions: DashboardActions; timeline: TimelineActions };

/** A past day on the Today page, as it was: tasks, breaks, punchclock and summary. */
export function DayView({ date, data, now, actions, timeline }: Props) {
  const { data: view, error } = useSWR<DayViewDTO>(`/api/days/${date}`, fetcher);

  if (error instanceof ApiError && error.status === 404) {
    return <EmptyState icon={<CalendarIcon />} title="Nothing recorded" description={`You didn't work on ${formatDateKey(date)}.`} />;
  }
  if (error) return <ErrorNote>Could not load {formatDateKey(date)}: {error.message}</ErrorNote>;
  if (!view) return <Loading />;

  const { day } = view;
  // The shared components read the dashboard shape; present the past day in it, with nothing running.
  const dayData: DashboardDTO = {
    ...data,
    openDay: null,
    activeTaskId: null,
    activeEntryId: null,
    activeEntryStartedAt: null,
    activeBreak: null,
    tasks: view.tasks,
    entries: view.entries,
    totals: { workMs: day.workMs, breakMs: day.breakMs },
  };

  return (
    <div className="space-y-8">
      <Card className="overflow-hidden border-transparent bg-primary text-primary-foreground shadow-elevated">
        <div className="flex flex-col-reverse gap-4 px-6 py-6 md:flex-row md:items-end md:justify-between md:px-8 md:py-7">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-foreground/70">Worked on {formatDateKey(date)}</span>
            <div className="flex flex-wrap gap-x-1.5 text-sm text-primary-foreground/80">
              <span>Started <ZonedTime date={new Date(day.startedAt)} settings={data.settings} /></span>
              <span>·</span>
              {day.endedAt ? (
                <span>ended <ZonedTime date={new Date(day.endedAt)} settings={data.settings} /></span>
              ) : (
                <span>still open</span>
              )}
              <span>·</span>
              <span>breaks {formatDuration(day.breakMs)}</span>
            </div>
          </div>
          <div className="font-heading text-4xl font-semibold leading-none tracking-tight tabular-nums md:text-6xl">
            {formatDuration(day.workMs)}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <TaskList data={dayData} now={now} actions={actions} timeline={timeline} viewDay={day} />
          <TimelineCard data={dayData} now={now} timeline={timeline} viewDay={day} />
        </div>
        <aside className="space-y-6">
          <TaskSummary entries={view.entries} now={now} />
        </aside>
      </div>
    </div>
  );
}
