"use client";

import { useState } from "react";
import { fieldClass } from "@/components/ui/fields";
import { cn } from "@/lib/client/cn";
import { HOUR, parseDurationInput } from "@/lib/time/duration";

const PRESETS = [1, 2, 3].map((h) => ({ label: `${h}h`, ms: h * HOUR }));

type Props = {
  /** Currently selected duration (composer only) — highlights a preset. */
  selectedMs?: number | null;
  onPick: (ms: number | null) => void;
};

const chip = "h-7 rounded-full border px-3 text-xs font-medium transition-colors";
const chipIdle = "border-border text-muted-foreground hover:border-primary/40 hover:bg-accent hover:text-accent-foreground";
const chipActive = "border-transparent bg-primary text-primary-foreground";

/** 1h / 2h / 3h presets, custom duration ("45m", "1h30", "2:15"), or none. */
export function DeadlinePicker({ selectedMs, onPick }: Props) {
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const [invalid, setInvalid] = useState(false);
  const isPreset = PRESETS.some((p) => p.ms === selectedMs);

  const applyCustom = () => {
    const ms = parseDurationInput(custom);
    if (!ms) return setInvalid(true);
    setInvalid(false);
    onPick(ms);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium text-muted-foreground">Due in</span>
      {PRESETS.map((preset) => (
        <button
          key={preset.label}
          type="button"
          onClick={() => {
            setCustomOpen(false);
            onPick(preset.ms);
          }}
          className={cn(chip, selectedMs === preset.ms ? chipActive : chipIdle)}
        >
          {preset.label}
        </button>
      ))}

      {customOpen ? (
        <input
          autoFocus
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value);
            setInvalid(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              applyCustom();
            }
          }}
          onBlur={() => custom && applyCustom()}
          placeholder="45m · 1h30"
          aria-invalid={invalid}
          className={cn(fieldClass, "h-7 w-28 rounded-full px-3 text-xs")}
        />
      ) : (
        <button type="button" onClick={() => setCustomOpen(true)} className={cn(chip, selectedMs && !isPreset ? chipActive : chipIdle)}>
          Custom
        </button>
      )}

      {selectedMs !== undefined && selectedMs !== null && (
        <button type="button" onClick={() => onPick(null)} className={cn(chip, "border-transparent text-muted-foreground hover:text-foreground")}>
          None
        </button>
      )}
    </div>
  );
}
