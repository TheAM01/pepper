"use client";

import { useState } from "react";
import { AddSessionForm } from "@/components/timeline/AddSessionForm";
import { SessionRow } from "@/components/timeline/SessionRow";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { fieldClass } from "@/components/ui/fields";
import { Tooltip } from "@/components/ui/Tooltip";
import { CheckIcon, ChevronDownIcon, PauseIcon, PlayIcon, PlusIcon, SunriseIcon, TrashIcon } from "@/components/ui/icons";
import type { DashboardActions } from "@/hooks/useDashboard";
import type { TimelineActions } from "@/hooks/useTimeline";
import { cn } from "@/lib/client/cn";
import { isOptimistic, optimisticRowClass } from "@/lib/client/optimistic";
import { taskTrackedMs } from "@/lib/metrics";
import { formatClock } from "@/lib/time/duration";
import { formatTime } from "@/lib/time/zones";
import type { DayDTO, ProjectDTO, PunchEntryDTO, SettingsDTO, TaskDTO } from "@/types/api";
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
  /** Day whose sessions are shown (open day, else the last one). */
  day: DayDTO | null;
  sessions: PunchEntryDTO[];
  actions: DashboardActions;
  timeline: TimelineActions;
};

export function TaskCard(props: Props) {
  const { task, projects, running, canTrack, now, actions } = props;
  const [expanded, setExpanded] = useState(false);
  const done = task.status === "done";
  const project = projects.find((p) => p.id === task.projectId);
  const due = describeDue(task.dueAt, now, done);

  return (
    <li
      className={cn(
        "group/card rounded-xl border bg-card transition-all",
        isOptimistic(task.id) && optimisticRowClass,
        running ? "border-primary/50 shadow-elevated ring-3 ring-primary/10" : "border-border hover:border-primary/40 hover:shadow-card",
      )}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <Button
          size="icon"
          variant={running ? "default" : "outline"}
          aria-label={running ? "Pause" : "Start"}
          tooltip={
            running
              ? "Pause the timer on this task"
              : done
                ? "Reopen the task to track time"
                : canTrack
                  ? "Start the timer; any other running task is paused"
                  : "Start your day first"
          }
          disabled={!canTrack || done}
          onClick={() => (running ? actions.pauseTask() : actions.startTask(task.id))}
          className="rounded-full"
        >
          {running ? <PauseIcon /> : <PlayIcon />}
        </Button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={`${task.title}: ${expanded ? "collapse" : "expand"} details`}
          className="flex min-w-0 flex-1 flex-col items-start gap-1 text-left"
        >
          <span className={cn("w-full truncate text-sm font-medium transition-colors group-hover/card:text-primary", done && "text-muted-foreground line-through")}>
            {task.title}
          </span>
          {(task.type !== "task" || project || due || done) && (
            <span className="flex flex-wrap gap-1.5">
              {task.type !== "task" && <Badge variant="outline" className="capitalize">{task.type}</Badge>}
              {project && <Badge variant="primary">{project.code}</Badge>}
              {due && <Badge variant={due.overdue ? "destructive" : "warning"}>{due.label}</Badge>}
              {done && <Badge variant="success"><CheckIcon /> Done</Badge>}
            </span>
          )}
        </button>

        <Tooltip content="Total time tracked on this task (all days)">
          <span className={cn("font-mono text-sm tabular-nums", running ? "font-semibold text-primary" : "text-muted-foreground")}>
            {formatClock(taskTrackedMs(task, now))}
          </span>
        </Tooltip>
        <IconButton
          label={expanded ? "Collapse" : "Expand"}
          tooltip={expanded ? "Hide details" : "Notes, type, project, deadline and sessions"}
          onClick={() => setExpanded((v) => !v)}>
          <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
        </IconButton>
      </div>

      {expanded && <TaskDetails {...props} />}
    </li>
  );
}

function TaskDetails({ task, projects, settings, now, day, sessions, actions, timeline }: Props) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const done = task.status === "done";

  const saveTitle = () => {
    const next = title.trim();
    if (next && next !== task.title) actions.updateTask(task.id, { title: next });
    else setTitle(task.title);
  };

  const remove = () => {
    if (window.confirm(`Delete “${task.title}”? Its punchclock entries are kept.`)) return actions.deleteTask(task.id);
  };

  return (
    <div className="animate-fade-in space-y-5 border-t border-border px-4 py-4 sm:pl-16">
      <input
        aria-label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={saveTitle}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className={cn(fieldClass, "h-10 text-base font-medium")}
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

      <div className="space-y-1.5">
        <DeadlinePicker
          selectedMs={task.dueAt ? undefined : null}
          onPick={(ms) => actions.updateTask(task.id, { dueAt: ms ? new Date(Date.now() + ms) : null })}
        />
        {task.dueAt && (
          <p className="text-xs text-muted-foreground">
            Due at {formatTime(new Date(task.dueAt), settings.localTimeZone, settings.hourCycle)} ·{" "}
            {formatTime(new Date(task.dueAt), settings.workTimeZone, settings.hourCycle)}
            <button
              type="button"
              onClick={() => actions.updateTask(task.id, { dueAt: null })}
              aria-label="Clear deadline"
              className="ml-2 font-medium text-primary hover:underline"
            >
              Clear
            </button>
          </p>
        )}
      </div>

      {day && <TaskSessions task={task} day={day} settings={settings} now={now} sessions={sessions} timeline={timeline} />}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          size="sm"
          variant={done ? "outline" : "default"}
          onClick={() => actions.updateTask(task.id, { status: done ? "open" : "done" })}
          tooltip={done ? "Mark as not done so you can keep working on it" : "Complete the task; it stays in today's list until you end the day"}
        >
          <CheckIcon /> {done ? "Reopen" : "Mark done"}
        </Button>
        {!done && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => actions.updateTask(task.id, { bucket: "tomorrow" })}
            tooltip="Take it off today's list and keep it in To do"
          >
            <SunriseIcon /> Move to To do
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={remove} tooltip="Delete the task. Its punchclock entries are kept." className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive">
          <TrashIcon /> Delete
        </Button>
      </div>
    </div>
  );
}

/** This task's sessions on the shown day — editable, plus "add a missed session". */
function TaskSessions({ task, day, settings, now, sessions, timeline }: {
  task: TaskDTO;
  day: DayDTO;
  settings: SettingsDTO;
  now: Date | null;
  sessions: PunchEntryDTO[];
  timeline: TimelineActions;
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="micro-label">Sessions {day.endedAt ? "· last day" : "· today"}</span>
        {!adding && (
          <Button size="sm" variant="ghost" className="h-7 px-2 text-primary" onClick={() => setAdding(true)} tooltip="Record time you spent on this task but forgot to track">
            <PlusIcon /> Add session
          </Button>
        )}
      </div>
      {adding && (
        <AddSessionForm day={day} settings={settings} fixed={{ kind: "task", taskId: task.id }} onSubmit={timeline.createEntry} onCancel={() => setAdding(false)} />
      )}
      {sessions.length ? (
        <ul className="-mx-3 space-y-0.5">
          {sessions.map((entry) => (
            <SessionRow
              key={entry.id}
              entry={entry}
              settings={settings}
              now={now}
              onSave={(patch) => timeline.updateEntry("task", entry.id, patch)}
              onDelete={() => window.confirm("Delete this session?") && timeline.deleteEntry("task", entry.id)}
            />
          ))}
        </ul>
      ) : (
        !adding && <p className="text-sm text-muted-foreground">No sessions yet.</p>
      )}
    </div>
  );
}
