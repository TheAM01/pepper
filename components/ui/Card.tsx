import type { HTMLAttributes } from "react";
import { cn } from "@/lib/client/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("border border-line bg-surface", className)} {...props} />;
}

/** Section heading: small mono eyebrow with optional right-side content. */
export function SectionHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 pb-3">
      <h2 className="eyebrow">{title}</h2>
      {children}
    </div>
  );
}
