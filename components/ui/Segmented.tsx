import { cn } from "@/lib/client/cn";
import { MaybeTooltip } from "./Tooltip";

type Option<T extends string> = { value: T; label: string; tooltip?: string };

type SegmentedProps<T extends string> = {
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
  ariaLabel: string;
  className?: string;
};

/** Single-choice pill toggle. */
export function Segmented<T extends string>({ value, options, onChange, size = "sm", ariaLabel, className }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("inline-flex rounded-lg bg-muted p-0.5", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <MaybeTooltip key={option.value} content={option.tooltip}>
            <button
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                "rounded-md px-3 font-medium transition-colors",
                size === "sm" ? "h-7 text-xs" : "h-8 text-sm",
                active ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          </MaybeTooltip>
        );
      })}
    </div>
  );
}
