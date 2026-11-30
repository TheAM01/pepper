"use client";

import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/Card";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { DashboardDTO } from "@/types/api";
import { TaskCard } from "./TaskCard";
import { TaskComposer } from "./TaskComposer";

type Props = { data: DashboardDTO; now: Date | null; actions: DashboardActions };

export function TaskList({ data, now, actions }: Props) {
  const dayOpen = Boolean(data.openDay);
  const openCount = data.tasks.filter((t) => t.status === "open").length;

  return (
    <section>
      <SectionHeader title={`Tasks · ${openCount} open`}>
        {!dayOpen && <span className="text-xs text-muted">Start your day to track time</span>}
      </SectionHeader>

      <ul className="flex flex-col gap-2">
        {data.tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            projects={data.projects}
            settings={data.settings}
            running={task.id === data.activeTaskId}
            canTrack={dayOpen}
            now={now}
            actions={actions}
          />
        ))}
      </ul>

      <div className="mt-2">
        <TaskComposer projects={data.projects} onCreate={actions.createTask} />
      </div>

      {data.tasks.length > 0 && dayOpen && (
        <Button variant="outline" size="lg" className="mt-4 w-full" onClick={actions.startBreak}>
          Take a break
        </Button>
      )}
    </section>
  );
}
