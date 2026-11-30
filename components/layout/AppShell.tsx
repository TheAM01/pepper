import type { ReactNode } from "react";
import { NowProvider } from "@/hooks/useNow";
import { ClockBar } from "./ClockBar";
import { LogoutButton } from "./LogoutButton";
import { NavLinks } from "./NavLinks";
import { Wordmark } from "./Wordmark";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <NowProvider>
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
            <Wordmark />
            <NavLinks />
            <div className="ml-auto flex items-center gap-4">
              <ClockBar />
              <LogoutButton />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </NowProvider>
  );
}
