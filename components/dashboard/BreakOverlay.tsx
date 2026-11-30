"use client";

import { useEffect, useState } from "react";
import { formatClock, formatDuration } from "@/lib/time/duration";
import { computeDayMetrics } from "@/lib/metrics";
import type { DashboardDTO } from "@/types/api";

type Props = { data: DashboardDTO; now: Date | null; onBack: () => Promise<boolean> };

/** Full-screen, inverted break timer. Only "Back" dismisses it. */
export function BreakOverlay({ data, now, onBack }: Props) {
  const [pending, setPending] = useState(false);
  const breakItem = data.activeBreak!;
  const elapsed = now ? now.getTime() - new Date(breakItem.startedAt).getTime() : 0;
  const metrics = now ? computeDayMetrics(data, now) : null;
  const resumeTask = data.settings.autoResumeAfterBreak
    ? data.tasks.find((t) => t.id === breakItem.resumeTaskId)
    : undefined;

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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-10 bg-fg px-4 text-bg"
    >
      <span className="font-mono text-xs uppercase tracking-[0.3em] opacity-60">On break</span>
      <div className="font-mono text-[22vw] font-bold leading-none tracking-tighter tabular sm:text-[14vw]">
        {formatClock(elapsed)}
      </div>

      {metrics && (
        <p className="text-center font-mono text-sm opacity-70">
          Breaks today {formatDuration(metrics.breakMs)} of {formatDuration(metrics.optimalBreakMs)}
          {" · "}
          {metrics.breakMs > metrics.optimalBreakMs
            ? `${formatDuration(metrics.breakMs - metrics.optimalBreakMs)} over`
            : `${formatDuration(metrics.breakRemainingMs)} left`}
        </p>
      )}

      <button
        type="button"
        onClick={back}
        disabled={pending}
        autoFocus
        className="h-14 min-w-48 border border-bg px-10 text-lg font-medium transition-colors hover:bg-bg hover:text-fg disabled:opacity-50"
      >
        Back
      </button>
      {resumeTask && <p className="text-sm opacity-60">Resumes “{resumeTask.title}”</p>}
    </div>
  );
}
