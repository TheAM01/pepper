"use client";

import { useSettings } from "@/hooks/useSettings";
import { SettingsForm } from "./SettingsForm";

export function SettingsView() {
  const { data, error } = useSettings();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      {error && <p className="text-sm">Could not load settings: {error.message}</p>}
      {data ? <SettingsForm initial={data} /> : !error && <div className="h-96 animate-pulse border border-line bg-surface" />}
    </div>
  );
}
