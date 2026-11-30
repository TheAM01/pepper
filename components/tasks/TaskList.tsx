"use client";

import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { TasksIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/states";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { TimelineActions } from "@/hooks/useTimeline";
import type { DashboardDTO } from "@/types/api";
import { BreakCard } from "./BreakCard";
import { TaskCard } from "./TaskCard";
import { TaskComposer } from "./TaskComposer";

type Props = { data: DashboardDTO; now: Date | null; actions: DashboardActions; timeline: TimelineActions };

export function TaskList({ data, now, actions, timeline }: Props) {
  const dayOpen = Boolean(data.openDay);
  const openCount = data.tasks.filter((t) => t.status === "open").length;
  const day = data.openDay ?? data.lastDay;

  return (
    <Card>
      <CardHeader
        title="Tasks"
        description={dayOpen ? "Press play to track time. Expand a task to edit its sessions." : "Start your day to track time."}
        action={<Badge variant="primary">{openCount} open</Badge>}
      />
      <CardContent className="space-y-2.5">
        {data.tasks.length ? (
          <ul className="space-y-2.5">
            {data.tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                projects={data.projects}
                settings={data.settings}
                running={task.id === data.activeTaskId}
                canTrack={dayOpen}
                now={now}
                day={day}
                sessions={data.entries.filter((e) => e.kind === "task" && e.taskId === task.id)}
                actions={actions}
                timeline={timeline}
              />
            ))}
          </ul>
        ) : (
          <EmptyState icon={<TasksIcon />} title="No tasks yet" description="Add what you're working on below." className="py-10" />
        )}
        {day && (
          <ul>
            <BreakCard
              day={day}
              breaks={data.entries.filter((e) => e.kind === "break")}
              settings={data.settings}
              now={now}
              canStart={dayOpen && !data.activeBreak}
              onStartBreak={actions.startBreak}
              timeline={timeline}
            />
          </ul>
        )}
        <TaskComposer projects={data.projects} onCreate={actions.createTask} />
      </CardContent>
    </Card>
  );
}
