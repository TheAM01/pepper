"use client";

import { useEffect, useState } from "react";
import { InlineTimeEdit } from "@/components/timeline/InlineTimeEdit";
import { Button } from "@/components/ui/Button";
import { ArrowRightIcon, BreakIcon } from "@/components/ui/icons";
import type { TimelineActions } from "@/hooks/useTimeline";
import { computeDayMetrics } from "@/lib/metrics";
import { formatClock, formatDuration } from "@/lib/time/duration";
import type { DashboardDTO } from "@/types/api";
import { ZonedTime } from "./ZonedTime";

type Props = { data: DashboardDTO; now: Date | null; timeline: TimelineActions; onBack: () => Promise<boolean> };

/** Full-screen break timer on the brand ink panel. Only "Back" dismisses it. */
export function BreakOverlay({ data, now, timeline, onBack }: Props) {
  const [pending, setPending] = useState(false);
  const breakItem = data.activeBreak!;
  const started = new Date(breakItem.startedAt);
  const elapsed = now ? now.getTime() - started.getTime() : 0;
  const metrics = now ? computeDayMetrics(data, now) : null;
  const resumeTask = data.settings.autoResumeAfterBreak ? data.tasks.find((t) => t.id === breakItem.resumeTaskId) : undefined;
  const over = metrics ? metrics.breakMs - metrics.optimalBreakMs : 0;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const back = async () => {
    setPending(true);
    if (!(await onBack())) setPending(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="On break"
      className="fixed inset-0 z-[55] flex animate-fade-in flex-col items-center justify-center gap-8 bg-sidebar px-4 text-sidebar-accent-foreground"
    >
      <span className="flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-xs font-semibold uppercase tracking-wider text-highlight-foreground">
        <BreakIcon className="size-3.5" /> On break
      </span>

      <div className="font-heading text-[22vw] font-semibold leading-none tracking-tighter tabular-nums text-highlight sm:text-[13vw]">
        {formatClock(elapsed)}
      </div>

      <div className="flex flex-col items-center gap-2 text-sm text-sidebar-foreground">
        <InlineTimeEdit
          value={started}
          timeZone={data.settings.localTimeZone}
          label="Break start"
          className="[&_button]:text-sidebar-foreground [&_button:hover]:bg-sidebar-accent"
          onSave={(startedAt) => timeline.updateEntry("break", breakItem.id, { startedAt })}
        >
          <span>Started <ZonedTime date={started} settings={data.settings} /></span>
        </InlineTimeEdit>
        {metrics && (
          <p className="font-mono text-xs tabular-nums">
            Breaks today {formatDuration(metrics.breakMs)} of {formatDuration(metrics.optimalBreakMs)} ·{" "}
            {over > 0 ? `${formatDuration(over)} over` : `${formatDuration(metrics.breakRemainingMs)} left`}
          </p>
        )}
      </div>

      <Button
        variant="highlight"
        size="lg"
        onClick={back}
        disabled={pending}
        autoFocus
        className="h-12 min-w-48 text-base"
        tooltip={resumeTask ? `End the break and resume “${resumeTask.title}”` : "End the break"}
      >
        Back to work <ArrowRightIcon />
      </Button>
      {resumeTask && <p className="text-sm text-sidebar-foreground/70">Resumes “{resumeTask.title}”</p>}
      {timeline.error && <p className="text-sm text-destructive">{timeline.error}</p>}
    </div>
  );
}
