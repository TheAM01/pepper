"use client";

import { useState } from "react";
import { cn } from "@/lib/client/cn";
import { HOUR, parseDurationInput } from "@/lib/time/duration";

const PRESETS = [1, 2, 3].map((h) => ({ label: `${h}h`, ms: h * HOUR }));

type Props = {
  /** Currently selected duration (composer only) — highlights a preset. */
  selectedMs?: number | null;
  onPick: (ms: number | null) => void;
};

const chip = "h-7 border px-2.5 font-mono text-[11px] uppercase tracking-wide transition-colors";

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
      <span className="eyebrow mr-1">Due in</span>
      {PRESETS.map((preset) => (
        <button
          key={preset.label}
          type="button"
          onClick={() => {
            setCustomOpen(false);
            onPick(preset.ms);
          }}
          className={cn(chip, selectedMs === preset.ms ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg")}
        >
          {preset.label}
        </button>
      ))}

      {customOpen ? (
        <span className="flex items-center gap-1">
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
            className={cn(
              "field h-7 w-24 border bg-surface px-2 font-mono text-[11px]",
              invalid ? "border-fg line-through" : "border-line",
            )}
          />
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className={cn(
            chip,
            selectedMs && !isPreset ? "border-fg bg-fg text-bg" : "border-line text-muted hover:text-fg",
          )}
        >
          Custom
        </button>
      )}

      {selectedMs !== undefined && selectedMs !== null && (
        <button type="button" onClick={() => onPick(null)} className={cn(chip, "border-transparent text-muted hover:text-fg")}>
          None
        </button>
      )}
    </div>
  );
}
