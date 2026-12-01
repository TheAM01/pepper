"use client";

import { useState } from "react";
import useSWR from "swr";
import { AddSessionForm } from "@/components/timeline/AddSessionForm";
import { SessionRow } from "@/components/timeline/SessionRow";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { ClockIcon, PlusIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/states";
import type { TimelineActions } from "@/hooks/useTimeline";
import { fetcher } from "@/lib/client/api";
import type { DashboardDTO, DayDTO, TaskOptionDTO } from "@/types/api";

type Props = {
  data: DashboardDTO;
  now: Date;
  timeline: TimelineActions;
  /** A past day being looked at instead of the open day. */
  viewDay?: DayDTO;
};

/** The day's punchclock with inline edits and "add a missed session / break". */
export function TimelineCard({ data, now, timeline, viewDay }: Props) {
  const [adding, setAdding] = useState(false);
  const day = viewDay ?? data.openDay;
  const { data: tasks } = useSWR<TaskOptionDTO[]>(adding ? "/api/tasks" : null, fetcher);
  if (!day) return null;

  return (
    <Card>
      <CardHeader
        title={viewDay ? "Punchclock" : "Today's punchclock"}
        description="Fix a late start or a forgotten timer — overlapping sessions are trimmed."
        action={
          <Button size="sm" variant="outline" onClick={() => setAdding(true)} disabled={adding} tooltip="Add a task session or break you forgot to track">
            <PlusIcon /> Add
          </Button>
        }
      />
      <CardContent className="space-y-2">
        {adding && (
          tasks ? (
            <AddSessionForm day={day} settings={data.settings} tasks={tasks} onSubmit={timeline.createEntry} onCancel={() => setAdding(false)} />
          ) : (
            <div className="h-12 animate-pulse rounded-lg bg-muted" />
          )
        )}
        {data.entries.length ? (
          <ul className="-mx-3 space-y-0.5">
            {data.entries.map((entry) => (
              <SessionRow
                key={`${entry.kind}-${entry.id}`}
                entry={entry}
                settings={data.settings}
                now={now}
                showLabel
                onSave={(patch) => timeline.updateEntry(entry.kind, entry.id, patch)}
                onDelete={() => window.confirm(`Delete “${entry.label}”?`) && timeline.deleteEntry(entry.kind, entry.id)}
              />
            ))}
          </ul>
        ) : (
          !adding && <EmptyState icon={<ClockIcon />} title="No sessions yet" description="Press play on a task, or add a session you forgot to track." className="py-8" />
        )}
      </CardContent>
    </Card>
  );
}
