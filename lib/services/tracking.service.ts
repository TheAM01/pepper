import "server-only";
import { Types } from "mongoose";
import { Break, Task, TimeEntry } from "@/lib/models";
import { notFound } from "@/lib/http/errors";
import type { BreakDTO } from "@/types/api";
import { closeOpenBreak, closeOpenEntry, getActiveBreak, getActiveEntry } from "./active-timers";
import { toBreakDTO } from "./mappers";
import { requireOpenDay } from "./day.service";
import { getSettings } from "./settings.service";

/**
 * Timer orchestration. Invariant: at most one open TimeEntry and at most one
 * open Break exist at any time, and never both — so punchclock lines never
 * overlap.
 */

/** Starts (or keeps) the timer on a task, stopping anything else that runs. */
export async function startTask(taskId: string): Promise<void> {
  const day = await requireOpenDay();
  const task = await Task.findById(taskId);
  if (!task) throw notFound("Task");

  const active = await getActiveEntry();
  if (active?.taskId?.toString() === taskId) return;

  const now = new Date();
  await closeOpenBreak(now);
  await closeOpenEntry(now);
  await TimeEntry.create({ dayId: day.id, taskId: task._id, startedAt: now });

  // Working on a task puts it on today's list and reopens it.
  task.bucket = "today";
  task.dayId = new Types.ObjectId(day.id);
  task.status = "open";
  task.completedAt = null;
  await task.save();
}

export async function pauseTask(): Promise<void> {
  await closeOpenEntry();
}

/** Starts a break, remembering the running task so "Back" can resume it. */
export async function startBreak(): Promise<BreakDTO> {
  const day = await requireOpenDay();
  const existing = await getActiveBreak();
  if (existing) return existing;

  const now = new Date();
  const entry = await closeOpenEntry(now);
  const doc = await Break.create({
    dayId: day.id,
    startedAt: now,
    resumeTaskId: entry?.taskId ?? null,
  });
  return toBreakDTO(doc.toObject());
}

/** Ends the running break and, if enabled, resumes the task that was paused. */
export async function endBreak(): Promise<void> {
  const ended = await closeOpenBreak();
  if (!ended?.resumeTaskId) return;

  const settings = await getSettings();
  if (!settings.autoResumeAfterBreak) return;

  const task = await Task.findById(ended.resumeTaskId).lean();
  if (task && task.status === "open") await startTask(task._id.toString());
}
