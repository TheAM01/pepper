import "server-only";
import { Types } from "mongoose";
import { Break, Day, Task, TimeEntry } from "@/lib/models";
import { conflict, notFound } from "@/lib/http/errors";
import { dateKeyIn } from "@/lib/time/zones";
import type { DayDTO, DaySummaryDTO, DayTotals } from "@/types/api";
import { toDayDTO } from "./mappers";
import { getSettings } from "./settings.service";
import { closeOpenBreak, closeOpenEntry } from "./active-timers";
import { matchProjectByTitle } from "./project.service";
import { pruneImportedOrphans } from "./task.service";

export async function getOpenDay(): Promise<DayDTO | null> {
  const doc = await Day.findOne({ endedAt: null }).sort({ startedAt: -1 }).lean();
  return doc ? toDayDTO(doc) : null;
}

/** Fails with 409 when no day is open (timers need a punched-in day). */
export async function requireOpenDay(): Promise<DayDTO> {
  const day = await getOpenDay();
  if (!day) throw conflict("Start your day first");
  return day;
}

export async function getLastDay(): Promise<DayDTO | null> {
  const doc = await Day.findOne().sort({ startedAt: -1 }).lean();
  return doc ? toDayDTO(doc) : null;
}

export async function getDayByDate(date: string): Promise<DayDTO> {
  const doc = await Day.findOne({ date }).lean();
  if (!doc) throw notFound("Day");
  return toDayDTO(doc);
}

/**
 * Punches in. Reopens today's day if it was ended by mistake, otherwise
 * creates a new one. The To do list is left alone; tasks added to "today"
 * while off the clock are put on the new day. A new day also gets the
 * start-of-day task (e.g. the scrum) with its timer running.
 */
export async function startDay(): Promise<DayDTO> {
  const existing = await getOpenDay();
  if (existing) return existing;

  const settings = await getSettings();
  const now = new Date();
  const date = dateKeyIn(now, settings.localTimeZone);
  const isNew = !(await Day.exists({ date }));

  const doc = await Day.findOneAndUpdate(
    { date },
    { $set: { endedAt: null }, $setOnInsert: { date, startedAt: now } },
    { upsert: true, returnDocument: "after", lean: true },
  );

  await Task.updateMany({ bucket: "today", status: "open", dayId: null }, { $set: { dayId: doc!._id } });
  if (isNew && settings.startDayTask) await startDayTask(doc!._id, settings.startDayTask, now);
  return toDayDTO(doc!);
}

/** Creates (or reuses) the day's start-of-day task and starts its timer. */
async function startDayTask(dayId: Types.ObjectId, title: string, now: Date) {
  const task =
    (await Task.findOne({ title, bucket: "today", dayId })) ??
    (await Task.create({ title, bucket: "today", dayId, projectId: await matchProjectByTitle(title) }));
  await closeOpenEntry(now);
  await closeOpenBreak(now);
  await TimeEntry.create({ dayId, taskId: task._id, startedAt: now });
}

/**
 * Punches out: stops any running timer/break and closes the day. Its tasks —
 * finished or not — stay with this day, so the next day starts with a clean slate.
 */
export async function endDay(): Promise<DayDTO> {
  const day = await requireOpenDay();
  const now = new Date();
  await closeOpenEntry(now);
  await closeOpenBreak(now);
  const doc = await Day.findByIdAndUpdate(day.id, { $set: { endedAt: now } }, { returnDocument: "after", lean: true });
  // Pin unscheduled "today" tasks to this day so the next Start day doesn't pick them up.
  await Task.updateMany({ bucket: "today", dayId: null }, { $set: { dayId: doc!._id } });
  return toDayDTO(doc!);
}

type TotalsRow = { _id: Types.ObjectId; ms: number; count: number };

/** Sums closed time per day for a collection of {dayId, startedAt, endedAt} docs. */
async function sumByDay(
  model: typeof TimeEntry | typeof Break,
  dayIds: Types.ObjectId[],
): Promise<Map<string, { ms: number; count: number }>> {
  const rows = await (model as typeof TimeEntry).aggregate<TotalsRow>([
    { $match: { dayId: { $in: dayIds } } },
    {
      $group: {
        _id: "$dayId",
        ms: {
          $sum: {
            $cond: [{ $ne: ["$endedAt", null] }, { $subtract: ["$endedAt", "$startedAt"] }, 0],
          },
        },
        count: { $sum: 1 },
      },
    },
  ]);
  return new Map(rows.map((r) => [r._id.toString(), { ms: r.ms, count: r.count }]));
}

export async function getDayTotals(dayId: string): Promise<DayTotals> {
  const ids = [new Types.ObjectId(dayId)];
  const [work, breaks] = await Promise.all([sumByDay(TimeEntry, ids), sumByDay(Break, ids)]);
  return { workMs: work.get(dayId)?.ms ?? 0, breakMs: breaks.get(dayId)?.ms ?? 0 };
}

export async function listDaySummaries(limit = 120): Promise<DaySummaryDTO[]> {
  const days = await Day.find().sort({ startedAt: -1 }).limit(limit).lean();
  const ids = days.map((d) => d._id);
  const [work, breaks] = await Promise.all([sumByDay(TimeEntry, ids), sumByDay(Break, ids)]);

  return days.map((doc) => {
    const id = doc._id.toString();
    return {
      ...toDayDTO(doc),
      workMs: work.get(id)?.ms ?? 0,
      breakMs: breaks.get(id)?.ms ?? 0,
      entryCount: (work.get(id)?.count ?? 0) + (breaks.get(id)?.count ?? 0),
    };
  });
}

/**
 * Deletes a day and its punchclock entries. Tasks you created are kept;
 * tasks that only existed because of an import of this day are removed.
 */
export async function deleteDay(date: string): Promise<void> {
  const day = await Day.findOneAndDelete({ date });
  if (!day) throw notFound("Day");
  await Promise.all([TimeEntry.deleteMany({ dayId: day._id }), Break.deleteMany({ dayId: day._id })]);
  await pruneImportedOrphans();
}
