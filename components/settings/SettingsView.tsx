"use client";

import { PageBody, PageHeader } from "@/components/layout/Page";
import { ErrorNote, Loading } from "@/components/ui/states";
import { useSettings } from "@/hooks/useSettings";
import { SettingsForm } from "./SettingsForm";

export function SettingsView() {
  const { data, error } = useSettings();

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Settings" description="Time zones, schedule, targets and preferences." />
      <PageBody>
        {error && <ErrorNote>Could not load settings: {error.message}</ErrorNote>}
        {data ? <SettingsForm initial={data} /> : !error && <Loading />}
      </PageBody>
    </div>
  );
}
