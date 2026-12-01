import { dateKeyIn } from "@/lib/time/zones";
import type { TaskCreate, TaskUpdate } from "@/lib/validation/schemas";
import type { DashboardDTO, PunchEntryDTO, TaskDTO } from "@/types/api";

/**
 * Pure "what the server will most likely return" transforms of the dashboard
 * payload, applied instantly while the real request runs. The server's answer
 * replaces them as soon as it arrives (and rolls them back on error), so they
 * only need to be right in the common case.
 */

type Dashboard = DashboardDTO;

/** Placeholder ids for things the server hasn't created yet. */
export const tempId = (prefix: string) => `optimistic-${prefix}-${Math.random().toString(36).slice(2, 10)}`;

/** True for rows shown optimistically that the server hasn't confirmed yet. */
export const isOptimistic = (id: string) => id.startsWith("optimistic-");

/** Classes for an unconfirmed row: dimmed and not clickable until it's saved. */
export const optimisticRowClass = "pointer-events-none opacity-60 animate-pulse";

const iso = (date: Date) => date.toISOString();
const elapsed = (from: string, to: Date) => Math.max(0, to.getTime() - new Date(from).getTime());

function mapTask(d: Dashboard, id: string, fn: (task: TaskDTO) => TaskDTO): Dashboard {
  return { ...d, tasks: d.tasks.map((t) => (t.id === id ? fn(t) : t)), tomorrow: d.tomorrow.map((t) => (t.id === id ? fn(t) : t)) };
}

function findTask(d: Dashboard, id: string) {
  return d.tasks.find((t) => t.id === id) ?? d.tomorrow.find((t) => t.id === id);
}

/** Closes the running task entry and/or break at `now`, folding their time into the totals. */
function stopTimers(d: Dashboard, now: Date): Dashboard {
  let next = d;
  if (d.activeTaskId && d.activeEntryStartedAt) {
    const ms = elapsed(d.activeEntryStartedAt, now);
    next = mapTask(next, d.activeTaskId, (t) => ({ ...t, trackedMs: t.trackedMs + ms, runningSince: null }));
    next = { ...next, totals: { ...next.totals, workMs: next.totals.workMs + ms } };
  }
  if (d.activeBreak) {
    const ms = elapsed(d.activeBreak.startedAt, now);
    next = { ...next, totals: { ...next.totals, breakMs: next.totals.breakMs + ms } };
  }
  return {
    ...next,
    activeTaskId: null,
    activeEntryId: null,
    activeEntryStartedAt: null,
    activeBreak: null,
    entries: next.entries.map((e) => (e.endedAt === null ? { ...e, endedAt: iso(now) } : e)),
  };
}

/** Moves a task between today's list and To do, keeping its position sensible. */
function placeTask(d: Dashboard, task: TaskDTO): Dashboard {
  const tasks = d.tasks.filter((t) => t.id !== task.id);
  const tomorrow = d.tomorrow.filter((t) => t.id !== task.id);
  if (task.bucket === "today") tasks.push(task);
  else if (task.status === "open") tomorrow.push(task);
  return { ...d, tasks, tomorrow };
}

export const optimistic = {
  startDay(d: Dashboard, now = new Date()): Dashboard {
    if (d.openDay) return d;
    const date = dateKeyIn(now, d.settings.localTimeZone);
    const started: Dashboard = {
      ...d,
      openDay: { id: tempId("day"), date, startedAt: iso(now), endedAt: null },
      tasks: [],
      entries: [],
      totals: { workMs: 0, breakMs: 0 },
    };
    // A new day starts the start-of-day task (e.g. the scrum) right away.
    const title = d.settings.startDayTask.trim();
    if (!title || d.lastDay?.date === date) return started;
    const withTask = optimistic.createTask(started, { title }, now);
    return optimistic.startTask(withTask, withTask.tasks.at(-1)!.id, now);
  },

  endDay(d: Dashboard, now = new Date()): Dashboard {
    if (!d.openDay) return d;
    const stopped = stopTimers(d, now);
    return {
      ...stopped,
      lastDay: { ...stopped.openDay!, endedAt: iso(now), ...stopped.totals },
      openDay: null,
      tasks: [],
      entries: [],
      totals: { workMs: 0, breakMs: 0 },
    };
  },

  createTask(d: Dashboard, input: TaskCreate, now = new Date()): Dashboard {
    const task: TaskDTO = {
      id: tempId("task"),
      title: input.title,
      notes: input.notes ?? "",
      type: input.type ?? "task",
      projectId: input.projectId ?? null,
      bucket: input.bucket ?? "today",
      status: "open",
      dueAt: input.dueAt ? iso(new Date(input.dueAt)) : null,
      completedAt: null,
      createdAt: iso(now),
      trackedMs: 0,
      runningSince: null,
    };
    return placeTask(d, task);
  },

  updateTask(d: Dashboard, id: string, patch: TaskUpdate, now = new Date()): Dashboard {
    const task = findTask(d, id);
    if (!task) return d;
    const stopsTimer = d.activeTaskId === id && (patch.status === "done" || patch.bucket === "tomorrow");
    const base = stopsTimer ? stopTimers(d, now) : d;
    const current = findTask(base, id)!;
    const updated: TaskDTO = {
      ...current,
      ...(patch.title !== undefined && { title: patch.title }),
      ...(patch.notes !== undefined && { notes: patch.notes ?? "" }),
      ...(patch.type !== undefined && { type: patch.type }),
      ...(patch.projectId !== undefined && { projectId: patch.projectId ?? null }),
      ...(patch.bucket !== undefined && { bucket: patch.bucket }),
      ...(patch.dueAt !== undefined && { dueAt: patch.dueAt ? iso(new Date(patch.dueAt)) : null }),
      ...(patch.status !== undefined && {
        status: patch.status,
        completedAt: patch.status === "done" ? iso(now) : null,
      }),
    };
    if (patch.bucket === undefined) return mapTask(base, id, () => updated);
    return placeTask(base, updated);
  },

  deleteTask(d: Dashboard, id: string, now = new Date()): Dashboard {
    const base = d.activeTaskId === id ? stopTimers(d, now) : d;
    return { ...base, tasks: base.tasks.filter((t) => t.id !== id), tomorrow: base.tomorrow.filter((t) => t.id !== id) };
  },

  startTask(d: Dashboard, id: string, now = new Date()): Dashboard {
    if (!d.openDay || d.activeTaskId === id) return d;
    const task = findTask(d, id);
    if (!task) return d;
    const stopped = stopTimers(d, now);
    const entry: PunchEntryDTO = { id: tempId("entry"), kind: "task", taskId: id, label: task.title, startedAt: iso(now), endedAt: null };
    const running: TaskDTO = { ...findTask(stopped, id)!, bucket: "today", status: "open", completedAt: null, runningSince: iso(now) };
    return {
      ...placeTask(stopped, running),
      activeTaskId: id,
      activeEntryId: entry.id,
      activeEntryStartedAt: entry.startedAt,
      entries: [...stopped.entries, entry],
    };
  },

  pauseTask(d: Dashboard, now = new Date()): Dashboard {
    if (!d.activeTaskId) return d;
    const breakKept = d.activeBreak;
    const stopped = stopTimers({ ...d, activeBreak: null }, now);
    return { ...stopped, activeBreak: breakKept };
  },

  startBreak(d: Dashboard, now = new Date()): Dashboard {
    if (!d.openDay || d.activeBreak) return d;
    const resumeTaskId = d.activeTaskId;
    const stopped = stopTimers(d, now);
    const id = tempId("break");
    return {
      ...stopped,
      activeBreak: { id, dayId: d.openDay.id, startedAt: iso(now), endedAt: null, resumeTaskId },
      entries: [...stopped.entries, { id, kind: "break", taskId: null, label: "Break", startedAt: iso(now), endedAt: null }],
    };
  },

  endBreak(d: Dashboard, now = new Date()): Dashboard {
    if (!d.activeBreak) return d;
    const resume = d.settings.autoResumeAfterBreak ? d.activeBreak.resumeTaskId : null;
    const stopped = stopTimers(d, now);
    return resume ? optimistic.startTask(stopped, resume, now) : stopped;
  },

  // ---- Punchclock corrections (server-side overlap trimming is not mirrored) ----

  updateEntry(entries: PunchEntryDTO[], id: string, patch: { label?: string; startedAt?: Date; endedAt?: Date | null }) {
    return entries
      .map((e) =>
        e.id === id
          ? {
              ...e,
              ...(patch.label !== undefined && { label: patch.label }),
              ...(patch.startedAt && { startedAt: iso(patch.startedAt) }),
              ...(patch.endedAt !== undefined && { endedAt: patch.endedAt && iso(patch.endedAt) }),
            }
          : e,
      )
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  },

  createEntry(entries: PunchEntryDTO[], input: { kind: PunchEntryDTO["kind"]; taskId?: string; label?: string; startedAt: Date; endedAt: Date }) {
    const entry: PunchEntryDTO = {
      id: tempId("entry"),
      kind: input.kind,
      taskId: input.taskId ?? null,
      label: input.label ?? (input.kind === "break" ? "Break" : ""),
      startedAt: iso(input.startedAt),
      endedAt: iso(input.endedAt),
    };
    return [...entries, entry].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  },

  deleteEntry(entries: PunchEntryDTO[], id: string) {
    return entries.filter((e) => e.id !== id);
  },
};
