import { cn } from "@/lib/client/cn";

/** Hairline progress bar. Values over 1 render full with a solid end-cap. */
export function Progress({ value, className }: { value: number; className?: string }) {
  const clamped = Math.min(1, Math.max(0, value));
  return (
    <div className={cn("relative h-px w-full bg-line", className)}>
      <div className="absolute inset-y-0 left-0 -top-px h-[3px] bg-fg" style={{ width: `${clamped * 100}%` }} />
    </div>
  );
}
