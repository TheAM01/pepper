"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR from "swr";
import { api, fetcher } from "@/lib/client/api";
import type { TaskCreate, TaskUpdate } from "@/lib/validation/schemas";
import type { DashboardDTO } from "@/types/api";

export const DASHBOARD_KEY = "/api/dashboard";

/**
 * Dashboard state plus every mutation it can perform. Each action calls the
 * API and then revalidates the aggregated dashboard payload.
 */
export function useDashboard() {
  const swr = useSWR<DashboardDTO>(DASHBOARD_KEY, fetcher, { refreshInterval: 60_000 });
  const { mutate } = swr;
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      setError(null);
      try {
        await action();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
        return false;
      } finally {
        await mutate();
      }
    },
    [mutate],
  );

  const actions = useMemo(
    () => ({
      startDay: () => run(() => api.post("/api/days/start")),
      endDay: () => run(() => api.post("/api/days/end")),
      createTask: (input: TaskCreate) => run(() => api.post("/api/tasks", input)),
      updateTask: (id: string, patch: TaskUpdate) => run(() => api.patch(`/api/tasks/${id}`, patch)),
      deleteTask: (id: string) => run(() => api.delete(`/api/tasks/${id}`)),
      startTask: (id: string) => run(() => api.post(`/api/tasks/${id}/start`)),
      pauseTask: () => run(() => api.post("/api/tasks/pause")),
      startBreak: () => run(() => api.post("/api/breaks/start")),
      endBreak: () => run(() => api.post("/api/breaks/end")),
      dismissError: () => setError(null),
    }),
    [run],
  );

  return { ...swr, actions, actionError: error };
}

export type DashboardActions = ReturnType<typeof useDashboard>["actions"];
