import "server-only";
import { Types } from "mongoose";
import { Break, Day, Task, TimeEntry } from "@/lib/models";
import { badRequest, notFound } from "@/lib/http/errors";
import { BREAK_LABEL, formatPunchclock } from "@/lib/punchclock/format";
import { parsePunchclockText } from "@/lib/punchclock/parse";
import { dateKeyToDMY, nearestWallTime } from "@/lib/time/zones";
import type { PunchEntryUpdate } from "@/lib/validation/schemas";
import type { PunchclockDTO, PunchEntryDTO, PunchKind } from "@/types/api";
import { getDayByDate, getDayTotals } from "./day.service";
import { matchProjectByTitle } from "./project.service";
import { getSettings } from "./settings.service";
import { findTaskByTitle } from "./task.service";

/**
 * The punchclock is a read model: TimeEntries (task work) and Breaks of a day,
 * merged in chronological order.
 */

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

async function entriesForDay(dayId: string): Promise<PunchEntryDTO[]> {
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

function modelFor(kind: PunchKind) {
  return (kind === "break" ? Break : TimeEntry) as typeof TimeEntry;
}

/**
 * Edits an entry. Times arrive as local "HH:mm" and are resolved to the
 * occurrence nearest the entry's current time, so editing works across midnight.
 */
export async function updatePunchEntry(kind: PunchKind, id: string, patch: PunchEntryUpdate): Promise<void> {
  const doc = await modelFor(kind).findById(id);
  if (!doc) throw notFound("Entry");
  const { localTimeZone } = await getSettings();

  const startedAt = patch.start ? nearestWallTime(doc.startedAt, patch.start, localTimeZone) : doc.startedAt;
  let endedAt = doc.endedAt;
  if (patch.end) {
    endedAt = nearestWallTime(doc.endedAt ?? new Date(), patch.end, localTimeZone);
    if (endedAt <= startedAt) endedAt = new Date(endedAt.getTime() + 24 * 3_600_000);
  }
  if (endedAt && endedAt <= startedAt) throw badRequest("End must be after start");

  doc.startedAt = startedAt;
  doc.endedAt = endedAt;
  if (kind === "task" && patch.label !== undefined) doc.label = patch.label;
  await doc.save();
}

export async function deletePunchEntry(kind: PunchKind, id: string): Promise<void> {
  const result = await modelFor(kind).findByIdAndDelete(id);
  if (!result) throw notFound("Entry");
}

export async function exportPunchclock(date: string): Promise<{ filename: string; text: string }> {
  const [{ entries }, settings] = await Promise.all([getPunchclock(date), getSettings()]);
  return { filename: `${dateKeyToDMY(date)}.txt`, text: formatPunchclock(entries, settings) };
}

/**
 * Imports punchclock text for a local date, replacing that day's entries.
 * Task lines link to an existing task with the same title, or create a
 * completed one (auto-tagged with a project whose code is the first word).
 */
export async function importPunchclock(date: string, text: string): Promise<{ imported: number }> {
  const settings = await getSettings();
  const { entries, errors } = parsePunchclockText(text, date, settings.localTimeZone);
  if (errors.length) {
    throw badRequest(errors.map((e) => `Line ${e.line}: ${e.message}`).join("; "));
  }
  if (!entries.length) throw badRequest("Nothing to import");

  const firstStart = entries[0].startedAt;
  const lastEnd = entries[entries.length - 1].endedAt;

  const existing = await Day.findOne({ date });
  const day =
    existing ??
    (await Day.create({ date, startedAt: firstStart, endedAt: lastEnd }));
  if (existing) {
    existing.startedAt = firstStart;
    if (existing.endedAt) existing.endedAt = lastEnd;
    await existing.save();
  }

  await Promise.all([TimeEntry.deleteMany({ dayId: day._id }), Break.deleteMany({ dayId: day._id })]);

  const taskIds = new Map<string, Types.ObjectId>();
  for (const entry of entries) {
    if (entry.kind !== "task" || taskIds.has(entry.label)) continue;
    const found = await findTaskByTitle(entry.label);
    if (found) {
      taskIds.set(entry.label, found._id);
      continue;
    }
    const lastOfTask = entries.filter((e) => e.label === entry.label).at(-1)!;
    const created = await Task.create({
      title: entry.label,
      status: "done",
      completedAt: lastOfTask.endedAt,
      projectId: await matchProjectByTitle(entry.label),
    });
    taskIds.set(entry.label, created._id);
  }

  await Promise.all([
    TimeEntry.insertMany(
      entries
        .filter((e) => e.kind === "task")
        .map((e) => ({ dayId: day._id, taskId: taskIds.get(e.label), startedAt: e.startedAt, endedAt: e.endedAt })),
    ),
    Break.insertMany(
      entries
        .filter((e) => e.kind === "break")
        .map((e) => ({ dayId: day._id, startedAt: e.startedAt, endedAt: e.endedAt })),
    ),
  ]);

  return { imported: entries.length };
}
