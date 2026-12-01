"use client";

import { TaskComposer } from "@/components/tasks/TaskComposer";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Tooltip } from "@/components/ui/Tooltip";
import { CloseIcon, SunriseIcon } from "@/components/ui/icons";
import type { DashboardActions } from "@/hooks/useDashboard";
import { cn } from "@/lib/client/cn";
import { isOptimistic, optimisticRowClass } from "@/lib/client/optimistic";
import type { ProjectDTO, TaskDTO } from "@/types/api";

type Props = { tasks: TaskDTO[]; projects: ProjectDTO[]; actions: DashboardActions };

/** The To do list. Tasks stay here until you move them into today yourself. */
export function TomorrowList({ tasks, projects, actions }: Props) {
  return (
    <Card>
      <CardHeader
        title="To do"
        description="Stays here until you move a task into today."
        action={<Tooltip content={`${tasks.length} in To do`}><Badge variant="primary"><SunriseIcon /> {tasks.length}</Badge></Tooltip>}
      />
      <CardContent className="space-y-3">
        {tasks.length > 0 && (
          <ul className="-mx-2 space-y-0.5">
            {tasks.map((task) => {
              const project = projects.find((p) => p.id === task.projectId);
              return (
                <li key={task.id} aria-busy={isOptimistic(task.id) || undefined} className={cn("group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/60", isOptimistic(task.id) && optimisticRowClass)}>
                  <span className="size-2 shrink-0 rounded-full bg-chart-2" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {task.title}
                    {project && <span className="ml-1.5 text-xs text-muted-foreground">· {project.code}</span>}
                  </span>
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => actions.updateTask(task.id, { bucket: "today" })} tooltip="Move into today's task list now">
                    Today
                  </Button>
                  <IconButton label={`Delete ${task.title}`} tooltip="Delete this task" onClick={() => actions.deleteTask(task.id)} className="size-7 hover:bg-destructive/10 hover:text-destructive">
                    <CloseIcon />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        )}
        <TaskComposer projects={projects} bucket="tomorrow" placeholder="Add to To do…" onCreate={actions.createTask} />
      </CardContent>
    </Card>
  );
}
