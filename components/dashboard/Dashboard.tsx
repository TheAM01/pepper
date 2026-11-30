"use client";

import { Toast } from "@/components/ui/Toast";
import { TaskList } from "@/components/tasks/TaskList";
import { useDashboard } from "@/hooks/useDashboard";
import { useNow } from "@/hooks/useNow";
import { computeDayMetrics } from "@/lib/metrics";
import { BreakOverlay } from "./BreakOverlay";
import { MetricsGrid } from "./MetricsGrid";
import { PaydayCard } from "./PaydayCard";
import { Scratchpad } from "./Scratchpad";
import { StatusCard } from "./StatusCard";
import { TomorrowList } from "./TomorrowList";

export function Dashboard() {
  const { data, error, actions, actionError } = useDashboard();
  const now = useNow();

  if (error && !data) {
    return <p className="border-l-2 border-fg pl-3 text-sm">Could not load the dashboard: {error.message}</p>;
  }
  if (!data || !now) return <DashboardSkeleton />;

  const metrics = computeDayMetrics(data, now);

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <StatusCard data={data} now={now} actions={actions} />
          {metrics && <MetricsGrid metrics={metrics} />}
          <TaskList data={data} now={now} actions={actions} />
        </div>
        <aside className="flex flex-col gap-6">
          <TomorrowList tasks={data.tomorrow} projects={data.projects} actions={actions} />
          <Scratchpad initial={data.note} />
          <PaydayCard settings={data.settings} now={now} />
        </aside>
      </div>

      {data.activeBreak && <BreakOverlay data={data} now={now} onBack={actions.endBreak} />}
      {actionError && <Toast message={actionError} onDismiss={actions.dismissError} />}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy>
      <div className="flex flex-col gap-6">
        <div className="h-48 border border-line bg-surface" />
        <div className="h-24 border border-line bg-surface" />
        <div className="h-64 border border-line bg-surface" />
      </div>
      <div className="h-96 border border-line bg-surface" />
    </div>
  );
}
