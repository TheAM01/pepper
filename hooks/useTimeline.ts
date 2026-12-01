"use client";

import { useCallback, useMemo, useState } from "react";
import { mutate } from "swr";
import { api } from "@/lib/client/api";
import { optimistic } from "@/lib/client/optimistic";
import type { DashboardDTO, PunchEntryDTO, PunchKind, PunchclockDTO } from "@/types/api";
import { DASHBOARD_KEY } from "./useDashboard";

export type EntryPatch = { label?: string; startedAt?: Date; endedAt?: Date | null };
export type EntryCreate = {
  kind: PunchKind;
  date: string;
  taskId?: string;
  /** Display label for the optimistic row only; the server derives it from the task. */
  label?: string;
  startedAt: Date;
  endedAt: Date;
};
export type DayPatch = { startedAt?: Date; endedAt?: Date };

/** Every view showing punchclock data: dashboard, day list, day punchclocks. */
const affectsTimeline = (key: unknown) =>
  typeof key === "string" && (key === DASHBOARD_KEY || key.startsWith("/api/days") || key.startsWith("/api/punchclocks"));

type EntriesUpdate = (entries: PunchEntryDTO[]) => PunchEntryDTO[];

/** Applies an entries transform to whichever cached view (dashboard or a day's punchclock) holds them. */
function patchCached(entries: EntriesUpdate, date?: string, day?: DayPatch) {
  const dayFields = (d: { startedAt: string; endedAt: string | null }) => ({
    ...d,
    ...(day?.startedAt && { startedAt: day.startedAt.toISOString() }),
    ...(day?.endedAt && { endedAt: day.endedAt.toISOString() }),
  });
  return mutate(
    (key) => key === DASHBOARD_KEY || (typeof key === "string" && /^\/api\/(punchclocks|days)\/\d{4}-\d{2}-\d{2}$/.test(key)),
    (current: unknown) => {
      if (!current || typeof current !== "object") return current;
      if ("openDay" in current) {
        const d = current as DashboardDTO;
        if (date && d.openDay?.date !== date) return d;
        const titles = new Map(d.tasks.map((t) => [t.id, t.title]));
        const named = entries(d.entries).map((e) => (e.label || !e.taskId ? e : { ...e, label: titles.get(e.taskId) ?? e.label }));
        return { ...d, entries: named, openDay: d.openDay && day ? dayFields(d.openDay) : d.openDay };
      }
      const p = current as PunchclockDTO;
      if (date && p.day.date !== date) return p;
      return { ...p, entries: entries(p.entries), day: day ? dayFields(p.day) : p.day };
    },
    { revalidate: false },
  );
}

/**
 * Manual punchclock corrections (session times, missed sessions, day bounds).
 * Each call revalidates every view that shows the timeline, and resolves to
 * `true` on success; the error message is kept in `error`.
 */
export function useTimeline() {
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<unknown>, apply?: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
      // Show the change at once; the revalidation below replaces it with the
      // server's result (including overlap trimming), or undoes it on error.
      await apply?.();
      await action();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
      return false;
    } finally {
      await mutate(affectsTimeline);
    }
  }, []);

  const actions = useMemo(
    () => ({
      updateEntry: (kind: PunchKind, id: string, patch: EntryPatch) =>
        run(
          () => api.patch(`/api/punchclocks/entries/${kind}/${id}`, patch),
          () => patchCached((entries) => optimistic.updateEntry(entries, id, patch)),
        ),
      createEntry: ({ label, ...input }: EntryCreate) =>
        run(
          () => api.post("/api/punchclocks/entries", input),
          () => patchCached((entries) => optimistic.createEntry(entries, { ...input, label }), input.date),
        ),
      deleteEntry: (kind: PunchKind, id: string) =>
        run(
          () => api.delete(`/api/punchclocks/entries/${kind}/${id}`),
          () => patchCached((entries) => optimistic.deleteEntry(entries, id)),
        ),
      updateDay: (date: string, patch: DayPatch) =>
        run(
          () => api.patch(`/api/days/${date}`, patch),
          () => patchCached((entries) => entries, date, patch),
        ),
      clearError: () => setError(null),
    }),
    [run],
  );

  return { ...actions, error };
}

export type TimelineActions = ReturnType<typeof useTimeline>;
