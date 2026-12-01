"use client";

import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { BreakIcon, TasksIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/states";
import { Tooltip } from "@/components/ui/Tooltip";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { TimelineActions } from "@/hooks/useTimeline";
import { formatDuration, MINUTE } from "@/lib/time/duration";
import type { DashboardDTO, DayDTO, PunchEntryDTO } from "@/types/api";
import { BreakRow } from "./BreakRow";
import { chronologicalItems } from "./order";
import { SegmentRow } from "./SegmentRow";
import { TaskCard } from "./TaskCard";
import { TaskComposer } from "./TaskComposer";

type Props = {
  data: DashboardDTO;
  now: Date | null;
  actions: DashboardActions;
  timeline: TimelineActions;
  /** A past day being looked at: no timers and no new tasks, sessions still editable. */
  viewDay?: DayDTO;
};

/** Tasks and breaks in the order they happened, then tasks not started yet. */
export function TaskList({ data, now, actions, timeline, viewDay }: Props) {
  const dayOpen = !viewDay && Boolean(data.openDay);
  const openCount = data.tasks.filter((t) => t.status === "open").length;
  const day = viewDay ?? data.openDay;
  const items = chronologicalItems(data.tasks, data.entries);

  return (
    <Card>
      <CardHeader
        title="Tasks"
        description={
          viewDay
            ? "In the order you worked on them that day."
            : dayOpen
              ? "In the order you worked on them. Press play to track time."
              : "Start your day to begin a fresh list."
        }
        action={
          <>
            <BreakSummary breaks={data.entries.filter((e) => e.kind === "break")} optimalMinutes={data.settings.optimalBreakMinutes} now={now} />
            <Badge variant="primary">{openCount} open</Badge>
          </>
        }
      />
      <CardContent className="space-y-2.5">
        {items.length ? (
          <ul className="space-y-2.5">
            {items.map((item) =>
              item.kind === "break" ? (
                <BreakRow key={`break-${item.entry.id}`} entry={item.entry} settings={data.settings} now={now} timeline={timeline} />
              ) : item.kind === "segment" ? (
                <SegmentRow
                  key={`segment-${item.key}`}
                  task={item.task}
                  label={item.label}
                  sessions={item.sessions}
                  settings={data.settings}
                  now={now}
                  canTrack={dayOpen}
                  actions={actions}
                  timeline={timeline}
                />
              ) : (
                <TaskCard
                  key={item.task.id}
                  task={item.task}
                  projects={data.projects}
                  settings={data.settings}
                  running={item.task.id === data.activeTaskId}
                  canTrack={dayOpen}
                  now={now}
                  day={day}
                  sessions={item.sessions}
                  actions={actions}
                  timeline={timeline}
                />
              ),
            )}
          </ul>
        ) : (
          <EmptyState
            icon={<TasksIcon />}
            title={viewDay ? "No tasks that day" : "No tasks yet"}
            description={viewDay ? undefined : "Add what you're working on below."}
            className="py-10"
          />
        )}
        {!viewDay && <TaskComposer projects={data.projects} onCreate={actions.createTask} />}
      </CardContent>
    </Card>
  );
}

function BreakSummary({ breaks, optimalMinutes, now }: { breaks: PunchEntryDTO[]; optimalMinutes: number; now: Date | null }) {
  const usedMs = breaks.reduce((sum, b) => {
    const end = b.endedAt ? new Date(b.endedAt).getTime() : (now?.getTime() ?? 0);
    return sum + Math.max(0, end - new Date(b.startedAt).getTime());
  }, 0);
  const optimalMs = optimalMinutes * MINUTE;
  const over = usedMs > optimalMs;

  return (
    <Tooltip content={`${breaks.length} ${breaks.length === 1 ? "break" : "breaks"}: ${formatDuration(usedMs)} of your ${formatDuration(optimalMs)} allowance`}>
      <Badge variant={over ? "warning" : "outline"}>
        <BreakIcon /> {over ? `${formatDuration(usedMs - optimalMs)} over` : `${formatDuration(optimalMs - usedMs)} left`}
      </Badge>
    </Tooltip>
  );
}
