"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/client/api";
import type { SettingsDTO } from "@/types/api";

export const SETTINGS_KEY = "/api/settings";

export function useSettings() {
  return useSWR<SettingsDTO>(SETTINGS_KEY, fetcher);
}
