"use client";

import type { ReactNode } from "react";
import { NowProvider } from "@/hooks/useNow";
import { cn } from "@/lib/client/cn";
import { Sidebar } from "./Sidebar";
import { SidebarProvider, useSidebar } from "./SidebarContext";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <NowProvider>
      <SidebarProvider>
        <Sidebar />
        <Main>{children}</Main>
      </SidebarProvider>
    </NowProvider>
  );
}

/** Content column, offset by the sidebar's current width on desktop. */
function Main({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <div className={cn("flex min-h-screen flex-col transition-[padding] duration-300", collapsed ? "md:pl-[72px]" : "md:pl-64")}>
      {children}
    </div>
  );
}
