"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR, { mutate as globalMutate } from "swr";
import { api, fetcher } from "@/lib/client/api";
import { optimistic } from "@/lib/client/optimistic";
import type { TaskCreate, TaskUpdate } from "@/lib/validation/schemas";
import type { DashboardDTO } from "@/types/api";

export const DASHBOARD_KEY = "/api/dashboard";

/** A past day opened on the Today page (`/api/days/YYYY-MM-DD`). */
const isDayView = (key: unknown) => typeof key === "string" && /^\/api\/days\/\d{4}-\d{2}-\d{2}$/.test(key);

type Update = (current: DashboardDTO) => DashboardDTO;

/**
 * Dashboard state plus every mutation it can perform. Each action applies its
 * optimistic update instantly, calls the API, then revalidates the payload
 * (rolling the optimistic change back if the request fails).
 */
export function useDashboard() {
  const swr = useSWR<DashboardDTO>(DASHBOARD_KEY, fetcher, { refreshInterval: 60_000 });
  const { mutate } = swr;
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (action: () => Promise<unknown>, update?: Update): Promise<boolean> => {
      setError(null);
      try {
        await mutate(
          action().then(() => undefined),
          {
            // Build on what's on screen so quick successive clicks stack up.
            optimisticData: update ? (committed, displayed) => {
              const base = displayed ?? committed;
              return base ? update(base) : base!;
            } : undefined,
            populateCache: false,
            revalidate: true,
            rollbackOnError: true,
          },
        );
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
        await mutate();
        return false;
      } finally {
        // Task edits also show on any past day being viewed.
        void globalMutate(isDayView);
      }
    },
    [mutate],
  );

  const actions = useMemo(
    () => ({
      startDay: () => run(() => api.post("/api/days/start"), (d) => optimistic.startDay(d)),
      endDay: () => run(() => api.post("/api/days/end"), (d) => optimistic.endDay(d)),
      createTask: (input: TaskCreate) => run(() => api.post("/api/tasks", input), (d) => optimistic.createTask(d, input)),
      updateTask: (id: string, patch: TaskUpdate) =>
        run(() => api.patch(`/api/tasks/${id}`, patch), (d) => optimistic.updateTask(d, id, patch)),
      deleteTask: (id: string) => run(() => api.delete(`/api/tasks/${id}`), (d) => optimistic.deleteTask(d, id)),
      startTask: (id: string) => run(() => api.post(`/api/tasks/${id}/start`), (d) => optimistic.startTask(d, id)),
      pauseTask: () => run(() => api.post("/api/tasks/pause"), (d) => optimistic.pauseTask(d)),
      startBreak: () => run(() => api.post("/api/breaks/start"), (d) => optimistic.startBreak(d)),
      endBreak: () => run(() => api.post("/api/breaks/end"), (d) => optimistic.endBreak(d)),
      dismissError: () => setError(null),
    }),
    [run],
  );

  return { ...swr, actions, actionError: error };
}

export type DashboardActions = ReturnType<typeof useDashboard>["actions"];
