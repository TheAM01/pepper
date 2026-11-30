import "server-only";
import { Break, TimeEntry } from "@/lib/models";
import type { BreakDTO } from "@/types/api";
import { toBreakDTO } from "./mappers";

/**
 * Low-level access to the currently running TimeEntry / Break.
 * Shared by day.service and tracking.service (kept separate to avoid a cycle).
 */

export async function closeOpenEntry(now = new Date()) {
  return TimeEntry.findOneAndUpdate({ endedAt: null }, { $set: { endedAt: now } }, { lean: true });
}

export async function closeOpenBreak(now = new Date()) {
  return Break.findOneAndUpdate({ endedAt: null }, { $set: { endedAt: now } }, { returnDocument: "after", lean: true });
}

export async function getActiveEntry() {
  return TimeEntry.findOne({ endedAt: null }).lean();
}

export async function getActiveBreak(): Promise<BreakDTO | null> {
  const doc = await Break.findOne({ endedAt: null }).lean();
  return doc ? toBreakDTO(doc) : null;
}
