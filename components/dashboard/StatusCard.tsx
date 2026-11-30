"use client";

import { Card } from "@/components/ui/Card";
import { IdleIcon, PlayIcon, BreakIcon } from "@/components/ui/icons";
import { InlineTimeEdit } from "@/components/timeline/InlineTimeEdit";
import type { TimelineActions } from "@/hooks/useTimeline";
import { cn } from "@/lib/client/cn";
import { computeDayMetrics, taskTrackedMs } from "@/lib/metrics";
import { formatClock, formatCountdown, formatDuration } from "@/lib/time/duration";
import { scheduleState } from "@/lib/time/schedule";
import { formatDateKey } from "@/lib/time/zones";
import type { DashboardDTO } from "@/types/api";
import { ZonedTime } from "./ZonedTime";

type Props = { data: DashboardDTO; now: Date; timeline: TimelineActions };

/** Overrides InlineTimeEdit's neutral pencil for the inverted banner. */
const onBanner = "[&_button]:text-primary-foreground/70 [&_button:hover]:bg-primary-foreground/15 [&_button:hover]:text-primary-foreground";

/**
 * Inverted hero banner. Three states:
 *  - before the shift: countdown to the scheduled start
 *  - shift running but not punched in: how late you are
 *  - day open: elapsed time + what is being worked on (start times editable)
 */
export function StatusCard(props: Props) {
  return (
    <Card className="overflow-hidden border-transparent bg-primary text-primary-foreground shadow-elevated">
      {props.data.openDay ? <OpenDay {...props} /> : <NotStarted {...props} />}
    </Card>
  );
}

function Banner({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-4 px-6 py-6 md:flex-row md:items-end md:justify-between md:px-8 md:py-7">
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-foreground/70">{label}</span>
        <div className="text-sm text-primary-foreground/80">{children}</div>
      </div>
      <div className="font-heading text-4xl font-semibold leading-none tracking-tight tabular-nums md:text-6xl">{value}</div>
    </div>
  );
}

function NotStarted({ data, now }: Props) {
  const { settings, lastDay } = data;
  const state = scheduleState(now, settings);
  const late = state.phase === "during";
  const value = late
    ? `${formatCountdown(now.getTime() - state.window.start.getTime())} ago`
    : formatCountdown(state.window.start.getTime() - now.getTime());

  return (
    <>
      <Banner label={late ? "Shift started" : "Your day starts in"} value={value}>
        Scheduled <ZonedTime date={state.window.start} settings={settings} /> →{" "}
        <ZonedTime date={state.window.end} settings={settings} />
      </Banner>
      {lastDay?.endedAt && (
        <div className="border-t border-primary-foreground/15 px-6 py-3 text-sm text-primary-foreground/75 md:px-8">
          Last day · {formatDateKey(lastDay.date)} · worked{" "}
          <span className="font-medium text-primary-foreground">{formatDuration(lastDay.workMs)}</span> · breaks{" "}
          <span className="font-medium text-primary-foreground">{formatDuration(lastDay.breakMs)}</span>
        </div>
      )}
    </>
  );
}

function OpenDay({ data, now, timeline }: Props) {
  const metrics = computeDayMetrics(data, now)!;
  const day = data.openDay!;
  const active = data.tasks.find((t) => t.id === data.activeTaskId) ?? null;
  const { settings } = data;

  return (
    <>
      <Banner label="Day in progress" value={formatClock(metrics.elapsedMs)}>
        <span className="inline-flex flex-wrap items-center gap-x-1.5">
          Started
          <InlineTimeEdit
            value={new Date(day.startedAt)}
            timeZone={settings.localTimeZone}
            label="Day start"
            className={onBanner}
            onSave={(startedAt) => timeline.updateDay(day.date, { startedAt })}
          >
            <ZonedTime date={new Date(day.startedAt)} settings={settings} />
          </InlineTimeEdit>
          · ends <ZonedTime date={metrics.shift.end} settings={settings} />
        </span>
      </Banner>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-primary-foreground/15 bg-primary-foreground/5 px-6 py-3 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-lg [&_svg]:size-3.5",
              active || data.activeBreak ? "bg-highlight text-highlight-foreground" : "bg-primary-foreground/10",
            )}
          >
            {data.activeBreak ? <BreakIcon /> : active ? <PlayIcon /> : <IdleIcon />}
          </span>
          <span className="truncate text-sm font-medium">
            {data.activeBreak ? "On break" : active ? active.title : <span className="text-primary-foreground/70">Idle — press play on a task</span>}
          </span>
        </div>
        {active && data.activeEntryId && data.activeEntryStartedAt && (
          <div className="flex items-center gap-3 text-sm">
            <InlineTimeEdit
              value={new Date(data.activeEntryStartedAt)}
              timeZone={settings.localTimeZone}
              label="Timer start"
              className={cn(onBanner, "text-primary-foreground/75")}
              onSave={(startedAt) => timeline.updateEntry("task", data.activeEntryId!, { startedAt })}
            >
              <span>since <ZonedTime date={new Date(data.activeEntryStartedAt)} settings={settings} /></span>
            </InlineTimeEdit>
            <span className="font-mono tabular-nums">{formatClock(taskTrackedMs(active, now))}</span>
          </div>
        )}
      </div>
    </>
  );
}
