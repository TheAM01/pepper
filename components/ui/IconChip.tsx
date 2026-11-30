import type { ReactNode } from "react";
import { cn } from "@/lib/client/cn";

export type Tone = "primary" | "info" | "highlight" | "success" | "warning" | "destructive" | "muted";

/** Tinted backgrounds per tone; tints derive from tokens so they recolor automatically. */
export const TONE_CHIP: Record<Tone, string> = {
  primary: "bg-accent text-primary",
  info: "bg-chart-2/14 text-chart-2",
  highlight: "bg-highlight text-highlight-foreground",
  success: "bg-success/12 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/12 text-destructive",
  muted: "bg-muted text-muted-foreground",
};

/** The recurring motif: a size-9 tinted square holding a size-4 icon. */
export function IconChip({ tone = "primary", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4", TONE_CHIP[tone], className)}>
      {children}
    </span>
  );
}
