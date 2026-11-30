import { cn } from "@/lib/client/cn";

type Option<T extends string> = { value: T; label: string };

type SegmentedProps<T extends string> = {
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  size?: "sm" | "md";
  ariaLabel: string;
};

/** Single-choice toggle row. */
export function Segmented<T extends string>({ value, options, onChange, size = "sm", ariaLabel }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex border border-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "border-r border-line px-2.5 font-mono uppercase tracking-wide last:border-r-0 transition-colors",
            size === "sm" ? "h-7 text-[11px]" : "h-9 text-xs",
            option.value === value ? "bg-fg text-bg" : "text-muted hover:text-fg",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
