import { cn } from "@/lib/client/cn";

type Props = { value: number; className?: string; tone?: "primary" | "warning" | "highlight" };

const FILL = { primary: "bg-primary", warning: "bg-warning", highlight: "bg-highlight" } as const;

/** Rounded track with an animated fill. `value` is a 0–1 ratio (clamped). */
export function Progress({ value, className, tone = "primary" }: Props) {
  const pct = Math.min(1, Math.max(0, value)) * 100;
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all duration-700", FILL[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
