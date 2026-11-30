"use client";

import { useCallback, useMemo, useState } from "react";
import { mutate } from "swr";
import { api } from "@/lib/client/api";
import type { PunchKind } from "@/types/api";
import { DASHBOARD_KEY } from "./useDashboard";

export type EntryPatch = { label?: string; startedAt?: Date; endedAt?: Date | null };
export type EntryCreate = { kind: PunchKind; date: string; taskId?: string; startedAt: Date; endedAt: Date };
export type DayPatch = { startedAt?: Date; endedAt?: Date };

/** Every view showing punchclock data: dashboard, day list, day punchclocks. */
const affectsTimeline = (key: unknown) =>
  typeof key === "string" && (key === DASHBOARD_KEY || key.startsWith("/api/days") || key.startsWith("/api/punchclocks"));

/**
 * Manual punchclock corrections (session times, missed sessions, day bounds).
 * Each call revalidates every view that shows the timeline, and resolves to
 * `true` on success; the error message is kept in `error`.
 */
export function useTimeline() {
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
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
        run(() => api.patch(`/api/punchclocks/entries/${kind}/${id}`, patch)),
      createEntry: (input: EntryCreate) => run(() => api.post("/api/punchclocks/entries", input)),
      deleteEntry: (kind: PunchKind, id: string) => run(() => api.delete(`/api/punchclocks/entries/${kind}/${id}`)),
      updateDay: (date: string, patch: DayPatch) => run(() => api.patch(`/api/days/${date}`, patch)),
      clearError: () => setError(null),
    }),
    [run],
  );

  return { ...actions, error };
}

export type TimelineActions = ReturnType<typeof useTimeline>;
