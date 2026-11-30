"use client";

import { Card, SectionHeader } from "@/components/ui/Card";
import { CloseIcon } from "@/components/ui/icons";
import { TaskComposer } from "@/components/tasks/TaskComposer";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { ProjectDTO, TaskDTO } from "@/types/api";

type Props = { tasks: TaskDTO[]; projects: ProjectDTO[]; actions: DashboardActions };

/** Todo for the next day. Moves into today's list when the next day starts. */
export function TomorrowList({ tasks, projects, actions }: Props) {
  return (
    <Card className="p-4">
      <SectionHeader title={`Tomorrow · ${tasks.length}`} />
      {tasks.length > 0 && (
        <ul className="mb-3 flex flex-col">
          {tasks.map((task) => {
            const project = projects.find((p) => p.id === task.projectId);
            return (
              <li key={task.id} className="group flex items-center gap-2 border-b border-line py-2 last:border-b-0">
                <span className="min-w-0 flex-1 truncate text-sm">
                  {project && <span className="mr-1.5 font-mono text-[11px] text-muted">{project.code}</span>}
                  {task.title}
                </span>
                <button
                  type="button"
                  onClick={() => actions.updateTask(task.id, { bucket: "today" })}
                  className="font-mono text-[11px] uppercase tracking-wide text-muted hover:text-fg"
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${task.title}`}
                  onClick={() => actions.deleteTask(task.id)}
                  className="text-faint hover:text-fg"
                >
                  <CloseIcon />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <TaskComposer projects={projects} bucket="tomorrow" placeholder="Add for tomorrow…" onCreate={actions.createTask} />
    </Card>
  );
}
