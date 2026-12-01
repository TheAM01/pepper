import "server-only";
import type { Types } from "mongoose";
import type { BreakDoc } from "@/lib/models/Break";
import type { DayDoc } from "@/lib/models/Day";
import type { ProjectDoc } from "@/lib/models/Project";
import type { SettingsDoc } from "@/lib/models/Settings";
import type { TaskDoc } from "@/lib/models/Task";
import type {
  BreakDTO,
  DayDTO,
  HourCycle,
  ProjectDTO,
  ScheduleZone,
  SettingsDTO,
  TaskBucket,
  TaskDTO,
  TaskStatus,
  TaskType,
  Theme,
} from "@/types/api";

/** Converts lean Mongoose documents into wire DTOs. */

type WithId<T> = T & { _id: Types.ObjectId };

const iso = (date: Date | null | undefined) => (date ? date.toISOString() : null);
const idOrNull = (id: Types.ObjectId | null | undefined) => (id ? id.toString() : null);

export function toSettingsDTO(doc: SettingsDoc): SettingsDTO {
  return {
    localTimeZone: doc.localTimeZone,
    localLabel: doc.localLabel,
    workTimeZone: doc.workTimeZone,
    workLabel: doc.workLabel,
    scheduleZone: doc.scheduleZone as ScheduleZone,
    dayStart: doc.dayStart,
    dayEnd: doc.dayEnd,
    optimalWorkMinutes: doc.optimalWorkMinutes,
    optimalBreakMinutes: doc.optimalBreakMinutes,
    clockEntries: doc.clockEntries,
    payday: doc.payday,
    paymentDay: doc.paymentDay,
    hourCycle: doc.hourCycle as HourCycle,
    theme: doc.theme as Theme,
    autoResumeAfterBreak: doc.autoResumeAfterBreak,
    startDayTask: doc.startDayTask ?? "",
  };
}

export function toProjectDTO(doc: WithId<ProjectDoc>): ProjectDTO {
  return { id: doc._id.toString(), name: doc.name, code: doc.code, archived: doc.archived };
}

export type TaskTracking = { trackedMs: number; runningSince: Date | null };

export function toTaskDTO(doc: WithId<TaskDoc>, tracking?: TaskTracking): TaskDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    notes: doc.notes,
    type: doc.type as TaskType,
    projectId: idOrNull(doc.projectId),
    bucket: doc.bucket as TaskBucket,
    status: doc.status as TaskStatus,
    dueAt: iso(doc.dueAt),
    completedAt: iso(doc.completedAt),
    createdAt: iso(doc.createdAt)!,
    trackedMs: tracking?.trackedMs ?? 0,
    runningSince: iso(tracking?.runningSince),
  };
}

export function toDayDTO(doc: WithId<DayDoc>): DayDTO {
  return {
    id: doc._id.toString(),
    date: doc.date,
    startedAt: iso(doc.startedAt)!,
    endedAt: iso(doc.endedAt),
  };
}

export function toBreakDTO(doc: WithId<BreakDoc>): BreakDTO {
  return {
    id: doc._id.toString(),
    dayId: doc.dayId.toString(),
    startedAt: iso(doc.startedAt)!,
    endedAt: iso(doc.endedAt),
    resumeTaskId: idOrNull(doc.resumeTaskId),
  };
}
