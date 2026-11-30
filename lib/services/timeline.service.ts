import "server-only";
import { Types } from "mongoose";
import { Break, Day, Task, TimeEntry } from "@/lib/models";
import { badRequest, conflict, notFound } from "@/lib/http/errors";
import type { PunchEntryCreate, PunchEntryUpdate } from "@/lib/validation/schemas";
import type { PunchKind } from "@/types/api";

/**
 * Manual corrections to the punchclock: editing a session's times, adding a
 * missed session, deleting one. The edited session always wins — any session
 * or break it overlaps is trimmed, split or removed so lines never overlap.
 */

type Span = { kind: PunchKind; id: Types.ObjectId; startedAt: Date; endedAt: Date | null };

function modelFor(kind: PunchKind) {
  return (kind === "break" ? Break : TimeEntry) as unknown as typeof TimeEntry;
}

function assertRange(startedAt: Date, endedAt: Date | null, now: Date) {
  if (startedAt.getTime() > now.getTime()) throw badRequest("Start can't be in the future");
  if (endedAt && endedAt.getTime() > now.getTime()) throw badRequest("End can't be in the future");
  if (endedAt && endedAt.getTime() <= startedAt.getTime()) throw badRequest("End must be after start");
}

/** All sessions and breaks intersecting [start, end), except the one being edited. */
async function findOverlaps(start: Date, end: Date, except?: { kind: PunchKind; id: string }): Promise<Span[]> {
  const filter = {
    startedAt: { $lt: end },
    $or: [{ endedAt: null }, { endedAt: { $gt: start } }],
  };
  const [entries, breaks] = await Promise.all([TimeEntry.find(filter).lean(), Break.find(filter).lean()]);
  return [
    ...entries.map((e) => ({ kind: "task" as const, id: e._id, startedAt: e.startedAt, endedAt: e.endedAt ?? null })),
    ...breaks.map((b) => ({ kind: "break" as const, id: b._id, startedAt: b.startedAt, endedAt: b.endedAt ?? null })),
  ].filter((s) => !(except && s.kind === except.kind && s.id.toString() === except.id));
}

/** Fields a split-off tail inherits from the original span. */
function tailFields(doc: Record<string, unknown>) {
  const { dayId, taskId, label, resumeTaskId } = doc;
  return Object.fromEntries(
    Object.entries({ dayId, taskId, label, resumeTaskId }).filter(([, v]) => v !== undefined),
  );
}

/**
 * Makes room for [start, end) (end = null means "running until now").
 *  - neighbour fully inside   → deleted
 *  - neighbour straddles both → split around the range
 *  - neighbour overlaps one side → trimmed
 */
async function carveOut(start: Date, end: Date | null, now: Date, except?: { kind: PunchKind; id: string }) {
  const rangeEnd = end ?? now;
  const overlaps = await findOverlaps(start, rangeEnd, except);

  for (const span of overlaps) {
    const Model = modelFor(span.kind);
    const spanEnd = span.endedAt ?? now;
    const startsBefore = span.startedAt < start;
    const endsAfter = spanEnd > rangeEnd;

    if (startsBefore && endsAfter) {
      // Split: keep the head, re-create the tail after the edited range.
      const original = await Model.findById(span.id).lean<Record<string, unknown>>();
      if (!original) continue;
      await Model.updateOne({ _id: span.id }, { $set: { endedAt: start } });
      if (end) await Model.create({ ...tailFields(original), startedAt: end, endedAt: span.endedAt });
    } else if (startsBefore) {
      await Model.updateOne({ _id: span.id }, { $set: { endedAt: start } });
    } else if (endsAfter) {
      await Model.updateOne({ _id: span.id }, { $set: { startedAt: rangeEnd } });
    } else {
      await Model.deleteOne({ _id: span.id });
    }
  }
}

/** Widens the day's bounds when a session is moved outside them. */
async function stretchDay(dayId: Types.ObjectId | string, startedAt: Date, endedAt: Date | null) {
  const day = await Day.findById(dayId);
  if (!day) return;
  let changed = false;
  if (startedAt < day.startedAt) {
    day.startedAt = startedAt;
    changed = true;
  }
  if (day.endedAt && endedAt && endedAt > day.endedAt) {
    day.endedAt = endedAt;
    changed = true;
  }
  if (changed) await day.save();
}

/** Edits a session's times and/or label. Running sessions may only move their start. */
export async function updatePunchEntry(kind: PunchKind, id: string, patch: PunchEntryUpdate): Promise<void> {
  const doc = await modelFor(kind).findById(id);
  if (!doc) throw notFound("Entry");

  const now = new Date();
  const startedAt = patch.startedAt ?? doc.startedAt;
  const endedAt = patch.endedAt === undefined ? (doc.endedAt ?? null) : patch.endedAt;
  if (!doc.endedAt && endedAt) throw badRequest("Stop the running timer instead of setting its end");
  if (doc.endedAt && !endedAt) throw badRequest("A finished session needs an end time");
  assertRange(startedAt, endedAt, now);

  await carveOut(startedAt, endedAt, now, { kind, id });
  doc.startedAt = startedAt;
  doc.endedAt = endedAt;
  if (kind === "task" && patch.label !== undefined) doc.label = patch.label;
  await doc.save();
  await stretchDay(doc.dayId, startedAt, endedAt);
}

/** Adds a missed (finished) session or break to a day. */
export async function createPunchEntry(input: PunchEntryCreate): Promise<void> {
  const now = new Date();
  assertRange(input.startedAt, input.endedAt, now);

  const day = await Day.findOne({ date: input.date });
  if (!day) throw notFound("Day");

  if (input.kind === "task") {
    if (!input.taskId) throw badRequest("Pick a task for the session");
    const task = await Task.exists({ _id: input.taskId });
    if (!task) throw notFound("Task");
  }

  await carveOut(input.startedAt, input.endedAt, now);

  if (input.kind === "task") {
    await TimeEntry.create({
      dayId: day._id,
      taskId: input.taskId,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
    });
  } else {
    await Break.create({ dayId: day._id, startedAt: input.startedAt, endedAt: input.endedAt });
  }
  await stretchDay(day._id, input.startedAt, input.endedAt);
}

export async function deletePunchEntry(kind: PunchKind, id: string): Promise<void> {
  const result = await modelFor(kind).findByIdAndDelete(id);
  if (!result) throw notFound("Entry");
}

/**
 * Moves a day's start (and end, if the day is closed). The start can't be
 * moved past the first session — edit or delete that session first.
 */
export async function updateDayBounds(date: string, patch: { startedAt?: Date; endedAt?: Date }): Promise<void> {
  const day = await Day.findOne({ date });
  if (!day) throw notFound("Day");

  const now = new Date();
  const startedAt = patch.startedAt ?? day.startedAt;
  if (patch.endedAt && !day.endedAt) throw conflict("End the day before editing its end time");
  const endedAt = patch.endedAt ?? day.endedAt ?? null;
  assertRange(startedAt, endedAt, now);

  const filter = { dayId: day._id };
  const [firstEntry, firstBreak, lastEntry, lastBreak] = await Promise.all([
    TimeEntry.findOne(filter).sort({ startedAt: 1 }).lean(),
    Break.findOne(filter).sort({ startedAt: 1 }).lean(),
    TimeEntry.findOne({ ...filter, endedAt: { $ne: null } }).sort({ endedAt: -1 }).lean(),
    Break.findOne({ ...filter, endedAt: { $ne: null } }).sort({ endedAt: -1 }).lean(),
  ]);

  const firstStart = [firstEntry?.startedAt, firstBreak?.startedAt].filter(Boolean).sort((a, b) => a!.getTime() - b!.getTime())[0];
  if (firstStart && startedAt > firstStart) throw badRequest("The day can't start after its first session");

  const lastEnd = [lastEntry?.endedAt, lastBreak?.endedAt].filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0];
  if (endedAt && lastEnd && endedAt < lastEnd) throw badRequest("The day can't end before its last session");

  day.startedAt = startedAt;
  day.endedAt = endedAt;
  await day.save();
}
