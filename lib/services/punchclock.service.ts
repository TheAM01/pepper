import "server-only";
import { Types } from "mongoose";
import { Break, Day, Task, TimeEntry } from "@/lib/models";
import { badRequest, conflict } from "@/lib/http/errors";
import { BREAK_LABEL, formatPunchclock } from "@/lib/punchclock/format";
import { parsePunchclockText, type ParsedPunch } from "@/lib/punchclock/parse";
import { dateKeyToDMY } from "@/lib/time/zones";
import type { DayViewDTO, PunchclockDTO, PunchEntryDTO } from "@/types/api";
import { closeOpenBreak, closeOpenEntry } from "./active-timers";
import { getDayByDate, getDayTotals } from "./day.service";
import { matchProjectByTitle } from "./project.service";
import { getSettings } from "./settings.service";
import { findTaskByTitle, listDayTasks, pruneImportedOrphans } from "./task.service";

/**
 * The punchclock is a read model: TimeEntries (task work) and Breaks of a day,
 * merged in chronological order.
 */

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

export async function entriesForDay(dayId: string): Promise<PunchEntryDTO[]> {
  const [entries, breaks] = await Promise.all([
    TimeEntry.find({ dayId }).populate<{ taskId: { _id: Types.ObjectId; title: string } | null }>("taskId", "title").lean(),
    Break.find({ dayId }).lean(),
  ]);

  const work: PunchEntryDTO[] = entries.map((e) => ({
    id: e._id.toString(),
    kind: "task",
    taskId: e.taskId?._id.toString() ?? null,
    label: e.label ?? e.taskId?.title ?? "(deleted task)",
    startedAt: iso(e.startedAt)!,
    endedAt: iso(e.endedAt),
  }));
  const rest: PunchEntryDTO[] = breaks.map((b) => ({
    id: b._id.toString(),
    kind: "break",
    taskId: null,
    label: BREAK_LABEL,
    startedAt: iso(b.startedAt)!,
    endedAt: iso(b.endedAt),
  }));

  return [...work, ...rest].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export async function getPunchclock(date: string): Promise<PunchclockDTO> {
  const day = await getDayByDate(date);
  const [entries, totals] = await Promise.all([entriesForDay(day.id), getDayTotals(day.id)]);
  return { day, entries, totals };
}

/** A past (or current) day as it was: its punchclock, totals and tasks. */
export async function getDayView(date: string): Promise<DayViewDTO> {
  const day = await getDayByDate(date);
  const [entries, totals, tasks] = await Promise.all([entriesForDay(day.id), getDayTotals(day.id), listDayTasks(day.id)]);
  return { day: { ...day, ...totals }, entries, tasks };
}

export async function exportPunchclock(date: string): Promise<{ filename: string; text: string }> {
  const [{ entries }, settings] = await Promise.all([getPunchclock(date), getSettings()]);
  return { filename: `${dateKeyToDMY(date)}.txt`, text: formatPunchclock(entries, settings) };
}

/**
 * Imports punchclock text for a local date, replacing that day's entries.
 * Task lines link to an existing task with the same title, or create a
 * completed one (auto-tagged with a project whose code is the first word).
 *
 * If the last line ends in "NOW" it becomes the running timer (or break) and
 * the day is (re)opened — continuing a paused day or starting a new one.
 */
export async function importPunchclock(date: string, text: string): Promise<{ imported: number; running: boolean }> {
  const settings = await getSettings();
  const { entries, errors } = parsePunchclockText(text, date, settings.localTimeZone);
  if (errors.length) {
    throw badRequest(errors.map((e) => `Line ${e.line}: ${e.message}`).join("; "));
  }
  if (!entries.length) throw badRequest("Nothing to import");

  const now = new Date();
  const last = entries[entries.length - 1];
  const running = last.endedAt === null;
  if (entries.some((e) => e.startedAt > now || (e.endedAt && e.endedAt > now))) {
    throw badRequest("Some times are in the future — check the date");
  }

  if (running) {
    const openDay = await Day.findOne({ endedAt: null, date: { $ne: date } }).lean();
    if (openDay) throw conflict(`End the open day (${openDay.date}) before importing a running punchclock`);
    // Only one timer may run: stop whatever is going (it belongs to this day or none).
    await closeOpenEntry(now);
    await closeOpenBreak(now);
  }

  const day = await upsertImportedDay(date, entries[0].startedAt, running ? null : last.endedAt);
  await Promise.all([TimeEntry.deleteMany({ dayId: day.id }), Break.deleteMany({ dayId: day.id })]);
  // Tasks a previous import of this day created are gone with their entries.
  await pruneImportedOrphans();

  const taskIds = await resolveImportedTasks(entries, running ? last : null, day._id);

  const runningTaskBeforeBreak =
    running && last.kind === "break" ? entries.filter((e) => e.kind === "task").at(-1) : undefined;

  await Promise.all([
    TimeEntry.insertMany(
      entries
        .filter((e) => e.kind === "task")
        .map((e) => ({ dayId: day._id, taskId: taskIds.get(e.label), startedAt: e.startedAt, endedAt: e.endedAt })),
    ),
    Break.insertMany(
      entries
        .filter((e) => e.kind === "break")
        .map((e) => ({
          dayId: day._id,
          startedAt: e.startedAt,
          endedAt: e.endedAt,
          // A running break resumes the task worked on just before it.
          resumeTaskId: e.endedAt === null && runningTaskBeforeBreak ? taskIds.get(runningTaskBeforeBreak.label) : null,
        })),
    ),
  ]);

  return { imported: entries.length, running };
}

/** Creates or updates the imported day. `endedAt: null` keeps/makes it open. */
async function upsertImportedDay(date: string, startedAt: Date, endedAt: Date | null) {
  const existing = await Day.findOne({ date });
  const wasOpen = existing ? existing.endedAt === null : false;

  const day = existing ?? new Day({ date });
  day.startedAt = startedAt;
  // A closed import keeps an already-open day open (you're still working).
  day.endedAt = endedAt === null || wasOpen ? null : endedAt;
  await day.save();

  // Opening a day via import mirrors Start day: off-the-clock "today" tasks join it.
  if (day.endedAt === null && !wasOpen) {
    await Task.updateMany({ bucket: "today", status: "open", dayId: null }, { $set: { dayId: day._id } });
  }
  return day;
}

/** Maps each task label to a Task id, creating missing tasks. The running task stays open. */
async function resolveImportedTasks(entries: ParsedPunch[], runningEntry: ParsedPunch | null, dayId: Types.ObjectId) {
  const runningLabel = runningEntry?.kind === "task" ? runningEntry.label : null;
  const taskIds = new Map<string, Types.ObjectId>();

  for (const entry of entries) {
    if (entry.kind !== "task" || taskIds.has(entry.label)) continue;
    const isRunning = entry.label === runningLabel;

    const found = await findTaskByTitle(entry.label);
    if (found) {
      taskIds.set(entry.label, found._id);
      if (isRunning) {
        await Task.updateOne({ _id: found._id }, { $set: { status: "open", bucket: "today", dayId, completedAt: null } });
      }
      continue;
    }

    const lastOfTask = entries.filter((e) => e.label === entry.label).at(-1)!;
    const created = await Task.create({
      title: entry.label,
      status: isRunning ? "open" : "done",
      origin: "import",
      dayId,
      completedAt: isRunning ? null : lastOfTask.endedAt,
      projectId: await matchProjectByTitle(entry.label),
    });
    taskIds.set(entry.label, created._id);
  }
  return taskIds;
}
