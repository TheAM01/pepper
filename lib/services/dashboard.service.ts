import "server-only";
import type { DashboardDTO } from "@/types/api";
import { getActiveBreak, getActiveEntry } from "./active-timers";
import { getDayTotals, getLastDay, getOpenDay } from "./day.service";
import { getNote } from "./note.service";
import { listProjects } from "./project.service";
import { getSettings } from "./settings.service";
import { entriesForDay } from "./punchclock.service";
import { listTodayTasks, listTomorrowTasks } from "./task.service";

/** Everything the dashboard needs, in one round-trip. */
export async function getDashboard(): Promise<DashboardDTO> {
  const [settings, projects, openDay, lastDay, activeEntry, activeBreak, note] = await Promise.all([
    getSettings(),
    listProjects(),
    getOpenDay(),
    getLastDay(),
    getActiveEntry(),
    getActiveBreak(),
    getNote(),
  ]);

  // Today's view only shows the open day: once it ends, the slate is clean.
  const [tasks, tomorrow, totals, lastTotals, entries] = await Promise.all([
    listTodayTasks(openDay),
    listTomorrowTasks(),
    openDay ? getDayTotals(openDay.id) : Promise.resolve({ workMs: 0, breakMs: 0 }),
    lastDay && !openDay ? getDayTotals(lastDay.id) : Promise.resolve(null),
    openDay ? entriesForDay(openDay.id) : Promise.resolve([]),
  ]);

  return {
    settings,
    projects,
    openDay,
    lastDay: lastDay && lastTotals ? { ...lastDay, ...lastTotals } : null,
    tasks,
    tomorrow,
    activeTaskId: activeEntry?.taskId?.toString() ?? null,
    activeEntryId: activeEntry?._id.toString() ?? null,
    activeEntryStartedAt: activeEntry ? activeEntry.startedAt.toISOString() : null,
    activeBreak,
    totals,
    entries,
    note,
  };
}
