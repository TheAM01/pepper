/**
 * Data-transfer types shared by API routes and client components.
 * Dates are ISO strings on the wire.
 */

export type ISODate = string;

export const TASK_TYPES = ["task", "meeting", "other"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_BUCKETS = ["today", "tomorrow"] as const;
export type TaskBucket = (typeof TASK_BUCKETS)[number];

export const TASK_STATUSES = ["open", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const HOUR_CYCLES = ["24", "12"] as const;
export type HourCycle = (typeof HOUR_CYCLES)[number];

export const SCHEDULE_ZONES = ["local", "work"] as const;
export type ScheduleZone = (typeof SCHEDULE_ZONES)[number];

export type SettingsDTO = {
  localTimeZone: string;
  localLabel: string;
  workTimeZone: string;
  workLabel: string;
  /** Which zone `dayStart` / `dayEnd` are expressed in. */
  scheduleZone: ScheduleZone;
  dayStart: string; // "HH:mm"
  dayEnd: string; // "HH:mm"
  optimalWorkMinutes: number;
  optimalBreakMinutes: number;
  clockEntries: number;
  payday: number; // day of month
  paymentDay: number; // day of month payment is received
  hourCycle: HourCycle;
  theme: Theme;
  autoResumeAfterBreak: boolean;
  /** Task created and started automatically on Start day ("" = off). */
  startDayTask: string;
};

export type ProjectDTO = {
  id: string;
  name: string;
  code: string;
  archived: boolean;
};

export type TaskDTO = {
  id: string;
  title: string;
  notes: string;
  type: TaskType;
  projectId: string | null;
  bucket: TaskBucket;
  status: TaskStatus;
  dueAt: ISODate | null;
  completedAt: ISODate | null;
  createdAt: ISODate;
  /** Total of closed time entries, in ms. Add live time from `runningSince`. */
  trackedMs: number;
  runningSince: ISODate | null;
};

/** Minimal task shape for pickers. */
export type TaskOptionDTO = Pick<TaskDTO, "id" | "title" | "status">;

export type DayDTO = {
  id: string;
  date: string; // "YYYY-MM-DD", local date at start
  startedAt: ISODate;
  endedAt: ISODate | null;
};

export type BreakDTO = {
  id: string;
  dayId: string;
  startedAt: ISODate;
  endedAt: ISODate | null;
  resumeTaskId: string | null;
};

export const PUNCH_KINDS = ["task", "break"] as const;
export type PunchKind = (typeof PUNCH_KINDS)[number];

export type PunchEntryDTO = {
  id: string;
  kind: PunchKind;
  taskId: string | null;
  label: string;
  startedAt: ISODate;
  endedAt: ISODate | null;
};

export type DayTotals = {
  /** Closed work time in ms (running entry excluded). */
  workMs: number;
  /** Closed break time in ms (running break excluded). */
  breakMs: number;
};

export type DashboardDTO = {
  settings: SettingsDTO;
  projects: ProjectDTO[];
  openDay: DayDTO | null;
  lastDay: (DayDTO & DayTotals) | null;
  tasks: TaskDTO[];
  tomorrow: TaskDTO[];
  activeTaskId: string | null;
  activeEntryId: string | null;
  activeEntryStartedAt: ISODate | null;
  activeBreak: BreakDTO | null;
  totals: DayTotals;
  /** Punchclock of the open day (empty when no day is open). */
  entries: PunchEntryDTO[];
  note: string;
};

/** One day as it was, for viewing a past day on the Today page. */
export type DayViewDTO = {
  day: DayDTO & DayTotals;
  entries: PunchEntryDTO[];
  tasks: TaskDTO[];
};

export type DaySummaryDTO = DayDTO & DayTotals & { entryCount: number };

export type PunchclockDTO = {
  day: DayDTO;
  entries: PunchEntryDTO[];
  totals: DayTotals;
};
