import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard/Dashboard";

export const metadata: Metadata = { title: "Today · Pepper" };

export default function TodayPage() {
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}
