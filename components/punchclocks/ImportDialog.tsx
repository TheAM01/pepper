"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorNote } from "@/components/ui/states";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Modal } from "@/components/ui/Modal";
import { mutate } from "swr";
import { DASHBOARD_KEY } from "@/hooks/useDashboard";
import { api } from "@/lib/client/api";
import { formatPunchLine } from "@/lib/punchclock/format";
import { parsePunchclockText } from "@/lib/punchclock/parse";
import { dateKeyIn, formatDateKey } from "@/lib/time/zones";
import type { SettingsDTO } from "@/types/api";

type Props = {
  open: boolean;
  settings: SettingsDTO;
  existingDates: Set<string>;
  onClose: () => void;
  onImported: (date: string) => void;
};

const EXAMPLE = "17:58 - 18:12 Dev Team Scrum\n18:12 - 18:40 PL Blog migration\n19:01 - 19:21 Break\n19:21 - NOW PL Blog migration";

/**
 * Paste old-format ("HH:mm - HH:mm Task") text, pick the local date the
 * shift started on, preview the conversion, then import (replacing that day).
 */
export function ImportDialog({ open, settings, existingDates, onClose, onImported }: Props) {
  const [date, setDate] = useState(() => dateKeyIn(new Date(), settings.localTimeZone));
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const preview = useMemo(
    () => (text.trim() && date ? parsePunchclockText(text, date, settings.localTimeZone) : null),
    [text, date, settings.localTimeZone],
  );
  const replaces = existingDates.has(date);
  const canImport = preview && preview.entries.length > 0 && preview.errors.length === 0;
  const running = preview?.entries.at(-1)?.endedAt === null;

  const submit = async () => {
    if (!canImport) return;
    if (replaces && !window.confirm(`Replace all entries on ${formatDateKey(date)}?`)) return;
    setPending(true);
    setError(null);
    try {
      await api.post("/api/punchclocks/import", { date, text });
      await mutate(DASHBOARD_KEY);
      setText("");
      onImported(date);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal open={open} title="Import punchclock" description="Paste the old or new format; it replaces the chosen day. End the last line with NOW if it's still going." onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Field label="Local date the shift started" hint="Times after midnight roll over to the next date automatically.">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-48" />
        </Field>
        <Field label="Punchclock text">
          <Textarea
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={EXAMPLE}
            className="font-mono text-xs"
          />
        </Field>

        {preview && (
          <div className="max-h-56 overflow-y-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-xs leading-relaxed">
            {preview.errors.map((e) => (
              <p key={`e${e.line}`} className="rounded bg-destructive/12 px-1 text-destructive">
                Line {e.line}: {e.message} — {e.text}
              </p>
            ))}
            {preview.entries.map((entry) => (
              <p key={entry.line} className={entry.kind === "break" ? "text-muted-foreground" : undefined}>
                {formatPunchLine(
                  {
                    id: String(entry.line),
                    kind: entry.kind,
                    taskId: null,
                    label: entry.label,
                    startedAt: entry.startedAt.toISOString(),
                    endedAt: entry.endedAt?.toISOString() ?? null,
                  },
                  settings,
                )}
              </p>
            ))}
          </div>
        )}

        {error && <ErrorNote>{error}</ErrorNote>}

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">
            {replaces ? `Replaces existing entries on ${formatDateKey(date)}.` : "Creates a new day."}
            {running && " The last entry is running: the day continues and its timer keeps going."}
          </span>
          <Button
            onClick={submit}
            loading={pending}
            disabled={!canImport}
            tooltip={canImport ? `Replace ${formatDateKey(date)} with these entries` : "Paste valid punchclock lines first"}
          >
            {pending ? "Importing…" : `Import ${preview?.entries.length ?? 0} entries`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
