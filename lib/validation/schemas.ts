import { z } from "zod";
import { HOUR_CYCLES, PUNCH_KINDS, SCHEDULE_ZONES, TASK_BUCKETS, TASK_TYPES, THEMES } from "@/types/api";
import { isValidTimeZone } from "@/lib/time/zones";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const wallTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:mm");
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const timeZone = z.string().refine(isValidTimeZone, "Unknown IANA time zone");
const dayOfMonth = z.number().int().min(1).max(31);

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const settingsUpdateSchema = z
  .object({
    localTimeZone: timeZone,
    localLabel: z.string().max(12),
    workTimeZone: timeZone,
    workLabel: z.string().max(12),
    scheduleZone: z.enum(SCHEDULE_ZONES),
    dayStart: wallTime,
    dayEnd: wallTime,
    optimalWorkMinutes: z.number().int().min(0).max(24 * 60),
    optimalBreakMinutes: z.number().int().min(0).max(24 * 60),
    clockEntries: z.number().int().min(1).max(24),
    payday: dayOfMonth,
    paymentDay: dayOfMonth,
    hourCycle: z.enum(HOUR_CYCLES),
    theme: z.enum(THEMES),
    autoResumeAfterBreak: z.boolean(),
    startDayTask: z.string().trim().max(300),
  })
  .partial();

export const projectCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  code: z.string().trim().min(1).max(12),
});

export const projectUpdateSchema = projectCreateSchema.extend({ archived: z.boolean() }).partial();

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1).max(300),
  notes: z.string().max(10_000).optional(),
  type: z.enum(TASK_TYPES).optional(),
  projectId: objectId.nullable().optional(),
  bucket: z.enum(TASK_BUCKETS).optional(),
  dueAt: z.coerce.date().nullable().optional(),
});

export const taskUpdateSchema = taskCreateSchema
  .extend({ status: z.enum(["open", "done"]) })
  .partial();

export const noteUpdateSchema = z.object({ content: z.string().max(200_000) });

export const punchEntryUpdateSchema = z
  .object({
    label: z.string().trim().min(1).max(300),
    startedAt: z.coerce.date(),
    /** `null` only for a running session/break. */
    endedAt: z.coerce.date().nullable(),
  })
  .partial();

export const punchEntryCreateSchema = z.object({
  kind: z.enum(PUNCH_KINDS),
  /** Day (local date key) the session belongs to. */
  date: dateKey,
  taskId: objectId.optional(),
  startedAt: z.coerce.date(),
  endedAt: z.coerce.date(),
});

export const dayUpdateSchema = z
  .object({ startedAt: z.coerce.date(), endedAt: z.coerce.date() })
  .partial();

export const punchclockImportSchema = z.object({
  date: dateKey,
  text: z.string().min(1).max(100_000),
});

export const dateKeySchema = dateKey;
export const objectIdSchema = objectId;

export type SettingsUpdate = z.infer<typeof settingsUpdateSchema>;
export type TaskCreate = z.infer<typeof taskCreateSchema>;
export type TaskUpdate = z.infer<typeof taskUpdateSchema>;
export type ProjectCreate = z.infer<typeof projectCreateSchema>;
export type ProjectUpdate = z.infer<typeof projectUpdateSchema>;
export type PunchEntryUpdate = z.infer<typeof punchEntryUpdateSchema>;
export type PunchEntryCreate = z.infer<typeof punchEntryCreateSchema>;
export type DayUpdate = z.infer<typeof dayUpdateSchema>;
export const punchKindSchema = z.enum(PUNCH_KINDS);
