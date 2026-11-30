"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DashboardActions } from "@/hooks/useDashboard";
import { computeDayMetrics, taskTrackedMs } from "@/lib/metrics";
import { formatClock, formatCountdown, formatDuration } from "@/lib/time/duration";
import { scheduleState } from "@/lib/time/schedule";
import { formatDateKey } from "@/lib/time/zones";
import type { DashboardDTO } from "@/types/api";
import { ZonedTime } from "./ZonedTime";

type Props = { data: DashboardDTO; now: Date; actions: DashboardActions };

/**
 * Top-of-page status. Three states:
 *  - before the shift: countdown to the scheduled start
 *  - shift running but not punched in: how late you are
 *  - day open: elapsed time + what is being worked on right now
 */
export function StatusCard({ data, now, actions }: Props) {
  return (
    <Card className="p-5 sm:p-7">
      {data.openDay ? <OpenDay data={data} now={now} actions={actions} /> : <NotStarted data={data} now={now} actions={actions} />}
    </Card>
  );
}

function BigNumber({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-mono text-5xl font-bold leading-none tracking-tight tabular sm:text-7xl">{children}</div>
  );
}

function NotStarted({ data, now, actions }: Props) {
  const { settings, lastDay } = data;
  const state = scheduleState(now, settings);
  const late = state.phase === "during";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-3">
          <span className="eyebrow">{late ? "Shift started" : "Your day starts in"}</span>
          <BigNumber>
            {late ? `${formatCountdown(now.getTime() - state.window.start.getTime())} ago` : formatCountdown(state.window.start.getTime() - now.getTime())}
          </BigNumber>
          <span className="text-sm text-muted">
            Scheduled <ZonedTime date={state.window.start} settings={settings} /> →{" "}
            <ZonedTime date={state.window.end} settings={settings} />
          </span>
        </div>
        <Button variant="solid" size="lg" onClick={actions.startDay}>
          Start day
        </Button>
      </div>

      {lastDay?.endedAt && (
        <p className="border-t border-line pt-4 text-sm text-muted">
          Last day · {formatDateKey(lastDay.date)} · worked{" "}
          <span className="text-fg">{formatDuration(lastDay.workMs)}</span> · breaks{" "}
          <span className="text-fg">{formatDuration(lastDay.breakMs)}</span>
        </p>
      )}
    </div>
  );
}

function OpenDay({ data, now, actions }: Props) {
  const metrics = computeDayMetrics(data, now)!;
  const active = data.tasks.find((t) => t.id === data.activeTaskId) ?? null;

  const endDay = () => {
    if (window.confirm("End your day? Any running timer will stop.")) actions.endDay();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-3">
          <span className="eyebrow">Day in progress</span>
          <BigNumber>{formatClock(metrics.elapsedMs)}</BigNumber>
          <span className="text-sm text-muted">
            Started <ZonedTime date={new Date(data.openDay!.startedAt)} settings={data.settings} /> · ends{" "}
            <ZonedTime date={metrics.shift.end} settings={data.settings} />
          </span>
        </div>
        <Button variant="outline" onClick={endDay}>
          End day
        </Button>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`size-2 shrink-0 ${active || data.activeBreak ? "animate-pulse bg-fg" : "border border-faint"}`}
            aria-hidden
          />
          <span className="eyebrow shrink-0">Now</span>
          <span className="truncate text-sm">
            {data.activeBreak ? "On break" : active ? active.title : <span className="text-muted">Idle — press play on a task</span>}
          </span>
        </div>
        {active && <span className="font-mono text-sm tabular">{formatClock(taskTrackedMs(active, now))}</span>}
      </div>
    </div>
  );
}
