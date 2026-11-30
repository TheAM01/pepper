import "server-only";
import { Types } from "mongoose";
import { Task, TimeEntry } from "@/lib/models";
import { notFound } from "@/lib/http/errors";
import type { TaskCreate, TaskUpdate } from "@/lib/validation/schemas";
import type { DayDTO, TaskDTO, TaskOptionDTO } from "@/types/api";
import { closeOpenEntry, getActiveEntry } from "./active-timers";
import { toTaskDTO, type TaskTracking } from "./mappers";

/** Closed tracked time per task, plus which task is currently running. */
async function trackingFor(taskIds: Types.ObjectId[]): Promise<Map<string, TaskTracking>> {
  const [rows, active] = await Promise.all([
    TimeEntry.aggregate<{ _id: Types.ObjectId; ms: number }>([
      { $match: { taskId: { $in: taskIds }, endedAt: { $ne: null } } },
      { $group: { _id: "$taskId", ms: { $sum: { $subtract: ["$endedAt", "$startedAt"] } } } },
    ]),
    getActiveEntry(),
  ]);

  const map = new Map<string, TaskTracking>(
    rows.map((r) => [r._id.toString(), { trackedMs: r.ms, runningSince: null }]),
  );
  const activeId = active?.taskId?.toString();
  if (active && activeId) {
    map.set(activeId, { trackedMs: map.get(activeId)?.trackedMs ?? 0, runningSince: active.startedAt });
  }
  return map;
}

async function withTracking(docs: Parameters<typeof toTaskDTO>[0][]): Promise<TaskDTO[]> {
  const tracking = await trackingFor(docs.map((d) => d._id));
  return docs.map((doc) => toTaskDTO(doc, tracking.get(doc._id.toString())));
}

async function getTaskDTO(id: string | Types.ObjectId): Promise<TaskDTO> {
  const doc = await Task.findById(id).lean();
  if (!doc) throw notFound("Task");
  const [dto] = await withTracking([doc]);
  return dto;
}

/**
 * Today's list: every open task, plus tasks completed since `referenceDay`
 * started (so finished work stays visible until the next day begins).
 */
export async function listTodayTasks(referenceDay: DayDTO | null): Promise<TaskDTO[]> {
  const completedFilter = referenceDay
    ? [{ status: "done" as const, completedAt: { $gte: new Date(referenceDay.startedAt) } }]
    : [];
  const docs = await Task.find({
    bucket: "today",
    $or: [{ status: "open" as const }, ...completedFilter],
  })
    .sort({ createdAt: 1 })
    .lean();
  return withTracking(docs);
}

export async function listTomorrowTasks(): Promise<TaskDTO[]> {
  const docs = await Task.find({ bucket: "tomorrow", status: "open" }).sort({ createdAt: 1 }).lean();
  return withTracking(docs);
}

const PICKER_LOOKBACK_DAYS = 30;

/** Lightweight list for "add a session" pickers: open tasks + recently completed ones. */
export async function listPickableTasks(): Promise<TaskOptionDTO[]> {
  const since = new Date(Date.now() - PICKER_LOOKBACK_DAYS * 24 * 3_600_000);
  const docs = await Task.find({ $or: [{ status: "open" as const }, { completedAt: { $gte: since } }] })
    .sort({ status: -1, updatedAt: -1 })
    .select({ title: 1, status: 1 })
    .lean();
  return docs.map((d) => ({ id: d._id.toString(), title: d.title, status: d.status as TaskOptionDTO["status"] }));
}

export async function createTask(input: TaskCreate): Promise<TaskDTO> {
  const doc = await Task.create({
    title: input.title,
    notes: input.notes ?? "",
    type: input.type ?? "task",
    projectId: input.projectId ?? null,
    bucket: input.bucket ?? "today",
    dueAt: input.dueAt ?? null,
  });
  return getTaskDTO(doc._id);
}

export async function updateTask(id: string, patch: TaskUpdate): Promise<TaskDTO> {
  const task = await Task.findById(id);
  if (!task) throw notFound("Task");

  if (patch.status && patch.status !== task.status) {
    task.completedAt = patch.status === "done" ? new Date() : null;
    if (patch.status === "done") await stopIfRunning(task._id);
  }
  if (patch.bucket === "tomorrow") await stopIfRunning(task._id);

  task.set(patch);
  // Editing an imported task adopts it: it's no longer pruned with its import.
  task.origin = "manual";
  await task.save();
  return getTaskDTO(task._id);
}

/** Deletes a task. Its punchclock entries are kept, labelled with the task's title. */
export async function deleteTask(id: string): Promise<void> {
  const task = await Task.findById(id);
  if (!task) throw notFound("Task");
  await stopIfRunning(task._id);
  await TimeEntry.updateMany({ taskId: task._id, label: null }, { $set: { label: task.title } });
  await TimeEntry.updateMany({ taskId: task._id }, { $set: { taskId: null } });
  await task.deleteOne();
}

async function stopIfRunning(taskId: Types.ObjectId) {
  const active = await getActiveEntry();
  if (active?.taskId?.equals(taskId)) await closeOpenEntry();
}

/**
 * Deletes import-created tasks that no punchclock entry references any more,
 * so deleting or re-importing a day doesn't leave stale "done" tasks behind.
 */
export async function pruneImportedOrphans(): Promise<void> {
  const candidates = await Task.find({ origin: "import" }).select({ _id: 1 }).lean();
  if (!candidates.length) return;
  const referenced = new Set(
    (await TimeEntry.distinct("taskId", { taskId: { $in: candidates.map((t) => t._id) } })).map(String),
  );
  const orphans = candidates.filter((t) => !referenced.has(t._id.toString())).map((t) => t._id);
  if (!orphans.length) return;
  await closeOpenEntryFor(orphans);
  await Task.deleteMany({ _id: { $in: orphans } });
}

async function closeOpenEntryFor(taskIds: Types.ObjectId[]) {
  const active = await getActiveEntry();
  if (active?.taskId && taskIds.some((id) => id.equals(active.taskId!))) await closeOpenEntry();
}

/** Most recent task with exactly this title, used to link imported punchclock lines. */
export async function findTaskByTitle(title: string) {
  return Task.findOne({ title }).sort({ createdAt: -1 }).lean();
}
