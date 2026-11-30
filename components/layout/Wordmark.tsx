import Link from "next/link";
import { cn } from "@/lib/client/cn";

/** "pepper." — Space Grotesk wordmark; `compact` renders just "p." for the icon rail. */
export function Wordmark({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <Link href="/app" className={cn("font-grotesk text-lg font-bold tracking-[-0.04em]", className)}>
      {compact ? "p" : "pepper"}
      <span className="opacity-50">.</span>
    </Link>
  );
}
