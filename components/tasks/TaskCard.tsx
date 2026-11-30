"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { ChevronIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import type { DashboardActions } from "@/hooks/useDashboard";
import { cn } from "@/lib/client/cn";
import { taskTrackedMs } from "@/lib/metrics";
import { formatClock } from "@/lib/time/duration";
import { formatTime } from "@/lib/time/zones";
import type { ProjectDTO, SettingsDTO, TaskDTO } from "@/types/api";
import { DeadlinePicker } from "./DeadlinePicker";
import { describeDue } from "./due";
import { TaskFields } from "./TaskFields";

type Props = {
  task: TaskDTO;
  projects: ProjectDTO[];
  settings: SettingsDTO;
  running: boolean;
  canTrack: boolean;
  now: Date | null;
  actions: DashboardActions;
};

export function TaskCard({ task, projects, settings, running, canTrack, now, actions }: Props) {
  const [expanded, setExpanded] = useState(false);
  const done = task.status === "done";
  const project = projects.find((p) => p.id === task.projectId);
  const due = describeDue(task.dueAt, now, done);

  return (
    <li
      className={cn(
        "border border-line bg-surface transition-colors",
        running && "border-line-strong shadow-[inset_3px_0_0_0_var(--fg)]",
      )}
    >
      <div className="flex items-center gap-3 px-3 py-2.5">
        <IconButton
          label={running ? "Pause" : "Start"}
          active={running}
          disabled={!canTrack || done}
          onClick={() => (running ? actions.pauseTask() : actions.startTask(task.id))}
        >
          {running ? <PauseIcon /> : <PlayIcon />}
        </IconButton>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 flex-col items-start text-left"
        >
          <span className={cn("w-full truncate text-sm", done && "text-muted line-through")}>{task.title}</span>
          <span className="flex flex-wrap gap-x-2 font-mono text-[11px] uppercase tracking-wide text-muted">
            {task.type !== "task" && <span>{task.type}</span>}
            {project && <span>{project.code}</span>}
            {due && <span className={cn(due.overdue && "bg-fg px-1 text-bg")}>{due.label}</span>}
            {done && <span>done</span>}
          </span>
        </button>

        <span className={cn("font-mono text-sm tabular", !running && "text-muted")}>
          {formatClock(taskTrackedMs(task, now))}
        </span>
        <IconButton label={expanded ? "Collapse" : "Expand"} onClick={() => setExpanded((v) => !v)} className="border-transparent">
          <ChevronIcon open={expanded} />
        </IconButton>
      </div>

      {expanded && <TaskDetails task={task} projects={projects} settings={settings} actions={actions} />}
    </li>
  );
}

function TaskDetails({ task, projects, settings, actions }: Omit<Props, "running" | "canTrack" | "now">) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const done = task.status === "done";

  const saveTitle = () => {
    const next = title.trim();
    if (next && next !== task.title) actions.updateTask(task.id, { title: next });
    else setTitle(task.title);
  };

  const remove = () => {
    if (window.confirm(`Delete “${task.title}”? Its punchclock entries are kept.`)) actions.deleteTask(task.id);
  };

  return (
    <div className="flex flex-col gap-4 border-t border-line bg-sunken/40 px-3 py-4 sm:pl-14">
      <input
        aria-label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={saveTitle}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="field w-full border-b border-line bg-transparent px-2 py-1.5 text-base"
      />

      <TaskFields
        type={task.type}
        projectId={task.projectId}
        notes={notes}
        projects={projects}
        onTypeChange={(type) => actions.updateTask(task.id, { type })}
        onProjectChange={(projectId) => actions.updateTask(task.id, { projectId })}
        onNotesChange={setNotes}
        onNotesBlur={() => notes !== task.notes && actions.updateTask(task.id, { notes })}
      />

      <div className="flex flex-col gap-1.5">
        <DeadlinePicker
          selectedMs={task.dueAt ? undefined : null}
          onPick={(ms) => actions.updateTask(task.id, { dueAt: ms ? new Date(Date.now() + ms) : null })}
        />
        {task.dueAt && (
          <span className="text-xs text-muted">
            Due at {formatTime(new Date(task.dueAt), settings.localTimeZone, settings.hourCycle)} ·{" "}
            {formatTime(new Date(task.dueAt), settings.workTimeZone, settings.hourCycle)}
            <button type="button" onClick={() => actions.updateTask(task.id, { dueAt: null })} className="ml-2 underline">
              clear
            </button>
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={done ? "outline" : "solid"} onClick={() => actions.updateTask(task.id, { status: done ? "open" : "done" })}>
          {done ? "Reopen" : "Mark done"}
        </Button>
        {!done && (
          <Button size="sm" onClick={() => actions.updateTask(task.id, { bucket: "tomorrow" })}>
            Move to tomorrow
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={remove} className="ml-auto">
          Delete
        </Button>
      </div>
    </div>
  );
}
