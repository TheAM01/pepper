"use client";

import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useNow } from "@/hooks/useNow";
import { api, fetcher } from "@/lib/client/api";
import { formatPunchclock } from "@/lib/punchclock/format";
import { formatDuration } from "@/lib/time/duration";
import { dateKeyToDMY, formatDateKey } from "@/lib/time/zones";
import type { PunchclockDTO, PunchEntryDTO, SettingsDTO } from "@/types/api";
import { PunchEntryRow, type EntryPatch } from "./PunchEntryRow";

type Props = {
  date: string;
  settings: SettingsDTO;
  onChanged: () => void;
  onDeleted: () => void;
};

export function DayPunchclock({ date, settings, onChanged, onDeleted }: Props) {
  const key = `/api/punchclocks/${date}`;
  const { data, error, mutate } = useSWR<PunchclockDTO>(key, fetcher);
  const [message, setMessage] = useState<string | null>(null);
  const now = useNow();

  if (error) return <p className="text-sm">Could not load punchclock: {error.message}</p>;
  if (!data) return <div className="h-64 animate-pulse border border-line bg-surface" />;

  const refresh = async () => {
    await mutate();
    onChanged();
  };

  const saveEntry = async (entry: PunchEntryDTO, patch: EntryPatch) => {
    try {
      await api.patch(`/api/punchclocks/entries/${entry.kind}/${entry.id}`, patch);
      await refresh();
      setMessage(null);
      return true;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not save");
      return false;
    }
  };

  const deleteEntry = async (entry: PunchEntryDTO) => {
    if (!window.confirm(`Delete “${entry.label}”?`)) return;
    await api.delete(`/api/punchclocks/entries/${entry.kind}/${entry.id}`);
    await refresh();
  };

  const deleteDay = async () => {
    if (!window.confirm(`Delete ${formatDateKey(date)} and all its entries? Tasks are kept.`)) return;
    await api.delete(`/api/days/${date}`);
    onDeleted();
  };

  const copy = async () => {
    await navigator.clipboard.writeText(formatPunchclock(data.entries, settings));
    setMessage("Copied to clipboard");
  };

  return (
    <Card>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line p-4 sm:p-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{formatDateKey(date)}</h2>
          <p className="mt-1 font-mono text-xs text-muted">
            Worked {formatDuration(data.totals.workMs)} · Breaks {formatDuration(data.totals.breakMs)} ·{" "}
            {data.entries.length} entries
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={copy} disabled={!data.entries.length}>Copy</Button>
          <a
            href={`/api/punchclocks/${date}/export`}
            download={`${dateKeyToDMY(date)}.txt`}
            className="inline-flex h-7 items-center border border-fg bg-fg px-2.5 text-xs font-medium text-bg hover:opacity-85"
          >
            Export .txt
          </a>
          <Button size="sm" variant="ghost" onClick={deleteDay}>Delete day</Button>
        </div>
      </div>

      {message && <p className="border-b border-line px-4 py-2 text-sm sm:px-5">{message}</p>}

      {data.entries.length ? (
        <ul>
          {data.entries.map((entry) => (
            <PunchEntryRow
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              settings={settings}
              now={now}
              onSave={(patch) => saveEntry(entry, patch)}
              onDelete={() => deleteEntry(entry)}
            />
          ))}
        </ul>
      ) : (
        <p className="p-5 text-sm text-muted">No entries for this day.</p>
      )}
    </Card>
  );
}
