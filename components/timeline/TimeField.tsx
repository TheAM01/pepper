"use client";

import { cn } from "@/lib/client/cn";
import { fieldClass } from "@/components/ui/fields";

/** Compact local "HH:mm" input. */
export function TimeField({ value, onChange, label, className, autoFocus }: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <input
      type="time"
      aria-label={label}
      value={value}
      autoFocus={autoFocus}
      required
      onChange={(e) => onChange(e.target.value)}
      className={cn(fieldClass, "h-8 w-[6.5rem] px-2 font-mono text-sm tabular-nums", className)}
    />
  );
}
