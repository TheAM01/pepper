import type { Metadata } from "next";
import { Suspense } from "react";
import { PunchclocksView } from "@/components/punchclocks/PunchclocksView";

export const metadata: Metadata = { title: "Punchclocks · Pepper" };

export default function PunchclocksPage() {
  return (
    <Suspense>
      <PunchclocksView />
    </Suspense>
  );
}
