import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/app" className="text-lg font-bold tracking-[-0.04em]">
      pepper<span className="text-muted">.</span>
    </Link>
  );
}
