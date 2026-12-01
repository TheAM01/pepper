"use client";

import { useSearchParams } from "next/navigation";
import { PageBody, PageHeader } from "@/components/layout/Page";
import { TaskList } from "@/components/tasks/TaskList";
import { Button } from "@/components/ui/Button";
import { BreakIcon, PlayIcon, StopIcon } from "@/components/ui/icons";
import { ErrorNote, Loading } from "@/components/ui/states";
import { Toast } from "@/components/ui/Toast";
import { useDashboard, type DashboardActions } from "@/hooks/useDashboard";
import { useNow } from "@/hooks/useNow";
import { useTimeline } from "@/hooks/useTimeline";
import { computeDayMetrics } from "@/lib/metrics";
import { dateKeyIn, formatDateKey } from "@/lib/time/zones";
import type { DashboardDTO } from "@/types/api";
import { BreakOverlay } from "./BreakOverlay";
import { DayNav } from "./DayNav";
import { DayView } from "./DayView";
import { MetricsGrid } from "./MetricsGrid";
import { PaydayCard } from "./PaydayCard";
import { Scratchpad } from "./Scratchpad";
import { StatusCard } from "./StatusCard";
import { TaskSummary } from "./TaskSummary";
import { TimelineCard } from "./TimelineCard";
import { TomorrowList } from "./TomorrowList";

export function Dashboard() {
  const { data, error, actions, actionError } = useDashboard();
  const timeline = useTimeline();
  const now = useNow();

  const today = data && now ? dateKeyIn(now, data.settings.localTimeZone) : null;
  // `?date=` opens a past day as it was; the open day itself is always the live view.
  const requested = useSearchParams().get("date");
  const viewing = requested && data && requested !== data.openDay?.date ? requested : null;
  const toast = actionError ?? timeline.error;

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title={viewing ? formatDateKey(viewing) : "Today"}
        description={viewing ? "A past day, as it was" : today ? formatDateKey(today) : undefined}
      >
        {data && today && <DayNav viewing={viewing} openDate={data.openDay?.date ?? null} today={today} />}
        {data && !viewing && <DayActions data={data} actions={actions} />}
      </PageHeader>
      <PageBody width="wide">
        {error && !data ? (
          <ErrorNote>Could not load the dashboard: {error.message}</ErrorNote>
        ) : !data || !now ? (
          <Loading />
        ) : viewing ? (
          <DayView key={viewing} date={viewing} data={data} now={now} actions={actions} timeline={timeline} />
        ) : (
          <div className="space-y-8">
            <StatusCard data={data} now={now} timeline={timeline} />
            {data.openDay && <MetricsGrid metrics={computeDayMetrics(data, now)!} />}

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="min-w-0 space-y-6 lg:col-span-2">
                <TaskList data={data} now={now} actions={actions} timeline={timeline} />
                <TimelineCard data={data} now={now} timeline={timeline} />
              </div>
              <aside className="space-y-6">
                <TomorrowList tasks={data.tomorrow} projects={data.projects} actions={actions} />
                <Scratchpad initial={data.note} />
                <TaskSummary entries={data.entries} now={now} />
                <PaydayCard settings={data.settings} now={now} />
              </aside>
            </div>

            {data.activeBreak && <BreakOverlay data={data} now={now} timeline={timeline} onBack={actions.endBreak} />}
          </div>
        )}
      </PageBody>
      {toast && !data?.activeBreak && (
        <Toast
          message={toast}
          onDismiss={() => {
            actions.dismissError();
            timeline.clearError();
          }}
        />
      )}
    </div>
  );
}

/** Header actions: Start day — or Take a break + End day. */
function DayActions({ data, actions }: { data: DashboardDTO; actions: DashboardActions }) {
  if (!data.openDay) {
    return (
      <Button onClick={actions.startDay} tooltip="Punch in: starts the day clock with a fresh task list" tooltipSide="bottom">
        <PlayIcon /> <span className="hidden sm:inline">Start day</span>
      </Button>
    );
  }
  const endDay = () => window.confirm("End your day? Any running timer will stop.") && actions.endDay();
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="highlight"
        onClick={actions.startBreak}
        disabled={Boolean(data.activeBreak)}
        tooltip="Pause the running task and show the full-screen break timer"
        tooltipSide="bottom"
      >
        <BreakIcon /> <span className="hidden sm:inline">Take a break</span>
      </Button>
      <Button variant="outline" onClick={endDay} aria-label="End day" tooltip="Punch out: stops any running timer, closes the day and clears today's list" tooltipSide="bottom">
        <StopIcon /> <span className="hidden lg:inline">End day</span>
      </Button>
    </div>
  );
}
