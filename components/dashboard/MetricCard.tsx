import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/Card";
import { IconChip, type Tone } from "@/components/ui/IconChip";
import { Progress } from "@/components/ui/Progress";
import { Tooltip } from "@/components/ui/Tooltip";

type Props = {
  label: string;
  value: string;
  caption?: ReactNode;
  icon: ReactNode;
  tone?: Tone;
  /** 0–1 ratio; renders a progress bar under the value. */
  progress?: number;
  progressTone?: "primary" | "warning" | "highlight";
  /** What the metric means, shown on hover. */
  hint?: string;
};

/** KPI card: label + tinted icon chip, big tabular number, optional caption/progress. */
export function MetricCard({ label, value, caption, icon, tone = "primary", progress, progressTone, hint }: Props) {
  return (
    <MaybeCardTooltip hint={hint}>
      <Card className="transition-all hover:border-primary/40 hover:shadow-elevated">
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm text-muted-foreground">{label}</span>
            <IconChip tone={tone}>{icon}</IconChip>
          </div>
          <div>
            <div className="font-heading text-2xl font-semibold leading-none tabular-nums md:text-3xl">{value}</div>
            {caption && <div className="mt-1.5 text-xs text-muted-foreground">{caption}</div>}
          </div>
          {progress !== undefined && <Progress value={progress} tone={progressTone} />}
        </CardContent>
      </Card>
    </MaybeCardTooltip>
  );
}

function MaybeCardTooltip({ hint, children }: { hint?: string; children: ReactNode }) {
  return hint ? <Tooltip content={hint}>{children}</Tooltip> : children;
}
