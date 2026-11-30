"use client";

import { useState, type FormEvent } from "react";
import { IconButton } from "@/components/ui/Button";
import { CheckIcon, CloseIcon, EditIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/client/cn";
import { formatHHmm, nearestWallTime } from "@/lib/time/zones";
import { TimeField } from "./TimeField";

type Props = {
  value: Date;
  timeZone: string;
  label: string;
  /** Rendered when not editing (e.g. a ZonedTime). */
  children: React.ReactNode;
  onSave: (next: Date) => Promise<boolean>;
  className?: string;
};

/**
 * Display a time with a pencil; clicking swaps in a local "HH:mm" input.
 * The new time resolves to the occurrence nearest the current value.
 */
export function InlineTimeEdit({ value, timeZone, label, children, onSave, className }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);

  const open = () => {
    setDraft(formatHHmm(value, timeZone));
    setEditing(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    const ok = await onSave(nearestWallTime(value, draft, timeZone));
    setPending(false);
    if (ok) setEditing(false);
  };

  if (editing) {
    return (
      <form onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && setEditing(false)} className={cn("inline-flex items-center gap-1", className)}>
        <TimeField label={label} value={draft} onChange={setDraft} autoFocus />
        <IconButton label="Save" tooltip="Save (Enter)" type="submit" disabled={pending} className="text-primary">
          <CheckIcon />
        </IconButton>
        <IconButton label="Cancel" tooltip="Cancel (Esc)" onClick={() => setEditing(false)}>
          <CloseIcon />
        </IconButton>
      </form>
    );
  }

  return (
    <span className={cn("group/time inline-flex items-center gap-1", className)}>
      {children}
      <Tooltip content={`Edit ${label.toLowerCase()}: the punchclock updates to match`}>
        <button
          type="button"
          onClick={open}
          aria-label={`Edit ${label.toLowerCase()}`}
          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <EditIcon className="size-3.5" />
        </button>
      </Tooltip>
    </span>
  );
}
